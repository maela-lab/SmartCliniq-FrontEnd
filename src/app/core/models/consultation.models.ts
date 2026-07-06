export interface ConsultationDto {
  id: string;
  patient_id: string;
  medecin_id: string;
  medecin_nom?: string | null;
  medecin_prenom?: string | null;
  medecin_specialite?: string | null;
  rendez_vous_id: string;
  rendez_vous_uuid: string;
  date_consultation: string;
  notes: string;
  traitements: string[];
  dossier_id?: string | null;
  motif?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface ConsultationListResponse {
  consultations: ConsultationDto[];
}

export interface CreateConsultationRequest {
  rendez_vous_uuid: string;
  notes?: string;
  traitements?: string[];
}

export interface UpdateConsultationRequest {
  notes?: string;
  traitements?: string[];
}
