import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { UserRole } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-medecin-login-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent],
  templateUrl: './medecin-login.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedecinLoginPage {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly icons = icons;
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
    rememberMe: new FormControl(false, { nonNullable: true }),
  });

  protected onSubmit(): void {
    this.loginForm.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.loginForm.invalid) {
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.isSubmitting.set(true);

    this.authService
      .login(email, password, UserRole.Medecin)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (result) => {
          if (result.status === 'two-factor-required') {
            this.toastService.info('Un code de vérification vient d\'être envoyé à votre adresse e-mail.');
            void this.router.navigateByUrl(result.redirectTo, { replaceUrl: true });
            return;
          }

          this.toastService.success('Authentification réussie.');
          this.authService.navigateToRoleHome(result.user.role);
        },
        error: (error: Error) => {
          if (this.authService.redirectPortalMismatch(error)) {
            return;
          }

          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }
}
