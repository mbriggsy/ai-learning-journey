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

**Who has what: three sessions, side by side.** The plan is `docs/plans/004-the-good-looking-version.md` on the branch `sag/look`. Read "The look", "Rules for secrets" and "Where it stands" before the first edit.

**Briggsy, 2026-12-31: "look is good."** Said after playing the first painted screens on the laptop. Not yet on the real TV or a real phone. Painted and working: on phones the card, the night, the wait for the votes, and six endings by side and result (their note); on the main board the morning and the talk, with the crew moving. Every other place is painted and packed in `public/art/scene`, waiting to be used.

**sag-5 leads: the main board, the shared files, then sound.** `C:/wt/gary-build`, branch `sag/look`, test ports 8789 to 8792. `/brief` on main board screens first.
1. **Lobby, deal, night, vote, votes, out, ending** in `tv.tsx` and `tv.css`, on `suitroom`, `gary-locker`, `corridor`, `court`, `airlock`, `nobody` and `win-*`. Copy how `TalkScreen` does it. Lay the ending out with ten players first: it is the fullest. "Out" is `prop/window.webp` with `CARD_ART` behind it, one to five windows. The title is cut out of `title.webp`.
2. **You own `parts.tsx`, `base.css`, `art.ts`, `beats.ts`, `words.ts`, `test/play.mjs` and `test/photos.mjs`.** sag-6 asks you for changes there.
3. **Sound:** `cues.ts`, `sound.ts`, `test/cues.test.ts` and their call in `tv.tsx`, as the plan says. The fifty lines are in `lines.ts`. Build it with silent clips: the voice waits for the ElevenLabs month ($6), which Briggsy buys. Our account is pay-as-you-go, which doesn't cover selling. Clips never go in git.
4. **Bring in `sag/phones`** when sag-6 says so, and **`ready/new-cards`** when sag-4 says so, never in the middle of a screen. Then paint The Quitter, The Safety Officer and The Clone, the Quitter's win on the main board, and a won and a lost ending for the Quitter.
5. **Then, owed:** the whole-file review of everything since `a00382b83` with an adversary after the secret cards and every finding verified; `/distill`; and Briggsy plays it on the real TV.

**sag-6: the phones are done.** `sag/phones` at `c1b5a9737`, pushed, for sag-5 to bring in. Every phone screen is painted: door, lobby, talk, vote, locked vote, waiting, lost. Checked at six sizes and in Safari's engine, not yet on a real phone. Only `phone.tsx`, `phone.css` and the new `public/art/prop/title.webp` changed. For sag-5 at the merge:
1. **`photos.mjs`:** the five shots sag-6 asked for (locked phones compared too, talk and vote at `BARS` and `SOLO`, a held vote, waiting and lost, the door at `BARS` and `SOLO`). On a phone, waiting is now `.waiting`, lost and moved are `.outside`, the code and name screens are `.door`.
2. **`art.ts`:** delete `preload()`, nothing calls it now. The phone keeps every picture on the page itself (`KEPT` in `phone.tsx`).
3. **Worth adding to `photos.mjs`:** after a forced cleanup of the browser's memory, a peek must ask for no picture. `C:/wt/gary-art/secrets.mjs` does it, and compares shut phones pixel for pixel.

**For both:**
- **Painting:** $4.57 of the $30 is spent. `C:/wt/gary-art` has the raw tries, `pack.py` (cuts and shrinks), `log.py` (writes `docs/art-log.md`), `batch.sh` and the prompts. `scripts/paint.mjs` keeps the ledger and stops at $30. At most 20 reference pictures a minute.
- **No server tests while the family plays tonight.** The laptop is theirs. Writing code is fine.
- **Showing Briggsy a version when they are alone:** the every-seat page on that port. No firewall, no other phones. Don't build in a folder while its copy runs.
- **Phones can't reach a copy run from a new folder** until somebody clicks Allow in the Windows firewall box.
- **`scripts/swap.ps1` takes the newest commit of `claude/werewolf-ultimate-clone-cfpjrh`,** so the rebuild never goes there until it is finished. Notes on the game they play now go there: build in `C:/wt/gary-dev`, swap on their "swap it", then sag-5 merges them into `sag/look`.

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

Briggsy's open calls (card names, the monster's name, the stand-in psychic) are in the branch's TODO; none holds anything up.

## Distill candidates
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
4. **The cartoon ending.** After people have played number 3. `docs/big-bets/02-the-cartoon-ending.md`. A plain step-by-step replay of the night is already on the main board.

## Later
- **The copycat,** the box game's twelfth character: looks at a card and becomes it. It has to see something before it chooses, so it needs a second turn in the night. No other card does, which is why everyone can tap at once.
- **Two small word gaps the rulebook check found:** the TV never tells the table that a Monster on its own looks in a vat, and a Brain Thief who takes the Superfan isn't told that being thrown out alone loses when there is no Monster (`src/game/roles.ts`, `goal` in `src/client/words.ts`).
- **AI crew for the empty chairs** (`docs/big-bets/03-ai-crew.md`): wait to see what the Mob Boss AI players teach us.
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
