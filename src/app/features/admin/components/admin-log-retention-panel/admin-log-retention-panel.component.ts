import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import {
  LogRetentionConfigDto,
  RETENTION_UNIT_LIMITS,
  SCHEDULE_UNIT_LIMITS,
  TIME_UNIT_OPTIONS,
  TimeUnit,
} from '@core/models/log-retention.models';
import { AdminLogRetentionService } from '@features/admin/services/admin-log-retention.service';
import { ToastService } from '@shared/components/toast/toast.service';

type FormFeedback = { type: 'success' | 'error'; message: string };

@Component({
  selector: 'app-admin-log-retention-panel',
  imports: [ReactiveFormsModule, FaIconComponent, DatePipe],
  templateUrl: './admin-log-retention-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLogRetentionPanelComponent {
  private readonly retentionService = inject(AdminLogRetentionService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  protected readonly icons = icons;
  protected readonly timeUnitOptions = TIME_UNIT_OPTIONS;

  protected readonly isLoading = signal(true);
  protected readonly isSaving = signal(false);
  protected readonly isRunning = signal(false);
  protected readonly config = signal<LogRetentionConfigDto | null>(null);
  protected readonly formFeedback = signal<FormFeedback | null>(null);
  protected readonly formPreview = signal('');

  protected readonly retentionForm = new FormGroup({
    enabled: new FormControl(false, { nonNullable: true }),
    scheduleInterval: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    scheduleUnit: new FormControl<TimeUnit>('week', { nonNullable: true }),
    retentionValue: new FormControl(90, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    retentionUnit: new FormControl<TimeUnit>('day', { nonNullable: true }),
  });

  protected readonly statusBadge = computed(() => {
    const current = this.config();
    if (!current?.enabled) {
      return { label: 'Planification inactive', tone: 'muted' as const };
    }
    return { label: 'Planification active', tone: 'active' as const };
  });

  constructor() {
    this.retentionForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.updatePreview());

    this.retentionForm.controls.scheduleUnit.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((unit) => this.applyIntervalValidators('scheduleInterval', SCHEDULE_UNIT_LIMITS[unit]));

    this.retentionForm.controls.retentionUnit.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((unit) => this.applyIntervalValidators('retentionValue', RETENTION_UNIT_LIMITS[unit]));

    this.loadConfig();
  }

  protected submit(): void {
    this.formFeedback.set(null);
    this.applyIntervalValidators(
      'scheduleInterval',
      SCHEDULE_UNIT_LIMITS[this.retentionForm.controls.scheduleUnit.value],
    );
    this.applyIntervalValidators(
      'retentionValue',
      RETENTION_UNIT_LIMITS[this.retentionForm.controls.retentionUnit.value],
    );
    this.retentionForm.markAllAsTouched();
    this.retentionForm.updateValueAndValidity();

    if (this.retentionForm.invalid) {
      const message = 'Veuillez saisir des valeurs valides pour la planification et la rétention.';
      this.formFeedback.set({ type: 'error', message });
      this.toastService.error(message);
      return;
    }

    const values = this.retentionForm.getRawValue();
    this.isSaving.set(true);

    this.retentionService
      .updateConfig({
        enabled: values.enabled,
        schedule_interval: Number(values.scheduleInterval),
        schedule_unit: values.scheduleUnit,
        retention_value: Number(values.retentionValue),
        retention_unit: values.retentionUnit,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.config.set(updated);
          this.retentionForm.patchValue({
            enabled: updated.enabled,
            scheduleInterval: updated.schedule_interval,
            scheduleUnit: updated.schedule_unit,
            retentionValue: updated.retention_value,
            retentionUnit: updated.retention_unit,
          });
          this.applyValidatorsForCurrentUnits();
          this.updatePreview();

          const message = 'Configuration de purge enregistrée avec succès.';
          this.formFeedback.set({ type: 'success', message });
          this.toastService.success(message);
        },
        error: (error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : 'Impossible d\'enregistrer la configuration de purge.';
          this.formFeedback.set({ type: 'error', message });
          this.toastService.error(message);
        },
      });
  }

  protected runNow(): void {
    this.formFeedback.set(null);
    this.isRunning.set(true);

    this.retentionService
      .runNow()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isRunning.set(false)),
      )
      .subscribe({
        next: (result) => {
          const message = `${result.deleted_count} journal${result.deleted_count > 1 ? 'aux' : ''} supprimé${result.deleted_count > 1 ? 's' : ''}.`;
          this.formFeedback.set({ type: 'success', message });
          this.toastService.success(message);
          this.loadConfig();
        },
        error: (error: unknown) => {
          const message =
            error instanceof Error ? error.message : 'Impossible de lancer la purge.';
          this.formFeedback.set({ type: 'error', message });
          this.toastService.error(message);
        },
      });
  }

  private loadConfig(): void {
    this.isLoading.set(true);
    this.retentionService
      .getConfig()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (current) => {
          this.config.set(current);
          this.retentionForm.patchValue({
            enabled: current.enabled,
            scheduleInterval: current.schedule_interval,
            scheduleUnit: current.schedule_unit,
            retentionValue: current.retention_value,
            retentionUnit: current.retention_unit,
          });
          this.applyValidatorsForCurrentUnits();
          this.updatePreview();
        },
        error: (error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : 'Impossible de charger la configuration de purge.';
          this.formFeedback.set({ type: 'error', message });
          this.toastService.error(message);
        },
      });
  }

  private applyValidatorsForCurrentUnits(): void {
    this.applyIntervalValidators(
      'scheduleInterval',
      SCHEDULE_UNIT_LIMITS[this.retentionForm.controls.scheduleUnit.value],
    );
    this.applyIntervalValidators(
      'retentionValue',
      RETENTION_UNIT_LIMITS[this.retentionForm.controls.retentionUnit.value],
    );
  }

  private applyIntervalValidators(
    controlName: 'scheduleInterval' | 'retentionValue',
    max: number,
  ): void {
    const control = this.retentionForm.controls[controlName];
    const numericValue = Number(control.value);

    if (!Number.isFinite(numericValue) || numericValue < 1) {
      control.setErrors({ min: true });
      return;
    }

    if (numericValue > max) {
      control.setValue(max, { emitEvent: false });
    }

    control.setValidators([Validators.required, Validators.min(1), Validators.max(max)]);
    control.updateValueAndValidity({ emitEvent: false });
  }

  private updatePreview(): void {
    const values = this.retentionForm.getRawValue();
    const scheduleLabel = this.formatInterval(values.scheduleInterval, values.scheduleUnit);
    const retentionLabel = this.formatInterval(values.retentionValue, values.retentionUnit, true);
    this.formPreview.set(
      `Purge ${scheduleLabel} — conserve uniquement les journaux des ${retentionLabel} derniers.`,
    );
    this.changeDetectorRef.markForCheck();
  }

  private formatInterval(value: number, unit: TimeUnit, accusative = false): string {
    const option = TIME_UNIT_OPTIONS.find((item) => item.value === unit);
    if (!option) {
      return `${value}`;
    }

    const label = value === 1 ? option.label.toLowerCase() : option.labelPlural.toLowerCase();
    if (accusative && unit === 'month') {
      return value === 1 ? '1 mois' : `${value} mois`;
    }
    return value === 1 ? `1 ${label}` : `${value} ${label}`;
  }
}
