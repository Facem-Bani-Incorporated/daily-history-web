// build/lib/corrections.js — what the first generator got wrong, put right when a page is drawn.
//
// The snapshots in data/stories/ stay as they came. data/corrections.json is the app's own list
// (its data/words.json and data/texts.json): titles that were no title ("...", Czech for Romanian),
// a few famous stories told again, and the years before Christ, which the generator counted with a
// year 0 and sent without their minus ("43 BC" became the year 44).
'use strict';

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', '..', 'data', 'corrections.json');
const NONE = { titles: {}, texts: {}, hooks: {}, years: {} };
let list = null;

function corrections() {
  if (!list) {
    try { list = { ...NONE, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (err) {
      console.warn(`! corrections.json: ${err.message} — stories are shown as they came`);
      list = NONE;
    }
  }
  return list;
}

/** The article's own name: the one part of a story's address that never changes. */
const slug = (event) => String(event.sourceUrl || '').split('/').pop().replace(/ /g, '_');

/** -43 for 43 BC, or null when the year that came is right. */
function yearBefore(event, key) {
  const known = corrections().years[key];
  if (known) return known;
  const m = String(event.eventDate || '').match(/^(\d{1,4})-/);
  const y = m ? Number(m[1]) : 0;
  if (y < 2) return null;
  const text = `${(event.titleTranslations || {}).en || ''} ${(event.narrativeTranslations || {}).en || ''}`;
  return new RegExp(`\\b${y - 1}[\\s\\u00a0\\u202f]?BCE?\\b`).test(text) ? 1 - y : null;
}

function correctEvent(date, event) {
  const key = `${date}/${slug(event)}`;
  const { titles, texts, hooks } = corrections();
  const out = { ...event };
  if (titles[key]) out.titleTranslations = { ...event.titleTranslations, ...titles[key] };
  if (texts[key]) out.narrativeTranslations = { ...event.narrativeTranslations, ...texts[key] };
  if (hooks[key]) out.notificationBodyTranslations = { ...event.notificationBodyTranslations, ...hooks[key] };
  const before = yearBefore(event, key);
  // Written with the year people say: "-0043-08-19" is 19 August 43 BC.
  if (before) out.eventDate = `-${String(-before).padStart(4, '0')}${String(event.eventDate).match(/-\d{2}-\d{2}$/)[0]}`;
  return out;
}

/** A day with its corrections. A day that needs none comes back as it was. */
function correct(date, day) {
  if (!day || !Array.isArray(day.events)) return day;
  return { ...day, events: day.events.map((e) => correctEvent(date, e)) };
}

module.exports = { correct, yearBefore };
