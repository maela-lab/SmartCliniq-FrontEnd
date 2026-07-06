import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-verification-email-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent],
  templateUrl: './verification-email.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerificationEmailPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  protected readonly icons = icons;
  protected readonly isResending = signal(false);
  protected readonly infoMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly resendForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });

  ngOnInit(): void {
    const email = this.route.snapshot.queryParamMap.get('email')?.trim().toLowerCase();
    if (email) {
      this.resendForm.controls.email.setValue(email);
      this.infoMessage.set(
        'Un e-mail de confirmation vous a été envoyé. Cliquez sur le lien pour activer votre compte.',
      );
    }
  }

  protected onResend(): void {
    this.resendForm.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.resendForm.invalid) {
      return;
    }

    const { email } = this.resendForm.getRawValue();
    this.isResending.set(true);

    this.authService
      .resendVerificationEmail(email)
      .pipe(finalize(() => this.isResending.set(false)))
      .subscribe({
        next: (message) => {
          this.infoMessage.set(message);
          this.toastService.success('E-mail de confirmation renvoyé.');
        },
        error: (error: Error) => {
          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }
}
