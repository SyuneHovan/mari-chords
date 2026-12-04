// Turning song text into lyrics ([[{ word, chords }]]) and back.
//
// Two ways of writing chords are understood, and may be mixed:
//   1. Chords on their own line above the words, as on most chord sites:
//          Am        C
//          They say home is where
//   2. Chords in brackets right before a word:  [Am]They say [C]home

const CHORD =
  /^\(?[A-H][#b]?(?:maj|min|m|M|dim|aug|sus|add|\+|°|ø|-)?\d*(?:(?:maj|sus|add|dim|aug|b|#|\+|-)?\d+)*\+?(?:\/[A-H][#b]?)?\)?$/;
const FILLER = /^(?:\||\/|-+|x\d+|\(x\d+\)|×\d+|N\.?C\.?|\.\.\.|:|\|\||%)$/i;

export const isChord = (token) => CHORD.test(token);

function isChordLine(line) {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  return tokens.some(isChord) && tokens.every((t) => isChord(t) || FILLER.test(t));
}

// Tokens of a line with the column each starts at.
function tokensWithColumns(line) {
  const out = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(line))) out.push({ text: m[0], col: m.index });
  return out;
}

// "[Am]They" → { word: "They", chords: ["Am"] }. Brackets that are not chords stay as text.
function inlineWord(token) {
  const chords = [];
  const word = token.replace(/\[([^\]]+)\]/g, (all, c) => {
    if (!isChord(c.trim())) return all;
    chords.push(c.trim());
    return '';
  });
  return { word, chords };
}

const hasInlineChords = (line) =>
  /\[([^\]]+)\]/.test(line) && [...line.matchAll(/\[([^\]]+)\]/g)].some((m) => isChord(m[1].trim()));

export function parseSongText(text = '') {
  const lines = text
    .replace(/\r/g, '')
    .replace(/\t/g, '    ')
    .replace(/ /g, ' ')
    .split('\n');
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  while (lines.length && !lines[0].trim()) lines.shift();

  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (!line.trim()) {
      // Keep one blank line between verses.
      if (result.length && result[result.length - 1].length) result.push([]);
      continue;
    }

    if (isChordLine(line)) {
      const chords = tokensWithColumns(line).filter((t) => isChord(t.text));
      const next = lines[i + 1];
      if (next !== undefined && next.trim() && !isChordLine(next) && !hasInlineChords(next)) {
        // Put each chord on the word it stands above.
        const words = tokensWithColumns(next).map((t) => ({ word: t.text, chords: [], col: t.col }));
        for (const c of chords) {
          let target = words[0];
          for (const w of words) if (w.col <= c.col) target = w;
          target.chords.push(c.text);
        }
        result.push(words.map(({ word, chords }) => ({ word, chords })));
        i++;
      } else {
        // A line of chords alone (intro, solo…).
        result.push([{ word: '', chords: chords.map((c) => c.text) }]);
      }
      continue;
    }

    result.push(line.trim().split(/\s+/).map(inlineWord));
  }
  return result;
}

// The reverse: chords on their own line above the words.
export function songToText(lyrics = []) {
  const out = [];
  for (const line of lyrics) {
    if (!line || !line.length) {
      out.push('');
      continue;
    }
    let words = '';
    let chords = '';
    line.forEach(({ word = '', chords: cs = [] }, i) => {
      if (i > 0) words += ' ';
      // Leave room so a long chord never reaches over the next word.
      if (chords.length > words.length) words = words.padEnd(chords.length);
      if (cs.length) {
        const label = cs.join(' ');
        chords = chords.padEnd(words.length) + label + ' ';
      }
      words += word;
    });
    if (chords.trim()) out.push(chords.trimEnd());
    if (words.trim()) out.push(words.trimEnd());
  }
  return out.join('\n');
}

export function chordsInSong(lyrics = []) {
  const seen = new Set();
  (lyrics || []).forEach((line) => (line || []).forEach((w) => (w.chords || []).forEach((c) => seen.add(c))));
  return [...seen];
}
