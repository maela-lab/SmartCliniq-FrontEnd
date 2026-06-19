import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { Sexe, SEXE_OPTIONS } from '@core/models/sexe.models';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

function passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  if (!password || !confirmPassword) {
    return null;
  }
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-public-register-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent],
  templateUrl: './public-register.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicRegisterPage {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly icons = icons;
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly maxBirthday = new Date().toISOString().split('T')[0];
  protected readonly sexeOptions = SEXE_OPTIONS;

  protected readonly registerForm = new FormGroup(
    {
      nom: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(2)],
      }),
      prenom: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(2)],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      telephone: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^(\+33|0)[1-9](\d{2}){4}$/)],
      }),
      birthday: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      sexe: new FormControl<Sexe | ''>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordsMatchValidator },
  );

  protected onSubmit(): void {
    this.registerForm.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.registerForm.invalid) {
      return;
    }

    const { nom, prenom, email, telephone, birthday, sexe, password } =
      this.registerForm.getRawValue();
    if (!sexe) {
      return;
    }
    this.isSubmitting.set(true);

    this.authService
      .register({
        nom,
        prenom,
        email,
        telephone: telephone.replace(/\s/g, ''),
        birthday,
        sexe,
        mot_de_passe: password,
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (message) => {
          this.toastService.success(message);
          void this.router.navigate(['/auth/verification-email'], {
            queryParams: { email: this.registerForm.controls.email.value.trim().toLowerCase() },
            replaceUrl: true,
          });
        },
        error: (error: Error) => {
          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }
}
