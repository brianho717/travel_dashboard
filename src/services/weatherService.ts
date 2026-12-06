import type { CityConfig, CityWeather, DailyPoint, HourlyPoint } from '../types';

const WEATHER_CACHE_PREFIX = 'td_weather_v1_';
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes

export interface WeatherDescriptor {
  labelZh: string;
  kind: 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';
  isAlert: boolean;
}

export function describeWeatherCode(code: number): WeatherDescriptor {
  if (code === 0) return { labelZh: '晴朗無雲', kind: 'clear', isAlert: false };
  if (code === 1) return { labelZh: '大致晴朗', kind: 'partly', isAlert: false };
  if (code === 2) return { labelZh: '局部多雲', kind: 'partly', isAlert: false };
  if (code === 3) return { labelZh: '陰天多雲', kind: 'cloudy', isAlert: false };
  if (code === 45 || code === 48) return { labelZh: '起霧・能見度低', kind: 'fog', isAlert: true };
  if (code >= 51 && code <= 55) return { labelZh: '微雨・毛毛雨', kind: 'rain', isAlert: false };
  if (code === 56 || code === 57) return { labelZh: '凍毛雨・路面易結冰', kind: 'snow', isAlert: true };
  if (code >= 61 && code <= 65) return { labelZh: code >= 63 ? '中至大雨' : '小雨', kind: 'rain', isAlert: code >= 63 };
  if (code === 66 || code === 67) return { labelZh: '凍雨警報・小心濕滑', kind: 'snow', isAlert: true };
  if (code >= 71 && code <= 77) return { labelZh: code >= 73 ? '明顯降雪' : '飄雪・小雪', kind: 'snow', isAlert: true };
  if (code >= 80 && code <= 82) return { labelZh: '陣雨', kind: 'rain', isAlert: code === 82 };
  if (code === 85 || code === 86) return { labelZh: '陣雪', kind: 'snow', isAlert: true };
  if (code >= 95) return { labelZh: '雷暴天氣', kind: 'storm', isAlert: true };
  return { labelZh: '多雲', kind: 'cloudy', isAlert: false };
}

export interface OutfitAdvice {
  badge: string;
  summary: string;
  items: string[];
  tone: 'freezing' | 'cold' | 'cool' | 'warm';
}

export function getOutfitAdvice(
  apparentTemp: number,
  precipProb: number,
  snowfall: number,
  windSpeed: number,
): OutfitAdvice {
  const needsRainGear = precipProb >= 45 && apparentTemp > 2;
  const needsSnowGear = snowfall > 0.1 || (precipProb >= 45 && apparentTemp <= 2);

  if (apparentTemp <= 0) {
    return {
      badge: '嚴寒防風防滑',
      tone: 'freezing',
      summary: '體感達冰點或以下，傍晚逛聖誕市集會極凍，務必採「三層洋蔥式」保暖。',
      items: [
        '發熱內衣 + 抓絨/毛衣 + 防風長羽絨',
        '冷帽、頸巾、防風手套與暖包',
        needsSnowGear ? '防滑防水靴（積雪結冰注意）' : '保暖厚襪與防滑鞋底',
      ],
    };
  }
  if (apparentTemp <= 7) {
    return {
      badge: '冬日保暖層次',
      tone: 'cold',
      summary: `體感約 ${Math.round(apparentTemp)}°C${windSpeed >= 20 ? ' 且風勢較大' : ''}，室外需厚外套，進入火車或咖啡館方便除脫。`,
      items: [
        '發熱底衫 + 針織衫 + 羽絨/大衣',
        '頸巾與輕便手套（傍晚降溫快）',
        needsRainGear ? '折疊雨傘或防潑水外套' : '好行保暖波鞋或短靴',
      ],
    };
  }
  if (apparentTemp <= 16) {
    return {
      badge: '清涼輕外套',
      tone: 'cool',
      summary: '氣溫涼爽舒適，日夜溫差明顯，適合長袖配風衣或輕羽絨。',
      items: [
        '長袖上衣 + 防風外套 / 薄針織',
        needsRainGear ? '隨身帶輕便雨傘' : '太陽眼鏡（日照柔和）',
      ],
    };
  }
  return {
    badge: '杜拜暖冬輕裝',
    tone: 'warm',
    summary: '陽光充沛溫暖（與歐洲溫差逾 20°C），室內商場冷氣較強可備薄外套。',
    items: [
      '透氣短袖或薄長袖、輕便長褲',
      '太陽眼鏡、防曬與保濕用品',
      '商場／機艙用薄外套（方便收納歐洲厚褸）',
    ],
  };
}

export function readCachedWeather(cityId: string): CityWeather | null {
  try {
    const raw = localStorage.getItem(`${WEATHER_CACHE_PREFIX}${cityId}`);
    if (!raw) return null;
    return JSON.parse(raw) as CityWeather;
  } catch {
    return null;
  }
}

export async function fetchCityWeather(
  city: CityConfig,
  forceRefresh = false,
): Promise<{ data: CityWeather; fromCache: boolean }> {
  const cached = readCachedWeather(city.id);
  if (!forceRefresh && cached) {
    const age = Date.now() - new Date(cached.fetchedAt).getTime();
    if (age < CACHE_TTL_MS) {
      return { data: cached, fromCache: true };
    }
  }

  const params = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    timezone: city.timezone,
    forecast_days: '14',
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,snowfall,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,daylight_duration,precipitation_sum,snowfall_sum,precipitation_probability_max,wind_speed_10m_max',
  });

  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const json = await res.json();

    // Find current hour index in city local time to slice the next 24 hours cleanly
    const currentHourIso: string = json.current?.time?.slice(0, 13) ?? '';
    const hourlyTimes: string[] = json.hourly?.time ?? [];
    let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourIso));
    if (startIdx < 0) startIdx = 0;

    const hourly: HourlyPoint[] = hourlyTimes.slice(startIdx, startIdx + 24).map((time, offset) => {
      const i = startIdx + offset;
      return {
        time,
        temp: json.hourly.temperature_2m[i],
        apparentTemp: json.hourly.apparent_temperature[i],
        precipProb: json.hourly.precipitation_probability[i] ?? 0,
        weatherCode: json.hourly.weather_code[i] ?? 0,
        windSpeed: json.hourly.wind_speed_10m[i] ?? 0,
      };
    });

    const dailyDates: string[] = json.daily?.time ?? [];
    const daily: DailyPoint[] = dailyDates.map((date, i) => ({
      date,
      weatherCode: json.daily.weather_code[i] ?? 0,
      tempMax: json.daily.temperature_2m_max[i],
      tempMin: json.daily.temperature_2m_min[i],
      apparentMax: json.daily.apparent_temperature_max[i],
      apparentMin: json.daily.apparent_temperature_min[i],
      sunrise: json.daily.sunrise[i],
      sunset: json.daily.sunset[i],
      daylightSeconds: json.daily.daylight_duration[i] ?? 0,
      precipSum: json.daily.precipitation_sum[i] ?? 0,
      snowfallSum: json.daily.snowfall_sum[i] ?? 0,
      precipProbMax: json.daily.precipitation_probability_max[i] ?? 0,
      windMax: json.daily.wind_speed_10m_max[i] ?? 0,
    }));

    const data: CityWeather = {
      cityId: city.id,
      fetchedAt: new Date().toISOString(),
      current: {
        temp: json.current.temperature_2m,
        apparentTemp: json.current.apparent_temperature,
        humidity: json.current.relative_humidity_2m,
        weatherCode: json.current.weather_code,
        windSpeed: json.current.wind_speed_10m,
        precipitation: json.current.precipitation ?? 0,
        snowfall: json.current.snowfall ?? 0,
        isDay: json.current.is_day === 1,
      },
      hourly,
      daily,
    };

    try {
      localStorage.setItem(`${WEATHER_CACHE_PREFIX}${city.id}`, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }

    return { data, fromCache: false };
  } catch (err) {
    if (cached) {
      return { data: cached, fromCache: true };
    }
    throw err;
  }
}
