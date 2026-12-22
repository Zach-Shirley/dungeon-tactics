// Hand-made fight layouts. Ground letters: . stone  # wall  (space) pit  ~ water  o oil  i ice  b bramble  l molten metal
// Marks on the ground: P party start, c crate, k powder keg, 1-9 enemy slots.
import { GROUND as T } from './data.js';
const CH = { '.': T.floor, '#': T.wall, ' ': T.pit, '~': T.water, o: T.oil, i: T.ice, b: T.bramble, l: T.lava };
export const LAYOUTS = {
  sluice_hall: { name: 'Sluice Hall', area: 0, g: ['##.1..2.##', '#..~~~~..#', '..c~~~~.3.', '.1.~..~k..', '...~..~...', '.k.~~~~.4.', '......~...', '#PP...~..#', '##PP..  ##'], z: ['0011111100', '0110000110', '0110000111', '0110110111', '0010110110', '0000000110', '0000000000', '0000000000', '0000000000'] },
  broken_floor: { name: 'Broken Floor', area: 0, g: ['..1....2..', '.oo.  ...#', '.ook  .3..', '...   ....', 'c...  .oo.', '.....cook.', '.4...ooo..', '..PP...5..', '.PP......#'], z: ['2221111222', '2110001110', '1100001100', '1100001100', '1100000000', '0000000000', '0000000011', '0000000011', '0000000000'] },
  wheel_pit: { name: 'Wheel Pit', area: 0, g: ['#...12...#', '..~~..~~..', '.~~    ~~.', '.3~ ## ~4.', '.c~ ## ~k.', '.~~    ~~.', '..~~..~~..', '#..PPPP..#'], z: ['0022222200', '0100220010', '1000000001', '1000000001', '1000000001', '1000000001', '0100000010', '0000000000'] },
};
export function readLayout(L) {
  const h = L.g.length, w = L.g[0].length, g = [], z = [], party = [], slots = [], props = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = L.g[y][x]; z.push(+L.z[y][x] || 0); g.push(CH[c] ?? T.floor); if (c === 'P') party.push([x, y]); if (c === 'c') props.push({ k: 'crate', x, y, side: 2 }); if (c === 'k') props.push({ k: 'keg', x, y, side: 2 }); if (c >= '1' && c <= '9') slots.push([x, y]); }
  return { w, h, g, z, party, slots, props, name: L.name };
}
// foes: list of kinds; an entry like ['ramhog', 3] arrives in round 3.
export function setUp(layout, party, foes, seed = 1) {
  const m = readLayout(layout); return { ...m, seed, units: [...party.map((p, i) => ({ ...(typeof p === 'string' ? { k: p } : p), side: 0, x: m.party[i][0], y: m.party[i][1] })), ...foes.map((k, i) => ({ k, side: 1, x: m.slots[i % m.slots.length][0], y: m.slots[i % m.slots.length][1], dir: 1 })).filter(q => typeof q.k === 'string'), ...m.props],
    waves: foes.map((k, i) => ({ k, i })).filter(q => typeof q.k !== 'string').map(({ k, i }) => ({ k: k[0], round: k[1], x: m.slots[i % m.slots.length][0], y: m.slots[i % m.slots.length][1] })) };
}
