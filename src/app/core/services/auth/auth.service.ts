import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, throwError } from 'rxjs';

import {
  AuthEmailNotVerifiedError,
  AuthPortalMismatchError,
  ForgotPasswordRequestDto,
  LoginRequestDto,
  LoginResponseDto,
  LogoutRequestDto,
  RegisterRequestDto,
  ResendVerificationEmailRequestDto,
  ResetPasswordRequestDto,
  ResponseBaseDto,
  UpdatePasswordRequestDto,
  UpdateUtilisateurDto,
  UserRole,
  UtilisateurDto,
  ResendTwoFactorRequestDto,
  VerifyEmailRequestDto,
  VerifyTwoFactorRequestDto,
  TokenDto,
} from '@core/models/auth.models';
import { AuthTokenService } from '@core/services/auth/auth-token.service';
import { WebSocketService } from '@core/services/websocket/websocket.service';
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
  private readonly webSocketService = inject(WebSocketService);

  private loggingOut = false;

  login(email: string, motDePasse: string, expectedRole?: UserRole): Observable<LoginResult> {
    const body: LoginRequestDto = {
      email,
      mot_de_passe: motDePasse,
      ...(expectedRole ? { expected_role: expectedRole } : {}),
    };

    return this.http.post<LoginResponseDto>(`${environment.API_URL}/auth/login`, body).pipe(
      map((response) => this.handleLoginResponse(response, email, expectedRole)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  register(data: RegisterRequestDto): Observable<string> {
    const body: RegisterRequestDto = {
      ...data,
      email: data.email.trim().toLowerCase(),
      nom: data.nom.trim(),
      prenom: data.prenom.trim(),
      telephone: data.telephone.trim(),
    };

    return this.http
      .post<ResponseBaseDto>(`${environment.API_URL}/auth/register`, body)
      .pipe(
        map((response) => this.handleResponseBaseMessage(response)),
        catchError((error: unknown) => throwError(() => this.toAuthError(error))),
      );
  }

  verifyEmail(token: string): Observable<string> {
    const body: VerifyEmailRequestDto = { token: token.trim() };

    return this.http
      .post<ResponseBaseDto>(`${environment.API_URL}/auth/verify-email`, body)
      .pipe(
        map((response) => this.handleResponseBaseMessage(response)),
        catchError((error: unknown) => throwError(() => this.toAuthError(error))),
      );
  }

  resendVerificationEmail(email: string): Observable<string> {
    const body: ResendVerificationEmailRequestDto = {
      email: email.trim().toLowerCase(),
    };

    return this.http
      .post<ResponseBaseDto>(`${environment.API_URL}/auth/resend-verification-email`, body)
      .pipe(
        map((response) => this.handleResponseBaseMessage(response)),
        catchError((error: unknown) => throwError(() => this.toAuthError(error))),
      );
  }

  verifyTwoFactorLogin(code: string): Observable<UtilisateurDto> {
    const context = this.getTwoFactorContext();
    if (!context) {
      return throwError(() => new Error('Vérification expirée. Veuillez vous reconnecter.'));
    }

    const body: VerifyTwoFactorRequestDto = {
      email: context.email,
      verify_token: context.verifyToken,
      code: code.trim().toUpperCase(),
      ...(context.expectedRole ? { expected_role: context.expectedRole } : {}),
    };

    return this.http.post<LoginResponseDto>(`${environment.API_URL}/auth/verify-two-factor`, body).pipe(
      map((response) => this.handleVerifiedLoginResponse(response, context.expectedRole)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  forgotPassword(email: string): Observable<string> {
    const body: ForgotPasswordRequestDto = {
      email: email.trim().toLowerCase(),
    };

    return this.http.post<ResponseBaseDto>(`${environment.API_URL}/auth/forgot-password`, body).pipe(
      map((response) => this.handleResponseBaseMessage(response)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  resetPassword(token: string, newPassword: string): Observable<string> {
    const body: ResetPasswordRequestDto = {
      token: token.trim(),
      new_password: newPassword,
    };

    return this.http.post<ResponseBaseDto>(`${environment.API_URL}/auth/reset-password`, body).pipe(
      map((response) => this.handleResponseBaseMessage(response)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }


  refresh(): Observable<void> {
    const refreshToken = this.authTokenService.getRefreshToken();
    if (!refreshToken) {
      this.clearAuthState();
      this.webSocketService.disconnect();
      return throwError(() => new Error('Session expirée. Veuillez vous reconnecter.'));
    }

    return this.http.post<TokenDto>(
      `${environment.API_URL}/auth/refresh`,
      { refresh_token: refreshToken },
    ).pipe(
      map((response) => this.handleRefreshTokenResponse(response)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  resendTwoFactorCode(): Observable<string> {
    const context = this.getTwoFactorContext();
    if (!context) {
      return throwError(() => new Error('Vérification expirée. Veuillez vous reconnecter.'));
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

  prepareTwoFactorFromRedirect(
    verifyToken: string | null,
    email: string | null,
    role: string | null = null,
  ): boolean | AuthPortalMismatchError {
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

    const roleFromRedirect = this.parseExpectedRole(role);

    if (existing?.expectedRole && roleFromRedirect && existing.expectedRole !== roleFromRedirect) {
      this.clearAuthState();
      return new AuthPortalMismatchError(
        roleFromRedirect,
        this.getPortalMismatchMessage(roleFromRedirect),
      );
    }

    this.setTwoFactorContext({
      email: normalizedEmail,
      verifyToken: normalizedToken,
      expectedRole: roleFromRedirect ?? existing?.expectedRole,
    });
    return true;
  }

  getTwoFactorExpectedRole(): UserRole | null {
    return this.getTwoFactorContext()?.expectedRole ?? null;
  }

  hasPendingTwoFactorContext(): boolean {
    return this.getTwoFactorContext() !== null;
  }

  logout(options?: { silent?: boolean }): void {
    if (this.loggingOut) {
      return;
    }

    this.loggingOut = true;
    this.webSocketService.disconnect();

    const refreshToken = this.authTokenService.getRefreshToken();
    const body: LogoutRequestDto | null = refreshToken ? { refresh_token: refreshToken } : null;
    const silent = options?.silent ?? false;
    const shouldNavigate = !this.isGuestAccessibleRoute(this.router.url);

    this.clearAuthState();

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
          this.loggingOut = false;
          if (shouldNavigate) {
            void this.router.navigateByUrl('/auth/connexion', { replaceUrl: true });
          }
        }),
      )
      .subscribe({
        next: (response) => {
          if (silent) {
            return;
          }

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

  updateProfile(data: UpdateUtilisateurDto): Observable<UtilisateurDto> {
    return this.http.post<UtilisateurDto>(`${environment.API_URL}/auth/profile/update`, data).pipe(
      map((user) => this.handleMeResponse(user)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  modifyPassword(oldPassword: string, newPassword: string): Observable<string> {
    const body: UpdatePasswordRequestDto = {
      old_password: oldPassword,
      new_password: newPassword,
    };

    return this.http.post<ResponseBaseDto>(`${environment.API_URL}/auth/modify-password`, body).pipe(
      map((response) => this.handleResponseBaseMessage(response)),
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

  getRoleLoginRoute(role: UserRole): string {
    switch (role) {
      case UserRole.Patient:
        return '/auth/connexion';
      case UserRole.Medecin:
        return '/auth/portail/medecin';
      case UserRole.Admin:
        return '/auth/portail/administration';
    }
  }

  getRoleProfileRoute(role: UserRole): string {
    switch (role) {
      case UserRole.Patient:
        return '/portail/patient/profil';
      case UserRole.Medecin:
        return '/portail/medecin/profil';
      case UserRole.Admin:
        return '/portail/admin/profil';
    }
  }

  getRoleSettingsRoute(role: UserRole): string {
    switch (role) {
      case UserRole.Patient:
        return '/portail/patient/parametres';
      case UserRole.Medecin:
        return '/portail/medecin/parametres';
      case UserRole.Admin:
        return '/portail/admin/parametres';
    }
  }

  isPortalMismatchError(error: unknown): error is AuthPortalMismatchError {
    return error instanceof AuthPortalMismatchError;
  }

  redirectPortalMismatch(error: unknown): boolean {
    if (!this.isPortalMismatchError(error)) {
      return false;
    }

    this.toastService.warning(error.message);
    void this.router.navigateByUrl(this.getRoleLoginRoute(error.actualRole), { replaceUrl: true });
    return true;
  }

  redirectEmailNotVerified(error: unknown): boolean {
    if (!(error instanceof AuthEmailNotVerifiedError)) {
      return false;
    }

    this.toastService.warning(error.message);
    void this.router.navigate(['/auth/verification-email'], {
      queryParams: { email: error.email },
      replaceUrl: true,
    });
    return true;
  }

  private handleRefreshTokenResponse(response: TokenDto) {

    if(!response.access_token || !response.refresh_token) {
      throw new Error('Réponse de rafraîchissement invalide.');
    }

    const user = this.authTokenService.getUser();

    if (!user) {
      this.clearAuthState();
      this.webSocketService.disconnect();
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }

    const accessToken = response.access_token;
    const refreshToken = response.refresh_token;

    this.authTokenService.setSession({
      accessToken,
      refreshToken,
      user,
    });
    this.webSocketService.reconnectWithFreshToken();
  }

  private handleResponseBaseMessage(response: ResponseBaseDto): string {
    if (!response.success) {
      throw new Error(response.message ?? 'Opération impossible.');
    }

    return response.message ?? 'Opération réussie.';
  }

  private handleLoginResponse(
    response: LoginResponseDto,
    fallbackEmail: string,
    expectedRole?: UserRole,
  ): LoginResult {
    if (!response.success) {
      throw new Error(response.message ?? 'Connexion impossible.');
    }

    if (response.requires_two_factor) {
      const verifyToken = response.verify_token?.trim();
      const redirectTo = response.redirect_to?.trim();
      const email = response.user?.email ?? fallbackEmail;

      if (!verifyToken || !redirectTo || !email) {
        throw new Error(response.message ?? 'Vérification à deux facteurs indisponible.');
      }

      const actualRole =
        this.parseExpectedRole(response.user?.role) ?? this.extractRoleFromRedirectUrl(redirectTo);

      if (actualRole) {
        this.assertExpectedRole(actualRole, expectedRole);
      }

      this.setTwoFactorContext({
        email: email.trim().toLowerCase(),
        verifyToken,
        expectedRole: expectedRole ?? actualRole,
      });

      return {
        status: 'two-factor-required',
        redirectTo,
      };
    }

    return {
      status: 'authenticated',
      user: this.handleVerifiedLoginResponse(response, expectedRole),
    };
  }

  private handleResendTwoFactorResponse(response: LoginResponseDto, email: string): string {
    if (!response.success) {
      throw new Error(response.message ?? 'Impossible de renvoyer le code de vérification.');
    }

    const verifyToken = response.verify_token?.trim();
    if (!verifyToken) {
      throw new Error(response.message ?? 'Réponse de renvoi invalide.');
    }

    const existing = this.getTwoFactorContext();

    this.setTwoFactorContext({
      email,
      verifyToken,
      expectedRole: existing?.expectedRole,
    });

    return response.message ?? 'Nouveau code de vérification envoyé par e-mail.';
  }

  private handleVerifiedLoginResponse(response: LoginResponseDto, expectedRole?: UserRole): UtilisateurDto {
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

    this.assertExpectedRole(user.role, expectedRole);

    this.authTokenService.setSession({
      accessToken,
      refreshToken,
      user,
    });
    this.clearTwoFactorContext();
    this.webSocketService.connect();

    return user;
  }

  private assertExpectedRole(actualRole: UserRole, expectedRole?: UserRole): void {
    if (!expectedRole || actualRole === expectedRole) {
      return;
    }

    this.clearAuthState();
    throw new AuthPortalMismatchError(actualRole, this.getPortalMismatchMessage(actualRole));
  }

  private getPortalMismatchMessage(actualRole: UserRole): string {
    switch (actualRole) {
      case UserRole.Patient:
        return 'Ce portail ne correspond pas à votre profil patient. Vous allez être redirigé vers votre espace de connexion.';
      case UserRole.Medecin:
        return 'Ce portail ne correspond pas à votre profil médecin. Vous allez être redirigé vers votre espace de connexion.';
      case UserRole.Admin:
        return 'Ce portail ne correspond pas à votre profil administrateur. Vous allez être redirigé vers votre espace de connexion.';
    }
  }

  private clearAuthState(): void {
    this.authTokenService.clearSession();
    this.clearTwoFactorContext();
  }

  private isGuestAccessibleRoute(url: string): boolean {
    const path = url.split('?')[0] ?? url;

    return (
      path === '/' ||
      path === '/auth/connexion' ||
      path.startsWith('/auth/portail/') ||
      path === '/auth/mot-de-passe-oublie' ||
      path === '/reset-password' ||
      path === '/auth/verify-email' ||
      path === '/auth/verification-email' ||
      path === '/auth/inscription' ||
      path === '/auth/verify-2facteur'
    );
  }

  private extractRoleFromRedirectUrl(redirectTo: string): UserRole | undefined {
    try {
      const url = redirectTo.includes('://')
        ? new URL(redirectTo)
        : new URL(redirectTo, 'http://localhost');

      return this.parseExpectedRole(url.searchParams.get('role'));
    } catch {
      return undefined;
    }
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
        expectedRole: this.parseExpectedRole(parsed.expectedRole),
      };
    } catch {
      return null;
    }
  }

  private parseExpectedRole(value: unknown): UserRole | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    return Object.values(UserRole).includes(value as UserRole) ? (value as UserRole) : undefined;
  }

  private clearTwoFactorContext(): void {
    sessionStorage.removeItem(AuthService.TWO_FACTOR_CONTEXT_KEY);
  }

  private toAuthError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      const portalMismatch = this.extractPortalMismatchError(error);
      if (portalMismatch) {
        return portalMismatch;
      }

      const emailNotVerified = this.extractEmailNotVerifiedError(error);
      if (emailNotVerified) {
        return emailNotVerified;
      }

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

  private extractPortalMismatchError(error: HttpErrorResponse): AuthPortalMismatchError | null {
    const body = error.error;
    if (typeof body !== 'object' || body === null || !('detail' in body)) {
      return null;
    }

    const detail = (body as { detail: unknown }).detail;
    if (typeof detail !== 'object' || detail === null) {
      return null;
    }

    const payload = detail as { code?: unknown; role?: unknown; message?: unknown };
    if (payload.code !== 'portal_mismatch') {
      return null;
    }

    const role = this.parseExpectedRole(payload.role);
    if (!role) {
      return null;
    }

    const message =
      typeof payload.message === 'string' && payload.message.trim()
        ? payload.message
        : this.getPortalMismatchMessage(role);

    return new AuthPortalMismatchError(role, message);
  }

  private extractEmailNotVerifiedError(error: HttpErrorResponse): AuthEmailNotVerifiedError | null {
    const body = error.error;
    if (typeof body !== 'object' || body === null || !('detail' in body)) {
      return null;
    }

    const detail = (body as { detail: unknown }).detail;
    if (typeof detail !== 'object' || detail === null) {
      return null;
    }

    const payload = detail as { code?: unknown; email?: unknown; message?: unknown };
    if (payload.code !== 'email_not_verified') {
      return null;
    }

    const email = typeof payload.email === 'string' ? payload.email.trim() : '';
    if (!email) {
      return null;
    }

    const message =
      typeof payload.message === 'string' && payload.message.trim()
        ? payload.message
        : 'Veuillez confirmer votre adresse e-mail avant de vous connecter.';

    return new AuthEmailNotVerifiedError(email, message);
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
  expectedRole?: UserRole;
}

export type LoginResult = { status: 'authenticated'; user: UtilisateurDto } | { status: 'two-factor-required'; redirectTo: string };
