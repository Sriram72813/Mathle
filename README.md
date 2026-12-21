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
- `src/worker.js` is a Cloudflare Worker. It serves `public/` and the leaderboard API at `/api/scores` (`GET` and `POST`, in `src/scores.js`).
- Scores live in Cloudflare D1 (SQLite). The Worker creates the table on first use; `schema.sql` is the same table for reference.
- Players pick a display name; a random id in their browser keeps them to one run a day.

## Run it locally

```sh
npm install
npm run dev          # http://localhost:8787
npm test             # question and scoring tests
```

## Deploy (free on Cloudflare Workers)

In the Cloudflare dashboard, go to Workers & Pages, then Create application, then From Git repository, and pick this repo. Use these settings:

- Project name: `mathle` (it must match `name` in `wrangler.toml`)
- Build command: leave empty
- Deploy command: `npx wrangler deploy`

On the first deploy, Wrangler creates the `mathle` D1 database and links it, so there is nothing to set up by hand.
The game goes live at `https://mathle.<your-subdomain>.workers.dev`, and every push to `main` redeploys it.

From your own computer instead: `npx wrangler login`, then `npm run deploy`.
