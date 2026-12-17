// Adds the 22 section headings of Psalm 119 (1928 BCP) to each Psalm 119
// portion in src/data/psalms.json as `sections: [{ verse, heading }]`.
// PsalmView shows each heading above its verse. Idempotent.
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../src/data/psalms.json');
const LATIN = [
  'Beati immaculati.', 'In quo corrigit?', 'Retribue servo tuo.', 'Adhaesit pavimento.',
  'Legem pone.', 'Et veniat super me.', 'Memor esto verbi tui.', 'Portio mea, Domine.',
  'Bonitatem fecisti.', 'Manus tuae fecerunt me.', 'Defecit anima mea.', 'In aeternum, Domine.',
  'Quomodo dilexi!', 'Lucerna pedibus meis.', 'Iniquos odio habui.', 'Feci judicium.',
  'Mirabilia.', 'Justus es, Domine.', 'Clamavi in toto corde meo.', 'Vide humilitatem.',
  'Principes persecuti sunt.', 'Appropinquet deprecatio.',
];
const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII'];
const sections = LATIN.map((l, i) => ({ verse: i * 8 + 1, heading: `${ROMAN[i]}. ${l}` }));
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
let n = 0;
for (const day of Object.values(data))
  for (const s of ['morning', 'evening'])
    for (const e of day[s]?.verses ?? [])
      if (e.psalm === 119) { e.sections = sections; n++; }
fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log(`sections added to ${n} Psalm 119 portions`);
