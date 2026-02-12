import type { EditorStep, EditorTool, ZoneShape, Vector2, BiomeType } from '@forgeflow/schemas';
import { GROUND_MATERIALS } from '@forgeflow/schemas';
import type { EditorSlice, SliceCreator } from '../types';
import { DEFAULT_UNIT_CONFIG } from '@/lib/units';
import type { SnapMode } from '@/lib/snap';

const DEFAULT_LIGHTING: Record<string, string> = {
  forest: 'sunlit_canopy',
  lava: 'volcanic_glow',
  water: 'underwater_ambient',
  ruins: 'moonlit_ruins',
  cave: 'cave_darkness',
  swamp: 'foggy_marsh',
};

const DEFAULT_AMBIENT: Record<string, string> = {
  forest: 'forest_birds_wind',
  lava: 'lava_rumble',
  water: 'water_flow',
  ruins: 'wind_whistle',
  cave: 'cave_drip',
  swamp: 'swamp_crickets',
};

export const createEditorSlice: SliceCreator<EditorSlice> = (set, get) => ({
  // ---- State ----
  currentStep: 'layout' as EditorStep,
  activeTool: 'select' as EditorTool,
  gridSize: 32,
  snapToGrid: true,
  showGrid: true,
  showLabels: true,
  showRoutes: true,
  isPanning: false,
  zoom: 1,
  panOffset: { x: 0, y: 0 },
  activeZoneShape: 'rectangle' as ZoneShape,
  activeBiomeBrush: null,
  biomeBrushSize: 1,
  validationLoading: false,
  suggestionsLoading: false,
  unitConfig: { ...DEFAULT_UNIT_CONFIG },
  snapMode: 'grid' as SnapMode,
  snapTolerance: 10,

  // ---- Actions ----

  setStep: (step: EditorStep) => set(() => ({ currentStep: step })),

  setTool: (tool: EditorTool) => set(() => ({ activeTool: tool })),

  setGridSize: (size: number) =>
    set(() => ({ gridSize: Math.max(8, Math.min(128, size)) })),

  toggleSnapToGrid: () =>
    set((state) => ({ snapToGrid: !state.snapToGrid })),

  toggleShowGrid: () =>
    set((state) => ({ showGrid: !state.showGrid })),

  toggleShowLabels: () =>
    set((state) => ({ showLabels: !state.showLabels })),

  toggleShowRoutes: () =>
    set((state) => ({ showRoutes: !state.showRoutes })),

  setZoom: (zoom: number) =>
    set(() => ({ zoom: Math.max(0.1, Math.min(5, zoom)) })),

  setPanOffset: (offset: Vector2) => set(() => ({ panOffset: offset })),

  setIsPanning: (panning: boolean) => set(() => ({ isPanning: panning })),

  setZoneShape: (shape: ZoneShape) =>
    set(() => ({ activeZoneShape: shape })),

  setActiveBiomeBrush: (biome: string | null) =>
    set(() => ({ activeBiomeBrush: biome })),

  setBiomeBrushSize: (size: number) =>
    set(() => ({ biomeBrushSize: Math.max(1, Math.min(5, size)) })),

  setValidationLoading: (loading: boolean) =>
    set(() => ({ validationLoading: loading })),

  setUnitConfig: (partial) =>
    set((state) => ({ unitConfig: { ...state.unitConfig, ...partial } })),

  setSnapMode: (mode: SnapMode) => set(() => ({ snapMode: mode })),

  setSnapTolerance: (tolerance: number) =>
    set(() => ({ snapTolerance: Math.max(1, Math.min(50, tolerance)) })),

  // Convenience: assign a biome type to a zone (creates biome config if needed)
  assignBiome: (zoneId: string, biomeType: string) => {
    const state = get();
    const zone = state.zones[zoneId];
    if (!zone) return;

    // Create a new biome config
    const biomeId = crypto.randomUUID();
    const now = new Date().toISOString();
    const biome = {
      id: biomeId,
      type: biomeType as BiomeType,
      groundMaterial: GROUND_MATERIALS[biomeType as BiomeType] ?? 'Default',
      foliageDensity: 50,
      lightingProfile: (DEFAULT_LIGHTING[biomeType] ?? 'sunlit_canopy') as 'sunlit_canopy' | 'volcanic_glow' | 'underwater_ambient' | 'moonlit_ruins' | 'cave_darkness' | 'foggy_marsh',
      ambientSound: (DEFAULT_AMBIENT[biomeType] ?? 'forest_birds_wind') as 'forest_birds_wind' | 'lava_rumble' | 'water_flow' | 'wind_whistle' | 'cave_drip' | 'swamp_crickets',
      gameplayModifiers: {
        enabled: true,
        movementSpeedMultiplier: 1.0,
        visibilityRange: 100,
        damageMultiplier: 1.0,
      },
      createdAt: now,
      updatedAt: now,
    };

    set((s) => ({
      biomes: { ...s.biomes, [biomeId]: biome },
      zones: {
        ...s.zones,
        [zoneId]: { ...zone, biomeId, updatedAt: now },
      },
    }));
  },

  // Convenience: update biome config by ID
  updateBiomeConfig: (biomeId: string, data: Record<string, unknown>) => {
    set((state) => {
      const existing = state.biomes[biomeId];
      if (!existing) return state;
      return {
        biomes: {
          ...state.biomes,
          [biomeId]: {
            ...existing,
            ...data,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  },
});
