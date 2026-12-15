import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileJson, Printer, Upload } from 'lucide-react';
import { generateGirderAutoLisp } from '../../model/autolispGenerator';
import {
  BRIDGE_SHEETS_CATALOG,
  BridgeProjectSuite,
  BridgeSheetId,
  computeSuiteSheetBbs,
  generateBridgeSheetAutoLisp,
} from '../../model/bridgeSuiteParams';
import {
  BridgeVariableValues,
  computeDeclarativeBridgeBbs,
  DeclarativeBridgeTemplate,
  generateDeclarativeBridgeAutoLisp,
} from '../../model/bridgeTemplates';
import { computeBarBendingSchedule, computeLongitudinalMetrics } from '../../model/girderGeometry';
import { GirderDrawingParams, validateGirderParams } from '../../model/girderParams';

interface ExportCadViewProps {
  params: GirderDrawingParams;
  onImportParams: (next: GirderDrawingParams) => void;
  onExportSvg: () => void;
  onDownloadAutoLisp: () => void;
  onReturnToSheetAndPrint: () => void;
  activeDeclarative?: {
    template: DeclarativeBridgeTemplate;
    values: BridgeVariableValues;
    onImportValues: (vals: BridgeVariableValues) => void;
  };
  activeSuiteSheet?: {
    sheetId: BridgeSheetId;
    suite: BridgeProjectSuite;
    onImportSuite: (next: BridgeProjectSuite) => void;
  };
}

export const ExportCadView: React.FC<ExportCadViewProps> = ({
  params,
  onImportParams,
  onExportSvg,
  onDownloadAutoLisp,
  onReturnToSheetAndPrint,
  activeDeclarative,
  activeSuiteSheet,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const metrics = computeLongitudinalMetrics(params);
  const isCustomSuiteSheet = Boolean(
    !activeDeclarative && activeSuiteSheet && activeSuiteSheet.sheetId !== 'lg-reinf'
  );
  const sheetMeta = activeSuiteSheet
    ? BRIDGE_SHEETS_CATALOG.find((s) => s.id === activeSuiteSheet.sheetId)
    : undefined;

  const totalSteelKg = useMemo(() => {
    if (activeDeclarative) {
      return computeDeclarativeBridgeBbs(
        activeDeclarative.template,
        activeDeclarative.values
      ).reduce((s, r) => s + r.totalWeightKg, 0);
    }
    if (isCustomSuiteSheet && activeSuiteSheet) {
      return computeSuiteSheetBbs(activeSuiteSheet.suite, activeSuiteSheet.sheetId).reduce(
        (s, r) => s + r.totalWeightKg,
        0
      );
    }
    return computeBarBendingSchedule(params).reduce((s, r) => s + r.totalWeightKg, 0);
  }, [activeDeclarative, isCustomSuiteSheet, activeSuiteSheet, params]);

  const lispCode = useMemo(() => {
    if (activeDeclarative) {
      return generateDeclarativeBridgeAutoLisp(
        activeDeclarative.template,
        activeDeclarative.values
      );
    }
    if (isCustomSuiteSheet && activeSuiteSheet) {
      return generateBridgeSheetAutoLisp(
        activeSuiteSheet.suite,
        activeSuiteSheet.sheetId,
        params.titleBlock
      );
    }
    return generateGirderAutoLisp(params);
  }, [activeDeclarative, isCustomSuiteSheet, activeSuiteSheet, params]);

  const lispLineCount = useMemo(() => lispCode.split('\n').length, [lispCode]);
  const commandName = activeDeclarative
    ? activeDeclarative.template.lispCommand
    : sheetMeta?.lispCommand || 'LGIRDER';
  const fileNameLabel = activeDeclarative
    ? `${activeDeclarative.template.id}.lsp`
    : isCustomSuiteSheet && activeSuiteSheet
      ? `${activeSuiteSheet.sheetId}-${activeSuiteSheet.suite.common.expJointSpan}mm.lsp`
      : `L-Girder-Reinf-${metrics.fullGirderLength}mm.lsp`;

  const handleCopyLisp = async () => {
    try {
      await navigator.clipboard.writeText(lispCode);
      setCopied(true);
      setStatusMessage('Copied complete parametric AutoLISP (.lsp) code to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage(
        'Clipboard write blocked in browser frame; use Download AutoLISP (.LSP) instead.'
      );
    }
  };

  const handleDownloadJson = () => {
    const payload = activeDeclarative
      ? {
          templateId: activeDeclarative.template.id,
          template: activeDeclarative.template,
          values: activeDeclarative.values,
        }
      : activeSuiteSheet
        ? {
            version: 'bridge-suite-10-sheet-v1',
            suite: activeSuiteSheet.suite,
            girderParams: params,
          }
        : params;
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeDeclarative
      ? `${activeDeclarative.template.id}-params.json`
      : `Bridge-10Sheet-Suite-${activeSuiteSheet?.suite.common.expJointSpan ?? metrics.fullGirderLength}mm.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Saved complete parametric bridge project JSON.');
  };

  const handleImportJsonFile: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (activeDeclarative && parsed?.values && typeof parsed.values === 'object') {
        activeDeclarative.onImportValues(parsed.values as BridgeVariableValues);
        setStatusMessage(`Loaded variable configuration from ${file.name}.`);
        return;
      }
      if (parsed?.suite?.common && activeSuiteSheet) {
        activeSuiteSheet.onImportSuite(parsed.suite as BridgeProjectSuite);
        if (parsed.girderParams?.geometry && parsed.girderParams?.bars) {
          onImportParams(parsed.girderParams as GirderDrawingParams);
        }
        setStatusMessage(`Loaded complete 10-sheet bridge suite from ${file.name}.`);
        return;
      }
      if (!parsed.geometry || !parsed.bars || !parsed.notes || !parsed.titleBlock) {
        setStatusMessage(
          'Invalid configuration file: missing geometry or reinforcement schedule fields.'
        );
        return;
      }
      const issues = validateGirderParams(parsed as GirderDrawingParams);
      onImportParams(parsed as GirderDrawingParams);
      setStatusMessage(
        issues.length === 0
          ? `Loaded parametric configuration from ${file.name}.`
          : `Loaded ${file.name} with ${issues.length} geometry warning(s).`
      );
    } catch {
      setStatusMessage('Could not parse JSON configuration file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex-1 bg-white border border-slate-200 rounded-lg p-6 space-y-6 overflow-y-auto">
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            AutoCAD AutoLISP (.LSP) Studio &amp; Vector CAD Deliverables
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {activeDeclarative
              ? `Live parametric AutoLISP program bound to ${activeDeclarative.template.name} (${activeDeclarative.template.views.length} 2D views · ${totalSteelKg.toFixed(1)} kg HYSD steel).`
              : isCustomSuiteSheet && activeSuiteSheet && sheetMeta
                ? `Live parametric AutoLISP for Sh-${sheetMeta.sheetNumber}: ${sheetMeta.title} (Span ${activeSuiteSheet.suite.common.expJointSpan} mm · Deck ${activeSuiteSheet.suite.common.deckWidth} mm${totalSteelKg > 0 ? ` · ${totalSteelKg.toFixed(1)} kg steel` : ''}).`
                : `Live parametric AutoLISP program bound to the active ${metrics.fullGirderLength} mm girder (${params.geometry.girderDepth} mm depth · ${params.geometry.topFlangeWidth} mm top flange · ${totalSteelKg.toFixed(1)} kg HYSD steel).`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onDownloadAutoLisp();
              setStatusMessage(`Downloaded ${fileNameLabel} for AutoCAD.`);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Download AutoLISP (.LSP)
          </button>
          <button
            type="button"
            onClick={handleCopyLisp}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? 'Copied .LSP' : 'Copy AutoLISP Code'}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="px-4 py-2.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded"
        >
          {statusMessage}
        </div>
      )}

      {/* Primary Section: AutoCAD AutoLISP (.LSP) Generator & Live Script Inspector */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">
              01. Full-Sheet AutoCAD AutoLISP Program
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{lispLineCount} lines</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Command: {commandName}</span>
            <span aria-hidden="true">·</span>
            <span>Native AutoCAD DIMENSION entities on dedicated layers</span>
          </div>
          <span className="font-mono text-slate-500">
            AutoCAD 2004–2026 · Civil 3D · BricsCAD · ZWCAD
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-md p-4">
          <div>
            <div className="font-semibold text-slate-900">Step 1. Load Script in AutoCAD</div>
            <p className="text-slate-600 mt-1 leading-relaxed">
              Run <span className="font-mono font-semibold text-slate-900">APPLOAD</span> in AutoCAD
              (or drag the downloaded <span className="font-mono">.lsp</span> file directly onto the
              modelspace canvas).
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Step 2. Execute Command</div>
            <p className="text-slate-600 mt-1 leading-relaxed">
              Type <span className="font-mono font-semibold text-slate-900">{commandName}</span> and
              press Enter. Creates real associative <span className="font-mono">DIMENSION</span>{' '}
              entities and bar callouts automatically.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Step 3. Edit Shared Variables Anytime</div>
            <p className="text-slate-600 mt-1 leading-relaxed">
              Change any common bridge dimension or bar spacing in Input Variables to regenerate all
              10 sheets live, or edit the <span className="font-mono">(setq ...)</span> header inside
              the <span className="font-mono">.lsp</span> file.
            </p>
          </div>
        </div>

        <div className="border border-slate-300 rounded-md overflow-hidden bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs font-mono text-slate-300">
            <span>{fileNameLabel}</span>
            <span>
              {activeDeclarative || isCustomSuiteSheet
                ? 'Layers: BR-CONCRETE · BR-REBAR-MAIN · BR-REBAR-STIRRUP · BR-CABLE · BR-DIM · BR-TEXT'
                : 'Layers: LG-CONCRETE · LG-REBAR-MAIN · LG-REBAR-STIRRUP · LG-DIM · LG-DIM-LAP · LG-BAR-LABEL'}
            </span>
          </div>
          <pre
            aria-label="Generated AutoLISP source code"
            className="p-4 text-[11.5px] leading-relaxed font-mono overflow-auto max-h-[380px] select-all"
          >
            <code>{lispCode}</code>
          </pre>
        </div>
      </section>

      {/* Secondary Deliverables Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
        <div className="p-4 border border-slate-200 rounded-lg flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">02. ISO A1 Vector Sheet (.SVG)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Exports the active true-scale vector 2D bridge drawing sheet including all views,
              schedules, notes, and title block.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => {
                onExportSvg();
                setStatusMessage('Exported complete ISO A1 SVG engineering drawing.');
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download Vector SVG
            </button>
          </div>
        </div>

        <div className="p-4 border border-slate-200 rounded-lg flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">03. Print / Landscape PDF</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Switches to the full engineering sheet and triggers landscape print formatting with
              sidebars hidden.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={onReturnToSheetAndPrint}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="p-4 border border-slate-200 rounded-lg flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">04. Complete 10-Sheet Project (.JSON)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Save or reload all shared common variables, all 10 sheet reinforcement/cable/bearing
              schedules, and title block metadata.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileJson className="w-3.5 h-3.5" />
              Save JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Load JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJsonFile}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
