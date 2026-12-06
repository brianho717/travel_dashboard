import type { CityId, NewsDataset, NewsItem } from '../types';

const NEWS_CACHE_KEY = 'td_news_dataset_v1';

const LIVE_QUERIES: Record<CityId, { en: string; zh: string }> = {
  budapest: {
    en: 'https://news.google.com/rss/search?q=Budapest+weather+OR+transit+OR+travel+OR+Hungary+news&hl=en-US&gl=US&ceid=US:en',
    zh: 'https://news.google.com/rss/search?q=布達佩斯+OR+匈牙利+旅遊+OR+天氣&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
  },
  vienna: {
    en: 'https://news.google.com/rss/search?q=Vienna+Austria+news+OR+weather+OR+OBB+transit&hl=en-US&gl=US&ceid=US:en',
    zh: 'https://news.google.com/rss/search?q=維也納+奧地利+旅遊+OR+天氣+OR+聖誕&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
  },
  hallstatt: {
    en: 'https://news.google.com/rss/search?q=Hallstatt+OR+Salzkammergut+weather+OR+snow+OR+Austria+travel&hl=en-US&gl=US&ceid=US:en',
    zh: 'https://news.google.com/rss/search?q=哈爾施塔特+奧地利+旅遊+OR+天氣&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
  },
  prague: {
    en: 'https://news.google.com/rss/search?q=Prague+Czech+news+OR+weather+OR+transit+OR+travel&hl=en-US&gl=US&ceid=US:en',
    zh: 'https://news.google.com/rss/search?q=布拉格+捷克+旅遊+OR+天氣+OR+聖誕&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
  },
  nuremberg: {
    en: 'https://news.google.com/rss/search?q=Nuremberg+Christkindlesmarkt+OR+Bavaria+DB+train+weather&hl=en-US&gl=US&ceid=US:en',
    zh: 'https://news.google.com/rss/search?q=紐倫堡+OR+巴伐利亞+聖誕市集+OR+德國+鐵路&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
  },
  munich: {
    en: 'https://news.google.com/rss/search?q=Munich+weather+OR+airport+OR+DB+train+OR+Christmas+market&hl=en-US&gl=US&ceid=US:en',
    zh: 'https://news.google.com/rss/search?q=慕尼黑+德國+天氣+OR+機場+OR+旅遊&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
  },
  dubai: {
    en: 'https://news.google.com/rss/search?q=Dubai+weather+OR+DXB+airport+OR+Emirates+travel+news&hl=en-US&gl=US&ceid=US:en',
    zh: 'https://news.google.com/rss/search?q=杜拜+旅遊+OR+阿聯酋航空+OR+天氣&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
  },
};

function classifyCategory(title: string): 'local' | 'transit' | 'travel' {
  const lower = title.toLowerCase();
  if (
    /train|rail|obb|öbb|db |deutsche bahn|flixbus|flight|airport|emirates|dxb|muc|metro|tram|strike|delay|snow|storm|warning|鐵路|火車|航班|機場|罷工|大雪|暴雪|警報|延誤|交通/.test(
      lower,
    )
  ) {
    return 'transit';
  }
  if (/christmas|market|tourism|travel|hotel|museum|聖誕|市集|旅遊|景點|攻略/.test(lower)) {
    return 'travel';
  }
  return 'local';
}

export function readCachedNews(): NewsDataset | null {
  try {
    const raw = localStorage.getItem(NEWS_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as NewsDataset;
  } catch {
    return null;
  }
}

export async function loadStaticNews(): Promise<NewsDataset | null> {
  try {
    const res = await fetch(`./data/news.json?t=${Math.floor(Date.now() / 600_000)}`);
    if (!res.ok) return readCachedNews();
    const dataset = (await res.json()) as NewsDataset;
    try {
      localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(dataset));
    } catch {
      // Ignore quota errors
    }
    return dataset;
  } catch {
    return readCachedNews();
  }
}

async function fetchRssViaProxy(rssUrl: string, lang: 'zh' | 'en'): Promise<NewsItem[]> {
  const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
  const res = await fetch(proxyUrl);
  if (!res.ok) return [];
  const json = await res.json();
  if (json?.status !== 'ok' || !Array.isArray(json.items)) return [];

  return json.items.slice(0, 6).map((item: Record<string, string>, idx: number) => {
    const rawTitle = (item.title ?? '').trim();
    const parts = rawTitle.split(' - ');
    const source = parts.length > 1 ? parts.pop()!.trim() : item.author || 'Google News';
    const title = parts.join(' - ') || rawTitle;
    return {
      id: `live-${lang}-${idx}-${title.slice(0, 20)}`,
      title,
      link: item.link || rssUrl,
      source,
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
      lang,
      category: classifyCategory(title),
    };
  });
}

/**
 * Live browser fallback refresh for a single city using public RSS-to-JSON proxy.
 */
export async function refreshCityNewsLive(cityId: CityId): Promise<NewsItem[]> {
  const q = LIVE_QUERIES[cityId];
  const [zhItems, enItems] = await Promise.all([
    fetchRssViaProxy(q.zh, 'zh').catch(() => []),
    fetchRssViaProxy(q.en, 'en').catch(() => []),
  ]);

  const combined = [...zhItems, ...enItems].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
  return combined;
}
