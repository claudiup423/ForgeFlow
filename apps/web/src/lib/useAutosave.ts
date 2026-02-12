'use client';

/**
 * Autosave hook — watches store state and persists to IndexedDB.
 *
 * Debounced at 1000ms. Provides save status for UI indicators.
 * Also handles:
 *  - crash recovery on mount (loads last autosaved state)
 *  - beforeunload warning when unsaved changes exist
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '@/store';
import { saveState, loadState } from './persistence';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const AUTOSAVE_DEBOUNCE_MS = 1000;

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAutosave() {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [restored, setRestored] = useState(false);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track which state fields to autosave
  const zones = useStore((s) => s.zones);
  const routes = useStore((s) => s.routes);
  const pois = useStore((s) => s.pois);
  const biomes = useStore((s) => s.biomes);
  const gridSize = useStore((s) => s.gridSize);
  const snapToGrid = useStore((s) => s.snapToGrid);
  const showGrid = useStore((s) => s.showGrid);
  const showLabels = useStore((s) => s.showLabels);
  const showRoutes = useStore((s) => s.showRoutes);
  const unitConfig = useStore((s) => s.unitConfig);
  const snapMode = useStore((s) => s.snapMode);
  const snapTolerance = useStore((s) => s.snapTolerance);
  const zoom = useStore((s) => s.zoom);
  const panOffset = useStore((s) => s.panOffset);

  // Build the serializable snapshot
  const stateSnapshot = useCallback(() => ({
    zones,
    routes,
    pois,
    biomes,
    gridSize,
    snapToGrid,
    showGrid,
    showLabels,
    showRoutes,
    unitConfig,
    snapMode,
    snapTolerance,
    zoom,
    panOffset,
  }), [
    zones, routes, pois, biomes,
    gridSize, snapToGrid, showGrid, showLabels, showRoutes,
    unitConfig, snapMode, snapTolerance, zoom, panOffset,
  ]);

  // Debounced save
  const scheduleSave = useCallback(() => {
    dirtyRef.current = true;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setStatus('saving');
      try {
        await saveState(stateSnapshot());
        dirtyRef.current = false;
        setStatus('saved');
      } catch {
        setStatus('error');
      }
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [stateSnapshot]);

  // Trigger autosave when state changes (skip first render / restore phase)
  useEffect(() => {
    if (!restored) return;
    scheduleSave();
  }, [stateSnapshot, scheduleSave, restored]);

  // Restore state on mount
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const saved = await loadState();
        if (cancelled || !saved || typeof saved !== 'object') {
          setRestored(true);
          return;
        }

        const data = saved as Record<string, unknown>;

        // Build update object from restored data
        const update: Record<string, unknown> = {};
        if (data.zones) update.zones = data.zones;
        if (data.routes) update.routes = data.routes;
        if (data.pois) update.pois = data.pois;
        if (data.biomes) update.biomes = data.biomes;
        if (data.gridSize !== undefined) update.gridSize = data.gridSize;
        if (data.snapToGrid !== undefined) update.snapToGrid = data.snapToGrid;
        if (data.showGrid !== undefined) update.showGrid = data.showGrid;
        if (data.showLabels !== undefined) update.showLabels = data.showLabels;
        if (data.showRoutes !== undefined) update.showRoutes = data.showRoutes;
        if (data.unitConfig) update.unitConfig = data.unitConfig;
        if (data.snapMode !== undefined) update.snapMode = data.snapMode;
        if (data.snapTolerance !== undefined) update.snapTolerance = data.snapTolerance;
        if (data.zoom !== undefined) update.zoom = data.zoom;
        if (data.panOffset) update.panOffset = data.panOffset;

        useStore.setState(update);

        setStatus('saved');
      } catch {
        // Silently ignore — start fresh
      } finally {
        if (!cancelled) setRestored(true);
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // beforeunload warning
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (dirtyRef.current) {
        e.preventDefault();
        // Modern browsers show a generic message
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  return { status, restored };
}
