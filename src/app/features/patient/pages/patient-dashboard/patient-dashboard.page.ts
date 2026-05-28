import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';

@Component({
  selector: 'app-patient-dashboard-page',
  imports: [FaIconComponent],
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
  protected readonly isNotificationsOpen = signal(false);
  protected readonly fakeNotifications = [
    {
      id: 'notif-1',
      title: 'Rappel de rendez-vous',
      message: 'Vous avez un rendez-vous demain a 09:30.',
    },
    {
      id: 'notif-2',
      title: 'Nouveau message',
      message: 'Votre medecin a ajoute une reponse dans votre dossier.',
    },
  ];
  protected readonly userInitials = computed(() => {
    const currentUser = this.user();
    if (!currentUser) {
      return 'PT';
    }

    const first = currentUser.prenom.charAt(0).toUpperCase();
    const last = currentUser.nom.charAt(0).toUpperCase();
    return `${first}${last}`;
  });

  constructor() {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });
  }

  protected toggleNotificationsDropdown(): void {
    this.isNotificationsOpen.update((isOpen) => !isOpen);
  }

  protected openProfilePage(): void {
    this.isNotificationsOpen.set(false);
    void this.router.navigateByUrl('/portail/patient/profil');
  }

  protected openNotificationsPage(): void {
    this.isNotificationsOpen.set(false);
    void this.router.navigateByUrl('/portail/patient/notifications');
  }
}
