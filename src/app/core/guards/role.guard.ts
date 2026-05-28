import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

import { UserRole } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { AuthTokenService } from '@core/services/auth/auth-token.service';

export function roleGuard(allowedRoles: UserRole[]): CanActivateFn {
  return () => {
    const authTokenService = inject(AuthTokenService);
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authTokenService.isAuthenticated()) {
      return new RedirectCommand(router.parseUrl('/auth/connexion'), { replaceUrl: true });
    }

    const role = authTokenService.getRole();
    if (role && allowedRoles.includes(role)) {
      return true;
    }

    if (role) {
      return new RedirectCommand(router.parseUrl(authService.getRoleHomeRoute(role)), {
        replaceUrl: true,
      });
    }

    authTokenService.clearSession();
    return new RedirectCommand(router.parseUrl('/auth/connexion'), { replaceUrl: true });
  };
}
