// The expedition: route, party, gear, events, camps and endings. Plain data in, plain data out, so it can be saved at any step.
import { CLASSES, FOES, GEAR, TREE, KIND, loadout } from './data.js'; import { LAYOUTS, setUp } from './maps.js'; import { living } from './battle.js'; import { EVENTS, fits } from './events.js'; import { VOWS, vowed, KEEPSAKES } from './vows.js';
export const AREAS = ['Drowned Cellars', 'Cinder Works', 'Root Granary', 'The Great Wheel', 'The Ice Stair', 'Wind Cloister', 'The High Organ'];
export const DUNGEONS = [
  { id: 'mill', name: 'The Buried Mill', text: 'Water, fire and roots. Start here.', areas: [0, 1, 2], last: 3, go: 'Go down', times: ['About half an hour.', '60 to 90 minutes.'], three: 'Three' },
  { id: 'abbey', name: 'The Storm Abbey', text: 'Thin ice breaks behind you. The wind moves everyone. Harder.', areas: [4, 5], last: 6, go: 'Climb', times: ['About half an hour.', '45 to 70 minutes.'], three: 'Two' },
];
export const dungeon = t => DUNGEONS.find(d => d.id === (t.dungeon || 'mill')), isLast = t => t.area === dungeon(t).last, kept = (t, k) => t.keepsake === k;
export const LEVEL_AT = [2, 5, 8, 10];                 // fights won before each step of learning
// A short expedition is one area and then the wheel. Steps come after every fight, and creatures grow less on the way.
export const LENGTHS = [{ id: 'short', name: 'Short', text: 'One area, then the last fight.' }, { id: 'full', name: 'Full', text: 'areas, then the last fight.' }];
export const levelAt = t => (t.short ? [1, 2, 3, 4] : t.dungeon === 'abbey' ? [1, 2, 4, 6] : LEVEL_AT);
const grown = t => (t.short ? (isLast(t) ? 1 : 0) : t.area > 3 ? t.area - 3 : t.area);   // how far down it counts as, for how tough creatures are
export const DEPTHS = [
  { id: 0, name: 'Gentle', text: 'Creatures are weaker, fewer and never grow stronger. Camps mend everything.', foeHp: -1, foePow: -1, bossHp: -0.25, camp: 1, flat: true, last: { fewer: 1, grind: 2, hp: -0.1 } },
  { id: 1, name: 'Standard', text: 'As it was meant to be.', foeHp: 0, foePow: 0, bossHp: 0, camp: 0.5 },
  { id: 2, name: 'Deep', text: 'Creatures have 1 more health and hit 1 harder, bosses have a third more. Camps mend less.', foeHp: 1, foePow: 1, bossHp: 0.35, camp: 0.4 },
];
function roll(t, n) { t.rs = (t.rs + 0x6d2b79f5) | 0; let x = Math.imul(t.rs ^ (t.rs >>> 15), 1 | t.rs); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return Math.floor(((x ^ (x >>> 14)) >>> 0) / 4294967296 * n); }
const pull = (t, L) => L.splice(roll(t, L.length), 1)[0], shuffle = (t, L) => { const a = L.slice(), o = []; while (a.length) o.push(pull(t, a)); return o; };
// before: what earlier runs met, oldest first, so that new things come first
export function newTrip(seed, party, depth = 1, before = {}, short = false, { where = 'mill', keepsake = '' } = {}) {
  const t = { v: 1, seed, rs: seed | 0, depth, area: 0, map: [], here: null, row: -1, scrap: 6, wins: 0, fights: 0, falls: 0, flags: {}, log: [], over: null, bag: [], salve: 1, points: 0, seenEvents: [], shop: null, stage: null,
    party: party.map(k => ({ k, hp: CLASSES[k].hp, learned: [], gear: [], wound: 0 })) };
  if (where !== 'mill') { t.dungeon = where; t.vows = []; } if (KEEPSAKES[keepsake]) { t.keepsake = keepsake; if (keepsake === 'free') t.salve += 2; } const AS = dungeon(t).areas; t.area = AS[0];
  t.decks = Object.fromEntries(AS.map(a => [a, shuffle(t, Object.values(LAYOUTS).filter(L => L.area === a && !L.boss).flatMap(L => L.sets.map((_, i) => [L.id, i])))])); const met = before.rooms || [], age = d => met.indexOf(d.join('/')); t.old = before.events || []; t.met = met; for (const d of Object.values(t.decks)) d.sort((a, b) => age(a) - age(b)); if (short) { t.short = true; const known = AS.map(a => met.filter(r => LAYOUTS[r.split('/')[0]]?.area === a).length), least = Math.min(...known), L = AS.filter((a, i) => known[i] === least); t.area = L[roll(t, L.length)]; } /* the area seen least */ chart(t); return t;
}
// Six rows of rooms for an area. Two or three rooms a row, joined so that lines never cross.
function chart(t) {
  if (isLast(t)) { t.map = [[{ kind: 'camp', x: 0.5, to: [0] }], [{ kind: 'boss', x: 0.5, to: [], fight: [Object.values(LAYOUTS).find(L => L.area === t.area).id, 0] }]]; t.row = -1; t.here = null; return; }
  const rows = t.dungeon === 'abbey' ? (t.short ? [['fight'], ['event', 'fight', 'event'], ['vow'], ['trader', 'hard', 'fight'], ['camp'], ['boss']] : [['fight'], ['event', 'fight', 'event'], ['vow'], ['trader', 'hard', 'fight'], ['fight', 'event', 'camp'], ['boss']]) : t.short ? [['fight'], ['event', 'fight', 'event'], ['trader', 'hard', 'fight'], ['camp'], ['boss']] : [['fight'], ['fight', 'event', 'event'], ['trader', 'hard', 'fight'], ['fight', 'event', 'hard'], ['camp', 'trader', 'camp'], ['boss']], deck = t.decks[t.area], used = [];
  const draw = () => { const i = deck.findIndex(([id]) => !used.includes(id)); const d = deck.splice(i < 0 ? 0 : i, 1)[0] || [Object.values(LAYOUTS).find(L => L.area === t.area && !L.boss).id, 0]; used.push(d[0]); if (used.length > 4) used.shift(); deck.push(d); return d; };
  t.map = rows.map((kinds, r) => { let K = shuffle(t, kinds); if (K.length > 2 && roll(t, 3) === 0) { const spare = K.findIndex(k => K.indexOf(k) !== K.lastIndexOf(k)); if (spare >= 0) K.splice(spare, 1); } return K.map((kind, i) => { const n = { kind, x: (i + 0.5) / K.length + (K.length > 1 ? (roll(t, 9) - 4) * 0.012 : 0), to: [] }; if (kind === 'boss') n.fight = [Object.values(LAYOUTS).find(L => L.area === t.area && L.boss).id, 0]; else if (kind === 'fight' || kind === 'hard') { n.fight = draw(); n.flip = roll(t, 2) === 1; } return n; }); });
  for (let r = 0; r < t.map.length - 1; r++) { const a = t.map[r], b = t.map[r + 1]; if (a.length === 1) a[0].to = b.map((_, i) => i); else if (b.length === 1) a.forEach(n => (n.to = [0])); else { a.forEach((n, i) => { const c = Math.round(i / (a.length - 1) * (b.length - 1)); n.to = [c]; const e = c + (roll(t, 2) ? 1 : -1); if (b[e] && roll(t, 3)) n.to.push(e); n.to.sort(); }); for (let i = 1; i < a.length; i++) { const lo = Math.max(...a[i - 1].to); a[i].to = a[i].to.filter(q => q >= lo); if (!a[i].to.length) a[i].to = [lo]; } b.forEach((_, j) => { if (!a.some(n => n.to.includes(j))) { const i = Math.round(j / (b.length - 1) * (a.length - 1)); a[i].to.push(j); a[i].to.sort(); } }); } }
  t.row = -1; t.here = null;
}
export const options = t => t.row < 0 ? t.map[0].map((_, i) => i) : t.row + 1 < t.map.length ? t.map[t.row][t.here].to : [];
export const room = t => t.row >= 0 ? t.map[t.row][t.here] : null;
export const maxHp = d => loadout(d).max;
export const upright = t => t.party.filter(d => d.hp > 0);
// Goals give experts something to play for besides winning
export const GOALS = {
  swift: { text: 'Win within 5 rounds', scrap: 3, met: (B) => B.round <= 5 }, whole: { text: 'Nobody goes down', scrap: 3, met: B => B.units.filter(u => u.side === 0).every(u => u.hp > 0) },
  shove: { text: 'Drop a creature down a pit', scrap: 3, met: B => B.sunk > 0 }, keep: { text: 'Leave a crate or keg standing', scrap: 3, met: B => B.units.some(u => u.side === 2 && u.hp > 0 && (u.k === 'crate' || u.k === 'keg')) },
};
export function enter(t, i) {
  if (t.stage || !options(t).includes(i)) return false; t.row++; t.here = i; const n = room(t); n.been = true;
  if (n.kind === 'event') { const L = Object.keys(EVENTS).filter(k => !t.seenEvents.includes(k) && fits(k, t.area) && (!EVENTS[k].if || EVENTS[k].if(t))); const due = L.filter(k => EVENTS[k].if), old = t.old || [], fresh = L.filter(k => !old.includes(k)), k = due[0] || (fresh.length ? fresh[roll(t, fresh.length)] : L.sort((a, b) => old.indexOf(a) - old.indexOf(b))[0]); t.seenEvents.push(k); t.stage = { kind: 'event', id: k }; }
  else if (n.kind === 'trader') { t.stage = { kind: 'trader', stock: stock(t, 4), used: false }; } else if (n.kind === 'camp') t.stage = { kind: 'camp', left: 2 }; else if (n.kind === 'vow') t.stage = { kind: 'vow', offer: shuffle(t, Object.keys(VOWS).filter(k => !vowed(t, k))).slice(0, 3) }; else { if (t.flags.ambush) { n.ambush = true; delete t.flags.ambush; } if (n.kind !== 'boss') freshRoom(t, n); const L = LAYOUTS[n.fight[0]], G = Object.keys(GOALS).filter(g => (g !== 'shove' || /[ x]/.test(L.g.join(''))) && (g !== 'keep' || /[ck]/.test(L.g.join('')))); t.stage = { kind: 'fight', goal: n.kind === 'boss' ? 'whole' : G[roll(t, G.length)] }; if (n.kind !== 'boss') (t.rooms ||= []).push(n.fight.join('/')); } return true;
}
// Adds a run to what has been met, keeping the latest last
export function remember(before, t) { const add = (L = [], N) => [...L.filter(k => !N.includes(k)), ...N]; return { events: add(before.events, t.seenEvents), rooms: add(before.rooms, t.rooms || []) }; }
// The map does not show which room is behind a door, so the least familiar one waits there: a new board this run, then the fight met longest ago
function freshRoom(t, n) { const now = (t.rooms || []).map(q => q.split('/')[0]), met = t.met || [], cost = d => (now.includes(d[0]) ? 1e4 : 0) + 1 + met.indexOf(d.join('/')); let best = n.fight; for (const d of t.decks[t.area] || []) if (cost(d) < cost(best)) best = d; n.fight = best; }
function stock(t, n) { const have = new Set([...t.bag, ...t.party.flatMap(d => d.gear)]); return shuffle(t, Object.keys(GEAR).filter(g => !have.has(g))).slice(0, n); }
// Creatures toughen with depth: extra health, extra damage and late arrivals by area
export const GROW = { hp: [0, 1, 2, 2], pow: [0, 0, 1, 1], boss: [0, 0.1, 0.2, 0.5], late: [2, 3, 3, 0] };
const LATE = [['cellar_rat', 'spitter', 'ramhog', 'cable_eel'], ['clinker', 'bellows', 'riveter', 'slag_crawler'], ['weevil', 'grain_crow', 'husk', 'snarer'], 0, ['snow_hare', 'ice_fisher', 'snow_owl', 'snow_hare'], ['snow_hare', 'fan_sister', 'snow_owl', 'rope_brother'], ['chime', 'snow_hare', 'fan_sister', 'chime']];
const HARD = [['drudge', 'spitter', 'ramhog', 'siltback'], ['furnace_hulk', 'riveter', 'slag_crawler', 'bellows'], ['root_ox', 'thornback', 'grain_crow', 'snarer'], 0, ['snow_brute', 'pick_brother', 'snow_owl', 'ice_fisher'], ['stone_saint', 'fan_sister', 'candle_keeper', 'rope_brother']];
export function fightSetup(t) {
  const n = room(t), L = LAYOUTS[n.fight[0]], D = DEPTHS[t.depth], foes = L.sets[n.fight[1]].slice(), s = (t.seed ^ (t.area * 977 + t.row * 131 + t.here * 17)) >>> 0;
  if (n.kind !== 'boss' && t.wins > 0) for (let i = 0; i < (D.flat ? 1 : GROW.late[grown(t)] - (n.kind === 'hard' && grown(t) > 0 ? 1 : 0) + (t.area === 4 ? 1 : 0)); i++) { const c = (s >> (5 + i * 2)) % 4, k = [0, 1, 2, 3].map(q => LATE[t.area][(c + q) % 4]).find(k => foes.filter(f => (typeof f === 'string' ? f : f[0]) === k).length < 2); foes.push([k || LATE[t.area][c], [3, 2, 4][i]]); }  /* never a third of the same kind */ if (n.kind === 'hard') foes.push([HARD[t.area][s % 4], 2], [HARD[t.area][(s >> 3) % 4], 3]); if (n.ambush) foes.push([HARD[t.area][s % 4], 2]);
  if (!t.wins) foes.length = 4;   // the first room is a gentle one
  if (vowed(t, 'teacher') && n.kind !== 'boss') foes.push([LATE[t.area][(s >> 9) % 4], 3]);
  if (t.flags.quiet) foes.pop(); const last = isLast(t); if (last && vowed(t, 'silver')) foes.splice(3, 0, ['snow_hare', 2]); if (last && (t.flags.millhands || t.flags.choir)) foes.pop(); if (kept(t, 'stop')) foes.forEach((f, i) => { if (typeof f !== 'string') foes[i] = [f[0], f[1] + 1]; });
  if (last && D.last) foes.length = Math.max(1, foes.length - D.last.fewer);
  const party = upright(t).map(d => { const l = loadout(d); return { k: d.k, skills: l.skills, mods: { ...l.mods, hp: 0, ...(kept(t, 'hush') && { light: true }), ...(last && vowed(t, 'rope') && { still: true }) }, hp: last && vowed(t, 'beacon') ? l.max : Math.min(d.hp, l.max), max: l.max, ref: t.party.indexOf(d) }; });
  const o = { flip: !!n.flip, foeHp: D.foeHp + (D.flat ? 0 : GROW.hp[grown(t)]), foePow: D.foePow + (D.flat ? 0 : GROW.pow[grown(t)]), bossHp: D.bossHp + (D.flat ? 0 : GROW.boss[grown(t)]) + (last && D.last ? D.last.hp : 0) + (t.flags.wokeRoot && L.id === 'heartwood' ? 0.2 : 0) - (t.flags.crackedMill && L.id === 'great_wheel' ? 0.15 : 0) + (vowed(t, 'bell') && L.id === 'high_organ' ? 0.2 : 0) - (t.flags.vaneKey && L.id === 'vane_roof' ? 0.25 : 0) }; const S = setUp(L, party, foes, s || 1, o); if (t.flags.dark) S.limit -= 3; if (S.grind && D.last) S.grind = D.last.grind; if (S.wind && vowed(t, 'shutters') && !S.wind.includes(-1)) S.wind = S.wind.flatMap(d => [d, -1]); S.block = (last && vowed(t, 'beacon') ? 2 : 0) + (kept(t, 'choir') ? 1 : 0); if (S.block) for (const u of S.units) if (u.side === 0) u.block = S.block; return S;
}
export function fightDone(t, B) {
  const n = room(t), g = GOALS[t.stage.goal], out = { won: B.over === 'won', goal: false, scrap: 0, gear: [], level: false }; t.fights++;
  for (const u of B.units) if (u.side === 0 && u.ref !== null) { const d = t.party[u.ref]; d.hp = u.hp; if (u.hp <= 0) { t.falls++; d.wound = Math.min(4, d.wound + 2); d.hp = 0; } }
  if (!out.won) { t.over = 'lost'; t.stage = null; return out; } delete t.flags.quiet; delete t.flags.dark;
  t.wins++; out.scrap = n.kind === 'hard' ? 7 : n.kind === 'boss' ? 8 : 4; if (kept(t, 'keep')) out.scrap += 2; if (g.met(B)) { out.goal = true; out.scrap += g.scrap; } if (n.kind === 'hard' || n.kind === 'boss') { out.gear = stock(t, 1); t.bag.push(...out.gear); } t.scrap += out.scrap;
  for (const d of t.party) { const m = maxHp(d); d.hp = Math.min(m, d.hp <= 0 ? Math.ceil(m * 0.25) : d.hp + 1 + (kept(t, 'play') ? 1 : 0)); }
  if (levelAt(t).includes(t.wins)) { out.level = true; t.points++; } t.stage = { kind: 'spoils', out };
  if (n.kind === 'boss') { t.log.push(`Beat ${KIND[LAYOUTS[n.fight[0]].sets[0][0]].name}.`); for (const d of t.party) d.hp = Math.min(maxHp(d), d.hp + Math.ceil(maxHp(d) * 0.3)); if (isLast(t)) t.stage = { kind: 'ending', out }; }
  return out;
}
// Leaving a room. After a boss the party goes down a level.
export function leave(t) { const n = room(t); if (t.stage?.kind === 'ending') return; t.stage = null; if (n?.kind === 'boss' && !isLast(t)) { t.area = t.short ? dungeon(t).last : t.area + 1; chart(t); } }
// A promise made on the way up. It is kept on the map until it comes due.
export function vow(t, k) { const s = t.stage; if (s?.kind !== 'vow' || s.done || !s.offer.includes(k) || (VOWS[k].need && !VOWS[k].need(t))) return false; VOWS[k].do(t); (t.vows ||= []).push(k); s.done = k; for (const d of t.party) d.hp = Math.max(1, Math.min(maxHp(d), d.hp)); return true; }
export const canLearn = d => t => d.learned.length < t.points;
export function learn(t, i, c) { const d = t.party[i]; if (d.learned.length >= t.points || d.learned.length >= 4 || (c !== 0 && c !== 1)) return false; const a = maxHp(d); d.learned.push(c); d.hp = Math.max(1, d.hp + maxHp(d) - a); return true; }
export function wear(t, i, g) { const d = t.party[i], b = t.bag.indexOf(g); if (b < 0 || d.gear.length >= 2) return false; t.bag.splice(b, 1); d.gear.push(g); d.hp = Math.min(maxHp(d), d.hp); return true; }   // gear makes room for health but never heals, or taking it off and on would
export function remove(t, i, g) { const d = t.party[i], b = d.gear.indexOf(g); if (b < 0) return false; d.gear.splice(b, 1); t.bag.push(g); d.hp = Math.max(1, Math.min(d.hp, maxHp(d))); return true; }
export function buy(t, g) { const s = t.stage; if (s?.kind !== 'trader') return false; if (g === 'salve') { if (t.scrap < 4) return false; t.scrap -= 4; t.salve++; return true; } const i = s.stock.indexOf(g); if (i < 0 || t.scrap < GEAR[g].price) return false; t.scrap -= GEAR[g].price; s.stock.splice(i, 1); t.bag.push(g); return true; }
export function sell(t, g) { const i = t.bag.indexOf(g); if (t.stage?.kind !== 'trader' || i < 0) return false; t.bag.splice(i, 1); t.scrap += Math.ceil(GEAR[g].price / 2); return true; }
export function useSalve(t, i) { const d = t.party[i]; if (!t.salve || d.hp >= maxHp(d)) return false; t.salve--; d.hp = Math.min(maxHp(d), d.hp + 6); return true; }
// Two things can be done at each camp
export function camp(t, what) { const s = t.stage; if (s?.kind !== 'camp' || s.left < 1) return false; if (what === 'rest') for (const d of t.party) d.hp = Math.min(maxHp(d), d.hp + Math.ceil(maxHp(d) * DEPTHS[t.depth].camp)); else if (what === 'mend') { for (const d of t.party) { d.hp += d.wound; d.wound = 0; } } else if (what === 'forage') t.scrap += 5; else if (what === 'scout') t.flags.quiet = true; else return false; s.left--; (s.did ||= []).push(what); return true; }
export function answer(t, i) { const s = t.stage; if (s?.kind !== 'event' || s.result) return false; const c = EVENTS[s.id].choices[i]; if (!c || (c.need && !c.need(t))) return false; s.result = c.do(t, n => roll(t, n), { stock: n => stock(t, n), pull: L => pull(t, L) }); s.picked = i; for (const d of t.party) d.hp = Math.max(1, Math.min(maxHp(d), d.hp)); return true; }
export const ENDINGS = {
  stop: { name: 'The Quiet', text: 'You drop the anchor pin into the great axle. The wheel groans, bites, and stops. For the first time in ninety years the hill is silent, and the town above sleeps through the night.' },
  keep: { name: 'New Hands', text: 'You take the Miller\'s coat from its peg. The wheel slows to a walk. Under your hands it grinds flour again, not stone, and the lamps in the town above burn all winter.' },
  free: { name: 'The Long Way Up', text: 'The millhands you freed pull the wheel apart plank by plank and build a stair from it. It takes until spring. You all walk out together.' },
  hush: { name: 'Still Air', text: 'You push in every stop, one by one. The last pipe sighs and the wind lies down. Snow starts to fall straight, for the first time anybody can remember.' },
  play: { name: 'A Gentler Tune', text: 'You sit down at the keys. It takes all night to find a tune the mountain likes. In the morning the valley flies kites.' },
  choir: { name: 'Forty Voices', text: 'The choir comes up the stair, still dripping, and stands round the organ. They breathe in together. After that it does not need the wind.' },
};
export const endings = t => t.dungeon === 'abbey' ? ['hush', 'play', ...(t.flags.choir ? ['choir'] : [])] : ['stop', 'keep', ...(t.flags.millhands ? ['free'] : [])];
export function finish(t, id) { if (t.stage?.kind !== 'ending' || !endings(t).includes(id)) return false; t.over = 'won'; t.ending = id; t.stage = null; return true; }
export const hurtAll = (t, n) => { for (const d of t.party) d.hp = Math.max(1, d.hp - n); };
