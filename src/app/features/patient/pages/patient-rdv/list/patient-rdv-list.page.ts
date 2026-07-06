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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import { RendezVousDto, RendezVousStatus } from '@core/models/rdv.models';
import {
  canCancelRdv,
  formatRdvDate,
  formatRdvTime,
  getRdvStatusColor,
  getRdvStatusLabel,
} from '@shared/utils/rdv.utils';

type FilterStatus = 'all' | RendezVousStatus;
type ListView = 'list' | 'planning';

@Component({
  selector: 'app-patient-rdv-list',
  imports: [FaIconComponent, RouterLink],
  templateUrl: './patient-rdv-list.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block w-full min-h-0',
  },
})
export class PatientRdvListPage implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly icons = icons;
  protected readonly formatDate = formatRdvDate;
  protected readonly formatTime = formatRdvTime;
  protected readonly getStatusLabel = getRdvStatusLabel;
  protected readonly getStatusColor = getRdvStatusColor;
  protected readonly canCancel = canCancelRdv;

  protected readonly isLoading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly allRdvs = signal<RendezVousDto[]>([]);
  protected readonly filterStatus = signal<FilterStatus>('all');
  protected readonly searchQuery = signal('');
  protected readonly listView = signal<ListView>('list');

  protected readonly filterTabs: { label: string; value: FilterStatus }[] = [
    { label: 'Tous', value: 'all' },
    { label: 'En attente', value: 'pending' },
    { label: 'Confirmés', value: 'confirmed' },
    { label: 'Terminés', value: 'completed' },
    { label: 'Annulés', value: 'cancelled' },
  ];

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

  ngOnInit(): void {
    this.loadMyRdvs();

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.listView.set(params.get('vue') === 'planning' ? 'planning' : 'list');
        const statut = params.get('statut') as FilterStatus | null;
        if (statut && this.filterTabs.some((t) => t.value === statut)) {
          this.filterStatus.set(statut);
        } else if (!statut) {
          this.filterStatus.set('all');
        }
        this.searchQuery.set(params.get('q') ?? '');

        if (params.get('success') === 'created') {
          this.successMessage.set('Votre demande de rendez-vous a bien été envoyée !');
          setTimeout(() => this.successMessage.set(null), 4000);
          this.clearSuccessParam();
        }
        if (params.get('success') === 'rescheduled') {
          this.successMessage.set('Votre rendez-vous a été reporté avec succès !');
          setTimeout(() => this.successMessage.set(null), 4000);
          this.clearSuccessParam();
        }
      });
  }

  protected setFilter(status: FilterStatus): void {
    this.filterStatus.set(status);
    this.updateQueryParams();
  }

  protected setListView(view: ListView): void {
    this.listView.set(view);
    this.updateQueryParams();
  }

  protected onSearchChange(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.updateQueryParams();
  }

  protected countByStatus(status: RendezVousStatus): number {
    return this.allRdvs().filter((r) => r.status === status).length;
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

  private clearSuccessParam(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { success: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private updateQueryParams(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        vue: this.listView() === 'planning' ? 'planning' : null,
        statut: this.filterStatus() === 'all' ? null : this.filterStatus(),
        q: this.searchQuery() || null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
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
        error: (err: Error) => {
          this.error.set(err.message);
          this.isLoading.set(false);
        },
      });
  }
}
