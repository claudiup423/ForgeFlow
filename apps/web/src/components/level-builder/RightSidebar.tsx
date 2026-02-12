'use client';

import { useState } from 'react';
import { OutlinerPanel } from './OutlinerPanel';
import { InspectorPanel } from './InspectorPanel';
import { MetricsPanel } from './MetricsPanel';
import { FlowAnalysisPanel } from './FlowAnalysisPanel';
import { UnitConfigPanel } from './UnitConfigPanel';
import { DesignAssistant } from './DesignAssistant';
import { cn } from '@/lib/cn';

// ---------------------------------------------------------------------------
// Collapsible section wrapper
// ---------------------------------------------------------------------------

function Section({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-border last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'flex items-center justify-between w-full px-3 py-2',
          'text-[11px] font-semibold uppercase tracking-wider text-textMuted',
          'hover:bg-white/5 transition-colors',
        )}
      >
        <span>{title}</span>
        <span className="text-[8px]">{open ? '\u25BC' : '\u25B6'}</span>
      </button>
      {open && <div className="pb-2">{children}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab types
// ---------------------------------------------------------------------------

type SidebarTab = 'outliner' | 'assistant';

// ---------------------------------------------------------------------------
// RightSidebar — Tabbed: Outliner | AI Assistant
// ---------------------------------------------------------------------------

export function RightSidebar() {
  const [activeTab, setActiveTab] = useState<SidebarTab>('outliner');

  return (
    <div className="flex flex-col">
      {/* Tab bar — sticky so it stays visible while content scrolls */}
      <div className="flex border-b border-border sticky top-0 z-10 bg-panel">
        <button
          onClick={() => setActiveTab('outliner')}
          className={cn(
            'flex-1 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider transition-colors',
            activeTab === 'outliner'
              ? 'text-text border-b-2 border-primary'
              : 'text-textMuted hover:text-text hover:bg-white/5',
          )}
        >
          Outliner
        </button>
        <button
          onClick={() => setActiveTab('assistant')}
          className={cn(
            'flex-1 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider transition-colors',
            activeTab === 'assistant'
              ? 'text-text border-b-2 border-primary'
              : 'text-textMuted hover:text-text hover:bg-white/5',
          )}
        >
          AI Assistant
        </button>
      </div>

      {/* Tab content */}
      {activeTab === 'outliner' ? (
        <>
          <Section title="Outliner">
            <OutlinerPanel />
          </Section>

          <Section title="Inspector">
            <InspectorPanel />
          </Section>

          <Section title="Metrics" defaultOpen={false}>
            <MetricsPanel />
          </Section>

          <Section title="Flow Analysis" defaultOpen={false}>
            <FlowAnalysisPanel />
          </Section>

          <Section title="Units & Scale" defaultOpen={false}>
            <UnitConfigPanel />
          </Section>
        </>
      ) : (
        <DesignAssistant />
      )}
    </div>
  );
}
