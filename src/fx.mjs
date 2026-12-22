import fs from 'node:fs';
import path from 'node:path';

// Optional exchange-rate fetcher (USD base -> multi-currency).
// Falls back cleanly to built-in offline rates if disabled or offline.
// Sends ZERO local user data — plain GET to public open.er-api.com rate table.

const FX_API_URL = 'https://open.er-api.com/v6/latest/USD';
const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

export const SUPPORTED_CURRENCIES = Object.freeze([
  { code: 'TWD', symbol: 'NT$', label: '新台幣 (TWD)', defaultRate: 32.5 },
  { code: 'USD', symbol: '$', label: '美元 (USD)', defaultRate: 1.0 },
  { code: 'CNY', symbol: '¥', label: '人民幣 (CNY)', defaultRate: 7.25 },
  { code: 'JPY', symbol: '¥', label: '日圓 (JPY)', defaultRate: 154.0 },
  { code: 'KRW', symbol: '₩', label: '韓元 (KRW)', defaultRate: 1420.0 },
  { code: 'HKD', symbol: 'HK$', label: '港幣 (HKD)', defaultRate: 7.78 },
  { code: 'EUR', symbol: '€', label: '歐元 (EUR)', defaultRate: 0.94 },
]);

export const DEFAULT_RATES = Object.freeze(
  Object.fromEntries(SUPPORTED_CURRENCIES.map((c) => [c.code, c.defaultRate]))
);

export function createFxStore(cachePath) {
  let state = {
    rates: { ...DEFAULT_RATES },
    updatedAt: 0,
    source: 'offline-default',
    lastError: null,
  };

  try {
    if (fs.existsSync(cachePath)) {
      const parsed = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      if (parsed?.rates && typeof parsed.rates === 'object') {
        state = {
          rates: { ...DEFAULT_RATES, ...parsed.rates },
          updatedAt: Number(parsed.updatedAt) || 0,
          source: parsed.source || 'cache',
          lastError: null,
        };
      }
    }
  } catch {
    // Use offline defaults
  }

  let inFlight = null;

  function persist() {
    try {
      fs.mkdirSync(path.dirname(cachePath), { recursive: true });
      fs.writeFileSync(
        cachePath,
        JSON.stringify({ rates: state.rates, updatedAt: state.updatedAt, source: state.source }, null, 2),
        'utf8'
      );
    } catch {
      // Non-fatal
    }
  }

  async function refresh({ force = false } = {}) {
    if (!force && state.updatedAt > 0 && Date.now() - state.updatedAt < REFRESH_INTERVAL_MS) {
      return get();
    }
    if (inFlight) return inFlight;

    inFlight = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(FX_API_URL, {
          method: 'GET',
          signal: controller.signal,
          headers: { 'User-Agent': 'AntigravityLocalMonitor/1.2' },
        });
        if (!res.ok) throw new Error(`匯率伺服器回應 HTTP ${res.status}`);
        const data = await res.json();
        const rawRates = data?.rates;
        if (!rawRates || typeof rawRates !== 'object') {
          throw new Error('匯率資料格式無效');
        }
        const nextRates = { ...DEFAULT_RATES };
        for (const c of SUPPORTED_CURRENCIES) {
          const val = Number(rawRates[c.code]);
          if (Number.isFinite(val) && val > 0) {
            nextRates[c.code] = Number(val.toFixed(4));
          }
        }
        state = {
          rates: nextRates,
          updatedAt: Date.now(),
          source: 'open.er-api.com',
          lastError: null,
        };
        persist();
      } catch (err) {
        state = { ...state, lastError: err?.message || '更新失敗' };
      } finally {
        clearTimeout(timer);
        inFlight = null;
      }
      return get();
    })();

    return inFlight;
  }

  function get() {
    return {
      currencies: SUPPORTED_CURRENCIES,
      rates: { ...state.rates },
      updatedAt: state.updatedAt,
      source: state.source,
      lastError: state.lastError,
    };
  }

  return { get, refresh };
}
