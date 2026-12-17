#!/usr/bin/env node
/**
 * patch-1928-propers.js
 *
 * Idempotent data patch for three 1928 BCP corrections:
 *
 *  1. Trinitytide: the "3rd / 2nd / Sunday next before Advent" weeks had been
 *     stored under trinity23 / trinity24 / trinity25, overwriting the real
 *     Trinity 23 and 24 lessons. This moves them to beforeAdvent3 / 2 / 1 and
 *     restores Trinity 23 and 24 from scripts/lectionary_source.txt. The
 *     matching appointed-psalm weeks (trinity25 / 26 / 27) are renamed to
 *     beforeAdvent3 / 2 / 1 as well.
 *
 *  2. Writes src/data/holyDayPropers.json: the "Psalms and Lessons for the
 *     Fixed Holy Days" (1928 BCP pp. xliv–xlv) and the dated "Special
 *     Occasions" (Independence Day, Thanksgiving Day; pp. xlii–xliii).
 *
 * In the source tables a lesson given with only a starting verse runs to the
 * end of the chapter. Here such a reference is written "Book ch:v-" and the
 * end verse is filled in from the KJV text (eng-kjv_vpl.txt). Psalm
 * references are completed the same way from psalms.json.
 *
 * Usage: node scripts/patch-1928-propers.js
 */
'use strict';
const fs   = require('fs');
const path = require('path');

const ROOT      = path.join(__dirname, '..');
const DATA      = path.join(ROOT, 'src', 'data');
const LECT_PATH = path.join(DATA, 'lectionary.json');
const PS_PATH   = path.join(DATA, 'appointedPsalms.json');
const OUT_PATH  = path.join(DATA, 'holyDayPropers.json');

// ── Chapter lengths from the KJV ─────────────────────────────────────────────
const BOOK_CODE = {
  'Genesis': 'GEN', 'Exodus': 'EXO', 'Leviticus': 'LEV', 'Deuteronomy': 'DEU',
  '1 Samuel': '1SA', '2 Samuel': '2SA', '1 Kings': '1KI', '2 Kings': '2KI',
  '1 Chronicles': '1CH', 'Job': 'JOB', 'Proverbs': 'PRO', 'Isaiah': 'ISA',
  'Jeremiah': 'JER', 'Ezekiel': 'EZE', 'Daniel': 'DAN', 'Haggai': 'HAG',
  'Zechariah': 'ZEC', 'Malachi': 'MAL', 'Matthew': 'MAT', 'Mark': 'MAR',
  'Luke': 'LUK', 'John': 'JOH', 'Acts': 'ACT', 'Romans': 'ROM',
  '1 Corinthians': '1CO', '2 Corinthians': '2CO', 'Galatians': 'GAL',
  'Ephesians': 'EPH', 'Philippians': 'PHI', 'Colossians': 'COL',
  '1 Thessalonians': '1TH', '1 Timothy': '1TI', '2 Timothy': '2TI',
  'Titus': 'TIT', 'Hebrews': 'HEB', '1 Peter': '1PE', '1 John': '1JO',
  'Jude': 'JUD', 'Revelation': 'REV', 'Wisdom': 'WIS', 'Sirach': 'SIR',
};
const chapterLen = {};
for (const line of fs.readFileSync(path.join(ROOT, 'eng-kjv_vpl.txt'), 'utf8').split('\n')) {
  const m = line.match(/^([A-Z0-9]+)\s+(\d+):(\d+)\s/);
  if (!m) continue;
  const k = `${m[1]} ${m[2]}`;
  chapterLen[k] = Math.max(chapterLen[k] || 0, parseInt(m[3], 10));
}
function lastVerse(book, ch) {
  const code = BOOK_CODE[book];
  if (!code) throw new Error(`No KJV code for book "${book}"`);
  const n = chapterLen[`${code} ${ch}`];
  if (!n) throw new Error(`No KJV chapter ${book} ${ch}`);
  return n;
}

/** Fill open-ended ranges ("ch:v-") in a lesson reference. */
function lesson(ref) {
  let book = null;
  return ref.split(';').map(part => {
    part = part.trim();
    const m = part.match(/^(.*?\D)\s+(\d+):(.+)$/) || part.match(/^(\d+):(.+)$/);
    if (!m) return part; // whole chapter
    let ch, spec;
    if (m.length === 4) { book = m[1].trim(); ch = m[2]; spec = m[3]; }
    else { ch = m[1]; spec = m[2]; }
    const filled = spec.split(',').map(r => {
      r = r.trim();
      return /^\d+-$/.test(r) ? `${r}${lastVerse(book, parseInt(ch, 10))}` : r;
    }).join(', ');
    return `${book} ${ch}:${filled}`;
  }).join('; ');
}

// ── Psalm lengths from psalms.json ───────────────────────────────────────────
const psalter = JSON.parse(fs.readFileSync(path.join(DATA, 'psalms.json'), 'utf8'));
const psalmLast = {};
for (const day of Object.values(psalter)) {
  for (const sess of ['morning', 'evening']) {
    const s = day[sess];
    if (!s) continue;
    s.refs.forEach((ref, i) => {
      const nums = [...(s.verses[i]?.text || '').matchAll(/^(\d+)\. /gm)].map(x => +x[1]);
      const base = String(ref).replace(/[a-e]$/, '');
      if (nums.length) psalmLast[base] = Math.max(psalmLast[base] || 0, ...nums);
    });
  }
}
function psalm(ref) {
  const m = ref.match(/^(\d+):(\d+)-$/);
  if (!m) return ref;
  const n = psalmLast[m[1]];
  if (!n) throw new Error(`No psalm text for ${m[1]}`);
  return `${m[1]}:${m[2]}-${n}`;
}

function office(psalms, first, second) {
  return { psalms: psalms.map(psalm), first: lesson(first), second: lesson(second) };
}

// ── 1. Holy-day propers ──────────────────────────────────────────────────────
// Alternatives ("when" conditions are evaluated in liturgicalCalendar.ts):
//   afterSeptuagesima, afterEaster, trinity1Week, beforeTrinity3,
//   afterTrinity3, trinitySundayWeek
const P = (o) => o;
const HOLY = {
  stAndrew: P({
    eve: office(['102:15-', '117'], 'Isaiah 49:1-6', '1 Corinthians 4:1-16'),
    mp:  office(['34'], 'Isaiah 55:1-5', 'John 1:35-42'),
    ep:  office(['96', '100'], 'Zechariah 8:20-', 'John 12:20-36'),
  }),
  stThomas: P({
    eve: office(['23', '121'], '2 Samuel 15:17-21', 'John 11:1-16'),
    mp:  office(['27'], 'Job 42:1-6', 'John 14:1-7'),
    ep:  office(['112', '113'], 'Isaiah 43:8-13', '1 Peter 1:3-9'),
  }),
  conversionOfStPaul: P({
    eve: office(['1', '19'], 'Sirach 39:1-10', 'Galatians 1:1-5, 11-24'),
    mp:  office(['66'], 'Isaiah 45:18-', '2 Corinthians 12:1-9'),
    ep:  office(['67', '138'], 'Jeremiah 1:4-10', 'Acts 26:1-23'),
    alternatives: [
      { office: 'eve', lesson: 'second', ref: 'Acts 22:1-21', when: 'afterSeptuagesima' },
    ],
  }),
  purification: P({
    eve: office(['113', '122'], 'Exodus 13:11-16', 'Hebrews 10:1-10'),
    mp:  office(['84'], '1 Samuel 1:21-', 'Galatians 4:1-7'),
    ep:  office(['48', '134'], 'Haggai 2:1-9', '1 John 3:1-8'),
    alternatives: [
      { office: 'mp', lesson: 'second', ref: 'Romans 8:14-21', when: 'afterSeptuagesima' },
    ],
  }),
  stMatthias: P({
    eve: office(['33'], '1 Samuel 16:1-13', '1 John 2:15-'),
    mp:  office(['15', '24'], '1 Samuel 2:27-35', 'Matthew 7:15-27'),
    ep:  office(['145'], '1 Samuel 12:1-5', 'Acts 20:17-35'),
  }),
  annunciation: P({
    eve: office(['111', '131'], 'Genesis 3:1-15', 'Romans 5:12-'),
    mp:  office(['8', '113'], 'Isaiah 52:7-10', 'Hebrews 2:5-'),
    ep:  office(['36:5-', '138'], '1 Samuel 2:1-10', 'Matthew 1:18-23'),
    alternatives: [
      { office: 'mp', lesson: 'second', ref: '1 John 4:7-14', when: 'afterEaster' },
    ],
  }),
  stMark: P({
    eve: office(['67', '96'], 'Sirach 51:13-22', 'Acts 12:25-; Acts 13:1-3'),
    mp:  office(['102:15-'], 'Isaiah 62:6-', 'Romans 15:4-13'),
    ep:  office(['19', '112'], 'Sirach 2:1-11', '2 Timothy 4:1-11, 16-18'),
  }),
  stPhilipAndStJames: P({
    eve: office(['119:33-48'], 'Proverbs 4:7-18', 'John 12:20-26'),
    mp:  office(['139'], 'Job 23:3-12', 'John 1:43-'),
    ep:  office(['27'], 'Isaiah 30:18-21', 'John 17:1-8'),
  }),
  stBarnabas: P({
    eve: office(['112', '146'], 'Sirach 31:3-11', 'Acts 4:32-'),
    mp:  office(['1', '15'], 'Job 29:11-16', 'Acts 9:26-31'),
    ep:  office(['97', '100'], 'Isaiah 42:5-12', 'Acts 14:8-'),
    alternatives: [
      { office: 'mp', lesson: 'second', ref: lesson('Luke 14:25-'), when: 'trinity1Week' },
      { office: 'ep', lesson: 'second', ref: 'Romans 10:1-15', when: 'afterTrinity3' },
    ],
  }),
  nativityOfStJohnBaptist: P({
    eve: office(['103'], 'Sirach 48:1-10', 'Luke 1:5-23'),
    mp:  office(['82', '98'], 'Malachi 3:1-6', 'Matthew 3'),
    ep:  office(['24', '96'], 'Malachi 4', 'Matthew 11:2-19'),
    alternatives: [
      { office: 'eve', lesson: 'second', ref: 'Matthew 21:23-27', when: 'trinitySundayWeek' },
    ],
  }),
  stPeter: P({
    eve: office(['118'], 'Ezekiel 3:4-11', 'Acts 4:8-20'),
    mp:  office(['22:23-', '67'], 'Ezekiel 2:1-7', 'Acts 11:1-18'),
    ep:  office(['23', '146'], 'Ezekiel 34:11-16', 'John 21:15-22'),
    alternatives: [
      { office: 'mp', lesson: 'second', ref: 'Acts 3', when: 'beforeTrinity3' },
    ],
  }),
  stJames: P({
    eve: office(['112', '113'], 'Exodus 3:1-15', 'Mark 1:14-20'),
    mp:  office(['34'], 'Jeremiah 45', '1 Peter 1:22-; 1 Peter 2:1-10'),
    ep:  office(['33'], 'Jeremiah 26:8-15', 'Matthew 10:16-32'),
  }),
  transfiguration: P({
    eve: office(['97', '99'], '1 Kings 19:1-12', '2 Corinthians 4:1-6'),
    mp:  office(['27'], 'Exodus 34:29-', '2 Corinthians 3'),
    ep:  office(['29', '93'], 'Exodus 24:12-', 'Philippians 3:13-'),
  }),
  stBartholomew: P({
    eve: office(['1', '15'], 'Deuteronomy 18:15-19', 'Luke 6:12-23'),
    mp:  office(['91'], 'Genesis 28:10-12, 16-17', 'John 1:43-'),
    ep:  office(['46', '102:15-'], 'Isaiah 66:1-2, 18-23', '1 Peter 5:1-11'),
  }),
  stMatthew: P({
    eve: office(['65', '117'], '1 Chronicles 29:9-17', 'Romans 10:1-15'),
    mp:  office(['119:1-16'], '1 Kings 19:15-16, 19-21', 'Matthew 19:16-'),
    ep:  office(['19', '112'], 'Job 28:12-', '1 Timothy 6:6-19'),
  }),
  stMichaelAndAllAngels: P({
    eve: office(['148', '150'], 'Daniel 12:1-3', 'Revelation 5'),
    mp:  office(['8', '91'], 'Job 38:1-7', 'Hebrews 1:13-; Hebrews 2:1-10'),
    ep:  office(['34'], '2 Kings 6:8-17', 'Acts 12:1-11'),
  }),
  stLuke: P({
    eve: office(['103'], 'Ezekiel 47:1-2, 6-8, 12', 'Luke 1:1-4'),
    mp:  office(['67', '96'], 'Isaiah 52:7-10', 'Acts 1:1-8'),
    ep:  office(['147'], 'Sirach 38:1-14', 'Colossians 4:2-'),
  }),
  stSimonAndStJude: P({
    eve: office(['66'], 'Isaiah 4:2-', 'Acts 1:6-14'),
    mp:  office(['118'], 'Isaiah 28:9-16', 'Ephesians 2:11-18'),
    ep:  office(['62', '121'], 'Deuteronomy 32:1-4', 'John 14:15-'),
  }),
  allSaints: P({
    eve: office(['97', '112'], 'Sirach 44:1-15', 'Hebrews 11:32-; Hebrews 12:1-2'),
    mp:  office(['1', '15'], 'Wisdom 3:1-9', 'Revelation 19:1-16'),
    ep:  office(['148', '150'], 'Wisdom 5:1-5, 14-16', 'Revelation 21:1-4, 22-; Revelation 22:1-5'),
  }),
  // Psalms and Lessons for Special Occasions (dated observances only).
  independenceDay: P({
    mp:  office(['18:1-20'], 'Isaiah 26:1-4, 7-8, 12', 'John 8:31-36'),
    ep:  office(['121', '122'], 'Deuteronomy 4:1-14', 'Galatians 4:26-; Galatians 5:1-1'),
  }),
  // The table gives two sets for Thanksgiving; the first set is used.
  thanksgivingDay: P({
    mp:  office(['65'], 'Deuteronomy 8:1-11, 17-20', '1 Thessalonians 5:12-23'),
    ep:  office(['147'], 'Isaiah 12', 'Philippians 4:4-7'),
  }),
};

fs.writeFileSync(OUT_PATH, JSON.stringify(HOLY, null, 2) + '\n', 'utf8');
console.log(`Wrote ${Object.keys(HOLY).length} entries to holyDayPropers.json`);

// ── 2. Trinity 23/24 and the Sundays before Advent ──────────────────────────
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Rebuild an object with some keys renamed, keeping key order. */
function renameKeys(obj, renames) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[renames[k] || k] = v;
  return out;
}
function weekRenames(map) {
  const r = {};
  for (const [from, to] of Object.entries(map)) for (const d of DAYS) r[from + d] = to + d;
  return r;
}

let lect = JSON.parse(fs.readFileSync(LECT_PATH, 'utf8'));
if (!lect.beforeAdvent1Sunday) {
  lect = renameKeys(lect, weekRenames({
    trinity23: 'beforeAdvent3', trinity24: 'beforeAdvent2', trinity25: 'beforeAdvent1',
  }));
  console.log('Renamed trinity23/24/25 → beforeAdvent3/2/1');
}

// From scripts/lectionary_source.txt, "TRINITY 23" and "TRINITY 24".
// [MP first, MP second, EP first, EP second] for Sunday … Saturday.
const TRINITY = {
  trinity23: [
    ['Jeremiah 29:1, 4-14', 'Titus 3:1-8', 'Ezekiel 33:30-33', '1 Corinthians 4:8-16'],
    ['Jeremiah 35:1-11', 'Colossians 1:1-17', 'Deuteronomy 6:1-9', 'Matthew 26:1-16'],
    ['Jeremiah 35:12-19', 'Colossians 1:18-; Colossians 2:1-5', 'Deuteronomy 6:10-16, 20-25', 'Matthew 26:17-30'],
    ['Jeremiah 36:1-8', 'Colossians 2:6-19', 'Deuteronomy 7:6-13', 'Matthew 26:31-46'],
    ['Jeremiah 36:11-19', 'Colossians 2:20-; Colossians 3:1-11', 'Deuteronomy 8:1-10', 'Matthew 26:47-56'],
    ['Jeremiah 36:20-26', 'Colossians 3:12-17', 'Deuteronomy 8:11-20', 'Matthew 26:57-75'],
    ['2 Kings 25:8-11, 22, 25-26', 'Colossians 3:18-; Colossians 4:1-6', 'Deuteronomy 9:7-17, 25-29', 'Matthew 27:1-10'],
  ],
  trinity24: [
    ['Malachi 3:13-; Malachi 4:1-3', 'Luke 10:17-24', 'Deuteronomy 33:1-3, 26-29', 'Jude 1:1-4, 17-25'],
    ['Leviticus 19:1-2, 9-18', 'Philippians 1:1-11', 'Deuteronomy 10:12-22', 'Matthew 27:11-26'],
    ['Leviticus 19:26-37', 'Philippians 1:12-26', 'Deuteronomy 13:1-11', 'Matthew 27:27-44'],
    ['Leviticus 20:1-8', 'Philippians 1:27-; Philippians 2:1-18', 'Deuteronomy 15:7-15', 'Matthew 27:45-56'],
    ['Leviticus 25:23-31', 'Philippians 2:19-30', 'Deuteronomy 17:14-20', 'Matthew 27:57-66'],
    ['Leviticus 26:1-13', 'Philippians 3', 'Deuteronomy 18:15-22', 'Matthew 28:1-10'],
    ['Leviticus 26:27-42', 'Philippians 4', 'Deuteronomy 19:11-21', 'Matthew 28:11-20'],
  ],
};
const restored = {};
for (const [week, rows] of Object.entries(TRINITY)) {
  rows.forEach(([mp1, mp2, ep1, ep2], i) => {
    restored[week + DAYS[i]] = {
      mp: { first: lesson(mp1), second: lesson(mp2) },
      ep: { first: lesson(ep1), second: lesson(ep2) },
    };
  });
}
// Place Trinity 23 and 24 just before the Sundays before Advent.
const ordered = {};
for (const [k, v] of Object.entries(lect)) {
  if (k in restored) continue;
  if (k === 'beforeAdvent3Sunday') Object.assign(ordered, restored);
  ordered[k] = v;
}
fs.writeFileSync(LECT_PATH, JSON.stringify(ordered, null, 2), 'utf8');
console.log('Restored trinity23 / trinity24 lessons');

// ── 3. Appointed psalms: trinity25/26/27 → beforeAdvent3/2/1 ────────────────
const ps = JSON.parse(fs.readFileSync(PS_PATH, 'utf8'));
if (!ps.beforeAdvent1Sunday) {
  const renamed = renameKeys(ps, weekRenames({
    trinity25: 'beforeAdvent3', trinity26: 'beforeAdvent2', trinity27: 'beforeAdvent1',
  }));
  fs.writeFileSync(PS_PATH, JSON.stringify(renamed, null, 2), 'utf8');
  console.log('Renamed appointed psalms trinity25/26/27 → beforeAdvent3/2/1');
}

// ── 4. Corrections from the 1945 Table of Psalms and Lessons ────────────────
// Checked page by page against the 1945 table (pp. x–xxix of the user's book).
// Open-ended psalm portions use the 1928 Psalter's verse counts: Ps 22 has 32
// verses, Ps 37 has 41, Ps 69 has 37 (one more than the KJV in each case).
{
  const PSALM_ENDS = { '22:23-31': '22:23-32', '37:26-40': '37:26-41', '69:30-36': '69:30-37' };
  const PSALM_FIX = {
    advent3Sunday:        { morning: ['22:23-32', '99'] },
    circumcisionThursday: { evening: ['29', '98'] },          // Jan 5: Epiphany Eve
    epiphanySaturday:     { morning: ['50'], evening: ['145'] }, // Jan 12
    epiphany6Sunday:      { evening: ['9'] },
    lent4Sunday:          { morning: ['147'], evening: ['116'] },
    easter2Monday:        { evening: ['48'] },
    easter5Wednesday:     { evening: ['99'] },
    easter5Friday:        { morning: ['15', '108:1-5'] },
    trinity5Thursday:     { evening: ['30', '31:1-6'] },
    trinity7Tuesday:      { morning: ['77'] },
    trinity9Thursday:     { evening: ['21:1-6', '24'] },
    trinity12Thursday:    { morning: ['137:1-6', '138'] },
    trinity18Saturday:    { evening: ['98'] },
    trinity20Thursday:    { morning: ['141:1-4', '142'] },
    sundayAfterChristmasSunday: { morning: ['145'], evening: ['68'] },
  };
  const LESSON_FIX = {
    epiphany6Sunday:            { mp: { first: 'Isaiah 2:6-19' } },
    septuagesimaSaturday:       { ep: { first: 'Amos 5:1-13' } },
    sexagesimaWednesday:        { mp: { second: 'Mark 8:27-38; Mark 9:1' } },
    quinquagesimaSaturday:      { mp: { first: 'Genesis 22:1-14, 19' } },
    lent1Monday:                { mp: { second: '1 Corinthians 3:1-17' } },
    sundayAfterAscensionSunday: { mp: { first: 'Isaiah 33:5, 17, 20-22' } },
    trinity4Tuesday:            { ep: { second: 'Acts 16:6-15' } },
    trinity5Sunday:             { mp: { first: 'Ecclesiastes 2:1-11, 18-23' } },
    trinity7Saturday:           { ep: { second: 'Acts 25:13-27' } },
    trinity8Wednesday:          { mp: { first: '1 Samuel 12:19-25' } },
    trinity17Sunday:            { ep: { second: 'Luke 13:10-17' } },
    trinity22Sunday:            { mp: { first: 'Sirach 27:30; Sirach 28:1-7' } },
  };
  // The First and Second Sundays after Christmas (1945 table, p. xii).
  const NEW_SUNDAYS = {
    sundayAfterChristmasSunday: {
      mp: { first: 'Isaiah 9:2-7', second: 'Luke 2:1-20' },
      ep: { first: 'Isaiah 63:7-16', second: '2 Peter 1:1-12' },
    },
    secondSundayAfterChristmasSunday: {
      mp: { first: 'Micah 4:1-5; Micah 5:2-4', second: 'Luke 2:21-32' },
      ep: { first: 'Proverbs 9:1-6, 10', second: '2 Corinthians 4:1-6' },
    },
  };
  const SECOND_SUNDAY_PSALMS = { morning: ['65', '121'], evening: ['111', '112'] };
  // Psalm-only leftovers that match no line of the table.
  const JUNK = [
    'sundayAfterChristmasMonday', 'sundayAfterChristmasTuesday',
    'sundayAfterChristmasWednesday', 'circumcisionFriday', 'circumcisionSaturday',
  ];

  const psIn = JSON.parse(fs.readFileSync(PS_PATH, 'utf8'));
  const psOut = {};
  for (const [k, v] of Object.entries(psIn)) {
    if (JUNK.includes(k) || k === 'secondSundayAfterChristmasSunday') continue;
    const e = {
      morning: v.morning.map(p => PSALM_ENDS[p] || p),
      evening: v.evening.map(p => PSALM_ENDS[p] || p),
    };
    psOut[k] = Object.assign(e, PSALM_FIX[k] || {});
    if (k === 'sundayAfterChristmasSunday') {
      psOut.secondSundayAfterChristmasSunday = SECOND_SUNDAY_PSALMS;
    }
  }
  fs.writeFileSync(PS_PATH, JSON.stringify(psOut, null, 2), 'utf8');

  const lIn = JSON.parse(fs.readFileSync(LECT_PATH, 'utf8'));
  const lOut = {};
  for (const [k, v] of Object.entries(lIn)) {
    if (k in NEW_SUNDAYS) continue;
    const fix = LESSON_FIX[k] || {};
    lOut[k] = {
      mp: Object.assign({}, v.mp, fix.mp || {}),
      ep: Object.assign({}, v.ep, fix.ep || {}),
    };
    if (k === 'christmasDayWednesday') Object.assign(lOut, NEW_SUNDAYS);
  }
  fs.writeFileSync(LECT_PATH, JSON.stringify(lOut, null, 2), 'utf8');
  console.log('Applied 1945 table corrections');
}
