// Renamed and removed categories. When a category is renamed or removed on the
// site, the bot and the import follow that choice for new songs too.
import { joinCats, splitCats } from '../../src/lib/categories.js';

let ready = false;
export async function ensureAliases(db) {
  if (ready) return;
  await db.query('CREATE TABLE IF NOT EXISTS category_aliases (name TEXT PRIMARY KEY, target TEXT)');
  ready = true;
}

// Categories as the site wants them now: renamed ones under their new name,
// removed ones left out.
export async function applyAliases(db, value) {
  await ensureAliases(db);
  const { rows } = await db.query('SELECT name, target FROM category_aliases');
  const map = new Map(rows.map((r) => [r.name, r.target]));
  const out = splitCats(value).map((c) => (map.has(c) ? map.get(c) || '' : c));
  return joinCats(out) || null;
}
