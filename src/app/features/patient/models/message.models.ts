export type MessageReadStatus = 'read' | 'unread';
export type ConversationCategory = 'medecin';

export interface PatientConversationDoctorDetails {
  specialty: string;
  email?: string;
  phone?: string;
  cabinet?: string;
}

export interface PatientConversationAppointment {
  id: string;
  startsAt: Date;
  location?: string;
  status: 'confirmed' | 'pending' | 'cancelled';
}

export interface PatientConversationContact {
  id: string;
  name: string;
  role?: string;
  category: ConversationCategory;
  lastMessagePreview: string;
  lastMessageAt: Date;
  lastMessageDirection: 'incoming' | 'outgoing';
  lastMessageIsRead?: boolean;
  lastActivityAt: Date;
  readStatus: MessageReadStatus;
  unreadCount: number;
  notificationsEnabled: boolean;
  avatarUrl?: string | null;
  doctorDetails?: PatientConversationDoctorDetails | null;
  upcomingAppointment?: PatientConversationAppointment | null;
  note?: string | null;
}

export interface PatientThreadMessage {
  id: string;
  conversationId: string;
  content: string;
  sentAt: Date;
  direction: 'incoming' | 'outgoing';
  isRead?: boolean;
}
