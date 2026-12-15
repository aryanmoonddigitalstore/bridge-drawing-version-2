import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Maximize2,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BridgeVariableValues,
  buildEvaluationScope,
  computeDeclarativeBridgeBbs,
  DeclarativeBridgeTemplate,
  evalParametricExpr,
  interpolateTemplateText,
} from '../../model/bridgeTemplates';
import {
  BLUEPRINT_CAD_PALETTE,
  CadPalette,
  DimHorizontal,
  DimVertical,
  PAPER_CAD_PALETTE,
  UnderlinedViewTitle,
} from './CadPrimitives';

interface DeclarativeBridgeCadSheetProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  template: DeclarativeBridgeTemplate;
  values: BridgeVariableValues;
  cadTheme: 'paper' | 'blueprint';
  onToggleCadTheme: () => void;
  selectedBarMark: string | null;
  hoveredBarMark: string | null;
  onSelectBarMark: (mark: string | null) => void;
  onHoverBarMark: (mark: string | null) => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  variablesOpen: boolean;
  onToggleVariables: () => void;
}

const SHEET_W = 2384;
const SHEET_H = 1684;

function formatCompactVarLabel(label: string): string {
  const withoutTrailingParen = label.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (withoutTrailingParen.length <= 24) return withoutTrailingParen;
  return `${withoutTrailingParen.slice(0, 23).trimEnd()}…`;
}

function splitTitleTwoLines(title: string, maxChars = 46): [string, string] {
  if (title.length <= maxChars) return [title, ''];
  const cut = title.lastIndexOf(' ', maxChars);
  const idx = cut > 16 ? cut : maxChars;
  return [title.slice(0, idx).trim(), title.slice(idx).trim().slice(0, maxChars + 6)];
}

export const DeclarativeBridgeCadSheet: React.FC<DeclarativeBridgeCadSheetProps> = ({
  svgRef,
  template,
  values,
  cadTheme,
  onToggleCadTheme,
  selectedBarMark,
  hoveredBarMark,
  onSelectBarMark,
  onHoverBarMark,
  showDimensions,
  onToggleDimensions,
  variablesOpen,
  onToggleVariables,
}) => {
  const palette: CadPalette = cadTheme === 'blueprint' ? BLUEPRINT_CAD_PALETTE : PAPER_CAD_PALETTE;
  const scope = useMemo(() => buildEvaluationScope(template, values), [template, values]);
  const bbsRows = useMemo(() => computeDeclarativeBridgeBbs(template, values), [template, values]);
  const totalSteelKg = useMemo(
    () => bbsRows.reduce((acc, r) => acc + r.totalWeightKg, 0),
    [bbsRows]
  );

  const [focusViewId, setFocusViewId] = useState<string>('full');
  const [zoom, setZoom] = useState<number>(1);
  const [camOffset, setCamOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    setFocusViewId('full');
    setZoom(1);
    setCamOffset({ x: 0, y: 0 });
  }, [template.id]);

  const focusRegions = useMemo(() => {
    const map: Record<string, { x: number; y: number; w: number; h: number }> = {
      full: { x: 0, y: 0, w: SHEET_W, h: SHEET_H },
      schedule: { x: 1680, y: 20, w: 690, h: 1640 },
    };
    for (const v of template.views) {
      const mw = evalParametricExpr(v.modelWidthMm, scope, 4000) * v.mmToSheetPx;
      const mh = evalParametricExpr(v.modelHeightMm, scope, 2500) * v.mmToSheetPx;
      map[v.id] = {
        x: Math.max(0, v.sheetX - 105),
        y: Math.max(0, v.sheetY - 105),
        w: Math.max(420, mw + 240),
        h: Math.max(360, mh + 250),
      };
    }
    return map;
  }, [template.views, scope]);

  const activeRegion = focusRegions[focusViewId] ?? focusRegions.full;
  const vbW = activeRegion.w / zoom;
  const vbH = activeRegion.h / zoom;
  const camCx = activeRegion.x + activeRegion.w * 0.5 + camOffset.x;
  const camCy = activeRegion.y + activeRegion.h * 0.5 + camOffset.y;
  const vbX = camCx - vbW * 0.5;
  const vbY = camCy - vbH * 0.5;
  const computedViewBox = `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const camStateRef = useRef({ zoom, camOffset, activeRegion });
  camStateRef.current = { zoom, camOffset, activeRegion };

  const dragRef = useRef<{
    panning: boolean;
    startClientX: number;
    startClientY: number;
    origOffsetX: number;
    origOffsetY: number;
    scaleX: number;
    scaleY: number;
  }>({
    panning: false,
    startClientX: 0,
    startClientY: 0,
    origOffsetX: 0,
    origOffsetY: 0,
    scaleX: 1,
    scaleY: 1,
  });

  const clientToSvgPoint = useCallback(
    (clientX: number, clientY: number) => {
      const svgEl = svgRef.current;
      if (!svgEl) return null;
      const ctm = svgEl.getScreenCTM();
      if (!ctm) return null;
      const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
      return {
        x: pt.x,
        y: pt.y,
        scaleX: Math.max(0.01, Math.abs(ctm.a)),
        scaleY: Math.max(0.01, Math.abs(ctm.d)),
      };
    },
    [svgRef]
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { zoom: curZoom, camOffset: curOffset, activeRegion: reg } = camStateRef.current;
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      const nextZoom = Math.min(12, Math.max(0.45, Number((curZoom * factor).toFixed(3))));
      if (Math.abs(nextZoom - curZoom) < 0.001) return;

      const svgPt = clientToSvgPoint(e.clientX, e.clientY);
      const baseCx = reg.x + reg.w * 0.5;
      const baseCy = reg.y + reg.h * 0.5;
      const curCx = baseCx + curOffset.x;
      const curCy = baseCy + curOffset.y;
      if (svgPt) {
        const ratio = curZoom / nextZoom;
        setCamOffset({
          x: svgPt.x - (svgPt.x - curCx) * ratio - baseCx,
          y: svgPt.y - (svgPt.y - curCy) * ratio - baseCy,
        });
      }
      setZoom(nextZoom);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [clientToSvgPoint]);

  const handleMouseDown: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    if (e.button === 1 || e.button === 2) e.preventDefault();
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    dragRef.current = {
      panning: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origOffsetX: camOffset.x,
      origOffsetY: camOffset.y,
      scaleX: pt ? pt.scaleX : 1,
      scaleY: pt ? pt.scaleY : 1,
    };
  };

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    const st = dragRef.current;
    if (!st.panning) return;
    setCamOffset({
      x: st.origOffsetX - (e.clientX - st.startClientX) / st.scaleX,
      y: st.origOffsetY - (e.clientY - st.startClientY) / st.scaleY,
    });
  };

  const stopPanning = () => {
    dragRef.current.panning = false;
  };

  const handleFocusRegion = (id: string) => {
    setFocusViewId(id);
    setZoom(1);
    setCamOffset({ x: 0, y: 0 });
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full bg-slate-100 border border-slate-200 rounded-md overflow-hidden">
      {/* CAD Viewport Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border-b border-slate-200 shrink-0">
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            aria-expanded={variablesOpen}
            onClick={onToggleVariables}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded transition-colors whitespace-nowrap shrink-0 ${
              variablesOpen
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {variablesOpen ? 'Hide Variables' : 'Input Variables'}
          </button>

          <div
            className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md overflow-x-auto max-w-full"
            role="group"
            aria-label="Sheet camera focus"
          >
            <button
              type="button"
              onClick={() => handleFocusRegion('full')}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                focusViewId === 'full'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Full A1 Sheet
            </button>
            {template.views.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => handleFocusRegion(v.id)}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  focusViewId === v.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                View {idx + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleFocusRegion('schedule')}
              className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                focusViewId === 'schedule'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Schedule &amp; Notes
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedBarMark && (
            <button
              type="button"
              onClick={() => onSelectBarMark(null)}
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Crosshair className="w-3.5 h-3.5" />
              Clear ({selectedBarMark})
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDimensions}
            className={`px-2 py-1 text-xs font-medium border rounded transition-colors whitespace-nowrap shrink-0 ${
              showDimensions
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Dimensions: {showDimensions ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onToggleCadTheme}
            className="px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Sheet: {cadTheme === 'paper' ? 'Drafting Paper' : 'Dark Blueprint'}
          </button>

          <div className="flex items-center border border-slate-300 rounded bg-white">
            <button
              type="button"
              aria-label="Zoom out CAD sheet"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z / 1.2).toFixed(2))))}
              className="p-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-slate-700 select-none">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in CAD sheet"
              onClick={() => setZoom((z) => Math.min(12, Number((z * 1.2).toFixed(2))))}
              className="p-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset zoom and pan"
              onClick={() => {
                setZoom(1);
                setCamOffset({ x: 0, y: 0 });
              }}
              className="p-1.5 text-slate-700 border-l border-slate-200 hover:bg-slate-100 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Pan/Zoom Interactive ISO A1 SVG Stage */}
      <div
        ref={viewportRef}
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopPanning}
        onMouseLeave={stopPanning}
        data-testid="declarative-cad-sheet-viewport"
        className="relative flex-1 min-h-0 w-full h-full overflow-hidden p-1.5 flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
      >
        <div className="cad-sheet-print-target w-full h-full shadow-xs border border-slate-300 bg-white flex items-center justify-center overflow-hidden">
          <svg
            ref={svgRef}
            xmlns="http://www.w3.org/2000/svg"
            viewBox={computedViewBox}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full block"
            role="img"
            aria-label={`${template.name} Parametric Multi-View 2D CAD Sheet`}
          >
            {/* Sheet Background & ISO A1 Double Border */}
            <rect x={0} y={0} width={SHEET_W} height={SHEET_H} fill={palette.bg} />
            <rect
              x={18}
              y={18}
              width={SHEET_W - 36}
              height={SHEET_H - 36}
              fill="none"
              stroke={palette.border}
              strokeWidth={1.1}
            />
            <rect
              x={26}
              y={26}
              width={SHEET_W - 52}
              height={SHEET_H - 52}
              fill="none"
              stroke={palette.border}
              strokeWidth={2.2}
            />

            {/* Render All Parametric 2D Bridge Views */}
            {template.views.map((view) => {
              const ox = view.sheetX;
              const oy = view.sheetY;
              const sc = view.mmToSheetPx;
              const modelW = evalParametricExpr(view.modelWidthMm, scope, 4000) * sc;
              const modelH = evalParametricExpr(view.modelHeightMm, scope, 2500) * sc;

              // Compute lowest Y across all primitives (callouts, dimensions, centerlines) so view title never collides
              let maxPrimBottomY = oy + modelH;
              for (const prim of view.primitives) {
                if (prim.kind === 'callout') {
                  const by = oy + evalParametricExpr(prim.bubbleY, scope) * sc + 16;
                  if (by > maxPrimBottomY) maxPrimBottomY = by;
                } else if (prim.kind === 'dimH') {
                  const dy = oy + evalParametricExpr(prim.y, scope) * sc + 10;
                  if (dy > maxPrimBottomY) maxPrimBottomY = dy;
                } else if (prim.kind === 'centerline') {
                  const cy2 = oy + evalParametricExpr(prim.y2, scope) * sc + 6;
                  if (cy2 > maxPrimBottomY) maxPrimBottomY = cy2;
                } else if (prim.kind === 'rect') {
                  const ry2 =
                    oy +
                    (evalParametricExpr(prim.y, scope) + evalParametricExpr(prim.h, scope)) * sc;
                  if (ry2 > maxPrimBottomY) maxPrimBottomY = ry2;
                }
              }
              const viewTitleY = Math.max(oy + modelH + 46, maxPrimBottomY + 28);

              return (
                <g key={view.id} data-view-id={view.id}>
                  {view.primitives.map((prim, pIdx) => {
                    if (prim.kind === 'rect') {
                      const rx = ox + evalParametricExpr(prim.x, scope) * sc;
                      const ry = oy + evalParametricExpr(prim.y, scope) * sc;
                      const rw = evalParametricExpr(prim.w, scope) * sc;
                      const rh = evalParametricExpr(prim.h, scope) * sc;
                      const isConcrete = prim.layer === 'concrete';
                      return (
                        <rect
                          key={pIdx}
                          x={rx}
                          y={ry}
                          width={Math.max(1, rw)}
                          height={Math.max(1, rh)}
                          fill={isConcrete && !prim.dashed ? palette.concreteFill : 'none'}
                          stroke={isConcrete ? palette.concrete : palette.rebar}
                          strokeWidth={isConcrete ? (prim.dashed ? 1.15 : 2.1) : 1.5}
                          strokeDasharray={prim.dashed ? '7 4' : undefined}
                        />
                      );
                    }

                    if (prim.kind === 'polygon') {
                      const pts = prim.points
                        .map(([px, py]) => {
                          const sx = ox + evalParametricExpr(px, scope) * sc;
                          const sy = oy + evalParametricExpr(py, scope) * sc;
                          return `${sx.toFixed(1)},${sy.toFixed(1)}`;
                        })
                        .join(' ');
                      return prim.closed ? (
                        <polygon
                          key={pIdx}
                          points={pts}
                          fill={palette.bg}
                          stroke={palette.concrete}
                          strokeWidth={2.0}
                          strokeDasharray={prim.dashed ? '7 4' : undefined}
                        />
                      ) : (
                        <polyline
                          key={pIdx}
                          points={pts}
                          fill="none"
                          stroke={palette.concrete}
                          strokeWidth={1.6}
                          strokeDasharray={prim.dashed ? '7 4' : undefined}
                        />
                      );
                    }

                    if (prim.kind === 'rebarLine') {
                      const isActive =
                        selectedBarMark === prim.barMark || hoveredBarMark === prim.barMark;
                      const stroke = isActive ? palette.highlight : palette.rebar;
                      const x1 = ox + evalParametricExpr(prim.x1, scope) * sc;
                      const y1 = oy + evalParametricExpr(prim.y1, scope) * sc;
                      const x2 = ox + evalParametricExpr(prim.x2, scope) * sc;
                      const y2 = oy + evalParametricExpr(prim.y2, scope) * sc;
                      const hsDy = evalParametricExpr(prim.hookStartDy, scope, 0) * sc;
                      const heDy = evalParametricExpr(prim.hookEndDy, scope, 0) * sc;
                      const hsDx = evalParametricExpr(prim.hookStartDx, scope, 0) * sc;
                      const heDx = evalParametricExpr(prim.hookEndDx, scope, 0) * sc;

                      const pathParts: string[] = [];
                      if (Math.abs(hsDx) > 0.2 || Math.abs(hsDy) > 0.2) {
                        pathParts.push(`M ${(x1 + hsDx).toFixed(1)} ${(y1 + hsDy).toFixed(1)}`);
                        pathParts.push(`L ${x1.toFixed(1)} ${y1.toFixed(1)}`);
                      } else {
                        pathParts.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)}`);
                      }
                      pathParts.push(`L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
                      if (Math.abs(heDx) > 0.2 || Math.abs(heDy) > 0.2) {
                        pathParts.push(`L ${(x2 + heDx).toFixed(1)} ${(y2 + heDy).toFixed(1)}`);
                      }

                      return (
                        <path
                          key={pIdx}
                          d={pathParts.join(' ')}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={isActive ? 2.7 : 1.75}
                          strokeDasharray={prim.dashed ? '6 3.5' : undefined}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBarMark(prim.barMark);
                          }}
                          onMouseEnter={() => onHoverBarMark(prim.barMark)}
                          onMouseLeave={() => onHoverBarMark(null)}
                        />
                      );
                    }

                    if (prim.kind === 'stirrupLoop') {
                      const isActive =
                        selectedBarMark === prim.barMark || hoveredBarMark === prim.barMark;
                      const stroke = isActive ? palette.highlight : palette.rebar;
                      const sx = ox + evalParametricExpr(prim.x, scope) * sc;
                      const sy = oy + evalParametricExpr(prim.y, scope) * sc;
                      const sw = evalParametricExpr(prim.w, scope) * sc;
                      const sh = evalParametricExpr(prim.h, scope) * sc;
                      return (
                        <rect
                          key={pIdx}
                          x={sx}
                          y={sy}
                          width={Math.max(2, sw)}
                          height={Math.max(2, sh)}
                          rx={2.5}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={isActive ? 2.5 : 1.55}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBarMark(prim.barMark);
                          }}
                          onMouseEnter={() => onHoverBarMark(prim.barMark)}
                          onMouseLeave={() => onHoverBarMark(null)}
                        />
                      );
                    }

                    if (prim.kind === 'rebarDotArray') {
                      const isActive =
                        selectedBarMark === prim.barMark || hoveredBarMark === prim.barMark;
                      const fill = isActive ? palette.highlight : palette.rebar;
                      const x1Mm = evalParametricExpr(prim.x1, scope);
                      const y1Mm = evalParametricExpr(prim.y1, scope);
                      const x2Mm = evalParametricExpr(prim.x2, scope);
                      const y2Mm = evalParametricExpr(prim.y2, scope);
                      const distMm = Math.hypot(x2Mm - x1Mm, y2Mm - y1Mm);
                      const count =
                        prim.count !== undefined
                          ? Math.max(2, Math.min(80, Math.round(evalParametricExpr(prim.count, scope, 4))))
                          : Math.max(
                              2,
                              Math.min(
                                80,
                                Math.floor(
                                  distMm / Math.max(40, evalParametricExpr(prim.spacing, scope, 150))
                                ) + 1
                              )
                            );
                      const rPx = Math.max(2.3, evalParametricExpr(prim.radiusMm, scope, 12) * sc);
                      const dots = [];
                      for (let i = 0; i < count; i++) {
                        const t = count === 1 ? 0.5 : i / (count - 1);
                        const cx = ox + (x1Mm + (x2Mm - x1Mm) * t) * sc;
                        const cy = oy + (y1Mm + (y2Mm - y1Mm) * t) * sc;
                        dots.push(
                          <circle
                            key={i}
                            cx={cx}
                            cy={cy}
                            r={isActive ? rPx + 0.9 : rPx}
                            fill={fill}
                          />
                        );
                      }
                      return (
                        <g
                          key={pIdx}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBarMark(prim.barMark);
                          }}
                          onMouseEnter={() => onHoverBarMark(prim.barMark)}
                          onMouseLeave={() => onHoverBarMark(null)}
                        >
                          {dots}
                        </g>
                      );
                    }

                    if (prim.kind === 'rebarLineArray') {
                      const isActive =
                        selectedBarMark === prim.barMark || hoveredBarMark === prim.barMark;
                      const stroke = isActive ? palette.highlight : palette.rebar;
                      const s0 = evalParametricExpr(prim.spanStart, scope);
                      const s1 = evalParametricExpr(prim.spanEnd, scope);
                      const step = Math.max(35, evalParametricExpr(prim.spacing, scope, 200));
                      const a0 = evalParametricExpr(prim.segStart, scope);
                      const a1 = evalParametricExpr(prim.segEnd, scope);
                      const steps = Math.min(90, Math.max(1, Math.floor(Math.abs(s1 - s0) / step)));
                      const segs = [];
                      for (let i = 0; i <= steps; i++) {
                        const pos = s0 + i * step;
                        if (pos > Math.max(s0, s1) + 1) break;
                        if (prim.axis === 'x') {
                          segs.push(
                            <line
                              key={i}
                              x1={ox + pos * sc}
                              y1={oy + a0 * sc}
                              x2={ox + pos * sc}
                              y2={oy + a1 * sc}
                              stroke={stroke}
                              strokeWidth={isActive ? 2.1 : 1.15}
                              strokeDasharray={prim.dashed ? '5 3' : undefined}
                            />
                          );
                        } else {
                          segs.push(
                            <line
                              key={i}
                              x1={ox + a0 * sc}
                              y1={oy + pos * sc}
                              x2={ox + a1 * sc}
                              y2={oy + pos * sc}
                              stroke={stroke}
                              strokeWidth={isActive ? 2.1 : 1.15}
                              strokeDasharray={prim.dashed ? '5 3' : undefined}
                            />
                          );
                        }
                      }
                      return (
                        <g
                          key={pIdx}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBarMark(prim.barMark);
                          }}
                          onMouseEnter={() => onHoverBarMark(prim.barMark)}
                          onMouseLeave={() => onHoverBarMark(null)}
                        >
                          {segs}
                        </g>
                      );
                    }

                    if (prim.kind === 'dimH') {
                      if (!showDimensions) return null;
                      const x1Mm = evalParametricExpr(prim.x1, scope);
                      const x2Mm = evalParametricExpr(prim.x2, scope);
                      const yMm = evalParametricExpr(prim.y, scope);
                      const valMm =
                        prim.labelExpr !== undefined
                          ? Math.round(evalParametricExpr(prim.labelExpr, scope))
                          : Math.round(Math.abs(x2Mm - x1Mm));
                      return (
                        <DimHorizontal
                          key={pIdx}
                          x1={ox + x1Mm * sc}
                          x2={ox + x2Mm * sc}
                          y={oy + yMm * sc}
                          extFromY1={
                            prim.extY1 !== undefined
                              ? oy + evalParametricExpr(prim.extY1, scope) * sc
                              : undefined
                          }
                          extFromY2={
                            prim.extY2 !== undefined
                              ? oy + evalParametricExpr(prim.extY2, scope) * sc
                              : undefined
                          }
                          label={`${prim.prefix ?? ''}${valMm}${prim.suffix ?? ''}`}
                          palette={palette}
                        />
                      );
                    }

                    if (prim.kind === 'dimV') {
                      if (!showDimensions) return null;
                      const xMm = evalParametricExpr(prim.x, scope);
                      const y1Mm = evalParametricExpr(prim.y1, scope);
                      const y2Mm = evalParametricExpr(prim.y2, scope);
                      const valMm =
                        prim.labelExpr !== undefined
                          ? Math.round(evalParametricExpr(prim.labelExpr, scope))
                          : Math.round(Math.abs(y2Mm - y1Mm));
                      return (
                        <DimVertical
                          key={pIdx}
                          x={ox + xMm * sc}
                          y1={oy + y1Mm * sc}
                          y2={oy + y2Mm * sc}
                          extFromX1={
                            prim.extX1 !== undefined
                              ? ox + evalParametricExpr(prim.extX1, scope) * sc
                              : undefined
                          }
                          extFromX2={
                            prim.extX2 !== undefined
                              ? ox + evalParametricExpr(prim.extX2, scope) * sc
                              : undefined
                          }
                          label={`${prim.prefix ?? ''}${valMm}${prim.suffix ?? ''}`}
                          palette={palette}
                        />
                      );
                    }

                    if (prim.kind === 'callout') {
                      const isActive =
                        selectedBarMark === prim.barMark || hoveredBarMark === prim.barMark;
                      const stroke = isActive ? palette.highlight : palette.text;
                      const fill = isActive ? palette.highlightFill : palette.calloutFill;
                      const tx = ox + evalParametricExpr(prim.targetX, scope) * sc;
                      const ty = oy + evalParametricExpr(prim.targetY, scope) * sc;
                      const bx = ox + evalParametricExpr(prim.bubbleX, scope) * sc;
                      const by = oy + evalParametricExpr(prim.bubbleY, scope) * sc;
                      const suffix = prim.suffixExpr
                        ? interpolateTemplateText(prim.suffixExpr, scope)
                        : '';
                      const r = 13.5;

                      return (
                        <g
                          key={pIdx}
                          className="cursor-pointer select-none"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBarMark(prim.barMark);
                          }}
                          onMouseEnter={() => onHoverBarMark(prim.barMark)}
                          onMouseLeave={() => onHoverBarMark(null)}
                        >
                          <line
                            x1={tx}
                            y1={ty}
                            x2={bx}
                            y2={by}
                            stroke={stroke}
                            strokeWidth={isActive ? 1.6 : 0.95}
                          />
                          <circle cx={tx} cy={ty} r={2.2} fill={stroke} />
                          <circle
                            cx={bx}
                            cy={by}
                            r={r}
                            fill={fill}
                            stroke={stroke}
                            strokeWidth={isActive ? 2.1 : 1.25}
                          />
                          <text
                            x={bx}
                            y={by + 3.6}
                            textAnchor="middle"
                            fill={stroke}
                            fontSize={prim.barMark.length >= 3 ? 8.8 : 10.2}
                            fontWeight={700}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {prim.barMark}
                          </text>
                          {suffix && (
                            <text
                              x={bx + r + 5}
                              y={by + 3.6}
                              textAnchor="start"
                              fill={stroke}
                              fontSize={10}
                              fontWeight={600}
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {suffix}
                            </text>
                          )}
                        </g>
                      );
                    }

                    if (prim.kind === 'centerline') {
                      const x1 = ox + evalParametricExpr(prim.x1, scope) * sc;
                      const y1 = oy + evalParametricExpr(prim.y1, scope) * sc;
                      const x2 = ox + evalParametricExpr(prim.x2, scope) * sc;
                      const y2 = oy + evalParametricExpr(prim.y2, scope) * sc;
                      return (
                        <g key={pIdx}>
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke={palette.dim}
                            strokeWidth={1.05}
                            strokeDasharray="14 4 3 4"
                          />
                          {prim.label && (
                            <text
                              x={x1}
                              y={y1 - 6}
                              textAnchor="middle"
                              fill={palette.mutedText}
                              fontSize={9.5}
                              fontWeight={600}
                              fontFamily="Plus Jakarta Sans, sans-serif"
                            >
                              {prim.label}
                            </text>
                          )}
                        </g>
                      );
                    }

                    if (prim.kind === 'noteText') {
                      const nx = ox + evalParametricExpr(prim.x, scope) * sc;
                      const ny = oy + evalParametricExpr(prim.y, scope) * sc;
                      return (
                        <text
                          key={pIdx}
                          x={nx}
                          y={ny}
                          fill={palette.text}
                          fontSize={10.5}
                          fontWeight={600}
                          fontFamily="Plus Jakarta Sans, sans-serif"
                        >
                          {interpolateTemplateText(prim.text, scope)}
                        </text>
                      );
                    }

                    return null;
                  })}

                  <UnderlinedViewTitle
                    cx={ox + modelW * 0.5}
                    y={viewTitleY}
                    lines={[view.title]}
                    subNote={view.subtitle}
                    scaleText={view.scaleLabel}
                    palette={palette}
                  />
                </g>
              );
            })}

            {/* Right-Hand Column: Schedule of Reinforcement, Engineering Notes & Title Block */}
            <g transform="translate(1705, 58)">
              <text
                x={0}
                y={0}
                fill={palette.text}
                fontSize={14}
                fontWeight={700}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                SCHEDULE OF BRIDGE REINFORCEMENT
              </text>
              <line x1={0} y1={4} x2={290} y2={4} stroke={palette.text} strokeWidth={1.2} />

              {/* Table Header */}
              <rect
                x={0}
                y={16}
                width={635}
                height={26}
                fill={palette.concreteFill}
                stroke={palette.border}
                strokeWidth={1.1}
              />
              <text x={10} y={33} fill={palette.text} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                MARK
              </text>
              <text x={65} y={33} fill={palette.text} fontSize={10} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                MEMBER / BAR LOCATION
              </text>
              <text x={305} y={33} fill={palette.text} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                DIA &amp; SPACING
              </text>
              <text x={445} y={33} fill={palette.text} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                NOS
              </text>
              <text x={500} y={33} fill={palette.text} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                LEN(mm)
              </text>
              <text x={575} y={33} fill={palette.text} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                WT(kg)
              </text>

              {bbsRows.map((row, idx) => {
                const ry = 42 + idx * 26;
                const isSelected = selectedBarMark === row.barMark || hoveredBarMark === row.barMark;
                return (
                  <g
                    key={row.barMark}
                    className="cursor-pointer"
                    onClick={() => onSelectBarMark(row.barMark)}
                    onMouseEnter={() => onHoverBarMark(row.barMark)}
                    onMouseLeave={() => onHoverBarMark(null)}
                  >
                    <rect
                      x={0}
                      y={ry}
                      width={635}
                      height={26}
                      fill={isSelected ? palette.highlightFill : palette.bg}
                      stroke={palette.border}
                      strokeWidth={0.85}
                    />
                    <text
                      x={10}
                      y={ry + 17}
                      fill={isSelected ? palette.highlight : palette.text}
                      fontSize={10}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      ({row.barMark})
                    </text>
                    <text
                      x={65}
                      y={ry + 17}
                      fill={palette.text}
                      fontSize={9.8}
                      fontWeight={500}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {row.description.slice(0, 35)}
                    </text>
                    <text
                      x={305}
                      y={ry + 17}
                      fill={palette.text}
                      fontSize={9.8}
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.spacingOrCountLabel}
                    </text>
                    <text
                      x={445}
                      y={ry + 17}
                      fill={palette.text}
                      fontSize={9.8}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.barsTotal}
                    </text>
                    <text
                      x={500}
                      y={ry + 17}
                      fill={palette.text}
                      fontSize={9.8}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.cuttingLengthMm}
                    </text>
                    <text
                      x={575}
                      y={ry + 17}
                      fill={palette.text}
                      fontSize={9.8}
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.totalWeightKg.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Total Steel Row */}
              <rect
                x={0}
                y={42 + bbsRows.length * 26}
                width={635}
                height={28}
                fill={palette.concreteFill}
                stroke={palette.border}
                strokeWidth={1.1}
              />
              <text
                x={12}
                y={60 + bbsRows.length * 26}
                fill={palette.text}
                fontSize={10.5}
                fontWeight={700}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                TOTAL ESTIMATED HYSD REINFORCEMENT WEIGHT
              </text>
              <text
                x={545}
                y={60 + bbsRows.length * 26}
                fill={palette.text}
                fontSize={11}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
              >
                {totalSteelKg.toFixed(1)} kg
              </text>

              {/* General Engineering Notes */}
              <g transform={`translate(0, ${102 + bbsRows.length * 26})`}>
                <text
                  x={0}
                  y={0}
                  fill={palette.text}
                  fontSize={13}
                  fontWeight={700}
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  GENERAL NOTES:-
                </text>
                <line x1={0} y1={4} x2={125} y2={4} stroke={palette.text} strokeWidth={1.1} />
                {template.sheetMeta.notes.map((note, nIdx) => (
                  <text
                    key={nIdx}
                    x={0}
                    y={26 + nIdx * 21}
                    fill={palette.text}
                    fontSize={9.8}
                    fontWeight={500}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {interpolateTemplateText(note, scope)}
                  </text>
                ))}
              </g>

              {/* Parametric Input Variable Snapshot Box */}
              <g transform="translate(0, 1180)">
                <rect
                  x={0}
                  y={0}
                  width={635}
                  height={185}
                  fill="none"
                  stroke={palette.border}
                  strokeWidth={1.1}
                />
                <text
                  x={14}
                  y={22}
                  fill={palette.text}
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  ACTIVE PARAMETRIC DESIGN VARIABLES (LIVE BOUND)
                </text>
                <line x1={0} y1={30} x2={635} y2={30} stroke={palette.border} strokeWidth={0.85} />
                {template.variables.slice(0, 10).map((v, idx) => {
                  const col = idx % 2;
                  const row = Math.floor(idx / 2);
                  const vx = 14 + col * 312;
                  const vy = 52 + row * 26;
                  return (
                    <text
                      key={v.key}
                      x={vx}
                      y={vy}
                      fill={palette.mutedText}
                      fontSize={9.6}
                      fontWeight={600}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {formatCompactVarLabel(v.label)}: {scope[v.key] ?? v.defaultValue} {v.unit}
                    </text>
                  );
                })}
              </g>

              {/* ISO A1 Engineering Title Block */}
              <g transform="translate(0, 1385)">
                <rect
                  x={0}
                  y={0}
                  width={635}
                  height={205}
                  fill={palette.concreteFill}
                  stroke={palette.border}
                  strokeWidth={1.8}
                />
                <line x1={0} y1={52} x2={635} y2={52} stroke={palette.border} strokeWidth={1.0} />
                <line x1={0} y1={115} x2={635} y2={115} stroke={palette.border} strokeWidth={1.0} />
                <line x1={0} y1={160} x2={635} y2={160} stroke={palette.border} strokeWidth={1.0} />
                <line x1={320} y1={115} x2={320} y2={205} stroke={palette.border} strokeWidth={1.0} />

                <text x={16} y={24} fill={palette.mutedText} fontSize={9.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
                  BRIDGE CAD STUDIO · PARAMETRIC MULTI-VIEW 2D TEMPLATE
                </text>
                <text x={16} y={42} fill={palette.text} fontSize={11.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                  {template.name.toUpperCase()}
                </text>

                <text x={16} y={70} fill={palette.mutedText} fontSize={9} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
                  DRAWING TITLE
                </text>
                {(() => {
                  const [line1, line2] = splitTitleTwoLines(template.sheetMeta.projectTitle, 54);
                  return (
                    <>
                      <text x={16} y={88} fill={palette.text} fontSize={10.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                        {line1}
                      </text>
                      {line2 && (
                        <text x={16} y={104} fill={palette.text} fontSize={10.8} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                          {line2}
                        </text>
                      )}
                    </>
                  );
                })()}

                <text x={16} y={134} fill={palette.mutedText} fontSize={9} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
                  CONCRETE &amp; STEEL GRADE
                </text>
                <text x={16} y={151} fill={palette.text} fontSize={10.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {template.sheetMeta.concreteGrade} · {template.sheetMeta.steelGrade}
                </text>

                <text x={334} y={134} fill={palette.mutedText} fontSize={9} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
                  DESIGN CODE
                </text>
                <text x={334} y={151} fill={palette.text} fontSize={10.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {template.codeStandard}
                </text>

                <text x={16} y={178} fill={palette.mutedText} fontSize={9} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
                  DRAWING NO.
                </text>
                <text x={16} y={196} fill={palette.text} fontSize={11.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {template.sheetMeta.drawingNo}
                </text>

                <text x={334} y={178} fill={palette.mutedText} fontSize={9} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif">
                  AUTOCAD COMMAND
                </text>
                <text x={334} y={196} fill={palette.text} fontSize={11.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {template.lispCommand} (.LSP)
                </text>
              </g>
            </g>
          </svg>
        </div>

        <div className="no-print pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 bg-slate-900/80 text-white text-[11px] font-medium rounded shadow-xs">
          Right-drag (or Left-drag) to pan · Mouse wheel to zoom · Click any bar or callout to highlight &amp; inspect
        </div>
      </div>
    </div>
  );
};
