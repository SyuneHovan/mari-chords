import { cors, fail, getPool, requireAdmin } from './_lib/db.js';

// Saves one song. With an id it updates that song, without one it adds a new song.
export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;

  const body = req.body?.song || req.body || {};
  const name = String(body.name || '').trim();
  const author = String(body.author || '').trim() || null;
  const category = String(body.category || '').trim() || null;
  const lyrics = body.lyrics;
  const id = body.id == null ? null : Number.parseInt(body.id, 10);

  if (!name || !Array.isArray(lyrics)) {
    return res.status(400).json({ error: 'Երգի անունն ու բառերը պարտադիր են' });
  }

  // One row per word, sent in a single insert.
  const lineIdx = [];
  const wordIdx = [];
  const words = [];
  const chords = [];
  lyrics.forEach((line, l) => {
    if (!Array.isArray(line)) return;
    line.forEach((w, i) => {
      lineIdx.push(l);
      wordIdx.push(i);
      words.push(String(w?.word ?? ''));
      // Postgres arrays of arrays must be rectangular, so chords travel as JSON.
      chords.push(JSON.stringify((w?.chords || []).map(String).filter(Boolean)));
    });
  });

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    let songId = Number.isInteger(id) ? id : null;

    if (songId) {
      const updated = await client.query(
        'UPDATE songs SET name = $1, author = $2, category = $3 WHERE id = $4',
        [name, author, category, songId]
      );
      if (updated.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Երգը չգտնուեց' });
      }
      await client.query('DELETE FROM lyrics WHERE song_id = $1', [songId]);
    } else {
      const inserted = await client.query(
        'INSERT INTO songs (name, author, category) VALUES ($1, $2, $3) RETURNING id',
        [name, author, category]
      );
      songId = inserted.rows[0].id;
    }

    if (words.length) {
      await client.query(
        `INSERT INTO lyrics (song_id, line_index, word_index, word, chords)
         SELECT $1, l, w, t, ARRAY(SELECT jsonb_array_elements_text(c::jsonb))
         FROM unnest($2::int[], $3::int[], $4::text[], $5::text[]) AS u(l, w, t, c)`,
        [songId, lineIdx, wordIdx, words, chords]
      );
    }

    await client.query('COMMIT');
    return res.status(200).json({
      message: 'Պահպանուեց',
      song: { id: songId, name, author, category, lyrics },
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return fail(res, error, 'Չյաջողուեց պահպանել երգը');
  } finally {
    client.release();
  }
}
