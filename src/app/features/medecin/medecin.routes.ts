import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';

export const medecinRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Medecin])],
    loadComponent: () =>
      import('./layout/medecin-shell/medecin-shell.component').then((m) => m.MedecinShellComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/medecin-dashboard/medecin-dashboard.page').then((m) => m.MedecinDashboardPage),
        title: 'SmartCliniq+ | Mon agenda',
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('./pages/medecin-profile/medecin-profile.page').then((m) => m.MedecinProfilePage),
        title: 'SmartCliniq+ | Mon profil',
      },
    ],
  },
];
