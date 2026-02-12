'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '@/store';
import { serializeState, serializeToJSON, deserializeState } from '@/lib/serialization';
import { clearState } from '@/lib/persistence';
import { SaveIndicator } from './SaveIndicator';
import type { SaveStatus } from '@/lib/useAutosave';

// ---------------------------------------------------------------------------
// Generate IDs for new projects
// ---------------------------------------------------------------------------

function generateId(prefix: string): string {
  const hex = () => Math.random().toString(16).slice(2, 10);
  return `${prefix}-${hex()}-${hex()}`;
}

// ---------------------------------------------------------------------------
// FileToolbar
// ---------------------------------------------------------------------------

interface FileToolbarProps {
  saveStatus: SaveStatus;
}

export function FileToolbar({ saveStatus }: FileToolbarProps) {
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [migrationInfo, setMigrationInfo] = useState<string | null>(null);

  // Prevent hydration mismatch — only render on client
  useEffect(() => { setMounted(true); }, []);

  // ---- Save: download .forgeflow.json ----

  const handleSave = useCallback(() => {
    const state = useStore.getState();
    const saveFile = serializeState(
      {
        zones: state.zones as Record<string, unknown>,
        routes: state.routes as Record<string, unknown>,
        pois: state.pois as Record<string, unknown>,
        biomes: state.biomes as Record<string, unknown>,
        gridSize: state.gridSize,
        snapToGrid: state.snapToGrid,
        showGrid: state.showGrid,
        showLabels: state.showLabels,
        showRoutes: state.showRoutes,
        unitConfig: state.unitConfig,
        snapMode: state.snapMode,
        snapTolerance: state.snapTolerance,
        zoom: state.zoom,
        panOffset: state.panOffset,
      },
      {
        project_id: generateId('proj'),
        level_id: generateId('lvl'),
        level_name: 'Untitled Level',
      },
    );

    const json = serializeToJSON(saveFile);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `level-${saveFile.level_id}.forgeflow.json`;
    a.click();
    URL.revokeObjectURL(url);
    setLoadError(null);
  }, []);

  // ---- Load: upload .forgeflow.json ----

  const handleLoadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileSelected = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = reader.result as string;
        const result = deserializeState(raw);

        // Apply to store
        useStore.setState({
          zones: result.editorState.zones as Record<string, import('@forgeflow/schemas').Zone>,
          routes: result.editorState.routes as Record<string, import('@forgeflow/schemas').Route>,
          pois: result.editorState.pois as Record<string, import('@forgeflow/schemas').POI>,
          biomes: result.editorState.biomes as Record<string, import('@forgeflow/schemas').BiomeConfig>,
          gridSize: result.editorSettings.gridSize,
          snapToGrid: result.editorSettings.snapToGrid,
          showGrid: result.editorSettings.showGrid,
          showLabels: result.editorSettings.showLabels,
          showRoutes: result.editorSettings.showRoutes,
          unitConfig: result.editorSettings.unitConfig,
          snapMode: result.editorSettings.snapMode as 'grid' | 'edge' | 'center' | 'none',
          snapTolerance: result.editorSettings.snapTolerance,
          zoom: result.editorSettings.zoom,
          panOffset: result.editorSettings.panOffset,
          // Clear selection + undo history on load
          selectedIds: [],
          selectionType: null,
          past: [],
          future: [],
          canUndo: false,
          canRedo: false,
        });

        // Clear undo history
        useStore.getState().clearHistory();

        setLoadError(null);

        if (result.migrated) {
          setMigrationInfo(`Migrated from v${result.metadata.schema_version}: ${result.migrationSteps.join(', ')}`);
          setTimeout(() => setMigrationInfo(null), 5000);
        }
      } catch (err) {
        setLoadError((err as Error).message);
      }
    };

    reader.onerror = () => setLoadError('Failed to read file');
    reader.readAsText(file);

    // Reset input so same file can be loaded again
    e.target.value = '';
  }, []);

  // ---- Reset ----

  const handleReset = useCallback(() => {
    if (!window.confirm('Reset project? All unsaved changes will be lost.')) return;

    useStore.setState({
      zones: {},
      routes: {},
      pois: {},
      biomes: {},
      selectedIds: [],
      selectionType: null,
      past: [],
      future: [],
      canUndo: false,
      canRedo: false,
    });
    useStore.getState().clearHistory();
    clearState();
    setLoadError(null);
    setMigrationInfo(null);
  }, []);

  // SSR guard — all hooks above, return null for server render
  if (!mounted) return null;

  return (
    <div className="flex items-center gap-1 border-b border-border bg-background px-2 py-1">
      {/* File actions */}
      <button
        onClick={handleSave}
        className="px-2 py-1 text-xs text-textSecondary hover:text-text hover:bg-surfaceHover rounded transition-colors"
        title="Download .forgeflow.json"
      >
        Save
      </button>
      <button
        onClick={handleLoadClick}
        className="px-2 py-1 text-xs text-textSecondary hover:text-text hover:bg-surfaceHover rounded transition-colors"
        title="Load .forgeflow.json"
      >
        Load
      </button>
      <button
        onClick={handleReset}
        className="px-2 py-1 text-xs text-textSecondary hover:text-text hover:bg-surfaceHover rounded transition-colors"
        title="Reset project"
      >
        Reset
      </button>

      {/* Separator */}
      <div className="w-px h-4 bg-border mx-1" />

      {/* Save status */}
      <SaveIndicator status={saveStatus} />

      {/* Migration info toast */}
      {migrationInfo && (
        <span className="text-xs text-blue-400 ml-2">{migrationInfo}</span>
      )}

      {/* Error modal */}
      {loadError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border border-border rounded-lg shadow-xl p-6 max-w-lg max-h-[80vh] overflow-auto">
            <h3 className="text-sm font-semibold text-red-400 mb-2">Failed to load save file</h3>
            <pre className="text-xs text-textMuted whitespace-pre-wrap break-words font-mono bg-surface p-3 rounded mb-4">
              {loadError}
            </pre>
            <button
              onClick={() => setLoadError(null)}
              className="px-3 py-1 text-xs bg-primary text-white rounded hover:bg-primary/80"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.forgeflow.json"
        className="hidden"
        onChange={handleFileSelected}
      />
    </div>
  );
}
