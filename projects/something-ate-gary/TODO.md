# TODO: Something Ate Gary

## START HERE
**Briggsy said go on the good-looking version (2026-12-31): "ok, I think we're ready for the build."** He has played the rough game alone and likes it. The rough game is on the side branch `claude/werewolf-ultimate-clone-cfpjrh`, newest commit `a00382b83`.

**His calls for the build, 2026-12-31:**
- **At most $50 for art and voices together.** It is a cap, not a plan to spend it. He sees a priced list before the first dollar, and we stop and ask when close.
- **Three new characters, eleven in all:** one who wins only by being thrown out; one who takes the player they voted for out with them; and a pair who know each other. Our own names, jokes and faces. The copycat waits.
- **The first good-looking version is the look, sound effects and a narrator** (the station's computer). The cartoon ending is being built since the evening of 12-31, on his word.
- **It stays in this public repo for now** ("nah - it's fine for now. No one knows it exists."). Selling it is a talk for after the family has played, nothing more yet. To keep that open, buy only art, voices and sounds whose terms allow selling the result.
- **The family may play tonight, 12-31.** `C:/wt/gary` stays untouched except on his own "swap it". What they laugh at and trip over shapes the plan.
- Still his rules: "you only see your card if you're allowed" (plan 002, part 4), and phones call the TV "the main board".

**Who has what: three sessions, side by side.** The plan is `docs/plans/004-the-good-looking-version.md` on the branch `sag/look`. Read "The look", "Rules for secrets" and "Where it stands" before the first edit.

**Briggsy, 2026-12-31: "look is good."** Said after playing the first painted screens on the laptop. Not yet on the real TV or a real phone.

**The whole good-looking version is on `sag/look` (`39d4030fd`, pushed): every screen painted, on the board and the phones, with the three new cards merged and painted.** On the main board everyone in a painting moves. The sounds are built and play stand-in effects; there is no narrator yet. "Where it stands" in the plan says how the layers and the clips work. sag-6 tried to learn a secret card from the board and its sounds and couldn't.

**sag-5 leads.** `C:/wt/gary-build`, branch `sag/look`, test ports 8789 to 8792. Owns `parts.tsx`, `base.css`, `art.ts`, `beats.ts`, `words.ts`, `crowd.ts`, `test/play.mjs` and `test/photos.mjs`. Next, in order:
1. **The whole-file review** of everything since `a00382b83`, with an adversary after the secret cards and every finding verified. sag-5 is running it on a frozen copy in `C:/wt/gary-review`; the session after sag-5 fixes what it finds. Then `/distill`.
2. **The voice and the sounds.** Two answers are waiting on Briggsy: a voice (1 to 6) and which new effects are bad. Briggsy bought the ElevenLabs month on 2026-12-31 (Starter, 33,954 letters on our key). Five voices saying the same three jokes go to his phone, he picks, then the fifty lines and better effects into `C:/wt/gary-sounds`, after the review has checked every line. It runs through January: don't remind him to cancel. Clips never go in git.
   - **Voice:** six are on his phone since 2026-12-31, waiting for a number. The sixth is calm and too polite, at his ask for "a HAL vibe": the feeling only, never an imitation of that voice or its lines. Voice ids, model (`eleven_v4`, stability 0.5) and script: `C:/wt/gary-sounds/auditions/audition.py`. One pass of the fifty lines is 2,114 letters; 276 are used.
   - **When the voice is picked:** write the id, model and settings here. Then record the final lines (`src/client/lines.ts`, after the review's verdict) as `C:/wt/gary-sounds/line/<moment>-<number>.mp3`, numbered from 1 in that file's order.
   - **Effects:** 15 new ones are mixed in `C:/wt/gary-sounds/new/effect/`, and `new/reel.mp3` (each called by number) went to Briggsy's phone on 2026-12-31. They were judged by picture and measurement only, so Briggsy's ears decide. `C:/wt/gary-sounds` is on this laptop alone: once chosen, copy it to the private records repo, as plan 004 says. On a yes, copy the good ones over the same names in `effect/`, and keep the stand-in for any that is bad. The ten-second alarm and both hums stay stand-ins: the bought tries were no better. `make.py` makes every stand-in again.
   - **To change one:** `mix.py` builds them from `tries/`, `look.py` draws and measures them (Python with `numpy lameenc miniaudio pillow`). New tries come through the ElevenLabs connection in Claude, flow `fwQuwrKpyCmESJBX0Pjq`; `collect.py` saves them out of the session's transcript. Our own key can only make speech. All of it so far cost 659 of the 33,954.
   - **Selling:** Starter covers it, with limits: `C:/wt/gary-sounds/LICENCE-CHECK.md`.
3. **Briggsy plays it** on the real TV with real phones, on his "swap it". Before that, `sag/look` goes onto `claude/werewolf-ultimate-clone-cfpjrh`, which is what `swap.ps1` takes. Swap only between rounds, and reload the main board and every phone first: a page still on the old build goes blank when it meets a new card. Going back to the older build then means a new room.

**sag-4 is done.** The new cards are dealt at every size, 3 to 10, and all of it is in `sag/look` (`e7f6e0ab5`). `C:/wt/gary-cards`, `sag/new-cards` and `ready/new-cards` can go once that session is closed. The whole-file review runs on a frozen copy, `C:/wt/gary-review`, from just before the nine- and ten-player mixes; that folder goes too when the fixes are in.

**Briggsy, 2026-12-31: build the "later" list now.** "Yeeeeaaaah let's just build it... It's just software, easy enough to change if we don't like it." This replaces "after people have played it". Three builds side by side, each on its own branch and folder off `sag/look` (`74a00dbc5`), merged one after another in this order, and only after the painted version is safe to swap in:

| Build | Folder, branch | Plan |
|---|---|---|
| The Copycat | `C:/wt/gary-copycat`, `sag/copycat` | `docs/plans/007-the-copycat.md` |
| Computer players for empty chairs | `C:/wt/gary-crew`, `sag/crew` | `docs/plans/008-computer-players.md` |
| The cartoon ending | `C:/wt/gary-cartoon`, `sag/cartoon` | `docs/plans/006-the-cartoon-ending.md` |

**What sag-5's run leaves in those folders is a draft, not a finished plan.** It was mapped, written and read by three blind readers, but it skipped `/brief`, and it never went through `ce-plan`, so nothing was deepened or checked by `ce-doc-review`. Briggsy asked for the whole playbook (2026-12-31). Each build gets a session of its own, which does, in order:
1. `/brief` on its build.
2. `ce-plan` from start to finish with the draft as its origin, writing over the same plan file. That run deepens and checks it.
3. The three blind readers (`playbook/plan-readers.workflow.js`), faults fixed, and a commit that says what ran. No code before that commit.
4. The build, in the plan's steps, tested as it goes.
5. `/ultramode-code-review` over its whole branch, with somebody hunting for a secret card, and every finding verified.
6. `/distill`, then a message to whoever leads `sag/look`, who merges.

 No money beyond the $30 for pictures and the ElevenLabs month without his yes, so computer players must cost nothing per game. ElevenLabs is fine through January (his words): don't remind him to cancel.

**For both:**
- **Painting:** $7.89 of the $30 is spent. `C:/wt/gary-art` has the raw tries, `pack.py` (cuts and shrinks), `crowd.py` (the main board's people, one by one), `layers.sh` (paints a list, 15 a minute), `log.py` (writes `docs/art-log.md`), `batch.sh` and the prompts. `scripts/paint.mjs` keeps the ledger and stops at $30. At most 20 reference pictures a minute.
- **No server tests while the family plays tonight.** The laptop is theirs. Writing code is fine.
- **Showing Briggsy a version when they are alone:** the every-seat page on that port. No firewall, no other phones. Don't build in a folder while its copy runs.
- **Phones can't reach a copy run from a new folder** until somebody clicks Allow in the Windows firewall box.
- **`scripts/swap.ps1` takes the newest commit of `claude/werewolf-ultimate-clone-cfpjrh`,** so the rebuild never goes there until it is finished. Notes on the game they play now go there: build in `C:/wt/gary-dev`, swap on their "swap it", then sag-5 merges them into `sag/look`.

**sag-4 is done: the three new characters are dealt at every size, 3 to 10.** The last bit, mixes for nine and ten players, is `76b1d9ff3` on `ready/new-cards` (`sim/` and `src/game/mixes.ts` only; it merges cleanly with `sag/look`). Once that is in, the folder `C:/wt/gary-cards` and the branches `sag/new-cards` and `ready/new-cards` can go.
- **At the swap:** only between rounds, and reload the main board and every phone first. A page still on the old build goes blank when it meets a new card, and in the deal only for whoever holds one.
- **New card mixes** need no compiler any more: `node sim/run.mjs search 5`, from under a minute a size at three or four players to about an hour at ten (`sim/RESULTS.md`, "Run it again").

**One build waits for his "swap it"**: `a00382b83`. "Main board" on the phones, and plainer swap lines in the night's replay ("P2 swapped their Brain Thief card with P4's Regular Crew card."). Screen words only, so they show in the round he is in.

**The copy he plays:** `C:/wt/gary`, port 8787, at `9cb72f5ea`, started again at 1:30 PM on 12-31 in a minimized window. The old saved rooms don't matter ("they were just us kicking the tires"). What his notes changed is in plans 002 and 003 on the branch; where we differ from the rulebook on purpose is at the end of `docs/rules.md`.

**To swap in a newer build, on his "swap it":** find the room he is in (the saved-round landmine below has the query), then run `powershell -ExecutionPolicy Bypass -File C:/wt/gary-dev/projects/something-ate-gary/scripts/swap.ps1 -Room LPFD` with his room's letters: he keeps his round, seats and cards. Without `-Room` it opens a new room. Words on a screen change in the round he is in; night questions and card mixes only from the next round he deals.

**Check at start:**
- Is he mid-round? Read his newest room before touching `C:/wt/gary`. Never build there.
- Is his game up? `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8787/tv` says 200. If the laptop restarted, start it again, in its own window.
- Any leftover test server? `netstat -ano | grep -E ":(8789|879[0-9]|880[01]) .*LISTEN"` should print only ports another session is using.
- Has the family played yet? What they laughed at and tripped over goes into plan 004, step 2, and can reorder the work.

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

Briggsy's other open calls (the monster's name, the first eight cards' names, the one-line goals) are in the branch's TODO; none holds anything up.

## Distill candidates
- **We can't hear, but we can count.** A picture of each sound and a count of its hits showed a card deal with one slap instead of five, a gavel that struck once, and a sad horn that was only hiss, before anybody listened. Two real single hits, placed in time, made a better gavel than asking for two.
- **A picture fetched with `new Image()` is not kept.** The browser may drop it, and the page asks for it again when it is needed. On a phone that asked the laptop for the player's card by name; on the main board it opened a screen on a bare wall. Both now hold every picture in a hidden element, and `photos.mjs peeks` forces the cleanup and fails if anything is fetched again.
- **A name that measures itself must not be inside something that is moving.** The votes slammed down with a scale, the name measured itself in the middle of it, and stayed tiny.
- **A driven test browser counts as a click,** so it never shows the "press any key for sound" sign. Only a Chrome that nobody drives does.
- **A picture fetched early and held by nobody gets thrown away.** `new Image().src = ...` looked like a preload, and passed on a quiet laptop. With the laptop busy, the browser had dropped the pictures, and a peek asked the laptop for that player's card by name. Keep them on the page in a hidden element, and test with a forced cleanup.
- **A full-screen picture of a card leaks it by its light.** The first design filled the phone with each character's own background, so a held card would have lit up its holder's face in that card's color. Now one room sits behind all of them, and the finished cards are compared by average color.
- **Moving people in a painting, for cents:** paint the scene, the same scene empty, then each group alone on a clear background "exactly where it is on the canvas", and stack them. They lined up to the pixel. The other supplier's layer tool refused the same harmless picture.
- **A dead test run left its server behind, and the next run's phones joined it.** On Windows one program can hold `127.0.0.1:PORT` while another takes `0.0.0.0:PORT`, so a "port busy" probe must try both. It looked like a rare game bug for an hour. The guards are in `scripts/start.mjs` and `test/kit.mjs`.
- **A test that grew slower ran out the game's own clock,** and read as "the lock button is broken". The browser game now pauses first.
- **Every one of his confusions was the screen's fault:** the hidden vats, "No Monster here?", the crew's fake question. Reading the saved round, or the publisher's rules, settled each in minutes.

## The jobs
1. **Playable rough game.** Built, on the branch, and played by Briggsy.
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The good-looking version.** Started 2026-12-31 (START HERE).
4. **The cartoon ending.** Being built (START HERE). `docs/big-bets/02-the-cartoon-ending.md`. A plain step-by-step replay of the night is already on the main board.

## Later
- **The copycat** (being built, START HERE), the box game's twelfth character: looks at a card and becomes it. It has to see something before it chooses, so it needs a second turn in the night. No other card does, which is why everyone can tap at once. **Briggsy's idea, 2026-12-31: do both right away.** The Copycat picks a player, sees that card at once, and gets that card's question straight after, in the same night. That is safe to show early: it is the card as dealt, before any swap. To keep it from giving them away, every phone gets a second question in a round with the Copycat on the card list. Still to settle: whoever ends up holding the Copycat card counts as what it copied, and may not know it.
- **Two small word gaps the rulebook check found:** the TV never tells the table that a Monster on its own looks in a vat, and a Brain Thief who takes the Superfan isn't told that being thrown out alone loses when there is no Monster (`src/game/roles.ts`, `goal` in `src/client/words.ts`).
- **AI crew with live voices** (`docs/big-bets/03-ai-crew.md`): the version that talks out loud and listens. The quiet version, computer players, is being built (START HERE).
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
