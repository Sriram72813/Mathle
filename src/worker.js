// Mathle Worker: serves the static game from /public and the leaderboard API.
import { onRequestGet, onRequestPost } from './scores.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS scores (
    date TEXT NOT NULL, player_id TEXT NOT NULL, name TEXT NOT NULL,
    score INTEGER NOT NULL, time REAL NOT NULL, correct INTEGER NOT NULL,
    grid TEXT NOT NULL, answers TEXT NOT NULL, created_at TEXT NOT NULL,
    PRIMARY KEY (date, player_id))`,
  'CREATE INDEX IF NOT EXISTS scores_by_date ON scores (date, score DESC, time ASC)',
  'CREATE INDEX IF NOT EXISTS scores_by_player ON scores (player_id, date)',
];
// Creates the table on first use, so a fresh database needs no setup step.
let schemaReady = null;
const ensureSchema = env => (schemaReady ??= env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))).catch(e => { schemaReady = null; throw e; }));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/scores') {
      try {
        await ensureSchema(env);
        if (request.method === 'GET') return await onRequestGet({ request, env });
        if (request.method === 'POST') return await onRequestPost({ request, env });
        return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, POST' } });
      } catch (e) {
        console.error(e);
        return Response.json({ error: 'Server error' }, { status: 500 });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
