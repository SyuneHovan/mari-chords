// The song assistant: people paste a song (from a chords site, a chat, anything)
// or ask for a change, and Claude fills the song form. Admin only, like saving.
import Anthropic from '@anthropic-ai/sdk';
import { cors, requireAdmin } from './_lib/db.js';

export const config = { maxDuration: 60 };

const SYSTEM = `You help people add guitar songs to Կիթառյօք°, a songbook site for an Armenian guitar group.
The user pastes a song in any shape (copied from a chords website, a Telegram post, a photo transcription)
or asks for a change to the song in the form. You return the whole song for the form.

The song text format: one line of lyrics per line, each chord in square brackets right before the word
it is played on, e.g. "[Am]Հին ընկեր իմ [G]բարի ընկեր". When the source has chords on a line above the
words, place each chord before the word under it. A line of chords alone (intro, solo) stays a line of
bracketed chords, e.g. "Intro: [Am] [B7] [Em]". Keep section labels such as [Припев] or Կրկներգ as plain
text lines (a label in brackets that is not a chord stays as it is). Keep a blank line between verses.
Keep the lyrics exactly as written: same language, spelling and punctuation; never translate or "fix" them.
Keep chord names as written (H stays H, Hm stays Hm), except obvious typos.

Drop everything that is not the song: website menus, "Скачать в Google Play", ads, ratings, view counts,
"Тональность", font controls, links. Keep useful playing notes such as capo or rhythm as a line of text.

Name: the song's title, without the artist. Author: the performer or band. Categories: pick from the
existing categories the user lists when they fit (language, genre); add a new one only when clearly useful.
If the user only asks a question or the message holds no song, set has_song to false and answer in "reply".

Always write "reply" in Armenian, in classical orthography (եւ, -ութիւն, յ, ու for the v sound in verbs),
one or two short sentences saying what you did or asking what is missing.`;

const SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    has_song: { type: 'boolean' },
    name: { type: 'string' },
    author: { type: 'string' },
    categories: { type: 'array', items: { type: 'string' } },
    text: { type: 'string' },
  },
  required: ['reply', 'has_song', 'name', 'author', 'categories', 'text'],
  additionalProperties: false,
};

let client;

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(503).json({ error: 'ANTHROPIC_API_KEY-ը Vercel-ում կարգաւորուած չէ' });
  }

  const chat = Array.isArray(req.body?.messages) ? req.body.messages.slice(-12) : [];
  const form = req.body?.form || {};
  const known = req.body?.known || {};
  if (!chat.length || chat[chat.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Գրիր հաղորդագրութիւն' });
  }

  // The form as it is now, and what the site already has, go with the newest message.
  const context =
    `Current song form:\nname: ${form.name || ''}\nauthor: ${form.author || ''}\n` +
    `categories: ${(form.categories || []).join(', ')}\ntext:\n${form.text || '(empty)'}\n\n` +
    `Existing categories: ${(known.categories || []).join(', ') || '(none)'}\n` +
    `Existing authors: ${(known.authors || []).slice(0, 200).join(', ') || '(none)'}`;
  const messages = chat.map((m, i) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: i === chat.length - 1 ? `${context}\n\nMessage:\n${String(m.content).slice(0, 30000)}` : String(m.content).slice(0, 30000),
  }));

  client ??= new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      system: SYSTEM,
      messages,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      // If the model declines, the API retries on Anthropic's recommended fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });

    if (response.stop_reason === 'refusal') {
      return res.status(200).json({ reply: 'Ներողութիւն, այս հարցումը չկարողացայ կատարել։', has_song: false });
    }
    if (response.stop_reason === 'max_tokens') {
      return res.status(200).json({ reply: 'Երգը շատ երկար է, կտրուեց։ Փորձիր ուղարկել մաս-մաս։', has_song: false });
    }
    const text = response.content.find((b) => b.type === 'text')?.text || '';
    return res.status(200).json(JSON.parse(text));
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: 'ԱԲ-ն զբաղուած է, մի քիչ յետոյ փորձիր' });
    }
    if (error instanceof Anthropic.AuthenticationError) {
      return res.status(503).json({ error: 'ANTHROPIC_API_KEY-ը սխալ է' });
    }
    if (error instanceof Anthropic.APIError) {
      console.error('ai', error.status, error.message);
      return res.status(502).json({ error: `ԱԲ-ն չպատասխանեց (${error.status ?? '?'})` });
    }
    console.error('ai', error?.message || error);
    return res.status(500).json({ error: 'ԱԲ-ի պատասխանը չհասկացուեց' });
  }
}
