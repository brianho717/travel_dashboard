import type { FxRatesData, LocalCurrency } from '../types';

const FX_CACHE_KEY = 'td_fx_rates_v1';
const FX_TTL_MS = 30 * 60 * 1000; // 30 minutes

// Reasonable offline fallback reference rates (1 HKD = X LocalCurrency)
export const FALLBACK_FX_RATES: FxRatesData = {
  base: 'HKD',
  fetchedAt: new Date().toISOString(),
  source: '離線參考匯率',
  rates: {
    HUF: 49.2,
    EUR: 0.121,
    CZK: 3.05,
    AED: 0.471,
  },
};

export function readCachedFxRates(): FxRatesData | null {
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as FxRatesData;
  } catch {
    return null;
  }
}

export async function fetchFxRates(
  forceRefresh = false,
): Promise<{ data: FxRatesData; fromCache: boolean }> {
  const cached = readCachedFxRates();
  if (!forceRefresh && cached) {
    const age = Date.now() - new Date(cached.fetchedAt).getTime();
    if (age < FX_TTL_MS) {
      return { data: cached, fromCache: true };
    }
  }

  // Primary: open.er-api.com (free, CORS-enabled, covers HKD, HUF, EUR, CZK, AED)
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/HKD');
    if (res.ok) {
      const json = await res.json();
      if (json?.result === 'success' && json?.rates) {
        const rates: Record<LocalCurrency, number> = {
          HUF: Number(json.rates.HUF),
          EUR: Number(json.rates.EUR),
          CZK: Number(json.rates.CZK),
          AED: Number(json.rates.AED),
        };
        if (Object.values(rates).every((v) => Number.isFinite(v) && v > 0)) {
          const data: FxRatesData = {
            base: 'HKD',
            fetchedAt: new Date().toISOString(),
            source: 'ExchangeRate-API 實時牌價',
            rates,
          };
          saveCache(data);
          return { data, fromCache: false };
        }
      }
    }
  } catch {
    // Fall through to CDN mirror
  }

  // Secondary: fawazahmed0/currency-api on jsDelivr CDN
  try {
    const res = await fetch(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/hkd.json',
    );
    if (res.ok) {
      const json = await res.json();
      const map = json?.hkd;
      if (map) {
        const rates: Record<LocalCurrency, number> = {
          HUF: Number(map.huf),
          EUR: Number(map.eur),
          CZK: Number(map.czk),
          AED: Number(map.aed),
        };
        if (Object.values(rates).every((v) => Number.isFinite(v) && v > 0)) {
          const data: FxRatesData = {
            base: 'HKD',
            fetchedAt: new Date().toISOString(),
            source: 'Currency-API CDN 匯率',
            rates,
          };
          saveCache(data);
          return { data, fromCache: false };
        }
      }
    }
  } catch {
    // Fall through to cache/fallback
  }

  if (cached) {
    return { data: cached, fromCache: true };
  }
  return { data: FALLBACK_FX_RATES, fromCache: true };
}

function saveCache(data: FxRatesData) {
  try {
    localStorage.setItem(FX_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}
