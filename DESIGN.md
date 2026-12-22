# Dungeon Tactics: design

**One line:** take four of eight delvers down through a buried mill, winning fights by moving enemies rather than out-damaging them.

**World.** The Undermill: a mill the size of a town, buried in a landslide, whose great wheel still turns by itself. Three areas (Drowned Cellars, Cinder Works, Root Granary), then the Great Wheel. The party goes down to stop it. The ending depends on what they did on the way.

**Fight rules**
- Isometric grid with heights 0 to 3. No dice: every number shown is what happens.
- Each delver has one move and one action a turn, in any order, any delver first. Moves can be undone until something acts.
- Enemies show exactly what they will do and where. The attack is tied to where the enemy stands and faces, so pushing, pulling, blocking or stunning it changes the result.
- Round: party acts, enemies carry out their shown attacks, terrain burns, enemies move and show new attacks.
- Height: hitting downhill +1, uphill -1 (never below 1). Falls hurt 1 per level beyond the first. Shoved into something solid: 1 to both. Into a pit: gone (bosses take 5 and climb out).
- Terrain reacts: fire + oil spreads, cold + water makes ice (units slide), shock runs through water, water puts out fire, wet + cold freezes a unit solid.

**Delvers:** Gatewarden (shield, shove), Hookhand (pull, swap, throw), Lampwright (fire, oil), Rainmaker (water, ice), Sparksmith (lightning, coils), Groundbreaker (raise and lower ground), Knifedancer (leaps, height, marks), Bellringer (heals, gives extra actions). Each has a branching skill tree.

**Order of work**
1. One great fight: engine, two or three layouts, exact previews, a computer player to test it. Do not go further until this is good.
2. Expedition: map, areas, 25+ enemies, events, gear, bosses, ending, save.
3. Simulate thousands of fights and full runs by party type and skill level; fix and repeat.

**Not this:** nothing from Dungeons & Dragons or another published game, no pick-one-of-three after each fight, no healing minigames.
