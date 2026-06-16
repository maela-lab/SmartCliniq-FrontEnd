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
        path: '',
        loadComponent: () =>
          import('./pages/admin-dashboard/admin-dashboard.page').then((m) => m.AdminDashboardPage),
        title: 'SmartCliniq+ | Administration',
        data: {
          pageTitle: 'Administration',
          searchPlaceholder: 'Rechercher un utilisateur, une activité...',
        },
      },
      {
        path: 'activite',
        loadComponent: () =>
          import('./pages/admin-activity/admin-activity.page').then((m) => m.AdminActivityPage),
        title: 'SmartCliniq+ | Activité',
        data: {
          pageTitle: 'Activité & journaux',
          searchPlaceholder: 'Rechercher une requête, un utilisateur...',
        },
      },
      {
        path: 'profil',
        loadComponent: () =>
          import('./pages/admin-profile/admin-profile.page').then((m) => m.AdminProfilePage),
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
    ],
  },
];
