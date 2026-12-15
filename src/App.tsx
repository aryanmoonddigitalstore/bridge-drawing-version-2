/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BridgeSuiteCadSheet } from './components/cad/BridgeSuiteCadSheet';
import { CompositeBridgeCadSheet } from './components/cad/CompositeBridgeCadSheet';
import { CompositeBridgeControlPanel } from './components/controls/CompositeBridgeControlPanel';
import {
  COMPOSITE_SHEETS_CATALOG,
  CompositeCommonVariables,
  CompositeSheetId,
  DEFAULT_COMPOSITE_SUITE,
  generateCompositeSheetAutoLisp,
} from './model/compositeBridgeSuite';
import {
  BLUEPRINT_CAD_PALETTE,
  PAPER_CAD_PALETTE,
} from './components/cad/CadPrimitives';
import { CropComparePanel } from './components/cad/CropComparePanel';
import { DeclarativeBridgeCadSheet } from './components/cad/DeclarativeBridgeCadSheet';
import { GirderCadSheet } from './components/cad/GirderCadSheet';
import { SUITE_SHEET_H, SUITE_SHEET_W } from './components/cad/sheets/SuiteSharedSvg';
import { BridgeSuiteControlPanel } from './components/controls/BridgeSuiteControlPanel';
import { DeclarativeVariablePanel } from './components/controls/DeclarativeVariablePanel';
import { SteelComplianceStrip } from './components/controls/SteelComplianceStrip';
import {
  mapHandoverToBridgeSuite,
  mapHandoverToCompositeSuite,
  mapHandoverToDeclarativeVars,
  ParsedHandoverSummary,
  parseAndValidateHandover,
} from './model/designLineHandover';
import {
  evaluateTemplateCompliance,
  SteelAreaDemandMap,
} from './model/rebarAutoSizer';
import {
  ControlTab,
  ParametricControlPanel,
} from './components/controls/ParametricControlPanel';
import { BbsTakeoffView } from './components/views/BbsTakeoffView';
import { BridgeExpertStudioView } from './components/views/BridgeExpertStudioView';
import { ExportCadView } from './components/views/ExportCadView';
import { ReferenceCompareView } from './components/views/ReferenceCompareView';
import {
  ActiveBridgeTemplateId,
  TemplatesLibraryView,
} from './components/views/TemplatesLibraryView';
import { generateGirderAutoLisp } from './model/autolispGenerator';
import {
  BRIDGE_SHEETS_CATALOG,
  BridgeProjectSuite,
  BridgeSheetId,
  CommonBridgeVariables,
  computeSuiteSheetBbs,
  DEFAULT_BRIDGE_SUITE,
  generateBridgeSheetAutoLisp,
  SheetBarRow,
  syncCommonToGirderParams,
  syncGirderParamsToCommon,
} from './model/bridgeSuiteParams';
import {
  BridgeVariableValues,
  BUILTIN_DECLARATIVE_TEMPLATES,
  computeDeclarativeBridgeBbs,
  DeclarativeBridgeTemplate,
  generateDeclarativeBridgeAutoLisp,
  getDefaultVariableValues,
} from './model/bridgeTemplates';
import {
  CropRect,
  mapSvgCropToReferencePdf,
  PdfFineAlign,
  SavedCropCorrectionNote,
} from './model/cropComparison';
import {
  computeBarBendingSchedule,
  computeDynamicSheetLayout,
  computeLongitudinalMetrics,
} from './model/girderGeometry';
import {
  BarMarkId,
  DEFAULT_GIRDER_PARAMS,
  GirderDrawingParams,
  validateGirderParams,
} from './model/girderParams';

type WorkspaceView = 'sheet' | 'templates' | 'expert' | 'bbs' | 'compare' | 'export';

const STORAGE_KEY = 'girder_cad_parametric_v1';
const SUITE_STORAGE_KEY = 'bridge_cad_suite_v1';
const COMPOSITE_SUITE_STORAGE_KEY = 'bridge_cad_composite_suite_v1';
const ACTIVE_COMPOSITE_SHEET_STORAGE_KEY = 'bridge_cad_active_composite_sheet_v1';
const ACTIVE_SHEET_STORAGE_KEY = 'bridge_cad_active_sheet_v1';
const ACTIVE_TEMPLATE_STORAGE_KEY = 'bridge_cad_active_template_v1';
const DECLARATIVE_VALUES_STORAGE_KEY = 'bridge_cad_declarative_values_v1';
const LEGACY_CROP_NOTES_STORAGE_KEY = 'girder_cad_crop_notes_v1';
const ACTIVE_CROP_STATE_KEY = 'girder_cad_active_crop_state_v1';

interface PersistedActiveCropState {
  activeCrop: CropRect | null;
  detectedCropBars: BarMarkId[];
  cropMessage: string;
  pdfAlign: PdfFineAlign;
  comparePanelOpen: boolean;
}

function loadInitialActiveCropState(): PersistedActiveCropState {
  try {
    const raw = localStorage.getItem(ACTIVE_CROP_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedActiveCropState>;
      if (parsed && typeof parsed === 'object') {
        return {
          activeCrop: parsed.activeCrop ?? null,
          detectedCropBars: Array.isArray(parsed.detectedCropBars) ? parsed.detectedCropBars : [],
          cropMessage: typeof parsed.cropMessage === 'string' ? parsed.cropMessage : '',
          pdfAlign: parsed.pdfAlign ?? { dx: 0, dy: 0, scale: 1 },
          comparePanelOpen: Boolean(parsed.comparePanelOpen && parsed.activeCrop),
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    activeCrop: null,
    detectedCropBars: [],
    cropMessage: '',
    pdfAlign: { dx: 0, dy: 0, scale: 1 },
    comparePanelOpen: false,
  };
}

function loadInitialParams(): GirderDrawingParams {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GIRDER_PARAMS;
    const parsed = JSON.parse(raw) as GirderDrawingParams;
    if (parsed?.geometry && parsed?.bars && parsed?.notes && parsed?.titleBlock) {
      return parsed;
    }
  } catch {
    // Fallback cleanly to reference drawing defaults
  }
  return DEFAULT_GIRDER_PARAMS;
}

function loadInitialSuite(): BridgeProjectSuite {
  try {
    const raw = localStorage.getItem(SUITE_STORAGE_KEY);
    if (!raw) return DEFAULT_BRIDGE_SUITE;
    const parsed = JSON.parse(raw) as Partial<BridgeProjectSuite>;
    if (
      parsed?.common &&
      parsed?.endCrossGirder &&
      parsed?.intCrossGirder &&
      parsed?.deckSlab &&
      parsed?.cableProfile &&
      parsed?.endBlock &&
      parsed?.bearingForce
    ) {
      return {
        common: { ...DEFAULT_BRIDGE_SUITE.common, ...parsed.common },
        endCrossGirder: { ...DEFAULT_BRIDGE_SUITE.endCrossGirder, ...parsed.endCrossGirder },
        intCrossGirder: { ...DEFAULT_BRIDGE_SUITE.intCrossGirder, ...parsed.intCrossGirder },
        deckSlab: { ...DEFAULT_BRIDGE_SUITE.deckSlab, ...parsed.deckSlab },
        cableProfile: { ...DEFAULT_BRIDGE_SUITE.cableProfile, ...parsed.cableProfile },
        endBlock: { ...DEFAULT_BRIDGE_SUITE.endBlock, ...parsed.endBlock },
        bearingForce: { ...DEFAULT_BRIDGE_SUITE.bearingForce, ...parsed.bearingForce },
      };
    }
  } catch {
    // Fallback cleanly to defaults
  }
  return DEFAULT_BRIDGE_SUITE;
}

function loadInitialCompositeSuite(): CompositeCommonVariables {
  try {
    const raw = localStorage.getItem(COMPOSITE_SUITE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CompositeCommonVariables>;
      if (parsed && typeof parsed === 'object' && typeof parsed.spanLength === 'number') {
        return { ...DEFAULT_COMPOSITE_SUITE, ...parsed };
      }
    }
  } catch {
    // Fallback cleanly to defaults
  }
  return DEFAULT_COMPOSITE_SUITE;
}

function loadInitialCompositeSheetId(): CompositeSheetId {
  try {
    const saved = localStorage.getItem(ACTIVE_COMPOSITE_SHEET_STORAGE_KEY) as CompositeSheetId | null;
    if (saved && COMPOSITE_SHEETS_CATALOG.some((s) => s.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'csb-gad';
}

function loadInitialSheetId(): BridgeSheetId {
  try {
    const saved = localStorage.getItem(ACTIVE_SHEET_STORAGE_KEY) as BridgeSheetId | null;
    if (saved && BRIDGE_SHEETS_CATALOG.some((s) => s.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'ss-dim-1';
}

function loadInitialTemplateId(): ActiveBridgeTemplateId {
  try {
    const saved = localStorage.getItem(ACTIVE_TEMPLATE_STORAGE_KEY);
    if (!saved || saved === 'rcc-box-culvert' || saved === 'rcc-tbeam-deck') {
      return 'psc-l-girder';
    }
    return saved;
  } catch {
    return 'psc-l-girder';
  }
}

function loadInitialDeclarativeValues(): Record<string, BridgeVariableValues> {
  try {
    const raw = localStorage.getItem(DECLARATIVE_VALUES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as Record<string, BridgeVariableValues>;
      }
    }
  } catch {
    // Ignore
  }
  const seeded: Record<string, BridgeVariableValues> = {};
  for (const tpl of BUILTIN_DECLARATIVE_TEMPLATES) {
    seeded[tpl.id] = getDefaultVariableValues(tpl);
  }
  return seeded;
}

function patchSheetBars(bars: SheetBarRow[], patch: Record<string, number>): SheetBarRow[] {
  let changed = false;
  const next = bars.map((bar) => {
    const markLower = bar.mark.toLowerCase();
    let updated = bar;
    for (const [key, val] of Object.entries(patch)) {
      if (!Number.isFinite(val)) continue;
      const lowerKey = key.toLowerCase();
      if (lowerKey === `${markLower}dia` || lowerKey === `${markLower}_dia`) {
        updated = { ...updated, dia: val };
        changed = true;
      } else if (
        (lowerKey === `${markLower}spacing` || lowerKey === `${markLower}_spacing`) &&
        updated.spacingMm !== undefined
      ) {
        updated = {
          ...updated,
          spacingMm: val,
          specLabel: updated.specLabel.replace(/\d+\s*C\/C/i, `${val} C/C`),
        };
        changed = true;
      } else if (
        (lowerKey === `${markLower}nos` || lowerKey === `${markLower}_nos`) &&
        updated.nos !== undefined
      ) {
        updated = {
          ...updated,
          nos: val,
          specLabel: updated.groups ? `${updated.groups}X${val} NOS` : `${val} NOS`,
        };
        changed = true;
      } else if (lowerKey === `${markLower}cutlen` || lowerKey === `${markLower}_cutlen`) {
        updated = { ...updated, cutLengthMm: val };
        changed = true;
      }
    }
    return updated;
  });
  return changed ? next : bars;
}

export default function App() {
  const [params, setParams] = useState<GirderDrawingParams>(loadInitialParams);
  const [bridgeSuite, setBridgeSuite] = useState<BridgeProjectSuite>(loadInitialSuite);
  const [activeSheetId, setActiveSheetId] = useState<BridgeSheetId>(loadInitialSheetId);
  const [compositeSuite, setCompositeSuite] = useState<CompositeCommonVariables>(loadInitialCompositeSuite);
  const [activeCompositeSheetId, setActiveCompositeSheetId] = useState<CompositeSheetId>(loadInitialCompositeSheetId);
  const [activeTemplateId, setActiveTemplateId] =
    useState<ActiveBridgeTemplateId>(loadInitialTemplateId);
  const [customTemplates, setCustomTemplates] = useState<DeclarativeBridgeTemplate[]>([]);
  const [declarativeVarMap, setDeclarativeVarMap] =
    useState<Record<string, BridgeVariableValues>>(loadInitialDeclarativeValues);

  const [activeView, setActiveView] = useState<WorkspaceView>('sheet');
  const [controlTab, setControlTab] = useState<ControlTab>('geometry');
  const [selectedBar, setSelectedBar] = useState<BarMarkId | null>(null);
  const [hoveredBar, setHoveredBar] = useState<BarMarkId | null>(null);
  const [selectedSuiteMark, setSelectedSuiteMark] = useState<string | null>(null);
  const [hoveredSuiteMark, setHoveredSuiteMark] = useState<string | null>(null);
  const [selectedDeclarativeMark, setSelectedDeclarativeMark] = useState<string | null>(null);
  const [hoveredDeclarativeMark, setHoveredDeclarativeMark] = useState<string | null>(null);

  const [cadTheme, setCadTheme] = useState<'paper' | 'blueprint'>('paper');
  const [showDimensions, setShowDimensions] = useState<boolean>(true);
  const [variablesOpen, setVariablesOpen] = useState<boolean>(false);
  const [aiDraftBrief, setAiDraftBrief] = useState<string>('');

  // Area Crop Selection, Provided PDF Match, and Message Box state (PSC L-Girder reference PDF)
  const initialCropState = useMemo(loadInitialActiveCropState, []);
  const [activeCrop, setActiveCrop] = useState<CropRect | null>(initialCropState.activeCrop);
  const [detectedCropBars, setDetectedCropBars] = useState<BarMarkId[]>(
    initialCropState.detectedCropBars
  );
  const [cropMessage, setCropMessage] = useState<string>(initialCropState.cropMessage);
  const [pdfAlign, setPdfAlign] = useState<PdfFineAlign>(initialCropState.pdfAlign);
  const [comparePanelOpen, setComparePanelOpen] = useState<boolean>(
    initialCropState.comparePanelOpen
  );
  const [compareExpandedWide, setCompareExpandedWide] = useState<boolean>(false);
  const [savedCropNotes, setSavedCropNotes] = useState<SavedCropCorrectionNote[]>([]);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const lastSheetPngRef = useRef<string | null>(null);

  const allDeclarativeTemplates = useMemo(
    () => [...BUILTIN_DECLARATIVE_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  const isCompositeSuite = activeTemplateId === 'composite-steel-bridge';

  const activeCompositeSheetMeta = useMemo(
    () =>
      COMPOSITE_SHEETS_CATALOG.find((s) => s.id === activeCompositeSheetId) ??
      COMPOSITE_SHEETS_CATALOG[0],
    [activeCompositeSheetId]
  );

  const activeDeclarativeTemplate = useMemo(
    () =>
      activeTemplateId === 'psc-l-girder' || activeTemplateId === 'composite-steel-bridge'
        ? null
        : allDeclarativeTemplates.find((t) => t.id === activeTemplateId) ?? null,
    [activeTemplateId, allDeclarativeTemplates]
  );

  const activeDeclarativeValues = useMemo<BridgeVariableValues>(() => {
    if (!activeDeclarativeTemplate) return {};
    return {
      ...getDefaultVariableValues(activeDeclarativeTemplate),
      ...(declarativeVarMap[activeDeclarativeTemplate.id] ?? {}),
    };
  }, [activeDeclarativeTemplate, declarativeVarMap]);

  const activeSheetMeta = useMemo(
    () => BRIDGE_SHEETS_CATALOG.find((s) => s.id === activeSheetId) ?? BRIDGE_SHEETS_CATALOG[0],
    [activeSheetId]
  );

  // Bidirectional sync handlers keeping common variable names identical across all 10 sheets
  const handleChangeBridgeCommon = (nextCommon: CommonBridgeVariables) => {
    setBridgeSuite((prev) => ({ ...prev, common: nextCommon }));
    setParams((prev) => syncCommonToGirderParams(nextCommon, prev));
  };

  const handleChangeGirderParams = (nextParams: GirderDrawingParams) => {
    setParams(nextParams);
    setBridgeSuite((prev) => ({
      ...prev,
      common: syncGirderParamsToCommon(nextParams, prev.common),
    }));
  };

  const handleImportSuite = (nextSuite: BridgeProjectSuite) => {
    setBridgeSuite(nextSuite);
    setParams((prev) => syncCommonToGirderParams(nextSuite.common, prev));
  };

  const handleResetAllBridgeParams = () => {
    setBridgeSuite(DEFAULT_BRIDGE_SUITE);
    setParams(DEFAULT_GIRDER_PARAMS);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
    } catch {
      // Ignore quota errors
    }
  }, [params]);

  useEffect(() => {
    try {
      localStorage.setItem(SUITE_STORAGE_KEY, JSON.stringify(bridgeSuite));
    } catch {
      // Ignore quota errors
    }
  }, [bridgeSuite]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_SHEET_STORAGE_KEY, activeSheetId);
    } catch {
      // Ignore
    }
  }, [activeSheetId]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPOSITE_SUITE_STORAGE_KEY, JSON.stringify(compositeSuite));
    } catch {
      // Ignore
    }
  }, [compositeSuite]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_COMPOSITE_SHEET_STORAGE_KEY, activeCompositeSheetId);
    } catch {
      // Ignore
    }
  }, [activeCompositeSheetId]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_TEMPLATE_STORAGE_KEY, activeTemplateId);
    } catch {
      // Ignore
    }
  }, [activeTemplateId]);

  useEffect(() => {
    try {
      localStorage.setItem(DECLARATIVE_VALUES_STORAGE_KEY, JSON.stringify(declarativeVarMap));
    } catch {
      // Ignore
    }
  }, [declarativeVarMap]);

  useEffect(() => {
    try {
      const payload: PersistedActiveCropState = {
        activeCrop,
        detectedCropBars,
        cropMessage,
        pdfAlign,
        comparePanelOpen,
      };
      localStorage.setItem(ACTIVE_CROP_STATE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [activeCrop, detectedCropBars, cropMessage, pdfAlign, comparePanelOpen]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const legacyRaw = localStorage.getItem(LEGACY_CROP_NOTES_STORAGE_KEY);
        if (legacyRaw) {
          const legacyParsed = JSON.parse(legacyRaw);
          if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
            for (const note of [...legacyParsed].reverse()) {
              await fetch('/api/review-crops', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  id: `crop_recovered_${String(note.id ?? Date.now()).replace(/[^\w-]/g, '_')}`,
                  regionId: note.regionId,
                  regionLabel: note.regionLabel,
                  svgRect: note.svgRect,
                  pdfRect: note.pdfRect,
                  pdfAlign: note.pdfAlign,
                  detectedBars: note.detectedBars,
                  message: note.message,
                }),
              });
            }
          }
          localStorage.removeItem(LEGACY_CROP_NOTES_STORAGE_KEY);
        }

        const [cropsResp, tplResp] = await Promise.all([
          fetch('/api/review-crops', { credentials: 'include' }),
          fetch('/api/templates'),
        ]);

        if (cropsResp.ok) {
          const data = await cropsResp.json();
          if (!cancelled && Array.isArray(data?.submissions)) {
            setSavedCropNotes(data.submissions as SavedCropCorrectionNote[]);
          }
        }
        if (tplResp.ok) {
          const tplData = await tplResp.json();
          if (!cancelled && Array.isArray(tplData?.templates)) {
            setCustomTemplates(tplData.templates as DeclarativeBridgeTemplate[]);
          }
        }
      } catch {
        // Ignore transient startup fetch errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (
      activeTemplateId !== 'psc-l-girder' &&
      activeTemplateId !== 'composite-steel-bridge' &&
      !BUILTIN_DECLARATIVE_TEMPLATES.some((t) => t.id === activeTemplateId) &&
      !customTemplates.some((t) => t.id === activeTemplateId)
    ) {
      setActiveTemplateId('psc-l-girder');
    }
  }, [activeTemplateId, customTemplates]);

  const validationIssues = useMemo(() => validateGirderParams(params), [params]);
  const bbsRows = useMemo(() => computeBarBendingSchedule(params), [params]);
  const metrics = useMemo(() => computeLongitudinalMetrics(params), [params]);

  const activeSuiteBbs = useMemo(() => {
    if (activeDeclarativeTemplate || activeSheetId === 'lg-reinf') return [];
    return computeSuiteSheetBbs(bridgeSuite, activeSheetId);
  }, [activeDeclarativeTemplate, activeSheetId, bridgeSuite]);

  const activeDeclarativeBbs = useMemo(() => {
    if (!activeDeclarativeTemplate) return [];
    return computeDeclarativeBridgeBbs(activeDeclarativeTemplate, activeDeclarativeValues);
  }, [activeDeclarativeTemplate, activeDeclarativeValues]);

  const activeBarDetails = useMemo(() => {
    if (activeDeclarativeTemplate) {
      const mark = selectedDeclarativeMark ?? hoveredDeclarativeMark;
      if (!mark) return null;
      const found = activeDeclarativeBbs.find((r) => r.barMark === mark);
      if (!found) return null;
      return {
        barMark: found.barMark,
        description: found.description,
        dia: found.dia,
        spacingOrCountLabel: found.spacingOrCountLabel,
        totalPcs: found.barsTotal,
        cuttingLengthMm: found.cuttingLengthMm,
        totalWeightKg: found.totalWeightKg,
      };
    }
    if (activeSheetId !== 'lg-reinf') {
      const mark = selectedSuiteMark ?? hoveredSuiteMark;
      if (!mark) return null;
      const found = activeSuiteBbs.find((r) => r.barMark === mark);
      if (!found) return null;
      return {
        barMark: found.barMark,
        description: found.description,
        dia: found.dia,
        spacingOrCountLabel: found.spacingOrCountLabel,
        totalPcs: found.totalBars,
        cuttingLengthMm: found.cuttingLengthMm,
        totalWeightKg: found.totalWeightKg,
      };
    }
    const mark = selectedBar ?? hoveredBar;
    if (!mark) return null;
    const found = bbsRows.find((r) => r.barMark === mark);
    if (!found) return null;
    return {
      barMark: found.barMark,
      description: found.description,
      dia: found.dia,
      spacingOrCountLabel: found.spacingOrCountLabel,
      totalPcs: found.barsInFullGirder,
      cuttingLengthMm: found.cuttingLengthMm,
      totalWeightKg: found.totalWeightKg,
    };
  }, [
    activeDeclarativeTemplate,
    selectedDeclarativeMark,
    hoveredDeclarativeMark,
    activeDeclarativeBbs,
    activeSheetId,
    selectedSuiteMark,
    hoveredSuiteMark,
    activeSuiteBbs,
    selectedBar,
    hoveredBar,
    bbsRows,
  ]);

  const mappedComparison = useMemo(() => {
    if (!activeCrop || activeDeclarativeTemplate || activeSheetId !== 'lg-reinf') return null;
    return mapSvgCropToReferencePdf(activeCrop, params);
  }, [activeCrop, activeDeclarativeTemplate, activeSheetId, params]);

  const effectiveDetectedBars = useMemo(() => {
    if (detectedCropBars.length > 0) return detectedCropBars;
    return mappedComparison ? mappedComparison.candidateBars.slice(0, 8) : [];
  }, [detectedCropBars, mappedComparison]);

  const handleSelectBar = (bar: BarMarkId | null) => {
    setSelectedBar(bar);
    if (bar) {
      setControlTab(bar === 'm1' ? 'mesh' : 'bars');
    }
  };

  const handleCropSelected = (rect: CropRect, bars: BarMarkId[]) => {
    setActiveCrop(rect);
    setDetectedCropBars(bars);
    setPdfAlign({ dx: 0, dy: 0, scale: 1 });
    setComparePanelOpen(true);
  };

  const handleClearCrop = () => {
    setActiveCrop(null);
    setDetectedCropBars([]);
    setPdfAlign({ dx: 0, dy: 0, scale: 1 });
    fetch('/api/review-crops/active', { method: 'DELETE', credentials: 'include' }).catch(() => {});
  };

  const handleDeleteCropNote = async (id: string) => {
    setSavedCropNotes((prev) => prev.filter((n) => n.id !== id));
    try {
      const resp = await fetch(`/api/review-crops/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await resp.json();
      if (resp.ok && Array.isArray(data?.submissions)) {
        setSavedCropNotes(data.submissions as SavedCropCorrectionNote[]);
      }
    } catch {
      // Keep optimistic UI state
    }
  };

  const handleClearAllCropNotes = async () => {
    setSavedCropNotes([]);
    try {
      await fetch('/api/review-crops', { method: 'DELETE', credentials: 'include' });
    } catch {
      // Keep optimistic empty state
    }
  };

  const handleRestoreCropNote = (note: SavedCropCorrectionNote) => {
    setActiveTemplateId('psc-l-girder');
    setActiveSheetId('lg-reinf');
    setActiveView('sheet');
    setActiveCrop(note.svgRect);
    setDetectedCropBars(note.detectedBars);
    setPdfAlign(note.pdfAlign);
    setCropMessage(note.message);
    setComparePanelOpen(true);
  };

  const handleUpdateDeclarativeValues = (templateId: string, nextVals: BridgeVariableValues) => {
    setDeclarativeVarMap((prev) => ({
      ...prev,
      [templateId]: nextVals,
    }));
  };

  const handleDeleteCustomTemplate = async (id: string) => {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
    if (activeTemplateId === id) {
      setActiveTemplateId('psc-l-girder');
    }
    try {
      const resp = await fetch(`/api/templates/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await resp.json();
      if (resp.ok && Array.isArray(data?.templates)) {
        setCustomTemplates(data.templates);
      }
    } catch {
      // Keep optimistic state
    }
  };

  const rasterizeActiveSvgToPng = async (): Promise<string | null> => {
    const svgNode = svgRef.current;
    if (!svgNode) return lastSheetPngRef.current;
    try {
      const useFixedIsoA1 = Boolean(activeDeclarativeTemplate || isCompositeSuite || activeSheetId !== 'lg-reinf');
      const sheetW = useFixedIsoA1 ? SUITE_SHEET_W : computeDynamicSheetLayout(params).sheetWidth;
      const sheetH = useFixedIsoA1 ? SUITE_SHEET_H : computeDynamicSheetLayout(params).sheetHeight;
      const clone = svgNode.cloneNode(true) as SVGSVGElement;
      const marquee = clone.querySelector('[data-crop-marquee="true"]');
      if (marquee) marquee.remove();
      clone.setAttribute('viewBox', `0 0 ${sheetW} ${sheetH}`);
      clone.setAttribute('width', '1440');
      clone.setAttribute('height', String(Math.round((1440 * sheetH) / Math.max(1, sheetW))));
      const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('SVG rasterize failed'));
          el.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.width || 1440;
        canvas.height = img.height || 1018;
        const ctx = canvas.getContext('2d');
        if (!ctx) return lastSheetPngRef.current;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const png = canvas.toDataURL('image/png');
        lastSheetPngRef.current = png;
        return png;
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      return lastSheetPngRef.current;
    }
  };

  // Apply AI variable & notes/titleBlock patch across the unified 10-sheet bridge template or any Declarative Template
  const handleApplyAiVariablePatch = (
    targetId: string | undefined,
    patch?: Record<string, number>,
    textPatch?: Record<string, string>,
    stayInPlace = false
  ) => {
    const resolvedTarget = targetId || activeTemplateId;
    if (resolvedTarget === 'composite-steel-bridge') {
      setCompositeSuite((prev) => {
        const next = { ...prev };
        const nextMap = next as unknown as Record<string, unknown>;
        if (patch) {
          for (const [key, val] of Object.entries(patch)) {
            if (!Number.isFinite(val)) continue;
            if (key in nextMap && typeof nextMap[key] === 'number') {
              nextMap[key] = val;
            }
          }
        }
        if (textPatch) {
          for (const [key, val] of Object.entries(textPatch)) {
            if (key in nextMap && typeof nextMap[key] === 'string') {
              nextMap[key] = val;
            }
          }
        }
        return next;
      });
      if (!stayInPlace) {
        setActiveTemplateId('composite-steel-bridge');
        setActiveView('sheet');
        setVariablesOpen(true);
      }
      return;
    }

    if (resolvedTarget === 'psc-l-girder') {
      let nextCommonSnapshot: CommonBridgeVariables | null = null;
      setBridgeSuite((prevSuite) => {
        const nextCommon = { ...prevSuite.common };
        let commonTouched = false;
        const nextCommonMap = nextCommon as unknown as Record<string, unknown>;
        if (patch) {
          for (const [key, val] of Object.entries(patch)) {
            if (!Number.isFinite(val)) continue;
            if (key in nextCommonMap && typeof nextCommonMap[key] === 'number') {
              nextCommonMap[key] = val;
              commonTouched = true;
            }
          }
        }
        if (textPatch) {
          for (const [key, val] of Object.entries(textPatch)) {
            if (key in nextCommonMap && typeof nextCommonMap[key] === 'string') {
              nextCommonMap[key] = val;
              commonTouched = true;
            }
          }
        }
        if (commonTouched) {
          nextCommonSnapshot = nextCommon;
        }
        return {
          ...prevSuite,
          common: nextCommon,
          endCrossGirder: patch
            ? { ...prevSuite.endCrossGirder, bars: patchSheetBars(prevSuite.endCrossGirder.bars, patch) }
            : prevSuite.endCrossGirder,
          intCrossGirder: patch
            ? { ...prevSuite.intCrossGirder, bars: patchSheetBars(prevSuite.intCrossGirder.bars, patch) }
            : prevSuite.intCrossGirder,
          deckSlab: patch
            ? { ...prevSuite.deckSlab, bars: patchSheetBars(prevSuite.deckSlab.bars, patch) }
            : prevSuite.deckSlab,
          endBlock: patch
            ? { ...prevSuite.endBlock, bars: patchSheetBars(prevSuite.endBlock.bars, patch) }
            : prevSuite.endBlock,
        };
      });

      setParams((prev) => {
        const syncedBase = nextCommonSnapshot
          ? syncCommonToGirderParams(nextCommonSnapshot, prev)
          : prev;
        const nextGeom = { ...syncedBase.geometry };
        const nextBars = { ...syncedBase.bars };
        const nextNotes = { ...syncedBase.notes };
        const nextTitle = { ...syncedBase.titleBlock };

        if (patch) {
          for (const [key, val] of Object.entries(patch)) {
            if (!Number.isFinite(val)) continue;
            if (key in nextGeom) {
              (nextGeom as Record<string, number>)[key] = val;
            } else if (
              key in nextNotes &&
              typeof (nextNotes as Record<string, unknown>)[key] === 'number'
            ) {
              (nextNotes as Record<string, unknown>)[key] = val;
            } else {
              const barMatch = key.match(
                /^(a1|a2|a3|b1|c1|d1|d2|d3|e1|e2|e3|g1|h1|i1|j1|j2|j3|k1a|k1|m1)(?:_|\.)?([a-zA-Z]+)$/i
              );
              if (barMatch) {
                const mark = barMatch[1].toLowerCase() as keyof typeof nextBars;
                const rawProp = barMatch[2];
                const propKey = rawProp.charAt(0).toLowerCase() + rawProp.slice(1);
                const targetBar = nextBars[mark] as unknown as Record<string, unknown>;
                if (targetBar && propKey in targetBar && typeof targetBar[propKey] === 'number') {
                  nextBars[mark] = {
                    ...nextBars[mark],
                    [propKey]: val,
                  } as any;
                }
              }
            }
          }
        }

        if (textPatch) {
          for (const [key, val] of Object.entries(textPatch)) {
            if (
              key in nextNotes &&
              typeof (nextNotes as Record<string, unknown>)[key] === 'string'
            ) {
              (nextNotes as Record<string, unknown>)[key] = val;
            } else if (
              key in nextTitle &&
              typeof (nextTitle as Record<string, unknown>)[key] === 'string'
            ) {
              (nextTitle as Record<string, unknown>)[key] = val;
            }
          }
        }

        return {
          ...syncedBase,
          geometry: nextGeom,
          bars: nextBars,
          notes: nextNotes,
          titleBlock: nextTitle,
        };
      });

      if (!stayInPlace) {
        setActiveTemplateId('psc-l-girder');
        setActiveView('sheet');
        setVariablesOpen(true);
      }
      return;
    }

    const targetTpl = allDeclarativeTemplates.find((t) => t.id === resolvedTarget);
    if (targetTpl) {
      if (patch) {
        const baseVals = {
          ...getDefaultVariableValues(targetTpl),
          ...(declarativeVarMap[targetTpl.id] ?? {}),
        };
        for (const v of targetTpl.variables) {
          if (v.key in patch && Number.isFinite(patch[v.key])) {
            baseVals[v.key] = Math.min(v.max, Math.max(v.min, patch[v.key]));
          }
        }
        handleUpdateDeclarativeValues(targetTpl.id, baseVals);
      }
      if (textPatch && Object.keys(textPatch).length > 0) {
        const updatedTpl: DeclarativeBridgeTemplate = {
          ...targetTpl,
          sheetMeta: {
            ...targetTpl.sheetMeta,
            drawingNo: textPatch.drawingNo ?? targetTpl.sheetMeta.drawingNo,
            projectTitle: textPatch.projectTitle ?? targetTpl.sheetMeta.projectTitle,
            concreteGrade: textPatch.concreteGrade ?? targetTpl.sheetMeta.concreteGrade,
            steelGrade: textPatch.steelGrade ?? targetTpl.sheetMeta.steelGrade,
          },
        };
        setCustomTemplates((prev) =>
          prev.map((item) => (item.id === updatedTpl.id ? updatedTpl : item))
        );
      }
      if (!stayInPlace) {
        setActiveTemplateId(targetTpl.id);
        setActiveView('sheet');
        setVariablesOpen(true);
      }
    }
  };

  const handleLoadGeneratedTemplate = (tpl: DeclarativeBridgeTemplate) => {
    setCustomTemplates((prev) => [tpl, ...prev.filter((item) => item.id !== tpl.id)]);
    handleUpdateDeclarativeValues(tpl.id, getDefaultVariableValues(tpl));
    setActiveTemplateId(tpl.id);
    setActiveView('sheet');
    setVariablesOpen(true);
  };

  const handleExportSvg = () => {
    const svgNode = svgRef.current;
    if (!svgNode) {
      setActiveView('sheet');
      return;
    }
    const useFixedIsoA1 = Boolean(activeDeclarativeTemplate || isCompositeSuite || activeSheetId !== 'lg-reinf');
    const sheetW = useFixedIsoA1 ? SUITE_SHEET_W : computeDynamicSheetLayout(params).sheetWidth;
    const sheetH = useFixedIsoA1 ? SUITE_SHEET_H : computeDynamicSheetLayout(params).sheetHeight;
    const clone = svgNode.cloneNode(true) as SVGSVGElement;
    const marquee = clone.querySelector('[data-crop-marquee="true"]');
    if (marquee) marquee.remove();
    clone.setAttribute('viewBox', `0 0 ${sheetW} ${sheetH}`);
    clone.setAttribute('width', `${sheetW}`);
    clone.setAttribute('height', `${sheetH}`);
    const serializer = new XMLSerializer();
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(clone);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isCompositeSuite
      ? `SH-${activeCompositeSheetMeta.sheetNumber}-${activeCompositeSheetId}-${compositeSuite.spanLength}mm.svg`
      : activeDeclarativeTemplate
        ? `${activeDeclarativeTemplate.id}-2D-Sheet.svg`
        : activeSheetId !== 'lg-reinf'
          ? `SH-${activeSheetMeta.sheetNumber}-${activeSheetId}-${bridgeSuite.common.expJointSpan}mm.svg`
          : `RF-DETAILS-L-GIRDER-${metrics.fullGirderLength}mm.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAutoLisp = () => {
    const lispContent = isCompositeSuite
      ? generateCompositeSheetAutoLisp(activeCompositeSheetId, compositeSuite)
      : activeDeclarativeTemplate
        ? generateDeclarativeBridgeAutoLisp(activeDeclarativeTemplate, activeDeclarativeValues)
        : activeSheetId !== 'lg-reinf'
          ? generateBridgeSheetAutoLisp(bridgeSuite, activeSheetId, params.titleBlock)
          : generateGirderAutoLisp(params);
    const blob = new Blob([lispContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isCompositeSuite
      ? `${activeCompositeSheetMeta.lispCommand}-${compositeSuite.spanLength}mm.lsp`
      : activeDeclarativeTemplate
        ? `${activeDeclarativeTemplate.id}.lsp`
        : activeSheetId !== 'lg-reinf'
          ? `${activeSheetId}-${bridgeSuite.common.expJointSpan}mm.lsp`
          : `L-Girder-Reinf-${metrics.fullGirderLength}mm.lsp`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintSheet = () => {
    setActiveView('sheet');
    setTimeout(() => {
      window.print();
    }, 120);
  };

  // --- Design Line Smart Bridge v2 Handover State & Live Compliance ---
  const handoverFileInputRef = useRef<HTMLInputElement | null>(null);
  const [importedHandover, setImportedHandover] = useState<ParsedHandoverSummary | null>(null);
  const [activeSpanGroupIdx, setActiveSpanGroupIdx] = useState<number>(0);
  const [handoverDemands, setHandoverDemands] = useState<SteelAreaDemandMap>({});
  const [handoverToast, setHandoverToast] = useState<string | null>(null);

  const applyHandoverSpanGroup = useCallback(
    (summary: ParsedHandoverSummary, groupIdx: number) => {
      const grp = summary.spanGroups[groupIdx] ?? summary.spanGroups[0];
      const spanIdx = grp?.primarySpanIndex ?? 0;
      const targetId = grp?.recommendedTemplateId;

      if (targetId === 'composite-steel-bridge') {
        const mapped = mapHandoverToCompositeSuite(summary.payload, spanIdx);
        setActiveTemplateId('composite-steel-bridge');
        setCompositeSuite(mapped.compositeVars);
        setHandoverDemands(mapped.demands);
        setActiveView('sheet');
        return;
      }

      if (targetId && targetId !== 'psc-l-girder') {
        const matchedTpl = [...BUILTIN_DECLARATIVE_TEMPLATES, ...customTemplates].find(
          (t) => t.id === targetId
        );
        if (matchedTpl) {
          const mapped = mapHandoverToDeclarativeVars(summary.payload, matchedTpl, spanIdx);
          setActiveTemplateId(matchedTpl.id);
          setDeclarativeVarMap((prev) => ({
            ...prev,
            [matchedTpl.id]: mapped.values,
          }));
          setHandoverDemands(mapped.demands);
          setActiveView('sheet');
          return;
        }
      }

      // Default / PSCI -> map into unified 10-sheet PSC I-Girder suite
      const mapped = mapHandoverToBridgeSuite(summary.payload, spanIdx);
      setActiveTemplateId('psc-l-girder');
      if (mapped.suitePatch.common) {
        setBridgeSuite((prev) => ({
          ...prev,
          common: { ...prev.common, ...mapped.suitePatch.common },
          ...(mapped.suitePatch.bearingForce
            ? { bearingForce: mapped.suitePatch.bearingForce }
            : {}),
        }));
      }
      if (mapped.girderPatch) {
        setParams((prev) => ({ ...prev, ...mapped.girderPatch }));
      }
      setHandoverDemands(mapped.demands);
      setActiveView('sheet');
    },
    [customTemplates]
  );

  const handleImportHandoverJson = useCallback(
    (rawJson: unknown, persistToServer = true) => {
      try {
        const summary = parseAndValidateHandover(rawJson);
        setImportedHandover(summary);
        setActiveSpanGroupIdx(0);
        applyHandoverSpanGroup(summary, 0);
        setHandoverToast(
          `Imported ${summary.projectName} (${summary.bridgeType} · ${summary.spanGroups.length} span group${summary.spanGroups.length > 1 ? 's' : ''})`
        );
        if (persistToServer) {
          fetch('/api/handover/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handover: summary.payload }),
          }).catch(() => {});
        }
      } catch (err) {
        setHandoverToast(
          `Handover import error: ${err instanceof Error ? err.message : 'Invalid JSON'}`
        );
      }
    },
    [applyHandoverSpanGroup]
  );

  const handleSelectSpanGroup = useCallback(
    (idx: number) => {
      if (!importedHandover) return;
      setActiveSpanGroupIdx(idx);
      applyHandoverSpanGroup(importedHandover, idx);
    },
    [importedHandover, applyHandoverSpanGroup]
  );

  const handleHandoverFileChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        handleImportHandoverJson(parsed, true);
      } catch {
        setHandoverToast('Selected file is not valid JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('handover') === 'latest') {
      fetch('/api/handover/latest')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && data.handover) {
            handleImportHandoverJson(data.handover, false);
          }
        })
        .catch(() => {});
    }
  }, [handleImportHandoverJson]);

  const liveComplianceResults = useMemo(() => {
    if (!importedHandover || Object.keys(handoverDemands).length === 0) return [];
    const activeVars: Record<string, number> = isCompositeSuite
      ? Object.fromEntries(
          Object.entries(compositeSuite).filter(([, v]) => typeof v === 'number')
        ) as Record<string, number>
      : activeDeclarativeTemplate
        ? activeDeclarativeValues
        : {
            deckMainDia: bridgeSuite.deckSlab.bars[0]?.dia ?? 12,
            deckMainSpacing: bridgeSuite.deckSlab.bars[0]?.spacingMm ?? 150,
            stirrupDia: params.bars.d1.dia,
            stirrupSpacing: params.bars.d1.spacing ?? 150,
          };
    return evaluateTemplateCompliance(activeVars, handoverDemands);
  }, [importedHandover, handoverDemands, isCompositeSuite, compositeSuite, activeDeclarativeTemplate, activeDeclarativeValues, bridgeSuite, params]);

  const aiWorkspaceContext = useMemo(() => {
    const suiteVarSnapshot: Record<string, number> = {
      ...params.geometry,
      lapMultiplier: params.notes.lapMultiplier,
      anchorageMultiplier: params.notes.anchorageMultiplier,
    };
    // Add all shared common bridge variables (one common name per shared dimension across all 10 sheets)
    for (const [k, v] of Object.entries(bridgeSuite.common)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        suiteVarSnapshot[k] = v;
      }
    }
    for (const [mark, cfg] of Object.entries(params.bars)) {
      for (const [prop, val] of Object.entries(cfg as Record<string, unknown>)) {
        if (typeof val === 'number' && Number.isFinite(val)) {
          const cap = prop.charAt(0).toUpperCase() + prop.slice(1);
          suiteVarSnapshot[`${mark}${cap}`] = val;
        }
      }
    }
    // Include active sheet reinforcement bar variables so AI can patch them directly
    const activeBarsList =
      activeSheetId === 'ecg-reinf'
        ? bridgeSuite.endCrossGirder.bars
        : activeSheetId === 'icg-reinf'
          ? bridgeSuite.intCrossGirder.bars
          : activeSheetId === 'deck-reinf'
            ? bridgeSuite.deckSlab.bars
            : activeSheetId === 'end-block-sh2'
              ? bridgeSuite.endBlock.bars
              : [];
    for (const b of activeBarsList) {
      suiteVarSnapshot[`${b.mark}Dia`] = b.dia;
      if (b.spacingMm !== undefined) suiteVarSnapshot[`${b.mark}Spacing`] = b.spacingMm;
      if (b.nos !== undefined) suiteVarSnapshot[`${b.mark}Nos`] = b.nos;
      suiteVarSnapshot[`${b.mark}CutLen`] = b.cutLengthMm;
    }

    const compositeNumSnapshot: Record<string, number> = {};
    for (const [k, v] of Object.entries(compositeSuite)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        compositeNumSnapshot[k] = v;
      }
    }

    const availableTemplatesSummary = [
      {
        id: 'composite-steel-bridge',
        name: `Composite Steel Plate Girder Bridge (15-Sheet Set · Active: Sh-${activeCompositeSheetMeta.sheetNumber} ${activeCompositeSheetMeta.shortLabel})`,
        bridgeType: 'Composite Steel Plate Girder Bridge (15 Sheets)',
        variableKeys: Object.keys(compositeNumSnapshot),
      },
      {
        id: 'psc-l-girder',
        name: `45.0m PSC I-Girder Bridge (10-Sheet Set · Active: Sh-${activeSheetMeta.sheetNumber} ${activeSheetMeta.shortLabel})`,
        bridgeType: 'Precast PSC I-Girder Bridge (10 Sheets)',
        variableKeys: Object.keys(suiteVarSnapshot),
      },
      ...allDeclarativeTemplates.map((t) => ({
        id: t.id,
        name: t.name,
        bridgeType: t.bridgeType,
        variableKeys: t.variables.map((v) => v.key),
      })),
    ];

    const activeVariablesSnapshot: Record<string, number> = isCompositeSuite
      ? compositeNumSnapshot
      : activeDeclarativeTemplate
        ? activeDeclarativeValues
        : suiteVarSnapshot;

    const activeTextSnapshot: Record<string, string> = isCompositeSuite
      ? {
          activeSheet: `Sh-${activeCompositeSheetMeta.sheetNumber} ${activeCompositeSheetMeta.title}`,
          concreteGradeDeck: compositeSuite.concreteGradeDeck,
          concreteGradeSub: compositeSuite.concreteGradeSub,
          steelGradeRebar: compositeSuite.steelGradeRebar,
          steelGradeGirder: compositeSuite.steelGradeGirder,
          seismicZone: compositeSuite.seismicZone,
          projectName: compositeSuite.projectName,
        }
      : activeDeclarativeTemplate
        ? {
            drawingNo: activeDeclarativeTemplate.sheetMeta.drawingNo,
            projectTitle: activeDeclarativeTemplate.sheetMeta.projectTitle,
            concreteGrade: activeDeclarativeTemplate.sheetMeta.concreteGrade,
            steelGrade: activeDeclarativeTemplate.sheetMeta.steelGrade,
          }
        : {
            activeSheet: `Sh-${activeSheetMeta.sheetNumber} ${activeSheetMeta.title}`,
            concreteGradePrecast: bridgeSuite.common.concreteGradePrecast,
            concreteGradeCastInSitu: bridgeSuite.common.concreteGradeCastInSitu,
            steelGrade: bridgeSuite.common.steelGrade,
            cableType: bridgeSuite.common.cableType,
            seismicZone: bridgeSuite.common.seismicZone,
            drawingNo: params.titleBlock.drawingNo,
          };

    return {
      activeTemplateId,
      activeTemplateName: isCompositeSuite
        ? `Composite Steel Plate Girder Bridge · Sh-${activeCompositeSheetMeta.sheetNumber} ${activeCompositeSheetMeta.shortLabel}`
        : activeDeclarativeTemplate
          ? activeDeclarativeTemplate.name
          : `45.0m PSC I-Girder Bridge · Sh-${activeSheetMeta.sheetNumber} ${activeSheetMeta.shortLabel}`,
      availableTemplatesSummary,
      activeVariablesSnapshot,
      activeTextSnapshot,
      activeTemplateSpec: activeDeclarativeTemplate ?? undefined,
      handoverContext: importedHandover
        ? {
            projectName: importedHandover.projectName,
            bridgeType: importedHandover.bridgeType,
            isMixedBridge: importedHandover.isMixedBridge,
            engineMode: importedHandover.engineMode,
            componentSteelZoneGuides:
              importedHandover.payload.steel_requirement_report.component_steel_zone_guides,
            geometry3d: importedHandover.payload.geometry_3d,
          }
        : undefined,
    };
  }, [
    activeTemplateId,
    isCompositeSuite,
    compositeSuite,
    activeCompositeSheetMeta,
    activeSheetId,
    activeSheetMeta,
    activeDeclarativeTemplate,
    activeDeclarativeValues,
    allDeclarativeTemplates,
    bridgeSuite,
    params,
    importedHandover,
  ]);

  const palette = cadTheme === 'blueprint' ? BLUEPRINT_CAD_PALETTE : PAPER_CAD_PALETTE;

  const activeDeclarativeBundle = activeDeclarativeTemplate
    ? {
        template: activeDeclarativeTemplate,
        values: activeDeclarativeValues,
        selectedMark: selectedDeclarativeMark,
        onSelectMarkAndViewSheet: (mark: string) => {
          setSelectedDeclarativeMark(mark);
          setActiveView('sheet');
        },
        onImportValues: (vals: BridgeVariableValues) =>
          handleUpdateDeclarativeValues(activeDeclarativeTemplate.id, vals),
      }
    : undefined;

  const activeSuiteBundle = !activeDeclarativeTemplate
    ? {
        sheetId: activeSheetId,
        suite: bridgeSuite,
        selectedMark: selectedSuiteMark,
        onSelectMarkAndViewSheet: (mark: string, targetSheetId: BridgeSheetId) => {
          setActiveSheetId(targetSheetId);
          setSelectedSuiteMark(mark);
          setActiveView('sheet');
        },
        onImportSuite: handleImportSuite,
      }
    : undefined;

  const showSheetSwitcher =
    !activeDeclarativeTemplate &&
    (activeView === 'sheet' ||
      activeView === 'compare' ||
      activeView === 'bbs' ||
      activeView === 'export');

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900 lg:overflow-hidden">
      {/* Top Bar Contract: Strict 1-row, 3-zone header separated by gap-8 */}
      <header className="no-print flex items-center justify-between gap-8 px-5 py-2.5 bg-white border-b border-slate-200 shrink-0">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#sheet"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('sheet');
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          BridgeCAD Studio
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Workspace views"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {(
            [
              { id: 'sheet', label: 'Drawing Sheet' },
              { id: 'templates', label: 'Templates' },
              { id: 'expert', label: 'AI Expert' },
              { id: 'bbs', label: 'Bar Schedule' },
              { id: 'export', label: 'Export' },
            ] as const
          ).map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => {
                if (activeView === 'sheet' && nav.id === 'expert') {
                  rasterizeActiveSvgToPng().catch(() => {});
                }
                setActiveView(nav.id);
              }}
              className={`py-0.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeView === nav.id || (nav.id === 'sheet' && activeView === 'compare')
                  ? 'text-slate-900 border-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: FEA Handover Import & Primary AutoLISP Export */}
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={handoverFileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleHandoverFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => handoverFileInputRef.current?.click()}
            className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Import FEA JSON
          </button>
          <button
            type="button"
            onClick={handleDownloadAutoLisp}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Download .LSP
          </button>
        </div>
      </header>

      {handoverToast && (
        <div className="no-print px-5 py-1 bg-blue-50 border-b border-blue-200 text-blue-900 text-xs flex items-center justify-between shrink-0">
          <span>{handoverToast}</span>
          <button
            type="button"
            onClick={() => setHandoverToast(null)}
            className="text-blue-600 hover:text-blue-900 font-semibold ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <SteelComplianceStrip
        handover={importedHandover}
        activeSpanGroupIdx={activeSpanGroupIdx}
        onSelectSpanGroup={handleSelectSpanGroup}
        complianceResults={liveComplianceResults}
        refPdfPath={isCompositeSuite ? activeCompositeSheetMeta.refPdfPath : activeDeclarativeTemplate?.refPdfPath}
        onClearHandover={() => {
          setImportedHandover(null);
          setHandoverDemands({});
        }}
      />

      {/* Mobile Navigation & Variable Drawer Toggle */}
      <div className="no-print lg:hidden px-3 pt-2 space-y-2 shrink-0">
        <div
          className="md:hidden grid grid-cols-5 gap-1 p-1 bg-slate-200/70 rounded-md"
          role="navigation"
          aria-label="Mobile workspace views"
        >
          {(
            [
              { id: 'sheet', label: 'Sheet' },
              { id: 'templates', label: 'Templates' },
              { id: 'expert', label: 'AI Expert' },
              { id: 'bbs', label: 'Schedule' },
              { id: 'export', label: 'AutoLISP' },
            ] as const
          ).map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveView(nav.id)}
              className={`py-1.5 px-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap truncate ${
                activeView === nav.id
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </div>
        {activeView === 'sheet' && (
          <button
            type="button"
            aria-expanded={variablesOpen}
            onClick={() => setVariablesOpen((o) => !o)}
            className="w-full py-1.5 px-3 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md"
          >
            {variablesOpen ? 'Hide Input Variables' : 'Edit Bridge & Bar Input Variables'}
          </button>
        )}
      </div>

      {/* Main Full-Width Wide Engineering Workspace */}
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2.5 p-2 w-full">
        {/* Collapsible Left Sidebar: Parametric Variable Editor */}
        {variablesOpen && (activeView === 'sheet' || activeView === 'compare') && (
          <div className="shrink-0 flex flex-col min-h-0">
            {isCompositeSuite ? (
              <CompositeBridgeControlPanel
                vars={compositeSuite}
                onChange={setCompositeSuite}
              />
            ) : activeDeclarativeTemplate ? (
              <DeclarativeVariablePanel
                template={activeDeclarativeTemplate}
                values={activeDeclarativeValues}
                onChange={(nextVals) =>
                  handleUpdateDeclarativeValues(activeDeclarativeTemplate.id, nextVals)
                }
                selectedBarMark={selectedDeclarativeMark}
                onSelectBarMark={setSelectedDeclarativeMark}
              />
            ) : activeSheetId === 'lg-reinf' ? (
              <ParametricControlPanel
                params={params}
                onChange={handleChangeGirderParams}
                activeTab={controlTab}
                onTabChange={setControlTab}
                selectedBar={selectedBar}
                onSelectBar={handleSelectBar}
                validationIssues={validationIssues}
              />
            ) : (
              <BridgeSuiteControlPanel
                sheetId={activeSheetId}
                suite={bridgeSuite}
                titleBlock={params.titleBlock}
                onChangeCommon={handleChangeBridgeCommon}
                onChangeSuite={setBridgeSuite}
                onChangeTitleBlock={(nextTb) =>
                  setParams((prev) => ({ ...prev, titleBlock: nextTb }))
                }
                onResetAll={handleResetAllBridgeParams}
                selectedMark={selectedSuiteMark}
                onSelectMark={setSelectedSuiteMark}
              />
            )}
          </div>
        )}

        {/* Wide Center Stage */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1.5">
          {/* Compact Template Selector & Active Bar Readout */}
          <div className="no-print px-3 py-1.5 bg-white border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <label
                htmlFor="active-bridge-template-select"
                className="font-semibold text-slate-700"
              >
                Template:
              </label>
              <select
                id="active-bridge-template-select"
                value={activeTemplateId}
                onChange={(e) => {
                  setActiveTemplateId(e.target.value);
                  if (activeView === 'compare' && e.target.value !== 'psc-l-girder') {
                    setActiveView('sheet');
                  }
                }}
                className="px-2 py-1 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="composite-steel-bridge">
                  Composite Steel Plate Girder Bridge (15-Sheet Complete Set)
                </option>
                <option value="psc-l-girder">
                  45.0m PSC I-Girder Bridge (10-Sheet Complete Set)
                </option>
                {BUILTIN_DECLARATIVE_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
                {customTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              {activeBarDetails && (
                <div className="flex flex-wrap items-center gap-1.5 text-slate-800 pl-2 border-l border-slate-200">
                  <span className="font-mono font-bold text-red-700">
                    ({activeBarDetails.barMark})
                  </span>
                  <span className="font-medium">{activeBarDetails.description}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {activeBarDetails.spacingOrCountLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {activeBarDetails.totalPcs} × {activeBarDetails.cuttingLengthMm} mm ={' '}
                    {activeBarDetails.totalWeightKg.toFixed(1)} kg
                  </span>
                </div>
              )}
            </div>

            {!activeDeclarativeTemplate && !isCompositeSuite && (
              <button
                type="button"
                onClick={() => setActiveView((v) => (v === 'compare' ? 'sheet' : 'compare'))}
                className="text-slate-700 font-medium underline hover:text-slate-900 whitespace-nowrap"
              >
                {activeView === 'compare' ? 'Full Sheet' : 'Reference PDF'}
              </button>
            )}
          </div>

          {/* Unified Sheet Switcher Strip (15 Composite Sheets or 10 PSC Sheets) */}
          {showSheetSwitcher && (
            <div
              role="tablist"
              aria-label="Bridge drawing sheets"
              className="no-print flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-md overflow-x-auto shrink-0"
            >
              {isCompositeSuite
                ? COMPOSITE_SHEETS_CATALOG.map((sh) => {
                    const isActive = sh.id === activeCompositeSheetId;
                    return (
                      <button
                        key={sh.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveCompositeSheetId(sh.id)}
                        className={`px-2.5 py-1 text-[11.5px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span className="font-mono mr-1 opacity-75">{sh.sheetNumber}</span>
                        {sh.shortLabel}
                      </button>
                    );
                  })
                : BRIDGE_SHEETS_CATALOG.map((sh) => {
                const isActive = sh.id === activeSheetId;
                return (
                  <button
                    key={sh.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveSheetId(sh.id);
                      setSelectedSuiteMark(null);
                      setHoveredSuiteMark(null);
                    }}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="font-mono mr-1 opacity-75">{sh.sheetNumber}</span>
                    {sh.shortLabel}
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Workspace Body */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2 overflow-hidden">
            {activeView === 'sheet' &&
              (isCompositeSuite ? (
                <CompositeBridgeCadSheet
                  svgRef={svgRef}
                  sheetId={activeCompositeSheetId}
                  vars={compositeSuite}
                  cadTheme={cadTheme}
                  onToggleCadTheme={() =>
                    setCadTheme((t) => (t === 'paper' ? 'blueprint' : 'paper'))
                  }
                  showDimensions={showDimensions}
                  onToggleDimensions={() => setShowDimensions((d) => !d)}
                  variablesOpen={variablesOpen}
                  onToggleVariables={() => setVariablesOpen((o) => !o)}
                />
              ) : activeDeclarativeTemplate ? (
                <DeclarativeBridgeCadSheet
                  svgRef={svgRef}
                  template={activeDeclarativeTemplate}
                  values={activeDeclarativeValues}
                  cadTheme={cadTheme}
                  onToggleCadTheme={() =>
                    setCadTheme((t) => (t === 'paper' ? 'blueprint' : 'paper'))
                  }
                  selectedBarMark={selectedDeclarativeMark}
                  hoveredBarMark={hoveredDeclarativeMark}
                  onSelectBarMark={setSelectedDeclarativeMark}
                  onHoverBarMark={setHoveredDeclarativeMark}
                  showDimensions={showDimensions}
                  onToggleDimensions={() => setShowDimensions((d) => !d)}
                  variablesOpen={variablesOpen}
                  onToggleVariables={() => setVariablesOpen((o) => !o)}
                />
              ) : activeSheetId === 'lg-reinf' ? (
                <GirderCadSheet
                  svgRef={svgRef}
                  params={params}
                  cadTheme={cadTheme}
                  onToggleCadTheme={() =>
                    setCadTheme((t) => (t === 'paper' ? 'blueprint' : 'paper'))
                  }
                  selectedBar={selectedBar}
                  hoveredBar={hoveredBar}
                  onSelectBar={handleSelectBar}
                  onHoverBar={setHoveredBar}
                  showDimensions={showDimensions}
                  onToggleDimensions={() => setShowDimensions((d) => !d)}
                  variablesOpen={variablesOpen}
                  onToggleVariables={() => setVariablesOpen((o) => !o)}
                  activeCrop={activeCrop}
                  onCropSelected={handleCropSelected}
                  onClearCrop={handleClearCrop}
                  comparePanelOpen={comparePanelOpen}
                  onToggleComparePanel={() => setComparePanelOpen((o) => !o)}
                  savedNotesCount={savedCropNotes.length}
                />
              ) : (
                <BridgeSuiteCadSheet
                  svgRef={svgRef}
                  sheetId={activeSheetId}
                  suite={bridgeSuite}
                  titleBlock={params.titleBlock}
                  cadTheme={cadTheme}
                  onToggleCadTheme={() =>
                    setCadTheme((t) => (t === 'paper' ? 'blueprint' : 'paper'))
                  }
                  showDimensions={showDimensions}
                  onToggleDimensions={() => setShowDimensions((d) => !d)}
                  variablesOpen={variablesOpen}
                  onToggleVariables={() => setVariablesOpen((o) => !o)}
                  selectedMark={selectedSuiteMark}
                  hoveredMark={hoveredSuiteMark}
                  onSelectMark={setSelectedSuiteMark}
                  onHoverMark={setHoveredSuiteMark}
                />
              ))}

            {activeView === 'templates' && (
              <TemplatesLibraryView
                activeTemplateId={activeTemplateId}
                activeSheetId={activeSheetId}
                activeCompositeSheetId={activeCompositeSheetId}
                builtinDeclarativeTemplates={BUILTIN_DECLARATIVE_TEMPLATES}
                customTemplates={customTemplates}
                onSelectTemplate={(id, sheetId) => {
                  setActiveTemplateId(id);
                  if (sheetId) setActiveSheetId(sheetId);
                  setActiveView('sheet');
                }}
                onSelectCompositeSheet={(sheetId) => {
                  setActiveTemplateId('composite-steel-bridge');
                  setActiveCompositeSheetId(sheetId);
                  setActiveView('sheet');
                }}
                onDeleteCustomTemplate={handleDeleteCustomTemplate}
                onOpenAiTemplateGenerator={(brief) => {
                  if (brief) setAiDraftBrief(brief);
                  setActiveView('expert');
                }}
              />
            )}

            {activeView === 'expert' && (
              <BridgeExpertStudioView
                workspaceContext={aiWorkspaceContext}
                initialDraftBrief={aiDraftBrief}
                onClearInitialDraftBrief={() => setAiDraftBrief('')}
                onCaptureCurrentSheetPng={rasterizeActiveSvgToPng}
                onApplyVariablePatch={(targetId, patch, textPatch) =>
                  handleApplyAiVariablePatch(targetId, patch, textPatch, false)
                }
                onLoadGeneratedTemplate={handleLoadGeneratedTemplate}
                onCustomTemplatesSynced={setCustomTemplates}
              />
            )}

            {activeView === 'bbs' && (
              <div className="flex-1 min-h-0 overflow-y-auto">
                <BbsTakeoffView
                  params={params}
                  selectedBar={selectedBar}
                  onSelectBarAndViewSheet={(bar) => {
                    setActiveSheetId('lg-reinf');
                    handleSelectBar(bar);
                    setActiveView('sheet');
                  }}
                  activeDeclarative={activeDeclarativeBundle}
                  activeSuiteSheet={activeSuiteBundle}
                />
              </div>
            )}

            {activeView === 'compare' && !activeDeclarativeTemplate && (
              <ReferenceCompareView
                svgRef={svgRef}
                params={params}
                activeSheetId={activeSheetId}
                bridgeSuite={bridgeSuite}
                cadTheme={cadTheme}
                onToggleCadTheme={() =>
                  setCadTheme((t) => (t === 'paper' ? 'blueprint' : 'paper'))
                }
                selectedBar={selectedBar}
                hoveredBar={hoveredBar}
                onSelectBar={handleSelectBar}
                onHoverBar={setHoveredBar}
                selectedSuiteMark={selectedSuiteMark}
                hoveredSuiteMark={hoveredSuiteMark}
                onSelectSuiteMark={setSelectedSuiteMark}
                onHoverSuiteMark={setHoveredSuiteMark}
                showDimensions={showDimensions}
                onToggleDimensions={() => setShowDimensions((d) => !d)}
                activeCrop={activeCrop}
                onCropSelected={handleCropSelected}
                onClearCrop={handleClearCrop}
              />
            )}

            {activeView === 'export' && (
              <div className="flex-1 min-h-0 overflow-y-auto">
                <ExportCadView
                  params={params}
                  onImportParams={(loaded) => {
                    handleChangeGirderParams(loaded);
                    setActiveTemplateId('psc-l-girder');
                    setActiveView('sheet');
                  }}
                  onExportSvg={handleExportSvg}
                  onDownloadAutoLisp={handleDownloadAutoLisp}
                  onReturnToSheetAndPrint={handlePrintSheet}
                  activeDeclarative={activeDeclarativeBundle}
                  activeSuiteSheet={activeSuiteBundle}
                />
              </div>
            )}

            {/* Side-by-Side Preview Crop vs Provided PDF Crop & Message Box (Sh-04 L-Girder Reinf) */}
            {!activeDeclarativeTemplate &&
              !isCompositeSuite &&
              activeSheetId === 'lg-reinf' &&
              comparePanelOpen &&
              (activeView === 'sheet' || activeView === 'compare') && (
                <CropComparePanel
                  mainSvgRef={svgRef}
                  comparison={mappedComparison}
                  detectedBars={effectiveDetectedBars}
                  params={params}
                  palette={palette}
                  selectedBar={selectedBar}
                  hoveredBar={hoveredBar}
                  onSelectBar={handleSelectBar}
                  onHoverBar={setHoveredBar}
                  showDimensions={showDimensions}
                  message={cropMessage}
                  onMessageChange={setCropMessage}
                  savedNotes={savedCropNotes}
                  onSubmissionsUpdated={setSavedCropNotes}
                  onDeleteNote={handleDeleteCropNote}
                  onClearAllNotes={handleClearAllCropNotes}
                  onRestoreNote={handleRestoreCropNote}
                  pdfAlign={pdfAlign}
                  onPdfAlignChange={setPdfAlign}
                  expandedWide={compareExpandedWide}
                  onToggleExpandedWide={() => setCompareExpandedWide((w) => !w)}
                  onClose={() => setComparePanelOpen(false)}
                  workspaceContext={aiWorkspaceContext}
                  onApplyAiCorrection={(targetId, varPatch, textPatch) =>
                    handleApplyAiVariablePatch(targetId, varPatch, textPatch, true)
                  }
                  onRestoreParamsSnapshot={handleChangeGirderParams}
                />
              )}
          </div>
        </div>
      </main>
    </div>
  );
}
