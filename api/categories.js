// Categories for many songs at once.
// POST { from, to }: renames a category on every song (an existing name merges the two; empty removes it).
// POST { name, add, remove }: puts the songs in add into the category and takes those in remove out.
import { cors, fail, getPool, requireAdmin } from './_lib/db.js';
import { ensureAliases } from './_lib/categories.js';
import { joinCats, splitCats } from '../src/lib/categories.js';

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;

  // { name, add: [song ids], remove: [song ids] }: put songs into a category or take them out.
  if (req.body?.name !== undefined) return assign(req, res);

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

async function assign(req, res) {
  const name = splitCats(req.body.name).join(', ');
  const ids = (list) => (Array.isArray(list) ? list.map(Number).filter(Number.isInteger) : []);
  const add = ids(req.body.add);
  const remove = ids(req.body.remove);
  if (!name) return res.status(400).json({ error: 'Կատեգորիայի անունը դատարկ է' });

  const client = await getPool().connect();
  try {
    await ensureAliases(client);
    await client.query('BEGIN');
    // A name chosen by hand is wanted again, even if it was removed before.
    await client.query('DELETE FROM category_aliases WHERE name = $1', [name]);
    const { rows } = await client.query('SELECT id, category FROM songs WHERE id = ANY($1::int[])', [[...add, ...remove]]);
    let changed = 0;
    for (const row of rows) {
      const cats = splitCats(row.category);
      const next = add.includes(row.id) ? joinCats([...cats, name]) : joinCats(cats.filter((c) => c !== name));
      if (next !== joinCats(cats)) {
        await client.query('UPDATE songs SET category = $1 WHERE id = $2', [next || null, row.id]);
        changed++;
      }
    }
    await client.query('COMMIT');
    return res.status(200).json({ changed });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return fail(res, error, 'Չյաջողուեց պահպանել');
  } finally {
    client.release();
  }
}
