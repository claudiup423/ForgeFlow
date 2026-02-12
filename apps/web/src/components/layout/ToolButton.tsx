'use client';

import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface ToolButtonProps {
  icon: ReactNode;
  label: string;
  shortcut?: string;
  isActive?: boolean;
  onClick: () => void;
}

export function ToolButton({ icon, label, shortcut, isActive, onClick }: ToolButtonProps) {
  return (
    <button
      onClick={onClick}
      title={shortcut ? `${label} (${shortcut.toUpperCase()})` : label}
      className={cn(
        'w-14 h-14 flex flex-col items-center justify-center gap-1 rounded transition-all duration-200',
        isActive
          ? 'bg-primary/20 text-primary border border-primary/30 shadow-[inset_0_0_12px_rgba(59,130,246,0.15)]'
          : 'text-textMuted hover:text-text hover:bg-white/5',
      )}
    >
      <div className="w-6 h-6 flex items-center justify-center">{icon}</div>
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}
