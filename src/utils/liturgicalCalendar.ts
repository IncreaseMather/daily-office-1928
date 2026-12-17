export type LiturgicalSeason =
  | 'Advent'
  | 'Christmas'
  | 'Epiphany'
  | 'Pre-Lent'
  | 'Lent'
  | 'Easter'
  | 'Ascensiontide'
  | 'Whitsuntide'
  | 'Trinity';

/** Gregorian calendar Easter date calculation (Anonymous Gregorian algorithm). */
function getEaster(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** First Sunday of Advent: the Sunday nearest to November 30. */
function getAdventStart(year: number): Date {
  const nov30 = new Date(year, 10, 30);
  const dow = nov30.getDay();
  const offset = dow <= 3 ? -dow : 7 - dow;
  return new Date(year, 10, 30 + offset);
}

/** Shared helper: integer days offset from Easter Sunday for a given date. */
function daysFromEasterFor(date: Date): number {
  const year = date.getFullYear();
  const dateOnly = new Date(year, date.getMonth(), date.getDate());
  return Math.round((dateOnly.getTime() - getEaster(year).getTime()) / 86400000);
}

/** Integer days from Easter Sunday of the date's own year (negative before Easter). */
export function daysFromEaster(date: Date): number {
  return daysFromEasterFor(date);
}

// ─── Holy day detectors ────────────────────────────────────────────────────

export function isEasterDay(date: Date): boolean {
  return daysFromEasterFor(date) === 0;
}
export function isAshWednesday(date: Date): boolean {
  return daysFromEasterFor(date) === -46;
}
export function isGoodFriday(date: Date): boolean {
  return daysFromEasterFor(date) === -2;
}
/** Ascension Day falls on the 40th day of Easter (Thursday). */
export function isAscensionDay(date: Date): boolean {
  return daysFromEasterFor(date) === 39;
}
/** Whitsunday / Pentecost: the 50th day of Easter. */
export function isWhitsunday(date: Date): boolean {
  return daysFromEasterFor(date) === 49;
}
/** Trinity Sunday: the Sunday after Whitsunday (56th day from Easter). */
export function isTrinitySunday(date: Date): boolean {
  return daysFromEasterFor(date) === 56;
}
export function isChristmasDay(date: Date): boolean {
  return date.getMonth() === 11 && date.getDate() === 25;
}
/** Returns true for Ascension Day through the day before Whitsunday (dfe 39–48). */
export function isAscensiontide(date: Date): boolean {
  const d = daysFromEasterFor(date);
  return d >= 39 && d <= 48;
}
/** Returns true for Whitsunday through the Saturday after (dfe 49–55). */
export function isWhitsuntide(date: Date): boolean {
  const d = daysFromEasterFor(date);
  return d >= 49 && d <= 55;
}
/** Returns true for US Thanksgiving Day (4th Thursday of November). */
export function isThanksgivingDay(date: Date): boolean {
  if (date.getMonth() !== 10) return false;
  return date.getDate() === getThanksgivingDay(date.getFullYear()).getDate();
}
/** Any Sunday that falls within the Lent season. */
export function isLentSunday(date: Date): boolean {
  const d = daysFromEasterFor(date);
  return d >= -46 && d <= -1 && date.getDay() === 0;
}

// ─── Canticle appointment helpers ─────────────────────────────────────────

/**
 * The Easter Anthems (Pascha nostrum) replace the Venite on Easter Day, and
 * "may be said throughout the Octave" (1928 American BCP, Easter Day rubric):
 * Easter Day through Low Sunday.
 */
export function useEasterAnthems(date: Date): boolean {
  const d = daysFromEasterFor(date);
  return d >= 0 && d <= 7;
}

/**
 * The Venite is traditionally omitted on Ash Wednesday and Good Friday,
 * when the office takes a more penitential or Passion form.
 */
export function omitVenite(date: Date): boolean {
  return isAshWednesday(date) || isGoodFriday(date);
}

/**
 * The Benedictus es (Song of the Three Young Men) replaces the Te Deum
 * on Sundays in Lent and on Christmas Day.
 * 1928 American BCP, Morning Prayer rubric after the First Lesson.
 */
export function useBenedictusEs(date: Date): boolean {
  return isChristmasDay(date) || isLentSunday(date);
}

// ─── Seasonal invitatory antiphon for the Venite ──────────────────────────

/**
 * Returns the appointed seasonal invitatory antiphon to precede the Venite,
 * or null if no special antiphon is appointed.
 * Antiphons follow the tradition of the 1928 American BCP and its sources.
 */
export function getVeniteInvitatory(date: Date): string | null {
  const d = daysFromEasterFor(date);
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Trinity Sunday (dfe 56)
  if (isTrinitySunday(date)) {
    return 'Father, Son, and Holy Ghost, one God; * O come, let us adore him.';
  }
  // Whitsunday and six days after (dfe 49–55)
  if (d >= 49 && d <= 55) {
    return 'Alleluia. The Spirit of the Lord filleth the world; * O come, let us adore him. Alleluia.';
  }
  // Ascension Day through Whitsunday Eve (dfe 39–48)
  if (d >= 39 && d <= 48) {
    return 'Alleluia. Christ the Lord ascendeth into heaven; * O come, let us adore him. Alleluia.';
  }
  // Monday in Easter Week through Ascension Eve (dfe 1–38)
  if (d >= 1 && d <= 38) {
    return 'Alleluia. The Lord is risen indeed; * O come, let us adore him. Alleluia.';
  }
  // Christmas Day and until Epiphany (Dec 25 – Jan 5)
  if ((month === 12 && day === 25) || (month === 12 && day > 25) || (month === 1 && day <= 5)) {
    return 'Alleluia. Unto us a child is born; * O come, let us adore him. Alleluia.';
  }
  // The Epiphany and seven days after (Jan 6–13)
  if (month === 1 && day >= 6 && day <= 13) {
    return 'The Lord hath manifested forth his glory; * O come, let us adore him.';
  }
  // The Transfiguration (Aug 6)
  if (month === 8 && day === 6) {
    return 'The Lord hath manifested forth his glory; * O come, let us adore him.';
  }
  // The Purification (Feb 2) and The Annunciation (Mar 25)
  if ((month === 2 && day === 2) || (month === 3 && day === 25)) {
    return 'The Word was made flesh, and dwelt among us; * O come, let us adore him.';
  }

  const season = getLiturgicalSeason(date);
  // Sundays in Advent
  if (season === 'Advent') {
    return 'Our King and Saviour draweth nigh; * O come, let us adore him.';
  }

  return null;
}

// ─── Season calculator ─────────────────────────────────────────────────────

/**
 * Returns the liturgical season for the given date, based on the
 * traditional 1928 BCP / pre-Vatican-II Anglican calendar.
 *
 * Season boundaries:
 *   Advent       — Sunday nearest Nov 30 through Dec 24
 *   Christmas    — Dec 25 through Jan 5
 *   Epiphany     — Jan 6 through Septuagesima Eve (Easter–64)
 *   Pre-Lent     — Septuagesima Sun (Easter–63) through Shrove Tue (Easter–47)
 *   Lent         — Ash Wednesday (Easter–46) through Holy Saturday (Easter–1)
 *   Easter       — Easter Day through Saturday before Whit Sunday (Easter+48)
 *   Whitsuntide  — Whit Sunday (Easter+49) through Saturday (Easter+55)
 *   Trinity      — Trinity Sunday (Easter+56) through Advent
 */
export function getLiturgicalSeason(date: Date = new Date()): LiturgicalSeason {
  const year = date.getFullYear();
  const dateOnly = new Date(year, date.getMonth(), date.getDate());
  const ts = dateOnly.getTime();
  const DAY = 86400000;

  const easter = getEaster(year);
  const easterTs = easter.getTime();
  const dfe = Math.round((ts - easterTs) / DAY);

  // Easter season: Easter Day → Saturday before Ascension
  if (dfe >= 0 && dfe <= 38) return 'Easter';

  // Ascensiontide: Ascension Day → Saturday before Whitsunday
  if (dfe >= 39 && dfe <= 48) return 'Ascensiontide';

  // Whitsuntide: Whit Sunday → Saturday after
  if (dfe >= 49 && dfe <= 55) return 'Whitsuntide';

  // Pre-Lent: Septuagesima Sun → Shrove Tuesday
  if (dfe >= -63 && dfe <= -47) return 'Pre-Lent';

  // Lent: Ash Wednesday → Holy Saturday
  if (dfe >= -46 && dfe <= -1) return 'Lent';

  // Epiphany: Jan 6 → Septuagesima Eve
  const epiphanyTs = new Date(year, 0, 6).getTime();
  if (dfe < -63 && ts >= epiphanyTs) return 'Epiphany';

  // Christmas: Dec 25 → Jan 5
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month === 12 && day >= 25) return 'Christmas';
  if (month === 1 && day <= 5) return 'Christmas';

  // Advent: Sunday nearest Nov 30 → Dec 24
  const adventStart = getAdventStart(year);
  const dec24 = new Date(year, 11, 24).getTime();
  if (ts >= adventStart.getTime() && ts <= dec24) return 'Advent';

  // Trinity: Whitsunday+1 through Advent
  if (dfe > 49 && ts < adventStart.getTime()) return 'Trinity';

  return 'Trinity';
}

/** Returns true when the Gloria Patri should be sung (omitted in Advent, Pre-Lent, and Lent). */
export function showGloriaPatri(season: LiturgicalSeason): boolean {
  return season !== 'Advent' && season !== 'Lent' && season !== 'Pre-Lent';
}

/** Returns the traditional Anglican display label for a liturgical season. */
export function getSeasonDisplayLabel(season: LiturgicalSeason): string {
  const labels: Record<LiturgicalSeason, string> = {
    Advent:        'Advent',
    Christmas:     'Christmastide',
    Epiphany:      'Epiphanytide',
    'Pre-Lent':    'Pre-Lent',
    Lent:          'Lent',
    Easter:        'Eastertide',
    Ascensiontide: 'Ascensiontide',
    Whitsuntide:   'Whitsuntide',
    Trinity:       'Trinitytide',
  };
  return labels[season];
}

// ─── Sunday display names ──────────────────────────────────────────────────

const _ORDINALS = [
  '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
  '11th', '12th', '13th', '14th', '15th', '16th', '17th', '18th', '19th', '20th',
  '21st', '22nd', '23rd', '24th', '25th', '26th', '27th',
] as const;

/**
 * Returns the proper liturgical name for a Sunday (or principal feast falling
 * on a Sunday), following 1928 BCP conventions.  Principal feasts take
 * precedence over numbered Sunday labels.  Returns null for non-Sundays.
 */
export function getSundayDisplayName(date: Date): string | null {
  if (date.getDay() !== 0) return null;

  const dfe    = daysFromEasterFor(date);
  const month  = date.getMonth() + 1;
  const day    = date.getDate();
  const year   = date.getFullYear();
  const MS_WEEK = 7 * 86400000;

  // ── Moveable principal feasts (supersede numbered labels) ─────────────────
  if (dfe === -7)  return 'Palm Sunday';
  if (dfe ===  0)  return 'Easter Day';
  if (dfe === 49)  return 'Whitsunday';
  if (dfe === 56)  return 'Trinity Sunday';

  // ── Fixed principal feasts that can fall on a Sunday (supersede numbered labels)
  if (month === 1  && day ===  6) return 'The Epiphany';
  if (month === 6  && day === 24) return 'The Nativity of Saint John the Baptist';
  if (month === 6  && day === 29) return 'Saint Peter the Apostle';
  if (month === 9  && day === 29) return 'Saint Michael and All Angels';
  if (month === 11 && day ===  1) return "All Saints' Day";
  if (month === 12 && day === 25) return 'Christmas Day';

  // ── Pre-Lent Sundays ─────────────────────────────────────────────────────
  if (dfe === -63) return 'Septuagesima';
  if (dfe === -56) return 'Sexagesima';
  if (dfe === -49) return 'Quinquagesima';

  // ── Lent ──────────────────────────────────────────────────────────────────
  if (dfe === -42) return '1st Sunday in Lent';
  if (dfe === -35) return '2nd Sunday in Lent';
  if (dfe === -28) return '3rd Sunday in Lent';
  if (dfe === -21) return '4th Sunday in Lent';
  if (dfe === -14) return '5th Sunday in Lent';

  // ── Eastertide ────────────────────────────────────────────────────────────
  if (dfe ===  7)  return 'Low Sunday';
  if (dfe === 14)  return '2nd Sunday after Easter';
  if (dfe === 21)  return '3rd Sunday after Easter';
  if (dfe === 28)  return '4th Sunday after Easter';
  if (dfe === 35)  return '5th Sunday after Easter';
  if (dfe === 42)  return 'Sunday after Ascension';

  // ── Advent Sundays ────────────────────────────────────────────────────────
  for (const y of [year, year - 1]) {
    const adventStart = getAdventStart(y);
    const n = Math.round((date.getTime() - adventStart.getTime()) / MS_WEEK);
    if (n >= 0 && n <= 3) return `${_ORDINALS[n]} Sunday in Advent`;
  }

  // ── Sundays after Christmas (Dec 26 – Jan 5) ──────────────────────────────
  if ((month === 12 && day >= 26) || (month === 1 && day <= 5)) {
    const xmasYear = month === 1 ? year - 1 : year;
    const dec26    = new Date(xmasYear, 11, 26);
    const dec26dow = dec26.getDay();
    const firstSun = new Date(xmasYear, 11, 26 + (dec26dow === 0 ? 0 : 7 - dec26dow));
    return date.getTime() === firstSun.getTime()
      ? '1st Sunday after Christmas'
      : '2nd Sunday after Christmas';
  }

  // ── Sundays after Epiphany ────────────────────────────────────────────────
  if (dfe < -63) {
    const jan6    = new Date(year, 0, 6);
    const jan6dow = jan6.getDay();
    const daysToFirst = jan6dow === 0 ? 7 : 7 - jan6dow;
    const epiphany1   = new Date(year, 0, 6 + daysToFirst);
    const n   = Math.round((date.getTime() - epiphany1.getTime()) / MS_WEEK) + 1;
    const idx = Math.min(Math.max(n, 1), 6) - 1;
    return `${_ORDINALS[idx]} Sunday after the Epiphany`;
  }

  // ── Sundays after Trinity ─────────────────────────────────────────────────
  if (dfe >= 63) {
    const n   = Math.round((dfe - 56) / 7);
    const idx = Math.min(Math.max(n, 1), 27) - 1;
    return `${_ORDINALS[idx]} Sunday after Trinity`;
  }

  return null;
}

// ─── Proper collect helpers ────────────────────────────────────────────────

export type ProperCollectKey =
  // Advent
  | 'advent1' | 'advent2' | 'advent3' | 'advent4'
  // Christmas
  | 'christmasDay' | 'sundayAfterChristmas' | 'secondSundayAfterChristmas'
  | 'circumcision'
  // Epiphany
  | 'epiphany' | 'epiphany1' | 'epiphany2' | 'epiphany3' | 'epiphany4' | 'epiphany5' | 'epiphany6'
  // Pre-Lent
  | 'septuagesima' | 'sexagesima' | 'quinquagesima'
  // Lent & Holy Week
  | 'ashWednesday' | 'lent1' | 'lent2' | 'lent3' | 'lent4' | 'lent5'
  | 'palmSunday' | 'holyMonday' | 'holyTuesday' | 'holyWednesday'
  | 'maundyThursday' | 'goodFriday' | 'goodFriday2' | 'goodFriday3' | 'holySaturday'
  // Easter & Ascension
  | 'easterDay' | 'easter1' | 'easter2' | 'easter3' | 'easter4' | 'easter5'
  | 'rogationDays'
  | 'ascensionDay' | 'sundayAfterAscension'
  | 'whitMonday' | 'whitTuesday' | 'emberDays'
  | 'whitsunday' | 'trinitySunday'
  // Sundays after Trinity
  | 'trinity1'  | 'trinity2'  | 'trinity3'  | 'trinity4'  | 'trinity5'
  | 'trinity6'  | 'trinity7'  | 'trinity8'  | 'trinity9'  | 'trinity10'
  | 'trinity11' | 'trinity12' | 'trinity13' | 'trinity14' | 'trinity15'
  | 'trinity16' | 'trinity17' | 'trinity18' | 'trinity19' | 'trinity20'
  | 'trinity21' | 'trinity22' | 'trinity23' | 'trinity24' | 'trinity25'
  // Saints' Days & National Observances
  | 'stAndrew' | 'stThomas' | 'stStephen' | 'stJohnEvangelist' | 'holyInnocents'
  | 'conversionOfStPaul' | 'purification' | 'stMatthias' | 'annunciation'
  | 'stMark' | 'stPhilipAndStJames' | 'stBarnabas' | 'nativityOfStJohnBaptist'
  | 'stPeter' | 'stJames' | 'transfiguration' | 'stBartholomew' | 'stMatthew'
  | 'stMichaelAndAllAngels' | 'stLuke' | 'stSimonAndStJude' | 'allSaints'
  | 'independenceDay' | 'thanksgivingDay';

// ─── Fixed feast collect key lookup ────────────────────────────────────────

const FIXED_FEAST_COLLECT_KEYS: Record<string, ProperCollectKey> = {
  '1-1':   'circumcision',
  '1-6':   'epiphany',
  '1-25':  'conversionOfStPaul',
  '2-2':   'purification',
  '2-24':  'stMatthias',
  '3-25':  'annunciation',
  '4-25':  'stMark',
  '5-1':   'stPhilipAndStJames',
  '6-11':  'stBarnabas',
  '6-24':  'nativityOfStJohnBaptist',
  '6-29':  'stPeter',
  '7-4':   'independenceDay',
  '7-25':  'stJames',
  '8-6':   'transfiguration',
  '8-24':  'stBartholomew',
  '9-21':  'stMatthew',
  '9-29':  'stMichaelAndAllAngels',
  '10-18': 'stLuke',
  '10-28': 'stSimonAndStJude',
  '11-1':  'allSaints',
  '11-30': 'stAndrew',
  '12-21': 'stThomas',
  '12-25': 'christmasDay',
  '12-26': 'stStephen',
  '12-27': 'stJohnEvangelist',
  '12-28': 'holyInnocents',
};

const DAY_MS  = 86400000;
const WEEK_MS = 7 * DAY_MS;

function _addDays(date: Date, n: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}
function _monthDay(date: Date): string {
  return `${date.getMonth() + 1}-${date.getDate()}`;
}
function _prevSunday(date: Date): Date {
  return _addDays(date, -date.getDay());
}

// ─── Trinitytide ───────────────────────────────────────────────────────────

/** The number of Sundays after Trinity in the given year (22–27). */
export function sundaysAfterTrinity(year: number): number {
  const trinity = _addDays(getEaster(year), 56);
  return Math.round((getAdventStart(year).getTime() - trinity.getTime()) / WEEK_MS) - 1;
}

/**
 * The collect for the nth Sunday after Trinity, following the 1928 rubric after
 * the Twenty-fourth Sunday after Trinity: "If in any year there be twenty-six
 * Sundays after Trinity, the service for the Sixth Sunday after the Epiphany
 * shall be used on the Twenty-fifth Sunday. If there be twenty-seven, the
 * service for the Sixth Sunday after the Epiphany shall be used on the
 * Twenty-sixth, and the service for the Fifth Sunday after the Epiphany on the
 * Twenty-fifth. If there be fewer than twenty-five Sundays, the overplus shall
 * be omitted."
 */
function _trinitySundayCollect(n: number, total: number): ProperCollectKey {
  if (n <= 24) return `trinity${n}` as ProperCollectKey;
  if (n === total) return 'trinity25';
  if (total === 26) return 'epiphany6';
  return n === 25 ? 'epiphany5' : 'epiphany6'; // 27 Sundays
}

/**
 * The lectionary week for the kth Sunday after Trinity. The "Sunday next
 * before Advent" week always falls on the last Sunday. The "Second" and
 * "Third Sunday before Advent" weeks fill in only when there are 26 or 27
 * Sundays after Trinity. In shorter years the highest-numbered Trinity weeks
 * are dropped.
 */
function _trinityLessonWeek(k: number, total: number): string {
  if (k >= total) return 'beforeAdvent1';
  if (total === 27 && k === 25) return 'beforeAdvent3';
  if (total >= 26 && k === total - 1) return 'beforeAdvent2';
  return `trinity${Math.min(k, 24)}`;
}

// ─── Sunday collect key helper ─────────────────────────────────────────────

/**
 * Given a date that is a Sunday, returns the seasonal Sunday collect key,
 * ignoring any fixed feast that falls on it.
 */
function getSundayCollectKey(sunday: Date): ProperCollectKey | null {
  const dfe  = daysFromEasterFor(sunday);
  const month = sunday.getMonth() + 1;
  const day   = sunday.getDate();
  const year  = sunday.getFullYear();

  // Pre-Lent Sundays
  if (dfe === -63) return 'septuagesima';
  if (dfe === -56) return 'sexagesima';
  if (dfe === -49) return 'quinquagesima';

  // Lent Sundays
  if (dfe === -42) return 'lent1';
  if (dfe === -35) return 'lent2';
  if (dfe === -28) return 'lent3';
  if (dfe === -21) return 'lent4';
  if (dfe === -14) return 'lent5';
  if (dfe === -7)  return 'palmSunday';

  // Easter Day, Sundays after Easter (dfe 7–35) and Sunday after Ascension (dfe 42)
  if (dfe ===  0) return 'easterDay';
  if (dfe ===  7) return 'easter1';
  if (dfe === 14) return 'easter2';
  if (dfe === 21) return 'easter3';
  if (dfe === 28) return 'easter4';
  if (dfe === 35) return 'easter5';
  if (dfe === 42) return 'sundayAfterAscension';
  if (dfe === 49) return 'whitsunday';
  if (dfe === 56) return 'trinitySunday';

  // ── Advent (must be checked before Trinity to handle late-Nov Advent 1) ──
  for (const y of [year, year - 1]) {
    const adventStart = getAdventStart(y);
    const n = Math.round((sunday.getTime() - adventStart.getTime()) / WEEK_MS);
    if (n >= 0 && n <= 3) return `advent${n + 1}` as ProperCollectKey;
  }

  // ── Christmas & Epiphany season ──────────────────────────────────────────
  if (month === 12 && day === 25) return 'christmasDay';

  // First Sunday on or after Dec 26 = Sunday after Christmas; a second one
  // before Jan 6 = Second Sunday after Christmas.
  if ((month === 12 && day >= 26) || (month === 1 && day <= 5)) {
    const xmasYear = month === 1 ? year - 1 : year;
    const dec26 = new Date(xmasYear, 11, 26);
    const firstSun = _addDays(dec26, (7 - dec26.getDay()) % 7);
    return sunday.getTime() === firstSun.getTime() ? 'sundayAfterChristmas' : 'secondSundayAfterChristmas';
  }

  // Epiphany (Jan 6 falling on a Sunday — feast takes priority as Sunday collect too)
  if (month === 1 && day === 6) return 'epiphany';

  // Sundays after Epiphany (Jan 7 onward, before Septuagesima)
  if (dfe < -63) {
    const jan6 = new Date(year, 0, 6);
    const jan6dow = jan6.getDay();
    // First Sunday strictly after Jan 6
    const daysToEpiphany1 = jan6dow === 0 ? 7 : 7 - jan6dow;
    const epiphany1 = new Date(year, 0, 6 + daysToEpiphany1);
    const n = Math.round((sunday.getTime() - epiphany1.getTime()) / WEEK_MS) + 1;
    if (n >= 1 && n <= 6) return `epiphany${n}` as ProperCollectKey;
    if (n > 6) return 'epiphany6'; // reuse 6th for extras
  }

  // ── Sundays after Trinity (Advent already checked above) ─────────────────
  if (dfe >= 63) {
    const n = Math.round((dfe - 56) / 7); // 1 = Trinity 1, 2 = Trinity 2, …
    return _trinitySundayCollect(n, sundaysAfterTrinity(year));
  }

  return null;
}

// ─── Privileged days and transferred holy days ─────────────────────────────

/**
 * Days whose own service displaces a fixed holy day falling on them: Ash
 * Wednesday, Holy Week, Easter Day through Low Sunday, Ascension Day,
 * Whitsunday with its Monday and Tuesday, and Trinity Sunday. The holy day is
 * then kept on the first free weekday after (see getTransferredHolyDays).
 */
export function isPrivilegedDay(date: Date): boolean {
  const d = daysFromEasterFor(date);
  return d === -46 || (d >= -7 && d <= 7) || d === 39 || d === 49 || d === 50 || d === 51 || d === 56;
}

interface TransferredHolyDay { key: ProperCollectKey; originalMonthDay: string }
const _transferCache = new Map<number, Map<string, TransferredHolyDay>>();

/**
 * Holy days displaced by a privileged day in the given year, keyed by the
 * month-day they are kept on instead: the first following day that is not a
 * Sunday, not privileged, and not already a holy day.
 */
function getTransferredHolyDays(year: number): Map<string, TransferredHolyDay> {
  const cached = _transferCache.get(year);
  if (cached) return cached;
  const result = new Map<string, TransferredHolyDay>();
  const isHolyDay = (md: string) => md in FIXED_FEAST_COLLECT_KEYS;
  const displaced = Object.entries(FIXED_FEAST_COLLECT_KEYS)
    .filter(([md]) => isHolyDay(md))
    .map(([md, key]) => {
      const [m, d] = md.split('-').map(Number);
      return { md, key, date: new Date(year, m - 1, d) };
    })
    .filter(f => isPrivilegedDay(f.date))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  for (const f of displaced) {
    let t = _addDays(f.date, 1);
    while (t.getDay() === 0 || isPrivilegedDay(t) || isHolyDay(_monthDay(t)) || result.has(_monthDay(t))) {
      t = _addDays(t, 1);
    }
    result.set(_monthDay(t), { key: f.key, originalMonthDay: f.md });
  }
  _transferCache.set(year, result);
  return result;
}

export interface ObservedHolyDay {
  key: ProperCollectKey;
  /** Month-day of the feast in the calendar (differs from the date when transferred). */
  monthDay: string;
  transferred: boolean;
}

/**
 * The fixed holy day or national observance kept on this date, if any:
 * a fixed feast not displaced by a privileged day, a feast transferred to
 * this date, or Thanksgiving Day.
 */
export function getObservedHolyDay(date: Date): ObservedHolyDay | null {
  if (isPrivilegedDay(date)) return null;
  const md = _monthDay(date);
  const moved = getTransferredHolyDays(date.getFullYear()).get(md);
  if (moved) return { key: moved.key, monthDay: moved.originalMonthDay, transferred: true };
  const key = FIXED_FEAST_COLLECT_KEYS[md];
  if (key) return { key, monthDay: md, transferred: false };
  if (isThanksgivingDay(date)) return { key: 'thanksgivingDay', monthDay: md, transferred: false };
  return null;
}

// ─── Collects of the day ───────────────────────────────────────────────────

export interface CollectEntry {
  key: ProperCollectKey;
  /** Rubric to show before a collect that is said beyond its own day. */
  rubric?: string;
}

const COLLECT_RUBRICS = {
  advent1:   'The Collect for the First Sunday in Advent, which is to be repeated every day, with the other Collects in Advent, until Christmas Day.',
  christmas: 'The Collect for Christmas Day, which is to be said daily throughout the Octave.',
  epiphany:  'The Collect for the Epiphany, which is to be said daily throughout the Octave.',
  lent:      'The Collect for Ash Wednesday, which is to be said every day in Lent, after the Collect appointed for the day, until Palm Sunday.',
  palm:      'The Collect for the Sunday next before Easter, which is to be said every day, after the Collect appointed for the day, until Good Friday.',
  ascension: 'The Collect for Ascension Day, which is to be said daily throughout the Octave.',
  allSaints: "The Collect for All Saints' Day, which is to be said daily throughout the Octave.",
} as const;

/** Collects whose text is the same, so only one of them is said. */
const SAME_COLLECT: Partial<Record<ProperCollectKey, ProperCollectKey>> = {
  sundayAfterChristmas: 'christmasDay',
};

function _isEmberDay(date: Date): boolean {
  const dfe = daysFromEasterFor(date);
  if (dfe === -39 || dfe === -37 || dfe === -36) return true; // Lent
  if (dfe === 52 || dfe === 54 || dfe === 55) return true;    // Whitsun week
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const year = date.getFullYear();
  for (const [m, after] of [[9, 14], [12, 13]] as const) {
    if (month !== m) continue;
    for (const dow of [3, 5, 6]) {
      if (day === nextDayOfWeekAfter(year, m, after, dow).getDate()) return true;
    }
  }
  return false;
}

/** True from Advent Sunday through Christmas Eve. */
function _isInAdvent(date: Date): boolean {
  const year = date.getFullYear();
  const t = new Date(year, date.getMonth(), date.getDate()).getTime();
  return t >= getAdventStart(year).getTime() && t <= new Date(year, 11, 24).getTime();
}

/** The collects for a privileged day, or null. */
function _privilegedCollects(date: Date): CollectEntry[] | null {
  const dfe = daysFromEasterFor(date);
  switch (dfe) {
    case -46: return [{ key: 'ashWednesday' }];
    case -7:  return [{ key: 'palmSunday' }];
    case -6:  return [{ key: 'holyMonday' },     { key: 'palmSunday', rubric: COLLECT_RUBRICS.palm }];
    case -5:  return [{ key: 'holyTuesday' },    { key: 'palmSunday', rubric: COLLECT_RUBRICS.palm }];
    case -4:  return [{ key: 'holyWednesday' },  { key: 'palmSunday', rubric: COLLECT_RUBRICS.palm }];
    case -3:  return [{ key: 'maundyThursday' }, { key: 'palmSunday', rubric: COLLECT_RUBRICS.palm }];
    case -2:  return [{ key: 'goodFriday' }, { key: 'goodFriday2' }, { key: 'goodFriday3' }];
    case -1:  return [{ key: 'holySaturday' }];
    case 7:   return [{ key: 'easter1' }];
    case 39:  return [{ key: 'ascensionDay' }];
    case 49:  return [{ key: 'whitsunday' }];
    case 50:  return [{ key: 'whitMonday' }];
    case 51:  return [{ key: 'whitTuesday' }];
    case 56:  return [{ key: 'trinitySunday' }];
  }
  // "This Collect is to be said daily throughout Easter Week."
  if (dfe >= 0 && dfe <= 6) return [{ key: 'easterDay' }];
  return null;
}

/**
 * The Collect of the Day for an ordinary (non-privileged) date, ignoring any
 * holy day: a Sunday's own collect, or on a weekday the collect that serves
 * from the preceding Sunday or feast.
 */
function _dayCollectKeys(date: Date): ProperCollectKey[] {
  const dfe   = daysFromEasterFor(date);
  const month = date.getMonth() + 1;
  const day   = date.getDate();

  if (date.getDay() === 0) {
    const k = getSundayCollectKey(date);
    return k ? [k] : [];
  }
  // Ash Wednesday: "The same Collect, Epistle, and Gospel shall serve for
  // every day after, unto the next Sunday."
  if (dfe >= -45 && dfe <= -43) return ['ashWednesday'];
  if (dfe >= 1  && dfe <= 6)  return ['easterDay'];
  if (dfe >= 40 && dfe <= 41) return ['ascensionDay'];
  if (dfe >= 43 && dfe <= 48) return ['sundayAfterAscension'];
  if (dfe >= 52 && dfe <= 55) return ['whitsunday'];
  if (dfe >= 57 && dfe <= 62) return ['trinitySunday'];

  const prev = _prevSunday(date);

  // Christmas to Epiphany: until the Sunday after Christmas, the Christmas
  // collect serves; after it, that Sunday's (or the Second Sunday's) collect.
  if ((month === 12 && day >= 25) || (month === 1 && day <= 5)) {
    const xmasYear = month === 1 ? date.getFullYear() - 1 : date.getFullYear();
    if (prev.getTime() >= new Date(xmasYear, 11, 26).getTime()) {
      const k = getSundayCollectKey(prev);
      return k ? [k] : [];
    }
    return ['christmasDay'];
  }
  // The Epiphany, and the weekdays after it before the First Sunday after:
  // "The same Collect, Epistle, and Gospel shall serve for every day after,
  // unto the next Sunday."
  if (month === 1 && day >= 6 && day <= 12 && prev.getTime() < new Date(date.getFullYear(), 0, 6).getTime()) {
    return ['epiphany'];
  }

  const k = getSundayCollectKey(prev);
  return k ? [k] : [];
}

/**
 * Returns the collects appointed for the given date, in the order they are
 * said, following the 1928 BCP:
 *  - Privileged days (Ash Wednesday, Holy Week, Easter Week, Ascension Day,
 *    Whitsunday with Monday and Tuesday, Trinity Sunday) → their own collects.
 *  - Holy days → the holy-day collect, then the Collect of the Day.
 *  - Thanksgiving Day → its own collect.
 *  - Otherwise → the Collect of the Day.
 * Then, as the rubrics direct: the Ember and Rogation collects; the Advent 1
 * collect throughout Advent; the Christmas, Epiphany, Ascension and All Saints'
 * collects throughout their octaves; the Ash Wednesday collect in Lent until Palm
 * Sunday; and the Palm Sunday collect until Good Friday.
 */
export function getCollectsOfTheDay(date: Date): CollectEntry[] {
  const dfe   = daysFromEasterFor(date);
  const month = date.getMonth() + 1;
  const day   = date.getDate();
  const list: CollectEntry[] = [];
  const has = (key: ProperCollectKey) =>
    list.some(e => e.key === key || SAME_COLLECT[e.key] === key || SAME_COLLECT[key] === e.key);
  const add = (key: ProperCollectKey, rubric?: string) => {
    if (!has(key)) list.push(rubric ? { key, rubric } : { key });
  };

  const privileged = _privilegedCollects(date);
  if (privileged) {
    privileged.forEach(e => add(e.key, e.rubric));
  } else {
    const holy = getObservedHolyDay(date);
    if (holy?.key === 'thanksgivingDay') {
      add('thanksgivingDay');
    } else {
      if (holy) add(holy.key);
      _dayCollectKeys(date).forEach(k => add(k));
    }
  }

  if (_isEmberDay(date)) add('emberDays');
  if (dfe >= 36 && dfe <= 38) add('rogationDays');

  if (_isInAdvent(date)) add('advent1', COLLECT_RUBRICS.advent1);
  if ((month === 12 && day >= 26) || (month === 1 && day === 1)) add('christmasDay', COLLECT_RUBRICS.christmas);
  if (month === 1 && day >= 7 && day <= 13) add('epiphany', COLLECT_RUBRICS.epiphany);
  if (dfe >= 40 && dfe <= 46) add('ascensionDay', COLLECT_RUBRICS.ascension);
  if (dfe >= -45 && dfe <= -8) add('ashWednesday', COLLECT_RUBRICS.lent);
  if (month === 11 && day >= 2 && day <= 8) add('allSaints', COLLECT_RUBRICS.allSaints);

  return list;
}

/** The collect keys for the given date, in order (see getCollectsOfTheDay). */
export function getProperCollectKeys(date: Date): ProperCollectKey[] {
  return getCollectsOfTheDay(date).map(e => e.key);
}

/** The first (principal) collect key for the given date. */
export function getProperCollectKey(date: Date): ProperCollectKey | null {
  return getProperCollectKeys(date)[0] ?? null;
}

/**
 * True when the Lent daily collect (Ash Wednesday collect) is said after the
 * Collect of the Day: from the first Sunday in Lent through the Saturday
 * before Palm Sunday, and on the days after Ash Wednesday when a holy day
 * takes the place of the Ash Wednesday collect.
 */
export function showLentDailyCollect(date: Date): boolean {
  return getCollectsOfTheDay(date).some(e => e.key === 'ashWednesday' && e.rubric !== undefined);
}

// ─── Feast day detection ───────────────────────────────────────────────────

export interface FeastDay {
  name: string;
  type: 'principalFeast' | 'holyDay' | 'nationalObservance';
}

const FIXED_FEASTS: Record<string, FeastDay> = {
  '1-1':   { name: 'The Circumcision of our Lord Jesus Christ',    type: 'holyDay' },
  '1-6':   { name: 'The Epiphany',                                 type: 'principalFeast' },
  '1-25':  { name: 'The Conversion of Saint Paul',                 type: 'holyDay' },
  '2-2':   { name: 'The Purification of the Blessèd Virgin Mary',  type: 'holyDay' },
  '2-24':  { name: 'Saint Matthias the Apostle',                   type: 'holyDay' },
  '3-25':  { name: 'The Annunciation of the Blessèd Virgin Mary',  type: 'holyDay' },
  '4-25':  { name: 'Saint Mark the Evangelist',                    type: 'holyDay' },
  '5-1':   { name: 'Saint Philip and Saint James, Apostles',       type: 'holyDay' },
  '6-11':  { name: 'Saint Barnabas the Apostle',                   type: 'holyDay' },
  '6-24':  { name: 'The Nativity of Saint John the Baptist',       type: 'principalFeast' },
  '6-29':  { name: 'Saint Peter the Apostle',                      type: 'principalFeast' },
  '7-4':   { name: 'Independence Day',                             type: 'nationalObservance' },
  '7-25':  { name: 'Saint James the Apostle',                      type: 'holyDay' },
  '8-6':   { name: 'The Transfiguration of our Lord Jesus Christ', type: 'holyDay' },
  '8-24':  { name: 'Saint Bartholomew the Apostle',                type: 'holyDay' },
  '9-21':  { name: 'Saint Matthew, Apostle and Evangelist',        type: 'holyDay' },
  '9-29':  { name: 'Saint Michael and All Angels',                 type: 'principalFeast' },
  '10-18': { name: 'Saint Luke the Evangelist',                    type: 'holyDay' },
  '10-28': { name: 'Saint Simon and Saint Jude, Apostles',         type: 'holyDay' },
  '11-1':  { name: "All Saints' Day",                              type: 'principalFeast' },
  '11-30': { name: 'Saint Andrew the Apostle',                     type: 'holyDay' },
  '12-21': { name: 'Saint Thomas the Apostle',                     type: 'holyDay' },
  // Named for display only: the 1928 BCP appoints no proper collect or lessons for it.
  '12-24': { name: 'Christmas Eve',                                type: 'holyDay' },
  '12-25': { name: 'The Nativity of our Lord Jesus Christ',        type: 'principalFeast' },
  '12-26': { name: 'Saint Stephen, Deacon and Martyr',             type: 'holyDay' },
  '12-27': { name: 'Saint John, Apostle and Evangelist',           type: 'holyDay' },
  '12-28': { name: 'The Holy Innocents',                           type: 'holyDay' },
};

/**
 * Returns the first occurrence of `targetDow` (0=Sun…6=Sat) that falls
 * strictly AFTER the given base date (year/month1/day).
 */
function nextDayOfWeekAfter(year: number, month1: number, day: number, targetDow: number): Date {
  const dow = new Date(year, month1 - 1, day).getDay();
  const offset = ((targetDow - dow + 7) % 7) || 7;
  return new Date(year, month1 - 1, day + offset);
}

/** Returns the 4th Thursday of November for a given year (US Thanksgiving). */
function getThanksgivingDay(year: number): Date {
  const nov1 = new Date(year, 10, 1);
  const dow = nov1.getDay();
  const firstThursday = dow <= 4 ? 1 + (4 - dow) : 1 + (11 - dow);
  return new Date(year, 10, firstThursday + 21);
}

// ─── Appointed Psalm lectionary key ───────────────────────────────────────

const _DAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

/**
 * Returns the key into appointedPsalms.json for the given date.
 *
 * Key format:
 *  • Special standalone days  → e.g. 'ashWednesday', 'holyMonday', 'ascensionDay'
 *  • Christmas ordinal days   → 'christmasDay' + ordinal-day-name  (Dec 25–31)
 *  • Circumcision ordinal     → 'circumcision'  + ordinal-day-name (Jan  1– 5)
 *  • Epiphany octave ordinal  → 'epiphany'      + ordinal-day-name (Jan  6–12)
 *  • All other days           → {sundayWeekKey} + actual-day-of-week-name
 */
export function getAppointedPsalmsKey(date: Date): string {
  const dfe   = daysFromEasterFor(date);
  const month = date.getMonth() + 1;
  const day   = date.getDate();
  const year  = date.getFullYear();
  const dow   = date.getDay(); // 0 = Sunday

  // ── 1. Holy Week individual days (Mon–Sat) ───────────────────────────────
  if (dfe === -6) return 'holyMonday';
  if (dfe === -5) return 'holyTuesday';
  if (dfe === -4) return 'holyWednesday';
  if (dfe === -3) return 'maundyThursday';
  if (dfe === -2) return 'goodFriday';
  if (dfe === -1) return 'holySaturday';

  // ── 2. Ash Wednesday ─────────────────────────────────────────────────────
  if (dfe === -46) return 'ashWednesday';

  // ── 3. Ascension Day (Thursday) ──────────────────────────────────────────
  if (dfe === 39) return 'ascensionDay';

  // ── 3a. Christmas Eve ────────────────────────────────────────────────────
  // The 1928 table's "Christmas Eve" row (stored as advent4Saturday) serves
  // Dec 24 on any weekday; when Dec 24 is the 4th Sunday in Advent, the
  // Sunday's own psalms and lessons are read.
  if (month === 12 && day === 24 && dow !== 0) return 'advent4Saturday';

  // ── 4. Christmas ordinal period (Dec 25–31) ──────────────────────────────
  // Treat Dec 25 as ordinal position 0 ("Sunday"), Dec 26 as 1 ("Monday"), …
  // This matches the 1928 BCP table's fixed octave appointments regardless of
  // what actual day of the week Dec 25 falls on.
  // A Sunday on Dec 29–31 is the First Sunday after Christmas, which has its
  // own line in the table (Dec 26–28 are holy days, whose propers prevail).
  if (month === 12 && day >= 29 && dow === 0) return 'sundayAfterChristmasSunday';
  if (month === 12 && day >= 25) {
    return 'christmasDay' + _DAY_NAMES[day - 25]; // 0-indexed → Sun … Sat
  }

  // ── 5. Circumcision ordinal period (Jan 1–5) ─────────────────────────────
  // A Sunday on Jan 2–5 is the Second Sunday after Christmas.
  if (month === 1 && day >= 2 && day <= 5 && dow === 0) return 'secondSundayAfterChristmasSunday';
  if (month === 1 && day >= 1 && day <= 5) {
    return 'circumcision' + _DAY_NAMES[day - 1]; // Jan 1=Sun … Jan 5=Thu
  }

  // ── 6. Epiphany octave ordinal period (Jan 6–12) ─────────────────────────
  // "The Psalms and Lessons for the dated days after the Epiphany are to be
  // used only until the following Sunday": from a Sunday on Jan 7–12 onward,
  // the week of the First Sunday after the Epiphany is read.
  if (month === 1 && day >= 7 && day <= 12 && day - dow >= 7) {
    return 'epiphany1' + _DAY_NAMES[dow];
  }
  if (month === 1 && day >= 6 && day <= 12) {
    return 'epiphany' + _DAY_NAMES[day - 6]; // Jan 6=Sun … Jan 12=Sat
  }

  // ── 7. All other days: seasonal week + actual day-of-week ────────────────
  const sundayDate = dow === 0
    ? date
    : new Date(year, date.getMonth(), day - dow);
  const weekKey = _psalmWeekKey(sundayDate);
  return weekKey + _DAY_NAMES[dow];
}

/** Maps a Sunday date to its psalm-table week identifier. */
function _psalmWeekKey(sunday: Date): string {
  const dfe = daysFromEasterFor(sunday);
  const m   = sunday.getMonth() + 1;
  const d   = sunday.getDate();

  // Easter-relative Sundays not handled by getSundayCollectKey
  if (dfe === -7) return 'palmSunday';
  if (dfe ===  0) return 'easterDay';
  if (dfe === 49) return 'whitsunday';
  if (dfe === 56) return 'trinitySunday';

  // Christmas / Epiphany seasonal Sunday anchors
  if (m === 12 && d === 25)                          return 'christmasDay';
  if ((m === 12 && d >= 26) || (m === 1 && d <= 5)) return 'sundayAfterChristmas';
  if (m === 1  && d === 6)                           return 'epiphany';
  // A Sunday on Jan 7–12 is the First Sunday after the Epiphany, handled below.

  // Standard seasonal Sunday key (Advent, Epiphany1-6, Pre-Lent, Lent)
  const k = getSundayCollectKey(sunday);
  if (k && k.startsWith('advent')) return k;

  // Sundays after Trinity: Trinity 1–24, then the Sundays before Advent
  if (dfe >= 63) {
    const n = Math.round((dfe - 56) / 7);
    return _trinityLessonWeek(n, sundaysAfterTrinity(sunday.getFullYear()));
  }
  return k ?? 'trinity1'; // last-resort fallback
}

/**
 * Returns the feast or holy day for the given date, or null if none.
 * Privileged moveable days come first; a fixed holy day falling on one is
 * kept on the first free weekday after, and is named "(transferred)" there.
 */
export function getFeastDay(date: Date): FeastDay | null {
  const dfe = daysFromEasterFor(date);
  switch (dfe) {
    case -46: return { name: 'Ash Wednesday',          type: 'holyDay' };
    case -7:  return { name: 'Palm Sunday',            type: 'holyDay' };
    case -6:  return { name: 'Monday in Holy Week',    type: 'holyDay' };
    case -5:  return { name: 'Tuesday in Holy Week',   type: 'holyDay' };
    case -4:  return { name: 'Wednesday in Holy Week', type: 'holyDay' };
    case -3:  return { name: 'Maundy Thursday',        type: 'holyDay' };
    case -2:  return { name: 'Good Friday',            type: 'principalFeast' };
    case -1:  return { name: 'Holy Saturday',          type: 'holyDay' };
    case 0:   return { name: 'Easter Day',             type: 'principalFeast' };
    case 1:   return { name: 'Easter Monday',          type: 'holyDay' };
    case 2:   return { name: 'Easter Tuesday',         type: 'holyDay' };
    case 39:  return { name: 'Ascension Day',          type: 'principalFeast' };
    case 49:  return { name: 'Whitsunday',             type: 'principalFeast' };
    case 50:  return { name: 'Whit Monday',            type: 'holyDay' };
    case 51:  return { name: 'Whit Tuesday',           type: 'holyDay' };
    case 56:  return { name: 'Trinity Sunday',         type: 'principalFeast' };
  }
  if (isPrivilegedDay(date)) return null; // rest of Easter Week, Low Sunday

  const holy = getObservedHolyDay(date);
  if (holy?.key === 'thanksgivingDay') return { name: 'Thanksgiving Day', type: 'nationalObservance' };
  if (holy) {
    const feast = FIXED_FEASTS[holy.monthDay];
    if (feast) return holy.transferred ? { ...feast, name: `${feast.name} (transferred)` } : feast;
  }
  // Christmas Eve is named, but has no proper collect or lessons of its own.
  if (_monthDay(date) === '12-24') return FIXED_FEASTS['12-24'];

  switch (dfe) {
    case -39: return { name: 'Ember Wednesday in Lent',          type: 'holyDay' };
    case -37: return { name: 'Ember Friday in Lent',             type: 'holyDay' };
    case -36: return { name: 'Ember Saturday in Lent',           type: 'holyDay' };
    case 36:  return { name: 'Rogation Monday',                  type: 'holyDay' };
    case 37:  return { name: 'Rogation Tuesday',                 type: 'holyDay' };
    case 38:  return { name: 'Rogation Wednesday',               type: 'holyDay' };
    case 52:  return { name: 'Ember Wednesday in Whitsun Week',  type: 'holyDay' };
    case 53:  return { name: 'Thursday in Whitsun Week',         type: 'holyDay' };
    case 54:  return { name: 'Ember Friday in Whitsun Week',     type: 'holyDay' };
    case 55:  return { name: 'Ember Saturday in Whitsun Week',   type: 'holyDay' };
  }

  const month = date.getMonth() + 1;
  const day = date.getDate();
  const year = date.getFullYear();

  // September Ember Days — Wed, Fri, Sat after September 14 (Holy Cross Day)
  if (month === 9 && day >= 15 && day <= 21) {
    if (day === nextDayOfWeekAfter(year, 9, 14, 3).getDate()) return { name: 'Ember Wednesday in September', type: 'holyDay' };
    if (day === nextDayOfWeekAfter(year, 9, 14, 5).getDate()) return { name: 'Ember Friday in September',    type: 'holyDay' };
    if (day === nextDayOfWeekAfter(year, 9, 14, 6).getDate()) return { name: 'Ember Saturday in September',  type: 'holyDay' };
  }

  // December Ember Days — Wed, Fri, Sat after December 13 (St. Lucy's Day)
  if (month === 12 && day >= 14 && day <= 20) {
    if (day === nextDayOfWeekAfter(year, 12, 13, 3).getDate()) return { name: 'Ember Wednesday in Advent', type: 'holyDay' };
    if (day === nextDayOfWeekAfter(year, 12, 13, 5).getDate()) return { name: 'Ember Friday in Advent',    type: 'holyDay' };
    if (day === nextDayOfWeekAfter(year, 12, 13, 6).getDate()) return { name: 'Ember Saturday in Advent',  type: 'holyDay' };
  }

  return null;
}

// ─── BCP Table of Feasts ──────────────────────────────────────────────────────

/**
 * Returns true for every day that appears in the Table of Feasts in the
 * 1928 American Book of Common Prayer:
 *   - All Sundays
 *   - The fixed feasts listed in the BCP table (apostles, evangelists, etc.)
 *   - The moveable feasts: Easter Mon/Tue, Ascension, Whitsunday,
 *     Whit Mon/Tue, Trinity Sunday
 *
 * Used by the calendar picker to colour date numbers red for feast days only.
 */
const BCP_TABLE_FIXED: ReadonlySet<string> = new Set([
  '1-1',  '1-6',  '1-25',
  '2-2',  '2-24',
  '3-25',
  '4-25',
  '5-1',
  '6-11', '6-24', '6-29',
  '7-25',
  '8-6',  '8-24',
  '9-21', '9-29',
  '10-18','10-28',
  '11-1', '11-30',
  '12-21','12-25','12-26','12-27','12-28',
]);

export function isBCPTableFeast(date: Date): boolean {
  if (date.getDay() === 0) return true;
  const dfe = daysFromEasterFor(date);
  if (dfe === 1 || dfe === 2)  return true;   // Easter Mon / Tue
  if (dfe === 39)               return true;   // Ascension Day
  if (dfe === 49)               return true;   // Whitsunday
  if (dfe === 50 || dfe === 51) return true;   // Whit Mon / Tue
  if (dfe === 56)               return true;   // Trinity Sunday
  return BCP_TABLE_FIXED.has(`${date.getMonth() + 1}-${date.getDate()}`);
}
