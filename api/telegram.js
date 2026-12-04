// Webhook for the Telegram bot. Posts with chords in the group become songs;
// the forum topic a post is in is the song's author. Editing the post updates the song.
import { getPool } from './_lib/db.js';
import { writeSong } from './_lib/songs.js';
import { guessKind, parsePost, webhookSecret } from './_lib/telegram.js';

let ready = false;
async function ensureTables(db) {
  if (ready) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS telegram_chat (chat_id BIGINT PRIMARY KEY, title TEXT);
    CREATE TABLE IF NOT EXISTS telegram_topics (
      chat_id BIGINT, thread_id BIGINT, name TEXT, PRIMARY KEY (chat_id, thread_id));
    CREATE TABLE IF NOT EXISTS telegram_posts (
      chat_id BIGINT, message_id BIGINT, song_id INT, PRIMARY KEY (chat_id, message_id));
  `);
  ready = true;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!process.env.TELEGRAM_BOT_TOKEN || req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret()) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  const update = req.body || {};
  const msg = update.message || update.edited_message;
  // Telegram retries anything but a 200, so every outcome below answers 200.
  if (!msg?.chat) return res.status(200).json({ ok: true, skipped: 'no message' });

  const db = getPool();
  const client = await db.connect();
  try {
    await ensureTables(client);
    const chatId = msg.chat.id;

    // The bot serves the first group it hears from, and only that one.
    await client.query('INSERT INTO telegram_chat (chat_id, title) SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM telegram_chat)', [chatId, msg.chat.title || null]);
    const bound = await client.query('SELECT 1 FROM telegram_chat WHERE chat_id = $1', [chatId]);
    if (!bound.rowCount) return res.status(200).json({ ok: true, skipped: 'other chat' });

    const thread = msg.is_topic_message ? msg.message_thread_id : null;
    const remember = (id, name) =>
      client.query(
        `INSERT INTO telegram_topics (chat_id, thread_id, name) VALUES ($1, $2, $3)
         ON CONFLICT (chat_id, thread_id) DO UPDATE SET name = EXCLUDED.name`,
        [chatId, id, name]
      );

    // Topic names: from the topic's first message, a rename, or the message a post sits under.
    if (msg.forum_topic_created) await remember(msg.message_thread_id, msg.forum_topic_created.name);
    if (msg.forum_topic_edited?.name) await remember(msg.message_thread_id, msg.forum_topic_edited.name);
    const created = msg.reply_to_message?.forum_topic_created;
    if (thread && created?.name) await remember(thread, created.name);

    let author = null;
    if (thread) {
      const t = await client.query('SELECT name FROM telegram_topics WHERE chat_id = $1 AND thread_id = $2', [chatId, thread]);
      author = t.rows[0]?.name || null;
    }

    const text = msg.text || msg.caption || '';
    const post = parsePost(text, author || '');
    if (!post) return res.status(200).json({ ok: true, skipped: 'not a song' });

    await client.query('BEGIN');
    const known = await client.query('SELECT song_id FROM telegram_posts WHERE chat_id = $1 AND message_id = $2', [chatId, msg.message_id]);
    let songId = known.rows[0]?.song_id ?? null;
    if (!songId) {
      // The same song posted again updates it instead of making a copy.
      const same = await client.query(
        'SELECT id FROM songs WHERE lower(name) = lower($1) AND author IS NOT DISTINCT FROM $2 LIMIT 1',
        [post.name, author]
      );
      songId = same.rows[0]?.id ?? null;
    }
    const song = { id: songId, name: post.name, author, category: guessKind(text), lyrics: post.lyrics };
    let savedId = await writeSong(client, song);
    if (!savedId) savedId = await writeSong(client, { ...song, id: null }); // the song was deleted on the site
    await client.query(
      `INSERT INTO telegram_posts (chat_id, message_id, song_id) VALUES ($1, $2, $3)
       ON CONFLICT (chat_id, message_id) DO UPDATE SET song_id = EXCLUDED.song_id`,
      [chatId, msg.message_id, savedId]
    );
    await client.query('COMMIT');
    return res.status(200).json({ ok: true, song: savedId });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('telegram webhook', error?.message || error);
    return res.status(200).json({ ok: false });
  } finally {
    client.release();
  }
}
