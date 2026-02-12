import { UUID, Vector2, Timestamp } from './common';

// ---------------------------------------------------------------------------
// Route Terrain constants
// ---------------------------------------------------------------------------

export const ROUTE_TERRAINS = ['road', 'river', 'lava_flow', 'bridge', 'ice', 'swamp_path'] as const;
export type RouteTerrainType = typeof ROUTE_TERRAINS[number];

export const ROUTE_TERRAIN_COLORS: Record<RouteTerrainType, string> = {
  road:       '#9CA3AF',
  river:      '#3B82F6',
  lava_flow:  '#EF4444',
  bridge:     '#A16207',
  ice:        '#93C5FD',
  swamp_path: '#84CC16',
};

export const ROUTE_TERRAIN_LABELS: Record<RouteTerrainType, string> = {
  road:       'Road',
  river:      'River',
  lava_flow:  'Lava Flow',
  bridge:     'Bridge',
  ice:        'Ice',
  swamp_path: 'Swamp Path',
};

// ---------------------------------------------------------------------------
// Route types
// ---------------------------------------------------------------------------

export interface RoutePoint {
  position: Vector2;
  controlPoint1?: Vector2;
  controlPoint2?: Vector2;
}

/** Default terrain gameplay values per terrain type. */
export const ROUTE_TERRAIN_DEFAULTS: Record<RouteTerrainType, { cost: number; speedMultiplier: number }> = {
  road:       { cost: 1,   speedMultiplier: 1.0 },
  river:      { cost: 3,   speedMultiplier: 0.5 },
  lava_flow:  { cost: 5,   speedMultiplier: 0.3 },
  bridge:     { cost: 1.5, speedMultiplier: 0.9 },
  ice:        { cost: 2,   speedMultiplier: 1.3 },
  swamp_path: { cost: 4,   speedMultiplier: 0.4 },
};

export interface Route {
  id: UUID;
  label: string;
  points: RoutePoint[];
  sourceZoneId: UUID | null;
  targetZoneId: UUID | null;
  sourceRouteId: UUID | null;
  targetRouteId: UUID | null;
  /** Offset from zone.position where this endpoint anchors (tracks with zone) */
  sourceAnchor: Vector2 | null;
  targetAnchor: Vector2 | null;
  color: string;
  animated: boolean;
  width?: number;
  terrainType?: RouteTerrainType;
  /** Pathfinding cost multiplier (higher = slower for AI navigation). */
  terrainCost?: number;
  /** Player movement speed multiplier on this terrain (1.0 = normal). */
  movementSpeedMultiplier?: number;
  zIndex?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface RouteCreate {
  label: string;
  points: RoutePoint[];
  sourceZoneId?: UUID | null;
  targetZoneId?: UUID | null;
  sourceRouteId?: UUID | null;
  targetRouteId?: UUID | null;
  sourceAnchor?: Vector2 | null;
  targetAnchor?: Vector2 | null;
  color?: string;
  animated?: boolean;
  width?: number;
  terrainType?: RouteTerrainType;
  terrainCost?: number;
  movementSpeedMultiplier?: number;
}

export interface RouteUpdate {
  label?: string;
  points?: RoutePoint[];
  sourceZoneId?: UUID | null;
  targetZoneId?: UUID | null;
  sourceRouteId?: UUID | null;
  targetRouteId?: UUID | null;
  sourceAnchor?: Vector2 | null;
  targetAnchor?: Vector2 | null;
  color?: string;
  animated?: boolean;
  width?: number;
  terrainType?: RouteTerrainType | null;
  terrainCost?: number;
  movementSpeedMultiplier?: number;
  zIndex?: number;
}
