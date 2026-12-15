import { BarMarkId, GirderDrawingParams } from './girderParams';

export interface DerivedLongitudinalMetrics {
  x0: number;
  x1EndBlock: number; // 2300
  x2FlareEnd: number; // 4300
  x3TransEnd: number; // 5300
  halfGirderLength: number; // 19750
  fullGirderLength: number; // 39500
  zone3Plus4: number; // 15450
  lapStart: number; // 3700 (4300 - 600)
  lapEnd: number; // 4900 (4300 + 600)
}

export interface CrossSectionProfile {
  x: number;
  sectionCode: 'A' | 'B' | 'C' | 'D';
  isSolidEndBlock: boolean;
  flareRatio: number; // 0 = solid end block (A-A), 0..1 = tapering flare (B-B), 1 = full I-section (C-C, D-D)
  totalDepth: number;
  topFlangeWidth: number;
  topFlangeEdgeDepth: number;
  topFlangeHaunchDepth: number;
  currentWebThickness: number;
  bottomFlangeWidth: number;
  bottomFlangeEdgeDepth: number;
  bottomFlangeHaunchDepth: number;
  clearCover: number;
  // Polygon vertices (x from -width/2 to +width/2, y from 0 at top of girder to totalDepth at soffit)
  polygonPoints: Array<{ x: number; y: number }>;
}

export interface BBSRow {
  barMark: BarMarkId;
  description: string;
  zoneLabel: string;
  dia: number;
  spacingOrCountLabel: string;
  barsInFullGirder: number;
  cuttingLengthMm: number;
  unitWeightKgPerM: number;
  totalLengthM: number;
  totalWeightKg: number;
}

export interface MeshM1Geometry {
  width: number;
  length: number;
  spacingX: number;
  spacingY: number;
  baysX: number;
  baysY: number;
  legsX: number;
  legsY: number;
  effectiveWidth: number;
  effectiveLength: number;
  singleLayerLengthMm: number;
}

export interface DynamicSheetLayout {
  // True fixed engineering scales in SVG units per mm
  elevScaleX: number; // 0.04 px/mm (1:75 baseline)
  elevScaleY: number; // 0.04 px/mm (1:75 baseline)
  planScaleY: number; // 0.048 px/mm
  sectionScale: number; // 0.128 px/mm (1:25 baseline)
  meshScale: number; // 0.255 px/mm (1:10 baseline)

  // Dynamic column anchors & total SVG sheet dimensions (expands smoothly if girder/sections grow)
  xElevOrigin: number;
  xElevEnd: number;
  yGirderTop: number;
  yWebPlanMid: number;
  yBotPlanMid: number;
  xMeshOrigin: number;
  yMeshOrigin: number;
  xSecCol1: number;
  xSecCol2: number;
  ySecRow1Top: number;
  ySecRow2Top: number;
  xScheduleOrigin: number;
  yTitleBlockTop: number;
  sheetWidth: number;
  sheetHeight: number;
}

export interface CalloutAnchorRequest {
  id: string;
  desiredX: number;
  halfWidth: number;
}

/**
 * Deterministic 1D collision-free horizontal layout solver for bar callout bubbles.
 * Preserves left-to-right ordering and guarantees adjacent bubbles maintain
 * (a.halfWidth + b.halfWidth) clearance while staying within [minX, maxX].
 */
export function resolveNonOverlappingXs(
  items: CalloutAnchorRequest[],
  minX: number,
  maxX: number
): Record<string, number> {
  if (items.length === 0) return {};
  const nodes = items.map((it) => ({
    ...it,
    x: Math.max(minX + it.halfWidth, Math.min(maxX - it.halfWidth, it.desiredX)),
  }));

  // Multi-pass forward/backward relaxation so clusters expand symmetrically around desired anchors
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 1; i < nodes.length; i++) {
      const minAllowed = nodes[i - 1].x + nodes[i - 1].halfWidth + nodes[i].halfWidth;
      if (nodes[i].x < minAllowed) {
        const push = minAllowed - nodes[i].x;
        nodes[i - 1].x -= push * 0.35;
        nodes[i].x += push * 0.65;
      }
    }
    nodes[0].x = Math.max(minX + nodes[0].halfWidth, nodes[0].x);
    for (let i = 1; i < nodes.length; i++) {
      const minAllowed = nodes[i - 1].x + nodes[i - 1].halfWidth + nodes[i].halfWidth;
      if (nodes[i].x < minAllowed) {
        nodes[i].x = minAllowed;
      }
    }
    const last = nodes.length - 1;
    if (nodes[last].x > maxX - nodes[last].halfWidth) {
      nodes[last].x = maxX - nodes[last].halfWidth;
    }
    for (let i = last - 1; i >= 0; i--) {
      const maxAllowed = nodes[i + 1].x - nodes[i + 1].halfWidth - nodes[i].halfWidth;
      if (nodes[i].x > maxAllowed) {
        nodes[i].x = maxAllowed;
      }
    }
  }

  const out: Record<string, number> = {};
  for (const n of nodes) {
    out[n.id] = n.x;
  }
  return out;
}

export function computeDynamicSheetLayout(params: GirderDrawingParams): DynamicSheetLayout {
  const g = params.geometry;
  const m = computeLongitudinalMetrics(params);
  const mesh = computeMeshM1Geometry(params);

  // Fixed true engineering scales — concrete & mesh sizes visibly grow and shrink proportionally!
  const elevScaleX = 0.04;
  const elevScaleY = 0.04;
  const planScaleY = 0.048;
  const sectionScale = 0.125;
  const meshScale = 0.25;

  const xElevOrigin = 225;
  const elevSpanPx = m.halfGirderLength * elevScaleX;
  const xElevEnd = xElevOrigin + elevSpanPx;

  const deckPx = g.deckSlabThickness * elevScaleY;
  const depthPx = g.girderDepth * elevScaleY;
  const yGirderTop = Math.max(204, 184 + deckPx);
  const yElevBottomBlock = yGirderTop + depthPx + 162;

  const halfPlanMaxPx = (Math.max(g.endBlockWidth, g.topFlangeWidth) / 2) * planScaleY;
  const yWebPlanMid = yElevBottomBlock + halfPlanMaxPx + 58;
  const yWebPlanBottomBlock = yWebPlanMid + halfPlanMaxPx + 110;

  const halfBotFlangePx = (g.bottomFlangeWidth / 2) * planScaleY;
  const yBotPlanMid = yWebPlanBottomBlock + halfBotFlangePx + 46;
  const yBotPlanBottomBlock = yBotPlanMid + halfBotFlangePx + 136;

  const xMeshOrigin = 278;
  const extraLeftShift = Math.max(0, yBotPlanBottomBlock - 895);
  const yMeshOrigin = 1192 + extraLeftShift;
  const meshBoxH = mesh.effectiveLength * meshScale;
  const leftColMaxY = yMeshOrigin + meshBoxH + 128;

  // Center Column: Sections A-A, B-B, C-C, D-D
  const secHalfW = Math.max(g.topFlangeWidth, g.bottomFlangeWidth, g.endBlockWidth) * 0.5 * sectionScale;
  const secColHalfSpan = Math.max(158, secHalfW + 95.5);
  const xSecCol1 = Math.max(1252, xElevEnd + 79 + secColHalfSpan);
  const xSecCol2 = xSecCol1 + secColHalfSpan * 2 + 16;

  const eMaxProj = Math.max(
    params.bars.e1.projectionHeight ?? 185,
    params.bars.e2.projectionHeight ?? 185,
    params.bars.e3.projectionHeight ?? 185
  ) * sectionScale;
  const secDepthPx = g.girderDepth * sectionScale;
  const ySecRow1Top = Math.max(176, 132 + eMaxProj);
  const ySecRow2Top = Math.max(776, ySecRow1Top + secDepthPx + 212 + eMaxProj);
  const secColMaxY = ySecRow2Top + secDepthPx + 132;

  // Right Column: Schedule of Beam Reinforcement & Notes
  const xScheduleOrigin = Math.max(1790, xSecCol2 + secColHalfSpan + 42);
  const scheduleWidth = 530;
  const sheetWidth = Math.max(2384, Math.ceil(xScheduleOrigin + scheduleWidth + 64));

  const yTitleBlockTop = Math.max(1520, Math.ceil(Math.max(leftColMaxY, secColMaxY, 1495) + 25));
  const sheetHeight = yTitleBlockTop + 164;

  return {
    elevScaleX,
    elevScaleY,
    planScaleY,
    sectionScale,
    meshScale,
    xElevOrigin,
    xElevEnd,
    yGirderTop,
    yWebPlanMid,
    yBotPlanMid,
    xMeshOrigin,
    yMeshOrigin,
    xSecCol1,
    xSecCol2,
    ySecRow1Top,
    ySecRow2Top,
    xScheduleOrigin,
    yTitleBlockTop,
    sheetWidth,
    sheetHeight,
  };
}

export function computeLongitudinalMetrics(params: GirderDrawingParams): DerivedLongitudinalMetrics {
  const g = params.geometry;
  const x1EndBlock = g.zone1EndBlock;
  const x2FlareEnd = x1EndBlock + g.zone2Flare;
  const x3TransEnd = x2FlareEnd + g.zone3Transition;
  const halfGirderLength = x3TransEnd + g.zone4Midspan;
  const zone3Plus4 = g.zone3Transition + g.zone4Midspan;

  return {
    x0: 0,
    x1EndBlock,
    x2FlareEnd,
    x3TransEnd,
    halfGirderLength,
    fullGirderLength: halfGirderLength * 2,
    zone3Plus4,
    lapStart: Math.max(0, x2FlareEnd - g.lapLeftOfFlareEnd),
    lapEnd: Math.min(halfGirderLength, x2FlareEnd + g.lapRightOfFlareEnd),
  };
}

/**
 * Computes the exact cross-sectional concrete polygon & web thickness at any longitudinal coordinate x (mm from left end).
 */
export function computeCrossSectionAt(
  params: GirderDrawingParams,
  x: number,
  sectionCode: 'A' | 'B' | 'C' | 'D'
): CrossSectionProfile {
  const g = params.geometry;
  const m = computeLongitudinalMetrics(params);

  let flareRatio = 1;
  if (x <= m.x1EndBlock) {
    flareRatio = 0;
  } else if (x < m.x2FlareEnd) {
    flareRatio = (x - m.x1EndBlock) / Math.max(1, g.zone2Flare);
  } else {
    flareRatio = 1;
  }

  const isSolidEndBlock = flareRatio <= 0.02;
  const currentWebThickness =
    g.endBlockWidth - flareRatio * (g.endBlockWidth - g.webThickness);

  const halfTop = g.topFlangeWidth / 2;
  const halfWeb = currentWebThickness / 2;
  const halfBot = g.bottomFlangeWidth / 2;

  // Notice in Elevation: bottom bulb haunch & edge emerge smoothly across Zone 2 (flareRatio 0 -> 1)
  const currentBotHaunch = g.bottomFlangeHaunchDepth * flareRatio;
  const currentBotEdge = g.bottomFlangeEdgeDepth;

  const yTop = 0;
  const yTopEdge = g.topFlangeEdgeDepth;
  const yTopNeck =
    g.topFlangeEdgeDepth +
    g.topFlangeHaunchDepth * (0.35 + 0.65 * flareRatio);
  const yBotStart = g.girderDepth - currentBotEdge - currentBotHaunch;
  const yBotShoulder = g.girderDepth - currentBotEdge;
  const ySoffit = g.girderDepth;

  const polygonPoints: Array<{ x: number; y: number }> = isSolidEndBlock
    ? [
        { x: -halfTop, y: yTop },
        { x: halfTop, y: yTop },
        { x: halfTop, y: yTopEdge },
        { x: halfWeb, y: yTopNeck },
        { x: halfWeb, y: ySoffit },
        { x: -halfWeb, y: ySoffit },
        { x: -halfWeb, y: yTopNeck },
        { x: -halfTop, y: yTopEdge },
      ]
    : [
        { x: -halfTop, y: yTop },
        { x: halfTop, y: yTop },
        { x: halfTop, y: yTopEdge },
        { x: halfWeb, y: yTopNeck },
        { x: halfWeb, y: yBotStart },
        { x: halfBot, y: yBotShoulder },
        { x: halfBot, y: ySoffit },
        { x: -halfBot, y: ySoffit },
        { x: -halfBot, y: yBotShoulder },
        { x: -halfWeb, y: yBotStart },
        { x: -halfWeb, y: yTopNeck },
        { x: -halfTop, y: yTopEdge },
      ];

  return {
    x,
    sectionCode,
    isSolidEndBlock,
    flareRatio,
    totalDepth: g.girderDepth,
    topFlangeWidth: g.topFlangeWidth,
    topFlangeEdgeDepth: g.topFlangeEdgeDepth,
    topFlangeHaunchDepth: yTopNeck - yTopEdge,
    currentWebThickness,
    bottomFlangeWidth: g.bottomFlangeWidth,
    bottomFlangeEdgeDepth: currentBotEdge,
    bottomFlangeHaunchDepth: currentBotHaunch,
    clearCover: g.clearCover,
    polygonPoints,
  };
}

export function computeMeshM1Geometry(params: GirderDrawingParams): MeshM1Geometry {
  const m1 = params.bars.m1;
  const baysX = Math.max(2, Math.round(m1.width / Math.max(10, m1.spacingX)));
  const baysY = Math.max(2, Math.round(m1.length / Math.max(10, m1.spacingY)));
  const effectiveWidth = baysX * m1.spacingX;
  const effectiveLength = baysY * m1.spacingY;
  const legsX = baysX + 1;
  const legsY = baysY + 1;

  // Continuous serpentine bar length in X + Y for one layer:
  const serpentineX = legsX * effectiveLength + baysX * Math.PI * (m1.spacingX / 2);
  const serpentineY = legsY * effectiveWidth + baysY * Math.PI * (m1.spacingY / 2);

  return {
    width: m1.width,
    length: m1.length,
    spacingX: m1.spacingX,
    spacingY: m1.spacingY,
    baysX,
    baysY,
    legsX,
    legsY,
    effectiveWidth,
    effectiveLength,
    singleLayerLengthMm: Math.round(serpentineX + serpentineY),
  };
}

export function unitWeightKgPerMeter(diaMm: number): number {
  return Number(((diaMm * diaMm) / 162.2).toFixed(3));
}

/**
 * Computes the complete live Bar Bending Schedule (BBS) and steel takeoff for the full symmetrical girder (2 * halfGirderLength).
 */
export function computeBarBendingSchedule(params: GirderDrawingParams): BBSRow[] {
  const g = params.geometry;
  const b = params.bars;
  const n = params.notes;
  const m = computeLongitudinalMetrics(params);
  const cover = g.clearCover;

  const fullLen = m.fullGirderLength;
  const stdStirrupH = g.girderDepth - 2 * cover;
  const stdWebStirrupW = g.webThickness - 2 * cover;
  const avgEndStirrupW = (g.endBlockWidth + g.webThickness) / 2 - 2 * cover;

  // Lap allowance for continuous longitudinal bars spanning full girder length (e.g. 12m stock bar length)
  const calcContinuousLength = (spanMm: number, dia: number): number => {
    const laps = Math.max(0, Math.ceil(spanMm / 12000) - 1);
    return Math.round(spanMm + laps * n.lapMultiplier * dia + 2 * n.anchorageMultiplier * dia * 0.25);
  };

  // Count of spaced bars across BOTH symmetrical halves of the girder:
  const countInHalfZones = (zoneLenMm: number, spacingMm: number): number =>
    2 * (Math.floor(zoneLenMm / Math.max(1, spacingMm)) + 1);

  const meshGeom = computeMeshM1Geometry(params);

  const rows: Array<Omit<BBSRow, 'unitWeightKgPerM' | 'totalLengthM' | 'totalWeightKg'>> = [
    {
      barMark: 'a1',
      description: `${b.a1.legs}L ${b.a1.dia}Φ Web Stirrup`,
      zoneLabel: `Midspan Zone (${g.zone4Midspan} mm × 2)`,
      dia: b.a1.dia,
      spacingOrCountLabel: `${b.a1.legs}L @ ${b.a1.spacing} C/C`,
      barsInFullGirder: 2 * Math.floor((g.zone4Midspan * 2) / Math.max(1, b.a1.spacing)) / 2 + 1,
      cuttingLengthMm: Math.round(2 * (stdStirrupH + stdWebStirrupW) + 20 * b.a1.dia),
    },
    {
      barMark: 'a2',
      description: `${b.a2.legs}L ${b.a2.dia}Φ Varying Web Stirrup`,
      zoneLabel: `Transition Zone (${g.zone3Transition} mm × 2)`,
      dia: b.a2.dia,
      spacingOrCountLabel: `${b.a2.legs}L @ ${b.a2.spacing} C/C`,
      barsInFullGirder: countInHalfZones(g.zone3Transition, b.a2.spacing),
      cuttingLengthMm: Math.round(2 * (stdStirrupH + stdWebStirrupW) + 24 * b.a2.dia),
    },
    {
      barMark: 'a3',
      description: `${b.a3.legs}L ${b.a3.dia}Φ End/Flare Multi-Leg Stirrup`,
      zoneLabel: `End + Flare (${g.zone1EndBlock + g.zone2Flare} mm × 2)`,
      dia: b.a3.dia,
      spacingOrCountLabel: `${b.a3.legs}L @ ${b.a3.spacing} C/C`,
      barsInFullGirder: countInHalfZones(g.zone1EndBlock + g.zone2Flare, b.a3.spacing),
      cuttingLengthMm: Math.round(b.a3.legs * stdStirrupH + 4 * avgEndStirrupW + 32 * b.a3.dia),
    },
    {
      barMark: 'b1',
      description: 'Top Flange Top Longitudinal Bars',
      zoneLabel: 'Full Girder Length',
      dia: b.b1.dia,
      spacingOrCountLabel: `${b.b1.nos} NOS`,
      barsInFullGirder: b.b1.nos,
      cuttingLengthMm: calcContinuousLength(fullLen - 2 * cover, b.b1.dia),
    },
    {
      barMark: 'c1',
      description: 'Top Flange Soffit Longitudinal Bars',
      zoneLabel: 'Full Girder Length (Both Overhangs)',
      dia: b.c1.dia,
      spacingOrCountLabel: `${b.c1.groups}X${b.c1.nosPerGroup} NOS`,
      barsInFullGirder: b.c1.groups * b.c1.nosPerGroup,
      cuttingLengthMm: calcContinuousLength(fullLen - 2 * cover, b.c1.dia),
    },
    {
      barMark: 'd1',
      description: 'Top Flange Transverse Stirrup (Midspan)',
      zoneLabel: `Zone L4 (${g.zone4Midspan} mm × 2)`,
      dia: b.d1.dia,
      spacingOrCountLabel: `${b.d1.spacing} C/C`,
      barsInFullGirder: Math.floor((g.zone4Midspan * 2) / Math.max(1, b.d1.spacing)) + 1,
      cuttingLengthMm: Math.round(
        (g.topFlangeWidth - 2 * cover) + 2 * (g.topFlangeEdgeDepth - cover) + 2 * b.d1.hookLength
      ),
    },
    {
      barMark: 'd2',
      description: 'Top Flange Transverse Stirrup (Transition)',
      zoneLabel: `Zone L3 (${g.zone3Transition} mm × 2)`,
      dia: b.d2.dia,
      spacingOrCountLabel: `${b.d2.spacing} C/C`,
      barsInFullGirder: countInHalfZones(g.zone3Transition, b.d2.spacing),
      cuttingLengthMm: Math.round(
        (g.topFlangeWidth - 2 * cover) + 2 * (g.topFlangeEdgeDepth - cover) + 2 * b.d2.hookLength
      ),
    },
    {
      barMark: 'd3',
      description: 'Top Flange Transverse Stirrup (End/Flare)',
      zoneLabel: `Zones L1+L2 (${g.zone1EndBlock + g.zone2Flare} mm × 2)`,
      dia: b.d3.dia,
      spacingOrCountLabel: `${b.d3.spacing} C/C`,
      barsInFullGirder: countInHalfZones(g.zone1EndBlock + g.zone2Flare, b.d3.spacing),
      cuttingLengthMm: Math.round(
        (g.topFlangeWidth - 2 * cover) + 2 * (g.topFlangeEdgeDepth - cover) + 2 * b.d3.hookLength
      ),
    },
    {
      barMark: 'e1',
      description: 'Deck Shear Connector Loop (Midspan)',
      zoneLabel: `Zone L4 (${g.zone4Midspan} mm × 2)`,
      dia: b.e1.dia,
      spacingOrCountLabel: `${b.e1.spacing} C/C`,
      barsInFullGirder: Math.floor((g.zone4Midspan * 2) / Math.max(1, b.e1.spacing)) + 1,
      cuttingLengthMm: Math.round(
        (g.topFlangeWidth * 0.58) +
          2 * ((b.e1.projectionHeight ?? 185) + g.topFlangeEdgeDepth + g.topFlangeHaunchDepth) +
          2 * b.e1.hookLength
      ),
    },
    {
      barMark: 'e2',
      description: 'Deck Shear Connector Loop (Transition)',
      zoneLabel: `Zone L3 (${g.zone3Transition} mm × 2)`,
      dia: b.e2.dia,
      spacingOrCountLabel: `${b.e2.spacing} C/C`,
      barsInFullGirder: countInHalfZones(g.zone3Transition, b.e2.spacing),
      cuttingLengthMm: Math.round(
        (g.topFlangeWidth * 0.58) +
          2 * ((b.e2.projectionHeight ?? 185) + g.topFlangeEdgeDepth + g.topFlangeHaunchDepth) +
          2 * b.e2.hookLength
      ),
    },
    {
      barMark: 'e3',
      description: 'Deck Shear Connector Loop (End/Flare)',
      zoneLabel: `Zones L1+L2 (${g.zone1EndBlock + g.zone2Flare} mm × 2)`,
      dia: b.e3.dia,
      spacingOrCountLabel: `${b.e3.spacing} C/C`,
      barsInFullGirder: countInHalfZones(g.zone1EndBlock + g.zone2Flare, b.e3.spacing),
      cuttingLengthMm: Math.round(
        (g.topFlangeWidth * 0.58) +
          2 * ((b.e3.projectionHeight ?? 185) + g.topFlangeEdgeDepth + g.topFlangeHaunchDepth) +
          2 * b.e3.hookLength
      ),
    },
    {
      barMark: 'g1',
      description: 'Bottom Flange Main Soffit Longitudinal Bars',
      zoneLabel: 'Full Girder Length',
      dia: b.g1.dia,
      spacingOrCountLabel: `${b.g1.nos} NOS.`,
      barsInFullGirder: b.g1.nos,
      cuttingLengthMm: calcContinuousLength(fullLen - 2 * cover, b.g1.dia),
    },
    {
      barMark: 'h1',
      description: 'End-Block Outer Face Cranked Web Bars (Both Ends)',
      zoneLabel: `End + Flare + ${b.h1.crankLapLength ?? 600} mm Lap (× 2 Ends)`,
      dia: b.h1.dia,
      spacingOrCountLabel: `${b.h1.groups}X${b.h1.nosPerGroup} NOS (EQ. SPACE)`,
      barsInFullGirder: 2 * b.h1.groups * b.h1.nosPerGroup,
      cuttingLengthMm: Math.round(
        (g.zone1EndBlock - cover) +
          Math.hypot(g.zone2Flare, (g.endBlockWidth - g.webThickness) / 2) +
          (b.h1.crankLapLength ?? g.lapRightOfFlareEnd) +
          n.anchorageMultiplier * b.h1.dia * 0.4
      ),
    },
    {
      barMark: 'i1',
      description: 'Continuous Inner / Web Face Longitudinal Bars',
      zoneLabel: 'Full Girder Web Length',
      dia: b.i1.dia,
      spacingOrCountLabel: `${b.i1.groups}X${b.i1.nosPerGroup} NOS (EQ. SPACE)`,
      barsInFullGirder: b.i1.groups * b.i1.nosPerGroup,
      cuttingLengthMm: calcContinuousLength(fullLen - 2 * cover, b.i1.dia),
    },
    {
      barMark: 'j1',
      description: `Bottom Bulb Stirrup (Alt. w/ ${b.j1.altWith ?? 'a1'})`,
      zoneLabel: `Zone L4 (${g.zone4Midspan} mm × 2)`,
      dia: b.j1.dia,
      spacingOrCountLabel: `${b.j1.spacing} C/C ALT. (${b.j1.altWith ?? 'a1'})`,
      barsInFullGirder: Math.floor((g.zone4Midspan * 2) / Math.max(1, b.j1.spacing)) + 1,
      cuttingLengthMm: Math.round(
        (g.bottomFlangeWidth - 2 * cover) +
          2 * (g.bottomFlangeEdgeDepth - cover) +
          2 * Math.hypot((g.bottomFlangeWidth - g.webThickness) / 2, g.bottomFlangeHaunchDepth) +
          2 * b.j1.hookLength
      ),
    },
    {
      barMark: 'j2',
      description: `Bottom Bulb Stirrup (Alt. w/ ${b.j2.altWith ?? 'a2'})`,
      zoneLabel: `Zone L3 (${g.zone3Transition} mm × 2)`,
      dia: b.j2.dia,
      spacingOrCountLabel: `${b.j2.spacing} C/C ALT. (${b.j2.altWith ?? 'a2'})`,
      barsInFullGirder: countInHalfZones(g.zone3Transition, b.j2.spacing),
      cuttingLengthMm: Math.round(
        (g.bottomFlangeWidth - 2 * cover) +
          2 * (g.bottomFlangeEdgeDepth - cover) +
          2 * Math.hypot((g.bottomFlangeWidth - g.webThickness) / 2, g.bottomFlangeHaunchDepth) +
          2 * b.j2.hookLength
      ),
    },
    {
      barMark: 'j3',
      description: `Bottom Bulb Flare Stirrup (Alt. w/ ${b.j3.altWith ?? 'a3'})`,
      zoneLabel: `Zone L2 Flare (${g.zone2Flare} mm × 2)`,
      dia: b.j3.dia,
      spacingOrCountLabel: `${b.j3.spacing} C/C ALT. (${b.j3.altWith ?? 'a3'})`,
      barsInFullGirder: countInHalfZones(g.zone2Flare, b.j3.spacing),
      cuttingLengthMm: Math.round(
        (g.bottomFlangeWidth - 2 * cover) +
          2 * (g.bottomFlangeEdgeDepth - cover) +
          2 * Math.hypot((g.bottomFlangeWidth - g.webThickness) / 2, g.bottomFlangeHaunchDepth * 0.6) +
          2 * b.j3.hookLength
      ),
    },
    {
      barMark: 'k1',
      description: 'Bottom Bulb Haunch Longitudinal Bars',
      zoneLabel: `Central Bulb Span + ${g.lapLeftOfFlareEnd} mm Lap`,
      dia: b.k1.dia,
      spacingOrCountLabel: `${b.k1.groups}X${b.k1.nosPerGroup} NOS.`,
      barsInFullGirder: b.k1.groups * b.k1.nosPerGroup,
      cuttingLengthMm: calcContinuousLength(
        2 * (m.zone3Plus4 + g.lapLeftOfFlareEnd),
        b.k1.dia
      ),
    },
    {
      barMark: 'k1a',
      description: 'End Block Lower Side Longitudinal Bars (Both Ends)',
      zoneLabel: `End + Flare + ${g.lapRightOfFlareEnd} mm Lap (× 2 Ends)`,
      dia: b.k1a.dia,
      spacingOrCountLabel: `${b.k1a.groups}X${b.k1a.nosPerGroup} NOS.`,
      barsInFullGirder: 2 * b.k1a.groups * b.k1a.nosPerGroup,
      cuttingLengthMm: Math.round(
        g.zone1EndBlock + g.zone2Flare + g.lapRightOfFlareEnd - cover
      ),
    },
    {
      barMark: 'm1',
      description: `Bearing Mesh Type 'm1' (${b.m1.layers} Layers × 2 Bearings)`,
      zoneLabel: `${meshGeom.effectiveWidth}×${meshGeom.effectiveLength} @ ${b.m1.spacingX} C/C`,
      dia: b.m1.dia,
      spacingOrCountLabel: `${b.m1.layers} LAYERS / BEARING`,
      barsInFullGirder: b.m1.layers * 2,
      cuttingLengthMm: meshGeom.singleLayerLengthMm,
    },
  ];

  return rows.map((row) => {
    const unitW = unitWeightKgPerMeter(row.dia);
    const totalLengthM = Number(((row.barsInFullGirder * row.cuttingLengthMm) / 1000).toFixed(2));
    const totalWeightKg = Number((totalLengthM * unitW).toFixed(2));
    return {
      ...row,
      barsInFullGirder: Math.round(row.barsInFullGirder),
      unitWeightKgPerM: unitW,
      totalLengthM,
      totalWeightKg,
    };
  });
}
