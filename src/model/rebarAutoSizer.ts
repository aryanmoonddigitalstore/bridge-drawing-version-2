/**
 * Deterministic Indian Code Rebar Auto-Sizer & Live Structural Compliance Checker
 *
 * Implements Section 4.3 of DESIGN_LINE_TO_CAD_HANDOVER_SPEC.md:
 *   - IS:1786 bar cross-sectional areas (Ø8..Ø32 mm) & 15.2mm 7-ply 1860 MPa PT strand
 *   - Count-based main bar selection with IRC:112 Cl. 15.2.2 clear-spacing layer check
 *   - Spacing-based slab/wall/footing mat sizing (snapped to clean 5 mm increments)
 *   - Vertical shear stirrup & confining hoop sizing (mm²/m)
 *   - Live Ast_prov >= Ast_req / Asv_s_prov >= Asv_s_req compliance evaluation
 */

export const IS_1786_BAR_AREAS: Record<number, number> = {
  8: 50.27,
  10: 78.54,
  12: 113.10,
  16: 201.06,
  20: 314.16,
  25: 490.87,
  28: 615.75,
  32: 804.25,
};

export const PT_STRAND_15_2_AREA_MM2 = 140.0;

export function barAreaMm2(diaMm: number): number {
  if (IS_1786_BAR_AREAS[diaMm] !== undefined) {
    return IS_1786_BAR_AREAS[diaMm];
  }
  return (Math.PI * diaMm * diaMm) / 4;
}

export interface MainBarSelection {
  dia: number;
  nos: number;
  layers: number;
  astProvMm2: number;
  astReqMm2: number;
  marginPct: number;
}

export interface SlabSpacingSelection {
  dia: number;
  spacingMm: number;
  astProvPerM: number;
  astReqPerM: number;
  marginPct: number;
}

export interface StirrupSpacingSelection {
  dia: number;
  legs: number;
  spacingMm: number;
  asvSProvPerM: number;
  asvSReqPerM: number;
  marginPct: number;
}

export interface TendonStrandSelection {
  totalStrands: number;
  strandsPerCable: number;
  numCables: number;
  apProvMm2: number;
  apReqMm2: number;
  marginPct: number;
}

/**
 * Picks practical Indian main rebar count & diameter satisfying Ast_prov >= astReqMm2
 * while checking horizontal clear spacing >= max(dia, 25 mm) per IRC:112 Cl. 15.2.2.
 */
export function pickMainBarsForArea(
  astReqMm2: number,
  availWidthMm: number,
  preferredDias: number[] = [25, 32, 20, 16, 28],
  minNos = 2
): MainBarSelection {
  const safeReq = Math.max(0, astReqMm2);
  const safeWidth = Math.max(120, availWidthMm);

  let best: MainBarSelection | null = null;

  for (const dia of preferredDias) {
    const aBar = barAreaMm2(dia);
    const nos = Math.max(minNos, Math.ceil(safeReq / aBar));
    const minClear = Math.max(dia, 25);
    const maxPerLayer = Math.max(2, Math.floor((safeWidth + minClear) / (dia + minClear)));
    const layers = Math.max(1, Math.ceil(nos / maxPerLayer));
    const astProvMm2 = Number((nos * aBar).toFixed(1));
    const marginPct = safeReq > 0 ? Number((((astProvMm2 - safeReq) / safeReq) * 100).toFixed(1)) : 0;

    const candidate: MainBarSelection = {
      dia,
      nos,
      layers,
      astProvMm2,
      astReqMm2: Number(safeReq.toFixed(1)),
      marginPct,
    };

    // Prefer <= 2 layers and reasonable bar count (<= 16 bars)
    if (layers <= 2 && nos <= 16) {
      return candidate;
    }
    if (!best || candidate.layers < best.layers) {
      best = candidate;
    }
  }

  return (
    best ?? {
      dia: 25,
      nos: Math.max(minNos, Math.ceil(safeReq / barAreaMm2(25))),
      layers: 2,
      astProvMm2: Number((Math.max(minNos, Math.ceil(safeReq / barAreaMm2(25))) * barAreaMm2(25)).toFixed(1)),
      astReqMm2: Number(safeReq.toFixed(1)),
      marginPct: 0,
    }
  );
}

/**
 * Picks practical slab/wall/footing mat diameter and spacing (snapped to 5 mm)
 * preferring 100 <= spacing <= 200 mm c/c and never exceeding 250 mm c/c.
 */
export function pickSlabSpacingForArea(
  astReqPerM: number,
  preferredDias: number[] = [10, 12, 16, 20, 25]
): SlabSpacingSelection {
  const safeReq = Math.max(150, astReqPerM);

  for (const dia of preferredDias) {
    const aBar = barAreaMm2(dia);
    const rawSp = (aBar * 1000) / safeReq;
    const snapped = Math.floor(rawSp / 5) * 5;
    if (snapped >= 100 && snapped <= 200) {
      const astProvPerM = Number(((aBar * 1000) / snapped).toFixed(1));
      return {
        dia,
        spacingMm: snapped,
        astProvPerM,
        astReqPerM: Number(safeReq.toFixed(1)),
        marginPct: Number((((astProvPerM - safeReq) / safeReq) * 100).toFixed(1)),
      };
    }
  }

  // Fallback: pick largest preferred dia or cap spacing at 200 mm
  const fallbackDia = safeReq > 2000 ? preferredDias[preferredDias.length - 1] ?? 20 : preferredDias[0] ?? 12;
  const aBar = barAreaMm2(fallbackDia);
  const rawSp = (aBar * 1000) / safeReq;
  const spacingMm = Math.max(75, Math.min(200, Math.floor(rawSp / 5) * 5));
  const astProvPerM = Number(((aBar * 1000) / spacingMm).toFixed(1));
  return {
    dia: fallbackDia,
    spacingMm,
    astProvPerM,
    astReqPerM: Number(safeReq.toFixed(1)),
    marginPct: Number((((astProvPerM - safeReq) / safeReq) * 100).toFixed(1)),
  };
}

/**
 * Picks vertical shear stirrup / confining hoop diameter & spacing for Asv/s (mm²/m).
 */
export function pickStirrupSpacingForArea(
  asvSReqPerM: number,
  legs = 4,
  preferredDias: number[] = [10, 12, 16],
  minSpacing = 100,
  maxSpacing = 200
): StirrupSpacingSelection {
  const safeReq = Math.max(200, asvSReqPerM);
  const safeLegs = Math.max(2, Math.round(legs));

  for (const dia of preferredDias) {
    const aLegs = safeLegs * barAreaMm2(dia);
    const rawSp = (aLegs * 1000) / safeReq;
    const snapped = Math.floor(rawSp / 5) * 5;
    if (snapped >= minSpacing && snapped <= maxSpacing) {
      const asvSProvPerM = Number(((aLegs * 1000) / snapped).toFixed(1));
      return {
        dia,
        legs: safeLegs,
        spacingMm: snapped,
        asvSProvPerM,
        asvSReqPerM: Number(safeReq.toFixed(1)),
        marginPct: Number((((asvSProvPerM - safeReq) / safeReq) * 100).toFixed(1)),
      };
    }
  }

  const fallbackDia = safeReq > 3500 ? 16 : 12;
  const aLegs = safeLegs * barAreaMm2(fallbackDia);
  const rawSp = (aLegs * 1000) / safeReq;
  const spacingMm = Math.max(75, Math.min(maxSpacing, Math.floor(rawSp / 5) * 5));
  const asvSProvPerM = Number(((aLegs * 1000) / spacingMm).toFixed(1));
  return {
    dia: fallbackDia,
    legs: safeLegs,
    spacingMm,
    asvSProvPerM,
    asvSReqPerM: Number(safeReq.toFixed(1)),
    marginPct: Number((((asvSProvPerM - safeReq) / safeReq) * 100).toFixed(1)),
  };
}

/**
 * Picks balanced 15.2mm 7-ply 1860 MPa PT strands & cables for Ap_req (mm²).
 */
export function pickTendonStrandsForArea(
  apReqMm2: number,
  strandsPerCable = 19
): TendonStrandSelection {
  const safeReq = Math.max(0, apReqMm2);
  const totalStrands = Math.max(strandsPerCable, Math.ceil(safeReq / PT_STRAND_15_2_AREA_MM2));
  const numCables = Math.max(1, Math.ceil(totalStrands / strandsPerCable));
  const actualStrands = numCables * strandsPerCable;
  const apProvMm2 = Number((actualStrands * PT_STRAND_15_2_AREA_MM2).toFixed(1));
  const marginPct = safeReq > 0 ? Number((((apProvMm2 - safeReq) / safeReq) * 100).toFixed(1)) : 0;
  return {
    totalStrands: actualStrands,
    strandsPerCable,
    numCables,
    apProvMm2,
    apReqMm2: Number(safeReq.toFixed(1)),
    marginPct,
  };
}

// ============================================================================
// Live Structural Compliance Evaluation (Ast_prov >= Ast_req)
// ============================================================================

export type DemandCheckMode = 'count' | 'spacing' | 'stirrup';

export interface SteelAreaDemand {
  id: string;
  zone: string;
  label: string;
  component: string;
  mode: DemandCheckMode;
  astReq: number;
  unit: 'mm²' | 'mm²/m' | 'mm²/girder';
  ircClause?: string;
  /** Variable keys in the active template that govern Ast_prov */
  diaKey: string;
  countKey?: string;
  spacingKey?: string;
  legs?: number;
  /** Multiplier for count-based checks (e.g. 2 faces) */
  multiplier?: number;
}

export type SteelAreaDemandMap = Record<string, SteelAreaDemand>;

export interface ZoneComplianceResult {
  id: string;
  zone: string;
  label: string;
  component: string;
  unit: string;
  astReq: number;
  astProv: number;
  marginPct: number;
  status: 'PASS' | 'DEFICIT';
  barSummary: string;
  ircClause?: string;
}

/**
 * Evaluates live Ast_prov >= Ast_req across all active FEA zones.
 * Never masks an under-reinforced selection as PASS.
 */
export function evaluateTemplateCompliance(
  activeVars: Record<string, number>,
  demands: SteelAreaDemandMap
): ZoneComplianceResult[] {
  const results: ZoneComplianceResult[] = [];

  for (const demand of Object.values(demands)) {
    const dia = activeVars[demand.diaKey] ?? 0;
    const aBar = dia > 0 ? barAreaMm2(dia) : 0;
    let astProv = 0;
    let barSummary = '';

    if (demand.mode === 'count') {
      const count = (demand.countKey ? activeVars[demand.countKey] : 0) ?? 0;
      const mult = demand.multiplier ?? 1;
      astProv = count * mult * aBar;
      barSummary = `${count * mult}-Ø${dia}`;
    } else if (demand.mode === 'spacing') {
      const sp = (demand.spacingKey ? activeVars[demand.spacingKey] : 0) ?? 0;
      astProv = sp > 0 ? (aBar * 1000) / sp : 0;
      barSummary = `Ø${dia}@${sp}`;
    } else if (demand.mode === 'stirrup') {
      const sp = (demand.spacingKey ? activeVars[demand.spacingKey] : 0) ?? 0;
      const legs = demand.legs ?? 4;
      astProv = sp > 0 ? (legs * aBar * 1000) / sp : 0;
      barSummary = `${legs}L-Ø${dia}@${sp}`;
    }

    const req = Math.max(0, demand.astReq);
    const provRounded = Number(astProv.toFixed(1));
    const reqRounded = Number(req.toFixed(1));
    const marginPct = req > 0 ? Number((((astProv - req) / req) * 100).toFixed(1)) : 0;
    const status: 'PASS' | 'DEFICIT' = astProv + 1e-3 >= req ? 'PASS' : 'DEFICIT';

    results.push({
      id: demand.id,
      zone: demand.zone,
      label: demand.label,
      component: demand.component,
      unit: demand.unit,
      astReq: reqRounded,
      astProv: provRounded,
      marginPct,
      status,
      barSummary,
      ircClause: demand.ircClause,
    });
  }

  return results;
}
