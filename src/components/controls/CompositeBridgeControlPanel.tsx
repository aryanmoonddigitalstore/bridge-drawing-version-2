import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CompositeCommonVariables,
  computeCompositeDerivedMetrics,
  DEFAULT_COMPOSITE_SUITE,
} from '../../model/compositeBridgeSuite';

interface CompositeBridgeControlPanelProps {
  vars: CompositeCommonVariables;
  onChange: (next: CompositeCommonVariables) => void;
}

interface FieldDef {
  key: keyof CompositeCommonVariables;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}

const GROUPS: Array<{ title: string; fields: FieldDef[] }> = [
  {
    title: 'Superstructure & Steel Plate Girder',
    fields: [
      { key: 'numSpans', label: 'No. of Spans', unit: 'nos', min: 1, max: 8, step: 1 },
      { key: 'spanLength', label: 'Span C/C Exp. Joint', unit: 'mm', min: 10000, max: 50000, step: 500 },
      { key: 'deckWidth', label: 'Overall Deck Width', unit: 'mm', min: 7500, max: 18000, step: 100 },
      { key: 'carriagewayWidth', label: 'Clear Carriageway', unit: 'mm', min: 6500, max: 16500, step: 100 },
      { key: 'numGirders', label: 'No. of Steel Girders', unit: 'nos', min: 2, max: 8, step: 1 },
      { key: 'girderSpacing', label: 'Girder Spacing c/c', unit: 'mm', min: 1800, max: 4200, step: 50 },
      { key: 'steelWebDepth', label: 'Steel Web Depth (hw)', unit: 'mm', min: 800, max: 2800, step: 50 },
      { key: 'steelTopFlangeW', label: 'Top Flange Width', unit: 'mm', min: 250, max: 800, step: 10 },
      { key: 'steelBotFlangeW', label: 'Bot Flange Width', unit: 'mm', min: 300, max: 1000, step: 10 },
      { key: 'deckSlabThickness', label: 'Deck Slab Thickness', unit: 'mm', min: 200, max: 350, step: 10 },
      { key: 'haunchDepth', label: 'Haunch Depth', unit: 'mm', min: 50, max: 200, step: 10 },
    ],
  },
  {
    title: 'Deck Slab & Crash Barrier Rebar',
    fields: [
      { key: 'deckTopDia', label: 'Mark 1 Top Trans Dia', unit: 'mm', min: 10, max: 20, step: 2 },
      { key: 'deckTopSpacing', label: 'Mark 1 Top Spacing', unit: 'mm', min: 75, max: 200, step: 5 },
      { key: 'deckBotDia', label: 'Mark 2 Bot Trans Dia', unit: 'mm', min: 10, max: 20, step: 2 },
      { key: 'deckBotSpacing', label: 'Mark 2 Bot Spacing', unit: 'mm', min: 75, max: 200, step: 5 },
      { key: 'deckDistDia', label: 'Marks 4/5 Dist Dia', unit: 'mm', min: 8, max: 16, step: 2 },
      { key: 'deckDistSpacing', label: 'Marks 4/5 Spacing', unit: 'mm', min: 100, max: 250, step: 10 },
      { key: 'cbLoopDia', label: 'Mark 15 CB Loop Dia', unit: 'mm', min: 10, max: 16, step: 2 },
      { key: 'cbLoopSpacing', label: 'Mark 15 CB Spacing', unit: 'mm', min: 100, max: 200, step: 10 },
    ],
  },
  {
    title: 'Wall Abutment & Dirt Wall',
    fields: [
      { key: 'abutStemThick', label: 'Abutment Stem Thick', unit: 'mm', min: 600, max: 1800, step: 50 },
      { key: 'abutStemHeight', label: 'Abutment Stem Height', unit: 'mm', min: 2500, max: 12000, step: 100 },
      { key: 'dirtWallThick', label: 'Dirt Wall Thickness', unit: 'mm', min: 250, max: 600, step: 25 },
      { key: 'abutMainDia', label: 'Stem Vertical Dia', unit: 'mm', min: 12, max: 32, step: 2 },
      { key: 'abutMainSpacing', label: 'Stem Vertical Spacing', unit: 'mm', min: 100, max: 250, step: 10 },
    ],
  },
  {
    title: 'Wall Pier & Pier Cap',
    fields: [
      { key: 'pierWallThick', label: 'Pier Wall Thickness', unit: 'mm', min: 800, max: 2000, step: 50 },
      { key: 'pierShaftHeight', label: 'Pier Shaft Height', unit: 'mm', min: 3000, max: 16000, step: 100 },
      { key: 'pierCapDepth', label: 'Pier Cap Depth', unit: 'mm', min: 900, max: 2400, step: 50 },
      { key: 'pierVertDia', label: 'Pier Vertical Dia', unit: 'mm', min: 16, max: 32, step: 2 },
      { key: 'pierCapMainDia', label: 'Pier Cap Main Dia', unit: 'mm', min: 20, max: 32, step: 2 },
      { key: 'pierCapMainCount', label: 'Pier Cap Main Nos', unit: 'nos', min: 8, max: 32, step: 2 },
    ],
  },
  {
    title: 'Pile Cap & Bored Piles (IRC:78)',
    fields: [
      { key: 'pileDia', label: 'Bored Pile Diameter', unit: 'mm', min: 800, max: 1800, step: 100 },
      { key: 'pileLength', label: 'Pile Length', unit: 'mm', min: 8000, max: 35000, step: 500 },
      { key: 'pilesLong', label: 'Piles (Longitudinal)', unit: 'nos', min: 1, max: 4, step: 1 },
      { key: 'pilesTrans', label: 'Piles (Transverse)', unit: 'nos', min: 2, max: 6, step: 1 },
      { key: 'pileCapDepth', label: 'Pile Cap Depth', unit: 'mm', min: 1200, max: 2800, step: 100 },
      { key: 'pileCapBotDia', label: 'Pile Cap Bot Dia', unit: 'mm', min: 16, max: 32, step: 2 },
      { key: 'pileCapBotSpacing', label: 'Pile Cap Bot Spacing', unit: 'mm', min: 100, max: 200, step: 5 },
      { key: 'pileMainDia', label: 'Pile Main Bar Dia', unit: 'mm', min: 16, max: 32, step: 2 },
      { key: 'pileMainCount', label: 'Pile Main Bar Nos', unit: 'nos', min: 10, max: 32, step: 2 },
    ],
  },
  {
    title: 'Hydraulic & Vertical Levels (m)',
    fields: [
      { key: 'frlM', label: 'F.R.L.', unit: 'm', min: 50, max: 500, step: 0.1 },
      { key: 'hflM', label: 'H.F.L.', unit: 'm', min: 50, max: 500, step: 0.1 },
      { key: 'bedLevelM', label: 'Bed Level', unit: 'm', min: 40, max: 500, step: 0.1 },
      { key: 'scourLevelM', label: 'Scour Level', unit: 'm', min: 30, max: 500, step: 0.1 },
      { key: 'foundingLevelM', label: 'Founding Toe RL', unit: 'm', min: 10, max: 500, step: 0.5 },
    ],
  },
];

export const CompositeBridgeControlPanel: React.FC<CompositeBridgeControlPanelProps> = ({
  vars,
  onChange,
}) => {
  const derived = computeCompositeDerivedMetrics(vars);

  const setNum = (key: keyof CompositeCommonVariables, raw: string) => {
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    onChange({ ...vars, [key]: val });
  };

  return (
    <div className="h-full flex flex-col bg-white border border-slate-200 rounded-md overflow-hidden">
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
        <div>
          <h3 className="text-xs font-bold text-slate-900">Composite Bridge Variables</h3>
          <p className="text-[11px] text-slate-500 font-mono">
            Synced across all 15 sheets · {(derived.totalBridgeLengthMm / 1000).toFixed(1)}m · {derived.totalPilesBridge} piles
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_COMPOSITE_SUITE)}
          title="Reset to defaults"
          className="p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-200/70"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Project Title */}
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-slate-600">Project Title</label>
          <input
            type="text"
            value={vars.projectName}
            onChange={(e) => onChange({ ...vars, projectName: e.target.value })}
            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:outline-none focus:border-slate-900"
          />
        </div>

        {GROUPS.map((grp) => (
          <div key={grp.title} className="space-y-2 pt-2 border-t border-slate-100">
            <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              {grp.title}
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {grp.fields.map((f) => {
                const cur = Number(vars[f.key]);
                return (
                  <div key={String(f.key)} className="flex items-center justify-between gap-2">
                    <label className="text-xs text-slate-700 truncate">{f.label}</label>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        value={cur}
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        onChange={(e) => setNum(f.key, e.target.value)}
                        className="w-20 px-1.5 py-0.5 text-xs font-mono text-right border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                      />
                      <span className="text-[10px] font-mono text-slate-400 w-7">{f.unit}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
