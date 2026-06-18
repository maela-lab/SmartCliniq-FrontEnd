import { ChangeDetectionStrategy, Component } from '@angular/core';

import { UserRole } from '@core/models/auth.models';
import { PortalSettingsPageComponent } from '@shared/components/portal-settings-page/portal-settings-page.component';

@Component({
  selector: 'app-admin-settings-page',
  imports: [PortalSettingsPageComponent],
  template: `<app-portal-settings-page [role]="UserRole.Admin" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSettingsPage {
  protected readonly UserRole = UserRole;
}
