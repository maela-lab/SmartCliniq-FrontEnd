import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { CreneauService } from '@core/services/creneau/creneau.service';
import { DossierMedicalService } from '@core/services/dossier-medical/dossier-medical.service';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import { CreneauDto, MedecinDto } from '@core/models/rdv.models';
import {
  AutorisationAccesDto,
  DOSSIER_ACCESS_LABELS,
  DossierAccessType,
} from '@core/models/dossier-access.models';
import { formatRdvDate, formatRdvTime, medecinInitials } from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-patient-rdv-booking-confirm',
  imports: [FaIconComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './patient-rdv-booking-confirm.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientRdvBookingConfirmPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly rdvService = inject(RendezVousService);
  private readonly creneauService = inject(CreneauService);
  private readonly dossierMedicalService = inject(DossierMedicalService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly accessLabels = DOSSIER_ACCESS_LABELS;
  protected readonly formatDate = formatRdvDate;
  protected readonly formatTime = formatRdvTime;
  protected readonly initials = medecinInitials;

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly medecin = signal<MedecinDto | null>(null);
  protected readonly creneau = signal<CreneauDto | null>(null);
  protected readonly medecinId = signal('');
  protected readonly creneauId = signal('');
  protected readonly existingAccess = signal<AutorisationAccesDto | null>(null);

  protected readonly motifForm = new FormGroup({
    motif: new FormControl('', [Validators.required, Validators.minLength(10)]),
    dossierAccess: new FormControl<'none' | DossierAccessType>('none', {
      nonNullable: true,
    }),
  });

  ngOnInit(): void {
    const medecinId = this.route.snapshot.paramMap.get('medecinId');
    const creneauId = this.route.snapshot.paramMap.get('creneauId');
    if (!medecinId || !creneauId) {
      this.router.navigate(['/portail/patient/rendez-vous/nouveau']);
      return;
    }
    this.medecinId.set(medecinId);
    this.creneauId.set(creneauId);

    this.rdvService
      .getMedecinDetail(medecinId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (m) => this.medecin.set(m),
        error: (err: Error) => this.error.set(err.message),
      });

    this.dossierMedicalService
      .getMedecinAccessForPatient(medecinId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (authorization) => {
          this.existingAccess.set(authorization);
          if (authorization?.est_actif) {
            this.motifForm.patchValue({ dossierAccess: authorization.type_acces });
          }
        },
      });

    this.creneauService
      .listByMedecin(medecinId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const slot = (res.creneaux ?? []).find((c) => c.id === creneauId) ?? null;
          if (!slot?.disponible) {
            this.error.set('Ce créneau n\'est plus disponible. Veuillez en choisir un autre.');
          }
          this.creneau.set(slot);
          this.isLoading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isLoading.set(false);
        },
      });
  }

  protected submit(): void {
    if (this.motifForm.invalid || this.isSubmitting() || !this.creneau()) return;
    const motif = this.motifForm.value.motif;
    if (!motif) return;

    const dossierAccess = this.motifForm.controls.dossierAccess.value;
    const grantAccess = dossierAccess !== 'none';

    this.isSubmitting.set(true);
    this.error.set(null);

    this.rdvService
      .createRendezVous({
        medecin_id: this.medecinId(),
        creneau_id: this.creneauId(),
        motif,
        grant_dossier_access: grantAccess,
        dossier_access_type: grantAccess ? dossierAccess : null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.router.navigate(['/portail/patient/rendez-vous'], {
            queryParams: { success: 'created' },
          });
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isSubmitting.set(false);
        },
      });
  }
}
