import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';

import { environment } from '@environments/environment';
import {
  AnamnesisDto,
  AnamnesisUpdateDto,
  ClinicalNoteDto,
  MedicalFileDto,
  PatientInfoDto,
  PatientVisitDto,
  MedicalRecordDto,
} from '@core/models/medical-record.models';

@Injectable({
  providedIn: 'root',
})
export class MedicalRecordService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.API_URL}/medical-records`;


  getMedicalRecord(patientId: string): Observable<MedicalRecordDto> {
    return this.http.get<MedicalRecordDto>(
        `${environment.API_URL}/medical-record/${patientId}`
    );
}

  /**
   * Get patient's medical record (main dossier)
   */
//   getMedicalRecord(): Observable<MedicalRecordResponseDto> {
//     return this.http.get<MedicalRecordResponseDto>(`${this.apiUrl}/me`).pipe(
//       catchError((error) => this.handleError(error)),
//     );
//   }

  /**
   * Get patient info (basic details)
   */
  getPatientInfo(): Observable<PatientInfoDto> {
    return this.http.get<PatientInfoDto>(`${this.apiUrl}/patient-info`).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Get anamnesis (medical history)
   */
  getAnamnesis(): Observable<AnamnesisDto> {
    return this.http.get<AnamnesisDto>(`${this.apiUrl}/anamnesis`).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Update anamnesis
   */
  updateAnamnesis(data: AnamnesisUpdateDto): Observable<AnamnesisDto> {
    return this.http.put<AnamnesisDto>(`${this.apiUrl}/anamnesis`, data).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Get future visits/appointments
   */
  getFutureVisits(): Observable<PatientVisitDto[]> {
    return this.http.get<PatientVisitDto[]>(`${this.apiUrl}/visits/future`).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Get medical files (documents)
   */
  getMedicalFiles(): Observable<MedicalFileDto[]> {
    return this.http.get<MedicalFileDto[]>(`${this.apiUrl}/files`).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Download a medical file
   */
  downloadFile(fileId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/files/${fileId}/download`, {
      responseType: 'blob',
    }).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Get clinical notes
   */
  getClinicalNotes(): Observable<ClinicalNoteDto[]> {
    return this.http.get<ClinicalNoteDto[]>(`${this.apiUrl}/notes`).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Download a clinical note
   */
  downloadNote(noteId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/notes/${noteId}/download`, {
      responseType: 'blob',
    }).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Upload a medical file
   */
  uploadMedicalFile(file: File, title: string): Observable<MedicalFileDto> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);

    return this.http.post<MedicalFileDto>(`${this.apiUrl}/files`, formData).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  /**
   * Add clinical note
   */
  addClinicalNote(
    title: string,
    content: string,
    file?: File,
  ): Observable<ClinicalNoteDto> {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('content', content);
    if (file) {
      formData.append('file', file);
    }

    return this.http.post<ClinicalNoteDto>(`${this.apiUrl}/notes`, formData).pipe(
      catchError((error) => this.handleError(error)),
    );
  }

  private handleError(error: unknown): Observable<never> {
    console.error('Medical Record API Error:', error);
    return throwError(() => new Error('Erreur lors de la récupération des données médicales'));
  }
}
