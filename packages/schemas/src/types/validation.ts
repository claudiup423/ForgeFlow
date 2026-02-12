export const VALIDATION_CHECK_TYPES = [
  'zone_connectivity',
  'enemy_density',
  'boss_difficulty',
  'route_optimization',
  'spawn_safety',
] as const;
export type ValidationCheckType = typeof VALIDATION_CHECK_TYPES[number];

export type ValidationSeverity = 'error' | 'warning' | 'info';
export type ValidationStatus = 'pass' | 'fail' | 'warning';

export interface ValidationCheck {
  type: ValidationCheckType;
  status: ValidationStatus;
  severity: ValidationSeverity;
  message: string;
  details: string;
  affectedEntityIds: string[];
}

export interface ValidationReport {
  levelId: string;
  versionId: string;
  timestamp: string;
  overallStatus: ValidationStatus;
  checks: ValidationCheck[];
  score: number; // 0-100
}
