import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AccountSettingsDto,
  ConfirmTwoFactorEnableDto,
  DeleteAccountDto,
  DisableTwoFactorDto,
  TwoFactorEnableChallengeDto,
  UpdateNotificationPreferencesDto,
} from '@core/models/account-settings.models';
import { ResponseBaseDto } from '@core/models/auth.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AccountSettingsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/auth/account`;

  getSettings(): Observable<AccountSettingsDto> {
    return this.http.get<AccountSettingsDto>(`${this.baseUrl}/settings`);
  }

  updateNotificationPreferences(
    body: UpdateNotificationPreferencesDto,
  ): Observable<AccountSettingsDto> {
    return this.http.patch<AccountSettingsDto>(`${this.baseUrl}/settings/notifications`, body);
  }

  requestTwoFactorEnable(): Observable<TwoFactorEnableChallengeDto> {
    return this.http.post<TwoFactorEnableChallengeDto>(`${this.baseUrl}/two-factor/request-enable`, {});
  }

  confirmTwoFactorEnable(body: ConfirmTwoFactorEnableDto): Observable<AccountSettingsDto> {
    return this.http.post<AccountSettingsDto>(`${this.baseUrl}/two-factor/confirm-enable`, body);
  }

  disableTwoFactor(body: DisableTwoFactorDto): Observable<AccountSettingsDto> {
    return this.http.post<AccountSettingsDto>(`${this.baseUrl}/two-factor/disable`, body);
  }

  deleteAccount(body: DeleteAccountDto): Observable<ResponseBaseDto> {
    return this.http.post<ResponseBaseDto>(`${this.baseUrl}/delete`, body);
  }
}
