/**
 * Declarative Parametric Multi-View 2D Bridge Drawing Template Engine
 *
 * Powers built-in multi-view bridge templates (RCC Box Culvert, RCC T-Beam & Deck Slab)
 * as well as AI-synthesized custom parametric 2D bridge templates with:
 *   1. Categorized input variables: Concrete Sizes (mm), Bar Diameters (mm), Spacings (mm c/c), Counts
 *   2. Safe deterministic recursive-descent algebraic formula evaluation (never eval / new Function)
 *   3. Multi-view ISO A1 2D CAD sheet layout (Longitudinal Elevation/Section, Plan, Cross-Section, Schedule & Notes)
 *   4. Live Bar Bending Schedule (BBS) steel weight takeoff
 *   5. OSNAP-safe native-DIMENSION AutoCAD AutoLISP (.LSP) script generation
 */

export type BridgeVariableCategory = 'size' | 'dia' | 'spacing' | 'count';

export interface BridgeVariableSpec {
  key: string;
  label: string;
  category: BridgeVariableCategory;
  unit: 'mm' | 'mm Φ' | 'mm c/c' | 'nos';
  defaultValue: number;
  min: number;
  max: number;
  step?: number;
  barMark?: string;
  group?: string;
}

export type ParametricExpr = number | string;

export type BridgePrimitiveSpec =
  | {
      kind: 'rect';
      layer: 'concrete' | 'void' | 'rebar' | 'stirrup' | 'dim';
      x: ParametricExpr;
      y: ParametricExpr;
      w: ParametricExpr;
      h: ParametricExpr;
      dashed?: boolean;
    }
  | {
      kind: 'polygon';
      layer: 'concrete' | 'void' | 'rebar';
      /** Array of [xExpr, yExpr] in local view mm coordinates (origin at top-left of view model box) */
      points: Array<[ParametricExpr, ParametricExpr]>;
      closed?: boolean;
      dashed?: boolean;
    }
  | {
      kind: 'rebarLine';
      barMark: string;
      x1: ParametricExpr;
      y1: ParametricExpr;
      x2: ParametricExpr;
      y2: ParametricExpr;
      hookStartDy?: ParametricExpr;
      hookEndDy?: ParametricExpr;
      hookStartDx?: ParametricExpr;
      hookEndDx?: ParametricExpr;
      dashed?: boolean;
    }
  | {
      kind: 'stirrupLoop';
      barMark: string;
      x: ParametricExpr;
      y: ParametricExpr;
      w: ParametricExpr;
      h: ParametricExpr;
    }
  | {
      kind: 'rebarDotArray';
      barMark: string;
      x1: ParametricExpr;
      y1: ParametricExpr;
      x2: ParametricExpr;
      y2: ParametricExpr;
      /** Either explicit count expression or spacing expression along segment length */
      count?: ParametricExpr;
      spacing?: ParametricExpr;
      radiusMm?: ParametricExpr;
    }
  | {
      kind: 'rebarLineArray';
      barMark: string;
      /** Repeats a segment from (startX, startY)->(endX, endY) along (stepAxis: 'x' | 'y') over spanExpr at spacingExpr */
      axis: 'x' | 'y';
      spanStart: ParametricExpr;
      spanEnd: ParametricExpr;
      spacing: ParametricExpr;
      segStart: ParametricExpr;
      segEnd: ParametricExpr;
      dashed?: boolean;
    }
  | {
      kind: 'dimH';
      x1: ParametricExpr;
      x2: ParametricExpr;
      y: ParametricExpr;
      extY1?: ParametricExpr;
      extY2?: ParametricExpr;
      labelExpr?: ParametricExpr;
      prefix?: string;
      suffix?: string;
    }
  | {
      kind: 'dimV';
      x: ParametricExpr;
      y1: ParametricExpr;
      y2: ParametricExpr;
      extX1?: ParametricExpr;
      extX2?: ParametricExpr;
      labelExpr?: ParametricExpr;
      prefix?: string;
      suffix?: string;
    }
  | {
      kind: 'callout';
      barMark: string;
      targetX: ParametricExpr;
      targetY: ParametricExpr;
      bubbleX: ParametricExpr;
      bubbleY: ParametricExpr;
      suffixExpr?: string;
    }
  | {
      kind: 'centerline';
      x1: ParametricExpr;
      y1: ParametricExpr;
      x2: ParametricExpr;
      y2: ParametricExpr;
      label?: string;
    }
  | {
      kind: 'noteText';
      x: ParametricExpr;
      y: ParametricExpr;
      text: string;
    };

export interface Bridge2DViewSpec {
  id: string;
  title: string;
  subtitle?: string;
  scaleLabel: string;
  /** Top-left placement on the ISO A1 SVG CAD sheet (2384 x 1684) */
  sheetX: number;
  sheetY: number;
  /** Uniform mm -> SVG sheet pixels scale (e.g. 0.08 means 10,000 mm = 800 px) */
  mmToSheetPx: number;
  /** Nominal bounding box in mm for camera focus & title placement */
  modelWidthMm: ParametricExpr;
  modelHeightMm: ParametricExpr;
  primitives: BridgePrimitiveSpec[];
}

export interface BridgeBbsItemSpec {
  barMark: string;
  description: string;
  zoneLabel: string;
  shapeLabel: string;
  diaKey: string;
  spacingKey?: string;
  countExpr: ParametricExpr;
  cuttingLengthExpr: ParametricExpr;
}

export interface DeclarativeBridgeTemplate {
  id: string;
  name: string;
  bridgeType: string;
  bridgeTypeCode?: string;
  codeStandard: string;
  description: string;
  lispCommand: string;
  refPdfPath?: string;
  refImagePath?: string;
  source: 'builtin' | 'ai-generated';
  createdAt?: string;
  sheetMeta: {
    drawingNo: string;
    projectTitle: string;
    concreteGrade: string;
    steelGrade: string;
    notes: string[];
  };
  variables: BridgeVariableSpec[];
  derivedFormulas?: Record<string, ParametricExpr>;
  views: Bridge2DViewSpec[];
  bbsItems: BridgeBbsItemSpec[];
}

export type BridgeVariableValues = Record<string, number>;

export interface ComputedBridgeBbsRow {
  barMark: string;
  description: string;
  zoneLabel: string;
  shapeLabel: string;
  dia: number;
  spacingOrCountLabel: string;
  barsTotal: number;
  cuttingLengthMm: number;
  unitWeightKgPerM: number;
  totalLengthM: number;
  totalWeightKg: number;
}

// ============================================================================
// Safe Recursive-Descent Formula Evaluator (Zero eval / Function usage)
// ============================================================================

type FormulaToken =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenizeFormula(expr: string): FormulaToken[] {
  const tokens: FormulaToken[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let start = i;
      while (i < expr.length && /[0-9.]/.test(expr[i])) i++;
      const num = Number(expr.slice(start, i));
      tokens.push({ type: 'num', value: Number.isFinite(num) ? num : 0 });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let start = i;
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) i++;
      tokens.push({ type: 'id', value: expr.slice(start, i) });
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    i++;
  }
  return tokens;
}

export function evalParametricExpr(
  expr: ParametricExpr | undefined,
  scope: Record<string, number>,
  fallback = 0
): number {
  if (expr === undefined || expr === null) return fallback;
  if (typeof expr === 'number') return Number.isFinite(expr) ? expr : fallback;
  const trimmed = String(expr).trim();
  if (!trimmed) return fallback;
  const directNum = Number(trimmed);
  if (Number.isFinite(directNum)) return directNum;

  const tokens = tokenizeFormula(trimmed);
  if (tokens.length === 0) return fallback;
  let pos = 0;

  const peek = (): FormulaToken | undefined => tokens[pos];
  const consume = (): FormulaToken | undefined => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const right = parseTerm();
        left = t.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseFactor();
    while (true) {
      const t = peek();
      if (t && t.type === 'op' && (t.value === '*' || t.value === '/')) {
        consume();
        const right = parseFactor();
        left = t.value === '*' ? left * right : Math.abs(right) < 1e-9 ? 0 : left / right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseFactor(): number {
    const t = peek();
    if (!t) return 0;

    if (t.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const val = parseFactor();
      return t.value === '-' ? -val : val;
    }

    if (t.type === 'num') {
      consume();
      return t.value;
    }

    if (t.type === 'lparen') {
      consume();
      const inner = parseExpression();
      if (peek()?.type === 'rparen') consume();
      return inner;
    }

    if (t.type === 'id') {
      consume();
      const name = t.value;
      if (peek()?.type === 'lparen') {
        consume(); // '('
        const args: number[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseExpression());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpression());
          }
        }
        if (peek()?.type === 'rparen') consume();
        switch (name) {
          case 'min':
            return args.length > 0 ? Math.min(...args) : 0;
          case 'max':
            return args.length > 0 ? Math.max(...args) : 0;
          case 'round':
            return Math.round(args[0] ?? 0);
          case 'ceil':
            return Math.ceil(args[0] ?? 0);
          case 'floor':
            return Math.floor(args[0] ?? 0);
          case 'abs':
            return Math.abs(args[0] ?? 0);
          case 'sqrt':
            return Math.sqrt(Math.max(0, args[0] ?? 0));
          default:
            return args[0] ?? 0;
        }
      }
      return Number.isFinite(scope[name]) ? scope[name] : 0;
    }

    consume();
    return 0;
  }

  try {
    const val = parseExpression();
    return Number.isFinite(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

export function interpolateTemplateText(
  raw: string,
  scope: Record<string, number>
): string {
  return raw.replace(/\{([^{}]+)\}/g, (_m, inner: string) => {
    const val = evalParametricExpr(inner, scope, NaN);
    return Number.isFinite(val) ? String(Math.round(val)) : inner;
  });
}

export function getDefaultVariableValues(
  template: DeclarativeBridgeTemplate
): BridgeVariableValues {
  const out: BridgeVariableValues = {};
  for (const v of template.variables) {
    out[v.key] = v.defaultValue;
  }
  return out;
}

export function buildEvaluationScope(
  template: DeclarativeBridgeTemplate,
  values: BridgeVariableValues
): Record<string, number> {
  const scope: Record<string, number> = {};
  for (const v of template.variables) {
    const raw = values[v.key];
    scope[v.key] = Number.isFinite(raw) ? raw : v.defaultValue;
  }
  if (template.derivedFormulas) {
    for (const [k, expr] of Object.entries(template.derivedFormulas)) {
      scope[k] = evalParametricExpr(expr, scope, 0);
    }
  }
  return scope;
}

export function computeDeclarativeBridgeBbs(
  template: DeclarativeBridgeTemplate,
  values: BridgeVariableValues
): ComputedBridgeBbsRow[] {
  const scope = buildEvaluationScope(template, values);
  return template.bbsItems.map((item) => {
    const dia = Math.max(6, Math.round(scope[item.diaKey] ?? 12));
    const spacingVal = item.spacingKey ? Math.round(scope[item.spacingKey] ?? 150) : null;
    const barsTotal = Math.max(1, Math.round(evalParametricExpr(item.countExpr, scope, 1)));
    const cuttingLengthMm = Math.max(
      100,
      Math.round(evalParametricExpr(item.cuttingLengthExpr, scope, 1000))
    );
    const unitWeightKgPerM = Number(((dia * dia) / 162.2).toFixed(3));
    const totalLengthM = Number(((barsTotal * cuttingLengthMm) / 1000).toFixed(2));
    const totalWeightKg = Number((totalLengthM * unitWeightKgPerM).toFixed(2));
    const spacingOrCountLabel = spacingVal
      ? `${dia}Φ @ ${spacingVal} c/c`
      : `${barsTotal} Nos - ${dia}Φ`;

    return {
      barMark: item.barMark,
      description: item.description,
      zoneLabel: item.zoneLabel,
      shapeLabel: item.shapeLabel,
      dia,
      spacingOrCountLabel,
      barsTotal,
      cuttingLengthMm,
      unitWeightKgPerM,
      totalLengthM,
      totalWeightKg,
    };
  });
}

// ============================================================================
// Built-In Template 2: RCC Box Culvert / Portal Frame Bridge
// ============================================================================

export const RCC_BOX_CULVERT_TEMPLATE: DeclarativeBridgeTemplate = {
  id: 'rcc-box-culvert',
  name: 'RCC Single-Cell Box Culvert / Underpass Bridge',
  bridgeType: 'Box Culvert / Portal Frame',
  codeStandard: 'IRC:112-2020 & IRC:6 Class 70R / AA',
  description:
    'Complete 4-view 2D bridge reinforcement drawing with Transverse Barrel Cross-Section (haunch bars & inner/outer faces), Longitudinal Barrel Section, Top/Bottom Slab Half-Plan, and Bar Schedule.',
  lispCommand: 'BOXCULVERT',
  source: 'builtin',
  sheetMeta: {
    drawingNo: 'BC-102-RF-01',
    projectTitle: 'PARAMETRIC REINFORCEMENT DETAILS OF RCC SINGLE-CELL BOX CULVERT',
    concreteGrade: 'M35 (IRC:112)',
    steelGrade: 'Fe500D (IS:1786)',
    notes: [
      '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE SPECIFIED.',
      '2. CONCRETE GRADE M35 & REINFORCEMENT HYSD Fe500D CONFORMING TO IS:1786.',
      '3. CLEAR COVER TO OUTER REINFORCEMENT SHALL BE {clearCover} MM ON ALL EARTH/WATER FACES.',
      '4. CORNER HAUNCHES {haunchSize}x{haunchSize} MM PROVIDED AT ALL FOUR INTERNAL CORNERS.',
      '5. LAP LENGTH = 50 x BAR DIA; STAGGER LAPS BY MINIMUM 1.3 x LAP LENGTH.',
      '6. PROVIDE 100 DIA PVC WEEP HOLES @ 1500 C/C STAGGERED IN SIDE WALLS.',
    ],
  },
  variables: [
    // Concrete Size Variables
    { key: 'clearSpan', label: 'Internal Clear Span (B)', category: 'size', unit: 'mm', defaultValue: 4500, min: 1500, max: 12000, step: 100, group: 'Concrete Geometry' },
    { key: 'clearHeight', label: 'Internal Clear Height (H)', category: 'size', unit: 'mm', defaultValue: 3600, min: 1500, max: 9000, step: 100, group: 'Concrete Geometry' },
    { key: 'topSlabThick', label: 'Top Slab Thickness', category: 'size', unit: 'mm', defaultValue: 450, min: 220, max: 1200, step: 10, group: 'Concrete Geometry' },
    { key: 'botSlabThick', label: 'Bottom Raft Thickness', category: 'size', unit: 'mm', defaultValue: 500, min: 250, max: 1400, step: 10, group: 'Concrete Geometry' },
    { key: 'wallThick', label: 'Vertical Wall Thickness', category: 'size', unit: 'mm', defaultValue: 450, min: 220, max: 1200, step: 10, group: 'Concrete Geometry' },
    { key: 'haunchSize', label: 'Corner Haunch (HxV)', category: 'size', unit: 'mm', defaultValue: 300, min: 150, max: 750, step: 25, group: 'Concrete Geometry' },
    { key: 'barrelLength', label: 'Barrel Carriageway Length', category: 'size', unit: 'mm', defaultValue: 12000, min: 4000, max: 36000, step: 250, group: 'Concrete Geometry' },
    { key: 'shearKeyDepth', label: 'Base Shear Key Depth', category: 'size', unit: 'mm', defaultValue: 350, min: 0, max: 900, step: 25, group: 'Concrete Geometry' },
    { key: 'clearCover', label: 'Clear Concrete Cover', category: 'size', unit: 'mm', defaultValue: 50, min: 30, max: 75, step: 5, group: 'Concrete Geometry' },
    // Bar Diameter Variables
    { key: 'b1Dia', label: '(B1) Top Slab Bottom Main Dia', category: 'dia', unit: 'mm Φ', defaultValue: 20, min: 10, max: 32, step: 2, barMark: 'B1', group: 'Bar Diameters' },
    { key: 'b2Dia', label: '(B2) Top Slab Outer Face Dia', category: 'dia', unit: 'mm Φ', defaultValue: 16, min: 10, max: 32, step: 2, barMark: 'B2', group: 'Bar Diameters' },
    { key: 'b3Dia', label: '(B3) Bottom Raft Inner Top Dia', category: 'dia', unit: 'mm Φ', defaultValue: 20, min: 12, max: 32, step: 2, barMark: 'B3', group: 'Bar Diameters' },
    { key: 'b4Dia', label: '(B4) Bottom Raft Outer Base Dia', category: 'dia', unit: 'mm Φ', defaultValue: 16, min: 10, max: 32, step: 2, barMark: 'B4', group: 'Bar Diameters' },
    { key: 'w1Dia', label: '(W1) Wall Outer Vertical U/Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 20, min: 12, max: 32, step: 2, barMark: 'W1', group: 'Bar Diameters' },
    { key: 'w2Dia', label: '(W2) Wall Inner Vertical Dia', category: 'dia', unit: 'mm Φ', defaultValue: 16, min: 10, max: 28, step: 2, barMark: 'W2', group: 'Bar Diameters' },
    { key: 'h1Dia', label: '(H1) Diagonal Corner Haunch Dia', category: 'dia', unit: 'mm Φ', defaultValue: 16, min: 12, max: 25, step: 2, barMark: 'H1', group: 'Bar Diameters' },
    { key: 'd1Dia', label: '(D1) Longitudinal Distribution Dia', category: 'dia', unit: 'mm Φ', defaultValue: 12, min: 10, max: 20, step: 2, barMark: 'D1', group: 'Bar Diameters' },
    // Bar Spacing Variables
    { key: 'b1Spacing', label: '(B1/B2) Top Slab Main Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 150, min: 75, max: 300, step: 10, barMark: 'B1', group: 'Bar Spacings' },
    { key: 'b3Spacing', label: '(B3/B4) Bottom Raft Main Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 150, min: 75, max: 300, step: 10, barMark: 'B3', group: 'Bar Spacings' },
    { key: 'w1Spacing', label: '(W1/W2) Wall Vertical Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 150, min: 75, max: 300, step: 10, barMark: 'W1', group: 'Bar Spacings' },
    { key: 'h1Spacing', label: '(H1) Corner Haunch Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 150, min: 75, max: 300, step: 10, barMark: 'H1', group: 'Bar Spacings' },
    { key: 'd1Spacing', label: '(D1) Longitudinal Dist. Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 200, min: 100, max: 300, step: 25, barMark: 'D1', group: 'Bar Spacings' },
  ],
  derivedFormulas: {
    totalWidth: 'clearSpan + 2 * wallThick',
    totalHeight: 'clearHeight + topSlabThick + botSlabThick',
    halfBarrel: 'barrelLength / 2',
  },
  views: [
    {
      id: 'transverse_section',
      title: 'SECTION A-A (TRANSVERSE BARREL CROSS-SECTION)',
      subtitle: 'SHOWING MAIN SLAB, WALL & HAUNCH REINFORCEMENT',
      scaleLabel: 'SCALE 1:25',
      sheetX: 95,
      sheetY: 135,
      mmToSheetPx: 0.11,
      modelWidthMm: 'totalWidth',
      modelHeightMm: 'totalHeight + shearKeyDepth',
      primitives: [
        // Outer Box Concrete
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'totalWidth', h: 'totalHeight' },
        // Base Left & Right Shear Keys
        {
          kind: 'rect',
          layer: 'concrete',
          x: 0,
          y: 'totalHeight',
          w: 'wallThick',
          h: 'shearKeyDepth',
        },
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'totalWidth - wallThick',
          y: 'totalHeight',
          w: 'wallThick',
          h: 'shearKeyDepth',
        },
        // Inner Cell Void Polygon with 4 Haunches
        {
          kind: 'polygon',
          layer: 'concrete',
          closed: true,
          points: [
            ['wallThick + haunchSize', 'topSlabThick'],
            ['wallThick + clearSpan - haunchSize', 'topSlabThick'],
            ['wallThick + clearSpan', 'topSlabThick + haunchSize'],
            ['wallThick + clearSpan', 'topSlabThick + clearHeight - haunchSize'],
            ['wallThick + clearSpan - haunchSize', 'topSlabThick + clearHeight'],
            ['wallThick + haunchSize', 'topSlabThick + clearHeight'],
            ['wallThick', 'topSlabThick + clearHeight - haunchSize'],
            ['wallThick', 'topSlabThick + haunchSize'],
          ],
        },
        // B2 Top Slab Outer Top Rebar
        {
          kind: 'rebarLine',
          barMark: 'B2',
          x1: 'clearCover',
          y1: 'clearCover',
          x2: 'totalWidth - clearCover',
          y2: 'clearCover',
          hookStartDy: 'topSlabThick - 2 * clearCover',
          hookEndDy: 'topSlabThick - 2 * clearCover',
        },
        // B1 Top Slab Inner Bottom Main Rebar
        {
          kind: 'rebarLine',
          barMark: 'B1',
          x1: 'clearCover + 20',
          y1: 'topSlabThick - clearCover',
          x2: 'totalWidth - clearCover - 20',
          y2: 'topSlabThick - clearCover',
          hookStartDy: '-(topSlabThick - 2 * clearCover)',
          hookEndDy: '-(topSlabThick - 2 * clearCover)',
        },
        // B3 Bottom Raft Inner Top Main Rebar
        {
          kind: 'rebarLine',
          barMark: 'B3',
          x1: 'clearCover + 20',
          y1: 'topSlabThick + clearHeight + clearCover',
          x2: 'totalWidth - clearCover - 20',
          y2: 'topSlabThick + clearHeight + clearCover',
          hookStartDy: 'botSlabThick - 2 * clearCover',
          hookEndDy: 'botSlabThick - 2 * clearCover',
        },
        // B4 Bottom Raft Outer Bottom Rebar
        {
          kind: 'rebarLine',
          barMark: 'B4',
          x1: 'clearCover',
          y1: 'totalHeight - clearCover',
          x2: 'totalWidth - clearCover',
          y2: 'totalHeight - clearCover',
          hookStartDy: '-(botSlabThick - 2 * clearCover)',
          hookEndDy: '-(botSlabThick - 2 * clearCover)',
        },
        // W1 Left & Right Outer Wall Vertical Bars
        {
          kind: 'rebarLine',
          barMark: 'W1',
          x1: 'clearCover',
          y1: 'clearCover + 25',
          x2: 'clearCover',
          y2: 'totalHeight + shearKeyDepth - clearCover',
          hookStartDx: 'wallThick - 2 * clearCover',
          hookEndDx: 'wallThick - 2 * clearCover',
        },
        {
          kind: 'rebarLine',
          barMark: 'W1',
          x1: 'totalWidth - clearCover',
          y1: 'clearCover + 25',
          x2: 'totalWidth - clearCover',
          y2: 'totalHeight + shearKeyDepth - clearCover',
          hookStartDx: '-(wallThick - 2 * clearCover)',
          hookEndDx: '-(wallThick - 2 * clearCover)',
        },
        // W2 Left & Right Inner Wall Vertical Bars
        {
          kind: 'rebarLine',
          barMark: 'W2',
          x1: 'wallThick - clearCover',
          y1: 'clearCover + 35',
          x2: 'wallThick - clearCover',
          y2: 'totalHeight - clearCover - 25',
        },
        {
          kind: 'rebarLine',
          barMark: 'W2',
          x1: 'totalWidth - wallThick + clearCover',
          y1: 'clearCover + 35',
          x2: 'totalWidth - wallThick + clearCover',
          y2: 'totalHeight - clearCover - 25',
        },
        // H1 Four Corner Diagonal Haunch Bars
        {
          kind: 'rebarLine',
          barMark: 'H1',
          x1: 'wallThick - clearCover - 120',
          y1: 'topSlabThick + haunchSize + 140',
          x2: 'wallThick + haunchSize + 140',
          y2: 'topSlabThick - clearCover - 120',
        },
        {
          kind: 'rebarLine',
          barMark: 'H1',
          x1: 'totalWidth - wallThick - haunchSize - 140',
          y1: 'topSlabThick - clearCover - 120',
          x2: 'totalWidth - wallThick + clearCover + 120',
          y2: 'topSlabThick + haunchSize + 140',
        },
        {
          kind: 'rebarLine',
          barMark: 'H1',
          x1: 'wallThick - clearCover - 120',
          y1: 'topSlabThick + clearHeight - haunchSize - 140',
          x2: 'wallThick + haunchSize + 140',
          y2: 'topSlabThick + clearHeight + clearCover + 120',
        },
        {
          kind: 'rebarLine',
          barMark: 'H1',
          x1: 'totalWidth - wallThick - haunchSize - 140',
          y1: 'topSlabThick + clearHeight + clearCover + 120',
          x2: 'totalWidth - wallThick + clearCover + 120',
          y2: 'topSlabThick + clearHeight - haunchSize - 140',
        },
        // D1 Longitudinal Distribution Dots across Top Slab, Bottom Raft & Walls
        {
          kind: 'rebarDotArray',
          barMark: 'D1',
          x1: 'clearCover + 90',
          y1: 'clearCover + 28',
          x2: 'totalWidth - clearCover - 90',
          y2: 'clearCover + 28',
          spacing: 'd1Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'D1',
          x1: 'clearCover + 90',
          y1: 'topSlabThick - clearCover - 28',
          x2: 'totalWidth - clearCover - 90',
          y2: 'topSlabThick - clearCover - 28',
          spacing: 'd1Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'D1',
          x1: 'clearCover + 90',
          y1: 'topSlabThick + clearHeight + clearCover + 28',
          x2: 'totalWidth - clearCover - 90',
          y2: 'topSlabThick + clearHeight + clearCover + 28',
          spacing: 'd1Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'D1',
          x1: 'clearCover + 90',
          y1: 'totalHeight - clearCover - 28',
          x2: 'totalWidth - clearCover - 90',
          y2: 'totalHeight - clearCover - 28',
          spacing: 'd1Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'D1',
          x1: 'clearCover + 28',
          y1: 'topSlabThick + 120',
          x2: 'clearCover + 28',
          y2: 'topSlabThick + clearHeight - 120',
          spacing: 'd1Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'D1',
          x1: 'totalWidth - clearCover - 28',
          y1: 'topSlabThick + 120',
          x2: 'totalWidth - clearCover - 28',
          y2: 'topSlabThick + clearHeight - 120',
          spacing: 'd1Spacing',
        },
        // Centerline
        {
          kind: 'centerline',
          x1: 'totalWidth / 2',
          y1: -620,
          x2: 'totalWidth / 2',
          y2: 'totalHeight + 180',
          label: 'CL BOX',
        },
        // Dimensions
        { kind: 'dimH', x1: 0, x2: 'wallThick', y: -200, extY1: 0, extY2: 0 },
        { kind: 'dimH', x1: 'wallThick', x2: 'wallThick + clearSpan', y: -200, extY1: 0, extY2: 0 },
        { kind: 'dimH', x1: 'wallThick + clearSpan', x2: 'totalWidth', y: -200, extY1: 0, extY2: 0 },
        { kind: 'dimH', x1: 0, x2: 'totalWidth', y: -410, extY1: 0, extY2: 0 },
        { kind: 'dimV', x: -240, y1: 0, y2: 'topSlabThick', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: -240, y1: 'topSlabThick', y2: 'topSlabThick + clearHeight', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: -240, y1: 'topSlabThick + clearHeight', y2: 'totalHeight', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: -470, y1: 0, y2: 'totalHeight', extX1: 0, extX2: 0 },
        // Callouts
        { kind: 'callout', barMark: 'B2', targetX: 'totalWidth * 0.24', targetY: 'clearCover', bubbleX: 'totalWidth * 0.18', bubbleY: -640, suffixExpr: '{b2Dia}Φ@{b1Spacing}' },
        { kind: 'callout', barMark: 'B1', targetX: 'totalWidth * 0.65', targetY: 'topSlabThick - clearCover', bubbleX: 'totalWidth * 0.65', bubbleY: 'topSlabThick + 380', suffixExpr: '{b1Dia}Φ@{b1Spacing}' },
        { kind: 'callout', barMark: 'B3', targetX: 'totalWidth * 0.35', targetY: 'topSlabThick + clearHeight + clearCover', bubbleX: 'totalWidth * 0.35', bubbleY: 'topSlabThick + clearHeight - 380', suffixExpr: '{b3Dia}Φ@{b3Spacing}' },
        { kind: 'callout', barMark: 'B4', targetX: 'totalWidth * 0.68', targetY: 'totalHeight - clearCover', bubbleX: 'totalWidth * 0.68', bubbleY: 'totalHeight + 440', suffixExpr: '{b4Dia}Φ@{b3Spacing}' },
        { kind: 'callout', barMark: 'W1', targetX: 'clearCover', targetY: 'totalHeight * 0.45', bubbleX: 'totalWidth + 340', bubbleY: 'totalHeight * 0.32', suffixExpr: '{w1Dia}Φ@{w1Spacing}' },
        { kind: 'callout', barMark: 'W2', targetX: 'totalWidth - wallThick + clearCover', targetY: 'totalHeight * 0.55', bubbleX: 'totalWidth + 340', bubbleY: 'totalHeight * 0.55', suffixExpr: '{w2Dia}Φ@{w1Spacing}' },
        { kind: 'callout', barMark: 'H1', targetX: 'totalWidth - wallThick - haunchSize * 0.4', targetY: 'topSlabThick + haunchSize * 0.4', bubbleX: 'totalWidth + 340', bubbleY: 'topSlabThick + 120', suffixExpr: '{h1Dia}Φ@{h1Spacing}' },
        { kind: 'callout', barMark: 'D1', targetX: 'totalWidth * 0.52', targetY: 'clearCover + 28', bubbleX: 'totalWidth + 340', bubbleY: 'totalHeight * 0.78', suffixExpr: '{d1Dia}Φ@{d1Spacing}' },
      ],
    },
    {
      id: 'longitudinal_barrel',
      title: 'LONGITUDINAL SECTION ALONG CARRIAGEWAY (HALF SYMMETRICAL)',
      subtitle: 'SHOWING BARREL LENGTH, EDGE KERB & SHEAR KEY',
      scaleLabel: 'SCALE 1:30',
      sheetX: 930,
      sheetY: 135,
      mmToSheetPx: 0.095,
      modelWidthMm: 'halfBarrel',
      modelHeightMm: 'totalHeight + shearKeyDepth',
      primitives: [
        // Top Slab Longitudinal Strip
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'halfBarrel', h: 'topSlabThick' },
        // Edge Parapet / Kerb Upstand at x=0..450
        { kind: 'rect', layer: 'concrete', x: 0, y: -350, w: 450, h: 350 },
        // Bottom Raft Longitudinal Strip
        {
          kind: 'rect',
          layer: 'concrete',
          x: 0,
          y: 'topSlabThick + clearHeight',
          w: 'halfBarrel',
          h: 'botSlabThick',
        },
        // End Toe Shear Key under edge of barrel
        {
          kind: 'rect',
          layer: 'concrete',
          x: 0,
          y: 'totalHeight',
          w: 500,
          h: 'shearKeyDepth',
        },
        // Longitudinal Distribution Bars (D1) in Top & Bottom Slabs
        {
          kind: 'rebarLine',
          barMark: 'D1',
          x1: 'clearCover',
          y1: 'clearCover + 20',
          x2: 'halfBarrel',
          y2: 'clearCover + 20',
          hookStartDy: 'topSlabThick - 2 * clearCover - 30',
        },
        {
          kind: 'rebarLine',
          barMark: 'D1',
          x1: 'clearCover',
          y1: 'topSlabThick - clearCover - 20',
          x2: 'halfBarrel',
          y2: 'topSlabThick - clearCover - 20',
        },
        {
          kind: 'rebarLine',
          barMark: 'D1',
          x1: 'clearCover',
          y1: 'topSlabThick + clearHeight + clearCover + 20',
          x2: 'halfBarrel',
          y2: 'topSlabThick + clearHeight + clearCover + 20',
        },
        {
          kind: 'rebarLine',
          barMark: 'D1',
          x1: 'clearCover',
          y1: 'totalHeight - clearCover - 20',
          x2: 'halfBarrel',
          y2: 'totalHeight - clearCover - 20',
          hookStartDy: '-(botSlabThick - 2 * clearCover - 30)',
        },
        // Transverse Main Bar Dots (B1, B2, B3, B4)
        {
          kind: 'rebarDotArray',
          barMark: 'B2',
          x1: 'clearCover + 80',
          y1: 'clearCover',
          x2: 'halfBarrel - 80',
          y2: 'clearCover',
          spacing: 'b1Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'B1',
          x1: 'clearCover + 80',
          y1: 'topSlabThick - clearCover',
          x2: 'halfBarrel - 80',
          y2: 'topSlabThick - clearCover',
          spacing: 'b1Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'B3',
          x1: 'clearCover + 80',
          y1: 'topSlabThick + clearHeight + clearCover',
          x2: 'halfBarrel - 80',
          y2: 'topSlabThick + clearHeight + clearCover',
          spacing: 'b3Spacing',
        },
        {
          kind: 'rebarDotArray',
          barMark: 'B4',
          x1: 'clearCover + 80',
          y1: 'totalHeight - clearCover',
          x2: 'halfBarrel - 80',
          y2: 'totalHeight - clearCover',
          spacing: 'b3Spacing',
        },
        // Symmetry Centerline at Right
        {
          kind: 'centerline',
          x1: 'halfBarrel',
          y1: -480,
          x2: 'halfBarrel',
          y2: 'totalHeight + 220',
          label: 'CL CARRIAGEWAY (SYMMETRY)',
        },
        // Dimensions
        { kind: 'dimH', x1: 0, x2: 'halfBarrel', y: -560, extY1: -350, extY2: 0, suffix: ' (HALF BARREL)' },
        { kind: 'dimV', x: -240, y1: 0, y2: 'totalHeight', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: -240, y1: 'totalHeight', y2: 'totalHeight + shearKeyDepth', extX1: 0, extX2: 0 },
        // Callouts
        { kind: 'callout', barMark: 'D1', targetX: 'halfBarrel * 0.45', targetY: 'clearCover + 20', bubbleX: 'halfBarrel * 0.45', bubbleY: -260, suffixExpr: 'LONG. {d1Dia}Φ@{d1Spacing}' },
        { kind: 'callout', barMark: 'B1', targetX: 'halfBarrel * 0.65', targetY: 'topSlabThick - clearCover', bubbleX: 'halfBarrel * 0.65', bubbleY: 'topSlabThick + 420', suffixExpr: 'MAIN {b1Dia}Φ@{b1Spacing}' },
        { kind: 'callout', barMark: 'B3', targetX: 'halfBarrel * 0.55', targetY: 'topSlabThick + clearHeight + clearCover', bubbleX: 'halfBarrel * 0.55', bubbleY: 'topSlabThick + clearHeight - 420', suffixExpr: 'RAFT {b3Dia}Φ@{b3Spacing}' },
      ],
    },
    {
      id: 'slab_rebar_plan',
      title: 'HALF TOP SLAB / HALF BOTTOM RAFT REINFORCEMENT PLAN',
      subtitle: 'LEFT: TOP SLAB MESH (B1/B2 + D1) | RIGHT: BOTTOM RAFT MESH (B3/B4 + D1)',
      scaleLabel: 'SCALE 1:35',
      sheetX: 95,
      sheetY: 930,
      mmToSheetPx: 0.084,
      modelWidthMm: 'totalWidth',
      modelHeightMm: 'halfBarrel',
      primitives: [
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'totalWidth', h: 'halfBarrel' },
        // Hidden Side Wall Inner Faces
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'wallThick',
          y: 0,
          w: 'clearSpan',
          h: 'halfBarrel',
          dashed: true,
        },
        // Transverse Main Bars Array (B1 / B3)
        {
          kind: 'rebarLineArray',
          barMark: 'B1',
          axis: 'y',
          spanStart: 'clearCover + 100',
          spanEnd: 'halfBarrel - 100',
          spacing: 'b1Spacing * 3',
          segStart: 'clearCover',
          segEnd: 'totalWidth - clearCover',
        },
        // Longitudinal Distribution Bars Array (D1)
        {
          kind: 'rebarLineArray',
          barMark: 'D1',
          axis: 'x',
          spanStart: 'clearCover + 120',
          spanEnd: 'totalWidth - clearCover - 120',
          spacing: 'd1Spacing * 3',
          segStart: 'clearCover',
          segEnd: 'halfBarrel',
          dashed: true,
        },
        {
          kind: 'centerline',
          x1: 'totalWidth / 2',
          y1: -360,
          x2: 'totalWidth / 2',
          y2: 'halfBarrel + 140',
          label: 'SPLIT PLAN CL',
        },
        { kind: 'dimH', x1: 0, x2: 'totalWidth', y: -200, extY1: 0, extY2: 0 },
        { kind: 'dimV', x: -260, y1: 0, y2: 'halfBarrel', extX1: 0, extX2: 0 },
        { kind: 'callout', barMark: 'B1', targetX: 'totalWidth * 0.28', targetY: 'halfBarrel * 0.35', bubbleX: 'totalWidth + 360', bubbleY: 'halfBarrel * 0.30', suffixExpr: 'TRANS. {b1Dia}Φ@{b1Spacing}' },
        { kind: 'callout', barMark: 'D1', targetX: 'totalWidth * 0.72', targetY: 'halfBarrel * 0.65', bubbleX: 'totalWidth + 360', bubbleY: 'halfBarrel * 0.65', suffixExpr: 'DIST. {d1Dia}Φ@{d1Spacing}' },
      ],
    },
  ],
  bbsItems: [
    {
      barMark: 'B1',
      description: 'Top Slab Inner Bottom Main Transverse Bar',
      zoneLabel: 'Top Slab Soffit',
      shapeLabel: 'U-Ended Straight',
      diaKey: 'b1Dia',
      spacingKey: 'b1Spacing',
      countExpr: 'ceil(barrelLength / b1Spacing) + 1',
      cuttingLengthExpr: 'totalWidth - 2 * clearCover + 2 * (topSlabThick - 2 * clearCover)',
    },
    {
      barMark: 'B2',
      description: 'Top Slab Outer Top Face Transverse Bar',
      zoneLabel: 'Top Slab Top Face',
      shapeLabel: 'L-Hooked Both Ends',
      diaKey: 'b2Dia',
      spacingKey: 'b1Spacing',
      countExpr: 'ceil(barrelLength / b1Spacing) + 1',
      cuttingLengthExpr: 'totalWidth - 2 * clearCover + 2 * (topSlabThick - 2 * clearCover)',
    },
    {
      barMark: 'B3',
      description: 'Bottom Raft Inner Top Main Transverse Bar',
      zoneLabel: 'Bottom Raft Top Face',
      shapeLabel: 'U-Ended Straight',
      diaKey: 'b3Dia',
      spacingKey: 'b3Spacing',
      countExpr: 'ceil(barrelLength / b3Spacing) + 1',
      cuttingLengthExpr: 'totalWidth - 2 * clearCover + 2 * (botSlabThick - 2 * clearCover)',
    },
    {
      barMark: 'B4',
      description: 'Bottom Raft Outer Base Transverse Bar',
      zoneLabel: 'Bottom Raft Soffit',
      shapeLabel: 'L-Hooked Both Ends',
      diaKey: 'b4Dia',
      spacingKey: 'b3Spacing',
      countExpr: 'ceil(barrelLength / b3Spacing) + 1',
      cuttingLengthExpr: 'totalWidth - 2 * clearCover + 2 * (botSlabThick - 2 * clearCover)',
    },
    {
      barMark: 'W1',
      description: 'Side Wall Outer Earth-Face Vertical Bar',
      zoneLabel: 'Both Vertical Walls',
      shapeLabel: 'Cranked L-Anchor',
      diaKey: 'w1Dia',
      spacingKey: 'w1Spacing',
      countExpr: '2 * (ceil(barrelLength / w1Spacing) + 1)',
      cuttingLengthExpr: 'totalHeight + shearKeyDepth - 2 * clearCover + 2 * (wallThick - 2 * clearCover)',
    },
    {
      barMark: 'W2',
      description: 'Side Wall Inner Face Vertical Bar',
      zoneLabel: 'Both Vertical Walls',
      shapeLabel: 'Straight Lapped',
      diaKey: 'w2Dia',
      spacingKey: 'w1Spacing',
      countExpr: '2 * (ceil(barrelLength / w1Spacing) + 1)',
      cuttingLengthExpr: 'totalHeight - 2 * clearCover + 40 * w2Dia',
    },
    {
      barMark: 'H1',
      description: '45° Diagonal Corner Haunch Fillet Bar',
      zoneLabel: '4 Internal Corners',
      shapeLabel: 'Bent Haunch Tie',
      diaKey: 'h1Dia',
      spacingKey: 'h1Spacing',
      countExpr: '4 * (ceil(barrelLength / h1Spacing) + 1)',
      cuttingLengthExpr: '1.414 * haunchSize + 2 * 45 * h1Dia',
    },
    {
      barMark: 'D1',
      description: 'Longitudinal Distribution Bar (All 8 Faces)',
      zoneLabel: 'Slabs & Walls',
      shapeLabel: 'Continuous Lapped',
      diaKey: 'd1Dia',
      spacingKey: 'd1Spacing',
      countExpr: '4 * (ceil(totalWidth / d1Spacing) + 1) + 4 * (ceil(clearHeight / d1Spacing) + 1)',
      cuttingLengthExpr: 'barrelLength - 2 * clearCover + 50 * d1Dia',
    },
  ],
};

// ============================================================================
// Built-In Template 3: RCC T-Beam & Deck Slab Girder Superstructure
// ============================================================================

export const RCC_TBEAM_BRIDGE_TEMPLATE: DeclarativeBridgeTemplate = {
  id: 'rcc-tbeam-deck',
  name: 'RCC T-Beam Girder & Deck Slab Superstructure',
  bridgeType: 'T-Beam & Deck Slab Bridge',
  codeStandard: 'IRC:112-2020 & IRC:21 Three-Girder Deck',
  description:
    'Complete 4-view 2D superstructure sheet with Half-Span Longitudinal T-Girder Elevation, Multi-Girder Transverse Deck Cross-Section, Midspan T-Section Detail, and Bar Schedule.',
  lispCommand: 'TBEAMBRIDGE',
  source: 'builtin',
  sheetMeta: {
    drawingNo: 'TB-204-RF-02',
    projectTitle: 'PARAMETRIC REINFORCEMENT DETAILS OF RCC T-BEAM & DECK SLAB BRIDGE',
    concreteGrade: 'M40 (IRC:112)',
    steelGrade: 'Fe500D (IS:1786)',
    notes: [
      '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE STATED.',
      '2. CONCRETE M40 FOR SUPERSTRUCTURE; REINFORCEMENT Fe500D PER IS:1786.',
      '3. CLEAR COVER: {clearCover} MM TO MAIN GIRDER STIRRUPS & 40 MM TO DECK SLAB BARS.',
      '4. PROVIDE END & INTERMEDIATE CROSS DIAPHRAGMS OF {diaphragmWidth} MM THICKNESS.',
      '5. SHEAR STIRRUPS SPACED AT {s1EndSpacing} C/C NEAR SUPPORTS AND {s1MidSpacing} C/C AT MIDSPAN.',
      '6. CAMBER OF 1 IN 250 TO BE PROVIDED IN CENTERING BEFORE CONCRETING.',
    ],
  },
  variables: [
    // Concrete Sizes
    { key: 'spanLength', label: 'Effective Span Length (c/c Bearings)', category: 'size', unit: 'mm', defaultValue: 18000, min: 8000, max: 32000, step: 250, group: 'Concrete Geometry' },
    { key: 'deckWidth', label: 'Total Deck Slab Width', category: 'size', unit: 'mm', defaultValue: 8400, min: 4500, max: 16000, step: 100, group: 'Concrete Geometry' },
    { key: 'deckSlabThick', label: 'Deck Slab Thickness', category: 'size', unit: 'mm', defaultValue: 240, min: 180, max: 400, step: 10, group: 'Concrete Geometry' },
    { key: 'totalGirderDepth', label: 'Overall T-Girder Depth (incl. Slab)', category: 'size', unit: 'mm', defaultValue: 1650, min: 900, max: 2800, step: 50, group: 'Concrete Geometry' },
    { key: 'webWidth', label: 'T-Girder Rib / Web Width', category: 'size', unit: 'mm', defaultValue: 400, min: 250, max: 750, step: 25, group: 'Concrete Geometry' },
    { key: 'bulbWidth', label: 'Bottom Tension Bulb Width', category: 'size', unit: 'mm', defaultValue: 650, min: 350, max: 1100, step: 25, group: 'Concrete Geometry' },
    { key: 'bulbDepth', label: 'Bottom Tension Bulb Depth', category: 'size', unit: 'mm', defaultValue: 350, min: 200, max: 650, step: 25, group: 'Concrete Geometry' },
    { key: 'girderSpacing', label: 'Longitudinal Girder Spacing c/c', category: 'size', unit: 'mm', defaultValue: 2800, min: 1600, max: 4500, step: 50, group: 'Concrete Geometry' },
    { key: 'diaphragmWidth', label: 'Cross Diaphragm Thickness', category: 'size', unit: 'mm', defaultValue: 350, min: 250, max: 600, step: 25, group: 'Concrete Geometry' },
    { key: 'clearCover', label: 'Clear Cover to Stirrups', category: 'size', unit: 'mm', defaultValue: 45, min: 30, max: 75, step: 5, group: 'Concrete Geometry' },
    // Bar Diameters
    { key: 'g1Dia', label: '(G1) Bottom Main Tension Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 32, min: 20, max: 40, step: 4, barMark: 'G1', group: 'Bar Diameters' },
    { key: 'g2Dia', label: '(G2) Second Layer Tension Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 25, min: 16, max: 36, step: 2, barMark: 'G2', group: 'Bar Diameters' },
    { key: 'g3Dia', label: '(G3) Top Hanger / Hogging Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 20, min: 12, max: 28, step: 2, barMark: 'G3', group: 'Bar Diameters' },
    { key: 's1Dia', label: '(S1) 4-Legged Web Shear Stirrup Dia', category: 'dia', unit: 'mm Φ', defaultValue: 12, min: 10, max: 16, step: 2, barMark: 'S1', group: 'Bar Diameters' },
    { key: 'sfDia', label: '(SF1) Web Side-Face Skin Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 12, min: 10, max: 16, step: 2, barMark: 'SF1', group: 'Bar Diameters' },
    { key: 'ds1Dia', label: '(DS1) Deck Slab Transverse Main Dia', category: 'dia', unit: 'mm Φ', defaultValue: 16, min: 10, max: 25, step: 2, barMark: 'DS1', group: 'Bar Diameters' },
    // Bar Spacings & Counts
    { key: 'g1Count', label: '(G1) Bottom Layer Bars per Girder', category: 'count', unit: 'nos', defaultValue: 6, min: 3, max: 12, step: 1, barMark: 'G1', group: 'Counts & Spacings' },
    { key: 'g2Count', label: '(G2) Second Layer Bars per Girder', category: 'count', unit: 'nos', defaultValue: 4, min: 2, max: 10, step: 1, barMark: 'G2', group: 'Counts & Spacings' },
    { key: 'g3Count', label: '(G3) Top Flange Bars per Girder', category: 'count', unit: 'nos', defaultValue: 4, min: 2, max: 8, step: 1, barMark: 'G3', group: 'Counts & Spacings' },
    { key: 's1EndSpacing', label: '(S1) Support Zone Stirrup Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 110, min: 75, max: 225, step: 5, barMark: 'S1', group: 'Counts & Spacings' },
    { key: 's1MidSpacing', label: '(S1) Midspan Zone Stirrup Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 175, min: 100, max: 300, step: 5, barMark: 'S1', group: 'Counts & Spacings' },
    { key: 'ds1Spacing', label: '(DS1) Deck Slab Main Bar Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 140, min: 75, max: 250, step: 10, barMark: 'DS1', group: 'Counts & Spacings' },
  ],
  derivedFormulas: {
    halfSpan: 'spanLength / 2',
    endShearZone: 'spanLength * 0.22',
    overhang: '(deckWidth - 2 * girderSpacing) / 2',
  },
  views: [
    {
      id: 'tbeam_long_elevation',
      title: 'HALF LONGITUDINAL ELEVATION OF MAIN T-GIRDER (SYMMETRICAL ABOUT CL SPAN)',
      subtitle: 'SHOWING CURTAILED TENSION LAYERS G1/G2, STIRRUP ZONES S1 & DIAPHRAGM',
      scaleLabel: 'SCALE 1:25',
      sheetX: 95,
      sheetY: 145,
      mmToSheetPx: 0.132,
      modelWidthMm: 'halfSpan + 450',
      modelHeightMm: 'totalGirderDepth',
      primitives: [
        // Full Girder Elevation Concrete Outline (450mm bearing overhang + halfSpan)
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'halfSpan + 450', h: 'totalGirderDepth' },
        // Deck Slab Soffit Line
        {
          kind: 'polygon',
          layer: 'concrete',
          closed: false,
          points: [
            [0, 'deckSlabThick'],
            ['halfSpan + 450', 'deckSlabThick'],
          ],
        },
        // Bottom Bulb Top Flare Line
        {
          kind: 'polygon',
          layer: 'concrete',
          closed: false,
          points: [
            [0, 'totalGirderDepth - bulbDepth'],
            ['halfSpan + 450', 'totalGirderDepth - bulbDepth'],
          ],
        },
        // End Diaphragm Dashed Outline over Support (x = 450)
        {
          kind: 'rect',
          layer: 'concrete',
          x: '450 - diaphragmWidth / 2',
          y: 'deckSlabThick',
          w: 'diaphragmWidth',
          h: 'totalGirderDepth - deckSlabThick - 120',
          dashed: true,
        },
        // G3 Top Hanger Bars
        {
          kind: 'rebarLine',
          barMark: 'G3',
          x1: 'clearCover',
          y1: 'clearCover + 25',
          x2: 'halfSpan + 450',
          y2: 'clearCover + 25',
          hookStartDy: 240,
        },
        // G1 Bottom Primary Layer Tension Bars (Full Length)
        {
          kind: 'rebarLine',
          barMark: 'G1',
          x1: 'clearCover',
          y1: 'totalGirderDepth - clearCover - 16',
          x2: 'halfSpan + 450',
          y2: 'totalGirderDepth - clearCover - 16',
          hookStartDy: -300,
        },
        // G2 Second Layer Tension Bars (Curtailed at 0.12L from bearing)
        {
          kind: 'rebarLine',
          barMark: 'G2',
          x1: '450 + spanLength * 0.08',
          y1: 'totalGirderDepth - clearCover - 82',
          x2: 'halfSpan + 450',
          y2: 'totalGirderDepth - clearCover - 82',
          hookStartDy: -160,
        },
        // SF1 Web Side-Face Longitudinal Bars
        {
          kind: 'rebarLine',
          barMark: 'SF1',
          x1: 'clearCover + 40',
          y1: 'totalGirderDepth * 0.48',
          x2: 'halfSpan + 450',
          y2: 'totalGirderDepth * 0.48',
          dashed: true,
        },
        {
          kind: 'rebarLine',
          barMark: 'SF1',
          x1: 'clearCover + 40',
          y1: 'totalGirderDepth * 0.64',
          x2: 'halfSpan + 450',
          y2: 'totalGirderDepth * 0.64',
          dashed: true,
        },
        // S1 Vertical Stirrup Array in Support Shear Zone
        {
          kind: 'rebarLineArray',
          barMark: 'S1',
          axis: 'x',
          spanStart: 'clearCover + 60',
          spanEnd: '450 + endShearZone',
          spacing: 's1EndSpacing * 2',
          segStart: 'clearCover + 20',
          segEnd: 'totalGirderDepth - clearCover - 16',
        },
        // S1 Vertical Stirrup Array in Midspan Zone
        {
          kind: 'rebarLineArray',
          barMark: 'S1',
          axis: 'x',
          spanStart: '450 + endShearZone + s1MidSpacing * 2',
          spanEnd: 'halfSpan + 450 - 80',
          spacing: 's1MidSpacing * 2.5',
          segStart: 'clearCover + 20',
          segEnd: 'totalGirderDepth - clearCover - 16',
        },
        // Bearing Support & Midspan Symmetry Lines
        {
          kind: 'centerline',
          x1: 450,
          y1: -500,
          x2: 450,
          y2: 'totalGirderDepth + 180',
          label: 'CL BEARING',
        },
        {
          kind: 'centerline',
          x1: 'halfSpan + 450',
          y1: -500,
          x2: 'halfSpan + 450',
          y2: 'totalGirderDepth + 180',
          label: 'CL SPAN (SYMMETRY)',
        },
        // Dimensions
        { kind: 'dimH', x1: 0, x2: 450, y: -180, extY1: 0, extY2: 0 },
        { kind: 'dimH', x1: 450, x2: '450 + endShearZone', y: -180, extY1: 0, extY2: 0, suffix: ' (END SHEAR)' },
        { kind: 'dimH', x1: '450 + endShearZone', x2: 'halfSpan + 450', y: -180, extY1: 0, extY2: 0, suffix: ' (MID ZONE)' },
        { kind: 'dimH', x1: 450, x2: 'halfSpan + 450', y: -360, extY1: 0, extY2: 0, suffix: ' (HALF EFF. SPAN)' },
        { kind: 'dimV', x: -200, y1: 0, y2: 'deckSlabThick', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: -200, y1: 'deckSlabThick', y2: 'totalGirderDepth', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: -390, y1: 0, y2: 'totalGirderDepth', extX1: 0, extX2: 0 },
        // Callouts
        { kind: 'callout', barMark: 'G3', targetX: 'halfSpan * 0.28', targetY: 'clearCover + 25', bubbleX: 'halfSpan * 0.22', bubbleY: -560, suffixExpr: '{g3Count}-{g3Dia}Φ TOP' },
        { kind: 'callout', barMark: 'G1', targetX: 'halfSpan * 0.72', targetY: 'totalGirderDepth - clearCover - 16', bubbleX: 'halfSpan * 0.72', bubbleY: 'totalGirderDepth + 320', suffixExpr: '{g1Count}-{g1Dia}Φ BOT L1' },
        { kind: 'callout', barMark: 'G2', targetX: 'halfSpan * 0.44', targetY: 'totalGirderDepth - clearCover - 82', bubbleX: 'halfSpan * 0.44', bubbleY: 'totalGirderDepth + 320', suffixExpr: '{g2Count}-{g2Dia}Φ BOT L2' },
        { kind: 'callout', barMark: 'S1', targetX: '450 + endShearZone * 0.35', targetY: 'totalGirderDepth * 0.45', bubbleX: '450 + endShearZone * 0.16', bubbleY: 'totalGirderDepth + 320', suffixExpr: '{s1Dia}Φ@{s1EndSpacing}/{s1MidSpacing}' },
      ],
    },
    {
      id: 'tbeam_midspan_section',
      title: 'DETAIL SECTION B-B (MIDSPAN T-GIRDER REINFORCEMENT)',
      subtitle: 'SHOWING BULB TENSION BARS G1/G2, STIRRUP S1 & DECK BARS DS1',
      scaleLabel: 'SCALE 1:15',
      sheetX: 95,
      sheetY: 840,
      mmToSheetPx: 0.23,
      modelWidthMm: 'girderSpacing',
      modelHeightMm: 'totalGirderDepth',
      primitives: [
        // T-Section Concrete Polygon with Bottom Tension Bulb & Haunches
        {
          kind: 'polygon',
          layer: 'concrete',
          closed: true,
          points: [
            [0, 0],
            ['girderSpacing', 0],
            ['girderSpacing', 'deckSlabThick'],
            ['girderSpacing / 2 + webWidth / 2 + 120', 'deckSlabThick'],
            ['girderSpacing / 2 + webWidth / 2', 'deckSlabThick + 100'],
            ['girderSpacing / 2 + webWidth / 2', 'totalGirderDepth - bulbDepth - 120'],
            ['girderSpacing / 2 + bulbWidth / 2', 'totalGirderDepth - bulbDepth'],
            ['girderSpacing / 2 + bulbWidth / 2', 'totalGirderDepth'],
            ['girderSpacing / 2 - bulbWidth / 2', 'totalGirderDepth'],
            ['girderSpacing / 2 - bulbWidth / 2', 'totalGirderDepth - bulbDepth'],
            ['girderSpacing / 2 - webWidth / 2', 'totalGirderDepth - bulbDepth - 120'],
            ['girderSpacing / 2 - webWidth / 2', 'deckSlabThick + 100'],
            ['girderSpacing / 2 - webWidth / 2 - 120', 'deckSlabThick'],
            [0, 'deckSlabThick'],
          ],
        },
        // DS1 Top & Bottom Deck Slab Transverse Bars
        {
          kind: 'rebarLine',
          barMark: 'DS1',
          x1: 40,
          y1: 40,
          x2: 'girderSpacing - 40',
          y2: 40,
        },
        {
          kind: 'rebarLine',
          barMark: 'DS1',
          x1: 40,
          y1: 'deckSlabThick - 40',
          x2: 'girderSpacing - 40',
          y2: 'deckSlabThick - 40',
        },
        // S1 Outer Web Stirrup Loop
        {
          kind: 'stirrupLoop',
          barMark: 'S1',
          x: 'girderSpacing / 2 - webWidth / 2 + clearCover',
          y: 'clearCover',
          w: 'webWidth - 2 * clearCover',
          h: 'totalGirderDepth - 2 * clearCover',
        },
        // S1 Bulb Confinement Stirrup Loop
        {
          kind: 'stirrupLoop',
          barMark: 'S1',
          x: 'girderSpacing / 2 - bulbWidth / 2 + clearCover',
          y: 'totalGirderDepth - bulbDepth + clearCover',
          w: 'bulbWidth - 2 * clearCover',
          h: 'bulbDepth - 2 * clearCover',
        },
        // G1 Bottom Layer Main Tension Dots
        {
          kind: 'rebarDotArray',
          barMark: 'G1',
          x1: 'girderSpacing / 2 - bulbWidth / 2 + clearCover + 24',
          y1: 'totalGirderDepth - clearCover - 22',
          x2: 'girderSpacing / 2 + bulbWidth / 2 - clearCover - 24',
          y2: 'totalGirderDepth - clearCover - 22',
          count: 'g1Count',
          radiusMm: 16,
        },
        // G2 Second Layer Tension Dots
        {
          kind: 'rebarDotArray',
          barMark: 'G2',
          x1: 'girderSpacing / 2 - bulbWidth / 2 + clearCover + 44',
          y1: 'totalGirderDepth - clearCover - 88',
          x2: 'girderSpacing / 2 + bulbWidth / 2 - clearCover - 44',
          y2: 'totalGirderDepth - clearCover - 88',
          count: 'g2Count',
          radiusMm: 14,
        },
        // G3 Top Hanger Dots
        {
          kind: 'rebarDotArray',
          barMark: 'G3',
          x1: 'girderSpacing / 2 - webWidth / 2 + clearCover + 20',
          y1: 'clearCover + 22',
          x2: 'girderSpacing / 2 + webWidth / 2 - clearCover - 20',
          y2: 'clearCover + 22',
          count: 'g3Count',
          radiusMm: 12,
        },
        // SF1 Side Face Dots (Left & Right Web Faces)
        {
          kind: 'rebarDotArray',
          barMark: 'SF1',
          x1: 'girderSpacing / 2 - webWidth / 2 + clearCover + 14',
          y1: 'deckSlabThick + 220',
          x2: 'girderSpacing / 2 - webWidth / 2 + clearCover + 14',
          y2: 'totalGirderDepth - bulbDepth - 180',
          count: 3,
          radiusMm: 10,
        },
        {
          kind: 'rebarDotArray',
          barMark: 'SF1',
          x1: 'girderSpacing / 2 + webWidth / 2 - clearCover - 14',
          y1: 'deckSlabThick + 220',
          x2: 'girderSpacing / 2 + webWidth / 2 - clearCover - 14',
          y2: 'totalGirderDepth - bulbDepth - 180',
          count: 3,
          radiusMm: 10,
        },
        // Dimensions
        { kind: 'dimH', x1: 0, x2: 'girderSpacing', y: -140, extY1: 0, extY2: 0, suffix: ' (EFF. FLANGE)' },
        {
          kind: 'dimH',
          x1: 'girderSpacing / 2 - webWidth / 2',
          x2: 'girderSpacing / 2 + webWidth / 2',
          y: 'totalGirderDepth * 0.55',
        },
        {
          kind: 'dimH',
          x1: 'girderSpacing / 2 - bulbWidth / 2',
          x2: 'girderSpacing / 2 + bulbWidth / 2',
          y: 'totalGirderDepth + 150',
          extY1: 'totalGirderDepth',
          extY2: 'totalGirderDepth',
        },
        { kind: 'dimV', x: -160, y1: 0, y2: 'deckSlabThick', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: -160, y1: 0, y2: 'totalGirderDepth', extX1: 0, extX2: 'girderSpacing / 2 - bulbWidth / 2' },
        {
          kind: 'dimV',
          x: 'girderSpacing / 2 + bulbWidth / 2 + 160',
          y1: 'totalGirderDepth - bulbDepth',
          y2: 'totalGirderDepth',
          extX1: 'girderSpacing / 2 + bulbWidth / 2',
          extX2: 'girderSpacing / 2 + bulbWidth / 2',
        },
        // Callouts
        { kind: 'callout', barMark: 'DS1', targetX: 'girderSpacing * 0.22', targetY: 40, bubbleX: 'girderSpacing * 0.18', bubbleY: -300, suffixExpr: '{ds1Dia}Φ@{ds1Spacing}' },
        { kind: 'callout', barMark: 'G3', targetX: 'girderSpacing / 2', targetY: 'clearCover + 22', bubbleX: 'girderSpacing * 0.80', bubbleY: -300, suffixExpr: '{g3Count}-{g3Dia}Φ' },
        { kind: 'callout', barMark: 'S1', targetX: 'girderSpacing / 2 + webWidth / 2 - clearCover', targetY: 'totalGirderDepth * 0.42', bubbleX: 'girderSpacing * 0.86', bubbleY: 'totalGirderDepth * 0.42', suffixExpr: '4L-{s1Dia}Φ' },
        { kind: 'callout', barMark: 'SF1', targetX: 'girderSpacing / 2 - webWidth / 2 + clearCover + 14', targetY: 'totalGirderDepth * 0.48', bubbleX: 'girderSpacing * 0.14', bubbleY: 'totalGirderDepth * 0.48', suffixExpr: '6-{sfDia}Φ SKIN' },
        { kind: 'callout', barMark: 'G2', targetX: 'girderSpacing / 2 - bulbWidth * 0.2', targetY: 'totalGirderDepth - clearCover - 88', bubbleX: 'girderSpacing * 0.14', bubbleY: 'totalGirderDepth - 140', suffixExpr: '{g2Count}-{g2Dia}Φ' },
        { kind: 'callout', barMark: 'G1', targetX: 'girderSpacing / 2 + bulbWidth * 0.2', targetY: 'totalGirderDepth - clearCover - 22', bubbleX: 'girderSpacing * 0.86', bubbleY: 'totalGirderDepth + 310', suffixExpr: '{g1Count}-{g1Dia}Φ' },
      ],
    },
    {
      id: 'tbeam_full_deck_cross',
      title: 'TRANSVERSE SUPERSTRUCTURE CROSS-SECTION (3-GIRDER DECK SYSTEM)',
      subtitle: 'SHOWING DECK WIDTH, CANTILEVER OVERHANGS & GIRDER SPACING',
      scaleLabel: 'SCALE 1:35',
      sheetX: 900,
      sheetY: 890,
      mmToSheetPx: 0.09,
      modelWidthMm: 'deckWidth',
      modelHeightMm: 'totalGirderDepth',
      primitives: [
        // Continuous Top Deck Slab
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'deckWidth', h: 'deckSlabThick' },
        // Left & Right Crash Barrier / Edge Kerbs
        { kind: 'rect', layer: 'concrete', x: 0, y: -320, w: 350, h: 320 },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth - 350', y: -320, w: 350, h: 320 },
        // 3 T-Girder Webs + Bottom Bulbs (Left, Center, Right)
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'deckWidth / 2 - girderSpacing - webWidth / 2',
          y: 'deckSlabThick',
          w: 'webWidth',
          h: 'totalGirderDepth - deckSlabThick - bulbDepth',
        },
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'deckWidth / 2 - girderSpacing - bulbWidth / 2',
          y: 'totalGirderDepth - bulbDepth',
          w: 'bulbWidth',
          h: 'bulbDepth',
        },
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'deckWidth / 2 - webWidth / 2',
          y: 'deckSlabThick',
          w: 'webWidth',
          h: 'totalGirderDepth - deckSlabThick - bulbDepth',
        },
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'deckWidth / 2 - bulbWidth / 2',
          y: 'totalGirderDepth - bulbDepth',
          w: 'bulbWidth',
          h: 'bulbDepth',
        },
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'deckWidth / 2 + girderSpacing - webWidth / 2',
          y: 'deckSlabThick',
          w: 'webWidth',
          h: 'totalGirderDepth - deckSlabThick - bulbDepth',
        },
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'deckWidth / 2 + girderSpacing - bulbWidth / 2',
          y: 'totalGirderDepth - bulbDepth',
          w: 'bulbWidth',
          h: 'bulbDepth',
        },
        // Cross Diaphragm (Dashed between webs)
        {
          kind: 'rect',
          layer: 'concrete',
          x: 'deckWidth / 2 - girderSpacing + webWidth / 2',
          y: 'deckSlabThick',
          w: '2 * girderSpacing - webWidth',
          h: 'totalGirderDepth - deckSlabThick - bulbDepth - 80',
          dashed: true,
        },
        // Deck Transverse Rebar DS1
        {
          kind: 'rebarLine',
          barMark: 'DS1',
          x1: 50,
          y1: 45,
          x2: 'deckWidth - 50',
          y2: 45,
          hookStartDy: 'deckSlabThick - 90',
          hookEndDy: 'deckSlabThick - 90',
        },
        {
          kind: 'rebarLine',
          barMark: 'DS1',
          x1: 50,
          y1: 'deckSlabThick - 45',
          x2: 'deckWidth - 50',
          y2: 'deckSlabThick - 45',
        },
        // Centerline
        {
          kind: 'centerline',
          x1: 'deckWidth / 2',
          y1: -660,
          x2: 'deckWidth / 2',
          y2: 'totalGirderDepth + 180',
          label: 'CL CARRIAGEWAY',
        },
        // Dimensions
        { kind: 'dimH', x1: 0, x2: 'deckWidth', y: -480, extY1: -320, extY2: -320 },
        {
          kind: 'dimH',
          x1: 'deckWidth / 2 - girderSpacing',
          x2: 'deckWidth / 2',
          y: 'totalGirderDepth + 260',
          extY1: 'totalGirderDepth',
          extY2: 'totalGirderDepth',
        },
        {
          kind: 'dimH',
          x1: 'deckWidth / 2',
          x2: 'deckWidth / 2 + girderSpacing',
          y: 'totalGirderDepth + 260',
          extY1: 'totalGirderDepth',
          extY2: 'totalGirderDepth',
        },
      ],
    },
  ],
  bbsItems: [
    {
      barMark: 'G1',
      description: 'Main T-Girder Bottom Layer Tension Bar (3 Girders)',
      zoneLabel: 'Bottom Tension Bulb L1',
      shapeLabel: '90° Hooked Ends',
      diaKey: 'g1Dia',
      countExpr: '3 * g1Count',
      cuttingLengthExpr: 'spanLength + 900 - 2 * clearCover + 2 * 16 * g1Dia',
    },
    {
      barMark: 'G2',
      description: 'Main T-Girder Second Layer Curtailed Tension Bar (3 Girders)',
      zoneLabel: 'Bottom Tension Bulb L2',
      shapeLabel: 'Curtailed Bent-Up',
      diaKey: 'g2Dia',
      countExpr: '3 * g2Count',
      cuttingLengthExpr: 'spanLength * 0.84 + 2 * 15 * g2Dia',
    },
    {
      barMark: 'G3',
      description: 'Main T-Girder Top Hanger / Compression Bar (3 Girders)',
      zoneLabel: 'Top Web / Flange',
      shapeLabel: 'L-Anchored Ends',
      diaKey: 'g3Dia',
      countExpr: '3 * g3Count',
      cuttingLengthExpr: 'spanLength + 900 - 2 * clearCover + 2 * 15 * g3Dia',
    },
    {
      barMark: 'S1',
      description: '4-Legged Closed Shear & Bulb Stirrup Sets (3 Girders)',
      zoneLabel: 'End & Midspan Web Zones',
      shapeLabel: 'Closed Rectangular + Bulb Loop',
      diaKey: 's1Dia',
      spacingKey: 's1EndSpacing',
      countExpr: '3 * (2 * ceil((spanLength * 0.22 + 450) / s1EndSpacing) + ceil((spanLength * 0.56) / s1MidSpacing))',
      cuttingLengthExpr: '2 * ((webWidth - 2 * clearCover) + (totalGirderDepth - 2 * clearCover)) + 2 * ((bulbWidth - 2 * clearCover) + (bulbDepth - 2 * clearCover)) + 40 * s1Dia',
    },
    {
      barMark: 'SF1',
      description: 'Longitudinal Side-Face Skin Reinforcement (3 Girders)',
      zoneLabel: 'Both Web Faces',
      shapeLabel: 'Continuous Lapped',
      diaKey: 'sfDia',
      countExpr: '3 * 6',
      cuttingLengthExpr: 'spanLength + 900 - 2 * clearCover + 50 * sfDia',
    },
    {
      barMark: 'DS1',
      description: 'Deck Slab Transverse Top & Bottom Main Bars',
      zoneLabel: 'Full Deck Width',
      shapeLabel: 'Top & Bottom Mats',
      diaKey: 'ds1Dia',
      spacingKey: 'ds1Spacing',
      countExpr: '2 * (ceil((spanLength + 900) / ds1Spacing) + 1)',
      cuttingLengthExpr: 'deckWidth - 80 + 2 * (deckSlabThick - 80)',
    },
  ],
};

export const COMPOSITE_STEEL_PLATE_TEMPLATE: DeclarativeBridgeTemplate = {
  id: 'steel-plate-composite',
  name: 'Composite Steel Plate Girder & RCC Deck Slab (IRC:22 / IRC:112)',
  bridgeType: 'Steel Plate Composite Bridge',
  bridgeTypeCode: 'SPLATE',
  codeStandard: 'IRC:22-2015 / IRC:24-2010 / IRC:112-2020 / IS:2502',
  description:
    'Parametric Composite Steel Plate Girder + Cast-in-Situ RCC Deck Slab + NJ Crash Barrier reinforcement sheet modeled from 01 Deck Slab reference DXF (Section A-A, Half Top/Bottom Plan, Typical Section B-B, Crash Barrier Detail & Live BBS).',
  lispCommand: 'COMPDECK',
  refPdfPath: '/assets/composite/01_DECK_SLAB_COMPOSITE.pdf',
  refImagePath: '/assets/composite/refs/01_DECK_SLAB_COMPOSITE.png',
  source: 'builtin',
  sheetMeta: {
    drawingNo: 'AAKLAN/COMP/01-DECK',
    projectTitle: 'COMPOSITE STEEL PLATE GIRDER BRIDGE — DECK SLAB & CRASH BARRIER REINFORCEMENT',
    concreteGrade: 'M35 Deck / M40 Crash Barrier',
    steelGrade: 'Fe500D Rebar / E350 Plate Girder',
    notes: [
      '1. ALL DIMENSIONS ARE IN mm & LEVELS IN METRES UNLESS OTHERWISE SPECIFIED.',
      '2. GRADE OF CONCRETE: M35 FOR CAST-IN-SITU DECK SLAB, M40 FOR RCC CRASH BARRIER.',
      '3. REINFORCEMENT STEEL: Fe500D CONFORMING TO IS:1786; STRUCTURAL STEEL: E350 (IS:2062).',
      '4. CLEAR COVER TO REINFORCEMENT: 40 mm FOR DECK SLAB & CRASH BARRIER (IRC:112).',
      '5. LAP LENGTH OF BARS SHALL BE 45*d TO 55*d AS PER IRC:112; STAGGER LAPS (MAX 50% AT ONE SECTION).',
      '6. SHEAR STUDS ON STEEL TOP FLANGE SHALL BE WELDED PRIOR TO DECK REINFORCEMENT FIXING (IRC:22).',
    ],
  },
  variables: [
    { key: 'spanLength', label: 'Span C/C Exp. Joint (L)', category: 'size', unit: 'mm', defaultValue: 16200, min: 10000, max: 45000, step: 100, group: 'Superstructure Geometry' },
    { key: 'effectiveSpan', label: 'Effective Span C/C Bearing', category: 'size', unit: 'mm', defaultValue: 15800, min: 9000, max: 44000, step: 100, group: 'Superstructure Geometry' },
    { key: 'deckWidth', label: 'Overall Deck Width (W)', category: 'size', unit: 'mm', defaultValue: 12000, min: 7500, max: 18000, step: 100, group: 'Superstructure Geometry' },
    { key: 'carriagewayWidth', label: 'Clear Carriageway Width', category: 'size', unit: 'mm', defaultValue: 11000, min: 6500, max: 16500, step: 100, group: 'Superstructure Geometry' },
    { key: 'numGirders', label: 'No. of Steel Plate Girders', category: 'count', unit: 'nos', defaultValue: 4, min: 2, max: 8, step: 1, group: 'Steel Plate Girder' },
    { key: 'girderSpacing', label: 'Steel Girder Spacing (c/c)', category: 'size', unit: 'mm', defaultValue: 3000, min: 1800, max: 4200, step: 50, group: 'Steel Plate Girder' },
    { key: 'steelWebDepth', label: 'Steel Girder Web Depth (hw)', category: 'size', unit: 'mm', defaultValue: 1400, min: 800, max: 2800, step: 50, group: 'Steel Plate Girder' },
    { key: 'steelTopFlangeW', label: 'Top Flange Width (bft)', category: 'size', unit: 'mm', defaultValue: 470, min: 250, max: 800, step: 10, group: 'Steel Plate Girder' },
    { key: 'steelBotFlangeW', label: 'Bottom Flange Width (bfb)', category: 'size', unit: 'mm', defaultValue: 650, min: 300, max: 1000, step: 10, group: 'Steel Plate Girder' },
    { key: 'deckSlabThick', label: 'RCC Deck Slab Thickness (ds)', category: 'size', unit: 'mm', defaultValue: 250, min: 200, max: 350, step: 10, group: 'Deck & Crash Barrier' },
    { key: 'haunchDepth', label: 'Deck Haunch Depth (hh)', category: 'size', unit: 'mm', defaultValue: 100, min: 50, max: 200, step: 10, group: 'Deck & Crash Barrier' },
    { key: 'crashBarrierWidth', label: 'Crash Barrier Base Width', category: 'size', unit: 'mm', defaultValue: 500, min: 400, max: 600, step: 25, group: 'Deck & Crash Barrier' },
    { key: 'crashBarrierHeight', label: 'Crash Barrier Height', category: 'size', unit: 'mm', defaultValue: 1075, min: 900, max: 1200, step: 25, group: 'Deck & Crash Barrier' },
    { key: 'clearCover', label: 'Clear Cover to Rebar', category: 'size', unit: 'mm', defaultValue: 40, min: 35, max: 55, step: 5, group: 'Deck & Crash Barrier' },
    // Bar Marks matching 01 Deck Slab reference schedule
    { key: 'm1Dia', label: 'Mark 1 Top Trans. Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 12, min: 10, max: 20, step: 2, barMark: '1', group: 'Deck Reinforcement' },
    { key: 'm1Spacing', label: 'Mark 1 Top Trans. Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 110, min: 75, max: 200, step: 5, barMark: '1', group: 'Deck Reinforcement' },
    { key: 'm2Dia', label: 'Mark 2 Bot Trans. Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 12, min: 10, max: 20, step: 2, barMark: '2', group: 'Deck Reinforcement' },
    { key: 'm2Spacing', label: 'Mark 2 Bot Trans. Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 110, min: 75, max: 200, step: 5, barMark: '2', group: 'Deck Reinforcement' },
    { key: 'm4Dia', label: 'Mark 4 Top Dist. Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 10, min: 8, max: 16, step: 2, barMark: '4', group: 'Deck Reinforcement' },
    { key: 'm4Spacing', label: 'Mark 4 Top Dist. Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 200, min: 100, max: 250, step: 10, barMark: '4', group: 'Deck Reinforcement' },
    { key: 'm5Dia', label: 'Mark 5 Bot Dist. Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 10, min: 8, max: 16, step: 2, barMark: '5', group: 'Deck Reinforcement' },
    { key: 'm5Spacing', label: 'Mark 5 Bot Dist. Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 200, min: 100, max: 250, step: 10, barMark: '5', group: 'Deck Reinforcement' },
    { key: 'm6Dia', label: 'Mark 6 Haunch Bar Dia', category: 'dia', unit: 'mm Φ', defaultValue: 8, min: 8, max: 16, step: 2, barMark: '6', group: 'Haunch & Crash Barrier' },
    { key: 'm6Spacing', label: 'Mark 6 Haunch Bar Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 200, min: 100, max: 250, step: 10, barMark: '6', group: 'Haunch & Crash Barrier' },
    { key: 'm15Dia', label: 'Mark 15 Crash Barrier Loop Dia', category: 'dia', unit: 'mm Φ', defaultValue: 12, min: 10, max: 16, step: 2, barMark: '15', group: 'Haunch & Crash Barrier' },
    { key: 'm15Spacing', label: 'Mark 15 Crash Barrier Spacing', category: 'spacing', unit: 'mm c/c', defaultValue: 150, min: 100, max: 200, step: 10, barMark: '15', group: 'Haunch & Crash Barrier' },
  ],
  derivedFormulas: {
    overhangW: 'max(600, (deckWidth - (numGirders - 1) * girderSpacing) / 2)',
    totalDepth: 'deckSlabThick + haunchDepth + steelWebDepth + 60',
    halfSpan: 'spanLength / 2',
  },
  views: [
    {
      id: 'comp_section_aa',
      title: 'SECTION A-A (LONGITUDINAL DECK SLAB & COMPOSITE STEEL GIRDER)',
      subtitle: 'Top & Bottom Distribution Bars (4, 5) · Transverse Bar Dots (1, 2) · Steel Plate Girder',
      scaleLabel: 'SCALE 1:75',
      sheetX: 90,
      sheetY: 130,
      mmToSheetPx: 0.088,
      modelWidthMm: 'spanLength',
      modelHeightMm: 'totalDepth',
      primitives: [
        // RCC Deck Slab
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'spanLength', h: 'deckSlabThick' },
        // Haunch band
        { kind: 'rect', layer: 'concrete', x: 0, y: 'deckSlabThick', w: 'spanLength', h: 'haunchDepth' },
        // Steel Plate Girder Top Flange, Web, Bottom Flange
        { kind: 'rect', layer: 'concrete', x: 150, y: 'deckSlabThick + haunchDepth', w: 'spanLength - 300', h: 30 },
        { kind: 'rect', layer: 'void', x: 150, y: 'deckSlabThick + haunchDepth + 30', w: 'spanLength - 300', h: 'steelWebDepth' },
        { kind: 'rect', layer: 'concrete', x: 150, y: 'deckSlabThick + haunchDepth + 30 + steelWebDepth', w: 'spanLength - 300', h: 30 },
        // Top longitudinal bar (Mark 4) & Bottom longitudinal bar (Mark 5)
        { kind: 'rebarLine', barMark: '4', x1: 'clearCover', y1: 'clearCover', x2: 'spanLength - clearCover', y2: 'clearCover', hookStartDy: 140, hookEndDy: 140, dashed: true },
        { kind: 'rebarLine', barMark: '5', x1: 'clearCover', y1: 'deckSlabThick - clearCover', x2: 'spanLength - clearCover', y2: 'deckSlabThick - clearCover', hookStartDy: -140, hookEndDy: -140 },
        // Transverse bar dots (Mark 1 Top, Mark 2 Bot)
        { kind: 'rebarDotArray', barMark: '1', x1: 'clearCover + 120', y1: 'clearCover + 18', x2: 'spanLength - clearCover - 120', y2: 'clearCover + 18', spacing: 'm1Spacing * 4', radiusMm: 18 },
        { kind: 'rebarDotArray', barMark: '2', x1: 'clearCover + 120', y1: 'deckSlabThick - clearCover - 18', x2: 'spanLength - clearCover - 120', y2: 'deckSlabThick - clearCover - 18', spacing: 'm2Spacing * 4', radiusMm: 18 },
        // Centerline & Dimensions
        { kind: 'centerline', x1: 'halfSpan', y1: -220, x2: 'halfSpan', y2: 'totalDepth + 220', label: 'CL OF SPAN' },
        { kind: 'dimH', x1: 0, x2: 'spanLength', y: -320, extY1: 0, extY2: 0, prefix: 'SPAN L = ', suffix: ' mm' },
        { kind: 'dimV', x: -340, y1: 0, y2: 'deckSlabThick', extX1: 0, extX2: 0 },
        { kind: 'dimV', x: 'spanLength + 340', y1: 0, y2: 'totalDepth', extX1: 'spanLength', extX2: 'spanLength' },
        { kind: 'callout', barMark: '4', targetX: 'spanLength * 0.28', targetY: 'clearCover', bubbleX: 'spanLength * 0.28', bubbleY: -180, suffixExpr: 'Ø{{m4Dia}}@{{m4Spacing}} TOP DIST' },
        { kind: 'callout', barMark: '5', targetX: 'spanLength * 0.70', targetY: 'deckSlabThick - clearCover', bubbleX: 'spanLength * 0.70', bubbleY: 'deckSlabThick + 280', suffixExpr: 'Ø{{m5Dia}}@{{m5Spacing}} BOT DIST' },
      ],
    },
    {
      id: 'comp_plan_half',
      title: 'PLAN — HALF TOP REINFORCEMENT / HALF BOTTOM REINFORCEMENT',
      subtitle: 'Left Half: Top Mat (Marks 1 & 4 Dashed) · Right Half: Bottom Mat (Marks 2 & 5 Solid)',
      scaleLabel: 'SCALE 1:75',
      sheetX: 90,
      sheetY: 500,
      mmToSheetPx: 0.068,
      modelWidthMm: 'spanLength',
      modelHeightMm: 'deckWidth',
      primitives: [
        // Outer deck boundary
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'spanLength', h: 'deckWidth' },
        // Crash barrier edge strips
        { kind: 'rect', layer: 'dim', x: 0, y: 0, w: 'spanLength', h: 'crashBarrierWidth', dashed: true },
        { kind: 'rect', layer: 'dim', x: 0, y: 'deckWidth - crashBarrierWidth', w: 'spanLength', h: 'crashBarrierWidth', dashed: true },
        // Girder centerlines
        { kind: 'centerline', x1: -250, y1: 'overhangW', x2: 'spanLength + 250', y2: 'overhangW', label: 'CL GIRDER G1' },
        { kind: 'centerline', x1: -250, y1: 'deckWidth / 2', x2: 'spanLength + 250', y2: 'deckWidth / 2', label: 'CL CARRIAGEWAY' },
        { kind: 'centerline', x1: -250, y1: 'deckWidth - overhangW', x2: 'spanLength + 250', y2: 'deckWidth - overhangW', label: 'CL GIRDER Gn' },
        { kind: 'centerline', x1: 'halfSpan', y1: -300, x2: 'halfSpan', y2: 'deckWidth + 300', label: 'HALF TOP | HALF BOT' },
        // Left Half: Top Transverse (Mark 1, dashed) & Top Dist (Mark 4, dashed)
        { kind: 'rebarLineArray', barMark: '1', axis: 'x', spanStart: 250, spanEnd: 'halfSpan - 150', spacing: 'm1Spacing * 8', segStart: 120, segEnd: 'deckWidth - 120', dashed: true },
        { kind: 'rebarLineArray', barMark: '4', axis: 'y', spanStart: 250, spanEnd: 'deckWidth - 250', spacing: 'm4Spacing * 5', segStart: 120, segEnd: 'halfSpan - 120', dashed: true },
        // Right Half: Bottom Transverse (Mark 2, solid) & Bot Dist (Mark 5, solid)
        { kind: 'rebarLineArray', barMark: '2', axis: 'x', spanStart: 'halfSpan + 150', spanEnd: 'spanLength - 250', spacing: 'm2Spacing * 8', segStart: 120, segEnd: 'deckWidth - 120' },
        { kind: 'rebarLineArray', barMark: '5', axis: 'y', spanStart: 250, spanEnd: 'deckWidth - 250', spacing: 'm5Spacing * 5', segStart: 'halfSpan + 120', segEnd: 'spanLength - 120' },
        // Dimensions & Callouts
        { kind: 'dimH', x1: 0, x2: 'spanLength', y: -420, extY1: 0, extY2: 0 },
        { kind: 'dimV', x: -420, y1: 0, y2: 'deckWidth', extX1: 0, extX2: 0, prefix: 'W = ' },
        { kind: 'dimV', x: 'spanLength + 420', y1: 'crashBarrierWidth', y2: 'deckWidth - crashBarrierWidth', extX1: 'spanLength', extX2: 'spanLength', prefix: 'CW = ' },
        { kind: 'callout', barMark: '1', targetX: 'spanLength * 0.25', targetY: 'deckWidth * 0.22', bubbleX: 'spanLength * 0.25', bubbleY: -220, suffixExpr: 'Ø{{m1Dia}}@{{m1Spacing}} TOP' },
        { kind: 'callout', barMark: '2', targetX: 'spanLength * 0.75', targetY: 'deckWidth * 0.22', bubbleX: 'spanLength * 0.75', bubbleY: -220, suffixExpr: 'Ø{{m2Dia}}@{{m2Spacing}} BOT' },
      ],
    },
    {
      id: 'comp_section_bb',
      title: 'SECTION B-B — TYPICAL DECK CROSS-SECTION OVER STEEL PLATE GIRDERS',
      subtitle: 'Composite Steel Plate Girders · Haunch Bars (6) · Deck Mats (1, 2) · NJ Crash Barriers',
      scaleLabel: 'SCALE 1:50',
      sheetX: 90,
      sheetY: 1380,
      mmToSheetPx: 0.088,
      modelWidthMm: 'deckWidth',
      modelHeightMm: 'totalDepth + crashBarrierHeight',
      primitives: [
        // Left & Right Crash Barriers
        { kind: 'rect', layer: 'concrete', x: 0, y: 0, w: 'crashBarrierWidth', h: 'crashBarrierHeight' },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth - crashBarrierWidth', y: 0, w: 'crashBarrierWidth', h: 'crashBarrierHeight' },
        // Deck Slab
        { kind: 'rect', layer: 'concrete', x: 0, y: 'crashBarrierHeight', w: 'deckWidth', h: 'deckSlabThick' },
        // Exterior & Interior Steel Plate Girders (Left, Mid-Left, Mid-Right, Right)
        { kind: 'rect', layer: 'concrete', x: 'overhangW - steelTopFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick', w: 'steelTopFlangeW', h: 'haunchDepth' },
        { kind: 'rect', layer: 'concrete', x: 'overhangW - 30', y: 'crashBarrierHeight + deckSlabThick + haunchDepth', w: 60, h: 'steelWebDepth' },
        { kind: 'rect', layer: 'concrete', x: 'overhangW - steelBotFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick + haunchDepth + steelWebDepth', w: 'steelBotFlangeW', h: 40 },

        { kind: 'rect', layer: 'concrete', x: 'deckWidth / 2 - girderSpacing / 2 - steelTopFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick', w: 'steelTopFlangeW', h: 'haunchDepth' },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth / 2 - girderSpacing / 2 - 30', y: 'crashBarrierHeight + deckSlabThick + haunchDepth', w: 60, h: 'steelWebDepth' },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth / 2 - girderSpacing / 2 - steelBotFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick + haunchDepth + steelWebDepth', w: 'steelBotFlangeW', h: 40 },

        { kind: 'rect', layer: 'concrete', x: 'deckWidth / 2 + girderSpacing / 2 - steelTopFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick', w: 'steelTopFlangeW', h: 'haunchDepth' },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth / 2 + girderSpacing / 2 - 30', y: 'crashBarrierHeight + deckSlabThick + haunchDepth', w: 60, h: 'steelWebDepth' },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth / 2 + girderSpacing / 2 - steelBotFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick + haunchDepth + steelWebDepth', w: 'steelBotFlangeW', h: 40 },

        { kind: 'rect', layer: 'concrete', x: 'deckWidth - overhangW - steelTopFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick', w: 'steelTopFlangeW', h: 'haunchDepth' },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth - overhangW - 30', y: 'crashBarrierHeight + deckSlabThick + haunchDepth', w: 60, h: 'steelWebDepth' },
        { kind: 'rect', layer: 'concrete', x: 'deckWidth - overhangW - steelBotFlangeW / 2', y: 'crashBarrierHeight + deckSlabThick + haunchDepth + steelWebDepth', w: 'steelBotFlangeW', h: 40 },

        // Deck Top & Bottom Transverse Bars (Marks 1 & 2)
        { kind: 'rebarLine', barMark: '1', x1: 'clearCover', y1: 'crashBarrierHeight + clearCover', x2: 'deckWidth - clearCover', y2: 'crashBarrierHeight + clearCover', hookStartDy: 120, hookEndDy: 120 },
        { kind: 'rebarLine', barMark: '2', x1: 'clearCover', y1: 'crashBarrierHeight + deckSlabThick - clearCover', x2: 'deckWidth - clearCover', y2: 'crashBarrierHeight + deckSlabThick - clearCover', hookStartDy: -120, hookEndDy: -120 },
        // Haunch stirrup loops (Mark 6)
        { kind: 'stirrupLoop', barMark: '6', x: 'overhangW - steelTopFlangeW / 2 + 40', y: 'crashBarrierHeight + deckSlabThick - 30', w: 'steelTopFlangeW - 80', h: 'haunchDepth + 20' },
        { kind: 'stirrupLoop', barMark: '6', x: 'deckWidth - overhangW - steelTopFlangeW / 2 + 40', y: 'crashBarrierHeight + deckSlabThick - 30', w: 'steelTopFlangeW - 80', h: 'haunchDepth + 20' },
        // Crash Barrier Loops (Mark 15)
        { kind: 'stirrupLoop', barMark: '15', x: 'clearCover', y: 'clearCover', w: 'crashBarrierWidth - 2 * clearCover', h: 'crashBarrierHeight + deckSlabThick - 2 * clearCover' },
        { kind: 'stirrupLoop', barMark: '15', x: 'deckWidth - crashBarrierWidth + clearCover', y: 'clearCover', w: 'crashBarrierWidth - 2 * clearCover', h: 'crashBarrierHeight + deckSlabThick - 2 * clearCover' },

        // Dimensions
        { kind: 'dimH', x1: 0, x2: 'deckWidth', y: -220, extY1: 0, extY2: 0 },
        { kind: 'dimH', x1: 'crashBarrierWidth', x2: 'deckWidth - crashBarrierWidth', y: -80, extY1: 0, extY2: 0, prefix: 'CW = ' },
        { kind: 'dimV', x: -300, y1: 'crashBarrierHeight', y2: 'crashBarrierHeight + deckSlabThick', extX1: 0, extX2: 0 },
        { kind: 'callout', barMark: '6', targetX: 'overhangW', targetY: 'crashBarrierHeight + deckSlabThick + haunchDepth / 2', bubbleX: 'overhangW + 700', bubbleY: 'crashBarrierHeight + deckSlabThick + 450', suffixExpr: 'Ø{{m6Dia}}@{{m6Spacing}} HAUNCH' },
        { kind: 'callout', barMark: '15', targetX: 'crashBarrierWidth / 2', targetY: 'crashBarrierHeight * 0.4', bubbleX: 'crashBarrierWidth + 600', bubbleY: 'crashBarrierHeight * 0.25', suffixExpr: 'Ø{{m15Dia}}@{{m15Spacing}} CRASH BARRIER' },
      ],
    },
  ],
  bbsItems: [
    {
      barMark: '1',
      description: 'Deck Slab Top Transverse Main Bars',
      zoneLabel: 'Top Mat (Full Span)',
      shapeLabel: 'U-Hooks Both Ends',
      diaKey: 'm1Dia',
      spacingKey: 'm1Spacing',
      countExpr: 'ceil(spanLength / m1Spacing) + 1',
      cuttingLengthExpr: 'deckWidth - 2 * clearCover + 2 * (deckSlabThick - 2 * clearCover)',
    },
    {
      barMark: '2',
      description: 'Deck Slab Bottom Transverse Main Bars',
      zoneLabel: 'Bottom Mat (Full Span)',
      shapeLabel: 'U-Hooks Both Ends',
      diaKey: 'm2Dia',
      spacingKey: 'm2Spacing',
      countExpr: 'ceil(spanLength / m2Spacing) + 1',
      cuttingLengthExpr: 'deckWidth - 2 * clearCover + 2 * (deckSlabThick - 2 * clearCover)',
    },
    {
      barMark: '4',
      description: 'Deck Slab Top Longitudinal Distribution Bars',
      zoneLabel: 'Top Mat (Full Width)',
      shapeLabel: 'Straight + End Hooks',
      diaKey: 'm4Dia',
      spacingKey: 'm4Spacing',
      countExpr: 'ceil(deckWidth / m4Spacing) + 1',
      cuttingLengthExpr: 'spanLength - 2 * clearCover + 2 * 200',
    },
    {
      barMark: '5',
      description: 'Deck Slab Bottom Longitudinal Distribution Bars',
      zoneLabel: 'Bottom Mat (Full Width)',
      shapeLabel: 'Straight + End Hooks',
      diaKey: 'm5Dia',
      spacingKey: 'm5Spacing',
      countExpr: 'ceil(deckWidth / m5Spacing) + 1',
      cuttingLengthExpr: 'spanLength - 2 * clearCover + 2 * 200',
    },
    {
      barMark: '6',
      description: 'Haunch Reinforcement Bars Over Steel Girders',
      zoneLabel: 'All Girder Haunches',
      shapeLabel: 'Bent Haunch Tie',
      diaKey: 'm6Dia',
      spacingKey: 'm6Spacing',
      countExpr: 'numGirders * (ceil(spanLength / m6Spacing) + 1)',
      cuttingLengthExpr: 'steelTopFlangeW + 2 * haunchDepth + 600',
    },
    {
      barMark: '15',
      description: 'RCC Crash Barrier Closed Stirrups & Dowels (Both Sides)',
      zoneLabel: 'Left & Right Crash Barriers',
      shapeLabel: 'NJ Closed Loop',
      diaKey: 'm15Dia',
      spacingKey: 'm15Spacing',
      countExpr: '2 * (ceil(spanLength / m15Spacing) + 1)',
      cuttingLengthExpr: '2 * (crashBarrierHeight + crashBarrierWidth) + 2 * deckSlabThick',
    },
  ],
};

/** Built-in declarative multi-view bridge templates (synced with Design Line Smart Bridge v2 Bridge Type Registry) */
export const BUILTIN_DECLARATIVE_TEMPLATES: DeclarativeBridgeTemplate[] = [
  COMPOSITE_STEEL_PLATE_TEMPLATE,
  RCC_TBEAM_BRIDGE_TEMPLATE,
  RCC_BOX_CULVERT_TEMPLATE,
];

// ============================================================================
// Native AutoCAD AutoLISP (.LSP) Compiler for Declarative Multi-View Templates
// ============================================================================

function sanitizeLispString(text: string): string {
  return text.replace(/\\/g, '/').replace(/"/g, "'").replace(/Φ/g, '%%c');
}

export function generateDeclarativeBridgeAutoLisp(
  template: DeclarativeBridgeTemplate,
  values: BridgeVariableValues
): string {
  const scope = buildEvaluationScope(template, values);
  const bbs = computeDeclarativeBridgeBbs(template, values);
  const cmdName = (template.lispCommand || 'BRIDGECAD').replace(/[^A-Za-z0-9_]/g, '').toUpperCase() || 'BRIDGECAD';

  const SHEET_H = 1684;
  // Convert top-down SVG sheet coordinates (x, y) into AutoCAD modelspace (X right, Y up) scaled 10x to mm sheet units
  const toAcadX = (svgX: number): string => (svgX * 10).toFixed(2);
  const toAcadY = (svgY: number): string => ((SHEET_H - svgY) * 10).toFixed(2);

  const lines: string[] = [
    `;;; ==========================================================================`,
    `;;; ${sanitizeLispString(template.sheetMeta.projectTitle)}`,
    `;;; Template ID : ${sanitizeLispString(template.id)} (${sanitizeLispString(template.codeStandard)})`,
    `;;; Command     : ${cmdName}`,
    `;;; Features    : OSNAP-safe ENTMAKE geometry + Native AutoCAD DIMENSION entities`,
    `;;; ==========================================================================`,
    `(vl-load-com)`,
    ``,
    `(defun c:${cmdName} ( / old_osmode old_cmdecho )`,
    `  (setq old_osmode (getvar "OSMODE"))`,
    `  (setq old_cmdecho (getvar "CMDECHO"))`,
    `  (setvar "CMDECHO" 0)`,
    `  (setvar "OSMODE" 0)`,
    `  (regapp "ACAD")`,
    ``,
    `  ;; --- Parametric Input Variables (mm / nos) ---`,
  ];

  for (const v of template.variables) {
    const val = scope[v.key] ?? v.defaultValue;
    const safeVar = v.key.replace(/[^a-zA-Z0-9_]/g, '_');
    lines.push(`  (setq ${safeVar} ${val.toFixed(1)}) ; ${sanitizeLispString(v.label)} (${sanitizeLispString(v.unit)})`);
  }

  lines.push(
    ``,
    `  ;; --- Helper Constructors ---`,
    `  (defun mk-layer (name col ltype)`,
    `    (if (not (tblsearch "LAYER" name))`,
    `      (entmake (list '(0 . "LAYER") '(100 . "AcDbSymbolTableRecord") '(100 . "AcDbLayerTableRecord")`,
    `                     (cons 2 name) '(70 . 0) (cons 62 col) (cons 6 ltype)))))`,
    `  (defun mk-line (lay x1 y1 x2 y2)`,
    `    (entmake (list '(0 . "LINE") (cons 8 lay) (list 10 x1 y1 0.0) (list 11 x2 y2 0.0))))`,
    `  (defun mk-rect (lay x1 y1 x2 y2)`,
    `    (entmake (list '(0 . "LWPOLYLINE") '(100 . "AcDbEntity") (cons 8 lay) '(100 . "AcDbPolyline")`,
    `                   '(90 . 4) '(70 . 1)`,
    `                   (list 10 x1 y1) (list 10 x2 y1) (list 10 x2 y2) (list 10 x1 y2))))`,
    `  (defun mk-circle (lay cx cy r)`,
    `    (entmake (list '(0 . "CIRCLE") (cons 8 lay) (list 10 cx cy 0.0) (cons 40 r))))`,
    `  (defun mk-text (lay tx ty h str align)`,
    `    (entmake (list '(0 . "TEXT") (cons 8 lay) (list 10 tx ty 0.0) (list 11 tx ty 0.0)`,
    `                   (cons 40 h) (cons 1 str) (cons 72 align) '(73 . 0))))`,
    `  (defun mk-dim-h (lay x1 y1 x2 y2 dimY txt)`,
    `    (entmake (list '(0 . "DIMENSION") '(100 . "AcDbEntity") (cons 8 lay) '(100 . "AcDbDimension")`,
    `                   (list 10 x2 dimY 0.0) '(70 . 32) (cons 1 txt)`,
    `                   '(100 . "AcDbAlignedDimension")`,
    `                   (list 13 x1 y1 0.0) (list 14 x2 y2 0.0) '(50 . 0.0)`,
    `                   '(100 . "AcDbRotatedDimension"))))`,
    `  (defun mk-dim-v (lay x1 y1 x2 y2 dimX txt)`,
    `    (entmake (list '(0 . "DIMENSION") '(100 . "AcDbEntity") (cons 8 lay) '(100 . "AcDbDimension")`,
    `                   (list 10 dimX y2 0.0) '(70 . 32) (cons 1 txt)`,
    `                   '(100 . "AcDbAlignedDimension")`,
    `                   (list 13 x1 y1 0.0) (list 14 x2 y2 0.0) (cons 50 (/ pi 2.0))`,
    `                   '(100 . "AcDbRotatedDimension"))))`,
    ``,
    `  ;; --- Layer Setup ---`,
    `  (mk-layer "BR-BORDER" 7 "CONTINUOUS")`,
    `  (mk-layer "BR-CONCRETE" 7 "CONTINUOUS")`,
    `  (mk-layer "BR-REBAR-MAIN" 1 "CONTINUOUS")`,
    `  (mk-layer "BR-REBAR-STIRRUP" 3 "CONTINUOUS")`,
    `  (mk-layer "BR-CENTERLINE" 4 "CONTINUOUS")`,
    `  (mk-layer "BR-DIM" 2 "CONTINUOUS")`,
    `  (mk-layer "BR-BAR-LABEL" 6 "CONTINUOUS")`,
    `  (mk-layer "BR-SCHEDULE" 7 "CONTINUOUS")`,
    ``,
    `  ;; --- ISO A1 Outer Sheet Border ---`,
    `  (mk-rect "BR-BORDER" ${toAcadX(24)} ${toAcadY(1660)} ${toAcadX(2360)} ${toAcadY(24)})`
  );

  // Emit each 2D View
  for (const view of template.views) {
    const ox = view.sheetX;
    const oy = view.sheetY;
    const sc = view.mmToSheetPx;
    const modelW = evalParametricExpr(view.modelWidthMm, scope, 3000) * sc;
    const modelH = evalParametricExpr(view.modelHeightMm, scope, 2000) * sc;

    lines.push(``, `  ;; --- View: ${sanitizeLispString(view.title)} ---`);

    for (const prim of view.primitives) {
      if (prim.kind === 'rect') {
        const rx = ox + evalParametricExpr(prim.x, scope) * sc;
        const ry = oy + evalParametricExpr(prim.y, scope) * sc;
        const rw = evalParametricExpr(prim.w, scope) * sc;
        const rh = evalParametricExpr(prim.h, scope) * sc;
        const lay = prim.layer === 'rebar' ? 'BR-REBAR-MAIN' : prim.layer === 'stirrup' ? 'BR-REBAR-STIRRUP' : 'BR-CONCRETE';
        lines.push(`  (mk-rect "${lay}" ${toAcadX(rx)} ${toAcadY(ry + rh)} ${toAcadX(rx + rw)} ${toAcadY(ry)})`);
      } else if (prim.kind === 'polygon' && prim.points.length >= 2) {
        const pts = prim.points.map(([px, py]) => [
          ox + evalParametricExpr(px, scope) * sc,
          oy + evalParametricExpr(py, scope) * sc,
        ]);
        for (let i = 0; i < pts.length - 1; i++) {
          lines.push(
            `  (mk-line "BR-CONCRETE" ${toAcadX(pts[i][0])} ${toAcadY(pts[i][1])} ${toAcadX(pts[i + 1][0])} ${toAcadY(pts[i + 1][1])})`
          );
        }
        if (prim.closed && pts.length > 2) {
          const last = pts[pts.length - 1];
          lines.push(
            `  (mk-line "BR-CONCRETE" ${toAcadX(last[0])} ${toAcadY(last[1])} ${toAcadX(pts[0][0])} ${toAcadY(pts[0][1])})`
          );
        }
      } else if (prim.kind === 'rebarLine') {
        const x1 = ox + evalParametricExpr(prim.x1, scope) * sc;
        const y1 = oy + evalParametricExpr(prim.y1, scope) * sc;
        const x2 = ox + evalParametricExpr(prim.x2, scope) * sc;
        const y2 = oy + evalParametricExpr(prim.y2, scope) * sc;
        lines.push(`  (mk-line "BR-REBAR-MAIN" ${toAcadX(x1)} ${toAcadY(y1)} ${toAcadX(x2)} ${toAcadY(y2)})`);
        const hsDy = evalParametricExpr(prim.hookStartDy, scope, 0) * sc;
        const heDy = evalParametricExpr(prim.hookEndDy, scope, 0) * sc;
        const hsDx = evalParametricExpr(prim.hookStartDx, scope, 0) * sc;
        const heDx = evalParametricExpr(prim.hookEndDx, scope, 0) * sc;
        if (Math.abs(hsDy) > 0.2 || Math.abs(hsDx) > 0.2) {
          lines.push(`  (mk-line "BR-REBAR-MAIN" ${toAcadX(x1)} ${toAcadY(y1)} ${toAcadX(x1 + hsDx)} ${toAcadY(y1 + hsDy)})`);
        }
        if (Math.abs(heDy) > 0.2 || Math.abs(heDx) > 0.2) {
          lines.push(`  (mk-line "BR-REBAR-MAIN" ${toAcadX(x2)} ${toAcadY(y2)} ${toAcadX(x2 + heDx)} ${toAcadY(y2 + heDy)})`);
        }
      } else if (prim.kind === 'stirrupLoop') {
        const sx = ox + evalParametricExpr(prim.x, scope) * sc;
        const sy = oy + evalParametricExpr(prim.y, scope) * sc;
        const sw = evalParametricExpr(prim.w, scope) * sc;
        const sh = evalParametricExpr(prim.h, scope) * sc;
        lines.push(`  (mk-rect "BR-REBAR-STIRRUP" ${toAcadX(sx)} ${toAcadY(sy + sh)} ${toAcadX(sx + sw)} ${toAcadY(sy)})`);
      } else if (prim.kind === 'rebarDotArray') {
        const x1Mm = evalParametricExpr(prim.x1, scope);
        const y1Mm = evalParametricExpr(prim.y1, scope);
        const x2Mm = evalParametricExpr(prim.x2, scope);
        const y2Mm = evalParametricExpr(prim.y2, scope);
        const distMm = Math.hypot(x2Mm - x1Mm, y2Mm - y1Mm);
        const count = prim.count !== undefined
          ? Math.max(2, Math.min(80, Math.round(evalParametricExpr(prim.count, scope, 4))))
          : Math.max(2, Math.min(80, Math.floor(distMm / Math.max(40, evalParametricExpr(prim.spacing, scope, 150))) + 1));
        const rSheet = Math.max(2.1, evalParametricExpr(prim.radiusMm, scope, 12) * sc);
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0.5 : i / (count - 1);
          const cx = ox + (x1Mm + (x2Mm - x1Mm) * t) * sc;
          const cy = oy + (y1Mm + (y2Mm - y1Mm) * t) * sc;
          lines.push(`  (mk-circle "BR-REBAR-MAIN" ${toAcadX(cx)} ${toAcadY(cy)} ${(rSheet * 10).toFixed(1)})`);
        }
      } else if (prim.kind === 'rebarLineArray') {
        const s0 = evalParametricExpr(prim.spanStart, scope);
        const s1 = evalParametricExpr(prim.spanEnd, scope);
        const step = Math.max(35, evalParametricExpr(prim.spacing, scope, 200));
        const a0 = evalParametricExpr(prim.segStart, scope);
        const a1 = evalParametricExpr(prim.segEnd, scope);
        const steps = Math.min(90, Math.max(1, Math.floor(Math.abs(s1 - s0) / step)));
        for (let i = 0; i <= steps; i++) {
          const pos = s0 + i * step;
          if (pos > Math.max(s0, s1) + 1) break;
          if (prim.axis === 'x') {
            lines.push(
              `  (mk-line "BR-REBAR-STIRRUP" ${toAcadX(ox + pos * sc)} ${toAcadY(oy + a0 * sc)} ${toAcadX(ox + pos * sc)} ${toAcadY(oy + a1 * sc)})`
            );
          } else {
            lines.push(
              `  (mk-line "BR-REBAR-MAIN" ${toAcadX(ox + a0 * sc)} ${toAcadY(oy + pos * sc)} ${toAcadX(ox + a1 * sc)} ${toAcadY(oy + pos * sc)})`
            );
          }
        }
      } else if (prim.kind === 'dimH') {
        const x1Mm = evalParametricExpr(prim.x1, scope);
        const x2Mm = evalParametricExpr(prim.x2, scope);
        const yMm = evalParametricExpr(prim.y, scope);
        const ext1Mm = prim.extY1 !== undefined ? evalParametricExpr(prim.extY1, scope) : yMm;
        const ext2Mm = prim.extY2 !== undefined ? evalParametricExpr(prim.extY2, scope) : yMm;
        const valMm = prim.labelExpr !== undefined
          ? Math.round(evalParametricExpr(prim.labelExpr, scope))
          : Math.round(Math.abs(x2Mm - x1Mm));
        const label = sanitizeLispString(`${prim.prefix ?? ''}${valMm}${prim.suffix ?? ''}`);
        lines.push(
          `  (mk-dim-h "BR-DIM" ${toAcadX(ox + x1Mm * sc)} ${toAcadY(oy + ext1Mm * sc)} ${toAcadX(ox + x2Mm * sc)} ${toAcadY(oy + ext2Mm * sc)} ${toAcadY(oy + yMm * sc)} "${label}")`
        );
      } else if (prim.kind === 'dimV') {
        const xMm = evalParametricExpr(prim.x, scope);
        const y1Mm = evalParametricExpr(prim.y1, scope);
        const y2Mm = evalParametricExpr(prim.y2, scope);
        const ext1Mm = prim.extX1 !== undefined ? evalParametricExpr(prim.extX1, scope) : xMm;
        const ext2Mm = prim.extX2 !== undefined ? evalParametricExpr(prim.extX2, scope) : xMm;
        const valMm = prim.labelExpr !== undefined
          ? Math.round(evalParametricExpr(prim.labelExpr, scope))
          : Math.round(Math.abs(y2Mm - y1Mm));
        const label = sanitizeLispString(`${prim.prefix ?? ''}${valMm}${prim.suffix ?? ''}`);
        lines.push(
          `  (mk-dim-v "BR-DIM" ${toAcadX(ox + ext1Mm * sc)} ${toAcadY(oy + y1Mm * sc)} ${toAcadX(ox + ext2Mm * sc)} ${toAcadY(oy + y2Mm * sc)} ${toAcadX(ox + xMm * sc)} "${label}")`
        );
      } else if (prim.kind === 'callout') {
        const tx = ox + evalParametricExpr(prim.targetX, scope) * sc;
        const ty = oy + evalParametricExpr(prim.targetY, scope) * sc;
        const bx = ox + evalParametricExpr(prim.bubbleX, scope) * sc;
        const by = oy + evalParametricExpr(prim.bubbleY, scope) * sc;
        lines.push(`  (mk-line "BR-BAR-LABEL" ${toAcadX(tx)} ${toAcadY(ty)} ${toAcadX(bx)} ${toAcadY(by)})`);
        lines.push(`  (mk-circle "BR-BAR-LABEL" ${toAcadX(bx)} ${toAcadY(by)} 130.0)`);
        lines.push(`  (mk-text "BR-BAR-LABEL" ${toAcadX(bx)} ${toAcadY(by + 3.5)} 95.0 "${sanitizeLispString(prim.barMark)}" 1)`);
        if (prim.suffixExpr) {
          const suf = sanitizeLispString(interpolateTemplateText(prim.suffixExpr, scope));
          lines.push(`  (mk-text "BR-BAR-LABEL" ${toAcadX(bx + 17)} ${toAcadY(by + 3.5)} 85.0 "${suf}" 0)`);
        }
      } else if (prim.kind === 'centerline') {
        const x1 = ox + evalParametricExpr(prim.x1, scope) * sc;
        const y1 = oy + evalParametricExpr(prim.y1, scope) * sc;
        const x2 = ox + evalParametricExpr(prim.x2, scope) * sc;
        const y2 = oy + evalParametricExpr(prim.y2, scope) * sc;
        lines.push(`  (mk-line "BR-CENTERLINE" ${toAcadX(x1)} ${toAcadY(y1)} ${toAcadX(x2)} ${toAcadY(y2)})`);
        if (prim.label) {
          lines.push(`  (mk-text "BR-CENTERLINE" ${toAcadX(x1)} ${toAcadY(y1 - 8)} 85.0 "${sanitizeLispString(prim.label)}" 1)`);
        }
      }
    }

    // View Title below view
    const titleCx = ox + modelW * 0.5;
    const titleY = oy + modelH + 78;
    lines.push(`  (mk-text "BR-SCHEDULE" ${toAcadX(titleCx)} ${toAcadY(titleY)} 125.0 "${sanitizeLispString(view.title)}" 1)`);
    lines.push(`  (mk-text "BR-SCHEDULE" ${toAcadX(titleCx)} ${toAcadY(titleY + 18)} 95.0 "${sanitizeLispString(view.scaleLabel)}" 1)`);
  }

  // Right-Hand Schedule Table & Notes + Title Block
  const schedX = 1715;
  let curY = 75;
  lines.push(
    ``,
    `  ;; --- Schedule of Reinforcement & Notes ---`,
    `  (mk-text "BR-SCHEDULE" ${toAcadX(schedX)} ${toAcadY(curY)} 135.0 "SCHEDULE OF BRIDGE REINFORCEMENT" 0)`
  );
  curY += 28;
  lines.push(`  (mk-rect "BR-SCHEDULE" ${toAcadX(schedX)} ${toAcadY(curY + (bbs.length + 1) * 26)} ${toAcadX(2335)} ${toAcadY(curY)})`);
  lines.push(
    `  (mk-text "BR-SCHEDULE" ${toAcadX(schedX + 10)} ${toAcadY(curY + 17)} 90.0 "MARK | DESCRIPTION | DIA & SPACING | NOS | CUT LEN (mm) | WT (kg)" 0)`
  );
  curY += 26;
  for (const row of bbs) {
    const rowStr = sanitizeLispString(
      `(${row.barMark}) | ${row.description.slice(0, 26)} | ${row.spacingOrCountLabel} | ${row.barsTotal} | ${row.cuttingLengthMm} | ${row.totalWeightKg.toFixed(1)}`
    );
    lines.push(`  (mk-line "BR-SCHEDULE" ${toAcadX(schedX)} ${toAcadY(curY)} ${toAcadX(2335)} ${toAcadY(curY)})`);
    lines.push(`  (mk-text "BR-SCHEDULE" ${toAcadX(schedX + 10)} ${toAcadY(curY + 17)} 82.0 "${rowStr}" 0)`);
    curY += 26;
  }

  curY += 45;
  lines.push(`  (mk-text "BR-SCHEDULE" ${toAcadX(schedX)} ${toAcadY(curY)} 125.0 "GENERAL NOTES:-" 0)`);
  curY += 24;
  for (const note of template.sheetMeta.notes) {
    const cleanNote = sanitizeLispString(interpolateTemplateText(note, scope));
    lines.push(`  (mk-text "BR-SCHEDULE" ${toAcadX(schedX)} ${toAcadY(curY)} 85.0 "${cleanNote}" 0)`);
    curY += 20;
  }

  // Title Block at bottom-right
  lines.push(
    `  (mk-rect "BR-BORDER" ${toAcadX(1715)} ${toAcadY(1645)} ${toAcadX(2345)} ${toAcadY(1475)})`,
    `  (mk-text "BR-BORDER" ${toAcadX(1735)} ${toAcadY(1515)} 125.0 "${sanitizeLispString(template.sheetMeta.projectTitle)}" 0)`,
    `  (mk-text "BR-BORDER" ${toAcadX(1735)} ${toAcadY(1555)} 95.0 "CODE: ${sanitizeLispString(template.codeStandard)} | CONCRETE: ${sanitizeLispString(template.sheetMeta.concreteGrade)} | STEEL: ${sanitizeLispString(template.sheetMeta.steelGrade)}" 0)`,
    `  (mk-text "BR-BORDER" ${toAcadX(1735)} ${toAcadY(1605)} 100.0 "DWG NO: ${sanitizeLispString(template.sheetMeta.drawingNo)}" 0)`,
    ``,
    `  (setvar "OSMODE" old_osmode)`,
    `  (setvar "CMDECHO" old_cmdecho)`,
    `  (command "_.ZOOM" "_E")`,
    `  (princ (strcat "\\n[${cmdName}] Generated parametric 2D bridge sheet successfully."))`,
    `  (princ)`,
    `)`,
    `(princ "\\nLoaded parametric bridge AutoLISP. Type ${cmdName} to generate drawing.")`,
    `(princ)`
  );

  return lines.join('\n');
}
