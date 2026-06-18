import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize, Observable } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { UserRole } from '@core/models/auth.models';
import { MessageDto, ThreadMessageDto } from '@core/models/messagerie.models';
import { AuthService } from '@core/services/auth/auth.service';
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
    FormsModule,
    OneMessageComponent,
    ThreadMessageBubbleComponent,
    MessageComposeBarComponent,
    ConversationDetailsPanelComponent,
    RouterLink,
  ],
  templateUrl: './portal-message-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full min-h-0',
  },
})
export class PortalMessagePageComponent implements OnInit {
  private readonly messageService = inject(MessageService);
  private readonly webSocketService = inject(WebSocketService);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  protected readonly isPatientPortal = computed(
    () => this.authService.getCurrentUser()?.role === UserRole.Patient,
  );

  private readonly threadContainer = viewChild<ElementRef<HTMLElement>>('threadContainer');

  protected readonly icons = icons;

  protected readonly contacts = signal<ConversationContact[]>([]);
  protected readonly inboxSearch = signal('');
  protected readonly newConversationOpen = signal(false);
  protected readonly selectedContactUserId = signal<string | null>(null);
  protected readonly selectedContactDetails = signal<ConversationContact | null>(null);
  protected readonly threadMessagesSignal = signal<ThreadMessage[]>([]);
  protected readonly discussionId = signal('');

  protected readonly isLoadingInbox = signal(true);
  protected readonly isLoadingThread = signal(false);
  protected readonly isSending = signal(false);
  protected readonly isDeletingConversation = signal(false);
  protected readonly mobilePanel = signal<'inbox' | 'thread'>('inbox');

  protected readonly filteredContacts = computed(() => {
    const query = this.inboxSearch().trim().toLowerCase();
    const items = this.contacts();

    if (!query) {
      return items;
    }

    return items.filter(
      (contact) =>
        contact.name.toLowerCase().includes(query) ||
        (contact.role?.toLowerCase().includes(query) ?? false),
    );
  });

  protected readonly newConversationContacts = computed(() => {
    const query = this.inboxSearch().trim().toLowerCase();
    const items = this.contacts().filter((contact) => !contact.discussionId);

    if (!query) {
      return items;
    }

    return items.filter(
      (contact) =>
        contact.name.toLowerCase().includes(query) ||
        (contact.role?.toLowerCase().includes(query) ?? false),
    );
  });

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

  ngOnInit(): void {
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
          return;
        }

        if (event.type === WsEventType.MessageUpdated) {
          this.handleMessageUpdated(event.payload);
        }
      });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const contactId = params.get('contact');
        if (contactId) {
          this.selectConversation(contactId);
        }
      });
  }

  protected selectConversation(contactUserId: string): void {
    this.selectedContactUserId.set(contactUserId);
    this.mobilePanel.set('thread');
    this.newConversationOpen.set(false);
    this.loadThread(contactUserId);
  }

  protected backToInbox(): void {
    this.mobilePanel.set('inbox');
  }

  protected openNewConversationPicker(): void {
    this.newConversationOpen.set(true);
    this.inboxSearch.set('');
  }

  protected closeNewConversationPicker(): void {
    this.newConversationOpen.set(false);
    this.inboxSearch.set('');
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
          this.scrollThreadToBottom();
        },
        error: (error: Error) => {
          this.toastService.error(error.message);
        },
      });
  }

  protected deleteConversation(): void {
    const contactUserId = this.selectedContactUserId();
    if (!contactUserId || this.isDeletingConversation()) {
      return;
    }

    const confirmed = window.confirm(
      'Supprimer cette conversation de votre boîte de réception ? L’historique restera visible pour votre interlocuteur.',
    );
    if (!confirmed) {
      return;
    }

    this.isDeletingConversation.set(true);
    this.messageService
      .deleteConversation(contactUserId)
      .pipe(
        finalize(() => this.isDeletingConversation.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.selectedContactUserId.set(null);
          this.selectedContactDetails.set(null);
          this.threadMessagesSignal.set([]);
          this.discussionId.set('');
          this.mobilePanel.set('inbox');
          this.loadInbox(false);
          this.toastService.success('Conversation supprimée.');
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected onThreadMessageUpdated(updated: ThreadMessage): void {
    this.threadMessagesSignal.update((messages) =>
      messages.map((message) => (message.id === updated.id ? updated : message)),
    );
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

          const queryContactId = this.route.snapshot.queryParamMap.get('contact');
          const activeContactId = this.selectedContactUserId() ?? queryContactId;

          if (activeContactId && mapped.some((contact) => contact.id === activeContactId)) {
            this.selectConversation(activeContactId);
          } else if (selectFirst && mapped.length > 0 && !queryContactId) {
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
          this.scrollThreadToBottom();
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
    this.scrollThreadToBottom();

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

  private handleMessageUpdated(payload: Record<string, unknown>): void {
    const messageRaw = payload['message'];
    if (typeof messageRaw !== 'object' || messageRaw === null) {
      return;
    }

    const dto = messageRaw as ThreadMessageDto;
    const discussionId = this.discussionId();
    if (!discussionId || dto.discussion_id !== discussionId) {
      return;
    }

    const updated = mapThreadMessageToUi(dto);
    this.onThreadMessageUpdated(updated);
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

  private scrollThreadToBottom(): void {
    queueMicrotask(() => {
      const element = this.threadContainer()?.nativeElement;
      if (element) {
        element.scrollTop = element.scrollHeight;
      }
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
