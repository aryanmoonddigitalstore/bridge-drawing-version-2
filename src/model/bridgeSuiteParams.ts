import { GirderDrawingParams, TitleBlockConfig } from './girderParams';

export type BridgeSheetId =
  | 'ss-dim-1'
  | 'ss-dim-2'
  | 'lg-dim'
  | 'lg-reinf'
  | 'ecg-reinf'
  | 'icg-reinf'
  | 'deck-reinf'
  | 'cable-sh1'
  | 'end-block-sh2'
  | 'bearing-force';

export interface BridgeSheetMeta {
  id: BridgeSheetId;
  sheetNumber: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  scaleSummary: string;
  category: 'Dimension' | 'Reinforcement' | 'Prestressing' | 'Bearings';
  refPdfPath: string;
  refImagePath: string;
  lispCommand: string;
}

export const BRIDGE_SHEETS_CATALOG: BridgeSheetMeta[] = [
  {
    id: 'ss-dim-1',
    sheetNumber: '01',
    shortLabel: 'Superstructure Sh-1',
    title: 'DIMENSION DETAIL OF SUPERSTRUCTURE (SH-1)',
    subtitle: 'Section 1-1, Superstructure Plan & Expansion Joint Section A-A',
    scaleSummary: 'SCALE 1:100',
    category: 'Dimension',
    refPdfPath: '/assets/aistudio/DIMENSION_DETAIL_OF_SUPERSTRUCTURE_SH-1_5c94add9.pdf',
    refImagePath: '/assets/aistudio/refs/DIMENSION_DETAIL_OF_SUPERSTRUCTURE_SH-1_5c94add9.png',
    lispCommand: 'BRIDGESS1',
  },
  {
    id: 'ss-dim-2',
    sheetNumber: '02',
    shortLabel: 'Superstructure Sh-2',
    title: 'DIMENSION DETAIL OF SUPERSTRUCTURE (SH-2)',
    subtitle: 'Sections 1-1 & 2-2, Detail "X", Detail "E" & General Notes',
    scaleSummary: 'SCALE 1:50',
    category: 'Dimension',
    refPdfPath: '/assets/aistudio/DIMENSION_DETAIL_OF_SUPERSTRUCTURE_SH-2_59012002.pdf',
    refImagePath: '/assets/aistudio/refs/DIMENSION_DETAIL_OF_SUPERSTRUCTURE_SH-2_59012002.png',
    lispCommand: 'BRIDGESS2',
  },
  {
    id: 'lg-dim',
    sheetNumber: '03',
    shortLabel: 'L-Girder Dim',
    title: 'DIMENSION DETAIL OF LONGITUDINAL GIRDER',
    subtitle: 'Elevation, Plan & Sections 2-2, 3-3, 4-4',
    scaleSummary: 'SCALE 1:100 / 1:25',
    category: 'Dimension',
    refPdfPath: '/assets/aistudio/DIMENSION_DETAIL_OF_LONGITUDINAL_GIRDER_52c69b4c.pdf',
    refImagePath: '/assets/aistudio/refs/DIMENSION_DETAIL_OF_LONGITUDINAL_GIRDER_52c69b4c.png',
    lispCommand: 'LGDIM',
  },
  {
    id: 'lg-reinf',
    sheetNumber: '04',
    shortLabel: 'L-Girder Reinf',
    title: 'REINFORCEMENT DETAILS OF L-GIRDER',
    subtitle: 'Half-Elevation, Plan, Sections A–D, Mesh m1 & Schedule a1–k1a',
    scaleSummary: 'SCALE 1:50 / 1:25 / 1:10',
    category: 'Reinforcement',
    refPdfPath: '/assets/aistudio/RF_DETAILS_OF_L-GIRDER_ec89d6b4.pdf',
    refImagePath: '/assets/aistudio/RF_DETAILS_OF_L-GIRDER_ref_sheet.png',
    lispCommand: 'LGIRDER',
  },
  {
    id: 'ecg-reinf',
    sheetNumber: '05',
    shortLabel: 'End Cross Girder',
    title: 'REINFORCEMENT DETAILS OF END CROSS GIRDER',
    subtitle: 'Elevation, Section A-A, Dowel Details 1 & 2, Mesh m2 & Schedule c1–c6',
    scaleSummary: 'SCALE 1:40 / 1:30 / 1:25 / 1:10',
    category: 'Reinforcement',
    refPdfPath: '/assets/aistudio/RF_DETAILS_OF_END_CROSS_GIRDER_bdd6de15.pdf',
    refImagePath: '/assets/aistudio/refs/RF_DETAILS_OF_END_CROSS_GIRDER_bdd6de15.png',
    lispCommand: 'ECGREINF',
  },
  {
    id: 'icg-reinf',
    sheetNumber: '06',
    shortLabel: 'Int. Cross Girder',
    title: 'REINFORCEMENT DETAILS OF INTERMEDIATE CROSS GIRDER',
    subtitle: 'Elevation, Section D-D, Dowel Details 3 & 4 & Schedule i1–i5',
    scaleSummary: 'SCALE 1:40 / 1:25',
    category: 'Reinforcement',
    refPdfPath: '/assets/aistudio/RF_DETAILS_OF_INTERMEDIATE_CROSS_GIRDER_ae3596e5.pdf',
    refImagePath: '/assets/aistudio/refs/RF_DETAILS_OF_INTERMEDIATE_CROSS_GIRDER_ae3596e5.png',
    lispCommand: 'ICGREINF',
  },
  {
    id: 'deck-reinf',
    sheetNumber: '07',
    shortLabel: 'Deck Slab Reinf',
    title: 'REINFORCEMENT DETAILS OF DECK SLAB',
    subtitle: 'Sections A–E, Top & Bottom Half Plans & Schedule d1–d8',
    scaleSummary: 'SCALE 1:100 / 1:50 / 1:25',
    category: 'Reinforcement',
    refPdfPath: '/assets/aistudio/RF_DETAILS_OF_DECK_SLAB_1aa4486a.pdf',
    refImagePath: '/assets/aistudio/refs/RF_DETAILS_OF_DECK_SLAB_1aa4486a.png',
    lispCommand: 'DECKREINF',
  },
  {
    id: 'cable-sh1',
    sheetNumber: '08',
    shortLabel: 'Cable Profile Sh-1',
    title: 'CABLE PROFILE FOR PSC BEAM SUPER STRUCTURE',
    subtitle: 'Elevation & Plan Profile, End/Mid Sections, Coordinates & Elongations',
    scaleSummary: 'SCALE 1:50 / 1:40',
    category: 'Prestressing',
    refPdfPath: '/assets/aistudio/CABLE_PROFILE_SH-1_a62595ab.pdf',
    refImagePath: '/assets/aistudio/refs/CABLE_PROFILE_SH-1_a62595ab.png',
    lispCommand: 'CABLEPROF',
  },
  {
    id: 'end-block-sh2',
    sheetNumber: '09',
    shortLabel: 'End Block Sh-2',
    title: 'DETAILS OF END BLOCK & ANCHORAGE',
    subtitle: 'Support View, Sections A–C, Mesh M1, 20T Spiral & Lap Table',
    scaleSummary: 'SCALE 1:15 / 1:20 / 1:7',
    category: 'Prestressing',
    refPdfPath: '/assets/aistudio/CABLE_PROFILE_SH-2_be229eb6.pdf',
    refImagePath: '/assets/aistudio/refs/CABLE_PROFILE_SH-2_be229eb6.png',
    lispCommand: 'ENDBLOCK',
  },
  {
    id: 'bearing-force',
    sheetNumber: '10',
    shortLabel: 'Bearing Force',
    title: 'DETAIL OF SPHERICAL BEARING FORCE FOR BRIDGE',
    subtitle: 'Bearing Layout Plan, SLS & ULS Load Tables, Legend & Notes',
    scaleSummary: 'SCALE 1:100',
    category: 'Bearings',
    refPdfPath: '/assets/aistudio/BEARING_FORCE_84a4caa1.pdf',
    refImagePath: '/assets/aistudio/refs/BEARING_FORCE_84a4caa1.png',
    lispCommand: 'BEARINGFRC',
  },
];

/**
 * SINGLE SOURCE OF TRUTH — Common Shared Bridge Dimensions & Material Variables.
 * Every shared dimension uses ONE common variable name across all 10 drawing sheets.
 */
export interface CommonBridgeVariables {
  // Longitudinal Span & Girder Layout (mm)
  expJointSpan: number; // 45000 (C/C of Expansion Joint)
  effectiveSpan: number; // 43500 (C/C of Bearing)
  girderLength: number; // 44500 (Length of Longitudinal Girder)
  bearingToExpJoint: number; // 750 (C/L Exp. Joint to C/L Bearing)
  bearingToGirderEnd: number; // 500 (C/L Bearing to Girder End Face)
  expJointGap: number; // 40 (Expansion Joint Gap)
  expRecessSize: number; // 200 (200x200 Expansion Joint Recess)
  endBlockLength: number; // 2300 (500 + 1800 from girder end to start of web flare)
  flareLength: number; // 2000 (Web flare transition length)
  endCrossGirderThick: number; // 400 (End Cross Girder / Diaphragm thickness)
  intCrossGirderThick: number; // 300 (Intermediate Cross Girder thickness)
  drainageSpoutSpacing: number; // 5000 (Typical spacing of drainage spouts)

  // Transverse Superstructure & Deck Layout (mm / %)
  deckWidth: number; // 8400 (Total Deck Width)
  carriagewayWidth: number; // 7500 (Clear Carriageway Width)
  crashBarrierWidth: number; // 450 (Crash Barrier Width each side)
  girderSpacing: number; // 3000 (C/C Spacing of Longitudinal Girders)
  numGirders: number; // 3 (Number of Longitudinal Girders)
  deckSlabThickness: number; // 230 (Cast-in-situ RCC Deck Slab Thickness)
  wearingCoatThickness: number; // 65 (RCC Wearing Coat Thickness)
  crossSlopePct: number; // 2.5 (% Transverse Camber Slope)
  jackSpacing: number; // 1500 (C/L Girder to C/L Jack in Section 2-2)
  jackOffsetFromGirder: number; // 900 (Jack centerline offset in Detail E)

  // Longitudinal Girder Cross-Section Profile (mm)
  girderDepth: number; // 2800 (Total Girder Depth)
  topFlangeWidth: number; // 1000 (Top Flange Width)
  topFlangeEdgeDepth: number; // 150 (Top Flange Edge Depth)
  topFlangeHaunchDepth: number; // 100 (Top Flange Haunch Depth)
  endBlockWidth: number; // 900 (End Block Width — 900 in Sec 2-2, 800 at recess face)
  webThickness: number; // 300 (Standard Midspan Web Thickness)
  bottomFlangeWidth: number; // 900 (Bottom Flange Width)
  bottomFlangeHaunchDepth: number; // 200 (Bottom Flange Haunch Depth)
  bottomFlangeEdgeDepth: number; // 250 (Bottom Flange Edge Depth)
  clearCoverPrecast: number; // 40 (Precast PSC Girder Clear Cover)
  clearCoverCastInSitu: number; // 45 (Cast-in-situ Superstructure Clear Cover)

  // Materials & Standards
  concreteGradePrecast: string; // M50
  concreteGradeCastInSitu: string; // M40
  concreteGradePedestal: string; // M45
  concreteGradeAbutmentCap: string; // M35
  steelGrade: string; // Fe 500D
  cableType: string; // 19T13
  strandDia: number; // 15.2 mm
  strandUts: number; // 1860 N/mm²
  seismicZone: string; // ZONE-V
  shutteringWeightKgPerM2: number; // 100
}

export interface SheetBarRow {
  mark: string;
  description: string;
  dia: number;
  spacingMm?: number;
  nos?: number;
  groups?: number;
  legs?: number;
  hookA?: number;
  hookB?: number;
  shapeType: 'u-down' | 'u-up' | 'l-down' | 'l-up' | 'straight' | 'stirrup' | 'link' | 'c-bar' | 'crank' | 'u-loop' | 'wave';
  specLabel: string;
  zoneLabel: string;
  cutLengthMm: number;
}

export interface EndCrossGirderParams {
  bars: SheetBarRow[];
  meshM2Dia: number; // 8 mm
  meshM2Size: number; // 325 mm
  meshM2Pitch: number; // 65 mm
  meshM2Overhang: number; // 32.5 mm
  meshM2Layers: number; // 2
  dowelOuterExtA: number; // 2000
  dowelOuterExtB: number; // 1000
  dowelTopHookExt: number; // 500
  spacerBarDia: number; // 32
  spacerBarSpacing: number; // 1000
  minLapMultiplier: number; // 60
}

export interface IntCrossGirderParams {
  bars: SheetBarRow[];
  dowelOuterTopExt: number; // 2000
  dowelOuterMidExt: number; // 1000
  dowelOuterBotExt: number; // 1700
  dowelCenterMidExt: number; // 1000
  dowelCenterBotExt: number; // 2000
  spacerBarDia: number; // 32
  spacerBarSpacing: number; // 1000
  minLapMultiplier: number; // 60
}

export interface DeckSlabParams {
  bars: SheetBarRow[];
  endExtraZoneLen: number; // 6500 mm (d2 + d2a)
  midExtraZoneLen: number; // 2850 mm (d2 + d2b)
  edgeHairpinWidth: number; // 500 mm (d8)
  endThickenedSpan: number; // 530 mm (Section A-A)
  endHaunchLen: number; // 400 mm (Section A-A / C-C / D-D)
  cantileverReinforceLen: number; // 750 mm (Section E-E)
  minLapMultiplier: number; // 60
}

export interface CableTendonRow {
  cableNo: number;
  totalLengthM: number;
  elongationMm: number;
  emergenceAngleDeg: number;
  strandsLabel: string;
  numStrands: number;
  jackingForceT: number;
  utsMpa: number;
  yEnd: number;
  yMid: number;
  zEnd: number;
  zMid: number;
  yStations: number[]; // 21 stations matching CABLE_X_STATIONS
  zStations: number[];
}

export interface CableProfileParams {
  xStations: number[];
  cables: CableTendonRow[];
  anchorageType: string; // 19T15
  slipMm: number; // 6
  sheathIdMm: number; // 107
  sheathOdMm: number; // 124
  frictionMu: number; // 0.17
  wobbleK: number; // 0.0020
  strandAreaMm2: number; // 139
  breakingLoadKn: number; // 258.5
  modulusMpa: number; // 195000
  minCurveRadiusM: number; // 10.6
  supportBarDia: number; // 10
  supportBarSpacing: number; // 1000
  supportBarVerticalClear: number; // 150
}

export interface EndBlockParams {
  bars: SheetBarRow[];
  supportFaceWidth: number; // 800 mm (200x4 in View at Support)
  recessDepth: number; // 150 mm
  anchorageBlockLength: number; // 700 mm
  meshM1Dia: number; // 12 mm
  meshM1Width: number; // 750 mm
  meshM1BottomSpacing: number; // 400 mm
  meshM1Layers: number; // 3
  meshM1LayerSpacing: number; // 100 mm
  spiralDia: number; // 20 mm
  spiralCoilDia: number; // 280 mm
  spiralPitch: number; // 60 mm
  spiralTurns: number; // 9
  spiralLength: number; // 540 mm
  stirrupSpacing: number; // 150 mm
}

export interface BearingLoadCaseRow {
  lc: string;
  condition: string;
  vMax: number;
  vMin: number;
  hl: number;
  ht: number;
  transLongIrr?: number;
  transLongRev?: number;
  transTransIrr?: number;
  transTransRev?: number;
  rotIrr?: number;
  rotRev?: number;
}

export interface BearingGroupForces {
  code: 'B1' | 'B2' | 'B3' | 'B4';
  name: string;
  symbol: 'FX' | 'LG' | 'TG' | 'FR';
  countPerSpan: number;
  rows: BearingLoadCaseRow[];
}

export interface BearingForceParams {
  abutment1Bearings: ('TG' | 'FX' | 'LG' | 'FR')[];
  abutment2Bearings: ('TG' | 'FX' | 'LG' | 'FR')[];
  edgeOverhangToBearing: number; // 1200 mm
  slsGroups: BearingGroupForces[];
  ulsGroups: BearingGroupForces[];
  groutStrengthMpa: number; // 80
  warrantyYears: number; // 10
  codeStandard: string; // IRC:83 (PART IV)-2014
}

export interface BridgeProjectSuite {
  common: CommonBridgeVariables;
  endCrossGirder: EndCrossGirderParams;
  intCrossGirder: IntCrossGirderParams;
  deckSlab: DeckSlabParams;
  cableProfile: CableProfileParams;
  endBlock: EndBlockParams;
  bearingForce: BearingForceParams;
}

export const CABLE_X_STATIONS = [
  22100, 21100, 19950, 18950, 17950, 16950, 15950, 14950, 13950, 12950,
  11950, 10950, 9950, 8950, 7950, 6950, 5950, 4950, 3950, 2950, 0,
];

export const DEFAULT_BRIDGE_SUITE: BridgeProjectSuite = {
  common: {
    expJointSpan: 45000,
    effectiveSpan: 43500,
    girderLength: 44500,
    bearingToExpJoint: 750,
    bearingToGirderEnd: 500,
    expJointGap: 40,
    expRecessSize: 200,
    endBlockLength: 2300,
    flareLength: 2000,
    endCrossGirderThick: 400,
    intCrossGirderThick: 300,
    drainageSpoutSpacing: 5000,

    deckWidth: 8400,
    carriagewayWidth: 7500,
    crashBarrierWidth: 450,
    girderSpacing: 3000,
    numGirders: 3,
    deckSlabThickness: 230,
    wearingCoatThickness: 65,
    crossSlopePct: 2.5,
    jackSpacing: 1500,
    jackOffsetFromGirder: 900,

    girderDepth: 2800,
    topFlangeWidth: 1000,
    topFlangeEdgeDepth: 150,
    topFlangeHaunchDepth: 100,
    endBlockWidth: 900,
    webThickness: 300,
    bottomFlangeWidth: 900,
    bottomFlangeHaunchDepth: 200,
    bottomFlangeEdgeDepth: 250,
    clearCoverPrecast: 40,
    clearCoverCastInSitu: 45,

    concreteGradePrecast: 'M50',
    concreteGradeCastInSitu: 'M40',
    concreteGradePedestal: 'M45',
    concreteGradeAbutmentCap: 'M35',
    steelGrade: 'Fe 500D',
    cableType: '19T13',
    strandDia: 15.2,
    strandUts: 1860,
    seismicZone: 'ZONE-V',
    shutteringWeightKgPerM2: 100,
  },

  endCrossGirder: {
    bars: [
      { mark: 'c1', description: 'Top main bar (Layer 1)', dia: 32, nos: 4, hookA: 300, hookB: 300, shapeType: 'u-down', specLabel: '4 NOS', zoneLabel: 'Top Full Width', cutLengthMm: 8850 },
      { mark: 'c1a', description: 'Top main bar (Layer 2)', dia: 25, nos: 4, hookA: 300, hookB: 300, shapeType: 'u-down', specLabel: '4 NOS', zoneLabel: 'Top Full Width', cutLengthMm: 8850 },
      { mark: 'c2', description: 'Outer cantilever top dowel bar', dia: 25, nos: 4, hookA: 300, shapeType: 'l-down', specLabel: '4 NOS', zoneLabel: 'Outer End Cantilever', cutLengthMm: 2650 },
      { mark: 'c3', description: 'Bottom main dowel bar (Outer)', dia: 20, groups: 2, nos: 3, hookA: 500, shapeType: 'l-up', specLabel: '2X3 NOS', zoneLabel: 'Bottom 2 Layers (Outer)', cutLengthMm: 3400 },
      { mark: 'c3a', description: 'Bottom main continuous bar (Mid)', dia: 20, groups: 2, nos: 3, shapeType: 'straight', specLabel: '2X3 NOS', zoneLabel: 'Bottom 2 Layers (Center)', cutLengthMm: 4900 },
      { mark: 'c4', description: 'Side face horizontal bar (Outer A)', dia: 12, spacingMm: 200, hookA: 300, shapeType: 'l-down', specLabel: '200 C/C (ALT. WITH c4a)', zoneLabel: 'Outer Face (B/F)', cutLengthMm: 3100 },
      { mark: 'c4a', description: 'Side face horizontal bar (Outer B)', dia: 12, spacingMm: 200, hookA: 300, shapeType: 'l-down', specLabel: '200 C/C (ALT. WITH c4)', zoneLabel: 'Outer Face (B/F)', cutLengthMm: 2100 },
      { mark: 'c4b', description: 'Side face horizontal bar (Mid A)', dia: 12, spacingMm: 200, shapeType: 'straight', specLabel: '200 C/C (ALT. WITH c4c)', zoneLabel: 'Center Span (B/F)', cutLengthMm: 4900 },
      { mark: 'c4c', description: 'Side face horizontal bar (Mid B)', dia: 12, spacingMm: 200, shapeType: 'straight', specLabel: '200 C/C (ALT. WITH c4b)', zoneLabel: 'Center Span (B/F)', cutLengthMm: 2900 },
      { mark: 'c5', description: '2L Vertical closed stirrup', dia: 12, legs: 2, spacingMm: 125, shapeType: 'stirrup', specLabel: '2L 12Φ STIRRUP @ 125 C/C', zoneLabel: 'Clear Span Between Girders', cutLengthMm: 5620 },
      { mark: 'c5a', description: '2L Precast dowel stirrup', dia: 12, legs: 2, nos: 6, shapeType: 'stirrup', specLabel: '2LEGGED 12Φ STIRRUP', zoneLabel: 'At Longitudinal Girder Junction', cutLengthMm: 5620 },
      { mark: 'c6', description: 'Horizontal cross-ties / links', dia: 10, spacingMm: 300, shapeType: 'link', specLabel: '10Φ LINKS @ 300 C/C STAGGERED', zoneLabel: 'Alternate Horizontal Bars', cutLengthMm: 540 },
    ],
    meshM2Dia: 8,
    meshM2Size: 325,
    meshM2Pitch: 65,
    meshM2Overhang: 32.5,
    meshM2Layers: 2,
    dowelOuterExtA: 2000,
    dowelOuterExtB: 1000,
    dowelTopHookExt: 500,
    spacerBarDia: 32,
    spacerBarSpacing: 1000,
    minLapMultiplier: 60,
  },

  intCrossGirder: {
    bars: [
      { mark: 'i1', description: 'Top main bar (Layer 1)', dia: 25, nos: 3, hookA: 100, hookB: 100, shapeType: 'u-down', specLabel: '3 NOS', zoneLabel: 'Top Full Width', cutLengthMm: 6900 },
      { mark: 'i1a', description: 'Top main bar (Layer 2)', dia: 25, nos: 3, hookA: 100, hookB: 100, shapeType: 'u-down', specLabel: '3 NOS', zoneLabel: 'Top Full Width', cutLengthMm: 6900 },
      { mark: 'i2', description: 'Bottom main bar (Outer Layer 1)', dia: 32, nos: 3, hookA: 250, shapeType: 'l-down', specLabel: '3 NOS', zoneLabel: 'Bottom Outer Girder', cutLengthMm: 2750 },
      { mark: 'i2a', description: 'Bottom main bar (Outer Layer 2)', dia: 20, nos: 3, hookA: 250, shapeType: 'l-down', specLabel: '3 NOS', zoneLabel: 'Bottom Outer Girder', cutLengthMm: 2750 },
      { mark: 'i2b', description: 'Bottom main bar (Center Layer 1)', dia: 20, nos: 3, shapeType: 'straight', specLabel: '3 NOS', zoneLabel: 'Bottom Center Girder', cutLengthMm: 4900 },
      { mark: 'i2c', description: 'Bottom main bar (Center Layer 2)', dia: 20, nos: 3, shapeType: 'straight', specLabel: '3 NOS', zoneLabel: 'Bottom Center Girder', cutLengthMm: 4900 },
      { mark: 'i3', description: 'Side face horizontal bar (Outer A)', dia: 16, spacingMm: 250, hookA: 200, shapeType: 'l-down', specLabel: '250 C/C (ALT. WITH i3a)', zoneLabel: 'Outer Face (B/F)', cutLengthMm: 2950 },
      { mark: 'i3a', description: 'Side face horizontal bar (Outer B)', dia: 16, spacingMm: 250, hookA: 200, shapeType: 'l-down', specLabel: '250 C/C (ALT. WITH i3)', zoneLabel: 'Outer Face (B/F)', cutLengthMm: 1950 },
      { mark: 'i3b', description: 'Side face horizontal bar (Center A)', dia: 16, spacingMm: 250, shapeType: 'straight', specLabel: '250 C/C (ALT. WITH i3c)', zoneLabel: 'Center Face (B/F)', cutLengthMm: 4900 },
      { mark: 'i3c', description: 'Side face horizontal bar (Center B)', dia: 16, spacingMm: 250, shapeType: 'straight', specLabel: '250 C/C (ALT. WITH i3b)', zoneLabel: 'Center Face (B/F)', cutLengthMm: 2900 },
      { mark: 'i4', description: '2L Vertical closed stirrup', dia: 12, legs: 2, spacingMm: 125, shapeType: 'stirrup', specLabel: '2L 12Φ STIRRUP @ 125 C/C', zoneLabel: 'Clear Span Between Girders', cutLengthMm: 5280 },
      { mark: 'i4a', description: '2L Precast dowel stirrup', dia: 12, legs: 2, nos: 2, shapeType: 'stirrup', specLabel: '2 NOS. 2L 12Φ STIRRUP', zoneLabel: 'At Longitudinal Girder Web', cutLengthMm: 5280 },
      { mark: 'i5', description: 'Horizontal cross-ties / links', dia: 10, spacingMm: 300, shapeType: 'link', specLabel: '10Φ LINKS @ 300 C/C STAGGERED', zoneLabel: 'Alternate Horizontal Bars', cutLengthMm: 440 },
    ],
    dowelOuterTopExt: 2000,
    dowelOuterMidExt: 1000,
    dowelOuterBotExt: 1700,
    dowelCenterMidExt: 1000,
    dowelCenterBotExt: 2000,
    spacerBarDia: 32,
    spacerBarSpacing: 1000,
    minLapMultiplier: 60,
  },

  deckSlab: {
    bars: [
      { mark: 'd1', description: 'Top main transverse bar', dia: 12, spacingMm: 100, hookA: 100, hookB: 100, shapeType: 'u-down', specLabel: '100 C/C', zoneLabel: 'Deck Top Transverse', cutLengthMm: 8510 },
      { mark: 'd2', description: 'Top longitudinal distribution bar', dia: 10, spacingMm: 150, hookA: 200, hookB: 200, shapeType: 'u-down', specLabel: '150 C/C', zoneLabel: 'Deck Top Full Span', cutLengthMm: 45260 },
      { mark: 'd2a', description: 'Top extra longitudinal bar (End zone)', dia: 10, spacingMm: 150, hookA: 200, shapeType: 'l-down', specLabel: '150 C/C (ALT. WITH d2)', zoneLabel: 'End 6500 mm Both Ends', cutLengthMm: 6650 },
      { mark: 'd2b', description: 'Top extra longitudinal bar (Midspan)', dia: 10, spacingMm: 150, hookA: 100, shapeType: 'l-down', specLabel: '150 C/C (ALT. WITH d2)', zoneLabel: 'Midspan 2850 mm Each Side', cutLengthMm: 5800 },
      { mark: 'd3', description: 'Bottom main transverse bar', dia: 12, spacingMm: 100, hookA: 100, hookB: 100, shapeType: 'u-up', specLabel: '100 C/C', zoneLabel: 'Deck Bottom Transverse', cutLengthMm: 8510 },
      { mark: 'd4', description: 'Bottom longitudinal distribution bar', dia: 10, spacingMm: 150, hookA: 100, hookB: 100, shapeType: 'u-up', specLabel: '150 C/C', zoneLabel: 'Deck Bottom Full Span', cutLengthMm: 45060 },
      { mark: 'd4a', description: 'End cantilever thickened bottom crank bar', dia: 10, spacingMm: 150, hookA: 200, shapeType: 'crank', specLabel: '150 C/C', zoneLabel: 'End Cantilever Sec E-E (750)', cutLengthMm: 1850 },
      { mark: 'd5', description: 'Edge beam top longitudinal bars', dia: 16, nos: 4, hookA: 100, hookB: 100, shapeType: 'u-down', specLabel: '4 NOS.', zoneLabel: 'Under Both Crash Barriers (Top)', cutLengthMm: 45060 },
      { mark: 'd5a', description: 'Edge beam bottom longitudinal bars', dia: 16, nos: 4, hookA: 100, hookB: 100, shapeType: 'u-up', specLabel: '4 NOS.', zoneLabel: 'Under Both Crash Barriers (Bot)', cutLengthMm: 45060 },
      { mark: 'd6', description: 'End cantilever edge transverse bars', dia: 16, nos: 8, hookA: 100, hookB: 100, shapeType: 'u-down', specLabel: '8 NOS.', zoneLabel: 'Expansion Joint End Edge', cutLengthMm: 8510 },
      { mark: 'd6a', description: 'End thickened haunch longitudinal bars', dia: 16, nos: 10, hookA: 100, shapeType: 'crank', specLabel: '10 NOS.', zoneLabel: 'End Haunch Sec C-C / E-E', cutLengthMm: 8510 },
      { mark: 'd7', description: 'End expansion joint slab C-bar', dia: 12, spacingMm: 150, hookA: 150, hookB: 150, shapeType: 'u-loop', specLabel: '150 C/C', zoneLabel: 'End Slab Sec C-C / A-A', cutLengthMm: 2150 },
      { mark: 'd7a', description: 'End slab over girder closed loop', dia: 12, spacingMm: 150, hookA: 250, shapeType: 'u-loop', specLabel: '150 C/C', zoneLabel: 'Over L-Girder Sec D-D', cutLengthMm: 1950 },
      { mark: 'd8', description: 'Deck outer edge U-hairpin bar', dia: 12, spacingMm: 200, hookA: 500, hookB: 500, shapeType: 'c-bar', specLabel: '200 C/C', zoneLabel: 'Both Deck Edges (500 Band)', cutLengthMm: 1180 },
    ],
    endExtraZoneLen: 6500,
    midExtraZoneLen: 2850,
    edgeHairpinWidth: 500,
    endThickenedSpan: 530,
    endHaunchLen: 400,
    cantileverReinforceLen: 750,
    minLapMultiplier: 60,
  },

  cableProfile: {
    xStations: CABLE_X_STATIONS,
    cables: [
      {
        cableNo: 1,
        totalLengthM: 46.201,
        elongationMm: 134.987,
        emergenceAngleDeg: 0.38,
        strandsLabel: '19',
        numStrands: 19,
        jackingForceT: 307.704,
        utsMpa: 1860,
        yEnd: 250,
        yMid: 140,
        zEnd: 200,
        zMid: 200,
        yStations: [250.0, 243.37, 235.75, 229.13, 222.5, 215.87, 209.25, 202.62, 195.99, 189.37, 182.74, 176.11, 169.49, 162.86, 156.23, 149.61, 144.2, 141.0, 140, 140, 140],
        zStations: Array(21).fill(200),
      },
      {
        cableNo: 2,
        totalLengthM: 46.201,
        elongationMm: 134.987,
        emergenceAngleDeg: 0.38,
        strandsLabel: '19',
        numStrands: 19,
        jackingForceT: 307.704,
        utsMpa: 1860,
        yEnd: 250,
        yMid: 140,
        zEnd: -200,
        zMid: -200,
        yStations: [250.0, 243.37, 235.75, 229.13, 222.5, 215.87, 209.25, 202.62, 195.99, 189.37, 182.74, 176.11, 169.49, 162.86, 156.23, 149.61, 144.2, 141.0, 140, 140, 140],
        zStations: Array(21).fill(-200),
      },
      {
        cableNo: 3,
        totalLengthM: 46.247,
        elongationMm: 168.609,
        emergenceAngleDeg: 3.046,
        strandsLabel: '19',
        numStrands: 19,
        jackingForceT: 384.63,
        utsMpa: 1860,
        yEnd: 1050,
        yMid: 140,
        zEnd: 0,
        zMid: 0,
        yStations: [1050.0, 996.78, 935.58, 882.37, 829.15, 775.94, 722.72, 669.5, 616.29, 563.07, 509.85, 456.64, 403.42, 350.2, 296.99, 243.79, 197.89, 165.29, 146.0, 140, 140],
        zStations: Array(21).fill(0),
      },
      {
        cableNo: 4,
        totalLengthM: 46.263,
        elongationMm: 168.614,
        emergenceAngleDeg: 3.547,
        strandsLabel: '10',
        numStrands: 10,
        jackingForceT: 202.437,
        utsMpa: 1860,
        yEnd: 1400,
        yMid: 340,
        zEnd: 0,
        zMid: 0,
        yStations: [1400.0, 1338.01, 1266.73, 1204.74, 1142.75, 1080.76, 1018.77, 956.78, 894.8, 832.81, 770.82, 708.83, 646.84, 584.85, 522.87, 460.9, 407.43, 369.46, 347.0, 340, 340],
        zStations: Array(21).fill(0),
      },
      {
        cableNo: 5,
        totalLengthM: 46.282,
        elongationMm: 168.629,
        emergenceAngleDeg: 4.048,
        strandsLabel: '12',
        numStrands: 12,
        jackingForceT: 242.924,
        utsMpa: 1860,
        yEnd: 1750,
        yMid: 540,
        zEnd: 0,
        zMid: 0,
        yStations: [1750.0, 1679.24, 1597.87, 1527.11, 1456.35, 1385.58, 1314.82, 1244.06, 1173.3, 1102.54, 1031.78, 961.02, 890.26, 819.5, 748.74, 678.0, 616.97, 573.63, 548.0, 540, 540],
        zStations: Array(21).fill(0),
      },
      {
        cableNo: 6,
        totalLengthM: 46.302,
        elongationMm: 168.643,
        emergenceAngleDeg: 4.547,
        strandsLabel: '12 + 4 Dummy',
        numStrands: 16,
        jackingForceT: 242.924,
        utsMpa: 1860,
        yEnd: 2100,
        yMid: 740,
        zEnd: 0,
        zMid: 0,
        yStations: [2100.0, 2020.47, 1929.01, 1849.47, 1769.94, 1690.41, 1610.88, 1531.35, 1451.81, 1372.28, 1292.75, 1213.22, 1133.68, 1054.15, 974.64, 902.39, 843.41, 797.68, 765.2, 746.0, 740],
        zStations: Array(21).fill(0),
      },
    ],
    anchorageType: '19T15',
    slipMm: 6,
    sheathIdMm: 107,
    sheathOdMm: 124,
    frictionMu: 0.17,
    wobbleK: 0.002,
    strandAreaMm2: 139,
    breakingLoadKn: 258.5,
    modulusMpa: 195000,
    minCurveRadiusM: 10.6,
    supportBarDia: 10,
    supportBarSpacing: 1000,
    supportBarVerticalClear: 150,
  },

  endBlock: {
    bars: [
      { mark: '1', description: 'End face vertical U-bar (Full height)', dia: 16, nos: 2, hookA: 800, hookB: 800, shapeType: 'c-bar', specLabel: '16 Φ 2 Nos.', zoneLabel: 'End Block Front Face', cutLengthMm: 4320 },
      { mark: '1a', description: 'End face top L-bar', dia: 16, nos: 2, hookA: 800, shapeType: 'l-down', specLabel: '16 Φ 2 Nos.', zoneLabel: 'End Block Side Face', cutLengthMm: 3520 },
      { mark: '2', description: 'Anchorage bursting U-bar (Upper)', dia: 25, nos: 6, hookA: 1300, hookB: 1300, shapeType: 'c-bar', specLabel: '25 Φ 6 Nos.', zoneLabel: 'Behind Anchor Cones 3–6', cutLengthMm: 3420 },
      { mark: '2a', description: 'Anchorage bursting U-bar (Lower)', dia: 25, nos: 2, hookA: 1300, hookB: 1300, shapeType: 'c-bar', specLabel: '25 Φ 2 Nos.', zoneLabel: 'Behind Anchor Cones 1–2', cutLengthMm: 3420 },
      { mark: '3', description: 'Vertical front-face spreader bar', dia: 25, nos: 2, shapeType: 'wave', specLabel: '25 Φ 2 Nos.', zoneLabel: 'Between Upper Anchor Cones', cutLengthMm: 2720 },
      { mark: '4', description: 'Bottom anchorage L-bar', dia: 25, nos: 4, hookA: 350, shapeType: 'l-up', specLabel: '25 Φ 4 Nos.', zoneLabel: 'Around Lower Cones 1–2', cutLengthMm: 1150 },
      { mark: '5', description: '2L End Block Closed Stirrup', dia: 25, legs: 2, nos: 7, spacingMm: 150, shapeType: 'stirrup', specLabel: '2L-25 Φ 7 Nos.', zoneLabel: 'Over Bearing Zone @ 150 C/C', cutLengthMm: 7180 },
    ],
    supportFaceWidth: 800,
    recessDepth: 150,
    anchorageBlockLength: 700,
    meshM1Dia: 12,
    meshM1Width: 750,
    meshM1BottomSpacing: 400,
    meshM1Layers: 3,
    meshM1LayerSpacing: 100,
    spiralDia: 20,
    spiralCoilDia: 280,
    spiralPitch: 60,
    spiralTurns: 9,
    spiralLength: 540,
    stirrupSpacing: 150,
  },

  bearingForce: {
    abutment1Bearings: ['TG', 'FX', 'TG'],
    abutment2Bearings: ['FR', 'LG', 'FR'],
    edgeOverhangToBearing: 1200,
    groutStrengthMpa: 80,
    warrantyYears: 10,
    codeStandard: 'IRC:83 (PART IV)-2014',
    slsGroups: [
      {
        code: 'B1',
        name: 'FIXED POT SPHERICAL BEARING (B1)',
        symbol: 'FX',
        countPerSpan: 1,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 158, vMin: 158, hl: 7.1, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 287, vMin: 154, hl: 15.1, ht: 0, rotIrr: 0.012, rotRev: -0.008 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 209, vMin: 134, hl: 104.3, ht: 52 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 237, vMin: 106, hl: 32.2, ht: 174 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 240, vMin: 108, hl: 32.2, ht: 52 },
        ],
      },
      {
        code: 'B2',
        name: 'LONGITUDINAL GUIDED SPHERICAL BEARING (B2)',
        symbol: 'LG',
        countPerSpan: 1,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 158, vMin: 158, hl: 0, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 287, vMin: 154, hl: 0, ht: 0, transLongIrr: -50, transLongRev: 50, rotIrr: 0.012, rotRev: -0.008 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 209, vMin: 134, hl: 0, ht: 52 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 237, vMin: 106, hl: 0, ht: 174 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 240, vMin: 108, hl: 0, ht: 52 },
        ],
      },
      {
        code: 'B3',
        name: 'TRANSVERSE GUIDED SPHERICAL BEARING (B3)',
        symbol: 'TG',
        countPerSpan: 2,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 158, vMin: 158, hl: 7.1, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 287, vMin: 154, hl: 15.1, ht: 0, transTransIrr: -25, transTransRev: 25, rotIrr: 0.012, rotRev: -0.008 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 209, vMin: 134, hl: 104.3, ht: 0 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 237, vMin: 106, hl: 32.2, ht: 0 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 240, vMin: 108, hl: 32.2, ht: 0 },
        ],
      },
      {
        code: 'B4',
        name: 'FREE SLIDING SPHERICAL BEARING (B4)',
        symbol: 'FR',
        countPerSpan: 2,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 158, vMin: 158, hl: 0, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 287, vMin: 154, hl: 0, ht: 0, transLongIrr: -50, transLongRev: 50, transTransIrr: -25, transTransRev: 25, rotIrr: 0.012, rotRev: -0.008 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 209, vMin: 134, hl: 0, ht: 0 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 237, vMin: 106, hl: 0, ht: 0 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 240, vMin: 108, hl: 0, ht: 0 },
        ],
      },
    ],
    ulsGroups: [
      {
        code: 'B1',
        name: 'FIXED SPHERICAL BEARING (B1)',
        symbol: 'FX',
        countPerSpan: 1,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 218, vMin: 218, hl: 10, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 411, vMin: 213, hl: 23, ht: 0, rotIrr: 0, rotRev: 0 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 385, vMin: 180, hl: 155, ht: 78 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 427, vMin: 138, hl: 47, ht: 261 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 431, vMin: 141, hl: 47, ht: 78 },
        ],
      },
      {
        code: 'B2',
        name: 'LONGITUDINAL GUIDED SPHERICAL BEARING (B2)',
        symbol: 'LG',
        countPerSpan: 1,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 218, vMin: 218, hl: 0, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 411, vMin: 213, hl: 0, ht: 0, transLongIrr: -50, transLongRev: 50, rotIrr: 0, rotRev: 0 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 282, vMin: 183, hl: 0, ht: 78 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 324, vMin: 141, hl: 0, ht: 261 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 328, vMin: 144, hl: 0, ht: 78 },
        ],
      },
      {
        code: 'B3',
        name: 'TRANSVERSE GUIDED SPHERICAL BEARING (B3)',
        symbol: 'TG',
        countPerSpan: 2,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 218, vMin: 218, hl: 10, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 411, vMin: 213, hl: 23, ht: 0, transTransIrr: -25, transTransRev: 25, rotIrr: 0, rotRev: 0 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 385, vMin: 180, hl: 155, ht: 0 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 427, vMin: 138, hl: 47, ht: 0 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 385, vMin: 180, hl: 47, ht: 0 },
        ],
      },
      {
        code: 'B4',
        name: 'FREE SLIDING SPHERICAL BEARING (B4)',
        symbol: 'FR',
        countPerSpan: 2,
        rows: [
          { lc: 'LC-1', condition: 'Non Seismic, Without Live Load', vMax: 218, vMin: 218, hl: 0, ht: 0 },
          { lc: 'LC-2', condition: 'Non Seismic, Service conditions', vMax: 411, vMin: 213, hl: 0, ht: 0, transLongIrr: -50, transLongRev: 50, transTransIrr: -25, transTransRev: 25, rotIrr: 0, rotRev: 0 },
          { lc: 'LC-3', condition: 'Seismic Sx=1, Sz=0.3, Sy=±0.3, Service conditions', vMax: 385, vMin: 180, hl: 0, ht: 0 },
          { lc: 'LC-4', condition: 'Seismic Sx=0.3, Sz=1, Sy=±0.3, Service conditions', vMax: 427, vMin: 138, hl: 0, ht: 0 },
          { lc: 'LC-5', condition: 'Seismic Sx=0.3, Sz=0.3, Sy=±1, Service conditions', vMax: 385, vMin: 180, hl: 0, ht: 0 },
        ],
      },
    ],
  },
};

/**
 * Synchronizes shared common dimensions into the L-Girder Reinforcement Drawing Params
 * so changing ANY common variable updates Sheet 04 (L-Girder Reinf) together with all other sheets.
 */
export function syncCommonToGirderParams(
  common: CommonBridgeVariables,
  prev: GirderDrawingParams
): GirderDrawingParams {
  const halfLen = Math.max(8000, Math.round(common.girderLength / 2));
  const z1 = Math.max(1000, common.endBlockLength);
  const z2 = Math.max(800, common.flareLength);
  const z3 = prev.geometry.zone3Transition;
  const z4 = Math.max(2000, halfLen - z1 - z2 - z3);

  return {
    ...prev,
    geometry: {
      ...prev.geometry,
      zone1EndBlock: z1,
      zone2Flare: z2,
      zone4Midspan: z4,
      girderDepth: common.girderDepth,
      deckSlabThickness: common.deckSlabThickness,
      topFlangeWidth: common.topFlangeWidth,
      topFlangeEdgeDepth: common.topFlangeEdgeDepth,
      topFlangeHaunchDepth: common.topFlangeHaunchDepth,
      endBlockWidth: common.endBlockWidth,
      webThickness: common.webThickness,
      bottomFlangeWidth: common.bottomFlangeWidth,
      bottomFlangeHaunchDepth: common.bottomFlangeHaunchDepth,
      bottomFlangeEdgeDepth: common.bottomFlangeEdgeDepth,
      clearCover: common.clearCoverPrecast,
    },
    notes: {
      ...prev.notes,
      concreteGradeGirder: common.concreteGradePrecast,
      concreteGradeDeck: common.concreteGradeCastInSitu,
      concreteGradeDiaphragm: common.concreteGradeCastInSitu,
      steelGrade: common.steelGrade,
    },
    titleBlock: {
      ...prev.titleBlock,
      titleSpanLabel: (common.expJointSpan / 1000).toFixed(3),
      titleSpanSub: `(SPAN 1x${(common.expJointSpan / 1000).toFixed(1)}m)`,
    },
  };
}

/**
 * Reverse sync: when user edits geometry inside L-Girder Reinf panel, propagate shared common variables across all 10 sheets.
 */
export function syncGirderParamsToCommon(
  girder: GirderDrawingParams,
  prev: CommonBridgeVariables
): CommonBridgeVariables {
  const halfGirder =
    girder.geometry.zone1EndBlock +
    girder.geometry.zone2Flare +
    girder.geometry.zone3Transition +
    girder.geometry.zone4Midspan;
  const fullGirder = halfGirder * 2;
  const deltaLen = fullGirder - prev.girderLength;

  return {
    ...prev,
    girderLength: fullGirder,
    effectiveSpan: Math.max(4000, prev.effectiveSpan + deltaLen),
    expJointSpan: Math.max(5000, prev.expJointSpan + deltaLen),
    endBlockLength: girder.geometry.zone1EndBlock,
    flareLength: girder.geometry.zone2Flare,
    girderDepth: girder.geometry.girderDepth,
    deckSlabThickness: girder.geometry.deckSlabThickness,
    topFlangeWidth: girder.geometry.topFlangeWidth,
    topFlangeEdgeDepth: girder.geometry.topFlangeEdgeDepth,
    topFlangeHaunchDepth: girder.geometry.topFlangeHaunchDepth,
    endBlockWidth: girder.geometry.endBlockWidth,
    webThickness: girder.geometry.webThickness,
    bottomFlangeWidth: girder.geometry.bottomFlangeWidth,
    bottomFlangeHaunchDepth: girder.geometry.bottomFlangeHaunchDepth,
    bottomFlangeEdgeDepth: girder.geometry.bottomFlangeEdgeDepth,
    clearCoverPrecast: girder.geometry.clearCover,
    concreteGradePrecast: girder.notes.concreteGradeGirder,
    concreteGradeCastInSitu: girder.notes.concreteGradeDeck,
    steelGrade: girder.notes.steelGrade,
  };
}

/**
 * Derived cross-sheet dimensions from CommonBridgeVariables (single source of truth).
 */
export function computeBridgeDerivedMetrics(c: CommonBridgeVariables) {
  const clearCantilever = Math.max(
    400,
    Math.round((c.deckWidth - (c.numGirders - 1) * c.girderSpacing) / 2)
  );
  const endBlockPastBearing = Math.max(400, c.endBlockLength - c.bearingToGirderEnd);
  const midspanConstantLength = Math.max(
    2000,
    c.girderLength - 2 * (c.endBlockLength + c.flareLength)
  );
  const halfEffectiveSpan = Math.round(c.effectiveSpan / 2);
  const slabEndToBearing = Math.max(200, c.bearingToExpJoint - Math.round(c.expJointGap / 2));
  const totalStructureDepth = c.girderDepth + c.deckSlabThickness;
  const topFlangeOverhang = Math.max(50, Math.round((c.topFlangeWidth - c.webThickness) / 2));
  const botFlangeOverhang = Math.max(50, Math.round((c.bottomFlangeWidth - c.webThickness) / 2));
  const endBlockStep = Math.max(0, Math.round((c.topFlangeWidth - c.endBlockWidth) / 2));
  const clearGirderGap = Math.max(500, c.girderSpacing - c.endBlockWidth);

  return {
    clearCantilever,
    endBlockPastBearing,
    midspanConstantLength,
    halfEffectiveSpan,
    slabEndToBearing,
    totalStructureDepth,
    topFlangeOverhang,
    botFlangeOverhang,
    endBlockStep,
    clearGirderGap,
  };
}

export interface SuiteBbsRow {
  sheetId: BridgeSheetId;
  sheetLabel: string;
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

export function unitSteelWeight(diaMm: number): number {
  return Number(((diaMm * diaMm) / 162.2).toFixed(3));
}

/**
 * Computes dynamic BBS takeoff rows for any reinforcement sheet in the 10-sheet bridge suite.
 */
export function computeSuiteSheetBbs(
  suite: BridgeProjectSuite,
  sheetId: BridgeSheetId
): SuiteBbsRow[] {
  const c = suite.common;
  const d = computeBridgeDerivedMetrics(c);
  const rows: SuiteBbsRow[] = [];

  const pushBars = (
    sid: BridgeSheetId,
    label: string,
    bars: SheetBarRow[],
    calcCountAndCut: (b: SheetBarRow) => { totalBars: number; cutMm: number }
  ) => {
    for (const bar of bars) {
      const { totalBars, cutMm } = calcCountAndCut(bar);
      const uw = unitSteelWeight(bar.dia);
      const totalLengthM = Number(((totalBars * cutMm) / 1000).toFixed(2));
      const totalWeightKg = Number((totalLengthM * uw).toFixed(2));
      rows.push({
        sheetId: sid,
        sheetLabel: label,
        barMark: bar.mark,
        description: bar.description,
        zoneLabel: bar.zoneLabel,
        dia: bar.dia,
        spacingOrCountLabel: bar.specLabel,
        totalBars,
        cuttingLengthMm: Math.round(cutMm),
        unitWeightKgPerM: uw,
        totalLengthM,
        totalWeightKg,
      });
    }
  };

  if (sheetId === 'ecg-reinf') {
    // 2 End Cross Girders per span
    const numDiaphragms = 2;
    const clearWidthBetweenGirders = Math.max(500, c.girderSpacing - c.endBlockWidth);
    const numBays = Math.max(1, c.numGirders - 1);
    pushBars('ecg-reinf', 'End Cross Girder (×2)', suite.endCrossGirder.bars, (bar) => {
      if (bar.mark === 'c1' || bar.mark === 'c1a') {
        return {
          totalBars: (bar.nos ?? 4) * numDiaphragms,
          cutMm: c.deckWidth - 2 * c.clearCoverCastInSitu + (bar.hookA ?? 300) + (bar.hookB ?? 300),
        };
      }
      if (bar.mark === 'c5') {
        const perBay = Math.ceil(clearWidthBetweenGirders / Math.max(50, bar.spacingMm ?? 125)) + 1;
        const perim = 2 * (c.endCrossGirderThick - 2 * c.clearCoverCastInSitu) + 2 * (c.girderDepth - 250) + 240;
        return { totalBars: perBay * numBays * numDiaphragms, cutMm: perim };
      }
      if (bar.mark === 'c5a') {
        const perim = 2 * (c.endCrossGirderThick - 2 * c.clearCoverCastInSitu) + 2 * (c.girderDepth - 250) + 240;
        return { totalBars: (bar.nos ?? 6) * c.numGirders * numDiaphragms, cutMm: perim };
      }
      if (bar.spacingMm && bar.mark.startsWith('c4')) {
        const rowsVert = Math.ceil((c.girderDepth - 400) / Math.max(75, bar.spacingMm));
        return { totalBars: rowsVert * 2 * numDiaphragms, cutMm: bar.cutLengthMm };
      }
      if (bar.mark === 'c6') {
        const count = Math.ceil((clearWidthBetweenGirders * numBays) / Math.max(100, bar.spacingMm ?? 300)) * 5 * numDiaphragms;
        return { totalBars: count, cutMm: c.endCrossGirderThick + 140 };
      }
      return {
        totalBars: (bar.groups ?? 1) * (bar.nos ?? 4) * numDiaphragms,
        cutMm: bar.cutLengthMm,
      };
    });
    // Add Mesh m2
    const m2 = suite.endCrossGirder;
    const barsPerDir = Math.floor(m2.meshM2Size / Math.max(25, m2.meshM2Pitch)) + 1;
    const meshLenPerLayer = barsPerDir * 2 * m2.meshM2Size;
    const totalJacks = Math.max(2, c.numGirders - 1) * 2;
    const totalMeshLayers = totalJacks * m2.meshM2Layers;
    const uw = unitSteelWeight(m2.meshM2Dia);
    const lenM = Number(((totalMeshLayers * meshLenPerLayer) / 1000).toFixed(2));
    rows.push({
      sheetId: 'ecg-reinf',
      sheetLabel: 'End Cross Girder (×2)',
      barMark: 'm2',
      description: `Jack Location ${m2.meshM2Dia}Φ Mesh Type 'm2' (${m2.meshM2Size}×${m2.meshM2Size})`,
      zoneLabel: `${m2.meshM2Layers} Layers @ ${totalJacks} Jack Locations`,
      dia: m2.meshM2Dia,
      spacingOrCountLabel: `${m2.meshM2Pitch} C/C · ${m2.meshM2Layers} LAYERS`,
      totalBars: totalMeshLayers,
      cuttingLengthMm: meshLenPerLayer,
      unitWeightKgPerM: uw,
      totalLengthM: lenM,
      totalWeightKg: Number((lenM * uw).toFixed(2)),
    });
  } else if (sheetId === 'icg-reinf') {
    const clearWidthBetweenGirders = Math.max(500, c.girderSpacing - c.webThickness);
    const numBays = Math.max(1, c.numGirders - 1);
    pushBars('icg-reinf', 'Int. Cross Girder (×1)', suite.intCrossGirder.bars, (bar) => {
      if (bar.mark === 'i1' || bar.mark === 'i1a') {
        return {
          totalBars: bar.nos ?? 3,
          cutMm: (c.numGirders - 1) * c.girderSpacing + c.topFlangeWidth - 2 * c.clearCoverCastInSitu + (bar.hookA ?? 100) + (bar.hookB ?? 100),
        };
      }
      if (bar.mark === 'i4') {
        const perBay = Math.ceil(clearWidthBetweenGirders / Math.max(50, bar.spacingMm ?? 125)) + 1;
        const perim = 2 * (c.intCrossGirderThick - 2 * c.clearCoverCastInSitu) + 2 * (c.girderDepth - 350) + 240;
        return { totalBars: perBay * numBays, cutMm: perim };
      }
      if (bar.mark === 'i4a') {
        const perim = 2 * (c.intCrossGirderThick - 2 * c.clearCoverCastInSitu) + 2 * (c.girderDepth - 350) + 240;
        return { totalBars: (bar.nos ?? 2) * c.numGirders, cutMm: perim };
      }
      if (bar.spacingMm && bar.mark.startsWith('i3')) {
        const rowsVert = Math.ceil((c.girderDepth - 500) / Math.max(75, bar.spacingMm));
        return { totalBars: rowsVert * 2, cutMm: bar.cutLengthMm };
      }
      if (bar.mark === 'i5') {
        const count = Math.ceil((clearWidthBetweenGirders * numBays) / Math.max(100, bar.spacingMm ?? 300)) * 4;
        return { totalBars: count, cutMm: c.intCrossGirderThick + 140 };
      }
      return { totalBars: bar.nos ?? 3, cutMm: bar.cutLengthMm };
    });
  } else if (sheetId === 'deck-reinf') {
    const deckLen = c.expJointSpan - c.expJointGap;
    pushBars('deck-reinf', 'RCC Deck Slab', suite.deckSlab.bars, (bar) => {
      if (bar.mark === 'd1' || bar.mark === 'd3') {
        const cnt = Math.ceil(deckLen / Math.max(50, bar.spacingMm ?? 100)) + 1;
        return { totalBars: cnt, cutMm: c.deckWidth - 2 * c.clearCoverCastInSitu + (bar.hookA ?? 100) + (bar.hookB ?? 100) };
      }
      if (bar.mark === 'd2' || bar.mark === 'd4') {
        const cnt = Math.ceil(c.deckWidth / Math.max(50, bar.spacingMm ?? 150)) + 1;
        return { totalBars: cnt, cutMm: deckLen + (bar.hookA ?? 100) + (bar.hookB ?? 100) };
      }
      if (bar.mark === 'd2a') {
        const cnt = (Math.ceil(c.deckWidth / Math.max(50, bar.spacingMm ?? 150)) + 1) * 2;
        return { totalBars: cnt, cutMm: suite.deckSlab.endExtraZoneLen + (bar.hookA ?? 200) };
      }
      if (bar.mark === 'd2b') {
        const cnt = Math.ceil(c.deckWidth / Math.max(50, bar.spacingMm ?? 150)) + 1;
        return { totalBars: cnt, cutMm: suite.deckSlab.midExtraZoneLen * 2 + (bar.hookA ?? 100) };
      }
      if (bar.mark === 'd4a' || bar.mark === 'd7' || bar.mark === 'd7a') {
        const cnt = (Math.ceil(c.deckWidth / Math.max(50, bar.spacingMm ?? 150)) + 1) * 2;
        return { totalBars: cnt, cutMm: bar.cutLengthMm };
      }
      if (bar.mark === 'd5' || bar.mark === 'd5a') {
        return { totalBars: (bar.nos ?? 4) * 2, cutMm: deckLen + 200 };
      }
      if (bar.mark === 'd6' || bar.mark === 'd6a') {
        return { totalBars: (bar.nos ?? 8) * 2, cutMm: c.deckWidth - 2 * c.clearCoverCastInSitu + 200 };
      }
      if (bar.mark === 'd8') {
        const cnt = (Math.ceil(deckLen / Math.max(50, bar.spacingMm ?? 200)) + 1) * 2;
        return { totalBars: cnt, cutMm: suite.deckSlab.edgeHairpinWidth * 2 + c.deckSlabThickness - 2 * c.clearCoverCastInSitu };
      }
      return { totalBars: bar.nos ?? 4, cutMm: bar.cutLengthMm };
    });
  } else if (sheetId === 'end-block-sh2') {
    // 2 End Blocks per girder × numGirders
    const numEndBlocks = c.numGirders * 2;
    pushBars('end-block-sh2', `End Blocks (×${numEndBlocks})`, suite.endBlock.bars, (bar) => ({
      totalBars: (bar.nos ?? 2) * numEndBlocks,
      cutMm: bar.cutLengthMm,
    }));
    // Add 12Φ Mesh Type 'M1' (3 layers per end block)
    const eb = suite.endBlock;
    const meshCutMm = 14800; // approx bar length per vertical anchorage mesh layer
    const totalMeshM1 = eb.meshM1Layers * numEndBlocks;
    const uwM1 = unitSteelWeight(eb.meshM1Dia);
    const lenM1 = Number(((totalMeshM1 * meshCutMm) / 1000).toFixed(2));
    rows.push({
      sheetId: 'end-block-sh2',
      sheetLabel: `End Blocks (×${numEndBlocks})`,
      barMark: 'M1',
      description: `${eb.meshM1Dia}Φ Bursting Mesh Type 'M1' (${eb.meshM1Width}×${c.girderDepth - 200})`,
      zoneLabel: `${eb.meshM1Layers} Layers × ${numEndBlocks} End Blocks`,
      dia: eb.meshM1Dia,
      spacingOrCountLabel: `${eb.meshM1Layers} LAYERS @ ${eb.meshM1LayerSpacing} C/C`,
      totalBars: totalMeshM1,
      cuttingLengthMm: meshCutMm,
      unitWeightKgPerM: uwM1,
      totalLengthM: lenM1,
      totalWeightKg: Number((lenM1 * uwM1).toFixed(2)),
    });
    // Add 20Φ Spiral (6 cones × numEndBlocks)
    const totalSpirals = suite.cableProfile.cables.length * numEndBlocks;
    const spiralCutMm = Math.round(Math.PI * eb.spiralCoilDia * eb.spiralTurns + 300);
    const uwSp = unitSteelWeight(eb.spiralDia);
    const lenSp = Number(((totalSpirals * spiralCutMm) / 1000).toFixed(2));
    rows.push({
      sheetId: 'end-block-sh2',
      sheetLabel: `End Blocks (×${numEndBlocks})`,
      barMark: 'SP',
      description: `${eb.spiralDia}Φ Anchorage Helical Spiral (${eb.spiralCoilDia}Ø × ${eb.spiralLength})`,
      zoneLabel: `${suite.cableProfile.cables.length} Cones × ${numEndBlocks} End Blocks`,
      dia: eb.spiralDia,
      spacingOrCountLabel: `${eb.spiralTurns} TURNS @ ${eb.spiralPitch} PITCH`,
      totalBars: totalSpirals,
      cuttingLengthMm: spiralCutMm,
      unitWeightKgPerM: uwSp,
      totalLengthM: lenSp,
      totalWeightKg: Number((lenSp * uwSp).toFixed(2)),
    });
  }

  void d;
  return rows;
}

/**
 * Generates clean, parenthesis-balanced AutoLISP (.LSP) for any of the 9 new sheets
 * using the exact shared common bridge variable names in the (setq ...) block.
 */
export function generateBridgeSheetAutoLisp(
  suite: BridgeProjectSuite,
  sheetId: BridgeSheetId,
  titleBlock: TitleBlockConfig
): string {
  const meta = BRIDGE_SHEETS_CATALOG.find((s) => s.id === sheetId) ?? BRIDGE_SHEETS_CATALOG[0];
  const c = suite.common;
  const d = computeBridgeDerivedMetrics(c);
  const cmd = meta.lispCommand;
  const safeStr = (s: string) => s.replace(/\\/g, '/').replace(/"/g, "'");

  const lines: string[] = [
    `;;; ==========================================================================`,
    `;;; ${meta.title} (${titleBlock.titleSpanSub})`,
    `;;; Unified Parametric 10-Sheet PSC I-Girder Bridge Template`,
    `;;; Command: ${cmd}   |   Units: Millimeters (mm)   |   IRC:112-2020`,
    `;;; ==========================================================================`,
    ``,
    `(defun c:${cmd} (/ oldOsm oldLay expJointSpan effectiveSpan girderLength`,
    `  bearingToExpJoint bearingToGirderEnd expJointGap endBlockLength flareLength`,
    `  endCrossGirderThick intCrossGirderThick deckWidth carriagewayWidth`,
    `  crashBarrierWidth girderSpacing numGirders deckSlabThickness wearingCoatThickness`,
    `  girderDepth topFlangeWidth endBlockWidth webThickness bottomFlangeWidth`,
    `  topFlangeEdgeDepth topFlangeHaunchDepth bottomFlangeHaunchDepth bottomFlangeEdgeDepth`,
    `  clearCoverPrecast clearCoverCastInSitu clearCantilever midspanConstLen)`,
    ``,
    `  ;; --- 1. COMMON SHARED BRIDGE VARIABLES (SINGLE SOURCE OF TRUTH) ---`,
    `  (setq expJointSpan ${c.expJointSpan}`,
    `        effectiveSpan ${c.effectiveSpan}`,
    `        girderLength ${c.girderLength}`,
    `        bearingToExpJoint ${c.bearingToExpJoint}`,
    `        bearingToGirderEnd ${c.bearingToGirderEnd}`,
    `        expJointGap ${c.expJointGap}`,
    `        endBlockLength ${c.endBlockLength}`,
    `        flareLength ${c.flareLength}`,
    `        endCrossGirderThick ${c.endCrossGirderThick}`,
    `        intCrossGirderThick ${c.intCrossGirderThick}`,
    `        deckWidth ${c.deckWidth}`,
    `        carriagewayWidth ${c.carriagewayWidth}`,
    `        crashBarrierWidth ${c.crashBarrierWidth}`,
    `        girderSpacing ${c.girderSpacing}`,
    `        numGirders ${c.numGirders}`,
    `        deckSlabThickness ${c.deckSlabThickness}`,
    `        wearingCoatThickness ${c.wearingCoatThickness}`,
    `        girderDepth ${c.girderDepth}`,
    `        topFlangeWidth ${c.topFlangeWidth}`,
    `        endBlockWidth ${c.endBlockWidth}`,
    `        webThickness ${c.webThickness}`,
    `        bottomFlangeWidth ${c.bottomFlangeWidth}`,
    `        topFlangeEdgeDepth ${c.topFlangeEdgeDepth}`,
    `        topFlangeHaunchDepth ${c.topFlangeHaunchDepth}`,
    `        bottomFlangeHaunchDepth ${c.bottomFlangeHaunchDepth}`,
    `        bottomFlangeEdgeDepth ${c.bottomFlangeEdgeDepth}`,
    `        clearCoverPrecast ${c.clearCoverPrecast}`,
    `        clearCoverCastInSitu ${c.clearCoverCastInSitu}`,
    `        clearCantilever ${d.clearCantilever}`,
    `        midspanConstLen ${d.midspanConstantLength}`,
    `  )`,
    ``,
    `  (setq oldOsm (getvar "OSMODE") oldLay (getvar "CLAYER"))`,
    `  (setvar "OSMODE" 0)`,
    `  (command "_.CMDECHO" 0)`,
    ``,
    `  ;; --- 2. CREATE STANDARD BRIDGE CAD LAYERS ---`,
    `  (command "_.LAYER" "_M" "BR-CONCRETE" "_C" "7" "" "_LW" "0.35" "" "")`,
    `  (command "_.LAYER" "_M" "BR-REBAR-MAIN" "_C" "1" "" "_LW" "0.30" "" "")`,
    `  (command "_.LAYER" "_M" "BR-REBAR-STIRRUP" "_C" "3" "" "_LW" "0.18" "" "")`,
    `  (command "_.LAYER" "_M" "BR-CABLE" "_C" "5" "" "_LW" "0.35" "" "")`,
    `  (command "_.LAYER" "_M" "BR-DIM" "_C" "4" "" "_LW" "0.13" "" "")`,
    `  (command "_.LAYER" "_M" "BR-TEXT" "_C" "2" "" "_LW" "0.18" "" "")`,
    ``,
    `  ;; --- 3. DRAW SHEET BORDER & TITLE HEADER ---`,
    `  (setvar "CLAYER" "BR-CONCRETE")`,
    `  (command "_.RECTANG" (list 0 0) (list 50000 32000))`,
    `  (setvar "CLAYER" "BR-TEXT")`,
    `  (command "_.TEXT" (list 1200 2000) 450 0 "${safeStr(meta.title)} - ${safeStr(titleBlock.titleSpanSub)}")`,
    `  (command "_.TEXT" (list 1200 1200) 300 0 "CLIENT: ${safeStr(titleBlock.clientLine1)} / ${safeStr(titleBlock.clientLine2)} | CONCRETE: ${safeStr(c.concreteGradePrecast)}/${safeStr(c.concreteGradeCastInSitu)} | STEEL: ${safeStr(c.steelGrade)}")`,
    ``,
  ];

  if (sheetId === 'ss-dim-1' || sheetId === 'lg-dim') {
    lines.push(
      `  ;; --- 4. LONGITUDINAL SUPERSTRUCTURE / GIRDER ELEVATION ---`,
      `  (setvar "CLAYER" "BR-CONCRETE")`,
      `  (command "_.RECTANG" (list 2500 18000) (list (+ 2500 girderLength) (+ 18000 girderDepth)))`,
      `  (command "_.RECTANG" (list (- 2500 (- bearingToExpJoint bearingToGirderEnd)) (+ 18000 girderDepth)) (list (+ 2500 girderLength (- bearingToExpJoint bearingToGirderEnd)) (+ 18000 girderDepth deckSlabThickness)))`,
      `  ;; End Cross Girders & Intermediate Cross Girder`,
      `  (command "_.RECTANG" (list (+ 2500 bearingToGirderEnd (- (/ endCrossGirderThick 2.0))) 18000) (list (+ 2500 bearingToGirderEnd (/ endCrossGirderThick 2.0)) (+ 18000 girderDepth)))`,
      `  (command "_.RECTANG" (list (+ 2500 (/ girderLength 2.0) (- (/ intCrossGirderThick 2.0))) 18000) (list (+ 2500 (/ girderLength 2.0) (/ intCrossGirderThick 2.0)) (+ 18000 girderDepth)))`,
      `  ;; Plan View with ${c.numGirders} Longitudinal Girders`,
      `  (command "_.RECTANG" (list 2500 6000) (list (+ 2500 expJointSpan) (+ 6000 deckWidth)))`,
      `  (setvar "CLAYER" "BR-DIM")`,
      `  (command "_.DIMLINEAR" (list 2500 (+ 18000 girderDepth deckSlabThickness)) (list (+ 2500 girderLength) (+ 18000 girderDepth deckSlabThickness)) (list (+ 2500 (/ girderLength 2.0)) (+ 19500 girderDepth deckSlabThickness)))`,
      `  (command "_.DIMLINEAR" (list 2500 6000) (list 2500 (+ 6000 deckWidth)) (list 1200 (+ 6000 (/ deckWidth 2.0))))`,
    );
  } else if (sheetId === 'ss-dim-2' || sheetId === 'ecg-reinf' || sheetId === 'icg-reinf') {
    lines.push(
      `  ;; --- 4. TRANSVERSE BRIDGE CROSS-SECTION (${c.numGirders} GIRDERS @ ${c.girderSpacing} C/C) ---`,
      `  (setvar "CLAYER" "BR-CONCRETE")`,
      `  ;; Deck Slab & Crash Barriers`,
      `  (command "_.RECTANG" (list 5000 (+ 12000 girderDepth)) (list (+ 5000 deckWidth) (+ 12000 girderDepth deckSlabThickness)))`,
      `  (command "_.RECTANG" (list 5000 (+ 12000 girderDepth deckSlabThickness)) (list (+ 5000 crashBarrierWidth) (+ 12000 girderDepth deckSlabThickness 1050)))`,
      `  (command "_.RECTANG" (list (+ 5000 deckWidth (- crashBarrierWidth)) (+ 12000 girderDepth deckSlabThickness)) (list (+ 5000 deckWidth) (+ 12000 girderDepth deckSlabThickness 1050)))`,
    );
    for (let i = 0; i < c.numGirders; i++) {
      const gx = 5000 + d.clearCantilever + i * c.girderSpacing;
      lines.push(
        `  (command "_.RECTANG" (list ${gx - c.endBlockWidth / 2} 12000) (list ${gx + c.endBlockWidth / 2} (+ 12000 girderDepth)))`
      );
    }
    lines.push(
      `  (setvar "CLAYER" "BR-DIM")`,
      `  (command "_.DIMLINEAR" (list 5000 (+ 12000 girderDepth deckSlabThickness 1100)) (list (+ 5000 deckWidth) (+ 12000 girderDepth deckSlabThickness 1100)) (list (+ 5000 (/ deckWidth 2.0)) (+ 14200 girderDepth deckSlabThickness)))`
    );
  } else if (sheetId === 'cable-sh1' || sheetId === 'end-block-sh2') {
    lines.push(
      `  ;; --- 4. HALF-SPAN GIRDER & PARABOLIC PRESTRESSING CABLE PROFILES ---`,
      `  (setvar "CLAYER" "BR-CONCRETE")`,
      `  (command "_.RECTANG" (list 2500 14000) (list (+ 2500 (/ girderLength 2.0)) (+ 14000 girderDepth)))`,
      `  (setvar "CLAYER" "BR-CABLE")`,
    );
    for (const cab of suite.cableProfile.cables) {
      const pts = suite.cableProfile.xStations
        .map((x, idx) => `(list ${Math.round(2500 + (c.girderLength / 2 - x))} ${Math.round(14000 + (cab.yStations[idx] ?? cab.yMid))})`)
        .join(' ');
      lines.push(`  ;; Cable-${cab.cableNo}: ${cab.strandsLabel} strands, Jacking ${cab.jackingForceT} T, Angle ${cab.emergenceAngleDeg} deg`);
      lines.push(`  (command "_.PLINE" ${pts} "")`);
    }
  } else if (sheetId === 'deck-reinf') {
    lines.push(
      `  ;; --- 4. DECK SLAB TOP & BOTTOM REINFORCEMENT PLANS ---`,
      `  (setvar "CLAYER" "BR-CONCRETE")`,
      `  (command "_.RECTANG" (list 2500 18000) (list (+ 2500 (/ expJointSpan 2.0)) (+ 18000 deckWidth)))`,
      `  (command "_.RECTANG" (list 2500 7000) (list (+ 2500 (/ expJointSpan 2.0)) (+ 7000 deckWidth)))`,
      `  (setvar "CLAYER" "BR-REBAR-MAIN")`,
      `  (command "_.LINE" (list 2600 18150) (list (+ 2400 (/ expJointSpan 2.0)) 18150) "")`,
      `  (command "_.LINE" (list 2600 (+ 18000 deckWidth -150)) (list (+ 2400 (/ expJointSpan 2.0)) (+ 18000 deckWidth -150)) "")`
    );
  } else {
    // Bearing Force Plan
    lines.push(
      `  ;; --- 4. SPHERICAL BEARING LAYOUT PLAN (A1: ${suite.bearingForce.abutment1Bearings.join('/')} | A2: ${suite.bearingForce.abutment2Bearings.join('/')}) ---`,
      `  (setvar "CLAYER" "BR-CONCRETE")`,
      `  (command "_.RECTANG" (list 2500 12000) (list (+ 2500 expJointSpan) (+ 12000 deckWidth)))`,
      `  (setvar "CLAYER" "BR-REBAR-MAIN")`,
    );
    for (let i = 0; i < c.numGirders; i++) {
      const by = 12000 + d.clearCantilever + i * c.girderSpacing;
      lines.push(`  (command "_.CIRCLE" (list (+ 2500 bearingToExpJoint) ${by}) 260)`);
      lines.push(`  (command "_.CIRCLE" (list (+ 2500 expJointSpan (- bearingToExpJoint)) ${by}) 260)`);
    }
  }

  lines.push(
    ``,
    `  (command "_.ZOOM" "_E")`,
    `  (setvar "CLAYER" oldLay)`,
    `  (setvar "OSMODE" oldOsm)`,
    `  (command "_.CMDECHO" 1)`,
    `  (princ "\\n${safeStr(meta.title)} generated using common bridge variables.")`,
    `  (princ)`,
    `)`,
    `(princ "\\nType ${cmd} to draw ${safeStr(meta.shortLabel)}.")`,
    `(princ)`
  );

  return lines.join('\n');
}
