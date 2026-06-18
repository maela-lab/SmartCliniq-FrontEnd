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
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import {
  RDV_STATUS_COLORS,
  RDV_STATUS_LABELS,
  RendezVousDto,
  RendezVousStatus,
} from '@core/models/rdv.models';
import { formatRdvDate, formatRdvTime } from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-medecin-dashboard-page',
  imports: [DatePipe, FaIconComponent, RouterLink],
  templateUrl: './medecin-dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinDashboardPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly rdvService = inject(RendezVousService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly formatDate = formatRdvDate;
  protected readonly formatTime = formatRdvTime;

  protected readonly user = signal(this.authService.getCurrentUser());
  protected readonly isLoading = signal(true);
  protected readonly isActionPending = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly allRdvs = signal<RendezVousDto[]>([]);

  protected readonly todayLabel = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  protected readonly pendingCount = computed(
    () => this.allRdvs().filter((r) => r.status === 'pending').length,
  );
  protected readonly confirmedCount = computed(
    () => this.allRdvs().filter((r) => r.status === 'confirmed').length,
  );
  protected readonly completedCount = computed(
    () => this.allRdvs().filter((r) => r.status === 'completed').length,
  );
  protected readonly todayConfirmedCount = computed(() => {
    const today = this.todayKey();
    return this.allRdvs().filter(
      (r) => r.status === 'confirmed' && r.creneau?.date_creneau === today,
    ).length;
  });

  protected readonly latestPendingRequests = computed(() =>
    [...this.allRdvs()]
      .filter((r) => r.status === 'pending')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5),
  );

  protected readonly upcomingConsultations = computed(() => {
    const today = this.todayKey();
    return [...this.allRdvs()]
      .filter(
        (r) =>
          r.status === 'confirmed' &&
          r.creneau &&
          r.creneau.date_creneau >= today,
      )
      .sort((a, b) => {
        const dateCompare = (a.creneau?.date_creneau ?? '').localeCompare(
          b.creneau?.date_creneau ?? '',
        );
        if (dateCompare !== 0) {
          return dateCompare;
        }
        return (a.creneau?.heure_debut ?? '').localeCompare(b.creneau?.heure_debut ?? '');
      })
      .slice(0, 4);
  });

  ngOnInit(): void {
    this.loadAppointments();
  }

  protected getStatusLabel(status: RendezVousStatus): string {
    return RDV_STATUS_LABELS[status] ?? status;
  }

  protected getStatusColor(status: RendezVousStatus): string {
    return RDV_STATUS_COLORS[status] ?? '#6b7280';
  }

  protected patientInitials(rdv: RendezVousDto): string {
    const prenom = rdv.patient?.prenom ?? '?';
    const nom = rdv.patient?.nom ?? '?';
    return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
  }

  protected relativeRequestTime(createdAt: string): string {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const minutes = Math.max(1, Math.round(diffMs / 60_000));

    if (minutes < 60) {
      return `Il y a ${minutes} min`;
    }

    const hours = Math.round(minutes / 60);
    if (hours < 24) {
      return `Il y a ${hours} h`;
    }

    const days = Math.round(hours / 24);
    return `Il y a ${days} j`;
  }

  protected isToday(dateStr: string | undefined): boolean {
    return dateStr === this.todayKey();
  }

  protected acceptRdv(rdv: RendezVousDto): void {
    this.updateStatus(rdv.id, 'confirmed', 'Demande acceptée.');
  }

  protected refuseRdv(rdv: RendezVousDto): void {
    this.updateStatus(rdv.id, 'refused', 'Demande refusée.');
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
        error: () => this.isLoading.set(false),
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

  private todayKey(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
