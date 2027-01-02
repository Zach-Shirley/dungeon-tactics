// Everything that is data: ground, conditions, skills, delvers and creatures.
// Skill fields: range [min,max]; aim: enemy|ally|tile|empty|self|dir; area: one|line:n|cross|burst|cone|sweep; los; fx: list applied to each tile.
// fx: hit n, push n, pull n, give [condition, turns], ground kind, raise n, heal n, guard n, ready, leap, swap, throw, spawn kind, cleanse
const S = (id, name, text, range, aim, area, fx, o = {}) => [id, { id, name, text, range, aim, area, fx, cd: 0, los: aim !== 'self', ...o }];
export const SKILLS = Object.fromEntries([
  // Gatewarden
  S('shove', 'Shove', 'Hit for 2 and push 2.', [1, 1], 'enemy', 'one', { hit: 2, push: 2 }),
  S('ram', 'Ram', 'Charge up to 3 tiles in a line. Hit the first thing for 2 and push it 2.', [1, 3], 'dir', 'charge', { hit: 2, push: 2 }, { cd: 2 }),
  S('raise_shield', 'Shield Wall', 'You and neighbouring allies block the next 2 damage.', [0, 0], 'self', 'cross', { guard: 2 }, { cd: 1, side: 'ally' }),
  // Hookhand
  S('gaff', 'Gaff', 'Hit for 2 and pull 1 toward you.', [1, 2], 'enemy', 'one', { hit: 2, pull: 1 }),
  S('drag', 'Drag Line', 'Hit for 1 and pull anything 3 tiles toward you.', [2, 4], 'any', 'one', { hit: 1, pull: 3 }, { cd: 1 }),
  S('toss', 'Toss', 'Throw a neighbour, friend or foe, to an empty tile within 3. Foes take 2.', [1, 1], 'any', 'toss', { hit: 2 }, { cd: 2, reach: 3 }),
  // Lampwright
  S('torch', 'Torch', 'Hit for 2 with fire and set the ground alight.', [1, 1], 'enemy', 'one', { hit: 2, ground: 'fire' }, { el: 'fire' }),
  S('oil_flask', 'Oil Flask', 'Cover a cross of ground in oil. Oily ground burns fast.', [1, 4], 'tile', 'cross', { ground: 'oil' }, { cd: 1, arc: true }),
  S('flare', 'Flare', 'Fire bolt for 2. Sets the target tile alight.', [2, 5], 'any', 'one', { hit: 2, ground: 'fire' }, { cd: 1, el: 'fire' }),
  // Rainmaker
  S('sluice', 'Sluice', 'A jet along a line of 3: hit for 1, push 1 and leave water.', [1, 1], 'dir', 'line:3', { hit: 1, push: 1, ground: 'water' }, { el: 'water' }),
  S('cold_breath', 'Cold Breath', 'Freeze a cone. Hit for 2; wet targets and those in water freeze solid.', [1, 1], 'dir', 'cone', { hit: 2 }, { cd: 2, el: 'cold' }),
  S('cloudburst', 'Cloudburst', 'Flood a wide patch and put out fires.', [1, 4], 'tile', 'burst', { ground: 'water' }, { cd: 2, arc: true, el: 'water' }),
  // Sparksmith
  S('jolt', 'Jolt', 'Shock for 2. Runs through water to everything standing in it, friends included.', [1, 3], 'enemy', 'one', { hit: 2 }, { el: 'shock' }),
  S('coil', 'Set Coil', 'Place a coil. It repeats every shock you make to everything next to it for 2.', [1, 3], 'empty', 'one', { spawn: 'coil' }, { cd: 3, arc: true }),
  S('overload', 'Overload', 'Shock everything around a tile for 2 and stun wet targets. Runs through water, friends included.', [1, 3], 'tile', 'cross', { hit: 2, stunWet: 1 }, { cd: 3, el: 'shock', arc: true }),
  // Groundbreaker
  S('maul', 'Maul', 'Hit for 3. No push.', [1, 1], 'enemy', 'one', { hit: 3 }),
  S('raise', 'Raise Ground', 'Lift a tile 2 levels, along with whoever is on it.', [1, 4], 'tile', 'one', { raise: 2 }, { cd: 1, arc: true }),
  S('sinkhole', 'Sinkhole', 'Drop a cross of ground 1 level. Hit for 1. Ground already at the bottom becomes a pit if empty.', [1, 3], 'tile', 'cross', { hit: 1, raise: -1 }, { cd: 3, arc: true }),
  // Knifedancer
  S('slash', 'Slash', 'Hit for 2, or 4 if you are higher.', [1, 1], 'enemy', 'one', { hit: 2, high: 2 }),
  S('vault', 'Vault', 'Leap to an empty tile within 3, over anything. Neighbours where you land take 1.', [1, 3], 'empty', 'leap', { hit: 1 }, { cd: 1, arc: true }),
  S('mark', 'Mark', 'Throw a knife for 1. The target takes 2 more from the next hit.', [1, 4], 'enemy', 'one', { hit: 1, give: ['marked', 2] }, { cd: 1 }),
  // Bellringer
  S('toll', 'Toll', 'Ring for 2 at every neighbour and push them 1.', [0, 0], 'self', 'ring', { hit: 2, push: 1 }, { side: 'foe' }),
  S('mend', 'Mend', 'Heal an ally for 4 and clear their conditions.', [0, 3], 'ally', 'one', { heal: 4, cleanse: 1 }, { cd: 2, arc: true }),
  S('second_wind', 'Encore Bell', 'Another delver may move and act again this turn.', [1, 3], 'ally', 'one', { ready: 1 }, { cd: 3, arc: true }),
  // Creatures
  S('gnaw', 'Gnaw', 'Bites a neighbour for 2.', [1, 1], 'enemy', 'one', { hit: 2 }),
  S('spit', 'Spit', 'Spits at one delver in clear sight for 2.', [1, 5], 'enemy', 'one', { hit: 2 }),
  S('ladle', 'Hammer Swing', 'Hits the tile in front and both sides for 4 and pushes 1.', [1, 1], 'dir', 'sweep', { hit: 4, push: 1 }),
  S('soak', 'Soak', 'Lobs water on a cross and hits for 2.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'water' }, { arc: true, el: 'water' }),
  S('oil_lob', 'Oil Lob', 'Lobs oil on a cross and hits for 2.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'oil' }, { arc: true }),
  S('spark_lob', 'Ember Lob', 'Lobs fire at a cross for 2.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'fire' }, { arc: true, el: 'fire' }),
  S('charge', 'Bull Rush', 'Charges up to 4 tiles in a line, hits for 3 and pushes 2.', [1, 4], 'dir', 'charge', { hit: 3, push: 2 }),
  S('patch', 'Patch Up', 'Heals a friend for 3.', [1, 3], 'ally', 'one', { heal: 3 }, { arc: true }),
  S('shock_bite', 'Shock Bite', 'Shocks a neighbour for 2. Runs through water.', [1, 1], 'enemy', 'one', { hit: 2 }, { el: 'shock' }),
  S('dredge', 'Dredge', 'Hits along a straight line for 2 and pulls 2.', [1, 4], 'dir', 'bolt', { hit: 2, pull: 2 }),
  S('claw', 'Heavy Claw', 'Hits a neighbour for 3.', [1, 1], 'enemy', 'one', { hit: 3 }),
  S('gust', 'Gust', 'Blows a line of 3: 1 damage and pushes 2.', [1, 1], 'dir', 'line:3', { hit: 1, push: 2 }),
  S('rivet', 'Rivet Shot', 'Shoots a straight line for 2. The first thing hit is rooted.', [1, 7], 'dir', 'bolt', { hit: 2, give: ['rooted', 1] }),
  S('drive', 'Drive On', 'A friend does 1 more with its next attack.', [1, 3], 'ally', 'one', { drive: 1 }, { arc: true }),
  S('pour', 'Pour Slag', 'Sets a line of 3 alight for 2.', [1, 1], 'dir', 'line:3', { hit: 2, ground: 'fire' }, { el: 'fire' }),
  S('smash', 'Furnace Smash', 'Hits everything around it for 3 and pushes 1.', [0, 0], 'self', 'ring', { hit: 3, push: 1 }),
  S('spores', 'Spores', 'Lobs a cross: 1 damage and rooted.', [2, 4], 'tile', 'cross', { hit: 1, give: ['rooted', 1] }, { arc: true }),
  S('thread', 'Sticky Thread', 'A line of 5 for 1. Pulls the first thing 3.', [1, 5], 'dir', 'bolt', { hit: 1, pull: 3 }),
  S('sow', 'Sow', 'Grows a weevil on an empty tile. Stand there to stop it.', [1, 2], 'empty', 'one', { spawn: 'weevil' }, { arc: true, cd: 1 }),
  S('peck', 'Dive', 'Pecks a neighbour for 2.', [1, 1], 'enemy', 'one', { hit: 2 }),
  S('gore', 'Gore', 'Charges up to 5 tiles, hits for 4 and pushes 3.', [1, 5], 'dir', 'charge', { hit: 4, push: 3 }),
  S('snare', 'Snare Root', 'Roots grip a tile: 2 damage and rooted.', [1, 4], 'enemy', 'one', { hit: 2, give: ['rooted', 1] }, { arc: true }),
  S('lash', 'Cog Lash', 'Hits a line of 2 for 3.', [1, 1], 'dir', 'line:2', { hit: 3 }),
  // Bosses
  S('floodgate', 'Open the Gate', 'A wave down a line of 6: 2 damage, pushes 3, leaves water.', [1, 1], 'dir', 'line:6', { hit: 2, push: 3, ground: 'water' }, { el: 'water' }),
  S('anchor_drop', 'Anchor Drop', 'Lobs an anchor at a cross for 3.', [2, 5], 'tile', 'cross', { hit: 3 }, { arc: true }),
  S('call_rats', 'Whistle', 'Calls a cellar rat. Stand on its tile to stop it.', [1, 3], 'empty', 'one', { spawn: 'cellar_rat' }, { arc: true, cd: 1 }),
  S('fire_rain', 'Fire Rain', 'Drops fire on a wide patch for 2.', [2, 5], 'tile', 'burst', { hit: 2, ground: 'fire' }, { arc: true, el: 'fire' }),
  S('stoke', 'Stoke', 'Shapes a clinker out of slag.', [1, 2], 'empty', 'one', { spawn: 'clinker' }, { arc: true, cd: 1 }),
  S('tongs', 'Tongs', 'Hits along a line of 5 for 2 and pulls 4.', [1, 5], 'dir', 'bolt', { hit: 2, pull: 4 }),
  S('burrow', 'Root Burst', 'Roots burst up in a wide patch: 2 damage and rooted.', [1, 5], 'tile', 'burst', { hit: 2, give: ['rooted', 1] }, { arc: true, cd: 1 }),
  S('fling', 'Fling', 'Hits the tile in front and both sides for 3 and pushes 3.', [1, 1], 'dir', 'sweep', { hit: 3, push: 3 }),
  S('raise_husk', 'Shake Loose', 'Drops a husk nearby.', [1, 3], 'empty', 'one', { spawn: 'husk' }, { arc: true, cd: 2 }),
  S('millstone', 'Millstone', 'Rolls up to 6 tiles in a line, hits for 4 and pushes 2.', [1, 6], 'dir', 'charge', { hit: 4, push: 2 }),
  S('grindstone', 'Grindstone', 'Hits everything around it for 3.', [0, 0], 'self', 'ring', { hit: 3 }),
  S('call_guard', 'Turn the Key', 'Winds up a gearling. Stand on its tile to stop it.', [1, 3], 'empty', 'one', { spawn: 'gearling' }, { arc: true, cd: 1 }),
  // Learned by delvers
  S('brace', 'Brace', 'Block the next 5 damage yourself.', [0, 0], 'self', 'one', { guard: 5 }, { cd: 1, side: 'ally' }),
  S('heave', 'Heave', 'Hit every neighbour for 1 and push them 2.', [0, 0], 'self', 'ring', { hit: 1, push: 2 }, { cd: 2, side: 'foe' }),
  S('raise_shield2', 'High Shield Wall', 'You and neighbouring allies block the next 3 damage.', [0, 0], 'self', 'cross', { guard: 3 }, { cd: 1, side: 'ally' }),
  S('ram2', 'Breaker Ram', 'Charge up to 4 tiles. Hit for 3 and push 3.', [1, 4], 'dir', 'charge', { hit: 3, push: 3 }, { cd: 2 }),
  S('switch', 'Switch', 'Swap places with anything within 4.', [1, 4], 'any', 'one', { swap: 1 }, { cd: 1 }),
  S('net', 'Net', 'Hit for 2 and root.', [1, 3], 'enemy', 'one', { hit: 2, give: ['rooted', 1] }, { cd: 1 }),
  S('drag2', 'Steel Line', 'Hit for 2 and pull anything 4 tiles.', [2, 5], 'any', 'one', { hit: 2, pull: 4 }, { cd: 1 }),
  S('toss2', 'Big Toss', 'Throw a neighbour within 4. Foes take 3.', [1, 1], 'any', 'toss', { hit: 3 }, { cd: 1, reach: 4 }),
  S('fan_flame', 'Fan of Flame', 'Set a cone alight for 2.', [1, 1], 'dir', 'cone', { hit: 2, ground: 'fire' }, { cd: 2, el: 'fire' }),
  S('plant_keg', 'Plant Keg', 'Place a powder keg. Anything that breaks it sets it off.', [1, 2], 'empty', 'one', { spawn: 'keg' }, { cd: 3, arc: true }),
  S('oil_flask2', 'Oil Barrel', 'Cover a wide patch in oil.', [1, 4], 'tile', 'burst', { ground: 'oil' }, { cd: 1, arc: true }),
  S('flare2', 'White Flare', 'Fire bolt for 3. Sets the tile alight.', [1, 6], 'any', 'one', { hit: 3, ground: 'fire' }, { cd: 1, el: 'fire' }),
  S('ice_block', 'Ice Block', 'Raise a block of ice on an empty tile.', [1, 3], 'empty', 'one', { spawn: 'ice_block' }, { cd: 2, arc: true }),
  S('geyser', 'Geyser', 'Hit for 2, push 2 and leave water.', [1, 4], 'enemy', 'one', { hit: 2, push: 2, ground: 'water' }, { cd: 2, arc: true, el: 'water' }),
  S('cold_breath2', 'Deep Cold', 'Freeze a cone. Hit for 3; wet targets freeze solid.', [1, 1], 'dir', 'cone', { hit: 3 }, { cd: 1, el: 'cold' }),
  S('sluice2', 'Burst Main', 'A jet along a line of 4: hit for 1, push 2, leave water.', [1, 1], 'dir', 'line:4', { hit: 1, push: 2, ground: 'water' }, { el: 'water' }),
  S('static', 'Static Field', 'Shock every neighbour for 2. Runs through water, friends included.', [0, 0], 'self', 'ring', { hit: 2 }, { cd: 1, el: 'shock', side: 'foe' }),
  S('magnet', 'Magnet', 'Hit a line of 4 for 1 and pull everything 2 toward you.', [1, 1], 'dir', 'line:4', { hit: 1, pull: 2 }, { cd: 2 }),
  S('coil2', 'Quick Coil', 'Place a coil. It repeats every shock you make.', [1, 4], 'empty', 'one', { spawn: 'coil' }, { cd: 1, arc: true }),
  S('overload2', 'Storm', 'Shock everything around a tile for 3 and stun wet targets. Runs through water, friends included.', [1, 4], 'tile', 'cross', { hit: 3, stunWet: 1 }, { cd: 3, el: 'shock', arc: true }),
  S('upheaval', 'Upheaval', 'Lift a cross of ground 1 level and hit for 2.', [1, 3], 'tile', 'cross', { hit: 2, raise: 1 }, { cd: 2, arc: true, side: 'foe' }),
  S('quake', 'Fault Line', 'Hit a line of 4 for 2 and drop the ground 1 level.', [1, 1], 'dir', 'line:4', { hit: 2, raise: -1 }, { cd: 2 }),
  S('maul2', 'Great Maul', 'Hit for 4.', [1, 1], 'enemy', 'one', { hit: 4 }),
  S('raise2', 'Quick Raise', 'Lift a tile 2 levels. Foes on it take 1.', [1, 4], 'tile', 'one', { hit: 1, raise: 2 }, { arc: true, side: 'foe' }),
  S('knife_fan', 'Knife Fan', 'Hit a cone for 2.', [1, 1], 'dir', 'cone', { hit: 2 }, { cd: 1, side: 'foe' }),
  S('feint', 'Feint', 'Swap places with a neighbour. Foes are marked.', [1, 2], 'any', 'one', { swap: 1, give: ['marked', 2] }, { cd: 1 }),
  S('mark2', 'Deep Mark', 'Throw a knife for 2 and mark.', [1, 5], 'enemy', 'one', { hit: 2, give: ['marked', 2] }, { cd: 1 }),
  S('vault2', 'High Vault', 'Leap to an empty tile within 4. Neighbours where you land take 2.', [1, 4], 'empty', 'leap', { hit: 2 }, { cd: 1, arc: true }),
  S('knell', 'Knell', 'Hit for 1 and stun. Bosses shrug it off.', [1, 3], 'enemy', 'one', { hit: 1, give: ['stunned', 1] }, { cd: 2 }),
  S('hymn', 'Hymn', 'Heal yourself and neighbouring allies for 2.', [0, 0], 'self', 'cross', { heal: 2 }, { cd: 2, side: 'ally' }),
  S('toll2', 'Great Toll', 'Ring for 3 at every neighbour and push them 2.', [0, 0], 'self', 'ring', { hit: 3, push: 2 }, { side: 'foe' }),
  S('mend2', 'Quick Mend', 'Heal an ally for 4 and clear their conditions.', [0, 4], 'ally', 'one', { heal: 4, cleanse: 1 }, { cd: 1, arc: true }),
  // Bridgewright
  S('mallet', 'Mallet', 'Hit for 2 and push 1.', [1, 1], 'enemy', 'one', { hit: 2, push: 1 }),
  S('planks', 'Lay Planks', 'Lay boards over 3 tiles in a line: gaps, water, thin ice, fire. Your party walks on boards for free.', [1, 1], 'dir', 'line:3', { plank: 1 }, { cd: 1 }),
  S('screen', 'Screen', 'Put up a wooden screen. It stops charges, shots in a line and wind.', [1, 3], 'empty', 'one', { spawn: 'screen' }, { cd: 2, arc: true }),
  S('kick_planks', 'Kick Away', 'A patch of joined boards falls away. Foes on it take 2, and drop if there is a gap below.', [1, 5], 'tile', 'patch', { hit: 2, unplank: 1 }, { cd: 1, arc: true, side: 'foe', only: 'plank' }),
  S('nail', 'Nail Down', 'Hit for 2 and root.', [1, 2], 'enemy', 'one', { hit: 2, give: ['rooted', 1] }, { cd: 1 }),
  S('planks2', 'Long Planks', 'Lay boards over 5 tiles in a line. Your party walks on boards for free.', [1, 1], 'dir', 'line:5', { plank: 1 }, { cd: 1 }),
  S('screen2', 'Quick Screen', 'Put up a wooden screen. It stops charges, shots in a line and wind.', [1, 4], 'empty', 'one', { spawn: 'screen' }, { arc: true, cd: 1 }),
  // Drummer
  S('rap', 'Rap', 'Hit for 2.', [1, 2], 'enemy', 'one', { hit: 2 }),
  S('march', 'Quick March', 'Every other delver within 2 can move again this turn.', [0, 0], 'self', 'near:2', { stride: 1 }, { cd: 2, side: 'ally' }),
  S('sidestep', 'Side Step', 'The whole party steps 1 tile the way you point. Nobody steps into a gap.', [1, 1], 'dir', 'party', { shift: 1 }, { cd: 1, side: 'ally' }),
  S('call_in', 'Call In', 'A delver up to 6 away jumps to your side.', [2, 6], 'ally', 'one', { call: 1 }, { cd: 2, arc: true }),
  S('beat', 'On the Beat', 'You and neighbouring delvers do 1 more with your next hit.', [0, 0], 'self', 'cross', { drive: 1 }, { cd: 1, side: 'ally' }),
  S('march2', 'Forced March', 'Every other delver within 4 can move again this turn.', [0, 0], 'self', 'near:4', { stride: 1 }, { cd: 2, side: 'ally' }),
  S('sidestep2', 'Long Step', 'The whole party steps up to 2 tiles the way you point. Nobody steps into a gap.', [1, 1], 'dir', 'party', { shift: 2 }, { cd: 1, side: 'ally' }),
  // The abbey's creatures
  S('kick', 'Kick', 'Hits a neighbour for 1 and pushes 2.', [1, 1], 'enemy', 'one', { hit: 1, push: 2 }),
  S('ice_pick', 'Ice Pick', 'Lobs a pick at a cross: 2 damage, and the floor there turns to thin ice.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'thin' }, { arc: true }),
  S('long_hook', 'Long Hook', 'Catches the first thing in a line of 5: 1 damage and pulls 4.', [1, 5], 'dir', 'bolt', { hit: 1, pull: 4 }),
  S('shovel', 'Snow Shovel', 'Hits the tile in front and both sides for 3 and pushes 2.', [1, 1], 'dir', 'sweep', { hit: 3, push: 2 }),
  S('war_fan', 'War Fan', 'Blows a line of 4: 1 damage and pushes 2.', [1, 1], 'dir', 'line:4', { hit: 1, push: 2 }),
  S('trade', 'Change Places', 'Swaps places with a delver in sight for 1.', [1, 4], 'enemy', 'one', { hit: 1, swap: 1 }),
  S('candle', 'Thrown Candle', 'Lobs fire at a cross for 2. Thin ice melts away.', [2, 4], 'tile', 'cross', { hit: 2, ground: 'fire' }, { arc: true, el: 'fire' }),
  S('swoop', 'Swoop', 'Hits a neighbour for 2 and pushes 1.', [1, 1], 'enemy', 'one', { hit: 2, push: 1 }),
  S('lean', 'Lean On', 'Hits a neighbour for 3 and pushes 1.', [1, 1], 'enemy', 'one', { hit: 3, push: 1 }),
  S('jangle', 'Jangle', 'Hits everything around it for 1 and pushes 1.', [0, 0], 'self', 'ring', { hit: 1, push: 1 }),
  S('tusks', 'Tusks', 'Hits the tile in front and both sides for 3 and pushes 3.', [1, 1], 'dir', 'sweep', { hit: 3, push: 3 }),
  S('stamp', 'Stamp', 'Cracks a wide patch: 2 damage, and the floor there turns to thin ice.', [1, 4], 'tile', 'burst', { hit: 2, ground: 'thin' }, { arc: true, cd: 1 }),
  S('call_hares', 'Trumpet', 'Calls a snow hare. Stand on its tile to stop it.', [1, 3], 'empty', 'one', { spawn: 'snow_hare' }, { arc: true, cd: 2 }),
  S('turn_wind', 'Turn the Wind', 'Hits a line of 5 for 2. Next round the wind blows that way.', [1, 1], 'dir', 'line:5', { hit: 2, wind: 1 }),
  S('iron_crow', 'Iron Crow', 'Hits everything around it for 3 and pushes 2.', [0, 0], 'self', 'ring', { hit: 3, push: 2 }),
  S('feathers', 'Iron Feathers', 'Drops feathers on a cross for 2.', [2, 5], 'tile', 'cross', { hit: 2 }, { arc: true }),
  S('full_organ', 'Full Organ', 'A line of 6: 2 damage and pushes 3. Next round the wind blows that way.', [1, 1], 'dir', 'line:6', { hit: 2, push: 3, wind: 1 }),
  S('low_pipe', 'Low Pipe', 'Shakes a cross for 3.', [1, 5], 'tile', 'cross', { hit: 3 }, { arc: true }),
  S('call_chime', 'High Note', 'Wakes a chime. Stand on its tile to stop it.', [1, 3], 'empty', 'one', { spawn: 'chime' }, { arc: true, cd: 1 }),
  // From gear, once per fight
  S('g_bomb', 'Black Bomb', 'Once per fight: hit a wide patch for 3.', [2, 4], 'tile', 'burst', { hit: 3 }, { cd: 99, arc: true }),
  S('g_frost', 'Frost Jar', 'Once per fight: flood and freeze a cross. Hit for 1.', [1, 4], 'tile', 'cross', { hit: 1, ground: 'water' }, { cd: 99, arc: true, el: 'cold' }),
  S('g_tonic', 'Bitter Tonic', 'Once per fight: heal an ally for 5.', [0, 1], 'ally', 'one', { heal: 5, cleanse: 1 }, { cd: 99 }),
  S('g_rope', 'Rope Dart', 'Once per fight: leap to an empty tile within 5.', [1, 5], 'empty', 'leap', { hit: 0 }, { cd: 99, arc: true }),
  S('g_horn', 'Brass Horn', 'Once per fight: hit everything around you for 1 and push it 3.', [0, 0], 'self', 'ring', { hit: 1, push: 3 }, { cd: 99, side: 'foe' }),
  S('g_smoke', 'Cage Trap', 'Once per fight: hit for 1 and stun.', [1, 4], 'enemy', 'one', { hit: 1, give: ['stunned', 1] }, { cd: 99, arc: true }),
]);

const C = (id, name, hp, move, climb, color, skills, line) => [id, { id, name, hp, move, climb, color, skills, line }];
export const CLASSES = Object.fromEntries([
  C('gatewarden', 'Gatewarden', 12, 3, 1, '#d9a441', ['shove', 'ram', 'raise_shield'], 'Holds the line and moves everyone else off it.'),
  C('hookhand', 'Hookhand', 10, 3, 1, '#4fb3a4', ['gaff', 'drag', 'toss'], 'Puts things where they should not be.'),
  C('lampwright', 'Lampwright', 8, 3, 1, '#ef7440', ['torch', 'oil_flask', 'flare'], 'Pours the oil, then lights it.'),
  C('rainmaker', 'Rainmaker', 9, 3, 1, '#5b9be6', ['sluice', 'cold_breath', 'cloudburst'], 'Floods the floor, then freezes it.'),
  C('sparksmith', 'Sparksmith', 8, 3, 1, '#c9b4ff', ['jolt', 'coil', 'overload'], 'One shock, many targets.'),
  C('groundbreaker', 'Groundbreaker', 11, 3, 2, '#b98a63', ['maul', 'raise', 'sinkhole'], 'Rearranges the room.'),
  C('knifedancer', 'Knifedancer', 8, 4, 2, '#e05a78', ['slash', 'vault', 'mark'], 'Strikes from above.'),
  C('bellringer', 'Bellringer', 10, 3, 1, '#a6cf6b', ['toll', 'mend', 'second_wind'], 'Gives one delver a second go.'),
  C('bridgewright', 'Bridgewright', 10, 3, 1, '#d98f5a', ['mallet', 'planks', 'screen'], 'Builds the floor everyone else runs on.'),
  C('drummer', 'Drummer', 9, 4, 1, '#d8556a', ['rap', 'march', 'sidestep'], 'Moves the whole party at once.'),
]);

const F = (id, name, hp, move, climb, color, skill, mind, o = {}) => [id, { id, name, hp, move, climb, color, skills: o.all || [skill], mind, foe: true, ...o }];
export const FOES = Object.fromEntries([
  F('cellar_rat', 'Cellar Rat', 3, 4, 1, '#8d8a86', 'gnaw', 'rush', { snap: 1, note: 'Nips for 1 the moment it runs up to somebody, before its real bite.' }),
  F('spitter', 'Pipe Spitter', 4, 2, 1, '#79a65a', 'spit', 'line'),
  F('drudge', 'Drudge', 7, 2, 1, '#a7765a', 'ladle', 'rush', { heavy: true }),
  F('ladler', 'Ladler', 5, 2, 1, '#5f8fb0', 'soak', 'far'),
  F('oiler', 'Oiler', 5, 2, 1, '#7a6a3a', 'oil_lob', 'far'),
  F('stoker', 'Stoker', 5, 2, 1, '#d0593a', 'spark_lob', 'far', { fireproof: true }),
  F('ramhog', 'Ram Hog', 6, 3, 1, '#9b6f7f', 'charge', 'line'),
  F('patcher', 'Patcher', 5, 3, 1, '#b7b08a', 'patch', 'support'),
  F('cable_eel', 'Cable Eel', 4, 4, 1, '#4f8f9c', 'shock_bite', 'rush', { swim: true, note: 'Swims at full speed. Shocks everything in the same water.' }),
  F('siltback', 'Siltback', 6, 2, 1, '#6d7f63', 'claw', 'rush', { guard: 1, heavy: true, note: 'Its shell blocks 1 damage every round. Falls and pits ignore the shell.' }),
  F('dredger', 'Dredger', 6, 2, 1, '#6b7f9a', 'dredge', 'line'),
  F('bellows', 'Bellows', 5, 3, 1, '#a35c4a', 'gust', 'line'),
  F('slag_crawler', 'Slag Crawler', 5, 3, 1, '#c2562c', 'pour', 'rush', { fireproof: true, leaves: 'fire', note: 'Leaves fire where it falls.' }),
  F('clinker', 'Clinker', 3, 3, 1, '#e08038', 'gnaw', 'rush', { fireproof: true, bursts: 2 }),
  F('riveter', 'Riveter', 5, 2, 1, '#8c93a3', 'rivet', 'line'),
  F('foreman', 'Foreman', 6, 3, 1, '#c79a3c', 'drive', 'support'),
  F('furnace_hulk', 'Furnace Hulk', 11, 2, 1, '#8b4a3a', 'smash', 'rush', { heavy: true, fireproof: true }),
  F('weevil', 'Weevil', 2, 4, 2, '#9c8a3e', 'gnaw', 'rush'),
  F('husk', 'Husk', 6, 3, 1, '#b69a5a', 'claw', 'rush', { splits: ['weevil', 2], note: 'Breaks into two weevils.' }),
  F('spore_cap', 'Spore Cap', 5, 2, 1, '#a86fae', 'spores', 'far'),
  F('threader', 'Threader', 5, 3, 3, '#6f6a86', 'thread', 'line'),
  F('sower', 'Sower', 6, 2, 1, '#7f9a4a', 'sow', 'support'),
  F('thornback', 'Thornback', 8, 2, 1, '#5f8446', 'claw', 'rush', { thorns: true, note: 'Hitting it from next to it costs you 1 health.' }),
  F('grain_crow', 'Grain Crow', 4, 5, 3, '#4d4a5c', 'peck', 'rush', { fly: true, snap: 1, note: 'Flies over ledges, pits and hazards. Nips for 1 the moment it lands beside somebody, before its real bite.' }),
  F('root_ox', 'Root Ox', 10, 3, 1, '#8a6a4a', 'gore', 'line', { heavy: true }),
  F('snarer', 'Snarer', 6, 2, 1, '#74905a', 'snare', 'far'),
  F('gearling', 'Gearling', 5, 3, 1, '#b08a4e', 'lash', 'rush', { guard: 1 }),
  F('wheel_guard', 'Wheel Guard', 9, 2, 1, '#8f7440', 'ladle', 'rush', { guard: 2, heavy: true }),
  // The Storm Abbey. sly: looks at where a push, a pull or the wind would leave you
  F('snow_hare', 'Snow Hare', 3, 5, 2, '#dfe8f2', 'kick', 'rush', { sly: true, note: 'Looks for somebody it can kick into a gap.' }),
  F('pick_brother', 'Pick Brother', 5, 2, 1, '#8fa7c4', 'ice_pick', 'far', { sly: true }),
  F('ice_fisher', 'Ice Fisher', 6, 2, 1, '#5f8f9f', 'long_hook', 'line', { sly: true, note: 'Likes a gap between itself and you.' }),
  F('snow_brute', 'Snow Brute', 8, 2, 1, '#b9cbe0', 'shovel', 'rush', { heavy: true, sly: true }),
  F('fan_sister', 'Fan Sister', 5, 3, 1, '#c26b8f', 'war_fan', 'line', { sly: true, note: 'Stands where her fan and the wind will carry you off.' }),
  F('rope_brother', 'Rope Brother', 5, 3, 2, '#b99a5c', 'trade', 'line', { sly: true, note: 'Stands somewhere bad, then gives you the spot.' }),
  F('stone_saint', 'Stone Saint', 8, 2, 1, '#a5a39a', 'lean', 'rush', { heavy: true, guard: 1, sly: true }),
  F('snow_owl', 'Snow Owl', 4, 5, 3, '#e6e1d2', 'swoop', 'rush', { fly: true, sly: true, note: 'Flies over ledges and gaps. The wind moves it like anyone else.' }),
  F('candle_keeper', 'Candle Keeper', 5, 2, 1, '#e0a04a', 'candle', 'far', { fireproof: true, sly: true }),
  F('chime', 'Chime', 2, 4, 1, '#d9c070', 'jangle', 'rush', { sly: true }),
  // Bosses act twice a round
  F('sluicemaster', 'The Sluicemaster', 26, 3, 1, '#3f7390', 'floodgate', 'line', { boss: true, heavy: true, twin: true, swim: true, all: ['floodgate', 'anchor_drop', 'call_rats'], note: 'Acts twice. Takes 5 from a pit, then climbs out.' }),
  F('furnace_mother', 'The Furnace Mother', 30, 2, 1, '#b5432c', 'fire_rain', 'far', { boss: true, heavy: true, twin: true, fireproof: true, all: ['fire_rain', 'tongs', 'stoke'], note: 'Acts twice. Her clinkers burst for 2, on her as well.' }),
  F('old_root', 'The Old Root', 34, 2, 3, '#6d7a3c', 'fling', 'rush', { boss: true, heavy: true, twin: true, all: ['fling', 'burrow', 'raise_husk'], note: 'Acts twice. Fire hurts it like anything else.' }),
  F('miller', 'The Miller', 46, 3, 2, '#c9b8a0', 'millstone', 'line', { boss: true, heavy: true, twin: true, guard: 1, all: ['millstone', 'grindstone', 'call_guard'], note: 'Acts twice. The wheel behind him crushes a line every round.' }),
  F('old_tusk', 'Old Tusk', 26, 3, 1, '#9a7f6a', 'tusks', 'rush', { boss: true, heavy: true, twin: true, sly: true, all: ['tusks', 'stamp', 'call_hares'], note: 'Acts twice. Cracks the floor it fights on. Takes 5 from a gap, then climbs out.' }),
  F('weathercock', 'The Weathercock', 30, 4, 3, '#b0763c', 'turn_wind', 'line', { boss: true, heavy: true, twin: true, sly: true, all: ['turn_wind', 'iron_crow', 'feathers'], note: 'Acts twice. The wind goes where it points.' }),
  F('organist', 'The Organist', 42, 2, 2, '#8f7fb8', 'full_organ', 'line', { boss: true, heavy: true, twin: true, guard: 1, sly: true, all: ['full_organ', 'low_pipe', 'call_chime'], note: 'Acts twice. Here the wind never rests.' }),
]);
export const PROPS = {
  crate: { id: 'crate', name: 'Crate', hp: 2, prop: true, color: '#a0703f' },
  keg: { id: 'keg', name: 'Powder Keg', hp: 1, prop: true, color: '#c04a35', bursts: 3 },
  coil: { id: 'coil', name: 'Coil', hp: 2, prop: true, color: '#c9b4ff' },
  ice_block: { id: 'ice_block', name: 'Ice Block', hp: 3, prop: true, color: '#bfe4f3' },
  screen: { id: 'screen', name: 'Screen', hp: 3, prop: true, color: '#c08a58' },
};
export const KIND = { ...CLASSES, ...FOES, ...PROPS };
export const GROUND = { floor: 0, wall: 1, pit: 2, water: 3, oil: 4, ice: 5, bramble: 6, lava: 7, east: 8, south: 9, west: 10, north: 11, thin: 12, plank: 13 };
export const GROUND_NAME = ['Stone', 'Wall', 'Pit', 'Water', 'Oil', 'Ice', 'Brambles', 'Molten metal', 'Belt', 'Belt', 'Belt', 'Belt', 'Thin ice', 'Boards'];
export const CONDITION = { burning: 'Burning: 1 damage each round.', wet: 'Wet: cold freezes solid, and shock spreads.', frozen: 'Frozen: cannot act. The next hit breaks it free for 1 extra.', marked: 'Marked: the next hit deals 2 more.', stunned: 'Stunned: loses its action.', rooted: 'Rooted: cannot walk, but can be pushed or pulled.', driven: 'Driven: its next attack does 1 more.' };

// ---------------------------------------------------------------- what a delver can learn
// Four steps, two choices at each. mods add up; skill adds a new one; swap replaces one with a better one.
const N = (name, text, o) => ({ name, text, ...o }), sk = id => ({ skill: id }), up = (a, b) => ({ swap: [a, b] }), m = mods => ({ mods });
export const TREE = {
  gatewarden: [[N('Thick Plate', '4 more health.', m({ hp: 4 })), N('Long Stride', 'Move 1 further.', m({ move: 1 }))], [N('Brace', 'New skill: block 5.', sk('brace')), N('Heave', 'New skill: push every neighbour 2.', sk('heave'))], [N('High Shield Wall', 'Shield Wall blocks 3.', up('raise_shield', 'raise_shield2')), N('Breaker Ram', 'Ram goes 4, hits for 3, pushes 3.', up('ram', 'ram2'))], [N('Never Down', 'Block 1 damage every round.', m({ guard: 1 })), N('Battering', 'Every push goes 1 further.', m({ push: 1 }))]],
  hookhand: [[N('Longer Rope', 'Ranged skills reach 1 further.', m({ reach: 1 })), N('Tough Hide', '3 more health.', m({ hp: 3 }))], [N('Switch', 'New skill: swap places at range.', sk('switch')), N('Net', 'New skill: hit and root.', sk('net'))], [N('Steel Line', 'Drag Line hits for 2 and pulls 4.', up('drag', 'drag2')), N('Big Toss', 'Toss reaches 4 and hits for 3.', up('toss', 'toss2'))], [N('Barbed', 'All hits do 1 more.', m({ pow: 1 })), N('Follow Through', 'Taking down a foe lets you move again.', m({ dash: true }))]],
  lampwright: [[N('Fireproof Coat', 'Fire and burning do nothing to you.', m({ fireproof: true })), N('Good Arm', 'Ranged skills reach 1 further.', m({ reach: 1 }))], [N('Fan of Flame', 'New skill: a cone of fire.', sk('fan_flame')), N('Plant Keg', 'New skill: place a powder keg.', sk('plant_keg'))], [N('Oil Barrel', 'Oil Flask covers a wide patch.', up('oil_flask', 'oil_flask2')), N('White Flare', 'Flare hits for 3 at any range.', up('flare', 'flare2'))], [N('Feed the Fire', '1 more damage to burning foes.', m({ vs: 'burning' })), N('Soot-hardened', '4 more health, move 1 further.', m({ hp: 4, move: 1 }))]],
  rainmaker: [[N('Waders', 'Water no longer slows you, and you heal 1 a round standing in it.', m({ swim: true, soak: true })), N('Oilskin', '3 more health.', m({ hp: 3 }))], [N('Ice Block', 'New skill: raise a block of ice.', sk('ice_block')), N('Geyser', 'New skill: hit and push at range.', sk('geyser'))], [N('Deep Cold', 'Cold Breath hits for 3 and rests 1.', up('cold_breath', 'cold_breath2')), N('Burst Main', 'Sluice reaches 4 and pushes 2.', up('sluice', 'sluice2'))], [N('Bone Chill', '1 more damage to wet foes.', m({ vs: 'wet' })), N('High Tide', 'Every push goes 1 further.', m({ push: 1 }))]],
  sparksmith: [[N('Long Leads', 'Ranged skills reach 1 further.', m({ reach: 1 })), N('Rubber Apron', '3 more health.', m({ hp: 3 }))], [N('Static Field', 'New skill: shock every neighbour.', sk('static')), N('Magnet', 'New skill: pull a whole line.', sk('magnet'))], [N('Quick Coil', 'Set Coil reaches 4 and rests 1.', up('coil', 'coil2')), N('Storm', 'Overload hits for 3 and reaches 4.', up('overload', 'overload2'))], [N('Conductor', '1 more damage to wet foes.', m({ vs: 'wet' })), N('Full Charge', '1 more damage while at full health.', m({ full: 1 }))]],
  groundbreaker: [[N('Boulder Back', '4 more health.', m({ hp: 4 })), N('Quick Feet', 'Move 1 further.', m({ move: 1 }))], [N('Upheaval', 'New skill: lift a cross of ground and hit.', sk('upheaval')), N('Fault Line', 'New skill: hit and drop a line.', sk('quake'))], [N('Great Maul', 'Maul hits for 4.', up('maul', 'maul2')), N('Quick Raise', 'Raise Ground works every turn and hurts foes.', up('raise', 'raise2'))], [N('Rockskin', 'Block 1 damage every round.', m({ guard: 1 })), N('High Ground', '1 more damage downhill. No fall damage.', m({ high: 1, nofall: true }))]],
  knifedancer: [[N('Light Steps', 'Move 1 further.', m({ move: 1 })), N('Padded Vest', '3 more health.', m({ hp: 3 }))], [N('Knife Fan', 'New skill: hit a cone.', sk('knife_fan')), N('Feint', 'New skill: swap places and mark.', sk('feint'))], [N('Deep Mark', 'Mark hits for 2 and reaches 5.', up('mark', 'mark2')), N('High Vault', 'Vault reaches 4 and hits for 2.', up('vault', 'vault2'))], [N('Encore', 'Taking down a foe lets you move again.', m({ dash: true })), N('Untouched', '1 more damage while at full health.', m({ full: 1 }))]],
  bellringer: [[N('Warm Hands', 'Mending heals 2 more.', m({ heal: 2 })), N('Thick Robe', '3 more health.', m({ hp: 3 }))], [N('Knell', 'New skill: stun a foe.', sk('knell')), N('Hymn', 'New skill: heal everyone beside you.', sk('hymn'))], [N('Great Toll', 'Toll hits for 3 and pushes 2.', up('toll', 'toll2')), N('Quick Mend', 'Mend reaches 4 and rests 1.', up('mend', 'mend2'))], [N('Carrying Sound', 'Ranged skills reach 1 further.', m({ reach: 1 })), N('Steady', 'Block 1 damage every round.', m({ guard: 1 }))]],
  bridgewright: [[N('Work Gloves', '4 more health.', m({ hp: 4 })), N('Long Legs', 'Move 1 further.', m({ move: 1 }))], [N('Kick Away', 'New skill: drop a patch of boards, and whoever is on it.', sk('kick_planks')), N('Nail Down', 'New skill: hit and root.', sk('nail'))], [N('Long Planks', 'Lay Planks covers 5 tiles.', up('planks', 'planks2')), N('Quick Screen', 'Screen reaches 4 and rests 1.', up('screen', 'screen2'))], [N('Heavy Mallet', 'All hits do 1 more.', m({ pow: 1 })), N('Hard Hat', 'Block 1 damage every round.', m({ guard: 1 }))]],
  drummer: [[N('Warm Coat', '3 more health.', m({ hp: 3 })), N('Long Sticks', 'Ranged skills reach 1 further.', m({ reach: 1 }))], [N('Call In', 'New skill: bring a delver to your side.', sk('call_in')), N('On the Beat', 'New skill: your party hits 1 harder.', sk('beat'))], [N('Forced March', 'Quick March reaches 4.', up('march', 'march2')), N('Long Step', 'Side Step goes 2 tiles.', up('sidestep', 'sidestep2'))], [N('Encore', 'Taking down a foe lets you move again.', m({ dash: true })), N('Loud', 'All hits do 1 more.', m({ pow: 1 }))]],
};
// Two pieces of gear each. price in scrap.
const G = (id, name, text, price, o) => [id, { id, name, text, price, ...o }];
export const GEAR = Object.fromEntries([
  G('hobnails', 'Hobnail Boots', 'Pushes move you 1 less.', 5, m({ heavy: true })), G('climbers', 'Climbing Hooks', 'Climb 1 higher. No fall damage.', 5, m({ climb: 1, nofall: true })), G('waders', 'Rubber Waders', 'Water does not slow you.', 4, m({ swim: true })), G('apron', 'Smelter Apron', 'Fire and burning do nothing to you.', 7, m({ fireproof: true })),
  G('gauntlets', 'Pushing Gauntlets', 'Every push goes 1 further.', 8, m({ push: 1 })), G('long_sleeve', 'Throwing Sleeve', 'Ranged skills reach 1 further.', 7, m({ reach: 1 })), G('whetstone', 'Whetstone', 'All hits do 1 more.', 11, m({ pow: 1 })), G('sprinters', 'Sprung Heels', 'Move 1 further.', 8, m({ move: 1 })),
  G('buckler', 'Pot-lid Buckler', 'Block 1 damage every round.', 9, m({ guard: 1 })), G('padding', 'Sack Padding', '3 more health.', 6, m({ hp: 3 })), G('spikes', 'Spiked Collar', 'Foes that hit you from next to you take 1.', 6, m({ thorns: true })), G('cutters', 'Hedge Cutters', 'Brambles do not hurt you. 1 more health.', 3, m({ thornproof: true, hp: 1 })),
  G('wet_charm', 'Drowned Coin', '1 more damage to wet foes.', 7, m({ vs: 'wet' })), G('ember_charm', 'Ember Ring', '1 more damage to burning foes.', 7, m({ vs: 'burning' })), G('mark_charm', 'Bone Needle', '1 more damage to rooted foes.', 5, m({ vs: 'rooted' })), G('grudge', 'Grudge Knot', '1 more damage at half health or less.', 6, m({ low: 1 })), G('clean_gloves', 'Clean Gloves', '1 more damage at full health.', 7, m({ full: 1 })),
  G('bandages', 'Boiled Bandages', 'Your healing does 2 more. 1 more health.', 5, m({ heal: 2, hp: 1 })), G('running_blood', 'Hound Tooth', 'Taking down a foe lets you move again.', 9, m({ dash: true })), G('high_boots', 'Surveyor Boots', '1 more damage downhill.', 7, m({ high: 1 })),
  G('bomb', 'Black Bomb', 'Once per fight: a wide blast for 3.', 9, sk('g_bomb')), G('frost_jar', 'Frost Jar', 'Once per fight: flood and freeze a cross.', 7, sk('g_frost')), G('tonic', 'Bitter Tonic', 'Once per fight: heal a neighbour for 5.', 8, sk('g_tonic')), G('rope_dart', 'Rope Dart', 'Once per fight: leap up to 5 tiles.', 6, sk('g_rope')), G('horn', 'Brass Horn', 'Once per fight: push all neighbours 3.', 7, sk('g_horn')), G('cage', 'Cage Trap', 'Once per fight: stun a foe.', 8, sk('g_smoke')),
]);
// Adds up everything a delver has learned and carries
export function loadout(d) {
  const C = CLASSES[d.k], skills = C.skills.slice(), mods = {};
  const take = o => { if (!o) return; if (o.skill && !skills.includes(o.skill)) skills.push(o.skill); if (o.swap) { const i = skills.indexOf(o.swap[0]); if (i >= 0) skills[i] = o.swap[1]; } for (const k in o.mods || {}) mods[k] = typeof o.mods[k] === 'number' ? (mods[k] || 0) + o.mods[k] : o.mods[k]; };
  (d.learned || []).forEach((c, i) => take(TREE[d.k][i][c])); (d.gear || []).forEach(g => take(GEAR[g])); if (d.wound) mods.hp = (mods.hp || 0) - d.wound; return { k: d.k, skills, mods, max: C.hp + (mods.hp || 0) };
}
