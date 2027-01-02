// Measures boards one at a time, so a single hard room stands out. Every party is fresh and has learned what it would have by then.
// Usage: node tools/boards.mjs <area> <skill> <fights each> <salt> [hard] [board,board]. DEPTH=0 for Gentle; TRY='{...}' overrides that depth
import { newTrip, fightSetup, learn, maxHp, GROW, DEPTHS } from '../src/rules/trip.js'; import { LAYOUTS } from '../src/rules/maps.js'; import { createBattle, living } from '../src/rules/battle.js'; import { CLASSES } from '../src/rules/data.js'; import { playTurn } from '../src/rules/pilot.js'; import { makeRng } from '../src/rules/rng.js';
if (process.env.GROW) Object.assign(GROW, JSON.parse(process.env.GROW));   // try a setting without editing the rules
const depth = +(process.env.DEPTH ?? 1); if (process.env.TRY) Object.assign(DEPTHS[depth], JSON.parse(process.env.TRY));
const [area = 2, skill = 1, n = 40, salt = 1, kind = 'fight', only = ''] = process.argv.slice(2), rows = [], pc = x => (100 * x).toFixed(1).padStart(5) + '%';
for (const L of Object.values(LAYOUTS)) if (L.area === +area && (only ? only.split(',').includes(L.id) : true)) for (let s = 0; s < L.sets.length; s++) {
  const q = { id: `${L.id}/${s}`, n: 0, lost: 0, down: 0, lose: 0, rounds: 0 };
  for (let k = 0; k < +n; k++) { const seed = +salt * 1000 + k, r = makeRng(seed), p = Object.keys(CLASSES); while (p.length > 4) p.splice(r.int(p.length), 1); const t = newTrip(seed, p, depth, {}, false, { where: +area > 3 ? 'abbey' : 'mill' }); t.area = +area; const deep = +area > 3 ? +area - 4 : +area; t.points = Math.min(4, deep * (+area > 3 ? 2 : 1) + 1); t.wins = 4 * deep + 1; for (let i = 0; i < 4; i++) for (let c = 0; c < t.points; c++) learn(t, i, r.int(2)); for (const d of t.party) d.hp = Math.ceil(maxHp(d) * 0.9);
    t.row = 0; t.here = 0; t.map = [[{ kind: L.boss ? 'boss' : kind, fight: [L.id, s], flip: k % 2 === 1, to: [], x: 0.5 }]]; t.stage = { kind: 'fight', goal: 'whole' }; const B = createBattle(fightSetup(t)), full = living(B, 0).reduce((a, u) => a + u.hp, 0); let g = 0; while (!B.over && g++ < 40) playTurn(B, +skill, r, 0.55);
    q.n++; q.lost += 1 - living(B, 0).reduce((a, u) => a + u.hp, 0) / full; q.down += 4 - living(B, 0).length; q.lose += B.over !== 'won'; q.rounds += B.round; }
  rows.push(q);
}
const all = rows.filter(q => !LAYOUTS[q.id.split('/')[0]].boss); if (all.length) console.log(`ordinary rooms: health lost ${pc(all.reduce((a, q) => a + q.lost / q.n, 0) / all.length)}, lost fights ${pc(all.reduce((a, q) => a + q.lose / q.n, 0) / all.length)}`);
rows.sort((a, b) => b.lost / b.n - a.lost / a.n); for (const q of rows) console.log(`${q.id.padEnd(20)} health lost ${pc(q.lost / q.n)}  down ${(q.down / q.n).toFixed(2)}  lost fights ${pc(q.lose / q.n)}  rounds ${(q.rounds / q.n).toFixed(1)}  n=${q.n}`);
