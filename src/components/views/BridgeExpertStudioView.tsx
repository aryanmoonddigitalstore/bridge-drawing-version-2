import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Crop,
  FileUp,
  GitCommitHorizontal,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { DeclarativeBridgeTemplate } from '../../model/bridgeTemplates';
import {
  ActiveWorkspaceContextPayload,
  AiProviderId,
  ContinuousChatSession,
  ExpertChatMessage,
  ExpertTaskMode,
  KnowledgeBaseStore,
  KnowledgeRuleEntry,
  PdfZoomCropArtifact,
} from '../../model/promptCacheEngine';

interface UploadedPdfPage {
  pageNumber: number;
  url: string;
  widthPx: number;
  heightPx: number;
}

interface UploadedPdfDrawing {
  id: string;
  fileName: string;
  createdAt: string;
  pages: UploadedPdfPage[];
  crops: PdfZoomCropArtifact[];
}

interface AiStatusResponse {
  providers: {
    deepseek: { configured: boolean; model: string };
    deepseekPro: { configured: boolean; model: string };
    flash: { configured: boolean; model: string };
  };
  cachePrefix: {
    epochId: number;
    prefixHash: string;
    estimatedStaticPrefixTokens: number;
    committedRulesCount: number;
    pendingRulesCount: number;
  };
  hasLatestComparisonCrop: boolean;
}

interface BridgeExpertStudioViewProps {
  workspaceContext: Omit<ActiveWorkspaceContextPayload, 'taskMode'>;
  initialDraftBrief?: string;
  onClearInitialDraftBrief?: () => void;
  onCaptureCurrentSheetPng?: () => Promise<string | null>;
  onApplyVariablePatch: (
    targetTemplateId: string | undefined,
    patch?: Record<string, number>,
    textPatch?: Record<string, string>
  ) => void;
  onLoadGeneratedTemplate: (tpl: DeclarativeBridgeTemplate) => void;
  onCustomTemplatesSynced: (templates: DeclarativeBridgeTemplate[]) => void;
}

export const BridgeExpertStudioView: React.FC<BridgeExpertStudioViewProps> = ({
  workspaceContext,
  initialDraftBrief,
  onClearInitialDraftBrief,
  onCaptureCurrentSheetPng,
  onApplyVariablePatch,
  onLoadGeneratedTemplate,
  onCustomTemplatesSynced,
}) => {
  const [provider, setProvider] = useState<AiProviderId>('deepseek');
  const [taskMode, setTaskMode] = useState<ExpertTaskMode>('consult');
  const [input, setInput] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [uploadingPdf, setUploadingPdf] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [session, setSession] = useState<ContinuousChatSession>({
    sessionId: 'bridge-expert-main',
    compactionSummary: '',
    compactionCount: 0,
    messages: [],
    cumulativePromptTokens: 0,
    cumulativeCachedTokens: 0,
  });
  const [kb, setKb] = useState<KnowledgeBaseStore>({
    epochId: 1,
    lastCommittedAt: '',
    customInstructions: '',
    committedRules: [],
    pendingRules: [],
  });

  // Custom Instructions state
  const [customInstrDraft, setCustomInstrDraft] = useState<string>('');
  const [savingInstr, setSavingInstr] = useState<boolean>(false);
  const [instrSavedToast, setInstrSavedToast] = useState<boolean>(false);

  // PDF Drawings & Interactive Drag-to-Crop state
  const [pdfDrawings, setPdfDrawings] = useState<UploadedPdfDrawing[]>([]);
  const [activePdfId, setActivePdfId] = useState<string | null>(null);
  const [activePdfPage, setActivePdfPage] = useState<number>(1);
  const [attachPdfToChat, setAttachPdfToChat] = useState<boolean>(true);
  const [selectedCropIds, setSelectedCropIds] = useState<string[]>([]);
  const [zoomedCropPreview, setZoomedCropPreview] = useState<PdfZoomCropArtifact | null>(null);
  const [creatingCrop, setCreatingCrop] = useState<boolean>(false);
  const [dragBox, setDragBox] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);

  // Optional sheet comparison crop attachment
  const [attachLatestCrop, setAttachLatestCrop] = useState<boolean>(false);

  // Right pane tab: PDF & Zoom | Instructions | Knowledge
  const [rightTab, setRightTab] = useState<'pdf' | 'instructions' | 'kb'>('pdf');
  const [addingRule, setAddingRule] = useState<boolean>(false);
  const [newRuleTitle, setNewRuleTitle] = useState<string>('');
  const [newRuleCat, setNewRuleCat] = useState<KnowledgeRuleEntry['category']>('project_standard');
  const [newRuleContent, setNewRuleContent] = useState<string>('');
  const [appliedMessageIds, setAppliedMessageIds] = useState<Record<string, boolean>>({});

  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfCanvasRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activePdfDoc = pdfDrawings.find((d) => d.id === activePdfId) ?? pdfDrawings[0] ?? null;
  const activePageObj =
    activePdfDoc?.pages.find((p) => p.pageNumber === activePdfPage) ??
    activePdfDoc?.pages[0] ??
    null;

  const refreshServerState = async () => {
    try {
      const [stRes, kbRes, sesRes, pdfRes] = await Promise.all([
        fetch('/api/ai/status'),
        fetch('/api/knowledge'),
        fetch('/api/ai/session'),
        fetch('/api/pdf-drawings'),
      ]);
      if (stRes.ok) {
        const stData = await stRes.json();
        if (stData?.ok) setAiStatus(stData);
      }
      if (kbRes.ok) {
        const kbData = await kbRes.json();
        if (kbData?.ok && kbData.kb) {
          setKb(kbData.kb);
          setCustomInstrDraft(kbData.kb.customInstructions ?? '');
        }
      }
      if (sesRes.ok) {
        const sesData = await sesRes.json();
        if (sesData?.ok && sesData.session) {
          setSession(sesData.session);
        }
      }
      if (pdfRes.ok) {
        const pdfData = await pdfRes.json();
        if (pdfData?.ok && Array.isArray(pdfData.drawings)) {
          setPdfDrawings(pdfData.drawings);
          if (pdfData.drawings.length > 0 && !activePdfId) {
            setActivePdfId(pdfData.drawings[0].id);
            setActivePdfPage(1);
          }
        }
      }
    } catch {
      // Ignore transient startup errors
    }
  };

  useEffect(() => {
    refreshServerState();
  }, []);

  useEffect(() => {
    if (initialDraftBrief && initialDraftBrief.trim()) {
      setInput(initialDraftBrief);
      setTaskMode('generate_template');
      onClearInitialDraftBrief?.();
    }
  }, [initialDraftBrief, onClearInitialDraftBrief]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.messages.length, sending]);

  const handleUploadPdfOrImage: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result !== 'string') return;
        const resp = await fetch('/api/pdf-drawings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            fileDataUrl: reader.result,
          }),
        });
        const data = await resp.json();
        if (!resp.ok || !data?.ok) {
          setErrorMsg(data?.error || 'Could not process uploaded PDF/drawing.');
          return;
        }
        if (Array.isArray(data.drawings)) setPdfDrawings(data.drawings);
        if (data.drawing) {
          setActivePdfId(data.drawing.id);
          setActivePdfPage(1);
          setAttachPdfToChat(true);
          setSelectedCropIds([]);
          setRightTab('pdf');
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'PDF upload failed.');
      } finally {
        setUploadingPdf(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeletePdfDoc = async (docId: string) => {
    try {
      const resp = await fetch(`/api/pdf-drawings/${encodeURIComponent(docId)}`, {
        method: 'DELETE',
      });
      const data = await resp.json();
      if (resp.ok && Array.isArray(data.drawings)) {
        setPdfDrawings(data.drawings);
        if (activePdfId === docId) {
          setActivePdfId(data.drawings[0]?.id ?? null);
          setActivePdfPage(1);
          setSelectedCropIds([]);
        }
      }
    } catch {
      // Ignore
    }
  };

  const handlePdfPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (e.button !== 0 || !pdfCanvasRef.current || !activePdfDoc) return;
    const rect = pdfCanvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setDragBox({ startX: x, startY: y, curX: x, curY: y });
  };

  const handlePdfPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!dragBox || !pdfCanvasRef.current) return;
    const rect = pdfCanvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setDragBox((prev) => (prev ? { ...prev, curX: x, curY: y } : null));
  };

  const handlePdfPointerUp: React.PointerEventHandler<HTMLDivElement> = async () => {
    if (!dragBox || !activePdfDoc) {
      setDragBox(null);
      return;
    }
    const xPct = Math.min(dragBox.startX, dragBox.curX);
    const yPct = Math.min(dragBox.startY, dragBox.curY);
    const wPct = Math.abs(dragBox.curX - dragBox.startX);
    const hPct = Math.abs(dragBox.curY - dragBox.startY);
    setDragBox(null);

    if (wPct < 4 || hPct < 4) return;
    setCreatingCrop(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/pdf-drawings/${encodeURIComponent(activePdfDoc.id)}/crop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageNumber: activePageObj?.pageNumber ?? 1,
          xPct,
          yPct,
          wPct,
          hPct,
          label: `Crop #${activePdfDoc.crops.length + 1}`,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data?.ok) {
        if (Array.isArray(data.drawings)) setPdfDrawings(data.drawings);
        if (data.crop) {
          setSelectedCropIds((prev) => [data.crop.id, ...prev].slice(0, 3));
          setAttachPdfToChat(true);
        }
      }
    } catch {
      setErrorMsg('Failed to crop PDF area.');
    } finally {
      setCreatingCrop(false);
    }
  };

  const toggleSelectCrop = (cropId: string) => {
    setSelectedCropIds((prev) =>
      prev.includes(cropId) ? prev.filter((id) => id !== cropId) : [cropId, ...prev].slice(0, 3)
    );
  };

  const handleSendMessage = async (
    overrideText?: string,
    overrideMode?: ExpertTaskMode,
    options?: { includeCurrentSheetPreview?: boolean; forceSavedCropPair?: boolean }
  ) => {
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend || sending) return;
    const activeMode = overrideMode ?? taskMode;

    setSending(true);
    setErrorMsg(null);
    if (!overrideText) setInput('');

    try {
      let comparePreviewPngBase64: string | undefined;
      if (
        (options?.includeCurrentSheetPreview || activeMode === 'compare_fix') &&
        !options?.forceSavedCropPair &&
        !attachLatestCrop &&
        onCaptureCurrentSheetPng
      ) {
        const captured = await onCaptureCurrentSheetPng();
        if (captured) comparePreviewPngBase64 = captured;
      }

      const useSavedCropPair = Boolean(options?.forceSavedCropPair || attachLatestCrop);

      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          provider,
          taskMode: activeMode,
          workspaceContext,
          comparePreviewPngBase64,
          compareRegionLabel: workspaceContext.activeTemplateName,
          pdfDocId: !useSavedCropPair && attachPdfToChat && activePdfDoc ? activePdfDoc.id : undefined,
          pdfPageNumber: activePageObj?.pageNumber ?? 1,
          selectedCropIds: !useSavedCropPair && attachPdfToChat && activePdfDoc ? selectedCropIds : [],
          attachLatestWorkspaceCrop: useSavedCropPair,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Request failed.');
        if (!overrideText) setInput(textToSend);
        return;
      }

      if (data.session) setSession(data.session);
      if (data.kb) setKb(data.kb);
      if (Array.isArray(data.customTemplates)) onCustomTemplatesSynced(data.customTemplates);
      if (Array.isArray(data.drawings)) setPdfDrawings(data.drawings);
      setAttachLatestCrop(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error.');
      if (!overrideText) setInput(textToSend);
    } finally {
      setSending(false);
    }
  };

  const handleSaveCustomInstructions = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInstr(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/knowledge/instructions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customInstructions: customInstrDraft }),
      });
      const data = await resp.json();
      if (resp.ok && data?.ok) {
        setKb(data.kb);
        setInstrSavedToast(true);
        setTimeout(() => setInstrSavedToast(false), 2000);
      }
    } catch {
      setErrorMsg('Failed to save custom instructions.');
    } finally {
      setSavingInstr(false);
    }
  };

  const handleAddKnowledgeRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleTitle.trim() || !newRuleContent.trim()) return;
    try {
      const resp = await fetch('/api/knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newRuleTitle.trim(),
          category: newRuleCat,
          content: newRuleContent.trim(),
          commitImmediately: false,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data?.ok) {
        setKb(data.kb);
        setNewRuleTitle('');
        setNewRuleContent('');
        setAddingRule(false);
      }
    } catch {
      setErrorMsg('Failed to save rule.');
    }
  };

  const handleCommitEpoch = async () => {
    const resp = await fetch('/api/knowledge/commit-epoch', { method: 'POST' });
    const data = await resp.json();
    if (resp.ok && data?.ok) setKb(data.kb);
  };

  const handleToggleRule = async (rule: KnowledgeRuleEntry) => {
    const resp = await fetch(`/api/knowledge/${encodeURIComponent(rule.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !rule.enabled }),
    });
    const data = await resp.json();
    if (resp.ok && data?.ok) setKb(data.kb);
  };

  const handleDeleteRule = async (id: string) => {
    const resp = await fetch(`/api/knowledge/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await resp.json();
    if (resp.ok && data?.ok) setKb(data.kb);
  };

  const handleResetSession = async () => {
    const resp = await fetch('/api/ai/session', { method: 'DELETE' });
    const data = await resp.json();
    if (resp.ok && data?.ok) setSession(data.session);
  };

  const cacheHitPct =
    session.cumulativePromptTokens > 0
      ? Math.round((session.cumulativeCachedTokens / session.cumulativePromptTokens) * 100)
      : null;

  const pageCrops = activePdfDoc
    ? activePdfDoc.crops.filter((c) => c.pageNumber === (activePageObj?.pageNumber ?? 1))
    : [];

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5 overflow-hidden">
      {/* Left 7 Columns: Streamlined AI Chat */}
      <section
        aria-label="AI Bridge Expert Chat"
        className="lg:col-span-7 bg-white border border-slate-200 rounded-lg flex flex-col min-h-0 overflow-hidden"
      >
        {/* Compact Header Bar */}
        <div className="px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div
            className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md"
            role="group"
            aria-label="AI Provider"
          >
            {(
              [
                { id: 'deepseek', label: 'DeepSeek Flash 4.1' },
                { id: 'deepseek_pro', label: 'DeepSeek V4 Pro' },
                { id: 'flash', label: 'Gemini Flash' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProvider(p.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  provider === p.id
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label="Task mode"
            >
              {(
                [
                  { id: 'consult', label: 'Chat' },
                  { id: 'compare_fix', label: 'Compare & Fix' },
                  { id: 'configure_drawing', label: 'Edit Template' },
                  { id: 'generate_template', label: 'New Template' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTaskMode(m.id)}
                  className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    taskMode === m.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {session.messages.length > 0 && (
              <button
                type="button"
                onClick={handleResetSession}
                title="Clear chat"
                className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-slate-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          {session.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10 space-y-2">
              <div className="text-sm font-semibold text-slate-900">
                Upload a PDF drawing or ask a bridge engineering question
              </div>
              <p className="text-xs text-slate-500 max-w-md">
                The AI can zoom-crop regions of your PDF drawing to read small dimensions, edit the
                active template, or generate a new multi-view 2D template.
              </p>
            </div>
          ) : (
            session.messages.map((msg) => {
              const varPatchCount = msg.suggestedVariablePatch
                ? Object.keys(msg.suggestedVariablePatch).length
                : 0;
              const textPatchCount = msg.suggestedTextPatch
                ? Object.keys(msg.suggestedTextPatch).length
                : 0;
              const hasPatch = varPatchCount + textPatchCount > 0;
              const hasTemplate = Boolean(msg.generatedTemplate);
              const isApplied = Boolean(appliedMessageIds[msg.id]);

              return (
                <div
                  key={msg.id}
                  className={`p-3 rounded-md border text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-slate-50 border-slate-200 ml-8'
                      : 'bg-white border-slate-300 mr-4'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-900">
                        {msg.role === 'user' ? 'You' : msg.providerUsed || 'AI'}
                      </span>
                      {msg.attachedImageLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-700 truncate max-w-[260px]">
                            {msg.attachedImageLabel}
                          </span>
                        </>
                      )}
                    </div>
                    {msg.cacheTelemetry && (
                      <span className="font-mono tabular-nums text-slate-400">
                        Cache {msg.cacheTelemetry.cacheHitRatioPct}%
                      </span>
                    )}
                  </div>

                  <div className="whitespace-pre-wrap text-slate-800">{msg.content}</div>

                  {/* Inline AI Zoomed PDF Crops Strip */}
                  {msg.aiZoomCrops && msg.aiZoomCrops.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-600">
                        AI Zoomed PDF Crops ({msg.aiZoomCrops.length})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {msg.aiZoomCrops.map((crop) => (
                          <button
                            key={crop.id}
                            type="button"
                            onClick={() => {
                              setZoomedCropPreview(crop);
                              setRightTab('pdf');
                            }}
                            className="group border border-slate-200 rounded overflow-hidden hover:border-blue-600 transition-colors text-left"
                          >
                            <img
                              src={crop.url}
                              alt={crop.label}
                              className="h-16 w-28 object-cover bg-slate-50"
                            />
                            <div className="px-1.5 py-0.5 text-[10px] font-medium text-slate-700 truncate max-w-[112px]">
                              {crop.label}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(hasPatch || hasTemplate) && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      {hasPatch && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyVariablePatch(
                              msg.suggestedTargetTemplateId,
                              msg.suggestedVariablePatch,
                              msg.suggestedTextPatch
                            );
                            setAppliedMessageIds((prev) => ({ ...prev, [msg.id]: true }));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800"
                        >
                          {isApplied ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                          {isApplied
                            ? 'Applied'
                            : `Apply ${varPatchCount + textPatchCount} Fix(es)`}
                        </button>
                      )}

                      {hasTemplate && msg.generatedTemplate && (
                        <button
                          type="button"
                          onClick={() => onLoadGeneratedTemplate(msg.generatedTemplate!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded hover:bg-blue-800"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          {msg.generatedTemplate.id === workspaceContext.activeTemplateId
                            ? `Update "${msg.generatedTemplate.name}"`
                            : `Open "${msg.generatedTemplate.name}"`}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="p-2.5 rounded border border-slate-200 bg-slate-50 text-xs text-slate-600">
              Analyzing drawing &amp; checking zoom details...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mx-3 mb-2 px-2.5 py-1.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded flex items-center justify-between gap-2"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setErrorMsg(null)}
              className="text-red-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Compact Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-2.5 border-t border-slate-200 bg-slate-50 space-y-2 shrink-0"
        >
          {attachPdfToChat && activePdfDoc && (
            <div className="flex items-center justify-between px-2.5 py-1 bg-white border border-slate-200 rounded text-[11px] text-slate-700">
              <span className="truncate">
                Attached PDF: <strong>{activePdfDoc.fileName}</strong> (Page{' '}
                {activePageObj?.pageNumber ?? 1}
                {selectedCropIds.length > 0 ? ` + ${selectedCropIds.length} crop(s)` : ''})
              </span>
              <button
                type="button"
                onClick={() => setAttachPdfToChat(false)}
                className="text-slate-500 hover:text-red-700 ml-2 shrink-0"
              >
                Detach
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              aria-label="Message AI Bridge Expert"
              placeholder="Ask a question, describe edits to the active template, or ask AI to zoom-crop your PDF and build a new template..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              className="flex-1 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploadingPdf}
                onClick={() => pdfFileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100"
              >
                <FileUp className="w-3.5 h-3.5" />
                {uploadingPdf ? 'Rendering PDF...' : 'Add PDF / Image'}
              </button>
              <input
                ref={pdfFileInputRef}
                type="file"
                accept="application/pdf,.pdf,image/png,image/jpeg,image/webp"
                onChange={handleUploadPdfOrImage}
                className="hidden"
              />

              {activePdfDoc && !attachPdfToChat && (
                <button
                  type="button"
                  onClick={() => setAttachPdfToChat(true)}
                  className="px-2 py-1 text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100"
                >
                  Attach PDF
                </button>
              )}

              {aiStatus?.hasLatestComparisonCrop && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachLatestCrop((v) => {
                      const next = !v;
                      if (next) setTaskMode('compare_fix');
                      return next;
                    });
                  }}
                  className={`px-2 py-1 border rounded ${
                    attachLatestCrop
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {attachLatestCrop ? 'Sheet vs PDF Crop On' : 'Compare Sheet Crop'}
                </button>
              )}
            </div>

            <span className="font-mono tabular-nums">
              Epoch #{kb.epochId}
              {cacheHitPct !== null ? ` · Cache ${cacheHitPct}%` : ''}
            </span>
          </div>
        </form>
      </section>

      {/* Right 5 Columns: PDF Viewer & Zoom Cropper | Custom Instructions | Knowledge */}
      <aside
        aria-label="PDF Cropper, Custom Instructions and Knowledge Base"
        className="lg:col-span-5 bg-white border border-slate-200 rounded-lg flex flex-col min-h-0 overflow-hidden"
      >
        <div className="p-2 border-b border-slate-200 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-md" role="tablist">
            {(
              [
                { id: 'pdf', label: `PDF & Zoom (${activePdfDoc?.crops.length ?? 0})` },
                { id: 'instructions', label: 'Instructions' },
                {
                  id: 'kb',
                  label: `Knowledge (${kb.committedRules.length + kb.pendingRules.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={rightTab === tab.id}
                onClick={() => setRightTab(tab.id)}
                className={`py-1.5 px-2 text-xs font-semibold rounded transition-colors whitespace-nowrap truncate ${
                  rightTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: PDF Drawing Viewer & Interactive / AI Zoom Cropper */}
        {rightTab === 'pdf' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {!activePdfDoc ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <div className="text-xs font-semibold text-slate-900">
                  No PDF drawing uploaded yet
                </div>
                <p className="text-xs text-slate-500 max-w-xs">
                  Upload any bridge drawing PDF (or image). Drag on the sheet to zoom-crop areas, or
                  let the AI crop regions automatically.
                </p>
                <button
                  type="button"
                  disabled={uploadingPdf}
                  onClick={() => pdfFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  {uploadingPdf ? 'Rendering PDF...' : 'Upload PDF Drawing'}
                </button>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col overflow-y-auto p-3 space-y-3">
                {/* Document & Page Selector */}
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label="Select uploaded PDF drawing"
                    value={activePdfDoc.id}
                    onChange={(e) => {
                      setActivePdfId(e.target.value);
                      setActivePdfPage(1);
                      setSelectedCropIds([]);
                      setZoomedCropPreview(null);
                    }}
                    className="flex-1 min-w-0 px-2 py-1 text-xs font-medium bg-slate-50 border border-slate-300 rounded truncate"
                  >
                    {pdfDrawings.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fileName} ({d.pages.length}p)
                      </option>
                    ))}
                  </select>

                  {activePdfDoc.pages.length > 1 && (
                    <select
                      aria-label="Select PDF page"
                      value={activePageObj?.pageNumber ?? 1}
                      onChange={(e) => setActivePdfPage(Number(e.target.value))}
                      className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                    >
                      {activePdfDoc.pages.map((p) => (
                        <option key={p.pageNumber} value={p.pageNumber}>
                          P.{p.pageNumber}
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    aria-label="Upload another PDF"
                    onClick={() => pdfFileInputRef.current?.click()}
                    className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${activePdfDoc.fileName}`}
                    onClick={() => handleDeletePdfDoc(activePdfDoc.id)}
                    className="p-1.5 text-slate-500 hover:text-red-700 border border-slate-200 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Interactive Drag-to-Crop PDF Page Image */}
                {activePageObj && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Crop className="w-3 h-3" />
                        Drag on image to crop zoom area
                      </span>
                      <span className="font-mono tabular-nums">
                        {activePageObj.widthPx}×{activePageObj.heightPx}px
                      </span>
                    </div>

                    <div
                      ref={pdfCanvasRef}
                      onPointerDown={handlePdfPointerDown}
                      onPointerMove={handlePdfPointerMove}
                      onPointerUp={handlePdfPointerUp}
                      onPointerLeave={() => {
                        if (dragBox) setDragBox(null);
                      }}
                      className="relative w-full border border-slate-300 rounded overflow-hidden bg-slate-100 select-none cursor-crosshair"
                    >
                      <img
                        src={activePageObj.url}
                        alt={`${activePdfDoc.fileName} Page ${activePageObj.pageNumber}`}
                        draggable={false}
                        className="w-full h-auto block pointer-events-none"
                      />

                      {/* Existing User & AI Zoom Boxes */}
                      {pageCrops.map((crop) => {
                        const isSelected = selectedCropIds.includes(crop.id);
                        return (
                          <div
                            key={crop.id}
                            style={{
                              left: `${crop.rectPct.xPct}%`,
                              top: `${crop.rectPct.yPct}%`,
                              width: `${crop.rectPct.wPct}%`,
                              height: `${crop.rectPct.hPct}%`,
                            }}
                            className={`absolute pointer-events-none border-2 ${
                              crop.createdBy === 'ai'
                                ? 'border-blue-600 bg-blue-500/10'
                                : isSelected
                                  ? 'border-emerald-600 bg-emerald-500/10'
                                  : 'border-slate-700/70 bg-slate-900/5'
                            }`}
                          >
                            <span
                              className={`absolute -top-4 left-0 px-1 text-[9px] font-semibold text-white whitespace-nowrap ${
                                crop.createdBy === 'ai' ? 'bg-blue-600' : 'bg-slate-800'
                              }`}
                            >
                              {crop.createdBy === 'ai' ? 'AI: ' : ''}
                              {crop.label}
                            </span>
                          </div>
                        );
                      })}

                      {/* Active Drag Marquee */}
                      {dragBox && (
                        <div
                          style={{
                            left: `${Math.min(dragBox.startX, dragBox.curX)}%`,
                            top: `${Math.min(dragBox.startY, dragBox.curY)}%`,
                            width: `${Math.abs(dragBox.curX - dragBox.startX)}%`,
                            height: `${Math.abs(dragBox.curY - dragBox.startY)}%`,
                          }}
                          className="absolute border-2 border-dashed border-blue-600 bg-blue-500/15 pointer-events-none"
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Quick AI Actions on this PDF */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => {
                      setAttachPdfToChat(true);
                      setAttachLatestCrop(false);
                      setTaskMode('compare_fix');
                      handleSendMessage(
                        'Compare IMAGE 1 (Current Active CAD Drawing Sheet) against IMAGE 2 (this uploaded PDF drawing). Zoom-crop any small dimensions or bar callouts on the PDF if needed, list all visual discrepancies, and output exact template corrections in bridgecad_action.',
                        'compare_fix',
                        { includeCurrentSheetPreview: true }
                      );
                    }}
                    className="px-2 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors"
                  >
                    Compare &amp; Fix
                  </button>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => {
                      setAttachPdfToChat(true);
                      setAttachLatestCrop(false);
                      setTaskMode('configure_drawing');
                      handleSendMessage(
                        'Inspect this uploaded PDF drawing. Zoom-crop any small dimension, section, or bar schedule areas first if needed, then edit the active template variables to match this PDF.',
                        'configure_drawing'
                      );
                    }}
                    className="px-2 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                  >
                    Edit Template
                  </button>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => {
                      setAttachPdfToChat(true);
                      setAttachLatestCrop(false);
                      setTaskMode('generate_template');
                      handleSendMessage(
                        'Inspect this uploaded PDF drawing. Zoom-crop key sections, dimensions, and bar schedule tables first if needed, then create a new parametric multi-view 2D template matching this drawing.',
                        'generate_template'
                      );
                    }}
                    className="px-2 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors"
                  >
                    New Template
                  </button>
                </div>

                {/* Zoomed Crop Preview */}
                {zoomedCropPreview && (
                  <div className="border border-blue-300 rounded p-2 bg-slate-50 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-900 truncate">
                        {zoomedCropPreview.createdBy === 'ai' ? 'AI Zoom · ' : 'Crop · '}
                        {zoomedCropPreview.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoomedCropPreview(null)}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <img
                      src={zoomedCropPreview.url}
                      alt={zoomedCropPreview.label}
                      className="w-full max-h-52 object-contain bg-white border border-slate-200 rounded"
                    />
                  </div>
                )}

                {/* Saved Crops Strip */}
                {(pageCrops.length > 0 || creatingCrop) && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-700">
                      {creatingCrop
                        ? 'Cropping area...'
                        : `Zoomed Crops (${pageCrops.length}) — click to attach`}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {pageCrops.map((crop) => {
                        const selected = selectedCropIds.includes(crop.id);
                        return (
                          <div
                            key={crop.id}
                            className={`border rounded overflow-hidden ${
                              selected ? 'border-emerald-600 ring-1 ring-emerald-600' : 'border-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleSelectCrop(crop.id)}
                              className="w-full block bg-slate-50"
                            >
                              <img
                                src={crop.url}
                                alt={crop.label}
                                className="w-full h-20 object-cover"
                              />
                            </button>
                            <div className="px-2 py-1 flex items-center justify-between gap-1 text-[10px] bg-white">
                              <span className="truncate font-medium text-slate-800">
                                {crop.createdBy === 'ai' ? 'AI · ' : ''}
                                {crop.label}
                              </span>
                              <button
                                type="button"
                                aria-label={`Inspect ${crop.label}`}
                                onClick={() => setZoomedCropPreview(crop)}
                                className="text-slate-500 hover:text-blue-700 shrink-0"
                              >
                                <ZoomIn className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Persistent Custom Instructions for the AI */}
        {rightTab === 'instructions' && (
          <form
            onSubmit={handleSaveCustomInstructions}
            className="flex-1 min-h-0 flex flex-col p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <label htmlFor="ai-custom-instructions" className="text-xs font-semibold text-slate-900">
                Custom AI Instructions
              </label>
              {instrSavedToast && (
                <span className="text-[11px] font-medium text-emerald-700">Saved to prefix</span>
              )}
            </div>

            <textarea
              id="ai-custom-instructions"
              value={customInstrDraft}
              onChange={(e) => setCustomInstrDraft(e.target.value)}
              placeholder="Write persistent instructions for the AI (e.g. always follow IRC:112 Fe500D, keep clear cover 45mm, always zoom-crop bar schedule tables before editing templates, use compact bar marks...)"
              className="flex-1 min-h-[200px] w-full p-2.5 text-xs leading-relaxed bg-white border border-slate-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-slate-900"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Pinned in cached prompt prefix (Epoch #{kb.epochId})
              </span>
              <button
                type="submit"
                disabled={savingInstr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {savingInstr ? 'Saving...' : 'Save Instructions'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: Compact Knowledge Base */}
        {rightTab === 'kb' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-semibold text-slate-800">
                Epoch #{kb.epochId}
                {kb.pendingRules.length > 0 ? ` · ${kb.pendingRules.length} pending` : ''}
              </span>
              <div className="flex items-center gap-1.5">
                {kb.pendingRules.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCommitEpoch}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-blue-700 rounded hover:bg-blue-800"
                  >
                    <GitCommitHorizontal className="w-3 h-3" />
                    Commit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAddingRule((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100"
                >
                  <Plus className="w-3 h-3" />
                  Add
                </button>
              </div>
            </div>

            {addingRule && (
              <form
                onSubmit={handleAddKnowledgeRule}
                className="p-3 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0"
              >
                <input
                  type="text"
                  required
                  placeholder="Rule title"
                  value={newRuleTitle}
                  onChange={(e) => setNewRuleTitle(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
                <select
                  value={newRuleCat}
                  onChange={(e) => setNewRuleCat(e.target.value as KnowledgeRuleEntry['category'])}
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                >
                  <option value="project_standard">Project Standard</option>
                  <option value="irc_aashto_code">Code Clause</option>
                  <option value="rebar_detailing">Rebar Detailing</option>
                  <option value="cad_autolisp">CAD / AutoLISP</option>
                </select>
                <textarea
                  rows={2}
                  required
                  placeholder="Rule details..."
                  value={newRuleContent}
                  onChange={(e) => setNewRuleContent(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded resize-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingRule(false)}
                    className="px-2 py-1 text-xs text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 rounded"
                  >
                    Add Rule
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
              {kb.pendingRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-2 border border-blue-200 bg-blue-50/40 rounded text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{rule.title}</span>
                    <button
                      type="button"
                      aria-label={`Delete ${rule.title}`}
                      onClick={() => handleDeleteRule(rule.id)}
                      className="text-slate-400 hover:text-red-700"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600">{rule.content}</p>
                </div>
              ))}

              {kb.committedRules.map((rule) => (
                <div
                  key={rule.id}
                  className={`p-2 border rounded text-xs space-y-0.5 ${
                    rule.enabled ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 font-semibold text-slate-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={() => handleToggleRule(rule)}
                        className="accent-slate-900"
                      />
                      <span>{rule.title}</span>
                    </label>
                    <button
                      type="button"
                      aria-label={`Delete ${rule.title}`}
                      onClick={() => handleDeleteRule(rule.id)}
                      className="text-slate-400 hover:text-red-700"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 pl-5">{rule.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
