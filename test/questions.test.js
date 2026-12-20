import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestions, grade, points, scoreRun, showAnswer } from '../public/questions.js';

test('same date gives the same 20 questions', () => {
  assert.deepEqual(makeQuestions('2026-12-20'), makeQuestions('2026-12-20'));
  assert.equal(makeQuestions('2026-12-20').length, 20);
  assert.notDeepEqual(makeQuestions('2026-12-20'), makeQuestions('2026-12-21'));
});

test('exact answers grade 1, wrong answers 0, estimates get partial credit', () => {
  for (let d = 1; d <= 60; d++) {
    const date = new Date(Date.UTC(2027, 0, d)).toISOString().slice(0, 10);
    for (const q of makeQuestions(date)) {
      assert.equal(grade(q, q.kind === 'mem' ? q.mem : String(q.a)), 1, `${date} ${q.cat}`);
      if (q.kind === 'rel' && q.tol[0] > 0.001) {
        const c = grade(q, String(q.a * (1 + (q.tol[0] + q.tol[1]) / 2)));
        assert.ok(c > 0 && c < 1, `partial ${q.cat}`);
      }
      assert.ok(showAnswer(q).length > 0);
    }
  }
  const q = makeQuestions('2026-12-20')[0];
  assert.equal(grade(q, String(q.a + 1)), 0);
  assert.equal(grade(q, ''), 0);
  assert.equal(grade(q, 'abc'), 0);
});

test('commas in answers are accepted', () => {
  const q = makeQuestions('2026-12-20')[4];
  assert.equal(grade(q, q.a.toLocaleString('en-US')), 1);
});

test('memory gives partial credit', () => {
  const q = makeQuestions('2026-12-20').find(x => x.kind === 'mem');
  const wrongLast = q.mem.slice(0, -1) + ((+q.mem.at(-1) + 1) % 10);
  assert.ok(grade(q, wrongLast) > 0 && grade(q, wrongLast) < 1);
});

test('scoring: max 3000, misses add 10 seconds', () => {
  const qs = makeQuestions('2026-12-20');
  const perfect = scoreRun('2026-12-20', qs.map(q => ({ v: q.kind === 'mem' ? q.mem : String(q.a), t: 1 })));
  assert.equal(perfect.score, 3000); assert.equal(perfect.correct, 20); assert.equal(perfect.time, 20);
  const blank = scoreRun('2026-12-20', qs.map(() => ({ v: '', t: 2 })));
  assert.equal(blank.score, 0); assert.equal(blank.time, 240); assert.equal(blank.grid, 'r'.repeat(20));
  assert.equal(points(qs[0], 1, 100), 100);
});
