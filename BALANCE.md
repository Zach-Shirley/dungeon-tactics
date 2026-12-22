# Balance

Every number here comes from computer players going through whole expeditions with random parties. They are not people. In total they played about 2,280 expeditions and 18,100 fights while the rules were being changed. Raw tables are in `results/`.

There are four computer players. **Careless** mostly ignores what creatures are about to do. **Middling** reads the warnings but judges loosely. **Careful** reads them closely. **Planner** imagines several whole turns and keeps the best.

## Where it ended up

| Depth | Player | Runs finished | Runs played |
|---|---|---|---|
| Gentle | Careless | 90.6% | 32 |
| Standard | Careless | 3.2% | 62 |
| Standard | Middling | 77.5% | 40 |
| Standard | Planner | 91.7% | 12 |
| Deep | Planner | 81.0% | 21 |

With this few runs, the middling figure could be about 13 points off either way, and the planner figures about 17.

Health lost per fight by a middling player on Standard: 9% in the Drowned Cellars, 13% in the Cinder Works, 25% in the Root Granary, 21% at the wheel.

## Targets

| Target | Result |
|---|---|
| No fight or run that never ends | Met: none in any batch |
| No impossible room | Met: every board was won by the middling player |
| Difficulty climbs without a sudden wall | Met on Standard. The hardest rooms left are the optional hard ones |
| No useless delver | Met: the middling player finished 67% to 91% of runs with each of the eight |
| No party that always wins | Not proven: some pairs won every run they were in, but with too few runs to tell |
| Careless about 10%, middling about 50%, planner about 90% on Standard | Partly. The planner is there. Middling is higher than planned, because pushing it lower made the granary a wall again. Careless is lower; Gentle is the depth for that |

## What the measuring changed

1. **Everything could be sidestepped.** A simulated run finished almost unhurt. Attacks aimed at a person now chase two tiles, so they have to be shoved off, blocked, frozen or finished. The mill also wakes sooner.
2. **Boards that dragged.** Wheel Pit got two crossings. The Siltback's shell blocks 1 instead of 2. The Gatewarden and Bellringer were strengthened, because parties with them finished least often.
3. **The wall in the granary was the tester's mistake.** The computer player would not finish off a Husk, because it breaks into two weevils. It walked in circles until the mill woke and killed the party. The Hint button used the same thinking. With that fixed, the same rooms cost 4% to 14% of a party's health. Earlier tables (`1-` to `3-`) contain this mistake and make the granary look far worse than it was.
4. **Then the game was too easy**, with 93% of middling runs finished. Making creatures hit harder hurt careless players and barely touched thoughtful ones. More creatures arriving during a fight did the opposite, so that is how the later areas climb. The first attempt overshot and made a real spike (34% of health lost in the granary); it was taken back down.

`node tools/boards.mjs <area> <skill> <fights>` measures boards one at a time, which is how the bad ones were found. `bash tools/batch.sh <tag> <skill> <depth> <seconds>` plays whole expeditions.

## Not known

- How hard it is for a person, and how long a run takes one. The 60 to 90 minutes is an estimate.
- Gentle's last fight is much harder than the rest of Gentle: careless players lose 55% of their health there.
