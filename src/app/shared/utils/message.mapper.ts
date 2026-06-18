import { UserRole } from '@core/models/auth.models';
import {
  ContactDetailsDto,
  ContactSummaryDto,
  MessageDto,
  MessageFileFields,
  ThreadMessageDto,
} from '@core/models/messagerie.models';
import { ConversationContact, MessageAttachment, ThreadMessage } from '@shared/models/message.models';

export function mapAttachmentFromDto(dto: MessageFileFields): MessageAttachment | null {
  if (!dto.file_id) {
    return null;
  }

  return {
    fileId: dto.file_id,
    fileName: dto.file_name ?? 'Fichier',
    fileMimeType: dto.file_mime_type ?? null,
  };
}

export function messagePreviewFromDto(dto: Pick<MessageDto, 'content' | 'file_name'>): string {
  if (dto.content.trim()) {
    return dto.content;
  }

  if (dto.file_name) {
    return `Pièce jointe : ${dto.file_name}`;
  }

  return 'Pièce jointe';
}

export function mapContactSummaryToConversation(dto: ContactSummaryDto): ConversationContact {
  const category = dto.role === UserRole.Medecin ? 'medecin' : 'patient';
  const lastAt = dto.last_message_at ? new Date(dto.last_message_at) : new Date(0);

  return {
    id: dto.id,
    discussionId: dto.discussion_id ?? undefined,
    name: dto.name,
    role: dto.role === UserRole.Medecin ? 'Médecin' : 'Patient',
    category,
    lastMessagePreview: dto.last_message_preview ?? '',
    lastMessageAt: lastAt,
    lastActivityAt: lastAt,
    lastMessageDirection: dto.last_message_is_mine ? 'outgoing' : 'incoming',
    lastMessageIsRead: dto.last_message_lu,
    readStatus: dto.unread_count > 0 ? 'unread' : 'read',
    unreadCount: dto.unread_count,
    notificationsEnabled: true,
    avatarUrl: null,
  };
}

export function mapContactDetailsToConversation(dto: ContactDetailsDto): ConversationContact {
  const category = dto.role === UserRole.Medecin ? 'medecin' : 'patient';
  const roleLabel =
    dto.role === UserRole.Medecin && dto.specialite
      ? dto.specialite
      : dto.role === UserRole.Medecin
        ? 'Médecin'
        : 'Patient';

  const upcomingAppointment = dto.upcoming_appointment
    ? {
        id: dto.upcoming_appointment.id,
        startsAt: new Date(dto.upcoming_appointment.starts_at),
        status: mapRdvStatus(dto.upcoming_appointment.status),
        location: dto.upcoming_appointment.motif ?? undefined,
      }
    : null;

  return {
    id: dto.id,
    discussionId: dto.discussion_id ?? undefined,
    name: dto.name,
    role: roleLabel,
    category,
    lastMessagePreview: '',
    lastMessageAt: new Date(),
    lastActivityAt: new Date(),
    readStatus: 'read',
    unreadCount: 0,
    notificationsEnabled: true,
    avatarUrl: null,
    upcomingAppointment,
    note: dto.description ?? undefined,
    contactDetails: {
      email: dto.email,
      phone: dto.telephone,
      specialty: dto.specialite ?? undefined,
      numeroOrdre: dto.numero_ordre ?? undefined,
      birthday: dto.birthday ?? undefined,
    },
  };
}

function mapRdvStatus(
  status: string,
): 'confirmed' | 'pending' | 'cancelled' {
  if (status === 'confirmed' || status === 'completed') {
    return 'confirmed';
  }
  if (status === 'cancelled' || status === 'refused') {
    return 'cancelled';
  }
  return 'pending';
}

export function mapThreadMessageToUi(dto: ThreadMessageDto): ThreadMessage {
  return {
    id: dto.id,
    conversationId: dto.discussion_id,
    content: dto.content,
    sentAt: new Date(dto.date_envoi),
    editedAt: dto.edited_at ? new Date(dto.edited_at) : null,
    isEditable: dto.is_editable ?? false,
    direction: dto.is_mine ? 'outgoing' : 'incoming',
    isRead: dto.lu,
    attachment: mapAttachmentFromDto(dto),
  };
}

export function mapMessageDtoToUi(
  dto: MessageDto,
  direction: 'incoming' | 'outgoing',
): ThreadMessage {
  return {
    id: dto.id,
    conversationId: dto.discussion_id,
    content: dto.content,
    sentAt: new Date(dto.date_envoi),
    editedAt: dto.edited_at ? new Date(dto.edited_at) : null,
    isEditable: dto.is_editable ?? direction === 'outgoing',
    direction,
    isRead: dto.lu,
    attachment: mapAttachmentFromDto(dto),
  };
}
