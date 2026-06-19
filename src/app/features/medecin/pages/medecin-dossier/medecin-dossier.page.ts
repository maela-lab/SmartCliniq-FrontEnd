import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize, forkJoin, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import { icons } from '@core/icons/fontawesome.icons';
import { formatSexe } from '@core/models/sexe.models';
import { ConsultationService } from '@core/services/consultation/consultation.service';
import { DossierMedicalService } from '@core/services/dossier-medical/dossier-medical.service';
import { OrdonnanceService } from '@core/services/ordonnance/ordonnance.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import { ConsultationDto } from '@core/models/consultation.models';
import {
  DOSSIER_ACCESS_LABELS,
  DossierAccessType,
  PatientDossierAccessDto,
} from '@core/models/dossier-access.models';
import { DossierMedicalDto } from '@core/models/dossier-medical.models';
import { OrdonnanceDto } from '@core/models/ordonnance.models';
import { RendezVousDto } from '@core/models/rdv.models';
import { ToastService } from '@shared/components/toast/toast.service';
import { formatRdvDate, formatRdvTime } from '@shared/utils/rdv.utils';

type DossierTab = 'anamnese' | 'consultations' | 'ordonnances';

@Component({
  selector: 'app-medecin-dossier-page',
  imports: [DatePipe, FaIconComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './medecin-dossier.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinDossierPage {
  private readonly route = inject(ActivatedRoute);
  private readonly dossierMedicalService = inject(DossierMedicalService);
  private readonly consultationService = inject(ConsultationService);
  private readonly ordonnanceService = inject(OrdonnanceService);
  private readonly rdvService = inject(RendezVousService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly formatSexe = formatSexe;
  protected readonly accessLabels = DOSSIER_ACCESS_LABELS;
  protected readonly formatRdvDate = formatRdvDate;
  protected readonly formatRdvTime = formatRdvTime;

  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly patientId = signal('');
  protected readonly patientName = signal('');
  protected readonly patientEmail = signal<string | null>(null);
  protected readonly access = signal<PatientDossierAccessDto | null>(null);
  protected readonly mainDossier = signal<DossierMedicalDto | null>(null);
  protected readonly consultations = signal<ConsultationDto[]>([]);
  protected readonly ordonnances = signal<OrdonnanceDto[]>([]);
  protected readonly patientRdvs = signal<RendezVousDto[]>([]);
  protected readonly activeTab = signal<DossierTab>('anamnese');
  protected readonly isEditingAnamnesis = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isCreatingConsultationRdvId = signal<string | null>(null);
  protected readonly isSavingConsultationId = signal<string | null>(null);
  protected readonly editingConsultationId = signal<string | null>(null);
  protected readonly newConsultationNotes = signal<Record<string, string>>({});
  protected readonly selectedConsultationId = signal<string | null>(null);
  protected readonly contextRdvUuid = signal<string | null>(null);
  protected readonly accessDenied = signal(false);
  protected readonly isRequestingAccess = signal(false);
  protected readonly pendingAccessTypes = signal<Set<DossierAccessType>>(new Set());

  protected readonly contextRdv = computed(() => {
    const uuid = this.contextRdvUuid();
    if (!uuid) {
      return null;
    }
    return this.patientRdvs().find((rdv) => rdv.uuid === uuid) ?? null;
  });

  protected readonly canEdit = computed(() => this.access()?.can_edit ?? false);

  protected readonly needsWriteAccess = computed(
    () => !this.accessDenied() && this.access()?.type_acces === 'lecture',
  );

  protected readonly hasPendingWriteRequest = computed(() =>
    this.pendingAccessTypes().has('lecture_ecriture'),
  );

  protected readonly hasPendingAccessRequest = computed(() => this.pendingAccessTypes().size > 0);

  protected readonly consultationRdvs = computed(() => {
    const existing = new Set(this.consultations().map((c) => c.rendez_vous_uuid));
    return this.patientRdvs().filter(
      (rdv) =>
        (rdv.status === 'confirmed' || rdv.status === 'completed') &&
        !existing.has(rdv.uuid),
    );
  });

  protected readonly filteredOrdonnances = computed(() => {
    const consultationId = this.selectedConsultationId();
    if (!consultationId) {
      return this.ordonnances();
    }
    const consultation = this.consultations().find((c) => c.id === consultationId);
    if (!consultation) {
      return this.ordonnances();
    }
    return this.ordonnances().filter(
      (o) => o.consultation_id === consultation.rendez_vous_uuid,
    );
  });

  protected readonly anamnesisForm = new FormGroup({
    allergies: new FormControl('', { nonNullable: true }),
    antecedents: new FormControl('', { nonNullable: true }),
    traitements: new FormControl('', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
  });

  protected readonly ordonnanceForm = new FormGroup({
    medicament: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    dosage: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    duree: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    instructions: new FormControl('', { nonNullable: true }),
    consultation_uuid: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected readonly consultationNotesForm = new FormControl('', { nonNullable: true });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('patientId');
      if (id) {
        this.patientId.set(id);
        this.loadPageData(id);
      }
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const rdvUuid = params.get('rdv');
      this.contextRdvUuid.set(rdvUuid);
      if (rdvUuid) {
        this.activeTab.set('consultations');
      }
    });
  }

  protected setTab(tab: DossierTab): void {
    this.activeTab.set(tab);
  }

  protected startEditAnamnesis(): void {
    const dossier = this.mainDossier();
    if (!dossier || !this.canEdit()) {
      return;
    }
    this.anamnesisForm.setValue({
      allergies: dossier.allergies.join(', '),
      antecedents: dossier.antecedents.join(', '),
      traitements: dossier.traitements.join(', '),
      note: dossier.note,
    });
    this.isEditingAnamnesis.set(true);
  }

  protected cancelEditAnamnesis(): void {
    this.isEditingAnamnesis.set(false);
  }

  protected saveAnamnesis(): void {
    const dossier = this.mainDossier();
    if (!dossier || !this.canEdit() || this.isSaving()) {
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
      traitements: splitList(this.anamnesisForm.value.traitements ?? ''),
      note: this.anamnesisForm.value.note?.trim() ?? '',
    };

    this.isSaving.set(true);
    this.dossierMedicalService
      .updateDossier(dossier.id, payload)
      .pipe(
        finalize(() => this.isSaving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.mainDossier.set(updated);
          this.isEditingAnamnesis.set(false);
          this.toastService.success('Dossier mis à jour.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected createConsultation(rdv: RendezVousDto): void {
    if (!this.canEdit() || this.isCreatingConsultationRdvId() === rdv.uuid) {
      return;
    }

    const notes = this.newConsultationNotes()[rdv.uuid]?.trim() ?? '';
    this.isCreatingConsultationRdvId.set(rdv.uuid);
    this.consultationService
      .createConsultation({ rendez_vous_uuid: rdv.uuid, notes })
      .pipe(
        finalize(() => this.isCreatingConsultationRdvId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (consultation) => {
          this.consultations.update((items) => [consultation, ...items]);
          this.newConsultationNotes.update((drafts) => {
            const next = { ...drafts };
            delete next[rdv.uuid];
            return next;
          });
          this.patientRdvs.update((items) =>
            items.map((item) =>
              item.uuid === rdv.uuid ? { ...item, status: 'completed' as const } : item,
            ),
          );
          this.toastService.success('Consultation enregistrée.');
          this.activeTab.set('consultations');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected updateNewConsultationNotes(rdvUuid: string, event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.newConsultationNotes.update((drafts) => ({ ...drafts, [rdvUuid]: value }));
  }

  protected newConsultationNotesFor(rdvUuid: string): string {
    return this.newConsultationNotes()[rdvUuid] ?? '';
  }

  protected isEditingConsultation(consultationId: string): boolean {
    return this.editingConsultationId() === consultationId;
  }

  protected startEditConsultation(consultation: ConsultationDto): void {
    if (!this.canEdit()) {
      return;
    }
    this.editingConsultationId.set(consultation.id);
    this.consultationNotesForm.setValue(consultation.notes);
  }

  protected cancelEditConsultation(): void {
    this.editingConsultationId.set(null);
  }

  protected saveConsultationNotes(consultation: ConsultationDto): void {
    if (!this.canEdit() || this.isSavingConsultationId() === consultation.id) {
      return;
    }

    this.isSavingConsultationId.set(consultation.id);
    this.consultationService
      .updateConsultation(consultation.id, {
        notes: this.consultationNotesForm.value.trim(),
      })
      .pipe(
        finalize(() => this.isSavingConsultationId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.consultations.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.editingConsultationId.set(null);
          this.toastService.success('Notes de consultation enregistrées.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected addOrdonnance(): void {
    if (!this.canEdit() || this.ordonnanceForm.invalid || this.isSaving()) {
      this.ordonnanceForm.markAllAsTouched();
      return;
    }

    const value = this.ordonnanceForm.getRawValue();
    this.isSaving.set(true);
    this.ordonnanceService
      .createOrdonnance({
        patient_id: this.patientId(),
        consultation_id: value.consultation_uuid,
        medicament: value.medicament,
        dosage: value.dosage,
        duree: value.duree,
        instructions: value.instructions,
      })
      .pipe(
        finalize(() => this.isSaving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (ordonnance) => {
          this.ordonnances.update((items) => [ordonnance, ...items]);
          this.ordonnanceForm.reset({
            medicament: '',
            dosage: '',
            duree: '',
            instructions: '',
            consultation_uuid: value.consultation_uuid,
          });
          this.toastService.success('Ordonnance ajoutée.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected deleteOrdonnance(ordonnance: OrdonnanceDto): void {
    if (!this.canEdit() || !window.confirm('Supprimer cette ordonnance ?')) {
      return;
    }

    this.ordonnanceService
      .deleteOrdonnance(ordonnance.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.ordonnances.update((items) => items.filter((o) => o.id !== ordonnance.id));
          this.toastService.success('Ordonnance supprimée.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  protected filterOrdonnancesByConsultation(consultationId: string | null): void {
    this.selectedConsultationId.set(consultationId);
  }

  protected requestDossierAccess(typeAcces: DossierAccessType): void {
    if (this.isRequestingAccess() || this.pendingAccessTypes().has(typeAcces)) {
      return;
    }

    const rdv = this.contextRdv();
    const motif = rdv?.creneau?.date_creneau
      ? `Demande liée au rendez-vous du ${rdv.creneau.date_creneau}`
      : 'Demande d\'accès au dossier médical';

    this.isRequestingAccess.set(true);
    this.dossierMedicalService
      .createAccessRequest({
        patient_id: this.patientId(),
        type_acces: typeAcces,
        motif,
      })
      .pipe(
        finalize(() => this.isRequestingAccess.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.pendingAccessTypes.update((types) => new Set([...types, typeAcces]));
          this.toastService.success('Demande envoyée au patient.');
        },
        error: (err: Error) => {
          if (err.message.includes('déjà en attente')) {
            this.pendingAccessTypes.update((types) => new Set([...types, typeAcces]));
          }
          this.toastService.error(err.message);
        },
      });
  }

  protected listValue(items: string[]): string {
    return items.length > 0 ? items.join(', ') : 'Non renseigné';
  }

  private loadPageData(patientId: string): void {
    this.isLoading.set(true);
    this.error.set(null);
    this.accessDenied.set(false);
    this.pendingAccessTypes.set(new Set());

    forkJoin({
      authorizations: this.dossierMedicalService.listMyMedecinAccess(),
      rdvs: this.rdvService.getMyRendezVous(),
      access: this.dossierMedicalService.getPatientAccess(patientId).pipe(
        catchError(() => {
          this.accessDenied.set(true);
          return of(null);
        }),
      ),
    })
      .pipe(
        switchMap(({ authorizations, rdvs, access }) => {
          const patientRdvs = (rdvs.rendez_vous ?? []).filter((rdv) => rdv.patient_id === patientId);
          this.patientRdvs.set(patientRdvs);

          const auth = authorizations.authorizations.find((a) => a.patient_id === patientId);
          if (auth) {
            this.patientName.set(`${auth.patient_prenom} ${auth.patient_nom}`);
            this.patientEmail.set(auth.patient_email ?? null);
          } else {
            const rdvPatient = patientRdvs[0]?.patient;
            if (rdvPatient) {
              this.patientName.set(`${rdvPatient.prenom} ${rdvPatient.nom}`);
              this.patientEmail.set(rdvPatient.email ?? null);
            }
          }

          if (!access) {
            this.access.set(null);
            return of({
              dossiers: { dossiers: [] as DossierMedicalDto[] },
              consultations: { consultations: [] as ConsultationDto[] },
              ordonnances: { ordonnances: [] as OrdonnanceDto[] },
            });
          }

          this.access.set(access);
          if (access.patient_prenom || access.patient_nom) {
            this.patientName.set(
              `${access.patient_prenom} ${access.patient_nom}`.trim(),
            );
          }
          if (access.patient_email) {
            this.patientEmail.set(access.patient_email);
          }
          return forkJoin({
            dossiers: this.dossierMedicalService.listPatientDossiers(patientId),
            consultations: this.consultationService.listConsultations(patientId),
            ordonnances: this.ordonnanceService.listOrdonnances(patientId),
          });
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ dossiers, consultations, ordonnances }) => {
          const allDossiers = dossiers.dossiers ?? [];
          this.mainDossier.set(
            allDossiers.find((d) => d.consultation_id === 'main') ?? allDossiers[0] ?? null,
          );
          this.consultations.set(consultations.consultations ?? []);
          this.ordonnances.set(ordonnances.ordonnances ?? []);

          if (this.consultations().length > 0) {
            this.ordonnanceForm.patchValue({
              consultation_uuid: this.consultations()[0].rendez_vous_uuid,
            });
          }
        },
        error: (err: Error) => this.error.set(err.message),
      });
  }
}
