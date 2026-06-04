import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { RouterLink } from '@angular/router';

import { icons } from '@core/icons/fontawesome.icons';
import { UserRole, UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-portal-profile-page',
  imports: [DatePipe, FaIconComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './portal-profile-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
})
export class PortalProfilePageComponent {
  readonly role = input.required<UserRole>();
  readonly namePrefix = input('');

  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly UserRole = UserRole;

  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly isSavingProfile = signal(false);
  protected readonly isSavingPassword = signal(false);

  protected readonly userInitials = computed(() => {
    const currentUser = this.user();
    if (!currentUser) {
      return 'SC';
    }

    return `${currentUser.prenom.charAt(0).toUpperCase()}${currentUser.nom.charAt(0).toUpperCase()}`;
  });

  protected readonly displayName = computed(() => {
    const currentUser = this.user();
    if (!currentUser) {
      return '';
    }

    return `${this.namePrefix()}${currentUser.prenom} ${currentUser.nom}`;
  });

  protected readonly roleLabel = computed(() => {
    switch (this.role()) {
      case UserRole.Patient:
        return 'Patient';
      case UserRole.Medecin:
        return 'Médecin';
      case UserRole.Admin:
        return 'Administrateur';
    }
  });

  protected readonly introText = computed(() => {
    switch (this.role()) {
      case UserRole.Patient:
        return 'Gérez vos informations personnelles et votre mot de passe.';
      case UserRole.Medecin:
        return 'Consultez et mettez à jour vos informations professionnelles et votre sécurité.';
      case UserRole.Admin:
        return 'Administrez les paramètres de votre compte et votre sécurité.';
    }
  });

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

  protected readonly lastLoginAt = computed(() => {
    const currentUser = this.user();
    if (!currentUser?.updated_at) {
      return null;
    }

    return new Date(currentUser.updated_at);
  });

  protected readonly personalInfoForm = new FormGroup({
    prenom: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    nom: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    telephone: new FormControl('', { nonNullable: true }),
    specialite: new FormControl(''),
    numeroOrdre: new FormControl(''),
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
    { validators: PortalProfilePageComponent.passwordsMatchValidator },
  );

  constructor() {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => {
          this.user.set(me);
          this.patchPersonalInfoForm(me);
        },
      });
  }

  protected submitPersonalInfo(): void {
    this.personalInfoForm.markAllAsTouched();
    if (this.personalInfoForm.invalid) {
      return;
    }

    const { prenom, nom, email, telephone } = this.personalInfoForm.getRawValue();

    this.isSavingProfile.set(true);
    this.authService
      .updateProfile({ prenom, nom, email, telephone })
      .pipe(
        finalize(() => this.isSavingProfile.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (user) => {
          this.user.set(user);
          this.patchPersonalInfoForm(user);
          this.toastService.success('Profil mis à jour avec succès.');
        },
        error: (error: Error) => {
          this.toastService.error(error.message);
        },
      });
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
        error: (error: Error) => {
          this.toastService.error(error.message);
        },
      });
  }

  private patchPersonalInfoForm(user: UtilisateurDto): void {
    this.personalInfoForm.patchValue({
      prenom: user.prenom,
      nom: user.nom,
      email: user.email,
      telephone: user.telephone,
      specialite: user.specialite ?? '',
      numeroOrdre: user.numero_ordre ?? '',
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
