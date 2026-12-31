# TODO: Something Ate Gary

## START HERE
**Four sessions work side by side, each on one job.** Find yours in the table, read "For everyone", then your own part.

| Session | Job | Folder, branch | Test ports |
|---|---|---|---|
| sag-7, leads | The painted version: the review's fixes, the voice, the swap, and every merge | `C:/wt/gary-build`, `sag/look` | 8789 to 8792 |
| sag-8 | The Copycat, plan `007` | `C:/wt/gary-copycat`, `sag/copycat` | 8793 to 8795 |
| sag-9 | Computer players for empty chairs, plan `008` | `C:/wt/gary-crew`, `sag/crew` | 8796 to 8798 |
| sag-10 | The cartoon ending, plan `006` | `C:/wt/gary-cartoon`, `sag/cartoon` | 8799 to 8801 |

**Where it stands.** `sag/look` holds the whole painted version: every screen on the main board and the phones, eleven characters at 3 to 10 players, everyone on the board moving, and sounds with stand-in effects and no narrator yet. Nobody has seen it on the real TV or a real phone. Briggsy said "look is good" of the first painted screens and "Names are good" of the Quitter, the Safety Officer and the Clone. The family hasn't played any version yet, and may tonight, 12-31.

### For everyone
- **Briggsy, 2026-12-31: build it all now.** "Yeeeeaaaah let's just build it... It's just software, easy enough to change if we don't like it." Choose sensible defaults, ask little.
- **The whole playbook, every step** (his ask the same day). The README in `playbook/` has it.
- **Money:** pictures up to $30 in all, $7.89 spent (`scripts/paint.mjs` keeps the ledger and stops there). $50 is the cap for art and voices together. The ElevenLabs month is bought and fine through January: don't remind him. Nothing else is paid without his yes, and nothing may cost money per game. Buy only what may be sold later; clips never go in git.
- **His rules:** "you only see your card if you're allowed" (plan 002, part 4). Phones call the TV "the main board". The repo stays public for now.
- **Never touch the game he plays:** `C:/wt/gary`, port 8787. Before any server test, `netstat -ano | grep ":8787 .*ESTAB"` must print nothing: while somebody plays, no server tests, only writing. Never build or start a second copy in a folder whose copy is running.
- **Shared files** are `parts.tsx`, `base.css`, `art.ts`, `beats.ts`, `words.ts`, `crowd.ts`, `cues.ts`, `test/play.mjs` and `test/photos.mjs`. sag-7 owns them on `sag/look`. The three builds change them on their own branches, small and additive, and take `sag/look` in after sag-7 says its fixes are pushed.
- **Merging into `sag/look`:** sag-7 does it, one at a time: the Copycat, then computer players, then the cartoon ending. Not before the painted version is safe to swap in.
- **Painting:** `C:/wt/gary-art` has the raw tries and the tools: `layers.sh` paints a list, 15 a minute (OpenAI takes 20 reference pictures a minute), `crowd.py` cuts out the people on the board, `cards.py` and `pack.py` cut the rest, `log.py` writes `docs/art-log.md`. The recipe is in plan 004, "Where it stands".
- **Tests** need `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright`. Run `node_modules/.bin/vite build` once, then with `GARY_BUILT=1` and a port each, side by side: `test/play.mjs PORT clicks`, `test/play.mjs PORT tables`, and `test/photos.mjs FOLDER PORT PARTS`. About 3 minutes for everything.

### sag-7: the painted version
Plan `docs/plans/004-the-good-looking-version.md`: "The look", "Rules for secrets" and "Where it stands" first.
1. **The review's fixes:** `docs/review-2026-12-31.md` on `sag/look`, 45 findings with proof and fix, none a leak or a stopped game. First the 12 marked P2. Then the P3s somebody at the table can see or hear, then the tests that can't fail, then the rest, or drop one with a reason. Take each out of the file as it is fixed. #9 needs two pictures with an empty window. Then every check again, `/distill` (candidates below), and `C:/wt/gary-review` can go.
2. **The voice and the sounds.** Two answers wait on Briggsy, in sag-6's session: a voice, 1 to 6, and which new effects are bad.
   - **Voice:** ids, model (`eleven_v4`, stability 0.5) and script are in `C:/wt/gary-sounds/auditions/audition.py`. Number 6 is his "HAL vibe": the feeling only, never an imitation. When he picks, settle `src/client/lines.ts` first (review #13 and #14), then record the fifty lines as `line/<moment>-<number>.mp3`, numbered from 1 in that file's order. One pass is 2,114 of the 33,954 letters; 659 are used.
   - **Effects:** 15 new ones in `C:/wt/gary-sounds/new/effect/`, heard on his phone as `new/reel.mp3`. On a yes, copy the good ones over the same names in `effect/`. The ten-second alarm and both hums stay stand-ins. `make.py` makes every stand-in again; `mix.py` and `look.py` build and draw the new ones; more tries come through the ElevenLabs connection in Claude (flow `fwQuwrKpyCmESJBX0Pjq`), because our own key only makes speech.
   - That folder is on this laptop alone: once chosen, copy it to the private records repo. What may be sold: `LICENCE-CHECK.md` there.
3. **His "swap it".** First put `sag/look` onto `claude/werewolf-ultimate-clone-cfpjrh`, which is what the script takes. Run the script from `C:/wt/gary-build`, not the old one in `C:/wt/gary-dev`: only the new one brings the sounds. Only between rounds, and reload the main board and every phone first: a page of the old build goes blank when it meets a new card. Going back to the old build then means a new room.
   - Find his room (the saved-round landmine has the query), then `powershell -ExecutionPolicy Bypass -File C:/wt/gary-build/projects/something-ate-gary/scripts/swap.ps1 -Room LPFD` with his letters: he keeps his round, seats and cards. Without `-Room` it opens a new room.
   - To show him a version when he is alone: the every-seat page on a port of yours. No firewall question, no other phones.
4. **Then he plays it on the real TV with real phones.** Where do they laugh, and where do they reach for their phones out of boredom?

### sag-8, sag-9, sag-10: one build each
What is in your plan file is **a draft**: mapped, written, and read by three blind readers, but without `/brief`, and never through `ce-plan`, so not deepened and not checked by `ce-doc-review`. In order:
1. `/brief` on your build.
2. `ce-plan` from start to finish with the draft as its origin, over the same file. The draft is committed, so the two can be compared: `playbook/TODO.md` wants to know what the full step caught.
3. The three blind readers (`playbook/plan-readers.workflow.js`), faults fixed, and a commit that says what ran. No code before that commit.
4. The build, in the plan's steps, tested as it goes. Every new screen photographed at every size and looked at.
5. `/ultramode-code-review` over the whole branch, with somebody hunting for a secret card, every finding verified, and the fixes.
6. `/distill`, push, and a message to whoever leads `sag/look`.

What Briggsy asked for, in his words: the Copycat "just does both right away", so it looks and acts in one night, and in those rounds every phone gets a second question. Computer players let one or two people play a full table, and cost nothing per game. The cartoon ending plays what really happened in the night on the main board, after the vote.

### The copy he plays
`C:/wt/gary`, port 8787, at `9cb72f5ea`, in a minimized window since 1:30 PM on 12-31. It is up when `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8787/tv` says 200. If the laptop restarted, start it again in its own window. The old saved rooms don't matter ("just us kicking the tires"). A small update waits too: `a00382b83`, plainer words, for if he wants the old look a bit longer.

A note from him that changes the rules or the timers gets the whole playbook. A wording or look change just gets built, photographed and tested.

**Open with him, holding nothing up:** should the main board keep listing the round's exact cards? It does, like the box game's tokens; hiding any of it needs new practice games. The monster's name, the first eight cards' names and the one-line goals are in the branch's TODO.

**Landmines:**
- Start the game in its own window, never as a Claude background task: those get stopped when memory runs low, and that would end the game. A window opened from a tool ignores Ctrl+C unless the launcher clears that flag first (`SetConsoleCtrlHandler(0, false)`).
- Editing `src/server` or `src/game` in the folder of a running game restarts it, like building there.
- The Windows firewall rule for `workerd` belongs to the exact folder `C:/wt/gary`. Another folder, or a new wrangler version, asks again: click Allow; private networks are enough. With `GARY_STATE` set, the game listens to this laptop only and Windows never asks.
- When he says something was confusing, read the saved round first: `.wrangler/state/v3/do/something-ate-gary-GaryRoom/*.sqlite`, key `room` (copy the files first; `select value from _cf_KV where key='room'` with `node:sqlite`, then `v8.deserialize`). It holds every card, question, answer and vote.
- New card mixes: `node sim/run.mjs search 5`, from under a minute a size at three or four players to about an hour at ten (`sim/RESULTS.md`, "Run it again").
- The branches carry an older copy of this file. When one merges, keep this START HERE.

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
3. **The good-looking version.** Built, on `sag/look`; the review's fixes and the voice are left (START HERE).
4. **The cartoon ending.** Being built (START HERE). `docs/big-bets/02-the-cartoon-ending.md`. A plain step-by-step replay of the night is already on the main board.

## Later
- **The copycat** (being built, START HERE), the box game's twelfth character: looks at a card and becomes it. It has to see something before it chooses, so it needs a second turn in the night. No other card does, which is why everyone can tap at once. **Briggsy's idea, 2026-12-31: do both right away.** The Copycat picks a player, sees that card at once, and gets that card's question straight after, in the same night. That is safe to show early: it is the card as dealt, before any swap. To keep it from giving them away, every phone gets a second question in a round with the Copycat on the card list. Still to settle: whoever ends up holding the Copycat card counts as what it copied, and may not know it.
- **Two small word gaps the rulebook check found:** the TV never tells the table that a Monster on its own looks in a vat, and a Brain Thief who takes the Superfan isn't told that being thrown out alone loses when there is no Monster (`src/game/roles.ts`, `goal` in `src/client/words.ts`).
- **AI crew with live voices** (`docs/big-bets/03-ai-crew.md`): the version that talks out loud and listens. The quiet version, computer players, is being built (START HERE).
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
