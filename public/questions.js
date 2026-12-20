// Mathle question engine. Shared by the browser and the server so both
// generate the same 20 questions for a date and grade answers the same way.

export const QUESTION_COUNT = 20;
export const MISS_PENALTY_S = 10;

const fmtN = n => Number(n).toLocaleString('en-US');
const sup = n => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
const choose = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v = v * (n - i) / (i + 1); return v; };

function seeded(date) {
  let h = 1779033703;
  for (const c of 'mathle:' + date) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19;
  let s = h >>> 0;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const r = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[Math.floor(rnd() * a.length)];
  const digits = n => { let x = String(r(1, 9)); while (x.length < n) x += r(0, 9); return x; };
  return { rnd, r, pick, digits };
}

export function makeQuestions(date) {
  const { rnd, r, pick, digits } = seeded(date);
  const EX = { tol: [1e-9, 1e-9], kind: 'rel' };
  const gens = [
    () => { const a = r(120, 899), b = r(120, 899); return { cat: 'Addition', p: `${a} + ${b}`, a: a + b, T: 8, ...EX }; },
    () => { const a = r(400, 999), b = r(101, a - 60); return { cat: 'Subtraction', p: `${a} − ${b}`, a: a - b, T: 8, ...EX }; },
    () => { const a = r(13, 97), b = r(3, 9); return { cat: 'Multiplication', p: `${a} × ${b}`, a: a * b, T: 8, ...EX }; },
    () => { const b = r(3, 9), q = r(12, 99); return { cat: 'Division', p: `${b * q} ÷ ${b}`, a: q, T: 9, ...EX }; },
    () => { const a = r(1200, 8999), b = r(1200, 8999); return { cat: 'Addition', p: `${fmtN(a)} + ${fmtN(b)}`, a: a + b, T: 12, ...EX }; },
    () => ({ cat: 'Memory', mem: digits(7), show: 3000, T: 8, kind: 'mem' }),
    () => { const a = r(13, 79), b = r(13, 49); return { cat: 'Multiplication', p: `${a} × ${b}`, a: a * b, T: 16, ...EX }; },
    () => { const p = pick([15, 25, 35, 45, 65, 75, 12.5, 120]); const n = p === 12.5 ? r(4, 60) * 8 : r(3, 40) * 20; return { cat: 'Percents', p: `${p}% of ${fmtN(n)}`, a: p * n / 100, T: 12, ...EX }; },
    () => {
      if (rnd() < .5) { const a = r(3, 40), d = r(4, 19); const t = [0, 1, 2, 3, 4].map(i => a + d * i); return { cat: 'Sequences', p: `${t.join(', ')}, ?`, a: a + d * 5, T: 12, ...EX, small: 1 }; }
      const a = r(2, 7), m = pick([2, 3]); const t = [0, 1, 2, 3].map(i => a * m ** i); return { cat: 'Sequences', p: `${t.join(', ')}, ?`, a: a * m ** 4, T: 12, ...EX, small: 1 };
    },
    () => { let n = r(31, 99); if (n % 10 === 0) n++; return { cat: 'Squares', p: `${n}²`, a: n * n, T: 15, ...EX }; },
    () => { const d = r(12, 29), q = r(21, 99); return { cat: 'Division', p: `${fmtN(d * q)} ÷ ${d}`, a: q, T: 16, ...EX }; },
    () => {
      const k = r(0, 3); let p, a;
      if (k === 0) { const t = r(3, 11); p = `Roll two dice. What is the chance (in %) that they add up to ${t}?`; a = (6 - Math.abs(t - 7)) / 36 * 100; }
      else if (k === 1) { const n = r(3, 5), x = r(1, n - 1); p = `Flip ${n} fair coins. What is the chance (in %) of exactly ${x} heads?`; a = choose(n, x) / 2 ** n * 100; }
      else if (k === 2) { const o = pick([['a heart or a king', 16], ['a face card (J, Q or K)', 12], ['a red ace', 2], ['a spade or an ace', 16], ['not a club', 39]]); p = `Draw one card from a standard 52-card deck. What is the chance (in %) it's ${o[0]}?`; a = o[1] / 52 * 100; }
      else { const n = r(2, 3); p = `Roll a die ${n} times. What is the chance (in %) of at least one six?`; a = (1 - (5 / 6) ** n) * 100; }
      return { cat: 'Odds', p, a, T: 22, tol: [1, 4], kind: 'abs', small: 1, hint: 'Nearest whole percent is fine' };
    },
    () => {
      const k = r(0, 3); let t, a;
      if (k === 0) { const x = r(1, 6), y = r(2, 8); t = [x, y]; while (t.length < 6) t.push(t.at(-1) + t.at(-2)); a = t.pop(); }
      else if (k === 1) { const c = r(-5, 9); t = [2, 3, 4, 5, 6].map(n => n * n + c); a = 49 + c; }
      else if (k === 2) { const st = r(5, 30), u = r(2, 6), v = r(7, 12); t = [st]; for (let i = 1; i < 6; i++) t.push(i % 2 ? t.at(-1) + v : t.at(-1) - u); a = t.pop(); }
      else { const st = r(2, 20), d = r(1, 4); t = [st]; let inc = d; for (let i = 1; i < 6; i++) { t.push(t.at(-1) + inc); inc += 2; } a = t.pop(); }
      return { cat: 'Sequences', p: `${t.join(', ')}, ?`, a, T: 20, ...EX, small: 1 };
    },
    () => { const n = r(20000, 999999); return { cat: 'Square root estimate', p: `√${fmtN(n)}`, a: Math.sqrt(n), T: 16, tol: [.01, .06], kind: 'rel', hint: 'Estimate. Close answers get partial credit' }; },
    () => { const [b, e] = pick([[2, r(11, 16)], [3, r(6, 8)], [4, r(5, 7)], [6, r(4, 5)], [7, 4], [9, 4], [11, r(3, 4)], [12, 3], [13, 3], [15, 3]]); return { cat: 'Exponents', p: `${b}${sup(e)}`, a: b ** e, T: 16, ...EX }; },
    () => ({ cat: 'Memory', mem: digits(10), show: 4000, T: 12, kind: 'mem' }),
    () => { const a = r(201, 989), b = r(201, 989); return { cat: 'Estimation', p: `${a} × ${b} ≈ ?`, a: a * b, T: 15, tol: [.02, .12], kind: 'rel', hint: 'Estimate. Within 2% is full credit' }; },
    () => { let a = r(12, 30), b = r(3, 9), c = r(11, 25), d = r(2, 8); if (a * b < c * d) [a, b, c, d] = [c, d, a, b]; return { cat: 'Order of operations', p: `${a} × ${b} − ${c} × ${d}`, a: a * b - c * d, T: 18, ...EX }; },
    () => { let b, e, v; do { b = r(3, 9); e = r(6, 12); v = b ** e; } while (v < 2e6 || v > 3e9); return { cat: 'Hard exponent estimate', p: `${b}${sup(e)} ≈ ? million`, a: v / 1e6, T: 22, tol: [.03, .2], kind: 'rel', hint: 'Answer in millions, e.g. 4.3 means 4,300,000' }; },
    () => { const a = r(23, 89), b = r(112, 489); return { cat: 'Final boss', p: `${a} × ${b}`, a: a * b, T: 30, ...EX }; },
  ];
  return gens.map(g => g());
}

export const showAnswer = q => q.kind === 'mem' ? q.mem
  : (q.kind === 'abs' || !Number.isInteger(q.a)) ? String(Math.round(q.a * 100) / 100) : fmtN(q.a);

// Returns correctness from 0 to 1 (partial credit for estimates and memory).
export function grade(q, raw) {
  raw = raw == null ? '' : String(raw);
  if (q.kind === 'mem') {
    const v = raw.replace(/\D/g, ''); if (!v) return 0;
    let m = 0; for (let i = 0; i < q.mem.length; i++) if (v[i] === q.mem[i]) m++;
    if (v.length !== q.mem.length) m = Math.max(0, m - Math.abs(v.length - q.mem.length));
    return m === q.mem.length ? 1 : Math.floor(m / q.mem.length * 10) / 10;
  }
  const v = parseFloat(raw.replace(/[,\s]/g, '')); if (!isFinite(v)) return 0;
  const err = q.kind === 'rel' && q.a !== 0 ? Math.abs(v - q.a) / Math.abs(q.a) : Math.abs(v - q.a);
  if (err <= q.tol[0]) return 1; if (err >= q.tol[1]) return 0;
  return Math.round((1 - (err - q.tol[0]) / (q.tol[1] - q.tol[0])) * 10) / 10;
}

// 100 points scaled by correctness, plus up to 50 for speed.
// Full speed bonus at half the target time, none at twice the target time.
export const points = (q, c, t) => c <= 0 ? 0 : Math.round(100 * c + 50 * c * Math.min(1, Math.max(0, (2 * q.T - t) / (1.5 * q.T))));

// Score a whole run: answers is [{v, t}] in question order.
export function scoreRun(date, answers) {
  const qs = makeQuestions(date);
  let score = 0, time = 0, correct = 0; const marks = [];
  qs.forEach((q, i) => {
    const a = answers[i] || {}; const t = Math.max(0, Math.min(600, Number(a.t) || 0));
    const c = grade(q, a.v); const p = points(q, c, t);
    score += p; time += t + (c < 1 ? MISS_PENALTY_S : 0); if (c >= 1) correct++;
    marks.push(c >= 1 ? 'g' : c > 0 ? 'y' : 'r');
  });
  return { score, time: Math.round(time * 10) / 10, correct, grid: marks.join('') };
}
