import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize, Observable } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { MessageDto } from '@core/models/messagerie.models';
import { WsChannel, WsEventType } from '@core/models/websocket.models';
import { MessageService } from '@core/services/message/message.service';
import { WebSocketService } from '@core/services/websocket/websocket.service';
import { ConversationDetailsPanelComponent } from '@shared/components/messages/conversation-details-panel/conversation-details-panel';
import { MessageComposeBarComponent, MessageSendPayload } from '@shared/components/messages/message-compose-bar/message-compose-bar';
import { OneMessageComponent } from '@shared/components/messages/one-message/one-message';
import { ThreadMessageBubbleComponent } from '@shared/components/messages/thread-message-bubble/thread-message-bubble';
import { ConversationContact, ThreadMessage } from '@shared/models/message.models';
import { ToastService } from '@shared/components/toast/toast.service';
import {
  mapContactDetailsToConversation,
  mapContactSummaryToConversation,
  mapMessageDtoToUi,
  mapThreadMessageToUi,
  messagePreviewFromDto,
} from '@shared/utils/message.mapper';

@Component({
  selector: 'app-portal-message-page',
  imports: [
    FaIconComponent,
    OneMessageComponent,
    ThreadMessageBubbleComponent,
    MessageComposeBarComponent,
    ConversationDetailsPanelComponent,
  ],
  templateUrl: './portal-message-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full min-h-0',
  },
})
export class PortalMessagePageComponent {
  private readonly messageService = inject(MessageService);
  private readonly webSocketService = inject(WebSocketService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;

  protected readonly contacts = signal<ConversationContact[]>([]);
  protected readonly selectedContactUserId = signal<string | null>(null);
  protected readonly selectedContactDetails = signal<ConversationContact | null>(null);
  protected readonly threadMessagesSignal = signal<ThreadMessage[]>([]);
  protected readonly discussionId = signal('');

  protected readonly isLoadingInbox = signal(true);
  protected readonly isLoadingThread = signal(false);
  protected readonly isSending = signal(false);
  protected readonly mobilePanel = signal<'inbox' | 'thread'>('inbox');

  protected readonly selectedContact = computed(() => {
    const contactUserId = this.selectedContactUserId();
    if (!contactUserId) {
      return null;
    }

    return (
      this.selectedContactDetails() ??
      this.contacts().find((contact) => contact.id === contactUserId) ??
      null
    );
  });

  protected readonly threadMessages = computed(() =>
    [...this.threadMessagesSignal()].sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime()),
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

  constructor() {
    this.loadInbox();

    this.webSocketService
      .eventsByChannel(WsChannel.Messages)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event.type === WsEventType.MessageNew) {
          this.handleRealtimeMessage(event.payload);
          return;
        }

        if (event.type === WsEventType.MessageRead) {
          this.handleMessagesRead(event.payload);
        }
      });
  }

  protected selectConversation(contactUserId: string): void {
    this.selectedContactUserId.set(contactUserId);
    this.mobilePanel.set('thread');
    this.loadThread(contactUserId);
  }

  protected backToInbox(): void {
    this.mobilePanel.set('inbox');
  }

  protected sendMessage(payload: MessageSendPayload): void {
    const receiverId = this.selectedContactUserId();
    if (!receiverId || (!payload.content && !payload.file)) {
      return;
    }

    const request$: Observable<MessageDto> = payload.file
      ? this.messageService.sendMessageWithFile(receiverId, payload.content, payload.file)
      : this.messageService.sendMessage({
          receiver_id: receiverId,
          content: payload.content,
        });

    this.isSending.set(true);
    request$
      .pipe(
        finalize(() => this.isSending.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (message) => {
          this.discussionId.set(message.discussion_id);
          this.appendThreadMessage(mapMessageDtoToUi(message, 'outgoing'));
          this.patchInboxAfterSend(receiverId, message);
          this.refreshContactDetails(receiverId);
        },
        error: (error: Error) => {
          this.toastService.error(error.message);
        },
      });
  }

  private loadInbox(selectFirst = true): void {
    this.isLoadingInbox.set(true);
    this.messageService
      .listInbox()
      .pipe(
        finalize(() => this.isLoadingInbox.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          const mapped = response.contacts.map(mapContactSummaryToConversation);
          this.contacts.set(mapped);

          const activeContactId = this.selectedContactUserId();
          if (activeContactId) {
            this.reloadThread(activeContactId);
          } else if (selectFirst && mapped.length > 0) {
            this.selectConversation(mapped[0].id);
          }
        },
        error: (error: Error) => {
          this.toastService.error(error.message);
        },
      });
  }

  private loadThread(contactUserId: string, showLoading = true): void {
    if (showLoading) {
      this.isLoadingThread.set(true);
    }

    this.messageService
      .getThread(contactUserId)
      .pipe(
        finalize(() => {
          if (showLoading) {
            this.isLoadingThread.set(false);
          }
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.discussionId.set(response.discussion_id);
          this.selectedContactDetails.set(mapContactDetailsToConversation(response.contact));
          this.threadMessagesSignal.set(response.messages.map(mapThreadMessageToUi));
          this.clearUnreadInInbox(contactUserId);
        },
        error: (error: Error) => {
          this.toastService.error(error.message);
        },
      });
  }

  private reloadThread(contactUserId: string): void {
    this.loadThread(contactUserId, false);
  }

  private refreshContactDetails(contactUserId: string): void {
    this.messageService
      .getContactDetails(contactUserId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (details) => {
          const mapped = mapContactDetailsToConversation(details);
          this.selectedContactDetails.set(mapped);
          this.mergeContactIntoInbox(mapped);
        },
      });
  }

  private handleRealtimeMessage(payload: Record<string, unknown>): void {
    const messageRaw = payload['message'];
    if (typeof messageRaw !== 'object' || messageRaw === null) {
      return;
    }

    const dto = messageRaw as MessageDto;
    const contactId = this.readString(payload, 'contact_id');

    this.loadInbox(false);

    const activeContactId = this.selectedContactUserId();
    const isActiveThread =
      (contactId && activeContactId === contactId) ||
      (dto.discussion_id && this.discussionId() === dto.discussion_id);

    if (!isActiveThread) {
      return;
    }

    const mapped = mapMessageDtoToUi(dto, 'incoming');
    if (this.threadMessagesSignal().some((message) => message.id === mapped.id)) {
      return;
    }

    this.appendThreadMessage(mapped);
    this.discussionId.set(dto.discussion_id);
    this.markMessageAsRead(dto.id);

    if (contactId) {
      this.refreshContactDetails(contactId);
    }
  }

  private handleMessagesRead(payload: Record<string, unknown>): void {
    const discussionId = this.readString(payload, 'discussion_id');
    if (!discussionId || discussionId !== this.discussionId()) {
      this.loadInbox(false);
      return;
    }

    const contactUserId = this.selectedContactUserId();
    if (contactUserId) {
      this.reloadThread(contactUserId);
    }
    this.loadInbox(false);
  }

  private markMessageAsRead(messageUuid: string): void {
    this.messageService
      .markMessageRead(messageUuid)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.threadMessagesSignal.update((messages) =>
            messages.map((message) =>
              message.id === updated.id
                ? { ...message, isRead: updated.lu }
                : message,
            ),
          );
        },
      });
  }

  private appendThreadMessage(message: ThreadMessage): void {
    this.threadMessagesSignal.update((messages) => [...messages, message]);
  }

  private patchInboxAfterSend(contactUserId: string, message: MessageDto): void {
    this.contacts.update((contacts) =>
      contacts.map((contact) => {
        if (contact.id !== contactUserId) {
          return contact;
        }

        return {
          ...contact,
          discussionId: message.discussion_id,
          lastMessagePreview: messagePreviewFromDto(message),
          lastMessageAt: new Date(message.date_envoi),
          lastActivityAt: new Date(message.date_envoi),
          lastMessageDirection: 'outgoing',
          lastMessageIsRead: message.lu,
          readStatus: 'read',
          unreadCount: 0,
        };
      }),
    );
  }

  private clearUnreadInInbox(contactUserId: string): void {
    this.contacts.update((contacts) =>
      contacts.map((contact) =>
        contact.id === contactUserId
          ? { ...contact, unreadCount: 0, readStatus: 'read' as const }
          : contact,
      ),
    );
  }

  private mergeContactIntoInbox(contact: ConversationContact): void {
    this.contacts.update((contacts) => {
      const index = contacts.findIndex((item) => item.id === contact.id);
      if (index === -1) {
        return [contact, ...contacts];
      }

      const next = [...contacts];
      next[index] = { ...next[index], ...contact, lastMessagePreview: next[index].lastMessagePreview };
      return next;
    });
  }

  private readString(payload: Record<string, unknown>, ...keys: string[]): string | null {
    for (const key of keys) {
      const value = payload[key];
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
    }

    return null;
  }
}
