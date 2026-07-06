import type { DossierAccessType } from './dossier-access.models';

export interface DossierMedicalDto {
  id: string;
  patient_id: string;
  consultation_id: string;
  antecedents: string[];
  allergies: string[];
  traitements: string[];
  note: string;
  authorized_medecins: string[];
  created_at: string;
  updated_at?: string | null;
  type_acces?: DossierAccessType | null;
  can_edit?: boolean | null;
}

export interface DossierMedicalListResponse {
  dossiers: DossierMedicalDto[];
}

export interface CreateDossierMedicalRequest {
  consultation_id: string;
  antecedents?: string[];
  allergies?: string[];
  traitements?: string[];
  note?: string;
}

export interface UpdateDossierMedicalRequest {
  antecedents?: string[];
  allergies?: string[];
  traitements?: string[];
  note?: string;
}

export interface DemandeAccesDto {
  id: string;
  patient_id: string;
  medecin_id: string;
  medecin_nom: string;
  medecin_prenom: string;
  medecin_specialite?: string | null;
  dossier_id?: string | null;
  type_acces_demande: 'lecture' | 'lecture_ecriture';
  statut: 'en_attente' | 'acceptee' | 'refusee';
  motif: string;
  rendez_vous_id?: string | null;
  created_at: string;
  responded_at?: string | null;
}

export interface DemandeAccesListResponse {
  demandes: DemandeAccesDto[];
}

export interface CreateDemandeAccesRequest {
  patient_id: string;
  type_acces: 'lecture' | 'lecture_ecriture';
  motif?: string;
}

export const DOSSIER_ACCESS_REQUEST_LABELS: Record<
  DemandeAccesDto['type_acces_demande'],
  string
> = {
  lecture: 'Lecture seule',
  lecture_ecriture: 'Lecture et écriture',
};
