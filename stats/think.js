/* What the numbers mean. Every rule reads the answers again whenever they change and speaks only when enough
   people stand behind it and the difference is too big to be luck. Otherwise it returns nothing.
   A rule gets `q`: rows(set), mine(row) for the chosen phones, and platform ('all', 'android', 'ios'). */
import { el, few, hundred, gap, sum, mean, spread, n0, n1, many, de, of100, dollars, land, today, dayOf, shift, span, clock } from './kit.js';

const SURE = 2.6;                            // stricter than the usual 2, because many pairs are compared at once
const DAY = 86400;
const times = (r, more = 'mai des') => (r >= 1.95 ? 'de ' + n1(r) + ' ori ' : 'cu ' + n0(100 * (r - 1)) + '% ') + more;
const has = (n, one, more) => n0(n) + ' ' + (n === 1 ? one : more);
const listed = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' și ' + a[a.length - 1] : a[0] || '');

/** The chosen phones' rows of one group, added up by key. */
function group(q, name) {
  const out = {};
  for (const r of q.rows('insights')) if (r.grp === name && q.mine(r)) {
    const t = (out[r.key] = out[r.key] || { key: r.key, a: 0, b: 0, c: 0, d: 0, e: 0 });
    for (const k of 'abde') t[k] += r[k];
    t.c += name === 'place' ? r.c * r.e : r.c;         // seconds are a median: weighed by how many closed it
  }
  return out;
}

/* ---------- oameni ---------- */
const ACTION = {
  quiz: ['Termină un quiz', 'cu quiz', 'Cine termină un quiz în prima zi', 'Arătați quizul imediat după prima poveste.'],
  push: ['Acceptă notificările', 'cu notificări', 'Cine acceptă notificările în prima zi', 'Cereți notificările după prima poveste citită, nu abia după cont.'],
  account: ['Își face cont', 'cu cont', 'Cine își face cont în prima zi', 'Propuneți contul după prima poveste, când omul are deja ce păstra.'],
  discover: ['Intră în Explorează', 'cu Explorează', 'Cine intră în Explorează în prima zi', 'Puneți la finalul poveștii o trimitere spre Explorează.'],
  two: ['Deschide două povești', 'cu două povești', 'Cine deschide două povești în prima zi', 'La finalul primei povești arătați-o imediat pe a doua.'],
  finished: ['Termină o poveste', 'cu una terminată', 'Cine termină o poveste în prima zi', 'Puneți partea cea mai tare a poveștii la început.'],
  game: ['Joacă Lumi paralele', 'cu jocul', 'Cine joacă Lumi paralele în prima zi', 'Puneți jocul la finalul primei povești.'],
  story: ['Deschide o poveste', 'cu o poveste', 'Cine deschide o poveste în prima zi', 'La prima deschidere duceți omul direct în povestea zilei.'],
  wheel: ['Învârte roata zilei', 'cu roata', 'Cine învârte roata în prima zi', 'Arătați roata abia după prima poveste.'],
};
/** For everything someone can do on the first day: how many come back within a week if they do it, and if not. */
export const actions = (q) => Object.values(group(q, 'first')).filter((r) => ACTION[r.key] && r.a >= 15 && r.c >= 15)
  .map((r) => ({ key: r.key, name: ACTION[r.key][0], did: r.a, back: r.b, not: r.c, backNot: r.d, yes: of100(r.b, r.a), no: of100(r.d, r.c), reach: (100 * r.a) / (r.a + r.c), z: gap(r.b, r.a, r.d, r.c) }))
  .sort((a, b) => b.yes - a.yes);

function firstDay(q) {
  const x = actions(q).filter((r) => r.z >= SURE && r.no).sort((a, b) => b.back / b.did / (b.backNot / b.not) - a.back / a.did / (a.backNot / a.not))[0];
  if (!x) return null;
  const [, sign, who, todo] = ACTION[x.key];
  return {
    dots: [[x.yes, sign], [x.no, 'fără']], title: `${who} revine ${times((x.back / x.did) / (x.backNot / x.not))}`,
    why: `${has(x.back, 'om', 'oameni')} din ${n0(x.did)} au revenit în 7 zile. Din ceilalți ${n0(x.not)}, doar ${n0(x.backNot)}. ` + (x.reach < 50 ? `Numai ${x.reach < 1.5 ? 'unul' : n0(x.reach)} din 100 ${x.reach < 1.5 ? 'face' : 'fac'} asta.` : ''), todo,
  };
}

const STOP = {
  gone: ['Deschid aplicația și nu apasă nimic', 'n-au apăsat nimic', 'nu apasă pe nimic', 'Povestea zilei trebuie să-i prindă din prima secundă: poza mare și un titlu care pune o întrebare.'],
  error: ['Primesc o eroare', 'au primit o eroare', 'au dat de o eroare', 'Verificați dacă eroarea mai apare pe ultima versiune.'],
  paywall: ['Se opresc la abonament', 's-au oprit la abonament', 'se opresc la abonament', 'Nu arătați abonamentul înainte de prima poveste.'],
  wheel: ['Se opresc la roata zilei', 's-au oprit la roată', 'se opresc la roata zilei', 'Arătați roata abia după prima poveste.'],
  game: ['Se opresc în Lumi paralele', 's-au oprit în Lumi paralele', 'se opresc în Lumi paralele', 'Trimiteți-i din joc spre povestea lui.'],
  account: ['Se opresc la ecranul de cont', 's-au oprit la ecranul de cont', 'se opresc la ecranul de cont', 'Versiunile vechi cer cont înainte de prima poveste. De la 1.5 nu mai cer, deci numărul trebuie să scadă.'],
  looked: ['Se uită prin aplicație și pleacă', 's-au uitat și au plecat', 'se uită prin aplicație și pleacă', 'Puneți o poveste gata deschisă pe fiecare ecran.'],
};
/** Newcomers of the last 28 days who opened no story, by the last thing they did. */
export const stops = (q) => Object.values(group(q, 'stop')).filter((r) => STOP[r.key]).map((r) => ({ key: r.key, name: STOP[r.key][0], n: r.a })).sort((a, b) => b.n - a.n);

function stopped(q) {
  const list = stops(q), all = sum(list.map((r) => r.n));
  if (all < 20) return null;
  return {
    dots: [[of100(list[0].n, all), 'din cei plecați']], title: `Cei mai mulți care pleacă fără să citească ${STOP[list[0].key][2]}`,
    why: `În 28 de zile, ${many(all, 'om nou n-a', 'oameni noi n-au')} deschis nicio poveste: ${listed(list.slice(0, 3).map((r) => n0(r.n) + ' ' + STOP[r.key][1]))}.`, todo: STOP[list[0].key][3],
  };
}

function loyal(q) {
  const g = Object.values(group(q, 'loyal')), often = g.filter((r) => +r.key >= 4), all = sum(g.map((r) => r.a)), stories = sum(g.map((r) => r.b)), n = sum(often.map((r) => r.a)), read = sum(often.map((r) => r.b));
  if (n < 10 || all < 50 || read / stories < 2 * (n / all)) return null;
  return {
    dots: [[of100(n, all), 'din oameni'], [of100(read, stories), 'din povești']], title: `${of100(n, all)} din 100 de oameni deschid ${of100(read, stories)} din 100 de povești`,
    why: `${many(n, 'om a intrat', 'oameni au intrat')} în cel puțin 4 zile din ultimele 28. Ei au deschis ${n0(read)} din cele ${n0(stories)} ${de(stories)}povești.`,
    todo: 'Lor cereți-le recenzia din magazin și întrebați-i ce le lipsește.',
  };
}

/** The newest version with enough newcomers against the one before it, on the same phones. */
function version(q) {
  const order = (v) => v.split('.').reduce((n, x) => n * 1000 + +x, 0), found = [];
  for (const p of ['android', 'ios']) {
    if (q.platform !== 'all' && q.platform !== p) continue;
    const [now, was] = q.rows('insights').filter((r) => r.grp === 'version' && r.pl === p && r.a >= 30).sort((a, b) => order(b.key) - order(a.key));
    if (!was) continue;
    for (const [k, more, fewer] of [['b', 'deschid o poveste', 'deschid o poveste'], ['d', 'își fac cont', 'își fac cont'], ['e', 'acceptă notificările', 'acceptă notificările']]) {
      const z = gap(now[k], now.a, was[k], was.a);
      if (Math.abs(z) >= SURE) found.push({ z, k, p, now, was, say: z > 0 ? more : fewer });
    }
  }
  const x = found.sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0];
  if (!x) return null;
  const a = of100(x.now[x.k], x.now.a), b = of100(x.was[x.k], x.was.a);
  return {
    dots: [[a, x.now.key], [b, x.was.key]], title: `Pe versiunea ${x.now.key} ${x.z > 0 ? 'mai mulți' : 'mai puțini'} oameni noi ${x.say}`,
    why: `${a} din 100 pe ${x.now.key}, față de ${b} pe ${x.was.key}. Numărați: ${n0(x.now.a)} și ${n0(x.was.a)} oameni noi.`,
    todo: x.z > 0 ? 'Schimbarea a prins. Țineți-o.' : 'Vedeți ce s-a schimbat în ea și dați înapoi.',
  };
}

/* ---------- creștere ---------- */
/** Totals of the last 28 days a store has published. */
function store(q, field, days = 28) {
  const known = q.rows('stores').filter((r) => r[field] >= 0), end = known.length ? known[known.length - 1].day : null;
  return end ? sum(known.filter((r) => r.day > shift(end, -days)).map((r) => r[field])) : 0;
}
function leak(q) {
  const got = store(q, 'play_installs'), lost = store(q, 'play_lost');
  if (q.platform === 'ios' || got < 30 || lost / got < 0.5) return null;
  return {
    dots: [[Math.min(100, of100(lost, got)), 'pierdute']], title: `La 100 de instalări pe Android sunt ${of100(lost, got)} ${de(of100(lost, got))}dezinstalări`,
    why: `În 28 de zile: ${many(got, 'instalare', 'instalări')} și ${many(lost, 'dezinstalare', 'dezinstalări')}. V-au rămas ${n0(Math.max(0, got - lost))}.`,
    todo: 'Întâi faceți-i să revină (vedeți la Oameni), abia apoi plătiți reclame pentru instalări.',
  };
}
function shelves(q) {
  if (q.platform !== 'all') return null;
  const a = store(q, 'play_installs'), as = store(q, 'play_seen'), b = store(q, 'ios_installs'), bs = store(q, 'ios_seen');
  if (as < 500 || bs < 500 || a + b < 40 || Math.abs(gap(a, as, b, bs)) < SURE) return null;
  const pa = (1000 * a) / as, pb = (1000 * b) / bs, apple = pb > pa;
  return {
    nums: [[n0(pa), 'Google Play'], [n0(pb), 'App Store']], title: `${apple ? 'App Store' : 'Google Play'} convinge ${times(apple ? pb / pa : pa / pb, 'mai bine')}`,
    why: `Instalări la 1.000 de afișări, în 28 de zile. Google Play v-a arătat de ${n0(as)} ${de(as)}ori, App Store de ${n0(bs)} ${de(bs)}ori.`,
    todo: apple ? 'Pe Google Play schimbați iconița și primele două poze. Pe App Store trebuie doar să vă vadă mai mulți.' : 'Pe App Store schimbați iconița și primele două poze. Pe Google Play trebuie doar să vă vadă mai mulți.',
  };
}
function payers(q) {
  const paid = q.rows('orders').filter((o) => o.usd > 0 && (q.platform === 'all' || o.store === q.platform)), news = paid.filter((o) => o.kind === 'new'), by = {};
  for (const o of news) by[o.country] = (by[o.country] || 0) + 1;
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).filter(([, n]) => n > 1).slice(0, 2), n = sum(top.map((t) => t[1]));
  if (news.length < 5 || n / news.length < 0.5) return null;
  const from = sum(paid.filter((o) => top.some(([cc]) => cc === o.country)).map((o) => o.usd));
  return {
    few: [n, news.length, 'cumpărători'], title: `${n} din ${news.length} cumpărători sunt din ${listed(top.map(([cc]) => land(cc)))}`,
    why: `De acolo au venit ${dollars(from)} din ${dollars(sum(paid.map((o) => o.usd)))}, de la lansare.`,
    todo: 'Acolo merită întâi textele din magazin, postările și reclamele plătite.',
  };
}
/** Many see the app in Apple's search, few open its page. */
function apple(q) {
  const seen = store(q, 'ios_seen'), views = store(q, 'ios_views'), got = store(q, 'ios_installs');
  if (q.platform !== 'ios' || seen < 1000 || views / seen > 0.08) return null;
  return {
    dots: [[of100(views, seen), 'intră pe pagină']], title: `În App Store vă deschid pagina doar ${of100(views, seen)} din 100 care vă văd`,
    why: `În 28 de zile: ${n0(seen)} ${de(seen)}afișări, ${n0(views)} au deschis pagina, ${n0(got)} au instalat.`, todo: 'Iconița, titlul și prima poză hotărăsc cine intră. Pe ele le schimbați.',
  };
}
function website(q) {
  if (q.platform !== 'all') return null;
  const list = span(shift(today(), -28), shift(today(), -1)), r = q.rows('site').filter((x) => list.includes(x.day)), n = sum(r.map((x) => x.visitors)), went = sum(r.map((x) => x.clickers));
  if (n < 60) return null;
  const good = went / n >= 0.12;
  return {
    dots: [[of100(went, n), 'merg spre magazin']], title: good ? `${of100(went, n)} din 100 de vizitatori de pe site merg spre magazin` : `Doar ${of100(went, n)} din 100 de vizitatori de pe site merg spre magazin`,
    why: `În 28 de zile: ${many(n, 'vizitator', 'vizitatori')}, ${n0(went)} au apăsat pe Google Play sau App Store.`,
    todo: good ? 'Site-ul convinge, dar are puțini vizitatori. Trimiteți-i acolo din TikTok, Instagram și Google.' : 'Puneți butonul spre magazin sus, în primul ecran al fiecărei povești.',
  };
}

/* ---------- bani ---------- */
const PLACE = {
  third_session: 'la a treia vizită', first_quiz: 'după primul quiz', pro_card_section: 'din secțiunea PRO', pro_card_tap: 'de pe o poveste PRO', deep_dive_gate: 'la articolul lung',
  profile_upsell: 'din profil', pro_day_locked: 'la o zi blocată', parallel_runs_out: 'în Lumi paralele', pass_expiring: 'când expiră accesul', save_limit: 'la limita de salvări', saved_screen: 'din povești salvate',
};
const buyers = (q) => q.rows('insights').filter((r) => r.grp === 'buyer' && q.mine(r));
function place(q) {
  const since = clock() - 90 * DAY, bought = {};
  for (const r of buyers(q)) if (r.e > since) { const k = r.txt.split(' ')[1]; bought[k] = (bought[k] || 0) + 1; }
  const all = Object.values(group(q, 'place')).filter((r) => PLACE[r.key] && r.a >= 15).map((r) => ({ key: r.key, n: r.a, got: bought[r.key] || 0, secs: r.e ? r.c / r.e : 0 }));
  const best = all.slice().sort((a, b) => b.got / b.n - a.got / a.n)[0], worst = all.filter((r) => r.n >= 40).sort((a, b) => a.got / a.n - b.got / b.n || b.n - a.n)[0];
  if (!best || !worst || !best.got || gap(best.got, best.n, worst.got, worst.n) < SURE) return null;
  return {
    dots: [[of100(best.got, best.n), PLACE[best.key]], [of100(worst.got, worst.n), PLACE[worst.key]]], title: `Abonamentul se vinde ${PLACE[best.key]}, nu ${PLACE[worst.key]}`,
    why: `În 90 de zile, ${has(best.got, 'om', 'oameni')} din ${n0(best.n)} au cumpărat ${PLACE[best.key]}. ${PLACE[worst.key].replace(/^./, (c) => c.toUpperCase())} l-au văzut ${n0(worst.n)} și ${worst.got ? 'au cumpărat ' + n0(worst.got) : 'n-a cumpărat nimeni'}` + (worst.secs ? `: îl închid după ${many(Math.round(worst.secs), 'secundă', 'secunde')}.` : '.'),
    todo: `Duceți mai mulți oameni ${PLACE[best.key]} și nu-l mai deschideți singur ${PLACE[worst.key]}.`,
  };
}
function fast(q) {
  const all = buyers(q), quick = all.filter((r) => r.a <= 10), late = all.filter((r) => r.a > 10).map((r) => Math.max(1, Math.round(r.a / 1440))).sort((a, b) => a - b);
  if (all.length < 5 || quick.length / all.length < 0.4) return null;
  return {
    few: [quick.length, all.length, 'cumpărători'], title: `${quick.length} din ${all.length} cumpărători plătesc în primele 10 minute`,
    why: late.length ? `Ceilalți au plătit după ${listed(late.map((d) => n0(d)))} ${late[late.length - 1] === 1 ? 'zi' : 'zile'}. Numărați din 21 iulie.` : 'Niciunul n-a așteptat mai mult.',
    todo: 'Abonamentul trebuie să fie ușor de găsit din prima zi, fără să sară singur în față.',
  };
}
function forever(q) {
  const paid = q.rows('orders').filter((o) => o.usd > 0 && (q.platform === 'all' || o.store === q.platform)), life = paid.filter((o) => o.product === 'Lifetime'), all = sum(paid.map((o) => o.usd)), got = sum(life.map((o) => o.usd));
  if (paid.length < 6 || got / all < 0.6) return null;
  return {
    dots: [[of100(got, all), 'din bani']], title: `Varianta pe viață aduce ${of100(got, all)} din 100 de dolari`,
    why: `${many(life.length, 'plată', 'plăți')} pe viață au adus ${dollars(got)}. Celelalte ${n0(paid.length - life.length)} au adus ${dollars(all - got)}.`,
    todo: 'Lăsați-o prima pe ecranul de abonament. Se plătește o singură dată, deci aveți nevoie mereu de oameni noi.',
  };
}

/* ---------- povești ---------- */
const TOPIC = {
  war_conflict: 'un război', politics_state: 'politică', personalities: 'o personalitate', tech_innovation: 'o invenție', exploration: 'o explorare', science_discovery: 'știință',
  culture_arts: 'cultură', religion_phil: 'religie', natural_disaster: 'un dezastru', media: 'media', sport: 'sport',
};
const topics = (q) => q.rows('topics').map((r) => ({ ...r, n: q.platform === 'all' ? r.readers : q.platform === 'ios' ? r.ios_readers : r.readers - r.ios_readers, done: q.platform === 'all' ? r.finishers : q.platform === 'ios' ? r.ios_finishers : r.finishers - r.ios_finishers }));
function opener(q) {
  const all = topics(q).filter((r) => r.place >= 0), first = all.filter((r) => r.place === 0).map((r) => r.n), second = all.filter((r) => r.place === 1).map((r) => r.n), reads = sum(all.map((r) => r.n));
  if (first.length < 20 || reads < 100 || mean(first) < 2 * mean(second)) return null;
  return {
    dots: [[of100(sum(first), reads), 'povestea zilei'], [of100(reads - sum(first), reads), 'toate celelalte']], title: `Povestea care deschide ziua adună ${of100(sum(first), reads)} din 100 de citiri`,
    why: `În 90 de zile, pe ea au deschis-o în medie ${many(Math.round(mean(first)), 'om', 'oameni')}, iar pe a doua ${many(Math.round(mean(second)), 'om', 'oameni')}.`,
    todo: 'Pe ea alegeți-o cu cea mai mare grijă: poza și titlul ei hotărăsc ziua.',
  };
}
function subject(q) {
  const first = topics(q).filter((r) => r.place === 0 && TOPIC[r.category]), found = [];
  for (const c in TOPIC) {
    const a = first.filter((r) => r.category === c).map((r) => r.n), b = first.filter((r) => r.category !== c).map((r) => r.n);
    if (a.length < 5 || b.length < 10) continue;
    const noise = Math.sqrt(spread(a) / a.length + spread(b) / b.length);
    if (noise && Math.abs(mean(a) - mean(b)) / noise >= SURE) found.push({ c, a: mean(a), b: mean(b), n: a.length, z: (mean(a) - mean(b)) / noise });
  }
  const x = found.sort((p, r) => Math.abs(r.z) - Math.abs(p.z))[0];
  if (!x) return null;
  return {
    nums: [[n1(x.a), TOPIC[x.c]], [n1(x.b), 'alt subiect']], title: `Zilele care se deschid cu ${TOPIC[x.c]} au ${x.z > 0 ? 'mai mulți' : 'mai puțini'} cititori`,
    why: `În medie ${n1(x.a)} oameni pe zi, față de ${n1(x.b)} când ziua se deschide cu altceva. Numărate: ${many(x.n, 'zi', 'zile')} din ultimele 90.`,
    todo: x.z > 0 ? 'Când aveți de ales, puneți-o prima pe asta.' : 'Lăsați-le pentru mai jos în listă și deschideți ziua cu altceva.',
  };
}
function finish(q) {
  const all = topics(q), n = sum(all.map((r) => r.n)), done = sum(all.map((r) => r.done)), by = {};
  if (n < 300) return null;
  for (const r of all) if (TOPIC[r.category]) { const t = (by[r.category] = by[r.category] || [0, 0]); t[0] += r.done; t[1] += r.n; }
  const odd = Object.entries(by).filter(([, [d, m]]) => m >= 60 && Math.abs(gap(d, m, done - d, n - m)) >= SURE).sort((a, b) => Math.abs(b[1][0] / b[1][1] - done / n) - Math.abs(a[1][0] / a[1][1] - done / n))[0];
  const more = odd && odd[1][0] / odd[1][1] > done / n;
  return {
    dots: [[of100(done, n), 'o termină'], ...(odd ? [[of100(...odd[1]), TOPIC[odd[0]]]] : [])],
    title: `Doar ${of100(done, n)} din 100 termină povestea` + (!odd ? ', orice subiect ar avea' : more ? `, dar ${of100(...odd[1])} când e despre ${TOPIC[odd[0]]}` : `, și doar ${of100(...odd[1])} când e despre ${TOPIC[odd[0]]}`),
    why: `În 90 de zile: ${n0(n)} ${de(n)}citiri, ${n0(done)} duse până la capăt.` + (odd ? '' : ' Diferențele dintre subiecte sunt prea mici ca să conteze.'),
    todo: !odd ? 'Contează cum e scrisă, nu despre ce e: partea tare la început și mai puțin text.' : more ? 'Vedeți ce au în plus poveștile acelea și scrieți-le la fel pe celelalte.' : 'Pe acelea începeți-le cu momentul cel mai tare și scurtați-le.',
  };
}

/* ---------- acum ---------- */
const HALT = [
  [/^paywall/, 'la abonament'], [/^(wheel|rewarded)/, 'la roata zilei'], [/^(parallel|universes)/, 'în Lumi paralele'], [/^(signup|onboarding)/, 'la crearea contului'], [/^app_opened|^notification/, 'pe prima pagină'], [/./, 'pe alte pagini'],
];
const usual = (q) => { const r = group(q, 'first').story; return r && r.a + r.c >= 50 ? of100(r.a, r.a + r.c) : null; };
function newcomers(q) {
  const fresh = q.rows('people').filter((p) => p.pl !== 'site' && q.mine(p) && dayOf(p.first) === today()), n = fresh.length, read = fresh.filter((p) => p.stories > 0).length, left = {};
  if (!n) return null;
  for (const p of fresh) if (!p.stories) { const s = p.steps[p.steps.length - 1] || ['', 'app_opened', ''], k = s[1] === 'tab_viewed' && s[2] === 'today' ? 'pe prima pagină' : HALT.find(([re]) => re.test(s[1]))[1]; left[k] = (left[k] || 0) + 1; }
  const where = Object.entries(left).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => n0(v) + ' ' + k), often = usual(q);
  return {
    few: [read, n, 'oameni noi'], title: read === n ? (n === 1 ? 'Singurul om nou de azi a deschis o poveste' : `Toți cei ${many(n, '', 'oameni noi')} de azi au deschis o poveste`)
      : read === 0 ? (n === 1 ? 'Singurul om nou de azi n-a deschis nicio poveste' : `Niciunul din cei ${many(n, '', 'oameni noi')} de azi n-a deschis o poveste`) : `${read} din cei ${many(n, '', 'oameni noi')} de azi ${read === 1 ? 'a' : 'au'} deschis o poveste`,
    why: [where.length && 'Ceilalți s-au oprit: ' + listed(where) + '.', often !== null && `De obicei deschid ${often} din 100.`].filter(Boolean).join(' '),
  };
}
function favourite(q) {
  const by = {}, readers = new Set();
  for (const p of q.rows('people')) if (p.pl !== 'site' && q.mine(p)) for (const s of p.steps) if (s[1] === 'story_opened' && dayOf(s[0]) === today()) { readers.add(p.id); if (!/^\d*$/.test(s[2])) (by[s[2]] = by[s[2]] || new Set()).add(p.id); }
  const [title, who] = Object.entries(by).sort((a, b) => b[1].size - a[1].size)[0] || [];
  if (!who || who.size < 2) return null;
  return { few: [who.size, readers.size, 'cititori azi'], title: `Azi cel mai mult se citește „${title}”`, why: `Au deschis-o ${n0(who.size)} din cei ${many(readers.size, '', 'oameni')} care au citit azi.` };
}
function lookers(q) {
  const saw = q.rows('people').filter((p) => p.pl !== 'site' && q.mine(p) && p.steps.some((s) => s[1] === 'paywall_viewed' && dayOf(s[0]) === today())), bought = q.rows('orders').filter((o) => o.usd > 0 && o.kind === 'new' && dayOf(o.ts) === today() && (q.platform === 'all' || o.store === q.platform)).length;
  if (!saw.length) return null;
  const from = [...new Set(saw.map((p) => land(p.cc, p.country)))].slice(0, 4);
  return {
    few: [Math.min(bought, saw.length), saw.length, saw.length === 1 ? 'a văzut abonamentul' : 'au văzut abonamentul'],
    title: saw.length === 1 ? `Un om a văzut azi abonamentul și ${bought ? 'l-a cumpărat' : 'nu l-a cumpărat'}` : `${many(saw.length, '', 'oameni')} au văzut azi abonamentul, ${bought ? n0(bought) + (bought === 1 ? ' l-a cumpărat' : ' l-au cumpărat') : 'niciunul nu l-a cumpărat'}`,
    why: `Din ${listed(from)}.`,
  };
}

const RULES = { live: [newcomers, favourite, lookers], grow: [leak, shelves, apple, payers, website], people: [firstDay, stopped, loyal, version], money: [place, fast, forever], read: [opener, subject, finish] };
export const conclusions = (view, q) => (RULES[view] || []).map((rule) => rule(q)).filter(Boolean);

/** A conclusion on the page: the proof as dots, what it says, the numbers behind it, what to do. */
export function tell(c) {
  const proof = c.few ? [el('figure', { class: 'few' }, few(c.few[0], c.few[1]), el('figcaption', {}, el('b', { text: c.few[0] + ' din ' + c.few[1] }), c.few[2]))]
    : c.nums ? c.nums.map(([v, name]) => el('figure', { class: 'nums' }, el('b', { text: v }), el('figcaption', { text: name })))
      : c.dots.map(([lit, name]) => el('figure', {}, hundred(lit), el('figcaption', {}, el('b', { text: lit }), name)));
  return el('li', {}, el('div', { class: 'proof' }, ...proof), el('h3', { text: c.title }), el('p', { text: c.why }), c.todo ? el('p', { class: 'do', text: c.todo }) : null);
}
