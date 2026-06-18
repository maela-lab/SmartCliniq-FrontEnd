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
        title: 'SmartCliniq+ | Mon agenda',
        data: {
          pageTitle: 'Mon agenda',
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
