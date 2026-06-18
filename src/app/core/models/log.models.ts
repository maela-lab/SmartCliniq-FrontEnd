export type LogActionType = 'read' | 'create' | 'update' | 'delete' | 'auth' | 'other';

export type LogGranularity = 'hour' | 'day' | 'month';

export interface RequestLogDto {
  id: string;
  trace_id: string;
  utilisateur_id?: string | null;
  utilisateur_email?: string | null;
  utilisateur_nom?: string | null;
  utilisateur_prenom?: string | null;
  role?: string | null;
  url: string;
  method: string;
  action_type: LogActionType;
  description: string;
  ip_address: string;
  user_agent?: string | null;
  status_code: number;
  duration_ms: number;
  details: Record<string, unknown>;
  created_at: string;
}

export interface RequestLogListResponse {
  total: number;
  logs: RequestLogDto[];
}

export interface RequestLogStatsPoint {
  period: string;
  count: number;
}

export interface RequestLogStatsResponse {
  granularity: LogGranularity;
  points: RequestLogStatsPoint[];
  total: number;
}

export interface RequestLogQuery {
  skip?: number;
  limit?: number;
  action_type?: LogActionType;
  role?: string;
  search?: string;
  days?: number;
}

export const LOG_ACTION_LABELS: Record<LogActionType, string> = {
  read: 'Lecture',
  create: 'Création',
  update: 'Modification',
  delete: 'Suppression',
  auth: 'Authentification',
  other: 'Autre',
};

export const LOG_GRANULARITY_LABELS: Record<LogGranularity, string> = {
  hour: 'Par heure',
  day: 'Par jour',
  month: 'Par mois',
};

export const LOG_GRANULARITY_DAYS: Record<LogGranularity, number> = {
  hour: 1,
  day: 7,
  month: 90,
};
