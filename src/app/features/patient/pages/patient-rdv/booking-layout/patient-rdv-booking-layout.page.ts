import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { filter, map, startWith } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';

@Component({
  selector: 'app-patient-rdv-booking-layout',
  imports: [FaIconComponent, RouterLink, RouterOutlet],
  templateUrl: './patient-rdv-booking-layout.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block w-full min-h-0',
  },
})
export class PatientRdvBookingLayoutPage {
  private readonly router = inject(Router);

  protected readonly icons = icons;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => this.router.url),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly currentStep = computed(() => {
    const path = this.url();
    if (path.includes('/creneau/')) {
      return 3;
    }
    if (/\/nouveau\/[^/]+$/.test(path)) {
      return 2;
    }
    return 1;
  });

  protected readonly medecinId = computed(() => {
    const match = this.url().match(/\/nouveau\/([^/]+)/);
    return match?.[1] ?? null;
  });

  protected readonly creneauId = computed(() => {
    const match = this.url().match(/\/creneau\/([^/?]+)/);
    return match?.[1] ?? null;
  });

  protected readonly steps = [
    { n: 1, label: 'Médecin', path: '/portail/patient/rendez-vous/nouveau' },
    { n: 2, label: 'Créneau', requiresMedecin: true },
    { n: 3, label: 'Confirmation', requiresCreneau: true },
  ] as const;
}
