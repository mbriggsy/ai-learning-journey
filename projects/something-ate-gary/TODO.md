# TODO: Something Ate Gary

## START HERE
**Briggsy said go on the good-looking version (2026-12-31): "ok, I think we're ready for the build."** He has played the rough game alone and likes it. The rough game is on the side branch `claude/werewolf-ultimate-clone-cfpjrh`, newest commit `a00382b83`.

**His calls for the build, 2026-12-31:**
- **At most $50 for art and voices together.** It is a cap, not a plan to spend it. He sees a priced list before the first dollar, and we stop and ask when close.
- **Three new characters, eleven in all:** one who wins only by being thrown out; one who takes the player they voted for out with them; and a pair who know each other. Our own names, jokes and faces. The copycat waits.
- **The first good-looking version is the look, sound effects and a narrator** (the station's computer). The cartoon ending comes after people have played it.
- **It stays in this public repo for now** ("nah - it's fine for now. No one knows it exists."). Selling it is a talk for after the family has played, nothing more yet. To keep that open, buy only art, voices and sounds whose terms allow selling the result.
- **The family may play tonight, 12-31.** `C:/wt/gary` stays untouched except on his own "swap it". What they laugh at and trip over shapes the plan.
- Still his rules: "you only see your card if you're allowed" (plan 002, part 4), and phones call the TV "the main board".

**Who has what.** Two sessions now. More builders open when the plan is locked, one per part that waits for nothing.

**sag-3 led the look; the next session picks up here.** The plan is `docs/plans/004-the-good-looking-version.md` on the branch `sag/look` (newest `f908997b3`), checked out in `C:/wt/gary-build`. Read its "Where it stands" first. Test ports 8789 to 8792.
- **Briggsy, 2026-12-31: "look is good."** Said after playing the first painted screens on the laptop. Not yet on the real TV or a real phone.
- **Painted and working:** phones: the card, the night, the wait for the votes, six endings by side and result (their note). Main board: the morning and the talk, with the crew moving.
- **Next, in this order:**
  1. **Main board:** lobby, deal, night, vote, votes, out, ending, in `tv.tsx` and `tv.css`. Their pictures are in `public/art/scene` already. Lay the ending out with ten players first: it is the fullest. "Out" uses `prop/window.webp` with `CARD_ART` behind it, one to five windows.
  2. **Phones:** door, lobby, talk, vote, in `phone.tsx` and `phone.css`. `phone-suitroom`, `phone-mess`, `phone-court` and `prop/note.webp` are waiting for them.
  3. **Sound:** `cues.ts`, `sound.ts` and their call in `tv.tsx`, as the plan says. The fifty lines are in `src/client/lines.ts`. The voice waits for the ElevenLabs month ($6), which Briggsy buys.
  4. **Bring in `ready/new-cards`** when sag-4 says it is ready, before 1 or after it. Then paint The Quitter, The Safety Officer and The Clone, the Quitter's win, and a won and a lost ending for the Quitter.
  5. Then the review with an adversary, `/distill`, and Briggsy plays it on the real TV.
- **1 and 2 can run side by side** in two checkouts. The shared files are `parts.tsx`, `base.css`, `art.ts` and `beats.ts`: one session owns them.
- **Money:** $4.57 of the $30 for pictures. `scripts/paint.mjs` keeps the ledger and stops at $30; `C:/wt/gary-art` has the raw tries, `pack.py` (cuts and shrinks), `log.py` (writes `docs/art-log.md`) and `batch.sh`. That folder is only on this laptop.
- **Two branches, on purpose.** `scripts/swap.ps1` takes the newest commit of `claude/werewolf-ultimate-clone-cfpjrh`, so the rebuild never goes there until it is finished. Briggsy's notes on the game they play now do: build them in `C:/wt/gary-dev`, swap on their "swap it", then merge them into `sag/look`.
- **Phones can't reach a copy run from a new folder** until somebody clicks Allow in the Windows firewall box. `gary-look`'s rule says Block. To show Briggsy a version when they are alone, open the every-seat page on it: no firewall, no other phones.
- **No server tests while the family plays tonight.** The laptop is theirs.
- **ElevenLabs clips never go in git** (their terms, and this repo is public).

**sag-4: the three new characters, rules and fair odds only.** Its own checkout, `C:/wt/gary-cards`, on its own branch `sag/new-cards` off the side branch. Test ports 8793 to 8797. No screens beyond the words and a stand-in face, so it never waits for the look. The whole flow: brief, plan 005 with three blind readers, build, a review with an adversary, distill.
- **The rules to start from** (publisher's rulebook, https://cdn.shopify.com/s/files/1/0740/4855/files/ONUW_rules-updated_for_BGG.pdf, pages 4 and 5; it is pictures, so render it to read it; our own words only):
  - *Wants out:* on nobody's side. Wins only if thrown out. If they go out and no Monster does, the Monster side does not win. If a Monster goes out too, the crew win as well. If no Monster is at the table and they go out, the crew lose.
  - *Takes one with them:* crew. If they are thrown out, whoever they voted for goes out too, however few votes that player got.
  - *The pair:* crew. Always both cards in a round. Each learns who the other is, or that the other card is in the vats.
  - What counts is the card held at the end, as for every other card. Work out by hand what happens when these meet each other and the Superfan; the rulebook leaves some of it open.
- **Every place a card lives:** `src/game/roles.ts`, `engine.ts`, `questions.ts` (nobody new has a choice, so each needs a harmless question that fits the round), `src/server/views.ts` (what each may learn), `src/client/words.ts`, `docs/rules.md`, the second engine in `test/second-engine.ts` (written by a helper who has not seen the first), `test/play.mjs`, `test/photos.mjs`, and the practice games in `sim/`.
- **Fair mixes:** the rulebook says to add one or two new cards at a time, so no mix should hold all three. The main board's card list has been photographed with eight kinds; more needs sag-3's say. This laptop has no C++ compiler: the first practice games ran in the cloud on Linux. Do the same, or ask before installing one.
- **Names are his taste call.** Offer two or three for each, with the joke, and build with the best one meanwhile.
- **Done:** a pushed branch `ready/new-cards`, and a message to sag-3, who brings it in.

**One build waits for his "swap it"**: `a00382b83`. "Main board" on the phones, and plainer swap lines in the night's replay ("P2 swapped their Brain Thief card with P4's Regular Crew card."). Screen words only, so they show in the round he is in.

**The copy he plays:** `C:/wt/gary`, port 8787, at `9cb72f5ea`, started again at about 2 PM on 12-31 in a minimized window. The old saved rooms don't matter ("they were just us kicking the tires"). What his notes changed is in plans 002 and 003 on the branch; where we differ from the rulebook on purpose is at the end of `docs/rules.md`.

**To swap in a newer build, on his "swap it":** find the room he is in (the saved-round landmine below has the query), then run `powershell -ExecutionPolicy Bypass -File C:/wt/gary-dev/projects/something-ate-gary/scripts/swap.ps1 -Room LPFD` with his room's letters: he keeps his round, seats and cards. Without `-Room` it opens a new room. Words on a screen change in the round he is in; night questions and card mixes only from the next round he deals.

**Check at start:**
- Is he mid-round? Read his newest room before touching `C:/wt/gary`. Never build there.
- Is his game up? `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8787/tv` says 200. If the laptop restarted, start it again, in its own window.
- Any leftover test server? `netstat -ano | grep -E ":(8789|879[0-7]) .*LISTEN"` should print nothing.

A note from him that changes the rules or the timers gets the whole flow: brief, a short plan with three blind readers, the build, a review with an adversary and every finding checked, then distill. A wording or look change just gets built, photographed and tested.

**The family still hasn't played it.** At least three people. Watch for where they laugh, and where they reach for their phones out of boredom: the night for a player with nothing to do, and three-player rounds where nobody was a Monster. The rough game is good enough for this, and what they do should shape the plan.

**Open with him, not holding anything up:** should the main board keep listing the round's exact cards? Asked 2026-12-31, not picked, so it does, like the box game's tokens. Hiding any of it needs new practice games.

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
1. **Playable rough game.** Built, on the branch, and played by Briggsy.
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The good-looking version.** Started 2026-12-31 (START HERE).
4. **The cartoon ending.** After people have played number 3. `docs/big-bets/02-the-cartoon-ending.md`. A plain step-by-step replay of the night is already on the main board.

## Later
- **The copycat,** the box game's twelfth character: looks at a card and becomes it. It has to see something before it chooses, so it needs a second turn in the night. No other card does, which is why everyone can tap at once.
- **Two small word gaps the rulebook check found:** the TV never tells the table that a Monster on its own looks in a vat, and a Brain Thief who takes the Superfan isn't told that being thrown out alone loses when there is no Monster (`src/game/roles.ts`, `goal` in `src/client/words.ts`).
- **AI crew for the empty chairs** (`docs/big-bets/03-ai-crew.md`): wait to see what the Mob Boss AI players teach us.
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
