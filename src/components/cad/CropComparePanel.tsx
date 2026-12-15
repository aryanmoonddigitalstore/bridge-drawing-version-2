import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Columns2,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  applyPdfFineAlign,
  CropRect,
  formatCropCorrectionBrief,
  MappedCropComparison,
  PdfFineAlign,
  REFERENCE_PDF_IMAGE_PATH,
  REFERENCE_PDF_PIXEL_HEIGHT,
  REFERENCE_PDF_PIXEL_WIDTH,
  SavedCropCorrectionNote,
} from '../../model/cropComparison';
import { BarMarkId, GirderDrawingParams } from '../../model/girderParams';
import { ActiveWorkspaceContextPayload } from '../../model/promptCacheEngine';
import { CadPalette } from './CadPrimitives';
import { GirderSheetArtwork } from './GirderSheetArtwork';

interface CropComparePanelProps {
  mainSvgRef: React.RefObject<SVGSVGElement | null>;
  comparison: MappedCropComparison | null;
  detectedBars: BarMarkId[];
  params: GirderDrawingParams;
  palette: CadPalette;
  selectedBar: BarMarkId | null;
  hoveredBar: BarMarkId | null;
  onSelectBar: (bar: BarMarkId | null) => void;
  onHoverBar: (bar: BarMarkId | null) => void;
  showDimensions: boolean;
  message: string;
  onMessageChange: (msg: string) => void;
  savedNotes: SavedCropCorrectionNote[];
  onSubmissionsUpdated: (notes: SavedCropCorrectionNote[]) => void;
  onDeleteNote: (id: string) => void;
  onClearAllNotes: () => void;
  onRestoreNote: (note: SavedCropCorrectionNote) => void;
  pdfAlign: PdfFineAlign;
  onPdfAlignChange: (align: PdfFineAlign) => void;
  expandedWide: boolean;
  onToggleExpandedWide: () => void;
  onClose: () => void;
  workspaceContext: Omit<ActiveWorkspaceContextPayload, 'taskMode'>;
  onApplyAiCorrection: (
    targetId: string | undefined,
    varPatch?: Record<string, number>,
    textPatch?: Record<string, string>
  ) => void;
  onRestoreParamsSnapshot: (snapshot: GirderDrawingParams) => void;
}

function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackExecCopy(text));
  }
  return Promise.resolve(fallbackExecCopy(text));
}

function fallbackExecCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'true');
    ta.className = 'fixed -left-[9999px] top-0 opacity-0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const CropComparePanel: React.FC<CropComparePanelProps> = ({
  mainSvgRef,
  comparison,
  detectedBars,
  params,
  palette,
  selectedBar,
  hoveredBar,
  onSelectBar,
  onHoverBar,
  showDimensions,
  message,
  onMessageChange,
  savedNotes,
  onSubmissionsUpdated,
  onDeleteNote,
  onClearAllNotes,
  onRestoreNote,
  pdfAlign,
  onPdfAlignChange,
  expandedWide,
  onToggleExpandedWide,
  onClose,
  workspaceContext,
  onApplyAiCorrection,
  onRestoreParamsSnapshot,
}) => {
  const [compareMode, setCompareMode] = useState<'split' | 'overlay'>('split');
  const [fineAlignPdfOnly, setFineAlignPdfOnly] = useState<boolean>(false);
  const [localZoom, setLocalZoom] = useState<number>(1);
  const [localPanNorm, setLocalPanNorm] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [copiedState, setCopiedState] = useState<boolean>(false);
  const [savingToWorkspace, setSavingToWorkspace] = useState<boolean>(false);
  const [autoSyncState, setAutoSyncState] = useState<'idle' | 'syncing' | 'synced'>('idle');
  const [lastSavedPath, setLastSavedPath] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [aiComparing, setAiComparing] = useState<boolean>(false);
  const [aiCompareResult, setAiCompareResult] = useState<{
    reply: string;
    appliedVarKeys: string[];
    appliedTextKeys: string[];
    previousParams: GirderDrawingParams | null;
    providerUsed?: string;
  } | null>(null);
  const livePreviewSvgRef = useRef<SVGSVGElement | null>(null);

  const previewViewportRef = useRef<HTMLDivElement | null>(null);
  const pdfViewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    target: 'sync' | 'pdf';
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    origPdfDx: number;
    origPdfDy: number;
    rectW: number;
    rectH: number;
  }>({
    active: false,
    target: 'sync',
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    origPdfDx: 0,
    origPdfDy: 0,
    rectW: 300,
    rectH: 220,
  });

  // Reset local crop pan/zoom whenever a fresh area is selected on the main sheet
  const cropSignature = comparison
    ? `${Math.round(comparison.svgRect.x)}:${Math.round(comparison.svgRect.y)}:${Math.round(comparison.svgRect.w)}:${Math.round(comparison.svgRect.h)}`
    : 'none';

  useEffect(() => {
    setLocalZoom(1);
    setLocalPanNorm({ x: 0, y: 0 });
  }, [cropSignature]);

  // Attach non-passive wheel zoom handlers to both crop cards so wheel zooming never scrolls the page
  useEffect(() => {
    const attachWheel = (el: HTMLDivElement | null, isPdfPane: boolean) => {
      if (!el) return () => {};
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        if (isPdfPane && fineAlignPdfOnly) {
          onPdfAlignChange({
            ...pdfAlign,
            scale: Math.max(0.4, Math.min(3.5, Number((pdfAlign.scale * factor).toFixed(3)))),
          });
        } else {
          setLocalZoom((z) => Math.max(0.5, Math.min(6.0, Number((z * factor).toFixed(3)))));
        }
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    };

    const clean1 = attachWheel(previewViewportRef.current, false);
    const clean2 = attachWheel(pdfViewportRef.current, true);
    return () => {
      clean1();
      clean2();
    };
  }, [fineAlignPdfOnly, pdfAlign, onPdfAlignChange]);

  const effectiveViewRects = useMemo((): { preview: CropRect; pdf: CropRect } | null => {
    if (!comparison) return null;
    const baseSvg = comparison.svgRect;
    const alignedPdf = applyPdfFineAlign(comparison.pdfRect, pdfAlign);

    const pW = baseSvg.w / localZoom;
    const pH = baseSvg.h / localZoom;
    const pCx = baseSvg.x + baseSvg.w * 0.5 + localPanNorm.x * baseSvg.w;
    const pCy = baseSvg.y + baseSvg.h * 0.5 + localPanNorm.y * baseSvg.h;

    const rW = alignedPdf.w / localZoom;
    const rH = alignedPdf.h / localZoom;
    const rCx = alignedPdf.x + alignedPdf.w * 0.5 + localPanNorm.x * alignedPdf.w;
    const rCy = alignedPdf.y + alignedPdf.h * 0.5 + localPanNorm.y * alignedPdf.h;

    return {
      preview: { x: pCx - pW * 0.5, y: pCy - pH * 0.5, w: pW, h: pH },
      pdf: { x: rCx - rW * 0.5, y: rCy - rH * 0.5, w: rW, h: rH },
    };
  }, [comparison, pdfAlign, localZoom, localPanNorm]);

  const handleCropMouseDown = (
    e: React.MouseEvent<HTMLDivElement>,
    isPdfPane: boolean
  ) => {
    // Support right-mouse drag (button 2), middle-mouse drag (button 1), and left-mouse drag (button 0) inside crop panes
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    e.preventDefault();
    const bounds = e.currentTarget.getBoundingClientRect();
    dragStateRef.current = {
      active: true,
      target: isPdfPane && fineAlignPdfOnly ? 'pdf' : 'sync',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: localPanNorm.x,
      origPanY: localPanNorm.y,
      origPdfDx: pdfAlign.dx,
      origPdfDy: pdfAlign.dy,
      rectW: Math.max(80, bounds.width),
      rectH: Math.max(80, bounds.height),
    };
  };

  const handleCropMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active || !comparison) return;
    const dxPx = e.clientX - st.startX;
    const dyPx = e.clientY - st.startY;

    if (st.target === 'pdf') {
      const pdfUnitsPerPxX = comparison.pdfRect.w / (st.rectW * localZoom * pdfAlign.scale);
      const pdfUnitsPerPxY = comparison.pdfRect.h / (st.rectH * localZoom * pdfAlign.scale);
      onPdfAlignChange({
        ...pdfAlign,
        dx: st.origPdfDx - dxPx * pdfUnitsPerPxX,
        dy: st.origPdfDy - dyPx * pdfUnitsPerPxY,
      });
    } else {
      setLocalPanNorm({
        x: st.origPanX - dxPx / (st.rectW * localZoom),
        y: st.origPanY - dyPx / (st.rectH * localZoom),
      });
    }
  };

  const handleCropMouseUp = () => {
    dragStateRef.current.active = false;
  };

  const rasterizeCropBundle = async (): Promise<{
    previewPngBase64: string;
    pdfPngBase64: string;
    comparisonPngBase64: string;
  } | null> => {
    const sourceSvg = mainSvgRef.current ?? livePreviewSvgRef.current;
    if (!comparison || !effectiveViewRects || !sourceSvg) return null;

    const pv = effectiveViewRects.preview;
    const pf = effectiveViewRects.pdf;
    const pvAspect = Math.max(0.15, Math.min(8, pv.w / Math.max(1, pv.h)));

    // Compute exact raster dimensions matching pv.w : pv.h so zero artwork outside pv bleeds in
    const maxRasterSide = 1100;
    const svgRasterW =
      pvAspect >= 1 ? maxRasterSide : Math.max(120, Math.round(maxRasterSide * pvAspect));
    const svgRasterH =
      pvAspect >= 1 ? Math.max(120, Math.round(maxRasterSide / pvAspect)) : maxRasterSide;

    // 1. Serialize live SVG preview crop without selection marquee
    const svgClone = sourceSvg.cloneNode(true) as SVGSVGElement;
    const marqueeNode = svgClone.querySelector('[data-crop-marquee="true"]');
    if (marqueeNode) marqueeNode.remove();
    svgClone.setAttribute('viewBox', `${pv.x} ${pv.y} ${pv.w} ${pv.h}`);
    svgClone.setAttribute('width', `${svgRasterW}`);
    svgClone.setAttribute('height', `${svgRasterH}`);
    svgClone.setAttribute('preserveAspectRatio', 'none');

    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      new XMLSerializer().serializeToString(svgClone);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const loadImg = (src: string): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
        img.src = src;
      });

    try {
      const [previewImg, pdfSheetImg] = await Promise.all([
        loadImg(svgUrl),
        loadImg(REFERENCE_PDF_IMAGE_PATH),
      ]);

      const fitRect = (aspect: number, boxW: number, boxH: number) => {
        const boxAspect = boxW / boxH;
        const w = aspect > boxAspect ? boxW : boxH * aspect;
        const h = aspect > boxAspect ? boxW / aspect : boxH;
        return {
          dx: (boxW - w) * 0.5,
          dy: (boxH - h) * 0.5,
          dw: w,
          dh: h,
        };
      };

      const srcX = Math.max(0, Math.min(REFERENCE_PDF_PIXEL_WIDTH - 1, pf.x));
      const srcY = Math.max(0, Math.min(REFERENCE_PDF_PIXEL_HEIGHT - 1, pf.y));
      const srcW = Math.max(1, Math.min(REFERENCE_PDF_PIXEL_WIDTH - srcX, pf.w));
      const srcH = Math.max(1, Math.min(REFERENCE_PDF_PIXEL_HEIGHT - srcY, pf.h));
      const pdfAspect = srcW / Math.max(1, srcH);

      // Individual Live Preview Crop PNG (760x560, exact selected bounds)
      const previewCanvas = document.createElement('canvas');
      previewCanvas.width = 760;
      previewCanvas.height = 560;
      const previewCtx = previewCanvas.getContext('2d');
      if (!previewCtx) return null;
      previewCtx.fillStyle = '#FFFFFF';
      previewCtx.fillRect(0, 0, 760, 560);
      const pvSingleFit = fitRect(pvAspect, 760, 560);
      previewCtx.drawImage(
        previewImg,
        pvSingleFit.dx,
        pvSingleFit.dy,
        pvSingleFit.dw,
        pvSingleFit.dh
      );
      const previewPngBase64 = previewCanvas.toDataURL('image/png');

      // Individual Reference PDF Crop PNG (760x560, aspect-ratio preserved)
      const pdfCanvas = document.createElement('canvas');
      pdfCanvas.width = 760;
      pdfCanvas.height = 560;
      const pdfCtx = pdfCanvas.getContext('2d');
      if (!pdfCtx) return null;
      pdfCtx.fillStyle = '#FFFFFF';
      pdfCtx.fillRect(0, 0, 760, 560);
      const pdfSingleFit = fitRect(pdfAspect, 760, 560);
      pdfCtx.drawImage(
        pdfSheetImg,
        srcX,
        srcY,
        srcW,
        srcH,
        pdfSingleFit.dx,
        pdfSingleFit.dy,
        pdfSingleFit.dw,
        pdfSingleFit.dh
      );
      const pdfPngBase64 = pdfCanvas.toDataURL('image/png');

      // Side-by-Side Comparison Composite PNG (1600x820) with Message Box
      const compCanvas = document.createElement('canvas');
      compCanvas.width = 1600;
      compCanvas.height = 820;
      const ctx = compCanvas.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, compCanvas.width, compCanvas.height);

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, compCanvas.width, 54);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`GirderCAD Area Comparison — ${comparison.regionLabel}`, 24, 34);

      // Left Card: Live Preview Crop
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(24, 72, 764, 574);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 72, 764, 574);
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('1. LIVE PREVIEW CROP (PARAMETRIC)', 36, 96);
      const pvCardFit = fitRect(pvAspect, 760, 538);
      ctx.drawImage(
        previewImg,
        26 + pvCardFit.dx,
        106 + pvCardFit.dy,
        pvCardFit.dw,
        pvCardFit.dh
      );

      // Right Card: Provided Reference PDF Crop
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(812, 72, 764, 574);
      ctx.strokeRect(812, 72, 764, 574);
      ctx.fillStyle = '#1E293B';
      ctx.fillText('2. PROVIDED REFERENCE PDF (CORRESPONDING AREA)', 824, 96);

      const pdfCardFit = fitRect(pdfAspect, 760, 538);
      ctx.drawImage(
        pdfSheetImg,
        srcX,
        srcY,
        srcW,
        srcH,
        814 + pdfCardFit.dx,
        106 + pdfCardFit.dy,
        pdfCardFit.dw,
        pdfCardFit.dh
      );

      // Bottom Message Box Strip
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(24, 662, 1552, 136);
      ctx.strokeStyle = '#94A3B8';
      ctx.strokeRect(24, 662, 1552, 136);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 14px sans-serif';
      const barsStr = detectedBars.length ? ` · Bars: ${detectedBars.join(', ')}` : '';
      ctx.fillText(`CORRECTION / COMPARISON MESSAGE${barsStr}`, 40, 688);

      ctx.fillStyle = '#334155';
      ctx.font = '15px sans-serif';
      const noteText =
        message.trim() ||
        `Compare ${comparison.regionLabel} live preview crop against the provided reference PDF.`;
      const words = noteText.split(/\s+/);
      let line = '';
      let ly = 716;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > 1500 && line) {
          ctx.fillText(line, 40, ly);
          line = word;
          ly += 22;
          if (ly > 784) break;
        } else {
          line = test;
        }
      }
      if (line && ly <= 784) {
        ctx.fillText(line, 40, ly);
      }

      const comparisonPngBase64 = compCanvas.toDataURL('image/png');
      return { previewPngBase64, pdfPngBase64, comparisonPngBase64 };
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  };

  // Automatically sync the active crop images + message to /public/review_crops/active_*
  // so the workspace always has the user's live selection even before clicking Save.
  useEffect(() => {
    if (!comparison || !effectiveViewRects) {
      setAutoSyncState('idle');
      return;
    }
    let cancelled = false;
    setAutoSyncState('syncing');
    const timer = window.setTimeout(async () => {
      try {
        let bundle: {
          previewPngBase64: string;
          pdfPngBase64: string;
          comparisonPngBase64: string;
        } | null = null;
        try {
          bundle = await rasterizeCropBundle();
        } catch {
          bundle = null;
        }
        if (cancelled) return;
        const resp = await fetch('/api/review-crops/active', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...(bundle ?? {}),
            regionId: comparison.regionId,
            regionLabel: comparison.regionLabel,
            svgRect: effectiveViewRects.preview,
            pdfRect: effectiveViewRects.pdf,
            pdfAlign,
            detectedBars,
            message: message.trim(),
          }),
        });
        if (!cancelled && resp.ok) {
          setAutoSyncState('synced');
        }
      } catch {
        if (!cancelled) setAutoSyncState('idle');
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    comparison?.regionId,
    comparison?.regionLabel,
    effectiveViewRects?.preview.x,
    effectiveViewRects?.preview.y,
    effectiveViewRects?.preview.w,
    effectiveViewRects?.preview.h,
    effectiveViewRects?.pdf.x,
    effectiveViewRects?.pdf.y,
    effectiveViewRects?.pdf.w,
    effectiveViewRects?.pdf.h,
    message,
  ]);

  const handleSaveToWorkspace = async () => {
    if (!comparison || !effectiveViewRects || savingToWorkspace) return;
    setSavingToWorkspace(true);
    setSaveError(null);
    try {
      let bundle: {
        previewPngBase64: string;
        pdfPngBase64: string;
        comparisonPngBase64: string;
      } | null = null;
      try {
        bundle = await rasterizeCropBundle();
      } catch {
        bundle = null;
      }

      const resp = await fetch('/api/review-crops', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(bundle ?? {}),
          regionId: comparison.regionId,
          regionLabel: comparison.regionLabel,
          svgRect: effectiveViewRects.preview,
          pdfRect: effectiveViewRects.pdf,
          pdfAlign,
          detectedBars,
          message: message.trim() || `Review ${comparison.regionLabel}`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        setSaveError(data?.error || 'Failed to save crop images to workspace.');
        return;
      }

      const updatedList = Array.isArray(data.submissions)
        ? (data.submissions as SavedCropCorrectionNote[])
        : [];
      onSubmissionsUpdated(updatedList);
      onMessageChange('');
      setLastSavedPath(
        data.item?.files?.comparisonPath ?? '/public/review_crops/latest_comparison.png'
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Network error while saving crop images.'
      );
    } finally {
      setSavingToWorkspace(false);
    }
  };

  const handleCopyBrief = async () => {
    if (!comparison || !effectiveViewRects) return;
    const brief = formatCropCorrectionBrief(
      {
        regionLabel: comparison.regionLabel,
        svgRect: effectiveViewRects.preview,
        pdfRect: effectiveViewRects.pdf,
        detectedBars,
        message,
      },
      params
    );
    await copyTextSafe(brief);
    setCopiedState(true);
    setTimeout(() => setCopiedState(false), 2000);
  };

  const handleDownloadComparisonPng = async () => {
    if (!comparison || !effectiveViewRects) return;
    setExportingPng(true);
    try {
      const bundle = await rasterizeCropBundle();
      if (bundle) {
        const a = document.createElement('a');
        a.href = bundle.comparisonPngBase64;
        a.download = `Compare-Crop-${comparison.regionId}.png`;
        a.click();
      }
    } catch {
      // Ignore transient canvas serialization error
    } finally {
      setExportingPng(false);
    }
  };

  const handleAiCompareAndFix = async () => {
    if (!comparison || !effectiveViewRects || aiComparing) return;
    setAiComparing(true);
    setSaveError(null);
    try {
      const bundle = await rasterizeCropBundle();
      if (!bundle) {
        setSaveError('Could not capture cropped images for AI comparison.');
        return;
      }

      const userInstruction =
        message.trim() ||
        `Compare IMAGE 1 (Current CAD Template Crop: ${comparison.regionLabel}) against IMAGE 2 (Target Reference PDF Crop). Identify every difference in concrete geometry, bar diameters, spacings, counts, hooks, or notes and output exact corrections in bridgecad_action.`;

      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userInstruction,
          provider: 'deepseek',
          taskMode: 'compare_fix',
          workspaceContext,
          comparePreviewPngBase64: bundle.previewPngBase64,
          comparePdfPngBase64: bundle.pdfPngBase64,
          compareRegionLabel: comparison.regionLabel,
          compareDetectedBars: detectedBars,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok || !data.assistantMessage) {
        setSaveError(data?.error || 'AI visual comparison failed.');
        return;
      }

      const aiMsg = data.assistantMessage;
      const varPatch =
        aiMsg.suggestedVariablePatch && Object.keys(aiMsg.suggestedVariablePatch).length > 0
          ? (aiMsg.suggestedVariablePatch as Record<string, number>)
          : undefined;
      const textPatch =
        aiMsg.suggestedTextPatch && Object.keys(aiMsg.suggestedTextPatch).length > 0
          ? (aiMsg.suggestedTextPatch as Record<string, string>)
          : undefined;

      const snapshotBeforeFix =
        varPatch || textPatch ? (JSON.parse(JSON.stringify(params)) as GirderDrawingParams) : null;

      if (varPatch || textPatch) {
        onApplyAiCorrection(aiMsg.suggestedTargetTemplateId || 'psc-l-girder', varPatch, textPatch);
      }

      setAiCompareResult({
        reply: String(aiMsg.content || ''),
        appliedVarKeys: varPatch ? Object.keys(varPatch) : [],
        appliedTextKeys: textPatch ? Object.keys(textPatch) : [],
        previousParams: snapshotBeforeFix,
        providerUsed: aiMsg.providerUsed,
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Network error during AI comparison.');
    } finally {
      setAiComparing(false);
    }
  };

  return (
    <aside
      aria-label="Selected Area Comparison and Message Box"
      className={`no-print flex flex-col bg-white border-l border-slate-200 shrink-0 overflow-hidden transition-all ${
        expandedWide ? 'w-full lg:w-[58%]' : 'w-full lg:w-[500px] xl:w-[580px]'
      }`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-900 text-white shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-bold tracking-wide truncate">
            {comparison ? comparison.regionLabel : 'Area Compare & Correction Box'}
          </div>
          <div className="text-[11px] text-slate-300 truncate">
            {comparison
              ? 'Right-drag to pan crops · Mouse wheel to zoom crops'
              : 'Use "Select Area" and left-drag any region on the drawing sheet'}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleExpandedWide}
            aria-label={expandedWide ? 'Compact comparison panel' : 'Expand comparison panel wide'}
            title={expandedWide ? 'Compact panel' : 'Expand wide split'}
            className="p-1.5 text-slate-200 hover:text-white hover:bg-slate-800 rounded transition-colors"
          >
            {expandedWide ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close area comparison panel"
            className="p-1.5 text-slate-200 hover:text-white hover:bg-slate-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {comparison && effectiveViewRects ? (
          <>
            {/* Crop Sync & View Mode Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded">
                <button
                  type="button"
                  onClick={() => setCompareMode('split')}
                  className={`flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded transition-colors ${
                    compareMode === 'split'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Columns2 className="w-3 h-3" />
                  Side-by-Side
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode('overlay')}
                  className={`flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded transition-colors ${
                    compareMode === 'overlay'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  Overlay Diff
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={fineAlignPdfOnly}
                  onClick={() => setFineAlignPdfOnly((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium border rounded transition-colors ${
                    fineAlignPdfOnly
                      ? 'bg-amber-50 text-amber-900 border-amber-300 font-semibold'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Move className="w-3 h-3" />
                  {fineAlignPdfOnly ? 'Nudging PDF Only' : 'Fine-Align PDF'}
                </button>

                <button
                  type="button"
                  aria-label="Reset crop zoom and PDF alignment"
                  onClick={() => {
                    setLocalZoom(1);
                    setLocalPanNorm({ x: 0, y: 0 });
                    onPdfAlignChange({ dx: 0, dy: 0, scale: 1 });
                    setFineAlignPdfOnly(false);
                  }}
                  className="p-1 text-slate-600 bg-white border border-slate-300 rounded hover:bg-slate-50"
                  title="Reset crop alignment & zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Dual Synchronized Crop Viewports or Transparent Overlay */}
            {compareMode === 'split' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Pane 1: Live Preview Crop */}
                <div className="flex flex-col border border-slate-300 rounded-md overflow-hidden bg-white">
                  <div className="px-2.5 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-800">
                    <span>Preview Crop (Live)</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {Math.round(localZoom * 100)}%
                    </span>
                  </div>
                  <div
                    ref={previewViewportRef}
                    data-testid="preview-crop-pane"
                    onContextMenu={(e) => e.preventDefault()}
                    onMouseDown={(e) => handleCropMouseDown(e, false)}
                    onMouseMove={handleCropMouseMove}
                    onMouseUp={handleCropMouseUp}
                    onMouseLeave={handleCropMouseUp}
                    className="h-56 xl:h-64 w-full bg-slate-50 cursor-grab active:cursor-grabbing select-none overflow-hidden"
                  >
                    <svg
                      ref={livePreviewSvgRef}
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox={`${effectiveViewRects.preview.x.toFixed(1)} ${effectiveViewRects.preview.y.toFixed(1)} ${effectiveViewRects.preview.w.toFixed(1)} ${effectiveViewRects.preview.h.toFixed(1)}`}
                      preserveAspectRatio="xMidYMid meet"
                      className="w-full h-full block"
                      role="img"
                      aria-label="Selected Live Preview Crop"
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
                    </svg>
                  </div>
                </div>

                {/* Pane 2: Corresponding Provided Reference PDF Crop */}
                <div
                  className={`flex flex-col border rounded-md overflow-hidden bg-white ${
                    fineAlignPdfOnly ? 'border-amber-400 ring-1 ring-amber-300' : 'border-slate-300'
                  }`}
                >
                  <div className="px-2.5 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-800">
                    <span>Provided PDF (Same Area)</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {fineAlignPdfOnly ? 'Drag to align' : 'Synced'}
                    </span>
                  </div>
                  <div
                    ref={pdfViewportRef}
                    data-testid="pdf-crop-pane"
                    onContextMenu={(e) => e.preventDefault()}
                    onMouseDown={(e) => handleCropMouseDown(e, true)}
                    onMouseMove={handleCropMouseMove}
                    onMouseUp={handleCropMouseUp}
                    onMouseLeave={handleCropMouseUp}
                    className="h-56 xl:h-64 w-full bg-white cursor-grab active:cursor-grabbing select-none overflow-hidden"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox={`${effectiveViewRects.pdf.x.toFixed(1)} ${effectiveViewRects.pdf.y.toFixed(1)} ${effectiveViewRects.pdf.w.toFixed(1)} ${effectiveViewRects.pdf.h.toFixed(1)}`}
                      preserveAspectRatio="xMidYMid meet"
                      className="w-full h-full block bg-white"
                      role="img"
                      aria-label="Corresponding Provided Reference PDF Crop"
                    >
                      <rect
                        x={-2000}
                        y={-2000}
                        width={REFERENCE_PDF_PIXEL_WIDTH + 4000}
                        height={REFERENCE_PDF_PIXEL_HEIGHT + 4000}
                        fill="#FFFFFF"
                      />
                      <image
                        href={REFERENCE_PDF_IMAGE_PATH}
                        x={0}
                        y={0}
                        width={REFERENCE_PDF_PIXEL_WIDTH}
                        height={REFERENCE_PDF_PIXEL_HEIGHT}
                        preserveAspectRatio="none"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            ) : (
              /* Overlay Diff Mode: Semitransparent PDF layered directly over Live Preview Crop */
              <div className="border border-slate-300 rounded-md overflow-hidden bg-white">
                <div className="px-2.5 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-800">
                  <span>Overlay Diff (Live Preview + 50% Reference PDF)</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {fineAlignPdfOnly ? 'Drag to align PDF layer' : 'Synced'}
                  </span>
                </div>
                <div
                  ref={pdfViewportRef}
                  onContextMenu={(e) => e.preventDefault()}
                  onMouseDown={(e) => handleCropMouseDown(e, true)}
                  onMouseMove={handleCropMouseMove}
                  onMouseUp={handleCropMouseUp}
                  onMouseLeave={handleCropMouseUp}
                  className="relative h-64 xl:h-72 w-full bg-white cursor-grab active:cursor-grabbing select-none overflow-hidden"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox={`${effectiveViewRects.preview.x.toFixed(1)} ${effectiveViewRects.preview.y.toFixed(1)} ${effectiveViewRects.preview.w.toFixed(1)} ${effectiveViewRects.preview.h.toFixed(1)}`}
                    preserveAspectRatio="xMidYMid meet"
                    className="absolute inset-0 w-full h-full block"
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
                  </svg>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox={`${effectiveViewRects.pdf.x.toFixed(1)} ${effectiveViewRects.pdf.y.toFixed(1)} ${effectiveViewRects.pdf.w.toFixed(1)} ${effectiveViewRects.pdf.h.toFixed(1)}`}
                    preserveAspectRatio="xMidYMid meet"
                    className="absolute inset-0 w-full h-full block opacity-50 mix-blend-multiply pointer-events-none"
                  >
                    <image
                      href={REFERENCE_PDF_IMAGE_PATH}
                      x={0}
                      y={0}
                      width={REFERENCE_PDF_PIXEL_WIDTH}
                      height={REFERENCE_PDF_PIXEL_HEIGHT}
                      preserveAspectRatio="none"
                    />
                  </svg>
                </div>
              </div>
            )}

            {/* Detected Bar Marks inside the Selected Area */}
            {detectedBars.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[11px] font-semibold text-slate-600">Bars in crop:</span>
                {detectedBars.map((bm) => (
                  <button
                    key={bm}
                    type="button"
                    onClick={() => onSelectBar(selectedBar === bm ? null : bm)}
                    className={`px-2 py-0.5 text-[11px] font-mono font-bold rounded border transition-colors ${
                      selectedBar === bm
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    ({bm})
                  </button>
                ))}
              </div>
            )}

            {/* Message Box for Explaining Discrepancies / Corrections */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="crop-correction-message"
                  className="text-xs font-bold text-slate-800"
                >
                  Comparison / Correction Message
                </label>
                <span className="text-[11px] font-mono text-slate-500">
                  {autoSyncState === 'syncing'
                    ? 'Syncing crop...'
                    : autoSyncState === 'synced'
                      ? 'Auto-saved to workspace · '
                      : ''}
                  SVG [{Math.round(effectiveViewRects.preview.x)},{' '}
                  {Math.round(effectiveViewRects.preview.y)},{' '}
                  {Math.round(effectiveViewRects.preview.w)}×
                  {Math.round(effectiveViewRects.preview.h)}]
                </span>
              </div>

              <textarea
                id="crop-correction-message"
                rows={3}
                value={message}
                onChange={(e) => onMessageChange(e.target.value)}
                placeholder="Write what needs correcting in this selected area compared to the PDF crop (e.g., bar d3 hook, spacing arrow, callout position, or dimension text)..."
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 resize-y"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={aiComparing}
                  onClick={handleAiCompareAndFix}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded hover:bg-blue-800 transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiComparing ? 'AI Comparing...' : 'AI Compare & Fix'}
                </button>

                <button
                  type="button"
                  disabled={savingToWorkspace}
                  onClick={handleSaveToWorkspace}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingToWorkspace ? 'Saving...' : 'Save Crop'}
                </button>

                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded hover:bg-slate-200 transition-colors"
                >
                  {copiedState ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={exportingPng}
                  onClick={handleDownloadComparisonPng}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {exportingPng ? 'PNG...' : 'PNG'}
                </button>
              </div>

              {aiCompareResult && (
                <div
                  role="status"
                  className="p-2.5 bg-blue-50/60 border border-blue-200 rounded-md space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      AI Visual Comparison
                      {aiCompareResult.appliedVarKeys.length + aiCompareResult.appliedTextKeys.length > 0
                        ? ` · Applied ${aiCompareResult.appliedVarKeys.length + aiCompareResult.appliedTextKeys.length} Fix(es)`
                        : ''}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {aiCompareResult.previousParams && (
                        <button
                          type="button"
                          onClick={() => {
                            onRestoreParamsSnapshot(aiCompareResult.previousParams!);
                            setAiCompareResult((prev) =>
                              prev ? { ...prev, previousParams: null, appliedVarKeys: [], appliedTextKeys: [] } : null
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100"
                        >
                          <Undo2 className="w-3 h-3" />
                          Undo
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Dismiss AI comparison result"
                        onClick={() => setAiCompareResult(null)}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {(aiCompareResult.appliedVarKeys.length > 0 ||
                    aiCompareResult.appliedTextKeys.length > 0) && (
                    <div className="text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
                      Updated:{' '}
                      {[...aiCompareResult.appliedVarKeys, ...aiCompareResult.appliedTextKeys].join(', ')}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-800 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                    {aiCompareResult.reply}
                  </div>
                </div>
              )}

              {lastSavedPath && (
                <div
                  role="status"
                  className="p-2 bg-emerald-50 border border-emerald-200 rounded text-[11px] text-emerald-900"
                >
                  Saved crop:{' '}
                  <span className="font-mono font-semibold">{lastSavedPath}</span>
                </div>
              )}

              {saveError && (
                <div
                  role="alert"
                  className="p-2 bg-red-50 border border-red-200 rounded text-[11px] text-red-800"
                >
                  {saveError}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded-md text-xs text-slate-600 space-y-2">
            <p className="font-semibold text-slate-800">No area selected yet</p>
            <p>
              Click <strong>Select Area</strong> in the drawing toolbar and drag a box with your left mouse button over any part of the drawing. That preview crop and the corresponding region of the provided reference PDF will appear here side-by-side so you can save the crop images and your message directly to the workspace.
            </p>
          </div>
        )}

        {/* Saved Workspace Crop Images & Messages Queue */}
        {savedNotes.length > 0 && (
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-800">
                Saved Workspace Crops ({savedNotes.length})
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    const allText = savedNotes
                      .map((n, i) => `#${i + 1} ` + formatCropCorrectionBrief(n, params))
                      .join('\n\n');
                    await copyTextSafe(allText);
                    setCopiedState(true);
                    setTimeout(() => setCopiedState(false), 2000);
                  }}
                  className="text-[11px] font-semibold text-blue-700 hover:underline"
                >
                  Copy All Notes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllNotes();
                    setLastSavedPath(null);
                  }}
                  className="text-[11px] font-semibold text-red-700 hover:underline"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {savedNotes.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onRestoreNote(item)}
                      className="text-left font-semibold text-slate-900 hover:text-blue-700 truncate"
                    >
                      {item.regionLabel}
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono text-slate-400">
                        {item.createdAt.includes('T')
                          ? new Date(item.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : item.createdAt}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete saved crop for ${item.regionLabel}`}
                        onClick={() => onDeleteNote(item.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {item.files?.publicComparisonUrl && (
                    <button
                      type="button"
                      onClick={() => onRestoreNote(item)}
                      aria-label={`Restore saved crop ${item.regionLabel}`}
                      className="block w-full border border-slate-200 rounded overflow-hidden bg-white hover:border-slate-400 transition-colors"
                    >
                      <img
                        src={item.files.publicComparisonUrl}
                        alt={`Saved side-by-side crop for ${item.regionLabel}`}
                        className="w-full h-auto block"
                      />
                    </button>
                  )}

                  <p className="text-slate-700 whitespace-pre-wrap break-words">{item.message}</p>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-slate-500">
                    {item.detectedBars.length > 0 && (
                      <span>Bars: {item.detectedBars.join(', ')}</span>
                    )}
                    {item.files?.comparisonPath && (
                      <span className="truncate">{item.files.comparisonPath}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
