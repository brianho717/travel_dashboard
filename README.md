# 中歐・杜拜冬日旅伴 (Travel Dashboard PWA)

專為 **12 月 9 日至 20 日** 香港出發之中歐（布達佩斯、維也納、哈爾施塔特、布拉格、紐倫堡、慕尼黑）及杜拜行程打造的手機優先繁體中文旅遊儀表板 PWA。

## 核心功能

- **即時天氣與 14 天冬日預報（Open-Meteo，免 API Key）**：顯示實時氣溫、體感溫度、降雪／降雨警報、日出日落進度條（貼心提醒歐洲約 16:00 日落）、穿衣層次建議，並在 14 天預報中自動標示你的停留日期。
- **港幣實時匯率換算（HUF・EUR・CZK・AED）**：按所選城市自動切換當地貨幣，支援雙向換算、常見消費金額速算（熱紅酒、市集小食、餐廳正餐、門票）及信用卡外幣手續費 / 現金匯差模擬（`0%` / `+1.95%` / `+3.5%` / 自訂）。
- **當地實時交通情況與車站發車看板**：
  - 整合官方實時交通數據源：**DB 德鐵 IRIS 實時系統**（紐倫堡／慕尼黑支援手機直連刷新月台與延誤）、**MVG 慕尼黑官方異常（含 S1/S8 機場線）**、**Wiener Linien 維也納地鐵實時異常**、**ÖBB 奧地利國鐵實時看板與異常通告**、**VAG 紐倫堡捷運監測**、**PID 布拉格官方交通局**及 **BKK / RTA / DXB** 動態。
  - 提供一鍵開啟各城市 **Google Maps 即時路況塞車地圖** 與官方即時監測入口，並透過 GitHub Actions 每小時自動同步更新。
- **完整交通時間軸（支援手機即時編輯）**：預載全部 9 段班次（`EK381`、`EK111`、`ÖBB RJX 68`、哈爾施塔特一日團、`RJ 256`、`FlixBus 10:30`、`DB 21:29`、`EK052`、`EK380`）與一鍵實時追蹤連結。
- **雙時區時鐘・城市速查攻略・離線 PWA**：頂部常駐當地時間與香港時間（HKT）對照；內建交通 App、付款／小費禮儀、聖誕市集開放時間、緊急熱線（含香港入境處 `+852 1868`）及各城市獨立待辦清單與筆記（儲存於本機 `localStorage`，支援加入主畫面離線使用）。

## 本機開發

```bash
npm install
npm run fetch-traffic  # 同步 7 城市官方實時交通與車站看板至 public/data/traffic.json
npm run dev            # 啟動本機開發伺服器
npm run build          # 型別檢查與正式建置
```

## 部署至 Cloudflare Pages（含每小時自動同步交通）

1. 在 Cloudflare Dashboard 進入 **Workers & Pages → Create → Pages → Connect to Git**，選擇 `brianho717/travel_dashboard`：
   - **Production branch**：`main`
   - **Build command**：`npm run fetch-traffic && npm run build`
   - **Build output directory**：`dist`
   - **Environment variable**：`NODE_VERSION = 22`
2. 啟用每小時自動同步實時交通：
   - 在 Cloudflare Pages 的 **Settings → Builds & deployments → Deploy hooks** 新增一個 Hook（分支選 `main`）並複製 URL。
   - 在 GitHub Repository 的 **Settings → Secrets and variables → Actions → New repository secret** 新增名為 `CF_DEPLOY_HOOK` 的 Secret 並貼上該 URL。
   - 之後 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) 的每小時排程（`0 * * * *`）與手動執行（`workflow_dispatch`）皆會自動觸發 Cloudflare Pages 重新抓取交通資料並部署；一般 `git push` 則由 Cloudflare Git 整合直接建置，不會重複觸發。
