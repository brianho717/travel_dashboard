#!/usr/bin/env node
/**
 * Fetches English + Traditional Chinese local news & transit/weather headlines
 * for all 7 cities in the Dec 9–20 travel dashboard and writes public/data/news.json.
 * Zero external dependencies — runs cleanly on Node 22+ in GitHub Actions.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '../public/data/news.json');

const CITY_FEEDS = {
  budapest: [
    {
      lang: 'zh',
      url: 'https://news.google.com/rss/search?q=%E5%B8%83%E9%81%94%E4%BD%A9%E6%96%AF+OR+%E5%8C%88%E7%89%99%E5%88%A9+%E6%97%85%E9%81%8A+OR+%E5%A4%A9%E6%B0%A3+OR+%E8%81%96%E8%AA%95&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
    },
    {
      lang: 'en',
      url: 'https://news.google.com/rss/search?q=Budapest+Hungary+news+OR+weather+OR+transit+OR+Christmas&hl=en-US&gl=US&ceid=US:en',
    },
    {
      lang: 'en',
      defaultSource: 'Daily News Hungary',
      url: 'https://dailynewshungary.com/feed/',
    },
  ],
  vienna: [
    {
      lang: 'zh',
      url: 'https://news.google.com/rss/search?q=%E7%B6%AD%E4%B9%9F%E7%B4%8D+%E5%A5%A7%E5%9C%B0%E5%88%A9+%E6%97%85%E9%81%8A+OR+%E5%A4%A9%E6%B0%A3+OR+%E8%81%96%E8%AA%95&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
    },
    {
      lang: 'en',
      url: 'https://news.google.com/rss/search?q=Vienna+Austria+news+OR+weather+OR+OBB+train+OR+Christmas+market&hl=en-US&gl=US&ceid=US:en',
    },
  ],
  hallstatt: [
    {
      lang: 'zh',
      url: 'https://news.google.com/rss/search?q=%E5%93%88%E7%88%BE%E6%96%BD%E5%A1%94%E7%89%B9+%E5%A5%A7%E5%9C%B0%E5%88%A9+%E6%97%85%E9%81%8A+OR+%E5%A4%A9%E6%B0%A3&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
    },
    {
      lang: 'en',
      url: 'https://news.google.com/rss/search?q=Hallstatt+OR+Salzkammergut+weather+OR+snow+OR+Austria+travel&hl=en-US&gl=US&ceid=US:en',
    },
  ],
  prague: [
    {
      lang: 'zh',
      url: 'https://news.google.com/rss/search?q=%E5%B8%83%E6%8B%89%E6%A0%BC+%E6%8D%B7%E5%85%8B+%E6%97%85%E9%81%8A+OR+%E5%A4%A9%E6%B0%A3+OR+%E8%81%96%E8%AA%95&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
    },
    {
      lang: 'en',
      url: 'https://news.google.com/rss/search?q=Prague+Czech+news+OR+weather+OR+transit+OR+Christmas+market&hl=en-US&gl=US&ceid=US:en',
    },
  ],
  nuremberg: [
    {
      lang: 'zh',
      url: 'https://news.google.com/rss/search?q=%E7%B4%90%E5%80%AB%E5%A0%A1+OR+%E5%BE%B7%E5%9C%8B+%E8%81%96%E8%AA%95%E5%B8%82%E9%9B%86+OR+%E5%BE%B7%E9%90%B5&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
    },
    {
      lang: 'en',
      url: 'https://news.google.com/rss/search?q=Nuremberg+Christkindlesmarkt+OR+Bavaria+DB+train+weather&hl=en-US&gl=US&ceid=US:en',
    },
  ],
  munich: [
    {
      lang: 'zh',
      url: 'https://news.google.com/rss/search?q=%E6%85%95%E5%B0%BC%E9%BB%91+%E5%BE%B7%E5%9C%8B+%E5%A4%A9%E6%B0%A3+OR+%E6%A9%9F%E5%A0%B4+OR+%E6%97%85%E9%81%8A&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
    },
    {
      lang: 'en',
      url: 'https://news.google.com/rss/search?q=Munich+weather+OR+airport+OR+DB+train+OR+Christmas+market&hl=en-US&gl=US&ceid=US:en',
    },
  ],
  dubai: [
    {
      lang: 'zh',
      url: 'https://news.google.com/rss/search?q=%E6%9D%9C%E6%8B%9C+%E6%97%85%E9%81%8A+OR+%E9%98%BF%E8%81%AF%E9%85%8B%E8%88%AA%E7%A9%BA+OR+%E5%A4%A9%E6%B0%A3&hl=zh-HK&gl=HK&ceid=HK:zh-Hant',
    },
    {
      lang: 'en',
      url: 'https://news.google.com/rss/search?q=Dubai+weather+OR+DXB+airport+OR+Emirates+travel+news&hl=en-US&gl=US&ceid=US:en',
    },
  ],
};

function decodeEntities(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, '')
    .trim();
}

function classifyCategory(title) {
  const lower = title.toLowerCase();
  if (
    /train|rail|obb|öbb|db |deutsche bahn|flixbus|flight|airport|emirates|dxb|muc|metro|tram|strike|delay|snow|storm|warning|freezing|police|鐵路|火車|航班|機場|罷工|大雪|暴雪|警報|延誤|交通/.test(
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

function parseRssXml(xml, lang, defaultSource) {
  const items = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  for (const block of itemMatches.slice(0, 8)) {
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const pubMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    if (!titleMatch || !linkMatch) continue;

    let rawTitle = decodeEntities(titleMatch[1]);
    let source = sourceMatch ? decodeEntities(sourceMatch[1]) : defaultSource || '';
    if (source && rawTitle.endsWith(` - ${source}`)) {
      rawTitle = rawTitle.slice(0, -(source.length + 3)).trim();
    } else if (!source && rawTitle.includes(' - ')) {
      const parts = rawTitle.split(' - ');
      source = parts.pop().trim();
      rawTitle = parts.join(' - ').trim();
    }
    if (!source) source = lang === 'zh' ? 'Google 新聞' : 'Local News';

    const link = decodeEntities(linkMatch[1]);
    const pubDate = pubMatch ? new Date(decodeEntities(pubMatch[1])) : new Date();
    const publishedAt = Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString();

    const hash = crypto
      .createHash('sha1')
      .update(`${lang}:${rawTitle}:${link}`)
      .digest('base64url')
      .slice(0, 14);

    items.push({
      id: `${lang}-${hash}`,
      title: rawTitle,
      link,
      source,
      publishedAt,
      lang,
      category: classifyCategory(rawTitle),
    });
  }
  return items;
}

async function fetchFeed(feed) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TravelDashboardNewsBot/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRssXml(xml, feed.lang, feed.defaultSource);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  let existing = null;
  try {
    const raw = await fs.readFile(OUT_FILE, 'utf8');
    existing = JSON.parse(raw);
  } catch {
    existing = null;
  }

  const cities = {};
  let totalFetched = 0;

  for (const [cityId, feeds] of Object.entries(CITY_FEEDS)) {
    const results = await Promise.all(feeds.map((f) => fetchFeed(f)));
    const seen = new Set();
    const zhList = [];
    const enList = [];

    for (const list of results) {
      for (const item of list) {
        const key = item.title.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        if (item.lang === 'zh') zhList.push(item);
        else enList.push(item);
      }
    }

    const byDate = (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    zhList.sort(byDate);
    enList.sort(byDate);

    // Keep up to 6 Traditional Chinese + 6 English headlines per city, sorted by recency
    const top = [...zhList.slice(0, 6), ...enList.slice(0, 6)].sort(byDate);
    totalFetched += top.length;

    if (top.length > 0) {
      cities[cityId] = top;
    } else if (existing?.cities?.[cityId]) {
      cities[cityId] = existing.cities[cityId];
    } else {
      cities[cityId] = [];
    }
  }

  const output = {
    updatedAt: new Date().toISOString(),
    source: totalFetched > 0 ? 'github-actions' : existing?.source ?? 'fallback',
    cities,
  };

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(output, null, 2), 'utf8');
  console.log(`Updated ${OUT_FILE} with ${totalFetched} fresh headlines across ${Object.keys(cities).length} cities.`);
}

main().catch((err) => {
  console.error('News fetch failed:', err);
  process.exit(0); // Never fail a GitHub Pages deploy because an RSS feed blipped
});
