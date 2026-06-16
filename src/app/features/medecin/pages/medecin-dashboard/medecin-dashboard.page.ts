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
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import {
  RDV_STATUS_COLORS,
  RDV_STATUS_LABELS,
  RendezVousDto,
  RendezVousStatus,
} from '@shared/models/rdv.models';

type FilterTab = 'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled';

@Component({
  selector: 'app-medecin-dashboard-page',
  imports: [FaIconComponent, ReactiveFormsModule],
  templateUrl: './medecin-dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinDashboardPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly rdvService = inject(RendezVousService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly RDV_STATUS_LABELS = RDV_STATUS_LABELS;
  protected readonly RDV_STATUS_COLORS = RDV_STATUS_COLORS;

  // --- User ---
  protected readonly user = signal(this.authService.getCurrentUser());

  // --- State ---
  protected readonly isLoading = signal(false);
  protected readonly isActionPending = signal<string | null>(null); // holds rdv.id when accepting/refusing
  protected readonly error = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  // --- Data ---
  protected readonly allRdvs = signal<RendezVousDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly activeTab = signal<'agenda' | 'requests'>('agenda');
  protected readonly statusFilter = signal<FilterTab>('all');

  // --- Computed ---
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
    
    // Filter list by patient search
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

  protected setTab(tab: 'agenda' | 'requests'): void {
    this.activeTab.set(tab);
    this.error.set(null);
    this.successMessage.set(null);
  }

  protected setFilter(filter: FilterTab): void {
    this.statusFilter.set(filter);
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

  private loadAppointments(): void {
    this.isLoading.set(true);
    this.rdvService
      .getMyRendezVous()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.allRdvs.set(res.rendez_vous ?? []);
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
