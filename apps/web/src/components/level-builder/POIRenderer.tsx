'use client';

import { useCallback, type MouseEvent as ReactMouseEvent } from 'react';
import type { POI } from '@forgeflow/schemas';
import { POI_COLORS } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// POI type icons (simple text labels)
// ---------------------------------------------------------------------------

const POI_ICONS: Record<POI['type'], string> = {
  enemy_spawn: '\u2694', // crossed swords
  trap: '\u26A0',        // warning
  chest: '\u2666',       // diamond
  objective: '\u2691',   // flag
  wall: '\u2588',        // full block
  cover: '\u2591',       // light shade
};

const POI_LABELS: Record<POI['type'], string> = {
  enemy_spawn: 'Enemy',
  trap: 'Trap',
  chest: 'Chest',
  objective: 'Obj',
  wall: 'Wall',
  cover: 'Cover',
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface POIRendererProps {
  poi: POI;
  isSelected: boolean;
  isHovered: boolean;
  showLabel: boolean;
  zoom: number;
  onSelect: (id: string, shiftKey: boolean) => void;
  onHover: (id: string | null) => void;
  onMoveStart: (id: string, startX: number, startY: number) => void;
  onContextMenu?: (id: string, entityType: 'zone' | 'poi' | 'route', screenX: number, screenY: number) => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const POI_RADIUS = 16;

export function POIRenderer({
  poi,
  isSelected,
  isHovered,
  showLabel,
  zoom,
  onSelect,
  onHover,
  onMoveStart,
  onContextMenu,
}: POIRendererProps) {
  const color = POI_COLORS[poi.type];
  const icon = POI_ICONS[poi.type];
  const typeLabel = POI_LABELS[poi.type];

  const { x, y } = poi.position;
  const glowFilterId = `poi-glow-${poi.id}`;

  // Visual radius adjusts slightly for hover
  const visualRadius = isHovered ? POI_RADIUS + 2 : POI_RADIUS;

  const handleMouseDown = useCallback(
    (e: ReactMouseEvent<SVGGElement>) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      onSelect(poi.id, e.shiftKey);
      onMoveStart(poi.id, e.clientX, e.clientY);
    },
    [poi.id, onSelect, onMoveStart],
  );

  const handleMouseEnter = useCallback(() => onHover(poi.id), [poi.id, onHover]);
  const handleMouseLeave = useCallback(() => onHover(null), [onHover]);

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu?.(poi.id, 'poi', e.clientX, e.clientY);
      }}
      style={{ cursor: 'grab' }}
    >
      {/* Selection glow filter */}
      {isSelected && (
        <defs>
          <filter id={glowFilterId} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feFlood floodColor="#3B82F6" floodOpacity="0.7" result="color" />
            <feComposite in="color" in2="blur" operator="in" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      )}

      {/* Outer ring for selection */}
      {isSelected && (
        <circle
          cx={0}
          cy={0}
          r={POI_RADIUS + 5}
          fill="none"
          stroke="#3B82F6"
          strokeWidth={2}
          strokeDasharray="4 2"
          opacity={0.8}
        >
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 0 0"
            to="360 0 0"
            dur="8s"
            repeatCount="indefinite"
          />
        </circle>
      )}

      {/* Hover ring */}
      {isHovered && !isSelected && (
        <circle
          cx={0}
          cy={0}
          r={POI_RADIUS + 4}
          fill="none"
          stroke="white"
          strokeWidth={1}
          opacity={0.3}
        />
      )}

      {/* Background circle */}
      <circle
        cx={0}
        cy={0}
        r={visualRadius}
        fill={color}
        fillOpacity={0.25}
        stroke={isSelected ? '#3B82F6' : color}
        strokeWidth={isSelected ? 2.5 : 1.5}
        filter={isSelected ? `url(#${glowFilterId})` : undefined}
        style={{ transition: 'r 0.15s, fill-opacity 0.15s' }}
      />

      {/* Inner filled circle */}
      <circle
        cx={0}
        cy={0}
        r={POI_RADIUS * 0.55}
        fill={color}
        fillOpacity={0.6}
        pointerEvents="none"
      />

      {/* Icon */}
      <text
        x={0}
        y={1}
        textAnchor="middle"
        dominantBaseline="central"
        fill="white"
        fontSize={12}
        fontFamily="system-ui, sans-serif"
        fontWeight={700}
        pointerEvents="none"
        style={{ userSelect: 'none' }}
      >
        {icon}
      </text>

      {/* Label below */}
      {showLabel && (
        <text
          x={0}
          y={POI_RADIUS + 14}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#E5E7EB"
          fontSize={10}
          fontFamily="system-ui, sans-serif"
          fontWeight={500}
          pointerEvents="none"
          style={{ userSelect: 'none' }}
        >
          {poi.label || typeLabel}
        </text>
      )}
    </g>
  );
}
