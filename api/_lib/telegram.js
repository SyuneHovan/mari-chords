// Reading songs out of Telegram posts.
import { createHash } from 'crypto';
import { chordsInSong, isChordLine, lineHasChords, parseSongText } from '../../src/lib/chords.js';

// The secret Telegram sends back with every update, derived from the bot token
// so there is no extra setting to keep.
export function webhookSecret() {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  return createHash('sha256').update('kitaryoq:' + token).digest('hex').slice(0, 48);
}

export function guessKind(text) {
  if (/[Ա-և]/.test(text)) return 'arm';
  if (/[Ѐ-ӿ]/.test(text)) return 'rus';
  return null;
}

const tidy = (s) =>
  s
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')
    .replace(/^[\s«"'“„*_<]+|[\s»"'”*_>]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// Lines that are notes about playing, not a title: capo, rhythm, tuning, [Intro]…
const NOTE_LINE = /^\s*\[?\s*(\[.*\]|\(.*\)|capo|կապո|կապօ|каподастр|ռիթմ|ритм|ritm|rhythm|бой|строй|tuning|\d+\s*(լադ|лад)|intro|outro|verse|chorus|bridge|куплет|припев|կրկներգ|տուն\s*\d|\d+\.?\s*$)/i;
// Album and track lines are dropped; "Song: Name" gives the name.
const META_LINE = /^\s*\W*\s*(album|ալբոմ|альбом|track|трек|թրեք)\s*[:։]/iu;
const SONG_FIELD = /^\s*\W*\s*(song|երգ|песня|название)\s*[:։]\s*(.+)$/iu;
// A playing note stuck to the name: "Դու. կապո 2 րդ լ", "Արի՜ ( 3 լադ capo )".
const NOTE_TAIL = /\s*(?:[.,]\s*|\(\s*)?(?:\d+\s*(?:լադ|лад)\s*)?(?:capo|կապո|կապօ|каподастр)[^)]*\)?\s*$/i;
// A header left over from copying a forwarded message: "Name, [Dec 13, 2024 at 17:29]".
const COPY_HEADER = /\[\w{3} \d{1,2}, \d{4} at \d{1,2}:\d{2}\]/;

const LETTERS = /[A-Za-z\u0531-\u0587\u0400-\u04FF]/;
// "ԳԻՇԵՐՎԱ ԱՍՏՂԱԶԱՐԴ ՆԿԱՐՈՒՄ" → "Գիշերվա աստղազարդ նկարում".
function calmCaps(s) {
  const letters = s.replace(/[^A-Za-z\u0531-\u0587\u0400-\u04FF]/g, '');
  if (letters.length < 4 || letters !== letters.toLocaleUpperCase()) return s;
  const lower = s.toLocaleLowerCase();
  const i = lower.search(LETTERS);
  return i < 0 ? lower : lower.slice(0, i) + lower[i].toLocaleUpperCase() + lower.slice(i + 1);
}

// The first sung line, as a name for songs posted without one.
function firstLine(lyrics) {
  const line = lyrics.find((l) => {
    const words = l.map((w) => w.word).filter(Boolean);
    if (!words.some((w) => LETTERS.test(w))) return false;
    if (l.length === 1 && l[0].chords.length) return false; // "Intro: Am B7"
    return !NOTE_LINE.test(words.join(' '));
  });
  if (!line) return '';
  const words = line.map((w) => w.word).filter(Boolean);
  const name = words.slice(0, 6).join(' ').replace(/[\s,.:;։՝`]+$/, '');
  return words.length > 6 ? name + '…' : name;
}

// A post becomes { name, lyrics } when it has chords; anything else is chat.
// The name is the first line when that line is not chords or a playing note,
// else the first sung line. "Name - Topic" loses the topic part.
export function parsePost(text, topic = '') {
  if (!text) return null;
  let lines = text
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => !/^\s*#\S+(\s+#\S+)*\s*$/.test(l) && !COPY_HEADER.test(l) && !META_LINE.test(l));

  let name = '';
  const field = lines.findIndex((l, i) => i < 6 && SONG_FIELD.test(l));
  if (field >= 0) {
    name = SONG_FIELD.exec(lines[field])[2];
    lines.splice(field, 1);
  }
  while (lines.length && !lines[0].trim()) lines.shift();
  if (lines.length < 2) return null;

  // The first line is the name when it reads like one: not chords, not a note,
  // short, and set apart (a blank line or chords follow), or written in capitals.
  if (!name) {
    const first = lines[0].trim();
    let next = 1;
    while (next < lines.length && !lines[next].trim()) next++;
    const apart = next > 1 || (lines[next] && (isChordLine(lines[next]) || NOTE_LINE.test(lines[next])));
    const caps = calmCaps(first) !== first;
    if (!lineHasChords(first) && !NOTE_LINE.test(first) && first.length <= 70 && LETTERS.test(first) && (apart || caps || /[-–—]/.test(first))) {
      name = first;
      lines = lines.slice(1);
      const tail = NOTE_TAIL.exec(name);
      if (tail && tail.index > 0) {
        lines.unshift(tail[0].replace(/^[\s.,(]+|[\s)]+$/g, ''));
        name = name.slice(0, tail.index);
      }
    }
  }

  const lyrics = parseSongText(lines.join('\n'));
  const chordCount = lyrics.reduce((n, l) => n + l.filter((w) => w.chords.length).length, 0);
  if (chordCount < 2 || chordsInSong(lyrics).length < 1) return null;
  if (!lyrics.some((l) => l.some((w) => w.word && LETTERS.test(w.word) && !w.chords.length))) return null; // chords only

  // "Artist-Title" → "Artist - Title"; drop the part that is the topic's name.
  name = tidy(name);
  const parts = name.split(/\s*[-–—]\s*/);
  if (parts.length === 2 && (parts[0].includes(' ') || parts[1].includes(' ') || /\s[-–—]\s/.test(name))) {
    const t = topic.trim().toLowerCase();
    const rest = parts.filter((p) => p.trim().toLowerCase() !== t);
    name = rest.length === 1 ? rest[0] : parts.join(' - ');
  }

  name = calmCaps(tidy(name)) || firstLine(lyrics) || 'Անանուն';
  return { name: name.slice(0, 200), lyrics };
}
