import React from 'react';
import {
  computeCrossSectionAt,
  computeDynamicSheetLayout,
} from '../../model/girderGeometry';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import {
  BarMarkCircle,
  CadPalette,
  DimHorizontal,
  DimVertical,
  UnderlinedViewTitle,
} from './CadPrimitives';

interface CrossSectionViewsProps {
  params: GirderDrawingParams;
  palette: CadPalette;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  showDimensions: boolean;
}

interface Pt {
  x: number;
  y: number;
}

/**
 * Builds an SVG path string with smooth quadratic mandrel bends at interior vertices.
 */
function buildRoundedBarPath(pts: Pt[], radius: number, closed = false): string {
  if (pts.length < 2) return '';
  if (closed && pts.length >= 3) {
    const n = pts.length;
    const segs: string[] = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const v1x = prev.x - curr.x;
      const v1y = prev.y - curr.y;
      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      const r = Math.min(radius, l1 * 0.42, l2 * 0.42);
      const pInX = curr.x + (v1x / Math.max(1e-6, l1)) * r;
      const pInY = curr.y + (v1y / Math.max(1e-6, l1)) * r;
      const pOutX = curr.x + (v2x / Math.max(1e-6, l2)) * r;
      const pOutY = curr.y + (v2y / Math.max(1e-6, l2)) * r;
      if (i === 0) {
        segs.push(`M ${pInX.toFixed(2)} ${pInY.toFixed(2)}`);
      } else {
        segs.push(`L ${pInX.toFixed(2)} ${pInY.toFixed(2)}`);
      }
      segs.push(`Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${pOutX.toFixed(2)} ${pOutY.toFixed(2)}`);
    }
    segs.push('Z');
    return segs.join(' ');
  }

  const segs: string[] = [`M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    const r = Math.min(radius, l1 * 0.42, l2 * 0.42);
    if (r < 0.4) {
      segs.push(`L ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`);
      continue;
    }
    const pInX = curr.x + (v1x / Math.max(1e-6, l1)) * r;
    const pInY = curr.y + (v1y / Math.max(1e-6, l1)) * r;
    const pOutX = curr.x + (v2x / Math.max(1e-6, l2)) * r;
    const pOutY = curr.y + (v2y / Math.max(1e-6, l2)) * r;
    segs.push(`L ${pInX.toFixed(2)} ${pInY.toFixed(2)}`);
    segs.push(`Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${pOutX.toFixed(2)} ${pOutY.toFixed(2)}`);
  }
  const last = pts[pts.length - 1];
  segs.push(`L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`);
  return segs.join(' ');
}

/**
 * Slim filled engineering CAD arrowhead matching reference PDF leaders.
 */
const CadFilledArrow: React.FC<{
  tipX: number;
  tipY: number;
  dir: 'up' | 'down' | 'left' | 'right';
  fill: string;
  length?: number;
  halfWidth?: number;
}> = ({ tipX, tipY, dir, fill, length = 5.6, halfWidth = 1.65 }) => {
  let pts = '';
  if (dir === 'down') {
    pts = `${tipX},${tipY} ${tipX - halfWidth},${tipY - length} ${tipX + halfWidth},${tipY - length}`;
  } else if (dir === 'up') {
    pts = `${tipX},${tipY} ${tipX - halfWidth},${tipY + length} ${tipX + halfWidth},${tipY + length}`;
  } else if (dir === 'left') {
    pts = `${tipX},${tipY} ${tipX + length},${tipY - halfWidth} ${tipX + length},${tipY + halfWidth}`;
  } else {
    pts = `${tipX},${tipY} ${tipX - length},${tipY - halfWidth} ${tipX - length},${tipY + halfWidth}`;
  }
  return <polygon points={pts} fill={fill} stroke="none" />;
};

export const CrossSectionViews: React.FC<CrossSectionViewsProps> = ({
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
  const layout = computeDynamicSheetLayout(params);

  // Fixed true 1:25 engineering scale — concrete depth, flange widths, web thickness, and cover visibly scale!
  const s = layout.sectionScale;

  const barStroke = (mark: BarMarkId, fallback = palette.rebar) =>
    selectedBar === mark || hoveredBar === mark ? palette.highlight : fallback;

  const barWidth = (mark: BarMarkId, base = 1.25) =>
    selectedBar === mark || hoveredBar === mark ? base + 1.2 : base;

  const dotRadius = (mark: BarMarkId, dia: number) => {
    const base = Math.max(1.75, Math.min(3.1, dia * 0.155));
    return selectedBar === mark || hoveredBar === mark ? base + 1.1 : base;
  };

  const renderSingleSection = (
    code: 'A' | 'B' | 'C' | 'D',
    xCutMm: number,
    cx: number,
    yTop: number
  ) => {
    const prof = computeCrossSectionAt(params, xCutMm, code);
    const cov = Math.max(3.2, g.clearCover * s);

    const halfTop = (prof.topFlangeWidth / 2) * s;
    const halfWeb = (prof.currentWebThickness / 2) * s;
    const halfBot = (prof.bottomFlangeWidth / 2) * s;
    const halfStdWeb = (g.webThickness / 2) * s;
    const botBaseHalf = prof.isSolidEndBlock ? halfWeb : halfBot;
    const rightOuterHalf = Math.max(halfTop, botBaseHalf);

    const yEdge = yTop + prof.topFlangeEdgeDepth * s;
    const yNeck = yEdge + prof.topFlangeHaunchDepth * s;
    const ySoffit = yTop + prof.totalDepth * s;
    const yBotShoulder = ySoffit - prof.bottomFlangeEdgeDepth * s;
    const yBotStart = yBotShoulder - prof.bottomFlangeHaunchDepth * s;

    const stirrupMark: BarMarkId = code === 'A' || code === 'B' ? 'a3' : code === 'C' ? 'a2' : 'a1';
    const dMark: BarMarkId = code === 'A' || code === 'B' ? 'd3' : code === 'C' ? 'd2' : 'd1';
    const eMark: BarMarkId = code === 'A' || code === 'B' ? 'e3' : code === 'C' ? 'e2' : 'e1';
    const jMark: BarMarkId | null = code === 'A' ? null : code === 'B' ? 'j3' : code === 'C' ? 'j2' : 'j1';
    const kMark: BarMarkId = code === 'A' || code === 'B' ? 'k1a' : 'k1';
    const hasOuterH1 = code === 'A' || code === 'B';

    const stirrupCfg = b[stirrupMark];
    const eProjPx = (b[eMark].projectionHeight ?? 185) * s;
    const yLoopTop = yTop - eProjPx;

    const polyStr = prof.polygonPoints
      .map((pt) => `${(cx + pt.x * s).toFixed(1)},${(yTop + pt.y * s).toFixed(1)}`)
      .join(' ');

    // Top flange clear-cover envelope & true haunch slope
    const xFlangeL = cx - halfTop + cov;
    const xFlangeR = cx + halfTop - cov;
    const yFlangeTop = yTop + cov;
    const yFlangeCorner = yEdge - cov * 0.52;
    const mHaunch = Math.min(
      (yNeck - yEdge) / Math.max(5, halfTop - halfWeb),
      (g.topFlangeHaunchDepth * s) / Math.max(8, halfTop - halfStdWeb)
    );

    // Web stirrup horizontal leg offsets (inner & outer cages)
    const outerHalfX = Math.max(5, halfWeb - cov);
    const innerHalfX = hasOuterH1
      ? Math.min(outerHalfX - 5.5, Math.max(halfStdWeb - cov, outerHalfX * 0.44))
      : outerHalfX;

    const rB1 = dotRadius('b1', b.b1.dia);
    const rC1 = dotRadius('c1', b.c1.dia);
    const rI1 = dotRadius('i1', b.i1.dia);
    const rH1 = dotRadius('h1', b.h1.dia);

    // Vertical downward anchorage half-spacing for e3/e2/e1 crossed haunch legs inside web
    const xAnchorHalf = Math.max(3.0, innerHalfX - rI1 * 2 - 2.3);
    const yAnchorTurn = yFlangeCorner + mHaunch * (halfTop - cov + xAnchorHalf);
    const eHookPx = Math.max(7.5, b[eMark].hookLength * s * 0.62);

    // Top flange b1 bar X positions tucked directly against underside of horizontal dMark bar
    const b1Count = Math.max(2, b.b1.nos);
    const b1Left = xFlangeL + rB1 + 0.9;
    const b1Right = xFlangeR - rB1 - 0.9;
    const b1Xs = Array.from({ length: b1Count }).map(
      (_, i) => b1Left + (i * (b1Right - b1Left)) / (b1Count - 1)
    );
    const yB1Dots = yFlangeTop + rB1 + 0.65;

    // Top flange soffit c1 bar positions resting directly along the upper edge of the sloped haunch bar
    const c1PerSide = Math.max(2, b.c1.nosPerGroup);
    const haunchNormLen = Math.hypot(1, mHaunch);
    const c1PerpUpX = mHaunch / haunchNormLen;
    const c1PerpUpY = -1 / haunchNormLen;
    const c1StartL = xFlangeL + rC1 + 0.9;
    const c1EndL = Math.max(c1StartL + 6, cx - innerHalfX - rC1 - 2.4);
    const c1LeftPts: Pt[] = Array.from({ length: c1PerSide }).map((_, i) => {
      const t = i / (c1PerSide - 1);
      const bx = c1StartL + t * (c1EndL - c1StartL);
      const by = yFlangeCorner + mHaunch * (bx - xFlangeL);
      return {
        x: bx + c1PerpUpX * (rC1 + 0.55),
        y: by + c1PerpUpY * (rC1 + 0.55),
      };
    });
    const c1RightPts: Pt[] = c1LeftPts.map((p) => ({ x: 2 * cx - p.x, y: p.y }));

    // Bottom soffit g1 bar X positions
    const g1Count = Math.max(2, b.g1.nos);
    const rG1 = dotRadius('g1', b.g1.dia);
    const g1Span = Math.max(8, 2 * (botBaseHalf - cov - rG1 - 1.2));
    const g1Xs = Array.from({ length: g1Count }).map(
      (_, i) => cx - g1Span / 2 + (i * g1Span) / (g1Count - 1)
    );

    // Web longitudinal bars: i1 & h1
    const i1Count = Math.max(3, b.i1.nosPerGroup);
    const h1Count = Math.max(3, b.h1.nosPerGroup);
    const webDotTop = Math.max(yNeck + 5.5, yAnchorTurn + 3.2);
    const webDotBot = prof.isSolidEndBlock ? yBotShoulder - 12 : yBotStart - 8;

    const i1Ys = Array.from({ length: i1Count }).map(
      (_, i) => webDotTop + (i * (webDotBot - webDotTop)) / (i1Count - 1)
    );
    const h1Ys = Array.from({ length: h1Count }).map(
      (_, i) => webDotTop + (i * (webDotBot - webDotTop)) / (h1Count - 1)
    );

    // Lower side / bottom bulb longitudinal bars k1a or k1
    const kCount = Math.max(2, b[kMark].nosPerGroup);
    const rK = dotRadius(kMark, b[kMark].dia);
    const kWebCount = prof.isSolidEndBlock ? kCount : Math.min(kCount - 1, Math.max(2, Math.round(kCount * 0.65)));
    const kHaunchCount = kCount - kWebCount;
    const kWebTopY = prof.isSolidEndBlock ? yBotShoulder - 10 : Math.max(webDotBot + rK * 2 + 2.5, yBotStart - 17);
    const kWebBotY = prof.isSolidEndBlock ? ySoffit - cov - 6 : yBotStart - 1.5;
    const kPtsLeft: Pt[] = Array.from({ length: kCount }).map((_, i) => {
      if (prof.isSolidEndBlock || i < kWebCount) {
        const denom = Math.max(1, kWebCount - 1);
        const u = kWebCount === 1 ? 0.5 : i / denom;
        return {
          x: cx - outerHalfX + rK + 0.85,
          y: kWebTopY + u * (kWebBotY - kWebTopY),
        };
      }
      const j = i - kWebCount + 1;
      const v = j / Math.max(1, kHaunchCount);
      return {
        x: cx - (halfWeb - cov) - v * (halfBot - halfWeb - rK - 1.5),
        y: yBotStart + 1.5 + v * (yBotShoulder - yBotStart),
      };
    });
    const kPtsRight: Pt[] = kPtsLeft.map((p) => ({ x: 2 * cx - p.x, y: p.y }));

    const bendR = 3.2;

    return (
      <g key={code} data-section-code={code}>
        {/* Concrete Cross-Section Outline */}
        <polygon
          points={polyStr}
          fill={palette.concreteFill}
          stroke={palette.concrete}
          strokeWidth={1.55}
          data-concrete-section={code}
        />

        {/* Transverse Top Flange Stirrup d3 / d2 / d1 with sloped haunch returns & 135-deg inward hooks */}
        {(() => {
          const xHookL = cx - Math.max(2.5, xAnchorHalf * 0.86);
          const xHookR = cx + Math.max(2.5, xAnchorHalf * 0.86);
          const yHookBase = yFlangeCorner + mHaunch * (xHookL - xFlangeL);
          const dTickLen = Math.max(4.6, Math.min(8.5, b[dMark].hookLength * s * 0.3));
          const dPath = buildRoundedBarPath(
            [
              { x: xHookL + dTickLen * 0.6, y: yHookBase - dTickLen * 0.8 },
              { x: xHookL, y: yHookBase },
              { x: xFlangeL, y: yFlangeCorner },
              { x: xFlangeL, y: yFlangeTop },
              { x: xFlangeR, y: yFlangeTop },
              { x: xFlangeR, y: yFlangeCorner },
              { x: xHookR, y: yHookBase },
              { x: xHookR - dTickLen * 0.6, y: yHookBase - dTickLen * 0.8 },
            ],
            2.4
          );
          return (
            <path
              d={dPath}
              fill="none"
              stroke={barStroke(dMark)}
              strokeWidth={barWidth(dMark, 1.25)}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="cursor-pointer"
              onClick={() => onSelectBar(dMark)}
              onMouseEnter={() => onHoverBar(dMark)}
              onMouseLeave={() => onHoverBar(null)}
            />
          );
        })()}

        {/* Full-Width Projecting Deck Shear Connector Loop e3 / e2 / e1 with X-crossing haunch anchorage */}
        {(() => {
          const ePath = buildRoundedBarPath(
            [
              { x: cx + xAnchorHalf, y: yAnchorTurn + eHookPx },
              { x: cx + xAnchorHalf, y: yAnchorTurn },
              { x: xFlangeL, y: yFlangeCorner },
              { x: xFlangeL, y: yLoopTop },
              { x: xFlangeR, y: yLoopTop },
              { x: xFlangeR, y: yFlangeCorner },
              { x: cx - xAnchorHalf, y: yAnchorTurn },
              { x: cx - xAnchorHalf, y: yAnchorTurn + eHookPx },
            ],
            bendR
          );
          return (
            <path
              d={ePath}
              fill="none"
              stroke={barStroke(eMark)}
              strokeWidth={barWidth(eMark, 1.3)}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="cursor-pointer"
              onClick={() => onSelectBar(eMark)}
              onMouseEnter={() => onHoverBar(eMark)}
              onMouseLeave={() => onHoverBar(null)}
            />
          );
        })()}

        {/* Vertical Web Stirrups: a3, a2, a1 extending full height up to yLoopTop with rounded bends */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectBar(stirrupMark)}
          onMouseEnter={() => onHoverBar(stirrupMark)}
          onMouseLeave={() => onHoverBar(null)}
        >
          {(() => {
            const innerLeft = cx - innerHalfX;
            const innerRight = cx + innerHalfX;
            const innerPath = buildRoundedBarPath(
              [
                { x: innerLeft, y: yLoopTop },
                { x: innerRight, y: yLoopTop },
                { x: innerRight, y: ySoffit - cov },
                { x: innerLeft, y: ySoffit - cov },
              ],
              2.8,
              true
            );
            const outerPath =
              stirrupCfg.legs >= 4
                ? buildRoundedBarPath(
                    [
                      { x: cx - outerHalfX, y: yLoopTop },
                      { x: cx + outerHalfX, y: yLoopTop },
                      { x: cx + outerHalfX, y: ySoffit - cov },
                      { x: cx - outerHalfX, y: ySoffit - cov },
                    ],
                    2.8,
                    true
                  )
                : null;
            const midHalfX = (innerHalfX + outerHalfX) * 0.5;
            const midPath =
              stirrupCfg.legs >= 6
                ? buildRoundedBarPath(
                    [
                      { x: cx - midHalfX, y: yLoopTop },
                      { x: cx + midHalfX, y: yLoopTop },
                      { x: cx + midHalfX, y: ySoffit - cov },
                      { x: cx - midHalfX, y: ySoffit - cov },
                    ],
                    2.8,
                    true
                  )
                : null;

            return (
              <>
                <path
                  d={innerPath}
                  fill="none"
                  stroke={barStroke(stirrupMark)}
                  strokeWidth={barWidth(stirrupMark, 1.3)}
                />
                {outerPath && (
                  <path
                    d={outerPath}
                    fill="none"
                    stroke={barStroke(stirrupMark)}
                    strokeWidth={barWidth(stirrupMark, 1.3)}
                  />
                )}
                {midPath && (
                  <path
                    d={midPath}
                    fill="none"
                    stroke={barStroke(stirrupMark)}
                    strokeWidth={barWidth(stirrupMark, 1.15)}
                  />
                )}
                {/* 135-deg parallel seismic hook ticks on multi-leg stirrup cages (Sections A-A & B-B) */}
                {stirrupCfg.legs >= 4 &&
                  [innerRight, cx + outerHalfX].map((hx, idx) => (
                    <g key={`st-hk-${idx}`} stroke={barStroke(stirrupMark)} strokeWidth={barWidth(stirrupMark, 1.05)}>
                      <line x1={hx - 2.2} y1={yLoopTop + 0.5} x2={hx - 8.2} y2={yLoopTop + 4.4} />
                      <line x1={hx - 0.5} y1={yLoopTop + 3.0} x2={hx - 6.5} y2={yLoopTop + 6.9} />
                    </g>
                  ))}
              </>
            );
          })()}
        </g>

        {/* Bottom Bulb Stirrup j3 / j2 / j1 (X-crossing haunch with smooth rounded bends) */}
        {jMark &&
          (() => {
            const jHookPx = Math.max(9, b[jMark].hookLength * s * 0.72);
            const yBotTurn = yBotStart - 2;
            const jPath = buildRoundedBarPath(
              [
                { x: cx - xAnchorHalf, y: yBotTurn - jHookPx },
                { x: cx - xAnchorHalf, y: yBotTurn },
                { x: cx + halfBot - cov, y: yBotShoulder + cov * 0.45 },
                { x: cx + halfBot - cov, y: ySoffit - cov },
                { x: cx - halfBot + cov, y: ySoffit - cov },
                { x: cx - halfBot + cov, y: yBotShoulder + cov * 0.45 },
                { x: cx + xAnchorHalf, y: yBotTurn },
                { x: cx + xAnchorHalf, y: yBotTurn - jHookPx },
              ],
              bendR
            );
            return (
              <path
                d={jPath}
                fill="none"
                stroke={barStroke(jMark)}
                strokeWidth={barWidth(jMark, 1.3)}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="cursor-pointer"
                onClick={() => onSelectBar(jMark)}
                onMouseEnter={() => onHoverBar(jMark)}
                onMouseLeave={() => onHoverBar(null)}
              />
            );
          })()}

        {/* Longitudinal Rebar Dots: b1, c1, i1, h1, k1a/k1, g1 */}
        {b1Xs.map((bx, idx) => (
          <circle
            key={`b1-${idx}`}
            cx={bx}
            cy={yB1Dots}
            r={rB1}
            fill={barStroke('b1', palette.text)}
            className="cursor-pointer"
            onClick={() => onSelectBar('b1')}
          />
        ))}

        {[...c1LeftPts, ...c1RightPts].map((pt, idx) => (
          <circle
            key={`c1-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={rC1}
            fill={barStroke('c1', palette.text)}
            className="cursor-pointer"
            onClick={() => onSelectBar('c1')}
          />
        ))}

        {i1Ys.map((wy, idx) => (
          <g key={`i1-${idx}`} className="cursor-pointer" onClick={() => onSelectBar('i1')}>
            <circle
              cx={cx - innerHalfX + rI1 + 0.85}
              cy={wy}
              r={rI1}
              fill={barStroke('i1', palette.text)}
            />
            <circle
              cx={cx + innerHalfX - rI1 - 0.85}
              cy={wy}
              r={rI1}
              fill={barStroke('i1', palette.text)}
            />
          </g>
        ))}

        {hasOuterH1 &&
          h1Ys.map((wy, idx) => (
            <g key={`h1-${idx}`} className="cursor-pointer" onClick={() => onSelectBar('h1')}>
              <circle
                cx={cx - outerHalfX + rH1 + 0.85}
                cy={wy}
                r={rH1}
                fill={barStroke('h1', palette.text)}
              />
              <circle
                cx={cx + outerHalfX - rH1 - 0.85}
                cy={wy}
                r={rH1}
                fill={barStroke('h1', palette.text)}
              />
            </g>
          ))}

        {[...kPtsLeft, ...kPtsRight].map((pt, idx) => (
          <circle
            key={`k-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={rK}
            fill={barStroke(kMark, palette.text)}
            className="cursor-pointer"
            onClick={() => onSelectBar(kMark)}
          />
        ))}

        {g1Xs.map((gx, idx) => (
          <circle
            key={`g1-${idx}`}
            cx={gx}
            cy={ySoffit - cov - rG1 - 0.6}
            r={rG1}
            fill={barStroke('g1', palette.text)}
            className="cursor-pointer"
            onClick={() => onSelectBar('g1')}
          />
        ))}

        {/* =============================================================== */}
        {/* CALLOUTS & LEADERS MATCHING REFERENCE PDF                       */}
        {/* =============================================================== */}

        {/* 1. (b1) Top Flange Width Span Arrow Portal */}
        {(() => {
          const yB1Span = yLoopTop - 32;
          const yB1Circle = yLoopTop - 48;
          return (
            <g>
              <BarMarkCircle
                mark="b1"
                cx={cx}
                cy={yB1Circle}
                r={10.5}
                palette={palette}
                selectedBar={selectedBar}
                hoveredBar={hoveredBar}
                onSelectBar={onSelectBar}
                onHoverBar={onHoverBar}
              />
              <line
                x1={cx}
                y1={yB1Circle + 10.5}
                x2={cx}
                y2={yB1Span}
                stroke={palette.dim}
                strokeWidth={0.8}
              />
              <line
                x1={xFlangeL}
                y1={yLoopTop - 1}
                x2={xFlangeL}
                y2={yB1Span - 5}
                stroke={palette.dim}
                strokeWidth={0.75}
              />
              <line
                x1={xFlangeR}
                y1={yLoopTop - 1}
                x2={xFlangeR}
                y2={yB1Span - 5}
                stroke={palette.dim}
                strokeWidth={0.75}
              />
              <line
                x1={xFlangeL}
                y1={yB1Span}
                x2={xFlangeR}
                y2={yB1Span}
                stroke={palette.dim}
                strokeWidth={0.8}
              />
              <CadFilledArrow tipX={xFlangeL} tipY={yB1Span} dir="left" fill={palette.dim} />
              <CadFilledArrow tipX={xFlangeR} tipY={yB1Span} dir="right" fill={palette.dim} />
            </g>
          );
        })()}

        {/* 2. (d3 / d2 / d1) Inside Top Portal with Downward Arrow onto Top Flange Bar + Mini Shape Icon */}
        {(() => {
          const dCircleX = cx - 10;
          const dCircleY = yLoopTop - 17;
          const dCircleR = 9.5;
          const xDArrow = cx - Math.max(16, (halfTop - cov) * 0.56);
          return (
            <g>
              <BarMarkCircle
                mark={dMark}
                cx={dCircleX}
                cy={dCircleY}
                r={dCircleR}
                palette={palette}
                selectedBar={selectedBar}
                hoveredBar={hoveredBar}
                onSelectBar={onSelectBar}
                onHoverBar={onHoverBar}
              />
              <polyline
                points={`${dCircleX - dCircleR},${dCircleY} ${xDArrow},${dCircleY} ${xDArrow},${yFlangeTop}`}
                fill="none"
                stroke={palette.dim}
                strokeWidth={0.8}
              />
              <CadFilledArrow tipX={xDArrow} tipY={yFlangeTop} dir="down" fill={palette.dim} />
              {/* Mini transverse flange stirrup shape diagram to the right of (dMark) */}
              <polyline
                points={`
                  ${cx + 11},${dCircleY + 2.6}
                  ${cx + 2.5},${dCircleY + 0.2}
                  ${cx + 2.5},${dCircleY - 2.4}
                  ${cx + 27},${dCircleY - 2.4}
                  ${cx + 27},${dCircleY + 0.2}
                  ${cx + 18.5},${dCircleY + 2.6}
                `}
                fill="none"
                stroke={barStroke(dMark, palette.dim)}
                strokeWidth={0.85}
              />
            </g>
          );
        })()}

        {/* 3. (e3 / e2 / e1) Right Projecting Loop Callout with Leftward Arrow + Mini X-Haunch Shape Icon */}
        {(() => {
          const eCircleX = cx + rightOuterHalf + 26;
          const eCircleY = yLoopTop + 5.5;
          const eIconCx = eCircleX - 3;
          const eIconTop = yLoopTop + 18.5;
          return (
            <g>
              <BarMarkCircle
                mark={eMark}
                cx={eCircleX}
                cy={eCircleY}
                r={10.5}
                palette={palette}
                selectedBar={selectedBar}
                hoveredBar={hoveredBar}
                onSelectBar={onSelectBar}
                onHoverBar={onHoverBar}
              />
              <line
                x1={xFlangeR}
                y1={eCircleY}
                x2={eCircleX - 10.5}
                y2={eCircleY}
                stroke={palette.dim}
                strokeWidth={0.8}
              />
              <CadFilledArrow tipX={xFlangeR} tipY={eCircleY} dir="left" fill={palette.dim} />
              {/* Mini projecting loop + sloped haunch + anchorage legs icon matching zoomed PDF */}
              <polyline
                points={`
                  ${eIconCx + 1.8},${eIconTop + 13}
                  ${eIconCx + 1.8},${eIconTop + 9.6}
                  ${eIconCx - 11},${eIconTop + 6.2}
                  ${eIconCx - 11},${eIconTop}
                  ${eIconCx + 11},${eIconTop}
                  ${eIconCx + 11},${eIconTop + 6.2}
                  ${eIconCx - 1.8},${eIconTop + 9.6}
                  ${eIconCx - 1.8},${eIconTop + 13}
                `}
                fill="none"
                stroke={barStroke(eMark, palette.dim)}
                strokeWidth={0.8}
              />
            </g>
          );
        })()}

        {/* 4. (c1) / (c1) B/F Sloped Multi-Tick Comb Leader Parallel to Right Top-Flange Soffit */}
        {(() => {
          const vx = Math.max(6, halfTop - halfWeb);
          const vy = yEdge - yNeck; // negative (up-right along soffit)
          const vLen = Math.hypot(vx, vy);
          const ux = vx / vLen;
          const uy = vy / vLen;
          // Outward perpendicular normal pointing down-right out of the sloped soffit
          const nx = -uy;
          const ny = ux;
          const combDist = cov + rC1 + 4.8;
          const tickEnds = c1RightPts.map((pt) => ({
            pt,
            end: {
              x: pt.x + nx * combDist,
              y: pt.y + ny * combDist,
            },
          }));
          // Innermost point is last in c1RightPts, outermost (near flange tip) is index 0
          const innerEnd = tickEnds[tickEnds.length - 1].end;
          const outerBase = tickEnds[0].end;
          const outerShelfStart = {
            x: outerBase.x + ux * 2.5,
            y: outerBase.y + uy * 2.5,
          };
          const c1CircleX = cx + rightOuterHalf + 26;
          const c1CircleY = Math.max(yEdge + 4, outerShelfStart.y);

          return (
            <g>
              {tickEnds.map(({ pt, end }, idx) => (
                <line
                  key={`c1-tick-${idx}`}
                  x1={pt.x}
                  y1={pt.y}
                  x2={end.x}
                  y2={end.y}
                  stroke={palette.dim}
                  strokeWidth={0.72}
                />
              ))}
              <polyline
                points={`
                  ${innerEnd.x.toFixed(2)},${innerEnd.y.toFixed(2)}
                  ${outerShelfStart.x.toFixed(2)},${outerShelfStart.y.toFixed(2)}
                  ${(c1CircleX - 10.5).toFixed(2)},${c1CircleY.toFixed(2)}
                `}
                fill="none"
                stroke={palette.dim}
                strokeWidth={0.8}
              />
              <BarMarkCircle
                mark="c1"
                cx={c1CircleX}
                cy={c1CircleY}
                r={10.5}
                palette={palette}
                selectedBar={selectedBar}
                hoveredBar={hoveredBar}
                onSelectBar={onSelectBar}
                onHoverBar={onHoverBar}
                suffixText={code === 'B' ? 'B/F' : undefined}
              />
            </g>
          );
        })()}

        {/* 5. Left Side Vertical Web Bar Range Lines with Filled Up/Down CAD Arrowheads */}
        {hasOuterH1 ? (
          <>
            {/* Outer face h1 range */}
            <line
              x1={cx - halfTop - 45}
              y1={webDotTop}
              x2={cx - outerHalfX + rH1}
              y2={webDotTop}
              stroke={palette.dim}
              strokeWidth={0.75}
            />
            <line
              x1={cx - halfTop - 45}
              y1={webDotBot}
              x2={cx - outerHalfX + rH1}
              y2={webDotBot}
              stroke={palette.dim}
              strokeWidth={0.75}
            />
            <line
              x1={cx - halfTop - 40}
              y1={webDotTop}
              x2={cx - halfTop - 40}
              y2={webDotBot}
              stroke={palette.dim}
              strokeWidth={0.8}
            />
            <CadFilledArrow tipX={cx - halfTop - 40} tipY={webDotTop} dir="up" fill={palette.dim} />
            <CadFilledArrow tipX={cx - halfTop - 40} tipY={webDotBot} dir="down" fill={palette.dim} />
            <BarMarkCircle
              mark="h1"
              cx={cx - halfTop - 52}
              cy={webDotBot - 18}
              r={10.5}
              palette={palette}
              selectedBar={selectedBar}
              hoveredBar={hoveredBar}
              onSelectBar={onSelectBar}
              onHoverBar={onHoverBar}
            />
            <text
              x={cx - halfTop - 47}
              y={webDotBot - 34}
              fill={barStroke('h1', palette.text)}
              fontSize={9.2}
              fontWeight={600}
              transform={`rotate(-90 ${cx - halfTop - 47} ${webDotBot - 34})`}
            >
              BOTH OUTER FACE
            </text>

            {/* Inner face i1 range */}
            <line
              x1={cx - halfTop - 19}
              y1={webDotTop}
              x2={cx - innerHalfX + rI1}
              y2={webDotTop}
              stroke={palette.dim}
              strokeWidth={0.75}
            />
            <line
              x1={cx - halfTop - 19}
              y1={webDotBot}
              x2={cx - innerHalfX + rI1}
              y2={webDotBot}
              stroke={palette.dim}
              strokeWidth={0.75}
            />
            <line
              x1={cx - halfTop - 15}
              y1={webDotTop}
              x2={cx - halfTop - 15}
              y2={webDotBot}
              stroke={palette.dim}
              strokeWidth={0.8}
            />
            <CadFilledArrow tipX={cx - halfTop - 15} tipY={webDotTop} dir="up" fill={palette.dim} />
            <CadFilledArrow tipX={cx - halfTop - 15} tipY={webDotBot} dir="down" fill={palette.dim} />
            <BarMarkCircle
              mark="i1"
              cx={cx - halfTop - 27}
              cy={webDotBot - 18}
              r={10.5}
              palette={palette}
              selectedBar={selectedBar}
              hoveredBar={hoveredBar}
              onSelectBar={onSelectBar}
              onHoverBar={onHoverBar}
            />
            <text
              x={cx - halfTop - 22}
              y={webDotBot - 34}
              fill={barStroke('i1', palette.text)}
              fontSize={9.2}
              fontWeight={600}
              transform={`rotate(-90 ${cx - halfTop - 22} ${webDotBot - 34})`}
            >
              BOTH INNER FACE
            </text>
          </>
        ) : (
          <>
            <line
              x1={cx - halfTop - 21}
              y1={webDotTop}
              x2={cx - innerHalfX + rI1}
              y2={webDotTop}
              stroke={palette.dim}
              strokeWidth={0.75}
            />
            <line
              x1={cx - halfTop - 21}
              y1={webDotBot}
              x2={cx - innerHalfX + rI1}
              y2={webDotBot}
              stroke={palette.dim}
              strokeWidth={0.75}
            />
            <line
              x1={cx - halfTop - 15}
              y1={webDotTop}
              x2={cx - halfTop - 15}
              y2={webDotBot}
              stroke={palette.dim}
              strokeWidth={0.8}
            />
            <CadFilledArrow tipX={cx - halfTop - 15} tipY={webDotTop} dir="up" fill={palette.dim} />
            <CadFilledArrow tipX={cx - halfTop - 15} tipY={webDotBot} dir="down" fill={palette.dim} />
            <BarMarkCircle
              mark="i1"
              cx={cx - halfTop - 28}
              cy={webDotBot - 22}
              r={10.5}
              palette={palette}
              selectedBar={selectedBar}
              hoveredBar={hoveredBar}
              onSelectBar={onSelectBar}
              onHoverBar={onHoverBar}
            />
            <text
              x={cx - halfTop - 24}
              y={webDotBot - 38}
              fill={barStroke('i1', palette.text)}
              fontSize={9.4}
              fontWeight={600}
              transform={`rotate(-90 ${cx - halfTop - 24} ${webDotBot - 38})`}
            >
              BOTH FACE
            </text>
          </>
        )}

        {/* 6. Right Side Vertical Stirrup Callout: (a3 / a2 / a1) with sloped leg-span indicators */}
        {(() => {
          const yMid = (webDotTop + webDotBot) / 2 + 22;
          const yLeader = yMid + 22;
          const aCircleX = cx + rightOuterHalf + 26;
          return (
            <g>
              <BarMarkCircle
                mark={stirrupMark}
                cx={aCircleX}
                cy={yLeader}
                r={11}
                palette={palette}
                selectedBar={selectedBar}
                hoveredBar={hoveredBar}
                onSelectBar={onSelectBar}
                onHoverBar={onHoverBar}
              />
              {/* Inner 2-leg sloped indicator + chevron ticks */}
              <line
                x1={cx - innerHalfX}
                y1={yMid + 8}
                x2={cx + innerHalfX}
                y2={yMid + 2}
                stroke={palette.dim}
                strokeWidth={0.78}
              />
              <polyline
                points={`${cx - innerHalfX + 4},${yMid + 4.8} ${cx - innerHalfX},${yMid + 8} ${cx - innerHalfX + 4.4},${yMid + 9.6}`}
                fill="none"
                stroke={palette.dim}
                strokeWidth={0.75}
              />
              <polyline
                points={`${cx + innerHalfX - 4.4},${yMid + 0.4} ${cx + innerHalfX},${yMid + 2} ${cx + innerHalfX - 4},${yMid + 5.2}`}
                fill="none"
                stroke={palette.dim}
                strokeWidth={0.75}
              />
              <circle cx={cx} cy={yMid + 5} r={1.1} fill={palette.dim} />
              <polyline
                points={`${cx},${yMid + 5} ${cx},${yLeader} ${aCircleX - 11},${yLeader}`}
                fill="none"
                stroke={palette.dim}
                strokeWidth={0.8}
              />
              {/* Outer 4-leg sloped indicator in A-A & B-B */}
              {stirrupCfg.legs >= 4 && (
                <>
                  <line
                    x1={cx - outerHalfX}
                    y1={yMid - 4}
                    x2={cx + outerHalfX}
                    y2={yMid - 14}
                    stroke={palette.dim}
                    strokeWidth={0.78}
                  />
                  <polyline
                    points={`${cx - outerHalfX + 5},${yMid - 8} ${cx - outerHalfX},${yMid - 4} ${cx - outerHalfX + 5.4},${yMid - 2}`}
                    fill="none"
                    stroke={palette.dim}
                    strokeWidth={0.75}
                  />
                  <polyline
                    points={`${cx + outerHalfX - 5.4},${yMid - 16} ${cx + outerHalfX},${yMid - 14} ${cx + outerHalfX - 5},${yMid - 10}`}
                    fill="none"
                    stroke={palette.dim}
                    strokeWidth={0.75}
                  />
                  <line
                    x1={cx + (innerHalfX + outerHalfX) * 0.5}
                    y1={yMid - 11}
                    x2={cx + (innerHalfX + outerHalfX) * 0.5}
                    y2={yLeader}
                    stroke={palette.dim}
                    strokeWidth={0.75}
                  />
                </>
              )}
            </g>
          );
        })()}

        {/* 7. Lower Side Callouts: (k1a) or (k1) B/F Comb */}
        {(() => {
          const kCombX = cx + rightOuterHalf + 8;
          const kCircleX = cx + rightOuterHalf + 26;
          const kMidY = (kPtsRight[0].y + kPtsRight[kPtsRight.length - 1].y) * 0.5;
          return (
            <g>
              <BarMarkCircle
                mark={kMark}
                cx={kCircleX}
                cy={kMidY}
                r={11}
                palette={palette}
                selectedBar={selectedBar}
                hoveredBar={hoveredBar}
                onSelectBar={onSelectBar}
                onHoverBar={onHoverBar}
                suffixText={code !== 'A' ? 'B/F' : undefined}
              />
              {kPtsRight.map((pt, idx) => (
                <line
                  key={`kr-tick-${idx}`}
                  x1={pt.x}
                  y1={pt.y}
                  x2={kCombX}
                  y2={pt.y}
                  stroke={palette.dim}
                  strokeWidth={0.68}
                />
              ))}
              <line
                x1={kCombX}
                y1={kPtsRight[0].y}
                x2={kCombX}
                y2={kPtsRight[kPtsRight.length - 1].y}
                stroke={palette.dim}
                strokeWidth={0.8}
              />
              <line
                x1={kCombX}
                y1={kMidY}
                x2={kCircleX - 11}
                y2={kMidY}
                stroke={palette.dim}
                strokeWidth={0.8}
              />
            </g>
          );
        })()}

        {/* In Section A-A, also show left-side k1a comb callout */}
        {code === 'A' &&
          (() => {
            const kCombLX = cx - halfTop - 8;
            const kCircleLX = cx - halfTop - 26;
            const kMidLY = (kPtsLeft[0].y + kPtsLeft[kPtsLeft.length - 1].y) * 0.5;
            return (
              <g>
                <BarMarkCircle
                  mark="k1a"
                  cx={kCircleLX}
                  cy={kMidLY}
                  r={11}
                  palette={palette}
                  selectedBar={selectedBar}
                  hoveredBar={hoveredBar}
                  onSelectBar={onSelectBar}
                  onHoverBar={onHoverBar}
                />
                {kPtsLeft.map((pt, idx) => (
                  <line
                    key={`kl-tick-${idx}`}
                    x1={pt.x}
                    y1={pt.y}
                    x2={kCombLX}
                    y2={pt.y}
                    stroke={palette.dim}
                    strokeWidth={0.68}
                  />
                ))}
                <line
                  x1={kCombLX}
                  y1={kPtsLeft[0].y}
                  x2={kCombLX}
                  y2={kPtsLeft[kPtsLeft.length - 1].y}
                  stroke={palette.dim}
                  strokeWidth={0.8}
                />
                <line
                  x1={kCircleLX + 11}
                  y1={kMidLY}
                  x2={kCombLX}
                  y2={kMidLY}
                  stroke={palette.dim}
                  strokeWidth={0.8}
                />
              </g>
            );
          })()}

        {/* 8. Bottom-left Bulb Stirrup Callout: (j3 / j2 / j1) with Rightward Filled CAD Arrowhead */}
        {jMark && (
          <>
            <BarMarkCircle
              mark={jMark}
              cx={cx - halfTop - 24}
              cy={ySoffit - 13}
              r={11}
              palette={palette}
              selectedBar={selectedBar}
              hoveredBar={hoveredBar}
              onSelectBar={onSelectBar}
              onHoverBar={onHoverBar}
            />
            <line
              x1={cx - halfTop - 13}
              y1={ySoffit - 13}
              x2={cx - halfBot + cov}
              y2={ySoffit - 13}
              stroke={palette.dim}
              strokeWidth={0.82}
            />
            <CadFilledArrow tipX={cx - halfBot + cov} tipY={ySoffit - 13} dir="right" fill={palette.dim} />
          </>
        )}

        {/* 9. Bottom Soffit Comb Leader: (g1) */}
        {g1Xs.map((gx, idx) => (
          <line
            key={`g1-tick-${idx}`}
            x1={gx}
            y1={ySoffit - cov - rG1}
            x2={gx}
            y2={ySoffit + 20}
            stroke={palette.dim}
            strokeWidth={0.75}
          />
        ))}
        <line
          x1={g1Xs[0]}
          y1={ySoffit + 20}
          x2={cx + rightOuterHalf + 15}
          y2={ySoffit + 20}
          stroke={palette.dim}
          strokeWidth={0.82}
        />
        <BarMarkCircle
          mark="g1"
          cx={cx + rightOuterHalf + 26}
          cy={ySoffit + 20}
          r={11}
          palette={palette}
          selectedBar={selectedBar}
          hoveredBar={hoveredBar}
          onSelectBar={onSelectBar}
          onHoverBar={onHoverBar}
        />

        {/* Live Concrete Cross-Section Size Dimensions (cleanly separated above/outside callouts) */}
        {showDimensions && (
          <>
            <DimHorizontal
              x1={cx - halfTop}
              x2={cx + halfTop}
              y={yLoopTop - 68}
              extFromY1={yLoopTop - 40}
              extFromY2={yLoopTop - 40}
              label={`${prof.topFlangeWidth}`}
              palette={palette}
              fontSize={9.2}
            />
            <DimVertical
              x={cx + rightOuterHalf + 74}
              y1={yTop}
              y2={ySoffit}
              extFromX1={cx + rightOuterHalf + 44}
              extFromX2={cx + rightOuterHalf + 56}
              label={`${prof.totalDepth}`}
              palette={palette}
              fontSize={9.2}
            />
            <DimHorizontal
              x1={cx - halfWeb}
              x2={cx + halfWeb}
              y={(webDotTop + webDotBot) / 2 - 22}
              label={`${Math.round(prof.currentWebThickness)}`}
              palette={palette}
              fontSize={8.5}
            />
            <DimHorizontal
              x1={cx - botBaseHalf}
              x2={cx + botBaseHalf}
              y={ySoffit + 42}
              extFromY1={ySoffit + 24}
              extFromY2={ySoffit + 24}
              label={`${Math.round(prof.isSolidEndBlock ? prof.currentWebThickness : prof.bottomFlangeWidth)}`}
              palette={palette}
              fontSize={9.2}
            />
          </>
        )}

        {/* Section Title */}
        <UnderlinedViewTitle
          cx={cx}
          y={ySoffit + (showDimensions ? 70 : 62)}
          lines={[`SECTION ${code}-${code}`]}
          scaleText="(SCALE 1:25)"
          palette={palette}
        />
      </g>
    );
  };

  return (
    <g>
      {renderSingleSection('A', g.sectionAX, layout.xSecCol1, layout.ySecRow1Top)}
      {renderSingleSection('B', g.sectionBX, layout.xSecCol2, layout.ySecRow1Top)}
      {renderSingleSection('C', g.sectionCX, layout.xSecCol1, layout.ySecRow2Top)}
      {renderSingleSection('D', g.sectionDX, layout.xSecCol2, layout.ySecRow2Top)}
    </g>
  );
};
