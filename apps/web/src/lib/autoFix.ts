/**
 * AI Auto-Fix Engine — rule-based quick fixes for validation issues.
 * Pure functions, no store dependency.
 */

import type { Zone, POI, Route, ValidationCheck } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FixActionType =
  | 'connect_zones'
  | 'remove_duplicate_poi'
  | 'adjust_spawn_distance'
  | 'remove_invalid_ref';

export interface FixAction {
  type: FixActionType;
  label: string;
  description: string;
  /** Entity IDs affected by this fix. */
  affectedIds: string[];
  /** Opaque payload for execution. */
  payload: Record<string, unknown>;
}

export interface FixPlan {
  fixes: FixAction[];
  summary: string;
}

// ---------------------------------------------------------------------------
// Generate fix plan from validation checks
// ---------------------------------------------------------------------------

export function generateFixPlan(
  checks: ValidationCheck[],
  zones: Record<string, Zone>,
  pois: Record<string, POI>,
  routes: Record<string, Route>,
): FixPlan {
  const fixes: FixAction[] = [];

  for (const check of checks) {
    if (check.status === 'pass') continue;

    switch (check.type) {
      case 'zone_connectivity':
        fixes.push(...generateConnectivityFixes(check, zones, routes));
        break;
      case 'enemy_density':
        fixes.push(...generateDensityFixes(check, pois));
        break;
      case 'spawn_safety':
        fixes.push(...generateSpawnFixes(check, zones, pois));
        break;
      case 'route_optimization':
        fixes.push(...generateRouteFixes(check, routes));
        break;
    }
  }

  return {
    fixes,
    summary: fixes.length === 0
      ? 'No auto-fixes available'
      : `${fixes.length} fix${fixes.length !== 1 ? 'es' : ''} available`,
  };
}

// ---------------------------------------------------------------------------
// Connectivity fixes
// ---------------------------------------------------------------------------

function generateConnectivityFixes(
  check: ValidationCheck,
  zones: Record<string, Zone>,
  routes: Record<string, Route>,
): FixAction[] {
  const fixes: FixAction[] = [];
  const connectedIds = new Set<string>();

  // Build connected set from existing routes
  for (const route of Object.values(routes)) {
    if (route.sourceZoneId) connectedIds.add(route.sourceZoneId);
    if (route.targetZoneId) connectedIds.add(route.targetZoneId);
  }

  for (const entityId of check.affectedEntityIds) {
    const zone = zones[entityId];
    if (!zone) continue;

    // Find nearest connected zone to suggest connection
    let nearestId: string | null = null;
    let nearestDist = Infinity;

    for (const other of Object.values(zones)) {
      if (other.id === entityId) continue;
      if (!connectedIds.has(other.id) && connectedIds.size > 0) continue;

      const dx = zone.position.x - other.position.x;
      const dy = zone.position.y - other.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestId = other.id;
      }
    }

    if (nearestId) {
      fixes.push({
        type: 'connect_zones',
        label: `Connect "${zone.label}" to nearest zone`,
        description: `Create a route from "${zone.label}" to "${zones[nearestId]?.label}"`,
        affectedIds: [entityId, nearestId],
        payload: { sourceZoneId: entityId, targetZoneId: nearestId },
      });
    }
  }

  return fixes;
}

// ---------------------------------------------------------------------------
// Density fixes — remove duplicates
// ---------------------------------------------------------------------------

function generateDensityFixes(
  check: ValidationCheck,
  pois: Record<string, POI>,
): FixAction[] {
  const fixes: FixAction[] = [];
  const seen = new Map<string, POI[]>();

  // Group affected POIs by zone
  for (const entityId of check.affectedEntityIds) {
    const poi = pois[entityId];
    if (!poi) continue;
    const key = poi.zoneId ?? 'unassigned';
    if (!seen.has(key)) seen.set(key, []);
    seen.get(key)!.push(poi);
  }

  // If a zone has duplicates at similar positions, suggest removal
  for (const [, group] of seen) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (a.type !== b.type) continue;

        const dx = a.position.x - b.position.x;
        const dy = a.position.y - b.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 20) {
          fixes.push({
            type: 'remove_duplicate_poi',
            label: `Remove duplicate "${b.label}"`,
            description: `"${b.label}" is very close to "${a.label}" (${Math.round(dist)}px)`,
            affectedIds: [b.id],
            payload: { poiId: b.id },
          });
        }
      }
    }
  }

  return fixes;
}

// ---------------------------------------------------------------------------
// Spawn safety fixes
// ---------------------------------------------------------------------------

function generateSpawnFixes(
  check: ValidationCheck,
  zones: Record<string, Zone>,
  pois: Record<string, POI>,
): FixAction[] {
  const fixes: FixAction[] = [];

  // Find spawn zones
  const spawnZones = Object.values(zones).filter((z) => z.type === 'spawn');
  if (spawnZones.length === 0) return fixes;

  for (const entityId of check.affectedEntityIds) {
    const poi = pois[entityId];
    if (!poi || poi.type !== 'enemy_spawn') continue;

    // Check if enemy is too close to a spawn zone
    for (const spawn of spawnZones) {
      const sx = spawn.position.x + spawn.dimensions.width / 2;
      const sy = spawn.position.y + spawn.dimensions.height / 2;
      const dx = poi.position.x - sx;
      const dy = poi.position.y - sy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 200) {
        // Suggest moving the enemy away
        const angle = Math.atan2(dy, dx);
        const newX = sx + Math.cos(angle) * 250;
        const newY = sy + Math.sin(angle) * 250;

        fixes.push({
          type: 'adjust_spawn_distance',
          label: `Move "${poi.label}" away from spawn`,
          description: `Move enemy ${Math.round(250 - dist)}px further from spawn "${spawn.label}"`,
          affectedIds: [entityId],
          payload: {
            poiId: entityId,
            newPosition: { x: Math.round(newX), y: Math.round(newY) },
          },
        });
        break;
      }
    }
  }

  return fixes;
}

// ---------------------------------------------------------------------------
// Route fixes — remove invalid references
// ---------------------------------------------------------------------------

function generateRouteFixes(
  check: ValidationCheck,
  routes: Record<string, Route>,
): FixAction[] {
  const fixes: FixAction[] = [];

  for (const entityId of check.affectedEntityIds) {
    const route = routes[entityId];
    if (!route) continue;

    fixes.push({
      type: 'remove_invalid_ref',
      label: `Fix route "${route.label}"`,
      description: 'Clear invalid source/target references',
      affectedIds: [entityId],
      payload: { routeId: entityId },
    });
  }

  return fixes;
}

// ---------------------------------------------------------------------------
// Execute a single fix
// ---------------------------------------------------------------------------

export interface FixExecutor {
  addRoute: (data: { label: string; points: { position: { x: number; y: number } }[]; sourceZoneId: string; targetZoneId: string; color: string }) => void;
  removePOI: (id: string) => void;
  updatePOI: (id: string, data: { position: { x: number; y: number } }) => void;
  updateRoute: (id: string, data: Record<string, unknown>) => void;
  pushSnapshot: () => void;
}

export function executeFix(fix: FixAction, executor: FixExecutor): boolean {
  executor.pushSnapshot();

  switch (fix.type) {
    case 'connect_zones': {
      const { sourceZoneId, targetZoneId } = fix.payload as { sourceZoneId: string; targetZoneId: string };
      executor.addRoute({
        label: 'Auto-fix Route',
        points: [
          { position: { x: 0, y: 0 } },
          { position: { x: 0, y: 0 } },
        ],
        sourceZoneId,
        targetZoneId,
        color: '#06B6D4',
      });
      return true;
    }
    case 'remove_duplicate_poi': {
      const { poiId } = fix.payload as { poiId: string };
      executor.removePOI(poiId);
      return true;
    }
    case 'adjust_spawn_distance': {
      const { poiId, newPosition } = fix.payload as { poiId: string; newPosition: { x: number; y: number } };
      executor.updatePOI(poiId, { position: newPosition });
      return true;
    }
    case 'remove_invalid_ref': {
      const { routeId } = fix.payload as { routeId: string };
      executor.updateRoute(routeId, { sourceZoneId: null, targetZoneId: null });
      return true;
    }
    default:
      return false;
  }
}
