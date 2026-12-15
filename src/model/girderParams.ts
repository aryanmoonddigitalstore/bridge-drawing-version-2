export type BarMarkId =
  | 'a1'
  | 'a2'
  | 'a3'
  | 'b1'
  | 'c1'
  | 'd1'
  | 'd2'
  | 'd3'
  | 'e1'
  | 'e2'
  | 'e3'
  | 'g1'
  | 'h1'
  | 'i1'
  | 'j1'
  | 'j2'
  | 'j3'
  | 'k1'
  | 'k1a'
  | 'm1';

export interface StirrupBarConfig {
  dia: number;
  legs: number;
  spacing: number;
  shapeNote?: string;
}

export interface CountBarConfig {
  dia: number;
  nos: number;
}

export interface GroupedCountBarConfig {
  dia: number;
  groups: number;
  nosPerGroup: number;
  crankLapLength?: number;
}

export interface SpacedHookBarConfig {
  dia: number;
  spacing: number;
  hookLength: number;
  projectionHeight?: number;
  altWith?: 'a1' | 'a2' | 'a3';
}

export interface MeshM1Config {
  dia: number;
  width: number;
  length: number;
  spacingX: number;
  spacingY: number;
  layers: number;
  bearingEdgeOffset: number;
}

export interface GirderGeometryConfig {
  // Longitudinal half-span zones (from girder end to Centerline of Symmetry)
  zone1EndBlock: number; // 2300 mm
  zone2Flare: number; // 2000 mm
  zone3Transition: number; // 1000 mm
  zone4Midspan: number; // 14450 mm
  lapLeftOfFlareEnd: number; // 600 mm
  lapRightOfFlareEnd: number; // 600 mm

  // Section cut positions from left end (mm)
  sectionAX: number; // 1150 mm (in Zone 1)
  sectionBX: number; // 3300 mm (in Zone 2 flare)
  sectionCX: number; // 4800 mm (in Zone 3 transition)
  sectionDX: number; // 7200 mm (in Zone 4 standard I-section)

  // Cross-section concrete dimensions (mm)
  girderDepth: number; // 2400 mm
  deckSlabThickness: number; // 225 mm
  topFlangeWidth: number; // 1000 mm
  topFlangeEdgeDepth: number; // 125 mm
  topFlangeHaunchDepth: number; // 100 mm
  endBlockWidth: number; // 800 mm
  webThickness: number; // 300 mm
  bottomFlangeWidth: number; // 800 mm
  bottomFlangeHaunchDepth: number; // 275 mm
  bottomFlangeEdgeDepth: number; // 250 mm
  clearCover: number; // 40 mm

  // End & Intermediate Cross-Girder Dowels
  endDowelRows: number; // 4 rows shown in elevation
  endDowelProjection: number; // 450 mm
}

export interface RebarScheduleConfig {
  a1: StirrupBarConfig;
  a2: StirrupBarConfig;
  a3: StirrupBarConfig;
  b1: CountBarConfig;
  c1: GroupedCountBarConfig;
  d1: SpacedHookBarConfig;
  d2: SpacedHookBarConfig;
  d3: SpacedHookBarConfig;
  e1: SpacedHookBarConfig;
  e2: SpacedHookBarConfig;
  e3: SpacedHookBarConfig;
  g1: CountBarConfig;
  h1: GroupedCountBarConfig;
  i1: GroupedCountBarConfig;
  j1: SpacedHookBarConfig;
  j2: SpacedHookBarConfig;
  j3: SpacedHookBarConfig;
  k1: GroupedCountBarConfig;
  k1a: GroupedCountBarConfig;
  m1: MeshM1Config;
}

export interface NotesConfig {
  concreteGradeGirder: string;
  concreteGradeDeck: string;
  concreteGradeDiaphragm: string;
  steelGrade: string;
  steelCode: string;
  lapMultiplier: number; // 56 x dia
  maxLapPercent: number; // 50%
  anchorageMultiplier: number; // 35 x dia
  refDrgGA: string;
  refDrgSuperstructure: string;
  refDrgEndBlock: string;
  refDrgCrossGirder: string;
  refDrgDeckSlab: string;
}

export interface RevisionEntry {
  rev: string;
  date: string;
  description: string;
}

export interface TitleBlockConfig {
  clientLine1: string;
  clientLine2: string;
  clientLine3: string;
  projectLine1: string;
  projectLine2: string;
  projectLine3: string;
  projectLine4: string;
  consultantName: string;
  consultantAddr1: string;
  consultantAddr2: string;
  consultantPhone: string;
  drawnBy: string;
  designedBy: string;
  checkedBy: string;
  approvedBy: string;
  date: string;
  status: string;
  titleSpanLabel: string;
  titleForLabel: string;
  titleSpanSub: string;
  drawingNo: string;
  revisions: RevisionEntry[];
}

export interface GirderDrawingParams {
  geometry: GirderGeometryConfig;
  bars: RebarScheduleConfig;
  notes: NotesConfig;
  titleBlock: TitleBlockConfig;
}

export const DEFAULT_GIRDER_PARAMS: GirderDrawingParams = {
  geometry: {
    zone1EndBlock: 2300,
    zone2Flare: 2000,
    zone3Transition: 1000,
    zone4Midspan: 14450,
    lapLeftOfFlareEnd: 600,
    lapRightOfFlareEnd: 600,
    sectionAX: 1150,
    sectionBX: 3300,
    sectionCX: 4800,
    sectionDX: 7200,
    girderDepth: 2400,
    deckSlabThickness: 225,
    topFlangeWidth: 1000,
    topFlangeEdgeDepth: 125,
    topFlangeHaunchDepth: 100,
    endBlockWidth: 800,
    webThickness: 300,
    bottomFlangeWidth: 800,
    bottomFlangeHaunchDepth: 275,
    bottomFlangeEdgeDepth: 250,
    clearCover: 40,
    endDowelRows: 4,
    endDowelProjection: 420,
  },
  bars: {
    a1: { dia: 12, legs: 2, spacing: 150 },
    a2: { dia: 12, legs: 2, spacing: 100, shapeNote: 'VARYING' },
    a3: { dia: 12, legs: 4, spacing: 100, shapeNote: 'SIZE VARYING' },
    b1: { dia: 12, nos: 10 },
    c1: { dia: 10, groups: 2, nosPerGroup: 5 },
    d1: { dia: 10, spacing: 200, hookLength: 140 },
    d2: { dia: 10, spacing: 150, hookLength: 140 },
    d3: { dia: 10, spacing: 100, hookLength: 140 },
    e1: { dia: 12, spacing: 200, hookLength: 150, projectionHeight: 185 },
    e2: { dia: 12, spacing: 150, hookLength: 150, projectionHeight: 185 },
    e3: { dia: 12, spacing: 100, hookLength: 150, projectionHeight: 185 },
    g1: { dia: 16, nos: 6 },
    h1: { dia: 12, groups: 2, nosPerGroup: 12, crankLapLength: 600 },
    i1: { dia: 10, groups: 2, nosPerGroup: 12 },
    j1: { dia: 10, spacing: 200, hookLength: 150, altWith: 'a1' },
    j2: { dia: 10, spacing: 150, hookLength: 150, altWith: 'a2' },
    j3: { dia: 10, spacing: 100, hookLength: 150, altWith: 'a3' },
    k1: { dia: 10, groups: 2, nosPerGroup: 6, crankLapLength: 600 },
    k1a: { dia: 10, groups: 2, nosPerGroup: 6, crankLapLength: 600 },
    m1: {
      dia: 8,
      width: 675,
      length: 675,
      spacingX: 75,
      spacingY: 75,
      layers: 2,
      bearingEdgeOffset: 150,
    },
  },
  notes: {
    concreteGradeGirder: 'M40',
    concreteGradeDeck: 'M40',
    concreteGradeDiaphragm: 'M40',
    steelGrade: 'Fe-415',
    steelCode: 'IS:1786',
    lapMultiplier: 56,
    maxLapPercent: 50,
    anchorageMultiplier: 35,
    refDrgGA: '-------------------',
    refDrgSuperstructure: '-------------------',
    refDrgEndBlock: '-------------------',
    refDrgCrossGirder: '-------------------',
    refDrgDeckSlab: '-------------------',
  },
  titleBlock: {
    clientLine1: 'EXECUTIVE ENGINEER',
    clientLine2: 'PWD R&B DIVISION KATRA',
    clientLine3: 'JAMMU',
    projectLine1: 'CONSTRUCTION OF 45 m SPAN PSC I-GIRDER',
    projectLine2: 'DOUBLE LANE STANDALONE BRIDGE NEAR',
    projectLine3: 'UPGRADATION OF ROAD OF KOTLI TO SHIKARI',
    projectLine4: 'Km 6th RD 925-975',
    consultantName: 'DESIGN LINE CONSULTANCY SERVICES',
    consultantAddr1: 'SCO 752-754 , 7TH FLOOR ,SATYA THE HIVE,',
    consultantAddr2: 'SECTOR 102, GURUGRAM-122505',
    consultantPhone: 'MB. 09818438983',
    drawnBy: 'ALI',
    designedBy: 'HT',
    checkedBy: 'AK',
    approvedBy: 'AK',
    date: 'NOVEMBER 2026',
    status: 'REASI J&K',
    titleSpanLabel: '45.000',
    titleForLabel: '------------------------------',
    titleSpanSub: '(SPAN 1x45.0m)',
    drawingNo: '-------------------',
    revisions: [
      { rev: '', date: '', description: '' },
      { rev: '', date: '', description: '' },
      { rev: '', date: '', description: '' },
    ],
  },
};

export interface GirderPreset {
  id: string;
  label: string;
  summary: string;
  params: GirderDrawingParams;
}

export const GIRDER_PRESETS: GirderPreset[] = [
  {
    id: 'ref-45m',
    label: '45.0m PSC L-Girder (Reference Sheet)',
    summary: 'Exact 19750 mm half-girder (2300 + 2000 + 1000 + 14450) from attached drawing',
    params: DEFAULT_GIRDER_PARAMS,
  },
  {
    id: 'med-35m',
    label: '35.0m PSC I-Girder Variant',
    summary: '17000 mm half-girder, 2100 mm depth, Fe-500D reinforcement',
    params: {
      ...DEFAULT_GIRDER_PARAMS,
      geometry: {
        ...DEFAULT_GIRDER_PARAMS.geometry,
        zone1EndBlock: 2000,
        zone2Flare: 1800,
        zone3Transition: 900,
        zone4Midspan: 12300,
        sectionAX: 1000,
        sectionBX: 2900,
        sectionCX: 4250,
        sectionDX: 6400,
        girderDepth: 2100,
        topFlangeWidth: 950,
        endBlockWidth: 750,
        bottomFlangeWidth: 750,
        webThickness: 280,
      },
      bars: {
        ...DEFAULT_GIRDER_PARAMS.bars,
        g1: { dia: 16, nos: 5 },
        h1: { dia: 12, groups: 2, nosPerGroup: 10, crankLapLength: 600 },
        i1: { dia: 10, groups: 2, nosPerGroup: 10 },
      },
      notes: {
        ...DEFAULT_GIRDER_PARAMS.notes,
        concreteGradeGirder: 'M45',
        steelGrade: 'Fe-500D',
      },
      titleBlock: {
        ...DEFAULT_GIRDER_PARAMS.titleBlock,
        titleSpanLabel: '35.000',
        titleSpanSub: '(SPAN 1x35.0m)',
      },
    },
  },
  {
    id: 'heavy-50m',
    label: '50.0m Heavy Highway L-Girder',
    summary: '24500 mm half-girder, 2700 mm depth, 20mm g1 soffit bars & 750mm m1 mesh',
    params: {
      ...DEFAULT_GIRDER_PARAMS,
      geometry: {
        ...DEFAULT_GIRDER_PARAMS.geometry,
        zone1EndBlock: 2600,
        zone2Flare: 2200,
        zone3Transition: 1200,
        zone4Midspan: 18500,
        sectionAX: 1300,
        sectionBX: 3700,
        sectionCX: 5400,
        sectionDX: 8200,
        girderDepth: 2700,
        topFlangeWidth: 1150,
        endBlockWidth: 900,
        bottomFlangeWidth: 900,
        webThickness: 320,
      },
      bars: {
        ...DEFAULT_GIRDER_PARAMS.bars,
        b1: { dia: 12, nos: 12 },
        g1: { dia: 20, nos: 8 },
        h1: { dia: 12, groups: 2, nosPerGroup: 14, crankLapLength: 650 },
        i1: { dia: 12, groups: 2, nosPerGroup: 14 },
        m1: {
          dia: 10,
          width: 750,
          length: 750,
          spacingX: 75,
          spacingY: 75,
          layers: 2,
          bearingEdgeOffset: 160,
        },
      },
      notes: {
        ...DEFAULT_GIRDER_PARAMS.notes,
        concreteGradeGirder: 'M50',
        steelGrade: 'Fe-500D',
      },
      titleBlock: {
        ...DEFAULT_GIRDER_PARAMS.titleBlock,
        titleSpanLabel: '50.000',
        titleSpanSub: '(SPAN 1x50.0m)',
      },
    },
  },
];

export interface ValidationIssue {
  field: string;
  message: string;
}

export function validateGirderParams(params: GirderDrawingParams): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const g = params.geometry;

  if (g.zone1EndBlock < 500 || g.zone1EndBlock > 10000) {
    issues.push({ field: 'zone1EndBlock', message: 'End block zone L1 must be between 500 and 10000 mm.' });
  }
  if (g.zone2Flare < 500 || g.zone2Flare > 10000) {
    issues.push({ field: 'zone2Flare', message: 'Flare zone L2 must be between 500 and 10000 mm.' });
  }
  if (g.zone3Transition < 300 || g.zone3Transition > 10000) {
    issues.push({ field: 'zone3Transition', message: 'Transition zone L3 must be between 300 and 10000 mm.' });
  }
  if (g.zone4Midspan < 1000 || g.zone4Midspan > 40000) {
    issues.push({ field: 'zone4Midspan', message: 'Midspan zone L4 must be between 1000 and 40000 mm.' });
  }
  if (g.webThickness >= g.endBlockWidth) {
    issues.push({
      field: 'webThickness',
      message: `Web thickness (${g.webThickness} mm) must be smaller than End Block width (${g.endBlockWidth} mm).`,
    });
  }
  if (g.webThickness >= g.bottomFlangeWidth) {
    issues.push({
      field: 'bottomFlangeWidth',
      message: `Bottom flange width (${g.bottomFlangeWidth} mm) must exceed web thickness (${g.webThickness} mm).`,
    });
  }
  if (g.topFlangeWidth < g.endBlockWidth) {
    issues.push({
      field: 'topFlangeWidth',
      message: `Top flange width (${g.topFlangeWidth} mm) must be at least End Block width (${g.endBlockWidth} mm).`,
    });
  }
  const minDepth =
    g.topFlangeEdgeDepth +
    g.topFlangeHaunchDepth +
    g.bottomFlangeHaunchDepth +
    g.bottomFlangeEdgeDepth +
    400;
  if (g.girderDepth < minDepth) {
    issues.push({
      field: 'girderDepth',
      message: `Girder depth (${g.girderDepth} mm) must be at least ${minDepth} mm to fit flanges and web.`,
    });
  }
  if (g.clearCover < 15 || g.clearCover > 100) {
    issues.push({ field: 'clearCover', message: 'Clear cover must be between 15 and 100 mm.' });
  }
  if (params.bars.m1.spacingX < 25 || params.bars.m1.spacingY < 25) {
    issues.push({ field: 'm1.spacing', message: 'Mesh m1 bar spacing must be at least 25 mm.' });
  }

  return issues;
}
