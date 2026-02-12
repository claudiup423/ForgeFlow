'use client';

import { useCallback, useMemo } from 'react';
import { cn } from '@/lib/cn';
import { useEditorStore } from '@/store';
import { Panel, Slider, Select, Toggle } from '@/components/ui';
import {
  TreePine,
  Flame,
  Droplets,
  Mountain,
  Landmark,
  Leaf,
} from 'lucide-react';

const BIOME_TYPES = ['forest', 'lava', 'water', 'ruins', 'cave', 'swamp'] as const;
type BiomeType = typeof BIOME_TYPES[number];

const BIOME_META: Record<BiomeType, { label: string; color: string; icon: typeof TreePine; groundMaterial: string }> = {
  forest: { label: 'Forest', color: '#22C55E', icon: Leaf, groundMaterial: 'Forest Floor' },
  lava: { label: 'Lava', color: '#EF4444', icon: Flame, groundMaterial: 'Volcanic Rock' },
  water: { label: 'Water', color: '#3B82F6', icon: Droplets, groundMaterial: 'Sand' },
  ruins: { label: 'Ruins', color: '#6B7280', icon: Landmark, groundMaterial: 'Stone Brick' },
  cave: { label: 'Cave', color: '#78716C', icon: Mountain, groundMaterial: 'Cave Stone' },
  swamp: { label: 'Swamp', color: '#84CC16', icon: TreePine, groundMaterial: 'Mud' },
};

const LIGHTING_OPTIONS = [
  { value: 'sunlit_canopy', label: 'Sunlit Canopy' },
  { value: 'volcanic_glow', label: 'Volcanic Glow' },
  { value: 'underwater_ambient', label: 'Underwater Ambient' },
  { value: 'moonlit_ruins', label: 'Moonlit Ruins' },
  { value: 'cave_darkness', label: 'Cave Darkness' },
  { value: 'foggy_marsh', label: 'Foggy Marsh' },
];

const AMBIENT_SOUND_OPTIONS = [
  { value: 'forest_birds_wind', label: 'Forest Birds & Wind' },
  { value: 'lava_rumble', label: 'Lava Rumble' },
  { value: 'water_flow', label: 'Water Flow' },
  { value: 'wind_whistle', label: 'Wind Whistle' },
  { value: 'cave_drip', label: 'Cave Drip' },
  { value: 'swamp_crickets', label: 'Swamp Crickets' },
];

const ZONE_COLORS: Record<string, string> = {
  spawn: '#3B82F6',
  combat: '#EF4444',
  boss: '#8B5CF6',
  puzzle: '#22C55E',
  loot: '#EAB308',
  safe: '#06B6D4',
};

export function BiomeToolbar() {
  const activeBiomeBrush = useEditorStore((s) => s.activeBiomeBrush);
  const setActiveBiomeBrush = useEditorStore((s) => s.setActiveBiomeBrush);
  const biomeBrushSize = useEditorStore((s) => s.biomeBrushSize);
  const setBiomeBrushSize = useEditorStore((s) => s.setBiomeBrushSize);

  return (
    <div className="flex flex-col items-center gap-3 w-full px-2">
      <span className="text-[10px] text-textMuted uppercase tracking-wider font-medium">Biome</span>

      {BIOME_TYPES.map((biomeType) => {
        const meta = BIOME_META[biomeType];
        const Icon = meta.icon;
        const isActive = activeBiomeBrush === biomeType;

        return (
          <button
            key={biomeType}
            onClick={() => setActiveBiomeBrush(isActive ? null : biomeType)}
            title={meta.label}
            className={cn(
              'w-14 flex flex-col items-center gap-1 py-2 rounded transition-all duration-200',
              isActive
                ? 'bg-white/10 border border-white/20 shadow-[inset_0_0_12px_rgba(255,255,255,0.1)]'
                : 'hover:bg-white/5',
            )}
          >
            <div
              className="w-8 h-8 rounded flex items-center justify-center"
              style={{ backgroundColor: `${meta.color}20`, border: `1px solid ${meta.color}40` }}
            >
              <Icon size={18} style={{ color: meta.color }} />
            </div>
            <span className="text-[10px] text-textMuted">{meta.label}</span>
          </button>
        );
      })}

      <div className="w-full border-t border-border my-1" />

      <div className="w-full px-1">
        <span className="text-[10px] text-textMuted uppercase tracking-wider">Size</span>
        <input
          type="range"
          min={1}
          max={5}
          value={biomeBrushSize}
          onChange={(e) => setBiomeBrushSize(Number(e.target.value))}
          className="w-full h-1 mt-2 accent-primary"
          style={{ writingMode: 'vertical-lr' as never, height: '80px' }}
        />
      </div>
    </div>
  );
}

export function BiomeSettings() {
  const zones = useEditorStore((s) => s.zones);
  const biomes = useEditorStore((s) => s.biomes);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const updateBiomeConfig = useEditorStore((s) => s.updateBiomeConfig);

  const selectedZone = useMemo(() => {
    if (selectedIds.length !== 1) return null;
    return zones[selectedIds[0]] ?? null;
  }, [selectedIds, zones]);

  const selectedBiome = useMemo(() => {
    if (!selectedZone?.biomeId) return null;
    return biomes[selectedZone.biomeId] ?? null;
  }, [selectedZone, biomes]);

  const handleUpdate = useCallback(
    (field: string, value: unknown) => {
      if (!selectedBiome) return;
      updateBiomeConfig(selectedBiome.id, { [field]: value });
    },
    [selectedBiome, updateBiomeConfig],
  );

  if (!selectedBiome) {
    return (
      <div className="p-4">
        <h3 className="text-sm font-semibold text-text mb-4">Biome Settings</h3>
        <p className="text-xs text-textMuted">
          Select a zone with an assigned biome to edit its settings.
        </p>
      </div>
    );
  }

  const meta = BIOME_META[selectedBiome.type as BiomeType];

  return (
    <div className="p-4 space-y-6">
      <h3 className="text-sm font-semibold text-text">
        Biome Settings: {meta?.label ?? selectedBiome.type}
      </h3>

      {/* Ground Material */}
      <div className="space-y-1">
        <span className="text-xs text-textMuted">Ground Material</span>
        <Panel glass className="!p-3">
          <div className="flex items-center gap-2">
            <Mountain size={14} className="text-textMuted" />
            <div>
              <div className="text-[10px] text-textMuted">Ground Material</div>
              <div className="text-sm text-text">{selectedBiome.groundMaterial}</div>
            </div>
          </div>
        </Panel>
      </div>

      {/* Foliage Density */}
      <Slider
        label="Foliage Density"
        value={selectedBiome.foliageDensity}
        min={0}
        max={100}
        valueLabel={
          <span className="flex items-center gap-1">
            <TreePine size={12} className="text-success" />
            {selectedBiome.foliageDensity}%
          </span>
        }
        onChange={(v) => handleUpdate('foliageDensity', v)}
      />

      {/* Lighting Profile */}
      <Select
        label="Lighting Profile"
        value={selectedBiome.lightingProfile}
        options={LIGHTING_OPTIONS}
        onChange={(v) => handleUpdate('lightingProfile', v)}
      />

      {/* Ambient Sound */}
      <div className="space-y-1">
        <span className="text-xs text-textMuted">Ambient Sound</span>
        <Panel glass className="!p-3">
          <Select
            value={selectedBiome.ambientSound}
            options={AMBIENT_SOUND_OPTIONS}
            onChange={(v) => handleUpdate('ambientSound', v)}
          />
        </Panel>
      </div>

      {/* Gameplay Modifiers */}
      <Toggle
        label="Gameplay Modifiers"
        description={
          selectedBiome.gameplayModifiers.enabled
            ? 'Enabled: Increased movement speed'
            : 'Disabled'
        }
        checked={selectedBiome.gameplayModifiers.enabled}
        onChange={(v) =>
          handleUpdate('gameplayModifiers', {
            ...selectedBiome.gameplayModifiers,
            enabled: v,
          })
        }
      />
    </div>
  );
}

export function BiomeCanvas() {
  const zones = useEditorStore((s) => s.zones);
  const biomes = useEditorStore((s) => s.biomes);
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const select = useEditorStore((s) => s.select);
  const activeBiomeBrush = useEditorStore((s) => s.activeBiomeBrush);
  const assignBiome = useEditorStore((s) => s.assignBiome);
  const zoom = useEditorStore((s) => s.zoom);
  const panOffset = useEditorStore((s) => s.panOffset);

  const zoneList = useMemo(() => Object.values(zones), [zones]);

  const handleZoneClick = useCallback(
    (zoneId: string) => {
      if (activeBiomeBrush) {
        assignBiome(zoneId, activeBiomeBrush);
      } else {
        select(zoneId, 'zone');
      }
    },
    [activeBiomeBrush, assignBiome, select],
  );

  return (
    <div className="w-full h-full relative overflow-hidden bg-background">
      <svg
        className="w-full h-full"
        viewBox="-500 -400 1000 800"
      >
        {/* Grid */}
        <defs>
          <pattern id="biome-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1F2937" strokeWidth="0.5" opacity="0.2" />
          </pattern>
          {/* Biome gradient filters */}
          <filter id="biome-blur">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        <g transform={`translate(${panOffset.x}, ${panOffset.y}) scale(${zoom})`}>
          <rect x="-500" y="-400" width="1000" height="800" fill="url(#biome-grid)" />

          {/* Render biome overlays with gradient blending */}
          {zoneList.map((zone) => {
            const biome = zone.biomeId ? biomes[zone.biomeId] : null;
            if (!biome) return null;
            const biomeColor = BIOME_META[biome.type as BiomeType]?.color ?? '#6B7280';

            return (
              <g key={`biome-overlay-${zone.id}`}>
                {/* Blurred background for gradient effect */}
                <rect
                  x={zone.position.x - 10}
                  y={zone.position.y - 10}
                  width={zone.dimensions.width + 20}
                  height={zone.dimensions.height + 20}
                  fill={biomeColor}
                  opacity={0.15}
                  rx={16}
                  filter="url(#biome-blur)"
                />
                {/* Solid biome overlay */}
                <rect
                  x={zone.position.x}
                  y={zone.position.y}
                  width={zone.dimensions.width}
                  height={zone.dimensions.height}
                  fill={biomeColor}
                  opacity={0.25}
                  rx={8}
                />
              </g>
            );
          })}

          {/* Render zones */}
          {zoneList.map((zone) => {
            const isSelected = selectedIds.includes(zone.id);
            const zoneColor = ZONE_COLORS[zone.type] ?? '#6B7280';
            const biome = zone.biomeId ? biomes[zone.biomeId] : null;

            return (
              <g
                key={zone.id}
                onClick={() => handleZoneClick(zone.id)}
                className="cursor-pointer"
              >
                <rect
                  x={zone.position.x}
                  y={zone.position.y}
                  width={zone.dimensions.width}
                  height={zone.dimensions.height}
                  fill={zoneColor}
                  fillOpacity={0.15}
                  stroke={isSelected ? '#3B82F6' : zoneColor}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  rx={8}
                />
                {/* Zone label */}
                <text
                  x={zone.position.x + zone.dimensions.width / 2}
                  y={zone.position.y + 20}
                  textAnchor="middle"
                  fill="#F9FAFB"
                  fontSize={12}
                  fontFamily="Inter, system-ui, sans-serif"
                  fontWeight={500}
                >
                  {zone.label}
                </text>
                {/* Biome label */}
                {biome && (
                  <text
                    x={zone.position.x + zone.dimensions.width / 2}
                    y={zone.position.y + zone.dimensions.height / 2}
                    textAnchor="middle"
                    fill={BIOME_META[biome.type as BiomeType]?.color ?? '#9CA3AF'}
                    fontSize={14}
                    fontFamily="Inter, system-ui, sans-serif"
                    fontWeight={600}
                  >
                    {BIOME_META[biome.type as BiomeType]?.label ?? biome.type} Biome
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Biome brush cursor indicator */}
      {activeBiomeBrush && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-panel/90 border border-border rounded px-3 py-1.5 text-xs text-text">
          Painting: {BIOME_META[activeBiomeBrush as BiomeType]?.label} — Click zones to assign
        </div>
      )}
    </div>
  );
}
