# Plan 007: the Copycat

*Final, 2026-12-31, after three blind readers: builder, cheat, family. Written against `74a00dbc5`.*

Briggsy, 2026-12-31: "maybe he just does both right away? Yeah they're hitting more buttons but prolly ok." So the Copycat picks a player, sees the card that player was dealt, counts as it from then on, and gets that card's question in the same night. In those rounds every phone gets two questions.

## What we get
- Card number twelve, dealt in about one round in three, at tables of 4 to 10.
- In those rounds the night has two questions, for everybody. Question 1 is a joke the whole table answers, and the main board tells the outcome at the end. All other rounds stay exactly as they are.
- A new kind of trouble: a second Monster that knows the first, two Quitters, or a stolen card that its new owner can't read.

## The card
| Key | Name | The joke | Side tag | On the main board's list |
|---|---|---|---|---|
| `copycat` | **The Copycat** | The station's cat, in a jumpsuit, with a paper face tied over its own. Nobody hired it. Payroll gave up. | "Any side", its own shape: two cards, one behind the other | Copies a player's card, and counts as it. |

- **Two words, everywhere: it "copied" a card, and it "counts as" that card.** Never "became". On its own card, "To win" says: "Win the way the card you copied wins."
- **The paper face shows it.** Where a screen may say what the Copycat counts as, the page puts that card's face on the paper, with the cat's ears above it. Whoever took the card without knowing sees a "?" on the paper. The words always stand beside it.
- On the board's list it stands between the Quitter and the Clone.

## The rules
Checked against the publisher's rulebook, pages 2, 3 and 6. In step 1 they go into [rules.md](../rules.md), which then decides.

1. The Copycat goes first, before the Monsters. It must look at one other player's card, never a vat. Nothing has moved yet, so it sees the card that player was dealt. The player isn't told.
2. From then on the Copycat card counts as that card until the round is over, wherever it lies and whoever holds it: side, how it wins, and the Safety Officer's rule.
3. What it does in the night depends on what it copied:

| It copied | What it does, and when |
|---|---|
| Psychic, Brain Thief, Swap Tech, Chief | Uses that power at once, before anybody else acts. Not again later. |
| Monster, Superfan, Clone | Acts in that card's turn, as one of them. Monsters and Clones see each other, so there can be three Clones. The Superfan it copied isn't told. |
| Night Guard | Looks at its own card last of all, after the Night Guard. |
| Quitter, Safety Officer, Regular Crew | Nothing more. |

4. **Monsters, the Superfan and the Clones go by the card a player was dealt or copied,** never by a card that has moved. So a Monster that gets copied isn't alone, and doesn't look in a vat.
5. **Whoever ends up with the Copycat card has what it copied,** even when they don't know. A player who gives it away has whatever card they got.
6. **A Copycat dealt to a vat copied nobody.** It counts as Regular Crew if the Chief brings it up. The rulebook says nothing here.
7. A round has at most one Copycat, and none with three players. The rules don't cover two, and the tests never deal two.
8. Out of time: the station picks whatever is missing, the player to copy, the second answer or both.

- **Old promises that change.** "The Psychic sees cards before any swap" gets "except one the Copycat made". The Monsters, the Superfan and the Clones get rule 4.
- **Where we differ from the box,** for the list in `rules.md`: it must look, and use the power it copied (1, 3); a vat's Copycat is Regular Crew (6); the station picks (8).

### The hard cases, worked by hand
Five players. P1 is the Copycat in every row but the last. A small model of these rules, with today's `judge`, gave the same.

| Case | The night | The end |
|---|---|---|
| **Copies the Brain Thief** (P2). P3 is the only Monster, P4 the Psychic, P5 the Superfan | P1 swaps with P3 and gets the Monster. P3 still looks in a vat, and the Superfan sees P3, not P1. P4 looks at P3: The Copycat. P2 swaps with P1 and gets the Monster | P3's Copycat counts as the Brain Thief. P3 goes out: the Monster side wins, P2 and P5 |
| **Copies the Chief** (P2). P3 is the only Monster, Vat 1 holds the other one | P1 swaps with Vat 1. P3 looks in Vat 1: The Copycat. P2 swaps with Vat 1 | P1 is a Monster and doesn't know. P2 holds the Copycat, counts as the Chief: crew |
| **Copies the Chief** (P2), both Monsters in vats, P5 the Superfan | P1 swaps with Vat 1 and brings up a Monster. The Superfan sees none | P1 is a Monster, and neither of them knows. P1 goes: the crew win |
| **Copies the Swap Tech** (P2) | P1 swaps P3 and P4 first. Then P2 swaps P1 and P3 | P3 holds the Copycat, counts as the Swap Tech. P1 has what P4 was dealt |
| **Copies the only Monster** (P3), then the Swap Tech swaps P1 and P5 | P1 and P3 meet. The Superfan sees both | P5 is a Monster and doesn't know. P1 is Regular Crew. P5 goes: the crew win, P1 too |
| **Copies the only Monster** (P3), whose card the Swap Tech gives to the Chief, who puts it in a vat | P1 and P3 meet | P1 still counts as a Monster. The Quitter goes: only the Quitter wins, and a Monster is still aboard |
| **Copies a Clone** (P2), the other Clone is in a vat | P1 and P2 meet | Two Clones, crew |
| **Copies the Quitter** (P2) | Nothing | Each wins only by going out. P2 alone goes: only P2 wins. Both tie: both win |
| **Copies the Safety Officer** (P2) | Nothing | P1 goes out by the votes, having voted for P2, who voted for P3: all three go |
| **Copies the Superfan** (P2), every Monster in a vat | Both see that there are none | One of the two goes, or both: the crew win, both Superfans lose. Somebody from the crew goes: both Superfans win |
| **Copies the Night Guard** (P2), and the Brain Thief takes P1's card | P1 looks last and sees Brain Thief | P1 is the Brain Thief, and sure. The thief holds the Copycat, counts as the Night Guard, and isn't sure |
| **It is in a vat,** and the Chief (P1) swaps with that vat | Everybody still gets two questions | P1 counts as Regular Crew. Until the end nobody is told |

## The night with two questions
**Question 2 opens on every phone at the same moment, 20 seconds after lights out, whoever has answered.** If each phone went on by itself, whoever was still on question 1 would be the Copycat: for everybody else it is a joke, tapped in two seconds.

- **It is one more phase, `copy`, between the deal and the night,** only when the Copycat is among the round's cards, in a vat too. It always lasts its full 20 seconds, so its end tells nobody anything. Then comes the night as it is today, 12 to 45 seconds. Together: 32 to 65 seconds.
- **A phase gives us the rest for free.** A late or double tap carries the old phase number and is ignored. The page is built afresh. A ticked name is sent just before the end. Pauses, naps and restarts work as in every phase, and after a pause everybody has at least 20 seconds again. (Alone on the every-seat page? Stop the clock, and answer for everybody.)
- **When `copy` ends,** the server picks for a Copycat that didn't, notes the card, and only then makes question 2 for everybody. So a Monster that was copied is never told "You are the only Monster here".
- **A phone that sleeps** in question 1 or between the two comes back to question 2, and the night waits for it as today.
- **Old rooms:** a room saved by today's build has no Copycat and plays on. A room saved in `copy` goes back to its lobby if an older build opens it (insight 007).

## What people see
**Question 1.** The page shows only the players, no vats, so nobody mistakes question 2 for the same page. Everything outside the box is the same on every phone.

| Where | Words |
|---|---|
| Main board | "Night. Everyone picks twice." Then: "The Copycat is in this round. Tap the bar on your phone to read question 1, and lock in your answer. Question 2 comes to everyone at once." |
| Every phone | "Question 1 of 2". The bar: "Tap to read question 1". Locked: "Your answer is in. Question 2 comes in a moment." |
| In the box, the Copycat | "Pick a player to copy. You see their card next: keep a straight face. The others are asked who still owes Gary money." |
| In the box, everybody else | "Just for fun: who still owes Gary money? Pick one player. The main board tells at the end." |

- **One joke a round, the same for the whole table:** who still owes Gary money, talks to the vats, never refills the coffee, or ate the emergency cake. The Copycat reads it too, so it can lie about its answer.
- **The payoff** is the last line of the story at the end: "And 4 of you say P3 still owes Gary money." On a tie, or with fewer than two: "And nobody agrees on who still owes Gary money." The Copycat's pick isn't counted.

**Question 2** is the night as it is today, with "Question 2 of 2", "Tap to read question 2", and "Question 2. Everyone picks again." on the board. The Copycat's box says "You copied P2: The Brain Thief", with the paper face, then that card's question. If that card has nothing to choose, it gets that card's usual harmless question.

**In the talk,** after the morning, the second line of the board's sign is: "The Copycat counts as the card it copied. That can be one more Monster."

**What each player is told.** Some of today's sentences would be false in these rounds, so they get a second wording. Rounds without the Copycat keep the old one.

| Who | In a round with the Copycat |
|---|---|
| The Copycat | "You copied P2's card: The Brain Thief." Then the usual sentence for what it did |
| Monsters | "P4 was a Monster too." Alone: today's sentence, which stays true |
| Superfan | "P1 and P4 were Monsters." None: "No player was dealt a Monster." Nothing about where they are |
| Clones | "P2 was a Clone too.", "P2 and P4 were Clones too." Alone: "No other player was dealt the Clone." |
| Psychic | "When you looked, P2 had The Copycat." The same for vats |
| Brain Thief, Night Guard, a Monster at a vat | They see "The Copycat", and nothing about what it copied |

"You ran out of time, so the station chose for you." is said once, and only if the player to copy or a real second answer was missing. A harmless question that ran out says nothing.

**Your card now:**
- **The Copycat:** "It may have been swapped. If it is still The Copycat, you count as The Safety Officer", then that card's side and how it wins, or the Quitter's warning.
- **It copied the Brain Thief:** what the Brain Thief reads today.
- **It copied the Chief:** "You don't know. You took what was in Vat 2 before anybody else moved. It may have been swapped since."
- **It copied the Night Guard:** "You are still The Copycat", counts as the Night Guard. Or the card it has now.
- **Somebody who took it:** "The Copycat, maybe. It may have been swapped since. If it is still The Copycat, find out what it copied: that is your side, and how you win. Ask whoever was dealt it. They may lie."
- **The Night Guard who finds it:** "You are The Copycat", "Any side", and the same advice.

**"To win" lines that change,** because the list of cards is public. With the Superfan also on it, a Superfan who saw no Monster reads: "If no Monster turns up, get somebody thrown out who isn't a Superfan." With the Quitter also on it, the Monster's and the Superfan's lines say "a Quitter".

**The end, on both screens.** Side tag, picture and sentences go by what a card counts as. The airlock says "was The Copycat, counts as The Monster". A small card says "as Monster" under the paper face.
- The story starts: "P1, the Copycat, copied P2's card: the Brain Thief." After that P1 is "the Copycat" in every line. Other second wordings: "saw that they were both Clones", "looked for the other one and found nobody", "looked for Monsters. No player was dealt one. Sad."
- No Monster at the end: "By morning, there was no Monster among you", then as today.
- Two Superfans: "You only lost a Superfan" or "You only lost the Superfans". Two Quitters: "A Quitter wanted out, and wins too." or "Both Quitters wanted out, and win too." If only a Quitter wins: "Somebody wanted to go, and went."

**The narrator** opens these nights with one of four lines of their own: "There is a cat on tonight's list. Nobody hired it." / "Two questions tonight. You are not paid for the extra one." / "Lights out. Whoever let the cat in, let it out." / "Good night. The cat has a badge now. I did not approve it." The sound is the usual lights out, once. Question 2 opens without one.

## Every file that changes
Plans 008 and 006 are merged after this one. **Shared** files get small additions, never a rewrite.

| File | What changes |
|---|---|
| `src/game/roles.ts` (shared) | The role, its words, and a fourth `Side`, `any`. Only the printed card has it, never the verdict |
| `src/game/engine.ts` (shared) | An event `copycat-looks` (seat, target, saw), always the first. `acting`: the deal with the copied card in the Copycat's seat, so the choice functions stay as they are. `resolveNight` takes the seat to copy as an optional last argument. `counted(night)` turns the Copycat into what it counts as, read from that event, or Regular Crew. `judge` stays, and is handed the counted cards |
| `src/game/questions.ts`, `round.ts` (shared) | Question 1 and the jokes. The phase `copy`. On the round one optional thing, `first`: the joke, everyone's answers, the card copied. On the room one optional number, the rounds since the last Copycat: after three, the next deal has one if that table size has a mix with it |
| `src/server/views.ts` (shared) | `You` gets `first` (your own answer to question 1) and `copied` (who and which card; only in the night, only to the Copycat). The fact `copycat-looks`. In the result `counts` on each seat, and the joke with its votes |
| `src/server/room.ts`, `scripts/start.mjs`, new `src/game/mixes-to-try.ts` | With `GARY_CARD=copycat` every round uses a mix that has that card: a measured one, else a hand-written one, else (three players) the usual ones. For tests, and to show Briggsy. Never on the copy the family plays |
| `src/client/words.ts` (shared) | The sentences above. `nowText` and `learnedText` look for facts by type; today `nowText` reads only the first one, and the Copycat has two. `endingText` and `whyText` go by `counts` |
| `src/client/parts.tsx`, `art.ts`, the CSS files | The "Any side" mark and glass, the two pictures, the paper face (its place on each picture is a set of numbers in `art.ts`). `endOf` goes by `counts` |
| `src/client/phone.tsx`, `tv.tsx` (shared) | The page and the sign for `copy`, with the night's painting. The talk sign, the airlock, the ending |
| `src/client/cues.ts`, `lines.ts`, `sound.ts` | The night's sound and hum start with `copy`. The four lines |
| `test/`, `docs/rules.md`, `CLAUDE.md`, `TODO.md` | "How we know it works" below, the rules above, twelve cards |
| Later, step 7: `src/game/mixes.ts`, `sim/` | "Practice games" below |

**What the other two plans need from here.** Computer players (008) answer in `copy` as in the night: the same `choose`, once for each phase number. They need something to say when they hold or claim the Copycat. The cartoon ending (006) needs a scene for `copycat-looks`, and reads `counts`, not `final`, to know who somebody was.

**The hand-written mixes,** each a mix that passed before, with one card changed into the Copycat. All keep plan 005's limits, and all twelve cards are among them. Beside the Copycat:

| Players | Cards |
|---|---|
| 4 | 2 Monsters, Brain Thief, Chief, 2 Regular Crew |
| 5 | 2 Monsters, Swap Tech, Chief, Night Guard, 2 Regular Crew |
| 6 | 2 Monsters, Superfan, Psychic, Brain Thief, Chief, 2 Regular Crew |
| 7 | 2 Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, 2 Regular Crew |
| 8 | 2 Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Night Guard, 3 Regular Crew |
| 9 | 2 Monsters, Quitter, 2 Clones, Psychic, Brain Thief, Chief, 3 Regular Crew |
| 10 | 3 Monsters, Superfan, Psychic, Swap Tech, Chief, Safety Officer, 4 Regular Crew |

## Practice games
**They come after the merge, so nothing waits for them.** Until then only `GARY_CARD` deals the Copycat. This is the biggest part and the least certain: the program knows one player for each power, and a claim has no room for "I copied P2, and then I did this".

**How the bots treat it:**
1. A Copycat that copied a crew card tells the truth: whom it copied, which card, what it then did and saw. One that counts as a Monster, the Superfan or the Quitter lies like that card does.
2. Every liar can also learn "I'm the Copycat": it names a player and a card that sleeps. It is never proof.
3. Whoever took the Copycat says so. They don't know what it counts as, so they vote by what the talk makes likely.
4. The table weighs every deal, and in each one whom a lying Copycat may have copied. That makes it slow.

- **Which mixes are looked at:** measured mixes where the crew won 50% to 70%, with one Regular Crew changed into the Copycat, which costs the crew something. Inside plan 005's limits, with "fewer crew seats in at most 20% of rounds" counted after the copy, that leaves 14 to 29 a size. At most 12 of them, best first, until three pass. Sizes 4 to 8 first, then 9 and 10.
- **Why not at three players:** with two Monsters, at least 35% of rounds would start with fewer crew seats. With one, half the rounds have no Monster at the table.
- **What passes:** plan 005's numbers, three trainings averaged (insight 010), and at most 55% that somebody who taps one vat was dealt a Monster.
- **What the game deals:** today's six mixes a size stay, and up to two with the Copycat are added. A size where none passes gets none, and `sim/RESULTS.md` says so.
- **Before any percentage counts:** 20,000 games again through the real engine, now with the Copycat; beliefs within 3 points on three mixes that have it; the old mixes give their old numbers within 2 points.
- **A mix that is too big must not end the search.** Today one game with over 400,000 possible deals stops the program, and that size's results are lost. A worker catches it and says "too big", the search goes on, and the results are written after every batch. The limit goes to a million. Try it once with a tiny one.
- **What it costs in hours: two to three,** on the 8 workers it uses, at low priority, never while somebody plays. An estimate: today's program takes 0.05 to 0.5 thousandths of a second a game, and a rough copy with the Copycat ran 4 times slower at five players, 12 at eight and 16 at ten. That is about 8 hours of one core, doubled to be safe. Nine and ten players take two thirds of it.

## Its portrait
- One picture, at most two tries, about 12 cents ($7.89 of the $30 is spent). The recipe is `### pair` in `docs/art-log.md`: 3:4, clear background, sent with `psychic-kept.png`.
- **The look:** a scruffy grey station cat standing upright like a person, in a mustard crew jumpsuit two sizes too big, sure that nobody has noticed. Over its face, on a string, a flat square of cream paper, facing us straight on, with a clumsy human smile in crayon and two holes its yellow eyes look through. The ears stick up above the paper, whiskers poke out at both sides. One paw holds the crayon. Blank name tag, no words. The prompt names no show and no known cat.
- **The paper must be flat and as wide as the head,** because the page puts other faces on it. If it comes out tilted, the page tilts its own. Cream, not white, so a held card doesn't light up its holder's face.
- It is cut with `C:/wt/gary-art/cards.py`, whose output folder must be changed: today it writes into `C:/wt/gary-build`. `log.py` there has the same fault. No new ending pictures: it uses those of the card it counts as.

## Build order
1. **The rules.** `rules.md`, roles, engine, the hard cases as tests, and Regular Crew's picture as a marked stand-in so that it compiles. Then the second engine, by a helper who sees only `rules.md`, `test/second-engine.ts` and a page of names and formats. *Done when 2,000 games a size agree.*
2. **The night with two questions.** Questions, round, views, their tests, `GARY_CARD` and the hand-written mixes. *Done when the round and secrecy tests pass, with and without the Copycat.*
3. **The screens and the narrator's lines.** *Done when `pnpm photos` passes on made-up rooms.*
4. **The portrait and the paper face.** *Done when the cat stands beside the other eleven and doesn't stick out in size, brightness or color, and each of the eleven faces sits well on its paper.*
5. **Whole games in the browser:** `pnpm play` and `pnpm photos`, each once as it is and once with `GARY_CARD=copycat`.
6. **The whole-file review,** with somebody trying to learn a secret card from a phone or the board. Then distill, then the message to whoever leads `sag/look`. **Merge here;** 008 and 006 go on.
7. **The practice games,** then `mixes.ts`, `sim/RESULTS.md`, and step 5 once more. Merged on its own; from then on the family gets the Copycat. Between step 1 and here `node sim/check.mjs rules` refuses to run, because it knows only eleven cards.

## How we know it works
- **`agree.test.ts`:** at most one Copycat in a mix. Each of the eleven cards must get copied; the Copycat must change hands, be brought up from a vat, copy a Monster on its own, and look last both as itself and as another card. **`engine.test.ts`:** every row of the hard cases, written from the rules.
- **`round.test.ts`:** `copy` lasts its 20 seconds with nobody, somebody or everybody done, and isn't cut short after a pause. A late tap for question 1 doesn't answer question 2. Time runs out in question 1, in 2 and in both. A restart, a nap and a dropped phone in `copy`. A round without the Copycat never enters it. Never more than three rounds in a row without it, when the size has one.
- **`views.test.ts`:** the scrambling test also runs in `copy` and the night after it, over a deck that always has the Copycat, kept apart so the old tests don't move. Changing only what the Copycat counts as changes nobody else's phone, not even that of whoever holds the card.
- **`now.test.ts`:** only the Night Guard, and a Copycat that copied it, are told their card. Each second wording appears with the Copycat on the list and never without it. A thief who steals from a Copycat that copied the Chief makes nothing on that phone false. The station "chose for you" only when it did. Only the Quitter wins with a Copycat Monster aboard.
- **`cues.test.ts`:** one lights-out sound in a night with two questions.
- **`mixes.test.ts`,** the hand-written mixes too: at most eight mixes a size, one Copycat, none at three players, at most eight kinds, the one-vat limit measured on question 2.
- **`photos.mjs`:** a shut phone is the same letter for letter for every card in `copy`, open and locked, and in the night after it. The box keeps one height within each question. The fullest "what you know" (copied the Swap Tech, two long names, out of time) on the smallest phone, the paper face at every size, and the ending with ten players, the joke's line and "as Safety Officer". Its real tables answer question 1 when there is one.
- **`play.mjs` and `kit.mjs`:** practice phones and the browser game answer in `copy` too. With `GARY_CARD` set, the run waits only for the cards those mixes hold. Only the Copycat's phone may hold `copied`, and only in the night.
- **Once, not kept:** the same seeded rounds without a Copycat, played by the old and the new code, give every screen the same words and cards. And each new rule gets broken on purpose: a test must go red (insight 008).
- **Somebody must look at:** the portrait next to the others; one whole Copycat round on the every-seat page, asking "is it clear what I am now?" for the Copycat and for whoever took its card.

## What could go wrong
- **An old sentence is false in the new rounds** (insight 009). In step 3, read every "to win" line, dawn line, story line and ending aloud as each of the other eleven cards.
- **Twenty seconds feel long to a quick table, or short to a slow reader.** Somebody who misses question 1 loses only a joke, or a blind pick the station makes for them. It is one number to change. Watch for it the first time the family plays.
- **The bots never get the Copycat right.** If their beliefs still miss after a second try, the hand-written mixes are dealt, one a size, and `sim/RESULTS.md` says that they weren't measured. The family's evening is then the test.
- **A page on the old build goes blank when it meets the new card.** Swap between rounds, and reload every screen first, as last time.

## Briggsy's calls, with the default we build on
1. **Name and look.** Default: the Copycat, the station's cat with a paper face. Or: a new hire dressed as a bad copy of the whole crew at once.
2. **Question 2 opens for everyone at once,** 20 seconds after lights out. Default: that. Or each phone goes on by itself: quicker, but the table can see who is still on question 1, and that is the Copycat.
3. **How often.** Default: two extra mixes a size, and never more than three rounds in a row without it. That makes about one round in three.
4. **Three players.** Default: no Copycat there.
5. **Whoever takes its card isn't told what it counts as.** Default: that, as in the box. Finding out is the fun.

## Left out on purpose
Two Copycats in a round; copying a card in a vat; the cat in the group paintings; a new ending picture or sound effect for it; bots that set a trap with it; any paid thing but the portrait.

## What the readers found
**Builder**
- The Copycat that copied the Chief was told something that could be false: it has its own text now.
- "There were none", the Clone's lines and two Superfans could turn false: each has a second wording. The headline "The Superfan wins" stays, because it is the round's name.
- `GARY_CARD` had nothing to deal before the search, and never at three players: hand-written mixes, then the usual ones.
- `photos.mjs` would hang on question 2: a phase ends by itself, and its real tables answer question 1.
- The phone couldn't tell which answer was missing, and nothing kept the copied card: `You.first`, and `first` on the round.
- The practice games held up all three builds: they come after the merge, with half the mixes.
- One mix that is too big ended the whole search: it is noted and skipped, and results are written after every batch.

**Cheat**
- Whoever was still on question 1 was the Copycat: question 2 opens everywhere at once. A longer shortest night wasn't needed on top: it is 32 seconds now.
- Whom the Superfan and the Monsters see after an early swap had two answers: rule 4, and two hard cases.
- Four sentences were false: fixed with the builder's. The Superfan's is shorter than proposed, because a copied Monster was always dealt to somebody.
- Two Superfans were steered into losing: a new line for both.
- "Only the player who was dealt it knows" is false when others saw it: "only" is gone.

**Family**
- Question 2 looked like question 1 again, so a slow player might answer it unread: another page, another bar, and a board that changes with them. A button that waits until the bar was opened was refused, because now nobody's page changes under their own tap.
- Question 1 was a chore: one joke for the table, told at the end.
- "What am I now?" had several answers: "copied" and "counts as" only, and the paper face.
- The table was never told about one more Monster: the talk sign says it.
- A whole evening could pass without the card: at most three rounds in a row.
- News in the middle of the night shows on a face: "keep a straight face", and everybody is reading at that moment.
- 90 seconds instead of 75: refused. Question 2 has today's 45 seconds to itself.
- "Dealt or copied" puzzled everybody who read it: cut.
- The narrator ignored the cat: four lines.
