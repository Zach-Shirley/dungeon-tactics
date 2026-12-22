// Hand-made boards and who waits on them. Boards are mirrored at random so a repeat never looks quite the same.
// Ground: . stone  # wall  (space) pit  ~ water  o oil  i ice  b bramble  l molten metal  > < ^ v moving belts
// On the ground: P party start, c crate, k powder keg, 1-9 enemy places. z holds heights 0 to 3.
import { GROUND as T, KIND } from './data.js';
const CH = { '.': T.floor, '#': T.wall, ' ': T.pit, '~': T.water, o: T.oil, i: T.ice, b: T.bramble, l: T.lava, '>': T.east, v: T.south, '<': T.west, '^': T.north };
const B = (id, area, name, g, z, sets, o = {}) => [id, { id, area, name, g, z, sets, ...o }];
// sets: each is one encounter. A pair like ['ramhog', 3] arrives in round 3.
export const LAYOUTS = Object.fromEntries([
  B('sluice_hall', 0, 'Sluice Hall', ['##.1..2.##', '#..~~~~..#', '..c~~~~.3.', '.5.~..~k..', '...~..~...', '.k.~~~~.4.', '......~...', '#PP...~..#', '##PP..  ##'], ['0011111100', '0110000110', '0110000111', '0110110111', '0010110110', '0000000110', '0000000000', '0000000000', '0000000000'],
    [['spitter', 'ladler', 'cellar_rat', 'drudge', 'cellar_rat', ['cellar_rat', 2]], ['spitter', 'cable_eel', 'cable_eel', 'ladler', 'cellar_rat', ['drudge', 2]]]),
  B('wheel_pit', 0, 'Wheel Pit', ['#...12...#', '..~....~..', '.~ .  . ~.', '.3 .## .4.', '.c .## .k.', '.~ .  . ~.', '..~5..6~..', '#..PPPP..#'], ['0011111100', '0101111010', '1001001001', '1001001001', '1000000001', '1000000001', '0100000010', '0000000000'],
    [['spitter', 'patcher', 'ramhog', 'drudge', 'cellar_rat'], ['dredger', 'patcher', 'siltback', 'cellar_rat', 'cellar_rat']]),
  B('cistern_steps', 0, 'Cistern Steps', ['1.2.33.4..', '..........', '...~~~~...', 'k..~~~~..k', '...    ...', '.5.    .6.', '....bb....', '..PPbb....', '..PP......'], ['3333333333', '2222222222', '1110000111', '1110000111', '1110000111', '1110000111', '0000000000', '0000000000', '0000000000'],
    [['spitter', 'drudge', 'ladler', 'spitter', 'cellar_rat', ['cellar_rat', 2], ['cellar_rat', 2]], ['ramhog', 'ladler', 'dredger', 'ramhog', 'cable_eel', ['patcher', 2]]]),
  B('drain_crossing', 0, 'Drain Crossing', ['..1....2..', '.c......3.', '~~~~..~~~~', '~~~~..~~~~', '   ....   ', '...5..6...', '.k......4.', '...PP.....', '...PP...b.'], ['1111111111', '1111111111', '0000110000', '0000110000', '0000110000', '0000000000', '0000000000', '0000000000', '0000000000'],
    [['ladler', 'spitter', 'siltback', 'ramhog', 'cellar_rat'], ['cable_eel', 'cable_eel', 'spitter', 'drudge', 'drudge', ['spitter', 2]]]),
  B('silt_store', 0, 'Silt Store', ['#..1.2...#', '...##.....', '.3.##.~~4.', '..cc..~~..', '......~~..', ' ..k.....5', ' ......b..', ' .PP...bb.', '..PP..6...'], ['0222211110', '1220011100', '1110011000', '1110011000', '0000000000', '0000000000', '0000000000', '0000000000', '0000000000'],
    [['spitter', 'siltback', 'drudge', 'cable_eel', 'cellar_rat', 'cellar_rat'], ['dredger', 'ladler', 'ramhog', 'patcher', 'siltback', ['cellar_rat', 2]]]),
  B('broken_floor', 1, 'Broken Floor', ['..1....2..', '.oo.  ...#', '.ook  .3..', '...   ....', 'c...  .oo.', '.....cook.', '.4...ooo..', '..PP...5..', '.PP......#'], ['2221111222', '2110001110', '1100001100', '1100001100', '1100000000', '0000000000', '0000000011', '0000000011', '0000000000'],
    [['stoker', 'oiler', 'riveter', 'slag_crawler', 'clinker', ['clinker', 2], ['bellows', 2]], ['riveter', 'foreman', 'slag_crawler', 'furnace_hulk', 'clinker', ['ramhog', 2]]]),
  B('belt_line', 1, 'Belt Line', ['1...2...3.', '>>>>>>>>>v', '^.......kv', '^.4.##...v', '^...##.5.v', '^........v', '^<<<<<<<<<', '..PP..PP..'], ['2222222222', '1111111111', '1000000001', '1000000001', '1000000001', '1000000001', '0000000000', '0000000000'],
    [['riveter', 'bellows', 'stoker', 'furnace_hulk', 'clinker', ['clinker', 2]], ['riveter', 'foreman', 'bellows', 'furnace_hulk', 'slag_crawler', ['riveter', 2]]]),
  B('casting_floor', 1, 'Casting Floor', ['#.1.ll.2.#', '....ll....', '.3..ll..4.', '....ll....', '..k....k..', '...o..o...', 'll..oo..ll', 'll.5..6.ll', '...PPPP...'], ['0222002220', '1220002211', '1110000111', '1110000111', '0000000000', '0000000000', '0000000000', '0000000000', '0000000000'],
    [['stoker', 'riveter', 'bellows', 'drudge', 'clinker', 'clinker', ['slag_crawler', 2]], ['oiler', 'stoker', 'slag_crawler', 'slag_crawler', 'clinker', ['furnace_hulk', 2]]]),
  B('coal_chute', 1, 'Coal Chute', ['12.vv.34..', '...vv.....', '...vv..##.', '.k.vv..##.', '...vv.....', '5..vv..o.6', '...vv..oo.', '  .vv. ...', '  PPPP ...'], ['3331133322', '3331133322', '2221122222', '2221122222', '1111111111', '1111111111', '0000000000', '0000000000', '0000000000'],
    [['riveter', 'foreman', 'oiler', 'stoker', 'slag_crawler', ['clinker', 2], ['clinker', 2]], ['ramhog', 'ramhog', 'riveter', 'patcher', 'slag_crawler', 'clinker', ['riveter', 2]]]),
  B('press_room', 1, 'Press Room', ['..1.  .2..', '....  ....', '.##....##.', '.##.k..##.', '3...oo...4', '....oo....', ' ..5..6.. ', '  PP..PP  '], ['1111001111', '1111001111', '1001111001', '1001111001', '2211111122', '1100000011', '0000000000', '0000000000'],
    [['furnace_hulk', 'stoker', 'foreman', 'riveter', 'clinker'], ['bellows', 'bellows', 'slag_crawler', 'slag_crawler', 'clinker', 'clinker', ['oiler', 2]]]),
  B('threshing_floor', 2, 'Threshing Floor', ['b..1..2..b', '.bb....bb.', '...cccc...', '.3......4.', '....bb....', '.5..bb..6.', '..........', 'b.PPPP...b'], ['2222222222', '2111111112', '1111111111', '1100000011', '1100000011', '0000000000', '0000000000', '0000000000'],
    [['spore_cap', 'snarer', 'husk', 'thornback', 'weevil', 'weevil'], ['sower', 'threader', 'thornback', 'grain_crow', 'grain_crow', ['weevil', 2]]]),
  B('hanging_silos', 2, 'Hanging Silos', ['.1.  .2.  ', '... c... .', '...  ...3.', ' .    .  .', ' ...4.... ', ' .    .  .', '...  .5...', '.6.  ....b', '..PPPP..bb'], ['3330022200', '3330022203', '3330022203', '0200001003', '0211111110', '0100001001', '1110011111', '1110000000', '0000000000'],
    [['threader', 'spore_cap', 'snarer', 'husk', 'weevil', 'grain_crow'], ['grain_crow', 'grain_crow', 'threader', 'thornback', 'weevil', 'weevil', ['husk', 2]]]),
  B('root_tunnel', 2, 'Root Tunnel', ['##1....2##', '#..bb....#', '...bb..3..', '~~......~~', '~~~.4..~~~', '~~......~~', '...bb..5..', '#..bb.6..#', '##.PPPP.##'], ['0022222200', '0222222220', '1111111111', '0011111100', '0001111000', '0011111100', '1111111111', '0000000000', '0000000000'],
    [['snarer', 'sower', 'thornback', 'husk', 'grain_crow', ['weevil', 2], ['weevil', 2]], ['root_ox', 'spore_cap', 'husk', 'thornback', 'weevil']]),
  B('grain_lift', 2, 'Grain Lift', ['1..^^..2..', '...^^.....', '.3.^^.4.k.', '...^^.....', '>>>^^<<<<<', '..........', '.5..cc..6.', '...PPPP...'], ['2221122222', '2221122222', '1111111111', '1111111111', '0000000000', '0000000000', '0000000000', '0000000000'],
    [['threader', 'spore_cap', 'root_ox', 'snarer', 'husk', 'weevil', ['weevil', 2]], ['snarer', 'grain_crow', 'husk', 'husk', 'thornback', ['grain_crow', 2]]]),
  B('seed_vault', 2, 'Seed Vault', ['.1..##..2.', '....##....', '.bb.3...b.', '  ..  ..  ', '  ..  ..  ', '.4......5.', '...b..b...', '.6.PPPP...'], ['2222002222', '2222002222', '1111111111', '0011001100', '0011001100', '1111111111', '0000000000', '0000000000'],
    [['spore_cap', 'threader', 'root_ox', 'thornback', 'husk', ['grain_crow', 2]], ['sower', 'snarer', 'thornback', 'grain_crow', 'grain_crow', 'weevil']]),
  // Boss boards
  B('gate_house', 0, 'The Gate House', ['##..1...##', '#~~~..~~~#', '.~~~..~~~.', '2...cc...3', '..........', '  ..~~..  ', '  ..~~..  ', '....PP....', 'k...PP...k'], ['0022222200', '0000220000', '1000110001', '1111111111', '1110000111', '0011001100', '0011001100', '0000000000', '0000000000'], [['sluicemaster', 'drudge', 'spitter', ['cable_eel', 2], ['cable_eel', 4]]], { boss: true }),
  B('crucible', 1, 'The Crucible', ['ll..1...ll', 'l........l', '..2....3..', '...k..k...', '>>>>..<<<<', '....oo....', '..#.oo.#..', '..........', 'l..PPPP..l'], ['0022222200', '0222222220', '1111111111', '1111111111', '0000000000', '0000000000', '0000000000', '0000000000', '0000000000'], [['furnace_mother', 'riveter', 'bellows', ['slag_crawler', 3]]], { boss: true }),
  B('heartwood', 2, 'Heartwood', ['b...1....b', '..2....3..', '.bb....bb.', '...    ...', '...    ...', '..b....b..', '..........', 'k..PPPP..k'], ['2233333322', '2222222222', '1111111111', '1110000111', '1110000111', '0000000000', '0000000000', '0000000000'], [['old_root', 'snarer', 'thornback', ['grain_crow', 2], ['grain_crow', 4]]], { boss: true }),
  B('great_wheel', 3, 'The Great Wheel', ['2...1...3', '.........', '..^...v..', '. ^...v .', '...k.k...', '. ^...v .', '..^...v..', '.........', '..PP.PP..'], ['222333222', '222222222', '111111111', '101111101', '111111111', '101111101', '111111111', '000000000', '000000000'], [['miller', 'wheel_guard', 'gearling', ['gearling', 3], ['wheel_guard', 5]]], { boss: true, grind: 3 }),
]);
export function readLayout(L, flip = false) {
  const row = s => flip ? [...s].reverse().map(c => c === '>' ? '<' : c === '<' ? '>' : c).join('') : s; const G = L.g.map(row), Z = L.z.map(row), h = G.length, w = G[0].length, g = [], z = [], party = [], slots = [], props = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = G[y][x]; z.push(+Z[y][x] || 0); g.push(CH[c] ?? T.floor); if (c === 'P') party.push([x, y]); if (c === 'c') props.push({ k: 'crate', x, y, side: 2 }); if (c === 'k') props.push({ k: 'keg', x, y, side: 2 }); if (c >= '1' && c <= '9') slots[c - 1] = [x, y]; }
  return { w, h, g, z, party, slots: slots.filter(Boolean), props, name: L.name };
}
export function setUp(layout, party, foes, seed = 1, o = {}) {
  const m = readLayout(layout, o.flip), at = i => m.slots[i % m.slots.length], mods = k => ({ hp: KIND[k].boss ? Math.round(KIND[k].hp * (o.bossHp || 0)) : o.foeHp || 0, pow: o.foePow || 0 });
  return { ...m, seed, grind: layout.grind || 0, limit: layout.boss ? 12 : 9, units: [...party.map((p, i) => ({ ...(typeof p === 'string' ? { k: p } : p), side: 0, x: m.party[i][0], y: m.party[i][1] })), ...foes.map((k, i) => ({ k, side: 1, x: at(i)[0], y: at(i)[1], dir: 1, mods: typeof k === 'string' ? mods(k) : 0 })).filter(q => typeof q.k === 'string'), ...m.props],
    waves: foes.map((k, i) => ({ k, i })).filter(q => typeof q.k !== 'string').map(({ k, i }) => ({ k: k[0], round: k[1], x: at(i)[0], y: at(i)[1], mods: mods(k[0]) })) };
}
