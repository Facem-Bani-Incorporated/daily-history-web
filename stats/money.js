/* What is left of a month: what people paid, minus tax and the stores' share, plus ads, minus what the app costs. */
import { sum, dayOf, today, shift, MONTHS, LONG } from './kit.js';

const LAUNCH = '2026-06';
const RAILWAY_MINIMUM = 5;                   // the Hobby plan costs this much even when less is used

/** Every month since the app came out, up to now: '2026-06', '2026-07', … */
export function months() {
  const out = [];
  for (let m = LAUNCH; m <= today().slice(0, 7); m = shift(m + '-28', 6).slice(0, 7)) out.push(m);
  return out;
}
export const monthLabel = (m) => ({ label: MONTHS[+m.slice(5) - 1], full: LONG[+m.slice(5) - 1] + ' ' + m.slice(0, 4), partial: m === today().slice(0, 7) });

const cost = (q, month, kind) => q.rows('costs').filter((r) => r.month === month && r.kind === kind);
export const rate = (q, pair, usual) => cost(q, 'now', pair)[0]?.usd || usual;
/** Ad money in euros; a day the ad network has not told about yet counts as nothing. */
export const ads = (q, p, m) => sum(q.rows('stores').filter((r) => r.day.startsWith(m)).map((r) => Math.max(0, r['ads_' + p + '_eur'])));

/** Costs are shared by both kinds of phones, so they are left out when only one is chosen. */
export function ledger(q, m) {
  const all = q.platform === 'all', orders = q.rows('orders').filter((o) => dayOf(o.ts).startsWith(m) && (all || o.store === q.platform));
  const paid = sum(orders.map((o) => o.usd)), tax = sum(orders.map((o) => o.tax)), fee = sum(orders.map((o) => o.fee));
  const euros = sum(['android', 'ios'].filter((p) => all || p === q.platform).map((p) => ads(q, p, m))), clips = euros * rate(q, 'eurusd', 1.07);
  // Railway forgets after about three months, so an old month is the most it ever said, not what it says now.
  const groq = cost(q, m, 'groq'), used = Math.max(-1, ...cost(q, m, 'railway').map((r) => r.usd));
  const writing = groq.length ? sum(groq.map((r) => r.usd)) : null, server = used < 0 ? null : Math.max(RAILWAY_MINIMUM, used);
  return {
    paid, orders: orders.filter((o) => o.usd > 0).length, tax, fee, share: paid - tax > 0 ? fee / (paid - tax) : 0, euros, clips, writing, server, atLeast: used >= 0 && used < RAILWAY_MINIMUM,
    left: paid - tax - fee + clips - (all ? (writing || 0) + (server || 0) : 0),
  };
}
