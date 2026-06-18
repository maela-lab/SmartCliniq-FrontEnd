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
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize, forkJoin } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import {
  DOSSIER_ACCESS_LABELS,
  MedecinAutorisationAccesDto,
} from '@core/models/dossier-access.models';
import { RendezVousDto } from '@core/models/rdv.models';
import { DossierMedicalService } from '@core/services/dossier-medical/dossier-medical.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';

type AccessFilter = 'all' | 'lecture' | 'lecture_ecriture';

@Component({
  selector: 'app-medecin-patients-page',
  imports: [DatePipe, FaIconComponent, RouterLink],
  templateUrl: './medecin-patients.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinPatientsPage {
  private readonly dossierMedicalService = inject(DossierMedicalService);
  private readonly rdvService = inject(RendezVousService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly accessLabels = DOSSIER_ACCESS_LABELS;

  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly patients = signal<MedecinAutorisationAccesDto[]>([]);
  protected readonly rdvs = signal<RendezVousDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly accessFilter = signal<AccessFilter>('all');

  protected readonly totalPatients = computed(() => this.patients().length);

  protected readonly readOnlyCount = computed(
    () => this.patients().filter((p) => p.type_acces === 'lecture').length,
  );

  protected readonly writeAccessCount = computed(
    () => this.patients().filter((p) => p.type_acces === 'lecture_ecriture').length,
  );

  protected readonly upcomingRdvCount = computed(() => {
    const patientIds = new Set(this.patients().map((p) => p.patient_id));
    const today = new Date().toISOString().slice(0, 10);
    return this.rdvs().filter(
      (rdv) =>
        rdv.status === 'confirmed' &&
        patientIds.has(rdv.patient_id) &&
        (rdv.creneau?.date_creneau ?? '') >= today,
    ).length;
  });

  protected readonly filteredPatients = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const filter = this.accessFilter();

    return this.patients()
      .filter((patient) => {
        if (filter !== 'all' && patient.type_acces !== filter) {
          return false;
        }
        if (!query) {
          return true;
        }
        const fullName = `${patient.patient_prenom} ${patient.patient_nom}`.toLowerCase();
        return (
          fullName.includes(query) ||
          patient.patient_email?.toLowerCase().includes(query) ||
          patient.patient_nom.toLowerCase().includes(query) ||
          patient.patient_prenom.toLowerCase().includes(query)
        );
      })
      .sort((a, b) =>
        `${a.patient_nom} ${a.patient_prenom}`.localeCompare(
          `${b.patient_nom} ${b.patient_prenom}`,
          'fr',
        ),
      );
  });

  constructor() {
    this.loadPatients();
  }

  protected patientInitials(patient: MedecinAutorisationAccesDto): string {
    return `${patient.patient_prenom.charAt(0)}${patient.patient_nom.charAt(0)}`;
  }

  protected upcomingRdvFor(patientId: string): RendezVousDto | null {
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = this.rdvs()
      .filter(
        (rdv) =>
          rdv.patient_id === patientId &&
          rdv.status === 'confirmed' &&
          (rdv.creneau?.date_creneau ?? '') >= today,
      )
      .sort((a, b) =>
        `${a.creneau?.date_creneau ?? ''} ${a.creneau?.heure_debut ?? ''}`.localeCompare(
          `${b.creneau?.date_creneau ?? ''} ${b.creneau?.heure_debut ?? ''}`,
        ),
      );
    return upcoming[0] ?? null;
  }

  protected onSearchChange(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected setAccessFilter(filter: AccessFilter): void {
    this.accessFilter.set(filter);
  }

  private loadPatients(): void {
    this.isLoading.set(true);
    this.error.set(null);

    forkJoin({
      access: this.dossierMedicalService.listMyMedecinAccess(),
      rdvs: this.rdvService.getMyRendezVous(),
    })
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ access, rdvs }) => {
          this.patients.set(access.authorizations ?? []);
          this.rdvs.set(rdvs.rendez_vous ?? []);
        },
        error: (err: Error) => this.error.set(err.message),
      });
  }
}
