import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

type LoginPortal = 'patient' | 'medecin' | 'admin';

@Component({
  selector: 'app-forgot-password-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent],
  templateUrl: './forgot-password.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPasswordPage {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  protected readonly icons = icons;
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  private readonly portal = signal<LoginPortal>(this.resolvePortal());

  protected readonly loginRoute = computed(() => {
    switch (this.portal()) {
      case 'admin':
        return '/auth/portail/administration';
      case 'medecin':
        return '/auth/portail/medecin';
      default:
        return '/auth/connexion';
    }
  });

  protected readonly forgotForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });

  protected onSubmit(): void {
    this.forgotForm.markAllAsTouched();
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.forgotForm.invalid) {
      return;
    }

    const { email } = this.forgotForm.getRawValue();
    this.isSubmitting.set(true);

    this.authService
      .forgotPassword(email)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (message) => {
          this.successMessage.set(message);
          this.toastService.success(message);
        },
        error: (error: Error) => {
          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }

  private resolvePortal(): LoginPortal {
    const from = this.route.snapshot.queryParamMap.get('from');
    if (from === 'admin' || from === 'medecin' || from === 'patient') {
      return from;
    }
    return 'patient';
  }
}
