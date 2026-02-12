/**
 * Serialization / deserialization for save files and autosave.
 *
 * Converts between the live Zustand store state and the
 * ProjectSaveFile format defined in @forgeflow/schemas.
 */

import type {
  ProjectSaveFile,
  SavedEditorSettings,
  SavedEditorState,
} from '@forgeflow/schemas';
import { SAVE_SCHEMA_VERSION, validateSaveFile } from '@forgeflow/schemas';
import { migrateSaveFile } from './migrations/savefile';

// ---------------------------------------------------------------------------
// Types for store state subset (avoids importing the full store type)
// ---------------------------------------------------------------------------

interface SerializableStoreState {
  zones: Record<string, unknown>;
  routes: Record<string, unknown>;
  pois: Record<string, unknown>;
  biomes: Record<string, unknown>;
  gridSize: number;
  snapToGrid: boolean;
  showGrid: boolean;
  showLabels: boolean;
  showRoutes: boolean;
  unitConfig: { unitsPerMeter: number; system: 'metric' | 'imperial' };
  snapMode: string;
  snapTolerance: number;
  zoom: number;
  panOffset: { x: number; y: number };
}

// ---------------------------------------------------------------------------
// Store → Save file
// ---------------------------------------------------------------------------

/**
 * Serialize the current editor state into a ProjectSaveFile.
 *
 * Key ordering is deterministic (sorted) for stable round-trips.
 */
export function serializeState(
  state: SerializableStoreState,
  metadata: {
    project_id: string;
    level_id: string;
    level_name: string;
    app_version?: string;
  },
): ProjectSaveFile {
  const editorSettings: SavedEditorSettings = {
    gridSize: state.gridSize,
    snapToGrid: state.snapToGrid,
    showGrid: state.showGrid,
    showLabels: state.showLabels,
    showRoutes: state.showRoutes,
    unitConfig: { ...state.unitConfig },
    snapConfig: {
      mode: state.snapMode as 'grid' | 'edge' | 'center' | 'none',
      tolerance: state.snapTolerance,
    },
    zoom: state.zoom,
    panOffset: { ...state.panOffset },
  };

  const editorState: SavedEditorState = {
    zones: sortedCopy(state.zones),
    routes: sortedCopy(state.routes),
    pois: sortedCopy(state.pois),
    biomes: sortedCopy(state.biomes),
  } as SavedEditorState;

  return {
    schema_version: SAVE_SCHEMA_VERSION,
    app_version: metadata.app_version,
    saved_at: new Date().toISOString(),
    project_id: metadata.project_id,
    level_id: metadata.level_id,
    level_name: metadata.level_name,
    editor_settings: editorSettings,
    editor_state: editorState,
  };
}

/**
 * Convert a ProjectSaveFile to a deterministic JSON string with sorted keys.
 */
export function serializeToJSON(saveFile: ProjectSaveFile): string {
  return JSON.stringify(saveFile, sortedReplacer, 2);
}

// ---------------------------------------------------------------------------
// Save file → Store state
// ---------------------------------------------------------------------------

export interface DeserializeResult {
  editorState: {
    zones: Record<string, unknown>;
    routes: Record<string, unknown>;
    pois: Record<string, unknown>;
    biomes: Record<string, unknown>;
  };
  editorSettings: {
    gridSize: number;
    snapToGrid: boolean;
    showGrid: boolean;
    showLabels: boolean;
    showRoutes: boolean;
    unitConfig: { unitsPerMeter: number; system: 'metric' | 'imperial' };
    snapMode: string;
    snapTolerance: number;
    zoom: number;
    panOffset: { x: number; y: number };
  };
  metadata: {
    project_id: string;
    level_id: string;
    level_name: string;
    app_version?: string;
    saved_at: string;
    schema_version: number;
  };
  migrated: boolean;
  migrationSteps: string[];
}

/**
 * Deserialize a raw JSON string or parsed object into store-ready state.
 *
 * Handles: JSON parsing, schema validation, version migration.
 * Throws with a readable error message on failure.
 */
export function deserializeState(input: string | unknown): DeserializeResult {
  // Parse if string
  let parsed: unknown;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch (e) {
      throw new Error(`Invalid JSON: ${(e as Error).message}`);
    }
  } else {
    parsed = input;
  }

  // Migrate if needed
  const migration = migrateSaveFile(parsed);
  const data = migration.output;

  // Validate after migration
  const errors = validateSaveFile(data);
  if (errors.length > 0) {
    throw new Error(`Save file validation failed:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }

  const saveFile = data as unknown as ProjectSaveFile;

  return {
    editorState: {
      zones: saveFile.editor_state.zones as unknown as Record<string, unknown>,
      routes: saveFile.editor_state.routes as unknown as Record<string, unknown>,
      pois: saveFile.editor_state.pois as unknown as Record<string, unknown>,
      biomes: saveFile.editor_state.biomes as unknown as Record<string, unknown>,
    },
    editorSettings: {
      gridSize: saveFile.editor_settings.gridSize,
      snapToGrid: saveFile.editor_settings.snapToGrid,
      showGrid: saveFile.editor_settings.showGrid,
      showLabels: saveFile.editor_settings.showLabels,
      showRoutes: saveFile.editor_settings.showRoutes,
      unitConfig: saveFile.editor_settings.unitConfig,
      snapMode: saveFile.editor_settings.snapConfig.mode,
      snapTolerance: saveFile.editor_settings.snapConfig.tolerance,
      zoom: saveFile.editor_settings.zoom,
      panOffset: saveFile.editor_settings.panOffset,
    },
    metadata: {
      project_id: saveFile.project_id,
      level_id: saveFile.level_id,
      level_name: saveFile.level_name,
      app_version: saveFile.app_version,
      saved_at: saveFile.saved_at,
      schema_version: saveFile.schema_version,
    },
    migrated: migration.migrated,
    migrationSteps: migration.steps,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Create a shallow copy of a Record with keys sorted alphabetically. */
function sortedCopy<T>(obj: Record<string, T>): Record<string, T> {
  const result: Record<string, T> = {};
  for (const key of Object.keys(obj).sort()) {
    result[key] = obj[key];
  }
  return result;
}

/** JSON.stringify replacer that sorts object keys for deterministic output. */
function sortedReplacer(_key: string, value: unknown): unknown {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[k] = (value as Record<string, unknown>)[k];
    }
    return sorted;
  }
  return value;
}
