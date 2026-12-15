import React from 'react';
import {
  CommonBridgeVariables,
  SheetBarRow,
} from '../../../model/bridgeSuiteParams';
import { TitleBlockConfig } from '../../../model/girderParams';
import { CadPalette } from '../CadPrimitives';

export const SUITE_SHEET_W = 2384;
export const SUITE_SHEET_H = 1684;

interface SuiteSheetFrameProps {
  palette: CadPalette;
  titleBlock: TitleBlockConfig;
  sheetTitleLine1: string;
  sheetTitleLine2?: string;
  children: React.ReactNode;
}

export const SuiteSheetFrame: React.FC<SuiteSheetFrameProps> = ({
  palette,
  titleBlock,
  sheetTitleLine1,
  sheetTitleLine2,
  children,
}) => {
  const y0 = SUITE_SHEET_H - 160;
  const h = 136;
  const xStart = 24;
  const xEnd = SUITE_SHEET_W - 24;
  const y1 = y0 + h;

  const xRevDate = 72;
  const xRevDesc = 152;
  const xClient = 465;
  const xProject = 815;
  const xConsultant = 1210;
  const xStamp = 1615;
  const xSignLabel = 1855;
  const xSignVal = 1960;
  const xStatusLabel = 2070;
  const xStatusVal = 2148;
  const signRowH = h / 5;

  return (
    <g>
      <defs>
        <pattern
          id="suite-precast-hatch"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="10" stroke={palette.dim} strokeWidth="0.9" />
          <line x1="5" y1="0" x2="5" y2="10" stroke={palette.dim} strokeWidth="0.45" />
        </pattern>
        <pattern
          id="suite-cross-hatch"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 6 L6 0 L12 6 M0 12 L6 6 L12 12"
            fill="none"
            stroke={palette.dim}
            strokeWidth="0.8"
          />
        </pattern>
      </defs>

      {/* Sheet Background */}
      <rect x={0} y={0} width={SUITE_SHEET_W} height={SUITE_SHEET_H} fill={palette.bg} />

      {/* Outer ISO A1 Drawing Border */}
      <rect
        x={24}
        y={24}
        width={SUITE_SHEET_W - 48}
        height={SUITE_SHEET_H - 48}
        fill="none"
        stroke={palette.border}
        strokeWidth={2.0}
      />

      {/* Drawing Body */}
      {children}

      {/* Standard Engineering Title Block */}
      <g>
        <rect
          x={xStart}
          y={y0}
          width={xEnd - xStart}
          height={h}
          fill={palette.bg}
          stroke={palette.border}
          strokeWidth={1.5}
        />
        {[
          xRevDate,
          xRevDesc,
          xClient,
          xProject,
          xConsultant,
          xStamp,
          xSignLabel,
          xSignVal,
          xStatusLabel,
          xStatusVal,
        ].map((xv, idx) => (
          <line key={idx} x1={xv} y1={y0} x2={xv} y2={y1} stroke={palette.border} strokeWidth={1.0} />
        ))}

        {/* Revision rows */}
        {[1, 2, 3, 4, 5].map((r) => (
          <line
            key={r}
            x1={xStart}
            y1={y0 + r * (h / 6)}
            x2={xClient}
            y2={y0 + r * (h / 6)}
            stroke={palette.border}
            strokeWidth={0.7}
          />
        ))}
        <text x={(xStart + xRevDate) / 2} y={y1 - 6} textAnchor="middle" fill={palette.text} fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">REV</text>
        <text x={(xRevDate + xRevDesc) / 2} y={y1 - 6} textAnchor="middle" fill={palette.text} fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">DATE</text>
        <text x={(xRevDesc + xClient) / 2} y={y1 - 6} textAnchor="middle" fill={palette.text} fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">DESCRIPTION OF REVISIONS</text>

        {/* Client */}
        <text x={xClient + 10} y={y0 + 16} fill={palette.mutedText} fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">CLIENT / AUTHORITY :</text>
        <text x={(xClient + xProject) / 2} y={y0 + 50} textAnchor="middle" fill={palette.text} fontSize={11} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.clientLine1}</text>
        <text x={(xClient + xProject) / 2} y={y0 + 70} textAnchor="middle" fill={palette.text} fontSize={10.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.clientLine2}</text>
        <text x={(xClient + xProject) / 2} y={y0 + 90} textAnchor="middle" fill={palette.text} fontSize={10.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.clientLine3}</text>

        {/* Project */}
        <text x={xProject + 10} y={y0 + 16} fill={palette.mutedText} fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">PROJECT :</text>
        <text x={xProject + 12} y={y0 + 44} fill={palette.text} fontSize={10} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.projectLine1}</text>
        <text x={xProject + 12} y={y0 + 62} fill={palette.text} fontSize={9.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.projectLine2}</text>
        <text x={xProject + 12} y={y0 + 80} fill={palette.text} fontSize={9.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.projectLine3}</text>
        <text x={xProject + 12} y={y0 + 98} fill={palette.text} fontSize={9.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.projectLine4}</text>

        {/* Consultant */}
        <text x={xConsultant + 10} y={y0 + 16} fill={palette.mutedText} fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">CONSULTANT :</text>
        {/* Architectural Prism Emblem */}
        <g transform={`translate(${xConsultant + 14}, ${y0 + 36})`}>
          <polygon points="28,2 8,36 48,36" fill="none" stroke={palette.concrete} strokeWidth={1.6} />
          <polygon points="28,10 15,33 41,33" fill={palette.dim} fillOpacity={0.22} stroke={palette.concrete} strokeWidth={1.0} />
          <line x1={28} y1={2} x2={28} y2={36} stroke={palette.concrete} strokeWidth={1.0} />
          <text x={28} y={47} textAnchor="middle" fill={palette.text} fontSize={7.2} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">DESIGN LINE</text>
          <text x={28} y={55} textAnchor="middle" fill={palette.mutedText} fontSize={4.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">CONSULTANCY SERVICES</text>
        </g>
        <text x={xConsultant + 78} y={y0 + 48} fill={palette.text} fontSize={10.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.consultantName}</text>
        <text x={xConsultant + 78} y={y0 + 66} fill={palette.text} fontSize={8.8} fontWeight={500} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.consultantAddr1}</text>
        <text x={xConsultant + 78} y={y0 + 82} fill={palette.text} fontSize={8.8} fontWeight={500} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.consultantAddr2}</text>
        <text x={xConsultant + 78} y={y0 + 98} fill={palette.text} fontSize={8.8} fontWeight={600} fontFamily="JetBrains Mono, monospace">{titleBlock.consultantPhone}</text>

        {/* Signatures */}
        {[
          { lbl: 'DRAWN BY', val: titleBlock.drawnBy },
          { lbl: 'DESIGNED BY', val: titleBlock.designedBy },
          { lbl: 'CHECKED BY', val: titleBlock.checkedBy },
          { lbl: 'APPROVED BY', val: titleBlock.approvedBy },
          { lbl: 'DATE:', val: titleBlock.date },
        ].map((row, idx) => (
          <g key={row.lbl}>
            {idx > 0 && (
              <line
                x1={xSignLabel}
                y1={y0 + idx * signRowH}
                x2={xStatusLabel}
                y2={y0 + idx * signRowH}
                stroke={palette.border}
                strokeWidth={0.9}
              />
            )}
            <text x={xSignLabel + 8} y={y0 + idx * signRowH + 17} fill={palette.mutedText} fontSize={8.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
              {row.lbl}
            </text>
            <text x={(xSignVal + xStatusLabel) / 2} y={y0 + idx * signRowH + 17} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
              {row.val}
            </text>
          </g>
        ))}

        {/* Status / Title / Drawing No */}
        <line x1={xStatusLabel} y1={y0 + 34} x2={xEnd} y2={y0 + 34} stroke={palette.border} strokeWidth={1.0} />
        <line x1={xStatusLabel} y1={y0 + 100} x2={xEnd} y2={y0 + 100} stroke={palette.border} strokeWidth={1.0} />
        <text x={xStatusLabel + 10} y={y0 + 21} fill={palette.mutedText} fontSize={9} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">STATUS</text>
        <text x={(xStatusVal + xEnd) / 2} y={y0 + 21} textAnchor="middle" fill={palette.text} fontSize={10.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">{titleBlock.status}</text>

        <text x={xStatusLabel + 10} y={y0 + 70} fill={palette.mutedText} fontSize={9} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">TITLE</text>
        <text x={(xStatusVal + xEnd) / 2} y={y0 + 62} textAnchor="middle" fill={palette.text} fontSize={9.8} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">
          {sheetTitleLine1}
        </text>
        <text x={(xStatusVal + xEnd) / 2} y={y0 + 81} textAnchor="middle" fill={palette.text} fontSize={9.8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
          {sheetTitleLine2 || titleBlock.titleSpanSub}
        </text>

        <text x={xStatusLabel + 10} y={y0 + 121} fill={palette.mutedText} fontSize={9} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">DRG. NO.</text>
        <text x={(xStatusVal + xEnd) / 2} y={y0 + 121} textAnchor="middle" fill={palette.text} fontSize={10} fontWeight={600} fontFamily="JetBrains Mono, monospace">
          {titleBlock.drawingNo}
        </text>
      </g>
    </g>
  );
};

export interface BarLeaderTarget {
  x: number;
  y: number;
  elbowX?: number;
  elbowY?: number;
  dot?: boolean;
  arrow?: boolean;
}

interface SuiteBarCircleProps {
  mark: string;
  cx: number;
  cy: number;
  r?: number;
  palette: CadPalette;
  selectedMark: string | null;
  hoveredMark: string | null;
  onSelectMark: (mark: string) => void;
  onHoverMark: (mark: string | null) => void;
  square?: boolean;
  leaderTo?: BarLeaderTarget;
  extraTargets?: Array<{ x: number; y: number; dot?: boolean }>;
  suffixText?: string;
}

export const SuiteBarCircle: React.FC<SuiteBarCircleProps> = ({
  mark,
  cx,
  cy,
  r = 12,
  palette,
  selectedMark,
  hoveredMark,
  onSelectMark,
  onHoverMark,
  square = false,
  leaderTo,
  extraTargets,
  suffixText,
}) => {
  const isActive = selectedMark === mark || hoveredMark === mark;
  const stroke = isActive ? palette.highlight : palette.text;
  const leaderStroke = isActive ? palette.highlight : palette.dim;
  const fill = isActive ? palette.highlightFill : palette.calloutFill;
  const fs = mark.length >= 3 ? 8.5 : 10;

  let leaderNode: React.ReactNode = null;
  if (leaderTo) {
    const firstX = leaderTo.elbowX ?? leaderTo.x;
    const firstY = leaderTo.elbowY ?? leaderTo.y;
    const dx = firstX - cx;
    const dy = firstY - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const startX = cx + (dx / dist) * r;
    const startY = cy + (dy / dist) * r;
    const pts =
      leaderTo.elbowX !== undefined || leaderTo.elbowY !== undefined
        ? `${startX.toFixed(1)},${startY.toFixed(1)} ${(leaderTo.elbowX ?? startX).toFixed(1)},${(leaderTo.elbowY ?? startY).toFixed(1)} ${leaderTo.x.toFixed(1)},${leaderTo.y.toFixed(1)}`
        : `${startX.toFixed(1)},${startY.toFixed(1)} ${leaderTo.x.toFixed(1)},${leaderTo.y.toFixed(1)}`;

    const lastFromX = leaderTo.elbowX ?? startX;
    const lastFromY = leaderTo.elbowY ?? startY;
    const adx = leaderTo.x - lastFromX;
    const ady = leaderTo.y - lastFromY;
    const adist = Math.hypot(adx, ady) || 1;
    const ux = adx / adist;
    const uy = ady / adist;
    const arrLen = 5.4;
    const arrHalf = 2.0;

    leaderNode = (
      <g pointerEvents="none">
        <polyline
          points={pts}
          fill="none"
          stroke={leaderStroke}
          strokeWidth={isActive ? 1.35 : 0.85}
        />
        {leaderTo.arrow ? (
          <polygon
            points={`${leaderTo.x},${leaderTo.y} ${(leaderTo.x - ux * arrLen - uy * arrHalf).toFixed(1)},${(leaderTo.y - uy * arrLen + ux * arrHalf).toFixed(1)} ${(leaderTo.x - ux * arrLen + uy * arrHalf).toFixed(1)},${(leaderTo.y - uy * arrLen - ux * arrHalf).toFixed(1)}`}
            fill={leaderStroke}
          />
        ) : leaderTo.dot !== false ? (
          <circle cx={leaderTo.x} cy={leaderTo.y} r={2.1} fill={leaderStroke} />
        ) : null}
        {extraTargets?.map((et, i) => (
          <g key={i}>
            <line
              x1={leaderTo.x}
              y1={leaderTo.y}
              x2={et.x}
              y2={et.y}
              stroke={leaderStroke}
              strokeWidth={isActive ? 1.2 : 0.8}
            />
            {et.dot !== false && <circle cx={et.x} cy={et.y} r={2.0} fill={leaderStroke} />}
          </g>
        ))}
      </g>
    );
  }

  return (
    <g
      className="cursor-pointer select-none"
      onClick={(e) => {
        e.stopPropagation();
        onSelectMark(mark);
      }}
      onMouseEnter={() => onHoverMark(mark)}
      onMouseLeave={() => onHoverMark(null)}
      data-suite-bar-mark={mark}
    >
      {leaderNode}
      {square ? (
        <rect
          x={cx - r}
          y={cy - r}
          width={r * 2}
          height={r * 2}
          rx={1.5}
          fill={fill}
          stroke={stroke}
          strokeWidth={isActive ? 2.1 : 1.15}
        />
      ) : (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={fill}
          stroke={stroke}
          strokeWidth={isActive ? 2.1 : 1.15}
        />
      )}
      <text
        x={cx}
        y={cy + 3.4}
        textAnchor="middle"
        fill={stroke}
        fontSize={fs}
        fontWeight={isActive ? 800 : 700}
        fontFamily="JetBrains Mono, monospace"
      >
        {mark}
      </text>
      {suffixText && (
        <text
          x={cx + r + 4}
          y={cy + 3.5}
          textAnchor="start"
          fill={stroke}
          fontSize={9.2}
          fontWeight={700}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {suffixText}
        </text>
      )}
    </g>
  );
};

interface CadLeaderCalloutProps {
  targetX: number;
  targetY: number;
  elbowX: number;
  elbowY: number;
  shelfEndX?: number;
  lines: string[];
  palette: CadPalette;
  fontSize?: number;
  fontWeight?: number;
  align?: 'start' | 'end';
  marker?: 'arrow' | 'dot' | 'none';
  extraDots?: Array<{ x: number; y: number }>;
  mono?: boolean;
}

export const CadLeaderCallout: React.FC<CadLeaderCalloutProps> = ({
  targetX,
  targetY,
  elbowX,
  elbowY,
  shelfEndX,
  lines,
  palette,
  fontSize = 9.5,
  fontWeight = 700,
  align,
  marker = 'arrow',
  extraDots,
  mono = false,
}) => {
  const endX = shelfEndX ?? (elbowX >= targetX ? elbowX + 18 : elbowX - 18);
  const textAlign = align ?? (endX >= elbowX ? 'start' : 'end');
  const textX = textAlign === 'start' ? endX + 5 : endX - 5;

  const dx = targetX - elbowX;
  const dy = targetY - elbowY;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const arrLen = 6.2;
  const arrHalf = 2.2;

  return (
    <g>
      <polyline
        points={`${targetX},${targetY} ${elbowX},${elbowY} ${endX},${elbowY}`}
        fill="none"
        stroke={palette.dim}
        strokeWidth={0.9}
      />
      {marker === 'arrow' && (
        <polygon
          points={`${targetX},${targetY} ${(targetX - ux * arrLen - uy * arrHalf).toFixed(1)},${(targetY - uy * arrLen + ux * arrHalf).toFixed(1)} ${(targetX - ux * arrLen + uy * arrHalf).toFixed(1)},${(targetY - uy * arrLen - ux * arrHalf).toFixed(1)}`}
          fill={palette.dim}
        />
      )}
      {marker === 'dot' && <circle cx={targetX} cy={targetY} r={2.2} fill={palette.dim} />}
      {extraDots?.map((pt, idx) => (
        <g key={idx}>
          <line x1={targetX} y1={targetY} x2={pt.x} y2={pt.y} stroke={palette.dim} strokeWidth={0.85} />
          <circle cx={pt.x} cy={pt.y} r={2.2} fill={palette.dim} />
        </g>
      ))}
      {lines.map((ln, idx) => (
        <text
          key={idx}
          x={textX}
          y={elbowY + 3.5 + idx * (fontSize + 3.5)}
          textAnchor={textAlign}
          fill={palette.text}
          fontSize={fontSize}
          fontWeight={fontWeight}
          fontFamily={mono ? 'JetBrains Mono, monospace' : 'Plus Jakarta Sans, sans-serif'}
        >
          {ln}
        </text>
      ))}
    </g>
  );
};

interface CadBreakLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  palette: CadPalette;
  zigSize?: number;
}

export const CadBreakLine: React.FC<CadBreakLineProps> = ({
  x1,
  y1,
  x2,
  y2,
  palette,
  zigSize = 5.5,
}) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const step = Math.min(zigSize, len * 0.16);

  const p0x = x1 - ux * 5;
  const p0y = y1 - uy * 5;
  const p1x = midX - ux * step;
  const p1y = midY - uy * step;
  const p2x = midX - ux * (step * 0.35) + nx * zigSize;
  const p2y = midY - uy * (step * 0.35) + ny * zigSize;
  const p3x = midX + ux * (step * 0.35) - nx * zigSize;
  const p3y = midY + uy * (step * 0.35) - ny * zigSize;
  const p4x = midX + ux * step;
  const p4y = midY + uy * step;
  const p5x = x2 + ux * 5;
  const p5y = y2 + uy * 5;

  return (
    <polyline
      points={`${p0x.toFixed(1)},${p0y.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)} ${p3x.toFixed(1)},${p3y.toFixed(1)} ${p4x.toFixed(1)},${p4y.toFixed(1)} ${p5x.toFixed(1)},${p5y.toFixed(1)}`}
      fill="none"
      stroke={palette.concrete}
      strokeWidth={1.05}
    />
  );
};

interface CadSectionCutFlagProps {
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  label: string;
  palette: CadPalette;
}

export const CadSectionCutFlag: React.FC<CadSectionCutFlagProps> = ({
  x,
  y,
  dir,
  label,
  palette,
}) => {
  if (dir === 'up') {
    return (
      <g>
        <line x1={x - 14} y1={y} x2={x + 14} y2={y} stroke={palette.concrete} strokeWidth={1.6} />
        <polygon points={`${x},${y - 13} ${x - 6},${y} ${x + 6},${y}`} fill={palette.concrete} />
        <text x={x + 16} y={y - 1} fill={palette.text} fontSize={12} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">{label}</text>
      </g>
    );
  }
  if (dir === 'down') {
    return (
      <g>
        <line x1={x - 14} y1={y} x2={x + 14} y2={y} stroke={palette.concrete} strokeWidth={1.6} />
        <polygon points={`${x},${y + 13} ${x - 6},${y} ${x + 6},${y}`} fill={palette.concrete} />
        <text x={x + 16} y={y + 11} fill={palette.text} fontSize={12} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">{label}</text>
      </g>
    );
  }
  if (dir === 'left') {
    return (
      <g>
        <line x1={x} y1={y - 14} x2={x} y2={y + 14} stroke={palette.concrete} strokeWidth={1.6} />
        <polygon points={`${x - 13},${y} ${x},${y - 6} ${x},${y + 6}`} fill={palette.concrete} />
        <text x={x - 17} y={y + 4} textAnchor="end" fill={palette.text} fontSize={12} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">{label}</text>
      </g>
    );
  }
  return (
    <g>
      <line x1={x} y1={y - 14} x2={x} y2={y + 14} stroke={palette.concrete} strokeWidth={1.6} />
      <polygon points={`${x + 13},${y} ${x},${y - 6} ${x},${y + 6}`} fill={palette.concrete} />
      <text x={x + 17} y={y + 4} fill={palette.text} fontSize={12} fontWeight={800} fontFamily="Plus Jakarta Sans, sans-serif">{label}</text>
    </g>
  );
};

interface SheetReinfScheduleTableProps {
  x: number;
  y: number;
  width?: number;
  title?: string;
  bars: SheetBarRow[];
  palette: CadPalette;
  selectedMark: string | null;
  hoveredMark: string | null;
  onSelectMark: (mark: string) => void;
  onHoverMark: (mark: string | null) => void;
}

export const SheetReinfScheduleTable: React.FC<SheetReinfScheduleTableProps> = ({
  x,
  y,
  width = 580,
  title = 'SCHEDULE OF BEAM REINFORCEMENT',
  bars,
  palette,
  selectedMark,
  hoveredMark,
  onSelectMark,
  onHoverMark,
}) => {
  const col1 = 56;
  const col2 = 80;
  const col3 = 212;
  const col4 = width - col1 - col2 - col3;
  const headerH = 38;
  const rowH = Math.min(46, Math.max(34, Math.floor(580 / Math.max(bars.length, 1))));
  const totalH = headerH + bars.length * rowH;

  const renderShape = (bar: SheetBarRow, sx: number, sy: number, sw: number, sh: number, stroke: string) => {
    const padX = 36;
    const midY = sy + sh / 2;
    const xL = sx + padX;
    const xR = sx + sw - padX;
    const hA = bar.hookA ? `${bar.hookA}` : '';
    const hB = bar.hookB ? `${bar.hookB}` : '';

    switch (bar.shapeType) {
      case 'u-down':
        return (
          <g>
            <polyline
              points={`${xL},${midY + 9} ${xL},${midY - 7} ${xR},${midY - 7} ${xR},${midY + 9}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.6}
            />
            {hA && <text x={xL - 4} y={midY + 4} textAnchor="end" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hA}</text>}
            {hB && <text x={xR + 4} y={midY + 4} textAnchor="start" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hB}</text>}
          </g>
        );
      case 'u-up':
        return (
          <g>
            <polyline
              points={`${xL},${midY - 9} ${xL},${midY + 7} ${xR},${midY + 7} ${xR},${midY - 9}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.6}
            />
            {hA && <text x={xL - 4} y={midY + 2} textAnchor="end" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hA}</text>}
            {hB && <text x={xR + 4} y={midY + 2} textAnchor="start" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hB}</text>}
          </g>
        );
      case 'l-down':
        return (
          <g>
            <polyline
              points={`${xL},${midY + 10} ${xL},${midY - 6} ${xR},${midY - 6}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.6}
            />
            {hA && <text x={xL - 4} y={midY + 4} textAnchor="end" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hA}</text>}
          </g>
        );
      case 'l-up':
        return (
          <g>
            <polyline
              points={`${xL},${midY - 10} ${xL},${midY + 6} ${xR},${midY + 6}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.6}
            />
            {hA && <text x={xL - 4} y={midY + 2} textAnchor="end" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hA}</text>}
          </g>
        );
      case 'stirrup':
        return (
          <rect
            x={sx + sw / 2 - 12}
            y={sy + 7}
            width={24}
            height={sh - 14}
            fill="none"
            stroke={stroke}
            strokeWidth={1.6}
          />
        );
      case 'link':
        return (
          <path
            d={`M${xL + 8},${midY - 4} C${xL},${midY - 4} ${xL},${midY + 4} ${xL + 8},${midY + 4} L${xR - 8},${midY + 4} C${xR},${midY + 4} ${xR},${midY - 4} ${xR - 8},${midY - 4}`}
            fill="none"
            stroke={stroke}
            strokeWidth={1.5}
          />
        );
      case 'c-bar':
        return (
          <g>
            <polyline
              points={`${sx + sw / 2 + 20},${sy + 8} ${sx + sw / 2 - 14},${sy + 8} ${sx + sw / 2 - 14},${sy + sh - 8} ${sx + sw / 2 + 20},${sy + sh - 8}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.6}
            />
            {hA && <text x={sx + sw / 2 + 24} y={sy + 12} fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hA}</text>}
            {hB && <text x={sx + sw / 2 + 24} y={sy + sh - 5} fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hB}</text>}
          </g>
        );
      case 'u-loop':
        return (
          <g>
            <polyline
              points={`${xL + 12},${midY - 7} ${xR - 12},${midY - 7} ${xR - 12},${midY + 7} ${xL + 22},${midY + 7}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.6}
            />
            {hA && <text x={sx + sw / 2} y={sy + sh - 3} textAnchor="middle" fill={palette.text} fontSize={8} fontFamily="JetBrains Mono, monospace">{hA}</text>}
          </g>
        );
      case 'crank':
        return (
          <g>
            <polyline
              points={`${xL},${midY + 6} ${xL + 28},${midY + 6} ${xL + 46},${midY - 6} ${xR},${midY - 6}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.6}
            />
            {hA && <text x={xL - 4} y={midY + 6} textAnchor="end" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">{hA}</text>}
          </g>
        );
      case 'wave':
        return (
          <path
            d={`M${sx + sw / 2},${sy + 6} Q${sx + sw / 2 - 5},${midY - 4} ${sx + sw / 2},${midY} T${sx + sw / 2},${sy + sh - 6}`}
            fill="none"
            stroke={stroke}
            strokeWidth={1.6}
          />
        );
      default:
        return <line x1={xL} y1={midY} x2={xR} y2={midY} stroke={stroke} strokeWidth={1.6} />;
    }
  };

  return (
    <g>
      <text
        x={x + width / 2}
        y={y - 10}
        textAnchor="middle"
        fill={palette.text}
        fontSize={12.5}
        fontWeight={800}
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {title}
      </text>
      <line x1={x + 40} y1={y - 6} x2={x + width - 40} y2={y - 6} stroke={palette.text} strokeWidth={1.1} />

      <rect x={x} y={y} width={width} height={totalH} fill={palette.bg} stroke={palette.border} strokeWidth={1.4} />
      <rect x={x} y={y} width={width} height={headerH} fill={palette.concreteFill} stroke={palette.border} strokeWidth={1.2} />

      {[col1, col1 + col2, col1 + col2 + col3].map((dx, i) => (
        <line key={i} x1={x + dx} y1={y} x2={x + dx} y2={y + totalH} stroke={palette.border} strokeWidth={1.0} />
      ))}

      <text x={x + col1 / 2} y={y + 16} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">BAR</text>
      <text x={x + col1 / 2} y={y + 29} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">MKD.</text>

      <text x={x + col1 + col2 / 2} y={y + 16} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">DIA OF BAR</text>
      <text x={x + col1 + col2 / 2} y={y + 29} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">(mm)</text>

      <text x={x + col1 + col2 + col3 / 2} y={y + 16} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">SPACINGS / NOS.</text>
      <text x={x + col1 + col2 + col3 / 2} y={y + 29} textAnchor="middle" fill={palette.text} fontSize={9.2} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">(mm)</text>

      <text x={x + col1 + col2 + col3 + col4 / 2} y={y + 23} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">SHAPE</text>

      {bars.map((bar, idx) => {
        const ry = y + headerH + idx * rowH;
        const isActive = selectedMark === bar.mark || hoveredMark === bar.mark;
        const stroke = isActive ? palette.highlight : palette.rebar;
        return (
          <g
            key={bar.mark}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onSelectMark(bar.mark);
            }}
            onMouseEnter={() => onHoverMark(bar.mark)}
            onMouseLeave={() => onHoverMark(null)}
          >
            <rect
              x={x + 1}
              y={ry}
              width={width - 2}
              height={rowH}
              fill={isActive ? palette.highlightFill : 'transparent'}
            />
            <line x1={x} y1={ry} x2={x + width} y2={ry} stroke={palette.border} strokeWidth={0.8} />

            <SuiteBarCircle
              mark={bar.mark}
              cx={x + col1 / 2}
              cy={ry + rowH / 2}
              r={11.5}
              palette={palette}
              selectedMark={selectedMark}
              hoveredMark={hoveredMark}
              onSelectMark={onSelectMark}
              onHoverMark={onHoverMark}
            />

            <text
              x={x + col1 + col2 / 2}
              y={ry + rowH / 2 + 4}
              textAnchor="middle"
              fill={isActive ? palette.highlight : palette.text}
              fontSize={11}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {bar.dia}
            </text>

            <text
              x={x + col1 + col2 + col3 / 2}
              y={ry + rowH / 2 + 3.5}
              textAnchor="middle"
              fill={isActive ? palette.highlight : palette.text}
              fontSize={bar.specLabel.length > 22 ? 8.3 : 9.4}
              fontWeight={600}
              fontFamily="JetBrains Mono, monospace"
            >
              {bar.specLabel}
            </text>

            {renderShape(bar, x + col1 + col2 + col3, ry, col4, rowH, stroke)}
          </g>
        );
      })}
    </g>
  );
};

interface LapZoneSchematicProps {
  x: number;
  y: number;
  palette: CadPalette;
}

export const LapZoneSchematic: React.FC<LapZoneSchematicProps> = ({ x, y, palette }) => {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Top: As per drawing */}
      <line x1={10} y1={22} x2={265} y2={22} stroke={palette.rebar} strokeWidth={1.3} />
      <line x1={10} y1={34} x2={265} y2={34} stroke={palette.rebar} strokeWidth={1.3} />
      <line x1={55} y1={28} x2={215} y2={28} stroke={palette.rebar} strokeWidth={1.5} />
      <line x1={55} y1={34} x2={55} y2={58} stroke={palette.dim} strokeWidth={0.8} />
      <line x1={215} y1={34} x2={215} y2={58} stroke={palette.dim} strokeWidth={0.8} />
      <line x1={55} y1={52} x2={215} y2={52} stroke={palette.dim} strokeWidth={0.9} />
      <text x={135} y={48} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">LAP LENGTH = Lp</text>
      <text x={155} y={13} textAnchor="middle" fill={palette.text} fontSize={9} fontWeight={600} fontFamily="JetBrains Mono, monospace">d1 @ SPACING St</text>
      <text x={288} y={32} fill={palette.mutedText} fontSize={8.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">(AS PER DRAWING)</text>

      {/* Middle: Tension Zone */}
      <g transform="translate(0, 82)">
        <line x1={10} y1={24} x2={265} y2={24} stroke={palette.rebar} strokeWidth={1.3} />
        <line x1={10} y1={36} x2={265} y2={36} stroke={palette.rebar} strokeWidth={1.3} />
        <line x1={55} y1={30} x2={215} y2={30} stroke={palette.rebar} strokeWidth={1.5} />
        {[55, 108, 162, 215].map((xv, i) => (
          <line key={i} x1={xv} y1={16} x2={xv} y2={56} stroke={palette.dim} strokeWidth={0.8} />
        ))}
        <line x1={55} y1={52} x2={215} y2={52} stroke={palette.dim} strokeWidth={0.9} />
        <text x={81} y={48} textAnchor="middle" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">Lp/3</text>
        <text x={135} y={48} textAnchor="middle" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">Lp/3</text>
        <text x={188} y={48} textAnchor="middle" fill={palette.text} fontSize={8.5} fontFamily="JetBrains Mono, monospace">Lp/3</text>
        <text x={81} y={11} textAnchor="middle" fill={palette.text} fontSize={8.2} fontFamily="JetBrains Mono, monospace">d1@2St/3</text>
        <text x={135} y={11} textAnchor="middle" fill={palette.text} fontSize={8.2} fontFamily="JetBrains Mono, monospace">d1@St</text>
        <text x={188} y={11} textAnchor="middle" fill={palette.text} fontSize={8.2} fontFamily="JetBrains Mono, monospace">d1@2St/3</text>
        <text x={135} y={70} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">(TENSION ZONE)</text>
        <text x={288} y={34} fill={palette.mutedText} fontSize={8.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">(TO BE DONE AT SITE)</text>
      </g>

      {/* Bottom: Compression Zone */}
      <g transform="translate(0, 174)">
        <line x1={10} y1={22} x2={265} y2={22} stroke={palette.rebar} strokeWidth={1.3} />
        <line x1={10} y1={34} x2={265} y2={34} stroke={palette.rebar} strokeWidth={1.3} />
        <line x1={55} y1={28} x2={215} y2={28} stroke={palette.rebar} strokeWidth={1.5} />
        {[40, 108, 162, 230].map((xv, i) => (
          <line key={i} x1={xv} y1={14} x2={xv} y2={56} stroke={palette.dim} strokeWidth={0.8} />
        ))}
        <line x1={40} y1={52} x2={230} y2={52} stroke={palette.dim} strokeWidth={0.9} />
        <text x={74} y={48} textAnchor="middle" fill={palette.text} fontSize={8} fontFamily="JetBrains Mono, monospace">Lp/3+4Φ</text>
        <text x={135} y={48} textAnchor="middle" fill={palette.text} fontSize={8} fontFamily="JetBrains Mono, monospace">Lp/3</text>
        <text x={196} y={48} textAnchor="middle" fill={palette.text} fontSize={8} fontFamily="JetBrains Mono, monospace">Lp/3+4Φ</text>
        <text x={135} y={10} textAnchor="middle" fill={palette.text} fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">(COMPRESSION ZONE · ≤150mm)</text>
        <text x={10} y={72} fill={palette.mutedText} fontSize={8.5} fontFamily="Plus Jakarta Sans, sans-serif">
          WHERE, d1 = DIA OF TRANSVERSE REINF., St = SPACING OF TRANSVERSE REINF.
        </text>
      </g>
    </g>
  );
};

/**
 * Draws a true-proportion PSC I-Girder cross section centered at cx with top at yTop.
 */
export function buildIGirderPolygon(
  cx: number,
  yTop: number,
  c: CommonBridgeVariables,
  scale: number
): string {
  const halfTop = (c.topFlangeWidth * scale) / 2;
  const halfWeb = (c.webThickness * scale) / 2;
  const halfBot = (c.bottomFlangeWidth * scale) / 2;
  const yTopEdge = yTop + c.topFlangeEdgeDepth * scale;
  const yTopHaunch = yTopEdge + c.topFlangeHaunchDepth * scale;
  const yBot = yTop + c.girderDepth * scale;
  const yBotEdge = yBot - c.bottomFlangeEdgeDepth * scale;
  const yBotHaunch = yBotEdge - c.bottomFlangeHaunchDepth * scale;

  return [
    `${cx - halfTop},${yTop}`,
    `${cx + halfTop},${yTop}`,
    `${cx + halfTop},${yTopEdge}`,
    `${cx + halfWeb},${yTopHaunch}`,
    `${cx + halfWeb},${yBotHaunch}`,
    `${cx + halfBot},${yBotEdge}`,
    `${cx + halfBot},${yBot}`,
    `${cx - halfBot},${yBot}`,
    `${cx - halfBot},${yBotEdge}`,
    `${cx - halfWeb},${yBotHaunch}`,
    `${cx - halfWeb},${yTopHaunch}`,
    `${cx - halfTop},${yTopEdge}`,
  ].join(' ');
}

export function buildEndBlockPolygon(
  cx: number,
  yTop: number,
  c: CommonBridgeVariables,
  scale: number
): string {
  const halfTop = (c.topFlangeWidth * scale) / 2;
  const halfEnd = (c.endBlockWidth * scale) / 2;
  const yTopEdge = yTop + c.topFlangeEdgeDepth * scale;
  const yBot = yTop + c.girderDepth * scale;

  return [
    `${cx - halfTop},${yTop}`,
    `${cx + halfTop},${yTop}`,
    `${cx + halfTop},${yTopEdge}`,
    `${cx + halfEnd},${yTopEdge}`,
    `${cx + halfEnd},${yBot}`,
    `${cx - halfEnd},${yBot}`,
    `${cx - halfEnd},${yTopEdge}`,
    `${cx - halfTop},${yTopEdge}`,
  ].join(' ');
}
