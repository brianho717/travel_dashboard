import type { CityConfig, CityId, LocalCurrency, TransportLeg } from '../types';

export const TRIP_YEAR = 2026;

export const CURRENCY_META: Record<
  LocalCurrency,
  { code: LocalCurrency; nameZh: string; symbol: string; decimals: number }
> = {
  HUF: { code: 'HUF', nameZh: '匈牙利福林', symbol: 'Ft', decimals: 0 },
  EUR: { code: 'EUR', nameZh: '歐元', symbol: '€', decimals: 2 },
  CZK: { code: 'CZK', nameZh: '捷克克朗', symbol: 'Kč', decimals: 0 },
  AED: { code: 'AED', nameZh: '阿聯酋迪拉姆', symbol: 'DH', decimals: 2 },
};

export const CITIES: CityConfig[] = [
  {
    id: 'budapest',
    nameZh: '布達佩斯',
    nameEn: 'Budapest',
    countryZh: '匈牙利',
    countryEn: 'Hungary',
    lat: 47.4979,
    lon: 19.0402,
    timezone: 'Europe/Budapest',
    tzShort: 'CET',
    hkDiffHours: -7,
    currency: 'HUF',
    currencyNameZh: '匈牙利福林',
    currencySymbol: 'Ft',
    quickAmounts: [
      { amount: 1500, label: '熱紅酒 / 咖啡' },
      { amount: 3500, label: '市集小食' },
      { amount: 8500, label: '餐廳正餐' },
      { amount: 15000, label: '溫泉 / 門票' },
    ],
    defaultStays: [{ start: `${TRIP_YEAR}-12-09`, end: `${TRIP_YEAR}-12-11`, label: '12/9 – 12/11' }],
    cheatSheet: {
      stationName: 'Budapest-Keleti（東站）/ BUD 機場 100E 巴士',
      transitApp: 'BudapestGO（支援購買 24h / 72h 交通券與 100E 機場直達票）',
      transitTip: '乘搭 100E 機場巴士直達市中心 Deák Ferenc tér；地鐵及電車上車前必須在 BudapestGO 掃碼驗證。',
      paymentTip: '幾乎全城支援感應式信用卡／Apple Pay。刷卡請務必選「HUF」當地貨幣結算，避免動態貨幣轉換 (DCC) 高匯差。',
      tippingTip: '多數餐廳帳單已含 10–15% 服務費（Szervizdíj），結帳前先留意收據，毋須重複給小費。',
      christmasMarket: {
        name: '聖伊什特萬聖殿 & 弗洛斯馬提廣場聖誕市集',
        hours: '每日約 11:00–21:00（週五六延至 22:00）',
        highlight: '聖殿外牆每日傍晚整點有 3D 光雕投影，市集攤位多已強制支援刷卡。',
      },
      emergency: { police: '112', medical: '112 / 104', hkHotline: '+852 1868' },
    },
    quickLinks: [
      { label: '布達佩斯 繁中旅遊新聞', url: 'https://news.google.com/search?q=布達佩斯+旅遊+OR+天氣&hl=zh-HK&gl=HK&ceid=HK:zh-Hant', tag: 'news-zh' },
      { label: 'Daily News Hungary (EN)', url: 'https://dailynewshungary.com/', tag: 'news-en' },
      { label: 'BKK 即時交通異動', url: 'https://bkk.hu/en/bkk-info/', tag: 'transit' },
      { label: 'HungaroMet 天氣警報', url: 'https://www.met.hu/en/idojaras/', tag: 'weather' },
    ],
    starterTodos: [
      '購買 100E 機場巴士或 BudapestGO 48/72 小時票',
      '12/11 提早到 Budapest-Keleti 確認 ÖBB RJX 68 月台',
      '預約塞切尼溫泉或國會大廈門票（帶泳衣拖鞋）',
    ],
  },
  {
    id: 'vienna',
    nameZh: '維也納',
    nameEn: 'Vienna',
    countryZh: '奧地利',
    countryEn: 'Austria',
    lat: 48.2082,
    lon: 16.3738,
    timezone: 'Europe/Vienna',
    tzShort: 'CET',
    hkDiffHours: -7,
    currency: 'EUR',
    currencyNameZh: '歐元',
    currencySymbol: '€',
    quickAmounts: [
      { amount: 5, label: '熱紅酒 (杯按金另計)' },
      { amount: 12, label: '市集小食 / 咖啡館' },
      { amount: 25, label: '維也納炸豬排正餐' },
      { amount: 50, label: '皇宮門票 / 手信' },
    ],
    defaultStays: [{ start: `${TRIP_YEAR}-12-11`, end: `${TRIP_YEAR}-12-13`, label: '12/11 – 12/13' }],
    cheatSheet: {
      stationName: 'Wien Hbf（維也納中央車站）',
      transitApp: 'WienMobil（地鐵 U-Bahn / 電車電子票）& ÖBB Scotty',
      transitTip: '24/48 小時維也納交通票覆蓋所有 U-Bahn、電車與巴士，進站無閘機但查票極嚴。',
      paymentTip: '大部份商店及咖啡館支援刷卡，但聖誕市集攤檔及部分傳統酒館偏愛歐元現金（特別是 €4–5 熱紅酒杯按金 Pfand）。',
      tippingTip: '餐廳習慣湊整或加約 5–10%，付款時直接向侍應報總金額（例如 €28 報 €30）。',
      christmasMarket: {
        name: '市政廳廣場 (Rathausplatz) & 美泉宮聖誕市集',
        hours: '每日約 10:00–22:00',
        highlight: '市政廳前的滑冰道與愛心樹極具氣氛；可順道逛 Spittelberg 文青巷弄市集。',
      },
      emergency: { police: '112 / 133', medical: '112 / 144', hkHotline: '+852 1868' },
    },
    quickLinks: [
      { label: '維也納 繁中旅遊新聞', url: 'https://news.google.com/search?q=維也納+奧地利+旅遊+OR+天氣&hl=zh-HK&gl=HK&ceid=HK:zh-Hant', tag: 'news-zh' },
      { label: 'Vienna News (Google EN)', url: 'https://news.google.com/search?q=Vienna+Austria+news+OR+weather+OR+transit&hl=en-US&gl=US&ceid=US:en', tag: 'news-en' },
      { label: 'Wiener Linien 地鐵狀態', url: 'https://www.wienerlinien.at/web/wl-en', tag: 'transit' },
      { label: 'ÖBB 鐵路即時異動', url: 'https://fahrplan.oebb.at/webapp/', tag: 'transit' },
    ],
    starterTodos: [
      '預備少量 €5 / €10 現金應付聖誕市集熱紅酒杯按金',
      '確認 12/12 哈爾施塔特一日團集合地點與出發時間',
      '12/13 在 Wien Hbf 搭 RJ 256 前預留 20 分鐘買車上熱飲',
    ],
  },
  {
    id: 'hallstatt',
    nameZh: '哈爾施塔特',
    nameEn: 'Hallstatt',
    countryZh: '奧地利',
    countryEn: 'Austria',
    lat: 47.5622,
    lon: 13.6493,
    timezone: 'Europe/Vienna',
    tzShort: 'CET',
    hkDiffHours: -7,
    currency: 'EUR',
    currencyNameZh: '歐元',
    currencySymbol: '€',
    quickAmounts: [
      { amount: 5, label: '湖畔熱飲 / 麵包' },
      { amount: 15, label: '輕食 / 紀念品' },
      { amount: 28, label: '湖景午餐' },
      { amount: 45, label: '鹽礦 / 纜車套票' },
    ],
    defaultStays: [{ start: `${TRIP_YEAR}-12-12`, end: `${TRIP_YEAR}-12-12`, label: '12/12 一日團' }],
    cheatSheet: {
      stationName: 'Hallstatt Lahn 巴士落客區（維也納一日團）',
      transitApp: 'ÖBB Scotty / 當地湖區步行（小鎮全程步行約 20 分鐘）',
      transitTip: '12 月湖區日落極早（約 16:15），且山谷較陰冷濕滑，請務必穿防滑防水鞋與暖包。',
      paymentTip: '小鎮部分餐廳、公共洗手間（約 €1）及小店只收歐元現金，務必備妥硬幣與小額紙鈔。',
      tippingTip: '餐廳給約 5–10%，一日團導遊及司機可視服務給予 €5–10 小費。',
      christmasMarket: {
        name: '馬克廣場 (Marktplatz) 冬日湖畔景致',
        hours: '小鎮商店多於 16:30–17:00 陸續打烊',
        highlight: '經典明信片觀景點 (Aussichtspunkt Hallstatt) 建議中午光線最好時拍攝，傍晚亮燈極美。',
      },
      emergency: { police: '112 / 133', medical: '112 / 144', hkHotline: '+852 1868' },
    },
    quickLinks: [
      { label: '哈爾施塔特 繁中資訊', url: 'https://news.google.com/search?q=哈爾施塔特+奧地利+天氣+OR+旅遊&hl=zh-HK&gl=HK&ceid=HK:zh-Hant', tag: 'news-zh' },
      { label: 'Hallstatt Weather & Alpine Alerts', url: 'https://news.google.com/search?q=Hallstatt+Salzkammergut+weather+OR+snow&hl=en-US&gl=US&ceid=US:en', tag: 'news-en' },
      { label: 'GeoSphere Austria 山區警報', url: 'https://warnungen.zamg.ac.at/wsapp/en/alle/heute/', tag: 'weather' },
    ],
    starterTodos: [
      '12/12 一日團帶防滑鞋、手套、頸巾、暖包與行動電源',
      '預備 €1 硬幣供小鎮洗手間與小店消費',
      '留意 12/12 湖區下雪或結冰預報，確認纜車開放狀況',
    ],
  },
  {
    id: 'prague',
    nameZh: '布拉格',
    nameEn: 'Prague',
    countryZh: '捷克',
    countryEn: 'Czechia',
    lat: 50.0755,
    lon: 14.4378,
    timezone: 'Europe/Prague',
    tzShort: 'CET',
    hkDiffHours: -7,
    currency: 'CZK',
    currencyNameZh: '捷克克朗',
    currencySymbol: 'Kč',
    quickAmounts: [
      { amount: 90, label: '熱紅酒 / 煙囪捲' },
      { amount: 220, label: '傳統豬手 / 湯品' },
      { amount: 450, label: '餐廳正餐 + 啤酒' },
      { amount: 1000, label: '城堡聯票 / 購物' },
    ],
    defaultStays: [{ start: `${TRIP_YEAR}-12-13`, end: `${TRIP_YEAR}-12-15`, label: '12/13 – 12/15' }],
    cheatSheet: {
      stationName: 'Praha hl.n.（中央車站）/ ÚAN Florenc 巴士總站',
      transitApp: 'PID Lítačka（布拉格地鐵、電車、巴士一 App 搞定）',
      transitTip: '電子票啟用後須等 1–2 分鐘生效才上車；12/15 10:30 FlixBus 請先確認出發站為 Florenc 或 Hlavní nádraží。',
      paymentTip: '切勿在街頭黃藍色 Euronet ATM 提款或於標榜 0% 手續費找換店兌錢；刷卡幾乎全覆蓋且務必選擇以「CZK」結算。',
      tippingTip: '一般餐廳約 10%，留意部分遊客區餐廳會額外列出服務費或按重量計價配菜。',
      christmasMarket: {
        name: '老城廣場 (Old Town Square) & 瓦茨拉夫廣場聖誕市集',
        hours: '每日 10:00–22:00（美食攤至午夜）',
        highlight: '老城廣場巨型聖誕樹每日傍晚 16:30 起每小時正點有音樂燈光秀；查理大橋清晨人少易拍雪景。',
      },
      emergency: { police: '112 / 158', medical: '112 / 155', hkHotline: '+852 1868' },
    },
    quickLinks: [
      { label: '布拉格 繁中旅遊新聞', url: 'https://news.google.com/search?q=布拉格+捷克+旅遊+OR+天氣&hl=zh-HK&gl=HK&ceid=HK:zh-Hant', tag: 'news-zh' },
      { label: 'Expats.cz / Prague Morning (EN)', url: 'https://www.expats.cz/czech-news', tag: 'news-en' },
      { label: 'DPP 布拉格即時交通', url: 'https://www.dpp.cz/en/restrictions-and-emergencies', tag: 'transit' },
      { label: 'ČD 捷克國鐵即時狀態', url: 'https://www.cd.cz/en/', tag: 'transit' },
    ],
    starterTodos: [
      '下載 PID Lítačka 並綁定付款卡片',
      '刷卡堅持選 CZK，避開 Euronet ATM',
      '確認 12/15 10:30 FlixBus 上車站牌（通常在 ÚAN Florenc）提早 20 分鐘到',
    ],
  },
  {
    id: 'nuremberg',
    nameZh: '紐倫堡',
    nameEn: 'Nuremberg',
    countryZh: '德國',
    countryEn: 'Germany',
    lat: 49.4521,
    lon: 11.0767,
    timezone: 'Europe/Berlin',
    tzShort: 'CET',
    hkDiffHours: -7,
    currency: 'EUR',
    currencyNameZh: '歐元',
    currencySymbol: '€',
    quickAmounts: [
      { amount: 4.5, label: '三條烤腸堡 (Drei im Weggla)' },
      { amount: 5, label: '熱紅酒 (另加杯按金)' },
      { amount: 15, label: '薑餅 Lebkuchen 手信' },
      { amount: 30, label: '百年香腸老店正餐' },
    ],
    defaultStays: [{ start: `${TRIP_YEAR}-12-15`, end: `${TRIP_YEAR}-12-16`, label: '12/15 – 12/16' }],
    cheatSheet: {
      stationName: 'Nürnberg ZOB（巴士站）& Nürnberg Hbf（中央火車站，步行 3 分鐘）',
      transitApp: 'DB Navigator & VGN Fahrplan（舊城區基本全步行可達）',
      transitTip: 'FlixBus 落車的 Nürnberg ZOB 就在火車站旁，步行 12 分鐘直達主市集廣場；12/16 晚 21:29 DB 列車留意 DB App 月台變動通知。',
      paymentTip: '紐倫堡聖誕市集攤檔絕大部分只收歐元現金！建議預留至少 €40–60 現金買小食、熱紅酒與薑餅。',
      tippingTip: '餐廳給約 5–10%，德語說「Stimmt so」（不用找了）或直接說湊整金額。',
      christmasMarket: {
        name: '紐倫堡聖嬰聖誕市集 (Nürnberger Christkindlesmarkt)',
        hours: '每日 10:00–21:00',
        highlight: '德國最著名傳統聖誕市集！必食紐倫堡小香腸 (Nürnberger Rostbratwurst)、手工薑餅 (Elisenlebkuchen) 與藍莓熱紅酒。',
      },
      emergency: { police: '112 / 110', medical: '112', hkHotline: '+852 1868' },
    },
    quickLinks: [
      { label: '紐倫堡 繁中旅遊資訊', url: 'https://news.google.com/search?q=紐倫堡+聖誕市集+OR+德國+鐵路&hl=zh-HK&gl=HK&ceid=HK:zh-Hant', tag: 'news-zh' },
      { label: 'Germany / Bavaria News (EN)', url: 'https://news.google.com/search?q=Nuremberg+OR+Bavaria+news+OR+DB+train+weather&hl=en-US&gl=US&ceid=US:en', tag: 'news-en' },
      { label: 'DB 德鐵即時誤點/月台', url: 'https://www.bahn.de/en', tag: 'transit' },
      { label: 'DWD 德國天氣警報', url: 'https://www.dwd.de/EN/weather/warnings_current/warnings_node.html', tag: 'weather' },
    ],
    starterTodos: [
      '備妥歐元現金逛 Nürnberger Christkindlesmarkt',
      '寄存行李（如 12/16 退房後可用 Nürnberg Hbf 儲物櫃）',
      '出發前 1 小時在 DB Navigator 檢查 21:29 班次是否準點或改月台',
    ],
  },
  {
    id: 'munich',
    nameZh: '慕尼黑',
    nameEn: 'Munich',
    countryZh: '德國',
    countryEn: 'Germany',
    lat: 48.1351,
    lon: 11.582,
    timezone: 'Europe/Berlin',
    tzShort: 'CET',
    hkDiffHours: -7,
    currency: 'EUR',
    currencyNameZh: '歐元',
    currencySymbol: '€',
    quickAmounts: [
      { amount: 5, label: '熱紅酒 / 蝴蝶餅' },
      { amount: 15, label: 'HB 啤酒館主菜 / 啤酒' },
      { amount: 28, label: '豬手正餐' },
      { amount: 60, label: '新天鵝堡 / 購物' },
    ],
    defaultStays: [{ start: `${TRIP_YEAR}-12-16`, end: `${TRIP_YEAR}-12-19`, label: '12/16 – 12/19' }],
    cheatSheet: {
      stationName: 'München Hbf（中央車站）/ MUC 機場 S1・S8 輕軌',
      transitApp: 'MVGO / MVV-App & DB Navigator',
      transitTip: '12/19 往 MUC 機場可由 München Hbf 搭 S1 或 S8（約 45 分鐘）或 Lufthansa Express Bus；冬天偶有大雪影響 S-Bahn，建議預留 3 小時到機場辦理退稅 (Global Blue / Planet)。',
      paymentTip: '商店、百貨與餐廳普遍收卡；聖誕市集與部分傳統麵包店仍偏好現金。離境退稅記得在歐盟最後一站（慕尼黑機場）蓋海關章！',
      tippingTip: '啤酒館與餐廳習慣給 5–10% 小費。',
      christmasMarket: {
        name: '瑪麗亞廣場 (Marienplatz) & 維特爾斯巴赫中世紀市集',
        hours: '週一至六 10:00–21:00｜週日 10:00–20:00',
        highlight: '必逛瑪麗亞廣場市政廳鐘樓、Residenz 皇宮中庭市集，以及 Theresienwiese 的 Tollwood 冬季節慶。',
      },
      emergency: { police: '112 / 110', medical: '112', hkHotline: '+852 1868' },
    },
    quickLinks: [
      { label: '慕尼黑 繁中旅遊新聞', url: 'https://news.google.com/search?q=慕尼黑+德國+天氣+OR+旅遊+OR+機場&hl=zh-HK&gl=HK&ceid=HK:zh-Hant', tag: 'news-zh' },
      { label: 'Munich Local News (EN)', url: 'https://news.google.com/search?q=Munich+weather+OR+airport+OR+MVV+news&hl=en-US&gl=US&ceid=US:en', tag: 'news-en' },
      { label: 'MVG / S-Bahn 慕尼黑交通', url: 'https://www.mvg.de/verbindungen.html', tag: 'transit' },
      { label: 'MUC 慕尼黑機場航班資訊', url: 'https://www.munich-airport.com/flightsearch', tag: 'transit' },
    ],
    starterTodos: [
      '整理整趟歐盟（匈牙利／奧地利／捷克／德國）退稅單據，於 12/19 MUC 機場統一退稅',
      '檢查 12/19 EK052 慕尼黑飛杜拜報到櫃檯與 S1/S8 往機場班次',
      '規劃一日近郊（如新天鵝堡／國王湖）並確認冬季巴士班表',
    ],
  },
  {
    id: 'dubai',
    nameZh: '杜拜',
    nameEn: 'Dubai',
    countryZh: '阿聯酋',
    countryEn: 'UAE',
    lat: 25.2048,
    lon: 55.2708,
    timezone: 'Asia/Dubai',
    tzShort: 'GST',
    hkDiffHours: -4,
    currency: 'AED',
    currencyNameZh: '阿聯酋迪拉姆',
    currencySymbol: 'DH',
    quickAmounts: [
      { amount: 25, label: '咖啡 / 輕食' },
      { amount: 60, label: '的士 / Uber 單程' },
      { amount: 140, label: '餐廳正餐' },
      { amount: 300, label: '哈里發塔 / 手信' },
    ],
    defaultStays: [
      { start: `${TRIP_YEAR}-12-09`, end: `${TRIP_YEAR}-12-09`, label: '12/9 去程轉機' },
      { start: `${TRIP_YEAR}-12-19`, end: `${TRIP_YEAR}-12-20`, label: '12/19 – 12/20 回程' },
    ],
    cheatSheet: {
      stationName: 'DXB 杜拜國際機場 Terminal 3（阿聯酋航空主場）',
      transitApp: 'RTA Dubai / Careem（叫車比價好用）& Uber',
      transitTip: 'DXB T3 直通杜拜地鐵紅線；12 月為杜拜最舒服涼爽的黃金季節（約 22–26°C），與歐洲溫差超過 20°C，隨身袋放一件薄袖衫方便轉機替換！',
      paymentTip: '幾乎 100% 場所（包括的士與市集）接受信用卡／Apple Pay，AED 與美元及港幣近似掛鉤（約 1 AED ≈ 2.12 HKD）。',
      tippingTip: '非強制，高級餐廳或優良服務可給 10%。',
      christmasMarket: {
        name: 'Madinat Jumeirah 冬日市集 & Dubai Mall 音樂噴泉',
        hours: '多為 15:00–23:00（日落後最熱鬧）',
        highlight: '12/19–20 停留時間有限的話，傍晚看 Burj Khalifa 燈光秀 + Dubai Mall 噴泉，或逛老城 Al Seef 非常順路。',
      },
      emergency: { police: '999', medical: '998', hkHotline: '+852 1868' },
    },
    quickLinks: [
      { label: '杜拜 繁中旅遊新聞', url: 'https://news.google.com/search?q=杜拜+旅遊+OR+阿聯酋航空+OR+天氣&hl=zh-HK&gl=HK&ceid=HK:zh-Hant', tag: 'news-zh' },
      { label: 'Gulf News / Khaleej Times (EN)', url: 'https://gulfnews.com/uae', tag: 'news-en' },
      { label: 'DXB 杜拜機場即時航班', url: 'https://www.dubaiairports.ae/flight-status', tag: 'transit' },
      { label: 'Emirates 航班狀態', url: 'https://www.emirates.com/hk/chinese/manage-booking/flight-status/', tag: 'transit' },
    ],
    starterTodos: [
      '12/9 轉機 EK381 → EK111：預先在 Emirates App 查看登機閘口 (Concourse A/B/C)',
      '12/19 抵杜拜時將厚羽絨收入行李，改穿輕便春裝（溫差約 20°C）',
      '12/20 確認 EK380 回香港 T3 登機時間與退稅/免稅店安排',
    ],
  },
];

export const INITIAL_TRANSPORT_LEGS: TransportLeg[] = [
  {
    id: 'leg-ek381',
    date: `${TRIP_YEAR}-12-09`,
    time: '00:35',
    mode: 'flight',
    code: 'EK381',
    titleZh: '阿聯酋航空 去程第一段',
    from: '香港 HKG',
    to: '杜拜 DXB',
    cityId: 'dubai',
    notes: '抵達杜拜轉機前往布達佩斯，隨身預備保暖外套',
    statusLabel: 'Emirates 航班動態',
    statusUrl: 'https://www.flightradar24.com/data/flights/ek381',
    secondaryLabel: '阿聯酋官網',
    secondaryUrl: 'https://www.emirates.com/hk/chinese/manage-booking/flight-status/',
  },
  {
    id: 'leg-ek111',
    date: `${TRIP_YEAR}-12-09`,
    time: '10:35',
    mode: 'flight',
    code: 'EK111',
    titleZh: '阿聯酋航空 杜拜直飛布達佩斯',
    from: '杜拜 DXB',
    to: '布達佩斯 BUD',
    cityId: 'budapest',
    notes: '落機後可搭 100E 機場直達巴士往市中心',
    statusLabel: 'EK111 航班動態',
    statusUrl: 'https://www.flightradar24.com/data/flights/ek111',
    secondaryLabel: 'BUD 機場抵達',
    secondaryUrl: 'https://www.bud.hu/en/passengers/flight_and_travel_information/flights/arrivals',
  },
  {
    id: 'leg-rjx68',
    date: `${TRIP_YEAR}-12-11`,
    time: '09:40',
    mode: 'train',
    code: 'ÖBB RJX 68',
    titleZh: '奧地利國鐵 Railjet Xpress 68',
    from: 'Budapest-Keleti',
    to: 'Wien Hbf',
    cityId: 'vienna',
    notes: '跨國高鐵約 2 小時 40 分，建議提前 20 分鐘到東站找月台',
    statusLabel: 'ÖBB Scotty 即時查詢',
    statusUrl: 'https://fahrplan.oebb.at/webapp/',
    secondaryLabel: 'Wien Hbf 實時看板',
    secondaryUrl: 'https://zugradar.oebb.at/bin/help.exe/en?tpl=livefahrplan',
  },
  {
    id: 'leg-hallstatt',
    date: `${TRIP_YEAR}-12-12`,
    time: '07:15',
    mode: 'tour',
    code: '一日團',
    titleZh: '哈爾施塔特湖區冬日一日遊',
    from: '維也納 Vienna',
    to: '哈爾施塔特 Hallstatt',
    cityId: 'hallstatt',
    notes: '山區較冷且日落早（約 16:15），穿防滑靴與帶少量歐元硬幣',
    statusLabel: '奧地利山區天氣警報',
    statusUrl: 'https://warnungen.zamg.ac.at/wsapp/en/alle/heute/',
  },
  {
    id: 'leg-rj256',
    date: `${TRIP_YEAR}-12-13`,
    time: '08:10',
    mode: 'train',
    code: 'RJ 256',
    titleZh: 'Railjet 256 跨國列車',
    from: 'Wien Hbf',
    to: 'Praha hl.n.',
    cityId: 'prague',
    notes: '奧地利至捷克跨國火車約 4 小時，車上有餐車及 Wi-Fi',
    statusLabel: 'ÖBB / ČD 列車動態',
    statusUrl: 'https://fahrplan.oebb.at/webapp/',
    secondaryLabel: '捷克國鐵 ČD',
    secondaryUrl: 'https://www.cd.cz/en/',
  },
  {
    id: 'leg-flixbus',
    date: `${TRIP_YEAR}-12-15`,
    time: '10:30',
    mode: 'bus',
    code: 'FlixBus',
    titleZh: 'FlixBus 跨國直達巴士',
    from: '布拉格 Prague',
    to: '紐倫堡 Nürnberg ZOB',
    cityId: 'nuremberg',
    notes: '10:30 開出，約 3.5–4 小時；上車前準備好 QR Code 車票及護照',
    statusLabel: 'FlixBus 即時定位追蹤',
    statusUrl: 'https://www.flixbus.com/track',
  },
  {
    id: 'leg-db-muc',
    date: `${TRIP_YEAR}-12-16`,
    time: '21:29',
    mode: 'train',
    code: 'DB 德鐵',
    titleZh: '德國國鐵 紐倫堡往慕尼黑',
    from: 'Nürnberg Hbf',
    to: 'München Hbf',
    cityId: 'munich',
    notes: '21:29 發車（ICE 約 1 小時 / RE 約 1 小時 45 分），出發前務必查月台',
    statusLabel: 'DB 德鐵即時班次',
    statusUrl: 'https://www.bahn.de/en',
    secondaryLabel: 'Nürnberg Hbf 月台看板',
    secondaryUrl: 'https://www.bahnhof.de/en/nuernberg-hbf/departure',
  },
  {
    id: 'leg-ek052',
    date: `${TRIP_YEAR}-12-19`,
    time: '21:40',
    mode: 'flight',
    code: 'EK052',
    titleZh: '阿聯酋航空 慕尼黑飛杜拜',
    from: '慕尼黑 MUC',
    to: '杜拜 DXB',
    cityId: 'dubai',
    notes: 'MUC 機場為歐盟最後離境站，預留充足時間辦理海關蓋章與退稅',
    statusLabel: 'EK052 航班動態',
    statusUrl: 'https://www.flightradar24.com/data/flights/ek052',
    secondaryLabel: 'MUC 機場離境',
    secondaryUrl: 'https://www.munich-airport.com/flightsearch',
  },
  {
    id: 'leg-ek380',
    date: `${TRIP_YEAR}-12-20`,
    time: '10:40',
    mode: 'flight',
    code: 'EK380',
    titleZh: '阿聯酋航空 杜拜直飛返港',
    from: '杜拜 DXB',
    to: '香港 HKG',
    cityId: 'dubai',
    notes: '平安返抵香港！留意 DXB Terminal 3 登機閘口與 A380 登機區段',
    statusLabel: 'EK380 航班動態',
    statusUrl: 'https://www.flightradar24.com/data/flights/ek380',
    secondaryLabel: 'DXB 離境狀態',
    secondaryUrl: 'https://www.dubaiairports.ae/flight-status',
  },
];

export function getCityById(id: CityId): CityConfig {
  return CITIES.find((c) => c.id === id) ?? CITIES[0];
}

/**
 * Determine which city matches today's date (in Europe/Vienna or Hong Kong date)
 * using the user's potentially customized stays map.
 */
export function detectActiveCityForDate(
  dateStr: string,
  customStays?: Record<CityId, { start: string; end: string; label: string }[]>,
): { cityId: CityId; status: 'before' | 'during' | 'after'; daysUntilStart: number } {
  const tripStart = `${TRIP_YEAR}-12-09`;
  const tripEnd = `${TRIP_YEAR}-12-20`;

  const toDayMs = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };

  const todayMs = toDayMs(dateStr);
  const startMs = toDayMs(tripStart);
  const endMs = toDayMs(tripEnd);
  const daysUntilStart = Math.ceil((startMs - todayMs) / 86_400_000);

  if (todayMs < startMs) {
    return { cityId: 'budapest', status: 'before', daysUntilStart };
  }
  if (todayMs > endMs) {
    return { cityId: 'dubai', status: 'after', daysUntilStart: 0 };
  }

  // Exact day-trip priority (Hallstatt on 12/12)
  const priorityOrder: CityId[] = [
    'hallstatt',
    'budapest',
    'vienna',
    'prague',
    'nuremberg',
    'munich',
    'dubai',
  ];

  for (const cid of priorityOrder) {
    const stays = customStays?.[cid] ?? getCityById(cid).defaultStays;
    for (const st of stays) {
      if (dateStr >= st.start && dateStr <= st.end) {
        return { cityId: cid, status: 'during', daysUntilStart: 0 };
      }
    }
  }

  return { cityId: 'budapest', status: 'during', daysUntilStart: 0 };
}
