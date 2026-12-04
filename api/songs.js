import { cors, ensureViews, fail, getPool } from './_lib/db.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    const db = getPool();
    await ensureViews(db);
    const { rows } = await db.query(
      `SELECT s.id, s.name, s.author, s.category, s.views,
              (SELECT l.chords[1] FROM lyrics l
                WHERE l.song_id = s.id AND cardinality(l.chords) > 0
                ORDER BY l.line_index, l.word_index LIMIT 1) AS key
         FROM songs s
        ORDER BY lower(s.name)`
    );
    return res.status(200).json(rows);
  } catch (error) {
    return fail(res, error, 'Չյաջողուեց բեռնել երգերը');
  }
}
