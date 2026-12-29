"use strict";
(function () {
    'use strict';
    const CFG = window.HOTWATER_CONFIG || {};
    const SOURCE = resolveSource();
    const REFRESH_MS = Math.max(60, Number(CFG.refreshSeconds) || 120) * 1000;
    const STALE_MS = Math.max(5, Number(CFG.staleMinutes) || 15) * 60000;
    const TZ = 'Asia/Taipei';
    const PERIOD = window.HotwaterPeriod;
    const NS = 'http://www.w3.org/2000/svg';
    const THERMAL = [[35, '#2f7cc4'], [45, '#4bb3a4'], [52, '#f2b33d'], [58, '#ee7a2e'], [66, '#d9362b']];
    const LAYOUT = {
        dorm_1: {
            h: 770,
            pipes: [
                { kind: 'use', d: 'M1055 150 V60 H40 V740 H1105' },
                { kind: 'hot', d: 'M285 250 H330 V360 H1160' },
                { kind: 'hot', d: 'M515 340 V360 M785 340 V360 M1055 340 V360' },
                { kind: 'hot', d: 'M285 520 H330 V600 H1160' },
                { kind: 'ret', d: 'M285 300 H360 V680 H1160 V600' },
                { kind: 'ret', d: 'M360 420 H1105' },
                { kind: 'ret', d: 'M360 470 H470 M360 530 H470 M360 590 H470 M470 470 V590' },
                { kind: 'ret', d: 'M285 560 H360' },
                { kind: 'cold', d: 'M1105 710 H760 V600 M1050 710 V600' },
            ],
            items: [
                { type: 'tank', key: 'tc3', x: 430, y: 150, w: 170, h: 190 },
                { type: 'tank', key: 'tc4', x: 700, y: 150, w: 170, h: 190 },
                { type: 'tank', key: 'tc5', x: 970, y: 150, w: 170, h: 190 },
                { type: 'htank', key: 'tc1', x: 500, y: 470, w: 290, h: 130 },
                { type: 'htank', key: 'tc2', x: 870, y: 470, w: 290, h: 130 },
                { type: 'probe', key: 'tc6', x: 860, y: 18, anchor: [1055, 60] },
                { type: 'probe', key: 'tc7', x: 820, y: 638, anchor: [900, 710] },
                { type: 'hp', key: 'hp2', x: 90, y: 160, w: 195, h: 200 },
                { type: 'hp', key: 'hp1', x: 90, y: 420, w: 195, h: 200 },
                { type: 'pump', label: '熱水循環泵#2', x: 415, y: 470 },
                { type: 'pump', label: '熱水循環泵#3', x: 415, y: 530 },
                { type: 'pump', label: '熱水循環泵#1', x: 415, y: 590 },
                { type: 'pump', label: '熱水循環泵#4', x: 960, y: 420, below: true },
            ],
            ends: [
                { x: 1113, y: 425, text: '電熱鍋爐' },
                { x: 1113, y: 715, text: '自來水' },
                { x: 1113, y: 745, text: '生活用水' },
            ],
        },
        dorm_2: {
            h: 770,
            pipes: [
                { kind: 'use', d: 'M125 110 V60 H415 V110 M125 60 H30 V740 H1105' },
                { kind: 'hot', d: 'M210 280 H330 M810 280 H930' },
                { kind: 'hot', d: 'M500 280 H560 V340 H1160 V250 H1100' },
                { kind: 'hot', d: 'M725 110 V70 H1160 V250' },
                { kind: 'hot', d: 'M210 470 H250 V330 H330 M450 470 H520' },
                { kind: 'ret', d: 'M125 590 V680 H1105 M365 590 V680' },
                { kind: 'ret', d: 'M560 560 H760 M560 600 H760 M560 640 H760 M560 560 V680 M760 560 V640 M760 600 H1015 V520' },
                { kind: 'cold', d: 'M790 450 H840 V710 H1105' },
            ],
            items: [
                { type: 'tank', key: null, label: 'TK#4', x: 40, y: 110, w: 170, h: 190 },
                { type: 'tank', key: 'tc3', x: 330, y: 110, w: 170, h: 190 },
                { type: 'tank', key: null, label: 'TK#2', x: 640, y: 110, w: 170, h: 190 },
                { type: 'tank', key: 'tc2', x: 930, y: 110, w: 170, h: 190 },
                { type: 'htank', key: 'tc1', x: 520, y: 390, w: 270, h: 130 },
                { type: 'htank', key: null, label: '7噸熱水儲槽#2', x: 880, y: 390, w: 270, h: 130 },
                { type: 'hp', key: 'hp2', x: 40, y: 400, w: 170, h: 190 },
                { type: 'hp', key: 'hp1', x: 280, y: 400, w: 170, h: 190 },
                { type: 'pump', label: '熱水循環泵#1', x: 710, y: 560, left: true },
                { type: 'pump', label: '熱水循環泵#3', x: 710, y: 600, left: true },
                { type: 'pump', label: '熱水循環泵#2', x: 710, y: 640, left: true },
            ],
            ends: [
                { x: 1113, y: 685, text: '電熱鍋爐' },
                { x: 1113, y: 715, text: '自來水' },
                { x: 1113, y: 745, text: '生活用水' },
            ],
        },
    };
    const ROLE = {
        dorm_1: { tc1: 'storage', tc2: 'storage', tc3: 'tank', tc4: 'tank', tc5: 'tank', tc6: 'outlet', tc7: 'inlet' },
        dorm_2: { tc1: 'storage', tc2: 'tank', tc3: 'outlet' },
    };
    const TEXT = {
        zh: {
            skip: '跳到主要內容', back: '回到熱水溫度', title: '設備監控圖',
            lede: '各儲槽、熱泵與進水的完整溫度，配置與廠商監控軟體相同，方便對照。',
            tSystem: '系統', tLight: '淺色', tDark: '深色', themeGroup: '主題', dorm1: '一舍熱水系統', dorm2: '二舍熱水系統',
            swipe: '左右滑動查看完整系統圖', lgHot: '熱水', lgRet: '回水／循環', lgCold: '自來水', lgUse: '生活用水', lgOff: '未監測（沒有感測器或狀態）', lgTip: '點儲槽可跳到它的溫度圖',
            guideTitle: '怎麼看這張圖？',
            gPv: '目前量測到的溫度（Present Value）。儲槽的顏色跟著 PV 變化：越接近紅色越熱。',
            gSp: '設定溫度（Set Point），只有部分儲槽有。圖表上以虛線標出，PV 長時間低於 SP 代表加熱跟不上用水。',
            gOutT: '出水溫度', gOut: '送到各樓層的熱水溫度：一舍是總出水（TC6），二舍以 TK#3（TC3）代表。首頁顯示的就是這個值。',
            gInT: '自來水進水', gIn: '補進系統的冷水溫度（只有一舍有 TC7）。有人大量用水時冷水流入會明顯下降，沒人用水時管內水溫會慢慢回升。',
            gHpT: '熱泵排程停止', gHp: '熱泵加熱到這個溫度就停止，是設定值不是量測值。熱泵的運轉／待機／異常狀態目前沒有擷取。',
            gCmpT: '對照廠商畫面', gCmp: '上方「擷取時間」是這組數字從廠商軟體讀出的時間，可以和廠商畫面左上角的時間對照。監控程式每分鐘讀一次，網頁約每 5 分鐘更新。',
            charts: '各測點溫度變化', chartsNote: '實線為平均，淡色範圍為最低到最高，虛線為設定溫度（SP）。每張圖的縱軸各自縮放，方便看出小幅波動。',
            nowTag: '目前', pick: '選日期', pickGroup: '選擇日期', pFrom: '開始日期', pTo: '到', pEnd: '結束日期',
            pPrev: function (n) { return n === 1 ? '前一天' : '往前 ' + n + ' 天'; }, pNext: function (n) { return n === 1 ? '後一天' : '往後 ' + n + ' 天'; },
            r1h: '1 小時', r5h: '5 小時', r12h: '12 小時', r24h: '24 小時', r7d: '7 天', r90d: '90 天（每日）',
            tableTitle: '目前數值一覽', org: '北科大東校區宿舍自治委員會',
            capture: function (s) { return '擷取時間 ' + s; }, partial: '這一筆有部分欄位沒讀到', stale: function (s) { return '已 ' + s + '沒有更新'; },
            minutes: ' 分鐘', hours: ' 小時', days: ' 天',
            fetched: function (s) { return '頁面在 ' + s + ' 取得最新資料'; }, unavailable: '暫時讀不到資料，頁面會自動重試；也可以稍後重新整理。',
            noData: '這段時間沒有資料',
            gateTitle: { none: '需要專用連結', bad: '這個連結無法使用' },
            gateBody: { none: '這個頁面的資料有加密，請用完整的專用連結開啟（網址最後要有 #k= 開頭的一段）。', bad: '連結可能複製不完整，或已經更換。請向管理員索取新的連結。' }, na: '沒讀到', offline: '未監測', stopAt: '排程停止', notMonitored: '狀態未監測',
            role: { tank: '熱水槽', storage: '儲水槽', outlet: '出水溫度', inlet: '自來水進水（冷水）' },
            th: ['測點', '名稱', '用途', 'PV', 'SP'], hpRole: '熱泵排程停止溫度（設定值）',
            min: '最低', max: '最高', avg: '平均', lang: 'English', langCode: 'en',
        },
        en: {
            skip: 'Skip to content', back: 'Back to hot water', title: 'Plant view',
            lede: 'Every tank, heat pump and inlet reading, laid out like the vendor monitoring software for side-by-side checks.',
            tSystem: 'System', tLight: 'Light', tDark: 'Dark', themeGroup: 'Theme', dorm1: 'Dorm 1 system', dorm2: 'Dorm 2 system',
            swipe: 'Swipe sideways to see the whole diagram', lgHot: 'Hot water', lgRet: 'Return / circulation', lgCold: 'Mains water', lgUse: 'Supply to rooms', lgOff: 'Not monitored', lgTip: 'Select a tank to jump to its chart',
            guideTitle: 'How to read this diagram',
            gPv: 'Present Value: the measured temperature. Tank color follows it: redder is hotter.',
            gSp: 'Set Point: the target temperature, on some tanks only. Shown as a dashed line; PV staying below SP means heating is not keeping up.',
            gOutT: 'Outlet', gOut: 'Water sent to the floors: Dorm 1 total outlet (TC6), Dorm 2 uses TK#3 (TC3). This is the value on the home page.',
            gInT: 'Mains inlet', gIn: 'Cold water entering the system (Dorm 1 TC7 only). It drops when lots of water is used and drifts up when nobody is using water.',
            gHpT: 'Heat pump stop', gHp: 'The heat pump stops at this temperature. It is a setting, not a measurement. Run / standby / fault status is not captured.',
            gCmpT: 'Compare with vendor', gCmp: '"Captured" is when these numbers were read from the vendor software; compare it with the clock on the vendor screen. Readings every minute; this page updates about every 5 minutes.',
            charts: 'Temperature by point', chartsNote: 'Line: average. Band: lowest to highest. Dashed: set point. Each chart scales its own axis so small swings are visible.',
            nowTag: 'Now', pick: 'Pick dates', pickGroup: 'Pick dates', pFrom: 'Start date', pTo: 'to', pEnd: 'End date',
            pPrev: function (n) { return n === 1 ? 'Previous day' : 'Back ' + n + ' days'; }, pNext: function (n) { return n === 1 ? 'Next day' : 'Forward ' + n + ' days'; },
            r1h: '1 hour', r5h: '5 hours', r12h: '12 hours', r24h: '24 hours', r7d: '7 days', r90d: '90 days (daily)',
            tableTitle: 'Current readings', org: 'Student Dormitory Committee, NTUT East Campus',
            capture: function (s) { return 'Captured ' + s; }, partial: 'Some fields were not read in this capture', stale: function (s) { return 'No update for ' + s; },
            minutes: ' min', hours: ' h', days: ' days',
            fetched: function (s) { return 'Latest data fetched at ' + s; }, unavailable: 'Can’t load the data right now. The page retries on its own.',
            noData: 'No data in this period',
            gateTitle: { none: 'Private link required', bad: 'This link does not work' },
            gateBody: { none: 'The data on this page is encrypted. Open it with the full private link (the address ends with a part starting with #k=).', bad: 'The link may be incomplete, or it may have been replaced. Ask an administrator for the current one.' }, na: 'not read', offline: 'not monitored', stopAt: 'Stops at', notMonitored: 'status not monitored',
            role: { tank: 'Hot water tank', storage: 'Storage tank', outlet: 'Outlet', inlet: 'Mains inlet (cold)' },
            th: ['Point', 'Name', 'Role', 'PV', 'SP'], hpRole: 'Heat pump stop temperature (setting)',
            min: 'Low', max: 'High', avg: 'Avg', lang: '中文', langCode: 'zh-Hant',
        },
    };
    const THEMES = ['system', 'light', 'dark'];
    const state = {
        lang: (function () { const s = load('hw_lang'); return s === 'en' || s === 'zh' ? s : ((navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en'); })(),
        theme: THEMES.indexOf(load('hw_theme')) >= 0 ? load('hw_theme') : 'system',
        dorm: load('hw_plant_dorm') === 'dorm_2' ? 'dorm_2' : 'dorm_1',
        range: ['1h', '5h', '12h', '24h', '7d', '90d'].indexOf(load('hw_plant_range')) >= 0 ? load('hw_plant_range') : '24h',
        current: null, series: null, daily: null, charts: [], ok: true,
        picked: null, pickedData: null, pickFailed: false, first: null,
        key: null, gate: null,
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
    function t(k) { return TEXT[state.lang][k]; }
    function $(id) { return document.getElementById(id); }
    function el(tag, cls, text) { const n = document.createElement(tag); if (cls)
        n.className = cls; if (text !== undefined)
        n.textContent = text; return n; }
    function sv(tag, attrs, text) {
        const n = document.createElementNS(NS, tag);
        for (const k in attrs)
            n.setAttribute(k, attrs[k]);
        if (text !== undefined)
            n.textContent = text;
        return n;
    }
    function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
    function fmt1(v) { return v === null || v === undefined ? '—' : Number(v).toFixed(1); }
    function hexToRgb(h) { const n = parseInt(h.replace('#', ''), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    function rgbToHex(c) { return '#' + c.map(function (v) { return Math.round(v).toString(16).padStart(2, '0'); }).join(''); }
    function mix(a, b, k) { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x.map(function (v, i) { return v * k + y[i] * (1 - k); })); }
    function alpha(hex, a) { const c = hexToRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
    function thermal(v) {
        if (v <= THERMAL[0][0])
            return THERMAL[0][1];
        for (let i = 1; i < THERMAL.length; i++) {
            if (v <= THERMAL[i][0]) {
                const a = THERMAL[i - 1], b = THERMAL[i];
                return mix(b[1], a[1], (v - a[0]) / (b[0] - a[0]));
            }
        }
        return THERMAL[THERMAL.length - 1][1];
    }
    const fmtParts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    function parts(ms) { const o = {}; fmtParts.formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; }); if (o.hour === '24')
        o.hour = '00'; return o; }
    function hhmm(ms) { const p = parts(ms); return p.hour + ':' + p.minute; }
    function fullTime(ms) { const p = parts(ms); return p.year + '/' + p.month + '/' + p.day + ' ' + p.hour + ':' + p.minute + ':' + p.second; }
    function ageText(ms) { const m = Math.floor(ms / 60000); if (m < 60)
        return m + t('minutes'); const h = Math.floor(m / 60); return h < 48 ? h + t('hours') : Math.floor(h / 24) + t('days'); }
    function resolveSource() {
        try {
            const q = new URLSearchParams(location.search).get('data');
            if (q && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(q))
                return q.replace(/\/+$/, '');
        }
        catch (e) { }
        return String(CFG.dataBase || '').replace(/\/+$/, '');
    }
    async function getJSON(name) {
        const res = await fetch(SOURCE + '/dev/' + name + '.json', { cache: 'no-store' });
        if (!res.ok) {
            const err = new Error('HTTP ' + res.status);
            err.status = res.status;
            throw err;
        }
        return unseal('dev/' + name + '.json', await res.json());
    }
    const same = function (d) { return d; };
    const archive = PERIOD.createSource({
        index: function () { return getJSON('daily-all'); },
        day: function (date) { return getJSON('day/' + date); },
        daily: same, columns: same,
    });
    function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
    async function importKey() {
        const m = /[#&]k=([^&]*)/.exec(location.hash);
        state.key = null;
        state.current = null;
        state.series = null;
        state.daily = null;
        state.picked = null;
        state.pickedData = null;
        state.first = null;
        archive.reset();
        if (!m) {
            state.gate = 'none';
            return;
        }
        if (!/^[A-Za-z0-9_-]{43}$/.test(m[1])) {
            state.gate = 'bad';
            return;
        }
        try {
            state.key = await crypto.subtle.importKey('raw', b64(m[1].replace(/-/g, '+').replace(/_/g, '/') + '='), 'AES-GCM', false, ['decrypt']);
            state.gate = null;
        }
        catch (e) {
            state.gate = 'bad';
        }
    }
    async function unseal(path, box) {
        if (!box || box.v !== 1 || !box.iv || !box.data)
            throw new Error('not sealed');
        let plain;
        try {
            plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(box.iv), additionalData: new TextEncoder().encode(path) }, state.key, b64(box.data));
        }
        catch (e) {
            const err = new Error('decrypt');
            err.badKey = true;
            throw err;
        }
        return JSON.parse(new TextDecoder().decode(plain));
    }
    function dormData() { return state.current && state.current.dorms[state.dorm]; }
    function plate(g, x, y, rows, w) {
        const h = 8 + rows.length * 26;
        g.appendChild(sv('rect', { x: x, y: y, width: w, height: h, rx: 4, class: 'plate' }));
        rows.forEach(function (r, i) {
            const cy = y + 22 + i * 26;
            g.appendChild(sv('text', { x: x + 10, y: cy, class: 'plate-k' }, r[0]));
            g.appendChild(sv('text', { x: x + w - 10, y: cy, class: 'plate-v' + (r[2] ? ' is-na' : ''), 'text-anchor': 'end' }, r[1]));
        });
    }
    function tankGroup(item, d) {
        const tk = item.key && d ? d.tanks[item.key] : null;
        const g = sv('g', { class: 'unit' + (tk ? ' is-link' : ' is-off') });
        const surface = css('--paper');
        const fill = tk && tk.pv !== null ? mix(thermal(tk.pv), surface, 0.42) : surface;
        const label = tk ? tk.label : item.label;
        const isOutlet = d && item.key === d.outletKey;
        if (item.type === 'tank') {
            g.appendChild(sv('rect', { x: item.x, y: item.y, width: item.w, height: item.h, rx: 46, class: 'vessel', fill: fill }));
            g.appendChild(sv('path', { d: 'M' + (item.x + 30) + ' ' + (item.y + item.h) + ' l-26 24 M' + (item.x + item.w - 30) + ' ' + (item.y + item.h) + ' l26 24', class: 'stand' }));
        }
        else {
            g.appendChild(sv('rect', { x: item.x, y: item.y, width: item.w, height: item.h, rx: 62, class: 'vessel', fill: fill }));
            g.appendChild(sv('path', { d: 'M' + (item.x + 60) + ' ' + (item.y + item.h) + ' l-20 16 M' + (item.x + item.w - 60) + ' ' + (item.y + item.h) + ' l20 16', class: 'stand' }));
        }
        const cx = item.x + item.w / 2;
        g.appendChild(sv('text', { x: cx, y: item.y + item.h - 18, class: 'unit-name', 'text-anchor': 'middle' }, label));
        if (tk) {
            const rows = [['PV', tk.pv === null ? t('na') : fmt1(tk.pv) + '°C', tk.pv === null]];
            if ('sp' in tk)
                rows.push(['SP', tk.sp === null ? t('na') : fmt1(tk.sp) + '°C', tk.sp === null]);
            const pw = 132;
            plate(g, cx - pw / 2, item.y + (item.type === 'tank' ? 44 : 16), rows, pw);
            g.appendChild(sv('text', { x: cx, y: item.y + (item.type === 'tank' ? 30 : -8), class: 'tag', 'text-anchor': 'middle' }, item.key.toUpperCase() + (isOutlet ? ' · ' + t('role').outlet : '')));
            g.setAttribute('tabindex', '0');
            g.setAttribute('role', 'link');
            g.setAttribute('aria-label', label + ' PV ' + fmt1(tk.pv) + '°C' + ('sp' in tk ? ' SP ' + fmt1(tk.sp) + '°C' : ''));
            const go = function () { const c = $('chart-' + item.key); if (c) {
                c.scrollIntoView({ behavior: 'smooth', block: 'center' });
                c.classList.add('flash');
                setTimeout(function () { c.classList.remove('flash'); }, 1400);
            } };
            g.addEventListener('click', go);
            g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                go();
            } });
        }
        else {
            g.appendChild(sv('text', { x: cx, y: item.y + item.h / 2, class: 'off-note', 'text-anchor': 'middle' }, t('offline')));
        }
        if (isOutlet)
            g.appendChild(sv('rect', { x: item.x - 6, y: item.y - 6, width: item.w + 12, height: item.h + 12, rx: item.type === 'tank' ? 52 : 68, class: 'outlet-ring' }));
        return g;
    }
    function probeGroup(item, d) {
        const tk = d && d.tanks[item.key];
        const g = sv('g', { class: 'unit is-link' });
        const toBelow = item.anchor[1] > item.y;
        g.appendChild(sv('line', { x1: item.anchor[0], y1: item.anchor[1], x2: item.x + 75, y2: toBelow ? item.y + 34 : item.y, class: 'leader' }));
        g.appendChild(sv('circle', { cx: item.anchor[0], cy: item.anchor[1], r: 6, class: 'probe-dot' }));
        const label = (tk ? tk.label : item.key) + '（' + item.key.toUpperCase() + '）';
        g.appendChild(sv('text', { x: item.x, y: item.y - 8, class: 'tag' }, label));
        plate(g, item.x, item.y, [['PV', tk && tk.pv !== null ? fmt1(tk.pv) + '°C' : t('na'), !tk || tk.pv === null]], 150);
        if (tk) {
            g.setAttribute('tabindex', '0');
            g.setAttribute('role', 'link');
            g.setAttribute('aria-label', label + ' PV ' + fmt1(tk.pv) + '°C');
            const go = function () { const c = $('chart-' + item.key); if (c)
                c.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
            g.addEventListener('click', go);
            g.addEventListener('keydown', function (e) { if (e.key === 'Enter')
                go(); });
        }
        return g;
    }
    function hpGroup(item, d) {
        const hp = d && d.pumps[item.key];
        const g = sv('g', { class: 'unit' });
        g.appendChild(sv('rect', { x: item.x, y: item.y, width: item.w, height: item.h, rx: 6, class: 'hp-box' }));
        g.appendChild(sv('rect', { x: item.x + 14, y: item.y + 14, width: item.w - 28, height: item.h * 0.42, rx: 3, class: 'hp-grille' }));
        g.appendChild(sv('text', { x: item.x + item.w / 2, y: item.y + item.h - 14, class: 'unit-name', 'text-anchor': 'middle' }, hp ? hp.label : item.key));
        g.appendChild(sv('text', { x: item.x + item.w / 2, y: item.y + item.h * 0.42 + 44, class: 'off-note', 'text-anchor': 'middle' }, t('notMonitored')));
        plate(g, item.x + 6, item.y + item.h + 8, [[t('stopAt'), hp && hp.stop !== null ? fmt1(hp.stop) + '°C' : t('na'), !hp || hp.stop === null]], item.w - 12);
        return g;
    }
    function pumpGroup(item) {
        const g = sv('g', { class: 'unit is-off' });
        g.appendChild(sv('circle', { cx: item.x, cy: item.y, r: 14, class: 'pump' }));
        g.appendChild(sv('path', { d: 'M' + (item.x - 7) + ' ' + item.y + ' h14 M' + item.x + ' ' + (item.y - 7) + ' v14', class: 'pump-x' }));
        g.appendChild(item.below
            ? sv('text', { x: item.x, y: item.y + 30, class: 'pump-name', 'text-anchor': 'middle' }, item.label)
            : item.left
                ? sv('text', { x: item.x - 22, y: item.y + 5, class: 'pump-name', 'text-anchor': 'end' }, item.label)
                : sv('text', { x: item.x + 22, y: item.y + 5, class: 'pump-name' }, item.label));
        return g;
    }
    function renderDiagram() {
        const svg = $('diagram');
        while (svg.firstChild)
            svg.removeChild(svg.firstChild);
        const L = LAYOUT[state.dorm];
        const d = dormData();
        const pipes = sv('g', { class: 'pipes' });
        L.pipes.forEach(function (p) { pipes.appendChild(sv('path', { d: p.d, class: 'pipe pipe-' + p.kind })); });
        svg.appendChild(pipes);
        svg.setAttribute('viewBox', '0 -14 1200 ' + ((L.h || 720) + 14));
        L.ends.forEach(function (e) { svg.appendChild(sv('text', { x: e.x, y: e.y, class: 'pipe-end' }, e.text)); });
        L.items.forEach(function (item) {
            if (item.type === 'tank' || item.type === 'htank')
                svg.appendChild(tankGroup(item, d));
            else if (item.type === 'probe')
                svg.appendChild(probeGroup(item, d));
            else if (item.type === 'hp')
                svg.appendChild(hpGroup(item, d));
            else if (item.type === 'pump')
                svg.appendChild(pumpGroup(item));
        });
        const name = d ? d.name[state.lang] : '';
        svg.setAttribute('aria-label', name + ' ' + t('title'));
    }
    function renderCapture() {
        const d = dormData();
        const box = $('capture');
        box.textContent = '';
        if (!d || !d.capturedAt) {
            box.textContent = state.ok ? '' : t('unavailable');
            return;
        }
        const at = Date.parse(d.capturedAt);
        box.appendChild(el('strong', '', TEXT[state.lang].capture(fullTime(at))));
        if (d.status === 'partial')
            box.appendChild(el('span', 'warn', t('partial')));
        const age = Date.now() - at;
        if (age > STALE_MS)
            box.appendChild(el('span', 'warn', TEXT[state.lang].stale(ageText(age))));
    }
    const TICK_STEP_MIN = { '1h': 15, '5h': 60, '12h': 180, '24h': 360, '7d': 1440 };
    const TPE_OFFSET_MS = 8 * 3600 * 1000;
    function alignedTicks(from, to, stepMin) {
        const step = stepMin * 60000;
        const out = [];
        for (let v = Math.ceil((from + TPE_OFFSET_MS) / step) * step - TPE_OFFSET_MS; v <= to; v += step)
            out.push({ value: v });
        return out;
    }
    function orderedKeys(d) {
        const order = LAYOUT[state.dorm].items.filter(function (i) { return i.key && i.key.indexOf('tc') === 0; }).map(function (i) { return i.key; });
        Object.keys(d.tanks).forEach(function (k) { if (order.indexOf(k) < 0)
            order.push(k); });
        return order.filter(function (k) { return d.tanks[k]; });
    }
    function renderCharts() {
        state.charts.forEach(function (c) { c.destroy(); });
        state.charts = [];
        const grid = $('point-charts');
        grid.textContent = '';
        const d = dormData();
        if (!d || !window.Chart)
            return;
        const ink = css('--ink'), pipe = css('--pipe'), rule = css('--rule'), s1 = css('--s1');
        Chart.defaults.font.family = '"Noto Sans TC", system-ui, sans-serif';
        const picked = state.picked ? state.pickedData : null;
        const isDaily = !state.picked && state.range === '90d';
        const src = state.picked ? null : isDaily ? state.daily : state.series;
        const failed = state.picked && state.pickFailed;
        orderedKeys(d).forEach(function (k) {
            const tk = d.tanks[k];
            const role = (ROLE[state.dorm] || {})[k] || 'tank';
            const card = el('article', 'point');
            card.id = 'chart-' + k;
            const head = el('div', 'point-head');
            const title = el('div');
            title.appendChild(el('h3', '', tk.label));
            title.appendChild(el('span', 'point-sub', k.toUpperCase() + '｜' + t('role')[role]));
            head.appendChild(title);
            const now = el('div', 'point-now');
            if (state.picked)
                now.appendChild(el('span', 'point-sub', t('nowTag')));
            now.appendChild(el('span', 'point-pv', tk.pv === null ? '—' : fmt1(tk.pv)));
            now.appendChild(el('span', 'point-unit', '°C'));
            if ('sp' in tk)
                now.appendChild(el('span', 'point-sp', 'SP ' + fmt1(tk.sp)));
            head.appendChild(now);
            if (tk.pv !== null)
                card.style.setProperty('--t', thermal(tk.pv));
            card.appendChild(head);
            let pts = [];
            let labels = null;
            const own = picked && picked.dorms[state.dorm] && picked.dorms[state.dorm][k];
            if (own) {
                pts = own.points.map(function (p) { return { x: p.t, avg: p.avg, min: p.min, max: p.max }; });
            }
            else if (isDaily && src) {
                labels = src.days;
                pts = (src.dorms[state.dorm][k] || []).map(function (v, i) { return v ? { x: i, avg: v[0], min: v[1], max: v[2] } : null; }).filter(Boolean);
            }
            else if (src) {
                pts = (src.dorms[state.dorm][k] || []).map(function (p) { return { x: p[0], avg: p[1], min: p[2], max: p[3] }; });
            }
            const box = el('div', 'point-chart');
            const canvas = el('canvas');
            canvas.setAttribute('role', 'img');
            canvas.setAttribute('aria-label', tk.label);
            box.appendChild(canvas);
            card.appendChild(box);
            const stats = el('div', 'point-stats');
            if (pts.length) {
                const lo = Math.min.apply(null, pts.map(function (p) { return p.min; }));
                const hi = Math.max.apply(null, pts.map(function (p) { return p.max; }));
                const av = own ? own.stats.avg : pts.reduce(function (s, p) { return s + p.avg; }, 0) / pts.length;
                [['min', lo], ['avg', av], ['max', hi]].forEach(function (x) {
                    const s = el('span');
                    s.appendChild(el('small', '', t(x[0])));
                    s.appendChild(document.createTextNode(fmt1(x[1]) + '°'));
                    stats.appendChild(s);
                });
            }
            else {
                stats.textContent = failed ? t('unavailable') : state.picked && !picked ? '' : t('noData');
            }
            card.appendChild(stats);
            grid.appendChild(card);
            if (!pts.length)
                return;
            const c = role === 'inlet' ? css('--focus') : s1;
            const datasets = [
                { data: pts.map(function (p) { return { x: p.x, y: p.min }; }), borderWidth: 0, pointRadius: 0, fill: false, _band: true },
                { data: pts.map(function (p) { return { x: p.x, y: p.max }; }), borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: alpha(c, 0.15), _band: true },
                { label: 'PV', data: pts.map(function (p) { return { x: p.x, y: p.avg }; }), borderColor: c, borderWidth: 2, pointRadius: 0, pointHitRadius: 10, tension: 0.25, fill: false },
            ];
            if ('sp' in tk && tk.sp !== null) {
                const x0 = pts[0].x, x1 = pts[pts.length - 1].x;
                datasets.push({ label: 'SP', data: [{ x: x0, y: tk.sp }, { x: x1, y: tk.sp }], borderColor: ink, borderWidth: 1.25, borderDash: [5, 4], pointRadius: 0, fill: false });
            }
            const xScale = own
                ? { type: 'linear', min: picked.from, max: picked.to,
                    afterBuildTicks: function (axis) { axis.ticks = PERIOD.ticks(picked); },
                    ticks: { color: pipe, maxRotation: 0, autoSkip: true, autoSkipPadding: 14, callback: function (v) { return PERIOD.tickLabel(picked, v); } } }
                : isDaily ? { type: 'linear', min: 0, max: labels.length - 1, ticks: { color: pipe, maxRotation: 0, autoSkipPadding: 14, includeBounds: false, callback: function (v) { const s = labels[v]; return s ? s.slice(5).replace('-', '/') : ''; } } }
                    : {
                        type: 'linear', min: src.from, max: src.to,
                        afterBuildTicks: function (axis) { axis.ticks = alignedTicks(src.from, src.to, TICK_STEP_MIN[state.range] || 60); },
                        ticks: { color: pipe, maxRotation: 0, autoSkip: true, autoSkipPadding: 14,
                            callback: function (v) { return state.range === '7d' ? (parts(v).month + '/' + parts(v).day) : hhmm(v); } },
                    };
            state.charts.push(new Chart(canvas, {
                type: 'line',
                data: { datasets: datasets },
                options: {
                    responsive: true, maintainAspectRatio: false, animation: false, parsing: false, normalized: true,
                    interaction: { mode: 'index', intersect: false },
                    scales: {
                        x: Object.assign({ grid: { display: false }, border: { color: rule } }, xScale),
                        y: { grid: { color: rule, drawTicks: false }, border: { display: false }, ticks: { color: pipe, padding: 6, maxTicksLimit: 5, callback: function (v) { return v + '°'; } } },
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: css('--paper'), titleColor: ink, bodyColor: ink, borderColor: rule, borderWidth: 1,
                            filter: function (i) { return !i.dataset._band; },
                            callbacks: {
                                title: function (items) { const x = items[0].parsed.x; return own ? PERIOD.title(picked, x) : isDaily ? labels[x] : fullTime(x).slice(5, 16); },
                                label: function (i) { return ' ' + i.dataset.label + '  ' + fmt1(i.parsed.y) + '°C'; },
                            },
                        },
                    },
                },
            }));
        });
    }
    function renderTable() {
        const table = $('now-table');
        table.textContent = '';
        const d = dormData();
        if (!d)
            return;
        const head = el('tr');
        t('th').forEach(function (h) { head.appendChild(el('th', '', h)); });
        const thead = el('thead');
        thead.appendChild(head);
        table.appendChild(thead);
        const tbody = el('tbody');
        orderedKeys(d).forEach(function (k) {
            const tk = d.tanks[k];
            const tr = el('tr');
            [k.toUpperCase(), tk.label, t('role')[(ROLE[state.dorm] || {})[k] || 'tank'], tk.pv === null ? t('na') : fmt1(tk.pv) + '°C', 'sp' in tk ? (tk.sp === null ? t('na') : fmt1(tk.sp) + '°C') : '—']
                .forEach(function (v) { tr.appendChild(el('td', '', v)); });
            tbody.appendChild(tr);
        });
        Object.keys(d.pumps).sort().forEach(function (k) {
            const hp = d.pumps[k];
            const tr = el('tr');
            [k.toUpperCase(), hp.label, t('hpRole'), '—', hp.stop === null ? t('na') : fmt1(hp.stop) + '°C'].forEach(function (v) { tr.appendChild(el('td', '', v)); });
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);
    }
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
    function applyText() {
        document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : 'en';
        document.title = t('title') + (state.lang === 'zh' ? '｜北科東宿舍熱水' : ' | NTUT East Dorm hot water');
        document.querySelectorAll('[data-i18n]').forEach(function (n) { const v = t(n.getAttribute('data-i18n')); if (typeof v === 'string')
            n.textContent = v; });
        const lb = $('lang');
        lb.textContent = t('lang');
        lb.setAttribute('lang', t('langCode'));
        document.querySelectorAll('#dorm-tabs [data-dorm]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-dorm') === state.dorm)); });
        document.querySelectorAll('#ranges [data-range]').forEach(function (b) { b.setAttribute('aria-pressed', String(!state.picked && b.getAttribute('data-range') === state.range)); });
        $('period').setAttribute('aria-label', t('pickGroup'));
        picker.render(state.first, state.picked, { prev: t('pPrev'), next: t('pNext') });
        applyTheme();
    }
    function renderAll() {
        applyText();
        $('gate').hidden = !state.gate;
        $('plant').hidden = !!state.gate;
        if (state.gate) {
            $('gate-title').textContent = t('gateTitle')[state.gate];
            $('gate-body').textContent = t('gateBody')[state.gate];
            $('status').textContent = '';
            return;
        }
        $('point-charts').removeAttribute('aria-busy');
        renderDiagram();
        renderCapture();
        renderCharts();
        renderTable();
        $('status').textContent = state.ok ? TEXT[state.lang].fetched(hhmm(Date.now())) : t('unavailable');
    }
    async function refresh(what) {
        if (!state.key) {
            renderAll();
            return;
        }
        const jobs = [];
        if (what.current)
            jobs.push(getJSON('current').then(function (d) { state.current = d; }));
        const range = state.range;
        if (what.series && state.picked)
            jobs.push(loadPicked());
        else if (what.series && range !== '90d')
            jobs.push(getJSON('series-' + range).then(function (d) { if (state.range === range)
                state.series = d; }));
        else if (what.series)
            jobs.push(getJSON('daily-90').then(function (d) { state.daily = d; }));
        const r = await Promise.allSettled(jobs);
        state.ok = r.every(function (x) { return x.status === 'fulfilled'; });
        state.gate = r.some(function (x) { return x.status === 'rejected' && x.reason && x.reason.badKey; }) ? 'bad' : null;
        renderAll();
    }
    const picker = PERIOD.createPicker(pick);
    function pick(p) {
        state.picked = p;
        state.pickFailed = false;
        if (!p)
            state.pickedData = null;
        applyText();
        $('point-charts').setAttribute('aria-busy', 'true');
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
        if (state.first || !state.key)
            return;
        const key = state.key;
        try {
            const first = await archive.first();
            if (state.key === key) {
                state.first = first;
                applyText();
            }
        }
        catch (e) { }
    }
    $('lang').addEventListener('click', function () { state.lang = state.lang === 'zh' ? 'en' : 'zh'; save('hw_lang', state.lang); renderAll(); });
    function setTheme(m) { state.theme = m; save('hw_theme', m); renderAll(); }
    $('theme').addEventListener('click', function (e) { const b = e.target.closest('[data-theme-opt]'); if (b)
        setTheme(b.getAttribute('data-theme-opt')); });
    $('theme').addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')
            return;
        e.preventDefault();
        const i = THEMES.indexOf(state.theme) + (e.key === 'ArrowRight' ? 1 : -1);
        setTheme(THEMES[(i + THEMES.length) % THEMES.length]);
        document.querySelector('[data-theme-opt="' + state.theme + '"]').focus();
    });
    $('dorm-tabs').addEventListener('click', function (e) {
        const b = e.target.closest('[data-dorm]');
        if (!b)
            return;
        state.dorm = b.getAttribute('data-dorm');
        save('hw_plant_dorm', state.dorm);
        renderAll();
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
        save('hw_plant_range', state.range);
        if (state.picked)
            pick(null);
        else
            refresh({ series: true });
    });
    setInterval(function () { if (!document.hidden) {
        refresh({ current: true, series: true });
        openArchive();
    } }, REFRESH_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden)
        refresh({ current: true, series: true }); });
    if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        if (mq.addEventListener)
            mq.addEventListener('change', function () { if (state.theme === 'system')
                renderAll(); });
    }
    document.querySelector('.skip').addEventListener('click', function (e) { e.preventDefault(); $('main').focus(); });
    function start() { importKey().then(function () { openArchive(); return refresh({ current: true, series: true }); }); }
    window.addEventListener('hashchange', start);
    applyText();
    start();
})();
