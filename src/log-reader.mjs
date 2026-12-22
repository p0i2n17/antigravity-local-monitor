import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  estimateRequestCostUsd,
  formatModelDisplay,
  resolveDbModelLabel,
  resolveModelRate,
} from './pricing.mjs';

let DatabaseSync = null;
try {
  ({ DatabaseSync } =
    process.getBuiltinModule?.('node:sqlite') ||
    createRequire(import.meta.url)('node:sqlite'));
} catch {
  // Fallback cleanly to transcript.jsonl-only mode on older Node
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const STATS_CACHE_PATH = path.join(PROJECT_ROOT, 'db-stats-cache.json');
const STATS_CACHE_VERSION = 2;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getAntigravityBaseDir() {
  return path.join(os.homedir(), '.gemini', 'antigravity');
}

export function getBrainDir() {
  return path.join(getAntigravityBaseDir(), 'brain');
}

export function getConversationsDir() {
  return path.join(getAntigravityBaseDir(), 'conversations');
}

export function getChapterTitlesDir() {
  return path.join(getAntigravityBaseDir(), 'chapter_titles');
}

// Lightweight protobuf wire-format decoder (zero external dependencies)
function decodeProto(buf) {
  const map = new Map();
  let pos = 0;
  while (pos < buf.length) {
    let tag = 0;
    let shift = 0;
    while (pos < buf.length) {
      const b = buf[pos++];
      tag |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
      if (shift > 35) return map;
    }
    const wire = tag & 7;
    const field = tag >>> 3;
    if (field <= 0) break;
    let val;
    if (wire === 0) {
      let lo = 0;
      let hi = 0;
      shift = 0;
      while (pos < buf.length) {
        const b = buf[pos++];
        if (shift < 28) lo |= (b & 0x7f) << shift;
        else hi |= (b & 0x7f) << (shift - 28);
        if ((b & 0x80) === 0) break;
        shift += 7;
        if (shift > 64) return map;
      }
      val = hi ? hi * 0x10000000 + (lo >>> 0) : (lo >>> 0);
    } else if (wire === 1) {
      val = buf.subarray(pos, pos + 8);
      pos += 8;
    } else if (wire === 2) {
      let len = 0;
      shift = 0;
      while (pos < buf.length) {
        const b = buf[pos++];
        len |= (b & 0x7f) << shift;
        if ((b & 0x80) === 0) break;
        shift += 7;
        if (shift > 35) return map;
      }
      if (len < 0 || pos + len > buf.length) break;
      val = buf.subarray(pos, pos + len);
      pos += len;
    } else if (wire === 5) {
      val = buf.subarray(pos, pos + 4);
      pos += 4;
    } else {
      break;
    }
    if (!map.has(field)) map.set(field, []);
    map.get(field).push(val);
  }
  return map;
}

const pFirst = (m, f, def = 0) => (m?.get(f)?.[0] ?? def);
const pSub = (m, f) => {
  const v = m?.get(f)?.[0];
  return v instanceof Uint8Array ? decodeProto(v) : null;
};
const pStr = (m, f) => {
  const v = m?.get(f)?.[0];
  return v instanceof Uint8Array ? Buffer.from(v).toString('utf8') : '';
};

function decodeStepIndices(rawList) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  for (const v of rawList) {
    if (typeof v === 'number') {
      out.push(v);
    } else if (v instanceof Uint8Array) {
      let n = 0;
      let shift = 0;
      for (const b of v) {
        n |= (b & 0x7f) << shift;
        if (b & 0x80) shift += 7;
        else {
          out.push(n);
          n = 0;
          shift = 0;
        }
      }
    }
  }
  return out;
}

// Lightweight UTF-8 extractor for chapter_titles/*.pb
function readChapterTitle(convId) {
  const pbPath = path.join(getChapterTitlesDir(), `${convId}.pb`);
  try {
    const buf = fs.readFileSync(pbPath);
    const root = decodeProto(buf);
    for (const [, list] of root.entries()) {
      for (const item of list) {
        if (!(item instanceof Uint8Array)) continue;
        const inner = decodeProto(item);
        const title = pStr(inner, 3).trim();
        if (title && title.length >= 2 && title.length <= 240 && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(title)) {
          return title;
        }
      }
    }
  } catch {
    // Missing chapter title file is normal
  }
  return '';
}

function cleanUserPrompt(content = '') {
  const str = String(content || '');
  const m = str.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i);
  const raw = m ? m[1] : str;
  return raw
    .replace(/@\[[^\]]+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractToolNames(toolCalls) {
  if (!Array.isArray(toolCalls)) return [];
  return toolCalls
    .map((tc) => tc?.name || tc?.tool || tc?.function?.name || (typeof tc === 'string' ? tc : ''))
    .filter(Boolean);
}

function extractSelectedModel(content = '') {
  const str = String(content || '');
  if (!str.includes('Model Selection')) return '';
  const matches = [
    ...str.matchAll(
      /changed setting\s+`?Model Selection`?\s+from\s+[^\n<]+?\s+to\s+([^\n<]+)/gi
    ),
  ];
  if (!matches.length) return '';
  let candidate = matches[matches.length - 1][1].trim();
  candidate = candidate.split(/\.\s+(?:No need|If reporting)/i)[0].trim();
  candidate = candidate.replace(/\.+$/, '').trim();
  if (!candidate || /^none$/i.test(candidate) || /comment on this change/i.test(candidate) || candidate.length > 80) return '';
  return candidate;
}

// Zero-lock read-only reader for conversations/<id>.db
// - Closed historical DBs (no WAL): opened with SQLite ?mode=ro&immutable=1 (zero locks).
// - Active DBs (non-empty WAL): copied to an ephemeral temp folder so Antigravity is never locked.
function readConversationDbRecords(convId) {
  if (!DatabaseSync) return null;
  const dbPath = path.join(getConversationsDir(), `${convId}.db`);
  let dbStat;
  try {
    dbStat = fs.statSync(dbPath);
  } catch {
    return null;
  }

  const walPath = `${dbPath}-wal`;
  let hasWal = false;
  try {
    hasWal = fs.statSync(walPath).size > 0;
  } catch {
    hasWal = false;
  }

  let db = null;
  let tempDir = null;
  try {
    if (hasWal) {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agym-db-'));
      const tmpDb = path.join(tempDir, `${convId}.db`);
      fs.copyFileSync(dbPath, tmpDb);
      try {
        fs.copyFileSync(walPath, `${tmpDb}-wal`);
      } catch {
        // WAL may have been checkpointed concurrently; proceed with main db
      }
      db = new DatabaseSync(tmpDb, { readOnly: true });
    } else {
      const uri = `file:${dbPath.replace(/\\/g, '/')}?mode=ro&immutable=1`;
      db = new DatabaseSync(uri, { readOnly: true });
    }

    // Build step index -> timestampMs map from steps.metadata
    const stepTimestamps = new Map();
    try {
      const stepRows = db.prepare('SELECT idx, metadata FROM steps').all();
      for (const sr of stepRows) {
        if (!sr.metadata) continue;
        const meta = decodeProto(sr.metadata);
        const tsMsg = pSub(meta, 1);
        const sec = Number(pFirst(tsMsg, 1, 0)) || 0;
        if (sec > 1_500_000_000) {
          stepTimestamps.set(sr.idx, sec * 1000);
        }
      }
    } catch {
      // Steps table optional
    }

    const genRows = db.prepare('SELECT idx, data FROM gen_metadata ORDER BY idx').all();
    const generations = [];
    for (const gr of genRows) {
      if (!gr.data) continue;
      const g = decodeProto(gr.data);
      const chat = pSub(g, 1);
      if (!chat) continue;
      const usage = pSub(chat, 4);
      const inT = Number(pFirst(usage, 2, 0)) || 0;
      const outT = Number(pFirst(usage, 3, 0)) || 0;
      const cacheT = Number(pFirst(usage, 5, 0)) || 0;
      if (inT + outT + cacheT <= 0) continue;

      const modelEnum = Number(pFirst(chat, 3, 0)) || 0;
      const slug = pStr(chat, 19);
      const label = pStr(chat, 21);
      const modelRaw = resolveDbModelLabel({ modelEnum, label, slug });
      const stepIndices = decodeStepIndices(g.get(2));
      const primaryStep = stepIndices.length > 0 ? stepIndices[0] : gr.idx;

      let timestampMs = dbStat.mtimeMs;
      for (const sIdx of stepIndices) {
        if (stepTimestamps.has(sIdx)) {
          timestampMs = stepTimestamps.get(sIdx);
          break;
        }
      }

      generations.push({
        genIdx: gr.idx,
        stepIndex: primaryStep,
        stepIndices,
        timestampMs,
        model: modelRaw || 'unknown',
        modelDisplay: formatModelDisplay(modelRaw),
        inputTokens: inT,
        cacheReadTokens: cacheT,
        outputTokens: outT,
      });
    }

    return {
      generations,
      mtimeMs: dbStat.mtimeMs,
      sizeBytes: dbStat.size,
    };
  } catch {
    return null;
  } finally {
    try {
      db?.close();
    } catch {}
    if (tempDir) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {}
    }
  }
}

// Persistent summary cache (metadata + token/cost numbers only; zero chat/thinking content saved)
const summaryCache = new Map();
let diskCacheLoaded = false;
let diskFlushTimer = null;

function loadDiskCacheOnce() {
  if (diskCacheLoaded) return;
  diskCacheLoaded = true;
  try {
    if (!fs.existsSync(STATS_CACHE_PATH)) return;
    const parsed = JSON.parse(fs.readFileSync(STATS_CACHE_PATH, 'utf8'));
    if (parsed?.version !== STATS_CACHE_VERSION || !parsed.entries) return;
    for (const [id, entry] of Object.entries(parsed.entries)) {
      if (entry?.stamp && entry?.value) {
        summaryCache.set(id, entry);
      }
    }
  } catch {
    // Ignore corrupt cache and rebuild cleanly
  }
}

function scheduleDiskCacheSave() {
  if (diskFlushTimer) return;
  diskFlushTimer = setTimeout(() => {
    diskFlushTimer = null;
    try {
      const entries = {};
      for (const [id, entry] of summaryCache.entries()) {
        entries[id] = entry;
      }
      fs.writeFileSync(
        STATS_CACHE_PATH,
        JSON.stringify({ version: STATS_CACHE_VERSION, entries }),
        'utf8'
      );
    } catch {
      // Non-fatal
    }
  }, 1500);
}

function fileStamp(p) {
  try {
    const s = fs.statSync(p);
    return `${s.mtimeMs}:${s.size}`;
  } catch {
    return '0:0';
  }
}

function parseConversationSummary(convId) {
  const transcriptPath = path.join(getBrainDir(), convId, '.system_generated', 'logs', 'transcript.jsonl');
  const dbPath = path.join(getConversationsDir(), `${convId}.db`);
  const walPath = `${dbPath}-wal`;
  const chapterPath = path.join(getChapterTitlesDir(), `${convId}.pb`);

  const trStamp = fileStamp(transcriptPath);
  const dbStamp = fileStamp(dbPath);
  const walStamp = fileStamp(walPath);
  const chStamp = fileStamp(chapterPath);
  if (trStamp === '0:0' && dbStamp === '0:0') return null;

  const stamp = `${trStamp}|${dbStamp}|${walStamp}|${chStamp}`;
  const cached = summaryCache.get(convId);
  if (cached && cached.stamp === stamp) {
    return cached.value;
  }

  // 1. Parse transcript.jsonl for prompts, compactions, thinking count, tools, and fallback usage
  let firstPrompt = '';
  let selectedModel = '';
  let trMtimeMs = 0;
  let trSize = 0;
  let userTurnCount = 0;
  let thinkingCount = 0;
  let isSubagent = false;
  const compactions = [];
  const stepToolsMap = new Map();
  const stepHasThinking = new Set();
  const transcriptRequests = [];

  if (trStamp !== '0:0') {
    try {
      const st = fs.statSync(transcriptPath);
      trMtimeMs = st.mtimeMs;
      trSize = st.size;
      const lines = fs.readFileSync(transcriptPath, 'utf8').split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line || line[0] !== '{') continue;
        let obj;
        try {
          obj = JSON.parse(line);
        } catch {
          continue;
        }
        const ts = obj.created_at ? Date.parse(obj.created_at) : NaN;
        if (obj.type === 'CHECKPOINT') {
          compactions.push({
            stepIndex: obj.step_index ?? i,
            timestampMs: Number.isFinite(ts) ? ts : trMtimeMs,
          });
        } else if (obj.type === 'USER_INPUT') {
          userTurnCount++;
          const foundModel = extractSelectedModel(obj.content);
          if (foundModel) selectedModel = foundModel;
          const cleaned = cleanUserPrompt(obj.content);
          if (!firstPrompt && cleaned) firstPrompt = cleaned.slice(0, 90);
          if (i === 0 && obj.source && obj.source !== 'USER_EXPLICIT') isSubagent = true;
        } else if (obj.type === 'PLANNER_RESPONSE') {
          const stepIdx = obj.step_index ?? i;
          const tools = extractToolNames(obj.tool_calls);
          if (tools.length) stepToolsMap.set(stepIdx, tools);
          if (typeof obj.thinking === 'string' && obj.thinking.trim()) {
            thinkingCount++;
            stepHasThinking.add(stepIdx);
          }
          const inT = Number(obj.input_tokens) || 0;
          const cacheT = Number(obj.cache_read_tokens) || 0;
          const outT = Number(obj.output_tokens) || 0;
          if (inT + cacheT + outT > 0) {
            const mRaw = obj.model || selectedModel || '';
            transcriptRequests.push({
              stepIndex: stepIdx,
              timestampMs: Number.isFinite(ts) ? ts : trMtimeMs,
              model: mRaw || 'unknown',
              modelDisplay: formatModelDisplay(mRaw),
              inputTokens: inT,
              cacheReadTokens: cacheT,
              outputTokens: outT,
              tools,
              hasThinking: stepHasThinking.has(stepIdx),
            });
          }
        }
      }
    } catch {
      // Ignore unreadable transcript
    }
  }

  // 2. Prefer conversations/<id>.db gen_metadata (100% historical coverage & exact models back to Jul 2026)
  const dbData = dbStamp !== '0:0' ? readConversationDbRecords(convId) : null;
  const rawRequests =
    dbData && dbData.generations.length > 0
      ? dbData.generations.map((g) => {
          let tools = [];
          let hasThink = false;
          for (const sIdx of g.stepIndices) {
            if (stepToolsMap.has(sIdx)) tools = stepToolsMap.get(sIdx);
            if (stepHasThinking.has(sIdx)) hasThink = true;
          }
          return {
            stepIndex: g.stepIndex,
            timestampMs: g.timestampMs,
            model: g.model,
            modelDisplay: g.modelDisplay,
            inputTokens: g.inputTokens,
            cacheReadTokens: g.cacheReadTokens,
            outputTokens: g.outputTokens,
            tools,
            hasThinking: hasThink,
          };
        })
      : transcriptRequests;

  let totalInput = 0;
  let totalCache = 0;
  let totalOutput = 0;
  let totalCostUsd = 0;
  let totalCacheSavingsUsd = 0;
  let unpricedTokens = 0;
  let unpricedRequests = 0;
  let latestContextTokens = 0;
  let lastModel = '';
  let lastModelDisplay = '未知模型';
  let firstTimestampMs = Number.MAX_SAFE_INTEGER;
  let lastTimestampMs = Math.max(trMtimeMs, dbData?.mtimeMs || 0);

  const requests = [];
  for (const r of rawRequests) {
    totalInput += r.inputTokens;
    totalCache += r.cacheReadTokens;
    totalOutput += r.outputTokens;
    latestContextTokens = r.inputTokens + r.cacheReadTokens;
    if (r.model && r.model !== 'unknown') {
      lastModel = r.model;
      lastModelDisplay = r.modelDisplay;
    }
    if (r.timestampMs < firstTimestampMs) firstTimestampMs = r.timestampMs;
    if (r.timestampMs > lastTimestampMs) lastTimestampMs = r.timestampMs;

    const { costUsd, cacheSavingsUsd } = estimateRequestCostUsd({
      model: r.model,
      inputTokens: r.inputTokens,
      cacheReadTokens: r.cacheReadTokens,
      outputTokens: r.outputTokens,
      timestampMs: r.timestampMs,
    });
    if (costUsd != null) {
      totalCostUsd += costUsd;
    } else {
      unpricedTokens += r.inputTokens + r.cacheReadTokens + r.outputTokens;
      unpricedRequests++;
    }
    totalCacheSavingsUsd += cacheSavingsUsd;

    requests.push({
      convId,
      stepIndex: r.stepIndex,
      timestampMs: r.timestampMs,
      model: r.model,
      modelDisplay: r.modelDisplay,
      inputTokens: r.inputTokens,
      cacheReadTokens: r.cacheReadTokens,
      outputTokens: r.outputTokens,
      totalTokens: r.inputTokens + r.cacheReadTokens + r.outputTokens,
      costUsd,
      cacheSavingsUsd,
      hasThinking: r.hasThinking,
      tools: r.tools,
    });
  }

  if (firstTimestampMs === Number.MAX_SAFE_INTEGER) {
    firstTimestampMs = lastTimestampMs;
  }

  const chapterTitle = readChapterTitle(convId);
  const title = chapterTitle || firstPrompt || `對話 ${convId.slice(0, 8)}`;

  const value = {
    id: convId,
    title,
    isSubagent,
    lastModel,
    lastModelDisplay,
    firstTimestampMs,
    lastTimestampMs,
    mtimeMs: Math.max(trMtimeMs, dbData?.mtimeMs || 0),
    sizeBytes: Math.max(trSize, dbData?.sizeBytes || 0),
    userTurnCount,
    requestCount: requests.length,
    thinkingCount,
    compactionCount: compactions.length,
    compactions,
    totalInput,
    totalCache,
    totalOutput,
    totalTokens: totalInput + totalCache + totalOutput,
    latestContextTokens,
    totalCostUsd,
    totalCacheSavingsUsd,
    unpricedTokens,
    unpricedRequests,
    requests,
  };

  summaryCache.set(convId, { stamp, value });
  scheduleDiskCacheSave();
  return value;
}

export function scanAllConversations() {
  loadDiskCacheOnce();
  const idSet = new Set();

  const brainDir = getBrainDir();
  if (fs.existsSync(brainDir)) {
    try {
      for (const entry of fs.readdirSync(brainDir, { withFileTypes: true })) {
        if (entry.isDirectory() && UUID_RE.test(entry.name)) {
          idSet.add(entry.name);
        }
      }
    } catch {}
  }

  const convDir = getConversationsDir();
  if (fs.existsSync(convDir)) {
    try {
      for (const file of fs.readdirSync(convDir)) {
        if (file.endsWith('.db')) {
          const id = file.slice(0, -3);
          if (UUID_RE.test(id)) idSet.add(id);
        }
      }
    } catch {}
  }

  const list = [];
  for (const id of idSet) {
    const parsed = parseConversationSummary(id);
    if (parsed && (parsed.requestCount > 0 || parsed.thinkingCount > 0 || parsed.userTurnCount > 0)) {
      list.push(parsed);
    }
  }

  for (const key of summaryCache.keys()) {
    if (!idSet.has(key)) summaryCache.delete(key);
  }

  list.sort((a, b) => b.lastTimestampMs - a.lastTimestampMs);
  return list;
}

export function getRangeStartMs(range = '7d', nowMs = Date.now()) {
  const d = new Date(nowMs);
  if (range === 'today') {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }
  if (range === '24h') return nowMs - 24 * 60 * 60 * 1000;
  if (range === '7d') return nowMs - 7 * 24 * 60 * 60 * 1000;
  if (range === '30d') return nowMs - 30 * 24 * 60 * 60 * 1000;
  return 0; // 'all'
}

function localDateKey(ms) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildOverview({ range = '7d' } = {}) {
  const nowMs = Date.now();
  const startMs = getRangeStartMs(range, nowMs);
  const conversations = scanAllConversations();

  let totalRequests = 0;
  let totalInput = 0;
  let totalCache = 0;
  let totalOutput = 0;
  let totalCostUsd = 0;
  let totalCacheSavingsUsd = 0;
  let totalUnpricedTokens = 0;
  let totalUnpricedRequests = 0;
  let totalCompactions = 0;
  let activeConversations = 0;

  const modelMap = new Map();
  const dayMap = new Map();
  const convRanking = [];

  for (const conv of conversations) {
    let cReq = 0;
    let cIn = 0;
    let cCache = 0;
    let cOut = 0;
    let cCost = 0;
    let cSavings = 0;
    let cCompactions = 0;
    let cLastMs = 0;

    for (const cp of conv.compactions || []) {
      if (cp.timestampMs >= startMs) cCompactions++;
    }

    for (const r of conv.requests) {
      if (r.timestampMs < startMs) continue;
      cReq++;
      cIn += r.inputTokens;
      cCache += r.cacheReadTokens;
      cOut += r.outputTokens;
      if (r.costUsd != null) {
        cCost += r.costUsd;
      } else {
        totalUnpricedTokens += r.totalTokens;
        totalUnpricedRequests++;
      }
      cSavings += r.cacheSavingsUsd;
      if (r.timestampMs > cLastMs) cLastMs = r.timestampMs;

      const mKey = r.modelDisplay || r.model || '未知模型';
      let mBucket = modelMap.get(mKey);
      if (!mBucket) {
        const rate = resolveModelRate(r.model, r.timestampMs);
        mBucket = {
          model: r.model,
          modelDisplay: mKey,
          requests: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          costUsd: 0,
          cacheSavingsUsd: 0,
          rate: rate ? { input: rate.input, cache: rate.cache, output: rate.output } : null,
        };
        modelMap.set(mKey, mBucket);
      }
      mBucket.requests++;
      mBucket.inputTokens += r.inputTokens;
      mBucket.cacheReadTokens += r.cacheReadTokens;
      mBucket.outputTokens += r.outputTokens;
      mBucket.totalTokens += r.totalTokens;
      if (r.costUsd != null) mBucket.costUsd += r.costUsd;
      mBucket.cacheSavingsUsd += r.cacheSavingsUsd;

      const dKey = localDateKey(r.timestampMs);
      let dBucket = dayMap.get(dKey);
      if (!dBucket) {
        dBucket = {
          date: dKey,
          requests: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          costUsd: 0,
        };
        dayMap.set(dKey, dBucket);
      }
      dBucket.requests++;
      dBucket.inputTokens += r.inputTokens;
      dBucket.cacheReadTokens += r.cacheReadTokens;
      dBucket.outputTokens += r.outputTokens;
      dBucket.totalTokens += r.totalTokens;
      if (r.costUsd != null) dBucket.costUsd += r.costUsd;
    }

    if (cReq > 0) {
      activeConversations++;
      totalRequests += cReq;
      totalInput += cIn;
      totalCache += cCache;
      totalOutput += cOut;
      totalCostUsd += cCost;
      totalCacheSavingsUsd += cSavings;
      totalCompactions += cCompactions;

      const cacheBase = cIn + cCache;
      convRanking.push({
        id: conv.id,
        title: conv.title,
        isSubagent: conv.isSubagent,
        lastModelDisplay: conv.lastModelDisplay,
        lastTimestampMs: cLastMs || conv.lastTimestampMs,
        requests: cReq,
        compactions: cCompactions,
        inputTokens: cIn,
        cacheReadTokens: cCache,
        outputTokens: cOut,
        totalTokens: cIn + cCache + cOut,
        latestContextTokens: conv.latestContextTokens,
        cacheHitRate: cacheBase > 0 ? cCache / cacheBase : 0,
        costUsd: cCost,
        cacheSavingsUsd: cSavings,
      });
    }
  }

  convRanking.sort((a, b) => b.costUsd - a.costUsd || b.totalTokens - a.totalTokens);

  const models = Array.from(modelMap.values())
    .map((m) => ({
      ...m,
      cacheHitRate:
        m.inputTokens + m.cacheReadTokens > 0
          ? m.cacheReadTokens / (m.inputTokens + m.cacheReadTokens)
          : 0,
    }))
    .sort((a, b) => b.costUsd - a.costUsd || b.totalTokens - a.totalTokens);

  const days = [];
  if (range === '7d' || range === '30d') {
    const span = range === '7d' ? 7 : 30;
    for (let offset = span - 1; offset >= 0; offset--) {
      const k = localDateKey(nowMs - offset * 86400000);
      days.push(
        dayMap.get(k) || {
          date: k,
          requests: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          costUsd: 0,
        }
      );
    }
  } else {
    days.push(...Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-30));
  }

  const totalTokens = totalInput + totalCache + totalOutput;
  const cacheDenominator = totalInput + totalCache;

  const sidebarList = conversations.slice(0, 150).map((c) => ({
    id: c.id,
    title: c.title,
    isSubagent: c.isSubagent,
    lastModelDisplay: c.lastModelDisplay,
    lastTimestampMs: c.lastTimestampMs,
    isLive: nowMs - c.mtimeMs < 90 * 1000,
    requestCount: c.requestCount,
    thinkingCount: c.thinkingCount,
    compactionCount: c.compactionCount,
    totalTokens: c.totalTokens,
    latestContextTokens: c.latestContextTokens,
    totalCostUsd: c.totalCostUsd,
  }));

  return {
    range,
    generatedAt: nowMs,
    totalConversationsFound: conversations.length,
    summary: {
      requests: totalRequests,
      activeConversations,
      inputTokens: totalInput,
      cacheReadTokens: totalCache,
      outputTokens: totalOutput,
      totalTokens,
      cacheHitRate: cacheDenominator > 0 ? totalCache / cacheDenominator : 0,
      costUsd: totalCostUsd,
      cacheSavingsUsd: totalCacheSavingsUsd,
      unpricedTokens: totalUnpricedTokens,
      unpricedRequests: totalUnpricedRequests,
      compactions: totalCompactions,
      avgTokensPerRequest: totalRequests > 0 ? Math.round(totalTokens / totalRequests) : 0,
    },
    models,
    days,
    ranking: convRanking.slice(0, 60),
    sidebar: sidebarList,
  };
}

export function queryRequests({ range = '7d', model = '', convId = '', q = '', limit = 200 } = {}) {
  const startMs = getRangeStartMs(range, Date.now());
  const conversations = scanAllConversations();
  const titleMap = new Map(conversations.map((c) => [c.id, c.title]));
  const queryLower = String(q || '').trim().toLowerCase();
  const modelFilter = String(model || '').trim();
  const convFilter = String(convId || '').trim();

  const out = [];
  for (const conv of conversations) {
    if (convFilter && conv.id !== convFilter) continue;
    for (const r of conv.requests) {
      if (r.timestampMs < startMs) continue;
      if (modelFilter && r.modelDisplay !== modelFilter && r.model !== modelFilter) continue;
      const title = titleMap.get(r.convId) || '';
      if (queryLower) {
        const hay = `${title} ${r.modelDisplay} ${r.tools.join(' ')}`.toLowerCase();
        if (!hay.includes(queryLower)) continue;
      }
      const cacheDenom = r.inputTokens + r.cacheReadTokens;
      out.push({
        ...r,
        convTitle: title,
        cacheHitRate: cacheDenom > 0 ? r.cacheReadTokens / cacheDenom : 0,
      });
    }
  }

  out.sort((a, b) => b.timestampMs - a.timestampMs);
  const max = Math.max(10, Math.min(500, Number(limit) || 200));
  return {
    total: out.length,
    items: out.slice(0, max),
  };
}

// Reads full uncut conversation turns & thinking blocks, enriched with exact per-step DB stats
export function readConversationDetail(convId) {
  if (!UUID_RE.test(String(convId || ''))) return null;
  const logsDir = path.join(getBrainDir(), convId, '.system_generated', 'logs');
  const fullPath = path.join(logsDir, 'transcript_full.jsonl');
  const compactPath = path.join(logsDir, 'transcript.jsonl');
  const targetPath = fs.existsSync(fullPath) ? fullPath : compactPath;

  const dbData = readConversationDbRecords(convId);
  const dbByStep = new Map();
  if (dbData) {
    for (const g of dbData.generations) {
      for (const sIdx of g.stepIndices) {
        dbByStep.set(sIdx, g);
      }
    }
  }

  if (!fs.existsSync(targetPath) && !dbData) return null;

  let mtimeMs = dbData?.mtimeMs || 0;
  const events = [];
  let firstPrompt = '';
  let selectedModel = '';
  let lastModel = '';
  let compactionCount = 0;

  if (fs.existsSync(targetPath)) {
    try {
      const stat = fs.statSync(targetPath);
      mtimeMs = Math.max(mtimeMs, stat.mtimeMs);
      const lines = fs.readFileSync(targetPath, 'utf8').split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line || line[0] !== '{') continue;
        let obj;
        try {
          obj = JSON.parse(line);
        } catch {
          continue;
        }
        const ts = obj.created_at ? Date.parse(obj.created_at) : mtimeMs;
        const stepIdx = obj.step_index ?? i;

        if (obj.type === 'CHECKPOINT') {
          compactionCount++;
          events.push({
            kind: 'compaction',
            compactionIndex: compactionCount,
            stepIndex: stepIdx,
            timestampMs: ts,
          });
        } else if (obj.type === 'USER_INPUT') {
          const foundModel = extractSelectedModel(obj.content);
          if (foundModel) {
            selectedModel = foundModel;
            if (!lastModel) lastModel = foundModel;
          }
          const text = cleanUserPrompt(obj.content);
          if (!firstPrompt && text) firstPrompt = text.slice(0, 90);
          if (text) {
            events.push({
              kind: 'user',
              stepIndex: stepIdx,
              timestampMs: ts,
              text,
            });
          }
        } else if (obj.type === 'PLANNER_RESPONSE') {
          const dbGen = dbByStep.get(stepIdx);
          const inT = Number(obj.input_tokens) || dbGen?.inputTokens || 0;
          const cacheT = Number(obj.cache_read_tokens) || dbGen?.cacheReadTokens || 0;
          const outT = Number(obj.output_tokens) || dbGen?.outputTokens || 0;
          const model = dbGen?.model || obj.model || selectedModel || lastModel || '';
          if (model) lastModel = model;

          const thinking = typeof obj.thinking === 'string' ? obj.thinking.trim() : '';
          const reply = typeof obj.content === 'string' ? obj.content.trim() : '';
          const tools = extractToolNames(obj.tool_calls);

          const est =
            inT + cacheT + outT > 0
              ? estimateRequestCostUsd({
                  model,
                  inputTokens: inT,
                  cacheReadTokens: cacheT,
                  outputTokens: outT,
                  timestampMs: ts,
                })
              : { costUsd: null, cacheSavingsUsd: 0, rate: null };

          if (thinking || reply || tools.length > 0) {
            events.push({
              kind: 'assistant',
              stepIndex: stepIdx,
              timestampMs: ts,
              model,
              modelDisplay: formatModelDisplay(model),
              thinking,
              reply: reply.length > 600 ? `${reply.slice(0, 600)}…` : reply,
              replyFullLength: reply.length,
              tools,
              inputTokens: inT,
              cacheReadTokens: cacheT,
              outputTokens: outT,
              costUsd: est.costUsd,
              cacheSavingsUsd: est.cacheSavingsUsd,
            });
          }
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  // Use authoritative summary totals from parseConversationSummary so header matches dashboard 100%
  const summary = parseConversationSummary(convId);
  const totalInput = summary?.totalInput || 0;
  const totalCache = summary?.totalCache || 0;
  const totalOutput = summary?.totalOutput || 0;
  const totalTokens = summary?.totalTokens || 0;
  const latestContextTokens = summary?.latestContextTokens || 0;
  const totalCostUsd = summary?.totalCostUsd || 0;
  const totalCacheSavingsUsd = summary?.totalCacheSavingsUsd || 0;
  const requestCount = summary?.requestCount || 0;
  const effModel = summary?.lastModel || lastModel;
  const effRate = resolveModelRate(effModel);
  const contextMaxTokens = effRate?.contextWindow || 1000000;
  const cacheDenom = totalInput + totalCache;

  const chapterTitle = readChapterTitle(convId);
  const title = chapterTitle || firstPrompt || summary?.title || `對話 ${convId.slice(0, 8)}`;

  return {
    id: convId,
    title,
    mtimeMs,
    isLive: Date.now() - mtimeMs < 90 * 1000,
    lastModel: effModel,
    lastModelDisplay: formatModelDisplay(effModel),
    requestCount,
    compactionCount: compactionCount || summary?.compactionCount || 0,
    totalInput,
    totalCache,
    totalOutput,
    totalTokens,
    latestContextTokens,
    contextMaxTokens,
    cacheHitRate: cacheDenom > 0 ? totalCache / cacheDenom : 0,
    totalCostUsd,
    totalCacheSavingsUsd,
    events,
  };
}
