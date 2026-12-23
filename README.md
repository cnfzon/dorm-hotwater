# 宿舍熱水溫度網頁

GitHub Pages 用的靜態網頁：一舍、二舍的出水溫度、1／5／12／24 小時趨勢圖，以及 7／30／90 天的每日最低／最高／平均。

- 網頁本身（HTML、CSS、JS、圖表）全部由 GitHub Pages 提供，不需要伺服器。
- 只有**資料**來自 Dorm-Bot 的公開唯讀 API（`config.js` 的 `apiBase`）。
- 公開範圍與 LINE 一般用戶相同：只有出水溫度與更新時間。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | 頁面結構 |
| `style.css` | 版面（支援手機與深色模式） |
| `app.js` | 讀取 API、畫圖、每分鐘更新、中英文切換 |
| `config.js` | **API 網址**。改用其他網域時只要改這裡 |
| `.nojekyll` | 讓 GitHub Pages 直接提供檔案，不經過 Jekyll |

圖表使用 [Chart.js 4.4.1](https://www.chartjs.org/)，從 jsDelivr 載入。

## 發佈到 GitHub Pages

Dorm-Bot 是私人 repo，免費帳號無法用私人 repo 發佈 Pages，所以網頁放在另一個**公開** repo：

1. 建立公開 repo（例如 `dorm-hotwater`），把這個資料夾的檔案放在 repo 根目錄。
2. repo → Settings → Pages → Source 選 **Deploy from a branch**，Branch 選 `main`、資料夾 `/ (root)`。
3. 網址會是 `https://<帳號>.github.io/dorm-hotwater/`。

## 伺服器端設定

在 Dorm-Bot 主機的 `secrets/bot.env` 加上網頁的來源（只要 origin，不含路徑）：

```
HOTWATER_WEB_ORIGINS=https://<帳號>.github.io
```

然後 `docker compose up -d bot`。熱水查詢必須是啟用狀態（`.env` 的 `COMPOSE_FILE` 含 `compose.hotwater.yaml`）。

## 本機預覽

```bash
cd hotwater-site && python3 -m http.server 8080
# 瀏覽 http://localhost:8080/?api=http://localhost:3000/api/hotwater/v1
```

`?api=` 只接受 `localhost`／`127.0.0.1`，正式網址以 `config.js` 為準。
