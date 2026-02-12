'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { useStore } from '@/store';
import type { ZoneType, ZoneShape, Vector2 } from '@forgeflow/schemas';
import { ZoneRenderer } from './ZoneRenderer';
import { POIRenderer } from './POIRenderer';
import { RouteRenderer } from './RouteRenderer';
import { ZoneCreationModal } from './ZoneCreationModal';
import { isPointInZone, getZoneCenter, computePolygonBounds } from './zoneGeometry';
import { resolvePoints, buildPathD, nearestPointOnRoute } from './routeGeometry';
import {
  MIN_ZOOM,
  MAX_ZOOM,
  ZOOM_SENSITIVITY,
  DEFAULT_ZONE_WIDTH,
  DEFAULT_ZONE_HEIGHT,
  DEFAULT_CIRCLE_RADIUS,
  screenToWorld,
  snapValue,
} from './canvasTypes';
import type { InteractionState, ResizeState, MarqueeState } from './canvasTypes';
import type { ResizeHandle } from './ZoneRenderer';
import { isInputFocused } from '@/lib/isInputFocused';
import { viewportToWorldAABB, cullEntities, cullPoints } from '@/lib/spatialIndex';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function Canvas2D() {
  const svgRef = useRef<SVGSVGElement>(null);

  // ---- Store selectors ----
  const activeTool = useStore((s) => s.activeTool);
  const activeZoneShape = useStore((s) => s.activeZoneShape);
  const gridSize = useStore((s) => s.gridSize);
  const snapToGrid = useStore((s) => s.snapToGrid);
  const showGrid = useStore((s) => s.showGrid);
  const showLabels = useStore((s) => s.showLabels);
  const zoom = useStore((s) => s.zoom);
  const panOffset = useStore((s) => s.panOffset);

  const zones = useStore((s) => s.zones);
  const pois = useStore((s) => s.pois);
  const routes = useStore((s) => s.routes);

  const selectedIds = useStore((s) => s.selectedIds);
  const selectionType = useStore((s) => s.selectionType);
  const hoveredId = useStore((s) => s.hoveredId);

  // ---- Store actions ----
  const setTool = useStore((s) => s.setTool);
  const setZoneShape = useStore((s) => s.setZoneShape);
  const setZoom = useStore((s) => s.setZoom);
  const setPanOffset = useStore((s) => s.setPanOffset);
  const setIsPanning = useStore((s) => s.setIsPanning);

  const addZone = useStore((s) => s.addZone);
  const updateZone = useStore((s) => s.updateZone);
  const removeZone = useStore((s) => s.removeZone);

  const addPOI = useStore((s) => s.addPOI);
  const updatePOI = useStore((s) => s.updatePOI);
  const removePOI = useStore((s) => s.removePOI);

  const addRoute = useStore((s) => s.addRoute);
  const updateRoute = useStore((s) => s.updateRoute);
  const removeRoute = useStore((s) => s.removeRoute);

  const select = useStore((s) => s.select);
  const addToSelection = useStore((s) => s.addToSelection);
  const clearSelection = useStore((s) => s.clearSelection);
  const setHovered = useStore((s) => s.setHovered);

  const pushSnapshot = useStore((s) => s.pushSnapshot);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const canUndo = useStore((s) => s.canUndo);
  const canRedo = useStore((s) => s.canRedo);

  const copySelection = useStore((s) => s.copySelection);
  const paste = useStore((s) => s.paste);
  const duplicateSelection = useStore((s) => s.duplicateSelection);
  const clipboard = useStore((s) => s.clipboard);

  // ---- Local state ----
  const [interaction, setInteraction] = useState<InteractionState>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [zoneCreation, setZoneCreation] = useState<{
    screenX: number;
    screenY: number;
    worldX: number;
    worldY: number;
  } | null>(null);

  // Polygon creation flow: click to add vertices, double-click/Enter to finish
  const [polygonCreation, setPolygonCreation] = useState<{
    type: ZoneType;
    vertices: Vector2[];
  } | null>(null);
  const polygonCreationRef = useRef(polygonCreation);
  polygonCreationRef.current = polygonCreation;
  const [polygonPreview, setPolygonPreview] = useState<Vector2 | null>(null);

  // Route creation flow: two-click zone-to-zone or route-to-zone/route
  const [routeCreation, setRouteCreation] = useState<{
    sourceZoneId?: string;
    sourceRouteId?: string;
    sourceAnchor?: { x: number; y: number };
    sourcePos: { x: number; y: number };
  } | null>(null);
  const [routePreview, setRoutePreview] = useState<{ x: number; y: number } | null>(null);

  // Route endpoint drag offset (world-space delta)
  const [endpointDragOffset, setEndpointDragOffset] = useState<{
    dx: number;
    dy: number;
  } | null>(null);

  // Transient position offsets during drag (not committed until mouseup)
  const [dragOffsets, setDragOffsets] = useState<Record<string, { dx: number; dy: number }>>({});
  // Transient resize deltas
  const [resizeDelta, setResizeDelta] = useState<{
    dx: number;
    dy: number;
    dw: number;
    dh: number;
    dr?: number;
    vertices?: Vector2[];
  } | null>(null);

  // Right-click context menu
  const [contextMenu, setContextMenu] = useState<{
    id: string;
    entityType: 'zone' | 'poi' | 'route';
    screenX: number;
    screenY: number;
  } | null>(null);

  // Marquee (box-select) current world position
  const [marqueeEnd, setMarqueeEnd] = useState<{ x: number; y: number } | null>(null);

  // Memoized collections — sorted by zIndex
  const zoneList = useMemo(() =>
    Object.values(zones).sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)),
    [zones],
  );
  const poiList = useMemo(() =>
    Object.values(pois).sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)),
    [pois],
  );
  const routeList = useMemo(() => {
    const list = Object.values(routes);
    return list.sort((a, b) => {
      const zA = a.zIndex ?? 0;
      const zB = b.zIndex ?? 0;
      if (zA !== zB) return zA - zB;
      // Secondary sort: bridges on top of other terrain routes
      const aB = a.terrainType === 'bridge' ? 1 : 0;
      const bB = b.terrainType === 'bridge' ? 1 : 0;
      return aB - bB;
    });
  }, [routes]);

  // ---- Viewport culling ----
  // Compute visible AABB in world coordinates with generous padding
  // so entities near edges don't pop in/out during pan.
  const CANVAS_WIDTH = 1920;
  const CANVAS_HEIGHT = 1080;
  const CULL_MARGIN = 200; // extra world units of padding

  const viewportAABB = useMemo(
    () => viewportToWorldAABB(CANVAS_WIDTH, CANVAS_HEIGHT, zoom, panOffset, CULL_MARGIN),
    [zoom, panOffset],
  );

  // Culled lists — only entities within the viewport.
  // Selected entities are force-included even if offscreen (for selection outlines).
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const visibleZones = useMemo(() => {
    const culled = cullEntities(zoneList, viewportAABB);
    const culledIds = new Set(culled.map((z) => z.id));
    // Force-include selected zones
    for (const zone of zoneList) {
      if (selectedSet.has(zone.id) && !culledIds.has(zone.id)) {
        culled.push(zone);
      }
    }
    return culled;
  }, [zoneList, viewportAABB, selectedSet]);

  const visiblePOIs = useMemo(() => {
    const culled = cullPoints(poiList, viewportAABB);
    const culledIds = new Set(culled.map((p) => p.id));
    for (const poi of poiList) {
      if (selectedSet.has(poi.id) && !culledIds.has(poi.id)) {
        culled.push(poi);
      }
    }
    return culled;
  }, [poiList, viewportAABB, selectedSet]);

  const visibleRoutes = useMemo(() => {
    // Routes use point-based culling: visible if any point is in viewport
    const culled = routeList.filter((route) => {
      // Force-include selected routes
      if (selectedSet.has(route.id)) return true;
      // Check if any route point is within viewport
      return route.points.some((pt) =>
        pt.position.x >= viewportAABB.minX &&
        pt.position.x <= viewportAABB.maxX &&
        pt.position.y >= viewportAABB.minY &&
        pt.position.y <= viewportAABB.maxY,
      );
    });
    return culled;
  }, [routeList, viewportAABB, selectedSet]);

  // ---- SVG viewBox derived from pan/zoom ----
  // We use a transform group instead of viewBox for smoother interaction.

  // ---- Grid pattern id ----
  const gridPatternId = 'editor-grid-pattern';

  // =========================================================================
  // Helper: find zone at point (shape-aware)
  // =========================================================================

  const findZoneAtPoint = useCallback(
    (px: number, py: number): string | null => {
      for (const zone of Object.values(zones)) {
        if (isPointInZone(px, py, zone)) return zone.id;
      }
      return null;
    },
    [zones],
  );

  // =========================================================================
  // Finalize polygon creation
  // =========================================================================

  const finalizePolygon = useCallback(() => {
    const current = polygonCreationRef.current;
    if (!current || current.vertices.length < 3) return;

    pushSnapshot();
    const worldVerts = current.vertices;
    const bounds = computePolygonBounds(worldVerts);

    // Convert world vertices to local coords relative to bounding box top-left
    const localVerts = worldVerts.map((v) => ({
      x: v.x - bounds.x,
      y: v.y - bounds.y,
    }));

    const type = current.type;
    const newZone = addZone({
      type,
      shape: 'polygon',
      label: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Zone`,
      position: { x: bounds.x, y: bounds.y },
      dimensions: { width: Math.max(40, bounds.width), height: Math.max(40, bounds.height) },
      vertices: localVerts,
    });
    select(newZone.id, 'zone');
    setTool('select');
    setPolygonCreation(null);
    setPolygonPreview(null);
  }, [pushSnapshot, addZone, select, setTool]);

  // =========================================================================
  // Keyboard handling
  // =========================================================================

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Skip shortcuts when user is typing in an input/textarea/select/contenteditable
      if (isInputFocused()) {
        // Still allow Escape to blur the input
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement)?.blur?.();
        }
        return;
      }

      // Space for panning
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpaceHeld(true);
      }

      // Delete to remove selected
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0 && selectionType) {
          pushSnapshot();
          for (const id of selectedIds) {
            if (selectionType === 'zone') removeZone(id);
            else if (selectionType === 'poi') removePOI(id);
            else if (selectionType === 'route') removeRoute(id);
          }
          clearSelection();
        }
      }

      // Ctrl+Z / Ctrl+Y
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        if (canRedo) redo();
      }

      // Ctrl+C copy
      if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !e.shiftKey) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          copySelection();
        }
      }

      // Ctrl+V paste
      if ((e.ctrlKey || e.metaKey) && e.key === 'v' && !e.shiftKey) {
        if (clipboard) {
          e.preventDefault();
          paste();
        }
      }

      // Ctrl+D duplicate
      if ((e.ctrlKey || e.metaKey) && e.key === 'd' && !e.shiftKey) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          duplicateSelection();
        }
      }

      // Enter finalizes polygon creation
      if (e.key === 'Enter' && polygonCreation) {
        e.preventDefault();
        finalizePolygon();
        return;
      }

      // Escape cancels zone creation modal, route creation, and polygon creation
      if (e.key === 'Escape') {
        setZoneCreation(null);
        setRouteCreation(null);
        setRoutePreview(null);
        setPolygonCreation(null);
        setPolygonPreview(null);
        clearSelection();
      }

      // Tool shortcuts (only when no modifier keys are held)
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const toolKey: Record<string, typeof activeTool> = {
          s: 'select',
          z: 'zone',
          p: 'poi',
          r: 'route',
          o: 'objective',
          e: 'eraser',
        };
        const tool = toolKey[e.key.toLowerCase()];
        if (tool) {
          e.preventDefault();
          setTool(tool);
        }

        // Shape shortcuts when zone tool is active: 1=rectangle, 2=circle, 3=polygon
        if (activeTool === 'zone') {
          const shapeKey: Record<string, ZoneShape> = {
            '1': 'rectangle',
            '2': 'circle',
            '3': 'polygon',
          };
          const shape = shapeKey[e.key];
          if (shape) {
            e.preventDefault();
            setZoneShape(shape);
          }
        }
      }
    }

    function handleKeyUp(e: KeyboardEvent) {
      if (e.code === 'Space') {
        setSpaceHeld(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    selectedIds, selectionType, canUndo, canRedo, activeTool, polygonCreation,
    pushSnapshot, removeZone, removePOI, removeRoute,
    clearSelection, undo, redo, setTool, setZoneShape, finalizePolygon,
    copySelection, paste, duplicateSelection, clipboard,
  ]);

  // =========================================================================
  // Zoom (mouse wheel)
  // =========================================================================

  const handleWheel = useCallback(
    (e: ReactWheelEvent<SVGSVGElement>) => {
      e.preventDefault();
      const delta = -e.deltaY * ZOOM_SENSITIVITY;
      const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * (1 + delta)));

      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();

      // Zoom toward cursor position
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;

      const scale = newZoom / zoom;
      const newPanX = cursorX - scale * (cursorX - panOffset.x);
      const newPanY = cursorY - scale * (cursorY - panOffset.y);

      setZoom(newZoom);
      setPanOffset({ x: newPanX, y: newPanY });
    },
    [zoom, panOffset, setZoom, setPanOffset],
  );

  // =========================================================================
  // Mouse down on canvas background
  // =========================================================================

  const handleCanvasMouseDown = useCallback(
    (e: ReactMouseEvent<SVGSVGElement>) => {
      // Dismiss context menu on any click
      if (contextMenu) setContextMenu(null);

      // Middle mouse button or space held = pan
      if (e.button === 1 || (e.button === 0 && spaceHeld)) {
        e.preventDefault();
        setInteraction({
          type: 'pan',
          startClientX: e.clientX,
          startClientY: e.clientY,
          startPanX: panOffset.x,
          startPanY: panOffset.y,
        });
        setIsPanning(true);
        return;
      }

      // Left click on empty canvas
      if (e.button === 0) {
        if (!svgRef.current) return;
        const rect = svgRef.current.getBoundingClientRect();
        const world = screenToWorld(e.clientX, e.clientY, rect, zoom, panOffset);

        // Polygon drawing mode: add vertex on click, close when clicking near first vertex
        if (polygonCreation) {
          const snappedX = snapValue(world.x, gridSize, snapToGrid);
          const snappedY = snapValue(world.y, gridSize, snapToGrid);
          const verts = polygonCreation.vertices;

          // Close polygon: click near the first vertex with at least 3 vertices placed
          if (verts.length >= 3) {
            const first = verts[0];
            const closeDist = 15 / zoom; // 15 screen pixels tolerance
            const dx = snappedX - first.x;
            const dy = snappedY - first.y;
            if (Math.sqrt(dx * dx + dy * dy) <= closeDist) {
              finalizePolygon();
              return;
            }
          }

          // Otherwise add a new vertex
          const updated = {
            ...polygonCreation,
            vertices: [...verts, { x: snappedX, y: snappedY }],
          };
          polygonCreationRef.current = updated;
          setPolygonCreation(updated);
          return;
        }

        if (activeTool === 'zone') {
          // Show zone type picker
          setZoneCreation({
            screenX: e.clientX - rect.left,
            screenY: e.clientY - rect.top,
            worldX: snapValue(world.x, gridSize, snapToGrid),
            worldY: snapValue(world.y, gridSize, snapToGrid),
          });
          return;
        }

        if (activeTool === 'poi') {
          // Create POI immediately (default type: enemy_spawn)
          pushSnapshot();
          const snappedX = snapValue(world.x, gridSize, snapToGrid);
          const snappedY = snapValue(world.y, gridSize, snapToGrid);
          // Auto-assign zone if placed inside one (shape-aware)
          const hitZoneId = findZoneAtPoint(snappedX, snappedY);
          const newPOI = addPOI({
            type: 'enemy_spawn',
            label: 'New POI',
            position: { x: snappedX, y: snappedY },
            zoneId: hitZoneId,
          });
          select(newPOI.id, 'poi');
          setTool('select');
          return;
        }

        if (activeTool === 'objective') {
          // Create objective POI immediately
          pushSnapshot();
          const snappedX = snapValue(world.x, gridSize, snapToGrid);
          const snappedY = snapValue(world.y, gridSize, snapToGrid);
          const hitZoneId = findZoneAtPoint(snappedX, snappedY);
          const newObjective = addPOI({
            type: 'objective',
            label: 'New Objective',
            position: { x: snappedX, y: snappedY },
            zoneId: hitZoneId,
          });
          select(newObjective.id, 'poi');
          setTool('select');
          return;
        }

        if (activeTool === 'route') {
          // Click on empty canvas cancels in-progress route creation
          setRouteCreation(null);
          setRoutePreview(null);
          return;
        }

        if (activeTool === 'select') {
          // Start marquee selection
          setInteraction({
            type: 'marquee',
            startWorldX: world.x,
            startWorldY: world.y,
            startClientX: e.clientX,
            startClientY: e.clientY,
            additive: e.shiftKey,
          });
          setMarqueeEnd(world);
          if (!e.shiftKey) clearSelection();
          return;
        }

        if (activeTool === 'eraser') {
          // Eraser on empty space does nothing
          return;
        }
      }
    },
    [
      spaceHeld, panOffset, zoom, activeTool, gridSize, snapToGrid,
      polygonCreation, finalizePolygon, findZoneAtPoint, contextMenu,
      setIsPanning, addPOI, setTool,
      pushSnapshot, select, clearSelection,
    ],
  );

  // =========================================================================
  // Mouse move (global for drag/resize/pan)
  // =========================================================================

  useEffect(() => {
    if (!interaction) return;

    function handleMouseMove(e: MouseEvent) {
      if (!interaction) return;

      if (interaction.type === 'pan') {
        const dx = e.clientX - interaction.startClientX;
        const dy = e.clientY - interaction.startClientY;
        setPanOffset({
          x: interaction.startPanX + dx,
          y: interaction.startPanY + dy,
        });
        return;
      }

      if (interaction.type === 'move') {
        const dx = (e.clientX - interaction.startClientX) / zoom;
        const dy = (e.clientY - interaction.startClientY) / zoom;

        // Compute offsets for all selected entities
        const newOffsets: Record<string, { dx: number; dy: number }> = {};
        const ids = selectedIds.includes(interaction.entityId)
          ? selectedIds
          : [interaction.entityId];

        for (const id of ids) {
          const initPos = interaction.initialPositions[id];
          if (initPos) {
            const snappedDx = snapToGrid
              ? snapValue(initPos.x + dx, gridSize, true) - initPos.x
              : dx;
            const snappedDy = snapToGrid
              ? snapValue(initPos.y + dy, gridSize, true) - initPos.y
              : dy;
            newOffsets[id] = { dx: snappedDx, dy: snappedDy };
          } else {
            newOffsets[id] = { dx, dy };
          }
        }

        // If dragging zones, also offset child POIs so they move together
        if (interaction.entityType === 'zone') {
          for (const poi of Object.values(pois)) {
            if (poi.zoneId && newOffsets[poi.zoneId]) {
              newOffsets[poi.id] = newOffsets[poi.zoneId];
            }
          }
        }

        setDragOffsets(newOffsets);
        return;
      }

      if (interaction.type === 'route-endpoint') {
        const dx = (e.clientX - interaction.startClientX) / zoom;
        const dy = (e.clientY - interaction.startClientY) / zoom;
        setEndpointDragOffset({ dx, dy });
        return;
      }

      if (interaction.type === 'resize') {
        const dxClient = (e.clientX - interaction.startClientX) / zoom;
        const dyClient = (e.clientY - interaction.startClientY) / zoom;
        const { handle, zoneShape } = interaction;

        // Circle resize: uniform radius change from cardinal handles
        if (zoneShape === 'circle') {
          const startR = interaction.startRadius ?? interaction.startWidth / 2;
          let dr = 0;
          if (handle === 'e') dr = dxClient;
          else if (handle === 'w') dr = -dxClient;
          else if (handle === 's') dr = dyClient;
          else if (handle === 'n') dr = -dyClient;

          // Enforce minimum radius
          const minRadius = 20;
          if (startR + dr < minRadius) dr = minRadius - startR;

          const newR = startR + dr;
          setResizeDelta({
            dx: 0,
            dy: 0,
            dw: newR * 2 - interaction.startWidth,
            dh: newR * 2 - interaction.startHeight,
            dr,
          });
          return;
        }

        // Polygon resize: move individual vertex
        if (zoneShape === 'polygon' && handle.startsWith('vertex-') && interaction.startVertices) {
          const vertexIdx = parseInt(handle.replace('vertex-', ''), 10);
          const newVertices = interaction.startVertices.map((v, i) => {
            if (i !== vertexIdx) return v;
            return {
              x: v.x + dxClient,
              y: v.y + dyClient,
            };
          });

          // Recompute bounds from new local vertices (they're relative to old position)
          // We need to compute world positions, get new bounds, then convert back
          const worldVerts = newVertices.map((v) => ({
            x: interaction.startX + v.x,
            y: interaction.startY + v.y,
          }));
          const newBounds = computePolygonBounds(worldVerts);
          const localVerts = worldVerts.map((v) => ({
            x: v.x - newBounds.x,
            y: v.y - newBounds.y,
          }));

          setResizeDelta({
            dx: newBounds.x - interaction.startX,
            dy: newBounds.y - interaction.startY,
            dw: newBounds.width - interaction.startWidth,
            dh: newBounds.height - interaction.startHeight,
            vertices: localVerts,
          });
          return;
        }

        // Rectangle resize (original logic)
        let dx = 0, dy = 0, dw = 0, dh = 0;

        // Compute deltas based on which handle is being dragged
        if (handle.includes('e')) dw = dxClient;
        if (handle.includes('w')) { dx = dxClient; dw = -dxClient; }
        if (handle.includes('s')) dh = dyClient;
        if (handle.includes('n')) { dy = dyClient; dh = -dyClient; }

        // Enforce minimum dimensions
        const minDim = 40;
        if (interaction.startWidth + dw < minDim) {
          if (handle.includes('w')) {
            dx = interaction.startWidth - minDim;
            dw = -(interaction.startWidth - minDim);
          } else {
            dw = minDim - interaction.startWidth;
          }
        }
        if (interaction.startHeight + dh < minDim) {
          if (handle.includes('n')) {
            dy = interaction.startHeight - minDim;
            dh = -(interaction.startHeight - minDim);
          } else {
            dh = minDim - interaction.startHeight;
          }
        }

        if (snapToGrid) {
          dx = snapValue(interaction.startX + dx, gridSize, true) - interaction.startX;
          dy = snapValue(interaction.startY + dy, gridSize, true) - interaction.startY;
          dw = snapValue(interaction.startWidth + dw, gridSize, true) - interaction.startWidth;
          dh = snapValue(interaction.startHeight + dh, gridSize, true) - interaction.startHeight;
        }

        setResizeDelta({ dx, dy, dw, dh });
        return;
      }

      if (interaction.type === 'marquee') {
        if (!svgRef.current) return;
        const rect = svgRef.current.getBoundingClientRect();
        const world = screenToWorld(e.clientX, e.clientY, rect, zoom, panOffset);
        setMarqueeEnd(world);
        return;
      }
    }

    function handleMouseUp() {
      if (!interaction) return;

      if (interaction.type === 'pan') {
        setIsPanning(false);
      }

      if (interaction.type === 'move') {
        // Commit drag offsets to store
        const ids = selectedIds.includes(interaction.entityId)
          ? selectedIds
          : [interaction.entityId];

        const hasMoved = Object.values(dragOffsets).some(
          (o) => Math.abs(o.dx) > 1 || Math.abs(o.dy) > 1,
        );

        if (hasMoved) {
          // Snapshot was already taken at drag start (handleZoneMoveStart/handlePOIMoveStart)
          for (const id of ids) {
            const offset = dragOffsets[id];
            if (!offset) continue;
            const initPos = interaction.initialPositions[id];
            if (!initPos) continue;

            if (interaction.entityType === 'zone') {
              updateZone(id, {
                position: { x: initPos.x + offset.dx, y: initPos.y + offset.dy },
              });
              // Move child POIs with the zone
              for (const poi of Object.values(pois)) {
                if (poi.zoneId === id) {
                  updatePOI(poi.id, {
                    position: {
                      x: poi.position.x + offset.dx,
                      y: poi.position.y + offset.dy,
                    },
                  });
                }
              }
            } else if (interaction.entityType === 'poi') {
              const newX = initPos.x + offset.dx;
              const newY = initPos.y + offset.dy;
              // Auto-assign zone based on drop position (shape-aware)
              let hitZoneId: string | null = null;
              for (const zone of Object.values(zones)) {
                if (isPointInZone(newX, newY, zone)) {
                  hitZoneId = zone.id;
                  break;
                }
              }
              updatePOI(id, {
                position: { x: newX, y: newY },
                zoneId: hitZoneId,
              });
            }
          }
        }
        setDragOffsets({});
      }

      if (interaction.type === 'route-endpoint' && endpointDragOffset) {
        const worldX = interaction.startWorldX + endpointDragOffset.dx;
        const worldY = interaction.startWorldY + endpointDragOffset.dy;

        // Hit-test: check if the dropped position is inside any zone (shape-aware)
        let hitZoneId: string | null = null;
        for (const zone of Object.values(zones)) {
          if (isPointInZone(worldX, worldY, zone)) {
            hitZoneId = zone.id;
            break;
          }
        }

        // Route snap (only if no zone hit)
        let hitRouteId: string | null = null;
        let hitRouteSnapPos: { x: number; y: number } | null = null;
        const ROUTE_SNAP_THRESHOLD = 20;

        if (!hitZoneId) {
          let bestDist = ROUTE_SNAP_THRESHOLD;
          for (const candidate of Object.values(routes)) {
            if (candidate.id === interaction.routeId) continue; // no self-snap
            const resolved = resolvePoints(candidate, zones);
            const result = nearestPointOnRoute(resolved, { x: worldX, y: worldY });
            if (result && result.distance < bestDist) {
              bestDist = result.distance;
              hitRouteId = candidate.id;
              hitRouteSnapPos = result.point;
            }
          }
        }

        const route = routes[interaction.routeId];
        if (route) {
          // Snapshot was already taken at drag start (handleEndpointDragStart)
          const isSource = interaction.endpointIndex === 0;

          if (hitZoneId) {
            // Drop on zone — anchor at drop position, clear route link
            const hitZone = zones[hitZoneId]!;
            const anchor = {
              x: worldX - hitZone.position.x,
              y: worldY - hitZone.position.y,
            };
            const newPoints = route.points.map((p, i) =>
              i === interaction.endpointIndex
                ? { ...p, position: { x: worldX, y: worldY } }
                : p,
            );
            updateRoute(interaction.routeId, {
              points: newPoints,
              ...(isSource
                ? { sourceZoneId: hitZoneId, sourceRouteId: null, sourceAnchor: anchor }
                : { targetZoneId: hitZoneId, targetRouteId: null, targetAnchor: anchor }),
            });
          } else if (hitRouteId && hitRouteSnapPos) {
            // Snap to route, clear zone link + anchor
            const newPoints = route.points.map((p, i) =>
              i === interaction.endpointIndex
                ? { ...p, position: { x: hitRouteSnapPos!.x, y: hitRouteSnapPos!.y } }
                : p,
            );
            updateRoute(interaction.routeId, {
              points: newPoints,
              ...(isSource
                ? { sourceRouteId: hitRouteId, sourceZoneId: null, sourceAnchor: null }
                : { targetRouteId: hitRouteId, targetZoneId: null, targetAnchor: null }),
            });
          } else {
            // Drop at free position, clear all links + anchor
            const newPoints = route.points.map((p, i) =>
              i === interaction.endpointIndex
                ? { ...p, position: { x: worldX, y: worldY } }
                : p,
            );
            updateRoute(interaction.routeId, {
              points: newPoints,
              ...(isSource
                ? { sourceZoneId: null, sourceRouteId: null, sourceAnchor: null }
                : { targetZoneId: null, targetRouteId: null, targetAnchor: null }),
            });
          }
        }
        setEndpointDragOffset(null);
      }

      if (interaction.type === 'resize' && resizeDelta) {
        const { dx, dy, dw, dh, dr, vertices } = resizeDelta;
        const hasSized = Math.abs(dx) > 1 || Math.abs(dy) > 1 || Math.abs(dw) > 1 || Math.abs(dh) > 1;
        if (hasSized) {
          // Snapshot was already taken at drag start (handleResizeStart)

          if (interaction.zoneShape === 'circle' && dr !== undefined) {
            const newR = (interaction.startRadius ?? interaction.startWidth / 2) + dr;
            updateZone(interaction.zoneId, {
              radius: Math.max(20, newR),
              dimensions: {
                width: Math.max(40, newR * 2),
                height: Math.max(40, newR * 2),
              },
            });
          } else if (interaction.zoneShape === 'polygon' && vertices) {
            updateZone(interaction.zoneId, {
              position: {
                x: interaction.startX + dx,
                y: interaction.startY + dy,
              },
              dimensions: {
                width: Math.max(40, interaction.startWidth + dw),
                height: Math.max(40, interaction.startHeight + dh),
              },
              vertices,
            });
          } else {
            updateZone(interaction.zoneId, {
              position: {
                x: interaction.startX + dx,
                y: interaction.startY + dy,
              },
              dimensions: {
                width: Math.max(40, interaction.startWidth + dw),
                height: Math.max(40, interaction.startHeight + dh),
              },
            });
          }
        }
        setResizeDelta(null);
      }

      if (interaction.type === 'marquee' && marqueeEnd) {
        const x0 = interaction.startWorldX;
        const y0 = interaction.startWorldY;
        const x1 = marqueeEnd.x;
        const y1 = marqueeEnd.y;
        const minX = Math.min(x0, x1);
        const minY = Math.min(y0, y1);
        const maxX = Math.max(x0, x1);
        const maxY = Math.max(y0, y1);

        // Only select if marquee is large enough (> 4px in world)
        const hasDragged = (maxX - minX) > 4 / zoom || (maxY - minY) > 4 / zoom;

        if (hasDragged) {
          // Collect zones whose bounding box intersects the marquee
          const hitZoneIds: string[] = [];
          for (const zone of Object.values(zones)) {
            const shape = zone.shape ?? 'rectangle';
            let zMinX: number, zMinY: number, zMaxX: number, zMaxY: number;
            if (shape === 'circle') {
              const r = zone.radius ?? zone.dimensions.width / 2;
              zMinX = zone.position.x - r;
              zMinY = zone.position.y - r;
              zMaxX = zone.position.x + r;
              zMaxY = zone.position.y + r;
            } else {
              zMinX = zone.position.x;
              zMinY = zone.position.y;
              zMaxX = zone.position.x + zone.dimensions.width;
              zMaxY = zone.position.y + zone.dimensions.height;
            }
            // AABB intersection
            if (zMaxX >= minX && zMinX <= maxX && zMaxY >= minY && zMinY <= maxY) {
              hitZoneIds.push(zone.id);
            }
          }

          // Collect POIs within the marquee
          const hitPOIIds: string[] = [];
          for (const poi of Object.values(pois)) {
            if (poi.position.x >= minX && poi.position.x <= maxX &&
                poi.position.y >= minY && poi.position.y <= maxY) {
              hitPOIIds.push(poi.id);
            }
          }

          // Prefer zones if any were hit, otherwise POIs
          if (hitZoneIds.length > 0) {
            if (interaction.additive && selectedIds.length > 0) {
              for (const id of hitZoneIds) addToSelection(id);
            } else {
              select(hitZoneIds[0], 'zone');
              for (let i = 1; i < hitZoneIds.length; i++) addToSelection(hitZoneIds[i]);
            }
          } else if (hitPOIIds.length > 0) {
            if (interaction.additive && selectedIds.length > 0) {
              for (const id of hitPOIIds) addToSelection(id);
            } else {
              select(hitPOIIds[0], 'poi');
              for (let i = 1; i < hitPOIIds.length; i++) addToSelection(hitPOIIds[i]);
            }
          }
        }
        setMarqueeEnd(null);
      }

      setInteraction(null);
    }

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [
    interaction, zoom, gridSize, snapToGrid, selectedIds, dragOffsets, resizeDelta,
    endpointDragOffset, zones, pois, routes, marqueeEnd, panOffset,
    setPanOffset, setIsPanning, pushSnapshot, updateZone, updatePOI, updateRoute,
    select, addToSelection,
  ]);

  // =========================================================================
  // Entity interaction callbacks
  // =========================================================================

  const handleEntitySelect = useCallback(
    (id: string, shiftKey: boolean, clientX?: number, clientY?: number) => {
      if (activeTool === 'eraser') {
        // Determine entity type from store
        pushSnapshot();
        if (zones[id]) removeZone(id);
        else if (pois[id]) removePOI(id);
        else if (routes[id]) removeRoute(id);
        return;
      }

      // Route tool: click on a route to start/finish route creation from a route
      if (activeTool === 'route' && routes[id] && clientX !== undefined && clientY !== undefined) {
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect) return;
        const world = screenToWorld(clientX, clientY, rect, zoom, panOffset);

        // Find snap point on clicked route
        const clickedRoute = routes[id];
        const resolved = resolvePoints(clickedRoute, zones);
        const nearest = nearestPointOnRoute(resolved, world);
        if (!nearest) return;

        if (!routeCreation) {
          // First click — source is a route
          setRouteCreation({ sourceRouteId: id, sourcePos: nearest.point });
          return;
        }

        // Second click — target is a route (prevent same-route both ends)
        if (routeCreation.sourceRouteId === id) return;
        pushSnapshot();
        const newRoute = addRoute({
          label: 'New Route',
          points: [
            { position: { ...routeCreation.sourcePos } },
            { position: { ...nearest.point } },
          ],
          sourceZoneId: routeCreation.sourceZoneId ?? null,
          sourceRouteId: routeCreation.sourceRouteId ?? null,
          sourceAnchor: routeCreation.sourceAnchor ?? null,
          targetRouteId: id,
          color: '#06B6D4',
          animated: true,
        });
        select(newRoute.id, 'route');
        setTool('select');
        setRouteCreation(null);
        setRoutePreview(null);
        return;
      }

      // Route tool: two-click zone-to-zone creation
      if (activeTool === 'route' && zones[id]) {
        const clickedZone = zones[id];

        // Use click position for the connection point (not zone center)
        let clickPos: { x: number; y: number };
        if (clientX !== undefined && clientY !== undefined) {
          const rect = svgRef.current?.getBoundingClientRect();
          if (rect) {
            clickPos = screenToWorld(clientX, clientY, rect, zoom, panOffset);
          } else {
            clickPos = getZoneCenter(clickedZone);
          }
        } else {
          clickPos = getZoneCenter(clickedZone);
        }
        const anchor = {
          x: clickPos.x - clickedZone.position.x,
          y: clickPos.y - clickedZone.position.y,
        };

        if (!routeCreation) {
          // First click: set source zone with anchor
          setRouteCreation({ sourceZoneId: id, sourceAnchor: anchor, sourcePos: clickPos });
          return;
        }

        // Second click: create route from source to target
        if (routeCreation.sourceZoneId !== id) {
          pushSnapshot();
          const newRoute = addRoute({
            label: 'New Route',
            points: [
              { position: { ...routeCreation.sourcePos } },
              { position: { x: clickPos.x, y: clickPos.y } },
            ],
            sourceZoneId: routeCreation.sourceZoneId ?? null,
            sourceRouteId: routeCreation.sourceRouteId ?? null,
            sourceAnchor: routeCreation.sourceAnchor ?? null,
            targetZoneId: id,
            targetAnchor: anchor,
            color: '#06B6D4',
            animated: true,
          });
          select(newRoute.id, 'route');
          setTool('select');
        }
        setRouteCreation(null);
        setRoutePreview(null);
        return;
      }

      if (shiftKey) {
        addToSelection(id);
      } else {
        // Determine selection type
        if (zones[id]) select(id, 'zone');
        else if (pois[id]) select(id, 'poi');
        else if (routes[id]) select(id, 'route');
      }
    },
    [activeTool, zones, pois, routes, routeCreation, zoom, panOffset, pushSnapshot, removeZone, removePOI, removeRoute, addRoute, addToSelection, select, setTool],
  );

  const handleZoneMoveStart = useCallback(
    (id: string, startX: number, startY: number) => {
      if (activeTool !== 'select') return;

      // Capture state BEFORE the drag begins so undo restores pre-drag state
      pushSnapshot();

      // Gather initial positions for all currently selected zones (or just this one)
      const initialPositions: Record<string, { x: number; y: number }> = {};
      const idsToMove = selectedIds.includes(id) ? selectedIds : [id];

      for (const eid of idsToMove) {
        const z = zones[eid];
        if (z) initialPositions[eid] = { x: z.position.x, y: z.position.y };
      }

      setInteraction({
        type: 'move',
        entityId: id,
        entityType: 'zone',
        startClientX: startX,
        startClientY: startY,
        startEntityX: zones[id]?.position.x ?? 0,
        startEntityY: zones[id]?.position.y ?? 0,
        initialPositions,
      });
    },
    [activeTool, selectedIds, zones, pushSnapshot],
  );

  const handlePOIMoveStart = useCallback(
    (id: string, startX: number, startY: number) => {
      if (activeTool !== 'select') return;

      // Capture state BEFORE the drag begins so undo restores pre-drag state
      pushSnapshot();

      const initialPositions: Record<string, { x: number; y: number }> = {};
      const idsToMove = selectedIds.includes(id) ? selectedIds : [id];

      for (const eid of idsToMove) {
        const p = pois[eid];
        if (p) initialPositions[eid] = { x: p.position.x, y: p.position.y };
      }

      setInteraction({
        type: 'move',
        entityId: id,
        entityType: 'poi',
        startClientX: startX,
        startClientY: startY,
        startEntityX: pois[id]?.position.x ?? 0,
        startEntityY: pois[id]?.position.y ?? 0,
        initialPositions,
      });
    },
    [activeTool, selectedIds, pois, pushSnapshot],
  );

  const handleResizeStart = useCallback(
    (id: string, handle: ResizeHandle, startX: number, startY: number) => {
      const zone = zones[id];
      if (!zone) return;

      // Capture state BEFORE the resize begins so undo restores pre-resize state
      pushSnapshot();

      setInteraction({
        type: 'resize',
        zoneId: id,
        handle,
        zoneShape: zone.shape ?? 'rectangle',
        startClientX: startX,
        startClientY: startY,
        startX: zone.position.x,
        startY: zone.position.y,
        startWidth: zone.dimensions.width,
        startHeight: zone.dimensions.height,
        startRadius: zone.radius,
        startVertices: zone.vertices ? zone.vertices.map((v) => ({ ...v })) : undefined,
      });
    },
    [zones, pushSnapshot],
  );

  // =========================================================================
  // Route endpoint drag start callback
  // =========================================================================

  const handleEndpointDragStart = useCallback(
    (routeId: string, endpointIndex: number, clientX: number, clientY: number) => {
      // Only allow endpoint dragging in select mode;
      // otherwise forward to entity select (e.g. route tool creation)
      if (activeTool !== 'select') {
        handleEntitySelect(routeId, false, clientX, clientY);
        return;
      }

      const route = routes[routeId];
      if (!route) return;

      const pt = route.points[endpointIndex];
      if (!pt) return;

      // Capture state BEFORE the drag begins so undo restores pre-drag state
      pushSnapshot();

      // If the endpoint is linked to a zone, use the anchored position as the start
      const isSource = endpointIndex === 0;
      let startX = pt.position.x;
      let startY = pt.position.y;

      const linkedZoneId = isSource ? route.sourceZoneId : route.targetZoneId;
      const linkedAnchor = isSource ? route.sourceAnchor : route.targetAnchor;
      if (linkedZoneId) {
        const linkedZone = zones[linkedZoneId];
        if (linkedZone) {
          if (linkedAnchor) {
            startX = linkedZone.position.x + linkedAnchor.x;
            startY = linkedZone.position.y + linkedAnchor.y;
          } else {
            const center = getZoneCenter(linkedZone);
            startX = center.x;
            startY = center.y;
          }
        }
      }

      setInteraction({
        type: 'route-endpoint',
        routeId,
        endpointIndex,
        startClientX: clientX,
        startClientY: clientY,
        startWorldX: startX,
        startWorldY: startY,
      });
    },
    [activeTool, routes, zones, handleEntitySelect, pushSnapshot],
  );

  // =========================================================================
  // Context menu handler
  // =========================================================================

  const handleContextMenu = useCallback(
    (id: string, entityType: 'zone' | 'poi' | 'route', screenX: number, screenY: number) => {
      setContextMenu({ id, entityType, screenX, screenY });
    },
    [],
  );

  const handleBringToFront = useCallback(() => {
    if (!contextMenu) return;
    const { id, entityType } = contextMenu;
    if (entityType === 'zone') {
      const maxZ = Math.max(0, ...Object.values(zones).map((z) => z.zIndex ?? 0));
      updateZone(id, { zIndex: maxZ + 1 });
    } else if (entityType === 'poi') {
      const maxZ = Math.max(0, ...Object.values(pois).map((p) => p.zIndex ?? 0));
      updatePOI(id, { zIndex: maxZ + 1 });
    } else if (entityType === 'route') {
      const maxZ = Math.max(0, ...Object.values(routes).map((r) => r.zIndex ?? 0));
      updateRoute(id, { zIndex: maxZ + 1 });
    }
    setContextMenu(null);
  }, [contextMenu, zones, pois, routes, updateZone, updatePOI, updateRoute]);

  const handleSendToBack = useCallback(() => {
    if (!contextMenu) return;
    const { id, entityType } = contextMenu;
    if (entityType === 'zone') {
      const minZ = Math.min(0, ...Object.values(zones).map((z) => z.zIndex ?? 0));
      updateZone(id, { zIndex: minZ - 1 });
    } else if (entityType === 'poi') {
      const minZ = Math.min(0, ...Object.values(pois).map((p) => p.zIndex ?? 0));
      updatePOI(id, { zIndex: minZ - 1 });
    } else if (entityType === 'route') {
      const minZ = Math.min(0, ...Object.values(routes).map((r) => r.zIndex ?? 0));
      updateRoute(id, { zIndex: minZ - 1 });
    }
    setContextMenu(null);
  }, [contextMenu, zones, pois, routes, updateZone, updatePOI, updateRoute]);

  // =========================================================================
  // Zone creation callback (shape-aware)
  // =========================================================================

  const handleCreateZone = useCallback(
    (type: ZoneType) => {
      if (!zoneCreation) return;

      // Polygon: enter polygon drawing mode
      if (activeZoneShape === 'polygon') {
        setPolygonCreation({
          type,
          vertices: [{ x: zoneCreation.worldX, y: zoneCreation.worldY }],
        });
        setZoneCreation(null);
        return;
      }

      pushSnapshot();

      if (activeZoneShape === 'circle') {
        // Circle: position is center, radius is default
        const newZone = addZone({
          type,
          shape: 'circle',
          label: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Zone`,
          position: { x: zoneCreation.worldX, y: zoneCreation.worldY },
          dimensions: { width: DEFAULT_CIRCLE_RADIUS * 2, height: DEFAULT_CIRCLE_RADIUS * 2 },
          radius: DEFAULT_CIRCLE_RADIUS,
        });
        select(newZone.id, 'zone');
        setTool('select');
        setZoneCreation(null);
        return;
      }

      // Rectangle (default)
      const centerX = zoneCreation.worldX - DEFAULT_ZONE_WIDTH / 2;
      const centerY = zoneCreation.worldY - DEFAULT_ZONE_HEIGHT / 2;

      const newZone = addZone({
        type,
        shape: 'rectangle',
        label: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Zone`,
        position: {
          x: snapValue(centerX, gridSize, snapToGrid),
          y: snapValue(centerY, gridSize, snapToGrid),
        },
        dimensions: { width: DEFAULT_ZONE_WIDTH, height: DEFAULT_ZONE_HEIGHT },
      });
      select(newZone.id, 'zone');
      setTool('select');
      setZoneCreation(null);
    },
    [zoneCreation, activeZoneShape, pushSnapshot, addZone, gridSize, snapToGrid, select, setTool],
  );

  // =========================================================================
  // Compute visual positions with drag/resize offsets applied
  // =========================================================================

  const getZoneVisualProps = useCallback(
    (zone: typeof zoneList[0]) => {
      let { x, y } = zone.position;
      let { width, height } = zone.dimensions;
      let radius = zone.radius;
      let vertices = zone.vertices;

      // Apply drag offset
      const offset = dragOffsets[zone.id];
      if (offset) {
        x += offset.dx;
        y += offset.dy;
      }

      // Apply resize delta
      if (
        resizeDelta &&
        interaction?.type === 'resize' &&
        (interaction as ResizeState).zoneId === zone.id
      ) {
        x += resizeDelta.dx;
        y += resizeDelta.dy;
        width = Math.max(40, width + resizeDelta.dw);
        height = Math.max(40, height + resizeDelta.dh);

        if (resizeDelta.dr !== undefined && radius !== undefined) {
          radius = Math.max(20, radius + resizeDelta.dr);
        }
        if (resizeDelta.vertices) {
          vertices = resizeDelta.vertices;
        }
      }

      return {
        ...zone,
        position: { x, y },
        dimensions: { width, height },
        ...(radius !== undefined && { radius }),
        ...(vertices !== undefined && { vertices }),
      };
    },
    [dragOffsets, resizeDelta, interaction],
  );

  const getPOIVisualProps = useCallback(
    (poi: typeof poiList[0]) => {
      let { x, y } = poi.position;
      const offset = dragOffsets[poi.id];
      if (offset) {
        x += offset.dx;
        y += offset.dy;
      }
      return { ...poi, position: { x, y } };
    },
    [dragOffsets],
  );

  const getRouteVisualProps = useCallback(
    (route: typeof routeList[0]) => {
      if (
        !endpointDragOffset ||
        !interaction ||
        interaction.type !== 'route-endpoint' ||
        interaction.routeId !== route.id
      ) {
        return route;
      }
      const idx = interaction.endpointIndex;
      const isSource = idx === 0;
      const newPoints = route.points.map((p, i) => {
        if (i !== idx) return p;
        return {
          ...p,
          position: {
            x: interaction.startWorldX + endpointDragOffset.dx,
            y: interaction.startWorldY + endpointDragOffset.dy,
          },
        };
      });
      // Clear zone/route link + anchor on the dragged endpoint so resolvePoints
      // doesn't override the visual position with the anchored position
      return {
        ...route,
        points: newPoints,
        ...(isSource
          ? { sourceZoneId: null, sourceRouteId: null, sourceAnchor: null }
          : { targetZoneId: null, targetRouteId: null, targetAnchor: null }),
      };
    },
    [endpointDragOffset, interaction],
  );

  // =========================================================================
  // Route preview + polygon preview: track mouse
  // =========================================================================

  const handleSvgMouseMove = useCallback(
    (e: ReactMouseEvent<SVGSVGElement>) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const world = screenToWorld(e.clientX, e.clientY, rect, zoom, panOffset);

      if (routeCreation) {
        setRoutePreview(world);
      }
      if (polygonCreation) {
        setPolygonPreview(world);
      }
    },
    [routeCreation, polygonCreation, zoom, panOffset],
  );

  // =========================================================================
  // Compute visual zones map for RouteRenderer (with drag/resize offsets)
  // =========================================================================

  const visualZonesMap = useMemo(() => {
    const map: Record<string, typeof zoneList[0]> = {};
    for (const zone of zoneList) {
      map[zone.id] = getZoneVisualProps(zone);
    }
    return map;
  }, [zoneList, getZoneVisualProps]);

  // =========================================================================
  // Cursor style
  // =========================================================================

  const cursorStyle = useMemo(() => {
    if (interaction?.type === 'pan' || spaceHeld) return 'grabbing';
    if (polygonCreation) return 'crosshair';
    if (activeTool === 'zone') return 'crosshair';
    if (activeTool === 'poi') return 'crosshair';
    if (activeTool === 'objective') return 'crosshair';
    if (activeTool === 'route') return 'crosshair';
    if (activeTool === 'eraser') return 'not-allowed';
    return 'default';
  }, [interaction, spaceHeld, activeTool, polygonCreation]);

  // =========================================================================
  // Render
  // =========================================================================

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: '#0E1117' }}>
      <svg
        ref={svgRef}
        className="w-full h-full"
        style={{ cursor: cursorStyle }}
        onWheel={handleWheel}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleSvgMouseMove}
        onContextMenu={(e) => { e.preventDefault(); setContextMenu(null); }}
      >
        {/* Grid pattern definition */}
        {showGrid && (
          <defs>
            <pattern
              id={gridPatternId}
              width={gridSize}
              height={gridSize}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
                fill="none"
                stroke="white"
                strokeWidth={0.5}
                strokeOpacity={0.08}
              />
            </pattern>

            {/* Major grid (5x gridSize) */}
            <pattern
              id={`${gridPatternId}-major`}
              width={gridSize * 5}
              height={gridSize * 5}
              patternUnits="userSpaceOnUse"
            >
              <rect
                width={gridSize * 5}
                height={gridSize * 5}
                fill={`url(#${gridPatternId})`}
              />
              <path
                d={`M ${gridSize * 5} 0 L 0 0 0 ${gridSize * 5}`}
                fill="none"
                stroke="white"
                strokeWidth={1}
                strokeOpacity={0.12}
              />
            </pattern>
          </defs>
        )}

        {/* Transform group for pan/zoom */}
        <g transform={`translate(${panOffset.x}, ${panOffset.y}) scale(${zoom})`}>
          {/* Grid background */}
          {showGrid && (
            <rect
              x={-10000}
              y={-10000}
              width={20000}
              height={20000}
              fill={`url(#${gridPatternId}-major)`}
            />
          )}

          {/* Origin crosshair */}
          <line x1={-20} y1={0} x2={20} y2={0} stroke="white" strokeWidth={0.5} strokeOpacity={0.15} />
          <line x1={0} y1={-20} x2={0} y2={20} stroke="white" strokeWidth={0.5} strokeOpacity={0.15} />

          {/* Routes layer (behind everything) — viewport culled */}
          {visibleRoutes.map((route) => {
            const visualRoute = getRouteVisualProps(route);
            return (
              <RouteRenderer
                key={route.id}
                route={visualRoute}
                isSelected={selectedIds.includes(route.id)}
                isHovered={hoveredId === route.id}
                zones={visualZonesMap}
                onSelect={handleEntitySelect}
                onHover={setHovered}
                onEndpointDragStart={handleEndpointDragStart}
                onContextMenu={handleContextMenu}
              />
            );
          })}

          {/* Zones layer — viewport culled */}
          {visibleZones.map((zone) => {
            const visualZone = getZoneVisualProps(zone);
            return (
              <ZoneRenderer
                key={zone.id}
                zone={visualZone}
                isSelected={selectedIds.includes(zone.id)}
                isHovered={hoveredId === zone.id}
                showLabel={showLabels}
                zoom={zoom}
                onSelect={handleEntitySelect}
                onHover={setHovered}
                onMoveStart={handleZoneMoveStart}
                onResizeStart={handleResizeStart}
                onContextMenu={handleContextMenu}
              />
            );
          })}

          {/* Selected route endpoint handles (above zones so they're clickable inside zones) */}
          {selectionType === 'route' && selectedIds.map((routeId) => {
            const route = routes[routeId];
            if (!route) return null;
            const visualRoute = getRouteVisualProps(route);
            const resolved = resolvePoints(visualRoute, visualZonesMap);
            if (resolved.length < 2) return null;
            const first = resolved[0];
            const last = resolved[resolved.length - 1];
            const isRibbon = route.width != null || route.terrainType != null;
            const r = isRibbon ? Math.max(6, (route.width ?? 20) * 0.3) : 6;
            return (
              <g key={`ep-overlay-${routeId}`}>
                <circle
                  cx={first.position.x}
                  cy={first.position.y}
                  r={r}
                  fill="#3B82F6"
                  fillOpacity={0.9}
                  stroke="#1E3A5F"
                  strokeWidth={1.5}
                  pointerEvents="all"
                  style={{ cursor: 'grab' }}
                  onMouseDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    handleEndpointDragStart(routeId, 0, e.clientX, e.clientY);
                  }}
                />
                <circle
                  cx={last.position.x}
                  cy={last.position.y}
                  r={r}
                  fill="#3B82F6"
                  fillOpacity={0.9}
                  stroke="#1E3A5F"
                  strokeWidth={1.5}
                  pointerEvents="all"
                  style={{ cursor: 'grab' }}
                  onMouseDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    handleEndpointDragStart(routeId, resolved.length - 1, e.clientX, e.clientY);
                  }}
                />
              </g>
            );
          })}

          {/* Zone highlight overlay when route tool is active — viewport culled */}
          {activeTool === 'route' &&
            visibleZones.map((zone) => {
              const vz = getZoneVisualProps(zone);
              const isRouteSource = routeCreation?.sourceZoneId === zone.id;
              return (
                <rect
                  key={`route-highlight-${zone.id}`}
                  x={vz.position.x}
                  y={vz.position.y}
                  width={vz.dimensions.width}
                  height={vz.dimensions.height}
                  rx={4}
                  ry={4}
                  fill="none"
                  stroke={isRouteSource ? '#06B6D4' : '#06B6D4'}
                  strokeWidth={isRouteSource ? 2.5 : 1.5}
                  strokeOpacity={isRouteSource ? 0.9 : 0.4}
                  strokeDasharray={isRouteSource ? 'none' : '6 3'}
                  pointerEvents="none"
                  style={{ transition: 'stroke-opacity 0.15s' }}
                />
              );
            })}

          {/* Route highlight overlay when route tool is active */}
          {activeTool === 'route' && visibleRoutes.map((route) => {
            const resolved = resolvePoints(route, visualZonesMap);
            const d = buildPathD(resolved);
            return (
              <path
                key={`route-hl-${route.id}`}
                d={d}
                fill="none"
                stroke="#06B6D4"
                strokeWidth={(route.width ?? 2) + 8}
                strokeLinecap="round"
                strokeOpacity={0.15}
                strokeDasharray="8 4"
                pointerEvents="none"
              />
            );
          })}

          {/* Route creation preview line */}
          {routeCreation && routePreview && (
            <line
              x1={routeCreation.sourcePos.x}
              y1={routeCreation.sourcePos.y}
              x2={routePreview.x}
              y2={routePreview.y}
              stroke="#06B6D4"
              strokeWidth={2}
              strokeDasharray="8 6"
              strokeOpacity={0.7}
              pointerEvents="none"
            />
          )}

          {/* Polygon creation preview */}
          {polygonCreation && polygonCreation.vertices.length > 0 && (() => {
            const verts = polygonCreation.vertices;
            const canClose = verts.length >= 3;
            return (
              <g>
                {/* Completed edges */}
                {verts.length >= 2 && (
                  <polyline
                    points={verts.map((v) => `${v.x},${v.y}`).join(' ')}
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    strokeOpacity={0.8}
                    pointerEvents="none"
                  />
                )}
                {/* Preview edge to cursor */}
                {polygonPreview && (
                  <line
                    x1={verts[verts.length - 1].x}
                    y1={verts[verts.length - 1].y}
                    x2={polygonPreview.x}
                    y2={polygonPreview.y}
                    stroke="#3B82F6"
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                    strokeOpacity={0.6}
                    pointerEvents="none"
                  />
                )}
                {/* Closing edge preview (dashed to first vertex) */}
                {canClose && polygonPreview && (
                  <line
                    x1={polygonPreview.x}
                    y1={polygonPreview.y}
                    x2={verts[0].x}
                    y2={verts[0].y}
                    stroke="#3B82F6"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                    strokeOpacity={0.3}
                    pointerEvents="none"
                  />
                )}
                {/* Vertex dots (non-first) */}
                {verts.slice(1).map((v, i) => (
                  <circle
                    key={i + 1}
                    cx={v.x}
                    cy={v.y}
                    r={4}
                    fill="#3B82F6"
                    stroke="#1E3A5F"
                    strokeWidth={1}
                    pointerEvents="none"
                  />
                ))}
                {/* First vertex — enlarged + highlighted when closeable, clickable */}
                <circle
                  cx={verts[0].x}
                  cy={verts[0].y}
                  r={canClose ? 7 : 4}
                  fill={canClose ? '#3B82F6' : '#3B82F6'}
                  fillOpacity={canClose ? 1 : 0.9}
                  stroke={canClose ? '#fff' : '#1E3A5F'}
                  strokeWidth={canClose ? 2 : 1}
                  pointerEvents="none"
                />
              </g>
            );
          })()}

          {/* Marquee selection rectangle */}
          {interaction?.type === 'marquee' && marqueeEnd && (() => {
            const x0 = (interaction as MarqueeState).startWorldX;
            const y0 = (interaction as MarqueeState).startWorldY;
            const mx = Math.min(x0, marqueeEnd.x);
            const my = Math.min(y0, marqueeEnd.y);
            const mw = Math.abs(marqueeEnd.x - x0);
            const mh = Math.abs(marqueeEnd.y - y0);
            return (
              <rect
                x={mx} y={my} width={mw} height={mh}
                fill="#3B82F6" fillOpacity={0.08}
                stroke="#3B82F6" strokeWidth={1 / zoom}
                strokeOpacity={0.6} strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                pointerEvents="none"
              />
            );
          })()}

          {/* POIs layer (on top of zones) */}
          {visiblePOIs.map((poi) => {
            const visualPOI = getPOIVisualProps(poi);
            return (
              <POIRenderer
                key={poi.id}
                poi={visualPOI}
                isSelected={selectedIds.includes(poi.id)}
                isHovered={hoveredId === poi.id}
                showLabel={showLabels}
                zoom={zoom}
                onSelect={handleEntitySelect}
                onHover={setHovered}
                onMoveStart={handlePOIMoveStart}
                onContextMenu={handleContextMenu}
              />
            );
          })}
        </g>

        {/* HUD overlay: zoom level */}
        <text
          x={12}
          y={24}
          fill="#6B7280"
          fontSize={11}
          fontFamily="monospace"
          pointerEvents="none"
        >
          {`${Math.round(zoom * 100)}%`}
        </text>

        {/* Polygon creation hint */}
        {polygonCreation && (
          <text
            x={12}
            y={42}
            fill="#9CA3AF"
            fontSize={10}
            fontFamily="system-ui, sans-serif"
            pointerEvents="none"
          >
            {polygonCreation.vertices.length < 3
              ? `Click to add vertices (${polygonCreation.vertices.length}/3 min)`
              : 'Click first vertex to close — or press Enter'}
          </text>
        )}
      </svg>

      {/* Zone creation modal (rendered as HTML overlay) */}
      {zoneCreation && (
        <ZoneCreationModal
          position={{ x: zoneCreation.screenX, y: zoneCreation.screenY }}
          onSelect={handleCreateZone}
          onCancel={() => setZoneCreation(null)}
        />
      )}

      {/* Right-click context menu */}
      {contextMenu && (
        <>
          {/* Invisible backdrop to dismiss on click outside */}
          <div
            className="fixed inset-0 z-50"
            onMouseDown={() => setContextMenu(null)}
          />
          <div
            className="fixed z-50 min-w-[140px] rounded-md border border-border bg-panel shadow-lg py-1"
            style={{
              left: contextMenu.screenX,
              top: contextMenu.screenY,
            }}
          >
            <button
              className="w-full text-left px-3 py-1.5 text-xs text-text hover:bg-white/10 transition-colors"
              onMouseDown={(e) => { e.stopPropagation(); handleBringToFront(); }}
            >
              Bring to Front
            </button>
            <button
              className="w-full text-left px-3 py-1.5 text-xs text-text hover:bg-white/10 transition-colors"
              onMouseDown={(e) => { e.stopPropagation(); handleSendToBack(); }}
            >
              Send to Back
            </button>
          </div>
        </>
      )}
    </div>
  );
}
