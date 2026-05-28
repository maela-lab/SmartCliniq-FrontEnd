import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';
import { AdminHomePage } from '@features/admin/pages/admin-home/admin-home.page';

export const adminRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Admin])],
    component: AdminHomePage,
    title: 'SmartCliniq+ | Portail administrateur',
  },
];
