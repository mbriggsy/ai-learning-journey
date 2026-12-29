# Invent 100 new roles and prove each one fair

## The goal
Work out how often each side should win for every mix of roles at every table size from 3 to 10. Use that to search millions of invented roles, keep 100 that make better nights, and let the game deal the best mix for exactly who is in the room. It is for the owner's game nights. The gain to reach: no lopsided deal ever reaches the table, and a quiet friend or a late liar can't ruin a round.

## How it is measured
- In real use: over at least 100 real rounds, compare the share each side wins with the odds the solver gave. Ask players whether the round felt decided too early.
- A new player explains each role back after one reading.
- Fix the pass marks before seeing results. Bot games find bugs and unfair rules; they are never a score to reach, and they can't say a role is fun.

## Tests the workers can't see
A separate checker keeps these and reports only pass or fail:
- Role mixes the builders never see, scored by a second solver written from the rules alone. The two must agree within 3 points.
- Hand-worked nights for each new role, including swaps on swaps.
- New players' first readings.

## What to beat
- **The classic roles**, on the same three tests: everyone claims at once, liars speak last, one player stays silent.
- **The recommended role lists** that come with One Night Ultimate Werewolf, and simple lists tuned by bots.

## Where it lives
New folder: `projects/something-ate-gary`. If the game isn't there yet, build the small rules engine this needs. Useful to read, not change: `projects/burned/src/server/game/engine.ts` and `projects/burned/scripts/playtest`. Work on a separate branch, because pushes to main can redeploy the live games.

## Why it is built that way today
Nothing in this repo solves a game. Mob Boss and BURNED both kept the balance of the game they were based on.

## The hardest part
Size. Three players solve in a fraction of a second. The standard four-player mix produced about 397,000 claim patterns and did not finish in 170 seconds. Tables of five to ten need estimates with honest error bars, checked against exact answers on small tables. After that: a computer can prove a role is fair, never that it is funny.

## What we already know
All from quick trials with computer players, not people.
- **Exact trial, 3 players and 6 cards.** It assumes honest players tell the truth, everyone makes one claim, and the table votes as well as possible. The figure is the share of games the honest side is guaranteed, against perfect liars.
  - Classic roles (two monsters; the psychic always checks a player; a lone monster gets no peek): 50% when all claim at once, 27.5% when liars speak last, 34.8% when one player stays silent. Two separately written solvers agreed.
  - With the full choice of night actions: 41.8%, 25.5% and 31.0%.
- **Invented roles.** 2,969 three-role sets were each solved three ways in 150 seconds on 4 cores. Of the 1,490 sets with two monsters, 473 matched or beat the classic roles on all three tests. Some of those favor the honest side too much. One scored 51%, 42.5% and 44.7%.
- **Learning trial, 3 to 10 players.** Bots learned to lie by playing each other. With common role lists the honest side won anywhere from 35% to 83% of games, depending on the list. These bots are simple, so treat this as a sign that lists vary, not as real odds.
- We found no published table of odds by role mix, and no search over invented roles for this kind of game. Searches read summaries, not full pages.
- One published paper works out a tiny case: three players, two werewolves and one robber (arXiv 2405.19946).

The trial scripts are not in the repo.

## What Claude needs from the owner
- A taste call on the final 100: names, jokes and which ones to cut.
- Real groups to try them.
- A yes before anything goes public.
