export type WsConnectionState = 'disconnected' | 'connecting' | 'connected';

export enum WsChannel {
  Messages = 'messages',
  Notifications = 'notifications',
  RendezVous = 'rendez_vous',
  System = 'system',
}

export enum WsEventType {
  Connected = 'connected',
  Disconnected = 'disconnected',
  Ping = 'ping',
  Pong = 'pong',
  Error = 'error',
  Subscribe = 'subscribe',
  Unsubscribe = 'unsubscribe',
  MessageNew = 'message.new',
  MessageRead = 'message.read',
  MessageUpdated = 'message.updated',
  Notification = 'notification',
  RdvUpdated = 'rdv.updated',
}

export interface WsEvent {
  id: string;
  type: WsEventType | string;
  channel: WsChannel | string;
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface WsClientMessage {
  type: WsEventType | string;
  channel?: WsChannel | string | null;
  payload?: Record<string, unknown>;
}
