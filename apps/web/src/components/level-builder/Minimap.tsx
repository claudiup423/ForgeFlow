'use client';

import { useMemo, useCallback, useRef } from 'react';
import { useStore } from '@/store';
import {
  computeMinimapBounds,
  worldToMinimap,
  computeMinimapViewport,
  minimapToWorld,
} from '@/lib/minimap';
import { ZONE_COLORS } from '@forgeflow/schemas';

const MINIMAP_SIZE = 180;

export function Minimap() {
  const zones = useStore((s) => s.zones);
  const pois = useStore((s) => s.pois);
  const zoom = useStore((s) => s.zoom);
  const panOffset = useStore((s) => s.panOffset);
  const setPanOffset = useStore((s) => s.setPanOffset);
  const containerRef = useRef<HTMLDivElement>(null);

  const zoneList = useMemo(() => Object.values(zones), [zones]);
  const poiList = useMemo(() => Object.values(pois), [pois]);

  const entities = useMemo(
    () =>
      zoneList.map((z) => ({
        x: z.position.x,
        y: z.position.y,
        width: z.dimensions.width,
        height: z.dimensions.height,
        type: z.type,
        id: z.id,
      })),
    [zoneList],
  );

  const bounds = useMemo(
    () => computeMinimapBounds(entities, MINIMAP_SIZE),
    [entities],
  );

  const viewport = useMemo(
    () => computeMinimapViewport(1920, 1080, zoom, panOffset, bounds),
    [zoom, panOffset, bounds],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const mapX = e.clientX - rect.left;
      const mapY = e.clientY - rect.top;
      const worldPt = minimapToWorld(mapX, mapY, bounds);

      // Center the viewport on the clicked world point
      setPanOffset({
        x: -(worldPt.x * zoom - 960),
        y: -(worldPt.y * zoom - 540),
      });
    },
    [bounds, zoom, setPanOffset],
  );

  if (zoneList.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="absolute bottom-4 left-4 bg-background/90 border border-border rounded-lg shadow-lg overflow-hidden cursor-crosshair"
      style={{ width: bounds.mapWidth, height: bounds.mapHeight }}
      onClick={handleClick}
    >
      {/* Zone blocks */}
      <svg width={bounds.mapWidth} height={bounds.mapHeight} className="absolute inset-0">
        {entities.map((entity) => {
          const pos = worldToMinimap(entity.x, entity.y, bounds);
          const w = entity.width * bounds.scale;
          const h = entity.height * bounds.scale;
          const color = ZONE_COLORS[entity.type as keyof typeof ZONE_COLORS] ?? '#6B7280';
          return (
            <rect
              key={entity.id}
              x={pos.x}
              y={pos.y}
              width={Math.max(w, 2)}
              height={Math.max(h, 2)}
              fill={color}
              opacity={0.6}
              rx={1}
            />
          );
        })}

        {/* POI dots */}
        {poiList.map((poi) => {
          const pos = worldToMinimap(poi.position.x, poi.position.y, bounds);
          return (
            <circle
              key={poi.id}
              cx={pos.x}
              cy={pos.y}
              r={1.5}
              fill="#FBBF24"
              opacity={0.8}
            />
          );
        })}

        {/* Viewport rectangle */}
        <rect
          x={viewport.x}
          y={viewport.y}
          width={viewport.width}
          height={viewport.height}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={1}
          strokeOpacity={0.6}
          rx={1}
        />
      </svg>

      {/* Zoom indicator */}
      <div className="absolute bottom-1 right-1 text-[8px] text-textMuted bg-background/80 px-1 rounded">
        {Math.round(zoom * 100)}%
      </div>
    </div>
  );
}
