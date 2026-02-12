import { Vector2, Dimensions, UUID } from './common';
import { ZoneType } from './zone';
import { POIType } from './poi';

export const SUGGESTION_ACTION_TYPES = [
  'add_zone',
  'move_poi',
  'remove_enemy',
  'add_cover',
  'adjust_route',
  'add_poi',
] as const;
export type SuggestionActionType = typeof SUGGESTION_ACTION_TYPES[number];

export type SuggestionPriority = 'high' | 'medium' | 'low';

export interface SuggestionAction {
  id: UUID;
  type: SuggestionActionType;
  priority: SuggestionPriority;
  description: string;
  reasoning: string;
  payload: SuggestionPayload;
}

export type SuggestionPayload =
  | AddZonePayload
  | MovePOIPayload
  | RemoveEnemyPayload
  | AddCoverPayload
  | AdjustRoutePayload
  | AddPOIPayload;

export interface AddZonePayload {
  actionType: 'add_zone';
  zoneType: ZoneType;
  position: Vector2;
  dimensions: Dimensions;
  label: string;
}

export interface MovePOIPayload {
  actionType: 'move_poi';
  poiId: UUID;
  fromPosition: Vector2;
  toPosition: Vector2;
}

export interface RemoveEnemyPayload {
  actionType: 'remove_enemy';
  poiId: UUID;
  reason: string;
}

export interface AddCoverPayload {
  actionType: 'add_cover';
  position: Vector2;
  coverType: string;
  nearZoneId: UUID;
}

export interface AdjustRoutePayload {
  actionType: 'adjust_route';
  routeId: UUID;
  newPoints: { position: Vector2; controlPoint1?: Vector2; controlPoint2?: Vector2 }[];
}

export interface AddPOIPayload {
  actionType: 'add_poi';
  poiType: POIType;
  position: Vector2;
  zoneId?: UUID;
  label: string;
  properties?: Record<string, unknown>;
}

export interface SuggestionPlan {
  levelId: UUID;
  versionId: UUID;
  timestamp: string;
  actions: SuggestionAction[];
  summary: string;
}
