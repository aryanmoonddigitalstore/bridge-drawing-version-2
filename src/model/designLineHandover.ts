/**
 * Design Line Smart Bridge (v2) -> CAD Drawing Studio Handover Contract & Mapper
 *
 * Implements Sections 3, 4, and 5 of DESIGN_LINE_TO_CAD_HANDOVER_SPEC.md:
 *   - Typed schema for `design-line-smart-bridge-v7.0-external-drawing-handover`
 *   - 1:1 Bridge Type Key Registry (`PSCI`, `TBEAM`, `BOXB`, `SPLATE`, `SBOX`, etc.)
 *   - Mixed-span & heterogeneous bridge span-group detector
 *   - Exact m -> mm mapper into `CommonBridgeVariables` + Sheet 10 `BearingForceParams`
 *   - Exact m -> mm mapper into `DeclarativeBridgeTemplate` (`steel-plate-composite`,
 *     `rcc-tbeam-deck`, `rcc-box-culvert`, or any AI-synthesized template)
 *   - Automatic rebar sizing from FEA `section_steel_requirements[]` + live compliance demands
 */

import {
  BearingForceParams,
  BridgeProjectSuite,
  CommonBridgeVariables,
  DEFAULT_BRIDGE_SUITE,
  syncCommonToGirderParams,
} from './bridgeSuiteParams';
import {
  BridgeVariableValues,
  DeclarativeBridgeTemplate,
  getDefaultVariableValues,
} from './bridgeTemplates';
import { DEFAULT_GIRDER_PARAMS, GirderDrawingParams } from './girderParams';
import {
  CompositeCommonVariables,
  DEFAULT_COMPOSITE_SUITE,
} from './compositeBridgeSuite';
import {
  pickMainBarsForArea,
  pickSlabSpacingForArea,
  pickStirrupSpacingForArea,
  SteelAreaDemandMap,
} from './rebarAutoSizer';

// ============================================================================
// 1. Handover JSON Contract Types (Section 3)
// ============================================================================

export interface HandoverBridgeSummary {
  bridge_type: string;
  is_mixed_bridge?: boolean;
  is_heterogeneous_bridge?: boolean;
  is_continuous?: boolean;
  num_spans: number;
  span_lengths_m: number[];
  span_types: string[];
  total_length_m?: number;
  overall_width_m: number;
  carriageway_m: number;
  skew_deg?: number;
  concrete_grades?: string;
  rebar_grade?: string;
  structural_steel_grade?: string;
  seismic_zone?: string;
  soil_sbc_kpa?: number;
}

export interface VerticalLevelRow {
  support: string;
  chainage_m?: number;
  frl_m?: number;
  soffit_rl_m?: number;
  bearing_seat_rl_m?: number;
  gl_m?: number;
  hfl_rl_m?: number;
  scour_rl_m?: number;
  fnd_top_rl_m?: number;
  founding_toe_rl_m?: number;
  freeboard_m?: number;
}

export interface BearingReactionRow {
  support: string;
  span_side?: string;
  bridge_type?: string;
  num_bearings?: number;
  Fz_DL_kN: number;
  Fz_SIDL_kN: number;
  Fz_LL_kN: number;
  Fz_ULS_max_kN: number;
  Fz_ULS_min_kN: number;
  Fx_long_kN: number;
  Fy_trans_kN: number;
  total_line_ULS_kN?: number;
  uplift_check?: string;
}

export interface TransitionPierAuditRow {
  pier_name: string;
  is_transition?: boolean;
  is_continuous?: boolean;
  left_type?: string;
  right_type?: string;
  e_pier_m?: number;
  step_drop_mm?: number;
  is_stepped_cap?: boolean;
  R_left_uls_kN?: number;
  R_right_uls_kN?: number;
  M_unbal_uls_kNm?: number;
  brg_left?: string;
  brg_right?: string;
  joint_thermal_total_mm?: number;
  thermal_exp_left_mm?: number;
  thermal_exp_right_mm?: number;
}

export interface SteelZoneGuideItem {
  zone: string;
  location: string;
  area_required: string | number;
  area_min?: string | number;
  plain_english?: string;
  irc_clause?: string;
}

export interface ComponentSteelZoneGuide {
  component_id: string;
  title?: string;
  span_index?: number;
  bridge_type?: string;
  zones: SteelZoneGuideItem[];
}

export interface SectionSteelRequirementRow {
  span_index?: number;
  component: string;
  station: string;
  x_m?: number;
  material_type?: 'RCC' | 'PSC' | 'Structural Steel' | string;
  Mu_kNm?: number;
  Vu_kN?: number;
  Tu_kNm?: number;
  Pu_kN?: number;
  Ast_req: number;
  Asc_req?: number;
  Ast_min?: number;
  Ast_unit?: string;
  Asv_s_req_mm2_m?: number;
  pt_strands?: string | null;
  dc?: number;
  status?: string;
}

export interface SteelRequirementReport {
  engine_mode?: 'standalone_irc_fea' | 'live_midas_civil_nx' | string;
  project_name?: string;
  all_pass?: boolean;
  worst_dc?: number;
  bridge_summary: HandoverBridgeSummary;
  vertical_levels_matrix?: VerticalLevelRow[];
  component_dimensions_3d?: Array<Record<string, unknown>>;
  bearing_reactions?: BearingReactionRow[];
  substructure_reactions?: Array<Record<string, unknown>>;
  fea_3d_results?: {
    segment_mesh_audit?: Record<string, unknown>;
    transition_pier_audit?: TransitionPierAuditRow[];
  };
  component_steel_zone_guides?: ComponentSteelZoneGuide[];
  section_steel_requirements?: SectionSteelRequirementRow[];
}

export interface Geometry3DSpan {
  type: string;
  L_c2c_m: number;
  x_brg_start_m?: number;
  x_brg_end_m?: number;
  L_eff_brg_m?: number;
  x_girder_start_m?: number;
  x_girder_end_m?: number;
  L_girder_m?: number;
  frl_start_m?: number;
  frl_end_m?: number;
  D_total_m?: number;
  ds_m?: number;
  nG?: number;
  sp?: number;
  girder_y_m?: number[];
  bearing_y_m?: number[];
  bw_m?: number;
  bulb_w_m?: number;
  bulb_h_m?: number;
  bulb_splay_h_m?: number;
  brg_type?: string;
  brg_h_m?: number;
  n_int_diaph?: number;
}

export interface Geometry3D {
  deck?: {
    overall_width_m?: number;
    skew_support_width_m?: number;
    carriageway_width_m?: number;
    lanes?: number;
    footpath_count?: number;
    footpath_width_m?: number;
    crash_barrier_w_m?: number;
    crash_barrier_h_m?: number;
    slab_thk_m?: number;
    wearing_coat_m?: number;
    D_super_m?: number;
  };
  spans?: Geometry3DSpan[];
  tbeam_girder?: {
    num_girders?: number;
    girder_spacing_m?: number;
    cantilever_overhang_m?: number;
    web_bw_m?: number;
    bulb_w_m?: number;
    bulb_h_m?: number;
    bulb_splay_h_m?: number;
    haunch_w_m?: number;
    haunch_h_m?: number;
    end_xg_bw_m?: number;
    int_xg_bw_m?: number;
  };
  steel_spec?: {
    bft_m?: number;
    tft_m?: number;
    bfb_m?: number;
    tfb_m?: number;
    tw_m?: number;
    hw_m?: number;
  };
  psc_box_spec?: {
    w_top_box_m?: number;
    w_bot_box_m?: number;
    top_slab_m?: number;
    bot_slab_m?: number;
    web_thk_m?: number;
    webs?: number;
  };
  box_culvert_spec?: {
    n_cells?: number;
    Lc_m?: number;
    Hc_m?: number;
    ts_m?: number;
    tb_m?: number;
    tw_m?: number;
    cover_m?: number;
  };
  bearings?: {
    type?: string;
    brg_w_m?: number;
    brg_l_m?: number;
    brg_h_m?: number;
    ped_w_m?: number;
    ped_l_m?: number;
    ped_h_m?: number;
    pier_twin_offset_m?: number;
    ej_gap_m?: number;
  };
  piers?: Array<Record<string, unknown>>;
  abutments?: Array<Record<string, unknown>>;
  hydraulics_site?: Record<string, unknown>;
}

export interface DesignLineHandoverPayload {
  schema_version: string;
  steel_requirement_report: SteelRequirementReport;
  geometry_3d?: Geometry3D;
}

// ============================================================================
// 2. 1:1 Bridge Type Key Registry (Section 5.1)
// ============================================================================

export interface BridgeTypeRegistryEntry {
  code: string;
  familyName: string;
  templateId: string | null;
  ready: boolean;
}

export const BRIDGE_TYPE_TEMPLATE_REGISTRY: Record<string, BridgeTypeRegistryEntry> = {
  PSCI: {
    code: 'PSCI',
    familyName: 'Precast Post-Tensioned PSC I-Girder',
    templateId: 'psc-l-girder',
    ready: true,
  },
  TBEAM: {
    code: 'TBEAM',
    familyName: 'RCC T-Beam & Cast-in-Situ Deck Slab',
    templateId: 'rcc-tbeam-deck',
    ready: true,
  },
  BOXB: {
    code: 'BOXB',
    familyName: 'Monolithic Multi-Cell RCC Box Culvert',
    templateId: 'rcc-box-culvert',
    ready: true,
  },
  SPLATE: {
    code: 'SPLATE',
    familyName: 'Composite Structural Steel Plate Girder + RCC Deck (15-Sheet Suite)',
    templateId: 'composite-steel-bridge',
    ready: true,
  },
  SBOX: {
    code: 'SBOX',
    familyName: 'Composite Structural Steel Box Girder + RCC Deck (15-Sheet Suite)',
    templateId: 'composite-steel-bridge',
    ready: true,
  },
  SLAB: {
    code: 'SLAB',
    familyName: 'RCC Solid / Voided Deck Slab',
    templateId: null,
    ready: false,
  },
  VSLAB: {
    code: 'VSLAB',
    familyName: 'RCC Voided Deck Slab',
    templateId: null,
    ready: false,
  },
  BOX: {
    code: 'BOX',
    familyName: 'Hollow Single/Twin-Cell PSC Box Girder',
    templateId: null,
    ready: false,
  },
  TRUSS: {
    code: 'TRUSS',
    familyName: 'Through/Deck Steel Truss Bridge',
    templateId: null,
    ready: false,
  },
  ARCH: {
    code: 'ARCH',
    familyName: 'Bowstring Tied Steel Arch Bridge',
    templateId: null,
    ready: false,
  },
};

export function resolveTemplateIdForBridgeType(spanTypeCode: string): string | null {
  const key = (spanTypeCode || '').trim().toUpperCase();
  if (BRIDGE_TYPE_TEMPLATE_REGISTRY[key]) {
    return BRIDGE_TYPE_TEMPLATE_REGISTRY[key].templateId;
  }
  if (key.includes('PSCI') || key.includes('PSC')) return 'psc-l-girder';
  if (key.includes('SPLATE') || key.includes('STEEL') || key.includes('COMPOSITE')) return 'composite-steel-bridge';
  if (key.includes('TBEAM') || key.includes('T-BEAM')) return 'rcc-tbeam-deck';
  if (key.includes('BOXB') || key.includes('CULVERT')) return 'rcc-box-culvert';
  return null;
}

// ============================================================================
// 3. Parsing, Validation & Mixed-Span Group Detection
// ============================================================================

export interface HandoverSpanGroup {
  groupId: string;
  label: string;
  spanIndices: number[];
  primarySpanIndex: number;
  bridgeTypeCode: string;
  spanLengthM: number;
  recommendedTemplateId: string | null;
}

export interface ParsedHandoverSummary {
  payload: DesignLineHandoverPayload;
  projectName: string;
  engineMode: string;
  bridgeType: string;
  isMixedBridge: boolean;
  allPass: boolean;
  worstDc: number | null;
  spanGroups: HandoverSpanGroup[];
  recommendedTemplateIds: string[];
  warnings: string[];
}

export function parseAndValidateHandover(raw: unknown): ParsedHandoverSummary {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Handover JSON must be a valid JSON object.');
  }
  const obj = raw as Record<string, unknown>;

  let payload: DesignLineHandoverPayload;
  if (obj.steel_requirement_report && typeof obj.steel_requirement_report === 'object') {
    payload = {
      schema_version:
        typeof obj.schema_version === 'string'
          ? obj.schema_version
          : 'design-line-smart-bridge-v7.0-external-drawing-handover',
      steel_requirement_report: obj.steel_requirement_report as SteelRequirementReport,
      geometry_3d: obj.geometry_3d as Geometry3D | undefined,
    };
  } else if (obj.bridge_summary && typeof obj.bridge_summary === 'object') {
    // Allow raw steel_requirement_report envelope
    payload = {
      schema_version: 'design-line-smart-bridge-v7.0-external-drawing-handover',
      steel_requirement_report: obj as unknown as SteelRequirementReport,
      geometry_3d: undefined,
    };
  } else {
    throw new Error(
      'Unrecognized handover format: expected "steel_requirement_report" or "bridge_summary".'
    );
  }

  const report = payload.steel_requirement_report;
  const bs = report.bridge_summary;
  if (!bs) {
    throw new Error('Handover payload is missing steel_requirement_report.bridge_summary.');
  }

  const warnings: string[] = [];
  if (report.all_pass === false) {
    warnings.push(
      `Upstream FEA reported all_pass = false (worst D/C = ${report.worst_dc ?? 'N/A'}). Verify section sizing before GFC release.`
    );
  }
  if (!payload.geometry_3d) {
    warnings.push('geometry_3d block was omitted; dimensions derived from bridge_summary.');
  }

  const spanGroups = detectSpanGroups(payload);
  const recommendedTemplateIds = Array.from(
    new Set(
      spanGroups
        .map((g) => g.recommendedTemplateId)
        .filter((id): id is string => Boolean(id))
    )
  );

  return {
    payload,
    projectName: report.project_name || 'Design Line Smart Bridge Project',
    engineMode: report.engine_mode || 'standalone_irc_fea',
    bridgeType: bs.bridge_type || spanGroups.map((g) => g.bridgeTypeCode).join(' + ') || 'BRIDGE',
    isMixedBridge: Boolean(bs.is_mixed_bridge) || spanGroups.length > 1,
    allPass: report.all_pass !== false,
    worstDc: typeof report.worst_dc === 'number' ? report.worst_dc : null,
    spanGroups,
    recommendedTemplateIds,
    warnings,
  };
}

export function detectSpanGroups(payload: DesignLineHandoverPayload): HandoverSpanGroup[] {
  const bs = payload.steel_requirement_report.bridge_summary;
  const gSpans = payload.geometry_3d?.spans ?? [];
  const count = Math.max(
    bs.num_spans || 0,
    bs.span_lengths_m?.length || 0,
    bs.span_types?.length || 0,
    gSpans.length,
    1
  );

  const bySig = new Map<string, HandoverSpanGroup>();

  for (let i = 0; i < count; i++) {
    const rawType = (bs.span_types?.[i] ?? gSpans[i]?.type ?? bs.bridge_type ?? 'PSCI').toUpperCase();
    const lenM = Number(gSpans[i]?.L_c2c_m ?? bs.span_lengths_m?.[i] ?? 25.0);
    const depthM = Number(gSpans[i]?.D_total_m ?? payload.geometry_3d?.deck?.D_super_m ?? 0);
    const nG = Number(gSpans[i]?.nG ?? 0);
    const sig = `${rawType}|${lenM.toFixed(2)}|${depthM.toFixed(2)}|${nG}`;

    const existing = bySig.get(sig);
    if (existing) {
      existing.spanIndices.push(i);
      const spanNums = existing.spanIndices.map((idx) => idx + 1).join(',');
      existing.label = `Spans ${spanNums} · ${lenM.toFixed(1)}m ${rawType}`;
    } else {
      bySig.set(sig, {
        groupId: `group-${bySig.size + 1}-${rawType.toLowerCase()}`,
        label: `Span ${i + 1} · ${lenM.toFixed(1)}m ${rawType}`,
        spanIndices: [i],
        primarySpanIndex: i,
        bridgeTypeCode: rawType,
        spanLengthM: lenM,
        recommendedTemplateId: resolveTemplateIdForBridgeType(rawType),
      });
    }
  }

  return Array.from(bySig.values());
}

// ============================================================================
// 4. Concrete Grade Parsing Helpers
// ============================================================================

function parseConcreteGrade(gradesStr: string | undefined, role: 'Super' | 'Deck' | 'Sub', fallback: string): string {
  if (!gradesStr) return fallback;
  const re = new RegExp(`${role}\\s*(M\\d+)`, 'i');
  const m = gradesStr.match(re);
  if (m?.[1]) return m[1].toUpperCase();
  const anyM = gradesStr.match(/M\d+/i);
  return anyM ? anyM[0].toUpperCase() : fallback;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function maxReqFor(
  rows: SectionSteelRequirementRow[],
  predicate: (r: SectionSteelRequirementRow) => boolean,
  field: 'Ast_req' | 'Asv_s_req_mm2_m' | 'Asc_req' = 'Ast_req'
): number | null {
  const vals = rows
    .filter(predicate)
    .map((r) => Number(r[field] ?? 0))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (!vals.length) return null;
  return Math.max(...vals);
}

// ============================================================================
// 5. Mapper A: Handover -> Existing 10-Sheet PSC I-Girder Suite (Section 4.1 & 4.2)
// ============================================================================

export function mapHandoverToBridgeSuite(
  handover: DesignLineHandoverPayload,
  spanIndex = 0
): {
  suitePatch: Partial<BridgeProjectSuite>;
  commonPatch: Partial<CommonBridgeVariables>;
  girderPatch: Partial<GirderDrawingParams>;
  demands: SteelAreaDemandMap;
  warnings: string[];
} {
  const report = handover.steel_requirement_report;
  const bs = report.bridge_summary;
  const g3d = handover.geometry_3d;
  const sp = g3d?.spans?.[spanIndex] ?? g3d?.spans?.[0];
  const dk = g3d?.deck;
  const tg = g3d?.tbeam_girder;
  const brg = g3d?.bearings;
  const warnings: string[] = [];

  const L_c2c_m = sp?.L_c2c_m ?? bs.span_lengths_m?.[spanIndex] ?? bs.span_lengths_m?.[0] ?? 45.0;
  const L_eff_m = sp?.L_eff_brg_m ?? Math.max(5.0, L_c2c_m - 1.0);
  const L_girder_m = sp?.L_girder_m ?? Math.max(5.0, L_c2c_m - 0.05);
  const ds_m = sp?.ds_m ?? dk?.slab_thk_m ?? 0.225;
  const D_total_m = sp?.D_total_m ?? dk?.D_super_m ?? (ds_m + 2.5);

  const commonPatch: Partial<CommonBridgeVariables> = {
    expJointSpan: Math.round(L_c2c_m * 1000),
    effectiveSpan: Math.round(L_eff_m * 1000),
    girderLength: Math.round(L_girder_m * 1000),
    bearingToExpJoint: Math.round(clamp(((L_c2c_m - L_eff_m) / 2) * 1000, 400, 1000)),
    bearingToGirderEnd: Math.round(clamp(((L_girder_m - L_eff_m) / 2) * 1000, 300, 750)),
    expJointGap: Math.round((brg?.ej_gap_m ?? 0.05) * 1000),
    endBlockLength: Math.round(clamp(0.05 * L_c2c_m * 1000, 1500, 3000)),
    flareLength: Math.round(clamp(0.05 * L_c2c_m * 1000, 1200, 2500)),
    endCrossGirderThick: Math.round((tg?.end_xg_bw_m ?? 0.35) * 1000),
    intCrossGirderThick: Math.round((tg?.int_xg_bw_m ?? 0.30) * 1000),
    deckWidth: Math.round((dk?.overall_width_m ?? bs.overall_width_m ?? 12.0) * 1000),
    carriagewayWidth: Math.round((dk?.carriageway_width_m ?? bs.carriageway_m ?? 11.0) * 1000),
    crashBarrierWidth: Math.round((dk?.crash_barrier_w_m ?? 0.50) * 1000),
    numGirders: sp?.nG ?? tg?.num_girders ?? 3,
    girderSpacing: Math.round((sp?.sp ?? tg?.girder_spacing_m ?? 3.85) * 1000),
    deckSlabThickness: Math.round(ds_m * 1000),
    wearingCoatThickness: Math.round((dk?.wearing_coat_m ?? 0.065) * 1000),
    girderDepth: Math.round(Math.max(600, (D_total_m - ds_m) * 1000)),
    webThickness: Math.round((sp?.bw_m ?? tg?.web_bw_m ?? 0.30) * 1000),
    bottomFlangeWidth: Math.round((sp?.bulb_w_m ?? tg?.bulb_w_m ?? 0.75) * 1000),
    bottomFlangeEdgeDepth: Math.round((sp?.bulb_h_m ?? tg?.bulb_h_m ?? 0.25) * 1000),
    bottomFlangeHaunchDepth: Math.round((sp?.bulb_splay_h_m ?? tg?.bulb_splay_h_m ?? 0.20) * 1000),
    endBlockWidth: Math.round((sp?.bulb_w_m ?? tg?.bulb_w_m ?? 0.80) * 1000),
    concreteGradePrecast: parseConcreteGrade(bs.concrete_grades, 'Super', 'M45'),
    concreteGradeCastInSitu: parseConcreteGrade(bs.concrete_grades, 'Deck', 'M35'),
    concreteGradePedestal: parseConcreteGrade(bs.concrete_grades, 'Sub', 'M35'),
    concreteGradeAbutmentCap: parseConcreteGrade(bs.concrete_grades, 'Sub', 'M35'),
    steelGrade: bs.rebar_grade ?? 'Fe500D',
    seismicZone: bs.seismic_zone ? (bs.seismic_zone.startsWith('ZONE') ? bs.seismic_zone : `ZONE-${bs.seismic_zone}`) : 'ZONE-IV',
  };

  const mergedCommon: CommonBridgeVariables = {
    ...DEFAULT_BRIDGE_SUITE.common,
    ...commonPatch,
  };

  // Map Sheet 10 Bearing Forces if bearing_reactions[] present
  let bearingForcePatch: BearingForceParams | undefined;
  const brgRows = report.bearing_reactions ?? [];
  if (brgRows.length > 0) {
    const first = brgRows[0];
    if (first.Fz_ULS_min_kN < 0) {
      warnings.push(`Bearing uplift detected at ${first.support}: Fz_ULS_min = ${first.Fz_ULS_min_kN.toFixed(1)} kN.`);
    }

    const thermalAudit = report.fea_3d_results?.transition_pier_audit?.[0];
    const thermalRev = Math.round(
      Math.max(
        thermalAudit?.thermal_exp_left_mm ?? 0,
        thermalAudit?.thermal_exp_right_mm ?? 0,
        thermalAudit?.joint_thermal_total_mm ? thermalAudit.joint_thermal_total_mm / 2 : 0,
        25
      )
    );

    const mapGroups = (groups: BearingForceParams['slsGroups'], isUls: boolean) =>
      groups.map((grp, idx) => {
        const srcRow = brgRows[idx % brgRows.length] ?? first;
        return {
          ...grp,
          rows: grp.rows.map((r) => ({
            ...r,
            vMax: isUls
              ? Number(srcRow.Fz_ULS_max_kN.toFixed(1))
              : Number((srcRow.Fz_DL_kN + srcRow.Fz_SIDL_kN + srcRow.Fz_LL_kN).toFixed(1)),
            vMin: isUls
              ? Number(srcRow.Fz_ULS_min_kN.toFixed(1))
              : Number((srcRow.Fz_DL_kN + srcRow.Fz_SIDL_kN).toFixed(1)),
            hl: Number((isUls ? srcRow.Fx_long_kN : srcRow.Fx_long_kN * 0.7).toFixed(1)),
            ht: Number((isUls ? srcRow.Fy_trans_kN : srcRow.Fy_trans_kN * 0.7).toFixed(1)),
            ...(r.transLongRev !== undefined ? { transLongRev: thermalRev } : {}),
          })),
        };
      });

    bearingForcePatch = {
      ...DEFAULT_BRIDGE_SUITE.bearingForce,
      slsGroups: mapGroups(DEFAULT_BRIDGE_SUITE.bearingForce.slsGroups, false),
      ulsGroups: mapGroups(DEFAULT_BRIDGE_SUITE.bearingForce.ulsGroups, true),
    };
  }

  // Extract FEA steel area demands for live compliance strip
  const reqRows = (report.section_steel_requirements ?? []).filter(
    (r) => r.span_index === undefined || r.span_index === spanIndex || r.span_index === spanIndex + 1
  );
  const demands: SteelAreaDemandMap = {};

  const deckAst = maxReqFor(reqRows, (r) => /deck|slab/i.test(r.component), 'Ast_req');
  if (deckAst) {
    demands['deck-trans'] = {
      id: 'deck-trans',
      zone: 'Z1',
      label: 'Deck Slab Transverse Main Steel',
      component: 'RCC Deck Slab',
      mode: 'spacing',
      astReq: deckAst,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 16.5',
      diaKey: 'deckMainDia',
      spacingKey: 'deckMainSpacing',
    };
  }

  const girderShear = maxReqFor(reqRows, (r) => /girder|beam|psc/i.test(r.component), 'Asv_s_req_mm2_m');
  if (girderShear) {
    demands['girder-shear'] = {
      id: 'girder-shear',
      zone: 'Z2',
      label: 'Girder Web Shear Stirrups',
      component: 'Longitudinal Girder',
      mode: 'stirrup',
      astReq: girderShear,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 10.3',
      diaKey: 'stirrupDia',
      spacingKey: 'stirrupSpacing',
      legs: 4,
    };
  }

  const syncedGirder = syncCommonToGirderParams(mergedCommon, DEFAULT_GIRDER_PARAMS);
  if (report.project_name) {
    syncedGirder.titleBlock = {
      ...syncedGirder.titleBlock,
      projectLine1: report.project_name,
    };
  }

  return {
    suitePatch: {
      common: mergedCommon,
      ...(bearingForcePatch ? { bearingForce: bearingForcePatch } : {}),
    },
    commonPatch,
    girderPatch: syncedGirder,
    demands,
    warnings,
  };
}

// ============================================================================
// 6. Mapper B: Handover -> DeclarativeBridgeTemplate (Composite Steel / T-Beam / Box)
// ============================================================================

export function mapHandoverToDeclarativeVars(
  handover: DesignLineHandoverPayload,
  template: DeclarativeBridgeTemplate,
  spanIndex = 0
): {
  values: BridgeVariableValues;
  demands: SteelAreaDemandMap;
  warnings: string[];
} {
  const report = handover.steel_requirement_report;
  const bs = report.bridge_summary;
  const g3d = handover.geometry_3d;
  const sp = g3d?.spans?.[spanIndex] ?? g3d?.spans?.[0];
  const dk = g3d?.deck;
  const tg = g3d?.tbeam_girder;
  const steel = g3d?.steel_spec;
  const box = g3d?.box_culvert_spec;
  const warnings: string[] = [];

  const values: BridgeVariableValues = getDefaultVariableValues(template);
  const validKeys = new Set(template.variables.map((v) => v.key));
  const setIfValid = (key: string, rawVal: number | undefined) => {
    if (rawVal === undefined || !Number.isFinite(rawVal) || !validKeys.has(key)) return;
    const spec = template.variables.find((v) => v.key === key);
    if (!spec) return;
    values[key] = clamp(Math.round(rawVal), spec.min, spec.max);
  };

  const L_c2c_mm = (sp?.L_c2c_m ?? bs.span_lengths_m?.[spanIndex] ?? bs.span_lengths_m?.[0] ?? 25.0) * 1000;
  const L_eff_mm = (sp?.L_eff_brg_m ?? Math.max(5.0, L_c2c_mm / 1000 - 1.0)) * 1000;
  const deckW_mm = (dk?.overall_width_m ?? bs.overall_width_m ?? 12.0) * 1000;
  const cwW_mm = (dk?.carriageway_width_m ?? bs.carriageway_m ?? 7.5) * 1000;
  const slabT_mm = (sp?.ds_m ?? dk?.slab_thk_m ?? 0.25) * 1000;
  const nG = sp?.nG ?? tg?.num_girders ?? 4;
  const girderSp_mm = (sp?.sp ?? tg?.girder_spacing_m ?? 2.8) * 1000;
  const D_total_mm = (sp?.D_total_m ?? dk?.D_super_m ?? 1.8) * 1000;

  // Common geometry variable mappings across T-Beam, Composite Steel Plate, and Box Culvert
  setIfValid('spanLength', L_c2c_mm);
  setIfValid('effectiveSpan', L_eff_mm);
  setIfValid('deckWidth', deckW_mm);
  setIfValid('carriagewayWidth', cwW_mm);
  setIfValid('deckSlabThick', slabT_mm);
  setIfValid('numGirders', nG);
  setIfValid('girderSpacing', girderSp_mm);
  setIfValid('girderDepth', Math.max(600, D_total_mm - slabT_mm));
  setIfValid('webWidth', (sp?.bw_m ?? tg?.web_bw_m ?? 0.4) * 1000);
  setIfValid('haunchDepth', (tg?.haunch_h_m ?? 0.1) * 1000);
  setIfValid('crashBarrierWidth', (dk?.crash_barrier_w_m ?? 0.5) * 1000);
  setIfValid('crashBarrierHeight', (dk?.crash_barrier_h_m ?? 1.075) * 1000);

  // Steel Plate Girder specific dimensions (`geometry_3d.steel_spec`)
  if (steel) {
    setIfValid('steelWebDepth', (steel.hw_m ?? 1.8) * 1000);
    setIfValid('steelTopFlangeW', (steel.bft_m ?? 0.5) * 1000);
    setIfValid('steelTopFlangeT', (steel.tft_m ?? 0.025) * 1000);
    setIfValid('steelBotFlangeW', (steel.bfb_m ?? 0.7) * 1000);
    setIfValid('steelBotFlangeT', (steel.tfb_m ?? 0.032) * 1000);
    setIfValid('steelWebThick', (steel.tw_m ?? 0.016) * 1000);
  }

  // Box Culvert specific dimensions (`geometry_3d.box_culvert_spec`)
  if (box) {
    setIfValid('clearSpan', (box.Lc_m ?? 5.0) * 1000);
    setIfValid('clearHeight', (box.Hc_m ?? 3.0) * 1000);
    setIfValid('topSlabThick', (box.ts_m ?? 0.45) * 1000);
    setIfValid('botSlabThick', (box.tb_m ?? 0.5) * 1000);
    setIfValid('wallThick', (box.tw_m ?? 0.4) * 1000);
    setIfValid('barrelLength', deckW_mm);
  }

  // Auto-size rebar from FEA section_steel_requirements[] & build live demands
  const reqRows = (report.section_steel_requirements ?? []).filter(
    (r) => r.span_index === undefined || r.span_index === spanIndex || r.span_index === spanIndex + 1
  );
  const demands: SteelAreaDemandMap = {};

  // 1) Deck Slab Transverse Main Bars (Composite Steel Plate & T-Beam)
  const deckAst = maxReqFor(reqRows, (r) => /deck|slab/i.test(r.component), 'Ast_req');
  if (deckAst) {
    const pick = pickSlabSpacingForArea(deckAst, [10, 12, 16, 20]);
    if (validKeys.has('m1Dia') && validKeys.has('m1Spacing')) {
      setIfValid('m1Dia', pick.dia);
      setIfValid('m1Spacing', pick.spacingMm);
      setIfValid('m2Dia', pick.dia);
      setIfValid('m2Spacing', pick.spacingMm);
      demands['comp-deck-top'] = {
        id: 'comp-deck-top',
        zone: 'Z1',
        label: 'Deck Slab Top Trans. (Mark 1)',
        component: 'RCC Deck Slab',
        mode: 'spacing',
        astReq: deckAst,
        unit: 'mm²/m',
        ircClause: 'IRC:112 Cl. 16.5',
        diaKey: 'm1Dia',
        spacingKey: 'm1Spacing',
      };
      demands['comp-deck-bot'] = {
        id: 'comp-deck-bot',
        zone: 'Z2',
        label: 'Deck Slab Bottom Trans. (Mark 2)',
        component: 'RCC Deck Slab',
        mode: 'spacing',
        astReq: deckAst,
        unit: 'mm²/m',
        ircClause: 'IRC:112 Cl. 16.5',
        diaKey: 'm2Dia',
        spacingKey: 'm2Spacing',
      };
    } else if (validKeys.has('ds1Dia') && validKeys.has('ds1Spacing')) {
      setIfValid('ds1Dia', pick.dia);
      setIfValid('ds1Spacing', pick.spacingMm);
      demands['tbeam-deck-main'] = {
        id: 'tbeam-deck-main',
        zone: 'Z4',
        label: 'Deck Slab Main Bars (DS1)',
        component: 'RCC Deck Slab',
        mode: 'spacing',
        astReq: deckAst,
        unit: 'mm²/m',
        ircClause: 'IRC:112 Cl. 16.5',
        diaKey: 'ds1Dia',
        spacingKey: 'ds1Spacing',
      };
    }
  }

  // 2) T-Beam Bottom Tension Main Bars & Web Stirrups
  const beamAst = maxReqFor(
    reqRows,
    (r) => /tbeam|girder|beam/i.test(r.component) && r.material_type !== 'Structural Steel',
    'Ast_req'
  );
  if (beamAst && validKeys.has('m1Dia') && validKeys.has('m1Count')) {
    const availW = (values.webWidth ?? 400) - 2 * (values.clearCover ?? 45) - 24;
    const pick = pickMainBarsForArea(beamAst, availW, [25, 32, 20, 28]);
    setIfValid('m1Dia', pick.dia);
    setIfValid('m1Count', pick.nos);
    demands['tbeam-bot-main'] = {
      id: 'tbeam-bot-main',
      zone: 'Z1',
      label: 'Girder Bottom Tension Bars (M1)',
      component: 'T-Beam Web',
      mode: 'count',
      astReq: beamAst,
      unit: 'mm²/girder',
      ircClause: 'IRC:112 Cl. 8.2',
      diaKey: 'm1Dia',
      countKey: 'm1Count',
    };
  }

  const beamShear = maxReqFor(
    reqRows,
    (r) => /tbeam|girder|beam/i.test(r.component) && r.material_type !== 'Structural Steel',
    'Asv_s_req_mm2_m'
  );
  if (beamShear && validKeys.has('st1Dia') && validKeys.has('st1Spacing')) {
    const pick = pickStirrupSpacingForArea(beamShear, 4, [10, 12, 16]);
    setIfValid('st1Dia', pick.dia);
    setIfValid('st1Spacing', pick.spacingMm);
    demands['tbeam-shear'] = {
      id: 'tbeam-shear',
      zone: 'Z2',
      label: 'Web Shear Stirrups (ST1)',
      component: 'T-Beam Web',
      mode: 'stirrup',
      astReq: beamShear,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 10.3',
      diaKey: 'st1Dia',
      spacingKey: 'st1Spacing',
      legs: 4,
    };
  }

  // 3) Box Culvert Top/Bottom/Wall Main Bars
  const boxAst = maxReqFor(reqRows, (r) => /box|culvert|slab|wall/i.test(r.component), 'Ast_req');
  if (boxAst && validKeys.has('b1Dia') && validKeys.has('b1Spacing')) {
    const pick = pickSlabSpacingForArea(boxAst, [12, 16, 20, 25]);
    setIfValid('b1Dia', pick.dia);
    setIfValid('b1Spacing', pick.spacingMm);
    demands['box-main'] = {
      id: 'box-main',
      zone: 'Z1',
      label: 'Box Culvert Main Tension (B1)',
      component: 'Box Culvert Frame',
      mode: 'spacing',
      astReq: boxAst,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 16.5',
      diaKey: 'b1Dia',
      spacingKey: 'b1Spacing',
    };
  }

  return { values, demands, warnings };
}

// ============================================================================
// 7. Mapper C: Handover -> Complete 15-Sheet Composite Steel Girder Bridge Suite
// ============================================================================

export function mapHandoverToCompositeSuite(
  handover: DesignLineHandoverPayload,
  spanIndex = 0
): {
  compositeVars: CompositeCommonVariables;
  demands: SteelAreaDemandMap;
  warnings: string[];
} {
  const report = handover.steel_requirement_report;
  const bs = report.bridge_summary;
  const g3d = handover.geometry_3d;
  const sp = g3d?.spans?.[spanIndex] ?? g3d?.spans?.[0];
  const dk = g3d?.deck;
  const tg = g3d?.tbeam_girder;
  const steel = g3d?.steel_spec;
  const levels = report.vertical_levels_matrix?.[0];
  const warnings: string[] = [];

  const next: CompositeCommonVariables = { ...DEFAULT_COMPOSITE_SUITE };

  const numSpans = Math.max(1, Math.min(8, bs.num_spans || bs.span_lengths_m?.length || next.numSpans));
  const L_c2c_m = sp?.L_c2c_m ?? bs.span_lengths_m?.[spanIndex] ?? bs.span_lengths_m?.[0] ?? 25.0;
  const L_eff_m = sp?.L_eff_brg_m ?? Math.max(5.0, L_c2c_m - 0.8);
  const deckW_m = dk?.overall_width_m ?? bs.overall_width_m ?? 12.0;
  const cw_m = dk?.carriageway_width_m ?? bs.carriageway_m ?? 11.0;
  const ds_m = sp?.ds_m ?? dk?.slab_thk_m ?? 0.25;

  next.numSpans = numSpans;
  next.spanLength = Math.round(clamp(L_c2c_m * 1000, 10000, 50000));
  next.effectiveSpan = Math.round(clamp(L_eff_m * 1000, 9000, 49200));
  next.deckWidth = Math.round(clamp(deckW_m * 1000, 7500, 18000));
  next.carriagewayWidth = Math.round(clamp(cw_m * 1000, 6500, 16500));
  next.deckSlabThickness = Math.round(clamp(ds_m * 1000, 200, 350));
  if (dk?.crash_barrier_w_m) next.crashBarrierWidth = Math.round(clamp(dk.crash_barrier_w_m * 1000, 350, 750));
  if (dk?.crash_barrier_h_m) next.crashBarrierHeight = Math.round(clamp(dk.crash_barrier_h_m * 1000, 900, 1300));
  if (dk?.wearing_coat_m) next.wearingCoatThickness = Math.round(clamp(dk.wearing_coat_m * 1000, 40, 100));
  if (sp?.nG || tg?.num_girders) next.numGirders = clamp(sp?.nG ?? tg?.num_girders ?? 4, 2, 8);
  if (sp?.sp || tg?.girder_spacing_m) {
    next.girderSpacing = Math.round(clamp((sp?.sp ?? tg?.girder_spacing_m ?? 3.0) * 1000, 1800, 4200));
  }
  if (tg?.haunch_h_m) next.haunchDepth = Math.round(clamp(tg.haunch_h_m * 1000, 50, 200));

  if (steel) {
    if (steel.hw_m) next.steelWebDepth = Math.round(clamp(steel.hw_m * 1000, 800, 2800));
    if (steel.tw_m) next.steelWebThick = Math.round(clamp(steel.tw_m * 1000, 10, 32));
    if (steel.bft_m) next.steelTopFlangeW = Math.round(clamp(steel.bft_m * 1000, 250, 800));
    if (steel.tft_m) next.steelTopFlangeT = Math.round(clamp(steel.tft_m * 1000, 14, 50));
    if (steel.bfb_m) next.steelBotFlangeW = Math.round(clamp(steel.bfb_m * 1000, 300, 1000));
    if (steel.tfb_m) next.steelBotFlangeT = Math.round(clamp(steel.tfb_m * 1000, 16, 60));
  }

  // Vertical levels from vertical_levels_matrix if present
  if (levels) {
    if (typeof levels.frl_m === 'number') next.frlM = Number(levels.frl_m.toFixed(3));
    if (typeof levels.hfl_rl_m === 'number') next.hflM = Number(levels.hfl_rl_m.toFixed(3));
    if (typeof levels.gl_m === 'number') next.bedLevelM = Number(levels.gl_m.toFixed(3));
    if (typeof levels.scour_rl_m === 'number') next.scourLevelM = Number(levels.scour_rl_m.toFixed(3));
    if (typeof levels.founding_toe_rl_m === 'number') next.foundingLevelM = Number(levels.founding_toe_rl_m.toFixed(3));
  }

  // Concrete & steel grades + title block
  next.concreteGradeDeck = parseConcreteGrade(bs.concrete_grades, 'Deck', next.concreteGradeDeck);
  next.concreteGradeSub = parseConcreteGrade(bs.concrete_grades, 'Sub', next.concreteGradeSub);
  if (bs.rebar_grade) next.steelGradeRebar = bs.rebar_grade;
  if (bs.structural_steel_grade) next.steelGradeGirder = bs.structural_steel_grade;
  if (bs.seismic_zone) {
    next.seismicZone = bs.seismic_zone.startsWith('ZONE') ? bs.seismic_zone : `ZONE-${bs.seismic_zone}`;
  }
  if (report.project_name) next.projectName = report.project_name.toUpperCase();

  // Auto-size rebar from FEA section_steel_requirements[] & build live demands
  const reqRows = (report.section_steel_requirements ?? []).filter(
    (r) => r.span_index === undefined || r.span_index === spanIndex || r.span_index === spanIndex + 1
  );
  const demands: SteelAreaDemandMap = {};

  const deckAst = maxReqFor(reqRows, (r) => /deck|slab/i.test(r.component), 'Ast_req');
  if (deckAst) {
    const pick = pickSlabSpacingForArea(deckAst, [10, 12, 16, 20]);
    next.deckTopDia = pick.dia;
    next.deckTopSpacing = pick.spacingMm;
    next.deckBotDia = pick.dia;
    next.deckBotSpacing = pick.spacingMm;
    demands['csb-deck-top'] = {
      id: 'csb-deck-top',
      zone: 'Z1',
      label: 'Deck Slab Top Trans. (Mark 1)',
      component: 'RCC Deck Slab',
      mode: 'spacing',
      astReq: deckAst,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 16.5',
      diaKey: 'deckTopDia',
      spacingKey: 'deckTopSpacing',
    };
    demands['csb-deck-bot'] = {
      id: 'csb-deck-bot',
      zone: 'Z2',
      label: 'Deck Slab Bottom Trans. (Mark 2)',
      component: 'RCC Deck Slab',
      mode: 'spacing',
      astReq: deckAst,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 16.5',
      diaKey: 'deckBotDia',
      spacingKey: 'deckBotSpacing',
    };
  }

  const pierAst = maxReqFor(reqRows, (r) => /pier/i.test(r.component), 'Ast_req');
  if (pierAst) {
    const pick = pickSlabSpacingForArea(pierAst, [16, 20, 25, 32]);
    next.pierVertDia = pick.dia;
    next.pierVertSpacing = pick.spacingMm;
    demands['csb-pier-vert'] = {
      id: 'csb-pier-vert',
      zone: 'Z3',
      label: 'Wall Pier Vertical Steel',
      component: 'Wall Type Pier',
      mode: 'spacing',
      astReq: pierAst,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 16.2',
      diaKey: 'pierVertDia',
      spacingKey: 'pierVertSpacing',
    };
  }

  const abutAst = maxReqFor(reqRows, (r) => /abut/i.test(r.component), 'Ast_req');
  if (abutAst) {
    const pick = pickSlabSpacingForArea(abutAst, [16, 20, 25, 32]);
    next.abutMainDia = pick.dia;
    next.abutMainSpacing = pick.spacingMm;
    demands['csb-abut-vert'] = {
      id: 'csb-abut-vert',
      zone: 'Z4',
      label: 'Abutment Stem Vertical Steel',
      component: 'Wall Type Abutment',
      mode: 'spacing',
      astReq: abutAst,
      unit: 'mm²/m',
      ircClause: 'IRC:112 Cl. 16.2',
      diaKey: 'abutMainDia',
      spacingKey: 'abutMainSpacing',
    };
  }

  return { compositeVars: next, demands, warnings };
}
