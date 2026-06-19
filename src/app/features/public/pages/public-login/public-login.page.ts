import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { UserRole } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-public-login-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent],
  templateUrl: './public-login.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicLoginPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly icons = icons;
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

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

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('verified') === '1') {
      this.successMessage.set(
        'Votre adresse e-mail est confirmée. Vous pouvez maintenant vous connecter.',
      );
    }
  }

  protected onSubmit(): void {
    this.loginForm.markAllAsTouched();
    this.errorMessage.set(null);

    if (this.loginForm.invalid) {
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.isSubmitting.set(true);

    this.authService
      .login(email, password, UserRole.Patient)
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

          if (this.authService.redirectEmailNotVerified(error)) {
            return;
          }

          this.errorMessage.set(error.message);
          this.toastService.error(error.message);
        },
      });
  }
}
