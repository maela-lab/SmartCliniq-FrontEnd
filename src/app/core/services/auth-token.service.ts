import { Injectable } from '@angular/core';

import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthTokenService {
  private readonly accessTokenStorageKeys = ['auth_token', 'access_token', 'accessToken', 'token'] as const;

  getAuthToken(): string | null {
    for (const key of this.accessTokenStorageKeys) {
      const value = localStorage.getItem(key);
      if (value) {
        return value;
      }
    }
    return null;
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
