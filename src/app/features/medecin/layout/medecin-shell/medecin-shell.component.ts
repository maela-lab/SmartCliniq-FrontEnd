import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { MedecinSidebarComponent } from '@features/medecin/components/medecin-sidebar/medecin-sidebar.component';
import { MedecinTopbar } from '@features/medecin/components/medecin-topbar/medecin-topbar';

@Component({
  selector: 'app-medecin-shell',
  imports: [RouterOutlet, MedecinSidebarComponent, MedecinTopbar],
  templateUrl: './medecin-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-dvh w-full',
  },
})
export class MedecinShellComponent {}
