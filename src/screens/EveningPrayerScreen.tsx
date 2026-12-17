import React, { useRef, useState } from 'react';
import { ScrollView, View, Text, Modal, StyleSheet } from 'react-native';
import { Pressable, TouchableOpacity } from '../components/meowable';
import { ScrollableScreen } from '../components/ScrollableScreen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography } from '../theme';
import { formatLiturgicalDate, formatShortDate } from '../utils/dateHelpers';
import { useSelectedDate } from '../context/SelectedDateContext';
import { CalendarPicker } from '../components/CalendarPicker';
import {
  getLiturgicalSeason, getSeasonDisplayLabel,
  isGoodFriday, isAscensiontide, isWhitsuntide, isTrinitySunday,
  getCollectsOfTheDay,
  getFeastDay, getAppointedPsalmsKey, getSundayDisplayName,
} from '../utils/liturgicalCalendar';
import {
  Section, SectionHeading, BodyText, RubricText, Divider, OrDivider, MinisterText, PeopleText,
} from '../components/OfficeSection';
import { CanticleView } from '../components/CanticleView';
import { withSignOfTheCross } from '../components/SignOfTheCross';
import { PsalmView } from '../components/PsalmView';
import { useSettings, useTheme, type PriestAbsolutionForm } from '../context/SettingsContext';
import { getCatholicAdditions } from '../utils/catholicFeasts';
import { ShorterFormScreen } from './ShorterFormScreen';
import { getAppointedReadings } from '../utils/readings';

import collectsData from '../data/collects.json';
import canticlesData from '../data/canticles.json';
import psalmsData from '../data/psalms.json';
import lessonsData             from '../data/lessons.json';
import lessonsRsv              from '../data/lessons-rsv.json';
import lessonsEsv              from '../data/lessons-esv.json';
import lessonsNasb             from '../data/lessons-nasb.json';
import lessonsNkjv             from '../data/lessons-nkjv.json';
import lessonsRsvDeuterocanon  from '../data/lessons-rsv-deuterocanon.json';

const GLORIA_PATRI =
  'GLORY be to the Father, and to the Son, * and to the Holy Ghost;\n' +
  'As it was in the beginning, is now, and ever shall be, * world without end. Amen.';

const GLORIA_IN_EXCELSIS_EP =
  'GLORY be to God on high, and on earth peace, good will towards men.\n' +
  'We praise thee, we bless thee, we worship thee, we glorify thee, we give thanks to thee for thy great glory, ' +
  'O Lord God, heavenly King, God the Father Almighty.\n' +
  'O Lord, the only-begotten Son, Jesus Christ; O Lord God, Lamb of God, Son of the Father, ' +
  'that takest away the sins of the world, have mercy upon us. Thou that takest away the sins of the world, ' +
  'receive our prayer. Thou that sittest at the right hand of God the Father, have mercy upon us.\n' +
  'For thou only art holy; thou only art the Lord; thou only, O Christ, with the Holy Ghost, ' +
  'art most high in the glory of God the Father. Amen.';

const _psalmTextMapEP: Record<string, any> = (() => {
  const map: Record<string, any> = {};
  const data = psalmsData as any;
  for (let d = 1; d <= 30; d++) {
    for (const session of ['morning', 'evening'] as const) {
      const sess = data[String(d)]?.[session];
      if (!sess) continue;
      const refs: (number | string)[] = sess.refs ?? [];
      const verses: any[] = sess.verses ?? [];
      for (let i = 0; i < refs.length; i++) {
        const key = String(refs[i]);
        if (!map[key]) map[key] = verses[i];
      }
    }
  }
  return map;
})();

// Extracts only verses in [startV, endV] from a psalm text string.
// Psalm text format: "1. verse text\n2. verse text\n..."
function _filterPsalmTextEP(text: string, startV: number, endV: number): string {
  const blocks: Array<{ v: number; lines: string[] }> = [];
  let curV = -1;
  let curLines: string[] = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^(\d+)\. /);
    if (m) {
      if (curV >= 0) blocks.push({ v: curV, lines: curLines });
      curV = parseInt(m[1], 10);
      curLines = [line];
    } else if (curV >= 0) {
      curLines.push(line);
    }
  }
  if (curV >= 0) blocks.push({ v: curV, lines: curLines });
  return blocks
    .filter(b => b.v >= startV && b.v <= endV)
    .map(b => b.lines.join('\n'))
    .join('\n');
}

function _lookupPsalmEP(ref: string): any | null {
  if (_psalmTextMapEP[ref]) return _psalmTextMapEP[ref];

  // No colon → whole psalm or lettered section (e.g. "107", "119a")
  if (ref.indexOf(':') < 0) {
    const base = ref.replace(/[a-e]$/, '');
    if (_psalmTextMapEP[base]) return _psalmTextMapEP[base];
    if (base === '119') return _psalmTextMapEP['119a'] ?? null;
    return null;
  }

  // Verse-range ref like "107:1-16" or "119:89-104"
  const colonIdx = ref.indexOf(':');
  const baseNum  = ref.slice(0, colonIdx);
  const rangeStr = ref.slice(colonIdx + 1);
  const dashIdx  = rangeStr.indexOf('-');
  const startV   = parseInt(dashIdx >= 0 ? rangeStr.slice(0, dashIdx) : rangeStr, 10);
  const endV     = dashIdx >= 0 ? parseInt(rangeStr.slice(dashIdx + 1), 10) : startV;

  if (baseNum === '119') {
    // Psalm 119 is stored in sections; may span more than one
    let combinedText = '';
    let firstEntry: any = null;
    for (const sec of ['119a', '119b', '119c', '119d', '119e']) {
      const secEntry = _psalmTextMapEP[sec];
      if (!secEntry) continue;
      const filtered = _filterPsalmTextEP(secEntry.text, startV, endV);
      if (filtered) {
        combinedText += (combinedText ? '\n' : '') + filtered;
        if (!firstEntry) firstEntry = secEntry;
      }
    }
    if (!combinedText) return null;
    return { ...firstEntry, psalm: 119, text: combinedText };
  }

  const baseEntry = _psalmTextMapEP[baseNum];
  if (!baseEntry) return null;
  const filteredText = _filterPsalmTextEP(baseEntry.text, startV, endV);
  if (!filteredText) return null;
  return { ...baseEntry, text: filteredText };
}

const CONFESSION =
  'Almighty and most merciful Father; We have erred, and strayed from thy ways like lost sheep. ' +
  'We have followed too much the devices and desires of our own hearts. We have offended against thy holy laws. ' +
  'We have left undone those things which we ought to have done; And we have done those things which we ought not to have done; ' +
  'And there is no health in us. But thou, O Lord, have mercy upon us, miserable offenders. ' +
  'Spare thou those, O God, who confess their faults. Restore thou those who are penitent; ' +
  'According to thy promises declared unto mankind in Christ Jesus our Lord. And grant, O most merciful Father, for his sake; ' +
  'That we may hereafter live a godly, righteous, and sober life, To the glory of thy holy Name. Amen.';

const LORDS_PRAYER =
  'Our Father, who art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done, On earth as it is in heaven. ' +
  'Give us this day our daily bread. And forgive us our trespasses, As we forgive those who trespass against us. ' +
  'And lead us not into temptation; But deliver us from evil: ' +
  'For thine is the kingdom, and the power, and the glory, for ever and ever. Amen.';

const EXHORTATION =
  'Dearly beloved brethren, the Scripture moveth us, in sundry places, to acknowledge and confess our manifold sins and wickedness; ' +
  'and that we should not dissemble nor cloak them before the face of Almighty God our heavenly Father; but confess them with an ' +
  'humble, lowly, penitent, and obedient heart; to the end that we may obtain forgiveness of the same, by his infinite goodness ' +
  'and mercy. And although we ought, at all times, humbly to acknowledge our sins before God; yet ought we chiefly so to do, ' +
  'when we assemble and meet together to render thanks for the great benefits that we have received at his hands, to set forth ' +
  'his most worthy praise, to hear his most holy Word, and to ask those things which are requisite and necessary, as well for ' +
  'the body as the soul. Wherefore I pray and beseech you, as many as are here present, to accompany me with a pure heart, and ' +
  'humble voice, unto the throne of the heavenly grace, saying\u2014';

// Map lectionary book names → traditional 1928 BCP display names
const BCP_BOOK_NAMES: Record<string, string> = {
  'Sirach':          'Ecclesiasticus',
  'Three Children':  'Song of Three Children',
};
function bcpDisplayRef(ref: string): string {
  return ref.replace(/Sirach|Three Children/g, (m) => BCP_BOOK_NAMES[m] ?? m);
}

const NAV_SECTIONS = [
  { key: 'opening',  label: 'Opening Sentence' },
  { key: 'psalms',   label: 'Psalms' },
  { key: 'lesson1',  label: 'First Lesson' },
  { key: 'lesson2',  label: 'Second Lesson' },
  { key: 'creed',    label: 'Creed' },
  { key: 'collects', label: 'Collects' },
];

export function EveningPrayerScreen() {
  const { colors, sizes, lineHeights, isDark } = useTheme();
  const { selectedDate: today, isViewingToday, setSelectedDate, resetToToday } = useSelectedDate();
  const [calOpen, setCalOpen] = useState(false);
  const season = getLiturgicalSeason(today);
  // The Gloria in excelsis is customarily not said in the penitential seasons.
  const penitentialSeason = season === 'Advent' || season === 'Pre-Lent' || season === 'Lent';
  const feastDay = getFeastDay(today);
  const sundayName = getSundayDisplayName(today);
  const insets = useSafeAreaInsets();

  const { leadType, priestAbsolutionForm, layAbsolution, creedChoice, shorterForm, bibleTranslation, deuterocanonTranslation, catholicFeasts } = useSettings();
  const ministerTerm = leadType === 'priest' ? 'Clergy' : 'Officiant';

  // ── Section navigation hooks — must come before any early return ────────────
  const scrollRef = useRef<ScrollView>(null);
  const sectionOffsets = useRef<Record<string, number>>({});
  const [navOpen, setNavOpen] = useState(false);

  if (shorterForm) return <ShorterFormScreen type="evening" />;

  const proper = (collectsData as any).proper;
  const properCollects = getCollectsOfTheDay(today)
    .map(e => ({ text: proper[e.key] as string | undefined, rubric: e.rubric }))
    .filter((c): c is { text: string; rubric: string | undefined } => Boolean(c.text));
  const catholic = catholicFeasts
    ? getCatholicAdditions(
        today,
        feastDay?.name ?? null,
        properCollects.map(c => c.text),
      )
    : { names: [] as string[], collects: [] as string[] };
  const headingNames = [
    ...(feastDay?.name ? [feastDay.name] : sundayName ? [sundayName] : []),
    ...catholic.names,
  ];

  const absolutions = (collectsData.common as any).absolution;
  const absolution: string = priestAbsolutionForm === 'precatory'
    ? absolutions.eveningPrecatory
    : absolutions[priestAbsolutionForm as PriestAbsolutionForm];

  const appointedKey = getAppointedPsalmsKey(today);
  const readings = getAppointedReadings(today, 'evening');
  const appointedRefs: string[] = readings.psalms;
  const psalmVerses: any[] = appointedRefs
    .map((ref: string) => {
      const entry = _lookupPsalmEP(ref);
      if (!entry) return null;
      return ref !== String(entry.psalm) ? { ...entry, title: `Psalm ${ref}` } : entry;
    })
    .filter(Boolean);

  const epFirstRef: string | null = readings.first;
  const epSecondRef: string | null = readings.second;
  const _translationMap: Record<string, any> = { kjv: lessonsData, rsv: lessonsRsv, esv: lessonsEsv, nasb: lessonsNasb, nkjv: lessonsNkjv };
  const _canonData   = _translationMap[bibleTranslation] ?? lessonsData;
  const _deuteroData = deuterocanonTranslation === 'rsv' ? lessonsRsvDeuterocanon : lessonsData;
  const _deuteroBookNames = [
    'Wisdom','Sirach','Ecclesiasticus','Tobit','Judith','Baruch',
    'Three Children','Song of Three Children','Letter of Jeremiah',
    'Susanna','Bel','Prayer of Manasseh',
    '1 Maccabees','2 Maccabees','1 Esdras','2 Esdras','Additions to Esther',
  ];
  function _lookupLesson(ref: string | null): Array<{ verse: number; text: string }> | null {
    if (!ref) return null;
    const isDeut = _deuteroBookNames.some(b => ref.startsWith(b));
    const primary = isDeut ? _deuteroData : _canonData;
    return (primary as any)[ref] ?? (lessonsData as any)[ref] ?? null;
  }
  const epFirstVerses  = _lookupLesson(epFirstRef);
  const epSecondVerses = _lookupLesson(epSecondRef);

  const { magnificat, nuncDimittis, cantateDomini, deusMisereatur, bonumEstConfiteri, benedicAnimaMea } =
    canticlesData.evening as any;

  const allSentences = (collectsData.evening.openingSentences as any) as Record<string, string[]>;
  const goodFriday = isGoodFriday(today);
  const sentenceKey = goodFriday ? 'goodFriday'
    : isWhitsuntide(today) ? 'whitsunday'
    : isAscensiontide(today) ? 'ascensionDay'
    : isTrinitySunday(today) ? 'trinitySunday'
    : (season === 'Pre-Lent' || season === 'Trinity') ? 'default'
    : season;
  const openingSentences: string[] = allSentences[sentenceKey] ?? allSentences['default'];

  const { collectForPeace, collectForAid, prayerForPresident } = collectsData.evening as any;
  const { prayerForClergyAndPeople, prayerForAllConditions,
    generalThanksgiving, prayerOfChrysostom, theGrace } = collectsData.common as any;
  const { apostlesCreed, niceneCreed, athanasianCreed, collectForTrinity21 } = collectsData.common as any;

  const creedText  = creedChoice === 'nicene' ? niceneCreed
                   : creedChoice === 'athanasian' ? athanasianCreed
                   : apostlesCreed;
  const creedTitle = creedChoice === 'nicene' ? 'The Nicene Creed'
                   : creedChoice === 'athanasian' ? 'The Athanasian Creed'
                   : "The Apostles' Creed";
  const creedRubric = creedChoice === 'nicene'
    ? `Then shall be said the Creed commonly called the Nicene, by the ${ministerTerm} and the People, standing.`
    : creedChoice === 'athanasian'
    ? 'The Creed commonly called the Athanasian.'
    : `Then shall be said the Apostles' Creed by the ${ministerTerm} and the People, standing. And any Churches may, instead of the words, He descended into hell, use the words, He went into the place of departed spirits, which are considered as words of the same meaning in the Creed.`;

  // ── Section navigation ──────────────────────────────────────────────────────
  function scrollToSection(key: string) {
    const y = sectionOffsets.current[key];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
    setNavOpen(false);
  }

  function markSection(key: string) {
    return (e: any) => { sectionOffsets.current[key] = e.nativeEvent.layout.y; };
  }

  const s = {
    scroll:     { flex: 1, backgroundColor: colors.parchment } as const,
    content:    { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 100 } as const,
    dateLabel:  { fontFamily: Typography.serifItalic, fontSize: sizes.rubric, color: colors.inkLight, textAlign: 'center' as const, marginBottom: 4 },
    officeTitle:{ fontFamily: Typography.serifBold, fontSize: Math.round(28 * (sizes.body / 18)), lineHeight: Math.round(36 * (sizes.body / 18)), color: colors.ink, textAlign: 'center' as const, marginBottom: 4, letterSpacing: 0.5 },
    seasonLabel:{ fontFamily: Typography.serifItalic, fontSize: sizes.rubric, color: colors.rubric, textAlign: 'center' as const, marginBottom: 4 },
    holyDayLabel:{ fontFamily: Typography.serifBold, fontSize: sizes.rubric, color: colors.rubric, textAlign: 'center' as const, marginBottom: 16 },
    block:      { marginBottom: 28 } as const,
    spacer:     { height: 10 } as const,
    psalmClose: { marginTop: 8 } as const,
    gloriaText: { fontFamily: Typography.serifItalic, fontSize: sizes.body, lineHeight: lineHeights.body, color: colors.ink, marginBottom: 4 },
    closing:    { alignItems: 'center' as const, paddingVertical: 16 },
    closingText:{ fontFamily: Typography.serifItalic, fontSize: sizes.rubric, color: colors.rubric },
    bannerText: { fontFamily: Typography.serifItalic, fontSize: sizes.rubric, color: colors.rubric, textAlign: 'center' as const, marginTop: 8, marginBottom: 4 },
  };

  const fabBottom = insets.bottom + 72;

  return (
    <View style={{ flex: 1, backgroundColor: colors.parchment }}>
      <ScrollableScreen ref={scrollRef} style={s.scroll} contentContainerStyle={s.content}>

        <TouchableOpacity onPress={() => setCalOpen(true)} activeOpacity={0.65}>
          <Text style={[s.dateLabel, { textDecorationLine: 'underline' }]}>
            {formatLiturgicalDate(today)} ▾
          </Text>
        </TouchableOpacity>
        <Text style={s.officeTitle}>Evening Prayer</Text>
        <Text style={s.seasonLabel}>{getSeasonDisplayLabel(season)}</Text>
        {headingNames.map((name, i) => (
          <Text key={name} style={[s.holyDayLabel, i < headingNames.length - 1 ? { marginBottom: 2 } : null]}>{name}</Text>
        ))}
        {!isViewingToday && (
          <TouchableOpacity onPress={resetToToday} activeOpacity={0.7}>
            <Text style={s.bannerText}>
              Viewing {formatShortDate(today)} — Tap to return to today
            </Text>
          </TouchableOpacity>
        )}
        <Divider />
        <CalendarPicker
          visible={calOpen}
          selectedDate={today}
          onSelectDate={setSelectedDate}
          onClose={() => setCalOpen(false)}
        />

        <View onLayout={markSection('opening')}>
          <Section title="Opening Sentence">
            <RubricText text={`The ${ministerTerm} shall begin the Evening Prayer by reading one or more of the following Sentences of Scripture; and then he shall say that which is written after them.`} />
            {openingSentences.map((s2, i) => <BodyText key={`os-${i}`} text={s2} />)}
          </Section>
        </View>

        <View style={s.block}>
          <BodyText text="LET us humbly confess our sins unto Almighty God." />
          <RubricText text="Or else he shall say as followeth." />
          <BodyText text={EXHORTATION} />
        </View>
        <Divider />

        <Section title="A General Confession">
          <RubricText text={`To be said by the whole Congregation, after the ${ministerTerm}, all kneeling.`} />
          <BodyText text={CONFESSION} />
        </Section>

        {leadType === 'priest' ? (
          <Section title="The Declaration of Absolution, or Remission of Sins">
            <RubricText text="To be made by the Priest alone, standing; the People still kneeling." />
            <BodyText
              text={absolution}
              crossAfter={priestAbsolutionForm === 'precatory' ? 'Remission of all your sins' : 'He pardoneth and absolveth'}
            />
          </Section>
        ) : layAbsolution === 'kyrie' ? (
          <Section title="Kyrie Eleison">
            <RubricText text={`Then shall be said by the ${ministerTerm} and People, all kneeling,`} />
            <MinisterText text="Lord, have mercy upon us." crossAfter="Lord, have mercy upon us." />
            <PeopleText text="Christ, have mercy upon us." />
            <MinisterText text="Lord, have mercy upon us." />
          </Section>
        ) : (
          <Section title="A Collect for Pardon">
            <RubricText text={`Then the ${ministerTerm} shall say the Collect for the Twenty-first Sunday after Trinity.`} />
            <BodyText text={collectForTrinity21} crossAfter="pardon and peace" />
          </Section>
        )}
        <Divider />

        <Section title="The Lord's Prayer">
          <RubricText text={`Then the ${ministerTerm} shall kneel, and say the Lord's Prayer; the People still kneeling, and repeating it with him.`} />
          <BodyText text={LORDS_PRAYER} crossAfter="lead us not into temptation" />
        </Section>
        <Divider />

        <Section title="Versicles and Responses">
          <RubricText text="Then likewise he shall say," />
          <MinisterText text="O Lord, open thou our lips." />
          <PeopleText text="And our mouth shall show forth thy praise." />
          <RubricText text={`Here, all standing up, the ${ministerTerm} shall say,`} />
          <MinisterText text="Glory be to the Father, and to the Son, and to the Holy Ghost;" />
          <PeopleText text="As it was in the beginning, is now, and ever shall be, world without end. Amen." />
          <MinisterText text="Praise ye the Lord." />
          <PeopleText text="The Lord's Name be praised." />
        </Section>
        <Divider />

        <View onLayout={markSection('psalms')}>
          <Section title="The Psalms">
            <RubricText text="Then shall follow a Portion of the Psalms, according to the Use of this Church. And at the end of every Psalm, and likewise at the end of the Magnificat, Cantate Domino, Bonum est confiteri, Nunc dimittis, Deus misereatur, Benedic anima mea, may be sung or said the Gloria Patri; and at the end of the whole portion or Selection of Psalms for the day, shall be sung or said the Gloria Patri, or else the Gloria in excelsis, as followeth." />
            {readings.properNote ? <RubricText noMark text={readings.properNote} /> : null}
            {psalmVerses.length > 0 ? (
              <>
                <RubricText noMark text={'Psalms ' + appointedRefs.join(', ')} />
                {psalmVerses.map((entry: any) => (
                  <PsalmView key={`${appointedKey}-${entry.psalm}`} entry={entry} showGloria={false} />
                ))}
              </>
            ) : (
              <RubricText noMark text="[Psalms for this day — to be added]" />
            )}
            {psalmVerses.length > 0 && (
              <View style={s.psalmClose}>
                <SectionHeading text="Gloria Patri" />
                <Text style={s.gloriaText}>{GLORIA_PATRI}</Text>
                {penitentialSeason ? (
                  <RubricText noMark text="By custom the Gloria in excelsis is not said in Advent, Pre-Lent, and Lent." />
                ) : (
                  <>
                    <OrDivider />
                    <SectionHeading text="Gloria in Excelsis" />
                    <Text style={s.gloriaText}>{withSignOfTheCross(GLORIA_IN_EXCELSIS_EP, 'in the glory of God the Father')}</Text>
                  </>
                )}
              </View>
            )}
          </Section>
        </View>

        <View onLayout={markSection('lesson1')}>
          <Section title="The First Lesson">
            <RubricText text="Then shall be read the First Lesson, according to the Table or Calendar." />
            {epFirstRef ? (
              <>
                <RubricText text={'Here beginneth ' + bcpDisplayRef(epFirstRef) + '.'} />
                {epFirstVerses ? (
                  epFirstVerses.map((v) => <BodyText key={`ep1-${v.verse}`} text={`${v.verse} ${v.text}`} />)
                ) : (
                  <RubricText noMark text={`[${bcpDisplayRef(epFirstRef)}]`} />
                )}
                <RubricText text="Here endeth the First Lesson." />
              </>
            ) : (
              <RubricText noMark text="[Lesson for this day — to be added]" />
            )}
          </Section>
        </View>

        <CanticleView canticle={magnificat} />
        <OrDivider />
        <CanticleView canticle={cantateDomini} />
        <OrDivider />
        <CanticleView canticle={bonumEstConfiteri} />

        <View onLayout={markSection('lesson2')}>
          <Section title="The Second Lesson">
            <RubricText text="Then a Lesson of the New Testament, as it is appointed." />
            {epSecondRef ? (
              <>
                <RubricText text={'Here beginneth ' + bcpDisplayRef(epSecondRef) + '.'} />
                {epSecondVerses ? (
                  epSecondVerses.map((v) => <BodyText key={`ep2-${v.verse}`} text={`${v.verse} ${v.text}`} />)
                ) : (
                  <RubricText noMark text={`[${bcpDisplayRef(epSecondRef)}]`} />
                )}
                <RubricText text="Here endeth the Second Lesson." />
              </>
            ) : (
              <RubricText noMark text="[Lesson for this day — to be added]" />
            )}
          </Section>
        </View>

        <CanticleView canticle={nuncDimittis} />
        <OrDivider />
        <CanticleView canticle={deusMisereatur} />
        <OrDivider />
        <CanticleView canticle={benedicAnimaMea} />

        <View onLayout={markSection('creed')}>
          <Section title={creedTitle}>
            <RubricText text={creedRubric} />
            <BodyText
              text={creedText}
              crossAfter={
                creedChoice === 'nicene' ? 'the Resurrection of the dead'
                : creedChoice === 'apostles' ? 'The Resurrection of the body'
                : undefined
              }
            />
            {creedChoice === 'athanasian' && (
              <Text style={{ fontFamily: Typography.serifItalic, fontSize: sizes.rubric, color: colors.inkLight, lineHeight: Math.round(sizes.rubric * 1.55), marginTop: 12 }}>
                * The Athanasian Creed (Quicunque Vult) does not appear in the 1928 American Book of Common Prayer. It is included here as a historical Anglican creed for optional use.
              </Text>
            )}
          </Section>
        </View>
        <Divider />

        <Section title="The Prayers">
          <RubricText text={`And after that, these Prayers following, the People devoutly kneeling; the ${ministerTerm} first pronouncing,`} />
          {leadType === 'priest' ? (
            <>
              <MinisterText text="The Lord be with you." />
              <PeopleText text="And with thy spirit." />
            </>
          ) : (
            <>
              <MinisterText text="O Lord, hear our prayer." />
              <PeopleText text="And let our cry come unto thee." />
            </>
          )}
          <MinisterText text="Let us pray." />
          <View style={s.spacer} />
          <RubricText text="Here, if it hath not already been said, shall follow the Lord's Prayer." />
          <View style={s.spacer} />
          <MinisterText text="O Lord, show thy mercy upon us." />
          <PeopleText text="And grant us thy salvation." />
          <MinisterText text="O Lord, save the State." />
          <PeopleText text="And mercifully hear us when we call upon thee." />
          <MinisterText text="Endue thy Ministers with righteousness." />
          <PeopleText text="And make thy chosen people joyful." />
          <MinisterText text="O Lord, save thy people." />
          <PeopleText text="And bless thine inheritance." />
          <MinisterText text="Give peace in our time, O Lord." />
          <PeopleText text="For it is thou, Lord, only, that makest us dwell in safety." />
          <MinisterText text="O God, make clean our hearts within us." />
          <PeopleText text="And take not thy Holy Spirit from us." />
        </Section>
        <Divider />

        <View onLayout={markSection('collects')}>
          <Section title="The Collect of the Day">
            <RubricText text="Then shall be said the Collect of the Day, and after that the Collects and Prayers following." />
            {properCollects.length > 0 ? (
              properCollects.map((c, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <View style={s.spacer} />}
                  {c.rubric ? <RubricText text={c.rubric} /> : null}
                  <BodyText text={c.text} />
                </React.Fragment>
              ))
            ) : (
              <RubricText noMark text="[Proper Collect — to be added]" />
            )}
            {catholic.collects.map((text, i) => (
              <React.Fragment key={`cath-${i}`}>
                <View style={s.spacer} />
                <BodyText text={text} />
              </React.Fragment>
            ))}
          </Section>
        </View>

        <Section title="A Collect for Peace">
          <BodyText text={collectForPeace} />
        </Section>
        <Section title="A Collect for Aid against Perils">
          <BodyText text={collectForAid} />
        </Section>
        <RubricText text="In places where it may be convenient, here followeth the Anthem." />
        <RubricText text={`The ${ministerTerm} may here end the Evening Prayer with such Prayer, or Prayers, taken out of this Book, as he shall think fit.`} />
        <Divider />

        <Section title="A Prayer for the President of the United States and all in Civil Authority">
          <BodyText text={prayerForPresident} />
        </Section>
        <Section title="A Prayer for the Clergy and People">
          <BodyText text={prayerForClergyAndPeople} />
        </Section>
        <Section title="A Prayer for all Conditions of Men">
          <BodyText text={prayerForAllConditions} />
        </Section>
        <Divider />

        <Section title="A General Thanksgiving">
          <BodyText text={generalThanksgiving} />
          <RubricText text={`Note, That the General Thanksgiving may be said by the Congregation with the ${ministerTerm}.`} />
        </Section>
        <Section title="A Prayer of St. Chrysostom">
          <BodyText text={prayerOfChrysostom} />
        </Section>
        <Section title="The Grace">
          <RubricText noMark text="2 Corinthians 13:14" />
          <BodyText text={theGrace} crossBefore />
        </Section>
        <Divider />

        <View style={s.closing}>
          <Text style={s.closingText}>Here endeth Evening Prayer.</Text>
        </View>
      </ScrollableScreen>

      {/* Section nav modal */}
      <Modal transparent visible={navOpen} animationType="fade" onRequestClose={() => setNavOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setNavOpen(false)}>
          <View style={[styles.navMenu, {
            backgroundColor: colors.tabBar,
            borderColor: colors.rule,
            bottom: fabBottom + 52,
          }]}>
            {NAV_SECTIONS.map((sec) => (
              <TouchableOpacity key={sec.key} onPress={() => scrollToSection(sec.key)} style={styles.navItem}>
                <Text style={{ fontFamily: Typography.serif, fontSize: sizes.body, color: colors.ink }}>
                  {sec.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* Floating section button */}
      <TouchableOpacity
        style={[styles.fab, { bottom: fabBottom, backgroundColor: colors.tabBar, borderColor: colors.rule }]}
        onPress={() => setNavOpen(true)}
        activeOpacity={0.8}
      >
        <Text style={{ fontFamily: Typography.serifBold, fontSize: 18, color: colors.ink }}>§</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-end' },
  navMenu: {
    position: 'absolute',
    right: 20,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 6,
    minWidth: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  navItem: {
    paddingVertical: 11,
    paddingHorizontal: 18,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
});
