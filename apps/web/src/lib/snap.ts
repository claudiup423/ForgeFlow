/**
 * Snap system — professional precision editing.
 * Pure functions, no store dependency.
 */

import type { Vector2 } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SnapMode = 'grid' | 'edge' | 'center' | 'none';

export interface SnapConfig {
  mode: SnapMode;
  gridSize: number;
  tolerance: number; // distance threshold for entity snaps
}

export const DEFAULT_SNAP_CONFIG: SnapConfig = {
  mode: 'grid',
  gridSize: 32,
  tolerance: 10,
};

export interface SnapTarget {
  point: Vector2;
  type: 'grid' | 'edge' | 'center' | 'poi' | 'route-endpoint';
  sourceId?: string;
}

export interface SnapResult {
  /** Final snapped position. */
  position: Vector2;
  /** The snap target that was used (null if no snap). */
  target: SnapTarget | null;
  /** Guide lines to render (from dragged entity to snap target). */
  guides: SnapGuide[];
}

export interface SnapGuide {
  from: Vector2;
  to: Vector2;
  axis: 'x' | 'y' | 'free';
}

// ---------------------------------------------------------------------------
// Snap entity — bounding box for zones
// ---------------------------------------------------------------------------

export interface SnapEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

// ---------------------------------------------------------------------------
// Grid snap
// ---------------------------------------------------------------------------

export function snapToGrid(point: Vector2, gridSize: number): Vector2 {
  return {
    x: Math.round(point.x / gridSize) * gridSize,
    y: Math.round(point.y / gridSize) * gridSize,
  };
}

// ---------------------------------------------------------------------------
// Edge snap — snap to nearest entity edge
// ---------------------------------------------------------------------------

export function findNearestEdgeSnap(
  point: Vector2,
  entities: SnapEntity[],
  tolerance: number,
  excludeId?: string,
): SnapTarget | null {
  let best: SnapTarget | null = null;
  let bestDist = tolerance;

  for (const entity of entities) {
    if (entity.id === excludeId) continue;

    const left = entity.x;
    const right = entity.x + entity.width;
    const top = entity.y;
    const bottom = entity.y + entity.height;

    // Check alignment to each edge (axis-aligned snap lines)
    const candidates: { snapX: number; snapY: number; dist: number }[] = [
      { snapX: left,   snapY: point.y, dist: Math.abs(point.x - left) },
      { snapX: right,  snapY: point.y, dist: Math.abs(point.x - right) },
      { snapX: point.x, snapY: top,    dist: Math.abs(point.y - top) },
      { snapX: point.x, snapY: bottom, dist: Math.abs(point.y - bottom) },
    ];

    for (const c of candidates) {
      if (c.dist < bestDist) {
        bestDist = c.dist;
        best = {
          point: { x: c.snapX, y: c.snapY },
          type: 'edge',
          sourceId: entity.id,
        };
      }
    }
  }

  return best;
}

// ---------------------------------------------------------------------------
// Center snap — snap to nearest entity center
// ---------------------------------------------------------------------------

export function findNearestCenterSnap(
  point: Vector2,
  entities: SnapEntity[],
  tolerance: number,
  excludeId?: string,
): SnapTarget | null {
  let best: SnapTarget | null = null;
  let bestDist = tolerance;

  for (const entity of entities) {
    if (entity.id === excludeId) continue;

    const cx = entity.x + entity.width / 2;
    const cy = entity.y + entity.height / 2;

    // Check X alignment
    const dx = Math.abs(point.x - cx);
    if (dx < bestDist) {
      bestDist = dx;
      best = {
        point: { x: cx, y: point.y },
        type: 'center',
        sourceId: entity.id,
      };
    }

    // Check Y alignment
    const dy = Math.abs(point.y - cy);
    if (dy < bestDist) {
      bestDist = dy;
      best = {
        point: { x: point.x, y: cy },
        type: 'center',
        sourceId: entity.id,
      };
    }
  }

  return best;
}

// ---------------------------------------------------------------------------
// POI snap — snap to nearest POI position
// ---------------------------------------------------------------------------

export function findNearestPOISnap(
  point: Vector2,
  poiPositions: { id: string; position: Vector2 }[],
  tolerance: number,
  excludeId?: string,
): SnapTarget | null {
  let best: SnapTarget | null = null;
  let bestDist = tolerance;

  for (const poi of poiPositions) {
    if (poi.id === excludeId) continue;

    const dx = point.x - poi.position.x;
    const dy = point.y - poi.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < bestDist) {
      bestDist = dist;
      best = {
        point: { ...poi.position },
        type: 'poi',
        sourceId: poi.id,
      };
    }
  }

  return best;
}

// ---------------------------------------------------------------------------
// Composite snap — tries entity snaps first, falls back to grid
// ---------------------------------------------------------------------------

export function computeSnap(
  point: Vector2,
  config: SnapConfig,
  entities: SnapEntity[],
  poiPositions: { id: string; position: Vector2 }[],
  excludeId?: string,
): SnapResult {
  const guides: SnapGuide[] = [];

  if (config.mode === 'none') {
    return { position: { ...point }, target: null, guides };
  }

  // Priority 1: Entity edge/center snaps
  if (config.mode !== 'grid') {
    const centerSnap = findNearestCenterSnap(point, entities, config.tolerance, excludeId);
    if (centerSnap) {
      if (centerSnap.point.x !== point.x) {
        guides.push({ from: point, to: centerSnap.point, axis: 'x' });
      }
      if (centerSnap.point.y !== point.y) {
        guides.push({ from: point, to: centerSnap.point, axis: 'y' });
      }
      return { position: centerSnap.point, target: centerSnap, guides };
    }

    const edgeSnap = findNearestEdgeSnap(point, entities, config.tolerance, excludeId);
    if (edgeSnap) {
      if (edgeSnap.point.x !== point.x) {
        guides.push({ from: point, to: edgeSnap.point, axis: 'x' });
      }
      if (edgeSnap.point.y !== point.y) {
        guides.push({ from: point, to: edgeSnap.point, axis: 'y' });
      }
      return { position: edgeSnap.point, target: edgeSnap, guides };
    }

    const poiSnap = findNearestPOISnap(point, poiPositions, config.tolerance, excludeId);
    if (poiSnap) {
      guides.push({ from: point, to: poiSnap.point, axis: 'free' });
      return { position: poiSnap.point, target: poiSnap, guides };
    }
  }

  // Fallback: Grid snap
  if (config.mode === 'grid' || config.mode === 'edge' || config.mode === 'center') {
    const gridPoint = snapToGrid(point, config.gridSize);
    return {
      position: gridPoint,
      target: { point: gridPoint, type: 'grid' },
      guides,
    };
  }

  return { position: { ...point }, target: null, guides };
}
