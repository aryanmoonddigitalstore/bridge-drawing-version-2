import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_DECLARATIVE_TEMPLATES,
  computeDeclarativeBridgeBbs,
  evalParametricExpr,
  generateDeclarativeBridgeAutoLisp,
  getDefaultVariableValues,
  RCC_BOX_CULVERT_TEMPLATE,
  RCC_TBEAM_BRIDGE_TEMPLATE,
} from './bridgeTemplates';
import {
  assemblePrefixCachedPrompt,
  buildFrozenSystemPrefix,
  commitPendingKnowledgeEpoch,
  compactSessionHistory,
  ContinuousChatSession,
  DEFAULT_SEED_KNOWLEDGE_RULES,
  extractExpertActionFromReply,
  KnowledgeBaseStore,
} from './promptCacheEngine';

function checkLispParenBalance(lsp: string): { open: number; close: number; minDepth: number } {
  let open = 0;
  let close = 0;
  let depth = 0;
  let minDepth = 0;
  let inString = false;
  let inComment = false;

  for (let i = 0; i < lsp.length; i++) {
    const ch = lsp[i];
    if (inComment) {
      if (ch === '\n') inComment = false;
      continue;
    }
    if (inString) {
      if (ch === '\\') i++;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === ';') inComment = true;
    else if (ch === '"') inString = true;
    else if (ch === '(') {
      open++;
      depth++;
    } else if (ch === ')') {
      close++;
      depth--;
      if (depth < minDepth) minDepth = depth;
    }
  }
  return { open, close, minDepth };
}

test('safe recursive-descent parametric expression parser evaluates arithmetic and math helpers accurately', () => {
  const scope = { clearSpan: 4500, wallThick: 450, spacing: 150, barrelLength: 12000 };
  assert.equal(evalParametricExpr('clearSpan + 2 * wallThick', scope), 5400);
  assert.equal(evalParametricExpr('ceil(barrelLength / spacing) + 1', scope), 81);
  assert.equal(evalParametricExpr('max(300, min(500, wallThick))', scope), 450);
  // Division by zero safely yields 0 rather than NaN/Infinity
  assert.equal(evalParametricExpr('clearSpan / 0', scope), 0);
});

test('RCC Box Culvert & RCC T-Beam templates update BBS steel takeoff and generate balanced native-DIMENSION AutoLISP when size, spacing, and dia change', () => {
  for (const tpl of [RCC_BOX_CULVERT_TEMPLATE, RCC_TBEAM_BRIDGE_TEMPLATE]) {
    const defaults = getDefaultVariableValues(tpl);
    const bbsDefault = computeDeclarativeBridgeBbs(tpl, defaults);
    assert.ok(bbsDefault.length >= 6);
    const defaultWeight = bbsDefault.reduce((s, r) => s + r.totalWeightKg, 0);
    assert.ok(defaultWeight > 500);

    const lspDefault = generateDeclarativeBridgeAutoLisp(tpl, defaults);
    const bal = checkLispParenBalance(lspDefault);
    assert.equal(bal.open, bal.close, `AutoLISP parentheses must balance for ${tpl.id}`);
    assert.equal(bal.minDepth, 0);
    assert.ok(lspDefault.includes(`(defun c:${tpl.lispCommand}`));
    assert.ok(lspDefault.includes('\'(0 . "DIMENSION")'));
    assert.ok(lspDefault.includes('"BR-DIM"'));

    // Increase first concrete size variable and first diameter variable
    const sizeVar = tpl.variables.find((v) => v.category === 'size')!;
    const diaVar = tpl.variables.find((v) => v.category === 'dia')!;
    const spacingVar = tpl.variables.find((v) => v.category === 'spacing')!;

    const modified = {
      ...defaults,
      [sizeVar.key]: Math.min(sizeVar.max, defaults[sizeVar.key] + 1000),
      [diaVar.key]: Math.min(diaVar.max, defaults[diaVar.key] + 4),
      [spacingVar.key]: Math.max(spacingVar.min, defaults[spacingVar.key] - 25),
    };

    const bbsModified = computeDeclarativeBridgeBbs(tpl, modified);
    const modWeight = bbsModified.reduce((s, r) => s + r.totalWeightKg, 0);
    assert.ok(
      modWeight > defaultWeight,
      `Increasing span, bar dia, and tightening spacing must increase steel weight for ${tpl.id}`
    );

    const lspModified = generateDeclarativeBridgeAutoLisp(tpl, modified);
    const balMod = checkLispParenBalance(lspModified);
    assert.equal(balMod.open, balMod.close);
    assert.ok(lspModified.includes(`(setq ${sizeVar.key} ${modified[sizeVar.key].toFixed(1)})`));
  }
});

test('Prefix-Pinned Prompt Cache Engine keeps Layer 0 + Layer 1 byte-identical across variable changes and pending KB updates', () => {
  assert.ok(BUILTIN_DECLARATIVE_TEMPLATES.length >= 3, 'Built-in multi-bridge templates (Composite Steel Plate, T-Beam, Box Culvert) are active');

  const baseKb: KnowledgeBaseStore = {
    epochId: 1,
    lastCommittedAt: '2026-01-01T00:00:00.000Z',
    customInstructions: '',
    committedRules: DEFAULT_SEED_KNOWLEDGE_RULES,
    pendingRules: [],
  };

  const prefix1 = buildFrozenSystemPrefix(baseKb);
  assert.ok(
    prefix1.estimatedTokens >= 1100,
    'Frozen static prefix must exceed 1024 tokens for automatic KV prompt caching'
  );

  // Queueing a newly learned rule into pendingRules MUST NOT invalidate Layer 1 prefix hash
  const kbWithPending: KnowledgeBaseStore = {
    ...baseKb,
    pendingRules: [
      {
        id: 'kb-pending-1',
        title: 'Minimum 55d tension lap on seismic highway bridges',
        category: 'project_standard',
        content: 'Use 55 * bar diameter tension lap length in Seismic Zone IV/V bridges.',
        enabled: true,
        source: 'expert_learned',
        createdAt: '2026-12-14T00:00:00.000Z',
      },
    ],
  };

  const prefix2 = buildFrozenSystemPrefix(kbWithPending);
  assert.equal(prefix1.systemPrompt, prefix2.systemPrompt);
  assert.equal(prefix1.prefixHash, prefix2.prefixHash);

  const session: ContinuousChatSession = {
    sessionId: 'test-session',
    compactionSummary: '',
    compactionCount: 0,
    messages: [
      {
        id: 'u1',
        role: 'user',
        content: 'What is the recommended haunch size for a 5m box culvert?',
        createdAt: '2026-12-14T00:00:00.000Z',
      },
      {
        id: 'a1',
        role: 'assistant',
        content: 'For a 5.0m clear span RCC box culvert, provide 350x350 mm 45-degree corner haunches.',
        createdAt: '2026-12-14T00:00:01.000Z',
      },
    ],
    cumulativePromptTokens: 1600,
    cumulativeCachedTokens: 1400,
  };

  const turnA = assemblePrefixCachedPrompt({
    kb: baseKb,
    session,
    newUserMessage: 'Check shear key depth.',
    ctx: {
      activeTemplateId: 'rcc-box-culvert',
      activeTemplateName: 'RCC Box Culvert',
      taskMode: 'consult',
      availableTemplatesSummary: [],
      activeVariablesSnapshot: { clearSpan: 4500, wallThick: 450 },
    },
  });

  const turnB = assemblePrefixCachedPrompt({
    kb: kbWithPending,
    session,
    newUserMessage: 'Now configure clearSpan to 6000mm.',
    ctx: {
      activeTemplateId: 'rcc-box-culvert',
      activeTemplateName: 'RCC Box Culvert',
      taskMode: 'configure_drawing',
      availableTemplatesSummary: [],
      activeVariablesSnapshot: { clearSpan: 6000, wallThick: 550 },
    },
  });

  // System prompt and all prior Layer 2 messages are 100% byte-identical!
  assert.equal(turnA.systemPrompt, turnB.systemPrompt);
  assert.equal(turnA.prefixHash, turnB.prefixHash);
  assert.deepEqual(
    turnA.conversationMessages.slice(0, -1),
    turnB.conversationMessages.slice(0, -1)
  );
  // Pending rule and updated variables appear strictly in the final Layer 3 user message
  assert.ok(
    turnB.conversationMessages[turnB.conversationMessages.length - 1].content.includes(
      'Minimum 55d tension lap'
    )
  );

  // Committing the epoch intentionally updates Epoch #2 and promotes pending rules into Layer 1
  const committedKb = commitPendingKnowledgeEpoch(kbWithPending);
  assert.equal(committedKb.epochId, 2);
  assert.equal(committedKb.pendingRules.length, 0);
  const prefixCommitted = buildFrozenSystemPrefix(committedKb);
  assert.notEqual(prefixCommitted.prefixHash, prefix1.prefixHash);

  // Custom instructions pin into Section 5 of the frozen Layer 1 prefix
  const customInstKb: KnowledgeBaseStore = {
    ...committedKb,
    customInstructions: 'Always use M45 concrete and 50 mm clear cover on river bridges.',
  };
  const prefixWithInst = buildFrozenSystemPrefix(customInstKb);
  assert.ok(prefixWithInst.systemPrompt.includes('SECTION 5 — USER CUSTOM INSTRUCTIONS'));
  assert.ok(prefixWithInst.systemPrompt.includes('Always use M45 concrete'));
  assert.notEqual(prefixWithInst.prefixHash, prefixCommitted.prefixHash);
});

test('rolling session compaction and AI bridgecad_action extractor handle custom template synthesis end-to-end', () => {
  const longSession: ContinuousChatSession = {
    sessionId: 'long-session',
    compactionSummary: '',
    compactionCount: 0,
    messages: Array.from({ length: 12 }, (_, idx) => ({
      id: `m-${idx}`,
      role: idx % 2 === 0 ? ('user' as const) : ('assistant' as const),
      content: `Turn ${idx + 1} bridge structural calculation detail for span and rebar spacing.`,
      createdAt: '2026-12-14T00:00:00.000Z',
    })),
    cumulativePromptTokens: 8000,
    cumulativeCachedTokens: 6800,
  };

  const compacted = compactSessionHistory(longSession, 4);
  assert.equal(compacted.compactionCount, 1);
  assert.equal(compacted.messages.length, 4);
  assert.ok(compacted.compactionSummary.includes('Compacted Turns (8 messages)'));

  // Test extracting a brand-new AI-generated Solid Slab Bridge template and compiling its AutoLISP
  const sampleAiReply = `Here is the complete 2-view parametric RCC Solid Slab Culvert Bridge template designed for an 8.0m clear span per IRC:112.

\`\`\`bridgecad_action
{
  "targetTemplateId": "rcc-solid-slab-culvert",
  "learnedRuleProposal": {
    "title": "Solid Slab Minimum Distribution Steel",
    "category": "irc_aashto_code",
    "content": "Provide minimum 20% of main flexural reinforcement as transverse distribution steel."
  },
  "generatedTemplate": {
    "id": "rcc-solid-slab-culvert",
    "name": "RCC Solid Slab Culvert Bridge",
    "bridgeType": "Solid Slab Superstructure",
    "codeStandard": "IRC:112-2020",
    "description": "Parametric 2-view solid slab deck with edge kerbs.",
    "lispCommand": "SOLIDSLAB",
    "sheetMeta": {
      "drawingNo": "SS-301-RF",
      "projectTitle": "REINFORCEMENT DETAILS OF RCC SOLID SLAB CULVERT",
      "concreteGrade": "M35",
      "steelGrade": "Fe500D",
      "notes": ["1. CLEAR COVER 45 MM."]
    },
    "variables": [
      { "key": "clearSpan", "label": "Clear Span", "category": "size", "unit": "mm", "defaultValue": 8000, "min": 4000, "max": 12000, "step": 250 },
      { "key": "slabDepth", "label": "Slab Depth", "category": "size", "unit": "mm", "defaultValue": 600, "min": 350, "max": 950, "step": 25 },
      { "key": "deckWidth", "label": "Deck Width", "category": "size", "unit": "mm", "defaultValue": 7500, "min": 4500, "max": 12000, "step": 250 },
      { "key": "m1Dia", "label": "(M1) Main Bottom Bar Dia", "category": "dia", "unit": "mm Φ", "defaultValue": 25, "min": 16, "max": 32, "step": 2, "barMark": "M1" },
      { "key": "m1Spacing", "label": "(M1) Main Bottom Bar Spacing", "category": "spacing", "unit": "mm c/c", "defaultValue": 130, "min": 90, "max": 200, "step": 10, "barMark": "M1" }
    ],
    "derivedFormulas": {
      "overallLen": "clearSpan + 800"
    },
    "views": [
      {
        "id": "slab_long_sec",
        "title": "LONGITUDINAL SECTION",
        "scaleLabel": "SCALE 1:25",
        "sheetX": 95,
        "sheetY": 110,
        "mmToSheetPx": 0.12,
        "modelWidthMm": "overallLen",
        "modelHeightMm": "slabDepth",
        "primitives": [
          { "kind": "rect", "layer": "concrete", "x": 0, "y": 0, "w": "overallLen", "h": "slabDepth" },
          { "kind": "rebarLine", "barMark": "M1", "x1": 45, "y1": "slabDepth - 45", "x2": "overallLen - 45", "y2": "slabDepth - 45", "hookStartDy": -250, "hookEndDy": -250 },
          { "kind": "dimH", "x1": 0, "x2": "overallLen", "y": -180 }
        ]
      }
    ],
    "bbsItems": [
      {
        "barMark": "M1",
        "description": "Main Longitudinal Bottom Tension Bar",
        "zoneLabel": "Deck Soffit",
        "shapeLabel": "U-Hooked",
        "diaKey": "m1Dia",
        "spacingKey": "m1Spacing",
        "countExpr": "ceil(deckWidth / m1Spacing) + 1",
        "cuttingLengthExpr": "overallLen - 90 + 500"
      }
    ]
  }
}
\`\`\``;

  const extracted = extractExpertActionFromReply(sampleAiReply);
  assert.ok(!extracted.cleanDisplayMarkdown.includes('bridgecad_action'));
  assert.equal(extracted.targetTemplateId, 'rcc-solid-slab-culvert');
  assert.ok(extracted.learnedRuleProposal);
  assert.ok(extracted.generatedTemplate);

  const synthTpl = extracted.generatedTemplate!;
  const synthVals = getDefaultVariableValues(synthTpl);
  const synthBbs = computeDeclarativeBridgeBbs(synthTpl, synthVals);
  assert.equal(synthBbs.length, 1);
  assert.ok(synthBbs[0].totalWeightKg > 100);

  const synthLsp = generateDeclarativeBridgeAutoLisp(synthTpl, synthVals);
  const synthBal = checkLispParenBalance(synthLsp);
  assert.equal(synthBal.open, synthBal.close);
  assert.ok(synthLsp.includes('(defun c:SOLIDSLAB'));

  // Test AI zoomCrops extraction and percentage clamping
  const zoomReply = `Zooming into the end block and title block for exact bar spacing.

\`\`\`bridgecad_action
{
  "zoomCrops": [
    { "label": "End Block Rebar", "xPct": -5, "yPct": 12.5, "wPct": 38, "hPct": 24 },
    { "label": "Bar Schedule Note", "xPct": 70, "yPct": 80, "wPct": 45, "hPct": 30 }
  ]
}
\`\`\``;
  const extractedZoom = extractExpertActionFromReply(zoomReply);
  assert.ok(!extractedZoom.cleanDisplayMarkdown.includes('bridgecad_action'));
  assert.equal(extractedZoom.zoomCrops?.length, 2);
  assert.equal(extractedZoom.zoomCrops?.[0].label, 'End Block Rebar');
  assert.equal(extractedZoom.zoomCrops?.[0].xPct, 0);
  assert.ok((extractedZoom.zoomCrops?.[1].wPct ?? 0) <= 30);

  // Test compare_fix visual crop comparison action with variablePatch + textPatch
  const compareFixReply = `Compared CAD crop vs PDF crop: a1 spacing should be 150 mm and concrete grade M45.

\`\`\`bridgecad_action
{
  "targetTemplateId": "psc-l-girder",
  "variablePatch": { "a1Spacing": 150, "g1Dia": 20 },
  "textPatch": { "concreteGradeGirder": "M45", "steelGrade": "Fe-500D" }
}
\`\`\``;
  const extractedFix = extractExpertActionFromReply(compareFixReply);
  assert.equal(extractedFix.targetTemplateId, 'psc-l-girder');
  assert.equal(extractedFix.variablePatch?.a1Spacing, 150);
  assert.equal(extractedFix.textPatch?.concreteGradeGirder, 'M45');
  assert.equal(extractedFix.textPatch?.steelGrade, 'Fe-500D');
});
