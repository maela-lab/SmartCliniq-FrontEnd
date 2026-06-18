import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { finalize, forkJoin } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { DossierMedicalService } from '@core/services/dossier-medical/dossier-medical.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import {
  DOSSIER_ACCESS_LABELS,
  DossierAccessType,
  MedecinAutorisationAccesDto,
} from '@core/models/dossier-access.models';
import {
  RDV_STATUS_COLORS,
  RDV_STATUS_LABELS,
  RendezVousDto,
  RendezVousStatus,
} from '@core/models/rdv.models';
import { ToastService } from '@shared/components/toast/toast.service';

type FilterTab = 'all' | RendezVousStatus;
type ViewTab = 'agenda' | 'requests' | 'history';

@Component({
  selector: 'app-medecin-rdv-page',
  imports: [FaIconComponent, NgTemplateOutlet, RouterLink],
  templateUrl: './medecin-rdv.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinRdvPage implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  private readonly dossierMedicalService = inject(DossierMedicalService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly accessLabels = DOSSIER_ACCESS_LABELS;
  protected readonly RDV_STATUS_LABELS = RDV_STATUS_LABELS;
  protected readonly RDV_STATUS_COLORS = RDV_STATUS_COLORS;

  protected readonly isLoading = signal(false);
  protected readonly isActionPending = signal<string | null>(null);
  protected readonly isRequestingAccessPatientId = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected readonly allRdvs = signal<RendezVousDto[]>([]);
  protected readonly patientAuthorizations = signal<MedecinAutorisationAccesDto[]>([]);
  protected readonly pendingAccessPatientIds = signal<Set<string>>(new Set());
  protected readonly pendingWritePatientIds = signal<Set<string>>(new Set());
  protected readonly searchQuery = signal('');
  protected readonly activeTab = signal<ViewTab>('agenda');
  protected readonly statusFilter = signal<FilterTab>('all');

  protected readonly filterTabs: { label: string; value: FilterTab }[] = [
    { label: 'Tous', value: 'all' },
    { label: 'En attente', value: 'pending' },
    { label: 'Confirmés', value: 'confirmed' },
    { label: 'Terminés', value: 'completed' },
    { label: 'Annulés', value: 'cancelled' },
  ];

  protected readonly pendingRequests = computed(() =>
    this.allRdvs().filter((r) => r.status === 'pending'),
  );

  protected readonly confirmedRdvs = computed(() =>
    this.allRdvs().filter((r) => r.status === 'confirmed'),
  );

  protected readonly filteredRdvs = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const filter = this.statusFilter();

    return this.allRdvs().filter((rdv) => {
      const matchesSearch =
        !query ||
        rdv.motif.toLowerCase().includes(query) ||
        rdv.patient?.nom.toLowerCase().includes(query) ||
        rdv.patient?.prenom.toLowerCase().includes(query) ||
        rdv.patient?.email.toLowerCase().includes(query);

      const matchesFilter = filter === 'all' || rdv.status === filter;
      return matchesSearch && matchesFilter;
    });
  });

  protected readonly groupedConfirmedRdvs = computed(() => {
    const list = this.confirmedRdvs();
    const query = this.searchQuery().toLowerCase();

    const filtered = list.filter((rdv) => {
      return (
        !query ||
        rdv.motif.toLowerCase().includes(query) ||
        rdv.patient?.nom.toLowerCase().includes(query) ||
        rdv.patient?.prenom.toLowerCase().includes(query)
      );
    });

    const groups: Record<string, RendezVousDto[]> = {};
    for (const rdv of filtered) {
      if (rdv.creneau) {
        const dateKey = rdv.creneau.date_creneau;
        if (!groups[dateKey]) {
          groups[dateKey] = [];
        }
        groups[dateKey].push(rdv);
      }
    }

    return Object.entries(groups)
      .map(([date, items]) => ({
        date,
        items: items.sort((a, b) => {
          const timeA = a.creneau?.heure_debut ?? '';
          const timeB = b.creneau?.heure_debut ?? '';
          return timeA.localeCompare(timeB);
        }),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  });

  ngOnInit(): void {
    this.loadAppointments();
  }

  protected setTab(tab: ViewTab): void {
    this.activeTab.set(tab);
    this.error.set(null);
    this.successMessage.set(null);
  }

  protected setFilter(filter: FilterTab): void {
    this.statusFilter.set(filter);
    this.activeTab.set('history');
  }

  protected quickFilter(status: FilterTab): void {
    this.setFilter(status);
  }

  protected onSearchChange(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected acceptRdv(rdv: RendezVousDto): void {
    this.updateStatus(rdv.id, 'confirmed', 'Rendez-vous accepté avec succès !');
  }

  protected refuseRdv(rdv: RendezVousDto): void {
    this.updateStatus(rdv.id, 'refused', 'Rendez-vous refusé.');
  }

  protected completeRdv(rdv: RendezVousDto): void {
    this.updateStatus(rdv.id, 'completed', 'Consultation marquée comme terminée.');
  }

  protected cancelRdv(rdv: RendezVousDto): void {
    this.updateStatus(rdv.id, 'cancelled', 'Rendez-vous annulé.');
  }

  protected getStatusLabel(status: RendezVousStatus): string {
    return RDV_STATUS_LABELS[status] ?? status;
  }

  protected getStatusColor(status: RendezVousStatus): string {
    return RDV_STATUS_COLORS[status] ?? '#6b7280';
  }

  protected formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  protected formatTime(time: string): string {
    return time.substring(0, 5);
  }

  protected countByStatus(status: RendezVousStatus): number {
    return this.allRdvs().filter((r) => r.status === status).length;
  }

  protected hasDossierAccess(rdv: RendezVousDto): boolean {
    return this.getPatientAuthorization(rdv) !== null;
  }

  protected hasPendingAccessRequest(rdv: RendezVousDto): boolean {
    return this.pendingAccessPatientIds().has(rdv.patient_id);
  }

  protected hasPendingWriteRequest(rdv: RendezVousDto): boolean {
    return this.pendingWritePatientIds().has(rdv.patient_id);
  }

  protected hasReadOnlyAccess(rdv: RendezVousDto): boolean {
    const auth = this.getPatientAuthorization(rdv);
    return auth?.type_acces === 'lecture';
  }

  protected getPatientAuthorization(
    rdv: RendezVousDto,
  ): MedecinAutorisationAccesDto | null {
    return (
      this.patientAuthorizations().find(
        (auth) => auth.patient_id === rdv.patient_id && auth.est_actif,
      ) ?? null
    );
  }

  protected dossierLink(rdv: RendezVousDto): string[] {
    return ['/portail/medecin/dossier', rdv.patient_id];
  }

  protected dossierQueryParams(rdv: RendezVousDto): { rdv: string } {
    return { rdv: rdv.uuid };
  }

  protected requestDossierAccess(rdv: RendezVousDto, typeAcces: DossierAccessType): void {
    if (this.isRequestingAccessPatientId() === rdv.patient_id) {
      return;
    }

    this.isRequestingAccessPatientId.set(rdv.patient_id);
    this.dossierMedicalService
      .createAccessRequest({
        patient_id: rdv.patient_id,
        type_acces: typeAcces,
        motif: `Demande liée au rendez-vous du ${rdv.creneau?.date_creneau ?? ''}`,
      })
      .pipe(
        finalize(() => this.isRequestingAccessPatientId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          if (typeAcces === 'lecture_ecriture' && this.hasDossierAccess(rdv)) {
            this.pendingWritePatientIds.update((ids) => new Set([...ids, rdv.patient_id]));
          } else {
            this.pendingAccessPatientIds.update((ids) => new Set([...ids, rdv.patient_id]));
          }
          this.toastService.success('Demande envoyée au patient.');
        },
        error: (err: Error) => {
          if (err.message.includes('déjà en attente')) {
            if (typeAcces === 'lecture_ecriture' && this.hasDossierAccess(rdv)) {
              this.pendingWritePatientIds.update((ids) => new Set([...ids, rdv.patient_id]));
            } else {
              this.pendingAccessPatientIds.update((ids) => new Set([...ids, rdv.patient_id]));
            }
          }
          this.toastService.error(err.message);
        },
      });
  }

  private loadAppointments(): void {
    this.isLoading.set(true);
    forkJoin({
      rdvs: this.rdvService.getMyRendezVous(),
      authorizations: this.dossierMedicalService.listMyMedecinAccess(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ rdvs, authorizations }) => {
          this.allRdvs.set(rdvs.rendez_vous ?? []);
          this.patientAuthorizations.set(authorizations.authorizations ?? []);
          this.isLoading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isLoading.set(false);
        },
      });
  }

  private updateStatus(rdvId: string, status: RendezVousStatus, successMsg: string): void {
    this.isActionPending.set(rdvId);
    this.error.set(null);
    this.successMessage.set(null);

    this.rdvService
      .updateRendezVousStatus(rdvId, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedRdv) => {
          this.allRdvs.update((prev) =>
            prev.map((r) => (r.id === updatedRdv.id ? updatedRdv : r)),
          );
          this.successMessage.set(successMsg);
          this.isActionPending.set(null);
          setTimeout(() => this.successMessage.set(null), 3000);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isActionPending.set(null);
        },
      });
  }
}
