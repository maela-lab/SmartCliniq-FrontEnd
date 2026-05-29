import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';

export const adminRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Admin])],
    loadComponent: () => import('./pages/admin-home/admin-home.page').then((m) => m.AdminHomePage),
    title: 'SmartCliniq+ | Portail administrateur',
  },
];
