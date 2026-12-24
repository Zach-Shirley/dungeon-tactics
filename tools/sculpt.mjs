// Sculpts the figures. A model is a list of soft shapes, each with a colour, a material and the bone that carries it.
// The shapes are blended into one skin, turned into triangles, shaded in the creases and packed into art/figures.bin.
const { hypot, abs, min, max, sin, cos, sqrt, round, floor, PI } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const hex = s => { const n = parseInt(s.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const MAT = { cloth: 0, skin: 1, metal: 2, leather: 3, wood: 4, glow: 5, wet: 6, stone: 7, fur: 8, leaf: 9, glass: 10 };
function turn(r) { const [a, b, c] = r.map(d => d * PI / 180), ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cc = cos(c), sc = sin(c); return [cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc, cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc, -sb, sa * cb, ca * cb]; }
// Distance to a flat outline, for blades, gears, hats and shields
function outline(P) { const n = P.length; return (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = x - P[i][0], wy = y - P[i][1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by); const a = y >= P[i][1], b = y < P[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * sqrt(d); }; }
const swap = b => b.replace(/(L|R)(\d?)$/, (q, s, n) => (s === 'L' ? 'R' : 'L') + n);
export class Model {
  constructor(o = {}) { this.o = { cell: 0.0245, ...o }; this.parts = []; this.bones = [['root', -1, [0, 0, 0]]]; this.now = { c: '#888888', m: 'cloth', b: 'root', k: 0.02 }; this.spots = {}; }
  bone(n, at, up = 'root') { this.bones.push([n, this.id(up), at]); return this; }
  id(n) { const i = this.bones.findIndex(b => b[0] === n); if (i < 0) throw new Error('no bone ' + n); return i; }
  // what the next shapes are made of
  as(c, m = this.now.m, b = this.now.b, k = this.now.k) { this.now = { c, m, b, k }; return this; }
  spot(n, at, b) { this.spots[n] = [this.id(b), at]; return this; }   // named places: lamps, muzzles
  add(f, lo, hi, at, o = {}) {
    const q = { ...this.now, ...o }, put = (sx, b) => { const R = q.rot && turn(q.rot), I = this.id(b), e = hypot(...hi.map((h, i) => max(abs(h), abs(lo[i])))) , part = { f: (x, y, z) => { x = x * sx - at[0]; y -= at[1]; z -= at[2]; return R ? f(R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z) : f(x, y, z); }, at: [at[0] * sx, at[1], at[2]], lo: R ? [-e, -e, -e] : sx < 0 ? [-hi[0], lo[1], lo[2]] : lo, hi: R ? [e, e, e] : sx < 0 ? [-lo[0], hi[1], hi[2]] : hi, c: hex(q.c), m: MAT[q.m] ?? 0, b: I, k: q.k, cut: q.cut, glow: q.glow || 0, paint: q.paint }; this.parts.push(part); };
    put(1, q.b); if (q.mx) put(-1, swap(q.b)); return this;
  }
  ball(at, r, o) { const [a, b, c] = Array.isArray(r) ? r : [r, r, r], s = min(a, b, c); return this.add(a === b && b === c ? (x, y, z) => hypot(x, y, z) - a : (x, y, z) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / a / a, y / b / b, z / c / c); return k0 < 1e-6 ? -s : k0 * (k0 - 1) / k1; }, [-a, -b, -c], [a, b, c], at, o); }
  box(at, h, r = 0.02, o) { const [a, b, c] = h.map(q => max(0.001, q - r)); return this.add((x, y, z) => { const i = abs(x) - a, j = abs(y) - b, k = abs(z) - c; return hypot(max(i, 0), max(j, 0), max(k, 0)) + min(max(i, j, k), 0) - r; }, h.map(q => -q), h, at, o); }
  // a rounded bar from one point to another, thick at one end if wanted
  cap(p, q, r1, r2 = r1, o) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, R = max(r1, r2); return this.add((x, y, z) => { const t = clamp((x * d[0] + y * d[1] + z * d[2]) / l, 0, 1); return hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - r1 - (r2 - r1) * t; }, d.map(v => min(0, v) - R), d.map(v => max(0, v) + R), p, o); }
  tube(P, r1, r2 = r1, o = {}) { const n = P.length - 1; for (let i = 0; i < n; i++) this.cap(P[i], P[i + 1], r1 + (r2 - r1) * i / n, r1 + (r2 - r1) * (i + 1) / n, { ...o, k: i ? max(o.k ?? this.now.k, 0.012) : o.k ?? this.now.k, b: Array.isArray(o.b) ? o.b[min(i, o.b.length - 1)] : o.b ?? this.now.b }); return this; }
  // upright drum, wider at the bottom (r1) or top (r2)
  drum(at, r1, r2, h, e = 0.015, o) { const R = max(r1, r2), sl = (r1 - r2) / (2 * h), n = hypot(1, sl); return this.add((x, y, z) => { const q = hypot(x, z), w = (q - (r1 + r2) / 2 + sl * y) / n + e, v = abs(y) - h + e; return hypot(max(w, 0), max(v, 0)) + min(max(w, v), 0) - e; }, [-R, -h, -R], [R, h, R], at, o); }
  ring(at, R, r, o) { return this.add((x, y, z) => hypot(hypot(x, z) - R, y) - r, [-R - r, -r, -R - r], [R + r, r, R + r], at, o); }
  // an outline spun round the upright axis: [[radius, height], ...]
  spin(at, P, e = 0.006, o) { const g = outline([[0, P[0][1]], ...P, [0, P[P.length - 1][1]]]), R = max(...P.map(p => p[0])), y0 = min(...P.map(p => p[1])), y1 = max(...P.map(p => p[1])); return this.add((x, y, z) => g(hypot(x, z), y) - e, [-R - e, y0 - e, -R - e], [R + e, y1 + e, R + e], at, o); }
  // an outline in x and y with some thickness in z
  slab(at, P, h, e = 0.008, o) { const g = outline(P), X = P.map(p => p[0]), Y = P.map(p => p[1]); return this.add((x, y, z) => { const a = g(x, y) + e, b = abs(z) - h + e; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - e; }, [min(...X), min(...Y), -h], [max(...X), max(...Y), h], at, o); }
}
export const gearShape = (n, R, r, w = 0.5) => { const P = []; for (let i = 0; i < n; i++) for (const [f, q] of [[-0.5, r], [-w * 0.55, r], [-w * 0.36, R], [w * 0.36, R], [w * 0.55, r]]) { const a = (i + f) / n * PI * 2; P.push([cos(a) * q, sin(a) * q]); } return P; };

// Everything about the skin at one point
function field(M) {
  const P = M.parts;
  const dist = (x, y, z, L) => { let d = 1e3; for (let i = 0; i < L.length; i++) { const p = L[i], e = p.f(x, y, z); if (p.cut) { d = max(d, -e); continue; } if (p.paint) continue; if (p.k > 0) { const h = max(p.k - abs(d - e), 0) / p.k; d = min(d, e) - h * h * p.k * 0.25; } else d = min(d, e); } return d; };
  const look = (x, y, z, L) => { let d = 1e3, c = [0, 0, 0], m = 0, g = 0, w = new Map(); for (const p of L) { const e = p.f(x, y, z); if (p.cut) { d = max(d, -e); continue; } if (p.paint) { if (e < 0) { c = p.c; m = p.m; g = p.glow; } continue; } const k = max(p.k, 1e-4), t = clamp(0.5 + 0.5 * (d - e) / k, 0, 1), tc = clamp(0.5 + (d - e) / min(k, 0.012), 0, 1); c = c.map((q, i) => q + (p.c[i] - q) * tc); if (tc > 0.5) { m = p.m; g = p.glow; } for (const [b, v] of w) w.set(b, v * (1 - t)); w.set(p.b, (w.get(p.b) || 0) + t); const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return { c, m, g, w }; };
  return { P, dist, look };
}
export function bake(M) {
  const { P, dist, look } = field(M), C = M.o.cell, pad = C * 2.5; let lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of P) if (!p.cut && !p.paint) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], p.at[i] + p.lo[i] - pad); hi[i] = max(hi[i], p.at[i] + p.hi[i] + pad); }
  const N = lo.map((l, i) => Math.ceil((hi[i] - l) / C) + 1), [nx, ny, nz] = N, V = new Float32Array(nx * ny * nz).fill(1), B = 6, near = new Map();
  // Only cells close to the skin are worked out, and each block of them only asks the shapes that can reach it
  const reach = (x0, y0, z0, x1, y1, z1, e) => P.filter(p => { const m = e + p.k; return p.at[0] + p.lo[0] < x1 + m && p.at[0] + p.hi[0] > x0 - m && p.at[1] + p.lo[1] < y1 + m && p.at[1] + p.hi[1] > y0 - m && p.at[2] + p.lo[2] < z1 + m && p.at[2] + p.hi[2] > z0 - m; });
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const a = lo[0] + I * C, b = lo[1] + J * C, c = lo[2] + K * C, s = B * C, L = reach(a, b, c, a + s, b + s, c + s, C * 2); if (!L.length) continue; near.set(I / B + ',' + J / B + ',' + K / B, L); for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) V[(k * ny + j) * nx + i] = dist(lo[0] + i * C, lo[1] + j * C, lo[2] + k * C, L); }
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos = [], at = (i, j, k) => (k * ny + j) * nx + i;
  const listAt = (x, y, z) => reach(x, y, z, x, y, z, C * 3);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let neg = 0; for (let q = 0; q < 8; q++) { const d = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(d); if (d < 0) neg++; } if (!neg || neg === 8) continue;
    let s = [0, 0, 0], n = 0; for (let a = 0; a < 8; a++) for (const e of [1, 2, 4]) if (!(a & e)) { const b = a | e; if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); s[0] += (a & 1) + (e === 1 ? t : 0); s[1] += (a >> 1 & 1) + (e === 2 ? t : 0); s[2] += (a >> 2) + (e === 4 ? t : 0); n++; } }
    cell[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + s[0] / n) * C, lo[1] + (j + s[1] / n) * C, lo[2] + (k + s[2] / n) * C);
  }
  const idx = [], quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const D = (p, q) => (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2, T = D(a, c) < D(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d]; if (f) T.reverse(); idx.push(...T); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const d = V[at(i, j, k)] < 0; if (d !== V[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !d); if (d !== V[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !d); if (d !== V[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !d); }
  // settle each corner on the true surface, then read direction, colour, crease shade and bones there
  const n = pos.length / 3, out = { n, pos: new Float32Array(pos), nor: new Float32Array(n * 3), col: new Uint8Array(n * 3), mat: new Uint8Array(n), ao: new Uint8Array(n), b: new Uint8Array(n * 2), w: new Uint8Array(n), glow: new Uint8Array(n), idx }; const top = hi[1] - pad, all = P;
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; const L = listAt(x, y, z), g = e => { const a = dist(x + e, y, z, L) - dist(x - e, y, z, L), b = dist(x, y + e, z, L) - dist(x, y - e, z, L), c = dist(x, y, z + e, L) - dist(x, y, z - e, L), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
    let v = g(C * 0.4); for (let q = 0; q < 2; q++) { const d = clamp(dist(x, y, z, L), -C * 0.6, C * 0.6); x -= v[0] * d; y -= v[1] * d; z -= v[2] * d; } v = g(C * 0.35); out.pos.set([x, y, z], i * 3); out.nor.set(v, i * 3);
    let ao = 0, wt = 0; for (const [h, q] of [[0.03, 1], [0.07, 0.9], [0.14, 0.7], [0.26, 0.45]]) { const X = x + v[0] * h, Y = y + v[1] * h, Z = z + v[2] * h, d = min(dist(X, Y, Z, reach(X, Y, Z, X, Y, Z, h)), Y + 0.06); ao += clamp((h - d) / h, 0, 1) * q; wt += q; } ao = 1 - ao / wt * 1.15;
    const E = C * 1.3; let cv = 0; for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) cv += dist(x + a * E, y + b * E, z + c * E, L) + dist(x - a * E, y - b * E, z - c * E, L); cv = clamp(cv / E, -1, 1.4);
    const q = look(x, y, z, L), lift = (0.8 + 0.26 * clamp(y / top, 0, 1)) * (1 + cv * (q.m === 2 ? 0.34 : 0.17)); for (let c = 0; c < 3; c++) out.col[i * 3 + c] = clamp(round(q.c[c] * (q.m === 5 ? 1 : lift) * 255), 0, 255);
    const W = [...q.w].filter(e => e[1] > 0.004).sort((a, b) => b[1] - a[1]), a = W[0] || [0, 1], b = W[1] || [a[0], 0]; out.b[i * 2] = a[0]; out.b[i * 2 + 1] = b[0]; out.w[i] = round(255 * a[1] / (a[1] + b[1])); out.mat[i] = q.m; out.glow[i] = clamp(round(q.g * 100), 0, 255); out.ao[i] = clamp(round(ao * 255), 25, 255);
  }
  let y1 = 0, r = 0; for (let i = 0; i < n; i++) { y1 = max(y1, out.pos[i * 3 + 1]); r = max(r, hypot(out.pos[i * 3], out.pos[i * 3 + 2])); } return Object.assign(out, { top: y1, wide: r });
}
// Packed as columns of small differences, which squeeze well
export function pack(list) {
  const head = {}, bufs = []; let off = 0; const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); bufs.push(b); off += b.length; };
  const diff = (src, step, T, k = 1) => { const n = src.length / step, o = new T(src.length); for (let c = 0; c < step; c++) { let p = 0; for (let i = 0; i < n; i++) { const v = round(src[i * step + c] * k); o[c * n + i] = v - p; p = v; } } return o; };
  const bytes = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), s = a.BYTES_PER_ELEMENT; if (s === 1) return u; const n = a.length, o = new Uint8Array(n * s); for (let b = 0; b < s; b++) for (let i = 0; i < n; i++) o[b * n + i] = u[i * s + b]; return o; };
  for (const [k, M, m] of list) {
    // corners in the order the triangles use them
    const seen = new Int32Array(m.n).fill(-1), ord = []; const idx = m.idx.map(i => { if (seen[i] < 0) { seen[i] = ord.length; ord.push(i); } return seen[i]; }), re = (a, s) => { const o = new a.constructor(ord.length * s); ord.forEach((i, j) => { for (let c = 0; c < s; c++) o[j * s + c] = a[i * s + c]; }); return o; }, zig = new Uint16Array(idx.length); let hiw = 0; idx.forEach((v, i) => { zig[i] = hiw - v; if (v === hiw) hiw++; });
    head[k] = { n: ord.length, t: idx.length, at: off, top: +m.top.toFixed(3), wide: +m.wide.toFixed(3), bones: M.bones.map(([n, p, a]) => [n, p, ...a.map(v => +v.toFixed(3))]), spots: M.spots, rig: M.o.rig || 'biped', ...(M.o.info || {}) };
    put(bytes(diff(re(m.pos, 3), 3, Int16Array, 2500))); put(diff(re(m.nor, 3), 3, Uint8Array, 42)); put(diff(re(m.col, 3), 3, Uint8Array, 1 / 5)); for (const [a, k] of [['mat', 1], ['ao', 1 / 8], ['glow', 1], ['w', 1 / 15]]) put(diff(re(m[a], 1), 1, Uint8Array, k)); put(diff(re(m.b, 2), 2, Uint8Array)); put(bytes(zig));
  }
  const j = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(j.length); return Buffer.concat([len, j, ...bufs]);
}
