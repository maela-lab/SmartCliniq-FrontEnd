import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { PatientNavItem } from '@shared/models/shared.models';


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
    { label: 'Accueil', route: '/portail/patient', icon: icons.grip, exact: true, showOnMobile: true },
    { label: 'RDV', icon: icons.calendarDays, route: '/portail/patient/rendez-vous', showOnMobile: true },
    { label: 'Messages', icon: icons.comment, route: '/portail/patient/messages', showOnMobile: true },
    { label: 'Dossier', icon: icons.stethoscope, route: '/portail/patient/dossier', showOnMobile: true },
    { label: 'Medecins', icon: icons.userDoctor, route: '/portail/patient/medecins', showOnMobile: true },
    //{ label: 'Dossier', icon: icons.stethoscope, route: '/portail/patient/dossier', showOnMobile: true },
    //{ label: 'Ressources', icon: icons.book, showOnMobile: true },
  ];
  protected readonly mobileNavItems: PatientNavItem[] = this.navItems
    .filter((item) => item.showOnMobile)
    .slice(0, 5);

  protected readonly bottomNavItems: PatientNavItem[] = [
    { label: 'Déconnexion', icon: icons.rightFromBracket },
  ];

  protected logout(): void {
    this.authService.logout();
  }
}
