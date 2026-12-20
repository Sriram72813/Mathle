// Cloudflare Pages Function: /api/scores
// GET  ?date=YYYY-MM-DD[&player=ID]  -> today's board, 7-day board, and this player's result
// POST {date, player, name, answers:[{v,t}]} -> grades the run on the server and saves it (one per player per day)
import { scoreRun, QUESTION_COUNT } from '../../public/questions.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PLAYER_RE = /^[A-Za-z0-9-]{8,64}$/;

function shiftDate(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
// A player's local date can be one day either side of the server's UTC date.
function dateAllowed(date) {
  const utc = new Date().toISOString().slice(0, 10);
  return date === utc || date === shiftDate(utc, -1) || date === shiftDate(utc, 1);
}
function cleanName(s) {
  return String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const date = url.searchParams.get('date') || '';
  const player = url.searchParams.get('player') || '';
  if (!DATE_RE.test(date)) return json({ error: 'Bad date' }, 400);
  const weekStart = shiftDate(date, -6);
  const [today, week, mine] = await Promise.all([
    env.DB.prepare('SELECT player_id, name, score, time, correct FROM scores WHERE date = ? ORDER BY score DESC, time ASC LIMIT 100').bind(date).all(),
    env.DB.prepare(`SELECT player_id, (SELECT name FROM scores s2 WHERE s2.player_id = s.player_id ORDER BY date DESC LIMIT 1) AS name,
      SUM(score) AS score, COUNT(*) AS days FROM scores s WHERE date BETWEEN ? AND ? GROUP BY player_id ORDER BY score DESC, days DESC LIMIT 100`).bind(weekStart, date).all(),
    PLAYER_RE.test(player)
      ? env.DB.prepare('SELECT score, time, correct, grid, answers FROM scores WHERE date = ? AND player_id = ?').bind(date, player).first()
      : null,
  ]);
  const strip = rows => rows.results.map(({ player_id, ...r }) => ({ ...r, me: player_id === player }));
  return json({
    date,
    today: strip(today),
    week: strip(week),
    mine: mine ? { ...mine, answers: JSON.parse(mine.answers) } : null,
  });
}

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const { date, player, answers } = body || {};
  const name = cleanName(body?.name);
  if (!DATE_RE.test(date || '') || !dateAllowed(date)) return json({ error: 'That day is not open for scores' }, 400);
  if (!PLAYER_RE.test(player || '')) return json({ error: 'Bad player id' }, 400);
  if (!name) return json({ error: 'Pick a name first' }, 400);
  if (!Array.isArray(answers) || answers.length !== QUESTION_COUNT) return json({ error: 'Need all 20 answers' }, 400);
  const clean = answers.map(a => ({
    v: String(a?.v ?? '').slice(0, 24),
    t: Math.round(Math.max(0.5, Math.min(600, Number(a?.t) || 0)) * 10) / 10,
  }));
  const result = scoreRun(date, clean);
  const info = await env.DB.prepare(
    `INSERT OR IGNORE INTO scores (date, player_id, name, score, time, correct, grid, answers, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(date, player, name, result.score, result.time, result.correct, result.grid, JSON.stringify(clean), new Date().toISOString()).run();
  if (!info.meta.changes) {
    const existing = await env.DB.prepare('SELECT score, time, correct, grid FROM scores WHERE date = ? AND player_id = ?').bind(date, player).first();
    return json({ error: 'Already played today', result: existing }, 409);
  }
  return json({ result });
}
