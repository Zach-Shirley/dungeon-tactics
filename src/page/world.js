// The room in three dimensions: where the camera stands, who is in the picture, how they are lit and how each blow lands.
import { GROUND as T, KIND, SKILLS } from '../rules/data.js';
import { createEngine, camera } from '../view/engine.js'; import { Rooms, LOOK, LH, fetchGround } from '../view/room.js'; import { Sparks, COL, hex } from '../view/sparks.js'; import { loadFigures, useEngine, model, pose, spotAt, howTo, windup, ready as figures } from '../view/rig.js'; import { bone, join } from '../view/math.js';
const { sin, cos, atan2, min, max, abs, hypot, PI, SQRT1_2 } = Math, R = Math.random, ease = x => x * x * (3 - 2 * x), cl = x => min(1, max(0, x));
export { howTo, windup, LH }; export const fx = new Sparks(); export const calm = matchMedia('(prefers-reduced-motion: reduce)');
let E = null, rooms = null, cv = null, W = 1, H = 1, dpr = 1, cam = null, rest = null, fit = null, quality = 1, slow = 0, fast = 0, shotsWanted = new Map(), kept = new Map(), sizes = '';
export const state = { shake: 0, push: 0, to: [0, 0, 0], at: [0, 0, 0], dark: 1, failed: '' };
export function start(canvas, lost, back) {
  cv = canvas; const make = () => { E = createEngine(canvas); if (!E) { state.failed = 'This browser cannot draw the game: it needs WebGL 2. Try a current Chrome, Edge, Firefox or Safari.'; return; } useEngine(E); rooms = new Rooms(E); cache.clear(); room = menu = null; sizes = ''; resize(W, H, dpr); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost(); }); canvas.addEventListener('webglcontextrestored', () => { kept.clear(); make(); back(); }); make();
  loadFigures(new URL('../../art/figures.bin', import.meta.url)).then(() => { for (const [c, k] of shotsWanted) portrait(c, k); }).catch(e => { state.failed = 'The figures did not load. Check the connection and reload the page.'; console.warn(e); });
}
// True once both the figures and the drawing programs are in
const ready = () => { if (!E || state.failed || !figures()) return false; try { return E.ready(); } catch (e) { state.failed = 'This graphics card could not draw the game. Try another browser, or update this one.'; console.error(e); return false; } };
export const loaded = ready;
export function resize(w, h, d) { W = w; H = h; dpr = d; const k = d * quality, s = [w * k | 0, h * k | 0].join(); if (E && s !== sizes) { sizes = s; E.size(w * k, h * k); } }
// Slow computers get a smaller picture rather than a jerky one, and get the sharp one back, twice at most, once they have time to spare
let raised = 0;
export function pace(ms) { if (ms > 26) { if (++slow > 45 && quality > 0.5) { quality *= 0.82; slow = 0; fast = 0; if (quality < 0.7) E?.shadow(1024); resize(W, H, dpr); } } else { slow = max(0, slow - 0.5); if (quality < 1 && raised < 2 && ms < 18) { if (++fast > 420) { fast = 0; raised++; quality = min(1, quality / 0.82); resize(W, H, dpr); } } else fast = max(0, fast - 5); } }

// ---------------------------------------------------------------- camera
const aim = (at, pitch, yaw, dist, fov, shift) => { const c = cos(pitch), e = [at[0] + c * sin(yaw) * dist, at[1] + sin(pitch) * dist, at[2] + c * cos(yaw) * dist]; return Object.assign(camera(e, at, fov, W / H, shift), { dist }); };
const through = (C, x, y, z) => { const m = C.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * W, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * H]; };
export const project = (x, y, z, still) => through(still ? rest : cam || rest, x, y, z);
// Stand back just far enough for the whole board to fill the space between the panels
export function frame(w, h, box, o = {}) {
  const pitch = o.pitch, fov = 0.36, at = [(w - 1) / 2, 0.2, (h - 1) / 2], P = [[-0.5, -0.5, 1.5], [w - 0.5, -0.5, 1.3], [-0.5, h - 0.5, 1.3], [w - 0.5, h - 0.5, 0.0], [w - 0.5, h - 0.5, -0.35], [-0.5, -0.5, 0], [w - 0.5, -0.5, -0.3], [-0.5, h - 0.5, -0.3]], [L, U, Q, D] = box; let d = 30, b; const span = C => { b = [1e9, 1e9, -1e9, -1e9]; for (const [x, z, y] of P) { const [a, c] = through(C, x, y, z); b = [min(b[0], a), min(b[1], c), max(b[2], a), max(b[3], c)]; } return b; };
  for (let i = 0; i < 9; i++) { span(aim(at, pitch, PI / 4, d, fov)); d = max(8, d * max((b[2] - b[0]) / (Q - L), (b[3] - b[1]) / (D - U))); } span(aim(at, pitch, PI / 4, d, fov)); const shift = [((L + Q) - (b[0] + b[2])) / W, ((b[1] + b[3]) - (U + D)) / H]; fit = { at, pitch, d, fov, shift }; rest = aim(at, pitch, PI / 4, d, fov, shift); if (!cam) cam = rest; return rest;
}
function moveCamera(dt) { const s = state; s.push += ((s.want || 0) - s.push) * min(1, dt * 7); for (let i = 0; i < 3; i++) s.at[i] += (s.to[i] - s.at[i]) * min(1, dt * 7); if (calm.matches) { s.push = 0; s.shake = 0; } const p = s.push, q = s.shake * 0.012, j = () => (R() - 0.5) * 2 * q; cam = p < 0.002 && q < 0.0008 ? rest : aim(fit.at.map((v, i) => v + (s.at[i] - v) * 0.22 * p + j()), fit.pitch, PI / 4, fit.d * (1 - 0.07 * p), fit.fov, fit.shift); }

// ---------------------------------------------------------------- rooms
const cache = new Map(); let room = null, menu = null, wanted = '';
const sign = (area, w, h, walls) => area + ':' + w + 'x' + h + ':' + walls.join('.');
export function enter(area, plan) { if (!E) return; const key = sign(area, plan.w, plan.h, plan.walls); wanted = key; if (cache.has(key)) { room = cache.get(key); return; } room = null; rooms.build(area, plan).then(r => { cache.set(key, r); if (cache.size > 3) for (const [k, v] of cache) if (k !== key && k !== 'menu3' && v !== room && v !== menu) { rooms.free(v); cache.delete(k); break; } if (wanted === key) { room = r; state.dark = 1; } }).catch(e => { state.failed = 'The room did not load. Check the connection and reload the page.'; console.warn(e); }); }
export const ahead = area => { fetchGround(area).catch(() => 0); };

// ---------------------------------------------------------------- figures
const tilt = (x, z, a) => { const c = cos(a), s = sin(a), t = 1 - c, ux = z, uz = -x; return [t * ux * ux + c, -s * uz, t * ux * uz, 0, s * uz, c, -s * ux, 0, t * ux * uz, s * ux, t * uz * uz + c, 0]; };
const turnTo = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
export const yawTo = (dx, dy) => atan2(dx, dy);
// Where someone looks when nothing is happening: at the nearest enemy, but never with their back to us
export function idleYaw(u, all) { let b = null, d = 1e9; for (const o of all) if (!o.dead && o.side < 2 && o.side !== u.side) { const q = hypot(o.x - u.x, o.y - u.y); if (q < d) { d = q; b = o; } } let a = b ? yawTo(b.x - u.x, b.y - u.y) - PI / 4 : 0; a = atan2(sin(a), cos(a)); return PI / 4 + max(-1.25, min(1.25, a)); }
export const SIZE = 1.1;
const RIM = [[0.1, 0.32, 0.6], [0.6, 0.12, 0.05], [0.16, 0.13, 0.1]];
function place(u, V, spent) {
  const m = model(u.k); if (!m) return null; const s = SIZE * (u.side === 2 ? 0.98 : 1), dead = u.dead || 0, fall = u.sink ? 0 : ease(cl(dead * 3.2)), a = (u.knock || 0) * 0.42 + fall * 1.35, up = (u.up || 0) + (u.sink ? 0 : abs(sin(cl((dead - 0.3) * 6) * PI)) * 0.05), sp = u.sink && dead ? dead * 7 : 0;
  let M = join([1, 0, 0, u.x, 0, 1, 0, u.gy + up, 0, 0, 1, u.y], tilt(u.kx || 0, u.kz || 0, a + sp)); M = join(M, bone(0, u.yaw, 0, 0, fall * m.wide * 0.12, 0, s)); const f = { t: V.t, seed: u.id * 1.73, walk: u.walk || 0, step: u.step || 0, act: u.act, hurt: u.hurt || 0, slide: u.slide || 0, air: max(u.air || 0, u.sink ? 1 : 0), droop: spent ? 1 : dead ? 0.8 : u.c.stunned ? 1.4 : 0, still: u.c.frozen || u.side === 2 && u.k !== 'coil' ? 1 + u.id : 0 }, B = pose(m, f, M);
  u.model = m; u.B = B; return { m, B, rim: RIM[u.side] || RIM[2], hit: u.flash > 0 ? [2.6, 2.2, 1.7, min(1, u.flash) * 0.42] : null, state: [u.c.wet ? 1 : 0, u.c.frozen ? 1 : 0, u.c.burning ? 0.8 : 0, 0], see: u.see ?? 1, gone: u.sink ? 0 : cl((dead - 0.42) / 0.58), dim: spent ? 0.5 : 1, xray: u.side < 2 && !dead && (u.see ?? 1) > 0.9, hot: u.k === 'keg' ? 0.8 + 0.3 * sin(V.t * 5) : 1 };
}
export const muzzle = u => (u.model && u.B && (spotAt(u.model, u.B, 'muzzle') || spotAt(u.model, u.B, 'lamp') || (() => { const i = u.model.id.toolR, b = u.model.bones[i]; if (!i) return null; const M = u.B[i]; return [M[0] * b[2] + M[1] * b[3] + M[2] * b[4] + M[3], M[4] * b[2] + M[5] * b[3] + M[6] * b[4] + M[7], M[8] * b[2] + M[9] * b[3] + M[10] * b[4] + M[11]]; })())) || [u.x, u.gy + 0.6, u.y];
export const height = u => (model(u.k)?.top || 1.2) * SIZE;

// ---------------------------------------------------------------- one picture
const LAMP = { lampwright: [[3.4, 1.7, 0.55], 3.2], rainmaker: [[0.3, 0.9, 1.7], 2], sparksmith: [[0.9, 0.7, 2.2], 2], stoker: [[3, 1, 0.25], 2.4], clinker: [[2.6, 0.9, 0.2], 1.9], slag_crawler: [[3, 0.8, 0.15], 2.4], furnace_hulk: [[3.4, 1.1, 0.25], 2.6], furnace_mother: [[6, 1.9, 0.4], 4], coil: [[1.0, 0.8, 2.6], 2.2], sluicemaster: [[0.6, 2.2, 1.9], 3], old_root: [[2.2, 1.7, 0.4], 3], miller: [[3, 0.3, 0.2], 3] };
const marksA = new Float32Array(12 * 700), marksB = new Float32Array(12 * 300); const list = a => ({ a, n: 0, add(x, y, z, size, c, al, kind, k, fill, line) { if ((this.n + 1) * 12 > a.length) return; a.set([x, y, z, size, c[0], c[1], c[2], al, kind, k, fill, line], this.n++ * 12); } }); export const floorMarks = list(marksA), overMarks = list(marksB);
export function lights(r, V, figs) {
  const L = LOOK[r.area], out = [], t = V.t; for (const l of fx.l) { const q = l.t / l.m; out.push({ at: [l.x, l.y, l.z], c: l.c.map(v => v * q * 1.6), r: l.r }); }
  const near = new Map(), add = (x, y, h, c, k) => { const q = (x / 3 | 0) + (y / 3 | 0) * 40 + k * 4000, o = near.get(q) || { x: 0, y: 0, h, n: 0, c, k }; o.x += x; o.y += y; o.n++; near.set(q, o); }; for (let i = 0; i < V.g.length; i++) { const x = i % r.w, y = i / r.w | 0; if (V.fire[i] > 0) add(x, y, V.z[i] * LH + 0.45, [4.6, 1.7, 0.4], 0); else if (V.g[i] === T.lava) add(x, y, V.z[i] * LH + 0.25, [2.4, 0.5, 0.07], 1); }
  const hot = [...near.values()].map(o => { const k = min(1.8, 0.65 + o.n * 0.22) * (0.9 + 0.12 * sin(t * 9 + o.x * 5) + 0.06 * sin(t * 23 + o.y)); return { at: [o.x / o.n, o.h, o.y / o.n], c: o.c.map(v => v * k), r: 3 + o.n * 0.25, n: o.n + (o.k ? 0 : 2) }; }).sort((a, b) => b.n - a.n).slice(0, 5); out.push(...hot);
  for (const u of figs) { const q = LAMP[u.k]; if (!q || u.dead || u.c.frozen || !u.B) continue; const p = spotAt(u.model, u.B, 'lamp') || [u.x, u.gy + 0.8, u.y]; out.push({ at: p, c: q[0].map(v => v * (0.9 + 0.1 * sin(t * 7 + u.id))), r: q[1] }); }
  const lamps = [...r.lamps].sort((a, b) => (b.near ? 1 : 0) - (a.near ? 1 : 0)); for (const l of lamps) out.push({ at: l.at, c: l.c.map(v => v * (0.93 + 0.07 * sin(t * 6 + l.flick) + 0.04 * sin(t * 17 + l.flick * 3))), r: l.r }); return out.slice(0, 12);
}
let drip = 0;
export function render(V, dt, spentOf, menuOf) {
  if (!E || E.lost) return; shoot(); let r = room, S = V; if (!V.B) { r = menuOf ? stage(V) : null; S = menuState; } if (!r || !ready()) { state.dark = 1; E.gl.bindFramebuffer(E.gl.FRAMEBUFFER, null); E.gl.clearColor(0.03, 0.02, 0.022, 1); E.gl.clear(E.gl.COLOR_BUFFER_BIT); return false; }
  if (V.B) moveCamera(dt); else menuCamera(V); state.dark = max(0, state.dark - dt * 2.2); const us = V.B ? [...V.u.values()].filter(u => (u.dead || 0) < 1) : menuOf, figs = []; for (const u of us) { const f = place(u, V, spentOf?.(u)); if (f) figs.push(f); }
  rooms.update(r, S, V.t); const L0 = LOOK[r.area], L = { ...L0, box: r.box, lamps: lights(r, { g: S.g, z: S.z, fire: S.fire, t: V.t }, us), haze: [...L0.haze.slice(0, 3), cam.dist + (V.B ? 1 : 1)], exp: L0.exp * (1 - state.dark) * (1 - state.dark), floor: V.B ? 0 : 0 };
  const still = []; for (let i = 0; i < S.g.length; i++) if (S.fire[i] > 0) { const x = i % r.w, y = i / r.w | 0, h = S.z[i] * LH; for (const [a, b, k] of [[0, -0.06, 0.44], [-0.24, 0.1, 0.25], [0.24, 0.14, 0.22]]) still.push([x + a, h, y + b, k * (V.B ? 0.92 : 1.25), (a * 3 + i * 0.37) % 1, 0.95]); if (R() < dt * 5) fx.embers(x, h + 0.3, y, 1); if (R() < dt * 1.6) fx.smoke(x, h + 0.8, y, 1, { a: 0.16, v: 0.1, up: 0.8, t: 1.6 }); } else if (S.g[i] === T.lava && R() < dt * 0.9) fx.embers(i % r.w + R() - 0.5, S.z[i] * LH, (i / r.w | 0) + R() - 0.5, 1);
  for (const u of us) { if (u.c?.burning && !u.dead) for (const [a, b, k, h] of [[-0.16, 0.1, 0.2, 0.15], [0.17, 0.05, 0.18, 0.3], [0, 0.18, 0.2, 0.05], [0.03, -0.1, 0.17, 0.6]]) still.push([u.x + a, u.gy + h, u.y + b, k, (a * 7 + u.id) % 1, 0.8]); if (u.c?.wet && !u.dead && R() < dt * 9) fx.add({ k: 2, x: u.x + (R() - 0.5) * 0.4, y: u.gy + 0.3 + R() * 0.7, z: u.y + (R() - 0.5) * 0.4, g: 7, r: 0.018, c: COL.water, t: 0.35 }); if (u.k === 'furnace_hulk' || u.k === 'furnace_mother') if (!u.dead && u.model && R() < dt * 5) { const p = spotAt(u.model, u.B, 'smoke'); if (p) fx.smoke(...p, 1, { a: 0.3, v: 0.08, up: 0.9, t: 1.3, r: 0.1, wide: 0.02 }); } }
  // dust and embers that hang in the air
  drip += dt; if (drip > 0.12) { drip = 0; const a = r.area; fx.add({ k: 0, x: R() * r.w, y: R() * 2.6, z: R() * r.h, vx: 0.1 * (R() - 0.5), vz: 0.1 * (R() - 0.5), vy: a === 1 || a === 3 ? 0.25 : -0.04, r: 0.011, c: [[0.5, 1.2, 1.1], [3, 1, 0.2], [1.6, 1.25, 0.6], [2.4, 0.5, 0.4]][a], a: 0.55, t: 4 }); }
  const [parts, chips] = fx.pack(cam, still); E.frame({ cam, L, room: r, figs, marks: V.B ? floorMarks : null, marksX: V.B ? overMarks : null, parts, chips, haze: r.haze, t: V.t }); return true;
}
// ---------------------------------------------------------------- behind the menus: a ledge, a fire, the party and the great wheel
const menuState = { g: [], z: [], fire: [], B: null }; let menuArea = -1;
function stage(V) { const w = 9, h = 9; if (menuArea !== V.area) { const a = menuArea = V.area; menu = null; menuState.g = []; menuState.z = []; menuState.fire = []; for (let i = 0; i < 81; i++) { const x = i % 9, y = i / 9 | 0, d = x + y, e = abs(x - y); menuState.g.push(d < 4 && e < 3 ? T.pit : (x * 7 + y * 5) % 11 === 3 && d > 9 ? T.pit : d === 4 && e > 1 ? T.pit : a === 1 && d === 4 ? T.lava : T.floor); menuState.z.push(d < 6 ? 1 : 0); menuState.fire.push(0); } rooms.build(a, { w, h, wall: () => 1, isWall: () => false }).then(r => { if (menuArea === a) { menu = r; state.dark = 1; } }).catch(e => console.warn(e)); } menuState.fire.fill(0); if (V.scene?.fire && menuState.g.length) menuState.fire[6 * 9 + 6] = 1; return menu; }
function menuCamera(V) { const ph = W < 760, s = V.scene || {}, t = calm.matches ? 0 : sin(V.t * 0.12) * 0.03; cam = aim([5, ph ? 1.1 : 1.0, 5], ph ? 0.2 : 0.17, PI / 4 + t, ph ? 15 : 9.4, 0.42, ph ? [0, s.phone ? -0.5 : -0.2] : [0.44, -0.22]); rest ||= cam; }
const actors = new Map();
export function cast(V) { const s = V.scene; if (!s) return []; const phone = W < 760; if (phone && !s.phone) return []; const n = s.party.length, L = s.party.map((k, i) => ({ k, o: (i - (n - 1) / 2) * (s.fire ? 0.98 : 0.86) + (s.guest ? -0.95 : 0), d: (s.fire ? (abs(i - (n - 1) / 2) < 1 ? -0.55 : 0.05) : i % 2 * 0.35), side: 0 })); if (s.guest) L.push({ k: s.guest, o: 1.9, d: -0.1, side: 1 }); return L.map((q, i) => { let u = actors.get(q.k + i); if (!u) actors.set(q.k + i, u = { id: i + 1, k: q.k, side: q.side, c: {}, yaw: 0 }); u.x = 5.6 + (q.o + q.d) * SQRT1_2; u.y = 5.6 + (-q.o + q.d) * SQRT1_2; u.gy = 0; u.yaw = PI / 4 + (s.guest ? (q.side ? -0.75 : 0.6) : s.fire ? -q.o * 0.42 : -q.o * 0.12); return u; }); }

// ---------------------------------------------------------------- small pictures for the panels
const SHOT = { key: [0.35, 0.62, 0.7], keyC: [3.6, 3.2, 2.7], sky: [0.42, 0.45, 0.55], gnd: [0.2, 0.14, 0.12], deep: [0, 0, 0], lamps: [{ at: [-1.5, 1.4, -1.2], c: [6, 2.6, 1.1], r: 6 }, { at: [1.8, 1.2, -1.2], c: [1.2, 2.4, 4.2], r: 6 }], box: [0, 0.6, 0, 1.6], exp: 1.15, vig: 0.2, floor: -9 };
export function portrait(c, k) { if (kept.has(k)) { const p = kept.get(k); c.width = c.height = 160; c.getContext('2d').putImageData(p, 0, 0); shotsWanted.delete(c); return; } shotsWanted.set(c, k); }
function shoot() { if (!shotsWanted.size || !ready()) return; let n = 0; for (const [c, k] of shotsWanted) { if (!kept.has(k)) { if (n++ > 1) return; const m = model(k); if (!m) { shotsWanted.delete(c); continue; } const small = m.rig === 'biped' && !KIND[k].boss, top = m.top, at = [0, small ? top * 0.72 : top * 0.52, 0], r = small ? top * 0.42 : max(top * 0.6, m.wide * 0.85), d = r / Math.tan(0.18), yaw = 0.42, e = [at[0] + sin(yaw) * d * 0.98, at[1] + d * 0.13, at[2] + cos(yaw) * d * 0.98], C = camera(e, at, 0.36, 1), side = KIND[k].side ?? 1, L = { ...SHOT, lamps: SHOT.lamps.map(l => ({ ...l, at: l.at.map(v => v * max(1, top / 1.3)) })), box: [0, top / 2, 0, max(1.4, top)] }; kept.set(k, E.snap({ cam: C, L, room: null, figs: [{ m, B: pose(m, { t: 0.4, seed: 1 }, bone(0, 0, 0, 0, 0, 0)), rim: [0.3, 0.3, 0.36] }], t: 0, back: hex(KIND[k].color || '#444444').map(v => v * v * 0.16 + 0.012) }, 160)); } portrait(c, k); } }
