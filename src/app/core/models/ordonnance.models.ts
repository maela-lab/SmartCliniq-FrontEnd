export interface OrdonnanceDto {
  id: string;
  patient_id: string;
  medecin_id: string;
  consultation_id: string;
  medicament: string;
  dosage: string;
  duree: string;
  instructions: string;
  created_at: string;
  updated_at?: string | null;
}

export interface OrdonnanceListResponse {
  ordonnances: OrdonnanceDto[];
}

export interface CreateOrdonnanceRequest {
  patient_id: string;
  consultation_id: string;
  medicament: string;
  dosage: string;
  duree: string;
  instructions?: string;
}

export interface UpdateOrdonnanceRequest {
  medicament?: string;
  dosage?: string;
  duree?: string;
  instructions?: string;
}
