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
import { finalize, forkJoin } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { DemandeAccesDto, DOSSIER_ACCESS_REQUEST_LABELS } from '@core/models/dossier-medical.models';
import { NotificationDto } from '@core/models/notification.models';
import { PatientMedecinHistorySummaryDto } from '@core/models/patient-medecin-history.models';
import { RendezVousDto } from '@core/models/rdv.models';
import { AuthService } from '@core/services/auth/auth.service';
import { DossierMedicalService } from '@core/services/dossier-medical/dossier-medical.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import { ToastService } from '@shared/components/toast/toast.service';
import {
  canCancelRdv,
  formatRdvDate,
  formatRdvTime,
  getRdvStatusColor,
  getRdvStatusLabel,
  medecinInitials,
} from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-patient-dashboard-page',
  imports: [DatePipe, FaIconComponent, RouterLink],
  templateUrl: './patient-dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDashboardPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly rdvService = inject(RendezVousService);
  private readonly dossierMedicalService = inject(DossierMedicalService);
  private readonly notificationService = inject(NotificationService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly formatDate = formatRdvDate;
  protected readonly formatTime = formatRdvTime;
  protected readonly getStatusLabel = getRdvStatusLabel;
  protected readonly getStatusColor = getRdvStatusColor;
  protected readonly canCancel = canCancelRdv;
  protected readonly requestLabels = DOSSIER_ACCESS_REQUEST_LABELS;

  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly isRespondingRequestId = signal<string | null>(null);
  protected readonly allRdvs = signal<RendezVousDto[]>([]);
  protected readonly medecinSummary = signal<PatientMedecinHistorySummaryDto | null>(null);
  protected readonly pendingRequests = signal<DemandeAccesDto[]>([]);
  protected readonly notifications = signal<NotificationDto[]>([]);
  protected readonly unreadNotifications = signal(0);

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

  protected readonly medecinCount = computed(
    () => this.medecinSummary()?.total_medecins ?? 0,
  );

  protected readonly upcomingAppointments = computed(() => {
    const today = this.todayKey();
    return [...this.allRdvs()]
      .filter(
        (r) =>
          (r.status === 'confirmed' || r.status === 'pending') &&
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
      .slice(0, 5);
  });

  protected readonly recentNotifications = computed(() => this.notifications().slice(0, 4));

  ngOnInit(): void {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });

    this.loadDashboard();
  }

  protected doctorInitials(rdv: RendezVousDto): string {
    const prenom = rdv.medecin?.prenom ?? '?';
    const nom = rdv.medecin?.nom ?? '?';
    return medecinInitials(prenom, nom);
  }

  protected isToday(dateStr: string | undefined): boolean {
    return dateStr === this.todayKey();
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
          this.toastService.success(accept ? 'Accès accordé au médecin.' : 'Demande refusée.');
        },
        error: (err: Error) => this.toastService.error(err.message),
      });
  }

  private loadDashboard(): void {
    this.isLoading.set(true);
    this.error.set(null);

    forkJoin({
      rdvs: this.rdvService.getMyRendezVous(),
      medecins: this.rdvService.getMesMedecinsHistory(),
      requests: this.dossierMedicalService.listPendingAccessRequests(),
      notifs: this.notificationService.list({ limit: 5 }),
    })
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ rdvs, medecins, requests, notifs }) => {
          this.allRdvs.set(rdvs.rendez_vous ?? []);
          this.medecinSummary.set(medecins.summary);
          this.pendingRequests.set(requests.demandes ?? []);
          this.notifications.set(notifs.notifications ?? []);
          this.unreadNotifications.set(notifs.unread_count ?? 0);
        },
        error: (err: Error) => this.error.set(err.message),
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
