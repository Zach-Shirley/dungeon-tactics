# Balance

Every number here comes from computer players going through whole expeditions with random parties. They are not people. In total they played about 2,830 expeditions and 24,500 fights while the rules were being changed. Raw tables are in `results/`.

There are four computer players. **Careless** mostly ignores what creatures are about to do. **Middling** reads the warnings but judges loosely. **Careful** reads them closely. **Planner** imagines several whole turns and keeps the best.

## Where it ended up

| Depth | Player | Runs finished | Runs played | Margin |
|---|---|---|---|---|
| Gentle | Careless | 95.6% | 91 | 4 points |
| Standard | Middling | 90.9% | 66 | 7 points |
| Standard | Planner | 93.1% | 72 | 6 points |

Measured on slightly older rules and not repeated: the planner row above, careless players finished 3.2% of Standard runs (62 played), and planners 81.0% of Deep runs (21 played).

Health lost per fight, area by area:

| | Cellars | Works | Granary | Last fight |
|---|---|---|---|---|
| Gentle, careless | 16% | 24% | 14% | 37% |
| Standard, middling | 9% | 11% | 20% | 19% |

**Gentle's last fight** used to cost careless players 55% of their health and beat them 9.4% of the time. The wheel hit just as hard on Gentle as anywhere else, and nothing told the last fight to ease off. On Gentle the wheel now hits for 2 instead of 3, the last helper stays away and the Miller has a little less health. It now costs 37%, close to the furnace boss (40%), and is lost 1.1% of the time. An AI tester who played it on screen won in 7 rounds and said it felt like a finale.

## The Storm Abbey, January 2027

Small batches on the abbey and the mill are in [STATUS.md](STATUS.md), with tables in `results/10-*.txt`. The ice rooms first cost 1% to 2% of health, so on Standard and Deep they now get one more late creature. A careless player finishes 88% of short mill runs on Gentle and 13% on Standard, which is why a first expedition now starts on Gentle.

## Targets

| Target | Result |
|---|---|
| No fight or run that never ends | Met: none in any batch |
| No impossible room | Met: every board was won by the middling player |
| Difficulty climbs without a sudden wall | Met on Standard. The hardest rooms left are the optional hard ones |
| No useless delver | Met: the middling player finished 85% to 97% of Standard runs with each of the eight |
| No party that always wins | Not proven: some pairs won every run they were in, but with too few runs to tell |
| Careless about 10%, middling about 50%, planner about 90% on Standard | Not met for middling, which is far higher than planned, because pushing it lower made the granary a wall again. The planner is there. Careless is lower; Gentle is the depth for that |

## What the measuring changed

1. **Everything could be sidestepped.** A simulated run finished almost unhurt. Attacks aimed at a person now chase two tiles, so they have to be shoved off, blocked, frozen or finished. The mill also wakes sooner.
2. **Boards that dragged.** Wheel Pit got two crossings. The Siltback's shell blocks 1 instead of 2. The Gatewarden and Bellringer were strengthened, because parties with them finished least often.
3. **The wall in the granary was the tester's mistake.** The computer player would not finish off a Husk, because it breaks into two weevils. It walked in circles until the mill woke and killed the party. The Hint button used the same thinking. With that fixed, the same rooms cost 4% to 14% of a party's health. Earlier tables (`1-` to `3-`) contain this mistake and make the granary look far worse than it was.
4. **Then the game was too easy**, with 93% of middling runs finished. Making creatures hit harder hurt careless players and barely touched thoughtful ones. More creatures arriving during a fight did the opposite, so that is how the later areas climb. The first attempt overshot and made a real spike (34% of health lost in the granary); it was taken back down.

5. **Outside testers found what the simulator could not.** Five AI players (Claude Sonnet) used only the screen, a mouse and a keyboard. Four took different stretches of the game; the fifth played a whole Standard run from a new save. They found that the mill waking was missing from the health shown, that a boss took 4 from a pit when its card said 5, that shells blocked falls when the card said they did not, that oil and cut-down walls looked like pits, and that chasing one last creature round a room is a chore. All are fixed. A creature left alone now runs off after two rounds. After the forecast was fixed, about 59 predictions out of 59 came true for the last two testers.

## How long a run takes

Timed on the real screen, at normal speed with real mouse clicks, over two full Standard runs (`results/screen-run-*.json`, `tools/clock.mjs`):

| | Run 1 | Run 2 |
|---|---|---|
| Fights | 11 | 10 |
| Rounds | 73 | 73 |
| Turns taken by delvers | 286 | 264 |
| Clicks | 1,162 | 1,071 |
| Waiting for things to move | 6.9 min | 6.4 min |
| New words on screen | 3,722 | 3,524 |

Reading every new word once takes about 15 minutes at 238 words a minute, a usual adult speed. So about 22 minutes are fixed on a first run. The rest is thinking and clicking, which only a person can show:

| Time per delver's turn | First run |
|---|---|
| 8 seconds | about 60 minutes |
| 10 seconds | about 70 minutes |
| 15 seconds | about 90 minutes |

The 60 to 90 minutes holds if a delver's turn takes 8 to 15 seconds. Later runs are shorter, since most of the reading is done.

## Whether later runs feel new

`node tools/variety.mjs 300 5` follows 300 players through five runs each.

| Run | Events met before: was | now | Fights met before: was | now |
|---|---|---|---|---|
| 2 | 26% | 0% | 26% | 0% |
| 3 | 45% | 0% | 45% | 2% |
| 4 | 55% | 0% | 56% | 25% |
| 5 | 65% | 0% | 69% | 76% |

There were 16 events and are now 31, and the game remembers what earlier runs met and brings new things first. A room no longer comes up twice in one run. By the fifth run most fights have been met, though with different late arrivals. The four bosses are the same every time.

`node tools/boards.mjs <area> <skill> <fights>` measures boards one at a time, which is how the bad ones were found. `bash tools/batch.sh <tag> <skill> <depth> <seconds>` plays whole expeditions.

## Not known

- How hard it is for a person. No person has been timed or tested yet.
- Whether Standard is too forgiving. The computer players find it easier than planned; the AI testers did not. The one tester who played a whole Standard run won all 11 fights, but it was a much closer thing than the middling computer player's runs:

| | Tester, one run | Middling computer player, 66 runs |
|---|---|---|
| Finished | yes | 90.9% |
| Health lost per fight, areas 1, 2, 3, last | about 27, 53, 53, 72% | 9, 11, 20, 19% |
| Delvers knocked down in the run | 5 | 1.7 |
| Rounds per fight | about 10 | 6.7 |

  The tester's figures are read off the screen, and one fight in area 2 is left out because its health was only noted after healing. It used one hint in 10 of its 11 fights and made mistakes it named itself. One run cannot give a win rate, so Standard was not changed.
