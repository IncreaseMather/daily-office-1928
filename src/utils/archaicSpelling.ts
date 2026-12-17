/**
 * Archaic ("-ick") spellings for the liturgical texts.
 *
 * The 1928 American Prayer Book prints "Catholic", "Apostolic", "music".
 * The 1662 Book of Common Prayer, and the printings before it, spelled these
 * words with a final "-ck": "Catholick", "Apostolick", "musick".
 *
 * This is a curated list, not a blanket "-ic" → "-ick" rule: each entry is a
 * word that actually occurs in the app's liturgical texts AND is attested with
 * the "-ick" spelling in 1662-era prayer-book printings. Words such as
 * "angelic", "Slavic" or proper names like "Dominic" are deliberately left out.
 *
 * Matching is on whole words only, so "Catholicism" or "Apostolical" are never
 * touched. Other spellings (including the accent on "blessèd") are left alone.
 */

/** Modern (1928) spelling → archaic (1662-era) spelling, all lower case. */
export const ARCHAIC_SPELLINGS: Readonly<Record<string, string>> = {
  // Creeds (Apostles', Nicene, Athanasian) and several collects in the
  // Catholic feast-day additions.
  catholic: 'catholick',
  // Nicene Creed ("one Catholic and Apostolic Church") and Catholic
  // feast-day collects.
  apostolic: 'apostolick',
  // Psalm 71:20 ("playing upon an instrument of music"), and the collect for
  // St Dunstan in the Catholic feast-day additions.
  music: 'musick',
};

function buildPattern(words: string[]): RegExp {
  // Longest first so that no shorter entry can pre-empt a longer one.
  const alternation = [...words].sort((a, b) => b.length - a.length).join('|');
  return new RegExp(`\\b(?:${alternation})\\b`, 'gi');
}

const TO_ARCHAIC = buildPattern(Object.keys(ARCHAIC_SPELLINGS));

/** Render `replacement` (lower case) in the same case pattern as `original`. */
function matchCase(original: string, replacement: string): string {
  if (original.length > 1 && original === original.toUpperCase()) {
    return replacement.toUpperCase();
  }
  if (original[0] === original[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function replaceWords(text: string, pattern: RegExp, map: Readonly<Record<string, string>>): string {
  if (!text) return text;
  return text.replace(pattern, (word) => {
    const target = map[word.toLowerCase()];
    return target ? matchCase(word, target) : word;
  });
}

/** "the holy Catholic Church" → "the holy Catholick Church". Case is preserved. */
export function toArchaicSpelling(text: string): string {
  return replaceWords(text, TO_ARCHAIC, ARCHAIC_SPELLINGS);
}

/**
 * Apply the user's spelling preference: archaic "-ick" spellings when
 * `archaic` is true; otherwise the text as the 1928 book prints it.
 */
export function applySpelling(text: string, archaic: boolean): string {
  return archaic ? toArchaicSpelling(text) : text;
}
