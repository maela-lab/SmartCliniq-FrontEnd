import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';

interface PatientNavItem {
  label: string;
  icon: IconDefinition;
  route?: string;
  exact?: boolean;
}

@Component({
  selector: 'app-patient-sidebar',
  imports: [RouterLink, RouterLinkActive, FaIconComponent],
  templateUrl: './patient-sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientSidebarComponent {
  private readonly authService = inject(AuthService);

  protected readonly icons = icons;

  protected readonly navItems: PatientNavItem[] = [
    { label: 'Accueil', route: '/portail/patient', icon: icons.grip, exact: true },
    { label: 'RDV', icon: icons.calendarDays },
    { label: 'Messages', icon: icons.comment },
    { label: 'Dossier', icon: icons.stethoscope },
    { label: 'Ressources', icon: icons.book },
  ];

  protected readonly bottomNavItems: PatientNavItem[] = [
    { label: 'Déconnexion', icon: icons.rightFromBracket },
  ];

  protected logout(): void {
    this.authService.logout();
  }
}
