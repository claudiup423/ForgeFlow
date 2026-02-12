'use client';

import { ForgeFlowLogo } from '@/components/icons';
import { Button } from '@/components/ui';
import { StepNavigation } from './StepNavigation';
import { Save, User } from 'lucide-react';

export function TopBar() {
  return (
    <header className="h-14 border-b border-border bg-panel/80 backdrop-blur-md flex items-center justify-between px-4">
      {/* Left: Logo + Brand */}
      <div className="flex items-center gap-3">
        <ForgeFlowLogo size={32} />
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-text tracking-wide">
            FORGEFLOW
          </span>
          <span className="text-[10px] text-textMuted uppercase tracking-widest">
            Studio
          </span>
        </div>
      </div>

      {/* Center: Step Navigation */}
      <StepNavigation />

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        <Button variant="primary" size="sm">
          <Save size={14} />
          Save
        </Button>
        <button className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center hover:bg-gray-600 transition-colors">
          <User size={16} className="text-textMuted" />
        </button>
      </div>
    </header>
  );
}
