import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link2, Link2Off, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  BRIDGE_SHEETS_CATALOG,
  BridgeProjectSuite,
  BridgeSheetId,
} from '../../model/bridgeSuiteParams';
import {
  CropRect,
  REFERENCE_PDF_IMAGE_PATH,
  REFERENCE_PDF_PIXEL_HEIGHT,
  REFERENCE_PDF_PIXEL_WIDTH,
} from '../../model/cropComparison';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import {
  BridgeSuiteCadSheet,
  NormalizedSheetCamera,
} from '../cad/BridgeSuiteCadSheet';
import { GirderCadSheet } from '../cad/GirderCadSheet';

interface SubCropPreset {
  id: string;
  label: string;
  normCrop: CropRect | null;
  zoom: number;
  normOffsetX: number;
  normOffsetY: number;
}

const SUBCROP_PRESETS: SubCropPreset[] = [
  { id: 'full', label: 'Full Sheet', normCrop: null, zoom: 1, normOffsetX: 0, normOffsetY: 0 },
  {
    id: 'tl',
    label: 'Top-Left Sub-Crop',
    normCrop: { x: 0.02, y: 0.03, w: 0.46, h: 0.42 },
    zoom: 2.1,
    normOffsetX: -0.25,
    normOffsetY: -0.26,
  },
  {
    id: 'tc',
    label: 'Top-Center Sub-Crop',
    normCrop: { x: 0.24, y: 0.03, w: 0.44, h: 0.44 },
    zoom: 2.1,
    normOffsetX: -0.04,
    normOffsetY: -0.25,
  },
  {
    id: 'tr',
    label: 'Top-Right Sub-Crop',
    normCrop: { x: 0.52, y: 0.03, w: 0.45, h: 0.44 },
    zoom: 2.1,
    normOffsetX: 0.245,
    normOffsetY: -0.25,
  },
  {
    id: 'bl',
    label: 'Bottom-Left Sub-Crop',
    normCrop: { x: 0.02, y: 0.46, w: 0.46, h: 0.43 },
    zoom: 2.05,
    normOffsetX: -0.25,
    normOffsetY: 0.175,
  },
  {
    id: 'br',
    label: 'Schedule / Notes',
    normCrop: { x: 0.50, y: 0.45, w: 0.47, h: 0.44 },
    zoom: 2.05,
    normOffsetX: 0.235,
    normOffsetY: 0.17,
  },
];

interface ReferenceCompareViewProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  params: GirderDrawingParams;
  activeSheetId?: BridgeSheetId;
  bridgeSuite?: BridgeProjectSuite;
  cadTheme: 'paper' | 'blueprint';
  onToggleCadTheme: () => void;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId | null) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  selectedSuiteMark?: string | null;
  hoveredSuiteMark?: string | null;
  onSelectSuiteMark?: (mark: string | null) => void;
  onHoverSuiteMark?: (mark: string | null) => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  activeCrop?: CropRect | null;
  onCropSelected?: (rect: CropRect, detectedBars: BarMarkId[]) => void;
  onClearCrop?: () => void;
}

export const ReferenceCompareView: React.FC<ReferenceCompareViewProps> = ({
  svgRef,
  params,
  activeSheetId = 'lg-reinf',
  bridgeSuite,
  cadTheme,
  onToggleCadTheme,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
  selectedSuiteMark = null,
  hoveredSuiteMark = null,
  onSelectSuiteMark,
  onHoverSuiteMark,
  showDimensions,
  onToggleDimensions,
  activeCrop,
  onCropSelected,
  onClearCrop,
}) => {
  const [syncSubCrop, setSyncSubCrop] = useState<boolean>(true);
  const [activePresetId, setActivePresetId] = useState<string>('full');
  const [pdfZoom, setPdfZoom] = useState<number>(1);
  const [pdfOffset, setPdfOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [pdfNormCrop, setPdfNormCrop] = useState<CropRect | null>(null);
  const [cadExternalCamera, setCadExternalCamera] = useState<NormalizedSheetCamera | null>(null);

  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const pdfSvgRef = useRef<SVGSVGElement | null>(null);
  const syncRef = useRef(syncSubCrop);
  syncRef.current = syncSubCrop;

  const pdfDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    scaleX: number;
    scaleY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    scaleX: 1,
    scaleY: 1,
  });

  const pdfStateRef = useRef({ pdfZoom, pdfOffset, pdfNormCrop });
  pdfStateRef.current = { pdfZoom, pdfOffset, pdfNormCrop };

  useEffect(() => {
    setPdfZoom(1);
    setPdfOffset({ x: 0, y: 0 });
    setPdfNormCrop(null);
    setCadExternalCamera(null);
    setActivePresetId('full');
  }, [activeSheetId]);

  const handleCadCameraChange = useCallback((cam: NormalizedSheetCamera) => {
    if (!syncRef.current) return;
    setActivePresetId('');
    setPdfZoom(cam.zoom);
    setPdfOffset({
      x: cam.normOffsetX * REFERENCE_PDF_PIXEL_WIDTH,
      y: cam.normOffsetY * REFERENCE_PDF_PIXEL_HEIGHT,
    });
    if (cam.normCrop !== undefined) {
      setPdfNormCrop(cam.normCrop ?? null);
    }
  }, []);

  const pushPdfCameraToCad = useCallback(
    (nextZoom: number, nextOff: { x: number; y: number }, nextNormCrop?: CropRect | null) => {
      if (!syncRef.current) return;
      setCadExternalCamera({
        zoom: nextZoom,
        normOffsetX: nextOff.x / REFERENCE_PDF_PIXEL_WIDTH,
        normOffsetY: nextOff.y / REFERENCE_PDF_PIXEL_HEIGHT,
        normCrop: nextNormCrop,
      });
    },
    []
  );

  const applyPreset = (preset: SubCropPreset) => {
    setActivePresetId(preset.id);
    const nextOff = {
      x: preset.normOffsetX * REFERENCE_PDF_PIXEL_WIDTH,
      y: preset.normOffsetY * REFERENCE_PDF_PIXEL_HEIGHT,
    };
    setPdfZoom(preset.zoom);
    setPdfOffset(nextOff);
    setPdfNormCrop(preset.normCrop);
    setCadExternalCamera({
      zoom: preset.zoom,
      normOffsetX: preset.normOffsetX,
      normOffsetY: preset.normOffsetY,
      normCrop: preset.normCrop,
    });
  };

  useEffect(() => {
    const el = pdfContainerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { pdfZoom: curZ, pdfOffset: curOff, pdfNormCrop: curCrop } = pdfStateRef.current;
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      const nextZ = Math.min(12.0, Math.max(0.45, Number((curZ * factor).toFixed(3))));
      let nextOff = curOff;
      if (pdfSvgRef.current) {
        const ctm = pdfSvgRef.current.getScreenCTM();
        if (ctm) {
          const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
          const baseCx = REFERENCE_PDF_PIXEL_WIDTH * 0.5;
          const baseCy = REFERENCE_PDF_PIXEL_HEIGHT * 0.5;
          const curCx = baseCx + curOff.x;
          const curCy = baseCy + curOff.y;
          const ratio = curZ / nextZ;
          const nextCx = pt.x - (pt.x - curCx) * ratio;
          const nextCy = pt.y - (pt.y - curCy) * ratio;
          nextOff = { x: nextCx - baseCx, y: nextCy - baseCy };
          setPdfOffset(nextOff);
        }
      }
      setPdfZoom(nextZ);
      setActivePresetId('');
      pushPdfCameraToCad(nextZ, nextOff, curCrop);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [pushPdfCameraToCad]);

  const handlePdfMouseDown: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    e.preventDefault();
    let sx = 1;
    let sy = 1;
    if (pdfSvgRef.current) {
      const ctm = pdfSvgRef.current.getScreenCTM();
      if (ctm) {
        sx = Math.max(0.01, Math.abs(ctm.a));
        sy = Math.max(0.01, Math.abs(ctm.d));
      }
    }
    pdfDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pdfOffset.x,
      origY: pdfOffset.y,
      scaleX: sx,
      scaleY: sy,
    };
  };

  const handlePdfMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    const st = pdfDragRef.current;
    if (!st.active) return;
    const nextOff = {
      x: st.origX - (e.clientX - st.startX) / st.scaleX,
      y: st.origY - (e.clientY - st.startY) / st.scaleY,
    };
    setPdfOffset(nextOff);
    setActivePresetId('');
    pushPdfCameraToCad(pdfStateRef.current.pdfZoom, nextOff, pdfStateRef.current.pdfNormCrop);
  };

  const handlePdfMouseUp = () => {
    pdfDragRef.current.active = false;
  };

  const sheetMeta =
    BRIDGE_SHEETS_CATALOG.find((s) => s.id === activeSheetId) ?? BRIDGE_SHEETS_CATALOG[3];
  const refImgHref = sheetMeta?.refImagePath || REFERENCE_PDF_IMAGE_PATH;
  const refPdfHref = sheetMeta?.refPdfPath || '/assets/aistudio/RF_DETAILS_OF_L-GIRDER_ec89d6b4.pdf';
  const refPdfDownloadName = `${sheetMeta.id.toUpperCase()}_${sheetMeta.shortLabel.replace(/[^\w-]+/g, '_')}.pdf`;

  const vbW = REFERENCE_PDF_PIXEL_WIDTH / pdfZoom;
  const vbH = REFERENCE_PDF_PIXEL_HEIGHT / pdfZoom;
  const vbX = REFERENCE_PDF_PIXEL_WIDTH * 0.5 + pdfOffset.x - vbW * 0.5;
  const vbY = REFERENCE_PDF_PIXEL_HEIGHT * 0.5 + pdfOffset.y - vbH * 0.5;

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-2 gap-2.5 h-full">
      <div className="flex flex-col min-h-0 h-full">
        {activeSheetId !== 'lg-reinf' && bridgeSuite ? (
          <BridgeSuiteCadSheet
            svgRef={svgRef}
            sheetId={activeSheetId}
            suite={bridgeSuite}
            titleBlock={params.titleBlock}
            cadTheme={cadTheme}
            onToggleCadTheme={onToggleCadTheme}
            showDimensions={showDimensions}
            onToggleDimensions={onToggleDimensions}
            selectedMark={selectedSuiteMark}
            hoveredMark={hoveredSuiteMark}
            onSelectMark={(m) => onSelectSuiteMark?.(m)}
            onHoverMark={(m) => onHoverSuiteMark?.(m)}
            externalCamera={cadExternalCamera}
            onCameraChange={handleCadCameraChange}
          />
        ) : (
          <GirderCadSheet
            svgRef={svgRef}
            params={params}
            cadTheme={cadTheme}
            onToggleCadTheme={onToggleCadTheme}
            selectedBar={selectedBar}
            hoveredBar={hoveredBar}
            onSelectBar={onSelectBar}
            onHoverBar={onHoverBar}
            showDimensions={showDimensions}
            onToggleDimensions={onToggleDimensions}
            activeCrop={activeCrop}
            onCropSelected={onCropSelected}
            onClearCrop={onClearCrop}
            externalCamera={cadExternalCamera}
            onCameraChange={handleCadCameraChange}
          />
        )}
      </div>

      <div className="flex flex-col min-h-0 h-full bg-slate-100 border border-slate-200 rounded-md overflow-hidden">
        <div className="px-3 py-1.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="text-xs font-semibold text-slate-800 truncate">
              Original PDF · Sh-{sheetMeta.sheetNumber}: {sheetMeta.shortLabel}
            </div>
            <button
              type="button"
              aria-pressed={syncSubCrop}
              onClick={() => setSyncSubCrop((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border transition-colors whitespace-nowrap ${
                syncSubCrop
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {syncSubCrop ? <Link2 className="w-3 h-3" /> : <Link2Off className="w-3 h-3" />}
              Sync Sub-Crop
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Sub-Crop Comparison Region Jumpers */}
            <div
              className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded border border-slate-200 overflow-x-auto max-w-full"
              role="group"
              aria-label="Synchronized sub-crop presets"
            >
              {SUBCROP_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-1.5 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    activePresetId === preset.id
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <a
              href={refPdfHref}
              download={refPdfDownloadName}
              className="text-xs text-blue-700 hover:underline font-semibold whitespace-nowrap"
            >
              Download PDF
            </a>
            <div className="flex items-center border border-slate-300 rounded bg-white">
              <button
                type="button"
                aria-label="Zoom out reference PDF"
                onClick={() => {
                  const nextZ = Math.max(0.45, Number((pdfZoom / 1.2).toFixed(2)));
                  setPdfZoom(nextZ);
                  setActivePresetId('');
                  pushPdfCameraToCad(nextZ, pdfOffset, pdfNormCrop);
                }}
                className="p-1.5 text-slate-700 hover:bg-slate-100"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span
                data-testid="reference-pdf-zoom-label"
                className="px-2 text-xs font-mono tabular-nums text-slate-700"
              >
                {Math.round(pdfZoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in reference PDF"
                onClick={() => {
                  const nextZ = Math.min(12.0, Number((pdfZoom * 1.2).toFixed(2)));
                  setPdfZoom(nextZ);
                  setActivePresetId('');
                  pushPdfCameraToCad(nextZ, pdfOffset, pdfNormCrop);
                }}
                className="p-1.5 text-slate-700 hover:bg-slate-100"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset reference PDF zoom"
                onClick={() => applyPreset(SUBCROP_PRESETS[0])}
                className="p-1.5 text-slate-700 border-l border-slate-200 hover:bg-slate-100"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={pdfContainerRef}
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={handlePdfMouseDown}
          onMouseMove={handlePdfMouseMove}
          onMouseUp={handlePdfMouseUp}
          onMouseLeave={handlePdfMouseUp}
          data-testid="reference-pdf-viewport"
          className="flex-1 min-h-0 w-full h-full p-1.5 flex items-center justify-center cursor-grab active:cursor-grabbing select-none overflow-hidden"
        >
          <div className="w-full h-full bg-white border border-slate-300 shadow-xs overflow-hidden">
            <svg
              ref={pdfSvgRef}
              xmlns="http://www.w3.org/2000/svg"
              viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-full block bg-white"
              role="img"
              aria-label={`Reference PDF for ${sheetMeta.title}`}
            >
              <image
                href={refImgHref}
                x={0}
                y={0}
                width={REFERENCE_PDF_PIXEL_WIDTH}
                height={REFERENCE_PDF_PIXEL_HEIGHT}
                preserveAspectRatio="xMidYMid meet"
              />
              {pdfNormCrop && (
                <rect
                  x={pdfNormCrop.x * REFERENCE_PDF_PIXEL_WIDTH}
                  y={pdfNormCrop.y * REFERENCE_PDF_PIXEL_HEIGHT}
                  width={pdfNormCrop.w * REFERENCE_PDF_PIXEL_WIDTH}
                  height={pdfNormCrop.h * REFERENCE_PDF_PIXEL_HEIGHT}
                  fill="rgba(37, 99, 235, 0.06)"
                  stroke="#2563EB"
                  strokeWidth={Math.max(1.1, 1.8 / pdfZoom)}
                  strokeDasharray={`${Math.max(3, 5 / pdfZoom)} ${Math.max(2, 3.5 / pdfZoom)}`}
                  pointerEvents="none"
                />
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

