import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';

@Component({
  selector: 'app-patient-dashboard-page',
  imports: [FaIconComponent],
  templateUrl: './patient-dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex h-full min-h-0 flex-1 flex-col overflow-hidden',
  },
})
export class PatientDashboardPage {
  protected readonly icons = icons;
}
