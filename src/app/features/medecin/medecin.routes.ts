import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';

export const medecinRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Medecin])],
    loadComponent: () =>
      import('./pages/medecin-home/medecin-home.page').then((m) => m.MedecinHomePage),
    title: 'SmartCliniq+ | Portail médecin',
  },
];
