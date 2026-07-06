export interface PrescriptionLineDto {
  medicament: string;
  dosage: string;
  duree: string;
  instructions: string;
}

export interface OrdonnanceDto {
  id: string;
  patient_id: string;
  medecin_id: string;
  consultation_id: string;
  prescriptions: PrescriptionLineDto[];
  created_at: string;
  updated_at?: string | null;
}

export interface OrdonnanceListResponse {
  ordonnances: OrdonnanceDto[];
}

export interface AddPrescriptionLineRequest {
  medicament: string;
  dosage: string;
  duree: string;
  instructions?: string;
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
  prescriptions?: PrescriptionLineDto[];
}
