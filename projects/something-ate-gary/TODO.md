# TODO: Something Ate Gary

## START HERE
**Briggsy has played it alone, once, and likes it so far (2026-12-29).** The rough game is on the side branch `claude/werewolf-ultimate-clone-cfpjrh`. His two asks from that round are built and pushed there: a pause on the captain's clock, and a night screen that keeps the vats in view (`docs/plans/002-pause-and-vats.md` on the branch).

**Two copies run on the laptop, each in its own window:**
- `C:/wt/gary`, port 8787: the version before the pause. Phones on the home Wi-Fi can reach this one. He may have its page open, so don't stop it without his yes.
- `C:/wt/gary-dev`, port 8788: the new version, for this laptop only.

Next, in order:
1. **On his yes, move the new version to 8787:** Ctrl+C the "Something Ate Gary" window (not the NEW one), then in `C:/wt/gary`: `git checkout --detach origin/claude/werewolf-ultimate-clone-cfpjrh`, and in the project folder `pnpm install` and `pnpm start`. Then stop the 8788 copy. `C:/wt/gary-dev` stays as the place to build, so his game never restarts under him.
2. **Fix what else his solo rounds turn up.** `pnpm solo` opens the TV and four phones on one page.
3. **The two-minute check with one real phone** (`README.md` on the branch). No real phone or real TV has touched it yet. Try holding the bar with one thumb and tapping a vat with the other: it works in Chrome, and nobody has seen it on an iPhone.
4. **Stop, and let the family play it.** At least three players. Watch for where people laugh, and where they reach for their phones out of boredom. Two spots to watch: the night for a player with nothing to do, and three-player rounds where nobody was a Monster.
5. **If it's fun:** write the real plan and lock the spec before building the good-looking version. The rough code must not quietly become the real one. If it isn't fun, find out why before building anything.

**Landmines:**
- Start the game in its own window, never as a Claude background task: those get stopped when memory runs low, and that would end the game. A window opened from a tool ignores Ctrl+C unless the launcher clears that flag first (`SetConsoleCtrlHandler(0, false)`).
- Building, or starting a second copy, in the same folder restarts a running game. So does editing `src/server` or `src/game` there.
- The Windows firewall rule for `workerd` belongs to the exact folder `C:/wt/gary`. Another folder, or a new wrangler version, can ask again: click Allow; private networks are enough. With `GARY_STATE` set, the game listens to this laptop only and Windows never asks.
- `pnpm play` and `pnpm photos` need `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright` on this laptop. They take about 5 and 2 minutes and share one build folder, so never both at once.
- When he says something was confusing, read the saved round first: `.wrangler/state/v3/do/something-ate-gary-GaryRoom/*.sqlite`, key `room` (copy the files, then `v8.deserialize`).
- The branch also edits this file. When it merges, keep whichever START HERE is newer.

Briggsy's open calls (card names, the monster's name, the stand-in psychic) are in the branch's TODO; none holds anything up.

## The jobs
1. **Playable rough game.** The scope is `docs/big-bets/01-the-game.md`: rooms, joining by phone, secret roles, the night, the talk timer, the vote, who won. Use the art we have and plain screens. No paid art or voices. Then stop for Briggsy to play it. (Built, on the branch.)
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The cartoon ending.** `docs/big-bets/02-the-cartoon-ending.md`. Start with a plain step-by-step replay of the night, then make it a cartoon.

## Later
- **AI crew for the empty chairs** (`docs/big-bets/03-ai-crew.md`): wait to see what the Mob Boss AI players teach us.
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
