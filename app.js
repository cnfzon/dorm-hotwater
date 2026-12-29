"use strict";
(function () {
    'use strict';
    const CFG = window.HOTWATER_CONFIG || {};
    const SOURCE = resolveSource();
    const REFRESH_MS = Math.max(30, Number(CFG.refreshSeconds) || 120) * 1000;
    const STALE_MS = Math.max(5, Number(CFG.staleMinutes) || 15) * 60000;
    const TZ = 'Asia/Taipei';
    const DORMS = ['dorm_1', 'dorm_2'];
    const SCALE_MIN = 35, SCALE_MAX = 70;
    const THERMAL = [[35, '#2f7cc4'], [45, '#4bb3a4'], [52, '#f2b33d'], [58, '#ee7a2e'], [66, '#d9362b']];
    const PERIOD = window.HotwaterPeriod;
    const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TEXT = {
        zh: {
            skip: '跳到主要內容', title: '北科東宿舍熱水溫度', lede: '一舍、二舍熱水出水口的溫度，約每 5 分鐘更新。', now: '目前出水溫度',
            tSystem: '系統', tLight: '淺色', tDark: '深色', themeGroup: '主題',
            guideTitle: '怎麼看這個網頁？',
            g1t: '大數字與底色', g1: '熱水離開儲槽時的溫度。底色跟著溫度變化：越接近紅色越熱，越接近藍色越涼。',
            g2t: '更新時間', g2: '這筆溫度量測的時間；不是今天的資料會加上日期。超過 15 分鐘沒有新資料時，會標出已經多久沒有更新。',
            g3t: '溫度變化', g3: '切換 1、5、12、24 小時。線是平均溫度，淡色範圍是這段時間的最低到最高；按住或滑過圖表可看精確數值。',
            g4t: '每日紀錄', g4: '每天的最低、最高與平均，可切換 7、30、90 天；展開「每日明細」看表格。',
            g5t: '實際用水', g5: '這是出水口的溫度，熱水經過管線到各樓層後，水龍頭的溫度通常會再低一些。',
            trend: '溫度變化', trendNote: '線為平均溫度，淡色範圍為最低到最高。',
            pick: '選日期', pickGroup: '選擇日期', pFrom: '開始日期', pTo: '到', pEnd: '結束日期',
            pPrev: function (n) { return n === 1 ? '前一天' : '往前 ' + n + ' 天'; }, pNext: function (n) { return n === 1 ? '後一天' : '往後 ' + n + ' 天'; },
            gpt: '選日期', gp: '看過去某一天或一段期間。只看一天時，兩個日期選同一天；網址會跟著改變，可以直接複製分享。',
            r1h: '1 小時', r5h: '5 小時', r12h: '12 小時', r24h: '24 小時',
            history: '每日紀錄', histNote: '每天的平均溫度，淡色範圍為當天最低到最高。',
            d7: '7 天', d30: '30 天', d90: '90 天', table: '每日明細',
            noData: '這段時間沒有資料。', org: '北科大東校區宿舍自治委員會',
            outlet: '出水溫度', updated: function (s) { return s + ' 更新'; }, na: '暫時無法提供',
            sparkCap: '最近 1 小時', min: '最低', max: '最高', avg: '平均', date: '日期',
            fetched: function (s) { return '頁面在 ' + s + ' 取得最新資料'; },
            unavailable: '暫時讀不到資料，頁面會自動重試；也可以稍後重新整理。',
            stale: function (s) { return '已 ' + s + '沒有更新'; }, minutes: ' 分鐘', hours: ' 小時', days: ' 天',
            lang: 'English', langCode: 'en',
            perPage: '每頁顯示', daysUnit: '天', prev: '較新', next: '較舊', pagerLabel: '每日明細分頁',
            pageInfo: function (a, b, n) { return '第 ' + a + '–' + b + ' 天，共 ' + n + ' 天'; },
            contactTitle: '聯絡宿委會', contactNote: '熱水、報修或宿舍生活的問題，都可以透過下面的管道找我們。',
            lineName: 'LINE 官方帳號', lineDesc: '查熱水、包裹、報修，或找真人客服', lineCta: '加入好友',
            igDesc: '@ntutsdc_：活動與公告', igCta: '前往追蹤',
        },
        en: {
            skip: 'Skip to content', title: 'NTUT East Dorm hot water', lede: 'Outlet temperature for Dorm 1 and Dorm 2, updated about every 5 minutes.', now: 'Outlet temperature now',
            tSystem: 'System', tLight: 'Light', tDark: 'Dark', themeGroup: 'Theme',
            guideTitle: 'How to read this page',
            g1t: 'Number and color', g1: 'The temperature of hot water leaving the tank. The background follows it: redder is hotter, bluer is cooler.',
            g2t: 'Update time', g2: 'When the reading was taken; older readings include the date. If nothing new arrives for 15 minutes, the panel says how long it has been.',
            g3t: 'Temperature change', g3: 'Switch between 1, 5, 12 and 24 hours. The line is the average; the shaded band is the range from lowest to highest. Hover or press and hold for exact values.',
            g4t: 'Daily record', g4: 'Daily lowest, highest and average for 7, 30 or 90 days. Open "Daily details" for the table.',
            g5t: 'At your tap', g5: 'This is measured at the outlet. After travelling through the pipes, the water at your tap is usually a little cooler.',
            trend: 'Temperature change', trendNote: 'Line: average. Shaded band: lowest to highest.',
            pick: 'Pick dates', pickGroup: 'Pick dates', pFrom: 'Start date', pTo: 'to', pEnd: 'End date',
            pPrev: function (n) { return n === 1 ? 'Previous day' : 'Back ' + n + ' days'; }, pNext: function (n) { return n === 1 ? 'Next day' : 'Forward ' + n + ' days'; },
            gpt: 'Pick dates', gp: 'See a past day or a period. For a single day, set both dates to the same day. The address changes with it, so you can copy and share it.',
            r1h: '1 hour', r5h: '5 hours', r12h: '12 hours', r24h: '24 hours',
            history: 'Daily record', histNote: 'Daily average. Shaded band: the day’s lowest to highest.',
            d7: '7 days', d30: '30 days', d90: '90 days', table: 'Daily details',
            noData: 'No data in this period.', org: 'Student Dormitory Committee, NTUT East Campus',
            outlet: 'Outlet', updated: function (s) { return 'Updated ' + s; }, na: 'Not available right now',
            sparkCap: 'Last hour', min: 'Low', max: 'High', avg: 'Avg', date: 'Date',
            fetched: function (s) { return 'Latest data fetched at ' + s; },
            unavailable: 'Can’t load the data right now. The page retries on its own, or refresh later.',
            stale: function (s) { return 'No update for ' + s; }, minutes: ' min', hours: ' h', days: ' days',
            lang: '中文', langCode: 'zh-Hant',
            perPage: 'Show', daysUnit: 'days per page', prev: 'Newer', next: 'Older', pagerLabel: 'Daily details pages',
            pageInfo: function (a, b, n) { return 'Days ' + a + '–' + b + ' of ' + n; },
            contactTitle: 'Contact the committee', contactNote: 'Questions about hot water, repairs or dorm life? Reach us here.',
            lineName: 'LINE official account', lineDesc: 'Hot water, packages, repairs, or talk to staff', lineCta: 'Add friend',
            igDesc: '@ntutsdc_: events and announcements', igCta: 'Follow',
        },
    };
    const THEMES = ['system', 'light', 'dark'];
    const state = {
        lang: (function () {
            const saved = load('hw_lang');
            if (saved === 'zh' || saved === 'en')
                return saved;
            return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
        })(),
        theme: THEMES.indexOf(load('hw_theme')) >= 0 ? load('hw_theme') : 'system',
        range: ['1h', '5h', '12h', '24h'].indexOf(load('hw_range')) >= 0 ? load('hw_range') : '24h',
        days: [7, 30, 90].indexOf(Number(load('hw_days'))) >= 0 ? Number(load('hw_days')) : 30,
        pageSize: [7, 14, 30].indexOf(Number(load('hw_page_size'))) >= 0 ? Number(load('hw_page_size')) : 7,
        page: 0,
        current: null, spark: null, series: null, daily: null,
        picked: null, pickedData: null, pickFailed: false, first: null,
        trendChart: null, dailyChart: null, ok: true, firstPaint: true,
    };
    function load(k) { try {
        return localStorage.getItem(k);
    }
    catch (e) {
        return null;
    } }
    function save(k, v) { try {
        localStorage.setItem(k, String(v));
    }
    catch (e) { } }
    function t(key) { return TEXT[state.lang][key]; }
    function $(id) { return document.getElementById(id); }
    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls)
            n.className = cls;
        if (text !== undefined)
            n.textContent = text;
        return n;
    }
    function svgEl(markup) {
        const wrap = document.createElement('span');
        wrap.innerHTML = markup;
        return wrap.firstChild;
    }
    function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
    function seriesColor(id) { return css(id === 'dorm_1' ? '--s1' : '--s2'); }
    const DASH = { dorm_1: [], dorm_2: [7, 5] };
    function alpha(hex, a) {
        const m = /^#?([0-9a-f]{6})$/i.exec(hex);
        if (!m)
            return hex;
        const n = parseInt(m[1], 16);
        return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    function fmt1(v) { return v === null || v === undefined ? '—' : Number(v).toFixed(1); }
    function dormName(id, names) { return names && names[state.lang] ? names[state.lang] : id; }
    function thermal(v) {
        if (v <= THERMAL[0][0])
            return THERMAL[0][1];
        for (let i = 1; i < THERMAL.length; i++) {
            if (v <= THERMAL[i][0]) {
                const a = THERMAL[i - 1], b = THERMAL[i];
                const k = (v - a[0]) / (b[0] - a[0]);
                const ca = parseInt(a[1].slice(1), 16), cb = parseInt(b[1].slice(1), 16);
                const ch = function (s) { return Math.round(((ca >> s) & 255) + (((cb >> s) & 255) - ((ca >> s) & 255)) * k); };
                return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
            }
        }
        return THERMAL[THERMAL.length - 1][1];
    }
    const fmtParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
    });
    function parts(ms) {
        const o = {};
        fmtParts.formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
        if (o.hour === '24')
            o.hour = '00';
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
        if (m < 60)
            return m + t('minutes');
        const h = Math.floor(m / 60);
        if (h < 48)
            return h + t('hours');
        return Math.floor(h / 24) + t('days');
    }
    function resolveSource() {
        try {
            const q = new URLSearchParams(location.search).get('api');
            if (q && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(q))
                return { api: q.replace(/\/+$/, '') };
        }
        catch (e) { }
        return { base: String(CFG.dataBase || '').replace(/\/+$/, '') };
    }
    async function getJSON(kind, arg) {
        const url = SOURCE.api
            ? SOURCE.api + (kind === 'current' ? '/current' : kind === 'day' ? '/day?date=' + arg : kind === 'series' ? '/series?range=' + encodeURIComponent(arg) : '/daily?days=' + encodeURIComponent(arg))
            : SOURCE.base + '/' + (kind === 'current' ? 'current' : kind === 'day' ? 'day/' + arg : kind + '-' + arg) + '.json';
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) {
            const err = new Error('HTTP ' + res.status);
            err.status = res.status;
            throw err;
        }
        return res.json();
    }
    const archive = PERIOD.createSource({
        index: function () { return getJSON('daily', 'all'); },
        day: function (date) { return getJSON('day', date); },
        daily: function (d) { return { o: d.days }; },
        columns: function (d) { return { o: d }; },
    });
    function applyTheme() {
        if (state.theme === 'system')
            document.documentElement.removeAttribute('data-theme');
        else
            document.documentElement.setAttribute('data-theme', state.theme);
        $('theme').setAttribute('aria-label', t('themeGroup'));
        document.querySelectorAll('[data-theme-opt]').forEach(function (b) {
            const on = b.getAttribute('data-theme-opt') === state.theme;
            b.setAttribute('aria-checked', String(on));
            b.tabIndex = on ? 0 : -1;
        });
    }
    function sparkSvg(points) {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'spark');
        svg.setAttribute('viewBox', '0 0 132 52');
        svg.setAttribute('width', '132');
        svg.setAttribute('height', '52');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('aria-hidden', 'true');
        const vals = points.filter(function (p) { return p[1] !== null; });
        if (vals.length < 2)
            return svg;
        const t0 = vals[0][0], t1 = vals[vals.length - 1][0];
        let lo = Math.min.apply(null, vals.map(function (p) { return p[1]; }));
        let hi = Math.max.apply(null, vals.map(function (p) { return p[1]; }));
        if (hi - lo < 1) {
            lo -= 0.5;
            hi += 0.5;
        }
        const d = 'M' + vals.map(function (p) {
            const x = ((p[0] - t0) / Math.max(1, t1 - t0)) * 128 + 2;
            const y = 48 - ((p[1] - lo) / (hi - lo)) * 44;
            return x.toFixed(1) + ' ' + y.toFixed(1);
        }).join(' L');
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', d);
        svg.appendChild(path);
        return svg;
    }
    const CLOCK = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    function renderDorms() {
        const box = $('dorms');
        box.textContent = '';
        if (!state.current) {
            const p = el('p', 'dorm', t('unavailable'));
            box.appendChild(p);
            return;
        }
        state.current.dorms.forEach(function (d) {
            const has = d.outletC !== null && d.capturedAt;
            const panel = el('section', 'dorm');
            panel.setAttribute('aria-label', dormName(d.id, d.name));
            if (has)
                panel.style.setProperty('--t', thermal(d.outletC));
            const name = el('h3', 'dorm-name', dormName(d.id, d.name));
            name.appendChild(el('small', '', t('outlet')));
            panel.appendChild(name);
            const reading = el('div', 'reading');
            if (has) {
                const temp = el('div', 'temp', Number(d.outletC).toFixed(1));
                temp.appendChild(el('span', 'deg', '°C'));
                reading.appendChild(temp);
            }
            else {
                reading.appendChild(el('div', 'na', t('na')));
            }
            const sp = state.spark && state.spark.dorms[d.id];
            if (sp && sp.points.length > 1) {
                const wrap = el('div');
                wrap.appendChild(sparkSvg(sp.points.map(function (p) { return [p[0], p[1]]; })));
                wrap.appendChild(el('span', 'spark-cap', t('sparkCap')));
                reading.appendChild(wrap);
            }
            panel.appendChild(reading);
            if (has) {
                const scale = el('div', 'scale');
                const bar = el('div', 'scale-bar');
                bar.setAttribute('aria-hidden', 'true');
                const mark = el('span', 'scale-mark');
                const pct = Math.min(100, Math.max(0, (d.outletC - SCALE_MIN) / (SCALE_MAX - SCALE_MIN) * 100));
                mark.style.left = pct + '%';
                if (state.firstPaint && !REDUCED)
                    mark.classList.add('enter');
                bar.appendChild(mark);
                scale.appendChild(bar);
                const ticks = el('div', 'scale-ticks');
                ticks.setAttribute('aria-hidden', 'true');
                [35, 45, 55, 70].forEach(function (v) {
                    const tick = el('span', '', v + '°');
                    const at = (v - SCALE_MIN) / (SCALE_MAX - SCALE_MIN) * 100;
                    tick.style.left = at + '%';
                    if (at === 0)
                        tick.className = 'start';
                    else if (at === 100)
                        tick.className = 'end';
                    ticks.appendChild(tick);
                });
                scale.appendChild(ticks);
                panel.appendChild(scale);
            }
            if (d.capturedAt) {
                const at = Date.parse(d.capturedAt);
                panel.appendChild(el('div', 'meta', TEXT[state.lang].updated(smartTime(at))));
                const age = Date.now() - at;
                if (age > STALE_MS) {
                    const s = el('div', 'stale');
                    s.appendChild(svgEl(CLOCK));
                    s.appendChild(document.createTextNode(TEXT[state.lang].stale(ageText(age))));
                    panel.appendChild(s);
                }
            }
            box.appendChild(panel);
        });
        if (state.current)
            state.firstPaint = false;
    }
    const TICK_STEP_MIN = { '1h': 10, '5h': 60, '12h': 120, '24h': 180 };
    const TPE_OFFSET_MS = 8 * 3600 * 1000;
    function alignedTicks(from, to, stepMin) {
        const step = stepMin * 60000;
        const out = [];
        for (let v = Math.ceil((from + TPE_OFFSET_MS) / step) * step - TPE_OFFSET_MS; v <= to; v += step)
            out.push({ value: v });
        return out;
    }
    const endLabels = {
        id: 'endLabels',
        afterDatasetsDraw: function (chart) {
            const ctx = chart.ctx;
            ctx.save();
            ctx.font = '700 13px "Noto Sans TC", sans-serif';
            ctx.textBaseline = 'middle';
            const placed = [];
            chart.data.datasets.forEach(function (ds, i) {
                if (ds._band || !ds._name)
                    return;
                const meta = chart.getDatasetMeta(i);
                const pts = meta.data.filter(function (p) { return p && !p.skip; });
                if (!pts.length)
                    return;
                const last = pts[pts.length - 1];
                let y = last.y;
                placed.forEach(function (py) { if (Math.abs(py - y) < 16)
                    y = py + (y >= py ? 16 : -16); });
                placed.push(y);
                const w = ctx.measureText(ds._name).width;
                const x = Math.min(last.x + 6, chart.chartArea.right - w - 2);
                ctx.fillStyle = css('--paper');
                ctx.fillRect(x - 3, y - 9, w + 6, 18);
                ctx.fillStyle = ds.borderColor;
                ctx.fillText(ds._name, x, y);
            });
            ctx.restore();
        },
    };
    function lineDatasets(dorms, getX) {
        const sets = [];
        DORMS.forEach(function (id) {
            const d = dorms[id];
            if (!d)
                return;
            const c = seriesColor(id);
            const name = dormName(id, d.name);
            sets.push({ label: name + ' min', data: d.points.map(function (p) { return { x: getX(p), y: p.min }; }),
                borderWidth: 0, pointRadius: 0, fill: false, _band: true });
            sets.push({ label: name + ' max', data: d.points.map(function (p) { return { x: getX(p), y: p.max }; }),
                borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c, 0.14), _band: true });
            sets.push({ label: name, _name: name, data: d.points.map(function (p) { return { x: getX(p), y: p.avg }; }),
                borderColor: c, backgroundColor: c, borderWidth: 2.25, borderDash: DASH[id], pointRadius: 0, pointHitRadius: 12,
                tension: 0.3, fill: false });
        });
        return sets;
    }
    function chartOptions(xScale, titleOf) {
        const ink = css('--ink'), pipe = css('--pipe'), rule = css('--rule');
        if (window.Chart)
            Chart.defaults.font.family = '"Noto Sans TC", system-ui, sans-serif';
        return {
            responsive: true, maintainAspectRatio: false, animation: false, parsing: false, normalized: true,
            layout: { padding: { right: 46 } },
            interaction: { mode: 'index', intersect: false },
            scales: {
                x: Object.assign({ grid: { display: false }, border: { color: rule }, ticks: { color: pipe, maxRotation: 0, padding: 6 } }, xScale),
                y: { grid: { color: rule, drawTicks: false }, border: { display: false },
                    ticks: { color: pipe, padding: 8, callback: function (v) { return v + '°'; } } },
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: css('--paper'), titleColor: ink, bodyColor: ink, borderColor: rule, borderWidth: 1,
                    padding: 10, boxPadding: 4,
                    filter: function (item) { return !item.dataset._band; },
                    callbacks: {
                        title: function (items) { return items.length ? titleOf(items[0].parsed.x) : ''; },
                        label: function (c) { return ' ' + c.dataset.label + '  ' + fmt1(c.parsed.y) + '°C'; },
                    },
                },
            },
        };
    }
    function lineSwatch(id) {
        const dash = DASH[id].length ? ' stroke-dasharray="5 4"' : '';
        const s = svgEl('<svg width="26" height="8" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24" stroke-width="2.5"' + dash + '/></svg>');
        s.style.color = seriesColor(id);
        return s;
    }
    function trendView() {
        const p = state.pickedData;
        if (state.picked) {
            if (!p)
                return null;
            const dorms = {};
            DORMS.forEach(function (id) { if (p.dorms[id])
                dorms[id] = p.dorms[id].o; });
            return { from: p.from, to: p.to, dorms: dorms, title: function (v) { return PERIOD.title(p, v); },
                ticks: function () { return PERIOD.ticks(p); }, tickLabel: function (v) { return PERIOD.tickLabel(p, v); } };
        }
        const s = state.series;
        if (!s)
            return null;
        const dorms = {};
        DORMS.forEach(function (id) {
            const d = s.dorms[id];
            if (d)
                dorms[id] = { name: d.name, stats: d.stats, points: d.points.map(function (x) { return { t: x[0], avg: x[1], min: x[2], max: x[3] }; }) };
        });
        return { from: s.from, to: s.to, dorms: dorms, title: smartTime,
            ticks: function () { return alignedTicks(s.from, s.to, TICK_STEP_MIN[s.range] || 60); }, tickLabel: hhmm };
    }
    function renderTrend() {
        const s = trendView();
        const statsBox = $('trend-stats');
        statsBox.textContent = '';
        if (state.trendChart) {
            state.trendChart.destroy();
            state.trendChart = null;
        }
        const hasData = s && DORMS.some(function (id) { return s.dorms[id] && s.dorms[id].points.length; });
        const failed = state.picked && state.pickFailed;
        $('trend-empty').hidden = !!hasData || (!s && !failed);
        $('trend-empty').textContent = t(failed ? 'unavailable' : 'noData');
        if (!s || !window.Chart)
            return;
        if (hasData) {
            state.trendChart = new Chart($('trend-chart'), {
                type: 'line',
                data: { datasets: lineDatasets(s.dorms, function (p) { return p.t; }) },
                options: chartOptions({
                    type: 'linear', min: s.from, max: s.to,
                    afterBuildTicks: function (axis) { axis.ticks = s.ticks(); },
                    ticks: { color: css('--pipe'), maxRotation: 0, padding: 6, autoSkip: true, autoSkipPadding: 12,
                        callback: function (v) { return s.tickLabel(v); } },
                }, s.title),
                plugins: [endLabels],
            });
        }
        DORMS.forEach(function (id) {
            const d = s.dorms[id];
            if (!d)
                return;
            const st = d.stats;
            const row = el('div', 'stat');
            const key = el('span', 'stat-key');
            key.appendChild(lineSwatch(id));
            key.appendChild(document.createTextNode(dormName(id, d.name)));
            row.appendChild(key);
            const vals = el('span', 'stat-vals');
            if (!st.count) {
                vals.textContent = t('noData');
            }
            else {
                [['min', st.min], ['avg', st.avg], ['max', st.max]].forEach(function (x) {
                    const v = el('span');
                    v.appendChild(el('small', '', t(x[0])));
                    v.appendChild(document.createTextNode(fmt1(x[1]) + '°C'));
                    vals.appendChild(v);
                });
            }
            row.appendChild(vals);
            statsBox.appendChild(row);
        });
    }
    function renderDaily() {
        const s = state.daily;
        if (state.dailyChart) {
            state.dailyChart.destroy();
            state.dailyChart = null;
        }
        const table = $('daily-table');
        table.textContent = '';
        if (!s || !window.Chart)
            return;
        const dates = (s.dorms.dorm_1 || s.dorms.dorm_2).days.map(function (d) { return d.date; });
        const dorms = {};
        DORMS.forEach(function (id) {
            const d = s.dorms[id];
            if (d)
                dorms[id] = { name: d.name, points: d.days.map(function (x, i) { return { i: i, avg: x.avg, min: x.min, max: x.max }; }) };
        });
        const dayLabel = function (i) { const d = dates[i]; return d ? d.slice(5).replace('-', '/') : ''; };
        state.dailyChart = new Chart($('daily-chart'), {
            type: 'line',
            data: { datasets: lineDatasets(dorms, function (p) { return p.i; }) },
            options: chartOptions({
                type: 'linear', min: 0, max: Math.max(0, dates.length - 1),
                ticks: { color: css('--pipe'), maxRotation: 0, padding: 6, autoSkipPadding: 16, stepSize: 1,
                    callback: dayLabel },
            }, dayLabel),
            plugins: [endLabels],
        });
        const head = el('tr');
        head.appendChild(el('th', '', t('date')));
        DORMS.forEach(function (id) {
            const d = s.dorms[id];
            if (!d)
                return;
            const n = dormName(id, d.name);
            ['min', 'max', 'avg'].forEach(function (k) { head.appendChild(el('th', '', n + ' ' + t(k))); });
        });
        const thead = el('thead');
        thead.appendChild(head);
        table.appendChild(thead);
        const order = [];
        for (let i = dates.length - 1; i >= 0; i--) {
            if (DORMS.some(function (id) { return s.dorms[id] && s.dorms[id].days[i].count; }))
                order.push(i);
        }
        const pages = Math.max(1, Math.ceil(order.length / state.pageSize));
        state.page = Math.min(Math.max(0, state.page), pages - 1);
        const start = state.page * state.pageSize;
        const shown = order.slice(start, start + state.pageSize);
        $('page-info').textContent = TEXT[state.lang].pageInfo(start + 1, start + shown.length, order.length);
        $('page-prev').disabled = state.page === 0;
        $('page-next').disabled = state.page >= pages - 1;
        $('page-size').value = String(state.pageSize);
        $('pager').hidden = pages <= 1 && order.length <= 7;
        const tbody = el('tbody');
        for (const i of shown) {
            const tr = el('tr');
            tr.appendChild(el('td', '', dates[i].replace(/-/g, '/')));
            DORMS.forEach(function (id) {
                const d = s.dorms[id];
                if (!d)
                    return;
                const x = d.days[i];
                [x.min, x.max, x.avg].forEach(function (v) { tr.appendChild(el('td', '', fmt1(v))); });
            });
            tbody.appendChild(tr);
        }
        table.appendChild(tbody);
    }
    function applyText() {
        document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : 'en';
        document.title = t('title');
        document.querySelectorAll('[data-i18n]').forEach(function (n) {
            const v = t(n.getAttribute('data-i18n'));
            if (typeof v === 'string')
                n.textContent = v;
        });
        const langBtn = $('lang');
        langBtn.textContent = t('lang');
        langBtn.setAttribute('lang', t('langCode'));
        document.querySelectorAll('#ranges [data-range]').forEach(function (b) {
            b.setAttribute('aria-pressed', String(!state.picked && b.getAttribute('data-range') === state.range));
        });
        document.querySelectorAll('#days [data-days]').forEach(function (b) {
            b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-days')) === state.days));
        });
        $('pager').setAttribute('aria-label', t('pagerLabel'));
        $('period').setAttribute('aria-label', t('pickGroup'));
        picker.render(state.first, state.picked, { prev: t('pPrev'), next: t('pNext') });
        applyTheme();
    }
    function renderStatus() {
        $('status').textContent = state.ok ? TEXT[state.lang].fetched(hhmm(Date.now())) : t('unavailable');
    }
    function renderAll() {
        applyText();
        renderDorms();
        renderTrend();
        renderDaily();
        renderStatus();
    }
    async function refresh(what) {
        const jobs = [];
        if (what.current) {
            jobs.push(getJSON('current').then(function (d) { state.current = d; }));
            jobs.push(getJSON('series', '1h').then(function (d) { state.spark = d; }));
        }
        if (what.series && !state.picked) {
            const range = state.range;
            jobs.push(getJSON('series', range).then(function (d) { if (state.range === range)
                state.series = d; }));
        }
        if (what.series && state.picked)
            jobs.push(loadPicked());
        if (what.daily)
            jobs.push(getJSON('daily', state.days).then(function (d) { state.daily = d; }));
        const results = await Promise.allSettled(jobs);
        state.ok = results.every(function (r) { return r.status === 'fulfilled'; });
        if (what.series)
            $('trend-chart').parentNode.removeAttribute('aria-busy');
        renderAll();
    }
    const picker = PERIOD.createPicker(pick);
    function pick(p) {
        state.picked = p;
        state.pickFailed = false;
        if (!p)
            state.pickedData = null;
        history.replaceState(null, '', p ? '#date=' + PERIOD.format(p) : location.pathname + location.search);
        applyText();
        $('trend-chart').parentNode.setAttribute('aria-busy', 'true');
        return refresh({ series: true });
    }
    async function loadPicked() {
        const p = state.picked;
        try {
            const d = await archive.load(p);
            if (state.picked === p) {
                state.pickedData = d;
                state.pickFailed = false;
            }
        }
        catch (e) {
            if (state.picked !== p)
                return;
            if (!state.pickedData || state.pickedData.period !== p) {
                state.pickedData = null;
                state.pickFailed = true;
            }
            throw e;
        }
    }
    async function openArchive() {
        if (!state.first) {
            try {
                state.first = await archive.first();
            }
            catch (e) {
                return;
            }
            applyText();
        }
        const m = /[#&]date=([\d,-]+)/.exec(location.hash);
        const p = m && PERIOD.parse(m[1]);
        if (p && !state.picked)
            pick(PERIOD.clamp(p, state.first));
    }
    $('lang').addEventListener('click', function () {
        state.lang = state.lang === 'zh' ? 'en' : 'zh';
        save('hw_lang', state.lang);
        renderAll();
    });
    function setTheme(mode) {
        state.theme = mode;
        save('hw_theme', mode);
        renderAll();
    }
    $('theme').addEventListener('click', function (e) {
        const b = e.target.closest('[data-theme-opt]');
        if (b)
            setTheme(b.getAttribute('data-theme-opt'));
    });
    $('theme').addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')
            return;
        e.preventDefault();
        const i = THEMES.indexOf(state.theme) + (e.key === 'ArrowRight' ? 1 : -1);
        setTheme(THEMES[(i + THEMES.length) % THEMES.length]);
        document.querySelector('[data-theme-opt="' + state.theme + '"]').focus();
    });
    $('ranges').addEventListener('click', function (e) {
        if (e.target.closest('[data-pick]')) {
            const day = PERIOD.add(PERIOD.today(), -1);
            if (!state.picked)
                pick(PERIOD.clamp({ from: day, to: day }, state.first));
            return;
        }
        const b = e.target.closest('[data-range]');
        if (!b)
            return;
        state.range = b.getAttribute('data-range');
        save('hw_range', state.range);
        if (state.picked)
            pick(null);
        else
            refresh({ series: true });
    });
    $('days').addEventListener('click', function (e) {
        const b = e.target.closest('[data-days]');
        if (!b)
            return;
        state.days = Number(b.getAttribute('data-days'));
        state.page = 0;
        save('hw_days', state.days);
        refresh({ daily: true });
    });
    $('page-size').addEventListener('change', function (e) {
        state.pageSize = Number(e.target.value) || 7;
        state.page = 0;
        save('hw_page_size', state.pageSize);
        renderDaily();
    });
    $('page-prev').addEventListener('click', function () { state.page--; renderDaily(); });
    $('page-next').addEventListener('click', function () { state.page++; renderDaily(); });
    setInterval(function () { if (!document.hidden) {
        refresh({ current: true, series: true });
        openArchive();
    } }, REFRESH_MS);
    setInterval(function () { if (!document.hidden)
        refresh({ daily: true }); }, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden)
            refresh({ current: true, series: true });
    });
    if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        if (mq.addEventListener)
            mq.addEventListener('change', function () { if (state.theme === 'system')
                renderAll(); });
    }
    applyText();
    refresh({ current: true, series: true, daily: true });
    openArchive();
})();
