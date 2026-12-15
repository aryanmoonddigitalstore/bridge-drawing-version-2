import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BridgeVariableCategory,
  BridgeVariableValues,
  DeclarativeBridgeTemplate,
  getDefaultVariableValues,
} from '../../model/bridgeTemplates';

interface DeclarativeVariablePanelProps {
  template: DeclarativeBridgeTemplate;
  values: BridgeVariableValues;
  onChange: (next: BridgeVariableValues) => void;
  selectedBarMark: string | null;
  onSelectBarMark: (mark: string | null) => void;
}

export const DeclarativeVariablePanel: React.FC<DeclarativeVariablePanelProps> = ({
  template,
  values,
  onChange,
  selectedBarMark,
  onSelectBarMark,
}) => {
  const [activeCat, setActiveCat] = useState<'all' | BridgeVariableCategory>('size');

  const filteredVars = useMemo(() => {
    return template.variables.filter((v) => {
      if (activeCat === 'all') return true;
      if (activeCat === 'spacing') return v.category === 'spacing' || v.category === 'count';
      return v.category === activeCat;
    });
  }, [template.variables, activeCat]);

  const handleUpdateKey = (key: string, rawVal: number, min: number, max: number) => {
    if (!Number.isFinite(rawVal)) return;
    const clamped = Math.min(max, Math.max(min, rawVal));
    onChange({
      ...values,
      [key]: clamped,
    });
  };

  const handleReset = () => {
    onChange(getDefaultVariableValues(template));
  };

  return (
    <aside
      aria-label={`${template.name} input variables`}
      className="w-full lg:w-[350px] bg-white border border-slate-200 rounded-md flex flex-col max-h-full overflow-hidden"
    >
      <div className="px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-xs font-bold text-slate-900 truncate">{template.name}</h2>
          <p className="text-[11px] text-slate-500 truncate">
            {template.variables.length} Parametric Size, Spacing &amp; Dia Inputs
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 rounded hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div
        className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 border-b border-slate-200 shrink-0"
        role="tablist"
        aria-label="Variable categories"
      >
        {(
          [
            { id: 'size', label: 'Sizes' },
            { id: 'dia', label: 'Bar Dia' },
            { id: 'spacing', label: 'Spacing' },
            { id: 'all', label: 'All' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeCat === tab.id}
            onClick={() => setActiveCat(tab.id)}
            className={`py-1 px-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              activeCat === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Parametric Inputs List */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {filteredVars.map((v) => {
          const curVal = values[v.key] ?? v.defaultValue;
          const isBarSelected = Boolean(v.barMark && v.barMark === selectedBarMark);

          return (
            <div
              key={v.key}
              onClick={() => {
                if (v.barMark) onSelectBarMark(v.barMark);
              }}
              className={`p-2.5 rounded border transition-colors ${
                isBarSelected
                  ? 'border-red-400 bg-red-50/40'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor={`var-${template.id}-${v.key}`}
                  className="text-xs font-semibold text-slate-800 leading-snug"
                >
                  {v.label}
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                  {v.min}–{v.max} {v.unit}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  aria-label={`${v.label} slider`}
                  min={v.min}
                  max={v.max}
                  step={v.step ?? 10}
                  value={curVal}
                  onChange={(e) => handleUpdateKey(v.key, Number(e.target.value), v.min, v.max)}
                  className="flex-1 accent-slate-900 cursor-pointer"
                />
                <input
                  id={`var-${template.id}-${v.key}`}
                  type="number"
                  min={v.min}
                  max={v.max}
                  step={v.step ?? 1}
                  value={curVal}
                  onChange={(e) => handleUpdateKey(v.key, Number(e.target.value), v.min, v.max)}
                  className="w-20 px-2 py-1 text-xs font-mono font-semibold tabular-nums text-right bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
