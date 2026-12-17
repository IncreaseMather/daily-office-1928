import lectionaryData from '../data/lectionary.json';
import appointedPsalmsData from '../data/appointedPsalms.json';
import holyDayPropersData from '../data/holyDayPropers.json';
import {
  daysFromEaster, getAppointedPsalmsKey, getFeastDay, getLiturgicalSeason,
  getObservedHolyDay, isPrivilegedDay, type ProperCollectKey,
} from './liturgicalCalendar';

export type Office = 'morning' | 'evening';

export interface AppointedReadings {
  psalms: string[];
  first: string | null;
  second: string | null;
  /** Set when proper psalms and lessons replace the regular ones, e.g. "…proper to Saint Andrew". */
  properNote: string | null;
}

interface ProperOffice { psalms: string[]; first: string; second: string }
type AlternativeCondition =
  | 'afterSeptuagesima' | 'afterEaster' | 'trinity1Week'
  | 'beforeTrinity3' | 'afterTrinity3' | 'trinitySundayWeek';
interface Alternative {
  office: 'eve' | 'mp' | 'ep';
  lesson: 'first' | 'second';
  ref: string;
  when: AlternativeCondition;
}
interface HolyDayPropers {
  eve?: ProperOffice;
  mp: ProperOffice;
  ep: ProperOffice;
  alternatives?: Alternative[];
}

const HOLY_DAY_PROPERS = holyDayPropersData as Record<string, HolyDayPropers>;

/**
 * The footnotes to the table of lessons for the Fixed Holy Days, which give a
 * different lesson when the regular table would read the same passage in that
 * part of the year. Evaluated on the date the office is said.
 */
function conditionHolds(when: AlternativeCondition, date: Date): boolean {
  const dfe = daysFromEaster(date);
  switch (when) {
    case 'afterSeptuagesima': return dfe >= -63;              // Septuagesima onward
    case 'afterEaster':       return dfe >= 1;
    case 'trinity1Week':      return dfe >= 63 && dfe <= 69;  // week of Trinity I
    case 'beforeTrinity3':    return dfe < 77;               // before Trinity III (Easter + 77)
    case 'afterTrinity3':     return dfe >= 77;
    case 'trinitySundayWeek': return dfe >= 56 && dfe <= 62;  // the week after Trinity Sunday
  }
}

function properFor(propers: HolyDayPropers, which: 'eve' | 'mp' | 'ep', date: Date): ProperOffice | null {
  const base = propers[which];
  if (!base) return null;
  const result = { ...base };
  for (const alt of propers.alternatives ?? []) {
    if (alt.office === which && conditionHolds(alt.when, date)) result[alt.lesson] = alt.ref;
  }
  return result;
}

/**
 * The holy day whose own psalms and lessons are read on this date. On the
 * Sundays in Advent and Lent the Sunday's lessons are kept (the holy-day
 * collect is still said).
 */
function holyDayWithLessons(date: Date): { key: ProperCollectKey; propers: HolyDayPropers } | null {
  const holy = getObservedHolyDay(date);
  if (!holy) return null;
  const propers = HOLY_DAY_PROPERS[holy.key];
  if (!propers) return null;
  if (date.getDay() === 0) {
    const season = getLiturgicalSeason(date);
    if (season === 'Advent' || season === 'Lent') return null;
  }
  return { key: holy.key, propers };
}

/** Holy days with Proper Psalms "on the following days, and their eves" (1945 table rubric). */
const EVE_PROPER_PSALMS = new Set<string>(['purification', 'annunciation', 'transfiguration', 'allSaints']);

function feastName(date: Date): string {
  return (getFeastDay(date)?.name ?? '').replace(/ \(transferred\)$/, '');
}

/**
 * The psalms and lessons for Morning or Evening Prayer on the given date.
 *
 * The regular table (by season and week) is used unless:
 *  - a holy day is kept with its own psalms and lessons (Psalms and Lessons
 *    for the Fixed Holy Days, or for Independence Day and Thanksgiving Day); or
 *  - at Evening Prayer, tomorrow is such a holy day with lessons for its Eve,
 *    and today is not a Sunday, a privileged day or a holy day itself.
 */
export function getAppointedReadings(date: Date, office: Office): AppointedReadings {
  const key = getAppointedPsalmsKey(date);
  const lessons = (lectionaryData as any)[key]?.[office === 'morning' ? 'mp' : 'ep'];
  const regular: AppointedReadings = {
    psalms: (appointedPsalmsData as any)[key]?.[office] ?? [],
    first: lessons?.first ?? null,
    second: lessons?.second ?? null,
    properNote: null,
  };
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // "On January 13, read Isa. 60:10" (footnote to the First Sunday after the Epiphany).
  if (office === 'morning' && key === 'epiphany1Sunday' && month === 1 && day === 13) {
    regular.first = 'Isaiah 60:10-22';
  }

  // Christmas Eve and Epiphany Eve falling on a Sunday: "On the following days,
  // and their eves, … the Proper Psalms appointed in the Tables shall be used."
  // The Sunday's lessons are kept. (On a weekday the eve's whole row is read.)
  if (office === 'evening' && date.getDay() === 0) {
    const eveKey = month === 12 && day === 24 ? 'advent4Saturday'
      : month === 1 && day === 5 ? 'circumcisionThursday' : null;
    if (eveKey) {
      regular.psalms = (appointedPsalmsData as any)[eveKey].evening;
      regular.properNote = `The Proper Psalms for ${month === 12 ? 'Christmas Eve' : 'the Eve of the Epiphany'}.`;
    }
  }

  const today = holyDayWithLessons(date);
  if (today) {
    const p = properFor(today.propers, office === 'morning' ? 'mp' : 'ep', date);
    if (p) {
      return { ...p, properNote: `The Psalms and Lessons proper to ${feastName(date)}.` };
    }
  }

  if (office === 'evening') {
    const tomorrowDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    const tomorrow = holyDayWithLessons(tomorrowDate);
    const todayIsFree = date.getDay() !== 0 && !isPrivilegedDay(date) && !getObservedHolyDay(date);
    if (tomorrow?.propers.eve && todayIsFree) {
      const p = properFor(tomorrow.propers, 'eve', date);
      if (p) {
        return { ...p, properNote: `The Psalms and Lessons for the Eve of ${feastName(tomorrowDate)}.` };
      }
    }
    // The eves of these holy days keep their Proper Psalms even on a Sunday or
    // other privileged day, when the day's own lessons are read.
    if (tomorrow?.propers.eve && !today && !todayIsFree && EVE_PROPER_PSALMS.has(tomorrow.key)) {
      return {
        ...regular,
        psalms: tomorrow.propers.eve.psalms,
        properNote: `The Proper Psalms for the Eve of ${feastName(tomorrowDate)}.`,
      };
    }
  }

  return regular;
}
