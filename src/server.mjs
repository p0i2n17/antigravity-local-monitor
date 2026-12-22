import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildOverview,
  getBrainDir,
  queryRequests,
  readConversationDetail,
  scanAllConversations,
} from './log-reader.mjs';
import { MODEL_PRICING } from './pricing.mjs';
import {
  TRANSLATE_LANGUAGES,
  checkOllamaStatus,
  createTranslationCache,
  resolveTranslateLang,
  translateWithGoogle,
  translateWithLocalOllama,
} from './translator.mjs';
import { SUPPORTED_CURRENCIES, createFxStore } from './fx.mjs';
import { buildDemoConversationDetail, buildDemoOverview, getDemoTranslation } from './demo-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
const SETTINGS_PATH = path.join(PROJECT_ROOT, 'settings.json');
const CACHE_PATH = path.join(PROJECT_ROOT, 'translation-cache.json');
const FX_CACHE_PATH = path.join(PROJECT_ROOT, 'fx-cache.json');
const RUNTIME_URL_PATH = path.join(PROJECT_ROOT, 'runtime-url.txt');

const HOST = '127.0.0.1';
const DEMO_MODE = process.env.AGY_MONITOR_DEMO === '1' || process.argv.includes('--demo');
const BASE_PORT = Number(process.env.AGY_MONITOR_PORT) || (DEMO_MODE ? 19499 : 19488);
const VALID_CURRENCIES = new Set(SUPPORTED_CURRENCIES.map((c) => c.code));

const DEFAULT_SETTINGS = {
  theme: 'dark',
  uiLang: 'zh-TW',
  currency: 'TWD',
  fxRate: 32.5,
  fxAutoUpdate: true,
  tokenUnit: 'compact', // 'compact' (K/M) | 'zh' (萬/億)
  range: '7d',
  autoFollow: true,
  translateEngine: 'off', // 'off' | 'ollama' | 'google'
  translateTargetLang: 'zh-TW',
  translateConsentGiven: false,
  ollamaUrl: 'http://127.0.0.1:11434',
  ollamaModel: '',
  bilingualMode: true,
  autoTranslate: false,
  showToolCalls: true,
  showReplyPreview: false,
};

function loadSettings() {
  if (DEMO_MODE) {
    return {
      ...DEFAULT_SETTINGS,
      fxAutoUpdate: false,
      translateEngine: 'google',
      autoTranslate: true,
      translateConsentGiven: true,
    };
  }
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    }
  } catch {
    // fallback to default
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings(patch) {
  const current = loadSettings();
  const next = { ...current };
  if (patch.theme === 'dark' || patch.theme === 'light') next.theme = patch.theme;
  if (typeof patch.uiLang === 'string') {
    next.uiLang = resolveTranslateLang(patch.uiLang).code;
  }
  if (typeof patch.currency === 'string' && VALID_CURRENCIES.has(patch.currency)) next.currency = patch.currency;
  if (Number.isFinite(Number(patch.fxRate)) && Number(patch.fxRate) > 0 && Number(patch.fxRate) < 100000) {
    next.fxRate = Number(patch.fxRate);
  }
  if (typeof patch.fxAutoUpdate === 'boolean') next.fxAutoUpdate = patch.fxAutoUpdate;
  if (patch.tokenUnit === 'compact' || patch.tokenUnit === 'zh') next.tokenUnit = patch.tokenUnit;
  if (['today', '24h', '7d', '30d', 'all'].includes(patch.range)) next.range = patch.range;
  if (typeof patch.autoFollow === 'boolean') next.autoFollow = patch.autoFollow;
  if (patch.translateEngine === 'off' || patch.translateEngine === 'google' || patch.translateEngine === 'ollama') {
    next.translateEngine = patch.translateEngine;
  }
  if (typeof patch.translateConsentGiven === 'boolean') {
    next.translateConsentGiven = patch.translateConsentGiven;
  }
  if (typeof patch.translateTargetLang === 'string') {
    next.translateTargetLang = resolveTranslateLang(patch.translateTargetLang).code;
  }
  if (typeof patch.ollamaUrl === 'string' && patch.ollamaUrl.trim()) next.ollamaUrl = patch.ollamaUrl.trim();
  if (typeof patch.ollamaModel === 'string') next.ollamaModel = patch.ollamaModel.trim();
  if (typeof patch.bilingualMode === 'boolean') next.bilingualMode = patch.bilingualMode;
  if (typeof patch.autoTranslate === 'boolean') next.autoTranslate = patch.autoTranslate;
  if (typeof patch.showToolCalls === 'boolean') next.showToolCalls = patch.showToolCalls;
  if (typeof patch.showReplyPreview === 'boolean') next.showReplyPreview = patch.showReplyPreview;

  if (!DEMO_MODE) {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(next, null, 2), 'utf8');
  }
  return next;
}

const translationCache = createTranslationCache(CACHE_PATH);
const fxStore = createFxStore(FX_CACHE_PATH);

// Trigger background FX refresh if auto-update is enabled (at most once per 24h)
if (!DEMO_MODE && loadSettings().fxAutoUpdate) {
  fxStore.refresh({ force: false }).catch(() => {});
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('請求內容過大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON 格式錯誤'));
      }
    });
    req.on('error', reject);
  });
}

// SSE live update broadcaster (watches brain/conversations mtimes cleanly with zero file locks)
const sseClients = new Set();
let lastActivitySignature = '';

function getLatestSignature() {
  if (DEMO_MODE) return 'demo';
  const list = scanAllConversations();
  const top = list[0];
  if (!top) return 'empty';
  return `${list.length}:${top.id}:${top.mtimeMs}:${top.sizeBytes}:${top.requestCount}`;
}

setInterval(() => {
  if (sseClients.size === 0 || DEMO_MODE) return;
  try {
    const sig = getLatestSignature();
    if (sig !== lastActivitySignature) {
      lastActivitySignature = sig;
      const list = scanAllConversations();
      const latest = list[0];
      const payload = JSON.stringify({
        type: 'update',
        latestConvId: latest?.id || null,
        latestMtimeMs: latest?.mtimeMs || 0,
        timestamp: Date.now(),
      });
      for (const client of sseClients) {
        client.write(`data: ${payload}\n\n`);
      }
    }
  } catch {
    // Ignore transient scan error
  }
}, 1500);

const server = http.createServer(async (req, res) => {
  // Reject non-loopback Host headers (DNS rebinding protection)
  const hostHeader = String(req.headers.host || '').split(':')[0].toLowerCase();
  if (hostHeader && hostHeader !== '127.0.0.1' && hostHeader !== 'localhost') {
    return sendJson(res, 403, { error: 'Forbidden host' });
  }

  const url = new URL(req.url || '/', `http://${HOST}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      const settings = loadSettings();
      return sendJson(res, 200, {
        ok: true,
        app: 'antigravity-local-monitor',
        version: '1.2.3',
        demo: DEMO_MODE,
        pid: process.pid,
        brainDir: getBrainDir(),
        security: {
          loopbackOnly: true,
          cdpUsed: false,
          modifiesAntigravity: false,
          translateEngine: settings.translateEngine,
          translateConsentGiven: Boolean(settings.translateConsentGiven),
          fxAutoUpdate: settings.fxAutoUpdate,
        },
      });
    }

    if (pathname === '/api/meta' && req.method === 'GET') {
      return sendJson(res, 200, {
        languages: TRANSLATE_LANGUAGES,
        currencies: SUPPORTED_CURRENCIES,
      });
    }

    if (pathname === '/api/settings' && req.method === 'GET') {
      return sendJson(res, 200, loadSettings());
    }

    if (pathname === '/api/settings' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const saved = saveSettings(body);
      if (saved.fxAutoUpdate && !DEMO_MODE) {
        fxStore.refresh({ force: false }).catch(() => {});
      }
      return sendJson(res, 200, saved);
    }

    if (pathname === '/api/fx' && req.method === 'GET') {
      const settings = loadSettings();
      if (settings.fxAutoUpdate && !DEMO_MODE) {
        const refreshed = await fxStore.refresh({ force: false });
        return sendJson(res, 200, refreshed);
      }
      return sendJson(res, 200, fxStore.get());
    }

    if (pathname === '/api/fx/refresh' && req.method === 'POST') {
      const refreshed = await fxStore.refresh({ force: true });
      return sendJson(res, 200, refreshed);
    }

    if (pathname === '/api/pricing' && req.method === 'GET') {
      return sendJson(res, 200, { models: MODEL_PRICING });
    }

    if (pathname === '/api/overview' && req.method === 'GET') {
      const range = url.searchParams.get('range') || '7d';
      const data = DEMO_MODE ? buildDemoOverview({ range }) : buildOverview({ range });
      return sendJson(res, 200, data);
    }

    if (pathname === '/api/requests' && req.method === 'GET') {
      if (DEMO_MODE) {
        const demo = buildDemoConversationDetail();
        const items = demo.events
          .filter((e) => e.kind === 'assistant')
          .map((e) => ({
            convId: demo.id,
            convTitle: demo.title,
            stepIndex: e.stepIndex,
            timestampMs: e.timestampMs,
            model: e.model,
            modelDisplay: e.modelDisplay,
            inputTokens: e.inputTokens,
            cacheReadTokens: e.cacheReadTokens,
            outputTokens: e.outputTokens,
            totalTokens: e.inputTokens + e.cacheReadTokens + e.outputTokens,
            cacheHitRate: e.cacheReadTokens / Math.max(1, e.inputTokens + e.cacheReadTokens),
            costUsd: e.costUsd,
            tools: e.tools,
          }));
        return sendJson(res, 200, { total: items.length, items });
      }
      const range = url.searchParams.get('range') || '7d';
      const model = url.searchParams.get('model') || '';
      const convId = url.searchParams.get('conv') || '';
      const q = url.searchParams.get('q') || '';
      const limit = url.searchParams.get('limit') || '200';
      return sendJson(res, 200, queryRequests({ range, model, convId, q, limit }));
    }

    if (pathname.startsWith('/api/conversation/') && req.method === 'GET') {
      if (DEMO_MODE) {
        return sendJson(res, 200, buildDemoConversationDetail());
      }
      const convId = decodeURIComponent(pathname.slice('/api/conversation/'.length));
      const detail = readConversationDetail(convId);
      if (!detail) return sendJson(res, 404, { error: '找不到此對話紀錄' });
      return sendJson(res, 200, detail);
    }

    if (pathname === '/api/ollama/status' && req.method === 'GET') {
      const settings = loadSettings();
      const status = await checkOllamaStatus(settings.ollamaUrl);
      return sendJson(res, 200, status);
    }

    if (pathname === '/api/translate' && req.method === 'POST') {
      const body = await readJsonBody(req, 512 * 1024);
      const settings = loadSettings();
      const engine = body.engine || settings.translateEngine || 'off';
      const targetLang = body.targetLang || settings.translateTargetLang || 'zh-TW';
      if (DEMO_MODE) {
        const demoHit = getDemoTranslation(body.text, targetLang);
        if (demoHit) {
          return sendJson(res, 200, {
            translated: demoHit,
            engine,
            targetLang,
            cached: true,
          });
        }
      }
      if (engine === 'off') {
        return sendJson(res, 400, { error: '目前為純離線不翻譯模式，請先選擇翻譯引擎。' });
      }
      if (engine === 'google') {
        if (!DEMO_MODE && !settings.translateConsentGiven) {
          return sendJson(res, 403, { error: '請先在初始畫面確認翻譯方式，系統不會未經同意傳送內容至 Google 翻譯。' });
        }
        const result = await translateWithGoogle({
          text: body.text,
          targetLang,
          cache: DEMO_MODE ? null : translationCache,
        });
        return sendJson(res, 200, result);
      }
      const model = body.model || settings.ollamaModel;
      const result = await translateWithLocalOllama({
        text: body.text,
        model,
        targetLang,
        baseUrl: settings.ollamaUrl,
        cache: DEMO_MODE ? null : translationCache,
      });
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: Date.now() })}\n\n`);
      sseClients.add(res);
      const heartbeat = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(heartbeat);
        }
      }, 20000);
      req.on('close', () => {
        clearInterval(heartbeat);
        sseClients.delete(res);
      });
      return;
    }

    // Static assets under public/
    const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const safePath = path.resolve(PUBLIC_DIR, relPath);
    if (!safePath.startsWith(PUBLIC_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
      return sendJson(res, 404, { error: 'Not found' });
    }
    const ext = path.extname(safePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(safePath).pipe(res);
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
});

function startListening(port, attemptsLeft = 10) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      startListening(port + 1, attemptsLeft - 1);
      return;
    }
    console.error('啟動失敗：', err.message);
    process.exit(1);
  });

  server.listen(port, HOST, () => {
    const activeUrl = `http://${HOST}:${port}`;
    if (!DEMO_MODE) {
      try {
        fs.writeFileSync(RUNTIME_URL_PATH, `${activeUrl}\n${process.pid}\n`, 'utf8');
      } catch {
        // ignore
      }
    }
    console.log(`Antigravity Local Monitor${DEMO_MODE ? ' (DEMO)' : ''} running at ${activeUrl}`);
  });
}

function cleanupRuntimeFile() {
  if (DEMO_MODE) return;
  try {
    if (fs.existsSync(RUNTIME_URL_PATH)) fs.unlinkSync(RUNTIME_URL_PATH);
  } catch {
    // ignore
  }
}

process.on('SIGINT', () => {
  cleanupRuntimeFile();
  process.exit(0);
});
process.on('SIGTERM', () => {
  cleanupRuntimeFile();
  process.exit(0);
});

startListening(BASE_PORT);
