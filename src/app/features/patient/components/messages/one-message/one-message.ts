import { DatePipe, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { PatientConversationContact } from '@features/patient/models/message.models';

@Component({
  selector: 'app-one-message',
  imports: [DatePipe, FaIconComponent, NgOptimizedImage],
  templateUrl: './one-message.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OneMessageComponent {
  readonly contact = input.required<PatientConversationContact>();
  readonly selected = input(false);

  readonly contactSelect = output<string>();

  protected readonly icons = icons;

  protected readonly contactInitials = computed(() => {
    const parts = this.contact()
      .name.trim()
      .split(/\s+/)
      .filter(Boolean);

    if (parts.length === 0) {
      return 'SC';
    }

    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  });

  protected selectContact(): void {
    this.contactSelect.emit(this.contact().id);
  }
}
