/* Two things side by side: two months, the last days and the ones before, Android and iPhone, or two countries. */
import { $, el, dot, flag, columns, sum, mean, gap, verdict, n0, n1, usd, dollars, eur, of100, LONG, today, shift, span, dayOf, land, COLOR, PLATFORM } from './kit.js';
import { months, monthLabel, ledger, ads, rate } from './money.js';

const COLUMN = { installs: { android: 'play_installs', ios: 'ios_installs' }, seen: { android: 'play_seen', ios: 'ios_seen' }, lost: { android: 'play_lost' } };
const APP_SINCE = '2026-07-21';
const phones = (pl) => (pl === 'all' ? ['android', 'ios'] : [pl]);

/* ---------- one number for a run of days; null where nothing was measured ---------- */
const byDay = (q, set) => { const out = {}; for (const r of q.rows(set)) (out[r.day] = out[r.day] || []).push(r); return out; };
function shop(q, what, days, pl) {
  const at = byDay(q, 'stores'), cols = phones(pl).map((p) => COLUMN[what][p]).filter(Boolean);
  return days.map((d) => { const v = cols.map((c) => at[d]?.[0][c] ?? -1).filter((x) => x >= 0); return v.length ? sum(v) : null; });
}
function app(q, set, f, days, pl) {
  const at = byDay(q, set), one = typeof f === 'function' ? f : (r) => r[f];
  return days.map((d) => (d < APP_SINCE ? null : sum((at[d] || []).filter((r) => pl === 'all' || r.pl === pl).map(one))));
}
const web = (q, f, days) => { const at = byDay(q, 'site'); return days.map((d) => (d < APP_SINCE ? null : sum((at[d] || []).map(f)))); };
const paid = (q, f, days, pl) => { const by = {}; for (const o of q.rows('orders')) if (pl === 'all' || o.store === pl) { const d = dayOf(o.ts); by[d] = (by[d] || 0) + f(o); } return days.map((d) => by[d] || 0); };
const clips = (q, days, pl) => { const at = byDay(q, 'stores'), x = rate(q, 'eurusd', 1.07); return days.map((d) => { const r = at[d]?.[0], v = r ? phones(pl).map((p) => r['ads_' + p + '_eur']).filter((n) => n >= 0) : []; return v.length ? x * sum(v) : null; }); };
/** Of the people who came on these days, how many did it; only those whose time for it has passed. */
function cohort(q, f, days, pl, wait = 0) {
  const end = shift(today(), -1 - wait), r = q.rows('new').filter((x) => days.includes(x.day) && x.day <= end && (pl === 'all' || x.pl === pl));
  return [sum(r.map((x) => x[f])), sum(r.map((x) => x.n))];
}
const ratio = (q, a, b, days, pl) => [sum(app(q, 'daily', a, days, pl).map(Number)), sum(app(q, 'daily', b, days, pl).map(Number))];

const LINES = [
  ['În magazine'],
  ['Afișări în magazin', { brief: 'afișări', days: (q, d, p) => shop(q, 'seen', d, p) }],
  ['Instalări', { brief: 'instalări', days: (q, d, p) => shop(q, 'installs', d, p) }],
  ['Dezinstalări pe Android', { brief: 'dezinstalări', days: (q, d, p) => (p === 'ios' ? [] : shop(q, 'lost', d, 'android')), less: true, phones: false }],
  ['Oameni'],
  ['Oameni noi', { brief: 'oameni noi', days: (q, d, p) => app(q, 'new', 'n', d, p) }],
  ['Oameni pe zi', { brief: 'oameni pe zi', days: (q, d, p) => app(q, 'daily', 'active', d, p), average: true }],
  ['Deschid o poveste', { share: (q, d, p) => cohort(q, 'opened', d, p), brief: 'câți deschid o poveste' }],
  ['Își fac cont', { share: (q, d, p) => cohort(q, 'accounts', d, p), brief: 'conturi' }],
  ['Acceptă notificările', { share: (q, d, p) => cohort(q, 'push_ok', d, p), brief: 'notificări' }],
  ['Revin a doua zi', { share: (q, d, p) => cohort(q, 'd1', d, p, 1), brief: 'câți revin a doua zi' }],
  ['Revin în 7 zile', { share: (q, d, p) => cohort(q, 'w1', d, p, 7), brief: 'câți revin în 7 zile' }],
  ['Citit'],
  ['Povești deschise', { brief: 'povești deschise', days: (q, d, p) => app(q, 'daily', 'stories', d, p) }],
  ['Duse până la capăt', { share: (q, d, p) => ratio(q, 'finished', 'stories', d, p), brief: 'câte sunt terminate' }],
  ['Joacă Lumi paralele, pe zi', { brief: 'Lumi paralele', days: (q, d, p) => app(q, 'daily', 'game', d, p), average: true }],
  ['Bani'],
  ['Plătit de oameni', { brief: 'banii plătiți', days: (q, d, p) => paid(q, (o) => o.usd, d, p), fmt: usd }],
  ['Vă rămâne din comenzi', { brief: 'banii care vă rămân', days: (q, d, p) => paid(q, (o) => o.usd - o.tax - o.fee, d, p), fmt: usd }],
  ['Reclame', { brief: 'reclame', days: (q, d, p) => clips(q, d, p), fmt: usd }],
  ['Pe site'],
  ['Vizitatori', { brief: 'vizitatori pe site', days: (q, d) => web(q, (r) => r.visitors, d), phones: false }],
  ['Apăsări spre magazine', { brief: 'apăsări spre magazine', days: (q, d) => web(q, (r) => r.play + r.ios, d), phones: false }],
];

/** Two lists of days are compared day by day; when one of them misses too much, by their usual day instead. */
function settle(a, b) {
  const both = a.map((v, i) => (v !== null && b[i] !== null && b[i] !== undefined ? i : -1)).filter((i) => i >= 0);
  if (both.length && both.length >= 0.7 * Math.max(a.length, b.length)) return { a: both.map((i) => a[i]), b: both.map((i) => b[i]), daily: false };
  return { a: a.filter((v) => v !== null), b: b.filter((v) => v !== null), daily: true };
}
function line(q, [name, m], A, B, versus) {
  if (!m) return { head: name };
  if (versus && m.phones === false) return null;
  if (m.share) {
    const [a, n] = m.share(q, A.days, A.pl), [b, k] = m.share(q, B.days, B.pl);
    if (!n && !k) return null;
    const z = n && k ? gap(a, n, b, k) : 0, change = b && n && k ? Math.abs(100 * ((a / n) / (b / k) - 1)) : 0;
    return { name, brief: m.brief, a: n ? of100(a, n) : null, b: k ? of100(b, k) : null, max: 100, fmt: n0, unit: 'din 100', v: { few: n < 20 || k < 20, sure: Math.abs(z) >= 2.1, up: z > 0, flat: change < 10, change: n0(change) + '%' } };
  }
  const l = settle(m.days(q, A.days, A.pl), m.days(q, B.days, B.pl)), each = m.average || l.daily, one = (list) => (list.length ? (each ? mean(list) : sum(list)) : null);
  if (!l.a.length && !l.b.length) return null;
  return { name, brief: m.brief, less: m.less, a: one(l.a), b: one(l.b), fmt: m.fmt || (each ? n1 : n0), unit: l.daily && !m.average ? 'pe zi' : '', v: l.a.length && l.b.length ? verdict(l.a, l.b) : { few: true } };
}

/* ---------- what can be compared ---------- */
const word = (m) => LONG[+m.slice(5) - 1];
const upTo = (m) => { const end = shift(shift(m + '-28', 6).slice(0, 7) + '-01', -1), last = shift(today(), -1); return end < last ? end : last; };
export const KINDS = { months: 'două luni', days: 'ultimele zile cu cele dinainte', phones: 'Android cu iPhone', lands: 'două țări' };
const PERIOD = { 7: 'ultimele 7 zile', 28: 'ultimele 28 de zile', 90: 'ultimele 90 de zile' };

/** The lists to choose from, for the kind of comparison at hand. */
export function choices(q, kind) {
  if (kind === 'months') { const all = months().filter((m) => m + '-01' <= shift(today(), -1)).reverse().map((m) => [m, word(m)]); return [all, all]; }
  if (kind === 'lands') { const all = q.rows('countries').filter((c) => c.active >= 3).sort((a, b) => b.active - a.active).slice(0, 25).map((c) => [c.cc, land(c.cc, c.country)]); return [all, all]; }
  return [Object.entries(PERIOD)];
}
export const usual = (kind, list) => (kind === 'months' || kind === 'lands' ? [list[0]?.[0], list[1]?.[0]] : ['28']);

function countries(q, one, two) {
  const get = (cc) => {
    const c = q.rows('countries').find((r) => r.cc === cc) || {}, m = q.rows('insights').filter((r) => r.grp === 'market' && r.key === cc && q.mine(r)), o = q.rows('orders').filter((r) => r.country === cc && r.usd > 0 && (q.platform === 'all' || r.store === q.platform));
    const part = (all, ios) => (q.platform === 'all' ? all || 0 : q.platform === 'ios' ? ios || 0 : (all || 0) - (ios || 0));
    return { active: part(c.active, c.active_ios), fresh: part(c.new_now, c.new_ios), n: sum(m.map((r) => r.a)), back: sum(m.map((r) => r.b)), open: sum(m.map((r) => r.c)), orders: o.length, usd: sum(o.map((r) => r.usd)) };
  };
  const a = get(one), b = get(two), count = (name, k, fmt = n0) => ({ name, a: a[k], b: b[k], fmt, unit: '', v: null });
  const share = (name, brief, k) => { const z = a.n && b.n ? gap(a[k], a.n, b[k], b.n) : 0, change = b[k] && a.n ? Math.abs(100 * ((a[k] / a.n) / (b[k] / b.n) - 1)) : 0; return { name, brief, a: a.n ? of100(a[k], a.n) : null, b: b.n ? of100(b[k], b.n) : null, max: 100, fmt: n0, unit: 'din 100', v: { few: a.n < 20 || b.n < 20, sure: Math.abs(z) >= 2.1, up: z > 0, flat: change < 10, change: n0(change) + '%' } }; };
  return [{ head: 'În ultimele 28 de zile' }, count('Au intrat în aplicație', 'active'), count('Oameni noi', 'fresh'), { head: 'De la 21 iulie' }, count('Oameni noi', 'n'), share('Deschid o poveste', 'câți deschid o poveste', 'open'), share('Revin în 7 zile', 'câți revin în 7 zile', 'back'), { head: 'De la lansare' }, count('Comenzi plătite', 'orders'), count('Plătit de oameni', 'usd', usd)];
}

function sides(q, kind, one, two) {
  if (kind === 'lands') return { A: { name: land(one), cc: one }, B: { name: land(two), cc: two }, rows: countries(q, one, two) };
  let A, B, note = '';
  if (kind === 'months') {
    const now = today().slice(0, 7), short = [one, two].includes(now) ? +shift(today(), -1).slice(8) : 31, run = (m) => span(m + '-01', upTo(m)).slice(0, short);
    A = { name: word(one), days: run(one), pl: q.platform }; B = { name: word(two), days: run(two), pl: q.platform };
    if (short < 28) note = `${word(now).replace(/^./, (c) => c.toUpperCase())} nu s-a terminat, așa că din fiecare lună luăm primele ${short} ${short < 20 ? '' : 'de '}zile. `;
    if ([one, two].some((m) => m < '2026-08')) note += 'Aplicația a apărut pe 22 iunie și se măsoară din 21 iulie; unde lipsesc zile, comparăm cât vine pe zi. ';
  } else {
    const n = +one, end = shift(today(), -1);
    A = { name: PERIOD[n], days: span(shift(end, 1 - n), end), pl: q.platform }; B = { name: 'cele dinainte', days: span(shift(end, 1 - 2 * n), shift(end, -n)), pl: q.platform };
    if (kind === 'phones') { B = { name: PLATFORM.ios, days: A.days, pl: 'ios', color: COLOR.ios }; A = { name: PLATFORM.android, days: A.days, pl: 'android', color: COLOR.android }; }
  }
  const versus = kind === 'phones', rows = LINES.map((l) => line(q, l, A, B, versus)).filter(Boolean);
  return { A, B, note, rows: rows.filter((r, i) => !r.head || (rows[i + 1] && !rows[i + 1].head)) };
}

/* ---------- on the page ---------- */
const listed = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' și ' + a[a.length - 1] : a[0]);
const better = (r) => r.v && !r.v.few && r.v.sure && (r.less ? !r.v.up : r.v.up), worse = (r) => r.v && !r.v.few && r.v.sure && !better(r);
function headline(kind, A, B, rows) {
  const up = rows.filter(better), down = rows.filter(worse), cap = (s) => s.replace(/^./, (c) => c.toUpperCase()), names = (list) => listed(list.slice(0, 6).map((r) => r.brief));
  if (kind === 'phones' || kind === 'lands') {
    const shares = (list) => list.filter((r) => r.unit === 'din 100'), a = shares(up), b = shares(down), of = (s) => (kind === 'phones' ? 'Pe ' + s.name + ' oamenii' : 'Oamenii din ' + s.name), than = (s) => (kind === 'phones' ? 'pe ' : 'cei din ') + s.name;
    if (!a.length && !b.length) return [`${A.name} și ${B.name}: oamenii se poartă la fel`, 'Diferențele de purtare sunt prea mici ca să conteze.'];
    const say = (list, s) => (list.length ? `${s.name} stă mai bine la ${names(list)}.` : '');
    return [a.length && b.length ? `${A.name} și ${B.name} sunt buni la lucruri diferite` : a.length ? `${of(A)} fac mai multe decât ${than(B)}` : `${of(B)} fac mai multe decât ${than(A)}`, [say(a, A), say(b, B)].filter(Boolean).join(' ')];
  }
  const things = (n) => (n === 1 ? 'un lucru' : n + ' lucruri'), who = cap(A.name), than = kind === 'days' ? 'cele dinainte' : B.name, more = kind === 'days' ? ['sunt mai bune', 'mai slabe'] : ['e mai bun', 'mai slab'];
  const title = up.length && down.length ? `${who} ${more[0]} decât ${than} la ${things(up.length)} și ${more[1]} la ${down.length > 1 ? down.length : up.length > 1 ? 'unul' : 'altul'}`
    : up.length ? `${who} ${more[0]} decât ${than} la ${things(up.length)}` : down.length ? `${who} ${more[0].replace('mai bun', 'mai slab')} decât ${than} la ${things(down.length)}` : `${who} și ${than} sunt cam la fel`;
  return [title, [up.length && `Mai bine: ${names(up)}.`, down.length && `Mai slab: ${names(down)}.`, !up.length && !down.length && 'Diferențele sunt prea mici ca să conteze.'].filter(Boolean).join(' ')];
}
function said(r, plain) {
  if (!r.v) return null;
  if (r.v.few) return el('span', { class: 'say', text: 'prea puține' });
  if (!r.v.sure) return el('span', { class: 'say', text: r.v.flat ? 'cam la fel' : (r.v.up ? '+' : '−') + r.v.change + ', neclar' });
  return el('span', { class: 'say' }, el('b', { class: plain ? '' : better(r) ? 'up' : 'down', text: (r.v.up ? '▲ ' : '▼ ') + r.v.change }));
}
export function drawVersus(q, kind, one, two) {
  const { A, B, note, rows } = sides(q, kind, one, two), [title, lead] = headline(kind, A, B, rows.filter((r) => !r.head)), plain = kind === 'phones' || kind === 'lands';
  $('versus-title').textContent = title;
  $('versus-lead').textContent = lead + (note ? ' ' + note : '');
  const ca = A.color || 'var(--gold)', cb = B.color || 'rgba(226, 230, 244, .34)', mark = (s, c) => (s.cc ? flag(s.cc) : dot(c)), show = (r, v) => (v === null ? '–' : r.fmt(v));
  const bar = (v, max, color) => el('i', { style: `width:${v ? Math.max(1.5, (100 * v) / max) : 0}%;background:${color}` });
  $('versus').replaceChildren(el('li', { class: 'sides' }, el('span'), el('span', { class: 'one' }, mark(A, ca), A.name), el('span', { class: 'two' }, B.name, mark(B, cb)), el('span')),
    ...rows.map((r) => {
      if (r.head) return el('li', { class: 'head' }, el('h3', { text: r.head }));
      const max = r.max === 100 ? Math.max(20, r.a || 0, r.b || 0) : Math.max(r.a || 0, r.b || 0) || 1;
      return el('li', {}, el('span', { class: 'name' }, r.name, r.unit ? el('small', { text: r.unit }) : null), el('b', { class: 'a', text: show(r, r.a) }), el('span', { class: 'pull' }, bar(r.a, max, ca)), el('span', { class: 'pull right' }, bar(r.b, max, cb)), el('b', { class: 'b', text: show(r, r.b) }), said(r, plain) || el('span'));
    }));
}

/** Every month since the app came out, one small chart for each thing that matters. */
export function drawMonths(q) {
  const list = months(), bars = list.map(monthLabel), run = (m) => span(m + '-01', upTo(m) < m + '-01' ? m + '-01' : m === today().slice(0, 7) ? today() : upTo(m)), pls = q.platform === 'all' ? ['android', 'ios'] : [q.platform];
  const known = (a) => a.filter((v) => v !== null), split = (get) => pls.map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: list.map((m) => sum(known(get(run(m), p)))) }));
  const full = (m) => run(m).filter((d) => d < today() && d >= APP_SINCE);
  const charts = [
    ['Instalări', 'din magazine, de pe 22 iunie', split((d, p) => shop(q, 'installs', d, p)), n0],
    ['Oameni noi în aplicație', 'măsurați din 21 iulie', split((d, p) => app(q, 'new', 'n', d, p)), n0],
    ['Oameni pe zi', 'în medie', [{ name: 'Oameni pe zi', color: COLOR.gold, values: list.map((m) => Math.round(10 * mean(known(app(q, 'daily', 'active', full(m), q.platform)))) / 10) }], n0, n1],
    ['Povești deschise', 'măsurate din 21 iulie', split((d, p) => app(q, 'daily', 'stories', d, p)), n0],
    ['Plătit de oameni', 'înainte de taxe și comision', split((d, p) => paid(q, (o) => o.usd, d, p)), dollars, usd],
    ['Reclame, în euro', 'din AdMob', pls.map((p) => ({ name: PLATFORM[p], color: COLOR[p], values: list.map((m) => ads(q, p, m)) })), n1, eur],
    [q.platform === 'all' ? 'Rămas după toate costurile' : 'Rămas după taxe și comision', q.platform === 'all' ? 'Groq măsurat din septembrie' : 'fără costul serverelor', [{ name: 'Rămas', color: COLOR.gold, values: list.map((m) => ledger(q, m).left) }], dollars, usd],
    ['Vizitatori pe site', 'măsurați din 21 iulie', [{ name: 'Vizitatori', color: COLOR.site, values: list.map((m) => sum(known(web(q, (r) => r.visitors, run(m))))) }], n0],
  ];
  const host = $('months');
  if (host.children.length !== charts.length) host.replaceChildren(...charts.map((_, i) => el('div', {}, el('h3'), el('p', { class: 'lead' }), el('div', { class: 'chart', id: 'month-' + i }))));
  charts.forEach(([title, lead, series, brief, fmt], i) => {
    const box = host.children[i];
    box.children[0].textContent = title; box.children[1].textContent = lead;
    columns(box.children[2], bars, series, { brief, fmt: fmt || brief, room: 44, height: 176, label: title + ' pe luni', bare: true });
  });
}
