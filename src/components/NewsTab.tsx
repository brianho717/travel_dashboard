import { ExternalLink, Globe, Newspaper, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type { CityConfig, NewsItem } from '../types';

interface NewsTabProps {
  city: CityConfig;
  items: NewsItem[];
  updatedAt: string | null;
  sourceLabel: string;
  refreshing: boolean;
  onLiveRefresh: () => void;
}

type NewsFilter = 'all' | 'zh' | 'en' | 'transit';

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

export function NewsTab({
  city,
  items,
  updatedAt,
  sourceLabel,
  refreshing,
  onLiveRefresh,
}: NewsTabProps) {
  const [filter, setFilter] = useState<NewsFilter>('all');

  const filtered = items.filter((item) => {
    if (filter === 'zh') return item.lang === 'zh';
    if (filter === 'en') return item.lang === 'en';
    if (filter === 'transit') return item.category === 'transit';
    return true;
  });

  const updatedText = updatedAt
    ? new Date(updatedAt).toLocaleString('zh-HK', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : '尚未同步';

  return (
    <>
      <section className="card" aria-label={`${city.nameZh} 當地新聞`}>
        <div className="card-header">
          <div>
            <h1 className="card-title" style={{ fontSize: 17 }}>
              <Newspaper size={17} />
              <span>{city.nameZh} 當地新聞及動態</span>
            </h1>
            <div className="card-subtitle">
              {sourceLabel} · 同步於 {updatedText}
            </div>
          </div>
          <button
            id="btn-refresh-news"
            type="button"
            className={`icon-btn${refreshing ? ' spinning' : ''}`}
            onClick={onLiveRefresh}
            aria-label="即時重新抓取此城市新聞"
            title="即時更新此城市新聞"
          >
            <RefreshCw size={15} />
          </button>
        </div>

        {/* Filter Chips */}
        <div className="filter-row" role="tablist" aria-label="篩選新聞類別">
          {(
            [
              { id: 'all', label: `全部 (${items.length})` },
              { id: 'zh', label: `繁體中文 (${items.filter((i) => i.lang === 'zh').length})` },
              { id: 'en', label: `English (${items.filter((i) => i.lang === 'en').length})` },
              {
                id: 'transit',
                label: `交通・天氣 (${items.filter((i) => i.category === 'transit').length})`,
              },
            ] as { id: NewsFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              id={`news-filter-${f.id}`}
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

        {filtered.length > 0 ? (
          <div className="news-list">
            {filtered.map((item) => (
              <a
                key={`${item.id}-${item.link}`}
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
                    {item.category === 'transit' && (
                      <span className="badge badge-transit">交通・天氣</span>
                    )}
                    {item.category === 'travel' && (
                      <span className="badge badge-travel">旅遊・市集</span>
                    )}
                    <span>{item.source}</span>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {formatRelativeTime(item.publishedAt)}
                    <ExternalLink size={12} />
                  </span>
                </div>
                <h2 className="news-title">{item.title}</h2>
              </a>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            此篩選條件目前沒有頭條，可點擊右上角重新整理或直接開啟下方官方即時新聞連結。
          </div>
        )}
      </section>

      {/* Official Direct Sources & Transit Alerts */}
      <section className="card" aria-label="官方即時資訊與交通連結">
        <div className="card-header">
          <h2 className="card-title">
            <Globe size={16} />
            <span>{city.nameZh} 一鍵直達即時來源</span>
          </h2>
        </div>

        <div className="quick-links-grid">
          {city.quickLinks.map((ql) => (
            <a
              key={ql.url}
              href={ql.url}
              target="_blank"
              rel="noopener noreferrer"
              className="quick-link-card"
            >
              <span>{ql.label}</span>
              <ExternalLink size={13} style={{ flexShrink: 0, opacity: 0.7 }} />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
