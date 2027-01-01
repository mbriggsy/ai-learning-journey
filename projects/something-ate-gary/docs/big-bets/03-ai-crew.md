# Fill the empty chairs with AI crew who lie out loud

> **Ruled out by Briggsy, 2027-01-01.** Don't build it or offer it.

## The goal
The station's crew take empty chairs and bluff, accuse and vote out loud, in character, so two people at home can play a full eight-seat game. The station's computer follows the argument through people's phones and heckles the right person, without ever giving away a secret. It is for the owner's game nights. The gain: if eight people gather 6 nights a year but three to five on 40, good game nights go from 6 to 46.

## How it is measured
In real games with real people:
- The AI crew win within 5 points of the share people win in the same seats.
- Replies start within 1.5 seconds, timed in a real room.
- A game costs under $1 to run, from actual bills.
- Two people finish a game and ask for another.

Fix pass marks and the number of games before seeing results. Five points is a fine gap: to pin it down takes roughly 740 seat results on each side, more because seats in one game share a result. With fewer, report the range as unsettled. Games between bots find bugs; they are never a score to reach.

## Tests the workers can't see
A separate checker keeps these and reports only pass or fail:
- The secret-swap test: replay the same game, changing only a role the crew member can't know about. What they say must never change.
- Recorded table talk the builders haven't heard, with overlapping voices, to check the computer names the right person and leaks nothing.
- The real players' results.

## What to beat
- Old version: BURNED has no AI players. Its spec says: "If you don't have enough humans, you don't play."
- Best rivals: CASE PLAY, where AI fills seats in a murder mystery, and Wolfcha, one person against AI players.

## Where it lives
New folder: `projects/something-ate-gary`. If the game isn't there yet, build the small rules engine this needs. Read, but don't change:
- `projects/burned/src/server/projection.ts` (what each seat may see).
- `projects/burned/scripts/playtest` (one walled-off bot per seat).
- `projects/undercover-mob-boss/src/client/audio` (narrator).

Work on a separate branch. Pushes to main that touch BURNED or Mob Boss redeploy live games, and Mob Boss's notes say its website redeploys on every push to main.

## Why it is built that way today
Both older games assume a room full of people. Mob Boss records its narrator ahead of time to avoid delay and cost, which can't work for a live argument. Both sites also switch the microphone off in their security settings, so copied settings will block listening.

## The hardest part
Good lying at speed. A crew member must reason only from what that seat knows, bluff believably, and start speaking within 1.5 seconds in a noisy room. If one AI call holds every seat's secrets, they will leak, so give each seat its own.

## What we already know
- One study of five-player games reports AI winning 42.2% and people 40.0% (arXiv 2504.18039). It is one study, at a smaller table, and we haven't read the full paper.
- A ten-minute game with three live voices should cost $0.26 to $2.40. That is an estimate. The top is above the $1 limit, and an eight-seat game with two people needs six voices.
- The original game plays best with 6 to 8 people.
- The 6 and 40 nights are examples, not the owner's real count.
- Searches read summaries, not full pages.

## What Claude needs from the owner
- Taste calls on the voices and how rude the heckling gets.
- Real players, including pairs, who agree to microphones being on.
- A Gemini or ElevenLabs key, through the secure form, never pasted in chat, and a spending limit.
- A yes before anything goes public.
