import { Routes } from '@angular/router';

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
    path: '**',
    redirectTo: '',
  },
];
