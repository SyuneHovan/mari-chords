import { cors, fail, getPool, requireAdmin } from './_lib/db.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;

  const id = Number.parseInt(req.body?.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Երգի id-ն սխալ է' });

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    // Remove the song's words first, in case the table has no cascade.
    await client.query('DELETE FROM lyrics WHERE song_id = $1', [id]);
    const deleted = await client.query('DELETE FROM songs WHERE id = $1', [id]);
    await client.query('COMMIT');
    if (deleted.rowCount === 0) return res.status(404).json({ error: 'Երգը չգտնուեց' });
    return res.status(200).json({ message: 'Ջնջուեց' });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return fail(res, error, 'Չյաջողուեց ջնջել երգը');
  } finally {
    client.release();
  }
}
