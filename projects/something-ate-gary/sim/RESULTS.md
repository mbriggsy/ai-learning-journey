# How fair the mixes are

**These are simple bots, not people.** Use the numbers to throw out lopsided mixes, not as the odds at your table.

Every size from 3 to 10 has mixes that pass, so there are no exceptions. Each size has old mixes and mixes with one or two of the newest characters: the Quitter, the Clones and the Safety Officer. Every new character has a mix at every size.

| Players | Old mixes possible | Passed | New mixes looked at | Passed | Kept | Crew win, trained bots | Crew win, sloppy | Monster side win | Crew win, very sloppy | Rounds with no Monster at the table | Crew dealt fewer seats |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 161 | 52 | 33 | 11 | 6 | 47% to 59% | 44% to 56% | 30% to 41% | 36% to 43% | 10% to 17% | 20% |
| 4 | 176 | 39 | 76 | 7 | 6 | 54% to 58% | 41% to 48% | 26% to 46% | 29% to 36% | 0% to 11% | 11% |
| 5 | 161 | 57 | 72 | 8 | 6 | 53% to 58% | 47% to 51% | 30% to 46% | 35% to 38% | 5% to 7% | 18% |
| 6 | 121 | 29 | 60 | 8 | 6 | 54% to 59% | 41% to 49% | 30% to 43% | 28% to 36% | 0% to 5% | 0% to 12% |
| 7 | 71 | 17 | 72 | 8 | 6 | 52% to 59% | 44% to 48% | 28% to 48% | 32% to 34% | 0% to 4% | 0% to 17% |
| 8 | 30 | 8 | 108 | 8 | 6 | 49% to 59% | 41% to 52% | 29% to 51% | 28% to 38% | 0% to 5% | 0% to 12% |
| 9 | 8 | 2 | 116 | 11 | 6 | 53% to 59% | 41% to 53% | 31% to 47% | 26% to 40% | 0% to 2% | 0% |
| 10 | 8 | 3 | 104 | 8 | 6 | 51% to 59% | 42% to 50% | 35% to 45% | 25% to 40% | 0% to 4% | 0% |

- **Pass:** the crew win 40% to 60% with trained bots and with sloppy ones. A mix with a new character must also leave the monster side at least 25% (trained) and 30% (sloppy), and a player who ends up holding the Quitter must win 10% to 50% of the time, and at least as often as somebody with a crew card goes out.
- **Sloppy** bots misjudge everyone a little when they vote. **Very sloppy** ones misjudge a lot; that column is a warning, not a test.
- **How they were looked at:** 6,000 games each way, then a longer look at the ones that came close: bots trained again from scratch and 50,000 fresh games each way. The new mixes get three separate trainings and their average (20,000 games at eight players and up); the old ones had one. The old mixes were all looked at. The new ones were worked through best first until every character had enough that pass, or its list ran out (the Quitter at four players: two pass). The numbers here come from trainings whose seeds lay close together, so the three share many of their dice. Tried once with seeds far apart, the numbers stayed within half a point. `pool.mjs` spreads them now.
- **Kept:** up to three old mixes; then for each new character the best mix that has them; then the next best new ones up to six. "Best" is the rarest missing Monster first (in steps of 10 points), then the fewest Regular Crew, then the closest to even.
- **"Monster side win"** counts the Superfan's lone win. **"Quitter wins, holding it"** is out of the players who hold that card at the end. **"Taken along"** is how often a Safety Officer took somebody out with them.
- **Crew dealt fewer seats:** how often Monsters plus Superfan start with more seats than the crew. The Quitter counts for neither.

## Why to doubt this
1. **The crew here are better than any family.** They always tell the truth, work out every deal that fits what was said, and know exactly how often liars tell each lie. When they get sloppier the crew win much less: with very sloppy bots 46 of the 48 mixes the game deals fall below 40%. Real tables probably lean further toward the monsters than these numbers, though real liars slip up too, which these bots never do.
2. **One round of talk.** Everyone makes one claim in a random order. Nobody asks questions, changes their story, or reads a face.
3. **The monster side is limited too.** They only claim to be crew or the Quitter, and can't plan together, falsely own up, or accuse someone of being the Superfan. Their lies had not fully settled either: in 33 mixes checked, always telling the single best lie, with the crew not adjusting, gained the monster side up to 9 points. (Those were every mix then kept for 3 to 7 players and some for 8. The Night Guard rule below has since replaced five of them, and the five new ones weren't checked this way.) So a mix listed at 47% could really be nearer 40%. Cleverer lies were not tried.
4. **Two Monsters never pose as the two Clones.** It was tried, against a crew that expects it, and cost them less than a point. A family that doesn't expect it will lose more.
5. **Nobody votes with the Safety Officer in mind.** Everyone believes an honest one, so they rarely go out, and somebody is seldom taken along. Real tables throw out the wrong person far more often.

6. **At three players, a tap somebody saw can say too much.** In half of the 3-player mixes, seeing whether a neighbor tapped a player or a vat makes one card certain for somebody in about 1 round of 6. At four players it is at most 1 in 25, at five and six never. It is a limit of so few cards, not of one mix, so nothing was changed.

## Where the bots play silly
- **They vote as a block.** With 5 to 8 players, all or all but one of the crew voted for the same player in 84% to 97% of rounds. Each weighs the table's view more than their own, and real people won't agree that neatly.
- **Crew votes can ignore an obvious claim.** A true "I'm the Psychic, that's a Monster" got the accused out 55% of the time in one 3-player mix, 64% in one 5-player mix and 60% in one 7-player mix. At 3 players the same words as a lie worked better: 68%. Two Monsters there simply outvote the one crew member.
- **Monsters who think their card was taken always own up,** and are always believed. They don't even name the other Monster.
- Crew almost never (about 1% of votes or less) vote for someone they themselves know is harmless.

## Limits added after the first results
- **The crew are dealt fewer seats in at most 20% of rounds** (`MOST_OUTNUMBERED` in `write-mixes.ts`). Preferring rounds where the Monster is rarely missing left 3 and 5 players with only three-Monster mixes. Their win rates were even, but the crew started outnumbered half the time, and at 3 players all three were Monsters in 1 round of 20. The price is at 3 players: no Monster at the table in 10% to 17% of rounds instead of 5%.
- **A fifth Regular Crew, at ten players only.** That turned one lopsided mix into three that pass.
- **No Night Guard without the Brain Thief or the Swap Tech** (`idleGuard` in `write-mixes.ts`, 2026-12-31). Nobody else can move the Guard's card, so the Guard was checking for nothing in one 3-player mix, three of the six 4-player mixes and one 5-player mix. The published rules for this kind of game say the same.
- **No player is dealt a Monster in at most 20% of rounds** (new mixes only, `newMixes` in `gary.mjs`). Without it, the only four-player mixes with the Quitter that passed had a single Monster, and a third of their rounds had none at the table.
- **One tapped vat may not give a Monster away** (new mixes only, `vatTell`): somebody seen tapping one vat was dealt a Monster at most 55% of the time, the most in any old mix. One mix that passed everything else would have made it 85%.
- **The monster side's 25% was first 30%,** also with trained bots. It was lowered after a first sample, because no four-player mix with the Quitter reached it.
- **One training was not enough.** The first Quitter mixes picked for three and four players had passed by luck: trained six more times, neither passed once. The old mixes were picked on one training, so some of those may owe their place to luck as well.

## Every mix the game deals
| Players | Mix | Crew win | Sloppy | Very sloppy | Monster side win | Quitter wins, holding it | Taken along | Nobody wins | No Monster at the table | Crew dealt fewer seats |
|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 2 Monsters, Psychic, Brain Thief, Chief, Night Guard | 59% | 56% | 43% | 34% |  |  | 7% | 10% | 20% |
| 3 | 2 Monsters, Brain Thief, Chief, Night Guard, Regular Crew | 50% | 47% | 37% | 41% |  |  | 9% | 10% | 20% |
| 3 | 2 Monsters, Swap Tech, Chief, Night Guard, Regular Crew | 56% | 50% | 36% | 38% |  |  | 6% | 17% | 20% |
| 3 | 2 Monsters, 2 Clones, Psychic, Chief | 54% | 50% | 38% | 39% |  |  | 7% | 10% | 20% |
| 3 | 2 Monsters, 2 Clones, Chief, Safety Officer | 56% | 52% | 43% | 36% |  | 16% | 8% | 10% | 20% |
| 3 | 2 Monsters, Quitter, Brain Thief, Chief, Safety Officer | 47% | 44% | 40% | 30% | 38% | 18% | 1% | 10% | 20% |
| 4 | 2 Monsters, Superfan, Brain Thief, Chief, Night Guard, Regular Crew | 54% | 42% | 29% | 46% |  |  | 0% | 7% | 11% |
| 4 | 3 Monsters, Brain Thief, Chief, 2 Regular Crew | 57% | 47% | 34% | 43% |  |  | 0% | 0% | 11% |
| 4 | 3 Monsters, Psychic, Chief, 2 Regular Crew | 56% | 41% | 31% | 44% |  |  | 0% | 0% | 11% |
| 4 | 2 Monsters, Superfan, 2 Clones, Psychic, Chief | 58% | 46% | 33% | 42% |  |  | 0% | 6% | 11% |
| 4 | 2 Monsters, Superfan, Brain Thief, Chief, Night Guard, Safety Officer | 58% | 48% | 36% | 42% |  | 6% | 0% | 7% | 11% |
| 4 | 2 Monsters, Quitter, Swap Tech, Chief, 2 Regular Crew | 55% | 44% | 33% | 26% | 26% |  | 5% | 11% | 11% |
| 5 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, Regular Crew | 58% | 51% | 38% | 41% |  |  | 1% | 7% | 18% |
| 5 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, 2 Regular Crew | 54% | 49% | 35% | 45% |  |  | 1% | 7% | 18% |
| 5 | 2 Monsters, Superfan, Psychic, Brain Thief, Chief, 2 Regular Crew | 56% | 49% | 35% | 44% |  |  | 0% | 5% | 18% |
| 5 | 2 Monsters, Superfan, 2 Clones, Swap Tech, Chief, Night Guard | 53% | 47% | 35% | 46% |  |  | 1% | 7% | 18% |
| 5 | 2 Monsters, Superfan, Quitter, Brain Thief, Swap Tech, Chief, Safety Officer | 55% | 48% | 36% | 32% | 25% | 8% | 0% | 7% | 18% |
| 5 | 2 Monsters, Superfan, Quitter, Psychic, Brain Thief, Chief, Safety Officer | 55% | 47% | 36% | 30% | 27% | 7% | 0% | 5% | 18% |
| 6 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 2 Regular Crew | 57% | 49% | 36% | 43% |  |  | 0% | 5% | 0% |
| 6 | 3 Monsters, Superfan, Psychic, Brain Thief, Chief, 2 Regular Crew | 59% | 42% | 28% | 41% |  |  | 0% | 0% | 12% |
| 6 | 3 Monsters, Superfan, Psychic, Swap Tech, Night Guard, 2 Regular Crew | 59% | 41% | 28% | 41% |  |  | 0% | 1% | 12% |
| 6 | 2 Monsters, Superfan, Quitter, 2 Clones, Brain Thief, Swap Tech, Chief | 54% | 46% | 32% | 32% | 22% |  | 0% | 5% | 12% |
| 6 | 2 Monsters, Superfan, Quitter, 2 Clones, Psychic, Swap Tech, Chief | 55% | 46% | 32% | 32% | 21% |  | 0% | 5% | 12% |
| 6 | 2 Monsters, Superfan, Quitter, Brain Thief, Swap Tech, Chief, Night Guard, Safety Officer | 55% | 49% | 35% | 30% | 23% | 4% | 0% | 5% | 12% |
| 7 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 3 Regular Crew | 52% | 45% | 34% | 48% |  |  | 0% | 4% | 0% |
| 7 | 2 Monsters, Superfan, Psychic, Brain Thief, Chief, Night Guard, 3 Regular Crew | 55% | 45% | 33% | 45% |  |  | 0% | 3% | 0% |
| 7 | 2 Monsters, Superfan, Psychic, Swap Tech, Chief, Night Guard, 3 Regular Crew | 56% | 47% | 33% | 43% |  |  | 0% | 4% | 0% |
| 7 | 2 Monsters, Superfan, Quitter, 2 Clones, Brain Thief, Swap Tech, Chief, Night Guard | 54% | 47% | 32% | 32% | 20% |  | 0% | 4% | 0% |
| 7 | 2 Monsters, Superfan, Quitter, 2 Clones, Psychic, Swap Tech, Chief, Night Guard | 58% | 48% | 34% | 29% | 20% |  | 0% | 4% | 0% |
| 7 | 3 Monsters, Superfan, Quitter, Brain Thief, Swap Tech, Chief, Night Guard, Safety Officer | 59% | 44% | 34% | 28% | 20% | 5% | 0% | 0% | 17% |
| 8 | 2 Monsters, Superfan, Psychic, Swap Tech, Chief, Night Guard, 4 Regular Crew | 53% | 45% | 32% | 47% |  |  | 0% | 3% | 0% |
| 8 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 4 Regular Crew | 49% | 43% | 32% | 51% |  |  | 0% | 3% | 0% |
| 8 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Night Guard, 4 Regular Crew | 58% | 52% | 38% | 42% |  |  | 1% | 5% | 0% |
| 8 | 3 Monsters, Superfan, Quitter, 2 Clones, Brain Thief, Swap Tech, Chief, Night Guard | 59% | 41% | 28% | 29% | 17% |  | 0% | 0% | 12% |
| 8 | 2 Monsters, Superfan, 2 Clones, Brain Thief, Chief, Night Guard, Safety Officer, 2 Regular Crew | 54% | 43% | 31% | 46% |  | 1% | 0% | 2% | 0% |
| 8 | 2 Monsters, Superfan, Quitter, 2 Clones, Psychic, Brain Thief, Night Guard, 2 Regular Crew | 53% | 43% | 28% | 32% | 21% |  | 0% | 5% | 0% |
| 9 | 3 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 4 Regular Crew | 59% | 44% | 28% | 41% |  |  | 0% | 0% | 0% |
| 9 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Chief, Night Guard, 4 Regular Crew | 59% | 53% | 38% | 41% |  |  | 0% | 2% | 0% |
| 9 | 3 Monsters, Superfan, Quitter, 2 Clones, Brain Thief, Swap Tech, Night Guard, 2 Regular Crew | 58% | 41% | 26% | 31% | 15% |  | 0% | 0% | 0% |
| 9 | 2 Monsters, Quitter, 2 Clones, Psychic, Brain Thief, Chief, Night Guard, 3 Regular Crew | 53% | 49% | 40% | 31% | 19% |  | 1% | 2% | 0% |
| 9 | 2 Monsters, Superfan, 2 Clones, Brain Thief, Swap Tech, Chief, Night Guard, 3 Regular Crew | 54% | 46% | 33% | 46% |  |  | 0% | 2% | 0% |
| 9 | 2 Monsters, Superfan, 2 Clones, Psychic, Brain Thief, Chief, Safety Officer, 3 Regular Crew | 53% | 43% | 32% | 47% |  | 1% | 0% | 2% | 0% |
| 10 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Chief, Night Guard, 5 Regular Crew | 55% | 50% | 38% | 45% |  |  | 0% | 2% | 0% |
| 10 | 3 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 5 Regular Crew | 56% | 42% | 27% | 44% |  |  | 0% | 0% | 0% |
| 10 | 3 Monsters, Superfan, Psychic, Swap Tech, Chief, Night Guard, 5 Regular Crew | 58% | 42% | 26% | 42% |  |  | 0% | 0% | 0% |
| 10 | 2 Monsters, Quitter, 2 Clones, Brain Thief, Swap Tech, Chief, Night Guard, 4 Regular Crew | 51% | 48% | 40% | 35% | 16% |  | 1% | 2% | 0% |
| 10 | 2 Monsters, Superfan, Quitter, 2 Clones, Psychic, Brain Thief, Swap Tech, 4 Regular Crew | 51% | 45% | 32% | 39% | 14% |  | 0% | 4% | 0% |
| 10 | 3 Monsters, Superfan, Psychic, Swap Tech, Chief, Safety Officer, 5 Regular Crew | 59% | 42% | 25% | 41% |  | 1% | 0% | 0% | 0% |

## The Copycat: a rougher look (2026-12-31)
**Take these numbers as 5 points either way.** The bots here are simpler about the Copycat than about any other card. It plays as the card it copied and talks as if it had been dealt that one. The table weighs every card it may have copied. Nobody says "I'm the Copycat, and I copied you", sets a trap with it, or asks whom it copied. A real table will, so the crew probably do a little better than this.

Eighteen mixes written by hand, two or three for each size, got the long look: three trainings, then 50,000 games each way (20,000 at eight players and up). `node sim/run.mjs copycat` plays them again. Up to two that pass are dealt at each size: the best, and the best of the other kind (with or without the Quitter, the Clones or the Safety Officer). At ten players only one passes: in the other, the Quitter wins too rarely. There is none with three players. A mix with the Copycat counts twice when the next round is drawn.

| Players | Mix | Crew win | Sloppy | Very sloppy | Monster side win | Quitter wins, holding it | No Monster at the table | |
|---|---|---|---|---|---|---|---|---|
| 4 | 2 Monsters, Copycat, Brain Thief, Chief, 2 Regular Crew | 53% | 46% | 38% | 41% |  | 6% | dealt |
| 4 | 2 Monsters, Copycat, 2 Clones, Chief, Regular Crew | 56% | 48% | 38% | 38% |  | 6% | dealt |
| 4 | 2 Monsters, Copycat, Swap Tech, Chief, Safety Officer, Regular Crew | 57% | 50% | 42% | 34% |  | 9% |  |
| 5 | 2 Monsters, Copycat, Swap Tech, Chief, Night Guard, 2 Regular Crew | 49% | 44% | 34% | 45% |  | 7% | dealt |
| 5 | 2 Monsters, Quitter, Copycat, 2 Clones, Psychic, Swap Tech | 58% | 50% | 36% | 25% | 23% | 11% |  |
| 5 | 2 Monsters, Copycat, 2 Clones, Chief, Safety Officer, Regular Crew | 58% | 55% | 48% | 38% |  | 4% | dealt |
| 6 | 2 Monsters, Superfan, Copycat, Psychic, Brain Thief, Chief, 2 Regular Crew | 54% | 42% | 30% | 46% |  | 3% | dealt |
| 6 | 2 Monsters, Superfan, Copycat, 2 Clones, Brain Thief, Swap Tech, Chief | 57% | 47% | 35% | 43% |  | 5% | dealt |
| 7 | 2 Monsters, Superfan, Copycat, Brain Thief, Swap Tech, Chief, Night Guard, 2 Regular Crew | 50% | 41% | 31% | 50% |  | 4% | dealt |
| 7 | 2 Monsters, Superfan, Copycat, Psychic, Brain Thief, Swap Tech, Night Guard, 2 Regular Crew | 60% | 51% | 37% | 40% |  | 6% |  |
| 7 | 2 Monsters, Superfan, Copycat, 2 Clones, Brain Thief, Swap Tech, Chief, Night Guard | 57% | 48% | 36% | 43% |  | 4% | dealt |
| 8 | 2 Monsters, Superfan, Copycat, Psychic, Brain Thief, Swap Tech, Night Guard, 3 Regular Crew | 57% | 48% | 35% | 43% |  | 5% | dealt |
| 8 | 2 Monsters, Quitter, Copycat, 2 Clones, Psychic, Brain Thief, Night Guard, 2 Regular Crew | 55% | 50% | 35% | 27% | 18% | 6% | dealt |
| 9 | 2 Monsters, Quitter, Copycat, 2 Clones, Psychic, Brain Thief, Chief, 3 Regular Crew | 53% | 48% | 35% | 35% | 12% | 2% | dealt |
| 9 | 2 Monsters, Superfan, Copycat, Psychic, Brain Thief, Swap Tech, Night Guard, 4 Regular Crew | 54% | 47% | 33% | 46% |  | 5% | dealt |
| 9 | 2 Monsters, Superfan, Copycat, Brain Thief, Swap Tech, Night Guard, Safety Officer, 4 Regular Crew | 48% | 40% | 30% | 52% |  | 4% |  |
| 10 | 2 Monsters, Superfan, Copycat, 2 Clones, Psychic, Brain Thief, Swap Tech, 4 Regular Crew | 54% | 46% | 33% | 46% |  | 4% | dealt |
| 10 | 2 Monsters, Quitter, Copycat, 2 Clones, Psychic, Brain Thief, Swap Tech, 4 Regular Crew | 56% | 53% | 40% | 34% | 9% | 4% |  |

`node sim/check.mjs rules` plays them through the real engine too. It skips one known difference: a lone Monster looking in the vat that a copied Chief has just used. The bots see that vat as it was dealt.

## What was checked first
- **The same rules as the game.** 20,480 practice games (every size, old mixes and new, half with scrambled or missing votes) are replayed through `src/game/engine.ts`: same final cards, same things seen in the night, same players out and taken along, every winning seat the same. Every ending came up.
- **Beliefs match reality:** when bots say 30%, it happens about 30% of the time (within 3 points, on six mixes, with random and learned lies), also for "I hold the Quitter" and "that player holds the Quitter". The true deal is never ruled out.
- **The same numbers as before.** Until 2026-12-31 this was a C++ program. The 41 mixes it had picked, played again by this one: 13 the same to the digit, the worst 1.8 points off. The likely reason is rounding: one flipped vote changes all the training after it.

## Run it again
From the project folder, with nothing but node:
```
node sim/check.mjs rules      # and: beliefs, old
node sim/run.mjs search 5     # one table size at a time, into sim/results/5-new.json
node sim/run.mjs copycat      # the eighteen with the Copycat, half an hour, into sim/results/copycat.json
node sim/write-mixes.ts       # writes src/game/mixes.ts, prints the tables above
node sim/run.mjs show 5 1 3 monster monster leaver dragger psychic thief crew crew
```
`sim/results/N.json` holds the old mixes as the C++ program measured them, and `N-new.json` the new ones. It runs on half the processor cores at low priority; `GARY_WORKERS=4` changes that.
