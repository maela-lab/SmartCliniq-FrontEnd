import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

import {
  CreateRendezVousRequest,
  CreneauListResponse,
  MedecinListResponse,
  RendezVousDto,
  RendezVousListResponse,
  RendezVousStatus,
} from '@shared/models/rdv.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class RendezVousService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}`;

  /** Récupère tous les RDV du patient connecté */
  getMyRendezVous(): Observable<RendezVousListResponse> {
    return this.http
      .get<RendezVousListResponse>(`${this.baseUrl}/rendez-vous/me`)
      .pipe(
        map((res) => ({
          ...res,
          rendez_vous: (res.rendez_vous || []).map((rdv) => ({
            ...rdv,
            id: rdv.uuid,
          })),
        })),
        catchError(this.handleError)
      );
  }

  /** Récupère les créneaux disponibles d'un médecin */
  getMedecinCreneaux(medecinId: string, onlyAvailable = true): Observable<CreneauListResponse> {
    return this.http
      .get<CreneauListResponse>(
        `${this.baseUrl}/creneaux/medecin/${medecinId}?only_available=${onlyAvailable}`,
      )
      .pipe(catchError(this.handleError));
  }

  /** Récupère la liste de tous les médecins */
  getMedecins(): Observable<MedecinListResponse> {
    return this.http
      .get<MedecinListResponse>(`${this.baseUrl}/auth/medecins`)
      .pipe(catchError(this.handleError));
  }

  /** Crée un nouveau rendez-vous */
  createRendezVous(data: CreateRendezVousRequest): Observable<RendezVousDto> {
    const payload = {
      creneau_id: data.creneau_id,
      motif: data.motif,
    };
    return this.http
      .post<RendezVousDto>(`${this.baseUrl}/rendez-vous`, payload)
      .pipe(
        map((rdv) => ({ ...rdv, id: rdv.uuid })),
        catchError(this.handleError)
      );
  }

  /** Annule un rendez-vous */
  cancelRendezVous(rdvId: string): Observable<RendezVousDto> {
    return this.http
      .patch<RendezVousDto>(`${this.baseUrl}/rendez-vous/${rdvId}/status`, { status: 'cancelled' })
      .pipe(
        map((rdv) => ({ ...rdv, id: rdv.uuid })),
        catchError(this.handleError)
      );
  }

  /** Reporte (reschedule) un rendez-vous */
  rescheduleRendezVous(rdvId: string, newCreneauId: string): Observable<RendezVousDto> {
    return this.http
      .patch<RendezVousDto>(`${this.baseUrl}/rendez-vous/${rdvId}/reschedule`, { creneau_id: newCreneauId })
      .pipe(
        map((rdv) => ({ ...rdv, id: rdv.uuid })),
        catchError(this.handleError)
      );
  }

  /** Modifie le statut d'un rendez-vous (confirmation, refus, etc.) */
  updateRendezVousStatus(rdvId: string, status: RendezVousStatus): Observable<RendezVousDto> {
    return this.http
      .patch<RendezVousDto>(`${this.baseUrl}/rendez-vous/${rdvId}/status`, { status })
      .pipe(
        map((rdv) => ({ ...rdv, id: rdv.uuid })),
        catchError(this.handleError)
      );
  }

  private handleError(error: unknown): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      const msg =
        typeof error.error?.detail === 'string'
          ? error.error.detail
          : error.error?.message ?? 'Une erreur est survenue.';
      return throwError(() => new Error(msg));
    }
    return throwError(() => new Error('Une erreur est survenue.'));
  }
}
