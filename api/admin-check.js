// Checks the admin password, for signing in on /admin.
import { cors, requireAdmin } from './_lib/db.js';

export default function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;
  return res.status(200).json({ ok: true });
}
