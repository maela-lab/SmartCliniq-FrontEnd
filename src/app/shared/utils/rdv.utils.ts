import {
  RDV_STATUS_COLORS,
  RDV_STATUS_LABELS,
  RendezVousDto,
  RendezVousStatus,
} from '@core/models/rdv.models';

export function formatRdvDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatRdvTime(time: string): string {
  return time.substring(0, 5);
}

export function getRdvStatusLabel(status: RendezVousStatus): string {
  return RDV_STATUS_LABELS[status] ?? status;
}

export function getRdvStatusColor(status: RendezVousStatus): string {
  return RDV_STATUS_COLORS[status] ?? '#6b7280';
}

export function canCancelRdv(rdv: RendezVousDto): boolean {
  return rdv.status === 'pending' || rdv.status === 'confirmed';
}

export function medecinInitials(prenom: string, nom: string): string {
  return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();
}
