# TODO: Something Ate Gary

## START HERE
**Next build, a fresh session (sag-17): Monsters know each other right away.** Briggsy, 2027-01-01, in the middle of a round: "I'm the monster - why can't I see that Toner got dealt his monster card until dawn. Why not right away, when I'm looking at my card and answering the fake question?" He was told yes, and why it was late: one rule for everybody, all results at dawn. In the box game they see each other in the night. Steps: **brief, plan, build, code review, distill.**
- **What changes:** the held card in the night tells it first, then the harmless question: who else was dealt a Monster (the Monster, the Superfan), who the other Clone is, or that nobody is. The Night Guard, the Psychic and the Brain Thief still wait for dawn: their cards can move.
- **Where:** `INTRO` and `questionFor(dealt, seat, rng)` in `src/game/questions.ts` (it needs the names now), called in `src/game/round.ts` at the deal and again after the Copycat's question, with the acting deal: somebody who copied a Monster is one too. `learned` in `src/server/views.ts` goes on telling it at dawn.
- **The plan must settle:** three Monsters and a Copycat with the longest names on a 320 phone (`photos.mjs phone`, `cat`, `peeks`); what "nobody" sounds like for the Superfan and the Clone; a round that was saved with the old words; the sentences in `docs/rules.md`, the README and the machines' talk that say "at dawn"; and that nothing outside the held card differs, so a neighbor learns nothing (tests `views.test.ts:249` and `:255` pin the old words).

**sag-15 still leads** until it hands over: everything that was built is merged, and his notes of 1-1 go in as they come. Read "For everyone", then your part.

| Session | Job | Folder, branch | Test ports |
|---|---|---|---|
| sag-15, leads | The painted version: every merge, and his game on the newest version | `C:/wt/gary-build`, `sag/look` | 8789 to 8792 |

**Where it stands.** `sag/look`, and so his game, holds the whole painted version with the computer players: every screen on the main board and the phones, twelve characters (the Copycat from four players up) at 3 to 10 players, everyone on the board moving, the cartoon ending, the narrator and the orchestra. Nobody has seen it on the real TV or a real phone. Briggsy said "look is good" of the first painted screens and "Names are good" of the Quitter, the Safety Officer and the Clone. The family hasn't played any version yet, and may tonight, 12-31.

### For everyone
- **Briggsy, 2026-12-31: build it all now.** "Yeeeeaaaah let's just build it... It's just software, easy enough to change if we don't like it." Choose sensible defaults, ask little.
- **The whole playbook, every step** (his ask the same day). The README in `playbook/` has it.
- **Money:** pictures up to $30 in all, $9.57 spent (`scripts/paint.mjs` keeps the ledger and stops there). $50 is the cap for art and voices together. The ElevenLabs month is bought and fine through January: don't remind him. Nothing else is paid without his yes, and nothing may cost money per game. Buy only what may be sold later; clips never go in git.
- **His rules:** "you only see your card if you're allowed" (plan 002, part 4). Phones call the TV "the main board". The repo stays public for now.
- **He always plays the latest** (2026-12-31: "we don't need copies. I'll always play the latest. No need for extra work there"). A version that passed every check goes into his game as soon as nobody is connected, without asking; sag-15 does it. Keep no old versions or side copies going for him.
- **Otherwise never touch the game he plays:** `C:/wt/gary`, port 8787. While somebody plays, no server or browser tests, no builds, only writing. His page may stay open for days, so start each test through the guard: `node C:/wt/gary-notes/while-he-rests.mjs <command>`. It stops the command within seconds when one of his rooms changes (exit 75: run it again later). A new version goes into his game only when `netstat -ano | grep ":8787 .*ESTAB"` prints nothing, or when the guard, run with no command, says nobody is playing. Never build or start a second copy in a folder whose copy is running. To be woken when his round and its film are over, run `node C:/wt/gary-notes/when-his-round-is-over.mjs` in the background. "I can restart my game" (1-1): when he asked for the change himself, he would rather be interrupted than wait.
- **Shared files** are `parts.tsx`, `base.css`, `art.ts`, `beats.ts`, `words.ts`, `crowd.ts`, `cues.ts`, `test/play.mjs` and `test/photos.mjs`. sag-15 owns them on `sag/look`. The three builds change them on their own branches, small and additive, and take `sag/look` in now: the review fixes are pushed. A new insight takes a number of its own range: sag-8 from 017, sag-9 from 020, the cartoon ending from 023.
- **Merging into `sag/look`:** sag-15 does it, one at a time, whichever is reviewed and pushed first; the others then take it in.
- **Painting:** `C:/wt/gary-art` has the raw tries and the tools: `layers.sh` paints a list, 15 a minute (OpenAI takes 20 reference pictures a minute), `crowd.py` cuts out the people on the board, `cards.py` and `pack.py` cut the rest, `log.py` writes `docs/art-log.md`. `pens.py` runs last: it gives the Regular Crew, the Superfan and the Chief their own pens, and a picture that is cut again loses them until it has run. The recipe is in plan 004, "Where it stands".
- **One photo run at a time on this laptop,** whoever's it is: one with `film`, `machines` or `phone` takes about 7 GB, and three at once ran it out of memory on 12-31. Ask the other session first.
- **Tests** need `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright`. Run `node_modules/.bin/vite build` once, then with `GARY_BUILT=1` and a port each, side by side: `test/play.mjs PORT clicks`, `test/play.mjs PORT tables`, and `test/photos.mjs FOLDER PORT PARTS`. About 3 minutes for everything.

### sag-15: the painted version (from sag-7)
Plan `docs/plans/004-the-good-looking-version.md`: "The look", "Rules for secrets" and "Where it stands" first. No step of the playbook is owed: the review and `/distill` have run.
**Check at start:** has he said anything about the cartoon ending or the music? Is anybody connected to 8787?
1. **The music is picked,** all of it (Briggsy, 2026-12-31): the baroque choir when the Quitter wins, the one that was in when nobody wins, the waltz in the lobby (since the night of 12-31 in a version of 4:40, which he hasn't heard yet), and the first night, the one he called "amazing". All of it is in `C:/wt/gary-sounds/effect` and `hum` and in `C:/wt/gary-build`, and the swap script takes it along to the game he plays. The ones he passed over stay in `C:/wt/gary-sounds/score/`. His bar for sound is "water beads". Left: how it sounds on the real TV.
   - **B1:** he heard "Finish your lie" as "mind". Now "Wrap up your lies", and the music starts lower under him.
   - Copy into `C:/wt/gary-sounds/effect` and `hum`, and into `public/sound/` of a folder that should be heard. `score/master.py` run as a program writes the older versions into `score/effect` and `score/hum`: import it instead. Never run `make.py`.
   - New takes: the ElevenLabs connection in Claude, flow `fwQuwrKpyCmESJBX0Pjq`, `eleven_music_v2_5`, 5 cents each. About 3 of this month's 17 minutes are left: ask him about a bigger plan before the next big round. Say how it sounds in one to three sentences; a second-by-second list came back thin. Let a helper do it: the service's answers are very long. Needs numpy, lameenc, miniaudio and pillow in a venv of your own; `score/see.py` draws and measures a take.
   - **The voice** is settled: Jon, out of the ship's wall speaker. All 70 lines are in `line/`. To change one: `lines.json` there and `lines.ts`, then `record.py vote-2`, then copy it from `line-wall/` to `line/`.
   - What may be sold: `LICENCE-CHECK.md`. Music on this plan may go into a small indie game, with no credit line.
2. **His game has everything that is merged,** faders for music, voice and effects too (1-1). He played his first rounds alone on 1-1 and said "that was purdy good". Still to ask: are seven seconds enough to follow a card swap in the film, which jokes go, and is the theremin's miss at 2:07 funny? And: the results screen is silent after the winner's music. Should the lobby's waltz come back there, quietly? (Asked 1-1, no clear answer. `humOf` in `src/client/sound.ts`, only once the film, the ending and the narrator are done: `beatsFor(r).ending` plus 27 seconds.)
   - **To put a newer one in:** move `claude/werewolf-ultimate-clone-cfpjrh` on to a `sag/look` that passed every check, see that nobody is connected, and run `powershell -ExecutionPolicy Bypass -File C:/wt/gary-build/projects/something-ate-gary/scripts/swap.ps1 -Room JFCD -Phones 1` with his room's letters (the saved-round landmine has the query) and as many phones as he had. It took under two minutes, and he keeps his round and seats. Without `-Room` it opens a new room. Real phones must be reloaded: a page of the old build goes blank when it meets a new card.
   - **A picture of his window comes out white** when it is behind another window. Open `/tv?room=LPFD` in a test browser instead.
3. **The long lobby waltz is in his game:** 280 seconds, his waltz once a turn, other instruments between. Its report is `C:/wt/gary-sounds/score/LONG-LOBBY.md`. Ask him about three places: the theremin's missed note at 2:07 (a joke, or a mistake?), the celesta from 1:55 to 2:45 (it counts in four), and the trombone from 2:45 (too long?). One line in `longlobby.py` takes the joke out. 3,442 music credits are left until January 30, and the 40-second one is `score/new-lobby-1.mp3`.
4. **Small, for a next version:** the button "Fill the table to 5 with computer players" could be one line, such as "Add 4 computer players" (`FillTable` in `src/client/claiming.tsx`).
5. **Then he plays it on the real TV with real phones.** Where do they laugh, and where do they reach for their phones out of boredom? Nobody has heard the music on the TV or seen the film there.

### The Copycat: built, reviewed and merged
In `sag/look` since `4da448a8d`. It is dealt at 4 to 10 players, in about four rounds of ten, and it plays in the cartoon too.
1. **Checked once more on `sag/look`,** 12-31: 299 unit tests, `clicks` and `tables` (2,539 messages, no leak), `clicks` with `GARY_CARD=copycat`, photo parts `cat` and `cattv`. Only `tables` with the switch was cut short, by low memory; sag-11 ran it on this same commit.
2. **Defaults that wait on Briggsy, holding nothing up:** a night with the cat on the list lasts 40 to 65 seconds (`LIMITS.copy` and `NIGHT_AFTER_COPY` in `src/game/round.ts`); the name, because the box game's publisher has a Copycat in its vampire game that does nearly the same; how often it comes up; none with three players; and whoever takes its card isn't told what it counts as.
3. **At the table:** can somebody spot the Copycat as the last one to lock question 2? If so, give question 2 a fixed length as well (plan 007, "Considered and not built").
- **To see it alone:** `GARY_CARD=copycat GARY_STATE=<a scratch folder> node scripts/start.mjs PORT`, then `node scripts/solo.mjs 4 PORT`. Question 1 is over after 20 seconds for all the phones together, so stop the clock.
- **After a new version goes in, reload the board and every phone.** Going back to an older build in the middle of a Copycat round needs a new room: it doesn't know the card.
- **`test/photos.mjs` part `wide` needs a quiet laptop.** Beside other jobs its night runs out of time, and it stops at "Done. Waiting for the rest."
- **Clicking through the every-seat page with a script:** a screenshot there makes the next clicks go nowhere. That is the test browser, not the game.

### The cartoon ending: built and merged
**U1 to U6 are built, reviewed twice and pushed on `sag/cartoon`** (sag-12), and merged into `sag/look` (`d97b5cf57`). 184 tests, both browser games and every photo pass there. After the votes the main board plays the night: title, one painted scene for each thing that happened, every card laid out, then the airlock, then the winner.
1. **Two things wait on Briggsy, holding nothing up.** Can he follow a swap, or are seven seconds too short? (The number is one line in `src/client/beats.ts`, and the cards follow it.) And which jokes go? He has the pictures, the joke list, five questions and a 48-second video of a whole night; copies are in `C:/wt/gary-notes/plan-006/tools/`.
2. **The film's U7 is split** (sag-7, 2026-12-31): each build adds its own scenes when it takes `sag/look` in, then has that change reviewed with the rest of its branch. The steps are in plan `006`, unit U7.
   - **The Copycat's half, steps 2 to 9, is in.**
   - **sag-14, computer players: steps 10 and 11.** The plug on the helmets, and the claims beside an actor and in the closing: a speech mark and the card's bare name, never "says ...". `bot` is left out for a person.
   - **Computer players, the tests:** the count of every joke in `test/film.test.ts` (94 with the Copycat) goes up with yours, so raise it. Add true nights to `NIGHTS` in `test/photos.mjs` and open the photos at ten players.
3. **On the real TV:** do the cuts land on time, and can the shelf be read from the couch at ten players?
- **New keyframes or class names in `film.css`:** look for the name in `tv.css` and `base.css` first. Three clashed (insight 023).
- **A new scene** needs its moments in `MOMENTS` and a true night in `NIGHTS`, both in `test/photos.mjs`. The film part runs by `ten`, `seven`, `five`, `three` or `still`, side by side, under a minute.
- **Pictures:** `film-cut.py` and `film-log.py` in `C:/wt/gary-art` cut and log the film's own, and write only into this branch. The sounds are in `public/sound/`, which git ignores: copy `effect`, `hum` and `line` from `C:/wt/gary-sounds` into any folder that should be heard.
- `tools/` in the notes folder: `frames.mjs` draws one scene as a strip of moments, `video.mjs` with `mux-voice.py` makes the narrated video, `film.sh` and `wide.sh` run the checks side by side (set `OUT` first).

### Computer players: done, the Copycat too (from sag-14 and sag-16)
**Plan `008` is built, all but U8.** One person can play a whole round alone, and with machines at the table the Copycat is dealt like any other card. U7 was reviewed twice and merged at `004a221f8`; after the merge every browser game and every photo part passed, the film too. 431 tests; rounds without the Copycat play word for word as before. Every mark of `sim/crew.mjs` is met at 1,500 rounds a size. How the machines play it: plan `008`, Appendix B, "The Copycat". What it taught: insights 025 and 026, and the end of 021.
- **New for him:** under "Say what I was" his phone can say "I was dealt the Copycat. I copied Vic's card".
1. **Briggsy plays a round alone,** in his one game, which is open for it: type a name, then "Fill the table to 5". Ask: does the talk drag, are the two buttons clear, is it fun alone? His answer decides about U8, a face and a noise for each machine ($3 at most; ask sag-15 for the noises first).
- **His calls, sent with their defaults, holding nothing up:** the crew are the station's machines; their nine names; jokes rude about what you say, never about looks, smell, age or body; no claim buttons at a table of people; the sound of a bubble, which nobody has heard.
- **Left on purpose:** once a machine owns up, one that blames anybody but the new holder is on the Monster side about 8 times in 10, and one that blames the machine that owned up 9 times in 10. Hiding it costs the Monsters more than it saves (plan 008, F). A Psychic or Brain Thief who finds their own card somewhere else, at 8 to 10 players, thinks on very few deals: rare, and nothing breaks.
- **After any change to how machines lie or think:** `node sim/crew.mjs "" 1500` from a copy of `src`, `sim` and `package.json`, about ten minutes at low priority; with `copycat` as a third word, only that card's lists. `play.ts` (how they lie) and `think.ts` (how often a lie looks like that) say the same thing twice: change both.
- **A new rule that answers what somebody said:** ask who can say it on purpose, and what they know (insight 025). The sim can't find that, because machines never fish.
- **Checks:** `test/play.mjs PORT machines`, also with `GARY_CARD=copycat`, and `test/photos.mjs FOLDER PORT machines`. Photos part by part, and the film by word (`film ten`, `seven`, `five`, `three`, `cat-m`, `cat-n`, `still`): all at once filled the laptop's memory three times, and sixteen nights at once ran out of time.
- **Tools** in `C:/wt/gary-notes/plan-008`: `sag-16/talks.mjs` prints whole rounds with the Copycat, the truth above each talk; `sag-16/same.mjs` gives a fingerprint of the rounds without it, to compare two versions; `sec-*.mjs` there try to catch a liar with a false claim; `sag-13/tools` has `pace.test.ts` and `sheet.py` (many pictures on one). The `.mjs` ones run from a folder that holds a copy of `src`, `sim` and `package.json`.

### Every build, after its plan
4. The build, in the plan's steps, tested as it goes. Every new screen photographed at every size and looked at.
5. `/ultramode-code-review` over the whole branch, with somebody hunting for a secret card, every finding verified, and the fixes.
6. `/distill`, push, and a message to whoever leads `sag/look`.

What Briggsy asked for, in his words: the Copycat "just does both right away", so it looks and acts in one night, and in those rounds every phone gets a second question. Computer players let one or two people play a full table, and cost nothing per game. The cartoon ending plays what really happened in the night on the main board, after the vote.

### The copy he plays
`C:/wt/gary`, port 8787, in a minimized window; `git -C C:/wt/gary log --oneline -1` says which version. It is up when `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8787/tv` says 200. If the laptop restarted, start it again in its own window. The old saved rooms don't matter ("just us kicking the tires").

A note from him that changes the rules or the timers gets the whole playbook. A wording or look change just gets built, photographed and tested.

**Open with him, holding nothing up:** should the main board keep listing the round's exact cards? It does, like the box game's tokens; hiding any of it needs new practice games. The monster's name, the first eight cards' names and the one-line goals are in the branch's TODO.

**Landmines:**
- Start the game in its own window, never as a Claude background task: those get stopped when memory runs low, and that would end the game. A window opened from a tool ignores Ctrl+C unless the launcher clears that flag first (`SetConsoleCtrlHandler(0, false)`).
- Editing `src/server` or `src/game` in the folder of a running game restarts it, like building there.
- The Windows firewall rule for `workerd` belongs to the exact folder `C:/wt/gary`. Another folder, or a new wrangler version, asks again: click Allow; private networks are enough. With `GARY_STATE` set, the game listens to this laptop only and Windows never asks.
- When he says something was confusing, read the saved round first: `.wrangler/state/v3/do/something-ate-gary-GaryRoom/*.sqlite`, key `room` (copy the files first; `select value from _cf_KV where key='room'` with `node:sqlite`, then `v8.deserialize`). It holds every card, question, answer and vote.
- **When he says something sounds wrong, count the boards first.** "Open the TV by itself" used to leave the small board running behind the big one, and each has its own faders. All windows of his Chrome count: one Chrome can have several, and its process shows the title of one. `powershell -File` with Windows' own sound meters told which Chrome was playing.
- New card mixes: `node sim/run.mjs search 5`, from under a minute a size at three or four players to about an hour at ten (`sim/RESULTS.md`, "Run it again").
- The branches carry an older copy of this file. When one merges, keep this START HERE.

## Distill candidates
- **Test a control in the setup he has, not in the one that is easy to open.** The music fader worked in a test with one board. He had two, and the second one played on.
- **A test that forgives one thing forgives its neighbours too.** The photo check let a scrolling list be longer than the screen, and so it skipped every cut inside one: a button with half its words hidden passed every run and a review. Somebody looking at the photo saw it in a second.
- **A setting the model doesn't have is ignored without a word.** `speed` did nothing for `eleven_v4`, so the "slow" voice was never slow. Read the model's own guide before blaming the voice.
- **Music and a joke need turns, not a mix.** The narrator waits for the last chord, and the line lands. Over the music he was misheard, though a machine heard every word.
- **A picture of a sound chooses takes well and can't judge them.** It found the strong openings, the chopped ends and the missing beat. It missed "too tropical" and "total garbage": send him two early.
- **"It's merged" means it's on GitHub.** I told two sessions to take in a merge that was only on this laptop.

## The jobs
1. **Playable rough game.** Built, on the branch, and played by Briggsy.
2. **Fair role mixes.** (Built, on the branch.) For each table size, deal only mixes that come out reasonably even in practice games. `docs/big-bets/06-fair-roles.md` has the first numbers: 35% to 83% wins for the honest side, depending on the mix, with simple bots.
3. **The good-looking version.** Built and reviewed, on `sag/look`, with its narrator; in his game since 12-31.
4. **The cartoon ending.** Built, reviewed and merged into `sag/look`; the Copycat's and the computer players' parts come with those builds (START HERE). `docs/big-bets/02-the-cartoon-ending.md`.

## Later
- **Picking the cards yourself, as in the box game: not now** (Briggsy, 2027-01-01: "nah - I like how you built it, we can change it later if we ever need to"). The game keeps drawing a fair set. Don't offer it again; if he asks, it is new logic: sets nobody tested, and computer players that must play them.
- **AI crew with live voices** (`docs/big-bets/03-ai-crew.md`): the version that talks out loud and listens. The quiet version, computer players, is being built (START HERE).
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
