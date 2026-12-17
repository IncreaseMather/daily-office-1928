import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, DarkColors, PinkColors, Typography, FontScales } from '../theme';
import { setKittenMeowEnabled } from '../audio/kittenMeow';

export type LeadType = 'priest' | 'lay';
export type PriestAbsolutionForm = 'declaratory' | 'precatory';
export type LayAbsolution = 'kyrie' | 'trinity21';
export type CreedChoice = 'apostles' | 'nicene' | 'athanasian';
export type FontSize = 'small' | 'medium' | 'large';
export type BibleTranslation = 'kjv' | 'rsv' | 'esv' | 'nasb' | 'nkjv';
export type DeuterocanonTranslation = 'kjv' | 'rsv';

const K = {
  LEAD_TYPE:         '@s/leadType',
  PRIEST_ABS:        '@s/priestAbs',
  LAY_ABS:           '@s/layAbs',
  CREED:             '@s/creed',
  SHORTER_FORM:        '@s/shorterForm',
  SHORTER_FORM_PSALMS: '@s/shorterFormPsalms',
  CATHOLIC_FEASTS:     '@s/catholicFeasts',
  ARCHAIC_SPELLING:    '@s/archaicSpelling',
  PINK_MODE:           '@s/pinkMode',
  DARK_MODE:         '@s/darkMode',
  FONT_SIZE:         '@s/fontSize',
  MP_ENABLED:        '@s/mpEnabled',
  MP_TIME:           '@s/mpTime',
  EP_ENABLED:        '@s/epEnabled',
  EP_TIME:           '@s/epTime',
  LITANY_ENABLED:    '@s/litanyEnabled',
  LITANY_DAYS:       '@s/litanyDays',
  BIBLE_TRANSLATION:        '@s/bibleTranslation',
  DEUTEROCANON_TRANSLATION: '@s/deuterocanonTranslation',
};

interface SettingsContextValue {
  leadType: LeadType;
  setLeadType: (v: LeadType) => void;
  priestAbsolutionForm: PriestAbsolutionForm;
  setPriestAbsolutionForm: (v: PriestAbsolutionForm) => void;
  layAbsolution: LayAbsolution;
  setLayAbsolution: (v: LayAbsolution) => void;
  creedChoice: CreedChoice;
  setCreedChoice: (v: CreedChoice) => void;
  shorterForm: boolean;
  setShorterForm: (v: boolean) => void;
  shorterFormPsalms: boolean;
  setShorterFormPsalms: (v: boolean) => void;
  catholicFeasts: boolean;
  setCatholicFeasts: (v: boolean) => void;
  archaicSpelling: boolean;
  setArchaicSpelling: (v: boolean) => void;
  pinkMode: boolean;
  setPinkMode: (v: boolean) => void;
  darkMode: boolean;
  setDarkMode: (v: boolean) => void;
  fontSize: FontSize;
  setFontSize: (v: FontSize) => void;
  mpReminderEnabled: boolean;
  setMpReminderEnabled: (v: boolean) => void;
  mpReminderTime: string;
  setMpReminderTime: (v: string) => void;
  epReminderEnabled: boolean;
  setEpReminderEnabled: (v: boolean) => void;
  epReminderTime: string;
  setEpReminderTime: (v: string) => void;
  litanyEnabled: boolean;
  setLitanyEnabled: (v: boolean) => void;
  litanyDays: number[];
  setLitanyDays: (v: number[]) => void;
  bibleTranslation: BibleTranslation;
  setBibleTranslation: (v: BibleTranslation) => void;
  deuterocanonTranslation: DeuterocanonTranslation;
  setDeuterocanonTranslation: (v: DeuterocanonTranslation) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function persist(key: string, value: string) {
  AsyncStorage.setItem(key, value).catch(() => {});
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [leadType, setLeadTypeS]               = useState<LeadType>('priest');
  const [priestAbsolutionForm, setPriestAbsS]  = useState<PriestAbsolutionForm>('declaratory');
  const [layAbsolution, setLayAbsS]            = useState<LayAbsolution>('trinity21');
  const [creedChoice, setCreedS]               = useState<CreedChoice>('apostles');
  const [shorterForm, setShorterS]             = useState(false);
  const [shorterFormPsalms, setShorterPsalmsS] = useState(false);
  const [catholicFeasts, setCatholicFeastsS]   = useState(false);
  const [archaicSpelling, setArchaicSpellingS] = useState(false);
  const [pinkMode, setPinkS]                   = useState(false);
  const [darkMode, setDarkS]                   = useState(false);
  const [fontSize, setFontS]                   = useState<FontSize>('medium');
  const [mpReminderEnabled, setMpEnabledS]     = useState(false);
  const [mpReminderTime, setMpTimeS]           = useState('07:00');
  const [epReminderEnabled, setEpEnabledS]     = useState(false);
  const [epReminderTime, setEpTimeS]           = useState('18:00');
  const [litanyEnabled, setLitanyS]            = useState(false);
  const [litanyDays, setLitanyDaysS]           = useState<number[]>([0, 3, 5]);
  const [bibleTranslation, setBibleTransS]          = useState<BibleTranslation>('kjv');
  const [deuterocanonTranslation, setDeuterocanonS] = useState<DeuterocanonTranslation>('kjv');

  useEffect(() => {
    AsyncStorage.multiGet(Object.values(K)).then((pairs) => {
      try {
        const m = Object.fromEntries(pairs) as Record<string, string | null>;
        if (m[K.LEAD_TYPE])    setLeadTypeS(m[K.LEAD_TYPE] as LeadType);
        if (m[K.PRIEST_ABS])   setPriestAbsS(m[K.PRIEST_ABS] as PriestAbsolutionForm);
        if (m[K.LAY_ABS])      setLayAbsS(m[K.LAY_ABS] as LayAbsolution);
        if (m[K.CREED])        setCreedS(m[K.CREED] as CreedChoice);
        if (m[K.SHORTER_FORM])        setShorterS(m[K.SHORTER_FORM] === 'true');
        if (m[K.SHORTER_FORM_PSALMS]) setShorterPsalmsS(m[K.SHORTER_FORM_PSALMS] === 'true');
        if (m[K.CATHOLIC_FEASTS])     setCatholicFeastsS(m[K.CATHOLIC_FEASTS] === 'true');
        if (m[K.ARCHAIC_SPELLING])    setArchaicSpellingS(m[K.ARCHAIC_SPELLING] === 'true');
        if (m[K.PINK_MODE])           setPinkS(m[K.PINK_MODE] === 'true');
        if (m[K.DARK_MODE])    setDarkS(m[K.DARK_MODE] === 'true');
        if (m[K.FONT_SIZE])    setFontS(m[K.FONT_SIZE] as FontSize);
        if (m[K.MP_ENABLED])   setMpEnabledS(m[K.MP_ENABLED] === 'true');
        if (m[K.MP_TIME])      setMpTimeS(m[K.MP_TIME]!);
        if (m[K.EP_ENABLED])      setEpEnabledS(m[K.EP_ENABLED] === 'true');
        if (m[K.EP_TIME])         setEpTimeS(m[K.EP_TIME]!);
        if (m[K.LITANY_ENABLED])      setLitanyS(m[K.LITANY_ENABLED] === 'true');
        if (m[K.LITANY_DAYS])        { try { setLitanyDaysS(JSON.parse(m[K.LITANY_DAYS]!)); } catch {} }
        if (m[K.BIBLE_TRANSLATION])        setBibleTransS(m[K.BIBLE_TRANSLATION] as BibleTranslation);
        if (m[K.DEUTEROCANON_TRANSLATION]) setDeuterocanonS(m[K.DEUTEROCANON_TRANSLATION] as DeuterocanonTranslation);
      } catch {
        // Corrupt or unexpected storage values — silently fall back to defaults
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setKittenMeowEnabled(pinkMode);
  }, [pinkMode]);

  const setLeadType              = (v: LeadType)              => { setLeadTypeS(v);  persist(K.LEAD_TYPE, v); };
  const setPriestAbsolutionForm  = (v: PriestAbsolutionForm)  => { setPriestAbsS(v); persist(K.PRIEST_ABS, v); };
  const setLayAbsolution         = (v: LayAbsolution)         => { setLayAbsS(v);    persist(K.LAY_ABS, v); };
  const setCreedChoice           = (v: CreedChoice)           => { setCreedS(v);     persist(K.CREED, v); };
  const setShorterForm           = (v: boolean)               => { setShorterS(v);       persist(K.SHORTER_FORM, String(v)); };
  const setShorterFormPsalms     = (v: boolean)               => { setShorterPsalmsS(v); persist(K.SHORTER_FORM_PSALMS, String(v)); };
  const setCatholicFeasts        = (v: boolean)               => { setCatholicFeastsS(v); persist(K.CATHOLIC_FEASTS, String(v)); };
  const setArchaicSpelling       = (v: boolean)               => { setArchaicSpellingS(v); persist(K.ARCHAIC_SPELLING, String(v)); };
  const setPinkMode              = (v: boolean)               => { setPinkS(v); setKittenMeowEnabled(v); persist(K.PINK_MODE, String(v)); };
  const setDarkMode              = (v: boolean)               => { setDarkS(v);      persist(K.DARK_MODE, String(v)); };
  const setFontSize              = (v: FontSize)              => { setFontS(v);      persist(K.FONT_SIZE, v); };
  const setMpReminderEnabled     = (v: boolean)               => { setMpEnabledS(v); persist(K.MP_ENABLED, String(v)); };
  const setMpReminderTime        = (v: string)                => { setMpTimeS(v);    persist(K.MP_TIME, v); };
  const setEpReminderEnabled     = (v: boolean)               => { setEpEnabledS(v); persist(K.EP_ENABLED, String(v)); };
  const setEpReminderTime        = (v: string)                => { setEpTimeS(v);    persist(K.EP_TIME, v); };
  const setLitanyEnabled         = (v: boolean)               => { setLitanyS(v);          persist(K.LITANY_ENABLED, String(v)); };
  const setLitanyDays            = (v: number[])              => { setLitanyDaysS(v);      persist(K.LITANY_DAYS, JSON.stringify(v)); };
  const setBibleTranslation         = (v: BibleTranslation)         => { setBibleTransS(v);      persist(K.BIBLE_TRANSLATION, v); };
  const setDeuterocanonTranslation  = (v: DeuterocanonTranslation)  => { setDeuterocanonS(v);   persist(K.DEUTEROCANON_TRANSLATION, v); };

  return (
    <SettingsContext.Provider value={{
      leadType, setLeadType,
      priestAbsolutionForm, setPriestAbsolutionForm,
      layAbsolution, setLayAbsolution,
      creedChoice, setCreedChoice,
      shorterForm, setShorterForm,
      shorterFormPsalms, setShorterFormPsalms,
      catholicFeasts, setCatholicFeasts,
      archaicSpelling, setArchaicSpelling,
      pinkMode, setPinkMode,
      darkMode, setDarkMode,
      fontSize, setFontSize,
      mpReminderEnabled, setMpReminderEnabled,
      mpReminderTime, setMpReminderTime,
      epReminderEnabled, setEpReminderEnabled,
      epReminderTime, setEpReminderTime,
      litanyEnabled, setLitanyEnabled,
      litanyDays, setLitanyDays,
      bibleTranslation, setBibleTranslation,
      deuterocanonTranslation, setDeuterocanonTranslation,
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}

/** Returns dynamic colors and scaled font sizes for the current theme settings. */
export function useTheme() {
  const { darkMode, fontSize, pinkMode } = useSettings();
  const scale = FontScales[fontSize];
  const colors = pinkMode ? PinkColors : darkMode ? DarkColors : Colors;
  return {
    colors,
    scale,
    isDark: pinkMode ? false : darkMode,
    pinkMode,
    sizes: {
      heading:    Math.round(Typography.sizes.heading    * scale),
      subheading: Math.round(Typography.sizes.subheading * scale),
      body:       Math.round(Typography.sizes.body       * scale),
      rubric:     Math.round(Typography.sizes.rubric     * scale),
      label:      Math.round(Typography.sizes.label      * scale),
    },
    lineHeights: {
      heading: Math.round(Typography.lineHeights.heading * scale),
      body:    Math.round(Typography.lineHeights.body    * scale),
      rubric:  Math.round(Typography.lineHeights.rubric  * scale),
    },
  };
}
