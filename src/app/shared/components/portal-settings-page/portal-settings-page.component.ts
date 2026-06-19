import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import {
  AccountSettingsDto,
  DELETE_ACCOUNT_CONFIRMATION,
} from '@core/models/account-settings.models';
import { UserRole } from '@core/models/auth.models';
import { icons } from '@core/icons/fontawesome.icons';
import { AccountSettingsService } from '@core/services/account/account-settings.service';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-portal-settings-page',
  imports: [ReactiveFormsModule, FaIconComponent, RouterLink],
  templateUrl: './portal-settings-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
})
export class PortalSettingsPageComponent {
  readonly role = input.required<UserRole>();

  private readonly accountSettingsService = inject(AccountSettingsService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly UserRole = UserRole;
  protected readonly deleteConfirmationLabel = DELETE_ACCOUNT_CONFIRMATION;

  protected readonly settings = signal<AccountSettingsDto | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly isSavingPassword = signal(false);
  protected readonly isSavingNotifications = signal(false);
  protected readonly isRequestingTwoFactor = signal(false);
  protected readonly isConfirmingTwoFactor = signal(false);
  protected readonly isDisablingTwoFactor = signal(false);
  protected readonly isDeletingAccount = signal(false);
  protected readonly twoFactorSetupToken = signal<string | null>(null);
  protected readonly showDisableTwoFactor = signal(false);
  protected readonly showDeleteAccount = signal(false);

  protected readonly breadcrumbHome = computed(() => {
    switch (this.role()) {
      case UserRole.Patient:
        return { label: 'Tableau de bord', route: '/portail/patient' };
      case UserRole.Medecin:
        return { label: 'Tableau de bord', route: '/portail/medecin' };
      case UserRole.Admin:
        return { label: 'Tableau de bord', route: '/portail/admin' };
    }
  });

  protected readonly introText = computed(() => {
    switch (this.role()) {
      case UserRole.Patient:
        return 'Gérez la sécurité de votre compte, vos notifications et vos préférences.';
      case UserRole.Medecin:
        return 'Configurez vos notifications et la sécurité de votre compte professionnel.';
      case UserRole.Admin:
        return 'Configurez vos notifications et la sécurité de votre compte administrateur.';
    }
  });

  protected readonly passwordForm = new FormGroup(
    {
      currentPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      newPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: PortalSettingsPageComponent.passwordsMatchValidator },
  );

  protected readonly twoFactorCodeForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(8)],
    }),
  });

  protected readonly disableTwoFactorForm = new FormGroup({
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected readonly deleteAccountForm = new FormGroup({
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    confirmation: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected readonly notificationsForm = new FormGroup({
    notifyEmail: new FormControl(true, { nonNullable: true }),
    notifyAppointmentReminders: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    this.loadSettings();
  }

  protected submitPasswordChange(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) {
      return;
    }

    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.isSavingPassword.set(true);
    this.authService
      .modifyPassword(currentPassword, newPassword)
      .pipe(
        finalize(() => this.isSavingPassword.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (message) => {
          this.toastService.success(message);
          this.passwordForm.reset();
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected submitNotifications(): void {
    const { notifyEmail, notifyAppointmentReminders } = this.notificationsForm.getRawValue();
    this.isSavingNotifications.set(true);
    this.accountSettingsService
      .updateNotificationPreferences({
        notify_email: notifyEmail,
        notify_appointment_reminders: notifyAppointmentReminders,
      })
      .pipe(
        finalize(() => this.isSavingNotifications.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (settings) => {
          this.settings.set(settings);
          this.toastService.success('Préférences enregistrées.');
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected requestTwoFactorEnable(): void {
    this.isRequestingTwoFactor.set(true);
    this.accountSettingsService
      .requestTwoFactorEnable()
      .pipe(
        finalize(() => this.isRequestingTwoFactor.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.twoFactorSetupToken.set(response.setup_token);
          this.twoFactorCodeForm.reset();
          this.toastService.info(response.message);
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected confirmTwoFactorEnable(): void {
    this.twoFactorCodeForm.markAllAsTouched();
    const setupToken = this.twoFactorSetupToken();
    if (!setupToken || this.twoFactorCodeForm.invalid) {
      return;
    }

    this.isConfirmingTwoFactor.set(true);
    this.accountSettingsService
      .confirmTwoFactorEnable({
        setup_token: setupToken,
        code: this.twoFactorCodeForm.controls.code.value.trim().toUpperCase(),
      })
      .pipe(
        finalize(() => this.isConfirmingTwoFactor.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (settings) => {
          this.settings.set(settings);
          this.twoFactorSetupToken.set(null);
          this.twoFactorCodeForm.reset();
          this.toastService.success('Double authentification activée.');
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected cancelTwoFactorSetup(): void {
    this.twoFactorSetupToken.set(null);
    this.twoFactorCodeForm.reset();
  }

  protected submitDisableTwoFactor(): void {
    this.disableTwoFactorForm.markAllAsTouched();
    if (this.disableTwoFactorForm.invalid) {
      return;
    }

    this.isDisablingTwoFactor.set(true);
    this.accountSettingsService
      .disableTwoFactor({ password: this.disableTwoFactorForm.controls.password.value })
      .pipe(
        finalize(() => this.isDisablingTwoFactor.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (settings) => {
          this.settings.set(settings);
          this.showDisableTwoFactor.set(false);
          this.disableTwoFactorForm.reset();
          this.toastService.success('Double authentification désactivée.');
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  protected submitDeleteAccount(): void {
    this.deleteAccountForm.markAllAsTouched();
    if (this.deleteAccountForm.invalid) {
      return;
    }

    const { password, confirmation } = this.deleteAccountForm.getRawValue();
    if (confirmation.trim().toUpperCase() !== DELETE_ACCOUNT_CONFIRMATION) {
      this.toastService.error(`Saisissez ${DELETE_ACCOUNT_CONFIRMATION} pour confirmer.`);
      return;
    }

    this.isDeletingAccount.set(true);
    this.accountSettingsService
      .deleteAccount({ password, confirmation })
      .pipe(
        finalize(() => this.isDeletingAccount.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.toastService.success(
            response.message ??
              'Demande de suppression enregistrée. Reconnectez-vous avant 30 jours pour annuler.',
          );
          this.authService.logout();
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  private loadSettings(): void {
    this.isLoading.set(true);
    this.accountSettingsService
      .getSettings()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (settings) => {
          this.settings.set(settings);
          this.notificationsForm.patchValue({
            notifyEmail: settings.notify_email,
            notifyAppointmentReminders: settings.notify_appointment_reminders,
          });
        },
        error: (error: Error) => this.toastService.error(error.message),
      });
  }

  private static passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.get('newPassword')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;

    if (typeof newPassword !== 'string' || typeof confirmPassword !== 'string' || !confirmPassword) {
      return null;
    }

    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }
}
