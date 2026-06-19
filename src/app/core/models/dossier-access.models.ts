import { Sexe } from './sexe.models';

export type DossierAccessType = 'lecture' | 'lecture_ecriture';

export interface AutorisationAccesDto {
  id: string;
  patient_id: string;
  medecin_id: string;
  medecin_nom: string;
  medecin_prenom: string;
  medecin_specialite?: string | null;
  dossier_id: string;
  type_acces: DossierAccessType;
  date_autorisation: string;
  date_expiration?: string | null;
  motif: string;
  est_actif: boolean;
  rendez_vous_id?: string | null;
}

export interface AutorisationAccesListResponse {
  authorizations: AutorisationAccesDto[];
}

export interface GrantAccessRequest {
  medecin_id: string;
  type_acces: DossierAccessType;
  motif?: string;
}

export interface UpdateAccessRequest {
  type_acces?: DossierAccessType;
  est_actif?: boolean;
}

export interface MedecinAutorisationAccesDto {
  id: string;
  patient_id: string;
  patient_nom: string;
  patient_prenom: string;
  patient_email?: string | null;
  dossier_id: string;
  type_acces: DossierAccessType;
  date_autorisation: string;
  date_expiration?: string | null;
  motif: string;
  est_actif: boolean;
  rendez_vous_id?: string | null;
}

export interface MedecinAutorisationAccesListResponse {
  authorizations: MedecinAutorisationAccesDto[];
}

export interface PatientDossierAccessDto {
  dossier_id: string;
  patient_id: string;
  type_acces: DossierAccessType;
  can_edit: boolean;
  patient_nom?: string;
  patient_prenom?: string;
  patient_email?: string | null;
  patient_birthday?: string | null;
  patient_sexe?: Sexe | null;
}

export const DOSSIER_ACCESS_LABELS: Record<DossierAccessType, string> = {
  lecture: 'Lecture seule',
  lecture_ecriture: 'Lecture et écriture',
};
