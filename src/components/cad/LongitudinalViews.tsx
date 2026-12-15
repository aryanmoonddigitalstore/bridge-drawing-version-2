import React from 'react';
import {
  computeDynamicSheetLayout,
  computeLongitudinalMetrics,
  computeMeshM1Geometry,
  resolveNonOverlappingXs,
} from '../../model/girderGeometry';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import {
  BarMarkCircle,
  CadPalette,
  DimHorizontal,
  DimVertical,
  SymmetryLine,
  UnderlinedViewTitle,
  ZoneExtentArrowH,
  ZoneExtentArrowV,
} from './CadPrimitives';

interface LongitudinalViewsProps {
  params: GirderDrawingParams;
  palette: CadPalette;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  showDimensions: boolean;
}

export const LongitudinalViews: React.FC<LongitudinalViewsProps> = ({
  params,
  palette,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
  showDimensions,
}) => {
  const g = params.geometry;
  const b = params.bars;
  const m = computeLongitudinalMetrics(params);
  const meshGeom = computeMeshM1Geometry(params);
  const layout = computeDynamicSheetLayout(params);

  // True fixed 1:75 engineering scale (0.04 px/mm) — zone lengths & concrete sizes physically grow and shrink!
  const xOrigin = layout.xElevOrigin;
  const sx = layout.elevScaleX;
  const mapX = (mm: number) => xOrigin + mm * sx;

  const x0 = mapX(0);
  const x1 = mapX(m.x1EndBlock);
  const x2 = mapX(m.x2FlareEnd);
  const x3 = mapX(m.x3TransEnd);
  const xEnd = mapX(m.halfGirderLength);
  const xLapStart = mapX(m.lapStart);
  const xLapEnd = mapX(m.lapEnd);
  const xH1End = mapX(
    Math.min(m.halfGirderLength, m.x2FlareEnd + (b.h1.crankLapLength ?? g.lapRightOfFlareEnd))
  );
  const xK1Start = mapX(
    Math.max(0, m.x2FlareEnd - (b.k1.crankLapLength ?? g.lapLeftOfFlareEnd))
  );
  const xK1aEnd = mapX(
    Math.min(m.halfGirderLength, m.x2FlareEnd + (b.k1a.crankLapLength ?? g.lapRightOfFlareEnd))
  );

  const xSecA = mapX(Math.min(m.halfGirderLength, Math.max(0, g.sectionAX)));
  const xSecB = mapX(Math.min(m.halfGirderLength, Math.max(0, g.sectionBX)));
  const xSecC = mapX(Math.min(m.halfGirderLength, Math.max(0, g.sectionCX)));
  const xSecD = mapX(Math.min(m.halfGirderLength, Math.max(0, g.sectionDX)));

  const barStroke = (mark: BarMarkId, defaultColor = palette.rebar) =>
    selectedBar === mark || hoveredBar === mark ? palette.highlight : defaultColor;

  const barWidth = (mark: BarMarkId, base = 1.15) =>
    selectedBar === mark || hoveredBar === mark ? base + 1.3 : base;

  // Representative bar-pair spacing in px driven directly by each bar's c/c spacing variable
  const pairGapPx = (spacingMm: number, maxSpanPx: number): number =>
    Math.min(Math.max(3.6, spacingMm * sx * 1.45), Math.max(3.6, maxSpanPx * 0.34));

  // Renders a crisp PDF-authentic representative transverse bar pair + double-headed zone-extent arrow (<------>)
  const renderZoneRepBars = (
    keyPrefix: string,
    mark: BarMarkId,
    zoneLeft: number,
    zoneRight: number,
    anchorFrac: number,
    yTopBar: number,
    yBotBar: number,
    yExtentArrow: number,
    spacingMm: number,
    baseStrokeW = 1.15
  ) => {
    const span = zoneRight - zoneLeft;
    if (span <= 4) return null;
    const gap = pairGapPx(spacingMm, span);
    const cxPair = Math.max(
      zoneLeft + gap * 0.6 + 2,
      Math.min(zoneRight - gap * 0.6 - 2, zoneLeft + span * anchorFrac)
    );
    const xBar1 = cxPair - gap * 0.5;
    const xBar2 = cxPair + gap * 0.5;
    const stroke = barStroke(mark);
    const sw = barWidth(mark, baseStrokeW);

    return (
      <g
        key={keyPrefix}
        className="cursor-pointer"
        onClick={() => onSelectBar(mark)}
        onMouseEnter={() => onHoverBar(mark)}
        onMouseLeave={() => onHoverBar(null)}
      >
        <line x1={xBar1} y1={yTopBar} x2={xBar1} y2={yBotBar} stroke={stroke} strokeWidth={sw} />
        {span >= 11 && (
          <line x1={xBar2} y1={yTopBar} x2={xBar2} y2={yBotBar} stroke={stroke} strokeWidth={sw} />
        )}
        <ZoneExtentArrowH
          x1={zoneLeft + 1}
          x2={zoneRight - 1}
          y={yExtentArrow}
          stroke={selectedBar === mark || hoveredBar === mark ? palette.highlight : palette.dim}
          strokeWidth={selectedBar === mark || hoveredBar === mark ? 1.35 : 0.8}
        />
      </g>
    );
  };

  // =========================================================================
  // 1. ELEVATION VIEW (true fixed syElev = 0.04 px/mm)
  // =========================================================================
  const syElev = layout.elevScaleY;
  const yGirderTop = layout.yGirderTop;
  const yDeckTop = yGirderTop - g.deckSlabThickness * syElev;
  const yTopEdge = yGirderTop + g.topFlangeEdgeDepth * syElev;
  const yTopNeck = yGirderTop + (g.topFlangeEdgeDepth + g.topFlangeHaunchDepth) * syElev;
  const yGirderBot = yGirderTop + g.girderDepth * syElev;
  const yBotEdge = yGirderBot - g.bottomFlangeEdgeDepth * syElev;
  const yBotNeck = yGirderBot - (g.bottomFlangeEdgeDepth + g.bottomFlangeHaunchDepth) * syElev;
  const covPx = Math.max(1.8, g.clearCover * syElev);

  const yTopCallouts = yDeckTop - 40;
  const yTopDims = yDeckTop - 76;

  // Non-overlapping horizontal coordinates for Elevation Top Callouts
  const topCalloutXs = resolveNonOverlappingXs(
    [
      { id: 'd3', desiredX: x0 + 12, halfWidth: 16 },
      { id: 'e3', desiredX: x0 + 48, halfWidth: 17 },
      { id: 'h1', desiredX: x0 + 82, halfWidth: 15 },
      { id: 'a3', desiredX: x0 + 114, halfWidth: 15 },
      { id: 'd2', desiredX: x2 - 22, halfWidth: 16 },
      { id: 'e2', desiredX: x2 + 14, halfWidth: 17 },
      { id: 'a2', desiredX: x2 + 46, halfWidth: 15 },
      { id: 'b1', desiredX: x3 + 22, halfWidth: 15 },
      { id: 'c1', desiredX: x3 + 54, halfWidth: 15 },
      { id: 'i1', desiredX: x3 + 86, halfWidth: 15 },
      { id: 'd1', desiredX: x3 + (xEnd - x3) * 0.36, halfWidth: 16 },
      { id: 'e1', desiredX: x3 + (xEnd - x3) * 0.36 + 36, halfWidth: 17 },
      { id: 'a1', desiredX: x3 + (xEnd - x3) * 0.36 + 72, halfWidth: 15 },
    ],
    x0 + 4,
    xEnd - 96
  );

  // Non-overlapping horizontal coordinates for Elevation Mid-Web Bulb Stirrup Callouts (j3, j2, j1)
  const elevMidJXs = resolveNonOverlappingXs(
    [
      { id: 'j3', desiredX: (x1 + x2) * 0.52 + 14, halfWidth: 16 },
      { id: 'j2', desiredX: (x2 + x3) * 0.5 + 10, halfWidth: 16 },
      { id: 'j1', desiredX: x3 + (xEnd - x3) * 0.54 + 16, halfWidth: 16 },
    ],
    x1 + 14,
    xEnd - 22
  );

  // Non-overlapping horizontal coordinates for Elevation Bottom Callouts strictly outside [xLapStart..xLapEnd]
  const elevBotLeftXs = resolveNonOverlappingXs(
    [
      { id: 'k1aL', desiredX: x0 + 42, halfWidth: 16 },
      { id: 'k1L', desiredX: Math.min(x1 + 26, xLapStart - 22), halfWidth: 16 },
    ],
    x0 + 16,
    Math.max(x0 + 68, xLapStart - 16)
  );

  const elevBotRightXs = resolveNonOverlappingXs(
    [
      { id: 'k1aR', desiredX: xLapEnd + 22, halfWidth: 16 },
      { id: 'k1R', desiredX: x3 + Math.min(96, (xEnd - x3) * 0.24), halfWidth: 16 },
      { id: 'g1B', desiredX: x3 + (xEnd - x3) * 0.68, halfWidth: 16 },
    ],
    Math.min(xEnd - 110, xLapEnd + 18),
    xEnd - 18
  );

  // =========================================================================
  // 2. HALF PLAN WEB REINF VIEW (true fixed syPlan = 0.048 px/mm)
  // =========================================================================
  const syPlan = layout.planScaleY;
  const yWebMid = layout.yWebPlanMid;
  const halfEndBlkPx = (g.endBlockWidth / 2) * syPlan;
  const halfWebPx = (g.webThickness / 2) * syPlan;
  const planCovPx = Math.max(1.8, g.clearCover * syPlan);

  const webTopCalloutXs = resolveNonOverlappingXs(
    [
      { id: 'h1T', desiredX: x0 + 58, halfWidth: 16 },
      { id: 'i1T', desiredX: x1 + 18, halfWidth: 16 },
    ],
    x0 + 32,
    Math.max(x0 + 96, x2 + 20)
  );

  const webBotCalloutXs = resolveNonOverlappingXs(
    [
      { id: 'h1B', desiredX: xH1End + 34, halfWidth: 16 },
      { id: 'i1B', desiredX: xH1End + 78, halfWidth: 16 },
    ],
    Math.min(xEnd - 84, xH1End + 20),
    xEnd - 18
  );

  // =========================================================================
  // 3. HALF PLAN BOTTOM FLANGE REINF VIEW (true fixed syPlan = 0.048 px/mm)
  // =========================================================================
  const yBotMid = layout.yBotPlanMid;
  const halfBotFlangePx = (g.bottomFlangeWidth / 2) * syPlan;

  const botPlanTopXs = resolveNonOverlappingXs(
    [
      { id: 'k1aL', desiredX: x0 + 54, halfWidth: 16 },
      { id: 'k1L', desiredX: x1 + 24, halfWidth: 16 },
      { id: 'j2T', desiredX: (x2 + x3) * 0.5, halfWidth: 16 },
      { id: 'k1aR', desiredX: x3 + 18, halfWidth: 16 },
      { id: 'j1T', desiredX: x3 + (xEnd - x3) * 0.25, halfWidth: 16 },
      { id: 'g1T', desiredX: x3 + (xEnd - x3) * 0.44, halfWidth: 16 },
      { id: 'k1R', desiredX: x3 + (xEnd - x3) * 0.62, halfWidth: 16 },
    ],
    x0 + 20,
    xEnd - 22
  );

  // Section cut flags placed cleanly ABOVE top dims and BELOW bottom 19750 total dim (zero overlap!)
  const renderSectionFlag = (xPos: number, label: string) => (
    <g key={label}>
      {/* Top section arrow (above yTopDims) */}
      <line x1={xPos} y1={yTopDims - 40} x2={xPos} y2={yTopDims - 14} stroke={palette.text} strokeWidth={1.3} />
      <polygon
        points={`${xPos},${yTopDims - 40} ${xPos + 11},${yTopDims - 34.5} ${xPos},${yTopDims - 29}`}
        fill={palette.text}
      />
      <text
        x={xPos + 14}
        y={yTopDims - 31}
        fill={palette.text}
        fontSize={12}
        fontWeight={700}
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {label}
      </text>
      {/* Bottom section arrow (strictly below yGirderBot + 72 total dimension) */}
      <line
        x1={xPos}
        y1={yGirderBot + 78}
        x2={xPos}
        y2={yGirderBot + 102}
        stroke={palette.text}
        strokeWidth={1.3}
      />
      <polygon
        points={`${xPos},${yGirderBot + 102} ${xPos + 11},${yGirderBot + 96.5} ${xPos},${yGirderBot + 91}`}
        fill={palette.text}
      />
      <text
        x={xPos + 14}
        y={yGirderBot + 101}
        fill={palette.text}
        fontSize={12}
        fontWeight={700}
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {label}
      </text>
    </g>
  );

  // Representative upper & lower longitudinal web bar reference lines (matching zoomed PDF)
  const webUpperY = yTopNeck + 6.5;
  const webLowerY = Math.max(webUpperY + 10, yBotNeck - 6.5);
  const yWebMidElev = (webUpperY + webLowerY) * 0.5;

  // Pair centers for leader targeting
  const xE3Rep = x0 + (x2 - x0) * 0.27;
  const xA3Rep = x0 + (x2 - x0) * 0.64;
  const xE2Rep = x2 + (x3 - x2) * 0.36;
  const xA2Rep = x2 + (x3 - x2) * 0.64;
  const xE1Rep = x3 + (xEnd - x3) * 0.35;
  const xA1Rep = x3 + (xEnd - x3) * 0.44;
  const xJ3Rep = x1 + (x2 - x1) * 0.5;
  const xJ2Rep = x2 + (x3 - x2) * 0.48;
  const xJ1Rep = x3 + (xEnd - x3) * 0.54;

  return (
    <g>
      {/* =================================================================== */}
      {/* VIEW 1: ELEVATION SHOWING REINF. DETAILS OF LONGITUDINAL GIRDER     */}
      {/* =================================================================== */}
      {renderSectionFlag(xSecA, 'A')}
      {renderSectionFlag(xSecB, 'B')}
      {renderSectionFlag(xSecC, 'C')}
      {renderSectionFlag(xSecD, 'D')}

      {/* Top Dimension Chain: L1 | L2 | L3 | L4 + Right Vertical Concrete Depth & Deck Thickness */}
      {showDimensions && (
        <>
          <DimHorizontal
            x1={x0}
            x2={x1}
            y={yTopDims}
            extFromY1={yDeckTop}
            extFromY2={yDeckTop}
            label={`${g.zone1EndBlock}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x1}
            x2={x2}
            y={yTopDims}
            extFromY2={yDeckTop}
            label={`${g.zone2Flare}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x2}
            x2={x3}
            y={yTopDims}
            extFromY2={yDeckTop}
            label={`${g.zone3Transition}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x3}
            x2={xEnd}
            y={yTopDims}
            extFromY2={yDeckTop}
            label={`${g.zone4Midspan}`}
            palette={palette}
          />
          <DimVertical
            x={xEnd + 24}
            y1={yGirderTop}
            y2={yGirderBot}
            extFromX1={xEnd}
            extFromX2={xEnd}
            label={`${g.girderDepth}`}
            palette={palette}
            fontSize={9.2}
          />
          <DimVertical
            x={xEnd + 24}
            y1={yDeckTop}
            y2={yGirderTop}
            extFromX1={xEnd}
            extFromX2={xEnd}
            label={`${g.deckSlabThickness}`}
            palette={palette}
            fontSize={8.5}
            labelOffsetY={-16}
          />
        </>
      )}

      {/* Deck Slab Outline on top of Girder */}
      <rect
        x={x0 - 10}
        y={yDeckTop}
        width={xEnd - (x0 - 10)}
        height={yGirderTop - yDeckTop}
        fill={palette.concreteFill}
        stroke={palette.concrete}
        strokeWidth={1.1}
        data-concrete-elev="deck"
      />
      <line x1={x0 - 10} y1={yDeckTop} x2={x0} y2={yGirderTop} stroke={palette.dim} strokeWidth={0.7} />
      <line x1={x0} y1={yDeckTop} x2={x0 - 10} y2={yGirderTop} stroke={palette.dim} strokeWidth={0.7} />

      {/* Main Girder Concrete Elevation Outline */}
      <rect
        x={x0}
        y={yGirderTop}
        width={xEnd - x0}
        height={yGirderBot - yGirderTop}
        fill={palette.concreteFill}
        stroke={palette.concrete}
        strokeWidth={1.5}
        data-concrete-elev="girder"
      />
      {/* Internal Concrete Feature Lines */}
      <line x1={x0} y1={yTopEdge} x2={xEnd} y2={yTopEdge} stroke={palette.concrete} strokeWidth={1.0} />
      <line x1={x1} y1={yTopNeck} x2={xEnd} y2={yTopNeck} stroke={palette.concrete} strokeWidth={1.0} />
      <line x1={x1} y1={yTopEdge} x2={x1} y2={yGirderBot} stroke={palette.concrete} strokeWidth={1.05} />
      <line x1={x1} y1={yGirderBot} x2={x2} y2={yBotEdge} stroke={palette.concrete} strokeWidth={1.0} />
      <line x1={x1} y1={yBotEdge} x2={x2} y2={yBotNeck} stroke={palette.concrete} strokeWidth={1.0} />
      <line x1={x2} y1={yBotEdge} x2={xEnd} y2={yBotEdge} stroke={palette.concrete} strokeWidth={1.0} />
      <line x1={x2} y1={yBotNeck} x2={xEnd} y2={yBotNeck} stroke={palette.concrete} strokeWidth={1.0} />

      {/* DECK SLAB label positioned strictly right of a1 callout and left of symmetry line */}
      {(() => {
        const xDeckLbl = Math.max(topCalloutXs.a1 + 26, xEnd - 90);
        return (
          <>
            <polyline
              points={`${xDeckLbl - 8},${yDeckTop} ${xDeckLbl - 8},${yDeckTop - 16} ${xDeckLbl},${yDeckTop - 16}`}
              fill="none"
              stroke={palette.text}
              strokeWidth={0.9}
            />
            <text
              x={xDeckLbl + 3}
              y={yDeckTop - 12}
              fill={palette.text}
              fontSize={11}
              fontWeight={600}
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              DECK SLAB
            </text>
          </>
        );
      })()}

      {/* Top flange b1 & c1 longitudinal bars */}
      <line
        x1={x0 + covPx}
        y1={yGirderTop + covPx}
        x2={xEnd}
        y2={yGirderTop + covPx}
        stroke={barStroke('b1')}
        strokeWidth={barWidth('b1', 1.35)}
        className="cursor-pointer"
        onClick={() => onSelectBar('b1')}
      />
      <line
        x1={x0 + covPx}
        y1={yTopEdge - covPx * 0.55}
        x2={xEnd}
        y2={yTopEdge - covPx * 0.55}
        stroke={barStroke('c1')}
        strokeWidth={barWidth('c1', 1.15)}
        className="cursor-pointer"
        onClick={() => onSelectBar('c1')}
      />

      {/* Representative Shear Connector Loops e3, e2, e1 + Zone Extent Arrows (<------>) */}
      {renderZoneRepBars(
        'e3-elev',
        'e3',
        x0 + covPx + 2,
        x2,
        0.27,
        yGirderTop - (b.e3.projectionHeight ?? 185) * syElev,
        yTopNeck + 2,
        yGirderTop - Math.max(3, (yGirderTop - yDeckTop) * 0.52),
        b.e3.spacing,
        1.1
      )}
      {renderZoneRepBars(
        'e2-elev',
        'e2',
        x2,
        x3,
        0.36,
        yGirderTop - (b.e2.projectionHeight ?? 185) * syElev,
        yTopNeck + 2,
        yGirderTop - Math.max(3, (yGirderTop - yDeckTop) * 0.52),
        b.e2.spacing,
        1.1
      )}
      {renderZoneRepBars(
        'e1-elev',
        'e1',
        x3,
        xEnd,
        0.35,
        yGirderTop - (b.e1.projectionHeight ?? 185) * syElev,
        yTopNeck + 2,
        yGirderTop - Math.max(3, (yGirderTop - yDeckTop) * 0.52),
        b.e1.spacing,
        1.1
      )}

      {/* Representative Web Vertical Stirrups a3, a2, a1 + Zone Extent Arrows (<------>) matching PDF */}
      {renderZoneRepBars(
        'a3-elev',
        'a3',
        x0 + covPx,
        x2,
        0.64,
        yGirderTop + covPx,
        yGirderBot - covPx,
        yWebMidElev - 12,
        b.a3.spacing,
        1.15
      )}
      {renderZoneRepBars(
        'a2-elev',
        'a2',
        x2,
        x3,
        0.64,
        yGirderTop + covPx,
        yGirderBot - covPx,
        yWebMidElev - 3,
        b.a2.spacing,
        1.15
      )}
      {renderZoneRepBars(
        'a1-elev',
        'a1',
        x3,
        xEnd,
        0.44,
        yGirderTop + covPx,
        yGirderBot - covPx,
        yWebMidElev - 12,
        b.a1.spacing,
        1.15
      )}

      {/* Web longitudinal face bars h1 & i1: crisp upper/lower reference bars + vertical extent arrows (↕) matching PDF */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectBar('i1')}
        onMouseEnter={() => onHoverBar('i1')}
        onMouseLeave={() => onHoverBar(null)}
      >
        <line
          x1={x0 + covPx}
          y1={webUpperY}
          x2={xEnd}
          y2={webUpperY}
          stroke={barStroke('i1')}
          strokeWidth={barWidth('i1', 1.05)}
        />
        <line
          x1={x0 + covPx}
          y1={webLowerY}
          x2={xEnd}
          y2={webLowerY}
          stroke={barStroke('i1')}
          strokeWidth={barWidth('i1', 1.05)}
        />
        <ZoneExtentArrowV
          x={x3 + Math.min(88, (xEnd - x3) * 0.16)}
          y1={webUpperY}
          y2={webLowerY}
          stroke={selectedBar === 'i1' || hoveredBar === 'i1' ? palette.highlight : palette.dim}
          strokeWidth={selectedBar === 'i1' || hoveredBar === 'i1' ? 1.35 : 0.85}
        />
      </g>

      {/* h1 cranked end-zone outer face bars up to xH1End + vertical extent arrow (↕) */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectBar('h1')}
        onMouseEnter={() => onHoverBar('h1')}
        onMouseLeave={() => onHoverBar(null)}
      >
        <line
          x1={x0 + covPx}
          y1={webUpperY + 2.5}
          x2={xH1End}
          y2={webUpperY + 2.5}
          stroke={barStroke('h1')}
          strokeWidth={barWidth('h1', 0.95)}
          strokeDasharray={selectedBar === 'h1' || hoveredBar === 'h1' ? undefined : '5 2.5'}
        />
        <line
          x1={xH1End}
          y1={webUpperY}
          x2={xH1End}
          y2={webUpperY + 6}
          stroke={barStroke('h1')}
          strokeWidth={1.1}
        />
        <ZoneExtentArrowV
          x={x0 + (x1 - x0) * 0.72}
          y1={webUpperY}
          y2={Math.max(webLowerY, yBotEdge - 5)}
          stroke={selectedBar === 'h1' || hoveredBar === 'h1' ? palette.highlight : palette.dim}
          strokeWidth={selectedBar === 'h1' || hoveredBar === 'h1' ? 1.35 : 0.85}
        />
      </g>

      {/* Representative Bottom Bulb Stirrups j3, j2, j1 + Zone Extent Arrows (<------>) */}
      {renderZoneRepBars(
        'j3-elev',
        'j3',
        x1 + 3,
        x2,
        0.5,
        yBotNeck - 3,
        yGirderBot - covPx,
        (yBotNeck + yBotEdge) * 0.5,
        b.j3.spacing,
        1.2
      )}
      {renderZoneRepBars(
        'j2-elev',
        'j2',
        x2,
        x3,
        0.48,
        yBotNeck - 3,
        yGirderBot - covPx,
        (yBotNeck + yBotEdge) * 0.5,
        b.j2.spacing,
        1.2
      )}
      {renderZoneRepBars(
        'j1-elev',
        'j1',
        x3,
        xEnd,
        0.54,
        yBotNeck - 3,
        yGirderBot - covPx,
        (yBotNeck + yBotEdge) * 0.5,
        b.j1.spacing,
        1.2
      )}

      {/* Bottom bulb longitudinal k1a (x0 -> xK1aEnd) & k1 (xK1Start -> xEnd) + g1 soffit */}
      <line
        x1={x0 + covPx}
        y1={yBotEdge - 3}
        x2={xK1aEnd}
        y2={yBotEdge - 3}
        stroke={barStroke('k1a')}
        strokeWidth={barWidth('k1a', 1.2)}
        className="cursor-pointer"
        onClick={() => onSelectBar('k1a')}
      />
      <line
        x1={xK1Start}
        y1={yBotEdge + 2}
        x2={xEnd}
        y2={yBotEdge + 2}
        stroke={barStroke('k1')}
        strokeWidth={barWidth('k1', 1.2)}
        className="cursor-pointer"
        onClick={() => onSelectBar('k1')}
      />
      <line
        x1={x0 + covPx}
        y1={yGirderBot - covPx}
        x2={xEnd}
        y2={yGirderBot - covPx}
        stroke={barStroke('g1')}
        strokeWidth={barWidth('g1', 1.55)}
        className="cursor-pointer"
        onClick={() => onSelectBar('g1')}
      />

      {/* Bearing Mesh m1 dashed horizontal layers above bearing */}
      {Array.from({ length: Math.max(1, b.m1.layers) }).map((_, layerIdx) => {
        const ym = yGirderBot - covPx - 3 - layerIdx * 3.8;
        const m1Start = mapX(b.m1.bearingEdgeOffset);
        const m1End = m1Start + Math.max(14, meshGeom.effectiveWidth * sx);
        return (
          <line
            key={`m1-elev-${layerIdx}`}
            x1={m1Start}
            y1={ym}
            x2={m1End}
            y2={ym}
            stroke={barStroke('m1')}
            strokeWidth={barWidth('m1', 1.4)}
            strokeDasharray="3 2"
            className="cursor-pointer"
            onClick={() => onSelectBar('m1')}
          />
        );
      })}

      {/* Dowel bars for End Cross Girder at left end block */}
      {(() => {
        const yDowelMid = (yTopNeck + yBotEdge) / 2;
        const dowelCount = Math.min(8, Math.max(2, g.endDowelRows));
        return (
          <>
            {Array.from({ length: dowelCount }).map((_, i) => {
              const yd =
                yTopNeck +
                10 +
                i *
                  ((Math.max(yTopNeck + 20, yBotEdge - 10) - (yTopNeck + 10)) /
                    Math.max(1, dowelCount - 1));
              return (
                <g key={`dowel-${i}`}>
                  <circle cx={x0 + 18} cy={yd} r={1.8} fill={palette.text} />
                  <line x1={174} y1={yDowelMid} x2={x0 + 17} y2={yd} stroke={palette.dim} strokeWidth={0.7} />
                </g>
              );
            })}
            <text x={96} y={yDowelMid - 4} fill={palette.text} fontSize={9.2} fontWeight={600}>
              DOWEL BARS
            </text>
            <text x={96} y={yDowelMid + 7} fill={palette.text} fontSize={9.2} fontWeight={600}>
              FOR END CROSS
            </text>
            <text x={96} y={yDowelMid + 18} fill={palette.text} fontSize={9.2} fontWeight={600}>
              GIRDER
            </text>
          </>
        );
      })()}

      {/* MESH REINF. TYPE "m1" boxed callout */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectBar('m1')}
        onMouseEnter={() => onHoverBar('m1')}
        onMouseLeave={() => onHoverBar(null)}
      >
        <rect
          x={96}
          y={yGirderBot - 6}
          width={78}
          height={27}
          fill={selectedBar === 'm1' || hoveredBar === 'm1' ? palette.highlightFill : palette.calloutFill}
          stroke={selectedBar === 'm1' || hoveredBar === 'm1' ? palette.highlight : palette.border}
          strokeWidth={1.1}
        />
        <text x={100} y={yGirderBot + 6} fill={palette.text} fontSize={9.2} fontWeight={600}>
          MESH REINF.
        </text>
        <text x={100} y={yGirderBot + 17} fill={palette.text} fontSize={9.2} fontWeight={600}>
          TYPE &quot;m1&quot;
        </text>
        <polyline
          points={`174,${yGirderBot + 8} 194,${yGirderBot + 8} ${mapX(b.m1.bearingEdgeOffset) + 4},${yGirderBot - covPx - 3}`}
          fill="none"
          stroke={barStroke('m1', palette.text)}
          strokeWidth={1.0}
        />
      </g>

      {/* Top Row of Elevation Circled Bar Callouts (collision-free via topCalloutXs) */}
      <BarMarkCircle
        mark="d3"
        cx={topCalloutXs.d3}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <text
        x={(topCalloutXs.d3 + topCalloutXs.e3) * 0.5}
        y={yTopCallouts + 3.8}
        textAnchor="middle"
        fill={palette.text}
        fontSize={10.5}
        fontWeight={700}
      >
        +
      </text>
      <BarMarkCircle
        mark="e3"
        cx={topCalloutXs.e3}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.e3},${yTopCallouts + 12.5} ${xE3Rep},${yDeckTop - 4} ${xE3Rep},${yDeckTop + 2}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="h1"
        cx={topCalloutXs.h1}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.h1},${yTopCallouts + 12.5} ${x0 + (x1 - x0) * 0.72},${yDeckTop - 4} ${x0 + (x1 - x0) * 0.72},${webUpperY}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="a3"
        cx={topCalloutXs.a3}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.a3},${yTopCallouts + 12.5} ${xA3Rep},${yDeckTop - 4} ${xA3Rep},${yGirderTop + 12}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="d2"
        cx={topCalloutXs.d2}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <text
        x={(topCalloutXs.d2 + topCalloutXs.e2) * 0.5}
        y={yTopCallouts + 3.8}
        textAnchor="middle"
        fill={palette.text}
        fontSize={10.5}
        fontWeight={700}
      >
        +
      </text>
      <BarMarkCircle
        mark="e2"
        cx={topCalloutXs.e2}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.e2},${yTopCallouts + 12.5} ${xE2Rep},${yDeckTop - 4} ${xE2Rep},${yDeckTop + 2}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="a2"
        cx={topCalloutXs.a2}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.a2},${yTopCallouts + 12.5} ${xA2Rep},${yDeckTop - 4} ${xA2Rep},${yGirderTop + 12}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="b1"
        cx={topCalloutXs.b1}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <line
        x1={topCalloutXs.b1}
        y1={yTopCallouts + 12.5}
        x2={topCalloutXs.b1}
        y2={yGirderTop + covPx}
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="c1"
        cx={topCalloutXs.c1}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <line
        x1={topCalloutXs.c1}
        y1={yTopCallouts + 12.5}
        x2={topCalloutXs.c1}
        y2={yTopEdge - covPx * 0.55}
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="i1"
        cx={topCalloutXs.i1}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.i1},${yTopCallouts + 12.5} ${x3 + Math.min(88, (xEnd - x3) * 0.16)},${yDeckTop - 4} ${x3 + Math.min(88, (xEnd - x3) * 0.16)},${webUpperY}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="d1"
        cx={topCalloutXs.d1}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <text
        x={(topCalloutXs.d1 + topCalloutXs.e1) * 0.5}
        y={yTopCallouts + 3.8}
        textAnchor="middle"
        fill={palette.text}
        fontSize={10.5}
        fontWeight={700}
      >
        +
      </text>
      <BarMarkCircle
        mark="e1"
        cx={topCalloutXs.e1}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.e1},${yTopCallouts + 12.5} ${xE1Rep},${yDeckTop - 4} ${xE1Rep},${yDeckTop + 2}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="a1"
        cx={topCalloutXs.a1}
        cy={yTopCallouts}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${topCalloutXs.a1},${yTopCallouts + 12.5} ${xA1Rep},${yDeckTop - 4} ${xA1Rep},${yGirderTop + 14}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      {/* Mid-Web Bulb Stirrup Callouts in Elevation: j3, j2, j1 (sitting in clean open lower web) */}
      <BarMarkCircle
        mark="j3"
        cx={elevMidJXs.j3}
        cy={yBotNeck - 17}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${elevMidJXs.j3 - 11.5},${yBotNeck - 17} ${xJ3Rep},${yBotNeck - 17} ${xJ3Rep},${yBotNeck + 3}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="j2"
        cx={elevMidJXs.j2}
        cy={yBotNeck - 17}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${elevMidJXs.j2},${yBotNeck - 5.5} ${xJ2Rep},${yBotNeck + 3}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="j1"
        cx={elevMidJXs.j1}
        cy={yBotNeck - 17}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${elevMidJXs.j1 - 11.5},${yBotNeck - 17} ${xJ1Rep},${yBotNeck - 17} ${xJ1Rep},${yBotNeck + 3}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      {/* 600 | 600 Lap Transition Dimension below girder at x2 */}
      {showDimensions && (
        <>
          <DimHorizontal
            x1={xLapStart}
            x2={x2}
            y={yGirderBot + 17}
            extFromY1={yBotEdge}
            extFromY2={yGirderBot}
            label={`${g.lapLeftOfFlareEnd}`}
            palette={palette}
            fontSize={9.0}
          />
          <DimHorizontal
            x1={x2}
            x2={xLapEnd}
            y={yGirderBot + 17}
            extFromY2={yBotEdge}
            label={`${g.lapRightOfFlareEnd}`}
            palette={palette}
            fontSize={9.0}
          />
        </>
      )}

      {/* k1a, k1, g1 below Elevation soffit (strictly outside [xLapStart..xLapEnd] so zero overlap with 600|600) */}
      <BarMarkCircle
        mark="k1a"
        cx={elevBotLeftXs.k1aL}
        cy={yGirderBot + 31}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <line
        x1={elevBotLeftXs.k1aL}
        y1={yGirderBot + 19.5}
        x2={elevBotLeftXs.k1aL}
        y2={yBotEdge - 3}
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="k1"
        cx={elevBotLeftXs.k1L}
        cy={yGirderBot + 31}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${elevBotLeftXs.k1L + 11.5},${yGirderBot + 31} ${xK1Start + 3},${yBotEdge + 2}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="k1a"
        cx={elevBotRightXs.k1aR}
        cy={yGirderBot + 31}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${elevBotRightXs.k1aR - 11.5},${yGirderBot + 31} ${xK1aEnd - 3},${yBotEdge - 3}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="k1"
        cx={elevBotRightXs.k1R}
        cy={yGirderBot + 31}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <line
        x1={elevBotRightXs.k1R}
        y1={yGirderBot + 19.5}
        x2={elevBotRightXs.k1R}
        y2={yBotEdge + 2}
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="g1"
        cx={elevBotRightXs.g1B}
        cy={yGirderBot + 31}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${elevBotRightXs.g1B - 16},${yGirderBot - covPx} ${elevBotRightXs.g1B - 16},${yGirderBot + 31} ${elevBotRightXs.g1B - 11.5},${yGirderBot + 31}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      {/* Bottom Dimension Chains of Elevation: 2300 | 2000 | 15450 and Total 19750 */}
      {showDimensions && (
        <>
          <DimHorizontal
            x1={x0}
            x2={x1}
            y={yGirderBot + 56}
            extFromY1={yGirderBot}
            extFromY2={yGirderBot}
            label={`${g.zone1EndBlock}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x1}
            x2={x2}
            y={yGirderBot + 56}
            extFromY2={yGirderBot}
            label={`${g.zone2Flare}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x2}
            x2={xEnd}
            y={yGirderBot + 56}
            extFromY2={yGirderBot}
            label={`${m.zone3Plus4}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x0}
            x2={xEnd}
            y={yGirderBot + 72}
            extFromY1={yGirderBot + 56}
            extFromY2={yGirderBot + 56}
            label={`${m.halfGirderLength}`}
            palette={palette}
          />
        </>
      )}

      {/* Centerline of Symmetry for Elevation */}
      <SymmetryLine x={xEnd} yTop={yTopCallouts} yBottom={yGirderBot + 74} palette={palette} />

      <UnderlinedViewTitle
        cx={(x0 + xEnd) / 2}
        y={yGirderBot + 116}
        lines={['ELEVATION SHOWING REINF.DETAILS', 'OF LONGITUDINAL GIRDER']}
        scaleText="(SCALE 1:75)"
        palette={palette}
      />

      {/* =================================================================== */}
      {/* VIEW 2: HALF PLAN SHOWING WEB REINF. DETAILS OF LONGITUDINAL GIRDER */}
      {/* =================================================================== */}
      <polygon
        points={`
          ${x0},${yWebMid - halfEndBlkPx}
          ${x1},${yWebMid - halfEndBlkPx}
          ${x2},${yWebMid - halfWebPx}
          ${xEnd},${yWebMid - halfWebPx}
          ${xEnd},${yWebMid + halfWebPx}
          ${x2},${yWebMid + halfWebPx}
          ${x1},${yWebMid + halfEndBlkPx}
          ${x0},${yWebMid + halfEndBlkPx}
        `}
        fill={palette.concreteFill}
        stroke={palette.concrete}
        strokeWidth={1.35}
      />

      {/* Cross-girder transverse dowel stubs + break symbols at End Block (x0+14) and Centerline (xEnd-7) */}
      <rect
        x={x0 + 14}
        y={yWebMid - halfEndBlkPx - 28}
        width={6}
        height={(halfEndBlkPx + 28) * 2}
        fill="none"
        stroke={palette.dim}
        strokeWidth={1}
      />
      <polyline
        points={`${x0 + 10},${yWebMid - halfEndBlkPx - 28} ${x0 + 15},${yWebMid - halfEndBlkPx - 28} ${x0 + 17},${yWebMid - halfEndBlkPx - 31} ${x0 + 19},${yWebMid - halfEndBlkPx - 25} ${x0 + 20},${yWebMid - halfEndBlkPx - 28} ${x0 + 25},${yWebMid - halfEndBlkPx - 28}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />
      <rect
        x={xEnd - 7}
        y={yWebMid - halfEndBlkPx - 24}
        width={5}
        height={(halfEndBlkPx + 24) * 2}
        fill="none"
        stroke={palette.dim}
        strokeWidth={1}
      />

      {/* Dowel Bars Note anchored strictly right of Web Plan top callouts */}
      {(() => {
        const noteX = Math.max(webTopCalloutXs.i1T + 26, x1 + 92);
        const noteRightEnd = Math.min(xEnd - 12, noteX + 430);
        return (
          <>
            <polyline
              points={`${x0 + 20},${yWebMid - halfEndBlkPx - 22} ${noteX - 6},${yWebMid - halfEndBlkPx - 22}`}
              fill="none"
              stroke={palette.dim}
              strokeWidth={0.8}
            />
            {noteRightEnd < xEnd - 14 && (
              <line
                x1={noteRightEnd}
                y1={yWebMid - halfEndBlkPx - 22}
                x2={xEnd - 7}
                y2={yWebMid - halfEndBlkPx - 22}
                stroke={palette.dim}
                strokeWidth={0.8}
              />
            )}
            <text
              x={noteX}
              y={yWebMid - halfEndBlkPx - 23}
              fill={palette.text}
              fontSize={9.0}
              fontWeight={600}
            >
              DOWEL BARS FOR END CROSS &amp; INTERMEDIATE GIRDER SHALL BE LEFT IN
            </text>
            <text
              x={noteX}
              y={yWebMid - halfEndBlkPx - 12}
              fill={palette.text}
              fontSize={9.0}
              fontWeight={600}
            >
              POSITION WHILE CASTING OF LONGITUDINAL GIRDER, FOR DETAIL SEPARATE
            </text>
            <text
              x={noteX}
              y={yWebMid - halfEndBlkPx - 1}
              fill={palette.text}
              fontSize={9.0}
              fontWeight={600}
            >
              DRAWING NO.----------
            </text>
          </>
        );
      })()}

      {/* Cranked outer face bars h1 (top & bottom faces in Web Plan) */}
      <polyline
        points={`
          ${x0 + planCovPx},${yWebMid - halfEndBlkPx + planCovPx + 4}
          ${x0 + planCovPx},${yWebMid - halfEndBlkPx + planCovPx}
          ${x1},${yWebMid - halfEndBlkPx + planCovPx}
          ${x2},${yWebMid - halfWebPx + planCovPx}
          ${xH1End},${yWebMid - halfWebPx + planCovPx}
        `}
        fill="none"
        stroke={barStroke('h1')}
        strokeWidth={barWidth('h1', 1.4)}
        className="cursor-pointer"
        onClick={() => onSelectBar('h1')}
      />
      <polyline
        points={`
          ${x0 + planCovPx},${yWebMid + halfEndBlkPx - planCovPx - 4}
          ${x0 + planCovPx},${yWebMid + halfEndBlkPx - planCovPx}
          ${x1},${yWebMid + halfEndBlkPx - planCovPx}
          ${x2},${yWebMid + halfWebPx - planCovPx}
          ${xH1End},${yWebMid + halfWebPx - planCovPx}
        `}
        fill="none"
        stroke={barStroke('h1')}
        strokeWidth={barWidth('h1', 1.4)}
        className="cursor-pointer"
        onClick={() => onSelectBar('h1')}
      />

      {/* Straight inner/web face bars i1 */}
      <line
        x1={x0 + planCovPx}
        y1={yWebMid - halfWebPx + planCovPx + 2.2}
        x2={xEnd}
        y2={yWebMid - halfWebPx + planCovPx + 2.2}
        stroke={barStroke('i1')}
        strokeWidth={barWidth('i1', 1.25)}
        className="cursor-pointer"
        onClick={() => onSelectBar('i1')}
      />
      <line
        x1={x0 + planCovPx}
        y1={yWebMid + halfWebPx - planCovPx - 2.2}
        x2={xEnd}
        y2={yWebMid + halfWebPx - planCovPx - 2.2}
        stroke={barStroke('i1')}
        strokeWidth={barWidth('i1', 1.25)}
        className="cursor-pointer"
        onClick={() => onSelectBar('i1')}
      />

      {/* Callouts in Web Plan: h1 & i1 (collision-free) */}
      <BarMarkCircle
        mark="h1"
        cx={webTopCalloutXs.h1T}
        cy={yWebMid - halfEndBlkPx - 10}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${webTopCalloutXs.h1T - 16},${yWebMid - halfEndBlkPx + planCovPx} ${webTopCalloutXs.h1T - 16},${yWebMid - halfEndBlkPx - 10} ${webTopCalloutXs.h1T - 11.5},${yWebMid - halfEndBlkPx - 10}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="i1"
        cx={webTopCalloutXs.i1T}
        cy={yWebMid - halfEndBlkPx - 10}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${webTopCalloutXs.i1T - 16},${yWebMid - halfWebPx + planCovPx + 2} ${webTopCalloutXs.i1T - 16},${yWebMid - halfEndBlkPx - 10} ${webTopCalloutXs.i1T - 11.5},${yWebMid - halfEndBlkPx - 10}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="h1"
        cx={webBotCalloutXs.h1B}
        cy={yWebMid + halfEndBlkPx + 14}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${xH1End - 4},${yWebMid + halfWebPx - planCovPx} ${xH1End - 4},${yWebMid + halfEndBlkPx + 14} ${webBotCalloutXs.h1B - 11.5},${yWebMid + halfEndBlkPx + 14}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="i1"
        cx={webBotCalloutXs.i1B}
        cy={yWebMid + halfEndBlkPx + 14}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${webBotCalloutXs.i1B},${yWebMid + halfWebPx - planCovPx - 2} ${webBotCalloutXs.i1B},${yWebMid + halfEndBlkPx + 2.5}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      {/* Web Plan Dimensions: 2300 | 2000 | crankLap + End Block & Web Concrete Widths */}
      {showDimensions && (
        <>
          <DimVertical
            x={x0 - 16}
            y1={yWebMid - halfEndBlkPx}
            y2={yWebMid + halfEndBlkPx}
            extFromX1={x0}
            extFromX2={x0}
            label={`${g.endBlockWidth}`}
            palette={palette}
            fontSize={9}
          />
          <DimVertical
            x={Math.min(xEnd - 48, Math.max(webTopCalloutXs.i1T + 355, webBotCalloutXs.i1B + 56, x3 + 225))}
            y1={yWebMid - halfWebPx}
            y2={yWebMid + halfWebPx}
            label={`${g.webThickness}`}
            palette={palette}
            fontSize={8.8}
            labelOffsetY={-14}
          />
          <DimHorizontal
            x1={x0}
            x2={x1}
            y={yWebMid + halfEndBlkPx + 36}
            extFromY1={yWebMid + halfEndBlkPx}
            extFromY2={yWebMid + halfEndBlkPx}
            label={`${g.zone1EndBlock}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x1}
            x2={x2}
            y={yWebMid + halfEndBlkPx + 36}
            extFromY2={yWebMid + halfWebPx}
            label={`${g.zone2Flare}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x2}
            x2={xH1End}
            y={yWebMid + halfEndBlkPx + 36}
            extFromY2={yWebMid + halfWebPx}
            label={`${b.h1.crankLapLength ?? g.lapRightOfFlareEnd}`}
            palette={palette}
          />
        </>
      )}

      <SymmetryLine
        x={xEnd}
        yTop={yWebMid - halfEndBlkPx - 32}
        yBottom={yWebMid + halfEndBlkPx + 34}
        palette={palette}
      />

      <UnderlinedViewTitle
        cx={(x0 + xEnd) / 2}
        y={yWebMid + halfEndBlkPx + 66}
        lines={['HALF PLAN SHOWING WEB REINF.DETAILS', 'OF LONGITUDINAL GIRDER']}
        scaleText="(SCALE 1:75)"
        palette={palette}
      />

      {/* =================================================================== */}
      {/* VIEW 3: HALF PLAN SHOWING BOTTOM FLANGE REINF. OF LONGITUDINAL      */}
      {/* =================================================================== */}
      <rect
        x={x0}
        y={yBotMid - halfBotFlangePx}
        width={xEnd - x0}
        height={halfBotFlangePx * 2}
        fill={palette.concreteFill}
        stroke={palette.concrete}
        strokeWidth={1.35}
      />
      <polyline
        points={`${x1},${yBotMid - halfBotFlangePx} ${x2},${yBotMid - halfWebPx} ${xEnd},${yBotMid - halfWebPx}`}
        fill="none"
        stroke={palette.concrete}
        strokeWidth={0.95}
      />
      <polyline
        points={`${x1},${yBotMid + halfBotFlangePx} ${x2},${yBotMid + halfWebPx} ${xEnd},${yBotMid + halfWebPx}`}
        fill="none"
        stroke={palette.concrete}
        strokeWidth={0.95}
      />
      <line
        x1={x1}
        y1={yBotMid - halfBotFlangePx}
        x2={x1}
        y2={yBotMid + halfBotFlangePx}
        stroke={palette.concrete}
        strokeWidth={0.9}
      />

      {/* Bottom Flange Longitudinal Bars: k1a, k1, and g1 */}
      <line
        x1={x0 + planCovPx}
        y1={yBotMid - halfBotFlangePx + planCovPx}
        x2={xK1aEnd}
        y2={yBotMid - halfBotFlangePx + planCovPx}
        stroke={barStroke('k1a')}
        strokeWidth={barWidth('k1a', 1.25)}
        className="cursor-pointer"
        onClick={() => onSelectBar('k1a')}
      />
      <line
        x1={x0 + planCovPx}
        y1={yBotMid + halfBotFlangePx - planCovPx}
        x2={xK1aEnd}
        y2={yBotMid + halfBotFlangePx - planCovPx}
        stroke={barStroke('k1a')}
        strokeWidth={barWidth('k1a', 1.25)}
        className="cursor-pointer"
        onClick={() => onSelectBar('k1a')}
      />

      <line
        x1={xK1Start}
        y1={yBotMid - halfBotFlangePx + planCovPx + 2.5}
        x2={xEnd}
        y2={yBotMid - halfBotFlangePx + planCovPx + 2.5}
        stroke={barStroke('k1')}
        strokeWidth={barWidth('k1', 1.25)}
        className="cursor-pointer"
        onClick={() => onSelectBar('k1')}
      />
      <line
        x1={xK1Start}
        y1={yBotMid + halfBotFlangePx - planCovPx - 2.5}
        x2={xEnd}
        y2={yBotMid + halfBotFlangePx - planCovPx - 2.5}
        stroke={barStroke('k1')}
        strokeWidth={barWidth('k1', 1.25)}
        className="cursor-pointer"
        onClick={() => onSelectBar('k1')}
      />

      {/* g1 main longitudinal bars across soffit (bound directly to g1.nos) */}
      {Array.from({ length: Math.max(2, b.g1.nos) }).map((_, idx) => {
        const count = Math.max(2, b.g1.nos);
        const frac = (idx / (count - 1) - 0.5) * 1.45;
        const yLine = yBotMid + frac * (halfBotFlangePx - planCovPx - 3);
        return (
          <line
            key={`g1-plan-${idx}`}
            x1={x0 + planCovPx}
            y1={yLine}
            x2={xEnd}
            y2={yLine}
            stroke={barStroke('g1')}
            strokeWidth={barWidth('g1', 0.95)}
            className="cursor-pointer"
            onClick={() => onSelectBar('g1')}
          />
        );
      })}

      {/* Representative Transverse Bulb Stirrups j3, j2, j1 + Zone Extent Arrows (<------>) matching zoomed PDF */}
      {renderZoneRepBars(
        'j3-plan',
        'j3',
        x1 + 3,
        x2,
        0.5,
        yBotMid - halfBotFlangePx + planCovPx,
        yBotMid + halfBotFlangePx - planCovPx,
        yBotMid,
        b.j3.spacing,
        1.25
      )}
      {renderZoneRepBars(
        'j2-plan',
        'j2',
        x2,
        x3,
        0.5,
        yBotMid - halfBotFlangePx + planCovPx,
        yBotMid + halfBotFlangePx - planCovPx,
        yBotMid,
        b.j2.spacing,
        1.25
      )}
      {renderZoneRepBars(
        'j1-plan',
        'j1',
        x3,
        xEnd,
        0.26,
        yBotMid - halfBotFlangePx + planCovPx,
        yBotMid + halfBotFlangePx - planCovPx,
        yBotMid,
        b.j1.spacing,
        1.25
      )}

      {/* Callouts on Bottom Flange Plan (collision-free via botPlanTopXs) */}
      <BarMarkCircle
        mark="k1a"
        cx={botPlanTopXs.k1aL}
        cy={yBotMid - halfBotFlangePx - 18}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <line
        x1={botPlanTopXs.k1aL}
        y1={yBotMid - halfBotFlangePx - 6.5}
        x2={botPlanTopXs.k1aL}
        y2={yBotMid - halfBotFlangePx + planCovPx}
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="k1"
        cx={botPlanTopXs.k1L}
        cy={yBotMid - halfBotFlangePx - 18}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${botPlanTopXs.k1L + 11.5},${yBotMid - halfBotFlangePx - 18} ${xK1Start + 5},${yBotMid - halfBotFlangePx + planCovPx + 2.5}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="j2"
        cx={botPlanTopXs.j2T}
        cy={yBotMid - halfBotFlangePx - 18}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${botPlanTopXs.j2T},${yBotMid - halfBotFlangePx - 6.5} ${(x2 + x3) * 0.5},${yBotMid - halfBotFlangePx + planCovPx}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="k1a"
        cx={botPlanTopXs.k1aR}
        cy={yBotMid - halfBotFlangePx - 18}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${botPlanTopXs.k1aR - 11.5},${yBotMid - halfBotFlangePx - 18} ${xK1aEnd - 4},${yBotMid - halfBotFlangePx + planCovPx}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="j1"
        cx={botPlanTopXs.j1T}
        cy={yBotMid - halfBotFlangePx - 18}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <polyline
        points={`${botPlanTopXs.j1T},${yBotMid - halfBotFlangePx - 6.5} ${x3 + (xEnd - x3) * 0.26},${yBotMid - halfBotFlangePx + planCovPx}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="g1"
        cx={botPlanTopXs.g1T}
        cy={yBotMid - halfBotFlangePx - 18}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <line
        x1={botPlanTopXs.g1T}
        y1={yBotMid - halfBotFlangePx - 6.5}
        x2={botPlanTopXs.g1T}
        y2={yBotMid + halfBotFlangePx - planCovPx - 4}
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      <BarMarkCircle
        mark="k1"
        cx={botPlanTopXs.k1R}
        cy={yBotMid - halfBotFlangePx - 18}
        r={11.5}
        palette={palette}
        selectedBar={selectedBar}
        hoveredBar={hoveredBar}
        onSelectBar={onSelectBar}
        onHoverBar={onHoverBar}
      />
      <line
        x1={botPlanTopXs.k1R}
        y1={yBotMid - halfBotFlangePx - 6.5}
        x2={botPlanTopXs.k1R}
        y2={yBotMid - halfBotFlangePx + planCovPx + 2.5}
        stroke={palette.dim}
        strokeWidth={0.85}
      />

      {/* j3 below left end block (strictly left of xLapStart so it never touches 600|600) */}
      {(() => {
        const xJ3Bot = Math.min(x0 + 48, Math.max(x0 + 22, xLapStart - 22));
        return (
          <>
            <BarMarkCircle
              mark="j3"
              cx={xJ3Bot}
              cy={yBotMid + halfBotFlangePx + 18}
              r={11.5}
              palette={palette}
              selectedBar={selectedBar}
              hoveredBar={hoveredBar}
              onSelectBar={onSelectBar}
              onHoverBar={onHoverBar}
            />
            <polyline
              points={`${(x1 + x2) * 0.5},${yBotMid + halfBotFlangePx - planCovPx} ${xJ3Bot + 18},${yBotMid + halfBotFlangePx + 18} ${xJ3Bot + 11.5},${yBotMid + halfBotFlangePx + 18}`}
              fill="none"
              stroke={palette.dim}
              strokeWidth={0.85}
            />
          </>
        );
      })()}

      {/* Bottom Flange Plan Dimensions: Concrete Width, 600|600, 2300|2000|1000|14450, and Total */}
      {showDimensions && (
        <>
          <DimVertical
            x={x0 - 16}
            y1={yBotMid - halfBotFlangePx}
            y2={yBotMid + halfBotFlangePx}
            extFromX1={x0}
            extFromX2={x0}
            label={`${g.bottomFlangeWidth}`}
            palette={palette}
            fontSize={9}
          />
          <DimHorizontal
            x1={xLapStart}
            x2={x2}
            y={yBotMid + halfBotFlangePx + 17}
            extFromY1={yBotMid + halfBotFlangePx}
            extFromY2={yBotMid + halfBotFlangePx}
            label={`${g.lapLeftOfFlareEnd}`}
            palette={palette}
            fontSize={9}
          />
          <DimHorizontal
            x1={x2}
            x2={xLapEnd}
            y={yBotMid + halfBotFlangePx + 17}
            extFromY2={yBotMid + halfBotFlangePx}
            label={`${g.lapRightOfFlareEnd}`}
            palette={palette}
            fontSize={9}
          />
          <DimHorizontal
            x1={x0}
            x2={x1}
            y={yBotMid + halfBotFlangePx + 39}
            extFromY1={yBotMid + halfBotFlangePx}
            extFromY2={yBotMid + halfBotFlangePx}
            label={`${g.zone1EndBlock}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x1}
            x2={x2}
            y={yBotMid + halfBotFlangePx + 39}
            extFromY2={yBotMid + halfBotFlangePx}
            label={`${g.zone2Flare}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x2}
            x2={x3}
            y={yBotMid + halfBotFlangePx + 39}
            extFromY2={yBotMid + halfBotFlangePx}
            label={`${g.zone3Transition}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x3}
            x2={xEnd}
            y={yBotMid + halfBotFlangePx + 39}
            extFromY2={yBotMid + halfBotFlangePx}
            label={`${g.zone4Midspan}`}
            palette={palette}
          />
          <DimHorizontal
            x1={x0}
            x2={xEnd}
            y={yBotMid + halfBotFlangePx + 55}
            extFromY1={yBotMid + halfBotFlangePx + 39}
            extFromY2={yBotMid + halfBotFlangePx + 39}
            label={`${m.halfGirderLength}`}
            palette={palette}
          />
        </>
      )}

      <SymmetryLine
        x={xEnd}
        yTop={yBotMid - halfBotFlangePx - 28}
        yBottom={yBotMid + halfBotFlangePx + 56}
        palette={palette}
      />

      {/* View Title + PDF-authentic circled (a1), (a2) & (a3) clarity sub-note */}
      <UnderlinedViewTitle
        cx={(x0 + xEnd) / 2}
        y={yBotMid + halfBotFlangePx + 84}
        lines={['HALF PLAN SHOWING BOTTOM FLANGE', 'REINF. OF LONGITUDINAL GIRDER']}
        subNote=" "
        scaleText="(SCALE 1:75)"
        palette={palette}
      />
      {(() => {
        const cxTitle = (x0 + xEnd) / 2;
        const yText = yBotMid + halfBotFlangePx + 84 + 38;
        const yCirc = yText - 3.3;
        return (
          <g fontFamily="Plus Jakarta Sans, sans-serif" fontSize={9.8} fontWeight={600} fill={palette.mutedText}>
            <text x={cxTitle - 86} y={yText} textAnchor="end">
              (BAR MARK
            </text>
            <circle cx={cxTitle - 72} cy={yCirc} r={7.4} fill="none" stroke={palette.mutedText} strokeWidth={0.9} />
            <text x={cxTitle - 72} y={yText} textAnchor="middle" fontSize={8.6} fontWeight={700}>
              a1
            </text>
            <text x={cxTitle - 59.5} y={yText} textAnchor="middle">
              ,
            </text>
            <circle cx={cxTitle - 47} cy={yCirc} r={7.4} fill="none" stroke={palette.mutedText} strokeWidth={0.9} />
            <text x={cxTitle - 47} y={yText} textAnchor="middle" fontSize={8.6} fontWeight={700}>
              a2
            </text>
            <text x={cxTitle - 32.5} y={yText} textAnchor="middle">
              &amp;
            </text>
            <circle cx={cxTitle - 18} cy={yCirc} r={7.4} fill="none" stroke={palette.mutedText} strokeWidth={0.9} />
            <text x={cxTitle - 18} y={yText} textAnchor="middle" fontSize={8.6} fontWeight={700}>
              a3
            </text>
            <text x={cxTitle - 4} y={yText} textAnchor="start">
              NOT SHOWN FOR CLARITY)
            </text>
          </g>
        );
      })()}
    </g>
  );
};
