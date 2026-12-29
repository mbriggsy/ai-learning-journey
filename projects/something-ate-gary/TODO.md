# TODO: Something Ate Gary

## START HERE
**The rough game is finished and waits for Briggsy to play it.** It is on the side branch `claude/werewolf-ultimate-clone-cfpjrh`, checked out on the laptop at `C:/wt/gary`. The cloud session that built it is done; its TODO on the branch says what was checked and what was not.

Next, in order:
1. **Start it for him:** `pnpm start` in `C:/wt/gary/projects/something-ate-gary`, in its own window. Not from a Claude background task: those get stopped when memory runs low, and that would end the game. Then the two-minute check with one real phone (`README.md` there). No real phone or real TV has touched it yet.
2. **Stop, and let the family play it.** At least three players. Watch for where people laugh, and where they reach for their phones out of boredom. Two spots to watch: the night for a player with nothing to do, and three-player rounds where nobody was a Monster.
3. **If it's fun:** write the real plan and lock the spec before building the good-looking version. The rough code must not quietly become the real one. If it isn't fun, find out why before building anything.

**Landmines:**
- Building, or starting a second copy, in the same folder restarts a running game. Never on game night.
- The Windows firewall rule for `workerd` belongs to that exact folder. Another folder, or a new wrangler version, can ask again: click Allow; private networks are enough.
- `pnpm play` and `pnpm photos` need `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright` on this laptop.
- The branch also edits this file. When it merges, keep whichever START HERE is newer.

Briggsy's open calls (card names, the monster's name, the stand-in psychic) are in the branch's TODO; none holds anything up.

## The jobs
1. **Playable rough game.** The scope is `docs/big-bets/01-the-game.md`: rooms, joining by phone, secret roles, the night, the talk timer, the vote, who won. Use the art we have and plain screens. No paid art or voices. Then stop for Briggsy to play it. (Built, on the branch.)
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The cartoon ending.** `docs/big-bets/02-the-cartoon-ending.md`. Start with a plain step-by-step replay of the night, then make it a cartoon.

## Later
- **AI crew for the empty chairs** (`docs/big-bets/03-ai-crew.md`): wait to see what the Mob Boss AI players teach us.
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
