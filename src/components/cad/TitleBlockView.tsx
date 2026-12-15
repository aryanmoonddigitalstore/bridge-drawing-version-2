import React from 'react';
import { computeDynamicSheetLayout } from '../../model/girderGeometry';
import { GirderDrawingParams } from '../../model/girderParams';
import { CadPalette } from './CadPrimitives';

interface TitleBlockViewProps {
  params: GirderDrawingParams;
  palette: CadPalette;
}

export const TitleBlockView: React.FC<TitleBlockViewProps> = ({ params, palette }) => {
  const tb = params.titleBlock;
  const layout = computeDynamicSheetLayout(params);

  const y0 = layout.yTitleBlockTop;
  const h = 140;
  const y1 = y0 + h;

  // Horizontal compartments across x = 24 .. (sheetWidth - 24), exact default ratios at sheetWidth = 2384
  const xStart = 24;
  const xEnd = layout.sheetWidth - 24;
  const spanW = xEnd - xStart;
  const atRatio = (baseX: number) => xStart + ((baseX - 24) / 2336) * spanW;

  const xRevDate = atRatio(68);
  const xRevDesc = atRatio(148);
  const xClient = atRatio(465);
  const xProject = atRatio(815);
  const xConsultant = atRatio(1210);
  const xStamp = atRatio(1615);
  const xSignLabel = atRatio(1855);
  const xSignVal = atRatio(1960);
  const xStatusLabel = atRatio(2070);
  const xStatusVal = atRatio(2148);

  const revRows = 6;
  const revRowH = h / (revRows + 1);
  const signRowH = h / 5;

  return (
    <g>
      {/* Top horizontal divider of Title Block */}
      <rect
        x={xStart}
        y={y0}
        width={xEnd - xStart}
        height={h}
        fill="none"
        stroke={palette.border}
        strokeWidth={1.5}
      />

      {/* Major Vertical Compartment Lines */}
      {[xRevDate, xRevDesc, xClient, xProject, xConsultant, xStamp, xSignLabel, xSignVal, xStatusLabel, xStatusVal].map(
        (xv, i) => (
          <line key={i} x1={xv} y1={y0} x2={xv} y2={y1} stroke={palette.border} strokeWidth={1.1} />
        )
      )}

      {/* 1. REVISION TABLE (Leftmost: xStart .. xClient) */}
      {Array.from({ length: revRows }).map((_, idx) => {
        const ry = y0 + (idx + 1) * revRowH;
        const revItem = tb.revisions[revRows - 1 - idx];
        return (
          <g key={idx}>
            <line x1={xStart} y1={ry} x2={xClient} y2={ry} stroke={palette.border} strokeWidth={0.85} />
            {revItem && (
              <>
                <text
                  x={(xStart + xRevDate) / 2}
                  y={ry - 5}
                  textAnchor="middle"
                  fill={palette.text}
                  fontSize={9}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {revItem.rev}
                </text>
                <text
                  x={(xRevDate + xRevDesc) / 2}
                  y={ry - 5}
                  textAnchor="middle"
                  fill={palette.text}
                  fontSize={9}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {revItem.date}
                </text>
                <text
                  x={xRevDesc + 8}
                  y={ry - 5}
                  fill={palette.text}
                  fontSize={9}
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {revItem.description}
                </text>
              </>
            )}
          </g>
        );
      })}
      <text x={(xStart + xRevDate) / 2} y={y1 - 6} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        REV
      </text>
      <text x={(xRevDate + xRevDesc) / 2} y={y1 - 6} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        DATE
      </text>
      <text x={(xRevDesc + xClient) / 2} y={y1 - 6} textAnchor="middle" fill={palette.text} fontSize={9.5} fontWeight={700}>
        DESCRIPTION OF REVISIONS
      </text>

      {/* 2. CLIENT / AUTHORITY (xClient .. xProject) */}
      <text x={xClient + 10} y={y0 + 18} fill={palette.mutedText} fontSize={9.5} fontWeight={700}>
        CLIENT / AUTHORITY :
      </text>
      <text x={xClient + 75} y={y0 + 58} fill={palette.text} fontSize={12} fontWeight={700}>
        {tb.clientLine1}
      </text>
      <text x={xClient + 75} y={y0 + 78} fill={palette.text} fontSize={12} fontWeight={600}>
        {tb.clientLine2}
      </text>
      <text x={xClient + 75} y={y0 + 98} fill={palette.text} fontSize={12} fontWeight={600}>
        {tb.clientLine3}
      </text>

      {/* 3. PROJECT (xProject .. xConsultant) */}
      <text x={xProject + 10} y={y0 + 18} fill={palette.mutedText} fontSize={9.5} fontWeight={700}>
        PROJECT :
      </text>
      <text x={xProject + 18} y={y0 + 50} fill={palette.text} fontSize={11} fontWeight={700}>
        {tb.projectLine1}
      </text>
      <text x={xProject + 18} y={y0 + 68} fill={palette.text} fontSize={11} fontWeight={600}>
        {tb.projectLine2}
      </text>
      <text x={xProject + 18} y={y0 + 86} fill={palette.text} fontSize={11} fontWeight={600}>
        {tb.projectLine3}
      </text>
      <text x={xProject + 18} y={y0 + 104} fill={palette.text} fontSize={11} fontWeight={600}>
        {tb.projectLine4}
      </text>

      {/* 4. CONSULTANT (xConsultant .. xStamp) */}
      <text x={xConsultant + 10} y={y0 + 18} fill={palette.mutedText} fontSize={9.5} fontWeight={700}>
        CONSULTANT :
      </text>
      {/* Vector Consultant Emblem */}
      <g transform={`translate(${xConsultant + 24}, ${y0 + 44})`}>
        <polygon points="35,2 14,32 56,32" fill="#1D4ED8" />
        <polygon points="35,9 26,30 44,30" fill={palette.bg} />
        <line x1="35" y1="6" x2="35" y2="33" stroke="#1D4ED8" strokeWidth="2.5" />
        <text x="35" y="47" textAnchor="middle" fill="#0F172A" fontSize={11} fontWeight={800} fontStyle="italic">
          DESIGN LINE
        </text>
        <text x="35" y="57" textAnchor="middle" fill={palette.mutedText} fontSize={6.5} fontWeight={700}>
          CONSULTANCY SERVICES
        </text>
      </g>
      <text x={xConsultant + 114} y={y0 + 54} fill={palette.text} fontSize={11.2} fontWeight={700}>
        {tb.consultantName}
      </text>
      <text x={xConsultant + 114} y={y0 + 70} fill={palette.text} fontSize={9.8} fontWeight={500}>
        {tb.consultantAddr1}
      </text>
      <text x={xConsultant + 114} y={y0 + 85} fill={palette.text} fontSize={9.8} fontWeight={500}>
        {tb.consultantAddr2}
      </text>
      <text
        x={xConsultant + 114}
        y={y0 + 100}
        fill={palette.text}
        fontSize={9.8}
        fontWeight={600}
        fontFamily="JetBrains Mono, monospace"
      >
        {tb.consultantPhone}
      </text>

      {/* 5. DRAWN / DESIGNED / CHECKED / APPROVED / DATE (xSignLabel .. xStatusLabel) */}
      {[
        { label: 'DRAWN BY', val: tb.drawnBy },
        { label: 'DESIGNED BY', val: tb.designedBy },
        { label: 'CHECKED BY', val: tb.checkedBy },
        { label: 'APPROVED BY', val: tb.approvedBy },
        { label: 'DATE:', val: tb.date },
      ].map((row, idx) => {
        const ry = y0 + idx * signRowH;
        return (
          <g key={row.label}>
            {idx > 0 && (
              <line x1={xSignLabel} y1={ry} x2={xStatusLabel} y2={ry} stroke={palette.border} strokeWidth={0.95} />
            )}
            <text x={xSignLabel + 8} y={ry + 18} fill={palette.text} fontSize={9.6} fontWeight={700}>
              {row.label}
            </text>
            <text
              x={(xSignVal + xStatusLabel) / 2}
              y={ry + 18}
              textAnchor="middle"
              fill={palette.text}
              fontSize={10.2}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {row.val}
            </text>
          </g>
        );
      })}

      {/* 6. STATUS / TITLE / DRG. NO. (xStatusLabel .. xEnd) */}
      <line x1={xStatusLabel} y1={y0 + 34} x2={xEnd} y2={y0 + 34} stroke={palette.border} strokeWidth={1.0} />
      <line x1={xStatusLabel} y1={y0 + 106} x2={xEnd} y2={y0 + 106} stroke={palette.border} strokeWidth={1.0} />

      <text x={xStatusLabel + 10} y={y0 + 22} fill={palette.text} fontSize={11} fontWeight={700}>
        STATUS :
      </text>
      <text x={(xStatusVal + xEnd) / 2} y={y0 + 22} textAnchor="middle" fill={palette.text} fontSize={12} fontWeight={700}>
        {tb.status}
      </text>

      <text x={xStatusLabel + 10} y={y0 + 72} fill={palette.text} fontSize={11} fontWeight={700}>
        TITLE :
      </text>
      <text x={(xStatusVal + xEnd) / 2} y={y0 + 54} textAnchor="middle" fill={palette.text} fontSize={10} fontWeight={700}>
        REINFORCEMENT DETAILS OF {tb.titleSpanLabel}
      </text>
      <text x={(xStatusVal + xEnd) / 2} y={y0 + 72} textAnchor="middle" fill={palette.text} fontSize={9.6} fontWeight={700}>
        L-GIRDER FOR {tb.titleForLabel.slice(0, 16)}
      </text>
      <text
        x={(xStatusVal + xEnd) / 2}
        y={y0 + 92}
        textAnchor="middle"
        fill={palette.text}
        fontSize={10}
        fontWeight={700}
        fontFamily="JetBrains Mono, monospace"
      >
        {tb.titleSpanSub}
      </text>

      <text x={xStatusLabel + 10} y={y0 + 127} fill={palette.text} fontSize={10.5} fontWeight={700}>
        DRG. NO. :
      </text>
      <text
        x={(xStatusVal + xEnd) / 2}
        y={y0 + 127}
        textAnchor="middle"
        fill={palette.text}
        fontSize={10.5}
        fontWeight={700}
        fontFamily="JetBrains Mono, monospace"
      >
        {tb.drawingNo}
      </text>
    </g>
  );
};
