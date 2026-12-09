import { expect, test } from 'bun:test';
import { advance, CHECKPOINT, createRun, GOAL, START, status, type Run } from './world';

function step(r: Run, frames: number, move = 0, jump = false, sprint = false) {
  for (let i = 0; i < frames; i++) advance(r, move, jump, sprint);
}
function quietRun() {
  const r = createRun();
  r.enemies.forEach(e => { e.hp = 0; });
  return r;
}

test('running collects the opening coins and stops at the pipe', () => {
  const r = quietRun();
  step(r, 200, 1, false, true);
  expect(r.x).toBeCloseTo(8 - .72 - .29, 6);
  expect(status(r)).toMatchObject({ coins: 4, score: 400, lives: 3 });
});
test('simultaneous movement and jump clears a pit', () => {
  const r = quietRun();
  r.x = 13.84;
  step(r, 82, 1, true);
  expect(r.x).toBeGreaterThan(16);
  expect(r.y).toBeGreaterThan(0);
  expect(r.lives).toBe(3);
});
test('releasing jump produces a shorter jump', () => {
  const high = quietRun(), low = quietRun();
  step(high, 34, 0, true);
  step(low, 3, 0, true);
  step(low, 31);
  expect(high.y).toBeGreaterThan(low.y + 1);
});
test('question blocks award their coin only once', () => {
  const r = quietRun();
  r.x = 10;
  step(r, 20, 0, true);
  expect(r.count).toBe(1);
  step(r, 100);
  step(r, 20, 0, true);
  expect(r.count).toBe(1);
});
test('a side hit costs a life and returns Milo to the start', () => {
  const r = createRun();
  r.x = r.enemies[0].x - .5;
  step(r, 1, 1);
  expect(r.lives).toBe(2);
  expect(r.x).toBe(START);
});
test('stomping a Grump bounces without costing a life', () => {
  const r = createRun();
  r.x = r.enemies[0].x; r.y = .56; r.vy = -5;
  step(r, 1);
  expect(r.vy).toBeGreaterThan(0);
  expect(r.enemies[0].hp).toBe(0);
  expect(r.lives).toBe(3);
});
test('a checkpoint controls both respawn and a continued run', () => {
  const r = quietRun();
  r.x = CHECKPOINT + .1;
  step(r, 1);
  expect(r.checkpoint).toBe(true);
  r.x = 39; r.y = -4;
  step(r, 1);
  expect(r.x).toBe(CHECKPOINT);
  expect(r.lives).toBe(2);
  expect(createRun(true).x).toBe(CHECKPOINT);
});
test('the flag waits for three boss stomps', () => {
  const r = createRun();
  const boss = r.enemies.find(e => e.kind === 3)!;
  r.x = GOAL;
  step(r, 1);
  expect(r.cleared).toBe(false);
  for (let hp = 2; hp >= 0; hp--) {
    r.x = boss.x; r.y = 1.17; r.vy = -5; boss.shield = 0;
    step(r, 1);
    expect(boss.hp).toBe(hp);
  }
  r.x = GOAL;
  step(r, 1);
  expect(r.cleared).toBe(true);
  expect(r.score).toBeGreaterThan(1900);
});
