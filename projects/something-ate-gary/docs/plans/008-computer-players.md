---
title: Computer Players for Empty Chairs - Plan
type: feat
date: 2026-12-31
deepened: 2026-12-31
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Computer Players for Empty Chairs - Plan

## Goal Capsule

- **Objective:** one or two people can sit down and play a full, funny round of Something Ate Gary, right away and for free.
- **Means:** the station's machines take the empty chairs. They think in plain code from what a phone in their seat would show (KTD1, KTD6), and talk on the main board through a public record of claims (KTD4).
- **Authority:** the project's `CLAUDE.md`, then the requirements here, then the KTDs, then the units. `docs/rules.md` decides what a card does.
- **Delivery:** one branch, `sag/crew`, merged by sag-7 after the Copycat, or before it if this one is ready first. The cartoon ending is already in `sag/look`. The builder reviews, distills and pushes it, then tells sag-7. U7 is part of it if the Copycat is in `sag/look` by the end of U6. If not, the branch goes on without it (KTD10), and U7 follows as a small merge of its own.
- **Stop and ask Briggsy:** before spending over $3 on this build, or if his own second round (U6, with the jokes in) tells him that playing alone isn't fun.

---

## Product Contract

### Summary

The captain fills empty chairs with up to nine talking machines: the coffee maker, the printer, the smoke alarm and so on. They are dealt cards, answer at night, tell their stories in speech bubbles on the main board, accuse, reply, lie when their card calls for it, and vote. They can't hear the room, so a phone gets two buttons to tell them what you claim and whom you suspect. Everything said that way is kept in one public record, which the cartoon ending reads too.

### Problem Frame

The game needs three people and is best with five or more. Briggsy is often alone or with one other person. Then nobody can play it, or try out a change without holding every phone.

### Key Decisions

- **Machines, not people.** The crew are the station's appliances. A machine can't be mistaken for a card, since every card is alive, and it gives the jokes a premise. Governs R1, R2.
- **Tables without a machine stay exactly as they are.** People at a table of their own should look at each other, not at a phone. Governs R7.
- **People talk to the machines with buttons.** No typing and no microphone. Few choices are easier than many, and being answered is what people miss most in games with bots (Sources, web). Governs R22 to R25.
- **Being quiet is never held against anybody.** In Mob Boss's bot games quiet people were shot about three times as often as gangsters. Governs R20, R31.

### Requirements

**Seats**

- R1. The captain can fill the table in the lobby and at the result: "Fill the table to 5 with computer players" while there are fewer than five, then "Add a computer player" one at a time, up to ten. The button stands below the list and disappears at ten.
- R2. Machines come in random order, each at most once. Wherever a person's tag could carry a note, a machine's says what it is ("coffee machine"), except where R26's claim stands, and its helmet carries a small plug wherever a helmet is drawn. Never color alone.
- R3. A machine is never captain, never asleep, and never dropped by a restart. The captain can remove it like anybody. It stays for the next round.
- R4. When the station is full and a person joins between rounds, the newest machine gives up its chair. During a round, a person who joins a full station reads "Every chair is taken until this round ends. Try again then."
- R5. A phase ends early only on what people do: a machine being finished never counts as "somebody is finished". A machine is always finished within the phase's shortest time.
- R6. A round never starts by itself. With every person gone, a running round plays out on its clocks and stops at its result.
- R7. At a table without a machine every screen, sound, timer, message and card deal is as today, except for the button of R1.

**Secrets**

- R8. A machine is given exactly what a phone in its seat would be sent, and the dice of the moment. Nothing else reaches its thinking.
- R9. When a machine speaks, and which of them speaks, follows from public things only.
- R10. Whether a claim "fits", and the reason for an accusation, come from the public record alone. A reply that says a story can't be true always names a reason.
- R11. No kind of opening story, no order of claims and no kind of accusation gives its teller away (marks in the Verification Contract). Naming the other Clone is the one exception, listed under Scope Boundaries.
- R12. A joke is picked by public things only, and never says anything about the round except a name already said in the same bubble.
- R13. Cut by the readers: see "A longer night for two people" under Scope Boundaries.

**The talk**

- R14. No machine speaks in the talk's first 20 seconds or starts a line in its last 12, and none speaks during a pause.
- R15. Each machine opens once: the card it says it was dealt, and what it did. After every third opening comes another kind of line: a question to a person, an accusation, or "it was nobody".
- R16. A person who claims something gets a reply, at the earliest four seconds later. It answers everything they have said since their last reply. It comes from the machine they named if that one has opened, or else from the opened machine that has been silent longest. If none has opened, one opening comes first. Until all have opened, at least one opening comes between two replies. A claim in the last 30 seconds may get none.
- R17. After the openings each machine has at most two more lines, ten in all: an accusation, or "it was nobody". Questions and replies don't count. Every machine gets to open, in a three-minute talk too, except after a nap or when two people send claims without a break.
- R18. Every line stays on the main board for its reading time before another takes its place, a person's line included. A person's newer claim replaces their own older one from the same button that is still waiting. The replaced one leaves the record: it is no second story, and nobody hears "I lied before." about something that was never shown. No line's time starts before 0:20, so a claim tapped in the morning goes up then, before the first opening.
- R19. When no machine has anything left to say and no claim waits for a reply, the board and the captain's button say so and suggest the vote.
- R20. Each person who has claimed no card is asked once what they were, in words that never say "your card". After every third of R17's lines, a person who has named nobody is asked once whom they suspect. With three or more people at the table, each of the two questions is put once to everybody together instead ("I can't hear any of you."). Silence is never given as a reason.
- R21. A machine changes the card it claims only to own up to having been dealt a Monster it now believes was taken. Anybody who changes the card they claim, person or machine, starts with "I lied before."

**Phones**

- R22. In the talk a phone has two buttons: "Say what I was" and "Say who I suspect". They look the same for every card, and the steps that follow depend on the card you say, never on the card you hold.
- R23. You can name a card and leave out what you did. Every fact a crew card's phone can be told can also be claimed, "there was nobody" included. Every step has a way back, and the last one shows the whole sentence as the board will say it, "I lied before." too, above "Say it". The phone says "It doesn't have to be true."
- R24. At most ten claims a person a round, counted in the record: one that was replaced before it was shown doesn't count. A refused claim says why, on the talk page too.
- R25. "What everyone said" has one line for each seat, without jokes: the newest card it claims, what it says it did, and its newest opinion: whom it suspects, or "says it was nobody". A machine that owned up reads "Was dealt the Monster. Vic took it." A seat that has claimed nothing shows only its name. The list is on the phone in the talk. In the vote each name carries only the claimed card, as on the board, and the whole list stands below the names on the same page.
- R26. Under each name on the main board, in the talk and the vote, stands the newest card that player claimed, with a speech mark, or "was Monster" after owning up. There is one line under a name, and the claim takes it. Without a claim it is "phone asleep", then what a machine is, then "captain".
- R27. To throw out nobody, everyone votes for the next player in the round's order, the last for the first. The phone names that player, on every phone in the same words. The board's vote sign says to look there, in place of "everyone votes to their left".

**Playing well enough**

- R28. Machines play by the card they believe they hold now (Appendix B). They never open as a Monster, a Superfan or a Quitter.
- R29. A machine votes by the last thing it said about whom to throw out: the player it accused, or the next seat if it said "nobody". It thinks again only when somebody else has since claimed a card or something done in the night.
- R30. A person can't make machine Monsters confess one after another by changing their story. One false story to one machine may work: it is a fair play, it needs a card nobody else claims, and whoever takes it back is hardly believed afterwards.
- R31. A person who says nothing, and one who is honest, go out about as often as a machine in the same position.
- R32. If a machine's thinking fails, the game goes on: it makes a random legal move, or says a line with only a joke.

**The end**

- R33. A machine that goes out has a last word on the airlock screen, chosen by machine and round only.

### Acceptance Examples

- AE1. **Covers R1, R6.** Vic is alone. One tap makes a table of five, one more starts the round, and it reaches its result with nobody else touching anything. No second round starts until Vic asks.
- AE2. **Covers R30, R21.** Ann, Regular Crew, taps "I was dealt the Brain Thief. I took Decaf's card: Regular Crew." Decaf was dealt a Monster and may own up. Ann then says the same of Chirp. Chirp doesn't own up, because Ann has told two stories.
- AE3. **Covers R10.** Decaf, the only Monster, saw the Quitter in Vat 2 and says "Regular Crew". Toner hasn't spoken yet. Vic says he was the Psychic and saw the Quitter at Toner. Decaf knows that is false, but its reply is the one a real Regular Crew member would give: "Vic, that fits so far."
- AE4. **Covers R27.** Ann, Vic, Decaf and Chirp all want nobody out. Ann votes Vic, Vic votes Decaf, Decaf votes Chirp, Chirp votes Ann. Nobody has two votes, and nobody goes.
- AE5. **Covers R14, R18.** The laptop sleeps for ten minutes in the middle of the talk. One machine speaks after it wakes, and the next only once that line has had its time.
- AE6. **Covers R4.** Two people and eight machines sit at the result, and one of those people has been gone for six minutes. A guest joins. The newest machine leaves, not the person.
- AE7. **Covers R10.** Bo says he was the Psychic and saw the Monster at Vic. Di says she was the Swap Tech and swapped Vic and Ann. The reason points at Ann, naming Bo and Di, and no longer at Vic. When Ann then says she was dealt the Regular Crew, the reply is "Ann, that fits. But Bo saw the Monster at Vic, and Di swapped it to you." All three can be telling the truth, so nobody tells her that her story can't be true.
- AE8. **Covers R32, R7.** A room saved by today's build, standing at its result, opens in the new build, takes machines and plays on.

### Success Criteria

- A round played alone at normal speed, on the every-seat page, has no stretch over 35 seconds in which nothing new appears, until the board says the machines have nothing to add.
- Briggsy has been offered two rounds during the build, after U4 and in U6, and has said whether they bore. A silent person waits up to 80 seconds between two lines meant for them with four machines (about 55 as a rule), and up to 100 with nine.
- The marks in the Verification Contract hold at all eight table sizes.
- No number here says whether it is fun. His second round does.

### Scope Boundaries

**Considered and not built**

- *A mark on the board when a card is claimed too often.* The reason "two of you say Chief" says it aloud. Change this if people miss it.
- *A machine that leaves when a person joins a table that isn't full.* The captain can remove one.
- *Saved dice for each machine.* A move is worked out once, when it is due, and saved as what was done, so nothing needs repeating.
- *The same thinking time for every line.* Thinking takes a few hundredths of a second and the moment of a line is read before it (KTD2), so nobody can see the difference.
- *Making up for a second nap inside one phase.* Machines that had not voted yet would then cast no vote. It takes two naps in a minute: 8 of 1,500 simulated rounds, at an absurd rate of naps.

- *Monsters who pose as the two Clones.* A machine that names the other Clone is therefore always honest, and both players are cleared. Two real Clones who confirm each other are cleared at any table.
- *A machine that gives up its name.* A guest who types "Chirp" is told that the name is taken, as today.
- *A longer night for two people* (18 to 35 seconds instead of 12, once R13), *and a longer deal.* With two people, the end of the phase shows one of them how long the other took. Every card gets a question, so that points at no card, and it would cost every round some waiting. The review's card hunter looks at it again.
- *Waking machines after a room went back to today's build and forward again.* They then read "phone asleep", and the captain removes them.
- *The night of a Monster or a Superfan as a claim.* "Say who I suspect" can name them. The record has room for it.

**Outside this build**

- Voices, a microphone, any AI service, typed chat.
- Machines that stand in for a sleeping phone, remember last round, or have a difficulty setting.
- Any new rule or new card.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **A machine is a `Player` with a `bot` key, and all its moves are ordinary events.** `Player`, `Seat` and the result's seats get an optional `bot` (the machine's key). The key is left out for a person, not null, so the views of a table of people don't change. It must be on the result too: a machine can be removed while the result is up, and the votes, the airlock, the ending and the film draw helmets from there. Its token can't match the pattern a phone's token must have.
- KTD2. **`src/server/bots.ts` answers two questions from the saved room alone: when is the next machine due, and what do the due ones do.** Nothing is remembered between calls. A line counts as said when it is in the record. The due moves travel inside the `tick` event, and `step` applies all of them before it looks at the clock. One late move therefore can't end a phase before the others are in, and there is one save and one send. The alarm reads the clock once, before the machines think, and that moment is the `now` of the tick and the `at` of its lines.
- KTD3. **The room's alarm can neither die nor spin.**
  - The alarm is the earlier of the round's own deadline and the next machine's moment. A moment that is still ahead is used as it is, or the last of nine votes would land after the vote's shortest time. A moment already past means a move that changed nothing: the alarm is then set no sooner than one second after it last rang, so it can't ring without end. That is applied in `save` only; who is due is decided by the real moment. While the clock is stopped, no machine has a next moment.
  - Each move travels with its fallback (R32). `step` applies the moves in a `tick` one by one, each caught on its own. If the machine isn't finished afterwards, or its line isn't in the record, the fallback is applied. The checks of `say` always let a fallback line through. Without this, one line that `step` refuses keeps the same machine next for ever, and all of them are silent for the whole talk.
  - If working out the next moment throws inside `save`, the round's own deadline is used. `onStart` saves too, and an error there would keep the room shut for good.
  - If the alarm's work throws, the alarm is set again five seconds later. Today `enqueue` swallows the error, and Cloudflare retries only an alarm that throws, so the room would wait for a tap.
  - The nap check keeps comparing with the round's own deadline, never with a machine's moment.
- KTD4. **The claim record is one list on the round, public as it stands.** Shape and helpers are below, built first. Plan 006 relies only on `lastCard(claims, seat)`, and on `view.claims` being there from the talk through the result. New kinds may join `Said` later. None is renamed or removed, because saved rooms hold them, and the same now goes for `Fact`.
- KTD5. **Sentences and reading times live in `src/game`, not in the client.** The server needs a line's length to know when the next is due, and the board works out what to show from the same record. A reload shows the same bubble, and there is no second clock.
- KTD6. **Belief is re-dealing: walk through possible deals, keep what the seat knows for certain, stay longer on deals that fit what was said.** A story that doesn't fit makes a deal unlikely, never impossible. Of three ways tried (Sources, brain), the practice players of `sim/gary.mjs` are left with no possible deal in 26% to 45% of rounds when one person slips, and plain rules win less and go after quiet people. The night inside the head is the engine's own `resolveNight`, three or four millionths of a second each time, so there is no second set of rules to keep in step.
- KTD7. **A liar's kind of story falls as it would for an honest seat. Only who and what is chosen, apart from the exceptions in Appendix B.** Picking the best of all stories gave the teller away: "I looked in two vats" came from a Monster 70% of the time. With this rule, and the two about the Clone in Appendix B, no kind of opening is more than three standard errors outside 0.5 to 1.5 times the share dealt, at any size. The readers found one tell the marks had missed: no liar ever said that it saw the Superfan or the Quitter, so that story cleared its teller every time. Appendix B has the rule that fixes it, tried at all eight sizes.
- KTD8. **The starting point is the trial program in `docs/plans/008-trial/`** (deleted once it was built; `git show 2a7f4418d:projects/something-ate-gary/docs/plans/008-trial/`)**,** which holds the weights and rules that gave the numbers in this plan: `brain.mjs` is what a seat believes, `table.mjs` a whole round, `marks.mjs` prints every mark, `real.mjs` is U5's step 1 already done (`resolveNight` in place of the trial's night). `talk.mjs` is the turn-taking of U3 (rule set `fixed`; `plan` and `literal` are older ones that were dropped, and its time reservation for openings is dropped too), and `room-harness.mjs` its test server. Where the folder and this plan differ, the plan wins. U3 and U5 turn it into real code, and U5 deletes it.
- KTD9. Cut with R13.
- KTD10. **A round with a machine is dealt only mixes the machines can play.** `src/bots/deck.ts` says which, in two lists:
  - `KNOWN`, a yes or no for each `Role`. It is typed by `Role`, so the typecheck names what is missing when the Copycat arrives. A mix with a card marked no is skipped.
  - `BANNED`, mixes by size and sorted cards, empty at first. It is the way out for a mix that misses its own two marks after one round of tuning (Verification Contract). The handover names each one.
  - `startRound` skips first and counts afterwards: with one mix left it may come twice running, and with none left the round says so like any size without cards. This lets the build finish without the Copycat.
- KTD11. **The guard against a tap counting twice belongs to the page, not to one button.** `useTap` acts when the finger lifts, and the browser's click then lands on whatever button has replaced the first one. The claim steps would be the first screens where that happens.

### The claim record, for this build and plan 006

`src/game/claims.ts`. On `Round` as `claims`, on every screen as `view.claims`, oldest first, from the talk through the result.

```ts
export type Said =
  | { is: 'dealt'; role: Role }                                       // I was dealt the Psychic.
  | { is: 'copied'; seat: number; role: Role }                        // I copied Vic's card: the Chief.
  | { is: 'night'; fact: Fact }                                       // I looked at Vic's card: the Monster.
  | { is: 'suspect'; seat: number; why: Why | null }                  // I think it's Vic.
  | { is: 'nobody' }                                                  // I think every Monster is in the vats.
  | { is: 'ask'; seat: number | null; about: 'card' | 'suspect' }     // Vic, I can't hear you. / Whom do you all suspect? (null: everybody)
  | { is: 'taken'; seat: number; how: 'stole' | 'swapped' }           // Vic took my card. / Di swapped my card away.
  | { is: 'reply'; seat: number; about: 'card' | 'suspect' | 'nobody'; fits: boolean; why: Why | null }   // Vic, that fits so far.
export interface Why {
  type: 'two-claims' | 'stories-clash' | 'guard-kept' | 'saw-monster' | 'monster-moved' | 'unbacked'
  by: number[]        // the seats whose claims it rests on, the one who says it first. Empty for `unbacked`
  role: Role | null   // the card by[0] puts somewhere
  at: number | null   // where by[0] says that card was dealt: seats, then vats, as `whatMoved` counts. by[0] itself for its own card, null for a Clone's "in a vat"
}
export interface Claim { by: number; at: number; says: Said[]; joke: string | null }
```

- `by` and `seat` are places in the round. `at` is milliseconds from the start of the talk by the round's clock, using the moment of the pause during one. `says` holds none to four things in the order said; none only in a machine's fallback line.
- `Fact` is the type in `src/server/views.ts`, imported with `import type`, so nothing of the server is loaded. `copied` stands apart because plan 007 keeps the copied card out of the facts.
- `lastCard(claims, seat)` gives the newest card that seat claimed to have been dealt, or null.
- From a phone, `joke` is null, `why` is null, and only `dealt`, `copied`, `night`, `suspect` and `nobody` are accepted.
- Nothing marks a claim as a lie before the result.
- **What `turns.ts` reads from the record,** since nothing else is remembered: a machine has opened once it has any line. A person's claims are answered up to the last `reply` to their seat. A person was asked once a line holds an `ask` to their seat, or to everybody, about that thing. The fallback for a reply still holds the `reply`, and the fallback for a question its `ask`. After the openings, a machine's line that holds neither counts as one of R17's lines, also when it is empty. "Has claimed no card" means `lastCard` is null. "Has named nobody" means the record holds neither a `suspect` nor a `nobody` from that seat. The order of the list is the order of the talk; several claims made in one pause share the same `at`.
- **A `Why` holds all its sentence needs.** A line says what was true when it was said, so nothing is worked out again from a record that has grown since.
- **What a story places.** Each seat's newest story puts cards where they were dealt: its own card at its own seat, a Psychic's looks, the card a Brain Thief got at that player, a Clone's other one. Only the newest story counts: one that was taken back places nothing, and a seat's own two stories are never a clash. A Night Guard's look is about its card at dawn, so it places nothing. One who says it was a Monster has `saw-monster` against itself ("Vic said so.").
- **The reasons against a seat,** in the order they are said: a machine always gives the first that holds, never one it picks by what it privately believes.

| Reason | Against a seat when | Said as |
|---|---|---|
| `two-claims` | Its story places a card, and all stories together place that card in more spots than the round has | "Toner says Chief, and there is one." / "Bo says the Chief was in Vat 2, and there is one." With two or more of the card: "Three of you say Clone, and there are two." only when that many say so, or else whose look makes it too many: "Bo says Ann was the Clone. That makes three, and there are two." |
| `stories-clash` | Its story and another one place two different cards in the same spot. It stands against both seats | To the one described: "Bo says you were the Chief." To the one who looked: "Decaf says Psychic, and you say Decaf was the Chief." |
| `guard-kept` | A Night Guard says they still had that card at dawn, and by somebody's swap they didn't. It stands against both | "Bo swapped your card, and you say it was still there at dawn." / "Vic still had the Night Guard at dawn, and you say you swapped it." |
| `saw-monster` | A story places a Monster there, and no claimed swap has moved it | "Bo saw the Monster there." / for somebody who said so themselves: "Vic said so." |
| `monster-moved` | A story places a Monster somewhere, and claimed swaps bring it there | "Bo saw it at Vic, and Di swapped it to you." / after an own-up: "Decaf was dealt it, and you took it." |
| `unbacked` | None of the others, the seat has claimed a card, and no other story places that card there | "Nobody can back up your story." |

- **The Monster is followed through every claimed swap** in the night order of `docs/rules.md`, from a vat too: a Chief who swaps with the vat where Bo saw it now holds it. The swap of a seat that claims the Copycat comes first. An own-up is a story like any other, "I was dealt the Monster", so the best evidence of the round is used.
- **The first three say that a story is false. The next two say who holds a Monster now,** which doesn't make anybody's story false. CLAUDE.md rule 3 is at stake: an honest person whose card was swapped must not hear that they lie.
- **You, I, and names.** Whoever is spoken to is "you", and whoever speaks is "I" or "we". An accusation speaks to its player: "Vic, I think it's you. Bo says you were the Chief." No pronoun for a person anywhere else, only names.
- **A reply says what it answers.** `about` is the kind of the person's newest unanswered claim, and `fits` and `why` come from the record alone (R10).

| About | `fits` is | Said as |
|---|---|---|
| `card` | False when `two-claims`, `stories-clash` or `guard-kept` stands against them, and that is the `why`. Otherwise true, with a `why` when `saw-monster` or `monster-moved` stands against them | "Vic, that can't be true if Decaf is right. Decaf says Chief, and there is one." / "Vic, that fits so far." / "Ann, that fits. But Bo saw the Monster at Vic, and Di swapped it to you." / "Vic, that fits. Then the Monster is you.", when the story itself puts it there |
| `suspect` | True when one of the first five reasons stands against the player they named | From the accused: "Vic, I know. Bo saw the Monster there." / "Vic, no story puts a Monster on me now." From another: "Vic, could be. Bo saw the Monster there." / "Vic, no story puts a Monster on Toner now." / "Vic, I think so too.", when it has said the same |
| `nobody` | False when a placed Monster is at the table now. True otherwise, with a `why` when one was placed and is in a vat now | "Vic, Bo saw one at Toner." / "Vic, could be. Nobody has seen one." / "Vic, could be. Bo saw one, but it is in a vat now." |

### How it runs

```mermaid
sequenceDiagram
  participant A as Alarm
  participant R as room.ts
  participant B as server/bots.ts
  participant S as step (round.ts)
  A->>R: rings
  R->>R: noticeNap, by the round's own deadline
  R->>B: due moves for this room, now
  B->>B: turns.ts: who is due (public view only)
  B->>B: play.ts: what each does (phoneView of that seat, dice)
  B-->>R: moves, each with its fallback
  R->>S: tick with the moves
  S->>S: apply every move (its fallback if it was refused or threw), then advance the clock
  S-->>R: new room
  R->>R: save, set the alarm to the earlier of the two moments
  R->>R: send to all if anything public changed
```

```mermaid
flowchart TB
  T[A line is due] --> Z{Has any machine opened?}
  Z -->|no| OPEN[Next opening]
  Z -->|yes| A{"A claim without a reply? And: all have opened, or the last machine's line wasn't a reply?"}
  A -->|yes| REP[Reply]
  A -->|no| B{Somebody hasn't opened?}
  B -->|yes| C{"Three openings since the last machine line that wasn't one?"}
  C -->|no| OPEN
  C -->|yes| D{A person who has claimed no card and wasn't asked?}
  D -->|yes| ASK[Ask what they were]
  D -->|no| SUS[Accuse, or say nobody]
  B -->|no| F{A person who has claimed no card and wasn't asked?}
  F -->|yes| ASK
  F -->|no| G{Three of R17's lines since the last question, and a person who named nobody and wasn't asked whom?}
  G -->|yes| ASK2[Ask whom they suspect]
  G -->|no| E{R17's lines left, and time for one?}
  E -->|yes| MORE[Accuse, or say nobody]
  E -->|no| DONE[The machines have nothing to add]
```

This tree is `turns.ts`, and its only input is the public view. Openings go in an order made from the room code and the phase number. Between openings the opened machine that has been silent longest asks or accuses, and that doesn't count towards its two lines. After the openings, whoever was accused since they last spoke goes first, then whoever has been silent longest. A person's line goes up as soon as the board is free, but not before 0:20 (R18), before any machine that is due, in the order they tapped.

**Pace:** a line stays 1.5 seconds plus 0.055 for each letter and space, 9 at most. A joke is at most 45 letters and appears as a second beat below the sentence; from six machines on, every second opening goes without one. The next machine's line starts 1.2 seconds after the last one is over during the openings and before a reply, and 5 seconds after it otherwise, so people can talk. R16's four seconds count from the tap. All of these numbers stand together at the top of the file, because U4 will change them.

### Assumptions

- Nine machines are enough: with one person that is a full station of ten.
- "Fill the table to 5" is the right first step: the trial treats people fairly from four seats up, and a silent person at a table of three goes out about 1.3 times as often as a machine.
- Two buttons and ten claims are enough for one evening's play. U4 tests it.

### Risks

| Risk | What we do |
|---|---|
| They talk too long, or feel stupid to a person | The first real-time solo round comes in U4, before the thinking is tuned. Pace is a handful of numbers |
| A sentence is false in some round (insight 009) | U6: read every sentence as every card, and U7 again with the Copycat |
| The Copycat isn't in `sag/look` yet | It is built on `sag/copycat`. KTD10 keeps the two apart until U7, and lets the build finish without it. Only `copied` in the record depends on it |
| Watching machines talk is dull for one person. The study below says what people missed: other people (77%), and bots that understand them (63%) | The buttons and the replies get the care, before the last mark does. Briggsy plays after U4, for the pace and the buttons, and in U6, for the whole thing with its jokes. His second answer decides about U7 to U9 |
| Two people are half of the ask, and a pace tuned for one talks over two | U4 plays one round as two people. The second round is offered "alone, or with whoever is there" |
| Three builds change the same files | Changes to shared files are additions. This branch takes in `sag/look` before U1 (the cartoon ending is in it), before U7 and again before its review |

### Sources

- **Brain:** three ways of thinking were written and played against each other, 480 to 1,500 rounds a size. Re-dealing cards won 45% to 49% for the crew, plain rules 34% to 42%. The settled trial gives 46% to 55% over all eight sizes, on 3,600 rounds each, at tables of machines only. With one silent person in the round it is 37% (three seats) to 52% (ten), and with one honest person 47% to 62%. What one person does matters: naming somebody on the phone changes who goes out in one round in five at four to seven seats, and one in ten at ten.
- **Mob Boss's AI players,** branch `origin/claude/big-bets-resume-c3ai8h`, `projects/undercover-mob-boss/docs/v3/ai-players/SPEC.md`: the cover story, the secrecy exam, quiet people shot. Don't copy its timers, which live in memory.
- **Web:** [onuw-online's bots](https://onuw-online.com/guides/bots/) fill one-night seats with the same moves: claim, contradict, say the vote, vote that way. A language model words them there, which we don't have. In [a 2025 study](https://dl.digra.org/index.php/dl/article/view/2423), 30 students played Avalon with four bots that talk in templates: 90% said the lines made it more fun, and short rude ones were popular. Several also called it "more like a logic game", and most wanted more people at the table. [Eger and Martens 2018](https://convivial.tools/PapersPublic/AIIDE-2018-ONUW.pdf): how strong the wolves are depends on the exact cards, so each mix is measured by itself. Reading speeds are inside [Netflix's limit for children](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide).
- **Insights:** 001 (naps), 002 (own events leak), 003 (a decoy must fit this round), 007 (saved rooms), 009, 010.

---

## Implementation Units

### U1. The claim record

- **Goal:** what players claim is kept, checked and sent, and plan 006 can build on it.
- **Requirements:** R10, R21, R23, R24, KTD4, KTD5, AE7.
- **Dependencies:** none.
- **Files:** `src/game/claims.ts`, `src/game/said.ts` (new); `src/game/round.ts`, `src/server/messages.ts`, `src/server/views.ts`; `test/claims.test.ts` (new), `test/views.test.ts`, `test/cues.test.ts`, `test/photos.mjs`, `test/play.mjs`.
- **Approach:**
  1. `claims.ts`: the types above, `lastCard`, one function that gives every reason the record holds against a seat, in the table's order, and one that gives `fits` and `why` for a reply.
  2. `said.ts`: a claim as a sentence, its reading time with its numbers, and what the board shows at a given moment (R18).
  3. `round.ts`: `bot` on `Player` and `Seat`, so that the next rule can be written; `claims` on `Round`; the event `say`, accepted only in the talk, only while a machine sits in the round, and at most ten times a person. `readSaved` fills in an old round's missing record.
  4. `messages.ts`: `say` read field by field with a reader of its own, for the facts of crew cards only. `isList` takes one or two numbers, but a Clone may have met nobody.
  5. `views.ts`: `claims` at the end of the public view, empty in the lobby. Nothing in `You`.
  6. The hand-written views in `cues.test.ts` and `photos.mjs` get an empty record, and the exact field list in `play.mjs` gets `claims`.
- **Test scenarios:**
  - `lastCard` with no claim, one, and three where the second names another card.
  - Covers AE7. The reason points at Ann and names Bo and Di; without Di's claim it points at Vic. Ann's own true story fits.
  - A seat that another story backs up is never `unbacked`: a Psychic who saw that card there, a Brain Thief who took it, two Clones who name each other.
  - A clash stands against both seats, each with its own sentence. Two claimed Chiefs, and one Chief claimed while a Psychic saw it in a vat, are both `two-claims`.
  - After "I was dealt the Monster. Di swapped my card away." the reason points at whoever Di's swap sent it to. A Monster seen in Vat 2 is followed to a Chief who swapped with Vat 2.
  - Somebody says "nobody": one answer each for a Monster at the table, one that went into a vat, and none seen.
  - When several reasons hold, the first of the table is said, whatever the speaker holds.
  - A Brain Thief who says he took Vic's Monster is himself the one with the Monster.
  - A seat that claims a copied Swap Tech swaps before the Psychic looks.
  - A claim is refused outside the talk, for a card not in this round, about oneself, after ten, and at a table of people only. Each refusal has a sentence, except the last and late ones.
  - A phone that sends a joke, a reason, a reply or a question gets nothing recorded.
  - Every fact `learned()` can return for a crew card can be sent as a claim and comes back unchanged.
  - The record is kept through the vote and the result, and is empty in the next round.
  - Two of a person's claims within a second, with different cards: the record holds the newer one alone, without "I lied before.", and the board shows it once the line before has had its time.
  - A claim at 0:08: the board shows it from 0:20 for its full reading time.
  - After "I lied before", the old claim gives no reason against anybody.
  - A room saved without a record opens, and shows an empty one.
  - The two old checks "no card's name in what everyone gets" stay strict at a table of people, and step over `claims` as a whole elsewhere: the Copycat's branch adds `joke` and `copied` to the forbidden keys, and the record has both.
- **Verification:** typecheck and unit tests pass. The film is merged, so nobody waits for the record: U9 uses it.

### U2. Seats for machines

- **Goal:** the captain can fill the table, and the round treats machines rightly.
- **Requirements:** R1 to R7, KTD1, KTD10, AE6, AE8.
- **Dependencies:** U1.
- **Files:** `src/bots/crew.ts` (new: the nine, their keys, names, what they are, and the one joke each has in Appendix C), `src/bots/deck.ts` (new, KTD10), `src/game/round.ts`, `src/server/messages.ts`, `src/server/room.ts`, `src/server/views.ts`, `src/client/phone.tsx` (`shortOf`, `Waiting`); `test/helpers.ts`, `test/round.test.ts`, `test/now.test.ts` (their words).
- **Approach:**
  1. The event `fill` carries the wanted number of players in all, so a double tap does nothing more. It never draws a machine whose name somebody at the table has, by the same check as `join`. `room.ts` makes the ids and tokens, as it does for `join`.
  2. `chooseCaptain`, `disconnect` and `phaseDeadline`'s "nobody has done anything yet" leave machines out.
  3. A full station: the newest machine first, then today's rule about people long gone.
  4. "Players" instead of "people" in the three server messages and the phone's `shortOf` and `Waiting`, and R4's sentence, only in a room that has a machine.
  5. `bot` on the public player and on the result's seat, copied from the round's seat.
  6. KTD10: `deck.ts`, and the skip in `startRound`. `lastMix.index` stays the position in the whole list. The Copycat's branch has changed the same lines, because one of its mixes counts twice: skip first, then count.
- **Test scenarios:**
  - `fill` to 5 with one person gives four different machines; the same event again changes nothing; from anybody but the captain, or in the talk, it does nothing.
  - A machine is never captain, also when every person has been gone for a minute.
  - A restart drops the people and not the machines.
  - Only machines done in the night: the phase waits its full time. The one person done, then the machines: it ends at the shortest time.
  - Covers AE6. The newest machine leaves; with no machine left, today's rule applies.
  - A person called Chirp sits at the table: filling it to ten never brings the machine Chirp.
  - Covers AE8, for a room saved in each phase by today's build.
  - A mix with a card the machines don't know, and a banned mix, are dealt at a table of people and never at one with a machine. The two lists come in from outside, like the mixes, so a test can name its own. One mix left: two rounds running are dealt.
  - A machine removed at the result keeps its `bot` on the result's seat.
- **Verification:** the unit tests pass, and every all-people test from before passes unchanged.

### U3. Turns, and a server that keeps going

- **Goal:** machines act and speak on time on the real server, with simple moves.
- **Requirements:** R5, R8, R9, R14 to R17, R19, R20, R32, KTD2, KTD3, AE1, AE5.
- **Dependencies:** U1, U2.
- **Files:** `src/bots/turns.ts`, `src/bots/play.ts`, `src/server/bots.ts` (new); `src/game/round.ts`, `src/server/room.ts`; `test/bots.test.ts`, `test/room.test.ts` (new), `test/play.mjs`, `test/kit.mjs`.
- **Approach:**
  1. `turns.ts`: the tree above, plus the moments in the other phases: 1.5 to 5 seconds into the deal, 3 to 11 into the night, 2 to 4.5 into the vote. The simulation that settled the tree is `docs/plans/008-trial/talk.mjs`. Its spread comes from the room code, the phase number and the seat.
  2. `play.ts`, for now: a random legal pick, an honest opening for a crew card, a random legal crew story for the others, an accusation at random, a vote at random. Every line that may carry a joke, and every fallback line, uses the machine's one joke until U6 brings the lists.
  3. `server/bots.ts` and the alarm: KTD2 and KTD3.
  4. `room.test.ts` runs the real `GaryRoom` with a stand-in for partyserver's `Server`, a storage with one alarm, and a clock of its own. No test can import `room.ts` today, and `play.mjs` can't make thinking fail. `docs/plans/008-trial/room-harness.mjs` has the clock, the storage and the alarm. Its `registerHooks` doesn't work inside vitest: use `vi.mock('partyserver')`, which does.
  5. `play.mjs` gets a table class of its own for machines, because the existing one takes every seat for a phone, and `bot` in its exact field list for those tables.
- **Execution note:** write the failure tests of KTD3 first. They are the ones that would end somebody's evening.
- **Test scenarios:**
  - Covers AE1, at every size with one and with two people who never tap after the start.
  - Thinking that throws, for one machine and for all: the round still reaches its result.
  - One machine's lines are all refused, at four machines: the others speak as usual, that machine says its fallbacks, and the board reaches "nothing to add". A question that throws every time is tried once for each person.
  - A night pick that comes back undefined: the night keeps its length, and the other machines' picks count.
  - Working out the next moment throws: the room opens, and the round's clock still runs.
  - A move that changes nothing: the alarm rings at most once a second. Nine machines all vote within five seconds, also while people tap.
  - Covers AE5, in the talk with three lines waiting, and with a pause in place of the nap.
  - Three machines overdue past the vote's end: all three votes count.
  - A claim tapped at 0:08 goes up at 0:20, and the first machine is due after it.
  - Nobody speaks before 0:20, during a pause, or starts in the last 12 seconds, in talks of 3, 5 and 7 minutes at every size. In all of them every machine opens.
  - Two people claim within four seconds: each gets a reply. The same person is never asked the same thing twice.
  - One person who claims once, nine machines, three minutes: every machine opens.
  - Order and moments are the same when every card, pick and fact the public can't see is changed.
  - On the real server: one phone and four machines, two phones and eight, the plug pulled in the middle of the talk. No screen gets the same view twice in a row, and a silent machine move reaches no screen.
- **Verification:** `play.mjs` passes with the new tables, next to the old ones (commands and ports in the Verification Contract).

### U4. The screens, and the first round alone

- **Goal:** a person can play a round alone from the first tap to the ending, and the pace is right.
- **Requirements:** R1, R2, R18, R19, R22 to R27, KTD11.
- **Dependencies:** U3.
- **Files:** `src/client/phone.tsx`, `src/client/phone.css`, `src/client/tv.tsx`, `src/client/tv.css`, `src/client/parts.tsx`, `src/client/words.ts`, `src/client/cues.ts`, `src/client/sound.ts`, `scripts/solo.html`, `scripts/solo.mjs`, `src/bots/turns.ts` and `src/game/said.ts` (the numbers of step 11); `test/photos.mjs`, `test/cues.test.ts`.
- **Approach:**
  1. `parts.tsx`: the plug on `Badge`, a machine's kind in `PlayerTag`'s note, and one tap guard for the whole page. `PlayerTag` shows "phone asleep" before any note today: a claim must win (R26).
  2. Phone, lobby and result: the button of R1 below the list.
  3. Phone, talk: the two buttons and "What everyone said" above the card list. The claim steps take the place of the page's body, because on a small phone the talk page is already full. Steps for each card are in Appendix A. `TalkPhase` shows a refusal.
  4. Phone, vote: R25 and R27, whose sentence stands above the names. At ten players at least eight of the nine names are whole without scrolling on every phone size in the photos.
  5. Board, talk: the newest line in a large bubble with its speaker's helmet, name and kind, the one before it smaller above, across the painted crowd's bodies and below every face: 26 to 43rem from the top, 1 to 66rem from the left. The tail points down to the speaker's helmet on the ledge, never at a painted figure, or a card would seem to speak. Hidden in the morning and in a pause. Only a line that is new since the last view plays its entrance.
  6. Board, ledge: R26. "Safety Officer" fits under a helmet at ten players without the word "says", so the speech mark stands for it.
  7. Nothing to add (R19): a small sign where the bubble was, and the captain's button says it too. Both ask the one function in `turns.ts`.
  8. Board, vote: at a table with a machine the sign's "everyone votes to their left" becomes R27's words, which send people to their phones. The Copycat's branch has reworded the same sentence. Seats aren't in a circle with machines in them, so the old words would cost the crew the round.
  9. One soft sound when a machine's bubble opens, on the board only. The clip is there: `effect/bubble.mp3`, 0.24 seconds, made by sag-7 and heard by nobody yet, so point Briggsy to it. `tries/bubble-alt.mp3` is a hollower one. Never run `make.py`: it would write beeps over the real sounds. `Sound.look` starts each effect at most once for one view, so filling the table plays one join sound and not four at once. `cues.ts` keeps giving one cue for each player.
  10. `solo.html`'s lower limit goes from three phones to one.
  11. Play two whole rounds in real time on the every-seat page, one as one person and one as two. Write down every stretch of waiting and every bubble that couldn't be read. Change the numbers in `turns.ts`, and only then go on.
  12. Offer Briggsy a solo round. Say that the machines still choose at random and have one joke each, and ask only about the pace and the two buttons. Go on building meanwhile.
  13. Send him one short message with the offer: the calls of Appendix E, each with its default and a picture of the board. Wait for none of them.
- **Where his rounds run: never in the folder being built.** Saving an edit in `src/server` or `src/game` restarts a running game, and a build rewrites the pages it serves.
  - A second worktree, `C:/wt/gary-crew-play`, detached at a pushed commit, with its own `pnpm install` and build. Copy `effect`, `hum` and `line` from `C:/wt/gary-sounds` into its `public/sound/`, or he judges a silent game.
  - Start it in its own window on port 8796 with `GARY_STATE` set, so it listens to this laptop only and Windows asks nothing. Then `node scripts/solo.mjs 1 8796`. For two people with their own phones, start it without `GARY_STATE`; Windows then asks once about its firewall.
  - 8796 is his alone. Tests use 8797 and 8798, and don't run while somebody is connected to 8787 or 8796.
- **Test scenarios:**
  - One tap on "Say it" sends one claim, and doesn't arm "Call the vote" under the finger. A tap that opens a step ticks nothing in it.
  - The claim pages are the same, letter for letter, whatever card the phone holds.
  - A new view in the middle of a claim keeps the half-made claim.
  - A machine that accuses and then says nobody shows only "says it was nobody".
  - A changed record plays the bubble's sound once, and no other sound. After a reload it plays none.
  - Photos: the longest bubble with ten long names; the board with ten claims under ten helmets, and a captain with a two-line name at five and at ten; the board and the vote list after an own-up; every claim step, and the captain's lobby with ten, on the smallest and the two largest phones; the vote list with ten claims; a sleeping phone with a claim; "nothing to add" on the board and on the captain's phone; the board's vote sign with machines and without.
  - Every all-people photo is unchanged, except for the button of R1.
- **Verification:** the photos pass, every new picture has been looked at, and the two real-time rounds are done with their notes acted on.

### U5. Thinking

- **Goal:** the machines are worth playing against, and their stories don't give them away.
- **Requirements:** R8, R11, R28 to R31, KTD6 to KTD8, AE2, AE3, AE4.
- **Dependencies:** U4.
- **Files:** `src/bots/think.ts` (new), `src/bots/play.ts`; `sim/crew.mjs` (new); `test/bots.test.ts`, `test/views.test.ts`; `docs/plans/008-trial/` (deleted).
- **Approach:**
  1. `think.ts`: the trial's walk over deals with its weights, and `resolveNight` in place of its own night. The two gave the same result in 200,000 nights. It is slower, so keep the night of the deal the walk stands on instead of working it out twice; the longest line then takes about 50 thousandths of a second.
  2. The vote and honest claims, then stories, accusations, owning up and replies, by Appendix B.
  3. `sim/crew.mjs`: whole rounds through the real `step`, reporting every mark in the Verification Contract. It needs the import hook that `sim/check.mjs` uses. It uses `Rng` from `sim/gary.mjs` with one seed for each round, a billion apart, and runs in shards of 300 rounds over 12 processes. Its people speak in half of the rounds when a machine first asks them, between the openings, and in the other half after the openings, and the marks are reported for each half too. They vote at random. One is honest, one silent, one tells one false story, one tries the same trick on every machine.
  4. Run every mark. New here, and never played in the trial: claims made between the openings, lines after them, and the wider reasons of the claim record. A rule that helps by itself can hurt beside the others, so measure every change with all rules in.
  5. **When to stop tuning.** The can't-cheat test and the two rows on winning hold the build. Every other row gets one round of tuning; what still misses is written in the handover with its number, and the build goes on. Write U6's lists while the marks run: Briggsy's second round waits for the lists, not for the tuning.
- **Test scenarios:**
  - It can't cheat, for every size, phase and machine, in its story, accusation, owning up and vote: change everything that seat can't know, and with the same dice its move and its words stay the same. The test counts how many of the changes really changed something. No mark would notice one machine that peeks, so only this test guards it.
  - It isn't blind: change a fact it does know, and most of its lines change.
  - Covers AE2, AE3 and AE4 by name. AE4 at every size.
  - A Superfan with no Monster about accuses somebody else, and never votes for the next seat to keep everybody in.
  - A machine that believes it is on the Monster side doesn't vote for a likely Quitter while it believes a Monster is aboard.
  - A machine's vote equals the last thing it said, an accusation or "nobody", when nobody has claimed a card or a night since. One case accuses first and says nobody later.
  - Break it on purpose: hand the brain the final cards; let the order depend on a card. A test goes red each time.
- **Verification:** the can't-cheat test passes, `sim/crew.mjs` meets the two rows on winning, every other row is met or written down after one round of tuning, and the tests of U3 still pass.

### U6. Their words

- **Goal:** nine characters who are funny the third time too.
- **Requirements:** R2, R12, R20, R21, R33.
- **Dependencies:** U5.
- **Files:** `src/bots/crew.ts`, `src/game/said.ts`, `src/game/round.ts`, `src/client/tv.tsx`; `test/bots.test.ts`, `docs/rules.md`, `README.md`.
- **Approach:**
  1. For each machine: 8 jokes for openings, 8 for accusations, 4 for replies, 2 for questions, 1 for "nobody", 2 last words. Accusation and reply jokes may hold the name already said. Some of them are rude to the other players; none is about a person's looks, smell, age or body.
  2. The room counts, for each machine and kind, how many jokes it has told, across rounds: a field on `Room` with a default in `newRoom`, so an old room starts at none. The count picks the next one, so a machine goes through its list before it repeats itself.
  3. Offer Briggsy the second round, "alone, or with whoever is there", with the joke list in the same message. Go on building. His answer decides the stop rule in the Goal Capsule, and whether U7 to U9 are worth their polish. If he hasn't played by the handover, it says so.
  4. Last words. With one player out, a bubble on the empty wall to the right of the window, its tail at the window. With more than one, under each machine's side.
  5. Read every sentence aloud as every card. Throw out the weak jokes and write new ones.
  6. One paragraph at the end of `docs/rules.md`, where it moves no line that `test/second-engine.ts` points at, and one in `README.md`: a computer player is a player like any other.
- **Test scenarios:**
  - No joke is longer than 45 letters with a name of twelve, names a card, a side or a vat, or starts a claim.
  - The joke is the same whatever the seat was dealt.
  - Eight rounds in a row: no opening joke comes twice from the same machine.
  - The longest possible line fits its nine seconds at 17 letters a second.
- **Verification:** all 225 lines have been read aloud once in a real-time round or from the list, and the photos pass.

### U7. The Copycat

- **Goal:** machines play in rounds with the Copycat.
- **Requirements:** R8, R28, KTD10.
- **Dependencies:** U6, and the Copycat merged into `sag/look` and taken in here.
- **Files:** `src/bots/turns.ts`, `src/bots/think.ts`, `src/bots/play.ts`, `src/game/claims.ts`, `src/game/said.ts`, `src/client/claiming.tsx`, `src/server/messages.ts`; `src/bots/deck.ts`, `sim/crew.mjs`, `test/bots.test.ts`, `test/views.test.ts`, `test/play.mjs`, `test/photos.mjs` and `test/cues.test.ts` (their new hand-written views need the empty record).
- **Approach:**
  1. `turns.ts` answers the Copycat's first question 3 to 11 seconds in. The phase `copy` doesn't exist before the merge. In `views.test.ts` there, `scramble` changes the secret fields one by one; `claims` is public, so it stays as it is.
  2. Belief gets one more unknown: whom the Copycat copied. A machine reads `you.copied` for its own.
  3. The claim: "I was dealt the Copycat. I copied Vic's card: the Chief.", then what that card did. A Copycat that copied a Monster, a Superfan or the Quitter plays Appendix B as if it had been dealt that card, and lies about the copy: it names the crew card that player claimed, or else one drawn by count. One that copied a crew card tells the truth.
  4. The claim step on the phone, and the Copycat marked as known in `deck.ts`. What it copied is a card its story places (the claim record), and its swap comes first.
  5. Read every sentence again as the Copycat and next to one.
- **Test scenarios:**
  - A machine answers both questions, with a pause between them and with the plug pulled between them.
  - It can't cheat, also in the first question: before the night, nothing it does depends on what was copied.
  - Whoever took the Copycat's card isn't told what it counts as, and its lines don't show that it knows.
  - One phone and four machines with `GARY_CARD=copycat`, to the end.
- **Verification:** the marks hold for the Copycat's mixes too, with "dealt" meaning dealt or copied, or a mix that misses isn't dealt with machines (KTD10). `play.mjs` passes with and without it.

### U8. Faces and noises

- **Goal:** you know who is talking before you read a word.
- **Requirements:** R2.
- **Dependencies:** U6.
- **Files:** `public/art/bot/` (new), `src/client/art.ts`, `src/client/tv.tsx`, `src/client/cues.ts`; `docs/art-log.md`, `test/photos.mjs`.
- **Approach:**
  1. Nine small portraits beside the bubble, painted like the cast and never framed like a card. About $1.60, inside the project's $30; stop at $3.
  2. One short noise for each machine in place of U4's shared sound: a chirp, a gurgle, a paper jam. From the ElevenLabs month that is already paid, or a stand-in. Clips stay out of git, as the others do.
- **Test scenarios:**
  - The portraits are held on the page like the others, and nothing is fetched again when a bubble opens.
  - Each machine's effect has a name in `EFFECTS`, and plays only for its own line.
- **Verification:** every portrait looked at on the board at its true size, beside the cast.

### U9. In the film

- **Goal:** the cartoon ending knows a machine when it sees one, and shows what somebody claimed when it wasn't true.
- **Requirements:** R2, R7, and plan 006's U7, steps 10 and 11 (its R22). sag-7 gave these two to this build on 2026-12-31. The Copycat's own scenes are sag-11's.
- **Dependencies:** U4. Not the Copycat.
- **Files:** `src/client/film.ts`, `src/client/film-words.ts`, `src/client/film-screen.tsx`, `src/client/film.css`; `test/film.test.ts`, `test/photos.mjs`.
- **Approach:**
  1. The plug on a machine's helmet, from `bot` on the result's seats, wherever the film draws one.
  2. When `lastCard` for a seat isn't the card it was dealt, a second strip of tape says it, as plan 006 lays it out: on the actor's plate above the name, and under the place's name in the closing. A speech mark and the card's bare name, never "says". Nothing for a machine that owned up: only a dealt Monster does, so its last word is true. Nothing beside a card that is still face down either, or the strip, or there being none, would give away what the airlock is about to show.
- **Test scenarios:**
  - A seat that claimed the truth, and one that claimed nothing, have no strip. At a table of people nothing in the film changes.
  - True nights with machines and claims in `NIGHTS`, photographed at three, five and ten players.
  - New class names and keyframes aren't used in `tv.css` or `base.css` (insight 023).
- **Verification:** the film's photos pass, and the closing at ten players with ten claims has been looked at.

---

## Verification Contract

| Gate | Command | When |
|---|---|---|
| Types | `pnpm typecheck` | Every unit |
| Unit tests | `pnpm test` | Every unit |
| Whole games in a browser | `node test/play.mjs 8797 tables` and `node test/play.mjs 8798 clicks`, with `GARY_CHROME` set and `GARY_BUILT=1` after one `vite build` | U3 on |
| Photos | `node test/photos.mjs <folder> 8798`, then look at each new one | U4, U6, U8, U9 |
| The marks | `node sim/crew.mjs`, all eight sizes side by side | U5, U7 |

Before any server test, `netstat -ano | grep -E ":(8787|8796) .*ESTAB"` must print nothing. 8796 is for Briggsy's own rounds only (U4). Port 8787 and `C:/wt/gary` are never touched.

**The marks.** Fixed here, from the trial; they don't move to fit a result. The first two rows hold the build, and for a single mix that keeps missing them KTD10 is the way out. The rest pool all mixes of a size, so a miss there names no mix to drop: one round of tuning, then it is written in the handover. Rows say when a table has machines only. A standard error is worked out from the share expected, not the share found, or a kind heard 100 times with nobody in it counts as a miss.

| What must hold | Mark | Rounds a size | The trial gave |
|---|---|---|---|
| Crew win, each size, machines only | 42% to 64% | 1,500 | 46% to 55% |
| Each single mix, machines only | Crew at least 30%, Monster side at least 18% | 600 each | 37% and 25% at the lowest |
| Each kind of opening heard at least 100 times: share dealt a Monster, share dealt the Superfan, and share dealt the Quitter, against the share dealt overall. Openings that name the other Clone are left out of both sides. The kinds: a card by itself; the Psychic by two vats, or one player with a crew card, or with a Monster; the Night Guard by still or changed | 0.5 to 1.5 times. A miss is more than three standard errors outside, here and in the next two rows | 3,600 | No miss at any size |
| "I saw the Superfan" and "I saw the Quitter", each over all sizes together because they are rare: share dealt a Monster, a Superfan or the Quitter | 0.5 to 1.5 times | all of them | 0.8 (742 cases) and 0.6 (267 cases) |
| When exactly two openings claim a card the round has once: the first, and the second, were dealt a Monster, a Superfan or the Quitter | Each in 40% to 65% of cases | 3,600 | 55% to 62%, and 42% to 52% |
| Accusations with a reason (the first five), and those without one while the record holds one against somebody else: share that holds a Monster-side card now, and share that holds the Quitter, against all accusations | 0.5 to 1.5 times | 3,600 | 0.8 to 1.6, the highest on 155 cases |
| A person dealt a crew card who tells the truth goes out, against a machine dealt one | At most 1.3 times as often, 1.5 at three seats | 3,000 | 0.4 to 1.2 |
| A person dealt a crew card who says nothing goes out, against the same | At most 1.3 times as often, 1.5 at three seats | 3,000 | 0.5 to 1.3 |
| Somebody who has told one machine a false story about its card tells the next a different one: that machine, dealt a Monster, owns up, from four seats up | At most 10% of cases | 1,500 | 0% to 8% |

`sim/crew.mjs` also prints these. A surprise is a reason to look, never a reason to hold the build:

- Crew votes on a Monster against voting blind (1.3 to 2.4 times).
- All but one of the crew voting alike (54% to 65% from eight seats).
- Owning up to one false story where it can be told at all (32% to 78%).
- Monsters voting for a Quitter at the table.
- Accusations without one of the first five reasons, and "it was nobody" by who says it.
- How often a person's "I suspect" changes a machine's vote.
- Crew wins with one silent person in the round (37% at three seats to 52% at ten) and with one honest one (47% to 62%). These are the tables Briggsy will really sit at.

## Definition of Done

- Every requirement has a test or a photo that would fail without it, and each unit's verification is met.
- The can't-cheat test passes and the two rows on winning hold at all eight sizes, or a mix that misses them isn't dealt with machines (KTD10). Every other mark is met or named in the handover with its number.
- Briggsy has been offered his two rounds, and what he said is acted on or written down. The handover says whether he has played, and whether two people have. The merge waits for neither.
- An all-people table is unchanged, shown by the old tests and photos.
- `/ultramode-code-review` has gone over the whole branch, with somebody trying to learn a card from what the machines say, when they say it, a phone or the board. What it found is fixed.
- The trial folder, the first simple moves of U3 and anything else tried and dropped are gone.
- `/distill` is done, with insights numbered from 020. sag-7 has been told that the branch is ready.

---

## Appendix

### A. The claim steps, card by card

After "Say what I was" the phone lists the cards of this round in the board's order. Every card can be sent at once with "Just say that". The rest is what you can add. Every step has "Back", and from the first one it leads to the talk page. The last step shows the whole sentence (R23).

| Card | What you add |
|---|---|
| Monster, Superfan, Quitter, Safety Officer, Regular Crew | Nothing |
| Clone | The other one: a player, or "It was in a vat" |
| Psychic | A player and their card, or two vats and their cards |
| Brain Thief | A player, and the card you got |
| Swap Tech | Two players |
| Chief | A vat |
| Night Guard | The card you saw at dawn |
| Copycat (U7) | The player you copied and their card, then that card's own row |

"Say who I suspect": a player, or "Nobody. They are all in the vats."

### B. How a machine plays

It works out before each line, and before the vote, which side it believes it is on now.

**What a story is for.** The kind of story falls as for an honest seat (KTD7). Of ten stories of that kind, it takes one that serves this goal, judged by what somebody who knows only the record would then think:

| It was dealt | It wants |
|---|---|
| Monster | Little suspicion on itself, and half as much weight on the other Monsters. Never the card another Monster claims, never an accusation against them. The card it saw in a vat is a good one to claim: nobody else was dealt it |
| Superfan, with Monsters about | Suspicion away from the Monsters, onto itself if need be |
| Superfan, without | Little on itself, and somebody else thrown out |
| Quitter | More suspicion than most, never the worst of the ten, so it doesn't stand out |

**Which kind it draws.** A Monster that was alone and saw a crew card in a vat claims that card, except a Clone when a Clone has named the other one. Every other liar draws by how many of that card the round has, with three exceptions:

- A Monster never draws a card another Monster has claimed, unless the round has three or more of it (the Regular Crew at large tables).
- A card already claimed as often as the round has it is passed over one time in three. More often than that, and the first of two players with the same card is nearly always the liar.
- The Clone is claimed only as "the other one was in a vat". That draw is kept 3 times in (players + 2), and never once a Clone has named the other one. After somebody else's "in a vat" it is passed over one time in three, like any card claimed too often: if nobody ever said it second, the first would always be the liar (the review, 2026-12-31).

**What a made-up Psychic saw.** Any card the round still has, by its count, the Superfan and the Quitter too, or that story would clear its teller. Two limits: never a Monster-side card or the Quitter at another Monster's seat, and a machine dealt the Quitter never says it saw the Quitter. At somebody who has already said what they were, it saw that card or a bad one, never another crew card: crew tell the truth, so nobody honest could have seen that (the review, 2026-12-31).

**What a made-up Night Guard found.** Still the Night Guard 85% of the time. Otherwise only a card that can have landed there: the Brain Thief's own, or with a Swap Tech in the round any but theirs.

**Whom a Brain Thief on the bad side names.** Three times in four not the player it says it robbed, unless the record puts a Monster there. Not at three seats, where only one other is left to name. It knows what it left behind, so it named them in 85% of such lines.

**Honest cards that found something bad.** A Brain Thief who took a Monster, a Superfan or the Quitter says "Brain Thief" and names the card that player already claimed, or else a harmless one. A Night Guard who saw one of those says it is still the Night Guard, and a liar who claims the Night Guard says so 85% of the time, as honest ones do. Everybody else who was dealt a crew card tells the truth.

**Owning up.** Only a machine that was dealt a Monster, at its next line after the opening, in place of an accusation. All of these must hold: it believes with more than 60% that it no longer holds a card of that side or the Quitter; whoever says they took or swapped its card has told one story all round; and no more players claim that player's card than the round has. "I lied before. I was dealt the Monster. Vic took my card.", or "Di swapped my card away." when Di claims the Swap Tech.

**Whom it accuses and votes for:**

| It believes it is | It goes for |
|---|---|
| Crew | The player whose going out most likely wins it for the crew: a Monster, or the Superfan if no Monster is aboard. Its own view, half as much the table's, for each machine's accusation 0.25 divided by the number of players, and for each person's "I suspect" four times that. With less, a person's suspicion changes a machine's vote in only 8% of rounds at five seats. If "no Monster and no Superfan at the table" scores higher, it says "nobody" and votes for the next seat |
| Monster side | The player the table suspects most who is neither a Monster nor a likely Quitter |
| Superfan, no Monster about | The most suspected other player, also when the table wants nobody out |
| Quitter | The least suspected player. The next seat if the table wants nobody out |

Three things hold for all of them:

- A seat the record holds one of the first five reasons against gets 0.1 on top.
- Half of the time, a machine on the Monster side or a Quitter chooses only among the players the record holds a reason against, if there is one it may accuse. Otherwise a machine that names somebody out of the blue is on the Monster side more than half the time at large tables.
- When the record alone says that nobody should go, a machine on the Monster side says "nobody" too.

**A second story.** Once a seat has told a second story, its claims count for very little for the rest of the round. A second story is another card, or another player, vat or card seen for the same card. Saying the same again, or adding what you did to a bare "I was dealt the X", is none. A machine that owns up keeps its full weight.

**What a claim is worth.** A bare card counts as the card alone. A seat that has claimed nothing needs no rule of its own: with the rules above, a silent person goes out about as often as a machine.

**At night** it picks at random among the legal picks. A Psychic looks in two vats one time in three.

**The Copycat** (U7, built 2026-12-31). Everything above goes by the card it copied. On top of that:

- It always says "I was dealt the Copycat". One that copied a crew card then tells the truth about the copy and the night. One that copied a Monster, the Superfan or the Quitter lies about the copy: anybody, with the crew card that player claimed. Of those who haven't spoken, it names the one it really copied or a friend, who will back it up, and a card by its count.
- No made-up Copycat copied a Clone: the two would have met, and that Clone would say so.
- Of the cards it could name for somebody silent, one that is claimed already is passed over five times in six: honest copies name such a card now and then.
- Another liar claims the Copycat in one draw of eight. The real one already says so whatever it copied, so the bad side has its share of these stories without them. A lone Monster that saw the Copycat in a vat claims it, like any crew card.
- A liar whom a Copycat names as the one it copied says that very card when its turn comes, as somebody honest would. Only after another machine, or somebody it met at the Monsters' meeting. After any other person it doesn't: they know they never copied it, and could name any card to see who agrees. The Superfan sees the Monsters and isn't at that meeting. The same goes for naming the other Clone.
- On the Monster side it joins those who accuse with a reason three times in four, not half the time, and nine times in ten at four seats: with the Copycat about, the crew hardly ever pass over a reason. When only a friend stands accused, it turns on the friend.
- A bad Copycat whose story is backed by the one it says it copied leaves that player alone nine times in ten.
- At four and five seats a person who has said nothing gets 0.1 off: otherwise they stood out.
- A Copycat that copied a Monster owns up like one that was dealt it: "I lied before. I was dealt the Copycat. I copied Vic's card: the Monster. Di took my card." Whoever owns up names the one who moved their card first, and the Copycat goes before everybody.
- Who took or found the Copycat's card says so. They can't know what it counts as, so they have nothing to hide.
- **What a look proves.** The Copycat swaps before anybody looks. So where it says it swapped, somebody's look says nothing about the deal, and a Monster seen there is followed from there without that swap. A player may even find their own card somewhere else. And a Clone that somebody met may be the Copycat.

### C. The nine

| Name | What it is | How it talks |
|---|---|---|
| Decaf | coffee machine | Tired. "I have been up since I was built." |
| Toner | printer | Office revenge. "Please clear tray two and your conscience." |
| Chirp | smoke alarm | Panic. "I am not shouting. This is my only volume." |
| Moldy | break room fridge | Cold. "I keep things. Mostly grudges." |
| Puddles | mopping robot | Few words. "I clean up after this. Every time." |
| Ounce | bathroom scale | No tact. "I weigh my words. I weigh yours too." |
| Snooze | alarm clock | Late. "Can we do this in nine more minutes?" |
| Burpee | treadmill | Cheers for everything. "Great arguing! Ten more!" |
| Lint | dryer | Lost socks. "One goes missing every load." |

Nine first letters, and at most seven letters each, so every name fits on one line at ten players. No toaster, lift, vending machine, door or vacuum cleaner: other people's stories own those.

### D. A talk, as it should sound

One person, Vic, and four machines.

> **Decaf:** I was dealt the Chief. I swapped my card with Vat 2. *I have been up since I was built.*
> **Chirp:** I was dealt the Regular Crew. *I am not shouting. This is my only volume.*
> **Toner:** I was dealt the Brain Thief. I took Decaf's card: the Chief. *Please clear tray two and your conscience.*
> **Decaf:** Vic, I can't hear you. Tap "Say what I was" on your phone. It doesn't have to be true.
> **Vic** (from the phone): I was dealt the Chief. I swapped my card with Vat 1.
> **Chirp:** Vic, that can't be true if Decaf is right. Decaf says Chief, and there is one.
> **Moldy:** I was dealt the Psychic. I looked at Chirp's card: the Regular Crew. *I keep things. Mostly grudges.*
> **Vic** (from the phone): I think it's Toner.
> **Toner:** Vic, no story puts a Monster on me now. *I have a tray for complaints. It jams.*
> **Decaf:** Vic, I think it's you. We both say Chief, and there is one. *Even decaf is stronger than that.*

### E. Calls that are Briggsy's, with the default this is built on

U4 step 13 sends these, each with its default, and waits for none.

1. **The crew are the station's machines,** not people. Default: yes, so nobody takes one for a card.
2. **The nine names.** Default: the table in C. Each is one word in one file.
3. **How rude the jokes may be.** Default: rude about what you say and how you play, never about your looks, smell, age or body.
4. **Claim buttons at tables of people only.** Default: off. On would let the cartoon ending show what everybody claimed.
5. **Faces and noises (U8).** Default: yes, last, at most $3.

### F. Small things the three readers found

They harm nothing. Look here when you start the unit.

- **U1:** `the()` in `words.ts` gives "Regular Crew", without "the". The samples in this plan say "the Regular Crew". Claims use the helper's form.
- **U5:** the opening marks were measured with an older, narrower set of reasons. The wider one may move the accusation rows.
- **U5:** machines at eight to ten seats who name somebody first, without a reason, hold the Quitter about twice as often as others. Nobody at a family table will notice. Say it in the handover; don't build for it.
- **All:** plain `pnpm play` and `pnpm photos` use sag-7's ports. Use the commands of the Verification Contract.
- **Measured in the review, left as it is:** once a machine owns up, a machine that names anybody but the new holder is on the Monster side about 8 times in 10. It comes up in 5% to 16% of rounds. Making liars name the holder costs the Monster side more than it hides, and it tells a voter nothing: voting for the holder is right anyway.
