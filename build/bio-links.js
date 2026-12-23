// Bio links for the social accounts: /go/<lang> (TikTok) and /go/ig-<lang> (Instagram).
// Each opens the right store straight away and records which account sent the visitor.
// Run `node build/bio-links.js` after changing this file.
const fs = require('fs');
const path = require('path');

const COPY = {
  en: ['One true story from history, every day.', 'Free. No account needed to start.', 'Get it on Google Play', 'Download on the App Store'],
  ro: ['O poveste adevărată din istorie, în fiecare zi.', 'Gratis. Poți începe fără cont.', 'Descarcă din Google Play', 'Descarcă din App Store'],
  de: ['Jeden Tag eine wahre Geschichte.', 'Kostenlos. Zum Start brauchst du kein Konto.', 'Bei Google Play laden', 'Im App Store laden'],
  es: ['Una historia real cada día.', 'Gratis. Empieza sin crear una cuenta.', 'Descargar en Google Play', 'Descargar en App Store'],
};
const PLAY = 'https://play.google.com/store/apps/details?id=com.rexinus.dailyhistorymobile';
const IOS = 'https://apps.apple.com/app/id6768552706';
const KEY = fs.readFileSync(path.join(__dirname, '../assets/site.js'), 'utf8').match(/POSTHOG_KEY = '([^']+)'/)[1];

const page = (lang, source, slug) => {
  const [title, sub, play, ios] = COPY[lang];
  const ref = encodeURIComponent(`utm_source=${source}&utm_medium=bio&utm_campaign=${slug}`);
  const playUrl = `${PLAY}&referrer=${ref}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Daily History</title>
<link rel="icon" href="/favicon.png">
<script>
(function () {
  var ua = navigator.userAgent;
  var os = /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) ? 'ios' : 'desktop';
  window.dhTrack = function (event, extra) {
    try {
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2);
      try { id = localStorage.getItem('dh_go_id') || id; localStorage.setItem('dh_go_id', id); } catch (e) {}
      var p = { utm_source: '${source}', utm_medium: 'bio', utm_campaign: '${slug}', page_language: '${lang}', device_platform: os, $process_person_profile: false };
      for (var k in extra) p[k] = extra[k];
      fetch('https://us.i.posthog.com/i/v0/e/', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ api_key: '${KEY}', event: event, distinct_id: id, properties: p }) }).catch(function () {});
    } catch (e) {}
  };
  dhTrack('bio_link_opened');
  var to = os === 'android' ? '${playUrl}' : os === 'ios' ? '${IOS}' : '/${lang === 'en' ? '' : lang + '/'}';
  // Give the request a moment to leave. replace() keeps "back" from bouncing here again.
  setTimeout(function () { location.replace(to); }, 120);
})();
</script>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0c0a0b;color:#f4efe7;font:17px/1.5 Georgia,serif;text-align:center}
main{padding:32px 24px;max-width:360px}
img{width:88px;height:88px;border-radius:20px}
h1{font-size:26px;line-height:1.25;font-weight:500;margin:22px 0 8px}
p{color:#a89f97;margin:0 0 26px;font-family:system-ui,sans-serif;font-size:15px}
a{display:block;padding:15px;margin:12px 0;border-radius:14px;background:#c9a24b;color:#0c0a0b;text-decoration:none;font:600 16px system-ui,sans-serif}
</style>
</head>
<body>
<main>
<img src="/logo-sm.jpg" alt="Daily History">
<h1>${title}</h1>
<p>${sub}</p>
<a href="${playUrl.replace(/&/g, '&amp;')}" onclick="dhTrack('store_click',{store:'android',placement:'bio'})">${play}</a>
<a href="${IOS}" onclick="dhTrack('store_click',{store:'ios',placement:'bio'})">${ios}</a>
</main>
</body>
</html>
`;
};

for (const lang of Object.keys(COPY)) {
  for (const [slug, source] of [[lang, 'tiktok'], [`ig-${lang}`, 'instagram']]) {
    const dir = path.join(__dirname, '../go', slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(lang, source, slug));
  }
}
