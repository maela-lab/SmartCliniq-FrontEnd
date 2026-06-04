import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnDestroy,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { MessageService } from '@core/services/message/message.service';
import { ThreadMessage } from '@shared/models/message.models';

@Component({
  selector: 'app-thread-message-bubble',
  imports: [DatePipe, FaIconComponent],
  templateUrl: './thread-message-bubble.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThreadMessageBubbleComponent implements OnDestroy {
  readonly message = input.required<ThreadMessage>();
  readonly senderInitials = input('SC');

  private readonly messageService = inject(MessageService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly imagePreviewUrl = signal<string | null>(null);
  protected readonly isDownloading = signal(false);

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
  }

  ngOnDestroy(): void {
    this.revokeImagePreview();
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
