export type ServiceStatus = 'connected' | 'disconnected' | 'degraded';
export type OverallStatus = 'healthy' | 'degraded' | 'down';

export interface ServiceStatusDto {
  key: string;
  label: string;
  status: ServiceStatus;
  message: string;
  latency_ms: number | null;
  metadata: Record<string, string | number | null>;
}

export interface PlatformStatsDto {
  total_patients: number;
  total_medecins: number;
  total_admins: number;
  inactive_accounts: number;
  pending_deletions: number;
}

export interface AdminDashboardDto {
  success: boolean;
  overall_status: OverallStatus;
  checked_at: string;
  app_name: string;
  app_version: string;
  services: ServiceStatusDto[];
  stats: PlatformStatsDto;
}
