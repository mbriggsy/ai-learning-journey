# TODO: Something Ate Gary

## START HERE
**A rough version is built and playable, but not on main yet.** It is on the side branch `claude/werewolf-ultimate-clone-cfpjrh`, being finished by a cloud session: https://claude.ai/code/session_015ciZWZnUwuP72NjCJwtF4i

Next, in order:
1. **Let that session finish** its plan's last unit: the whole-file review, with one reviewer trying to learn a secret card from a phone or the TV, then its lessons. Its plan is `docs/plans/001-rough-playable-game.md` on the branch.
2. **Get it running for Briggsy** on this laptop, the real TV and real phones. The branch's `README.md` has the start steps and a two-minute check with one real phone. It runs on this Windows laptop (branch at `c1d36a55b`, checked 2026-12-28: tests, whole games at every size, Ctrl+C); run those again on the final version, from the checkout at `C:/wt/gary`. A real iPhone, a real TV and the firewall letting a phone in are still untried, so do that check first. **When Windows asks about `workerd`, click Allow; private networks are enough:** this home Wi-Fi is set to Private since 2026-12-29, and Windows can ask again for each new folder. On this laptop, `pnpm play` and `pnpm photos` need `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright`.
3. **Stop, and let the family play it.** At least three players. Watch for where people laugh, and where they reach for their phones out of boredom.
4. **If it's fun:** write the real plan and lock the spec before building the good-looking version. The rough code must not quietly become the real one. If it isn't fun, find out why before building anything.

**Check at start:** `git log --oneline origin/main..origin/claude/werewolf-ultimate-clone-cfpjrh` for what has landed, and that session's last words for whether it has stopped. Briggsy's open calls (card names, the monster's name, the stand-in psychic) are listed in the plan under "Briggsy's calls"; none holds anything up. The branch also edits this file: when it merges, keep whichever START HERE is newer.

## The jobs
1. **Playable rough game.** The scope is `docs/big-bets/01-the-game.md`: rooms, joining by phone, secret roles, the night, the talk timer, the vote, who won. Use the art we have and plain screens. No paid art or voices. Then stop for Briggsy to play it. (Built, on the branch.)
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The cartoon ending.** `docs/big-bets/02-the-cartoon-ending.md`. Start with a plain step-by-step replay of the night, then make it a cartoon.

## Later
- **AI crew for the empty chairs** (`docs/big-bets/03-ai-crew.md`): wait to see what the Mob Boss AI players teach us.
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
