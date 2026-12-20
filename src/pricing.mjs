// Official public API reference rates (USD per 1M tokens).
// Output includes thinking tokens. Pure static local reference table — zero network calls.

export const MODEL_PRICING = Object.freeze([
  {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    input: 3.0,
    cache: 0.15,
    output: 15.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    input: 4.0,
    cache: 0.2,
    output: 20.0,
    promoUntil: '2026-12-01',
    promo: { input: 2.0, cache: 0.1, output: 10.0 },
    contextWindow: 1000000,
  },
  {
    id: 'gemini-4-argon',
    label: 'Gemini 4 Argon',
    input: 4.0,
    cache: 0.2,
    output: 20.0,
    promoUntil: '2026-12-01',
    promo: { input: 2.0, cache: 0.1, output: 10.0 },
    contextWindow: 1000000,
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    input: 1.5,
    cache: 0.075,
    output: 7.5,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-3.1-pro',
    label: 'Gemini 3.1 Pro',
    input: 2.0,
    cache: 0.2,
    output: 12.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    input: 0.5,
    cache: 0.05,
    output: 3.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-3.7-flash',
    label: 'Gemini 3.7 Flash',
    input: 0.5,
    cache: 0.05,
    output: 3.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-3.6-flash',
    label: 'Gemini 3.6 Flash',
    input: 0.5,
    cache: 0.05,
    output: 3.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-3.5-flash',
    label: 'Gemini 3.5 Flash',
    input: 0.5,
    cache: 0.05,
    output: 3.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-3-flash',
    label: 'Gemini 3 Flash',
    input: 0.5,
    cache: 0.05,
    output: 3.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    input: 1.25,
    cache: 0.3125,
    output: 10.0,
    contextWindow: 1000000,
  },
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    input: 0.3,
    cache: 0.075,
    output: 2.5,
    contextWindow: 1000000,
  },
  {
    id: 'claude-opus-5-5',
    label: 'Claude Opus 5.5',
    input: 4.0,
    cache: 0.2,
    output: 20.0,
    contextWindow: 200000,
  },
  {
    id: 'claude-sonnet-5-5',
    label: 'Claude Sonnet 5.5',
    input: 2.0,
    cache: 0.1,
    output: 10.0,
    contextWindow: 200000,
  },
  {
    id: 'claude-opus-4-6',
    label: 'Claude Opus 4.6',
    input: 15.0,
    cache: 1.5,
    output: 75.0,
    contextWindow: 200000,
  },
  {
    id: 'claude-sonnet-4-6',
    label: 'Claude Sonnet 4.6',
    input: 3.0,
    cache: 0.3,
    output: 15.0,
    contextWindow: 200000,
  },
  {
    id: 'claude-haiku-4-5',
    label: 'Claude Haiku 4.5',
    input: 1.0,
    cache: 0.1,
    output: 5.0,
    contextWindow: 200000,
  },
]);

export function normalizeModelSlug(raw = '') {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^models\//, '')
    .replace(/^[a-z]{2}\.[a-z0-9-]+\./, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '-')
    .replace(/_/g, '-')
    .replace(/(claude-(?:opus|sonnet|haiku)-\d+)\.(\d+)/, '$1-$2');
}

export function formatModelDisplay(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '未知模型';
  const cleaned = s
    .replace(/^models\//i, '')
    .replace(/^[a-z]{2}\.[a-z0-9-]+\./i, '');

  // Extract trailing effort in parentheses if already formatted like "Gemini 4 Carbon (High)"
  let explicitEffort = '';
  const parenMatch = cleaned.match(/\(([^)]+)\)\s*$/);
  const withoutParen = parenMatch
    ? cleaned.slice(0, parenMatch.index).trim()
    : cleaned;
  if (parenMatch) {
    explicitEffort = parenMatch[1].trim();
  }

  const effortMap = {
    xhigh: 'XHigh',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    minimal: 'Minimal',
    thinking: 'Thinking',
  };

  const parts = withoutParen.split(/[-_\s]+/).filter(Boolean);
  let effort = explicitEffort;
  if (!effort && parts.length > 2) {
    const last = parts[parts.length - 1].toLowerCase();
    if (effortMap[last]) {
      effort = effortMap[last];
      parts.pop();
    }
  } else if (effort) {
    effort = effortMap[effort.toLowerCase()] || effort;
  }

  const filtered = parts.filter((p) => p.toLowerCase() !== 'tiered');
  const nice = filtered
    .map((p) => {
      const low = p.toLowerCase();
      if (low === 'gpt') return 'GPT';
      if (low === 'oss') return 'OSS';
      if (low === 'pro') return 'Pro';
      if (low === 'flash') return 'Flash';
      if (low === 'lite') return 'Lite';
      if (/^\d+(\.\d+)?$/.test(p)) return p;
      return p.charAt(0).toUpperCase() + p.slice(1);
    })
    .join(' ');

  return effort ? `${nice} (${effort})` : nice;
}

export function resolveModelRate(rawModel, timestampMs = Date.now()) {
  const key = normalizeModelSlug(rawModel);
  if (!key) return null;

  let match = MODEL_PRICING.find((r) => key === r.id);
  if (!match) {
    for (const r of MODEL_PRICING) {
      if (key.startsWith(`${r.id}-`) || key.includes(r.id)) {
        if (!match || r.id.length > match.id.length) match = r;
      }
    }
  }
  if (!match) {
    if (key.includes('neon')) match = MODEL_PRICING.find((r) => r.id === 'gemini-4-neon');
    else if (key.includes('carbon')) match = MODEL_PRICING.find((r) => r.id === 'gemini-4-carbon');
    else if (key.includes('argon')) match = MODEL_PRICING.find((r) => r.id === 'gemini-4-argon');
    else if (key.includes('hydrogen')) match = MODEL_PRICING.find((r) => r.id === 'gemini-4-hydrogen');
    else if (key.includes('flash') && key.includes('3')) match = MODEL_PRICING.find((r) => r.id === 'gemini-3-flash');
    else if (key.includes('pro') && key.includes('3')) match = MODEL_PRICING.find((r) => r.id === 'gemini-3.1-pro');
  }
  if (!match) return null;

  const day = Number.isFinite(timestampMs)
    ? new Date(timestampMs).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  if (match.promoUntil && match.promo && day < match.promoUntil) {
    return {
      ...match,
      input: match.promo.input,
      cache: match.promo.cache,
      output: match.promo.output,
      isPromo: true,
    };
  }
  return { ...match, isPromo: false };
}

export function estimateRequestCostUsd({ model, inputTokens = 0, cacheReadTokens = 0, outputTokens = 0, timestampMs }) {
  const rate = resolveModelRate(model, timestampMs);
  if (!rate) return { costUsd: null, cacheSavingsUsd: 0, rate: null };

  const inT = Number.isFinite(inputTokens) ? Math.max(0, inputTokens) : 0;
  const cacheT = Number.isFinite(cacheReadTokens) ? Math.max(0, cacheReadTokens) : 0;
  const outT = Number.isFinite(outputTokens) ? Math.max(0, outputTokens) : 0;

  const costUsd = (inT * rate.input + cacheT * rate.cache + outT * rate.output) / 1e6;
  const cacheSavingsUsd = (cacheT * Math.max(0, rate.input - rate.cache)) / 1e6;

  return {
    costUsd: Number.isFinite(costUsd) ? costUsd : null,
    cacheSavingsUsd: Number.isFinite(cacheSavingsUsd) ? cacheSavingsUsd : 0,
    rate,
  };
}
