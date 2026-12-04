// Shared helpers for the API functions. Files under api/_lib are not routes.
import { timingSafeEqual } from 'crypto';
import pg from 'pg';

let pool;
export function getPool() {
  if (!pool) {
    const url = process.env.POSTGRES_URL || '';
    pool = new pg.Pool({
      connectionString: url,
      // A local database (for development) has no SSL.
      ssl: /@(localhost|127\.0\.0\.1)[:/]|sslmode=disable/.test(url) ? false : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return pool;
}

export function cors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

// Writes need the admin password, kept in the MARI_ADMIN_KEY variable on Vercel.
export function requireAdmin(req, res) {
  const expected = process.env.MARI_ADMIN_KEY;
  if (!expected) {
    res.status(503).json({ error: 'MARI_ADMIN_KEY-ը Vercel-ում կարգաւորուած չէ' });
    return false;
  }
  const given = String(req.headers['x-admin-key'] || '');
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Սխալ գաղտնաբառ' });
    return false;
  }
  return true;
}

export function fail(res, error, message) {
  console.error(message, error?.message || error);
  return res.status(500).json({ error: message });
}

// Tables the Telegram bot and the import use. Topics and posts saved by the import,
// before the bot knew the group, carry chat_id 0 and count for any chat.
let telegramReady = false;
export async function ensureTelegramTables(db) {
  if (telegramReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS telegram_chat (chat_id BIGINT PRIMARY KEY, title TEXT);
    CREATE TABLE IF NOT EXISTS telegram_topics (
      chat_id BIGINT, thread_id BIGINT, name TEXT, PRIMARY KEY (chat_id, thread_id));
    CREATE TABLE IF NOT EXISTS telegram_posts (
      chat_id BIGINT, message_id BIGINT, song_id INT, PRIMARY KEY (chat_id, message_id));
  `);
  telegramReady = true;
}

// How many times each song was opened; only a number per song, nothing about who.
let viewsReady = false;
export async function ensureViews(db) {
  if (viewsReady) return;
  await db.query('ALTER TABLE songs ADD COLUMN IF NOT EXISTS views INTEGER NOT NULL DEFAULT 0');
  viewsReady = true;
}
