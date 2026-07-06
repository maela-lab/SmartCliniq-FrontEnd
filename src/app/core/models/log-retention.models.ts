export type TimeUnit = 'minute' | 'hour' | 'day' | 'week' | 'month';

export interface LogRetentionConfigDto {
  enabled: boolean;
  schedule_interval: number;
  schedule_unit: TimeUnit;
  retention_value: number;
  retention_unit: TimeUnit;
  last_run_at: string | null;
  last_deleted_count: number;
  next_run_at: string | null;
  schedule_summary: string;
  retention_summary: string;
  scheduler_backend: string;
  scheduler_task: string;
  scheduler_queue: string;
  scheduler_poll_seconds: number;
}

export interface UpdateLogRetentionConfigDto {
  enabled: boolean;
  schedule_interval: number;
  schedule_unit: TimeUnit;
  retention_value: number;
  retention_unit: TimeUnit;
}

export interface LogRetentionRunResultDto {
  deleted_count: number;
  cutoff_at: string;
  ran_at: string;
  next_run_at: string | null;
}

export const TIME_UNIT_OPTIONS: Array<{ value: TimeUnit; label: string; labelPlural: string }> = [
  { value: 'minute', label: 'Minute', labelPlural: 'Minutes' },
  { value: 'hour', label: 'Heure', labelPlural: 'Heures' },
  { value: 'day', label: 'Jour', labelPlural: 'Jours' },
  { value: 'week', label: 'Semaine', labelPlural: 'Semaines' },
  { value: 'month', label: 'Mois', labelPlural: 'Mois' },
];

export const SCHEDULE_UNIT_LIMITS: Record<TimeUnit, number> = {
  minute: 59,
  hour: 23,
  day: 30,
  week: 52,
  month: 12,
};

export const RETENTION_UNIT_LIMITS: Record<TimeUnit, number> = {
  minute: 59,
  hour: 720,
  day: 365,
  week: 52,
  month: 24,
};
