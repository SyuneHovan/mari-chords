import { cors, fail, getPool } from './_lib/db.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    const { rows } = await getPool().query(
      'SELECT id, name, author, category FROM songs ORDER BY lower(name)'
    );
    return res.status(200).json(rows);
  } catch (error) {
    return fail(res, error, 'Չյաջողուեց բեռնել երգերը');
  }
}
