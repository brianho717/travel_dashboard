import { ArrowUpDown, Coins, Percent, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { CURRENCY_META } from '../data/tripData';
import type { CityConfig, FxRatesData, LocalCurrency } from '../types';

interface FxTabProps {
  city: CityConfig;
  fxRates: FxRatesData;
  fxLoading: boolean;
  onRefreshFx: () => void;
}

const CURRENCIES: { code: LocalCurrency; cities: string }[] = [
  { code: 'HUF', cities: '布達佩斯' },
  { code: 'EUR', cities: '維・哈・紐・慕' },
  { code: 'CZK', cities: '布拉格' },
  { code: 'AED', cities: '杜拜' },
];

const DEFAULT_CHIPS: Record<LocalCurrency, { amount: number; label: string }[]> = {
  HUF: [
    { amount: 1500, label: '熱紅酒 / 咖啡' },
    { amount: 3500, label: '市集小食' },
    { amount: 8500, label: '餐廳正餐' },
    { amount: 15000, label: '溫泉 / 門票' },
  ],
  EUR: [
    { amount: 5, label: '熱紅酒 / 小食' },
    { amount: 15, label: '咖啡館 / 輕食' },
    { amount: 28, label: '餐廳正餐' },
    { amount: 60, label: '門票 / 購物' },
  ],
  CZK: [
    { amount: 90, label: '熱紅酒 / 煙囪捲' },
    { amount: 220, label: '小食 / 湯品' },
    { amount: 450, label: '餐廳正餐' },
    { amount: 1000, label: '景點 / 手信' },
  ],
  AED: [
    { amount: 25, label: '咖啡 / 輕食' },
    { amount: 60, label: '的士 / Uber' },
    { amount: 140, label: '餐廳正餐' },
    { amount: 300, label: '觀景台 / 購物' },
  ],
};

const FEE_PRESETS = [
  { label: '0% 實時中間價', value: 0 },
  { label: '+1.95% 信用卡外幣費', value: 1.95 },
  { label: '+3.5% 找換現金', value: 3.5 },
];

export function FxTab({ city, fxRates, fxLoading, onRefreshFx }: FxTabProps) {
  const [selectedCurrency, setSelectedCurrency] = useState<LocalCurrency>(city.currency);
  const [direction, setDirection] = useState<'local-to-hkd' | 'hkd-to-local'>('local-to-hkd');
  const [rawAmount, setRawAmount] = useState<string>(() => String(city.quickAmounts[0]?.amount ?? 10));
  const [feePct, setFeePct] = useState<number>(0);
  const [customFeeInput, setCustomFeeInput] = useState<string>('');

  const meta = CURRENCY_META[selectedCurrency];
  const baseRate = fxRates.rates[selectedCurrency] || 1; // 1 HKD = baseRate Local
  const feeMultiplier = 1 + feePct / 100;

  const parsedInput = Number.parseFloat(rawAmount);
  const safeInput = Number.isFinite(parsedInput) && parsedInput >= 0 ? parsedInput : 0;

  // When spending in local currency, an FX fee increases the HKD cost you actually pay.
  const computedHkd =
    direction === 'local-to-hkd' ? (safeInput / baseRate) * feeMultiplier : safeInput;
  const computedLocal =
    direction === 'local-to-hkd' ? safeInput : (safeInput * baseRate) / feeMultiplier;

  const chips =
    selectedCurrency === city.currency ? city.quickAmounts : DEFAULT_CHIPS[selectedCurrency];

  const handleSwap = () => {
    if (direction === 'local-to-hkd') {
      setDirection('hkd-to-local');
      setRawAmount(computedHkd > 0 ? computedHkd.toFixed(0) : '100');
    } else {
      setDirection('local-to-hkd');
      setRawAmount(
        computedLocal > 0 ? computedLocal.toFixed(meta.decimals) : String(chips[0].amount),
      );
    }
  };

  const handleChipClick = (amount: number) => {
    setDirection('local-to-hkd');
    setRawAmount(String(amount));
  };

  const updatedLabel = new Date(fxRates.fetchedAt).toLocaleTimeString('zh-HK', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <>
      <section className="card" aria-label="港幣即時匯率換算器">
        <div className="card-header">
          <div>
            <h1 className="card-title" style={{ fontSize: 17 }}>
              <Coins size={17} />
              <span>港幣實時匯率換算</span>
            </h1>
            <div className="card-subtitle">
              {fxRates.source} · 更新 {updatedLabel}
            </div>
          </div>
          <button
            id="btn-refresh-fx"
            type="button"
            className={`icon-btn${fxLoading ? ' spinning' : ''}`}
            onClick={onRefreshFx}
            aria-label="更新即時匯率"
          >
            <RefreshCw size={15} />
          </button>
        </div>

        {/* 4 Trip Currency Selector */}
        <div className="currency-selector-row" role="group" aria-label="選擇當地貨幣">
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              id={`fx-currency-${c.code}`}
              type="button"
              className={`currency-btn${selectedCurrency === c.code ? ' active' : ''}`}
              onClick={() => {
                setSelectedCurrency(c.code);
                if (direction === 'local-to-hkd') {
                  const first = (c.code === city.currency ? city.quickAmounts : DEFAULT_CHIPS[c.code])[0];
                  setRawAmount(String(first.amount));
                }
              }}
            >
              <span className="currency-btn-code mono">{c.code}</span>
              <span className="currency-btn-sub">{c.cities}</span>
            </button>
          ))}
        </div>

        {/* Two-Way Input Stack */}
        <div className="fx-io-stack">
          <label className="fx-box" htmlFor="fx-primary-input">
            <div className="fx-label-col">
              <span className="fx-code mono">
                {direction === 'local-to-hkd' ? selectedCurrency : 'HKD'}
              </span>
              <span className="fx-name">
                {direction === 'local-to-hkd' ? meta.nameZh : '港元 (出發地)'}
              </span>
            </div>
            <input
              id="fx-primary-input"
              className="fx-input mono"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={rawAmount}
              onChange={(e) => setRawAmount(e.target.value)}
              placeholder="0"
            />
          </label>

          <div className="swap-btn-wrap">
            <button
              id="btn-fx-swap"
              type="button"
              className="swap-btn"
              onClick={handleSwap}
              aria-label="對調換算方向"
              title="對調當地貨幣與港幣"
            >
              <ArrowUpDown size={16} />
            </button>
          </div>

          <div className="fx-box" aria-live="polite">
            <div className="fx-label-col">
              <span className="fx-code mono">
                {direction === 'local-to-hkd' ? 'HKD' : selectedCurrency}
              </span>
              <span className="fx-name">
                {direction === 'local-to-hkd'
                  ? feePct > 0
                    ? `實付港元 (含 +${feePct}%)`
                    : '折合港元'
                  : meta.nameZh}
              </span>
            </div>
            <div
              className="fx-input mono"
              style={{ color: 'var(--accent-primary)', userSelect: 'all' }}
            >
              {direction === 'local-to-hkd'
                ? `HK$${computedHkd.toLocaleString('zh-HK', {
                    minimumFractionDigits: computedHkd < 10 ? 2 : 1,
                    maximumFractionDigits: computedHkd < 10 ? 2 : 1,
                  })}`
                : `${meta.symbol} ${computedLocal.toLocaleString('zh-HK', {
                    maximumFractionDigits: meta.decimals,
                  })}`}
            </div>
          </div>
        </div>

        {/* Unit Rate Reference */}
        <div
          className="card-subtitle mono"
          style={{
            marginTop: 10,
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 6,
          }}
        >
          <span>
            1 {selectedCurrency} ≈ HK${((1 / baseRate) * feeMultiplier).toFixed(selectedCurrency === 'HUF' ? 4 : 3)}
          </span>
          <span>
            1 HKD ≈ {baseRate.toFixed(selectedCurrency === 'HUF' ? 2 : 4)} {selectedCurrency}
          </span>
        </div>

        {/* FX Markup / Card Fee Toggle */}
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
          <div className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Percent size={13} /> 模擬信用卡外幣手續費 / 找換匯差
          </div>
          <div className="fee-row">
            {FEE_PRESETS.map((preset) => (
              <button
                key={preset.value}
                id={`fx-fee-${preset.value}`}
                type="button"
                className={`pill-toggle${feePct === preset.value && customFeeInput === '' ? ' active' : ''}`}
                onClick={() => {
                  setFeePct(preset.value);
                  setCustomFeeInput('');
                }}
              >
                {preset.label}
              </button>
            ))}
            <input
              id="fx-fee-custom"
              type="number"
              inputMode="decimal"
              min="0"
              max="20"
              step="0.1"
              placeholder="自訂 %"
              value={customFeeInput}
              onChange={(e) => {
                const v = e.target.value;
                setCustomFeeInput(v);
                const parsed = Number.parseFloat(v);
                setFeePct(Number.isFinite(parsed) && parsed >= 0 ? parsed : 0);
              }}
              style={{
                width: 78,
                padding: '5px 9px',
                borderRadius: 999,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-surface-subtle)',
                fontSize: 12,
              }}
              aria-label="自訂手續費百分比"
            />
          </div>
        </div>
      </section>

      {/* Quick Price Chips */}
      <section className="card" aria-label="常見消費快速對照">
        <div className="card-header" style={{ marginBottom: 4 }}>
          <h2 className="card-title">{meta.nameZh} 常用金額速算</h2>
          <span className="card-subtitle">點按即帶入換算</span>
        </div>

        <div className="chip-grid">
          {chips.map((chip) => {
            const hkdCost = (chip.amount / baseRate) * feeMultiplier;
            return (
              <button
                key={chip.amount}
                type="button"
                className="price-chip"
                onClick={() => handleChipClick(chip.amount)}
              >
                <div className="price-chip-top">
                  <span className="mono">
                    {meta.symbol} {chip.amount.toLocaleString()}
                  </span>
                  <span className="price-chip-hkd mono">≈ HK${hkdCost.toFixed(0)}</span>
                </div>
                <span className="price-chip-label">{chip.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* All 4 Trip Currencies Overview */}
      <section className="card" aria-label="四種行程貨幣速查表">
        <div className="card-header">
          <h2 className="card-title">行程 4 幣種對港幣總覽</h2>
          <span className="card-subtitle">{feePct > 0 ? `已含 +${feePct}%` : '實時中間價'}</span>
        </div>
        <div className="rate-table">
          {CURRENCIES.map((c) => {
            const cMeta = CURRENCY_META[c.code];
            const r = fxRates.rates[c.code] || 1;
            const sample = c.code === 'HUF' ? 1000 : c.code === 'CZK' ? 100 : 10;
            const sampleHkd = (sample / r) * feeMultiplier;
            return (
              <div key={c.code} className="rate-row">
                <div>
                  <strong className="mono">{c.code}</strong>{' '}
                  <span className="card-subtitle">
                    {cMeta.nameZh} ({c.cities})
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong className="mono">
                    {cMeta.symbol} {sample.toLocaleString()} = HK${sampleHkd.toFixed(1)}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
