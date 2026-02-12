import type { StateCreator } from 'zustand';
import type {
  Zone,
  ZoneCreate,
  ZoneUpdate,
  ZoneType,
  ZoneShape,
  POI,
  POICreate,
  POIUpdate,
  Route,
  RouteCreate,
  RouteUpdate,
  BiomeConfig,
  BiomeConfigCreate,
  BiomeConfigUpdate,
  BiomeType,
  EditorStep,
  EditorTool,
  SelectionType,
  ValidationReport,
  ValidationCheck,
  SuggestionPlan,
  SuggestionAction,
  Vector2,
} from '@forgeflow/schemas';
import type { UnitConfig } from '@/lib/units';
import type { SnapMode } from '@/lib/snap';

// ---------------------------------------------------------------------------
// Undo / Redo
// ---------------------------------------------------------------------------

export interface EditorCommand {
  id: string;
  type: string;
  timestamp: number;
  description: string;
  execute: () => void;
  undo: () => void;
}

/**
 * A lightweight snapshot of the mutable editor entities so we can restore
 * state during undo / redo without replaying individual commands.
 */
export interface EditorSnapshot {
  zones: Record<string, Zone>;
  pois: Record<string, POI>;
  routes: Record<string, Route>;
  biomes: Record<string, BiomeConfig>;
  selectedIds: string[];
  selectionType: SelectionType | null;
}

// ---------------------------------------------------------------------------
// Slice: Selection
// ---------------------------------------------------------------------------

export interface SelectionSlice {
  selectedIds: string[];
  selectionType: SelectionType | null;
  isMultiSelect: boolean;
  hoveredId: string | null;

  select: (id: string, type: SelectionType) => void;
  addToSelection: (id: string) => void;
  removeFromSelection: (id: string) => void;
  clearSelection: () => void;
  setHovered: (id: string | null) => void;
  toggleMultiSelect: (enabled: boolean) => void;
}

// ---------------------------------------------------------------------------
// Slice: Editor
// ---------------------------------------------------------------------------

export interface EditorSlice {
  currentStep: EditorStep;
  activeTool: EditorTool;
  gridSize: number;
  snapToGrid: boolean;
  showGrid: boolean;
  showLabels: boolean;
  showRoutes: boolean;
  isPanning: boolean;
  zoom: number;
  panOffset: Vector2;

  setStep: (step: EditorStep) => void;
  setTool: (tool: EditorTool) => void;
  setGridSize: (size: number) => void;
  toggleSnapToGrid: () => void;
  toggleShowGrid: () => void;
  toggleShowLabels: () => void;
  toggleShowRoutes: () => void;
  setZoom: (zoom: number) => void;
  setPanOffset: (offset: Vector2) => void;
  setIsPanning: (panning: boolean) => void;

  // Zone shape sub-tool
  activeZoneShape: ZoneShape;
  setZoneShape: (shape: ZoneShape) => void;

  // Biome brush (used in biome editor step)
  activeBiomeBrush: string | null;
  biomeBrushSize: number;
  setActiveBiomeBrush: (biome: string | null) => void;
  setBiomeBrushSize: (size: number) => void;

  // Convenience wrappers for component compatibility
  assignBiome: (zoneId: string, biomeType: string) => void;
  updateBiomeConfig: (biomeId: string, data: Record<string, unknown>) => void;
  validationLoading: boolean;
  setValidationLoading: (loading: boolean) => void;
  suggestionsLoading: boolean;

  // Unit system
  unitConfig: UnitConfig;
  setUnitConfig: (config: Partial<UnitConfig>) => void;

  // Snap system
  snapMode: SnapMode;
  snapTolerance: number;
  setSnapMode: (mode: SnapMode) => void;
  setSnapTolerance: (tolerance: number) => void;
}

// ---------------------------------------------------------------------------
// Slice: Zones
// ---------------------------------------------------------------------------

export interface ZonesSlice {
  zones: Record<string, Zone>;

  addZone: (data: ZoneCreate) => Zone;
  updateZone: (id: string, data: ZoneUpdate) => void;
  removeZone: (id: string) => void;
  getZone: (id: string) => Zone | undefined;
  getZonesByType: (type: ZoneType) => Zone[];
}

// ---------------------------------------------------------------------------
// Slice: POIs
// ---------------------------------------------------------------------------

export interface POIsSlice {
  pois: Record<string, POI>;

  addPOI: (data: POICreate) => POI;
  updatePOI: (id: string, data: POIUpdate) => void;
  removePOI: (id: string) => void;
  getPOI: (id: string) => POI | undefined;
  getPOIsByZone: (zoneId: string) => POI[];
}

// ---------------------------------------------------------------------------
// Slice: Routes
// ---------------------------------------------------------------------------

export interface RoutesSlice {
  routes: Record<string, Route>;

  addRoute: (data: RouteCreate) => Route;
  updateRoute: (id: string, data: RouteUpdate) => void;
  removeRoute: (id: string) => void;
  getRoute: (id: string) => Route | undefined;
  getRoutesByZone: (zoneId: string) => Route[];
  getRoutesByRoute: (routeId: string) => Route[];
}

// ---------------------------------------------------------------------------
// Slice: Biomes
// ---------------------------------------------------------------------------

export interface BiomesSlice {
  biomes: Record<string, BiomeConfig>;

  addBiome: (data: BiomeConfigCreate) => BiomeConfig;
  updateBiome: (id: string, data: BiomeConfigUpdate) => void;
  removeBiome: (id: string) => void;
  getBiome: (id: string) => BiomeConfig | undefined;
  getBiomesByType: (type: BiomeType) => BiomeConfig[];
  assignBiomeToZone: (biomeId: string, zoneId: string) => void;
  unassignBiomeFromZone: (zoneId: string) => void;
}

// ---------------------------------------------------------------------------
// Slice: Validation
// ---------------------------------------------------------------------------

export interface ValidationSlice {
  validationReport: ValidationReport | null;
  validationChecks: ValidationCheck[];
  isValidating: boolean;
  validationError: string | null;

  setValidationReport: (report: ValidationReport) => void;
  setValidationChecks: (checks: ValidationCheck[]) => void;
  setIsValidating: (running: boolean) => void;
  setValidationError: (error: string | null) => void;
  clearValidation: () => void;
}

// ---------------------------------------------------------------------------
// Slice: Suggestions
// ---------------------------------------------------------------------------

export type SuggestionStatus = 'pending' | 'applied' | 'rejected';

export interface SuggestionWithStatus {
  action: SuggestionAction;
  status: SuggestionStatus;
}

export interface SuggestionsSlice {
  suggestionPlan: SuggestionPlan | null;
  suggestions: Record<string, SuggestionWithStatus>;
  isLoadingSuggestions: boolean;
  suggestionsError: string | null;

  setSuggestionPlan: (plan: SuggestionPlan) => void;
  applySuggestion: (id: string) => void;
  rejectSuggestion: (id: string) => void;
  resetSuggestion: (id: string) => void;
  setIsLoadingSuggestions: (loading: boolean) => void;
  setSuggestionsError: (error: string | null) => void;
  clearSuggestions: () => void;
}

// ---------------------------------------------------------------------------
// Slice: Undo / Redo
// ---------------------------------------------------------------------------

export interface UndoRedoSlice {
  past: EditorSnapshot[];
  future: EditorSnapshot[];
  canUndo: boolean;
  canRedo: boolean;

  /** Capture the current entity state and push it onto the past stack. */
  pushSnapshot: () => void;
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;
}

// ---------------------------------------------------------------------------
// Slice: Clipboard (copy / paste / duplicate)
// ---------------------------------------------------------------------------

export interface ClipboardContent {
  zones: Zone[];
  pois: POI[];
  routes: Route[];
}

export interface ClipboardSlice {
  clipboard: ClipboardContent | null;

  /** Copy currently selected entities to clipboard. */
  copySelection: () => void;
  /** Paste clipboard contents at cursor or with fixed offset. */
  paste: (cursorWorld?: { x: number; y: number }) => void;
  /** Duplicate selected entities in-place with a small offset. */
  duplicateSelection: () => void;
}

// ---------------------------------------------------------------------------
// Combined Store
// ---------------------------------------------------------------------------

export type StoreState = SelectionSlice &
  EditorSlice &
  ZonesSlice &
  POIsSlice &
  RoutesSlice &
  BiomesSlice &
  ValidationSlice &
  SuggestionsSlice &
  UndoRedoSlice &
  ClipboardSlice;

/**
 * Helper type so each slice creator can reference the full combined store.
 * Zustand 5's `StateCreator` generic order:
 *   StateCreator<FullState, Mutators, [], SliceState>
 *
 * We leave the Mutators slot empty ([]) because `devtools` is applied at
 * the top-level `create` call, not inside individual slices.
 */
export type SliceCreator<T> = StateCreator<StoreState, [], [], T>;
