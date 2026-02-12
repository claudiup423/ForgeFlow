'use client';

import { useCallback, useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { ZONE_TYPES, ZONE_COLORS, type ZoneType } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Zone type display info
// ---------------------------------------------------------------------------

const ZONE_TYPE_INFO: Record<ZoneType, { label: string; description: string; icon: string }> = {
  spawn: { label: 'Spawn', description: 'Player starting area', icon: '\u25B2' },
  combat: { label: 'Combat', description: 'Enemy encounter zone', icon: '\u2694' },
  boss: { label: 'Boss', description: 'Boss fight arena', icon: '\u2620' },
  puzzle: { label: 'Puzzle', description: 'Puzzle / mechanic area', icon: '\u2699' },
  loot: { label: 'Loot', description: 'Treasure & rewards', icon: '\u2666' },
  safe: { label: 'Safe', description: 'Rest & recovery zone', icon: '\u2665' },
  water: { label: 'Water', description: 'Open water body', icon: '\u2248' },
  volcano: { label: 'Volcano', description: 'Volcanic terrain', icon: '\u2668' },
  canyon: { label: 'Canyon', description: 'Deep ravine / gorge', icon: '\u2229' },
  glacier: { label: 'Glacier', description: 'Frozen terrain', icon: '\u2744' },
  swamp: { label: 'Swamp', description: 'Marshy wetland', icon: '\u2663' },
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ZoneCreationModalProps {
  /** Screen position to render the modal at (top-left corner) */
  position: { x: number; y: number };
  onSelect: (type: ZoneType) => void;
  onCancel: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ZoneCreationModal({ position, onSelect, onCancel }: ZoneCreationModalProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onCancel();
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }

    // Delay adding the listener to avoid the same click that opened the modal closing it
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }, 10);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onCancel]);

  const handleSelectType = useCallback(
    (type: ZoneType) => {
      onSelect(type);
    },
    [onSelect],
  );

  return (
    <div
      ref={ref}
      className="absolute z-50 min-w-[200px] rounded border border-border bg-panel/95 backdrop-blur-md shadow-2xl py-1"
      style={{
        left: position.x,
        top: position.y,
      }}
    >
      <div className="px-3 py-2 border-b border-border">
        <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">
          Create Zone
        </span>
      </div>
      <div className="py-1">
        {ZONE_TYPES.map((type) => {
          const info = ZONE_TYPE_INFO[type];
          const color = ZONE_COLORS[type];

          return (
            <button
              key={type}
              onClick={() => handleSelectType(type)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2 text-left',
                'hover:bg-white/5 transition-colors duration-150',
                'focus-visible:outline-none focus-visible:bg-white/10',
              )}
            >
              {/* Color indicator */}
              <div
                className="w-8 h-8 rounded flex items-center justify-center text-sm shrink-0"
                style={{
                  backgroundColor: `${color}20`,
                  border: `1.5px solid ${color}50`,
                  color: color,
                }}
              >
                {info.icon}
              </div>

              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-text">{info.label}</span>
                <span className="text-[10px] text-textMuted truncate">{info.description}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
