import { Routes } from '@angular/router';
import {PublicHomePage} from '@features/public/pages/public-home/public-home.page';
import {PublicLoginPage} from '@features/public/pages/public-login/public-login.page';

export const publicRoutes: Routes = [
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
];
