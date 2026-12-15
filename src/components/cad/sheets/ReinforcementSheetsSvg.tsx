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
  SymmetryLine,
  UnderlinedViewTitle,
  ZoneExtentArrowH,
  ZoneExtentArrowV,
} from '../CadPrimitives';
import {
  BarLeaderTarget,
  buildEndBlockPolygon,
  buildIGirderPolygon,
  CadBreakLine,
  CadLeaderCallout,
  CadSectionCutFlag,
  LapZoneSchematic,
  SheetReinfScheduleTable,
  SuiteBarCircle,
  SuiteSheetFrame,
} from './SuiteSharedSvg';

interface ReinfSheetProps {
  suite: BridgeProjectSuite;
  titleBlock: TitleBlockConfig;
  palette: CadPalette;
  showDimensions: boolean;
  selectedMark: string | null;
  hoveredMark: string | null;
  onSelectMark: (mark: string) => void;
  onHoverMark: (mark: string | null) => void;
}

function buildSerpentineMeshPath(
  coords: number[],
  minSpan: number,
  maxSpan: number,
  vertical: boolean
): string {
  if (coords.length === 0) return '';
  const cmds: string[] = [];
  for (let i = 0; i < coords.length; i++) {
    const c = coords[i];
    const goingPositive = i % 2 === 0;
    const startS = goingPositive ? minSpan : maxSpan;
    const endS = goingPositive ? maxSpan : minSpan;
    if (i === 0) {
      cmds.push(vertical ? `M ${c.toFixed(1)} ${startS.toFixed(1)}` : `M ${startS.toFixed(1)} ${c.toFixed(1)}`);
    }
    cmds.push(vertical ? `L ${c.toFixed(1)} ${endS.toFixed(1)}` : `L ${endS.toFixed(1)} ${c.toFixed(1)}`);
    if (i < coords.length - 1) {
      const nextC = coords[i + 1];
      const r = Math.abs(nextC - c) / 2;
      if (vertical) {
        const sweep = goingPositive ? 0 : 1;
        cmds.push(`A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${nextC.toFixed(1)} ${endS.toFixed(1)}`);
      } else {
        const sweep = goingPositive ? 1 : 0;
        cmds.push(`A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${endS.toFixed(1)} ${nextC.toFixed(1)}`);
      }
    }
  }
  return cmds.join(' ');
}

/**
 * SHEET 05: REINFORCEMENT DETAILS OF END CROSS GIRDER
 * Elevation, Section A-A, Details "1" & "2", 8Φ Mesh Type 'm2', Schedule c1–c6, Notes 1–7 + Lap Zone
 */
export const EndCrossGirderReinfSvg: React.FC<ReinfSheetProps> = ({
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
  const ecg = suite.endCrossGirder;
  const d = computeBridgeDerivedMetrics(c);
  const s = 0.088;
  const deckW = c.deckWidth * s;
  const slabH = Math.max(16, c.deckSlabThickness * s);
  const girderH = c.girderDepth * s;
  const xL = 130;
  const yDeck = 210;

  const girderXs: number[] = [];
  for (let i = 0; i < c.numGirders; i++) {
    girderXs.push(xL + (d.clearCantilever + i * c.girderSpacing) * s);
  }

  const barStroke = (m: string) =>
    selectedMark === m || hoveredMark === m ? palette.highlight : palette.rebar;

  // Mesh m2 geometry
  const m2Bays = Math.max(2, Math.round((ecg.meshM2Size - 2 * ecg.meshM2Overhang) / Math.max(20, ecg.meshM2Pitch)));

  const ySide1 = yDeck + slabH + girderH * 0.25;
  const ySide2 = yDeck + slabH + girderH * 0.5;
  const ySide3 = yDeck + slabH + girderH * 0.72;
  const yBot1 = yDeck + slabH + girderH - 30;
  const yBot2 = yDeck + slabH + girderH - 36;
  const xSecCutA = (girderXs[1] + girderXs[2]) / 2 + 34;

  const elevBubbles: Array<{ mark: string; cx: number; cy: number; leaderTo: BarLeaderTarget }> = [
    { mark: 'c4', cx: girderXs[0] - 26, cy: 112, leaderTo: { x: girderXs[0] + 52, y: ySide1, elbowX: girderXs[0] - 26, elbowY: ySide1 } },
    { mark: 'c4a', cx: girderXs[0] + 46, cy: 112, leaderTo: { x: girderXs[0] + 46, y: ySide2 } },
    { mark: 'c5', cx: (girderXs[0] + girderXs[1]) / 2, cy: 126, leaderTo: { x: (girderXs[0] + girderXs[1]) / 2 + 16, y: yDeck + slabH + 28, elbowX: (girderXs[0] + girderXs[1]) / 2, elbowY: yDeck + slabH + 28 } },
    { mark: 'c4c', cx: girderXs[1] - 24, cy: 102, leaderTo: { x: girderXs[1] - 24, y: ySide1 } },
    { mark: 'c4b', cx: girderXs[1] + 24, cy: 102, leaderTo: { x: girderXs[1] + 24, y: ySide3 } },
    { mark: 'c1', cx: girderXs[1] + 82, cy: 96, leaderTo: { x: girderXs[1] + 82, y: yDeck + 7 } },
    { mark: 'c1a', cx: girderXs[1] + 124, cy: 128, leaderTo: { x: girderXs[1] + 124, y: yDeck + 12 } },
    { mark: 'c2', cx: xL - 22, cy: yDeck + 46, leaderTo: { x: xL + 16, y: yDeck + 16, elbowX: xL - 22, elbowY: yDeck + 16 } },
    { mark: 'c3', cx: girderXs[0] + 62, cy: yDeck + slabH + girderH + 28, leaderTo: { x: girderXs[0] + 62, y: yBot1 } },
    { mark: 'c3a', cx: girderXs[1] + 62, cy: yDeck + slabH + girderH + 28, leaderTo: { x: girderXs[1] + 62, y: yBot2 } },
  ];

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="REINFORCEMENT DETAILS OF END CROSS GIRDER"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m)`}
    >
      {/* TOP LEFT: ELEVATION SHOWING REINF. IN END CROSS GIRDER */}
      <g>
        {/* Deck slab & Crash Barriers */}
        <rect x={xL} y={yDeck} width={deckW} height={slabH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        <polygon points={`${xL},${yDeck} ${xL + 38},${yDeck} ${xL + 22},${yDeck - 72} ${xL + 4},${yDeck - 72}`} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />
        <polygon points={`${xL + deckW},${yDeck} ${xL + deckW - 38},${yDeck} ${xL + deckW - 22},${yDeck - 72} ${xL + deckW - 4},${yDeck - 72}`} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />

        {/* Cross Girder Diaphragm Web */}
        <rect
          x={girderXs[0]}
          y={yDeck + slabH}
          width={girderXs[girderXs.length - 1] - girderXs[0]}
          height={girderH - 22}
          fill={palette.bg}
          stroke={palette.concrete}
          strokeWidth={1.2}
        />

        {/* Longitudinal Girders End Blocks */}
        {girderXs.map((gx, idx) => (
          <polygon
            key={idx}
            points={buildEndBlockPolygon(gx, yDeck + slabH, c, s)}
            fill={palette.concreteFill}
            stroke={palette.concrete}
            strokeWidth={1.5}
          />
        ))}

        {/* Top Main Bars c1, c1a + cantilever hook c2 */}
        <polyline points={`${xL + 10},${yDeck + slabH - 3} ${xL + 10},${yDeck + 7} ${xL + deckW - 10},${yDeck + 7} ${xL + deckW - 10},${yDeck + slabH - 3}`} fill="none" stroke={barStroke('c1')} strokeWidth={2.0} />
        <line x1={xL + 14} y1={yDeck + 12} x2={xL + deckW - 14} y2={yDeck + 12} stroke={barStroke('c1a')} strokeWidth={1.7} />
        <polyline points={`${xL + 8},${yDeck + 16} ${girderXs[0] + 45},${yDeck + 16}`} fill="none" stroke={barStroke('c2')} strokeWidth={1.5} />

        {/* Bottom Main Bars c3, c3a (2 layers) */}
        <line x1={girderXs[0] - 26} y1={yBot1} x2={girderXs[girderXs.length - 1] + 26} y2={yBot1} stroke={barStroke('c3')} strokeWidth={2.0} />
        <line x1={girderXs[0] - 26} y1={yBot2} x2={girderXs[girderXs.length - 1] + 26} y2={yBot2} stroke={barStroke('c3a')} strokeWidth={1.7} />

        {/* Side face horizontal bars c4/c4a/c4b */}
        <line x1={girderXs[0] - 22} y1={ySide1} x2={girderXs[girderXs.length - 1] + 22} y2={ySide1} stroke={barStroke('c4')} strokeWidth={1.25} />
        <line x1={girderXs[0] - 22} y1={ySide2} x2={girderXs[girderXs.length - 1] + 22} y2={ySide2} stroke={barStroke('c4a')} strokeWidth={1.25} />
        <line x1={girderXs[0] - 22} y1={ySide3} x2={girderXs[girderXs.length - 1] + 22} y2={ySide3} stroke={barStroke('c4b')} strokeWidth={1.25} />

        {/* Vertical stirrups c5 across clear spans + Jack Mesh m2 zones */}
        {girderXs.slice(0, -1).map((gx, bayIdx) => {
          const xStart = gx + 42;
          const xEnd = girderXs[bayIdx + 1] - 42;
          const jx = (gx + girderXs[bayIdx + 1]) / 2;
          const count = 9;
          return (
            <g key={bayIdx}>
              {Array.from({ length: count }).map((_, k) => {
                const sx = xStart + (k / (count - 1)) * (xEnd - xStart);
                return (
                  <line
                    key={k}
                    x1={sx}
                    y1={yDeck + 8}
                    x2={sx}
                    y2={yDeck + slabH + girderH - 28}
                    stroke={barStroke('c5')}
                    strokeWidth={0.85}
                  />
                );
              })}
              {/* Mesh m2 zone above jack */}
              <rect x={jx - 15} y={yDeck + slabH + girderH - 44} width={30} height={18} fill="none" stroke={palette.rebar} strokeWidth={1.0} strokeDasharray="3 2" />
              {/* Jack arrow under clear bay center */}
              <line x1={jx} y1={yDeck + slabH + girderH + 26} x2={jx} y2={yDeck + slabH + girderH - 18} stroke={palette.concrete} strokeWidth={1.8} />
              <polygon points={`${jx},${yDeck + slabH + girderH - 18} ${jx - 6},${yDeck + slabH + girderH - 2} ${jx + 6},${yDeck + slabH + girderH - 2}`} fill={palette.concrete} />
            </g>
          );
        })}

        {/* Section A-A Cut Line & Flags */}
        <line x1={xSecCutA} y1={yDeck - 34} x2={xSecCutA} y2={yDeck + slabH + girderH + 14} stroke={palette.dim} strokeWidth={0.95} strokeDasharray="8 3 2 3" />
        <CadSectionCutFlag x={xSecCutA} y={yDeck - 34} dir="left" label="A" palette={palette} />
        <CadSectionCutFlag x={xSecCutA} y={yDeck + slabH + girderH + 14} dir="left" label="A" palette={palette} />

        {/* Detail "1" & Detail "2" Callout Boxes with Leader Lines */}
        <rect x={girderXs[0] - 48} y={yDeck + slabH - 10} width={96} height={girderH + 18} rx={6} fill="none" stroke={palette.dim} strokeWidth={0.95} strokeDasharray="6 3" />
        <CadLeaderCallout
          targetX={girderXs[0] - 48}
          targetY={yDeck + slabH + girderH - 28}
          elbowX={girderXs[0] - 66}
          elbowY={yDeck + slabH + girderH - 12}
          shelfEndX={girderXs[0] - 76}
          lines={['DETAIL "1"']}
          palette={palette}
          fontSize={9.5}
        />
        <rect x={girderXs[1] - 48} y={yDeck + slabH - 10} width={96} height={girderH + 18} rx={6} fill="none" stroke={palette.dim} strokeWidth={0.95} strokeDasharray="6 3" />
        <CadLeaderCallout
          targetX={girderXs[1] - 24}
          targetY={yDeck + slabH + girderH + 8}
          elbowX={girderXs[1] - 34}
          elbowY={yDeck + slabH + girderH + 34}
          shelfEndX={girderXs[1] - 44}
          lines={['DETAIL "2"']}
          palette={palette}
          fontSize={9.5}
        />

        {/* Interactive Bar Mark Bubbles with Leaders */}
        {elevBubbles.map((b) => (
          <SuiteBarCircle
            key={b.mark}
            mark={b.mark}
            cx={b.cx}
            cy={b.cy}
            leaderTo={b.leaderTo}
            palette={palette}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={onSelectMark}
            onHoverMark={onHoverMark}
          />
        ))}

        {showDimensions && (
          <>
            <DimHorizontal x1={girderXs[0] + 40} x2={girderXs[1] - 40} y={yDeck + slabH + girderH - 64} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={girderXs[1] + 40} x2={girderXs[2] - 40} y={yDeck + slabH + girderH - 64} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={girderXs[0] + 40} x2={girderXs[0] + 135} y={yDeck + slabH + girderH * 0.62} label={`${ecg.dowelOuterExtB}`} palette={palette} fontSize={9} />
            <DimHorizontal x1={girderXs[1] + 40} x2={girderXs[1] + 135} y={yDeck + slabH + girderH * 0.44} label={`${ecg.dowelOuterExtB}`} palette={palette} fontSize={9} />
          </>
        )}

        <UnderlinedViewTitle
          cx={xL + deckW / 2}
          y={yDeck + slabH + girderH + 66}
          lines={['ELEVATION SHOWING REINF. IN', 'END CROSS GIRDER']}
          scaleText="(SCALE 1:40)"
          palette={palette}
        />
      </g>

      {/* TOP CENTER: SECTION A-A (SCALE 1:25) */}
      <g transform="translate(1155, 195)">
        {/* Deck slab & End Cross Girder stem */}
        <polygon points="-85,0 96,0 96,42 36,42 36,330 -16,330 -16,74 -85,74" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.6} />
        <CadBreakLine x1={-85} y1={-6} x2={-85} y2={80} palette={palette} zigSize={6} />
        <CadBreakLine x1={96} y1={-6} x2={96} y2={48} palette={palette} zigSize={5.5} />

        {/* Dashed Deck Slab Reinf */}
        <line x1={-82} y1={10} x2={92} y2={10} stroke={palette.dim} strokeWidth={1.1} strokeDasharray="5 3" />
        <line x1={-82} y1={34} x2={92} y2={34} stroke={palette.dim} strokeWidth={1.1} strokeDasharray="5 3" />

        {/* Stirrup cage c5 */}
        <rect x={-10} y={6} width={40} height={316} rx={2} fill="none" stroke={barStroke('c5')} strokeWidth={1.6} />

        {/* Top & Bottom longitudinal dots */}
        {[-4, 10, 24].map((dx) => (
          <g key={dx}>
            <circle cx={dx} cy={12} r={3} fill={barStroke('c1')} />
            <circle cx={dx} cy={22} r={2.5} fill={barStroke('c1a')} />
            <circle cx={dx} cy={316} r={2.8} fill={barStroke('c3')} />
            <circle cx={dx} cy={305} r={2.8} fill={barStroke('c3a')} />
          </g>
        ))}
        {/* Side face bar dots along both vertical legs + horizontal links c6 */}
        {[90, 145, 200, 255].map((ly) => (
          <g key={ly}>
            <circle cx={-6.5} cy={ly - 4} r={2.3} fill={barStroke('c4')} />
            <circle cx={26.5} cy={ly - 4} r={2.3} fill={barStroke('c4')} />
            <line x1={-10} y1={ly} x2={30} y2={ly} stroke={barStroke('c6')} strokeWidth={1.15} />
          </g>
        ))}

        {/* Clean non-overlapping Spacer Bar & Deck Slab Reinf callouts */}
        <CadLeaderCallout
          targetX={-4}
          targetY={17}
          elbowX={-30}
          elbowY={-32}
          shelfEndX={-46}
          marker="dot"
          lines={[`${ecg.spacerBarDia}Φ SPACER @${ecg.spacerBarSpacing} C/C`]}
          palette={palette}
          fontSize={8.8}
          mono
        />
        <CadLeaderCallout
          targetX={-58}
          targetY={10}
          elbowX={-96}
          elbowY={-6}
          shelfEndX={-110}
          lines={['DECK SLAB REINF.']}
          palette={palette}
          fontSize={8.8}
        />
        <CadLeaderCallout
          targetX={-4}
          targetY={310}
          elbowX={-34}
          elbowY={352}
          shelfEndX={-50}
          marker="dot"
          lines={[`${ecg.spacerBarDia}Φ SPACER @${ecg.spacerBarSpacing} C/C`]}
          palette={palette}
          fontSize={8.8}
          mono
        />

        {showDimensions && (
          <DimHorizontal x1={-16} x2={36} y={356} extFromY1={330} extFromY2={330} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={9.5} />
        )}

        <SuiteBarCircle mark="c1" cx={56} cy={-26} leaderTo={{ x: 24, y: 12, elbowX: 56, elbowY: 12 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c1a" cx={120} cy={18} leaderTo={{ x: 24, y: 22, elbowX: 82, elbowY: 22 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c4" cx={82} cy={122} suffixText="B/F" leaderTo={{ x: 26.5, y: 141, elbowX: 54, elbowY: 141 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c5" cx={-56} cy={145} leaderTo={{ x: -10, y: 145 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c6" cx={-56} cy={200} leaderTo={{ x: 4, y: 200 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c3a" cx={86} cy={305} leaderTo={{ x: 24, y: 305 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c3" cx={86} cy={336} suffixText="(2 LAYERS)" leaderTo={{ x: 24, y: 316, elbowX: 54, elbowY: 316 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />

        <UnderlinedViewTitle cx={10} y={398} lines={['SECTION A-A']} scaleText={`(SCALE 1:25 · ${c.endCrossGirderThick} THK)`} palette={palette} />
      </g>

      {/* MIDDLE LEFT: DETAIL "1" (Outer Girder Dowels, Scale 1:30) */}
      <g transform="translate(150, 735)">
        <rect x={0} y={0} width={112} height={238} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.6} />
        <rect x={0} y={0} width={10} height={214} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={0.9} />
        <rect x={102} y={0} width={10} height={214} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={0.9} />
        {[24, 56, 88].map((sx) => (
          <g key={sx}>
            <line x1={sx} y1={-16} x2={sx} y2={26} stroke={barStroke('c5a')} strokeWidth={1.4} />
            <circle cx={sx + 2} cy={-16} r={2} fill={barStroke('c5a')} />
          </g>
        ))}
        {/* Dowel projections */}
        <polyline points="-38,24 -38,14 174,14" fill="none" stroke={barStroke('c2')} strokeWidth={1.6} />
        <line x1={18} y1={88} x2={245} y2={82} stroke={barStroke('c4')} strokeWidth={1.55} />
        <line x1={18} y1={146} x2={186} y2={146} stroke={barStroke('c4a')} strokeWidth={1.55} />
        <line x1={12} y1={204} x2={245} y2={198} stroke={barStroke('c3')} strokeWidth={2.0} />
        <line x1={12} y1={210} x2={245} y2={204} stroke={barStroke('c3')} strokeWidth={1.6} />
        {showDimensions && (
          <>
            <DimHorizontal x1={112} x2={174} y={-4} label={`${ecg.dowelTopHookExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={112} x2={245} y={64} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={112} x2={186} y={130} label={`${ecg.dowelOuterExtB}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={112} x2={245} y={230} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.2} />
          </>
        )}
        <CadLeaderCallout targetX={56} targetY={176} elbowX={-18} elbowY={176} shelfEndX={-28} lines={['LONGITUDINAL', 'GIRDER']} palette={palette} fontSize={8.8} />
        <SuiteBarCircle mark="c5a" cx={-28} cy={-26} leaderTo={{ x: 24, y: -16, elbowX: 4, elbowY: -16 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c2" cx={-62} cy={14} leaderTo={{ x: -38, y: 14 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c4" cx={38} cy={-34} leaderTo={{ x: 38, y: 87 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c4a" cx={82} cy={-34} leaderTo={{ x: 82, y: 146 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c3" cx={274} cy={201} leaderTo={{ x: 235, y: 201 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={105} y={292} lines={['DETAIL "1"']} subNote="(DETAIL OF DOWEL BARS FOR END CROSS GIRDER)" scaleText="(SCALE 1:30)" palette={palette} />
      </g>

      {/* MIDDLE CENTER: DETAIL "2" (Center Girder Dowels, Scale 1:30) */}
      <g transform="translate(925, 735)">
        <rect x={0} y={0} width={112} height={238} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.6} />
        <rect x={0} y={0} width={10} height={214} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={0.9} />
        <rect x={102} y={0} width={10} height={214} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={0.9} />
        {[24, 56, 88].map((sx) => (
          <g key={sx}>
            <line x1={sx} y1={-16} x2={sx} y2={26} stroke={barStroke('c5a')} strokeWidth={1.4} />
            <circle cx={sx + 2} cy={-16} r={2} fill={barStroke('c5a')} />
          </g>
        ))}
        {/* Symmetric dowel projections */}
        <line x1={-96} y1={85} x2={208} y2={85} stroke={barStroke('c4c')} strokeWidth={1.55} />
        <line x1={-148} y1={145} x2={260} y2={145} stroke={barStroke('c4b')} strokeWidth={1.55} />
        <line x1={-148} y1={204} x2={260} y2={204} stroke={barStroke('c3a')} strokeWidth={2.0} />
        <line x1={-148} y1={210} x2={260} y2={210} stroke={barStroke('c3a')} strokeWidth={1.6} />
        {showDimensions && (
          <>
            <DimHorizontal x1={-96} x2={0} y={66} label={`${ecg.dowelOuterExtB}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={112} x2={208} y={66} label={`${ecg.dowelOuterExtB}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={-148} x2={0} y={128} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={112} x2={260} y={128} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={-148} x2={0} y={230} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={112} x2={260} y={230} label={`${ecg.dowelOuterExtA}`} palette={palette} fontSize={9.2} />
          </>
        )}
        <SuiteBarCircle mark="c5a" cx={-26} cy={-26} leaderTo={{ x: 24, y: -16, elbowX: 4, elbowY: -16 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c4c" cx={36} cy={-34} leaderTo={{ x: 36, y: 85 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c4b" cx={80} cy={-34} leaderTo={{ x: 80, y: 145 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="c3a" cx={288} cy={207} leaderTo={{ x: 250, y: 207 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={56} y={292} lines={['DETAIL "2"']} subNote="(DETAIL OF DOWEL BARS FOR END CROSS GIRDER)" scaleText="(SCALE 1:30)" palette={palette} />
      </g>

      {/* BOTTOM LEFT: DETAIL OF 8Φ MESH TYPE 'm2' (SCALE 1:10) — SERPENTINE U-BEND LOOPS */}
      {(() => {
        const boxPx = 160;
        const marginPx = 16;
        const innerPx = boxPx - 2 * marginPx;
        const coords = Array.from({ length: m2Bays + 1 }, (_, idx) => marginPx + (idx / m2Bays) * innerPx);
        const vertSerpentine = buildSerpentineMeshPath(coords, marginPx, boxPx - marginPx, true);
        const horizSerpentine = buildSerpentineMeshPath(coords, marginPx, boxPx - marginPx, false);
        return (
          <g transform="translate(360, 1155)">
            <rect x={0} y={0} width={boxPx} height={boxPx} fill={palette.bg} stroke={palette.dim} strokeWidth={0.9} strokeDasharray="4 3" />
            <path d={vertSerpentine} fill="none" stroke={palette.rebar} strokeWidth={1.55} />
            <path d={horizSerpentine} fill="none" stroke={palette.rebar} strokeWidth={1.55} />
            {showDimensions && (
              <>
                <DimHorizontal x1={0} x2={boxPx} y={-24} extFromY1={0} extFromY2={0} label={`${ecg.meshM2Size}`} palette={palette} fontSize={9.8} />
                <DimVertical x={-26} y1={0} y2={boxPx} extFromX1={0} extFromX2={0} label={`${ecg.meshM2Size}`} palette={palette} fontSize={9.8} />
                <DimHorizontal x1={0} x2={coords[0]} y={boxPx + 20} extFromY1={boxPx} extFromY2={boxPx - marginPx} label={`${ecg.meshM2Overhang}`} palette={palette} fontSize={7.8} labelOffsetX={-16} />
                {coords.slice(0, -1).map((cx0, i) => (
                  <DimHorizontal
                    key={i}
                    x1={cx0}
                    x2={coords[i + 1]}
                    y={boxPx + 20}
                    extFromY1={boxPx - marginPx}
                    extFromY2={boxPx - marginPx}
                    label={`${ecg.meshM2Pitch}`}
                    palette={palette}
                    fontSize={8.0}
                  />
                ))}
                {coords.slice(0, -1).map((cy0, i) => (
                  <DimVertical
                    key={i}
                    x={boxPx + 22}
                    y1={cy0}
                    y2={coords[i + 1]}
                    extFromX1={boxPx - marginPx}
                    extFromX2={boxPx - marginPx}
                    label={`${ecg.meshM2Pitch}`}
                    palette={palette}
                    fontSize={8.0}
                  />
                ))}
              </>
            )}
            <UnderlinedViewTitle
              cx={80}
              y={216}
              lines={[`DETAIL OF ${ecg.meshM2Dia}Φ MESH TYPE 'm2'`]}
              subNote={`(IN ${ecg.meshM2Layers} LAYERS AT JACK LOCATION)`}
              scaleText="(SCALE 1:10)"
              palette={palette}
            />
          </g>
        );
      })()}

      {/* RIGHT TOP: SCHEDULE OF BEAM REINFORCEMENT */}
      <SheetReinfScheduleTable
        x={1680}
        y={85}
        width={640}
        bars={ecg.bars}
        palette={palette}
        selectedMark={selectedMark}
        hoveredMark={hoveredMark}
        onSelectMark={onSelectMark}
        onHoverMark={onHoverMark}
      />

      {/* RIGHT BOTTOM: NOTES (1–7) + LAP ZONE SCHEMATIC */}
      <g transform="translate(1540, 680)">
        <text x={0} y={18} fill={palette.text} fontSize={14} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        {[
          '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE MENTIONED.',
          '2. DIMENSIONS ARE NOT TO BE SCALED, ONLY WRITTEN DIMENSIONS SHALL BE FOLLOWED.',
          `3. REINFORCING STEEL: HYSD (TMT) BARS (${c.steelGrade}) TO IRC: 112-2020.`,
          `4. MESH TYPE 'm2' PROVIDED AT JACK LOCATION IN ${ecg.meshM2Layers} LAYERS AT 20mm & 100mm.`,
          '5. MESH REINFORCEMENT SHALL BE MS BARS (GRADE S250) TO IS: 432 (PART-I).',
          '6. BARS SHOWN IN DRAWING ARE NOT TO BE COUNTED. ONLY WRITTEN DATA FOLLOWED.',
          `7. LAP LENGTH SHALL NOT BE LESS THAN ${ecg.minLapMultiplier}Φ (CL. 15.2.2 OF IRC:112).`,
        ].map((line, i) => (
          <text key={i} x={0} y={42 + i * 21} fill={palette.text} fontSize={9.6} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{line}</text>
        ))}
        <LapZoneSchematic x={20} y={208} palette={palette} />
      </g>
    </SuiteSheetFrame>
  );
};

/**
 * SHEET 06: REINFORCEMENT DETAILS OF INTERMEDIATE CROSS GIRDER
 * Elevation (Scale 1:40), Section D-D (Scale 1:25), Details "3" & "4" (Scale 1:25), Schedule i1–i5, Notes 1–5 + Lap Zone
 */
export const IntCrossGirderReinfSvg: React.FC<ReinfSheetProps> = ({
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
  const icg = suite.intCrossGirder;
  const d = computeBridgeDerivedMetrics(c);
  const s = 0.088;
  const deckW = c.deckWidth * s;
  const slabH = Math.max(16, c.deckSlabThickness * s);
  const girderH = c.girderDepth * s;
  const xL = 130;
  const yDeck = 215;

  const girderXs: number[] = [];
  for (let i = 0; i < c.numGirders; i++) {
    girderXs.push(xL + (d.clearCantilever + i * c.girderSpacing) * s);
  }

  const barStroke = (m: string) =>
    selectedMark === m || hoveredMark === m ? palette.highlight : palette.rebar;

  const ySide1 = yDeck + slabH + girderH * 0.28;
  const ySide2 = yDeck + slabH + girderH * 0.52;
  const ySide3 = yDeck + slabH + girderH * 0.72;
  const yBot1 = yDeck + slabH + girderH - 42;
  const yBot2 = yDeck + slabH + girderH - 48;
  const xSecCutD = (girderXs[1] + girderXs[2]) / 2 + 34;

  const elevBubbles: Array<{ mark: string; cx: number; cy: number; leaderTo: BarLeaderTarget }> = [
    { mark: 'i3', cx: girderXs[0] - 24, cy: 112, leaderTo: { x: girderXs[0] + 52, y: ySide1, elbowX: girderXs[0] - 24, elbowY: ySide1 } },
    { mark: 'i3a', cx: girderXs[0] + 44, cy: 112, leaderTo: { x: girderXs[0] + 44, y: ySide2 } },
    { mark: 'i4', cx: (girderXs[0] + girderXs[1]) / 2, cy: 128, leaderTo: { x: (girderXs[0] + girderXs[1]) / 2 + 16, y: yDeck + slabH + 28, elbowX: (girderXs[0] + girderXs[1]) / 2, elbowY: yDeck + slabH + 28 } },
    { mark: 'i3c', cx: girderXs[1] - 24, cy: 106, leaderTo: { x: girderXs[1] - 24, y: ySide1 } },
    { mark: 'i3b', cx: girderXs[1] + 24, cy: 106, leaderTo: { x: girderXs[1] + 24, y: ySide3 } },
    { mark: 'i1', cx: girderXs[1] + 78, cy: 96, leaderTo: { x: girderXs[1] + 78, y: yDeck + 7 } },
    { mark: 'i1a', cx: girderXs[1] + 122, cy: 128, leaderTo: { x: girderXs[1] + 122, y: yDeck + 12 } },
    { mark: 'i2', cx: girderXs[0] + 72, cy: yDeck + slabH + girderH + 26, leaderTo: { x: girderXs[0] + 72, y: yBot1 } },
    { mark: 'i2a', cx: girderXs[0] + 36, cy: yDeck + slabH + girderH + 26, leaderTo: { x: girderXs[0] + 36, y: yBot2 } },
    { mark: 'i2b', cx: girderXs[1] + 72, cy: yDeck + slabH + girderH + 26, leaderTo: { x: girderXs[1] + 72, y: yBot1 } },
    { mark: 'i2c', cx: girderXs[1] + 36, cy: yDeck + slabH + girderH + 26, leaderTo: { x: girderXs[1] + 36, y: yBot2 } },
  ];

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="REINFORCEMENT DETAILS OF INT. CROSS GIRDER"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m)`}
    >
      {/* TOP LEFT: ELEVATION SHOWING REINF. IN INTERMEDIATE CROSS GIRDER */}
      <g>
        <rect x={xL} y={yDeck} width={deckW} height={slabH} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        <polygon points={`${xL},${yDeck} ${xL + 38},${yDeck} ${xL + 22},${yDeck - 72} ${xL + 4},${yDeck - 72}`} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />
        <polygon points={`${xL + deckW},${yDeck} ${xL + deckW - 38},${yDeck} ${xL + deckW - 22},${yDeck - 72} ${xL + deckW - 4},${yDeck - 72}`} fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.3} />

        {/* Intermediate diaphragm web */}
        <rect
          x={girderXs[0]}
          y={yDeck + slabH}
          width={girderXs[girderXs.length - 1] - girderXs[0]}
          height={girderH - 36}
          fill={palette.bg}
          stroke={palette.concrete}
          strokeWidth={1.2}
        />

        {/* Longitudinal Girders with hatched precast diaphragm ears */}
        {girderXs.map((gx, idx) => (
          <g key={idx}>
            <rect x={gx - 42} y={yDeck + slabH + 10} width={84} height={girderH - 46} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={0.9} />
            <polygon points={buildIGirderPolygon(gx, yDeck + slabH, c, s)} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
          </g>
        ))}

        {/* Rebar lines i1/i1a top, i2/i2a/i2b/i2c bottom, i3..i3c side faces */}
        <line x1={girderXs[0] - 32} y1={yDeck + 7} x2={girderXs[girderXs.length - 1] + 32} y2={yDeck + 7} stroke={barStroke('i1')} strokeWidth={2.0} />
        <line x1={girderXs[0] - 32} y1={yDeck + 12} x2={girderXs[girderXs.length - 1] + 32} y2={yDeck + 12} stroke={barStroke('i1a')} strokeWidth={1.6} />
        <line x1={girderXs[0] - 30} y1={yBot1} x2={girderXs[girderXs.length - 1] + 30} y2={yBot1} stroke={barStroke('i2')} strokeWidth={2.0} />
        <line x1={girderXs[0] - 30} y1={yBot2} x2={girderXs[girderXs.length - 1] + 30} y2={yBot2} stroke={barStroke('i2a')} strokeWidth={1.6} />

        <line x1={girderXs[0] - 26} y1={ySide1} x2={girderXs[girderXs.length - 1] + 26} y2={ySide1} stroke={barStroke('i3')} strokeWidth={1.25} />
        <line x1={girderXs[0] - 26} y1={ySide2} x2={girderXs[girderXs.length - 1] + 26} y2={ySide2} stroke={barStroke('i3a')} strokeWidth={1.25} />
        <line x1={girderXs[0] - 26} y1={ySide3} x2={girderXs[girderXs.length - 1] + 26} y2={ySide3} stroke={barStroke('i3b')} strokeWidth={1.25} />

        {/* Vertical stirrups i4 */}
        {girderXs.slice(0, -1).map((gx, bayIdx) => {
          const xStart = gx + 46;
          const xEnd = girderXs[bayIdx + 1] - 46;
          return Array.from({ length: 8 }).map((_, k) => {
            const sx = xStart + (k / 7) * (xEnd - xStart);
            return <line key={`${bayIdx}-${k}`} x1={sx} y1={yDeck + 8} x2={sx} y2={yDeck + slabH + girderH - 40} stroke={barStroke('i4')} strokeWidth={0.85} />;
          });
        })}

        {/* Section D-D Cut Line & Flags */}
        <line x1={xSecCutD} y1={yDeck - 34} x2={xSecCutD} y2={yDeck + slabH + girderH + 14} stroke={palette.dim} strokeWidth={0.95} strokeDasharray="8 3 2 3" />
        <CadSectionCutFlag x={xSecCutD} y={yDeck - 34} dir="left" label="D" palette={palette} />
        <CadSectionCutFlag x={xSecCutD} y={yDeck + slabH + girderH + 14} dir="left" label="D" palette={palette} />

        {/* Detail "3" and Detail "4" frames + leaders */}
        <rect x={girderXs[0] - 50} y={yDeck + slabH - 8} width={100} height={girderH + 14} rx={6} fill="none" stroke={palette.dim} strokeWidth={0.95} strokeDasharray="6 3" />
        <CadLeaderCallout
          targetX={girderXs[0] - 50}
          targetY={yDeck + slabH + girderH - 26}
          elbowX={girderXs[0] - 68}
          elbowY={yDeck + slabH + girderH - 10}
          shelfEndX={girderXs[0] - 78}
          lines={['DETAIL "3"']}
          palette={palette}
          fontSize={9.5}
        />
        <rect x={girderXs[1] - 50} y={yDeck + slabH - 8} width={100} height={girderH + 14} rx={6} fill="none" stroke={palette.dim} strokeWidth={0.95} strokeDasharray="6 3" />
        <CadLeaderCallout
          targetX={girderXs[1] - 50}
          targetY={yDeck + slabH + girderH - 26}
          elbowX={girderXs[1] - 68}
          elbowY={yDeck + slabH + girderH - 10}
          shelfEndX={girderXs[1] - 78}
          lines={['DETAIL "4"']}
          palette={palette}
          fontSize={9.5}
        />

        {/* Bar mark circles with leaders */}
        {elevBubbles.map((b) => (
          <SuiteBarCircle
            key={b.mark}
            mark={b.mark}
            cx={b.cx}
            cy={b.cy}
            leaderTo={b.leaderTo}
            palette={palette}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={onSelectMark}
            onHoverMark={onHoverMark}
          />
        ))}

        {showDimensions && (
          <>
            <DimHorizontal x1={girderXs[0] + 44} x2={girderXs[1] - 44} y={yDeck + slabH + girderH - 66} label={`${icg.dowelOuterBotExt}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={girderXs[1] + 44} x2={girderXs[2] - 44} y={yDeck + slabH + girderH - 66} label={`${icg.dowelOuterBotExt}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={girderXs[0] + 44} x2={girderXs[0] + 130} y={yDeck + slabH + girderH * 0.6} label={`${icg.dowelOuterMidExt}`} palette={palette} fontSize={9} />
            <DimHorizontal x1={girderXs[1] + 44} x2={girderXs[1] + 130} y={yDeck + slabH + girderH * 0.4} label={`${icg.dowelCenterMidExt}`} palette={palette} fontSize={9} />
          </>
        )}

        <UnderlinedViewTitle
          cx={xL + deckW / 2}
          y={yDeck + slabH + girderH + 66}
          lines={['ELEVATION SHOWING REINF. IN', 'INTERMEDIATE CROSS GIRDER']}
          scaleText="(SCALE 1:40)"
          palette={palette}
        />
      </g>

      {/* TOP CENTER: SECTION D-D (SCALE 1:25) */}
      <g transform="translate(1155, 195)">
        <polygon points="-80,0 100,0 100,42 36,42 36,330 -10,330 -10,42 -80,42" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.6} />
        <CadBreakLine x1={-80} y1={-6} x2={-80} y2={48} palette={palette} zigSize={5.5} />
        <CadBreakLine x1={100} y1={-6} x2={100} y2={48} palette={palette} zigSize={5.5} />
        <line x1={-76} y1={10} x2={96} y2={10} stroke={palette.dim} strokeWidth={1.1} strokeDasharray="5 3" />
        <line x1={-76} y1={34} x2={96} y2={34} stroke={palette.dim} strokeWidth={1.1} strokeDasharray="5 3" />

        <rect x={-4} y={6} width={34} height={316} rx={2} fill="none" stroke={barStroke('i4')} strokeWidth={1.6} />
        {[2, 13, 24].map((dx) => (
          <g key={dx}>
            <circle cx={dx} cy={12} r={2.8} fill={barStroke('i1')} />
            <circle cx={dx} cy={22} r={2.4} fill={barStroke('i1a')} />
            <circle cx={dx} cy={316} r={2.8} fill={barStroke('i2')} />
            <circle cx={dx} cy={305} r={2.4} fill={barStroke('i2a')} />
          </g>
        ))}
        {[90, 150, 210, 265].map((ly) => (
          <g key={ly}>
            <circle cx={-0.5} cy={ly - 4} r={2.2} fill={barStroke('i3')} />
            <circle cx={26.5} cy={ly - 4} r={2.2} fill={barStroke('i3')} />
            <line x1={-4} y1={ly} x2={30} y2={ly} stroke={barStroke('i5')} strokeWidth={1.15} />
          </g>
        ))}

        <CadLeaderCallout
          targetX={2}
          targetY={17}
          elbowX={-26}
          elbowY={-32}
          shelfEndX={-42}
          marker="dot"
          lines={[`${icg.spacerBarDia}Φ SPACER @${icg.spacerBarSpacing} C/C`]}
          palette={palette}
          fontSize={8.8}
          mono
        />
        <CadLeaderCallout
          targetX={-56}
          targetY={10}
          elbowX={-92}
          elbowY={-6}
          shelfEndX={-106}
          lines={['DECK SLAB REINF.']}
          palette={palette}
          fontSize={8.8}
        />
        <CadLeaderCallout
          targetX={2}
          targetY={310}
          elbowX={-30}
          elbowY={352}
          shelfEndX={-46}
          marker="dot"
          lines={[`${icg.spacerBarDia}Φ SPACER @${icg.spacerBarSpacing} C/C`]}
          palette={palette}
          fontSize={8.8}
          mono
        />

        {showDimensions && (
          <DimHorizontal x1={-10} x2={36} y={356} extFromY1={330} extFromY2={330} label={`${c.intCrossGirderThick}`} palette={palette} fontSize={9.5} />
        )}

        <SuiteBarCircle mark="i1" cx={56} cy={-26} leaderTo={{ x: 24, y: 12, elbowX: 56, elbowY: 12 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i1a" cx={124} cy={18} leaderTo={{ x: 24, y: 22, elbowX: 84, elbowY: 22 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i3" cx={82} cy={126} suffixText="B/F" leaderTo={{ x: 26.5, y: 146, elbowX: 54, elbowY: 146 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i4" cx={-52} cy={150} leaderTo={{ x: -4, y: 150 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i5" cx={-52} cy={210} leaderTo={{ x: 8, y: 210 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i2a" cx={86} cy={305} leaderTo={{ x: 24, y: 305 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i2" cx={86} cy={336} suffixText="(2 LAYERS)" leaderTo={{ x: 24, y: 316, elbowX: 54, elbowY: 316 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />

        <UnderlinedViewTitle cx={14} y={398} lines={['SECTION D-D']} scaleText={`(SCALE 1:25 · ${c.intCrossGirderThick} THK)`} palette={palette} />
      </g>

      {/* BOTTOM LEFT: DETAIL "3" (Outer Girder Dowels, Scale 1:25) */}
      <g transform="translate(150, 815)">
        <rect x={10} y={14} width={96} height={228} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={1.1} />
        <polygon points={buildIGirderPolygon(58, 0, c, 0.095)} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.6} />
        {[28, 58, 88].map((sx) => (
          <g key={sx}>
            <line x1={sx} y1={-16} x2={sx} y2={24} stroke={barStroke('i4a')} strokeWidth={1.4} />
            <circle cx={sx + 2} cy={-16} r={2} fill={barStroke('i4a')} />
          </g>
        ))}
        <line x1={18} y1={85} x2={275} y2={85} stroke={barStroke('i3')} strokeWidth={1.6} />
        <line x1={18} y1={148} x2={205} y2={148} stroke={barStroke('i3a')} strokeWidth={1.6} />
        <line x1={12} y1={212} x2={252} y2={204} stroke={barStroke('i2')} strokeWidth={2.0} />
        <line x1={12} y1={218} x2={252} y2={210} stroke={barStroke('i2a')} strokeWidth={1.6} />
        {showDimensions && (
          <>
            <DimHorizontal x1={106} x2={275} y={66} label={`${icg.dowelOuterTopExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={106} x2={205} y={132} label={`${icg.dowelOuterMidExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={106} x2={252} y={190} label={`${icg.dowelOuterBotExt}`} palette={palette} fontSize={9.2} />
          </>
        )}
        <CadLeaderCallout targetX={58} targetY={180} elbowX={-16} elbowY={180} shelfEndX={-26} lines={['LONGITUDINAL', 'GIRDER']} palette={palette} fontSize={8.8} />
        <SuiteBarCircle mark="i4a" cx={-28} cy={-24} leaderTo={{ x: 28, y: -16, elbowX: 4, elbowY: -16 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i3" cx={36} cy={-34} leaderTo={{ x: 36, y: 85 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i3a" cx={82} cy={-34} leaderTo={{ x: 82, y: 148 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i2" cx={280} cy={198} leaderTo={{ x: 245, y: 204 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i2a" cx={280} cy={226} leaderTo={{ x: 245, y: 210 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={110} y={318} lines={['DETAIL "3"']} subNote="(DETAIL OF DOWEL BARS FOR INTERMEDIATE CROSS GIRDER)" scaleText="(SCALE 1:25)" palette={palette} />
      </g>

      {/* BOTTOM CENTER: DETAIL "4" (Center Girder Dowels, Scale 1:25) */}
      <g transform="translate(925, 815)">
        <rect x={10} y={14} width={96} height={228} fill="url(#suite-cross-hatch)" stroke={palette.concrete} strokeWidth={1.1} />
        <polygon points={buildIGirderPolygon(58, 0, c, 0.095)} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.6} />
        {[28, 58, 88].map((sx) => (
          <g key={sx}>
            <line x1={sx} y1={-16} x2={sx} y2={24} stroke={barStroke('i4a')} strokeWidth={1.4} />
            <circle cx={sx + 2} cy={-16} r={2} fill={barStroke('i4a')} />
          </g>
        ))}
        <line x1={-96} y1={85} x2={212} y2={85} stroke={barStroke('i3c')} strokeWidth={1.6} />
        <line x1={-152} y1={148} x2={268} y2={148} stroke={barStroke('i3b')} strokeWidth={1.6} />
        <line x1={-152} y1={212} x2={268} y2={212} stroke={barStroke('i2b')} strokeWidth={2.0} />
        <line x1={-152} y1={218} x2={268} y2={218} stroke={barStroke('i2c')} strokeWidth={1.6} />
        {showDimensions && (
          <>
            <DimHorizontal x1={-96} x2={10} y={66} label={`${icg.dowelCenterMidExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={106} x2={212} y={66} label={`${icg.dowelCenterMidExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={-152} x2={10} y={132} label={`${icg.dowelCenterBotExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={106} x2={268} y={132} label={`${icg.dowelCenterBotExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={-152} x2={10} y={194} label={`${icg.dowelCenterBotExt}`} palette={palette} fontSize={9.2} />
            <DimHorizontal x1={106} x2={268} y={194} label={`${icg.dowelCenterBotExt}`} palette={palette} fontSize={9.2} />
          </>
        )}
        <SuiteBarCircle mark="i4a" cx={-26} cy={-24} leaderTo={{ x: 28, y: -16, elbowX: 4, elbowY: -16 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i3c" cx={36} cy={-34} leaderTo={{ x: 36, y: 85 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i3b" cx={82} cy={-34} leaderTo={{ x: 82, y: 148 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i2b" cx={296} cy={204} leaderTo={{ x: 260, y: 212 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="i2c" cx={296} cy={232} leaderTo={{ x: 260, y: 218 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={58} y={318} lines={['DETAIL "4"']} subNote="(DETAIL OF DOWEL BARS FOR INTERMEDIATE CROSS GIRDER)" scaleText="(SCALE 1:25)" palette={palette} />
      </g>

      {/* RIGHT TOP: SCHEDULE */}
      <SheetReinfScheduleTable
        x={1680}
        y={85}
        width={640}
        bars={icg.bars}
        palette={palette}
        selectedMark={selectedMark}
        hoveredMark={hoveredMark}
        onSelectMark={onSelectMark}
        onHoverMark={onHoverMark}
      />

      {/* RIGHT BOTTOM: NOTES (1–5) + LAP ZONE */}
      <g transform="translate(1540, 710)">
        <text x={0} y={18} fill={palette.text} fontSize={14} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        {[
          '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE MENTIONED.',
          '2. DIMENSIONS ARE NOT TO BE SCALED, ONLY WRITTEN DIMENSIONS SHALL BE FOLLOWED.',
          `3. REINFORCING STEEL: HYSD (TMT) BARS (${c.steelGrade}) TO IRC: 112-2020.`,
          '4. BARS SHOWN IN DRAWING ARE NOT TO BE COUNTED. ONLY WRITTEN DATA FOLLOWED.',
          `5. LAP LENGTH SHALL NOT BE LESS THAN ${icg.minLapMultiplier}Φ (CL. 15.2.2 OF IRC:112).`,
        ].map((line, i) => (
          <text key={i} x={0} y={42 + i * 22} fill={palette.text} fontSize={9.6} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{line}</text>
        ))}
        <LapZoneSchematic x={20} y={175} palette={palette} />
      </g>
    </SuiteSheetFrame>
  );
};

/**
 * SHEET 07: REINFORCEMENT DETAILS OF DECK SLAB
 * Section A-A, Section B-B, Sections C-C / D-D / E-E, Top Half Plan, Bottom Half Plan, Schedule d1–d8, Notes 1–5 + Lap Zone
 */
export const DeckSlabReinfSvg: React.FC<ReinfSheetProps> = ({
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
  const ds = suite.deckSlab;
  const barStroke = (m: string) =>
    selectedMark === m || hoveredMark === m ? palette.highlight : palette.rebar;

  const halfSpan = c.expJointSpan / 2;
  const secALen = 1040;
  const endZonePx = Math.min(340, (ds.endExtraZoneLen / Math.max(8000, halfSpan)) * secALen);
  const midZonePx = Math.min(200, (ds.midExtraZoneLen / Math.max(8000, halfSpan)) * secALen);

  return (
    <SuiteSheetFrame
      palette={palette}
      titleBlock={titleBlock}
      sheetTitleLine1="REINFORCEMENT DETAILS OF DECK SLAB"
      sheetTitleLine2={`(SPAN 1x${(c.expJointSpan / 1000).toFixed(1)}m)`}
    >
      {/* SECTION A-A (Longitudinal Half-Span Deck Slab Reinf, Scale 1:50) */}
      <g transform="translate(80, 152)">
        {/* End cross girder stem + Deck Slab */}
        <polygon points="0,30 1040,30 1040,62 56,62 56,182 30,182 30,62 0,62" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        <CadBreakLine x1={24} y1={182} x2={62} y2={182} palette={palette} zigSize={5} />
        <SymmetryLine x={1040} yTop={18} yBottom={74} palette={palette} />

        {/* Top longitudinal d2 + extra d2a/d2b */}
        <line x1={6} y1={37} x2={1038} y2={37} stroke={barStroke('d2')} strokeWidth={1.8} />
        <line x1={6} y1={42} x2={endZonePx} y2={42} stroke={barStroke('d2a')} strokeWidth={1.6} />
        <line x1={1038 - midZonePx} y1={42} x2={1038} y2={42} stroke={barStroke('d2b')} strokeWidth={1.6} />
        {/* Bottom longitudinal d4 */}
        <line x1={58} y1={55} x2={1038} y2={55} stroke={barStroke('d4')} strokeWidth={1.7} />
        {/* End slab C-bar d7 */}
        <polyline points="6,36 42,36 42,58 10,58" fill="none" stroke={barStroke('d7')} strokeWidth={1.6} />
        {/* Transverse bar dots d1 (top) & d3 (bottom) */}
        {Array.from({ length: 28 }).map((_, i) => {
          const tx = 66 + i * 35;
          return (
            <g key={i}>
              <circle cx={tx} cy={34.5} r={1.8} fill={barStroke('d1')} />
              <circle cx={tx} cy={57.5} r={1.8} fill={barStroke('d3')} />
            </g>
          );
        })}

        <SuiteBarCircle mark="d1" cx={521} cy={-26} leaderTo={{ x: 521, y: 34.5 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2" cx={610} cy={2} leaderTo={{ x: 610, y: 37 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2a" cx={150} cy={2} leaderTo={{ x: 150, y: 42 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2b" cx={935} cy={2} leaderTo={{ x: 935, y: 42 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d3" cx={386} cy={102} leaderTo={{ x: 381, y: 57.5, elbowX: 386, elbowY: 74 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d4" cx={565} cy={102} leaderTo={{ x: 565, y: 55 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d7" cx={-12} cy={88} leaderTo={{ x: 20, y: 58, elbowX: -12, elbowY: 58 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />

        {showDimensions && (
          <>
            <DimHorizontal x1={0} x2={endZonePx} y={-20} extFromY1={30} extFromY2={42} label={`${ds.endExtraZoneLen}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={1040 - midZonePx} x2={1040} y={-20} extFromY1={42} extFromY2={30} label={`${ds.midExtraZoneLen}`} palette={palette} fontSize={9.5} />
          </>
        )}
        <UnderlinedViewTitle cx={520} y={166} lines={['SECTION A-A']} scaleText="(SCALE 1:50)" palette={palette} />
      </g>

      {/* SECTION B-B (Transverse Deck Slab Reinf, Scale 1:50) */}
      <g transform="translate(120, 470)">
        <polygon points="0,42 230,28 460,42 460,64 230,50 0,64" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        {/* Crash barriers */}
        <polygon points="0,42 26,42 18,-18 4,-18" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.2} />
        <polygon points="460,42 434,42 442,-18 456,-18" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.2} />
        {/* 3 girder top flanges + bottom break lines */}
        {[66, 230, 394].map((gx) => (
          <g key={gx}>
            <polygon points={`${gx - 34},60 ${gx + 34},60 ${gx + 14},78 ${gx + 14},122 ${gx - 14},122 ${gx - 14},78`} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.3} />
            <CadBreakLine x1={gx - 19} y1={122} x2={gx + 19} y2={122} palette={palette} zigSize={4.5} />
          </g>
        ))}
        {/* Top & bottom transverse bars d1, d3 + edge hairpin d8 + longitudinal dots d2, d4, d5, d5a */}
        <polyline points="6,47 230,34 454,47" fill="none" stroke={barStroke('d1')} strokeWidth={1.8} />
        <polyline points="6,59 230,45 454,59" fill="none" stroke={barStroke('d3')} strokeWidth={1.8} />
        <polyline points="34,46 6,46 6,60 34,60" fill="none" stroke={barStroke('d8')} strokeWidth={1.6} />
        <polyline points="426,46 454,46 454,60 426,60" fill="none" stroke={barStroke('d8')} strokeWidth={1.6} />
        {Array.from({ length: 19 }).map((_, i) => {
          const lx = 14 + i * 24;
          const tCamber = 1 - Math.abs(lx - 230) / 230;
          const yT = 49.5 - tCamber * 13;
          const yB = 56.5 - tCamber * 13;
          const isEdge = i === 0 || i === 18;
          return (
            <g key={i}>
              <circle cx={lx} cy={yT} r={1.8} fill={isEdge ? barStroke('d5') : barStroke('d2')} />
              <circle cx={lx} cy={yB} r={1.8} fill={isEdge ? barStroke('d5a') : barStroke('d4')} />
            </g>
          );
        })}

        <SuiteBarCircle mark="d1" cx={182} cy={-4} leaderTo={{ x: 182, y: 37 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2" cx={254} cy={-26} leaderTo={{ x: 254, y: 38 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d3" cx={175} cy={98} leaderTo={{ x: 175, y: 49 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d4" cx={322} cy={98} leaderTo={{ x: 326, y: 49 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d5" cx={-28} cy={34} leaderTo={{ x: 14, y: 49, elbowX: -8, elbowY: 49 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d5a" cx={-28} cy={72} leaderTo={{ x: 14, y: 56, elbowX: -8, elbowY: 56 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d8" cx={56} cy={4} leaderTo={{ x: 24, y: 46, elbowX: 56, elbowY: 24 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={230} y={168} lines={['SECTION B-B']} scaleText={`(SCALE 1:50 · ${c.deckWidth} WIDE)`} palette={palette} />
      </g>

      {/* SECTION E-E (Cantilever End Detail, Scale 1:25) */}
      <g transform="translate(755, 465)">
        <polygon points="0,35 280,35 280,72 135,72 95,112 0,112" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        <CadBreakLine x1={280} y1={28} x2={280} y2={78} palette={palette} zigSize={5.5} />
        <line x1={8} y1={43} x2={275} y2={43} stroke={barStroke('d2')} strokeWidth={1.7} />
        <polyline points="8,104 90,104 132,65 275,65" fill="none" stroke={barStroke('d4a')} strokeWidth={1.7} />
        {[20, 42, 64, 86, 108].map((dx) => (
          <circle key={dx} cx={dx} cy={49} r={2.8} fill={barStroke('d6')} />
        ))}
        {[145, 175, 205, 235, 265].map((dx) => (
          <g key={dx}>
            <circle cx={dx} cy={40} r={2.2} fill={barStroke('d1')} />
            <circle cx={dx} cy={68} r={2.2} fill={barStroke('d3')} />
          </g>
        ))}
        {[20, 42, 64, 86].map((dx) => (
          <circle key={dx} cx={dx} cy={98} r={2.8} fill={barStroke('d6a')} />
        ))}
        {showDimensions && (
          <>
            <DimHorizontal x1={0} x2={95} y={132} extFromY1={112} extFromY2={112} label={`${ds.endThickenedSpan}`} palette={palette} fontSize={8.8} />
            <DimHorizontal x1={95} x2={135} y={132} extFromY1={112} extFromY2={72} label={`${ds.endHaunchLen}`} palette={palette} fontSize={8.8} />
            <DimHorizontal x1={95} x2={210} y={96} label={`${ds.cantileverReinforceLen}`} palette={palette} fontSize={9.2} />
          </>
        )}
        <SuiteBarCircle mark="d6" cx={-28} cy={52} leaderTo={{ x: 20, y: 49 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d6a" cx={42} cy={156} leaderTo={{ x: 42, y: 98 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2" cx={155} cy={8} leaderTo={{ x: 155, y: 43 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d4a" cx={225} cy={8} leaderTo={{ x: 225, y: 65 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={140} y={188} lines={['SECTION E-E']} scaleText="(SCALE 1:25)" palette={palette} />
      </g>

      {/* SECTION C-C (End Slab Over End Cross Girder, Scale 1:25) */}
      <g transform="translate(1235, 160)">
        <polygon points="0,30 270,30 270,68 115,68 115,152 75,152 75,92 0,92" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        <CadBreakLine x1={270} y1={24} x2={270} y2={74} palette={palette} zigSize={5.5} />
        <CadBreakLine x1={69} y1={152} x2={121} y2={152} palette={palette} zigSize={4.5} />
        {/* Faint projecting End Cross Girder stirrups */}
        <rect x={81} y={36} width={28} height={114} fill="none" stroke={palette.dim} strokeWidth={1.0} strokeDasharray="4 3" />
        <line x1={8} y1={38} x2={265} y2={38} stroke={barStroke('d2')} strokeWidth={1.6} />
        <line x1={120} y1={60} x2={265} y2={60} stroke={barStroke('d4')} strokeWidth={1.6} />
        <polyline points="8,44 65,44 65,86 12,86" fill="none" stroke={barStroke('d7')} strokeWidth={1.6} />
        {[18, 36, 54].map((dx) => (
          <g key={dx}>
            <circle cx={dx} cy={41} r={2.5} fill={barStroke('d6')} />
            <circle cx={dx} cy={82} r={2.5} fill={barStroke('d6a')} />
          </g>
        ))}
        {showDimensions && (
          <>
            <DimHorizontal x1={0} x2={75} y={12} extFromY1={30} extFromY2={30} label={`${ds.endThickenedSpan}`} palette={palette} fontSize={8.8} />
            <DimHorizontal x1={75} x2={115} y={12} extFromY1={30} extFromY2={30} label={`${c.endCrossGirderThick}`} palette={palette} fontSize={8.8} />
          </>
        )}
        <CadLeaderCallout
          targetX={109}
          targetY={126}
          elbowX={136}
          elbowY={126}
          shelfEndX={148}
          lines={['END CROSS GIRDER REINF.', '(REFER SEPARATE DRG.)']}
          palette={palette}
          fontSize={8.4}
        />
        <SuiteBarCircle mark="d6" cx={-28} cy={41} leaderTo={{ x: 18, y: 41 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d7" cx={20} cy={128} leaderTo={{ x: 20, y: 86 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d6a" cx={56} cy={128} leaderTo={{ x: 54, y: 82 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2" cx={205} cy={6} leaderTo={{ x: 205, y: 38 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d4" cx={238} cy={96} leaderTo={{ x: 238, y: 60 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={135} y={194} lines={['SECTION C-C']} scaleText="(SCALE 1:25)" palette={palette} />
      </g>

      {/* SECTION D-D (End Slab Over Longitudinal Girder, Scale 1:25) */}
      <g transform="translate(1235, 455)">
        <polygon points="0,30 270,30 270,68 115,68 115,152 45,152 45,92 0,92" fill={palette.concreteFill} stroke={palette.concrete} strokeWidth={1.5} />
        <CadBreakLine x1={270} y1={24} x2={270} y2={74} palette={palette} zigSize={5.5} />
        <CadBreakLine x1={39} y1={152} x2={121} y2={152} palette={palette} zigSize={5} />
        {/* Faint projecting Longitudinal Girder shear stirrups */}
        <rect x={54} y={38} width={52} height={112} fill="none" stroke={palette.dim} strokeWidth={1.0} strokeDasharray="4 3" />
        <line x1={8} y1={38} x2={265} y2={38} stroke={barStroke('d2')} strokeWidth={1.6} />
        <line x1={120} y1={60} x2={265} y2={60} stroke={barStroke('d4')} strokeWidth={1.6} />
        <polyline points="8,44 96,44 96,86 12,86" fill="none" stroke={barStroke('d7a')} strokeWidth={1.6} />
        {[18, 34].map((dx) => (
          <g key={dx}>
            <circle cx={dx} cy={41} r={2.4} fill={barStroke('d6')} />
            <circle cx={dx} cy={82} r={2.4} fill={barStroke('d6a')} />
          </g>
        ))}
        {showDimensions && (
          <DimHorizontal x1={45} x2={115} y={12} extFromY1={30} extFromY2={30} label={`${c.bearingToGirderEnd}`} palette={palette} fontSize={8.8} />
        )}
        <CadLeaderCallout
          targetX={106}
          targetY={126}
          elbowX={136}
          elbowY={126}
          shelfEndX={148}
          lines={['LONGITUDINAL GIRDER REINF.', '(REFER SEPARATE DRG.)']}
          palette={palette}
          fontSize={8.4}
        />
        <SuiteBarCircle mark="d6" cx={-28} cy={41} leaderTo={{ x: 18, y: 41 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d7a" cx={22} cy={126} leaderTo={{ x: 22, y: 86 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2" cx={205} cy={6} leaderTo={{ x: 205, y: 38 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d4" cx={238} cy={96} leaderTo={{ x: 238, y: 60 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={135} y={192} lines={['SECTION D-D']} scaleText="(SCALE 1:25)" palette={palette} />
      </g>

      {/* BOTTOM LEFT: TOP HALF PLAN (SCALE 1:100) */}
      <g transform="translate(95, 920)">
        <rect x={0} y={0} width={660} height={290} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
        {/* Edge longitudinal d5 & hairpin d8 bands top & bottom */}
        <rect x={0} y={0} width={660} height={22} fill={palette.concreteFill} stroke={barStroke('d5')} strokeWidth={1.1} />
        <rect x={0} y={268} width={660} height={22} fill={palette.concreteFill} stroke={barStroke('d5')} strokeWidth={1.1} />
        {/* 3 girder outlines dashed */}
        {[46, 145, 244].map((gy) => (
          <line key={gy} x1={0} y1={gy} x2={660} y2={gy} stroke={palette.dim} strokeWidth={1.0} strokeDasharray="8 4" />
        ))}
        {/* Representative bars + Distribution Extents */}
        <line x1={8} y1={84} x2={656} y2={84} stroke={barStroke('d2')} strokeWidth={1.7} />
        <ZoneExtentArrowV x={380} y1={24} y2={266} stroke={palette.dim} />
        <line x1={470} y1={4} x2={470} y2={286} stroke={barStroke('d1')} strokeWidth={1.7} />
        <ZoneExtentArrowH x1={12} x2={654} y={196} stroke={palette.dim} />

        {/* Extra bar zones d2a (left 6500) & d2b (right 2850) */}
        <line x1={8} y1={145} x2={205} y2={145} stroke={barStroke('d2a')} strokeWidth={2.0} />
        <ZoneExtentArrowV x={92} y1={24} y2={266} stroke={palette.dim} />
        <line x1={550} y1={145} x2={656} y2={145} stroke={barStroke('d2b')} strokeWidth={2.0} />
        <ZoneExtentArrowV x={600} y1={24} y2={266} stroke={palette.dim} />

        {/* Edge hairpin d8 sample loops */}
        <polyline points="210,22 210,4 218,4 218,22" fill="none" stroke={barStroke('d8')} strokeWidth={1.6} />

        {/* Section Cut Flags A, B, C, D, E */}
        <CadSectionCutFlag x={-16} y={102} dir="up" label="A" palette={palette} />
        <CadSectionCutFlag x={320} y={-10} dir="right" label="B" palette={palette} />
        <CadSectionCutFlag x={320} y={302} dir="right" label="B" palette={palette} />
        <CadSectionCutFlag x={-16} y={194} dir="up" label="C" palette={palette} />
        <CadSectionCutFlag x={-16} y={244} dir="up" label="D" palette={palette} />
        <CadSectionCutFlag x={-16} y={24} dir="up" label="E" palette={palette} />

        <SymmetryLine x={660} yTop={0} yBottom={290} palette={palette} />
        {showDimensions && (
          <>
            <DimVertical x={-48} y1={0} y2={22} extFromX1={0} extFromX2={0} label="500" palette={palette} fontSize={8.5} labelOffsetY={-16} />
            <DimHorizontal x1={8} x2={205} y={128} label={`${ds.endExtraZoneLen}`} palette={palette} fontSize={9.5} />
            <DimHorizontal x1={550} x2={656} y={226} label={`${ds.midExtraZoneLen}`} palette={palette} fontSize={9.5} />
          </>
        )}
        <SuiteBarCircle mark="d2a" cx={64} cy={-28} leaderTo={{ x: 64, y: 145 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d8" cx={214} cy={-28} leaderTo={{ x: 214, y: 8 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d5" cx={295} cy={-28} leaderTo={{ x: 295, y: 12 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2" cx={380} cy={-28} leaderTo={{ x: 380, y: 84 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d1" cx={470} cy={-28} leaderTo={{ x: 470, y: 54 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d2b" cx={578} cy={-28} leaderTo={{ x: 578, y: 145 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={330} y={356} lines={['TOP HALF PLAN']} scaleText="(SCALE 1:100)" palette={palette} />
      </g>

      {/* BOTTOM CENTER: BOTTOM HALF PLAN (SCALE 1:100) */}
      <g transform="translate(835, 920)">
        <rect x={0} y={0} width={660} height={290} fill={palette.bg} stroke={palette.concrete} strokeWidth={1.5} />
        <rect x={0} y={0} width={660} height={22} fill={palette.concreteFill} stroke={barStroke('d5a')} strokeWidth={1.1} />
        <rect x={0} y={268} width={660} height={22} fill={palette.concreteFill} stroke={barStroke('d5a')} strokeWidth={1.1} />
        {[46, 145, 244].map((gy) => (
          <line key={gy} x1={0} y1={gy} x2={660} y2={gy} stroke={palette.dim} strokeWidth={1.0} strokeDasharray="8 4" />
        ))}
        {/* End cross girder strip d6/d6a/d7/d7a */}
        <rect x={6} y={6} width={28} height={278} fill={palette.concreteFill} stroke={barStroke('d6')} strokeWidth={1.2} />
        <line x1={18} y1={10} x2={18} y2={280} stroke={barStroke('d6a')} strokeWidth={1.5} />
        <line x1={6} y1={46} x2={44} y2={46} stroke={barStroke('d7a')} strokeWidth={1.8} />
        <line x1={6} y1={96} x2={34} y2={96} stroke={barStroke('d7')} strokeWidth={1.8} />
        {/* Bottom main bars d4, d3, cranked d4a */}
        <line x1={6} y1={15} x2={115} y2={15} stroke={barStroke('d4a')} strokeWidth={1.8} />
        <line x1={36} y1={145} x2={656} y2={145} stroke={barStroke('d4')} strokeWidth={1.7} />
        <ZoneExtentArrowV x={520} y1={24} y2={266} stroke={palette.dim} />
        <line x1={430} y1={4} x2={430} y2={286} stroke={barStroke('d3')} strokeWidth={1.7} />
        <ZoneExtentArrowH x1={38} x2={654} y={204} stroke={palette.dim} />
        <polyline points="210,22 210,4 218,4 218,22" fill="none" stroke={barStroke('d8')} strokeWidth={1.6} />

        <SymmetryLine x={660} yTop={0} yBottom={290} palette={palette} />
        {showDimensions && (
          <DimVertical x={-26} y1={0} y2={22} extFromX1={0} extFromX2={0} label="500" palette={palette} fontSize={8.5} labelOffsetY={-16} />
        )}
        <SuiteBarCircle mark="d4a" cx={68} cy={-28} leaderTo={{ x: 68, y: 15 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d6" cx={-28} cy={70} leaderTo={{ x: 14, y: 70 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d7" cx={-28} cy={104} leaderTo={{ x: 20, y: 96 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d7a" cx={-28} cy={145} leaderTo={{ x: 26, y: 46, elbowX: -6, elbowY: 46 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d6a" cx={-28} cy={186} leaderTo={{ x: 18, y: 186 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d8" cx={214} cy={-28} leaderTo={{ x: 214, y: 8 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d5a" cx={310} cy={-28} leaderTo={{ x: 310, y: 12 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d3" cx={430} cy={-28} leaderTo={{ x: 430, y: 62 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <SuiteBarCircle mark="d4" cx={560} cy={-28} leaderTo={{ x: 560, y: 145 }} palette={palette} selectedMark={selectedMark} hoveredMark={hoveredMark} onSelectMark={onSelectMark} onHoverMark={onHoverMark} />
        <UnderlinedViewTitle cx={330} y={356} lines={['BOTTOM HALF PLAN']} scaleText="(SCALE 1:100)" palette={palette} />
      </g>

      {/* RIGHT TOP: 14-ROW SCHEDULE */}
      <SheetReinfScheduleTable
        x={1680}
        y={75}
        width={640}
        bars={ds.bars}
        palette={palette}
        selectedMark={selectedMark}
        hoveredMark={hoveredMark}
        onSelectMark={onSelectMark}
        onHoverMark={onHoverMark}
      />

      {/* RIGHT BOTTOM: NOTES (1–5) + LAP ZONE */}
      <g transform="translate(1590, 725)">
        <text x={0} y={18} fill={palette.text} fontSize={14} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif" textDecoration="underline">NOTES:-</text>
        {[
          '1. ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE MENTIONED.',
          '2. DIMENSIONS ARE NOT TO BE SCALED, ONLY WRITTEN DIMENSIONS SHALL BE FOLLOWED.',
          `3. REINFORCING STEEL: HYSD (TMT) BARS (${c.steelGrade}) TO IRC: 112-2020.`,
          '4. BARS SHOWN IN DRAWING ARE NOT TO BE COUNTED. ONLY WRITTEN DATA FOLLOWED.',
          `5. LAP LENGTH SHALL NOT BE LESS THAN ${ds.minLapMultiplier}Φ (CL. 15.2.2 OF IRC:112).`,
        ].map((line, i) => (
          <text key={i} x={0} y={42 + i * 21} fill={palette.text} fontSize={9.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{line}</text>
        ))}
        <LapZoneSchematic x={10} y={168} palette={palette} />
      </g>
    </SuiteSheetFrame>
  );
};
