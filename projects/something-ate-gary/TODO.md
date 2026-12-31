# TODO: Something Ate Gary

## START HERE
**Briggsy is playing it alone and likes it so far (2026-12-29 and 12-31).** The rough game is on the side branch `claude/werewolf-ultimate-clone-cfpjrh`. His notes are built there as he gives them: `docs/plans/002-pause-and-vats.md` and `003-no-morning-stop.md` on the branch. The rules were checked against the publisher's rulebook on 12-31; where we differ on purpose is at the end of `docs/rules.md`.

**One build waits for his "swap it"**: the branch's newest commit. Phones call the TV "the main board" (his word, 2026-12-31; only the join screen adds "(the TV)"), and the swap lines in the night's replay read "P2 swapped their Brain Thief card with P4's Regular Crew card." Screen words only, so they show in the round he is in.

**The copy he plays** (`C:/wt/gary`, port 8787, at `9cb72f5ea`, swapped 2026-12-31 at 12:04 PM, in a new room). Newest first: the night goes straight to the talk, which opens with "Morning, everyone" on the TV (plan 003); only the Night Guard is told what card they hold now (his rule: "you only see your card if you're allowed", plan 002, part 4); each night question says what you do, then whether you see the card, and when; no Night Guard in a round where nobody can move the Guard's card; anyone can pause; tap the bar to open a secret, or hold it.

**Open with him, not holding anything up:** should the TV keep listing the round's exact cards? He was asked 2026-12-31 and didn't pick, so it does, like the box game's tokens. Hiding any of it needs new practice games.

**To swap in a newer build, on his "swap it":** find the room he is in (the saved-round landmine below has the query), then run `powershell -ExecutionPolicy Bypass -File C:/wt/gary-dev/projects/something-ate-gary/scripts/swap.ps1 -Room CTZD` with his room's letters: he keeps his round, seats and cards. Without `-Room` it opens a new room. Words on a screen change in the round he is in; night questions and card mixes only from the next round he deals.

**Build in `C:/wt/gary-dev`**, so his game never restarts under him.

**Check at start:**
- Is he mid-round? Read his newest room (the landmine below has the query) before touching `C:/wt/gary`.
- Is his game up? `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8787/tv` says 200. If the laptop restarted, start it again, in its own window.
- Any leftover test server? `netstat -ano | grep -E ":(8789|879[0-7]) .*LISTEN"` should print nothing.

Next, in order. A note from him that changes the rules or the timers gets the whole flow: `/brief gary`, a short plan read by three blind readers, the build, a review with an adversary and every finding checked, then `/distill`. A wording or look change just gets built, photographed and tested.
1. **Fix what else his solo rounds turn up.** `pnpm solo` opens the TV and four phones on one page.
2. **The two-minute check with one real phone** (`README.md` on the branch). No real phone or real TV has touched it yet. Try holding the bar with one thumb and tapping a vat with the other: it works in Chrome, and nobody has seen it on an iPhone.
3. **Stop, and let the family play it.** At least three players. Watch for where people laugh, and where they reach for their phones out of boredom. Two spots to watch: the night for a player with nothing to do, and three-player rounds where nobody was a Monster.
4. **If it's fun:** write the real plan and lock the spec before building the good-looking version. The rough code must not quietly become the real one. If it isn't fun, find out why before building anything.

**Landmines:**
- Start the game in its own window, never as a Claude background task: those get stopped when memory runs low, and that would end the game. A window opened from a tool ignores Ctrl+C unless the launcher clears that flag first (`SetConsoleCtrlHandler(0, false)`).
- Building, or starting a second copy, in the same folder restarts a running game. So does editing `src/server` or `src/game` there.
- The Windows firewall rule for `workerd` belongs to the exact folder `C:/wt/gary`. Another folder, or a new wrangler version, can ask again: click Allow; private networks are enough. With `GARY_STATE` set, the game listens to this laptop only and Windows never asks.
- `pnpm play` and `pnpm photos` need `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright` on this laptop. To run them side by side (about 3 minutes for everything): `pnpm build`, then `GARY_BUILT=1` and a port of its own for each of `test/play.mjs PORT tables`, `test/play.mjs PORT clicks` and `test/photos.mjs FOLDER PORT`. Without `GARY_BUILT` each one rebuilds the shared folder under the others.
- When he says something was confusing, read the saved round first: `.wrangler/state/v3/do/something-ate-gary-GaryRoom/*.sqlite`, key `room` (copy the files first; `select value from _cf_KV where key='room'` with `node:sqlite`, then `v8.deserialize`). It holds every card, question, answer and vote.
- The branch also edits this file. When it merges, keep whichever START HERE is newer.

Briggsy's open calls (card names, the monster's name, the stand-in psychic) are in the branch's TODO; none holds anything up.

## Distill candidates
- **A dead test run left its server behind, and the next run's phones joined it.** On Windows one program can hold `127.0.0.1:PORT` while another takes `0.0.0.0:PORT`, so a "port busy" probe must try both. It looked like a rare game bug for an hour. The guards are in `scripts/start.mjs` and `test/kit.mjs`.
- **A test that grew slower ran out the game's own clock,** and read as "the lock button is broken". The browser game now pauses first.
- **Every one of his confusions was the screen's fault:** the hidden vats, "No Monster here?", the crew's fake question. Reading the saved round, or the publisher's rules, settled each in minutes.

## The jobs
1. **Playable rough game.** The scope is `docs/big-bets/01-the-game.md`: rooms, joining by phone, secret roles, the night, the talk timer, the vote, who won. Use the art we have and plain screens. No paid art or voices. Then stop for Briggsy to play it. (Built, on the branch.)
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The cartoon ending.** `docs/big-bets/02-the-cartoon-ending.md`. Start with a plain step-by-step replay of the night, then make it a cartoon.

## Later
- **More cards** (he asked 2026-12-31; suggested to him, not ruled yet). Everyone taps at once because no card we have needs to see something before choosing; the copycat would, so that one needs a second turn in the night. The box game has twelve characters and we have eight. Missing: one who wins only by being thrown out; one who takes the player they voted for out with them; a pair who know each other; and a copycat who becomes a card they look at. Suggested: the first three in the good-looking version, after the family has played, one or two new cards at a time, and the copycat last. Each needs our own name, joke and face, a hand-worked night, and new practice games for the mixes (`sim/RESULTS.md`).
- **Two small word gaps the rulebook check found:** the TV never tells the table that a Monster on its own looks in a vat, and a Brain Thief who takes the Superfan isn't told that being thrown out alone loses when there is no Monster (`src/game/roles.ts`, `goal` in `src/client/words.ts`).
- **AI crew for the empty chairs** (`docs/big-bets/03-ai-crew.md`): wait to see what the Mob Boss AI players teach us.
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
