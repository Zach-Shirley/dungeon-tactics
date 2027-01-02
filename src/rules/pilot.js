import { KIND } from './data.js';
// Walking distance from every tile to the nearest creature, so the player goes round obstacles instead of leaning on them
const D = new Int16Array(256), Q = new Int16Array(256);
function gaps(F, foes) { D.fill(99); let a = 0, b = 0; for (const f of foes) { const i = at(F, f.x, f.y); D[i] = 0; Q[b++] = i; } while (a < b) { const i = Q[a++], x = i % F.w, y = (i / F.w) | 0; for (let k = 0; k < 4; k++) { const X = x + (k === 0) - (k === 2), Y = y + (k === 1) - (k === 3); if (X < 0 || Y < 0 || X >= F.w || Y >= F.h) continue; const j = Y * F.w + X; if (D[j] < 99 || F.g[j] === 1 || F.g[j] === 2 || F.z[i] - F.z[j] > 1) continue; D[j] = D[i] + 1; Q[b++] = j; } } }
// Computer player for the party: tries legal moves on copies and keeps the best. Used only for testing and for the Hint button.
import { clone, reach, targets, tossSpots, doMove, doSkill, endTurn, forecast, living, canAct, canMove, at } from './battle.js';
import { SKILLS } from './data.js';
export function value(B, look = true) {
  if (B.over === 'won') return 1000 + living(B, 0).reduce((a, u) => a + u.hp, 0) * 3;
  const F = look ? forecast(B) : B; if (F.over === 'lost') return -1000; let v = F.over === 'won' ? 500 : 0; const haste = 1 + Math.max(0, B.round - 3) * 0.25;   // the mill wakes, so late rounds are worth trading blows for. What a creature will split into counts from the start, or it would never be finished off
  for (const u of F.units) { if (u.side === 2) continue; if (u.side === 0) v += u.hp > 0 ? 9 + u.hp * 2.2 + Math.min(4, u.hp) - (u.c.burning ? 1.5 : 0) - (u.c.frozen ? 3 : 0) + F.z[at(F, u.x, u.y)] * 0.25 : 0; else if (u.hp > 0) v -= (7 + u.hp * 2 + (KIND[u.k].splits ? KIND[u.k].splits[1] * (9 + KIND[KIND[u.k].splits[0]].hp * 2) : 0)) * haste - (u.c.burning ? 1.2 : 0) - (u.c.marked ? 1 : 0); }
  const foes = living(F, 1); if (foes.length) gaps(F, foes); for (const p of living(F, 0)) { const d = foes.length ? Math.min(20, D[at(F, p.x, p.y)]) : 0; v -= Math.max(0, d - 2) * (B.round > 5 ? 0.8 : 0.4); }
  return v;
}
// How many delvers were given their walk back
const regained = (M, A) => A.units.filter((u, i) => u.side === 0 && u.hp > 0 && !u.moved && M.units[i]?.moved).length;
// skill: 3 plans whole turns; 2 looks at what enemies will do; 1 mostly ignores it; 0 also picks loosely.
export function bestStep(B, skill = 2, rng = Math.random, wide = 1) {
  let best = null, bs = value(B, skill > 0) + 0.01; const noise = [7, 3.2, 0.2, 5][skill];
  for (const u of living(B, 0)) {
    if (!canAct(u) && !canMove(u)) continue;
    const R = canMove(u) ? [...reach(B, u)].filter(([, r]) => !r.pass).map(([i]) => i) : [at(B, u.x, u.y)];
    for (const i of R) {
      if (wide < 1 && i !== at(B, u.x, u.y) && rng() > wide) continue;
      const M = clone(B); const stay = i === at(B, u.x, u.y); if (!stay && !doMove(M, u.id, i)) continue;
      const m = M.units.find(q => q.id === u.id);
      if (!stay) { const v = value(M, skill > 0) + (rng() - 0.5) * noise - 0.3; if (v > bs) { bs = v; best = { id: u.id, move: i }; } }
      if (M.over || !canAct(m)) continue;
      for (const s of m.skills) { if ((m.cd[s] || 0) > 0) continue; for (const t of targets(M, m, s)) for (const t2 of SKILLS[s].area === 'toss' ? tossSpots(M, m, s) : [-1]) { const A = clone(M); if (!doSkill(A, u.id, s, t, t2)) continue; const v = value(A, skill > 0) + (SKILLS[s].fx.stride ? regained(M, A) * 1.5 : 0) + (rng() - 0.5) * noise; if (v > bs) { bs = v; best = { id: u.id, move: stay ? -1 : i, skill: s, t, t2 }; } } }
    }
  }
  return best;
}
// The planner: imagines several whole turns and keeps the one that ends best.
function plannedTurn(B, rng, wide) {
  let best = [], bs = value(B); for (let n = 0; n < 7; n++) { const C = clone(B), steps = []; for (let k = 0; k < 9 && !C.over; k++) { const s = bestStep(C, n ? 3 : 2, rng, n ? wide * 0.5 : wide); if (!s) break; run(C, s); steps.push(s); } const v = value(C); if (v > bs) { bs = v; best = steps; } } return best;
}
const run = (B, s) => { if (s.move >= 0) doMove(B, s.id, s.move); if (s.skill && !B.over) doSkill(B, s.id, s.skill, s.t, s.t2); };
export function playTurn(B, skill, rng, wide, log) {
  if (skill === 3) { for (const s of plannedTurn(B, rng, wide)) { run(B, s); if (log && s.skill) log[s.skill] = (log[s.skill] || 0) + 1; } if (!B.over) endTurn(B); return; }
  for (let k = 0; k < 10 && !B.over; k++) { const s = bestStep(B, skill, rng, wide); if (!s) break; if (s.move >= 0) doMove(B, s.id, s.move); if (s.skill && !B.over) { doSkill(B, s.id, s.skill, s.t, s.t2); if (log) log[s.skill] = (log[s.skill] || 0) + 1; } }
  if (!B.over) endTurn(B);
}
