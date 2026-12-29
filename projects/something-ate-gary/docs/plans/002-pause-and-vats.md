# Plan 002: a pause button, and vats you can find

From Briggsy's first round (2026-12-29): "We need to be able to pause timers. And I couldn't find the vats to draw a card from." The saved round shows no phone locked an answer that night. One of them was asked "Which vat will you swap your card with?"

## 1. Pause
**What people see**
- The captain's clock, at the top of their phone, is a button with a pause sign. One tap stops the clock for everyone. One more tap starts it again.
- While it is stopped, every phone's clock stands still and says "Paused". The TV says it big: "Paused. Nobody eats anybody. You can still look and answer on your phone. Ann can start the clock again." It names the captain of that moment, because the job passes on when a phone locks. With every phone asleep: "Wake a phone to start the clock again." The names on the TV stay in view, so everyone can see whose phone is asleep.
- **Taps still count while paused.** Anyone can look at their card, answer and vote. The round just doesn't move on until the clock runs again.
- It works in the five phases with a clock: `deal`, `night`, `dawn`, `talk`, `vote`. Not in the lobby or on the result, where nothing runs.

**Rules, in `src/game/round.ts`**
- The room gets `pausedAt: number | null`. A room saved before this change has no such field: treat it as not paused.
- Two new events, `pause` and `resume`, each with `by` and `phaseNo`. Captain only. A pause that arrives after the phase's time is up is ignored, and the phase moves on.
- While paused, no phase ends: not at the time limit, and not because everyone is done.
- `call-vote` still works while paused. It does the resume sums first, then opens the vote.
- On resume, with `d` the length of the pause: add `d` to `startedAt`, `endsAt` and the round's `lastPhaseAt`. For each player whose phone is asleep, `droppedAt` becomes the earlier of `droppedAt + d` and now. So a pause never uses up anyone's 20 seconds of grace.
- Phones lock in any real pause, so the clock starts again with at least 20 seconds on it. The same for everyone, whoever has answered, so it tells nobody anything.
- The captain's phone may lock during a pause. The job passes on after 20 seconds, as always, and the new captain can start the clock. If nobody from the round is there, someone waiting for the next one can.
- If the laptop sleeps or the server restarts during a pause, the round is still paused afterwards, with the same time left. `was-away` changes nothing then, and doesn't use up the phase's one fresh clock.
- A pause has no time limit.

**What screens are sent:** `pausedAt` goes to every screen. It says only what the captain did in public. A secret tap during a pause is still sent to nobody but the phone that made it.

**On the screens:** a stopped clock shows `endsAt - pausedAt`. The phone's own last-second send of a ticked answer must not fire while paused, and must be set again on resume. The TV's "Wake your phones" in the last 10 seconds of the talk follows the same clock.

## 2. Vats you can find
- **The cause:** holding the bar shows the question on top of the vats and names it is asking about. Letting go hides the question again. And the vats are three plain green boxes.
- **The fix:** the question gets its own box at the top of the night screen. Hold the bar and it shows there, with the vats and the names still in view below it. That box is the same size for every card, or its height would give the card away. It fits the longest question any card can get.
- **What gives way on a small phone:** with the bar held, all three vats and the first row of names are in full view at 390x844, 390x664 (Safari with its bars), 360x600 (the every-seat page) and 320x568. The rest of the names scroll. At 320x454 only the vats must show.
- **Two thumbs work.** People hold the bar with one and tap with the other. A browser makes no click for a second finger, so the answers listen for the finger itself.
- **The vats look like vats:** a glass tank with a card floating in it, drawn in code. Above them, "The vats. One spare card in each." Above the names, "The players."
- The same on every phone, whatever its question, as now.

## How we know it works
- `test/round.test.ts`: a pause outlasts every time limit; everyone done while paused moves on only at resume; the time left is the same before and after; a phone that dropped before or during the pause still gets its 20 seconds; only the captain can pause; a new captain can resume, or someone waiting if nobody else is there; at least 20 seconds left after; a pause at the last moment; calling the vote while paused; the laptop asleep during a pause; an old saved room.
- `test/views.test.ts` and `test/play.mjs`: `pausedAt` is on the list of public fields, and a tap made during a pause reaches no other screen.
- `test/play.mjs`: a real pause at every table size, and in a browser the button tapped, the vats in view while the bar is held, and a vat ticked by a second finger.
- `test/photos.mjs`: paused, on the TV and on a phone with a long name, and the night screen held, at every size. It measures what is in view and that the question's box never changes size.

## Not in this plan
Pausing by anyone but the captain, a pause button on the TV, longer clocks as a setting.
