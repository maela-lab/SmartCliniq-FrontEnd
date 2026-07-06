import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize, forkJoin, of, switchMap } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { formatSexe } from '@core/models/sexe.models';
import { AuthService } from '@core/services/auth/auth.service';
import { DossierMedicalService } from '@core/services/dossier-medical/dossier-medical.service';
import { ConsultationService } from '@core/services/consultation/consultation.service';
import { OrdonnanceService } from '@core/services/ordonnance/ordonnance.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import {
  AutorisationAccesDto,
  DossierAccessType,
  DOSSIER_ACCESS_LABELS,
} from '@core/models/dossier-access.models';
import {
  DemandeAccesDto,
  DossierMedicalDto,
  DOSSIER_ACCESS_REQUEST_LABELS,
} from '@core/models/dossier-medical.models';
import { ConsultationDto } from '@core/models/consultation.models';
import { DossierHistoriqueEntryDto } from '@core/models/dossier-historique.models';
import { OrdonnanceDto } from '@core/models/ordonnance.models';
import { RendezVousDto } from '@core/models/rdv.models';
import { ToastService } from '@shared/components/toast/toast.service';
import {
  formatRdvDate,
  formatRdvTime,
  getRdvStatusColor,
  getRdvStatusLabel,
  medecinInitials,
} from '@shared/utils/rdv.utils';

type PatientDossierTab = 'anamnese' | 'consultations' | 'ordonnances' | 'acces';

@Component({
  selector: 'app-patient-dossier-page',
  imports: [DatePipe, FaIconComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './patient-dossier.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDossierPage {
  private readonly authService = inject(AuthService);
  private readonly dossierMedicalService = inject(DossierMedicalService);
  private readonly consultationService = inject(ConsultationService);
  private readonly ordonnanceService = inject(OrdonnanceService);
  private readonly rdvService = inject(RendezVousService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly formatSexe = formatSexe;
  protected readonly accessLabels = DOSSIER_ACCESS_LABELS;
  protected readonly requestLabels = DOSSIER_ACCESS_REQUEST_LABELS;
  protected readonly formatRdvDate = formatRdvDate;
  protected readonly formatRdvTime = formatRdvTime;
  protected readonly getRdvStatusLabel = getRdvStatusLabel;
  protected readonly getRdvStatusColor = getRdvStatusColor;
  protected readonly medecinInitials = medecinInitials;

  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly mainDossier = signal<DossierMedicalDto | null>(null);
  protected readonly consultationDossiers = signal<DossierMedicalDto[]>([]);
  protected readonly consultations = signal<RendezVousDto[]>([]);
  protected readonly clinicalConsultations = signal<ConsultationDto[]>([]);
  protected readonly dossierHistory = signal<DossierHistoriqueEntryDto[]>([]);
  protected readonly ordonnances = signal<OrdonnanceDto[]>([]);
  protected readonly accessAuthorizations = signal<AutorisationAccesDto[]>([]);
  protected readonly pendingRequests = signal<DemandeAccesDto[]>([]);
  protected readonly isEditingAnamnesis = signal(false);
  protected readonly isSavingAnamnesis = signal(false);
  protected readonly isUpdatingAccessId = signal<string | null>(null);
  protected readonly isRespondingRequestId = signal<string | null>(null);
  protected readonly activeTab = signal<PatientDossierTab>('anamnese');

  protected readonly anamnesisForm = new FormGroup({
    allergies: new FormControl('', { nonNullable: true }),
    antecedents: new FormControl('', { nonNullable: true }),
  });

  protected readonly userInitials = computed(() => {
    const currentUser = this.user();
    return currentUser ? `${currentUser.prenom.charAt(0)}${currentUser.nom.charAt(0)}` : 'PT';
  });

  protected readonly upcomingConsultations = computed(() =>
    this.consultations().filter((rdv) => rdv.status === 'pending' || rdv.status === 'confirmed'),
  );

  protected readonly pastConsultations = computed(() =>
    this.consultations().filter((rdv) => rdv.status === 'completed'),
  );

  protected readonly totalMedicaments = computed(() =>
    this.ordonnances().reduce((sum, o) => sum + (o.prescriptions?.length ?? 0), 0),
  );

  protected readonly activeMedecinsCount = computed(() =>
    this.accessAuthorizations().filter((a) => a.est_actif).length,
  );

  constructor() {
    this.loadPageData();
  }

  protected setTab(tab: PatientDossierTab): void {
    this.activeTab.set(tab);
  }

  protected hasItems(items: string[] | undefined | null): boolean {
    return (items?.length ?? 0) > 0;
  }

  protected startEditAnamnesis(): void {
    const dossier = this.mainDossier();
    if (!dossier) {
      return;
    }
    this.anamnesisForm.setValue({
      allergies: dossier.allergies.join(', '),
      antecedents: dossier.antecedents.join(', '),
    });
    this.isEditingAnamnesis.set(true);
  }

  protected cancelEditAnamnesis(): void {
    this.isEditingAnamnesis.set(false);
  }

  protected saveAnamnesis(): void {
    const dossier = this.mainDossier();
    if (!dossier || this.isSavingAnamnesis()) {
      return;
    }

    const splitList = (value: string): string[] =>
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

    const payload = {
      allergies: splitList(this.anamnesisForm.value.allergies ?? ''),
      antecedents: splitList(this.anamnesisForm.value.antecedents ?? ''),
    };

    this.isSavingAnamnesis.set(true);
    this.dossierMedicalService
      .updateDossier(dossier.id, payload)
      .pipe(
        finalize(() => this.isSavingAnamnesis.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.mainDossier.set(updated);
          this.isEditingAnamnesis.set(false);
          this.toastService.success('Dossier médical mis à jour.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected respondToRequest(demande: DemandeAccesDto, accept: boolean): void {
    this.isRespondingRequestId.set(demande.id);
    this.dossierMedicalService
      .respondAccessRequest(demande.id, accept)
      .pipe(
        finalize(() => this.isRespondingRequestId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.pendingRequests.update((items) => items.filter((item) => item.id !== demande.id));
          if (accept) {
            this.loadAccessAuthorizations();
          }
          this.toastService.success(accept ? 'Accès accordé.' : 'Demande refusée.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected changeAccessType(
    authorization: AutorisationAccesDto,
    typeAcces: DossierAccessType,
  ): void {
    if (authorization.type_acces === typeAcces || !authorization.est_actif) {
      return;
    }

    this.isUpdatingAccessId.set(authorization.id);
    this.dossierMedicalService
      .updateAccess(authorization.id, { type_acces: typeAcces })
      .pipe(
        finalize(() => this.isUpdatingAccessId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.accessAuthorizations.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.toastService.success('Accès mis à jour.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected revokeAccess(authorization: AutorisationAccesDto): void {
    const confirmed = window.confirm(
      `Révoquer l'accès de Dr ${authorization.medecin_prenom} ${authorization.medecin_nom} ?`,
    );
    if (!confirmed) {
      return;
    }

    this.isUpdatingAccessId.set(authorization.id);
    this.dossierMedicalService
      .revokeAccess(authorization.id)
      .pipe(
        finalize(() => this.isUpdatingAccessId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.accessAuthorizations.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.toastService.success('Accès révoqué.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected listValue(items: string[]): string {
    return items.length > 0 ? items.join(', ') : 'Non renseigné';
  }

  private normalizeOrdonnances(items: OrdonnanceDto[]): OrdonnanceDto[] {
    const byConsultation = new Map<string, OrdonnanceDto>();
    for (const item of items) {
      const prescriptions = item.prescriptions ?? [];
      const existing = byConsultation.get(item.consultation_id);
      if (!existing) {
        byConsultation.set(item.consultation_id, {
          ...item,
          prescriptions: [...prescriptions],
        });
        continue;
      }
      byConsultation.set(item.consultation_id, {
        ...existing,
        prescriptions: [...(existing.prescriptions ?? []), ...prescriptions],
      });
    }
    return Array.from(byConsultation.values());
  }

  private loadPageData(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });

    forkJoin({
      dossiers: this.dossierMedicalService.listMyDossiers().pipe(
        switchMap((response) => {
          const allDossiers = response.dossiers ?? [];
          const hasMain = allDossiers.some((d) => d.consultation_id === 'main');
          if (hasMain) {
            return of(response);
          }
          return this.dossierMedicalService
            .createDossier({ consultation_id: 'main' })
            .pipe(
              switchMap((created) =>
                of({ dossiers: [created, ...allDossiers] }),
              ),
            );
        }),
      ),
      rdvs: this.rdvService.getMyRendezVous(),
      clinical: this.consultationService.listConsultations(),
      history: this.dossierMedicalService.listMyDossierHistory(),
      ordonnances: this.ordonnanceService.listOrdonnances(),
      access: this.dossierMedicalService.listAccessAuthorizations(),
      requests: this.dossierMedicalService.listPendingAccessRequests(),
    })
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ dossiers, rdvs, clinical, history, ordonnances, access, requests }) => {
          const allDossiers = dossiers.dossiers ?? [];
          const main =
            allDossiers.find((d) => d.consultation_id === 'main') ?? allDossiers[0] ?? null;
          this.mainDossier.set(main);
          this.consultationDossiers.set(
            allDossiers.filter((d) => d.consultation_id !== 'main'),
          );
          this.consultations.set(
            [...(rdvs.rendez_vous ?? [])].sort(
              (a, b) =>
                new Date(`${b.creneau?.date_creneau}T${b.creneau?.heure_debut}`).getTime() -
                new Date(`${a.creneau?.date_creneau}T${a.creneau?.heure_debut}`).getTime(),
            ),
          );
          this.accessAuthorizations.set(access.authorizations);
          this.pendingRequests.set(requests.demandes);
          this.clinicalConsultations.set(clinical.consultations ?? []);
          this.dossierHistory.set(history.entries ?? []);
          this.ordonnances.set(this.normalizeOrdonnances(ordonnances.ordonnances ?? []));
        },
        error: (err: Error) => this.error.set(err.message),
      });
  }

  private loadAccessAuthorizations(): void {
    this.dossierMedicalService
      .listAccessAuthorizations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.accessAuthorizations.set(response.authorizations),
      });
  }
}
