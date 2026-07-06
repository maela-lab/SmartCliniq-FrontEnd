import { ChangeDetectionStrategy, Component } from '@angular/core';

import { UserRole } from '@core/models/auth.models';
import { PortalSettingsPageComponent } from '@shared/components/portal-settings-page/portal-settings-page.component';

@Component({
  selector: 'app-patient-settings-page',
  imports: [PortalSettingsPageComponent],
  template: `<app-portal-settings-page [role]="UserRole.Patient" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientSettingsPage {
  protected readonly UserRole = UserRole;
}
