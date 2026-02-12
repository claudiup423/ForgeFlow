import { UUID, Vector2, Dimensions, Color, Timestamp } from './common';

export const ZONE_TYPES = ['spawn', 'combat', 'boss', 'puzzle', 'loot', 'safe', 'water', 'volcano', 'canyon', 'glacier', 'swamp'] as const;
export type ZoneType = typeof ZONE_TYPES[number];

export const ZONE_SHAPES = ['rectangle', 'circle', 'polygon'] as const;
export type ZoneShape = typeof ZONE_SHAPES[number];

export const ZONE_COLORS: Record<ZoneType, Color> = {
  spawn: '#3B82F6',
  combat: '#EF4444',
  boss: '#8B5CF6',
  puzzle: '#22C55E',
  loot: '#EAB308',
  safe: '#06B6D4',
  water: '#0EA5E9',
  volcano: '#F97316',
  canyon: '#92400E',
  glacier: '#7DD3FC',
  swamp: '#65A30D',
};

export interface Zone {
  id: UUID;
  type: ZoneType;
  shape: ZoneShape;
  label: string;
  position: Vector2;
  dimensions: Dimensions;
  rotation: number;
  radius?: number;
  vertices?: Vector2[];
  biomeId: UUID | null;
  metadata: Record<string, unknown>;
  zIndex?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ZoneCreate {
  type: ZoneType;
  shape?: ZoneShape;
  label: string;
  position: Vector2;
  dimensions: Dimensions;
  rotation?: number;
  radius?: number;
  vertices?: Vector2[];
  metadata?: Record<string, unknown>;
}

export interface ZoneUpdate {
  type?: ZoneType;
  shape?: ZoneShape;
  label?: string;
  position?: Vector2;
  dimensions?: Dimensions;
  rotation?: number;
  radius?: number;
  vertices?: Vector2[];
  biomeId?: UUID | null;
  metadata?: Record<string, unknown>;
  zIndex?: number;
}
