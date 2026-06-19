import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthTokenService } from '@core/services/auth/auth-token.service';
import { AuthService } from '@core/services/auth/auth.service';
import { catchError, finalize, map, Observable, shareReplay, switchMap, throwError } from 'rxjs';

let refreshInFlight$: Observable<string> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authTokenService = inject(AuthTokenService);
  if (!authTokenService.shouldAttachToken(req.url)) {
    return next(req);
  }

  const token = authTokenService.getAuthToken();
  if (!token) {
    return next(req);
  }

  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authReq);
};



export function responseInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  const authService = inject(AuthService);
  const authTokenService = inject(AuthTokenService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || isAuthExemptFromRefresh(req.url)) {
        return throwError(() => error);
      }

      return getRefreshTokenStream(authService, authTokenService).pipe(
        switchMap((token) => next(withAuthHeader(req, token))),
      );
    }),
  );
}

function isAuthExemptFromRefresh(url: string): boolean {
  return (
    url.includes('/auth/refresh') ||
    url.includes('/auth/login') ||
    url.includes('/auth/logout') ||
    url.includes('/auth/verify-two-factor') ||
    url.includes('/auth/resend-two-factor') ||
    url.includes('/auth/verify-email') ||
    url.includes('/auth/resend-verification-email')
  );
}

function withAuthHeader(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}

function getRefreshTokenStream(
  authService: AuthService,
  authTokenService: AuthTokenService,
): Observable<string> {
  if (!refreshInFlight$) {
    refreshInFlight$ = authService.refresh().pipe(
      map(() => {
        const refreshedToken = authTokenService.getAuthToken();
        if (!refreshedToken) {
          throw new Error('Session expirée. Veuillez vous reconnecter.');
        }
        return refreshedToken;
      }),
      catchError((refreshError) => {
        authService.logout({ silent: true });
        return throwError(() => refreshError);
      }),
      finalize(() => {
        refreshInFlight$ = null;
      }),
      shareReplay(1),
    );
  }

  return refreshInFlight$;
}
