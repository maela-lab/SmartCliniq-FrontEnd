import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { finalize } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { AuthService } from '@core/services/auth/auth.service';

@Component({
  selector: 'app-verify-email-page',
  imports: [RouterLink, FaIconComponent],
  templateUrl: './verify-email.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerifyEmailPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  protected readonly icons = icons;
  protected readonly isLoading = signal(true);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly verificationToken = signal<string | null>(this.resolveToken());

  ngOnInit(): void {
    const token = this.verificationToken();
    if (!token) {
      this.isLoading.set(false);
      return;
    }

    this.authService
      .verifyEmail(token)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (message) => {
          this.successMessage.set(message);
        },
        error: (error: Error) => {
          this.errorMessage.set(error.message);
        },
      });
  }

  private resolveToken(): string | null {
    const token = this.route.snapshot.queryParamMap.get('token')?.trim();
    return token || null;
  }
}
