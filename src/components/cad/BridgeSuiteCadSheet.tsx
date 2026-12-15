import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  MousePointer2,
  SlidersHorizontal,
  SquareDashedMousePointer,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BRIDGE_SHEETS_CATALOG,
  BridgeProjectSuite,
  BridgeSheetId,
} from '../../model/bridgeSuiteParams';
import { CropRect } from '../../model/cropComparison';
import { TitleBlockConfig } from '../../model/girderParams';
import {
  BLUEPRINT_CAD_PALETTE,
  PAPER_CAD_PALETTE,
} from './CadPrimitives';
import {
  LongitudinalGirderDimSvg,
  SuperstructureDimSh1Svg,
  SuperstructureDimSh2Svg,
} from './sheets/DimensionSheetsSvg';
import {
  BearingForceSvg,
  CableProfileSh1Svg,
  EndBlockSh2Svg,
} from './sheets/PrestressBearingSheetsSvg';
import {
  DeckSlabReinfSvg,
  EndCrossGirderReinfSvg,
  IntCrossGirderReinfSvg,
} from './sheets/ReinforcementSheetsSvg';
import { SUITE_SHEET_H, SUITE_SHEET_W } from './sheets/SuiteSharedSvg';

export interface NormalizedSheetCamera {
  zoom: number;
  normOffsetX: number;
  normOffsetY: number;
  normCrop?: CropRect | null;
}

interface BridgeSuiteCadSheetProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  sheetId: BridgeSheetId;
  suite: BridgeProjectSuite;
  titleBlock: TitleBlockConfig;
  cadTheme: 'paper' | 'blueprint';
  onToggleCadTheme: () => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  variablesOpen?: boolean;
  onToggleVariables?: () => void;
  selectedMark: string | null;
  hoveredMark: string | null;
  onSelectMark: (mark: string | null) => void;
  onHoverMark: (mark: string | null) => void;
  externalCamera?: NormalizedSheetCamera | null;
  onCameraChange?: (cam: NormalizedSheetCamera) => void;
}

export const BridgeSuiteCadSheet: React.FC<BridgeSuiteCadSheetProps> = ({
  svgRef,
  sheetId,
  suite,
  titleBlock,
  cadTheme,
  onToggleCadTheme,
  showDimensions,
  onToggleDimensions,
  variablesOpen = false,
  onToggleVariables,
  selectedMark,
  hoveredMark,
  onSelectMark,
  onHoverMark,
  externalCamera = null,
  onCameraChange,
}) => {
  const palette = cadTheme === 'blueprint' ? BLUEPRINT_CAD_PALETTE : PAPER_CAD_PALETTE;
  const meta = BRIDGE_SHEETS_CATALOG.find((s) => s.id === sheetId) ?? BRIDGE_SHEETS_CATALOG[0];

  const [zoom, setZoom] = useState<number>(1);
  const [camOffset, setCamOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [interactionMode, setInteractionMode] = useState<'pan' | 'subcrop'>('pan');
  const [draftCrop, setDraftCrop] = useState<CropRect | null>(null);
  const [subCropRect, setSubCropRect] = useState<CropRect | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef({ zoom, camOffset, subCropRect });
  camRef.current = { zoom, camOffset, subCropRect };
  const onCameraChangeRef = useRef(onCameraChange);
  onCameraChangeRef.current = onCameraChange;

  const emitCamera = useCallback(
    (nextZoom: number, nextOff: { x: number; y: number }, nextCrop: CropRect | null) => {
      onCameraChangeRef.current?.({
        zoom: nextZoom,
        normOffsetX: nextOff.x / SUITE_SHEET_W,
        normOffsetY: nextOff.y / SUITE_SHEET_H,
        normCrop: nextCrop
          ? {
              x: nextCrop.x / SUITE_SHEET_W,
              y: nextCrop.y / SUITE_SHEET_H,
              w: nextCrop.w / SUITE_SHEET_W,
              h: nextCrop.h / SUITE_SHEET_H,
            }
          : null,
      });
    },
    []
  );

  // Sync from externalCamera when driven by Reference PDF panel or Sub-Crop Preset buttons
  useEffect(() => {
    if (!externalCamera) return;
    const extOffX = externalCamera.normOffsetX * SUITE_SHEET_W;
    const extOffY = externalCamera.normOffsetY * SUITE_SHEET_H;
    const cur = camRef.current;
    if (
      Math.abs(cur.zoom - externalCamera.zoom) > 0.002 ||
      Math.abs(cur.camOffset.x - extOffX) > 0.5 ||
      Math.abs(cur.camOffset.y - extOffY) > 0.5
    ) {
      setZoom(externalCamera.zoom);
      setCamOffset({ x: extOffX, y: extOffY });
    }
    if (externalCamera.normCrop !== undefined) {
      setSubCropRect(
        externalCamera.normCrop
          ? {
              x: externalCamera.normCrop.x * SUITE_SHEET_W,
              y: externalCamera.normCrop.y * SUITE_SHEET_H,
              w: externalCamera.normCrop.w * SUITE_SHEET_W,
              h: externalCamera.normCrop.h * SUITE_SHEET_H,
            }
          : null
      );
    }
  }, [externalCamera]);

  const dragRef = useRef<{
    kind: 'none' | 'pan' | 'subcrop';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    scaleX: number;
    scaleY: number;
    startSvgX: number;
    startSvgY: number;
  }>({
    kind: 'none',
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    scaleX: 1,
    scaleY: 1,
    startSvgX: 0,
    startSvgY: 0,
  });

  // Reset camera cleanly when switching between sheets
  useEffect(() => {
    setZoom(1);
    setCamOffset({ x: 0, y: 0 });
    setSubCropRect(null);
    setDraftCrop(null);
  }, [sheetId]);

  const clientToSvg = useCallback(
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
      const { zoom: curZ, camOffset: curOff, subCropRect: curCrop } = camRef.current;
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      const nextZ = Math.min(12.0, Math.max(0.45, Number((curZ * factor).toFixed(3))));
      if (Math.abs(nextZ - curZ) < 0.001) return;
      const pt = clientToSvg(e.clientX, e.clientY);
      let nextOff = curOff;
      if (pt) {
        const baseCx = SUITE_SHEET_W * 0.5;
        const baseCy = SUITE_SHEET_H * 0.5;
        const curCx = baseCx + curOff.x;
        const curCy = baseCy + curOff.y;
        const ratio = curZ / nextZ;
        nextOff = {
          x: pt.x - (pt.x - curCx) * ratio - baseCx,
          y: pt.y - (pt.y - curCy) * ratio - baseCy,
        };
        setCamOffset(nextOff);
      }
      setZoom(nextZ);
      emitCamera(nextZ, nextOff, curCrop);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [clientToSvg, emitCamera]);

  const handleMouseDown: React.MouseEventHandler<HTMLDivElement> = (e) => {
    const isRightOrMiddle = e.button === 1 || e.button === 2;
    const isLeft = e.button === 0;
    if (!isRightOrMiddle && !isLeft) return;
    const pt = clientToSvg(e.clientX, e.clientY);

    if (isLeft && interactionMode === 'subcrop' && pt) {
      e.preventDefault();
      dragRef.current = {
        kind: 'subcrop',
        startX: e.clientX,
        startY: e.clientY,
        origX: camOffset.x,
        origY: camOffset.y,
        scaleX: pt.scaleX,
        scaleY: pt.scaleY,
        startSvgX: pt.x,
        startSvgY: pt.y,
      };
      setDraftCrop({ x: pt.x, y: pt.y, w: 0, h: 0 });
      return;
    }

    if (isRightOrMiddle) e.preventDefault();
    dragRef.current = {
      kind: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: camOffset.x,
      origY: camOffset.y,
      scaleX: pt ? pt.scaleX : 1,
      scaleY: pt ? pt.scaleY : 1,
      startSvgX: pt ? pt.x : 0,
      startSvgY: pt ? pt.y : 0,
    };
  };

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    const d = dragRef.current;
    if (d.kind === 'none') return;
    if (d.kind === 'pan') {
      const nextOff = {
        x: d.origX - (e.clientX - d.startX) / d.scaleX,
        y: d.origY - (e.clientY - d.startY) / d.scaleY,
      };
      setCamOffset(nextOff);
      emitCamera(camRef.current.zoom, nextOff, camRef.current.subCropRect);
      return;
    }
    if (d.kind === 'subcrop') {
      const pt = clientToSvg(e.clientX, e.clientY);
      if (!pt) return;
      setDraftCrop({
        x: Math.min(d.startSvgX, pt.x),
        y: Math.min(d.startSvgY, pt.y),
        w: Math.abs(pt.x - d.startSvgX),
        h: Math.abs(pt.y - d.startSvgY),
      });
    }
  };

  const handleMouseUp = () => {
    const d = dragRef.current;
    if (d.kind === 'subcrop' && draftCrop) {
      if (draftCrop.w >= 18 && draftCrop.h >= 18) {
        const fitZoom = Math.min(
          12.0,
          Math.max(1.0, Number((Math.min(SUITE_SHEET_W / draftCrop.w, SUITE_SHEET_H / draftCrop.h) * 0.88).toFixed(3)))
        );
        const nextOff = {
          x: draftCrop.x + draftCrop.w * 0.5 - SUITE_SHEET_W * 0.5,
          y: draftCrop.y + draftCrop.h * 0.5 - SUITE_SHEET_H * 0.5,
        };
        setSubCropRect(draftCrop);
        setZoom(fitZoom);
        setCamOffset(nextOff);
        emitCamera(fitZoom, nextOff, draftCrop);
      }
      setDraftCrop(null);
    }
    dragRef.current.kind = 'none';
  };

  const applyZoomStep = (factor: number) => {
    const nextZ = Math.min(12.0, Math.max(0.45, Number((zoom * factor).toFixed(2))));
    setZoom(nextZ);
    emitCamera(nextZ, camOffset, subCropRect);
  };

  const resetCamera = () => {
    setZoom(1);
    setCamOffset({ x: 0, y: 0 });
    setSubCropRect(null);
    emitCamera(1, { x: 0, y: 0 }, null);
  };

  const vbW = SUITE_SHEET_W / zoom;
  const vbH = SUITE_SHEET_H / zoom;
  const vbX = SUITE_SHEET_W * 0.5 + camOffset.x - vbW * 0.5;
  const vbY = SUITE_SHEET_H * 0.5 + camOffset.y - vbH * 0.5;
  const activeMarquee = draftCrop ?? subCropRect;

  const renderActiveSheetSvg = () => {
    switch (sheetId) {
      case 'ss-dim-1':
        return (
          <SuperstructureDimSh1Svg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
          />
        );
      case 'ss-dim-2':
        return (
          <SuperstructureDimSh2Svg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
          />
        );
      case 'lg-dim':
        return (
          <LongitudinalGirderDimSvg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
          />
        );
      case 'ecg-reinf':
        return (
          <EndCrossGirderReinfSvg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={(m) => onSelectMark(m)}
            onHoverMark={onHoverMark}
          />
        );
      case 'icg-reinf':
        return (
          <IntCrossGirderReinfSvg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={(m) => onSelectMark(m)}
            onHoverMark={onHoverMark}
          />
        );
      case 'deck-reinf':
        return (
          <DeckSlabReinfSvg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={(m) => onSelectMark(m)}
            onHoverMark={onHoverMark}
          />
        );
      case 'cable-sh1':
        return (
          <CableProfileSh1Svg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={(m) => onSelectMark(m)}
            onHoverMark={onHoverMark}
          />
        );
      case 'end-block-sh2':
        return (
          <EndBlockSh2Svg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={(m) => onSelectMark(m)}
            onHoverMark={onHoverMark}
          />
        );
      case 'bearing-force':
      default:
        return (
          <BearingForceSvg
            suite={suite}
            titleBlock={titleBlock}
            palette={palette}
            showDimensions={showDimensions}
            selectedMark={selectedMark}
            hoveredMark={hoveredMark}
            onSelectMark={(m) => onSelectMark(m)}
            onHoverMark={onHoverMark}
          />
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full bg-slate-100 border border-slate-200 rounded-md overflow-hidden">
      {/* Compact CAD Sheet Toolbar */}
      <div className="no-print px-3 py-1.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onToggleVariables && (
            <button
              type="button"
              onClick={onToggleVariables}
              aria-pressed={variablesOpen}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                variablesOpen
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Variables
            </button>
          )}
          <span className="text-xs font-semibold text-slate-900 truncate">
            Sheet {meta.sheetNumber}: {meta.title}
          </span>
          <span className="hidden sm:inline text-xs text-slate-500 font-mono">
            · {meta.scaleSummary}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Pan vs Sub-Crop Box Zoom Mode */}
          <div
            className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200"
            role="group"
            aria-label="Suite CAD pointer mode"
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
              Pan
            </button>
            <button
              type="button"
              aria-pressed={interactionMode === 'subcrop'}
              onClick={() => setInteractionMode('subcrop')}
              className={`flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                interactionMode === 'subcrop'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <SquareDashedMousePointer className="w-3.5 h-3.5" />
              Sub-Crop
            </button>
          </div>

          {subCropRect && (
            <button
              type="button"
              onClick={resetCamera}
              className="px-2 py-1 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 whitespace-nowrap"
            >
              Clear Sub-Crop
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDimensions}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              showDimensions
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Dimensions
          </button>
          <button
            type="button"
            onClick={onToggleCadTheme}
            className="px-2.5 py-1 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            {cadTheme === 'paper' ? 'Blueprint' : 'Paper'}
          </button>
          <div className="flex items-center border border-slate-300 rounded bg-white">
            <button
              type="button"
              aria-label="Zoom out CAD sheet"
              onClick={() => applyZoomStep(1 / 1.2)}
              className="p-1.5 text-slate-700 hover:bg-slate-100"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in CAD sheet"
              onClick={() => applyZoomStep(1.2)}
              className="p-1.5 text-slate-700 hover:bg-slate-100"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset CAD sheet zoom"
              onClick={resetCamera}
              className="p-1.5 text-slate-700 border-l border-slate-200 hover:bg-slate-100"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Pan/Zoom/Sub-Crop Vector Canvas */}
      <div
        ref={viewportRef}
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={() => {
          if (interactionMode === 'pan') onSelectMark(null);
        }}
        data-testid="suite-cad-viewport"
        className={`relative flex-1 min-h-0 w-full h-full p-1.5 flex items-center justify-center select-none overflow-hidden ${
          interactionMode === 'subcrop'
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        <div
          className="w-full h-full shadow-xs border border-slate-300 overflow-hidden"
          style={{ backgroundColor: palette.bg }}
        >
          <svg
            ref={svgRef}
            xmlns="http://www.w3.org/2000/svg"
            viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full block"
            role="img"
            aria-label={meta.title}
          >
            {renderActiveSheetSvg()}
            {activeMarquee && activeMarquee.w > 2 && activeMarquee.h > 2 && (
              <g pointerEvents="none">
                <rect
                  x={activeMarquee.x}
                  y={activeMarquee.y}
                  width={activeMarquee.w}
                  height={activeMarquee.h}
                  fill="rgba(37, 99, 235, 0.08)"
                  stroke="#2563EB"
                  strokeWidth={Math.max(1.4, 2.1 / zoom)}
                  strokeDasharray={`${Math.max(4, 7 / zoom)} ${Math.max(2.5, 4.5 / zoom)}`}
                />
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

