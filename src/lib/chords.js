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

export function isChordLine(line) {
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

// Transposing by semitones. Keeps the way the chord was written (# or b).
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const COMMON = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
const NOTE = /^([A-H])(#|b)?/;

export function noteIndex(note) {
  const m = NOTE.exec(note || '');
  if (!m) return null;
  return (BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
}

function shiftNote(note, steps) {
  const m = NOTE.exec(note);
  if (!m) return note;
  const n = (noteIndex(note) + steps + 120) % 12;
  const table = m[2] === '#' ? SHARP : m[2] === 'b' ? FLAT : COMMON;
  return table[n] + note.slice(m[0].length);
}

export function transposeChord(chord, steps) {
  if (!steps || !chord || !NOTE.test(chord.replace(/^\(/, ''))) return chord;
  const open = chord.startsWith('(') ? '(' : '';
  const body = open ? chord.slice(1) : chord;
  const slash = body.indexOf('/');
  if (slash > 0 && NOTE.test(body.slice(slash + 1))) {
    return open + shiftNote(body.slice(0, slash), steps) + '/' + shiftNote(body.slice(slash + 1), steps);
  }
  return open + shiftNote(body, steps);
}

export function firstChord(lyrics = []) {
  for (const line of lyrics || []) for (const w of line || []) if (w.chords?.length) return w.chords[0];
  return '';
}

// A chord split into parts, for the chord keyboard.
export function splitChord(chord = '') {
  const m = /^([A-H])([#b]?)(.*?)(?:\/([A-H][#b]?))?$/.exec(chord);
  if (!m) return null;
  let rest = m[3];
  const take = (re) => {
    const found = re.test(rest);
    rest = rest.replace(re, '');
    return found;
  };
  const minor = take(/^m(?!aj)/);
  const maj7 = take(/maj7/);
  const seven = !maj7 && take(/7/);
  const sus4 = take(/sus4/);
  return { root: m[1], acc: m[2], minor, maj7, seven, sus4, extra: rest, bass: m[4] || '' };
}

export function joinChord(p) {
  return (
    p.root + p.acc + (p.minor ? 'm' : '') + (p.maj7 ? 'maj7' : p.seven ? '7' : '') + (p.sus4 ? 'sus4' : '') +
    (p.extra || '') + (p.bass ? '/' + p.bass : '')
  );
}
