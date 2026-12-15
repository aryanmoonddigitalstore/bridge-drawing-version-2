import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BUILTIN_DECLARATIVE_TEMPLATES,
  COMPOSITE_STEEL_PLATE_TEMPLATE,
  computeDeclarativeBridgeBbs,
  generateDeclarativeBridgeAutoLisp,
  getDefaultVariableValues,
  RCC_TBEAM_BRIDGE_TEMPLATE,
} from './bridgeTemplates';
import {
  evaluateTemplateCompliance,
  pickMainBarsForArea,
  pickSlabSpacingForArea,
  pickStirrupSpacingForArea,
} from './rebarAutoSizer';
import {
  mapHandoverToBridgeSuite,
  mapHandoverToCompositeSuite,
  mapHandoverToDeclarativeVars,
  parseAndValidateHandover,
} from './designLineHandover';
import {
  COMPOSITE_SHEETS_CATALOG,
  computeCompositeDerivedMetrics,
  computeCompositeSheetBbs,
  DEFAULT_COMPOSITE_SUITE,
  generateCompositeSheetAutoLisp,
} from './compositeBridgeSuite';

test('Rebar Auto-Sizer satisfies Ast_prov >= Ast_req and flags DEFICIT honestly', () => {
  const main = pickMainBarsForArea(6874, 420);
  assert.ok(main.astProvMm2 >= 6874, `Expected ${main.astProvMm2} >= 6874`);
  assert.ok(main.nos >= 2);

  const slab = pickSlabSpacingForArea(1020);
  assert.ok(slab.astProvPerM >= 1020, `Expected ${slab.astProvPerM} >= 1020`);
  assert.ok(slab.spacingMm >= 75 && slab.spacingMm <= 200);

  const stirrup = pickStirrupSpacingForArea(1800, 4);
  assert.ok(stirrup.asvSProvPerM >= 1800, `Expected ${stirrup.asvSProvPerM} >= 1800`);

  const demands = {
    z1: {
      id: 'z1',
      zone: 'Z1',
      label: 'Deck Trans',
      component: 'Deck',
      mode: 'spacing' as const,
      astReq: 1000,
      unit: 'mm²/m' as const,
      diaKey: 'm1Dia',
      spacingKey: 'm1Spacing',
    },
  };

  const passRes = evaluateTemplateCompliance({ m1Dia: 12, m1Spacing: 110 }, demands);
  assert.equal(passRes[0].status, 'PASS');
  assert.ok(passRes[0].astProv > 1000);

  const deficitRes = evaluateTemplateCompliance({ m1Dia: 10, m1Spacing: 200 }, demands);
  assert.equal(deficitRes[0].status, 'DEFICIT');
  assert.ok(deficitRes[0].astProv < 1000);
});

test('Composite Steel Plate Template compiles to valid AutoLISP & BBS', () => {
  assert.ok(
    BUILTIN_DECLARATIVE_TEMPLATES.some((t) => t.id === 'steel-plate-composite'),
    'Composite Steel Plate template must be registered in BUILTIN_DECLARATIVE_TEMPLATES'
  );
  assert.equal(COMPOSITE_STEEL_PLATE_TEMPLATE.refPdfPath, '/assets/composite/01_DECK_SLAB_COMPOSITE.pdf');

  const vals = getDefaultVariableValues(COMPOSITE_STEEL_PLATE_TEMPLATE);
  const bbs = computeDeclarativeBridgeBbs(COMPOSITE_STEEL_PLATE_TEMPLATE, vals);
  assert.ok(bbs.length >= 6);
  const totalKg = bbs.reduce((acc, r) => acc + r.totalWeightKg, 0);
  assert.ok(totalKg > 1000, `Expected realistic deck slab steel weight, got ${totalKg} kg`);

  const lsp = generateDeclarativeBridgeAutoLisp(COMPOSITE_STEEL_PLATE_TEMPLATE, vals);
  assert.ok(lsp.includes('(defun c:COMPDECK'));
  const opens = (lsp.match(/\(/g) || []).length;
  const closes = (lsp.match(/\)/g) || []).length;
  assert.equal(opens, closes, 'AutoLISP parentheses must balance');
});

test('Design Line Handover maps mixed 2-type bridge (20m TBEAM + 35m SPLATE) accurately', () => {
  const mixedPayload = {
    schema_version: 'design-line-smart-bridge-v7.0-external-drawing-handover',
    steel_requirement_report: {
      engine_mode: 'standalone_irc_fea',
      project_name: 'NH-9 Mixed Span Test Bridge',
      all_pass: true,
      worst_dc: 0.84,
      bridge_summary: {
        bridge_type: 'MIXED 2-TYPE (TBEAM + SPLATE)',
        is_mixed_bridge: true,
        num_spans: 2,
        span_lengths_m: [20.0, 35.0],
        span_types: ['TBEAM', 'SPLATE'],
        overall_width_m: 12.0,
        carriageway_m: 11.0,
        concrete_grades: 'Super M45 / Deck M35 / Sub M35',
        rebar_grade: 'Fe500D',
        seismic_zone: 'IV',
      },
      bearing_reactions: [
        {
          support: 'A1',
          Fz_DL_kN: 600,
          Fz_SIDL_kN: 150,
          Fz_LL_kN: 450,
          Fz_ULS_max_kN: 1850,
          Fz_ULS_min_kN: 420,
          Fx_long_kN: 120,
          Fy_trans_kN: 80,
        },
      ],
      section_steel_requirements: [
        { span_index: 0, component: 'T-Beam Girder', station: 'Mid-Span (0.50L)', material_type: 'RCC', Ast_req: 5800, Asv_s_req_mm2_m: 1450 },
        { span_index: 1, component: 'RCC Deck Slab', station: 'Mid-Span (0.50L)', material_type: 'RCC', Ast_req: 1120 },
      ],
    },
    geometry_3d: {
      deck: {
        overall_width_m: 12.0,
        carriageway_width_m: 11.0,
        slab_thk_m: 0.25,
        crash_barrier_w_m: 0.5,
        crash_barrier_h_m: 1.075,
        D_super_m: 2.15,
      },
      spans: [
        { type: 'tbeam', L_c2c_m: 20.0, L_eff_brg_m: 19.2, D_total_m: 1.75, ds_m: 0.22, nG: 4, sp: 2.8, bw_m: 0.4 },
        { type: 'splate', L_c2c_m: 35.0, L_eff_brg_m: 34.0, D_total_m: 2.15, ds_m: 0.25, nG: 4, sp: 3.0 },
      ],
      steel_spec: { bft_m: 0.5, tft_m: 0.025, bfb_m: 0.72, tfb_m: 0.032, tw_m: 0.016, hw_m: 1.85 },
    },
  };

  const summary = parseAndValidateHandover(mixedPayload);
  assert.equal(summary.isMixedBridge, true);
  assert.equal(summary.spanGroups.length, 2);
  assert.equal(summary.spanGroups[0].recommendedTemplateId, 'rcc-tbeam-deck');
  assert.equal(summary.spanGroups[1].recommendedTemplateId, 'composite-steel-bridge');

  // Span 1 -> RCC T-Beam
  const tbeamMapped = mapHandoverToDeclarativeVars(summary.payload, RCC_TBEAM_BRIDGE_TEMPLATE, 0);
  assert.equal(tbeamMapped.values.spanLength, 20000);
  assert.equal(tbeamMapped.values.deckWidth, 12000);

  // Span 2 -> Composite Steel Plate
  const compMapped = mapHandoverToDeclarativeVars(summary.payload, COMPOSITE_STEEL_PLATE_TEMPLATE, 1);
  assert.equal(compMapped.values.spanLength, 35000);
  assert.equal(compMapped.values.steelWebDepth, 1850);
  assert.equal(compMapped.values.steelTopFlangeW, 500);
  assert.equal(compMapped.values.steelBotFlangeW, 720);
  const compCheck = evaluateTemplateCompliance(compMapped.values, compMapped.demands);
  assert.ok(compCheck.length >= 2);
  assert.ok(compCheck.every((c) => c.status === 'PASS'));

  // PSC Suite mapper also maps bearing reactions cleanly
  const suiteMapped = mapHandoverToBridgeSuite(summary.payload, 0);
  assert.equal(suiteMapped.commonPatch.expJointSpan, 20000);
  assert.equal(suiteMapped.commonPatch.deckWidth, 12000);
  assert.equal(suiteMapped.commonPatch.seismicZone, 'ZONE-IV');
});

test('Complete 15-Sheet Composite Steel Girder Bridge Suite: assets, BBS, AutoLISP & handover', () => {
  assert.equal(COMPOSITE_SHEETS_CATALOG.length, 15, 'Must contain all 15 reference bridge sheets');

  const derived = computeCompositeDerivedMetrics(DEFAULT_COMPOSITE_SUITE);
  assert.equal(derived.totalBridgeLengthMm, 75000);
  assert.equal(derived.pilePitchMm, 3600);
  assert.ok(derived.pileCapLengthTransMm > 0 && derived.pileCapWidthLongMm > 0);

  for (const sh of COMPOSITE_SHEETS_CATALOG) {
    // 1. Reference PDF & PNG exist on disk under public/
    const pdfOnDisk = path.resolve(process.cwd(), 'public', sh.refPdfPath.replace(/^\//, ''));
    const pngOnDisk = path.resolve(process.cwd(), 'public', sh.refImagePath.replace(/^\//, ''));
    assert.ok(fs.existsSync(pdfOnDisk), `Missing reference PDF for ${sh.id}: ${pdfOnDisk}`);
    assert.ok(fs.existsSync(pngOnDisk), `Missing reference PNG for ${sh.id}: ${pngOnDisk}`);

    // 2. Non-empty IS:2502 BBS with realistic steel weight
    const bbs = computeCompositeSheetBbs(sh.id, DEFAULT_COMPOSITE_SUITE);
    assert.ok(bbs.length >= 2, `Expected >=2 BBS rows for ${sh.id}`);
    const weight = bbs.reduce((acc, r) => acc + r.totalWeightKg, 0);
    assert.ok(weight > 100, `Expected positive steel weight for ${sh.id}, got ${weight}`);

    // 3. Valid parenthesis-balanced AutoLISP
    const lsp = generateCompositeSheetAutoLisp(sh.id, DEFAULT_COMPOSITE_SUITE);
    assert.ok(lsp.includes(`(defun c:${sh.lispCommand}`), `Missing command c:${sh.lispCommand}`);
    const opens = (lsp.match(/\(/g) || []).length;
    const closes = (lsp.match(/\)/g) || []).length;
    assert.equal(opens, closes, `Unbalanced AutoLISP parens in ${sh.id}`);
  }

  // 4. Handover mapping into 15-sheet composite suite
  const splatePayload = {
    schema_version: 'design-line-smart-bridge-v7.0-external-drawing-handover',
    steel_requirement_report: {
      project_name: 'NH-9 Composite Steel Bridge',
      all_pass: true,
      bridge_summary: {
        bridge_type: 'SPLATE',
        num_spans: 3,
        span_lengths_m: [30.0, 30.0, 30.0],
        span_types: ['SPLATE', 'SPLATE', 'SPLATE'],
        overall_width_m: 12.5,
        carriageway_m: 11.5,
        concrete_grades: 'Super M45 / Deck M40 / Sub M35',
        rebar_grade: 'Fe500D',
        structural_steel_grade: 'E350BR',
        seismic_zone: 'IV',
      },
      vertical_levels_matrix: [
        { support: 'P1', frl_m: 112.4, hfl_rl_m: 106.2, gl_m: 102.0, scour_rl_m: 97.5, founding_toe_rl_m: 81.0 },
      ],
      section_steel_requirements: [
        { span_index: 0, component: 'RCC Deck Slab', station: 'Mid-Span', Ast_req: 1150 },
        { span_index: 0, component: 'Wall Type Pier', station: 'Base', Ast_req: 2600 },
        { span_index: 0, component: 'Wall Type Abutment', station: 'Base', Ast_req: 2100 },
      ],
    },
    geometry_3d: {
      deck: { overall_width_m: 12.5, carriageway_width_m: 11.5, slab_thk_m: 0.25 },
      spans: [{ type: 'splate', L_c2c_m: 30.0, L_eff_brg_m: 29.2, ds_m: 0.25, nG: 4, sp: 3.1 }],
      steel_spec: { hw_m: 1.9, tw_m: 0.018, bft_m: 0.5, tft_m: 0.025, bfb_m: 0.72, tfb_m: 0.036 },
    },
  };

  const parsed = parseAndValidateHandover(splatePayload);
  assert.equal(parsed.spanGroups[0].recommendedTemplateId, 'composite-steel-bridge');
  const mapped = mapHandoverToCompositeSuite(parsed.payload, 0);
  assert.equal(mapped.compositeVars.spanLength, 30000);
  assert.equal(mapped.compositeVars.steelWebDepth, 1900);
  assert.equal(mapped.compositeVars.frlM, 112.4);

  const numericVars = Object.fromEntries(
    Object.entries(mapped.compositeVars).filter(([, v]) => typeof v === 'number')
  ) as Record<string, number>;
  const compliance = evaluateTemplateCompliance(numericVars, mapped.demands);
  assert.equal(compliance.length, 4);
  assert.ok(compliance.every((c) => c.status === 'PASS'), 'All auto-sized zones must PASS');
});
