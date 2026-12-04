# կիթառյօք°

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
