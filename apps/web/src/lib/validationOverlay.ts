/**
 * Validation overlay — maps validation checks to visual entity highlights.
 * Pure functions, no store dependency.
 */

import type { ValidationCheck, ValidationSeverity } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface EntityHighlight {
  entityId: string;
  severity: ValidationSeverity;
  message: string;
  checkType: string;
}

export const SEVERITY_COLORS: Record<ValidationSeverity, string> = {
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',
};

export const SEVERITY_PRIORITY: Record<ValidationSeverity, number> = {
  error: 3,
  warning: 2,
  info: 1,
};

// ---------------------------------------------------------------------------
// Build highlight map
// ---------------------------------------------------------------------------

/**
 * Map validation checks to per-entity highlights.
 * Each entity gets the highest-severity highlight affecting it.
 */
export function buildHighlightMap(
  checks: ValidationCheck[],
): Map<string, EntityHighlight> {
  const map = new Map<string, EntityHighlight>();

  for (const check of checks) {
    if (check.status === 'pass') continue;

    for (const entityId of check.affectedEntityIds) {
      const existing = map.get(entityId);
      const priority = SEVERITY_PRIORITY[check.severity];
      const existingPriority = existing ? SEVERITY_PRIORITY[existing.severity] : 0;

      if (priority > existingPriority) {
        map.set(entityId, {
          entityId,
          severity: check.severity,
          message: check.message,
          checkType: check.type,
        });
      }
    }
  }

  return map;
}

/**
 * Get the outline color for an entity based on validation state.
 * Returns null if entity has no validation issues.
 */
export function getHighlightColor(
  entityId: string,
  highlights: Map<string, EntityHighlight>,
): string | null {
  const h = highlights.get(entityId);
  if (!h) return null;
  return SEVERITY_COLORS[h.severity];
}

/**
 * Get the tooltip text for an entity based on validation state.
 */
export function getHighlightTooltip(
  entityId: string,
  highlights: Map<string, EntityHighlight>,
): string | null {
  const h = highlights.get(entityId);
  if (!h) return null;
  return h.message;
}

/**
 * Count highlights by severity.
 */
export function countBySeverity(
  highlights: Map<string, EntityHighlight>,
): Record<ValidationSeverity, number> {
  const counts: Record<ValidationSeverity, number> = { error: 0, warning: 0, info: 0 };
  for (const h of highlights.values()) {
    counts[h.severity]++;
  }
  return counts;
}
