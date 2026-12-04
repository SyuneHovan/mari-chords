// Guitar fingerings for the chord diagrams.
// A shape is six frets from the low E string to the high e: -1 muted, 0 open.
import { noteIndex, splitChord } from './chords.js';

const OPEN = {
  C: [-1, 3, 2, 0, 1, 0], C7: [-1, 3, 2, 3, 1, 0], Cmaj7: [-1, 3, 2, 0, 0, 0], Cadd9: [-1, 3, 2, 0, 3, 0],
  D: [-1, -1, 0, 2, 3, 2], Dm: [-1, -1, 0, 2, 3, 1], D7: [-1, -1, 0, 2, 1, 2], Dm7: [-1, -1, 0, 2, 1, 1],
  Dmaj7: [-1, -1, 0, 2, 2, 2], Dsus4: [-1, -1, 0, 2, 3, 3], Dsus2: [-1, -1, 0, 2, 3, 0],
  E: [0, 2, 2, 1, 0, 0], Em: [0, 2, 2, 0, 0, 0], E7: [0, 2, 0, 1, 0, 0], Em7: [0, 2, 0, 0, 0, 0],
  Esus4: [0, 2, 2, 2, 0, 0], Emaj7: [0, 2, 1, 1, 0, 0],
  F: [1, 3, 3, 2, 1, 1], Fmaj7: [-1, -1, 3, 2, 1, 0], Fm: [1, 3, 3, 1, 1, 1],
  G: [3, 2, 0, 0, 0, 3], G7: [3, 2, 0, 0, 0, 1], Gmaj7: [3, 2, 0, 0, 0, 2],
  A: [-1, 0, 2, 2, 2, 0], Am: [-1, 0, 2, 2, 1, 0], A7: [-1, 0, 2, 0, 2, 0], Am7: [-1, 0, 2, 0, 1, 0],
  Amaj7: [-1, 0, 2, 1, 2, 0], Asus4: [-1, 0, 2, 2, 3, 0], Asus2: [-1, 0, 2, 2, 0, 0],
  B7: [-1, 2, 1, 2, 0, 2],
};

// Barre shapes, moved up the neck: root on the low E string, or on the A string.
const E_SHAPE = { '': [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], 7: [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0], maj7: [0, 2, 1, 1, 0, 0], sus4: [0, 2, 2, 2, 0, 0] };
const A_SHAPE = { '': [-1, 0, 2, 2, 2, 0], m: [-1, 0, 2, 2, 1, 0], 7: [-1, 0, 2, 0, 2, 0], m7: [-1, 0, 2, 0, 1, 0], maj7: [-1, 0, 2, 1, 2, 0], sus4: [-1, 0, 2, 2, 3, 0] };

const move = (shape, by) => shape.map((f) => (f < 0 ? -1 : f + by));

// Returns { frets, approx } or null when the chord is not understood.
export function fingering(chord) {
  const plain = String(chord || '').replace(/^\(|\)$/g, '').split('/')[0].replace(/^([A-H])/, (n) => (n === 'H' ? 'B' : n));
  if (OPEN[plain]) return { frets: OPEN[plain], approx: false };
  const p = splitChord(plain);
  if (!p) return null;
  const quality = (p.minor ? 'm' : '') + (p.maj7 ? 'maj7' : p.seven ? '7' : '');
  const key = p.sus4 && !quality ? 'sus4' : E_SHAPE[quality] ? quality : p.minor ? 'm' : '';
  const n = noteIndex(p.root + p.acc);
  const onE = (n - 4 + 12) % 12 || 12;
  const onA = (n - 9 + 12) % 12 || 12;
  const frets = onE <= onA ? move(E_SHAPE[key], onE) : move(A_SHAPE[key], onA);
  return { frets, approx: Boolean(p.extra) || key !== (p.sus4 && !quality ? 'sus4' : quality) };
}
