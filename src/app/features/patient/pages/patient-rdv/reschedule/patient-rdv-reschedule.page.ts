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
import { CreneauDto, RendezVousDto } from '@core/models/rdv.models';
import { canCancelRdv, formatRdvDate, formatRdvTime } from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-patient-rdv-reschedule',
  imports: [FaIconComponent, RouterLink],
  templateUrl: './patient-rdv-reschedule.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientRdvReschedulePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly rdvService = inject(RendezVousService);
  private readonly creneauService = inject(CreneauService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly formatDate = formatRdvDate;
  protected readonly formatTime = formatRdvTime;

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly rdv = signal<RendezVousDto | null>(null);
  protected readonly creneaux = signal<CreneauDto[]>([]);
  protected readonly selectedCreneauId = signal<string | null>(null);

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
    const rdvId = this.route.snapshot.paramMap.get('rdvId');
    if (!rdvId) {
      this.router.navigate(['/portail/patient/rendez-vous']);
      return;
    }

    this.rdvService
      .getRendezVous(rdvId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (!canCancelRdv(data)) {
            this.error.set('Ce rendez-vous ne peut plus être reporté.');
            this.isLoading.set(false);
            return;
          }
          this.rdv.set(data);
          this.loadCreneaux(data.medecin_id);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isLoading.set(false);
        },
      });
  }

  protected selectCreneau(creneauId: string): void {
    this.selectedCreneauId.set(creneauId);
  }

  protected confirmReschedule(): void {
    const rdv = this.rdv();
    const creneauId = this.selectedCreneauId();
    if (!rdv || !creneauId || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.error.set(null);

    this.rdvService
      .rescheduleRendezVous(rdv.id, creneauId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.router.navigate(['/portail/patient/rendez-vous'], {
            queryParams: { success: 'rescheduled' },
          });
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isSubmitting.set(false);
        },
      });
  }

  private loadCreneaux(medecinId: string): void {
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
}
