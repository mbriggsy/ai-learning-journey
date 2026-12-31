# Plan 002: a pause button, and vats you can find

From Briggsy's first round (2026-12-29): "We need to be able to pause timers. And I couldn't find the vats to draw a card from." The saved round shows no phone locked an answer that night. One of them was asked "Which vat will you swap your card with?"

## 1. Pause
**What people see**
- The clock at the top of every phone is a button with a pause sign. Anyone can stop the clock for everyone, and anyone can start it again. (First built for the captain only. Briggsy, 2026-12-31: "I think any player should have that option not just the cap.")
- While it is stopped, every phone's clock stands still and says "Paused". The TV says it big: "Paused. Nobody eats anybody. You can still look and answer on your phone. Anyone can tap their clock to start it again." The names on the TV stay in view, so everyone can see whose phone is asleep.
- **Taps still count while paused.** Anyone can look at their card, answer and vote. The round just doesn't move on until the clock runs again.
- It works in every phase with a clock: `deal`, `night`, `talk`, `vote` (and `dawn`, until plan 003 took it out). Not in the lobby or on the result, where nothing runs.

**Rules, in `src/game/round.ts`**
- The room gets `pausedAt: number | null`. A room saved before this change has no such field: treat it as not paused.
- Two new events, `pause` and `resume`, each with `by` and `phaseNo`. From anyone in the room, someone waiting for the next round included. A pause that arrives after the phase's time is up is ignored, and the phase moves on.
- While paused, no phase ends: not at the time limit, and not because everyone is done.
- `call-vote` still works while paused. It does the resume sums first, then opens the vote.
- On resume, with `d` the length of the pause: add `d` to `startedAt`, `endsAt` and the round's `lastPhaseAt`. For each player whose phone is asleep, `droppedAt` becomes the earlier of `droppedAt + d` and now. So a pause never uses up anyone's 20 seconds of grace.
- Phones lock in any real pause, so the clock starts again with at least 20 seconds on it. The same for everyone, whoever has answered, so it tells nobody anything.
- No pause waits for one phone: whoever is awake can start the clock. Stop and start are two different taps, so two people tapping at once can't undo each other.
- If the laptop sleeps or the server restarts during a pause, the round is still paused afterwards, with the same time left. `was-away` changes nothing then, and doesn't use up the phase's one fresh clock.
- A pause has no time limit.

**What screens are sent:** `pausedAt` goes to every screen. It says only that the clock stands still, not who stopped it. A secret tap during a pause is still sent to nobody but the phone that made it.

**On the screens:** a stopped clock shows `endsAt - pausedAt`. The phone's own last-second send of a ticked answer must not fire while paused, and must be set again on resume. The TV's "Wake your phones" in the last 10 seconds of the talk follows the same clock.

## 2. Vats you can find
- **The cause:** holding the bar shows the question on top of the vats and names it is asking about. Letting go hides the question again. And the vats are three plain green boxes.
- **The fix:** the question gets its own box at the top of the night screen. Hold the bar and it shows there, with the vats and the names still in view below it. That box is the same size for every card, or its height would give the card away. It fits the longest question any card can get.
- **What gives way on a small phone:** with the bar held, all three vats and the first row of names are in full view at 390x844, 390x664 (Safari with its bars), 360x600 (the every-seat page) and 320x568. The rest of the names scroll. At 320x454 only the vats must show.
- **Two thumbs work.** People hold the bar with one and tap with the other. A browser makes no click for a second finger, so the answers listen for the finger itself.
- **The vats look like vats:** a glass tank with a card floating in it, drawn in code. Above them, "The vats. One spare card in each." Above the names, "The players."
- The same on every phone, whatever its question, as now.

## 3. Tap or hold (added 2026-12-31)
Briggsy, playing: "the hold to read your question - can it be a toggle?" A press under 350 ms opens the secret and leaves it open; the next tap shuts it. A longer press shows it only while the finger is down, as before. It is the same for the card, the question and "what you know". While it is open the bar runs empty, so everyone can see the time go. A secret left open shuts by itself after 15 seconds, when the phone sleeps or loses focus, and when the phase moves on or the answer is locked.

Same day, about the crew's harmless question: "is that just force every player to do something?" It is, and the question now says so: "You sleep tonight. Play along, so nobody can tell:".

And about the Brain Thief's question: "do I get to see the card?" Yes, at dawn, and the question never said so. Now all five real questions say whether you see a card, and when. He asked again an hour later ("do I see the card I swap with?"), with the old words still on his screen: a round keeps the words it was dealt with. The questions now start with what you do, in his word, "swap", and end with what you see.

## 4. You only see your card if you're allowed (added 2026-12-31)
Briggsy, on "Nobody could have moved it": "I think that's too much info", and then, "you only see your card if you're allowed". The phone used to work out from the round's cards, and from what its player had seen, whether their card could have moved. Now:
- Only the Night Guard, who looks last, is told what they hold. The Brain Thief is told the card they got, "maybe". The Chief is told which vat it came from.
- Everyone else reads the same words in every round: "It may have been swapped." (A longer version went the same day: "Cards may have moved covers it.") Nothing on a phone or the TV says who could have moved a card, or that nobody could.
- The TV still lists the round's exact cards before the night and during the talk, as the box game does with its tokens. Who has them, and which are in the vats, is the mystery.

## How we know it works
- `test/round.test.ts`: a pause outlasts every time limit; everyone done while paused moves on only at resume; the time left is the same before and after; a phone that dropped before or during the pause still gets its 20 seconds; anyone can pause and anyone can resume, someone waiting included; two people tapping at once; at least 20 seconds left after; a pause at the last moment; calling the vote while paused; the laptop asleep during a pause; an old saved room.
- `test/views.test.ts` and `test/play.mjs`: `pausedAt` is on the list of public fields, and a tap made during a pause reaches no other screen.
- `test/play.mjs`: a real pause at every table size, and in a browser the button tapped, the vats in view while the bar is held, and a vat ticked by a second finger.
- `test/photos.mjs`: paused, on the TV and on a phone with a long name, and the night screen held, at every size. It measures what is in view and that the question's box never changes size.

## Not in this plan
A pause button on the TV, longer clocks as a setting.
