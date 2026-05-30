import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';

interface AdminNavItem {
  label: string;
  icon: IconDefinition;
  route?: string;
  exact?: boolean;
}

@Component({
  selector: 'app-admin-sidebar',
  imports: [RouterLink, RouterLinkActive, FaIconComponent],
  templateUrl: './admin-sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSidebarComponent {
  private readonly authService = inject(AuthService);

  protected readonly icons = icons;

  protected readonly navItems: AdminNavItem[] = [
    { label: 'Accueil', route: '/portail/admin', icon: icons.grip, exact: true },
    { label: 'Centre', icon: icons.gear },
    { label: 'Équipe', icon: icons.user },
    { label: 'Activité', icon: icons.calendarDays },
    { label: 'Paramètres', icon: icons.gear },
  ];

  protected readonly bottomNavItems: AdminNavItem[] = [
    { label: 'Déconnexion', icon: icons.rightFromBracket },
  ];

  protected logout(): void {
    this.authService.logout();
  }
}
