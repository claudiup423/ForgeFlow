'use client';

import { useStore } from '@/store';
import { SCALE_PRESETS, type UnitSystem } from '@/lib/units';
import { cn } from '@/lib/cn';

const INPUT_CLASS = cn(
  'appearance-none rounded border border-border bg-background px-2 py-1',
  'text-xs text-text w-full',
  'focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50',
);

export function UnitConfigPanel() {
  const unitConfig = useStore((s) => s.unitConfig);
  const setUnitConfig = useStore((s) => s.setUnitConfig);

  return (
    <div className="px-3 py-2 space-y-2">
      {/* Unit system toggle */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-textMuted w-14">
          System
        </span>
        <div className="flex gap-1 flex-1">
          {(['metric', 'imperial'] as UnitSystem[]).map((sys) => (
            <button
              key={sys}
              onClick={() => setUnitConfig({ system: sys })}
              className={cn(
                'flex-1 py-1 rounded text-xs transition-colors',
                unitConfig.system === sys
                  ? 'bg-primary/20 text-primary border border-primary/30'
                  : 'bg-background border border-border text-textMuted hover:text-text hover:bg-white/5',
              )}
            >
              {sys === 'metric' ? 'Metric' : 'Imperial'}
            </button>
          ))}
        </div>
      </div>

      {/* Scale preset */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-textMuted w-14">
          Scale
        </span>
        <select
          value={
            SCALE_PRESETS.find((p) => p.unitsPerMeter === unitConfig.unitsPerMeter)
              ? unitConfig.unitsPerMeter
              : 'custom'
          }
          onChange={(e) => {
            const val = e.target.value;
            if (val !== 'custom') {
              setUnitConfig({ unitsPerMeter: Number(val) });
            }
          }}
          className={INPUT_CLASS}
        >
          {SCALE_PRESETS.map((p) => (
            <option key={p.unitsPerMeter} value={p.unitsPerMeter}>
              {p.label}
            </option>
          ))}
          {!SCALE_PRESETS.some((p) => p.unitsPerMeter === unitConfig.unitsPerMeter) && (
            <option value="custom">Custom ({unitConfig.unitsPerMeter})</option>
          )}
        </select>
      </div>

      {/* Custom units per meter */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-textMuted w-14">
          Units/m
        </span>
        <input
          type="number"
          min={0.001}
          step={0.1}
          value={unitConfig.unitsPerMeter}
          onChange={(e) => {
            const val = Number(e.target.value);
            if (val > 0) setUnitConfig({ unitsPerMeter: val });
          }}
          className={INPUT_CLASS}
        />
      </div>

      <div className="text-[9px] text-textMuted">
        1 editor unit = {(1 / unitConfig.unitsPerMeter).toFixed(unitConfig.unitsPerMeter >= 1 ? 3 : 1)}{' '}
        {unitConfig.system === 'metric' ? 'm' : 'ft'}
      </div>
    </div>
  );
}
