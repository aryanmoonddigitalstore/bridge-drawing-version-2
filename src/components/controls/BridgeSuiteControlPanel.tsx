import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BRIDGE_SHEETS_CATALOG,
  BridgeProjectSuite,
  BridgeSheetId,
  CommonBridgeVariables,
  computeBridgeDerivedMetrics,
  DEFAULT_BRIDGE_SUITE,
  SheetBarRow,
} from '../../model/bridgeSuiteParams';
import { TitleBlockConfig } from '../../model/girderParams';

interface BridgeSuiteControlPanelProps {
  sheetId: BridgeSheetId;
  suite: BridgeProjectSuite;
  titleBlock: TitleBlockConfig;
  onChangeCommon: (next: CommonBridgeVariables) => void;
  onChangeSuite: (next: BridgeProjectSuite) => void;
  onChangeTitleBlock: (next: TitleBlockConfig) => void;
  onResetAll: () => void;
  selectedMark: string | null;
  onSelectMark: (mark: string | null) => void;
}

type SuitePanelTab = 'common' | 'sheet' | 'materials' | 'title';

interface NumFieldProps {
  id: string;
  label: string;
  varName: string;
  unit?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
}

const NumField: React.FC<NumFieldProps> = ({
  id,
  label,
  varName,
  unit = 'mm',
  value,
  min = 0,
  max = 100000,
  step = 10,
  onChange,
}) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={id} className="text-[11px] font-medium text-slate-700 flex items-center justify-between gap-1">
      <span className="truncate" title={`${label} (${varName})`}>{label}</span>
      <span className="text-[10px] font-mono text-slate-400 shrink-0">{unit}</span>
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
        if (!Number.isNaN(parsed)) onChange(parsed);
      }}
      className="w-full px-2 py-1 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
    />
    <span className="text-[9.5px] font-mono text-slate-400 truncate">{varName}</span>
  </div>
);

export const BridgeSuiteControlPanel: React.FC<BridgeSuiteControlPanelProps> = ({
  sheetId,
  suite,
  titleBlock,
  onChangeCommon,
  onChangeSuite,
  onChangeTitleBlock,
  onResetAll,
  selectedMark,
  onSelectMark,
}) => {
  const [tab, setTab] = useState<SuitePanelTab>('common');
  const c = suite.common;
  const derived = computeBridgeDerivedMetrics(c);
  const meta = BRIDGE_SHEETS_CATALOG.find((s) => s.id === sheetId) ?? BRIDGE_SHEETS_CATALOG[0];

  const updateCommon = <K extends keyof CommonBridgeVariables>(
    key: K,
    val: CommonBridgeVariables[K]
  ) => {
    const next: CommonBridgeVariables = { ...c, [key]: val };
    // Keep linked span dimensions consistent when user adjusts expJointSpan
    if (key === 'expJointSpan' && typeof val === 'number') {
      next.effectiveSpan = Math.max(4000, val - 2 * next.bearingToExpJoint);
      next.girderLength = Math.max(4500, next.effectiveSpan + 2 * next.bearingToGirderEnd);
    } else if (key === 'deckWidth' && typeof val === 'number') {
      next.carriagewayWidth = Math.max(3000, val - 2 * next.crashBarrierWidth);
    }
    onChangeCommon(next);
  };

  const renderBarListEditor = (
    bars: SheetBarRow[],
    onUpdateBars: (nextBars: SheetBarRow[]) => void
  ) => (
    <div className="space-y-2.5">
      {bars.map((bar, idx) => {
        const isSel = selectedMark === bar.mark;
        return (
          <div
            key={bar.mark}
            onClick={() => onSelectMark(bar.mark)}
            className={`p-2.5 rounded border transition-colors cursor-pointer space-y-2 ${
              isSel ? 'border-red-500 bg-red-50/30' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold font-mono text-slate-900 truncate">
                ({bar.mark}) · {bar.description}
              </span>
              <span className="text-[10.5px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                {bar.dia}Φ
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <NumField
                id={`bar-${sheetId}-${bar.mark}-dia`}
                label="Dia"
                varName={`${bar.mark}Dia`}
                value={bar.dia}
                min={6}
                max={40}
                step={2}
                onChange={(v) => {
                  const next = [...bars];
                  next[idx] = { ...bar, dia: v };
                  onUpdateBars(next);
                }}
              />
              {bar.spacingMm !== undefined ? (
                <NumField
                  id={`bar-${sheetId}-${bar.mark}-spc`}
                  label="Spacing"
                  varName={`${bar.mark}Spacing`}
                  value={bar.spacingMm}
                  min={50}
                  max={500}
                  step={25}
                  onChange={(v) => {
                    const next = [...bars];
                    const nextSpec = bar.specLabel.replace(/\d+\s*C\/C/i, `${v} C/C`);
                    next[idx] = { ...bar, spacingMm: v, specLabel: nextSpec };
                    onUpdateBars(next);
                  }}
                />
              ) : (
                <NumField
                  id={`bar-${sheetId}-${bar.mark}-nos`}
                  label="Nos"
                  varName={`${bar.mark}Nos`}
                  unit="NOS"
                  value={bar.nos ?? 2}
                  min={1}
                  max={40}
                  step={1}
                  onChange={(v) => {
                    const next = [...bars];
                    const nextSpec = bar.groups
                      ? `${bar.groups}X${v} NOS`
                      : `${v} NOS`;
                    next[idx] = { ...bar, nos: v, specLabel: nextSpec };
                    onUpdateBars(next);
                  }}
                />
              )}
              <NumField
                id={`bar-${sheetId}-${bar.mark}-cut`}
                label="Cut Len"
                varName={`${bar.mark}CutLen`}
                value={bar.cutLengthMm}
                min={300}
                max={60000}
                step={50}
                onChange={(v) => {
                  const next = [...bars];
                  next[idx] = { ...bar, cutLengthMm: v };
                  onUpdateBars(next);
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <aside
      aria-label="Unified Bridge Input Variables"
      className="no-print w-full lg:w-[375px] xl:w-[400px] shrink-0 bg-white border border-slate-200 rounded-lg flex flex-col max-h-[calc(100vh-5.5rem)] overflow-hidden"
    >
      {/* Header */}
      <div className="p-3 border-b border-slate-200 bg-slate-50/70 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">
              Common Bridge Variables (10 Sheets)
            </div>
            <div className="text-[11px] font-mono text-slate-500 tabular-nums">
              Span {(c.expJointSpan / 1000).toFixed(1)}m · Deck {c.deckWidth} · Depth {c.girderDepth}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeSuite(DEFAULT_BRIDGE_SUITE);
              onResetAll();
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 border-b border-slate-200">
        {(
          [
            { id: 'common', label: 'Common Dim' },
            { id: 'sheet', label: `Sh-${meta.sheetNumber} Vars` },
            { id: 'materials', label: 'Grades' },
            { id: 'title', label: 'Title Block' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-1.5 px-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap truncate ${
              tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {tab === 'common' && (
          <>
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 pb-1 border-b border-slate-200">
                01. Longitudinal Span &amp; Girder Zones (Shared)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <NumField id="c-exp-span" label="Exp. Joint Span" varName="expJointSpan" value={c.expJointSpan} step={500} onChange={(v) => updateCommon('expJointSpan', v)} />
                <NumField id="c-eff-span" label="Effective Span (c/c Brg)" varName="effectiveSpan" value={c.effectiveSpan} step={500} onChange={(v) => updateCommon('effectiveSpan', v)} />
                <NumField id="c-g-len" label="Girder Length" varName="girderLength" value={c.girderLength} step={500} onChange={(v) => updateCommon('girderLength', v)} />
                <NumField id="c-brg-exp" label="Brg to Exp. Joint" varName="bearingToExpJoint" value={c.bearingToExpJoint} step={25} onChange={(v) => updateCommon('bearingToExpJoint', v)} />
                <NumField id="c-brg-end" label="Brg to Girder End" varName="bearingToGirderEnd" value={c.bearingToGirderEnd} step={25} onChange={(v) => updateCommon('bearingToGirderEnd', v)} />
                <NumField id="c-exp-gap" label="Exp. Joint Gap" varName="expJointGap" value={c.expJointGap} step={5} onChange={(v) => updateCommon('expJointGap', v)} />
                <NumField id="c-eb-len" label="End Block Length" varName="endBlockLength" value={c.endBlockLength} step={50} onChange={(v) => updateCommon('endBlockLength', v)} />
                <NumField id="c-flare" label="Web Flare Length" varName="flareLength" value={c.flareLength} step={50} onChange={(v) => updateCommon('flareLength', v)} />
                <NumField id="c-ecg-thk" label="End Cross Girder Thk" varName="endCrossGirderThick" value={c.endCrossGirderThick} step={25} onChange={(v) => updateCommon('endCrossGirderThick', v)} />
                <NumField id="c-icg-thk" label="Int Cross Girder Thk" varName="intCrossGirderThick" value={c.intCrossGirderThick} step={25} onChange={(v) => updateCommon('intCrossGirderThick', v)} />
              </div>
              <div className="text-[11px] font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                Derived: Midspan I-Zone = {derived.midspanConstantLength} mm · Cantilever = {derived.clearCantilever} mm
              </div>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 pb-1 border-b border-slate-200">
                02. Deck Width &amp; Transverse Layout (Shared)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <NumField id="c-deck-w" label="Total Deck Width" varName="deckWidth" value={c.deckWidth} step={100} onChange={(v) => updateCommon('deckWidth', v)} />
                <NumField id="c-cw-w" label="Carriageway Width" varName="carriagewayWidth" value={c.carriagewayWidth} step={100} onChange={(v) => updateCommon('carriagewayWidth', v)} />
                <NumField id="c-cb-w" label="Crash Barrier Width" varName="crashBarrierWidth" value={c.crashBarrierWidth} step={25} onChange={(v) => updateCommon('crashBarrierWidth', v)} />
                <NumField id="c-g-spc" label="Girder Spacing (c/c)" varName="girderSpacing" value={c.girderSpacing} step={100} onChange={(v) => updateCommon('girderSpacing', v)} />
                <NumField id="c-num-g" label="No. of Girders" varName="numGirders" unit="nos" value={c.numGirders} min={2} max={6} step={1} onChange={(v) => updateCommon('numGirders', v)} />
                <NumField id="c-slab-t" label="Deck Slab Thickness" varName="deckSlabThickness" value={c.deckSlabThickness} step={10} onChange={(v) => updateCommon('deckSlabThickness', v)} />
                <NumField id="c-wc-t" label="Wearing Coat Thk" varName="wearingCoatThickness" value={c.wearingCoatThickness} step={5} onChange={(v) => updateCommon('wearingCoatThickness', v)} />
                <NumField id="c-slope" label="Cross Slope" varName="crossSlopePct" unit="%" value={c.crossSlopePct} min={1} max={5} step={0.1} onChange={(v) => updateCommon('crossSlopePct', v)} />
                <NumField id="c-jack-s" label="Jack Spacing" varName="jackSpacing" value={c.jackSpacing} step={50} onChange={(v) => updateCommon('jackSpacing', v)} />
                <NumField id="c-spout" label="Drainage Spout Spc" varName="drainageSpoutSpacing" value={c.drainageSpoutSpacing} step={250} onChange={(v) => updateCommon('drainageSpoutSpacing', v)} />
              </div>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 pb-1 border-b border-slate-200">
                03. Girder Cross-Section Profile (Shared)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <NumField id="c-depth" label="Girder Total Depth" varName="girderDepth" value={c.girderDepth} step={50} onChange={(v) => updateCommon('girderDepth', v)} />
                <NumField id="c-tf-w" label="Top Flange Width" varName="topFlangeWidth" value={c.topFlangeWidth} step={25} onChange={(v) => updateCommon('topFlangeWidth', v)} />
                <NumField id="c-eb-w" label="End Block Width" varName="endBlockWidth" value={c.endBlockWidth} step={25} onChange={(v) => updateCommon('endBlockWidth', v)} />
                <NumField id="c-web-w" label="Web Thickness" varName="webThickness" value={c.webThickness} step={10} onChange={(v) => updateCommon('webThickness', v)} />
                <NumField id="c-bf-w" label="Bottom Flange Width" varName="bottomFlangeWidth" value={c.bottomFlangeWidth} step={25} onChange={(v) => updateCommon('bottomFlangeWidth', v)} />
                <NumField id="c-tf-e" label="Top Flange Edge" varName="topFlangeEdgeDepth" value={c.topFlangeEdgeDepth} step={10} onChange={(v) => updateCommon('topFlangeEdgeDepth', v)} />
                <NumField id="c-tf-h" label="Top Haunch Depth" varName="topFlangeHaunchDepth" value={c.topFlangeHaunchDepth} step={10} onChange={(v) => updateCommon('topFlangeHaunchDepth', v)} />
                <NumField id="c-bf-h" label="Bot. Haunch Depth" varName="bottomFlangeHaunchDepth" value={c.bottomFlangeHaunchDepth} step={10} onChange={(v) => updateCommon('bottomFlangeHaunchDepth', v)} />
                <NumField id="c-bf-e" label="Bot. Flange Edge" varName="bottomFlangeEdgeDepth" value={c.bottomFlangeEdgeDepth} step={10} onChange={(v) => updateCommon('bottomFlangeEdgeDepth', v)} />
                <NumField id="c-cov-p" label="Precast Cover" varName="clearCoverPrecast" value={c.clearCoverPrecast} step={5} onChange={(v) => updateCommon('clearCoverPrecast', v)} />
                <NumField id="c-cov-c" label="Cast-in-Situ Cover" varName="clearCoverCastInSitu" value={c.clearCoverCastInSitu} step={5} onChange={(v) => updateCommon('clearCoverCastInSitu', v)} />
              </div>
            </section>
          </>
        )}

        {tab === 'sheet' && (
          <div className="space-y-4">
            <div className="text-xs font-bold text-slate-900 pb-1 border-b border-slate-200">
              Sheet {meta.sheetNumber}: {meta.shortLabel} Variables
            </div>

            {sheetId === 'ecg-reinf' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <NumField id="ecg-m2-dia" label="Mesh m2 Dia" varName="meshM2Dia" value={suite.endCrossGirder.meshM2Dia} step={2} onChange={(v) => onChangeSuite({ ...suite, endCrossGirder: { ...suite.endCrossGirder, meshM2Dia: v } })} />
                  <NumField id="ecg-m2-sz" label="Mesh m2 Size" varName="meshM2Size" value={suite.endCrossGirder.meshM2Size} step={25} onChange={(v) => onChangeSuite({ ...suite, endCrossGirder: { ...suite.endCrossGirder, meshM2Size: v } })} />
                  <NumField id="ecg-m2-p" label="Mesh m2 Pitch" varName="meshM2Pitch" value={suite.endCrossGirder.meshM2Pitch} step={5} onChange={(v) => onChangeSuite({ ...suite, endCrossGirder: { ...suite.endCrossGirder, meshM2Pitch: v } })} />
                  <NumField id="ecg-dowel-a" label="Dowel Ext. A" varName="dowelOuterExtA" value={suite.endCrossGirder.dowelOuterExtA} step={50} onChange={(v) => onChangeSuite({ ...suite, endCrossGirder: { ...suite.endCrossGirder, dowelOuterExtA: v } })} />
                </div>
                {renderBarListEditor(suite.endCrossGirder.bars, (bars) =>
                  onChangeSuite({ ...suite, endCrossGirder: { ...suite.endCrossGirder, bars } })
                )}
              </>
            )}

            {sheetId === 'icg-reinf' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <NumField id="icg-d1" label="Outer Top Dowel" varName="dowelOuterTopExt" value={suite.intCrossGirder.dowelOuterTopExt} step={50} onChange={(v) => onChangeSuite({ ...suite, intCrossGirder: { ...suite.intCrossGirder, dowelOuterTopExt: v } })} />
                  <NumField id="icg-d2" label="Outer Bot Dowel" varName="dowelOuterBotExt" value={suite.intCrossGirder.dowelOuterBotExt} step={50} onChange={(v) => onChangeSuite({ ...suite, intCrossGirder: { ...suite.intCrossGirder, dowelOuterBotExt: v } })} />
                </div>
                {renderBarListEditor(suite.intCrossGirder.bars, (bars) =>
                  onChangeSuite({ ...suite, intCrossGirder: { ...suite.intCrossGirder, bars } })
                )}
              </>
            )}

            {sheetId === 'deck-reinf' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <NumField id="ds-ez" label="End Extra Zone (d2a)" varName="endExtraZoneLen" value={suite.deckSlab.endExtraZoneLen} step={100} onChange={(v) => onChangeSuite({ ...suite, deckSlab: { ...suite.deckSlab, endExtraZoneLen: v } })} />
                  <NumField id="ds-mz" label="Mid Extra Zone (d2b)" varName="midExtraZoneLen" value={suite.deckSlab.midExtraZoneLen} step={50} onChange={(v) => onChangeSuite({ ...suite, deckSlab: { ...suite.deckSlab, midExtraZoneLen: v } })} />
                  <NumField id="ds-ew" label="Edge Hairpin (d8)" varName="edgeHairpinWidth" value={suite.deckSlab.edgeHairpinWidth} step={25} onChange={(v) => onChangeSuite({ ...suite, deckSlab: { ...suite.deckSlab, edgeHairpinWidth: v } })} />
                  <NumField id="ds-cant" label="End Cantilever Len" varName="cantileverReinforceLen" value={suite.deckSlab.cantileverReinforceLen} step={25} onChange={(v) => onChangeSuite({ ...suite, deckSlab: { ...suite.deckSlab, cantileverReinforceLen: v } })} />
                </div>
                {renderBarListEditor(suite.deckSlab.bars, (bars) =>
                  onChangeSuite({ ...suite, deckSlab: { ...suite.deckSlab, bars } })
                )}
              </>
            )}

            {sheetId === 'cable-sh1' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <NumField id="cp-slip" label="Anchorage Slip" varName="slipMm" value={suite.cableProfile.slipMm} step={1} onChange={(v) => onChangeSuite({ ...suite, cableProfile: { ...suite.cableProfile, slipMm: v } })} />
                  <NumField id="cp-mu" label="Friction Coeff μ" varName="frictionMu" unit="/rad" value={suite.cableProfile.frictionMu} step={0.01} onChange={(v) => onChangeSuite({ ...suite, cableProfile: { ...suite.cableProfile, frictionMu: v } })} />
                  <NumField id="cp-id" label="Sheath ID" varName="sheathIdMm" value={suite.cableProfile.sheathIdMm} step={1} onChange={(v) => onChangeSuite({ ...suite, cableProfile: { ...suite.cableProfile, sheathIdMm: v } })} />
                  <NumField id="cp-spc" label="Support Bar Spc" varName="supportBarSpacing" value={suite.cableProfile.supportBarSpacing} step={50} onChange={(v) => onChangeSuite({ ...suite, cableProfile: { ...suite.cableProfile, supportBarSpacing: v } })} />
                </div>
                {suite.cableProfile.cables.map((cab, idx) => (
                  <div key={cab.cableNo} className="p-2.5 border border-slate-200 rounded space-y-2">
                    <div className="flex justify-between text-xs font-mono font-bold text-slate-900">
                      <span>Cable {cab.cableNo} ({cab.strandsLabel} strands)</span>
                      <span>{cab.emergenceAngleDeg.toFixed(3)}°</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <NumField
                        id={`cab-${cab.cableNo}-jf`}
                        label="Jacking"
                        varName={`cable${cab.cableNo}Force`}
                        unit="T"
                        value={cab.jackingForceT}
                        step={5}
                        onChange={(v) => {
                          const nextCables = [...suite.cableProfile.cables];
                          nextCables[idx] = { ...cab, jackingForceT: v };
                          onChangeSuite({ ...suite, cableProfile: { ...suite.cableProfile, cables: nextCables } });
                        }}
                      />
                      <NumField
                        id={`cab-${cab.cableNo}-el`}
                        label="Elong."
                        varName={`cable${cab.cableNo}Elong`}
                        value={cab.elongationMm}
                        step={1}
                        onChange={(v) => {
                          const nextCables = [...suite.cableProfile.cables];
                          nextCables[idx] = { ...cab, elongationMm: v };
                          onChangeSuite({ ...suite, cableProfile: { ...suite.cableProfile, cables: nextCables } });
                        }}
                      />
                      <NumField
                        id={`cab-${cab.cableNo}-ye`}
                        label="y End"
                        varName={`cable${cab.cableNo}YEnd`}
                        value={cab.yEnd}
                        step={10}
                        onChange={(v) => {
                          const nextCables = [...suite.cableProfile.cables];
                          const ratio = v / Math.max(1, cab.yEnd);
                          nextCables[idx] = {
                            ...cab,
                            yEnd: v,
                            yStations: cab.yStations.map((yVal, si) => (si === 0 ? v : Number((cab.yMid + (yVal - cab.yMid) * ratio).toFixed(2)))),
                          };
                          onChangeSuite({ ...suite, cableProfile: { ...suite.cableProfile, cables: nextCables } });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sheetId === 'end-block-sh2' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <NumField id="eb-fw" label="Support Face Width" varName="supportFaceWidth" value={suite.endBlock.supportFaceWidth} step={25} onChange={(v) => onChangeSuite({ ...suite, endBlock: { ...suite.endBlock, supportFaceWidth: v } })} />
                  <NumField id="eb-rec" label="End Recess Depth" varName="recessDepth" value={suite.endBlock.recessDepth} step={10} onChange={(v) => onChangeSuite({ ...suite, endBlock: { ...suite.endBlock, recessDepth: v } })} />
                  <NumField id="eb-m1w" label="Mesh M1 Width" varName="meshM1Width" value={suite.endBlock.meshM1Width} step={25} onChange={(v) => onChangeSuite({ ...suite, endBlock: { ...suite.endBlock, meshM1Width: v } })} />
                  <NumField id="eb-m1l" label="Mesh M1 Layers" varName="meshM1Layers" unit="layers" value={suite.endBlock.meshM1Layers} min={1} max={5} step={1} onChange={(v) => onChangeSuite({ ...suite, endBlock: { ...suite.endBlock, meshM1Layers: v } })} />
                  <NumField id="eb-spd" label="Spiral Coil Dia" varName="spiralCoilDia" value={suite.endBlock.spiralCoilDia} step={10} onChange={(v) => onChangeSuite({ ...suite, endBlock: { ...suite.endBlock, spiralCoilDia: v } })} />
                  <NumField id="eb-spl" label="Spiral Length" varName="spiralLength" value={suite.endBlock.spiralLength} step={20} onChange={(v) => onChangeSuite({ ...suite, endBlock: { ...suite.endBlock, spiralLength: v } })} />
                </div>
                {renderBarListEditor(suite.endBlock.bars, (bars) =>
                  onChangeSuite({ ...suite, endBlock: { ...suite.endBlock, bars } })
                )}
              </>
            )}

            {sheetId === 'bearing-force' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <NumField id="bf-grout" label="Grout Strength" varName="groutStrengthMpa" unit="MPa" value={suite.bearingForce.groutStrengthMpa} step={5} onChange={(v) => onChangeSuite({ ...suite, bearingForce: { ...suite.bearingForce, groutStrengthMpa: v } })} />
                  <NumField id="bf-war" label="Warranty" varName="warrantyYears" unit="yrs" value={suite.bearingForce.warrantyYears} step={1} onChange={(v) => onChangeSuite({ ...suite, bearingForce: { ...suite.bearingForce, warrantyYears: v } })} />
                </div>
                <div className="text-xs font-semibold text-slate-700 pt-1">SLS Peak Vertical / Horizontal Loads (B1 Fixed)</div>
                {suite.bearingForce.slsGroups[0].rows.map((row, rIdx) => (
                  <div key={row.lc} className="grid grid-cols-3 gap-2 p-2 border border-slate-200 rounded">
                    <NumField
                      id={`bf-sls-${row.lc}-v`}
                      label={`${row.lc} Vmax`}
                      varName={`slsB1_${row.lc}_Vmax`}
                      unit="t"
                      value={row.vMax}
                      step={5}
                      onChange={(v) => {
                        const nextSls = suite.bearingForce.slsGroups.map((g, gi) =>
                          gi === 0
                            ? { ...g, rows: g.rows.map((r, ri) => (ri === rIdx ? { ...r, vMax: v } : r)) }
                            : g
                        );
                        onChangeSuite({ ...suite, bearingForce: { ...suite.bearingForce, slsGroups: nextSls } });
                      }}
                    />
                    <NumField
                      id={`bf-sls-${row.lc}-hl`}
                      label="HL"
                      varName={`slsB1_${row.lc}_HL`}
                      unit="t"
                      value={row.hl}
                      step={2}
                      onChange={(v) => {
                        const nextSls = suite.bearingForce.slsGroups.map((g, gi) =>
                          gi === 0
                            ? { ...g, rows: g.rows.map((r, ri) => (ri === rIdx ? { ...r, hl: v } : r)) }
                            : g
                        );
                        onChangeSuite({ ...suite, bearingForce: { ...suite.bearingForce, slsGroups: nextSls } });
                      }}
                    />
                    <NumField
                      id={`bf-sls-${row.lc}-ht`}
                      label="HT"
                      varName={`slsB1_${row.lc}_HT`}
                      unit="t"
                      value={row.ht}
                      step={2}
                      onChange={(v) => {
                        const nextSls = suite.bearingForce.slsGroups.map((g, gi) =>
                          gi === 0
                            ? { ...g, rows: g.rows.map((r, ri) => (ri === rIdx ? { ...r, ht: v } : r)) }
                            : g
                        );
                        onChangeSuite({ ...suite, bearingForce: { ...suite.bearingForce, slsGroups: nextSls } });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            {(sheetId === 'ss-dim-1' || sheetId === 'ss-dim-2' || sheetId === 'lg-dim') && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600 leading-relaxed">
                This dimension sheet is 100% driven by the shared <strong className="text-slate-900">Common Dim</strong> variables. Changing any span, deck width, girder depth, flange, or diaphragm thickness updates all 10 sheets together.
              </div>
            )}
          </div>
        )}

        {tab === 'materials' && (
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 pb-1 border-b border-slate-200">
              Shared Concrete, Steel &amp; Prestressing Grades
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { key: 'concreteGradePrecast', label: 'Precast PSC Girder' },
                  { key: 'concreteGradeCastInSitu', label: 'Cast-in-Situ Deck/Diaph' },
                  { key: 'concreteGradePedestal', label: 'Bearing Pedestal' },
                  { key: 'concreteGradeAbutmentCap', label: 'Abutment Cap' },
                  { key: 'steelGrade', label: 'Reinforcing Steel' },
                  { key: 'cableType', label: 'HT Prestress Cable' },
                  { key: 'seismicZone', label: 'Seismic Zone' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="flex flex-col gap-1">
                  <label className="text-[11px] font-medium text-slate-600">{item.label}</label>
                  <input
                    type="text"
                    value={String(c[item.key])}
                    onChange={(e) => updateCommon(item.key, e.target.value)}
                    className="px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                  <span className="text-[9.5px] font-mono text-slate-400">{item.key}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'title' && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900 pb-1 border-b border-slate-200">
              Shared Title Block (All 10 Sheets)
            </h3>
            {(
              [
                { key: 'clientLine1', label: 'Client Line 1' },
                { key: 'clientLine2', label: 'Client Line 2' },
                { key: 'projectLine1', label: 'Project Line 1' },
                { key: 'projectLine2', label: 'Project Line 2' },
                { key: 'consultantName', label: 'Consultant' },
                { key: 'status', label: 'Location / Status' },
                { key: 'date', label: 'Date' },
                { key: 'drawingNo', label: 'Drawing No.' },
              ] as const
            ).map((f) => (
              <div key={f.key} className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-slate-600">{f.label}</label>
                <input
                  type="text"
                  value={titleBlock[f.key]}
                  onChange={(e) => onChangeTitleBlock({ ...titleBlock, [f.key]: e.target.value })}
                  className="px-2 py-1 text-xs border border-slate-300 rounded"
                />
              </div>
            ))}
          </section>
        )}
      </div>
    </aside>
  );
};
