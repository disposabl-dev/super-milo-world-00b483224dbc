import type { Answer, Draw } from './app.contract.d.ts';
import { advance, CHECKPOINT, createRun, GOAL, status, STEP } from './world';

const cloud = import.meta.env.CONVEX_ORIGIN ?? '';
const site = import.meta.env.CONVEX_SITE_ORIGIN ?? '';
export const backendOrigins = { cloud, site };
export const appId = 'com.disposabl.supermiloworld';
export const grants = '';
export const surfaces = { world: 8 };

let world = createRun();
let revision = 0;
let last = -1;
let owed = 0;
let camera = 0;

export const answer: Answer = (source) => {
  if (source !== 'readHud') throw { kind: 'UnknownSource', message: source };
  return status(world);
};

export const draw: Draw = (surface, args, c, frame) => {
  if (surface !== 'world') return false;
  const [playing, paused, night, restart, fromCheckpoint, move, jump, sprint] = args;
  const ms = frame.time;
  const dt = last < 0 ? 0 : Math.max(0, Math.min(.05, (ms - last) / 1000));
  last = ms;
  if (revision !== restart) {
    world = createRun(fromCheckpoint);
    revision = restart;
    camera = fromCheckpoint ? CHECKPOINT - 4.5 : 0;
    owed = 0;
  }
  if (playing && !paused && !world.dead && !world.cleared) {
    owed += dt;
    while (owed >= STEP) {
      advance(world, move, jump, sprint);
      owed -= STEP;
    }
  } else owed = 0;

  const w = frame.width, h = frame.height;
  const u = Math.min(w / 9.5, h / 8.7);
  const base = h * .76;
  const goalCam = Math.max(0, Math.min(71 - w / u, world.x - w / u * .36));
  camera += (goalCam - camera) * Math.min(1, dt * 13);
  const px = (x: number) => (x - camera) * u;
  const py = (y: number) => base - y * u;
  const rect = (x: number, y: number, width: number, height: number, color: string) => {
    c.fillStyle = color; c.fillRect(x, y, width, height);
  };
  const oval = (x: number, y: number, rx: number, ry: number, color: string) => {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill();
  };
  const worldRect = (x: number, y: number, width: number, height: number, color: string) =>
    rect(px(x), py(y + height), width * u, height * u, color);
  const glyph = (text: string, x: number, y: number, size: number, color: string) => {
    c.fillStyle = color; c.font = `bold ${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y);
  };
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, night ? '#101635' : '#357fae');
  sky.addColorStop(.82, night ? '#60527c' : '#b9dfdc');
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  oval(w * .77, h * .21, h * .077, h * .077, night ? '#f6edce' : '#fff1b1');
  if (night) {
    for (let i = 0; i < 29; i++) {
      const x = ((i * 193 + 21) % 823) * w / 823, y = ((i * 73 + 14) % 277) * h / 540;
      oval(x, y, 1 + i % 3 * .32, 1 + i % 3 * .32, i % 2 ? '#f1dab9' : '#b5c4eb');
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    const stride = 4.5 * u, drift = camera * u * (.13 + layer * .16);
    c.beginPath(); c.moveTo(-stride, h);
    for (let i = -1; i <= w / stride + 2; i++) {
      const x = i * stride - drift % stride, y = base - (.82 - layer * .13) * u;
      c.lineTo(x, y);
      c.bezierCurveTo(x + stride * .28, y - (1.6 - layer * .33) * u, x + stride * .62, y - (2.1 - layer * .36) * u, x + stride, y);
    }
    c.lineTo(w + stride, h); c.closePath();
    c.fillStyle = (night ? ['#4e4d72', '#3e516b', '#324b57'] : ['#a0cacf', '#75b8b0', '#4d9b8c'])[layer];
    c.fill();
  }
  for (let i = 0; i < 5; i++) {
    const x = ((i * w * .27 - camera * 5 + w) % w), y = h * (.22 + (i % 3) * .095);
    const color = night ? '#78789b' : '#d7eae3';
    oval(x, y, u * .62, u * .20, color);
    oval(x + u * .12, y - u * .13, u * .31, u * .22, color);
    oval(x + u * .45, y + u * .04, u * .53, u * .16, color);
  }
  const visible = (x: number, span = 1) => px(x + span) >= -u && px(x) <= w + u;
  for (const tile of world.tiles) {
    const { x, y, w: tw, h: th, kind } = tile;
    if (tile.gone || !visible(x, tw)) continue;
    if (kind === 'ground') {
      worldRect(x, y, tw, th, '#6d3e40'); worldRect(x, -.27, tw, .27, '#dc965b');
      worldRect(x, -.14, tw, .14, '#eab376'); worldRect(x, -.40, tw, .13, '#a35f48');
      for (let j = Math.max(x, Math.floor(camera)); j < Math.min(x + tw, camera + w / u + 1); j++) {
        worldRect(j + .10, -.81, .27, .10, '#95534a');
        worldRect(j + .49, -1.17, .36, .12, '#a9604b');
        worldRect(j + .12, -1.66, .35, .11, '#8e5249');
      }
    } else if (kind === 'pipe') {
      worldRect(x, y, tw, th, '#235b59'); worldRect(x + .09, y, tw * .57, th, '#428c72');
      worldRect(x + .25, y, tw * .17, th, '#74b78a'); worldRect(x, th - .30, tw, .30, '#6bae7c');
      worldRect(x + .06, th - .09, tw - .12, .09, '#a9cb87');
    } else {
      const color = tile.used ? '#b7987a' : kind === 'coin' || kind === 'berry' ? '#f5bc50' : kind === 'stone' ? '#5d7378' : '#ba674a';
      worldRect(x, y, tw, th, '#503849'); worldRect(x + .055, y + .07, tw - .11, th - .13, color);
      worldRect(x + .08, y + th - .14, tw - .16, .08, '#f3c78c');
      if (kind === 'brick') {
        worldRect(x + .08, y + .43, .85, .055, '#804a46');
        worldRect(x + .48, y + .48, .06, .36, '#804a46');
      }
      if (!tile.used && (kind === 'coin' || kind === 'berry')) glyph('?', px(x + .5), py(y + .49), u * .62, '#754034');
    }
  }
  for (const coin of world.coins) if (!coin.taken && visible(coin.x)) {
    const rx = (.10 + .09 * Math.abs(Math.sin(ms / 250 + coin.x))) * u;
    oval(px(coin.x), py(coin.y), rx, u * .235, '#bd6b40');
    oval(px(coin.x) - rx * .09, py(coin.y + .025), rx * .82, u * .20, '#ffd271');
    if (rx > u * .12) rect(px(coin.x) - rx * .30, py(coin.y + .11), rx * .22, u * .19, '#fff0ad');
  }
  for (const b of world.berries) if (!b.taken && visible(b.x)) {
    oval(px(b.x), py(b.y), .23 * u, .20 * u, '#eb5265'); oval(px(b.x + .08), py(b.y + .21), .12 * u, .06 * u, '#a7c674');
  }
  for (const [x, color, height] of [[CHECKPOINT, world.checkpoint ? '#fff1a2' : '#e98c62', 2.8], [GOAL, '#e96759', 4.8]] as const) {
    if (!visible(x)) continue;
    worldRect(x, 0, .08, height, '#f0dac3'); oval(px(x + .04), py(height), .11 * u, .11 * u, '#ffe29c');
    const flag = x === GOAL && world.cleared ? .85 : height - .67;
    c.beginPath(); c.moveTo(px(x + .08), py(flag + .58)); c.lineTo(px(x + 1.03), py(flag + .36));
    c.lineTo(px(x + .08), py(flag)); c.closePath(); c.fillStyle = color; c.fill();
  }
  if (visible(67, 3.8)) {
    worldRect(67.2, 0, 3.8, 2.9, '#684c66'); worldRect(68.15, 0, 2.1, 4.25, '#91647b');
    for (const x of [68.15, 68.95, 69.75]) worldRect(x, 4.24, .45, .42, '#91647b');
    worldRect(68.77, 0, .95, 1.55, '#41364e'); worldRect(68.89, 2.75, .42, .65, '#ffd271');
  }
  for (const e of world.enemies) if (e.hp && visible(e.x)) {
    const wide = e.kind === 3 ? .62 : .39, tall = e.kind === 3 ? .57 : .27;
    const clr = e.shield && Math.floor(ms / 65) % 2 ? '#fff0c8' : e.kind === 1 ? '#92534b' : e.kind === 2 ? '#42766e' : '#894967';
    oval(px(e.x - wide * .63), py(e.y + .07), u * wide * .57, u * .085, '#413448');
    oval(px(e.x + wide * .63), py(e.y + .07), u * wide * .57, u * .085, '#413448');
    oval(px(e.x), py(e.y + tall + .07), u * wide, u * tall, clr);
    for (const d of [-1, 1]) {
      oval(px(e.x + d * wide * .35), py(e.y + tall * 1.3), .063 * u, .085 * u, '#fff1c8');
      oval(px(e.x + d * wide * .35 + e.dx * .02), py(e.y + tall * 1.3), .028 * u, .037 * u, '#372a43');
    }
    if (e.kind === 3) glyph('♛', px(e.x), py(e.y + 1.17), u * .53, '#ffc969');
  }
  if (!world.dead && !(world.shield > 0 && Math.floor(ms / 76) % 2)) {
    c.save(); c.translate(px(world.x), py(world.y)); c.scale(u * world.facing, u);
    const scale = world.big ? 1.24 : 1;
    c.scale(scale, scale);
    const swing = playing && !paused && world.grounded && Math.abs(world.vx) > .3 ? Math.sin(world.stride) * .10 : 0;
    oval(-.13 + swing, -.065, .135, .068, '#4b3546'); oval(.13 - swing, -.065, .135, .068, '#4b3546');
    oval(-.035, -.34, .245, .247, '#24465f'); oval(-.22, -.43, .095, .13, '#e36852');
    oval(.19, -.32, .09, .11, '#f4bb83');
    oval(.012, -.67, .216, .215, '#f5bf8b'); oval(.176, -.662, .09, .06, '#f6c391');
    oval(-.019, -.84, .26, .12, '#d24840'); oval(.15, -.798, .207, .047, '#e85e4c');
    oval(-.072, -.849, .061, .041, '#f4c283'); oval(.097, -.7, .025, .04, '#453046');
    oval(.07, -.421, .034, .034, '#ffd779'); c.restore();
  }
  return !paused && !world.dead && !world.cleared && (playing || Math.abs(goalCam - camera) > .05);
};
