export interface DossierHistoriqueEntryDto {
  id: string;
  patient_id: string;
  dossier_id?: string | null;
  entity_type: 'dossier' | 'consultation';
  entity_id: string;
  action: 'create' | 'update';
  field_name?: string | null;
  description: string;
  actor_role: string;
  actor_nom: string;
  actor_prenom: string;
  medecin_id?: string | null;
  consultation_uuid?: string | null;
  created_at: string;
}

export interface DossierHistoriqueListResponse {
  entries: DossierHistoriqueEntryDto[];
}
