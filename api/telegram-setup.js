// Connects the Telegram bot to this site. Open once in a browser:
//   /api/telegram-setup?key=<admin password>
// It tells Telegram to send the group's messages to /api/telegram and shows the bot's state.
import { timingSafeEqual } from 'crypto';
import { webhookSecret } from './_lib/telegram.js';

const same = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

export default async function handler(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const admin = process.env.MARI_ADMIN_KEY;
  if (!admin || !token) {
    return res.status(503).json({ error: 'Vercel-ում պէտք են MARI_ADMIN_KEY եւ TELEGRAM_BOT_TOKEN' });
  }
  if (!same(req.query.key || '', admin)) return res.status(401).json({ error: 'Սխալ գաղտնաբառ' });

  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const url = `https://${host}/api/telegram`;
  const call = (method, body) =>
    fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    }).then((r) => r.json());

  try {
    const me = await call('getMe');
    const set = await call('setWebhook', {
      url,
      secret_token: webhookSecret(),
      allowed_updates: ['message', 'edited_message'],
    });
    const info = await call('getWebhookInfo');
    return res.status(200).json({
      bot: me.result?.username ? '@' + me.result.username : me,
      connected: Boolean(set.ok),
      webhook: info.result?.url,
      pending: info.result?.pending_update_count,
      last_error: info.result?.last_error_message || null,
      note: set.ok ? 'Պատրաստ է․ խմբի նոր երգերը կը յայտնուեն կայքում։' : set.description,
    });
  } catch (error) {
    return res.status(502).json({ error: 'Telegram-ը չպատասխանեց', detail: String(error?.message || error) });
  }
}
