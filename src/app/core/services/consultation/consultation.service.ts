import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  ConsultationDto,
  ConsultationListResponse,
  CreateConsultationRequest,
  UpdateConsultationRequest,
} from '@core/models/consultation.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ConsultationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/consultations`;

  listConsultations(patientId?: string): Observable<ConsultationListResponse> {
    const params: Record<string, string> = {};
    if (patientId) {
      params['patient_id'] = patientId;
    }
    return this.http
      .get<ConsultationListResponse>(this.baseUrl, { params })
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  getConsultation(consultationId: string): Observable<ConsultationDto> {
    return this.http
      .get<ConsultationDto>(`${this.baseUrl}/${consultationId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  createConsultation(body: CreateConsultationRequest): Observable<ConsultationDto> {
    return this.http
      .post<ConsultationDto>(this.baseUrl, body)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  updateConsultation(
    consultationId: string,
    body: UpdateConsultationRequest,
  ): Observable<ConsultationDto> {
    return this.http
      .patch<ConsultationDto>(`${this.baseUrl}/${consultationId}`, body)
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
