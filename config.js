// 熱水溫度網頁的設定（不是機密）。
//
// dataBase：Dorm-Bot 每 5 分鐘把資料發佈到這個 repo 的 data 分支，網頁從 GitHub 的 CDN 讀取，
// 不經過伺服器與 ngrok，看網頁的人再多也不會增加伺服器負擔。
window.HOTWATER_CONFIG = {
  dataBase: 'https://raw.githubusercontent.com/cnfzon/dorm-hotwater/data',
  refreshSeconds: 120,
  // 出水溫度超過幾分鐘沒有更新就提示
  staleMinutes: 15,
};
