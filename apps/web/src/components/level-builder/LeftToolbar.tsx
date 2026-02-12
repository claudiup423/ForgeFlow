'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  MousePointer2,
  SquarePlus,
  Route as RouteIcon,
  MapPin,
  Eraser,
  Square,
  Circle,
  Pentagon,
  Flag,
} from 'lucide-react';
import { useStore } from '@/store';
import { ToolButton } from '@/components/layout';
import type { EditorTool, ZoneShape } from '@forgeflow/schemas';
import { cn } from '@/lib/cn';

// ---------------------------------------------------------------------------
// Tool definitions
// ---------------------------------------------------------------------------

interface ToolDef {
  id: EditorTool;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
  group: 'creation' | 'utility';
}

const TOOLS: ToolDef[] = [
  {
    id: 'zone',
    label: 'Zone',
    shortcut: 'Z',
    icon: <SquarePlus size={18} />,
    group: 'creation',
  },
  {
    id: 'route',
    label: 'Route',
    shortcut: 'R',
    icon: <RouteIcon size={18} />,
    group: 'creation',
  },
  {
    id: 'poi',
    label: 'POI',
    shortcut: 'P',
    icon: <MapPin size={18} />,
    group: 'creation',
  },
  {
    id: 'objective',
    label: 'Objective',
    shortcut: 'O',
    icon: <Flag size={18} />,
    group: 'creation',
  },
  {
    id: 'select',
    label: 'Select',
    shortcut: 'S',
    icon: <MousePointer2 size={18} />,
    group: 'utility',
  },
  {
    id: 'eraser',
    label: 'Eraser',
    shortcut: 'E',
    icon: <Eraser size={18} />,
    group: 'utility',
  },
];

// ---------------------------------------------------------------------------
// Shape picker definitions
// ---------------------------------------------------------------------------

interface ShapeDef {
  id: ZoneShape;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}

const SHAPES: ShapeDef[] = [
  { id: 'rectangle', label: 'Rectangle', shortcut: '1', icon: <Square size={14} /> },
  { id: 'circle', label: 'Circle', shortcut: '2', icon: <Circle size={14} /> },
  { id: 'polygon', label: 'Polygon', shortcut: '3', icon: <Pentagon size={14} /> },
];

// ---------------------------------------------------------------------------
// Shape picker flyout (portaled to body so it escapes sidebar overflow)
// ---------------------------------------------------------------------------

function ShapePickerFlyout({
  anchorRef,
  activeShape,
  onSelect,
}: {
  anchorRef: React.RefObject<HTMLDivElement | null>;
  activeShape: ZoneShape;
  onSelect: (shape: ZoneShape) => void;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    function update() {
      const el = anchorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setPos({
        top: rect.top,
        left: rect.right + 8,
      });
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [anchorRef]);

  if (!pos) return null;

  return createPortal(
    <div
      className={cn(
        'fixed z-[9999]',
        'flex flex-col gap-0.5 p-1 rounded-md',
        'bg-panel border border-border shadow-lg',
      )}
      style={{ top: pos.top, left: pos.left }}
    >
      {SHAPES.map((shape) => (
        <button
          key={shape.id}
          onClick={() => onSelect(shape.id)}
          title={`${shape.label} (${shape.shortcut})`}
          className={cn(
            'w-7 h-7 flex items-center justify-center rounded',
            'transition-colors duration-150',
            activeShape === shape.id
              ? 'bg-primary/20 text-primary'
              : 'text-textMuted hover:text-text hover:bg-white/5',
          )}
        >
          {shape.icon}
        </button>
      ))}
    </div>,
    document.body,
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LeftToolbar() {
  const activeTool = useStore((s) => s.activeTool);
  const activeZoneShape = useStore((s) => s.activeZoneShape);
  const setTool = useStore((s) => s.setTool);
  const setZoneShape = useStore((s) => s.setZoneShape);
  const zoneButtonRef = useRef<HTMLDivElement>(null);

  const handleSelectTool = useCallback(
    (tool: EditorTool) => {
      setTool(tool);
    },
    [setTool],
  );

  const creationTools = TOOLS.filter((t) => t.group === 'creation');
  const utilityTools = TOOLS.filter((t) => t.group === 'utility');

  return (
    <>
      {/* Creation tools */}
      {creationTools.map((tool) => (
        <div key={tool.id} ref={tool.id === 'zone' ? zoneButtonRef : undefined}>
          <ToolButton
            icon={tool.icon}
            label={tool.label}
            shortcut={tool.shortcut}
            isActive={activeTool === tool.id}
            onClick={() => handleSelectTool(tool.id)}
          />
        </div>
      ))}

      {/* Shape picker flyout (portaled to body) */}
      {activeTool === 'zone' && (
        <ShapePickerFlyout
          anchorRef={zoneButtonRef}
          activeShape={activeZoneShape}
          onSelect={setZoneShape}
        />
      )}

      {/* Separator */}
      <div className="w-10 h-px bg-border my-1" />

      {/* Utility tools */}
      {utilityTools.map((tool) => (
        <ToolButton
          key={tool.id}
          icon={tool.icon}
          label={tool.label}
          shortcut={tool.shortcut}
          isActive={activeTool === tool.id}
          onClick={() => handleSelectTool(tool.id)}
        />
      ))}
    </>
  );
}
