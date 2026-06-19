import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  AutorisationAccesDto,
  AutorisationAccesListResponse,
  GrantAccessRequest,
  MedecinAutorisationAccesListResponse,
  PatientDossierAccessDto,
  UpdateAccessRequest,
} from '@core/models/dossier-access.models';
import {
  CreateDossierMedicalRequest,
  CreateDemandeAccesRequest,
  DemandeAccesDto,
  DemandeAccesListResponse,
  DossierMedicalDto,
  DossierMedicalListResponse,
  UpdateDossierMedicalRequest,
} from '@core/models/dossier-medical.models';
import { DossierHistoriqueListResponse } from '@core/models/dossier-historique.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DossierMedicalService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/dossier-medical`;

  listMyDossiers(): Observable<DossierMedicalListResponse> {
    return this.http
      .get<DossierMedicalListResponse>(`${this.baseUrl}/me`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  listMyDossierHistory(): Observable<DossierHistoriqueListResponse> {
    return this.http
      .get<DossierHistoriqueListResponse>(`${this.baseUrl}/me/history`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  listPatientDossiers(patientId: string): Observable<DossierMedicalListResponse> {
    return this.http
      .get<DossierMedicalListResponse>(`${this.baseUrl}/patient/${patientId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  listMyMedecinAccess(): Observable<MedecinAutorisationAccesListResponse> {
    return this.http
      .get<MedecinAutorisationAccesListResponse>(`${this.baseUrl}/access/me`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  getPatientAccess(patientId: string): Observable<PatientDossierAccessDto> {
    return this.http
      .get<PatientDossierAccessDto>(`${this.baseUrl}/access/patient/${patientId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  getMedecinAccessForPatient(medecinId: string): Observable<AutorisationAccesDto | null> {
    return this.http
      .get<AutorisationAccesDto | null>(`${this.baseUrl}/access/medecin/${medecinId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  createDossier(body: CreateDossierMedicalRequest): Observable<DossierMedicalDto> {
    return this.http
      .post<DossierMedicalDto>(this.baseUrl, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  getDossier(dossierId: string): Observable<DossierMedicalDto> {
    return this.http
      .get<DossierMedicalDto>(`${this.baseUrl}/${dossierId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  updateDossier(
    dossierId: string,
    body: UpdateDossierMedicalRequest,
  ): Observable<DossierMedicalDto> {
    return this.http
      .patch<DossierMedicalDto>(`${this.baseUrl}/${dossierId}`, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  listAccessAuthorizations(): Observable<AutorisationAccesListResponse> {
    return this.http
      .get<AutorisationAccesListResponse>(`${this.baseUrl}/access`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  grantAccess(body: GrantAccessRequest): Observable<AutorisationAccesDto> {
    return this.http
      .post<AutorisationAccesDto>(`${this.baseUrl}/access`, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  updateAccess(
    authorizationId: string,
    body: UpdateAccessRequest,
  ): Observable<AutorisationAccesDto> {
    return this.http
      .patch<AutorisationAccesDto>(`${this.baseUrl}/access/${authorizationId}`, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  revokeAccess(authorizationId: string): Observable<AutorisationAccesDto> {
    return this.http
      .delete<AutorisationAccesDto>(`${this.baseUrl}/access/${authorizationId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  listPendingAccessRequests(): Observable<DemandeAccesListResponse> {
    return this.http
      .get<DemandeAccesListResponse>(`${this.baseUrl}/access-requests`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  createAccessRequest(body: CreateDemandeAccesRequest): Observable<DemandeAccesDto> {
    return this.http
      .post<DemandeAccesDto>(`${this.baseUrl}/access-requests`, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  respondAccessRequest(
    demandeId: string,
    accept: boolean,
  ): Observable<DemandeAccesDto> {
    return this.http
      .patch<DemandeAccesDto>(`${this.baseUrl}/access-requests/${demandeId}`, { accept })
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  private toError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      const detail = error.error?.detail;
      if (typeof detail === 'string') {
        return new Error(detail);
      }
    }
    return new Error('Une erreur est survenue.');
  }
}
