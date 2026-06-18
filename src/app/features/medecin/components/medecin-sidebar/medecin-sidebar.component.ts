import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';

interface MedecinNavItem {
  label: string;
  icon: IconDefinition;
  showOnMobile?: boolean;
  route?: string;
  exact?: boolean;
}

@Component({
  selector: 'app-medecin-sidebar',
  imports: [RouterLink, RouterLinkActive, FaIconComponent],
  templateUrl: './medecin-sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinSidebarComponent {
  private readonly authService = inject(AuthService);

  protected readonly icons = icons;

  protected readonly navItems: MedecinNavItem[] = [
    { label: 'Accueil', route: '/portail/medecin', icon: icons.grip, exact: true, showOnMobile: true },
    { label: 'Agenda', icon: icons.calendarDays, showOnMobile: true },
    { label: 'Disponibilités', route: '/portail/medecin/disponibilites', icon: icons.clock, showOnMobile: true },
    { label: 'Patients', icon: icons.user, showOnMobile: true },
    { label: 'Messages', icon: icons.comment, route: '/portail/medecin/messages', showOnMobile: true },
    { label: 'Consultations', icon: icons.stethoscope, showOnMobile: true },
  ];
  protected readonly mobileNavItems: MedecinNavItem[] = this.navItems
    .filter((item) => item.showOnMobile)
    .slice(0, 5);

  protected readonly bottomNavItems: MedecinNavItem[] = [
    { label: 'Déconnexion', icon: icons.rightFromBracket },
  ];

  protected logout(): void {
    this.authService.logout();
  }
}
