/**
 * Canvas interaction types — extracted from Canvas2D for reusability.
 * No functional changes.
 */

import type { ZoneShape, Vector2 } from '@forgeflow/schemas';
import type { ResizeHandle } from './ZoneRenderer';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4.0;
export const ZOOM_SENSITIVITY = 0.001;
export const DEFAULT_ZONE_WIDTH = 200;
export const DEFAULT_ZONE_HEIGHT = 150;
export const DEFAULT_CIRCLE_RADIUS = 75;

// ---------------------------------------------------------------------------
// Interaction state types
// ---------------------------------------------------------------------------

export interface DragState {
  type: 'move';
  entityId: string;
  entityType: 'zone' | 'poi';
  startClientX: number;
  startClientY: number;
  startEntityX: number;
  startEntityY: number;
  initialPositions: Record<string, { x: number; y: number }>;
}

export interface ResizeState {
  type: 'resize';
  zoneId: string;
  handle: ResizeHandle;
  zoneShape: ZoneShape;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  startRadius?: number;
  startVertices?: Vector2[];
}

export interface PanState {
  type: 'pan';
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
}

export interface RouteEndpointDragState {
  type: 'route-endpoint';
  routeId: string;
  endpointIndex: number;
  startClientX: number;
  startClientY: number;
  startWorldX: number;
  startWorldY: number;
}

export interface MarqueeState {
  type: 'marquee';
  startWorldX: number;
  startWorldY: number;
  startClientX: number;
  startClientY: number;
  additive: boolean;
}

export type InteractionState = DragState | ResizeState | PanState | RouteEndpointDragState | MarqueeState | null;

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

/** Convert screen coordinates to SVG world coordinates. */
export function screenToWorld(
  clientX: number,
  clientY: number,
  svgRect: DOMRect,
  zoom: number,
  panOffset: { x: number; y: number },
): { x: number; y: number } {
  return {
    x: (clientX - svgRect.left - panOffset.x) / zoom,
    y: (clientY - svgRect.top - panOffset.y) / zoom,
  };
}

/** Snap a value to the nearest grid increment. */
export function snapValue(value: number, gridSize: number, snap: boolean): number {
  if (!snap) return value;
  return Math.round(value / gridSize) * gridSize;
}
