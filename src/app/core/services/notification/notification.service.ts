import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { filter } from 'rxjs/operators';

import { WsChannel, WsEventType } from '@core/models/websocket.models';
import { AuthTokenService } from '@core/services/auth/auth-token.service';
import { WebSocketService } from '@core/services/websocket/websocket.service';
import {
  NotificationDto,
  NotificationListResponse,
  NotificationUnreadCountResponse,
} from '@core/models/notification.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly webSocketService = inject(WebSocketService);
  private readonly authTokenService = inject(AuthTokenService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly baseUrl = `${environment.API_URL}/notifications`;

  private initialized = false;

  readonly recentNotifications = signal<NotificationDto[]>([]);
  readonly unreadCount = signal(0);
  readonly loading = signal(false);

  init(): void {
    if (this.initialized) {
      return;
    }

    this.initialized = true;

    if (this.authTokenService.isAuthenticated()) {
      this.refreshUnreadCount();
      this.loadRecent();
    }

    this.webSocketService
      .eventsByChannel(WsChannel.Notifications)
      .pipe(
        filter((event) => event.type === WsEventType.Notification),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        const payload = event.payload as Partial<NotificationDto>;
        if (!payload?.id || !payload.title) {
          return;
        }

        const notification = payload as NotificationDto;
        this.pushRealtime(notification);
      });
  }

  loadRecent(limit = 5): void {
    this.loading.set(true);
    this.list({ limit })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.recentNotifications.set(response.notifications);
          this.unreadCount.set(response.unread_count);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  refreshUnreadCount(): void {
    this.http
      .get<NotificationUnreadCountResponse>(`${this.baseUrl}/unread-count`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.unreadCount.set(response.unread_count),
      });
  }

  list(params: {
    skip?: number;
    limit?: number;
    unreadOnly?: boolean;
  } = {}): Observable<NotificationListResponse> {
    let httpParams = new HttpParams();
    if (params.skip != null) httpParams = httpParams.set('skip', String(params.skip));
    if (params.limit != null) httpParams = httpParams.set('limit', String(params.limit));
    if (params.unreadOnly) httpParams = httpParams.set('unread_only', 'true');

    return this.http
      .get<NotificationListResponse>(this.baseUrl, { params: httpParams })
      .pipe(catchError(this.handleError));
  }

  markAsRead(notificationId: string): Observable<NotificationDto> {
    return this.http
      .patch<NotificationDto>(`${this.baseUrl}/${notificationId}/read`, {})
      .pipe(
        tap((notification) => this.applyReadState(notification)),
        catchError(this.handleError),
      );
  }

  markAllAsRead(): Observable<NotificationUnreadCountResponse> {
    return this.http.patch<NotificationUnreadCountResponse>(`${this.baseUrl}/read-all`, {}).pipe(
      tap((response) => {
        this.unreadCount.set(response.unread_count);
        this.recentNotifications.update((items) =>
          items.map((item) => ({ ...item, read: true })),
        );
      }),
      catchError(this.handleError),
    );
  }

  private pushRealtime(notification: NotificationDto): void {
    this.recentNotifications.update((items) => {
      const withoutDuplicate = items.filter((item) => item.id !== notification.id);
      return [notification, ...withoutDuplicate].slice(0, 5);
    });

    if (!notification.read) {
      this.unreadCount.update((count) => count + 1);
    }
  }

  private applyReadState(notification: NotificationDto): void {
    this.recentNotifications.update((items) =>
      items.map((item) => (item.id === notification.id ? notification : item)),
    );

    if (notification.read) {
      this.unreadCount.update((count) => Math.max(0, count - 1));
    }
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    const message =
      error.error?.detail ||
      error.error?.message ||
      'Impossible de charger les notifications.';
    return throwError(() => new Error(message));
  }
}
