import { Routes } from '@angular/router';

export const patientRdvRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./list/patient-rdv-list.page').then((m) => m.PatientRdvListPage),
    title: 'SmartCliniq+ | Mes rendez-vous',
    data: {
      pageTitle: 'Mes rendez-vous',
      searchPlaceholder: 'Rechercher un rendez-vous, un médecin...',
    },
  },
  {
    path: 'nouveau',
    loadComponent: () =>
      import('./booking-layout/patient-rdv-booking-layout.page').then(
        (m) => m.PatientRdvBookingLayoutPage,
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./booking-medecin/patient-rdv-booking-medecin.page').then(
            (m) => m.PatientRdvBookingMedecinPage,
          ),
        title: 'SmartCliniq+ | Choisir un médecin',
        data: { pageTitle: 'Prendre rendez-vous', bookingStep: 1 },
      },
      {
        path: ':medecinId',
        loadComponent: () =>
          import('./booking-creneau/patient-rdv-booking-creneau.page').then(
            (m) => m.PatientRdvBookingCreneauPage,
          ),
        title: 'SmartCliniq+ | Choisir un créneau',
        data: { pageTitle: 'Prendre rendez-vous', bookingStep: 2 },
      },
      {
        path: ':medecinId/creneau/:creneauId',
        loadComponent: () =>
          import('./booking-confirm/patient-rdv-booking-confirm.page').then(
            (m) => m.PatientRdvBookingConfirmPage,
          ),
        title: 'SmartCliniq+ | Confirmer le rendez-vous',
        data: { pageTitle: 'Prendre rendez-vous', bookingStep: 3 },
      },
    ],
  },
  {
    path: ':rdvId/reporter',
    loadComponent: () =>
      import('./reschedule/patient-rdv-reschedule.page').then((m) => m.PatientRdvReschedulePage),
    title: 'SmartCliniq+ | Reporter un rendez-vous',
    data: {
      pageTitle: 'Reporter un rendez-vous',
      searchPlaceholder: 'Rechercher un rendez-vous...',
    },
  },
];
