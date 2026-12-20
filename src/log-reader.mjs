import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { estimateRequestCostUsd, formatModelDisplay, resolveModelRate } from './pricing.mjs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getAntigravityBaseDir() {
  return path.join(os.homedir(), '.gemini', 'antigravity');
}

export function getBrainDir() {
  return path.join(getAntigravityBaseDir(), 'brain');
}

export function getChapterTitlesDir() {
  return path.join(getAntigravityBaseDir(), 'chapter_titles');
}

// Lightweight protobuf varint/length-delimited UTF-8 extractor for chapter_titles/*.pb
// Strictly read-only, extracts the latest chapter title if present.
function readChapterTitle(convId) {
  const pbPath = path.join(getChapterTitlesDir(), `${convId}.pb`);
  try {
    const buf = fs.readFileSync(pbPath);
    const strings = [];
    let i = 0;
    const decodeMessages = (slice, depth = 0) => {
      if (depth > 3) return;
      let pos = 0;
      while (pos < slice.length) {
        let tag = 0;
        let shift = 0;
        while (pos < slice.length) {
          const b = slice[pos++];
          tag |= (b & 0x7f) << shift;
          if ((b & 0x80) === 0) break;
          shift += 7;
          if (shift > 35) return;
        }
        const wire = tag & 7;
        const field = tag >>> 3;
        if (field <= 0) return;
        if (wire === 0) {
          while (pos < slice.length && (slice[pos++] & 0x80) !== 0) {}
        } else if (wire === 1) {
          pos += 8;
        } else if (wire === 5) {
          pos += 4;
        } else if (wire === 2) {
          let len = 0;
          shift = 0;
          while (pos < slice.length) {
            const b = slice[pos++];
            len |= (b & 0x7f) << shift;
            if ((b & 0x80) === 0) break;
            shift += 7;
            if (shift > 35) return;
          }
          if (len < 0 || pos + len > slice.length) return;
          const sub = slice.subarray(pos, pos + len);
          pos += len;
          if (depth === 0) {
            decodeMessages(sub, depth + 1);
          } else if (field === 3 && len >= 2 && len <= 240) {
            const txt = sub.toString('utf8').trim();
            if (txt && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(txt)) {
              strings.push(txt);
            }
          }
        } else {
          return;
        }
      }
    };
    decodeMessages(buf, 0);
    if (strings.length > 0) {
      return strings[0];
    }
  } catch {
    // Missing or unreadable chapter title file is normal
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

// Per-conversation parsed summary cache keyed by `${mtimeMs}:${size}`
const summaryCache = new Map();

function parseTranscriptSummary(convId, transcriptPath, stat) {
  const stamp = `${stat.mtimeMs}:${stat.size}`;
  const cached = summaryCache.get(convId);
  if (cached && cached.stamp === stamp) {
    return cached.value;
  }

  let raw = '';
  try {
    raw = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return null;
  }

  const lines = raw.split(/\r?\n/);
  let firstPrompt = '';
  let selectedModel = '';
  let lastModel = '';
  let lastTimestampMs = stat.mtimeMs;
  let firstTimestampMs = stat.birthtimeMs || stat.mtimeMs;
  let totalInput = 0;
  let totalCache = 0;
  let totalOutput = 0;
  let totalCostUsd = 0;
  let totalCacheSavingsUsd = 0;
  let unpricedTokens = 0;
  let unpricedRequests = 0;
  let requestCount = 0;
  let thinkingCount = 0;
  let userTurnCount = 0;
  let latestContextTokens = 0;
  let latestThinkingPreview = '';
  let isSubagent = false;

  const requests = [];
  const compactions = [];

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
    if (Number.isFinite(ts)) {
      if (firstTimestampMs === (stat.birthtimeMs || stat.mtimeMs) || ts < firstTimestampMs) {
        firstTimestampMs = ts;
      }
      if (ts > lastTimestampMs) lastTimestampMs = ts;
    }

    if (obj.type === 'CHECKPOINT') {
      compactions.push({
        stepIndex: obj.step_index ?? i,
        timestampMs: Number.isFinite(ts) ? ts : stat.mtimeMs,
      });
    } else if (obj.type === 'USER_INPUT') {
      userTurnCount++;
      const foundModel = extractSelectedModel(obj.content);
      if (foundModel) {
        selectedModel = foundModel;
        if (!lastModel) lastModel = foundModel;
      }
      const cleaned = cleanUserPrompt(obj.content);
      if (!firstPrompt && cleaned) {
        firstPrompt = cleaned.slice(0, 90);
      }
      if (i === 0 && obj.source && obj.source !== 'USER_EXPLICIT') {
        isSubagent = true;
      }
    } else if (obj.type === 'PLANNER_RESPONSE') {
      const inT = Number(obj.input_tokens) || 0;
      const cacheT = Number(obj.cache_read_tokens) || 0;
      const outT = Number(obj.output_tokens) || 0;
      const model = obj.model || selectedModel || lastModel || '';
      if (model) lastModel = model;

      const hasTokens = inT > 0 || cacheT > 0 || outT > 0;
      const thinkingText = typeof obj.thinking === 'string' ? obj.thinking.trim() : '';
      if (thinkingText) {
        thinkingCount++;
        latestThinkingPreview = thinkingText.slice(0, 140);
      }

      if (hasTokens) {
        requestCount++;
        totalInput += inT;
        totalCache += cacheT;
        totalOutput += outT;
        latestContextTokens = inT + cacheT;

        const reqTs = Number.isFinite(ts) ? ts : stat.mtimeMs;
        const { costUsd, cacheSavingsUsd } = estimateRequestCostUsd({
          model,
          inputTokens: inT,
          cacheReadTokens: cacheT,
          outputTokens: outT,
          timestampMs: reqTs,
        });
        if (costUsd != null) {
          totalCostUsd += costUsd;
        } else {
          unpricedTokens += inT + cacheT + outT;
          unpricedRequests++;
        }
        totalCacheSavingsUsd += cacheSavingsUsd;

        requests.push({
          convId,
          stepIndex: obj.step_index ?? i,
          timestampMs: reqTs,
          model: model || 'unknown',
          modelDisplay: formatModelDisplay(model),
          inputTokens: inT,
          cacheReadTokens: cacheT,
          outputTokens: outT,
          totalTokens: inT + cacheT + outT,
          costUsd,
          cacheSavingsUsd,
          hasThinking: Boolean(thinkingText),
          tools: extractToolNames(obj.tool_calls),
        });
      }
    }
  }

  const chapterTitle = readChapterTitle(convId);
  const title = chapterTitle || firstPrompt || `對話 ${convId.slice(0, 8)}`;

  const value = {
    id: convId,
    title,
    firstPrompt,
    isSubagent,
    lastModel,
    lastModelDisplay: formatModelDisplay(lastModel),
    firstTimestampMs,
    lastTimestampMs,
    mtimeMs: stat.mtimeMs,
    sizeBytes: stat.size,
    userTurnCount,
    requestCount,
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
    latestThinkingPreview,
    requests,
  };

  summaryCache.set(convId, { stamp, value });
  return value;
}

export function scanAllConversations() {
  const brainDir = getBrainDir();
  if (!fs.existsSync(brainDir)) return [];

  let entries;
  try {
    entries = fs.readdirSync(brainDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const activeIds = new Set();
  const list = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || !UUID_RE.test(entry.name)) continue;
    const convId = entry.name;
    const transcriptPath = path.join(brainDir, convId, '.system_generated', 'logs', 'transcript.jsonl');
    let stat;
    try {
      stat = fs.statSync(transcriptPath);
    } catch {
      continue;
    }
    if (!stat.isFile() || stat.size === 0) continue;
    activeIds.add(convId);
    const parsed = parseTranscriptSummary(convId, transcriptPath, stat);
    if (parsed) list.push(parsed);
  }

  // Prune stale cache entries
  for (const key of summaryCache.keys()) {
    if (!activeIds.has(key)) summaryCache.delete(key);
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

      // Model bucket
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

      // Daily bucket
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
      cacheHitRate: m.inputTokens + m.cacheReadTokens > 0 ? m.cacheReadTokens / (m.inputTokens + m.cacheReadTokens) : 0,
    }))
    .sort((a, b) => b.costUsd - a.costUsd || b.totalTokens - a.totalTokens);

  // Fill empty days for clean 7d/30d chart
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

  const sidebarList = conversations.slice(0, 120).map((c) => ({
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
    ranking: convRanking.slice(0, 50),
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

// Reads full uncut conversation turns & thinking blocks for the live thought viewer
export function readConversationDetail(convId) {
  if (!UUID_RE.test(String(convId || ''))) return null;
  const logsDir = path.join(getBrainDir(), convId, '.system_generated', 'logs');
  const fullPath = path.join(logsDir, 'transcript_full.jsonl');
  const compactPath = path.join(logsDir, 'transcript.jsonl');

  const targetPath = fs.existsSync(fullPath) ? fullPath : compactPath;
  if (!fs.existsSync(targetPath)) return null;

  let stat;
  let raw;
  try {
    stat = fs.statSync(targetPath);
    raw = fs.readFileSync(targetPath, 'utf8');
  } catch {
    return null;
  }

  const lines = raw.split(/\r?\n/);
  const events = [];
  let firstPrompt = '';
  let selectedModel = '';
  let lastModel = '';
  let totalInput = 0;
  let totalCache = 0;
  let totalOutput = 0;
  let totalCostUsd = 0;
  let totalCacheSavingsUsd = 0;
  let latestContextTokens = 0;
  let contextMaxTokens = 1000000;
  let requestCount = 0;
  let compactionCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line[0] !== '{') continue;
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      continue;
    }

    const ts = obj.created_at ? Date.parse(obj.created_at) : stat.mtimeMs;

    if (obj.type === 'CHECKPOINT') {
      compactionCount++;
      events.push({
        kind: 'compaction',
        compactionIndex: compactionCount,
        stepIndex: obj.step_index ?? i,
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
          stepIndex: obj.step_index ?? i,
          timestampMs: ts,
          text,
        });
      }
    } else if (obj.type === 'PLANNER_RESPONSE') {
      const inT = Number(obj.input_tokens) || 0;
      const cacheT = Number(obj.cache_read_tokens) || 0;
      const outT = Number(obj.output_tokens) || 0;
      const model = obj.model || selectedModel || lastModel || '';
      if (model) lastModel = model;

      const thinking = typeof obj.thinking === 'string' ? obj.thinking.trim() : '';
      const reply = typeof obj.content === 'string' ? obj.content.trim() : '';
      const tools = extractToolNames(obj.tool_calls);

      let costUsd = null;
      let cacheSavingsUsd = 0;
      if (inT > 0 || cacheT > 0 || outT > 0) {
        requestCount++;
        totalInput += inT;
        totalCache += cacheT;
        totalOutput += outT;
        latestContextTokens = inT + cacheT;
        const est = estimateRequestCostUsd({
          model,
          inputTokens: inT,
          cacheReadTokens: cacheT,
          outputTokens: outT,
          timestampMs: ts,
        });
        costUsd = est.costUsd;
        cacheSavingsUsd = est.cacheSavingsUsd;
        if (costUsd != null) totalCostUsd += costUsd;
        totalCacheSavingsUsd += cacheSavingsUsd;
        if (est.rate?.contextWindow) contextMaxTokens = est.rate.contextWindow;
      }

      if (thinking || reply || tools.length > 0) {
        events.push({
          kind: 'assistant',
          stepIndex: obj.step_index ?? i,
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
          costUsd,
          cacheSavingsUsd,
        });
      }
    }
  }

  const chapterTitle = readChapterTitle(convId);
  const title = chapterTitle || firstPrompt || `對話 ${convId.slice(0, 8)}`;
  const cacheDenom = totalInput + totalCache;

  return {
    id: convId,
    title,
    mtimeMs: stat.mtimeMs,
    isLive: Date.now() - stat.mtimeMs < 90 * 1000,
    lastModel,
    lastModelDisplay: formatModelDisplay(lastModel),
    requestCount,
    compactionCount,
    totalInput,
    totalCache,
    totalOutput,
    totalTokens: totalInput + totalCache + totalOutput,
    latestContextTokens,
    contextMaxTokens,
    cacheHitRate: cacheDenom > 0 ? totalCache / cacheDenom : 0,
    totalCostUsd,
    totalCacheSavingsUsd,
    events,
  };
}
