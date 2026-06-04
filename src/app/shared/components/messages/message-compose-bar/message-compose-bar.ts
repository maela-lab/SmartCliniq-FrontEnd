import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { startWith } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';

const DRAFT_MAX_LINES = 3;

export interface MessageSendPayload {
  content: string;
  file: File | null;
}

@Component({
  selector: 'app-message-compose-bar',
  imports: [FaIconComponent, ReactiveFormsModule],
  templateUrl: './message-compose-bar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageComposeBarComponent {
  readonly disabled = input(false);

  protected readonly icons = icons;
  protected readonly draftControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(10_000)],
  });
  protected readonly pendingFile = signal<File | null>(null);

  readonly messageSend = output<MessageSendPayload>();

  private readonly draftArea = viewChild<ElementRef<HTMLTextAreaElement>>('draftArea');
  private readonly draftText = toSignal(
    this.draftControl.valueChanges.pipe(startWith(this.draftControl.value)),
    { initialValue: '' },
  );

  /** Texte seul, fichier seul, ou les deux. */
  protected readonly canSend = computed(
    () => Boolean(this.draftText().trim() || this.pendingFile()) && !this.disabled(),
  );

  protected sendMessage(): void {
    if (!this.canSend()) {
      return;
    }

    this.messageSend.emit({
      content: this.draftControl.value.trim(),
      file: this.pendingFile(),
    });
    this.draftControl.reset('');
    this.pendingFile.set(null);
    this.resetTextareaHeight();
  }

  protected removePendingFile(): void {
    this.pendingFile.set(null);
  }

  protected onDraftKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  protected resizeTextarea(textarea: HTMLTextAreaElement): void {
    const maxHeight = this.getMaxTextareaHeight(textarea);

    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }

  protected onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) {
      return;
    }

    this.pendingFile.set(file);
    inputEl.value = '';
  }

  private resetTextareaHeight(): void {
    const textarea = this.draftArea()?.nativeElement;
    if (!textarea) {
      return;
    }

    textarea.style.height = 'auto';
    textarea.style.overflowY = 'hidden';
  }

  private getMaxTextareaHeight(textarea: HTMLTextAreaElement): number {
    const style = getComputedStyle(textarea);
    const fontSize = Number.parseFloat(style.fontSize);
    const lineHeight =
      Number.parseFloat(style.lineHeight) || (Number.isNaN(fontSize) ? 22.75 : fontSize * 1.625);
    const padding =
      Number.parseFloat(style.paddingTop) +
      Number.parseFloat(style.paddingBottom) +
      Number.parseFloat(style.borderTopWidth) +
      Number.parseFloat(style.borderBottomWidth);

    return lineHeight * DRAFT_MAX_LINES + padding;
  }
}
