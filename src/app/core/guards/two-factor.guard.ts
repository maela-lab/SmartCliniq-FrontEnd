import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

import { AuthService } from '@core/services/auth/auth.service';

/** Autorise l'acces uniquement lorsqu'une verification 2FA est en cours. */
export const twoFactorGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const verifyToken = route.queryParamMap.get('verify_token');
  const email = route.queryParamMap.get('email');
  const fromRedirect = authService.prepareTwoFactorFromRedirect(verifyToken, email);

  if (fromRedirect || authService.hasPendingTwoFactorContext()) {
    return true;
  }

  return new RedirectCommand(router.parseUrl('/auth/connexion'), { replaceUrl: true });
};
