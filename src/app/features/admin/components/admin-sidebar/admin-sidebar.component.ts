import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';

interface AdminNavItem {
  label: string;
  icon: IconDefinition;
  showOnMobile?: boolean;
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
    { label: 'Accueil', route: '/portail/admin', icon: icons.grip, exact: true, showOnMobile: true },
    { label: 'Utilisateurs', route: '/portail/admin/utilisateurs', icon: icons.user, showOnMobile: true },
    { label: 'Activité', route: '/portail/admin/activite', icon: icons.calendarDays, showOnMobile: true },
    {
      label: 'Purge',
      route: '/portail/admin/purge-journaux',
      icon: icons.clock,
      showOnMobile: true,
    },
    {
      label: 'Paramètres',
      route: '/portail/admin/parametres',
      icon: icons.gear,
      showOnMobile: true,
    },
  ];
  protected readonly mobileNavItems: AdminNavItem[] = this.navItems.filter((item) => item.showOnMobile);

  protected readonly bottomNavItems: AdminNavItem[] = [
    { label: 'Déconnexion', icon: icons.rightFromBracket },
  ];

  protected logout(): void {
    this.authService.logout();
  }
}
