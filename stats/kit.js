/* The parts every view is made of: elements, Romanian numbers and dates, names, charts.
   Nothing in here knows about the server or about what is on screen. */
const ZONE = 'Europe/Bucharest';
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- making elements; data only ever goes in as text ---------- */
export const $ = (id) => document.getElementById(id);
export const el = (tag, props, ...kids) => {
  const n = document.createElement(tag);
  for (const k in props || {}) {
    if (k === 'text') n.textContent = props[k];
    else if (k === 'class') n.className = props[k];
    else n.setAttribute(k, props[k]);
  }
  n.append(...kids.filter((x) => x !== null && x !== undefined && x !== false));
  return n;
};
export const svg = (tag, props, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in props) n.setAttribute(k, props[k]);
  if (text !== undefined) n.textContent = text;
  return n;
};
/** Romanian ties short words with a hyphen ("s-a"): they stay on one line. */
export function tidy(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const t = walk.currentNode; if (/\p{L}-\p{L}/u.test(t.data)) t.data = t.data.replace(/(\p{L})-(?=\p{L})/gu, '$1-\u2060'); }
}
export const dot = (color) => el('i', { style: 'background:' + color });
export function flag(cc) {
  const img = el('img', { alt: '', width: 40, height: 40 });
  img.addEventListener('error', () => { img.src = 'flags/xx.svg'; }, { once: true });
  img.src = 'flags/' + (/^[A-Z]{2}$/.test(cc || '') ? cc.toLowerCase() : 'xx') + '.svg';
  return img;
}
export const keep = {
  get(k) { try { return localStorage.getItem('dhs_' + k); } catch (e) { return null; } },
  set(k, v) { try { v === null ? localStorage.removeItem('dhs_' + k) : localStorage.setItem('dhs_' + k, v); } catch (e) { /* private mode */ } },
};

/* ---------- numbers, dates, names ---------- */
const number = (o) => new Intl.NumberFormat('ro-RO', o);
export const f0 = number({ maximumFractionDigits: 0 }), f1 = number({ maximumFractionDigits: 1 }), f2 = number({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const n0 = (v) => f0.format(v), n1 = (v) => f1.format(v);
export const dollars = (v) => (v < 0 ? '−' : '') + '$' + n0(Math.abs(v));
export const usd = (v) => (v < 0 ? '−' : '') + '$' + f2.format(Math.abs(v));
export const eur = (v) => f2.format(v) + ' €';
export const of100 = (a, b) => (b ? Math.round((100 * a) / b) : 0);
export const de = (n) => (n === 0 || (n % 100 > 0 && n % 100 < 20) ? '' : 'de ');
/** 1 om, 5 oameni, 25 de oameni */
export const many = (n, one, more) => (n === 1 ? '1 ' + one : n0(n) + ' ' + de(n) + more);
export const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
export const LONG = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
export const clock = () => Date.now() / 1000;
export const dayOf = (ts) => new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE }).format(new Date(ts * 1000));
export const timeOf = (ts) => new Intl.DateTimeFormat('ro-RO', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(ts * 1000));
export const today = () => dayOf(clock());
export const shift = (day, by) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); };
export const span = (from, to) => { const out = []; for (let d = from; d <= to; d = shift(d, 1)) out.push(d); return out; };
export const short = (day) => +day.slice(8) + ' ' + MONTHS[+day.slice(5, 7) - 1];
export const long = (day) => +day.slice(8) + ' ' + LONG[+day.slice(5, 7) - 1];
export const monday = (day) => shift(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7));
export const week = (from) => { const to = shift(from, 6); return (from.slice(5, 7) === to.slice(5, 7) ? +from.slice(8) : short(from)) + ' – ' + short(to); };
let regions = null;
try { regions = new Intl.DisplayNames(['ro'], { type: 'region' }); } catch (e) { /* old browser */ }
const EVERYDAY = { US: 'SUA', GB: 'Marea Britanie', CD: 'Congo (RDC)', HK: 'Hong Kong', MO: 'Macao', PS: 'Palestina', CZ: 'Cehia', NL: 'Olanda' };
export const land = (cc, fallback) => { try { return EVERYDAY[cc] || (cc && regions && regions.of(cc)) || fallback || 'Țară necunoscută'; } catch (e) { return fallback || cc; } };
export const PLATFORM = { android: 'Android', ios: 'iPhone', site: 'Site' };
export const COLOR = { android: 'var(--android)', ios: 'var(--ios)', site: 'var(--site)', gold: 'var(--gold)' };
export const PRODUCT = { Lifetime: 'Pe viață', Yearly: 'Un an', Monthly: 'O lună' };
export const KIND = { new: '', renewal: 'reînnoire', refund: 'rambursată', cancel: 'a oprit reînnoirea', expired: 'a expirat' };
export const TRIGGER = {
  third_session: 'La a treia vizită', first_quiz: 'După primul quiz', pro_card_section: 'Secțiunea PRO de pe prima pagină', pro_card_tap: 'Pe o poveste PRO',
  deep_dive_gate: 'La articolul lung', profile_upsell: 'Din profil', pro_day_locked: 'La o zi blocată', parallel_runs_out: 'Fără încercări în Lumi paralele',
  saved_screen: 'Din povești salvate', profile_theme_locked: 'La o temă blocată', pass_expiring: 'Când expiră accesul', save_limit: 'La limita de salvări',
  pro_story_blocked: 'Pe o poveste PRO blocată', map_layer_pro: 'Pe hartă', streak_at_risk: 'Când își pierde seria', rewarded_milestone: 'După reclame', unknown: 'Din alt loc',
};
export const triggerName = (t) => TRIGGER[t] || (/^locked_future/.test(t) ? 'La o zi din viitor' : t.replace(/_/g, ' '));
const SITES = { direct: 'Direct', facebook: 'Facebook', instagram: 'Instagram', ig: 'Instagram', tiktok: 'TikTok', google: 'Google', bing: 'Bing', yahoo: 'Yahoo', producthunt: 'Product Hunt', 'chatgpt.com': 'ChatGPT', 'api.microsoft.ai': 'Copilot', 'duckduckgo.com': 'DuckDuckGo', 'www.ecosia.org': 'Ecosia', 'www.qwant.com': 'Qwant' };
export const siteName = (s) => SITES[s] || Object.entries(SITES).find(([k]) => k.length > 3 && s.includes(k))?.[1] || s.replace(/^www\./, '');

/* ---------- counting ---------- */
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const mean = (a) => (a.length ? sum(a) / a.length : 0);
export const spread = (a) => { const m = mean(a); return a.length > 1 ? sum(a.map((x) => (x - m) ** 2)) / (a.length - 1) : 0; };
/** How many standard errors apart two shares are; above 2.6 it is hardly luck. */
export const gap = (a, n, b, m) => { const p = (a + b) / (n + m), e = Math.sqrt(p * (1 - p) * (1 / n + 1 / m)); return e ? (a / n - b / m) / e : 0; };
/** Is the change between two runs of days bigger than the usual day-to-day noise? */
export function verdict(now, before) {
  if (sum(now) + sum(before) < 10) return { few: true, change: '' };
  const a = mean(now), b = mean(before), noise = Math.sqrt(spread(now) / now.length + spread(before) / before.length);
  const sure = noise ? Math.abs((a - b) / noise) >= 2.1 : a !== b;
  return { sure, up: a > b, flat: !sure && Math.abs(a - b) < 0.1 * b, change: b ? n0(Math.abs((100 * (a - b)) / b)) + '%' : '' };
}

/* ---------- charts ---------- */
const openTables = new Set();
function nice(max) {
  if (max <= 4) return Math.max(1, Math.ceil(max));
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= max);
}
/** A column with its free end rounded; `down` hangs it under the line. */
const capped = (x, y, w, h, r, down) => {
  r = Math.min(r, h, w / 2);
  return down ? `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`
    : `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

/** Columns with only a baseline and the highest value written down. `bars`: [{label, full, partial}].
    Options: `brief` writes every value on its column, `at` + `pick` make the columns choose something,
    `bare` leaves out the legend and the table, for small charts that share theirs. */
export function columns(host, bars, series, o = {}) {
  if (typeof host === 'string') host = $(host);
  const width = host.clientWidth, fmt = o.fmt || n0, id = host.id;
  if (!width) return;
  host.replaceChildren();
  series = series.filter((s) => s.values.some(Boolean));
  if (!series.length) { host.append(el('p', { class: 'empty', text: 'Nimic în perioada asta.' })); return; }
  if (series.length > 1 && !o.bare) host.append(el('p', { class: 'key' }, ...series.map((s) => el('span', {}, dot(s.color), s.name))));

  const beside = o.beside && series.length > 1, picks = o.at !== undefined, H = o.height || 250, top = 26;
  const totals = bars.map((_, i) => (beside ? Math.max(...series.map((s) => s.values[i])) : sum(series.map((s) => s.values[i]))));
  const peak = totals.indexOf(Math.max(...totals)), low = Math.min(0, ...totals), max = totals[peak] > 0 ? nice(totals[peak]) : 0;
  const bottom = low < 0 ? 46 : 28, plot = H - top - bottom, band = width / bars.length, slot = Math.max(1.5, Math.min(o.brief ? 34 : 26, band * 0.66));
  const y = (v) => top + (plot * (max - v)) / (max - low);
  const root = svg('svg', { viewBox: `0 0 ${width} ${H}`, height: H, role: 'img', tabindex: '0', 'aria-label': o.label || '', class: o.pick ? 'picks' : '' });
  const cols = bars.map((b, i) => {
    const g = svg('g', { class: 'col' }), x0 = band * i + (band - slot) / 2;
    if (beside) {
      const w = (slot - 2) / series.length;
      series.forEach((s, k) => { const v = s.values[i]; if (v > 0) g.append(svg('path', { d: capped(x0 + k * (w + 2), y(v), w, y(0) - y(v), 4), style: 'fill:' + s.color })); });
    } else {
      const last = series.map((s) => s.values[i] > 0).lastIndexOf(true), faint = picks ? (i === o.at ? 1 : 0.38) : b.partial ? 0.5 : 1;
      let base = 0;
      series.forEach((s, k) => {
        const v = s.values[i];
        if (v < 0) g.append(svg('path', { d: capped(x0, y(0), slot, Math.max(1, y(v) - y(0)), 4, true), style: 'fill:var(--down)', opacity: faint }));
        if (!(v > 0)) return;
        const y1 = y(base + v), h = Math.max(1, y(base) - y1 - (base ? 2 : 0));
        g.append(svg('path', { d: capped(x0, y1, slot, h, k === last ? 4 : 0), style: 'fill:' + (o.peakColor && i === peak ? o.peakColor : s.color), opacity: faint }));
        base += v;
      });
    }
    root.append(g);
    return g;
  });
  root.append(svg('line', { x1: 0, x2: width, y1: y(0) + 0.5, y2: y(0) + 0.5, stroke: 'var(--line)' }));
  const write = (i, text, strong) => {
    const half = 4.2 * text.length;
    root.append(svg('text', { class: strong ? 'peak' : '', 'text-anchor': 'middle', x: Math.min(width - half, Math.max(half, band * (i + 0.5))), y: totals[i] < 0 ? y(totals[i]) + 17 : y(totals[i]) - 9 }, text));
  };
  if (o.brief) totals.forEach((v, i) => { if (v) write(i, o.brief(v), picks ? i === o.at : i === peak); });
  else write(peak, fmt(totals[peak]), true);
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
      ...series.map((s) => el('div', {}, dot(s.values[at] < 0 ? 'var(--down)' : s.color), el('b', { text: fmt(s.values[at]) }), series.length > 1 ? s.name : o.unit || s.name)));
    tip.hidden = false;
    const x = band * (at + 0.5), w = tip.offsetWidth;
    tip.style.transform = `translate(${Math.max(0, Math.min(width - w, x > width / 2 ? x - w - 14 : x + 14))}px, ${series.length > 1 && !o.bare ? 36 : 0}px)`;
  };
  const find = (e) => Math.floor((e.clientX - root.getBoundingClientRect().left) / band);
  root.addEventListener('pointermove', (e) => show(find(e)));
  root.addEventListener('pointerdown', (e) => show(find(e)));
  root.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
  root.addEventListener('blur', hide);
  if (o.pick) root.addEventListener('click', (e) => o.pick(Math.max(0, Math.min(bars.length - 1, find(e)))));
  root.addEventListener('keydown', (e) => {
    if (/^Arrow(Left|Right)$/.test(e.key)) { show(at + (e.key === 'ArrowLeft' ? -1 : 1)); e.preventDefault(); }
    if (e.key === 'Escape') hide();
    if (e.key === 'Enter' && o.pick && at >= 0) o.pick(at);
  });
  host.hideTip = hide;
  const box = el('details', { class: 'tbl' }, el('summary', { text: 'Vezi ca tabel' }));
  const fill = () => { if (box.open && box.children.length < 2) box.append(el('div', { class: 'scroll' }, table(['', ...series.map((s) => s.name)], bars.map((b, i) => [b.full || b.label, ...series.map((s) => fmt(s.values[i]))]).reverse()))); };
  box.addEventListener('toggle', () => { box.open ? openTables.add(id) : openTables.delete(id); fill(); });
  if (openTables.has(id)) { box.open = true; fill(); }
  host.append(root, tip, ...(o.bare ? [] : [box]));
}
document.addEventListener('pointerdown', (e) => { for (const c of document.querySelectorAll('.chart')) if (c.hideTip && !c.contains(e.target)) c.hideTip(); });

/** Daily values as columns, or weekly ones when there are too many days to tell apart. */
export function timeline(list, series) {
  if (list.length <= 45) return [list.map((d) => ({ label: short(d), full: long(d), partial: d === today() })), series];
  const weeks = [...new Set(list.map(monday))], slot = Object.fromEntries(weeks.map((w, i) => [w, i]));
  const by = series.map((s) => { const v = weeks.map(() => 0); list.forEach((d, i) => { v[slot[monday(d)]] += s.values[i]; }); return { ...s, values: v }; });
  return [weeks.map((w) => ({ label: short(w), full: week(w), partial: w === monday(today()) })), by];
}
/** The last days in gold, after the same number of days before them in grey. */
export function spark(before, now) {
  const all = [...before, ...now], W = 220, H = 34, n = all.length;
  const smooth = all.map((_, i) => mean(all.slice(Math.max(0, i - 2), i + 3))), max = Math.max(0.1, ...smooth);
  const line = (from, to) => smooth.slice(from, to).map((v, k) => (k ? 'L' : 'M') + (((from + k) / (n - 1)) * W).toFixed(1) + ',' + (H - 3 - (v / max) * (H - 7)).toFixed(1)).join('');
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), o = { fill: 'none', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  s.append(svg('path', { ...o, d: line(0, before.length + 1), stroke: 'rgba(180,182,190,.42)' }), svg('path', { ...o, d: line(before.length, n), stroke: 'var(--gold)' }));
  return s;
}
/** A hundred people as a hundred dots; the lit ones got there. Several numbers light several parts, each in its color. */
export function hundred(lit, colors = ['var(--gold)']) {
  const parts = [lit].flat(), s = svg('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': parts.join(', ') + ' din 100' });
  for (let i = 0; i < 100; i++) {
    let k = 0, upTo = parts[0];
    while (k < parts.length && i >= upTo) upTo += parts[++k];
    s.append(svg('circle', { cx: (i % 10) * 10 + 5, cy: 95 - Math.floor(i / 10) * 10, r: 3.1, fill: colors[k] || 'rgba(226,230,244,.13)' }));
  }
  return s;
}
/** A handful of people as that many dots. */
export function few(lit, n) {
  const wide = Math.min(n, 10), s = svg('svg', { viewBox: `0 0 ${wide * 10} ${Math.ceil(n / 10) * 10}`, role: 'img', 'aria-label': lit + ' din ' + n, style: `max-width:${wide * 17}px` });
  for (let i = 0; i < n; i++) s.append(svg('circle', { cx: (i % 10) * 10 + 5, cy: Math.floor(i / 10) * 10 + 5, r: 3.6, fill: i < lit ? 'var(--gold)' : 'rgba(226,230,244,.16)' }));
  return s;
}
export function table(head, body) {
  const cell = (v, i) => { const c = el(i ? 'td' : 'th', v && v.wait ? { class: 'wait' } : {}); c.append(v && v.wait ? v.wait : String(v)); return c; };
  return el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { text: h })))), el('tbody', {}, ...body.map((r) => el('tr', {}, ...r.map(cell)))));
}
/** Rows of [name, value, [{v, color}], note, mark]; the mark is a thin line to compare the bar with. */
export function bars(host, list, top) {
  const max = top || Math.max(1, ...list.map((r) => sum(r[2].map((p) => p.v))));
  host.replaceChildren(...(list.length ? list.map(([name, value, parts, note, mark]) => el('li', {},
    el('p', {}, el('span', { text: name }), el('b', {}, value, note ? el('small', { text: note }) : null)),
    el('div', {}, ...parts.filter((p) => p.v > 0).map((p) => el('i', { style: `width:${(100 * p.v) / max}%;background:${p.color}` })), mark === undefined ? null : el('s', { style: `left:${(100 * mark) / max}%` })))) : [el('li', { class: 'empty', text: 'Nimic încă.' })]));
}
/** Numbers count up the first time and roll when they change. */
const rolled = {};
export function roll(node, to, fmt = n0) {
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
