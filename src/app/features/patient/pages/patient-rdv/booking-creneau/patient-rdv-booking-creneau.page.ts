import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { CreneauService } from '@core/services/creneau/creneau.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import { CreneauDto, MedecinDto } from '@core/models/rdv.models';
import { formatRdvDate, formatRdvTime, medecinInitials } from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-patient-rdv-booking-creneau',
  imports: [FaIconComponent, RouterLink],
  templateUrl: './patient-rdv-booking-creneau.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientRdvBookingCreneauPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly creneauService = inject(CreneauService);
  private readonly rdvService = inject(RendezVousService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly formatDate = formatRdvDate;
  protected readonly formatTime = formatRdvTime;
  protected readonly initials = medecinInitials;

  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly medecin = signal<MedecinDto | null>(null);
  protected readonly creneaux = signal<CreneauDto[]>([]);
  protected readonly medecinId = signal('');

  protected readonly groupedCreneaux = computed(() => {
    const list = this.creneaux().filter((c) => c.disponible);
    const groups: Record<string, CreneauDto[]> = {};
    for (const c of list) {
      if (!groups[c.date_creneau]) {
        groups[c.date_creneau] = [];
      }
      groups[c.date_creneau].push(c);
    }
    return Object.entries(groups)
      .map(([date, slots]) => ({ date, slots }))
      .sort((a, b) => a.date.localeCompare(b.date));
  });

  ngOnInit(): void {
    const medecinId = this.route.snapshot.paramMap.get('medecinId');
    if (!medecinId) {
      this.router.navigate(['/portail/patient/rendez-vous/nouveau']);
      return;
    }
    this.medecinId.set(medecinId);

    this.rdvService
      .getMedecinDetail(medecinId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (m) => this.medecin.set(m),
        error: (err: Error) => this.error.set(err.message),
      });

    this.creneauService
      .listByMedecin(medecinId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.creneaux.set(res.creneaux ?? []);
          this.isLoading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isLoading.set(false);
        },
      });
  }

  protected selectCreneau(creneau: CreneauDto): void {
    this.router.navigate([
      '/portail/patient/rendez-vous/nouveau',
      this.medecinId(),
      'creneau',
      creneau.id,
    ]);
  }
}
