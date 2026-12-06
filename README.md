# 中歐・杜拜冬日旅伴 (Travel Dashboard PWA)

專為 **12 月 9 日至 20 日** 香港出發之中歐（布達佩斯、維也納、哈爾施塔特、布拉格、紐倫堡、慕尼黑）及杜拜行程打造的手機優先繁體中文旅遊儀表板 PWA。

## 核心功能

- **即時天氣與 14 天冬日預報（Open-Meteo，免 API Key）**：顯示實時氣溫、體感溫度、降雪／降雨警報、日出日落進度條（貼心提醒歐洲約 16:00 日落）、穿衣層次建議，並在 14 天預報中自動標示你的停留日期。
- **港幣實時匯率換算（HUF・EUR・CZK・AED）**：按所選城市自動切換當地貨幣，支援雙向換算、常見消費金額速算（熱紅酒、市集小食、餐廳正餐、門票）及信用卡外幣手續費 / 現金匯差模擬（`0%` / `+1.95%` / `+3.5%` / 自訂）。
- **當地中英即時新聞與交通動態**：透過 GitHub Actions 每 3 小時自動抓取 7 個城市的繁體中文與英文當地新聞及交通／天氣警報至靜態 JSON，手機開啟零延遲且無 CORS 問題，同時支援即時代理刷新與官方交通網站一鍵直達。
- **完整交通時間軸（支援手機即時編輯）**：預載全部 9 段班次（`EK381`、`EK111`、`ÖBB RJX 68`、哈爾施塔特一日團、`RJ 256`、`FlixBus 10:30`、`DB 21:29`、`EK052`、`EK380`）與一鍵實時追蹤連結。
- **雙時區時鐘・城市速查攻略・離線 PWA**：頂部常駐當地時間與香港時間（HKT）對照；內建交通 App、付款／小費禮儀、聖誕市集開放時間、緊急熱線（含香港入境處 `+852 1868`）及各城市獨立待辦清單與筆記（儲存於本機 `localStorage`，支援加入主畫面離線使用）。

## 本機開發

```bash
npm install
npm run fetch-news   # 抓取 7 城市中英新聞至 public/data/news.json
npm run dev          # 啟動本機開發伺服器
npm run build        # 型別檢查與正式建置
```

## GitHub Pages 自動部署與每 3 小時新聞同步

專案已內建 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)：
1. 於 GitHub Repository 的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。
2. 每次推送至 `main` 或每 3 小時（`0 */3 * * *`），Workflow 會自動執行 `node scripts/fetch-news.mjs` 更新新聞並重新建置部署至 GitHub Pages。
