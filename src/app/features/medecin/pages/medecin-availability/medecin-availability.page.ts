import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { AvailabilityService } from '../../services/availability.service';
import { TimeSlot, AvailabilityFormData } from '../../models/availability.models';

@Component({
  selector: 'app-medecin-availability-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, FaIconComponent],
  templateUrl: './medecin-availability.page.html',
  styleUrl: './medecin-availability.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinAvailabilityPage {
  private readonly availabilityService = inject(AvailabilityService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  protected readonly icons = icons;

  // Signals for form state
  protected readonly isFormOpen = signal(false);
  protected readonly isEditMode = signal(false);
  protected readonly editingSlotId = signal<string | null>(null);
  protected readonly selectedDate = signal<string>(this.getTodayDateString());
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  // Form
  protected readonly form = this.fb.group({
    date: [this.getTodayDateString(), Validators.required],
    startTime: ['09:00', Validators.required],
    endTime: ['10:00', Validators.required],
  });

  // Get slots
  protected readonly slots = computed(() => this.availabilityService.slots());
  protected readonly slotsByDate = computed(() => this.availabilityService.slotsByDate());

  // Computed properties
  protected readonly uniqueDates = computed(() => {
    const slots = this.slots();
    const dates = [...new Set(slots.map((s) => s.date))];
    return dates.sort();
  });

  protected readonly slotsForSelectedDate = computed(() => {
    const slots = this.slotsByDate()[this.selectedDate()];
    return slots ? slots.sort((a, b) => a.startTime.localeCompare(b.startTime)) : [];
  });

  protected readonly hasSlots = computed(() => this.slots().length > 0);

  constructor() {
    // Load initial slots
    this.availabilityService
      .loadTimeSlots()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  protected toggleFormOpen(): void {
    this.isFormOpen.update((v) => !v);
    this.isEditMode.set(false);
    this.editingSlotId.set(null);
    this.form.reset({
      date: this.getTodayDateString(),
      startTime: '09:00',
      endTime: '10:00',
    });
    this.clearMessages();
  }

  protected editSlot(slot: TimeSlot): void {
    this.isEditMode.set(true);
    this.editingSlotId.set(slot.id);
    this.isFormOpen.set(true);
    this.form.patchValue({
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
    });
    this.clearMessages();
  }

  protected submitForm(): void {
    if (this.form.invalid) {
      this.errorMessage.set('Veuillez remplir tous les champs correctement.');
      return;
    }

    const formData: AvailabilityFormData = {
      date: this.form.get('date')!.value!,
      startTime: this.form.get('startTime')!.value!,
      endTime: this.form.get('endTime')!.value!,
    };

    // Validate start time < end time
    if (formData.startTime >= formData.endTime) {
      this.errorMessage.set('L\'heure de fin doit être après l\'heure de début.');
      return;
    }

    if (this.isEditMode()) {
      const slotId = this.editingSlotId();
      if (slotId) {
        this.availabilityService
          .updateTimeSlot(slotId, formData)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => {
              this.successMessage.set('Créneau mis à jour avec succès!');
              this.closeForm();
            },
            error: (err) => {
              this.errorMessage.set(err.message || 'Erreur lors de la mise à jour.');
            },
          });
      }
    } else {
      this.availabilityService
        .createTimeSlot(formData)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.successMessage.set('Créneau créé avec succès!');
            this.closeForm();
          },
          error: (err) => {
            this.errorMessage.set(err.message || 'Erreur lors de la création.');
          },
        });
    }
  }

  protected deleteSlot(id: string): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce créneau?')) {
      this.availabilityService
        .deleteTimeSlot(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.successMessage.set('Créneau supprimé avec succès!');
          },
          error: (err) => {
            this.errorMessage.set(err.message || 'Erreur lors de la suppression.');
          },
        });
    }
  }

  protected selectDate(date: string): void {
    this.selectedDate.set(date);
  }

  protected closeForm(): void {
    this.isFormOpen.set(false);
    this.isEditMode.set(false);
    this.editingSlotId.set(null);
    this.form.reset({
      date: this.getTodayDateString(),
      startTime: '09:00',
      endTime: '10:00',
    });
  }

  protected clearMessages(): void {
    setTimeout(() => {
      this.errorMessage.set(null);
      this.successMessage.set(null);
    }, 4000);
  }

  private getTodayDateString(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  protected formatDate(dateString: string): string {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  protected formatDateTime(date: string, time: string): string {
    return `${time}`;
  }
}
