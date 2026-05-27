import { Routes } from '@angular/router';

import { PatientShellComponent } from '@features/patient/layout/patient-shell/patient-shell.component';
import { PatientDashboardPage } from '@features/patient/pages/patient-dashboard/patient-dashboard.page';

export const patientRoutes: Routes = [
  {
    path: '',
    component: PatientShellComponent,
    children: [
      {
        path: '',
        component: PatientDashboardPage,
        title: 'SmartCliniq+ | Mes rendez-vous',
      },
    ],
  },
];
