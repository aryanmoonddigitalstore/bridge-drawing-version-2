import { computeDynamicSheetLayout, computeMeshM1Geometry } from './girderGeometry';
import { BarMarkId, GirderDrawingParams } from './girderParams';

export const REFERENCE_PDF_IMAGE_PATH = '/assets/aistudio/RF_DETAILS_OF_L-GIRDER_ref_sheet.png';
export const REFERENCE_PDF_PIXEL_WIDTH = 5298;
export const REFERENCE_PDF_PIXEL_HEIGHT = 3742;

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type SheetRegionId =
  | 'elevation'
  | 'web_plan'
  | 'bot_plan'
  | 'mesh_m1'
  | 'sec_aa'
  | 'sec_bb'
  | 'sec_cc'
  | 'sec_dd'
  | 'sched_tbl'
  | 'notes'
  | 'title_block'
  | 'full_sheet';

export interface RegionLandmarkPair {
  id: SheetRegionId;
  label: string;
  svgBox: CropRect;
  pdfBox: CropRect;
  defaultBars: BarMarkId[];
}

export interface MappedCropComparison {
  regionId: SheetRegionId;
  regionLabel: string;
  svgRect: CropRect;
  pdfRect: CropRect;
  candidateBars: BarMarkId[];
}

export interface PdfFineAlign {
  dx: number;
  dy: number;
  scale: number;
}

export interface WorkspaceCropFiles {
  previewPath: string;
  pdfPath: string;
  comparisonPath: string;
  publicComparisonUrl: string;
}

export interface SavedCropCorrectionNote {
  id: string;
  createdAt: string;
  regionId: SheetRegionId;
  regionLabel: string;
  svgRect: CropRect;
  pdfRect: CropRect;
  pdfAlign: PdfFineAlign;
  detectedBars: BarMarkId[];
  message: string;
  files?: WorkspaceCropFiles;
}

function rectFromBounds(x0: number, y0: number, x1: number, y1: number): CropRect {
  return {
    x: x0,
    y: y0,
    w: Math.max(1, x1 - x0),
    h: Math.max(1, y1 - y0),
  };
}

/**
 * Builds calibrated region-to-region bounding box pairs between the live dynamic SVG sheet
 * and the 5298x3742 high-resolution raster of RF_DETAILS_OF_L-GIRDER.pdf.
 */
export function buildRegionLandmarks(params: GirderDrawingParams): RegionLandmarkPair[] {
  const g = params.geometry;
  const layout = computeDynamicSheetLayout(params);
  const mesh = computeMeshM1Geometry(params);

  const deckPx = g.deckSlabThickness * layout.elevScaleY;
  const depthPx = g.girderDepth * layout.elevScaleY;
  const halfPlanMaxPx = (Math.max(g.endBlockWidth, g.topFlangeWidth) / 2) * layout.planScaleY;
  const halfBotFlangePx = (g.bottomFlangeWidth / 2) * layout.planScaleY;
  const meshBoxW = mesh.effectiveWidth * layout.meshScale;
  const meshBoxH = mesh.effectiveLength * layout.meshScale;

  const secHalfW =
    Math.max(g.topFlangeWidth, g.bottomFlangeWidth, g.endBlockWidth) *
    0.5 *
    layout.sectionScale;
  const secDepthPx = g.girderDepth * layout.sectionScale;

  return [
    {
      id: 'elevation',
      label: 'Elevation — Longitudinal Girder',
      svgBox: rectFromBounds(
        96,
        layout.yGirderTop - deckPx - 96,
        layout.xElevEnd + 32,
        layout.yGirderTop + depthPx + 148
      ),
      pdfBox: rectFromBounds(230, 122, 2316, 960),
      defaultBars: [
        'a1',
        'a2',
        'a3',
        'b1',
        'c1',
        'd1',
        'd2',
        'd3',
        'e1',
        'e2',
        'e3',
        'g1',
        'h1',
        'i1',
        'j1',
        'j2',
        'j3',
        'k1',
        'k1a',
        'm1',
      ],
    },
    {
      id: 'web_plan',
      label: 'Half Plan — Web Reinforcement',
      svgBox: rectFromBounds(
        layout.xElevOrigin - 24,
        layout.yWebPlanMid - halfPlanMaxPx - 42,
        layout.xElevEnd + 32,
        layout.yWebPlanMid + halfPlanMaxPx + 92
      ),
      pdfBox: rectFromBounds(462, 960, 2316, 1430),
      defaultBars: ['h1', 'i1'],
    },
    {
      id: 'bot_plan',
      label: 'Half Plan — Bottom Flange Reinforcement',
      svgBox: rectFromBounds(
        layout.xElevOrigin - 24,
        layout.yBotPlanMid - halfBotFlangePx - 38,
        layout.xElevEnd + 32,
        layout.yBotPlanMid + halfBotFlangePx + 132
      ),
      pdfBox: rectFromBounds(462, 1430, 2316, 1892),
      defaultBars: ['g1', 'j1', 'j2', 'j3', 'k1', 'k1a'],
    },
    {
      id: 'mesh_m1',
      label: "Detail of 8Φ Mesh Type 'm1'",
      svgBox: rectFromBounds(
        layout.xMeshOrigin - 56,
        layout.yMeshOrigin - 54,
        layout.xMeshOrigin + meshBoxW + 16,
        layout.yMeshOrigin + meshBoxH + 104
      ),
      pdfBox: rectFromBounds(504, 2096, 1060, 2870),
      defaultBars: ['m1'],
    },
    {
      id: 'sec_aa',
      label: 'Section A-A (End Block)',
      svgBox: rectFromBounds(
        layout.xSecCol1 - secHalfW - 64,
        layout.ySecRow1Top - 84,
        layout.xSecCol1 + secHalfW + 84,
        layout.ySecRow1Top + secDepthPx + 88
      ),
      pdfBox: rectFromBounds(2614, 112, 3068, 1126),
      defaultBars: ['a3', 'b1', 'c1', 'd3', 'e3', 'g1', 'h1', 'i1', 'k1a'],
    },
    {
      id: 'sec_bb',
      label: 'Section B-B (Web Flare)',
      svgBox: rectFromBounds(
        layout.xSecCol2 - secHalfW - 64,
        layout.ySecRow1Top - 84,
        layout.xSecCol2 + secHalfW + 84,
        layout.ySecRow1Top + secDepthPx + 88
      ),
      pdfBox: rectFromBounds(3260, 112, 3710, 1126),
      defaultBars: ['a3', 'b1', 'c1', 'd3', 'e3', 'g1', 'h1', 'i1', 'j3', 'k1a'],
    },
    {
      id: 'sec_cc',
      label: 'Section C-C (Transition Zone)',
      svgBox: rectFromBounds(
        layout.xSecCol1 - secHalfW - 64,
        layout.ySecRow2Top - 84,
        layout.xSecCol1 + secHalfW + 84,
        layout.ySecRow2Top + secDepthPx + 88
      ),
      pdfBox: rectFromBounds(2760, 1254, 3138, 2268),
      defaultBars: ['a2', 'b1', 'c1', 'd2', 'e2', 'g1', 'i1', 'j2', 'k1'],
    },
    {
      id: 'sec_dd',
      label: 'Section D-D (Midspan Web)',
      svgBox: rectFromBounds(
        layout.xSecCol2 - secHalfW - 64,
        layout.ySecRow2Top - 84,
        layout.xSecCol2 + secHalfW + 84,
        layout.ySecRow2Top + secDepthPx + 88
      ),
      pdfBox: rectFromBounds(3226, 1254, 3604, 2270),
      defaultBars: ['a1', 'b1', 'c1', 'd1', 'e1', 'g1', 'i1', 'j1', 'k1'],
    },
    {
      id: 'sched_tbl',
      label: 'Schedule of Beam Reinforcement',
      svgBox: rectFromBounds(layout.xScheduleOrigin, 38, layout.xScheduleOrigin + 530, 988),
      pdfBox: rectFromBounds(4344, 148, 5018, 1584),
      defaultBars: [
        'a1',
        'a2',
        'a3',
        'b1',
        'c1',
        'd1',
        'd2',
        'd3',
        'e1',
        'e2',
        'e3',
        'g1',
        'h1',
        'i1',
        'j1',
        'j2',
        'j3',
        'k1',
        'k1a',
      ],
    },
    {
      id: 'notes',
      label: 'General Notes (1–10)',
      svgBox: rectFromBounds(layout.xScheduleOrigin, 1005, layout.xScheduleOrigin + 530, 1495),
      pdfBox: rectFromBounds(4262, 1714, 5018, 2440),
      defaultBars: [],
    },
    {
      id: 'title_block',
      label: 'Title Block & Revision Strip',
      svgBox: rectFromBounds(
        24,
        layout.yTitleBlockTop,
        layout.sheetWidth - 24,
        layout.sheetHeight - 24
      ),
      pdfBox: rectFromBounds(0, 3292, REFERENCE_PDF_PIXEL_WIDTH, 3720),
      defaultBars: [],
    },
  ];
}

function intersectionArea(a: CropRect, b: CropRect): number {
  const ix0 = Math.max(a.x, b.x);
  const iy0 = Math.max(a.y, b.y);
  const ix1 = Math.min(a.x + a.w, b.x + b.w);
  const iy1 = Math.min(a.y + a.h, b.y + b.h);
  if (ix1 <= ix0 || iy1 <= iy0) return 0;
  return (ix1 - ix0) * (iy1 - iy0);
}

function matchAspectRatio(rect: CropRect, targetAspect: number, maxW: number, maxH: number): CropRect {
  const safeAspect = Math.max(0.15, Math.min(8, targetAspect));
  const currentAspect = rect.w / Math.max(1, rect.h);
  let w = rect.w;
  let h = rect.h;
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;

  // Expand (never clip!) the smaller dimension so the full corresponding PDF content remains visible
  if (currentAspect < safeAspect) {
    w = h * safeAspect;
  } else {
    h = w / safeAspect;
  }

  w = Math.min(maxW, Math.max(40, w));
  h = Math.min(maxH, Math.max(40, h));

  const x = Math.max(0, Math.min(maxW - w, cx - w * 0.5));
  const y = Math.max(0, Math.min(maxH - h, cy - h * 0.5));
  return { x, y, w, h };
}

/**
 * Maps any user-selected SVG preview rectangle into the corresponding rectangle on the
 * original 5298x3742 reference engineering PDF using calibrated structural view landmarks.
 */
export function mapSvgCropToReferencePdf(
  rawSvgRect: CropRect,
  params: GirderDrawingParams
): MappedCropComparison {
  const layout = computeDynamicSheetLayout(params);
  const clampedSvg: CropRect = {
    x: Math.max(0, Math.min(layout.sheetWidth - 16, rawSvgRect.x)),
    y: Math.max(0, Math.min(layout.sheetHeight - 16, rawSvgRect.y)),
    w: Math.max(16, Math.min(layout.sheetWidth, rawSvgRect.w)),
    h: Math.max(16, Math.min(layout.sheetHeight, rawSvgRect.h)),
  };

  const landmarks = buildRegionLandmarks(params);
  const cropArea = Math.max(1, clampedSvg.w * clampedSvg.h);
  const targetAspect = clampedSvg.w / Math.max(1, clampedSvg.h);

  // Score each landmark by overlap fraction and center proximity
  let bestLandmark: RegionLandmarkPair | null = null;
  let bestOverlap = 0;
  const overlappedLandmarks: RegionLandmarkPair[] = [];

  for (const lm of landmarks) {
    const ov = intersectionArea(clampedSvg, lm.svgBox);
    if (ov > 0) {
      overlappedLandmarks.push(lm);
      if (ov > bestOverlap) {
        bestOverlap = ov;
        bestLandmark = lm;
      }
    }
  }

  // Case 1: Primarily inside a single structural view (or nearest view if drawn in whitespace)
  if (
    bestLandmark &&
    (overlappedLandmarks.length === 1 || bestOverlap / cropArea >= 0.48)
  ) {
    const s = bestLandmark.svgBox;
    const p = bestLandmark.pdfBox;
    const u0 = (clampedSvg.x - s.x) / s.w;
    const v0 = (clampedSvg.y - s.y) / s.h;
    const uw = clampedSvg.w / s.w;
    const vh = clampedSvg.h / s.h;

    const rawPdf: CropRect = {
      x: p.x + u0 * p.w,
      y: p.y + v0 * p.h,
      w: uw * p.w,
      h: vh * p.h,
    };

    return {
      regionId: bestLandmark.id,
      regionLabel: bestLandmark.label,
      svgRect: clampedSvg,
      pdfRect: matchAspectRatio(
        rawPdf,
        targetAspect,
        REFERENCE_PDF_PIXEL_WIDTH,
        REFERENCE_PDF_PIXEL_HEIGHT
      ),
      candidateBars: bestLandmark.defaultBars,
    };
  }

  // Case 2: Multi-view selection — map proportionally across the union of overlapped views
  if (overlappedLandmarks.length >= 2) {
    const svgX0 = Math.min(...overlappedLandmarks.map((l) => l.svgBox.x));
    const svgY0 = Math.min(...overlappedLandmarks.map((l) => l.svgBox.y));
    const svgX1 = Math.max(...overlappedLandmarks.map((l) => l.svgBox.x + l.svgBox.w));
    const svgY1 = Math.max(...overlappedLandmarks.map((l) => l.svgBox.y + l.svgBox.h));

    const pdfX0 = Math.min(...overlappedLandmarks.map((l) => l.pdfBox.x));
    const pdfY0 = Math.min(...overlappedLandmarks.map((l) => l.pdfBox.y));
    const pdfX1 = Math.max(...overlappedLandmarks.map((l) => l.pdfBox.x + l.pdfBox.w));
    const pdfY1 = Math.max(...overlappedLandmarks.map((l) => l.pdfBox.y + l.pdfBox.h));

    const unionSvg = rectFromBounds(svgX0, svgY0, svgX1, svgY1);
    const unionPdf = rectFromBounds(pdfX0, pdfY0, pdfX1, pdfY1);

    const u0 = (clampedSvg.x - unionSvg.x) / unionSvg.w;
    const v0 = (clampedSvg.y - unionSvg.y) / unionSvg.h;
    const uw = clampedSvg.w / unionSvg.w;
    const vh = clampedSvg.h / unionSvg.h;

    const mergedBars = Array.from(
      new Set(overlappedLandmarks.flatMap((l) => l.defaultBars))
    );
    const label =
      overlappedLandmarks.length <= 2
        ? overlappedLandmarks.map((l) => l.label).join(' + ')
        : 'Multi-View Sheet Selection';

    return {
      regionId: overlappedLandmarks[0].id,
      regionLabel: label,
      svgRect: clampedSvg,
      pdfRect: matchAspectRatio(
        {
          x: unionPdf.x + u0 * unionPdf.w,
          y: unionPdf.y + v0 * unionPdf.h,
          w: uw * unionPdf.w,
          h: vh * unionPdf.h,
        },
        targetAspect,
        REFERENCE_PDF_PIXEL_WIDTH,
        REFERENCE_PDF_PIXEL_HEIGHT
      ),
      candidateBars: mergedBars,
    };
  }

  // Case 3: Selection in margin / full sheet fallback -> global proportional mapping
  const rawGlobal: CropRect = {
    x: (clampedSvg.x / layout.sheetWidth) * REFERENCE_PDF_PIXEL_WIDTH,
    y: (clampedSvg.y / layout.sheetHeight) * REFERENCE_PDF_PIXEL_HEIGHT,
    w: (clampedSvg.w / layout.sheetWidth) * REFERENCE_PDF_PIXEL_WIDTH,
    h: (clampedSvg.h / layout.sheetHeight) * REFERENCE_PDF_PIXEL_HEIGHT,
  };

  return {
    regionId: 'full_sheet',
    regionLabel: 'Sheet Area Selection',
    svgRect: clampedSvg,
    pdfRect: matchAspectRatio(
      rawGlobal,
      targetAspect,
      REFERENCE_PDF_PIXEL_WIDTH,
      REFERENCE_PDF_PIXEL_HEIGHT
    ),
    candidateBars: [],
  };
}

/**
 * Applies user fine-alignment pan/scale adjustments to a mapped PDF crop box.
 */
export function applyPdfFineAlign(basePdfRect: CropRect, align: PdfFineAlign): CropRect {
  const scale = Math.max(0.35, Math.min(3.5, align.scale || 1));
  const w = basePdfRect.w / scale;
  const h = basePdfRect.h / scale;
  const cx = basePdfRect.x + basePdfRect.w * 0.5 + align.dx;
  const cy = basePdfRect.y + basePdfRect.h * 0.5 + align.dy;
  return {
    x: cx - w * 0.5,
    y: cy - h * 0.5,
    w,
    h,
  };
}

/**
 * Formats a concise, structured correction message with exact preview & PDF coordinates
 * so the user can share or reference the exact area comparison.
 */
export function formatCropCorrectionBrief(
  note: {
    regionLabel: string;
    svgRect: CropRect;
    pdfRect: CropRect;
    detectedBars: BarMarkId[];
    message: string;
    files?: WorkspaceCropFiles;
  },
  params: GirderDrawingParams
): string {
  const pdfX0Pct = ((note.pdfRect.x / REFERENCE_PDF_PIXEL_WIDTH) * 100).toFixed(1);
  const pdfY0Pct = ((note.pdfRect.y / REFERENCE_PDF_PIXEL_HEIGHT) * 100).toFixed(1);
  const pdfWPct = ((note.pdfRect.w / REFERENCE_PDF_PIXEL_WIDTH) * 100).toFixed(1);
  const pdfHPct = ((note.pdfRect.h / REFERENCE_PDF_PIXEL_HEIGHT) * 100).toFixed(1);
  const barsText =
    note.detectedBars.length > 0 ? note.detectedBars.join(', ') : 'None inside marquee';

  const lines = [
    `[CAD Area Comparison — ${note.regionLabel}]`,
    `Message: ${note.message.trim() || '(No message entered)'}`,
  ];
  if (note.files?.comparisonPath) {
    lines.push(`Saved Workspace Image: ${note.files.comparisonPath}`);
  }
  lines.push(
    `Bars in Crop: ${barsText}`,
    `Preview SVG Box: x=${Math.round(note.svgRect.x)}, y=${Math.round(note.svgRect.y)}, w=${Math.round(note.svgRect.w)}, h=${Math.round(note.svgRect.h)}`,
    `Reference PDF Box: px=[${Math.round(note.pdfRect.x)}, ${Math.round(note.pdfRect.y)}, ${Math.round(note.pdfRect.w)}x${Math.round(note.pdfRect.h)}] (${pdfX0Pct}%, ${pdfY0Pct}%, ${pdfWPct}%x${pdfHPct}%)`,
    `Active Concrete Profile: Depth=${params.geometry.girderDepth}mm, TopFlange=${params.geometry.topFlangeWidth}mm, Web=${params.geometry.webThickness}mm, BotFlange=${params.geometry.bottomFlangeWidth}mm`
  );
  return lines.join('\n');
}
