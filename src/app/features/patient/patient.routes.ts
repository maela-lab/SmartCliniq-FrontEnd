import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';
import { PatientShellComponent } from '@features/patient/layout/patient-shell/patient-shell.component';
import { PatientDashboardPage } from '@features/patient/pages/patient-dashboard/patient-dashboard.page';
import { PatientNotificationsPage } from '@features/patient/pages/patient-notifications/patient-notifications.page';
import { PatientProfilePage } from '@features/patient/pages/patient-profile/patient-profile.page';

export const patientRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Patient])],
    component: PatientShellComponent,
    children: [
      {
        path: '',
        component: PatientDashboardPage,
        title: 'SmartCliniq+ | Mes rendez-vous',
      },
      {
        path: 'profil',
        component: PatientProfilePage,
        title: 'SmartCliniq+ | Mon profil',
      },
      {
        path: 'notifications',
        component: PatientNotificationsPage,
        title: 'SmartCliniq+ | Notifications',
      },
    ],
  },
];
