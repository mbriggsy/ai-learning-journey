# Plan 008: computer players for the empty chairs

*Draft, 2026-12-31, written against `74a00dbc5`. No blind reader has checked it yet, and no code is written.*

Briggsy, 2026-12-31: "Yeeeeaaaah let's just build it... It's just software, easy enough to change if we don't like it." The idea is in [03-ai-crew.md](../big-bets/03-ai-crew.md). This version has no voices, no microphone and no paid model. Where this plan and `CLAUDE.md` differ, `CLAUDE.md` wins.

## What we get
One person with one phone can play a full round, and so can two. The captain fills empty chairs with computer players, 3 to 10 seats in all. They are dealt cards like anybody, answer at night, talk in speech bubbles on the main board, lie when their card calls for it, accuse, answer back, and vote. It starts at once, works without internet and costs nothing per game.

## Settled first: what thinks for them
**Plain code, alone.** Claude, through the `claude` command, is left out, also as an extra.
- **Why not Claude:** the game's server runs in a sandbox that can't start a program, so it would need a second one beside it. It also needs internet and Briggsy's sign-in. An extra that a game never waits for could only add jokes, and Claude can write those once, now, while we build.
- **Why not the practice players in `sim/gary.mjs` as they are:** they list every deal that fits what was said, and take it that the crew never lie or slip up. When one seat told a random crew story, another seat was left with no possible deal in 29% to 37% of games. They also need every seat to speak, and the Copycat makes their list up to 16 times longer.
- **What instead:** a computer player deals the cards again in its head, thousands of times, always keeping what it knows for certain, and stays longer on the deals that fit what was said. A story that doesn't fit makes a deal unlikely, never impossible. So it can't get stuck on a person who lies, slips up or says nothing.
- **How it lies:** it weighs about ten stories, asks of each "what would somebody who knows nothing think of me then?", and picks one of the best. Nothing is trained, and a new card needs no new table.

**Tried, in a throwaway program,** 1,500 rounds a size with the mixes the game deals:

| Seats | Crew win | Monster side wins | Crew votes that land on a Monster | The same, voting blind |
|---|---|---|---|---|
| 3 | 46% | 46% | 78% | 60% |
| 5 | 45% | 50% | 56% | 36% |
| 8 | 43% | 50% | 47% | 24% |
| 10 | 44% | 48% | 47% | 22% |

Over all eight sizes the crew won 40% to 46%. When everybody votes blind they win about 35%, and with the sloppy practice players 41% to 56%. So: no saints, no fools. One line, with ten stories weighed, takes 7 to 14 thousandths of a second.

## Who they are
**The station's machines.** Nobody else applied. A machine can't be mistaken for a card, because every card is alive, and no machine's name starts with "The". Each wears a numbered helmet like everybody.

| Name | What it is | How it talks |
|---|---|---|
| Decaf | the coffee machine | Tired. "I have been up since I was built." |
| Paper Jam | the printer | Office revenge. "Please clear tray two and your conscience." |
| Chirp | the smoke alarm | Panic. "I am not shouting. This is my only volume." |
| Leftovers | the break room fridge | Cold. "I keep things. Mostly grudges." |
| Wet Floor | the mopping robot | Few words. "I clean up after this. Every time." |
| Scale | the bathroom scale | No tact. "I know what everybody weighs. I am saving it." |
| Snooze | the alarm clock | Late. "Can we do this in nine more minutes?" |
| Treadmill | the gym | Cheers for everything. "Great arguing, everyone! Ten more!" |
| Tumbles | the dryer | Lost socks. "One goes missing every load. Nobody votes about socks." |

- **A bubble is a plain sentence, then a joke.** The sentence has the same words for people and machines: "I was dealt the Psychic. I looked at Vic's card: the Monster." The joke comes from that machine's own list and is picked by public things only, so a liar and an honest player with the same turn tell the same joke.
- **A joke never says anything about the round.** At most 60 letters, twenty for each machine, in five kinds: a claim, an accusation, an answer, a question, "it was nobody". A machine goes through its list before it repeats itself.
- A personality changes the jokes and nothing else. No toaster, lift, vending machine, door or vacuum cleaner: other people's stories own those.

## The public claim record
Shared with the cartoon ending (plan 006). It lives in `src/game/claims.ts`, and every screen gets it as `view.claims`, oldest first.
```ts
export type Said =
  | { is: 'dealt'; role: Role }                      // "I was dealt the Psychic."
  | { is: 'night'; fact: Fact }                      // what they say they did or saw: the same shapes a phone is told
  | { is: 'accuse'; seat: number; why: Why | null }  // "I think it's Vic."
  | { is: 'nobody' }                                 // "I think every Monster is in the vats."
  | { is: 'ask'; seat: number }                      // "I can't hear you, Vic."
export type Why = 'one-card-two-claims' | 'seen-as-monster' | 'stories-differ'
export interface Claim { by: number; at: number; says: Said[]; joke: string | null }
```
- `by` and `seat` are places in the round. `says` holds one to four things, in the order said. `at` is milliseconds from the start of the talk by the round's clock, so a pause moves nothing. For people `joke` and `why` are null, and they can't send `ask`.
- **The newest card a seat claims is the one that counts.** `lastCard(claims, seat)` gives it, or null. That is what the film asks for.
- The record is kept through the vote and the result, and a new round starts an empty one. A claim is never checked against the truth, and nothing marks a lie before the end.

## The talk
**When, and who, depends on public things only.** One function decides it, and it is handed the main board's view, never a seat's. So no pause, order or silence can give a card away.
1. Nobody speaks in the first 20 seconds, while everyone reads their phone, or starts in the last 12.
2. First each machine says what it was dealt and did, in an order made from the room code and the round.
3. Then up to ten more lines, at most two from each: an accusation, a question, a changed story. Whoever was accused since they last spoke goes first.
4. When a person taps a claim, a machine answers about four seconds later: the one they named, or else the next in order. At most two extra answers from each.

- **Pace:** a line stays 1.5 seconds plus 0.055 for each letter, 9 at most. The next one comes 1.2 seconds later in the first round, and 6 seconds later after that, so people can talk. With four machines the cards are out by about 0:50 and the talking is done by about 2:25. With nine: about 1:25 and 3:25. The captain can call the vote at any time, as now.
- **An accusation gives a reason only if the record shows it:** two claims to a card there is one of, somebody who says they saw a Monster there, or two stories that can't both be true. Otherwise: "Just a feeling."
- **Being quiet is never a reason.** A person who has tapped nothing is asked once: "I can't hear you, Vic. Tap your card on your phone."

## People talk back
The machines can't hear the room, so a phone gets two buttons in the talk. They are optional, and what you tap goes on the main board as your claim.
- **"What I was":** pick a card from this round's list. If that card does something at night, pick who or which vat, and what you saw. Then "Say it". **"Who I suspect":** a player, or "Nobody. They are all in the vats."
- **The buttons are the same for every card,** in the order of the public list. What comes after "What I was" follows the card you say, never the card you hold. You can say something new; the newest counts. Ten claims a round.
- **Only at a table with a computer player.** People at a table of their own should look at each other and not at a phone, and that game stays exactly as it is. The film works without claims.

## At night, the vote, and the clock
- **Night:** a legal pick at random. Nobody knows anything yet, so there is nothing to be clever about. They answer whatever question their seat is shown until it is done, so the two questions of plan 007 need only its `step` in the tap.
- **Vote:** they weigh what they believe, then what the table believes, then a little for whoever was accused most. The monster side votes for the best target who isn't one of theirs. Somebody who thinks they hold the Quitter votes for the player least likely to go. If "nobody" looks best, they vote to their left, as the board says.
- **A machine never holds anybody up.** It is done 1.5 to 5 seconds into the deal, 3 to 11 into the night, 2 to 4.5 into the vote: always inside the phase's shortest time.
- **With two people, each can tell that the other was last.** A full table hides that; two people can't. Every phone has a question to answer, so it says who is slow, not what they hold.

## Hard cases, worked out
The percentages come from the throwaway program, with a real five-player mix: two Monsters, Superfan, Brain Thief, Swap Tech, Chief, Night Guard, Regular Crew.

| Case | What happens |
|---|---|
| Decaf was dealt a Monster. Vic says: "I took Decaf's card: Regular Crew." | Decaf thought it was still on the Monster side at 76%. Now 31%, and Vic 68%. Its next line owns up and accuses Vic: it is crew now |
| Chirp, the Brain Thief, took a Monster | It is on the Monster side and knows it. It says "Brain Thief" and names another card |
| Two people say Chief, there is one | 35% and 36%, against 26% to 28% for the two who said nothing. "Two claims" is now a reason, not proof |
| Everybody's story fits, so every Monster was dealt to a vat | The Chief goes to 58%, though he told the truth: he swapped blind with a vat, and two of the three held a Monster |
| A person says "I was dealt the Monster" | 19%, less than the quiet ones: people rarely say so while they still hold it. With the Quitter in the round it proves nothing |
| A person never taps | Asked once, and never accused for it. In the trial they went out about as often as the others from four seats up, but 41% against 24% at three. So the lobby says that five or more plays best |
| The only person's phone falls asleep in the talk | The talk goes on. After 20 seconds nobody is captain; they are again when it wakes. A vote waits its full 60 seconds for them |
| Everybody has left | The round runs out on its clocks, shows its result and stops there. Machines never start a round |
| The room is paused | The machines stop too. A person can still tap a claim, and gets an answer after the pause |

## The seat, and what it may know
- A computer player is a `Player` with a `bot` name and no phone. It is never asleep, never captain, never dropped by a restart, and its seat's token can't be typed by any phone.
- **It is handed `phoneView(room, id)`, exactly what a phone in that seat would be sent,** and one secret number for its dice, drawn at the start of the round, after the deal, only at tables that have machines. It keeps no memory of its own: what it said is in the record. So after a restart the talk goes on where it was, one line at a time, never in a burst.
- **Every line is the same amount of work.** An honest player weighs the same ten stories and doesn't use them, or a liar would be a hair slower.
- **Adding:** the captain taps "Add a computer player", in the lobby and at the result. Each tap adds one that isn't here yet and whose name nobody has. "Remove" works as on anybody. They stay for the next round. If the station is full, a person who joins between rounds gets the newest machine's chair. During a round they read: "Every chair is taken until this round ends."
- **The early end of a phase counts people only.** Today a phase waits its full time until somebody has done something, in case every phone is asleep. A machine being done must not count as somebody.
- **If the thinking fails,** the seat makes a random legal move, or says a line with only a joke in it. Every machine's move must finish its phase or add a line, or its alarm would ring for ever.

## What people see
- **A small plug on the helmet,** everywhere a helmet is shown, and the word "computer" in the lists. Never a color. No new sound: adding one plays the helmet sound, as for a person.
- **Lobby, captain's phone:** the button above the list, and "Five or more at the table plays best." With too few: "2 more needed. A computer player counts." **Main board:** "The captain can add computer players."
- **Talk, main board:** the newest line in a big bubble with its speaker's helmet and name, the one before it smaller above. They stay until others push them off. They cover the lower part of the crowd, never a face, and stay clear of the sign and the monitors. Both hide during the morning and a pause.
- **Under each name in the talk and the vote:** "says Psychic", the newest card they claimed. Nothing for those who claimed none. People lose track of who said what, so this helps them too.
- **Talk, phone:** "The computer players can't hear you. Tap it here.", then the two buttons, above the list of cards.

## Every file that changes
**New, and only ours:** `src/bots/crew.ts` (the nine and their jokes), `turns.ts` (when), `think.ts` (what a seat believes), `play.ts` (what it does and says); `src/server/bots.ts` (the next move in a room, worked out from the saved room alone); `src/client/said.ts` (a claim as a sentence); `sim/crew.mjs`; `test/bots.test.ts`, `test/claims.test.ts`; `public/art/bot/`. New and shared: `src/game/claims.ts`.

| Shared file | What changes |
|---|---|
| `src/game/round.ts` | `bot` on a player and a seat; `claims` and the dice on a round; events `add-bot` and `say`; captain, disconnect, a full station, the early end; "players" for "people" in two messages. While a machine sits, only mixes whose cards it knows are dealt. `readSaved` gives an old round an empty record |
| `src/server/room.ts` | The alarm is the earlier of the round's and the next machine's. When it rings, the machines that are due move, then the clock ticks. Noticing a nap still goes by the round's clock |
| `src/server/views.ts` | `claims` at the end of the public view, `bot` (a name or null) at the end of a player. Nothing in `You` |
| `src/server/messages.ts` | `add-bot` and `say`, read field by field. A phone can't send a joke or a reason |
| `src/client/phone.tsx`, `phone.css` | The lobby and result button; the two talk buttons and their steps, all with `useTap` (insight 006) |
| `src/client/tv.tsx`, `tv.css` | The bubbles in `TalkScreen`, "says" on the ledge, one line in the lobby |
| `src/client/parts.tsx`, `art.ts` | The plug on `Badge`, "computer" in `PlayerTag`, nine pictures |
| `test/helpers.ts`, `views.test.ts`, `round.test.ts`, `play.mjs`, `photos.mjs` | Below |
| `docs/rules.md`, `README.md`, `scripts/solo.html` | One paragraph: a computer player is a player like any other. "Try it alone" starts with one phone. `pnpm solo 1` and `2` work |

**When the Copycat is in:** the tables over cards and facts (the phone's steps, the sentences, what a seat believes) are typed, so `pnpm typecheck` names each one that lacks it. `think.ts` learns the copying, the machines learn to say "I was dealt the Copycat. I looked at Vic's card and became the Chief.", and its mixes open up at their tables. Until then those tables aren't dealt it, so nothing breaks in between.

## Build order
1. **The claim record.** `claims.ts`, `say`, the view, old rooms, their tests. *Done when the secrecy tests pass and plan 006's builder has the file.*
2. **Seats that play badly.** Add, remove, captain, full station, restart, and random legal moves without talk. *Done when one person and two to nine machines finish a round in a test, with nobody tapping but the captain.*
3. **Turns, and the alarm in `room.ts`.** *Done when a whole room runs on the real server, through a pause and a pulled plug.*
4. **Belief and the vote.** Its own quick night first, checked against the real engine. *Done when the secrecy and night tests pass.*
5. **Stories, accusations, reasons, answers,** then `sim/crew.mjs`. *Done when the marks below are met. The marks don't move to fit the result.*
6. **Sentences and jokes.** *Done when somebody has read all 180 jokes aloud and thrown out the weak ones.*
7. **The screens.** *Done when `pnpm photos` passes and one solo round has been played in real time on the every-seat page.*
8. **Bring in the Copycat** and teach it to them. *Done when `sim/crew.mjs` and `pnpm play` pass again, also with `GARY_CARD=copycat`.*
9. **Nine small portraits** beside the bubble, painted like the cast and never framed like a card. About $1.60, inside the $30; stop at $3. Until then the helmet stands there alone.
10. **The whole-file review,** with somebody trying to learn a card from what the machines say, when they say it, a phone or the board. Then distill. Then Briggsy plays it, alone.

## How we know it works
- **It can't cheat** (`bots.test.ts`): `scramble` moves from `views.test.ts` to `helpers.ts`, and also changes the other seats' dice. For every size, phase and machine: change everything that seat can't know, and its move, its words, its moment and the number of deals it tried stay the same. A tenth of the usual thinking is enough for this.
- **It isn't blind either:** change a fact it does know, and most of its lines change. **Its night is the real night:** 5,000 random nights give the same final cards as `engine.ts`.
- **It always finishes:** every size with one and with two people who never tap; thinking that throws an error; a room with only machines left.
- **Seats** (`round.test.ts`): a machine is never captain; a restart doesn't drop it; a full station gives a person its chair between rounds and not during one; a phase with only machines done still waits; a table of people draws the same dice as today.
- **Claims** (`claims.test.ts`): refused outside the talk, for a card not in the round, for yourself, after ten, and at a table of people only. Kept through the result, gone in the next round. A room saved without them still draws. Every reason is worked out again from the record by a second function. The joke is the same whatever the seat was dealt.
- **Two old checks are loosened, for `claims` alone:** "no card's name in what everyone gets", in `views.test.ts` and `play.mjs`. `play.mjs` checks instead that a person's claim is word for word what that phone sent. The exact lists of fields there gain `claims` and `bot`, and nothing else.
- **Marks for `sim/crew.mjs`,** fixed now, 1,500 rounds a size through the real `step`: the crew win 37% to 60%, and the monster side at least 30%. Crew votes land on a Monster 1.2 times as often as blind ones at three and four seats, 1.4 times from five. A person who says nothing goes out at most 1.3 times as often as the others from five seats. From five seats, all but one vote for the same player in at most 35% of rounds. A machine dealt a Monster never opens by saying so.
- **Browser** (`play.mjs`): one phone and four machines, two phones and eight, the plug pulled in the middle of the talk. No screen is sent the same view twice.
- **Photos:** the longest bubble with ten long names, on the crowd and beside the wake-up sign; "says Safety Officer" under ten helmets; every step of the claim buttons on the smallest phone; the captain's lobby with ten; a shut phone still the same, letter for letter, for every card, now also with machines at the table.
- **Break it on purpose:** hand the brain the final cards, let the order of speaking depend on a card, count a machine as somebody who is done. A test must go red each time.
- **Somebody must look:** can each bubble be read from the couch before the next one? Is it funny the third time?

## What could go wrong
- **They talk too much, or feel stupid to a person.** Rounds between machines find faults; they are no score. What Briggsy says after playing decides, and every number about pace stands in `turns.ts`.
- **A sentence is false in some round** (insight 009). Read each one as every card, and with the Copycat, before step 7.
- **Three builds in the same files.** Step 1 goes to plan 006 early, and this branch takes in the Copycat before it is merged.

## Briggsy's calls, with the default we build on
1. **Who they are.** Default: the nine machines above. Or: strike any, or name others.
2. **Claim buttons at tables of people only.** Default: off. Or: on, and then the film can show what everybody said.
3. **How much they talk.** Default: about three lines each, and an answer when you tap.
4. **Nine small portraits, about $1.60 of the $30.** Default: yes, as the last step.

## Left out on purpose
Voices, a microphone, any model, the `claude` command. Machines that listen to the room, stand in for a sleeping phone, gloat at the end, or remember last round. Personalities that play differently, and a difficulty setting: in the trial, sloppier voting changed the results by 3 points at most. Vouching for somebody. Any new rule.
