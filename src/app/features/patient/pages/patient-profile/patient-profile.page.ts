import { ChangeDetectionStrategy, Component } from '@angular/core';

import { UserRole } from '@core/models/auth.models';
import { PortalProfilePageComponent } from '@shared/components/portal-profile-page/portal-profile-page.component';

@Component({
  selector: 'app-patient-profile-page',
  imports: [PortalProfilePageComponent],
  template: `<app-portal-profile-page [role]="UserRole.Patient" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientProfilePage {
  protected readonly UserRole = UserRole;
}
