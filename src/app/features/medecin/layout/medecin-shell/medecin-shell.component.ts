import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { MedecinSidebarComponent } from '@features/medecin/components/medecin-sidebar/medecin-sidebar.component';

@Component({
  selector: 'app-medecin-shell',
  imports: [RouterOutlet, MedecinSidebarComponent],
  templateUrl: './medecin-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-dvh w-full',
  },
})
export class MedecinShellComponent {}
