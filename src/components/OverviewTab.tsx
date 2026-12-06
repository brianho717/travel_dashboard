import {
  ArrowRight,
  Bus,
  ChevronRight,
  Coins,
  ExternalLink,
  MapPin,
  Newspaper,
  Plane,
  Sparkles,
  Sunrise,
  Sunset,
  TrainFront,
} from 'lucide-react';
import { CURRENCY_META } from '../data/tripData';
import { describeWeatherCode, getOutfitAdvice } from '../services/weatherService';
import type {
  CityConfig,
  CityWeather,
  FxRatesData,
  NewsItem,
  TabId,
  TransportLeg,
} from '../types';
import { WeatherIcon } from './WeatherIcon';

interface OverviewTabProps {
  city: CityConfig;
  weather: CityWeather | null;
  weatherLoading: boolean;
  fxRates: FxRatesData;
  cityNews: NewsItem[];
  legs: TransportLeg[];
  todayDateStr: string;
  onNavigateTab: (tab: TabId) => void;
}

function formatHm(iso: string): string {
  return iso.slice(11, 16);
}

function computeDaylightProgress(sunriseIso: string, sunsetIso: string, timezone: string): number {
  try {
    const nowLocal = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
    const toMin = (hm: string) => {
      const [h, m] = hm.split(':').map(Number);
      return h * 60 + m;
    };
    const rise = toMin(formatHm(sunriseIso));
    const set = toMin(formatHm(sunsetIso));
    const cur = toMin(nowLocal);
    if (cur <= rise) return 0;
    if (cur >= set) return 100;
    return Math.round(((cur - rise) / (set - rise)) * 100);
  } catch {
    return 50;
  }
}

function LegModeIcon({ mode }: { mode: TransportLeg['mode'] }) {
  if (mode === 'flight') return <Plane size={16} />;
  if (mode === 'train') return <TrainFront size={16} />;
  if (mode === 'bus') return <Bus size={16} />;
  return <MapPin size={16} />;
}

export function OverviewTab({
  city,
  weather,
  weatherLoading,
  fxRates,
  cityNews,
  legs,
  todayDateStr,
  onNavigateTab,
}: OverviewTabProps) {
  const todayDaily = weather?.daily?.[0];
  const current = weather?.current;
  const condition = current ? describeWeatherCode(current.weatherCode) : null;
  const outfit =
    current && todayDaily
      ? getOutfitAdvice(
          current.apparentTemp,
          todayDaily.precipProbMax,
          todayDaily.snowfallSum,
          current.windSpeed,
        )
      : null;

  const daylightHours = todayDaily ? (todayDaily.daylightSeconds / 3600).toFixed(1) : '--';
  const daylightPct = todayDaily
    ? computeDaylightProgress(todayDaily.sunrise, todayDaily.sunset, city.timezone)
    : 0;

  // Pick the most relevant upcoming leg for this city (or overall next upcoming leg)
  const cityLegs = legs.filter((l) => l.cityId === city.id);
  const nextLeg =
    cityLegs.find((l) => l.date >= todayDateStr) ??
    cityLegs[0] ??
    legs.find((l) => l.date >= todayDateStr) ??
    legs[0];

  const rate = fxRates.rates[city.currency];
  const currencyMeta = CURRENCY_META[city.currency];
  const oneLocalInHkd = rate > 0 ? 1 / rate : 0;

  const staySummary = city.defaultStays.map((s) => s.label).join('・');

  return (
    <>
      {/* Hero Weather Card */}
      <section
        className={`hero-card${city.id === 'dubai' ? ' warm-city' : ''}`}
        aria-label={`${city.nameZh} 即時天氣總覽`}
      >
        <div className="hero-top">
          <div>
            <div className="hero-city-label">
              <span>
                {city.countryZh} · {city.nameEn}
              </span>
              <span>·</span>
              <span className="mono">{staySummary}</span>
            </div>
            <h1 className="hero-city-name">{city.nameZh}</h1>
          </div>

          <div className="hero-temp-wrap">
            {weatherLoading && !current ? (
              <div className="hero-temp mono">--°</div>
            ) : current ? (
              <>
                <div className="hero-temp mono">{Math.round(current.temp)}°</div>
                <div className="hero-condition">
                  <WeatherIcon code={current.weatherCode} isDay={current.isDay} size={15} />
                  <span>{condition?.labelZh}</span>
                </div>
              </>
            ) : (
              <div className="hero-temp mono">--°</div>
            )}
          </div>
        </div>

        <div className="hero-metrics">
          <div className="hero-metric">
            <span className="hero-metric-label">體感溫度</span>
            <span className="hero-metric-val mono">
              {current ? `${Math.round(current.apparentTemp)}°C` : '--'}
            </span>
          </div>
          <div className="hero-metric">
            <span className="hero-metric-label">今日高 / 低</span>
            <span className="hero-metric-val mono">
              {todayDaily
                ? `${Math.round(todayDaily.tempMax)}° / ${Math.round(todayDaily.tempMin)}°`
                : '--'}
            </span>
          </div>
          <div className="hero-metric">
            <span className="hero-metric-label">降雨雪機率</span>
            <span className="hero-metric-val mono">
              {todayDaily ? `${todayDaily.precipProbMax}%` : '--'}
            </span>
          </div>
        </div>

        {todayDaily && (
          <div className="daylight-box">
            <div className="daylight-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sunrise size={13} /> 日出 <strong className="mono">{formatHm(todayDaily.sunrise)}</strong>
              </span>
              <span>日照 {daylightHours} 小時</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sunset size={13} /> 日落 <strong className="mono">{formatHm(todayDaily.sunset)}</strong>
              </span>
            </div>
            <div className="daylight-track">
              <div className="daylight-fill" style={{ width: `${daylightPct}%` }} />
            </div>
          </div>
        )}

        {outfit && (
          <div className="outfit-strip">
            <span className="outfit-badge">{outfit.badge}</span>
            <span>{outfit.summary}</span>
          </div>
        )}
      </section>

      {/* Next Transport Leg for this City */}
      {nextLeg && (
        <section className="card" aria-label="交通班次追蹤">
          <div className="card-header">
            <h2 className="card-title">
              <LegModeIcon mode={nextLeg.mode} />
              <span>{city.nameZh} 交通班次</span>
            </h2>
            <button
              type="button"
              className="link-action"
              onClick={() => onNavigateTab('trip')}
            >
              全部行程 <ChevronRight size={14} />
            </button>
          </div>

          <div className="leg-card highlight">
            <div className="leg-header">
              <div className="leg-code-wrap">
                <span className="leg-icon-box">
                  <LegModeIcon mode={nextLeg.mode} />
                </span>
                <div>
                  <div className="leg-code mono">{nextLeg.code}</div>
                  <div className="card-subtitle">{nextLeg.titleZh}</div>
                </div>
              </div>
              <div className="leg-date mono">
                {nextLeg.date.slice(5).replace('-', '/')}
                {nextLeg.time ? ` ${nextLeg.time}` : ''}
              </div>
            </div>

            <div className="leg-route">
              <span>{nextLeg.from}</span>
              <ArrowRight size={14} />
              <span>{nextLeg.to}</span>
            </div>

            {nextLeg.notes && <p className="leg-notes">{nextLeg.notes}</p>}

            <div className="leg-actions">
              <a
                href={nextLeg.statusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-chip"
              >
                {nextLeg.statusLabel} <ExternalLink size={12} />
              </a>
              {nextLeg.secondaryUrl && nextLeg.secondaryLabel && (
                <a
                  href={nextLeg.secondaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-chip secondary"
                >
                  {nextLeg.secondaryLabel} <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Quick Currency Snapshot */}
      <section className="card" aria-label="當地即時港幣匯率">
        <div className="card-header">
          <h2 className="card-title">
            <Coins size={16} />
            <span>
              {city.currencyNameZh} ({city.currency}) 即時匯率
            </span>
          </h2>
          <button
            type="button"
            className="link-action"
            onClick={() => onNavigateTab('fx')}
          >
            換算器 <ChevronRight size={14} />
          </button>
        </div>

        <div className="rate-row" style={{ marginBottom: 10 }}>
          <span>
            <strong className="mono">100 HKD</strong> 可兌換
          </span>
          <strong className="mono" style={{ fontSize: 16 }}>
            {currencyMeta.symbol}{' '}
            {(100 * rate).toLocaleString('zh-HK', {
              maximumFractionDigits: currencyMeta.decimals,
            })}{' '}
            {city.currency}
          </strong>
        </div>

        <div className="chip-grid" style={{ marginTop: 0 }}>
          {city.quickAmounts.slice(0, 2).map((chip) => {
            const hkdVal = chip.amount * oneLocalInHkd;
            return (
              <button
                key={chip.amount}
                type="button"
                className="price-chip"
                onClick={() => onNavigateTab('fx')}
              >
                <div className="price-chip-top">
                  <span className="mono">
                    {currencyMeta.symbol} {chip.amount.toLocaleString()}
                  </span>
                  <span className="price-chip-hkd mono">≈ HK${hkdVal.toFixed(0)}</span>
                </div>
                <span className="price-chip-label">{chip.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top Local News Headlines */}
      <section className="card" aria-label="當地即時新聞">
        <div className="card-header">
          <h2 className="card-title">
            <Newspaper size={16} />
            <span>{city.nameZh} 焦點新聞</span>
          </h2>
          <button
            type="button"
            className="link-action"
            onClick={() => onNavigateTab('news')}
          >
            更多新聞 <ChevronRight size={14} />
          </button>
        </div>

        {cityNews.length > 0 ? (
          <div className="news-list">
            {cityNews.slice(0, 3).map((item) => (
              <a
                key={item.id}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="news-item"
              >
                <div className="news-meta-top">
                  <div className="news-badges">
                    <span className={`badge ${item.lang === 'zh' ? 'badge-zh' : 'badge-en'}`}>
                      {item.lang === 'zh' ? '繁中' : 'EN'}
                    </span>
                    {item.category === 'transit' && <span className="badge badge-transit">交通・天氣</span>}
                    <span>{item.source}</span>
                  </div>
                  <ExternalLink size={12} />
                </div>
                <h3 className="news-title">{item.title}</h3>
              </a>
            ))}
          </div>
        ) : (
          <div className="empty-state">暫無預載新聞，請切換至「新聞」分頁即時更新。</div>
        )}
      </section>

      {/* Christmas Market Quick Highlight */}
      <section className="card" aria-label="冬日聖誕市集與貼士">
        <div className="card-header">
          <h2 className="card-title">
            <Sparkles size={16} />
            <span>{city.nameZh} 聖誕市集與速查</span>
          </h2>
          <button
            type="button"
            className="link-action"
            onClick={() => onNavigateTab('trip')}
          >
            完整攻略 <ChevronRight size={14} />
          </button>
        </div>
        <div className="cheat-list">
          <div className="cheat-row">
            <div className="cheat-label">{city.cheatSheet.christmasMarket.name}</div>
            <p className="cheat-body">
              {city.cheatSheet.christmasMarket.hours} — {city.cheatSheet.christmasMarket.highlight}
            </p>
          </div>
          <div className="cheat-row">
            <div className="cheat-label">付款及交通提醒</div>
            <p className="cheat-body">{city.cheatSheet.paymentTip}</p>
          </div>
        </div>
      </section>
    </>
  );
}
