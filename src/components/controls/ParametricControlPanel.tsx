import React, { useState } from 'react';
import { RotateCcw, Search, AlertTriangle } from 'lucide-react';
import {
  computeLongitudinalMetrics,
  computeMeshM1Geometry,
} from '../../model/girderGeometry';
import {
  BarMarkId,
  DEFAULT_GIRDER_PARAMS,
  GIRDER_PRESETS,
  GirderDrawingParams,
  ValidationIssue,
} from '../../model/girderParams';

export type ControlTab = 'geometry' | 'bars' | 'mesh' | 'notes';

interface ParametricControlPanelProps {
  params: GirderDrawingParams;
  onChange: (next: GirderDrawingParams) => void;
  activeTab: ControlTab;
  onTabChange: (tab: ControlTab) => void;
  selectedBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId | null) => void;
  validationIssues: ValidationIssue[];
}

interface NumInputProps {
  id: string;
  label: string;
  unit?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
}

const NumInput: React.FC<NumInputProps> = ({
  id,
  label,
  unit = 'mm',
  value,
  min = 1,
  max = 50000,
  step = 10,
  onChange,
}) => {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-slate-600 flex items-center justify-between">
        <span>{label}</span>
        {unit && <span className="text-[11px] font-mono text-slate-400">{unit}</span>}
      </label>
      <input
        id={id}
        type="number"
        value={Number.isNaN(value) ? '' : value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (!Number.isNaN(parsed)) {
            onChange(parsed);
          }
        }}
        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
      />
    </div>
  );
};

export const ParametricControlPanel: React.FC<ParametricControlPanelProps> = ({
  params,
  onChange,
  activeTab,
  onTabChange,
  selectedBar,
  onSelectBar,
  validationIssues,
}) => {
  const [barSearch, setBarSearch] = useState('');
  const [presetId, setPresetId] = useState('ref-45m');

  const g = params.geometry;
  const b = params.bars;
  const n = params.notes;
  const tb = params.titleBlock;
  const metrics = computeLongitudinalMetrics(params);
  const meshGeom = computeMeshM1Geometry(params);

  const updateGeom = <K extends keyof GirderDrawingParams['geometry']>(
    key: K,
    value: GirderDrawingParams['geometry'][K]
  ) => {
    onChange({
      ...params,
      geometry: {
        ...params.geometry,
        [key]: value,
      },
    });
  };

  const updateNotes = <K extends keyof GirderDrawingParams['notes']>(
    key: K,
    value: GirderDrawingParams['notes'][K]
  ) => {
    onChange({
      ...params,
      notes: {
        ...params.notes,
        [key]: value,
      },
    });
  };

  const updateTitle = <K extends keyof GirderDrawingParams['titleBlock']>(
    key: K,
    value: GirderDrawingParams['titleBlock'][K]
  ) => {
    onChange({
      ...params,
      titleBlock: {
        ...params.titleBlock,
        [key]: value,
      },
    });
  };

  const matchesSearch = (mark: string, desc: string) => {
    if (!barSearch.trim()) return true;
    const q = barSearch.trim().toLowerCase();
    return mark.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
  };

  return (
    <aside
      aria-label="Parametric Girder Variables"
      className="no-print w-full lg:w-[370px] xl:w-[395px] shrink-0 bg-white border border-slate-200 rounded-lg flex flex-col max-h-[calc(100vh-5.5rem)] overflow-hidden"
    >
      {/* Preset & Reset Header */}
      <div className="p-3.5 border-b border-slate-200 bg-slate-50/70 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="girder-preset-select" className="text-xs font-semibold text-slate-800">
            Girder Template Preset
          </label>
          <button
            type="button"
            onClick={() => {
              setPresetId('ref-45m');
              onChange(DEFAULT_GIRDER_PARAMS);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Reference
          </button>
        </div>
        <select
          id="girder-preset-select"
          value={presetId}
          onChange={(e) => {
            const nextId = e.target.value;
            setPresetId(nextId);
            const found = GIRDER_PRESETS.find((p) => p.id === nextId);
            if (found) {
              onChange(found.params);
            }
          }}
          className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          {GIRDER_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>

        {/* Derived Span Summary Line (Zero-pill clean unboxed metadata) */}
        <div className="flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums pt-0.5">
          <span>Half-Girder: {metrics.halfGirderLength} mm</span>
          <span aria-hidden="true">·</span>
          <span>Full Span: {(metrics.fullGirderLength / 1000).toFixed(2)} m</span>
        </div>
      </div>

      {/* Validation Alert Strip (if user enters geometrically conflicting values) */}
      {validationIssues.length > 0 && (
        <div
          role="alert"
          className="px-3.5 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 space-y-1"
        >
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>Geometry Check ({validationIssues.length})</span>
          </div>
          {validationIssues.slice(0, 2).map((issue, idx) => (
            <p key={idx} className="text-[11px] leading-snug text-amber-800">
              {issue.message}
            </p>
          ))}
        </div>
      )}

      {/* 4-Way Parameter Category Tabs */}
      <div
        role="tablist"
        aria-label="Variable categories"
        className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 border-b border-slate-200"
      >
        {(
          [
            { id: 'geometry', label: 'Geometry' },
            { id: 'bars', label: 'Bars a1–k1a' },
            { id: 'mesh', label: "Mesh 'm1'" },
            { id: 'notes', label: 'Notes & Title' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap truncate ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scrollable Variable Form Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {activeTab === 'geometry' && (
          <>
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-900 pb-1 border-b border-slate-200">
                01. Longitudinal Half-Span Zones
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <NumInput
                  id="geom-l1"
                  label="Zone L1 (End Block)"
                  value={g.zone1EndBlock}
                  step={50}
                  onChange={(v) => updateGeom('zone1EndBlock', v)}
                />
                <NumInput
                  id="geom-l2"
                  label="Zone L2 (Web Flare)"
                  value={g.zone2Flare}
                  step={50}
                  onChange={(v) => updateGeom('zone2Flare', v)}
                />
                <NumInput
                  id="geom-l3"
                  label="Zone L3 (Transition)"
                  value={g.zone3Transition}
                  step={50}
                  onChange={(v) => updateGeom('zone3Transition', v)}
                />
                <NumInput
                  id="geom-l4"
                  label="Zone L4 (Midspan)"
                  value={g.zone4Midspan}
                  step={100}
                  onChange={(v) => updateGeom('zone4Midspan', v)}
                />
                <NumInput
                  id="geom-lap-left"
                  label="Flare Lap Left"
                  value={g.lapLeftOfFlareEnd}
                  step={25}
                  onChange={(v) => updateGeom('lapLeftOfFlareEnd', v)}
                />
                <NumInput
                  id="geom-lap-right"
                  label="Flare Lap Right"
                  value={g.lapRightOfFlareEnd}
                  step={25}
                  onChange={(v) => updateGeom('lapRightOfFlareEnd', v)}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-900 pb-1 border-b border-slate-200">
                02. Cross-Section Concrete Profile
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <NumInput
                  id="geom-depth"
                  label="Girder Total Depth"
                  value={g.girderDepth}
                  step={50}
                  onChange={(v) => updateGeom('girderDepth', v)}
                />
                <NumInput
                  id="geom-deck"
                  label="Deck Slab Thickness"
                  value={g.deckSlabThickness}
                  step={10}
                  onChange={(v) => updateGeom('deckSlabThickness', v)}
                />
                <NumInput
                  id="geom-top-w"
                  label="Top Flange Width"
                  value={g.topFlangeWidth}
                  step={25}
                  onChange={(v) => updateGeom('topFlangeWidth', v)}
                />
                <NumInput
                  id="geom-end-w"
                  label="End Block Width (A-A)"
                  value={g.endBlockWidth}
                  step={25}
                  onChange={(v) => updateGeom('endBlockWidth', v)}
                />
                <NumInput
                  id="geom-web-w"
                  label="Standard Web Width"
                  value={g.webThickness}
                  step={10}
                  onChange={(v) => updateGeom('webThickness', v)}
                />
                <NumInput
                  id="geom-bot-w"
                  label="Bottom Flange Width"
                  value={g.bottomFlangeWidth}
                  step={25}
                  onChange={(v) => updateGeom('bottomFlangeWidth', v)}
                />
                <NumInput
                  id="geom-top-edge"
                  label="Top Flange Edge Depth"
                  value={g.topFlangeEdgeDepth}
                  step={5}
                  onChange={(v) => updateGeom('topFlangeEdgeDepth', v)}
                />
                <NumInput
                  id="geom-top-haunch"
                  label="Top Haunch Depth"
                  value={g.topFlangeHaunchDepth}
                  step={5}
                  onChange={(v) => updateGeom('topFlangeHaunchDepth', v)}
                />
                <NumInput
                  id="geom-bot-haunch"
                  label="Bottom Haunch Depth"
                  value={g.bottomFlangeHaunchDepth}
                  step={5}
                  onChange={(v) => updateGeom('bottomFlangeHaunchDepth', v)}
                />
                <NumInput
                  id="geom-bot-edge"
                  label="Bottom Bulb Edge Depth"
                  value={g.bottomFlangeEdgeDepth}
                  step={5}
                  onChange={(v) => updateGeom('bottomFlangeEdgeDepth', v)}
                />
                <NumInput
                  id="geom-cover"
                  label="Clear Cover (Note 5)"
                  value={g.clearCover}
                  min={15}
                  max={100}
                  step={5}
                  onChange={(v) => updateGeom('clearCover', v)}
                />
                <NumInput
                  id="geom-dowels"
                  label="End Dowel Bar Rows"
                  unit="rows"
                  value={g.endDowelRows}
                  min={2}
                  max={8}
                  step={1}
                  onChange={(v) => updateGeom('endDowelRows', v)}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-900 pb-1 border-b border-slate-200">
                03. Section Cut Positions (from End)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <NumInput
                  id="sec-a-x"
                  label="Section A-A Offset"
                  value={g.sectionAX}
                  step={50}
                  onChange={(v) => updateGeom('sectionAX', v)}
                />
                <NumInput
                  id="sec-b-x"
                  label="Section B-B Offset"
                  value={g.sectionBX}
                  step={50}
                  onChange={(v) => updateGeom('sectionBX', v)}
                />
                <NumInput
                  id="sec-c-x"
                  label="Section C-C Offset"
                  value={g.sectionCX}
                  step={50}
                  onChange={(v) => updateGeom('sectionCX', v)}
                />
                <NumInput
                  id="sec-d-x"
                  label="Section D-D Offset"
                  value={g.sectionDX}
                  step={100}
                  onChange={(v) => updateGeom('sectionDX', v)}
                />
              </div>
            </section>
          </>
        )}

        {activeTab === 'bars' && (
          <div className="space-y-4">
            {/* Live Search / Filter for 19 Rebar Marks */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="search"
                aria-label="Filter bar marks"
                placeholder="Filter bar mark (e.g. a3, g1, j1, stirrup)..."
                value={barSearch}
                onChange={(e) => setBarSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Stirrups a1, a2, a3 */}
            {(['a1', 'a2', 'a3'] as const)
              .filter((m) => matchesSearch(m, 'Web Vertical Stirrup'))
              .map((mark) => {
                const cfg = b[mark];
                const isSelected = selectedBar === mark;
                return (
                  <div
                    key={mark}
                    onClick={() => onSelectBar(mark)}
                    className={`p-3 rounded border transition-colors cursor-pointer space-y-2.5 ${
                      isSelected ? 'border-red-500 bg-red-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold font-mono text-slate-900">
                        Bar ({mark}) · Vertical Web Stirrup
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {cfg.legs}L {cfg.dia}Φ @ {cfg.spacing}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <NumInput
                        id={`bar-${mark}-dia`}
                        label="Dia"
                        value={cfg.dia}
                        min={6}
                        max={32}
                        step={2}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, dia: v } } })
                        }
                      />
                      <NumInput
                        id={`bar-${mark}-legs`}
                        label="Legs"
                        unit="L"
                        value={cfg.legs}
                        min={2}
                        max={6}
                        step={2}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, legs: v } } })
                        }
                      />
                      <NumInput
                        id={`bar-${mark}-spc`}
                        label="Spacing"
                        value={cfg.spacing}
                        min={50}
                        max={400}
                        step={25}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, spacing: v } } })
                        }
                      />
                    </div>
                  </div>
                );
              })}

            {/* Count Bars b1 & g1 */}
            {(
              [
                { mark: 'b1', title: 'Top Flange Main Longitudinal' },
                { mark: 'g1', title: 'Bottom Flange Soffit Longitudinal' },
              ] as const
            )
              .filter((item) => matchesSearch(item.mark, item.title))
              .map(({ mark, title }) => {
                const cfg = b[mark];
                const isSelected = selectedBar === mark;
                return (
                  <div
                    key={mark}
                    onClick={() => onSelectBar(mark)}
                    className={`p-3 rounded border transition-colors cursor-pointer space-y-2.5 ${
                      isSelected ? 'border-red-500 bg-red-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold font-mono text-slate-900 truncate">
                        Bar ({mark}) · {title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                        {cfg.dia}Φ · {cfg.nos} NOS
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <NumInput
                        id={`bar-${mark}-dia`}
                        label="Bar Dia"
                        value={cfg.dia}
                        min={8}
                        max={36}
                        step={2}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, dia: v } } })
                        }
                      />
                      <NumInput
                        id={`bar-${mark}-nos`}
                        label="Total Bars"
                        unit="NOS"
                        value={cfg.nos}
                        min={2}
                        max={20}
                        step={1}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, nos: v } } })
                        }
                      />
                    </div>
                  </div>
                );
              })}

            {/* Grouped Longitudinal Bars c1, h1, i1, k1, k1a */}
            {(
              [
                { mark: 'c1', title: 'Top Flange Soffit Overhang Bars' },
                { mark: 'h1', title: 'End-Block Outer Face Cranked Web' },
                { mark: 'i1', title: 'Continuous Web Face Bars' },
                { mark: 'k1', title: 'Bottom Bulb Perimeter Bars' },
                { mark: 'k1a', title: 'End-Block Lower Face Bars' },
              ] as const
            )
              .filter((item) => matchesSearch(item.mark, item.title))
              .map(({ mark, title }) => {
                const cfg = b[mark];
                const isSelected = selectedBar === mark;
                return (
                  <div
                    key={mark}
                    onClick={() => onSelectBar(mark)}
                    className={`p-3 rounded border transition-colors cursor-pointer space-y-2.5 ${
                      isSelected ? 'border-red-500 bg-red-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold font-mono text-slate-900 truncate">
                        Bar ({mark}) · {title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                        {cfg.groups}×{cfg.nosPerGroup} NOS
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <NumInput
                        id={`bar-${mark}-dia`}
                        label="Dia"
                        value={cfg.dia}
                        min={8}
                        max={28}
                        step={2}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, dia: v } } })
                        }
                      />
                      <NumInput
                        id={`bar-${mark}-grp`}
                        label="Faces"
                        unit="grp"
                        value={cfg.groups}
                        min={1}
                        max={4}
                        step={1}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, groups: v } } })
                        }
                      />
                      <NumInput
                        id={`bar-${mark}-per`}
                        label="Bars/Face"
                        unit="NOS"
                        value={cfg.nosPerGroup}
                        min={2}
                        max={24}
                        step={1}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, nosPerGroup: v } } })
                        }
                      />
                    </div>
                    {(mark === 'h1' || mark === 'k1' || mark === 'k1a') && (
                      <NumInput
                        id={`bar-${mark}-lap`}
                        label="Flare Lap / Crank Extension"
                        value={cfg.crankLapLength ?? 600}
                        min={100}
                        max={3000}
                        step={25}
                        onChange={(v) =>
                          onChange({
                            ...params,
                            bars: { ...b, [mark]: { ...cfg, crankLapLength: v } },
                          })
                        }
                      />
                    )}
                  </div>
                );
              })}

            {/* Spaced Transverse & Loop Bars d1..d3, e1..e3, j1..j3 */}
            {(
              [
                { mark: 'd1', title: 'Top Flange Stirrup (Zone L4)' },
                { mark: 'd2', title: 'Top Flange Stirrup (Zone L3)' },
                { mark: 'd3', title: 'Top Flange Stirrup (Zones L1–L2)' },
                { mark: 'e1', title: 'Deck Shear Loop (Zone L4)' },
                { mark: 'e2', title: 'Deck Shear Loop (Zone L3)' },
                { mark: 'e3', title: 'Deck Shear Loop (Zones L1–L2)' },
                { mark: 'j1', title: 'Bottom Bulb Stirrup (Zone L4)' },
                { mark: 'j2', title: 'Bottom Bulb Stirrup (Zone L3)' },
                { mark: 'j3', title: 'Bottom Bulb Stirrup (Zone L2)' },
              ] as const
            )
              .filter((item) => matchesSearch(item.mark, item.title))
              .map(({ mark, title }) => {
                const cfg = b[mark];
                const isSelected = selectedBar === mark;
                return (
                  <div
                    key={mark}
                    onClick={() => onSelectBar(mark)}
                    className={`p-3 rounded border transition-colors cursor-pointer space-y-2.5 ${
                      isSelected ? 'border-red-500 bg-red-50/30' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold font-mono text-slate-900 truncate">
                        Bar ({mark}) · {title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                        {cfg.dia}Φ @ {cfg.spacing}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <NumInput
                        id={`bar-${mark}-dia`}
                        label="Dia"
                        value={cfg.dia}
                        min={8}
                        max={25}
                        step={2}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, dia: v } } })
                        }
                      />
                      <NumInput
                        id={`bar-${mark}-spc`}
                        label="Spacing"
                        value={cfg.spacing}
                        min={50}
                        max={400}
                        step={25}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, spacing: v } } })
                        }
                      />
                      <NumInput
                        id={`bar-${mark}-hook`}
                        label="Hook Leg"
                        value={cfg.hookLength}
                        min={75}
                        max={350}
                        step={5}
                        onChange={(v) =>
                          onChange({ ...params, bars: { ...b, [mark]: { ...cfg, hookLength: v } } })
                        }
                      />
                    </div>
                    {(mark === 'e1' || mark === 'e2' || mark === 'e3') && (
                      <NumInput
                        id={`bar-${mark}-proj`}
                        label="Deck Projection Height"
                        value={cfg.projectionHeight ?? 185}
                        min={60}
                        max={500}
                        step={5}
                        onChange={(v) =>
                          onChange({
                            ...params,
                            bars: { ...b, [mark]: { ...cfg, projectionHeight: v } },
                          })
                        }
                      />
                    )}
                  </div>
                );
              })}
          </div>
        )}

        {activeTab === 'mesh' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <h3 className="text-xs font-semibold text-slate-900">
                Bearing Serpentine Mesh Type &apos;m1&apos;
              </h3>
              <button
                type="button"
                onClick={() => onSelectBar('m1')}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Highlight on Sheet
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumInput
                id="m1-dia"
                label="Mesh Bar Dia"
                value={b.m1.dia}
                min={6}
                max={20}
                step={2}
                onChange={(v) =>
                  onChange({ ...params, bars: { ...b, m1: { ...b.m1, dia: v } } })
                }
              />
              <NumInput
                id="m1-layers"
                label="Layers / Bearing"
                unit="layers"
                value={b.m1.layers}
                min={1}
                max={4}
                step={1}
                onChange={(v) =>
                  onChange({ ...params, bars: { ...b, m1: { ...b.m1, layers: v } } })
                }
              />
              <NumInput
                id="m1-width"
                label="Target Width (X)"
                value={b.m1.width}
                min={200}
                max={1500}
                step={25}
                onChange={(v) =>
                  onChange({ ...params, bars: { ...b, m1: { ...b.m1, width: v } } })
                }
              />
              <NumInput
                id="m1-length"
                label="Target Length (Y)"
                value={b.m1.length}
                min={200}
                max={1500}
                step={25}
                onChange={(v) =>
                  onChange({ ...params, bars: { ...b, m1: { ...b.m1, length: v } } })
                }
              />
              <NumInput
                id="m1-pitch-x"
                label="Pitch X (TYP.)"
                value={b.m1.spacingX}
                min={25}
                max={200}
                step={5}
                onChange={(v) =>
                  onChange({ ...params, bars: { ...b, m1: { ...b.m1, spacingX: v } } })
                }
              />
              <NumInput
                id="m1-pitch-y"
                label="Pitch Y (TYP.)"
                value={b.m1.spacingY}
                min={25}
                max={200}
                step={5}
                onChange={(v) =>
                  onChange({ ...params, bars: { ...b, m1: { ...b.m1, spacingY: v } } })
                }
              />
              <NumInput
                id="m1-offset"
                label="Bearing Edge Offset"
                value={b.m1.bearingEdgeOffset}
                min={40}
                max={1200}
                step={10}
                onChange={(v) =>
                  onChange({ ...params, bars: { ...b, m1: { ...b.m1, bearingEdgeOffset: v } } })
                }
              />
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1.5 text-xs font-mono tabular-nums text-slate-700">
              <div className="flex justify-between">
                <span>Computed Grid Bays:</span>
                <span className="font-semibold text-slate-900">
                  {meshGeom.baysX} × {meshGeom.baysY} bays
                </span>
              </div>
              <div className="flex justify-between">
                <span>Effective Dimensions:</span>
                <span className="font-semibold text-slate-900">
                  {meshGeom.effectiveWidth} × {meshGeom.effectiveLength} mm
                </span>
              </div>
              <div className="flex justify-between">
                <span>Bar Length / Layer:</span>
                <span className="font-semibold text-slate-900">
                  {(meshGeom.singleLayerLengthMm / 1000).toFixed(2)} m
                </span>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-5">
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-900 pb-1 border-b border-slate-200">
                01. Concrete, Steel &amp; Detailing Notes
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="note-girder-grade" className="text-xs font-medium text-slate-600">
                    PSC Girder Grade
                  </label>
                  <input
                    id="note-girder-grade"
                    type="text"
                    value={n.concreteGradeGirder}
                    onChange={(e) => updateNotes('concreteGradeGirder', e.target.value)}
                    className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="note-deck-grade" className="text-xs font-medium text-slate-600">
                    Deck Slab Grade
                  </label>
                  <input
                    id="note-deck-grade"
                    type="text"
                    value={n.concreteGradeDeck}
                    onChange={(e) => updateNotes('concreteGradeDeck', e.target.value)}
                    className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="note-steel-grade" className="text-xs font-medium text-slate-600">
                    Rebar Grade
                  </label>
                  <input
                    id="note-steel-grade"
                    type="text"
                    value={n.steelGrade}
                    onChange={(e) => updateNotes('steelGrade', e.target.value)}
                    className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                  />
                </div>
                <NumInput
                  id="note-lap-mult"
                  label="Lap Factor (×Dia)"
                  unit="×Φ"
                  value={n.lapMultiplier}
                  min={30}
                  max={80}
                  step={1}
                  onChange={(v) => updateNotes('lapMultiplier', v)}
                />
                <NumInput
                  id="note-anc-mult"
                  label="Anchorage (×Dia)"
                  unit="×Φ"
                  value={n.anchorageMultiplier}
                  min={20}
                  max={65}
                  step={1}
                  onChange={(v) => updateNotes('anchorageMultiplier', v)}
                />
                <NumInput
                  id="note-max-lap"
                  label="Max Lap at Section"
                  unit="%"
                  value={n.maxLapPercent}
                  min={25}
                  max={100}
                  step={5}
                  onChange={(v) => updateNotes('maxLapPercent', v)}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-900 pb-1 border-b border-slate-200">
                02. Title Block &amp; Approvals
              </h3>
              <div className="space-y-2.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="tb-client1" className="text-xs font-medium text-slate-600">
                    Client / Authority
                  </label>
                  <input
                    id="tb-client1"
                    type="text"
                    value={tb.clientLine1}
                    onChange={(e) => updateTitle('clientLine1', e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                  <input
                    aria-label="Client Line 2"
                    type="text"
                    value={tb.clientLine2}
                    onChange={(e) => updateTitle('clientLine2', e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="tb-proj1" className="text-xs font-medium text-slate-600">
                    Project Title
                  </label>
                  <input
                    id="tb-proj1"
                    type="text"
                    value={tb.projectLine1}
                    onChange={(e) => updateTitle('projectLine1', e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                  <input
                    aria-label="Project Line 2"
                    type="text"
                    value={tb.projectLine2}
                    onChange={(e) => updateTitle('projectLine2', e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tb-span" className="text-xs font-medium text-slate-600">
                      Span Label
                    </label>
                    <input
                      id="tb-span"
                      type="text"
                      value={tb.titleSpanLabel}
                      onChange={(e) => updateTitle('titleSpanLabel', e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tb-drgno" className="text-xs font-medium text-slate-600">
                      Drawing No.
                    </label>
                    <input
                      id="tb-drgno"
                      type="text"
                      value={tb.drawingNo}
                      onChange={(e) => updateTitle('drawingNo', e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tb-status" className="text-xs font-medium text-slate-600">
                      Status / Location
                    </label>
                    <input
                      id="tb-status"
                      type="text"
                      value={tb.status}
                      onChange={(e) => updateTitle('status', e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tb-date" className="text-xs font-medium text-slate-600">
                      Sheet Date
                    </label>
                    <input
                      id="tb-date"
                      type="text"
                      value={tb.date}
                      onChange={(e) => updateTitle('date', e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tb-drawn" className="text-xs font-medium text-slate-600">
                      Drawn By
                    </label>
                    <input
                      id="tb-drawn"
                      type="text"
                      value={tb.drawnBy}
                      onChange={(e) => updateTitle('drawnBy', e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tb-designed" className="text-xs font-medium text-slate-600">
                      Designed By
                    </label>
                    <input
                      id="tb-designed"
                      type="text"
                      value={tb.designedBy}
                      onChange={(e) => updateTitle('designedBy', e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
