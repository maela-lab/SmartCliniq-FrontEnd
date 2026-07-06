export type NotificationType =
  | 'rdv.booked'
  | 'rdv.status'
  | 'message.new'
  | 'system'
  | 'admin';

export type NotificationFilter = 'all' | 'unread' | 'read';

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  payload: Record<string, unknown>;
  action_url?: string | null;
  read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  total: number;
  unread_count: number;
  notifications: NotificationDto[];
}

export interface NotificationUnreadCountResponse {
  unread_count: number;
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  'rdv.booked': 'Rendez-vous',
  'rdv.status': 'Statut RDV',
  'message.new': 'Message',
  system: 'Système',
  admin: 'Administration',
};
