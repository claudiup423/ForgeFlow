'use client';

import { useMemo } from 'react';
import { useStore } from '@/store';
import { Select } from '@/components/ui/Select';
import { POI_TYPES, ZONE_TYPES, ZONE_SHAPES, ROUTE_TERRAINS, ROUTE_TERRAIN_LABELS, type POIType, type ZoneType, type ZoneShape, type RouteTerrainType } from '@forgeflow/schemas';
import { cn } from '@/lib/cn';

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
  'text-sm text-text',
  'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50',
  'transition-colors duration-200',
);

export function POIPropertiesBar() {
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

  return (
    <div
      className={cn(
        'h-14 border-t border-border bg-panel/60',
        'flex items-center gap-4 px-4 overflow-x-auto',
      )}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {poi && <POIFields poi={poi} updatePOI={updatePOI} zoneOptions={zoneOptions} />}
      {zone && <ZoneFields zone={zone} updateZone={updateZone} />}
      {route && <RouteFields route={route} updateRoute={updateRoute} zoneOptions={zoneOptions} allRoutes={routes} />}
      {!poi && !zone && !route && (
        <span className="text-xs text-textMuted">Select a zone, POI, or route to edit properties</span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// POI fields
// ---------------------------------------------------------------------------

interface POIFieldsProps {
  poi: NonNullable<ReturnType<typeof useStore.getState>['pois'][string]>;
  updatePOI: ReturnType<typeof useStore.getState>['updatePOI'];
  zoneOptions: { value: string; label: string }[];
}

function POIFields({ poi, updatePOI, zoneOptions }: POIFieldsProps) {
  const props = poi.properties ?? {};

  return (
    <>
      <Field label="Label">
        <input
          type="text"
          value={poi.label}
          onChange={(e) => updatePOI(poi.id, { label: e.target.value })}
          className={cn(INPUT_CLASS, 'w-28')}
        />
      </Field>

      <Field label="Type">
        <Select
          value={poi.type}
          options={POI_TYPE_OPTIONS}
          onChange={(v) => updatePOI(poi.id, { type: v as POIType })}
          className="w-32"
        />
      </Field>

      <Field label="Zone">
        <Select
          value={poi.zoneId ?? ''}
          options={zoneOptions}
          onChange={(v) => updatePOI(poi.id, { zoneId: v || null })}
          className="w-32"
        />
      </Field>

      <Field label="Difficulty">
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
          className={cn(INPUT_CLASS, 'w-16')}
        />
      </Field>

      <Field label="Trigger R.">
        <input
          type="number"
          min={0}
          value={props.triggerRadius ?? ''}
          placeholder="px"
          onChange={(e) => {
            const val = e.target.value === '' ? undefined : Number(e.target.value);
            updatePOI(poi.id, { properties: { ...props, triggerRadius: val } });
          }}
          className={cn(INPUT_CLASS, 'w-16')}
        />
      </Field>

      <Field label="Respawn">
        <input
          type="number"
          min={0}
          value={props.respawnTime ?? ''}
          placeholder="sec"
          onChange={(e) => {
            const val = e.target.value === '' ? undefined : Number(e.target.value);
            updatePOI(poi.id, { properties: { ...props, respawnTime: val } });
          }}
          className={cn(INPUT_CLASS, 'w-16')}
        />
      </Field>

      <Field label="Loot Table">
        <input
          type="text"
          value={props.lootTable ?? ''}
          placeholder="table_id"
          onChange={(e) => {
            const val = e.target.value || undefined;
            updatePOI(poi.id, { properties: { ...props, lootTable: val } });
          }}
          className={cn(INPUT_CLASS, 'w-28')}
        />
      </Field>
    </>
  );
}

// ---------------------------------------------------------------------------
// Zone fields
// ---------------------------------------------------------------------------

interface ZoneFieldsProps {
  zone: NonNullable<ReturnType<typeof useStore.getState>['zones'][string]>;
  updateZone: ReturnType<typeof useStore.getState>['updateZone'];
}

function ZoneFields({ zone, updateZone }: ZoneFieldsProps) {
  const shape = zone.shape ?? 'rectangle';

  return (
    <>
      <Field label="Label">
        <input
          type="text"
          value={zone.label}
          onChange={(e) => updateZone(zone.id, { label: e.target.value })}
          className={cn(INPUT_CLASS, 'w-28')}
        />
      </Field>

      <Field label="Type">
        <Select
          value={zone.type}
          options={ZONE_TYPE_OPTIONS}
          onChange={(v) => updateZone(zone.id, { type: v as ZoneType })}
          className="w-28"
        />
      </Field>

      <Field label="Shape">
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
              // Convert to rectangle: use bounding box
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
              // polygon: create a default polygon from the bounding box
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
          className="w-28"
        />
      </Field>

      {shape === 'rectangle' && (
        <>
          <Field label="Width">
            <input
              type="number"
              min={1}
              value={zone.dimensions.width}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val > 0) updateZone(zone.id, { dimensions: { ...zone.dimensions, width: val } });
              }}
              className={cn(INPUT_CLASS, 'w-16')}
            />
          </Field>

          <Field label="Height">
            <input
              type="number"
              min={1}
              value={zone.dimensions.height}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val > 0) updateZone(zone.id, { dimensions: { ...zone.dimensions, height: val } });
              }}
              className={cn(INPUT_CLASS, 'w-16')}
            />
          </Field>
        </>
      )}

      {shape === 'circle' && (
        <Field label="Radius">
          <input
            type="number"
            min={1}
            value={zone.radius ?? zone.dimensions.width / 2}
            onChange={(e) => {
              const r = Number(e.target.value);
              if (r > 0) {
                updateZone(zone.id, {
                  radius: r,
                  dimensions: { width: r * 2, height: r * 2 },
                });
              }
            }}
            className={cn(INPUT_CLASS, 'w-16')}
          />
        </Field>
      )}

      {shape === 'polygon' && (
        <Field label="Vertices">
          <span className={cn(INPUT_CLASS, 'w-16 text-center pointer-events-none opacity-70')}>
            {zone.vertices?.length ?? 0}
          </span>
        </Field>
      )}

      <Field label="Rotation">
        <input
          type="number"
          value={zone.rotation}
          onChange={(e) => updateZone(zone.id, { rotation: Number(e.target.value) })}
          className={cn(INPUT_CLASS, 'w-16')}
        />
      </Field>
    </>
  );
}

// ---------------------------------------------------------------------------
// Route fields
// ---------------------------------------------------------------------------

interface RouteFieldsProps {
  route: NonNullable<ReturnType<typeof useStore.getState>['routes'][string]>;
  updateRoute: ReturnType<typeof useStore.getState>['updateRoute'];
  zoneOptions: { value: string; label: string }[];
  allRoutes: Record<string, NonNullable<ReturnType<typeof useStore.getState>['routes'][string]>>;
}

function RouteFields({ route, updateRoute, zoneOptions, allRoutes }: RouteFieldsProps) {
  return (
    <>
      <Field label="Label">
        <input
          type="text"
          value={route.label}
          onChange={(e) => updateRoute(route.id, { label: e.target.value })}
          className={cn(INPUT_CLASS, 'w-28')}
        />
      </Field>

      <Field label="Color">
        <input
          type="color"
          value={route.color || '#06B6D4'}
          onChange={(e) => updateRoute(route.id, { color: e.target.value })}
          className="w-8 h-7 rounded border border-border bg-background cursor-pointer"
        />
      </Field>

      <Field label="Source">
        {route.sourceRouteId ? (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-textMuted">
              Route: {allRoutes[route.sourceRouteId]?.label ?? '?'}
            </span>
            <button
              onClick={() => updateRoute(route.id, { sourceRouteId: null })}
              className="text-xs text-red-400 hover:underline"
            >
              Unlink
            </button>
          </div>
        ) : (
          <Select
            value={route.sourceZoneId ?? ''}
            options={zoneOptions}
            onChange={(v) => updateRoute(route.id, { sourceZoneId: v || null })}
            className="w-32"
          />
        )}
      </Field>

      <Field label="Target">
        {route.targetRouteId ? (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-textMuted">
              Route: {allRoutes[route.targetRouteId]?.label ?? '?'}
            </span>
            <button
              onClick={() => updateRoute(route.id, { targetRouteId: null })}
              className="text-xs text-red-400 hover:underline"
            >
              Unlink
            </button>
          </div>
        ) : (
          <Select
            value={route.targetZoneId ?? ''}
            options={zoneOptions}
            onChange={(v) => updateRoute(route.id, { targetZoneId: v || null })}
            className="w-32"
          />
        )}
      </Field>

      <Field label="Animated">
        <input
          type="checkbox"
          checked={route.animated}
          onChange={(e) => updateRoute(route.id, { animated: e.target.checked })}
          className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
        />
      </Field>

      <Field label="Width">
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
          className={cn(INPUT_CLASS, 'w-16')}
        />
      </Field>

      <Field label="Terrain">
        <Select
          value={route.terrainType ?? ''}
          options={ROUTE_TERRAIN_OPTIONS}
          onChange={(v) => {
            if (v) {
              const terrain = v as RouteTerrainType;
              // Auto-set width to 20 when selecting a terrain and width is unset
              updateRoute(route.id, {
                terrainType: terrain,
                ...(route.width == null && { width: 20 }),
              });
            } else {
              // Clear terrain
              updateRoute(route.id, { terrainType: null });
            }
          }}
          className="w-32"
        />
      </Field>
    </>
  );
}

// ---------------------------------------------------------------------------
// Shared field wrapper
// ---------------------------------------------------------------------------

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <span className="text-xs text-textMuted whitespace-nowrap">{label}</span>
      {children}
    </div>
  );
}
