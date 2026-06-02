import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { PatientSidebarComponent } from '@features/patient/components/patient-sidebar/patient-sidebar.component';
import { PatientTopbar } from "@features/patient/components/patient-topbar/patient-topbar";

@Component({
  selector: 'app-patient-shell',
  imports: [RouterOutlet, PatientSidebarComponent, PatientTopbar],
  templateUrl: './patient-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-dvh w-full',
  },
})
export class PatientShellComponent {}
