import React from 'react';
import {
  BearingGroupForces,
  BridgeProjectSuite,
  computeBridgeDerivedMetrics,
} from '../../../model/bridgeSuiteParams';
import { TitleBlockConfig } from '../../../model/girderParams';
import {
  CadPalette,
  DimHorizontal,
  DimVertical,
  SymmetryLine,
  UnderlinedViewTitle,
} from '../CadPrimitives';
import {
  buildEndBlockPolygon,
  buildIGirderPolygon,
  CadBreakLine,
  CadLeaderCallout,
  CadSectionCutFlag,
  SheetReinfScheduleTable,
  SuiteBarCircle,
  SuiteSheetFrame,
} from './SuiteSharedSvg';

interface PrestressSheetProps {
  suite: BridgeProjectSuite;
  titleBlock: TitleBlockConfig;
  palette: CadPalette;
  showDimensions: boolean;
  selectedMark: string | null;
  hoveredMark: string | null;
  onSelectMark: (mark: string) => void;
  onHoverMark: (mark: string | null) => void;
}

/**
 * SHEET 08: CABLE PROFILE FOR PSC BEAM SUPER STRUCTURE (CABLE PROFILE SH-1)
 * Elevation Profile, Plan Profile, End View & Midspan Section, Cable Support Detail,
 * Complete 21-Station Coordinate Table, Elongation & Jacking Force Table, Stressing Sequence, Legend & Notes
 */
export const CableProfileSh1Svg: React.FC<PrestressSheetProps> = ({
  suite,
  titleBlock,
  palette,
  showDimensions,
}) => {
  const c = suite.common;
  const cp = suite.cableProfile;
  const halfLen = c.girderLength / 2;

  const xLeft = 232;
  const elevW = 975;
  const sX = elevW / Math.max(8000, halfLen);
  const yElevTop = 195;
  const elevH = 215;
  const sY = elevH / Math.max(1200, c.girderDepth);
  const yElevBot = yElevTop + elevH;

  const xBrg = xLeft + c.bearingToGirderEnd * sX;
  const xExp = xLeft - (c.bearingToExpJoint - c.bearingToGirderEnd) * sX;
  const xEndBlk = xBrg + c.endBlockLength * sX;
  const xFlareEnd = xEndBlk + c.flareLength * sX;

  const yPlanMid = 574;
  const sZ = 0.088;

  const cableColors = ['#1D4ED8', '#0284C7', '#0F766E', '#B45309', '#9333EA', '#DC2626'];

  // Distinct end elevations for spacing chain (bottom -> 250 -> 1050 -> 1400 -> 1750 -> 2100 -> 2800)
  const uniqueEndYs = Array.from(new Set(cp.cables.map((cb) => cb.yEnd))).sort((a, b) => a - b);

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="CABLE PROFILE FOR PSC BEAM SUPER STRUCTURE"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m · ${c.cableType})`}
    >
      {/* TOP LEFT: CABLE PROFILE IN ELEVATION (SCALE 1:50) */}
      <g>
        {/* Deck slab top */}
        <rect
          x={xExp}
          y={yElevTop - 16}
          width={xLeft + elevW - xExp}
          height={16}
          fill={palette.concreteFill}
          stroke={palette.concrete}
          strokeWidth={1.15}
        />
        {/* Main Girder Elevation Body */}
        <rect
          x={xLeft}
          y={yElevTop}
          width={elevW}
          height={elevH}
          fill={palette.bg}
          stroke={palette.concrete}
          strokeWidth={1.6}
        />
        {/* End Cross Girder diaphragm zone */}
        <rect
          x={xBrg - (c.endCrossGirderThick * sX) / 2}
          y={yElevTop}
          width={Math.max(16, c.endCrossGirderThick * sX)}
          height={elevH - 12}
          fill={palette.concreteFill}
          stroke={palette.concrete}
          strokeWidth={1.0}
        />
        {/* Bearing & Pedestal under xBrg */}
        <rect x={xBrg - 11} y={yElevBot} width={22} height={6} fill={palette.concrete} />
        <rect
          x={xBrg - 18}
          y={yElevBot + 6}
          width={36}
          height={10}
          fill={palette.concreteFill}
          stroke={palette.concrete}
          strokeWidth={1.0}
        />
        {/* End-block & web flare lines + top/bottom flange haunch polylines */}
        <line x1={xEndBlk} y1={yElevTop} x2={xEndBlk} y2={yElevBot} stroke={palette.concrete} strokeWidth={0.9} />
        <line
          x1={xFlareEnd}
          y1={yElevTop + (c.topFlangeEdgeDepth + c.topFlangeHaunchDepth) * sY}
          x2={xFlareEnd}
          y2={yElevBot - (c.bottomFlangeEdgeDepth + c.bottomFlangeHaunchDepth) * sY}
          stroke={palette.concrete}
          strokeWidth={0.9}
        />
        <polyline
          points={`${xEndBlk},${yElevTop + c.topFlangeEdgeDepth * sY} ${xFlareEnd},${yElevTop + (c.topFlangeEdgeDepth + c.topFlangeHaunchDepth) * sY} ${xLeft + elevW},${yElevTop + (c.topFlangeEdgeDepth + c.topFlangeHaunchDepth) * sY}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={0.85}
        />
        <polyline
          points={`${xEndBlk},${yElevBot - c.bottomFlangeEdgeDepth * sY} ${xFlareEnd},${yElevBot - (c.bottomFlangeEdgeDepth + c.bottomFlangeHaunchDepth) * sY} ${xLeft + elevW},${yElevBot - (c.bottomFlangeEdgeDepth + c.bottomFlangeHaunchDepth) * sY}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={0.85}
        />

        {/* Centerlines for Expansion Gap & Bearing */}
        <line x1={xExp} y1={yElevTop - 44} x2={xExp} y2={yElevTop + 8} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="8 3 2 3" />
        <line x1={xBrg} y1={yElevTop - 44} x2={xBrg} y2={yElevBot + 20} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="10 3 2 3" />
        <CadLeaderCallout
          targetX={xExp}
          targetY={yElevTop - 36}
          elbowX={xExp - 18}
          elbowY={yElevTop - 56}
          shelfEndX={xExp - 32}
          lines={['℄ EXP. GAP']}
          palette={palette}
          fontSize={8.2}
        />
        <CadLeaderCallout
          targetX={xBrg}
          targetY={yElevTop - 36}
          elbowX={xBrg + 16}
          elbowY={yElevTop - 58}
          shelfEndX={xBrg + 30}
          lines={['℄ OF BRG.']}
          palette={palette}
          fontSize={8.2}
        />

        {/* Vertical station gridlines */}
        {[21550, 18950, 16950, 14950, 12950, 10950, 8950, 6950, 4950, 2950].map((stX) => {
          const px = xLeft + elevW - stX * sX;
          if (px < xBrg + 26 || px > xLeft + elevW - 6) return null;
          return (
            <g key={stX}>
              <line x1={px} y1={yElevTop - 28} x2={px} y2={yElevBot + 6} stroke={palette.dim} strokeWidth={0.45} strokeDasharray="4 3" />
              <text x={px} y={yElevTop - 32} textAnchor="middle" fill={palette.mutedText} fontSize={7.4} fontFamily="JetBrains Mono, monospace">
                {stX}
              </text>
            </g>
          );
        })}

        {/* 6 Parabolic Cable Tendons in Elevation — Non-overlapping square tags & interior emergence angles */}
        {cp.cables.map((cab, idx) => {
          const pts = cp.xStations
            .map((xMm, sIdx) => {
              const px = xLeft + elevW - Math.min(halfLen, xMm) * sX;
              const yVal = cab.yStations[sIdx] ?? cab.yMid;
              const py = yElevBot - yVal * sY;
              return `${px.toFixed(1)},${py.toFixed(1)}`;
            })
            .join(' ');
          const stroke = cableColors[idx % cableColors.length];
          const yStart = yElevBot - cab.yEnd * sY;

          // Separate Cable 1 & Cable 2 square end boxes horizontally since both share yEnd = 250mm
          const isTwinFirst = cab.cableNo === 1;
          const tagCx = isTwinFirst ? xLeft - 42 : xLeft - 21;
          const showAngle = cab.cableNo !== 2; // Cable 1 & 2 share 0.380° at yEnd=250
          const curveStationIdx = Math.min(cp.xStations.length - 2, 3 + idx * 2);
          const curveX = xLeft + elevW - cp.xStations[curveStationIdx] * sX;
          const curveY = yElevBot - (cab.yStations[curveStationIdx] ?? cab.yMid) * sY;

          return (
            <g key={cab.cableNo}>
              <polyline points={pts} fill="none" stroke={stroke} strokeWidth={1.55} />
              {/* Tick from girder end to square end tag */}
              <line x1={tagCx + 8} y1={yStart} x2={xLeft} y2={yStart} stroke={stroke} strokeWidth={0.9} />
              <rect
                x={tagCx - 8}
                y={yStart - 8}
                width={16}
                height={16}
                rx={1.5}
                fill={palette.bg}
                stroke={stroke}
                strokeWidth={1.25}
              />
              <text
                x={tagCx}
                y={yStart + 3.1}
                textAnchor="middle"
                fill={stroke}
                fontSize={8.4}
                fontWeight={800}
                fontFamily="JetBrains Mono, monospace"
              >
                {cab.cableNo}
              </text>

              {/* Emergence angle placed cleanly inside beam to the right of end diaphragm */}
              {showAngle && (
                <g>
                  <line
                    x1={xBrg + 16}
                    y1={yStart}
                    x2={xBrg + 56}
                    y2={yStart}
                    stroke={palette.dim}
                    strokeWidth={0.55}
                    strokeDasharray="2 2"
                  />
                  <text
                    x={xBrg + 60}
                    y={yStart - 2.5}
                    fill={palette.text}
                    fontSize={7.7}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {cab.emergenceAngleDeg.toFixed(3)}°
                  </text>
                </g>
              )}

              {/* Start/End of Elevation Curve symbol (▽) */}
              <polygon
                points={`${curveX.toFixed(1)},${(curveY + 2).toFixed(1)} ${(curveX - 4).toFixed(1)},${(curveY - 6).toFixed(1)} ${(curveX + 4).toFixed(1)},${(curveY - 6).toFixed(1)}`}
                fill={palette.bg}
                stroke={stroke}
                strokeWidth={1.0}
              />
            </g>
          );
        })}

        <SymmetryLine x={xLeft + elevW} yTop={yElevTop - 22} yBottom={yElevBot + 6} palette={palette} />

        {showDimensions && (
          <>
            {/* Left Vertical Cable End Spacing Chain */}
            {uniqueEndYs.map((yVal, i) => {
              const prevYVal = i === 0 ? 0 : uniqueEndYs[i - 1];
              const py1 = yElevBot - yVal * sY;
              const py2 = yElevBot - prevYVal * sY;
              return (
                <DimVertical
                  key={yVal}
                  x={xLeft - 78}
                  y1={py1}
                  y2={py2}
                  extFromX1={xLeft - 52}
                  extFromX2={xLeft - 52}
                  label={`${yVal - prevYVal}`}
                  palette={palette}
                  fontSize={7.8}
                />
              );
            })}
            {uniqueEndYs.length > 0 && (
              <DimVertical
                x={xLeft - 78}
                y1={yElevTop}
                y2={yElevBot - uniqueEndYs[uniqueEndYs.length - 1] * sY}
                extFromX1={xLeft}
                extFromX2={xLeft - 52}
                label={`${c.girderDepth - uniqueEndYs[uniqueEndYs.length - 1]}`}
                palette={palette}
                fontSize={7.8}
              />
            )}
            <DimVertical
              x={xLeft - 122}
              y1={yElevTop}
              y2={yElevBot}
              extFromX1={xLeft}
              extFromX2={xLeft}
              label={`${c.girderDepth}`}
              palette={palette}
              fontSize={9.6}
            />
            {/* Bottom-left end block dimensions */}
            <DimHorizontal
              x1={xLeft}
              x2={xBrg}
              y={yElevBot + 28}
              extFromY1={yElevBot}
              extFromY2={yElevBot}
              label={`${c.bearingToGirderEnd}`}
              palette={palette}
              fontSize={8.2}
            />
            <DimHorizontal
              x1={xBrg}
              x2={xEndBlk}
              y={yElevBot + 28}
              extFromY1={yElevBot}
              extFromY2={yElevBot}
              label={`${c.endBlockLength}`}
              palette={palette}
              fontSize={8.4}
            />
            <DimHorizontal
              x1={xEndBlk}
              x2={xFlareEnd}
              y={yElevBot + 28}
              extFromY1={yElevBot}
              extFromY2={yElevBot}
              label={`${c.flareLength}`}
              palette={palette}
              fontSize={8.4}
            />
          </>
        )}
        <UnderlinedViewTitle
          cx={xLeft + elevW / 2}
          y={yElevBot + 62}
          lines={['CABLE PROFILE IN ELEVATION']}
          scaleText="(SCALE 1:50)"
          palette={palette}
        />
      </g>

      {/* MIDDLE LEFT: CABLE PROFILE IN PLAN (SCALE 1:50) */}
      <g>
        {(() => {
          const halfTopFlange = (c.topFlangeWidth * sZ) / 2;
          const halfEndBlk = (c.endBlockWidth * sZ) / 2;
          const halfWeb = (c.webThickness * sZ) / 2;
          const diapHalfW = Math.max(8, (c.endCrossGirderThick * sX) / 2);
          return (
            <g>
              {/* End Cross Girder transverse stubs + break lines */}
              <rect
                x={xBrg - diapHalfW}
                y={yPlanMid - halfTopFlange - 18}
                width={diapHalfW * 2}
                height={18}
                fill={palette.concreteFill}
                stroke={palette.concrete}
                strokeWidth={0.95}
              />
              <rect
                x={xBrg - diapHalfW}
                y={yPlanMid + halfTopFlange}
                width={diapHalfW * 2}
                height={18}
                fill={palette.concreteFill}
                stroke={palette.concrete}
                strokeWidth={0.95}
              />
              <CadBreakLine
                x1={xBrg - diapHalfW - 3}
                y1={yPlanMid - halfTopFlange - 18}
                x2={xBrg + diapHalfW + 3}
                y2={yPlanMid - halfTopFlange - 18}
                palette={palette}
                zigSize={3.5}
              />
              <CadBreakLine
                x1={xBrg - diapHalfW - 3}
                y1={yPlanMid + halfTopFlange + 18}
                x2={xBrg + diapHalfW + 3}
                y2={yPlanMid + halfTopFlange + 18}
                palette={palette}
                zigSize={3.5}
              />

              {/* Outer Top Flange Plan Outline */}
              <rect
                x={xLeft}
                y={yPlanMid - halfTopFlange}
                width={elevW}
                height={halfTopFlange * 2}
                fill={palette.bg}
                stroke={palette.concrete}
                strokeWidth={1.45}
              />
              {/* Dashed Web & End-Block Flare Taper Lines in Plan */}
              <polyline
                points={`${xLeft},${yPlanMid - halfEndBlk} ${xEndBlk},${yPlanMid - halfEndBlk} ${xFlareEnd},${yPlanMid - halfWeb} ${xLeft + elevW},${yPlanMid - halfWeb}`}
                fill="none"
                stroke={palette.concrete}
                strokeWidth={0.95}
                strokeDasharray="6 3"
              />
              <polyline
                points={`${xLeft},${yPlanMid + halfEndBlk} ${xEndBlk},${yPlanMid + halfEndBlk} ${xFlareEnd},${yPlanMid + halfWeb} ${xLeft + elevW},${yPlanMid + halfWeb}`}
                fill="none"
                stroke={palette.concrete}
                strokeWidth={0.95}
                strokeDasharray="6 3"
              />
              <line x1={xBrg} y1={yPlanMid - halfTopFlange - 24} x2={xBrg} y2={yPlanMid + halfTopFlange + 24} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="9 3 2 3" />
              <line x1={xLeft - 8} y1={yPlanMid} x2={xLeft + elevW} y2={yPlanMid} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="10 4 2 4" />

              {/* Plan cable polylines (Cable 1 +Z, Cable 2 -Z, Cables 3–6 at Z=0) */}
              {cp.cables.map((cab, idx) => {
                const pts = cp.xStations
                  .map((xMm, sIdx) => {
                    const px = xLeft + elevW - Math.min(halfLen, xMm) * sX;
                    const zVal = cab.zStations[sIdx] ?? cab.zMid;
                    const py = yPlanMid - zVal * sZ;
                    return `${px.toFixed(1)},${py.toFixed(1)}`;
                  })
                  .join(' ');
                const stroke = cableColors[idx % cableColors.length];
                return <polyline key={cab.cableNo} points={pts} fill="none" stroke={stroke} strokeWidth={1.55} />;
              })}

              {/* Plan Curve Diamond Symbols (◇) on Cable 1 & Cable 2 */}
              {[
                { x: xFlareEnd + 42, y: yPlanMid - (cp.cables[0]?.zMid ?? 0) * sZ, col: cableColors[0] },
                { x: xFlareEnd + 42, y: yPlanMid - (cp.cables[1]?.zMid ?? 0) * sZ, col: cableColors[1] },
              ].map((dm, i) => (
                <polygon
                  key={i}
                  points={`${dm.x},${dm.y - 4.5} ${dm.x + 4.5},${dm.y} ${dm.x},${dm.y + 4.5} ${dm.x - 4.5},${dm.y}`}
                  fill={palette.bg}
                  stroke={dm.col}
                  strokeWidth={1.0}
                />
              ))}

              {/* Left Plan Cable Square Tags */}
              {[
                { lbl: '1', py: yPlanMid - 200 * sZ, col: cableColors[0] },
                { lbl: '3-6', py: yPlanMid, col: cableColors[2] },
                { lbl: '2', py: yPlanMid + 200 * sZ, col: cableColors[1] },
              ].map((tg) => (
                <g key={tg.lbl}>
                  <line x1={xLeft - 14} y1={tg.py} x2={xLeft} y2={tg.py} stroke={tg.col} strokeWidth={0.9} />
                  <rect
                    x={xLeft - 38}
                    y={tg.py - 7.5}
                    width={24}
                    height={15}
                    rx={1.5}
                    fill={palette.bg}
                    stroke={tg.col}
                    strokeWidth={1.2}
                  />
                  <text
                    x={xLeft - 26}
                    y={tg.py + 3}
                    textAnchor="middle"
                    fill={tg.col}
                    fontSize={7.8}
                    fontWeight={800}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tg.lbl}
                  </text>
                </g>
              ))}

              {showDimensions && (
                <>
                  <DimVertical
                    x={xLeft - 78}
                    y1={yPlanMid - 200 * sZ}
                    y2={yPlanMid}
                    extFromX1={xLeft - 38}
                    extFromX2={xLeft - 38}
                    label="200"
                    palette={palette}
                    fontSize={7.8}
                  />
                  <DimVertical
                    x={xLeft - 78}
                    y1={yPlanMid}
                    y2={yPlanMid + 200 * sZ}
                    extFromX1={xLeft - 38}
                    extFromX2={xLeft - 38}
                    label="200"
                    palette={palette}
                    fontSize={7.8}
                  />
                  <DimVertical
                    x={xLeft - 122}
                    y1={yPlanMid - halfTopFlange}
                    y2={yPlanMid + halfTopFlange}
                    extFromX1={xLeft}
                    extFromX2={xLeft}
                    label={`${c.topFlangeWidth}`}
                    palette={palette}
                    fontSize={9}
                  />
                </>
              )}
            </g>
          );
        })()}
        <SymmetryLine x={xLeft + elevW} yTop={yPlanMid - 54} yBottom={yPlanMid + 54} palette={palette} />
        <UnderlinedViewTitle
          cx={xLeft + elevW / 2}
          y={yPlanMid + 84}
          lines={['CABLE PROFILE IN PLAN']}
          scaleText="(SCALE 1:50)"
          palette={palette}
        />
      </g>

      {/* TOP CENTER-RIGHT: END VIEW OF BEAM & SECTION AT MID SPAN (SCALE 1:40) */}
      <g transform="translate(1258, 108)">
        {(() => {
          const sSec = 0.112;
          const secH = c.girderDepth * sSec;
          const cxEnd = 96;
          const cxMid = 326;
          const halfTop = (c.topFlangeWidth * sSec) / 2;
          const halfEnd = (c.endBlockWidth * sSec) / 2;
          const halfBot = (c.bottomFlangeWidth * sSec) / 2;
          return (
            <g>
              {/* End View of Beam */}
              <polygon
                points={buildEndBlockPolygon(cxEnd, 0, c, sSec)}
                fill={palette.bg}
                stroke={palette.concrete}
                strokeWidth={1.5}
              />
              <line x1={cxEnd} y1={-12} x2={cxEnd} y2={secH + 12} stroke={palette.dim} strokeWidth={0.65} strokeDasharray="8 3 2 3" />
              {cp.cables.map((cab, idx) => {
                const cx = cxEnd + cab.zEnd * sSec;
                const cy = secH - cab.yEnd * sSec;
                const col = cableColors[idx % cableColors.length];
                const lblX = cab.cableNo === 1 ? cx - 26 : cx + 26;
                return (
                  <g key={cab.cableNo}>
                    <circle cx={cx} cy={cy} r={5} fill={col} />
                    <line x1={cx} y1={cy} x2={lblX - (cab.cableNo === 1 ? -7 : 7)} y2={cy} stroke={col} strokeWidth={0.8} />
                    <circle cx={lblX} cy={cy} r={7.2} fill={palette.bg} stroke={col} strokeWidth={1.05} />
                    <text x={lblX} y={cy + 2.8} textAnchor="middle" fill={col} fontSize={7.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                      {cab.cableNo}
                    </text>
                  </g>
                );
              })}
              {showDimensions && (
                <>
                  <DimHorizontal x1={cxEnd - halfTop} x2={cxEnd + halfTop} y={-20} label={`${c.topFlangeWidth}`} palette={palette} fontSize={8.5} />
                  <DimHorizontal x1={cxEnd - 200 * sSec} x2={cxEnd} y={secH + 18} extFromY1={secH - 250 * sSec} extFromY2={secH} label="200" palette={palette} fontSize={7.6} />
                  <DimHorizontal x1={cxEnd} x2={cxEnd + 200 * sSec} y={secH + 18} extFromY1={secH} extFromY2={secH - 250 * sSec} label="200" palette={palette} fontSize={7.6} />
                  <DimHorizontal x1={cxEnd - halfEnd} x2={cxEnd + halfEnd} y={secH + 38} extFromY1={secH} extFromY2={secH} label={`${c.endBlockWidth}`} palette={palette} fontSize={8.5} />
                  {uniqueEndYs.map((yVal, i) => {
                    const prev = i === 0 ? 0 : uniqueEndYs[i - 1];
                    return (
                      <DimVertical
                        key={yVal}
                        x={cxEnd - halfTop - 22}
                        y1={secH - yVal * sSec}
                        y2={secH - prev * sSec}
                        extFromX1={cxEnd - halfEnd}
                        extFromX2={cxEnd - halfEnd}
                        label={`${yVal - prev}`}
                        palette={palette}
                        fontSize={7.4}
                      />
                    );
                  })}
                </>
              )}
              <UnderlinedViewTitle
                cx={cxEnd}
                y={secH + 68}
                lines={['END VIEW OF BEAM']}
                scaleText="(SCALE 1:40)"
                palette={palette}
              />

              {/* Section at Mid Span */}
              <polygon
                points={buildIGirderPolygon(cxMid, 0, c, sSec)}
                fill={palette.bg}
                stroke={palette.concrete}
                strokeWidth={1.5}
              />
              <line x1={cxMid} y1={-12} x2={cxMid} y2={secH + 12} stroke={palette.dim} strokeWidth={0.65} strokeDasharray="8 3 2 3" />
              {cp.cables.map((cab, idx) => {
                const cx = cxMid + cab.zMid * sSec;
                const cy = secH - cab.yMid * sSec;
                const col = cableColors[idx % cableColors.length];
                const side = cab.zMid < 0 || cab.cableNo === 4 || cab.cableNo === 6 ? -1 : 1;
                const tagX = cxMid + side * (halfBot + 16);
                const tagY = cy - (cab.cableNo === 3 ? 8 : 0);
                return (
                  <g key={cab.cableNo}>
                    <circle cx={cx} cy={cy} r={4.6} fill={col} />
                    <line x1={cx} y1={cy} x2={tagX - side * 7} y2={tagY} stroke={col} strokeWidth={0.75} />
                    <circle cx={tagX} cy={tagY} r={7} fill={palette.bg} stroke={col} strokeWidth={1.0} />
                    <text x={tagX} y={tagY + 2.6} textAnchor="middle" fill={col} fontSize={7.4} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                      {cab.cableNo}
                    </text>
                  </g>
                );
              })}
              {showDimensions && (
                <>
                  <DimHorizontal x1={cxMid - halfTop} x2={cxMid + halfTop} y={-20} label={`${c.topFlangeWidth}`} palette={palette} fontSize={8.5} />
                  <DimHorizontal x1={cxMid - halfBot} x2={cxMid + halfBot} y={secH + 26} extFromY1={secH} extFromY2={secH} label={`${c.bottomFlangeWidth}`} palette={palette} fontSize={8.5} />
                  <DimVertical x={cxMid + halfTop + 34} y1={0} y2={secH} extFromX1={cxMid + halfTop} extFromX2={cxMid + halfBot} label={`${c.girderDepth}`} palette={palette} fontSize={8.5} />
                </>
              )}
              <UnderlinedViewTitle
                cx={cxMid}
                y={secH + 68}
                lines={['SECTION AT MID SPAN']}
                scaleText="(SCALE 1:40)"
                palette={palette}
              />
            </g>
          );
        })()}

        {/* Typical Supporting Arrangement of Cables */}
        <g transform="translate(115, 432)">
          <line x1={26} y1={0} x2={26} y2={102} stroke={palette.rebar} strokeWidth={2.2} />
          <line x1={94} y1={0} x2={94} y2={102} stroke={palette.rebar} strokeWidth={2.2} />
          <line x1={16} y1={70} x2={104} y2={70} stroke={palette.rebar} strokeWidth={2.1} />
          <circle cx={60} cy={54} r={14} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
          <circle cx={60} cy={54} r={11} fill={palette.bg} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="3 2" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={60 + 5.5 * Math.cos((deg * Math.PI) / 180)}
              cy={54 + 5.5 * Math.sin((deg * Math.PI) / 180)}
              r={1.6}
              fill={palette.concrete}
            />
          ))}
          <circle cx={60} cy={54} r={1.7} fill={palette.concrete} />
          {showDimensions && (
            <DimVertical x={-8} y1={18} y2={70} extFromX1={26} extFromX2={16} label="150" palette={palette} fontSize={8} />
          )}
          <CadLeaderCallout
            targetX={94}
            targetY={22}
            elbowX={116}
            elbowY={18}
            shelfEndX={132}
            lines={['STIRRUPS']}
            palette={palette}
            fontSize={8.8}
          />
          <CadLeaderCallout
            targetX={73}
            targetY={49}
            elbowX={116}
            elbowY={46}
            shelfEndX={132}
            lines={['CABLE DUCT']}
            palette={palette}
            fontSize={8.8}
          />
          <CadLeaderCallout
            targetX={98}
            targetY={70}
            elbowX={116}
            elbowY={78}
            shelfEndX={132}
            lines={[`${cp.supportBarDia}Φ @ ${cp.supportBarSpacing} C/C`]}
            palette={palette}
            fontSize={8.8}
            mono
          />
          <UnderlinedViewTitle
            cx={95}
            y={132}
            lines={['CABLE SUPPORT DETAIL']}
            scaleText="(TYPICAL)"
            palette={palette}
          />
        </g>
      </g>

      {/* BOTTOM FULL-WIDTH: COMPLETE 21-STATION CABLE COORDINATE TABLE (x, y, z) */}
      <g transform="translate(54, 726)">
        {(() => {
          const colCableW = 68;
          const colAxisW = 26;
          const colStart = colCableW + colAxisW;
          const numCols = cp.xStations.length;
          const colW = 74.2;
          const tableW = colStart + numCols * colW;
          const rowH = 44;
          const headerH = 26;
          const tableH = headerH + cp.cables.length * rowH;

          return (
            <g>
              <text x={0} y={-8} fill={palette.text} fontSize={11.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
                TABLE 1: CABLE COORDINATES FROM MIDSPAN (ALL {numCols} STATIONS — x, y, z in mm)
              </text>
              <rect x={0} y={0} width={tableW} height={tableH} fill={palette.bg} stroke={palette.border} strokeWidth={1.4} />
              <rect x={0} y={0} width={tableW} height={headerH} fill={palette.concreteFill} stroke={palette.border} strokeWidth={1.0} />
              <text x={colCableW / 2} y={17} textAnchor="middle" fill={palette.text} fontSize={8.6} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
                Cable No.
              </text>
              <line x1={colCableW} y1={0} x2={colCableW} y2={tableH} stroke={palette.border} strokeWidth={0.9} />
              <text x={colCableW + colAxisW / 2} y={17} textAnchor="middle" fill={palette.text} fontSize={8.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                x
              </text>

              {cp.xStations.map((stVal, col) => {
                const x0 = colStart + col * colW;
                return (
                  <g key={col}>
                    <line x1={x0} y1={0} x2={x0} y2={tableH} stroke={palette.border} strokeWidth={0.65} />
                    <text
                      x={x0 + colW / 2}
                      y={17}
                      textAnchor="middle"
                      fill={palette.text}
                      fontSize={8.0}
                      fontWeight={800}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {stVal}
                    </text>
                  </g>
                );
              })}

              {cp.cables.map((cab, cIdx) => {
                const y0 = headerH + cIdx * rowH;
                return (
                  <g key={cab.cableNo}>
                    <line x1={0} y1={y0} x2={tableW} y2={y0} stroke={palette.border} strokeWidth={0.9} />
                    <line x1={colCableW} y1={y0 + rowH / 2} x2={tableW} y2={y0 + rowH / 2} stroke={palette.border} strokeWidth={0.5} />
                    <text
                      x={colCableW / 2}
                      y={y0 + 25}
                      textAnchor="middle"
                      fill={cableColors[cIdx % cableColors.length]}
                      fontSize={8.8}
                      fontWeight={800}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      Cable-{cab.cableNo}
                    </text>
                    <text x={colCableW + colAxisW / 2} y={y0 + 15} textAnchor="middle" fill={palette.text} fontSize={8.4} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                      y
                    </text>
                    <text x={colCableW + colAxisW / 2} y={y0 + 36} textAnchor="middle" fill={palette.mutedText} fontSize={8.4} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                      z
                    </text>
                    {cp.xStations.map((_, col) => {
                      const cx = colStart + col * colW + colW / 2;
                      return (
                        <g key={col}>
                          <text x={cx} y={y0 + 15} textAnchor="middle" fill={palette.text} fontSize={7.8} fontFamily="JetBrains Mono, monospace">
                            {(cab.yStations[col] ?? cab.yMid).toFixed(1)}
                          </text>
                          <text x={cx} y={y0 + 36} textAnchor="middle" fill={palette.mutedText} fontSize={7.8} fontFamily="JetBrains Mono, monospace">
                            {(cab.zStations[col] ?? cab.zMid).toFixed(0)}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          );
        })()}
      </g>

      {/* BOTTOM LEFT 2: ELONGATION & JACKING FORCE TABLE + STRESSING SEQUENCE */}
      <g transform="translate(54, 1068)">
        <text x={0} y={-8} fill={palette.text} fontSize={12} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          TABLE 2: CABLE LENGTH, ELONGATION &amp; JACKING FORCE SCHEDULE
        </text>
        <rect x={0} y={0} width={1180} height={214} fill={palette.bg} stroke={palette.border} strokeWidth={1.4} />
        <rect x={0} y={0} width={1180} height={34} fill={palette.concreteFill} stroke={palette.border} strokeWidth={1.0} />
        {[
          { label: 'Cable No.', x: 0, w: 95 },
          { label: 'Total Length (m)', x: 95, w: 185 },
          { label: 'Elongation / End (mm)', x: 280, w: 220 },
          { label: 'Emergence Angle (°)', x: 500, w: 185 },
          { label: 'No. of Strands', x: 685, w: 175 },
          { label: 'Jacking Force (T)', x: 860, w: 175 },
          { label: 'U.T.S (N/mm²)', x: 1035, w: 145 },
        ].map((col) => (
          <g key={col.label}>
            {col.x > 0 && <line x1={col.x} y1={0} x2={col.x} y2={214} stroke={palette.border} strokeWidth={0.85} />}
            <text x={col.x + col.w / 2} y={21} textAnchor="middle" fill={palette.text} fontSize={9.4} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
              {col.label}
            </text>
          </g>
        ))}
        {cp.cables.map((cab, idx) => {
          const ry = 34 + idx * 30;
          return (
            <g key={cab.cableNo}>
              <line x1={0} y1={ry} x2={1180} y2={ry} stroke={palette.border} strokeWidth={0.75} />
              <text x={47} y={ry + 20} textAnchor="middle" fill={cableColors[idx % cableColors.length]} fontSize={10} fontWeight={800} fontFamily="JetBrains Mono, monospace">{cab.cableNo}</text>
              <text x={187} y={ry + 20} textAnchor="middle" fill={palette.text} fontSize={10} fontFamily="JetBrains Mono, monospace">{cab.totalLengthM.toFixed(3)}</text>
              <text x={390} y={ry + 20} textAnchor="middle" fill={palette.text} fontSize={10} fontFamily="JetBrains Mono, monospace">{cab.elongationMm.toFixed(3)}</text>
              <text x={592} y={ry + 20} textAnchor="middle" fill={palette.text} fontSize={10} fontFamily="JetBrains Mono, monospace">{cab.emergenceAngleDeg.toFixed(3)}</text>
              <text x={772} y={ry + 20} textAnchor="middle" fill={palette.text} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">{cab.strandsLabel}</text>
              <text x={947} y={ry + 20} textAnchor="middle" fill={palette.text} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">{cab.jackingForceT.toFixed(3)}</text>
              <text x={1107} y={ry + 20} textAnchor="middle" fill={palette.text} fontSize={10} fontFamily="JetBrains Mono, monospace">{cab.utsMpa}</text>
            </g>
          );
        })}

        {/* Stressing Sequence below table */}
        <g transform="translate(0, 232)">
          <text x={0} y={14} fill={palette.text} fontSize={11.5} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">STRESSING SEQUENCE :-</text>
          <text x={0} y={36} fill={palette.text} fontSize={9.8} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">1. STRESSING OF CABLE (4), (5) AND (6) SHALL BE DONE AFTER 14 DAYS OF CASTING OR WHEN CUBE STRENGTH IS 45 MPa, WHICHEVER IS LATER.</text>
          <text x={0} y={56} fill={palette.text} fontSize={9.8} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">2. STRESSING OF CABLE (3) SHALL BE DONE AFTER 28 DAYS OF CASTING OR WHEN CUBE STRENGTH IS 50 MPa, WHICHEVER IS LATER.</text>
          <text x={0} y={76} fill={palette.text} fontSize={9.8} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">3. STRESSING OF CABLE (1) &amp; (2) SHALL BE DONE SIMULTANEOUSLY.</text>
        </g>

        {/* CABLE PROFILE LEGEND TABLE (Adjacent to Table 2) */}
        <g transform="translate(1215, 0)">
          <text x={0} y={-8} fill={palette.text} fontSize={12} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
            LEGEND :-
          </text>
          <rect x={0} y={0} width={435} height={214} fill={palette.bg} stroke={palette.border} strokeWidth={1.4} />
          <line x1={82} y1={0} x2={82} y2={214} stroke={palette.border} strokeWidth={0.9} />
          {[
            { kind: 'sq', desc: 'END OF CABLE AT ANCHORAGE FACE' },
            { kind: 'cir', desc: 'CABLE IDENTIFICATION NUMBER' },
            { kind: 'tri', desc: 'START / END OF ELEVATION CURVE' },
            { kind: 'dia', desc: 'START / END OF PLAN CURVE' },
          ].map((lg, idx) => {
            const ry = idx * 53.5;
            const cy = ry + 26.5;
            return (
              <g key={lg.kind}>
                {idx > 0 && <line x1={0} y1={ry} x2={435} y2={ry} stroke={palette.border} strokeWidth={0.75} />}
                {lg.kind === 'sq' && (
                  <g>
                    <rect x={31} y={cy - 10} width={20} height={20} rx={1.5} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.4} />
                    <text x={41} y={cy + 3.5} textAnchor="middle" fill={palette.text} fontSize={9} fontWeight={800} fontFamily="JetBrains Mono, monospace">N</text>
                  </g>
                )}
                {lg.kind === 'cir' && (
                  <g>
                    <circle cx={41} cy={cy} r={10} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.4} />
                    <text x={41} y={cy + 3.5} textAnchor="middle" fill={palette.text} fontSize={9} fontWeight={800} fontFamily="JetBrains Mono, monospace">N</text>
                  </g>
                )}
                {lg.kind === 'tri' && (
                  <polygon points={`41,${cy + 8} 32,${cy - 7} 50,${cy - 7}`} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.4} />
                )}
                {lg.kind === 'dia' && (
                  <polygon points={`41,${cy - 9} 50,${cy} 41,${cy + 9} 32,${cy}`} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.4} />
                )}
                <text x={98} y={cy + 3.8} fill={palette.text} fontSize={9.6} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                  {lg.desc}
                </text>
              </g>
            );
          })}
        </g>
      </g>

      {/* RIGHT COLUMN: PRESTRESSING NOTES (1–9) */}
      <g transform="translate(1735, 76)">
        <text x={0} y={18} fill={palette.text} fontSize={15} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES :-</text>
        {[
          '1. ALL DIMENSIONS IN MILLIMETERS & LEVELS IN METERS.',
          '2. ONLY WRITTEN DIMENSIONS SHALL BE FOLLOWED.',
          `3. CONCRETE GRADE: PSC GIRDER ${c.concreteGradePrecast} · DECK/DIAPHRAGM ${c.concreteGradeCastInSitu}`,
          '4. PRESTRESSING SYSTEM:',
          `   a) ${c.strandDia}mm NOMINAL DIA 7-PLY HT STRANDS (IS 14268-1995)`,
          `   b) HDPE SHEATHING: ${cp.sheathIdMm}mm ID / ${cp.sheathOdMm}mm OD`,
          `   c) ANCHORAGE: ${cp.anchorageType} · SLIP: ${cp.slipMm}mm · μ = ${cp.frictionMu}/RAD`,
          `   d) WOBBLE k = ${cp.wobbleK}/m · AREA = ${cp.strandAreaMm2}mm²`,
          `   e) BREAKING LOAD = ${cp.breakingLoadKn} kN · E = ${(cp.modulusMpa / 1e5).toFixed(2)}×10⁵ MPa`,
          '5. PRESTRESSING OPERATION:',
          `   a) MIN. CURVE RADIUS = ${cp.minCurveRadiusM}m · SUPPORT @ ≤${cp.supportBarSpacing}mm`,
          '   b) CABLE LENGTHS INCLUDE 1000mm EXTRA AT EACH ANCHORAGE.',
          '   c) BALANCE STRANDS OF CABLE (6) STRESSED IF SHORTFALL.',
          '   d) GROUTING IN SAME SEQUENCE AS STRESSING (IRC:18).',
          '   e) EPOXY COAT 2×80 MICRONS + NON-SHRINK MORTAR RECESS.',
          '   f) RECHECK EXTENSIONS 24 HOURS AFTER ANCHORING.',
          '6. REVISED EXT. = EX × (139 × 1.95×10⁵) / (NEW AREA × NEW E).',
          '7. GRIP LENGTH ASSUMED 600mm + 400mm CUTTING ALLOWANCE.',
          '8. ELONGATION TOLERANCE: ±5% OF THEORETICAL VALUE.',
          '9. IF ELONGATION < 0.95×CALC AT 1.05×GAUGE PRESSURE:',
          '   RECALIBRATE GAUGE, CHECK PUMP, CHECK DUCT CLEARANCE.',
        ].map((line, i) => (
          <text key={i} x={0} y={44 + i * 25.5} fill={palette.text} fontSize={9.5} fontWeight={line.match(/^\d\./) ? 700 : 500} fontFamily="Plus Jakarta Sans, sans-serif">
            {line}
          </text>
        ))}
      </g>
    </SuiteSheetFrame>
  );
};

/**
 * SHEET 09: DETAILS OF END BLOCK & ANCHORAGE (CABLE PROFILE SH-2)
 * View at Support (1:15), Section A-A (1:15), Sections B-B & C-C (1:15),
 * Detail of 12Φ Mesh Type 'M1', Detail of 20Φ Spiral (1:7), Schedule (1–5), Bond Lap Table M30–M50
 */
export const EndBlockSh2Svg: React.FC<PrestressSheetProps> = ({
  suite,
  titleBlock,
  palette,
  showDimensions,
  selectedMark,
  hoveredMark,
  onSelectMark,
  onHoverMark,
}) => {
  const c = suite.common;
  const eb = suite.endBlock;
  const cp = suite.cableProfile;
  const barStroke = (m: string) =>
    selectedMark === m || hoveredMark === m ? palette.highlight : palette.rebar;

  // Positioned at y=156 so top bar mark bubbles (1, 1a, 5, 2) sit 30px inside the y=24 sheet border with zero clipping
  const s = 0.205;
  const girderH = c.girderDepth * s;
  const faceW = eb.supportFaceWidth * s;
  const topW = c.topFlangeWidth * s;
  const stepH = c.topFlangeEdgeDepth * s;
  const spiralR = (eb.spiralCoilDia * s) / 2;
  const uniqueEndYs = Array.from(new Set(cp.cables.map((cb) => cb.yEnd))).sort((a, b) => a - b);

  const lapTable = [
    { grade: 'M30', fav: [40, 46, 56, 60], unfav: [58, 67, 81, 87] },
    { grade: 'M35', fav: [36, 41, 50, 54], unfav: [53, 61, 74, 80] },
    { grade: 'M40', fav: [34, 39, 48, 51], unfav: [50, 58, 70, 75] },
    { grade: 'M45', fav: [32, 37, 45, 48], unfav: [47, 54, 66, 71] },
    { grade: 'M50', fav: [29, 33, 41, 44], unfav: [42, 48, 59, 63] },
  ];

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="DETAILS OF END BLOCK & ANCHORAGE (SH-2)"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m · ${c.cableType})`}
    >
      {/* TOP LEFT: VIEW AT SUPPORT (SCALE 1:15) */}
      <g transform="translate(215, 156)">
        <polygon
          points={`${-topW / 2},0 ${topW / 2},0 ${topW / 2},${stepH} ${faceW / 2},${stepH} ${faceW / 2},${girderH} ${-faceW / 2},${girderH} ${-faceW / 2},${stepH} ${-topW / 2},${stepH}`}
          fill={palette.bg}
          stroke={palette.concrete}
          strokeWidth={1.65}
        />

        {/* Upper & Lower Recessed Anchorage Blockout Pocket Outlines */}
        <rect
          x={-34}
          y={girderH - 2290 * s}
          width={68}
          height={1430 * s}
          fill={palette.concreteFill}
          fillOpacity={0.22}
          stroke={palette.dim}
          strokeWidth={0.9}
          strokeDasharray="5 3"
        />
        <rect
          x={-200 * s - 34}
          y={girderH - 430 * s}
          width={400 * s + 68}
          height={360 * s}
          fill={palette.concreteFill}
          fillOpacity={0.22}
          stroke={palette.dim}
          strokeWidth={0.9}
          strokeDasharray="5 3"
        />

        {/* Vertical Section A-A Centerline + Section Cut Flags */}
        <line x1={0} y1={-46} x2={0} y2={girderH + 54} stroke={palette.dim} strokeWidth={0.85} strokeDasharray="10 3 2 3" />
        <CadSectionCutFlag x={0} y={-50} dir="left" label="A" palette={palette} />
        <CadSectionCutFlag x={0} y={girderH + 58} dir="left" label="A" palette={palette} />

        {/* 6 Anchorage Plates with Dashed Spiral Circles & 19-strand circular dots */}
        {cp.cables.map((cab) => {
          const ax = cab.zEnd * s;
          const ay = girderH - cab.yEnd * s;
          const tagX = cab.cableNo === 2 ? -topW / 2 - 22 : cab.cableNo === 1 ? -topW / 2 - 44 : -topW / 2 - 22;
          return (
            <g key={cab.cableNo}>
              {/* Dashed 20Φ Spiral Envelope Circle */}
              <circle
                cx={ax}
                cy={ay}
                r={spiralR}
                fill="none"
                stroke={palette.rebar}
                strokeWidth={0.95}
                strokeDasharray="4 2.5"
              />
              {/* Anchorage Bearing Plate & Wedge Cone */}
              <rect x={ax - 21} y={ay - 21} width={42} height={42} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.2} />
              <circle cx={ax} cy={ay} r={14.5} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.05} />
              <circle cx={ax} cy={ay} r={1.8} fill={palette.concrete} />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <circle
                  key={deg}
                  cx={ax + 6.5 * Math.cos((deg * Math.PI) / 180)}
                  cy={ay + 6.5 * Math.sin((deg * Math.PI) / 180)}
                  r={1.5}
                  fill={palette.concrete}
                />
              ))}
              {[15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345].map((deg) => (
                <circle
                  key={deg}
                  cx={ax + 11.2 * Math.cos((deg * Math.PI) / 180)}
                  cy={ay + 11.2 * Math.sin((deg * Math.PI) / 180)}
                  r={1.2}
                  fill={palette.concrete}
                />
              ))}
              {/* Horizontal reference line + square cable tag */}
              <line x1={tagX + 9} y1={ay} x2={ax - 21} y2={ay} stroke={palette.dim} strokeWidth={0.6} strokeDasharray="3 2" />
              <rect x={tagX - 9} y={ay - 9} width={18} height={18} rx={1.5} fill={palette.calloutFill} stroke={palette.concrete} strokeWidth={1.1} />
              <text x={tagX} y={ay + 3.4} textAnchor="middle" fill={palette.text} fontSize={8.8} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                {cab.cableNo}
              </text>
            </g>
          );
        })}

        {showDimensions && (
          <>
            <DimHorizontal x1={-topW / 2} x2={topW / 2} y={-24} label={`${c.topFlangeWidth}`} palette={palette} fontSize={9.6} />
            <DimHorizontal
              x1={-topW / 2}
              x2={-faceW / 2}
              y={stepH + 18}
              extFromY1={stepH}
              extFromY2={stepH}
              label={`${Math.round((c.topFlangeWidth - eb.supportFaceWidth) / 2)}`}
              palette={palette}
              fontSize={7.8}
            />
            <DimHorizontal
              x1={faceW / 2}
              x2={topW / 2}
              y={stepH + 18}
              extFromY1={stepH}
              extFromY2={stepH}
              label={`${Math.round((c.topFlangeWidth - eb.supportFaceWidth) / 2)}`}
              palette={palette}
              fontSize={7.8}
            />
            {/* Bottom Horizontal Spacing Chain (200 | 200 | 200 | 200 & 800) */}
            <DimHorizontal x1={-faceW / 2} x2={-200 * s} y={girderH + 20} extFromY1={girderH} extFromY2={girderH - 250 * s} label="200" palette={palette} fontSize={8} />
            <DimHorizontal x1={-200 * s} x2={0} y={girderH + 20} extFromY1={girderH - 250 * s} extFromY2={girderH} label="200" palette={palette} fontSize={8} />
            <DimHorizontal x1={0} x2={200 * s} y={girderH + 20} extFromY1={girderH} extFromY2={girderH - 250 * s} label="200" palette={palette} fontSize={8} />
            <DimHorizontal x1={200 * s} x2={faceW / 2} y={girderH + 20} extFromY1={girderH - 250 * s} extFromY2={girderH} label="200" palette={palette} fontSize={8} />
            <DimHorizontal x1={-faceW / 2} x2={faceW / 2} y={girderH + 40} extFromY1={girderH} extFromY2={girderH} label={`${eb.supportFaceWidth}`} palette={palette} fontSize={9.6} />

            {/* Right Vertical Spacing Chain + Overall Girder Depth */}
            {uniqueEndYs.map((yVal, i) => {
              const prev = i === 0 ? 0 : uniqueEndYs[i - 1];
              return (
                <DimVertical
                  key={yVal}
                  x={topW / 2 + 28}
                  y1={girderH - yVal * s}
                  y2={girderH - prev * s}
                  extFromX1={faceW / 2}
                  extFromX2={faceW / 2}
                  label={`${yVal - prev}`}
                  palette={palette}
                  fontSize={8.2}
                />
              );
            })}
            {uniqueEndYs.length > 0 && (
              <DimVertical
                x={topW / 2 + 28}
                y1={0}
                y2={girderH - uniqueEndYs[uniqueEndYs.length - 1] * s}
                extFromX1={topW / 2}
                extFromX2={faceW / 2}
                label={`${c.girderDepth - uniqueEndYs[uniqueEndYs.length - 1]}`}
                palette={palette}
                fontSize={8.2}
              />
            )}
            <DimVertical
              x={topW / 2 + 68}
              y1={0}
              y2={girderH}
              extFromX1={topW / 2}
              extFromX2={faceW / 2}
              label={`${c.girderDepth}`}
              palette={palette}
              fontSize={9.8}
            />
          </>
        )}
        <UnderlinedViewTitle
          cx={0}
          y={girderH + 84}
          lines={['VIEW AT SUPPORT']}
          scaleText="(SCALE 1:15)"
          palette={palette}
        />
      </g>

      {/* TOP CENTER: SECTION AT A-A (ANCHORAGE REINFORCEMENT DETAIL, SCALE 1:15) */}
      <g transform="translate(610, 156)">
        {(() => {
          const secW = 415;
          const recessW = eb.recessDepth * s;
          const xExpJoint = -(c.bearingToExpJoint - c.bearingToGirderEnd) * s;
          const xBrg = c.bearingToGirderEnd * s;
          return (
            <g>
              {/* Concrete end block longitudinal cut */}
              <rect x={0} y={0} width={secW} height={girderH} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.6} />
              {/* Deck slab top + 200x200 Expansion Joint Blockout with X cross */}
              <rect x={xExpJoint} y={-46} width={secW - xExpJoint} height={46} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />
              <rect x={xExpJoint} y={-46} width={28} height={24} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.1} />
              <line x1={xExpJoint} y1={-46} x2={xExpJoint + 28} y2={-22} stroke={palette.dim} strokeWidth={0.85} />
              <line x1={xExpJoint + 28} y1={-46} x2={xExpJoint} y2={-22} stroke={palette.dim} strokeWidth={0.85} />

              {/* Right-side zig-zag CAD break line */}
              <CadBreakLine x1={secW} y1={-46} x2={secW} y2={girderH} palette={palette} zigSize={7} />

              {/* Expansion Gap & Bearing Centerlines */}
              <line x1={xExpJoint} y1={-76} x2={xExpJoint} y2={16} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="8 3 2 3" />
              <line x1={xBrg} y1={-76} x2={xBrg} y2={girderH + 22} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="10 3 2 3" />
              {/* Bearing block under xBrg */}
              <rect x={xBrg - 18} y={girderH} width={36} height={8} fill={palette.concrete} />

              {/* 150mm Epoxy Mortar Anchorage Recess Zone */}
              <rect
                x={0}
                y={0}
                width={recessW}
                height={girderH}
                fill="url(#suite-precast-hatch)"
                fillOpacity={0.55}
                stroke={palette.dim}
                strokeWidth={0.9}
                strokeDasharray="4 3"
              />

              {/* Boxed Callout for Epoxy Mortar Recess */}
              <CadLeaderCallout
                targetX={recessW * 0.5}
                targetY={34}
                elbowX={-24}
                elbowY={12}
                shelfEndX={-36}
                lines={['RECESS FILLED WITH', 'EPOXY MORTAR']}
                palette={palette}
                fontSize={8.2}
              />

              {/* 5 Vertical cable elevations + Trumpet Anchorage Cones + Double-Helix 20Φ Spirals */}
              {[2100, 1750, 1400, 1050, 250].map((yVal, idx) => {
                const ay = girderH - yVal * s;
                const ang = [4.547, 4.048, 3.547, 3.046, 0.38][idx];
                const dy = Math.tan((ang * Math.PI) / 180) * (secW - recessW);
                return (
                  <g key={yVal}>
                    {/* Trumpet Anchorage Cone at recess back face */}
                    <polygon
                      points={`${recessW},${ay - 17} ${recessW + 26},${ay - 7} ${recessW + 26},${ay + 7} ${recessW},${ay + 17}`}
                      fill={palette.concreteFill}
                      stroke={palette.concrete}
                      strokeWidth={1.35}
                    />
                    <rect
                      x={recessW - 5}
                      y={ay - 20}
                      width={5}
                      height={40}
                      fill={palette.concrete}
                    />
                    {/* Sheathing Duct walls */}
                    <line x1={recessW + 26} y1={ay - 6} x2={secW - 2} y2={ay - 6 + dy} stroke={palette.concrete} strokeWidth={1.55} />
                    <line x1={recessW + 26} y1={ay + 6} x2={secW - 2} y2={ay + 6 + dy} stroke={palette.concrete} strokeWidth={1.55} />
                    {/* Double-helix spiral turns (front + back slanted coils) */}
                    {Array.from({ length: eb.spiralTurns }).map((_, t) => {
                      const sx = recessW + 16 + t * 13;
                      return (
                        <g key={t}>
                          <line
                            x1={sx + 6}
                            y1={ay - 22}
                            x2={sx + 13}
                            y2={ay + 22}
                            stroke={palette.dim}
                            strokeWidth={1.0}
                            strokeDasharray="3 2"
                          />
                          <line
                            x1={sx}
                            y1={ay + 22}
                            x2={sx + 6}
                            y2={ay - 22}
                            stroke={palette.rebar}
                            strokeWidth={1.9}
                          />
                        </g>
                      );
                    })}
                    <text
                      x={-8}
                      y={ay + 3.5}
                      textAnchor="end"
                      fill={palette.text}
                      fontSize={8.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {ang.toFixed(3)}°
                    </text>
                  </g>
                );
              })}

              {/* Section Cut Flags B-B (upper cone #5) and C-C (lower twin cones #1/#2) */}
              <CadSectionCutFlag x={115} y={girderH - 1750 * s - 28} dir="down" label="B" palette={palette} />
              <CadSectionCutFlag x={115} y={girderH - 1750 * s + 28} dir="up" label="B" palette={palette} />
              <CadSectionCutFlag x={115} y={girderH - 250 * s - 28} dir="down" label="C" palette={palette} />
              <CadSectionCutFlag x={115} y={girderH - 250 * s + 28} dir="up" label="C" palette={palette} />

              {/* Longitudinal Top Bar 3 & Bottom Bar 4 */}
              <line x1={38} y1={12} x2={secW - 4} y2={12} stroke={barStroke('3')} strokeWidth={1.8} />
              <line x1={38} y1={girderH - 12} x2={secW - 4} y2={girderH - 12} stroke={barStroke('4')} strokeWidth={1.8} />

              {/* 3 Layers of Mesh Type 'M1' behind spirals (bar 2 & 2a) */}
              {[208, 229, 250].map((mx, i) => (
                <g key={i}>
                  <line x1={mx} y1={14} x2={mx} y2={girderH - 140} stroke={barStroke('2')} strokeWidth={1.65} />
                  <line x1={mx} y1={girderH - 140} x2={mx} y2={girderH - 14} stroke={barStroke('2a')} strokeWidth={1.65} />
                  {[36, 86, 136, 186, 236, 286, 336, 386, 436, 486, 536].map((my) => (
                    <circle key={my} cx={mx} cy={my} r={2.3} fill={my > girderH - 140 ? barStroke('2a') : barStroke('2')} />
                  ))}
                </g>
              ))}

              {/* Closed Anchorage Stirrups (bar 1 upper, bar 1a lower) & Full-depth Stirrups (bar 5) */}
              {[54, 82, 110, 138, 166].map((sx) => (
                <g key={sx}>
                  <line x1={sx} y1={16} x2={sx} y2={girderH - 150} stroke={barStroke('1')} strokeWidth={1.35} />
                  <line x1={sx} y1={girderH - 120} x2={sx} y2={girderH - 14} stroke={barStroke('1a')} strokeWidth={1.35} />
                </g>
              ))}
              {[68, 96, 124, 152, 180].map((sx) => (
                <line key={sx} x1={sx} y1={-34} x2={sx} y2={girderH - 10} stroke={barStroke('5')} strokeWidth={1.35} strokeDasharray="6 2" />
              ))}

              {/* Unclipped Bar Mark Bubbles with Leader Lines & Terminal Dots */}
              <SuiteBarCircle
                mark="1"
                cx={82}
                cy={-92}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 82, y: 24, dot: true }}
              />
              <SuiteBarCircle
                mark="1a"
                cx={128}
                cy={-92}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 138, y: girderH - 96, elbowX: 128, dot: true }}
              />
              <SuiteBarCircle
                mark="5"
                cx={176}
                cy={-92}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 180, y: -24, dot: true }}
              />
              <SuiteBarCircle
                mark="2"
                cx={229}
                cy={-92}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 229, y: 36, dot: true }}
                extraTargets={[
                  { x: 208, y: 36 },
                  { x: 250, y: 36 },
                ]}
              />
              <SuiteBarCircle
                mark="3"
                cx={326}
                cy={-82}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 310, y: 12, elbowX: 326, dot: true }}
              />
              <SuiteBarCircle
                mark="2a"
                cx={276}
                cy={girderH + 46}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 250, y: girderH - 38, elbowX: 276, dot: true }}
              />
              <SuiteBarCircle
                mark="4"
                cx={342}
                cy={girderH + 46}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 326, y: girderH - 12, elbowX: 342, dot: true }}
              />

              {/* Leader callouts for Spiral & Mesh M1 */}
              <CadLeaderCallout
                targetX={recessW + 78}
                targetY={girderH - 2100 * s - 22}
                elbowX={276}
                elbowY={54}
                shelfEndX={292}
                lines={[`${eb.spiralDia}Φ SPIRAL (TYP.)`]}
                palette={palette}
                fontSize={8.8}
                mono
              />
              <CadLeaderCallout
                targetX={250}
                targetY={girderH - 230}
                elbowX={276}
                elbowY={girderH - 205}
                shelfEndX={292}
                lines={[`MESH TYPE 'M1'`, `(IN ${eb.meshM1Layers} LAYERS)`]}
                palette={palette}
                fontSize={8.8}
              />

              {showDimensions && (
                <>
                  <DimHorizontal x1={xExpJoint} x2={xBrg} y={-62} extFromY1={-46} extFromY2={-46} label={`${c.bearingToExpJoint}`} palette={palette} fontSize={9.2} />
                  <DimHorizontal x1={0} x2={recessW} y={girderH + 22} extFromY1={girderH} extFromY2={girderH} label={`${eb.recessDepth}`} palette={palette} fontSize={8.6} />
                  <DimHorizontal x1={recessW} x2={195} y={girderH + 22} extFromY1={girderH} extFromY2={girderH} label={`${eb.anchorageBlockLength}`} palette={palette} fontSize={9} />
                  <DimHorizontal x1={208} x2={229} y={girderH + 22} extFromY1={girderH - 14} extFromY2={girderH - 14} label={`${eb.meshM1LayerSpacing}`} palette={palette} fontSize={8} />
                  <DimHorizontal x1={229} x2={250} y={girderH + 22} extFromY1={girderH - 14} extFromY2={girderH - 14} label={`${eb.meshM1LayerSpacing}`} palette={palette} fontSize={8} />
                </>
              )}
              <UnderlinedViewTitle
                cx={205}
                y={girderH + 84}
                lines={['SECTION AT A-A']}
                subNote="(SHOWING ANCHORAGE REINF. DETAIL)"
                scaleText="(SCALE 1:15)"
                palette={palette}
              />
            </g>
          );
        })()}
      </g>

      {/* BOTTOM LEFT: SECTION AT B-B & SECTION AT C-C (SCALE 1:15) */}
      <g transform="translate(145, 972)">
        {(() => {
          const planW = 352;
          const planH = 180;
          const recW = 33;
          const xBrgPlan = 110;
          return (
            <g>
              {/* Section B-B (Upper Centered Cable Anchorage Plan Cut) */}
              <rect x={0} y={0} width={planW} height={planH} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.55} />
              <CadBreakLine x1={planW} y1={0} x2={planW} y2={planH} palette={palette} zigSize={6} />
              <line x1={-12} y1={planH / 2} x2={planW + 8} y2={planH / 2} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="10 3 2 3" />
              <line x1={xBrgPlan} y1={-18} x2={xBrgPlan} y2={planH + 16} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="8 3 2 3" />
              <text x={xBrgPlan} y={-22} textAnchor="middle" fill={palette.mutedText} fontSize={7.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                ℄ BRG.
              </text>

              {/* Left 150mm Epoxy Mortar Pocket + Trumpet Cone */}
              <rect x={0} y={planH / 2 - 34} width={recW} height={68} fill="url(#suite-precast-hatch)" fillOpacity={0.55} stroke={palette.concrete} strokeWidth={1.1} />
              <polygon
                points={`${recW},${planH / 2 - 22} ${recW + 28},${planH / 2 - 9} ${recW + 28},${planH / 2 + 9} ${recW},${planH / 2 + 22}`}
                fill={palette.concreteFill}
                stroke={palette.concrete}
                strokeWidth={1.35}
              />
              <rect x={recW - 5} y={planH / 2 - 25} width={5} height={50} fill={palette.concrete} />
              <line x1={recW + 28} y1={planH / 2 - 8} x2={planW} y2={planH / 2 - 8} stroke={palette.concrete} strokeWidth={1.3} />
              <line x1={recW + 28} y1={planH / 2 + 8} x2={planW} y2={planH / 2 + 8} stroke={palette.concrete} strokeWidth={1.3} />

              {/* Closed Stirrup Loop '1' + Rebar Dots along Side Faces */}
              <rect x={38} y={12} width={172} height={planH - 24} fill="none" stroke={barStroke('1')} strokeWidth={1.45} />
              {[44, 70, 96, 122, 148, 174, 200].map((sx) => (
                <g key={sx}>
                  <circle cx={sx} cy={16} r={2.6} fill={barStroke('3')} />
                  <circle cx={sx} cy={planH - 16} r={2.6} fill={barStroke('4')} />
                </g>
              ))}

              {/* Double-Helix 20Φ Spiral around Centered Duct */}
              {Array.from({ length: 8 }).map((_, t) => {
                const sx = recW + 16 + t * 18;
                return (
                  <g key={t}>
                    <line x1={sx + 8} y1={planH / 2 - 31} x2={sx + 17} y2={planH / 2 + 31} stroke={palette.dim} strokeWidth={1.05} strokeDasharray="3 2" />
                    <line x1={sx} y1={planH / 2 + 31} x2={sx + 8} y2={planH / 2 - 31} stroke={palette.rebar} strokeWidth={2.0} />
                  </g>
                );
              })}

              {/* 3 Vertical Mesh 'M1' Layers */}
              {[244, 266, 288].map((mx) => (
                <line key={mx} x1={mx} y1={12} x2={mx} y2={planH - 12} stroke={barStroke('2')} strokeWidth={1.6} />
              ))}

              {/* Connected Bar Mark Bubbles + Spiral Callout */}
              <SuiteBarCircle
                mark="1"
                cx={68}
                cy={-42}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 68, y: 12, dot: true }}
                suffixText={`7 NOS. @${eb.stirrupSpacing}`}
              />
              <SuiteBarCircle
                mark="2"
                cx={266}
                cy={-42}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 266, y: 16, dot: true }}
                extraTargets={[
                  { x: 244, y: 16 },
                  { x: 288, y: 16 },
                ]}
              />
              <SuiteBarCircle
                mark="3"
                cx={54}
                cy={planH + 38}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 70, y: 16, elbowX: 54, dot: true }}
              />
              <SuiteBarCircle
                mark="4"
                cx={122}
                cy={planH + 38}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 122, y: planH - 16, dot: true }}
              />
              <CadLeaderCallout
                targetX={recW + 88}
                targetY={planH / 2 + 31}
                elbowX={186}
                elbowY={planH + 38}
                shelfEndX={202}
                lines={[`${eb.spiralDia}Φ SPIRAL`]}
                palette={palette}
                fontSize={8.4}
                mono
              />

              {showDimensions && (
                <>
                  <DimVertical
                    x={-26}
                    y1={0}
                    y2={planH / 2}
                    extFromX1={0}
                    extFromX2={0}
                    label={`${Math.round(c.endBlockWidth / 2)}`}
                    palette={palette}
                    fontSize={8.5}
                  />
                  <DimVertical
                    x={-26}
                    y1={planH / 2}
                    y2={planH}
                    extFromX1={0}
                    extFromX2={0}
                    label={`${Math.round(c.endBlockWidth / 2)}`}
                    palette={palette}
                    fontSize={8.5}
                  />
                  <DimVertical x={planW + 28} y1={0} y2={planH} extFromX1={planW} extFromX2={planW} label={`${c.endBlockWidth}`} palette={palette} fontSize={9.4} />
                  <DimHorizontal x1={0} x2={recW} y={planH + 18} extFromY1={planH} extFromY2={planH} label={`${eb.recessDepth}`} palette={palette} fontSize={8} />
                </>
              )}
              <UnderlinedViewTitle
                cx={planW / 2}
                y={planH + 82}
                lines={['SECTION AT B-B']}
                scaleText="(SCALE 1:15)"
                palette={palette}
              />
            </g>
          );
        })()}
      </g>

      <g transform="translate(615, 972)">
        {(() => {
          const planW = 352;
          const planH = 180;
          const recW = 33;
          const cy1 = 45;
          const cy2 = 135;
          const xBrgPlan = 110;
          return (
            <g>
              {/* Section C-C (Lower Twin Cables 1 & 2 Anchorage Plan Cut) */}
              <rect x={0} y={0} width={planW} height={planH} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.55} />
              <CadBreakLine x1={planW} y1={0} x2={planW} y2={planH} palette={palette} zigSize={6} />
              <line x1={xBrgPlan} y1={-18} x2={xBrgPlan} y2={planH + 16} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="8 3 2 3" />
              <text x={xBrgPlan} y={-22} textAnchor="middle" fill={palette.mutedText} fontSize={7.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                ℄ BRG.
              </text>

              {/* Left 150mm Epoxy Mortar Pocket spanning twin cones */}
              <rect x={0} y={18} width={recW} height={planH - 36} fill="url(#suite-precast-hatch)" fillOpacity={0.55} stroke={palette.concrete} strokeWidth={1.1} />

              {/* Twin Trumpet Cones + Double-Helix Spirals for Cable 1 & Cable 2 */}
              {[
                { cy: cy1, no: '1' },
                { cy: cy2, no: '2' },
              ].map((cn) => (
                <g key={cn.no}>
                  <line x1={-10} y1={cn.cy} x2={planW + 6} y2={cn.cy} stroke={palette.dim} strokeWidth={0.7} strokeDasharray="8 3 2 3" />
                  <polygon
                    points={`${recW},${cn.cy - 18} ${recW + 26},${cn.cy - 8} ${recW + 26},${cn.cy + 8} ${recW},${cn.cy + 18}`}
                    fill={palette.concreteFill}
                    stroke={palette.concrete}
                    strokeWidth={1.3}
                  />
                  <rect x={recW - 5} y={cn.cy - 20} width={5} height={40} fill={palette.concrete} />
                  <line x1={recW + 26} y1={cn.cy - 7} x2={planW} y2={cn.cy - 7} stroke={palette.concrete} strokeWidth={1.25} />
                  <line x1={recW + 26} y1={cn.cy + 7} x2={planW} y2={cn.cy + 7} stroke={palette.concrete} strokeWidth={1.25} />
                  {Array.from({ length: 7 }).map((_, t) => {
                    const sx = recW + 16 + t * 18;
                    return (
                      <g key={t}>
                        <line x1={sx + 8} y1={cn.cy - 24} x2={sx + 16} y2={cn.cy + 24} stroke={palette.dim} strokeWidth={0.95} strokeDasharray="3 2" />
                        <line x1={sx} y1={cn.cy + 24} x2={sx + 8} y2={cn.cy - 24} stroke={palette.rebar} strokeWidth={1.85} />
                      </g>
                    );
                  })}
                </g>
              ))}

              {/* Closed Twin-Zone Stirrup '1a' + Side Rebar Dots */}
              <rect x={38} y={10} width={172} height={planH - 20} fill="none" stroke={barStroke('1a')} strokeWidth={1.45} />
              {[44, 70, 96, 122, 148, 174, 200].map((sx) => (
                <g key={sx}>
                  <circle cx={sx} cy={15} r={2.5} fill={barStroke('3')} />
                  <circle cx={sx} cy={planH - 15} r={2.5} fill={barStroke('4')} />
                </g>
              ))}

              {/* 3 Vertical Mesh 'M1' Lower Layers ('2a') */}
              {[244, 266, 288].map((mx) => (
                <line key={mx} x1={mx} y1={12} x2={mx} y2={planH - 12} stroke={barStroke('2a')} strokeWidth={1.6} />
              ))}

              {/* Connected Bar Mark Bubbles */}
              <SuiteBarCircle
                mark="1a"
                cx={68}
                cy={-42}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 68, y: 10, dot: true }}
              />
              <SuiteBarCircle
                mark="2a"
                cx={266}
                cy={-42}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 266, y: 16, dot: true }}
                extraTargets={[
                  { x: 244, y: 16 },
                  { x: 288, y: 16 },
                ]}
              />
              <SuiteBarCircle
                mark="3"
                cx={54}
                cy={planH + 38}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 70, y: 15, elbowX: 54, dot: true }}
              />
              <SuiteBarCircle
                mark="4"
                cx={122}
                cy={planH + 38}
                palette={palette}
                selectedMark={selectedMark}
                hoveredMark={hoveredMark}
                onSelectMark={onSelectMark}
                onHoverMark={onHoverMark}
                leaderTo={{ x: 122, y: planH - 15, dot: true }}
              />
              <CadLeaderCallout
                targetX={recW + 86}
                targetY={cy2 + 24}
                elbowX={186}
                elbowY={planH + 38}
                shelfEndX={202}
                lines={[`${eb.spiralDia}Φ SPIRAL`]}
                palette={palette}
                fontSize={8.4}
                mono
              />

              {showDimensions && (
                <>
                  <DimVertical x={-26} y1={0} y2={cy1} extFromX1={0} extFromX2={0} label={`${Math.round((c.endBlockWidth - eb.meshM1BottomSpacing) / 2)}`} palette={palette} fontSize={8} />
                  <DimVertical x={-26} y1={cy1} y2={cy2} extFromX1={0} extFromX2={0} label={`${eb.meshM1BottomSpacing}`} palette={palette} fontSize={8.8} />
                  <DimVertical x={-26} y1={cy2} y2={planH} extFromX1={0} extFromX2={0} label={`${Math.round((c.endBlockWidth - eb.meshM1BottomSpacing) / 2)}`} palette={palette} fontSize={8} />
                  <DimVertical x={planW + 28} y1={0} y2={planH} extFromX1={planW} extFromX2={planW} label={`${c.endBlockWidth}`} palette={palette} fontSize={9.4} />
                </>
              )}
              <UnderlinedViewTitle
                cx={planW / 2}
                y={planH + 82}
                lines={['SECTION AT C-C']}
                scaleText="(SCALE 1:15)"
                palette={palette}
              />
            </g>
          );
        })()}
      </g>

      {/* MIDDLE RIGHT: DETAIL OF 12Φ MESH TYPE 'M1' (SCALE 1:15) */}
      <g transform="translate(1165, 156)">
        {(() => {
          const mW = 180;
          const mH = 556;
          const meshHeightMm = Math.max(1200, c.girderDepth - 100);
          // 90 | 170 | 230 | 170 | 90 = 750mm total mesh width -> x positions at 21.6, 62.4, 117.6, 158.4
          const vXs = [21.6, 62.4, 117.6, 158.4];
          const ductOpenings = [
            { lbl: '6', x: mW / 2, y: 112 },
            { lbl: '5', x: mW / 2, y: 184 },
            { lbl: '4', x: mW / 2, y: 256 },
            { lbl: '3', x: mW / 2, y: 328 },
            { lbl: '1', x: 42, y: 492 },
            { lbl: '2', x: mW - 42, y: 492 },
          ];
          return (
            <g>
              {/* Closed Rounded Mesh Perimeter Loop with Top Hook Returns */}
              <rect
                x={0}
                y={0}
                width={mW}
                height={mH}
                rx={10}
                fill={palette.bg}
                stroke={palette.concrete}
                strokeWidth={1.5}
              />
              <path
                d={`M 36,0 L 36,18 M ${mW - 36},0 L ${mW - 36},18`}
                fill="none"
                stroke={palette.rebar}
                strokeWidth={1.25}
              />
              {vXs.map((vx, idx) => (
                <line
                  key={idx}
                  x1={vx}
                  y1={6}
                  x2={vx}
                  y2={mH - 6}
                  stroke={palette.rebar}
                  strokeWidth={1.35}
                />
              ))}
              {Array.from({ length: 19 }).map((_, i) => {
                const hy = 16 + i * 29;
                return <line key={i} x1={4} y1={hy} x2={mW - 4} y2={hy} stroke={palette.rebar} strokeWidth={1.15} />;
              })}
              {ductOpenings.map((cpos) => (
                <g key={cpos.lbl}>
                  <circle cx={cpos.x} cy={cpos.y} r={14.5} fill={palette.calloutFill} stroke={palette.concrete} strokeWidth={1.25} />
                  <text x={cpos.x} y={cpos.y + 3.8} textAnchor="middle" fill={palette.text} fontSize={9.6} fontWeight={800} fontFamily="JetBrains Mono, monospace">
                    {cpos.lbl}
                  </text>
                </g>
              ))}

              <CadLeaderCallout
                targetX={mW - 4}
                targetY={60}
                elbowX={mW + 28}
                elbowY={44}
                shelfEndX={mW + 42}
                lines={[`${eb.meshM1Dia}Φ MESH`, 'BOTH WAYS']}
                palette={palette}
                fontSize={8.2}
                mono
              />

              {showDimensions && (
                <>
                  <DimHorizontal x1={0} x2={vXs[0]} y={-18} extFromY1={0} extFromY2={6} label="90" palette={palette} fontSize={7.4} />
                  <DimHorizontal x1={vXs[0]} x2={vXs[1]} y={-18} extFromY1={6} extFromY2={6} label="170" palette={palette} fontSize={7.4} />
                  <DimHorizontal x1={vXs[1]} x2={vXs[2]} y={-18} extFromY1={6} extFromY2={6} label="230" palette={palette} fontSize={7.4} />
                  <DimHorizontal x1={vXs[2]} x2={vXs[3]} y={-18} extFromY1={6} extFromY2={6} label="170" palette={palette} fontSize={7.4} />
                  <DimHorizontal x1={vXs[3]} x2={mW} y={-18} extFromY1={6} extFromY2={0} label="90" palette={palette} fontSize={7.4} />
                  <DimHorizontal x1={0} x2={mW} y={-40} extFromY1={0} extFromY2={0} label={`${eb.meshM1Width}`} palette={palette} fontSize={9.6} />
                  <DimHorizontal x1={42} x2={mW - 42} y={mH + 22} extFromY1={492} extFromY2={492} label={`${eb.meshM1BottomSpacing}`} palette={palette} fontSize={8.5} />
                  <DimVertical x={-26} y1={0} y2={mH} extFromX1={0} extFromX2={0} label={`${meshHeightMm}`} palette={palette} fontSize={9.0} />
                  {/* Right-side cable duct vertical spacing chain (250 | 800 | 350 | 350 | 350) */}
                  <DimVertical x={mW + 26} y1={112} y2={184} extFromX1={mW / 2 + 15} extFromX2={mW / 2 + 15} label="350" palette={palette} fontSize={7.8} />
                  <DimVertical x={mW + 26} y1={184} y2={256} extFromX1={mW / 2 + 15} extFromX2={mW / 2 + 15} label="350" palette={palette} fontSize={7.8} />
                  <DimVertical x={mW + 26} y1={256} y2={328} extFromX1={mW / 2 + 15} extFromX2={mW / 2 + 15} label="350" palette={palette} fontSize={7.8} />
                  <DimVertical x={mW + 26} y1={328} y2={492} extFromX1={mW / 2 + 15} extFromX2={mW - 27} label="800" palette={palette} fontSize={7.8} />
                  <DimVertical x={mW + 26} y1={492} y2={mH} extFromX1={mW - 27} extFromX2={mW} label="250" palette={palette} fontSize={7.8} />
                </>
              )}
              <UnderlinedViewTitle
                cx={mW / 2}
                y={mH + 74}
                lines={[`DETAIL OF ${eb.meshM1Dia}Φ MESH TYPE 'M1'`]}
                subNote={`(IN ${eb.meshM1Layers} LAYERS)`}
                scaleText="(SCALE 1:15)"
                palette={palette}
              />
            </g>
          );
        })()}
      </g>

      {/* BOTTOM CENTER-RIGHT: REINFORCEMENT SCHEDULE (1–5) */}
      <SheetReinfScheduleTable
        x={1075}
        y={860}
        width={485}
        title="REINFORCEMENT SCHEDULE"
        bars={eb.bars}
        palette={palette}
        selectedMark={selectedMark}
        hoveredMark={hoveredMark}
        onSelectMark={onSelectMark}
        onHoverMark={onHoverMark}
      />

      {/* TOP RIGHT: NOTES + FAVOURABLE / UNFAVOURABLE BOND LAP TABLE + CABLE SUPPORT + 20Φ SPIRAL */}
      <g transform="translate(1640, 78)">
        <text x={0} y={16} fill={palette.text} fontSize={14} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        <text x={0} y={40} fill={palette.text} fontSize={9.6} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">1. ALL DIMENSIONS ARE IN MILLIMETERS. ONLY WRITTEN DIMENSIONS FOLLOWED.</text>
        <text x={0} y={60} fill={palette.text} fontSize={9.6} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">2. REINFORCING STEEL: TMT BARS ({c.steelGrade}) CONFORMING TO IS:1786.</text>
        <text x={0} y={80} fill={palette.text} fontSize={9.6} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">3. STAGGERED LAPPING (≤50% AT ANY SECTION), Lp = X × D AS PER TABLE:</text>

        {/* Bond Condition Lap Table */}
        <g transform="translate(0, 102)">
          <rect x={0} y={0} width={650} height={320} fill={palette.bg} stroke={palette.border} strokeWidth={1.3} />
          <rect x={0} y={0} width={650} height={24} fill={palette.concreteFill} stroke={palette.border} strokeWidth={1.0} />
          <text x={325} y={16} textAnchor="middle" fill={palette.text} fontSize={10} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">FAVOURABLE BOND CONDITION (Lp = X × D)</text>
          <line x1={0} y1={48} x2={650} y2={48} stroke={palette.border} strokeWidth={0.9} />
          {['GRADE', '<25%', '33%', '50%', '>50%'].map((h, i) => (
            <text key={h} x={i === 0 ? 75 : 195 + (i - 1) * 115} y={40} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{h}</text>
          ))}
          {lapTable.map((row, rIdx) => {
            const ry = 48 + rIdx * 22;
            return (
              <g key={row.grade}>
                <line x1={0} y1={ry + 22} x2={650} y2={ry + 22} stroke={palette.border} strokeWidth={0.6} />
                <text x={75} y={ry + 16} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">{row.grade}</text>
                {row.fav.map((v, i) => (
                  <text key={i} x={195 + i * 115} y={ry + 16} textAnchor="middle" fill={palette.text} fontSize={9.2} fontFamily="JetBrains Mono, monospace">{v}</text>
                ))}
              </g>
            );
          })}
          {/* Unfavourable Section */}
          <rect x={0} y={158} width={650} height={24} fill={palette.concreteFill} stroke={palette.border} strokeWidth={1.0} />
          <text x={325} y={174} textAnchor="middle" fill={palette.text} fontSize={10} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">UNFAVOURABLE BOND CONDITION (Lp = X × D)</text>
          <line x1={0} y1={206} x2={650} y2={206} stroke={palette.border} strokeWidth={0.9} />
          {['GRADE', '<25%', '33%', '50%', '>50%'].map((h, i) => (
            <text key={h} x={i === 0 ? 75 : 195 + (i - 1) * 115} y={198} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={800} fontFamily="JetBrains Mono, monospace">{h}</text>
          ))}
          {lapTable.map((row, rIdx) => {
            const ry = 206 + rIdx * 22;
            return (
              <g key={row.grade}>
                <line x1={0} y1={ry + 22} x2={650} y2={ry + 22} stroke={palette.border} strokeWidth={0.6} />
                <text x={75} y={ry + 16} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">{row.grade}</text>
                {row.unfav.map((v, i) => (
                  <text key={i} x={195 + i * 115} y={ry + 16} textAnchor="middle" fill={palette.text} fontSize={9.2} fontFamily="JetBrains Mono, monospace">{v}</text>
                ))}
              </g>
            );
          })}
        </g>

        {/* MIDDLE RIGHT: TYPICAL CABLE SUPPORTING ARRANGEMENT */}
        <g transform="translate(185, 510)">
          <line x1={30} y1={0} x2={30} y2={115} stroke={palette.rebar} strokeWidth={2.4} />
          <line x1={110} y1={0} x2={110} y2={115} stroke={palette.rebar} strokeWidth={2.4} />
          <line x1={16} y1={80} x2={124} y2={80} stroke={palette.rebar} strokeWidth={2.2} />
          <circle cx={70} cy={61} r={16} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
          <circle cx={70} cy={61} r={12} fill={palette.bg} stroke={palette.dim} strokeWidth={0.85} strokeDasharray="3 2" />
          {showDimensions && (
            <DimVertical x={-10} y1={22} y2={80} extFromX1={30} extFromX2={16} label="150" palette={palette} fontSize={8.4} />
          )}
          <CadLeaderCallout targetX={110} targetY={26} elbowX={138} elbowY={22} shelfEndX={154} lines={['STIRRUPS']} palette={palette} fontSize={9} />
          <CadLeaderCallout targetX={85} targetY={56} elbowX={138} elbowY={52} shelfEndX={154} lines={['CABLE DUCT']} palette={palette} fontSize={9} />
          <CadLeaderCallout targetX={116} targetY={80} elbowX={138} elbowY={84} shelfEndX={154} lines={[`${cp.supportBarDia}Φ @ ${cp.supportBarSpacing} C/C`]} palette={palette} fontSize={9} mono />
          <UnderlinedViewTitle cx={115} y={146} lines={['CABLE SUPPORT DETAIL']} scaleText="(TYPICAL)" palette={palette} />
        </g>

        {/* BOTTOM RIGHT: DETAIL OF 20Φ SPIRAL (SCALE 1:7) */}
        <g transform="translate(80, 965)">
          <line x1={-16} y1={70} x2={eb.spiralTurns * 44 + 16} y2={70} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="10 3 2 3" />
          {Array.from({ length: eb.spiralTurns }).map((_, t) => {
            const sx = t * 44;
            return (
              <g key={t}>
                <line x1={sx + 22} y1={0} x2={sx + 44} y2={140} stroke={palette.dim} strokeWidth={2.2} strokeDasharray="5 3" />
                <line x1={sx} y1={140} x2={sx + 22} y2={0} stroke={palette.rebar} strokeWidth={4.2} />
              </g>
            );
          })}
          {showDimensions && (
            <>
              <DimHorizontal x1={0} x2={44} y={-18} extFromY1={140} extFromY2={140} label={`${eb.spiralPitch}`} palette={palette} fontSize={8.8} />
              <DimHorizontal x1={0} x2={eb.spiralTurns * 44} y={-40} extFromY1={140} extFromY2={140} label={`${eb.spiralLength} (${eb.spiralTurns} × ${eb.spiralPitch})`} palette={palette} fontSize={10} />
              <DimVertical x={-32} y1={0} y2={140} extFromX1={22} extFromX2={0} label={`${eb.spiralCoilDia}`} palette={palette} fontSize={10} />
            </>
          )}
          <UnderlinedViewTitle
            cx={(eb.spiralTurns * 44) / 2}
            y={186}
            lines={[`DETAIL OF ${eb.spiralDia}Φ SPIRAL`]}
            subNote={`(${c.cableType})`}
            scaleText="(SCALE 1:7)"
            palette={palette}
          />
        </g>
      </g>
    </SuiteSheetFrame>
  );
};

/**
 * SHEET 10: DETAIL OF SPHERICAL BEARING FORCE FOR BRIDGE
 * Plan Showing Arrangement of Bearings (Scale 1:100), SLS Force Summary Table,
 * ULS Force Summary Table, General Data, Legend & Notes (1–12)
 */
export const BearingForceSvg: React.FC<PrestressSheetProps> = ({
  suite,
  titleBlock,
  palette,
  showDimensions,
}) => {
  const c = suite.common;
  const bf = suite.bearingForce;
  const d = computeBridgeDerivedMetrics(c);

  const xLeft = 175;
  const planW = 1465;
  const planH = 256;
  const yPlanTop = 182;
  const sX = planW / Math.max(10000, c.expJointSpan);
  const xBrgL = xLeft + c.bearingToExpJoint * sX;
  const xBrgR = xLeft + (c.expJointSpan - c.bearingToExpJoint) * sX;

  const sY = planH / Math.max(4000, c.deckWidth);
  const bearingYs: number[] = [];
  for (let i = 0; i < c.numGirders; i++) {
    bearingYs.push(yPlanTop + (d.clearCantilever + i * c.girderSpacing) * sY);
  }

  const renderBearingSymbol = (cx: number, cy: number, sym: 'FX' | 'TG' | 'LG' | 'FR') => (
    <g>
      <circle cx={cx} cy={cy} r={10} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
      <line x1={cx - 12} y1={cy} x2={cx + 12} y2={cy} stroke={palette.concrete} strokeWidth={0.9} />
      <line x1={cx} y1={cy - 12} x2={cx} y2={cy + 12} stroke={palette.concrete} strokeWidth={0.9} />
      {(sym === 'TG' || sym === 'FR') && (
        <>
          <polygon points={`${cx},${cy - 22} ${cx - 4.5},${cy - 13} ${cx + 4.5},${cy - 13}`} fill={palette.concrete} />
          <polygon points={`${cx},${cy + 22} ${cx - 4.5},${cy + 13} ${cx + 4.5},${cy + 13}`} fill={palette.concrete} />
        </>
      )}
      {(sym === 'LG' || sym === 'FR') && (
        <>
          <polygon points={`${cx - 22},${cy} ${cx - 13},${cy - 4.5} ${cx - 13},${cy + 4.5}`} fill={palette.concrete} />
          <polygon points={`${cx + 22},${cy} ${cx + 13},${cy - 4.5} ${cx + 13},${cy + 4.5}`} fill={palette.concrete} />
        </>
      )}
    </g>
  );

  const renderForceTable = (
    tx: number,
    ty: number,
    tableTitle: string,
    groups: BearingGroupForces[]
  ) => {
    const tableW = 815;
    const totalRows = groups.reduce((acc, g) => acc + g.rows.length, 0);
    const groupHdrH = 19.5;
    const rowH = 18.8;
    const topHdrEnd = 52;
    const tableH = Math.ceil(topHdrEnd + groups.length * groupHdrH + totalRows * rowH + 4);

    // 2-Tier Column Geometry: LC | Condition | Vertical (Max|Min) | Horizontal (HL|HT) | Trans.Long (Irrev|Rev) | Trans.Trans (Irrev|Rev) | Rotation (Irrev|Rev)
    const xLcEnd = 38;
    const xCondEnd = 282;
    const xVMaxEnd = 331;
    const xVMinEnd = 380;
    const xHlEnd = 429;
    const xHtEnd = 478;
    const xTlIrrEnd = 534;
    const xTlRevEnd = 590;
    const xTtIrrEnd = 646;
    const xTtRevEnd = 702;
    const xRotIrrEnd = 758;

    let curY = topHdrEnd;

    return (
      <g transform={`translate(${tx}, ${ty})`}>
        <rect x={0} y={0} width={tableW} height={tableH} fill={palette.bg} stroke={palette.border} strokeWidth={1.35} />
        {/* Table Title Bar */}
        <rect x={0} y={0} width={tableW} height={20} fill={palette.concreteFill} stroke={palette.border} strokeWidth={1.0} />
        <text x={10} y={14} fill={palette.text} fontSize={9.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          {tableTitle}
        </text>

        {/* 2-Tier Grouped Column Header (y = 20..52) */}
        <rect x={0} y={20} width={tableW} height={32} fill={palette.concreteFill} stroke={palette.border} strokeWidth={0.95} />
        <line x1={xCondEnd} y1={36} x2={tableW} y2={36} stroke={palette.border} strokeWidth={0.75} />

        {/* Vertical Column Separators */}
        {[xLcEnd, xCondEnd, xVMinEnd, xHtEnd, xTlRevEnd, xTtRevEnd].map((vx) => (
          <line key={vx} x1={vx} y1={20} x2={vx} y2={tableH} stroke={palette.border} strokeWidth={0.8} />
        ))}
        {[xVMaxEnd, xHlEnd, xTlIrrEnd, xTtIrrEnd, xRotIrrEnd].map((vx) => (
          <line key={vx} x1={vx} y1={36} x2={vx} y2={tableH} stroke={palette.border} strokeWidth={0.55} />
        ))}

        {/* Tier 1 Labels */}
        <text x={xLcEnd / 2} y={39} textAnchor="middle" fill={palette.text} fontSize={8.1} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          LC
        </text>
        <text x={(xLcEnd + xCondEnd) / 2} y={39} textAnchor="middle" fill={palette.text} fontSize={8.2} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          Load Case Condition
        </text>
        <text x={(xCondEnd + xVMinEnd) / 2} y={31} textAnchor="middle" fill={palette.text} fontSize={7.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          Vertical (t)
        </text>
        <text x={(xVMinEnd + xHtEnd) / 2} y={31} textAnchor="middle" fill={palette.text} fontSize={7.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          Horizontal (t)
        </text>
        <text x={(xHtEnd + xTlRevEnd) / 2} y={31} textAnchor="middle" fill={palette.text} fontSize={7.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          Trans. Long (mm)
        </text>
        <text x={(xTlRevEnd + xTtRevEnd) / 2} y={31} textAnchor="middle" fill={palette.text} fontSize={7.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          Trans. Trans (mm)
        </text>
        <text x={(xTtRevEnd + tableW) / 2} y={31} textAnchor="middle" fill={palette.text} fontSize={7.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          Rotation (rad)
        </text>

        {/* Tier 2 Sub-Column Labels */}
        {[
          { lbl: 'Max', cx: (xCondEnd + xVMaxEnd) / 2 },
          { lbl: 'Min', cx: (xVMaxEnd + xVMinEnd) / 2 },
          { lbl: 'HL', cx: (xVMinEnd + xHlEnd) / 2 },
          { lbl: 'HT', cx: (xHlEnd + xHtEnd) / 2 },
          { lbl: 'Irrev.', cx: (xHtEnd + xTlIrrEnd) / 2 },
          { lbl: 'Rev.', cx: (xTlIrrEnd + xTlRevEnd) / 2 },
          { lbl: 'Irrev.', cx: (xTlRevEnd + xTtIrrEnd) / 2 },
          { lbl: 'Rev.', cx: (xTtIrrEnd + xTtRevEnd) / 2 },
          { lbl: 'Irrev.', cx: (xTtRevEnd + xRotIrrEnd) / 2 },
          { lbl: 'Rev.', cx: (xRotIrrEnd + tableW) / 2 },
        ].map((sc, i) => (
          <text key={i} x={sc.cx} y={47.5} textAnchor="middle" fill={palette.text} fontSize={7.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
            {sc.lbl}
          </text>
        ))}

        {groups.map((grp) => {
          const groupStartY = curY;
          curY += groupHdrH;
          const rowEls = grp.rows.map((r) => {
            const ry = curY;
            curY += rowH;
            return (
              <g key={r.lc}>
                <line x1={0} y1={ry} x2={tableW} y2={ry} stroke={palette.border} strokeWidth={0.5} />
                <text x={xLcEnd / 2} y={ry + 13} textAnchor="middle" fill={palette.text} fontSize={7.9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {r.lc}
                </text>
                <text x={xLcEnd + 5} y={ry + 13} fill={palette.text} fontSize={7.8} fontFamily="Plus Jakarta Sans, sans-serif">
                  {r.condition}
                </text>
                <text x={(xCondEnd + xVMaxEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.text} fontSize={8.0} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {r.vMax}
                </text>
                <text x={(xVMaxEnd + xVMinEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.text} fontSize={8.0} fontFamily="JetBrains Mono, monospace">
                  {r.vMin}
                </text>
                <text x={(xVMinEnd + xHlEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.text} fontSize={8.0} fontFamily="JetBrains Mono, monospace">
                  {r.hl}
                </text>
                <text x={(xHlEnd + xHtEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.text} fontSize={8.0} fontFamily="JetBrains Mono, monospace">
                  {r.ht}
                </text>
                <text x={(xHtEnd + xTlIrrEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.mutedText} fontSize={7.7} fontFamily="JetBrains Mono, monospace">
                  {r.transLongIrr !== undefined ? `${r.transLongIrr}` : ''}
                </text>
                <text x={(xTlIrrEnd + xTlRevEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.mutedText} fontSize={7.7} fontFamily="JetBrains Mono, monospace">
                  {r.transLongRev !== undefined ? `±${r.transLongRev}` : ''}
                </text>
                <text x={(xTlRevEnd + xTtIrrEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.mutedText} fontSize={7.7} fontFamily="JetBrains Mono, monospace">
                  {r.transTransIrr !== undefined ? `${r.transTransIrr}` : ''}
                </text>
                <text x={(xTtIrrEnd + xTtRevEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.mutedText} fontSize={7.7} fontFamily="JetBrains Mono, monospace">
                  {r.transTransRev !== undefined ? `±${r.transTransRev}` : ''}
                </text>
                <text x={(xTtRevEnd + xRotIrrEnd) / 2} y={ry + 13} textAnchor="middle" fill={palette.mutedText} fontSize={7.4} fontFamily="JetBrains Mono, monospace">
                  {r.rotIrr !== undefined ? `${r.rotIrr}` : ''}
                </text>
                <text x={(xRotIrrEnd + tableW) / 2} y={ry + 13} textAnchor="middle" fill={palette.mutedText} fontSize={7.4} fontFamily="JetBrains Mono, monospace">
                  {r.rotRev !== undefined ? `${r.rotRev}` : ''}
                </text>
              </g>
            );
          });

          return (
            <g key={grp.code}>
              <rect x={0} y={groupStartY} width={tableW} height={groupHdrH} fill={palette.concreteFill} stroke={palette.border} strokeWidth={0.8} />
              <text x={8} y={groupStartY + 13.5} fill={palette.text} fontSize={8.5} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
                {grp.name}
              </text>
              {rowEls}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="DETAIL OF SPHERICAL BEARING FORCE FOR BRIDGE"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m)`}
    >
      {/* TOP: PLAN SHOWING ARRANGEMENT OF BEARINGS (SCALE 1:100) */}
      <g>
        {[
          { label: 'A1', x: xLeft, brgX: xBrgL, side: -1 },
          { label: 'A2', x: xLeft + planW, brgX: xBrgR, side: 1 },
        ].map((ax) => (
          <g key={ax.label}>
            <ellipse cx={ax.brgX} cy={68} rx={34} ry={20} fill={palette.calloutFill} stroke={palette.border} strokeWidth={1.3} />
            <text x={ax.brgX} y={74} textAnchor="middle" fill={palette.text} fontSize={17} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
              {ax.label}
            </text>
            {/* Expansion Joint & Bearing Vertical Centerlines */}
            <line x1={ax.x} y1={105} x2={ax.x} y2={yPlanTop + planH + 22} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="8 3 2 3" />
            <line x1={ax.brgX} y1={88} x2={ax.brgX} y2={yPlanTop + planH + 26} stroke={palette.dim} strokeWidth={0.85} strokeDasharray="10 4 2 4" />
            <CadLeaderCallout
              targetX={ax.x}
              targetY={yPlanTop + planH + 14}
              elbowX={ax.x + ax.side * 18}
              elbowY={yPlanTop + planH + 34}
              shelfEndX={ax.x + ax.side * 30}
              lines={['℄ OF EXP. JOINT']}
              palette={palette}
              fontSize={8.2}
            />
            <CadLeaderCallout
              targetX={ax.brgX}
              targetY={yPlanTop + planH + 18}
              elbowX={ax.brgX - ax.side * 22}
              elbowY={yPlanTop + planH + 34}
              shelfEndX={ax.brgX - ax.side * 34}
              lines={['℄ OF BRG.']}
              palette={palette}
              fontSize={8.2}
            />
          </g>
        ))}

        <rect x={xLeft} y={yPlanTop} width={planW} height={planH} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.6} />

        {/* Deck Longitudinal Symmetry Centerline */}
        <line
          x1={xLeft - 24}
          y1={yPlanTop + planH / 2}
          x2={xLeft + planW + 24}
          y2={yPlanTop + planH / 2}
          stroke={palette.dim}
          strokeWidth={0.75}
          strokeDasharray="14 4 2 4"
        />
        <text
          x={xLeft + planW / 2}
          y={yPlanTop + planH / 2 - 5}
          textAnchor="middle"
          fill={palette.mutedText}
          fontSize={8.4}
          fontWeight={700}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          ℄ OF DECK / CARRIAGEWAY
        </text>

        {/* Bearing Centerlines & Directional Symbols */}
        {bearingYs.map((by, idx) => {
          const symA1 = bf.abutment1Bearings[idx % bf.abutment1Bearings.length];
          const symA2 = bf.abutment2Bearings[idx % bf.abutment2Bearings.length];
          return (
            <g key={idx}>
              <line x1={xLeft} y1={by} x2={xLeft + planW} y2={by} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="12 4 2 4" />
              {renderBearingSymbol(xBrgL, by, symA1)}
              <text x={xBrgL + 26} y={by - 10} fill={palette.text} fontSize={12.5} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
                {symA1}
              </text>
              {renderBearingSymbol(xBrgR, by, symA2)}
              <text x={xBrgR - 44} y={by - 10} fill={palette.text} fontSize={12.5} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
                {symA2}
              </text>
              <text
                x={xLeft + planW + 68}
                y={by + 3}
                fill={palette.mutedText}
                fontSize={7.8}
                fontWeight={700}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                ℄ BRG. G{idx + 1}
              </text>
            </g>
          );
        })}

        {showDimensions && (
          <>
            <DimHorizontal
              x1={xLeft}
              x2={xLeft + planW}
              y={116}
              extFromY1={yPlanTop}
              extFromY2={yPlanTop}
              label={`${c.expJointSpan} (EXP. JOINT TO EXP. JOINT)`}
              palette={palette}
              fontSize={10.5}
            />
            <DimHorizontal
              x1={xLeft}
              x2={xBrgL}
              y={148}
              extFromY1={yPlanTop}
              extFromY2={yPlanTop}
              label={`${c.bearingToExpJoint}`}
              palette={palette}
              fontSize={8.8}
            />
            <DimHorizontal
              x1={xBrgL}
              x2={xBrgR}
              y={148}
              extFromY1={yPlanTop}
              extFromY2={yPlanTop}
              label={`${c.effectiveSpan} (C/C OF BEARING)`}
              palette={palette}
              fontSize={10.5}
            />
            <DimHorizontal
              x1={xBrgR}
              x2={xLeft + planW}
              y={148}
              extFromY1={yPlanTop}
              extFromY2={yPlanTop}
              label={`${c.bearingToExpJoint}`}
              palette={palette}
              fontSize={8.8}
            />
            <DimVertical
              x={xLeft - 42}
              y1={yPlanTop}
              y2={yPlanTop + planH}
              extFromX1={xLeft}
              extFromX2={xLeft}
              label={`${c.deckWidth} DECK WIDTH`}
              palette={palette}
              fontSize={10}
            />
            {/* Complete Transverse Chain: 1200 + 3000 + 3000 + 1200 = 8400 */}
            <DimVertical x={xLeft + planW + 40} y1={yPlanTop} y2={bearingYs[0]} extFromX1={xLeft + planW} extFromX2={xLeft + planW} label={`${d.clearCantilever}`} palette={palette} fontSize={9.2} />
            {bearingYs.slice(0, -1).map((by, idx) => (
              <DimVertical key={idx} x={xLeft + planW + 40} y1={by} y2={bearingYs[idx + 1]} extFromX1={xLeft + planW} extFromX2={xLeft + planW} label={`${c.girderSpacing}`} palette={palette} fontSize={9.2} />
            ))}
            {bearingYs.length > 0 && (
              <DimVertical
                x={xLeft + planW + 40}
                y1={bearingYs[bearingYs.length - 1]}
                y2={yPlanTop + planH}
                extFromX1={xLeft + planW}
                extFromX2={xLeft + planW}
                label={`${d.clearCantilever}`}
                palette={palette}
                fontSize={9.2}
              />
            )}
          </>
        )}

        <UnderlinedViewTitle
          cx={xLeft + planW / 2}
          y={yPlanTop + planH + 54}
          lines={['PLAN SHOWING ARRANGEMENT OF BEARINGS']}
          scaleText="(SCALE 1:100)"
          palette={palette}
        />
      </g>

      {/* BOTTOM LEFT: SLS FORCE SUMMARY TABLE */}
      {renderForceTable(68, 592, 'Summary of Forces For Serviceability Load Factors (SLS)', bf.slsGroups)}

      {/* BOTTOM CENTER: ULS FORCE SUMMARY TABLE */}
      {renderForceTable(900, 592, 'Summary of Forces For Ultimate Load Factors (ULS)', bf.ulsGroups)}

      {/* RIGHT COLUMN: NOTES (1–12), GENERAL DATA & LEGEND */}
      <g transform="translate(1740, 120)">
        <text x={0} y={16} fill={palette.text} fontSize={14} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        {[
          '1. ALL DIMENSIONS ARE IN MILLIMETRES UNLESS SPECIFIED.',
          `2. BEARING DESIGN & ACCEPTANCE TO ${bf.codeStandard}`,
          '   AND MORTH SPECIFICATIONS (FIFTH REVISION).',
          '3. BEARINGS ONLY FROM MORTH APPROVED MANUFACTURER.',
          '4. INSTALLATION UNDER SUPERVISION OF MANUFACTURER.',
          '5. FOR DESIGN LOADS & MOVEMENTS REFER TABLES.',
          '6. SHOP DRAWINGS TO BE APPROVED PRIOR TO SUPPLY.',
          '7. ACCEPTANCE TEST CERTIFICATES SHALL BE FURNISHED.',
          '8. ERECTION CLAMPS & ALIGNMENT TEMPLATES PROVIDED.',
          `9. NON-SHRINK GROUT STRENGTH ≥ ${bf.groutStrengthMpa} MPa.`,
          '10. BEARINGS PLACED IN TRULY HORIZONTAL PLANE ONLY.',
          '11. CONFORM TO LATEST M.O.R.T.H. SPECIFICATIONS.',
          `12. MINIMUM TROUBLE FREE WARRANTY: ${bf.warrantyYears} YEARS.`,
        ].map((line, i) => (
          <text key={i} x={0} y={40 + i * 24} fill={palette.text} fontSize={9.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{line}</text>
        ))}

        {/* GENERAL DATA BOX */}
        <g transform="translate(0, 400)">
          <rect x={0} y={0} width={575} height={155} fill={palette.bg} stroke={palette.border} strokeWidth={1.4} />
          <text x={16} y={26} fill={palette.text} fontSize={12.5} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">GENERAL DATA:</text>
          <text x={16} y={52} fill={palette.text} fontSize={10.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">1. STRUCTURE IS LOCATED IN SEISMIC {c.seismicZone}</text>
          <text x={16} y={76} fill={palette.text} fontSize={10.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">2. GRADE OF CONCRETE:</text>
          <text x={42} y={98} fill={palette.text} fontSize={10.2} fontWeight={600} fontFamily="JetBrains Mono, monospace">ABUTMENT CAP   —   {c.concreteGradeAbutmentCap}</text>
          <text x={42} y={118} fill={palette.text} fontSize={10.2} fontWeight={600} fontFamily="JetBrains Mono, monospace">PEDESTAL       —   {c.concreteGradePedestal}</text>
          <text x={42} y={138} fill={palette.text} fontSize={10.2} fontWeight={600} fontFamily="JetBrains Mono, monospace">SUPERSTRUCTURE —   {c.concreteGradePrecast} / {c.concreteGradeCastInSitu}</text>
        </g>

        {/* LEGEND TABLE */}
        <g transform="translate(0, 610)">
          <text x={0} y={-10} fill={palette.text} fontSize={12.5} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">LEGEND:-</text>
          <rect x={0} y={0} width={575} height={240} fill={palette.bg} stroke={palette.border} strokeWidth={1.4} />
          <line x1={65} y1={0} x2={65} y2={240} stroke={palette.border} strokeWidth={1.0} />
          <line x1={145} y1={0} x2={145} y2={240} stroke={palette.border} strokeWidth={1.0} />
          <line x1={430} y1={0} x2={430} y2={240} stroke={palette.border} strokeWidth={1.0} />
          <text x={502} y={24} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">NO. / SPAN</text>
          {(
            [
              { sym: 'FX' as const, name: 'SPHERICAL TYPE FIXED BEARING', count: 1 },
              { sym: 'TG' as const, name: 'SPHERICAL TYPE TRANSVERSE GUIDED', count: 2 },
              { sym: 'LG' as const, name: 'SPHERICAL TYPE LONGITUDINAL GUIDED', count: 1 },
              { sym: 'FR' as const, name: 'SPHERICAL TYPE FREE BEARING', count: 2 },
            ]
          ).map((item, idx) => {
            const ry = 36 + idx * 51;
            return (
              <g key={item.sym}>
                <line x1={0} y1={ry} x2={575} y2={ry} stroke={palette.border} strokeWidth={0.8} />
                <text x={32} y={ry + 30} textAnchor="middle" fill={palette.text} fontSize={11} fontWeight={800} fontFamily="JetBrains Mono, monospace">{item.sym}</text>
                {renderBearingSymbol(105, ry + 26, item.sym)}
                <text x={160} y={ry + 30} fill={palette.text} fontSize={9.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">{item.name}</text>
                <text x={502} y={ry + 30} textAnchor="middle" fill={palette.text} fontSize={12} fontWeight={800} fontFamily="JetBrains Mono, monospace">{item.count}</text>
              </g>
            );
          })}
        </g>
      </g>
    </SuiteSheetFrame>
  );
};

