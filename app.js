/* 宿舍熱水溫度網頁。資料來源見 config.js（GitHub 上的靜態 JSON）。
 * 只顯示出水溫度與更新時間，與 LINE 一般用戶看到的內容一致。 */
(function () {
  'use strict';

  const CFG = window.HOTWATER_CONFIG || {};
  const SOURCE = resolveSource();
  const REFRESH_MS = Math.max(30, Number(CFG.refreshSeconds) || 120) * 1000;
  const STALE_MS = Math.max(5, Number(CFG.staleMinutes) || 15) * 60000;
  const TZ = 'Asia/Taipei';
  const DORMS = ['dorm_1', 'dorm_2'];
  const GAUGE_MIN = 35, GAUGE_MAX = 70;

  const TEXT = {
    zh: {
      skip: '跳到主要內容', eyebrow: '東校區宿舍 · 熱水系統', title: '宿舍熱水溫度', now: '目前出水溫度',
      guideTitle: '怎麼看這個網頁？',
      g1t: '大數字', g1: '是熱水從儲槽送出時的溫度（出水溫度），下方是這筆資料的更新時間；不是今天的資料會加上日期。',
      g2t: '溫度刻度', g2: '卡片上的色條標出目前溫度落在 35～70°C 的哪個位置；旁邊的小折線是最近 1 小時的變化。',
      g3t: '溫度趨勢', g3: '點 1h／5h／12h／24h 切換時間範圍。實線是平均溫度，淡色區域是該時段的最低到最高；手指按住或滑鼠移到圖上可看精確數值。',
      g4t: '歷史紀錄', g4: '每天的最低、最高、平均溫度，可切換 7／30／90 天；展開「每日明細」看表格。',
      g5t: '更新頻率', g5: '資料約每 5 分鐘更新，頁面開著會自動重新整理；超過 15 分鐘沒有新資料時，卡片會顯示「已 N 分鐘沒有更新」。',
      g6t: '小提醒', g6: '這是出水口的溫度，熱水經過管線到各樓層後，水龍頭的溫度通常會略低一些。',
      trend: '溫度趨勢', trendHint: '實線為平均，淡色區域為最低～最高',
      history: '歷史紀錄', histHint: '每日平均，淡色區域為當天最低～最高',
      noData: '這段時間沒有資料', d7: '7 天', d30: '30 天', d90: '90 天', table: '每日明細',
      org: '北科大東校區宿舍自治委員會',
      footer: '資料約每 5 分鐘更新。溫度為熱水出水口的量測值，僅供參考。',
      outlet: '出水溫度', updated: '更新時間', na: '暫時無法提供',
      min: '最低', max: '最高', avg: '平均', date: '日期',
      fetched: '頁面更新於', unavailable: '暫時無法取得資料，請稍後再試', lang: 'EN',
      stale: function (s) { return '⏳ 已 ' + s + '沒有更新'; }, minutes: ' 分鐘', hours: ' 小時', days: ' 天',
      theme: { system: '系統', light: '淺色', dark: '深色' }, themeLabel: '切換主題，目前：',
    },
    en: {
      skip: 'Skip to content', eyebrow: 'EAST CAMPUS DORMS · HOT WATER', title: 'Dorm Hot Water', now: 'Outlet temperature now',
      guideTitle: 'How to read this page',
      g1t: 'Big number', g1: 'is the temperature of hot water leaving the tank (outlet temperature). Below it is when the reading was taken; older readings include the date.',
      g2t: 'Scale', g2: 'The colored bar shows where the temperature sits between 35 and 70°C; the small line is the last hour.',
      g3t: 'Trend', g3: 'Switch between 1h / 5h / 12h / 24h. The solid line is the average; the shaded band is the min–max. Hover or press and hold for exact values.',
      g4t: 'History', g4: 'Daily min, max and average for 7 / 30 / 90 days. Open “Daily details” for the table.',
      g5t: 'Updates', g5: 'Data updates about every 5 minutes and the page refreshes on its own. If nothing new arrives for 15 minutes, the card says how long it has been.',
      g6t: 'Note', g6: 'This is measured at the outlet. After travelling through the pipes, the water at your tap is usually a little cooler.',
      trend: 'Trend', trendHint: 'Line: average · band: min–max',
      history: 'History', histHint: 'Daily average · band: daily min–max',
      noData: 'No data in this period', d7: '7 days', d30: '30 days', d90: '90 days', table: 'Daily details',
      org: 'Student Dormitory Committee, NTUT East Campus',
      footer: 'Updates about every 5 minutes. Measured at the hot water outlet, for reference only.',
      outlet: 'Outlet', updated: 'Updated', na: 'Not available right now',
      min: 'Min', max: 'Max', avg: 'Avg', date: 'Date',
      fetched: 'Page refreshed at', unavailable: 'Data isn’t available right now. Please try again later.', lang: '中文',
      stale: function (s) { return '⏳ No update for ' + s; }, minutes: ' min', hours: ' h', days: ' days',
      theme: { system: 'System', light: 'Light', dark: 'Dark' }, themeLabel: 'Change theme, current: ',
    },
  };
  const THEME_ICON = { system: '◐', light: '☀', dark: '☾' };
  const THEME_ORDER = ['system', 'light', 'dark'];

  const state = {
    lang: (function () {
      const saved = load('hw_lang');
      if (saved === 'zh' || saved === 'en') return saved;
      return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    })(),
    theme: THEME_ORDER.indexOf(load('hw_theme')) >= 0 ? load('hw_theme') : 'system',
    range: ['1h', '5h', '12h', '24h'].indexOf(load('hw_range')) >= 0 ? load('hw_range') : '24h',
    days: [7, 30, 90].indexOf(Number(load('hw_days'))) >= 0 ? Number(load('hw_days')) : 30,
    current: null, spark: null, series: null, daily: null,
    trendChart: null, dailyChart: null, ok: true,
  };

  // ── 工具 ────────────────────────────────────────────────────
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* 私密模式 */ } }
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
  function smartTime(ms) {
    const a = parts(ms), b = parts(Date.now());
    return a.year === b.year && a.month === b.month && a.day === b.day ? hhmm(ms) : mmdd(ms) + ' ' + hhmm(ms);
  }
  function ageText(ms) {
    const m = Math.floor(ms / 60000);
    if (m < 60) return m + t('minutes');
    const h = Math.floor(m / 60);
    if (h < 48) return h + t('hours');
    return Math.floor(h / 24) + t('days');
  }

  /** 正式：config.js 的 dataBase（GitHub 靜態 JSON）；開發：?api=http://localhost…（伺服器 API） */
  function resolveSource() {
    try {
      const q = new URLSearchParams(location.search).get('api');
      if (q && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(q)) return { api: q.replace(/\/+$/, '') };
    } catch (e) { /* ignore */ }
    return { base: String(CFG.dataBase || '').replace(/\/+$/, '') };
  }
  async function getJSON(kind, arg) {
    const url = SOURCE.api
      ? SOURCE.api + (kind === 'current' ? '/current' : kind === 'series' ? '/series?range=' + encodeURIComponent(arg) : '/daily?days=' + encodeURIComponent(arg))
      : SOURCE.base + '/' + (kind === 'current' ? 'current' : kind + '-' + arg) + '.json';
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  // ── 主題 ────────────────────────────────────────────────────
  function applyTheme() {
    if (state.theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', state.theme);
    const b = $('theme');
    const name = TEXT[state.lang].theme[state.theme];
    b.textContent = THEME_ICON[state.theme] + ' ' + name;
    b.setAttribute('aria-label', t('themeLabel') + name);
  }

  // ── 目前溫度卡片 ────────────────────────────────────────────
  function sparkSvg(points) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'spark');
    svg.setAttribute('viewBox', '0 0 120 44');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const vals = points.filter(function (p) { return p[1] !== null; });
    if (vals.length < 2) return svg;
    const t0 = vals[0][0], t1 = vals[vals.length - 1][0];
    let lo = Math.min.apply(null, vals.map(function (p) { return p[1]; }));
    let hi = Math.max.apply(null, vals.map(function (p) { return p[1]; }));
    if (hi - lo < 1) { lo -= 0.5; hi += 0.5; }
    const xy = vals.map(function (p) {
      return [((p[0] - t0) / Math.max(1, t1 - t0)) * 118 + 1, 40 - ((p[1] - lo) / (hi - lo)) * 36];
    });
    const d = 'M' + xy.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' L');
    const area = document.createElementNS(NS, 'path');
    area.setAttribute('class', 'area');
    area.setAttribute('d', d + ' L' + xy[xy.length - 1][0].toFixed(1) + ' 44 L' + xy[0][0].toFixed(1) + ' 44 Z');
    const line = document.createElementNS(NS, 'path');
    line.setAttribute('class', 'line');
    line.setAttribute('d', d);
    svg.appendChild(area);
    svg.appendChild(line);
    return svg;
  }

  function renderCards() {
    const box = $('cards');
    box.textContent = '';
    if (!state.current) {
      box.appendChild(el('p', 'empty', t('unavailable')));
      return;
    }
    state.current.dorms.forEach(function (d) {
      const card = el('article', 'card');
      card.style.setProperty('--c', color(d.id));
      const head = el('div', 'card-head');
      head.appendChild(el('span', 'name', dormName(d.id, d.name)));
      head.appendChild(el('span', 'label', t('outlet')));
      card.appendChild(head);

      const body = el('div', 'card-body');
      if (d.outletC === null || !d.capturedAt) {
        body.appendChild(el('div', 'na', t('na')));
      } else {
        const temp = el('div', 'temp', Number(d.outletC).toFixed(1));
        temp.appendChild(el('span', 'unit', '°C'));
        body.appendChild(temp);
      }
      const sp = state.spark && state.spark.dorms[d.id];
      if (sp) body.appendChild(sparkSvg(sp.points.map(function (p) { return [p[0], p[1]]; })));
      card.appendChild(body);

      if (d.outletC !== null) {
        const g = el('div', 'gauge');
        g.setAttribute('role', 'img');
        g.setAttribute('aria-label', fmt1(d.outletC) + '°C');
        const pin = el('span', 'pin');
        const pct = Math.min(100, Math.max(0, (d.outletC - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN) * 100));
        pin.style.left = pct + '%';
        g.appendChild(pin);
        card.appendChild(g);
        const scale = el('div', 'gauge-scale');
        [35, 45, 55, 70].forEach(function (v) { scale.appendChild(el('span', '', v + '°')); });
        card.appendChild(scale);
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

  // ── 圖表 ────────────────────────────────────────────────────
  const TICK_STEP_MIN = { '1h': 10, '5h': 60, '12h': 120, '24h': 180 };
  const TPE_OFFSET_MS = 8 * 3600 * 1000; // 台灣沒有日光節約時間
  function alignedTicks(from, to, stepMin) {
    const step = stepMin * 60000;
    const out = [];
    for (let v = Math.ceil((from + TPE_OFFSET_MS) / step) * step - TPE_OFFSET_MS; v <= to; v += step) out.push({ value: v });
    return out;
  }

  function lineDatasets(dorms, getX) {
    const sets = [];
    DORMS.forEach(function (id) {
      const d = dorms[id];
      if (!d) return;
      const c = color(id);
      const name = dormName(id, d.name);
      sets.push({ label: name + ' min', data: d.points.map(function (p) { return { x: getX(p), y: p.min }; }),
        borderWidth: 0, pointRadius: 0, fill: false, _band: true });
      sets.push({ label: name + ' max', data: d.points.map(function (p) { return { x: getX(p), y: p.max }; }),
        borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c, 0.16), _band: true });
      sets.push({ label: name, data: d.points.map(function (p) { return { x: getX(p), y: p.avg }; }),
        borderColor: c, backgroundColor: c, borderWidth: 2.25, pointRadius: 0, pointHitRadius: 10, tension: 0.3, fill: false });
    });
    return sets;
  }

  function chartOptions(xScale) {
    const text = css('--text'), muted = css('--muted'), grid = css('--border');
    if (window.Chart) Chart.defaults.font.family = '"IBM Plex Mono", ui-monospace, monospace';
    return {
      responsive: true, maintainAspectRatio: false, animation: false, parsing: false, normalized: true,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: Object.assign({ grid: { color: grid, drawTicks: false }, border: { display: false },
          ticks: { color: muted, maxRotation: 0, padding: 8 } }, xScale),
        y: { grid: { color: grid, drawTicks: false }, border: { display: false },
          ticks: { color: muted, padding: 8, callback: function (v) { return v + '°'; } } },
      },
      plugins: {
        legend: { position: 'bottom', labels: { color: text, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 10, padding: 16,
          filter: function (item, data) { return !data.datasets[item.datasetIndex]._band; } } },
        tooltip: {
          backgroundColor: css('--surface'), titleColor: text, bodyColor: text, borderColor: grid, borderWidth: 1,
          padding: 10, displayColors: true, boxPadding: 4,
          filter: function (item) { return !item.dataset._band; },
          callbacks: { label: function (c) { return ' ' + c.dataset.label + '  ' + fmt1(c.parsed.y) + '°C'; } },
        },
      },
    };
  }

  function renderTrend() {
    const s = state.series;
    const statsBox = $('trend-stats');
    statsBox.textContent = '';
    if (state.trendChart) { state.trendChart.destroy(); state.trendChart = null; }
    const hasData = s && DORMS.some(function (id) { return s.dorms[id] && s.dorms[id].points.length; });
    $('trend-empty').hidden = !!hasData || !s;
    if (!s || !window.Chart) return;

    const dorms = {};
    DORMS.forEach(function (id) {
      const d = s.dorms[id];
      if (d) dorms[id] = { name: d.name, points: d.points.map(function (p) { return { t: p[0], avg: p[1], min: p[2], max: p[3] }; }) };
    });
    if (hasData) {
      state.trendChart = new Chart($('trend-chart'), {
        type: 'line',
        data: { datasets: lineDatasets(dorms, function (p) { return p.t; }) },
        options: chartOptions({
          type: 'linear', min: s.from, max: s.to,
          afterBuildTicks: function (axis) { axis.ticks = alignedTicks(s.from, s.to, TICK_STEP_MIN[s.range] || 60); },
          ticks: { color: css('--muted'), maxRotation: 0, padding: 8, autoSkip: true, autoSkipPadding: 12,
            callback: function (v) { return hhmm(v); } },
        }),
      });
    }
    DORMS.forEach(function (id) {
      const d = s.dorms[id];
      if (!d) return;
      const st = d.stats;
      const box = el('div', 'stat');
      box.style.setProperty('--c', color(id));
      const title = el('div', 'stat-title');
      title.appendChild(el('i'));
      title.appendChild(document.createTextNode(dormName(id, d.name)));
      box.appendChild(title);
      if (!st.count) {
        box.appendChild(el('div', 'hint', t('noData')));
      } else {
        const row = el('div', 'stat-row');
        [['min', st.min], ['avg', st.avg], ['max', st.max]].forEach(function (x) {
          const c = el('div');
          c.appendChild(el('small', '', t(x[0])));
          c.appendChild(el('span', 'stat-num', fmt1(x[1]) + '°'));
          row.appendChild(c);
        });
        box.appendChild(row);
      }
      statsBox.appendChild(box);
    });
  }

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
      if (d) dorms[id] = { name: d.name, points: d.days.map(function (x, i) { return { i: i, avg: x.avg, min: x.min, max: x.max }; }) };
    });
    state.dailyChart = new Chart($('daily-chart'), {
      type: 'line',
      data: { datasets: lineDatasets(dorms, function (p) { return p.i; }) },
      options: chartOptions({
        type: 'linear', min: 0, max: Math.max(0, dates.length - 1),
        ticks: { color: css('--muted'), maxRotation: 0, padding: 8, autoSkipPadding: 16, stepSize: 1,
          callback: function (v) { const d = dates[v]; return d ? d.slice(5).replace('-', '/') : ''; } },
      }),
    });

    const head = el('tr');
    head.appendChild(el('th', '', t('date')));
    DORMS.forEach(function (id) {
      const d = s.dorms[id];
      if (!d) return;
      const n = dormName(id, d.name);
      ['min', 'max', 'avg'].forEach(function (k) { head.appendChild(el('th', '', n + ' ' + t(k))); });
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

  // ── 文字與狀態 ──────────────────────────────────────────────
  function applyText() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : 'en';
    document.title = t('title');
    document.querySelectorAll('[data-i18n]').forEach(function (n) {
      const v = t(n.getAttribute('data-i18n'));
      if (typeof v === 'string') n.textContent = v;
    });
    $('footer-note').textContent = t('footer');
    $('lang').textContent = t('lang');
    document.querySelectorAll('#ranges [data-range]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-range') === state.range));
    });
    document.querySelectorAll('#days [data-days]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-days')) === state.days));
    });
    applyTheme();
  }

  function renderStatus() {
    $('status').textContent = state.ok ? t('fetched') + ' ' + hhmm(Date.now()) : t('unavailable');
    $('live-dot').classList.toggle('off', !state.ok);
  }

  function renderAll() {
    applyText();
    renderCards();
    renderTrend();
    renderDaily();
    renderStatus();
  }

  // ── 資料讀取 ────────────────────────────────────────────────
  async function refresh(what) {
    const jobs = [];
    if (what.current) {
      jobs.push(getJSON('current').then(function (d) { state.current = d; }));
      jobs.push(getJSON('series', '1h').then(function (d) { state.spark = d; }));
    }
    if (what.series) jobs.push(getJSON('series', state.range).then(function (d) { state.series = d; }));
    if (what.daily) jobs.push(getJSON('daily', state.days).then(function (d) { state.daily = d; }));
    const results = await Promise.allSettled(jobs);
    state.ok = results.every(function (r) { return r.status === 'fulfilled'; });
    renderAll();
  }

  $('lang').addEventListener('click', function () {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    save('hw_lang', state.lang);
    renderAll();
  });
  $('theme').addEventListener('click', function () {
    state.theme = THEME_ORDER[(THEME_ORDER.indexOf(state.theme) + 1) % THEME_ORDER.length];
    save('hw_theme', state.theme);
    renderAll(); // 圖表顏色取自 CSS 變數，要重畫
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

  // 定時更新；分頁在背景時暫停，回到前景時立即更新
  setInterval(function () { if (!document.hidden) refresh({ current: true, series: true }); }, REFRESH_MS);
  setInterval(function () { if (!document.hidden) refresh({ daily: true }); }, 30 * 60 * 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refresh({ current: true, series: true });
  });
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () { if (state.theme === 'system') renderAll(); });
  }

  applyText();
  refresh({ current: true, series: true, daily: true });
})();
