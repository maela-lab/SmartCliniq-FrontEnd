import { DossierAccessType } from './dossier-access.models';
import { MedecinDto, RendezVousStatus } from './rdv.models';

export interface ConsultationSummaryDto {
  id: string;
  rendez_vous_uuid: string;
  date_consultation: string;
  motif?: string | null;
  notes: string;
  dossier_id?: string | null;
}

export interface RdvSummaryDto {
  uuid: string;
  date: string;
  motif: string;
  status: RendezVousStatus;
}

export interface PatientMedecinHistoryDto {
  medecin: MedecinDto;
  rdv_count: number;
  completed_rdv_count: number;
  upcoming_rdv_count: number;
  cancelled_rdv_count: number;
  last_rdv_at?: string | null;
  first_rdv_at?: string | null;
  consultation_count: number;
  last_consultation_at?: string | null;
  has_dossier_access: boolean;
  dossier_access_type?: DossierAccessType | null;
  consultations: ConsultationSummaryDto[];
  recent_rdvs: RdvSummaryDto[];
}

export interface PatientMedecinHistorySummaryDto {
  total_medecins: number;
  total_rdv: number;
  total_completed_rdv: number;
  total_upcoming_rdv: number;
  total_consultations: number;
  medecins_with_dossier_access: number;
}

export interface PatientMedecinHistoryListResponse {
  summary: PatientMedecinHistorySummaryDto;
  medecins: PatientMedecinHistoryDto[];
}

export type MedecinSortOption = 'recent' | 'rdv' | 'name';
