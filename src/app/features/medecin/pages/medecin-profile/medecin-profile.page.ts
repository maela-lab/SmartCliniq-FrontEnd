import { ChangeDetectionStrategy, Component } from '@angular/core';

import { UserRole } from '@core/models/auth.models';
import { PortalProfilePageComponent } from '@shared/components/portal-profile-page/portal-profile-page.component';

@Component({
  selector: 'app-medecin-profile-page',
  imports: [PortalProfilePageComponent],
  template: `<app-portal-profile-page [role]="UserRole.Medecin" namePrefix="Dr " />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinProfilePage {
  protected readonly UserRole = UserRole;
}
