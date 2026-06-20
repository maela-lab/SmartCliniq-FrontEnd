import { Sexe } from './sexe.models';

export type RendezVousStatus = 'pending' | 'confirmed' | 'refused' | 'cancelled' | 'completed';

export interface MedecinDto {
  id: string;
  utilisateur_id: string;
  nom: string;
  prenom: string;
  specialite: string;
  numero_ordre: string;
  sexe?: Sexe | null;
  email?: string;
  telephone?: string;
  description?: string;
  created_at?: string | null;
  last_login?: string | null;
}

export interface MedecinListResponse {
  medecins: MedecinDto[];
}

export interface CreneauDto {
  id: string;
  medecin_id: string;
  date_creneau: string;
  heure_debut: string;
  heure_fin: string;
  disponible: boolean;
  est_passe?: boolean;
  message_statut?: string | null;
  rendez_vous_id?: string | null;
  rdv_status?: string | null;
}

export interface CreneauListResponse {
  medecin_id: string;
  creneaux: CreneauDto[];
}

export interface CreateCreneauRequest {
  date_creneau: string;
  heure_debut: string;
  heure_fin: string;
}

export interface UpdateCreneauRequest {
  date_creneau?: string;
  heure_debut?: string;
  heure_fin?: string;
}

export interface CreneauFormData {
  date: string;
  startTime: string;
  endTime: string;
}

export interface RendezVousParticipantDto {
  nom: string;
  prenom: string;
  email: string;
  specialite?: string;
  numero_ordre?: string;
}

export interface RendezVousCreneauDto {
  date_creneau: string;
  heure_debut: string;
  heure_fin: string;
}

export interface RendezVousDto {
  id: string; // mapped from uuid in frontend service for convenience
  uuid: string;
  creneau_id: string;
  patient_id: string;
  medecin_id: string;
  motif: string;
  status: RendezVousStatus;
  created_at: string;
  updated_at?: string | null;
  patient?: RendezVousParticipantDto | null;
  medecin?: RendezVousParticipantDto | null;
  creneau?: RendezVousCreneauDto | null;
}

export interface RendezVousListResponse {
  rendez_vous: RendezVousDto[];
  total: number;
}

export interface CreateRendezVousRequest {
  creneau_id: string;
  medecin_id: string;
  motif: string;
  grant_dossier_access?: boolean;
  dossier_access_type?: 'lecture' | 'lecture_ecriture' | null;
}

export const RDV_STATUS_LABELS: Record<RendezVousStatus, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  refused: 'Refusé',
  cancelled: 'Annulé',
  completed: 'Terminé',
};

export const RDV_STATUS_COLORS: Record<RendezVousStatus, string> = {
  pending: '#f59e0b',
  confirmed: '#10b981',
  refused: '#ef4444',
  cancelled: '#6b7280',
  completed: '#3b82f6',
};
