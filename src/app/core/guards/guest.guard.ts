import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

import { AuthService } from '@core/services/auth/auth.service';
import { AuthTokenService } from '@core/services/auth/auth-token.service';

/** Bloque l'accès aux pages publiques (accueil, connexion) si l'utilisateur est déjà connecté. */
export const guestGuard: CanActivateFn = () => {
  const authTokenService = inject(AuthTokenService);
  const authService = inject(AuthService);
  const router = inject(Router);

  const role = authTokenService.getRole();
  if (authTokenService.isAuthenticated() && role) {
    return new RedirectCommand(router.parseUrl(authService.getRoleHomeRoute(role)), {
      replaceUrl: true,
    });
  }

  return true;
};
