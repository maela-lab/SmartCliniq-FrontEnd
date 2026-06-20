import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { Subscription, finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { CreneauService } from '@core/services/creneau/creneau.service';
import { CreneauDto } from '@core/models/rdv.models';
import {
  localTodayDateString,
  suggestedNextSlotForDate,
  toCreateCreneauPayload,
  validateCreneauForm,
} from '@shared/utils/creneau.utils';

@Component({
  selector: 'app-medecin-availability-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, FaIconComponent],
  templateUrl: './medecin-availability.page.html',
  styleUrl: './medecin-availability.page.css',
  host: {
    class: 'block h-full min-h-0',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinAvailabilityPage implements OnInit {
  private readonly creneauService = inject(CreneauService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  private loadSubscription: Subscription | null = null;
  private submitSubscription: Subscription | null = null;

  protected readonly icons = icons;
  protected readonly todayDate = localTodayDateString();

  protected readonly creneaux = signal<CreneauDto[]>([]);
  protected readonly isFormOpen = signal(false);
  protected readonly isEditMode = signal(false);
  protected readonly editingSlotId = signal<string | null>(null);
  protected readonly selectedDate = signal<string>(this.todayDate);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);

  protected readonly form = this.fb.group({
    date: [this.todayDate, Validators.required],
    startTime: ['09:00', Validators.required],
    endTime: ['10:00', Validators.required],
  });

  protected readonly slotsByDate = computed(() => {
    const grouped: Record<string, CreneauDto[]> = {};
    for (const slot of this.creneaux()) {
      if (!grouped[slot.date_creneau]) {
        grouped[slot.date_creneau] = [];
      }
      grouped[slot.date_creneau].push(slot);
    }
    return grouped;
  });

  protected readonly uniqueDates = computed(() =>
    [...new Set(this.creneaux().map((slot) => slot.date_creneau))].sort(),
  );

  protected readonly slotsForSelectedDate = computed(() => {
    const slots = this.slotsByDate()[this.selectedDate()] ?? [];
    return [...slots].sort((a, b) => a.heure_debut.localeCompare(b.heure_debut));
  });

  protected readonly hasSlots = computed(() => this.creneaux().length > 0);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.loadSubscription?.unsubscribe();
      this.submitSubscription?.unsubscribe();
    });
  }

  ngOnInit(): void {
    this.loadCreneaux();
    this.watchDateChanges();
  }

  protected openCreateForm(): void {
    this.isEditMode.set(false);
    this.editingSlotId.set(null);
    this.isFormOpen.set(true);
    this.resetCreateForm();
    this.resetMessages();
  }

  protected toggleFormOpen(): void {
    if (this.isFormOpen()) {
      this.closeForm();
      return;
    }
    this.openCreateForm();
  }

  protected editSlot(slot: CreneauDto): void {
    if (!this.canEditSlot(slot)) {
      return;
    }

    this.isEditMode.set(true);
    this.editingSlotId.set(slot.id);
    this.isFormOpen.set(true);
    this.form.patchValue({
      date: slot.date_creneau,
      startTime: slot.heure_debut,
      endTime: slot.heure_fin,
    });
    this.resetMessages();
  }

  protected submitForm(): void {
    if (this.form.invalid) {
      this.errorMessage.set('Veuillez remplir tous les champs correctement.');
      return;
    }

    const formData = {
      date: this.form.get('date')!.value!,
      startTime: this.form.get('startTime')!.value!,
      endTime: this.form.get('endTime')!.value!,
    };

    const validationError = validateCreneauForm(
      formData,
      this.creneaux(),
      this.isEditMode() ? this.editingSlotId() ?? undefined : undefined,
    );
    if (validationError) {
      this.errorMessage.set(validationError);
      return;
    }

    const payload = toCreateCreneauPayload(formData);

    this.submitSubscription?.unsubscribe();
    this.isSubmitting.set(true);
    this.resetMessages();

    const request$ = this.isEditMode()
      ? this.creneauService.update(this.editingSlotId()!, payload)
      : this.creneauService.create(payload);

    this.submitSubscription = request$
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (slot) => {
          this.creneaux.update((current) => {
            const withoutCurrent = current.filter((item) => item.id !== slot.id);
            return [...withoutCurrent, slot].sort((a, b) => {
              const dateCompare = a.date_creneau.localeCompare(b.date_creneau);
              if (dateCompare !== 0) {
                return dateCompare;
              }
              return a.heure_debut.localeCompare(b.heure_debut);
            });
          });

          this.successMessage.set(
            this.isEditMode() ? 'Créneau mis à jour avec succès.' : 'Créneau créé avec succès.',
          );
          this.selectedDate.set(slot.date_creneau);
          this.closeForm();
          this.scheduleMessageClear();
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message || 'Une erreur est survenue.');
        },
      });
  }

  protected deleteSlot(slot: CreneauDto): void {
    if (!this.canDeleteSlot(slot)) {
      return;
    }

    if (!confirm('Êtes-vous sûr de vouloir supprimer ce créneau ?')) {
      return;
    }

    this.resetMessages();
    this.creneauService.delete(slot.id).subscribe({
      next: () => {
        this.creneaux.update((current) => current.filter((item) => item.id !== slot.id));
        this.successMessage.set('Créneau supprimé avec succès.');
        this.syncSelectedDate(this.creneaux());
        this.scheduleMessageClear();
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'Erreur lors de la suppression.');
      },
    });
  }

  protected selectDate(date: string): void {
    this.selectedDate.set(date);
  }

  protected closeForm(): void {
    this.isFormOpen.set(false);
    this.isEditMode.set(false);
    this.editingSlotId.set(null);
  }

  protected slotStatusLabel(slot: CreneauDto): string {
    if (slot.message_statut) {
      return slot.message_statut;
    }
    return slot.disponible ? 'Disponible' : 'Réservé';
  }

  protected slotStatusClass(slot: CreneauDto): string {
    if (slot.rdv_status === 'completed') {
      return 'text-blue-600';
    }
    if (slot.est_passe && slot.rendez_vous_id) {
      return 'text-amber-600';
    }
    if (slot.est_passe) {
      return 'text-slate-500';
    }
    return slot.disponible ? 'text-emerald-600' : 'text-amber-600';
  }

  protected canEditSlot(slot: CreneauDto): boolean {
    return slot.disponible && !slot.est_passe;
  }

  protected canDeleteSlot(slot: CreneauDto): boolean {
    return !slot.rendez_vous_id;
  }

  protected formatDate(dateString: string): string {
    const date = new Date(`${dateString}T00:00:00`);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  protected formatShortDate(dateString: string): string {
    const date = new Date(`${dateString}T00:00:00`);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }

  private watchDateChanges(): void {
    this.form
      .get('date')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((date) => {
        if (!date || this.isEditMode() || !this.isFormOpen()) {
          return;
        }

        const defaults = suggestedNextSlotForDate(date, this.creneaux());
        this.form.patchValue(
          { startTime: defaults.startTime, endTime: defaults.endTime },
          { emitEvent: false },
        );
      });
  }

  private resetCreateForm(): void {
    const date = this.selectedDate() || this.todayDate;
    const defaults = suggestedNextSlotForDate(date, this.creneaux());
    this.form.reset(defaults);
  }

  private loadCreneaux(showLoading = true): void {
    if (showLoading) {
      this.isLoading.set(true);
    }

    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.creneauService
      .listMine()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => {
          const slots = response.creneaux ?? [];
          this.creneaux.set(slots);
          this.syncSelectedDate(slots);
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message || 'Erreur lors du chargement des créneaux.');
        },
      });
  }

  private syncSelectedDate(slots: CreneauDto[]): void {
    if (slots.length === 0) {
      this.selectedDate.set(this.todayDate);
      return;
    }

    const dates = [...new Set(slots.map((slot) => slot.date_creneau))].sort();
    const current = this.selectedDate();
    if (!dates.includes(current)) {
      const upcoming = dates.find((date) => date >= this.todayDate) ?? dates[dates.length - 1];
      this.selectedDate.set(upcoming);
    }
  }

  private resetMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  private scheduleMessageClear(): void {
    setTimeout(() => this.resetMessages(), 4000);
  }
}
