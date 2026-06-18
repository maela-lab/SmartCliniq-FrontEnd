import { UserRole } from '@core/models/auth.models';

export interface ContactSummaryDto {
  id: string;
  discussion_id: string | null;
  name: string;
  role: UserRole;
  last_message_preview: string | null;
  last_message_at: string | null;
  unread_count: number;
  last_message_is_mine: boolean;
  last_message_lu: boolean;
}

export interface InboxListResponse {
  contacts: ContactSummaryDto[];
}

export interface UpcomingAppointmentDto {
  id: string;
  starts_at: string;
  status: string;
  motif: string | null;
}

export interface ContactDetailsDto {
  id: string;
  discussion_id: string | null;
  nom: string;
  prenom: string;
  name: string;
  email: string;
  telephone: string;
  role: UserRole;
  specialite: string | null;
  numero_ordre: string | null;
  birthday: string | null;
  description?: string | null;
  upcoming_appointment: UpcomingAppointmentDto | null;
}

export interface MessageFileFields {
  file_id: string | null;
  file_name: string | null;
  file_mime_type: string | null;
  file_url: string | null;
}

export interface ThreadMessageDto extends MessageFileFields {
  id: string;
  discussion_id: string;
  sender_id: string;
  content: string;
  subject: string;
  date_envoi: string;
  edited_at?: string | null;
  is_editable?: boolean;
  lu: boolean;
  is_mine: boolean;
}

export interface ThreadResponse {
  discussion_id: string;
  contact: ContactDetailsDto;
  messages: ThreadMessageDto[];
}

export interface MessageAttachmentDto {
  file_id: string;
  file_name: string;
  file_mime_type: string;
  file_url: string;
  size: number;
}

export interface SendMessageRequest {
  receiver_id: string;
  content?: string;
  subject?: string;
  file_id?: string | null;
}

export interface MessageDto extends MessageFileFields {
  id: string;
  discussion_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  subject: string;
  date_envoi: string;
  edited_at?: string | null;
  is_editable?: boolean;
  lu: boolean;
}
