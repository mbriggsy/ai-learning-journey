# AI players: the first playable version

Two people sit down, AI gangsters take the empty chairs, and everyone lies to everyone.

The v1 and v2 specs stay locked and unedited. This file adds to them. A table with no AI players must behave exactly as it does today.

## What it does

- **Lobby (TV):** the host chooses how many AI gangsters to deal in. The table is 5 to 10 seats, with at least one human. Each gangster has a name and a personality, and can be removed.
- **Play:** the gangsters nominate, vote, pass cards, use powers and bluff. They know only what a person in that chair would know.
- **Talk:** it shows on the TV as written lines, one speaker at a time. After a policy, the Mayor and Commissioner are asked what they held. Then others argue. Every accusation points at something the table really saw.
- **Humans talk back:** the phone offers the claims you could make, true and false, and lets you point a finger or vouch. The gangsters hear those taps. They can't hear the room.
- **Play again:** the same gangsters stay for the next game.

**Not in this version:** spoken voices, a microphone, a language model, anything that costs money to run.

## Rules the code must keep

1. **No peeking.** Nothing in `src/server/bots/` reads `GameState`. The room builds a `BotView` from `projectStateForPlayer` and `getPrivateData`.
2. **One door.** Every bot action goes through one room method that checks a turn token (game, round, sub-phase, tracker, actor), authorizes it as if a client had sent it, dispatches, and looks for the next move.
3. **Talk isn't in `events`.** The engine clears `events` on every dispatch. Talk has its own cumulative message.
4. **An AI seat is its own kind of seat.** It can't be taken over by typing its name, it isn't "disconnected", and it survives "play again".
5. **No shared memory.** No module-level mutable state in the bots.
6. **Bot moves don't count as activity** for the 15-minute abandoned-game check.

## Pass marks, fixed before any result (December 28, 2026)

A separate keeper runs these once, on deals and opponents the builders never saw.

| # | What | Pass |
|---|---|---|
| 1 | Even table: bots against bots, citizens' share of wins, at each size from 5 to 10 | 40% to 60% at every size |
| 2 | Better than the simple rivals: our citizens against the rival mob beat the rival citizens against it, and our mob against the rival citizens beats the rival mob against them | Both ahead overall, by more than the margin of error |
| 3 | No peeking: swap hidden roles and cards in ways that player couldn't detect, same seed | The same choice and the same words, every time |
| 3b | And it isn't blind: give it a different legitimate fact | Choices do change |
| 4 | Honest evidence: every fact cited in an accusation checks out against the public record | 100% |
| 5 | No tell in the wording: guess citizen or mob from the style of the words alone | No better than 55% |
| 6 | Never stalls: full games through the real room, 1 to 4 scripted humans, every size, humans sometimes silent, slow or disconnected | 100% finish |
| 7 | The all-human game: same messages, same tests | Identical, and every existing test passes unedited |

**The real test is people:** two of them finish a game and ask for another. Computers can't score that.

## Build notes (December 28, 2026)

**The brain is finished.** Its builder was stopped by the lead, not lost: later tuning made games longer for no gain, so the saved version stands. Don't retune it. Fix only faults a person at the table would notice.

Measured on unseen deals, bots against bots, citizens' share of wins:

| Seats | Citizens win | Rounds |
|---|---|---|
| 5 | 53% | 9.0 |
| 6 | 59% | 8.3 |
| 7 | 46% | 13.9 |
| 8 | 51% | 10.0 |
| 9 | 43% | 12.5 |
| 10 | 54% | 11.6 |

At 7 seats, simple rivals playing each other split 50/50. Against the rival mob our citizens win 88%. Against rival citizens our mob holds them to 34%.

**Still to fix when the parts are joined:**
- A question about an investigation needs about 35 seconds, not 20: revealing and burning the file eats into it.
- Scoop's all-caps headline breaks around a name ("MAYOR Hearse'S CORRUPT ROUND 3").
- The line for a Mayor who held back the virtuous card should say so.
- `confess` with a claim means "that claim was my lie". Check that the brain only passes real lies.
