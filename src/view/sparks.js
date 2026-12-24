// Everything small that flies: sparks, embers, smoke, drops, splinters, rings of light. Kept as plain lists and handed over as numbers each frame.
import { LH } from './room.js';
const R = Math.random, { sin, cos, PI, min, max, hypot } = Math, MAX = 900, buf = new Float32Array(12 * 1400), cbuf = new Float32Array(12 * 420);
export const COL = { fire: [3.4, 1.2, 0.25], ember: [4, 1.6, 0.4], shock: [1.9, 1.5, 4], cold: [0.8, 1.9, 2.8], water: [0.45, 1.1, 1.9], steel: [3.6, 2.6, 1.5], heal: [0.8, 2.6, 0.9], earth: [0.34, 0.27, 0.21], gold: [3, 2.1, 0.7], red: [3.4, 0.5, 0.25] };
export const hex = s => { const n = parseInt(s.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export class Sparks {
  constructor() { this.p = []; this.c = []; this.l = []; this.floor = () => 0; }
  clear() { this.p.length = this.c.length = this.l.length = 0; }
  add(o) { if (this.p.length < MAX) this.p.push({ k: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, r: 0.05, r1: 0, c: [1, 1, 1], a: 1, t: 0.5, m: o.t || 0.5, s: R() * 7, turn: 0, wait: 0, ...o }); }
  // a brief lamp
  flash(x, y, z, c, r = 4, t = 0.22) { this.l.push({ x, y, z, c, r, t, m: t }); }
  sparks(x, y, z, n, c, v = 3, o = {}) { for (let i = 0; i < n; i++) { const a = R() * 2 * PI, q = v * (0.35 + R()), e = R() * 1.2 - 0.1; this.add({ k: 2, x, y, z, vx: cos(a) * cos(e) * q + (o.dx || 0) * v, vy: sin(e) * q + 0.6, vz: sin(a) * cos(e) * q + (o.dz || 0) * v, g: 7, drag: 0.25, r: 0.018 + R() * 0.014, c, t: 0.2 + R() * 0.3, ...o.o }); } }
  smoke(x, y, z, n, o = {}) { const { c = [0.1, 0.085, 0.08], v = 0.6, r = 0.16, a = 0.4, t = 0.8, up = 0.5, wide = 0.15 } = o; for (let i = 0; i < n; i++) { const q = R() * 2 * PI, s = v * (0.4 + R() * 0.8); this.add({ k: 1, x: x + cos(q) * wide, y: y + R() * 0.08, z: z + sin(q) * wide, vx: cos(q) * s, vz: sin(q) * s, vy: up * (0.3 + R()), drag: 0.08, r: r * (0.6 + R() * 0.5), r1: r * 1.9, c, a, t: t * (0.6 + R() * 0.7), turn: R() - 0.5 }); } }
  embers(x, y, z, n, o = {}) { for (let i = 0; i < n; i++) { const q = R() * 2 * PI; this.add({ k: 0, x: x + cos(q) * 0.2 * R(), y, z: z + sin(q) * 0.2 * R(), vx: cos(q) * 0.5 * R(), vz: sin(q) * 0.5 * R(), vy: 0.7 + R() * 1.7, g: -0.4, drag: 0.4, r: 0.022 + R() * 0.02, c: COL.ember, t: 0.5 + R() * 0.8, ...o }); } }
  flames(x, y, z, n, r = 0.3, o = {}) { for (let i = 0; i < n; i++) { const q = R() * 2 * PI, s = R() * r; this.add({ k: 3, x: x + cos(q) * s, y, z: z + sin(q) * s, vy: 0.5, r: 0.12 + R() * 0.15, r1: 0.05, a: 1, t: 0.25 + R() * 0.3, ...o }); } }
  drops(x, y, z, n, c = COL.water, v = 2) { for (let i = 0; i < n; i++) { const q = R() * 2 * PI, s = v * (0.2 + R() * 0.7); this.add({ k: 2, x, y, z, vx: cos(q) * s, vz: sin(q) * s, vy: 1.2 + R() * v, g: 9, drag: 0.6, r: 0.022, c: c.map(q => q * 0.7), t: 0.3 + R() * 0.35 }); } this.smoke(x, y, z, 3, { c: [0.22, 0.3, 0.34], a: 0.22, t: 0.6 }); }
  ring(x, y, z, c, r = 1, t = 0.35) { this.add({ k: 4, x, y, z, r: 0.15, r1: r, c, t, a: 1 }); }
  chips(x, y, z, n, c, v = 2.4, o = {}) { for (let i = 0; i < n && this.c.length < 380; i++) { const a = R() * 2 * PI, s = v * (0.3 + R() * 0.8), ax = [R() - 0.5, R() - 0.5, R() - 0.5], l = hypot(...ax) || 1; this.c.push({ x: x + (R() - 0.5) * 0.2, y: y + (R() - 0.5) * 0.25, z: z + (R() - 0.5) * 0.2, vx: cos(a) * s + (o.dx || 0) * v, vz: sin(a) * s + (o.dz || 0) * v, vy: 1 + R() * v, r: (o.r || 0.04) * (0.5 + R()), c, e: o.e || 0, ax: ax.map(q => q / l), w: 6 + R() * 14, q: R() * 6, t: 0.9 + R() * 0.7 }); } }
  // a jagged stroke of lightning through a list of points
  bolt(P, c = COL.shock, w = 0.03, t = 0.2) { for (let n = 0; n + 1 < P.length; n++) { const [a, b] = [P[n], P[n + 1]], L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = max(3, Math.round(L * 6)); let last = a; for (let i = 1; i <= k; i++) { const q = i / k, j = i < k ? 0.13 : 0, p = [0, 1, 2].map(o => a[o] + (b[o] - a[o]) * q + (R() - 0.5) * 2 * j); this.add({ k: 5, x: last[0], y: last[1], z: last[2], bx: p[0], by: p[1], bz: p[2], r: w, c: c.map(v => v * 1.6), t: t * (0.6 + R() * 0.6) }); last = p; } } }
  update(dt) {
    for (const p of this.p) { if (p.wait > 0) { p.wait -= dt; continue; } p.t -= dt; if (p.k === 5) continue; const d = Math.pow(p.drag, dt); p.vx *= d; p.vz *= d; if (p.k === 1) p.vy *= d; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k === 2 && p.g > 0) { const f = this.floor(p.x, p.z); if (p.y < f + 0.02 && p.y > f - 0.3) { p.y = f + 0.02; p.vy = Math.abs(p.vy) * 0.35; } } } this.p = this.p.filter(p => p.t > 0);
    for (const c of this.c) { c.t -= dt; c.vy -= 11 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const f = this.floor(c.x, c.z); if (c.y < f + c.r && c.y > f - 0.35) { c.y = f + c.r; c.vy = Math.abs(c.vy) > 1 ? Math.abs(c.vy) * 0.38 : 0; c.vx *= 0.6; c.vz *= 0.6; c.w *= 0.5; } c.q += c.w * dt; } this.c = this.c.filter(c => c.t > 0);
    for (const l of this.l) l.t -= dt; this.l = this.l.filter(l => l.t > 0);
  }
  // extra: flames that stand still, as [x, y, z, size, seed, strength]
  pack(cam, still = []) {
    let n = 0; const put = (...v) => { if (n < 1400) buf.set(v, n++ * 12); }, r = cam.right, u = cam.up, on = (x, y, z) => [x * r[0] + y * r[1] + z * r[2], x * u[0] + y * u[1] + z * u[2]];
    for (const p of this.p) if (p.k === 1 && p.wait <= 0) { const q = p.t / p.m; put(p.x, p.y, p.z, p.r + (p.r1 - p.r) * (1 - q), ...p.c, p.a * min(1, q * 1.6) * min(1, (1 - q) * 8), 1, 0, p.s + p.turn * (1 - q), p.s); }
    for (const [x, y, z, s, seed, a] of still) put(x, y, z, s, 1, 1, 1, a, 3, 0, 0, seed);
    for (const p of this.p) { if (p.k === 1 || p.wait > 0) continue; const q = p.t / p.m; if (p.k === 0) put(p.x, p.y, p.z, p.r * 2.2, ...p.c, p.a * min(1, q * 2), 0, 0, 0, 0); else if (p.k === 2) { const [a, b] = on(p.vx, p.vy, p.vz), l = hypot(a, b) || 1, k = min(7, 1.5 + l * 0.9); put(p.x, p.y, p.z, p.r, ...p.c, min(1, q * 2.5), 2, 0, a / l * k, b / l * k); } else if (p.k === 3) put(p.x, p.y, p.z, p.r * (0.5 + q * 0.7), 1, 1, 1, min(1, q * 2.5), 3, 0, 0, p.s); else if (p.k === 4) put(p.x, p.y, p.z, p.r + (p.r1 - p.r) * (1 - q * q), ...p.c, q * p.a, 4, 0, 0, 0); else { const [a, b] = on(p.bx - p.x, p.by - p.y, p.bz - p.z), l = hypot(a, b) || 1, w = p.r * (0.4 + q); put((p.x + p.bx) / 2, (p.y + p.by) / 2, (p.z + p.bz) / 2, w, ...p.c, min(1, q * 1.6), 2, 0, a / 2 / w * 1.5 || 0.01, b / 2 / w * 1.5 || 0.01); } }
    let m = 0; for (const c of this.c) { const s = sin(c.q / 2), k = min(1, c.t * 3); cbuf.set([c.x, c.y, c.z, c.r * k, ...c.c, c.e * min(1, c.t), c.ax[0] * s, c.ax[1] * s, c.ax[2] * s, cos(c.q / 2)], m++ * 12); }
    return [{ a: buf, n }, { a: cbuf, n: m }];
  }
}
export { LH };
