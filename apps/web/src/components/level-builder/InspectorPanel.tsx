'use client';

import { useMemo } from 'react';
import { useStore } from '@/store';
import { Select } from '@/components/ui/Select';
import {
  POI_TYPES,
  ZONE_TYPES,
  ZONE_SHAPES,
  ROUTE_TERRAINS,
  ROUTE_TERRAIN_LABELS,
  ROUTE_TERRAIN_DEFAULTS,
  ROUTE_TERRAIN_COLORS,
  type POIType,
  type ZoneType,
  type ZoneShape,
  type RouteTerrainType,
} from '@forgeflow/schemas';
import { cn } from '@/lib/cn';
import { applyAlignment, type AlignmentOp, type AlignableEntity } from '@/lib/alignment';
import { formatLength } from '@/lib/units';

// ---------------------------------------------------------------------------
// Shared option lists
// ---------------------------------------------------------------------------

const POI_TYPE_OPTIONS = POI_TYPES.map((t) => ({
  value: t,
  label: t.replace('_', ' '),
}));

const ZONE_TYPE_OPTIONS = ZONE_TYPES.map((t) => ({
  value: t,
  label: t.charAt(0).toUpperCase() + t.slice(1),
}));

const ZONE_SHAPE_OPTIONS = ZONE_SHAPES.map((s) => ({
  value: s,
  label: s.charAt(0).toUpperCase() + s.slice(1),
}));

const ROUTE_TERRAIN_OPTIONS = [
  { value: '', label: 'None (line)' },
  ...ROUTE_TERRAINS.map((t) => ({
    value: t,
    label: ROUTE_TERRAIN_LABELS[t],
  })),
];

const INPUT_CLASS = cn(
  'appearance-none rounded border border-border bg-background px-2 py-1',
  'text-xs text-text w-full',
  'focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50',
  'transition-colors duration-200',
);

// ---------------------------------------------------------------------------
// InspectorPanel
// ---------------------------------------------------------------------------

export function InspectorPanel() {
  const selectedIds = useStore((s) => s.selectedIds);
  const selectionType = useStore((s) => s.selectionType);
  const pois = useStore((s) => s.pois);
  const updatePOI = useStore((s) => s.updatePOI);
  const zones = useStore((s) => s.zones);
  const updateZone = useStore((s) => s.updateZone);
  const routes = useStore((s) => s.routes);
  const updateRoute = useStore((s) => s.updateRoute);

  const zoneOptions = useMemo(
    () => [
      { value: '', label: 'None' },
      ...Object.values(zones).map((z) => ({ value: z.id, label: z.label })),
    ],
    [zones],
  );

  const hasSingleSelection = selectedIds.length === 1;
  const poi = selectionType === 'poi' && hasSingleSelection ? pois[selectedIds[0]] : null;
  const zone = selectionType === 'zone' && hasSingleSelection ? zones[selectedIds[0]] : null;
  const route = selectionType === 'route' && hasSingleSelection ? routes[selectedIds[0]] : null;

  const pushSnapshot = useStore((s) => s.pushSnapshot);
  const unitConfig = useStore((s) => s.unitConfig);

  const handleAlign = (op: AlignmentOp) => {
    if (selectedIds.length < 2 || selectionType !== 'zone') return;
    const entities: AlignableEntity[] = selectedIds
      .map((id) => zones[id])
      .filter(Boolean)
      .map((z) => ({
        id: z.id,
        x: z.position.x,
        y: z.position.y,
        width: z.dimensions.width,
        height: z.dimensions.height,
      }));
    const updates = applyAlignment(op, entities);
    if (updates.length === 0) return;
    pushSnapshot();
    for (const u of updates) {
      const patch: Record<string, unknown> = { position: { x: u.x, y: u.y } };
      if (u.width !== undefined) patch.dimensions = { ...(zones[u.id]?.dimensions ?? {}), width: u.width };
      if (u.height !== undefined) patch.dimensions = { ...(zones[u.id]?.dimensions ?? {}), height: u.height };
      updateZone(u.id, patch as Parameters<typeof updateZone>[1]);
    }
  };

  if (selectedIds.length > 1) {
    return (
      <div className="px-3 py-3" onKeyDown={(e) => e.stopPropagation()}>
        <SectionHeader label="Selection" />
        <p className="text-xs text-textMuted mt-1 mb-2">
          {selectedIds.length} {selectionType ?? 'entities'} selected
        </p>

        {selectionType === 'zone' && (
          <>
            <SectionHeader label="Align" />
            <div className="grid grid-cols-4 gap-1 mb-2">
              <AlignBtn label="L" title="Align Left" onClick={() => handleAlign('align-left')} />
              <AlignBtn label="H" title="Center Horizontally" onClick={() => handleAlign('align-center-h')} />
              <AlignBtn label="R" title="Align Right" onClick={() => handleAlign('align-right')} />
              <AlignBtn label="T" title="Align Top" onClick={() => handleAlign('align-top')} />
              <AlignBtn label="V" title="Center Vertically" onClick={() => handleAlign('align-center-v')} />
              <AlignBtn label="B" title="Align Bottom" onClick={() => handleAlign('align-bottom')} />
            </div>

            {selectedIds.length >= 3 && (
              <>
                <SectionHeader label="Distribute" />
                <div className="grid grid-cols-4 gap-1 mb-2">
                  <AlignBtn label="DH" title="Distribute Horizontally" onClick={() => handleAlign('distribute-h')} />
                  <AlignBtn label="DV" title="Distribute Vertically" onClick={() => handleAlign('distribute-v')} />
                </div>
              </>
            )}

            <SectionHeader label="Match Size" />
            <div className="grid grid-cols-4 gap-1">
              <AlignBtn label="MW" title="Match Width" onClick={() => handleAlign('match-width')} />
              <AlignBtn label="MH" title="Match Height" onClick={() => handleAlign('match-height')} />
            </div>
          </>
        )}
      </div>
    );
  }

  if (!poi && !zone && !route) {
    return (
      <div className="px-3 py-3">
        <p className="text-xs text-textMuted">Select an entity to inspect</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 px-3 py-3" onKeyDown={(e) => e.stopPropagation()}>
      {zone && <ZoneInspector zone={zone} updateZone={updateZone} unitConfig={unitConfig} />}
      {poi && <POIInspector poi={poi} updatePOI={updatePOI} zoneOptions={zoneOptions} />}
      {route && (
        <RouteInspector
          route={route}
          updateRoute={updateRoute}
          zoneOptions={zoneOptions}
          allRoutes={routes}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Zone Inspector
// ---------------------------------------------------------------------------

function ZoneInspector({
  zone,
  updateZone,
  unitConfig,
}: {
  zone: NonNullable<ReturnType<typeof useStore.getState>['zones'][string]>;
  updateZone: ReturnType<typeof useStore.getState>['updateZone'];
  unitConfig: import('@/lib/units').UnitConfig;
}) {
  const shape = zone.shape ?? 'rectangle';

  return (
    <>
      <SectionHeader label="Zone" />

      <Row label="Label">
        <input
          type="text"
          value={zone.label}
          onChange={(e) => updateZone(zone.id, { label: e.target.value })}
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Type">
        <Select
          value={zone.type}
          options={ZONE_TYPE_OPTIONS}
          onChange={(v) => updateZone(zone.id, { type: v as ZoneType })}
          className="w-full"
        />
      </Row>

      <Row label="Shape">
        <Select
          value={shape}
          options={ZONE_SHAPE_OPTIONS}
          onChange={(v) => {
            const newShape = v as ZoneShape;
            if (newShape === shape) return;

            if (newShape === 'circle') {
              const r = Math.min(zone.dimensions.width, zone.dimensions.height) / 2;
              updateZone(zone.id, {
                shape: 'circle',
                radius: r,
                position: {
                  x: zone.position.x + zone.dimensions.width / 2,
                  y: zone.position.y + zone.dimensions.height / 2,
                },
                dimensions: { width: r * 2, height: r * 2 },
                vertices: undefined,
              });
            } else if (newShape === 'rectangle') {
              updateZone(zone.id, {
                shape: 'rectangle',
                radius: undefined,
                vertices: undefined,
                ...(shape === 'circle' && {
                  position: {
                    x: zone.position.x - zone.dimensions.width / 2,
                    y: zone.position.y - zone.dimensions.height / 2,
                  },
                }),
              });
            } else {
              const w = zone.dimensions.width;
              const h = zone.dimensions.height;
              updateZone(zone.id, {
                shape: 'polygon',
                radius: undefined,
                vertices: [
                  { x: 0, y: 0 },
                  { x: w, y: 0 },
                  { x: w, y: h },
                  { x: 0, y: h },
                ],
                ...(shape === 'circle' && {
                  position: {
                    x: zone.position.x - w / 2,
                    y: zone.position.y - h / 2,
                  },
                }),
              });
            }
          }}
          className="w-full"
        />
      </Row>

      <SectionHeader label="Transform" />

      <Row label="X">
        <input
          type="number"
          value={Math.round(zone.position.x)}
          onChange={(e) =>
            updateZone(zone.id, { position: { ...zone.position, x: Number(e.target.value) } })
          }
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Y">
        <input
          type="number"
          value={Math.round(zone.position.y)}
          onChange={(e) =>
            updateZone(zone.id, { position: { ...zone.position, y: Number(e.target.value) } })
          }
          className={INPUT_CLASS}
        />
      </Row>

      {shape === 'rectangle' && (
        <>
          <Row label="Width">
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                value={zone.dimensions.width}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val > 0) updateZone(zone.id, { dimensions: { ...zone.dimensions, width: val } });
                }}
                className={INPUT_CLASS}
              />
              <span className="text-[9px] text-textMuted shrink-0 w-12 text-right">
                {formatLength(zone.dimensions.width, unitConfig)}
              </span>
            </div>
          </Row>
          <Row label="Height">
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                value={zone.dimensions.height}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val > 0) updateZone(zone.id, { dimensions: { ...zone.dimensions, height: val } });
                }}
                className={INPUT_CLASS}
              />
              <span className="text-[9px] text-textMuted shrink-0 w-12 text-right">
                {formatLength(zone.dimensions.height, unitConfig)}
              </span>
            </div>
          </Row>
        </>
      )}

      {shape === 'circle' && (
        <Row label="Radius">
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              value={zone.radius ?? zone.dimensions.width / 2}
              onChange={(e) => {
                const r = Number(e.target.value);
                if (r > 0) {
                  updateZone(zone.id, { radius: r, dimensions: { width: r * 2, height: r * 2 } });
                }
              }}
              className={INPUT_CLASS}
            />
            <span className="text-[9px] text-textMuted shrink-0 w-12 text-right">
              {formatLength(zone.radius ?? zone.dimensions.width / 2, unitConfig)}
            </span>
          </div>
        </Row>
      )}

      {shape === 'polygon' && (
        <Row label="Vertices">
          <span className={cn(INPUT_CLASS, 'pointer-events-none opacity-70 text-center')}>
            {zone.vertices?.length ?? 0}
          </span>
        </Row>
      )}

      <Row label="Rotation">
        <input
          type="number"
          value={zone.rotation}
          onChange={(e) => updateZone(zone.id, { rotation: Number(e.target.value) })}
          className={INPUT_CLASS}
        />
      </Row>
    </>
  );
}

// ---------------------------------------------------------------------------
// POI Inspector
// ---------------------------------------------------------------------------

function POIInspector({
  poi,
  updatePOI,
  zoneOptions,
}: {
  poi: NonNullable<ReturnType<typeof useStore.getState>['pois'][string]>;
  updatePOI: ReturnType<typeof useStore.getState>['updatePOI'];
  zoneOptions: { value: string; label: string }[];
}) {
  const props = poi.properties ?? {};

  return (
    <>
      <SectionHeader label="POI" />

      <Row label="Label">
        <input
          type="text"
          value={poi.label}
          onChange={(e) => updatePOI(poi.id, { label: e.target.value })}
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Type">
        <Select
          value={poi.type}
          options={POI_TYPE_OPTIONS}
          onChange={(v) => updatePOI(poi.id, { type: v as POIType })}
          className="w-full"
        />
      </Row>

      <Row label="Zone">
        <Select
          value={poi.zoneId ?? ''}
          options={zoneOptions}
          onChange={(v) => updatePOI(poi.id, { zoneId: v || null })}
          className="w-full"
        />
      </Row>

      <SectionHeader label="Position" />

      <Row label="X">
        <input
          type="number"
          value={Math.round(poi.position.x)}
          onChange={(e) =>
            updatePOI(poi.id, { position: { ...poi.position, x: Number(e.target.value) } })
          }
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Y">
        <input
          type="number"
          value={Math.round(poi.position.y)}
          onChange={(e) =>
            updatePOI(poi.id, { position: { ...poi.position, y: Number(e.target.value) } })
          }
          className={INPUT_CLASS}
        />
      </Row>

      <SectionHeader label="Properties" />

      <Row label="Difficulty">
        <input
          type="number"
          min={1}
          max={10}
          value={props.difficulty ?? ''}
          placeholder="1-10"
          onChange={(e) => {
            const val = e.target.value === '' ? undefined : Number(e.target.value);
            updatePOI(poi.id, { properties: { ...props, difficulty: val } });
          }}
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Trigger R.">
        <input
          type="number"
          min={0}
          value={props.triggerRadius ?? ''}
          placeholder="px"
          onChange={(e) => {
            const val = e.target.value === '' ? undefined : Number(e.target.value);
            updatePOI(poi.id, { properties: { ...props, triggerRadius: val } });
          }}
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Respawn">
        <input
          type="number"
          min={0}
          value={props.respawnTime ?? ''}
          placeholder="sec"
          onChange={(e) => {
            const val = e.target.value === '' ? undefined : Number(e.target.value);
            updatePOI(poi.id, { properties: { ...props, respawnTime: val } });
          }}
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Loot Table">
        <input
          type="text"
          value={props.lootTable ?? ''}
          placeholder="table_id"
          onChange={(e) => {
            const val = e.target.value || undefined;
            updatePOI(poi.id, { properties: { ...props, lootTable: val } });
          }}
          className={INPUT_CLASS}
        />
      </Row>
    </>
  );
}

// ---------------------------------------------------------------------------
// Route Inspector
// ---------------------------------------------------------------------------

function RouteInspector({
  route,
  updateRoute,
  zoneOptions,
  allRoutes,
}: {
  route: NonNullable<ReturnType<typeof useStore.getState>['routes'][string]>;
  updateRoute: ReturnType<typeof useStore.getState>['updateRoute'];
  zoneOptions: { value: string; label: string }[];
  allRoutes: Record<string, NonNullable<ReturnType<typeof useStore.getState>['routes'][string]>>;
}) {
  return (
    <>
      <SectionHeader label="Route" />

      <Row label="Label">
        <input
          type="text"
          value={route.label}
          onChange={(e) => updateRoute(route.id, { label: e.target.value })}
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Color">
        <div className="flex items-center gap-2 w-full">
          <input
            type="color"
            value={route.color || '#06B6D4'}
            onChange={(e) => updateRoute(route.id, { color: e.target.value })}
            className="w-7 h-7 rounded border border-border bg-background cursor-pointer shrink-0"
          />
          <span className="text-xs text-textMuted">{route.color || '#06B6D4'}</span>
        </div>
      </Row>

      <SectionHeader label="Connections" />

      <Row label="Source">
        {route.sourceRouteId ? (
          <div className="flex items-center gap-1.5 w-full">
            <span className="text-xs text-textMuted truncate flex-1">
              Route: {allRoutes[route.sourceRouteId]?.label ?? '?'}
            </span>
            <button
              onClick={() => updateRoute(route.id, { sourceRouteId: null })}
              className="text-[10px] text-red-400 hover:underline shrink-0"
            >
              Unlink
            </button>
          </div>
        ) : (
          <Select
            value={route.sourceZoneId ?? ''}
            options={zoneOptions}
            onChange={(v) => updateRoute(route.id, { sourceZoneId: v || null })}
            className="w-full"
          />
        )}
      </Row>

      <Row label="Target">
        {route.targetRouteId ? (
          <div className="flex items-center gap-1.5 w-full">
            <span className="text-xs text-textMuted truncate flex-1">
              Route: {allRoutes[route.targetRouteId]?.label ?? '?'}
            </span>
            <button
              onClick={() => updateRoute(route.id, { targetRouteId: null })}
              className="text-[10px] text-red-400 hover:underline shrink-0"
            >
              Unlink
            </button>
          </div>
        ) : (
          <Select
            value={route.targetZoneId ?? ''}
            options={zoneOptions}
            onChange={(v) => updateRoute(route.id, { targetZoneId: v || null })}
            className="w-full"
          />
        )}
      </Row>

      <SectionHeader label="Appearance" />

      <Row label="Animated">
        <input
          type="checkbox"
          checked={route.animated}
          onChange={(e) => updateRoute(route.id, { animated: e.target.checked })}
          className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
        />
      </Row>

      <Row label="Width">
        <input
          type="number"
          min={4}
          max={200}
          value={route.width ?? ''}
          placeholder="20"
          onChange={(e) => {
            const val = e.target.value === '' ? undefined : Number(e.target.value);
            updateRoute(route.id, { width: val });
          }}
          className={INPUT_CLASS}
        />
      </Row>

      <Row label="Terrain">
        <Select
          value={route.terrainType ?? ''}
          options={ROUTE_TERRAIN_OPTIONS}
          onChange={(v) => {
            if (v) {
              const terrain = v as RouteTerrainType;
              const defaults = ROUTE_TERRAIN_DEFAULTS[terrain];
              updateRoute(route.id, {
                terrainType: terrain,
                terrainCost: defaults.cost,
                movementSpeedMultiplier: defaults.speedMultiplier,
                color: ROUTE_TERRAIN_COLORS[terrain],
                ...(route.width == null && { width: 20 }),
              });
            } else {
              updateRoute(route.id, {
                terrainType: null,
                terrainCost: undefined,
                movementSpeedMultiplier: undefined,
              });
            }
          }}
          className="w-full"
        />
      </Row>

      {route.terrainType && (
        <>
          <SectionHeader label="Terrain Gameplay" />

          <Row label="Cost">
            <input
              type="number"
              min={0.1}
              step={0.5}
              value={route.terrainCost ?? ROUTE_TERRAIN_DEFAULTS[route.terrainType]?.cost ?? 1}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val > 0) updateRoute(route.id, { terrainCost: val });
              }}
              className={INPUT_CLASS}
            />
          </Row>

          <Row label="Speed">
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={route.movementSpeedMultiplier ?? ROUTE_TERRAIN_DEFAULTS[route.terrainType]?.speedMultiplier ?? 1}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val > 0) updateRoute(route.id, { movementSpeedMultiplier: val });
              }}
              className={INPUT_CLASS}
            />
          </Row>

          <div className="flex items-center gap-2 py-0.5 ml-[72px]">
            <div
              className="w-3 h-3 rounded-sm"
              style={{ background: ROUTE_TERRAIN_COLORS[route.terrainType] }}
            />
            <span className="text-[9px] text-textMuted">
              {ROUTE_TERRAIN_LABELS[route.terrainType]} — {(route.movementSpeedMultiplier ?? ROUTE_TERRAIN_DEFAULTS[route.terrainType]?.speedMultiplier ?? 1).toFixed(1)}x speed
            </span>
          </div>
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Shared sub-components
// ---------------------------------------------------------------------------

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="text-[10px] font-semibold uppercase tracking-wider text-textMuted mt-2 mb-1 first:mt-0">
      {label}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="text-xs text-textMuted w-16 shrink-0 text-right">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function AlignBtn({ label, title, onClick }: { label: string; title: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        'h-7 rounded border border-border bg-background',
        'text-[10px] font-mono text-textMuted',
        'hover:bg-white/10 hover:text-text transition-colors',
      )}
    >
      {label}
    </button>
  );
}
