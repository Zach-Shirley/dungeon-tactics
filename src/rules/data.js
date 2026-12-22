// Everything that is data: ground, conditions, skills, delvers and creatures.
// Skill fields: range [min,max]; aim: enemy|ally|tile|empty|self|dir; area: one|line:n|cross|burst|cone|sweep; los; fx: list applied to each tile.
// fx: hit n, push n, pull n, give [condition, turns], ground kind, raise n, heal n, guard n, ready, leap, swap, throw, spawn kind, cleanse
const S = (id, name, text, range, aim, area, fx, o = {}) => [id, { id, name, text, range, aim, area, fx, cd: 0, los: aim !== 'self', ...o }];
export const SKILLS = Object.fromEntries([
  // Gatewarden
  S('shove', 'Shove', 'Hit for 2 and push 1.', [1, 1], 'enemy', 'one', { hit: 2, push: 1 }),
  S('ram', 'Ram', 'Charge up to 3 tiles in a line. Hit the first thing for 2 and push it 2.', [1, 3], 'dir', 'charge', { hit: 2, push: 2 }, { cd: 2 }),
  S('raise_shield', 'Shield Wall', 'You and neighbouring allies block the next 2 damage.', [0, 0], 'self', 'cross', { guard: 2 }, { cd: 2, side: 'ally' }),
  // Hookhand
  S('gaff', 'Gaff', 'Hit for 2 and pull 1 toward you.', [1, 2], 'enemy', 'one', { hit: 2, pull: 1 }),
  S('drag', 'Drag Line', 'Hit for 1 and pull anything 3 tiles toward you.', [2, 4], 'any', 'one', { hit: 1, pull: 3 }, { cd: 1 }),
  S('toss', 'Toss', 'Throw a neighbour, friend or foe, to an empty tile within 3. Foes take 2.', [1, 1], 'any', 'toss', { hit: 2 }, { cd: 2, reach: 3 }),
  // Lampwright
  S('torch', 'Torch', 'Hit for 2 with fire and set the ground alight.', [1, 1], 'enemy', 'one', { hit: 2, ground: 'fire' }, { el: 'fire' }),
  S('oil_flask', 'Oil Flask', 'Cover a cross of ground in oil. Oily ground burns fast.', [1, 4], 'tile', 'cross', { ground: 'oil' }, { cd: 1, arc: true }),
  S('flare', 'Flare', 'Fire bolt for 2. Sets the target tile alight.', [2, 5], 'any', 'one', { hit: 2, ground: 'fire' }, { cd: 1, el: 'fire' }),
  // Rainmaker
  S('sluice', 'Sluice', 'A jet along a line of 3: push everything 1 and leave water.', [1, 1], 'dir', 'line:3', { hit: 1, push: 1, ground: 'water' }, { el: 'water' }),
  S('cold_breath', 'Cold Breath', 'Freeze a cone. Hit for 1; wet targets and those in water freeze solid.', [1, 1], 'dir', 'cone', { hit: 1 }, { cd: 2, el: 'cold' }),
  S('cloudburst', 'Cloudburst', 'Flood a wide patch and put out fires.', [1, 4], 'tile', 'burst', { ground: 'water' }, { cd: 2, arc: true, el: 'water' }),
  // Sparksmith
  S('jolt', 'Jolt', 'Shock for 2. Runs through water to everything standing in it.', [1, 3], 'enemy', 'one', { hit: 2 }, { el: 'shock' }),
  S('coil', 'Set Coil', 'Place a coil. It repeats every shock you make to everything next to it for 2.', [1, 3], 'empty', 'one', { spawn: 'coil' }, { cd: 3, arc: true }),
  S('overload', 'Overload', 'Shock everything around a tile for 2 and stun wet targets.', [1, 3], 'tile', 'cross', { hit: 2, stunWet: 1 }, { cd: 3, el: 'shock', arc: true }),
  // Groundbreaker
  S('maul', 'Maul', 'Hit for 3. No push.', [1, 1], 'enemy', 'one', { hit: 3 }),
  S('raise', 'Raise Ground', 'Lift a tile 2 levels, along with whoever is on it.', [1, 4], 'tile', 'one', { raise: 2 }, { cd: 1, arc: true }),
  S('sinkhole', 'Sinkhole', 'Drop a cross of ground 1 level. Hit for 1. Ground already at the bottom becomes a pit if empty.', [1, 3], 'tile', 'cross', { hit: 1, raise: -1 }, { cd: 3, arc: true }),
  // Knifedancer
  S('slash', 'Slash', 'Hit for 2, or 4 if you are higher.', [1, 1], 'enemy', 'one', { hit: 2, high: 2 }),
  S('vault', 'Vault', 'Leap to an empty tile within 3, over anything. Neighbours where you land take 1.', [1, 3], 'empty', 'leap', { hit: 1 }, { cd: 1, arc: true }),
  S('mark', 'Mark', 'Throw a knife for 1. The target takes 2 more from the next hit.', [1, 4], 'enemy', 'one', { hit: 1, give: ['marked', 2] }, { cd: 1 }),
  // Bellringer
  S('toll', 'Toll', 'Ring for 1 in a cross around you and push everything 1.', [0, 0], 'self', 'ring', { hit: 1, push: 1 }, { side: 'foe' }),
  S('mend', 'Mend', 'Heal an ally for 4 and clear their conditions.', [0, 3], 'ally', 'one', { heal: 4, cleanse: 1 }, { cd: 2, arc: true }),
  S('second_wind', 'Encore Bell', 'Another delver may move and act again this turn.', [1, 3], 'ally', 'one', { ready: 1 }, { cd: 4, arc: true }),
  // Creatures
  S('gnaw', 'Gnaw', 'Bites a neighbour for 2.', [1, 1], 'enemy', 'one', { hit: 2 }),
  S('spit', 'Spit', 'Spits along a straight line at the first thing in the way for 3.', [1, 6], 'dir', 'bolt', { hit: 3 }),
  S('ladle', 'Hammer Swing', 'Hits the tile in front and both sides for 4 and pushes 1.', [1, 1], 'dir', 'sweep', { hit: 4, push: 1 }),
  S('soak', 'Soak', 'Lobs water on a cross and hits for 2.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'water' }, { arc: true, el: 'water' }),
  S('oil_lob', 'Oil Lob', 'Lobs oil on a cross and hits for 2.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'oil' }, { arc: true }),
  S('spark_lob', 'Ember Lob', 'Lobs fire at a cross for 2.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'fire' }, { arc: true, el: 'fire' }),
  S('charge', 'Bull Rush', 'Charges up to 4 tiles in a line, hits for 3 and pushes 2.', [1, 4], 'dir', 'charge', { hit: 3, push: 2 }),
  S('patch', 'Patch Up', 'Heals a friend for 3.', [1, 3], 'ally', 'one', { heal: 3 }, { arc: true }),
]);

const C = (id, name, hp, move, climb, color, skills, line) => [id, { id, name, hp, move, climb, color, skills, line }];
export const CLASSES = Object.fromEntries([
  C('gatewarden', 'Gatewarden', 12, 3, 1, '#d9a441', ['shove', 'ram', 'raise_shield'], 'Holds the line and moves everyone else off it.'),
  C('hookhand', 'Hookhand', 10, 3, 1, '#4fb3a4', ['gaff', 'drag', 'toss'], 'Puts things where they should not be.'),
  C('lampwright', 'Lampwright', 8, 3, 1, '#ef7440', ['torch', 'oil_flask', 'flare'], 'Pours the oil, then lights it.'),
  C('rainmaker', 'Rainmaker', 8, 3, 1, '#5b9be6', ['sluice', 'cold_breath', 'cloudburst'], 'Floods the floor, then freezes it.'),
  C('sparksmith', 'Sparksmith', 8, 3, 1, '#c9b4ff', ['jolt', 'coil', 'overload'], 'One shock, many targets.'),
  C('groundbreaker', 'Groundbreaker', 11, 3, 2, '#b98a63', ['maul', 'raise', 'sinkhole'], 'Rearranges the room.'),
  C('knifedancer', 'Knifedancer', 8, 4, 2, '#e05a78', ['slash', 'vault', 'mark'], 'Strikes from above.'),
  C('bellringer', 'Bellringer', 9, 3, 1, '#a6cf6b', ['toll', 'mend', 'second_wind'], 'Keeps the party moving.'),
]);

const F = (id, name, hp, move, climb, color, skill, mind, o = {}) => [id, { id, name, hp, move, climb, color, skills: [skill], mind, foe: true, ...o }];
export const FOES = Object.fromEntries([
  F('cellar_rat', 'Cellar Rat', 3, 4, 1, '#8d8a86', 'gnaw', 'rush', { snap: 1 }),
  F('spitter', 'Pipe Spitter', 4, 2, 1, '#79a65a', 'spit', 'line'),
  F('drudge', 'Drudge', 7, 2, 1, '#a7765a', 'ladle', 'rush', { heavy: true }),
  F('ladler', 'Ladler', 5, 2, 1, '#5f8fb0', 'soak', 'far'),
  F('oiler', 'Oiler', 5, 2, 1, '#7a6a3a', 'oil_lob', 'far'),
  F('stoker', 'Stoker', 5, 2, 1, '#d0593a', 'spark_lob', 'far', { fireproof: true }),
  F('ramhog', 'Ram Hog', 6, 3, 1, '#9b6f7f', 'charge', 'line'),
  F('patcher', 'Patcher', 5, 3, 1, '#b7b08a', 'patch', 'support'),
]);
export const PROPS = {
  crate: { id: 'crate', name: 'Crate', hp: 2, prop: true, color: '#a0703f' },
  keg: { id: 'keg', name: 'Powder Keg', hp: 1, prop: true, color: '#c04a35', bursts: 3 },
  coil: { id: 'coil', name: 'Coil', hp: 2, prop: true, color: '#c9b4ff' },
};
export const KIND = { ...CLASSES, ...FOES, ...PROPS };
export const GROUND = { floor: 0, wall: 1, pit: 2, water: 3, oil: 4, ice: 5, bramble: 6, lava: 7 };
export const GROUND_NAME = ['Stone', 'Wall', 'Pit', 'Water', 'Oil', 'Ice', 'Brambles', 'Molten metal'];
export const CONDITION = { burning: 'Burning: 1 damage each round.', wet: 'Wet: cold freezes it, shock spreads.', frozen: 'Frozen: cannot act. The next hit breaks it free for 1 extra.', marked: 'Marked: the next hit deals 2 more.', stunned: 'Stunned: loses its action.', rooted: 'Rooted: cannot move.' };
