const CURRENCY_META = {
  TWD: { symbol: 'NT$', decimals: 2 },
  USD: { symbol: '$', decimals: 2 },
  CNY: { symbol: '¥', decimals: 2 },
  JPY: { symbol: '¥', decimals: 0 },
  KRW: { symbol: '₩', decimals: 0 },
  HKD: { symbol: 'HK$', decimals: 2 },
  EUR: { symbol: '€', decimals: 2 },
};

const LANG_LABELS = {
  'zh-TW': '繁體中文',
  'zh-CN': '简体中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  vi: 'Tiếng Việt',
  th: 'ไทย',
  'pt-BR': 'Português (BR)',
};

const state = {
  tab: 'thinking',
  shotMode: false,
  settings: {
    theme: 'dark',
    uiLang: 'zh-TW',
    currency: 'TWD',
    fxRate: 32.5,
    fxAutoUpdate: true,
    tokenUnit: 'compact',
    range: '7d',
    autoFollow: true,
    translateEngine: 'off',
    translateTargetLang: 'zh-TW',
    translateConsentGiven: false,
    ollamaUrl: 'http://127.0.0.1:11434',
    ollamaModel: '',
    bilingualMode: true,
    autoTranslate: false,
    showToolCalls: true,
    showReplyPreview: false,
  },
  fx: {
    rates: { TWD: 32.5, USD: 1, CNY: 7.25, JPY: 154, KRW: 1420, HKD: 7.78, EUR: 0.94 },
    updatedAt: 0,
    source: 'offline-default',
    lastError: null,
  },
  overview: null,
  activeConvId: null,
  activeDetail: null,
  chartMetric: 'cost',
  allCollapsed: false,
  reqConvFilter: '',
  ollama: { available: false, models: [], error: '' },
  translations: new Map(), // key: `${convId}:${stepIndex}` -> string
  translating: new Set(),
  failedCooldown: new Map(), // key -> retryAfterMs
  autoTranslateRunning: false,
  translateAllRunning: false,
};

const $ = (id) => document.getElementById(id);

function dict() {
  const all = window.AGY_I18N || {};
  return all[state.settings.uiLang] || all['zh-TW'] || {};
}

function t(key, ...args) {
  const d = dict();
  const val = d[key] ?? (window.AGY_I18N?.['zh-TW']?.[key]);
  if (typeof val === 'function') return val(...args);
  return val ?? key;
}

function applyUiLanguage() {
  document.documentElement.lang = state.settings.uiLang || 'zh-TW';
  document.title = t('brandTitle');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  if ($('sidebarSearch')) $('sidebarSearch').placeholder = t('searchConvs');
  if ($('reqSearch')) $('reqSearch').placeholder = t('reqFilterPlaceholder');
  if ($('toggleExpandAllBtn')) {
    $('toggleExpandAllBtn').textContent = state.allCollapsed ? t('expandAll') : t('collapseAll');
  }
  if ($('sseStatus')) {
    $('sseStatus').innerHTML = `<span class="live-dot"></span>${escapeHtml(t('sseLive'))}`;
  }
  const unitToggle = $('unitToggle');
  if (unitToggle) {
    const showZhUnit = state.settings.uiLang === 'zh-TW' || state.settings.uiLang === 'zh-CN' || state.settings.uiLang === 'ja';
    unitToggle.style.display = showZhUnit ? 'inline-flex' : 'none';
    const zhBtn = unitToggle.querySelector('button[data-unit="zh"]');
    if (zhBtn) {
      zhBtn.textContent = state.settings.uiLang === 'zh-CN' ? '万/亿' : state.settings.uiLang === 'ja' ? '万/億' : '萬/億';
    }
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderMarkdownLite(text) {
  const escaped = escapeHtml(text || '');
  const paragraphs = escaped.split(/\n{2,}/);
  return paragraphs
    .map((p) => {
      let html = p
        .replace(/`([^`\n]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
      return `<p>${html}</p>`;
    })
    .join('');
}

function formatTokens(n) {
  const v = Number(n) || 0;
  if (state.settings.tokenUnit === 'zh') {
    const isCn = state.settings.uiLang === 'zh-CN';
    if (v >= 1e8) return `${(v / 1e8).toFixed(2)} ${isCn ? '亿' : '億'}`;
    if (v >= 1e4) return `${(v / 1e4).toFixed(v >= 1e6 ? 1 : 2)} ${isCn ? '万' : '萬'}`;
    return v.toLocaleString('en-US');
  }
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return String(Math.round(v));
}

function getEffectiveRate(code) {
  if (code === 'USD') return 1;
  if ((state.shotMode || state.settings.fxAutoUpdate) && state.fx?.rates?.[code]) {
    return Number(state.fx.rates[code]);
  }
  if (code === state.settings.currency && Number(state.settings.fxRate) > 0) {
    return Number(state.settings.fxRate);
  }
  return Number(state.fx?.rates?.[code]) || 1;
}

function formatCost(usd) {
  if (usd == null || !Number.isFinite(usd)) return '—';
  const code = state.settings.currency || 'TWD';
  const meta = CURRENCY_META[code] || { symbol: `${code} `, decimals: 2 };
  if (code === 'USD') {
    if (usd >= 100) return `$${usd.toFixed(1)}`;
    if (usd >= 1) return `$${usd.toFixed(2)}`;
    return `$${usd.toFixed(4)}`;
  }
  const val = usd * getEffectiveRate(code);
  if (meta.decimals === 0 || val >= 1000) {
    return `${meta.symbol}${Math.round(val).toLocaleString('en-US')}`;
  }
  if (val >= 10) return `${meta.symbol}${val.toFixed(1)}`;
  return `${meta.symbol}${val.toFixed(2)}`;
}

function formatPercent(ratio) {
  const v = Number(ratio) || 0;
  return `${(v * 100).toFixed(1)}%`;
}

function formatTimeShort(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (sameDay) return `${hh}:${mm}`;
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${hh}:${mm}`;
}

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

async function apiGet(url) {
  const res = await fetch(url, { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}

async function apiPost(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}

async function updateSettings(patch, silent = false) {
  state.settings = await apiPost('/api/settings', patch);
  applySettingsToUi();
  if (!silent) showToast('設定已儲存');
}

function applySettingsToUi() {
  const s = state.settings;
  document.documentElement.setAttribute('data-theme', s.theme);
  $('themeIconSun').style.display = s.theme === 'dark' ? 'block' : 'none';
  $('themeIconMoon').style.display = s.theme === 'light' ? 'block' : 'none';

  $('currencySelect').value = s.currency || 'TWD';
  if ($('uiLangSelect')) $('uiLangSelect').value = s.uiLang || 'zh-TW';
  document.querySelectorAll('#unitToggle button').forEach((b) => {
    b.classList.toggle('active', b.dataset.unit === s.tokenUnit);
  });
  document.querySelectorAll('#rangeToggle button').forEach((b) => {
    b.classList.toggle('active', b.dataset.range === s.range);
  });

  $('autoFollowToggle').checked = Boolean(s.autoFollow);
  $('showRepliesToggle').checked = Boolean(s.showReplyPreview);
  $('quickAutoTranslateToggle').checked = Boolean(s.autoTranslate);
  $('quickBilingualToggle').checked = Boolean(s.bilingualMode);
  $('quickTargetLangSelect').value = s.translateTargetLang || 'zh-TW';
  $('translateEngineSelect').value = s.translateEngine || 'off';
  $('translateTargetLangSelect').value = s.translateTargetLang || 'zh-TW';
  $('ollamaConfigGroup').style.display = s.translateEngine === 'ollama' ? 'block' : 'none';
  $('ollamaUrlInput').value = s.ollamaUrl || 'http://127.0.0.1:11434';
  $('bilingualModeToggle').checked = Boolean(s.bilingualMode);
  $('autoTranslateToggle').checked = Boolean(s.autoTranslate);
  $('showToolsToggle').checked = Boolean(s.showToolCalls);
  $('fxAutoUpdateToggle').checked = Boolean(s.fxAutoUpdate);
  $('fxRateInput').value = Number(getEffectiveRate(s.currency || 'TWD')).toFixed(s.currency === 'USD' ? 2 : 2);
  renderFxStatusNote();
  updateTranslateBadge();
  applyUiLanguage();
}

function switchTab(tab) {
  state.tab = tab;
  document.querySelectorAll('.nav-item').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  document.querySelectorAll('.tab-view').forEach((v) => {
    v.classList.toggle('active', v.id === `tab-${tab}`);
  });
  updateTopbarTitle();
  if (tab === 'requests') loadRequests();
  if (tab === 'settings') {
    loadPricingTable();
    refreshOllamaStatus();
  }
}

function updateTopbarTitle() {
  const titles = {
    thinking: state.activeDetail ? state.activeDetail.title : t('navThinking'),
    usage: t('titleUsage'),
    requests: t('titleRequests'),
    settings: t('titleSettings'),
  };
  $('topbarTitle').textContent = titles[state.tab] || t('brandTitle');
  if (state.tab === 'thinking' && state.activeDetail) {
    $('topbarMeta').textContent = t('convMeta', state.activeDetail.lastModelDisplay, state.activeDetail.requestCount);
  } else if (state.tab === 'usage' && state.overview) {
    $('topbarMeta').textContent = t('scannedConvs', state.overview.totalConversationsFound);
  } else {
    $('topbarMeta').textContent = '';
  }
}

function renderSidebar() {
  const container = $('sidebarConvList');
  if (!state.overview) return;
  const q = $('sidebarSearch').value.trim().toLowerCase();
  const list = state.overview.sidebar.filter((c) => {
    if (!q) return true;
    return c.title.toLowerCase().includes(q) || c.lastModelDisplay.toLowerCase().includes(q);
  });
  $('convCountBadge').textContent = `(${state.overview.totalConversationsFound})`;

  if (!list.length) {
    container.innerHTML = '<div class="empty-hint">沒有符合條件的對話</div>';
    return;
  }

  container.innerHTML = list
    .map((c) => {
      const activeClass = c.id === state.activeConvId ? 'active' : '';
      const dotClass = c.isLive ? 'live-dot' : 'live-dot idle';
      const compactHtml = c.compactionCount > 0 ? `<span class="compact-tag">${escapeHtml(t('compactBadge', c.compactionCount))}</span>` : '';
      return `
        <button class="conv-item ${activeClass}" data-conv-id="${escapeHtml(c.id)}">
          <div class="conv-item-top">
            <span class="${dotClass}" title="${c.isLive ? '剛有活動' : '閒置'}"></span>
            <span class="conv-item-title">${escapeHtml(c.title)}</span>
          </div>
          <div class="conv-item-meta mono">
            <span>${formatTokens(c.totalTokens)} · ${formatCost(c.totalCostUsd)}${compactHtml}</span>
            <span>${formatTimeShort(c.lastTimestampMs)}</span>
          </div>
        </button>
      `;
    })
    .join('');

  container.querySelectorAll('.conv-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.convId;
      selectConversation(id);
      if (state.tab !== 'thinking') switchTab('thinking');
    });
  });
}

async function selectConversation(convId, { scrollToBottom = false } = {}) {
  if (!convId) return;
  state.activeConvId = convId;
  renderSidebar();
  try {
    const detail = await apiGet(`/api/conversation/${encodeURIComponent(convId)}`);
    state.activeDetail = detail;
    renderThinkingView(scrollToBottom);
    updateTopbarTitle();
    if (state.settings.autoTranslate && isTranslationReady()) {
      autoTranslateRecentSteps(detail);
    }
  } catch (err) {
    $('thinkingStream').innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

function renderThinkingView(scrollToBottom = false) {
  const detail = state.activeDetail;
  if (!detail) return;

  const pct = detail.contextMaxTokens > 0
    ? Math.min(100, (detail.latestContextTokens / detail.contextMaxTokens) * 100)
    : 0;
  $('convContextVal').textContent = `${formatTokens(detail.latestContextTokens)} / ${formatTokens(detail.contextMaxTokens)} (${pct.toFixed(1)}%)`;
  $('convContextFill').style.width = `${pct.toFixed(1)}%`;
  $('convTotalTokens').textContent = formatTokens(detail.totalTokens);
  $('convCacheHit').textContent = formatPercent(detail.cacheHitRate);
  const cpEl = $('convCompactions');
  const cpCount = Number(detail.compactionCount) || 0;
  cpEl.textContent = t('timesUnit', cpCount);
  cpEl.className = cpCount > 0 ? 'mono text-warn' : 'mono';
  $('convCostVal').textContent = formatCost(detail.totalCostUsd);

  const stream = $('thinkingStream');
  const prevScrollTop = stream.scrollTop;
  const nearBottom = stream.scrollHeight - stream.scrollTop - stream.clientHeight < 90;

  if (!detail.events.length) {
    stream.innerHTML = '<div class="empty-state">No thinking steps yet.</div>';
    return;
  }

  const canTranslate = isTranslationReady();
  const engineLabel = state.settings.translateEngine === 'ollama' ? t('engineOllama') : t('engineGoogle');
  const targetLangCode = state.settings.translateTargetLang || 'zh-TW';
  const targetLangLabel = LANG_LABELS[targetLangCode] || targetLangCode;

  stream.innerHTML = detail.events
    .map((ev) => {
      if (ev.kind === 'compaction') {
        return `
          <div class="compaction-divider mono">
            <span>${escapeHtml(t('compactDivider', ev.compactionIndex, ev.stepIndex, formatTimeShort(ev.timestampMs)))}</span>
          </div>
        `;
      }
      if (ev.kind === 'user') {
        return `<div class="turn-user">${escapeHtml(ev.text)}<span class="turn-user-time mono">${formatTimeShort(ev.timestampMs)}</span></div>`;
      }

      const key = `${detail.id}:${ev.stepIndex}`;
      const translated = state.translations.get(key);
      const isTranslating = state.translating.has(key);
      const collapsedClass = state.allCollapsed ? 'collapsed' : '';
      const hasThinking = Boolean(ev.thinking);

      const tokenText =
        ev.inputTokens || ev.cacheReadTokens || ev.outputTokens
          ? t('stepTokens', formatTokens(ev.inputTokens), formatTokens(ev.cacheReadTokens), formatTokens(ev.outputTokens), formatCost(ev.costUsd))
          : '';

      const toolsHtml =
        state.settings.showToolCalls && ev.tools.length
          ? `<div class="thought-tools-row">${ev.tools
              .map((tName) => `<span class="tool-pill mono">${escapeHtml(tName)}</span>`)
              .join('')}</div>`
          : '';

      const replyHtml =
        state.settings.showReplyPreview && ev.reply
          ? `<div class="reply-preview">${escapeHtml(ev.reply)}</div>`
          : '';

      let bodyInner = '';
      if (hasThinking) {
        if (translated && state.settings.bilingualMode) {
          bodyInner = `
            <div class="thought-content-grid bilingual">
              <div class="thought-pane translated">
                <div class="thought-pane-title">${escapeHtml(targetLangLabel)} (${escapeHtml(engineLabel)})</div>
                ${renderMarkdownLite(translated)}
              </div>
              <div class="thought-pane">
                <div class="thought-pane-title">${escapeHtml(t('originalThought'))}</div>
                ${renderMarkdownLite(ev.thinking)}
              </div>
            </div>
          `;
        } else if (translated) {
          bodyInner = `
            <div class="thought-content-grid">
              <div class="thought-pane translated">
                <div class="thought-pane-title">${escapeHtml(targetLangLabel)} (${escapeHtml(engineLabel)})</div>
                ${renderMarkdownLite(translated)}
              </div>
            </div>
          `;
        } else {
          bodyInner = `
            <div class="thought-content-grid">
              <div class="thought-pane">
                ${renderMarkdownLite(ev.thinking)}
              </div>
            </div>
          `;
        }
      } else if (!replyHtml && !toolsHtml) {
        bodyInner = '<div class="empty-hint">—</div>';
      }

      const translateBtn = hasThinking
        ? `<button class="mini-action-btn" data-action="translate" data-step="${ev.stepIndex}" ${isTranslating ? 'disabled' : ''}>${isTranslating ? escapeHtml(t('translatingBtn')) : translated ? escapeHtml(t('retranslateBtn')) : escapeHtml(t('translateBtn'))}</button>`
        : '';

      const copyBtn = hasThinking
        ? `<button class="mini-action-btn" data-action="copy" data-step="${ev.stepIndex}">${escapeHtml(t('copyBtn'))}</button>`
        : '';

      return `
        <article class="thought-card ${collapsedClass}" data-step="${ev.stepIndex}">
          <div class="thought-header">
            <div class="thought-header-left">
              <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>
              <span class="thought-label">${escapeHtml(hasThinking ? t('thinkingLabel') : t('execStepLabel'))}</span>
              <span class="step-badge mono">#${ev.stepIndex}</span>
              <span class="model-pill">${escapeHtml(ev.modelDisplay)}</span>
            </div>
            <div class="thought-header-right">
              <span class="step-tokens mono">${tokenText}</span>
              ${translateBtn}
              ${copyBtn}
            </div>
          </div>
          <div class="thought-body">
            ${bodyInner}
            ${toolsHtml}
            ${replyHtml}
          </div>
        </article>
      `;
    })
    .join('');

  // Bind collapse, copy, translate
  stream.querySelectorAll('.thought-header').forEach((hdr) => {
    hdr.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      hdr.closest('.thought-card').classList.toggle('collapsed');
    });
  });

  stream.querySelectorAll('button[data-action="copy"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const step = Number(btn.dataset.step);
      const ev = detail.events.find((x) => x.kind === 'assistant' && x.stepIndex === step);
      if (!ev?.thinking) return;
      try {
        await navigator.clipboard.writeText(ev.thinking);
        showToast('已複製思考內容');
      } catch {
        showToast('無法寫入剪貼簿');
      }
    });
  });

  stream.querySelectorAll('button[data-action="translate"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = Number(btn.dataset.step);
      const ev = detail.events.find((x) => x.kind === 'assistant' && x.stepIndex === step);
      if (ev?.thinking) translateStep(detail.id, step, ev.thinking, { manual: true });
    });
  });

  if (state.shotMode) {
    stream.scrollTop = 0;
  } else if (scrollToBottom || nearBottom) {
    stream.scrollTop = stream.scrollHeight;
  } else {
    stream.scrollTop = prevScrollTop;
  }
}

function isTranslationReady() {
  if (!state.settings.translateConsentGiven) return false;
  if (state.settings.translateEngine === 'off') return false;
  if (state.settings.translateEngine === 'google') return true;
  return state.ollama.available && Boolean(state.settings.ollamaModel);
}

function updateTranslateBadge() {
  const badge = $('ollamaBadge');
  const secLine = $('securityTranslateLine');
  const hint = $('ollamaHintBox');
  const engine = state.settings.translateEngine || 'off';
  if (badge) badge.title = t('setupBadgeTip');

  if (engine === 'off') {
    badge.textContent = t('badgeOff');
    badge.classList.add('ready');
    if (secLine) {
      secLine.innerHTML = '<span class="check-ok">✓</span> 翻譯引擎：<strong>不啟用（純離線原文模式）</strong>，100% 不傳送任何思考內容';
    }
    if (hint) {
      hint.innerHTML = '目前為 <strong>純離線不翻譯模式</strong>，不會送出任何思考鏈文字至 Google 或本機 Ollama。如需翻譯，隨時可在此或頂部狀態標籤切換。';
    }
    return;
  }

  if (engine === 'google') {
    badge.textContent = t('badgeGoogleReady');
    badge.classList.add('ready');
    if (secLine) {
      secLine.innerHTML = '<span class="check-ok">✓</span> 翻譯引擎：<strong>Google 翻譯</strong>（已由使用者手動啟用；程式碼與路徑會先遮罩保護，可隨時切回不翻譯或本機 Ollama）';
    }
    if (hint) {
      hint.innerHTML = '目前使用 <strong>Google 翻譯</strong>，免登入即可即時翻譯思考鏈，並有本機快取不重複請求。若需處理客戶機密或交易策略，隨時可在頂部切換為「不翻譯」或「本機 Ollama」。';
    }
    return;
  }

  if (secLine) {
    secLine.innerHTML = '<span class="check-ok">✓</span> 翻譯引擎：<strong>本機 Ollama（127.0.0.1）</strong>，100% 離線不連外網';
  }
  if (state.ollama.available && state.ollama.models.length > 0) {
    badge.textContent = `本機翻譯就緒 · ${state.settings.ollamaModel}`;
    badge.classList.add('ready');
  } else if (state.ollama.available) {
    badge.textContent = 'Ollama 已啟動（尚無模型）';
    badge.classList.remove('ready');
  } else {
    badge.textContent = '本機 Ollama 未啟動';
    badge.classList.remove('ready');
  }
}

function detectBrowserUiLang() {
  const nav = (navigator.language || '').toLowerCase();
  if (nav.startsWith('zh-tw') || nav.startsWith('zh-hk') || nav.startsWith('zh-hant')) return 'zh-TW';
  if (nav.startsWith('zh')) return 'zh-CN';
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('ko')) return 'ko';
  if (nav.startsWith('es')) return 'es';
  if (nav.startsWith('fr')) return 'fr';
  if (nav.startsWith('de')) return 'de';
  if (nav.startsWith('vi')) return 'vi';
  if (nav.startsWith('th')) return 'th';
  if (nav.startsWith('pt')) return 'pt-BR';
  if (nav.startsWith('en')) return 'en';
  return 'zh-TW';
}

function syncSetupModalControls() {
  const checked = document.querySelector('input[name="setupEngine"]:checked');
  const choice = checked ? checked.value : 'off';
  document.querySelectorAll('#setupOptionsGroup .setup-option-card').forEach((card) => {
    card.classList.toggle('selected', card.dataset.choice === choice);
  });
  const extra = $('setupExtraOptions');
  const ollamaRow = $('setupOllamaModelRow');
  if (extra) extra.hidden = choice === 'off';
  if (ollamaRow) ollamaRow.hidden = !(choice === 'ollama' && state.ollama.available && state.ollama.models.length > 0);
}

function populateSetupOllamaUi() {
  const statusEl = $('setupOllamaStatus');
  const sel = $('setupOllamaModelSelect');
  if (!statusEl || !sel) return;
  if (state.ollama.available && state.ollama.models.length > 0) {
    statusEl.textContent = t('setupOllamaDetected', state.ollama.models.length);
    statusEl.className = 'setup-inline-status mono ok';
    sel.innerHTML = state.ollama.models
      .map((m) => `<option value="${escapeHtml(m.name)}" ${m.name === state.settings.ollamaModel ? 'selected' : ''}>${escapeHtml(m.name)}</option>`)
      .join('');
  } else {
    statusEl.textContent = t('setupOllamaNotRunning');
    statusEl.className = 'setup-inline-status';
    sel.innerHTML = '';
  }
  syncSetupModalControls();
}

function openTranslateSetupModal() {
  const modal = $('translateSetupModal');
  if (!modal) return;
  const uiSel = $('setupUiLangSelect');
  if (uiSel) uiSel.value = state.settings.uiLang || 'zh-TW';
  const targetSel = $('setupTargetLangSelect');
  if (targetSel) targetSel.value = state.settings.translateTargetLang || state.settings.uiLang || 'zh-TW';

  // Never pre-select Google automatically before consent; default safely to local Ollama (if ready) or Off
  let initialChoice = state.settings.translateConsentGiven
    ? (state.settings.translateEngine || 'off')
    : (state.ollama.available && state.ollama.models.length > 0 ? 'ollama' : 'off');
  const radio = document.querySelector(`input[name="setupEngine"][value="${initialChoice}"]`);
  if (radio) radio.checked = true;

  const autoChk = $('setupAutoTranslateCheck');
  if (autoChk) {
    autoChk.checked = state.settings.translateConsentGiven ? Boolean(state.settings.autoTranslate) : true;
  }

  populateSetupOllamaUi();
  modal.hidden = false;
}

async function translateStep(convId, stepIndex, text, { manual = false } = {}) {
  const engine = state.settings.translateEngine || 'off';
  if (!state.settings.translateConsentGiven || engine === 'off') {
    if (manual) openTranslateSetupModal();
    return false;
  }
  if (engine === 'ollama' && (!state.ollama.available || !state.settings.ollamaModel)) {
    if (manual) {
      showToast('請先到「單價與設定」啟動並選擇本機 Ollama 模型');
      switchTab('settings');
    }
    return false;
  }
  const key = `${convId}:${stepIndex}`;
  if (state.translating.has(key)) return false;
  if (!manual) {
    const until = state.failedCooldown.get(key) || 0;
    if (Date.now() < until) return false;
  }
  state.translating.add(key);
  renderThinkingView(false);
  try {
    const res = await apiPost('/api/translate', {
      text,
      engine,
      targetLang: state.settings.translateTargetLang || 'zh-TW',
      model: state.settings.ollamaModel,
    });
    state.translations.set(key, res.translated);
    state.failedCooldown.delete(key);
    return true;
  } catch (err) {
    state.failedCooldown.set(key, Date.now() + 60000);
    showToast(err.message);
    return false;
  } finally {
    state.translating.delete(key);
    if (state.activeConvId === convId) renderThinkingView(false);
  }
}

async function autoTranslateRecentSteps(detail) {
  if (state.autoTranslateRunning || state.translateAllRunning) return;
  state.autoTranslateRunning = true;
  try {
    const recent = detail.events
      .filter((e) => e.kind === 'assistant' && e.thinking)
      .slice(-4);
    for (const ev of recent) {
      if (state.activeConvId !== detail.id || !state.settings.autoTranslate) break;
      const key = `${detail.id}:${ev.stepIndex}`;
      const until = state.failedCooldown.get(key) || 0;
      if (!state.translations.has(key) && !state.translating.has(key) && Date.now() >= until) {
        const ok = await translateStep(detail.id, ev.stepIndex, ev.thinking, { manual: false });
        if (!ok) break; // Stop batch immediately if rate-limited
      }
    }
  } finally {
    state.autoTranslateRunning = false;
  }
}

async function translateAllCurrentSteps() {
  const detail = state.activeDetail;
  if (!detail || state.translateAllRunning) return;
  const targets = detail.events.filter((e) => {
    if (e.kind !== 'assistant' || !e.thinking) return false;
    const key = `${detail.id}:${e.stepIndex}`;
    return !state.translations.has(key) && !state.translating.has(key);
  });
  if (!targets.length) {
    showToast('這串對話的思考步驟都已翻譯完成');
    return;
  }
  state.translateAllRunning = true;
  showToast(`開始依序翻譯 ${targets.length} 個思考步驟…`);
  let done = 0;
  try {
    for (const ev of targets) {
      if (state.activeConvId !== detail.id) return;
      const ok = await translateStep(detail.id, ev.stepIndex, ev.thinking, { manual: true });
      if (!ok) return;
      done++;
    }
    showToast(`已完成 ${done} 個思考步驟翻譯`);
  } finally {
    state.translateAllRunning = false;
  }
}

function renderUsageDashboard() {
  const ov = state.overview;
  if (!ov) return;
  const s = ov.summary;

  $('kpiTotalTokens').textContent = formatTokens(s.totalTokens);
  $('kpiTokenBreakdown').textContent = t('kpiTokenSplit', formatTokens(s.inputTokens), formatTokens(s.cacheReadTokens), formatTokens(s.outputTokens));
  const totalT = Math.max(1, s.totalTokens);
  const splitBar = $('kpiTokenSplitBar');
  splitBar.children[0].style.width = `${(s.inputTokens / totalT) * 100}%`;
  splitBar.children[1].style.width = `${(s.cacheReadTokens / totalT) * 100}%`;
  splitBar.children[2].style.width = `${(s.outputTokens / totalT) * 100}%`;

  $('kpiCost').textContent = formatCost(s.costUsd);
  $('kpiSavings').textContent =
    s.unpricedRequests > 0
      ? t('kpiSavingsUnpriced', formatCost(s.cacheSavingsUsd), formatTokens(s.unpricedTokens))
      : t('kpiSavings', formatCost(s.cacheSavingsUsd));
  $('kpiCacheHit').textContent = formatPercent(s.cacheHitRate);
  $('kpiCacheTokens').textContent = t('kpiCacheTokens', formatTokens(s.cacheReadTokens));
  $('kpiRequests').textContent = s.requests.toLocaleString('en-US');
  $('kpiConvsAvg').textContent = t('kpiConvsAvg', s.activeConversations, s.compactions || 0, formatTokens(s.avgTokensPerRequest));

  renderDailyChart(ov.days);
  renderModelBreakdown(ov.models, s.costUsd, s.totalTokens);
  renderRankingTable(ov.ranking);
}

function renderDailyChart(days) {
  const wrap = $('dailyChartWrap');
  if (!days || !days.length) {
    wrap.innerHTML = '<div class="empty-hint">這段期間尚無用量紀錄</div>';
    return;
  }
  const metric = state.chartMetric;
  const values = days.map((d) => (metric === 'cost' ? d.costUsd : d.totalTokens));
  const maxVal = Math.max(...values, 1e-6);

  const W = 540;
  const H = 205;
  const padL = 10;
  const padR = 10;
  const padT = 18;
  const padB = 26;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const slotW = chartW / days.length;
  const barW = Math.max(6, Math.min(34, slotW * 0.62));

  const bars = days
    .map((d, idx) => {
      const val = values[idx];
      const barH = Math.max(val > 0 ? 3 : 0, (val / maxVal) * chartH);
      const x = padL + idx * slotW + (slotW - barW) / 2;
      const y = padT + chartH - barH;
      const showLabel = days.length <= 10 || idx % Math.ceil(days.length / 7) === 0 || idx === days.length - 1;
      const labelTxt = d.date.slice(5);
      return `
        <g class="chart-bar-group" data-idx="${idx}">
          <rect x="${padL + idx * slotW}" y="${padT}" width="${slotW}" height="${chartH}" fill="transparent"></rect>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="var(--accent)" opacity="${val > 0 ? '0.88' : '0.15'}"></rect>
          ${showLabel ? `<text x="${(x + barW / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="var(--text-muted)" font-size="10.5">${labelTxt}</text>` : ''}
        </g>
      `;
    })
    .join('');

  wrap.innerHTML = `
    <svg class="bar-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <line x1="${padL}" y1="${padT + chartH}" x2="${W - padR}" y2="${padT + chartH}" stroke="var(--border)" stroke-width="1"/>
      ${bars}
    </svg>
    <div id="chartTooltip" class="chart-tooltip mono"></div>
  `;

  const tip = $('chartTooltip');
  wrap.querySelectorAll('.chart-bar-group').forEach((g) => {
    g.addEventListener('mouseenter', (e) => {
      const d = days[Number(g.dataset.idx)];
      tip.innerHTML = `<strong>${d.date}</strong><br>參考費用：${formatCost(d.costUsd)}<br>總 Token：${formatTokens(d.totalTokens)}<br>請求次數：${d.requests}`;
      tip.style.display = 'block';
      const rect = wrap.getBoundingClientRect();
      tip.style.left = `${Math.min(rect.width - 175, Math.max(8, e.clientX - rect.left + 12))}px`;
      tip.style.top = '10px';
    });
    g.addEventListener('mouseleave', () => {
      tip.style.display = 'none';
    });
  });
}

function renderModelBreakdown(models, totalCostUsd, totalTokens) {
  const el = $('modelBreakdownList');
  if (!models || !models.length) {
    el.innerHTML = '<div class="empty-hint">尚無模型統計</div>';
    return;
  }
  el.innerHTML = models
    .map((m) => {
      const share = totalCostUsd > 0 ? (m.costUsd / totalCostUsd) * 100 : (m.totalTokens / Math.max(1, totalTokens)) * 100;
      return `
        <div class="model-row">
          <div class="model-row-top">
            <span>${escapeHtml(m.modelDisplay)}</span>
            <strong class="mono">${formatCost(m.costUsd)} <span style="color:var(--text-muted);font-weight:400">(${share.toFixed(1)}%)</span></strong>
          </div>
          <div class="model-bar-track">
            <div class="model-bar-fill" style="width:${Math.min(100, share).toFixed(1)}%"></div>
          </div>
          <div class="model-row-sub mono">
            <span>${escapeHtml(t('modelRowSub', m.requests, formatTokens(m.totalTokens)))}</span>
            <span>${escapeHtml(t('modelCacheRate', formatPercent(m.cacheHitRate)))}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderRankingTable(ranking) {
  const tbody = $('rankingTableBody');
  if (!ranking || !ranking.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-hint">這段期間尚無對話消耗紀錄</td></tr>';
    return;
  }
  tbody.innerHTML = ranking
    .map(
      (c) => `
      <tr class="clickable" data-conv-id="${escapeHtml(c.id)}">
        <td class="title-cell" title="${escapeHtml(c.title)}">${escapeHtml(c.title)}</td>
        <td><span class="model-pill">${escapeHtml(c.lastModelDisplay)}</span></td>
        <td class="num">${c.requests}</td>
        <td class="num ${c.compactions > 0 ? 'text-warn' : ''}">${c.compactions || 0}</td>
        <td class="num">${formatTokens(c.inputTokens)}</td>
        <td class="num text-cache">${formatTokens(c.cacheReadTokens)}</td>
        <td class="num text-output">${formatTokens(c.outputTokens)}</td>
        <td class="num">${formatPercent(c.cacheHitRate)}</td>
        <td class="num"><strong>${formatCost(c.costUsd)}</strong></td>
      </tr>
    `
    )
    .join('');

  tbody.querySelectorAll('tr.clickable').forEach((tr) => {
    tr.addEventListener('click', () => {
      selectConversation(tr.dataset.convId);
      switchTab('thinking');
    });
  });
}

async function loadRequests() {
  const params = new URLSearchParams({
    range: state.settings.range,
    model: $('reqModelFilter').value,
    conv: state.reqConvFilter,
    q: $('reqSearch').value.trim(),
    limit: '250',
  });
  try {
    const data = await apiGet(`/api/requests?${params.toString()}`);
    $('reqCountNote').textContent = `顯示 ${data.items.length} / 共 ${data.total} 筆請求`;
    const tbody = $('requestsTableBody');
    if (!data.items.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="empty-hint">沒有符合條件的請求紀錄</td></tr>';
      return;
    }
    tbody.innerHTML = data.items
      .map(
        (r) => `
        <tr class="clickable" data-conv-id="${escapeHtml(r.convId)}">
          <td class="mono" style="white-space:nowrap;color:var(--text-secondary)">${formatTimeShort(r.timestampMs)}</td>
          <td class="title-cell" title="${escapeHtml(r.convTitle)}">${escapeHtml(r.convTitle)}</td>
          <td><span class="model-pill">${escapeHtml(r.modelDisplay)}</span></td>
          <td class="num">${formatTokens(r.inputTokens)}</td>
          <td class="num text-cache">${formatTokens(r.cacheReadTokens)}</td>
          <td class="num text-output">${formatTokens(r.outputTokens)}</td>
          <td class="num">${formatPercent(r.cacheHitRate)}</td>
          <td class="num"><strong>${formatCost(r.costUsd)}</strong></td>
          <td>${r.tools.slice(0, 2).map((t) => `<span class="tool-pill mono">${escapeHtml(t)}</span>`).join(' ')}</td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('tr.clickable').forEach((tr) => {
      tr.addEventListener('click', () => {
        selectConversation(tr.dataset.convId);
        switchTab('thinking');
      });
    });
  } catch (err) {
    showToast(err.message);
  }
}

async function loadPricingTable() {
  try {
    const { models } = await apiGet('/api/pricing');
    $('pricingTableBody').innerHTML = models
      .map(
        (m) => `
        <tr>
          <td>${escapeHtml(m.label)} <span class="mono" style="color:var(--text-muted);font-size:11px">(${escapeHtml(m.id)})</span></td>
          <td class="num">$${m.input.toFixed(2)}</td>
          <td class="num text-cache">$${m.cache.toFixed(3)}</td>
          <td class="num text-output">$${m.output.toFixed(2)}</td>
          <td class="num">${formatTokens(m.contextWindow)}</td>
        </tr>
      `
      )
      .join('');
  } catch {
    // ignore
  }
}

async function refreshOllamaStatus() {
  try {
    const status = await apiGet('/api/ollama/status');
    state.ollama = status;
    const sel = $('ollamaModelSelect');
    const hint = $('ollamaHintBox');

    if (status.available && status.models.length > 0) {
      if (!state.settings.ollamaModel || !status.models.some((m) => m.name === state.settings.ollamaModel)) {
        state.settings.ollamaModel = status.models[0].name;
        await updateSettings({ ollamaModel: state.settings.ollamaModel }, true);
      }
      sel.innerHTML = status.models
        .map(
          (m) => `<option value="${escapeHtml(m.name)}" ${m.name === state.settings.ollamaModel ? 'selected' : ''}>${escapeHtml(m.name)} ${m.parameterSize ? `(${escapeHtml(m.parameterSize)})` : ''}</option>`
        )
        .join('');
      if (state.settings.translateEngine === 'ollama') {
        hint.innerHTML = `已連線至本機 Ollama（<code>${escapeHtml(status.origin)}</code>），偵測到 ${status.models.length} 個離線模型。所有翻譯皆於本機完成。`;
      }
    } else if (status.available) {
      sel.innerHTML = '<option value="">（尚無已下載模型）</option>';
      if (state.settings.translateEngine === 'ollama') {
        hint.innerHTML = '本機 Ollama 已啟動，但尚未下載任何模型。可在 PowerShell 執行 <code>ollama pull qwen2.5:3b</code>，完成後按「重新偵測」。';
      }
    } else {
      sel.innerHTML = '<option value="">（Ollama 未啟動）</option>';
      if (state.settings.translateEngine === 'ollama') {
        hint.innerHTML = `${escapeHtml(status.error || '本機 Ollama 尚未啟動')}。若要使用離線翻譯，請先啟動本機 Ollama 並執行 <code>ollama pull qwen2.5:3b</code>。`;
      }
    }
    updateTranslateBadge();
  } catch {
    // ignore
  }
}

async function refreshOverview({ followLatest = false } = {}) {
  try {
    const ov = await apiGet(`/api/overview?range=${encodeURIComponent(state.settings.range)}`);
    state.overview = ov;

    // Populate request model filter options
    const modelSel = $('reqModelFilter');
    const prevModel = modelSel.value;
    modelSel.innerHTML =
      '<option value="">全部模型</option>' +
      ov.models.map((m) => `<option value="${escapeHtml(m.modelDisplay)}">${escapeHtml(m.modelDisplay)}</option>`).join('');
    if (ov.models.some((m) => m.modelDisplay === prevModel)) modelSel.value = prevModel;

    renderSidebar();
    renderUsageDashboard();
    updateTopbarTitle();

    const newestId = ov.sidebar[0]?.id;
    if (!state.activeConvId && newestId) {
      await selectConversation(newestId, { scrollToBottom: true });
    } else if (followLatest && state.settings.autoFollow && newestId && newestId !== state.activeConvId) {
      await selectConversation(newestId, { scrollToBottom: true });
    } else if (state.activeConvId) {
      await selectConversation(state.activeConvId, { scrollToBottom: false });
    }
  } catch (err) {
    showToast(`讀取本機紀錄失敗：${err.message}`);
  }
}

function connectStream() {
  const es = new EventSource('/api/stream');
  es.onopen = () => {
    $('sseStatus').innerHTML = `<span class="live-dot"></span>${escapeHtml(t('sseLive'))}`;
  };
  es.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'update') {
        refreshOverview({ followLatest: true });
        if (state.tab === 'requests') loadRequests();
      }
    } catch {
      // ignore
    }
  };
  es.onerror = () => {
    $('sseStatus').innerHTML = `<span class="live-dot idle"></span>${escapeHtml(t('sseReconnecting'))}`;
  };
}

function renderFxStatusNote() {
  const el = $('fxStatusNote');
  if (!el) return;
  const code = state.settings.currency || 'TWD';
  const rate = getEffectiveRate(code);
  const when = state.fx?.updatedAt ? formatTimeShort(state.fx.updatedAt) : '尚未線上更新';
  if (state.settings.fxAutoUpdate) {
    el.innerHTML = `目前換算：<code>1 USD = ${rate} ${escapeHtml(code)}</code> · 來源：<code>${escapeHtml(state.fx?.source || 'offline-default')}</code>（更新時間：${escapeHtml(when)}）${state.fx?.lastError ? ` · 上次錯誤：${escapeHtml(state.fx.lastError)}` : ''}`;
  } else {
    el.innerHTML = `已關閉自動更新（純離線模式），目前使用手動匯率：<code>1 USD = ${rate} ${escapeHtml(code)}</code>`;
  }
}

async function loadFxRates(force = false) {
  try {
    state.fx = force ? await apiPost('/api/fx/refresh', {}) : await apiGet('/api/fx');
    applySettingsToUi();
    renderSidebar();
    renderUsageDashboard();
    if (state.activeDetail) renderThinkingView(false);
    if (state.tab === 'requests') loadRequests();
    if (force) showToast(state.fx.lastError ? `更新失敗：${state.fx.lastError}` : '已更新最新匯率');
  } catch (err) {
    if (force) showToast(`匯率更新失敗：${err.message}`);
  }
}

async function handleTargetLangChange(langCode) {
  state.translations.clear();
  state.failedCooldown.clear();
  await updateSettings({ translateTargetLang: langCode }, true);
  showToast(`已切換翻譯語言為 ${LANG_LABELS[langCode] || langCode}`);
  if (state.activeDetail) {
    renderThinkingView(false);
    if (state.settings.autoTranslate && isTranslationReady()) {
      autoTranslateRecentSteps(state.activeDetail);
    }
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  $('themeToggleBtn').addEventListener('click', () => {
    updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' }, true);
  });

  $('currencySelect').addEventListener('change', async (e) => {
    const code = e.target.value;
    const rate = state.fx?.rates?.[code] || 1;
    await updateSettings({ currency: code, fxRate: rate }, true);
    renderSidebar();
    renderUsageDashboard();
    if (state.activeDetail) renderThinkingView(false);
    if (state.tab === 'requests') loadRequests();
  });

  document.querySelectorAll('#unitToggle button').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await updateSettings({ tokenUnit: btn.dataset.unit }, true);
      renderSidebar();
      renderUsageDashboard();
      if (state.activeDetail) renderThinkingView(false);
      if (state.tab === 'requests') loadRequests();
    });
  });

  document.querySelectorAll('#rangeToggle button').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await updateSettings({ range: btn.dataset.range }, true);
      await refreshOverview();
      if (state.tab === 'requests') loadRequests();
    });
  });

  document.querySelectorAll('#chartMetricToggle button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.chartMetric = btn.dataset.metric;
      document.querySelectorAll('#chartMetricToggle button').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      if (state.overview) renderDailyChart(state.overview.days);
    });
  });

  $('refreshBtn').addEventListener('click', async () => {
    await refreshOverview();
    if (state.tab === 'requests') await loadRequests();
    showToast('已更新本機紀錄');
  });

  $('sidebarSearch').addEventListener('input', () => renderSidebar());

  $('autoFollowToggle').addEventListener('change', (e) => {
    updateSettings({ autoFollow: e.target.checked }, true);
  });

  $('showRepliesToggle').addEventListener('change', async (e) => {
    await updateSettings({ showReplyPreview: e.target.checked }, true);
    renderThinkingView(false);
  });

  $('quickAutoTranslateToggle').addEventListener('change', async (e) => {
    if (e.target.checked && (!state.settings.translateConsentGiven || state.settings.translateEngine === 'off')) {
      e.target.checked = false;
      openTranslateSetupModal();
      return;
    }
    await updateSettings({ autoTranslate: e.target.checked }, true);
    if (e.target.checked && state.activeDetail && isTranslationReady()) {
      autoTranslateRecentSteps(state.activeDetail);
    }
  });

  $('quickBilingualToggle').addEventListener('change', async (e) => {
    await updateSettings({ bilingualMode: e.target.checked }, true);
    renderThinkingView(false);
  });

  $('translateAllBtn').addEventListener('click', () => {
    if (!state.settings.translateConsentGiven || state.settings.translateEngine === 'off') {
      openTranslateSetupModal();
      return;
    }
    translateAllCurrentSteps();
  });

  $('ollamaBadge')?.addEventListener('click', () => {
    openTranslateSetupModal();
  });

  document.querySelectorAll('input[name="setupEngine"]').forEach((r) => {
    r.addEventListener('change', syncSetupModalControls);
  });

  $('setupUiLangSelect')?.addEventListener('change', (e) => {
    const lang = e.target.value;
    state.settings.uiLang = lang;
    applyUiLanguage();
    populateSetupOllamaUi();
    const targetSel = $('setupTargetLangSelect');
    if (targetSel) targetSel.value = lang === 'en' ? 'zh-TW' : lang;
  });

  $('setupConfirmBtn')?.addEventListener('click', async () => {
    const checked = document.querySelector('input[name="setupEngine"]:checked');
    const engine = checked ? checked.value : 'off';
    const uiLang = $('setupUiLangSelect')?.value || state.settings.uiLang || 'zh-TW';
    const targetLang = $('setupTargetLangSelect')?.value || state.settings.translateTargetLang || 'zh-TW';
    const autoTranslate = engine === 'off' ? false : Boolean($('setupAutoTranslateCheck')?.checked);
    const ollamaModel = engine === 'ollama' && $('setupOllamaModelSelect')?.value
      ? $('setupOllamaModelSelect').value
      : state.settings.ollamaModel;

    state.translations.clear();
    state.failedCooldown.clear();
    await updateSettings({
      uiLang,
      translateEngine: engine,
      translateTargetLang: targetLang,
      autoTranslate,
      ollamaModel,
      translateConsentGiven: true,
    }, true);
    const modal = $('translateSetupModal');
    if (modal) modal.hidden = true;
    renderSidebar();
    renderUsageDashboard();
    updateTopbarTitle();
    if (state.activeDetail) {
      renderThinkingView(false);
      if (state.settings.autoTranslate && isTranslationReady()) {
        autoTranslateRecentSteps(state.activeDetail);
      }
    }
  });

  $('translateEngineSelect').addEventListener('change', async (e) => {
    state.translations.clear();
    const engine = e.target.value;
    await updateSettings({
      translateEngine: engine,
      translateConsentGiven: true,
      autoTranslate: engine === 'off' ? false : state.settings.autoTranslate,
    });
    await refreshOllamaStatus();
    if (state.activeDetail) {
      renderThinkingView(false);
      if (state.settings.autoTranslate && isTranslationReady()) {
        autoTranslateRecentSteps(state.activeDetail);
      }
    }
  });

  $('uiLangSelect')?.addEventListener('change', async (e) => {
    await updateSettings({ uiLang: e.target.value }, true);
    renderSidebar();
    renderUsageDashboard();
    if (state.activeDetail) renderThinkingView(false);
    updateTopbarTitle();
  });

  $('toggleExpandAllBtn').addEventListener('click', () => {
    state.allCollapsed = !state.allCollapsed;
    $('toggleExpandAllBtn').textContent = state.allCollapsed ? t('expandAll') : t('collapseAll');
    renderThinkingView(false);
  });

  $('reqSearch').addEventListener('input', () => {
    clearTimeout(bindEvents._reqT);
    bindEvents._reqT = setTimeout(loadRequests, 180);
  });
  $('reqModelFilter').addEventListener('change', loadRequests);

  $('checkOllamaBtn').addEventListener('click', async () => {
    await updateSettings({ ollamaUrl: $('ollamaUrlInput').value.trim() }, true);
    await refreshOllamaStatus();
    showToast('已完成本機 Ollama 偵測');
  });

  $('ollamaModelSelect').addEventListener('change', async (e) => {
    await updateSettings({ ollamaModel: e.target.value }, true);
    refreshOllamaStatus();
  });

  $('bilingualModeToggle').addEventListener('change', async (e) => {
    await updateSettings({ bilingualMode: e.target.checked }, true);
    renderThinkingView(false);
  });

  $('autoTranslateToggle').addEventListener('change', (e) => {
    updateSettings({ autoTranslate: e.target.checked }, true);
  });

  $('showToolsToggle').addEventListener('change', async (e) => {
    await updateSettings({ showToolCalls: e.target.checked }, true);
    renderThinkingView(false);
  });

  $('quickTargetLangSelect').addEventListener('change', (e) => {
    handleTargetLangChange(e.target.value);
  });

  $('translateTargetLangSelect').addEventListener('change', (e) => {
    handleTargetLangChange(e.target.value);
  });

  $('fxAutoUpdateToggle').addEventListener('change', async (e) => {
    await updateSettings({ fxAutoUpdate: e.target.checked }, true);
    if (e.target.checked) await loadFxRates(false);
    else {
      renderSidebar();
      renderUsageDashboard();
      if (state.activeDetail) renderThinkingView(false);
    }
  });

  $('refreshFxBtn').addEventListener('click', () => {
    loadFxRates(true);
  });

  $('saveSettingsBtn').addEventListener('click', async () => {
    await updateSettings({
      fxRate: Number($('fxRateInput').value) || 32.5,
      ollamaUrl: $('ollamaUrlInput').value.trim(),
      ollamaModel: $('ollamaModelSelect').value,
    });
    renderSidebar();
    renderUsageDashboard();
    if (state.activeDetail) renderThinkingView(false);
  });
}

async function init() {
  bindEvents();
  try {
    state.settings = await apiGet('/api/settings');
  } catch {
    // use defaults
  }

  // Optional read-only URL query overrides (?lang=ja&tab=usage&currency=JPY&target=ja&shot=1)
  const params = new URLSearchParams(window.location.search);
  const qLang = params.get('lang');
  const qTarget = params.get('target');
  const qCurrency = params.get('currency');
  const qTab = params.get('tab');
  if (params.get('shot') === '1') state.shotMode = true;
  if (qLang && window.AGY_I18N?.[qLang]) {
    state.settings.uiLang = qLang;
    if (!qTarget) state.settings.translateTargetLang = qLang === 'en' ? 'zh-TW' : qLang;
  }
  if (qTarget && LANG_LABELS[qTarget]) state.settings.translateTargetLang = qTarget;
  if (qCurrency && CURRENCY_META[qCurrency]) {
    state.settings.currency = qCurrency;
    state.settings.fxRate = state.fx.rates[qCurrency] || 1;
  }
  if (qTab && ['thinking', 'usage', 'requests', 'settings'].includes(qTab)) {
    state.tab = qTab;
  }
  const forceSetup = params.get('setup') === '1';
  if (!state.settings.translateConsentGiven && !qLang && !state.shotMode) {
    state.settings.uiLang = detectBrowserUiLang();
    state.settings.translateTargetLang = state.settings.uiLang === 'en' ? 'zh-TW' : state.settings.uiLang;
  }

  applySettingsToUi();
  if (state.tab !== 'thinking') switchTab(state.tab);
  await refreshOllamaStatus();
  if ((!state.shotMode && !state.settings.translateConsentGiven) || forceSetup) {
    openTranslateSetupModal();
  }
  await Promise.all([
    loadFxRates(false),
    refreshOverview({ followLatest: !state.shotMode }),
    loadPricingTable(),
  ]);
  if (!state.shotMode) connectStream();
}

init();
