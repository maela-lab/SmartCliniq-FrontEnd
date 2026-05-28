import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AuthService } from '@core/services/auth/auth.service';

@Component({
  selector: 'app-admin-home-page',
  template: `
    <div class="flex min-h-dvh items-center justify-center bg-[#e8f4ff] p-8">
      <div class="rounded-3xl border border-[#e8eef5] bg-white p-8 text-center shadow-lg">
        <h1 class="text-2xl font-bold text-[#0d3358]">Portail administrateur</h1>
        @if (user) {
          <p class="mt-2 text-[#5b7388]">Bienvenue, {{ user.prenom }} {{ user.nom }}.</p>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminHomePage {
  private readonly authService = inject(AuthService);

  protected readonly user = this.authService.getCurrentUser();
}
