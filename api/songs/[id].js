import { cors, ensureViews, fail, getPool } from '../_lib/db.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  const id = Number.parseInt(req.query.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Երգի id-ն սխալ է' });

  // POST: someone opened the song; count it.
  if (req.method === 'POST') {
    try {
      const db = getPool();
      await ensureViews(db);
      await db.query('UPDATE songs SET views = views + 1 WHERE id = $1', [id]);
      return res.status(204).end();
    } catch (error) {
      return fail(res, error, 'Չյաջողուեց');
    }
  }
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });

  try {
    const db = getPool();
    const song = await db.query('SELECT id, name, author, category FROM songs WHERE id = $1', [id]);
    if (song.rowCount === 0) return res.status(404).json({ error: 'Երգը չգտնուեց' });

    const words = await db.query(
      'SELECT line_index, word, chords FROM lyrics WHERE song_id = $1 ORDER BY line_index, word_index',
      [id]
    );

    // Rows become lines of { word, chords }. Empty lines keep their place.
    const lyrics = [];
    for (const row of words.rows) {
      while (lyrics.length <= row.line_index) lyrics.push([]);
      lyrics[row.line_index].push({ word: row.word || '', chords: row.chords || [] });
    }

    return res.status(200).json({ ...song.rows[0], lyrics });
  } catch (error) {
    return fail(res, error, 'Չյաջողուեց բեռնել երգը');
  }
}
