import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  LogGranularity,
  RequestLogListResponse,
  RequestLogQuery,
  RequestLogStatsResponse,
} from '@shared/models/log.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdminLogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/admin/logs`;

  listLogs(query: RequestLogQuery = {}): Observable<RequestLogListResponse> {
    let params = new HttpParams();
    if (query.skip != null) params = params.set('skip', String(query.skip));
    if (query.limit != null) params = params.set('limit', String(query.limit));
    if (query.action_type) params = params.set('action_type', query.action_type);
    if (query.role) params = params.set('role', query.role);
    if (query.search) params = params.set('search', query.search);
    if (query.days != null) params = params.set('days', String(query.days));

    return this.http
      .get<RequestLogListResponse>(this.baseUrl, { params })
      .pipe(catchError(this.handleError));
  }

  getStats(granularity: LogGranularity, days: number): Observable<RequestLogStatsResponse> {
    const params = new HttpParams()
      .set('granularity', granularity)
      .set('days', String(days));

    return this.http
      .get<RequestLogStatsResponse>(`${this.baseUrl}/stats`, { params })
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    const message =
      error.error?.detail ||
      error.error?.message ||
      'Impossible de charger les journaux d’activité.';
    return throwError(() => new Error(message));
  }
}
