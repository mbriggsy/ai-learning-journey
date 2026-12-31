# Plan 005: three new cards

*Locked 2026-12-31, after three blind readers: rules, build and leaks, practice games.*

Briggsy chose them on 2026-12-31: one who wins only by being thrown out, one who takes the player they voted for out with them, and a pair who know each other. Eleven kinds of card in all. This plan is rules, words and fair odds. The look belongs to plan 004, so the only screen changes here are the ones the new rules can't be understood without.

The rules are in [rules.md](../rules.md), already changed. That file decides; this one says how it gets built.

## The cards
| Key in the code | Name, for now | The joke | Side | On the main board's list |
|---|---|---|---|---|
| `leaver` | **The Quitter** | Hates this job. The airlock is quicker than the paperwork. | Nobody's | Wins by going out. Crew still need a Monster. |
| `dragger` | **The Safety Officer** | Invented the buddy system. Nobody leaves this station alone. | Crew | Goes out? So does whoever they voted for. |
| `pair` | **The Clone**, always two | The vats grow people too. Each says the other one is the copy. | Crew | Told who the other one is, if anyone is. |

Names are Briggsy's call and he may change them. So the keys say what a card does, never its name; a name is written once, in `CARD` in `src/game/roles.ts`, and every sentence that needs it reads it from there. Other names on offer: the Lifer or the Short-Timer; the Clinger or the Janitor; the Roommate or the Ex (one word that also works after "the other").

## What people see
- **Card and side.** The Quitter's tag says "Nobody's side", with its own shape (an open door) beside the crew's shield and the Monsters' teeth. Same pill, same colors: today the sides differ by shape and word only.
- **To win.** Quitter: "Go out of the airlock. Nothing else counts." (Being taken along counts too, so never "thrown out".) Safety Officer: the crew's line, then "If this card goes out, so does whoever you voted for." Clone: the crew's line.
- **The Monster's and the Superfan's "to win" lines change in a round that has the Quitter,** or they would steer their own players into losing: "Don't let a Monster go out of the airlock, or the Quitter." and "Protect the Monsters. Get thrown out for them if you must. Don't let the Quitter go out." The card list is public, so this gives nothing away. The Superfan who saw no Monster keeps today's line, which stays true.
- **The night.** None of the three has a choice, so each gets a harmless question like every other sleeper. The Clone's begins "You hear about the other Clone at dawn. Play along:". The other two get the usual "You sleep tonight."
- **What a Clone learned:** "P3 was dealt the other Clone." or "The other Clone was in a vat." As dealt, before any swap, as for the Monsters. A Clone who ran out of time is not told that the station chose for them: there was nothing to choose.
- **Your card now:** no change to who is told what. For the Quitter, dealt or stolen: "If it is still The Quitter, you are on nobody's side and win only by going out of the airlock. If it was swapped away, going out may lose you the round."
- **The vote on the main board:** in a round with the Safety Officer, one more line after the rule about most votes: "Safety Officer out? So is whoever they voted for."
- **The votes on the main board:** a player taken along didn't lose the vote, so they are not marked "Out" there. The next screen, "Out of the airlock", says "went along with P1", also when three or more go out (that layout hides every `<p>` today).
- **The end.** Only the Quitter wins: "The one person who wanted to go, went.", then "No Monster went out, but that doesn't count now." when one is still aboard, or that there was no Monster among you. The Quitter wins beside somebody: the usual ending, plus "The Quitter wanted out, and wins too." Somebody was taken along: a sentence says who and by whom.
- **The night's replay:** "P2 and P4 saw that they were both dealt the Clone." or "P2, the Clone, looked for the other one. It was still in a vat."
- **Stand-ins:** three small drawings in the code, like the Psychic's eye, and the "nobody wins" picture for "The Quitter wins". No paid art. sag-3 draws the real ones.

## Rules in code
- `src/game/roles.ts`: three roles; `Side` gains `nobody`. The order in `ROLES` is the order on the main board: Monster, Superfan, Quitter, Clone, Psychic, Brain Thief, Swap Tech, Chief, Night Guard, Safety Officer, Regular Crew.
- `src/game/engine.ts`: one new night event, `pair-meets` with the seats dealt a Clone (one seat means the other card is in the vats), between the Superfan's and the Psychic's. `judge` first works out who went out by the votes, then adds those taken along until nobody new goes, then decides who wins. `out` is in seat order.
- `Verdict` gains the winner `leaver`, the reason `leaver-out` (whenever the winner is `leaver`, with or without a Monster at the table), and an **optional** `taken`: who was taken along and by whom. Optional because a room saved at the result screen by today's build has no such field, and Briggsy's room is kept through swaps.
- `src/server/views.ts`: a player in `pair-meets` is told the other seats in it and nothing more. The result gives each seat `takenBy: number | null`, always compared with `null`: seat 0 is a real answer, and usually the captain.
- `src/client`: today anything that isn't crew is called "Monster side" (`SideTag` in `parts.tsx`, `nowText` in `words.ts`), a card without a picture gets the Regular Crew patch (`Face`), and the ending loads `/art/win-<winner>.webp` (`tv.tsx`, `phone.tsx`). Each becomes a full table over sides, cards or winners, and so does the list of facts that came from a choice (`learnedText`), so the compiler asks next time.
- `src/game/questions.ts`: the Clone's opening line. Nothing else: a harmless question already takes its shape from this round's cards.

## Tests, and what each one catches
- **Second engine** (`test/second-engine.ts`): extended by a helper who sees `docs/rules.md`, that file, and a page of names and formats, never `src/` or this plan. 2,000 random games a table size, repeats of any card included. Who was taken along and by whom is compared, not only counted, and a tie is judged from the votes alone. A Clone finding another, a Clone finding none, every new ending and "taken along" must each come up.
- **Hand-worked cases** in `test/engine.test.ts`, each written from the rules: the Quitter alone, with a Monster, with the Superfan and no Monster, with the Superfan and a safe Monster; the Safety Officer taking a Monster, the Quitter, somebody already going, nobody, and another Safety Officer; a Safety Officer card that changed hands.
- **Secrecy** (`test/views.test.ts`, `test/play.mjs`): or these tests stay green without ever dealing a new card. `test/helpers.ts` gets a third deck a size that starts with the new cards; the test collects every card dealt to a seat and needs all of them. `play.mjs` has no deck of its own, so it does the same with the cards in `MIXES` and plays on until each has reached a player.
- **Words** (`test/now.test.ts`): the Quitter's side; the Monster's line with and without the Quitter; every fact told to a player who never tapped.
- **Old rooms** (`test/views.test.ts`): a room saved at the result screen without `taken` still draws, for the main board and a phone.
- **Mixes** (`test/mixes.test.ts`): Clones come as two or none; never all three new characters; never more than eight kinds of card, the most the main board has been photographed with.
- **Photos** (`test/photos.mjs`): eight kinds with the longest new lines; each new card face up, in its night question and in "what you know", also taken by the Brain Thief; votes, airlock (two out, and five out) and ending with somebody taken along by the player in seat 0; the Quitter's ending; the longest ending there is: the Superfan wins, the Quitter too, and somebody was taken along.
- **Break it on purpose:** each new rule gets broken once, and a test must go red.

## Practice games
**One program, in JavaScript, on this laptop.** The old one is C++ and needs a compiler this laptop doesn't have. Checking this plan, a reader carried it over to JavaScript, with the new cards in. On the old cards it gives the old program's numbers to the last digit for 444 of 720 mixes. The rest differ, most likely by rounding that flips a vote now and then, and then by all the training after it: at most 1.8 points in the long look at the 41 mixes the game deals. So that becomes `sim/gary.mjs` and the C++ goes (git keeps it). The files in `sim/results/` stay as they are: today's mixes keep the numbers they have.

**How the bots treat the new cards:**
1. **Clones** tell the truth: who was dealt the other one, or nobody. A liar who claims to be a Clone always says the other one is in the vats, and is a tenth as likely to say it once somebody else has claimed to be one.
2. **The Safety Officer** says so, and votes like any crew member.
3. **The Quitter** is a fifth kind of liar. They don't know who the Monsters are, so they may accuse one by accident. They learn which claims get them out, counting only rounds where they still hold the card. "I'm the Quitter" is one of the lies every liar can learn, the Quitter too, and never counts as proof.
4. **Nobody admits to picking up the Quitter,** just as nobody admits to a Monster: not the Brain Thief, not the Night Guard. A Psychic who made up what they saw may name it.
5. **People act on what they think they hold now,** not on what they were dealt. Whoever thinks they are the Quitter votes for the player least likely to go, so as not to push anybody past themselves; but when the table agrees to throw out nobody they join in, because breaking that vote gains them nothing. A Monster who may have become the Quitter doesn't own up. While there is a Monster to protect, the monster side treats a likely Quitter like a fellow Monster and doesn't vote for them.

**Which mixes are looked at:** one or two of the three new characters, one to three Monsters, the old cards at most once each, up to four Regular Crew (five at ten players), at most eight kinds of card, and three limits worked out from the counts before anything is measured:
- the crew are dealt fewer seats than the Monsters and the Superfan in at most 20% of rounds, as today; the Quitter doesn't count as crew;
- no Night Guard without somebody to move the card, as today;
- **new:** no player is dealt a Monster in at most 20% of rounds. Without this, the only four-player mixes with the Quitter that pass have one Monster, and a third of their rounds have none at the table.

The list is worked through best first (rarest missing Monster, then fewest Regular Crew, taking the six ways to combine the new characters in turn) until every character has enough passing mixes. It is not worked through to the end: that would take hours and only find more of the same.

**What passes:**
- the crew win 40% to 60%, with trained bots and with sloppy ones, as today;
- the monster side win at least 25% with trained bots and 30% with sloppy ones. (The first draft said 30% for both. The reader measured a sample, and that left four players without a Quitter.)
- the Quitter: when a player ends the round holding it, they win 10% to 50% of the time, both ways, and at least as often as somebody with a crew card goes out.

Every mix that comes close is measured with bots trained three times over, and the three are averaged: one training can land several points from the next, and a search finds the lucky ones. (From the review. The first picks at three and four players had passed only by luck.)

**And one limit against a tell** (from the review): somebody seen tapping one vat was dealt a Monster at most 55% of the time, the most in any mix so far. With no Chief and few sleepers it would have been 85% in one mix that passed everything else.

**What the game deals:** up to six mixes a table size, as today. Up to three of today's mixes, best first. Then, for each new character, the best passing mix that has them; one that is best for two characters counts for both. Then the next best new ones until there are six, then today's. So about half the rounds use a new card, and in a third to a half of all rounds somebody is dealt one. If a character has no passing mix at a size, the table in `sim/RESULTS.md` says so; the limits don't bend.

**Checks before any percentage counts:**
- 20,000 games, old mixes and new, replayed through the real engine: same cards, same looks (the Clones' too), same players out and taken along, every winning seat the same. Every reason in `Verdict` must come up, and a Quitter winning beside the crew.
- Beliefs within 3 points of what really happens on mixes with each new card, also "I hold the Quitter" and "that player holds the Quitter"; the truth is never ruled out.
- The old mixes give the old numbers again, within 2 points.
- What the bots do, not only the score: over a size's passing mixes, a Quitter who still holds the card goes out more often than somebody with a crew card.

`sim/RESULTS.md` says what the bots still can't do, and how often a Safety Officer really takes somebody along. Two Monsters posing as the Clones together was tried: it cost the crew less than a point, against bots who expect it. A family that doesn't will lose more.

## Order
1. This plan, checked by three blind readers, then locked.
2. Rules, server and words here; the second engine by its helper.
3. The practice games, and their results become `src/game/mixes.ts`.
4. Photos and whole games in the browser with the new mixes.
5. A whole-file review, one of the reviewers trying to learn a secret card from a phone or the main board.
6. Lessons, the project's TODO, `ready/new-cards`, and a message to sag-3, which says: swap only between rounds, and reload the main board and every phone first. A page still running the old build goes blank when it meets a card it doesn't know, and in the deal that happens only to whoever holds one. Going back to an older build means a new room.

## Not in this plan
The copycat; any redrawn screen; paid art; changes to the clock, the talk or the vote.
