// Computer player for the party: tries legal moves on copies and keeps the best. Used only for testing and for the Hint button.
import { clone, reach, targets, tossSpots, doMove, doSkill, endTurn, forecast, living, canAct, canMove, at } from './battle.js';
import { SKILLS } from './data.js';
export function value(B, look = true) {
  if (B.over === 'won') return 1000 + living(B, 0).reduce((a, u) => a + u.hp, 0) * 3;
  const F = look ? forecast(B) : B; if (F.over === 'lost') return -1000; let v = F.over === 'won' ? 500 : 0;
  for (const u of F.units) { if (u.side === 2) continue; if (u.side === 0) v += u.hp > 0 ? 9 + u.hp * 2.2 + Math.min(4, u.hp) - (u.c.burning ? 1.5 : 0) - (u.c.frozen ? 3 : 0) + F.z[at(F, u.x, u.y)] * 0.25 : 0; else if (u.hp > 0) v -= 7 + u.hp * 2 - (u.c.burning ? 1.2 : 0) - (u.c.marked ? 1 : 0); }
  const foes = living(F, 1); for (const p of living(F, 0)) { let d = 99; for (const f of foes) d = Math.min(d, Math.abs(f.x - p.x) + Math.abs(f.y - p.y)); if (d < 99) v -= Math.max(0, d - 2) * 0.35; }
  return v;
}
// skill: 2 looks at what enemies will do; 1 mostly ignores it; 0 also picks loosely.
export function bestStep(B, skill = 2, rng = Math.random, wide = 1) {
  let best = null, bs = value(B, skill > 0) + 0.01; const noise = [7, 3.2, 0.2][skill];
  for (const u of living(B, 0)) {
    if (!canAct(u) && !canMove(u)) continue;
    const R = canMove(u) ? [...reach(B, u)].filter(([, r]) => !r.pass).map(([i]) => i) : [at(B, u.x, u.y)];
    for (const i of R) {
      if (wide < 1 && i !== at(B, u.x, u.y) && rng() > wide) continue;
      const M = clone(B); const stay = i === at(B, u.x, u.y); if (!stay && !doMove(M, u.id, i)) continue;
      const m = M.units.find(q => q.id === u.id);
      if (!stay) { const v = value(M, skill > 0) + (rng() - 0.5) * noise - 0.3; if (v > bs) { bs = v; best = { id: u.id, move: i }; } }
      if (M.over || !canAct(m)) continue;
      for (const s of m.skills) { if ((m.cd[s] || 0) > 0) continue; for (const t of targets(M, m, s)) for (const t2 of SKILLS[s].area === 'toss' ? tossSpots(M, m, s) : [-1]) { const A = clone(M); if (!doSkill(A, u.id, s, t, t2)) continue; const v = value(A, skill > 0) + (rng() - 0.5) * noise; if (v > bs) { bs = v; best = { id: u.id, move: stay ? -1 : i, skill: s, t, t2 }; } } }
    }
  }
  return best;
}
export function playTurn(B, skill, rng, wide, log) {
  for (let k = 0; k < 10 && !B.over; k++) { const s = bestStep(B, skill, rng, wide); if (!s) break; if (s.move >= 0) doMove(B, s.id, s.move); if (s.skill && !B.over) { doSkill(B, s.id, s.skill, s.t, s.t2); if (log) log[s.skill] = (log[s.skill] || 0) + 1; } }
  if (!B.over) endTurn(B);
}
