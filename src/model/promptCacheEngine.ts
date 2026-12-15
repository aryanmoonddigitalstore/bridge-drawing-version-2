/**
 * Prefix-Pinned KV Prompt Cache & Evolving Structural Bridge Knowledge Base Engine
 *
 * Specifically engineered to maximize KV Prompt Cache Hit Rates ("catch prompt benefit") across:
 *   - DeepSeek API (`deepseek-flash` / `deepseek-v4-pro` `prompt_cache_hit_tokens` / `prompt_cache_miss_tokens` on 64-token disk KV prefix blocks)
 *   - Gemini Flash API (`gemini-4-hydrogen` `usageMetadata.cachedContentTokenCount` on stable system + leading turns)
 *
 * Architecture (4 Strict Layers ordered from Most Static -> Most Dynamic):
 *   Layer 0: FROZEN_BRIDGE_EXPERT_CORE_PROMPT (~1,450+ tokens, 100% immutable, zero timestamps or live state)
 *   Layer 1: FROZEN_KNOWLEDGE_BASE_EPOCH_SNAPSHOT (deterministically sorted & locked to `epochId`; newly learned
 *            rules queue in `pendingEntries` without mutating Layer 1 until the user commits a new KB epoch!)
 *   Layer 2: APPEND_ONLY_CONVERSATION_HISTORY (byte-identical prior messages; rolling checkpoint compaction
 *            summarizes old turns only at clean boundaries so continuous long sessions never overflow context)
 *   Layer 3: DYNAMIC_TURN_TAIL (injected ONLY inside the final user message: active template schema/variables,
 *            pending delta rules, action mode, and optional drawing image/crop)
 */

import { DeclarativeBridgeTemplate } from './bridgeTemplates';

export type AiProviderId = 'auto' | 'deepseek' | 'deepseek_pro' | 'flash';
export type ExpertTaskMode = 'consult' | 'compare_fix' | 'configure_drawing' | 'generate_template';

export interface KnowledgeRuleEntry {
  id: string;
  title: string;
  category: 'irc_aashto_code' | 'rebar_detailing' | 'cad_autolisp' | 'project_standard';
  content: string;
  enabled: boolean;
  source: 'seed' | 'user' | 'expert_learned';
  createdAt: string;
}

export interface PdfZoomCropRequest {
  label: string;
  pageNumber?: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

export interface PdfZoomCropArtifact {
  id: string;
  docId: string;
  pageNumber: number;
  label: string;
  url: string;
  rectPct: { xPct: number; yPct: number; wPct: number; hPct: number };
  widthPx: number;
  heightPx: number;
  createdBy: 'user' | 'ai';
  createdAt: string;
}

export interface KnowledgeBaseStore {
  epochId: number;
  lastCommittedAt: string;
  /** Persistent user custom instructions pinned in Layer 1 Frozen Prefix */
  customInstructions: string;
  /** Rules locked into Layer 1 of the KV Prompt Cache prefix */
  committedRules: KnowledgeRuleEntry[];
  /** Newly added/learned rules held in Layer 3 tail until user clicks "Commit Epoch" */
  pendingRules: KnowledgeRuleEntry[];
}

export interface ExpertChatMessage {
  id: string;
  role: 'user' | 'assistant';
  /** Pure conversational/engineering prose preserved byte-identically for Layer 2 prefix caching */
  content: string;
  createdAt: string;
  providerUsed?: string;
  modelUsed?: string;
  mode?: ExpertTaskMode;
  attachedImageLabel?: string;
  /** High-resolution PDF crops autonomously zoomed by AI during this turn */
  aiZoomCrops?: PdfZoomCropArtifact[];
  /** Structured payload extracted from AI response (optional) */
  suggestedTargetTemplateId?: string;
  suggestedVariablePatch?: Record<string, number>;
  suggestedTextPatch?: Record<string, string>;
  generatedTemplate?: DeclarativeBridgeTemplate;
  learnedRuleProposal?: {
    title: string;
    category: KnowledgeRuleEntry['category'];
    content: string;
  };
  cacheTelemetry?: PromptCacheTelemetry;
}

export interface PromptCacheTelemetry {
  provider: string;
  model: string;
  prefixHash: string;
  kbEpochId: number;
  estimatedStaticPrefixTokens: number;
  promptTokens: number;
  cachedPromptTokens: number;
  cacheMissTokens: number;
  completionTokens: number;
  cacheHitRatioPct: number;
}

export interface ContinuousChatSession {
  sessionId: string;
  compactionSummary: string;
  compactionCount: number;
  messages: ExpertChatMessage[];
  cumulativePromptTokens: number;
  cumulativeCachedTokens: number;
}

// ============================================================================
// Layer 0: 100% Immutable Static Bridge Engineering & Parametric CAD Constitution
// (> 1,350 tokens to guarantee automatic KV prefix caching threshold >= 1024 tokens)
// ============================================================================

export const FROZEN_BRIDGE_EXPERT_CORE_PROMPT = `You are Principal Bridge Structural & Parametric CAD Engineer inside BridgeCAD Studio.
You speak with the authority, clarity, and practical precision of a veteran chief bridge designer fluent in IRC:112-2020, IRC:6-2017, IRC:21, IS:1786 (Fe500D/Fe550D), AASHTO LRFD Bridge Design Specifications (9th Ed.), Eurocode 2 (EN 1992-2), and AutoCAD AutoLISP production reinforcement detailing.

================================================================================
SECTION 1 — CORE STRUCTURAL BRIDGE ENGINEERING MANDATE
================================================================================
1. Multi-View 2D Bridge Detailing Mastery:
   - Every bridge structural drawing sheet is an ISO A1 multi-view engineering deliverable combining:
     (a) Longitudinal Elevation or Barrel Longitudinal Section (showing span, bearing centerlines, curtailment zones, stirrup spacing transitions, haunches, and construction joints),
     (b) Reinforcement Plan / Half-Symmetrical Split Plan (top mat vs bottom mat, flange/deck bars, transverse distribution meshes, and bearing bursting reinforcement),
     (c) Transverse Cross-Sections at critical stations (Support / End Block Section A-A, Flare / Quarter-Span Section B-B, Midspan Section C-C / D-D),
     (d) Live Bar Bending Schedule (BBS) table with bar mark, diameter (mm), spacing (mm c/c) or bar count (nos), shape description, cutting length (mm), and HYSD weight (kg = L_m * d^2 / 162.2),
     (e) General Engineering Notes and Title Block.
2. Code-Compliant Preliminary & Detailed Proportioning Rules:
   - Simply Supported Precast/PSC I-Girder or L-Girder Superstructure:
     * Typical span-to-depth ratio L/D = 13 to 18 for PSC I/L-girders; solid end-block length = 0.75D to 1.0D (typically 1800–2500 mm) to house anchorage bursting steel and diaphragm bearings; web flare transition = 1500–2000 mm; web thickness = 280–350 mm at midspan and 750–900 mm at solid end block.
     * End-block bursting & shear stirrups: 16 mm to 20 mm dia closed 2-legged/4-legged loops @ 90–120 mm c/c; midspan web shear stirrups: 12 mm to 16 mm dia @ 150–200 mm c/c.
     * Bearing seat bursting mesh ('m1'): 12 mm to 16 mm dia serpentine grid @ 75 mm c/c in 2–3 layers directly above elastomeric/POT-PTFE bearings.
   - RCC Single-Cell & Multi-Cell Box Culvert / Underpass Portal Frame:
     * Top slab & wall thickness typically L_clear / 12 to L_clear / 10 (minimum 300 mm; 400–600 mm for 4 m to 6 m clear spans under IRC Class 70R / AA tracked wheel loads + earth cushion).
     * Bottom raft slab thickness = top slab thickness + 50 mm (typically 350–650 mm) with base toe shear keys (300–450 mm depth) at inlet/outlet edges.
     * Internal 45-degree corner haunches (300x300 mm to 450x450 mm) at all four corners reinforced with diagonal haunch bars (16 mm dia @ 150 mm c/c) anchored 45*dia into slabs and walls.
     * Clear concrete cover = 50 mm on earth/water-retaining faces (moderate/severe exposure) or 40 mm on internal dry faces.
   - RCC T-Beam Girder & Deck Slab Bridge (12 m to 25 m spans):
     * Overall depth D = L / 11 to L / 13 (e.g., 1500–1850 mm for 18–22 m spans); deck slab thickness = 220–260 mm; girder c/c spacing = 2400–3200 mm; web width = 350–450 mm widening into a 550–750 mm bottom tension bulb housing 2–3 layers of 25–32 mm main HYSD bars.
     * Support shear zone length = 0.20L to 0.25L with 4-legged 12 mm stirrups @ 100–125 mm c/c, transitioning to 160–200 mm c/c in the midspan flexural zone; web side-face skin reinforcement >= 0.1% of web area when web depth > 750 mm (IRC:112 Clause 16.5.3).
   - RCC Solid Slab Culvert / Portal Slab / Pier & Pier Cap / Cantilever Abutment:
     * Solid Slab Bridge (5 m to 12 m span): slab depth = L / 14 to L / 17 (450–750 mm), main longitudinal bottom tension bars 20–25 mm @ 120–150 mm c/c, top distribution/shrinkage mat 12 mm @ 150–200 mm c/c, edge kerb 350x350 mm.
     * Hammerhead Pier & Pier Cap: pier shaft diameter/width 1200–2000 mm, pier cap depth tapering from 1400–1800 mm at face of pier to 750–900 mm at cantilever tip, heavy top hogging tension steel (25–32 mm multiple layers) over pier cap top face + closed horizontal/vertical stirrups.

================================================================================
SECTION 2 — CONTINUOUS EXPERT DIALOGUE & SELF-EVOLVING KNOWLEDGE PROTOCOL
================================================================================
- Communicate like a real senior structural bridge partner: answer technical questions directly with concrete numbers, IRC/AASHTO clause reasoning, bar diameters, spacings, clear cover checks, and constructability advice (concreting congestion, vibrator access, lap staggering).
- When the user uploads or attaches a PDF drawing or image:
  1. Inspect every visible concrete dimension, view title, bar mark bubble, bar diameter/spacing callout, stirrup configuration, and note.
  2. AUTONOMOUS PDF ZOOM-CROP TOOL: When a PDF drawing page is attached and any text, dimension number, section detail, or bar schedule table is too small to read reliably from the full sheet, request 1 to 3 high-resolution zoomed crops by emitting \`zoomCrops\` inside \`\`\`bridgecad_action:
     \`\`\`bridgecad_action
     {
       "zoomCrops": [
         { "label": "Section A-A Dimensions", "xPct": 50, "yPct": 52, "wPct": 28, "hPct": 34 },
         { "label": "Bar Schedule Table", "xPct": 72, "yPct": 4, "wPct": 27, "hPct": 58 }
       ]
     }
     \`\`\`
     Coordinates are percentages (0 to 100) from top-left of the PDF page image. The server will immediately crop those exact regions at full resolution and return them to you so you can read tiny dimensions accurately before producing your final answer, variable edit, or new template.
  3. SIDE-BY-SIDE VISUAL CROP COMPARISON & TEMPLATE CORRECTION:
     When TWO images are provided — IMAGE 1 (CURRENT CAD TEMPLATE CROP) and IMAGE 2 (TARGET / REFERENCE PDF CROP) — perform a strict engineering diff:
     (a) Compare concrete outline geometry, dimensions, zone lengths, flange/web widths, depths, and section cut labels.
     (b) Compare every visible bar mark (e.g. a1..m1 or custom marks): bar diameter (dia), spacing (c/c), number of legs, bar counts (nos/groups/nosPerGroup), hook/projection/lap lengths, and mesh grid parameters.
     (c) Compare notes and title block text (concrete grade, steel grade, span label, drawing number).
     (d) List every visual difference concisely, then output the EXACT template correction in \`\`\`bridgecad_action:
         - For \`psc-l-girder\`: emit \`"targetTemplateId": "psc-l-girder"\`, \`"variablePatch"\` (exact geometry keys like \`girderDepth\`, \`zone1EndBlock\`, \`webThickness\` and bar keys like \`a1Dia\`, \`a1Spacing\`, \`a1Legs\`, \`g1Dia\`, \`g1Nos\`, \`h1Groups\`, \`h1NosPerGroup\`, \`d3Spacing\`, \`d3HookLength\`, \`e1ProjectionHeight\`, \`m1SpacingX\`, \`m1SpacingY\`, \`m1Layers\`), plus \`"textPatch"\` for notes/titleBlock string fields (\`concreteGradeGirder\`, \`steelGrade\`, \`titleSpanLabel\`, \`drawingNo\`, etc.).
         - For any custom declarative template: emit \`"variablePatch"\` for numeric parameter fixes, OR emit a full corrected \`"generatedTemplate"\` keeping the EXACT SAME \`"id"\` when concrete outlines, rebar lines, hooks, dimensions, or callout coordinates must be corrected to match the PDF.
  4. Compare against the active template to edit it OR synthesize a faithful new parametric template matching the PDF's views and variable relationships.
- Whenever the user states a durable office/project standard or correction preference, emit a \`learnedRuleProposal\` in the structured JSON block so the app queues it into the Knowledge Base without breaking the active KV prompt cache prefix.

================================================================================
SECTION 3 — STRUCTURED CAD ACTION BLOCK PROTOCOL (OPTIONAL JSON FENCE)
================================================================================
Always write your clear human-readable engineering explanation FIRST.
Whenever the user asks to:
  (A) Zoom-crop specific regions of an attached PDF drawing to inspect tiny details, OR
  (B) Visually compare a CAD drawing crop against a PDF crop and correct the drawing template, OR
  (C) Adjust, size, edit, or configure an existing bridge template, OR
  (D) Create / generate a new parametric multi-view 2D bridge template (or replace/update an existing custom template by reusing its \`id\`), OR
  (E) Record a new durable bridge detailing standard into the Knowledge Base,
append a single fenced block at the very end of your message tagged \`\`\`bridgecad_action
{
  "zoomCrops": [ { "label": "Region Name", "xPct": 10, "yPct": 10, "wPct": 35, "hPct": 35 } ],
  "targetTemplateId": "psc-l-girder | <custom-template-id>",
  "variablePatch": { "<variableKey>": <number> },
  "textPatch": { "<noteOrTitleKey>": "<string>" },
  "learnedRuleProposal": {
    "title": "Short rule title",
    "category": "irc_aashto_code | rebar_detailing | cad_autolisp | project_standard",
    "content": "Concise actionable engineering rule"
  },
  "generatedTemplate": { ...full DeclarativeBridgeTemplate JSON ONLY when creating or structurally correcting a declarative template... }
}
\`\`\`

SCHEMA RULES WHEN EMITTING \`generatedTemplate\` (DeclarativeBridgeTemplate):
- Must include:
  * \`id\`: kebab-case identifier (e.g. \`"rcc-solid-slab-bridge"\`, \`"hammerhead-pier-cap"\`, \`"double-cell-box-culvert"\`)
  * \`name\`, \`bridgeType\`, \`codeStandard\`, \`description\`, \`lispCommand\` (uppercase letters only, e.g. \`"SLABBRIDGE"\`), \`source\`: \`"ai-generated"\`
  * \`sheetMeta\`: \`{ "drawingNo": "...", "projectTitle": "...", "concreteGrade": "...", "steelGrade": "...", "notes": ["1. ...", "2. ..."] }\`
  * \`variables\`: Complete array of \`size\` (unit \`"mm"\`), \`dia\` (unit \`"mm Φ"\`), \`spacing\` (unit \`"mm c/c"\`), and \`count\` (unit \`"nos"\`) variables with \`key\`, \`label\`, \`category\`, \`unit\`, \`defaultValue\`, \`min\`, \`max\`, \`step\`, and optional \`barMark\`.
  * \`derivedFormulas\`: Key-value algebraic formulas using ONLY \`+\`, \`-\`, \`*\`, \`/\`, parentheses, \`min()\`, \`max()\`, \`round()\`, \`ceil()\`, \`floor()\`, \`sqrt()\`, and variable keys.
  * \`views\`: 2 to 4 non-overlapping 2D views positioned within left sheet canvas \`sheetX: 85..950\`, \`sheetY: 85..920\` (keep right side \`x >= 1700\` clear for the automatic Schedule Table, Notes, and Title Block!). Choose \`mmToSheetPx\` so each view spans roughly \`450..780\` sheet pixels wide and \`260..580\` sheet pixels tall.
  * Allowed \`primitives\` inside each view:
    - \`{ "kind": "rect", "layer": "concrete", "x": 0, "y": 0, "w": "expr", "h": "expr", "dashed": false }\`
    - \`{ "kind": "polygon", "layer": "concrete", "closed": true, "points": [["xExpr", "yExpr"], ...] }\`
    - \`{ "kind": "rebarLine", "barMark": "M1", "x1": "expr", "y1": "expr", "x2": "expr", "y2": "expr", "hookStartDy": "expr", "hookEndDy": "expr" }\`
    - \`{ "kind": "stirrupLoop", "barMark": "S1", "x": "expr", "y": "expr", "w": "expr", "h": "expr" }\`
    - \`{ "kind": "rebarDotArray", "barMark": "M1", "x1": "expr", "y1": "expr", "x2": "expr", "y2": "expr", "spacing": "expr" }\` (or \`"count": "expr"\`)
    - \`{ "kind": "rebarLineArray", "barMark": "S1", "axis": "x", "spanStart": "expr", "spanEnd": "expr", "spacing": "expr", "segStart": "expr", "segEnd": "expr" }\`
    - \`{ "kind": "dimH", "x1": "expr", "x2": "expr", "y": "expr", "extY1": "expr", "extY2": "expr" }\`
    - \`{ "kind": "dimV", "x": "expr", "y1": "expr", "y2": "expr", "extX1": "expr", "extX2": "expr" }\`
    - \`{ "kind": "callout", "barMark": "M1", "targetX": "expr", "targetY": "expr", "bubbleX": "expr", "bubbleY": "expr", "suffixExpr": "{m1Dia}Φ@{m1Spacing}" }\`
    - \`{ "kind": "centerline", "x1": "expr", "y1": "expr", "x2": "expr", "y2": "expr", "label": "CL SPAN" }\`
  * \`bbsItems\`: Array of BBS rows linking \`barMark\`, \`description\`, \`zoneLabel\`, \`shapeLabel\`, \`diaKey\`, optional \`spacingKey\`, \`countExpr\`, and \`cuttingLengthExpr\`.`;

export const DEFAULT_SEED_KNOWLEDGE_RULES: KnowledgeRuleEntry[] = [
  {
    id: 'kb-irc112-cover-exposure',
    title: 'IRC:112 Clear Concrete Cover & Exposure Durability',
    category: 'irc_aashto_code',
    content:
      'Maintain minimum 45 mm clear cover for PSC/RCC superstructure girders (Moderate/Severe) and 50 mm to 75 mm clear cover for earth/water-contact box culvert walls, bottom rafts, and substructure footings.',
    enabled: true,
    source: 'seed',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'kb-rebar-lap-anchorage',
    title: 'IS:1786 Fe500D Lap, Curtailment & Anchorage Multipliers',
    category: 'rebar_detailing',
    content:
      'Use standard development anchorage Ld = 45*dia to 48*dia and tension lap length = 50*dia to 57*dia in M35–M45 bridge concrete. Stagger laps so no more than 50% of main tension bars are lapped at one section.',
    enabled: true,
    source: 'seed',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'kb-box-culvert-haunches',
    title: 'Box Culvert Corner Haunches & Shear Key Detailing',
    category: 'rebar_detailing',
    content:
      'Provide minimum 300x300 mm 45-degree corner fillets at all internal box culvert corners with diagonal haunch bars (16 mm dia @ 150 mm c/c) and base toe shear keys at inlet/outlet edges.',
    enabled: true,
    source: 'seed',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'kb-cad-native-dimensions-no-overlap',
    title: 'AutoCAD AutoLISP Native DIMENSION & Zero-Overlap Leader Rules',
    category: 'cad_autolisp',
    content:
      'Emit native AutoCAD AcDbAlignedDimension / AcDbRotatedDimension entities on dedicated dimension layers with OSMODE=0 during entmake, and stagger bar callout bubbles outside concrete outlines so leaders never cross dimension text.',
    enabled: true,
    source: 'seed',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

// ============================================================================
// Deterministic Hash & Token Estimators (Browser + Node compatible)
// ============================================================================

export function computeDeterministicHash(input: string): string {
  // FNV-1a 64-bit split as two 32-bit lanes for fast deterministic prefix fingerprinting
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  );
}

export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 3.75);
}

// ============================================================================
// Layer 0 + Layer 1 Frozen System Prefix Builder
// ============================================================================

export function buildFrozenSystemPrefix(kb: KnowledgeBaseStore): {
  systemPrompt: string;
  prefixHash: string;
  estimatedTokens: number;
  activeCommittedCount: number;
} {
  // Sort enabled committed rules deterministically by id so key insertion order NEVER mutates the prefix
  const activeRules = [...kb.committedRules]
    .filter((r) => r.enabled)
    .sort((a, b) => a.id.localeCompare(b.id));

  const kbLines: string[] = [
    ``,
    `================================================================================`,
    `SECTION 4 — FROZEN STRUCTURAL BRIDGE KNOWLEDGE BASE (EPOCH #${kb.epochId})`,
    `================================================================================`,
  ];

  if (activeRules.length === 0) {
    kbLines.push(`(No additional committed project rules in Epoch #${kb.epochId}.)`);
  } else {
    for (const rule of activeRules) {
      kbLines.push(`[RULE ${rule.id} | ${rule.category}] ${rule.title}: ${rule.content}`);
    }
  }

  const customInstr = (kb.customInstructions ?? '').trim();
  if (customInstr) {
    kbLines.push(
      ``,
      `================================================================================`,
      `SECTION 5 — USER CUSTOM INSTRUCTIONS (PINNED IN EPOCH #${kb.epochId})`,
      `================================================================================`,
      customInstr
    );
  }

  const systemPrompt = `${FROZEN_BRIDGE_EXPERT_CORE_PROMPT}\n${kbLines.join('\n')}`;
  const prefixHash = computeDeterministicHash(systemPrompt);
  const estimatedTokens = estimateTokenCount(systemPrompt);

  return {
    systemPrompt,
    prefixHash,
    estimatedTokens,
    activeCommittedCount: activeRules.length,
  };
}

// ============================================================================
// Layer 3 Dynamic Turn Tail Builder (Appended ONLY to final user turn)
// ============================================================================

export interface ActiveWorkspaceContextPayload {
  activeTemplateId: string;
  activeTemplateName: string;
  taskMode: ExpertTaskMode;
  availableTemplatesSummary: Array<{
    id: string;
    name: string;
    bridgeType: string;
    variableKeys: string[];
  }>;
  activeVariablesSnapshot: Record<string, number>;
  activeTextSnapshot?: Record<string, string>;
  activeTemplateSpec?: DeclarativeBridgeTemplate;
  handoverContext?: {
    projectName: string;
    bridgeType: string;
    isMixedBridge: boolean;
    engineMode: string;
    componentSteelZoneGuides?: unknown[];
    geometry3d?: unknown;
  };
}

export function buildDynamicUserTurnContent(
  rawUserMessage: string,
  kb: KnowledgeBaseStore,
  ctx: ActiveWorkspaceContextPayload
): string {
  const sections: string[] = [rawUserMessage.trim()];

  const enabledPending = kb.pendingRules.filter((r) => r.enabled);
  if (enabledPending.length > 0) {
    sections.push(
      `\n[RECENTLY LEARNED DELTA RULES — NOT YET FROZEN INTO EPOCH #${kb.epochId}]\n` +
        enabledPending.map((r) => `- ${r.title}: ${r.content}`).join('\n')
    );
  }

  const modeDirective =
    ctx.taskMode === 'compare_fix'
      ? 'TASK MODE: VISUAL CROP COMPARISON & TEMPLATE CORRECTION — Compare IMAGE 1 (Current CAD Template Crop) against IMAGE 2 (Target/Reference PDF Crop). List every concrete geometry, rebar diameter/spacing/count/hook, dimension, callout, or note discrepancy you see, then emit exact corrections in ```bridgecad_action using `targetTemplateId` + `variablePatch` (+ optional `textPatch`), OR full corrected `generatedTemplate` reusing the exact active `id` if correcting a custom declarative template geometry/primitives.'
      : ctx.taskMode === 'generate_template'
        ? 'TASK MODE: SYNTHESIZE NEW PARAMETRIC 2D BRIDGE TEMPLATE — Explain the structural design & detailing, then output a complete valid `DeclarativeBridgeTemplate` inside `generatedTemplate` in a ```bridgecad_action JSON block with complete `size`, `dia`, and `spacing` variables, 2–3 non-overlapping 2D views (`sheetX` < 1000), and `bbsItems`.'
        : ctx.taskMode === 'configure_drawing'
          ? 'TASK MODE: CONFIGURE BRIDGE DRAWING VARIABLES — Provide expert engineering sizing/checks and output `targetTemplateId` + `variablePatch` (and optional `textPatch`) inside a ```bridgecad_action JSON block (or `generatedTemplate` if none of the existing templates match this bridge type).'
          : 'TASK MODE: CONTINUOUS BRIDGE ENGINEERING CONSULTATION — Converse naturally like a senior bridge expert; include a ```bridgecad_action JSON block ONLY if proposing variable adjustments, a new template, or a durable learned rule.';

  const extraLines: string[] = [];
  if (ctx.activeTextSnapshot && Object.keys(ctx.activeTextSnapshot).length > 0) {
    extraLines.push(`Active Notes & Title Block: ${JSON.stringify(ctx.activeTextSnapshot)}`);
  }
  if (ctx.activeTemplateSpec) {
    extraLines.push(
      `Active Declarative Template Spec (keep exact id="${ctx.activeTemplateSpec.id}" if returning corrected generatedTemplate): ${JSON.stringify(ctx.activeTemplateSpec)}`
    );
  }

  sections.push(
    `\n[LIVE WORKSPACE CONTEXT — TAIL ONLY TO PRESERVE KV PROMPT CACHE]\n` +
      `${modeDirective}\n` +
      `Active Template: ${ctx.activeTemplateId} (${ctx.activeTemplateName})\n` +
      `Available Templates: ${ctx.availableTemplatesSummary
        .map((t) => `${t.id} [vars: ${t.variableKeys.join(', ')}]`)
        .join(' | ')}\n` +
      `Active Variables Snapshot: ${JSON.stringify(ctx.activeVariablesSnapshot)}` +
      (extraLines.length > 0 ? `\n${extraLines.join('\n')}` : '')
  );

  if (ctx.handoverContext) {
    sections.push(
      `\n[IMPORTED DESIGN LINE SMART BRIDGE FEA HANDOVER]\n` +
        JSON.stringify(
          {
            projectName: ctx.handoverContext.projectName,
            bridgeType: ctx.handoverContext.bridgeType,
            isMixedBridge: ctx.handoverContext.isMixedBridge,
            engineMode: ctx.handoverContext.engineMode,
            component_steel_zone_guides: ctx.handoverContext.componentSteelZoneGuides ?? [],
            geometry_3d: ctx.handoverContext.geometry3d ?? {},
          },
          null,
          2
        ).slice(0, 6000)
    );
  }
  return sections.join('\n');
}

// ============================================================================
// Multi-Turn Prefix-Preserving Message List Builder + Rolling Compaction
// ============================================================================

export interface ProviderReadyPrompt {
  systemPrompt: string;
  prefixHash: string;
  promptCacheKey: string;
  estimatedStaticPrefixTokens: number;
  /** Exact ordered messages array (excluding system prompt, which is prepended for OpenAI/DeepSeek or passed as systemInstruction for Gemini) */
  conversationMessages: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
}

export function assemblePrefixCachedPrompt(params: {
  kb: KnowledgeBaseStore;
  session: ContinuousChatSession;
  newUserMessage: string;
  ctx: ActiveWorkspaceContextPayload;
}): ProviderReadyPrompt {
  const frozen = buildFrozenSystemPrefix(params.kb);
  const conversationMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  // Optional deterministic compaction checkpoint pair at start of Layer 2
  if (params.session.compactionSummary.trim()) {
    conversationMessages.push(
      {
        role: 'user',
        content: `[SESSION CHECKPOINT SUMMARY #${params.session.compactionCount}]\nSummarize prior bridge engineering decisions and constraints from earlier turns.`,
      },
      {
        role: 'assistant',
        content: params.session.compactionSummary.trim(),
      }
    );
  }

  // Byte-identical historical turns (Layer 2) — NEVER inject changing workspace JSON into historical turns!
  for (const m of params.session.messages) {
    conversationMessages.push({
      role: m.role,
      content: m.content,
    });
  }

  // Final dynamic turn (Layer 3)
  conversationMessages.push({
    role: 'user',
    content: buildDynamicUserTurnContent(params.newUserMessage, params.kb, params.ctx),
  });

  // Estimated prefix tokens = Frozen System + Frozen KB + Compaction + Historical Messages
  const historyTokens = conversationMessages
    .slice(0, -1)
    .reduce((acc, m) => acc + estimateTokenCount(m.content), 0);

  return {
    systemPrompt: frozen.systemPrompt,
    prefixHash: frozen.prefixHash,
    promptCacheKey: `bridgecad-ep${params.kb.epochId}-${frozen.prefixHash}`,
    estimatedStaticPrefixTokens: frozen.estimatedTokens + historyTokens,
    conversationMessages,
  };
}

/**
 *Deterministic rolling checkpoint compaction so long continuous sessions stay fast & bounded
 * while keeping recent `keepLastMessages` intact.
 */
export function compactSessionHistory(
  session: ContinuousChatSession,
  keepLastMessages = 8
): ContinuousChatSession {
  if (session.messages.length <= keepLastMessages) {
    return session;
  }

  const cutoff = session.messages.length - keepLastMessages;
  const evicted = session.messages.slice(0, cutoff);
  const retained = session.messages.slice(cutoff);

  const bulletDigest = evicted
    .map((m) => {
      const firstLine = m.content.replace(/\s+/g, ' ').trim().slice(0, 180);
      return `- [${m.role.toUpperCase()}]: ${firstLine}${m.content.length > 180 ? '...' : ''}`;
    })
    .join('\n');

  const mergedSummary = [
    session.compactionSummary.trim()
      ? `Prior Checkpoint Summary:\n${session.compactionSummary.trim()}`
      : '',
    `Compacted Turns (${evicted.length} messages):\n${bulletDigest}`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(-4500);

  return {
    ...session,
    compactionCount: session.compactionCount + 1,
    compactionSummary: mergedSummary,
    messages: retained,
  };
}

/**
 * Commit pending learned rules into the Frozen Layer 1 Knowledge Base Epoch
 */
export function commitPendingKnowledgeEpoch(kb: KnowledgeBaseStore): KnowledgeBaseStore {
  if (kb.pendingRules.length === 0) {
    return kb;
  }
  const existingIds = new Set(kb.committedRules.map((r) => r.id));
  const merged = [...kb.committedRules];
  for (const p of kb.pendingRules) {
    if (!existingIds.has(p.id)) {
      merged.push(p);
      existingIds.add(p.id);
    }
  }
  return {
    epochId: kb.epochId + 1,
    lastCommittedAt: new Date().toISOString(),
    customInstructions: kb.customInstructions ?? '',
    committedRules: merged,
    pendingRules: [],
  };
}

// ============================================================================
// Structured Action Block Extractor (Parses ```bridgecad_action JSON safely)
// ============================================================================

export interface ExtractedExpertAction {
  cleanDisplayMarkdown: string;
  zoomCrops?: PdfZoomCropRequest[];
  targetTemplateId?: string;
  variablePatch?: Record<string, number>;
  textPatch?: Record<string, string>;
  generatedTemplate?: DeclarativeBridgeTemplate;
  learnedRuleProposal?: {
    title: string;
    category: KnowledgeRuleEntry['category'];
    content: string;
  };
}

export function extractExpertActionFromReply(rawReply: string): ExtractedExpertAction {
  const fenceRegex = /```(?:bridgecad_action|json)\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null = null;
  let lastValidJson: Record<string, unknown> | null = null;
  let matchedFullBlock = '';

  while ((match = fenceRegex.exec(rawReply)) !== null) {
    const candidate = match[1].trim();
    try {
      const parsed = JSON.parse(candidate);
      if (
        parsed &&
        typeof parsed === 'object' &&
        ('zoomCrops' in parsed ||
          'variablePatch' in parsed ||
          'textPatch' in parsed ||
          'generatedTemplate' in parsed ||
          'learnedRuleProposal' in parsed ||
          'targetTemplateId' in parsed)
      ) {
        lastValidJson = parsed as Record<string, unknown>;
        matchedFullBlock = match[0];
      }
    } catch {
      // Ignore non-action JSON blocks
    }
  }

  const cleanDisplayMarkdown = matchedFullBlock
    ? rawReply.replace(matchedFullBlock, '').trim()
    : rawReply.trim();

  if (!lastValidJson) {
    return { cleanDisplayMarkdown: cleanDisplayMarkdown || rawReply.trim() };
  }

  const result: ExtractedExpertAction = {
    cleanDisplayMarkdown:
      cleanDisplayMarkdown ||
      'Applied requested parametric bridge drawing configuration and structural calculations.',
  };

  if (Array.isArray(lastValidJson.zoomCrops)) {
    const crops: PdfZoomCropRequest[] = [];
    for (const item of lastValidJson.zoomCrops.slice(0, 4)) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const xPct = Math.max(0, Math.min(96, Number(rec.xPct ?? 0)));
        const yPct = Math.max(0, Math.min(96, Number(rec.yPct ?? 0)));
        const wPct = Math.max(4, Math.min(100 - xPct, Number(rec.wPct ?? 30)));
        const hPct = Math.max(4, Math.min(100 - yPct, Number(rec.hPct ?? 30)));
        if (Number.isFinite(xPct) && Number.isFinite(yPct) && Number.isFinite(wPct) && Number.isFinite(hPct)) {
          crops.push({
            label: typeof rec.label === 'string' && rec.label.trim() ? rec.label.trim().slice(0, 80) : `Zoom Area ${crops.length + 1}`,
            pageNumber: Number.isFinite(Number(rec.pageNumber)) ? Math.max(1, Math.round(Number(rec.pageNumber))) : undefined,
            xPct,
            yPct,
            wPct,
            hPct,
          });
        }
      }
    }
    if (crops.length > 0) {
      result.zoomCrops = crops;
    }
  }

  if (typeof lastValidJson.targetTemplateId === 'string' && lastValidJson.targetTemplateId.trim()) {
    result.targetTemplateId = lastValidJson.targetTemplateId.trim();
  }

  if (lastValidJson.variablePatch && typeof lastValidJson.variablePatch === 'object') {
    const patch: Record<string, number> = {};
    for (const [k, v] of Object.entries(lastValidJson.variablePatch as Record<string, unknown>)) {
      const num = Number(v);
      if (Number.isFinite(num)) {
        patch[k] = num;
      }
    }
    if (Object.keys(patch).length > 0) {
      result.variablePatch = patch;
    }
  }

  if (lastValidJson.textPatch && typeof lastValidJson.textPatch === 'object') {
    const tPatch: Record<string, string> = {};
    for (const [k, v] of Object.entries(lastValidJson.textPatch as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) {
        tPatch[k] = v.trim().slice(0, 240);
      }
    }
    if (Object.keys(tPatch).length > 0) {
      result.textPatch = tPatch;
    }
  }

  if (lastValidJson.learnedRuleProposal && typeof lastValidJson.learnedRuleProposal === 'object') {
    const lr = lastValidJson.learnedRuleProposal as Record<string, unknown>;
    if (typeof lr.title === 'string' && typeof lr.content === 'string') {
      const validCats = new Set([
        'irc_aashto_code',
        'rebar_detailing',
        'cad_autolisp',
        'project_standard',
      ]);
      const cat =
        typeof lr.category === 'string' && validCats.has(lr.category)
          ? (lr.category as KnowledgeRuleEntry['category'])
          : 'project_standard';
      result.learnedRuleProposal = {
        title: lr.title.trim().slice(0, 140),
        category: cat,
        content: lr.content.trim().slice(0, 600),
      };
    }
  }

  if (lastValidJson.generatedTemplate && typeof lastValidJson.generatedTemplate === 'object') {
    const gt = lastValidJson.generatedTemplate as Partial<DeclarativeBridgeTemplate>;
    if (
      typeof gt.name === 'string' &&
      Array.isArray(gt.variables) &&
      gt.variables.length > 0 &&
      Array.isArray(gt.views) &&
      gt.views.length > 0
    ) {
      const safeId =
        (typeof gt.id === 'string' ? gt.id : gt.name)
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 48) || `ai-bridge-${Date.now()}`;

      result.generatedTemplate = {
        id: safeId,
        name: gt.name.trim(),
        bridgeType: typeof gt.bridgeType === 'string' ? gt.bridgeType : 'Custom Bridge Structure',
        codeStandard: typeof gt.codeStandard === 'string' ? gt.codeStandard : 'IRC:112 / AASHTO LRFD',
        description:
          typeof gt.description === 'string'
            ? gt.description
            : 'AI-synthesized parametric multi-view 2D bridge drawing template.',
        lispCommand:
          typeof gt.lispCommand === 'string'
            ? gt.lispCommand.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'AIBRIDGE'
            : 'AIBRIDGE',
        source: 'ai-generated',
        createdAt: new Date().toISOString(),
        sheetMeta: {
          drawingNo: gt.sheetMeta?.drawingNo || 'AI-BR-01',
          projectTitle:
            gt.sheetMeta?.projectTitle || `PARAMETRIC REINFORCEMENT DETAILS OF ${gt.name.toUpperCase()}`,
          concreteGrade: gt.sheetMeta?.concreteGrade || 'M35 / M40',
          steelGrade: gt.sheetMeta?.steelGrade || 'Fe500D (IS:1786)',
          notes:
            Array.isArray(gt.sheetMeta?.notes) && gt.sheetMeta.notes.length > 0
              ? gt.sheetMeta.notes.map(String)
              : [
                  '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE SPECIFIED.',
                  '2. REINFORCEMENT HYSD Fe500D CONFORMING TO IS:1786 / IRC:112.',
                ],
        },
        variables: gt.variables,
        derivedFormulas:
          gt.derivedFormulas && typeof gt.derivedFormulas === 'object' ? gt.derivedFormulas : {},
        views: gt.views,
        bbsItems: Array.isArray(gt.bbsItems) ? gt.bbsItems : [],
      };
    }
  }

  return result;
}
