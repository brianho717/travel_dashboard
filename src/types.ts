export type CityId =
  | 'budapest'
  | 'vienna'
  | 'hallstatt'
  | 'prague'
  | 'nuremberg'
  | 'munich'
  | 'dubai';

export type LocalCurrency = 'HUF' | 'EUR' | 'CZK' | 'AED';

export type TabId = 'overview' | 'weather' | 'fx' | 'traffic' | 'trip';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface StayWindow {
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD
  label: string;
}

export interface TrafficQuickLink {
  label: string;
  url: string;
  tag: 'map' | 'rail' | 'metro' | 'airport' | 'bus';
}

export interface CityCheatSheet {
  stationName: string;
  transitApp: string;
  transitTip: string;
  paymentTip: string;
  tippingTip: string;
  christmasMarket: {
    name: string;
    hours: string;
    highlight: string;
  };
  emergency: {
    police: string;
    medical: string;
    hkHotline: string;
  };
}

export interface CityConfig {
  id: CityId;
  nameZh: string;
  nameEn: string;
  countryZh: string;
  countryEn: string;
  lat: number;
  lon: number;
  timezone: string;
  tzShort: string;
  hkDiffHours: number; // e.g., -7 for CET, -4 for GST
  currency: LocalCurrency;
  currencyNameZh: string;
  currencySymbol: string;
  quickAmounts: { amount: number; label: string }[];
  defaultStays: StayWindow[];
  cheatSheet: CityCheatSheet;
  trafficLinks: TrafficQuickLink[];
  liveMapUrl: string;
  starterTodos: string[];
}

export interface TransportLeg {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  mode: 'flight' | 'train' | 'bus' | 'tour';
  code: string;
  titleZh: string;
  from: string;
  to: string;
  cityId: CityId;
  notes?: string;
  statusLabel: string;
  statusUrl: string;
  secondaryUrl?: string;
  secondaryLabel?: string;
}

export interface HourlyPoint {
  time: string;
  temp: number;
  apparentTemp: number;
  precipProb: number;
  weatherCode: number;
  windSpeed: number;
}

export interface DailyPoint {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  apparentMax: number;
  apparentMin: number;
  sunrise: string;
  sunset: string;
  daylightSeconds: number;
  precipSum: number;
  snowfallSum: number;
  precipProbMax: number;
  windMax: number;
}

export interface CityWeather {
  cityId: CityId;
  fetchedAt: string;
  current: {
    temp: number;
    apparentTemp: number;
    humidity: number;
    weatherCode: number;
    windSpeed: number;
    precipitation: number;
    snowfall: number;
    isDay: boolean;
  };
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export interface FxRatesData {
  base: 'HKD';
  fetchedAt: string;
  source: string;
  rates: Record<LocalCurrency, number>; // 1 HKD = X LocalCurrency
}

export interface DepartureEntry {
  id: string;
  time: string;
  line: string;
  destination: string;
  platform: string;
  delayMin: number;
  status: 'on-time' | 'delayed' | 'cancelled';
  operator: string;
}

export interface TrafficAlert {
  id: string;
  title: string;
  summary: string;
  lines: string[];
  severity: 'high' | 'medium' | 'low';
  mode: 'rail' | 'metro' | 'road' | 'airport';
  source: string;
  updatedAt: string;
  link: string;
}

export interface CityTrafficData {
  statusLevel: 'normal' | 'caution' | 'disrupted';
  statusLabelZh: string;
  liveFeedNote: string;
  stationName: string;
  departures: DepartureEntry[];
  alerts: TrafficAlert[];
  sourceLabel?: string;
  updatedAt?: string;
}

export interface TrafficDataset {
  updatedAt: string;
  source: 'official-transit-sync' | 'live-db-iris' | 'cache';
  cities: Record<CityId, CityTrafficData>;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}
