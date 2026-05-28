import { Routes } from '@angular/router';

import { guestGuard } from '@core/guards/guest.guard';
import { twoFactorGuard } from '@core/guards/two-factor.guard';
import { Verify2FacteurPage } from '@features/public/pages/public-2mfa/verify-2facteur.page';
import { PublicHomePage } from '@features/public/pages/public-home/public-home.page';
import { PublicLoginPage } from '@features/public/pages/public-login/public-login.page';

export const publicRoutes: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    children: [
      {
        path: '',
        loadComponent: () => PublicHomePage,
        title: 'SmartCliniq+ | Centre de santé',
      },
      {
        path: 'auth/connexion',
        loadComponent: () => PublicLoginPage,
        title: 'SmartCliniq+ | Connexion',
      },
      {
        path: 'auth/verify-2facteur',
        canActivate: [twoFactorGuard],
        loadComponent: () => Verify2FacteurPage,
        title: 'SmartCliniq+ | Verification 2FA',
      },
    ],
  },
];
