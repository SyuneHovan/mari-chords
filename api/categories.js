// Renames, merges or removes a category on every song that has it.
// POST { from, to }: to is the new name (an existing name merges the two); empty removes it.
import { cors, fail, getPool, requireAdmin } from './_lib/db.js';
import { ensureAliases } from './_lib/categories.js';
import { joinCats, splitCats } from '../src/lib/categories.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;

  const from = String(req.body?.from || '').trim();
  const to = splitCats(req.body?.to || '').join(', ');
  if (!from) return res.status(400).json({ error: 'Ո՞ր կատեգորիան' });
  if (from === to) return res.status(200).json({ changed: 0 });

  const client = await getPool().connect();
  try {
    await ensureAliases(client);
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT id, category FROM songs WHERE category IS NOT NULL');
    let changed = 0;
    for (const row of rows) {
      const cats = splitCats(row.category);
      if (!cats.includes(from)) continue;
      const next = joinCats(cats.map((c) => (c === from ? to : c))) || null;
      await client.query('UPDATE songs SET category = $1 WHERE id = $2', [next, row.id]);
      changed++;
    }
    // Remember the choice, and point older renames at the new name.
    await client.query(
      `INSERT INTO category_aliases (name, target) VALUES ($1, $2)
       ON CONFLICT (name) DO UPDATE SET target = EXCLUDED.target`,
      [from, to || null]
    );
    await client.query('UPDATE category_aliases SET target = $2 WHERE target = $1', [from, to || null]);
    if (to) await client.query('DELETE FROM category_aliases WHERE name = $1', [to]);
    await client.query('COMMIT');
    return res.status(200).json({ changed });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return fail(res, error, 'Չյաջողուեց փոխել կատեգորիան');
  } finally {
    client.release();
  }
}
