import { Injectable } from '@angular/core';

import { AuthSession, UserRole, UtilisateurDto } from '@core/models/auth.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthTokenService {
  getAuthToken(): string | null {
    return localStorage.getItem('access_token');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

  getUser(): UtilisateurDto | null {
    const raw = localStorage.getItem('auth_user');
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as UtilisateurDto;
    } catch {
      return null;
    }
  }

  getRole(): UserRole | null {
    return this.getUser()?.role ?? null;
  }

  isAuthenticated(): boolean {
    return Boolean(this.getAuthToken() && this.getUser());
  }

  setSession(session: AuthSession): void {
    localStorage.setItem('access_token', session.accessToken);
    localStorage.setItem('refresh_token', session.refreshToken);
    localStorage.setItem('auth_user', JSON.stringify(session.user));
  }

  clearSession(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('auth_user');

    // Nettoyage d'anciennes sessions éventuelles
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('refresh_token');
    sessionStorage.removeItem('auth_user');
  }

  shouldAttachToken(url: string): boolean {
    const apiBase = this.getApiBaseUrl();
    if (!apiBase || !url.startsWith(apiBase)) {
      return false;
    }

    const rawPath = url.slice(apiBase.length) || '/';
    const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const isExcluded = environment.AUTH_EXCLUDED_ROUTES.some((route) => path.startsWith(route));
    return !isExcluded;
  }

  private getApiBaseUrl(): string {
    return environment.API_URL.trim().replace(/\/+$/, '');
  }
}
