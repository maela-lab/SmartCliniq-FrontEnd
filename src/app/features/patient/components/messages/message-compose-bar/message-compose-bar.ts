import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';

const DRAFT_MAX_LINES = 3;

@Component({
  selector: 'app-message-compose-bar',
  imports: [FaIconComponent, ReactiveFormsModule],
  templateUrl: './message-compose-bar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageComposeBarComponent {
  protected readonly icons = icons;
  protected readonly draftControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(2000)],
  });
  protected readonly selectedFileName = signal<string | null>(null);

  readonly messageSend = output<string>();
  readonly fileAttach = output<File>();

  private readonly draftArea = viewChild<ElementRef<HTMLTextAreaElement>>('draftArea');

  protected sendMessage(): void {
    const content = this.draftControl.value.trim();
    if (!content) {
      return;
    }

    this.messageSend.emit(content);
    this.draftControl.reset('');
    this.selectedFileName.set(null);
    this.resetTextareaHeight();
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
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    this.selectedFileName.set(file.name);
    this.fileAttach.emit(file);
    input.value = '';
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
