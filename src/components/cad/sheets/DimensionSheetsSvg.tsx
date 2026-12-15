import React from 'react';
import {
  BridgeProjectSuite,
  computeBridgeDerivedMetrics,
} from '../../../model/bridgeSuiteParams';
import { TitleBlockConfig } from '../../../model/girderParams';
import {
  CadPalette,
  DimHorizontal,
  DimVertical,
  UnderlinedViewTitle,
} from '../CadPrimitives';
import {
  buildEndBlockPolygon,
  buildIGirderPolygon,
  CadBreakLine,
  CadLeaderCallout,
  CadSectionCutFlag,
  SuiteSheetFrame,
} from './SuiteSharedSvg';

interface DimSheetProps {
  suite: BridgeProjectSuite;
  titleBlock: TitleBlockConfig;
  palette: CadPalette;
  showDimensions: boolean;
}

/**
 * SHEET 01: DIMENSION DETAIL OF SUPERSTRUCTURE (SH-1)
 * Section 1-1 (Longitudinal), Plan (Scale 1:100), Section A-A (Expansion Joint), Notes 1-3
 */
export const SuperstructureDimSh1Svg: React.FC<DimSheetProps> = ({
  suite,
  titleBlock,
  palette,
  showDimensions,
}) => {
  const c = suite.common;
  const d = computeBridgeDerivedMetrics(c);

  const xLeft = 180;
  const elevW = 1940;
  const sX = elevW / Math.max(10000, c.expJointSpan);
  const sY = 0.068;

  const xBrgL = xLeft + c.bearingToExpJoint * sX;
  const xBrgR = xLeft + (c.expJointSpan - c.bearingToExpJoint) * sX;
  const xGirderL = xBrgL - c.bearingToGirderEnd * sX;
  const xGirderR = xBrgR + c.bearingToGirderEnd * sX;
  const xMid = (xBrgL + xBrgR) / 2;

  const yDeckTop = 260;
  const deckH = Math.max(12, c.deckSlabThickness * sY);
  const girderH = Math.max(130, c.girderDepth * sY);
  const yGirderTop = yDeckTop + deckH;
  const yGirderBot = yGirderTop + girderH;

  const flareStartL = xGirderL + c.endBlockLength * sX;
  const flareEndL = flareStartL + c.flareLength * sX;
  const flareStartR = xGirderR - c.endBlockLength * sX;
  const flareEndR = flareStartR - c.flareLength * sX;

  // Plan geometry
  const yPlanTop = 670;
  const sPlanY = 0.042;
  const planH = Math.max(260, c.deckWidth * sPlanY);
  const yPlanBot = yPlanTop + planH;
  const cbH = c.crashBarrierWidth * sPlanY;
  const girderCentersY: number[] = [];
  for (let i = 0; i < c.numGirders; i++) {
    girderCentersY.push(yPlanTop + (d.clearCantilever + i * c.girderSpacing) * sPlanY);
  }
  const numSpouts = Math.max(4, Math.floor((c.expJointSpan - 4000) / Math.max(2000, c.drainageSpoutSpacing)));

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="DIMENSION DETAIL OF SUPERSTRUCTURE (SH-1)"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m)`}
    >
      {/* A1 & A2 Axis Bubbles */}
      {[
        { label: 'A1', x: xLeft },
        { label: 'A2', x: xLeft + elevW },
      ].map((ax) => (
        <g key={ax.label}>
          <ellipse cx={ax.x} cy={92} rx={36} ry={22} fill={palette.calloutFill} stroke={palette.border} strokeWidth={1.3} />
          <text x={ax.x} y={98} textAnchor="middle" fill={palette.text} fontSize={18} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">{ax.label}</text>
          <line x1={ax.x} y1={114} x2={ax.x} y2={yGirderBot + 36} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="12 4 3 4" />
          <ellipse cx={ax.x} cy={590} rx={34} ry={20} fill={palette.calloutFill} stroke={palette.border} strokeWidth={1.3} />
          <text x={ax.x} y={596} textAnchor="middle" fill={palette.text} fontSize={17} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">{ax.label}</text>
          <line x1={ax.x} y1={610} x2={ax.x} y2={yPlanBot + 36} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="12 4 3 4" />
        </g>
      ))}

      {/* SECTION 1-1: LONGITUDINAL ELEVATION */}
      <g>
        {/* Wearing coat & Deck slab */}
        <rect x={xLeft + 2} y={yDeckTop - 4} width={elevW - 4} height={4} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={0.8} />
        <rect x={xLeft + 2} y={yDeckTop} width={elevW - 4} height={deckH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.4} />
        {/* Expansion joint recesses */}
        <rect x={xLeft + 2} y={yDeckTop} width={12} height={12} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.0} />
        <line x1={xLeft + 2} y1={yDeckTop} x2={xLeft + 14} y2={yDeckTop + 12} stroke={palette.dim} strokeWidth={0.7} />
        <rect x={xLeft + elevW - 14} y={yDeckTop} width={12} height={12} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.0} />
        <line x1={xLeft + elevW - 14} y1={yDeckTop} x2={xLeft + elevW - 2} y2={yDeckTop + 12} stroke={palette.dim} strokeWidth={0.7} />

        {/* Precast PSC Longitudinal Girder */}
        <rect x={xGirderL} y={yGirderTop} width={xGirderR - xGirderL} height={girderH} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
        {/* Top & bottom flange lines + inclined end-block haunch tapers */}
        <polyline
          points={`${flareStartL},${yGirderTop} ${flareEndL},${yGirderTop + 18} ${flareEndR},${yGirderTop + 18} ${flareStartR},${yGirderTop}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={0.95}
        />
        <polyline
          points={`${flareStartL},${yGirderBot} ${flareEndL},${yGirderBot - 22} ${flareEndR},${yGirderBot - 22} ${flareStartR},${yGirderBot}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={0.95}
        />

        {/* Web flare vertical transition lines terminating cleanly on haunch taper lines */}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const t = i / 6;
          const xL = flareStartL + t * (flareEndL - flareStartL);
          const xR = flareStartR - t * (flareStartR - flareEndR);
          const yTopTaper = yGirderTop + t * 18;
          const yBotTaper = yGirderBot - t * 22;
          return (
            <g key={i}>
              <line x1={xL} y1={yTopTaper} x2={xL} y2={yBotTaper} stroke={palette.concrete} strokeWidth={0.85} />
              <line x1={xR} y1={yTopTaper} x2={xR} y2={yBotTaper} stroke={palette.concrete} strokeWidth={0.85} />
            </g>
          );
        })}

        {/* Bearings & Pedestals under A1 and A2 */}
        {[xBrgL, xBrgR].map((bx, idx) => (
          <g key={idx}>
            <rect x={bx - 8} y={yGirderBot} width={16} height={5} fill={palette.concrete} />
            <rect x={bx - 16} y={yGirderBot + 5} width={32} height={11} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.0} />
          </g>
        ))}

        {/* End Cross Girders & Intermediate Cross Girder */}
        {(() => {
          const ecgW = Math.max(15, c.endCrossGirderThick * sX);
          const icgW = Math.max(13, c.intCrossGirderThick * sX);
          return (
            <>
              <rect
                x={xBrgL - ecgW / 2}
                y={yGirderTop}
                width={ecgW}
                height={girderH - 12}
                fill={palette.concreteFill}
                stroke={palette.concrete}
                strokeWidth={1.2}
              />
              <rect
                x={xBrgR - ecgW / 2}
                y={yGirderTop}
                width={ecgW}
                height={girderH - 12}
                fill={palette.concreteFill}
                stroke={palette.concrete}
                strokeWidth={1.2}
              />
              <rect
                x={xMid - icgW / 2}
                y={yGirderTop}
                width={icgW}
                height={girderH - 12}
                fill={palette.concreteFill}
                stroke={palette.concrete}
                strokeWidth={1.2}
              />
              {showDimensions && (
                <>
                  <DimHorizontal x1={xBrgL - ecgW / 2} x2={xBrgL + ecgW / 2} y={yGirderTop + 44} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={9.2} labelOffsetX={24} />
                  <DimHorizontal x1={xBrgR - ecgW / 2} x2={xBrgR + ecgW / 2} y={yGirderTop + 44} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={9.2} labelOffsetX={-24} />
                  <DimHorizontal x1={xMid - icgW / 2} x2={xMid + icgW / 2} y={yGirderTop + 56} label={`${c.intCrossGirderThick}`} palette={palette} fontSize={9.2} labelOffsetX={24} />
                </>
              )}
            </>
          );
        })()}

        {/* Bearing Centerlines & Top Callouts */}
        <line x1={xBrgL} y1={yDeckTop - 68} x2={xBrgL} y2={yGirderBot + 26} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="10 4 2 4" />
        <line x1={xBrgR} y1={yDeckTop - 68} x2={xBrgR} y2={yGirderBot + 26} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="10 4 2 4" />

        <CadLeaderCallout targetX={xLeft} targetY={204} elbowX={xLeft - 14} elbowY={204} shelfEndX={xLeft - 24} lines={['℄ OF EXP. JOINT']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={xBrgL} targetY={204} elbowX={xBrgL + 16} elbowY={204} shelfEndX={xBrgL + 28} lines={['℄ OF BRG.']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={xBrgR} targetY={204} elbowX={xBrgR - 16} elbowY={204} shelfEndX={xBrgR - 28} lines={['℄ OF BRG.']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={xLeft + elevW} targetY={204} elbowX={xLeft + elevW + 14} elbowY={204} shelfEndX={xLeft + elevW + 24} lines={['℄ OF EXP. JOINT']} palette={palette} fontSize={9.2} />

        {/* Section A-A Cut Flag at Left Expansion Joint */}
        <line x1={xLeft + 8} y1={yDeckTop - 26} x2={xLeft + 8} y2={yDeckTop + deckH + 18} stroke={palette.dim} strokeWidth={0.9} strokeDasharray="6 3" />
        <CadSectionCutFlag x={xLeft + 8} y={yDeckTop - 26} dir="left" label="A" palette={palette} />
        <CadSectionCutFlag x={xLeft + 8} y={yDeckTop + deckH + 18} dir="left" label="A" palette={palette} />

        {/* Labels */}
        <text x={xMid - 360} y={yGirderTop + girderH * 0.48} textAnchor="middle" fill={palette.text} fontSize={11.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
          PRE CAST PSC LONGITUDINAL GIRDER
        </text>
        <CadLeaderCallout
          targetX={xMid}
          targetY={yGirderBot - 16}
          elbowX={xMid + 14}
          elbowY={yGirderBot + 24}
          shelfEndX={xMid + 30}
          lines={[`INTERMEDIATE CROSS GIRDER (${c.intCrossGirderThick})`]}
          palette={palette}
          fontSize={10}
        />
        <CadLeaderCallout
          targetX={xLeft + 1}
          targetY={yDeckTop - 2}
          elbowX={xLeft + 18}
          elbowY={yDeckTop - 22}
          shelfEndX={xLeft + 30}
          lines={[`${c.expJointGap}mm EXP. JOINT`]}
          palette={palette}
          fontSize={9.2}
          mono
        />
        <CadLeaderCallout
          targetX={xLeft + elevW - 1}
          targetY={yDeckTop - 2}
          elbowX={xLeft + elevW - 18}
          elbowY={yDeckTop - 22}
          shelfEndX={xLeft + elevW - 30}
          lines={[`${c.expJointGap}mm EXP. JOINT`]}
          palette={palette}
          fontSize={9.2}
          mono
        />

        {showDimensions && (
          <>
            <DimHorizontal x1={xLeft} x2={xLeft + elevW} y={142} extFromY1={yDeckTop} extFromY2={yDeckTop} label={`${c.expJointSpan} C/C OF EXP. GAP`} palette={palette} fontSize={11.5} />
            <DimHorizontal x1={xBrgL} x2={xBrgR} y={176} extFromY1={yDeckTop} extFromY2={yDeckTop} label={`${c.effectiveSpan} C/C OF BRG.`} palette={palette} fontSize={11.5} />
            <DimHorizontal x1={xLeft} x2={xBrgL} y={176} label={`${c.bearingToExpJoint}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xBrgR} x2={xLeft + elevW} y={176} label={`${c.bearingToExpJoint}`} palette={palette} fontSize={9.5} />
          </>
        )}

        <UnderlinedViewTitle cx={xMid} y={yGirderBot + 62} lines={['SECTION 1-1']} scaleText="(SCALE 1:100)" palette={palette} />
      </g>

      {/* PLAN (SCALE 1:100) */}
      <g>
        <rect x={xLeft} y={yPlanTop} width={elevW} height={planH} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.6} />
        {/* Crash barriers top & bottom */}
        <rect x={xLeft} y={yPlanTop} width={elevW} height={cbH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.0} />
        <rect x={xLeft} y={yPlanBot - cbH} width={elevW} height={cbH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.0} />

        {/* End & Intermediate Cross Girders in Plan */}
        <rect x={xBrgL - 9} y={yPlanTop + cbH} width={18} height={planH - 2 * cbH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.0} />
        <rect x={xBrgR - 9} y={yPlanTop + cbH} width={18} height={planH - 2 * cbH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.0} />
        <rect x={xMid - 7} y={yPlanTop + cbH} width={14} height={planH - 2 * cbH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.0} />

        {/* Longitudinal Girders with End-Block Flare Tapers + Bearings + Abutment Pedestals */}
        {girderCentersY.map((gy, idx) => (
          <g key={idx}>
            {/* Outer flange dashed/solid lines */}
            <line x1={xGirderL} y1={gy - 15} x2={xGirderR} y2={gy - 15} stroke={palette.concrete} strokeWidth={0.95} />
            <line x1={xGirderL} y1={gy + 15} x2={xGirderR} y2={gy + 15} stroke={palette.concrete} strokeWidth={0.95} />
            {/* Tapered web flare lines */}
            <polyline
              points={`${xGirderL},${gy - 13} ${flareStartL},${gy - 13} ${flareEndL},${gy - 6} ${flareEndR},${gy - 6} ${flareStartR},${gy - 13} ${xGirderR},${gy - 13}`}
              fill="none"
              stroke={palette.dim}
              strokeWidth={0.8}
              strokeDasharray="6 3"
            />
            <polyline
              points={`${xGirderL},${gy + 13} ${flareStartL},${gy + 13} ${flareEndL},${gy + 6} ${flareEndR},${gy + 6} ${flareStartR},${gy + 13} ${xGirderR},${gy + 13}`}
              fill="none"
              stroke={palette.dim}
              strokeWidth={0.8}
              strokeDasharray="6 3"
            />
            <line x1={xGirderL} y1={gy} x2={xLeft + elevW + 18} y2={gy} stroke={palette.dim} strokeWidth={0.7} strokeDasharray="10 4 2 4" />
            {/* Bearings & Dark Pedestal Blocks at A1 and A2 */}
            <rect x={xBrgL - 15} y={gy - 16} width={30} height={32} fill={palette.concrete} fillOpacity={0.18} stroke={palette.concrete} strokeWidth={1.2} />
            <circle cx={xBrgL} cy={gy} r={4.5} fill="none" stroke={palette.concrete} strokeWidth={1.0} />
            <rect x={xBrgR - 15} y={gy - 16} width={30} height={32} fill={palette.concrete} fillOpacity={0.18} stroke={palette.concrete} strokeWidth={1.2} />
            <circle cx={xBrgR} cy={gy} r={4.5} fill="none" stroke={palette.concrete} strokeWidth={1.0} />
            <text x={xLeft + elevW + 72} y={gy + 3.5} fill={palette.text} fontSize={8.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
              ℄ OF GIRDER / BRG.
            </text>
          </g>
        ))}

        {/* Jack locations between girders */}
        {girderCentersY.slice(0, -1).map((gy, idx) => {
          const jy = (gy + girderCentersY[idx + 1]) / 2;
          return (
            <g key={idx}>
              {[xBrgL, xBrgR].map((jx, jIdx) => (
                <g key={jIdx}>
                  <circle cx={jx} cy={jy} r={8.5} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.2} />
                  <line x1={jx - 6} y1={jy - 6} x2={jx + 6} y2={jy + 6} stroke={palette.concrete} strokeWidth={1.0} />
                  <line x1={jx + 6} y1={jy - 6} x2={jx - 6} y2={jy + 6} stroke={palette.concrete} strokeWidth={1.0} />
                </g>
              ))}
              <CadLeaderCallout
                targetX={xBrgL + 9}
                targetY={jy}
                elbowX={xBrgL + 26}
                elbowY={jy}
                shelfEndX={xBrgL + 36}
                lines={['℄ OF JACK']}
                palette={palette}
                fontSize={9}
              />
            </g>
          );
        })}

        {/* Section Cut Flags 1-1 (longitudinal), 2-2 (end diaphragm), 3-3 (int diaphragm) */}
        <CadSectionCutFlag x={xLeft - 72} y={girderCentersY[1]} dir="up" label="1" palette={palette} />
        <CadSectionCutFlag x={xLeft + elevW + 178} y={girderCentersY[1]} dir="up" label="1" palette={palette} />
        <CadSectionCutFlag x={xBrgL} y={yPlanTop - 12} dir="right" label="2" palette={palette} />
        <CadSectionCutFlag x={xBrgL} y={yPlanBot + 16} dir="right" label="2" palette={palette} />
        <CadSectionCutFlag x={xMid} y={yPlanTop - 12} dir="right" label="3" palette={palette} />
        <CadSectionCutFlag x={xMid} y={yPlanBot + 16} dir="right" label="3" palette={palette} />

        {/* Top Exp Joint & Bearing Callouts on Plan */}
        <CadLeaderCallout targetX={xLeft} targetY={yPlanTop - 52} elbowX={xLeft - 14} elbowY={yPlanTop - 52} shelfEndX={xLeft - 24} lines={['℄ OF EXP. JOINT']} palette={palette} fontSize={8.8} />
        <CadLeaderCallout targetX={xBrgL} targetY={yPlanTop - 52} elbowX={xBrgL + 16} elbowY={yPlanTop - 52} shelfEndX={xBrgL + 26} lines={['℄ OF BRG.']} palette={palette} fontSize={8.8} />
        <CadLeaderCallout targetX={xBrgR} targetY={yPlanTop - 52} elbowX={xBrgR - 16} elbowY={yPlanTop - 52} shelfEndX={xBrgR - 26} lines={['℄ OF BRG.']} palette={palette} fontSize={8.8} />
        <CadLeaderCallout targetX={xLeft + elevW} targetY={yPlanTop - 52} elbowX={xLeft + elevW + 14} elbowY={yPlanTop - 52} shelfEndX={xLeft + elevW + 24} lines={['℄ OF EXP. JOINT']} palette={palette} fontSize={8.8} />

        {/* Drainage spouts along edges */}
        {Array.from({ length: numSpouts }).map((_, i) => {
          const sx = xBrgL + (i + 0.8) * c.drainageSpoutSpacing * sX;
          if (sx > xBrgR - 40) return null;
          return (
            <g key={i}>
              <rect x={sx - 7} y={yPlanTop + cbH + 2} width={14} height={9} fill={palette.bg} stroke={palette.concrete} strokeWidth={0.9} />
              <rect x={sx - 7} y={yPlanBot - cbH - 11} width={14} height={9} fill={palette.bg} stroke={palette.concrete} strokeWidth={0.9} />
            </g>
          );
        })}

        {showDimensions && (
          <>
            <DimHorizontal x1={xLeft} x2={xLeft + elevW} y={yPlanTop - 32} extFromY1={yPlanTop} extFromY2={yPlanTop} label={`${c.expJointSpan} EXP. JOINT TO EXP. JOINT`} palette={palette} fontSize={11} />
            <DimVertical x={xLeft - 56} y1={yPlanTop} y2={yPlanBot} extFromX1={xLeft} extFromX2={xLeft} label={`${c.deckWidth} DECK WIDTH`} palette={palette} fontSize={10.5} />
            <DimVertical x={xLeft - 24} y1={yPlanTop} y2={yPlanTop + cbH} extFromX1={xLeft} extFromX2={xLeft} label={`${c.crashBarrierWidth}`} palette={palette} fontSize={8.8} labelOffsetY={-16} />
            <DimVertical x={xLeft - 24} y1={yPlanTop + cbH} y2={yPlanBot - cbH} extFromX1={xLeft} extFromX2={xLeft} label={`${c.carriagewayWidth} CARRIAGEWAY`} palette={palette} fontSize={10} />
            <DimVertical x={xLeft - 24} y1={yPlanBot - cbH} y2={yPlanBot} extFromX1={xLeft} extFromX2={xLeft} label={`${c.crashBarrierWidth}`} palette={palette} fontSize={8.8} labelOffsetY={16} />
            <DimVertical x={xLeft + elevW + 44} y1={yPlanTop} y2={girderCentersY[0]} extFromX1={xLeft + elevW} extFromX2={xLeft + elevW} label={`${d.clearCantilever}`} palette={palette} fontSize={9.5} />
            {girderCentersY.slice(0, -1).map((gy, idx) => (
              <DimVertical
                key={idx}
                x={xLeft + elevW + 44}
                y1={gy}
                y2={girderCentersY[idx + 1]}
                extFromX1={xLeft + elevW}
                extFromX2={xLeft + elevW}
                label={`${c.girderSpacing}`}
                palette={palette}
                fontSize={10.5}
              />
            ))}
            <DimVertical x={xLeft + elevW + 44} y1={girderCentersY[girderCentersY.length - 1]} y2={yPlanBot} extFromX1={xLeft + elevW} extFromX2={xLeft + elevW} label={`${d.clearCantilever}`} palette={palette} fontSize={9.5} />
            <DimHorizontal
              x1={xBrgL + 0.8 * c.drainageSpoutSpacing * sX}
              x2={xBrgL + 1.8 * c.drainageSpoutSpacing * sX}
              y={yPlanBot - cbH - 34}
              label={`${c.drainageSpoutSpacing} (TYP.)`}
              palette={palette}
              fontSize={9.5}
            />
          </>
        )}

        <CadLeaderCallout
          targetX={xMid + 7}
          targetY={yPlanTop + 92}
          elbowX={xMid + 26}
          elbowY={yPlanTop + 72}
          shelfEndX={xMid + 42}
          lines={['CAST-IN-SITU RCC INTERMEDIATE CROSS GIRDER']}
          palette={palette}
          fontSize={10}
        />
        <CadLeaderCallout
          targetX={xLeft + 460}
          targetY={girderCentersY[2] - 15}
          elbowX={xLeft + 490}
          elbowY={girderCentersY[2] - 42}
          shelfEndX={xLeft + 510}
          lines={['PRE CAST PSC LONGITUDINAL GIRDER (TYP.)']}
          palette={palette}
          fontSize={9.8}
        />
        <CadLeaderCallout
          targetX={xLeft + 240}
          targetY={yPlanBot - cbH / 2}
          elbowX={xLeft + 260}
          elbowY={yPlanBot + 24}
          shelfEndX={xLeft + 278}
          lines={[`CRASH BARRIER (${c.crashBarrierWidth} mm)`]}
          palette={palette}
          fontSize={10}
        />
        <UnderlinedViewTitle cx={xMid} y={yPlanBot + 52} lines={['PLAN']} scaleText="(SCALE 1:100)" palette={palette} />
      </g>

      {/* SECTION A-A (EXPANSION JOINT DETAIL) */}
      <g transform="translate(210, 1140)">
        <rect x={0} y={40} width={350} height={14} fill={palette.concrete} />
        <polygon points="0,54 350,54 350,152 248,152 178,108 0,108" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        <CadBreakLine x1={0} y1={34} x2={0} y2={116} palette={palette} zigSize={7} />
        <rect x={314} y={40} width={36} height={36} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.3} />
        <line x1={314} y1={40} x2={350} y2={76} stroke={palette.dim} strokeWidth={0.8} />
        <line x1={350} y1={40} x2={314} y2={76} stroke={palette.dim} strokeWidth={0.8} />
        <line x1={354} y1={-4} x2={354} y2={175} stroke={palette.dim} strokeWidth={0.9} strokeDasharray="10 3 2 3" />
        <line x1={358} y1={40} x2={358} y2={152} stroke={palette.concrete} strokeWidth={1.2} strokeDasharray="4 3" />

        <CadLeaderCallout
          targetX={155}
          targetY={42}
          elbowX={172}
          elbowY={12}
          shelfEndX={192}
          lines={[`${c.wearingCoatThickness}mm THICK WEARING COAT`]}
          palette={palette}
          fontSize={10}
        />
        <CadLeaderCallout
          targetX={115}
          targetY={82}
          elbowX={90}
          elbowY={134}
          shelfEndX={72}
          lines={[`RCC CAST-IN-SITU DECK SLAB (${c.deckSlabThickness}mm)`]}
          palette={palette}
          fontSize={10}
        />
        <CadLeaderCallout
          targetX={354}
          targetY={14}
          elbowX={372}
          elbowY={14}
          shelfEndX={386}
          lines={[`℄ OF EXP. JOINT`]}
          palette={palette}
          fontSize={9.8}
        />
        <CadLeaderCallout
          targetX={332}
          targetY={58}
          elbowX={372}
          elbowY={68}
          shelfEndX={388}
          lines={['RECESS FOR EXPANSION JOINT', `SIZE ${c.expRecessSize}x${c.expRecessSize}`]}
          palette={palette}
          fontSize={9.8}
        />

        {showDimensions && (
          <>
            <DimHorizontal x1={350} x2={358} y={32} label={`${c.expJointGap}mm EXP. JOINT`} palette={palette} fontSize={9.2} labelOffsetX={56} />
            <DimHorizontal x1={178} x2={248} y={178} extFromY1={108} extFromY2={152} label={`${suite.deckSlab.endHaunchLen}`} palette={palette} fontSize={10} />
            <DimHorizontal x1={248} x2={350} y={178} extFromY1={152} extFromY2={152} label={`${suite.deckSlab.endThickenedSpan}`} palette={palette} fontSize={10} />
          </>
        )}
        <UnderlinedViewTitle cx={180} y={230} lines={['SECTION A-A']} scaleText="(SCALE 1:25)" palette={palette} />
      </g>

      {/* NOTES BOX (Bottom Right) */}
      <g transform="translate(1540, 1210)">
        <rect x={0} y={0} width={720} height={152} fill={palette.bg} stroke={palette.border} strokeWidth={1.3} />
        <text x={18} y={28} fill={palette.text} fontSize={13} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        <text x={18} y={56} fill={palette.text} fontSize={10.8} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE MENTIONED.</text>
        <text x={18} y={82} fill={palette.text} fontSize={10.8} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">2. DIMENSIONS ARE NOT TO BE SCALED, ONLY WRITTEN DIMENSIONS SHALL BE FOLLOWED.</text>
        <text x={18} y={108} fill={palette.text} fontSize={10.8} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">3. ⊗ SHOWN JACK LOCATION IN PLAN ({c.numGirders - 1} JACKS PER END, {c.jackSpacing}mm FROM GIRDER ℄).</text>
        <text x={18} y={134} fill={palette.mutedText} fontSize={10.2} fontWeight={600} fontFamily="JetBrains Mono, monospace">
          CONCRETE: PRECAST {c.concreteGradePrecast} · CAST-IN-SITU {c.concreteGradeCastInSitu} · STEEL: {c.steelGrade} · CABLES: {c.cableType}
        </text>
      </g>
    </SuiteSheetFrame>
  );
};

/**
 * SHEET 02: DIMENSION DETAIL OF SUPERSTRUCTURE (SH-2)
 * Section 1-1 (Int. Cross Girder), Section 2-2 (End Cross Girder + Jacks), Detail "X", Detail "E", Notes 1-9
 */
export const SuperstructureDimSh2Svg: React.FC<DimSheetProps> = ({
  suite,
  titleBlock,
  palette,
  showDimensions,
}) => {
  const c = suite.common;
  const d = computeBridgeDerivedMetrics(c);

  const renderTransverseSection = (
    ox: number,
    oy: number,
    title: string,
    isEndSection: boolean
  ) => {
    const s = 0.082;
    const deckW = c.deckWidth * s;
    const cbW = c.crashBarrierWidth * s;
    const slabH = Math.max(15, c.deckSlabThickness * s);
    const wcH = Math.max(5, c.wearingCoatThickness * s);
    const girderH = c.girderDepth * s;
    const camberDrop = (c.carriagewayWidth / 2) * (c.crossSlopePct / 100) * s;

    const xL = ox;
    const xR = ox + deckW;
    const xMid = ox + deckW / 2;
    const yDeckCrown = oy;

    const girderXs: number[] = [];
    for (let i = 0; i < c.numGirders; i++) {
      girderXs.push(xL + (d.clearCantilever + i * c.girderSpacing) * s);
    }

    return (
      <g>
        {/* Crowned Deck Slab + Wearing Coat */}
        <polygon
          points={`${xL + cbW},${yDeckCrown + camberDrop} ${xMid},${yDeckCrown} ${xR - cbW},${yDeckCrown + camberDrop} ${xR - cbW},${yDeckCrown + camberDrop - wcH} ${xMid},${yDeckCrown - wcH} ${xL + cbW},${yDeckCrown + camberDrop - wcH}`}
          fill={palette.concreteFill}
          stroke={palette.concrete}
          strokeWidth={1.0}
        />
        <polygon
          points={`${xL},${yDeckCrown + camberDrop + 4} ${xMid},${yDeckCrown} ${xR},${yDeckCrown + camberDrop + 4} ${xR},${yDeckCrown + camberDrop + 4 + slabH} ${xMid},${yDeckCrown + slabH} ${xL},${yDeckCrown + camberDrop + 4 + slabH}`}
          fill={palette.bg}
          stroke={palette.concrete}
          strokeWidth={1.6}
        />

        {/* Crash Barriers (Left & Right) */}
        <polygon
          points={`${xL},${yDeckCrown + camberDrop + 4} ${xL + cbW},${yDeckCrown + camberDrop + 4} ${xL + cbW},${yDeckCrown + camberDrop - 16} ${xL + cbW * 0.65},${yDeckCrown + camberDrop - 30} ${xL + cbW * 0.45},${yDeckCrown + camberDrop - 88} ${xL + 4},${yDeckCrown + camberDrop - 88}`}
          fill={palette.concreteFill}
          stroke={palette.concrete}
          strokeWidth={1.4}
        />
        <polygon
          points={`${xR},${yDeckCrown + camberDrop + 4} ${xR - cbW},${yDeckCrown + camberDrop + 4} ${xR - cbW},${yDeckCrown + camberDrop - 16} ${xR - cbW * 0.65},${yDeckCrown + camberDrop - 30} ${xR - cbW * 0.45},${yDeckCrown + camberDrop - 88} ${xR - 4},${yDeckCrown + camberDrop - 88}`}
          fill={palette.concreteFill}
          stroke={palette.concrete}
          strokeWidth={1.4}
        />

        {/* Drainage Spout Pipes & Drip Course Notches under Left & Right Cantilevers */}
        <g>
          {/* Left Drip Course groove */}
          <path
            d={`M${xL + 8},${yDeckCrown + camberDrop + 4 + slabH} A 3.5 3.5 0 0 1 ${xL + 15},${yDeckCrown + camberDrop + 4 + slabH}`}
            fill={palette.bg}
            stroke={palette.concrete}
            strokeWidth={1.1}
          />
          {/* Right Drip Course groove */}
          <path
            d={`M${xR - 15},${yDeckCrown + camberDrop + 4 + slabH} A 3.5 3.5 0 0 1 ${xR - 8},${yDeckCrown + camberDrop + 4 + slabH}`}
            fill={palette.bg}
            stroke={palette.concrete}
            strokeWidth={1.1}
          />
          {/* Left Drainage Spout Pipe */}
          <polyline
            points={`${xL + cbW + 5},${yDeckCrown + camberDrop - 1} ${xL + cbW + 5},${yDeckCrown + camberDrop + slabH + 22} ${xL + cbW + 20},${yDeckCrown + camberDrop + slabH + 38}`}
            fill="none"
            stroke={palette.concrete}
            strokeWidth={2.4}
          />
          {/* Right Drainage Spout Pipe */}
          <polyline
            points={`${xR - cbW - 5},${yDeckCrown + camberDrop - 1} ${xR - cbW - 5},${yDeckCrown + camberDrop + slabH + 22} ${xR - cbW - 20},${yDeckCrown + camberDrop + slabH + 38}`}
            fill="none"
            stroke={palette.concrete}
            strokeWidth={2.4}
          />
        </g>

        {/* Cross Girder Diaphragm Web between Girders */}
        <rect
          x={girderXs[0]}
          y={yDeckCrown + slabH + 4}
          width={girderXs[girderXs.length - 1] - girderXs[0]}
          height={girderH - (isEndSection ? 18 : 30)}
          fill={palette.concreteFill}
          fillOpacity={0.55}
          stroke={palette.concrete}
          strokeWidth={1.2}
        />

        {/* Structure Crown Centerline */}
        <line x1={xMid} y1={yDeckCrown - 95} x2={xMid} y2={yDeckCrown + slabH + 16} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="10 3 2 3" />
        <text x={xMid} y={yDeckCrown - 144} textAnchor="middle" fill={palette.text} fontSize={8.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
          ℄ OF STRUCTURE
        </text>

        {/* Longitudinal Girders */}
        {girderXs.map((gx, idx) => (
          <g key={idx}>
            {/* In Section 1-1, show shaded end-block projection behind midspan I-girder */}
            {!isEndSection && (
              <polygon
                points={buildEndBlockPolygon(gx, yDeckCrown + slabH + 3, c, s)}
                fill={palette.dim}
                fillOpacity={0.16}
                stroke={palette.concrete}
                strokeWidth={0.9}
              />
            )}
            <polygon
              points={
                isEndSection
                  ? buildEndBlockPolygon(gx, yDeckCrown + slabH + 3, c, s)
                  : buildIGirderPolygon(gx, yDeckCrown + slabH + 3, c, s)
              }
              fill={palette.bg}
              stroke={palette.concrete}
              strokeWidth={1.6}
            />
            {/* Girder Centerline */}
            <line
              x1={gx}
              y1={yDeckCrown + slabH}
              x2={gx}
              y2={yDeckCrown + slabH + girderH + 52}
              stroke={palette.dim}
              strokeWidth={0.8}
              strokeDasharray="10 3 2 3"
            />
            {idx === 0 && (
              <text x={gx - 6} y={yDeckCrown + slabH + girderH + 66} textAnchor="middle" fill={palette.mutedText} fontSize={8.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                ℄ OF GIRDER
              </text>
            )}
            {/* Bearings under End Section */}
            {isEndSection && (
              <g>
                <rect x={gx - 18} y={yDeckCrown + slabH + girderH + 3} width={36} height={11} fill={palette.concrete} />
                <rect x={gx - 34} y={yDeckCrown + slabH + girderH + 14} width={68} height={20} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />
              </g>
            )}
          </g>
        ))}

        {/* Jack Arrows under End Cross Girder */}
        {isEndSection &&
          girderXs.slice(0, -1).map((gx, idx) => {
            const jx = (gx + girderXs[idx + 1]) / 2;
            const jy = yDeckCrown + slabH + girderH - 15;
            return (
              <g key={idx}>
                <line x1={jx} y1={jy + 56} x2={jx} y2={jy} stroke={palette.concrete} strokeWidth={1.6} />
                <polygon points={`${jx},${jy} ${jx - 6},${jy + 18} ${jx + 6},${jy + 18}`} fill={palette.concrete} />
                <text x={jx + 10} y={jy + 54} fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">℄ OF JACK</text>
              </g>
            );
          })}

        {/* Crisp CAD Leader Callouts */}
        <CadLeaderCallout
          targetX={xL + 11}
          targetY={yDeckCrown + camberDrop + 4 + slabH + 2}
          elbowX={xL - 18}
          elbowY={yDeckCrown + camberDrop + slabH + 28}
          shelfEndX={xL - 30}
          lines={['DRIP COURSE (TYP.)']}
          palette={palette}
          fontSize={9}
        />
        <CadLeaderCallout
          targetX={xL + cbW + 18}
          targetY={yDeckCrown + camberDrop + slabH + 36}
          elbowX={xL - 18}
          elbowY={yDeckCrown + camberDrop + slabH + 56}
          shelfEndX={xL - 30}
          lines={['DRAINAGE SPOUT (TYP.)']}
          palette={palette}
          fontSize={9}
        />
        <CadLeaderCallout
          targetX={xMid - 85}
          targetY={yDeckCrown + slabH * 0.55}
          elbowX={xMid - 105}
          elbowY={yDeckCrown - 46}
          shelfEndX={xMid - 125}
          lines={[`${c.deckSlabThickness}mm THICK CAST-IN-SITU`, 'RCC DECK SLAB']}
          palette={palette}
          fontSize={9.2}
        />
        <CadLeaderCallout
          targetX={xMid + 75}
          targetY={yDeckCrown - wcH * 0.4}
          elbowX={xMid + 95}
          elbowY={yDeckCrown - 68}
          shelfEndX={xMid + 115}
          lines={[`${c.wearingCoatThickness}mm THICK RCC`, 'WEARING COAT']}
          palette={palette}
          fontSize={9.2}
        />
        <text x={xMid - 118} y={yDeckCrown - 12} fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">
          ← SLOPE {c.crossSlopePct}%
        </text>
        <text x={xMid + 58} y={yDeckCrown - 12} fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="JetBrains Mono, monospace">
          SLOPE {c.crossSlopePct}% →
        </text>

        <CadLeaderCallout
          targetX={xR - cbW * 0.35}
          targetY={yDeckCrown - 54}
          elbowX={xR + 16}
          elbowY={yDeckCrown - 54}
          shelfEndX={xR + 28}
          lines={['RCC CRASH BARRIER (TYP.)']}
          palette={palette}
          fontSize={9.5}
        />
        {/* Multi-dot horizontal leader across Cross Girder bays */}
        <CadLeaderCallout
          targetX={(girderXs[1] + girderXs[2]) / 2}
          targetY={yDeckCrown + slabH + girderH * 0.34}
          elbowX={xR + 14}
          elbowY={yDeckCrown + slabH + girderH * 0.34}
          shelfEndX={xR + 28}
          marker="dot"
          extraDots={[{ x: (girderXs[0] + girderXs[1]) / 2, y: yDeckCrown + slabH + girderH * 0.34 }]}
          lines={
            isEndSection
              ? ['CAST-IN-SITU RCC', 'END CROSS GIRDER']
              : ['CAST-IN-SITU RCC', 'INT. CROSS GIRDER']
          }
          palette={palette}
          fontSize={9.5}
        />
        {/* 3-dot horizontal leader across all 3 Precast Longitudinal Girders */}
        <CadLeaderCallout
          targetX={girderXs[2]}
          targetY={yDeckCrown + slabH + girderH * 0.72}
          elbowX={xR + 14}
          elbowY={yDeckCrown + slabH + girderH * 0.72}
          shelfEndX={xR + 28}
          marker="dot"
          extraDots={[
            { x: girderXs[0], y: yDeckCrown + slabH + girderH * 0.72 },
            { x: girderXs[1], y: yDeckCrown + slabH + girderH * 0.72 },
          ]}
          lines={['PRE CAST PSC', 'LONGITUDINAL GIRDER (TYP.)']}
          palette={palette}
          fontSize={9.5}
        />

        {showDimensions && (
          <>
            <DimHorizontal x1={xL} x2={xR} y={yDeckCrown - 126} extFromY1={yDeckCrown - 88} extFromY2={yDeckCrown - 88} label={`${c.deckWidth} DECK WIDTH`} palette={palette} fontSize={10.8} />
            <DimHorizontal x1={xL + cbW} x2={xR - cbW} y={yDeckCrown - 98} extFromY1={yDeckCrown - 88} extFromY2={yDeckCrown - 88} label={`${c.carriagewayWidth} CARRIAGEWAY`} palette={palette} fontSize={10.2} />
            <DimHorizontal x1={xL} x2={xL + cbW} y={yDeckCrown - 98} label={`${c.crashBarrierWidth}`} palette={palette} fontSize={8.8} />
            <DimHorizontal x1={xR - cbW} x2={xR} y={yDeckCrown - 98} label={`${c.crashBarrierWidth}`} palette={palette} fontSize={8.8} />
            <DimHorizontal x1={girderXs[0]} x2={girderXs[1]} y={yDeckCrown + slabH + girderH * 0.52} label={`${c.girderSpacing} (TYP.)`} palette={palette} fontSize={9.8} />
            <DimVertical x={girderXs[girderXs.length - 1] - 56} y1={yDeckCrown + slabH + 3} y2={yDeckCrown + slabH + girderH + 3} label={`${c.girderDepth}`} palette={palette} fontSize={9.8} />
            {isEndSection && (
              <DimHorizontal
                x1={(girderXs[1] + girderXs[2]) / 2}
                x2={girderXs[2]}
                y={yDeckCrown + slabH + girderH + 54}
                label={`${c.jackSpacing} (TYP.)`}
                palette={palette}
                fontSize={9.2}
              />
            )}
          </>
        )}

        <UnderlinedViewTitle
          cx={xMid}
          y={yDeckCrown + slabH + girderH + 90}
          lines={[title]}
          scaleText="(SCALE 1:50)"
          palette={palette}
        />
      </g>
    );
  };

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="DIMENSION DETAIL OF SUPERSTRUCTURE (SH-2)"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m)`}
    >
      {/* Left Top: Section 1-1 */}
      {renderTransverseSection(235, 250, 'SECTION 1-1', false)}

      {/* Left Bottom: Section 2-2 */}
      {renderTransverseSection(235, 965, 'SECTION 2-2', true)}

      {/* Right Top: DETAIL "X" (Longitudinal End Recess & Bearing Detail) */}
      <g transform="translate(1395, 118)">
        {/* Slab + Wearing coat + End Cross Girder + Longitudinal Girder */}
        <rect x={80} y={96} width={500} height={8} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={0.9} />
        <rect x={80} y={104} width={500} height={26} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
        <rect x={80} y={104} width={22} height={22} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.1} />
        <line x1={80} y1={104} x2={102} y2={126} stroke={palette.dim} strokeWidth={0.7} />
        <line x1={102} y1={104} x2={80} y2={126} stroke={palette.dim} strokeWidth={0.7} />

        {/* Girder body */}
        <rect x={102} y={130} width={478} height={280} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
        {/* End Cross Girder */}
        <rect x={132} y={130} width={44} height={240} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />
        {/* Top & Bottom Haunch Taper Lines + Vertical Web Flare Lines */}
        <polyline points="320,130 476,154 580,154" fill="none" stroke={palette.concrete} strokeWidth={1.0} />
        <polyline points="320,410 476,382 580,382" fill="none" stroke={palette.concrete} strokeWidth={1.0} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const t = i / 6;
          const fx = 320 + i * 26;
          const fyTop = 130 + t * 24;
          const fyBot = 410 - t * 28;
          return <line key={i} x1={fx} y1={fyTop} x2={fx} y2={fyBot} stroke={palette.concrete} strokeWidth={0.9} />;
        })}
        {/* Right Break Line */}
        <CadBreakLine x1={580} y1={88} x2={580} y2={420} palette={palette} zigSize={8} />

        {/* Spherical Bearing + Pedestal */}
        <rect x={128} y={410} width={52} height={14} fill={palette.concrete} />
        <rect x={110} y={424} width={88} height={42} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.4} />

        {/* Centerlines & Section E-E Cut Flags */}
        <line x1={80} y1={22} x2={80} y2={200} stroke={palette.dim} strokeWidth={0.85} strokeDasharray="10 3 2 3" />
        <line x1={154} y1={22} x2={154} y2={475} stroke={palette.dim} strokeWidth={0.85} strokeDasharray="10 3 2 3" />
        <CadSectionCutFlag x={66} y={270} dir="down" label="E" palette={palette} />
        <CadSectionCutFlag x={548} y={270} dir="down" label="E" palette={palette} />

        <CadLeaderCallout targetX={80} targetY={26} elbowX={66} elbowY={26} shelfEndX={56} lines={['℄ OF EXP. JOINT']} palette={palette} fontSize={8.8} />
        <CadLeaderCallout targetX={154} targetY={26} elbowX={170} elbowY={26} shelfEndX={182} lines={['℄ OF BRG.']} palette={palette} fontSize={8.8} />
        <CadLeaderCallout targetX={91} targetY={115} elbowX={58} elbowY={115} shelfEndX={46} lines={['RECESS FOR EXP. JOINT', `SIZE ${c.expRecessSize}x${c.expRecessSize}`]} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={132} targetY={235} elbowX={68} elbowY={235} shelfEndX={54} lines={['CAST-IN-SITU RCC', 'END CROSS GIRDER']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={128} targetY={417} elbowX={68} elbowY={417} shelfEndX={54} lines={['SPHERICAL BEARING']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={530} targetY={98} elbowX={594} elbowY={84} shelfEndX={608} lines={[`${c.wearingCoatThickness}mm WEARING COAT`]} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={530} targetY={118} elbowX={594} elbowY={118} shelfEndX={608} lines={[`${c.deckSlabThickness}mm DECK SLAB`]} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={375} targetY={398} elbowX={395} elbowY={444} shelfEndX={412} lines={['PRE CAST PSC LONGITUDINAL GIRDER (TYP.)']} palette={palette} fontSize={9.5} />

        {showDimensions && (
          <>
            <DimHorizontal x1={80} x2={154} y={64} label={`${c.bearingToExpJoint}`} palette={palette} fontSize={9.8} />
            <DimHorizontal x1={154} x2={320} y={64} label={`${d.endBlockPastBearing}`} palette={palette} fontSize={9.8} />
            <DimHorizontal x1={320} x2={476} y={64} label={`${c.flareLength}`} palette={palette} fontSize={9.8} />
            <DimHorizontal x1={102} x2={154} y={325} label={`${c.bearingToGirderEnd}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={132} x2={176} y={356} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={9.2} />
            <DimVertical x={622} y1={104} y2={410} extFromX1={580} extFromX2={580} label={`${d.totalStructureDepth}`} palette={palette} fontSize={10.2} />
          </>
        )}
        <UnderlinedViewTitle cx={340} y={505} lines={['DETAIL "X"']} scaleText="(SCALE 1:50)" palette={palette} />
      </g>

      {/* Right Middle: DETAIL "E" (Plan at End Cross Girder / Bearing / Jack) */}
      <g transform="translate(1395, 718)">
        {/* Full 900 bottom flange continuation + shaded flange overhangs outside 300 tapered web */}
        <rect x={100} y={90} width={420} height={100} fill={palette.dim} fillOpacity={0.18} stroke={palette.concrete} strokeWidth={1.3} />
        {/* Girder end block & flare web plan */}
        <polygon points="100,90 290,90 480,118 520,118 520,162 480,162 290,190 100,190" fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
        {/* Herringbone joint hatch at End Cross Girder connection */}
        <rect x={132} y={84} width={44} height={8} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={0.8} />
        <rect x={132} y={188} width={44} height={8} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={0.8} />

        <line x1={68} y1={140} x2={540} y2={140} stroke={palette.dim} strokeWidth={0.8} strokeDasharray="12 4 2 4" />
        <line x1={154} y1={12} x2={154} y2={266} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="8 3 2 3" />

        {/* End Cross Girder perpendicular strip + Top/Bottom/Right Break Lines */}
        <rect x={132} y={24} width={44} height={60} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />
        <rect x={132} y={196} width={44} height={60} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />
        <CadBreakLine x1={126} y1={24} x2={182} y2={24} palette={palette} zigSize={5} />
        <CadBreakLine x1={126} y1={256} x2={182} y2={256} palette={palette} zigSize={5} />
        <CadBreakLine x1={520} y1={84} x2={520} y2={196} palette={palette} zigSize={6} />

        {/* Bearing pad circle at intersection */}
        <rect x={138} y={124} width={32} height={32} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.0} strokeDasharray="4 2" />
        <circle cx={154} cy={140} r={6} fill="none" stroke={palette.concrete} strokeWidth={1.0} />

        {/* Jack symbols */}
        <circle cx={154} cy={58} r={9} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.2} />
        <line x1={148} y1={52} x2={160} y2={64} stroke={palette.concrete} strokeWidth={1} />
        <line x1={160} y1={52} x2={148} y2={64} stroke={palette.concrete} strokeWidth={1} />
        <circle cx={154} cy={224} r={9} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.2} />
        <line x1={148} y1={218} x2={160} y2={230} stroke={palette.concrete} strokeWidth={1} />
        <line x1={160} y1={218} x2={148} y2={230} stroke={palette.concrete} strokeWidth={1} />

        {showDimensions && (
          <>
            <DimHorizontal x1={100} x2={154} y={10} label={`${c.bearingToGirderEnd}`} palette={palette} fontSize={9} labelOffsetX={-24} />
            <DimHorizontal x1={132} x2={176} y={-8} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={9.5} />
            <DimVertical x={66} y1={58} y2={140} label={`${c.jackOffsetFromGirder}`} palette={palette} fontSize={9.5} />
            <DimVertical x={66} y1={140} y2={224} label={`${c.jackOffsetFromGirder}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={154} x2={290} y={278} extFromY1={190} extFromY2={190} label={`${d.endBlockPastBearing}`} palette={palette} fontSize={9.8} />
            <DimHorizontal x1={290} x2={480} y={278} extFromY1={190} extFromY2={162} label={`${c.flareLength}`} palette={palette} fontSize={9.8} />
            <DimVertical x={552} y1={118} y2={162} label={`${c.webThickness}`} palette={palette} fontSize={9.5} />
            <DimVertical x={592} y1={90} y2={190} label={`${c.bottomFlangeWidth}`} palette={palette} fontSize={9.5} />
          </>
        )}
        <CadLeaderCallout
          targetX={176}
          targetY={46}
          elbowX={202}
          elbowY={46}
          shelfEndX={216}
          lines={[`${c.endCrossGirderThick} THICK CAST-IN-SITU RCC END CROSS GIRDER`]}
          palette={palette}
          fontSize={9.4}
        />
        <CadLeaderCallout
          targetX={163}
          targetY={58}
          elbowX={202}
          elbowY={70}
          shelfEndX={216}
          lines={['℄ OF JACK / BEARING / END CROSS GIRDER']}
          palette={palette}
          fontSize={8.8}
        />
        <CadLeaderCallout
          targetX={330}
          targetY={140}
          elbowX={350}
          elbowY={222}
          shelfEndX={366}
          lines={['PRE CAST PSC LONGITUDINAL GIRDER']}
          palette={palette}
          fontSize={9.4}
        />
        <UnderlinedViewTitle cx={310} y={322} lines={['DETAIL "E"']} scaleText="(SCALE 1:50)" palette={palette} />
      </g>

      {/* Right Bottom: GENERAL NOTES (1–9) */}
      <g transform="translate(1310, 1110)">
        <text x={0} y={18} fill={palette.text} fontSize={15} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        {[
          '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE MENTIONED.',
          '2. DIMENSIONS ARE NOT TO BE SCALED, ONLY WRITTEN DIMENSIONS SHALL BE FOLLOWED.',
          `3. GRADE OF CONCRETE: a) CAST-IN-SITU (SUPERSTRUCTURE) ${c.concreteGradeCastInSitu}   b) PRE-CAST (SUPERSTRUCTURE) ${c.concreteGradePrecast}`,
          `4. CLEAR COVER TO OUTERMOST STEEL: a) CAST-IN-SITU ${c.clearCoverCastInSitu}mm   b) PRE-CAST ${c.clearCoverPrecast}mm`,
          `5. REINFORCING STEEL SHALL BE HYSD (TMT) BARS (GRADE ${c.steelGrade}) CONFORMING TO TABLE 18.1 OF IRC: 112-2020.`,
          `6. ${c.cableType} TYPE HT CABLES SHALL BE USED FOR PRESTRESSING.`,
          '7. THE LOCATION OF JACK IS SHOWN AS ⊗ IN PLAN AND ARROW IN ELEVATION.',
          '8. LIFTING STRAP HAS BEEN USED FOR LIFTING OF GIRDER.',
          `9. SHUTTERING TYPE — MS PLATE & ITS WEIGHT ${c.shutteringWeightKgPerM2} KG/M² CONSIDERED IN DESIGN; SHALL NOT BE EXCEEDED.`,
        ].map((line, i) => (
          <text key={i} x={0} y={44 + i * 24} fill={palette.text} fontSize={10.2} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
            {line}
          </text>
        ))}
      </g>
    </SuiteSheetFrame>
  );
};

/**
 * SHEET 03: DIMENSION DETAIL OF LONGITUDINAL GIRDER
 * Section 1-1, Plan (Scale 1:100), Sections 2-2, 3-3, 4-4 (Scale 1:25), Notes 1-7
 */
export const LongitudinalGirderDimSvg: React.FC<DimSheetProps> = ({
  suite,
  titleBlock,
  palette,
  showDimensions,
}) => {
  const c = suite.common;
  const d = computeBridgeDerivedMetrics(c);

  const xLeft = 180;
  const girderW = 1920;
  const sX = girderW / Math.max(10000, c.girderLength);
  const xBrgL = xLeft + c.bearingToGirderEnd * sX;
  const xBrgR = xLeft + (c.girderLength - c.bearingToGirderEnd) * sX;
  const xMid = (xBrgL + xBrgR) / 2;
  const xFlareSL = xLeft + c.endBlockLength * sX;
  const xFlareEL = xFlareSL + c.flareLength * sX;
  const xFlareSR = xLeft + girderW - c.endBlockLength * sX;
  const xFlareER = xFlareSR - c.flareLength * sX;

  const yElevTop = 152;
  const elevH = 128;

  const yPlanMid = 536;
  const planHalfTop = 26;
  const planHalfWeb = 9;

  // Cross sections scale
  const secScale = 0.165;
  const secYTop = 938;

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="DIMENSION DETAIL OF LONGITUDINAL GIRDER"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m)`}
    >
      {/* SECTION 1-1: FULL GIRDER ELEVATION */}
      <g>
        {/* Deck slab over girder */}
        <rect x={xLeft - 14} y={yElevTop - 16} width={girderW + 28} height={16} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.2} />
        <rect x={xLeft} y={yElevTop} width={girderW} height={elevH} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.6} />

        {/* Flange lines + inclined end-block haunch tapers */}
        <polyline
          points={`${xFlareSL},${yElevTop} ${xFlareEL},${yElevTop + 14} ${xFlareER},${yElevTop + 14} ${xFlareSR},${yElevTop}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={0.95}
        />
        <polyline
          points={`${xFlareSL},${yElevTop + elevH} ${xFlareEL},${yElevTop + elevH - 18} ${xFlareER},${yElevTop + elevH - 18} ${xFlareSR},${yElevTop + elevH}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={0.95}
        />

        {/* End & Int Cross Girder diaphragms */}
        <rect x={xBrgL - 9} y={yElevTop} width={18} height={elevH - 10} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.1} />
        <rect x={xBrgR - 9} y={yElevTop} width={18} height={elevH - 10} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.1} />
        <rect x={xMid - 7} y={yElevTop} width={14} height={elevH - 10} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.1} />

        {/* Bearing Centerlines */}
        <line x1={xBrgL} y1={52} x2={xBrgL} y2={yElevTop + elevH + 34} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="10 3 2 3" />
        <line x1={xBrgR} y1={52} x2={xBrgR} y2={yElevTop + elevH + 34} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="10 3 2 3" />

        {/* Web flare stripes */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const t = i / 5;
          const fxL = xFlareSL + t * (xFlareEL - xFlareSL);
          const fxR = xFlareSR - t * (xFlareSR - xFlareER);
          return (
            <g key={i}>
              <line x1={fxL} y1={yElevTop + t * 14} x2={fxL} y2={yElevTop + elevH - t * 18} stroke={palette.concrete} strokeWidth={0.85} />
              <line x1={fxR} y1={yElevTop + t * 14} x2={fxR} y2={yElevTop + elevH - t * 18} stroke={palette.concrete} strokeWidth={0.85} />
            </g>
          );
        })}

        <CadLeaderCallout targetX={xBrgL} targetY={58} elbowX={xBrgL + 16} elbowY={58} shelfEndX={xBrgL + 28} lines={['℄ OF BRG / END CROSS GIRDER']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={xBrgR} targetY={58} elbowX={xBrgR - 16} elbowY={58} shelfEndX={xBrgR - 28} lines={['℄ OF BRG / END CROSS GIRDER']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={xMid - 210} targetY={yElevTop - 8} elbowX={xMid - 196} elbowY={yElevTop - 26} shelfEndX={xMid - 182} lines={['DECK SLAB']} palette={palette} fontSize={9.5} />
        <CadLeaderCallout targetX={xMid} targetY={yElevTop + elevH - 12} elbowX={xMid + 14} elbowY={yElevTop + elevH + 10} shelfEndX={xMid + 26} lines={['INTERMEDIATE CROSS GIRDER']} palette={palette} fontSize={9.5} />

        <text x={xMid - 340} y={yElevTop + 62} textAnchor="middle" fill={palette.text} fontSize={11.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
          PRE CAST PSC LONGITUDINAL GIRDER
        </text>

        {showDimensions && (
          <>
            <DimHorizontal x1={xBrgL} x2={xBrgR} y={92} extFromY1={yElevTop - 16} extFromY2={yElevTop - 16} label={`${c.effectiveSpan} C/C OF BRG.`} palette={palette} fontSize={11} />
            <DimHorizontal x1={xLeft - 14} x2={xBrgL} y={92} label={`${d.slabEndToBearing}`} palette={palette} fontSize={9} />
            <DimHorizontal x1={xBrgR} x2={xLeft + girderW + 14} y={92} label={`${d.slabEndToBearing}`} palette={palette} fontSize={9} />
            <DimHorizontal x1={xBrgL - 9} x2={xBrgL + 9} y={yElevTop + 42} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={9} labelOffsetX={24} />
            <DimHorizontal x1={xBrgR - 9} x2={xBrgR + 9} y={yElevTop + 42} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={9} labelOffsetX={-24} />
            <DimHorizontal x1={xMid - 7} x2={xMid + 7} y={yElevTop + 56} label={`${c.intCrossGirderThick}`} palette={palette} fontSize={9} labelOffsetX={24} />
            <DimVertical x={xFlareEL + 110} y1={yElevTop} y2={yElevTop + elevH} label={`${c.girderDepth}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={xLeft} x2={xBrgL} y={yElevTop + elevH - 22} label={`${c.bearingToGirderEnd}`} palette={palette} fontSize={8.8} labelOffsetX={-24} />
            <DimHorizontal x1={xBrgR} x2={xLeft + girderW} y={yElevTop + elevH - 22} label={`${c.bearingToGirderEnd}`} palette={palette} fontSize={8.8} labelOffsetX={24} />
            <DimHorizontal x1={xLeft} x2={xFlareSL} y={yElevTop + elevH + 28} label={`${c.endBlockLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xFlareSL} x2={xFlareEL} y={yElevTop + elevH + 28} label={`${c.flareLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xFlareEL} x2={xFlareER} y={yElevTop + elevH + 28} label={`${d.midspanConstantLength}`} palette={palette} fontSize={10} />
            <DimHorizontal x1={xFlareER} x2={xFlareSR} y={yElevTop + elevH + 28} label={`${c.flareLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xFlareSR} x2={xLeft + girderW} y={yElevTop + elevH + 28} label={`${c.endBlockLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xLeft} x2={xLeft + girderW} y={yElevTop + elevH + 54} extFromY1={yElevTop + elevH} extFromY2={yElevTop + elevH} label={`${c.girderLength} (LENGTH OF LONGITUDINAL GIRDER)`} palette={palette} fontSize={11} />
          </>
        )}
        <UnderlinedViewTitle cx={xMid} y={yElevTop + elevH + 84} lines={['SECTION 1-1']} scaleText="(SCALE 1:100)" palette={palette} />
      </g>

      {/* PLAN (SCALE 1:100) */}
      <g>
        <rect x={xLeft} y={yPlanMid - planHalfTop} width={girderW} height={planHalfTop * 2} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
        <line x1={xLeft - 24} y1={yPlanMid} x2={xLeft + girderW + 24} y2={yPlanMid} stroke={palette.dim} strokeWidth={0.75} strokeDasharray="12 4 2 4" />
        {/* Tapered web lines */}
        <polyline
          points={`${xLeft},${yPlanMid - planHalfTop + 4} ${xFlareSL},${yPlanMid - planHalfTop + 4} ${xFlareEL},${yPlanMid - planHalfWeb} ${xFlareER},${yPlanMid - planHalfWeb} ${xFlareSR},${yPlanMid - planHalfTop + 4} ${xLeft + girderW},${yPlanMid - planHalfTop + 4}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={1.0}
        />
        <polyline
          points={`${xLeft},${yPlanMid + planHalfTop - 4} ${xFlareSL},${yPlanMid + planHalfTop - 4} ${xFlareEL},${yPlanMid + planHalfWeb} ${xFlareER},${yPlanMid + planHalfWeb} ${xFlareSR},${yPlanMid + planHalfTop - 4} ${xLeft + girderW},${yPlanMid + planHalfTop - 4}`}
          fill="none"
          stroke={palette.concrete}
          strokeWidth={1.0}
        />
        {/* Bearing pads + target circles */}
        {[xBrgL, xBrgR].map((bx, idx) => (
          <g key={idx}>
            <rect x={bx - 12} y={yPlanMid - 12} width={24} height={24} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.1} />
            <circle cx={bx} cy={yPlanMid} r={5.5} fill="none" stroke={palette.concrete} strokeWidth={1.0} />
          </g>
        ))}

        {/* Section 1-1 longitudinal cut flags at left and right ends */}
        <CadSectionCutFlag x={xLeft - 52} y={yPlanMid} dir="up" label="1" palette={palette} />
        <CadSectionCutFlag x={xLeft + girderW + 52} y={yPlanMid} dir="up" label="1" palette={palette} />

        {/* Section cut indicators 2-2, 3-3, 4-4 */}
        {[
          { lbl: '2', x: xBrgL },
          { lbl: '3', x: xMid },
          { lbl: '4', x: xMid + 380 },
        ].map((cut) => (
          <g key={cut.lbl}>
            <line x1={cut.x} y1={yPlanMid - 110} x2={cut.x} y2={yPlanMid + 115} stroke={palette.dim} strokeWidth={0.9} strokeDasharray="10 4 2 4" />
            <polygon points={`${cut.x},${yPlanMid - 110} ${cut.x + 18},${yPlanMid - 102} ${cut.x},${yPlanMid - 94}`} fill={palette.concrete} />
            <text x={cut.x + 24} y={yPlanMid - 98} fill={palette.text} fontSize={13} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">{cut.lbl}</text>
            <polygon points={`${cut.x},${yPlanMid + 115} ${cut.x + 18},${yPlanMid + 107} ${cut.x},${yPlanMid + 99}`} fill={palette.concrete} />
            <text x={cut.x + 24} y={yPlanMid + 112} fill={palette.text} fontSize={13} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">{cut.lbl}</text>
          </g>
        ))}

        <CadLeaderCallout targetX={xBrgL} targetY={yPlanMid - 86} elbowX={xBrgL + 16} elbowY={yPlanMid - 86} shelfEndX={xBrgL + 26} lines={['℄ OF BRG.']} palette={palette} fontSize={9.2} />
        <CadLeaderCallout targetX={xBrgR} targetY={yPlanMid - 86} elbowX={xBrgR - 16} elbowY={yPlanMid - 86} shelfEndX={xBrgR - 26} lines={['℄ OF BRG.']} palette={palette} fontSize={9.2} />
        <text x={xMid + 10} y={yPlanMid + 42} fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
          ℄ OF INTERMEDIATE GIRDER
        </text>

        {showDimensions && (
          <>
            <DimHorizontal x1={xLeft} x2={xBrgL} y={yPlanMid - 46} label={`${c.bearingToGirderEnd}`} palette={palette} fontSize={9} labelOffsetX={-24} />
            <DimHorizontal x1={xBrgR} x2={xLeft + girderW} y={yPlanMid - 46} label={`${c.bearingToGirderEnd}`} palette={palette} fontSize={9} labelOffsetX={24} />
            <DimHorizontal x1={xBrgL} x2={xBrgR} y={yPlanMid - 68} label={`${c.effectiveSpan} (C/C OF BEARING)`} palette={palette} fontSize={10.5} />
            <DimHorizontal x1={xBrgL} x2={xMid} y={yPlanMid - 46} label={`${d.halfEffectiveSpan}`} palette={palette} fontSize={10} />
            <DimHorizontal x1={xMid} x2={xBrgR} y={yPlanMid - 46} label={`${d.halfEffectiveSpan}`} palette={palette} fontSize={10} />
            <DimHorizontal x1={xLeft} x2={xFlareSL} y={yPlanMid + 58} label={`${c.endBlockLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xFlareSL} x2={xFlareEL} y={yPlanMid + 58} label={`${c.flareLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xFlareEL} x2={xFlareER} y={yPlanMid + 58} label={`${d.midspanConstantLength}`} palette={palette} fontSize={10} />
            <DimHorizontal x1={xFlareER} x2={xFlareSR} y={yPlanMid + 58} label={`${c.flareLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xFlareSR} x2={xLeft + girderW} y={yPlanMid + 58} label={`${c.endBlockLength}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={xLeft} x2={xLeft + girderW} y={yPlanMid + 84} label={`${c.girderLength} (LENGTH OF LONGITUDINAL GIRDER)`} palette={palette} fontSize={10.5} />
          </>
        )}
        <UnderlinedViewTitle cx={xMid} y={yPlanMid + 132} lines={['PLAN']} scaleText="(SCALE 1:100)" palette={palette} />
      </g>

      {/* SECTION 2-2 (END BLOCK, SCALE 1:25) */}
      {(() => {
        const cx2 = 225;
        const halfTop = (c.topFlangeWidth * secScale) / 2;
        const halfEnd = (c.endBlockWidth * secScale) / 2;
        const yBot = secYTop + c.girderDepth * secScale;
        const yTopEdge = secYTop + c.topFlangeEdgeDepth * secScale;
        const stepPx = Math.max(8, d.endBlockStep * secScale);
        return (
          <g>
            <polygon points={buildEndBlockPolygon(cx2, secYTop, c, secScale)} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.8} />
            {/* Roughened top surface dashed line */}
            <line x1={cx2 - halfTop + 4} y1={secYTop + 3} x2={cx2 + halfTop - 4} y2={secYTop + 3} stroke={palette.dim} strokeWidth={1.1} strokeDasharray="4 3" />
            {/* Hatched precast portion of end cross girder on both vertical sides */}
            <rect
              x={cx2 - halfTop}
              y={yTopEdge}
              width={stepPx}
              height={yBot - yTopEdge - 20}
              fill="url(#suite-cross-hatch)"
              stroke={palette.concrete}
              strokeWidth={1.0}
            />
            <rect
              x={cx2 + halfEnd}
              y={yTopEdge}
              width={stepPx}
              height={yBot - yTopEdge - 20}
              fill="url(#suite-cross-hatch)"
              stroke={palette.concrete}
              strokeWidth={1.0}
            />
            {showDimensions && (
              <>
                <DimHorizontal x1={cx2 - halfTop} x2={cx2 + halfTop} y={secYTop - 24} extFromY1={secYTop} extFromY2={secYTop} label={`${c.topFlangeWidth}`} palette={palette} fontSize={10.5} />
                <DimHorizontal x1={cx2 - halfEnd} x2={cx2 + halfEnd} y={yBot + 26} extFromY1={yBot} extFromY2={yBot} label={`${c.endBlockWidth}`} palette={palette} fontSize={10.5} />
                <DimHorizontal x1={cx2 - halfTop} x2={cx2 - halfEnd} y={yBot - 36} label={`${d.endBlockStep}`} palette={palette} fontSize={9} labelOffsetX={-22} />
                <DimHorizontal x1={cx2 + halfEnd} x2={cx2 + halfTop} y={yBot - 36} label={`${d.endBlockStep}`} palette={palette} fontSize={9} labelOffsetX={22} />
                <DimVertical x={cx2 - halfTop - 32} y1={secYTop} y2={yBot} extFromX1={cx2 - halfTop} extFromX2={cx2 - halfEnd} label={`${c.girderDepth}`} palette={palette} fontSize={10.5} />
                <DimVertical x={cx2 + halfTop + 26} y1={secYTop} y2={yTopEdge} extFromX1={cx2 + halfTop} extFromX2={cx2 + halfTop} label={`${c.topFlangeEdgeDepth}`} palette={palette} fontSize={9} />
                <DimVertical x={cx2 + halfTop + 4} y1={yTopEdge} y2={yTopEdge + 14.5 * secScale} label="14.5" palette={palette} fontSize={8.5} labelOffsetY={24} />
              </>
            )}
            <CadLeaderCallout
              targetX={cx2 + halfTop * 0.45}
              targetY={secYTop + 2}
              elbowX={cx2 + halfTop + 38}
              elbowY={secYTop + 98}
              shelfEndX={cx2 + halfTop + 52}
              lines={['TOP SURFACE SHALL BE', 'ROUGHENED FOR CONSTRUCTION', 'JOINT BEFORE INITIAL SETTING']}
              palette={palette}
              fontSize={9}
            />
            <CadLeaderCallout
              targetX={cx2 + halfEnd + stepPx * 0.5}
              targetY={secYTop + 275}
              elbowX={cx2 + halfTop + 38}
              elbowY={secYTop + 275}
              shelfEndX={cx2 + halfTop + 52}
              lines={['PRE-CAST PORTION OF', 'END CROSS GIRDER']}
              palette={palette}
              fontSize={9}
            />
            <CadLeaderCallout
              targetX={cx2 + halfEnd * 0.45}
              targetY={secYTop + 355}
              elbowX={cx2 + halfTop + 38}
              elbowY={secYTop + 355}
              shelfEndX={cx2 + halfTop + 52}
              lines={['PRE CAST PSC', 'LONGITUDINAL GIRDER']}
              palette={palette}
              fontSize={9}
            />
            <UnderlinedViewTitle cx={cx2} y={yBot + 66} lines={['SECTION 2-2']} scaleText="(SCALE 1:25)" palette={palette} />
          </g>
        );
      })()}

      {/* SECTION 3-3 (INTERMEDIATE CROSS GIRDER, SCALE 1:25) */}
      {(() => {
        const cx3 = 820;
        const halfTop = (c.topFlangeWidth * secScale) / 2;
        const halfWeb = (c.webThickness * secScale) / 2;
        const halfBot = (c.bottomFlangeWidth * secScale) / 2;
        const yBot = secYTop + c.girderDepth * secScale;
        const yTopEdge = secYTop + c.topFlangeEdgeDepth * secScale;
        const yTopHaunch = yTopEdge + c.topFlangeHaunchDepth * secScale;
        const yBotEdge = yBot - c.bottomFlangeEdgeDepth * secScale;
        const yBotHaunch = yBotEdge - c.bottomFlangeHaunchDepth * secScale;
        const botOverhang = Math.round((c.bottomFlangeWidth - c.webThickness) / 2);
        return (
          <g>
            {/* Hatched intermediate diaphragm ears */}
            <rect
              x={cx3 - halfTop}
              y={yTopEdge}
              width={halfTop * 2}
              height={yBotEdge - yTopEdge}
              fill="url(#suite-cross-hatch)"
              stroke={palette.concrete}
              strokeWidth={1.0}
            />
            <polygon points={buildIGirderPolygon(cx3, secYTop, c, secScale)} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.8} />
            <line x1={cx3 - halfTop + 4} y1={secYTop + 3} x2={cx3 + halfTop - 4} y2={secYTop + 3} stroke={palette.dim} strokeWidth={1.1} strokeDasharray="4 3" />
            {showDimensions && (
              <>
                <DimHorizontal x1={cx3 - halfTop} x2={cx3 + halfTop} y={secYTop - 24} extFromY1={secYTop} extFromY2={secYTop} label={`${c.topFlangeWidth}`} palette={palette} fontSize={10.5} />
                <DimHorizontal x1={cx3 - halfBot} x2={cx3 + halfBot} y={yBot + 26} extFromY1={yBot} extFromY2={yBot} label={`${c.bottomFlangeWidth}`} palette={palette} fontSize={10.5} />
                <DimVertical x={cx3 - halfTop - 32} y1={secYTop} y2={yBot} extFromX1={cx3 - halfTop} extFromX2={cx3 - halfBot} label={`${c.girderDepth}`} palette={palette} fontSize={10.5} />
                <DimHorizontal x1={cx3 - halfTop} x2={cx3 - halfWeb} y={yTopHaunch + 22} label={`${d.topFlangeOverhang}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx3 - halfWeb} x2={cx3 + halfWeb} y={yTopHaunch + 22} label={`${c.webThickness}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx3 + halfWeb} x2={cx3 + halfTop} y={yTopHaunch + 22} label={`${d.topFlangeOverhang}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx3 - halfBot} x2={cx3 - halfWeb} y={yBotHaunch - 14} label={`${botOverhang}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx3 + halfWeb} x2={cx3 + halfBot} y={yBotHaunch - 14} label={`${botOverhang}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx3 + halfTop + 26} y1={secYTop} y2={yTopEdge} extFromX1={cx3 + halfTop} extFromX2={cx3 + halfTop} label={`${c.topFlangeEdgeDepth}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx3 + halfTop + 4} y1={yTopEdge} y2={yTopHaunch} label={`${c.topFlangeHaunchDepth}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx3 + halfBot + 24} y1={yBotHaunch} y2={yBotEdge} extFromX1={cx3 + halfBot} extFromX2={cx3 + halfBot} label={`${c.bottomFlangeHaunchDepth}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx3 + halfBot + 24} y1={yBotEdge} y2={yBot} extFromX1={cx3 + halfBot} extFromX2={cx3 + halfBot} label={`${c.bottomFlangeEdgeDepth}`} palette={palette} fontSize={8.8} />
              </>
            )}
            <CadLeaderCallout
              targetX={cx3 + halfTop * 0.45}
              targetY={secYTop + 2}
              elbowX={cx3 + halfTop + 38}
              elbowY={secYTop + 98}
              shelfEndX={cx3 + halfTop + 52}
              lines={['TOP SURFACE SHALL BE', 'ROUGHENED FOR CONSTRUCTION', 'JOINT BEFORE INITIAL SETTING']}
              palette={palette}
              fontSize={9}
            />
            <CadLeaderCallout
              targetX={cx3 + halfWeb + 26}
              targetY={secYTop + 215}
              elbowX={cx3 + halfTop + 38}
              elbowY={secYTop + 215}
              shelfEndX={cx3 + halfTop + 52}
              lines={['PRE-CAST PORTION OF', 'INTERMEDIATE CROSS GIRDER']}
              palette={palette}
              fontSize={9}
            />
            <CadLeaderCallout
              targetX={cx3 + halfWeb * 0.5}
              targetY={secYTop + 335}
              elbowX={cx3 + halfTop + 38}
              elbowY={secYTop + 335}
              shelfEndX={cx3 + halfTop + 52}
              lines={['PRE CAST PSC', 'LONGITUDINAL GIRDER']}
              palette={palette}
              fontSize={9}
            />
            <UnderlinedViewTitle cx={cx3} y={yBot + 66} lines={['SECTION 3-3']} scaleText="(SCALE 1:25)" palette={palette} />
          </g>
        );
      })()}

      {/* SECTION 4-4 (MIDSPAN I-SECTION, SCALE 1:25) */}
      {(() => {
        const cx4 = 1410;
        const halfTop = (c.topFlangeWidth * secScale) / 2;
        const halfWeb = (c.webThickness * secScale) / 2;
        const halfBot = (c.bottomFlangeWidth * secScale) / 2;
        const yBot = secYTop + c.girderDepth * secScale;
        const yTopEdge = secYTop + c.topFlangeEdgeDepth * secScale;
        const yTopHaunch = yTopEdge + c.topFlangeHaunchDepth * secScale;
        const yBotEdge = yBot - c.bottomFlangeEdgeDepth * secScale;
        const yBotHaunch = yBotEdge - c.bottomFlangeHaunchDepth * secScale;
        const botOverhang = Math.round((c.bottomFlangeWidth - c.webThickness) / 2);
        return (
          <g>
            <polygon points={buildIGirderPolygon(cx4, secYTop, c, secScale)} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.8} />
            <line x1={cx4 - halfTop + 4} y1={secYTop + 3} x2={cx4 + halfTop - 4} y2={secYTop + 3} stroke={palette.dim} strokeWidth={1.1} strokeDasharray="4 3" />
            {showDimensions && (
              <>
                <DimHorizontal x1={cx4 - halfTop} x2={cx4 + halfTop} y={secYTop - 24} extFromY1={secYTop} extFromY2={secYTop} label={`${c.topFlangeWidth}`} palette={palette} fontSize={10.5} />
                <DimHorizontal x1={cx4 - halfBot} x2={cx4 + halfBot} y={yBot + 26} extFromY1={yBot} extFromY2={yBot} label={`${c.bottomFlangeWidth}`} palette={palette} fontSize={10.5} />
                <DimVertical x={cx4 - halfTop - 32} y1={secYTop} y2={yBot} extFromX1={cx4 - halfTop} extFromX2={cx4 - halfBot} label={`${c.girderDepth}`} palette={palette} fontSize={10.5} />
                <DimHorizontal x1={cx4 - halfTop} x2={cx4 - halfWeb} y={yTopHaunch + 22} label={`${d.topFlangeOverhang}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx4 - halfWeb} x2={cx4 + halfWeb} y={yTopHaunch + 22} label={`${c.webThickness}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx4 + halfWeb} x2={cx4 + halfTop} y={yTopHaunch + 22} label={`${d.topFlangeOverhang}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx4 - halfBot} x2={cx4 - halfWeb} y={yBotHaunch - 14} extFromY1={yBotEdge} extFromY2={yBotHaunch} label={`${botOverhang}`} palette={palette} fontSize={8.8} />
                <DimHorizontal x1={cx4 + halfWeb} x2={cx4 + halfBot} y={yBotHaunch - 14} extFromY1={yBotHaunch} extFromY2={yBotEdge} label={`${botOverhang}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx4 + halfTop + 26} y1={secYTop} y2={yTopEdge} extFromX1={cx4 + halfTop} extFromX2={cx4 + halfTop} label={`${c.topFlangeEdgeDepth}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx4 + halfTop + 4} y1={yTopEdge} y2={yTopHaunch} label={`${c.topFlangeHaunchDepth}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx4 + halfBot + 24} y1={yBotHaunch} y2={yBotEdge} extFromX1={cx4 + halfBot} extFromX2={cx4 + halfBot} label={`${c.bottomFlangeHaunchDepth}`} palette={palette} fontSize={8.8} />
                <DimVertical x={cx4 + halfBot + 24} y1={yBotEdge} y2={yBot} extFromX1={cx4 + halfBot} extFromX2={cx4 + halfBot} label={`${c.bottomFlangeEdgeDepth}`} palette={palette} fontSize={8.8} />
              </>
            )}
            <CadLeaderCallout
              targetX={cx4 + halfTop * 0.45}
              targetY={secYTop + 2}
              elbowX={cx4 + halfTop + 38}
              elbowY={secYTop + 98}
              shelfEndX={cx4 + halfTop + 52}
              lines={['TOP SURFACE SHALL BE', 'ROUGHENED FOR CONSTRUCTION', 'JOINT BEFORE INITIAL SETTING']}
              palette={palette}
              fontSize={9}
            />
            <CadLeaderCallout
              targetX={cx4 + halfWeb * 0.5}
              targetY={secYTop + 335}
              elbowX={cx4 + halfTop + 38}
              elbowY={secYTop + 335}
              shelfEndX={cx4 + halfTop + 52}
              lines={['PRE CAST PSC', 'LONGITUDINAL GIRDER']}
              palette={palette}
              fontSize={9}
            />
            <UnderlinedViewTitle cx={cx4} y={yBot + 66} lines={['SECTION 4-4']} scaleText="(SCALE 1:25)" palette={palette} />
          </g>
        );
      })()}

      {/* NOTES 1–7 */}
      <g transform="translate(1750, 740)">
        <text x={0} y={18} fill={palette.text} fontSize={15} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        {[
          '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE MENTIONED.',
          '2. DIMENSIONS ARE NOT TO BE SCALED, ONLY WRITTEN DIMENSIONS SHALL BE FOLLOWED.',
          `3. GRADE OF CONCRETE SHALL BE AS BELOW:-`,
          `   a) PRECAST PSC GIRDER ........................ ${c.concreteGradePrecast}`,
          `4. CLEAR COVER TO OUTERMOST STEEL SHALL BE AS BELOW:-`,
          `   a) PRECAST PSC GIRDER ........................ ${c.clearCoverPrecast}mm`,
          `5. REINFORCING STEEL: HYSD (TMT) BARS (${c.steelGrade}) TO TABLE 18.1 OF IRC: 112-2020.`,
          `6. ${c.cableType} TYPE HT CABLES SHALL BE USED FOR PRESTRESSING.`,
          '7. LIFTING STRAP HAS BEEN USED FOR LIFTING OF GIRDER.',
        ].map((line, i) => (
          <text key={i} x={0} y={48 + i * 26} fill={palette.text} fontSize={10} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
            {line}
          </text>
        ))}
      </g>
    </SuiteSheetFrame>
  );
};
