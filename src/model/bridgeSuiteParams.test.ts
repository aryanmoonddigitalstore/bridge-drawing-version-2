import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BRIDGE_SHEETS_CATALOG,
  BridgeSheetId,
  computeBridgeDerivedMetrics,
  computeSuiteSheetBbs,
  DEFAULT_BRIDGE_SUITE,
  generateBridgeSheetAutoLisp,
  syncCommonToGirderParams,
  syncGirderParamsToCommon,
} from './bridgeSuiteParams';
import { DEFAULT_GIRDER_PARAMS } from './girderParams';

test('contains all 10 synchronized sheets with valid PDF and PNG reference paths', () => {
  assert.equal(BRIDGE_SHEETS_CATALOG.length, 10);
  const ids = BRIDGE_SHEETS_CATALOG.map((s) => s.id);
  assert.deepEqual(ids, [
    'ss-dim-1',
    'ss-dim-2',
    'lg-dim',
    'lg-reinf',
    'ecg-reinf',
    'icg-reinf',
    'deck-reinf',
    'cable-sh1',
    'end-block-sh2',
    'bearing-force',
  ]);
  for (const sheet of BRIDGE_SHEETS_CATALOG) {
    assert.match(sheet.refPdfPath, /^\/assets\/aistudio\/.*\.pdf$/);
    assert.match(sheet.refImagePath, /^\/assets\/aistudio\/.*\.png$/);
  }
});

test('derives exact zoom-verified bridge geometry from shared common variables', () => {
  const derived = computeBridgeDerivedMetrics(DEFAULT_BRIDGE_SUITE.common);
  assert.equal(derived.midspanConstantLength, 35900);
  assert.equal(derived.halfEffectiveSpan, 21750);
  assert.equal(derived.endBlockPastBearing, 1800);
  assert.equal(derived.clearCantilever, 1200);
  assert.equal(derived.clearGirderGap, 2100);
  assert.equal(derived.slabEndToBearing, 730);
  assert.equal(derived.totalStructureDepth, 3030);
  assert.equal(derived.topFlangeOverhang, 350);
  assert.equal(derived.botFlangeOverhang, 300);
  assert.equal(derived.endBlockStep, 50);
});

test('synchronizes shared common variable names bidirectionally with GirderDrawingParams', () => {
  const editedCommon = {
    ...DEFAULT_BRIDGE_SUITE.common,
    girderDepth: 3100,
    topFlangeWidth: 1150,
    webThickness: 325,
    bottomFlangeWidth: 950,
    clearCoverPrecast: 45,
    concreteGradePrecast: 'M55',
  };
  const syncedGirder = syncCommonToGirderParams(editedCommon, DEFAULT_GIRDER_PARAMS);
  assert.equal(syncedGirder.geometry.girderDepth, 3100);
  assert.equal(syncedGirder.geometry.topFlangeWidth, 1150);
  assert.equal(syncedGirder.geometry.webThickness, 325);
  assert.equal(syncedGirder.geometry.bottomFlangeWidth, 950);
  assert.equal(syncedGirder.geometry.clearCover, 45);
  assert.equal(syncedGirder.notes.concreteGradeGirder, 'M55');

  const roundTrip = syncGirderParamsToCommon(syncedGirder, DEFAULT_BRIDGE_SUITE.common);
  assert.equal(roundTrip.girderDepth, 3100);
  assert.equal(roundTrip.topFlangeWidth, 1150);
  assert.equal(roundTrip.webThickness, 325);
  assert.equal(roundTrip.bottomFlangeWidth, 950);
  assert.equal(roundTrip.clearCoverPrecast, 45);
});

test('computes non-zero parametric Bar Bending Schedules for all reinforcement sheets', () => {
  const reinfSheets: BridgeSheetId[] = ['ecg-reinf', 'icg-reinf', 'deck-reinf', 'end-block-sh2'];
  for (const sheetId of reinfSheets) {
    const rows = computeSuiteSheetBbs(DEFAULT_BRIDGE_SUITE, sheetId);
    assert.ok(rows.length > 5, `expected >5 BBS rows for ${sheetId}`);
    const totalKg = rows.reduce((s, r) => s + r.totalWeightKg, 0);
    assert.ok(totalKg > 200, `expected >200 kg steel for ${sheetId}`);
    for (const r of rows) {
      assert.ok(r.totalBars > 0);
      assert.ok(r.totalWeightKg > 0);
    }
  }
});

test('generates parenthesis-balanced AutoLISP scripts for all 9 newly added sheets', () => {
  const suiteSheets: BridgeSheetId[] = [
    'ss-dim-1',
    'ss-dim-2',
    'lg-dim',
    'ecg-reinf',
    'icg-reinf',
    'deck-reinf',
    'cable-sh1',
    'end-block-sh2',
    'bearing-force',
  ];
  for (const sheetId of suiteSheets) {
    const lisp = generateBridgeSheetAutoLisp(
      DEFAULT_BRIDGE_SUITE,
      sheetId,
      DEFAULT_GIRDER_PARAMS.titleBlock
    );
    assert.ok(lisp.includes('(defun c:'));
    assert.ok(lisp.includes('expJointSpan'));
    let depth = 0;
    let inStr = false;
    for (const line of lisp.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith(';')) continue;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i - 1] !== '\\') inStr = !inStr;
        if (inStr) continue;
        if (ch === ';') break;
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        assert.ok(depth >= 0, `unbalanced closing paren in ${sheetId}`);
      }
    }
    assert.equal(depth, 0, `unbalanced parens in ${sheetId}`);
  }
});
