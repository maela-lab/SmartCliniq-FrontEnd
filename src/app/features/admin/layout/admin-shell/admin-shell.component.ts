import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AdminSidebarComponent } from '@features/admin/components/admin-sidebar/admin-sidebar.component';
import { AdminTopbar } from '@features/admin/components/admin-topbar/admin-topbar';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, AdminSidebarComponent, AdminTopbar],
  templateUrl: './admin-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-dvh w-full',
  },
})
export class AdminShellComponent {}
