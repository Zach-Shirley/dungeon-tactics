// Draws the fight: an isometric board lit by lamplight. Plays back what the rules reported, one event at a time.
import { GROUND as T, KIND, SKILLS } from '../rules/data.js';
import { planTiles, unitAt, at } from '../rules/battle.js';
import { figure } from './figures.js';
let cv, cx, S = 1, dpr = 1, ox = 0, oy = 0, W = 0, H = 0; const TW = 42, TH = 23, ZH = 21;
export const V = { B: null, g: [], z: [], fire: [], u: new Map(), queue: [], fx: [], pops: [], shake: 0, hover: -1, marks: null, preview: null, sel: 0, area: 0, fast: false, t: 0 };
let glow = null; const gears = [];
export function init(canvas, lost, back) { cv = canvas; cx = cv.getContext('2d', { alpha: false }); addEventListener('resize', fit); cv.addEventListener('contextlost', e => { e.preventDefault(); lost(); }); cv.addEventListener('contextrestored', () => { glow = null; back(); }); fit(); for (let i = 0; i < 7; i++) gears.push({ x: Math.random(), y: Math.random(), r: 90 + Math.random() * 190, n: 9 + (i % 5) * 2, v: (i % 2 ? 1 : -1) * (0.02 + Math.random() * 0.03) }); }
export function fit() {
  dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; if (!V.B) return; const phone = W < 760, bw = (V.B.w + V.B.h) * TW, bh = (V.B.w + V.B.h) * TH + ZH * 3 + 50;
  const L = phone ? 4 : 190, R = phone ? 4 : 16, top = phone ? 116 : 52, bot = phone ? 206 : 118; S = Math.min((W - L - R) / bw, (H - top - bot) / bh, 1.9); ox = L + (W - L - R) / 2 + (V.B.h - V.B.w) * TW * S / 2; oy = top + (H - top - bot - bh * S) / 2 + (ZH * 3 + 50) * S;
}
export function load(B) { V.B = B; V.g = B.g.slice(); V.z = B.z.slice(); V.fire = B.fire.slice(); V.u.clear(); V.queue.length = V.fx.length = V.pops.length = 0; for (const u of B.units) V.u.set(u.id, mk(u)); V.preview = V.marks = null; fit(); }
const mk = u => ({ id: u.id, k: u.k, side: u.side, x: u.x, y: u.y, hp: u.hp, max: u.max, up: 0, face: u.side === 1 ? -1 : 1, dead: u.hp <= 0 ? 1 : 0, flash: 0, c: { ...u.c }, guard: u.guard, lean: 0 });
const iso = (x, y, z) => [(x - y) * TW, (x + y) * TH - z * ZH];
const zAt = (x, y) => { const a = Math.round(x), b = Math.round(y); return V.z[at(V.B, a, b)] || 0; };
export const toScreen = (x, y) => { const [a, b] = iso(x, y, zAt(x, y)); return [ox + a * S, oy + b * S]; };
// Which tile is under the pointer: check the highest, nearest tiles first
export function pick(mx, my) { const px = (mx - ox) / S, py = (my - oy) / S; let best = -1, d = -1; for (let y = 0; y < V.B.h; y++) for (let x = 0; x < V.B.w; x++) { const i = at(V.B, x, y); if (V.g[i] === T.wall) continue; const [a, b] = iso(x, y, V.z[i]); if (Math.abs(px - a) / TW + Math.abs(py - b) / TH <= 1 && x + y > d) { d = x + y; best = i; } } if (best < 0) for (const u of V.u.values()) if (!u.dead) { const [a, b] = iso(u.x, u.y, zAt(u.x, u.y)); if (Math.abs(px - a) < 18 && py < b && py > b - 46) best = at(V.B, u.x, u.y); } return best; }

// ---------------------------------------------------------------- playback
export const busy = () => V.queue.length > 0;
export function push(ev, B) { for (const e of ev) V.queue.push({ ...e, T: 0, B }); if (ev.length) V.queue.push({ k: 'sync', T: 0, B }); }
const LEN = { walk: 0, slide: 0.09, use: 0.24, harm: 0.16, die: 0.22, bump: 0.12, burst: 0.25, blaze: 0.14, arc: 0.24, fly: 0.3, raise: 0.14, pit: 0.35, nip: 0.16, arrive: 0.3, mill: 0.5, plan: 0.04, heal: 0.15, lost: 0.15, ready: 0.2, round: 0.1 };
const pop = (u, s, c) => V.pops.push({ x: u.x, y: u.y, s, c, t: 1, o: V.pops.filter(p => p.t > 0.6 && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) < 0.5).length });
const burst = (x, y, n, c, v = 90) => { const [a, b] = iso(x, y, zAt(x, y)); for (let i = 0; i < n && V.fx.length < 350; i++) { const q = Math.random() * 6.283, s = v * (0.3 + Math.random()); V.fx.push({ x: a, y: b - 16, vx: Math.cos(q) * s, vy: Math.sin(q) * s * 0.6 - 60, t: 0.5, m: 0.5, r: 2 + Math.random() * 3, c }); } };
let onEvent = () => {}; export const listen = f => { onEvent = f; };
function begin(e) {
  const u = V.u.get(e.id), B = e.B; e.L = LEN[e.k] ?? 0.02; onEvent(e);
  if (e.k === 'walk') { e.L = Math.max(0.01, (e.path.length - 1) * 0.13); } if (e.k === 'slide' || e.k === 'fly') e.from = u && [u.x, u.y];
  if (e.k === 'use' && u) { const [a, b] = iso(e.i % V.B.w - u.x, ((e.i / V.B.w) | 0) - u.y, 0); if (Math.abs(a) > 1) u.face = Math.sign(a); u.lean = 1; const n = SKILLS[e.skill]; e.name = n.name; V.fx.push({ tiles: e.tiles, t: 0.4, m: 0.4, c: n.el === 'fire' ? '#ff9a4a' : n.el === 'shock' ? '#d9ccff' : n.el === 'cold' || n.el === 'water' ? '#8fd0ff' : '#ffe6c0' }); }
  if (e.k === 'harm' && u) { u.hp -= e.n; u.flash = 1; pop(u, '−' + e.n, u.side === 0 ? '#ff8a78' : '#fff1d8'); burst(u.x, u.y, 6 + e.n * 2, KIND[u.k].color); V.shake = Math.min(9, V.shake + 1.5 + e.n); }
  if (e.k === 'guard' && u) { u.guard -= e.n; pop(u, 'Blocked', '#ffe39a'); } if (e.k === 'heal' && u) { u.hp += e.n; pop(u, '+' + e.n, '#a8ec94'); } if (e.k === 'die' && u) { burst(u.x, u.y, 22, KIND[u.k].color, 150); u.dead = 0.01; }
  if (e.k === 'burst') { burst(e.x, e.y, 34, '#ffb04a', 230); V.shake = 12; } if (e.k === 'blaze') for (const i of e.tiles) burst(i % V.B.w, (i / V.B.w) | 0, 4, '#ff8a3c'); if (e.k === 'arc') V.fx.push({ arc: e.tiles, t: 0.32, m: 0.32 }); if (e.k === 'nip' && u) u.lean = 1;
  if (e.k === 'spawn' || e.k === 'arrive') { const n = B.units.find(q => q.id === e.id); if (n) { V.u.set(e.id, { ...mk(n), hp: n.max, up: e.k === 'arrive' ? -40 : 40 }); burst(n.x, n.y, 12, '#caa98a'); } } if (e.k === 'give' && u && e.c !== 'burning') pop(u, { wet: 'Wet', frozen: 'Frozen', marked: 'Marked', stunned: 'Stunned', rooted: 'Rooted' }[e.c] || '', '#cfe6ff'); if (e.k === 'lost' && u) pop(u, 'Loses its turn', '#cfe6ff'); if (e.k === 'ready' && u) pop(u, 'Ready again', '#ffe39a');
  if (e.k === 'ground' || e.k === 'raise' || e.k === 'blaze') { V.g = B.g.slice(); V.fire = B.fire.slice(); } if (e.k === 'pit' && u) { u.sink = 1; } if (e.k === 'mill') V.shake = 12;
}
function advance(e) {
  const u = V.u.get(e.id), k = Math.min(1, e.L ? e.T / e.L : 1);
  if (e.k === 'walk' && u) { const p = e.path, f = k * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)); if (p.length > 1) { const a = p[i], b = p[i + 1], q = f - i, ax = a % V.B.w, ay = (a / V.B.w) | 0, bx = b % V.B.w, by = (b / V.B.w) | 0; u.x = ax + (bx - ax) * q; u.y = ay + (by - ay) * q; u.up = Math.sin(q * Math.PI) * 7; const d = bx - ax - (by - ay); if (d) u.face = Math.sign(d); } }
  if ((e.k === 'slide' || e.k === 'fly') && u && e.from) { u.x = e.from[0] + (e.x - e.from[0]) * k; u.y = e.from[1] + (e.y - e.from[1]) * k; if (e.k === 'fly') u.up = Math.sin(k * Math.PI) * 55; }
}
function sync(B) { V.g = B.g.slice(); V.fire = B.fire.slice(); for (const u of B.units) { let v = V.u.get(u.id); if (!v) V.u.set(u.id, v = mk(u)); v.x = u.x; v.y = u.y; v.hp = u.hp; v.c = { ...u.c }; v.guard = u.guard; v.up = 0; if (u.hp <= 0 && !v.dead) v.dead = 0.01; if (u.hp > 0) { v.dead = 0; v.sink = 0; } } for (const id of [...V.u.keys()]) if (!B.units.some(u => u.id === id)) V.u.delete(id); }
export function resync() { V.queue.length = 0; sync(V.B); V.z = V.B.z.slice(); }
export function update(dt) {
  V.t += dt; let left = dt * (V.fast ? 3 : 1), n = 0;
  while (V.queue.length && left > 0 && n++ < 200) { const e = V.queue[0]; if (e.k === 'sync') { sync(e.B); V.queue.shift(); continue; } if (!e.on) { e.on = true; begin(e); } const need = e.L - e.T, s = Math.min(need, left); e.T += s; left -= s; advance(e); if (e.T >= e.L - 1e-6) V.queue.shift(); }
  if (V.B) for (let i = 0; i < V.z.length; i++) { const d = V.B.z[i] - V.z[i]; if (d) V.z[i] = Math.abs(d) < 0.03 ? V.B.z[i] : V.z[i] + d * Math.min(1, dt * 12); }
  for (const u of V.u.values()) { u.flash = Math.max(0, u.flash - dt * 5); u.lean = Math.max(0, u.lean - dt * 5); if (u.up < 0) u.up = Math.min(0, u.up + dt * 130); if (u.dead && u.dead < 1) u.dead = Math.min(1, u.dead + dt * 3); }
  V.shake *= Math.pow(0.002, dt); V.fx = V.fx.filter(f => (f.t -= dt) > 0); V.pops = V.pops.filter(p => (p.t -= dt * 0.9) > 0); for (const f of V.fx) if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; }
}

// ---------------------------------------------------------------- picture
const PAL = [{ top: '#8a8276', alt: '#7d766c', l: '#574f49', r: '#3a3432', wall: '#6b5d54', back: '#1c1a1f', gear: '#2a2629' }];
const dia = (x, y, k = 1) => { cx.beginPath(); cx.moveTo(x, y - TH * k); cx.lineTo(x + TW * k, y); cx.lineTo(x, y + TH * k); cx.lineTo(x - TW * k, y); cx.closePath(); };
function block(x, y, z, top, P, h) { const [a, b] = iso(x, y, z), d = z * ZH + (h ?? 26); cx.fillStyle = P.l; cx.beginPath(); cx.moveTo(a - TW, b); cx.lineTo(a, b + TH); cx.lineTo(a, b + TH + d); cx.lineTo(a - TW, b + d); cx.fill(); cx.fillStyle = P.r; cx.beginPath(); cx.moveTo(a + TW, b); cx.lineTo(a, b + TH); cx.lineTo(a, b + TH + d); cx.lineTo(a + TW, b + d); cx.fill(); cx.strokeStyle = 'rgba(0,0,0,.28)'; cx.lineWidth = 1; cx.beginPath(); for (let q = ZH; q < d; q += ZH) { cx.moveTo(a - TW, b + q); cx.lineTo(a, b + TH + q); cx.lineTo(a + TW, b + q); } cx.stroke(); cx.fillStyle = top; dia(a, b); cx.fill(); cx.strokeStyle = 'rgba(255,240,215,.2)'; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(a - TW, b); cx.lineTo(a, b - TH); cx.lineTo(a + TW, b); cx.stroke(); cx.strokeStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.moveTo(a - TW, b); cx.lineTo(a, b + TH); cx.lineTo(a + TW, b); cx.stroke(); return [a, b]; }
const tint = (a, b, col, fill, k = 0.93) => { dia(a, b, k); if (fill) { cx.fillStyle = col + fill; cx.fill(); } cx.strokeStyle = col; cx.lineWidth = 2.4; cx.stroke(); };
export function draw() {
  const B = V.B; cx.setTransform(dpr, 0, 0, dpr, 0, 0); const P = PAL[V.area] || PAL[0]; cx.fillStyle = P.back; cx.fillRect(0, 0, W, H);
  cx.fillStyle = P.gear; for (const g of gears) { cx.save(); cx.translate(g.x * W, g.y * H); cx.rotate(V.t * g.v); cx.beginPath(); for (let i = 0; i < g.n * 4; i++) { const a = i / (g.n * 4) * 6.283, r = i % 4 < 2 ? g.r : g.r * 0.87; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath(); cx.moveTo(g.r * 0.62, 0); cx.arc(0, 0, g.r * 0.62, 0, 6.283, true); cx.fill(); for (let i = 0; i < 3; i++) { cx.rotate(1.047); cx.fillRect(-g.r * 0.7, -g.r * 0.06, g.r * 1.4, g.r * 0.12); } cx.restore(); }
  if (!glow) { glow = document.createElement('canvas'); glow.width = glow.height = 256; const c = glow.getContext('2d'), g = c.createRadialGradient(128, 128, 4, 128, 128, 128); g.addColorStop(0, 'rgba(255,190,110,.55)'); g.addColorStop(0.5, 'rgba(255,150,80,.16)'); g.addColorStop(1, 'rgba(255,140,70,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  const R = Math.max(W, H) * 0.62; cx.drawImage(glow, W / 2 - R, H * 0.5 - R, R * 2, R * 2); if (!B) return;
  cx.save(); cx.translate(ox + (Math.random() - 0.5) * V.shake, oy + (Math.random() - 0.5) * V.shake); cx.scale(S, S);
  const danger = new Map(), M = V.marks, fc = V.forecast; if (!busy()) for (const u of B.units) if (u.side === 1 && u.plan && u.hp > 0 && !u.c.frozen && !u.c.stunned) { const f = SKILLS[u.plan.skill].fx; for (const i of planTiles(B, u)) { const d = danger.get(i) || { n: 0, heal: false, hot: false }; if (f.heal) d.heal = true; else d.n += f.hit || 0; if (u.id === V.focus) d.hot = true; danger.set(i, d); } }
  const wave = new Map(); for (const q of B.waves) wave.set(at(B, q.x, q.y), q.round - B.round);
  const list = [...V.u.values()].filter(u => u.dead < 1).sort((a, b) => a.x + a.y - b.x - b.y);
  for (let s = 0; s < B.w + B.h - 1; s++) {
    for (let y = 0; y < B.h; y++) { const x = s - y; if (x < 0 || x >= B.w) continue; const i = at(B, x, y), g = V.g[i], z = V.z[i];
      if (g === T.pit) { const [a, b] = iso(x, y, -0.7); dia(a, b); cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fill(); if (M?.tiles.has(i)) { const [q, w] = iso(x, y, 0); tint(q, w, M.color, '40'); } continue; }
      if (g === T.wall) { block(x, y, 2.3, P.wall, P); const [a, b] = iso(x, y, 2.3); cx.fillStyle = 'rgba(255,230,200,.08)'; dia(a, b, 0.7); cx.fill(); continue; }
      const [a, b] = block(x, y, z, (x + y) % 2 ? P.top : P.alt, P);
      if (g === T.water) { dia(a, b, 0.96); cx.fillStyle = '#3f7fa8'; cx.fill(); cx.strokeStyle = 'rgba(200,235,255,.5)'; cx.lineWidth = 1.5; cx.beginPath(); for (const q of [-8, 5]) { const w = Math.sin(V.t * 2 + x * 2 + y + q) * 5; cx.moveTo(a - 17 + w, b + q); cx.quadraticCurveTo(a + w, b + q - 4, a + 15 + w, b + q); } cx.stroke(); }
      if (g === T.oil) { cx.fillStyle = '#1d1512'; cx.beginPath(); cx.ellipse(a, b, 34, 17, 0, 0, 7); cx.fill(); cx.fillStyle = 'rgba(190,120,210,.28)'; cx.beginPath(); cx.ellipse(a - 8, b - 4, 14, 5, -0.3, 0, 7); cx.fill(); }
      if (g === T.ice) { dia(a, b, 0.97); cx.fillStyle = '#bfe4f3'; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(a - 20, b); cx.lineTo(a - 4, b - 7); cx.moveTo(a + 2, b + 8); cx.lineTo(a + 20, b); cx.stroke(); }
      if (g === T.bramble) { cx.strokeStyle = '#5b7a3a'; cx.lineWidth = 3; for (let q = 0; q < 5; q++) { const X = a - 24 + q * 12, Y = b + (q % 2 ? 6 : -5); cx.beginPath(); cx.moveTo(X, Y); cx.quadraticCurveTo(X + 7, Y - 19, X + 13, Y - 3); cx.stroke(); } }
      if (g === T.lava) { dia(a, b, 0.96); cx.fillStyle = '#ff7a2a'; cx.fill(); cx.fillStyle = 'rgba(255,230,140,.7)'; cx.beginPath(); cx.ellipse(a + Math.sin(V.t + x) * 9, b, 13, 5, 0, 0, 7); cx.fill(); }
      const d = danger.get(i); if (d) { const col = d.heal ? '#8fe07c' : '#ff4b3e'; tint(a, b, col, d.hot ? '88' : '4a'); if (d.n) { cx.fillStyle = '#ffd9cf'; cx.font = '800 17px system-ui'; cx.textAlign = 'center'; cx.fillText(d.n, a, b + 16); } }
      if (wave.has(i)) { cx.strokeStyle = '#e9b45c'; cx.lineWidth = 2.5; cx.setLineDash([6, 5]); dia(a, b, 0.7); cx.stroke(); cx.setLineDash([]); cx.fillStyle = '#ffdf9e'; cx.font = '700 13px system-ui'; cx.textAlign = 'center'; cx.fillText(wave.get(i) <= 1 ? 'next' : 'in ' + wave.get(i), a, b + 4); }
      if (M?.tiles.has(i)) tint(a, b, M.color, i === V.hover ? '77' : '38', 0.86); if (V.preview?.tiles.includes(i)) tint(a, b, '#ffe6a0', '66', 0.95); if (i === V.hover) { cx.strokeStyle = '#fff5e2'; cx.lineWidth = 2.5; dia(a, b, 0.97); cx.stroke(); }
      if (V.fire[i] > 0) { for (let q = 0; q < 4; q++) { const X = a - 18 + q * 12, h = 17 + Math.sin(V.t * 9 + q * 2 + x) * 6; cx.fillStyle = q % 2 ? '#ffce5c' : '#ff7f32'; cx.beginPath(); cx.moveTo(X - 7, b + 5); cx.quadraticCurveTo(X - 7, b - h * 0.5, X, b - h); cx.quadraticCurveTo(X + 8, b - h * 0.4, X + 7, b + 5); cx.fill(); } }
      for (const f of V.fx) if (f.tiles?.includes(i)) { dia(a, b, 0.96); cx.globalAlpha = f.t / f.m * 0.65; cx.fillStyle = f.c; cx.fill(); cx.globalAlpha = 1; }
    }
    for (const u of list) if (Math.round(u.x + u.y) === s) piece(u, B, fc);
  }
  for (const f of V.fx) { if (f.arc) { cx.strokeStyle = '#efe6ff'; cx.lineWidth = 4 * f.t / f.m; cx.beginPath(); let last = null; for (const i of f.arc) { const x = i % B.w, y = (i / B.w) | 0, [a, b] = iso(x, y, V.z[i]); if (last) { const [p, q] = last; cx.moveTo(p, q); for (let k = 1; k < 5; k++) cx.lineTo(p + (a - p) * k / 5 + (Math.random() - 0.5) * 16, q + (b - 16 - q) * k / 5 + (Math.random() - 0.5) * 16); cx.lineTo(a, b - 16); } else { cx.moveTo(a, b - 90); cx.lineTo(a + 9, b - 55); cx.lineTo(a - 6, b - 46); cx.lineTo(a, b - 12); } last = [a, b - 16]; } cx.stroke(); } else if (f.vx !== undefined) { cx.globalAlpha = f.t / f.m; cx.fillStyle = f.c; cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 7); cx.fill(); cx.globalAlpha = 1; } }
  if (V.preview?.arrows) for (const [x0, y0, x1, y1, dead] of V.preview.arrows) { const [a, b] = iso(x0, y0, zAt(x0, y0)), [c, d] = iso(x1, y1, dead ? 0 : zAt(x1, y1)); cx.strokeStyle = cx.fillStyle = dead ? '#ff6a5a' : '#ffe6a0'; cx.lineWidth = 4; cx.setLineDash([8, 6]); cx.beginPath(); cx.moveTo(a, b - 8); cx.lineTo(c, d - 8); cx.stroke(); cx.setLineDash([]); const q = Math.atan2(d - b, c - a); cx.beginPath(); cx.moveTo(c + Math.cos(q) * 9, d - 8 + Math.sin(q) * 9); cx.lineTo(c + Math.cos(q + 2.4) * 12, d - 8 + Math.sin(q + 2.4) * 12); cx.lineTo(c + Math.cos(q - 2.4) * 12, d - 8 + Math.sin(q - 2.4) * 12); cx.fill(); }
  cx.textAlign = 'center'; for (const p of V.pops) { const [a, b] = iso(p.x, p.y, zAt(p.x, p.y)); cx.globalAlpha = Math.min(1, p.t * 2.5); cx.font = '800 23px system-ui'; cx.lineWidth = 5; cx.strokeStyle = 'rgba(20,8,6,.85)'; const y = b - 62 - (1 - p.t) * 26 - p.o * 20; cx.strokeText(p.s, a, y); cx.fillStyle = p.c; cx.fillText(p.s, a, y); } cx.globalAlpha = 1; cx.restore();
}
function piece(u, B, fc) {
  const [a, b] = iso(u.x, u.y, zAt(u.x, u.y)), K = KIND[u.k], real = B.units.find(q => q.id === u.id); cx.save(); cx.translate(a, b - u.up + (u.dead ? (u.sink ? u.dead * 60 : 0) : 0)); cx.globalAlpha = u.dead ? 1 - u.dead : 1;
  if (u.side < 2) { cx.fillStyle = 'rgba(0,0,0,.4)'; cx.beginPath(); cx.ellipse(0, 4 + u.up, 24, 12, 0, 0, 7); cx.fill(); cx.fillStyle = u.side ? '#5a201d' : '#d9b98a'; cx.strokeStyle = '#1b0f0e'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(0, 3, 21, 10.5, 0, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = u.side ? '#7a302a' : '#f1dcb4'; cx.beginPath(); cx.ellipse(0, 0, 21, 10.5, 0, 0, 7); cx.fill(); cx.stroke(); if (u.id === V.sel) { cx.strokeStyle = '#ffd76a'; cx.lineWidth = 3.5; cx.beginPath(); cx.ellipse(0, 1, 26 + Math.sin(V.t * 5), 13.5, 0, 0, 7); cx.stroke(); } }
  const spent = u.side === 0 && real?.acted && real?.moved && !busy() && B.phase === 'party'; if (spent) cx.globalAlpha *= 0.62; cx.translate(u.lean * u.face * 9, -u.lean * 3 + (u.side < 2 && !u.dead ? Math.sin(V.t * 2.4 + u.id) * 0.9 : 0)); figure(cx, u.k, { face: u.face });
  if (u.flash > 0) { cx.globalAlpha = u.flash * 0.7; cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(0, -22, 20, 27, 0, 0, 7); cx.fill(); cx.globalAlpha = 1; }
  if (u.c.frozen) { cx.fillStyle = 'rgba(190,230,255,.6)'; cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-18, 4); cx.lineTo(-21, -30); cx.lineTo(-5, -56); cx.lineTo(17, -38); cx.lineTo(20, 2); cx.closePath(); cx.fill(); cx.stroke(); } if (u.c.burning) { for (let q = 0; q < 3; q++) { const h = 14 + Math.sin(V.t * 10 + q * 2) * 5; cx.fillStyle = q === 1 ? '#ffd063' : '#ff7f32'; cx.beginPath(); cx.moveTo(-13 + q * 11, -4); cx.quadraticCurveTo(-14 + q * 11, -h, -9 + q * 11, -h - 10); cx.quadraticCurveTo(-2 + q * 11, -h * 0.6, -4 + q * 11, -4); cx.fill(); } }
  if (u.c.wet) { cx.fillStyle = '#9ad4ff'; for (const [x, y] of [[-15, -20], [15, -30], [-12, -42]]) { cx.beginPath(); cx.arc(x, y + (V.t * 22 + x * 3) % 12, 2.4, 0, 7); cx.fill(); } } if (u.c.stunned) { cx.fillStyle = '#ffe27a'; for (let q = 0; q < 3; q++) { cx.beginPath(); cx.arc(Math.cos(V.t * 4 + q * 2.1) * 14, -56 + Math.sin(V.t * 4 + q * 2.1) * 4, 3, 0, 7); cx.fill(); } }
  if (u.guard > 0) { cx.strokeStyle = '#ffe39a'; cx.lineWidth = 3; cx.beginPath(); cx.arc(0, -22, 31, -0.9, 0.9); cx.stroke(); }
  if (!u.dead && (u.side < 2 || u.hp < u.max)) { // health pips: one per point, forecast losses hollow red
    const after = V.preview?.hp?.get(u.id) ?? (u.side === 0 ? fc?.get(u.id) : undefined), n = u.max, w = Math.min(6, 50 / n), x0 = -n * w / 2, y = -68; cx.fillStyle = 'rgba(16,8,7,.85)'; cx.beginPath(); cx.roundRect(x0 - 3, y - 3, n * w + 6, 11, 4); cx.fill(); for (let q = 0; q < n; q++) { cx.fillStyle = q >= u.hp ? '#3b2724' : after !== undefined && q >= after ? (Math.sin(V.t * 7) > 0 ? '#ff5a4a' : '#a83228') : u.side ? '#e9a04c' : '#8fd07c'; cx.fillRect(x0 + q * w + 0.5, y, w - 1, 5); }
    if (u.side === 1 && real?.plan && !busy()) { const n = B.units.filter(q => q.side === 1 && q.hp > 0 && q.plan).indexOf(real) + 1; cx.fillStyle = '#ff4b3e'; cx.strokeStyle = '#1b0f0e'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x0 - 11, y + 2, 8, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.font = '800 12px system-ui'; cx.textAlign = 'center'; cx.fillText(n, x0 - 11, y + 6.5); }
    if (u.c.marked) { cx.fillStyle = '#ff6a8a'; cx.beginPath(); cx.moveTo(0, y - 6); cx.lineTo(-6, y - 16); cx.lineTo(6, y - 16); cx.fill(); } if (after !== undefined && after <= 0 && u.hp > 0) { cx.font = '800 15px system-ui'; cx.textAlign = 'center'; cx.fillStyle = u.side ? '#ffe6a0' : '#ff6a5a'; cx.strokeStyle = '#1b0f0e'; cx.lineWidth = 4; cx.strokeText(u.side ? 'Falls' : 'In danger', 0, y - 8); cx.fillText(u.side ? 'Falls' : 'In danger', 0, y - 8); } }
  cx.restore();
}
