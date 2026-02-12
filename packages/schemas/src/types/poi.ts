import { UUID, Vector2, Timestamp } from './common';

export const POI_TYPES = ['enemy_spawn', 'trap', 'chest', 'objective', 'wall', 'cover'] as const;
export type POIType = typeof POI_TYPES[number];

export const POI_COLORS: Record<POIType, string> = {
  enemy_spawn: '#EF4444',
  trap: '#6B7280',
  chest: '#EAB308',
  objective: '#3B82F6',
  wall: '#78716C',
  cover: '#A3A3A3',
};

export interface POI {
  id: UUID;
  type: POIType;
  label: string;
  position: Vector2;
  zoneId: UUID | null;
  properties: POIProperties;
  zIndex?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface POIProperties {
  difficulty?: number; // 1-10
  lootTable?: string;
  triggerRadius?: number;
  respawnTime?: number;
  [key: string]: unknown;
}

export interface POICreate {
  type: POIType;
  label: string;
  position: Vector2;
  zoneId?: UUID | null;
  properties?: POIProperties;
}

export interface POIUpdate {
  type?: POIType;
  label?: string;
  position?: Vector2;
  zoneId?: UUID | null;
  properties?: POIProperties;
  zIndex?: number;
}
