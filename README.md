# Dungeon Tactics

A turn-based party dungeon crawl for the browser. Pick four of ten delvers, go down through a buried mill that is still turning or up to an abbey in a storm, and win fights by putting creatures where they do not want to be.

**Play:** https://zach-shirley.github.io/dungeon-tactics/

![Four delvers fight the Furnace Mother while spilled oil burns and a powder keg goes up](pictures/fight.jpg)

![The Organist at the top of the Storm Abbey, with thin ice and wind](pictures/abbey.jpg)

- **No dice.** Creatures show their next attack before you move. The health shown is what you will have at the start of your next turn.
- **The room is the weapon.** Four heights, pits, water that carries shocks and freezes, oil, ice, brambles, molten metal, moving belts, powder kegs.
- **Two dungeons with different floors.** In the mill it is water, fire and roots. In the Storm Abbey, thin ice breaks behind whoever steps off it and the wind pushes everyone one tile at the end of a round.
- **You choose where everyone starts**, and the creatures pick their targets afterwards.
- **Ten delvers**, each with three skills, four steps of learning with two choices each, and two pieces of gear.
- **One expedition is two or three areas and a last fight:** 32 hand-made boards, 45 kinds of creature including seven bosses, 40 events, some remembered later, and six endings. In the abbey you can make a promise: something now, something else in a later fight. Every ending leaves a keepsake to take along next time. The route is different every time, and rooms and events you have not met come first. A first run takes roughly 60 to 90 minutes.
- **Or a short one:** one area and then the last fight, in about half an hour. Delvers learn something after each of the first four fights, so a build still comes together.
- **Nobody hides the floor.** Point at a tile behind a tall creature and the creature fades. Tiles you can choose shine through whoever stands in front of them, so they can be found by touch too.
- Mouse, touch or keyboard. Undo moves until somebody acts. Saves in your browser at every step, in the middle of a fight or of its last blow too.
- **A real place, in 3D.** Each area has its own stone, light and machinery, and every delver and creature has its own body and way of moving. It needs WebGL 2, which every current browser has, and lowers its own sharpness on a slow computer.

## Run it

No build step and nothing to install.

```
node tools/serve.mjs      # http://localhost:4179
node --test "tests/*.test.mjs"
```

`tests/browser.mjs` plays in a real browser and needs Playwright. `tools/batch.sh` plays whole expeditions with a computer player, and `tools/boards.mjs` tests rooms one at a time. What that found and what changed is in [BALANCE.md](BALANCE.md). The rules in `src/rules` never touch the page, so the tests, the simulator, the on-screen previews and the game all run the same code.

The figures are sculpted in code in `tools/figures` and turned into `art/figures.bin` by `node tools/bake.mjs`. The stone, iron, wood and plaster come from `node tools/surfaces.mjs`, which needs ffmpeg. Both are already built.

## Rights

All rights reserved; source is public to read. All art is drawn in code and all sound is generated in the browser.
