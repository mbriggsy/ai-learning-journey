# How fair the mixes are

**These are simple bots, not people.** Use the numbers to throw out lopsided mixes, not as the odds at your table.

Every size from 3 to 10 has mixes that pass, so there are no exceptions. Nine players has only two and ten only three, all of them near the edge on at least one measure except ten's two-Monster mix. Ten players may have a fifth Regular Crew: with four, only one mix fits, and the crew win 69% of its games.

| Players | Mixes possible | Passed the quick look | Passed again | Kept | Crew win, trained bots | Crew win, sloppy | Crew win, very sloppy | Rounds with no Monster at the table | Crew dealt fewer seats |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 161 | 49 | 52 | 6 | 47% to 59% | 42% to 56% | 35% to 43% | 10% to 17% | 20% |
| 4 | 176 | 44 | 39 | 6 | 52% to 57% | 41% to 47% | 29% to 38% | 0% to 7% | 0% to 11% |
| 5 | 161 | 57 | 57 | 6 | 51% to 60% | 49% to 51% | 35% to 42% | 1% to 7% | 0% to 18% |
| 6 | 121 | 32 | 29 | 6 | 53% to 59% | 41% to 49% | 28% to 36% | 0% to 9% | 0% to 12% |
| 7 | 71 | 20 | 17 | 6 | 52% to 59% | 41% to 53% | 26% to 46% | 1% to 4% | 0% to 17% |
| 8 | 30 | 9 | 8 | 6 | 49% to 59% | 41% to 53% | 27% to 39% | 0% to 5% | 0% |
| 9 | 8 | 2 | 2 | 2 | 59% | 44% to 53% | 28% to 38% | 0% to 2% | 0% |
| 10 | 8 | 3 | 3 | 3 | 55% to 58% | 42% to 50% | 26% to 38% | 0% to 2% | 0% |

- **Pass:** the crew win 40% to 60% with trained bots and with sloppy ones.
- **Sloppy** bots misjudge everyone a little when they vote. **Very sloppy** ones misjudge a lot; that column is a warning, not a test.
- **Quick look:** 6,000 games each way for every mix. **Passed again:** every mix within 12 points of even (at least the closest 8) got bots trained again from scratch and 50,000 fresh games each way. More can pass the second time than the first, because near misses were looked at again too.
- **Kept:** up to six of those where the crew are dealt fewer seats in at most 20% of rounds, rarest missing Monster first (in steps of 10 points), then fewest Regular Crew, then closest to even.
- **Crew dealt fewer seats:** how often Monsters plus Superfan start with more than half the seats.

## Why to doubt this
1. **The crew here are better than any family.** They always tell the truth, work out every deal that fits what was said, and know exactly how often liars tell each lie. When they get sloppier the crew win much less: with very sloppy bots 36 of the 41 kept mixes fall below 40%. Real tables probably lean further toward the monsters than these numbers, though real liars slip up too, which these bots never do.
2. **One round of talk.** Everyone makes one claim in a random order. Nobody asks questions, changes their story, or reads a face.
3. **The monster side is limited too.** They only claim to be crew, and can't plan together, falsely own up, or accuse someone of being the Superfan. Their lies had not fully settled either: in 33 mixes checked, always telling the single best lie, with the crew not adjusting, gained the monster side up to 9 points. (Those were every mix then kept for 3 to 7 players and some for 8. The Night Guard rule below has since replaced five of them, and the five new ones weren't checked this way.) So a mix listed at 47% could really be nearer 40%. Cleverer lies were not tried.

## Where the bots play silly
- **They vote as a block.** With 5 to 8 players, all or all but one of the crew voted for the same player in 84% to 97% of rounds. Each weighs the table's view more than their own, and real people won't agree that neatly.
- **Crew votes can ignore an obvious claim.** A true "I'm the Psychic, that's a Monster" got the accused out 55% of the time in one 3-player mix, 64% in one 5-player mix and 60% in one 7-player mix. At 3 players the same words as a lie worked better: 68%. Two Monsters there simply outvote the one crew member.
- **Monsters who think their card was taken always own up,** and are always believed. They don't even name the other Monster.
- Crew almost never (about 1% of votes or less) vote for someone they themselves know is harmless.

## Three limits added after the first results
- **The crew are dealt fewer seats in at most 20% of rounds** (`MOST_OUTNUMBERED` in `write-mixes.ts`). Preferring rounds where the Monster is rarely missing left 3 and 5 players with only three-Monster mixes. Their win rates were even, but the crew started outnumbered half the time, and at 3 players all three were Monsters in 1 round of 20. The price is at 3 players: no Monster at the table in 10% to 17% of rounds instead of 5%.
- **A fifth Regular Crew, at ten players only.** That turned one lopsided mix into three that pass.
- **No Night Guard without the Brain Thief or the Swap Tech** (`idleGuard` in `write-mixes.ts`, 2026-12-31). Nobody else can move the Guard's card, so the Guard was checking for nothing in one 3-player mix, three of the six 4-player mixes and one 5-player mix. The published rules for this kind of game say the same.

## Every mix the game deals
| Players | Mix | Crew win | Sloppy | Very sloppy | Nobody wins | No Monster at the table | Crew dealt fewer seats |
|---|---|---|---|---|---|---|---|
| 3 | 2 Monsters, Psychic, Brain Thief, Chief, Night Guard | 59% | 56% | 43% | 7% | 10% | 20% |
| 3 | 2 Monsters, Brain Thief, Chief, Night Guard, Regular Crew | 50% | 47% | 37% | 9% | 10% | 20% |
| 3 | 2 Monsters, Swap Tech, Chief, Night Guard, Regular Crew | 56% | 50% | 36% | 6% | 17% | 20% |
| 3 | 2 Monsters, Psychic, Brain Thief, Chief, Regular Crew | 59% | 56% | 43% | 4% | 10% | 20% |
| 3 | 2 Monsters, Brain Thief, Swap Tech, Chief, Regular Crew | 59% | 55% | 42% | 10% | 17% | 20% |
| 3 | 2 Monsters, Swap Tech, Chief, 2 Regular Crew | 47% | 42% | 35% | 12% | 16% | 20% |
| 4 | 2 Monsters, Superfan, Brain Thief, Chief, Night Guard, Regular Crew | 54% | 42% | 29% | 0% | 7% | 11% |
| 4 | 3 Monsters, Brain Thief, Chief, 2 Regular Crew | 57% | 47% | 34% | 0% | 0% | 11% |
| 4 | 3 Monsters, Psychic, Chief, 2 Regular Crew | 56% | 41% | 31% | 0% | 0% | 11% |
| 4 | 2 Monsters, Psychic, Chief, 3 Regular Crew | 52% | 47% | 37% | 7% | 7% | 0% |
| 4 | 2 Monsters, Brain Thief, Chief, 3 Regular Crew | 53% | 47% | 38% | 7% | 7% | 0% |
| 4 | 3 Monsters, Brain Thief, 3 Regular Crew | 57% | 44% | 32% | 3% | 3% | 11% |
| 5 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, Regular Crew | 58% | 51% | 38% | 1% | 7% | 18% |
| 5 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, 2 Regular Crew | 54% | 49% | 35% | 1% | 7% | 18% |
| 5 | 2 Monsters, Superfan, Psychic, Brain Thief, Chief, 2 Regular Crew | 56% | 49% | 35% | 0% | 5% | 18% |
| 5 | 2 Monsters, Superfan, Psychic, Swap Tech, Chief, 2 Regular Crew | 57% | 51% | 37% | 1% | 7% | 18% |
| 5 | 3 Monsters, Swap Tech, Chief, Night Guard, 2 Regular Crew | 60% | 51% | 39% | 1% | 1% | 18% |
| 5 | 2 Monsters, Brain Thief, Chief, Night Guard, 3 Regular Crew | 51% | 50% | 42% | 5% | 5% | 0% |
| 6 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 2 Regular Crew | 57% | 49% | 36% | 0% | 5% | 0% |
| 6 | 3 Monsters, Superfan, Psychic, Brain Thief, Chief, 2 Regular Crew | 59% | 42% | 28% | 0% | 0% | 12% |
| 6 | 3 Monsters, Superfan, Psychic, Swap Tech, Night Guard, 2 Regular Crew | 59% | 41% | 28% | 0% | 1% | 12% |
| 6 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Night Guard, 3 Regular Crew | 54% | 46% | 35% | 1% | 9% | 0% |
| 6 | 2 Monsters, Superfan, Psychic, Swap Tech, Night Guard, 3 Regular Crew | 53% | 46% | 33% | 1% | 8% | 0% |
| 6 | 2 Monsters, Superfan, Psychic, Swap Tech, Chief, 3 Regular Crew | 55% | 46% | 35% | 0% | 5% | 0% |
| 7 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 3 Regular Crew | 52% | 45% | 34% | 0% | 4% | 0% |
| 7 | 2 Monsters, Superfan, Psychic, Brain Thief, Chief, Night Guard, 3 Regular Crew | 55% | 45% | 33% | 0% | 3% | 0% |
| 7 | 2 Monsters, Superfan, Psychic, Swap Tech, Chief, Night Guard, 3 Regular Crew | 56% | 47% | 33% | 0% | 4% | 0% |
| 7 | 3 Monsters, Superfan, Psychic, Swap Tech, Night Guard, 3 Regular Crew | 58% | 41% | 26% | 0% | 1% | 17% |
| 7 | 3 Monsters, Superfan, Brain Thief, Swap Tech, Night Guard, 3 Regular Crew | 59% | 43% | 30% | 0% | 1% | 17% |
| 7 | 2 Monsters, Psychic, Brain Thief, Chief, Night Guard, 4 Regular Crew | 53% | 53% | 46% | 1% | 3% | 0% |
| 8 | 2 Monsters, Superfan, Psychic, Swap Tech, Chief, Night Guard, 4 Regular Crew | 53% | 45% | 32% | 0% | 3% | 0% |
| 8 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 4 Regular Crew | 49% | 43% | 32% | 0% | 3% | 0% |
| 8 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Night Guard, 4 Regular Crew | 58% | 52% | 38% | 1% | 5% | 0% |
| 8 | 3 Monsters, Superfan, Brain Thief, Swap Tech, Chief, 4 Regular Crew | 57% | 41% | 27% | 0% | 0% | 0% |
| 8 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Chief, 4 Regular Crew | 59% | 53% | 39% | 0% | 3% | 0% |
| 8 | 3 Monsters, Superfan, Brain Thief, Swap Tech, Night Guard, 4 Regular Crew | 59% | 44% | 28% | 0% | 1% | 0% |
| 9 | 3 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 4 Regular Crew | 59% | 44% | 28% | 0% | 0% | 0% |
| 9 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Chief, Night Guard, 4 Regular Crew | 59% | 53% | 38% | 0% | 2% | 0% |
| 10 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Chief, Night Guard, 5 Regular Crew | 55% | 50% | 38% | 0% | 2% | 0% |
| 10 | 3 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 5 Regular Crew | 56% | 42% | 27% | 0% | 0% | 0% |
| 10 | 3 Monsters, Superfan, Psychic, Swap Tech, Chief, Night Guard, 5 Regular Crew | 58% | 42% | 26% | 0% | 0% | 0% |

## What was checked first
- **The same rules as the game.** 20,480 practice games (every size, half with scrambled or missing votes) were replayed through `src/game/engine.ts`: same final cards, same things seen in the night, same players out, same winner, every time. All six endings came up. This passed before any percentage was measured.
- **The two rule changes** from the December 28 trial have hand-worked tests: a lone Monster looks at one vat and knows what it saw, and the crew win if only the Superfan goes out when there is no Monster.
- **The bots' reasoning changed with them.** A lone Monster can claim the card it saw, and the crew allow for that. Without a Monster at the table, voting for the Superfan now counts as a way to win, and a "nobody goes" vote counts as safe only if there is no Superfan there to break it.
- **Beliefs match reality:** when bots say 30%, it happens about 30% of the time (within 3 points, on four mixes, with random and learned lies).

## Run it again
From the project folder, with g++ and node 22:
```
g++ -std=c++17 -O3 -march=native -pthread -o /tmp/gary-run sim/run.cpp
g++ -std=c++17 -O3 -march=native -o /tmp/gary-test sim/test.cpp && /tmp/gary-test
/tmp/gary-run replay 20480 | node --experimental-strip-types sim/replay.ts
/tmp/gary-run search 5 3 > sim/results/5.json      # one size at a time: 5 players, 3 processor cores
node --experimental-strip-types sim/write-mixes.ts # writes src/game/mixes.ts, prints the tables above
/tmp/gary-run habits 5 monster superfan psychic thief chief guard crew crew
```
The searches took 14 seconds to 3 minutes a size. Every measured mix, passed or not, is in `sim/results/`.
