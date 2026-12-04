// Chord helpers: transposing, and the [Am]text format used in the editor.

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
// For natural notes: the spellings guitarists usually write.
const COMMON = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };

const NOTE = /^([A-H])(#|b)?/;

function shiftNote(note, steps) {
  const m = NOTE.exec(note);
  if (!m) return note;
  const [, letter, acc] = m;
  let n = BASE[letter] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0);
  n = (((n + steps) % 12) + 12) % 12;
  const table = acc === '#' ? SHARP : acc === 'b' ? FLAT : COMMON;
  return table[n] + note.slice(m[0].length);
}

export function transposeChord(chord, steps) {
  if (!steps || !NOTE.test(chord)) return chord;
  const slash = chord.indexOf('/');
  if (slash > 0 && NOTE.test(chord.slice(slash + 1))) {
    return shiftNote(chord.slice(0, slash), steps) + '/' + shiftNote(chord.slice(slash + 1), steps);
  }
  return shiftNote(chord, steps);
}

// lyrics: [[{ word, chords: [] }]] → text with chords in brackets before each word.
export function lyricsToText(lyrics = []) {
  return lyrics
    .map((line) =>
      (line || [])
        .map(({ word = '', chords = [] }) => chords.map((c) => `[${c}]`).join('') + word)
        .join(' ')
    )
    .join('\n');
}

// The reverse of lyricsToText. Any [chord] inside a word belongs to that word.
export function textToLyrics(text = '') {
  const lines = text.replace(/\r/g, '').split('\n');
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.map((line) =>
    line
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => {
        const chords = [];
        const word = token.replace(/\[([^\]]*)\]/g, (_, c) => {
          if (c.trim()) chords.push(c.trim());
          return '';
        });
        return { word, chords };
      })
  );
}

export function countChords(lyrics = []) {
  const set = new Set();
  lyrics.forEach((line) => line.forEach((w) => w.chords.forEach((c) => set.add(c))));
  return [...set];
}
