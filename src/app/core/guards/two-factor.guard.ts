import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

import { AuthPortalMismatchError } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

/** Autorise l'acces uniquement lorsqu'une verification 2FA est en cours. */
export const twoFactorGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  const verifyToken = route.queryParamMap.get('verify_token');
  const email = route.queryParamMap.get('email');
  const role = route.queryParamMap.get('role');
  const fromRedirect = authService.prepareTwoFactorFromRedirect(verifyToken, email, role);

  if (fromRedirect instanceof AuthPortalMismatchError) {
    toastService.warning(fromRedirect.message);
    return new RedirectCommand(router.parseUrl(authService.getRoleLoginRoute(fromRedirect.actualRole)), {
      replaceUrl: true,
    });
  }

  if (fromRedirect || authService.hasPendingTwoFactorContext()) {
    return true;
  }

  return new RedirectCommand(router.parseUrl('/auth/connexion'), { replaceUrl: true });
};
