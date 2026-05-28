import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';

@Component({
  selector: 'app-patient-profile-page',
  template: `
    <div class="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <header class="z-20 flex h-16 shrink-0 items-center border-b border-[#e8eef5] bg-white px-6">
        <h1 class="text-xl font-bold text-[#0d3358] lg:text-2xl">Mon profil</h1>
      </header>

      <main class="min-h-0 flex-1 overflow-y-auto bg-[#f7fbff] p-6">
        <section class="mx-auto w-full max-w-3xl rounded-3xl border border-[#e1ebf5] bg-white p-6 shadow-sm">
          @if (user(); as currentUser) {
            <div class="mb-6 flex items-center gap-4">
              <span class="grid h-14 w-14 place-items-center rounded-full bg-[#0a4f8c] text-base font-bold text-white">
                {{ userInitials() }}
              </span>
              <div>
                <p class="text-lg font-semibold text-[#0d3358]">{{ currentUser.prenom }} {{ currentUser.nom }}</p>
                <p class="text-sm text-[#5b7388]">{{ currentUser.email }}</p>
              </div>
            </div>

            <dl class="grid gap-4 sm:grid-cols-2">
              <div class="rounded-2xl border border-[#e8eef5] bg-[#f9fcff] p-4">
                <dt class="text-xs font-semibold uppercase tracking-[0.08em] text-[#5b7388]">Telephone</dt>
                <dd class="mt-1 text-sm font-medium text-[#0d3358]">{{ currentUser.telephone }}</dd>
              </div>
              <div class="rounded-2xl border border-[#e8eef5] bg-[#f9fcff] p-4">
                <dt class="text-xs font-semibold uppercase tracking-[0.08em] text-[#5b7388]">Role</dt>
                <dd class="mt-1 text-sm font-medium capitalize text-[#0d3358]">{{ currentUser.role }}</dd>
              </div>
            </dl>
          } @else {
            <p class="text-sm text-[#5b7388]">Chargement du profil...</p>
          }
        </section>
      </main>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex h-full min-h-0 flex-1 flex-col overflow-hidden',
  },
})
export class PatientProfilePage {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly userInitials = computed(() => {
    const currentUser = this.user();
    if (!currentUser) {
      return 'PT';
    }
    return `${currentUser.prenom.charAt(0).toUpperCase()}${currentUser.nom.charAt(0).toUpperCase()}`;
  });

  constructor() {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });
  }
}
