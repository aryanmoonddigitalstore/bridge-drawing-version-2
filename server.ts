import 'dotenv/config';
import { execFile } from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { Content, GoogleGenAI, Part } from '@google/genai';
import { DeclarativeBridgeTemplate } from './src/model/bridgeTemplates';
import { parseAndValidateHandover } from './src/model/designLineHandover';
import {
  ActiveWorkspaceContextPayload,
  AiProviderId,
  assemblePrefixCachedPrompt,
  buildFrozenSystemPrefix,
  commitPendingKnowledgeEpoch,
  compactSessionHistory,
  ContinuousChatSession,
  DEFAULT_SEED_KNOWLEDGE_RULES,
  ExpertChatMessage,
  ExpertTaskMode,
  extractExpertActionFromReply,
  KnowledgeBaseStore,
  KnowledgeRuleEntry,
  PdfZoomCropArtifact,
  PromptCacheTelemetry,
} from './src/model/promptCacheEngine';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const REVIEW_DIR = path.resolve(__dirname, 'public/review_crops');
const MANIFEST_PATH = path.join(REVIEW_DIR, 'submissions.json');
const ACTIVE_SELECTION_PATH = path.join(REVIEW_DIR, 'active_selection.json');

// Confined server-side data directory for Knowledge Base, Custom Templates, PDF Drawings & Chat Session
const DATA_DIR = path.resolve(__dirname, 'data');
const KB_FILE_PATH = path.join(DATA_DIR, 'knowledge_base.json');
const CUSTOM_TEMPLATES_PATH = path.join(DATA_DIR, 'custom_templates.json');
const CHAT_SESSION_PATH = path.join(DATA_DIR, 'chat_session.json');
const PDF_DRAWINGS_DIR = path.resolve(DATA_DIR, 'pdf_drawings');
const PDF_INDEX_PATH = path.join(PDF_DRAWINGS_DIR, 'index.json');

const DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/chat/completions';

function resolveDeepSeekModel(variant: 'flash' | 'pro' = 'flash'): string {
  if (variant === 'pro') return 'deepseek-v4-pro';
  const raw = (process.env.DEEPSEEK_MODEL ?? '').trim().toLowerCase();
  if (raw === 'deepseek-flash' || raw === 'deepseek-v4-pro') return raw;
  if (raw.includes('pro') && !raw.includes('flash')) return 'deepseek-v4-pro';
  // Automatically normalize provider-prefixed or legacy slugs (e.g. deepseek/deepseek-v4.1-flash-1017)
  return 'deepseek-flash';
}

interface WorkspaceCropSubmission {
  id: string;
  createdAt: string;
  regionId: string;
  regionLabel: string;
  svgRect: { x: number; y: number; w: number; h: number };
  pdfRect: { x: number; y: number; w: number; h: number };
  pdfAlign: { dx: number; dy: number; scale: number };
  detectedBars: string[];
  message: string;
  files: {
    previewPath: string;
    pdfPath: string;
    comparisonPath: string;
    publicComparisonUrl: string;
  };
}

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

function ensureDirs(): void {
  if (!fs.existsSync(REVIEW_DIR)) {
    fs.mkdirSync(REVIEW_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PDF_DRAWINGS_DIR)) {
    fs.mkdirSync(PDF_DRAWINGS_DIR, { recursive: true });
  }
}

function isConfinedToDir(targetPath: string, baseDir: string): boolean {
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(baseDir + path.sep);
}

function isRealSecretConfigured(val: string | undefined, placeholder?: string): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (placeholder && trimmed === placeholder) return false;
  return true;
}

// --- Review Crops Persistence ---

function readSubmissions(): WorkspaceCropSubmission[] {
  ensureDirs();
  if (!fs.existsSync(MANIFEST_PATH)) return [];
  try {
    const raw = fs.readFileSync(MANIFEST_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WorkspaceCropSubmission[]) : [];
  } catch {
    return [];
  }
}

function writeSubmissions(items: WorkspaceCropSubmission[]): void {
  ensureDirs();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(items, null, 2), 'utf-8');
}

function decodeBase64Payload(dataUrlOrB64: string): { mimeType: string; base64: string; buffer: Buffer } {
  const match = dataUrlOrB64.match(/^data:([a-zA-Z0-9/+.-]+);base64,([\s\S]+)$/);
  if (match) {
    const mimeType = match[1];
    const clean = match[2].trim();
    return { mimeType, base64: clean, buffer: Buffer.from(clean, 'base64') };
  }
  const idx = dataUrlOrB64.indexOf('base64,');
  const clean = idx >= 0 ? dataUrlOrB64.slice(idx + 7).trim() : dataUrlOrB64.trim();
  return { mimeType: 'image/png', base64: clean, buffer: Buffer.from(clean, 'base64') };
}

function syncLatestAliases(items: WorkspaceCropSubmission[]): void {
  const latestPreview = path.join(REVIEW_DIR, 'latest_preview.png');
  const latestPdf = path.join(REVIEW_DIR, 'latest_pdf.png');
  const latestComp = path.join(REVIEW_DIR, 'latest_comparison.png');

  if (items.length === 0) {
    for (const p of [latestPreview, latestPdf, latestComp]) {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    return;
  }

  const newest = items[0];
  const srcPreview = path.join(REVIEW_DIR, `${newest.id}_preview.png`);
  const srcPdf = path.join(REVIEW_DIR, `${newest.id}_pdf.png`);
  const srcComp = path.join(REVIEW_DIR, `${newest.id}_comparison.png`);

  if (fs.existsSync(srcPreview)) fs.copyFileSync(srcPreview, latestPreview);
  if (fs.existsSync(srcPdf)) fs.copyFileSync(srcPdf, latestPdf);
  if (fs.existsSync(srcComp)) fs.copyFileSync(srcComp, latestComp);
}

// --- Knowledge Base, Custom Templates & Continuous Session Persistence ---

function readKnowledgeBase(): KnowledgeBaseStore {
  ensureDirs();
  if (fs.existsSync(KB_FILE_PATH) && isConfinedToDir(KB_FILE_PATH, DATA_DIR)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(KB_FILE_PATH, 'utf-8')) as Partial<KnowledgeBaseStore>;
      if (
        parsed &&
        typeof parsed.epochId === 'number' &&
        Array.isArray(parsed.committedRules) &&
        Array.isArray(parsed.pendingRules)
      ) {
        return {
          epochId: parsed.epochId,
          lastCommittedAt: parsed.lastCommittedAt || '2026-01-01T00:00:00.000Z',
          customInstructions:
            typeof parsed.customInstructions === 'string' ? parsed.customInstructions : '',
          committedRules: parsed.committedRules,
          pendingRules: parsed.pendingRules,
        };
      }
    } catch {
      // Fallback to seed
    }
  }
  const seeded: KnowledgeBaseStore = {
    epochId: 1,
    lastCommittedAt: '2026-01-01T00:00:00.000Z',
    customInstructions: '',
    committedRules: DEFAULT_SEED_KNOWLEDGE_RULES,
    pendingRules: [],
  };
  fs.writeFileSync(KB_FILE_PATH, JSON.stringify(seeded, null, 2), 'utf-8');
  return seeded;
}

function writeKnowledgeBase(kb: KnowledgeBaseStore): void {
  ensureDirs();
  if (!isConfinedToDir(KB_FILE_PATH, DATA_DIR)) return;
  fs.writeFileSync(KB_FILE_PATH, JSON.stringify(kb, null, 2), 'utf-8');
}

function readPdfDrawings(): UploadedPdfDrawing[] {
  ensureDirs();
  if (fs.existsSync(PDF_INDEX_PATH) && isConfinedToDir(PDF_INDEX_PATH, PDF_DRAWINGS_DIR)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(PDF_INDEX_PATH, 'utf-8'));
      return Array.isArray(parsed) ? (parsed as UploadedPdfDrawing[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function writePdfDrawings(docs: UploadedPdfDrawing[]): void {
  ensureDirs();
  if (!isConfinedToDir(PDF_INDEX_PATH, PDF_DRAWINGS_DIR)) return;
  fs.writeFileSync(PDF_INDEX_PATH, JSON.stringify(docs, null, 2), 'utf-8');
}

async function getPngDimensions(filePath: string): Promise<{ widthPx: number; heightPx: number }> {
  try {
    const { stdout } = await execFileAsync('identify', ['-format', '%w %h', filePath], {
      timeout: 8000,
    });
    const parts = stdout.trim().split(/\s+/);
    const w = Number(parts[0]);
    const h = Number(parts[1]);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      return { widthPx: w, heightPx: h };
    }
  } catch {
    // Fallback
  }
  return { widthPx: 1800, heightPx: 1200 };
}

async function cropPdfPageImage(params: {
  doc: UploadedPdfDrawing;
  pageNumber: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  label: string;
  createdBy: 'user' | 'ai';
}): Promise<PdfZoomCropArtifact> {
  const page =
    params.doc.pages.find((p) => p.pageNumber === params.pageNumber) ?? params.doc.pages[0];
  if (!page) {
    throw new Error('Selected PDF page not found.');
  }

  const docDir = path.join(PDF_DRAWINGS_DIR, params.doc.id);
  const srcPagePath = path.join(docDir, `page-${page.pageNumber}.png`);
  if (!isConfinedToDir(srcPagePath, PDF_DRAWINGS_DIR) || !fs.existsSync(srcPagePath)) {
    throw new Error('Rendered PDF page image file not found on disk.');
  }

  const cropsDir = path.join(docDir, 'crops');
  if (!fs.existsSync(cropsDir)) {
    fs.mkdirSync(cropsDir, { recursive: true });
  }

  const xPct = Math.max(0, Math.min(96, Number(params.xPct) || 0));
  const yPct = Math.max(0, Math.min(96, Number(params.yPct) || 0));
  const wPct = Math.max(4, Math.min(100 - xPct, Number(params.wPct) || 30));
  const hPct = Math.max(4, Math.min(100 - yPct, Number(params.hPct) || 30));

  const cropX = Math.max(0, Math.floor((xPct / 100) * page.widthPx));
  const cropY = Math.max(0, Math.floor((yPct / 100) * page.heightPx));
  const cropW = Math.max(32, Math.min(page.widthPx - cropX, Math.round((wPct / 100) * page.widthPx)));
  const cropH = Math.max(32, Math.min(page.heightPx - cropY, Math.round((hPct / 100) * page.heightPx)));

  const cropId = `z_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const outCropPath = path.join(cropsDir, `${cropId}.png`);
  if (!isConfinedToDir(outCropPath, PDF_DRAWINGS_DIR)) {
    throw new Error('Invalid crop path.');
  }

  await execFileAsync(
    'convert',
    [srcPagePath, '-crop', `${cropW}x${cropH}+${cropX}+${cropY}`, '+repage', outCropPath],
    { timeout: 15000 }
  );

  return {
    id: cropId,
    docId: params.doc.id,
    pageNumber: page.pageNumber,
    label: params.label.trim().slice(0, 80) || 'Zoomed Detail',
    url: `/pdf_drawings/${params.doc.id}/crops/${cropId}.png`,
    rectPct: {
      xPct: Number(xPct.toFixed(1)),
      yPct: Number(yPct.toFixed(1)),
      wPct: Number(wPct.toFixed(1)),
      hPct: Number(hPct.toFixed(1)),
    },
    widthPx: cropW,
    heightPx: cropH,
    createdBy: params.createdBy,
    createdAt: new Date().toISOString(),
  };
}

function readCustomTemplates(): DeclarativeBridgeTemplate[] {
  ensureDirs();
  if (fs.existsSync(CUSTOM_TEMPLATES_PATH) && isConfinedToDir(CUSTOM_TEMPLATES_PATH, DATA_DIR)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(CUSTOM_TEMPLATES_PATH, 'utf-8'));
      return Array.isArray(parsed) ? (parsed as DeclarativeBridgeTemplate[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function writeCustomTemplates(list: DeclarativeBridgeTemplate[]): void {
  ensureDirs();
  if (!isConfinedToDir(CUSTOM_TEMPLATES_PATH, DATA_DIR)) return;
  fs.writeFileSync(CUSTOM_TEMPLATES_PATH, JSON.stringify(list, null, 2), 'utf-8');
}

function readChatSession(): ContinuousChatSession {
  ensureDirs();
  if (fs.existsSync(CHAT_SESSION_PATH) && isConfinedToDir(CHAT_SESSION_PATH, DATA_DIR)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(CHAT_SESSION_PATH, 'utf-8')) as ContinuousChatSession;
      if (parsed && Array.isArray(parsed.messages)) {
        return {
          sessionId: parsed.sessionId || 'bridge-expert-main',
          compactionSummary: typeof parsed.compactionSummary === 'string' ? parsed.compactionSummary : '',
          compactionCount: Number(parsed.compactionCount ?? 0),
          messages: parsed.messages,
          cumulativePromptTokens: Number(parsed.cumulativePromptTokens ?? 0),
          cumulativeCachedTokens: Number(parsed.cumulativeCachedTokens ?? 0),
        };
      }
    } catch {
      // Fallback
    }
  }
  return {
    sessionId: 'bridge-expert-main',
    compactionSummary: '',
    compactionCount: 0,
    messages: [],
    cumulativePromptTokens: 0,
    cumulativeCachedTokens: 0,
  };
}

function writeChatSession(session: ContinuousChatSession): void {
  ensureDirs();
  if (!isConfinedToDir(CHAT_SESSION_PATH, DATA_DIR)) return;
  fs.writeFileSync(CHAT_SESSION_PATH, JSON.stringify(session, null, 2), 'utf-8');
}

// --- Multi-Provider AI Execution (DeepSeek Flash / V4 Pro API & Gemini Flash API) ---

interface ProviderCallResult {
  replyText: string;
  telemetry: PromptCacheTelemetry;
}

interface MultimodalImageItem {
  mimeType: string;
  base64: string;
  label: string;
}

async function callDeepSeekApi(params: {
  modelVariant: 'flash' | 'pro';
  systemPrompt: string;
  prefixHash: string;
  kbEpochId: number;
  estimatedStaticPrefixTokens: number;
  conversationMessages: Array<{ role: 'user' | 'assistant'; content: string }>;
  imageAttachments?: MultimodalImageItem[];
}): Promise<ProviderCallResult> {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!isRealSecretConfigured(apiKey)) {
    throw new Error(
      'DEEPSEEK_API_KEY is not configured on the server. Add DEEPSEEK_API_KEY in Settings > Secrets.'
    );
  }
  const model = resolveDeepSeekModel(params.modelVariant);
  const images = params.imageAttachments ?? [];

  const buildMessages = (includeInlineImage: boolean): Array<Record<string, unknown>> => [
    { role: 'system', content: params.systemPrompt },
    ...params.conversationMessages.map((m, idx) => {
      const isLastUser = idx === params.conversationMessages.length - 1 && m.role === 'user';
      if (isLastUser && images.length > 0) {
        if (includeInlineImage) {
          const contentParts: Array<Record<string, unknown>> = [{ type: 'text', text: m.content }];
          for (const img of images) {
            contentParts.push({
              type: 'image_url',
              image_url: {
                url: `data:${img.mimeType};base64,${img.base64}`,
              },
            });
          }
          return {
            role: 'user',
            content: contentParts,
          };
        }
        return {
          role: m.role,
          content: `${m.content}\n\n[Attached Drawing Images]: ${images.map((i) => i.label).join(', ')}`,
        };
      }
      return m;
    }),
  ];

  const executeRequest = async (includeInlineImage: boolean) => {
    const resp = await fetch(DEEPSEEK_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: buildMessages(includeInlineImage),
        temperature: 0.2,
      }),
    });
    const data = (await resp.json().catch(() => ({}))) as Record<string, any>;
    return { resp, data };
  };

  let { resp, data } = await executeRequest(images.length > 0);

  // If DeepSeek rejects multimodal image_url payload with HTTP 400:
  // seamlessly route visual inspection to Gemini Flash if configured, otherwise retry text-only
  if (!resp.ok && resp.status === 400 && images.length > 0) {
    if (isRealSecretConfigured(process.env.GEMINI_API_KEY, 'MY_GEMINI_API_KEY')) {
      return callGeminiFlashApi({
        systemPrompt: params.systemPrompt,
        prefixHash: params.prefixHash,
        kbEpochId: params.kbEpochId,
        estimatedStaticPrefixTokens: params.estimatedStaticPrefixTokens,
        conversationMessages: params.conversationMessages,
        imageAttachments: images,
      });
    }
    ({ resp, data } = await executeRequest(false));
  }

  if (!resp.ok) {
    const errMsg = data?.error?.message || `DeepSeek API returned HTTP ${resp.status}`;
    throw new Error(`DeepSeek API error: ${errMsg}`);
  }

  const replyText = String(data?.choices?.[0]?.message?.content ?? '').trim();
  const usage = data?.usage ?? {};
  const promptTokens = Number(usage.prompt_tokens ?? params.estimatedStaticPrefixTokens);
  const cachedPromptTokens = Number(
    usage.prompt_cache_hit_tokens ?? usage.prompt_tokens_details?.cached_tokens ?? 0
  );
  const cacheMissTokens = Number(
    usage.prompt_cache_miss_tokens ?? Math.max(0, promptTokens - cachedPromptTokens)
  );
  const completionTokens = Number(usage.completion_tokens ?? 0);

  return {
    replyText,
    telemetry: {
      provider: model === 'deepseek-v4-pro' ? 'DeepSeek V4 Pro' : 'DeepSeek Flash 4.1',
      model,
      prefixHash: params.prefixHash,
      kbEpochId: params.kbEpochId,
      estimatedStaticPrefixTokens: params.estimatedStaticPrefixTokens,
      promptTokens,
      cachedPromptTokens,
      cacheMissTokens,
      completionTokens,
      cacheHitRatioPct:
        promptTokens > 0 ? Number(((cachedPromptTokens / promptTokens) * 100).toFixed(1)) : 0,
    },
  };
}

async function callGeminiFlashApi(params: {
  systemPrompt: string;
  prefixHash: string;
  kbEpochId: number;
  estimatedStaticPrefixTokens: number;
  conversationMessages: Array<{ role: 'user' | 'assistant'; content: string }>;
  imageAttachments?: MultimodalImageItem[];
}): Promise<ProviderCallResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!isRealSecretConfigured(apiKey, 'MY_GEMINI_API_KEY')) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Check your API key in the Settings > Secrets panel.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const model = 'gemini-4-hydrogen';
  const images = params.imageAttachments ?? [];
  const contents: Content[] = params.conversationMessages.map((m, idx) => {
    const isLastUser = idx === params.conversationMessages.length - 1 && m.role === 'user';
    const parts: Part[] = [{ text: m.content }];
    if (isLastUser && images.length > 0) {
      for (const img of images) {
        parts.push({ text: `[Image: ${img.label}]` });
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64,
          },
        });
      }
    }
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction: params.systemPrompt,
    },
  });

  const replyText = (response.text ?? '').trim();
  const usage = response.usageMetadata;
  const promptTokens = Number(usage?.promptTokenCount ?? params.estimatedStaticPrefixTokens);
  const cachedPromptTokens = Number(usage?.cachedContentTokenCount ?? 0);
  const completionTokens = Number(usage?.candidatesTokenCount ?? 0);

  return {
    replyText,
    telemetry: {
      provider: 'Gemini Flash Vision',
      model,
      prefixHash: params.prefixHash,
      kbEpochId: params.kbEpochId,
      estimatedStaticPrefixTokens: params.estimatedStaticPrefixTokens,
      promptTokens,
      cachedPromptTokens,
      cacheMissTokens: Math.max(0, promptTokens - cachedPromptTokens),
      completionTokens,
      cacheHitRatioPct:
        promptTokens > 0 ? Number(((cachedPromptTokens / promptTokens) * 100).toFixed(1)) : 0,
    },
  };
}

async function startServer() {
  ensureDirs();
  const app = express();
  const ALLOWED_ORIGINS = new Set(['http://127.0.0.1:8770', 'http://localhost:8770']);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });
  app.use(express.json({ limit: '30mb' }));
  app.use('/review_crops', express.static(REVIEW_DIR));
  app.use('/pdf_drawings', express.static(PDF_DRAWINGS_DIR));

  // ==========================================================================
  // Existing Review Crops Routes (Preserved Intact)
  // ==========================================================================

  app.get('/api/review-crops', (_req, res) => {
    const submissions = readSubmissions();
    let activeSelection: unknown = null;
    if (fs.existsSync(ACTIVE_SELECTION_PATH)) {
      try {
        activeSelection = JSON.parse(fs.readFileSync(ACTIVE_SELECTION_PATH, 'utf-8'));
      } catch {
        activeSelection = null;
      }
    }
    res.json({ ok: true, submissions, activeSelection });
  });

  app.post('/api/review-crops/active', (req, res) => {
    try {
      const {
        previewPngBase64,
        pdfPngBase64,
        comparisonPngBase64,
        regionId,
        regionLabel,
        svgRect,
        pdfRect,
        pdfAlign,
        detectedBars,
        message,
      } = req.body ?? {};

      ensureDirs();
      if (typeof previewPngBase64 === 'string' && previewPngBase64.length > 32) {
        fs.writeFileSync(
          path.join(REVIEW_DIR, 'active_preview.png'),
          decodeBase64Payload(previewPngBase64).buffer
        );
      }
      if (typeof pdfPngBase64 === 'string' && pdfPngBase64.length > 32) {
        fs.writeFileSync(
          path.join(REVIEW_DIR, 'active_pdf.png'),
          decodeBase64Payload(pdfPngBase64).buffer
        );
      }
      if (typeof comparisonPngBase64 === 'string' && comparisonPngBase64.length > 32) {
        fs.writeFileSync(
          path.join(REVIEW_DIR, 'active_comparison.png'),
          decodeBase64Payload(comparisonPngBase64).buffer
        );
      }

      const activePayload = {
        updatedAt: new Date().toISOString(),
        regionId: typeof regionId === 'string' ? regionId : 'full_sheet',
        regionLabel: typeof regionLabel === 'string' ? regionLabel : 'Selected Sheet Area',
        svgRect: {
          x: Number(svgRect?.x ?? 0),
          y: Number(svgRect?.y ?? 0),
          w: Number(svgRect?.w ?? 100),
          h: Number(svgRect?.h ?? 100),
        },
        pdfRect: {
          x: Number(pdfRect?.x ?? 0),
          y: Number(pdfRect?.y ?? 0),
          w: Number(pdfRect?.w ?? 100),
          h: Number(pdfRect?.h ?? 100),
        },
        pdfAlign: {
          dx: Number(pdfAlign?.dx ?? 0),
          dy: Number(pdfAlign?.dy ?? 0),
          scale: Number(pdfAlign?.scale ?? 1),
        },
        detectedBars: Array.isArray(detectedBars)
          ? detectedBars.filter((b): b is string => typeof b === 'string')
          : [],
        message: typeof message === 'string' ? message.trim() : '',
        files: {
          previewPath: '/public/review_crops/active_preview.png',
          pdfPath: '/public/review_crops/active_pdf.png',
          comparisonPath: '/public/review_crops/active_comparison.png',
        },
      };

      fs.writeFileSync(ACTIVE_SELECTION_PATH, JSON.stringify(activePayload, null, 2), 'utf-8');
      res.json({ ok: true, activeSelection: activePayload });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, error: msg });
    }
  });

  app.delete('/api/review-crops/active', (_req, res) => {
    for (const fname of [
      'active_selection.json',
      'active_preview.png',
      'active_pdf.png',
      'active_comparison.png',
    ]) {
      const fpath = path.join(REVIEW_DIR, fname);
      if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
    }
    res.json({ ok: true });
  });

  app.post('/api/review-crops', (req, res) => {
    try {
      const {
        id: clientProvidedId,
        previewPngBase64,
        pdfPngBase64,
        comparisonPngBase64,
        regionId,
        regionLabel,
        svgRect,
        pdfRect,
        pdfAlign,
        detectedBars,
        message,
      } = req.body ?? {};

      const safeId =
        typeof clientProvidedId === 'string' && /^crop_[\w-]+$/.test(clientProvidedId)
          ? clientProvidedId
          : `crop_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

      ensureDirs();
      const hasImages =
        typeof previewPngBase64 === 'string' &&
        previewPngBase64.length > 32 &&
        typeof pdfPngBase64 === 'string' &&
        pdfPngBase64.length > 32 &&
        typeof comparisonPngBase64 === 'string' &&
        comparisonPngBase64.length > 32;

      if (hasImages) {
        fs.writeFileSync(
          path.join(REVIEW_DIR, `${safeId}_preview.png`),
          decodeBase64Payload(previewPngBase64).buffer
        );
        fs.writeFileSync(
          path.join(REVIEW_DIR, `${safeId}_pdf.png`),
          decodeBase64Payload(pdfPngBase64).buffer
        );
        fs.writeFileSync(
          path.join(REVIEW_DIR, `${safeId}_comparison.png`),
          decodeBase64Payload(comparisonPngBase64).buffer
        );
      }

      const newItem: WorkspaceCropSubmission = {
        id: safeId,
        createdAt: new Date().toISOString(),
        regionId: typeof regionId === 'string' ? regionId : 'full_sheet',
        regionLabel: typeof regionLabel === 'string' ? regionLabel : 'Selected Sheet Area',
        svgRect: {
          x: Number(svgRect?.x ?? 0),
          y: Number(svgRect?.y ?? 0),
          w: Number(svgRect?.w ?? 100),
          h: Number(svgRect?.h ?? 100),
        },
        pdfRect: {
          x: Number(pdfRect?.x ?? 0),
          y: Number(pdfRect?.y ?? 0),
          w: Number(pdfRect?.w ?? 100),
          h: Number(pdfRect?.h ?? 100),
        },
        pdfAlign: {
          dx: Number(pdfAlign?.dx ?? 0),
          dy: Number(pdfAlign?.dy ?? 0),
          scale: Number(pdfAlign?.scale ?? 1),
        },
        detectedBars: Array.isArray(detectedBars)
          ? detectedBars.filter((b): b is string => typeof b === 'string')
          : [],
        message: typeof message === 'string' ? message.trim() : '',
        files: {
          previewPath: `/public/review_crops/${safeId}_preview.png`,
          pdfPath: `/public/review_crops/${safeId}_pdf.png`,
          comparisonPath: `/public/review_crops/${safeId}_comparison.png`,
          publicComparisonUrl: hasImages ? `/review_crops/${safeId}_comparison.png` : '',
        },
      };

      const existing = readSubmissions().filter((item) => item.id !== safeId);
      const updated = [newItem, ...existing].slice(0, 30);
      writeSubmissions(updated);
      syncLatestAliases(updated);

      res.json({ ok: true, item: newItem, submissions: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({
        ok: false,
        error: `Failed to save crop images to workspace: ${msg}`,
      });
    }
  });

  app.delete('/api/review-crops/:id', (req, res) => {
    const id = req.params.id;
    if (!/^crop_[\w-]+$/.test(id)) {
      res.status(400).json({ ok: false, error: 'Invalid crop submission ID.' });
      return;
    }

    for (const suffix of ['preview', 'pdf', 'comparison']) {
      const filePath = path.join(REVIEW_DIR, `${id}_${suffix}.png`);
      if (isConfinedToDir(filePath, REVIEW_DIR) && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    const remaining = readSubmissions().filter((item) => item.id !== id);
    writeSubmissions(remaining);
    syncLatestAliases(remaining);
    res.json({ ok: true, submissions: remaining });
  });

  app.delete('/api/review-crops', (_req, res) => {
    const existing = readSubmissions();
    for (const item of existing) {
      if (/^crop_[\w-]+$/.test(item.id)) {
        for (const suffix of ['preview', 'pdf', 'comparison']) {
          const filePath = path.join(REVIEW_DIR, `${item.id}_${suffix}.png`);
          if (isConfinedToDir(filePath, REVIEW_DIR) && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        }
      }
    }
    for (const fname of [
      'active_selection.json',
      'active_preview.png',
      'active_pdf.png',
      'active_comparison.png',
    ]) {
      const fpath = path.join(REVIEW_DIR, fname);
      if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
    }
    writeSubmissions([]);
    syncLatestAliases([]);
    res.json({ ok: true, submissions: [] });
  });

  // ==========================================================================
  // Multi-Provider AI Status, Knowledge Base & Prefix Prompt Cache Routes
  // ==========================================================================

  app.get('/api/ai/status', (_req, res) => {
    const kb = readKnowledgeBase();
    const frozen = buildFrozenSystemPrefix(kb);
    const session = readChatSession();

    const deepseekConfigured = isRealSecretConfigured(process.env.DEEPSEEK_API_KEY);
    const geminiFlashConfigured = isRealSecretConfigured(
      process.env.GEMINI_API_KEY,
      'MY_GEMINI_API_KEY'
    );

    const hasLatestComparisonCrop = fs.existsSync(path.join(REVIEW_DIR, 'latest_comparison.png'));

    res.json({
      ok: true,
      providers: {
        deepseek: {
          configured: deepseekConfigured,
          model: resolveDeepSeekModel('flash'),
        },
        deepseekPro: {
          configured: deepseekConfigured,
          model: 'deepseek-v4-pro',
        },
        flash: {
          configured: geminiFlashConfigured,
          model: 'gemini-4-hydrogen',
        },
      },
      cachePrefix: {
        epochId: kb.epochId,
        prefixHash: frozen.prefixHash,
        estimatedStaticPrefixTokens: frozen.estimatedTokens,
        committedRulesCount: frozen.activeCommittedCount,
        pendingRulesCount: kb.pendingRules.length,
      },
      sessionStats: {
        messageCount: session.messages.length,
        compactionCount: session.compactionCount,
        cumulativePromptTokens: session.cumulativePromptTokens,
        cumulativeCachedTokens: session.cumulativeCachedTokens,
      },
      hasLatestComparisonCrop,
    });
  });

  // --- Knowledge Base Management ---

  app.get('/api/knowledge', (_req, res) => {
    const kb = readKnowledgeBase();
    const frozen = buildFrozenSystemPrefix(kb);
    res.json({
      ok: true,
      kb,
      prefixHash: frozen.prefixHash,
      estimatedStaticPrefixTokens: frozen.estimatedTokens,
    });
  });

  app.post('/api/knowledge', (req, res) => {
    const { title, category, content, commitImmediately } = req.body ?? {};
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof content !== 'string' ||
      !content.trim()
    ) {
      res.status(400).json({ ok: false, error: 'Rule title and content are required.' });
      return;
    }

    const allowedCats = new Set([
      'irc_aashto_code',
      'rebar_detailing',
      'cad_autolisp',
      'project_standard',
    ]);
    const safeCat: KnowledgeRuleEntry['category'] =
      typeof category === 'string' && allowedCats.has(category)
        ? (category as KnowledgeRuleEntry['category'])
        : 'project_standard';

    const newRule: KnowledgeRuleEntry = {
      id: `kb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: title.trim().slice(0, 140),
      category: safeCat,
      content: content.trim().slice(0, 800),
      enabled: true,
      source: 'user',
      createdAt: new Date().toISOString(),
    };

    let kb = readKnowledgeBase();
    // Queue in pendingRules by default so Layer 1 frozen KV cache prefix stays 100% stable!
    kb = {
      ...kb,
      pendingRules: [...kb.pendingRules, newRule],
    };

    if (commitImmediately === true) {
      kb = commitPendingKnowledgeEpoch(kb);
    }

    writeKnowledgeBase(kb);
    const frozen = buildFrozenSystemPrefix(kb);
    res.json({
      ok: true,
      kb,
      prefixHash: frozen.prefixHash,
      estimatedStaticPrefixTokens: frozen.estimatedTokens,
    });
  });

  app.post('/api/knowledge/commit-epoch', (_req, res) => {
    const current = readKnowledgeBase();
    const next = commitPendingKnowledgeEpoch(current);
    writeKnowledgeBase(next);
    const frozen = buildFrozenSystemPrefix(next);
    res.json({
      ok: true,
      kb: next,
      prefixHash: frozen.prefixHash,
      estimatedStaticPrefixTokens: frozen.estimatedTokens,
    });
  });

  app.patch('/api/knowledge/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      res.status(400).json({ ok: false, error: 'Invalid knowledge rule ID.' });
      return;
    }
    const enabled = Boolean(req.body?.enabled);
    const kb = readKnowledgeBase();
    const next: KnowledgeBaseStore = {
      ...kb,
      committedRules: kb.committedRules.map((r) => (r.id === id ? { ...r, enabled } : r)),
      pendingRules: kb.pendingRules.map((r) => (r.id === id ? { ...r, enabled } : r)),
    };
    writeKnowledgeBase(next);
    const frozen = buildFrozenSystemPrefix(next);
    res.json({
      ok: true,
      kb: next,
      prefixHash: frozen.prefixHash,
      estimatedStaticPrefixTokens: frozen.estimatedTokens,
    });
  });

  app.delete('/api/knowledge/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      res.status(400).json({ ok: false, error: 'Invalid knowledge rule ID.' });
      return;
    }
    const kb = readKnowledgeBase();
    const next: KnowledgeBaseStore = {
      ...kb,
      committedRules: kb.committedRules.filter((r) => r.id !== id),
      pendingRules: kb.pendingRules.filter((r) => r.id !== id),
    };
    writeKnowledgeBase(next);
    const frozen = buildFrozenSystemPrefix(next);
    res.json({
      ok: true,
      kb: next,
      prefixHash: frozen.prefixHash,
      estimatedStaticPrefixTokens: frozen.estimatedTokens,
    });
  });

  app.put('/api/knowledge/instructions', (req, res) => {
    const raw = typeof req.body?.customInstructions === 'string' ? req.body.customInstructions : '';
    const cleaned = raw.trim().slice(0, 4000);
    const current = readKnowledgeBase();
    const changed = cleaned !== (current.customInstructions ?? '');
    const next: KnowledgeBaseStore = {
      ...current,
      customInstructions: cleaned,
      epochId: changed ? current.epochId + 1 : current.epochId,
      lastCommittedAt: changed ? new Date().toISOString() : current.lastCommittedAt,
    };
    writeKnowledgeBase(next);
    const frozen = buildFrozenSystemPrefix(next);
    res.json({
      ok: true,
      kb: next,
      prefixHash: frozen.prefixHash,
      estimatedStaticPrefixTokens: frozen.estimatedTokens,
    });
  });

  // --- Uploaded PDF Bridge Drawings & Zoom-Crop Engine ---

  app.get('/api/pdf-drawings', (_req, res) => {
    res.json({ ok: true, drawings: readPdfDrawings() });
  });

  app.post('/api/pdf-drawings', async (req, res) => {
    try {
      const { fileName, fileDataUrl } = req.body ?? {};
      if (typeof fileDataUrl !== 'string' || fileDataUrl.length < 32) {
        res.status(400).json({ ok: false, error: 'PDF or drawing image file data is required.' });
        return;
      }

      const decoded = decodeBase64Payload(fileDataUrl);
      if (decoded.buffer.length > 22 * 1024 * 1024) {
        res.status(413).json({ ok: false, error: 'File exceeds 22 MB upload limit.' });
        return;
      }

      const safeFileName =
        typeof fileName === 'string' && fileName.trim()
          ? fileName.trim().replace(/[^\w.\-() ]+/g, '_').slice(0, 100)
          : 'drawing.pdf';

      const docId = `pdf_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const docDir = path.join(PDF_DRAWINGS_DIR, docId);
      if (!isConfinedToDir(docDir, PDF_DRAWINGS_DIR)) {
        res.status(400).json({ ok: false, error: 'Invalid drawing storage directory.' });
        return;
      }
      fs.mkdirSync(docDir, { recursive: true });

      const isPdf =
        decoded.mimeType === 'application/pdf' ||
        decoded.buffer.subarray(0, 5).toString('ascii') === '%PDF-';

      const pages: UploadedPdfPage[] = [];

      if (isPdf) {
        const pdfPath = path.join(docDir, 'source.pdf');
        fs.writeFileSync(pdfPath, decoded.buffer);

        const outPattern = path.join(docDir, 'page-%d.png');
        await execFileAsync(
          'gs',
          [
            '-dSAFER',
            '-dBATCH',
            '-dNOPAUSE',
            '-sDEVICE=png16m',
            '-r180',
            '-dFirstPage=1',
            '-dLastPage=6',
            `-sOutputFile=${outPattern}`,
            pdfPath,
          ],
          { timeout: 30000 }
        );

        const generatedFiles = fs
          .readdirSync(docDir)
          .filter((f) => /^page-\d+\.png$/.test(f))
          .sort((a, b) => {
            const na = Number(a.match(/\d+/)?.[0] ?? 0);
            const nb = Number(b.match(/\d+/)?.[0] ?? 0);
            return na - nb;
          });

        if (generatedFiles.length === 0) {
          throw new Error('Could not render any pages from the uploaded PDF file.');
        }

        for (const fname of generatedFiles) {
          const pageNum = Number(fname.match(/\d+/)?.[0] ?? 1);
          const fpath = path.join(docDir, fname);
          const dims = await getPngDimensions(fpath);
          pages.push({
            pageNumber: pageNum,
            url: `/pdf_drawings/${docId}/${fname}`,
            widthPx: dims.widthPx,
            heightPx: dims.heightPx,
          });
        }
      } else {
        // Single image upload (PNG/JPG/WEBP) normalized to page-1.png
        const tempImgPath = path.join(docDir, 'raw_input');
        const page1Path = path.join(docDir, 'page-1.png');
        fs.writeFileSync(tempImgPath, decoded.buffer);
        if (decoded.mimeType === 'image/png') {
          fs.renameSync(tempImgPath, page1Path);
        } else {
          await execFileAsync('convert', [tempImgPath, page1Path], { timeout: 15000 });
          if (fs.existsSync(tempImgPath)) fs.unlinkSync(tempImgPath);
        }
        const dims = await getPngDimensions(page1Path);
        pages.push({
          pageNumber: 1,
          url: `/pdf_drawings/${docId}/page-1.png`,
          widthPx: dims.widthPx,
          heightPx: dims.heightPx,
        });
      }

      const newDoc: UploadedPdfDrawing = {
        id: docId,
        fileName: safeFileName,
        createdAt: new Date().toISOString(),
        pages,
        crops: [],
      };

      const updated = [newDoc, ...readPdfDrawings()].slice(0, 16);
      writePdfDrawings(updated);
      res.json({ ok: true, drawing: newDoc, drawings: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, error: `PDF upload failed: ${msg}` });
    }
  });

  app.post('/api/pdf-drawings/:docId/crop', async (req, res) => {
    try {
      const docId = req.params.docId;
      if (!/^pdf_[\w-]+$/.test(docId)) {
        res.status(400).json({ ok: false, error: 'Invalid PDF drawing ID.' });
        return;
      }
      const docs = readPdfDrawings();
      const targetIdx = docs.findIndex((d) => d.id === docId);
      if (targetIdx < 0) {
        res.status(404).json({ ok: false, error: 'PDF drawing not found.' });
        return;
      }

      const { pageNumber = 1, xPct = 0, yPct = 0, wPct = 35, hPct = 35, label = 'Zoomed Area' } =
        req.body ?? {};
      const crop = await cropPdfPageImage({
        doc: docs[targetIdx],
        pageNumber: Number(pageNumber) || 1,
        xPct: Number(xPct),
        yPct: Number(yPct),
        wPct: Number(wPct),
        hPct: Number(hPct),
        label: String(label),
        createdBy: 'user',
      });

      const updatedDoc: UploadedPdfDrawing = {
        ...docs[targetIdx],
        crops: [crop, ...docs[targetIdx].crops].slice(0, 24),
      };
      const updatedDocs = docs.map((d, i) => (i === targetIdx ? updatedDoc : d));
      writePdfDrawings(updatedDocs);
      res.json({ ok: true, crop, drawing: updatedDoc, drawings: updatedDocs });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, error: `Crop failed: ${msg}` });
    }
  });

  app.delete('/api/pdf-drawings/:docId', (req, res) => {
    const docId = req.params.docId;
    if (!/^pdf_[\w-]+$/.test(docId)) {
      res.status(400).json({ ok: false, error: 'Invalid PDF drawing ID.' });
      return;
    }
    const docDir = path.join(PDF_DRAWINGS_DIR, docId);
    if (isConfinedToDir(docDir, PDF_DRAWINGS_DIR) && fs.existsSync(docDir)) {
      fs.rmSync(docDir, { recursive: true, force: true });
    }
    const updated = readPdfDrawings().filter((d) => d.id !== docId);
    writePdfDrawings(updated);
    res.json({ ok: true, drawings: updated });
  });

  // --- Custom Parametric 2D Bridge Templates Persistence ---

  app.get('/api/templates', (_req, res) => {
    res.json({ ok: true, templates: readCustomTemplates() });
  });

  app.post('/api/templates', (req, res) => {
    const tpl = req.body?.template as DeclarativeBridgeTemplate | undefined;
    if (
      !tpl ||
      typeof tpl.id !== 'string' ||
      typeof tpl.name !== 'string' ||
      !Array.isArray(tpl.variables) ||
      !Array.isArray(tpl.views)
    ) {
      res.status(400).json({ ok: false, error: 'Invalid bridge template specification.' });
      return;
    }

    const safeId = tpl.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64) || `custom-${Date.now()}`;
    const normalized: DeclarativeBridgeTemplate = {
      ...tpl,
      id: safeId,
      source: 'ai-generated',
      createdAt: tpl.createdAt || new Date().toISOString(),
    };

    const existing = readCustomTemplates().filter((t) => t.id !== safeId);
    const updated = [normalized, ...existing].slice(0, 40);
    writeCustomTemplates(updated);
    res.json({ ok: true, template: normalized, templates: updated });
  });

  app.delete('/api/templates/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      res.status(400).json({ ok: false, error: 'Invalid template ID.' });
      return;
    }
    const updated = readCustomTemplates().filter((t) => t.id !== id);
    writeCustomTemplates(updated);
    res.json({ ok: true, templates: updated });
  });

  // --- Design Line Smart Bridge v2 -> CAD Studio Handover Routes ---

  const DATA_DIR = path.resolve(process.cwd(), 'data');
  const LAST_HANDOVER_PATH = path.join(DATA_DIR, 'last_handover.json');

  app.post('/api/handover/import', (req, res) => {
    try {
      const rawPayload = req.body?.handover ?? req.body;
      const summary = parseAndValidateHandover(rawPayload);
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(LAST_HANDOVER_PATH, JSON.stringify(summary.payload, null, 2), 'utf-8');
      res.json({
        ok: true,
        projectName: summary.projectName,
        engineMode: summary.engineMode,
        bridgeType: summary.bridgeType,
        isMixedBridge: summary.isMixedBridge,
        allPass: summary.allPass,
        worstDc: summary.worstDc,
        span_types: summary.spanGroups.map((g) => g.bridgeTypeCode),
        spanGroups: summary.spanGroups,
        recommendedTemplates: summary.recommendedTemplateIds,
        warnings: summary.warnings,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid Design Line handover JSON payload.',
      });
    }
  });

  app.get('/api/handover/latest', (_req, res) => {
    if (!fs.existsSync(LAST_HANDOVER_PATH)) {
      res.status(404).json({ ok: false, error: 'No Design Line handover JSON imported yet.' });
      return;
    }
    try {
      const raw = JSON.parse(fs.readFileSync(LAST_HANDOVER_PATH, 'utf-8'));
      const summary = parseAndValidateHandover(raw);
      res.json({
        ok: true,
        handover: summary.payload,
        summary: {
          projectName: summary.projectName,
          engineMode: summary.engineMode,
          bridgeType: summary.bridgeType,
          isMixedBridge: summary.isMixedBridge,
          allPass: summary.allPass,
          worstDc: summary.worstDc,
          spanGroups: summary.spanGroups,
          recommendedTemplates: summary.recommendedTemplateIds,
          warnings: summary.warnings,
        },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to parse stored handover JSON.',
      });
    }
  });

  // --- Continuous Expert Chat Session Management ---

  app.get('/api/ai/session', (_req, res) => {
    res.json({ ok: true, session: readChatSession() });
  });

  app.post('/api/ai/session/compact', (_req, res) => {
    const current = readChatSession();
    const compacted = compactSessionHistory(current, 6);
    writeChatSession(compacted);
    res.json({ ok: true, session: compacted });
  });

  app.delete('/api/ai/session', (_req, res) => {
    const fresh: ContinuousChatSession = {
      sessionId: `bridge-expert-${Date.now()}`,
      compactionSummary: '',
      compactionCount: 0,
      messages: [],
      cumulativePromptTokens: 0,
      cumulativeCachedTokens: 0,
    };
    writeChatSession(fresh);
    res.json({ ok: true, session: fresh });
  });

  // --- Prefix-Cached Multi-Provider AI Chat & Template Synthesizer ---

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const {
        message,
        provider = 'deepseek',
        taskMode = 'consult',
        workspaceContext,
        imageDataUrl,
        attachLatestWorkspaceCrop = false,
        comparePreviewPngBase64,
        comparePdfPngBase64,
        compareRegionLabel,
        compareDetectedBars,
        pdfDocId,
        pdfPageNumber = 1,
        selectedCropIds = [],
      } = req.body ?? {};

      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ ok: false, error: 'Message text is required.' });
        return;
      }

      // Resolve attached drawings:
      //  - Side-by-side comparison pair (Current CAD Drawing Crop + Target PDF Crop)
      //  - Uploaded PDF page + selected zoom crops (optionally paired with Current CAD Sheet preview)
      //  - Saved workspace review crops (separate preview.png + pdf.png for maximum visual accuracy)
      const imageAttachments: MultimodalImageItem[] = [];
      let activePdfDoc: UploadedPdfDrawing | null = null;
      let pdfDocs = readPdfDrawings();

      const hasComparePreview =
        typeof comparePreviewPngBase64 === 'string' && comparePreviewPngBase64.length > 64;
      const hasComparePdf =
        typeof comparePdfPngBase64 === 'string' && comparePdfPngBase64.length > 64;

      if (hasComparePreview) {
        const decodedPreview = decodeBase64Payload(comparePreviewPngBase64);
        imageAttachments.push({
          mimeType: decodedPreview.mimeType,
          base64: decodedPreview.base64,
          label: `IMAGE 1 — CURRENT CAD TEMPLATE CROP${typeof compareRegionLabel === 'string' && compareRegionLabel ? ` (${compareRegionLabel})` : ''}`,
        });
      }

      if (hasComparePdf) {
        const decodedPdf = decodeBase64Payload(comparePdfPngBase64);
        imageAttachments.push({
          mimeType: decodedPdf.mimeType,
          base64: decodedPdf.base64,
          label: `IMAGE 2 — TARGET REFERENCE PDF CROP${typeof compareRegionLabel === 'string' && compareRegionLabel ? ` (${compareRegionLabel})` : ''}`,
        });
      } else if (typeof pdfDocId === 'string' && /^pdf_[\w-]+$/.test(pdfDocId)) {
        const found = pdfDocs.find((d) => d.id === pdfDocId) ?? null;
        if (found) {
          activePdfDoc = found;
          const pageObj =
            found.pages.find((p) => p.pageNumber === Number(pdfPageNumber)) ?? found.pages[0];
          if (pageObj) {
            const pagePath = path.join(
              PDF_DRAWINGS_DIR,
              found.id,
              `page-${pageObj.pageNumber}.png`
            );
            if (isConfinedToDir(pagePath, PDF_DRAWINGS_DIR) && fs.existsSync(pagePath)) {
              imageAttachments.push({
                mimeType: 'image/png',
                base64: fs.readFileSync(pagePath).toString('base64'),
                label: `${hasComparePreview ? 'IMAGE 2 — TARGET PDF DRAWING: ' : ''}${found.fileName} (Page ${pageObj.pageNumber}, ${pageObj.widthPx}x${pageObj.heightPx}px)`,
              });
            }
          }

          if (Array.isArray(selectedCropIds) && selectedCropIds.length > 0) {
            for (const cid of selectedCropIds.slice(0, 3)) {
              const cropObj = found.crops.find((c) => c.id === cid);
              if (cropObj) {
                const cPath = path.join(PDF_DRAWINGS_DIR, found.id, 'crops', `${cropObj.id}.png`);
                if (isConfinedToDir(cPath, PDF_DRAWINGS_DIR) && fs.existsSync(cPath)) {
                  imageAttachments.push({
                    mimeType: 'image/png',
                    base64: fs.readFileSync(cPath).toString('base64'),
                    label: `Zoom Crop: ${cropObj.label} (${cropObj.rectPct.xPct}%, ${cropObj.rectPct.yPct}%, ${cropObj.rectPct.wPct}%x${cropObj.rectPct.hPct}%)`,
                  });
                }
              }
            }
          }
        }
      } else if (typeof imageDataUrl === 'string' && imageDataUrl.length > 64) {
        const decoded = decodeBase64Payload(imageDataUrl);
        imageAttachments.push({
          mimeType: decoded.mimeType,
          base64: decoded.base64,
          label: 'Uploaded Bridge Drawing',
        });
      } else if (attachLatestWorkspaceCrop) {
        const activePrev = path.join(REVIEW_DIR, 'active_preview.png');
        const activePdf = path.join(REVIEW_DIR, 'active_pdf.png');
        const latestPrev = path.join(REVIEW_DIR, 'latest_preview.png');
        const latestPdf = path.join(REVIEW_DIR, 'latest_pdf.png');
        if (fs.existsSync(activePrev) && fs.existsSync(activePdf)) {
          imageAttachments.push(
            {
              mimeType: 'image/png',
              base64: fs.readFileSync(activePrev).toString('base64'),
              label: 'IMAGE 1 — CURRENT CAD TEMPLATE CROP (Active Selection)',
            },
            {
              mimeType: 'image/png',
              base64: fs.readFileSync(activePdf).toString('base64'),
              label: 'IMAGE 2 — TARGET REFERENCE PDF CROP (Active Selection)',
            }
          );
        } else if (fs.existsSync(latestPrev) && fs.existsSync(latestPdf)) {
          imageAttachments.push(
            {
              mimeType: 'image/png',
              base64: fs.readFileSync(latestPrev).toString('base64'),
              label: 'IMAGE 1 — CURRENT CAD TEMPLATE CROP (Latest Saved)',
            },
            {
              mimeType: 'image/png',
              base64: fs.readFileSync(latestPdf).toString('base64'),
              label: 'IMAGE 2 — TARGET REFERENCE PDF CROP (Latest Saved)',
            }
          );
        } else {
          const latestCompPath = path.join(REVIEW_DIR, 'latest_comparison.png');
          const activeCompPath = path.join(REVIEW_DIR, 'active_comparison.png');
          const chosenPath = fs.existsSync(activeCompPath)
            ? activeCompPath
            : fs.existsSync(latestCompPath)
              ? latestCompPath
              : null;
          if (chosenPath) {
            imageAttachments.push({
              mimeType: 'image/png',
              base64: fs.readFileSync(chosenPath).toString('base64'),
              label: 'CAD Sheet vs Reference PDF Crop',
            });
          }
        }
      }

      let kb = readKnowledgeBase();
      let session = readChatSession();

      // Automatic rolling checkpoint compaction when continuous session exceeds 20 turns
      if (session.messages.length >= 20) {
        session = compactSessionHistory(session, 10);
      }

      const safeMode: ExpertTaskMode =
        taskMode === 'compare_fix' ||
        taskMode === 'configure_drawing' ||
        taskMode === 'generate_template'
          ? taskMode
          : 'consult';

      const ctx: ActiveWorkspaceContextPayload = {
        activeTemplateId:
          typeof workspaceContext?.activeTemplateId === 'string'
            ? workspaceContext.activeTemplateId
            : 'psc-l-girder',
        activeTemplateName:
          typeof workspaceContext?.activeTemplateName === 'string'
            ? workspaceContext.activeTemplateName
            : 'PSC L-Girder Superstructure',
        taskMode: safeMode,
        availableTemplatesSummary: Array.isArray(workspaceContext?.availableTemplatesSummary)
          ? workspaceContext.availableTemplatesSummary
          : [],
        activeVariablesSnapshot:
          workspaceContext?.activeVariablesSnapshot &&
          typeof workspaceContext.activeVariablesSnapshot === 'object'
            ? workspaceContext.activeVariablesSnapshot
            : {},
        activeTextSnapshot:
          workspaceContext?.activeTextSnapshot &&
          typeof workspaceContext.activeTextSnapshot === 'object'
            ? workspaceContext.activeTextSnapshot
            : undefined,
        activeTemplateSpec:
          workspaceContext?.activeTemplateSpec &&
          typeof workspaceContext.activeTemplateSpec === 'object'
            ? workspaceContext.activeTemplateSpec
            : undefined,
      };

      const compareHint =
        hasComparePreview && (hasComparePdf || activePdfDoc)
          ? `\n[VISUAL CROP COMPARISON]: Region="${typeof compareRegionLabel === 'string' ? compareRegionLabel : 'Selected Area'}"` +
            (Array.isArray(compareDetectedBars) && compareDetectedBars.length > 0
              ? ` | Detected Bar Marks in Crop: ${compareDetectedBars.join(', ')}`
              : '') +
            `. Compare IMAGE 1 (Current CAD Template) carefully against IMAGE 2 (Target PDF). Report every concrete dimension, rebar mark/dia/spacing/count, or note difference and emit the exact correction block in \`\`\`bridgecad_action.`
          : '';

      const pdfHint = activePdfDoc
        ? `\n[ATTACHED PDF DRAWING]: ${activePdfDoc.fileName} (Page ${Number(pdfPageNumber) || 1}). If any dimension, bar diameter, spacing, or schedule row is too small to read clearly, emit \`zoomCrops\` (xPct, yPct, wPct, hPct) inside \`\`\`bridgecad_action so the server automatically crops high-res zooms and sends them back to you.`
        : '';

      const assembled = assemblePrefixCachedPrompt({
        kb,
        session,
        newUserMessage: `${message.trim()}${compareHint}${pdfHint}`,
        ctx,
      });

      // Resolve target provider
      const deepseekReady = isRealSecretConfigured(process.env.DEEPSEEK_API_KEY);
      const flashReady = isRealSecretConfigured(process.env.GEMINI_API_KEY, 'MY_GEMINI_API_KEY');

      let chosenProvider: Exclude<AiProviderId, 'auto'>;
      const requestedProvider = provider as AiProviderId;

      if (
        requestedProvider === 'deepseek' ||
        requestedProvider === 'deepseek_pro' ||
        requestedProvider === 'flash'
      ) {
        chosenProvider = requestedProvider;
      } else {
        if (imageAttachments.length > 0 && flashReady) {
          chosenProvider = 'flash';
        } else if (deepseekReady) {
          chosenProvider = 'deepseek';
        } else if (flashReady) {
          chosenProvider = 'flash';
        } else {
          res.status(503).json({
            ok: false,
            error:
              'No AI provider secret is configured yet. Add DEEPSEEK_API_KEY or GEMINI_API_KEY in Settings > Secrets.',
          });
          return;
        }
      }

      const invokeProvider = async (
        msgs: Array<{ role: 'user' | 'assistant'; content: string }>,
        imgs: MultimodalImageItem[]
      ): Promise<ProviderCallResult> => {
        if (chosenProvider === 'deepseek' || chosenProvider === 'deepseek_pro') {
          return callDeepSeekApi({
            modelVariant: chosenProvider === 'deepseek_pro' ? 'pro' : 'flash',
            systemPrompt: assembled.systemPrompt,
            prefixHash: assembled.prefixHash,
            kbEpochId: kb.epochId,
            estimatedStaticPrefixTokens: assembled.estimatedStaticPrefixTokens,
            conversationMessages: msgs,
            imageAttachments: imgs,
          });
        }
        return callGeminiFlashApi({
          systemPrompt: assembled.systemPrompt,
          prefixHash: assembled.prefixHash,
          kbEpochId: kb.epochId,
          estimatedStaticPrefixTokens: assembled.estimatedStaticPrefixTokens,
          conversationMessages: msgs,
          imageAttachments: imgs,
        });
      };

      let callResult = await invokeProvider(assembled.conversationMessages, imageAttachments);
      let extracted = extractExpertActionFromReply(callResult.replyText);

      // Autonomous AI PDF Zoom-Crop Loop: if AI requested zoomed crops of the attached PDF,
      // generate crisp crops via ImageMagick and run Pass 2 automatically with those zoomed images!
      const aiGeneratedCrops: PdfZoomCropArtifact[] = [];
      let totalPromptTokens = callResult.telemetry.promptTokens;
      let totalCachedTokens = callResult.telemetry.cachedPromptTokens;

      if (activePdfDoc && extracted.zoomCrops && extracted.zoomCrops.length > 0) {
        const cropImagePayloads: MultimodalImageItem[] = [];
        for (const reqCrop of extracted.zoomCrops.slice(0, 3)) {
          try {
            const artifact = await cropPdfPageImage({
              doc: activePdfDoc,
              pageNumber: reqCrop.pageNumber ?? (Number(pdfPageNumber) || 1),
              xPct: reqCrop.xPct,
              yPct: reqCrop.yPct,
              wPct: reqCrop.wPct,
              hPct: reqCrop.hPct,
              label: reqCrop.label,
              createdBy: 'ai',
            });
            aiGeneratedCrops.push(artifact);
            const cropFile = path.join(
              PDF_DRAWINGS_DIR,
              activePdfDoc.id,
              'crops',
              `${artifact.id}.png`
            );
            if (isConfinedToDir(cropFile, PDF_DRAWINGS_DIR) && fs.existsSync(cropFile)) {
              cropImagePayloads.push({
                mimeType: 'image/png',
                base64: fs.readFileSync(cropFile).toString('base64'),
                label: `AI Zoomed Crop: ${artifact.label} (${artifact.rectPct.xPct}%, ${artifact.rectPct.yPct}%, ${artifact.rectPct.wPct}%x${artifact.rectPct.hPct}%)`,
              });
            }
          } catch {
            // Skip invalid crop region cleanly
          }
        }

        if (aiGeneratedCrops.length > 0) {
          // Persist AI crops onto the PDF document
          pdfDocs = readPdfDrawings().map((d) =>
            d.id === activePdfDoc!.id
              ? { ...d, crops: [...aiGeneratedCrops, ...d.crops].slice(0, 30) }
              : d
          );
          writePdfDrawings(pdfDocs);

          // Pass 2: feed zoomed crops straight back to the AI for exact dimension/bar reading
          const pass2Messages = [
            ...assembled.conversationMessages,
            { role: 'assistant' as const, content: callResult.replyText },
            {
              role: 'user' as const,
              content:
                `Here are the ${cropImagePayloads.length} high-resolution zoomed PDF crops you requested (${aiGeneratedCrops.map((c) => c.label).join(', ')}). ` +
                `Read the exact dimensions, bar diameters, spacings, and notes now and provide your final answer (and \`variablePatch\`, \`textPatch\`, or \`generatedTemplate\` inside \`\`\`bridgecad_action if requested). Do not request more zoomCrops.`,
            },
          ];

          const pass2Result = await invokeProvider(pass2Messages, cropImagePayloads);
          totalPromptTokens += pass2Result.telemetry.promptTokens;
          totalCachedTokens += pass2Result.telemetry.cachedPromptTokens;
          callResult = pass2Result;
          extracted = extractExpertActionFromReply(pass2Result.replyText);
        }
      }

      // Persist newly synthesized or updated template automatically if valid
      let customTemplates = readCustomTemplates();
      if (extracted.generatedTemplate) {
        customTemplates = [
          extracted.generatedTemplate,
          ...customTemplates.filter((t) => t.id !== extracted.generatedTemplate?.id),
        ].slice(0, 40);
        writeCustomTemplates(customTemplates);
      }

      // Queue any newly learned engineering rule into pendingRules (preserving Layer 1 KV cache prefix!)
      if (extracted.learnedRuleProposal) {
        const newLearned: KnowledgeRuleEntry = {
          id: `kb-learned-${Date.now()}`,
          title: extracted.learnedRuleProposal.title,
          category: extracted.learnedRuleProposal.category,
          content: extracted.learnedRuleProposal.content,
          enabled: true,
          source: 'expert_learned',
          createdAt: new Date().toISOString(),
        };
        kb = {
          ...kb,
          pendingRules: [...kb.pendingRules, newLearned],
        };
        writeKnowledgeBase(kb);
      }

      const nowIso = new Date().toISOString();
      const userEntry: ExpertChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: message.trim(),
        createdAt: nowIso,
        mode: safeMode,
        attachedImageLabel:
          imageAttachments.length > 0 ? imageAttachments.map((i) => i.label).join(' + ') : undefined,
      };

      const assistantEntry: ExpertChatMessage = {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        content: extracted.cleanDisplayMarkdown,
        createdAt: nowIso,
        providerUsed: callResult.telemetry.provider,
        modelUsed: callResult.telemetry.model,
        mode: safeMode,
        aiZoomCrops: aiGeneratedCrops.length > 0 ? aiGeneratedCrops : undefined,
        suggestedTargetTemplateId: extracted.targetTemplateId,
        suggestedVariablePatch: extracted.variablePatch,
        suggestedTextPatch: extracted.textPatch,
        generatedTemplate: extracted.generatedTemplate,
        learnedRuleProposal: extracted.learnedRuleProposal,
        cacheTelemetry: callResult.telemetry,
      };

      const updatedSession: ContinuousChatSession = {
        ...session,
        messages: [...session.messages, userEntry, assistantEntry],
        cumulativePromptTokens: session.cumulativePromptTokens + totalPromptTokens,
        cumulativeCachedTokens: session.cumulativeCachedTokens + totalCachedTokens,
      };
      writeChatSession(updatedSession);

      res.json({
        ok: true,
        assistantMessage: assistantEntry,
        session: updatedSession,
        kb,
        customTemplates,
        drawings: pdfDocs,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BridgeCAD Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
