import { Sexe } from './sexe.models';

export enum UserRole {
  Patient = 'patient',
  Medecin = 'medecin',
  Admin = 'admin',
}

export interface TokenDto {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UtilisateurDto {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  role: UserRole;
  birthday?: string | null;
  sexe?: Sexe | null;
  specialite?: string | null;
  numero_ordre?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface ResponseBaseDto {
  success: boolean;
  message?: string | null;
}

export interface LogoutRequestDto {
  refresh_token: string;
}

export interface LoginRequestDto {
  email: string;
  mot_de_passe: string;
  expected_role?: UserRole;
}

export interface RegisterRequestDto {
  nom: string;
  prenom: string;
  email: string;
  mot_de_passe: string;
  telephone: string;
  birthday: string;
  sexe: Sexe;
}

export interface LoginResponseDto {
  success: boolean;
  message?: string | null;
  token?: TokenDto | null;
  user?: UtilisateurDto | null;
  requires_two_factor?: boolean;
  verify_token?: string | null;
  redirect_to?: string | null;
}

export interface VerifyTwoFactorRequestDto {
  email: string;
  verify_token: string;
  code: string;
  expected_role?: UserRole;
}

export interface ResendTwoFactorRequestDto {
  email: string;
  verify_token: string;
}

export interface VerifyEmailRequestDto {
  token: string;
}

export interface ResendVerificationEmailRequestDto {
  email: string;
}

export interface ForgotPasswordRequestDto {
  email: string;
}

export interface ResetPasswordRequestDto {
  token: string;
  new_password: string;
}

export interface UpdateUtilisateurDto {
  nom?: string;
  prenom?: string;
  email?: string;
  telephone?: string;
}

export interface UpdatePasswordRequestDto {
  old_password: string;
  new_password: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: UtilisateurDto;
}

export class AuthPortalMismatchError extends Error {
  readonly actualRole: UserRole;

  constructor(actualRole: UserRole, message: string) {
    super(message);
    this.name = 'AuthPortalMismatchError';
    this.actualRole = actualRole;
  }
}

export class AuthEmailNotVerifiedError extends Error {
  readonly email: string;

  constructor(email: string, message: string) {
    super(message);
    this.name = 'AuthEmailNotVerifiedError';
    this.email = email;
  }
}
