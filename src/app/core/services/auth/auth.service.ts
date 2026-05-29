import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, throwError } from 'rxjs';

import {
  LoginRequestDto,
  LoginResponseDto,
  LogoutRequestDto,
  ResponseBaseDto,
  UserRole,
  UtilisateurDto,
  ResendTwoFactorRequestDto,
  VerifyTwoFactorRequestDto,
} from '@core/models/auth.models';
import { AuthTokenService } from '@core/services/auth/auth-token.service';
import { environment } from '@environments/environment';
import { ToastService } from '@shared/components/toast/toast.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private static readonly TWO_FACTOR_CONTEXT_KEY = 'two_factor_context';

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly authTokenService = inject(AuthTokenService);
  private readonly toastService = inject(ToastService);

  login(email: string, motDePasse: string): Observable<LoginResult> {
    const body: LoginRequestDto = {
      email,
      mot_de_passe: motDePasse,
    };

    return this.http.post<LoginResponseDto>(`${environment.API_URL}/auth/login`, body).pipe(
      map((response) => this.handleLoginResponse(response, email)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  verifyTwoFactorLogin(code: string): Observable<UtilisateurDto> {
    const context = this.getTwoFactorContext();
    if (!context) {
      return throwError(() => new Error('Verification expirée. Veuillez vous reconnecter.'));
    }

    const body: VerifyTwoFactorRequestDto = {
      email: context.email,
      verify_token: context.verifyToken,
      code: code.trim().toUpperCase(),
    };

    return this.http.post<LoginResponseDto>(`${environment.API_URL}/auth/verify-two-factor`, body).pipe(
      map((response) => this.handleVerifiedLoginResponse(response)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  resendTwoFactorCode(): Observable<string> {
    const context = this.getTwoFactorContext();
    if (!context) {
      return throwError(() => new Error('Verification expirée. Veuillez vous reconnecter.'));
    }

    const body: ResendTwoFactorRequestDto = {
      email: context.email,
      verify_token: context.verifyToken,
    };

    return this.http.post<LoginResponseDto>(`${environment.API_URL}/auth/resend-two-factor`, body).pipe(
      map((response) => this.handleResendTwoFactorResponse(response, context.email)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  prepareTwoFactorFromRedirect(verifyToken: string | null, email: string | null): boolean {
    if (!verifyToken || !email) {
      return false;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedToken = verifyToken.trim();

    if (!normalizedEmail || !normalizedToken) {
      return false;
    }

    const existing = this.getTwoFactorContext();
    if (existing && (existing.email !== normalizedEmail || existing.verifyToken !== normalizedToken)) {
      return false;
    }

    this.setTwoFactorContext({
      email: normalizedEmail,
      verifyToken: normalizedToken,
    });
    return true;
  }

  hasPendingTwoFactorContext(): boolean {
    return this.getTwoFactorContext() !== null;
  }

  logout(): void {
    const refreshToken = this.authTokenService.getRefreshToken();
    const body: LogoutRequestDto | null = refreshToken ? { refresh_token: refreshToken } : null;

    this.http
      .post<ResponseBaseDto>(`${environment.API_URL}/auth/logout`, body)
      .pipe(
        catchError(() =>
          of({
            success: true,
            message: 'Déconnexion réussie.',
          } satisfies ResponseBaseDto),
        ),
        finalize(() => {
          this.authTokenService.clearSession();
          void this.router.navigateByUrl('/auth/connexion', { replaceUrl: true });
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.toastService.success(response.message ?? 'Déconnexion réussie.');
            return;
          }
          this.toastService.warning(response.message ?? 'Déconnexion effectuée.');
        },
      });
  }

  getCurrentUser(): UtilisateurDto | null {
    return this.authTokenService.getUser();
  }

  getMe(): Observable<UtilisateurDto> {
    return this.http.get<UtilisateurDto>(`${environment.API_URL}/auth/me`).pipe(
      map((user) => this.handleMeResponse(user)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  isAuthenticated(): boolean {
    return this.authTokenService.isAuthenticated();
  }

  navigateToRoleHome(role: UserRole): void {
    void this.router.navigateByUrl(this.getRoleHomeRoute(role), { replaceUrl: true });
  }

  getRoleHomeRoute(role: UserRole): string {
    switch (role) {
      case UserRole.Patient:
        return '/portail/patient';
      case UserRole.Medecin:
        return '/portail/medecin';
      case UserRole.Admin:
        return '/portail/admin';
    }
  }

  private handleLoginResponse(response: LoginResponseDto, fallbackEmail: string): LoginResult {
    if (!response.success) {
      throw new Error(response.message ?? 'Connexion impossible.');
    }

    if (response.requires_two_factor) {
      const verifyToken = response.verify_token?.trim();
      const redirectTo = response.redirect_to?.trim();
      const email = response.user?.email ?? fallbackEmail;

      if (!verifyToken || !redirectTo || !email) {
        throw new Error(response.message ?? 'Verification a deux facteurs indisponible.');
      }

      this.setTwoFactorContext({
        email: email.trim().toLowerCase(),
        verifyToken,
      });

      return {
        status: 'two-factor-required',
        redirectTo,
      };
    }

    return {
      status: 'authenticated',
      user: this.handleVerifiedLoginResponse(response),
    };
  }

  private handleResendTwoFactorResponse(response: LoginResponseDto, email: string): string {
    if (!response.success) {
      throw new Error(response.message ?? 'Impossible de renvoyer le code de verification.');
    }

    const verifyToken = response.verify_token?.trim();
    if (!verifyToken) {
      throw new Error(response.message ?? 'Reponse de renvoi invalide.');
    }

    this.setTwoFactorContext({
      email,
      verifyToken,
    });

    return response.message ?? 'Nouveau code de verification envoye par e-mail.';
  }

  private handleVerifiedLoginResponse(response: LoginResponseDto): UtilisateurDto {
    if (!response.success) {
      throw new Error(response.message ?? 'Connexion impossible.');
    }

    const accessToken = response.token?.access_token;
    const refreshToken = response.token?.refresh_token;
    const user = response.user;

    if (!accessToken || !refreshToken || !user) {
      throw new Error(response.message ?? 'Réponse de connexion invalide.');
    }

    if (!Object.values(UserRole).includes(user.role)) {
      throw new Error('Rôle utilisateur non reconnu.');
    }

    this.authTokenService.setSession({
      accessToken,
      refreshToken,
      user,
    });
    this.clearTwoFactorContext();

    return user;
  }

  private handleMeResponse(user: UtilisateurDto): UtilisateurDto {
    if (!Object.values(UserRole).includes(user.role)) {
      throw new Error('Rôle utilisateur non reconnu.');
    }

    const accessToken = this.authTokenService.getAuthToken();
    const refreshToken = this.authTokenService.getRefreshToken();

    if (!accessToken || !refreshToken) {
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }

    this.authTokenService.setSession({
      accessToken,
      refreshToken,
      user,
    });

    return user;
  }

  private setTwoFactorContext(context: TwoFactorContext): void {
    sessionStorage.setItem(AuthService.TWO_FACTOR_CONTEXT_KEY, JSON.stringify(context));
  }

  private getTwoFactorContext(): TwoFactorContext | null {
    const raw = sessionStorage.getItem(AuthService.TWO_FACTOR_CONTEXT_KEY);
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<TwoFactorContext>;
      if (typeof parsed.email !== 'string' || typeof parsed.verifyToken !== 'string') {
        return null;
      }
      return {
        email: parsed.email,
        verifyToken: parsed.verifyToken,
      };
    } catch {
      return null;
    }
  }

  private clearTwoFactorContext(): void {
    sessionStorage.removeItem(AuthService.TWO_FACTOR_CONTEXT_KEY);
  }

  private toAuthError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = this.extractBackendErrorMessage(error);

      if (backendMessage) {
        return new Error(backendMessage);
      }

      if (error.status === 401 || error.status === 403) {
        return new Error('Email ou mot de passe incorrect.');
      }

      return new Error('Une erreur est survenue. Réessayez plus tard.');
    }

    if (error instanceof Error) {
      return error;
    }

    return new Error('Une erreur est survenue. Réessayez plus tard.');
  }

  private extractBackendErrorMessage(error: HttpErrorResponse): string | null {
    const body = error.error;
    if (typeof body !== 'object' || body === null) {
      return null;
    }

    if ('message' in body && typeof body.message === 'string') {
      return body.message;
    }

    if ('detail' in body) {
      const { detail } = body;
      if (typeof detail === 'string') {
        return detail;
      }
      if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0];
        if (typeof first === 'object' && first !== null && 'msg' in first && typeof first.msg === 'string') {
          return first.msg;
        }
      }
    }

    return null;
  }
}

interface TwoFactorContext {
  email: string;
  verifyToken: string;
}

export type LoginResult = { status: 'authenticated'; user: UtilisateurDto } | { status: 'two-factor-required'; redirectTo: string };
