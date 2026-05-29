import { Routes } from '@angular/router';

import { guestGuard } from '@core/guards/guest.guard';
import { twoFactorGuard } from '@core/guards/two-factor.guard';

export const publicRoutes: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/public-home/public-home.page').then((m) => m.PublicHomePage),
        title: 'SmartCliniq+ | Centre de santé',
      },
      {
        path: 'auth/connexion',
        loadComponent: () =>
          import('./pages/public-login/public-login.page').then((m) => m.PublicLoginPage),
        title: 'SmartCliniq+ | Connexion',
      },
      {
        path: 'auth/verify-2facteur',
        canActivate: [twoFactorGuard],
        loadComponent: () =>
          import('./pages/public-2mfa/verify-2facteur.page').then((m) => m.Verify2FacteurPage),
        title: 'SmartCliniq+ | Verification 2FA',
      },
    ],
  },
];
