---
title: The Cartoon Ending - Plan
type: feat
date: 2026-12-31
deepened: 2026-12-31
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The Cartoon Ending - Plan

## Goal Capsule

- **Objective:** After the vote, everybody in the room sees what really happened in the night, can say whose card went where, and laughs on the way.
- **Means:** A film of 14 to 52 seconds on the main board, played live from code and prepared paintings, between the votes and the airlock (KTD1, KTD2).
- **Authority:** `CLAUDE.md`, then `docs/rules.md`, then this plan. Requirements win over technical decisions, and both win over a unit.
- **Execution profile:** One branch, `sag/cartoon`, merged into `sag/look` once, last, by the session that leads `sag/look`. No server change.
- **Stop and ask when:** new pictures would pass $8, the shared picture total would pass $30, or a scene can't be told truthfully without changing a rule of the game.
- **Who finishes:** The building session runs the whole-file review and the lessons, then hands over for the merge. Briggsy judges the film on the real TV.

---

## Product Contract

### Summary
When the votes have been read, the main board plays last night as a short cartoon. Each thing that happened gets one painted scene that fills the screen: our cast does it, and the cards it touched rise, turn over and change places. A shelf along the bottom shows every player, every vat and the card lying there now. At the end every card is laid out big. Then whoever was voted out goes through the airlock, and then the winner is named.

### Problem Frame
Today the board goes from the votes to the airlock to the winner in 15 to 18 seconds. The winner's screen shows everybody's first and last card and tells the night in sentences, but not the way from one to the other. Losing track of the swaps is the known weak spot of this kind of game. No family has played this one yet, so nobody has seen it happen here. Briggsy asked for the cartoon ending on 2026-12-31: "Yeeeeaaaah let's just build it... It's just software, easy enough to change if we don't like it."

### Requirements

**The story**
- R1. Every night event of the round gets one scene, in the order the events happened.
- R2. The film uses only what the server recorded: the cards as dealt, the events, the votes, who went out, and what players claimed in public (plan 008).
- R3. After the last scene, every card lies on the shelf where the engine says it ended.
- R4. No phone, sound or picture load gives the winner away before the winner's screen, and no caption says who won. The cards themselves may show it.

**Whose card is whose**
- R5. A helmet marks a place, never a card. A card only says where it came from.
- R6. An actor is the card a player was dealt, played by our cast, with that player's helmet and name on a plate.
- R7. When the card at the actor's place is no longer the one they were dealt, line 1 says which card they were dealt and that they "still" do its job.
- R8. A card is face down until a scene uses it, and stays up from then on.
- R9. A raised card, or a card in the closing, that lies away from its first place carries a strip of tape: "from Ann" or "from Vat 1". On a raised card the tape appears, or goes, as the cards cross.
- R10. Every card that is face up shows its name in words.
- R11. Nothing is told by color alone.
- R22. When the last card a player claimed isn't the one they were dealt, the film says so beside them. Plan 008 takes claims only in rounds with a computer player, so at a table of people there are none (U7).

**Who goes out**
- R12. From the film's first second, everybody the votes threw out has the stamp "Out" on their place.
- R13. Somebody only taken along by the Safety Officer gets no stamp, and nothing says before the airlock that they go too.
- R14. If no scene used the card of somebody voted out, it stays face down through the closing, and the airlock shows it.
- R15. When nobody goes out, today's "Nobody goes out" screen opens the film, and no airlock follows it.

**The room**
- R16. Phones keep saying "Check out the main board" until the winner's screen, with one line that fits what the board is doing.
- R17. A refreshed board, or one that dozed for less than what is left, lands partway into the right scene.
- R18. With less motion switched on, each scene is a still picture that shows the same facts.
- R19. Captions carry everything. The film works with no narrator and no sound.

**The look**
- R20. Every scene could be a frame from a hit adult cartoon, and somebody has looked at each one at 3, 5 and 10 players.
- R21. Everything on screen is ours, and no real face, family name or show appears in the repo or in a prompt.

### Key Decisions
- **The film comes before the airlock.** Seeing who went out first would name the crew's win before the film starts in 23 to 42% of random games with random votes. Governs R12, R14.
- **No skip button in this version.** It lets one person end the best part for everybody, and it needs new rules on the server, the phones and in the sound. Governs R16.
- **A long nap may eat the film.** Phones that stay awake name the winner on their own clocks, so a film played afterwards would come after its own ending. The winner's screen still tells the whole night in words. Governs R17.

### Acceptance Examples
- AE1. **One night, scene by scene.** Covers R1, R3, R6 to R10, R12.
  - **Given** Ann was dealt the Monster, Bo the Brain Thief, Cy the Swap Tech, Di the Chief and Ed the Night Guard; the vats hold the Superfan, a Regular Crew card and a Monster; and the votes threw out Di.
  - **Then** the film runs 40 seconds:

| Scene | Turns up | What moves | Line 1, then line 2 |
|---|---|---|---|
| Title | nothing | nothing | You voted Di out. But who is Di now? |
| Ann looks | Ann's Monster, the Superfan in Vat 1 | nothing | Ann, the only Monster awake, opens Vat 1. |
| Bo steals | Bo's Brain Thief | Ann's Monster to Bo, Bo's card to Ann | Bo, the Brain Thief, swaps cards with Ann. / Bo has a Monster now. Bo looked. |
| Cy pulls the lever | Cy's Swap Tech, Di's Chief | Ann's Monster to Di, Di's Chief to Bo | Cy, the Swap Tech, swaps Bo's card with Di's. / Di has a Monster now. Nobody told Di. |
| Di trades | the Regular Crew card in Vat 2 | Ann's Monster to Vat 2, the crew card to Di | Di was dealt the Chief, so Di still swaps with Vat 2. / Di put a Monster in Vat 2. Di didn't look. |
| Ed checks | Ed's Night Guard | nothing | Ed, the Night Guard, checks their own card. |
| Closing | the Monster in Vat 3 | nothing | Di had a Monster for a while. / Di never knew. |

  - **And** in the closing Vat 2's Monster carries "from Ann", the airlock says Di was Regular Crew, and nobody wins.
- AE2. **Nobody goes out.** Covers R15. **Given** four players with one vote each. **Then** the "Nobody goes out" screen shows for 5 seconds, the night's scenes follow, and the winner comes right after the closing.
- AE3. **An untouched card.** Covers R14. **Given** the votes threw out Di and no scene used Di's card. **Then** the closing turns up every card but Di's, and the airlock says what Di was.
- AE4. **Taken along.** Covers R13. **Given** the votes threw out the Safety Officer, who had voted for Bo. **Then** only the Safety Officer's holder has the stamp, Bo's card turns up in the closing like the rest, and the airlock shows both and why.
- AE5. **A refresh in the middle.** Covers R17. **Given** the board is refreshed 4 seconds into a swap. **Then** the same scene comes back with its cards already crossed, and it ends when it would have ended.

### Success Criteria
- Briggsy watches a five-player and a ten-player film without a word from us and says who ended up with which card.
- Somebody at the table laughs. No test can say that.

### Scope Boundaries

**Considered and not built**
- A skip button. If the family groans in round four, shorten the fixed parts first, then build it.
- A pause during the film, a replay button, and a switch in the lobby to turn the film off. Nobody has asked for one.
- Holding the film through a laptop nap. It would need a server clock that stands still, for a lid closed in mid-film.
- A limit on the film's length. The longest night the cards allow is 52 seconds today and about 58 with the Copycat (counted over 320,000 random nights).
- Guarding against a page left open from the build before this one. It would show the winner early once. Every page is reloaded when the film goes in.
- Stopping the board's clock from stepping back a few milliseconds when a message arrives. At a cut it could show the old scene for one frame.
- A scene for a night without events. The game's mixes made none in 160,000 random nights.

**Outside this plan**
- Sharing or saving the film, a tall version, paid video, the talk and the vote as scenes, music, moving mouths, any new rule of the game.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Paintings fill the board, with one slim shelf under them.** The earlier draft put the actors in a strip 24rem high above a card table 19.5rem high. Mock-ups at full size already look like cartoon frames, and the strip looked like cards sliding over a painting. The shelf is one row of 6 to 13 places, 11.5rem high. The closing leaves the shelf out and lays every card out big in two rows, because who ended with what is its whole point.
- KTD2. **The film is worked out on the screens from the result they already have.** The whole result reaches every screen when the votes close, so no message, saved field or alarm changes. A pure function turns the dealt cards, the events and the votes into scenes. It never reads the final cards, so the tests can compare its last scene with them. Nothing about the film is stored.
- KTD3. **Scene lengths live in `src/client/beats.ts`, in a table typed over every kind of night event.** Each row holds the seconds and the shape: meet, look or swap. The board, the phones, the sounds and the checks all read that one table. A new kind of event without a length fails `pnpm typecheck`. The file imports only types, so plain Node can load it.
- KTD4. **Follow the cards by number, not by name.** Each card gets the number of the place it was dealt to, as `whatMoved` in `src/server/views.ts` does. Two Regular Crew cards stay two different cards.
- KTD5. **Words come from the dealt card.** Every "Ann, the Chief" reads `dealt`, never the kind of event. The Copycat will act in other cards' events, and a caption tied to the event would then be false. News is the exception: it goes by who acts in the scene, so "Bo looked." stands only where Bo just took the card.
- KTD6. **A card turns over as two stacked faces, each doing its own half.** The back turns from flat to edge-on, then the front from edge-on to flat, each with `perspective() rotateY()` in its own transform. An edge-on face has no area, so both can never show. Tested in the installed Chrome 159, also inside a parent that moves and scales. No `backface-visibility`, no `preserve-3d`.
- KTD7. **CSS moves things, and one small function sets the time.** When a scene mounts, and again when the page becomes visible, it reads the clock afresh and sets every animation in the scene to the scene's true age through `getAnimations({ subtree: true })`. A negative delay fails when a scene mounts while the page is hidden (tested, 5 seconds behind).
- KTD8. **Only position, size, turn and fade move. No `will-change`, no filter on a moving thing.** `will-change` makes a card blurry when it grows (tested).
- KTD9. **At rest a scene shows its facts.** An element's plain style is the moment after the cards crossed, still raised, with an arrow between them. Animations start before that and may end after it. With animations off, the plain style is what shows (R18).
- KTD10. **Buy the rooms before the stage is built, and the poses after it.** The portraits are 864 by 1152 pixels, sharp at 34rem and already funny. What is missing is somewhere for them to be. But a portrait only poses while the cards move. So four poses are bought too, for the four who do something with their hands: the Chief, the Brain Thief, the Psychic and the Night Guard.
- KTD11. **Photos hold the film still with a fixed clock.** The photo script fixes the page's clock once, before the page opens, and picks each moment by the `startedAt` it sends. It waits for that scene's number on the page, pauses every animation, and only then takes the photo. No test-only switch goes into the game.
- KTD12. **The board has one clock.** `ResultScreen` owns the 250 ms tick and one timer set to the next start of any part or scene. The timer only makes it read the time again, and it never moves the film on by itself. The film is given the time. Otherwise cuts land up to a quarter second late, and a photo's fixed clock would not hold the film. The sounds keep their own tick, so one may come up to a quarter second after its picture.

### High-Level Technical Design

**What follows what in the result**

```mermaid
flowchart TB
  V[Votes land, 7 to 10 s] --> Q{Did the votes throw anybody out?}
  Q -->|yes| T[Title: Last night, 5 s]
  Q -->|no| N[Today's Nobody goes out screen, 5 s]
  T --> S[One scene for each event, 4 to 7 s]
  N --> S
  S --> C[Closing: every card up but an unused one of somebody voted out, 5 to 8.5 s]
  C --> Q2{Anybody out?}
  Q2 -->|yes| A[Airlock, 6 s]
  Q2 -->|no| W[Winner]
  A --> W
```

**Where the parts get their facts**

```mermaid
flowchart TB
  R[Result: seats, vats, events] --> B[beats.ts: when each scene starts]
  R --> F[film.ts: who acts, what turns up, what moves, what lies where]
  B --> F
  F --> W[film-words.ts: captions, news, jokes]
  F --> X[film-screen.tsx and film.css: paintings, shelf, cards]
  W --> X
  B --> P[phone.tsx: the line on the phone]
  B --> U[cues.ts: sounds]
  X --> TV[tv.tsx: one more screen in the result]
```

**Seconds**

| Part | Seconds |
|---|---|
| Title, or the "Nobody goes out" screen | 5 |
| Monsters meet | 5 |
| Any other meeting, look or check | 4 |
| A swap | 7 |
| Closing | 5 with three players, and half a second more for each further player |
| Airlock, today 8 | 6 |

The narrator has no clips yet, so these rest on 18 audition clips. The slowest voice needs its characters, spaces and signs included, divided by 16, plus 0.5 for each sentence break, 0.3 for each comma and 0.2, and the game waits 0.55 before he speaks. By that rule every line in the appendix ends inside its scene. The real clips get measured when they exist (U6).

**Inside a swap**

| From | To | What happens |
|---|---|---|
| 0 | 0.5 | The painting cuts in, the actor slides in, line 1 is up |
| 0.5 | 1.7 | The two cards rise from the shelf and turn up if they were down |
| 1.7 | 3 | They hold, each over the plate of its place |
| 3 | 4 | They cross, one in front of the other. The plates stay, the tape changes |
| 4 | 6 | Line 2 brings the news |
| 5 | 7 | The bubble comes, after the news, and stays to the cut |
| 6 | 6.8 | Each card drops into the other's place on the shelf |

In a look the card rises and turns by 1.3, and drops from 3.2 to 3.9.

**Shape, second line and bubble for each event**

| Event | Shape | Line 2 at | Bubble at |
|---|---|---|---|
| `monsters-meet` | meet, dark until 1 | 1, with the light | 1.8, the answer at 3 |
| `pair-meets`, two or more | meet | 1 | 1, the answer at 2.2 |
| `pair-meets`, one | look | 1.3 | 2 |
| `superfan-sees` | look | 1.3 | 2 |
| `monster-looks`, `psychic-player`, `psychic-vats` | look | none | 1.3 |
| `guard-checks` | look | 1.3, only when the card has changed | 1.8 |
| `thief-steals`, `tech-swaps`, `chief-swaps` | swap | 4 | 5 |

**What turns up in each kind of scene**

The actor's own dealt card always turns up on the shelf, if it was down.

| Event | Also turns up | Rises above the shelf |
|---|---|---|
| `monsters-meet`, `pair-meets` with two or more | the cards of everybody in it | none, the actors are the picture |
| `superfan-sees` | the Monsters' cards; none if nobody was dealt one | none |
| `pair-meets` with one | nothing. The event doesn't say which vat holds the other Clone | none |
| `monster-looks`, `psychic-player`, `psychic-vats` | what was looked at | the same |
| `guard-checks` | the card at the Guard's place now | the same |
| `thief-steals`, `tech-swaps`, `chief-swaps` | both cards | both |

**The board, in rem on its 96 by 54 grid**

Tried in still mock-ups with the real pictures, mostly at ten players, with names of twelve W's. Not tried: a real TV, and whether 7 seconds are enough to read a swap.

| Thing | Size and place |
|---|---|
| Free space for a scene | from 8 to 42.5 down. The caption hides the top 15% of a painting, the shelf everything below 78% |
| Caption, a cream comic box | left 3, top 0.6, 7 high, as wide as its words and at most 90. Both lines 2.7, each shrinks to fit, no wrapping |
| Shelf | the bottom 11.5. A place is 94 divided by the number of places, at most 12 wide |
| A place, 11 to 13 of them | card 4.5 by 6.75 with no words inside, helmet 2.7 wide beside it, then the card's name at 1.12 and the player's name at 1.35 under both |
| A place, 6 to 10 of them | card 5 by 7.5, helmet 3.5, card's name 1.45, player's name 1.75 |
| On a shelf card | "Out" on its top left corner, "Swapped" on its bottom right, the winner's screen's own word |
| A raised card | 12 by 18, its name up to 2.4 in a band 3.2 high. The band fades as the card lands on the shelf |
| Plate under a raised card | 13.6 wide at the swap machine, 15.6 elsewhere, 4.5 high: the helmet, then the name on tape at up to 1.95 |
| Tape on a raised card | at most 13 wide, up to 1.95, smaller by its length to fit, tilted, on its top left corner |
| Arrow between two cards | 3.8, level with their middle |
| One actor | 34 high, left 0, with a plate 18 to 20 wide on the body, name 2.3 |
| Two Monsters | 40 high, sunk 9 behind the shelf, left 12 and 49. That enlarges the picture by a quarter: if it looks soft on a 1920 photo, use the portrait for one of them |
| Superfan and one Monster | the Superfan spies from behind the dark door frame at the left, and the Monsters don't look: Superfan 34 high, left 0; Monster 40 high, sunk 9, left 49 |
| Superfan and two | the one in the spacesuit 27.5 high, left 34; the other 38 high, sunk 9, left 66 |
| Superfan and three | Superfan 33 high, left -1; the outer Monsters 33 high, sunk 8, left 25 (mirrored) and 71.5; the spacesuit 24.5 high, left 48; plates 17 wide |
| Two Clones | 34 high, left 2 and 32, the second one mirrored, the bunk empty |
| Three Monsters | the outer two 36 high, sunk 8, left 4 and 62; the one in the spacesuit 27.5 high, left 34 |
| Bubble | words 2.1 to 2.6, beside the head, top about 9 |

| Painting | Used for | Raised cards |
|---|---|---|
| Bunk room, new | title, Psychic at a player, Brain Thief, Night Guard, Clones, a Superfan who finds nobody | left 28.3 (the actor's place) and 44.3 (the sleeper's), top 19.5. The bunk fills 60.5 to 94.5. The sleeper's helmet is 12.5 wide, left 64.5, top 14.3, between the pillow and the blanket |
| Corridor, exists | Monsters meet, the Superfan finds them. Its mirror has the Monster painted in it, so it serves nothing else | none |
| Vat room, new | lone Monster, Psychic at two vats, Chief, a lone Clone | over their own tanks (middles at 52.6, 68.9 and 85.2), top 10.1. The Chief's own card at left 29.8, top 19.5 |
| Swap machine, a paid try cleaned up | Swap Tech, with the two players' helmets over the heads in the chairs, 17.5 wide, left 18.7 and 46.6, top 10 | left 67.8 and 82.6, top 17, in the order of the chairs |
| Talk room, exists | closing: no shelf, two rows from 9.3 down, each 22 high | every card 10.5 by 15.75 with its helmet or tank, its place's name at 2.1, "Out" on its top left corner and the tape of R9 on its bottom right |

The title has "Last night" painted large on the wall, a sleeper wearing the helmet of somebody voted out, and its one line in the caption.

### Assumptions
- The film plays every round, also when nothing was swapped (30% of three-player nights).
- The board is Chrome on the laptop, shown on the TV, as today.
- The four new sounds are stand-ins from tries already paid for, until Briggsy has heard the other effects.
- Plans 007 and 008 may still change. U7 reads them as merged.

### System-Wide Impact
- **Phones:** the winner now comes 35 to 57 seconds after the vote closes, at most 68. Many phones will have locked themselves by then. The airlock's sign says "Wake your phones.", and the winner's screen names the ones still asleep, as today. The captain's job passes on after 20 seconds. The film itself never asks for a phone: that would pull every eye off its last picture.
- **Other sessions:** `sag/look` owns the shared files. Changes there are listed in each unit and stay small. This branch holds `sag/look` with its review fixes since 2026-12-31 (75cbcc1d7).
- **Money:** pictures only, from the shared $30. The ledger stood at $8.00 on 2026-12-31.

### Risks
- **Ten places on one shelf can't be read from the couch.** In a mock-up shrunk to couch size they read with a little effort. Whatever matters rises, large and with a plate. The look on the TV after the merge decides.
- **Seven seconds are too short for a swap.** Two lines, two cards, two tapes and two plates have to be read. U6 watches for it, and the number sits in one table.
- **A cut lands late because a painting is still being decoded.** Expected to be a few frames. If it shows on the TV, put the next scene on the page one second early, painted under the current one. That is the only way that worked every time in tests.
- **The bunk room or vat room keeps failing.** After the fifth bad try, change the scene, not the prompt.
- **The jokes wear out.** The pick moves on every round, for the bubbles and the closing. The closing is where it shows first: at five players and up, rule 6 ends 41 to 49% of films in random games, so it has four wordings.

### Open Questions
These are Briggsy's to change. U4 sends them to him with pictures, and the build goes ahead on the defaults.
- **The film every round?** Default: yes, no switch. The price: the winner comes 35 to 57 seconds after the vote instead of 15 to 18. Many phones will be dark by then, so the airlock's sign says "Wake your phones." or the win and lose pictures go unseen.
- **Before or after the airlock?** Default: before. After it, the crew's win would often be known before the film starts. The price: in most rounds (67 to 89% in random games with random votes) the film has already shown the card of whoever goes, so the airlock is a last joke more than a surprise.
- **A way to skip it?** Default: no, not until a real game night asks for it.
- **Claims at a table of people?** Default: no, as in plan 008. The price: on a family night without a computer player the film can't show anybody's lie.
- **Which jokes and narrator lines go?** Default: all in the appendix stay.

---

## Implementation Units

### U1. The film as a list of scenes

- **Goal:** A pure function turns a night into scenes that are always true.
- **Requirements:** R1, R2, R3, R8, R14; KTD2, KTD3, KTD4
- **Dependencies:** none
- **Files:** `src/client/beats.ts`, `src/client/film.ts` (new), `src/client/tv.tsx` (`votedOut` moves out), `test/film.test.ts` (new)
- **Approach:**
  1. In `src/client/beats.ts`, add the table of KTD3 and a function that gives each scene's start from the events and the number of seats. The closing grows with the seats, as the votes do. Leave `beatsFor` alone: its three readers change together in U3.
  2. In `src/client/film.ts`, build the scenes: number, start, length, shape, painting, actors, the places it touches, what turns up, which two places swap, and what lies where before and after.
  3. Give each card its number, its first place, and whether it is up.
  4. In the closing, turn up everything except the unused card of somebody the votes threw out. Move `votedOut` from `src/client/tv.tsx` here, so the stamp has one rule. It compares `takenBy` with `null`, because seat 0 is a real answer.
  5. Load nothing at run time but `./beats.ts`, written with its ending. Everything else is `import type { ... }`: Node fails on `import { type X }`. Then the browser scripts can load both files.
  6. The test makes its own nights with `deal` and `randomChoice` from the engine, and lets the Psychic look in two vats half the time, which `randomChoice` never does. Leave `test/agree.test.ts` alone: plan 007 rewrites it.
- **Patterns to follow:** `whatMoved` in `src/server/views.ts`; the typed tables in `src/client/art.ts`.
- **Execution note:** Write the random-night check first. It decides whether the film tells the truth.
- **Test scenarios:**
  - 2,000 random nights at each size from 3 to 10, half with the game's mixes and half with odd decks, any cards at all: after the last scene each place holds the card `night.final` says, exactly once.
  - The same nights: which cards count as swapped, and which came home, agrees with `whatMoved`, for seats and vats.
  - The same nights: one scene for each event, in order, each starting where the one before ended. An odd deck may give a night with no event, and then the film is only its title and its closing.
  - The same nights: no card is up before the scene that uses it, and after the closing only unused cards of people voted out are down.
  - Covers AE1. The worked night gives exactly the table's turn-ups, moves and 40 seconds.
  - Covers AE4. A player taken along by seat 0 has no stamp, and their card is up after the closing.
- **Verification:** The tests pass. Each of these three breaks, made on purpose and undone, turns one red: leave out the Chief's swap, turn a card up one scene early, stamp somebody taken along.

### U2. The words

- **Goal:** Every caption, news line, closing line and bubble, true for any night.
- **Requirements:** R5, R6, R7, R9, R13, R14, R19; KTD5
- **Dependencies:** U1
- **Files:** `src/client/film-words.ts` (new), `src/client/words.ts` (export `the`), `test/film.test.ts`
- **Approach:**
  1. Take every line from the appendix, names from the round's seats, and card names from `CARD`.
  2. When the card at the actor's place is not the one they were dealt, use the "still" form (R7). With the game's mixes that can happen to the Swap Tech, the Chief and the Night Guard, and in the odd decks to a second Brain Thief.
  3. Line 2 is for news, for the punch line of a meeting or a search, and for a Night Guard who finds another card. News and closing take the first rule that is true.
  4. For a card somebody holds, say "a Monster", "a Clone", "a Regular Crew card", and "the Chief" for the kinds there is one of. Every mix has two or three Monsters.
  5. Meetings say both, all three or all four, and "all of them" above that: the odd decks go higher.
  6. Pick a bubble, and a closing with several wordings, by room code and round. Bubbles marked "if" replace the others when they apply.
- **Patterns to follow:** `eventText` and `both` in `src/client/words.ts`; `lineNo` in `src/client/sound.ts`.
- **Test scenarios:**
  - On the random nights of U1, no caption gives a player a dealt card they were not dealt, and "looked" stands only for the Brain Thief or the Night Guard of that very scene.
  - On the same nights, line 1 holds "still" exactly when the card at the actor's place has changed.
  - Two Regular Crew cards swapped gives the "Nobody will ever know" news.
  - A night with a card still face down never gets a closing line that needs every card up.
  - A night where the Chief takes a Monster out of a vat never gets the line about every Monster in a vat.
  - The Superfan's lines for none, one and several Monsters. With none it says that none of the players was dealt one, and never that there are none.
- **Verification:** The tests pass, and the captions of twenty random nights, printed as a list, read right aloud.

### U3. The film in the round

- **Goal:** The board, the phones and the sound all run on the new beats, with a plain caption page in place of the paintings.
- **Requirements:** R4, R12, R13, R15, R16, R17, R19; KTD3, KTD12
- **Dependencies:** U1, U2
- **Files:** `src/client/beats.ts`, `src/client/tv.tsx`, `src/client/tv.css`, `src/client/phone.tsx`, `src/client/cues.ts`, `src/client/lines.ts`, `src/client/film-screen.tsx` (new), `test/cues.test.ts`, `test/play.mjs`, `test/photos.mjs`
- **Approach, the round:**
  1. `beatsFor` takes the result and returns when the film, the airlock and the winner start. With nobody out, the airlock has no length. Its readers are `ResultScreen`, `Game` in `src/client/phone.tsx`, `moments` in `src/client/cues.ts` and `test/cues.test.ts`.
  2. `ResultScreen` gets the clock of KTD12, and the film between `Votes` and `Out`.
  3. Split the nobody branch of `Out` into its own `Nobody` in `src/client/tv.tsx`, class names and styles unchanged. With nobody out it stands in for the title. Its sign gains one sentence: "Here is last night."
  4. The airlock's sign gains "Wake your phones." It lasts 6 seconds, so the drifter's animation in `src/client/tv.css` goes from 7.6 to 5.6.
  5. `WatchTv` gets its line from the beats: "The votes are being read out.", "The cameras saw everything.", "Time for the airlock."
  6. In `Ending`, "Swapped ×2" becomes "Came back".
- **Approach, the sounds:**
  1. In `src/client/cues.ts`, add `film`, `meet`, `look` and `swap` to `EFFECTS`.
  2. Each scene gives one cue named `scene-<number>`, with its effect and line written out, because a swap's sound and its narrator line have different names. A swap's cue is at second 3, a meeting's at second 1, a look's at its start.
  3. The title has the sound and line `film`. With nobody out it has today's nobody sound and line instead, and the airlock's cue is left out, or two lines would queue at the winner's start.
  4. The closing has the morning sound and the line `film-end`.
  5. `src/client/lines.ts` gains the appendix's lines.
- **Approach, the scripts:**
  1. In `test/play.mjs`, the game played by clicks opens one practice board from `test/kit.mjs` in the same room, and reads the events from its view. The expected list of sounds puts the film between the last vote and the airlock.
  2. There, the waits for the airlock and for the winner are 120 seconds, and `early()` also runs once the film is up.
  3. In `test/photos.mjs`, made-up results take their times from `beatsFor`. With nobody out, today's nobody screen is at the film's start.
  4. Real tables wait 90 seconds each for `.out:not(.nobody)` or `.ending`, and for `.ending`. The nobody screen keeps the class `out`, and it now opens the film. The airlock is photographed only if it comes, and the phone photo is taken after whichever came first.
- **Patterns to follow:** `moments` and `both` in `src/client/cues.ts`; the switch in `ResultScreen`.
- **Test scenarios:**
  - `test/cues.test.ts`: from the last vote to the winner, a round with one look and one swap gives exactly title, look, swap, morning, airlock, winner.
  - `test/cues.test.ts`: the same round with nobody out gives nobody, look, swap, morning, winner.
  - `test/play.mjs`: the sounds heard are those worked out from that round's events, and no phone shows the winner while the film or the airlock is up.
  - Covers AE2. `test/photos.mjs`: a made-up result with nobody out shows the closing one second before the winner's start, and the winner just after it.
- **Verification:** `pnpm test`, `pnpm play` and `pnpm photos` pass. A round on this branch's every-seat page (Verification Contract) can be followed from captions alone.

### U4. The stage

- **Goal:** Paintings, actors, shelf and moving cards, whole and playable.
- **Requirements:** R5 to R12, R17, R18, R20; KTD1, KTD6, KTD7, KTD8, KTD9, KTD11
- **Dependencies:** U3
- **Files:** `src/client/film-screen.tsx`, `src/client/film.css` (new), `src/client/tv.tsx` (`KEPT`), `public/art/film/` (new), `docs/art-log.md`, `test/photos.mjs`; outside the repo, a small cutter `film-cut.py` in `C:/wt/gary-art`
- **Approach:**
  1. Build the photo tool first: a part `film` in `test/photos.mjs` that takes dealt cards, events and votes, and gets the final cards and what moved from the last scene of `src/client/film.ts`. The made-up results there today are not true nights, so the film must not throw on them.
  2. Paint the first three pictures of U5's list, the bunk room, the sleeper and the vat room, by U5's rules. Write `film-cut.py`: it crops, trims and shrinks, and writes only into this branch's `public/art/film/`. The raw swap machine stands in until U5 cleans it up, and the portraits stand in for the poses.
  3. Read the bunk's and the tanks' places off the finished paintings, and correct the size tables above.
  4. Lay out the hardest scenes at ten players: three Monsters, the Superfan with three Monsters, a swap, the closing.
  5. Build the shelf: one place for each seat, then each vat, always in that order.
  6. Build one card part with two faces of the same 2:3 shape. The portrait is 3:4 and the card back about 2:3, so the front needs its own frame.
  7. Build the scenes from the three shapes. Each reads its painting, its actors' places and its card places from one small table.
  8. Key a scene by phase number and scene number, so that a phone that wakes and sends a new view changes nothing.
  9. Add the time-setting function of KTD7.
  10. In `src/client/film.css`, switch off animations for less motion on `.film *`, `.film *::before` and `.film *::after`. The rule in `src/client/base.css` doesn't reach the last two.
  11. Add the film's paintings, the card back and the vat to `KEPT`. A browser keeps a picture for 12 hours (`public/_headers`), so one that is painted again gets a new file name.
  12. When the film is whole, send Briggsy one picture of each kind of scene, the appendix's jokes as a plain list, and the open questions with their defaults. Offer him one film on the every-seat page: he can say whether 7 seconds are enough to read a swap, and the builder can't. Go on without waiting.
- **Class names:** The film's root is `tv painted film`: tape and less motion hang on `.painted`. Never use `.out`, `.ending`, `.cards` or `.vat-row` inside it. The scripts wait for the first two and check the others, and `.out` has styles of its own.
- **Patterns to follow:** `.scene > img.room` in `src/client/tv.css`, written anew, because `Scene` always adds a painting's own crowd; `Badge` and `Name` in `src/client/parts.tsx`. `Name` measures wrongly inside something that is scaled (`docs/insights/013-a-name-that-measures-itself-needs-still-ground.md`), so a card's own words get a size by their length instead.
- **Test scenarios:**
  - `test/photos.mjs`, part `film`: every kind of event at two still moments (cards raised, cards crossed), plus the title and the closing, at 3, 5 and 10 players, with names of twelve W's. The caption, the shelf's places and the raised cards join its lists of boxes checked for cut-off and covered words.
  - The same part once with less motion, on a page of its own: the still picture shows both lines, the raised cards and the arrow.
  - Covers AE5. A board refreshed 4 seconds into a swap shows the crossed cards.
  - `peeks`: a result inside the film fetches no picture that wasn't kept.
  - Covers AE3. A closing where the voted-out player's card is unused shows that card face down and every other card up.
- **Verification:** Every photo was opened and looked at. The film is whole and could be played as it is.

### U5. The pictures

- **Goal:** Each scene looks like a frame from the show, and our cast does what the caption says.
- **Requirements:** R20, R21; KTD10
- **Dependencies:** U4
- **Files:** `public/art/film/`, `src/client/film-screen.tsx`, `src/client/tv.tsx` (`KEPT`), `docs/art-log.md`
- **Approach:**
  1. Paint these, three tries each (the first three already in U4), names starting with `film-` so their cost can be added up from the ledger. In every room, nothing that matters stands in the top 15% or below 78%. Order them with `scripts/paint.mjs --model openai` as `docs/art-log.md` shows: rooms in shape 16:9 with the corridor's painting for light and line, people in shape 3:4 with `--clear` and that character's kept portrait, so that it is still our Chief.

| Picture | Ask for | Expected |
|---|---|---|
| Bunk room | night, green lamp, one empty bunk in the right third, plain wall left and middle, nobody in it | $0.16 |
| Sleeper | a pillow and a lump of blanket with feet sticking out, no head, clear background, to lie in that bunk. Cut in two layers: the helmet goes over the pillow and under the blanket | $0.18 |
| Vat room | night, green, three tanks low in the right half with a blank brass plate each, plain wall above them, nobody in it | $0.16 |
| Swap machine | the paid try `swapmachine-openai-mybvachr1` without the man at the lever, both people in plain round helmets with black visors | $0.19 |
| Chief | one hand over her eyes, the other arm stretched out to the right and feeling around, green slime dripping from hand and sleeve, no tank, cut at the waist, clear background | $0.20 |
| Brain Thief | leaning in to the right with an ice cream scoop, the cooler open under her arm, cut at the waist, clear background | $0.20 |
| Psychic | lifting the eye patch off the forehead, a third eye under it, cut at the waist, clear background | $0.20 |
| Night Guard | shaking, a flashlight on a card in the other hand, its blank back to us, cut at the waist, clear background | $0.20 |

  2. Reuse for nothing: every portrait; `corridor-goo`, its mirror image, and `suitroom-goo` as the third Monster; `win-monster-goo` with knife and fork at the vats, its party hat cut off along the wig; `airlock-tech` at his lever.
  3. No picture holds or wears anything that sits on a helmet: a party hat is player 6 and a plunger is player 5.
  4. Look at every scene again at full size beside `docs/big-bets/art/key.jpg`. A scene that still looks pasted together gets one more round of tries, or another idea.
  5. If the helmets look soft on a sleeper, cut them larger from the raw sheet in `C:/wt/gary-art/helmets`.
  6. Cut with `film-cut.py`: at most 300 KB a room and 150 KB a cut-out. New file names, and the stand-ins go. Never run `pack.py`, `cards.py`, `crowd.py`, `log.py` or `safe.py`: they write into another session's folder.
  7. Match the brighter jumpsuit yellow of the shipped cut-outs, about `#e9af2a`, and the green night light of the corridor.
  8. Log each picture in `docs/art-log.md`.
- **Test expectation:** none -- pictures. The photos of U4 are taken again, and those that changed are opened.
- **Verification:** Each picture was opened at full size and kept or thrown away on sight. The `film-` rows of the ledger add up to under $8. All photos pass again.

### U6. Life, jokes and sound

- **Goal:** The film moves like a cartoon and is funny without a narrator.
- **Requirements:** R18, R19, R20; KTD8
- **Dependencies:** U5
- **Files:** `src/client/film-screen.tsx`, `src/client/film.css`, `README.md`; outside the repo, four files in `C:/wt/gary-sounds/effect`
- **Approach:**
  1. Actors slide in and keep moving a little: breathing, a nod, a shake for the Night Guard.
  2. The Monsters' meeting opens dark, with only helmets and names. Then the light snaps on.
  3. Add the bubbles, each at the mouth of whoever says it, the Psychic's beam, the machine's sparks and one light flicker, all as real elements.
  4. Copy four paid tries in `C:/wt/gary-sounds` to the names the film uses: `night-2` to `film`, `sadhorn-2` to `meet`, `join-4` to `look`, `whoosh-1` to `swap`. They are stand-ins until Briggsy has heard them. Never run `make.py`: it overwrites every effect. Copy `effect` and `hum` from `C:/wt/gary-sounds` into this branch's `public/sound/`, which git ignores, and build again. Without them the every-seat page is silent and no check says so.
  5. When the narrator's clips exist, measure each against its scene. Change the scene's seconds in `src/client/beats.ts` if one runs over.
  6. Update the lines in `README.md` that call the film still to come.
- **Test scenarios:**
  - The photos of U4 once more, with bubbles in place: no bubble covers a name, a card or a face.
  - A ten-player film with three swaps, recorded as one picture every quarter second and looked through: no face cut off, nobody in two places, no card lost sight of.
- **Verification:** One film at 3, 5 and 10 players watched from start to end on the every-seat page.

### U7. Bring in the Copycat and the computer players

- **Goal:** The film tells the truth in the game as it will be played.
- **Requirements:** R1 to R3, R5 to R10, R22
- **Dependencies:** U6, and `sag/look` with plans 007 and 008 merged. Until then, U1 to U6 are reviewed, pushed and shown on their own, and the session that leads `sag/look` hears that they are ready. U7 is a second, smaller pass with a review of what it changed. If the other two are late, that session decides whether the film goes in first
- **Files:** `src/client/beats.ts`, `src/client/film.ts`, `src/client/film-words.ts`, `src/client/film-screen.tsx`, `test/film.test.ts`, `test/photos.mjs`, `TODO.md`
- **Approach:**
  1. Merge `sag/look` in.
  2. Add the scene for `copycat-looks`: a look at a player's card in the bunk room. It turns up both cards and moves none.
  3. Ask plan 007's `countsAs(card, copied)` in `src/game/roles.ts` what a card counts as, with `copied` from the result. It answers for any card, also in a vat and in mid-film. Write no second rule. Call it from `film-words.ts` and `film-screen.tsx`, so that `film.ts` still loads nothing but `beats.ts`.
  4. Show "as Monster" on that card when it is raised and at a player's place. In a vat it stays plain, as on plan 007's winner's screen. Raised and in the closing it is a smaller line under the card's name. On the shelf it stands in place of the name.
  5. The Copycat always plays itself, in a meeting too: its own portrait, with the copied card's face on its paper as plan 007 draws it. Among the Monsters it takes the last actor's place.
  6. News: two cards are alike only by their printed names. A Copycat that lands and counts as a Monster reads "Ann has the Copycat now. It counts as a Monster.", without "Ann looked." The closing's rules about who had, kept or woke up with a card go by what it counts as, for the dealt and the final card.
  7. The Copycat may act right after it copied. Line 1 of that second scene starts "So Ann ...". One that copied the Night Guard reads "Ann copied the Night Guard, so Ann checks too.", and "still checks" when Ann's card has moved.
  8. A swap can now come before the Monsters wake, so every kind of scene needs its "still" form. A meeting's is "Ann and Bella were dealt Monsters, so they still meet in the dark.", and it has no line 2, because one of them may have lost the card. The Superfan's is "Ann, the Superfan, finds out that Bo and Cy were dealt Monsters.", whenever one of those named has lost the card.
  9. Check the merged mixes: today none has three Monsters and the Copycat, so three at a meeting is the most.
  10. Draw the plug on a computer player's helmet from the result's seats.
  11. Claims (R22) come beside the result, as `view.claims`. When plan 008's `lastCard` for a seat isn't the card it was dealt, a second strip of tape says it, in plan 008's own form (sag-9, 2026-12-31: a speech mark and the card's bare name, never "says ...", and "was Monster" for a machine that owned up): 1.6 high letters, at most 16 wide, above the name on the actor's plate, and under the place's name in the closing. The closing also catches the Quitter, who sleeps and is never an actor. With no claims there is nothing to show.
  12. Commit steps 1 to 3 together: typecheck is red until they are all in, as KTD3 intends.
- **Test scenarios:**
  - The random nights of U1 with one Copycat in the mix: the same checks hold, for each card it can copy.
  - A Copycat that copied a Monster and ends at a player's place: the closing shows a card marked "as Monster" there.
  - A Copycat that copied the Swap Tech: a swap comes before the Monsters, and the scenes keep that order.
  - A Copycat that copied the Brain Thief takes a Monster before the Superfan looks: the Superfan's line says "were dealt".
  - A seat whose last claim matches the dealt card shows no claim; one that differs does. Photographed on a meeting of three Monsters and in the closing, both at ten players.
- **Verification:** All checks pass on the merged branch, and the captions of twenty nights with a Copycat read right aloud. The handover names the look on the real TV as still open.

---

## Verification Contract

Before any check that starts a server, `netstat -ano | grep ":8787 .*ESTAB"` must print nothing. While somebody plays, only write. This branch's ports are 8799 to 8801, and every command below names one: without a port, some of them open the family's live game.

This branch's every-seat page: `pnpm start 8801` with `GARY_STATE` set to a scratch folder, then `pnpm solo 10 8801`. The first number is the seats.

| Check | Command | Proves | Units |
|---|---|---|---|
| Types | `pnpm typecheck` | Every kind of event has a length and a scene | all |
| Rules and words | `pnpm test` | R1 to R3, R7, R8, R13, R14 on random nights; sounds in order | U1, U2, U3, U7 |
| Whole games | `pnpm play 8799` | R4, R16 with real screens | U3, U7 |
| Photos | `pnpm photos <folder> 8800` | R9 to R12, R14, R15, R17, R18, R20 | U3 to U7 |
| Eyes | open every film photo at full size | R20, R21 | U4 to U7 |
| On the TV | one ten-player film on the real board, after reloading the board and every phone | Cuts land on time, the shelf and a swap can be read | after the merge, with Briggsy |

The browser checks need `GARY_CHROME`. After one `pnpm build`, `GARY_BUILT=1` lets them run side by side.

---

## Definition of Done

- R1 to R22 hold on this branch with `sag/look` merged in, and every check above passes but the one on the TV. The handover names that one as open, and that the 16 narrator lines still have to be recorded once Briggsy has picked a voice.
- Every scene was photographed at 3, 5 and 10 players and looked at.
- U1 to U6 were reviewed file by file, and then what U7 changed, with somebody trying to learn a card or the winner before its moment.
- No half-built or abandoned scene, picture or sound is left in the branch.
- `README.md`, `docs/art-log.md` and `TODO.md` say what is true now.
- Briggsy has watched it on the every-seat page. The TV and the family come after the merge into `sag/look`.

---

## Appendix

### Scenes and jokes
"Ann" and "Bo" stand for players. A bubble belongs to the actor unless another mouth is named.

| Event | Line 1 / line 2 | Bubbles |
|---|---|---|
| `monsters-meet` | Ann and Bo meet in the dark. / Monsters. Both of them. | "Nice hair." "It was Gary's." · "You too?" "Me too!" · "Same wig." "Awkward." · "I'm full." "Liar." · "Did you save me some?" "No." · "Shh." "You shh." |
| `monster-looks` | Ann, the only Monster awake, opens Vat 1. | "Needs salt." · "Is this soup?" · "Smells like Gary." · "Just a snack." · "Do you deliver?" · "So lonely. So hungry." · If it is another Monster: "There you are." · "Hello, handsome." · "Room for one more?" |
| `superfan-sees` | Ann, the Superfan, finds the Monsters: Bo and Cy. · One: Ann, the Superfan, finds a Monster: Bo. / They never noticed. (Bo never noticed.) · None: Ann, the Superfan, looks for the Monsters. / None of you was dealt one. Sad. | Whispered: "Best night ever!" · "I knitted them a scarf!" · "We're basically related!" · "I can smell them from here!" · "Don't faint. Don't faint." · "I want that hair." · If none: "But I baked a cake." · "I'll wait up." · "I even combed my doll." |
| `pair-meets`, two or more | Ann and Bo bump into each other. / Clones. Both of them. | "You're the copy." "No, you are." · "Nice face." "It's mine." · "Stop copying me." "Stop copying me." · "I was first." "Prove it." · "You drip." "You drip." · "You got my good ear." "Too late." |
| `pair-meets`, one | Ann, the Clone, looks for the other one. / The other one was dealt to a vat. (And finds nobody, if no vat was dealt one.) | "Hello? Me?" · "Lazy." · "I'll wait." · "Which one is me?" · "Save me a towel." · "Typical." |
| `psychic-player` | Ann, the Psychic, looks at Bo's card. | "I knew that." · "My third eye itches." · "I also see lunch." · "The spirits say: yikes." · "I see a card." · "That will be ten dollars." |
| `psychic-vats` | Ann, the Psychic, looks in Vat 1 and Vat 3. | "I see green." · "The future is wet." · "This counts as work." · "Two for one." · "The spirits can't swim." · "I see bubbles." |
| `thief-steals` | Ann, the Brain Thief, swaps cards with Bo. · Still: Ann was dealt the Brain Thief, so Ann still swaps cards with Bo. / News | "Ooh. Roomy." · "Barely used." · "Finders keepers." · The sleeper: "Five more minutes." · The sleeper: "Not the good brain." · The sleeper: "Is it Tuesday?" · If she got a Monster: "Oh no. It bites." · "It growled." · "Can I return this?" |
| `tech-swaps` | Ann, the Swap Tech, swaps Bo's card with Cy's. · Still: Ann was dealt the Swap Tech, so Ann still swaps Bo's card with Cy's. / News | "What does this do?" · "Not my problem." · "Did it work? Don't care." · A helmet in a chair: "Who turned me around?" · A helmet in a chair: "I feel taller." · A helmet in a chair: "That tickles." |
| `chief-swaps` | Ann, the Chief, swaps cards with Vat 2. · Still: Ann was dealt the Chief, so Ann still swaps with Vat 2. / News | "Don't tell me." · "I don't look. I manage." · "Fine. Surprise me." · "It's slippery." · "I'll blame Gary." · "Something licked my hand." |
| `guard-checks` | Ed, the Night Guard, checks their own card. · Still: Ed was dealt the Night Guard, so Ed still checks. / Ed has the Chief now. Ed looked. | "Still me. I checked twice." · "Same old me." · "Still me. Is that good?" · "Nobody wants to be me." · "I counted my teeth, too." · "Nothing happened. I think." · If it changed: "That is not my card." · "Who is this?" · "This photo is not me." |

**The title's caption:** "You voted Di out. But who is Di now?" · "You voted Bo and Di out. But who are they now?" · from four on, "You voted four people out. But who are they now?"

**News in a swap,** the first that is true, or nothing:
1. Both cards alike: "Two Regular Crew cards. Nobody will ever know."
2. A Monster lands at a player: "Bo has a Monster now." Then "Bo looked." if Bo took it as the Brain Thief in this scene, "Bo didn't look." if Bo swapped with a vat in this scene, "Nobody told Bo." for anybody else. If Bo was dealt that very kind of card, lost it earlier in the night and gets one back: "Bo has a Monster again. Bo never knew it was gone."
3. A Monster goes from a player into a vat: "Di put a Monster in Vat 2. Di didn't look."
4. The Quitter, the Superfan or the Safety Officer lands at a player, in that order: "Bo has the Quitter now.", with the second sentence of rule 2. From a player into a vat, as rule 3.

**The closing,** the first that is true, seats counted from the first. A joke of two sentences takes both lines, with the punch line on line 2:
1. "Di had a Monster for a while. / Di never knew." Was not dealt a Monster, does not end with one, and didn't take it as the Brain Thief.
2. "Not one of you kept your own card."
3. "Not one card moved. / The rest was all you."
4. "Only Cy voted for a Monster. / Nobody listened." The card voted for is a Monster at the end. No Monster went out, by votes or taken along, and no card is still face down.
5. "Every Monster spent the night in a vat. / Fast asleep." No Monster lay at a player's place at any moment, and no card is still face down.
6. "Bo went to bed as Regular Crew. / Bo woke up with a Monster." · "Last night Bo was Regular Crew. / Those were the days." · "Bo's card said Regular Crew at bedtime. / Read it again, Bo." · "At bedtime Bo was Regular Crew. / It was a long night." The first seat that ended with a Monster, the Quitter or the Superfan and wasn't dealt one. The first name is the card Bo was dealt.
7. In the other rounds, one of: "Somebody has some explaining to do." · "You know what you did." · "It seemed like a good idea at the time." · "You all looked so innocent this morning." · "And then you had breakfast together." · "Everybody acted very normal about it."

**The Copycat,** for U7: "Ann, the Copycat, copies Bo's card. / The Copycat counts as the Chief now." Its six bubbles: "Meow. I mean, hello." · "I am a human person." · "I pay taxes." · "Where is the tuna?" · "This is my real face." · "Hire me."

### The narrator's lines
Clips are named by moment and place in the list, so this order is fixed once they are recorded.
- `film`: "Before anybody leaves, a short film." · "The cameras saw everything. So did I." · "Here is last night. I took out the snoring." · "You did this. I only filmed it."
- `film-thief`: "That is not where that goes." · "That is theft. I will allow it." · "Please wash your hands."
- `film-tech`: "I am not cleaning that lever." · "The warranty does not cover that." · "Nobody asked for that."
- `film-chief`: "No peeking. That is policy." · "A decision was made. Eyes closed." · "That vat was for display only."
- `film-end`: "And that is how you got here." · "The end. Somebody should apologize." · "That was last night. I have filed a complaint."

### Sources
- `docs/big-bets/02-the-cartoon-ending.md`: the idea. This plan is the family version of it: one laptop, one TV, nothing shared, no cost per game.
- `docs/plans/004-the-good-looking-version.md`, "The look", "Rules for secrets" and "Where it stands": sizes, secrets, and how a picture is painted.
- `docs/insights/`: 001 (a laptop that slept), 002 (an event can hold what its own player must not see), 007 (old saved rooms), 008 (a moved test can stop testing), 009 (a new card can break an old card's promise), 011 (a picture must be held to stay), 013 (a name that measures itself needs still ground).
- Browser facts: [an edge-on face is not drawn](https://drafts.csswg.org/css-transforms-1/#transform-function-lists), [`*` doesn't match pseudo-elements](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/Universal_selectors), [a missing end keyframe uses the element's own style](https://drafts.csswg.org/css-animations-1/#keyframes).
