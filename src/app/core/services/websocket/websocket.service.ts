import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject, filter } from 'rxjs';

import { UserRole } from '@core/models/auth.models';
import {
  WsChannel,
  WsClientMessage,
  WsConnectionState,
  WsEvent,
  WsEventType,
} from '@core/models/websocket.models';
import { AuthTokenService } from '@core/services/auth/auth-token.service';
import { environment } from '@environments/environment';

const PING_INTERVAL_MS = 30_000;
const BASE_RECONNECT_DELAY_MS = 1_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

@Injectable({
  providedIn: 'root',
})
export class WebSocketService {
  private readonly authTokenService = inject(AuthTokenService);

  private socket: WebSocket | null = null;
  private pingIntervalId: ReturnType<typeof setInterval> | null = null;
  private reconnectTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private intentionalDisconnect = false;

  private readonly eventSubject = new Subject<WsEvent>();

  readonly connectionState = signal<WsConnectionState>('disconnected');
  readonly events$ = this.eventSubject.asObservable();

  init(): void {
    if (this.shouldConnect()) {
      this.connect();
    }
  }

  connect(): void {
    if (!this.shouldConnect()) {
      return;
    }

    if (this.socket?.readyState === WebSocket.OPEN || this.socket?.readyState === WebSocket.CONNECTING) {
      return;
    }

    this.clearReconnectTimeout();
    this.intentionalDisconnect = false;
    this.connectionState.set('connecting');

    const token = this.authTokenService.getAuthToken();
    if (!token) {
      this.connectionState.set('disconnected');
      return;
    }

    const url = `${environment.WS_CONNECT_URL}?token=${encodeURIComponent(token)}`;
    const socket = new WebSocket(url);
    this.socket = socket;

    socket.onopen = () => {
      if (this.socket !== socket) {
        return;
      }

      this.reconnectAttempts = 0;
      this.connectionState.set('connected');
      this.startPing();
    };

    socket.onmessage = (messageEvent) => {
      if (this.socket !== socket) {
        return;
      }

      this.handleIncomingMessage(messageEvent.data);
    };

    socket.onerror = () => {
      if (this.socket !== socket) {
        return;
      }

      this.connectionState.set('disconnected');
    };

    socket.onclose = () => {
      if (this.socket !== socket) {
        return;
      }

      this.stopPing();
      this.socket = null;
      this.connectionState.set('disconnected');

      if (!this.intentionalDisconnect && this.shouldConnect()) {
        this.scheduleReconnect();
      }
    };
  }

  disconnect(): void {
    this.intentionalDisconnect = true;
    this.clearReconnectTimeout();
    this.teardownSocket();
    this.connectionState.set('disconnected');
  }

  reconnectWithFreshToken(): void {
    if (!this.shouldConnect()) {
      this.disconnect();
      return;
    }

    this.clearReconnectTimeout();
    this.intentionalDisconnect = false;
    this.teardownSocket();
    this.connect();
  }

  send(message: WsClientMessage): void {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      return;
    }

    this.socket.send(JSON.stringify(message));
  }

  ping(): void {
    this.send({
      type: WsEventType.Ping,
      channel: null,
      payload: {},
    });
  }

  eventsByChannel(channel: WsChannel): Observable<WsEvent> {
    return this.events$.pipe(filter((event) => event.channel === channel));
  }

  eventsByType(type: WsEventType | string): Observable<WsEvent> {
    return this.events$.pipe(filter((event) => event.type === type));
  }

  shouldConnect(): boolean {
    const user = this.authTokenService.getUser();
    const token = this.authTokenService.getAuthToken();

    if (!user || !token) {
      return false;
    }

    return user.role === UserRole.Patient || user.role === UserRole.Medecin || user.role === UserRole.Admin;
  }

  private teardownSocket(): void {
    this.stopPing();

    if (!this.socket) {
      return;
    }

    const socket = this.socket;
    this.socket = null;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;

    if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
      socket.close();
    }
  }

  private handleIncomingMessage(raw: unknown): void {
    if (typeof raw !== 'string') {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!this.isWsEvent(parsed)) {
        return;
      }

      this.eventSubject.next(parsed);
    } catch {
      return;
    }
  }

  private isWsEvent(value: unknown): value is WsEvent {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const event = value as Partial<WsEvent>;
    return (
      typeof event.id === 'string' &&
      typeof event.type === 'string' &&
      typeof event.channel === 'string' &&
      typeof event.payload === 'object' &&
      event.payload !== null &&
      typeof event.timestamp === 'string'
    );
  }

  private startPing(): void {
    this.stopPing();
    this.pingIntervalId = setInterval(() => this.ping(), PING_INTERVAL_MS);
  }

  private stopPing(): void {
    if (this.pingIntervalId === null) {
      return;
    }

    clearInterval(this.pingIntervalId);
    this.pingIntervalId = null;
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimeoutId !== null || this.intentionalDisconnect) {
      return;
    }

    const delay = Math.min(
      BASE_RECONNECT_DELAY_MS * 2 ** this.reconnectAttempts,
      MAX_RECONNECT_DELAY_MS,
    );
    this.reconnectAttempts += 1;

    this.reconnectTimeoutId = setTimeout(() => {
      this.reconnectTimeoutId = null;
      this.connect();
    }, delay);
  }

  private clearReconnectTimeout(): void {
    if (this.reconnectTimeoutId === null) {
      return;
    }

    clearTimeout(this.reconnectTimeoutId);
    this.reconnectTimeoutId = null;
  }
}
