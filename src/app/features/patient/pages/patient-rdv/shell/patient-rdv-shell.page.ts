import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-patient-rdv-shell',
  imports: [RouterOutlet],
  template: `<div class="mx-auto w-full max-w-6xl"><router-outlet /></div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block w-full min-h-0',
  },
})
export class PatientRdvShellPage {}
