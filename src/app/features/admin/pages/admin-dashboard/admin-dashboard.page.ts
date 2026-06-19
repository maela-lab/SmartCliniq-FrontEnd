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
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import {
  AdminDashboardDto,
  OverallStatus,
  ServiceStatus,
  ServiceStatusDto,
} from '@core/models/admin-dashboard.models';
import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { AdminDashboardService } from '@features/admin/services/admin-dashboard.service';

@Component({
  selector: 'app-admin-dashboard-page',
  imports: [DatePipe, FaIconComponent, RouterLink],
  templateUrl: './admin-dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly dashboardService = inject(AdminDashboardService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;

  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly dashboard = signal<AdminDashboardDto | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly isRefreshing = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly todayLabel = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  protected readonly overallLabel = computed(() => {
    const status = this.dashboard()?.overall_status;
    switch (status) {
      case 'healthy':
        return 'Plateforme opérationnelle';
      case 'degraded':
        return 'Service dégradé';
      case 'down':
        return 'Incident critique';
      default:
        return 'État inconnu';
    }
  });

  protected readonly totalUsers = computed(() => {
    const stats = this.dashboard()?.stats;
    if (!stats) {
      return 0;
    }
    return stats.total_patients + stats.total_medecins + stats.total_admins;
  });

  protected readonly stats = computed(
    () =>
      this.dashboard()?.stats ?? {
        total_patients: 0,
        total_medecins: 0,
        total_admins: 0,
        inactive_accounts: 0,
        pending_deletions: 0,
      },
  );

  ngOnInit(): void {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });

    this.loadDashboard();
  }

  protected refreshDashboard(): void {
    this.loadDashboard(true);
  }

  protected serviceIcon(key: string): IconDefinition {
    switch (key) {
      case 'mongodb':
        return this.icons.database;
      case 'redis':
        return this.icons.server;
      case 'celery':
        return this.icons.bolt;
      case 'mail':
        return this.icons.envelope;
      default:
        return this.icons.circleInfo;
    }
  }

  protected statusBadgeClass(status: ServiceStatus | OverallStatus | undefined): string {
    switch (status) {
      case 'connected':
      case 'healthy':
        return 'bg-[#e8f8ef] text-[#1a7f4b]';
      case 'degraded':
        return 'bg-[#fff4e8] text-[#b86b00]';
      default:
        return 'bg-[#fde8e8] text-[#c0392b]';
    }
  }

  protected statusLabel(status: ServiceStatus | OverallStatus | undefined): string {
    switch (status) {
      case 'connected':
        return 'Connecté';
      case 'degraded':
        return 'Dégradé';
      case 'disconnected':
        return 'Hors ligne';
      case 'healthy':
        return 'Opérationnel';
      case 'down':
        return 'Indisponible';
      default:
        return '-';
    }
  }

  protected cardAccentClass(status: ServiceStatus | undefined): string {
    switch (status) {
      case 'connected':
        return 'border-[#bbf7d0]/60 from-[#f0fdf4] to-white';
      case 'degraded':
        return 'border-[#fde68a]/60 from-[#fffbeb] to-white';
      default:
        return 'border-[#fecaca]/60 from-[#fff5f5] to-white';
    }
  }

  protected metadataEntries(service: ServiceStatusDto): Array<{ key: string; value: string }> {
    return Object.entries(service.metadata ?? {})
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => ({
        key: this.metadataLabel(key),
        value: String(value),
      }));
  }

  private loadDashboard(isRefresh = false): void {
    if (isRefresh) {
      this.isRefreshing.set(true);
    } else {
      this.isLoading.set(true);
    }
    this.error.set(null);

    this.dashboardService
      .getDashboard()
      .pipe(
        finalize(() => {
          this.isLoading.set(false);
          this.isRefreshing.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.dashboard.set(data),
        error: (err: Error) => this.error.set(err.message),
      });
  }

  private metadataLabel(key: string): string {
    const labels: Record<string, string> = {
      database: 'Base',
      log_buffer_pending: 'Journaux en attente',
      workers_online: 'Workers',
      worker_names: 'Instances',
      host: 'Hôte',
      port: 'Port',
    };
    return labels[key] ?? key;
  }
}
