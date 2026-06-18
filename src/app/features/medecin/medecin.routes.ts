import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';

export const medecinRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Medecin])],
    loadComponent: () =>
      import('./layout/medecin-shell/medecin-shell.component').then((m) => m.MedecinShellComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/medecin-dashboard/medecin-dashboard.page').then((m) => m.MedecinDashboardPage),
        title: 'SmartCliniq+ | Tableau de bord',
        data: {
          pageTitle: 'Tableau de bord',
          searchPlaceholder: 'Rechercher un patient, un rendez-vous...',
        },
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('./pages/medecin-profile/medecin-profile.page').then((m) => m.MedecinProfilePage),
        title: 'SmartCliniq+ | Mon profil',
        data: {
          pageTitle: 'Mon profil',
          searchPlaceholder: 'Rechercher dans mon profil...',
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
          searchPlaceholder: 'Rechercher une conversation, un patient...',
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
        }
      },
      {
        path: 'patients',
        loadComponent: () =>
          import('./pages/medecin-patients/medecin-patients.page').then(
            (m) => m.MedecinPatientsPage,
          ),
        title: 'SmartCliniq+ | Mes patients',
        data: {
          pageTitle: 'Mes patients',
          searchPlaceholder: 'Rechercher un patient...',
        },
      },
      {
        path: 'dossier/:patientId',
        loadComponent: () =>
          import('./pages/medecin-dossier/medecin-dossier.page').then(
            (m) => m.MedecinDossierPage,
          ),
        title: 'SmartCliniq+ | Dossier patient',
        data: {
          pageTitle: 'Dossier patient',
          searchPlaceholder: 'Rechercher dans le dossier...',
        },
      },
      {
        path: 'rendez-vous',
        loadComponent: () =>
          import('./pages/medecin-rdv/medecin-rdv.page').then((m) => m.MedecinRdvPage),
        title: 'SmartCliniq+ | Mon agenda',
        data: {
          pageTitle: 'Mon agenda',
          searchPlaceholder: 'Rechercher un patient, un rendez-vous...',
        },
      },
      {
        path: 'disponibilites',
        loadComponent: () =>
          import('./pages/medecin-availability/medecin-availability.page').then(
            (m) => m.MedecinAvailabilityPage
          ),
        title: 'SmartCliniq+ | Mes disponibilités',
        data: {
          pageTitle: 'Mes disponibilités',
          searchPlaceholder: 'Rechercher dans mes disponibilités...',
        },
      },
    ],
  },
];
