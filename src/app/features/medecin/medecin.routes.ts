import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';
import { MedecinHomePage } from '@features/medecin/pages/medecin-home/medecin-home.page';

export const medecinRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Medecin])],
    component: MedecinHomePage,
    title: 'SmartCliniq+ | Portail médecin',
  },
];
