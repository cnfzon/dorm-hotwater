/* 宿舍熱水溫度網頁。資料來自 Dorm-Bot 的公開唯讀 API（config.js 的 apiBase）。
 * 只顯示出水溫度與更新時間，與 LINE 一般用戶看到的內容一致。 */
(function () {
  'use strict';

  const CFG = window.HOTWATER_CONFIG || {};
  const SOURCE = resolveSource();
  const STALE_MS = Math.max(5, Number(CFG.staleMinutes) || 15) * 60000;
  const REFRESH_MS = Math.max(30, Number(CFG.refreshSeconds) || 60) * 1000;
  const TZ = 'Asia/Taipei';
  const DORMS = ['dorm_1', 'dorm_2'];

  const TEXT = {
    zh: {
      title: '宿舍熱水溫度', subtitle: '一舍、二舍的出水溫度', now: '目前溫度',
      trend: '溫度趨勢', history: '歷史紀錄', noData: '這段時間沒有資料',
      d7: '7 天', d30: '30 天', d90: '90 天', table: '每日明細',
      outlet: '出水溫度', updated: '更新時間', na: '暫時無法提供',
      min: '最低', max: '最高', avg: '平均', date: '日期', count: '筆數',
      fetched: '頁面更新於', unavailable: '暫時無法取得資料，請稍後再試', lang: 'English',
      stale: function (s) { return '⏳ 已 ' + s + '沒有更新'; }, minutes: ' 分鐘', hours: ' 小時', days: ' 天',
    },
    en: {
      title: 'Dorm Hot Water', subtitle: 'Outlet temperature of Dorm 1 and Dorm 2', now: 'Now',
      trend: 'Trend', history: 'History', noData: 'No data in this period',
      d7: '7 days', d30: '30 days', d90: '90 days', table: 'Daily details',
      outlet: 'Outlet temperature', updated: 'Updated', na: 'Not available right now',
      min: 'Min', max: 'Max', avg: 'Avg', date: 'Date', count: 'Records',
      fetched: 'Page refreshed at', unavailable: 'Data isn’t available right now. Please try again later.', lang: '中文',
      stale: function (s) { return '⏳ No update for ' + s; }, minutes: ' min', hours: ' h', days: ' days',
    },
  };

  const state = {
    lang: (function () {
      const saved = load('hw_lang');
      if (saved === 'zh' || saved === 'en') return saved;
      return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    })(),
    range: load('hw_range') || '24h',
    days: Number(load('hw_days')) || 30,
    current: null,
    series: null,
    daily: null,
    trendChart: null,
    dailyChart: null,
  };

  // ── 工具 ────────────────────────────────────────────────────
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* 私密模式等 */ } }
  function t(key) { return TEXT[state.lang][key]; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function color(id) { return css(id === 'dorm_1' ? '--dorm1' : '--dorm2'); }
  function alpha(hex, a) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function fmt1(v) { return v === null || v === undefined ? '—' : Number(v).toFixed(1); }
  function dormName(id, names) { return names && names[state.lang] ? names[state.lang] : id; }

  const fmtParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  });
  function parts(ms) {
    const o = {};
    fmtParts.formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
    if (o.hour === '24') o.hour = '00';
    return o;
  }
  function hhmm(ms) { const p = parts(ms); return p.hour + ':' + p.minute; }
  function mmdd(ms) { const p = parts(ms); return p.month + '/' + p.day; }
  /** 今天只顯示時間，不是今天加上日期（讓讀者自行判斷資料新舊） */
  function smartTime(ms) {
    const a = parts(ms), b = parts(Date.now());
    const same = a.year === b.year && a.month === b.month && a.day === b.day;
    return same ? hhmm(ms) : mmdd(ms) + ' ' + hhmm(ms);
  }

  /**
   * 資料來源：
   *   正式：config.js 的 dataBase（GitHub 上的靜態 JSON：current.json、series-24h.json、daily-30.json）
   *   開發：?api=http://localhost:3000/api/hotwater/v1（只接受本機位址，直接讀伺服器 API）
   */
  function resolveSource() {
    try {
      const q = new URLSearchParams(location.search).get('api');
      if (q && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(q)) return { api: q.replace(/\/+$/, '') };
    } catch (e) { /* ignore */ }
    return { base: String(CFG.dataBase || '').replace(/\/+$/, '') };
  }

  /** kind: current | series | daily；arg: 範圍（1h…）或天數 */
  async function getJSON(kind, arg) {
    let url;
    if (SOURCE.api) {
      url = SOURCE.api + (kind === 'current' ? '/current'
        : kind === 'series' ? '/series?range=' + encodeURIComponent(arg)
        : '/daily?days=' + encodeURIComponent(arg));
    } else {
      url = SOURCE.base + '/' + (kind === 'current' ? 'current' : kind + '-' + arg) + '.json';
    }
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  function ageText(ms) {
    const m = Math.floor(ms / 60000);
    if (m < 60) return m + t('minutes');
    const h = Math.floor(m / 60);
    if (h < 48) return h + t('hours');
    return Math.floor(h / 24) + t('days');
  }

  // ── 目前溫度 ────────────────────────────────────────────────
  function renderCards() {
    const box = $('cards');
    box.textContent = '';
    if (!state.current) {
      box.appendChild(el('p', 'muted', t('unavailable')));
      return;
    }
    state.current.dorms.forEach(function (d) {
      const card = el('article', 'card');
      const name = el('div', 'name');
      const dot = el('span', 'dot');
      dot.style.background = color(d.id);
      name.appendChild(dot);
      name.appendChild(document.createTextNode(dormName(d.id, d.name) + ' · ' + t('outlet')));
      card.appendChild(name);
      if (d.outletC === null || !d.capturedAt) {
        card.appendChild(el('div', 'na', t('na')));
      } else {
        const temp = el('div', 'temp', Number(d.outletC).toFixed(1));
        temp.appendChild(el('small', '', ' °C'));
        card.appendChild(temp);
      }
      if (d.capturedAt) {
        const at = Date.parse(d.capturedAt);
        card.appendChild(el('div', 'time', t('updated') + ' ' + smartTime(at)));
        const age = Date.now() - at;
        if (age > STALE_MS) card.appendChild(el('div', 'stale', TEXT[state.lang].stale(ageText(age))));
      }
      box.appendChild(card);
    });
  }

  // ── 趨勢圖 ──────────────────────────────────────────────────
  /** 刻度間隔：讓 x 軸落在整點（台灣時間），而不是 14:13 這類零碎時間 */
  const TICK_STEP_MIN = { '1h': 10, '5h': 60, '12h': 120, '24h': 180 };
  const TPE_OFFSET_MS = 8 * 3600 * 1000; // 台灣沒有日光節約時間
  function alignedTicks(from, to, stepMin) {
    const step = stepMin * 60000;
    const out = [];
    let t = Math.ceil((from + TPE_OFFSET_MS) / step) * step - TPE_OFFSET_MS;
    for (; t <= to; t += step) out.push({ value: t });
    return out;
  }

  function lineDatasets(dorms, getX) {
    const sets = [];
    DORMS.forEach(function (id) {
      const d = dorms[id];
      if (!d) return;
      const c = color(id);
      const name = dormName(id, d.name);
      const pts = d.points;
      // 最低／最高形成的帶狀區間（不顯示在圖例）
      sets.push({ label: name + ' min', data: pts.map(function (p) { return { x: getX(p), y: p.min }; }),
        borderWidth: 0, pointRadius: 0, fill: false, _band: true });
      sets.push({ label: name + ' max', data: pts.map(function (p) { return { x: getX(p), y: p.max }; }),
        borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c, 0.15), _band: true });
      sets.push({ label: name, data: pts.map(function (p) { return { x: getX(p), y: p.avg }; }),
        borderColor: c, backgroundColor: c, borderWidth: 2, pointRadius: 0, pointHitRadius: 8, tension: 0.25, fill: false });
    });
    return sets;
  }

  function chartOptions(xScale) {
    const text = css('--text'), muted = css('--muted'), grid = css('--border');
    return {
      responsive: true, maintainAspectRatio: false, animation: false, parsing: false, normalized: true,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: Object.assign({ grid: { color: grid }, ticks: { color: muted, maxRotation: 0, autoSkipPadding: 16 } }, xScale),
        y: { grid: { color: grid }, ticks: { color: muted, callback: function (v) { return v + '°'; } } },
      },
      plugins: {
        legend: { labels: { color: text, filter: function (item, data) { return !data.datasets[item.datasetIndex]._band; } } },
        tooltip: {
          filter: function (item) { return !item.dataset._band; },
          callbacks: { label: function (c) { return c.dataset.label + '：' + fmt1(c.parsed.y) + '°C'; } },
        },
      },
    };
  }

  function renderTrend() {
    const s = state.series;
    const canvas = $('trend-chart');
    const statsBox = $('trend-stats');
    statsBox.textContent = '';
    if (state.trendChart) { state.trendChart.destroy(); state.trendChart = null; }
    const hasData = s && DORMS.some(function (id) { return s.dorms[id] && s.dorms[id].points.length; });
    $('trend-empty').hidden = !!hasData || !s;
    if (!s || !window.Chart) return;

    const dorms = {};
    DORMS.forEach(function (id) {
      const d = s.dorms[id];
      if (!d) return;
      dorms[id] = { name: d.name, points: d.points.map(function (p) { return { t: p[0], avg: p[1], min: p[2], max: p[3] }; }) };
    });
    if (hasData) {
      state.trendChart = new Chart(canvas, {
        type: 'line',
        data: { datasets: lineDatasets(dorms, function (p) { return p.t; }) },
        options: chartOptions({
          type: 'linear', min: s.from, max: s.to,
          afterBuildTicks: function (axis) { axis.ticks = alignedTicks(s.from, s.to, TICK_STEP_MIN[s.range] || 60); },
          ticks: { color: css('--muted'), maxRotation: 0, autoSkip: true, autoSkipPadding: 12,
            callback: function (v) { return hhmm(v); } },
        }),
      });
    }
    DORMS.forEach(function (id) {
      const d = s.dorms[id];
      if (!d) return;
      const st = d.stats;
      const box = el('div', 'stat');
      box.appendChild(el('b', '', dormName(id, d.name)));
      box.appendChild(el('span', '', st.count
        ? t('min') + ' ' + fmt1(st.min) + '°C ／ ' + t('max') + ' ' + fmt1(st.max) + '°C ／ ' + t('avg') + ' ' + fmt1(st.avg) + '°C'
        : t('noData')));
      statsBox.appendChild(box);
    });
  }

  // ── 歷史紀錄 ────────────────────────────────────────────────
  function renderDaily() {
    const s = state.daily;
    if (state.dailyChart) { state.dailyChart.destroy(); state.dailyChart = null; }
    const table = $('daily-table');
    table.textContent = '';
    if (!s || !window.Chart) return;

    const dates = (s.dorms.dorm_1 || s.dorms.dorm_2).days.map(function (d) { return d.date; });
    const dorms = {};
    DORMS.forEach(function (id) {
      const d = s.dorms[id];
      if (!d) return;
      dorms[id] = { name: d.name, points: d.days.map(function (x, i) { return { i: i, avg: x.avg, min: x.min, max: x.max }; }) };
    });
    state.dailyChart = new Chart($('daily-chart'), {
      type: 'line',
      data: { datasets: lineDatasets(dorms, function (p) { return p.i; }) },
      options: chartOptions({
        type: 'linear', min: 0, max: Math.max(0, dates.length - 1),
        ticks: { color: css('--muted'), maxRotation: 0, autoSkipPadding: 16, stepSize: 1,
          callback: function (v) { const d = dates[v]; return d ? d.slice(5).replace('-', '/') : ''; } },
      }),
    });

    // 明細表：新的在上
    const head = el('tr');
    head.appendChild(el('th', '', t('date')));
    DORMS.forEach(function (id) {
      const d = s.dorms[id];
      if (!d) return;
      const n = dormName(id, d.name);
      head.appendChild(el('th', '', n + ' ' + t('min')));
      head.appendChild(el('th', '', n + ' ' + t('max')));
      head.appendChild(el('th', '', n + ' ' + t('avg')));
    });
    const thead = el('thead'); thead.appendChild(head); table.appendChild(thead);
    const tbody = el('tbody');
    for (let i = dates.length - 1; i >= 0; i--) {
      const tr = el('tr');
      tr.appendChild(el('td', '', dates[i].replace(/-/g, '/')));
      DORMS.forEach(function (id) {
        const d = s.dorms[id];
        if (!d) return;
        const x = d.days[i];
        [x.min, x.max, x.avg].forEach(function (v) { tr.appendChild(el('td', '', fmt1(v))); });
      });
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
  }

  // ── 文字、按鈕 ──────────────────────────────────────────────
  function applyText() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : 'en';
    document.title = t('title');
    document.querySelectorAll('[data-i18n]').forEach(function (n) { n.textContent = t(n.getAttribute('data-i18n')); });
    $('footer-note').textContent = state.lang === 'zh'
      ? '資料約每 5 分鐘更新。溫度為熱水出水口的量測值，僅供參考。'
      : 'Data updates about every 5 minutes. Temperatures are measured at the hot water outlet and are for reference only.';
    $('lang').textContent = t('lang');
    document.querySelectorAll('#ranges [data-range]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-range') === state.range));
    });
    document.querySelectorAll('#days [data-days]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-days')) === state.days));
    });
  }

  function renderAll() {
    applyText();
    renderCards();
    renderTrend();
    renderDaily();
  }

  function setStatus(ok) {
    $('status').textContent = ok ? t('fetched') + ' ' + hhmm(Date.now()) : t('unavailable');
  }

  // ── 資料讀取 ────────────────────────────────────────────────
  async function refresh(what) {
    const jobs = [];
    if (what.current) jobs.push(getJSON('current').then(function (d) { state.current = d; }));
    if (what.series) jobs.push(getJSON('series', state.range).then(function (d) { state.series = d; }));
    if (what.daily) jobs.push(getJSON('daily', state.days).then(function (d) { state.daily = d; }));
    const results = await Promise.allSettled(jobs);
    const ok = results.every(function (r) { return r.status === 'fulfilled'; });
    renderAll();
    setStatus(ok);
  }

  $('lang').addEventListener('click', function () {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    save('hw_lang', state.lang);
    renderAll();
    setStatus(true);
  });
  $('ranges').addEventListener('click', function (e) {
    const b = e.target.closest('[data-range]');
    if (!b) return;
    state.range = b.getAttribute('data-range');
    save('hw_range', state.range);
    refresh({ series: true });
  });
  $('days').addEventListener('click', function (e) {
    const b = e.target.closest('[data-days]');
    if (!b) return;
    state.days = Number(b.getAttribute('data-days'));
    save('hw_days', state.days);
    refresh({ daily: true });
  });

  // 每分鐘更新；分頁在背景時暫停，回到前景時立即更新
  let timer = null;
  function schedule() {
    clearInterval(timer);
    timer = setInterval(function () { if (!document.hidden) refresh({ current: true, series: true }); }, REFRESH_MS);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refresh({ current: true, series: true });
  });
  // 跨日時更新歷史紀錄
  setInterval(function () { if (!document.hidden) refresh({ daily: true }); }, 30 * 60 * 1000);
  // 系統深淺色切換時重畫（圖表顏色取自 CSS 變數）
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', renderAll);
  }

  applyText();
  refresh({ current: true, series: true, daily: true });
  schedule();
})();
