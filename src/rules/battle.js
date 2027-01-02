// One fight. Pure rules: no page code and no dice after setup, so any action can be tried on a copy and shown before it happens.
import { KIND, SKILLS, GROUND as T } from './data.js';
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const at = (B, x, y) => y * B.w + x;
export const inside = (B, x, y) => x >= 0 && y >= 0 && x < B.w && y < B.h;
export const unitAt = (B, x, y) => { for (const u of B.units) if (u.hp > 0 && u.x === x && u.y === y) return u; return null; };
export const byId = (B, id) => { for (const u of B.units) if (u.id === id) return u; return null; };
export const living = (B, side) => B.units.filter(u => u.hp > 0 && u.side === side);
const isWall = (B, i) => B.g[i] === T.wall;

// map: { rows: ["..#~"], heights: ["0012"], party: [[x,y]], } units: [{k,x,y,side,skills?,hp?,max?,mods?}]
export function createBattle({ w, h, g, z, units, waves = [], seed = 1, limit = 9, grind = 0, wind = null, blow: gale = 1, place = false }) {
  const B = { w, h, g: g.slice(), z: z.slice(), fire: new Array(w * h).fill(0), units: [], round: 1, phase: 'party', over: null, seed, nid: 1, ev: null, limit, grind, line: null, sunk: 0, waves: waves.map(q => ({ ...q })) };
  if (wind) { B.wind = wind.slice(); B.gale = gale; B.turned = null; }
  for (const u of units) add(B, u);
  if (place) { B.phase = 'place'; B.starts = startTiles(B); return B; }
  turnWheel(B); for (const u of B.units) if (u.side === 1) plan(B, u, true);
  return B;
}
// ---------------------------------------------------------------- choosing where everyone starts
// Each start tile and the plain floor beside it, at much the same height
function startTiles(B) { const S = new Set(), P = living(B, 0), ok = (i, j) => B.g[j] === T.floor && !B.fire[j] && Math.abs(B.z[i] - B.z[j]) <= 1 && !B.units.some(u => u.side !== 0 && at(B, u.x, u.y) === j); for (const u of P) S.add(at(B, u.x, u.y)); for (const u of P) for (const [a, b] of DIRS) if (inside(B, u.x + a, u.y + b)) { const j = at(B, u.x + a, u.y + b); if (ok(at(B, u.x, u.y), j)) S.add(j); } return [...S]; }
export function doPlace(B, id, i) { const u = byId(B, id); if (B.phase !== 'place' || !u || u.side || !B.starts.includes(i)) return false; const x = i % B.w, y = (i / B.w) | 0, o = unitAt(B, x, y); if (o === u || (o && o.side)) return false; if (o) { o.x = u.x; o.y = u.y; } u.x = x; u.y = y; return true; }
// Creatures choose their first attacks only once everyone stands where they want to
export function startFight(B) { if (B.phase !== 'place') return false; B.phase = 'party'; delete B.starts; turnWheel(B); for (const u of B.units) if (u.side === 1) plan(B, u, true); return true; }
function add(B, o) {
  const K = KIND[o.k], m = o.mods || {};
  const u = { id: B.nid++, k: o.k, side: K.prop ? 2 : o.side, x: o.x, y: o.y, hp: o.hp ?? K.hp + (m.hp || 0), max: o.max ?? K.hp + (m.hp || 0), move: (K.move || 0) + (m.move || 0), climb: (K.climb || 0) + (m.climb || 0), pow: m.pow || 0,
    skills: o.skills || K.skills || [], cd: {}, c: {}, guard: (K.guard || 0) + (m.guard || 0) + (o.block || 0), moved: false, acted: false, dir: o.dir || 0, ...(o.block && { block: o.block }), plan: null, ref: o.ref ?? null, heavy: !!(K.heavy || m.heavy), boss: !!K.boss, fireproof: !!(K.fireproof || m.fireproof), swim: !!(K.swim || m.swim), fly: !!K.fly, mods: m };
  B.units.push(u); return u;
}
export function clone(B) {
  return { ...B, g: B.g.slice(), z: B.z.slice(), fire: B.fire.slice(), ev: null, waves: B.waves.slice(), ...(B.under && { under: { ...B.under } }), units: B.units.map(u => ({ ...u, cd: { ...u.cd }, c: { ...u.c }, plan: u.plan && { ...u.plan } })) };
}
const say = (B, e) => { if (B.ev) B.ev.push(e); };

// ---------------------------------------------------------------- moving
// Every tile a unit can walk to, with the path back. Friends can be passed, not stopped on.
export function reach(B, u) {
  const out = new Map(), start = at(B, u.x, u.y); out.set(start, { cost: 0, from: -1 });
  if (u.c.rooted || u.c.frozen) return out;
  const q = [[start, 0]];
  while (q.length) {
    let m = 0; for (let i = 1; i < q.length; i++) if (q[i][1] < q[m][1]) m = i;
    const [i, cost] = q.splice(m, 1)[0]; if (cost > out.get(i).cost) continue;
    const x = i % B.w, y = (i / B.w) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (!inside(B, nx, ny)) continue;
      const n = at(B, nx, ny), k = B.g[n]; if (k === T.wall || (k === T.pit && !u.fly)) continue;
      const up = B.z[n] - B.z[i]; if (!u.fly && (up > u.climb || up < -2)) continue;
      const o = unitAt(B, nx, ny); if (o && o.side !== u.side) continue;
      const c = cost + (k === T.plank && u.side === 0 ? 0 : 1) + (!u.fly && (k === T.bramble || (k === T.water && !u.swim)) ? 1 : 0); if (c > u.move) continue;
      const old = out.get(n); if (old && old.cost <= c) continue;
      out.set(n, { cost: c, from: i }); q.push([n, c]);
    }
  }
  for (const [i] of out) if (i !== start && (B.g[i] === T.pit || unitAt(B, i % B.w, (i / B.w) | 0))) out.get(i).pass = true;
  return out;
}
export const pathTo = (R, i) => { const p = []; while (i !== -1) { p.unshift(i); i = R.get(i).from; } return p; };
export function walk(B, u, i, R = reach(B, u)) {
  const r = R.get(i); if (!r || r.pass) return false;
  const path = pathTo(R, i); say(B, { k: 'walk', id: u.id, path });
  if (path.length > 1) { const a = path[path.length - 2]; u.dir = DIRS.findIndex(([dx, dy]) => at(B, (a % B.w) + dx, ((a / B.w) | 0) + dy) === i); }
  u.x = i % B.w; u.y = (i / B.w) | 0;
  path.forEach((s, n) => { if (n) touch(B, u, s, s === i); if (s !== i) quit(B, u, s); });
  return true;
}
// Thin ice holds somebody once: it breaks behind whoever leaves it
function quit(B, u, i) { const o = unitAt(B, i % B.w, (i / B.w) | 0); if (B.g[i] === T.thin && !u.fly && (!o || o === u)) { B.g[i] = T.pit; B.fire[i] = 0; say(B, { k: 'ground', i, crack: 1 }); } }
// The floor under tile i is gone. Whoever stood there goes with it.
function collapse(B, i, by) { B.g[i] = T.pit; B.fire[i] = 0; say(B, { k: 'ground', i, crack: 1 }); const o = unitAt(B, i % B.w, (i / B.w) | 0); if (!o || o.fly) return; const n = o.side === 1 && !o.boss ? -1 : freeNear(B, o.x, o.y); say(B, { k: 'pit', id: o.id, x: o.x, y: o.y }); if (n < 0) { o.fell = true; o.hp = 0; o.plan = null; if (o.side === 1) B.sunk++; say(B, { k: 'die', id: o.id, x: o.x, y: o.y }); return; } o.x = n % B.w; o.y = (n / B.w) | 0; harm(B, o, o.boss ? 5 : o.side ? 9 : fallHurt(o), 'pit', by); }
const fallHurt = u => (u.mods.light ? 2 : 4);
// What the ground does to someone entering a tile
function touch(B, u, i, stop) {
  if (u.hp <= 0 || (u.fly && !stop)) return;
  if (B.fire[i] > 0 && !u.fireproof) { if (stop || !u.c.burning) give(B, u, 'burning', 2); }
  if (B.g[i] === T.water) { if (u.c.burning) delete u.c.burning; if (u.side < 2) u.c.wet = 2; }
  if (B.g[i] === T.lava && stop && !u.fireproof) { harm(B, u, 3, 'fire'); give(B, u, 'burning', 2); }
  if (B.g[i] === T.bramble && stop && u.side < 2 && !u.fly && !u.mods.thornproof) harm(B, u, 1, 'thorn');
}
function give(B, u, c, n) {
  if (u.side === 2 && c !== 'burning') return;
  if (c === 'burning') { if (u.fireproof) return; if (u.c.wet || B.g[at(B, u.x, u.y)] === T.water) { delete u.c.wet; return; } delete u.c.frozen; }
  if (c === 'stunned' && u.boss) return;
  if (c === 'frozen' && u.boss) { u.c.rooted = 1; return; }
  u.c[c] = Math.max(u.c[c] || 0, n); say(B, { k: 'give', id: u.id, c });
}

// ---------------------------------------------------------------- hurting and shoving
export function harm(B, u, n, why, by) {
  if (u.hp <= 0 || n <= 0) return 0;
  const direct = why === 'hit' || why === 'shock';
  if (direct && u.c.marked) { n += 2; delete u.c.marked; }
  if (direct && u.c.frozen) { n += 1; delete u.c.frozen; }
  if (u.guard > 0 && !['burn', 'pit', 'fall'].includes(why)) { const g = Math.min(u.guard, n); u.guard -= g; n -= g; if (g) say(B, { k: 'guard', id: u.id, n: g }); }
  n = Math.min(n, u.hp); u.hp -= n;
  say(B, { k: 'harm', id: u.id, n, why, x: u.x, y: u.y });
  if (direct && by && by !== u && by.hp > 0 && (KIND[u.k].thorns || u.mods.thorns) && Math.abs(by.x - u.x) + Math.abs(by.y - u.y) === 1) harm(B, by, 1, 'thorn');
  if (u.hp <= 0) die(B, u, by);
  return n;
}
function die(B, u, by) {
  if (by && by.side === 0 && u.side === 1 && by.mods.dash) by.moved = false;
  u.hp = 0; u.plan = null; say(B, { k: 'die', id: u.id, x: u.x, y: u.y });
  const sp = KIND[u.k].splits; if (sp) for (let k = 0; k < sp[1]; k++) { const i = freeNear(B, u.x, u.y); if (i >= 0) { const n = add(B, { k: sp[0], x: i % B.w, y: (i / B.w) | 0, side: u.side, dir: 1 }); say(B, { k: 'spawn', id: n.id }); } }
  if (KIND[u.k].leaves) setGround(B, at(B, u.x, u.y), KIND[u.k].leaves);
  const b = KIND[u.k].bursts;
  if (b) { say(B, { k: 'burst', x: u.x, y: u.y }); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = u.x + dx, y = u.y + dy; if (!inside(B, x, y) || isWall(B, at(B, x, y))) continue; ignite(B, at(B, x, y)); const o = unitAt(B, x, y); if (o) { harm(B, o, b, 'burst', by); if (o.hp > 0 && (dx || dy)) shove(B, o, Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)], 1, by); } } }
}
// Moves a unit n tiles in a direction. Collisions, drops, pits and ice are all resolved here.
export function shove(B, u, d, n, by) {
  if (u.hp <= 0 || (!d[0] && !d[1])) return;
  if (u.k === 'anchor') return; if (u.heavy && n > 0) n -= 1;
  let slid = 0;
  while (n > 0 && u.hp > 0) {
    const x = u.x + d[0], y = u.y + d[1], i0 = at(B, u.x, u.y);
    if (!inside(B, x, y)) { bump(B, u, null, by); return; }
    const i = at(B, x, y), o = unitAt(B, x, y);
    if (isWall(B, i) || B.z[i] - B.z[i0] >= 2) { bump(B, u, null, by); return; }
    if (B.z[i] - B.z[i0] === 1 && !slid && B.g[i0] !== T.ice) { /* a single step up can be shoved over */ }
    if (o) { bump(B, u, o, by); return; }
    u.x = x; u.y = y; say(B, { k: 'slide', id: u.id, x, y }); quit(B, u, i0);
    if (B.g[i] === T.pit && !u.fly) {
      say(B, { k: 'pit', id: u.id, x, y });
      const dry = B.g[i0] === T.pit ? freeNear(B, i0 % B.w, (i0 / B.w) | 0) : i0, i1 = dry < 0 ? i0 : dry; if (u.boss) { u.x = i1 % B.w; u.y = (i1 / B.w) | 0; harm(B, u, 5, 'pit', by); } else if (u.side === 0) { u.x = i1 % B.w; u.y = (i1 / B.w) | 0; harm(B, u, fallHurt(u), 'pit', by); } else { u.fell = true; u.hp = 0; if (u.side === 1) B.sunk++; u.plan = null; say(B, { k: 'die', id: u.id, x, y }); }
      return;
    }
    const drop = B.z[i0] - B.z[i]; if (drop > 1 && !u.fly && !u.mods.nofall) harm(B, u, drop, 'fall', by);
    n--; if (B.g[i] === T.ice && n === 0 && slid < 8) { n = 1; slid++; }
    touch(B, u, i, n === 0);
  }
}
function bump(B, u, o, by) { say(B, { k: 'bump', id: u.id, o: o && o.id }); harm(B, u, 1, 'bump', by); if (o) harm(B, o, 1, 'bump', by); }

// ---------------------------------------------------------------- ground
function ignite(B, i) {
  if (B.g[i] === T.wall || B.g[i] === T.pit || B.g[i] === T.lava) return;
  if (B.g[i] === T.water) return;
  if (B.g[i] === T.plank) unplank(B, i);
  if (B.g[i] === T.thin) { collapse(B, i); return; }
  if (B.g[i] === T.pit || B.g[i] === T.water || B.g[i] === T.lava) return;
  if (B.g[i] === T.ice) { B.g[i] = T.water; return; }
  if (B.g[i] === T.oil) {   // the whole connected pool goes up
    const q = [i]; const lit = []; while (q.length) { const j = q.pop(); if (B.g[j] !== T.oil) continue; B.g[j] = T.floor; B.fire[j] = 3; lit.push(j); const x = j % B.w, y = (j / B.w) | 0; for (const [dx, dy] of DIRS) if (inside(B, x + dx, y + dy)) q.push(at(B, x + dx, y + dy)); }
    say(B, { k: 'blaze', tiles: lit }); for (const j of lit) { const o = unitAt(B, j % B.w, (j / B.w) | 0); if (o) { harm(B, o, o.fireproof ? 0 : 1, 'fire'); if (o.hp > 0) give(B, o, 'burning', 2); } } return;
  }
  if (B.g[i] === T.bramble) B.g[i] = T.floor;
  B.fire[i] = Math.max(B.fire[i], 2); say(B, { k: 'blaze', tiles: [i] });
  const o = unitAt(B, i % B.w, (i / B.w) | 0); if (o) give(B, o, 'burning', 2);
}
function setGround(B, i, kind) {
  if (kind === 'fire') return ignite(B, i);
  const g = B.g[i]; if (g === T.wall || g === T.pit || g === T.lava || (g >= T.east && g <= T.north)) return;
  if (kind === 'thin') { if (g !== T.floor && g !== T.ice && g !== T.bramble) return; B.g[i] = T.thin; B.fire[i] = 0; say(B, { k: 'ground', i }); return; }
  if (g === T.plank && kind !== 'water') return;
  if (kind === 'water') { B.fire[i] = 0; if (g !== T.ice && g !== T.thin && g !== T.plank) B.g[i] = T.water; const o = unitAt(B, i % B.w, (i / B.w) | 0); if (o && o.side < 2) { delete o.c.burning; o.c.wet = 2; } }
  if (kind === 'oil') { if (B.fire[i] > 0) { B.fire[i] = 3; return; } if (g !== T.water && g !== T.thin) B.g[i] = T.oil; }
  if (kind === 'ice' && (g === T.water || g === T.thin)) B.g[i] = T.ice;
  say(B, { k: 'ground', i });
}
// Boards remember what they cover, and give it back when they burn or are kicked away
function lay(B, i, z) { const g = B.g[i]; if (g === T.wall || g === T.plank || (g >= T.east && g <= T.north)) return; (B.under ||= {})[i] = [g, B.z[i]]; if (g === T.pit) B.z[i] = z; B.g[i] = T.plank; B.fire[i] = 0; say(B, { k: 'ground', i }); }
function unplank(B, i, by) { const q = B.under?.[i]; if (B.g[i] !== T.plank) return; if (q) delete B.under[i]; const g = q ? q[0] : T.floor; if (g === T.pit) return collapse(B, i, by); B.g[i] = g; if (q && g !== T.pit) B.z[i] = B.z[i]; say(B, { k: 'ground', i }); }
const raise = (B, i, n, by) => {
  const o = unitAt(B, i % B.w, (i / B.w) | 0); if (B.g[i] === T.wall || B.g[i] === T.pit) return;
  if (n < 0 && B.z[i] === 0) { if (!o) { B.g[i] = T.pit; B.fire[i] = 0; } } else B.z[i] = Math.max(0, Math.min(3, B.z[i] + n));
  say(B, { k: 'raise', i });
};

// ---------------------------------------------------------------- aiming
export function sight(B, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2, a = B.z[at(B, x0, y0)] + 1.2, b = B.z[at(B, x1, y1)] + 1.2;
  for (let k = 1; k < n; k++) { const t = k / n, x = Math.round(x0 + (x1 - x0) * t + 1e-6), y = Math.round(y0 + (y1 - y0) * t + 1e-6); if ((x === x0 && y === y0) || (x === x1 && y === y1)) continue; const i = at(B, x, y); if (isWall(B, i) || B.z[i] > a + (b - a) * t) return false; }
  return true;
}
const dirTo = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0; return Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; };
// Legal target tiles for a skill from where the unit stands
export function targets(B, u, id) {
  const s = SKILLS[id], out = [], max = s.range[1] + (s.range[1] > 1 && u.mods.reach ? u.mods.reach : 0);
  if (s.aim === 'self') return [at(B, u.x, u.y)];
  if (s.aim === 'dir') { for (const [dx, dy] of DIRS) if (inside(B, u.x + dx, u.y + dy) && !isWall(B, at(B, u.x + dx, u.y + dy))) out.push(at(B, u.x + dx, u.y + dy)); return out; }
  for (let y = Math.max(0, u.y - max); y <= Math.min(B.h - 1, u.y + max); y++) for (let x = Math.max(0, u.x - max); x <= Math.min(B.w - 1, u.x + max); x++) {
    const d = Math.abs(x - u.x) + Math.abs(y - u.y), i = at(B, x, y); if (d < s.range[0] || d > max || isWall(B, i)) continue;
    const o = unitAt(B, x, y);
    if (s.aim === 'enemy' && (!o || o.side === u.side)) continue;
    if (s.aim === 'ally' && (!o || o.side !== u.side)) continue;
    if (s.aim === 'any' && (!o || o === u)) continue;
    if (s.only && B.g[i] !== T[s.only]) continue; if (s.fx.swap && B.g[i] === T.pit) continue;
    if (s.aim === 'empty' && (o || B.g[i] === T.pit || B.g[i] === T.lava)) continue;
    if (d === 1 && max === 1 && Math.abs(B.z[i] - B.z[at(B, u.x, u.y)]) > 2) continue;
    if (!s.arc && d > 1 && !sight(B, u.x, u.y, x, y)) continue;
    out.push(i);
  }
  return out;
}
// Second click for Toss
export function tossSpots(B, u, id) { const s = SKILLS[id], out = []; for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const d = Math.abs(x - u.x) + Math.abs(y - u.y), i = at(B, x, y); if (d >= 1 && d <= s.reach && !isWall(B, i) && !unitAt(B, x, y)) out.push(i); } return out; }
// Tiles a skill will affect
export function shape(B, u, id, i) {
  const s = SKILLS[id], x = i % B.w, y = (i / B.w) | 0, d = dirTo(u.x, u.y, x, y), out = [], put = (a, b) => { if (inside(B, a, b) && !isWall(B, at(B, a, b))) { out.push(at(B, a, b)); return true; } return false; };
  const [kind, len] = s.area.split(':');
  if (kind === 'one' || kind === 'leap' || kind === 'toss') out.push(i);
  if (kind === 'cross') { put(x, y); for (const [a, b] of DIRS) put(x + a, y + b); }
  if (kind === 'near') { for (let b = -len; b <= +len; b++) for (let a = -len; a <= +len; a++) if (Math.abs(a) + Math.abs(b) <= +len && (a || b)) put(u.x + a, u.y + b); }
  if (kind === 'party') for (const o of living(B, u.side)) out.push(at(B, o.x, o.y));
  if (kind === 'patch') { const q = [i], seen = new Set(q); while (q.length) { const j = q.pop(); if (B.g[j] !== T.plank) continue; out.push(j); for (const [a, b] of DIRS) { const X = (j % B.w) + a, Y = ((j / B.w) | 0) + b; if (inside(B, X, Y) && !seen.has(at(B, X, Y))) { seen.add(at(B, X, Y)); q.push(at(B, X, Y)); } } } }
  if (kind === 'ring') for (const [a, b] of DIRS) put(x + a, y + b);
  if (kind === 'burst') for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) put(x + a, y + b);
  if (kind === 'line') for (let k = 1; k <= +len; k++) if (!put(u.x + d[0] * k, u.y + d[1] * k)) break;
  if (kind === 'cone') { if (put(u.x + d[0], u.y + d[1])) for (let k = -1; k <= 1; k++) put(u.x + d[0] * 2 + d[1] * k, u.y + d[1] * 2 + d[0] * k); }
  if (kind === 'sweep') for (let k = -1; k <= 1; k++) put(u.x + d[0] + d[1] * k, u.y + d[1] + d[0] * k);
  if (kind === 'bolt' || kind === 'charge') { const z = B.z[at(B, u.x, u.y)]; let pz = z; for (let k = 1; k <= s.range[1]; k++) { const a = u.x + d[0] * k, b = u.y + d[1] * k; if (!inside(B, a, b) || isWall(B, at(B, a, b))) break; const j = at(B, a, b); if (kind === 'bolt' ? B.z[j] > z + 1 : B.z[j] - pz > 1 || B.g[j] === T.pit) break; pz = B.z[j]; out.push(j); if (unitAt(B, a, b)) break; } }
  return out;
}

// ---------------------------------------------------------------- doing
const RISE = ['burning', 'wet', 'frozen', 'rooted', 'marked'];
// What a hit on tile j comes to. The rules, the numbers on the board and the descriptions all use this.
export function blow(B, u, f, j, o = null, z0 = B.z[at(B, u.x, u.y)]) { const n = f.hit + power(B, u, o) + (u.mods.high && z0 > B.z[j] ? 1 : 0), dz = z0 - B.z[j]; return f.high ? n + (dz > 0 ? f.high : 0) : Math.max(1, n + (dz > 0 ? 1 : dz < 0 ? -1 : 0)); }
// A skill's description with this one's real damage on level ground
export function tell(B, u, id, real = null) {
  const s = SKILLS[id], f = s.fx, m = u.mods; let t = s.text; const up = (re, base, n) => { if (n !== base) t = t.replace(re, (q, a) => a + n); };
  if (f.hit) { const n = real ?? Math.max(f.high ? 0 : 1, f.hit + power(B, u, null)); up(new RegExp(`(\\b(?:for|take) )${f.hit}\\b`), f.hit, n); if (n !== f.hit) t = t.replace(new RegExp(`\\b${f.hit}(?= damage)`), n); }
  if (f.push && m.push) up(new RegExp(`(\\bpush[^.]*? )${f.push}\\b`, 'i'), f.push, f.push + m.push); if (f.guard && m.shield) up(new RegExp(`(\\bblock the next )${f.guard}\\b`, 'i'), f.guard, f.guard + m.shield); if (f.heal && m.heal) up(new RegExp(`(\\bheal[^.]*? for )${f.heal}\\b`, 'i'), f.heal, f.heal + m.heal); return t;
}
function power(B, u, o) { const m = u.mods; let n = u.pow + (u.c.driven ? 1 : 0); if (m.low && u.hp * 2 <= u.max) n += m.low; if (m.full && u.hp >= u.max) n += m.full; if (m.vs && o) for (const c of RISE) if (m.vs === c && (o.c[c] || (c === 'wet' && B.g[at(B, o.x, o.y)] === T.water))) { n++; break; } return n; }
export function use(B, u, id, i, i2 = -1) {
  const s = SKILLS[id], f = s.fx, tiles = shape(B, u, id, i), x = i % B.w, y = (i / B.w) | 0, d0 = dirTo(u.x, u.y, x, y), z0 = B.z[at(B, u.x, u.y)];
  if (s.aim !== 'self' && (d0[0] || d0[1])) u.dir = DIRS.findIndex(q => q[0] === d0[0] && q[1] === d0[1]);
  if (s.cd) u.cd[id] = s.cd + 1;
  say(B, { k: 'use', id: u.id, skill: id, i, tiles });
  const kind = s.area.split(':')[0];
  if (kind === 'toss') { const o = unitAt(B, x, y); if (!o || i2 < 0) return; const from = B.z[i]; quit(B, o, i); o.x = i2 % B.w; o.y = (i2 / B.w) | 0; say(B, { k: 'fly', id: o.id, x: o.x, y: o.y }); if (B.g[i2] === T.pit) { const bk = B.g[i] === T.pit ? freeNear(B, x, y) : i; o.x = bk % B.w; o.y = (bk / B.w) | 0; if (o.side === 1 && !o.boss) { o.hp = 0; o.plan = null; o.fell = true; B.sunk++; say(B, { k: 'pit', id: o.id, x: i2 % B.w, y: (i2 / B.w) | 0 }); say(B, { k: 'die', id: o.id, x: i2 % B.w, y: (i2 / B.w) | 0 }); } else harm(B, o, o.boss ? 5 : fallHurt(o), 'pit', u); return; } if (o.side !== u.side) harm(B, o, f.hit + power(B, u, o), 'hit', u); const drop = from - B.z[i2]; if (drop > 1) harm(B, o, drop, 'fall', u); touch(B, o, i2, true); return; }
  if (kind === 'leap') { quit(B, u, at(B, u.x, u.y)); u.x = x; u.y = y; say(B, { k: 'fly', id: u.id, x, y }); touch(B, u, i, true); for (const [a, b] of DIRS) { const o = unitAt(B, x + a, y + b); if (o && o.side !== u.side) harm(B, o, f.hit + power(B, u, o), 'hit', u); } return; }
  if (kind === 'charge') { let last = null; for (const j of tiles) { if (unitAt(B, j % B.w, (j / B.w) | 0)) { last = j; break; } quit(B, u, at(B, u.x, u.y)); u.x = j % B.w; u.y = (j / B.w) | 0; say(B, { k: 'slide', id: u.id, x: u.x, y: u.y }); touch(B, u, j, false); if (u.hp <= 0) return; } touch(B, u, at(B, u.x, u.y), true); if (last !== null) { const o = unitAt(B, last % B.w, (last / B.w) | 0); harm(B, o, f.hit + power(B, u, o), 'hit', u); shove(B, o, d0, f.push + (u.mods.push || 0), u); } return; }
  if (f.spawn) { if (unitAt(B, x, y) || B.g[i] === T.pit || B.g[i] === T.wall) return; const n = add(B, { k: f.spawn, x, y, side: u.side, dir: 1 }); say(B, { k: 'spawn', id: n.id }); return; }
  if (f.plank) { let z = z0; for (const j of tiles) { if (B.g[j] !== T.pit) z = B.z[j]; lay(B, j, z); } return; }
  if (f.shift) { for (let n = 0; n < f.shift; n++) for (const o of living(B, u.side).filter(q => q.hp > 0).sort((p, q) => (q.x - p.x) * d0[0] + (q.y - p.y) * d0[1])) stepOne(B, o, d0); return; }
  if (f.wind && B.wind) { B.turned = { r: B.round + 1, d: u.dir }; say(B, { k: 'turned', id: u.id, d: u.dir }); }
  // farthest first for pushes so a row of enemies moves together
  const far = tiles.slice().sort((a, b) => dist(B, u, b) - dist(B, u, a)), order = f.pull ? far.reverse() : far, struck = new Set();
  for (const j of order) {
    const a = j % B.w, b = (j / B.w) | 0, o = kind === 'bolt' && j !== tiles[tiles.length - 1] ? null : unitAt(B, a, b);
    if (f.raise) raise(B, j, f.raise, u);
    if (f.ground && f.ground !== 'fire') setGround(B, j, f.ground);
    if (o && !struck.has(o.id) && !(s.side === 'ally' && o.side !== u.side) && !(s.side === 'foe' && o.side === u.side)) {
      struck.add(o.id);
      if (f.hit) { const n = blow(B, u, f, j, o, z0); if (s.el === 'shock') shock(B, u, j, n, struck); else harm(B, o, n, 'hit', u); }
      if (s.el === 'cold' && o.hp > 0) { if (o.c.wet || B.g[j] === T.water) { delete o.c.wet; give(B, o, 'frozen', 1); } }
      if (f.stunWet && o.hp > 0 && (o.c.wet || B.g[j] === T.water)) give(B, o, 'stunned', 1);
      if (f.give && o.hp > 0) give(B, o, f.give[0], f.give[1]);
      if (f.heal) { const n = Math.min(o.max - o.hp, f.heal + (u.mods.heal || 0)); o.hp += n; say(B, { k: 'heal', id: o.id, n }); }
      if (f.cleanse) for (const c of ['burning', 'frozen', 'stunned', 'rooted', 'marked']) delete o.c[c];
      if (f.guard) { o.guard = Math.max(o.guard, f.guard + (u.mods.shield || 0)); say(B, { k: 'shield', id: o.id }); }
      if (f.swap && B.g[j] !== T.pit && B.g[at(B, u.x, u.y)] !== T.pit) { const a0 = u.x, b0 = u.y; u.x = o.x; u.y = o.y; o.x = a0; o.y = b0; say(B, { k: 'fly', id: u.id, x: u.x, y: u.y }); say(B, { k: 'fly', id: o.id, x: a0, y: b0 }); touch(B, u, at(B, u.x, u.y), true); touch(B, o, at(B, o.x, o.y), true); }
      if (f.stride && o !== u) { o.moved = false; say(B, { k: 'ready', id: o.id, walk: 1 }); }
      if (f.call) { const n = freeNear(B, u.x, u.y); if (n >= 0) { quit(B, o, j); o.x = n % B.w; o.y = (n / B.w) | 0; say(B, { k: 'fly', id: o.id, x: o.x, y: o.y }); touch(B, o, n, true); } }
      if (f.drive && o.side === u.side) { o.c.driven = 2; say(B, { k: 'give', id: o.id, c: 'driven' }); }
      if (f.ready) { o.moved = o.acted = false; say(B, { k: 'ready', id: o.id }); }
      if (f.push && o.hp > 0) shove(B, o, kind === 'line' || kind === 'sweep' || kind === 'cone' || kind === 'bolt' ? d0 : dirTo(kind === 'cross' ? x : u.x, kind === 'cross' ? y : u.y, a, b), f.push + (u.mods.push || 0), u);
      if (f.pull && o.hp > 0) shove(B, o, dirTo(a, b, u.x, u.y), Math.min(f.pull, dist(B, u, j) - 1), u);
    } else if (!o && s.el === 'shock' && B.g[j] === T.water) shock(B, u, j, f.hit + power(B, u, null), struck);
    if (f.unplank) unplank(B, j, u);
    if (f.ground === 'fire') ignite(B, j);
    if (s.el === 'cold') setGround(B, j, 'ice');
    if (s.el === 'fire' && f.ground !== 'fire' && B.g[j] === T.oil) ignite(B, j);
  }
}
// One careful step: no gaps, no long drops, no climbing what they could not climb
function stepOne(B, o, d) { const x = o.x + d[0], y = o.y + d[1]; if (!inside(B, x, y) || o.c.rooted || o.c.frozen) return; const i0 = at(B, o.x, o.y), i = at(B, x, y), dz = B.z[i] - B.z[i0]; if (B.g[i] === T.wall || B.g[i] === T.pit || B.g[i] === T.lava || dz > o.climb || dz < -1 || unitAt(B, x, y)) return; o.x = x; o.y = y; o.dir = DIRS.findIndex(q => q[0] === d[0] && q[1] === d[1]); say(B, { k: 'walk', id: o.id, path: [i0, i] }); touch(B, o, i, true); quit(B, o, i0); }
// ---------------------------------------------------------------- wind
// Which way it blows at the end of a round: 0 to 3 as in DIRS, or -1 for calm
export const windAt = (B, r = B.round) => !B.wind ? -1 : B.turned?.r === r ? B.turned.d : B.wind[(r - 1) % B.wind.length];
// A wall, a crate or higher ground right behind you keeps the wind off
export function sheltered(B, u, d) { const x = u.x - DIRS[d][0], y = u.y - DIRS[d][1]; if (!inside(B, x, y)) return false; const i = at(B, x, y), o = unitAt(B, x, y); return isWall(B, i) || B.z[i] > B.z[at(B, u.x, u.y)] || !!(o && o.side === 2); }
// Where the wind would put this one, or -1 if it stays
export function drift(B, u, d = windAt(B)) { if (d < 0 || u.heavy || u.side === 2 || u.mods.still || u.hp <= 0 || sheltered(B, u, d)) return -1; const x = u.x + DIRS[d][0], y = u.y + DIRS[d][1]; if (!inside(B, x, y)) return -1; const i = at(B, x, y); return isWall(B, i) || unitAt(B, x, y) || (B.g[i] !== T.pit && B.z[i] > B.z[at(B, u.x, u.y)]) ? -1 : i; }
function gust(B) { const d = windAt(B); if (d < 0) return; const [a, b] = DIRS[d]; say(B, { k: 'gust', d }); for (let n = 0; n < (B.gale || 1); n++) for (const u of B.units.filter(u => u.hp > 0).sort((p, q) => (q.x - p.x) * a + (q.y - p.y) * b)) if (drift(B, u, d) >= 0) shove(B, u, DIRS[d], 1); }
const dist = (B, u, i) => Math.abs(i % B.w - u.x) + Math.abs(((i / B.w) | 0) - u.y);
// Lightning: hits the tile, everything sharing its water, and anything beside one of the user's coils once.
function shock(B, u, i, n, struck) {
  const hits = new Set([i]);
  if (B.g[i] === T.water) { const q = [i], seen = new Set([i]); while (q.length && seen.size < 40) { const j = q.pop(); hits.add(j); const x = j % B.w, y = (j / B.w) | 0; for (const [a, b] of DIRS) if (inside(B, x + a, y + b)) { const k = at(B, x + a, y + b); if (B.g[k] === T.water && !seen.has(k)) { seen.add(k); q.push(k); } } } }
  if (u.side === 0) for (const c of B.units) if (c.k === 'coil' && c.hp > 0 && !c.usedNow) { c.usedNow = true; for (const [a, b] of DIRS) if (inside(B, c.x + a, c.y + b)) { const o = unitAt(B, c.x + a, c.y + b); if (o && o.side === 1) hits.add(at(B, c.x + a, c.y + b)); } say(B, { k: 'coil', id: c.id }); }
  say(B, { k: 'arc', tiles: [...hits] });
  for (const j of hits) { const o = unitAt(B, j % B.w, (j / B.w) | 0); if (o && o.k !== 'coil' && (j === i || !struck.has(o.id))) { struck.add(o.id); harm(B, o, n, 'shock', u); } }
  for (const c of B.units) if (c.usedNow) c.usedNow = false;
}

export const canAct = u => u.hp > 0 && !u.acted && !u.c.frozen && !u.c.stunned;
export const canMove = u => u.hp > 0 && !u.moved && !u.c.frozen && !u.c.rooted;
// The only two things a player can do besides ending the turn. Both return false when not allowed.
export function doMove(B, id, i) { const u = byId(B, id); if (B.phase !== 'party' || B.over || !u || u.side || !canMove(u)) return false; if (!walk(B, u, i)) return false; u.moved = true; check(B); return true; }
export function doSkill(B, id, skill, i, i2 = -1) {
  const u = byId(B, id); if (B.phase !== 'party' || B.over || !u || u.side || !canAct(u) || !u.skills.includes(skill) || (u.cd[skill] || 0) > 0 || !targets(B, u, skill).includes(i)) return false;
  if (SKILLS[skill].area === 'toss' && !tossSpots(B, u, skill).includes(i2)) return false;
  use(B, u, skill, i, i2); u.acted = true; if (SKILLS[skill].fx.hit) delete u.c.driven; if (!u.mods.nimble) u.moved = u.moved || false; check(B); return true;
}
function check(B) { if (B.over) return; if (!living(B, 1).length && !B.waves.length) B.over = 'won'; else if (!living(B, 0).length) B.over = 'lost'; }

// ---------------------------------------------------------------- enemies
// Attacks are stored relative to the attacker, so moving the attacker moves the attack.
export function planTiles(B, u, q = u.plan) { if (!q || u.hp <= 0) return []; const t = planTarget(B, u, q); return t < 0 ? [] : shape(B, u, q.skill, t); }
export const lineTiles = B => { const out = []; if (B.line) for (let k = 0; k < (B.line.row ? B.w : B.h); k++) { const i = B.line.row ? at(B, k, B.line.n) : at(B, B.line.n, k); if (!isWall(B, i) && B.g[i] !== T.pit) out.push(i); } return out; };
// The Great Wheel shows which row or column it will crush next, following where most delvers stand.
function turnWheel(B) { if (!B.grind) return; const row = B.round % 2 === 0; let best = -1, bs = -1; for (let n = 0; n < (row ? B.h : B.w); n++) { let v = ((n * 7 + B.round * 5 + B.seed) % 11) * 0.05; for (const u of living(B, 0)) if ((row ? u.y : u.x) === n) v++; if (v > bs) { bs = v; best = n; } } B.line = { row, n: best }; }
// Attacks aimed at a person follow that person: the attacker may chase up to CHASE tiles. Attacks aimed at ground stay where they were shown.
export const CHASE = 2;
function pursue(B, u, q) {
  const o = byId(B, q.who); if (!o || o.hp <= 0) return -1; const i = at(B, o.x, o.y); if (targets(B, u, q.skill).includes(i)) return i; if (SKILLS[q.skill].range[1] > 1) return -1;
  const x0 = u.x, y0 = u.y, mv = u.move; u.move = CHASE; const R = reach(B, u); u.move = mv; let best = -1, bc = 99; for (const [j, r] of R) { if (r.pass || r.cost >= bc || (B.fire[j] > 0 && !u.fireproof)) continue; u.x = j % B.w; u.y = (j / B.w) | 0; if (targets(B, u, q.skill).includes(i)) { bc = r.cost; best = j; } } u.x = x0; u.y = y0; if (best < 0) return -1; walk(B, u, best, R); return u.hp > 0 ? i : -1;
}
function planTarget(B, u, q = u.plan) { if (q.who) { const o = byId(B, q.who); return o && o.hp > 0 ? at(B, o.x, o.y) : -1; } const x = u.x + q.dx, y = u.y + q.dy; return inside(B, x, y) && !isWall(B, at(B, x, y)) ? at(B, x, y) : -1; }
export function endTurn(B) { if (B.over || B.phase !== 'party') return; resolve(B); if (!B.over) renew(B); }
// Copy of the fight after the enemies have done what they are showing. Used for the damage forecast and by the computer player.
export function forecast(B) { const F = clone(B); if (!F.over) resolve(F); if (!F.over && !(F.alone >= ALONE)) mill(F, F.round + 1); return F; }
// The same, carried through to the start of the party's next turn, with everything that happens in between. This is what the screen shows.
export function foresee(B) { const F = clone(B); if (!F.over && F.phase === 'party') { resolve(F); if (!F.over) renew(F); } return F; }
// The mill wakes: after the limit, everyone in the party takes rising damage, so no fight can stall forever.
function mill(B, round) { if (round <= B.limit) return; say(B, { k: 'mill' }); for (const u of living(B, 0)) harm(B, u, round - B.limit, 'mill'); check(B); }
function resolve(B) {
  B.phase = 'foes'; for (const u of living(B, 0)) { delete u.c.frozen; delete u.c.stunned; delete u.c.rooted; }
  for (const u of B.units.slice()) { if (u.side !== 1 || u.hp <= 0 || !u.plan) continue; if (u.c.frozen || u.c.stunned) { say(B, { k: 'lost', id: u.id }); continue; } const p = u.plan; for (const q of [p, p.more]) { if (!q || u.hp <= 0) continue; const t = q.who ? pursue(B, u, q) : planTarget(B, u, q); if (t >= 0) use(B, u, q.skill, t); else if (q.who) say(B, { k: 'miss', id: u.id, who: q.who }); check(B); if (B.over) return; } u.plan = null; delete u.c.driven; }
  // the wheel's teeth, then moving belts
  if (B.line) { say(B, { k: 'grind', tiles: lineTiles(B) }); for (const i of lineTiles(B)) { const o = unitAt(B, i % B.w, (i / B.w) | 0); if (o && !o.boss) harm(B, o, B.grind, 'grind'); } check(B); if (B.over) return; }
  const rode = new Set(); for (const u of B.units.slice()) { const g = B.g[at(B, u.x, u.y)]; if (u.hp > 0 && g >= T.east && g <= T.north && !u.fly && !rode.has(u.id)) { rode.add(u.id); const d = DIRS[g - T.east]; if (!unitAt(B, u.x + d[0], u.y + d[1])) shove(B, u, d, u.heavy ? 2 : 1); } } check(B); if (B.over) return;
  if (B.wind) { gust(B); check(B); if (B.over) return; }
  // burning and standing in fire
  for (const u of B.units.slice()) { if (u.hp <= 0) continue; const i = at(B, u.x, u.y); if (B.fire[i] > 0) give(B, u, 'burning', 2); if (u.c.burning) { harm(B, u, 1, 'burn'); u.c.burning--; if (!u.c.burning) delete u.c.burning; } if (B.g[i] === T.water && u.side < 2) u.c.wet = 2; else if (u.c.wet) { u.c.wet--; if (!u.c.wet) delete u.c.wet; } if (u.c.marked) { u.c.marked--; if (!u.c.marked) delete u.c.marked; } }
  for (let i = 0; i < B.fire.length; i++) if (B.fire[i] > 0) B.fire[i]--;
  check(B);
}
// Rounds a creature stays once it is the only one left. Hunting the last one round the room is a chore, not a fight.
export const ALONE = 2;
function renew(B) {
  B.round++;
  const last = living(B, 1); B.alone = last.length === 1 && !B.waves.length && !last[0].boss ? (B.alone || 0) + 1 : 0;
  if (B.alone > ALONE) { say(B, { k: 'flee', id: last[0].id }); last[0].hp = 0; last[0].plan = null; last[0].fled = true; check(B); return; }
  mill(B, B.round); if (B.over) return;
  // reinforcements climb in where they were marked; anything standing there makes them come up beside it
  for (const q of B.waves.filter(q => q.round <= B.round)) { const i = freeNear(B, q.x, q.y); if (i < 0) continue; const n = add(B, { k: q.k, side: 1, x: i % B.w, y: (i / B.w) | 0, dir: 1, mods: q.mods }); say(B, { k: 'arrive', id: n.id }); }
  B.waves = B.waves.filter(q => q.round > B.round);
  turnWheel(B); for (const u of living(B, 1)) { u.guard = Math.max(u.guard, (KIND[u.k].guard || 0) + (u.mods.guard || 0)); if (u.c.frozen || u.c.stunned) { delete u.c.frozen; delete u.c.stunned; } plan(B, u); delete u.c.rooted; check(B); }
  for (const u of B.units) { u.moved = u.acted = false; for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--; if (u.side === 0) { u.guard = u.mods.guard || 0; if (u.mods.soak && u.hp > 0 && u.hp < u.max && B.g[at(B, u.x, u.y)] === T.water) { u.hp++; say(B, { k: 'heal', id: u.id, n: 1 }); } } }
  B.phase = 'party'; say(B, { k: 'round', n: B.round });
}
// An enemy picks where to stand and what to threaten. It values hitting several delvers, high ground and staying off fire.
function plan(B, u, first) {
  u.plan = null; const R = reach(B, u), K = KIND[u.k], foes = living(B, 0); if (!foes.length) return;
  let best = null, bs = -1e9; const x0 = u.x, y0 = u.y, base = B.seed * 7 + u.id * 13 + B.round * 31;
  let n = 0;
  for (const [i, r] of R) {
    if (r.pass) continue; const x = i % B.w, y = (i / B.w) | 0; let s = -r.cost * 0.08 + B.z[i] * 0.5; const own = u.x, oy = u.y;
    if (B.g[i] === T.thin && !u.fly) s -= 1.5; if (B.wind && !u.heavy) { u.x = x; u.y = y; const t = drift(B, u); if (t >= 0) s -= B.g[t] === T.pit ? (u.fly ? 1 : 9) : B.z[i] - B.z[t] > 1 ? 3 : 0.3; u.x = own; u.y = oy; }
    if (B.fire[i] > 0 && !u.fireproof) s -= 4; if (B.g[i] === T.lava && !u.fireproof) s -= 9; if (B.g[i] === T.bramble && !u.fly) s -= 2; if (B.line && !u.boss && (B.line.row ? y : x) === B.line.n) s -= 3; if (u.swim && B.g[i] === T.water) s += 1;
    let near = 99; for (const f of foes) near = Math.min(near, Math.abs(f.x - x) + Math.abs(f.y - y));
    s -= K.mind === 'far' || K.mind === 'support' ? Math.abs(near - 3) * 0.35 : near * 0.45;
    s += ((base * (i + 3)) % 17) * 0.02;
    u.x = x; u.y = y; let top = null, ts = 0;
    for (const sk of u.skills) { if (u.cd[sk] > 0) continue; for (const t of targets(B, u, sk)) { const v = threat(B, u, sk, t) + (K.sly ? scheme(B, u, sk, t) : 0); if (v > ts) { ts = v; top = mkPlan(B, sk, t, x, y); } } }
    if (top && K.twin) { let t2 = 0; for (const sk of u.skills) { if (sk === top.skill || u.cd[sk] > 0) continue; for (const t of targets(B, u, sk)) { const v = threat(B, u, sk, t) + (K.sly ? scheme(B, u, sk, t) : 0); if (v > t2) { t2 = v; top.more = mkPlan(B, sk, t, x, y); } } } ts += t2; }
    u.x = own; u.y = oy; s += ts * 3; n++;
    if (s > bs) { bs = s; best = { i, plan: top }; }
  }
  if (best) { if (best.i !== at(B, x0, y0)) walk(B, u, best.i, R); if (u.hp > 0 && best.plan) { u.plan = best.plan; const t = planTarget(B, u); const d = dirTo(u.x, u.y, t % B.w, (t / B.w) | 0); if (d[0] || d[1]) u.dir = DIRS.findIndex(q => q[0] === d[0] && q[1] === d[1]); say(B, { k: 'plan', id: u.id }); } }
  if (K.snap && u.hp > 0 && !first) nip(B, u, K.snap);
}
// Biters nip a neighbour as soon as they arrive, on top of the attack they are showing.
function nip(B, u, n) { let o = null; for (const [a, b] of DIRS) { const q = inside(B, u.x + a, u.y + b) && unitAt(B, u.x + a, u.y + b); if (q && q.side === 0 && Math.abs(B.z[at(B, q.x, q.y)] - B.z[at(B, u.x, u.y)]) <= 1 && (!o || q.hp < o.hp)) o = q; } if (o) { say(B, { k: 'nip', id: u.id, to: o.id }); harm(B, o, n + u.pow, 'hit', u); } }
function freeNear(B, x, y) { for (let d = 0; d < 4; d++) for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) { if (Math.abs(a) + Math.abs(b) !== d || !inside(B, x + a, y + b)) continue; const i = at(B, x + a, y + b); if (B.g[i] !== T.wall && B.g[i] !== T.pit && !unitAt(B, x + a, y + b)) return i; } return -1; }
const mkPlan = (B, skill, t, x, y) => { const X = t % B.w, Y = (t / B.w) | 0, o = SKILLS[skill].aim === 'enemy' ? unitAt(B, X, Y) : null; return { skill, dx: X - x, dy: Y - y, who: o ? o.id : 0 }; };
// What a sly creature gains beyond the blow itself: where its push, pull or swap leaves people, once the wind has blown too
function scheme(B, u, sk, t) { const f = SKILLS[sk].fx; if (!(f.push || f.pull || f.swap || f.ground)) return 0; const hit = shape(B, u, sk, t).map(j => unitAt(B, j % B.w, (j / B.w) | 0)).filter(o => o && o.side === 0); if (!hit.length) return 0; const C = clone(B), me = byId(C, u.id); me.x = u.x; me.y = u.y; use(C, me, sk, t); gust(C); let v = 0; for (const o of hit) { const c = byId(C, o.id), more = o.hp - c.hp - (f.hit || 0); v += Math.max(0, more) + (c.hp <= 0 && o.hp > (f.hit || 0) ? 2 : 0) + (C.g[at(C, c.x, c.y)] === T.thin ? 0.8 : 0); } if (me.hp <= 0) v -= 6; return v; }
function threat(B, u, sk, t) {
  const f = SKILLS[sk].fx; let v = 0; if (f.spawn) return 2.2 + (((t * 13 + B.round * 7 + u.id) % 9) * 0.05) - (living(B, 1).length > 7 ? 9 : 0);
  for (const j of shape(B, u, sk, t)) { const o = unitAt(B, j % B.w, (j / B.w) | 0); if (!o || o === u) continue; if (f.drive) { if (o.side === u.side && !o.c.driven && !SKILLS[KIND[o.k].skills[0]].fx.drive) v += 1.8; continue; } if (f.heal) { if (o.side === u.side) v += Math.min(f.heal, o.max - o.hp); continue; } if (o.side === 0) v += (f.hit || 0) + (o.hp <= f.hit ? 2 : 0) + (f.push || f.pull ? 0.5 : 0) + (f.give ? 1.2 : 0) + (12 - o.hp) * 0.05; else if (o.side === u.side) v -= (f.hit || 0) * 1.1; }
  return v;
}
