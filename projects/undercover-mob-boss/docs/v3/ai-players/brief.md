# Fill the empty chairs in Undercover Mob Boss with AI gangsters who lie out loud

## The goal
Two people at home play a game that needs five to ten. AI players take the other chairs: they bluff, accuse and vote, in character and out loud. To reach: **two people finish a game and ask for another**. It stays free to play, as its license (CC BY-NC-SA) requires. The all-human game stays as it is.

## How it is measured
- On real evenings with two people: games finished, whether they ask for another, and how often they name the liars against chance.
- On fresh deals: win rates as citizens and as mob, at all table sizes, 5 to 10, against the rivals below.
- On speech: share of accusations, lies included, that fit what the table saw; the wait for a reply.

Fix the pass marks before any results are seen. A few evenings is a small sample. Computer-only games find bugs and compare players, never a score to reach.

## Tests the workers can't see
A keeper outside the working team holds the final deals, opponents never trained against, and game moments for judging speech. The keeper also replays decisions with the hidden roles swapped in ways that player couldn't detect: with the same seed, choices and words must not change.

## What to beat
- **The old version:** no AI players; under five people, no game.
- **The best rivals:** rule-based detectives and bluffers, as in the trial below, and a plain language model in each chair.

## Where it lives
All in `projects/undercover-mob-boss/`:
- `src/server/game/` (rules), `src/server/room.ts` (rooms), `src/server/projection.ts` (what each player may see)
- `src/client/audio/` (narrator), `src/client/views/lobby.ts`
- `tests/helpers/game-driver.ts`, `tests/integration/sh-stress.test.ts`
- `docs/v1/spec/SPEC.md`, `docs/v2/spec/SPEC.md` (both locked), `TODO.md`

Pushing to main deploys the live game: use a separate branch.

## Why it is built that way today
It was made for a full room, lying face to face. The v1 spec left AI players out; v2 put live AI off to V3, still a wish list. Narrator lines are pre-recorded to avoid delay and cost.

## The hardest part
The talking. A computer can score votes and cards. It can't easily score whether an accusation is funny, fits the game and doesn't betray the speaker's role. It must also answer people talking freely.

## What we already know
- With random play, citizens win about 23% (300-game stress test).
- One quick trial (real rules, 5-8 players): rule-based citizens won 75-92% against a mob that never bluffed. After 45 seconds of practice per table size, the mob cut that to 47-62%, on 2,400 fresh games each.
- Its limits: citizens never adapted, nobody spoke, only four mob habits were tuned, 9 and 10 players were not run. The script is beside this file: `trial-bots.ts.txt`.
- On Secret Hitler, the game this adapts, rule-based bots reportedly matched expert votes 86.7% of the time, one language model 59.7% (arXiv 2605.22826; paper not read).

## What Claude needs from the owner
- A yes to opening the locked specs for AI players and live voices.
- A limit on running cost per game.
- A few two-person evenings, and his ear on the voices.
- A yes before any microphone use or going live.
