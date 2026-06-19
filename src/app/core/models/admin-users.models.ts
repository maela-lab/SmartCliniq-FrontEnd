import { UserRole } from './auth.models';
import { Sexe } from './sexe.models';

export interface UtilisateurAdminDto {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  role: UserRole;
  is_active: boolean;
  birthday?: string | null;
  sexe?: Sexe | null;
  specialite?: string | null;
  numero_ordre?: string | null;
  last_login?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface UtilisateurListResponse {
  success: boolean;
  total: number;
  users: UtilisateurAdminDto[];
}

export interface CreateMedecinRequestDto {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  mot_de_passe: string;
  specialite: string;
  sexe: Sexe;
}

export interface CreateAdminRequestDto {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  mot_de_passe: string;
}

export interface AdminUpdateUtilisateurRequestDto {
  nom?: string;
  prenom?: string;
  email?: string;
  telephone?: string;
  specialite?: string;
  numero_ordre?: string;
  birthday?: string;
  sexe?: Sexe;
}

export type AdminUserRoleFilter = 'all' | UserRole;

export const ADMIN_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.Patient]: 'Patient',
  [UserRole.Medecin]: 'Médecin',
  [UserRole.Admin]: 'Administrateur',
};
