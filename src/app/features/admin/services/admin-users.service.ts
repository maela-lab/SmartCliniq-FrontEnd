import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  AdminUpdateUtilisateurRequestDto,
  CreateAdminRequestDto,
  CreateMedecinRequestDto,
  UtilisateurAdminDto,
  UtilisateurListResponse,
} from '@core/models/admin-users.models';
import { ResponseBaseDto } from '@core/models/auth.models';
import { UserRole } from '@core/models/auth.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdminUsersService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/admin/users`;

  listUsers(params: {
    role?: UserRole;
    skip?: number;
    limit?: number;
  } = {}): Observable<UtilisateurListResponse> {
    let httpParams = new HttpParams();
    if (params.role) httpParams = httpParams.set('role', params.role);
    if (params.skip != null) httpParams = httpParams.set('skip', String(params.skip));
    if (params.limit != null) httpParams = httpParams.set('limit', String(params.limit));

    return this.http
      .get<UtilisateurListResponse>(this.baseUrl, { params: httpParams })
      .pipe(catchError(this.handleError));
  }

  getUser(userId: string): Observable<UtilisateurAdminDto> {
    return this.http
      .get<UtilisateurAdminDto>(`${this.baseUrl}/${userId}`)
      .pipe(catchError(this.handleError));
  }

  createMedecin(body: CreateMedecinRequestDto): Observable<UtilisateurAdminDto> {
    return this.http
      .post<UtilisateurAdminDto>(`${this.baseUrl}/medecin`, body)
      .pipe(catchError(this.handleError));
  }

  createAdmin(body: CreateAdminRequestDto): Observable<UtilisateurAdminDto> {
    return this.http
      .post<UtilisateurAdminDto>(`${this.baseUrl}/admin`, body)
      .pipe(catchError(this.handleError));
  }

  updateUser(
    userId: string,
    body: AdminUpdateUtilisateurRequestDto,
  ): Observable<UtilisateurAdminDto> {
    return this.http
      .patch<UtilisateurAdminDto>(`${this.baseUrl}/${userId}`, body)
      .pipe(catchError(this.handleError));
  }

  toggleUser(userId: string): Observable<UtilisateurAdminDto> {
    return this.http
      .patch<UtilisateurAdminDto>(`${this.baseUrl}/${userId}/toggle`, {})
      .pipe(catchError(this.handleError));
  }

  deleteUser(userId: string): Observable<ResponseBaseDto> {
    return this.http
      .delete<ResponseBaseDto>(`${this.baseUrl}/${userId}`)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    const message =
      (typeof error.error?.detail === 'string' && error.error.detail) ||
      error.error?.message ||
      'Une erreur est survenue.';
    return throwError(() => new Error(message));
  }
}
