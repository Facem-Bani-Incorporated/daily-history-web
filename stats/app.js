/* Daily History: the owners' private statistics page. The page holds no numbers and no keys;
   everything comes from the server after the password. */
(function () {
  'use strict';

  const API = (location.hostname === 'localhost' ? '' : 'https://daily-history-server-production.up.railway.app') + '/api/v1/stats/';
  const ZONE = 'Europe/Bucharest';
  const LIVE = ['now', 'feed', 'orders'];
  const SLOW = ['new', 'daily', 'site', 'stores', 'sources', 'countries', 'stories', 'paywall', 'hours', 'versions'];
  const LIVE_EVERY = 60e3;
  const SLOW_EVERY = 5 * 60e3;

  const $ = (id) => document.getElementById(id);
  const el = (tag, props, ...kids) => {
    const n = document.createElement(tag);
    for (const k in props || {}) {
      if (k === 'text') n.textContent = props[k];
      else if (k === 'class') n.className = props[k];
      else n.setAttribute(k, props[k]);
    }
    n.append(...kids.filter((x) => x !== null && x !== undefined && x !== false));
    return n;
  };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, props, text) => {
    const n = document.createElementNS(NS, tag);
    for (const k in props) n.setAttribute(k, props[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  };

  /* ---------- small storage, never required ---------- */
  const keep = {
    get(k) { try { return localStorage.getItem('dhs_' + k); } catch (e) { return null; } },
    set(k, v) { try { v === null ? localStorage.removeItem('dhs_' + k) : localStorage.setItem('dhs_' + k, v); } catch (e) { /* private mode */ } },
  };

  /* ---------- numbers, dates, names ---------- */
  const int = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });
  const one = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const n0 = (v) => int.format(v);
  const n1 = (v) => one.format(v);
  const usd = (v) => (v < 0 ? '−' : '') + '$' + new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(v));
  const eur = (v) => new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' €';
  const pct = (a, b) => (b ? n0((100 * a) / b) + '%' : '–');
  /** 1 om, 5 oameni, 25 de oameni */
  const many = (n, sing, plur) => (n === 1 ? '1 ' + sing : n0(n) + (n === 0 || (n % 100 > 0 && n % 100 < 20) ? ' ' : ' de ') + plur);
  const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
  const LONG = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  const localDay = (date) => new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE }).format(date);
  const localTime = (date) => new Intl.DateTimeFormat('ro-RO', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(date);
  const today = () => localDay(new Date());
  const shift = (day, by) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); };
  const range = (from, to) => { const out = []; for (let d = from; d <= to; d = shift(d, 1)) out.push(d); return out; };
  const short = (day) => +day.slice(8) + ' ' + MONTHS[+day.slice(5, 7) - 1];
  /** Ends a sentence without doubling the stop of "dec." */
  const stop = (s) => s.replace(/\.?$/, '.');
  const monday = (day) => shift(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7));
  const week = (from) => { const to = shift(from, 6); return (from.slice(5, 7) === to.slice(5, 7) ? +from.slice(8) : short(from)) + ' – ' + short(to); };
  let regions = null;
  try { regions = new Intl.DisplayNames(['ro'], { type: 'region' }); } catch (e) { /* old browser */ }
  const SHORT = { US: 'SUA', GB: 'Marea Britanie' };
  const country = (cc, fallback) => { if (SHORT[cc]) return SHORT[cc]; try { return (cc && regions && regions.of(cc)) || fallback || cc || ''; } catch (e) { return fallback || cc; } };
  const PLATFORM = { android: 'Android', ios: 'iPhone' };
  const PRODUCT = { Lifetime: 'Pe viață', Yearly: 'Anual', Monthly: 'Lunar' };
  const KIND = { new: ['Nou', 'gold'], renewal: ['Reînnoire', ''], refund: ['Rambursat', 'down'], cancel: ['A oprit reînnoirea', 'down'], expired: ['Expirat', ''] };
  const TRIGGER = {
    third_session: 'La a treia vizită', first_quiz: 'După primul quiz', pro_card_section: 'Secțiunea PRO de pe prima pagină', pro_card_tap: 'Card cu poveste PRO',
    deep_dive_gate: 'Articolul lung', profile_upsell: 'Din profil', pro_day_locked: 'Zi blocată', parallel_runs_out: 'Lumi paralele, fără încercări',
    saved_screen: 'Ecranul Salvate', profile_theme_locked: 'Temă blocată', pass_expiring: 'Acces care expiră', save_limit: 'Limita de salvări',
    pro_story_blocked: 'Poveste PRO', map_layer_pro: 'Strat de hartă PRO', streak_at_risk: 'Serie în pericol', rewarded_milestone: 'După reclame', unknown: 'Altele',
  };
  const triggerName = (t) => TRIGGER[t] || (/^locked_future/.test(t) ? 'Zi din viitor, blocată' : t.replace(/_/g, ' '));
  const sourceName = (s) => {
    const bio = s.match(/^bio (ig-)?(\w+)$/);
    if (bio) return (bio[1] ? 'Instagram ' : 'TikTok ') + bio[2].toUpperCase() + ', bio';
    return { direct: 'Direct sau necunoscut', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', google: 'Google', bing: 'Bing', yahoo: 'Yahoo', producthunt: 'Product Hunt', 'chatgpt.com': 'ChatGPT', 'api.microsoft.ai': 'Copilot' }[s] || s.replace(/^www\./, '');
  };

  /* ---------- state ---------- */
  const D = {};                       // set name -> { at: Date, rows: [{column: value}] }
  let password = keep.get('p');
  let days = +(keep.get('range') || 28);
  let platform = keep.get('platform') || 'all';
  let lastOk = 0;
  let failing = false;
  let allCountries = false;
  const rows = (set) => (D[set] ? D[set].rows : []);
  const onPlatform = (r) => platform === 'all' || r.pl === platform;

  /* ---------- server ---------- */
  const encode = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  class Refused extends Error { constructor(status) { super('status ' + status); this.status = status; } }

  async function ask(set, tries = 6) {
    const res = await fetch(API + set, { headers: { Authorization: 'Stats ' + encode(password) }, cache: 'no-store' });
    if (res.status === 503 && tries > 1) { await new Promise((r) => setTimeout(r, 1500)); return ask(set, tries - 1); }
    if (!res.ok) throw new Refused(res.status);
    const answer = await res.json();
    D[set] = { at: new Date(answer.at), rows: answer.results.map((r) => Object.fromEntries(answer.columns.map((c, i) => [c, r[i]]))) };
  }

  /** Two at a time: that is all the server lets this page wait on. */
  async function load(sets, onEach) {
    const queue = sets.slice();
    let failed = 0;
    const worker = async () => {
      for (let set = queue.shift(); set; set = queue.shift()) {
        try { await ask(set); onEach(set); } catch (e) {
          if (e.status === 401 || e.status === 429 || e.status === 404) throw e;
          failed++;
        }
      }
    };
    await Promise.all([worker(), worker()]);
    failing = failed === sets.length;
    if (!failing) lastOk = Date.now();
  }

  /* ---------- counting ---------- */
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : 0);
  const spread = (a) => { const m = mean(a); return a.length > 1 ? sum(a.map((x) => (x - m) ** 2)) / (a.length - 1) : 0; };

  /** Value per day for a list of days, from rows that carry a `day`. */
  function perDay(set, field, list, filter = onPlatform) {
    const by = {};
    for (const r of rows(set)) if (filter(r)) by[r.day] = (by[r.day] || 0) + (typeof field === 'function' ? field(r) : r[field]);
    return list.map((d) => by[d] || 0);
  }

  /** Is the change between two runs of days bigger than the usual day-to-day noise? */
  function verdict(now, before) {
    if (sum(now) + sum(before) < 10) return 'few';
    const gap = mean(now) - mean(before);
    const noise = Math.sqrt(spread(now) / now.length + spread(before) / before.length);
    if (!noise) return gap > 0 ? 'up' : gap < 0 ? 'down' : 'same';
    if (Math.abs(gap / noise) >= 2.1) return gap > 0 ? 'up' : 'down';
    return Math.abs(gap) < 0.1 * mean(before) ? 'same' : gap > 0 ? 'leansUp' : 'leansDown';
  }
  const VERDICT = { up: ['▲', 'Crește', 'up'], down: ['▼', 'Scade', 'down'], same: ['●', 'La fel', ''], leansUp: ['●', 'Neclar', ''], leansDown: ['●', 'Neclar', ''], few: ['●', 'Prea puțin', ''] };
  const chip = (v, change) => el('span', { class: 'chip ' + VERDICT[v][2] }, el('span', { 'aria-hidden': 'true', text: VERDICT[v][0] }), el('span', { class: 'word', text: VERDICT[v][1] }), change);

  const START = '2026-07-21';
  /** Full days only: today is still being written. */
  const window_ = () => { const n = days === 7 ? 7 : 28; const end = shift(today(), -1); return { n, now: range(shift(end, 1 - n), end), before: range(shift(end, 1 - 2 * n), shift(end, -n)) }; };
  const shownDays = () => range(days ? shift(today(), -days) : START, today());
  const periodText = () => (days ? 'Ultimele ' + many(days, 'zi', 'zile') + ' și azi' : 'De la 21 iulie') + (platform === 'all' ? '' : ', doar ' + PLATFORM[platform]);

  /* ---------- charts ---------- */
  const COLOR = { android: 'var(--android)', ios: 'var(--ios)', site: 'var(--site)', plain: 'var(--plain)' };
  /** A round top for the axis whose half is round too, so the middle line is never "7,5". */
  function nice(max) {
    if (max <= 4) return Math.max(1, Math.ceil(max));
    if (max <= 10) return 2 * Math.ceil(max / 2);
    const p = 10 ** Math.floor(Math.log10(max));
    return [1, 1.2, 1.6, 2, 3, 4, 6, 8, 10].map((k) => Math.round(k * p)).find((v) => v >= max);
  }
  const topRounded = (x, y, w, h, r) => { r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };

  /**
   * Columns, stacked or side by side. `bars` is [{label, full, partial}], `series` is
   * [{name, color, values}]. Values are readable by pointer, touch, arrow keys and as a table.
   */
  function columns(id, bars, series, opt = {}) {
    const host = $(id);
    const fmt = opt.fmt || n0;
    const width = host.clientWidth;
    host.replaceChildren();
    if (!width) return;
    if (!bars.length || !series.some((s) => s.values.some(Boolean))) { host.append(el('p', { class: 'empty', text: opt.empty || 'Nimic în perioada asta.' })); return; }
    if (series.length > 1) host.append(el('div', { class: 'legend' }, ...series.map((s) => el('span', {}, el('i', { style: 'background:' + s.color }), s.name))));

    const H = width < 480 ? 176 : 204;
    const grouped = opt.grouped && series.length > 1;
    const totals = bars.map((_, i) => (grouped ? Math.max(...series.map((s) => s.values[i])) : sum(series.map((s) => s.values[i]))));
    const max = nice(Math.max(...totals));
    const ticks = max <= 4 ? range01(max) : [0, max / 2, max];
    const left = 10 + 7 * Math.max(...ticks.map((t) => (opt.axis || fmt)(t).length));
    const top = 18, bottom = 24, plot = H - top - bottom, band = (width - left) / bars.length;
    const y = (v) => top + plot - (plot * v) / max;
    const root = svg('svg', { viewBox: `0 0 ${width} ${H}`, height: H, role: 'img', tabindex: '0', 'aria-label': opt.label || '' });

    for (const t of ticks) {
      root.append(svg('line', { x1: left, x2: width, y1: y(t), y2: y(t), stroke: 'var(--grid)', 'stroke-width': 1 }));
      root.append(svg('text', { x: left - 8, y: y(t) + 4, 'text-anchor': 'end' }, (opt.axis || fmt)(t)));
    }
    const lit = svg('rect', { y: top, height: plot, width: band, fill: 'var(--grid)', opacity: 0 });
    root.append(lit);

    const slot = Math.min(24, Math.max(1.5, band * 0.74));
    bars.forEach((b, i) => {
      const x0 = left + band * i + (band - slot) / 2;
      if (grouped) {
        const w = (slot - 2) / series.length;
        series.forEach((s, k) => { const v = s.values[i]; if (v > 0) root.append(svg('path', { d: topRounded(x0 + k * (w + 2), y(v), w, y(0) - y(v), 4), fill: s.color })); });
        return;
      }
      let base = 0;
      const last = series.map((s) => s.values[i] > 0).lastIndexOf(true);
      series.forEach((s, k) => {
        const v = s.values[i];
        if (!(v > 0)) return;
        const y1 = y(base + v), gap = base ? 2 : 0;
        const h = Math.max(1, y(base) - y1 - gap);
        root.append(svg('path', { d: topRounded(x0, y1, slot, h, k === last ? 4 : 0), fill: s.color, opacity: b.partial ? 0.55 : 1 }));
        base += v;
      });
    });

    // One number on the picture: the highest column.
    const peak = totals.indexOf(Math.max(...totals));
    root.append(svg('text', { x: Math.min(width - 14, Math.max(left + 14, left + band * (peak + 0.5))), y: y(totals[peak]) - 6, 'text-anchor': 'middle', class: 'val' }, fmt(totals[peak])));

    const step = Math.max(1, Math.ceil(bars.length / Math.max(1, Math.floor((width - left) / (opt.tickWidth || 58)))));
    let free = width + 1;
    for (let i = bars.length - 1; i >= 0; i -= step) {
      const w = 6.6 * bars[i].label.length;
      const start = Math.max(left, Math.min(width - w, left + band * (i + 0.5) - w / 2));
      if (start + w > free) continue;
      root.append(svg('text', { x: start + w / 2, y: H - 6, 'text-anchor': 'middle' }, bars[i].label));
      free = start - 10;
    }

    const tip = el('div', { class: 'tip', hidden: '' });
    let at = -1;
    const show = (i) => {
      at = Math.max(0, Math.min(bars.length - 1, i));
      lit.setAttribute('x', left + band * at); lit.setAttribute('opacity', 1);
      const lines = series.map((s) => el('div', {}, el('i', { style: 'background:' + s.color }), el('b', { text: fmt(s.values[at]) }), el('span', { text: s.name })));
      if (series.length > 1 && !grouped) lines.push(el('div', {}, el('i', {}), el('b', { text: fmt(totals[at]) }), el('span', { text: 'în total' })));
      tip.replaceChildren(el('p', { text: (bars[at].full || bars[at].label) + (bars[at].partial ? ', până acum' : '') }), ...lines);
      tip.hidden = false;
      const x = left + band * (at + 0.5), w = tip.offsetWidth;
      tip.style.transform = `translate(${Math.max(0, Math.min(width - w, x > width / 2 ? x - w - 12 : x + 12))}px, ${root.offsetTop || (series.length > 1 ? 28 : 0)}px)`;
    };
    const hide = () => { tip.hidden = true; lit.setAttribute('opacity', 0); };
    const find = (e) => Math.floor((e.clientX - root.getBoundingClientRect().left - left) / band);
    root.addEventListener('pointermove', (e) => show(find(e)));
    root.addEventListener('pointerdown', (e) => show(find(e)));
    root.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
    host.hideTip = hide;
    root.addEventListener('focus', () => { if (root.matches(':focus-visible')) show(bars.length - 1); });
    root.addEventListener('blur', hide);
    root.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { show(at + (e.key === 'ArrowLeft' ? -1 : 1)); e.preventDefault(); } if (e.key === 'Escape') hide(); });
    host.append(root, tip);

    const box = el('details', { class: 'tbl' }, el('summary', { text: 'Vezi ca tabel' }));
    box.addEventListener('toggle', () => {
      if (!box.open || box.children.length > 1) return;
      const head = ['', ...series.map((s) => s.name)];
      box.append(el('div', { class: 'scroll' }, table(head, bars.map((b, i) => [b.full || b.label, ...series.map((s) => fmt(s.values[i]))]).reverse())));
    });
    if (openTables.has(id)) { box.open = true; }
    box.addEventListener('toggle', () => { box.open ? openTables.add(id) : openTables.delete(id); });
    host.append(box);
  }
  document.addEventListener('pointerdown', (e) => { for (const c of document.querySelectorAll('.chart')) if (c.hideTip && !c.contains(e.target)) c.hideTip(); });
  const openTables = new Set();
  const range01 = (n) => Array.from({ length: n + 1 }, (_, i) => i);

  /** Daily values as columns, or weekly ones when there are too many days to tell apart. */
  function timeline(list, series) {
    if (list.length <= 45) return [list.map((d) => ({ label: short(d), full: short(d), partial: d === today() })), series];
    const weeks = [...new Set(list.map(monday))];
    const slot = Object.fromEntries(weeks.map((w, i) => [w, i]));
    const grouped = series.map((s) => { const v = weeks.map(() => 0); list.forEach((d, i) => { v[slot[monday(d)]] += s.values[i]; }); return { ...s, values: v }; });
    return [weeks.map((w) => ({ label: short(w), full: week(w), partial: w === monday(today()) })), grouped];
  }
  const byPlatform = (set, field, list) => ['android', 'ios'].filter((p) => platform === 'all' || platform === p)
    .map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: perDay(set, field, list, (r) => r.pl === p) }));
  const total = (series) => sum(series.map((s) => sum(s.values)));

  function table(head, body, classes = []) {
    const t = el('table', { class: 'data' });
    fill(t, head, body, classes);
    return t;
  }
  function fill(t, head, body, classes = []) {
    const cell = (tag, v, i) => { const c = el(tag, classes[i] ? { class: classes[i] } : {}); c.append(v instanceof Node ? v : String(v ?? '')); return c; };
    t.replaceChildren(
      el('thead', {}, el('tr', {}, ...head.map((h, i) => cell('th', h, i)))),
      el('tbody', {}, ...body.map((r) => el('tr', {}, ...r.map((v, i) => cell(i ? 'td' : 'th', v, i))))));
  }
  const nothing = (t, text) => t.replaceChildren(el('tbody', {}, el('tr', {}, el('td', { class: 'dim', text }))));

  /* ---------- sections ---------- */
  function drawNow() {
    const r = rows('now')[0];
    if (!r) return;
    const tile = (k, v, before, extra) => el('div', { class: 'tile' },
      el('p', { class: 'k', text: k }), el('p', { class: 'v', text: n0(v) }),
      el('p', { class: 'd' }, 'Ieri la ora asta: ', el('b', { text: n0(before) })), extra ? el('p', { class: 'd', text: extra }) : null);
    $('tiles').replaceChildren(
      tile('Telefoane noi', r.new_today, r.new_yday, n0(r.new_and) + ' Android, ' + n0(r.new_ios) + ' iPhone'),
      tile('Oameni în aplicație', r.active_today, r.active_yday, n0(r.active_and) + ' Android, ' + n0(r.active_ios) + ' iPhone'),
      tile('Povești deschise', r.stories_today, r.stories_yday, many(r.accounts_today, 'cont nou', 'conturi noi')),
      tile('Vizitatori pe site', r.site_today, r.site_yday, many(r.clicks_today, 'click', 'click-uri') + ' spre magazine'));
    $('online').hidden = false;
    $('online').textContent = r.online30 ? many(r.online30, 'om', 'oameni') + ' în ultimele 30 de minute' : 'Nimeni în ultimele 30 de minute';
  }

  let seen = null;
  function drawFeed() {
    const titles = Object.fromEntries(rows('stories').map((s) => [String(s.id), s.title]));
    const items = [];
    for (const r of rows('feed')) {
      const last = items[items.length - 1];
      if (last && last.kind === r.kind && last.cc === r.cc && last.pl === r.pl && r.kind !== 'store_order') { last.times++; continue; }
      items.push({ ...r, times: 1 });
    }
    const text = (r) => {
      const quoted = titles[r.detail] ? ' „' + titles[r.detail] + '”' : '';
      return {
        new: ['Telefon nou', ''], story_completed: ['A terminat ' + (r.times > 1 ? r.times + ' povești' : 'o poveste'), r.times > 1 ? '' : quoted],
        onboarding_completed: ['Cont nou', ''], paywall_viewed: ['A văzut abonamentul', ', ' + triggerName(r.detail).toLowerCase()],
        quiz_completed: ['A terminat un quiz', r.times > 1 ? ', de ' + r.times + ' ori' : ''], parallel_ending: ['A terminat un joc Lumi paralele', r.times > 1 ? ', de ' + r.times + ' ori' : ''],
        store_click: ['Click de pe site spre ' + (r.pl === 'ios' ? 'App Store' : 'Google Play'), ''], $pageview: ['Vizită pe site', r.times > 1 ? ', ' + r.times + ' pagini' : ''],
        store_order: ['Comandă', r.detail ? ': ' + (PRODUCT[r.detail] || r.detail) : ''],
      }[r.kind] || [r.kind, ''];
    };
    const list = items.slice(0, 30).map((r) => {
      const site = r.kind === '$pageview' || r.kind === 'store_click';
      const [strong, rest] = text(r);
      const where = [site ? '' : PLATFORM[r.pl], country(r.cc)].filter(Boolean).join(', ');
      const id = r.ts + r.kind + r.cc;
      const li = el('li', { class: (r.kind === 'store_order' ? 'order ' : '') + (seen && !seen.has(id) ? 'fresh' : '') },
        el('i', { class: site ? 'site' : r.pl }),
        el('div', {}, el('b', { text: strong }), rest, where ? el('span', { class: 'small', text: ' · ' + where }) : null),
        el('time', { datetime: new Date(r.ts * 1000).toISOString(), 'data-ts': r.ts, text: ago(r.ts) }));
      return [id, li];
    });
    seen = new Set(list.map((x) => x[0]));
    $('feed').replaceChildren(...(list.length ? list.map((x) => x[1]) : [el('li', { class: 'empty', text: 'Nimic în ultimele 3 zile.' })]));
  }
  function ago(ts) {
    const s = Math.max(0, Date.now() / 1000 - ts), d = new Date(ts * 1000);
    if (s < 60) return 'acum';
    if (s < 3600) return 'acum ' + Math.floor(s / 60) + ' min';
    if (localDay(d) === today()) return localTime(d);
    return (localDay(d) === shift(today(), -1) ? 'ieri ' : short(localDay(d)) + ' ') + localTime(d);
  }

  const paid = (o) => o.usd !== 0;
  const dayOf = (o) => localDay(new Date(o.ts * 1000));
  const ordersOn = (o) => platform === 'all' || o.store === platform;

  function drawBrief() {
    if (!D.new || !D.orders || !D.countries) return;
    const w = window_(), out = [];
    const people = byPlatform('new', 'n', w.now), n = total(people), was = sum(perDay('new', 'n', w.before));
    const v = verdict(perDay('new', 'n', w.now), perDay('new', 'n', w.before));
    out.push([many(n, 'telefon nou', 'telefoane noi') + ' în ' + many(w.n, 'zi', 'zile') + '.', ' Înainte: ' + n0(was) + '. ' +
      { up: 'Crește clar.', down: 'Scade clar.', same: 'Cam la fel.', leansUp: 'Pare să crească, dar nu e încă sigur.', leansDown: 'Pare să scadă, dar nu e încă sigur.', few: 'Prea puține ca să se vadă o tendință.' }[v]]);

    const f = funnelSteps(w.now);
    if (f.n) {
      const lost = f.n - f.opened, half = f.opened - f.finished;
      out.push(lost >= half
        ? [n0(lost) + ' din ' + n0(f.n) + ' oameni noi n-au deschis nicio poveste.', ' Aici se pierd cei mai mulți.']
        : [n0(half) + ' din ' + n0(f.opened) + ' au deschis o poveste, dar n-au terminat-o.', ' Aici se pierd cei mai mulți.']);
    }
    const all = rows('orders').filter(ordersOn), recent = all.filter((o) => w.now.includes(dayOf(o)) || dayOf(o) === today()), got = recent.filter(paid);
    const life = all.filter((o) => o.product === 'Lifetime' && o.usd > 0), whole = sum(all.map((o) => o.usd));
    out.push([usd(sum(got.map((o) => o.usd))) + ' din ' + many(got.length, 'comandă', 'comenzi') + ' în ' + many(w.n, 'zi', 'zile') + '.',
      whole ? ' Din tot ce s-a încasat până acum, ' + pct(sum(life.map((o) => o.usd)), whole) + ' vine din varianta pe viață.' : '']);

    const arrived = (c) => (platform === 'all' ? c.new_now : platform === 'ios' ? c.new_ios : c.new_now - c.new_ios);
    const lands = rows('countries').slice().sort((a, b) => arrived(b) - arrived(a)).filter(arrived);
    // Eighty countries are compared at once, so only a jump well past chance is called one.
    const rising = platform === 'all' ? lands.filter((c) => (c.new_now - c.new_before) / Math.sqrt(c.new_now + c.new_before) >= 2.6) : [];
    if (lands.length) out.push(['În 28 de zile, cei mai mulți oameni noi au venit din ' + lands.slice(0, 3).map((c) => country(c.cc, c.country) + ' (' + n0(arrived(c)) + ')').join(', ') + '.',
      rising.length ? ' Cresc clar: ' + rising.map((c) => country(c.cc, c.country) + ' (de la ' + n0(c.new_before) + ' la ' + n0(c.new_now) + ')').join(', ') + '.' : platform === 'all' ? ' Nicio țară nu crește clar încă.' : '']);
    $('brief').replaceChildren(...out.map(([b, t]) => el('li', {}, el('b', { text: b }), t)));
  }

  function drawTrend() {
    if (!D.new || !D.daily || !D.site) return;
    const w = window_();
    const line = (name, set, field, o = {}) => {
      const a = perDay(set, field, w.now, o.filter), b = perDay(set, field, w.before, o.filter);
      const [x, y] = o.average ? [mean(a), mean(b)] : [sum(a), sum(b)], f = o.average ? n1 : n0;
      return [name, el('span', {}, f(x), el('span', { class: 'phone dim', text: 'înainte ' + f(y) })), f(y), chip(verdict(a, b), y ? (x >= y ? '+' : '−') + n0(Math.abs((100 * (x - y)) / y)) + '%' : '')];
    };
    const every = () => true;
    const clicks = platform === 'all' ? (r) => r.play + r.ios : platform === 'ios' ? 'ios' : 'play';
    const body = [
      line('Telefoane noi', 'new', 'n'),
      line('Oameni în aplicație, medie pe zi', 'daily', 'active', { average: true }),
      line('Povești deschise', 'daily', 'stories'),
      line('Povești terminate', 'daily', 'finished'),
      line('Au intrat dintr-o notificare, medie pe zi', 'daily', 'push', { average: true }),
      line('Au văzut abonamentul', 'daily', 'paywall'),
      line('Reclame urmărite până la capăt', 'daily', 'clips'),
      platform === 'all' && line('Vizitatori pe site', 'site', 'visitors', { filter: every }),
      line('Click-uri de pe site spre magazine', 'site', clicks, { filter: every }),
    ].filter(Boolean);
    $('trend-sub').textContent = stop(short(w.now[0]) + ' – ' + short(w.now[w.n - 1]) + ', față de ' + short(w.before[0]) + ' – ' + short(w.before[w.n - 1]) + (platform === 'all' ? '' : ', doar ' + PLATFORM[platform]));
    fill($('trend'), ['', 'Acum', 'Înainte', 'Schimbare'], body, ['', '', 'dim wide', '']);
  }

  function drawPeople() {
    const list = shownDays();
    if (D.new) {
      const s = byPlatform('new', 'n', list);
      $('new-sub').textContent = many(total(s), 'telefon nou', 'telefoane noi') + '. ' + periodText() + '.';
      columns('c-new', ...timeline(list, s), { label: 'Telefoane noi pe zile, Android și iPhone' });
    }
    if (D.daily) {
      const s = byPlatform('daily', 'active', list);
      const weekly = list.length > 45;
      const full = list.slice(0, -1);
      $('active-sub').textContent = 'În medie ' + n1(mean(perDay('daily', 'active', full))) + ' pe zi. ' + periodText() + '.';
      let [bars, shown] = timeline(list, s);
      if (weekly) {
        // People come back, so a week is shown as its average day, not a sum.
        const size = {}; list.forEach((d) => { const k = monday(d); size[k] = (size[k] || 0) + 1; });
        const keys = [...new Set(list.map(monday))];
        shown = shown.map((x) => ({ ...x, values: x.values.map((v, i) => Math.round((10 * v) / size[keys[i]]) / 10) }));
      }
      columns('c-active', bars, shown, { fmt: weekly ? n1 : n0, label: 'Oameni în aplicație pe zi, Android și iPhone' });
    }
  }

  function funnelSteps(list) {
    const set = new Set(list), out = { n: 0, opened: 0, finished: 0, back: 0, accounts: 0, push_ok: 0, paywall: 0 };
    for (const r of rows('new')) if (set.has(r.day) && onPlatform(r)) for (const k in out) out[k] += r[k];
    return out;
  }
  function drawFunnel() {
    if (!D.new) return;
    const list = shownDays().filter((d) => d < today()), f = funnelSteps(list);
    $('funnel-sub').textContent = 'Cei ' + n0(f.n) + ' veniți' + (days ? ' în ultimele ' + many(days, 'zi', 'zile') : ' din 21 iulie') + (platform === 'all' ? '.' : ', ' + PLATFORM[platform] + '.');
    if (!f.n) { $('funnel').replaceChildren(el('li', { class: 'empty', text: 'Nimeni nou în perioada asta.' })); return; }
    const steps = [['Au instalat și au deschis aplicația', f.n], ['Au deschis o poveste', f.opened], ['Au terminat o poveste', f.finished], ['Au revenit în altă zi', f.back],
      ['Au văzut abonamentul', f.paywall], ['Au acceptat notificările', f.push_ok]];
    $('funnel').replaceChildren(...steps.map(([name, v], i) => el('li', {},
      el('div', { class: 'row-top' }, el('span', { text: name }), el('span', {}, el('b', { text: n0(v) }), i ? ' · ' + pct(v, f.n) : '')),
      el('div', { class: 'track' }, v ? el('i', { style: 'width:' + (100 * v) / f.n + '%' }) : null),
      i === 1 && f.n - v > f.opened - f.finished ? el('p', { class: 'leak', text: 'Aici se pierd cei mai mulți: ' + n0(f.n - v) + ' din ' + n0(f.n) + '.' }) : null)));
  }

  function drawBack() {
    if (!D.new) return;
    const weeks = {};
    for (const r of rows('new')) if (onPlatform(r)) { const k = monday(r.day), w = (weeks[k] = weeks[k] || { n: 0, d1: 0, w1: 0, m1: 0 }); for (const f in w) w[f] += r[f]; }
    const keys = Object.keys(weeks).sort().reverse().slice(0, 9);
    const share = (v, w, ready) => (ready ? (w.n ? pct(v, w.n) : '–') : el('span', { class: 'dim', text: 'în curs' }));
    fill($('back'), ['Săptămâna', 'Noi', 'A doua zi', 'În 7 zile', 'Zilele 8–28'], keys.map((k) => {
      const w = weeks[k], end = shift(k, 6);
      return [week(k), n0(w.n), share(w.d1, w, shift(end, 1) < today()), share(w.w1, w, shift(end, 7) < today()), share(w.m1, w, shift(end, 28) < today())];
    }), ['', 'dim', '', '', '']);
  }

  function drawMoney() {
    if (!D.orders) return;
    const all = rows('orders').filter(ordersOn);
    const from = days ? shift(today(), -days) : '0000';
    const inPeriod = all.filter((o) => dayOf(o) >= from);
    const got = inPeriod.filter(paid);
    $('orders-sub').textContent = usd(sum(got.map((o) => o.usd))) + (days ? ' în ultimele ' + many(days, 'zi', 'zile') : ' în total') + '. De la lansare: ' + usd(sum(all.map((o) => o.usd))) + ' din ' + many(all.filter(paid).length, 'plată', 'plăți') + '.';
    if (!all.length) nothing($('orders'), 'Nicio comandă încă.');
    else fill($('orders'), ['Data', 'Ce', 'De unde', 'Suma'], all.slice(0, 40).map((o) => {
      const [name, tone] = KIND[o.kind] || [o.kind, ''];
      const where = [PLATFORM[o.store] || o.store, country(o.country)].filter(Boolean).join(', ');
      return [short(dayOf(o)), el('span', { class: 'what' }, PRODUCT[o.product] || o.product, el('span', { class: 'chip ' + tone, text: name }), el('span', { class: 'phone dim', text: where })), where, o.usd ? usd(o.usd) : '–'];
    }), ['date', 'left', 'left wide', '']);

    const first = '2026-06', months = [];
    for (let m = first; m <= today().slice(0, 7); m = shift(m + '-28', 6).slice(0, 7)) months.push(m);
    const s = ['android', 'ios'].filter((p) => platform === 'all' || p === platform).map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: months.map((m) => sum(rows('orders').filter((o) => o.store === p && dayOf(o).startsWith(m)).map((o) => o.usd))) }));
    const label = (m) => ({ label: MONTHS[+m.slice(5) - 1], full: LONG[+m.slice(5) - 1] + ' ' + m.slice(0, 4), partial: m === today().slice(0, 7) });
    columns('c-money', months.map(label), s, { fmt: usd, axis: (v) => '$' + n0(v), tickWidth: 44, label: 'Încasări pe luni, în dolari' });

    if (D.stores) {
      const a = ['android', 'ios'].filter((p) => platform === 'all' || p === platform).map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: months.map((m) => sum(rows('stores').filter((r) => r.day.startsWith(m)).map((r) => r['ads_' + p + '_eur']))) }));
      columns('c-ads', months.map(label), a, { fmt: eur, axis: (v) => n1(v) + ' €', tickWidth: 44, label: 'Câștig din reclame pe luni, în euro' });
    }
    if (D.paywall) bars($('paywall'), rows('paywall').slice(0, 8).map((r) => [triggerName(r.trigger), r.people]));
  }

  function bars(host, list) {
    const max = Math.max(1, ...list.map((x) => x[1]));
    host.replaceChildren(...list.map(([name, v]) => el('div', { class: 'row' }, el('div', { class: 'row-top' }, el('span', { text: name }), el('b', { text: n0(v) })), el('div', { class: 'track' }, el('i', { style: 'width:' + (100 * v) / max + '%' })))));
  }

  function drawStores() {
    const all = rows('stores');
    if (!all.length) return;
    const lastWith = (f) => all.filter((r) => r[f] >= 0).map((r) => r.day).pop();
    const play = lastWith('play_installs'), ios = lastWith('ios_installs');
    const old = shift(today(), -4) > play || shift(today(), -4) > ios;
    $('stores-sub').textContent = stop('Google Play până pe ' + short(play) + ', App Store până pe ' + short(ios)) + ' Google și Apple le publică cu una-două zile întârziere.' +
      (old ? ' S-au oprit aici pentru că magazinele nu sunt legate încă de pagină.' : '');
    const n = days || 0;
    const span = (end, back) => (n ? [shift(end, 1 - n - back * n), shift(end, -back * n)] : [all[0].day, end]);
    const add = (f, [a, b]) => sum(all.filter((r) => r.day >= a && r.day <= b && r[f] >= 0).map((r) => r[f]));
    const complete = (end) => n && shift(end, 1 - 2 * n) >= (end === ios ? '2026-06-26' : all[0].day);
    const cell = (f, end) => {
      const now = add(f, span(end, 0));
      return complete(end) ? el('span', {}, n0(now), el('span', { class: 'dim before', text: ' înainte ' + n0(add(f, span(end, 1))) })) : n0(now);
    };
    const rate = (a, b, end) => { const s = span(end, 0), seenBy = add(b, s); return seenBy ? n1((1000 * add(a, s)) / seenBy) : '–'; };
    fill($('stores'), [n ? 'Ultimele ' + many(n, 'zi', 'zile') + ' publicate' : 'Toate zilele', 'Google Play', 'App Store'], [
      ['Afișări în magazin', cell('play_seen', play), cell('ios_seen', ios)],
      ['Au deschis pagina aplicației', el('span', { class: 'dim', text: 'nu se publică' }), cell('ios_views', ios)],
      ['Au instalat', cell('play_installs', play), cell('ios_installs', ios)],
      ['Instalări la 1.000 de afișări', rate('play_installs', 'play_seen', play), rate('ios_installs', 'ios_seen', ios)],
      ['Au dezinstalat', cell('play_lost', play), el('span', { class: 'dim', text: 'nu se publică' })],
      ['Instalări din ' + +all[0].day.slice(8) + ' ' + LONG[+all[0].day.slice(5, 7) - 1], n0(add('play_installs', [all[0].day, play])), n0(add('ios_installs', [all[0].day, ios]))],
    ]);
    $('card-play').hidden = platform === 'ios';
    const weeks = [...new Set(all.filter((r) => r.play_installs >= 0).map((r) => monday(r.day)))].slice(-14);
    const per = (f) => weeks.map((w) => sum(all.filter((r) => monday(r.day) === w && r[f] >= 0).map((r) => r[f])));
    columns('c-keep', weeks.map((w) => ({ label: short(w), full: week(w), partial: w === monday(play) && shift(w, 6) > play })),
      [{ name: 'Instalări', color: 'var(--android)', values: per('play_installs') }, { name: 'Dezinstalări', color: 'var(--site)', values: per('play_lost') }], { grouped: true, label: 'Instalări și dezinstalări Android pe săptămâni' });
  }

  function drawSite() {
    if (D.site) {
      const list = shownDays(), every = () => true;
      const v = [{ name: 'Vizitatori', color: COLOR.site, values: perDay('site', 'visitors', list, every) }];
      const c = [{ name: 'Google Play', color: COLOR.android, values: perDay('site', 'play', list, every) }, { name: 'App Store', color: COLOR.ios, values: perDay('site', 'ios', list, every) }];
      const when = days ? 'Ultimele ' + many(days, 'zi', 'zile') + ' și azi.' : 'De la 21 iulie.';
      $('site-sub').textContent = many(sum(v[0].values), 'vizitator', 'vizitatori') + '. ' + when;
      $('click-sub').textContent = many(total(c), 'click', 'click-uri') + '. ' + when;
      columns('c-site', ...timeline(list, v), { label: 'Vizitatori pe site pe zile' });
      columns('c-click', ...timeline(list, c), { label: 'Click-uri spre magazine pe zile', empty: 'Niciun click în perioada asta.' });
    }
    if (D.sources) fill($('sources'), ['', 'Vizitatori', 'Înainte', 'Spre Google Play', 'Spre App Store'],
      rows('sources').filter((r) => r.visitors || r.play || r.ios).slice(0, 16).map((r) => [sourceName(r.src), n0(r.visitors), n0(r.visitors_before), n0(r.play), n0(r.ios)]), ['', '', 'dim', '', '']);
  }

  function drawCountries() {
    if (!D.countries) return;
    const list = rows('countries'), top = allCountries ? list : list.slice(0, 12);
    fill($('countries'), ['', 'În aplicație', 'Înainte', 'Noi', 'Noi, înainte', 'Au văzut abonamentul'], top.map((c) => [country(c.cc, c.country), n0(c.active), n0(c.active_before), n0(c.new_now), n0(c.new_before), n0(c.paywall)]), ['', '', 'dim', '', 'dim wide', 'wide']);
    $('more-countries').hidden = allCountries || list.length <= 12;
  }

  function drawStories() {
    if (!D.stories) return;
    fill($('stories'), ['', 'Deschisă de', 'Terminată de'], rows('stories').slice(0, 12).map((s) => [
      el('span', {}, s.title || 'Poveste din ' + short(String(s.story_date).slice(0, 10)), el('span', { class: 'dim', text: ' · ' + +String(s.story_date).slice(0, 4) })), n0(s.readers), el('span', {}, n0(s.finishers), el('span', { class: 'dim', text: ' (' + pct(s.finishers, s.readers) + ')' }))]), ['story']);
  }

  function drawRest() {
    if (D.hours) {
      const by = Object.fromEntries(rows('hours').map((r) => [r.hour, r])), h = Array.from({ length: 24 }, (_, i) => i);
      columns('c-hours', h.map((i) => ({ label: String(i), full: 'Ora ' + i + ':00 – ' + i + ':59' })), ['android', 'ios'].filter((p) => platform === 'all' || p === platform).map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: h.map((i) => (by[i] ? by[i][p] : 0)) })), { tickWidth: 34, label: 'Deschideri ale aplicației pe ore' });
    }
    if (D.versions) {
      const out = [];
      for (const p of ['android', 'ios']) {
        if (platform !== 'all' && platform !== p) continue;
        const list = rows('versions').filter((r) => r.pl === p), all = sum(list.map((r) => r.people));
        for (const r of list) out.push(el('div', { class: 'row' }, el('div', { class: 'row-top' }, el('span', { text: PLATFORM[p] + ' ' + r.version }), el('span', {}, el('b', { text: n0(r.people) }), ' · ' + pct(r.people, all))), el('div', { class: 'track' }, el('i', { class: p, style: 'width:' + (100 * r.people) / all + '%' }))));
      }
      $('versions').replaceChildren(...out);
    }
    if (D.daily) {
      const w = range(shift(today(), -7), shift(today(), -1)), failed = sum(perDay('daily', 'failed', w));
      $('health').textContent = failed ? 'Încărcări eșuate în aplicație, ultimele 7 zile: ' + n0(failed) + '.' : 'Nicio încărcare eșuată în ultimele 7 zile.';
    }
  }

  const DRAW = {
    now: [drawNow], feed: [drawFeed], orders: [drawMoney, drawBrief], new: [drawPeople, drawTrend, drawFunnel, drawBack, drawBrief], daily: [drawPeople, drawTrend, drawRest],
    site: [drawSite, drawTrend], stores: [drawStores, drawMoney], sources: [drawSite], countries: [drawCountries, drawBrief], stories: [drawStories, drawFeed], paywall: [drawMoney], hours: [drawRest], versions: [drawRest],
  };
  const drawAll = () => [drawNow, drawFeed, drawBrief, drawTrend, drawPeople, drawFunnel, drawBack, drawMoney, drawStores, drawSite, drawCountries, drawStories, drawRest].forEach((f) => f());

  /* ---------- status line ---------- */
  function status() {
    const s = Math.round((Date.now() - lastOk) / 1000);
    $('live-dot').classList.toggle('off', failing);
    $('live-text').textContent = !lastOk ? 'Se încarcă…'
      : failing ? 'Nu pot lua date noi. Ultimele: ' + localTime(new Date(lastOk))
        : 'Live, actualizat ' + (s < 5 ? 'acum' : s < 60 ? 'acum ' + s + ' s' : 'la ' + localTime(new Date(lastOk)));
    document.querySelectorAll('#feed time').forEach((t) => { t.textContent = ago(+t.dataset.ts); });
  }

  /* ---------- in and out ---------- */
  const PROBLEM = { 401: 'Parola nu e bună.', 429: 'Prea multe încercări. Mai încearcă peste 15 minute.', 404: 'Pagina nu e pornită încă pe server.' };
  let timers = [];
  function gate(message) {
    timers.forEach(clearInterval); timers = [];
    $('page').hidden = true; $('gate').hidden = false;
    $('login-error').textContent = message || '';
    $('password').focus();
  }
  const leave = (e) => { if (e.status === 401) { password = null; keep.set('p', null); } gate(PROBLEM[e.status] || 'Serverul nu răspunde. Mai încearcă.'); };
  const refresh = (sets) => load(sets, (set) => DRAW[set].forEach((f) => f())).then(status).catch(leave);

  async function enter() {
    await ask('now', 10);
    lastOk = Date.now();
    keep.set('p', password);
    $('gate').hidden = true; $('page').hidden = false;
    drawNow(); status();
    await refresh(['feed', 'orders', ...SLOW]);
    timers.push(setInterval(() => { if (!document.hidden) refresh(LIVE); }, LIVE_EVERY));
    timers.push(setInterval(() => { if (!document.hidden) refresh(SLOW); }, SLOW_EVERY));
    timers.push(setInterval(status, 1000));
  }
  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = e.target.querySelector('button');
    button.disabled = true; $('login-error').textContent = '';
    password = $('password').value;
    try { await enter(); $('password').value = ''; } catch (err) { leave(err); }
    button.disabled = false;
  });
  $('logout').addEventListener('click', () => { password = null; keep.set('p', null); for (const k in D) delete D[k]; lastOk = 0; gate(); });

  function choose(id, get, set) {
    const mark = () => $(id).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(get()))));
    $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; set(b.dataset.v); keep.set(id, b.dataset.v); mark(); drawAll(); });
    mark();
  }
  choose('range', () => days, (v) => { days = +v; });
  choose('platform', () => platform, (v) => { platform = v; });
  $('more-countries').addEventListener('click', () => { allCountries = true; drawCountries(); });

  document.addEventListener('visibilitychange', () => { if (!document.hidden && timers.length && Date.now() - lastOk > 30e3) refresh(LIVE); });
  let resizing;
  let lastWidth = innerWidth;
  addEventListener('resize', () => { if (innerWidth === lastWidth) return; lastWidth = innerWidth; clearTimeout(resizing); resizing = setTimeout(() => { if (timers.length) drawAll(); }, 150); });

  if (password) enter().catch(leave); else gate();
})();
