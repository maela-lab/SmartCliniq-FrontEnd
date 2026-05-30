import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';

interface MedecinNavItem {
  label: string;
  icon: IconDefinition;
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
    { label: 'Accueil', route: '/portail/medecin', icon: icons.grip, exact: true },
    { label: 'Agenda', icon: icons.calendarDays },
    { label: 'Patients', icon: icons.user },
    { label: 'Messages', icon: icons.comment },
    { label: 'Consultations', icon: icons.stethoscope },
  ];

  protected readonly bottomNavItems: MedecinNavItem[] = [
    { label: 'Déconnexion', icon: icons.rightFromBracket },
  ];

  protected logout(): void {
    this.authService.logout();
  }
}
