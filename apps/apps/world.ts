const ground = [[0, 14], [16, 38], [40, 52], [54, 71]];
type Kind = 'ground' | 'pipe' | 'wood' | 'stone' | 'coin' | 'brick' | 'berry';
type Solid = { x: number; y: number; w: number; h: number; kind: Kind; used?: boolean; gone?: boolean };
type Enemy = { x: number; y: number; min: number; max: number; hp: number; kind: number; dx: number; shield: number };
export const START = 1.6;
export const CHECKPOINT = 32;
export const GOAL = 66;
export const STEP = 1 / 120;
const HALF = .29;
export function createRun(checkpoint = false) {
  const tiles: Solid[] = ground.map(([a, b]) => ({ x: a, y: -8, w: b - a, h: 8, kind: 'ground' }));
  for (const [x, h] of [[8, 2], [21, 3], [36, 2], [48, 3]]) tiles.push({ x: x - .72, y: 0, w: 1.44, h, kind: 'pipe' });
  for (const [x, y, kind] of [
    [10, 3, 'coin'], [11, 3, 'brick'], [12, 3, 'berry'], [13, 3, 'brick'], [12, 6, 'coin'],
    [22, 3, 'brick'], [23, 3, 'coin'], [24, 3, 'brick'], [25, 3, 'coin'],
    [33, 3, 'brick'], [34, 3, 'berry'], [35, 3, 'brick'], [44, 3, 'brick'], [45, 3, 'coin'], [46, 3, 'brick'],
  ] as const) tiles.push({ x: x - .5, y: y - .5, w: 1, h: 1, kind });
  for (const [x, y] of [[18, 2.2], [28.5, 2.2], [41.5, 2.2], [56, 3.2]]) tiles.push({ x: x - 1.5, y: y - .2, w: 3, h: .4, kind: 'wood' });
  for (let i = 0; i < 4; i++) tiles.push({ x: 49 + i, y: 0, w: 1, h: i + 1, kind: 'stone' });
  const coins: { x: number; y: number; taken?: boolean }[] = [];
  for (const [a, y, n] of [[3, 1.05, 4], [17, 1.3, 3], [26, 1.3, 4], [42, 4, 3], [58, 1.3, 3]])
    for (let i = 0; i < n; i++) coins.push({ x: a + i, y });
  for (const a of [14.2, 38.2]) for (let i = 0; i < 5; i++)
    coins.push({ x: a + i * .45, y: 1.2 + Math.sin(i * Math.PI / 4) * 1.1 });
  const enemies: Enemy[] = [
    [5.5, 0, 4.2, 7.3, 1], [18.5, 0, 16.6, 20.1, 1], [27, 0, 25.8, 29.6, 1],
    [33.5, 0, 33, 35, 2], [42.5, 0, 41, 44.5, 1], [50.5, 3, 51.3, 51.7, 2], [61, 0, 58, 64, 3],
  ].map(([x, y, min, max, hp]) => ({ x, y, min, max, hp, kind: hp, dx: -1, shield: 0 }));
  return {
    x: checkpoint ? CHECKPOINT : START, y: 0, vx: 0, vy: 0, grounded: true, facing: 1,
    held: false, coyote: 0, buffer: 0, shield: 0, seconds: 300, lives: 3, score: 0, count: 0,
    big: false, checkpoint, cleared: false, dead: false, message: '', banner: 0, stride: 0,
    tiles, coins, enemies, berries: [] as { x: number; y: number; phase: number; taken: boolean }[],
  };
}
export type Run = ReturnType<typeof createRun>;
export function status(r: Run) {
  return { score: r.score, coins: r.count, lives: r.lives, time: Math.ceil(r.seconds), big: r.big,
    cleared: r.cleared, dead: r.dead, message: r.banner > 0 ? r.message : '', checkpoint: r.checkpoint,
    boss: r.x >= 55 && r.x <= 67 ? (r.enemies.find(e => e.kind === 3)?.hp ?? 0) : 0 };
}
function message(r: Run, text: string) { r.message = text; r.banner = 1.5; }
function token(r: Run) { r.count++; r.score += 100; }
function hurt(r: Run, fall = false) {
  if (!fall && r.shield > 0) return;
  if (!fall && r.big) {
    r.big = false; r.shield = 1.5; message(r, 'Watch out!'); return;
  }
  r.big = false;
  if (--r.lives <= 0) { r.dead = true; return; }
  r.x = r.checkpoint ? CHECKPOINT : START;
  r.y = 0; r.vx = 0; r.vy = 0; r.buffer = 0; r.coyote = 0; r.shield = 1.5;
  message(r, r.checkpoint ? 'Back at the checkpoint' : 'Try that jump again');
}
const overlaps = (a: number, b: number, c: number, d: number) => a < d - .00001 && b > c + .00001;
export function advance(r: Run, move: number, jump: boolean, sprint: boolean) {
  if (r.dead || r.cleared) return;
  const dt = STEP;
  r.shield = Math.max(0, r.shield - dt);
  r.banner = Math.max(0, r.banner - dt);
  r.seconds = Math.max(0, r.seconds - dt);
  if (r.seconds === 0) { r.lives = 0; r.dead = true; return; }
  const height = r.big ? 1.19 : .90;
  if (jump && !r.held) r.buffer = .13;
  if (!jump && r.held && r.vy > 4) r.vy = 4;
  r.held = jump;
  r.coyote = r.grounded ? .10 : Math.max(0, r.coyote - dt);
  r.buffer = Math.max(0, r.buffer - dt);
  if (r.buffer && r.coyote) { r.vy = 13.1; r.buffer = 0; r.coyote = 0; r.grounded = false; }
  const target = move * (sprint ? 8.6 : 6);
  r.vx += Math.max(-40 * dt, Math.min(40 * dt, target - r.vx));
  if (move) r.facing = Math.sign(move);
  r.stride += Math.abs(r.vx) * dt * 5;
  const dx = r.vx * dt;
  let x = Math.max(HALF, Math.min(70.5, r.x + dx));
  for (const tile of r.tiles) {
    if (tile.gone || !overlaps(r.y, r.y + height, tile.y, tile.y + tile.h) || !overlaps(x - HALF, x + HALF, tile.x, tile.x + tile.w)) continue;
    if (dx > 0 && r.x + HALF <= tile.x + .00001) { x = tile.x - HALF; r.vx = 0; }
    if (dx < 0 && r.x - HALF >= tile.x + tile.w - .00001) { x = tile.x + tile.w + HALF; r.vx = 0; }
  }
  r.x = x;
  const previousY = r.y;
  r.vy -= 28 * dt;
  let y = r.y + r.vy * dt;
  r.grounded = false;
  for (const tile of r.tiles) {
    if (tile.gone || !overlaps(r.x - HALF, r.x + HALF, tile.x, tile.x + tile.w)) continue;
    const top = tile.y + tile.h;
    if (r.vy <= 0 && previousY >= top - .00001 && y <= top) { y = top; r.vy = 0; r.grounded = true; }
    else if (r.vy > 0 && previousY + height <= tile.y + .00001 && y + height >= tile.y) {
      y = tile.y - height; r.vy = 0;
      if (!tile.used && tile.kind === 'coin') { tile.used = true; token(r); }
      if (!tile.used && tile.kind === 'berry') {
        tile.used = true; r.berries.push({ x: tile.x + .5, y: top + .35, phase: 0, taken: false });
      }
      if (tile.kind === 'brick' && r.big) { tile.gone = true; r.score += 50; }
    }
  }
  r.y = y;
  if (r.y < -3) { hurt(r, true); return; }
  if (!r.checkpoint && r.x >= CHECKPOINT) { r.checkpoint = true; message(r, 'Checkpoint!'); }
  for (const coin of r.coins)
    if (!coin.taken && Math.abs(coin.x - r.x) < .53 && coin.y > r.y - .19 && coin.y < r.y + height + .27) {
      coin.taken = true; token(r);
    }
  for (const b of r.berries) {
    if (b.taken) continue;
    b.phase += dt;
    if (b.phase < .5) b.y += dt;
    if (Math.abs(b.x - r.x) < .65 && b.y > r.y - .25 && b.y < r.y + height + .35) {
      b.taken = true; r.big = true; r.score += 500; message(r, 'Big Milo!');
    }
  }
  for (const e of r.enemies) {
    if (!e.hp) continue;
    e.shield = Math.max(0, e.shield - dt);
    e.x += e.dx * (e.kind === 3 ? 2.1 : 1.45) * dt;
    if (e.x < e.min || e.x > e.max) { e.x = Math.min(e.max, Math.max(e.min, e.x)); e.dx *= -1; }
    const eh = e.kind === 3 ? 1.16 : .55, top = e.y + eh;
    if (Math.abs(e.x - r.x) > (e.kind === 3 ? .85 : .62)) continue;
    if (previousY >= top && r.y <= top && r.vy < 0) {
      r.y = top; r.vy = 9.5;
      if (!e.shield) { e.hp--; e.shield = .35; r.score += e.hp ? 200 : e.kind === 3 ? 1500 : 300; }
    } else if (r.y < top && r.y + height > e.y + .06) { hurt(r); break; }
  }
  if (r.x >= GOAL) {
    if (r.enemies.some(e => e.kind === 3 && e.hp)) message(r, 'Stomp King Bramble first');
    else { r.cleared = true; r.score += Math.floor(r.seconds) * 10; }
  }
}
