import { Routes } from '@angular/router';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { UserRole } from '@core/models/auth.models';

export const adminRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard([UserRole.Admin])],
    loadComponent: () =>
      import('./layout/admin-shell/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: 'purge-journaux',
        loadComponent: () =>
          import('./pages/admin-log-retention/admin-log-retention.page').then(
            (m) => m.AdminLogRetentionPage,
          ),
        title: 'SmartCliniq+ | Purge des journaux',
        data: {
          pageTitle: 'Purge des journaux',
        },
      },
      {
        path: '',
        loadComponent: () =>
          import('./pages/admin-dashboard/admin-dashboard.page').then((m) => m.AdminDashboardPage),
        title: 'SmartCliniq+ | Tableau de bord',
        data: {
          pageTitle: 'Tableau de bord',
        },
      },
      {
        path: 'utilisateurs',
        loadComponent: () =>
          import('./pages/admin-users/admin-users.page').then((m) => m.AdminUsersPage),
        title: 'SmartCliniq+ | Utilisateurs',
        data: {
          pageTitle: 'Gestion des utilisateurs',
        },
      },
      {
        path: 'activite',
        loadComponent: () =>
          import('./pages/admin-activity/admin-activity.page').then((m) => m.AdminActivityPage),
        title: 'SmartCliniq+ | Activité',
        data: {
          pageTitle: 'Activité & journaux',
        },
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('./pages/admin-profile/admin-profile.page').then((m) => m.AdminProfilePage),
        title: 'SmartCliniq+ | Mon profil',
        data: {
          pageTitle: 'Mon profil',
        },
      },
      {
        path: 'parametres',
        loadComponent: () =>
          import('./pages/admin-settings/admin-settings.page').then((m) => m.AdminSettingsPage),
        title: 'SmartCliniq+ | Paramètres',
        data: {
          pageTitle: 'Paramètres',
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
        },
      },
    ],
  },
];
