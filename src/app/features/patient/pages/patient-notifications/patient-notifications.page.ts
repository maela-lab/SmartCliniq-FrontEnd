import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-patient-notifications-page',
  template: `
    <div class="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <header class="z-20 flex h-16 shrink-0 items-center border-b border-[#e8eef5] bg-white px-6">
        <h1 class="text-xl font-bold text-[#0d3358] lg:text-2xl">Notifications</h1>
      </header>

      <main class="min-h-0 flex-1 overflow-y-auto bg-[#f7fbff] p-6">
        <section class="mx-auto w-full max-w-3xl space-y-3">
          @for (notification of fakeNotifications; track notification.id) {
            <article class="rounded-2xl border border-[#e1ebf5] bg-white p-4 shadow-sm">
              <p class="text-sm font-semibold text-[#0d3358]">{{ notification.title }}</p>
              <p class="mt-1 text-sm text-[#5b7388]">{{ notification.message }}</p>
            </article>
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
export class PatientNotificationsPage {
  protected readonly fakeNotifications = [
    {
      id: 'notif-1',
      title: 'Rappel de rendez-vous',
      message: 'Vous avez un rendez-vous demain a 09:30.',
    },
    {
      id: 'notif-2',
      title: 'Nouveau message',
      message: 'Votre medecin a ajoute une reponse dans votre dossier.',
    },
  ];
}
