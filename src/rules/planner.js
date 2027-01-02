// Computer player for the expedition's choices between fights. Used only for testing.
import { GEAR, TREE, loadout, CLASSES } from './data.js'; import * as X from './trip.js'; import { EVENTS } from './events.js'; import { VOWS } from './vows.js';
const LIKE = { rainmaker: ['wet_charm', 'waders', 'gauntlets'], sparksmith: ['wet_charm', 'long_sleeve'], lampwright: ['apron', 'ember_charm', 'long_sleeve'], gatewarden: ['gauntlets', 'buckler', 'spikes'], hookhand: ['long_sleeve', 'mark_charm'], bellringer: ['bandages', 'gauntlets'], knifedancer: ['running_blood', 'whetstone', 'climbers'], groundbreaker: ['high_boots', 'buckler'], bridgewright: ['gauntlets', 'buckler'], drummer: ['long_sleeve', 'running_blood'] };
export function between(t, r, skill) {
  for (let i = 0; i < t.party.length; i++) { const d = t.party[i]; while (X.learn(t, i, r.int(2))); }
  for (const g of t.bag.slice().sort((a, b) => GEAR[b].price - GEAR[a].price)) { let best = -1, bs = -1; t.party.forEach((d, i) => { if (d.gear.length > 1) return; const s = (skill ? (LIKE[d.k].includes(g) ? 5 : 0) : 0) + (2 - d.gear.length) + r(); if (s > bs) { bs = s; best = i; } }); if (best >= 0) X.wear(t, best, g); }
  for (let n = 0; n < 6 && t.salve > (skill > 1 ? 1 : 0); n++) { let i = -1, w = 0.55; t.party.forEach((d, q) => { const f = d.hp / X.maxHp(d); if (f < w) { w = f; i = q; } }); if (i < 0 || !X.useSalve(t, i)) break; }
}
export function visit(t, r, skill) {
  const s = t.stage; if (s.kind === 'event') { const C = EVENTS[s.id].choices, ok = C.map((c, i) => i).filter(i => !C[i].need || C[i].need(t)); X.answer(t, ok[r.int(ok.length)]); }
  if (s.kind === 'vow') { const ok = s.offer.filter(k => !VOWS[k].need || VOWS[k].need(t)); X.vow(t, ok[r.int(ok.length)]); }
  if (s.kind === 'camp') { X.camp(t, 'rest'); const hurt = t.party.some(d => d.wound > 1), low = t.party.some(d => d.hp < X.maxHp(d) * 0.8); X.camp(t, hurt ? 'mend' : low ? 'rest' : 'scout'); }
  if (s.kind === 'trader') { for (const g of s.stock.slice().sort((a, b) => GEAR[b].price - GEAR[a].price)) X.buy(t, g); if (t.party.some(d => d.hp < X.maxHp(d) * 0.6) || !t.salve) X.buy(t, 'salve'); }
  X.leave(t);
}
export function pickRoom(t, r, skill) { const O = X.options(t), h = t.party.reduce((a, d) => a + d.hp / X.maxHp(d), 0) / t.party.length; let b = O[0], bs = -1e9; for (const i of O) { const k = t.map[t.row + 1][i].kind; const s = r() * 2 + (skill ? { hard: h > 0.8 ? 1.5 : -3, fight: h > 0.5 ? 0.5 : -1, camp: h < 0.7 ? 3 : 0.5, trader: t.scrap > 7 ? 2 : 0, event: 0.7, vow: 0, boss: 0 }[k] : 0); if (s > bs) { bs = s; b = i; } } return b; }
