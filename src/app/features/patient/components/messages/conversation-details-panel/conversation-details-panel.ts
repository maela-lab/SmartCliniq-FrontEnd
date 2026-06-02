import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { PatientConversationContact } from '@features/patient/models/message.models';

@Component({
  selector: 'app-conversation-details-panel',
  imports: [DatePipe, FaIconComponent],
  templateUrl: './conversation-details-panel.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConversationDetailsPanelComponent {
  readonly contact = input<PatientConversationContact | null>(null);

  protected readonly icons = icons;

  protected readonly contactInitials = computed(() => {
    const currentContact = this.contact();
    if (!currentContact) {
      return 'SC';
    }

    const parts = currentContact.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'SC';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  });

  protected readonly lastActivityLabel = computed(() => {
    const currentContact = this.contact();
    if (!currentContact) {
      return '';
    }

    const diffMs = Date.now() - currentContact.lastActivityAt.getTime();
    const diffMinutes = Math.max(1, Math.round(diffMs / 60_000));

    if (diffMinutes < 60) {
      return `Actif il y a ${diffMinutes} min`;
    }

    const diffHours = Math.round(diffMinutes / 60);
    return `Actif il y a ${diffHours} h`;
  });
}
