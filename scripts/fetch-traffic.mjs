#!/usr/bin/env node
/**
 * Fetches live local transit disruptions, real-time rail departures & delays,
 * and airport/road traffic alerts for all 7 stops (Budapest, Vienna, Hallstatt,
 * Prague, Nuremberg, Munich, Dubai) and writes public/data/traffic.json.
 * Zero external dependencies — runs on Node 22+ locally and in GitHub Actions.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '../public/data/traffic.json');

function makeId(seed) {
  return crypto.createHash('sha1').update(seed).digest('base64url').slice(0, 12);
}

function stripHtml(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWithTimeout(url, timeoutMs = 10_000) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WinterTravelTrafficBot/1.0)',
        Accept: 'application/json, application/xml, text/xml, text/plain, */*',
      },
    });
    if (!res.ok) return null;
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/**
 * Parse ÖBB Scotty live station departure board (tickerDataOnly JS object format).
 */
async function fetchOebbDepartures(evaId, fallbackStation, useTrainFilter = true) {
  const filterParam = useTrainFilter ? '&productsFilter=1111110000' : '';
  const url = `https://fahrplan.oebb.at/bin/stboard.exe/en?L=vs_scotty&evaId=${evaId}&boardType=dep${filterParam}&maxJourneys=10&start=yes&outputMode=tickerDataOnly`;
  const res = await fetchWithTimeout(url);
  if (!res) return { stationName: fallbackStation, departures: [] };
  const text = await res.text();
  if (useTrainFilter && !/'j1'\s*:/.test(text)) {
    return fetchOebbDepartures(evaId, fallbackStation, false);
  }

  const stationMatch = text.match(/'stationName'\s*:\s*'([^']*)'/);
  const stationName = stationMatch ? stripHtml(stationMatch[1]) : fallbackStation;

  const departures = [];
  // Extract journey entries: 'j1':{'ti':'18:10','pr':'RJX 68','st':'Wien Hbf','tr':'7',...}
  const journeyRegex = /'j\d+'\s*:\s*\{([\s\S]*?)\}(?=\s*,\s*'j\d+'|\s*\}\s*\})/g;
  let match;
  while ((match = journeyRegex.exec(text)) !== null) {
    const body = match[1];
    const getField = (key) => {
      const m = body.match(new RegExp(`'${key}'\\s*:\\s*'([^']*)'`));
      return m ? stripHtml(m[1]) : '';
    };
    const time = getField('ti');
    const line = getField('pr') || getField('da') || 'Train';
    const destination = getField('st');
    const platform = getField('tr');
    const rtRaw = body.match(/'rt'\s*:\s*\{([\s\S]*?)\}/);
    let delayMin = 0;
    let status = 'on-time';
    if (rtRaw) {
      const rtBody = rtRaw[1];
      const statusM = rtBody.match(/'status'\s*:\s*'([^']*)'/);
      const dlM = rtBody.match(/'dlm'\s*:\s*'([^']*)'/);
      const dltM = rtBody.match(/'dlt'\s*:\s*'([^']*)'/);
      if (statusM && /cancel|ausfall/i.test(statusM[1])) {
        status = 'cancelled';
      } else if (dlM && Number.isFinite(Number(dlM[1]))) {
        delayMin = Number(dlM[1]);
        if (delayMin >= 4) status = 'delayed';
      } else if (dltM && time) {
        const [h1, m1] = time.split(':').map(Number);
        const [h2, m2] = dltM[1].split(':').map(Number);
        if (Number.isFinite(h1) && Number.isFinite(h2)) {
          let diff = h2 * 60 + m2 - (h1 * 60 + m1);
          if (diff < -720) diff += 1440;
          delayMin = Math.max(0, diff);
          if (delayMin >= 4) status = 'delayed';
        }
      }
    }

    if (time && destination) {
      departures.push({
        id: makeId(`${evaId}-${time}-${line}-${destination}`),
        time,
        line: line.replace(/\s+/g, ' '),
        destination,
        platform: platform || '—',
        delayMin,
        status,
        operator: 'ÖBB / European Rail',
      });
    }
  }
  return { stationName, departures: departures.slice(0, 8) };
}

/**
 * Parse DB IRIS live plan + fchg (real-time changes) for Nürnberg Hbf (8000284) & München Hbf (8000261).
 */
async function fetchDbIrisDepartures(evaId, fallbackStation) {
  // Format current Berlin date YYMMDD and HH
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const yy = parts.find((p) => p.type === 'year')?.value ?? '26';
  const mm = parts.find((p) => p.type === 'month')?.value ?? '12';
  const dd = parts.find((p) => p.type === 'day')?.value ?? '06';
  const hh = parts.find((p) => p.type === 'hour')?.value ?? '12';

  const nextHourDate = new Date(now.getTime() + 3600_000);
  const partsNext = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(nextHourDate);
  const yy2 = partsNext.find((p) => p.type === 'year')?.value ?? yy;
  const mm2 = partsNext.find((p) => p.type === 'month')?.value ?? mm;
  const dd2 = partsNext.find((p) => p.type === 'day')?.value ?? dd;
  const hh2 = partsNext.find((p) => p.type === 'hour')?.value ?? hh;

  const [plan1Res, plan2Res, fchgRes] = await Promise.all([
    fetchWithTimeout(`https://iris.noncd.db.de/iris-tts/timetable/plan/${evaId}/${yy}${mm}${dd}/${hh}`),
    fetchWithTimeout(`https://iris.noncd.db.de/iris-tts/timetable/plan/${evaId}/${yy2}${mm2}${dd2}/${hh2}`),
    fetchWithTimeout(`https://iris.noncd.db.de/iris-tts/timetable/fchg/${evaId}`),
  ]);

  const planXml = ((plan1Res ? await plan1Res.text() : '') + '\n' + (plan2Res ? await plan2Res.text() : '')).trim();
  const fchgXml = fchgRes ? await fchgRes.text() : '';
  if (!planXml) return { stationName: fallbackStation, departures: [], delayAlerts: [] };

  // Build real-time change lookup from fchg XML
  const changes = new Map();
  const fchgBlocks = fchgXml.match(/<s\s+id="[^"]+"[\s\S]*?<\/s>/g) || [];
  for (const blk of fchgBlocks) {
    const idM = blk.match(/id="([^"]+)"/);
    if (!idM) continue;
    const dpM = blk.match(/<dp\b([^>]*)\/?>/);
    if (!dpM) continue;
    const attrs = dpM[1];
    const ctM = attrs.match(/\bct="(\d{10})"/);
    const cpM = attrs.match(/\bcp="([^"]+)"/);
    const csM = attrs.match(/\bcs="([^"]+)"/);
    changes.set(idM[1], {
      ct: ctM ? ctM[1] : null,
      cp: cpM ? cpM[1] : null,
      cs: csM ? csM[1] : null,
    });
  }

  const parseDbTs = (ts) => {
    if (!ts || ts.length !== 10) return null;
    const h = Number(ts.slice(6, 8));
    const m = Number(ts.slice(8, 10));
    return { hm: `${ts.slice(6, 8)}:${ts.slice(8, 10)}`, mins: h * 60 + m };
  };

  const berlinNow = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  const [nowH, nowM] = berlinNow.split(':').map(Number);
  const nowTotalMins = nowH * 60 + nowM;

  const departures = [];
  const delayAlerts = [];
  const planBlocks = planXml.match(/<s\s+id="[^"]+"[\s\S]*?<\/s>/g) || [];

  for (const blk of planBlocks) {
    const idM = blk.match(/id="([^"]+)"/);
    const tlM = blk.match(/<tl\b([^>]*)\/?>/);
    const dpM = blk.match(/<dp\b([^>]*)\/?>/);
    if (!idM || !tlM || !dpM) continue;

    const tlAttrs = tlM[1];
    const dpAttrs = dpM[1];
    const cat = tlAttrs.match(/\bc="([^"]+)"/)?.[1] ?? 'DB';
    const num = tlAttrs.match(/\bn="([^"]+)"/)?.[1] ?? '';
    const lineAttr = dpAttrs.match(/\bl="([^"]+)"/)?.[1];
    const pt = dpAttrs.match(/\bpt="(\d{10})"/)?.[1];
    const pp = dpAttrs.match(/\bpp="([^"]+)"/)?.[1] ?? '—';
    const ppth = dpAttrs.match(/\bppth="([^"]+)"/)?.[1] ?? '';

    const parsedPt = parseDbTs(pt);
    if (!parsedPt) continue;
    // Skip departures more than 10 min in the past
    let rel = parsedPt.mins - nowTotalMins;
    if (rel < -720) rel += 1440;
    if (rel < -10) continue;

    const ch = changes.get(idM[1]);
    let delayMin = 0;
    let status = 'on-time';
    let platform = ch?.cp || pp;

    if (ch?.cs === 'c') {
      status = 'cancelled';
    } else if (ch?.ct) {
      const parsedCt = parseDbTs(ch.ct);
      if (parsedCt) {
        let diff = parsedCt.mins - parsedPt.mins;
        if (diff < -720) diff += 1440;
        delayMin = Math.max(0, diff);
        if (delayMin >= 4) status = 'delayed';
      }
    }

    const line = lineAttr
      ? lineAttr.toUpperCase().startsWith(cat.toUpperCase())
        ? lineAttr
        : `${cat} ${lineAttr}`
      : `${cat} ${num}`.trim();
    const stops = ppth.split('|').filter(Boolean);
    const destination = stops.length > 0 ? stops[stops.length - 1] : fallbackStation;

    departures.push({
      id: makeId(`${evaId}-${idM[1]}`),
      time: parsedPt.hm,
      line,
      destination,
      platform,
      delayMin,
      status,
      operator: 'DB 德鐵實時',
      _sort: rel,
    });

    if (status === 'cancelled' || delayMin >= 15) {
      delayAlerts.push({
        id: makeId(`db-alert-${evaId}-${idM[1]}`),
        title:
          status === 'cancelled'
            ? `${line} 往 ${destination}（${parsedPt.hm}）班次取消`
            : `${line} 往 ${destination}（${parsedPt.hm}）預計延誤 +${delayMin} 分鐘`,
        summary: `車站：${fallbackStation}｜月台：${platform}${ch?.cp && ch.cp !== pp ? `（原月台 ${pp} 變更）` : ''}`,
        lines: [line],
        severity: status === 'cancelled' ? 'high' : 'medium',
        mode: 'rail',
        source: 'DB 德鐵 IRIS 實時系統',
        updatedAt: now.toISOString(),
        link: `https://www.bahnhof.de/en/${evaId === '8000284' ? 'nuernberg-hbf' : 'muenchen-hbf'}/departure`,
      });
    }
  }

  departures.sort((a, b) => a._sort - b._sort);
  const cleanDeps = departures.slice(0, 8).map(({ _sort, ...rest }) => rest);
  return { stationName: fallbackStation, departures: cleanDeps, delayAlerts: delayAlerts.slice(0, 4) };
}

/**
 * Official Wiener Linien live U-Bahn / Tram / Bus disruption feed.
 */
async function fetchWienerLinienAlerts() {
  const res = await fetchWithTimeout('https://www.wienerlinien.at/ogd_realtime/trafficInfoList');
  if (!res) return [];
  try {
    const json = await res.json();
    const infos = json?.data?.trafficInfos ?? [];
    // Prefer real transit disruptions (category !== 1, where 1 = elevator outages)
    const transitOnly = infos.filter((i) => i.refTrafficInfoCategoryId !== 1);
    const chosen = transitOnly.length > 0 ? transitOnly : infos.slice(0, 4);

    return chosen.slice(0, 8).map((item) => {
      const lines = Array.isArray(item.relatedLines) ? item.relatedLines.slice(0, 5) : [];
      const isShort = item.refTrafficInfoCategoryId === 3;
      const isElevator = item.refTrafficInfoCategoryId === 1;
      return {
        id: makeId(`wl-${item.name || item.title}`),
        title: stripHtml(item.title || 'Wiener Linien 交通通告'),
        summary: stripHtml(item.description || '').slice(0, 220),
        lines: lines.length > 0 ? lines : [isElevator ? '升降機維修' : '市內交通'],
        severity: isShort ? 'high' : isElevator ? 'low' : 'medium',
        mode: 'metro',
        source: 'Wiener Linien 官方實時',
        updatedAt: item.time?.start || new Date().toISOString(),
        link: 'https://www.wienerlinien.at/web/wl-en',
      };
    });
  } catch {
    return [];
  }
}

/**
 * Official MVG Munich live U-Bahn / S-Bahn (S1/S8 Airport!) / Tram / Bus disruptions.
 */
async function fetchMvgMunichAlerts() {
  const res = await fetchWithTimeout('https://www.mvg.de/api/bgw-pt/v3/messages');
  if (!res) return [];
  try {
    const list = await res.json();
    if (!Array.isArray(list)) return [];

    // Prioritize active INCIDENTs and airport S1/S8 + central U-Bahn lines
    const scored = list.map((msg) => {
      const lines = (msg.lines || []).map((l) => l.label).filter(Boolean);
      const isAirport = lines.some((l) => l === 'S1' || l === 'S8');
      const isIncident = msg.type === 'INCIDENT';
      const isUbahn = lines.some((l) => /^U\d/.test(l));
      const score = (isIncident ? 10 : 0) + (isAirport ? 6 : 0) + (isUbahn ? 3 : 0);
      return { msg, lines, score, isIncident, isAirport };
    });

    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, 8).map(({ msg, lines, isIncident, isAirport }) => ({
      id: makeId(`mvg-${msg.title}-${lines.join(',')}`),
      title: stripHtml(msg.title || 'MVG 慕尼黑交通異動'),
      summary: stripHtml(msg.description || '').slice(0, 220),
      lines: lines.slice(0, 5),
      severity: isIncident || isAirport ? 'high' : 'medium',
      mode: lines.some((l) => /^S\d/.test(l)) ? 'rail' : 'metro',
      source: isAirport ? 'MVG 實時（含機場線 S1/S8）' : 'MVG 慕尼黑官方實時',
      updatedAt: msg.publication ? new Date(msg.publication).toISOString() : new Date().toISOString(),
      link: 'https://www.mvg.de/verbindungen.html',
    }));
  } catch {
    return [];
  }
}

/**
 * Official ÖBB Traffic Information RSS (English) — covers Austria + Budapest/Prague/Germany rail corridors.
 */
async function fetchOebbRssAlerts() {
  const res = await fetchWithTimeout('https://fahrplan.oebb.at/bin/help.exe/en?tpl=rss_feed');
  if (!res) return [];
  const xml = await res.text();
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  const parsed = [];
  for (const blk of blocks) {
    const titleM = blk.match(/<title>([\s\S]*?)<\/title>/i);
    const descM = blk.match(/<description>([\s\S]*?)<\/description>/i);
    const linkM = blk.match(/<link>([\s\S]*?)<\/link>/i);
    const pubM = blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    if (!titleM) continue;
    const title = stripHtml(titleM[1]);
    const summary = stripHtml(descM ? descM[1] : '').slice(0, 220);
    const link = linkM ? stripHtml(linkM[1]) : 'https://fahrplan.oebb.at/webapp/';
    const pubDate = pubM ? new Date(stripHtml(pubM[1])) : new Date();
    parsed.push({
      id: makeId(`oebb-${title}`),
      title,
      summary,
      lines: ['ÖBB 奧地利國鐵'],
      severity: /cancel|closed|interrupt|suspend|bus replacement|storm|snow/i.test(`${title} ${summary}`)
        ? 'high'
        : 'medium',
      mode: 'rail',
      source: 'ÖBB 官方鐵路通告 (EN)',
      updatedAt: Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString(),
      link,
    });
  }
  return parsed;
}

/**
 * Official PID Prague Integrated Transport RSS (English).
 */
async function fetchPidPragueAlerts() {
  const res = await fetchWithTimeout('https://pid.cz/en/feed/');
  if (!res) return [];
  const xml = await res.text();
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  return blocks.slice(0, 7).map((blk) => {
    const titleM = blk.match(/<title>([\s\S]*?)<\/title>/i);
    const descM = blk.match(/<description>([\s\S]*?)<\/description>/i);
    const linkM = blk.match(/<link>([\s\S]*?)<\/link>/i);
    const pubM = blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const title = stripHtml(titleM ? titleM[1] : 'PID Prague Service Notice');
    const summary = stripHtml(descM ? descM[1] : '').slice(0, 220);
    const pubDate = pubM ? new Date(stripHtml(pubM[1])) : new Date();
    const isUrgent = /closure|disrupt|divert|restrict|cancel|strike|snow/i.test(`${title} ${summary}`);
    return {
      id: makeId(`pid-${title}`),
      title,
      summary,
      lines: ['PID 布拉格交通'],
      severity: isUrgent ? 'medium' : 'low',
      mode: 'metro',
      source: 'PID 布拉格官方交通局',
      updatedAt: Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString(),
      link: linkM ? stripHtml(linkM[1]) : 'https://pid.cz/en/',
    };
  });
}

/**
 * Official VAG / VGN Nuremberg U-Bahn & Tram live departures at Nürnberg Hbf.
 */
async function fetchVagNurembergSummary() {
  const res = await fetchWithTimeout('https://start.vag.de/dm/api/v1/abfahrten/VGN/510');
  if (!res) return [];
  try {
    const json = await res.json();
    const deps = json?.Abfahrten ?? [];
    const delayed = deps.filter((d) => {
      const soll = new Date(d.AbfahrtszeitSoll).getTime();
      const ist = new Date(d.AbfahrtszeitIst).getTime();
      return Number.isFinite(soll) && Number.isFinite(ist) && ist - soll >= 4 * 60_000;
    });
    if (delayed.length === 0) {
      return [
        {
          id: makeId('vag-ok'),
          title: '紐倫堡市內 U-Bahn / 電車（Nürnberg Hbf）目前大致正常運作',
          summary: `即時監測 ${deps.length} 班由中央車站開出的市內列車與電車，均於 4 分鐘誤差內準點發車。`,
          lines: ['U1', 'U2', 'U3', 'VAG'],
          severity: 'low',
          mode: 'metro',
          source: 'VAG / VGN 紐倫堡官方實時',
          updatedAt: new Date().toISOString(),
          link: 'https://www.vgn.de/en/',
        },
      ];
    }
    return delayed.slice(0, 3).map((d) => {
      const mins = Math.round(
        (new Date(d.AbfahrtszeitIst).getTime() - new Date(d.AbfahrtszeitSoll).getTime()) / 60_000,
      );
      return {
        id: makeId(`vag-${d.Fahrtnummer}`),
        title: `紐倫堡 ${d.Linienname} 往 ${d.Richtungstext} 預計延誤 +${mins} 分鐘`,
        summary: `VAG 中央車站即時發車監測（原定 ${String(d.AbfahrtszeitSoll).slice(11, 16)}）。`,
        lines: [d.Linienname || 'VAG'],
        severity: mins >= 10 ? 'high' : 'medium',
        mode: 'metro',
        source: 'VAG / VGN 紐倫堡官方實時',
        updatedAt: new Date().toISOString(),
        link: 'https://www.vgn.de/en/',
      };
    });
  } catch {
    return [];
  }
}

/**
 * Targeted real-time transit / airport / traffic alert RSS fallback (specifically for Budapest BKK/MÁV & Dubai RTA/DXB).
 */
async function fetchTargetedTrafficRss(queryUrl, defaultLine, mode, sourcePrefix) {
  const res = await fetchWithTimeout(queryUrl);
  if (!res) return [];
  const xml = await res.text();
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  return blocks.slice(0, 5).map((blk) => {
    const titleM = blk.match(/<title>([\s\S]*?)<\/title>/i);
    const linkM = blk.match(/<link>([\s\S]*?)<\/link>/i);
    const pubM = blk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceM = blk.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    let title = stripHtml(titleM ? titleM[1] : '');
    const src = sourceM ? stripHtml(sourceM[1]) : sourcePrefix;
    if (src && title.endsWith(` - ${src}`)) {
      title = title.slice(0, -(src.length + 3)).trim();
    }
    const pubDate = pubM ? new Date(stripHtml(pubM[1])) : new Date();
    const isUrgent = /delay|cancel|closure|disrupt|strike|accident|traffic|congestion|flood|snow|fog|延誤|取消|停駛|封路|事故|塞車/.test(
      title.toLowerCase(),
    );
    return {
      id: makeId(`rss-${defaultLine}-${title}`),
      title,
      summary: `即時交通動態來源：${src}`,
      lines: [defaultLine],
      severity: isUrgent ? 'medium' : 'low',
      mode,
      source: src,
      updatedAt: Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString(),
      link: linkM ? stripHtml(linkM[1]) : 'https://www.google.com/maps',
    };
  });
}

function computeStatus(departures, alerts) {
  const cancelledCount = departures.filter((d) => d.status === 'cancelled').length;
  const delayedCount = departures.filter((d) => d.status === 'delayed').length;
  const highAlerts = alerts.filter((a) => a.severity === 'high').length;

  if (cancelledCount >= 2 || highAlerts >= 3) {
    return { level: 'disrupted', labelZh: '多處延誤或班次異動' };
  }
  if (cancelledCount >= 1 || delayedCount >= 2 || highAlerts >= 1 || alerts.some((a) => a.severity === 'medium')) {
    return { level: 'caution', labelZh: '部分施工或輕微延誤' };
  }
  return { level: 'normal', labelZh: '整體運作大致順暢' };
}

async function main() {
  const [
    oebbAll,
    wlAlerts,
    mvgAlerts,
    pidAlerts,
    vagAlerts,
    depBudapest,
    depVienna,
    depHallstatt,
    depPrague,
    depNuremberg,
    depMunich,
    budapestTrafficRss,
    dubaiTrafficRss,
  ] = await Promise.all([
    fetchOebbRssAlerts(),
    fetchWienerLinienAlerts(),
    fetchMvgMunichAlerts(),
    fetchPidPragueAlerts(),
    fetchVagNurembergSummary(),
    fetchOebbDepartures('005500003', 'Budapest-Keleti'),
    fetchOebbDepartures('8103000', 'Wien Hbf'),
    fetchOebbDepartures('001240735', 'Hallstatt Bahnhof'),
    fetchOebbDepartures('5400014', 'Praha hl.n.'),
    fetchDbIrisDepartures('8000284', 'Nürnberg Hbf'),
    fetchDbIrisDepartures('8000261', 'München Hbf'),
    fetchTargetedTrafficRss(
      'https://news.google.com/rss/search?q=Budapest+BKK+OR+MAV+train+OR+metro+OR+traffic+OR+airport+delay&hl=en-US&gl=US&ceid=US:en',
      'BKK / MÁV',
      'metro',
      '布達佩斯交通動態',
    ),
    fetchTargetedTrafficRss(
      'https://news.google.com/rss/search?q=Dubai+RTA+traffic+OR+metro+OR+DXB+airport+OR+Emirates+flights+delay&hl=en-US&gl=US&ceid=US:en',
      'RTA / DXB',
      'airport',
      '杜拜交通及機場動態',
    ),
  ]);

  // Filter ÖBB RSS alerts by corridor relevance
  const filterOebb = (regex, limit = 4) =>
    oebbAll.filter((a) => regex.test(`${a.title} ${a.summary}`)).slice(0, limit);

  const budapestAlerts = [
    ...filterOebb(/budapest|hungary|hegyeshalom|györ|győr|keleti/i, 3),
    ...budapestTrafficRss,
  ].slice(0, 8);

  const viennaAlerts = [
    ...wlAlerts.slice(0, 5),
    ...filterOebb(/wien|vienna|weststrecke|semmering|peak travel/i, 4),
  ].slice(0, 9);

  const hallstattAlerts = [
    ...filterOebb(/hallstatt|salzkammergut|attnang|stainach|bad ischl|oberösterreich|upper austria|linz/i, 5),
    ...oebbAll.slice(0, 2),
  ]
    .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx)
    .slice(0, 6);

  const pragueAlerts = [
    ...pidAlerts.slice(0, 5),
    ...filterOebb(/praha|prague|czech|břeclav|breclav|brno/i, 3),
  ].slice(0, 8);

  const nurembergAlerts = [
    ...depNuremberg.delayAlerts,
    ...vagAlerts,
    ...filterOebb(/nürnberg|nuremberg|bayern|bavaria|passau|regensburg|germany/i, 3),
  ].slice(0, 8);

  const munichAlerts = [
    ...depMunich.delayAlerts,
    ...mvgAlerts.slice(0, 6),
    ...filterOebb(/münchen|munich|salzburg|rosenheim|kufstein/i, 2),
  ].slice(0, 9);

  const dubaiAlerts = dubaiTrafficRss.slice(0, 7);

  const dedupeAlerts = (list) => {
    const seen = new Set();
    return list.filter((item) => {
      const key = item.title.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const buildCity = (stationName, departures, alerts, liveFeedNote) => {
    const uniqueAlerts = dedupeAlerts(alerts);
    const status = computeStatus(departures, uniqueAlerts);
    return {
      statusLevel: status.level,
      statusLabelZh: status.labelZh,
      liveFeedNote,
      stationName,
      departures,
      alerts: uniqueAlerts,
    };
  };

  const dataset = {
    updatedAt: new Date().toISOString(),
    source: 'official-transit-sync',
    cities: {
      budapest: buildCity(
        depBudapest.stationName,
        depBudapest.departures,
        budapestAlerts,
        'ÖBB 跨國鐵路實時看板（Budapest-Keleti）＋ BKK／MÁV 交通動態',
      ),
      vienna: buildCity(
        depVienna.stationName,
        depVienna.departures,
        viennaAlerts,
        'Wiener Linien 官方實時異常 ＋ ÖBB 維也納中央車站實時看板',
      ),
      hallstatt: buildCity(
        depHallstatt.stationName,
        depHallstatt.departures,
        hallstattAlerts,
        'ÖBB 哈爾施塔特站實時班次 ＋ 薩爾茨卡默古特山區鐵路通告',
      ),
      prague: buildCity(
        depPrague.stationName,
        depPrague.departures,
        pragueAlerts,
        'PID 布拉格官方交通局實時通告 ＋ Praha hl.n. 鐵路實時看板',
      ),
      nuremberg: buildCity(
        depNuremberg.stationName,
        depNuremberg.departures,
        nurembergAlerts,
        'DB 德鐵 IRIS 實時看板（Nürnberg Hbf）＋ VAG 市內捷運即時監測',
      ),
      munich: buildCity(
        depMunich.stationName,
        depMunich.departures,
        munichAlerts,
        'MVG 官方 S-Bahn／U-Bahn 異常（含機場線 S1/S8）＋ DB 德鐵實時看板',
      ),
      dubai: buildCity(
        'DXB 杜拜國際機場 Terminal 3 / Dubai Metro',
        [],
        dubaiAlerts,
        'DXB 機場航班動態 ＋ RTA 杜拜地鐵與主要幹道即時交通',
      ),
    },
  };

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(dataset, null, 2), 'utf8');

  const summaryCounts = Object.entries(dataset.cities)
    .map(([k, v]) => `${k}(deps:${v.departures.length},alerts:${v.alerts.length})`)
    .join(', ');
  console.log(`Updated ${OUT_FILE}: ${summaryCounts}`);
}

main().catch((err) => {
  console.error('Traffic fetch failed:', err);
  process.exit(0);
});
