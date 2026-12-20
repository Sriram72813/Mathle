# Mathle

A daily mental math game with a public leaderboard. Everyone gets the same 20 questions each day:
addition, subtraction, multiplication, division, percents, squares, sequences, odds, square root
and exponent estimates, order of operations, and two number-memory rounds.

## Scoring

- 100 points for each correct answer, plus up to 50 for speed (full bonus at half the target time, none at twice it). Max 3,000.
- Estimates, odds and memory rounds earn partial credit when close.
- Each miss or skip adds 10 seconds to your time.
- The leaderboard ranks by score, then time. One run per player per day.

The browser and the server share `public/questions.js`. The server re-grades the raw answers, so a
player can't post a made-up score (answer times still come from the browser).

## How it's built

- `public/` is the static site (plain HTML and JavaScript, no build step).
- `functions/api/scores.js` is a Cloudflare Pages Function: `GET /api/scores` and `POST /api/scores`.
- Scores live in Cloudflare D1 (SQLite). The table is in `schema.sql`.
- Players pick a display name; a random id in their browser keeps them to one run a day.

## Run it locally

```sh
npm install
npm run db:local     # create the local table
npm run dev          # http://localhost:8788
npm test             # question and scoring tests
```

## Deploy (free on Cloudflare)

1. `npx wrangler login`
2. `npx wrangler d1 create mathle`, then paste the printed `database_id` into `wrangler.toml`.
3. `npm run db:remote` to create the table.
4. `npx wrangler pages project create mathle --production-branch main`
5. `npm run deploy`. The site goes live at `https://mathle.pages.dev` (or the name Cloudflare gives you).

Or connect this GitHub repo in the Cloudflare dashboard (Workers & Pages → Create → Pages → Connect to Git),
set the build output directory to `public`, and add a D1 binding named `DB` under Settings → Bindings.
Every push to `main` then deploys automatically.
