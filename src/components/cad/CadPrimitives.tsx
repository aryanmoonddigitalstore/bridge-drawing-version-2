import React from 'react';
import { BarMarkId } from '../../model/girderParams';

export interface CadPalette {
  bg: string;
  concrete: string;
  concreteFill: string;
  rebar: string;
  dim: string;
  text: string;
  mutedText: string;
  border: string;
  highlight: string;
  highlightFill: string;
  calloutFill: string;
}

export const PAPER_CAD_PALETTE: CadPalette = {
  bg: '#FFFFFF',
  concrete: '#0F172A',
  concreteFill: '#F8FAFC',
  rebar: '#1E293B',
  dim: '#334155',
  text: '#0F172A',
  mutedText: '#475569',
  border: '#0F172A',
  highlight: '#DC2626',
  highlightFill: '#FEE2E2',
  calloutFill: '#FFFFFF',
};

export const BLUEPRINT_CAD_PALETTE: CadPalette = {
  bg: '#0B192C',
  concrete: '#E2E8F0',
  concreteFill: '#10243E',
  rebar: '#38BDF8',
  dim: '#94A3B8',
  text: '#F8FAFC',
  mutedText: '#CBD5E1',
  border: '#CBD5E1',
  highlight: '#F59E0B',
  highlightFill: '#451A03',
  calloutFill: '#0F2540',
};

interface BarMarkCircleProps {
  mark: BarMarkId;
  cx: number;
  cy: number;
  r?: number;
  palette: CadPalette;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  suffixText?: string;
}

export const BarMarkCircle: React.FC<BarMarkCircleProps> = ({
  mark,
  cx,
  cy,
  r = 12.5,
  palette,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
  suffixText,
}) => {
  const isActive = selectedBar === mark || hoveredBar === mark;
  const stroke = isActive ? palette.highlight : palette.text;
  const fill = isActive ? palette.highlightFill : palette.calloutFill;
  const fontSize = mark.length >= 3 ? 9 : 10.5;

  return (
    <g
      className="cursor-pointer select-none"
      onClick={(e) => {
        e.stopPropagation();
        onSelectBar(mark);
      }}
      onMouseEnter={() => onHoverBar(mark)}
      onMouseLeave={() => onHoverBar(null)}
      data-bar-mark={mark}
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={fill}
        stroke={stroke}
        strokeWidth={isActive ? 2.1 : 1.2}
      />
      <text
        x={cx}
        y={cy + 3.6}
        textAnchor="middle"
        fill={stroke}
        fontSize={fontSize}
        fontWeight={isActive ? 700 : 600}
        fontFamily="JetBrains Mono, monospace"
      >
        {mark}
      </text>
      {suffixText && (
        <text
          x={cx + r + 4}
          y={cy + 3.8}
          textAnchor="start"
          fill={stroke}
          fontSize={10}
          fontWeight={600}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {suffixText}
        </text>
      )}
    </g>
  );
};

interface DimHorizontalProps {
  x1: number;
  x2: number;
  y: number;
  extFromY1?: number;
  extFromY2?: number;
  label: string;
  palette: CadPalette;
  fontSize?: number;
  labelOffsetX?: number;
  maskBackground?: boolean;
}

export const DimHorizontal: React.FC<DimHorizontalProps> = ({
  x1,
  x2,
  y,
  extFromY1,
  extFromY2,
  label,
  palette,
  fontSize = 10.5,
  labelOffsetX = 0,
  maskBackground = true,
}) => {
  const left = Math.min(x1, x2);
  const right = Math.max(x1, x2);
  const span = right - left;
  const isNarrow = span < 30;
  const arrow = isNarrow ? 4.8 : Math.min(6, Math.max(3.6, span * 0.22));
  const textX = (left + right) / 2 + labelOffsetX;
  const textW = Math.max(14, label.length * fontSize * 0.62 + 4);
  const lineRight = labelOffsetX > 0 ? Math.max(right + (isNarrow ? 9 : 0), textX + textW / 2 + 2) : right + (isNarrow ? 9 : 0);
  const lineLeft = labelOffsetX < 0 ? Math.min(left - (isNarrow ? 9 : 0), textX - textW / 2 - 2) : left - (isNarrow ? 9 : 0);

  return (
    <g stroke={palette.dim} fill="none">
      {extFromY1 !== undefined && (
        <line
          x1={x1}
          y1={extFromY1}
          x2={x1}
          y2={y + (y > extFromY1 ? 5 : -5)}
          strokeWidth={0.75}
        />
      )}
      {extFromY2 !== undefined && (
        <line
          x1={x2}
          y1={extFromY2}
          x2={x2}
          y2={y + (y > extFromY2 ? 5 : -5)}
          strokeWidth={0.75}
        />
      )}
      <line x1={lineLeft} y1={y} x2={lineRight} y2={y} strokeWidth={0.95} />
      {isNarrow ? (
        <>
          {/* Outward arrowheads so narrow bays never collide inside */}
          <polygon
            points={`${left},${y} ${left - arrow},${y - 1.9} ${left - arrow},${y + 1.9}`}
            fill={palette.dim}
            stroke="none"
          />
          <polygon
            points={`${right},${y} ${right + arrow},${y - 1.9} ${right + arrow},${y + 1.9}`}
            fill={palette.dim}
            stroke="none"
          />
        </>
      ) : (
        <>
          <polygon
            points={`${left},${y} ${left + arrow},${y - 2.1} ${left + arrow},${y + 2.1}`}
            fill={palette.dim}
            stroke="none"
          />
          <polygon
            points={`${right},${y} ${right - arrow},${y - 2.1} ${right - arrow},${y + 2.1}`}
            fill={palette.dim}
            stroke="none"
          />
        </>
      )}
      {maskBackground && (
        <rect
          x={textX - textW / 2}
          y={y - fontSize - 3.5}
          width={textW}
          height={fontSize + 1.5}
          fill={palette.bg}
          stroke="none"
        />
      )}
      <text
        x={textX}
        y={y - 3.5}
        textAnchor="middle"
        fill={palette.text}
        stroke="none"
        fontSize={fontSize}
        fontWeight={600}
        fontFamily="JetBrains Mono, monospace"
      >
        {label}
      </text>
    </g>
  );
};

interface DimVerticalProps {
  x: number;
  y1: number;
  y2: number;
  extFromX1?: number;
  extFromX2?: number;
  label: string;
  palette: CadPalette;
  fontSize?: number;
  labelOffsetY?: number;
  maskBackground?: boolean;
}

export const DimVertical: React.FC<DimVerticalProps> = ({
  x,
  y1,
  y2,
  extFromX1,
  extFromX2,
  label,
  palette,
  fontSize = 10.5,
  labelOffsetY = 0,
  maskBackground = true,
}) => {
  const top = Math.min(y1, y2);
  const bot = Math.max(y1, y2);
  const span = bot - top;
  const isNarrow = span < 30;
  const arrow = isNarrow ? 4.8 : Math.min(6, Math.max(3.6, span * 0.22));
  const midY = (top + bot) / 2 + labelOffsetY;
  const textLen = Math.max(14, label.length * fontSize * 0.62 + 4);
  const lineTop = labelOffsetY < 0 ? Math.min(top - (isNarrow ? 9 : 0), midY - textLen / 2 - 2) : top - (isNarrow ? 9 : 0);
  const lineBot = labelOffsetY > 0 ? Math.max(bot + (isNarrow ? 9 : 0), midY + textLen / 2 + 2) : bot + (isNarrow ? 9 : 0);

  return (
    <g stroke={palette.dim} fill="none">
      {extFromX1 !== undefined && (
        <line
          x1={extFromX1}
          y1={y1}
          x2={x + (x < extFromX1 ? -5 : 5)}
          y2={y1}
          strokeWidth={0.75}
        />
      )}
      {extFromX2 !== undefined && (
        <line
          x1={extFromX2}
          y1={y2}
          x2={x + (x < extFromX2 ? -5 : 5)}
          y2={y2}
          strokeWidth={0.75}
        />
      )}
      <line x1={x} y1={lineTop} x2={x} y2={lineBot} strokeWidth={0.95} />
      {isNarrow ? (
        <>
          <polygon
            points={`${x},${top} ${x - 1.9},${top - arrow} ${x + 1.9},${top - arrow}`}
            fill={palette.dim}
            stroke="none"
          />
          <polygon
            points={`${x},${bot} ${x - 1.9},${bot + arrow} ${x + 1.9},${bot + arrow}`}
            fill={palette.dim}
            stroke="none"
          />
        </>
      ) : (
        <>
          <polygon
            points={`${x},${top} ${x - 2.1},${top + arrow} ${x + 2.1},${top + arrow}`}
            fill={palette.dim}
            stroke="none"
          />
          <polygon
            points={`${x},${bot} ${x - 2.1},${bot - arrow} ${x + 2.1},${bot - arrow}`}
            fill={palette.dim}
            stroke="none"
          />
        </>
      )}
      {maskBackground && (
        <rect
          x={x - fontSize - 5.5}
          y={midY - textLen / 2}
          width={fontSize + 2}
          height={textLen}
          fill={palette.bg}
          stroke="none"
        />
      )}
      <text
        x={x - 5}
        y={midY}
        textAnchor="middle"
        fill={palette.text}
        stroke="none"
        fontSize={fontSize}
        fontWeight={600}
        fontFamily="JetBrains Mono, monospace"
        transform={`rotate(-90 ${x - 5} ${midY})`}
      >
        {label}
      </text>
    </g>
  );
};

interface ZoneExtentArrowHProps {
  x1: number;
  x2: number;
  y: number;
  stroke: string;
  strokeWidth?: number;
}

export const ZoneExtentArrowH: React.FC<ZoneExtentArrowHProps> = ({
  x1,
  x2,
  y,
  stroke,
  strokeWidth = 0.85,
}) => {
  const left = Math.min(x1, x2);
  const right = Math.max(x1, x2);
  if (right - left < 6) return null;
  const arr = Math.min(4.8, (right - left) * 0.25);
  return (
    <g>
      <line x1={left} y1={y} x2={right} y2={y} stroke={stroke} strokeWidth={strokeWidth} />
      <polygon
        points={`${left},${y} ${left + arr},${y - 1.6} ${left + arr},${y + 1.6}`}
        fill={stroke}
      />
      <polygon
        points={`${right},${y} ${right - arr},${y - 1.6} ${right - arr},${y + 1.6}`}
        fill={stroke}
      />
    </g>
  );
};

interface ZoneExtentArrowVProps {
  x: number;
  y1: number;
  y2: number;
  stroke: string;
  strokeWidth?: number;
}

export const ZoneExtentArrowV: React.FC<ZoneExtentArrowVProps> = ({
  x,
  y1,
  y2,
  stroke,
  strokeWidth = 0.85,
}) => {
  const top = Math.min(y1, y2);
  const bot = Math.max(y1, y2);
  if (bot - top < 6) return null;
  const arr = Math.min(4.5, (bot - top) * 0.25);
  return (
    <g>
      <line x1={x} y1={top} x2={x} y2={bot} stroke={stroke} strokeWidth={strokeWidth} />
      <polygon
        points={`${x},${top} ${x - 1.5},${top + arr} ${x + 1.5},${top + arr}`}
        fill={stroke}
      />
      <polygon
        points={`${x},${bot} ${x - 1.5},${bot - arr} ${x + 1.5},${bot - arrowSize(arr)}`}
        fill={stroke}
      />
    </g>
  );
};

function arrowSize(a: number): number {
  return a;
}

interface SymmetryLineProps {
  x: number;
  yTop: number;
  yBottom: number;
  palette: CadPalette;
}

export const SymmetryLine: React.FC<SymmetryLineProps> = ({
  x,
  yTop,
  yBottom,
  palette,
}) => {
  return (
    <g>
      {/* Centerline dash-dot */}
      <line
        x1={x}
        y1={yTop - 16}
        x2={x}
        y2={yBottom + 18}
        stroke={palette.concrete}
        strokeWidth={1.1}
        strokeDasharray="16 4 3 4"
      />
      {/* Symmetry double flag / butterfly triangle at top */}
      <polygon
        points={`${x - 16},${yTop - 16} ${x + 16},${yTop - 16} ${x},${yTop - 11}`}
        fill={palette.concrete}
      />
      <polyline
        points={`${x - 3},${yTop - 2} ${x},${yTop - 14} ${x + 3},${yTop - 2}`}
        fill="none"
        stroke={palette.concrete}
        strokeWidth={1}
      />
      <text
        x={x}
        y={yTop - 21}
        textAnchor="middle"
        fill={palette.text}
        fontSize={10}
        fontWeight={600}
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        ℄ OF SYMMETRY
      </text>
    </g>
  );
};

interface UnderlinedViewTitleProps {
  cx: number;
  y: number;
  lines: string[];
  subNote?: string;
  scaleText: string;
  palette: CadPalette;
}

export const UnderlinedViewTitle: React.FC<UnderlinedViewTitleProps> = ({
  cx,
  y,
  lines,
  subNote,
  scaleText,
  palette,
}) => {
  return (
    <g>
      {lines.map((line, idx) => {
        const lineY = y + idx * 18;
        const approxHalfW = line.length * 4.35;
        return (
          <g key={idx}>
            <text
              x={cx}
              y={lineY}
              textAnchor="middle"
              fill={palette.text}
              fontSize={14}
              fontWeight={700}
              letterSpacing="0.03em"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {line}
            </text>
            <line
              x1={cx - approxHalfW}
              y1={lineY + 3}
              x2={cx + approxHalfW}
              y2={lineY + 3}
              stroke={palette.text}
              strokeWidth={1.1}
            />
          </g>
        );
      })}
      {subNote && (
        <text
          x={cx}
          y={y + lines.length * 18 + 2}
          textAnchor="middle"
          fill={palette.mutedText}
          fontSize={10}
          fontWeight={600}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {subNote}
        </text>
      )}
      <text
        x={cx}
        y={y + lines.length * 18 + (subNote ? 16 : 2)}
        textAnchor="middle"
        fill={palette.mutedText}
        fontSize={10.5}
        fontWeight={600}
        fontFamily="JetBrains Mono, monospace"
      >
        {scaleText}
      </text>
    </g>
  );
};
