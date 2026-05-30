import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { PortalProfileMenuComponent } from '@shared/components/portal-profile-menu/portal-profile-menu.component';

@Component({
  selector: 'app-medecin-dashboard-page',
  imports: [FaIconComponent, PortalProfileMenuComponent],
  templateUrl: './medecin-dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex h-full min-h-0 flex-1 flex-col overflow-hidden',
  },
})
export class MedecinDashboardPage {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  private readonly profileMenu = viewChild(PortalProfileMenuComponent);
  protected readonly isNotificationsOpen = signal(false);
  protected readonly fakeNotifications = [
    {
      id: 'notif-1',
      title: 'Nouveau rendez-vous',
      message: 'Un patient a réservé un créneau demain à 14:00.',
    },
    {
      id: 'notif-2',
      title: 'Message patient',
      message: 'Une nouvelle question a été envoyée depuis l\'espace patient.',
    },
  ];
  constructor() {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });
  }

  protected toggleNotificationsDropdown(): void {
    const nextOpen = !this.isNotificationsOpen();

    if (nextOpen) {
      this.profileMenu()?.close();
    }

    this.isNotificationsOpen.set(nextOpen);
  }

  protected onProfileMenuOpenChange(isOpen: boolean): void {
    if (isOpen) {
      this.isNotificationsOpen.set(false);
    }
  }
}
