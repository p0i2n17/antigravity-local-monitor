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

const DEMO_THOUGHT_1 =
  'First, let me inspect `src/ws-client.mjs` to locate where `reconnectTimer` is scheduled. If an error event and a close event fire back-to-back, scheduling without clearing the existing handle can spawn parallel sockets.\n\nNext, I will compute a bounded jittered backoff (`min(30000, 500 * 2^attempt)`) and verify cleanup on `dispose()`.';

const DEMO_THOUGHT_2 =
  'All unit tests in `tests/ws-reconnect.test.mjs` passed across 12 simulated disconnect cycles. Memory usage stayed flat with zero leaked event listeners, confirming the epoch guard prevents overlapping sockets.';

const DEMO_TRANSLATIONS = {
  'zh-TW': {
    [DEMO_THOUGHT_1]:
      '首先檢查 `src/ws-client.mjs` 中排程 `reconnectTimer` 的位置。如果 error 與 close 事件連續觸發，未先清除舊計時器就直接重新排程，可能會同時產生多條並行的 WebSocket 連線。\n\n接著我會實作帶隨機抖動的上限指數退避（`min(30000, 500 * 2^attempt)`），並驗證 `dispose()` 時是否完整釋放資源。',
    [DEMO_THOUGHT_2]:
      '`tests/ws-reconnect.test.mjs` 的全部單元測試已通過 12 輪模擬斷線重連循環。記憶體曲線維持平穩且零監聽器洩漏，確認連線世代鎖（epoch guard）成功防止重疊連線。',
  },
  'zh-CN': {
    [DEMO_THOUGHT_1]:
      '首先检查 `src/ws-client.mjs` 中调度 `reconnectTimer` 的位置。如果 error 与 close 事件连续触发，未清除旧定时器就直接重新调度，可能会同时创建多条并行 WebSocket 连接。\n\n接下来我会实现带随机抖动的上限指数退避（`min(30000, 500 * 2^attempt)`），并验证 `dispose()` 时的资源清理。',
    [DEMO_THOUGHT_2]:
      '`tests/ws-reconnect.test.mjs` 的全部单元测试已通过 12 轮模拟断线重连循环。内存占用保持平稳且零事件监听器泄漏，确认 epoch 守卫已防止重叠连接。',
  },
  en: {
    [DEMO_THOUGHT_1]: DEMO_THOUGHT_1,
    [DEMO_THOUGHT_2]: DEMO_THOUGHT_2,
  },
  ja: {
    [DEMO_THOUGHT_1]:
      'まず `src/ws-client.mjs` を確認し、`reconnectTimer` がスケジュールされる箇所を特定します。error と close イベントが連続して発火した場合、既存のタイマーを解除せずに再予約すると並列ソケットが生成される恐れがあります。\n\n次に上限付きジッター指数バックオフ（`min(30000, 500 * 2^attempt)`）を実装し、`dispose()` 時のクリーンアップを検証します。',
    [DEMO_THOUGHT_2]:
      '`tests/ws-reconnect.test.mjs` の全ユニットテストが 12 回の模擬切断サイクルを通過しました。メモリ使用量は安定しておりイベントリスナーのリークもゼロで、エポックガードが重複ソケットを防いでいることを確認できました。',
  },
  ko: {
    [DEMO_THOUGHT_1]:
      '먼저 `src/ws-client.mjs`에서 `reconnectTimer`가 예약되는 위치를 확인하겠습니다. error와 close 이벤트가 연속으로 발생하면 기존 핸들을 해제하지 않은 채 재예약되어 병렬 소켓이 생성될 수 있습니다.\n\n다음으로 상한 지터 지수 백오프(`min(30000, 500 * 2^attempt)`)를 계산하고 `dispose()` 호출 시 정리 여부를 검증하겠습니다.',
    [DEMO_THOUGHT_2]:
      '`tests/ws-reconnect.test.mjs`의 모든 단위 테스트가 12회의 모의 연결 해제 주기를 통과했습니다. 메모리 사용량이 일정하게 유지되고 이벤트 리스너 누수가 없어 epoch 가드가 중복 소켓을 방지함을 확인했습니다.',
  },
  es: {
    [DEMO_THOUGHT_1]:
      'Primero inspeccionaré `src/ws-client.mjs` para localizar dónde se programa `reconnectTimer`. Si un evento error y un evento close se disparan seguidos, programar sin limpiar el temporizador previo puede crear sockets paralelos.\n\nLuego calcularé un retroceso exponencial con jitter acotado (`min(30000, 500 * 2^attempt)`) y verificaré la limpieza en `dispose()`.',
    [DEMO_THOUGHT_2]:
      'Todas las pruebas unitarias en `tests/ws-reconnect.test.mjs` pasaron en 12 ciclos simulados de desconexión. El uso de memoria se mantuvo estable sin fugas de listeners, confirmando que el guardia de época evita sockets superpuestos.',
  },
  fr: {
    [DEMO_THOUGHT_1]:
      "Je vais d'abord inspecter `src/ws-client.mjs` pour repérer où `reconnectTimer` est planifié. Si les événements error et close se déclenchent coup sur coup, replanifier sans annuler le timer existant peut créer des sockets parallèles.\n\nEnsuite, je calculerai un délai exponentiel borné avec gigue (`min(30000, 500 * 2^attempt)`) et vérifierai le nettoyage dans `dispose()`.",
    [DEMO_THOUGHT_2]:
      "Tous les tests unitaires de `tests/ws-reconnect.test.mjs` ont réussi sur 12 cycles simulés de déconnexion. La mémoire est restée stable sans fuite d'écouteurs, confirmant que le garde d'époque empêche les sockets concurrents.",
  },
  de: {
    [DEMO_THOUGHT_1]:
      'Zuerst prüfe ich `src/ws-client.mjs`, um zu sehen, wo `reconnectTimer` geplant wird. Wenn ein error- und ein close-Event direkt nacheinander feuern, können ohne Bereinigung des bestehenden Timers parallele Sockets entstehen.\n\nAls Nächstes berechne ich ein begrenztes exponentielles Backoff mit Jitter (`min(30000, 500 * 2^attempt)`) und verifiziere die Bereinigung in `dispose()`.',
    [DEMO_THOUGHT_2]:
      'Alle Unit-Tests in `tests/ws-reconnect.test.mjs` haben 12 simulierte Verbindungsabbrüche bestanden. Der Speicherverbrauch blieb konstant ohne geleakte Listener, sodass der Epoch-Guard überlappende Sockets sicher verhindert.',
  },
  vi: {
    [DEMO_THOUGHT_1]:
      'Trước tiên, tôi sẽ kiểm tra `src/ws-client.mjs` để xác định vị trí lập lịch `reconnectTimer`. Nếu sự kiện error và close kích hoạt liên tiếp mà không hủy bộ hẹn giờ cũ, hệ thống có thể mở nhiều socket song song.\n\nTiếp theo, tôi sẽ tính toán backoff lũy thừa có jitter giới hạn (`min(30000, 500 * 2^attempt)`) và xác minh dọn dẹp trong `dispose()`.',
    [DEMO_THOUGHT_2]:
      'Toàn bộ unit test trong `tests/ws-reconnect.test.mjs` đã vượt qua 12 chu kỳ mô phỏng mất kết nối. Mức dùng bộ nhớ ổn định và không rò rỉ listener, xác nhận epoch guard đã ngăn socket chồng chéo.',
  },
  th: {
    [DEMO_THOUGHT_1]:
      'ขั้นแรกขอตรวจสอบ `src/ws-client.mjs` เพื่อหาตำแหน่งที่ตั้งเวลา `reconnectTimer` หากอีเวนต์ error และ close เกิดขึ้นติดกันโดยไม่ล้างตัวจับเวลาเดิม อาจทำให้เกิดซ็อกเก็ตซ้อนทับกันหลายตัวได้\n\nถัดไปจะคำนวณ exponential backoff แบบมี jitter และจำกัดเพดาน (`min(30000, 500 * 2^attempt)`) พร้อมตรวจสอบการคืนทรัพยากรใน `dispose()`',
    [DEMO_THOUGHT_2]:
      'ยูนิตเทสต์ทั้งหมดใน `tests/ws-reconnect.test.mjs` ผ่านครบทั้ง 12 รอบจำลองการตัดการเชื่อมต่อ การใช้หน่วยความจำคงที่และไม่มี event listener รั่วไหล ยืนยันว่า epoch guard ป้องกันซ็อกเก็ตซ้อนทับได้จริง',
  },
  'pt-BR': {
    [DEMO_THOUGHT_1]:
      'Primeiro vou inspecionar `src/ws-client.mjs` para localizar onde `reconnectTimer` é agendado. Se um evento error e um close dispararem em sequência sem limpar o timer anterior, podem surgir sockets paralelos.\n\nEm seguida, vou calcular um backoff exponencial com jitter limitado (`min(30000, 500 * 2^attempt)`) e validar a limpeza em `dispose()`.',
    [DEMO_THOUGHT_2]:
      'Todos os testes unitários em `tests/ws-reconnect.test.mjs` passaram em 12 ciclos simulados de desconexão. O uso de memória permaneceu estável sem vazamento de listeners, confirmando que a guarda de época evita sockets sobrepostos.',
  },
};

export function getDemoTranslation(text, targetLang) {
  const bucket = DEMO_TRANSLATIONS[targetLang] || DEMO_TRANSLATIONS['zh-TW'];
  const key = String(text || '').trim();
  return bucket?.[key] || null;
}
