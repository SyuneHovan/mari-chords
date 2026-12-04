// Turning song text into lyrics ([[{ word, chords }]]) and back.
//
// Two ways of writing chords are understood, and may be mixed:
//   1. Chords on their own line above the words, as on most chord sites:
//          Am        C
//          They say home is where
//   2. Chords in brackets right before a word:  [Am]They say [C]home

const CHORD =
  /^\(?[A-H][#b]?(?:maj|min|m|M|dim|aug|sus|add|\+|°|ø|-)?\d*(?:(?:maj|sus|add|dim|aug|b|#|\+|-)?\d+)*\+?(?:\((?:[b#+-]?\d+|add\d+|sus\d?)\))?(?:\/[A-H][#b]?)?\)?$/;
const FILLER = /^(?:[.․…]+|\||\/+|-+|–|x\d+|\d+x|\(x?\d+x?\)|×\d+|\d+×|\d+|X|N\.?C\.?|\.+|:|\|\||%)$/i;
// Words that may stand among chords: "Am intro", "D E F main riff".
const CHORD_WORDS = /^(?:intro|outro|riff|main|solo|bridge|coda|end|проигрыш|вступление|соло|ինտրո|ռիֆ|սոլո|կոդա)[:։]?$/i;
const LABEL = /^([^\s:\d][^\s:]{0,19})[:։]$/; // "Intro:", "Կրկներգ:"

export const isChord = (token) => CHORD.test(token);

// A chord as people write it in chats: "Am.", "C։", "....H7" (dots used as spacing).
// Returns the chord and how far into the token it starts, or null.
function chordToken(token) {
  const lead = /^[.,·…․]+/.exec(token);
  const off = lead ? lead[0].length : 0;
  let chord = token.slice(off).replace(/[.,;:։․]+$/, '');
  chord = chord.replace(/^#([A-H])/, '$1#').replace(/^([a-h])([#b])/, (_, n, a) => n.toUpperCase() + a); // "#F", "f#"
  return chord && isChord(chord) ? { chord, off } : null;
}

// "Intro:Am" → ["Intro:", "Am"]; other tokens unchanged.
function splitLabel(token) {
  const m = /^([^\s:\d][^\s:]{0,19}[:։])(.+)$/.exec(token);
  return m && chordToken(m[2]) ? [m[1], m[2]] : [token];
}

// Tokens of a line with the column each starts at.
function tokensWithColumns(line) {
  const out = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(line))) {
    const parts = splitLabel(m[0]);
    out.push({ text: parts[0], col: m.index });
    if (parts[1]) out.push({ text: parts[1], col: m.index + parts[0].length });
  }
  return out;
}

// A line of chords only, perhaps after a label: "Intro: Am B7 Em C." or "Am .... H7 2x".
function readChordLine(line) {
  // "E..........Cm": dots used as spacing between two chords.
  const tokens = tokensWithColumns(line).flatMap((t) => {
    const parts = t.text.split(/([.․…]{3,})/);
    if (parts.length < 3) return [t];
    const out = [];
    let col = t.col;
    for (const p of parts) {
      if (p && !/^[.․…]+$/.test(p)) out.push({ text: p, col });
      col += p.length;
    }
    return out;
  });
  if (!tokens.length) return null;
  let label = '';
  if (LABEL.test(tokens[0].text) && !chordToken(tokens[0].text)) label = tokens.shift().text;
  const chords = [];
  const words = [];
  for (const t of tokens) {
    const c = chordToken(t.text);
    if (c) {
      chords.push({ text: c.chord, col: t.col + c.off });
      continue;
    }
    // "(Em,C,B,Am)": several chords in one token.
    const list = t.text.replace(/^\(|\)[.,]?$/g, '').split(',').filter(Boolean);
    if (list.length > 1 && list.every((x) => chordToken(x))) {
      list.forEach((x) => chords.push({ text: chordToken(x).chord, col: t.col }));
    } else if (CHORD_WORDS.test(t.text)) words.push(t.text);
    else if (!FILLER.test(t.text)) return null;
  }
  if (words.length) label = [label, ...words].filter(Boolean).join(' ');
  return chords.length ? { label, chords } : null;
}

export const isChordLine = (line) => Boolean(readChordLine(line));

// A line that carries chords in any form: a chord line, or chords among the words.
export const lineHasChords = (line) =>
  isChordLine(line) || hasInlineChords(line) || wordLine(line).some((w) => w.chords.length);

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

// Armenian or Russian words: Latin chord names among them can only be chords.
const NON_LATIN = /[\u0531-\u058F\u0400-\u04FF]/;

// In Armenian or Russian lines, chord names standing among the words become chords
// of the word after them (or of the last word, at the end of the line).
function foldInlineChords(line, words) {
  if (!NON_LATIN.test(line)) return words;
  const out = [];
  let pending = [];
  for (const w of words) {
    const c = /^[.,…․#]*[A-Ha-h]/.test(w.word) ? chordToken(w.word) : null;
    if (c && (/^[A-H#.,…․]/.test(w.word))) {
      pending.push(...w.chords, c.chord);
      continue;
    }
    out.push({ word: w.word, chords: [...pending, ...w.chords] });
    pending = [];
  }
  if (pending.length) {
    if (out.length) out[out.length - 1].chords.push(...pending);
    else out.push({ word: '', chords: pending });
  }
  return out;
}

// A line of words. In Armenian or Russian lines a chord written between the words
// ("Էս գիշեր Am աշնան գիշեր Dm") belongs to the word after it.
function wordLine(line) {
  const words = foldInlineChords(line, line.trim().split(/\s+/).map(inlineWord));
  // "[Dm] [C] [F] [Am]": chords with no words are one group, like a chord line.
  if (words.length > 1 && words.every((w) => !w.word && w.chords.length)) {
    return [{ word: '', chords: words.flatMap((w) => w.chords) }];
  }
  return words;
}

export function parseSongText(text = '') {
  const lines = text
    .replace(/\r/g, '')
    .replace(/\t/g, '    ')
    .replace(/\u00a0/g, ' ')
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

    const chordLine = readChordLine(line);
    if (chordLine) {
      const { label, chords } = chordLine;
      const next = lines[i + 1];
      // A short line ending in ":" ("Комментарий автора:") or a line in brackets is not words to play over.
      const nextIsLabel =
        next !== undefined &&
        ((/[:։]\s*$/.test(next) && next.trim().split(/\s+/).length <= 3) ||
          /^\s*\(.*\)\s*$/.test(next)); // "(Мы топили снег)": backing vocals or a note
      if (!label && next !== undefined && next.trim() && !nextIsLabel && !isChordLine(next) && !hasInlineChords(next)) {
        // Put each chord on the word it stands above.
        const words = tokensWithColumns(next).map((t) => ({ word: t.text, chords: [], col: t.col }));
        for (const c of chords) {
          let target = words[0];
          for (const w of words) if (w.col <= c.col) target = w;
          target.chords.push(c.text);
        }
        result.push(foldInlineChords(next, words.map(({ word, chords }) => ({ word, chords }))));
        i++;
      } else {
        // A line of chords alone (intro, solo…), with its label if it has one.
        result.push([{ word: label, chords: chords.map((c) => c.text) }]);
      }
      continue;
    }

    result.push(wordLine(line));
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
    // Lines the parser would not put chords on (in brackets, or a short "label:")
    // keep their chords inline, so they survive a trip through the text box.
    const t = words.trim();
    if (chords.trim() && (/^\(.*\)$/.test(t) || (/[:։]$/.test(t) && t.split(/\s+/).length <= 3))) {
      out.push(line.map(({ word = '', chords: cs = [] }) => cs.map((c) => `[${c}]`).join('') + word).join(' '));
      continue;
    }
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
