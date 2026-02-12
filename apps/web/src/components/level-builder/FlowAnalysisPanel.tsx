'use client';

import { useMemo, useCallback } from 'react';
import { useStore } from '@/store';
import { analyzeFlow, exportNavGraph } from '@/lib/flowAnalysis';
import { cn } from '@/lib/cn';

const TYPE_COLORS: Record<string, string> = {
  spawn: '#22C55E',
  combat: '#EF4444',
  boss: '#A855F7',
  safe: '#3B82F6',
  puzzle: '#F59E0B',
  loot: '#06B6D4',
  water: '#3B82F6',
  volcano: '#F97316',
  canyon: '#8B5CF6',
  glacier: '#EC4899',
  swamp: '#84CC16',
};

export function FlowAnalysisPanel() {
  const zones = useStore((s) => s.zones);
  const routes = useStore((s) => s.routes);
  const select = useStore((s) => s.select);

  const zoneList = useMemo(() => Object.values(zones), [zones]);
  const routeList = useMemo(() => Object.values(routes), [routes]);

  const analysis = useMemo(
    () => analyzeFlow(zoneList, routeList),
    [zoneList, routeList],
  );

  const handleExportNavGraph = useCallback(() => {
    const navGraph = exportNavGraph(zoneList, routeList);
    const json = JSON.stringify(navGraph, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nav-graph.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [zoneList, routeList]);

  if (zoneList.length === 0) {
    return (
      <div className="px-3 py-4 text-xs text-textMuted text-center">
        Add zones and routes to see flow analysis
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 px-3 py-2">
      {/* Graph overview */}
      <Section label="Graph">
        <div className="text-xs text-textMuted space-y-0.5">
          <div>{analysis.nodes.length} nodes, {analysis.edges.length} edges</div>
          <div>{analysis.componentCount} component{analysis.componentCount !== 1 ? 's' : ''}</div>
        </div>
      </Section>

      {/* Adjacency list */}
      <Section label="Adjacency">
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {analysis.nodes.map((node) => (
            <button
              key={node.id}
              className="flex items-center gap-1.5 text-xs w-full text-left hover:bg-white/5 rounded px-1 py-0.5"
              onClick={() => select(node.id, 'zone')}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: TYPE_COLORS[node.type] ?? '#6B7280' }}
              />
              <span className="text-text truncate">{node.label}</span>
              <span className="text-textMuted ml-auto shrink-0">
                {node.inDegree}in {node.outDegree}out
              </span>
            </button>
          ))}
        </div>
      </Section>

      {/* Issues */}
      {(analysis.noIncoming.length > 0 || analysis.noOutgoing.length > 0 || analysis.isolated.length > 0 || analysis.loops.length > 0) && (
        <Section label="Issues">
          {analysis.isolated.length > 0 && (
            <IssueGroup
              label="Isolated Zones"
              severity="error"
              ids={analysis.isolated}
              zones={zones}
              onSelect={(id) => select(id, 'zone')}
            />
          )}
          {analysis.noOutgoing.length > 0 && (
            <IssueGroup
              label="Dead Ends (no outgoing)"
              severity="warning"
              ids={analysis.noOutgoing}
              zones={zones}
              onSelect={(id) => select(id, 'zone')}
            />
          )}
          {analysis.noIncoming.length > 0 && (
            <IssueGroup
              label="Entry Points (no incoming)"
              severity="info"
              ids={analysis.noIncoming}
              zones={zones}
              onSelect={(id) => select(id, 'zone')}
            />
          )}
          {analysis.loops.length > 0 && (
            <div className="mt-1">
              <span className="text-[10px] text-yellow-400">
                {analysis.loops.length} cycle{analysis.loops.length !== 1 ? 's' : ''} detected
              </span>
            </div>
          )}
        </Section>
      )}

      {/* Difficulty progression (color ramp) */}
      <Section label="Difficulty Progression">
        <div className="flex gap-0.5">
          {analysis.nodes.map((node) => (
            <div
              key={node.id}
              className="flex-1 h-4 rounded-sm cursor-pointer"
              title={`${node.label} (${node.type})`}
              style={{ background: TYPE_COLORS[node.type] ?? '#6B7280' }}
              onClick={() => select(node.id, 'zone')}
            />
          ))}
        </div>
        <div className="flex justify-between text-[9px] text-textMuted mt-0.5">
          <span>Start</span>
          <span>End</span>
        </div>
      </Section>

      {/* Export */}
      <button
        onClick={handleExportNavGraph}
        className={cn(
          'w-full py-1.5 rounded border border-border bg-background',
          'text-xs text-textMuted hover:text-text hover:bg-white/5 transition-colors',
        )}
      >
        Export Nav Graph JSON
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-textMuted mb-1">
        {label}
      </div>
      {children}
    </div>
  );
}

function IssueGroup({
  label,
  severity,
  ids,
  zones,
  onSelect,
}: {
  label: string;
  severity: 'error' | 'warning' | 'info';
  ids: string[];
  zones: Record<string, { label: string }>;
  onSelect: (id: string) => void;
}) {
  const color =
    severity === 'error' ? 'text-red-400' :
    severity === 'warning' ? 'text-yellow-400' : 'text-blue-400';

  return (
    <div className="mb-1">
      <span className={cn('text-[10px]', color)}>{label}</span>
      <div className="ml-2 space-y-0.5">
        {ids.map((id) => (
          <button
            key={id}
            className="text-[10px] text-textMuted hover:text-text block"
            onClick={() => onSelect(id)}
          >
            {zones[id]?.label ?? id}
          </button>
        ))}
      </div>
    </div>
  );
}
