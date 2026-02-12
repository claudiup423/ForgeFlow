'use client';

import { useState, useCallback } from 'react';
import { Move, RotateCw, Maximize } from 'lucide-react';
import { ToolButton } from '@/components/layout';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PreviewTool = 'move' | 'rotate' | 'scale';

interface AssetBinding {
  label: string;
  key: string;
  bound: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PreviewToolbar() {
  const [activeTool, setActiveTool] = useState<PreviewTool>('move');

  const [bindings, setBindings] = useState<AssetBinding[]>([
    { label: 'Player Start', key: 'player_start', bound: false },
    { label: 'Enemy Spawner', key: 'enemy_spawner', bound: false },
    { label: 'Loot Chest', key: 'loot_chest', bound: false },
  ]);

  const handleToolSelect = useCallback((tool: PreviewTool) => {
    setActiveTool(tool);
  }, []);

  const toggleBinding = useCallback((key: string) => {
    setBindings((prev) =>
      prev.map((b) => (b.key === key ? { ...b, bound: !b.bound } : b)),
    );
  }, []);

  return (
    <aside className="glass-panel z-20 flex w-16 flex-col items-center gap-1 border-r border-border py-3">
      {/* Transform tools */}
      <ToolButton
        icon={<Move size={18} />}
        label="Move"
        isActive={activeTool === 'move'}
        onClick={() => handleToolSelect('move')}
      />
      <ToolButton
        icon={<RotateCw size={18} />}
        label="Rotate"
        isActive={activeTool === 'rotate'}
        onClick={() => handleToolSelect('rotate')}
      />
      <ToolButton
        icon={<Maximize size={18} />}
        label="Scale"
        isActive={activeTool === 'scale'}
        onClick={() => handleToolSelect('scale')}
      />

      {/* Separator */}
      <div className="my-2 h-px w-10 bg-border" />

      {/* Asset binding section */}
      <div className="flex flex-col items-center gap-2 px-1">
        <span className="text-[9px] font-semibold uppercase tracking-wider text-textMuted">
          Assets
        </span>
        {bindings.map((binding) => (
          <button
            key={binding.key}
            type="button"
            onClick={() => toggleBinding(binding.key)}
            title={`${binding.label}: ${binding.bound ? 'Bound' : 'Unbound'}`}
            className={`flex w-14 flex-col items-center gap-0.5 rounded p-1.5 text-center transition-all duration-200 ${
              binding.bound
                ? 'bg-primary/15 text-primary border border-primary/25'
                : 'text-textMuted hover:bg-white/5 hover:text-text'
            }`}
          >
            <span className="text-[9px] font-medium leading-tight">
              {binding.label}
            </span>
            <span
              className={`text-[8px] font-semibold ${
                binding.bound ? 'text-success' : 'text-textMuted'
              }`}
            >
              {binding.bound ? '(Bound)' : '(Unbound)'}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}
