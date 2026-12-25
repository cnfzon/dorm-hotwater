# 宿舍熱水溫度網頁

網址：https://cnfzon.github.io/dorm-hotwater/

一舍、二舍的出水溫度、1／5／12／24 小時趨勢圖，以及 7／30／90 天的每日最低／最高／平均。

## 運作方式

```
熱水監控 → 熱水資料庫 → Dorm-Bot 伺服器（每分鐘同步，完整保存在本機）
                              │ 每 5 分鐘把公開資料推到這個 repo 的 data 分支
                              ▼
         網頁（GitHub Pages，main 分支）← 讀取 raw.githubusercontent.com/…/data/*.json
```

- 網頁與資料都由 GitHub 提供，**不經過伺服器與 ngrok**：看網頁的人再多也不會增加伺服器負擔，
  伺服器暫時離線時網頁仍顯示最後一次的資料。
- 公開範圍與 LINE 一般用戶相同：只有出水溫度與更新時間。各槽溫度等完整資料只保存在伺服器。
- 資料約每 5 分鐘更新（伺服器每 5 分鐘發佈，GitHub CDN 快取約 5 分鐘）。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html`、`style.css`、`app.js` | 頁面、版面（手機版面）、圖表、使用說明與中英文切換 |
| `theme.js` | 深色／淺色／跟隨系統主題，在畫面繪製前套用，避免閃爍 |
| `plant.html`、`plant.js` | 設備監控圖：依廠商監控軟體配置的系統圖、各測點溫度圖與目前數值（讀取 `data` 分支的 `dev/*.json`） |
| `config.js` | 資料來源網址、更新間隔、多久沒更新要提示 |
| `.nojekyll` | 讓 GitHub Pages 直接提供檔案 |
| `qr-line.svg`、`qr-instagram.svg` | 頁尾聯絡方式的 QR code（由網址產生的向量圖，已掃描驗證） |

修改 `style.css`、`app.js`、`theme.js`、`config.js` 後，先在 Dorm-Bot 執行
`node scripts/stamp-hotwater-site.js` 更新 `index.html` 裡的版本號（`?v=內容雜湊`）再發佈。
GitHub Pages 會讓瀏覽器快取檔案 10 分鐘，少了版本號時，新的 HTML 可能搭配到快取中的舊 CSS，版面會整個跑掉。

`data` 分支由伺服器自動產生（每次發佈都覆蓋成單一 commit），請勿手動修改。
圖表使用 [Chart.js 4.4.1](https://www.chartjs.org/)。

## 本機預覽（直接讀伺服器 API）

```bash
python3 -m http.server 8080
# 瀏覽 http://localhost:8080/?api=http://localhost:3000/api/hotwater/v1
```
