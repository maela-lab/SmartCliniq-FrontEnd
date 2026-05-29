import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('@features/public/public.routes').then((m) => m.publicRoutes),
  },
  {
    path: 'portail/patient',
    loadChildren: () => import('@features/patient/patient.routes').then((m) => m.patientRoutes),
  },
  {
    path: 'portail/medecin',
    loadChildren: () => import('@features/medecin/medecin.routes').then((m) => m.medecinRoutes),
  },
  {
    path: 'portail/admin',
    loadChildren: () => import('@features/admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
