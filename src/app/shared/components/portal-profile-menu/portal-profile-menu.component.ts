import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';

@Component({
  selector: 'app-portal-profile-menu',
  imports: [FaIconComponent],
  templateUrl: './portal-profile-menu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortalProfileMenuComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly user = input<UtilisateurDto | null>(null);
  readonly profileRoute = input.required<string>();
  readonly settingsRoute = input('#');
  readonly namePrefix = input('');
  readonly roleLabel = input.required<string>();
  readonly menuOpenChange = output<boolean>();

  protected readonly icons = icons;
  protected readonly isOpen = signal(false);

  protected readonly userInitials = computed(() => {
    const currentUser = this.user();
    if (!currentUser) {
      return 'SC';
    }

    return `${currentUser.prenom.charAt(0).toUpperCase()}${currentUser.nom.charAt(0).toUpperCase()}`;
  });

  protected readonly displayName = computed(() => {
    const currentUser = this.user();
    if (!currentUser) {
      return 'Utilisateur';
    }

    return `${this.namePrefix()}${currentUser.prenom} ${currentUser.nom}`;
  });

  protected toggleMenu(): void {
    this.isOpen.update((open) => {
      const next = !open;
      this.menuOpenChange.emit(next);
      return next;
    });
  }

  close(): void {
    if (!this.isOpen()) {
      return;
    }

    this.isOpen.set(false);
    this.menuOpenChange.emit(false);
  }

  protected closeMenu(): void {
    this.close();
  }

  protected openProfile(): void {
    this.closeMenu();
    void this.router.navigateByUrl(this.profileRoute());
  }

  protected openSettings(): void {
    this.closeMenu();
    const route = this.settingsRoute();
    if (route && route !== '#') {
      void this.router.navigateByUrl(route);
    }
  }

  protected logout(): void {
    this.closeMenu();
    this.authService.logout();
  }
}
