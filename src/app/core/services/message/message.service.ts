import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';

import {
  ContactDetailsDto,
  InboxListResponse,
  MessageAttachmentDto,
  MessageDto,
  SendMessageRequest,
  ThreadMessageDto,
  ThreadResponse,
} from '@core/models/messagerie.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_URL}/messages`;

  listInbox(): Observable<InboxListResponse> {
    return this.http
      .get<InboxListResponse>(`${this.baseUrl}/inbox`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  getContactDetails(contactUserId: string): Observable<ContactDetailsDto> {
    return this.http
      .get<ContactDetailsDto>(`${this.baseUrl}/contacts/${contactUserId}`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  getThread(contactUserId: string, skip = 0, limit = 100): Observable<ThreadResponse> {
    return this.http
      .get<ThreadResponse>(`${this.baseUrl}/contacts/${contactUserId}/thread`, {
        params: { skip, limit },
      })
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  uploadAttachment(file: File): Observable<MessageAttachmentDto> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return this.http
      .post<MessageAttachmentDto>(`${this.baseUrl}/attachments`, formData)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  sendMessage(body: SendMessageRequest): Observable<MessageDto> {
    return this.http
      .post<MessageDto>(this.baseUrl, {
        receiver_id: body.receiver_id,
        content: body.content ?? '',
        subject: body.subject ?? 'Message',
        file_id: body.file_id ?? null,
      })
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  sendMessageWithFile(
    receiverId: string,
    content: string,
    file: File | null,
    subject = 'Message',
  ): Observable<MessageDto> {
    const formData = new FormData();
    formData.append('receiver_id', receiverId);
    formData.append('content', content);
    formData.append('subject', subject);

    if (file) {
      formData.append('file', file, file.name);
    }

    return this.http
      .post<MessageDto>(`${this.baseUrl}/with-file`, formData)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  downloadAttachment(fileId: string): Observable<Blob> {
    return this.http
      .get(`${this.baseUrl}/files/${fileId}`, { responseType: 'blob' })
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  markMessageRead(messageUuid: string): Observable<ThreadMessageDto> {
    return this.http
      .patch<ThreadMessageDto>(`${this.baseUrl}/read/${messageUuid}`, {})
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  updateMessage(messageUuid: string, content: string): Observable<ThreadMessageDto> {
    return this.http
      .patch<ThreadMessageDto>(`${this.baseUrl}/${messageUuid}`, { content })
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  deleteConversation(contactUserId: string): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/contacts/${contactUserId}/conversation`)
      .pipe(catchError((error) => throwError(() => this.toError(error))));
  }

  private toError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      const backendMessage = this.extractBackendMessage(error);
      if (backendMessage) {
        return new Error(backendMessage);
      }
    }

    if (error instanceof Error) {
      return error;
    }

    return new Error('Une erreur est survenue. Réessayez plus tard.');
  }

  private extractBackendMessage(error: HttpErrorResponse): string | null {
    const body = error.error;
    if (typeof body !== 'object' || body === null) {
      return null;
    }

    if ('detail' in body) {
      const { detail } = body;
      if (typeof detail === 'string') {
        return detail;
      }
    }

    if ('message' in body && typeof body.message === 'string') {
      return body.message;
    }

    return null;
  }
}
