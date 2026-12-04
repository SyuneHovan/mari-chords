import { cors, fail, getPool, requireAdmin } from './_lib/db.js';
import { cleanSong, writeSong } from './_lib/songs.js';

// Saves one song. With an id it updates that song, without one it adds a new song.
export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;

  const song = cleanSong(req.body?.song || req.body);
  if (!song.name || !Array.isArray(song.lyrics)) {
    return res.status(400).json({ error: 'Երգի անունն ու բառերը պարտադիր են' });
  }

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const songId = await writeSong(client, song);
    if (!songId) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Երգը չգտնուեց' });
    }
    await client.query('COMMIT');
    return res.status(200).json({ message: 'Պահպանուեց', song: { ...song, id: songId } });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return fail(res, error, 'Չյաջողուեց պահպանել երգը');
  } finally {
    client.release();
  }
}
