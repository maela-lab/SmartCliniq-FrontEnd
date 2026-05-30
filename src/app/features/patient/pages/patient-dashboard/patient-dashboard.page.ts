import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { PortalProfileMenuComponent } from '@shared/components/portal-profile-menu/portal-profile-menu.component';

@Component({
  selector: 'app-patient-dashboard-page',
  imports: [FaIconComponent, PortalProfileMenuComponent],
  templateUrl: './patient-dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex h-full min-h-0 flex-1 flex-col overflow-hidden',
  },
})
export class PatientDashboardPage {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly icons = icons;
  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  private readonly profileMenu = viewChild(PortalProfileMenuComponent);
  protected readonly isNotificationsOpen = signal(false);
  protected readonly fakeNotifications = [
    {
      id: 'notif-1',
      title: 'Rappel de rendez-vous',
      message: 'Vous avez un rendez-vous demain à 09:30.',
    },
    {
      id: 'notif-2',
      title: 'Nouveau message',
      message: 'Votre médecin a ajouté une réponse dans votre dossier.',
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

  protected openNotificationsPage(): void {
    this.isNotificationsOpen.set(false);
    void this.router.navigateByUrl('/portail/patient/notifications');
  }
}
