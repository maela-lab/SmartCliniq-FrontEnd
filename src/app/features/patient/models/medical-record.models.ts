/**
 * Dossier Médical (Medical File) - DTOs
 * API Contracts for medical records management
 */

export interface MedicalRecordDto {
    id: string;
    patient_id: string;
    consultation_id: string;

    chronic_diseases: string[];
    medical_history: string[];

    antecedents: string[];
    allergies: string[];
    traitments: string[];

    blood_type: string | null;
    note: string;

    authorized_medecins: string[];

    created_at: string;
    updated_at?: string | null;
}


// export interface MedicalRecordDto {
//   id: string;
//   patient_id: string;
//   created_at: string;
//   updated_at: string;
//   // Additional fields as per backend
// }

export interface PatientInfoDto {
  date_of_birth: string;
  address: string;
  created_at: string;
  phone?: string;
  gender?: string;
}

export interface AnamnesisDto {
  id: string;
  patient_id: string;
  allergies: string;
  chronic_diseases: string;
  blood_type: string;
  medical_history: string;
  created_at: string;
  updated_at: string;
}

export interface MedicalFileDto {
  id: string;
  title: string;
  file_url: string;
  file_size: number; // en bytes
  mime_type: string;
  created_at: string;
  uploaded_by?: string;
}

export interface PatientVisitDto {
  id: string;
  patient_id: string;
  doctor_id: string;
  doctor_name: string;
  service: string;
  appointment_date: string;
  appointment_time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  created_at: string;
}

export interface ClinicalNoteDto {
  id: string;
  patient_id: string;
  doctor_id: string;
  title: string;
  content: string;
  file_url?: string;
  file_size?: number;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordResponseDto {
  success: boolean;
  message: string;
  data?: MedicalRecordDto;
  errors?: string[];
}

export interface AnamnesisUpdateDto {
  allergies?: string;
  chronic_diseases?: string;
  blood_type?: string;
  medical_history?: string;
}
