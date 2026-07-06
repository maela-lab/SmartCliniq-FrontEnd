import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  LogRetentionConfigDto,
  LogRetentionRunResultDto,
  UpdateLogRetentionConfigDto,
} from '@core/models/log-retention.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdminLogRetentionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/admin/logs/retention`;

  getConfig(): Observable<LogRetentionConfigDto> {
    return this.http
      .get<LogRetentionConfigDto>(this.baseUrl)
      .pipe(catchError((error) => this.handleError(error)));
  }

  updateConfig(payload: UpdateLogRetentionConfigDto): Observable<LogRetentionConfigDto> {
    return this.http
      .put<LogRetentionConfigDto>(this.baseUrl, payload)
      .pipe(catchError((error) => this.handleError(error)));
  }

  runNow(): Observable<LogRetentionRunResultDto> {
    return this.http
      .post<LogRetentionRunResultDto>(`${this.baseUrl}/run-now`, {})
      .pipe(catchError((error) => this.handleError(error)));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    return throwError(() => new Error(this.extractErrorMessage(error)));
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    const detail = error.error?.detail;

    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }

    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) => (typeof item?.msg === 'string' ? item.msg : null))
        .filter((message): message is string => Boolean(message));

      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    if (typeof error.error?.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    if (error.status === 0) {
      return 'Impossible de joindre le serveur. Vérifiez que l\'API est démarrée.';
    }

    return 'Impossible de gérer la purge automatique des journaux.';
  }
}
