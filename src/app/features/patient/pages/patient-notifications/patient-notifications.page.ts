import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-patient-notifications-page',
  templateUrl: './patient-notifications.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
})
export class PatientNotificationsPage {
  protected readonly fakeNotifications = [
    {
      id: 'notif-1',
      title: 'Rappel de rendez-vous',
      message: 'Vous avez un rendez-vous demain à 09:30.',
    },
    {
      id: 'notif-2',
      title: 'Nouveau message',
      message: 'Votre médecin a ajouté une réponse dans votre dossier.',
    },
  ];
}
