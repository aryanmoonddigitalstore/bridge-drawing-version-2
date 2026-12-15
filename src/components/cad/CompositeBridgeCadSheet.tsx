import React, { useMemo, useRef, useState } from 'react';
import { Columns2, FileText, Maximize2, SlidersHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import {
  COMPOSITE_SHEETS_CATALOG,
  CompositeCommonVariables,
  CompositeSheetId,
  computeCompositeDerivedMetrics,
  computeCompositeSheetBbs,
} from '../../model/compositeBridgeSuite';
import {
  BLUEPRINT_CAD_PALETTE,
  CadPalette,
  DimHorizontal,
  DimVertical,
  PAPER_CAD_PALETTE,
  UnderlinedViewTitle,
} from './CadPrimitives';

interface CompositeBridgeCadSheetProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  sheetId: CompositeSheetId;
  vars: CompositeCommonVariables;
  cadTheme: 'paper' | 'blueprint';
  onToggleCadTheme: () => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  variablesOpen: boolean;
  onToggleVariables: () => void;
}

const SHEET_W = 2384;
const SHEET_H = 1684;

export const CompositeBridgeCadSheet: React.FC<CompositeBridgeCadSheetProps> = ({
  svgRef,
  sheetId,
  vars,
  cadTheme,
  onToggleCadTheme,
  showDimensions,
  onToggleDimensions,
  variablesOpen,
  onToggleVariables,
}) => {
  const palette: CadPalette = cadTheme === 'blueprint' ? BLUEPRINT_CAD_PALETTE : PAPER_CAD_PALETTE;
  const meta = useMemo(
    () => COMPOSITE_SHEETS_CATALOG.find((s) => s.id === sheetId) ?? COMPOSITE_SHEETS_CATALOG[0],
    [sheetId]
  );
  const derived = useMemo(() => computeCompositeDerivedMetrics(vars), [vars]);
  const bbsRows = useMemo(() => computeCompositeSheetBbs(sheetId, vars), [sheetId, vars]);
  const totalSteelKg = useMemo(
    () => bbsRows.reduce((acc, r) => acc + r.totalWeightKg, 0),
    [bbsRows]
  );

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showRefSplit, setShowRefSplit] = useState<boolean>(false);
  const dragRef = useRef({ active: false, sx: 0, sy: 0, ox: 0, oy: 0 });

  const vbW = SHEET_W / zoom;
  const vbH = SHEET_H / zoom;
  const vbX = (SHEET_W - vbW) / 2 + pan.x;
  const vbY = (SHEET_H - vbH) / 2 + pan.y;

  const onMouseDown: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.button !== 0) return;
    dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
  };
  const onMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (!dragRef.current.active) return;
    const dx = (e.clientX - dragRef.current.sx) * (2.2 / zoom);
    const dy = (e.clientY - dragRef.current.sy) * (2.2 / zoom);
    setPan({ x: dragRef.current.ox - dx, y: dragRef.current.oy - dy });
  };
  const onMouseUp = () => {
    dragRef.current.active = false;
  };

  // Helper to draw sheet-specific engineering geometry inside the main drawing canvas (x: 80..1620, y: 120..1540)
  const renderMainGeometry = () => {
    const conc = palette.concrete;
    const steel = cadTheme === 'blueprint' ? '#f472b6' : '#9333ea';
    const rebar1 = palette.highlight;
    const rebar2 = palette.rebar;
    const dimC = palette.dim;
    const txtC = palette.text;

    if (sheetId === 'csb-gad') {
      const nS = Math.max(1, Math.min(6, vars.numSpans));
      const drawW = 1420;
      const ox = 110;
      const deckY = 380;
      const spanPx = drawW / nS;
      return (
        <g>
          <UnderlinedViewTitle cx={ox + drawW / 2} y={190} lines={["LONGITUDINAL ELEVATION OF COMPOSITE STEEL GIRDER BRIDGE"]} scaleText={meta.scaleSummary} palette={palette} />
          {/* FRL, HFL, LWL, Bed, Scour, Founding level lines */}
          {[
            { y: deckY - 12, label: `F.R.L. ${vars.frlM.toFixed(3)} m`, col: '#0284c7' },
            { y: deckY + 260, label: `H.F.L. ${vars.hflM.toFixed(3)} m`, col: '#2563eb' },
            { y: deckY + 380, label: `L.W.L. ${vars.lwlM.toFixed(3)} m`, col: '#0ea5e9' },
            { y: deckY + 430, label: `BED LEVEL ${vars.bedLevelM.toFixed(3)} m`, col: '#b45309' },
            { y: deckY + 540, label: `SCOUR LEVEL ${vars.scourLevelM.toFixed(3)} m`, col: '#dc2626' },
            { y: deckY + 860, label: `FOUNDING TOE ${vars.foundingLevelM.toFixed(3)} m`, col: '#475569' },
          ].map((lv) => (
            <g key={lv.label}>
              <line x1={ox - 20} y1={lv.y} x2={ox + drawW + 20} y2={lv.y} stroke={lv.col} strokeWidth={1.1} strokeDasharray="10 6" opacity={0.75} />
              <text x={ox + drawW + 25} y={lv.y + 4} fill={lv.col} fontSize={13} fontFamily="monospace" fontWeight={600}>
                {lv.label}
              </text>
            </g>
          ))}

          {/* Spans: Crash barrier, Deck Slab, Steel Plate Girder */}
          {Array.from({ length: nS }).map((_, s) => {
            const sx = ox + s * spanPx;
            return (
              <g key={s}>
                <rect x={sx + 4} y={deckY - 22} width={spanPx - 8} height={22} fill="none" stroke={conc} strokeWidth={1.4} />
                <rect x={sx + 4} y={deckY} width={spanPx - 8} height={26} fill={conc} fillOpacity={0.12} stroke={conc} strokeWidth={2} />
                <rect x={sx + 14} y={deckY + 26} width={spanPx - 28} height={74} fill={steel} fillOpacity={0.14} stroke={steel} strokeWidth={2.2} />
                {/* Vertical web stiffeners */}
                {[0.2, 0.4, 0.6, 0.8].map((f) => (
                  <line key={f} x1={sx + spanPx * f} y1={deckY + 26} x2={sx + spanPx * f} y2={deckY + 100} stroke={steel} strokeWidth={1.2} />
                ))}
                {showDimensions && (
                  <DimHorizontal x1={sx} x2={sx + spanPx} y={deckY - 70} extFromY1={deckY - 22} extFromY2={deckY - 22} label={`SPAN ${s + 1} = ${(vars.spanLength / 1000).toFixed(2)} m`} palette={palette} />
                )}
              </g>
            );
          })}

          {/* Supports: A1, P1..Pn, A2 + Pile Caps + 1.2m Bored Piles */}
          {Array.from({ length: nS + 1 }).map((_, sup) => {
            const px = ox + sup * spanPx;
            const isAbut = sup === 0 || sup === nS;
            const stemW = isAbut ? 44 : 38;
            const stemH = 380;
            const capW = 124;
            const capH = 62;
            const capY = deckY + 115 + stemH;
            return (
              <g key={sup}>
                <rect x={px - 42} y={deckY + 100} width={84} height={26} fill={conc} fillOpacity={0.15} stroke={conc} strokeWidth={1.8} />
                <rect x={px - stemW / 2} y={deckY + 126} width={stemW} height={stemH - 11} fill={conc} fillOpacity={0.1} stroke={conc} strokeWidth={1.8} />
                <rect x={px - capW / 2} y={capY} width={capW} height={capH} fill={conc} fillOpacity={0.16} stroke={conc} strokeWidth={2} />
                {/* Bored piles */}
                {[-36, 36].map((dx) => (
                  <g key={dx}>
                    <rect x={px + dx - 12} y={capY + capH} width={24} height={295} fill="none" stroke={conc} strokeWidth={1.5} />
                    <line x1={px + dx - 7} y1={capY + 14} x2={px + dx - 7} y2={capY + capH + 290} stroke={rebar1} strokeWidth={1.1} />
                    <line x1={px + dx + 7} y1={capY + 14} x2={px + dx + 7} y2={capY + capH + 290} stroke={rebar1} strokeWidth={1.1} />
                  </g>
                ))}
                <text x={px} y={deckY - 35} textAnchor="middle" fill={txtC} fontSize={15} fontWeight={700}>
                  {sup === 0 ? 'A1' : sup === nS ? 'A2' : `P${sup}`}
                </text>
              </g>
            );
          })}

          {showDimensions && (
            <DimHorizontal x1={ox} x2={ox + drawW} y={deckY - 125} extFromY1={deckY - 70} extFromY2={deckY - 70} label={`TOTAL LENGTH = ${(derived.totalBridgeLengthMm / 1000).toFixed(2)} m (${vars.numSpans} SPANS)`} palette={palette} />
          )}

          {/* Key Salient Features strip */}
          <rect x={ox} y={1360} width={drawW} height={115} fill="none" stroke={conc} strokeWidth={1.4} />
          <text x={ox + 20} y={1395} fill={txtC} fontSize={16} fontWeight={700}>
            SALIENT FEATURES — COMPOSITE STEEL PLATE GIRDER BRIDGE
          </text>
          <text x={ox + 20} y={1425} fill={txtC} fontSize={14} fontFamily="monospace">
            SPANS: {vars.numSpans} x {(vars.spanLength / 1000).toFixed(2)}m | DECK WIDTH: {(vars.deckWidth / 1000).toFixed(2)}m (CW {(vars.carriagewayWidth / 1000).toFixed(2)}m) | GIRDERS: {vars.numGirders} STEEL PLATE GIRDERS @ {vars.girderSpacing}mm c/c
          </text>
          <text x={ox + 20} y={1452} fill={txtC} fontSize={14} fontFamily="monospace">
            FOUNDATION: {vars.pilesLong}x{vars.pilesTrans} = {derived.pilesPerSupport} NOS Ø{vars.pileDia}mm BORED PILES/SUPPORT @ {derived.pilePitchMm}mm c/c (3.0D) | TOTAL PILES: {derived.totalPilesBridge} NOS | STEEL: {vars.steelGradeGirder} / {vars.steelGradeRebar}
          </text>
        </g>
      );
    }

    if (sheetId === 'csb-deck' || sheetId === 'csb-sec1') {
      const ox = 160;
      const topY = 250;
      const sc = Math.min(0.11, 1320 / Math.max(6000, vars.deckWidth));
      const dw = vars.deckWidth * sc;
      const cbW = vars.crashBarrierWidth * sc;
      const cbH = vars.crashBarrierHeight * sc;
      const slabH = Math.max(24, vars.deckSlabThickness * sc * 1.4);
      const webH = Math.max(110, vars.steelWebDepth * sc * 1.2);

      return (
        <g>
          <UnderlinedViewTitle
            cx={ox + dw / 2}
            y={175}
            lines={[sheetId === 'csb-deck' ? 'SECTION B-B — TYPICAL COMPOSITE DECK SLAB & CRASH BARRIER REINFORCEMENT' : 'SECTION 4-4 — GENERAL ARRANGEMENT TRANSVERSE CROSS-SECTION']}
            scaleText={meta.scaleSummary}
            palette={palette}
          />
          {/* Crash barriers */}
          <rect x={ox} y={topY} width={cbW} height={cbH} fill={conc} fillOpacity={0.14} stroke={conc} strokeWidth={2} />
          <rect x={ox + dw - cbW} y={topY} width={cbW} height={cbH} fill={conc} fillOpacity={0.14} stroke={conc} strokeWidth={2} />
          {/* Deck Slab */}
          <rect x={ox} y={topY + cbH} width={dw} height={slabH} fill={conc} fillOpacity={0.12} stroke={conc} strokeWidth={2.2} />
          {/* Top & Bottom Main Deck Bars */}
          <line x1={ox + 8} y1={topY + cbH + 7} x2={ox + dw - 8} y2={topY + cbH + 7} stroke={rebar1} strokeWidth={2.2} />
          <line x1={ox + 8} y1={topY + cbH + slabH - 7} x2={ox + dw - 8} y2={topY + cbH + slabH - 7} stroke={rebar2} strokeWidth={2.2} />
          {/* Crash barrier loops */}
          <rect x={ox + 6} y={topY + 6} width={Math.max(10, cbW - 12)} height={cbH + slabH - 12} fill="none" stroke={rebar1} strokeWidth={1.6} />
          <rect x={ox + dw - cbW + 6} y={topY + 6} width={Math.max(10, cbW - 12)} height={cbH + slabH - 12} fill="none" stroke={rebar1} strokeWidth={1.6} />

          {/* Steel Plate Girders + Cross-Frames */}
          {Array.from({ length: vars.numGirders }).map((_, g) => {
            const gx = ox + (derived.overhangWidthMm + g * vars.girderSpacing) * sc;
            const tfw = Math.max(24, vars.steelTopFlangeW * sc * 1.1);
            const bfw = Math.max(32, vars.steelBotFlangeW * sc * 1.1);
            const gy = topY + cbH + slabH;
            return (
              <g key={g}>
                {/* Haunch */}
                <rect x={gx - tfw / 2} y={gy} width={tfw} height={14} fill={conc} fillOpacity={0.18} stroke={conc} strokeWidth={1.4} />
                {/* Steel I-Girder */}
                <rect x={gx - tfw / 2} y={gy + 14} width={tfw} height={10} fill={steel} stroke={steel} strokeWidth={1.4} />
                <rect x={gx - 5} y={gy + 24} width={10} height={webH} fill={steel} fillOpacity={0.25} stroke={steel} strokeWidth={1.8} />
                <rect x={gx - bfw / 2} y={gy + 24 + webH} width={bfw} height={12} fill={steel} stroke={steel} strokeWidth={1.6} />
                {/* Cross-bracing between girders */}
                {g < vars.numGirders - 1 && (
                  <g opacity={0.75}>
                    <line x1={gx + 5} y1={gy + 32} x2={gx + vars.girderSpacing * sc - 5} y2={gy + 20 + webH} stroke={steel} strokeWidth={1.4} strokeDasharray="6 4" />
                    <line x1={gx + 5} y1={gy + 20 + webH} x2={gx + vars.girderSpacing * sc - 5} y2={gy + 32} stroke={steel} strokeWidth={1.4} strokeDasharray="6 4" />
                  </g>
                )}
              </g>
            );
          })}

          {showDimensions && (
            <>
              <DimHorizontal x1={ox} x2={ox + dw} y={topY - 55} extFromY1={topY} extFromY2={topY} label={`OVERALL DECK WIDTH = ${vars.deckWidth} mm`} palette={palette} />
              <DimHorizontal x1={ox + cbW} x2={ox + dw - cbW} y={topY - 22} extFromY1={topY} extFromY2={topY} label={`CARRIAGEWAY = ${vars.carriagewayWidth} mm`} palette={palette} />
              <DimVertical x={ox - 55} y1={topY + cbH} y2={topY + cbH + slabH} extFromX1={ox} extFromX2={ox} label={`${vars.deckSlabThickness}`} palette={palette} />
            </>
          )}

          {/* Lower Half-Plan (Half Top / Half Bottom) */}
          <g transform="translate(0, 560)">
            <UnderlinedViewTitle cx={ox + dw / 2} y={180} lines={["PLAN — HALF TOP REINFORCEMENT (DASHED) / HALF BOTTOM REINFORCEMENT (SOLID)"]} scaleText="SCALE 1:75" palette={palette} />
            <rect x={ox} y={220} width={dw} height={480} fill="none" stroke={conc} strokeWidth={2.2} />
            <line x1={ox + dw / 2} y1={205} x2={ox + dw / 2} y2={720} stroke={dimC} strokeWidth={1.5} strokeDasharray="12 6" />
            {Array.from({ length: 14 }).map((_, i) => {
              const lx = ox + 20 + i * ((dw / 2 - 35) / 13);
              return (
                <g key={i}>
                  <line x1={lx} y1={232} x2={lx} y2={688} stroke={rebar1} strokeWidth={1.3} strokeDasharray="8 5" />
                  <line x1={lx + dw / 2} y1={232} x2={lx + dw / 2} y2={688} stroke={rebar2} strokeWidth={1.3} />
                </g>
              );
            })}
            <text x={ox + dw * 0.25} y={740} textAnchor="middle" fill={rebar1} fontSize={15} fontWeight={700}>
              HALF TOP MAT: Ø{vars.deckTopDia}@{vars.deckTopSpacing} / Ø{vars.deckDistDia}@{vars.deckDistSpacing}
            </text>
            <text x={ox + dw * 0.75} y={740} textAnchor="middle" fill={rebar2} fontSize={15} fontWeight={700}>
              HALF BOT MAT: Ø{vars.deckBotDia}@{vars.deckBotSpacing} / Ø{vars.deckDistDia}@{vars.deckDistSpacing}
            </text>
          </g>
        </g>
      );
    }

    if (sheetId === 'csb-plan' || sheetId === 'csb-fnd-plan') {
      const nS = Math.max(1, Math.min(6, vars.numSpans));
      const ox = 120;
      const drawW = 1400;
      const spanPx = drawW / nS;
      const planH = 540;
      const py = 360;
      return (
        <g>
          <UnderlinedViewTitle
            cx={ox + drawW / 2}
            y={200}
            lines={[sheetId === 'csb-plan' ? 'TOP PLAN OF PROPOSED COMPOSITE STEEL GIRDER BRIDGE' : 'FOUNDATION PLAN — PILE CAPS (PG1–PG4) & 1.2m DIA BORED PILE GRID']}
            scaleText={meta.scaleSummary}
            palette={palette}
          />
          {sheetId === 'csb-plan' ? (
            <>
              <rect x={ox} y={py} width={drawW} height={planH} fill={conc} fillOpacity={0.07} stroke={conc} strokeWidth={2.4} />
              <rect x={ox} y={py} width={drawW} height={32} fill={conc} fillOpacity={0.18} stroke={conc} strokeWidth={1.4} />
              <rect x={ox} y={py + planH - 32} width={drawW} height={32} fill={conc} fillOpacity={0.18} stroke={conc} strokeWidth={1.4} />
              {Array.from({ length: vars.numGirders }).map((_, g) => {
                const gy = py + 65 + (g * (planH - 130)) / Math.max(1, vars.numGirders - 1);
                return <line key={g} x1={ox} y1={gy} x2={ox + drawW} y2={gy} stroke={steel} strokeWidth={2} strokeDasharray="14 6" />;
              })}
              {Array.from({ length: nS + 1 }).map((_, sup) => (
                <g key={sup}>
                  <line x1={ox + sup * spanPx} y1={py - 25} x2={ox + sup * spanPx} y2={py + planH + 25} stroke={dimC} strokeWidth={1.6} strokeDasharray="10 5" />
                  <text x={ox + sup * spanPx} y={py - 36} textAnchor="middle" fill={txtC} fontSize={16} fontWeight={700}>
                    {sup === 0 ? 'A1 (EXP. JOINT)' : sup === nS ? 'A2 (EXP. JOINT)' : `PIER P${sup}`}
                  </text>
                </g>
              ))}
            </>
          ) : (
            <>
              {Array.from({ length: nS + 1 }).map((_, sup) => {
                const cx = ox + sup * spanPx;
                const capW = Math.min(180, spanPx * 0.48);
                const capH = 540;
                const nL = Math.max(1, Math.min(4, vars.pilesLong));
                const nT = Math.max(2, Math.min(6, vars.pilesTrans));
                return (
                  <g key={sup}>
                    <rect x={cx - capW / 2} y={py} width={capW} height={capH} fill={conc} fillOpacity={0.1} stroke={conc} strokeWidth={2.2} />
                    {Array.from({ length: nL }).map((_, i) =>
                      Array.from({ length: nT }).map((__, j) => {
                        const px = cx - capW / 2 + 28 + (nL > 1 ? (i * (capW - 56)) / (nL - 1) : (capW - 56) / 2);
                        const pyc = py + 45 + (j * (capH - 90)) / (nT - 1);
                        return (
                          <g key={`${i}-${j}`}>
                            <circle cx={px} cy={pyc} r={18} fill={rebar1} fillOpacity={0.14} stroke={rebar1} strokeWidth={1.8} />
                            <circle cx={px} cy={pyc} r={3} fill={rebar1} />
                          </g>
                        );
                      })
                    )}
                    <text x={cx} y={py - 22} textAnchor="middle" fill={txtC} fontSize={15} fontWeight={700}>
                      {sup === 0 ? 'A1 (PG1)' : sup === nS ? 'A2 (PG3)' : `P${sup} (PG${sup + 1})`}
                    </text>
                    <text x={cx} y={py + capH + 28} textAnchor="middle" fill={dimC} fontSize={12} fontFamily="monospace">
                      {derived.pileCapWidthLongMm}x{derived.pileCapLengthTransMm}
                    </text>
                  </g>
                );
              })}
            </>
          )}
          {showDimensions && (
            <>
              <DimHorizontal x1={ox} x2={ox + drawW} y={py - 90} extFromY1={py} extFromY2={py} label={`TOTAL BRIDGE LENGTH = ${(derived.totalBridgeLengthMm / 1000).toFixed(2)} m`} palette={palette} />
              <DimVertical x={ox - 65} y1={py} y2={py + planH} extFromX1={ox} extFromX2={ox} label={`${sheetId === 'csb-plan' ? vars.deckWidth : derived.pileCapLengthTransMm} mm`} palette={palette} />
            </>
          )}
        </g>
      );
    }

    // Abutment (Sh-1..5) or Pier (Sh-1..5) Structural Detailing Views (Elevation L-L + Plan at Pile Cap)
    const isPier = sheetId.startsWith('csb-pier');
    const ox = 150;
    const capW = 460;
    const capH = 120;
    const capY = 760;
    const stemW = isPier ? 115 : 100;
    const stemH = 420;
    const stemX = ox + (capW - stemW) / 2;
    const planX = 820;

    return (
      <g>
        <UnderlinedViewTitle
          cx={ox + capW / 2}
          y={190}
          lines={[isPier ? `ELEVATION ALONG L-L AXIS — WALL TYPE PIER & PILE CAP (${meta.shortLabel})` : `ELEVATION ALONG L-L AXIS — WALL TYPE ABUTMENT & PILE CAP (${meta.shortLabel})`]}
          scaleText={meta.scaleSummary}
          palette={palette}
        />

        {/* Pier Cap OR Abutment Cap + Dirt Wall */}
        {isPier ? (
          <g>
            <rect x={ox + 110} y={capY - stemH - 95} width={240} height={95} fill={conc} fillOpacity={0.14} stroke={conc} strokeWidth={2.2} />
            <line x1={ox + 124} y1={capY - stemH - 80} x2={ox + 336} y2={capY - stemH - 80} stroke={rebar1} strokeWidth={2.6} />
            <rect x={ox + 150} y={capY - stemH - 122} width={52} height={27} fill={conc} fillOpacity={0.2} stroke={conc} strokeWidth={1.6} />
            <rect x={ox + 258} y={capY - stemH - 122} width={52} height={27} fill={conc} fillOpacity={0.2} stroke={conc} strokeWidth={1.6} />
          </g>
        ) : (
          <g>
            <rect x={stemX - 30} y={capY - stemH - 65} width={stemW + 60} height={65} fill={conc} fillOpacity={0.14} stroke={conc} strokeWidth={2.2} />
            <rect x={stemX - 30} y={capY - stemH - 210} width={38} height={145} fill={conc} fillOpacity={0.18} stroke={conc} strokeWidth={2} />
            <line x1={stemX - 20} y1={capY - stemH - 202} x2={stemX - 20} y2={capY - stemH - 20} stroke={rebar1} strokeWidth={2} />
          </g>
        )}

        {/* Stem / Wall Shaft + Vertical & Hoop Bars */}
        <rect x={stemX} y={capY - stemH} width={stemW} height={stemH} fill={conc} fillOpacity={0.1} stroke={conc} strokeWidth={2.2} />
        <line x1={stemX + 12} y1={capY - stemH - 40} x2={stemX + 12} y2={capY + capH - 16} stroke={rebar1} strokeWidth={2.2} />
        <line x1={stemX + stemW - 12} y1={capY - stemH - 40} x2={stemX + stemW - 12} y2={capY + capH - 16} stroke={rebar1} strokeWidth={2.2} />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={stemX + 10} y1={capY - stemH + 22 + i * 33} x2={stemX + stemW - 10} y2={capY - stemH + 22 + i * 33} stroke={rebar2} strokeWidth={1.3} />
        ))}

        {/* Pile Cap + Bottom/Top Mats */}
        <rect x={ox} y={capY} width={capW} height={capH} fill={conc} fillOpacity={0.15} stroke={conc} strokeWidth={2.4} />
        <line x1={ox + 16} y1={capY + 18} x2={ox + capW - 16} y2={capY + 18} stroke={rebar2} strokeWidth={2.2} />
        <line x1={ox + 16} y1={capY + capH - 18} x2={ox + capW - 16} y2={capY + capH - 18} stroke={rebar1} strokeWidth={2.8} />

        {/* Bored Piles (1.2m dia) */}
        {[95, capW - 95].map((dx) => (
          <g key={dx}>
            <rect x={ox + dx - 42} y={capY + capH} width={84} height={410} fill="none" stroke={conc} strokeWidth={2} />
            <line x1={ox + dx - 30} y1={capY + 25} x2={ox + dx - 30} y2={capY + capH + 400} stroke={rebar1} strokeWidth={1.8} />
            <line x1={ox + dx + 30} y1={capY + 25} x2={ox + dx + 30} y2={capY + capH + 400} stroke={rebar1} strokeWidth={1.8} />
            <text x={ox + dx} y={capY + capH + 438} textAnchor="middle" fill={txtC} fontSize={13} fontFamily="monospace">
              Ø{vars.pileDia} PILE ({vars.pileMainCount}-Ø{vars.pileMainDia})
            </text>
          </g>
        ))}

        {showDimensions && (
          <>
            <DimHorizontal x1={ox} x2={ox + capW} y={capY - stemH - 245} extFromY1={capY} extFromY2={capY} label={`PILE CAP = ${derived.pileCapWidthLongMm} mm`} palette={palette} />
            <DimVertical x={ox - 55} y1={capY} y2={capY + capH} extFromX1={ox} extFromX2={ox} label={`${vars.pileCapDepth}`} palette={palette} />
            <DimVertical x={ox - 55} y1={capY - stemH} y2={capY} extFromX1={stemX} extFromX2={ox} label={`${isPier ? vars.pierShaftHeight : vars.abutStemHeight}`} palette={palette} />
          </>
        )}

        {/* Right Side: Plan at Top of Pile Cap showing 3.0D Pile Grid */}
        <g>
          <UnderlinedViewTitle
            cx={planX + 340}
            y={190}
            lines={[`PLAN AT TOP OF PILE CAP (${vars.pilesLong}×${vars.pilesTrans} PILES @ ${derived.pilePitchMm}mm c/c)`]}
            scaleText="SCALE 1:75"
            palette={palette}
          />
          <rect x={planX + 80} y={260} width={520} height={820} fill={conc} fillOpacity={0.08} stroke={conc} strokeWidth={2.4} />
          {/* Stem outline in plan */}
          <rect x={planX + 265} y={330} width={150} height={680} fill={conc} fillOpacity={0.14} stroke={conc} strokeWidth={2} />
          {/* Pile grid */}
          {Array.from({ length: Math.max(1, Math.min(4, vars.pilesLong)) }).map((_, i) =>
            Array.from({ length: Math.max(2, Math.min(6, vars.pilesTrans)) }).map((__, j) => {
              const nL = Math.max(1, Math.min(4, vars.pilesLong));
              const nT = Math.max(2, Math.min(6, vars.pilesTrans));
              const px = planX + 165 + (nL > 1 ? (i * 350) / (nL - 1) : 175);
              const pyc = 355 + (j * 630) / (nT - 1);
              return (
                <g key={`${i}-${j}`}>
                  <circle cx={px} cy={pyc} r={42} fill="none" stroke={conc} strokeWidth={2} strokeDasharray="8 4" />
                  <circle cx={px} cy={pyc} r={34} fill="none" stroke={rebar1} strokeWidth={1.6} />
                </g>
              );
            })
          )}
          {showDimensions && (
            <>
              <DimHorizontal x1={planX + 80} x2={planX + 600} y={225} extFromY1={260} extFromY2={260} label={`${derived.pileCapWidthLongMm} mm`} palette={palette} />
              <DimVertical x={planX + 645} y1={260} y2={1080} extFromX1={planX + 600} extFromX2={planX + 600} label={`${derived.pileCapLengthTransMm} mm`} palette={palette} />
            </>
          )}
        </g>
      </g>
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full bg-slate-100 border border-slate-200 rounded-md overflow-hidden">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-white border-b border-slate-200 text-xs shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-slate-900">Sh-{meta.sheetNumber}</span>
          <span className="font-semibold text-slate-700 truncate max-w-[360px]">{meta.title}</span>
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{meta.scaleSummary}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setShowRefSplit((v) => !v)} className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium ${showRefSplit ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}>
            <Columns2 className="w-3.5 h-3.5" />
            {showRefSplit ? 'Hide Reference' : 'Split Compare Ref'}
          </button>
          <a href={meta.refPdfPath} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-[11px] font-medium">
            <FileText className="w-3.5 h-3.5" />
            Ref PDF
          </a>
          <button type="button" onClick={onToggleDimensions} className={`px-2 py-1 rounded border text-[11px] font-medium ${showDimensions ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-700 border-slate-300'}`}>
            Dims
          </button>
          <button type="button" onClick={onToggleCadTheme} className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-[11px] font-medium">
            {cadTheme === 'blueprint' ? 'Paper' : 'Blueprint'}
          </button>
          <button type="button" onClick={() => setZoom((z) => Math.min(6, Number((z * 1.25).toFixed(2))))} className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-50" title="Zoom In">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setZoom((z) => Math.max(0.5, Number((z / 1.25).toFixed(2))))} className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-50" title="Zoom Out">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-50" title="Fit Sheet">
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onToggleVariables} className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium ${variablesOpen ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300'}`}>
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Variables
          </button>
        </div>
      </div>

      {/* Main Viewport (Optional Side-by-Side Reference Compare!) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div
          className={`${showRefSplit ? 'w-1/2 border-r border-slate-300' : 'w-full'} h-full overflow-hidden cursor-grab active:cursor-grabbing select-none`}
          style={{ backgroundColor: palette.bg }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          <svg
            ref={svgRef}
            viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
            className="w-full h-full block"
          >
            <rect x={0} y={0} width={SHEET_W} height={SHEET_H} fill={palette.bg} />
            {/* ISO A1 Outer & Inner Border */}
            <rect x={24} y={24} width={SHEET_W - 48} height={SHEET_H - 48} fill="none" stroke={palette.border} strokeWidth={3} />
            <rect x={42} y={42} width={SHEET_W - 84} height={SHEET_H - 84} fill="none" stroke={palette.border} strokeWidth={1.6} />

            {/* Sheet Geometry */}
            {renderMainGeometry()}

            {/* Right-Hand Schedule, Notes & Title Block Column (x: 1690..2330) */}
            <g>
              {/* Schedule of Reinforcement */}
              <rect x={1690} y={70} width={640} height={680} fill="none" stroke={palette.border} strokeWidth={1.8} />
              <rect x={1690} y={70} width={640} height={42} fill={palette.border} fillOpacity={0.08} stroke={palette.border} strokeWidth={1.4} />
              <text x={2010} y={97} textAnchor="middle" fill={palette.text} fontSize={17} fontWeight={700}>
                BAR BENDING SCHEDULE — SH-{meta.sheetNumber} (TOTAL: {totalSteelKg.toFixed(1)} kg)
              </text>
              <text x={1706} y={132} fill={palette.dim} fontSize={12} fontFamily="monospace" fontWeight={700}>
                MARK   DESCRIPTION                          BAR / SPACING       NOS    L(mm)    WT(kg)
              </text>
              <line x1={1690} y1={142} x2={2330} y2={142} stroke={palette.border} strokeWidth={1.2} />
              {bbsRows.map((row, idx) => {
                const ry = 172 + idx * 62;
                return (
                  <g key={`${row.barMark}-${idx}`}>
                    <text x={1706} y={ry} fill={palette.highlight} fontSize={14} fontWeight={700} fontFamily="monospace">
                      {row.barMark}
                    </text>
                    <text x={1758} y={ry} fill={palette.text} fontSize={13} fontWeight={600}>
                      {row.description.slice(0, 36)}
                    </text>
                    <text x={1758} y={ry + 18} fill={palette.dim} fontSize={12} fontFamily="monospace">
                      Ø{row.dia} {row.spacingOrCount} · {row.shapeLabel}
                    </text>
                    <text x={2155} y={ry} textAnchor="end" fill={palette.text} fontSize={13} fontFamily="monospace">
                      {row.barsTotal}
                    </text>
                    <text x={2235} y={ry} textAnchor="end" fill={palette.text} fontSize={13} fontFamily="monospace">
                      {row.cuttingLengthMm}
                    </text>
                    <text x={2318} y={ry} textAnchor="end" fill={palette.text} fontSize={13} fontWeight={700} fontFamily="monospace">
                      {row.totalWeightKg.toFixed(1)}
                    </text>
                    <line x1={1690} y1={ry + 30} x2={2330} y2={ry + 30} stroke={palette.border} strokeOpacity={0.25} strokeWidth={1} />
                  </g>
                );
              })}

              {/* General Notes */}
              <rect x={1690} y={775} width={640} height={470} fill="none" stroke={palette.border} strokeWidth={1.8} />
              <text x={1710} y={810} fill={palette.text} fontSize={16} fontWeight={700}>
                GENERAL NOTES (IRC:22 / IRC:24 / IRC:78 / IRC:112)
              </text>
              {[
                '1. ALL DIMENSIONS ARE IN mm & LEVELS IN METRES UNLESS NOTED.',
                `2. CONCRETE GRADES: DECK/BARRIER ${vars.concreteGradeDeck}, SUBSTRUCTURE/PILES ${vars.concreteGradeSub}.`,
                `3. REINFORCEMENT: ${vars.steelGradeRebar} (IS:1786); PLATE GIRDERS: ${vars.steelGradeGirder} (IS:2062).`,
                `4. CLEAR COVER: ${vars.clearCoverSuper} mm DECK SLAB, 50 mm PIER/ABUTMENT, ${vars.clearCoverFound} mm PILES & CAPS.`,
                `5. BORED PILES: Ø${vars.pileDia} mm @ ${derived.pilePitchMm} mm c/c (3.0D), EMBEDMENT ${vars.pileEmbedment} mm.`,
                `6. SEISMIC DESIGN: ${vars.seismicZone} (IRC:6 / IRC:SP:114 135° CONFINING HOOKS).`,
                `7. AUTOCAD COMMAND: c:${meta.lispCommand} (1:1 PARAMETRIC SYNC).`,
              ].map((note, idx) => (
                <text key={idx} x={1710} y={850 + idx * 46} fill={palette.text} fontSize={13.5}>
                  {note}
                </text>
              ))}

              {/* Title Block */}
              <rect x={1690} y={1270} width={640} height={355} fill="none" stroke={palette.border} strokeWidth={2.2} />
              <line x1={1690} y1={1345} x2={2330} y2={1345} stroke={palette.border} strokeWidth={1.4} />
              <line x1={1690} y1={1460} x2={2330} y2={1460} stroke={palette.border} strokeWidth={1.4} />
              <line x1={1690} y1={1545} x2={2330} y2={1545} stroke={palette.border} strokeWidth={1.4} />
              <text x={1710} y={1315} fill={palette.text} fontSize={17} fontWeight={700}>
                {vars.projectName.slice(0, 52)}
              </text>
              <text x={1710} y={1385} fill={palette.text} fontSize={18} fontWeight={700}>
                {meta.title}
              </text>
              <text x={1710} y={1420} fill={palette.dim} fontSize={14}>
                {meta.subtitle}
              </text>
              <text x={1710} y={1505} fill={palette.text} fontSize={14} fontFamily="monospace">
                DRG NO: {vars.drawingNoPrefix}/SH-{meta.sheetNumber}   |   {meta.scaleSummary}
              </text>
              <text x={1710} y={1590} fill={palette.text} fontSize={14} fontWeight={600}>
                M/S AAKLAN INFRA CONSULTANCY — PARAMETRIC BRIDGE CAD STUDIO (15-SHEET SUITE)
              </text>
            </g>
          </svg>
        </div>

        {/* Optional Split Reference Compare Panel showing the exact DXF-rendered PNG */}
        {showRefSplit && (
          <div className="w-1/2 h-full bg-white flex flex-col overflow-hidden">
            <div className="px-3 py-1 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-700 flex items-center justify-between">
              <span>Reference Sheet: Sh-{meta.sheetNumber} ({meta.shortLabel})</span>
              <a href={meta.refPdfPath} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">
                Open Full Vector PDF ↗
              </a>
            </div>
            <div className="flex-1 overflow-auto p-2 flex items-center justify-center bg-slate-50">
              <img
                src={meta.refImagePath}
                alt={`Reference drawing for ${meta.title}`}
                className="max-w-full max-h-full object-contain border border-slate-200 shadow-sm bg-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
