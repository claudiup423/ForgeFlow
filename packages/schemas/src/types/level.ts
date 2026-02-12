import { UUID, Timestamp } from './common';
import { Zone } from './zone';
import { POI } from './poi';
import { Route } from './route';
import { BiomeConfig } from './biome';

export interface Level {
  id: UUID;
  name: string;
  description: string;
  projectId: UUID;
  currentVersionId: UUID | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface LevelVersion {
  id: UUID;
  levelId: UUID;
  version: number;
  zones: Zone[];
  pois: POI[];
  routes: Route[];
  biomes: BiomeConfig[];
  gridSize: { columns: number; rows: number };
  createdAt: Timestamp;
}

export interface LevelCreate {
  name: string;
  description?: string;
  projectId: UUID;
}

export interface LevelUpdate {
  name?: string;
  description?: string;
}

export interface LevelSpec {
  level: Level;
  version: LevelVersion;
}
