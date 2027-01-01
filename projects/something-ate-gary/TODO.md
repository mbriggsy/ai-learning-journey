# TODO: Something Ate Gary

## START HERE
**Next: a face and a noise for each computer player** (U8 of plan `008`, `docs/plans/008-computer-players.md` on `sag/look`). Briggsy, 2027-01-01: "you're good to go on everything" that was left, and this is the last of it. You should know who is talking before you read a word.
- **The five steps, in order:** (1) `/brief`: pictures held on the page, sounds and cues, insights 011, 015, 023. (2) A short plan from U8, its facts checked in today's code, read cold by somebody who didn't write it. (3) The build. (4) The code review, whole files. (5) `/distill`, together with the "Distill candidates" below.
- **What it is:** nine small portraits beside the speech bubble (`src/client/bubbles.tsx`), painted like the cast and never framed like a card, and one short noise for each machine in place of the shared one (`src/client/cues.ts`, `EFFECTS`). The nine: `src/bots/crew.ts` (coffee machine, printer, smoke alarm, fridge, mopping robot, bathroom scale, alarm clock, treadmill, dryer). The plug on their helmets stays.
- **Money:** pictures about $1.60, stop at $3; `scripts/paint.mjs` keeps the ledger. Noises are short effects from the ElevenLabs month that is paid (3,442 credits left until January 30).
- **Look at:** each portrait at its true size on the board from across the room, beside the cast; a table of ten; a phone's "What everyone said". Nothing about a machine's picture or noise may depend on its card.
- He hears sounds as music (`feedback-sound-must-be-a-symphony` in memory): send him two noises early, before making nine.

**In his game since 2027-01-01, all his ideas. Ask how they feel, once:**
- Monsters, the Superfan and the Clones know each other in the night, on the held card, before the fake question (plan `009`). In a round with the Copycat it comes with question 2.
- Tap a card under "Cards in this round" in the talk, and its monitor says what it does, its side and how it wins. At a table with machines that list is at the bottom of a page that scrolls: does he find it?
- The winner page says "Thrown out", "Won" and "Lost" in words. The votes and the cartoon still stamp "Out": is that clear to him there?
- Every note in the talk has one shape now: the Night Guard's had a second face, and a neighbor could see it.

**Check at start:** is his game up (`curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8787/tv` says 200)? Has he said anything about the questions below?

**Where it stands.** One branch, `sag/look` in `C:/wt/gary-build`, and his game runs its newest version, `0c46dad78`: the painted version, twelve characters, 3 to 10 players, computer players for the empty chairs, the cartoon ending, the narrator, the orchestra. On that version: typecheck 0, 442 unit tests, `play.mjs` `clicks` and `machines`, photo parts `phone` (split by card), `cat`, `machines`. `tables` and the other photo parts but `wide` and most of the film passed on the two versions before it. The card pop-up was reviewed by four readers; the winner page and the shape of the note had no second reader, so take them into your code review (`50779cdd4`, `0c46dad78`). He plays it alone on his laptop ("that was purdy good", "It looks good!"). Nobody has played it on the real TV or with a real phone, and the family not at all.

### His open questions, holding nothing up
1. The cartoon: can he follow a card swap in seven seconds (one line in `src/client/beats.ts`), and which jokes go?
2. The long lobby waltz: the theremin's missed note at 2:07 (a joke, or a mistake?), the celesta from 1:55 to 2:45, the trombone from 2:45. `C:/wt/gary-sounds/score/LONG-LOBBY.md` says how to take the joke out.
3. Playing alone: does the talk drag?
4. Then the real TV with real phones: where do they laugh, where do they get bored, can the film be read from the couch, and can somebody spot the Copycat as the last one to lock question 2 (plan 007, "Considered and not built")?
- Settled, don't ask again: the music picks; no music on the results screen ("nah - it's fine for now"); the game picks the cards (see Later).

### How we work on it
- **Build it, ask little.** "It's just software, easy enough to change if we don't like it" (12-31). A wording or look change gets built, photographed and tested. One that changes the rules, the timers or who knows what gets all five steps.
- **Money:** pictures up to $30 in all, $9.57 spent (`scripts/paint.mjs` keeps the ledger and stops there); $50 is the cap for art and voices together. ElevenLabs is paid through January: 3,442 credits are left until January 30, so ask him before another long piece. Nothing else is paid without his yes, and nothing may cost money per game. Buy only what may be sold later; clips never go in git.
- **His words and rules:** "the main board" for the TV; "you only see your card if you're allowed" (plan 002, part 4). He is color blind. The repo stays public for now.

### His game, and putting a new version in
- `C:/wt/gary`, port 8787, in a minimized window of its own. **He always plays the latest:** a version that passed its checks goes in without asking, once nobody is playing, and he is told after. When he asked for the change himself, he would rather be interrupted than wait ("I can restart my game"). Keep no old versions or side copies.
- **To put one in:** push `sag/look`, then `git push origin sag/look:claude/werewolf-ultimate-clone-cfpjrh`, then `powershell -ExecutionPolicy Bypass -File C:/wt/gary-build/projects/something-ate-gary/scripts/swap.ps1 -Room MRZH -Phones 1`. His newest room: `C:/wt/gary-notes/tools-sag-15/played.mjs` on a copy of his rooms. He keeps his round and his seat. Real phones must be reloaded. Each swap keeps its own copy of the rooms in `%TEMP%/gary-rooms-<time>`.
- **While he plays, run nothing heavy.** Start each test through `node C:/wt/gary-notes/while-he-rests.mjs <command>`: it stops the command within seconds when one of his rooms changes (exit 75: run it again later), and with no command it says whether he is playing. To be woken when a round and its film are over: `node C:/wt/gary-notes/when-his-round-is-over.mjs` in the background.
- Never build or edit in `C:/wt/gary`, and never start the game as a background task of Claude's: those are stopped when memory runs low. A window opened from a tool ignores Ctrl+C unless the launcher clears that flag first (`swap.ps1` does).

### Tests
- Once: `node_modules/.bin/vite build`. Then `GARY_BUILT=1` and `GARY_CHROME` set to the headless shell in `%LOCALAPPDATA%/ms-playwright`, a port each (8789 and up). Games: `C:/wt/gary-notes/tools-sag-15/games3.sh LOGS` plays five side by side in four minutes. Photos: `lanes.sh LOGS PHOTOS "phone monster" "phone superfan" "cat" ...` beside it (ports from 8800), five parts at a time, and it stops before the memory runs out. `phone` splits by card: that takes a minute and a half, `cat` takes four.
- **Photos part by part, the film by word** (`film ten-a`, `ten-c`, `five-c`, `seven`, `still`...): all at once filled the memory four times. `wide` needs the laptop to itself.
- **Look at every new screen yourself.** The photo check finds cut text, not ugly buttons (insight 023). `sheet.py` puts many pictures on one.
- After any change to how machines lie or think: `node sim/crew.mjs "" 1500` from a copy of `src`, `sim` and `package.json`, ten minutes at low priority; `play.ts` and `think.ts` say the same thing twice, so change both (plan 008, Appendix B). A rule that answers what somebody said: ask who can say it on purpose (insight 025).
- To see the Copycat: `GARY_CARD=copycat GARY_STATE=<a scratch folder> node scripts/start.mjs PORT`, then `node scripts/solo.mjs 4 PORT`.

### Pictures and sound
- `C:/wt/gary-art` has the raw tries and the tools; the recipe is in plan 004, "Where it stands". `layers.sh` paints a list, `crowd.py`, `cards.py`, `pack.py` and `film-cut.py` cut, `log.py` and `film-log.py` write the logs, and `pens.py` runs last, or the Regular Crew, the Superfan and the Chief lose their own pens. The build gives changed pictures a new address by itself.
- **People on the board:** one gesture, then a rest. No `steps()` on a person, no turn under 3 seconds (`tv.css`, "Everyone moves"). He called the old motion jumpy.
- New names in `film.css`: look in `tv.css` and `base.css` first (insight 023). A new scene needs `MOMENTS` and `NIGHTS` in `test/photos.mjs`.
- **Sounds are not in git.** They live in `C:/wt/gary-sounds` (`effect`, `hum`, `line`); copy them into `public/sound/` of a folder that should be heard, and the swap script takes them along. A piece of background music has its length in `HUMS` (`src/client/sound.ts`). `score/master.py`: import it, never run it; never run `make.py`. To change a narrator's line: `lines.json` there and `lines.ts`, then `record.py vote-2`, then copy it from `line-wall/` to `line/`. May it be sold: `LICENCE-CHECK.md`. New music: let a helper do it; how is in `LONG-LOBBY.md` and `longlobby.py` in `score/`.

### Landmines
- **When he says something looks or sounds wrong, look at his setup first.** Count the boards: every window of his Chrome, not only the first. `tools-sag-15/who-plays.ps1` reads Windows' own sound meters. What he did in a round is in the saved room: `.wrangler/state/v3/do/something-ate-gary-GaryRoom/*.sqlite`, key `room` (`played.mjs` prints it from a copy; `tools-sag-17/result.mjs FOLDER` prints who held what, voted for whom, went out and won).
- The Windows firewall rule for `workerd` belongs to the exact folder `C:/wt/gary`. Another folder, or a new wrangler version, asks again: click Allow; private networks are enough. With `GARY_STATE` set, the game listens to this laptop only and Windows never asks.
- A page of an old build goes blank when it meets a new card. Going back to an older build needs a new room.
- New card mixes: `node sim/run.mjs search 5`, from under a minute a size at three or four players to about an hour at ten (`sim/RESULTS.md`, "Run it again").
- **At every close:** copy what changed in `C:/wt/gary-sounds`, `gary-notes` and `gary-art` into `gary-sounds`, `gary-notes` and `gary-art-raw` under `~/.claude/projects/C--Users-brigg-ai-learning-journey/`, then run `records.py backup`. They are in no git.
- `C:/wt/gary-crew` and `C:/wt/gary-dev` are leftovers. Every commit in both is merged and neither has changes (checked 2027-01-01). Before removing one, look at its files that git ignores.
- The every-seat page: the small board and the TV in its own window each remember their own mute and faders (the browser keeps them apart). Left as it is.
- The branches carry an older copy of this file. When one merges into main, keep this START HERE.

## Distill candidates
- **Test a control in the setup he has, not in the one that is easy to open.** The music fader worked in a test with one board. He had two, and the second one played on.
- **A test that forgives one thing forgives its neighbours too.** The photo check let a scrolling list be longer than the screen, and so it skipped every cut inside one: a button with half its words hidden passed every run and a review. Somebody looking at the photo saw it in a second.
- **A setting the model doesn't have is ignored without a word.** `speed` did nothing for `eleven_v4`, so the "slow" voice was never slow. Read the model's own guide before blaming the voice.
- **Music and a joke need turns, not a mix.** The narrator waits for the last chord, and the line lands. Over the music he was misheard, though a machine heard every word.
- **A picture of a sound chooses takes well and can't judge them.** It found the strong openings, the chopped ends and the missing beat. It missed "too tropical" and "total garbage": send him two early.
- **A layer that closes at the first tap lets the second one through.** The card pop-up went at once, and a double tap landed on what lay under it: the secret note opened. It must go on catching fingers for a moment after it has faded. Goes with insight 006.
- **"It's merged" means it's on GitHub.** I told two sessions to take in a merge that was only on this laptop.

## Later
- **Picking the cards yourself, as in the box game: not now** (Briggsy, 2027-01-01: "nah - I like how you built it, we can change it later if we ever need to"). The game keeps drawing a fair set. Don't offer it again; if he asks, it is new logic: sets nobody tested, and computer players that must play them.
- **Ruled out by Briggsy, 2027-01-01. Don't offer them again:** friends drawn as the crew from photos ("no friends drawn"), and computer players that talk out loud and listen, or anything else that costs money per game ("no 'active' computer players that drive incremental costs").
