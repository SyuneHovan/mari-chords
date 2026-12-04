// Adds many songs at once, from the file made out of the Telegram group's export.
// A song with the same name and author as one on the site updates it instead of
// making a copy. Topic names are kept so the bot knows the old topics.
import { cors, ensureTelegramTables, fail, getPool, requireAdmin } from './_lib/db.js';
import { cleanSong, writeSong } from './_lib/songs.js';
import { joinCats } from '../src/lib/categories.js';
import { applyAliases } from './_lib/categories.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;

  const songs = Array.isArray(req.body?.songs) ? req.body.songs : [];
  const topics = req.body?.topics && typeof req.body.topics === 'object' ? req.body.topics : {};
  if (songs.length > 50) return res.status(400).json({ error: 'Մէկ անգամից առաւելագոյնը 50 երգ' });

  const client = await getPool().connect();
  try {
    await ensureTelegramTables(client);
    await client.query('BEGIN');
    for (const [thread, name] of Object.entries(topics)) {
      if (!/^\d+$/.test(thread) || !name) continue;
      await client.query(
        `INSERT INTO telegram_topics (chat_id, thread_id, name) VALUES (0, $1, $2)
         ON CONFLICT (chat_id, thread_id) DO UPDATE SET name = EXCLUDED.name`,
        [Number(thread), String(name).slice(0, 200)]
      );
    }

    let added = 0;
    let updated = 0;
    for (const raw of songs) {
      const song = cleanSong(raw);
      if (!song.name || !Array.isArray(song.lyrics)) continue;
      const same = await client.query(
        'SELECT id, category FROM songs WHERE lower(name) = lower($1) AND author IS NOT DISTINCT FROM $2 LIMIT 1',
        [song.name, song.author]
      );
      const id = same.rows[0]?.id ?? null;
      // Categories already on the site are kept and the file's are added.
      const category = joinCats([same.rows[0]?.category || '', (await applyAliases(client, song.category || '')) || '']) || null;
      const savedId = await writeSong(client, { ...song, id, category });
      if (id) updated++;
      else added++;
      const messageId = Number(raw?.telegram?.message_id);
      if (savedId && Number.isInteger(messageId)) {
        await client.query(
          `INSERT INTO telegram_posts (chat_id, message_id, song_id) VALUES (0, $1, $2)
           ON CONFLICT (chat_id, message_id) DO UPDATE SET song_id = EXCLUDED.song_id`,
          [messageId, savedId]
        );
      }
    }
    await client.query('COMMIT');
    return res.status(200).json({ added, updated });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return fail(res, error, 'Չյաջողուեց ներմուծել');
  } finally {
    client.release();
  }
}
