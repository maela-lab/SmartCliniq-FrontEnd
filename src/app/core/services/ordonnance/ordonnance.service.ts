import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  AddPrescriptionLineRequest,
  CreateOrdonnanceRequest,
  OrdonnanceDto,
  OrdonnanceListResponse,
  UpdateOrdonnanceRequest,
} from '@core/models/ordonnance.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class OrdonnanceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/ordonnances`;

  listOrdonnances(
    patientId?: string,
    consultationId?: string,
  ): Observable<OrdonnanceListResponse> {
    const params: Record<string, string> = {};
    if (patientId) {
      params['patient_id'] = patientId;
    }
    if (consultationId) {
      params['consultation_id'] = consultationId;
    }
    return this.http
      .get<OrdonnanceListResponse>(this.baseUrl, { params })
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  createOrdonnance(body: CreateOrdonnanceRequest): Observable<OrdonnanceDto> {
    return this.http
      .post<OrdonnanceDto>(this.baseUrl, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  addPrescriptionLine(
    ordonnanceId: string,
    body: AddPrescriptionLineRequest,
  ): Observable<OrdonnanceDto> {
    return this.http
      .post<OrdonnanceDto>(`${this.baseUrl}/${ordonnanceId}/prescriptions`, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  updateOrdonnance(
    ordonnanceId: string,
    body: UpdateOrdonnanceRequest,
  ): Observable<OrdonnanceDto> {
    return this.http
      .patch<OrdonnanceDto>(`${this.baseUrl}/${ordonnanceId}`, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  deleteOrdonnance(ordonnanceId: string): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${ordonnanceId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  deletePrescriptionLine(
    ordonnanceId: string,
    lineIndex: number,
  ): Observable<OrdonnanceDto> {
    return this.http
      .delete<OrdonnanceDto>(`${this.baseUrl}/${ordonnanceId}/prescriptions/${lineIndex}`)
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
