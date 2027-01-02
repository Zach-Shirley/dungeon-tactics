# Status

Branch `second-dungeon`, made from the live version `5f325c8`. Not pushed.

## Open it

```
node tools/serve.mjs      # http://localhost:4179
```

## The live version's three weakest points, and what was done

Written after playing it fresh on desktop, phone and a phone held sideways.

1. **A game about position never let you choose where anyone starts.** Now every fight begins with placing your delvers. Creatures pick targets after that.
2. **Learning was easy to miss.** "Go on" was the red button, so a run could finish with lessons unspent. Now "Choose what to learn" is the main button, it walks through each delver who can learn, and the screen before a fight offers it again.
3. **No reason to come back.** The end said nothing about what to try next. Now there is a second dungeon, six endings that each leave a keepsake, a record of what was finished at which depth, and one "Next" line on the first screen and after a run.

## What is new

- The Storm Abbey: two areas and a last fight, 13 rooms, 13 creatures (three of them bosses), 9 events, 3 endings.
- Bridgewright and Drummer.
- Promises at a shrine, shown on the map until they come due.
- A first expedition now starts on Gentle unless you pick otherwise.

## Tested

- 70 rules tests pass, 12 of them new. Two real saves taken from the live version (one in the middle of a fight, one on the map) open and play on.
- A browser check with real clicks and taps passes on desktop, phone and sideways.
- Three whole expeditions played on the real page by the computer player: the full abbey on desktop (Standard), the short mill on a phone and the short abbey sideways (both Gentle). All three were finished. The health shown before ending a turn was right 376 times out of 376. No page errors.
- Whole expeditions by computer players, which are not people. Batches are small, so read them as rough:

| Dungeon | Depth | Player | Finished | Runs |
|---|---|---|---|---|
| Mill, short (a first run) | Gentle | Careless | 88% | 40 |
| Mill, short (a first run) | Gentle | Middling | 100% | 30 |
| Mill, short | Standard | Careless | 13% | 30 |
| Mill, short | Standard | Middling | 100% | 40 |
| Mill, full | Gentle | Careless | 83% | 30 |
| Abbey, short | Gentle | Careless | 83% | 30 |
| Abbey, short | Standard | Middling | 93% | 40 |
| Abbey, full | Gentle | Careless | 90% | 40 |
| Abbey, full | Standard | Middling | 100% | 30 |
| Abbey, full | Deep | Careful | 83% | 12 |

  The short abbey on Standard was measured before its ice rooms got one more late creature. No fight or run went on for ever.
- Every menu looked at on desktop (1280x720), phone (390x844) and sideways (844x390).

## Not tested

- No person has played the abbey.
- The abbey was not timed on screen. "45 to 70 minutes" is worked out from the number of fights.
- Real phones. Phone sizes were checked in a desktop browser.

## Weak spots

1. **The abbey is probably too easy on Standard.** The middling computer player finished 30 of 30. The ice rooms cost little health, though one of them (Hanging Shelves) costs 24%.
2. **Crowded fights are busy to look at.** With eight bodies close together, wind arrows, damage numbers and health bars sit on top of each other, most of all on a phone.
3. Skill cards hold a lot of small text on a phone once a delver has four skills. This was so before.

## Next

Have somebody play the abbey, then decide how hard Standard should be. After that, thin out the numbers and arrows in crowded fights.
