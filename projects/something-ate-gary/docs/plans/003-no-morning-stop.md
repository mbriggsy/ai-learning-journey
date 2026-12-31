# Plan 003: straight from the night to the talk

Briggsy, 2026-12-31: "there's a screen between night and call the vote - I don't think we need it. I can tap to see what i know, no?" He can: the `dawn` phase and the talk open the same panel. So `dawn` goes, and a round is `deal`, `night`, `talk`, `vote`, `result`. Told about the TV's morning and the clock below, he said "swap it when it's ready and we'll start over".

## What people see
- **The night ends and the talk opens at once,** with the captain's full 3, 5 or 7 minutes. Reading your phone now comes out of the talk (dawn gave 8 to 45 seconds on top of it). Anyone can pause.
- **The TV says good morning inside the talk.** For the first 20 seconds it is today's talk screen with another picture and other words: the brain-swap picture, "Morning, everyone", and "You may be someone else now. Check your phones." Clock, names and card list stay where they are. The 20 seconds are measured on the round's clock, so they stand still in a pause. "Wake your phones" in the last 10 seconds wins if both apply.
- **Why "everyone":** dawn made the whole table read their night news at the same time. In the talk, looking is optional, so whoever looks first could be giving something away.
- **The phone's talk screen** keeps its heading. The sentence under it becomes "Cards may have moved. You win or lose with the card you hold **now**." The same on every phone.
- The word "dawn" stays in the night questions: "At dawn, you see the card you got" still says when.

## Rules
- `src/game/round.ts`: no `dawn`, no limits for it, no `got-it`. The night is worked out as it ends and the talk opens in the same step. The night's shortest time, 12 seconds, stays: it hides who finished first.
- `src/server/messages.ts`, `src/server/views.ts`: no `got-it`; what a player learned is sent from `talk` on, never in `deal` or `night`.
- **Rooms saved by an older version:** a saved phase this version doesn't know sends the room back to its lobby, players kept, round dropped, `phaseNo` one higher. It happens in `onStart`, before `was-away`. Without it, one old room left at dawn hangs the server for everybody as soon as its clock runs.

## Done when
- `git grep -i "dawn\|got-it"` finds only words people read, the picture, comments about them, dated notes in the plans, and the old-room test.
- `test/round.test.ts`: night to talk with the full clock; an old room at `dawn`, running, paused and overdue, opens in the lobby and can start a round. The other dawn tests move to a phase that still has what they check.
- `test/views.test.ts`: nothing learned is sent in `night`; every player gets their own news in `talk`.
- `test/play.mjs`: the pause is tested in the night. Both waits there are longer than the night's 12 seconds. The browser game reads each phone's panel in the talk.
- `test/photos.mjs`: the TV's morning, running and paused, with ten players, and the normal talk after it; the longest "what you know" for every card on the talk screen, at every size it had at dawn.
- Plans 001 and 002 get a dated note where they describe `dawn`.
- Pushed, swapped in with a new room, and the old CTZD opened once to see that it lands in its lobby.
