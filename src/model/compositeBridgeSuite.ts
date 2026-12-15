/**
 * Complete 15-Sheet Parametric Composite Steel Plate Girder Bridge Suite
 *
 * Built from all 15 reference DXFs in Composite Steel Grider.zip:
 *   Sh-01: GAD Elevation (01_GAD_COMPOSITE_BRIDGE)
 *   Sh-02: Deck Slab Reinforcement (01_DECK_SLAB_COMPOSITE)
 *   Sh-03: GAD Section 1 / Section 4-4 (02_GAD_SECTION1_COMPOSITE)
 *   Sh-04: Top Plan of Proposed Bridge (04_TOP_PLAN_COMPOSITE_BRIDGE)
 *   Sh-05: Foundation Plan of Composite Bridge (05_FOUNDATION_PLAN_COMPOSITE_BRIDGE)
 *   Sh-06..Sh-10: Str. Det. of Pile, Cap & Abutment (Sh-1 to Sh-5)
 *   Sh-11..Sh-15: Str. Det. of Pile, Cap & Pier (Sh-1 to Sh-5)
 *
 * Single-source-of-truth variables drive all 15 SVG sheets, live IS:2502 BBS,
 * Reference Compare (15 vector PDFs + PNGs), AI variable patches, Design Line v2
 * FEA handover auto-mapping, and native AutoCAD AutoLISP (.LSP) generation.
 */

export type CompositeSheetId =
  | 'csb-gad'
  | 'csb-deck'
  | 'csb-sec1'
  | 'csb-plan'
  | 'csb-fnd-plan'
  | 'csb-abt-1'
  | 'csb-abt-2'
  | 'csb-abt-3'
  | 'csb-abt-4'
  | 'csb-abt-5'
  | 'csb-pier-1'
  | 'csb-pier-2'
  | 'csb-pier-3'
  | 'csb-pier-4'
  | 'csb-pier-5';

export interface CompositeSheetMeta {
  id: CompositeSheetId;
  sheetNumber: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  scaleSummary: string;
  category: 'GAD' | 'Deck & Superstructure' | 'Foundation' | 'Abutment' | 'Pier';
  refPdfPath: string;
  refImagePath: string;
  lispCommand: string;
}

export const COMPOSITE_SHEETS_CATALOG: CompositeSheetMeta[] = [
  {
    id: 'csb-gad',
    sheetNumber: '01',
    shortLabel: 'GAD Elevation',
    title: 'GENERAL ARRANGEMENT OF COMPOSITE BRIDGE',
    subtitle: 'Longitudinal Elevation, Steel Plate Girders, Piers, Abutments, Piles & Levels',
    scaleSummary: 'SCALE 1:150',
    category: 'GAD',
    refPdfPath: '/assets/composite/01_GAD_COMPOSITE_BRIDGE.pdf',
    refImagePath: '/assets/composite/refs/01_GAD_COMPOSITE_BRIDGE.png',
    lispCommand: 'CSBGAD',
  },
  {
    id: 'csb-deck',
    sheetNumber: '02',
    shortLabel: 'Deck Slab Reinf',
    title: 'REINFORCEMENT DETAILS OF COMPOSITE DECK SLAB',
    subtitle: 'Section A-A, Half Top/Bottom Plan, Sections B-B & C-C, Crash Barrier & Schedule',
    scaleSummary: 'SCALE 1:75 / 1:50 / 1:25',
    category: 'Deck & Superstructure',
    refPdfPath: '/assets/composite/01_DECK_SLAB_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/01_DECK_SLAB_COMPOSITE.png',
    lispCommand: 'CSBDECK',
  },
  {
    id: 'csb-sec1',
    sheetNumber: '03',
    shortLabel: 'GAD Section 1',
    title: 'GENERAL ARRANGEMENT AT SECTION 1 (SECTION 4-4)',
    subtitle: 'Transverse Cross-Section: Steel Plate Girders, Deck, Wall Abutment & 1.2m Piles',
    scaleSummary: 'SCALE 1:100',
    category: 'GAD',
    refPdfPath: '/assets/composite/02_GAD_SECTION1_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/02_GAD_SECTION1_COMPOSITE.png',
    lispCommand: 'CSBSEC1',
  },
  {
    id: 'csb-plan',
    sheetNumber: '04',
    shortLabel: 'Top Plan',
    title: 'TOP PLAN OF PROPOSED COMPOSITE BRIDGE',
    subtitle: 'Full Bridge Deck Plan, Carriageways, Median, Expansion Joints & Approach Slabs',
    scaleSummary: 'SCALE 1:250',
    category: 'GAD',
    refPdfPath: '/assets/composite/04_TOP_PLAN_COMPOSITE_BRIDGE.pdf',
    refImagePath: '/assets/composite/refs/04_TOP_PLAN_COMPOSITE_BRIDGE.png',
    lispCommand: 'CSBPLAN',
  },
  {
    id: 'csb-fnd-plan',
    sheetNumber: '05',
    shortLabel: 'Foundation Plan',
    title: 'FOUNDATION PLAN OF COMPOSITE BRIDGE',
    subtitle: 'Pile Cap Layout (PG1–PG4), 1.2m Dia Bored Pile Grid @ 3.0D c/c & Jack Locations',
    scaleSummary: 'SCALE 1:200',
    category: 'Foundation',
    refPdfPath: '/assets/composite/05_FOUNDATION_PLAN_COMPOSITE_BRIDGE.pdf',
    refImagePath: '/assets/composite/refs/05_FOUNDATION_PLAN_COMPOSITE_BRIDGE.png',
    lispCommand: 'CSBFND',
  },
  {
    id: 'csb-abt-1',
    sheetNumber: '06',
    shortLabel: 'Abutment Sh-1',
    title: 'STR. DET. OF PILE, CAP & ABUTMENT (SH-1)',
    subtitle: 'Abutment Plan, Return Wall Junction Details & Stem Reinforcement',
    scaleSummary: 'SCALE 1:75',
    category: 'Abutment',
    refPdfPath: '/assets/composite/06_ABUTMENT_SH1_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/06_ABUTMENT_SH1_COMPOSITE.png',
    lispCommand: 'CSBABT1',
  },
  {
    id: 'csb-abt-2',
    sheetNumber: '07',
    shortLabel: 'Abutment Sh-2',
    title: 'STR. DET. OF PILE, CAP & ABUTMENT (SH-2)',
    subtitle: 'Elevation Along L-L Axis, 1.2m Dia Bored Piles & Abutment Pile Cap Reinf.',
    scaleSummary: 'SCALE 1:75',
    category: 'Abutment',
    refPdfPath: '/assets/composite/08_ABUTMENT_SH2_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/08_ABUTMENT_SH2_COMPOSITE.png',
    lispCommand: 'CSBABT2',
  },
  {
    id: 'csb-abt-3',
    sheetNumber: '08',
    shortLabel: 'Abutment Sh-3',
    title: 'STR. DET. OF PILE, CAP & ABUTMENT (SH-3)',
    subtitle: 'Plan at Top of Pile Cap (PG3) & Longitudinal Elevation Along L-L Axis',
    scaleSummary: 'SCALE 1:100',
    category: 'Abutment',
    refPdfPath: '/assets/composite/09_ABUTMENT_SH3_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/09_ABUTMENT_SH3_COMPOSITE.png',
    lispCommand: 'CSBABT3',
  },
  {
    id: 'csb-abt-4',
    sheetNumber: '09',
    shortLabel: 'Abutment Sh-4',
    title: 'STR. DET. OF PILE, CAP & ABUTMENT (SH-4)',
    subtitle: 'Elevation Along T-T Axis, Wall Type Abutment & Pile Cap Transverse Reinf.',
    scaleSummary: 'SCALE 1:75 / 1:100',
    category: 'Abutment',
    refPdfPath: '/assets/composite/10_ABUTMENT_SH4_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/10_ABUTMENT_SH4_COMPOSITE.png',
    lispCommand: 'CSBABT4',
  },
  {
    id: 'csb-abt-5',
    sheetNumber: '10',
    shortLabel: 'Abutment Sh-5',
    title: 'STR. DET. OF PILE, CAP & ABUTMENT (SH-5)',
    subtitle: 'Dirt Wall, Abutment Cap, Pedestal Bursting Mesh & Bearing Seat Details',
    scaleSummary: 'SCALE 1:25 / 1:20',
    category: 'Abutment',
    refPdfPath: '/assets/composite/11_ABUTMENT_SH5_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/11_ABUTMENT_SH5_COMPOSITE.png',
    lispCommand: 'CSBABT5',
  },
  {
    id: 'csb-pier-1',
    sheetNumber: '11',
    shortLabel: 'Pier Sh-1',
    title: 'STR. DET. OF PILE, CAP & PIER (SH-1)',
    subtitle: 'Pile Cap (PG2) Plan, 1.2m Dia Bored Piles & Elevation Along L-L Axis',
    scaleSummary: 'SCALE 1:75',
    category: 'Pier',
    refPdfPath: '/assets/composite/12_PIER_SH1_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/12_PIER_SH1_COMPOSITE.png',
    lispCommand: 'CSBPR1',
  },
  {
    id: 'csb-pier-2',
    sheetNumber: '12',
    shortLabel: 'Pier Sh-2',
    title: 'STR. DET. OF PILE, CAP & PIER (SH-2)',
    subtitle: 'Reinforcement Details of Wall Type Pier in Plan & Pile Cap Starters',
    scaleSummary: 'SCALE 1:75',
    category: 'Pier',
    refPdfPath: '/assets/composite/13_PIER_SH2_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/13_PIER_SH2_COMPOSITE.png',
    lispCommand: 'CSBPR2',
  },
  {
    id: 'csb-pier-3',
    sheetNumber: '13',
    shortLabel: 'Pier Sh-3',
    title: 'STR. DET. OF PILE, CAP & PIER (SH-3)',
    subtitle: 'Plan Showing Pier Cap, R/F Details of Pier Cap & Bearing Pedestal Mesh',
    scaleSummary: 'SCALE 1:50 / 1:25 / 1:20',
    category: 'Pier',
    refPdfPath: '/assets/composite/14_PIER_SH3_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/14_PIER_SH3_COMPOSITE.png',
    lispCommand: 'CSBPR3',
  },
  {
    id: 'csb-pier-4',
    sheetNumber: '14',
    shortLabel: 'Pier Sh-4',
    title: 'STR. DET. OF PILE, CAP & PIER (SH-4)',
    subtitle: 'Pile Cap (PG4), Elevation Along L-L Axis & Wall Type Pier Reinforcement',
    scaleSummary: 'SCALE 1:100 / 1:75',
    category: 'Pier',
    refPdfPath: '/assets/composite/15_PIER_SH4_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/15_PIER_SH4_COMPOSITE.png',
    lispCommand: 'CSBPR4',
  },
  {
    id: 'csb-pier-5',
    sheetNumber: '15',
    shortLabel: 'Pier Sh-5',
    title: 'STR. DET. OF PILE, CAP & PIER (SH-5)',
    subtitle: 'Elevation Along L-L & T-T Axes — Wall Type Pier & Pile Cap Section',
    scaleSummary: 'SCALE 1:75',
    category: 'Pier',
    refPdfPath: '/assets/composite/16_PIER_SH5_COMPOSITE.pdf',
    refImagePath: '/assets/composite/refs/16_PIER_SH5_COMPOSITE.png',
    lispCommand: 'CSBPR5',
  },
];

// ============================================================================
// Single Source of Truth — Unified Composite Steel Girder Bridge Variables
// ============================================================================

export interface CompositeCommonVariables {
  // Superstructure & Steel Plate Girder (mm / nos)
  numSpans: number;
  spanLength: number;
  effectiveSpan: number;
  deckWidth: number;
  carriagewayWidth: number;
  crashBarrierWidth: number;
  crashBarrierHeight: number;
  deckSlabThickness: number;
  haunchDepth: number;
  wearingCoatThickness: number;
  numGirders: number;
  girderSpacing: number;
  steelWebDepth: number;
  steelWebThick: number;
  steelTopFlangeW: number;
  steelTopFlangeT: number;
  steelBotFlangeW: number;
  steelBotFlangeT: number;
  clearCoverSuper: number;

  // Vertical Levels (metres)
  frlM: number;
  hflM: number;
  lwlM: number;
  bedLevelM: number;
  scourLevelM: number;
  foundingLevelM: number;

  // Wall-Type Abutment & Dirt Wall (mm)
  abutStemThick: number;
  abutStemHeight: number;
  abutCapDepth: number;
  dirtWallThick: number;
  dirtWallHeight: number;
  returnWallLength: number;
  approachSlabLength: number;
  approachSlabThick: number;

  // Wall-Type Pier & Pier Cap (mm)
  pierWallThick: number;
  pierWallLength: number;
  pierShaftHeight: number;
  pierCapWidthLong: number;
  pierCapLengthTrans: number;
  pierCapDepth: number;
  pedestalWidth: number;
  pedestalLength: number;
  pedestalHeight: number;

  // Pile Cap & 1.2m Dia Bored Piles (mm / nos)
  pileDia: number;
  pileLength: number;
  pileEmbedment: number;
  pilesLong: number;
  pilesTrans: number;
  pileCapOverhang: number;
  pileCapDepth: number;
  clearCoverFound: number;

  // Rebar Variables (mm dia / mm c/c / nos)
  deckTopDia: number;
  deckTopSpacing: number;
  deckBotDia: number;
  deckBotSpacing: number;
  deckDistDia: number;
  deckDistSpacing: number;
  haunchBarDia: number;
  haunchBarSpacing: number;
  cbLoopDia: number;
  cbLoopSpacing: number;

  abutMainDia: number;
  abutMainSpacing: number;
  abutDistDia: number;
  abutDistSpacing: number;
  dirtWallDia: number;
  dirtWallSpacing: number;

  pierVertDia: number;
  pierVertSpacing: number;
  pierHoopDia: number;
  pierHoopSpacing: number;
  pierCapMainDia: number;
  pierCapMainCount: number;
  pierCapStirrupDia: number;
  pierCapStirrupSpacing: number;

  pileCapBotDia: number;
  pileCapBotSpacing: number;
  pileCapTopDia: number;
  pileCapTopSpacing: number;
  pileMainDia: number;
  pileMainCount: number;
  pileHelicalDia: number;
  pileHelicalPitch: number;

  // Materials & Title Block Metadata
  concreteGradeDeck: string;
  concreteGradeSub: string;
  steelGradeRebar: string;
  steelGradeGirder: string;
  seismicZone: string;
  projectName: string;
  drawingNoPrefix: string;
}

export const DEFAULT_COMPOSITE_SUITE: CompositeCommonVariables = {
  numSpans: 3,
  spanLength: 25000,
  effectiveSpan: 24200,
  deckWidth: 12000,
  carriagewayWidth: 11000,
  crashBarrierWidth: 500,
  crashBarrierHeight: 1075,
  deckSlabThickness: 250,
  haunchDepth: 100,
  wearingCoatThickness: 65,
  numGirders: 4,
  girderSpacing: 3000,
  steelWebDepth: 1600,
  steelWebThick: 16,
  steelTopFlangeW: 470,
  steelTopFlangeT: 25,
  steelBotFlangeW: 680,
  steelBotFlangeT: 32,
  clearCoverSuper: 40,

  frlM: 109.5,
  hflM: 104.0,
  lwlM: 101.0,
  bedLevelM: 101.5,
  scourLevelM: 98.0,
  foundingLevelM: 83.0,

  abutStemThick: 1000,
  abutStemHeight: 5500,
  abutCapDepth: 900,
  dirtWallThick: 350,
  dirtWallHeight: 1950,
  returnWallLength: 4000,
  approachSlabLength: 3500,
  approachSlabThick: 300,

  pierWallThick: 1200,
  pierWallLength: 8200,
  pierShaftHeight: 6200,
  pierCapWidthLong: 2200,
  pierCapLengthTrans: 10800,
  pierCapDepth: 1400,
  pedestalWidth: 850,
  pedestalLength: 750,
  pedestalHeight: 250,

  pileDia: 1200,
  pileLength: 18000,
  pileEmbedment: 75,
  pilesLong: 2,
  pilesTrans: 4,
  pileCapOverhang: 150,
  pileCapDepth: 1800,
  clearCoverFound: 75,

  deckTopDia: 12,
  deckTopSpacing: 110,
  deckBotDia: 12,
  deckBotSpacing: 110,
  deckDistDia: 10,
  deckDistSpacing: 200,
  haunchBarDia: 8,
  haunchBarSpacing: 200,
  cbLoopDia: 12,
  cbLoopSpacing: 150,

  abutMainDia: 20,
  abutMainSpacing: 150,
  abutDistDia: 12,
  abutDistSpacing: 150,
  dirtWallDia: 16,
  dirtWallSpacing: 150,

  pierVertDia: 25,
  pierVertSpacing: 150,
  pierHoopDia: 12,
  pierHoopSpacing: 125,
  pierCapMainDia: 25,
  pierCapMainCount: 16,
  pierCapStirrupDia: 12,
  pierCapStirrupSpacing: 125,

  pileCapBotDia: 25,
  pileCapBotSpacing: 125,
  pileCapTopDia: 16,
  pileCapTopSpacing: 150,
  pileMainDia: 25,
  pileMainCount: 18,
  pileHelicalDia: 10,
  pileHelicalPitch: 150,

  concreteGradeDeck: 'M40',
  concreteGradeSub: 'M35',
  steelGradeRebar: 'Fe500D',
  steelGradeGirder: 'E350',
  seismicZone: 'ZONE-IV',
  projectName: 'COMPOSITE STEEL PLATE GIRDER BRIDGE (IRC:22 / IRC:24 / IRC:112)',
  drawingNoPrefix: 'AAKLAN/CSB',
};

export interface CompositeDerivedMetrics {
  totalBridgeLengthMm: number;
  overhangWidthMm: number;
  totalSuperDepthMm: number;
  pilePitchMm: number;
  pileCapWidthLongMm: number;
  pileCapLengthTransMm: number;
  pilesPerSupport: number;
  totalSupports: number;
  totalPilesBridge: number;
}

export function computeCompositeDerivedMetrics(v: CompositeCommonVariables): CompositeDerivedMetrics {
  const totalBridgeLengthMm = v.numSpans * v.spanLength;
  const overhangWidthMm = Math.max(
    600,
    Math.round((v.deckWidth - Math.max(1, v.numGirders - 1) * v.girderSpacing) / 2)
  );
  const totalSuperDepthMm =
    v.deckSlabThickness + v.haunchDepth + v.steelTopFlangeT + v.steelWebDepth + v.steelBotFlangeT;
  const pilePitchMm = Math.round(3.0 * v.pileDia);
  const pileCapWidthLongMm =
    Math.max(1, v.pilesLong - 1) * pilePitchMm + v.pileDia + 2 * v.pileCapOverhang;
  const pileCapLengthTransMm =
    Math.max(1, v.pilesTrans - 1) * pilePitchMm + v.pileDia + 2 * v.pileCapOverhang;
  const pilesPerSupport = v.pilesLong * v.pilesTrans;
  const totalSupports = v.numSpans + 1;
  const totalPilesBridge = pilesPerSupport * totalSupports;

  return {
    totalBridgeLengthMm,
    overhangWidthMm,
    totalSuperDepthMm,
    pilePitchMm,
    pileCapWidthLongMm,
    pileCapLengthTransMm,
    pilesPerSupport,
    totalSupports,
    totalPilesBridge,
  };
}

// ============================================================================
// Live IS:2502 Bar Bending Schedule (BBS) Takeoff per Sheet
// ============================================================================

export interface CompositeBbsRow {
  barMark: string;
  description: string;
  shapeLabel: string;
  dia: number;
  spacingOrCount: string;
  barsTotal: number;
  cuttingLengthMm: number;
  unitWeightKgPerM: number;
  totalWeightKg: number;
}

function unitWt(dia: number): number {
  return Number(((dia * dia) / 162.2).toFixed(3));
}

function makeRow(
  barMark: string,
  description: string,
  shapeLabel: string,
  dia: number,
  spacingOrCount: string,
  barsTotal: number,
  cuttingLengthMm: number
): CompositeBbsRow {
  const uw = unitWt(dia);
  const w = Number(((barsTotal * (cuttingLengthMm / 1000)) * uw).toFixed(1));
  return {
    barMark,
    description,
    shapeLabel,
    dia,
    spacingOrCount,
    barsTotal,
    cuttingLengthMm: Math.round(cuttingLengthMm),
    unitWeightKgPerM: uw,
    totalWeightKg: w,
  };
}

export function computeCompositeSheetBbs(
  sheetId: CompositeSheetId,
  v: CompositeCommonVariables
): CompositeBbsRow[] {
  const m = computeCompositeDerivedMetrics(v);

  if (sheetId === 'csb-deck') {
    const nTransTop = Math.ceil(v.spanLength / v.deckTopSpacing) + 1;
    const nTransBot = Math.ceil(v.spanLength / v.deckBotSpacing) + 1;
    const nDist = Math.ceil(v.deckWidth / v.deckDistSpacing) + 1;
    const nHaunch = v.numGirders * (Math.ceil(v.spanLength / v.haunchBarSpacing) + 1);
    const nCb = 2 * (Math.ceil(v.spanLength / v.cbLoopSpacing) + 1);
    return [
      makeRow('1', 'Deck Top Transverse Main Bars', 'U-Hooks Both Ends', v.deckTopDia, `@ ${v.deckTopSpacing} c/c`, nTransTop, v.deckWidth - 2 * v.clearCoverSuper + 2 * (v.deckSlabThickness - 2 * v.clearCoverSuper)),
      makeRow('2', 'Deck Bottom Transverse Main Bars', 'U-Hooks Both Ends', v.deckBotDia, `@ ${v.deckBotSpacing} c/c`, nTransBot, v.deckWidth - 2 * v.clearCoverSuper + 2 * (v.deckSlabThickness - 2 * v.clearCoverSuper)),
      makeRow('4', 'Deck Top Longitudinal Distribution', 'Straight + End Hooks', v.deckDistDia, `@ ${v.deckDistSpacing} c/c`, nDist, v.spanLength - 2 * v.clearCoverSuper + 400),
      makeRow('5', 'Deck Bottom Longitudinal Distribution', 'Straight + End Hooks', v.deckDistDia, `@ ${v.deckDistSpacing} c/c`, nDist, v.spanLength - 2 * v.clearCoverSuper + 400),
      makeRow('6', 'Haunch Reinforcement Over Steel Girders', 'Bent Haunch Tie', v.haunchBarDia, `@ ${v.haunchBarSpacing} c/c`, nHaunch, v.steelTopFlangeW + 2 * v.haunchDepth + 600),
      makeRow('15', 'NJ Crash Barrier Closed Loops (Both Sides)', 'Closed NJ Loop', v.cbLoopDia, `@ ${v.cbLoopSpacing} c/c`, nCb, 2 * (v.crashBarrierHeight + v.crashBarrierWidth) + 2 * v.deckSlabThickness),
    ];
  }

  if (sheetId.startsWith('csb-abt')) {
    const nStemVert = 2 * (Math.ceil(v.deckWidth / v.abutMainSpacing) + 1);
    const nStemHorz = 2 * (Math.ceil(v.abutStemHeight / v.abutDistSpacing) + 1);
    const nDirt = 2 * (Math.ceil(v.deckWidth / v.dirtWallSpacing) + 1);
    const nCapBot = Math.ceil(m.pileCapLengthTransMm / v.pileCapBotSpacing) + 1;
    const nCapTop = Math.ceil(m.pileCapLengthTransMm / v.pileCapTopSpacing) + 1;
    const nPileMain = m.pilesPerSupport * v.pileMainCount;
    const helTurns = Math.ceil(v.pileLength / v.pileHelicalPitch);
    return [
      makeRow('A1', 'Abutment Stem Vertical Main (Earth & Front)', 'L-Starter into Cap', v.abutMainDia, `@ ${v.abutMainSpacing} c/c`, nStemVert, v.abutStemHeight + v.abutCapDepth + 900),
      makeRow('A2', 'Abutment Stem Horizontal Distribution', 'Straight + Hooks', v.abutDistDia, `@ ${v.abutDistSpacing} c/c`, nStemHorz, v.deckWidth - 100 + 400),
      makeRow('A3', 'Dirt Wall Vertical & Corbel Bars', 'L-Bent into Cap', v.dirtWallDia, `@ ${v.dirtWallSpacing} c/c`, nDirt, v.dirtWallHeight + v.abutCapDepth + 600),
      makeRow('PC1', 'Abutment Pile Cap Bottom Mat (Long & Trans)', 'U-Hooked Mat', v.pileCapBotDia, `@ ${v.pileCapBotSpacing} c/c`, nCapBot * 2, m.pileCapWidthLongMm - 2 * v.clearCoverFound + 2 * (v.pileCapDepth - 150)),
      makeRow('PC2', 'Abutment Pile Cap Top Mat', 'U-Hooked Mat', v.pileCapTopDia, `@ ${v.pileCapTopSpacing} c/c`, nCapTop * 2, m.pileCapWidthLongMm - 2 * v.clearCoverFound + 600),
      makeRow('P1', '1.2m Dia Bored Pile Longitudinal Main Bars', 'Straight + Cap Bond', v.pileMainDia, `${v.pileMainCount} nos/pile`, nPileMain, v.pileLength + 40 * v.pileMainDia),
      makeRow('P2', 'Bored Pile Helical Confinement Links', 'Spiral @ Pitch', v.pileHelicalDia, `@ ${v.pileHelicalPitch} c/c`, m.pilesPerSupport, helTurns * Math.PI * (v.pileDia - 2 * v.clearCoverFound)),
    ];
  }

  if (sheetId.startsWith('csb-pier')) {
    const nPierVert = 2 * (Math.ceil(v.pierWallLength / v.pierVertSpacing) + 1);
    const nPierHoop = Math.ceil(v.pierShaftHeight / v.pierHoopSpacing) + 1;
    const nCapStir = Math.ceil(v.pierCapLengthTrans / v.pierCapStirrupSpacing) + 1;
    const nCapBot = Math.ceil(m.pileCapLengthTransMm / v.pileCapBotSpacing) + 1;
    const nPileMain = m.pilesPerSupport * v.pileMainCount;
    return [
      makeRow('PR1', 'Wall Pier Shaft Vertical Main Bars', 'Straight + Cap L-Bend', v.pierVertDia, `@ ${v.pierVertSpacing} c/c`, nPierVert, v.pierShaftHeight + v.pierCapDepth + 1000),
      makeRow('PR2', 'Wall Pier Horizontal Links & 135° Ties', 'Closed Seismic Link', v.pierHoopDia, `@ ${v.pierHoopSpacing} c/c`, nPierHoop, 2 * (v.pierWallLength + v.pierWallThick) - 400 + 24 * v.pierHoopDia),
      makeRow('PRC1', 'Pier Cap Top Cantilever Tension Bars', 'U-Bent Ends', v.pierCapMainDia, `${v.pierCapMainCount} nos`, v.pierCapMainCount, v.pierCapLengthTrans - 100 + 2 * (v.pierCapDepth - 150)),
      makeRow('PRC2', 'Pier Cap 4-Legged Closed Shear Stirrups', '4L Closed Stirrup', v.pierCapStirrupDia, `@ ${v.pierCapStirrupSpacing} c/c`, nCapStir * 2, 2 * (v.pierCapWidthLong + v.pierCapDepth) - 400 + 24 * v.pierCapStirrupDia),
      makeRow('PC1', 'Pier Pile Cap Bottom Mat (Long & Trans)', 'U-Hooked Mat', v.pileCapBotDia, `@ ${v.pileCapBotSpacing} c/c`, nCapBot * 2, m.pileCapWidthLongMm - 2 * v.clearCoverFound + 2 * (v.pileCapDepth - 150)),
      makeRow('P1', '1.2m Dia Bored Pile Longitudinal Main Bars', 'Straight + Cap Bond', v.pileMainDia, `${v.pileMainCount} nos/pile`, nPileMain, v.pileLength + 40 * v.pileMainDia),
    ];
  }

  // GAD / Section / Plan / Foundation Plan -> summary steel estimate across primary components
  const deckRows = computeCompositeSheetBbs('csb-deck', v);
  const abtRows = computeCompositeSheetBbs('csb-abt-1', v);
  const pierRows = computeCompositeSheetBbs('csb-pier-1', v);
  return [
    deckRows[0],
    deckRows[1],
    abtRows[0],
    pierRows[0],
    pierRows[2],
    pierRows[4],
  ];
}

// ============================================================================
// Native AutoCAD AutoLISP (.LSP) Generator for All 15 Composite Bridge Sheets
// ============================================================================

function san(s: string): string {
  return s.replace(/\\/g, '/').replace(/"/g, "'").replace(/Φ/g, '%%c');
}

export function generateCompositeSheetAutoLisp(
  sheetId: CompositeSheetId,
  v: CompositeCommonVariables
): string {
  const meta = COMPOSITE_SHEETS_CATALOG.find((s) => s.id === sheetId) ?? COMPOSITE_SHEETS_CATALOG[0];
  const m = computeCompositeDerivedMetrics(v);
  const bbs = computeCompositeSheetBbs(sheetId, v);
  const totalKg = bbs.reduce((acc, r) => acc + r.totalWeightKg, 0);
  const cmd = meta.lispCommand;

  const lines: string[] = [
    ';;; ============================================================================',
    `;;; ${san(v.projectName)}`,
    `;;; Sheet ${meta.sheetNumber} / 15 : ${san(meta.title)}`,
    `;;; Command       : ${cmd}`,
    `;;; Spans         : ${v.numSpans} x ${(v.spanLength / 1000).toFixed(2)}m | Deck Width: ${(v.deckWidth / 1000).toFixed(2)}m | Piles: ${v.pileDia}mm dia`,
    ';;; ============================================================================',
    '(vl-load-com)',
    '',
    `(defun c:${cmd} ( / old_osmode old_cmdecho )`,
    '  (setq old_osmode (getvar "OSMODE"))',
    '  (setq old_cmdecho (getvar "CMDECHO"))',
    '  (setvar "CMDECHO" 0)',
    '  (setvar "OSMODE" 0)',
    '  (setvar "INSUNITS" 4)',
    '  (regapp "ACAD")',
    '',
    '  ;; --- Parametric Bridge Variables (mm) ---',
    `  (setq numSpans ${v.numSpans})`,
    `  (setq spanLength ${v.spanLength.toFixed(1)})`,
    `  (setq deckWidth ${v.deckWidth.toFixed(1)})`,
    `  (setq carriagewayWidth ${v.carriagewayWidth.toFixed(1)})`,
    `  (setq deckSlabThickness ${v.deckSlabThickness.toFixed(1)})`,
    `  (setq steelWebDepth ${v.steelWebDepth.toFixed(1)})`,
    `  (setq numGirders ${v.numGirders})`,
    `  (setq girderSpacing ${v.girderSpacing.toFixed(1)})`,
    `  (setq pileDia ${v.pileDia.toFixed(1)})`,
    `  (setq pilePitch ${m.pilePitchMm.toFixed(1)})`,
    `  (setq pileCapDepth ${v.pileCapDepth.toFixed(1)})`,
    '',
    '  ;; --- Layer & Primitive Helpers ---',
    '  (defun csb:lay (nm col lt)',
    '    (if (not (tblsearch "LAYER" nm))',
    '      (entmake (list \'(0 . "LAYER") \'(100 . "AcDbSymbolTableRecord") \'(100 . "AcDbLayerTableRecord")',
    '                     (cons 2 nm) \'(70 . 0) (cons 62 col) (cons 6 lt)))))',
    '  (defun csb:ln (lay x1 y1 x2 y2)',
    '    (entmake (list \'(0 . "LINE") (cons 8 lay) (list 10 (float x1) (float y1) 0.0) (list 11 (float x2) (float y2) 0.0))))',
    '  (defun csb:rect (lay x y w h)',
    '    (entmake (list \'(0 . "LWPOLYLINE") \'(100 . "AcDbEntity") (cons 8 lay) \'(100 . "AcDbPolyline")',
    '                   \'(90 . 4) \'(70 . 1)',
    '                   (list 10 (float x) (float y)) (list 10 (float (+ x w)) (float y))',
    '                   (list 10 (float (+ x w)) (float (+ y h))) (list 10 (float x) (float (+ y h))))))',
    '  (defun csb:cir (lay cx cy r)',
    '    (entmake (list \'(0 . "CIRCLE") (cons 8 lay) (list 10 (float cx) (float cy) 0.0) (cons 40 (float r)))))',
    '  (defun csb:txt (lay tx ty h str)',
    '    (entmake (list \'(0 . "TEXT") (cons 8 lay) (list 10 (float tx) (float ty) 0.0) (cons 40 (float h)) (cons 1 str))))',
    '  (defun csb:dimh (lay x1 y1 x2 y2 dy)',
    '    (entmake (list \'(0 . "DIMENSION") \'(100 . "AcDbEntity") (cons 8 lay) \'(100 . "AcDbDimension")',
    '                   (list 10 (float (/ (+ x1 x2) 2.0)) (float (+ y1 dy)) 0.0) \'(70 . 32) \'(3 . "Standard")',
    '                   \'(100 . "AcDbAlignedDimension") (list 13 (float x1) (float y1) 0.0) (list 14 (float x2) (float y2) 0.0)',
    '                   \'(100 . "AcDbRotatedDimension") \'(50 . 0.0))))',
    '',
    '  ;; --- Initialize Standard Bridge CAD Layers ---',
    '  (csb:lay "CSB-BORDER"     7 "Continuous")',
    '  (csb:lay "CSB-CONCRETE"   3 "Continuous")',
    '  (csb:lay "CSB-STEEL"      6 "Continuous")',
    '  (csb:lay "CSB-REBAR-MAIN" 1 "Continuous")',
    '  (csb:lay "CSB-REBAR-DIST" 5 "Continuous")',
    '  (csb:lay "CSB-DIM"        2 "Continuous")',
    '  (csb:lay "CSB-TEXT"       7 "Continuous")',
    '  (csb:lay "CSB-CENTER"     9 "Continuous")',
    '',
    '  ;; --- Sheet Border & Title Block ---',
    '  (csb:rect "CSB-BORDER" 0.0 0.0 84100.0 59400.0)',
    '  (csb:rect "CSB-BORDER" 1200.0 1200.0 81700.0 57000.0)',
    `  (csb:txt "CSB-TEXT" 2500.0 55500.0 900.0 "${san(meta.title)} (SH-${meta.sheetNumber})")`,
    `  (csb:txt "CSB-TEXT" 2500.0 54100.0 550.0 "${san(meta.subtitle)} | ${san(meta.scaleSummary)}")`,
  ];

  // Emit sheet-specific parametric geometry in mm coordinates inside the A1 sheet
  if (sheetId === 'csb-gad' || sheetId === 'csb-plan') {
    const ox = 5000;
    const oy = 22000;
    const sc = Math.min(1.0, 68000 / Math.max(10000, m.totalBridgeLengthMm));
    for (let s = 0; s < v.numSpans; s++) {
      const sx = ox + s * v.spanLength * sc;
      const sw = v.spanLength * sc;
      lines.push(`  (csb:rect "CSB-CONCRETE" ${sx.toFixed(1)} ${(oy + 12000).toFixed(1)} ${sw.toFixed(1)} ${(v.deckSlabThickness * 2).toFixed(1)})`);
      lines.push(`  (csb:rect "CSB-STEEL" ${(sx + 200).toFixed(1)} ${(oy + 12000 - v.steelWebDepth * 1.4).toFixed(1)} ${(sw - 400).toFixed(1)} ${(v.steelWebDepth * 1.4).toFixed(1)})`);
      lines.push(`  (csb:dimh "CSB-DIM" ${sx.toFixed(1)} ${(oy + 12500).toFixed(1)} ${(sx + sw).toFixed(1)} ${(oy + 12500).toFixed(1)} 2500.0)`);
    }
    for (let sup = 0; sup <= v.numSpans; sup++) {
      const px = ox + sup * v.spanLength * sc;
      const isAbut = sup === 0 || sup === v.numSpans;
      const pw = (isAbut ? v.abutStemThick : v.pierWallThick) * 1.4;
      const ph = (isAbut ? v.abutStemHeight : v.pierShaftHeight) * 1.1;
      lines.push(`  (csb:rect "CSB-CONCRETE" ${(px - pw / 2).toFixed(1)} ${(oy + 9000 - ph).toFixed(1)} ${pw.toFixed(1)} ${ph.toFixed(1)})`);
      lines.push(`  (csb:rect "CSB-CONCRETE" ${(px - m.pileCapWidthLongMm * 0.45).toFixed(1)} ${(oy + 9000 - ph - v.pileCapDepth).toFixed(1)} ${(m.pileCapWidthLongMm * 0.9).toFixed(1)} ${v.pileCapDepth.toFixed(1)})`);
    }
  } else if (sheetId === 'csb-deck' || sheetId === 'csb-sec1') {
    const ox = 8000;
    const oy = 28000;
    lines.push(`  (csb:rect "CSB-CONCRETE" ${ox}.0 ${oy}.0 ${v.deckWidth.toFixed(1)} ${v.deckSlabThickness.toFixed(1)})`);
    lines.push(`  (csb:rect "CSB-CONCRETE" ${ox}.0 ${(oy + v.deckSlabThickness).toFixed(1)} ${v.crashBarrierWidth.toFixed(1)} ${v.crashBarrierHeight.toFixed(1)})`);
    lines.push(`  (csb:rect "CSB-CONCRETE" ${(ox + v.deckWidth - v.crashBarrierWidth).toFixed(1)} ${(oy + v.deckSlabThickness).toFixed(1)} ${v.crashBarrierWidth.toFixed(1)} ${v.crashBarrierHeight.toFixed(1)})`);
    lines.push(`  (csb:ln "CSB-REBAR-MAIN" ${(ox + v.clearCoverSuper).toFixed(1)} ${(oy + v.deckSlabThickness - v.clearCoverSuper).toFixed(1)} ${(ox + v.deckWidth - v.clearCoverSuper).toFixed(1)} ${(oy + v.deckSlabThickness - v.clearCoverSuper).toFixed(1)})`);
    lines.push(`  (csb:ln "CSB-REBAR-DIST" ${(ox + v.clearCoverSuper).toFixed(1)} ${(oy + v.clearCoverSuper).toFixed(1)} ${(ox + v.deckWidth - v.clearCoverSuper).toFixed(1)} ${(oy + v.clearCoverSuper).toFixed(1)})`);
    for (let g = 0; g < v.numGirders; g++) {
      const gx = ox + m.overhangWidthMm + g * v.girderSpacing;
      lines.push(`  (csb:rect "CSB-STEEL" ${(gx - v.steelTopFlangeW / 2).toFixed(1)} ${(oy - v.haunchDepth - v.steelTopFlangeT).toFixed(1)} ${v.steelTopFlangeW.toFixed(1)} ${v.steelTopFlangeT.toFixed(1)})`);
      lines.push(`  (csb:rect "CSB-STEEL" ${(gx - 40).toFixed(1)} ${(oy - v.haunchDepth - v.steelTopFlangeT - v.steelWebDepth).toFixed(1)} 80.0 ${v.steelWebDepth.toFixed(1)})`);
      lines.push(`  (csb:rect "CSB-STEEL" ${(gx - v.steelBotFlangeW / 2).toFixed(1)} ${(oy - v.haunchDepth - v.steelTopFlangeT - v.steelWebDepth - v.steelBotFlangeT).toFixed(1)} ${v.steelBotFlangeW.toFixed(1)} ${v.steelBotFlangeT.toFixed(1)})`);
    }
    lines.push(`  (csb:dimh "CSB-DIM" ${ox}.0 ${(oy + v.deckSlabThickness + v.crashBarrierHeight).toFixed(1)} ${(ox + v.deckWidth).toFixed(1)} ${(oy + v.deckSlabThickness + v.crashBarrierHeight).toFixed(1)} 1400.0)`);
  } else if (sheetId === 'csb-fnd-plan') {
    const ox = 8000;
    const oy = 22000;
    for (let sup = 0; sup <= v.numSpans; sup++) {
      const cx = ox + sup * 16500;
      const cw = m.pileCapWidthLongMm;
      const ch = m.pileCapLengthTransMm;
      lines.push(`  (csb:rect "CSB-CONCRETE" ${cx.toFixed(1)} ${oy.toFixed(1)} ${cw.toFixed(1)} ${ch.toFixed(1)})`);
      for (let i = 0; i < v.pilesLong; i++) {
        for (let j = 0; j < v.pilesTrans; j++) {
          const px = cx + v.pileCapOverhang + v.pileDia / 2 + i * m.pilePitchMm;
          const py = oy + v.pileCapOverhang + v.pileDia / 2 + j * m.pilePitchMm;
          lines.push(`  (csb:cir "CSB-REBAR-MAIN" ${px.toFixed(1)} ${py.toFixed(1)} ${(v.pileDia / 2).toFixed(1)})`);
        }
      }
      lines.push(`  (csb:txt "CSB-TEXT" ${cx.toFixed(1)} ${(oy - 1400).toFixed(1)} 550.0 "${sup === 0 ? 'ABUTMENT A1' : sup === v.numSpans ? 'ABUTMENT A2' : `PIER P${sup}`}")`);
    }
  } else {
    // Abutment Sh-1..5 & Pier Sh-1..5 Structural Elevation + Pile Cap + Piles
    const isPier = sheetId.startsWith('csb-pier');
    const ox = 16000;
    const oy = 24000;
    const capW = m.pileCapWidthLongMm;
    const capH = v.pileCapDepth;
    const stemW = isPier ? v.pierWallThick : v.abutStemThick;
    const stemH = isPier ? v.pierShaftHeight : v.abutStemHeight;
    lines.push(`  (csb:rect "CSB-CONCRETE" ${ox.toFixed(1)} ${oy.toFixed(1)} ${capW.toFixed(1)} ${capH.toFixed(1)})`);
    lines.push(`  (csb:rect "CSB-CONCRETE" ${(ox + (capW - stemW) / 2).toFixed(1)} ${(oy + capH).toFixed(1)} ${stemW.toFixed(1)} ${stemH.toFixed(1)})`);
    if (isPier) {
      lines.push(`  (csb:rect "CSB-CONCRETE" ${(ox + (capW - v.pierCapWidthLong) / 2).toFixed(1)} ${(oy + capH + stemH).toFixed(1)} ${v.pierCapWidthLong.toFixed(1)} ${v.pierCapDepth.toFixed(1)})`);
    } else {
      lines.push(`  (csb:rect "CSB-CONCRETE" ${(ox + (capW - stemW) / 2).toFixed(1)} ${(oy + capH + stemH).toFixed(1)} ${v.dirtWallThick.toFixed(1)} ${v.dirtWallHeight.toFixed(1)})`);
    }
    for (let i = 0; i < v.pilesLong; i++) {
      const px = ox + v.pileCapOverhang + i * m.pilePitchMm;
      lines.push(`  (csb:rect "CSB-CONCRETE" ${px.toFixed(1)} ${(oy - 9000).toFixed(1)} ${v.pileDia.toFixed(1)} 9000.0)`);
      lines.push(`  (csb:ln "CSB-REBAR-MAIN" ${(px + v.clearCoverFound).toFixed(1)} ${(oy - 9000).toFixed(1)} ${(px + v.clearCoverFound).toFixed(1)} ${(oy + capH - v.clearCoverFound).toFixed(1)})`);
      lines.push(`  (csb:ln "CSB-REBAR-MAIN" ${(px + v.pileDia - v.clearCoverFound).toFixed(1)} ${(oy - 9000).toFixed(1)} ${(px + v.pileDia - v.clearCoverFound).toFixed(1)} ${(oy + capH - v.clearCoverFound).toFixed(1)})`);
    }
    lines.push(`  (csb:dimh "CSB-DIM" ${ox.toFixed(1)} ${(oy + capH + stemH + 1500).toFixed(1)} ${(ox + capW).toFixed(1)} ${(oy + capH + stemH + 1500).toFixed(1)} 1200.0)`);
  }

  // Bar Bending Schedule table on right side of sheet
  lines.push('  ;; --- Live Bar Bending Schedule Summary ---');
  lines.push('  (csb:rect "CSB-BORDER" 54000.0 16000.0 27000.0 34000.0)');
  lines.push(`  (csb:txt "CSB-TEXT" 55000.0 48200.0 600.0 "BAR BENDING SCHEDULE (TOTAL: ${totalKg.toFixed(1)} kg)")`);
  bbs.forEach((row, idx) => {
    const ry = 46200 - idx * 2400;
    lines.push(
      `  (csb:txt "CSB-TEXT" 55000.0 ${ry}.0 420.0 "${san(row.barMark)} | %%c${row.dia} ${san(row.spacingOrCount)} | ${row.barsTotal} nos | L=${row.cuttingLengthMm}mm | ${row.totalWeightKg}kg")`
    );
  });

  lines.push(
    '',
    '  (setvar "OSMODE" old_osmode)',
    '  (setvar "CMDECHO" old_cmdecho)',
    '  (command "_.ZOOM" "_Extents")',
    `  (princ "\\n[${cmd}] Composite Bridge Sheet ${meta.sheetNumber} generated cleanly.")`,
    '  (princ)',
    ')',
    `(princ "\\nLoaded ${cmd}. Type ${cmd} to draw.")`,
    '(princ)'
  );

  return lines.join('\n');
}
