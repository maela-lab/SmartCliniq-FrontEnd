import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';

@Component({
  selector: 'app-medecin-profile-page',
  templateUrl: './medecin-profile.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex h-full min-h-0 flex-1 flex-col overflow-hidden',
  },
})
export class MedecinProfilePage {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly userInitials = computed(() => {
    const currentUser = this.user();
    if (!currentUser) {
      return 'MD';
    }
    return `${currentUser.prenom.charAt(0).toUpperCase()}${currentUser.nom.charAt(0).toUpperCase()}`;
  });

  constructor() {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });
  }
}
