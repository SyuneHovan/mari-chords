// Reading songs out of Telegram posts.
import { createHash } from 'crypto';
import { chordsInSong, isChordLine, parseSongText } from '../../src/lib/chords.js';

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
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/^[\s«"'“„*_]+|[\s»"'”*_]+$/g, '')
    .trim();

// A post becomes { name, lyrics } when it has chords; anything else is chat.
// The first line is the song's name; "Name - Author" loses the author part
// when it matches the topic.
export function parsePost(text, topic = '') {
  if (!text) return null;
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => !/^\s*#\S+(\s+#\S+)*\s*$/.test(l)); // hashtag lines
  while (lines.length && !lines[0].trim()) lines.shift();
  if (lines.length < 2) return null;

  let name = '';
  let body = lines;
  if (!isChordLine(lines[0])) {
    name = tidy(lines[0]);
    body = lines.slice(1);
  }

  const lyrics = parseSongText(body.join('\n'));
  const chordCount = lyrics.reduce((n, l) => n + l.filter((w) => w.chords.length).length, 0);
  if (chordCount < 2 || chordsInSong(lyrics).length < 1) return null;

  const t = topic.trim().toLowerCase();
  if (t && /\s[-–—]\s/.test(name)) {
    const parts = name.split(/\s[-–—]\s/).map((p) => p.trim());
    const rest = parts.filter((p) => p.toLowerCase() !== t);
    if (rest.length && rest.length < parts.length) name = rest.join(' - ');
  }
  if (!name) {
    const first = lyrics.find((l) => l.some((w) => w.word));
    name = first ? first.map((w) => w.word).filter(Boolean).slice(0, 6).join(' ') : 'Անանուն';
  }
  return { name: name.slice(0, 200), lyrics };
}
