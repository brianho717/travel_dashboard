import type {
  CityId,
  CityTrafficData,
  DepartureEntry,
  TrafficAlert,
  TrafficDataset,
} from '../types';

const TRAFFIC_CACHE_KEY = 'td_traffic_dataset_v1';

const DB_DIRECT_EVA: Partial<Record<CityId, { eva: string; station: string; slug: string }>> = {
  nuremberg: { eva: '8000284', station: 'Nürnberg Hbf', slug: 'nuernberg-hbf' },
  munich: { eva: '8000261', station: 'München Hbf', slug: 'muenchen-hbf' },
};

export function readCachedTraffic(): TrafficDataset | null {
  try {
    const raw = localStorage.getItem(TRAFFIC_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as TrafficDataset;
  } catch {
    return null;
  }
}

function saveTrafficCache(dataset: TrafficDataset) {
  try {
    localStorage.setItem(TRAFFIC_CACHE_KEY, JSON.stringify(dataset));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadStaticTraffic(bypassCache = false): Promise<TrafficDataset | null> {
  try {
    const bust = bypassCache ? Date.now() : Math.floor(Date.now() / 300_000);
    const res = await fetch(`./data/traffic.json?t=${bust}`);
    if (!res.ok) return readCachedTraffic();
    const dataset = (await res.json()) as TrafficDataset;
    saveTrafficCache(dataset);
    return dataset;
  } catch {
    return readCachedTraffic();
  }
}

/**
 * Browser-direct live Deutsche Bahn IRIS query (CORS-enabled) for Nürnberg Hbf & München Hbf.
 * Pulls live train departures, platform changes, delays, and cancellations straight from DB.
 */
async function fetchLiveDbIrisInBrowser(
  eva: string,
  stationName: string,
  slug: string,
): Promise<{ departures: DepartureEntry[]; delayAlerts: TrafficAlert[] } | null> {
  try {
    const now = new Date();
    const fmt = (dt: Date) => {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Berlin',
        year: '2-digit',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hour12: false,
      }).formatToParts(dt);
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
      return { ymd: `${get('year')}${get('month')}${get('day')}`, hh: get('hour') };
    };

    const cur = fmt(now);
    const nxt = fmt(new Date(now.getTime() + 3600_000));

    const [p1, p2, fchg] = await Promise.all([
      fetch(`https://iris.noncd.db.de/iris-tts/timetable/plan/${eva}/${cur.ymd}/${cur.hh}`),
      fetch(`https://iris.noncd.db.de/iris-tts/timetable/plan/${eva}/${nxt.ymd}/${nxt.hh}`),
      fetch(`https://iris.noncd.db.de/iris-tts/timetable/fchg/${eva}`),
    ]);

    const parser = new DOMParser();
    const planDocs = [
      p1.ok ? parser.parseFromString(await p1.text(), 'application/xml') : null,
      p2.ok ? parser.parseFromString(await p2.text(), 'application/xml') : null,
    ].filter(Boolean) as Document[];

    const fchgDoc = fchg.ok ? parser.parseFromString(await fchg.text(), 'application/xml') : null;
    if (planDocs.length === 0) return null;

    const changes = new Map<string, { ct: string | null; cp: string | null; cs: string | null }>();
    if (fchgDoc) {
      for (const sEl of Array.from(fchgDoc.querySelectorAll('s'))) {
        const id = sEl.getAttribute('id');
        const dp = sEl.querySelector('dp');
        if (!id || !dp) continue;
        changes.set(id, {
          ct: dp.getAttribute('ct'),
          cp: dp.getAttribute('cp'),
          cs: dp.getAttribute('cs'),
        });
      }
    }

    const parseTs = (ts: string | null) => {
      if (!ts || ts.length !== 10) return null;
      const h = Number(ts.slice(6, 8));
      const m = Number(ts.slice(8, 10));
      return { hm: `${ts.slice(6, 8)}:${ts.slice(8, 10)}`, mins: h * 60 + m };
    };

    const berlinHm = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Berlin',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now);
    const [nowH, nowM] = berlinHm.split(':').map(Number);
    const nowMins = nowH * 60 + nowM;

    const rawList: (DepartureEntry & { _sort: number })[] = [];
    const delayAlerts: TrafficAlert[] = [];
    const seen = new Set<string>();

    for (const doc of planDocs) {
      for (const sEl of Array.from(doc.querySelectorAll('s'))) {
        const id = sEl.getAttribute('id');
        const tl = sEl.querySelector('tl');
        const dp = sEl.querySelector('dp');
        if (!id || !tl || !dp || seen.has(id)) continue;
        seen.add(id);

        const parsedPt = parseTs(dp.getAttribute('pt'));
        if (!parsedPt) continue;
        let rel = parsedPt.mins - nowMins;
        if (rel < -720) rel += 1440;
        if (rel < -10) continue;

        const cat = tl.getAttribute('c') || 'DB';
        const num = tl.getAttribute('n') || '';
        const lAttr = dp.getAttribute('l');
        const pp = dp.getAttribute('pp') || '—';
        const ppth = dp.getAttribute('ppth') || '';

        const ch = changes.get(id);
        let delayMin = 0;
        let status: DepartureEntry['status'] = 'on-time';
        const platform = ch?.cp || pp;

        if (ch?.cs === 'c') {
          status = 'cancelled';
        } else if (ch?.ct) {
          const parsedCt = parseTs(ch.ct);
          if (parsedCt) {
            let diff = parsedCt.mins - parsedPt.mins;
            if (diff < -720) diff += 1440;
            delayMin = Math.max(0, diff);
            if (delayMin >= 4) status = 'delayed';
          }
        }

        const line = lAttr
          ? lAttr.toUpperCase().startsWith(cat.toUpperCase())
            ? lAttr
            : `${cat} ${lAttr}`
          : `${cat} ${num}`.trim();
        const stops = ppth.split('|').filter(Boolean);
        const destination = stops.length > 0 ? stops[stops.length - 1] : stationName;

        rawList.push({
          id: `live-db-${id}`,
          time: parsedPt.hm,
          line,
          destination,
          platform,
          delayMin,
          status,
          operator: 'DB 德鐵實時直連',
          _sort: rel,
        });

        if (status === 'cancelled' || delayMin >= 15) {
          delayAlerts.push({
            id: `live-db-alert-${id}`,
            title:
              status === 'cancelled'
                ? `${line} 往 ${destination}（${parsedPt.hm}）班次取消`
                : `${line} 往 ${destination}（${parsedPt.hm}）預計延誤 +${delayMin} 分鐘`,
            summary: `車站：${stationName}｜月台：${platform}${ch?.cp && ch.cp !== pp ? `（原月台 ${pp} 變更）` : ''}`,
            lines: [line],
            severity: status === 'cancelled' ? 'high' : 'medium',
            mode: 'rail',
            source: 'DB 德鐵 IRIS 實時直連',
            updatedAt: now.toISOString(),
            link: `https://www.bahnhof.de/en/${slug}/departure`,
          });
        }
      }
    }

    rawList.sort((a, b) => a._sort - b._sort);
    return {
      departures: rawList.slice(0, 8).map(({ _sort: _ignored, ...rest }) => rest),
      delayAlerts: delayAlerts.slice(0, 4),
    };
  } catch {
    return null;
  }
}

export async function refreshCityTrafficLive(
  cityId: CityId,
  existingDataset: TrafficDataset | null,
): Promise<TrafficDataset | null> {
  const staticFresh = (await loadStaticTraffic(true)) ?? existingDataset;
  const dbCfg = DB_DIRECT_EVA[cityId];

  if (dbCfg && staticFresh?.cities?.[cityId]) {
    const liveDb = await fetchLiveDbIrisInBrowser(dbCfg.eva, dbCfg.station, dbCfg.slug);
    if (liveDb && liveDb.departures.length > 0) {
      const prevCity: CityTrafficData = staticFresh.cities[cityId];
      // Keep non-DB-IRIS city alerts (e.g. MVG / VAG / ÖBB) and prepend live DB delay alerts, deduplicated
      const nonDbAlerts = prevCity.alerts.filter((a) => !a.source.includes('DB 德鐵 IRIS'));
      const seenTitles = new Set<string>();
      const mergedAlerts = [...liveDb.delayAlerts, ...nonDbAlerts]
        .filter((a) => {
          const k = a.title.trim().toLowerCase();
          if (seenTitles.has(k)) return false;
          seenTitles.add(k);
          return true;
        })
        .slice(0, 9);

      const cancelled = liveDb.departures.filter((d) => d.status === 'cancelled').length;
      const delayed = liveDb.departures.filter((d) => d.status === 'delayed').length;
      const highAlerts = mergedAlerts.filter((a) => a.severity === 'high').length;
      const statusLevel: CityTrafficData['statusLevel'] =
        cancelled >= 2 || highAlerts >= 3
          ? 'disrupted'
          : cancelled >= 1 || delayed >= 2 || highAlerts >= 1
            ? 'caution'
            : 'normal';
      const statusLabelZh =
        statusLevel === 'disrupted'
          ? '多處延誤或班次異動'
          : statusLevel === 'caution'
            ? '部分施工或輕微延誤'
            : '整體運作大致順暢';

      const nowIso = new Date().toISOString();
      const updated: TrafficDataset = {
        ...staticFresh,
        cities: {
          ...staticFresh.cities,
          [cityId]: {
            ...prevCity,
            statusLevel,
            statusLabelZh,
            departures: liveDb.departures,
            alerts: mergedAlerts,
            sourceLabel: 'DB 德鐵實時直連更新',
            updatedAt: nowIso,
          },
        },
      };
      saveTrafficCache(updated);
      return updated;
    }
  }

  return staticFresh;
}
