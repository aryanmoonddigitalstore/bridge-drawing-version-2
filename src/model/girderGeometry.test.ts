import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GIRDER_PARAMS,
  validateGirderParams,
} from './girderParams';
import {
  computeBarBendingSchedule,
  computeCrossSectionAt,
  computeDynamicSheetLayout,
  computeLongitudinalMetrics,
  computeMeshM1Geometry,
  resolveNonOverlappingXs,
} from './girderGeometry';
import { generateGirderAutoLisp } from './autolispGenerator';
import {
  applyPdfFineAlign,
  formatCropCorrectionBrief,
  mapSvgCropToReferencePdf,
  REFERENCE_PDF_PIXEL_HEIGHT,
  REFERENCE_PDF_PIXEL_WIDTH,
} from './cropComparison';

/**
 * Counts open vs closed parentheses in an AutoLISP file while ignoring ';' comments and '"..."' strings.
 */
function checkAutoLispParenBalance(lsp: string): { openCount: number; closeCount: number; minDepth: number } {
  let openCount = 0;
  let closeCount = 0;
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
      if (ch === '\\') {
        i++; // skip escaped character
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === ';') {
      inComment = true;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === '(') {
      openCount++;
      depth++;
    } else if (ch === ')') {
      closeCount++;
      depth--;
      if (depth < minDepth) minDepth = depth;
    }
  }

  return { openCount, closeCount, minDepth };
}

test('default longitudinal zone metrics match reference 45m PSC L-Girder PDF exactly', () => {
  const metrics = computeLongitudinalMetrics(DEFAULT_GIRDER_PARAMS);
  assert.equal(metrics.x1EndBlock, 2300);
  assert.equal(metrics.x2FlareEnd, 4300);
  assert.equal(metrics.x3TransEnd, 5300);
  assert.equal(metrics.zone3Plus4, 15450);
  assert.equal(metrics.halfGirderLength, 19750);
  assert.equal(metrics.fullGirderLength, 39500);
  assert.equal(metrics.lapStart, 3700);
  assert.equal(metrics.lapEnd, 4900);
});

test('cross-section interpolation transitions smoothly from Section A-A solid end block to Section D-D I-girder', () => {
  const secA = computeCrossSectionAt(
    DEFAULT_GIRDER_PARAMS,
    DEFAULT_GIRDER_PARAMS.geometry.sectionAX,
    'A'
  );
  const secB = computeCrossSectionAt(
    DEFAULT_GIRDER_PARAMS,
    DEFAULT_GIRDER_PARAMS.geometry.sectionBX,
    'B'
  );
  const secC = computeCrossSectionAt(
    DEFAULT_GIRDER_PARAMS,
    DEFAULT_GIRDER_PARAMS.geometry.sectionCX,
    'C'
  );
  const secD = computeCrossSectionAt(
    DEFAULT_GIRDER_PARAMS,
    DEFAULT_GIRDER_PARAMS.geometry.sectionDX,
    'D'
  );

  assert.equal(secA.isSolidEndBlock, true);
  assert.equal(secA.currentWebThickness, 800);
  assert.equal(secA.polygonPoints.length, 8);

  assert.equal(secB.isSolidEndBlock, false);
  assert.ok(secB.currentWebThickness < 800 && secB.currentWebThickness > 300);
  assert.equal(secB.polygonPoints.length, 12);

  assert.equal(secC.currentWebThickness, 300);
  assert.equal(secD.currentWebThickness, 300);
});

test('dynamic sheet layout maintains fixed true engineering scales and physically expands when concrete sizes increase', () => {
  const baseLayout = computeDynamicSheetLayout(DEFAULT_GIRDER_PARAMS);
  assert.equal(baseLayout.sheetWidth, 2384);
  assert.equal(baseLayout.sheetHeight, 1684);

  const deeperAndWider = {
    ...DEFAULT_GIRDER_PARAMS,
    geometry: {
      ...DEFAULT_GIRDER_PARAMS.geometry,
      girderDepth: 3200,
      topFlangeWidth: 1500,
      zone4Midspan: 18450,
    },
  };
  const expandedLayout = computeDynamicSheetLayout(deeperAndWider);

  // Scales stay constant (never normalizing concrete changes away)
  assert.equal(expandedLayout.sectionScale, baseLayout.sectionScale);
  assert.equal(expandedLayout.elevScaleY, baseLayout.elevScaleY);
  assert.equal(expandedLayout.elevScaleX, baseLayout.elevScaleX);

  // Sheet & view anchors dynamically expand to accommodate larger concrete geometry without overlap
  assert.ok(expandedLayout.xElevEnd > baseLayout.xElevEnd);
  assert.ok(expandedLayout.ySecRow2Top > baseLayout.ySecRow2Top);
  assert.ok(expandedLayout.sheetWidth > baseLayout.sheetWidth);
  assert.ok(expandedLayout.sheetHeight > baseLayout.sheetHeight);
});

test('mesh m1 geometry updates bays and serpentine bar length when width or spacing changes', () => {
  const defaultMesh = computeMeshM1Geometry(DEFAULT_GIRDER_PARAMS);
  assert.equal(defaultMesh.baysX, 9);
  assert.equal(defaultMesh.baysY, 9);
  assert.equal(defaultMesh.legsX, 10);
  assert.equal(defaultMesh.effectiveWidth, 675);

  const modified = {
    ...DEFAULT_GIRDER_PARAMS,
    bars: {
      ...DEFAULT_GIRDER_PARAMS.bars,
      m1: {
        ...DEFAULT_GIRDER_PARAMS.bars.m1,
        width: 750,
        length: 750,
        spacingX: 75,
        spacingY: 75,
      },
    },
  };
  const updatedMesh = computeMeshM1Geometry(modified);
  assert.equal(updatedMesh.baysX, 10);
  assert.equal(updatedMesh.legsX, 11);
  assert.ok(updatedMesh.singleLayerLengthMm > defaultMesh.singleLayerLengthMm);
});

test('Bar Bending Schedule includes all 20 bar marks (a1..k1a + m1) and reacts to variable updates', () => {
  const bbsDefault = computeBarBendingSchedule(DEFAULT_GIRDER_PARAMS);
  assert.equal(bbsDefault.length, 20);

  const g1Default = bbsDefault.find((r) => r.barMark === 'g1');
  assert.ok(g1Default);
  assert.equal(g1Default.barsInFullGirder, 6);

  const modified = {
    ...DEFAULT_GIRDER_PARAMS,
    geometry: {
      ...DEFAULT_GIRDER_PARAMS.geometry,
      zone4Midspan: 16450,
    },
    bars: {
      ...DEFAULT_GIRDER_PARAMS.bars,
      g1: { dia: 20, nos: 8 },
    },
  };

  const bbsUpdated = computeBarBendingSchedule(modified);
  const g1Updated = bbsUpdated.find((r) => r.barMark === 'g1');
  assert.ok(g1Updated);
  assert.equal(g1Updated.barsInFullGirder, 8);
  assert.ok(g1Updated.totalWeightKg > g1Default.totalWeightKg);
});

test('parameter validation flags invalid cross-section dimensions and passes valid defaults', () => {
  assert.equal(validateGirderParams(DEFAULT_GIRDER_PARAMS).length, 0);

  const invalid = {
    ...DEFAULT_GIRDER_PARAMS,
    geometry: {
      ...DEFAULT_GIRDER_PARAMS.geometry,
      webThickness: 850,
      endBlockWidth: 800,
    },
  };
  const issues = validateGirderParams(invalid);
  assert.ok(issues.some((i) => i.field === 'webThickness'));
});

test('AutoLISP generator produces balanced, OSNAP-safe c:LGIRDER script bound to concrete and rebar variables', () => {
  const lsp = generateGirderAutoLisp(DEFAULT_GIRDER_PARAMS);
  const balance = checkAutoLispParenBalance(lsp);

  assert.equal(balance.openCount, balance.closeCount, 'AutoLISP parentheses must be strictly balanced');
  assert.equal(balance.minDepth, 0, 'AutoLISP parenthesis nesting depth must never go negative');
  assert.ok(lsp.includes('(defun c:LGIRDER'));
  assert.ok(lsp.includes('\'(0 . "DIMENSION")'), 'AutoLISP must emit real native AutoCAD DIMENSION entities');
  assert.ok(lsp.includes('\'(100 . "AcDbAlignedDimension")'));
  assert.ok(lsp.includes('\'(100 . "AcDbRotatedDimension")'));
  assert.ok(lsp.includes('(regapp "ACAD")'));
  assert.ok(lsp.includes('LG-CONCRETE'));
  assert.ok(lsp.includes('LG-REBAR-MAIN'));
  assert.ok(lsp.includes('LG-REBAR-STIRRUP'));
  assert.ok(lsp.includes('LG-DIM'));
  assert.ok(lsp.includes('LG-DIM-LAP'));
  assert.ok(lsp.includes('LG-BAR-LABEL'));
  assert.ok(lsp.includes('LG-SECTION-MARK'));
  assert.ok(lsp.includes('LG-TEXT-NOTES'));
  assert.ok(lsp.includes('SCHEDULE OF BEAM REINFORCEMENT'));
  assert.ok(lsp.includes('NOTES:-'));

  // Verify updated concrete & bar variables propagate directly into generated AutoLISP
  const customParams = {
    ...DEFAULT_GIRDER_PARAMS,
    geometry: {
      ...DEFAULT_GIRDER_PARAMS.geometry,
      girderDepth: 2950,
      topFlangeWidth: 1275,
    },
    bars: {
      ...DEFAULT_GIRDER_PARAMS.bars,
      g1: { dia: 25, nos: 9 },
    },
  };
  const customLsp = generateGirderAutoLisp(customParams);
  const customBalance = checkAutoLispParenBalance(customLsp);
  assert.equal(customBalance.openCount, customBalance.closeCount);
  assert.ok(customLsp.includes('(setq g_depth     2950.0)'));
  assert.ok(customLsp.includes('(setq tf_w        1275.0)'));
  assert.ok(customLsp.includes('(setq g1_dia 25.0 g1_nos 9)'));
});

test('resolveNonOverlappingXs separates clustered bar callouts without overlap while respecting bounds', () => {
  const solved = resolveNonOverlappingXs(
    [
      { id: 'c1', desiredX: 300, halfWidth: 16 },
      { id: 'c2', desiredX: 305, halfWidth: 16 },
      { id: 'c3', desiredX: 310, halfWidth: 16 },
      { id: 'c4', desiredX: 312, halfWidth: 16 },
    ],
    200,
    500
  );

  assert.ok(solved.c1 >= 216);
  assert.ok(solved.c2 - solved.c1 >= 31.9);
  assert.ok(solved.c3 - solved.c2 >= 31.9);
  assert.ok(solved.c4 - solved.c3 >= 31.9);
  assert.ok(solved.c4 <= 484);
});

test('mapSvgCropToReferencePdf aligns preview selections with exact structural regions on the reference PDF', () => {
  // 1. Selection inside Section B-B on default sheet
  const secBB = mapSvgCropToReferencePdf(
    { x: 1485, y: 140, w: 210, h: 360 },
    DEFAULT_GIRDER_PARAMS
  );
  assert.equal(secBB.regionId, 'sec_bb');
  assert.ok(secBB.pdfRect.x >= 2900 && secBB.pdfRect.x <= 3600);
  assert.ok(secBB.pdfRect.y >= 40 && secBB.pdfRect.y <= 600);
  assert.ok(secBB.candidateBars.includes('e3'));

  // 2. Selection inside Schedule of Beam Reinforcement
  const sched = mapSvgCropToReferencePdf(
    { x: 1810, y: 80, w: 480, h: 420 },
    DEFAULT_GIRDER_PARAMS
  );
  assert.equal(sched.regionId, 'sched_tbl');
  assert.ok(sched.pdfRect.x >= 3800 && sched.pdfRect.x < REFERENCE_PDF_PIXEL_WIDTH);
  assert.ok(sched.pdfRect.y >= 0 && sched.pdfRect.y < REFERENCE_PDF_PIXEL_HEIGHT);

  // 3. Selection inside Mesh m1 even after girderDepth is increased
  const tallerParams = {
    ...DEFAULT_GIRDER_PARAMS,
    geometry: {
      ...DEFAULT_GIRDER_PARAMS.geometry,
      girderDepth: 3200,
    },
  };
  const tallerLayout = computeDynamicSheetLayout(tallerParams);
  const meshCrop = mapSvgCropToReferencePdf(
    { x: tallerLayout.xMeshOrigin - 20, y: tallerLayout.yMeshOrigin - 20, w: 200, h: 200 },
    tallerParams
  );
  assert.equal(meshCrop.regionId, 'mesh_m1');
  assert.ok(meshCrop.pdfRect.y >= 1950 && meshCrop.pdfRect.y <= 2650);

  // 4. Fine align and brief formatting
  const nudged = applyPdfFineAlign(secBB.pdfRect, { dx: 25, dy: -15, scale: 1.25 });
  assert.ok(Math.abs(nudged.w - secBB.pdfRect.w / 1.25) < 0.01);

  const brief = formatCropCorrectionBrief(
    {
      regionLabel: secBB.regionLabel,
      svgRect: secBB.svgRect,
      pdfRect: nudged,
      detectedBars: ['d3', 'e3'],
      message: 'Check top flange shear loop height in Section B-B',
    },
    DEFAULT_GIRDER_PARAMS
  );
  assert.ok(brief.includes('Section B-B'));
  assert.ok(brief.includes('Check top flange shear loop height in Section B-B'));
  assert.ok(brief.includes('d3, e3'));
});
