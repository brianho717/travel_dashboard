import { Compass, Monitor, Moon, RefreshCw, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CITIES } from '../data/tripData';
import type { CityConfig, CityId, ThemePreference } from '../types';

interface HeaderProps {
  activeCity: CityConfig;
  todayCityId: CityId;
  tripStatus: 'before' | 'during' | 'after';
  daysUntilStart: number;
  onSelectCity: (id: CityId) => void;
  themePref: ThemePreference;
  onCycleTheme: () => void;
  isRefreshing: boolean;
  onRefreshAll: () => void;
}

function formatTime(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('zh-HK', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '--:--';
  }
}

export function Header({
  activeCity,
  todayCityId,
  tripStatus,
  daysUntilStart,
  onSelectCity,
  themePref,
  onCycleTheme,
  isRefreshing,
  onRefreshAll,
}: HeaderProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const localTime = formatTime(now, activeCity.timezone);
  const hkTime = formatTime(now, 'Asia/Hong_Kong');
  const diffLabel = `${activeCity.hkDiffHours}h`;

  const statusText =
    tripStatus === 'before'
      ? `距離出發 ${daysUntilStart} 天`
      : tripStatus === 'during'
        ? '旅程進行中'
        : '12/9–20 旅程';

  const ThemeIcon = themePref === 'dark' ? Moon : themePref === 'light' ? Sun : Monitor;
  const themeLabel =
    themePref === 'dark' ? '切換至淺色模式' : themePref === 'light' ? '切換至跟隨系統' : '切換至深色模式';

  return (
    <header className="top-header">
      <div className="top-bar-row">
        <div className="brand-block">
          <div className="brand-title">
            <Compass size={16} aria-hidden="true" />
            <span>中歐・杜拜冬日旅伴</span>
            <span className="trip-status-tag">{statusText}</span>
          </div>
          <div className="dual-clock-strip" aria-label="雙時區即時時間">
            <span>
              {activeCity.nameZh} <strong className="mono">{localTime}</strong> ({activeCity.tzShort}{' '}
              {diffLabel})
            </span>
            <span className="clock-divider">|</span>
            <span>
              香港 <strong className="mono">{hkTime}</strong>
            </span>
          </div>
        </div>

        <div className="header-actions">
          <button
            id="btn-refresh-all"
            type="button"
            className={`icon-btn${isRefreshing ? ' spinning' : ''}`}
            onClick={onRefreshAll}
            aria-label="重新整理天氣與匯率"
            title="重新整理即時資料"
          >
            <RefreshCw size={16} />
          </button>
          <button
            id="btn-theme-toggle"
            type="button"
            className="icon-btn"
            onClick={onCycleTheme}
            aria-label={themeLabel}
            title={themeLabel}
          >
            <ThemeIcon size={16} />
          </button>
        </div>
      </div>

      <nav className="city-rail" aria-label="切換旅遊城市">
        {CITIES.map((city) => {
          const isActive = city.id === activeCity.id;
          const isToday = tripStatus === 'during' && city.id === todayCityId;
          const stayLabel = city.defaultStays.map((s) => s.label.replace(' 一日團', '')).join(' / ');
          return (
            <button
              key={city.id}
              id={`city-pill-${city.id}`}
              type="button"
              className={`city-pill${isActive ? ' active' : ''}`}
              onClick={() => onSelectCity(city.id)}
              aria-pressed={isActive}
            >
              <span className="city-pill-name">
                {isToday && <span className="today-dot" aria-label="今日所在城市" />}
                {city.nameZh}
              </span>
              <span className="city-pill-sub mono">{stayLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
