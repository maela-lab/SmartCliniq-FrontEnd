import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { ConversationDetailsPanelComponent } from '@features/patient/components/messages/conversation-details-panel/conversation-details-panel';
import { MessageComposeBarComponent } from '@features/patient/components/messages/message-compose-bar/message-compose-bar';
import { OneMessageComponent } from '@features/patient/components/messages/one-message/one-message';
import { ThreadMessageBubbleComponent } from '@features/patient/components/messages/thread-message-bubble/thread-message-bubble';
import {
  PatientConversationContact,
  PatientThreadMessage,
} from '@features/patient/models/message.models';

@Component({
  selector: 'app-patient-message',
  imports: [
    FaIconComponent,
    OneMessageComponent,
    ThreadMessageBubbleComponent,
    MessageComposeBarComponent,
    ConversationDetailsPanelComponent,
  ],
  templateUrl: './message.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full min-h-0',
  },
})
export class PatientMessagePage {
  protected readonly icons = icons;
  protected readonly selectedConversationId = signal<string>('conv-1');
  protected readonly mobilePanel = signal<'inbox' | 'thread'>('inbox');

  private readonly fakeContacts: PatientConversationContact[] = [
    {
      id: 'conv-1',
      name: 'Dr Dupont',
      role: 'Médecin généraliste',
      category: 'medecin',
      lastMessagePreview: 'Les résultats de votre examen sont disponibles.',
      lastMessageAt: new Date('2024-06-01T10:30:00'),
      lastMessageDirection: 'incoming',
      lastActivityAt: new Date(Date.now() - 20 * 60_000),
      readStatus: 'unread',
      unreadCount: 2,
      notificationsEnabled: true,
      avatarUrl: null,
      doctorDetails: {
        specialty: 'Médecine générale',
        email: 'dr.dupont@smartcliniq.fr',
        phone: '03 80 00 00 00',
        cabinet: 'Cabinet SmartCliniq — Bâtiment A',
      },
      upcomingAppointment: {
        id: 'rdv-1',
        startsAt: new Date('2024-06-15T14:00:00'),
        location: 'Consultation 2',
        status: 'confirmed',
      },
      note: 'Suivi médical en cours, résultats d\'examen à consulter.',
    },
    {
      id: 'conv-3',
      name: 'Dr Martin',
      role: 'Cardiologue',
      category: 'medecin',
      lastMessagePreview: 'Bonjour docteur, merci pour votre message.',
      lastMessageAt: new Date('2024-06-08T14:15:00'),
      lastMessageDirection: 'outgoing',
      lastMessageIsRead: true,
      lastActivityAt: new Date(Date.now() - 3 * 60 * 60_000),
      readStatus: 'read',
      unreadCount: 0,
      notificationsEnabled: true,
      avatarUrl: null,
      doctorDetails: {
        specialty: 'Cardiologie',
        phone: '03 80 00 00 12',
        email: 'dr.martin@smartcliniq.fr',
      },
      upcomingAppointment: null,
      note: null,
    },
  ];

  private readonly threadMessagesSignal = signal<PatientThreadMessage[]>([
    {
      id: 'thread-1',
      conversationId: 'conv-1',
      content: 'Bonjour, je vous écris concernant votre dernier examen.',
      sentAt: new Date('2024-06-01T09:45:00'),
      direction: 'incoming',
    },
    {
      id: 'thread-2',
      conversationId: 'conv-1',
      content: 'Bonjour docteur, merci pour votre message.',
      sentAt: new Date('2024-06-01T09:52:00'),
      direction: 'outgoing',
      isRead: true,
    },
    {
      id: 'thread-3',
      conversationId: 'conv-1',
      content:
        'Les résultats de votre examen sont disponibles dans votre dossier. N\'hésitez pas à me contacter si vous avez des questions.',
      sentAt: new Date('2024-06-01T10:30:00'),
      direction: 'incoming',
    },
  ]);

  protected readonly selectedContact = computed(
    () => this.contacts.find((contact) => contact.id === this.selectedConversationId()) ?? null,
  );

  protected readonly threadMessages = computed(() =>
    this.threadMessagesSignal()
      .filter((message) => message.conversationId === this.selectedConversationId())
      .sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime()),
  );

  protected readonly selectedContactInitials = computed(() => {
    const contact = this.selectedContact();
    if (!contact) {
      return 'SC';
    }

    const parts = contact.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'SC';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  });

  protected get contacts(): PatientConversationContact[] {
    return [...this.fakeContacts].sort(
      (a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime(),
    );
  }

  protected selectConversation(conversationId: string): void {
    this.selectedConversationId.set(conversationId);
    this.mobilePanel.set('thread');
  }

  protected backToInbox(): void {
    this.mobilePanel.set('inbox');
  }

  protected sendMessage(content: string): void {
    const newMessage: PatientThreadMessage = {
      id: `thread-${Date.now()}`,
      conversationId: this.selectedConversationId(),
      content,
      sentAt: new Date(),
      direction: 'outgoing',
      isRead: false,
    };

    this.threadMessagesSignal.update((messages) => [...messages, newMessage]);
  }

  protected attachFile(file: File): void {
    void file;
  }
}
