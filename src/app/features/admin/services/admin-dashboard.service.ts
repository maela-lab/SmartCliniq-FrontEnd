import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import { AdminDashboardDto } from '@core/models/admin-dashboard.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdminDashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/admin/dashboard`;

  getDashboard(): Observable<AdminDashboardDto> {
    return this.http
      .get<AdminDashboardDto>(this.baseUrl)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    const message =
      error.error?.detail ??
      error.error?.message ??
      'Impossible de charger le tableau de bord administrateur.';
    return throwError(() => new Error(message));
  }
}
