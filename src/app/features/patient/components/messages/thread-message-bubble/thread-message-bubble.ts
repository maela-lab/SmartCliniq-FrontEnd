import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { PatientThreadMessage } from '@features/patient/models/message.models';

@Component({
  selector: 'app-thread-message-bubble',
  imports: [DatePipe, FaIconComponent],
  templateUrl: './thread-message-bubble.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThreadMessageBubbleComponent {
  readonly message = input.required<PatientThreadMessage>();
  readonly senderInitials = input('SC');

  protected readonly icons = icons;
}
