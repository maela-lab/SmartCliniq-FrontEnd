import { Routes } from '@angular/router';

import { adminRoutes } from '@features/admin/admin.routes';
import { medecinRoutes } from '@features/medecin/medecin.routes';
import { patientRoutes } from '@features/patient/patient.routes';
import { publicRoutes } from '@features/public/public.routes';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => publicRoutes,
  },
  {
    path: 'portail/patient',
    loadChildren: () => patientRoutes,
  },
  {
    path: 'portail/medecin',
    loadChildren: () => medecinRoutes,
  },
  {
    path: 'portail/admin',
    loadChildren: () => adminRoutes,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
