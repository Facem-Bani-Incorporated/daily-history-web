// build/lib/i18n.js — every user-visible string the generator emits, per language.
//
// Nothing here falls back to English. A missing string would put English text on
// a /de/ page, which is exactly the mixed-language page the archive must avoid,
// so `t()` throws instead of degrading quietly.
'use strict';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const STRINGS = {
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    langName: 'English',
    archiveTitle: 'On This Day in History',
    archiveIntro: 'Every story we have published, newest first. One true, surprising story from history for each day.',
    archiveMetaDesc: 'The full archive of Daily History — one true story from history for every day, with maps, images and sources.',
    todayEyebrow: 'Today in history',
    storyEyebrow: 'On this day',
    readMore: 'Read the full story',
    longReadLabel: 'THE LONG READ',
    longReadMeta: (w, c, m, src) => `${w.toLocaleString('en')} words · ${c} chapters · ${m} min · ${src} sources`,
    longReadCta: 'The full article — every chapter, the timeline and the sources — is in the Daily History app.',
    prevDay: 'Previous day',
    nextDay: 'Next day',
    allStories: 'All stories',
    backToArchive: 'Browse the full archive',
    sourceLabel: 'Source',
    locationLabel: 'Where it happened',
    ctaTitle: 'A story like this, every morning',
    ctaBody: 'Daily History sends you one true story from the past each day — with the map, a quiz, and a streak worth keeping.',
    pageLabel: 'Page',
    olderStories: 'Older stories',
    newerStories: 'Newer stories',
    imageCredit: 'Image',
    storiesCount: (n) => `${n} ${n === 1 ? 'story' : 'stories'}`,
    metaDescFallback: (title) => `${title} — the full story, with images, location and sources.`,
    altText: (title, place) => place ? `${title} — ${place}` : title,
    titleSuffix: 'Daily History',
    // "23 July 1914" style, used inside prose where Intl's full date is too heavy
    dayTitle: (day) => `${day} in History`,
    monthTitle: (month) => `What Happened in ${month}, Day by Day in History`,
    monthH1: (month) => `${month} in history`,
    monthDesc: (month, n) => `${n} true stories from history that happened in ${month}, day by day — each with images, location and sources.`,
    monthIntro: (month) => `True stories that happened in ${month}, one date at a time. Pick a day.`,
    byMonth: 'History by month',
    relatedTitle: 'More from the archive',
    breadcrumbHome: 'Home',
  },

  es: {
    htmlLang: 'es',
    ogLocale: 'es_ES',
    langName: 'Español',
    archiveTitle: 'Un día como hoy en la historia',
    archiveIntro: 'Todas las historias que hemos publicado, de la más reciente a la más antigua. Una historia real y sorprendente para cada día.',
    archiveMetaDesc: 'El archivo completo de Daily History: una historia real del pasado para cada día, con mapas, imágenes y fuentes.',
    todayEyebrow: 'Hoy en la historia',
    storyEyebrow: 'Un día como hoy',
    readMore: 'Leer la historia completa',
    longReadLabel: 'LA HISTORIA COMPLETA',
    longReadMeta: (w, c, m, src) => `${w.toLocaleString('es')} palabras · ${c} capítulos · ${m} min · ${src} fuentes`,
    longReadCta: 'El artículo completo — cada capítulo, la cronología y las fuentes — está en la app Daily History.',
    prevDay: 'Día anterior',
    nextDay: 'Día siguiente',
    allStories: 'Todas las historias',
    backToArchive: 'Ver el archivo completo',
    sourceLabel: 'Fuente',
    locationLabel: 'Dónde ocurrió',
    ctaTitle: 'Una historia así, cada mañana',
    ctaBody: 'Daily History te envía una historia real del pasado cada día: con el mapa, un test y una racha que merece la pena mantener.',
    pageLabel: 'Página',
    olderStories: 'Historias anteriores',
    newerStories: 'Historias más recientes',
    imageCredit: 'Imagen',
    storiesCount: (n) => `${n} ${n === 1 ? 'historia' : 'historias'}`,
    metaDescFallback: (title) => `${title}: la historia completa, con imágenes, lugar y fuentes.`,
    altText: (title, place) => place ? `${title} — ${place}` : title,
    titleSuffix: 'Daily History',
    dayTitle: (day) => `${day} en la historia`,
    monthTitle: (month) => `Qué pasó en ${month}: la historia día a día`,
    monthH1: (month) => `${cap(month)} en la historia`,
    monthDesc: (month, n) => `${n} historias reales que ocurrieron en ${month}, día a día, con imágenes, lugar y fuentes.`,
    monthIntro: (month) => `Historias reales que ocurrieron en ${month}, fecha a fecha. Elige un día.`,
    byMonth: 'La historia mes a mes',
    relatedTitle: 'Más historias del archivo',
    breadcrumbHome: 'Inicio',
  },

  de: {
    htmlLang: 'de',
    ogLocale: 'de_DE',
    langName: 'Deutsch',
    archiveTitle: 'Was geschah an diesem Tag',
    archiveIntro: 'Alle bisher veröffentlichten Geschichten, die neuesten zuerst. Für jeden Tag eine wahre, überraschende Geschichte.',
    archiveMetaDesc: 'Das vollständige Archiv von Daily History — für jeden Tag eine wahre Geschichte aus der Vergangenheit, mit Karten, Bildern und Quellen.',
    todayEyebrow: 'Heute in der Geschichte',
    storyEyebrow: 'An diesem Tag',
    readMore: 'Die ganze Geschichte lesen',
    longReadLabel: 'DIE GANZE GESCHICHTE',
    longReadMeta: (w, c, m, src) => `${w.toLocaleString('de')} Wörter · ${c} Kapitel · ${m} Min. · ${src} Quellen`,
    longReadCta: 'Der vollständige Artikel — alle Kapitel, die Chronologie und die Quellen — steht in der Daily-History-App.',
    prevDay: 'Vorheriger Tag',
    nextDay: 'Nächster Tag',
    allStories: 'Alle Geschichten',
    backToArchive: 'Zum vollständigen Archiv',
    sourceLabel: 'Quelle',
    locationLabel: 'Wo es geschah',
    ctaTitle: 'Jeden Morgen so eine Geschichte',
    ctaBody: 'Daily History schickt dir täglich eine wahre Geschichte aus der Vergangenheit — mit Karte, Quiz und einer Serie, die sich zu halten lohnt.',
    pageLabel: 'Seite',
    olderStories: 'Ältere Geschichten',
    newerStories: 'Neuere Geschichten',
    imageCredit: 'Bild',
    storiesCount: (n) => `${n} ${n === 1 ? 'Geschichte' : 'Geschichten'}`,
    metaDescFallback: (title) => `${title} — die ganze Geschichte, mit Bildern, Ort und Quellen.`,
    altText: (title, place) => place ? `${title} — ${place}` : title,
    titleSuffix: 'Daily History',
    dayTitle: (day) => `${day} in der Geschichte`,
    monthTitle: (month) => `Was geschah im ${month}? Geschichte Tag für Tag`,
    monthH1: (month) => `Der ${month} in der Geschichte`,
    monthDesc: (month, n) => `${n} wahre Geschichten, die sich im ${month} ereigneten, Tag für Tag — mit Bildern, Ort und Quellen.`,
    monthIntro: (month) => `Wahre Geschichten aus dem ${month}, Datum für Datum. Wähle einen Tag.`,
    byMonth: 'Geschichte nach Monaten',
    relatedTitle: 'Mehr aus dem Archiv',
    breadcrumbHome: 'Startseite',
  },

  fr: {
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    langName: 'Français',
    archiveTitle: "C'est arrivé un jour comme aujourd'hui",
    archiveIntro: "Toutes les histoires publiées, de la plus récente à la plus ancienne. Une histoire vraie et surprenante pour chaque jour.",
    archiveMetaDesc: "Les archives complètes de Daily History : une histoire vraie du passé pour chaque jour, avec cartes, images et sources.",
    todayEyebrow: "Aujourd'hui dans l'histoire",
    storyEyebrow: 'Un jour comme aujourd’hui',
    readMore: "Lire l'histoire complète",
    longReadLabel: 'LE RÉCIT COMPLET',
    longReadMeta: (w, c, m, src) => `${w.toLocaleString('fr')} mots · ${c} chapitres · ${m} min · ${src} sources`,
    longReadCta: "L'article complet — chaque chapitre, la chronologie et les sources — se trouve dans l'application Daily History.",
    prevDay: 'Jour précédent',
    nextDay: 'Jour suivant',
    allStories: 'Toutes les histoires',
    backToArchive: 'Parcourir toutes les archives',
    sourceLabel: 'Source',
    locationLabel: "Où cela s'est passé",
    ctaTitle: 'Une histoire comme celle-ci, chaque matin',
    ctaBody: "Daily History vous envoie chaque jour une histoire vraie du passé — avec la carte, un quiz et une série qui vaut la peine d'être tenue.",
    pageLabel: 'Page',
    olderStories: 'Histoires plus anciennes',
    newerStories: 'Histoires plus récentes',
    imageCredit: 'Image',
    storiesCount: (n) => `${n} ${n === 1 ? 'histoire' : 'histoires'}`,
    metaDescFallback: (title) => `${title} — l'histoire complète, avec images, lieu et sources.`,
    altText: (title, place) => place ? `${title} — ${place}` : title,
    titleSuffix: 'Daily History',
    dayTitle: (day) => `${day} dans l’histoire`,
    monthTitle: (month) => `Que s’est-il passé en ${month} ? L’histoire jour par jour`,
    monthH1: (month) => `${cap(month)} dans l’histoire`,
    monthDesc: (month, n) => `${n} histoires vraies survenues en ${month}, jour après jour, avec images, lieu et sources.`,
    monthIntro: (month) => `Des histoires vraies survenues en ${month}, date par date. Choisissez un jour.`,
    byMonth: 'L’histoire mois par mois',
    relatedTitle: 'D’autres histoires à lire',
    breadcrumbHome: 'Accueil',
  },

  ro: {
    htmlLang: 'ro',
    ogLocale: 'ro_RO',
    langName: 'Română',
    archiveTitle: 'În această zi din istorie',
    archiveIntro: 'Toate poveștile publicate până acum, de la cele mai noi la cele mai vechi. O poveste adevărată și surprinzătoare pentru fiecare zi.',
    archiveMetaDesc: 'Arhiva completă Daily History — o poveste adevărată din trecut pentru fiecare zi, cu hărți, imagini și surse.',
    todayEyebrow: 'Astăzi în istorie',
    storyEyebrow: 'În această zi',
    readMore: 'Citește povestea completă',
    longReadLabel: 'POVESTEA COMPLETĂ',
    longReadMeta: (w, c, m, src) => `${w.toLocaleString('ro')} de cuvinte · ${c} capitole · ${m} min · ${src} surse`,
    longReadCta: 'Articolul complet — fiecare capitol, cronologia și sursele — este în aplicația Daily History.',
    prevDay: 'Ziua anterioară',
    nextDay: 'Ziua următoare',
    allStories: 'Toate poveștile',
    backToArchive: 'Vezi arhiva completă',
    sourceLabel: 'Sursă',
    locationLabel: 'Unde s-a întâmplat',
    ctaTitle: 'O poveste ca asta, în fiecare dimineață',
    ctaBody: 'Daily History îți trimite zilnic o poveste adevărată din trecut — cu harta, un test și o serie pe care merită să o ții.',
    pageLabel: 'Pagina',
    olderStories: 'Povești mai vechi',
    newerStories: 'Povești mai noi',
    imageCredit: 'Imagine',
    storiesCount: (n) => `${n} ${n === 1 ? 'poveste' : 'povești'}`,
    metaDescFallback: (title) => `${title} — povestea completă, cu imagini, loc și surse.`,
    altText: (title, place) => place ? `${title} — ${place}` : title,
    titleSuffix: 'Daily History',
    dayTitle: (day) => `${day} în istorie`,
    monthTitle: (month) => `Ce s-a întâmplat în ${month}: istoria zi cu zi`,
    monthH1: (month) => `${cap(month)} în istorie`,
    monthDesc: (month, n) => `${n} povești adevărate din istorie petrecute în ${month}, zi cu zi, cu imagini, loc și surse.`,
    monthIntro: (month) => `Povești adevărate petrecute în ${month}, dată cu dată. Alege o zi.`,
    byMonth: 'Istoria pe luni',
    relatedTitle: 'Mai multe din arhivă',
    breadcrumbHome: 'Acasă',
  },
};

// Strings for the app-promotion surfaces. Kept in their own table because they
// share one job — the web page tells the story, the app is where the quiz, the
// map and the streak live — and that promise has to read the same in every
// language. Merged into STRINGS below so t() reaches them normally.
const APP_STRINGS = {
  en: {
    openApp: 'Get the app',
    stickyTitle: 'Read tomorrow’s story first',
    stickyBody: 'Quiz, map and streak',
    stickyCta: 'Get it',
    stickyDismiss: 'Dismiss',
    kbdHint: "Use the arrow keys to move between days",
    quizCardTitle: 'This story has a quiz waiting',
    quizCardBody: 'Answer three questions in the app, earn XP, and keep your streak alive.',
    quizCardCta: 'Open in Daily History',
  },
  es: {
    openApp: 'Descargar la app',
    stickyTitle: 'Lee antes la historia de mañana',
    stickyBody: 'Test, mapa y racha',
    stickyCta: 'Descargar',
    stickyDismiss: 'Cerrar',
    kbdHint: "Usa las flechas para moverte entre días",
    quizCardTitle: 'Esta historia tiene un test esperándote',
    quizCardBody: 'Responde tres preguntas en la app, gana XP y mantén viva tu racha.',
    quizCardCta: 'Abrir en Daily History',
  },
  de: {
    openApp: 'App holen',
    stickyTitle: 'Lies die Geschichte von morgen zuerst',
    stickyBody: 'Quiz, Karte und Serie',
    stickyCta: 'Holen',
    stickyDismiss: 'Schließen',
    kbdHint: "Mit den Pfeiltasten zwischen den Tagen wechseln",
    quizCardTitle: 'Zu dieser Geschichte wartet ein Quiz',
    quizCardBody: 'Beantworte drei Fragen in der App, sammle XP und halte deine Serie am Leben.',
    quizCardCta: 'In Daily History öffnen',
  },
  fr: {
    openApp: "Obtenir l'app",
    stickyTitle: "Lisez l'histoire de demain en avant-première",
    stickyBody: 'Quiz, carte et série',
    stickyCta: 'Obtenir',
    stickyDismiss: 'Fermer',
    kbdHint: "Utilisez les flèches pour naviguer entre les jours",
    quizCardTitle: 'Un quiz vous attend sur cette histoire',
    quizCardBody: "Répondez à trois questions dans l'app, gagnez de l'XP et gardez votre série.",
    quizCardCta: 'Ouvrir dans Daily History',
  },
  ro: {
    openApp: 'Ia aplicația',
    stickyTitle: 'Citește prima povestea de mâine',
    stickyBody: 'Test, hartă și serie',
    stickyCta: 'Descarcă',
    stickyDismiss: 'Închide',
    kbdHint: "Folosește săgețile ca să treci de la o zi la alta",
    quizCardTitle: 'Povestea asta are un test care te așteaptă',
    quizCardBody: 'Răspunde la trei întrebări în aplicație, câștigi XP și îți ții seria.',
    quizCardCta: 'Deschide în Daily History',
  },
};

for (const lang of Object.keys(APP_STRINGS)) {
  Object.assign(STRINGS[lang], APP_STRINGS[lang]);
}

// The API's ECategory enum, spelled out per language. Used as a visible label and
// as the Article's articleSection, so it has to read naturally, not like an enum.
const CATEGORIES = {
  war_conflict:      { en: 'War & conflict',       es: 'Guerra y conflicto',      de: 'Krieg & Konflikt',        fr: 'Guerre et conflit',        ro: 'Război și conflict' },
  tech_innovation:   { en: 'Technology',           es: 'Tecnología',              de: 'Technik',                 fr: 'Technologie',              ro: 'Tehnologie' },
  science_discovery: { en: 'Science & discovery',  es: 'Ciencia y descubrimiento',de: 'Wissenschaft & Entdeckung',fr: 'Science et découverte',   ro: 'Știință și descoperire' },
  politics_state:    { en: 'Politics & state',     es: 'Política y Estado',       de: 'Politik & Staat',         fr: 'Politique et État',        ro: 'Politică și stat' },
  culture_arts:      { en: 'Culture & arts',       es: 'Cultura y arte',          de: 'Kultur & Kunst',          fr: 'Culture et arts',          ro: 'Cultură și artă' },
  natural_disaster:  { en: 'Natural disaster',     es: 'Desastre natural',        de: 'Naturkatastrophe',        fr: 'Catastrophe naturelle',    ro: 'Dezastru natural' },
  exploration:       { en: 'Exploration',          es: 'Exploración',             de: 'Entdeckungsreisen',       fr: 'Exploration',              ro: 'Explorare' },
  religion_phil:     { en: 'Religion & philosophy',es: 'Religión y filosofía',    de: 'Religion & Philosophie',  fr: 'Religion et philosophie',  ro: 'Religie și filosofie' },
  media:             { en: 'Media',                es: 'Medios',                  de: 'Medien',                  fr: 'Médias',                   ro: 'Media' },
  sport:             { en: 'Sport',                es: 'Deporte',                 de: 'Sport',                   fr: 'Sport',                    ro: 'Sport' },
  personalities:     { en: 'People',               es: 'Personajes',              de: 'Persönlichkeiten',        fr: 'Personnalités',            ro: 'Personalități' },
};

const INTL_LOCALE = { en: 'en-GB', es: 'es-ES', de: 'de-DE', fr: 'fr-FR', ro: 'ro-RO' };

function t(lang, key) {
  const table = STRINGS[lang];
  if (!table) throw new Error(`i18n: unknown language "${lang}"`);
  const value = table[key];
  if (value === undefined) throw new Error(`i18n: missing key "${key}" for language "${lang}"`);
  return value;
}

function categoryLabel(lang, category) {
  const row = CATEGORIES[category];
  // An unmapped category is a new enum value on the server. Returning null lets
  // the template omit the chip rather than print a raw enum at the reader.
  if (!row || !row[lang]) return null;
  return row[lang];
}

/** "23 July 1914" / "23 iulie 1914" — the historical date, spelled out. */
/** Year, month, day. A minus in front is before Christ, with the year people say: "-0043-08-19". */
function parts(isoDate) {
  const m = String(isoDate).match(/^(-?)(\d{1,6})-(\d{2})-(\d{2})/);
  return m ? { before: m[1] === '-', y: Number(m[2]), m: Number(m[3]), d: Number(m[4]) } : { before: false, y: 2000, m: 1, d: 1 };
}

const ERA = { en: 'BC', es: 'a. C.', de: 'v. Chr.', fr: 'av. J.-C.', ro: 'î.Hr.' };

function format(lang, isoDate, month) {
  const { before, y, m, d } = parts(isoDate);
  // Only the words come from Intl; a year below 100 would be read as 19xx, and it is written as it is said.
  const at = new Date(Date.UTC(2024, m - 1, d));
  at.setUTCFullYear(before || y < 100 ? 2000 : y, m - 1, d);
  const said = new Intl.DateTimeFormat(INTL_LOCALE[lang], { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' }).format(at);
  if (!before && y >= 100) return said;
  return said.replace('2000', `${y}${before ? ` ${ERA[lang]}` : ''}`);
}

/** "19 August 43 BC", "20 July 1969". */
function formatDate(lang, isoDate) {
  return format(lang, isoDate, 'long');
}

/** Short form for dense lists: "23 Jul 1914". */
function formatDateShort(lang, isoDate) {
  return format(lang, isoDate, 'short');
}

/** "December 20", "20 de diciembre": the date with no year, the way people search it. */
function formatDayMonth(lang, iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : INTL_LOCALE[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)));
}

/** "December", "diciembre": month is 1–12. */
function monthName(lang, month) {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(2024, month - 1, 1)));
}

module.exports = {
  formatDayMonth, monthName, t, categoryLabel, formatDate, formatDateShort, STRINGS, CATEGORIES, INTL_LOCALE };
