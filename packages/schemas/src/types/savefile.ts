/**
 * ProjectSaveFile schema — defines the structure of .forgeflow.json files.
 *
 * This is the canonical schema for serialized editor state.
 * All save/load, autosave, and migration code must conform to this type.
 */

import type { UUID, Timestamp } from './common';
import type { Zone } from './zone';
import type { POI } from './poi';
import type { Route } from './route';
import type { BiomeConfig } from './biome';

// ---------------------------------------------------------------------------
// Schema version — bump this when the save format changes
// ---------------------------------------------------------------------------

/** Current save file schema version. */
export const SAVE_SCHEMA_VERSION = 2;

// ---------------------------------------------------------------------------
// Editor settings embedded in save file
// ---------------------------------------------------------------------------

export interface SavedUnitConfig {
  unitsPerMeter: number;
  system: 'metric' | 'imperial';
}

export interface SavedSnapConfig {
  mode: 'grid' | 'edge' | 'center' | 'none';
  tolerance: number;
}

export interface SavedEditorSettings {
  gridSize: number;
  snapToGrid: boolean;
  showGrid: boolean;
  showLabels: boolean;
  showRoutes: boolean;
  unitConfig: SavedUnitConfig;
  snapConfig: SavedSnapConfig;
  zoom: number;
  panOffset: { x: number; y: number };
}

// ---------------------------------------------------------------------------
// Editor state — the entity data
// ---------------------------------------------------------------------------

export interface SavedEditorState {
  zones: Record<string, Zone>;
  routes: Record<string, Route>;
  pois: Record<string, POI>;
  biomes: Record<string, BiomeConfig>;
}

// ---------------------------------------------------------------------------
// ProjectSaveFile — the top-level save file type
// ---------------------------------------------------------------------------

export interface ProjectSaveFile {
  /** Schema version integer. Used for migration. */
  schema_version: number;
  /** Application version string (optional, informational). */
  app_version?: string;
  /** ISO 8601 timestamp of when this file was saved. */
  saved_at: Timestamp;
  /** Unique project identifier. */
  project_id: UUID;
  /** Unique level identifier within the project. */
  level_id: UUID;
  /** Human-readable level name. */
  level_name: string;
  /** Editor settings (grid, snap, units, viewport). */
  editor_settings: SavedEditorSettings;
  /** All level entities. */
  editor_state: SavedEditorState;
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

/** Required top-level keys for a valid save file. */
export const SAVE_FILE_REQUIRED_KEYS: (keyof ProjectSaveFile)[] = [
  'schema_version',
  'saved_at',
  'project_id',
  'level_id',
  'level_name',
  'editor_settings',
  'editor_state',
];

/**
 * Validates that a parsed JSON object has the shape of a ProjectSaveFile.
 * Returns an array of error strings (empty = valid).
 */
export function validateSaveFile(data: unknown): string[] {
  const errors: string[] = [];

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return ['Save file must be a JSON object'];
  }

  const obj = data as Record<string, unknown>;

  // Required keys
  for (const key of SAVE_FILE_REQUIRED_KEYS) {
    if (!(key in obj)) {
      errors.push(`Missing required field: "${key}"`);
    }
  }

  // Type checks
  if ('schema_version' in obj && typeof obj.schema_version !== 'number') {
    errors.push(`"schema_version" must be a number, got ${typeof obj.schema_version}`);
  }

  if ('saved_at' in obj && typeof obj.saved_at !== 'string') {
    errors.push(`"saved_at" must be a string (ISO 8601), got ${typeof obj.saved_at}`);
  }

  if ('project_id' in obj && typeof obj.project_id !== 'string') {
    errors.push(`"project_id" must be a string (UUID), got ${typeof obj.project_id}`);
  }

  if ('level_id' in obj && typeof obj.level_id !== 'string') {
    errors.push(`"level_id" must be a string (UUID), got ${typeof obj.level_id}`);
  }

  if ('level_name' in obj && typeof obj.level_name !== 'string') {
    errors.push(`"level_name" must be a string, got ${typeof obj.level_name}`);
  }

  // editor_settings shape
  if ('editor_settings' in obj) {
    if (typeof obj.editor_settings !== 'object' || obj.editor_settings === null) {
      errors.push(`"editor_settings" must be an object`);
    } else {
      const settings = obj.editor_settings as Record<string, unknown>;
      if (typeof settings.gridSize !== 'number') errors.push(`"editor_settings.gridSize" must be a number`);
      if (typeof settings.snapToGrid !== 'boolean') errors.push(`"editor_settings.snapToGrid" must be a boolean`);
      if (typeof settings.showGrid !== 'boolean') errors.push(`"editor_settings.showGrid" must be a boolean`);

      if (typeof settings.unitConfig !== 'object' || settings.unitConfig === null) {
        errors.push(`"editor_settings.unitConfig" must be an object`);
      }
      if (typeof settings.snapConfig !== 'object' || settings.snapConfig === null) {
        errors.push(`"editor_settings.snapConfig" must be an object`);
      }
    }
  }

  // editor_state shape
  if ('editor_state' in obj) {
    if (typeof obj.editor_state !== 'object' || obj.editor_state === null) {
      errors.push(`"editor_state" must be an object`);
    } else {
      const state = obj.editor_state as Record<string, unknown>;
      for (const key of ['zones', 'routes', 'pois', 'biomes']) {
        if (typeof state[key] !== 'object' || state[key] === null) {
          errors.push(`"editor_state.${key}" must be an object`);
        }
      }
    }
  }

  return errors;
}
