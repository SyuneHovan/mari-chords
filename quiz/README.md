# Հարցախաղ

A small quiz site in React: five topics (music, Armenia, science, geography, mixed), 8 questions a round.

- 20-second timer per question, with a ring that turns red in the last 5 seconds
- Points: 100 for a right answer, up to +50 for speed, up to +50 for a streak
- 50/50 and skip, once each per round
- Keys `1`–`4` to answer, `Enter` for the next question
- Sounds made in the browser (Web Audio), confetti, best score per topic kept in the browser

Questions live in `src/questions.js`: the first option of each is the right one; they are shuffled when shown.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # into dist/
```
