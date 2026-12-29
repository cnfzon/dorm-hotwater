"use strict";
(function () {
    'use strict';
    const DAY = 86400000, OFFSET = 8 * 3600000;
    const FINE_DAYS = 3, HOURLY_DAYS = 14;
    function start(date) { return Date.parse(date + 'T00:00:00+08:00'); }
    function iso(ms) { return new Date(ms + OFFSET).toISOString(); }
    function dateOf(ms) { return iso(ms).slice(0, 10); }
    function add(date, n) { return dateOf(start(date) + n * DAY); }
    function today() { return dateOf(Date.now()); }
    function count(p) { return Math.round((start(p.to) - start(p.from)) / DAY) + 1; }
    function valid(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(start(s)) && dateOf(start(s)) === s; }
    function clamp(p, first) {
        const last = today();
        const inside = function (d) { return d < first ? first : d > last ? last : d; };
        const a = inside(p.from), b = inside(p.to);
        return a <= b ? { from: a, to: b } : { from: b, to: a };
    }
    function shift(p, dir, first) {
        const n = count(p), last = today();
        let from = add(p.from, dir * n);
        if (add(from, n - 1) > last)
            from = add(last, 1 - n);
        if (from < first)
            from = first;
        return clamp({ from: from, to: add(from, n - 1) }, first);
    }
    function parse(text) {
        const d = String(text || '').split(',');
        if (d.length > 2 || !d.every(valid))
            return null;
        return { from: d[0], to: d[d.length - 1] };
    }
    function format(p) { return p.from === p.to ? p.from : p.from + ',' + p.to; }
    function group(cols, t0, stepMs, size, out) {
        for (let i = 0; i < cols.avg.length; i += size) {
            let sum = 0, n = 0, lo = Infinity, hi = -Infinity;
            for (let j = i; j < Math.min(i + size, cols.avg.length); j++) {
                if (cols.avg[j] === null)
                    continue;
                sum += cols.avg[j];
                n++;
                lo = Math.min(lo, cols.min[j]);
                hi = Math.max(hi, cols.max[j]);
            }
            if (n)
                out.push({ t: t0 + i * stepMs, avg: Math.round(sum / n * 10) / 10, min: lo, max: hi });
        }
    }
    function statsOf(days) {
        let sum = 0, n = 0, lo = Infinity, hi = -Infinity;
        days.forEach(function (d) { if (d) {
            sum += d[0] * d[3];
            n += d[3];
            lo = Math.min(lo, d[1]);
            hi = Math.max(hi, d[2]);
        } });
        return n ? { avg: Math.round(sum / n * 10) / 10, min: lo, max: hi, count: n } : { avg: null, min: null, max: null, count: 0 };
    }
    function createSource(opts) {
        let index = null, indexAt = 0, days = new Map();
        async function getIndex(fresh) {
            if (!index || (fresh && Date.now() - indexAt > 60000)) {
                const d = await opts.index();
                index = d;
                indexAt = Date.now();
            }
            return index;
        }
        async function getDay(date) {
            if (days.has(date))
                return days.get(date);
            let d;
            try {
                d = await opts.day(date);
            }
            catch (e) {
                if (e && e.status === 404)
                    return null;
                throw e;
            }
            if (date < add(today(), -1))
                days.set(date, d);
            return d;
        }
        async function load(p) {
            const idx = await getIndex(p.to >= add(today(), -1));
            const n = count(p), i0 = Math.round((start(p.from) - start(idx.from)) / DAY);
            const perDay = n > HOURLY_DAYS, ids = Object.keys(idx.dorms);
            const out = {
                period: p, days: n, daily: perDay,
                from: start(p.from), to: perDay ? start(p.to) : Math.min(Date.now(), start(p.to) + DAY), dorms: {},
            };
            ids.forEach(function (id) {
                const all = opts.daily(idx.dorms[id]);
                out.dorms[id] = {};
                Object.keys(all).forEach(function (k) {
                    const span = [];
                    for (let i = 0; i < n; i++)
                        span.push(all[k][i0 + i] || null);
                    const pts = [];
                    if (perDay)
                        span.forEach(function (d, i) { if (d)
                            pts.push({ t: out.from + i * DAY, avg: d[0], min: d[1], max: d[2] }); });
                    out.dorms[id][k] = { name: idx.dorms[id].name, points: pts, stats: statsOf(span) };
                });
            });
            if (perDay)
                return out;
            const dates = [];
            for (let i = 0; i < n; i++)
                dates.push(add(p.from, i));
            const files = await Promise.all(dates.map(getDay));
            files.forEach(function (f, i) {
                if (!f)
                    return;
                const step = f.stepMin * 60000, size = n > FINE_DAYS ? Math.max(1, Math.round(3600000 / step)) : 1;
                ids.forEach(function (id) {
                    const cols = f.dorms[id] ? opts.columns(f.dorms[id]) : {};
                    Object.keys(cols).forEach(function (k) {
                        if (out.dorms[id][k])
                            group(cols[k], start(dates[i]), step, size, out.dorms[id][k].points);
                    });
                });
            });
            return out;
        }
        return {
            first: function () { return getIndex(false).then(function (d) { return d.from; }); },
            load: load,
            reset: function () { index = null; indexAt = 0; days = new Map(); },
        };
    }
    function md(ms) { return iso(ms).slice(5, 10).replace('-', '/'); }
    function hm(ms) { return iso(ms).slice(11, 16); }
    function ticks(d) {
        const step = d.days === 1 ? 3 * 3600000 : d.days <= FINE_DAYS ? DAY / 2 : DAY;
        const out = [];
        for (let v = d.from; v <= d.to; v += step)
            out.push({ value: v });
        return out;
    }
    function tickLabel(d, v) { return d.days > 1 && (v - d.from) % DAY === 0 ? md(v) : hm(v); }
    function title(d, v) {
        const year = iso(v).slice(0, 4) === today().slice(0, 4) ? '' : iso(v).slice(0, 4) + '/';
        return year + md(v) + (d.daily ? '' : ' ' + hm(v));
    }
    function createPicker(onPick) {
        const $ = function (id) { return document.getElementById(id); };
        const from = $('period-from'), to = $('period-to'), prev = $('period-prev'), next = $('period-next');
        let first = null, cur = null;
        function changed(which) {
            if (!cur)
                return;
            const v = which.value;
            if (!valid(v) || v < first || v > today())
                return;
            const single = cur.from === cur.to;
            const p = which === from
                ? { from: v, to: single || v > cur.to ? v : cur.to }
                : { from: v < cur.from ? v : cur.from, to: v };
            if (p.from !== cur.from || p.to !== cur.to)
                onPick(p);
        }
        [from, to].forEach(function (i) {
            i.addEventListener('change', function () { changed(i); });
            i.addEventListener('blur', function () { if (cur)
                i.value = i === from ? cur.from : cur.to; });
        });
        prev.addEventListener('click', function () { if (cur)
            onPick(shift(cur, -1, first)); });
        next.addEventListener('click', function () { if (cur)
            onPick(shift(cur, 1, first)); });
        return {
            render: function (firstDate, period, text) {
                first = firstDate;
                cur = period;
                document.querySelectorAll('[data-pick]').forEach(function (n) { n.hidden = !first; });
                document.querySelectorAll('button[data-pick]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!cur)); });
                $('period').hidden = !cur;
                if (!cur)
                    return;
                const n = count(cur), last = today();
                [from, to].forEach(function (i) {
                    i.min = first;
                    i.max = last;
                    const v = i === from ? cur.from : cur.to;
                    if (i.value !== v)
                        i.value = v;
                });
                $('period-prev-text').textContent = text.prev(n);
                $('period-next-text').textContent = text.next(n);
                prev.disabled = cur.from <= first;
                next.disabled = cur.to >= last;
            },
        };
    }
    window.HotwaterPeriod = {
        today: today, add: add, clamp: clamp, shift: shift, parse: parse, format: format,
        createSource: createSource, createPicker: createPicker, ticks: ticks, tickLabel: tickLabel, title: title,
    };
})();
