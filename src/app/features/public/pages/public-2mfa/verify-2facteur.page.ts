import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-verify-2facteur-page',
  imports: [ReactiveFormsModule, FaIconComponent, RouterLink],
  templateUrl: './verify-2facteur.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Verify2FacteurPage {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly icons = icons;
  protected readonly isSubmitting = signal(false);
  protected readonly isResending = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly verifyForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(8)],
    }),
  });

  protected onSubmit(): void {
    this.verifyForm.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.verifyForm.invalid) {
      return;
    }

    this.isSubmitting.set(true);
    const { code } = this.verifyForm.getRawValue();

    this.authService
      .verifyTwoFactorLogin(code)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (user) => {
          this.toastService.success('Connexion reussie.');
          this.authService.navigateToRoleHome(user.role);
        },
        error: (error: Error) => {
          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }

  protected onResendCode(): void {
    this.errorMessage.set(null);
    this.isResending.set(true);

    this.authService
      .resendTwoFactorCode()
      .pipe(finalize(() => this.isResending.set(false)))
      .subscribe({
        next: (message) => {
          this.verifyForm.controls.code.reset();
          this.toastService.success(message);
        },
        error: (error: Error) => {
          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }
}