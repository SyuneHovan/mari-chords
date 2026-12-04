# Կիթառյօք°

Երգեր եւ ակորդներ կիթառի համար։ A small web app for song chords.

## What it does
- Song list with search (name or author), filters (favourites, kind, author) and recently opened songs
- Song page: chords above the words, change key (−/+), text size, auto-scroll with speed, previous/next song,
  chord charts for every chord in the song; the screen stays on while scrolling
- Add and edit songs: paste a song from a chords site (chords on the line above the words, or `[Am]` before a word),
  then fix chords word by word with the chord keyboard
- Saving and deleting ask for the admin password (`MARI_ADMIN_KEY`)

## Run it
```sh
npm install
npx vercel dev        # site and /api together
```

`npm run dev` starts only the site; it sends `/api` to `localhost:3000`.

## Deployment
Hosted on Vercel; every push deploys (`vercel.json`). Environment variables on Vercel:

| Name | What |
| --- | --- |
| `POSTGRES_URL` | the Neon database |
| `MARI_ADMIN_KEY` | admin password for saving and deleting songs |
| `TELEGRAM_BOT_TOKEN` | the Telegram bot's token, from @BotFather |
| `ANTHROPIC_API_KEY` | key for the song assistant (Claude), from platform.claude.com |

## Song assistant
On the song form, the assistant takes a song pasted in any shape (a chords site, a chat post) or a
request for a change, and fills the form; nothing is saved until Save. It uses Claude (`api/ai.js`) and,
like saving, needs the admin password.

## Telegram bot
Posts with chords in the Կիթառյօք group become songs on the site. The group's forum topic
is the song's author, the post's first line its name. Editing the post updates the song.
The bot answers only the first group it hears from.

Connect it once, after setting the variables: open `https://<site>/api/telegram-setup?key=<admin password>`.
