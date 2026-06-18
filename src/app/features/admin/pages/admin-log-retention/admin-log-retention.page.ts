import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AdminLogRetentionPanelComponent } from '@features/admin/components/admin-log-retention-panel/admin-log-retention-panel.component';

@Component({
  selector: 'app-admin-log-retention-page',
  imports: [AdminLogRetentionPanelComponent],
  template: `<app-admin-log-retention-panel />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLogRetentionPage {}
