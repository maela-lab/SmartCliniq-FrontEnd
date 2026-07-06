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
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { Observable, finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { MessageDto } from '@core/models/messagerie.models';
import { MessageService } from '@core/services/message/message.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import {
  MessageComposeBarComponent,
  MessageSendPayload,
} from '@shared/components/messages/message-compose-bar/message-compose-bar';
import { ThreadMessageBubbleComponent } from '@shared/components/messages/thread-message-bubble/thread-message-bubble';
import { ThreadMessage } from '@shared/models/message.models';
import { MedecinDto } from '@core/models/rdv.models';
import { ToastService } from '@shared/components/toast/toast.service';
import { mapMessageDtoToUi, mapThreadMessageToUi } from '@shared/utils/message.mapper';
import { medecinInitials } from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-patient-message-contact-medecin',
  imports: [
    FaIconComponent,
    FormsModule,
    RouterLink,
    MessageComposeBarComponent,
    ThreadMessageBubbleComponent,
  ],
  templateUrl: './patient-message-contact-medecin.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full min-h-0',
  },
})
export class PatientMessageContactMedecinPage implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  private readonly messageService = inject(MessageService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly threadContainer = viewChild<ElementRef<HTMLElement>>('threadContainer');

  protected readonly icons = icons;
  protected readonly initials = medecinInitials;

  protected readonly isLoadingList = signal(true);
  protected readonly listError = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly medecins = signal<MedecinDto[]>([]);

  protected readonly selectedMedecin = signal<MedecinDto | null>(null);
  protected readonly threadMessages = signal<ThreadMessage[]>([]);
  protected readonly discussionId = signal('');
  protected readonly isLoadingThread = signal(false);
  protected readonly isSending = signal(false);
  protected readonly sendSuccess = signal(false);
  protected readonly mobilePanel = signal<'list' | 'compose'>('list');

  protected readonly filteredMedecins = computed(() => {
    const query = this.search().trim().toLowerCase();
    const items = this.medecins();

    if (!query) {
      return items;
    }

    return items.filter(
      (medecin) =>
        medecin.nom.toLowerCase().includes(query) ||
        medecin.prenom.toLowerCase().includes(query) ||
        medecin.specialite.toLowerCase().includes(query),
    );
  });

  protected readonly sortedThreadMessages = computed(() =>
    [...this.threadMessages()].sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime()),
  );

  protected readonly selectedInitials = computed(() => {
    const medecin = this.selectedMedecin();
    if (!medecin) {
      return 'MD';
    }
    return this.initials(medecin.prenom, medecin.nom);
  });

  ngOnInit(): void {
    this.rdvService
      .getMedecins()
      .pipe(
        finalize(() => this.isLoadingList.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => this.medecins.set(response.medecins),
        error: (err: Error) => this.listError.set(err.message),
      });
  }

  protected selectMedecin(medecin: MedecinDto): void {
    this.selectedMedecin.set(medecin);
    this.sendSuccess.set(false);
    this.mobilePanel.set('compose');
    this.loadThread(medecin.utilisateur_id);
  }

  protected backToList(): void {
    this.mobilePanel.set('list');
  }

  protected sendMessage(payload: MessageSendPayload): void {
    const medecin = this.selectedMedecin();
    if (!medecin || (!payload.content && !payload.file)) {
      return;
    }

    const receiverId = medecin.utilisateur_id;
    const request$: Observable<MessageDto> = payload.file
      ? this.messageService.sendMessageWithFile(receiverId, payload.content, payload.file)
      : this.messageService.sendMessage({
          receiver_id: receiverId,
          content: payload.content,
        });

    this.isSending.set(true);
    this.sendSuccess.set(false);
    request$
      .pipe(
        finalize(() => this.isSending.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (message) => {
          this.discussionId.set(message.discussion_id);
          this.threadMessages.update((messages) => [
            ...messages,
            mapMessageDtoToUi(message, 'outgoing'),
          ]);
          this.sendSuccess.set(true);
          this.scrollThreadToBottom();
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected onThreadMessageUpdated(updated: ThreadMessage): void {
    this.threadMessages.update((messages) =>
      messages.map((message) => (message.id === updated.id ? updated : message)),
    );
  }

  private loadThread(contactUserId: string): void {
    this.isLoadingThread.set(true);
    this.threadMessages.set([]);
    this.discussionId.set('');

    this.messageService
      .getThread(contactUserId)
      .pipe(
        finalize(() => {
          this.isLoadingThread.set(false);
          this.scrollThreadToBottom();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.discussionId.set(response.discussion_id);
          this.threadMessages.set(response.messages.map(mapThreadMessageToUi));
        },
        error: (error: Error) => this.toastService.error(error.message),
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
}
