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
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import { MedecinDto } from '@core/models/rdv.models';
import { medecinInitials } from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-patient-rdv-booking-medecin',
  imports: [FaIconComponent],
  templateUrl: './patient-rdv-booking-medecin.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientRdvBookingMedecinPage implements OnInit {
  private readonly rdvService = inject(RendezVousService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly initials = medecinInitials;

  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly medecins = signal<MedecinDto[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly selectedSpecialty = signal('Tous');

  protected readonly specialties = computed(() => {
    const list = this.medecins().map((m) => m.specialite);
    return ['Tous', ...new Set(list)];
  });

  protected readonly filteredMedecins = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const specialty = this.selectedSpecialty();
    return this.medecins().filter((m) => {
      const matchesSearch =
        !query ||
        m.nom.toLowerCase().includes(query) ||
        m.prenom.toLowerCase().includes(query) ||
        m.specialite.toLowerCase().includes(query);
      const matchesSpecialty = specialty === 'Tous' || m.specialite === specialty;
      return matchesSearch && matchesSpecialty;
    });
  });

  ngOnInit(): void {
    this.rdvService
      .getMedecins()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.medecins.set(res.medecins ?? []);
          this.isLoading.set(false);
        },
        error: (err: Error) => {
          this.error.set(err.message);
          this.isLoading.set(false);
        },
      });
  }

  protected onSearchChange(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected setSpecialty(specialty: string): void {
    this.selectedSpecialty.set(specialty);
  }

  protected selectMedecin(medecin: MedecinDto): void {
    this.router.navigate(['/portail/patient/rendez-vous/nouveau', medecin.id]);
  }
}
