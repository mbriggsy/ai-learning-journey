---
title: The Copycat - Plan
type: feat
date: 2026-12-31
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
deepened: 2026-12-31
---

# The Copycat - Plan

Paths are relative to `projects/something-ate-gary/`. Code was read at `c1709dfb5`, which has the painted version's review fixes in it.

## Goal Capsule

- **Objective:** a twelfth character that copies another player's card and plays as it in the same night, and no phone, main board, sound or clock shows who has it. One clue is left: who locks question 2 last (Scope Boundaries).
- **Authority:** `CLAUDE.md` first, then `docs/rules.md` once U1 has changed it, then this plan.
- **Stop and ask Briggsy:** only for a second paid thing beyond the portrait (KTD10). Everything else has a default here.
- **Delivery:** one branch, `sag/copycat`, merged once into `sag/look` by the session that leads it.

---

## Product Contract

### Summary

The Copycat picks a player, sees the card that player was dealt, counts as it until the round is over, and uses its power the same night. In a round with the Copycat on its card list, every phone gets two questions. All other rounds stay as they are. At tables of 4 to 10 it is on the list in about four rounds of ten, and in somebody's hand in about one of four.

### Problem Frame

It is the only character that must see something before it can choose, and a second turn for one phone would give its owner away. Briggsy, 2026-12-31: "maybe he just does both right away? Yeah they're hitting more buttons but prolly ok."

### Key Decisions

- **Both steps happen in one night** (session-settled: user-directed, chosen over leaving the card out until it could have a second night turn: one night stays one night). Governs R1, R3.
- **Every phone gets a second question in those rounds** (session-settled: user-directed, chosen over only the Copycat tapping twice: nobody can spot who is still tapping). Governs R8.
- **Whoever takes its card isn't told what it counts as.** Our default; the TODO had it open. Finding out is the fun, and the box game doesn't tell them either. Governs R12.

### Requirements

**The rules** (checked against the publisher's rulebook, together with the worked nights below)

- R1. The Copycat goes first, before the Monsters. It must look at one other player's card, never a vat. The player isn't told.
- R2. From then on the Copycat card counts as the copied card until the round is over, wherever it lies and whoever holds it: its side, how it wins, and the Safety Officer's rule.
- R3. What it does in the night depends on what it copied:

  | It copied | What it does, and when |
  |---|---|
  | Psychic, Brain Thief, Swap Tech, Chief | Uses that power at once, before anybody else acts |
  | Monster, Superfan, Clone | Acts in that card's turn, as one of them. Monsters and Clones see each other. The Superfan it copied isn't told |
  | Night Guard | Looks at its own card last of all, after the Night Guard |
  | Quitter, Safety Officer, Regular Crew | Nothing more |

- R4. Monsters, the Superfan and the Clones go by the card a player was dealt or copied, never by a card that has moved. A Monster that was copied isn't alone, so it doesn't look in a vat.
- R5. A Copycat dealt to a vat copied nobody and counts as Regular Crew.
- R6. A real round has at most one Copycat, and none with three players.
- R7. When time runs out, the station picks what is missing: the player to copy, the second answer, or both.

**The night**

- R8. When the Copycat is on the round's public card list, also when it lies in a vat, every phone gets two questions. Otherwise the night is as today.
- R9. Question 1 lasts its full 20 seconds, whoever has answered, also after a pause, a nap or a restart.
- R10. No phone and no board gets anything about question 2, or about what was copied, before question 1 is over.
- R11. Question 1 is one joke for the whole table, and the board tells its outcome at the end. The Copycat is asked whom to copy, and is told what the others are asked. Its pick isn't counted in the joke.

**Secrets**

- R12. The player who was dealt the Copycat always knows what it counts as. Nobody else is told before the result, whatever they hold, beyond what Monsters, Clones and the Superfan see in their turn (R3).
- R13. A sentence with a second wording changes because the Copycat is on the public list, never because of what happened.

**What people see**

- R14. During the talk, the board and the phone warn the table about the Copycat, with the sentences under "In the talk and the vote".
- R15. No sentence on a screen is false or loses somebody the round. The words are in "The words" below.
- R16. At the end, both screens show what the Copycat counts as, in words and with a picture.

**Which rounds**

- R17. Only mixes that pass plan 005's limits in the practice games are dealt. A size where none passes gets no Copycat.
- R18. A Copycat mix counts twice when the next round's mix is drawn. With two such mixes at a size, nobody ever holds the card in about one five-round evening in five. Without this it would be two in five.
- R19. A round without the Copycat has the same questions, words and clocks as before.
- R20. A switch deals only Copycat rounds, for tests, for showing Briggsy, and for an evening when the family wants the cat. `swap.ps1` clears it, so it never gets into the family's copy by accident.

### Acceptance Examples

P1 is the Copycat in every row but the last. All of them become tests in U1.

| | Covers | The night | The end |
|---|---|---|---|
| AE1 | R2, R3, R4 | Copies the Brain Thief (P2). P3 is the only Monster, P4 the Psychic, P5 the Superfan. P1 swaps with P3 and gets the Monster. P3 still looks in a vat, and the Superfan sees P3. P4 looks at P3: The Copycat. P2 swaps with P1 and gets the Monster | P1 holds the Brain Thief. P3 holds the Copycat, which counts as the Brain Thief. P3 goes out: the Monster side wins, P2 and P5 |
| AE2 | R3, R4 | Copies the Chief (P2). Both Monsters are in vats, P5 is the Superfan. P1 swaps with Vat 1 and brings up a Monster. The Superfan sees none | P1 is a Monster and nobody knows. P1 goes out: the crew win |
| AE3 | R3 | Copies the Swap Tech (P2). P1 swaps P3 and P4 first, then P2 swaps P1 and P3 | P3 holds the Copycat, which counts as the Swap Tech. P1 holds what P4 was dealt |
| AE4 | R2, R4 | Copies the only Monster (P3). They see each other. The Swap Tech swaps P1 and P5, who was Regular Crew | P5 is a Monster and doesn't know. P1 is Regular Crew. P5 goes out: the crew win, P1 too |
| AE5 | R2 | Copies the only Monster (P3). The Swap Tech gives P3's card to the Chief, who puts it in a vat | Every Monster card is in a vat, and P1 still counts as a Monster. The Quitter goes out: only the Quitter wins |
| AE6 | R2 | Copies the Quitter (P2). P3 is a Monster. Nothing moves | P2 alone goes out: only P2 wins. Both tie: both win |
| AE7 | R2 | Copies the Safety Officer (P2). Nothing moves | P1 goes out by the votes and had voted for P2, who had voted for P3: all three go |
| AE8 | R3, R4 | Copies the Superfan (P2). Every Monster is in a vat. Both see that there are none | Only Superfans go out: the crew win. Somebody from the crew goes out: both Superfans win |
| AE9 | R3, R12 | Copies the Night Guard (P2). The Brain Thief takes P1's card. P1 looks last and sees the Brain Thief | P1 is the Brain Thief and knows it. The thief holds the Copycat and isn't told that it counts as the Night Guard |
| AE10 | R5, R8 | The Copycat is in Vat 2. The Chief (P1) swaps with it. Every phone still had two questions | P1 counts as Regular Crew |

### Scope Boundaries

**Left out:** two Copycats in a round; copying a card in a vat; the cat in the group paintings; a new ending picture or sound effect; bots that say whom they copied, or set a trap with it.

**Considered and not built:**
- *A fixed length for question 2 as well.* It would hide who locks last, but costs every Copycat round about 25 more seconds. KTD8 covers it only when everybody is done within 20. Change this if somebody at the table spots the Copycat that way.
- *Question 2 waiting the whole clock for a phone that went dark during the deal.* The code waits only for a phone that was here the phase before. This one gets 20 seconds.
- *New words in the lobby's rules (`phone.tsx`) and in the Clone's one-line power.* The lobby has no card list to go by, and "the other one" reads fine with two.

---

## The words

Every row holds only when the Copycat is on the public list (R13). Without it, today's wording stays, letter for letter. Two verbs everywhere: it **copied** a card and **counts as** it. Never "became".

**The card.** Key `copycat`, listed between the Quitter and the Clone. Name "The Copycat". Side tag "Any side", with its own shape: two cards, one behind the other. On the board's list: "Copies a player's card, and counts as it." To win: "Win the way the card you copy wins."

**The night**

| Where | Question 1 | Question 2 |
|---|---|---|
| Board, heading | "Night. Everyone picks twice." | "Question 2. Everyone picks again." |
| Board, below | "The Copycat is on the list. Tap the bar on your phone to read question 1, and lock in your answer." | Today's sentence |
| Phone, heading | "Question 1 of 2" | "Question 2 of 2" |
| Phone, bar | "Tap to read question 1" | "Tap to read question 2" |
| Phone, cover over the shut box | "Question 1" | "Question 2" |
| Phone, after locking | The names, the tick and the button's color stay as they were, but taps on names do nothing. Only the box shuts | Today's |
| Phone, button when done | "Done. Question 2 comes next." | Today's |
| In the box, the Copycat | "Pick a player to copy. You see their card next: keep a straight face. The others are asked who still owes Gary money." | Top row: the copied card's plain face and "You count as The Brain Thief". Then that card's question |
| In the box, everybody else | "Just for fun: who still owes Gary money? Pick one player. The main board tells at the end." | As today |

- The jokes: who still owes Gary money, talks to the vats, never refills the coffee, or ate the emergency cake.

**In the talk and the vote**
- Board, talk sign, once the morning is over: "What were you dealt? What did you do? The Copycat may be one more Monster."
- Phone, talk page, right under "You win or lose with the card you hold **now**", where every phone shows it without scrolling: "The Copycat goes first, and counts as the card it copied. That can be one more Monster. If it came from a vat, it is crew."
- Board, vote sign: "**No Monster among you?** Then throw out nobody: everyone votes to their left." Today's "Every Monster in the vats?" makes the crew lose AE5.

**What each player learned**

| Who | Words |
|---|---|
| The Copycat, first | "You copied P2's card: The Brain Thief." Or: "The station had you copy P2's card: The Brain Thief." Then the usual sentence for what it did. If there is none, only this, never "You slept through it". A second answer that mattered and never came, on this phone: "The station chose for you." |
| Monsters | "P4 started out as a Monster too." / "P4 and P5 started out as Monsters too." |
| Superfan | "P1 and P4 started out as Monsters." None: "No player was dealt a Monster." |
| Clones | "P2 started out as a Clone too." / "P2 and P4 started out as Clones too." Alone: "No other player was dealt a Clone." |
| Psychic | "When you looked, P2 had The Copycat." / "When you looked, Vat 1 held … and Vat 2 held …" |

**Your card now**

| Who | Words |
|---|---|
| The Copycat, normally | "It may have been swapped" / "If it is still The Copycat, you count as The Safety Officer, on the Crew side." Then how that card wins. For the Quitter: "… you count as The Quitter, on nobody's side, and win only by going out of the airlock. If it was swapped away, going out may lose you the round." |
| It copied the Brain Thief | What the Brain Thief reads today |
| It copied the Chief | "You don't know" / "You took what was in Vat 2 before anybody else moved. It may have been swapped since." / today's last line |
| It copied the Night Guard | Still its own card: "You are The Copycat" / "You count as The Night Guard. Nothing moved after you looked." / how the Night Guard wins. Another card: as the Night Guard reads today |
| A Brain Thief who took it | "The Copycat, maybe" / "It may have been swapped since." / "If it is still The Copycat, you win the way the card it copied wins. Find out which, before you say you have it." |
| A Night Guard who finds it | "You are The Copycat" / "Nothing moved after you looked." / "To win: the way the card it copied wins. Find out which, before you say you have it." |
| Every Night Guard | "Nothing moved after you looked." instead of "You looked last. Nothing moved after that." |

**How a card wins**
- Every crew card, and the first half of both of the Safety Officer's lines: "Get a Monster thrown out, or nobody if none is among you."
- With the Quitter on the list too, the Monster's and the Superfan's lines say "a Quitter".
- A Superfan who saw no Monster: "If no Monster turns up, get somebody thrown out who isn't a Superfan."
- A Superfan card picked up in the night: "Protect the Monsters. If none is among you, get somebody thrown out who isn't a Superfan." With the Quitter on the list: "Keep Monsters and Quitters in. No Monster? Get out anybody but a Superfan."

**The end**
- The story's first line: "P1, the Copycat, copied P2's card: the Brain Thief." Or: "The Copycat was in Vat 2. It copied nobody." In the lines after that, P1 is just "P1", never "the Psychic".
- Story lines: "saw that they both started out as Monsters" (or "all"; the same for Clones), "saw that P3 started out as a Monster", "looked for Monsters. No player was dealt one. Sad.", "looked for the other one and found nobody."
- The story's last line, the joke: "And 4 of you say P3 still owes Gary money." If nobody got two votes, or two players tie: "The table can't agree on who still owes Gary money."
- No Monster at the end: "By morning, there was no Monster among you", then as today.
- Only Superfans out: "You lost nobody but Superfans. Acceptable."
- Quitters out beside another winner: "Every Quitter who went out wins too." If only Quitters win, the headline is "A Quitter wins", then "A Quitter got out, meaning to or not."
- Airlock: the name, then a line of its own, "counts as The Monster". On the phone's ending, the same line under "Dealt" and "At the end". Small cards on the board: "as Monster" **instead of** "Copycat", slightly smaller. The vats stay plain "Copycat": nobody wins from a vat.

**The narrator** opens these nights with one of four lines of their own: "There is a cat on tonight's list. Nobody hired it." / "Two questions tonight. You are not paid for the extra one." / "Lights out. Whoever let the cat in, let it out." / "Good night. The cat has applied for a badge. I did not approve it."

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Question 1 is a phase of its own, `copy`, between `deal` and `night`.** The phase number then makes a late or double tap harmless, and pauses, naps and restarts come with it. Letting each phone go on by itself would show who is still on question 1. `phaseDeadline` must return `endsAt` for `copy`, as it does for the talk. An equal shortest and longest time isn't enough: after a pause the phase would end early only when everybody had answered, and tell the table so.
- KTD2. **The engine works on the "acting" deal: the copied card put in the Copycat's seat.** One helper in `engine.ts`, `acting()`, makes it. `choiceNeeded`, `isLegalChoice`, `randomChoice` and `questionFor` then need no Copycat case. Cards that move keep the printed card.
- KTD3. **One function says what a card counts as.** `countsAs(card, copied)` in `src/game/roles.ts`: a card counts as itself; the Copycat as what was copied, or as Regular Crew. `judge` takes only counted cards, and its type leaves the Copycat out, so that a call with printed cards fails the typecheck. Otherwise it gives a wrong winner and turns no test red.
- KTD4. **The round gets one optional field, `first`.** It is `{ joke, answers?, copied? }`: the joke from the deal on, the other two once `copy` ends. `copied` is `{ seat, card, byStation }`, or null when the Copycat lies in a vat. It holds the card itself, not a look at that seat. Optional, because saved rooms don't have it.
- KTD5. **What was copied has two ways out.** The Copycat's own phone gets `copied` as stored, only for the seat that was dealt the card, and only from the night on. The result gets `copied` as a card: null when it lay in a vat, and left out in a round without the Copycat, so that the ending's texts need no card list. The joke's outcome is left out there too. On every other phone `copied` is missing, not null, so old samples and exact checks still hold. The event `copycat-looks` is left out of `learned()`, so `nowText` and `learnedText` can go on reading the other facts as they do.
- KTD6. **Rough practice-game bots choose the mixes, before the merge.** The Copycat plays as the card it copied, and the table weighs every card it may have copied. All eighteen candidates passed a short look, some of them close to a limit. Bots that also claim whom they copied would take hours more. Hand-written mixes would put an invented number into `src/game/mixes.ts`.
- KTD7. **The switch is `GARY_CARD=copycat`,** passed on by `scripts/start.mjs` with its own `--var`, as `GARY_IP` is. `scripts/swap.ps1` adds it to the settings it already clears. Where a size has no such mix, the usual ones are dealt.
- KTD8. **The shortest night is 20 seconds in a Copycat round, not 12.** Everybody else could plan since the deal. The Copycat learns its power when question 2 opens, so it would often be the last to lock, and the morning would come on its tap. 20 is as long as question 1, and one number to change. A Copycat night lasts 40 to 65 seconds; today's lasts 12 to 45.
- KTD9. **The second engine is written by a helper who never sees this plan.** It opens only `docs/rules.md`, `test/second-engine.ts` and a page of names and formats, nothing else in the repo: two engines with KTD2's trick would share its mistakes.
- KTD10. **The picture: one portrait, two tries at most, about 12 cents.** The Copycat wears a paper face over its own. On the two endings the page draws a cream, bordered square on that paper with the copied card's face in it (mock: `C:/wt/gary-notes/plan-007/paper-mock.png`, good from about 50 px up). Everywhere else the plain cat stands, or in the night box the copied card's plain face.

### How it runs

```mermaid
stateDiagram-v2
    [*] --> deal
    deal --> copy: Copycat on the public list
    deal --> night: otherwise
    copy --> night: always after 20 s
    night --> talk: all locked and 20 s gone (12 s without the Copycat), or 45 s
    talk --> vote
    vote --> result
```

**When `copy` ends, in one step:**
1. If a player was dealt the Copycat and picked nobody, the station picks one, and `byStation` is true.
2. `first` takes the answers as they came, without the station's pick, and what was copied.
3. `picks` is emptied. `enter()` doesn't do that today, and an old answer would count as question 2's.
4. Question 2 is made for everybody from the acting deal, and replaces question 1. So a Monster that was copied is never told "You are the only Monster here".
5. The night begins.

### Assumptions

Nobody confirmed these. Briggsy hears them with the result (Definition of Done):
- **The name.** Our working name, not ruled on. The same publisher's vampire game has a Copycat that does nearly the same. Tell him in one line before U7 paints, default "keep it", and don't wait.
- The look: the station's cat with a paper face.
- The longer night (KTD8), how often it comes up (R18), none with three players, and that whoever takes the card isn't told.

### Risks

- **Going back to an older build in a Copycat round needs a new room:** it doesn't know the card. Rooms saved by today's build open in the new one in every phase. After a swap to the new build, reload every screen first.
- **The narrator's line picker counts five phases a round** (`sound.ts`); a Copycat round has six, so now and then a line comes back early. Accepted: correct the comment there.

### For the two builds that merge after this one

- **Computer players (plan 008):** answer in `copy` as in the night, once for each phase number, from the question they were sent. They need something to say when they hold, see or claim the Copycat.
- **The cartoon ending (plan 006):** a scene for `copycat-looks`, and what somebody *was* comes from KTD3's function, not from the printed card.

---

## Implementation Units

### U1. The rules and the engine

- **Goal:** the rules page and the engine know the Copycat.
- **Requirements:** R1 to R7, AE1 to AE10, KTD2, KTD3.
- **Dependencies:** none.
- **Files:** `docs/rules.md`, `src/game/roles.ts`, `src/game/engine.ts`, `src/client/art.ts`, `src/client/parts.tsx` (`SIDES`), `src/client/words.ts` (only what the compiler asks for), `src/game/round.ts`, `test/engine.test.ts`, `test/agree.test.ts`, `test/views.test.ts`, `test/second-engine.ts` (only the key `copycat` in its `Role`).
- **Approach:**
  1. `docs/rules.md` first, in its own commit, because U2 is written from it: the card, R1 to R7, the new order of turns, and "The Psychic sees cards before any swap" gets "except one the Copycat made". Then correct what turns false there, or the page contradicts itself and U2 is written from it: the Monster and the Superfan (lines 14, 15) go by who was dealt or copied a Monster, not by who is "among the players"; a Clone alone (17) says nothing about the vats; everyone acts on the card they were dealt "or copied" (27); "no Monster among the players" (50) means that no player's card counts as one, wherever the Monster cards lie. Under "where we differ": it must use the power it copied, none with three players, the station picks. The box doesn't say what a vat's Copycat is; here it is crew. The line about only the Superfan going out becomes "one or both".
  2. `roles.ts`: the role, its words, and a fourth `Side`, `any`. Only the printed card has it; after counting, nothing does.
  3. `engine.ts`: the event `copycat-looks` (seat, target, saw), always the first, then the turns as in R3. `resolveNight` takes the copied seat as an optional last argument and throws if a dealt Copycat has none, or a seat that isn't another player.
  4. `round.ts`: KTD4's `first` as a type, and the vote's `judge` call gets cards counted with what was copied, so that U4 only has to fill it.
  5. Regular Crew's pictures stand in for the cat until U7, marked as such.
  6. Keep the old tests honest and green: until U2, `randomMix` in `agree.test.ts` leaves the Copycat out. In `views.test.ts`, "every card was in a hand" and "every event was learned" leave it out for good; U4 has its own loop for it.
- **Test scenarios:** AE1 to AE10 as one table, written from the rules: final cards, who saw what, who wins. Copying yourself, a vat or a missing seat throws.
- **Verification:** all ten rows are green.

### U2. The second engine agrees

- **Goal:** an engine written from the rules page alone gives the same nights and endings.
- **Requirements:** R1 to R7, KTD9.
- **Dependencies:** U1.
- **Files:** `test/second-engine.ts`, `test/agree.test.ts`.
- **Approach:**
  1. This session wires `agree.test.ts`; the helper of KTD9 writes the engine. It extends `second-engine.ts` and returns what the Copycat counts as, for seats and vats. The page of names offers: the copied seat as an argument, and a result line for what was copied. The `L14`-style notes there point at lines in `rules.md`, so the helper renumbers them.
  2. The second engine's verdict uses its own counted cards, never the real engine's.
  3. `randomMix` keeps the first Copycat it draws and turns the others into Regular Crew.
- **Test scenarios:** `MUST_HAPPEN` gets, at sizes where it can: each of the eleven cards copied; the only Monster copied; the Copycat changes hands; the Chief brings it up from a vat; a Copycat that copied the Night Guard looks once at itself and once at another card; one that counts as the Quitter goes out, and one that counts as the Safety Officer.
- **Verification:** 2,000 games a size agree, then 100,000 a size once.

### U3. Mixes that are fair enough

- **Goal:** each size from 4 to 10 gets one or two measured mixes with the Copycat, or none.
- **Requirements:** R6, R17, KTD6.
- **Dependencies:** U1 and U2. Its games can run while U4 to U7 are built, but commit `mixes.ts` after U5: until then `now.test.ts` and the server can't play those mixes.
- **Files:** `sim/gary.mjs`, new `sim/copycat.mjs`, `sim/pool.mjs`, `sim/run.mjs`, `sim/check.mjs`, `sim/write-mixes.ts`, new `sim/results/copycat.json`, `sim/RESULTS.md`, `src/game/mixes.ts`, `test/mixes.test.ts`, `test/now.test.ts`.
- **Approach:** all of it was built once on copies, with a stand-in for U1's engine: `C:/wt/gary-notes/plan-007/u3-trial/`.
  1. Copy its six files over `sim/`. They hold every change to the game, the pool, the run, the checks and the writer, and the eighteen candidates (`CANDIDATES` in `copycat.mjs`). `check.mjs` there calls a stand-in, `counted`: use KTD3's function.
  2. Run `node sim/check.mjs rules` and `beliefs`, then `node sim/run.mjs copycat`, then `node --experimental-strip-types sim/write-mixes.ts`. Not `search`: that is the old job, and takes hours.
  3. `check.mjs rules` skips one known difference: a lone Monster looking at the vat a copied Chief has just used. The bots see that vat as dealt.
  4. `write-mixes.ts` adds up to two passing mixes at the **end** of each size's list, because `lastMix` stores a position: the best, then the best of the other kind (with or without a Quitter, Clones or Safety Officer).
  5. `now.test.ts` plays the real mixes, so it must pick a player to copy when the Copycat was dealt.
  6. `RESULTS.md`: every candidate from `sim/results/copycat.json`, passed or not, marked as rough (about 5 points either way), and what was left out.
- **Execution note:** 20 to 30 minutes on 8 workers at low priority, never while somebody plays on port 8787.
- **Test scenarios:** `mixes.test.ts`: at most eight mixes a size; at most one Copycat in a mix, none at three players; the one-vat limit counted on the acting deal.
- **Verification:** `node sim/check.mjs rules`, `beliefs` and `old` pass with the limits written in them. The diff of `src/game/mixes.ts` has only added lines.

### U4. The night with two questions

- **Goal:** the server runs the new night and leaks nothing.
- **Requirements:** R7 to R13, R18 to R20, KTD1, KTD4, KTD5, KTD7, KTD8.
- **Dependencies:** U1.
- **Files:** `src/game/questions.ts`, `src/game/round.ts`, `src/server/views.ts`, `src/server/room.ts`, `scripts/start.mjs`, `scripts/swap.ps1`, `src/client/cues.ts` (only so that it compiles; U6 does the sound), `test/helpers.ts`, `test/round.test.ts`, `test/views.test.ts`.
- **Approach:** the compiler finds only three of the places that must know `copy`. The others, by hand:
  1. `round.ts` `advance`: without a case for `copy` the loop in `step` never ends and the server hangs. The case does the five steps in "How it runs".
  2. `round.ts` `advance`, the other cases: at the end of `night`, `choiceNeeded` and `randomChoice` get the acting deal, and `resolveNight` the printed one with the copied seat. The vote is counted since U1.
  3. `round.ts` `phaseDeadline`: KTD1, and KTD8's 20 seconds for the night.
  4. `round.ts` `choose`: let answers in during `copy`.
  5. `round.ts` `startRound`: question 1 for everybody when the Copycat is on the list, and R18's draw. A size without a Copycat mix must draw exactly as before.
  6. `views.ts`: `questions[seat]` goes out in every phase but the deal. That is right only because question 1 stays there until `copy` ends. Never leave it empty: `phoneView` would throw.
  7. `views.ts`: KTD5, and the joke's outcome in the result: which joke, who, and how many. Never who answered what.
  8. `room.ts`, `start.mjs` and `swap.ps1`: KTD7.
- **Test scenarios:**
  - `helpers.ts`: a second table of decks, `copycatMixes`, kept apart so that no seeded test deals differently. Its players answer in `copy` too.
  - The phase loops already in `round.test.ts` (order of phases, pause, nap, restart) also run over `copycatMixes`, with two numbers of their own: any pause in `copy` gives back 20 seconds, and the shortest night is 20.
  - `copy` ends at 20 seconds with nobody, some and all done. Paused at 15 seconds with all done, it still has 20 seconds after the resume.
  - Time runs out in question 1, in question 2, and in both. After `copy`, `picks` is empty and the question is question 2.
  - An answer to question 1 that arrives after the 20 seconds, in the step that ends `copy`, counts for question 1 and isn't in `picks`.
  - In `deal` and `copy`, `round.questions` holds nothing but the two texts of question 1.
  - The joke's outcome: the Copycat's pick and missing answers aren't counted. A tie, or nobody with two votes, gives none.
  - The only Monster is copied: its question 2 is a harmless one.
  - Played through to the end: a Copycat that counts as the Monster goes out, and the crew win.
  - A room saved without `first` opens in every phase.
  - `views.test.ts`, a second scramble loop over `copycatMixes` in `deal`, `copy`, `night`, `talk` and `vote`. `scramble` also changes the other seats' first answers, and the copied card and seat unless this phone was dealt the Copycat.
  - The loop must have met a seat that holds the Copycat without having been dealt it, and a Night Guard who saw it.
  - The shapes of question 2, one Copycat mix at a time (insight 003).
- **Verification:** `pnpm typecheck` and `pnpm test` pass. Each new rule is broken once on purpose, and a test goes red (insight 008).

### U5. The words

- **Goal:** every sentence is true in a Copycat round and unchanged in the others.
- **Requirements:** R12 to R16, R19.
- **Dependencies:** U4.
- **Files:** `src/client/words.ts`, `src/client/art.ts` (`endOf`), `src/client/phone.tsx` and `src/client/tv.tsx` (only what they hand to the word functions), `test/now.test.ts`, `test/end.test.ts`.
- **Approach:**
  1. The rows in "The words". `learnedText` can't see the card list today: hand it whether the Copycat is on it. `eventText` and `whyText` go by whether the result has `copied`.
  2. Ask `countsAs` wherever a side, a goal, an ending or a picture is chosen: `pictureOf` in `art.ts`; in `words.ts` the Quitter who "wins too", "They are" or "One is" still aboard, "innocent people", "No Monster went out, but…", and the dealt Copycat's "if it is still". Keep the printed card in `movedText`, in what somebody saw, got or gave, and in the card lists.
  3. `eventText` writes "the Psychic", "the Superfan", "the Swap Tech" and "the Night Guard" from the event's type, and its `swapper` writes "the Brain Thief" and "the Chief". For the seat that was dealt the Copycat all six must write only the name.
  4. This unit writes the functions, also for the story's first and last line and "counts as …". U6 puts them on the screens.
- **Test scenarios:**
  - Only a Night Guard, and a Copycat that copied it, are told their card.
  - A real Night Guard who finds the Copycat, also the one that copied that very card, isn't told what it counts as.
  - The Brain Thief takes the card of a Copycat that copied the Chief: nothing on the Copycat's phone is false.
  - Question 1 missed, question 2 missed, both, neither: each time only what the station picked is put down to it, and a Copycat that copied Regular Crew never reads "You slept through it".
  - Each second wording appears with the Copycat on the list, whether or not it was dealt to a player, and never without it.
  - Each of the six acting cards copied: the Copycat's story line has the name and nothing after it.
  - `endOf`: a Copycat that counts as the Monster, as crew and as the Quitter gets that card's picture, won and lost.
- **Verification:** the tests, and every line, listed in "The words" or not, read aloud once as each of the other eleven cards (insight 009).

### U6. The screens and the sound

- **Goal:** both screens show the new night, talk and ending.
- **Requirements:** R8, R11, R14, R16, KTD10.
- **Dependencies:** U5, and the portrait painted and cut (U7, steps 1 to 3).
- **Files:** `src/client/phone.tsx`, `src/client/tv.tsx`, `src/client/parts.tsx`, `src/client/base.css`, `src/client/phone.css`, `src/client/tv.css`, `src/client/cues.ts`, `src/client/lines.ts`, `src/client/sound.ts`, `test/cues.test.ts`, `test/photos.mjs`, `test/kit.mjs`.
- **Approach:**
  1. Phone: `NightPhase` gets a flag for question 1, which swaps the words and leaves out the vats. It keeps today's `Peek` with its `box`, `useLastSecond` with the ticked answer, and `done`, which shuts the box. The rest of the page stays as it was until the 20 seconds are over: from across the room, the one phone that isn't locked yet would be the Copycat's. Once locked, the names ignore taps and the tick comes from `you.pick`, or a second tap would show a choice the server never got.
  2. An unknown phase falls through to the result page and goes blank on the phone, and draws nothing on the board. The compiler doesn't say so.
  3. The night's styles hang on the class `night`, so the new page carries `night copy`. On the board only the paused sign goes by the phase's name. New rules go beside the `.painted` ones they change (insight 016).
  4. The heading is hidden on phones up to 800 px high, so the number of the question is also on the bar and the cover.
  5. The side tag goes by `countsAs` in the airlock, under "Dealt" and "At the end" on the phone, and for a Copycat that copied the Night Guard and kept its card. Nothing else points these out. "Any side" stays on the held card, in the card lists, and for a Night Guard who found it.
  6. `Face` gets an optional second card for the paper face, used on the two endings. A monitor needs a glass for side "any", or it looks like the crew's.
  7. Sound: lights out and the four new lines when `copy` starts, under a list of their own named `copy` in `lines.ts`. When question 2 opens, only the short `deal` effect, so that people who put their phone down look up. `both()` in `cues.ts` would add a spoken deal line: leave it out. The hum runs through both.
  8. The plain sentences, which no function hands over: the board's talk sign and vote sign, and the phone's talk page. Then, from U5: "counts as …" in the airlock and on the phone's ending, "as Monster" on the board's small cards, and the story's first and last line. For a Copycat in a vat there is no event: the first line comes from the result.
  9. The story at the end can reach nine lines with ten players: one more, smaller size step for it.
- **Test scenarios:**
  - `cues.test.ts`: a night with two questions has one lights-out and one short effect; other nights are as before.
  - `photos.mjs`, a shut phone is the same letter for letter for every card, in `copy` open and locked, and in the night after it. In `copy` locked, give every card the same answer: the tick stays in view, and is no leak.
  - `photos.mjs`, the box keeps one height within each question.
  - `photos.mjs`, nothing is cut off: the fullest "what you know" on the smallest phone (the station had them copy the Brain Thief, they got the Superfan, the Quitter is on the list), the talk page, the airlock with one and with five out, and the ending with ten players and nine lines of story.
  - Its real tables answer question 1 too, with the practice phones of `kit.mjs`. They wait for `.night`, which question 1's page also has: use `.night:not(.copy)` for question 2.
- **Verification:** `test/photos.mjs` passes, and every new screen was looked at, at every size.

### U7. The portrait

- **Goal:** the cat stands beside the other eleven.
- **Requirements:** R16, KTD10.
- **Dependencies:** none for steps 1 to 3, which come before U6. Step 4 needs U6.
- **Files:** `public/art/card/copycat.webp`, `public/art/face/copycat.webp`, `src/client/art.ts`, `docs/art-log.md`.
- **Approach:**
  1. Paint with `scripts/paint.mjs`, which keeps the ledger. Its key is in the `.env` of the main checkout. The recipe is `### pair` in `docs/art-log.md`. Phones keep a picture for 12 hours, so one painted again after somebody has seen it needs a new file name.
  2. The look: a scruffy grey station cat standing upright, in a mustard crew jumpsuit two sizes too big, sure that nobody has noticed. Over its face, on a string, a flat square of cream paper, as wide as the head and facing us, with a clumsy human smile in crayon and two holes its yellow eyes look through. Ears above the paper, whiskers at both sides, a crayon in one paw. Blank name tag, no words. The prompt names no show and no known cat.
  3. Cut it with a copy of `C:/wt/gary-art/cards.py` in the scratchpad, and log it with a copy of `log.py`. Other sessions use the originals, which write into `C:/wt/gary-build`. In the copies, change the folder, and give `cards.py` a crop and a raw file for `copycat`: it only knows three names.
  4. If the paper comes out tilted, the page's own square covers it. If the portrait still doesn't work after two tries, keep the better cat and show the copied face in a small framed square at its lower right.
- **Test expectation:** none, it is a picture. Somebody looks.
- **Verification:** next to the other eleven, the cat doesn't stick out in size, and the average color of its whole held card lies among theirs (insight 012). Each of the eleven faces sits well on its paper.

### U8. Whole games

- **Goal:** real rounds with the Copycat work in the browser, and rounds without it haven't changed.
- **Requirements:** R8 to R12, R19, R20.
- **Dependencies:** U3 to U7.
- **Files:** `test/play.mjs`, `CLAUDE.md` (twelve cards in the cast), `README.md`.
- **Approach:**
  1. The browser game in `play.mjs`:
     - It answers in `copy`. With the clock stopped first, as in the night, its list of sounds also gets a `pause` and a `resume`.
     - Its deliberate wrong answer taps a vat. Question 1 has none.
     - It waits for `.night:not(.copy)` before question 2.
     - Its list of sounds has one more `deal` after `night`.
     - Both numbers in `pauseAtNight` go above 20 seconds. The 13-second sleep would still pass and prove nothing.
  2. The lists in `play.mjs`: `FACT` leaves `copycat-looks` out, `copied` may be on the Copycat's phone only, from the night on. News is allowed in every phase but `deal`, `copy` and `night`.
  3. With `GARY_CARD` set, the run waits only for the cards in those mixes.
  4. `README.md`, "Try it alone": question 1 lasts 20 seconds for all the phones together, so tap a phone's clock to stop it.
- **Test scenarios:**
  - `play.mjs` and `photos.mjs` pass once as they are and once with `GARY_CARD=copycat`.
  - Once, not kept, and without a server: `step()` with the seeded dice of `test/rng.ts`, over rounds without the Copycat, gives the same `phoneView` and `publicView` from `c1709dfb5` and from now. The rooms the old code saved open in the new one.
- **Verification:** all runs green, and one whole Copycat round played on the every-seat page (`GARY_CARD=copycat GARY_STATE=<a scratch folder> node scripts/start.mjs 8793`, then `node scripts/solo.mjs 4 8793`; without `GARY_STATE` Windows asks about its firewall), asking "is it clear what I am now?" for the Copycat and for whoever took its card.

---

## Verification Contract

- After every unit: `pnpm typecheck` and `pnpm test`.
- U3: `node sim/check.mjs rules`, `beliefs` and `old`.
- U8: `test/play.mjs PORT clicks` and `test/play.mjs PORT tables`, with and without `GARY_CARD=copycat`.
- U6 and U8: `test/photos.mjs FOLDER PORT PARTS`, and somebody looks at the pictures.

- Ports 8793 to 8795 only, always given: the defaults belong to another session.
- `GARY_CHROME` must point to `%LOCALAPPDATA%/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-win64/chrome-headless-shell.exe`. Build once, then set `GARY_BUILT=1`.
- Before any server test, `netstat -ano | grep ":8787 .*ESTAB"` must print nothing. Port 8787 is the family's game: never stop it, build in its folder or start a second copy of it.

## Definition of Done

- U1 to U8 are verified, and nothing of a dropped attempt is left in the branch.
- `/ultramode-code-review` has read the whole branch, with somebody trying to learn a secret card from a phone, the board, a sound or a wait. Every real finding is fixed; that the last one to lock question 2 can be a clue is known (Scope Boundaries).
- `/distill` has run, the branch is pushed, and the session that leads `sag/look` has the message. It names the four new narrator lines, which have no clips yet and are skipped until they are recorded with the others. After its merge, the checks above run once more there.
- Briggsy has a short message: the cat's picture, how to open a Copycat round alone, and the defaults under Assumptions, the longer night first. It holds nothing up. The card is done when people have played it on the TV.
