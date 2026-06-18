import { Routes } from '@angular/router';

import { guestGuard } from '@core/guards/guest.guard';
import { twoFactorGuard } from '@core/guards/two-factor.guard';

export const publicRoutes: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/public-home/public-home.page').then((m) => m.PublicHomePage),
    title: 'SmartCliniq+ | Centre de santé',
  },
  {
    path: 'auth/connexion',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/public-login/public-login.page').then((m) => m.PublicLoginPage),
    title: 'SmartCliniq+ | Connexion',
  },
  {
    path: 'auth/portail/administration',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/admin-login/admin-login.page').then((m) => m.AdminLoginPage),
    title: 'SmartCliniq+ | Portail d\'Administration',
  },
  {
    path: 'auth/portail/medecin',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/medecin-login/medecin-login.page').then((m) => m.MedecinLoginPage),
    title: 'SmartCliniq+ | Portail Médecin',
  },
  {
    path: 'auth/inscription',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/register/register.page').then((m) => m.RegisterPage),
    title: 'SmartCliniq+ | Inscription',
  },
  {
    path: 'auth/mot-de-passe-oublie',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/forgot-password/forgot-password.page').then((m) => m.ForgotPasswordPage),
    title: 'SmartCliniq+ | Mot de passe oublié',
  },
  {
    path: 'reset-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/reset-password/reset-password.page').then((m) => m.ResetPasswordPage),
    title: 'SmartCliniq+ | Nouveau mot de passe',
  },
  {
    path: 'auth/verify-2facteur',
    canActivate: [twoFactorGuard],
    loadComponent: () =>
      import('./pages/public-2mfa/verify-2facteur.page').then((m) => m.Verify2FacteurPage),
    title: 'SmartCliniq+ | Vérification 2FA',
  },
];
