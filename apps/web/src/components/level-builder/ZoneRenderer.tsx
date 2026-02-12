'use client';

import { useCallback, useMemo, type MouseEvent as ReactMouseEvent } from 'react';
import type { Zone } from '@forgeflow/schemas';
import { ZONE_COLORS } from '@forgeflow/schemas';
import { getZoneCenter } from './zoneGeometry';

// ---------------------------------------------------------------------------
// Zone type label icons (simple SVG text symbols)
// ---------------------------------------------------------------------------

const ZONE_ICONS: Record<Zone['type'], string> = {
  spawn: '\u25B2',   // triangle up
  combat: '\u2694',  // crossed swords
  boss: '\u2620',    // skull and crossbones
  puzzle: '\u2699',  // gear
  loot: '\u2666',    // diamond
  safe: '\u2665',    // heart
  water: '\u2248',   // approximately equal (waves)
  volcano: '\u2668', // hot springs (volcanic)
  canyon: '\u2229',  // intersection (ravine)
  glacier: '\u2744', // snowflake
  swamp: '\u2663',   // club (marsh)
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ZoneRendererProps {
  zone: Zone;
  isSelected: boolean;
  isHovered: boolean;
  showLabel: boolean;
  zoom: number;
  onSelect: (id: string, shiftKey: boolean, clientX?: number, clientY?: number) => void;
  onHover: (id: string | null) => void;
  onMoveStart: (id: string, startX: number, startY: number) => void;
  onResizeStart: (id: string, handle: ResizeHandle, startX: number, startY: number) => void;
  onContextMenu?: (id: string, entityType: 'zone' | 'poi' | 'route', screenX: number, screenY: number) => void;
}

export type ResizeHandle =
  | 'nw' | 'n' | 'ne'
  | 'w'  |       'e'
  | 'sw' | 's' | 'se'
  | `vertex-${number}`;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ZoneRenderer({
  zone,
  isSelected,
  isHovered,
  showLabel,
  zoom,
  onSelect,
  onHover,
  onMoveStart,
  onResizeStart,
  onContextMenu,
}: ZoneRendererProps) {
  const color = ZONE_COLORS[zone.type];
  const icon = ZONE_ICONS[zone.type];
  const shape = zone.shape ?? 'rectangle';

  const { x, y } = zone.position;
  const { width, height } = zone.dimensions;

  // Unique filter id per zone for the selection glow
  const glowFilterId = `zone-glow-${zone.id}`;

  // Handle size scales inversely with zoom so they stay visually consistent
  const handleSize = Math.max(6, 8 / zoom);
  const halfHandle = handleSize / 2;

  // ---- Shape-specific resize handles ----

  const handles = useMemo<{ key: ResizeHandle; cx: number; cy: number; cursor: string }[]>(() => {
    if (shape === 'circle') {
      const r = zone.radius ?? width / 2;
      // 4 cardinal handles at perimeter, relative to (0,0) since circle group translates to center
      return [
        { key: 'n', cx: 0, cy: -r, cursor: 'ns-resize' },
        { key: 'e', cx: r, cy: 0, cursor: 'ew-resize' },
        { key: 's', cx: 0, cy: r, cursor: 'ns-resize' },
        { key: 'w', cx: -r, cy: 0, cursor: 'ew-resize' },
      ];
    }

    if (shape === 'polygon' && zone.vertices && zone.vertices.length >= 3) {
      return zone.vertices.map((v, i) => ({
        key: `vertex-${i}` as ResizeHandle,
        cx: v.x,
        cy: v.y,
        cursor: 'crosshair',
      }));
    }

    // Rectangle: 8 directional handles
    return [
      { key: 'nw', cx: 0, cy: 0, cursor: 'nwse-resize' },
      { key: 'n', cx: width / 2, cy: 0, cursor: 'ns-resize' },
      { key: 'ne', cx: width, cy: 0, cursor: 'nesw-resize' },
      { key: 'w', cx: 0, cy: height / 2, cursor: 'ew-resize' },
      { key: 'e', cx: width, cy: height / 2, cursor: 'ew-resize' },
      { key: 'sw', cx: 0, cy: height, cursor: 'nesw-resize' },
      { key: 's', cx: width / 2, cy: height, cursor: 'ns-resize' },
      { key: 'se', cx: width, cy: height, cursor: 'nwse-resize' },
    ];
  }, [shape, width, height, zone.radius, zone.vertices]);

  // ---- Event handlers ----

  const handleMouseDown = useCallback(
    (e: ReactMouseEvent<SVGGElement>) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      onSelect(zone.id, e.shiftKey, e.clientX, e.clientY);
      onMoveStart(zone.id, e.clientX, e.clientY);
    },
    [zone.id, onSelect, onMoveStart],
  );

  const handleResizeMouseDown = useCallback(
    (handle: ResizeHandle, e: ReactMouseEvent<SVGRectElement>) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      onSelect(zone.id, false, e.clientX, e.clientY);
      onResizeStart(zone.id, handle, e.clientX, e.clientY);
    },
    [zone.id, onSelect, onResizeStart],
  );

  const handleMouseEnter = useCallback(() => onHover(zone.id), [zone.id, onHover]);
  const handleMouseLeave = useCallback(() => onHover(null), [onHover]);

  // ---- Center computation ----
  const center = getZoneCenter(zone);
  // Center relative to the group's translate origin
  const localCenterX = center.x - x;
  const localCenterY = center.y - y;

  // Font size that scales reasonably
  const labelFontSize = Math.max(10, Math.min(14, width / 8));
  const iconFontSize = Math.max(16, Math.min(28, Math.min(width, height) / 4));

  // ---- Shape body + hover overlay ----
  const renderShapeBody = () => {
    const fillOpacity = isHovered ? 0.28 : 0.2;
    const strokeColor = isSelected ? '#3B82F6' : color;
    const strokeW = isSelected ? 2.5 : 1.5;
    const strokeOp = isSelected ? 1 : 0.7;
    const filter = isSelected ? `url(#${glowFilterId})` : undefined;

    if (shape === 'circle') {
      const r = zone.radius ?? width / 2;
      return (
        <>
          <circle
            cx={0}
            cy={0}
            r={r}
            fill={color}
            fillOpacity={fillOpacity}
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeOpacity={strokeOp}
            filter={filter}
            style={{ transition: 'fill-opacity 0.15s, stroke 0.15s' }}
          />
          {isHovered && !isSelected && (
            <circle
              cx={0}
              cy={0}
              r={r}
              fill="white"
              fillOpacity={0.05}
              stroke="white"
              strokeWidth={1}
              strokeOpacity={0.2}
              pointerEvents="none"
            />
          )}
        </>
      );
    }

    if (shape === 'polygon' && zone.vertices && zone.vertices.length >= 3) {
      const pointsStr = zone.vertices.map((v) => `${v.x},${v.y}`).join(' ');
      return (
        <>
          <polygon
            points={pointsStr}
            fill={color}
            fillOpacity={fillOpacity}
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeOpacity={strokeOp}
            strokeLinejoin="round"
            filter={filter}
            style={{ transition: 'fill-opacity 0.15s, stroke 0.15s' }}
          />
          {isHovered && !isSelected && (
            <polygon
              points={pointsStr}
              fill="white"
              fillOpacity={0.05}
              stroke="white"
              strokeWidth={1}
              strokeOpacity={0.2}
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}
        </>
      );
    }

    // Rectangle
    return (
      <>
        <rect
          x={0}
          y={0}
          width={width}
          height={height}
          rx={6}
          ry={6}
          fill={color}
          fillOpacity={fillOpacity}
          stroke={strokeColor}
          strokeWidth={strokeW}
          strokeOpacity={strokeOp}
          filter={filter}
          style={{ transition: 'fill-opacity 0.15s, stroke 0.15s' }}
        />
        {isHovered && !isSelected && (
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            rx={6}
            ry={6}
            fill="white"
            fillOpacity={0.05}
            stroke="white"
            strokeWidth={1}
            strokeOpacity={0.2}
            pointerEvents="none"
          />
        )}
      </>
    );
  };

  // ---- Badge position ----
  // For circle: top-left of bounding box relative to center
  const badgeX = shape === 'circle' ? -(zone.radius ?? width / 2) + 4 : 4;
  const badgeY = shape === 'circle' ? -(zone.radius ?? height / 2) + 4 : 4;

  // ---- Rotation pivot ----
  const rotationTransform = zone.rotation
    ? ` rotate(${zone.rotation}, ${localCenterX}, ${localCenterY})`
    : '';

  return (
    <g
      transform={`translate(${x}, ${y})${rotationTransform}`}
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu?.(zone.id, 'zone', e.clientX, e.clientY);
      }}
      style={{ cursor: 'move' }}
    >
      {/* Selection glow filter */}
      {isSelected && (
        <defs>
          <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feFlood floodColor="#3B82F6" floodOpacity="0.6" result="color" />
            <feComposite in="color" in2="blur" operator="in" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      )}

      {/* Zone body (shape-aware) */}
      {renderShapeBody()}

      {/* Zone type icon in center */}
      <text
        x={localCenterX}
        y={localCenterY - (showLabel ? labelFontSize * 0.4 : 0)}
        textAnchor="middle"
        dominantBaseline="central"
        fill={color}
        fillOpacity={0.8}
        fontSize={iconFontSize}
        pointerEvents="none"
        style={{ userSelect: 'none' }}
      >
        {icon}
      </text>

      {/* Label */}
      {showLabel && (
        <text
          x={localCenterX}
          y={localCenterY + iconFontSize * 0.5 + 4}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#E5E7EB"
          fontSize={labelFontSize}
          fontFamily="system-ui, sans-serif"
          fontWeight={500}
          pointerEvents="none"
          style={{ userSelect: 'none' }}
        >
          {zone.label}
        </text>
      )}

      {/* Zone type badge */}
      <rect
        x={badgeX}
        y={badgeY}
        width={zone.type.length * 7 + 12}
        height={16}
        rx={3}
        fill={color}
        fillOpacity={0.35}
        pointerEvents="none"
      />
      <text
        x={badgeX + 6}
        y={badgeY + 10}
        fill={color}
        fontSize={9}
        fontFamily="system-ui, sans-serif"
        fontWeight={600}
        pointerEvents="none"
        style={{ userSelect: 'none', textTransform: 'uppercase' }}
      >
        {zone.type}
      </text>

      {/* Resize handles (only when selected) */}
      {isSelected &&
        handles.map((h) => (
          <rect
            key={h.key}
            x={h.cx - halfHandle}
            y={h.cy - halfHandle}
            width={handleSize}
            height={handleSize}
            rx={1.5}
            fill="#3B82F6"
            stroke="#1E3A5F"
            strokeWidth={1}
            style={{ cursor: h.cursor }}
            onMouseDown={(e) => handleResizeMouseDown(h.key, e)}
          />
        ))}
    </g>
  );
}
