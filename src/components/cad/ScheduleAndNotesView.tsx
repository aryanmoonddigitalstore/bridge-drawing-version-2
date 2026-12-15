import React from 'react';
import { computeDynamicSheetLayout } from '../../model/girderGeometry';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import { BarMarkCircle, CadPalette } from './CadPrimitives';

interface ScheduleAndNotesViewProps {
  params: GirderDrawingParams;
  palette: CadPalette;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
}

export const ScheduleAndNotesView: React.FC<ScheduleAndNotesViewProps> = ({
  params,
  palette,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
}) => {
  const b = params.bars;
  const n = params.notes;
  const g = params.geometry;
  const layout = computeDynamicSheetLayout(params);

  const tx = layout.xScheduleOrigin;
  const ty = 64;
  const colW = [58, 92, 146, 234]; // Total width = 530 (1790 -> 2320)
  const totalW = colW.reduce((a, c) => a + c, 0);
  const c0 = tx;
  const c1 = c0 + colW[0];
  const c2 = c1 + colW[1];
  const c3 = c2 + colW[2];
  const c4 = c3 + colW[3];

  const headerH = 36;
  const baseRowH = 44.5;
  const tallRowH = 57; // Extra vertical breathing room for j1..j3 rows containing circled altRefMark

  const shapeCenter = (c3 + c4) / 2;

  interface RowSpec {
    mark: BarMarkId;
    spanCols23Text?: [string, string];
    diaText?: string;
    spacingLines?: string[];
    altRefMark?: 'a1' | 'a2' | 'a3';
    renderShape: (cy: number, stroke: string) => React.ReactNode;
  }

  const rows: RowSpec[] = [
    {
      mark: 'a1',
      spanCols23Text: [`${b.a1.legs}L ${b.a1.dia}Φ STIRRUP`, `@ ${b.a1.spacing} C/C`],
      renderShape: (cy, stroke) => (
        <g stroke={stroke} fill="none" strokeWidth={1.2}>
          <rect x={shapeCenter - 12} y={cy - 14} width={24} height={28} rx={1.5} />
          <line x1={shapeCenter + 7} y1={cy - 14} x2={shapeCenter + 10} y2={cy - 10} />
          <line x1={shapeCenter + 12} y1={cy - 10} x2={shapeCenter + 8} y2={cy - 12} />
        </g>
      ),
    },
    {
      mark: 'a2',
      spanCols23Text: [`${b.a2.legs}L ${b.a2.dia}Φ STIRRUP`, `@ ${b.a2.spacing} C/C`],
      renderShape: (cy, stroke) => (
        <g stroke={stroke} fill="none" strokeWidth={1.2}>
          <rect x={shapeCenter - 26} y={cy - 14} width={24} height={28} rx={1.5} />
          <line x1={shapeCenter - 26} y1={cy} x2={shapeCenter - 2} y2={cy} />
          <text
            x={shapeCenter + 12}
            y={cy + 3}
            fill={stroke}
            stroke="none"
            fontSize={9.5}
            fontWeight={700}
            textDecoration="underline"
          >
            {b.a2.shapeNote || 'VARYING'}
          </text>
        </g>
      ),
    },
    {
      mark: 'a3',
      spanCols23Text: [`${b.a3.legs}L ${b.a3.dia}Φ STIRRUP`, `@ ${b.a3.spacing} C/C`],
      renderShape: (cy, stroke) => (
        <g stroke={stroke} fill="none" strokeWidth={1.2}>
          <rect x={shapeCenter - 40} y={cy - 14} width={34} height={28} rx={1.5} />
          {b.a3.legs >= 4 && (
            <>
              <line x1={shapeCenter - 30} y1={cy - 14} x2={shapeCenter - 30} y2={cy + 14} />
              <line x1={shapeCenter - 16} y1={cy - 14} x2={shapeCenter - 16} y2={cy + 14} />
            </>
          )}
          {b.a3.legs >= 6 && (
            <>
              <line x1={shapeCenter - 35} y1={cy - 14} x2={shapeCenter - 35} y2={cy + 14} />
              <line x1={shapeCenter - 11} y1={cy - 14} x2={shapeCenter - 11} y2={cy + 14} />
            </>
          )}
          <text
            x={shapeCenter - 1}
            y={cy + 3}
            fill={stroke}
            stroke="none"
            fontSize={9.2}
            fontWeight={700}
          >
            {b.a3.shapeNote || 'SIZE VARYING'}
          </text>
        </g>
      ),
    },
    {
      mark: 'b1',
      diaText: `${b.b1.dia}`,
      spacingLines: [`${b.b1.nos} NOS`],
      renderShape: (cy, stroke) => (
        <line x1={shapeCenter - 52} y1={cy} x2={shapeCenter + 52} y2={cy} stroke={stroke} strokeWidth={1.3} />
      ),
    },
    {
      mark: 'c1',
      diaText: `${b.c1.dia}`,
      spacingLines: [`${b.c1.groups}X${b.c1.nosPerGroup} NOS`],
      renderShape: (cy, stroke) => (
        <line x1={shapeCenter - 52} y1={cy} x2={shapeCenter + 52} y2={cy} stroke={stroke} strokeWidth={1.3} />
      ),
    },
    ...(['d1', 'd2', 'd3'] as const).map((dm): RowSpec => ({
      mark: dm,
      diaText: `${b[dm].dia}`,
      spacingLines: [`${b[dm].spacing} C/C`],
      renderShape: (cy, stroke) => (
        <g>
          {/* PDF-authentic top flange transverse stirrup: flat top + short vertical edge + inward sloped soffit hooks */}
          <polyline
            points={`
              ${shapeCenter - 19},${cy + 6}
              ${shapeCenter - 38},${cy + 0.5}
              ${shapeCenter - 38},${cy - 6}
              ${shapeCenter + 38},${cy - 6}
              ${shapeCenter + 38},${cy + 0.5}
              ${shapeCenter + 19},${cy + 6}
            `}
            fill="none"
            stroke={stroke}
            strokeWidth={1.25}
          />
          <text
            x={shapeCenter + 43}
            y={cy + 4}
            fill={stroke}
            fontSize={8.8}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {b[dm].hookLength}
          </text>
        </g>
      ),
    })),
    ...(['e1', 'e2', 'e3'] as const).map((em): RowSpec => ({
      mark: em,
      diaText: `${b[em].dia}`,
      spacingLines: [`${b[em].spacing} C/C`],
      renderShape: (cy, stroke) => (
        <g>
          <polyline
            points={`
              ${shapeCenter + 7},${cy + 17}
              ${shapeCenter + 7},${cy + 10}
              ${shapeCenter - 19},${cy - 1}
              ${shapeCenter - 19},${cy - 15}
              ${shapeCenter + 19},${cy - 15}
              ${shapeCenter + 19},${cy - 1}
              ${shapeCenter - 7},${cy + 10}
              ${shapeCenter - 7},${cy + 17}
            `}
            fill="none"
            stroke={stroke}
            strokeWidth={1.2}
          />
          <text
            x={shapeCenter + 13}
            y={cy + 17}
            fill={stroke}
            fontSize={9.2}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {b[em].hookLength}
          </text>
        </g>
      ),
    })),
    {
      mark: 'g1',
      diaText: `${b.g1.dia}`,
      spacingLines: [`${b.g1.nos} NOS.`],
      renderShape: (cy, stroke) => (
        <line x1={shapeCenter - 52} y1={cy} x2={shapeCenter + 52} y2={cy} stroke={stroke} strokeWidth={1.45} />
      ),
    },
    {
      mark: 'h1',
      diaText: `${b.h1.dia}`,
      spacingLines: [`${b.h1.groups}X${b.h1.nosPerGroup} NOS`, '(EQ. SPACE)'],
      renderShape: (cy, stroke) => (
        <polyline
          points={`
            ${shapeCenter - 50},${cy - 4}
            ${shapeCenter - 58},${cy - 4}
            ${shapeCenter - 58},${cy + 8}
            ${shapeCenter - 20},${cy + 8}
            ${shapeCenter + 14},${cy + 1}
            ${shapeCenter + 58},${cy + 1}
          `}
          fill="none"
          stroke={stroke}
          strokeWidth={1.25}
        />
      ),
    },
    {
      mark: 'i1',
      diaText: `${b.i1.dia}`,
      spacingLines: [`${b.i1.groups}X${b.i1.nosPerGroup} NOS`, '(EQ. SPACE)'],
      renderShape: (cy, stroke) => (
        <line x1={shapeCenter - 52} y1={cy} x2={shapeCenter + 52} y2={cy} stroke={stroke} strokeWidth={1.25} />
      ),
    },
    ...(['j1', 'j2', 'j3'] as const).map((jm): RowSpec => ({
      mark: jm,
      diaText: `${b[jm].dia}`,
      spacingLines: [`${b[jm].spacing} C/C PLACED`, 'WITH ALT. BAR'],
      altRefMark: b[jm].altWith ?? (jm === 'j1' ? 'a1' : jm === 'j2' ? 'a2' : 'a3'),
      renderShape: (cy, stroke) => (
        <g>
          <polyline
            points={`
              ${shapeCenter - 7},${cy - 19}
              ${shapeCenter - 7},${cy - 12}
              ${shapeCenter + 19},${cy + 1}
              ${shapeCenter + 19},${cy + 17}
              ${shapeCenter - 19},${cy + 17}
              ${shapeCenter - 19},${cy + 1}
              ${shapeCenter + 7},${cy - 12}
              ${shapeCenter + 7},${cy - 19}
            `}
            fill="none"
            stroke={stroke}
            strokeWidth={1.2}
          />
          <text
            x={shapeCenter + 12}
            y={cy - 11}
            fill={stroke}
            fontSize={9.5}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {b[jm].hookLength}
          </text>
        </g>
      ),
    })),
    {
      mark: 'k1',
      diaText: `${b.k1.dia}`,
      spacingLines: [`${b.k1.groups}X${b.k1.nosPerGroup} NOS.`],
      renderShape: (cy, stroke) => (
        <line x1={shapeCenter - 52} y1={cy} x2={shapeCenter + 52} y2={cy} stroke={stroke} strokeWidth={1.25} />
      ),
    },
    {
      mark: 'k1a',
      diaText: `${b.k1a.dia}`,
      spacingLines: [`${b.k1a.groups}X${b.k1a.nosPerGroup} NOS.`],
      renderShape: (cy, stroke) => (
        <line x1={shapeCenter - 52} y1={cy} x2={shapeCenter + 52} y2={cy} stroke={stroke} strokeWidth={1.25} />
      ),
    },
  ];

  // Cumulative row Y positions with variable row height
  const rowOffsets: Array<{ ry: number; h: number }> = [];
  let runningY = ty + headerH;
  for (const r of rows) {
    const h = r.altRefMark ? tallRowH : baseRowH;
    rowOffsets.push({ ry: runningY, h });
    runningY += h;
  }
  const tableHeight = runningY - ty;
  const row3BottomY = rowOffsets[2].ry + rowOffsets[2].h;

  // Notes section starting below Schedule (2-line Note 10 drawing refs matching PDF without touching right border)
  const notesY = ty + tableHeight + 28;
  const noteLines: Array<{ num?: string; text: string; indent?: number }> = [
    { num: '1.', text: 'ALL DIMENSIONS ARE IN MILLIMETERS UNLESS OTHERWISE SPECIFIED.' },
    { num: '2.', text: 'DIMENSIONS ARE NOT TO BE SCALED. ONLY WRITTEN DIMENSIONS' },
    { text: 'SHALL BE FOLLOWED.', indent: 18 },
    { num: '3.', text: 'GRADE OF CONCRETE IN VARIOUS COMPONENTS SHALL BE AS FOLLOWS.' },
    { text: `a)  PSC GIRDER ---------------------------------- ${n.concreteGradeGirder}`, indent: 18 },
    { text: `b)  DECK SLAB/CRASH BARRIER---------------------- ${n.concreteGradeDeck}`, indent: 18 },
    { text: `c)  END DIAPHRAGM-------------------------------- ${n.concreteGradeDiaphragm}`, indent: 18 },
    { num: '4.', text: 'ALL REINFORCEMENT BARS SHALL BE H.Y.S.D. BARS' },
    { text: `GRADE DESIGNATION ${n.steelGrade} CONFORMING TO ${n.steelCode}.`, indent: 18 },
    { num: '5.', text: `CLEAR COVER TO OUTERMOST STEEL IS ${g.clearCover}mm.` },
    { num: '6.', text: 'THE REINFORCEMENT OF CRASH BARRIER SHALL BE' },
    { text: 'ANCHORED INTO THE DECK SLAB BEFORE CASTING IT.', indent: 18 },
    { num: '7.', text: `LAP LENGTH SHALL BE ${n.lapMultiplier} TIMES OF DIA OF BAR.` },
    { num: '8.', text: 'LAP LENGTH SHALL PROVIDED IN STAGGERED MANNER AND NOT' },
    { text: `MORE THAN ${n.maxLapPercent}% OF THE TOTAL AREA OF REINFORCEMENT`, indent: 18 },
    { text: 'SHALL BE LAPPED AT ANY LOCATION.', indent: 18 },
    { num: '9.', text: `ANCHORAGE LENGTH OF REINF. BARS SHALL BE ${n.anchorageMultiplier}xDIA OF BAR.` },
    { num: '10.', text: 'THIS DRAWING SHALL BE READ IN CONJUNCTION' },
    { text: 'WITH THE FOLLOWING DRAWINGS.', indent: 18 },
    { text: 'i)   GENERAL ARRANGEMENT DRAWING', indent: 20 },
    { text: `(${n.refDrgGA})`, indent: 46 },
    { text: 'ii)  DIMENSION DETAILS OF SUPERSTRUCTURE', indent: 20 },
    { text: `(${n.refDrgSuperstructure})`, indent: 46 },
    { text: 'iii) DETAILS OF END BLOCK AND ANCHORAGE', indent: 20 },
    { text: `(${n.refDrgEndBlock})`, indent: 46 },
    { text: 'iv)  REINFORCEMENT DETAILS OF CROSS GIRDER', indent: 20 },
    { text: `(${n.refDrgCrossGirder})`, indent: 46 },
    { text: 'v)   REINFORCEMENT DETAILS OF DECK SLAB', indent: 20 },
    { text: `(${n.refDrgDeckSlab})`, indent: 46 },
  ];

  return (
    <g>
      {/* SCHEDULE TITLE */}
      <text
        x={tx}
        y={ty - 10}
        fill={palette.text}
        fontSize={15}
        fontWeight={700}
        letterSpacing="0.02em"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        SCHEDULE OF BEAM REINFORCEMENT
      </text>
      <line x1={tx} y1={ty - 6} x2={tx + 345} y2={ty - 6} stroke={palette.text} strokeWidth={1.2} />

      {/* SCHEDULE OUTER FRAME & HEADER */}
      <rect
        x={tx}
        y={ty}
        width={totalW}
        height={tableHeight}
        fill="none"
        stroke={palette.border}
        strokeWidth={1.4}
      />
      <line x1={tx} y1={ty + headerH} x2={c4} y2={ty + headerH} stroke={palette.border} strokeWidth={1.3} />

      <text x={(c0 + c1) / 2} y={ty + 14} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        BAR
      </text>
      <text x={(c0 + c1) / 2} y={ty + 27} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        MKD.
      </text>

      <text x={(c1 + c2) / 2} y={ty + 14} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        DIA OF BAR
      </text>
      <text x={(c1 + c2) / 2} y={ty + 27} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        (mm)
      </text>

      <text x={(c2 + c3) / 2} y={ty + 14} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        SPACINGS/NOS.
      </text>
      <text x={(c2 + c3) / 2} y={ty + 27} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        (mm)
      </text>

      <text x={(c3 + c4) / 2} y={ty + 22} textAnchor="middle" fill={palette.text} fontSize={10.5} fontWeight={700}>
        SHAPE
      </text>

      {/* Vertical column dividers */}
      <line x1={c1} y1={ty} x2={c1} y2={ty + tableHeight} stroke={palette.border} strokeWidth={1.1} />
      <line x1={c2} y1={ty} x2={c2} y2={ty + headerH} stroke={palette.border} strokeWidth={1.1} />
      <line
        x1={c2}
        y1={row3BottomY}
        x2={c2}
        y2={ty + tableHeight}
        stroke={palette.border}
        strokeWidth={1.1}
      />
      <line x1={c3} y1={ty} x2={c3} y2={ty + tableHeight} stroke={palette.border} strokeWidth={1.1} />

      {/* Schedule Rows */}
      {rows.map((row, idx) => {
        const { ry, h: rH } = rowOffsets[idx];
        const cy = ry + rH / 2;
        const isActive = selectedBar === row.mark || hoveredBar === row.mark;
        const textStroke = isActive ? palette.highlight : palette.text;

        return (
          <g
            key={row.mark}
            className="cursor-pointer"
            onClick={() => onSelectBar(row.mark)}
            onMouseEnter={() => onHoverBar(row.mark)}
            onMouseLeave={() => onHoverBar(null)}
          >
            <rect
              x={tx + 0.7}
              y={ry}
              width={totalW - 1.4}
              height={rH}
              fill={isActive ? palette.highlightFill : 'transparent'}
              fillOpacity={isActive ? 0.55 : 0}
            />
            {idx < rows.length - 1 && (
              <line x1={tx} y1={ry + rH} x2={c4} y2={ry + rH} stroke={palette.border} strokeWidth={0.95} />
            )}

            {/* Col 1: Circled Bar Mark */}
            <BarMarkCircle
              mark={row.mark}
              cx={(c0 + c1) / 2}
              cy={cy}
              r={12.5}
              palette={palette}
              selectedBar={selectedBar}
              hoveredBar={hoveredBar}
              onSelectBar={onSelectBar}
              onHoverBar={onHoverBar}
            />

            {/* Cols 2 & 3 */}
            {row.spanCols23Text ? (
              <>
                <text
                  x={c1 + 22}
                  y={cy - 4}
                  fill={textStroke}
                  fontSize={10.5}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {row.spanCols23Text[0]}
                </text>
                <text
                  x={c1 + 22}
                  y={cy + 10}
                  fill={textStroke}
                  fontSize={10.5}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {row.spanCols23Text[1]}
                </text>
              </>
            ) : (
              <>
                <text
                  x={(c1 + c2) / 2}
                  y={cy + 4}
                  textAnchor="middle"
                  fill={textStroke}
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {row.diaText}
                </text>

                {row.spacingLines && row.spacingLines.length === 1 && (
                  <text
                    x={(c2 + c3) / 2}
                    y={cy + 4}
                    textAnchor="middle"
                    fill={textStroke}
                    fontSize={10.5}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {row.spacingLines[0]}
                  </text>
                )}

                {row.spacingLines && row.spacingLines.length === 2 && !row.altRefMark && (
                  <>
                    <text
                      x={(c2 + c3) / 2}
                      y={cy - 3}
                      textAnchor="middle"
                      fill={textStroke}
                      fontSize={9.8}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.spacingLines[0]}
                    </text>
                    <text
                      x={(c2 + c3) / 2}
                      y={cy + 10}
                      textAnchor="middle"
                      fill={textStroke}
                      fontSize={9.2}
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.spacingLines[1]}
                    </text>
                  </>
                )}

                {row.spacingLines && row.altRefMark && (
                  <>
                    <text
                      x={(c2 + c3) / 2}
                      y={cy - 15}
                      textAnchor="middle"
                      fill={textStroke}
                      fontSize={9.2}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.spacingLines[0]}
                    </text>
                    <text
                      x={(c2 + c3) / 2}
                      y={cy - 3}
                      textAnchor="middle"
                      fill={textStroke}
                      fontSize={9.0}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.spacingLines[1]}
                    </text>
                    <circle
                      cx={(c2 + c3) / 2}
                      cy={cy + 14}
                      r={8.5}
                      fill="none"
                      stroke={textStroke}
                      strokeWidth={1.05}
                    />
                    <text
                      x={(c2 + c3) / 2}
                      y={cy + 17.2}
                      textAnchor="middle"
                      fill={textStroke}
                      fontSize={8.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.altRefMark}
                    </text>
                  </>
                )}
              </>
            )}

            {/* Col 4: Parametric Shape Diagram */}
            {row.renderShape(cy, isActive ? palette.highlight : palette.rebar)}
          </g>
        );
      })}

      {/* =================================================================== */}
      {/* NOTES:- SECTION                                                     */}
      {/* =================================================================== */}
      <text
        x={tx - 10}
        y={notesY}
        fill={palette.text}
        fontSize={13.5}
        fontWeight={700}
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        NOTES:-
      </text>
      <line x1={tx - 10} y1={notesY + 3} x2={tx + 54} y2={notesY + 3} stroke={palette.text} strokeWidth={1.2} />

      {noteLines.map((nl, idx) => {
        const ny = notesY + 18 + idx * 13.0;
        return (
          <g key={idx}>
            {nl.num && (
              <text
                x={tx - 6}
                y={ny}
                fill={palette.text}
                fontSize={9.1}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
              >
                {nl.num}
              </text>
            )}
            <text
              x={tx + (nl.indent ?? 16)}
              y={ny}
              fill={palette.text}
              fontSize={9.0}
              fontWeight={600}
              fontFamily="JetBrains Mono, monospace"
            >
              {nl.text}
            </text>
          </g>
        );
      })}
    </g>
  );
};
