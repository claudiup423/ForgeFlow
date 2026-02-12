# Level Builder — Save, Load & Persistence

## Autosave (IndexedDB)

The editor automatically saves your work to the browser's IndexedDB every 1 second after any change.

### How it works

1. **Debounced writes**: After any zone, route, POI, biome, or settings change, a 1-second timer starts. If another change occurs before it fires, the timer resets.
2. **Status indicator**: The FileToolbar shows:
   - "Saving..." (yellow spinner) — write in progress
   - "Saved" (green check) — latest state persisted
   - "Save failed" (red) — IndexedDB write error
3. **Crash recovery**: On page load, the editor restores the last autosaved state from IndexedDB. No user action required.
4. **Close warning**: If unsaved changes exist (timer hasn't fired yet), the browser shows a "Leave site?" confirmation dialog.

### Storage location

- Database: `forgeflow-editor` (IndexedDB)
- Object store: `autosave`
- Key: `editor-state`

### What is saved

- All entity maps: zones, routes, POIs, biomes
- Editor settings: grid size, snap, visibility toggles
- Unit config: metric/imperial, units per meter
- Snap config: mode, tolerance
- Viewport: zoom level, pan offset

### What is NOT saved

- Undo/redo history (reset on load)
- Selection state (reset on load)
- Validation reports (regenerated on demand)
- AI suggestions (regenerated on demand)

## Project Files (.forgeflow.json)

### Save (Export)

Click **Save** in the FileToolbar to download a `.forgeflow.json` file. This is a complete snapshot of your level.

### Load (Import)

Click **Load** to upload a `.forgeflow.json` file. The editor will:

1. Parse the JSON
2. Check `schema_version` — if older than current, migrate automatically
3. Validate the file structure against the schema
4. If valid: load all entities and settings into the editor
5. If invalid: show an error modal with the validation failure details

### File format

```json
{
  "schema_version": 2,
  "app_version": "0.1.0",
  "saved_at": "2026-02-12T12:00:00.000Z",
  "project_id": "proj-...",
  "level_id": "lvl-...",
  "level_name": "My Level",
  "editor_settings": {
    "gridSize": 32,
    "snapToGrid": true,
    "showGrid": true,
    "showLabels": true,
    "showRoutes": true,
    "unitConfig": { "unitsPerMeter": 1, "system": "metric" },
    "snapConfig": { "mode": "grid", "tolerance": 10 },
    "zoom": 1.0,
    "panOffset": { "x": 0, "y": 0 }
  },
  "editor_state": {
    "zones": { ... },
    "routes": { ... },
    "pois": { ... },
    "biomes": { ... }
  }
}
```

Keys are sorted alphabetically for deterministic output.

## Schema Versioning & Migrations

### Current version: 2

### How it works

Each `.forgeflow.json` file contains a `schema_version` integer. When loading a file:

1. The migration system compares `schema_version` to the current version
2. If older, it applies sequential migration functions (v1→v2, v2→v3, etc.)
3. After migration, the file is re-validated before loading

### Migration registry

Migrations are defined in `apps/web/src/lib/migrations/savefile.ts`:

| From | To | Changes |
|------|----|---------|
| v1 | v2 | Added `unitConfig`, `snapConfig`, `zoom`, `panOffset` to `editor_settings` |

### Adding new migrations

1. Bump `SAVE_SCHEMA_VERSION` in `packages/schemas/src/types/savefile.ts`
2. Add a migration function to the `migrations` record in `apps/web/src/lib/migrations/savefile.ts`
3. Add a test fixture and test case
4. Update this document

## Known Limits

- **Browser-local**: Autosave is per-browser. Clearing browser data deletes autosaved state.
- **No multi-tab**: Opening the editor in multiple tabs may cause data races in IndexedDB.
- **No server sync**: Save files are client-side only. Use file export/import for sharing.
- **Single level per autosave**: The autosave slot holds one level. Loading a new file overwrites it.
- **No incremental saves**: Each autosave writes the full state. For very large levels (10,000+ entities), this may cause brief UI pauses.

## File locations

| Purpose | Path |
|---------|------|
| Schema types | `packages/schemas/src/types/savefile.ts` |
| Validation function | `packages/schemas/src/types/savefile.ts` → `validateSaveFile()` |
| Migration system | `apps/web/src/lib/migrations/savefile.ts` |
| Serialization | `apps/web/src/lib/serialization.ts` |
| IndexedDB persistence | `apps/web/src/lib/persistence.ts` |
| Autosave hook | `apps/web/src/lib/useAutosave.ts` |
| FileToolbar UI | `apps/web/src/components/level-builder/FileToolbar.tsx` |
| Save indicator | `apps/web/src/components/level-builder/SaveIndicator.tsx` |
| Test fixtures | `packages/schemas/src/__tests__/fixtures/*.json` |
| Round-trip tests | `apps/web/src/lib/__tests__/roundtrip.test.ts` |
| Migration tests | `apps/web/src/lib/__tests__/migrations.test.ts` |
