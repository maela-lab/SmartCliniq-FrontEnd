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
          import('@shared/components/notifications/portal-notifications-page.component').then(
            (m) => m.PortalNotificationsPageComponent,
          ),
        title: 'SmartCliniq+ | Notifications',
        data: {
          pageTitle: 'Notifications',
          searchPlaceholder: 'Rechercher une notification...',
        },
      },
      {
        path: 'rendez-vous',
        loadComponent: () =>
          import('./pages/patient-rdv/shell/patient-rdv-shell.page').then((m) => m.PatientRdvShellPage),
        loadChildren: () =>
          import('./pages/patient-rdv/patient-rdv.routes').then((m) => m.patientRdvRoutes),
      },
      {
        path: 'messages/contacter-medecin',
        loadComponent: () =>
          import('./pages/patient-message-contact-medecin/patient-message-contact-medecin.page').then(
            (m) => m.PatientMessageContactMedecinPage,
          ),
        title: 'SmartCliniq+ | Contacter un médecin',
        data: {
          pageTitle: 'Contacter un médecin',
          searchPlaceholder: 'Rechercher un médecin...',
        },
      },
      {
        path: 'messages',
        loadComponent: () =>
          import('@shared/components/messages/portal-message-page/portal-message-page.component').then(
            (m) => m.PortalMessagePageComponent,
          ),
        title: 'SmartCliniq+ | Messagerie',
        data: {
          pageTitle: 'Messagerie',
          searchPlaceholder: 'Rechercher une conversation...',
        },
      },
      // {
      //   path: 'medecins',
      //   loadComponent: () =>
      //     import('./pages/patient-medecins/patient-medecins.page').then((m) => m.PatientMedecinsPage),
      //   title: 'SmartCliniq+ | Mes médecins',
      //   data: {
      //     pageTitle: 'Mes médecins',
      //     searchPlaceholder: 'Rechercher un médecin...',
      //   }
      // },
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
