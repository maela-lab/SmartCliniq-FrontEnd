import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent],
  templateUrl: './register.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterPage {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly icons = icons;
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly registerForm = new FormGroup(
    {
      nom: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      prenom: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      telephone: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      birthday: new FormControl('', { nonNullable: true }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: RegisterPage.passwordsMatchValidator },
  );

  protected onSubmit(): void {
    this.registerForm.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.registerForm.invalid) {
      return;
    }

    const { nom, prenom, email, telephone, birthday, password } = this.registerForm.getRawValue();
    this.isSubmitting.set(true);

    this.authService
      .register({
        nom,
        prenom,
        email,
        telephone,
        mot_de_passe: password,
        birthday: birthday || null,
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (message) => {
          this.toastService.success(message);
          void this.router.navigateByUrl('/auth/connexion', { replaceUrl: true });
        },
        error: (error: Error) => {
          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }

  private static passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;

    if (typeof password !== 'string' || typeof confirmPassword !== 'string') {
      return null;
    }

    if (!confirmPassword) {
      return null;
    }

    return password === confirmPassword ? null : { passwordMismatch: true };
  }
}
