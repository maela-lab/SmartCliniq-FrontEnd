export type MessageReadStatus = 'read' | 'unread';
export type ConversationCategory = 'medecin' | 'patient';

export interface ConversationContactDetails {
  specialty?: string;
  email?: string;
  phone?: string;
  cabinet?: string;
  numeroOrdre?: string;
  birthday?: string;
}

export interface ConversationAppointment {
  id: string;
  startsAt: Date;
  location?: string;
  status: 'confirmed' | 'pending' | 'cancelled';
}

export interface ConversationContact {
  id: string;
  discussionId?: string;
  name: string;
  role?: string;
  category: ConversationCategory;
  lastMessagePreview: string;
  lastMessageAt: Date;
  lastMessageDirection?: 'incoming' | 'outgoing';
  lastMessageIsRead?: boolean;
  lastActivityAt: Date;
  readStatus: MessageReadStatus;
  unreadCount: number;
  notificationsEnabled: boolean;
  avatarUrl?: string | null;
  contactDetails?: ConversationContactDetails | null;
  upcomingAppointment?: ConversationAppointment | null;
  note?: string | null;
}

export interface ThreadMessage {
  id: string;
  conversationId: string;
  content: string;
  sentAt: Date;
  editedAt?: Date | null;
  isEditable?: boolean;
  direction: 'incoming' | 'outgoing';
  isRead?: boolean;
  attachment?: MessageAttachment | null;
}

export interface MessageAttachment {
  fileId: string;
  fileName: string;
  fileMimeType: string | null;
}
