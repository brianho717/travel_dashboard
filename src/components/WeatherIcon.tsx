import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { describeWeatherCode } from '../services/weatherService';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  size?: number;
  className?: string;
}

export function WeatherIcon({ code, isDay = true, size = 20, className }: WeatherIconProps) {
  const { kind } = describeWeatherCode(code);

  switch (kind) {
    case 'clear':
      return isDay ? <Sun size={size} className={className} /> : <Moon size={size} className={className} />;
    case 'partly':
      return isDay ? <CloudSun size={size} className={className} /> : <Cloud size={size} className={className} />;
    case 'cloudy':
      return <Cloud size={size} className={className} />;
    case 'fog':
      return <CloudFog size={size} className={className} />;
    case 'rain':
      return code < 60 ? (
        <CloudDrizzle size={size} className={className} />
      ) : (
        <CloudRain size={size} className={className} />
      );
    case 'snow':
      return <CloudSnow size={size} className={className} />;
    case 'storm':
      return <CloudLightning size={size} className={className} />;
    default:
      return <Cloud size={size} className={className} />;
  }
}
