import {
  AlertTriangle,
  Calendar,
  Clock,
  Droplets,
  Shirt,
  Snowflake,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import { describeWeatherCode, getOutfitAdvice } from '../services/weatherService';
import type { CityConfig, CityWeather } from '../types';
import { WeatherIcon } from './WeatherIcon';

interface WeatherTabProps {
  city: CityConfig;
  weather: CityWeather | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = WEEKDAYS_ZH[dt.getUTCDay()];
  return `${m}/${d} ${wd}`;
}

function isDateInStay(dateStr: string, city: CityConfig): boolean {
  return city.defaultStays.some((st) => dateStr >= st.start && dateStr <= st.end);
}

export function WeatherTab({ city, weather, loading, error, onRetry }: WeatherTabProps) {
  if (loading && !weather) {
    return (
      <div className="card">
        <div className="skeleton" style={{ height: 150, marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 90, marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="card empty-state">
        <p>{error || '暫時無法讀取天氣資料，請確認網絡連線。'}</p>
        <button id="btn-weather-retry" type="button" className="primary-btn" onClick={onRetry}>
          重新載入天氣
        </button>
      </div>
    );
  }

  const { current, hourly, daily } = weather;
  const today = daily[0];
  const cond = describeWeatherCode(current.weatherCode);
  const outfit = getOutfitAdvice(
    current.apparentTemp,
    today?.precipProbMax ?? 0,
    today?.snowfallSum ?? 0,
    current.windSpeed,
  );

  // Check if any trip day in the 14-day forecast has snow, freezing rain, or heavy precip
  const tripAlerts = daily.filter(
    (d) =>
      isDateInStay(d.date, city) &&
      (d.snowfallSum >= 0.5 || d.tempMin <= -3 || describeWeatherCode(d.weatherCode).isAlert),
  );

  const fetchedLabel = new Date(weather.fetchedAt).toLocaleTimeString('zh-HK', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <>
      {/* Current Weather Summary */}
      <section className={`hero-card${city.id === 'dubai' ? ' warm-city' : ''}`}>
        <div className="hero-top">
          <div>
            <div className="hero-city-label">
              {city.countryZh} · {city.nameEn} · 更新 {fetchedLabel}
            </div>
            <h1 className="hero-city-name">{city.nameZh} 即時天氣</h1>
          </div>
          <div className="hero-temp-wrap">
            <div className="hero-temp mono">{Math.round(current.temp)}°</div>
            <div className="hero-condition">
              <WeatherIcon code={current.weatherCode} isDay={current.isDay} size={16} />
              <span>{cond.labelZh}</span>
            </div>
          </div>
        </div>

        <div className="hero-metrics">
          <div className="hero-metric">
            <span className="hero-metric-label">體感溫度</span>
            <span className="hero-metric-val mono">{Math.round(current.apparentTemp)}°C</span>
          </div>
          <div className="hero-metric">
            <span className="hero-metric-label">風速</span>
            <span className="hero-metric-val mono">{Math.round(current.windSpeed)} km/h</span>
          </div>
          <div className="hero-metric">
            <span className="hero-metric-label">濕度</span>
            <span className="hero-metric-val mono">{current.humidity}%</span>
          </div>
        </div>

        {today && (
          <div className="daylight-box">
            <div className="daylight-row" style={{ marginBottom: 0 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sunrise size={14} /> 日出 <strong className="mono">{today.sunrise.slice(11, 16)}</strong>
              </span>
              <span>日照 {(today.daylightSeconds / 3600).toFixed(1)}h</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sunset size={14} /> 日落 <strong className="mono">{today.sunset.slice(11, 16)}</strong>
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Winter / Snow / Freezing Alert Banner */}
      {(cond.isAlert || tripAlerts.length > 0) && (
        <div className="alert-banner" role="status">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>冬日天氣及降雪提醒</strong>
            <span>
              {tripAlerts.length > 0
                ? `${city.nameZh} 行程日（${tripAlerts
                    .map((d) => d.date.slice(5).replace('-', '/'))
                    .join('、')}）預計有低溫、降雪或較明顯降雨，請準備防滑保暖鞋及留意火車／巴士班次。`
                : `目前當地為「${cond.labelZh}」，外出請留意保暖與路面安全。`}
            </span>
          </div>
        </div>
      )}

      {/* Outfit & Layering Guide */}
      <section className="card" aria-label="穿衣及保暖建議">
        <div className="card-header">
          <h2 className="card-title">
            <Shirt size={16} />
            <span>穿衣層次建議</span>
          </h2>
          <span className="trip-status-tag">{outfit.badge}</span>
        </div>
        <p style={{ margin: '0 0 10px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          {outfit.summary}
        </p>
        <div className="cheat-list">
          {outfit.items.map((item) => (
            <div key={item} className="cheat-row" style={{ padding: '8px 12px', fontSize: 13 }}>
              • {item}
            </div>
          ))}
        </div>
      </section>

      {/* 24-Hour Hourly Forecast */}
      <section className="card" aria-label="未來 24 小時預報">
        <div className="card-header">
          <h2 className="card-title">
            <Clock size={16} />
            <span>未來 24 小時逐時預報</span>
          </h2>
          <span className="card-subtitle">當地時間 ({city.tzShort})</span>
        </div>

        <div className="hourly-rail">
          {hourly.map((pt, idx) => (
            <div key={pt.time} className="hourly-item">
              <span className="hourly-time mono">{idx === 0 ? '現在' : pt.time.slice(11, 16)}</span>
              <WeatherIcon code={pt.weatherCode} size={18} />
              <span className="hourly-temp mono">{Math.round(pt.temp)}°</span>
              <span className="hourly-rain mono">
                {pt.precipProb > 0 ? `${pt.precipProb}%` : '—'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 14-Day Forecast with Trip Stay Highlighting */}
      <section className="card" aria-label="14 天天氣預報">
        <div className="card-header">
          <h2 className="card-title">
            <Calendar size={16} />
            <span>未來 14 天預報</span>
          </h2>
          <span className="card-subtitle">琥珀色為你的停留日</span>
        </div>

        <div className="daily-list">
          {daily.map((day) => {
            const isStay = isDateInStay(day.date, city);
            const dayDesc = describeWeatherCode(day.weatherCode);
            return (
              <div key={day.date} className={`daily-row${isStay ? ' trip-day' : ''}`}>
                <div className="daily-date-col">
                  <span className="daily-date mono">{formatDateLabel(day.date)}</span>
                  {isStay && <span className="daily-tag">行程停留日</span>}
                </div>

                <WeatherIcon code={day.weatherCode} size={18} />

                <div className="daily-cond-col">
                  <div className="daily-cond">{dayDesc.labelZh}</div>
                  <div className="daily-meta mono" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <Droplets size={11} /> {day.precipProbMax}%
                    </span>
                    {day.snowfallSum > 0 && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                        <Snowflake size={11} /> {day.snowfallSum.toFixed(1)}cm
                      </span>
                    )}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <Sunset size={11} /> {day.sunset.slice(11, 16)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <Wind size={11} /> {Math.round(day.windMax)}
                    </span>
                  </div>
                </div>

                <div className="daily-temps mono">
                  <span>{Math.round(day.tempMax)}°</span>
                  <span className="temp-low">{Math.round(day.tempMin)}°</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
