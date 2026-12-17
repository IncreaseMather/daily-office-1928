import React from 'react';
import { View, Text } from 'react-native';
import { Typography } from '../theme';
import { useTheme } from '../context/SettingsContext';
import { Divider, useLiturgicalSpelling } from './OfficeSection';
import { decodeHtml } from '../utils/decodeHtml';

interface PsalmEntry {
  psalm: number;
  title: string;
  subtitle?: string;
  text: string;
  /** Section headings within the psalm (Psalm 119), shown above the given verse. */
  sections?: { verse: number; heading: string }[];
}

/** Splits psalm text into chunks, each starting at a section heading present in the text. */
function splitSections(entry: PsalmEntry): { heading?: string; text: string }[] {
  const byVerse = new Map((entry.sections ?? []).map(s => [s.verse, s.heading]));
  if (byVerse.size === 0) return [{ text: entry.text }];
  const chunks: { heading?: string; lines: string[] }[] = [];
  for (const line of entry.text.split('\n')) {
    const m = line.match(/^(\d+)\. /);
    const heading = m ? byVerse.get(parseInt(m[1], 10)) : undefined;
    if (heading || chunks.length === 0) chunks.push({ heading, lines: [] });
    chunks[chunks.length - 1].lines.push(line);
  }
  return chunks.map(c => ({ heading: c.heading, text: c.lines.join('\n') }));
}

const GLORIA = 'GLORY be to the Father, and to the Son, * and to the Holy Ghost;\nAs it was in the beginning, is now, and ever shall be, * world without end. Amen.';

export function PsalmView({ entry, showGloria = true }: { entry: PsalmEntry; showGloria?: boolean }) {
  const { colors, sizes, lineHeights } = useTheme();
  const spell = useLiturgicalSpelling();
  const chunks = splitSections(entry);
  // When the selection opens on a section, its numbered heading stands in for the subtitle.
  const showSubtitle = Boolean(entry.subtitle) && !chunks[0].heading;
  const headingStyle = {
    fontFamily: Typography.serifItalic,
    fontSize: sizes.rubric,
    color: colors.rubric,
    marginBottom: 10,
  } as const;
  return (
    <View style={{ marginBottom: 4 }}>
      <Text style={{
        fontFamily: Typography.serifBold,
        fontSize: sizes.subheading,
        lineHeight: lineHeights.heading,
        color: colors.ink,
        marginBottom: 2,
      }}>{entry.title}</Text>
      {showSubtitle ? (
        <Text style={headingStyle}>{spell(decodeHtml(entry.subtitle!))}</Text>
      ) : null}
      {chunks.map((c, i) => (
        <React.Fragment key={i}>
          {c.heading ? (
            <Text style={[headingStyle, i > 0 ? { marginTop: 6 } : null]}>{c.heading}</Text>
          ) : null}
          <Text style={{
            fontFamily: Typography.serif,
            fontSize: sizes.body,
            lineHeight: lineHeights.body,
            color: colors.ink,
            marginBottom: 6,
          }}>{spell(c.text)}</Text>
        </React.Fragment>
      ))}
      {showGloria ? (
        <Text style={{
          fontFamily: Typography.serifItalic,
          fontSize: sizes.body,
          lineHeight: lineHeights.body,
          color: colors.ink,
          marginTop: 4,
        }}>{spell(GLORIA)}</Text>
      ) : null}
      <Divider />
    </View>
  );
}
