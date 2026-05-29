import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';

export const patientRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Patient])],
    loadComponent: () =>
      import('./layout/patient-shell/patient-shell.component').then((m) => m.PatientShellComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/patient-dashboard/patient-dashboard.page').then((m) => m.PatientDashboardPage),
        title: 'SmartCliniq+ | Mes rendez-vous',
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('./pages/patient-profile/patient-profile.page').then((m) => m.PatientProfilePage),
        title: 'SmartCliniq+ | Mon profil',
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./pages/patient-notifications/patient-notifications.page').then(
            (m) => m.PatientNotificationsPage,
          ),
        title: 'SmartCliniq+ | Notifications',
      },
    ],
  },
];
