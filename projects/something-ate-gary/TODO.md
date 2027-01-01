# TODO: Something Ate Gary

## START HERE
**Three sessions work side by side, each on one job.** Find yours in the table, read "For everyone", then your own part.

| Session | Job | Folder, branch | Test ports |
|---|---|---|---|
| sag-7, leads | The painted version: the review's fixes, the voice, the swap, and every merge | `C:/wt/gary-build`, `sag/look` | 8789 to 8792 |
| sag-11 | The Copycat: the build, plan `007` (sag-8 planned it) | `C:/wt/gary-copycat`, `sag/copycat` | 8793 to 8795 |
| sag-14 | Computer players for empty chairs: playable, the rest of plan `008` | `C:/wt/gary-crew`, `sag/crew` | 8796 to 8798 |

**Where it stands.** `sag/look` holds the whole painted version: every screen on the main board and the phones, eleven characters at 3 to 10 players, everyone on the board moving, the narrator, and stand-in effects. Nobody has seen it on the real TV or a real phone. Briggsy said "look is good" of the first painted screens and "Names are good" of the Quitter, the Safety Officer and the Clone. The family hasn't played any version yet, and may tonight, 12-31.

### For everyone
- **Briggsy, 2026-12-31: build it all now.** "Yeeeeaaaah let's just build it... It's just software, easy enough to change if we don't like it." Choose sensible defaults, ask little.
- **The whole playbook, every step** (his ask the same day). The README in `playbook/` has it.
- **Money:** pictures up to $30 in all, $9.57 spent (`scripts/paint.mjs` keeps the ledger and stops there). $50 is the cap for art and voices together. The ElevenLabs month is bought and fine through January: don't remind him. Nothing else is paid without his yes, and nothing may cost money per game. Buy only what may be sold later; clips never go in git.
- **His rules:** "you only see your card if you're allowed" (plan 002, part 4). Phones call the TV "the main board". The repo stays public for now.
- **Never touch the game he plays:** `C:/wt/gary`, port 8787. Before any server test, `netstat -ano | grep ":8787 .*ESTAB"` must print nothing: while somebody plays, no server tests, only writing. Never build or start a second copy in a folder whose copy is running.
- **Shared files** are `parts.tsx`, `base.css`, `art.ts`, `beats.ts`, `words.ts`, `crowd.ts`, `cues.ts`, `test/play.mjs` and `test/photos.mjs`. sag-7 owns them on `sag/look`. The three builds change them on their own branches, small and additive, and take `sag/look` in now: the review fixes are pushed. A new insight takes a number of its own range: sag-8 from 017, sag-9 from 020, the cartoon ending from 023.
- **Merging into `sag/look`:** sag-7 does it, one at a time, whichever is reviewed and pushed first; the others then take it in. The painted version to swap in is safe on its own branch (item 3).
- **Painting:** `C:/wt/gary-art` has the raw tries and the tools: `layers.sh` paints a list, 15 a minute (OpenAI takes 20 reference pictures a minute), `crowd.py` cuts out the people on the board, `cards.py` and `pack.py` cut the rest, `log.py` writes `docs/art-log.md`. The recipe is in plan 004, "Where it stands".
- **Tests** need `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright`. Run `node_modules/.bin/vite build` once, then with `GARY_BUILT=1` and a port each, side by side: `test/play.mjs PORT clicks`, `test/play.mjs PORT tables`, and `test/photos.mjs FOLDER PORT PARTS`. About 3 minutes for everything.

### sag-7: the painted version
Plan `docs/plans/004-the-good-looking-version.md`: "The look", "Rules for secrets" and "Where it stands" first.
1. **The review's fixes are in and pushed** (`75cbcc1d7`): 44 of 45, and one left alone on purpose (`sim/RESULTS.md`, "Why to doubt this", 6). Every check passed after them: typecheck, 161 unit tests, both browser games, every photo.
2. **The sound, to his bar: "water beads".** He called the first endings "total garbage ... where the fuck is the symphony?" (12-31). An orchestra now scores the five endings, the last ten seconds, the lobby and the night. **His verdict on the six demos is open** (`C:/wt/gary-sounds/score/demo-1` to `demo-6`, and `score/hum/`).
   - **Voice:** settled by him on 2026-12-31: **Jon, out of the ship's wall speaker** ("D2"). All 70 lines are recorded in `C:/wt/gary-sounds/line/`, the Copycat's four and the film's sixteen too, and each fits its moment. To change one: edit `lines.json` there and the same line in `lines.ts`, run `record.py vote-2` with its name, and copy it from `line-wall/` to `line/`. `all-70-lines.mp3` has them all in a row. `eleven_v4` has no speed setting: pace is written into the text, as `[softly] [slowly] [pause]`.
   - **Music:** `score/master.py` in `C:/wt/gary-sounds` builds every piece from `score/takes/` (numpy, lameenc, miniaudio; `see.py` draws and measures a take, since nobody here can hear). New takes: the ElevenLabs connection in Claude, flow `fwQuwrKpyCmESJBX0Pjq`, `eleven_music_v2_5`, about 5 cents each; 17 minutes of music a month on this plan, about 10 used. Ask for how it sounds in one or two sentences: a second-by-second list came back thin. Known weak: the Superfan swells in and doesn't slam, and the lobby may sound like a small band. Starter allows it in a small indie game, with no credit line. Then copy `score/effect` and `score/hum` over `effect` and `hum`; the old ones are in `effect-before` and `hum-before`. The eight plain effects came from `new/effect/` and he had nothing against them. Don't run `make.py`.
   - That folder is in no repo. The vault has a copy from before the voice: send it again at the next close. What may be sold: `LICENCE-CHECK.md` there.
3. **His "swap it".** Ready: `claude/werewolf-ultimate-clone-cfpjrh`, the branch the script takes, holds the painted version with the cartoon ending, the narrator and the orchestra (`4388933ea`). Move it on only to a `sag/look` that passed every check. Run the script from `C:/wt/gary-build`, not the old one in `C:/wt/gary-dev`: only the new one brings the sounds. Only between rounds, and reload the main board and every phone first: a page of the old build goes blank when it meets a new card. Going back to the old build then means a new room.
   - Find his room (the saved-round landmine has the query), then `powershell -ExecutionPolicy Bypass -File C:/wt/gary-build/projects/something-ate-gary/scripts/swap.ps1 -Room LPFD` with his letters: he keeps his round, seats and cards. Without `-Room` it opens a new room.
   - To show him a version when he is alone: the every-seat page on a port of yours. No firewall question, no other phones.
4. **Then he plays it on the real TV with real phones.** Where do they laugh, and where do they reach for their phones out of boredom?

### sag-11: build the Copycat
The plan is done: brief, `ce-plan`, the full document check, three blind readers, faults fixed. `docs/plans/007-the-copycat.md` on `sag/copycat` at `c220f2232`; its commit message says what each step caught. `sag/look` at `75cbcc1d7` is merged in, typecheck and 161 tests green, no code of the Copycat yet.
1. **Build U1 to U8 from the plan,** in this order: U1, U2, U4, U5, U7 steps 1 to 3, U6, U7 step 4, U3's `mixes.ts`, U8. U3's games can run any time after U2, 20 to 30 minutes, when nobody plays.
2. **U2's helper** sees only `docs/rules.md`, `test/second-engine.ts` and a page of names: never the plan or `src/`.
3. **Before U7 paints,** one line to Briggsy about the name: the box game's publisher has a Copycat in its vampire game that does nearly the same. Default: keep it. Don't wait for the answer.
4. Then steps 5 and 6 below, and the message to Briggsy that the plan's Definition of Done names.
- Working notes behind the plan: `C:/wt/gary-notes/plan-007/` (`u3-trial/` is U3 built once on copies). The builder needs only the plan.

### The cartoon ending: built and merged
**U1 to U6 are built, reviewed twice and pushed on `sag/cartoon`** (sag-12), and merged into `sag/look` (`d97b5cf57`). 184 tests, both browser games and every photo pass there. After the votes the main board plays the night: title, one painted scene for each thing that happened, every card laid out, then the airlock, then the winner.
1. **Two things wait on Briggsy, holding nothing up.** Can he follow a swap, or are seven seconds too short? (The number is one line in `src/client/beats.ts`, and the cards follow it.) And which jokes go? He has the pictures, the joke list, five questions and a 48-second video of a whole night; copies are in `C:/wt/gary-notes/plan-006/tools/`.
2. **The film's U7 is split** (sag-7, 2026-12-31): each build adds its own scenes when it takes `sag/look` in, then has that change reviewed with the rest of its branch. The steps are in plan `006`, unit U7.
   - **sag-11, the Copycat: steps 2 to 9.** `pnpm typecheck` stays red until `copycat-looks` has its seconds in `beats.ts`, its scene in `film.ts`, its words and six bubbles in `film-words.ts` and its `WHEN` in `film-screen.tsx`. A swap can now come before the Monsters wake, so the meeting's and the Superfan's lines need their "were dealt" form (step 8): today they never check who still holds the card. A round with a Copycat has six phases, and `ResultScreen` in `tv.tsx` picks the jokes with `Math.floor(phaseNo / 5)`: give it the count `sound.ts` uses. The narrator has no line for the scene, and it needs none.
   - **sag-14, computer players: steps 10 and 11.** The plug on the helmets, and the claims beside an actor and in the closing: a speech mark and the card's bare name, never "says ...". `bot` is left out for a person.
   - **Both:** put the Copycat in the random nights of `test/film.test.ts`. Its count of every joke (88) goes up with yours, so raise it. Add true nights to `NIGHTS` in `test/photos.mjs` and open the photos at ten players.
3. **On the real TV, after the swap:** do the cuts land on time, and can the shelf be read from the couch at ten players?
- **New keyframes or class names in `film.css`:** look for the name in `tv.css` and `base.css` first. Three clashed (insight 023).
- **A new scene** needs its moments in `MOMENTS` and a true night in `NIGHTS`, both in `test/photos.mjs`. The film part runs by `ten`, `seven`, `five`, `three` or `still`, side by side, under a minute.
- **Pictures:** `film-cut.py` and `film-log.py` in `C:/wt/gary-art` cut and log the film's own, and write only into this branch. The sounds are in `public/sound/`, which git ignores: copy `effect`, `hum` and `line` from `C:/wt/gary-sounds` into any folder that should be heard.
- `tools/` in the notes folder: `frames.mjs` draws one scene as a strip of moments, `video.mjs` with `mux-voice.py` makes the narrated video, `film.sh` and `wide.sh` run the checks side by side (set `OUT` first).

### sag-14: computer players (from sag-13)
**One person can play a whole round alone.** Plan `docs/plans/008-computer-players.md` on `sag/crew` at `864fba776`; its three readers have run. Built and pushed: U1 to U5, and U6's jokes. 261 tests, whole games on the real server, and every mark at every table size (crew win 45% to 51%) pass. The machines take the empty chairs, think, lie, accuse, answer a phone and joke.
1. **U6, steps 4 to 6.** Last words on the airlock screen: `JOKES[bot].last` in `src/bots/jokes.ts`, picked by machine and `phaseNo` only, drawn in `OutScreen` in `tv.tsx` where the plan says. Then read every sentence as every card, and add a paragraph at the end of `docs/rules.md` and one in `README.md`.
2. **U9, the film:** the plug, and the claims beside an actor and in the closing (`lastCard` in `src/game/claims.ts`, `SpeechMark` in `parts.tsx`).
3. **U8,** a face and a noise for each machine, only if he likes playing alone; ask sag-7 for the noises first. **U7** when the Copycat is in `sag/look`: `src/bots/deck.ts` stops the typecheck until it has an answer for that card, and `no` is fine.
4. Delete `docs/plans/008-trial/`. Run the marks once more, because the turn order changed a little after they were taken: `node sim/crew.mjs "" 1500`, about ten minutes, from a copy of `src`, `sim` and `package.json`. Then steps 5 and 6 below, `/ultramode-code-review` and `/distill`. Insights from 020.
- **Two rounds are Briggsy's, and both can be played now.** His own copy runs on port 8796 from `C:/wt/gary-crew-play`. Open it for him with `node scripts/solo.mjs 1 8796` from that folder. Ask: does the talk drag, are the two buttons clear, is it fun alone? The last answer decides about U7 to U9. Never build there while he is connected. To update it: `git checkout --detach origin/sag/crew`, a build, then `scripts/start.mjs 8796` in its own window with `GARY_STATE=C:/wt/gary-crew-play-state` and `GARY_BUILT=1`.
- **His calls, sent with their defaults, holding nothing up:** the crew are the station's machines; their nine names; jokes rude about what you say, never about looks, smell, age or body; no claim buttons at a table of people; the sound of a bubble, which nobody has heard.
- **Checks:** `test/play.mjs PORT machines` (two and a half minutes) and `test/photos.mjs FOLDER PORT machines board` or `phone` (half a minute each), on 8797 and 8798 only.
- **Check at start:** `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8796/tv` says 200, or his copy needs starting; `git log --oneline -3 origin/sag/look` for the Copycat.
- **For `/distill`:** a reason about who holds a card now is no proof that a story about the deal is false; marks can be met by a story no liar ever tells, so count the kinds that are rare; a long measurement must run from a copy, or an edit in the middle spoils it; a test of a dead alarm passes when something else (the ping) wakes the room.

### Every build, after its plan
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

## The jobs
1. **Playable rough game.** Built, on the branch, and played by Briggsy.
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The good-looking version.** Built and reviewed, on `sag/look`, with its narrator; his "swap it" is left (START HERE).
4. **The cartoon ending.** Built, reviewed and merged into `sag/look`; the Copycat's and the computer players' parts come with those builds (START HERE). `docs/big-bets/02-the-cartoon-ending.md`.

## Later
- **The copycat** (being built, START HERE), the box game's twelfth character: looks at a card and becomes it. It has to see something before it chooses, so it needs a second turn in the night. No other card does, which is why everyone can tap at once. **Briggsy's idea, 2026-12-31: do both right away.** The Copycat picks a player, sees that card at once, and gets that card's question straight after, in the same night. That is safe to show early: it is the card as dealt, before any swap. To keep it from giving them away, every phone gets a second question in a round with the Copycat on the card list. Still to settle: whoever ends up holding the Copycat card counts as what it copied, and may not know it.
- **AI crew with live voices** (`docs/big-bets/03-ai-crew.md`): the version that talks out loud and listens. The quiet version, computer players, is being built (START HERE).
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
