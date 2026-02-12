/**
 * Save file migration system.
 *
 * Each migration upgrades the save file from version N to version N+1.
 * Migrations run sequentially until the file reaches the current schema version.
 */

import { SAVE_SCHEMA_VERSION } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MigrationResult {
  /** Whether any migration was applied. */
  migrated: boolean;
  /** Original schema version of the input. */
  from_version: number;
  /** Schema version after migration (always equals SAVE_SCHEMA_VERSION on success). */
  to_version: number;
  /** The migrated save file data. */
  output: Record<string, unknown>;
  /** Description of each migration step applied. */
  steps: string[];
}

type MigrationFn = (data: Record<string, unknown>) => Record<string, unknown>;

// ---------------------------------------------------------------------------
// Migration registry — add new migrations here
// ---------------------------------------------------------------------------

/**
 * Map of version → function that upgrades from that version to version+1.
 * Example: migrations[1] upgrades v1 → v2.
 */
const migrations: Record<number, MigrationFn> = {
  /**
   * v1 → v2: Add unitConfig and snapConfig to editor_settings.
   *
   * v1 files only had gridSize, snapToGrid, showGrid, showLabels, showRoutes.
   * v2 adds unitConfig, snapConfig, zoom, and panOffset.
   */
  1: (data) => {
    const result = { ...data };
    const settings = { ...(result.editor_settings as Record<string, unknown>) };

    // Add default unitConfig if missing
    if (!settings.unitConfig) {
      settings.unitConfig = {
        unitsPerMeter: 1,
        system: 'metric',
      };
    }

    // Add default snapConfig if missing
    if (!settings.snapConfig) {
      settings.snapConfig = {
        mode: 'grid',
        tolerance: 10,
      };
    }

    // Add default viewport settings if missing
    if (settings.zoom === undefined) {
      settings.zoom = 1;
    }
    if (settings.panOffset === undefined) {
      settings.panOffset = { x: 0, y: 0 };
    }

    result.editor_settings = settings;
    result.schema_version = 2;
    return result;
  },
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Migrate a parsed save file to the current schema version.
 *
 * @param input - Raw parsed JSON (not yet validated as ProjectSaveFile).
 * @returns MigrationResult with the upgraded data (or unchanged if already current).
 * @throws Error if the file has no schema_version or an unsupported version.
 */
export function migrateSaveFile(input: unknown): MigrationResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('Save file must be a JSON object');
  }

  const data = { ...(input as Record<string, unknown>) };
  const originalVersion = data.schema_version;

  if (typeof originalVersion !== 'number' || !Number.isInteger(originalVersion) || originalVersion < 1) {
    throw new Error(`Invalid or missing schema_version: ${JSON.stringify(originalVersion)}`);
  }

  if (originalVersion > SAVE_SCHEMA_VERSION) {
    throw new Error(
      `Save file version ${originalVersion} is newer than supported version ${SAVE_SCHEMA_VERSION}. Update the application.`,
    );
  }

  const steps: string[] = [];
  let current = data;
  let version = originalVersion;

  while (version < SAVE_SCHEMA_VERSION) {
    const migrate = migrations[version];
    if (!migrate) {
      throw new Error(`No migration defined for version ${version} → ${version + 1}`);
    }
    current = migrate(current);
    steps.push(`v${version} → v${version + 1}`);
    version++;
  }

  return {
    migrated: steps.length > 0,
    from_version: originalVersion,
    to_version: SAVE_SCHEMA_VERSION,
    output: current,
    steps,
  };
}
