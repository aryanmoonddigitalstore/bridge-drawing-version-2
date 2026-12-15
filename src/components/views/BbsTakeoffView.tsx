import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import {
  BRIDGE_SHEETS_CATALOG,
  BridgeProjectSuite,
  BridgeSheetId,
  computeSuiteSheetBbs,
} from '../../model/bridgeSuiteParams';
import {
  BridgeVariableValues,
  computeDeclarativeBridgeBbs,
  DeclarativeBridgeTemplate,
} from '../../model/bridgeTemplates';
import {
  computeBarBendingSchedule,
  computeLongitudinalMetrics,
} from '../../model/girderGeometry';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';

interface UnifiedBbsRow {
  rowKey: string;
  sheetId?: BridgeSheetId;
  sheetTag?: string;
  barMark: string;
  description: string;
  zoneLabel: string;
  dia: number;
  spacingOrCountLabel: string;
  totalBars: number;
  cuttingLengthMm: number;
  unitWeightKgPerM: number;
  totalLengthM: number;
  totalWeightKg: number;
}

interface BbsTakeoffViewProps {
  params: GirderDrawingParams;
  selectedBar: BarMarkId | null;
  onSelectBarAndViewSheet: (bar: BarMarkId) => void;
  activeDeclarative?: {
    template: DeclarativeBridgeTemplate;
    values: BridgeVariableValues;
    selectedMark: string | null;
    onSelectMarkAndViewSheet: (mark: string) => void;
  };
  activeSuiteSheet?: {
    sheetId: BridgeSheetId;
    suite: BridgeProjectSuite;
    selectedMark: string | null;
    onSelectMarkAndViewSheet: (mark: string, targetSheetId: BridgeSheetId) => void;
  };
}

const SUITE_REINF_SHEETS: { id: BridgeSheetId; tag: string; multiplier: (nGirders: number) => number }[] = [
  { id: 'lg-reinf', tag: 'Sh-04 L-Girder', multiplier: (n) => n },
  { id: 'ecg-reinf', tag: 'Sh-05 End Cross Girder', multiplier: () => 2 },
  { id: 'icg-reinf', tag: 'Sh-06 Int Cross Girder', multiplier: () => 1 },
  { id: 'deck-reinf', tag: 'Sh-07 Deck Slab', multiplier: () => 1 },
  { id: 'end-block-sh2', tag: 'Sh-09 End Block', multiplier: (n) => n * 2 },
];

export const BbsTakeoffView: React.FC<BbsTakeoffViewProps> = ({
  params,
  selectedBar,
  onSelectBarAndViewSheet,
  activeDeclarative,
  activeSuiteSheet,
}) => {
  const [query, setQuery] = useState('');
  const [diaFilter, setDiaFilter] = useState<number | 'all'>('all');
  const [suiteScope, setSuiteScope] = useState<'active' | 'all-bridge'>('active');

  const girderMetrics = useMemo(() => computeLongitudinalMetrics(params), [params]);

  const activeSheetHasBbs = useMemo(() => {
    if (!activeSuiteSheet) return true;
    return ['lg-reinf', 'ecg-reinf', 'icg-reinf', 'deck-reinf', 'end-block-sh2'].includes(
      activeSuiteSheet.sheetId
    );
  }, [activeSuiteSheet]);

  const effectiveScope =
    activeDeclarative || !activeSuiteSheet
      ? 'active'
      : !activeSheetHasBbs
        ? 'all-bridge'
        : suiteScope;

  const rows = useMemo<UnifiedBbsRow[]>(() => {
    if (activeDeclarative) {
      return computeDeclarativeBridgeBbs(
        activeDeclarative.template,
        activeDeclarative.values
      ).map((r) => ({
        rowKey: r.barMark,
        barMark: r.barMark,
        description: r.description,
        zoneLabel: r.zoneLabel,
        dia: r.dia,
        spacingOrCountLabel: r.spacingOrCountLabel,
        totalBars: r.barsTotal,
        cuttingLengthMm: r.cuttingLengthMm,
        unitWeightKgPerM: r.unitWeightKgPerM,
        totalLengthM: r.totalLengthM,
        totalWeightKg: r.totalWeightKg,
      }));
    }

    if (activeSuiteSheet && effectiveScope === 'all-bridge') {
      const nGirders = activeSuiteSheet.suite.common.numGirders;
      const combined: UnifiedBbsRow[] = [];

      // Sh-04 L-Girder x numGirders
      for (const r of computeBarBendingSchedule(params)) {
        combined.push({
          rowKey: `lg-reinf:${r.barMark}`,
          sheetId: 'lg-reinf',
          sheetTag: `L-Girder (×${nGirders})`,
          barMark: r.barMark,
          description: r.description,
          zoneLabel: `L-Girder · ${r.zoneLabel}`,
          dia: r.dia,
          spacingOrCountLabel: r.spacingOrCountLabel,
          totalBars: r.barsInFullGirder * nGirders,
          cuttingLengthMm: r.cuttingLengthMm,
          unitWeightKgPerM: r.unitWeightKgPerM,
          totalLengthM: Number((r.totalLengthM * nGirders).toFixed(2)),
          totalWeightKg: Number((r.totalWeightKg * nGirders).toFixed(2)),
        });
      }

      // Sh-05, Sh-06, Sh-07, Sh-09
      for (const item of SUITE_REINF_SHEETS.slice(1)) {
        const mult = item.multiplier(nGirders);
        const sheetRows = computeSuiteSheetBbs(activeSuiteSheet.suite, item.id);
        for (const r of sheetRows) {
          combined.push({
            rowKey: `${item.id}:${r.barMark}`,
            sheetId: item.id,
            sheetTag: mult > 1 ? `${item.tag} (×${mult})` : item.tag,
            barMark: r.barMark,
            description: r.description,
            zoneLabel: `${item.tag} · ${r.zoneLabel}`,
            dia: r.dia,
            spacingOrCountLabel: r.spacingOrCountLabel,
            totalBars: r.totalBars * mult,
            cuttingLengthMm: r.cuttingLengthMm,
            unitWeightKgPerM: r.unitWeightKgPerM,
            totalLengthM: Number((r.totalLengthM * mult).toFixed(2)),
            totalWeightKg: Number((r.totalWeightKg * mult).toFixed(2)),
          });
        }
      }
      return combined;
    }

    if (activeSuiteSheet && activeSuiteSheet.sheetId !== 'lg-reinf') {
      return computeSuiteSheetBbs(activeSuiteSheet.suite, activeSuiteSheet.sheetId).map((r) => ({
        rowKey: `${activeSuiteSheet.sheetId}:${r.barMark}`,
        sheetId: activeSuiteSheet.sheetId,
        barMark: r.barMark,
        description: r.description,
        zoneLabel: r.zoneLabel,
        dia: r.dia,
        spacingOrCountLabel: r.spacingOrCountLabel,
        totalBars: r.totalBars,
        cuttingLengthMm: r.cuttingLengthMm,
        unitWeightKgPerM: r.unitWeightKgPerM,
        totalLengthM: r.totalLengthM,
        totalWeightKg: r.totalWeightKg,
      }));
    }

    return computeBarBendingSchedule(params).map((r) => ({
      rowKey: `lg-reinf:${r.barMark}`,
      sheetId: 'lg-reinf',
      barMark: r.barMark,
      description: r.description,
      zoneLabel: r.zoneLabel,
      dia: r.dia,
      spacingOrCountLabel: r.spacingOrCountLabel,
      totalBars: r.barsInFullGirder,
      cuttingLengthMm: r.cuttingLengthMm,
      unitWeightKgPerM: r.unitWeightKgPerM,
      totalLengthM: r.totalLengthM,
      totalWeightKg: r.totalWeightKg,
    }));
  }, [activeDeclarative, activeSuiteSheet, effectiveScope, params]);

  const distinctDias = useMemo(
    () => Array.from(new Set(rows.map((r) => r.dia))).sort((a, b) => a - b),
    [rows]
  );

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (diaFilter !== 'all' && r.dia !== diaFilter) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        r.barMark.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.zoneLabel.toLowerCase().includes(q)
      );
    });
  }, [rows, query, diaFilter]);

  const totalWeightKg = useMemo(
    () => rows.reduce((sum, r) => sum + r.totalWeightKg, 0),
    [rows]
  );
  const totalBarsCount = useMemo(
    () => rows.reduce((sum, r) => sum + r.totalBars, 0),
    [rows]
  );

  const activeSheetMeta = activeSuiteSheet
    ? BRIDGE_SHEETS_CATALOG.find((s) => s.id === activeSuiteSheet.sheetId)
    : undefined;

  const activeTitle = activeDeclarative
    ? activeDeclarative.template.name
    : effectiveScope === 'all-bridge' && activeSuiteSheet
      ? `Complete Bridge Superstructure (${(activeSuiteSheet.suite.common.expJointSpan / 1000).toFixed(1)}m · ${activeSuiteSheet.suite.common.numGirders} Girders)`
      : activeSheetMeta
        ? `Sh-${activeSheetMeta.sheetNumber}: ${activeSheetMeta.shortLabel}`
        : `PSC / RCC L-Girder (${girderMetrics.fullGirderLength} mm)`;

  const handleDownloadCsv = () => {
    const header = [
      'Bar Mark',
      'Description',
      'Zone',
      'Dia (mm)',
      'Spacing / Count',
      'Total Bars',
      'Cutting Length (mm)',
      'Unit Weight (kg/m)',
      'Total Length (m)',
      'Total Weight (kg)',
    ];
    const csvLines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.barMark,
          `"${r.description}"`,
          `"${r.zoneLabel}"`,
          r.dia,
          `"${r.spacingOrCountLabel}"`,
          r.totalBars,
          r.cuttingLengthMm,
          r.unitWeightKgPerM,
          r.totalLengthM,
          r.totalWeightKg,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = activeDeclarative
      ? activeDeclarative.template.id
      : effectiveScope === 'all-bridge'
        ? `Complete-Bridge-Superstructure-${params.geometry.clearCover}mm`
        : `${activeSuiteSheet?.sheetId ?? 'L-Girder'}-${girderMetrics.fullGirderLength}mm`;
    a.download = `${slug}-BBS.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentSelectedMark = activeDeclarative
    ? activeDeclarative.selectedMark
    : activeSuiteSheet && activeSuiteSheet.sheetId !== 'lg-reinf'
      ? activeSuiteSheet.selectedMark
      : selectedBar;

  return (
    <div className="flex-1 bg-white border border-slate-200 rounded-lg p-6 space-y-6 overflow-y-auto">
      {/* Header & CSV Download */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Live Bar Bending Schedule &amp; Reinforcement Takeoff
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {activeDeclarative
              ? `Computed dynamically for ${activeDeclarative.template.name} (${activeDeclarative.template.sheetMeta.concreteGrade} · ${activeDeclarative.template.sheetMeta.steelGrade})`
              : effectiveScope === 'all-bridge' && activeSuiteSheet
                ? `Complete 1-span superstructure BBS: ${activeSuiteSheet.suite.common.numGirders} L-Girders + 2 End Cross Girders + 1 Int Cross Girder + Deck Slab + ${activeSuiteSheet.suite.common.numGirders * 2} End Blocks (${activeSuiteSheet.suite.common.steelGrade})`
                : `Computed dynamically for ${activeTitle} (${params.notes.steelGrade} ${params.notes.steelCode} · Cover ${params.geometry.clearCover} mm)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!activeDeclarative && activeSuiteSheet && (
            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-md"
              role="group"
              aria-label="BBS takeoff scope"
            >
              <button
                type="button"
                disabled={!activeSheetHasBbs}
                onClick={() => setSuiteScope('active')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  effectiveScope === 'active'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 disabled:opacity-40'
                }`}
              >
                Active Sheet
              </button>
              <button
                type="button"
                onClick={() => setSuiteScope('all-bridge')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  effectiveScope === 'all-bridge'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Bridge Sheets
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download BBS CSV
          </button>
        </div>
      </div>

      {/* Quantitative Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500">Total HYSD Steel Weight</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {totalWeightKg.toFixed(1)} kg
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            {(totalWeightKg / 1000).toFixed(3)} Metric Tonnes
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Total Cut Pieces</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {totalBarsCount} pcs
          </div>
          <div className="text-xs text-slate-500">Across {rows.length} Parametric Marks</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Active Scope</div>
          <div className="text-sm font-bold text-slate-900 mt-1 truncate">{activeTitle}</div>
          <div className="text-xs text-slate-500">
            {activeDeclarative ? activeDeclarative.template.codeStandard : 'IRC:112-2020 / IS:1786'}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Material Specification</div>
          <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {activeDeclarative
              ? activeDeclarative.template.sheetMeta.steelGrade
              : `${params.notes.lapMultiplier}Φ / ${params.notes.anchorageMultiplier}Φ`}
          </div>
          <div className="text-xs text-slate-500">
            {activeDeclarative
              ? activeDeclarative.template.sheetMeta.concreteGrade
              : `${params.notes.concreteGradeGirder} Precast · ${params.notes.concreteGradeDeck} Deck`}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="search"
            aria-label="Search Bar Bending Schedule"
            placeholder="Search bar mark, sheet, or zone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto"
          role="group"
          aria-label="Filter by bar diameter"
        >
          <button
            type="button"
            onClick={() => setDiaFilter('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              diaFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Diameters
          </button>
          {distinctDias.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDiaFilter(d)}
              className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                diaFilter === d
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {d} mm
            </button>
          ))}
        </div>
      </div>

      {/* BBS Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-md">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              <th className="py-2.5 px-3">Mark</th>
              <th className="py-2.5 px-3">Component Description</th>
              <th className="py-2.5 px-3">Sheet / Zone</th>
              <th className="py-2.5 px-3 text-right">Dia (mm)</th>
              <th className="py-2.5 px-3">Spacing / Nos</th>
              <th className="py-2.5 px-3 text-right">Total Nos</th>
              <th className="py-2.5 px-3 text-right">Cut Length (mm)</th>
              <th className="py-2.5 px-3 text-right">Total Length (m)</th>
              <th className="py-2.5 px-3 text-right">Weight (kg)</th>
              <th className="py-2.5 px-3 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-8 text-center text-slate-500">
                  No reinforcement bars match the current filter.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setDiaFilter('all');
                    }}
                    className="text-blue-700 font-medium hover:underline"
                  >
                    Reset filters
                  </button>
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const isSelected = currentSelectedMark === row.barMark;
                return (
                  <tr
                    key={row.rowKey}
                    className={`hover:bg-slate-50 transition-colors ${
                      isSelected ? 'bg-red-50/50' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      ({row.barMark})
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{row.description}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.zoneLabel}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {row.dia}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">
                      {row.spacingOrCountLabel}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {row.totalBars}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {row.cuttingLengthMm}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.totalLengthM.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {row.totalWeightKg.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeDeclarative) {
                            activeDeclarative.onSelectMarkAndViewSheet(row.barMark);
                          } else if (activeSuiteSheet && row.sheetId && row.sheetId !== 'lg-reinf') {
                            activeSuiteSheet.onSelectMarkAndViewSheet(row.barMark, row.sheetId);
                          } else {
                            onSelectBarAndViewSheet(row.barMark as BarMarkId);
                          }
                        }}
                        className="text-blue-700 hover:text-blue-900 font-medium hover:underline whitespace-nowrap"
                      >
                        Locate on Sheet
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
