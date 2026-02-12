import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

import type { StoreState } from './types';
import { createSelectionSlice } from './slices/selectionSlice';
import { createEditorSlice } from './slices/editorSlice';
import { createZonesSlice } from './slices/zonesSlice';
import { createPOIsSlice } from './slices/poisSlice';
import { createRoutesSlice } from './slices/routesSlice';
import { createBiomesSlice } from './slices/biomesSlice';
import { createValidationSlice } from './slices/validationSlice';
import { createSuggestionsSlice } from './slices/suggestionsSlice';
import { createUndoRedoSlice } from './slices/undoRedoSlice';
import { createClipboardSlice } from './slices/clipboardSlice';

// ---------------------------------------------------------------------------
// Combined Zustand store
// ---------------------------------------------------------------------------

export const useStore = create<StoreState>()(
  devtools(
    (...args) => ({
      ...createSelectionSlice(...args),
      ...createEditorSlice(...args),
      ...createZonesSlice(...args),
      ...createPOIsSlice(...args),
      ...createRoutesSlice(...args),
      ...createBiomesSlice(...args),
      ...createValidationSlice(...args),
      ...createSuggestionsSlice(...args),
      ...createUndoRedoSlice(...args),
      ...createClipboardSlice(...args),
    }),
    { name: 'ForgeFlowStore', enabled: process.env.NODE_ENV !== 'production' },
  ),
);

// ---------------------------------------------------------------------------
// Convenience selector hooks
//
// These narrow selectors prevent unnecessary re-renders when only a specific
// slice of the store changes.
// ---------------------------------------------------------------------------

// Selection
export const useSelection = () =>
  useStore((s) => ({
    selectedIds: s.selectedIds,
    selectionType: s.selectionType,
    isMultiSelect: s.isMultiSelect,
    hoveredId: s.hoveredId,
    select: s.select,
    addToSelection: s.addToSelection,
    removeFromSelection: s.removeFromSelection,
    clearSelection: s.clearSelection,
    setHovered: s.setHovered,
    toggleMultiSelect: s.toggleMultiSelect,
  }));

// Editor
export const useEditor = () =>
  useStore((s) => ({
    currentStep: s.currentStep,
    activeTool: s.activeTool,
    activeZoneShape: s.activeZoneShape,
    gridSize: s.gridSize,
    snapToGrid: s.snapToGrid,
    showGrid: s.showGrid,
    showLabels: s.showLabels,
    showRoutes: s.showRoutes,
    isPanning: s.isPanning,
    zoom: s.zoom,
    panOffset: s.panOffset,
    setStep: s.setStep,
    setTool: s.setTool,
    setZoneShape: s.setZoneShape,
    setGridSize: s.setGridSize,
    toggleSnapToGrid: s.toggleSnapToGrid,
    toggleShowGrid: s.toggleShowGrid,
    toggleShowLabels: s.toggleShowLabels,
    toggleShowRoutes: s.toggleShowRoutes,
    setZoom: s.setZoom,
    setPanOffset: s.setPanOffset,
    setIsPanning: s.setIsPanning,
  }));

// Zones
export const useZones = () =>
  useStore((s) => ({
    zones: s.zones,
    addZone: s.addZone,
    updateZone: s.updateZone,
    removeZone: s.removeZone,
    getZone: s.getZone,
    getZonesByType: s.getZonesByType,
  }));

// POIs
export const usePOIs = () =>
  useStore((s) => ({
    pois: s.pois,
    addPOI: s.addPOI,
    updatePOI: s.updatePOI,
    removePOI: s.removePOI,
    getPOI: s.getPOI,
    getPOIsByZone: s.getPOIsByZone,
  }));

// Routes
export const useRoutes = () =>
  useStore((s) => ({
    routes: s.routes,
    addRoute: s.addRoute,
    updateRoute: s.updateRoute,
    removeRoute: s.removeRoute,
    getRoute: s.getRoute,
    getRoutesByZone: s.getRoutesByZone,
  }));

// Biomes
export const useBiomes = () =>
  useStore((s) => ({
    biomes: s.biomes,
    addBiome: s.addBiome,
    updateBiome: s.updateBiome,
    removeBiome: s.removeBiome,
    getBiome: s.getBiome,
    getBiomesByType: s.getBiomesByType,
    assignBiomeToZone: s.assignBiomeToZone,
    unassignBiomeFromZone: s.unassignBiomeFromZone,
  }));

// Validation
export const useValidation = () =>
  useStore((s) => ({
    validationReport: s.validationReport,
    validationChecks: s.validationChecks,
    isValidating: s.isValidating,
    validationError: s.validationError,
    setValidationReport: s.setValidationReport,
    setValidationChecks: s.setValidationChecks,
    setIsValidating: s.setIsValidating,
    setValidationError: s.setValidationError,
    clearValidation: s.clearValidation,
  }));

// Suggestions
export const useSuggestions = () =>
  useStore((s) => ({
    suggestionPlan: s.suggestionPlan,
    suggestions: s.suggestions,
    isLoadingSuggestions: s.isLoadingSuggestions,
    suggestionsError: s.suggestionsError,
    setSuggestionPlan: s.setSuggestionPlan,
    applySuggestion: s.applySuggestion,
    rejectSuggestion: s.rejectSuggestion,
    resetSuggestion: s.resetSuggestion,
    setIsLoadingSuggestions: s.setIsLoadingSuggestions,
    setSuggestionsError: s.setSuggestionsError,
    clearSuggestions: s.clearSuggestions,
  }));

// Undo / Redo
export const useUndoRedo = () =>
  useStore((s) => ({
    canUndo: s.canUndo,
    canRedo: s.canRedo,
    pushSnapshot: s.pushSnapshot,
    undo: s.undo,
    redo: s.redo,
    clearHistory: s.clearHistory,
  }));

// ---------------------------------------------------------------------------
// Alias for components that use useEditorStore
// ---------------------------------------------------------------------------

export const useEditorStore = useStore;

// ---------------------------------------------------------------------------
// Re-export types for consumer convenience
// ---------------------------------------------------------------------------

export type {
  StoreState,
  SelectionSlice,
  EditorSlice,
  ZonesSlice,
  POIsSlice,
  RoutesSlice,
  BiomesSlice,
  ValidationSlice,
  SuggestionsSlice,
  UndoRedoSlice,
  ClipboardSlice,
  ClipboardContent,
  EditorSnapshot,
  EditorCommand,
  SuggestionWithStatus,
  SuggestionStatus,
} from './types';
