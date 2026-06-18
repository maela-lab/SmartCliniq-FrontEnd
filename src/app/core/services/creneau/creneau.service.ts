import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  CreateCreneauRequest,
  CreneauDto,
  CreneauListResponse,
  UpdateCreneauRequest,
} from '@core/models/rdv.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CreneauService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/creneaux`;

  /** Créneaux du médecin connecté. */
  listMine(): Observable<CreneauListResponse> {
    return this.http
      .get<CreneauListResponse>(`${this.baseUrl}/me`)
      .pipe(catchError(this.handleError));
  }

  /** Créneaux d'un médecin (côté patient). */
  listByMedecin(medecinId: string, onlyAvailable = true): Observable<CreneauListResponse> {
    return this.http
      .get<CreneauListResponse>(
        `${this.baseUrl}/medecin/${medecinId}?only_available=${onlyAvailable}`,
      )
      .pipe(catchError(this.handleError));
  }

  create(data: CreateCreneauRequest): Observable<CreneauDto> {
    return this.http
      .post<CreneauDto>(this.baseUrl, data)
      .pipe(catchError(this.handleError));
  }

  update(id: string, data: UpdateCreneauRequest): Observable<CreneauDto> {
    return this.http
      .patch<CreneauDto>(`${this.baseUrl}/${id}`, data)
      .pipe(catchError(this.handleError));
  }

  delete(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${id}`)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: unknown): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      return throwError(() => new Error(this.extractMessage(error)));
    }
    return throwError(() => new Error('Une erreur est survenue.'));
  }

  private extractMessage(error: HttpErrorResponse): string {
    const body = error.error;
    if (typeof body?.detail === 'string') {
      return body.detail;
    }
    if (Array.isArray(body?.detail) && body.detail.length > 0) {
      const messages = body.detail
        .map((item: unknown) => {
          if (typeof item === 'string') {
            return item;
          }
          if (typeof item === 'object' && item !== null && 'msg' in item) {
            return String((item as { msg: string }).msg);
          }
          return null;
        })
        .filter((message: string | null): message is string => Boolean(message));
      if (messages.length > 0) {
        return messages.join(' ');
      }
    }
    if (typeof body?.message === 'string') {
      return body.message;
    }
    if (error.status === 400) {
      return 'Requête invalide. Vérifiez la date et les horaires du créneau.';
    }
    if (error.status === 409) {
      return 'Ce créneau chevauche une plage existante ou est déjà réservé.';
    }
    return 'Une erreur est survenue.';
  }
}
