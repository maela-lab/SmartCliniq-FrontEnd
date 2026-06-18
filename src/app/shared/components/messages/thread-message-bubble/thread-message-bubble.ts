import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { MessageService } from '@core/services/message/message.service';
import { ThreadMessage } from '@shared/models/message.models';
import { mapThreadMessageToUi } from '@shared/utils/message.mapper';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-thread-message-bubble',
  imports: [DatePipe, FaIconComponent, FormsModule],
  templateUrl: './thread-message-bubble.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThreadMessageBubbleComponent implements OnDestroy {
  readonly message = input.required<ThreadMessage>();
  readonly senderInitials = input('SC');
  readonly messageUpdated = output<ThreadMessage>();

  private readonly messageService = inject(MessageService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly imagePreviewUrl = signal<string | null>(null);
  protected readonly isDownloading = signal(false);
  protected readonly isEditing = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly editContent = signal('');

  constructor() {
    effect((onCleanup) => {
      const attachment = this.message().attachment;
      this.revokeImagePreview();

      if (!attachment?.fileId || !this.isImageMime(attachment.fileMimeType)) {
        return;
      }

      const subscription = this.messageService.downloadAttachment(attachment.fileId).subscribe({
        next: (blob) => {
          this.revokeImagePreview();
          this.imagePreviewUrl.set(URL.createObjectURL(blob));
        },
      });

      onCleanup(() => {
        subscription.unsubscribe();
        this.revokeImagePreview();
      });
    });

    effect(() => {
      this.message();
      this.isEditing.set(false);
    });
  }

  ngOnDestroy(): void {
    this.revokeImagePreview();
  }

  protected startEdit(): void {
    if (!this.message().isEditable) {
      return;
    }
    this.editContent.set(this.message().content);
    this.isEditing.set(true);
  }

  protected cancelEdit(): void {
    this.isEditing.set(false);
    this.editContent.set('');
  }

  protected saveEdit(): void {
    const content = this.editContent().trim();
    if (!content || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.messageService
      .updateMessage(this.message().id, content)
      .pipe(
        finalize(() => this.isSaving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (dto) => {
          this.isEditing.set(false);
          this.messageUpdated.emit(mapThreadMessageToUi(dto));
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected downloadAttachment(): void {
    const attachment = this.message().attachment;
    if (!attachment || this.isDownloading()) {
      return;
    }

    this.isDownloading.set(true);
    this.messageService
      .downloadAttachment(attachment.fileId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = attachment.fileName;
          anchor.click();
          URL.revokeObjectURL(url);
          this.isDownloading.set(false);
        },
        error: () => {
          this.isDownloading.set(false);
        },
      });
  }

  protected isImageMime(mimeType: string | null): boolean {
    return Boolean(mimeType?.startsWith('image/'));
  }

  private revokeImagePreview(): void {
    const current = this.imagePreviewUrl();
    if (current) {
      URL.revokeObjectURL(current);
    }
    this.imagePreviewUrl.set(null);
  }
}
