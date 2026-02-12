'use client';

import { useMemo } from 'react';
import { useStore } from '@/store';
import { computeLevelMetrics } from '@/lib/metrics';
import { cn } from '@/lib/cn';

export function MetricsPanel() {
  const zones = useStore((s) => s.zones);
  const pois = useStore((s) => s.pois);
  const routes = useStore((s) => s.routes);

  const metrics = useMemo(
    () => computeLevelMetrics(zones, pois, routes),
    [zones, pois, routes],
  );

  return (
    <div className="flex flex-col gap-3 px-3 py-2">
      {/* Overview */}
      <Section label="Overview">
        <MetricRow label="Zones" value={metrics.zoneCount} />
        <MetricRow label="POIs" value={metrics.poiCount} />
        <MetricRow label="Routes" value={metrics.routeCount} />
        <MetricRow label="Total Area" value={`${metrics.totalArea.toLocaleString()} u\u00B2`} />
        <MetricRow
          label="Level Size"
          value={`${Math.round(metrics.levelBounds.width)} \u00D7 ${Math.round(metrics.levelBounds.height)}`}
        />
      </Section>

      {/* Connectivity */}
      <Section label="Connectivity">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                metrics.connectivityScore >= 80 ? 'bg-green-500' :
                metrics.connectivityScore >= 50 ? 'bg-yellow-500' : 'bg-red-500',
              )}
              style={{ width: `${metrics.connectivityScore}%` }}
            />
          </div>
          <span className="text-xs text-text font-mono w-10 text-right">
            {metrics.connectivityScore}%
          </span>
        </div>
      </Section>

      {/* Zone breakdown */}
      {metrics.zoneCountByType.length > 0 && (
        <Section label="Zones by Type">
          {metrics.zoneCountByType.map((entry) => (
            <MetricRow
              key={entry.type}
              label={entry.type}
              value={entry.count}
            />
          ))}
        </Section>
      )}

      {/* Area coverage */}
      {metrics.areaCoverageByType.length > 0 && (
        <Section label="Area Coverage">
          {metrics.areaCoverageByType.map((entry) => (
            <div key={entry.type} className="flex items-center gap-2 py-0.5">
              <span className="text-[10px] text-textMuted w-16 truncate">{entry.type}</span>
              <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary/60"
                  style={{ width: `${entry.percentage}%` }}
                />
              </div>
              <span className="text-[10px] text-textMuted w-10 text-right font-mono">
                {entry.percentage}%
              </span>
            </div>
          ))}
        </Section>
      )}

      {/* POI Density */}
      <Section label="Density">
        <MetricRow label="POI Density" value={`${metrics.poiDensity}/10k u\u00B2`} />
        {metrics.enemyDensityByZone.length > 0 && (
          <>
            <div className="text-[9px] text-textMuted mt-1 mb-0.5">Enemy density by zone:</div>
            {metrics.enemyDensityByZone.map((entry) => (
              <MetricRow
                key={entry.zoneId}
                label={entry.label}
                value={`${entry.enemyCount} (${entry.density}/10k)`}
              />
            ))}
          </>
        )}
      </Section>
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

function MetricRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span className="text-xs text-textMuted">{label}</span>
      <span className="text-xs text-text font-mono">{value}</span>
    </div>
  );
}
