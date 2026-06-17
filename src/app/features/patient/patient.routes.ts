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
        data: {
          pageTitle: 'Tableau de bord',
          searchPlaceholder: 'Rechercher un rendez-vous, un médecin...',
        },
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('./pages/patient-profile/patient-profile.page').then((m) => m.PatientProfilePage),
        title: 'SmartCliniq+ | Mon profil',
        data: {
          pageTitle: 'Mon profil',
          searchPlaceholder: 'Rechercher dans mon profil...',
        },
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./pages/patient-notifications/patient-notifications.page').then(
            (m) => m.PatientNotificationsPage,
          ),
        title: 'SmartCliniq+ | Notifications',
        data: {
          pageTitle: 'Notifications',
          searchPlaceholder: 'Rechercher une notification...',
        },
      },
      {
        path: 'messages',
        loadComponent: () =>
          import('./pages/patient-message/message.page').then((m) => m.PatientMessagePage),
        title: 'SmartCliniq+ | Messagerie',
        data: {
          pageTitle: 'Messagerie',
          searchPlaceholder: 'Rechercher une conversation...',
        },
      },
      {
        path: 'dossier',
        loadComponent: () =>
          import('./pages/patient-dossier/patient-dossier.page').then((m) => m.PatientDossierPage),
        title: 'SmartCliniq+ | Dossier médical',
        data: {
          pageTitle: 'Dossier médical',
          searchPlaceholder: 'Rechercher dans le dossier médical...',
        },
      },
    ],
  },
];
