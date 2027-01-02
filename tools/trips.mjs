// Full expeditions by the computer player. Usage: node tools/trips.mjs <count> <skill 0-2> <depth 0-2> <salt> [json file]
import { createBattle, living } from '../src/rules/battle.js'; import * as X from '../src/rules/trip.js'; import { playTurn } from '../src/rules/pilot.js'; import { between, visit, pickRoom } from '../src/rules/planner.js'; import { makeRng } from '../src/rules/rng.js'; import { CLASSES } from '../src/rules/data.js'; import fs from 'node:fs'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
export function runTrip(seed, party, depth, skill, R) {
  const r = makeRng(seed), t = X.newTrip(seed, party, depth, {}, !!process.env.SHORT, { where: process.env.WHERE || 'mill', keepsake: process.env.KEEP || '' }); let guard = 0;
  while (!t.over && guard++ < 80) {
    between(t, r, skill); if (t.stage?.kind === 'ending') { X.finish(t, X.endings(t)[r.int(2)]); break; } if (t.stage) { visit(t, r, skill); continue; } X.enter(t, pickRoom(t, r, skill)); if (t.stage.kind !== 'fight') continue;
    const n = X.room(t), B = createBattle(X.fightSetup(t)), h0 = living(B, 0).reduce((a, u) => a + u.hp, 0), t0 = performance.now(); let g = 0; const goal = t.stage.goal; while (!B.over && g++ < 40) playTurn(B, skill, r, 0.55, R.use);
    const h1 = living(B, 0).reduce((a, u) => a + u.hp, 0); R.fights.push({ id: n.fight.join('/') + (n.kind === 'hard' ? ' hard' : ''), area: t.area, won: B.over === 'won', stuck: !B.over, rounds: B.round, lost: (h0 - h1) / h0, down: B.units.filter(u => u.side === 0 && u.hp <= 0).length, ms: performance.now() - t0, n: t.fights, sunk: B.sunk }); const o = X.fightDone(t, B); if (o.goal) R.goals[goal] = (R.goals[goal] || 0) + 1;
  }
  R.trips.push({ party, won: t.over === 'won', area: t.area, wins: t.wins, stuck: !t.over, falls: t.falls, scrap: t.scrap, learned: t.party.map(d => d.learned), gear: t.party.map(d => d.gear) });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { os.setPriority(0, 10); } catch { /* fine */ }
  const [n = 4, skill = 2, depth = 1, salt = 1, file] = process.argv.slice(2), R = { trips: [], fights: [], use: {}, goals: {}, skill: +skill, depth: +depth }, all = Object.keys(CLASSES), t0 = performance.now(), cap = +process.env.CAP || 1e9;
  for (let i = 0; i < +n && performance.now() - t0 < cap * 1000; i++) { const r = makeRng(+salt * 10007 + i), p = all.slice(); while (p.length > 4) p.splice(r.int(p.length), 1); runTrip(+salt * 100003 + i, p, +depth, +skill, R); }
  R.seconds = (performance.now() - t0) / 1000; if (file) fs.writeFileSync(file, JSON.stringify(R)); else (await import('./report.mjs')).report([R]);
}
