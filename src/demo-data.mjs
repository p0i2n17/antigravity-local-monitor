// Synthetic demonstration dataset activated ONLY via AGY_MONITOR_DEMO=1.
// Used for public documentation screenshots so zero personal conversation data is ever exposed.

export function buildDemoOverview({ range = '7d' } = {}) {
  const now = Date.now();
  const dayMs = 86400000;
  const scale = range === 'today' ? 0.14 : range === '24h' ? 0.22 : range === '7d' ? 1 : range === '30d' ? 3.4 : 8.2;

  const days = [];
  const count = range === '30d' ? 14 : 7;
  const pattern = [18.4, 9.2, 24.6, 15.1, 31.8, 12.4, 21.5, 14.3, 28.1, 19.7, 11.2, 26.4, 17.9, 22.8];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now - i * dayMs);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const costUsd = Number((pattern[i % pattern.length] * (range === 'today' ? 0.4 : 1)).toFixed(2));
    days.push({
      date,
      requests: Math.round(costUsd * 12),
      inputTokens: Math.round(costUsd * 210_000),
      cacheReadTokens: Math.round(costUsd * 3_900_000),
      outputTokens: Math.round(costUsd * 42_000),
      totalTokens: Math.round(costUsd * 4_152_000),
      costUsd,
    });
  }

  const totalCostUsd = Number((133.0 * scale).toFixed(2));
  const totalInput = Math.round(24_800_000 * scale);
  const totalCache = Math.round(492_400_000 * scale);
  const totalOutput = Math.round(3_650_000 * scale);
  const totalTokens = totalInput + totalCache + totalOutput;
  const requests = Math.round(1420 * scale);
  const compactions = Math.max(1, Math.round(9 * scale));

  const models = [
    {
      model: 'gemini-4-neon-xhigh',
      modelDisplay: 'Gemini 4 Neon (XHigh)',
      requests: Math.round(requests * 0.56),
      inputTokens: Math.round(totalInput * 0.54),
      cacheReadTokens: Math.round(totalCache * 0.58),
      outputTokens: Math.round(totalOutput * 0.55),
      totalTokens: Math.round(totalTokens * 0.57),
      cacheHitRate: 0.955,
      costUsd: Number((totalCostUsd * 0.58).toFixed(2)),
    },
    {
      model: 'gemini-4-carbon-high',
      modelDisplay: 'Gemini 4 Carbon (High)',
      requests: Math.round(requests * 0.24),
      inputTokens: Math.round(totalInput * 0.25),
      cacheReadTokens: Math.round(totalCache * 0.24),
      outputTokens: Math.round(totalOutput * 0.24),
      totalTokens: Math.round(totalTokens * 0.24),
      cacheHitRate: 0.948,
      costUsd: Number((totalCostUsd * 0.26).toFixed(2)),
    },
    {
      model: 'claude-opus-5-5-high',
      modelDisplay: 'Claude Opus 5.5 (High)',
      requests: Math.round(requests * 0.11),
      inputTokens: Math.round(totalInput * 0.12),
      cacheReadTokens: Math.round(totalCache * 0.11),
      outputTokens: Math.round(totalOutput * 0.13),
      totalTokens: Math.round(totalTokens * 0.11),
      cacheHitRate: 0.941,
      costUsd: Number((totalCostUsd * 0.12).toFixed(2)),
    },
    {
      model: 'gemini-4-hydrogen-high',
      modelDisplay: 'Gemini 4 Hydrogen (High)',
      requests: Math.round(requests * 0.09),
      inputTokens: Math.round(totalInput * 0.09),
      cacheReadTokens: Math.round(totalCache * 0.07),
      outputTokens: Math.round(totalOutput * 0.08),
      totalTokens: Math.round(totalTokens * 0.08),
      cacheHitRate: 0.912,
      costUsd: Number((totalCostUsd * 0.04).toFixed(2)),
    },
  ];

  const demoConvs = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Refactor WebSocket reconnect & backoff handler',
      lastModelDisplay: 'Gemini 4 Neon (XHigh)',
      lastTimestampMs: now - 15_000,
      isLive: true,
      requests: 148,
      compactions: 3,
      inputTokens: 3_420_000,
      cacheReadTokens: 78_600_000,
      outputTokens: 482_000,
      totalTokens: 82_502_000,
      latestContextTokens: 248_000,
      cacheHitRate: 0.958,
      costUsd: 29.28,
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Build SQLite read-only analytics pipeline',
      lastModelDisplay: 'Gemini 4 Carbon (High)',
      lastTimestampMs: now - 3_600_000,
      isLive: false,
      requests: 112,
      compactions: 2,
      inputTokens: 2_190_000,
      cacheReadTokens: 54_100_000,
      outputTokens: 318_000,
      totalTokens: 56_608_000,
      latestContextTokens: 184_000,
      cacheHitRate: 0.961,
      costUsd: 25.94,
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      title: 'Audit API rate-limit & translation cache',
      lastModelDisplay: 'Claude Opus 5.5 (High)',
      lastTimestampMs: now - 14_400_000,
      isLive: false,
      requests: 64,
      compactions: 1,
      inputTokens: 1_240_000,
      cacheReadTokens: 28_400_000,
      outputTokens: 195_000,
      totalTokens: 29_835_000,
      latestContextTokens: 142_000,
      cacheHitRate: 0.958,
      costUsd: 14.54,
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      title: 'Design responsive dark/light theme tokens',
      lastModelDisplay: 'Gemini 4 Neon (XHigh)',
      lastTimestampMs: now - 86_400_000,
      isLive: false,
      requests: 52,
      compactions: 0,
      inputTokens: 890_000,
      cacheReadTokens: 19_200_000,
      outputTokens: 144_000,
      totalTokens: 20_234_000,
      latestContextTokens: 96_000,
      cacheHitRate: 0.956,
      costUsd: 7.71,
    },
  ];

  return {
    range,
    generatedAt: now,
    totalConversationsFound: 42,
    summary: {
      requests,
      activeConversations: Math.max(4, Math.round(18 * Math.min(2.3, scale))),
      inputTokens: totalInput,
      cacheReadTokens: totalCache,
      outputTokens: totalOutput,
      totalTokens,
      cacheHitRate: totalCache / (totalInput + totalCache),
      costUsd: totalCostUsd,
      cacheSavingsUsd: Number((totalCostUsd * 7.8).toFixed(2)),
      unpricedTokens: 0,
      unpricedRequests: 0,
      compactions,
      avgTokensPerRequest: Math.round(totalTokens / Math.max(1, requests)),
    },
    models,
    days,
    ranking: demoConvs,
    sidebar: demoConvs.map((c) => ({
      id: c.id,
      title: c.title,
      isSubagent: false,
      lastModelDisplay: c.lastModelDisplay,
      lastTimestampMs: c.lastTimestampMs,
      isLive: c.isLive,
      requestCount: c.requests,
      thinkingCount: Math.round(c.requests * 0.7),
      compactionCount: c.compactions,
      totalTokens: c.totalTokens,
      latestContextTokens: c.latestContextTokens,
      totalCostUsd: c.costUsd,
    })),
  };
}

export function buildDemoConversationDetail() {
  const now = Date.now();
  return {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Refactor WebSocket reconnect & backoff handler',
    mtimeMs: now - 15_000,
    isLive: true,
    lastModel: 'gemini-4-neon-xhigh',
    lastModelDisplay: 'Gemini 4 Neon (XHigh)',
    requestCount: 148,
    compactionCount: 3,
    totalInput: 3_420_000,
    totalCache: 78_600_000,
    totalOutput: 482_000,
    totalTokens: 82_502_000,
    latestContextTokens: 248_000,
    contextMaxTokens: 1_000_000,
    cacheHitRate: 0.958,
    totalCostUsd: 29.28,
    totalCacheSavingsUsd: 224.01,
    events: [
      {
        kind: 'user',
        stepIndex: 1,
        timestampMs: now - 180_000,
        text: 'Can we fix the WebSocket reconnect loop so it uses jittered exponential backoff and never duplicates active listeners?',
      },
      {
        kind: 'assistant',
        stepIndex: 2,
        timestampMs: now - 165_000,
        model: 'gemini-4-neon-xhigh',
        modelDisplay: 'Gemini 4 Neon (XHigh)',
        thinking:
          'First, let me inspect `src/ws-client.mjs` to locate where `reconnectTimer` is scheduled. If an error event and a close event fire back-to-back, scheduling without clearing the existing handle can spawn parallel sockets.\n\nNext, I will compute a bounded jittered backoff (`min(30000, 500 * 2^attempt)`) and verify cleanup on `dispose()`.',
        reply: 'I found the duplicate timer path in `src/ws-client.mjs` and will guard it with an active connection epoch.',
        replyFullLength: 102,
        tools: ['read_file', 'edit_file'],
        inputTokens: 18_400,
        cacheReadTokens: 212_000,
        outputTokens: 640,
        costUsd: 0.0966,
        cacheSavingsUsd: 0.604,
      },
      {
        kind: 'compaction',
        compactionIndex: 3,
        stepIndex: 45,
        timestampMs: now - 90_000,
      },
      {
        kind: 'assistant',
        stepIndex: 46,
        timestampMs: now - 30_000,
        model: 'gemini-4-neon-xhigh',
        modelDisplay: 'Gemini 4 Neon (XHigh)',
        thinking:
          'All unit tests in `tests/ws-reconnect.test.mjs` passed across 12 simulated disconnect cycles. Memory usage stayed flat with zero leaked event listeners, confirming the epoch guard prevents overlapping sockets.',
        reply: 'Verification complete — all 12 reconnect stress tests passed.',
        replyFullLength: 60,
        tools: ['run_command'],
        inputTokens: 14_200,
        cacheReadTokens: 233_800,
        outputTokens: 420,
        costUsd: 0.084,
        cacheSavingsUsd: 0.666,
      },
    ],
  };
}
