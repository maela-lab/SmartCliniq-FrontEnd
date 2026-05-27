import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { PatientSidebarComponent } from '@features/patient/components/patient-sidebar/patient-sidebar.component';

@Component({
  selector: 'app-patient-shell',
  imports: [RouterOutlet, PatientSidebarComponent],
  templateUrl: './patient-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-dvh w-full',
  },
})
export class PatientShellComponent {}
