'use client';

import { useMemo } from 'react';
import type { Route, RoutePoint, Zone, RouteTerrainType } from '@forgeflow/schemas';
import { ROUTE_TERRAIN_COLORS } from '@forgeflow/schemas';
import { resolvePoints, buildPathD } from './routeGeometry';

// ---------------------------------------------------------------------------
// Terrain-specific animation config
// ---------------------------------------------------------------------------

interface TerrainAnimationConfig {
  dashColor: string;
  dashPattern: [number, number];
  speed: number;
  direction: 'forward' | 'reverse' | 'none';
  dashOpacity: number;
  secondaryLayer?: {
    color: string;
    dashPattern: [number, number];
    speed: number;
    direction: 'forward' | 'reverse';
    opacity: number;
  };
  glowPulse?: boolean;
  bridgeRails?: boolean;
}

const TERRAIN_ANIMATION_CONFIG: Record<RouteTerrainType, TerrainAnimationConfig> = {
  road:       { dashColor: 'white',   dashPattern: [8, 12], speed: 1.5, direction: 'forward', dashOpacity: 0.4 },
  river:      { dashColor: '#bfdbfe', dashPattern: [12, 8], speed: 1.0, direction: 'forward', dashOpacity: 0.5,
                secondaryLayer: { color: 'white', dashPattern: [4, 16], speed: 1.4, direction: 'forward', opacity: 0.25 } },
  lava_flow:  { dashColor: '#FDE047', dashPattern: [6, 10], speed: 2.0, direction: 'forward', dashOpacity: 0.5, glowPulse: true },
  bridge:     { dashColor: '#D4A574', dashPattern: [4, 8],  speed: 0,   direction: 'none',    dashOpacity: 0.5, bridgeRails: true },
  ice:        { dashColor: 'white',   dashPattern: [3, 18], speed: 0.8, direction: 'forward', dashOpacity: 0.5,
                secondaryLayer: { color: '#bfdbfe', dashPattern: [2, 20], speed: 0.6, direction: 'reverse', opacity: 0.3 } },
  swamp_path: { dashColor: '#BEF264', dashPattern: [5, 15], speed: 3.0, direction: 'forward', dashOpacity: 0.35 },
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface RouteRendererProps {
  route: Route;
  isSelected: boolean;
  isHovered: boolean;
  /** All zones keyed by id – used to compute endpoints from zone centers */
  zones: Record<string, Zone>;
  /** Called when the route line is clicked */
  onSelect?: (id: string, shiftKey: boolean, clientX?: number, clientY?: number) => void;
  /** Called on hover enter/leave */
  onHover?: (id: string | null) => void;
  /** Called when user starts dragging a route endpoint */
  onEndpointDragStart?: (
    routeId: string,
    endpointIndex: number,
    clientX: number,
    clientY: number,
  ) => void;
  onContextMenu?: (id: string, entityType: 'zone' | 'poi' | 'route', screenX: number, screenY: number) => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function RouteRenderer({
  route,
  isSelected,
  isHovered,
  zones,
  onSelect,
  onHover,
  onEndpointDragStart,
  onContextMenu,
}: RouteRendererProps) {
  // Resolve points from zone centers when linked
  const resolvedPoints = useMemo(
    () => resolvePoints(route, zones),
    [route, zones],
  );

  const pathD = useMemo(() => buildPathD(resolvedPoints), [resolvedPoints]);

  // Ribbon mode: active when width or terrainType is set
  const isRibbon = route.width != null || route.terrainType != null;
  const ribbonWidth = route.width ?? 20;

  // Effective color: terrain color overrides route.color when terrainType is set
  const effectiveColor = route.terrainType
    ? ROUTE_TERRAIN_COLORS[route.terrainType]
    : route.color || '#06B6D4';

  const glowFilterId = `route-glow-${route.id}`;
  const arrowMarkerId = `route-arrow-${route.id}`;

  if (resolvedPoints.length < 2) return null;

  const firstPoint = resolvedPoints[0];
  const lastPoint = resolvedPoints[resolvedPoints.length - 1];

  // Scale factors for ribbon mode
  const endpointRadius = isRibbon ? Math.max(6, ribbonWidth * 0.3) : undefined;
  const dashScale = isRibbon ? ribbonWidth / 20 : 1;

  return (
    <g>
      {/* Definitions: glow filter + arrow marker */}
      <defs>
        {/* Glow filter */}
        <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation={isRibbon ? ribbonWidth * 0.2 : 3.5} result="blur" />
          <feFlood floodColor={effectiveColor} floodOpacity="0.5" result="color" />
          <feComposite in="color" in2="blur" operator="in" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Arrow marker */}
        <marker
          id={arrowMarkerId}
          markerWidth="10"
          markerHeight="8"
          refX="9"
          refY="4"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path
            d="M 0 0 L 10 4 L 0 8 Z"
            fill={effectiveColor}
            fillOpacity={0.9}
          />
        </marker>

        {/* Lava glow filter (pulsing orange overlay) */}
        {route.terrainType === 'lava_flow' && route.animated && (
          <filter id={`lava-glow-${route.id}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={ribbonWidth * 0.25} result="blur" />
            <feFlood floodColor="#F97316" result="color">
              <animate
                attributeName="flood-opacity"
                values="0.3;0.7;0.3"
                dur="2s"
                repeatCount="indefinite"
              />
            </feFlood>
            <feComposite in="color" in2="blur" operator="in" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>

      {/* Wider transparent hit area for interaction */}
      <path
        d={pathD}
        fill="none"
        stroke="transparent"
        strokeWidth={isRibbon ? ribbonWidth + 10 : 16}
        strokeLinecap="round"
        strokeLinejoin="round"
        pointerEvents="stroke"
        style={{ cursor: 'pointer' }}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          onSelect?.(route.id, e.shiftKey, e.clientX, e.clientY);
        }}
        onMouseEnter={() => onHover?.(route.id)}
        onMouseLeave={() => onHover?.(null)}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onContextMenu?.(route.id, 'route', e.clientX, e.clientY);
        }}
      />

      {/* Dark edge path (ribbon only) – gives depth */}
      {isRibbon && (
        <path
          d={pathD}
          fill="none"
          stroke="black"
          strokeWidth={ribbonWidth + 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.3}
          pointerEvents="none"
        />
      )}

      {/* Glow background layer */}
      <path
        d={pathD}
        fill="none"
        stroke={effectiveColor}
        strokeWidth={isRibbon
          ? ribbonWidth + 4
          : isSelected ? 5 : isHovered ? 4 : 3}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={0.15}
        filter={`url(#${glowFilterId})`}
        pointerEvents="none"
      />

      {/* Main route path */}
      <path
        d={pathD}
        fill="none"
        stroke={isSelected ? '#3B82F6' : effectiveColor}
        strokeWidth={isRibbon
          ? ribbonWidth
          : isSelected ? 3 : isHovered ? 2.5 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={isSelected ? 1 : 0.85}
        markerEnd={isRibbon ? undefined : `url(#${arrowMarkerId})`}
        pointerEvents="none"
        style={{ transition: 'stroke-width 0.15s, stroke 0.15s' }}
      />

      {/* Animated dashes overlay — terrain-specific */}
      {route.animated && (() => {
        const cfg = TERRAIN_ANIMATION_CONFIG[route.terrainType ?? 'road'];
        const totalDash = (cfg.dashPattern[0] + cfg.dashPattern[1]) * dashScale;
        return (
          <>
            {/* Primary dash layer */}
            <path
              d={pathD}
              fill="none"
              stroke={cfg.dashColor}
              strokeWidth={1.5 * dashScale}
              strokeLinecap="round"
              strokeDasharray={`${cfg.dashPattern[0] * dashScale} ${cfg.dashPattern[1] * dashScale}`}
              strokeOpacity={cfg.dashOpacity}
              pointerEvents="none"
              filter={cfg.glowPulse ? `url(#lava-glow-${route.id})` : undefined}
            >
              {cfg.speed > 0 && (
                <animate
                  attributeName="stroke-dashoffset"
                  from={cfg.direction === 'reverse' ? `${-totalDash * 2}` : '0'}
                  to={cfg.direction === 'reverse' ? '0' : `${-totalDash * 2}`}
                  dur={`${cfg.speed}s`}
                  repeatCount="indefinite"
                />
              )}
            </path>

            {/* Secondary dash layer (river waves, ice sparkles) */}
            {cfg.secondaryLayer && (
              <path
                d={pathD}
                fill="none"
                stroke={cfg.secondaryLayer.color}
                strokeWidth={1 * dashScale}
                strokeLinecap="round"
                strokeDasharray={`${cfg.secondaryLayer.dashPattern[0] * dashScale} ${cfg.secondaryLayer.dashPattern[1] * dashScale}`}
                strokeOpacity={cfg.secondaryLayer.opacity}
                pointerEvents="none"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from={cfg.secondaryLayer.direction === 'reverse'
                    ? `${-(cfg.secondaryLayer.dashPattern[0] + cfg.secondaryLayer.dashPattern[1]) * dashScale * 2}`
                    : '0'}
                  to={cfg.secondaryLayer.direction === 'reverse'
                    ? '0'
                    : `${-(cfg.secondaryLayer.dashPattern[0] + cfg.secondaryLayer.dashPattern[1]) * dashScale * 2}`}
                  dur={`${cfg.secondaryLayer.speed}s`}
                  repeatCount="indefinite"
                />
              </path>
            )}
          </>
        );
      })()}

      {/* Bridge visual treatment: deck planks + side rails */}
      {route.terrainType === 'bridge' && isRibbon && (
        <>
          {/* Deck planks */}
          <path
            d={pathD}
            fill="none"
            stroke="#D4A574"
            strokeWidth={ribbonWidth * 0.9}
            strokeLinecap="butt"
            strokeDasharray={`${3 * dashScale} ${5 * dashScale}`}
            strokeOpacity={0.3}
            pointerEvents="none"
          />
          {/* Left rail */}
          <path
            d={pathD}
            fill="none"
            stroke="#8B6914"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeOpacity={0.7}
            pointerEvents="none"
            style={{ transform: `translateY(${-(ribbonWidth / 2 + 1)}px)` }}
          />
          {/* Right rail */}
          <path
            d={pathD}
            fill="none"
            stroke="#8B6914"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeOpacity={0.7}
            pointerEvents="none"
            style={{ transform: `translateY(${ribbonWidth / 2 + 1}px)` }}
          />
        </>
      )}

      {/* Route point dots (middle points – non-interactive) */}
      {resolvedPoints.slice(1, -1).map((pt, idx) => (
        <circle
          key={idx + 1}
          cx={pt.position.x}
          cy={pt.position.y}
          r={isRibbon ? (endpointRadius! * 0.7) : isSelected ? 5 : 3}
          fill={isSelected ? '#3B82F6' : effectiveColor}
          fillOpacity={0.8}
          stroke={isSelected ? '#1E3A5F' : 'none'}
          strokeWidth={1}
          pointerEvents="none"
        />
      ))}

      {/* Interactive endpoint: first point (source) */}
      <circle
        cx={firstPoint.position.x}
        cy={firstPoint.position.y}
        r={isRibbon ? endpointRadius! : isSelected ? 6 : 4}
        fill={isSelected ? '#3B82F6' : effectiveColor}
        fillOpacity={0.9}
        stroke={isSelected ? '#1E3A5F' : 'rgba(255,255,255,0.3)'}
        strokeWidth={1.5}
        pointerEvents="all"
        style={{ cursor: 'grab' }}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          onEndpointDragStart?.(route.id, 0, e.clientX, e.clientY);
        }}
      />

      {/* Interactive endpoint: last point (target) */}
      <circle
        cx={lastPoint.position.x}
        cy={lastPoint.position.y}
        r={isRibbon ? endpointRadius! : isSelected ? 6 : 4}
        fill={isSelected ? '#3B82F6' : effectiveColor}
        fillOpacity={0.9}
        stroke={isSelected ? '#1E3A5F' : 'rgba(255,255,255,0.3)'}
        strokeWidth={1.5}
        pointerEvents="all"
        style={{ cursor: 'grab' }}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          onEndpointDragStart?.(
            route.id,
            resolvedPoints.length - 1,
            e.clientX,
            e.clientY,
          );
        }}
      />

      {/* Route-link diamond indicator: source */}
      {route.sourceRouteId && (
        <path
          d="M 0 -5 L 5 0 L 0 5 L -5 0 Z"
          transform={`translate(${firstPoint.position.x},${firstPoint.position.y})`}
          fill="none"
          stroke={effectiveColor}
          strokeWidth={1.5}
          strokeOpacity={0.7}
          pointerEvents="none"
        />
      )}

      {/* Route-link diamond indicator: target */}
      {route.targetRouteId && (
        <path
          d="M 0 -5 L 5 0 L 0 5 L -5 0 Z"
          transform={`translate(${lastPoint.position.x},${lastPoint.position.y})`}
          fill="none"
          stroke={effectiveColor}
          strokeWidth={1.5}
          strokeOpacity={0.7}
          pointerEvents="none"
        />
      )}

      {/* Selection highlight for route points */}
      {isSelected &&
        resolvedPoints.map((pt, idx) => (
          <circle
            key={`sel-${idx}`}
            cx={pt.position.x}
            cy={pt.position.y}
            r={isRibbon ? endpointRadius! + 3 : 8}
            fill="none"
            stroke="#3B82F6"
            strokeWidth={1.5}
            strokeDasharray="3 2"
            strokeOpacity={0.5}
            pointerEvents="none"
          />
        ))}

      {/* Route label at midpoint of segment */}
      {route.label && resolvedPoints.length >= 2 && (() => {
        const midSegIdx = Math.floor((resolvedPoints.length - 1) / 2);
        const a = resolvedPoints[midSegIdx].position;
        const b = resolvedPoints[midSegIdx + 1].position;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        return (
          <text
            x={mx}
            y={my - (isRibbon ? ribbonWidth / 2 + 8 : 12)}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#E5E7EB"
            fontSize={10}
            fontFamily="system-ui, sans-serif"
            fontWeight={500}
            pointerEvents="none"
            style={{ userSelect: 'none' }}
          >
            {route.label}
          </text>
        );
      })()}
    </g>
  );
}
