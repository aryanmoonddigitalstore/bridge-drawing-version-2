import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Maximize2,
  MessageSquareDiff,
  MousePointer2,
  SlidersHorizontal,
  SquareDashedMousePointer,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CropRect } from '../../model/cropComparison';
import { computeDynamicSheetLayout } from '../../model/girderGeometry';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import { NormalizedSheetCamera } from './BridgeSuiteCadSheet';
import {
  BLUEPRINT_CAD_PALETTE,
  PAPER_CAD_PALETTE,
} from './CadPrimitives';
import { GirderSheetArtwork } from './GirderSheetArtwork';

export type SheetFocusRegion = 'full' | 'elevation' | 'sections' | 'mesh' | 'schedule';

interface GirderCadSheetProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  params: GirderDrawingParams;
  cadTheme: 'paper' | 'blueprint';
  onToggleCadTheme: () => void;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId | null) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  variablesOpen?: boolean;
  onToggleVariables?: () => void;
  activeCrop?: CropRect | null;
  onCropSelected?: (rect: CropRect, detectedBars: BarMarkId[]) => void;
  onClearCrop?: () => void;
  comparePanelOpen?: boolean;
  onToggleComparePanel?: () => void;
  savedNotesCount?: number;
  externalCamera?: NormalizedSheetCamera | null;
  onCameraChange?: (cam: NormalizedSheetCamera) => void;
}

export const GirderCadSheet: React.FC<GirderCadSheetProps> = ({
  svgRef,
  params,
  cadTheme,
  onToggleCadTheme,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
  showDimensions,
  onToggleDimensions,
  variablesOpen,
  onToggleVariables,
  activeCrop = null,
  onCropSelected,
  onClearCrop,
  comparePanelOpen = false,
  onToggleComparePanel,
  savedNotesCount = 0,
  externalCamera = null,
  onCameraChange,
}) => {
  const palette = cadTheme === 'blueprint' ? BLUEPRINT_CAD_PALETTE : PAPER_CAD_PALETTE;
  const layout = computeDynamicSheetLayout(params);

  const regionBounds: Record<SheetFocusRegion, CropRect> = {
    full: { x: 0, y: 0, w: layout.sheetWidth, h: layout.sheetHeight },
    elevation: {
      x: 60,
      y: 35,
      w: Math.max(1015, layout.xElevEnd - 15),
      h: Math.max(1040, layout.yMeshOrigin - 95),
    },
    sections: {
      x: Math.max(1060, layout.xElevEnd + 35),
      y: 40,
      w: Math.max(680, layout.xScheduleOrigin - (layout.xElevEnd + 55)),
      h: Math.max(1185, layout.yTitleBlockTop - 280),
    },
    mesh: {
      x: 165,
      y: layout.yMeshOrigin - 85,
      w: 440,
      h: Math.max(410, layout.yTitleBlockTop - layout.yMeshOrigin + 65),
    },
    schedule: {
      x: layout.xScheduleOrigin - 35,
      y: 35,
      w: 605,
      h: Math.max(1485, layout.yTitleBlockTop - 35),
    },
  };

  const [focusRegion, setFocusRegion] = useState<SheetFocusRegion>('full');
  const [zoom, setZoom] = useState<number>(1);
  // Camera offset in SVG sheet units relative to the selected focusRegion center
  const [camOffset, setCamOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [interactionMode, setInteractionMode] = useState<'pan' | 'select'>('pan');
  const [draftMarquee, setDraftMarquee] = useState<CropRect | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const camStateRef = useRef({ zoom, camOffset, focusRegion, regionBounds });
  camStateRef.current = { zoom, camOffset, focusRegion, regionBounds };

  const dragRef = useRef<{
    kind: 'none' | 'pan' | 'marquee';
    startClientX: number;
    startClientY: number;
    origOffsetX: number;
    origOffsetY: number;
    ctmScaleX: number;
    ctmScaleY: number;
    startSvgX: number;
    startSvgY: number;
  }>({
    kind: 'none',
    startClientX: 0,
    startClientY: 0,
    origOffsetX: 0,
    origOffsetY: 0,
    ctmScaleX: 1,
    ctmScaleY: 1,
    startSvgX: 0,
    startSvgY: 0,
  });

  const baseBounds = regionBounds[focusRegion];
  const vbW = baseBounds.w / zoom;
  const vbH = baseBounds.h / zoom;
  const camCx = baseBounds.x + baseBounds.w * 0.5 + camOffset.x;
  const camCy = baseBounds.y + baseBounds.h * 0.5 + camOffset.y;
  const vbX = camCx - vbW * 0.5;
  const vbY = camCy - vbH * 0.5;
  const computedViewBox = `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;

  const onCameraChangeRef = useRef(onCameraChange);
  onCameraChangeRef.current = onCameraChange;

  const emitSheetCamera = useCallback(
    (region: SheetFocusRegion, nextZoom: number, nextOffset: { x: number; y: number }, crop: CropRect | null = activeCrop) => {
      const b = regionBounds[region];
      const effZoom = Math.min(12.0, Math.max(0.45, (layout.sheetWidth / b.w) * nextZoom));
      const cx = b.x + b.w * 0.5 + nextOffset.x;
      const cy = b.y + b.h * 0.5 + nextOffset.y;
      onCameraChangeRef.current?.({
        zoom: Number(effZoom.toFixed(3)),
        normOffsetX: cx / layout.sheetWidth - 0.5,
        normOffsetY: cy / layout.sheetHeight - 0.5,
        normCrop: crop
          ? {
              x: crop.x / layout.sheetWidth,
              y: crop.y / layout.sheetHeight,
              w: crop.w / layout.sheetWidth,
              h: crop.h / layout.sheetHeight,
            }
          : null,
      });
    },
    [activeCrop, layout.sheetHeight, layout.sheetWidth, regionBounds]
  );

  useEffect(() => {
    if (!externalCamera) return;
    const targetOffX = externalCamera.normOffsetX * layout.sheetWidth;
    const targetOffY = externalCamera.normOffsetY * layout.sheetHeight;
    const cur = camStateRef.current;
    if (
      cur.focusRegion !== 'full' ||
      Math.abs(cur.zoom - externalCamera.zoom) > 0.003 ||
      Math.abs(cur.camOffset.x - targetOffX) > 0.5 ||
      Math.abs(cur.camOffset.y - targetOffY) > 0.5
    ) {
      setFocusRegion('full');
      setZoom(externalCamera.zoom);
      setCamOffset({ x: targetOffX, y: targetOffY });
    }
  }, [externalCamera, layout.sheetHeight, layout.sheetWidth]);

  const clientToSvgPoint = useCallback(
    (clientX: number, clientY: number): { x: number; y: number; scaleX: number; scaleY: number } | null => {
      const svgEl = svgRef.current;
      if (!svgEl) return null;
      const ctm = svgEl.getScreenCTM();
      if (!ctm) return null;
      const inv = ctm.inverse();
      const pt = new DOMPoint(clientX, clientY).matrixTransform(inv);
      return {
        x: pt.x,
        y: pt.y,
        scaleX: Math.max(0.01, Math.abs(ctm.a)),
        scaleY: Math.max(0.01, Math.abs(ctm.d)),
      };
    },
    [svgRef]
  );

  // Direct Mouse Wheel Zoom (no Ctrl key required) anchored smoothly at cursor position
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { zoom: curZoom, camOffset: curOffset, focusRegion: curRegion, regionBounds: curRegions } =
        camStateRef.current;
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      const nextZoom = Math.min(12.0, Math.max(0.45, Number((curZoom * factor).toFixed(3))));
      if (Math.abs(nextZoom - curZoom) < 0.001) return;

      const svgPt = clientToSvgPoint(e.clientX, e.clientY);
      const b = curRegions[curRegion];
      const baseCx = b.x + b.w * 0.5;
      const baseCy = b.y + b.h * 0.5;
      const curCx = baseCx + curOffset.x;
      const curCy = baseCy + curOffset.y;

      let nextOff = curOffset;
      if (svgPt) {
        const ratio = curZoom / nextZoom;
        const nextCx = svgPt.x - (svgPt.x - curCx) * ratio;
        const nextCy = svgPt.y - (svgPt.y - curCy) * ratio;
        nextOff = { x: nextCx - baseCx, y: nextCy - baseCy };
        setCamOffset(nextOff);
      }
      setZoom(nextZoom);
      emitSheetCamera(curRegion, nextZoom, nextOff);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [clientToSvgPoint, emitSheetCamera]);

  const handleResetView = (region: SheetFocusRegion = 'full') => {
    setFocusRegion(region);
    setZoom(1);
    setCamOffset({ x: 0, y: 0 });
    emitSheetCamera(region, 1, { x: 0, y: 0 });
  };

  const detectBarsInRect = useCallback(
    (rect: CropRect): BarMarkId[] => {
      const svgEl = svgRef.current;
      if (!svgEl) return [];
      const pad = 14;
      const x0 = rect.x - pad;
      const y0 = rect.y - pad;
      const x1 = rect.x + rect.w + pad;
      const y1 = rect.y + rect.h + pad;

      const found = new Set<BarMarkId>();
      const nodes = svgEl.querySelectorAll('g[data-bar-mark]');
      nodes.forEach((node) => {
        const mark = node.getAttribute('data-bar-mark') as BarMarkId | null;
        if (!mark) return;
        const circle = node.querySelector('circle');
        if (circle) {
          const cx = Number(circle.getAttribute('cx'));
          const cy = Number(circle.getAttribute('cy'));
          // Check if inside a translated group (such as CrossSectionViews <g transform="translate(cx, topY)">)
          let tx = 0;
          let ty = 0;
          let cur: Element | null = node.parentElement;
          while (cur && cur !== svgEl) {
            const tr = cur.getAttribute('transform');
            if (tr) {
              const m = tr.match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/);
              if (m) {
                tx += Number(m[1]);
                ty += Number(m[2]);
              }
            }
            cur = cur.parentElement;
          }
          const absX = cx + tx;
          const absY = cy + ty;
          if (absX >= x0 && absX <= x1 && absY >= y0 && absY <= y1) {
            found.add(mark);
          }
        }
      });
      return Array.from(found);
    },
    [svgRef]
  );

  const handleMouseDown: React.MouseEventHandler<HTMLDivElement> = (e) => {
    // Right mouse button (2) or middle mouse button (1) ALWAYS pans the drawing sheet
    const isRightOrMiddle = e.button === 2 || e.button === 1;
    const isLeft = e.button === 0;
    if (!isRightOrMiddle && !isLeft) return;

    const svgPt = clientToSvgPoint(e.clientX, e.clientY);
    const scaleX = svgPt ? svgPt.scaleX : 1;
    const scaleY = svgPt ? svgPt.scaleY : 1;

    if (isLeft && interactionMode === 'select' && svgPt) {
      e.preventDefault();
      dragRef.current = {
        kind: 'marquee',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origOffsetX: camOffset.x,
        origOffsetY: camOffset.y,
        ctmScaleX: scaleX,
        ctmScaleY: scaleY,
        startSvgX: svgPt.x,
        startSvgY: svgPt.y,
      };
      setDraftMarquee({ x: svgPt.x, y: svgPt.y, w: 0, h: 0 });
      return;
    }

    // Right-mouse drag (always) or Left-mouse drag (in pan mode)
    if (isRightOrMiddle) {
      e.preventDefault();
    }
    dragRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origOffsetX: camOffset.x,
      origOffsetY: camOffset.y,
      ctmScaleX: scaleX,
      ctmScaleY: scaleY,
      startSvgX: svgPt ? svgPt.x : 0,
      startSvgY: svgPt ? svgPt.y : 0,
    };
  };

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    const st = dragRef.current;
    if (st.kind === 'none') return;

    if (st.kind === 'pan') {
      const dxPx = e.clientX - st.startClientX;
      const dyPx = e.clientY - st.startClientY;
      const nextOff = {
        x: st.origOffsetX - dxPx / st.ctmScaleX,
        y: st.origOffsetY - dyPx / st.ctmScaleY,
      };
      setCamOffset(nextOff);
      emitSheetCamera(camStateRef.current.focusRegion, camStateRef.current.zoom, nextOff);
      return;
    }

    if (st.kind === 'marquee') {
      const svgPt = clientToSvgPoint(e.clientX, e.clientY);
      if (!svgPt) return;
      const x = Math.min(st.startSvgX, svgPt.x);
      const y = Math.min(st.startSvgY, svgPt.y);
      const w = Math.abs(svgPt.x - st.startSvgX);
      const h = Math.abs(svgPt.y - st.startSvgY);
      setDraftMarquee({ x, y, w, h });
    }
  };

  const finishInteraction = () => {
    const st = dragRef.current;
    if (st.kind === 'marquee' && draftMarquee) {
      if (draftMarquee.w >= 16 && draftMarquee.h >= 16 && onCropSelected) {
        const bars = detectBarsInRect(draftMarquee);
        onCropSelected(draftMarquee, bars);
        const fitZoom = Math.min(
          12.0,
          Math.max(1.0, Number((Math.min(layout.sheetWidth / draftMarquee.w, layout.sheetHeight / draftMarquee.h) * 0.88).toFixed(3)))
        );
        const nextOff = {
          x: draftMarquee.x + draftMarquee.w * 0.5 - layout.sheetWidth * 0.5,
          y: draftMarquee.y + draftMarquee.h * 0.5 - layout.sheetHeight * 0.5,
        };
        setFocusRegion('full');
        setZoom(fitZoom);
        setCamOffset(nextOff);
        emitSheetCamera('full', fitZoom, nextOff, draftMarquee);
      }
      setDraftMarquee(null);
    }
    dragRef.current.kind = 'none';
  };

  const displayedMarquee = draftMarquee ?? activeCrop;

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full bg-slate-100 border border-slate-200 rounded-md overflow-hidden">
      {/* CAD Viewport Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border-b border-slate-200 shrink-0">
        {/* Left Zone: Input Variables Drawer Toggle + Region Quick Focus */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {onToggleVariables && (
            <button
              type="button"
              aria-expanded={Boolean(variablesOpen)}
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
          )}

          <div
            className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md overflow-x-auto max-w-full"
            role="group"
            aria-label="Sheet camera focus"
          >
            {(
              [
                { id: 'full', label: 'Full A1 Sheet' },
                { id: 'elevation', label: 'Elevation & Plans' },
                { id: 'sections', label: 'Sections A–D' },
                { id: 'mesh', label: "Mesh 'm1'" },
                { id: 'schedule', label: 'Schedule & Notes' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleResetView(item.id)}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  focusRegion === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Zone: Select Area / Pan Mode, Compare Box, Zoom & Sheet Controls */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {onCropSelected && (
            <div
              className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200"
              role="group"
              aria-label="Pointer interaction mode"
            >
              <button
                type="button"
                aria-pressed={interactionMode === 'pan'}
                onClick={() => setInteractionMode('pan')}
                className={`flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  interactionMode === 'pan'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                Pan / Inspect
              </button>
              <button
                type="button"
                aria-pressed={interactionMode === 'select'}
                onClick={() => setInteractionMode('select')}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  interactionMode === 'select'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <SquareDashedMousePointer className="w-3.5 h-3.5" />
                Select Area
              </button>
            </div>
          )}

          {activeCrop && onClearCrop && (
            <button
              type="button"
              onClick={onClearCrop}
              className="px-2 py-1 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              Clear Area
            </button>
          )}

          {onToggleComparePanel && (
            <button
              type="button"
              aria-pressed={comparePanelOpen}
              onClick={onToggleComparePanel}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded transition-colors whitespace-nowrap shrink-0 ${
                comparePanelOpen
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <MessageSquareDiff className="w-3.5 h-3.5" />
              Compare &amp; Message
              {savedNotesCount > 0 ? ` (${savedNotesCount})` : ''}
            </button>
          )}

          {selectedBar && (
            <button
              type="button"
              onClick={() => onSelectBar(null)}
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Crosshair className="w-3.5 h-3.5" />
              Clear ({selectedBar})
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
              onClick={() => {
                const nextZ = Math.max(0.45, Number((zoom / 1.2).toFixed(2)));
                setZoom(nextZ);
                emitSheetCamera(focusRegion, nextZ, camOffset);
              }}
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
              onClick={() => {
                const nextZ = Math.min(12.0, Number((zoom * 1.2).toFixed(2)));
                setZoom(nextZ);
                emitSheetCamera(focusRegion, nextZ, camOffset);
              }}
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
                emitSheetCamera(focusRegion, 1, { x: 0, y: 0 });
              }}
              className="p-1.5 text-slate-700 border-l border-slate-200 hover:bg-slate-100 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Wide Interactive Vector Pan/Zoom/Select SVG Stage */}
      <div
        ref={viewportRef}
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={finishInteraction}
        onMouseLeave={finishInteraction}
        data-testid="cad-sheet-viewport"
        className={`relative flex-1 min-h-0 w-full h-full overflow-hidden p-1.5 flex items-center justify-center select-none ${
          interactionMode === 'select'
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        <div className="cad-sheet-print-target w-full h-full shadow-xs border border-slate-300 bg-white flex items-center justify-center overflow-hidden">
          <svg
            ref={svgRef}
            xmlns="http://www.w3.org/2000/svg"
            viewBox={computedViewBox}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full block"
            role="img"
            aria-label="Parametric Reinforcement Details of Longitudinal L-Girder CAD Sheet"
          >
            <GirderSheetArtwork
              params={params}
              palette={palette}
              selectedBar={selectedBar}
              hoveredBar={hoveredBar}
              onSelectBar={onSelectBar}
              onHoverBar={onHoverBar}
              showDimensions={showDimensions}
            />

            {/* Selected / Active Crop Area Marquee */}
            {displayedMarquee && displayedMarquee.w > 2 && displayedMarquee.h > 2 && (
              <g data-crop-marquee="true" pointerEvents="none">
                <rect
                  x={displayedMarquee.x}
                  y={displayedMarquee.y}
                  width={displayedMarquee.w}
                  height={displayedMarquee.h}
                  fill="rgba(37, 99, 235, 0.10)"
                  stroke="#2563EB"
                  strokeWidth={Math.max(1.5, 2.2 / zoom)}
                  strokeDasharray={`${Math.max(4, 7 / zoom)} ${Math.max(2.5, 4.5 / zoom)}`}
                />
                {/* Corner handles */}
                {[
                  [displayedMarquee.x, displayedMarquee.y],
                  [displayedMarquee.x + displayedMarquee.w, displayedMarquee.y],
                  [displayedMarquee.x, displayedMarquee.y + displayedMarquee.h],
                  [
                    displayedMarquee.x + displayedMarquee.w,
                    displayedMarquee.y + displayedMarquee.h,
                  ],
                ].map(([hx, hy], idx) => {
                  const hs = Math.max(3, 5.5 / zoom);
                  return (
                    <rect
                      key={idx}
                      x={hx - hs * 0.5}
                      y={hy - hs * 0.5}
                      width={hs}
                      height={hs}
                      fill="#FFFFFF"
                      stroke="#1D4ED8"
                      strokeWidth={Math.max(1, 1.4 / zoom)}
                    />
                  );
                })}
              </g>
            )}
          </svg>
        </div>

        {/* Floating Subtle Mouse Hint Pill at Bottom-Left */}
        <div className="no-print pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 bg-slate-900/80 text-white text-[11px] font-medium rounded shadow-xs">
          {interactionMode === 'select'
            ? 'Select Area ON: Left-drag to crop & compare with PDF · Right-drag to pan · Wheel to zoom'
            : 'Right-drag (or Left-drag) to pan · Mouse wheel to zoom · Click "Select Area" to compare crop with PDF'}
        </div>
      </div>
    </div>
  );
};
