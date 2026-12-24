/* Daily History: the owners' private statistics page. The page holds no numbers and no keys;
   everything comes from the server after the password. */
import { loadWorld, Globe, drawMap } from './world.js';

const API = (location.hostname === 'localhost' ? '' : 'https://daily-history-server-production.up.railway.app') + '/api/v1/stats/';
const ZONE = 'Europe/Bucharest';
const START = '2026-07-21';                 // the first day the app was measured
const LIVE_FOR = 5 * 60;                    // seconds without a sign before someone is no longer "here"
const LIVE = ['now', 'people', 'orders'], SLOW = ['new', 'daily', 'countries', 'stories', 'site', 'stores', 'mix', 'sources', 'hours', 'paywall'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- making elements; data only ever goes in as text ---------- */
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
const svg = (tag, props, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in props) n.setAttribute(k, props[k]);
  if (text !== undefined) n.textContent = text;
  return n;
};
const dot = (color) => el('i', { style: 'background:' + color });
function flag(cc) {
  const img = el('img', { alt: '', width: 40, height: 40 });
  img.addEventListener('error', () => { img.src = 'flags/xx.svg'; }, { once: true });
  img.src = 'flags/' + (/^[A-Z]{2}$/.test(cc || '') ? cc.toLowerCase() : 'xx') + '.svg';
  return img;
}
const keep = {
  get(k) { try { return localStorage.getItem('dhs_' + k); } catch (e) { return null; } },
  set(k, v) { try { v === null ? localStorage.removeItem('dhs_' + k) : localStorage.setItem('dhs_' + k, v); } catch (e) { /* private mode */ } },
};

/* ---------- numbers, dates, names ---------- */
const number = (o) => new Intl.NumberFormat('ro-RO', o);
const f0 = number({ maximumFractionDigits: 0 }), f1 = number({ maximumFractionDigits: 1 }), f2 = number({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n0 = (v) => f0.format(v), n1 = (v) => f1.format(v);
const dollars = (v) => (v < 0 ? '−' : '') + '$' + n0(Math.abs(v));
const usd = (v) => (v < 0 ? '−' : '') + '$' + f2.format(Math.abs(v));
const eur = (v) => f2.format(v) + ' €';
const of100 = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const de = (n) => (n === 0 || (n % 100 > 0 && n % 100 < 20) ? '' : 'de ');
/** 1 om, 5 oameni, 25 de oameni */
const many = (n, one, more) => (n === 1 ? '1 ' + one : n0(n) + ' ' + de(n) + more);
const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
const LONG = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const clock = () => Date.now() / 1000;
const dayOf = (ts) => new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE }).format(new Date(ts * 1000));
const timeOf = (ts) => new Intl.DateTimeFormat('ro-RO', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(ts * 1000));
const today = () => dayOf(clock());
const shift = (day, by) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); };
const span = (from, to) => { const out = []; for (let d = from; d <= to; d = shift(d, 1)) out.push(d); return out; };
const short = (day) => +day.slice(8) + ' ' + MONTHS[+day.slice(5, 7) - 1];
const long = (day) => +day.slice(8) + ' ' + LONG[+day.slice(5, 7) - 1];
const monday = (day) => shift(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7));
const week = (from) => { const to = shift(from, 6); return (from.slice(5, 7) === to.slice(5, 7) ? +from.slice(8) : short(from)) + ' – ' + short(to); };
let regions = null;
try { regions = new Intl.DisplayNames(['ro'], { type: 'region' }); } catch (e) { /* old browser */ }
const EVERYDAY = { US: 'SUA', GB: 'Marea Britanie', CD: 'Congo (RDC)', HK: 'Hong Kong', MO: 'Macao', PS: 'Palestina', CZ: 'Cehia', NL: 'Olanda' };
const land = (cc, fallback) => { try { return EVERYDAY[cc] || (cc && regions && regions.of(cc)) || fallback || 'Țară necunoscută'; } catch (e) { return fallback || cc; } };
const PLATFORM = { android: 'Android', ios: 'iPhone', site: 'Site' };
const COLOR = { android: 'var(--android)', ios: 'var(--ios)', site: 'var(--site)', gold: 'var(--gold)' };
const PRODUCT = { Lifetime: 'Pe viață', Yearly: 'Un an', Monthly: 'O lună' };
const KIND = { new: '', renewal: 'reînnoire', refund: 'rambursată', cancel: 'a oprit reînnoirea', expired: 'a expirat' };
const TRIGGER = {
  third_session: 'La a treia vizită', first_quiz: 'După primul quiz', pro_card_section: 'Secțiunea PRO de pe prima pagină', pro_card_tap: 'Pe o poveste PRO',
  deep_dive_gate: 'La articolul lung', profile_upsell: 'Din profil', pro_day_locked: 'La o zi blocată', parallel_runs_out: 'Fără încercări în Lumi paralele',
  saved_screen: 'Din povești salvate', profile_theme_locked: 'La o temă blocată', pass_expiring: 'Când expiră accesul', save_limit: 'La limita de salvări',
  pro_story_blocked: 'Pe o poveste PRO blocată', map_layer_pro: 'Pe hartă', streak_at_risk: 'Când își pierde seria', rewarded_milestone: 'După reclame', unknown: 'Din alt loc',
};
const triggerName = (t) => TRIGGER[t] || (/^locked_future/.test(t) ? 'La o zi din viitor' : t.replace(/_/g, ' '));
const SITES = { direct: 'Direct', facebook: 'Facebook', instagram: 'Instagram', ig: 'Instagram', tiktok: 'TikTok', google: 'Google', bing: 'Bing', yahoo: 'Yahoo', producthunt: 'Product Hunt', 'chatgpt.com': 'ChatGPT', 'api.microsoft.ai': 'Copilot', 'duckduckgo.com': 'DuckDuckGo', 'www.ecosia.org': 'Ecosia', 'www.qwant.com': 'Qwant' };
const siteName = (s) => SITES[s] || Object.entries(SITES).find(([k]) => k.length > 3 && s.includes(k))?.[1] || s.replace(/^www\./, '');

/* ---------- state ---------- */
const D = {};                                // set name -> [{column: value}]
let password = keep.get('p');
let days = +(keep.get('range') ?? 28);
let platform = keep.get('platform') || 'all';
let view = 'live', world = null, globe = null;
let lastOk = 0, failing = false, allLands = false, mapAt = () => null;
const rows = (set) => D[set] || [];
const mine = (r) => platform === 'all' || r.pl === platform;
/** The part of a total that belongs to the chosen platform. */
const part = (all, ios) => (platform === 'all' ? all : platform === 'ios' ? ios : all - ios);

/* ---------- server ---------- */
const encode = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
class Refused extends Error { constructor(status) { super('status ' + status); this.status = status; } }
async function ask(set, tries = 6) {
  const res = await fetch(API + set, { headers: { Authorization: 'Stats ' + encode(password) }, cache: 'no-store' });
  if (res.status === 503 && tries > 1) { await new Promise((r) => setTimeout(r, 1500)); return ask(set, tries - 1); }
  if (!res.ok) throw new Refused(res.status);
  const a = await res.json();
  D[set] = a.results.map((r) => Object.fromEntries(a.columns.map((c, i) => [c, r[i]])));
}
/** Two at a time: that is all the server lets this page wait on. */
async function load(sets) {
  const queue = sets.slice();
  let failed = 0;
  const worker = async () => {
    for (let set = queue.shift(); set; set = queue.shift()) {
      try { await ask(set); } catch (e) {
        if ([401, 404, 429].includes(e.status)) throw e;
        failed++; continue;
      }
      draw(set);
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
function perDay(set, field, list, filter = mine) {
  const by = {};
  for (const r of rows(set)) if (filter(r)) by[r.day] = (by[r.day] || 0) + (typeof field === 'function' ? field(r) : r[field]);
  return list.map((d) => by[d] || 0);
}
/** Is the change between two runs of days bigger than the usual day-to-day noise? */
function verdict(now, before) {
  if (sum(now) + sum(before) < 10) return { few: true, change: '' };
  const a = mean(now), b = mean(before), noise = Math.sqrt(spread(now) / now.length + spread(before) / before.length);
  const sure = noise ? Math.abs((a - b) / noise) >= 2.1 : a !== b;
  return { sure, up: a > b, flat: !sure && Math.abs(a - b) < 0.1 * b, change: b ? n0(Math.abs((100 * (a - b)) / b)) + '%' : '' };
}
/** Full days only: today is still being written. */
const compared = () => { const n = days === 7 ? 7 : 28, end = shift(today(), -1); return { n, now: span(shift(end, 1 - n), end), before: span(shift(end, 1 - 2 * n), shift(end, -n)) }; };
const shown = () => span(days ? shift(today(), -days) : START, today());
const fromOrders = (n) => (n === 1 ? 'dintr-o comandă' : 'din ' + many(n, '', 'comenzi'));
const inDays = (n) => 'în ' + many(n, 'zi', 'zile');

/* ---------- charts ---------- */
const openTables = new Set();
function nice(max) {
  if (max <= 4) return Math.max(1, Math.ceil(max));
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= max);
}
const capped = (x, y, w, h, r) => { r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };

/** Columns with only a baseline and the highest value written down. `bars`: [{label, full, partial}]. */
function columns(id, bars, series, o = {}) {
  const host = $(id), width = host.clientWidth, fmt = o.fmt || n0;
  if (!width) return;
  host.replaceChildren();
  series = series.filter((s) => s.values.some(Boolean));
  if (!series.length) { host.append(el('p', { class: 'empty', text: 'Nimic în perioada asta.' })); return; }
  if (series.length > 1) host.append(el('p', { class: 'key' }, ...series.map((s) => el('span', {}, dot(s.color), s.name))));

  const beside = o.beside && series.length > 1, H = o.height || 250, top = 26, bottom = 28, plot = H - top - bottom;
  const totals = bars.map((_, i) => (beside ? Math.max(...series.map((s) => s.values[i])) : sum(series.map((s) => s.values[i]))));
  const peak = totals.indexOf(Math.max(...totals)), max = nice(totals[peak]), band = width / bars.length, slot = Math.max(1.5, Math.min(26, band * 0.66));
  const y = (v) => top + plot - (plot * v) / max;
  const root = svg('svg', { viewBox: `0 0 ${width} ${H}`, height: H, role: 'img', tabindex: '0', 'aria-label': o.label || '' });
  const cols = bars.map((b, i) => {
    const g = svg('g', { class: 'col' }), x0 = band * i + (band - slot) / 2;
    if (beside) {
      const w = (slot - 2) / series.length;
      series.forEach((s, k) => { const v = s.values[i]; if (v > 0) g.append(svg('path', { d: capped(x0 + k * (w + 2), y(v), w, y(0) - y(v), 4), style: 'fill:' + s.color })); });
    } else {
      const last = series.map((s) => s.values[i] > 0).lastIndexOf(true);
      let base = 0;
      series.forEach((s, k) => {
        const v = s.values[i];
        if (!(v > 0)) return;
        const y1 = y(base + v), h = Math.max(1, y(base) - y1 - (base ? 2 : 0));
        g.append(svg('path', { d: capped(x0, y1, slot, h, k === last ? 4 : 0), style: 'fill:' + (o.peakColor && i === peak ? o.peakColor : s.color), opacity: b.partial ? 0.5 : 1 }));
        base += v;
      });
    }
    root.append(g);
    return g;
  });
  root.append(svg('line', { x1: 0, x2: width, y1: y(0) + 0.5, y2: y(0) + 0.5, stroke: 'var(--line)' }));
  const half = 4.2 * fmt(totals[peak]).length;
  root.append(svg('text', { class: 'peak', 'text-anchor': 'middle', x: Math.min(width - half, Math.max(half, band * (peak + 0.5))), y: y(totals[peak]) - 9 }, fmt(totals[peak])));
  const step = Math.max(1, Math.ceil(bars.length / Math.max(1, Math.floor(width / (o.room || 84)))));
  let free = width + 1;
  for (let i = bars.length - 1; i >= 0; i -= step) {
    const w = 7 * bars[i].label.length, start = Math.max(0, Math.min(width - w, band * (i + 0.5) - w / 2));
    if (start + w > free) continue;
    root.append(svg('text', { x: start + w / 2, y: H - 6, 'text-anchor': 'middle' }, bars[i].label));
    free = start - 14;
  }

  const tip = el('div', { class: 'tip', hidden: '' });
  let at = -1;
  const hide = () => { tip.hidden = true; root.classList.remove('on'); cols[at]?.classList.remove('at'); };
  const show = (i) => {
    cols[at]?.classList.remove('at');
    at = Math.max(0, Math.min(bars.length - 1, i));
    root.classList.add('on'); cols[at].classList.add('at');
    tip.replaceChildren(el('p', { text: (bars[at].full || bars[at].label) + (bars[at].partial ? ', până acum' : '') }),
      ...series.map((s) => el('div', {}, dot(s.color), el('b', { text: fmt(s.values[at]) }), series.length > 1 ? s.name : o.unit || s.name)));
    tip.hidden = false;
    const x = band * (at + 0.5), w = tip.offsetWidth;
    tip.style.transform = `translate(${Math.max(0, Math.min(width - w, x > width / 2 ? x - w - 14 : x + 14))}px, ${series.length > 1 ? 36 : 0}px)`;
  };
  const find = (e) => Math.floor((e.clientX - root.getBoundingClientRect().left) / band);
  root.addEventListener('pointermove', (e) => show(find(e)));
  root.addEventListener('pointerdown', (e) => show(find(e)));
  root.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
  root.addEventListener('blur', hide);
  root.addEventListener('keydown', (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { show(at + (e.key === 'ArrowLeft' ? -1 : 1)); e.preventDefault(); } if (e.key === 'Escape') hide(); });
  host.hideTip = hide;
  const box = el('details', { class: 'tbl' }, el('summary', { text: 'Vezi ca tabel' }));
  const fill = () => { if (box.open && box.children.length < 2) box.append(el('div', { class: 'scroll' }, table(['', ...series.map((s) => s.name)], bars.map((b, i) => [b.full || b.label, ...series.map((s) => fmt(s.values[i]))]).reverse()))); };
  box.addEventListener('toggle', () => { box.open ? openTables.add(id) : openTables.delete(id); fill(); });
  if (openTables.has(id)) { box.open = true; fill(); }
  host.append(root, tip, box);
}
document.addEventListener('pointerdown', (e) => { for (const c of document.querySelectorAll('.chart')) if (c.hideTip && !c.contains(e.target)) c.hideTip(); });

/** Daily values as columns, or weekly ones when there are too many days to tell apart. */
function timeline(list, series) {
  if (list.length <= 45) return [list.map((d) => ({ label: short(d), full: long(d), partial: d === today() })), series];
  const weeks = [...new Set(list.map(monday))], slot = Object.fromEntries(weeks.map((w, i) => [w, i]));
  const by = series.map((s) => { const v = weeks.map(() => 0); list.forEach((d, i) => { v[slot[monday(d)]] += s.values[i]; }); return { ...s, values: v }; });
  return [weeks.map((w) => ({ label: short(w), full: week(w), partial: w === monday(today()) })), by];
}
const shownPlatforms = () => ['android', 'ios'].filter((p) => platform === 'all' || platform === p);
const byPlatform = (set, field, list) => shownPlatforms().map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: perDay(set, field, list, (r) => r.pl === p) }));

/** The last days in gold, after the same number of days before them in grey. */
function spark(before, now) {
  const all = [...before, ...now], W = 220, H = 34, n = all.length;
  const smooth = all.map((_, i) => mean(all.slice(Math.max(0, i - 2), i + 3))), max = Math.max(0.1, ...smooth);
  const line = (from, to) => smooth.slice(from, to).map((v, k) => (k ? 'L' : 'M') + (((from + k) / (n - 1)) * W).toFixed(1) + ',' + (H - 3 - (v / max) * (H - 7)).toFixed(1)).join('');
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), o = { fill: 'none', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  s.append(svg('path', { ...o, d: line(0, before.length + 1), stroke: 'rgba(180,182,190,.42)' }), svg('path', { ...o, d: line(before.length, n), stroke: 'var(--gold)' }));
  return s;
}
/** A hundred people as a hundred dots; the lit ones got there. */
function hundred(lit) {
  const s = svg('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': lit + ' din 100' });
  for (let i = 0; i < 100; i++) s.append(svg('circle', { cx: (i % 10) * 10 + 5, cy: 95 - Math.floor(i / 10) * 10, r: 3.1, fill: i < lit ? 'var(--gold)' : 'rgba(226,230,244,.13)' }));
  return s;
}
function table(head, body) {
  const cell = (v, i) => { const c = el(i ? 'td' : 'th', v && v.wait ? { class: 'wait' } : {}); c.append(v && v.wait ? v.wait : String(v)); return c; };
  return el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { text: h })))), el('tbody', {}, ...body.map((r) => el('tr', {}, ...r.map(cell)))));
}
/** Rows of [name, value, [{v, color}], note]. */
function bars(host, list, top) {
  const max = top || Math.max(1, ...list.map((r) => sum(r[2].map((p) => p.v))));
  host.replaceChildren(...(list.length ? list.map(([name, value, parts, note]) => el('li', {},
    el('p', {}, el('span', { text: name }), el('b', {}, value, note ? el('small', { text: note }) : null)),
    el('div', {}, ...parts.filter((p) => p.v > 0).map((p) => el('i', { style: `width:${(100 * p.v) / max}%;background:${p.color}` }))))) : [el('li', { class: 'empty', text: 'Nimic încă.' })]));
}
const split = (r) => shownPlatforms().map((p) => ({ v: r[p], color: COLOR[p] }));
const count = (r) => sum(shownPlatforms().map((p) => r[p]));

/** Numbers count up the first time and roll when they change. */
const rolled = {};
function roll(node, to, fmt = n0) {
  const from = rolled[node.id] ?? 0;
  rolled[node.id] = to;
  if (from === to || calm.matches) { node.textContent = fmt(to); return; }
  const t0 = performance.now(), run = (t) => {
    if (rolled[node.id] !== to) return;
    const f = Math.min(1, (t - t0) / 900);
    node.textContent = fmt(f === 1 ? to : from + (to - from) * (1 - (1 - f) ** 4));
    if (f < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}

/* ---------- acum ---------- */
const here = (p) => clock() - p.last < LIVE_FOR;
const minutes = (ts) => Math.max(1, Math.floor((clock() - ts) / 60));
const when = (ts) => (clock() - ts < 3600 ? 'acum ' + minutes(ts) + ' min' : (dayOf(ts) === today() ? 'la ' : 'ieri la ') + timeOf(ts));
/** What someone does, while they do it and once it is over. */
function said([, kind, detail], now) {
  const title = detail && !/^\d+$/.test(detail) ? '„' + detail + '”' : 'o poveste', store = detail === 'ios' ? 'App Store' : 'Google Play';
  const say = {
    app_opened: ['tocmai a intrat', 'a deschis aplicația'], notification_opened: ['a intrat din notificare'],
    story_opened: ['citește ' + title, 'a deschis ' + title], story_completed: ['a terminat ' + title],
    quiz_completed: ['a terminat un quiz'], parallel_started: ['joacă Lumi paralele', 'a început un joc Lumi paralele'], parallel_ending: ['a terminat un joc Lumi paralele'],
    universes_hub_viewed: ['alege un joc Lumi paralele', 's-a uitat la Lumi paralele'], paywall_viewed: ['se uită la abonament', 'a văzut abonamentul'], wheel_spun: ['a învârtit roata zilei'],
    rewarded_ad_completed: ['a urmărit o reclamă'], onboarding_completed: ['și-a făcut cont'], signup_cta_tapped: ['își face cont', 'a apăsat pe „Creează cont”'],
    $pageview: ['citește pe site', 'a deschis o pagină pe site'], store_click: ['a apăsat spre ' + store],
  }[kind] || {
    today: ['e pe prima pagină', 'a stat pe prima pagină'], discover: ['caută în Explorează', 's-a uitat în Explorează'], universes: ['alege un joc Lumi paralele', 's-a uitat la Lumi paralele'],
    saved: ['e la povești salvate', 's-a uitat la povești salvate'], map: ['e pe hartă', 's-a uitat pe hartă'], timeline: ['e pe cronologie', 's-a uitat pe cronologie'], search: ['caută o poveste', 'a căutat o poveste'],
  }[detail] || ['e în aplicație', 'a folosit aplicația'];
  return now ? say[0] : say[say.length - 1];
}
const doing = (p) => (p.steps.length ? said(p.steps[p.steps.length - 1], true) : 'e în aplicație');
/** A whole visit in a few words. */
function summed(p) {
  if (p.pl === 'site') return (p.stories > 1 ? 'a citit ' + many(p.stories, 'pagină', 'pagini') : 'a citit o pagină') + (p.finished ? ', apoi a mers în magazin' : '');
  const did = new Set(p.steps.map((s) => s[1])), out = [], stories = (n) => (n === 1 ? 'o poveste' : many(n, 'poveste', 'povești'));
  if (p.finished) out.push('a terminat ' + stories(p.finished));
  else if (p.stories) out.push('a deschis ' + stories(p.stories));
  if (did.has('onboarding_completed')) out.push('și-a făcut cont');
  if (did.has('parallel_started') || did.has('parallel_ending')) out.push('a jucat Lumi paralele');
  if (did.has('paywall_viewed')) out.push('a văzut abonamentul');
  if (did.has('quiz_completed')) out.push('a făcut un quiz');
  if (did.has('wheel_spun')) out.push('a învârtit roata');
  if (!out.length && did.has('universes_hub_viewed')) out.push('s-a uitat la Lumi paralele');
  return out.slice(0, 2).join(', ') || 'doar a intrat';
}
const isNew = (p) => p.pl !== 'site' && dayOf(p.first) === dayOf(p.last);
const lately = () => rows('people').filter((p) => p.cc);

let known = null, opened = null;
function person(p) {
  const on = here(p), id = p.id + p.pl;
  const button = el('button', { class: 'person', 'aria-expanded': String(opened === id), 'data-id': id },
    el('span', { class: 'flag' + (on ? ' on' : '') }, flag(p.cc)),
    el('span', {}, el('b', { text: land(p.cc, p.country) }), isNew(p) ? el('em', { text: 'om nou' }) : null, p.pro ? el('em', { text: 'PRO' }) : null,
      el('small', {}, dot(COLOR[p.pl]), PLATFORM[p.pl] + ', ' + (on ? doing(p) : summed(p)))),
    el('time', { class: on ? 'on' : '', 'data-ts': p.last, text: on ? 'live' : clock() - p.last < 3600 ? minutes(p.last) + ' min' : timeOf(p.last) }));
  button.addEventListener('click', () => { opened = opened === id ? null : id; drawPeople(); if (opened) { spot = p; hold = clock() + 14; globe?.look(p.cc); } });
  const li = el('li', { class: known && !known.has(id) ? 'fresh' : '' }, button);
  if (opened === id) {
    const about = p.pl === 'site'
      ? [(p.lang === 'Mobile' ? 'Pe telefon' : 'Pe calculator') + (p.version ? ', ' + p.version : ''), p.src && !['$direct', 'daily-history-app.com'].includes(p.src) && 'a venit de pe ' + siteName(p.src)]
      : [p.days > 1 ? 'A ' + p.days + '-a zi în aplicație' : 'Prima zi în aplicație', 'versiunea ' + p.version, p.src === 'push' && 'a venit dintr-o notificare'];
    li.append(el('ol', { class: 'steps' }, ...p.steps.slice().reverse().map((s) => el('li', {}, el('time', { text: timeOf(s[0]) }), said(s, false).replace(/^./, (c) => c.toUpperCase()))), el('li', { class: 'about', text: about.filter(Boolean).join(', ') + '.' })));
  }
  return li;
}
function drawPeople() {
  if (!D.people) return;
  const list = lately(), live = list.filter(here), rest = list.filter((p) => !here(p)), focus = document.activeElement?.dataset?.id, out = [];
  const group = (title, people) => { if (people.length) out.push(el('li', {}, el('h3', { text: title })), ...people.map(person)); };
  group('Live', live); group(live.length ? 'Mai devreme azi' : 'Azi', rest.filter((p) => dayOf(p.last) === today())); group('Ieri', rest.filter((p) => dayOf(p.last) !== today()));
  known = new Set(list.map((p) => p.id + p.pl));
  $('people').replaceChildren(...(out.length ? out : [el('li', { class: 'empty', text: 'Nimeni în ultimele 24 de ore.' })]));
  if (focus) document.querySelector(`[data-id="${focus}"]`)?.focus({ preventScroll: true });

  const app = live.filter((p) => p.pl !== 'site').length, site = live.length - app;
  $('online').className = 'online' + (live.length ? ' on' : '');
  $('online').textContent = live.length ? [app && many(app, 'om', 'oameni') + ' în aplicație', site && many(site, 'om', 'oameni') + ' pe site'].filter(Boolean).join(', ') + ' chiar acum'
    : 'Nimeni chiar acum' + (list.length ? '. Ultimul om: ' + when(list[0].last) : '');
  document.title = (live.length ? '(' + live.length + ' live) ' : '') + 'Statistici · Daily History';
  const lit = new Map();
  for (const p of list) lit.set(p.cc, Math.max(lit.get(p.cc) || 0, here(p) ? 2 : 1));
  globe?.people(lit);
}

/* The globe visits people one after another: whoever is here now, or else the latest ones. */
let spot = null, hold = 0, turn = -1;
function tour() {
  if (!globe || view !== 'live' || clock() < hold || !globe.free) return;
  const list = lately(), live = list.filter(here), stops = live.length ? live : list.slice(0, 8);
  if (!stops.length) { spot = null; return; }
  turn = (turn + 1) % stops.length; spot = stops[turn]; hold = clock() + 6.5; globe.look(spot.cc);
}
const tags = new Map();
function drawTags(g) {
  const wanted = new Map();
  if (view === 'live') {
    for (const p of lately().filter(here).slice(0, 6)) if (!wanted.has(p.cc)) wanted.set(p.cc, p);
    if (spot && !wanted.has(spot.cc) && (!wanted.size || opened === spot.id + spot.pl)) wanted.set(spot.cc, spot);
  }
  for (const [cc, t] of tags) if (!wanted.has(cc)) { t.node.remove(); tags.delete(cc); }
  const placed = [];
  for (const [cc, p] of wanted) {
    const on = here(p), text = PLATFORM[p.pl] + ', ' + (on ? doing(p).replace(/„.*”/, 'o poveste') : when(p.last));
    let t = tags.get(cc);
    if (!t) { t = { node: el('div', { class: 'tag' }, flag(cc), el('p', {}, el('b', { text: land(cc, p.country) }), el('span'))) }; tags.set(cc, t); $('tags').append(t.node); }
    if (t.text !== text) { t.node.querySelector('span').textContent = text; t.text = text; t.w = t.node.offsetWidth; }
    t.node.classList.toggle('past', !on);
    const at = g.project(cc);
    if (!at || at.z < 0.12) { t.node.style.opacity = 0; continue; }
    const fits = at.x + 26 + t.w < g.w - 4, right = fits && (at.x >= g.cx - 20 || at.x - 26 - t.w < 4);
    let x = g.w < 520 ? at.x - t.w / 2 : right ? at.x + 26 : at.x - 26 - t.w, y = at.y + (g.w < 520 ? 34 : -52);
    for (const q of placed) if (Math.abs(q.y - y) < 48 && x < q.x + q.w && q.x < x + t.w) y = q.y + 50;
    x = Math.max(2, Math.min(g.w - t.w - 2, x));
    placed.push({ x, y, w: t.w });
    t.node.style.opacity = Math.min(1, (at.z - 0.12) * 5);
    t.node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}

function drawNow() {
  const r = rows('now')[0];
  if (!r) return;
  roll($('today-n'), r.active_today);
  $('today-label').textContent = (r.active_today === 1 ? 'om' : de(r.active_today) + 'oameni') + ' în aplicație azi';
  $('today-note').textContent = 'Ieri la ora asta: ' + n0(r.active_yday) + '.';
  const got = rows('orders').filter((o) => dayOf(o.ts) === today() && o.usd > 0), was = (v) => 'ieri la ora asta ' + n0(v);
  const line = (v, name, note) => el('div', {}, el('dd', { text: v }), el('dt', {}, name, el('small', { text: note })));
  $('today-more').replaceChildren(
    line(n0(r.new_today), r.new_today === 1 ? 'telefon nou' : 'telefoane noi', was(r.new_yday)),
    line(n0(r.stories_today), r.stories_today === 1 ? 'poveste deschisă' : 'povești deschise', was(r.stories_yday)),
    line(n0(r.accounts_today), r.accounts_today === 1 ? 'cont nou' : 'conturi noi', 'azi'),
    line(dollars(sum(got.map((o) => o.usd))), got.length ? fromOrders(got.length) : 'nicio comandă', 'azi'),
    line(n0(r.site_today), r.site_today === 1 ? 'vizitator pe site' : 'vizitatori pe site', was(r.site_yday)),
    line(n0(r.total_people), 'oameni în total', 'de la 21 iulie'));
}

/** A golden note when someone new shows up or pays while the page is open. */
let told = null, toastTimer;
function news() {
  if (!D.orders || !D.people) return;
  const items = [...rows('orders').filter((o) => o.usd > 0).map((o) => ['o' + o.ts, o.country, 'Comandă nouă: ' + usd(o.usd) + ', ' + land(o.country)]),
    ...lately().filter(isNew).map((p) => ['n' + p.id, p.cc, 'Telefon nou: ' + land(p.cc, p.country) + ', ' + PLATFORM[p.pl]])];
  const latest = told && items.find(([id]) => !told.has(id));
  told = new Set(items.map((i) => i[0]));
  if (!latest) return;
  const box = $('toast');
  box.replaceChildren(flag(latest[1]), latest[2]); box.hidden = true; void box.offsetWidth; box.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { box.hidden = true; }, 9000);
  globe?.look(latest[1]); hold = clock() + 9;
}

/* ---------- creștere ---------- */
function compare(v, before) {
  if (v.few) return 'Încă prea puține ca să se vadă o tendință.';
  return 'Înainte au fost ' + n0(before) + '. ' + (v.sure ? (v.up ? 'Crește.' : 'Scade.') : v.flat ? 'Cam la fel.' : (v.up ? 'Pare să crească' : 'Pare să scadă') + ', dar nu e încă sigur.');
}
function drawNew() {
  if (!D.new) return;
  const w = compared(), list = shown(), s = byPlatform('new', 'n', list);
  if (days) {
    const now = perDay('new', 'n', days === 90 ? list.slice(0, -1) : w.now), n = sum(now), before = perDay('new', 'n', w.before);
    roll($('new-n'), n);
    $('new-label').textContent = (n === 1 ? 'telefon nou' : de(n) + 'telefoane noi') + ' ' + inDays(days);
    $('new-note').textContent = days === 90 ? 'Fără ziua de azi, care nu s-a terminat.' : compare(verdict(now, before), sum(before));
  } else {
    const n = sum(s.flatMap((x) => x.values));
    roll($('new-n'), n); $('new-label').textContent = de(n) + 'telefoane de la 21 iulie'; $('new-note').textContent = 'Atunci a început măsurarea în aplicație.';
  }
  columns('c-new', ...timeline(list, s), { label: 'Telefoane noi pe zile', unit: 'telefoane noi', height: innerWidth < 860 ? 220 : 320 });
}
function drawTrend() {
  if (!D.new || !D.daily || !D.site) return;
  const w = compared(), any = () => true;
  const line = (name, set, field, o = {}) => {
    const a = perDay(set, field, w.now, o.filter), b = perDay(set, field, w.before, o.filter), v = verdict(a, b);
    const mark = v.change && (v.sure ? (v.up ? '▲ ' : '▼ ') : v.up ? '+' : '−') + v.change;
    return el('li', {}, el('span', { class: 'name', text: name }), el('span', { class: 'spark' }, spark(b, a)), el('span', { class: 'num', text: o.average ? n1(mean(a)) : n0(sum(a)) }),
      el('span', { class: 'say' }, mark ? el('b', { class: v.sure ? (v.up ? 'up' : 'down') : '', text: mark }) : null, v.few ? 'prea puține' : v.sure ? (v.up ? 'crește' : 'scade') : v.flat ? 'la fel' : 'încă neclar'));
  };
  const clicks = platform === 'all' ? (r) => r.play + r.ios : platform === 'ios' ? 'ios' : 'play';
  $('trend-note').textContent = `Ultimele ${many(w.n, 'zi', 'zile')} în auriu, cele ${w.n} dinainte în gri. „Încă neclar” înseamnă că poate fi și întâmplare.`;
  $('trend').replaceChildren(...[
    line('Oameni pe zi în aplicație', 'daily', 'active', { average: true }), line('Povești deschise', 'daily', 'stories'), line('Povești terminate', 'daily', 'finished'),
    line('Intră din notificare, pe zi', 'daily', 'push', { average: true }), line('Joacă Lumi paralele, pe zi', 'daily', 'game', { average: true }), line('Termină un quiz, pe zi', 'daily', 'quiz', { average: true }),
    line('Conturi noi', 'new', 'accounts'), line('Au văzut abonamentul', 'daily', 'paywall'), line('Reclame urmărite', 'daily', 'clips'),
    platform === 'all' && line('Vizitatori pe site', 'site', 'visitors', { filter: any }), line('Apăsări pe site spre magazine', 'site', clicks, { filter: any }),
  ].filter(Boolean));
}
function drawStores() {
  const all = rows('stores');
  if (!all.length) return;
  const until = (f) => all.filter((r) => r[f] >= 0).map((r) => r.day).pop(), play = until('play_installs'), ios = until('ios_installs'), n = days;
  const add = (f, end, back) => sum(all.filter((r) => (!n || (r.day >= shift(end, 1 - n - back * n) && r.day <= shift(end, -back * n))) && r[f] >= 0).map((r) => r[f]));
  const old = shift(today(), -4) > play || shift(today(), -4) > ios;
  $('stores-note').textContent = `Cifrele oficiale: Google Play până pe ${long(play)}, App Store până pe ${long(ios)}. ` + (old ? 'S-au oprit aici pentru că magazinele nu sunt legate încă de pagină.' : 'Google și Apple le publică cu una-două zile întârziere.');
  const line = (f, end, first, name, extra) => el('div', {}, el('dd', { text: n0(add(f, end, 0)) }), el('dt', {}, name, el('small', { text: [n && shift(end, 1 - 2 * n) >= first && 'înainte ' + n0(add(f, end, 1)), extra].filter(Boolean).join(', ') })));
  const rate = (a, b, end) => { const seen = add(b, end, 0); return seen ? n0((1000 * add(a, end, 0)) / seen) + ' la 1.000 de afișări' : ''; };
  const card = (name, color, ...lines) => el('div', { class: 'store' }, el('h3', {}, dot(color), name), el('dl', {}, ...lines));
  $('stores').replaceChildren(...[
    platform !== 'ios' && card('Google Play', COLOR.android, line('play_seen', play, '2026-06-22', 'afișări în magazin'), line('play_installs', play, '2026-06-22', 'instalări', rate('play_installs', 'play_seen', play)), line('play_lost', play, '2026-06-22', 'dezinstalări')),
    platform !== 'android' && card('App Store', COLOR.ios, line('ios_seen', ios, '2026-06-26', 'afișări în magazin'), line('ios_views', ios, '2026-06-26', 'au deschis pagina aplicației'), line('ios_installs', ios, '2026-06-26', 'instalări', rate('ios_installs', 'ios_seen', ios))),
  ].filter(Boolean));
  $('keep').hidden = platform === 'ios';
  const weeks = [...new Set(all.filter((r) => r.play_installs >= 0).map((r) => monday(r.day)))].slice(-14), per = (f) => weeks.map((w) => sum(all.filter((r) => monday(r.day) === w && r[f] >= 0).map((r) => r[f])));
  columns('c-keep', weeks.map((w) => ({ label: short(w), full: week(w) })), [{ name: 'Instalări', color: COLOR.android, values: per('play_installs') }, { name: 'Dezinstalări', color: COLOR.site, values: per('play_lost') }], { beside: true, height: 210, label: 'Instalări și dezinstalări Android pe săptămâni' });
}
function drawSite() {
  if (D.site) {
    const list = shown(), any = () => true, v = perDay('site', 'visitors', list, any), went = sum(perDay('site', (r) => r.play + r.ios, list, any));
    $('site-title').textContent = many(sum(v), 'vizitator', 'vizitatori') + ' pe site';
    $('site-note').textContent = (days ? 'Ultimele ' + many(days, 'zi', 'zile') + ' și azi. ' : 'De la 21 iulie. ') + (went === 0 ? 'Nimeni n-a apăsat spre magazine.' : went === 1 ? 'O dată s-a apăsat spre magazine.' : 'De ' + n0(went) + ' ' + de(went) + 'ori s-a apăsat spre magazine.');
    columns('c-site', ...timeline(list, [{ name: 'Vizitatori', color: COLOR.site, values: v }]), { height: 230, unit: 'vizitatori', label: 'Vizitatori pe site pe zile' });
  }
  if (D.sources) {
    const from = {};
    for (const r of rows('sources')) { if (/^bio /.test(r.src)) continue; const k = siteName(r.src), t = (from[k] = from[k] || { v: 0, c: 0 }); t.v += r.visitors; t.c += r.play + r.ios; }
    bars($('sources'), Object.entries(from).filter(([, t]) => t.v).sort((a, b) => b[1].v - a[1].v).slice(0, 8).map(([name, t]) => [name, n0(t.v), [{ v: t.v, color: COLOR.site }], t.c ? n0(t.c) + ' spre magazine' : '']));
  }
}

/* ---------- oameni ---------- */
function newIn(list) {
  const set = new Set(list), out = { n: 0, opened: 0, finished: 0, accounts: 0, paywall: 0, push_ok: 0, back: 0, d1: 0, w1: 0, m1: 0 };
  for (const r of rows('new')) if (set.has(r.day) && mine(r)) for (const k in out) out[k] += r[k];
  return out;
}
const tile = (lit, what, note) => el('div', {}, hundred(lit), el('p', { class: 'num', text: lit }), el('p', { class: 'what', text: what }), note ? el('small', { text: note }) : null);
function drawFunnel() {
  if (!D.new) return;
  const f = newIn(shown().filter((d) => d < today())), one = (v, what) => tile(of100(v, f.n), what, n0(v) + ' din ' + n0(f.n));
  $('funnel-title').textContent = f.n ? `Din 100 de oameni noi, ${100 - of100(f.opened, f.n)} pleacă fără să deschidă o poveste` : 'Nimeni nou în perioada asta';
  $('funnel').replaceChildren(...(f.n ? [one(f.opened, 'deschid o poveste'), one(f.finished, 'termină o poveste'), one(f.accounts, 'își fac cont'), one(f.push_ok, 'acceptă notificările'), one(f.paywall, 'văd abonamentul'), one(f.back, 'mai intră în altă zi')] : []));
}
function drawBack() {
  if (!D.new) return;
  // Only people for whom the whole window has already passed.
  const group = (wait) => { const end = shift(today(), -1 - wait); return [newIn(span(shift(end, -27), end)), newIn(span(shift(end, -55), shift(end, -28)))]; };
  const [a, a0] = group(1), [b, b0] = group(7), [c, c0] = group(28), was = (v, n) => (n >= 20 ? 'înainte ' + of100(v, n) : '');
  $('back-title').textContent = of100(a.d1, a.n) + ' din 100 se întorc a doua zi';
  $('back').replaceChildren(tile(of100(a.d1, a.n), 'a doua zi', was(a0.d1, a0.n)), tile(of100(b.w1, b.n), 'în prima săptămână', was(b0.w1, b0.n)), tile(of100(c.m1, c.n), 'între o săptămână și o lună', was(c0.m1, c0.n)));
  const weeks = {};
  for (const r of rows('new')) if (mine(r)) { const k = monday(r.day), t = (weeks[k] = weeks[k] || { n: 0, d1: 0, w1: 0, m1: 0 }); for (const f in t) t[f] += r[f]; }
  const cell = (v, n, end, wait) => (shift(end, wait) < today() ? (n ? of100(v, n) + '%' : '–') : { wait: 'în curs' });
  const t = table(['Au venit', 'Oameni noi', 'A doua zi', 'În 7 zile', 'Zilele 8–28'], Object.keys(weeks).sort().reverse().slice(0, 12).map((k) => { const x = weeks[k], end = shift(k, 6); return [week(k), n0(x.n), cell(x.d1, x.n, end, 1), cell(x.w1, x.n, end, 7), cell(x.m1, x.n, end, 28)]; }));
  t.id = 'back-weeks'; $('back-weeks').replaceWith(t);
}
function drawLands() {
  if (!D.countries) return;
  const of = (c) => part(c.active, c.active_ios), seen = rows('countries').filter(of).sort((a, b) => of(b) - of(a));
  $('lands-title').textContent = 'Oameni din ' + many(seen.length, 'țară', 'țări');
  $('lands').replaceChildren(...(allLands ? seen : seen.slice(0, 12)).map((c) => { const fresh = part(c.new_now, c.new_ios); return el('li', {}, flag(c.cc), el('span', {}, land(c.cc, c.country), el('small', { text: (fresh ? n0(fresh) + (fresh === 1 ? ' om nou, ' : ' ' + de(fresh) + 'oameni noi, ') : '') + 'înainte ' + n0(part(c.active_before, c.active_before_ios)) })), el('b', { text: n0(of(c)) })); }));
  $('more-lands').hidden = allLands || seen.length <= 12;
  if (world) mapAt = drawMap($('map'), world, new Map(seen.map((c) => [c.cc, of(c)])));
}
function drawHabits() {
  if (D.hours) {
    const by = Object.fromEntries(rows('hours').map((r) => [r.hour, r])), h = Array.from({ length: 24 }, (_, i) => i), v = h.map((i) => (by[i] ? count(by[i]) : 0));
    $('hours-title').textContent = 'Cei mai mulți intră la ora ' + v.indexOf(Math.max(...v));
    columns('c-hours', h.map((i) => ({ label: String(i), full: i + ':00 – ' + i + ':59' })), [{ name: 'Deschideri', color: 'rgba(246,197,102,.40)', values: v }], { room: 46, height: 230, unit: 'deschideri', peakColor: COLOR.gold, label: 'Deschideri ale aplicației pe ore' });
  }
  if (D.mix) {
    const r = Object.fromEntries(rows('mix').filter((x) => x.grp === 'days').map((x) => [x.key, x])), all = sum(Object.values(r).map(count)), names = [['1', 'O singură zi'], ['2', '2–3 zile'], ['4', '4–9 zile'], ['10', '10 zile sau mai mult']];
    $('loyal-title').textContent = all ? `${of100(r[1] ? count(r[1]) : 0, all)} din 100 intră o singură zi` : 'Cât de des intră';
    bars($('loyal'), names.filter(([k]) => r[k]).map(([k, name]) => [name, n0(count(r[k])), split(r[k]), of100(count(r[k]), all) + '%']));
  }
}

/* ---------- bani ---------- */
function drawMoney() {
  if (!D.orders) return;
  const all = rows('orders').filter((o) => platform === 'all' || o.store === platform), from = days ? shift(today(), -days) : '0', got = all.filter((o) => dayOf(o.ts) >= from), paid = got.filter((o) => o.usd > 0).length, ever = sum(all.map((o) => o.usd));
  const life = sum(all.filter((o) => o.product === 'Lifetime').map((o) => o.usd));
  roll($('money-n'), Math.round(sum(got.map((o) => o.usd))), dollars);
  $('money-label').textContent = (days ? inDays(days) : 'de la lansare') + ', ' + (paid ? fromOrders(paid) : 'nicio comandă');
  $('money-note').textContent = (days ? dollars(ever) + ' de la lansare. ' : '') + (ever ? of100(life, ever) + '% vin din varianta pe viață. ' : '') + 'Înainte de comisionul magazinelor.';
  const months = [];
  for (let m = '2026-06'; m <= today().slice(0, 7); m = shift(m + '-28', 6).slice(0, 7)) months.push(m);
  const label = (m) => ({ label: MONTHS[+m.slice(5) - 1], full: LONG[+m.slice(5) - 1] + ' ' + m.slice(0, 4) });
  const series = (per) => shownPlatforms().map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: months.map((m) => per(p, m)) }));
  columns('c-money', months.map(label), series((p, m) => sum(all.filter((o) => o.store === p && dayOf(o.ts).startsWith(m)).map((o) => o.usd))), { fmt: usd, room: 60, height: innerWidth < 860 ? 210 : 300, label: 'Încasări pe luni' });
  $('orders').replaceChildren(...(all.length ? all.slice(0, 30).map((o) => el('li', {}, flag(o.country), el('span', {}, el('b', { text: PRODUCT[o.product] || o.product }), KIND[o.kind] ? el('em', { text: KIND[o.kind] }) : null,
    el('small', {}, dot(COLOR[o.store]), [PLATFORM[o.store], land(o.country), short(dayOf(o.ts))].join(', '))), el('strong', { class: o.usd > 0 ? '' : 'off', text: o.usd ? usd(o.usd) : '–' }))) : [el('li', { class: 'empty', text: 'Nicio comandă încă.' })]));
  if (!D.stores) return;
  const ads = series((p, m) => sum(rows('stores').filter((r) => r.day.startsWith(m)).map((r) => r['ads_' + p + '_eur'])));
  $('ads-title').textContent = eur(sum(ads.map((s) => s.values[s.values.length - 1]))) + ' din reclame în ' + LONG[+today().slice(5, 7) - 1];
  $('ads-note').textContent = eur(sum(ads.flatMap((s) => s.values))) + ' de la 22 iunie, din AdMob.';
  columns('c-ads', months.map(label), ads, { fmt: eur, room: 60, height: 190, label: 'Câștig din reclame pe luni' });
}
function drawPaywall() {
  bars($('paywall'), rows('paywall').map((r) => ({ name: triggerName(r.trigger), android: r.people - r.ios, ios: r.ios })).filter(count).slice(0, 8).map((r) => [r.name, n0(count(r)), split(r)]));
}

/* ---------- povești ---------- */
/** A smaller copy, where the picture's host makes one. */
function smaller(url) {
  const wiki = url.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[a-z]+)\/(\w\/\w\w)\/([^/?]+)/);
  if (wiki) return `${wiki[1]}/thumb/${wiki[2]}/${wiki[3]}/500px-${wiki[3]}${/\.(svg|tiff?)$/i.test(wiki[3]) ? '.png' : ''}`;
  return url.replace(/^(https:\/\/res\.cloudinary\.com\/\w+\/image\/upload)\/(?=v\d)/, '$1/w_500,q_auto,f_auto/');
}
function picture(id, date, url) {
  const box = el('div', { class: 'pic', text: +date.slice(0, 4) }), img = el('img', { alt: '', referrerpolicy: 'no-referrer' });
  // The site keeps small pictures by the day a story was published: the last such day of the year.
  const day = date.slice(4, 10), year = +today().slice(0, 4) - (shift(today(), 2).slice(4) < day ? 1 : 0), local = (n) => `/assets/img/${year}${day}/${id}-${n}-640.webp`;
  const from = [local(0), ...(/^https:/.test(url || '') ? [smaller(url)] : []), local(1), local(2)], next = () => { from.length ? (img.src = from.shift()) : img.remove(); };
  img.addEventListener('error', next); next(); box.append(img);
  return box;
}
function drawStories() {
  if (!D.stories) return;
  $('stories').replaceChildren(...rows('stories').map((s) => ({ ...s, date: String(s.story_date), r: part(s.readers, s.ios_readers), f: part(s.finishers, s.ios_finishers) })).filter((s) => s.r).sort((a, b) => b.r - a.r || b.f - a.f).slice(0, 12)
    .map((s) => el('li', {}, picture(s.id, s.date, s.image), el('h3', { text: s.title || 'Poveste din ' + long(s.date.slice(0, 10)) }), el('p', { text: (s.r === 1 ? '1 om a deschis-o' : many(s.r, '', 'oameni') + ' au deschis-o') + ', ' + (s.f === 1 ? '1 a terminat-o' : n0(s.f) + ' au terminat-o') }))));
}
function drawUse() {
  if (!D.mix) return;
  const m = Object.fromEntries(rows('mix').filter((x) => x.grp === 'use').map((x) => [x.key, x])), all = m.app_opened ? count(m.app_opened) : 0;
  const names = { story_opened: 'Deschid o poveste', notification_opened: 'Intră dintr-o notificare', paywall_viewed: 'Văd abonamentul', story_completed: 'Termină o poveste', wheel_spun: 'Învârt roata zilei', 'tab discover': 'Intră în Explorează', parallel_started: 'Joacă Lumi paralele', rewarded_ad_completed: 'Urmăresc o reclamă', quiz_completed: 'Termină un quiz', 'tab saved': 'Intră la povești salvate', 'tab map': 'Deschid harta', 'tab timeline': 'Deschid cronologia', 'tab search': 'Caută' };
  $('use-note').textContent = 'Din ' + many(all, 'om care a intrat', 'oameni care au intrat') + ' în ultimele 28 de zile.';
  bars($('use'), Object.keys(names).filter((k) => m[k] && count(m[k])).sort((a, b) => count(m[b]) - count(m[a])).map((k) => [names[k], n0(count(m[k])), split(m[k]), of100(count(m[k]), all) + '%']), all);
  const v = rows('mix').filter((x) => x.grp === 'version').flatMap((x) => shownPlatforms().filter((p) => x[p]).map((p) => ({ p, name: PLATFORM[p] + ' ' + x.key, n: x[p] }))).sort((a, b) => b.n - a.n);
  bars($('versions'), v.map((r) => [r.name, n0(r.n), [{ v: r.n, color: COLOR[r.p] }], of100(r.n, sum(v.filter((q) => q.p === r.p).map((q) => q.n))) + '%']));
}
function drawHealth() {
  if (!D.daily) return;
  const failed = sum(perDay('daily', 'failed', span(shift(today(), -7), shift(today(), -1))));
  $('health').textContent = failed ? 'Încărcări eșuate în ultimele 7 zile: ' + n0(failed) + '.' : 'Nicio încărcare eșuată în ultimele 7 zile.';
}

/* ---------- which answer changes what, on the open view only ---------- */
const VIEWS = {
  live: { now: [drawNow], orders: [drawNow], people: [drawPeople] },
  grow: { new: [drawNew, drawTrend], daily: [drawTrend], site: [drawSite, drawTrend], sources: [drawSite], stores: [drawStores] },
  people: { new: [drawFunnel, drawBack], countries: [drawLands], hours: [drawHabits], mix: [drawHabits] },
  money: { orders: [drawMoney], stores: [drawMoney], paywall: [drawPaywall] },
  read: { stories: [drawStories], mix: [drawUse], daily: [drawHealth] },
};
function draw(set) { (VIEWS[view][set] || []).forEach((f) => f()); if (set === 'people' || set === 'orders') news(); }
const drawView = () => new Set(Object.values(VIEWS[view]).flat()).forEach((f) => f());
function open(name) {
  view = name;
  for (const v in VIEWS) $('v-' + v).hidden = v !== view;
  $('filter').hidden = view === 'live'; $('range-box').hidden = view === 'read';
  $('tabs').querySelectorAll('button').forEach((b) => (b.dataset.v === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  scrollTo(0, 0);
  drawView();
  if (view === 'live') { globe?.size(); hold = 0; }
}
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) open(b.dataset.v); });
$('range').value = String(days); $('platform').value = platform;
$('range').addEventListener('change', (e) => { days = +e.target.value; keep.set('range', e.target.value); drawView(); });
$('platform').addEventListener('change', (e) => { platform = e.target.value; keep.set('platform', platform); drawView(); });
$('more-lands').addEventListener('click', () => { allLands = true; drawLands(); });
for (const type of ['pointermove', 'pointerdown']) $('map').addEventListener(type, (e) => {
  const b = $('map').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, cc = mapAt(x, y), c = cc && rows('countries').find((r) => r.cc === cc), tip = $('map-tip');
  tip.hidden = !c;
  if (!c) return;
  tip.replaceChildren(el('b', { text: land(cc, c.country) }), many(part(c.active, c.active_ios), 'om', 'oameni'));
  tip.style.transform = `translate(${Math.max(0, Math.min(b.width - tip.offsetWidth, x + 14))}px, ${Math.max(0, y - 46)}px)`;
});
$('map').addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') $('map-tip').hidden = true; });

function status() {
  const s = Math.round((Date.now() - lastOk) / 1000);
  $('live-dot').classList.toggle('off', failing);
  $('live-text').textContent = !lastOk ? 'Se încarcă' : failing ? 'Fără date noi de la ' + timeOf(lastOk / 1000) : 'Actualizat ' + (s < 5 ? 'acum' : s < 60 ? 'acum ' + s + ' s' : 'la ' + timeOf(lastOk / 1000));
  tour();
}

/* ---------- in and out ---------- */
const PROBLEM = { 401: 'Parola nu e bună.', 429: 'Prea multe încercări. Mai încearcă peste 15 minute.', 404: 'Pagina nu e pornită încă pe server.' };
let timers = [], door = null;
function gate(message) {
  timers.forEach(clearInterval); timers = [];
  $('page').hidden = true; $('gate').hidden = false;
  $('login-error').textContent = message || '';
  if (world && !door) door = new Globe($('gate-globe'), world);
  $('password').focus();
}
const leave = (e) => { if (e.status === 401) { password = null; keep.set('p', null); } else if (!e.status) console.error(e); gate(PROBLEM[e.status] || 'Serverul nu răspunde. Mai încearcă.'); };
const refresh = (sets) => load(sets).then(status).catch(leave);
async function enter() {
  await ask('now', 10);
  lastOk = Date.now(); keep.set('p', password);
  $('gate').hidden = true; $('page').hidden = false;
  if (world && !globe) globe = new Globe($('globe'), world, drawTags);
  open('live'); status();
  await refresh([...LIVE.slice(1), ...SLOW]);
  const every = (sets, s) => timers.push(setInterval(() => { if (!document.hidden) refresh(sets); }, s * 1000));
  every(LIVE, 20); every(SLOW, 300);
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
$('logout').addEventListener('click', () => { password = null; keep.set('p', null); for (const k in D) delete D[k]; lastOk = 0; told = known = null; gate(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && timers.length && Date.now() - lastOk > 15e3) refresh(LIVE); });
let wide = innerWidth, resizing;
addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(resizing); resizing = setTimeout(() => { if (timers.length) drawView(); }, 150); });

loadWorld().then((w) => {
  world = w;
  if (!$('page').hidden) { globe = new Globe($('globe'), world, drawTags); drawView(); }
  else if (!$('gate').hidden && !door) door = new Globe($('gate-globe'), world);
}).catch(console.error);                    // the numbers work without the globe
if (password) enter().catch(leave); else gate();
