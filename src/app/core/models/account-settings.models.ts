export interface AccountSettingsDto {
  two_factor_enabled: boolean;
  notify_email: boolean;
  notify_appointment_reminders: boolean;
  can_manage_two_factor: boolean;
  can_delete_account: boolean;
}

export interface UpdateNotificationPreferencesDto {
  notify_email?: boolean;
  notify_appointment_reminders?: boolean;
}

export interface TwoFactorEnableChallengeDto {
  success: boolean;
  message: string;
  setup_token: string;
}

export interface ConfirmTwoFactorEnableDto {
  setup_token: string;
  code: string;
}

export interface DisableTwoFactorDto {
  password: string;
}

export interface DeleteAccountDto {
  password: string;
  confirmation: string;
}

export const DELETE_ACCOUNT_CONFIRMATION = 'SUPPRIMER';
