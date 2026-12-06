import {
  CloudSun,
  Coins,
  Compass,
  Luggage,
  Radio,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FxTab } from './components/FxTab';
import { Header } from './components/Header';
import { OverviewTab } from './components/OverviewTab';
import { TrafficTab } from './components/TrafficTab';
import { TripTab } from './components/TripTab';
import { WeatherTab } from './components/WeatherTab';
import {
  CITIES,
  INITIAL_TRANSPORT_LEGS,
  detectActiveCityForDate,
  getCityById,
} from './data/tripData';
import {
  FALLBACK_FX_RATES,
  fetchFxRates,
  readCachedFxRates,
} from './services/currencyService';
import {
  loadStaticTraffic,
  readCachedTraffic,
  refreshCityTrafficLive,
} from './services/trafficService';
import {
  fetchCityWeather,
  readCachedWeather,
} from './services/weatherService';
import type {
  ChecklistItem,
  CityId,
  CityWeather,
  FxRatesData,
  TabId,
  ThemePreference,
  TrafficDataset,
  TransportLeg,
} from './types';

const STORAGE_THEME = 'td_theme_v1';
const STORAGE_LEGS = 'td_legs_v1';
const STORAGE_TODOS = 'td_todos_v1';
const STORAGE_NOTES = 'td_notes_v1';

function getTodayDateString(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Vienna',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '12';
  const d = parts.find((p) => p.type === 'day')?.value ?? '06';
  return `${y}-${m}-${d}`;
}

function buildInitialTodos(): Record<CityId, ChecklistItem[]> {
  const map = {} as Record<CityId, ChecklistItem[]>;
  for (const c of CITIES) {
    map[c.id] = c.starterTodos.map((text, idx) => ({
      id: `${c.id}-seed-${idx}`,
      text,
      done: false,
    }));
  }
  return map;
}

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const todayDateStr = useMemo(() => getTodayDateString(), []);
  const tripInfo = useMemo(() => detectActiveCityForDate(todayDateStr), [todayDateStr]);

  const [activeCityId, setActiveCityId] = useState<CityId>(tripInfo.cityId);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  // Theme preference (defaults to system)
  const [themePref, setThemePref] = useState<ThemePreference>(() =>
    loadStoredJson<ThemePreference>(STORAGE_THEME, 'system'),
  );

  // Weather state per city
  const [weatherMap, setWeatherMap] = useState<Partial<Record<CityId, CityWeather>>>(() => {
    const cached = readCachedWeather(tripInfo.cityId);
    return cached ? { [tripInfo.cityId]: cached } : {};
  });
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // FX rates state
  const [fxRates, setFxRates] = useState<FxRatesData>(
    () => readCachedFxRates() ?? FALLBACK_FX_RATES,
  );
  const [fxLoading, setFxLoading] = useState(false);

  // Live traffic & transit state
  const [trafficData, setTrafficData] = useState<TrafficDataset | null>(() => readCachedTraffic());
  const [trafficRefreshing, setTrafficRefreshing] = useState(false);

  // Editable transport legs, checklists, and personal notes
  const [legs, setLegs] = useState<TransportLeg[]>(() =>
    loadStoredJson<TransportLeg[]>(STORAGE_LEGS, INITIAL_TRANSPORT_LEGS),
  );
  const [todosMap, setTodosMap] = useState<Record<CityId, ChecklistItem[]>>(() =>
    loadStoredJson<Record<CityId, ChecklistItem[]>>(STORAGE_TODOS, buildInitialTodos()),
  );
  const [notesMap, setNotesMap] = useState<Partial<Record<CityId, string>>>(() =>
    loadStoredJson<Partial<Record<CityId, string>>>(STORAGE_NOTES, {}),
  );

  const activeCity = useMemo(() => getCityById(activeCityId), [activeCityId]);

  // Apply theme to documentElement
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = themePref === 'system' ? (mq.matches ? 'dark' : 'light') : themePref;
      document.documentElement.setAttribute('data-theme', resolved);
    };
    apply();
    mq.addEventListener('change', apply);
    try {
      localStorage.setItem(STORAGE_THEME, JSON.stringify(themePref));
    } catch {
      // Ignore storage errors
    }
    return () => mq.removeEventListener('change', apply);
  }, [themePref]);

  // Listen to online/offline status for roaming & train travel
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load weather when activeCity changes
  const loadWeatherForCity = useCallback(async (cityId: CityId, force = false) => {
    const city = getCityById(cityId);
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const { data } = await fetchCityWeather(city, force);
      setWeatherMap((prev) => ({ ...prev, [cityId]: data }));
    } catch {
      setWeatherError('目前無法連線至 Open-Meteo 天氣服務，請稍後重試。');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const city = getCityById(activeCityId);
    fetchCityWeather(city, false)
      .then(({ data }) => {
        if (!cancelled) {
          setWeatherMap((prev) => ({ ...prev, [activeCityId]: data }));
          setWeatherError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWeatherError('目前無法連線至 Open-Meteo 天氣服務，請稍後重試。');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeCityId]);

  // Load FX rates & synced official traffic data on initial mount
  const loadFx = useCallback(async (force = false) => {
    setFxLoading(true);
    try {
      const { data } = await fetchFxRates(force);
      setFxRates(data);
    } finally {
      setFxLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchFxRates(false).then(({ data }) => {
      if (!cancelled) setFxRates(data);
    });
    loadStaticTraffic(false).then((ds) => {
      if (!cancelled && ds) setTrafficData(ds);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLiveRefreshTraffic = useCallback(async () => {
    setTrafficRefreshing(true);
    try {
      const updated = await refreshCityTrafficLive(activeCityId, trafficData);
      if (updated) setTrafficData(updated);
    } finally {
      setTrafficRefreshing(false);
    }
  }, [activeCityId, trafficData]);

  const handleRefreshAll = () => {
    void loadWeatherForCity(activeCityId, true);
    void loadFx(true);
    void handleLiveRefreshTraffic();
  };

  const handleCycleTheme = () => {
    setThemePref((prev) =>
      prev === 'system' ? 'dark' : prev === 'dark' ? 'light' : 'system',
    );
  };

  // Persistence helpers for legs, todos, and notes
  const handleUpdateLeg = (updated: TransportLeg) => {
    setLegs((prev) => {
      const next = prev
        .map((l) => (l.id === updated.id ? updated : l))
        .sort((a, b) => `${a.date} ${a.time ?? ''}`.localeCompare(`${b.date} ${b.time ?? ''}`));
      localStorage.setItem(STORAGE_LEGS, JSON.stringify(next));
      return next;
    });
  };

  const handleResetLegs = () => {
    setLegs(INITIAL_TRANSPORT_LEGS);
    localStorage.setItem(STORAGE_LEGS, JSON.stringify(INITIAL_TRANSPORT_LEGS));
  };

  const handleAddTodo = (text: string) => {
    setTodosMap((prev) => {
      const cur = prev[activeCityId] ?? [];
      const next = {
        ...prev,
        [activeCityId]: [{ id: `todo-${Date.now()}`, text, done: false }, ...cur],
      };
      localStorage.setItem(STORAGE_TODOS, JSON.stringify(next));
      return next;
    });
  };

  const handleToggleTodo = (id: string) => {
    setTodosMap((prev) => {
      const cur = prev[activeCityId] ?? [];
      const next = {
        ...prev,
        [activeCityId]: cur.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      };
      localStorage.setItem(STORAGE_TODOS, JSON.stringify(next));
      return next;
    });
  };

  const handleDeleteTodo = (id: string) => {
    setTodosMap((prev) => {
      const cur = prev[activeCityId] ?? [];
      const next = {
        ...prev,
        [activeCityId]: cur.filter((t) => t.id !== id),
      };
      localStorage.setItem(STORAGE_TODOS, JSON.stringify(next));
      return next;
    });
  };

  const handleChangeNote = (text: string) => {
    setNotesMap((prev) => {
      const next = { ...prev, [activeCityId]: text };
      localStorage.setItem(STORAGE_NOTES, JSON.stringify(next));
      return next;
    });
  };

  const handleNavigateTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeWeather = weatherMap[activeCityId] ?? null;
  const activeTraffic = trafficData?.cities?.[activeCityId] ?? null;
  const trafficSourceLabel =
    activeTraffic?.sourceLabel ??
    (trafficData?.source === 'official-transit-sync'
      ? '官方交通源每小時自動同步'
      : '離線快取交通資訊');
  const trafficUpdatedAt = activeTraffic?.updatedAt ?? trafficData?.updatedAt ?? null;

  const navItems: { id: TabId; label: string; icon: typeof Compass }[] = [
    { id: 'overview', label: '總覽', icon: Compass },
    { id: 'weather', label: '天氣', icon: CloudSun },
    { id: 'fx', label: '匯率', icon: Coins },
    { id: 'traffic', label: '交通', icon: Radio },
    { id: 'trip', label: '行程', icon: Luggage },
  ];

  return (
    <div className="app-shell">
      <Header
        activeCity={activeCity}
        todayCityId={tripInfo.cityId}
        tripStatus={tripInfo.status}
        daysUntilStart={tripInfo.daysUntilStart}
        onSelectCity={(id) => setActiveCityId(id)}
        themePref={themePref}
        onCycleTheme={handleCycleTheme}
        isRefreshing={weatherLoading || fxLoading || trafficRefreshing}
        onRefreshAll={handleRefreshAll}
      />

      <main className="main-content">
        {!isOnline && (
          <div className="offline-banner" role="status">
            <WifiOff size={15} />
            <span>目前為離線模式（飛行／火車無訊號），正顯示最近快取的天氣、匯率與交通資訊。</span>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            city={activeCity}
            weather={activeWeather}
            weatherLoading={weatherLoading}
            fxRates={fxRates}
            cityTraffic={activeTraffic}
            legs={legs}
            todayDateStr={todayDateStr}
            onNavigateTab={handleNavigateTab}
          />
        )}

        {activeTab === 'weather' && (
          <WeatherTab
            city={activeCity}
            weather={activeWeather}
            loading={weatherLoading}
            error={weatherError}
            onRetry={() => void loadWeatherForCity(activeCityId, true)}
          />
        )}

        {activeTab === 'fx' && (
          <FxTab
            key={activeCity.id}
            city={activeCity}
            fxRates={fxRates}
            fxLoading={fxLoading}
            onRefreshFx={() => void loadFx(true)}
          />
        )}

        {activeTab === 'traffic' && (
          <TrafficTab
            key={activeCity.id}
            city={activeCity}
            traffic={activeTraffic}
            updatedAt={trafficUpdatedAt}
            sourceLabel={trafficSourceLabel}
            refreshing={trafficRefreshing}
            onLiveRefresh={() => void handleLiveRefreshTraffic()}
          />
        )}

        {activeTab === 'trip' && (
          <TripTab
            city={activeCity}
            legs={legs}
            onUpdateLeg={handleUpdateLeg}
            onResetLegs={handleResetLegs}
            todos={todosMap[activeCityId] ?? []}
            onAddTodo={handleAddTodo}
            onToggleTodo={handleToggleTodo}
            onDeleteTodo={handleDeleteTodo}
            noteText={notesMap[activeCityId] ?? ''}
            onChangeNote={handleChangeNote}
            todayDateStr={todayDateStr}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="主導覽列">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              type="button"
              className={`nav-item${isActive ? ' active' : ''}`}
              onClick={() => handleNavigateTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={isActive ? 2.3 : 1.9} />
              <span className="nav-label">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
