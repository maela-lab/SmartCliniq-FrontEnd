import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { DOSSIER_ACCESS_LABELS, DossierAccessType } from '@core/models/dossier-access.models';
import {
  MedecinSortOption,
  PatientMedecinHistoryDto,
  PatientMedecinHistorySummaryDto,
} from '@core/models/patient-medecin-history.models';
import { RendezVousService } from '@core/services/rendez-vous/rendez-vous.service';
import {
  getRdvStatusColor,
  getRdvStatusLabel,
  medecinInitials,
} from '@shared/utils/rdv.utils';

@Component({
  selector: 'app-patient-medecins',
  imports: [DatePipe, FaIconComponent, FormsModule, RouterLink],
  templateUrl: './patient-medecins.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientMedecinsPage {
  private readonly rdvService = inject(RendezVousService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly initials = medecinInitials;
  protected readonly getRdvStatusLabel = getRdvStatusLabel;
  protected readonly getRdvStatusColor = getRdvStatusColor;

  protected readonly isLoading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly medecins = signal<PatientMedecinHistoryDto[]>([]);
  protected readonly summary = signal<PatientMedecinHistorySummaryDto | null>(null);
  protected readonly search = signal('');
  protected readonly sortBy = signal<MedecinSortOption>('recent');
  protected readonly specialiteFilter = signal<string | null>(null);
  protected readonly expandedMedecinId = signal<string | null>(null);

  protected readonly specialites = computed(() => {
    const values = new Set(
      this.medecins().map((item) => item.medecin.specialite).filter(Boolean),
    );
    return [...values].sort((a, b) => a.localeCompare(b, 'fr'));
  });

  protected readonly filteredMedecins = computed(() => {
    const query = this.search().trim().toLowerCase();
    const specialite = this.specialiteFilter();
    let items = this.medecins();

    if (specialite) {
      items = items.filter((item) => item.medecin.specialite === specialite);
    }

    if (query) {
      items = items.filter((item) => {
        const { medecin } = item;
        const haystack = `${medecin.prenom} ${medecin.nom} ${medecin.specialite}`.toLowerCase();
        return haystack.includes(query);
      });
    }

    const sort = this.sortBy();
    return [...items].sort((a, b) => {
      if (sort === 'name') {
        const nameA = `${a.medecin.nom} ${a.medecin.prenom}`.toLowerCase();
        const nameB = `${b.medecin.nom} ${b.medecin.prenom}`.toLowerCase();
        return nameA.localeCompare(nameB, 'fr');
      }
      if (sort === 'rdv') {
        return b.rdv_count - a.rdv_count;
      }
      const dateA = new Date(
        a.last_consultation_at || a.last_rdv_at || 0,
      ).getTime();
      const dateB = new Date(
        b.last_consultation_at || b.last_rdv_at || 0,
      ).getTime();
      return dateB - dateA;
    });
  });

  protected readonly completionRate = (item: PatientMedecinHistoryDto): number => {
    if (item.rdv_count === 0) {
      return 0;
    }
    return Math.round((item.completed_rdv_count / item.rdv_count) * 100);
  };

  constructor() {
    this.loadMedecins();
  }

  protected toggleExpanded(medecinId: string): void {
    this.expandedMedecinId.update((current) => (current === medecinId ? null : medecinId));
  }

  protected isExpanded(medecinId: string): boolean {
    return this.expandedMedecinId() === medecinId;
  }

  protected setSpecialiteFilter(specialite: string | null): void {
    this.specialiteFilter.set(specialite);
  }

  protected accessTypeLabel(type: DossierAccessType | null | undefined): string {
    if (!type) {
      return '';
    }
    return DOSSIER_ACCESS_LABELS[type];
  }

  private loadMedecins(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.rdvService
      .getMesMedecinsHistory()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.medecins.set(response.medecins ?? []);
          this.summary.set(response.summary ?? null);
        },
        error: (err: Error) => this.error.set(err.message),
      });
  }
}
