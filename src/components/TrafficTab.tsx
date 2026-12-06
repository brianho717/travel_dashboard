import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Map as MapIcon,
  Navigation,
  Plane,
  Radio,
  RefreshCw,
  TrainFront,
} from 'lucide-react';
import { useState } from 'react';
import type { CityConfig, CityTrafficData } from '../types';

interface TrafficTabProps {
  city: CityConfig;
  traffic: CityTrafficData | null;
  updatedAt: string | null;
  sourceLabel: string;
  refreshing: boolean;
  onLiveRefresh: () => void;
}

type TrafficFilter = 'all' | 'alerts' | 'departures';

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return '剛剛';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${Math.max(1, mins)} 分鐘前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} 小時前`;
  const days = Math.floor(hrs / 24);
  return `${days} 天前`;
}

export function TrafficTab({
  city,
  traffic,
  updatedAt,
  sourceLabel,
  refreshing,
  onLiveRefresh,
}: TrafficTabProps) {
  const [filter, setFilter] = useState<TrafficFilter>('all');

  const departures = traffic?.departures ?? [];
  const alerts = traffic?.alerts ?? [];
  const statusLevel = traffic?.statusLevel ?? 'normal';
  const statusLabel = traffic?.statusLabelZh ?? '正在同步實時交通狀況';

  const updatedText = updatedAt
    ? new Date(updatedAt).toLocaleString('zh-HK', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : '尚未同步';

  const isGermanLiveDb = city.id === 'nuremberg' || city.id === 'munich';

  return (
    <>
      {/* Live City Traffic Status Banner Card */}
      <section className="card" aria-label={`${city.nameZh} 當地即時交通狀態`}>
        <div className="card-header">
          <div>
            <h1 className="card-title" style={{ fontSize: 17 }}>
              <Radio size={17} />
              <span>{city.nameZh} 實時交通情況</span>
            </h1>
            <div className="card-subtitle">
              {sourceLabel} · 同步於 {updatedText}
            </div>
          </div>
          <button
            id="btn-refresh-traffic"
            type="button"
            className={`icon-btn${refreshing ? ' spinning' : ''}`}
            onClick={onLiveRefresh}
            aria-label="即時更新交通情況"
            title={isGermanLiveDb ? '直連 DB 德鐵即時更新班次與延誤' : '重新整理當地交通狀態'}
          >
            <RefreshCw size={15} />
          </button>
        </div>

        <div className={`traffic-status-box status-${statusLevel}`}>
          <div className="traffic-status-top">
            <span className="traffic-status-heading">
              {statusLevel === 'normal' ? (
                <CheckCircle2 size={17} />
              ) : (
                <AlertTriangle size={17} />
              )}
              <strong>{statusLabel}</strong>
            </span>
            <span className="card-subtitle mono">
              {alerts.length} 則通告{departures.length > 0 ? ` · ${departures.length} 班實時列車` : ''}
            </span>
          </div>
          {traffic?.liveFeedNote && (
            <p className="traffic-status-note">{traffic.liveFeedNote}</p>
          )}
        </div>

        {/* One-Tap Live Road Traffic Map CTA */}
        <a
          id="btn-live-traffic-map"
          href={city.liveMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="traffic-map-cta"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <MapIcon size={16} />
            <span>開啟 {city.nameZh} 即時路況塞車地圖（Google Maps Traffic）</span>
          </span>
          <ExternalLink size={14} style={{ flexShrink: 0 }} />
        </a>

        {/* Filter Pills */}
        <div className="filter-row" role="tablist" aria-label="篩選實時交通資訊" style={{ marginTop: 12, marginBottom: 0 }}>
          {(
            [
              { id: 'all', label: '全部實時動態' },
              { id: 'alerts', label: `異常及施工 (${alerts.length})` },
              ...(departures.length > 0
                ? [{ id: 'departures' as const, label: `車站實時看板 (${departures.length})` }]
                : []),
            ] as { id: TrafficFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              id={`traffic-filter-${f.id}`}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={`pill-toggle${filter === f.id ? ' active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Live Station Departure Board (6 European Rail Hubs) */}
      {(filter === 'all' || filter === 'departures') && departures.length > 0 && (
        <section className="card" aria-label="主要車站實時發車看板">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <TrainFront size={16} />
                <span>{traffic?.stationName || city.cheatSheet.stationName}</span>
              </h2>
              <div className="card-subtitle">
                {isGermanLiveDb
                  ? '支援手機直連 DB 德鐵 IRIS 實時刷新延誤與月台'
                  : '當地主要鐵路樞紐即時發車與延誤參考'}
              </div>
            </div>
          </div>

          <div className="departure-board">
            {departures.map((dep) => (
              <div key={dep.id} className="departure-row">
                <div className="dep-time-col mono">
                  <strong>{dep.time}</strong>
                  <span className="dep-plat">月台 {dep.platform}</span>
                </div>

                <div className="dep-main-col">
                  <div className="dep-line-dest">
                    <span className="dep-line-chip mono">{dep.line}</span>
                    <span className="dep-dest">{dep.destination}</span>
                  </div>
                </div>

                <div className="dep-status-col">
                  {dep.status === 'cancelled' ? (
                    <span className="dep-badge cancelled">取消</span>
                  ) : dep.delayMin >= 4 ? (
                    <span className="dep-badge delayed mono">+{dep.delayMin}分</span>
                  ) : dep.delayMin > 0 ? (
                    <span className="dep-badge ok mono">+{dep.delayMin}分</span>
                  ) : (
                    <span className="dep-badge ok">準點</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dubai Special Hub Note (Airport & Metro) */}
      {city.id === 'dubai' && (filter === 'all' || filter === 'departures') && (
        <section className="card" aria-label="杜拜機場與地鐵即時運作提示">
          <div className="card-header">
            <h2 className="card-title">
              <Plane size={16} />
              <span>DXB Terminal 3 及杜拜地鐵即時指南</span>
            </h2>
          </div>
          <div className="cheat-list">
            <div className="cheat-row">
              <div className="cheat-label">阿聯酋航空 DXB T3 轉機與入境</div>
              <p className="cheat-body">
                12 月中旬為杜拜旅遊旺季，DXB T3 傍晚及凌晨航班密集，建議抵埗前點擊下方「DXB 杜拜機場實時航班」核對登機閘口與地鐵紅線尾班車時間。
              </p>
            </div>
            <div className="cheat-row">
              <div className="cheat-label">主要幹道（Sheikh Zayed Road）尖峰塞車</div>
              <p className="cheat-body">
                平日 07:30–09:30 及 17:00–20:00 往返機場與市中心容易塞車，趕 12/20 EK380 航班建議優先搭杜拜地鐵紅線或預留額外 30 分鐘。
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Live Local Transit Disruptions & Alerts Feed */}
      {(filter === 'all' || filter === 'alerts') && (
        <section className="card" aria-label="當地實時交通異常與通告">
          <div className="card-header">
            <h2 className="card-title">
              <AlertTriangle size={16} />
              <span>即時交通異常・施工・延誤通告</span>
            </h2>
            <span className="card-subtitle mono">{alerts.length} 則</span>
          </div>

          {alerts.length > 0 ? (
            <div className="news-list">
              {alerts.map((alert, idx) => (
                <a
                  key={`${city.id}-${alert.id}-${idx}`}
                  href={alert.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="news-item"
                >
                  <div className="news-meta-top">
                    <div className="news-badges" style={{ flexWrap: 'wrap' }}>
                      <span
                        className={`badge ${
                          alert.severity === 'high'
                            ? 'badge-transit'
                            : alert.severity === 'medium'
                              ? 'badge-zh'
                              : 'badge-travel'
                        }`}
                      >
                        {alert.severity === 'high'
                          ? '重要異動'
                          : alert.severity === 'medium'
                            ? '延誤／施工'
                            : '運作資訊'}
                      </span>
                      {alert.lines.slice(0, 3).map((ln) => (
                        <span key={ln} className="badge badge-en mono">
                          {ln}
                        </span>
                      ))}
                    </div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      {formatRelativeTime(alert.updatedAt)}
                      <ExternalLink size={12} />
                    </span>
                  </div>
                  <h3 className="news-title">{alert.title}</h3>
                  {alert.summary && (
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {alert.summary}
                    </p>
                  )}
                  <div className="card-subtitle" style={{ fontSize: 11 }}>
                    來源：{alert.source}
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              目前未偵測到重大交通中斷或延誤通告，出發前亦可透過下方官方監測連結即時複查。
            </div>
          )}
        </section>
      )}

      {/* Official Real-Time Transit Operators & Live Status Links */}
      <section className="card" aria-label="官方實時交通監測入口">
        <div className="card-header">
          <h2 className="card-title">
            <Navigation size={16} />
            <span>{city.nameZh} 官方實時交通直達</span>
          </h2>
        </div>

        <div className="quick-links-grid">
          {city.trafficLinks.map((tl) => (
            <a
              key={tl.url}
              href={tl.url}
              target="_blank"
              rel="noopener noreferrer"
              className="quick-link-card"
            >
              <span>{tl.label}</span>
              <ExternalLink size={13} style={{ flexShrink: 0, opacity: 0.7 }} />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
