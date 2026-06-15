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
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import {
  CreneauDto,
  MedecinDto,
  RDV_STATUS_COLORS,
  RDV_STATUS_LABELS,
  RendezVousDto,
  RendezVousStatus,
} from '@shared/models/rdv.models';

type ViewMode = 'list' | 'new';
type FilterStatus = 'all' | RendezVousStatus;

@Component({
  selector: 'app-patient-rdv',
  imports: [FaIconComponent, ReactiveFormsModule],
  templateUrl: './patient-rdv.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientRdvPage implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly RDV_STATUS_LABELS = RDV_STATUS_LABELS;
  protected readonly RDV_STATUS_COLORS = RDV_STATUS_COLORS;

  // --- Views / Sub-modes ---
  protected readonly viewMode = signal<ViewMode>('list');
  protected readonly listTab = signal<'list' | 'planning'>('list');
  protected readonly isLoading = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  // --- Wizard Step ---
  protected readonly bookingStep = signal<1 | 2 | 3>(1);
  protected readonly rdvToReschedule = signal<RendezVousDto | null>(null);

  // --- Data ---
  protected readonly allRdvs = signal<RendezVousDto[]>([]);
  protected readonly medecins = signal<MedecinDto[]>([]);
  protected readonly creneaux = signal<CreneauDto[]>([]);
  
  // --- Filters ---
  protected readonly filterStatus = signal<FilterStatus>('all');
  protected readonly searchQuery = signal('');
  protected readonly searchDoctorQuery = signal('');
  protected readonly selectedSpecialty = signal<string>('Tous');

  // --- Computed ---
  protected readonly specialties = computed(() => {
    const list = this.medecins().map((m) => m.specialite);
    return ['Tous', ...new Set(list)];
  });

  protected readonly filteredMedecins = computed(() => {
    const query = this.searchDoctorQuery().toLowerCase();
    const specialty = this.selectedSpecialty();
    return this.medecins().filter((m) => {
      const matchesSearch =
        !query ||
        m.nom.toLowerCase().includes(query) ||
        m.prenom.toLowerCase().includes(query);
      const matchesSpecialty = specialty === 'Tous' || m.specialite === specialty;
      return matchesSearch && matchesSpecialty;
    });
  });

  protected readonly filteredRdvs = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const status = this.filterStatus();
    return this.allRdvs().filter((rdv) => {
      const matchStatus = status === 'all' || rdv.status === status;
      const matchSearch =
        !query ||
        rdv.motif.toLowerCase().includes(query) ||
        rdv.medecin?.nom.toLowerCase().includes(query) ||
        rdv.medecin?.prenom.toLowerCase().includes(query) ||
        rdv.medecin?.specialite?.toLowerCase().includes(query);
      return matchStatus && matchSearch;
    });
  });

  protected readonly upcomingRdvs = computed(() =>
    this.allRdvs().filter((r) => r.status === 'confirmed' || r.status === 'pending'),
  );

  protected readonly availableCreneaux = computed(() =>
    this.creneaux().filter((c) => c.disponible),
  );

  protected readonly groupedCreneaux = computed(() => {
    const list = this.availableCreneaux();
    const groups: Record<string, CreneauDto[]> = {};
    for (const c of list) {
      if (!groups[c.date_creneau]) {
        groups[c.date_creneau] = [];
      }
      groups[c.date_creneau].push(c);
    }
    return Object.entries(groups)
      .map(([date, slots]) => ({ date, slots }))
      .sort((a, b) => a.date.localeCompare(b.date));
  });

  // --- Form ---
  protected readonly rdvForm = new FormGroup({
    medecin_id: new FormControl('', Validators.required),
    creneau_id: new FormControl('', Validators.required),
    motif: new FormControl('', [Validators.required, Validators.minLength(10)]),
  });

  // --- Filter tabs ---
  protected readonly filterTabs: { label: string; value: FilterStatus }[] = [
    { label: 'Tous', value: 'all' },
    { label: 'En attente', value: 'pending' },
    { label: 'Confirmés', value: 'confirmed' },
    { label: 'Terminés', value: 'completed' },
    { label: 'Annulés', value: 'cancelled' },
  ];

  ngOnInit(): void {
    this.loadMyRdvs();
    this.loadMedecins();
  }

  protected setView(mode: ViewMode): void {
    this.viewMode.set(mode);
    this.error.set(null);
    this.successMessage.set(null);
    this.rdvToReschedule.set(null);
    if (mode === 'new') {
      this.rdvForm.reset();
      this.rdvForm.controls.motif.setValue('');
      this.creneaux.set([]);
      this.bookingStep.set(1);
    }
  }

  protected setListTab(tab: 'list' | 'planning'): void {
    this.listTab.set(tab);
  }

  protected setFilter(status: FilterStatus): void {
    this.filterStatus.set(status);
  }

  protected onSearchChange(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected onDoctorSearchChange(event: Event): void {
    this.searchDoctorQuery.set((event.target as HTMLInputElement).value);
  }

  protected setSpecialtyFilter(specialty: string): void {
    this.selectedSpecialty.set(specialty);
  }

  protected selectMedecin(medecin: MedecinDto): void {
    this.rdvForm.patchValue({ medecin_id: medecin.id, creneau_id: '' });
    this.loadCreneaux(medecin.id);
    this.bookingStep.set(2);
  }

  protected selectCreneau(creneau: CreneauDto): void {
    this.rdvForm.patchValue({ creneau_id: creneau.id });
    if (this.rdvToReschedule()) {
      // If rescheduling, skip motif step and submit immediately
      this.submitReschedule(creneau.id);
    } else {
      this.bookingStep.set(3);
    }
  }

  protected startReschedule(rdv: RendezVousDto): void {
    this.rdvToReschedule.set(rdv);
    this.viewMode.set('new');
    this.bookingStep.set(2); // Start directly at step 2 (slots selection)
    this.rdvForm.patchValue({
      medecin_id: rdv.medecin_id,
      creneau_id: '',
      motif: rdv.motif,
    });
    this.loadCreneaux(rdv.medecin_id);
  }

  protected submitRdv(): void {
    if (this.rdvForm.invalid || this.isSubmitting()) return;
    const { medecin_id, creneau_id, motif } = this.rdvForm.value;
    if (!medecin_id || !creneau_id || !motif) return;

    this.isSubmitting.set(true);
    this.error.set(null);

    this.rdvService
      .createRendezVous({ medecin_id, creneau_id, motif })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rdv) => {
          this.allRdvs.update((prev) => [rdv, ...prev]);
          this.successMessage.set('Votre demande de rendez-vous a bien été envoyée !');
          this.isSubmitting.set(false);
          setTimeout(() => {
            this.successMessage.set(null);
            this.setView('list');
          }, 2500);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isSubmitting.set(false);
        },
      });
  }

  protected submitReschedule(newCreneauId: string): void {
    const rdv = this.rdvToReschedule();
    if (!rdv || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.error.set(null);

    this.rdvService
      .rescheduleRendezVous(rdv.id, newCreneauId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedRdv) => {
          this.allRdvs.update((prev) =>
            prev.map((r) => (r.id === updatedRdv.id ? updatedRdv : r)),
          );
          this.successMessage.set('Votre rendez-vous a été reporté avec succès !');
          this.isSubmitting.set(false);
          setTimeout(() => {
            this.successMessage.set(null);
            this.setView('list');
          }, 2500);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isSubmitting.set(false);
        },
      });
  }

  protected cancelRdv(rdv: RendezVousDto): void {
    this.rdvService
      .cancelRendezVous(rdv.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.allRdvs.update((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        },
        error: (err: Error) => this.error.set(err.message),
      });
  }

  protected canCancel(rdv: RendezVousDto): boolean {
    return rdv.status === 'pending' || rdv.status === 'confirmed';
  }

  protected countByStatus(status: RendezVousStatus): number {
    return this.allRdvs().filter((r) => r.status === status).length;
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

  private loadMyRdvs(): void {
    this.isLoading.set(true);
    this.rdvService
      .getMyRendezVous()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.allRdvs.set(res.rendez_vous ?? []);
          this.isLoading.set(false);
        },
        error: () => this.isLoading.set(false),
      });
  }

  private loadMedecins(): void {
    this.rdvService
      .getMedecins()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.medecins.set(res.medecins ?? []),
        error: () => {},
      });
  }

  private loadCreneaux(medecinId: string): void {
    this.rdvService
      .getMedecinCreneaux(medecinId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.creneaux.set(res.creneaux ?? []),
        error: () => {},
      });
  }
}
