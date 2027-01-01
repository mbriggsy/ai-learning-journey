# Plan 004: the good-looking version

Origin: Briggsy, 2026-12-31: "ok, I think we're ready for the build", and the calls in `TODO.md`, START HERE. Where this plan and `CLAUDE.md` differ, `CLAUDE.md` wins.

## What we get
The same game, looking and sounding like a cartoon. Every screen is a place on the station: one painting fills it, the cast is in it, and the words and buttons are things in the room. The main board gets sound effects and a narrator, the station's computer.

**The problem:** the pictures are good, but they sit in small boxes on plain colored pages. It looks like a website with cartoon pictures on it. Only the main board's night screen fills the frame, and nothing in it moves.

**Not in this plan:** the cartoon ending, music, AI players, any sound from a phone, new rules, putting it online, anything about selling it.

**The three new characters** come from plan 005, on the branch `sag/new-cards`: The Quitter (`leaver`), The Safety Officer (`dragger`) and The Clone (`pair`). That plan does their rules, words and stand-in faces. This one does their art.

## What stays and what is rebuilt
- **Stays as it is:** `src/game`, `src/server`, `src/client/link.ts`, `sim/`, and their tests. This plan sends no new field to any screen. Plan 005 adds one to the result, `takenBy` on each seat, for a player taken out along with another. The votes and "out" screens must keep showing it.
- **Moves over whole, with its behavior unchanged:** `useTap`, `Peek`, `useLastSecond`, `toggle`, the clock offset, `nowText` and `learnedText`. Each fixed a real fault (insights 005 and 006, plans 002 and 003).
- **The lines Briggsy settled stay word for word:** the night questions, "your card now", the swap lines, "main board". Another line may go when a different screen already says it. Every cut is shown to Briggsy.
- **Rebuilt:** the look of every screen in `phone.tsx`, `tv.tsx`, `parts.tsx` and the three CSS files.
- **Class names stay.** `test/play.mjs` and `test/photos.mjs` find things on the page by about 30 class names and ids. On the main board, `.panel` stays on every block of words that sits on a painted thing, sized to that thing's blank area, because the photo check measures text against it. Only its border, fill and shadow go.

## The look
`docs/big-bets/art/key.jpg` sets it. The test for every screen: could this be a frame from a hit adult cartoon?

1. **One painting fills the screen,** with no plain color behind words. Every place has living faces in it, doing something, because the faces are what make the key art funny. On a phone that means two or more of the crew, the judge, or Gary's staff photo. Never one cast member alone: a new player would think it is their card.
2. **Words sit on things in the room.**
   - On the main board the thing is in the painting: a wall screen, a sign. The painting leaves it blank and the page writes on it.
   - On a phone the painting is only the room behind, because phones come in too many shapes. The question screen, vats, name plate, note, thumb scanner and lever are separate pictures that the page places and stretches.
   - No words or numbers are ever painted. The one exception is the game's title, cut out of `title.webp`. It hangs in the suit room and on the phone's door.
3. **Buttons are things in the room too.** The bar is a thumb scanner. The big button is a lever. The clock is the station's clock. A name is a strip of tape. Same place, same size and same words as now.
4. **Every player gets a helmet as their badge:** ten, one per badge number. Each has its own silly shape (a duck on top, a bent antenna, a propeller) that changes its outline. The number is the biggest thing on it, written by the page. Helmets are small. They never replace the cast in a painting.
5. **Something moves in every frame:** a lamp swings, slime drips, steam rises. Each moving thing is its own picture on top of the painting. Only position, size and fade are animated, in CSS. The card inside a vat may drift; the button never moves. It all stops for people who ask their device for less motion.
6. **The main board is a 16:9 area called `.tv`,** centered, with dark around it on any other shape. (`.stage` is already the phone's reading area.)

### The places
| Phase | Main board | Phone |
|---|---|---|
| Door, lobby | The suit room, with the title. A helmet lands on the shelf when a player joins. The wall screen shows the square code | The suit room, with your own helmet |
| Deal | Gary's locker, two of the crew going through it, his Employee of the Month photo. The wall screen lists the round's cards, with what each one does | Gary's locker. The painted card back, then the held card (rule 1 below) |
| Night | The dark corridor, redrawn at full size | A wall whose fittings are the controls: question screen, three tanks, helmets on hooks. Above them, bunks with badly pretended sleep |
| Talk | First 20 seconds, the swap machine; then everyone pointing at everyone. The round's cards are faces on a bank of security monitors | The mess hall mid-argument. What you know is a crumpled note |
| Vote | The court, with the alien judge | The court. Helmets are the names to pick |
| Votes | The same court. Votes land one at a time, each with a thud | Inside the airlock door, looking out at the crew. "Check out the main board", as now |
| Out | The airlock wall. Each player thrown out is at a round window, helmet off: the whole portrait, with name, card and side. Then they are pulled out of frame. One big window for one, a row for two to five | The same airlock picture and words as during the votes |
| Ending | The winner's scene, the night's story, **every player's card then and now with its tags, and the three vats**. This is the fullest screen: lay it out with ten players before its paintings are ordered | A picture for who you were and whether you won, then and now below it. On the captain's phone too (see below) |

Paused, lost, and waiting for the next round use paintings from this list.

**The end on a phone depends on your side and on whether you won.** Briggsy, 2026-12-31, after playing the first painted screens: "You win/you lose have the same artwork - they should be different and should be also based if your crew vs monster". Six pictures: crew won, crew lost, Monster side won, Monster side lost, the Superfan won alone, nobody won. `endOf` in `src/client/art.ts` picks one by the card held at the end. The Quitter needs a won and a lost picture too, in step 5.

**Counting the votes in one at a time is an addition.** It is cheap, and the thud needs it.

## Rules for secrets
From `CLAUDE.md` rule 2, plan 001 and Gary insights 002, 003 and 005. The review tries to break each one.
1. **Every phone looks the same in a phase, whatever its card, and so does the held card from across the couch.** Every portrait is painted on a clear background, with the same framing and about the same size. The page puts the same painted room behind all eleven, at the same brightness. A held card may stay open for 15 seconds in a dim room, so a pink card or a dark blue one would light up its holder's face.
2. **The painting, helmets, vats and movement never depend on the card or the question.** A ticked answer shows as it does now, an outline and a check mark. No glow, no movement.
3. **Every card picture is fetched at the start,** by every phone, so a peek never shows on the network. The table of pictures and the list to fetch are one thing.
4. **A sound comes from the main board only,** and only from these: a player joining the lobby, a new phase, the public clock, pause and resume, and the result's beats.
5. **No sound and no movement, on any screen, when a phone falls asleep, comes back, or the captain changes.** The note and the paler name appear as they do now. A secret tap that gets no answer makes that phone reconnect 3 seconds later, so a helmet that nods off would point at that player. A helmet lands once, when a new player joins the lobby.
6. **The result reaches every screen at once, well before the winner is shown.** Every result sound waits for its beat, never the phase change.
7. **The narrator never hints at who is slow, who is done or what a card did.** The deal, the night and the vote can all end early on the last tap, so no line says "at last" or "still waiting".

## Beats
`BEATS` becomes a function of `result.seats.length`, never of `view.players`, which can grow while the votes are read. Both screens use it, and so does the sound.
- The first vote lands at 1 second, then one every 0.7. After the last one the board gets the class `landed`, and "Did not vote" and "Out" appear.
- "Out" starts at 3 seconds plus 0.7 for each player, never before 7. It lasts 8 seconds, then the ending. The winner shows at 15 seconds with three players and at 18 with ten. Today it is always 13.
- **Checks that would pass on an empty board unless they change too:** `play.mjs` 343 and `photos.mjs` 215 wait for `.landed`. `photos.mjs` 332 and 334 start 7.5 seconds in, and 337 starts 12 seconds in.

## Sound
- **`src/client/cues.ts`**: `cues(last, next)`, where each is a view and the round's time, which stands still in a pause. It runs on every new view and on every tick, and returns a cue for each public moment after `last` and up to `next`. `last` is empty after a load, and then it returns nothing. After a lost connection it plays only what is less than two seconds old, and anybody who joined or paused meanwhile: all of it is on the board. It never reads `connected` or `captain`.
- **`src/client/sound.ts`** plays them: one queue for the narrator, effects over the top. It remembers the last phase and moment it played, so a small clock correction can't play one twice. Mob Boss's `audio-engine.ts` and `narrator.ts` are the starting point, code only. Fix three faults on the way: it calls itself unlocked before the browser agrees, it never drops an old line when the phase moves on, and a stopped clip can wipe the next one's state.
- **`src/client/lines.ts`** holds the narrator's lines. The lead writes them in step 1. The voice is the one `words.ts` line 1 names: "Polite. Unimpressed." A line adds a joke; it never reads the screen aloud.
- **A line fits its phase or is cut.** Deal and vote lines have 60 letters at most, because those phases can end after 6 and 5 seconds. A new phase fades out whatever is still talking. A pause stops the narrator, who drops the line.
- **Few repeats:** the line is picked from the room code and the rounds so far, `floor(phaseNo / 5)`, so a refresh gives the same one.
- **A missing clip is skipped.** The game never waits for a sound, and every instruction is also on the screen.
- **Turning it on:** browsers keep a page silent until someone clicks it or presses a key. The lobby says "Press any key on the laptop for sound" until sound really runs. In a round, a crossed-out speaker shows while it is off. Any key or click turns it on. The every-seat page is opened with `--autoplay-policy=no-user-gesture-required`, because a key pressed there never reaches the board's frame.
- **Clips never go in git.** ElevenLabs forbids offering its sounds as separate files, and this repo is public. They live in `C:/wt/gary-sounds`, with a copy in the private records repo. `public/sound/` is ignored, and `scripts/swap.ps1` copies them in.

| Moment | Narrator lines | Effect |
|---|---|---|
| A player joins the lobby | none | helmet on a shelf |
| Deal | 5 | cards slapped down |
| Night | 5 | lights out, then a quiet hum |
| Morning | 5 | morning bell |
| 10 seconds left to talk | 3 | alarm |
| Vote opens | 5 | gavel |
| Each vote lands | none | thud |
| Somebody goes out | 5 | airlock |
| Nobody goes out | 4 | airlock, disappointed |
| The crew, the Monsters, the Superfan, the Quitter or nobody wins | 3 each | one sting each |
| Pause, resume | 3, none | power down, power up |

That is 50 lines, 16 effects and two hums (night and lobby). Three samples:
- Night: "Lights out. If you hear chewing, that is the pipes."
- Morning: "Good morning. Please check that you are still you."
- Vote: "Please vote. The airlock has other appointments."

## The art table
`src/client/art.ts` maps every card, every winner and every badge to its picture, and each portrait to the square around its face for small lists. It is typed so that a new card or winner without a picture fails `pnpm typecheck`. Today a card with no picture quietly shows the Regular Crew patch, and a new winner would show a broken picture. Stand-ins from plan 005 are marked as stand-ins in the table, and step 5 isn't done while one is left.

## The priced list
Nothing is bought before Briggsy says yes to this list. Prices are from the suppliers' own pages on 2026-12-31.

| What | We keep | Tries each | Cost of a try | Expected |
|---|---|---|---|---|
| Card portraits: seven cast members, Regular Crew, three new characters (both Clones share one) | 11 | 5 | 7 cents | $3.85 |
| Main board scenes: suit room, locker, corridor, swap machine, argument, court, airlock, nobody goes; the crew, the Monsters, the Superfan and the Quitter winning | 12 | 5 | 7 cents | $4.20 |
| Tall phone scenes: suit room, locker, night wall, mess hall, court, airlock door | 6 | 5 | 7 cents | $2.10 |
| Things: ten helmets, card back, vat, question screen, name plate, note, thumb scanner, lever, round window | 18 | 5 | 7 cents | $6.30 |
| Moving pieces, about one per place | 8 | 5 | 7 cents | $2.80 |
| **All pictures** | **55** | | | **$19.25** |
| One month of ElevenLabs Starter, which covers all the voice and sound effects | | | | $6.00 |
| **Total** | | | | **$25.25** |

**Stop and ask at $30 for pictures, so $36 in all.** The cap is $50.

- **Why 7 cents:** a picture costs 5 cents from Google's `gemini-nano-banana-3` at 2K, and 4 to 7 cents from OpenAI's `gpt-image-2.6-sunburst`, before the reference pictures we send with it.
- **Why the month:** our ElevenLabs account is pay-as-you-go, and their terms allow commercial use only on a paid subscription plan. Buy it before the first voice sample, and cancel it the same day so it doesn't renew. **Bought 2026-12-31.** Our account shows 33,954 letters a month, not the 75,000 first written here. The fifty lines are 2,112 letters a pass, and with auditions and retakes we planned on about 18,000. The sound effects, about 90 tries, get priced against what is left before any is made.
- **Selling it one day:** OpenAI's agreement says the customer owns the output. Google says it won't claim ownership, and that it may make similar pictures for others. ElevenLabs is as above.
- **A log of every purchase** goes in `docs/art-log.md`: the picture or clip, the model, the prompt, the tries and the cost.

## Briggsy's calls, with the default we build on
1. **The priced list.** This one waits for a yes.
2. **The Psychic.** Default: a tired man whose third eye wears an eye patch. Or: a phone-line psychic in a headset, reading from a script. Or: someone in a colander hat with wires.
3. **Regular Crew.** Default: a man so forgettable that even his name tag is blank. Or: a mop in a jumpsuit that nobody has questioned.
4. **The Quitter.** Default: suitcase packed, travel pillow on, one hand already on the airlock handle. **Settled:** "Names are good" (2026-12-31).
5. **The Safety Officer.** Default: far too much safety gear, and a rope tied to somebody out of frame. **Settled:** "Names are good" (2026-12-31).
6. **The Clone.** Default: one person, still dripping from the vat, deeply offended to be asked. **Settled:** "Names are good" (2026-12-31).
7. **The card list during the talk.** Default: faces, names, counts and side on the monitors; what each card does stays on the deal screen only. Or: today's full list. Nothing about the round is hidden either way.
8. **The narrator's voice.** Default: polite and unimpressed. Briggsy picks from five voices saying the same three jokes.

## Where it stands, 2026-12-31
- **Briggsy: "look is good."** Said of the first painted screens, on the every-seat page on the laptop, not on the TV or a real phone. That check (step 1.8) is still owed, and nobody but us has seen the rest yet.
- **Every screen is painted,** on the main board and on the phones, on `sag/look`. On the board everyone in a painting is a picture of their own, so they move: `src/client/crowd.ts` says who stands where, and `C:/wt/gary-art/crowd.py` writes it and cuts them out.
- **Sound is built, and since 12-31 it has its narrator and its orchestra** (TODO on main, sag-15). What follows is how it was before. `cues.ts` decides, `sound.ts` plays, `play.mjs` counts. `C:/wt/gary-sounds` holds stand-in effects made from plain waves (`make.py`, ours, free); a bought one replaces them file by file: `effect/<name>.mp3`, `hum/night.mp3`, `hum/lobby.mp3`, `line/<moment>-<number>.mp3`, numbered from 1 in the order of `lines.ts`. To hear them in a copy of your own, put that folder in `public/sound` before the build.
- **What worked, so do it again:** the painting has its faces in one part and a plain wall in the rest, asked for in fractions. To make people move, paint the same scene with nobody in it, then once for each of them on a clear background ("stays exactly where it is on the canvas"), and stack them. They line up to a few pixels. Say where somebody ends ("a straight cut where the counter begins"), or the painter gives them legs.
- **OpenAI takes 20 reference pictures a minute.** More than that bounces, free of charge.

## The steps
**The rebuild lives on its own branch, `sag/look`, in `C:/wt/gary-build`.** `scripts/swap.ps1` takes the newest commit of `claude/werewolf-ultimate-clone-cfpjrh`, so that branch stays playable: Briggsy's notes go there, are swapped from there, and are merged into `sag/look`. The rebuild goes onto it once, just before step 7.

**1. Three screens, all the way:** the phone's night, the held card, and the main board's talk.
1. Briggsy says yes to the list.
2. Paint the new Psychic with both models, on a clear background. Pick the model.
3. Paint Regular Crew and the other six cast portraits. The reference sheet is made from these eight. `key.jpg` goes in only with the old Psychic covered.
4. Paint what the three screens need: the argument, the swap machine, the night wall, the locker, a vat, the question screen, the name plate, the scanner, the lever, ten helmets, and their moving pieces. Crowd scenes hold the seven cast members and Regular Crew, never the three new characters.
5. Build `art.ts`, `.tv`, the helmet and the fittings in `parts.tsx` and `base.css`, then the three screens.
6. Do `beats.ts`, both places that use it, and the test changes under Beats. Write `lines.ts`. Put an empty `sound.ts`, its call, the "press any key" line and the speaker into `tv.tsx`.
7. Photograph the three screens at every size in `test/photos.mjs`, held, picked, locked and paused, with ten long names and eight kinds of card, the most any mix holds.
8. **Show them on the real TV and Briggsy's own phone, in one sitting.** Start the copy with `pnpm start 8789` from `C:/wt/gary-build`. Windows asks about its firewall once: Allow. Briggsy holds the bar with one thumb and taps a vat with the other. Pictures sent to a phone don't count as this check. **The rest waits until they say the look is right.**

**2. What the family showed us.** They may play the rough version on 2026-12-31. Write what they laughed at and tripped over into this plan, and reorder step 4 by it. If they haven't played yet, go on, and fold their notes in when they come. A note that changes a rule or a timer gets its own short plan.

**3. The rest of the pictures,** each looked at full size next to `key.jpg` before it is kept. After the fifth bad try, change the scene and stop arguing with the prompt (BURNED insight 018, but never its third tip: we don't name real shows). The old Psychic is in `talk`, `vote`, `win-monster`, `win-nobody` and `win-crew`, so none of those is reused. The crew's win moves from a living room on Earth to the station.

**4. Three builders side by side,** each in its own checkout with its own test ports. `parts.tsx`, `base.css`, `art.ts`, `beats.ts`, `words.ts` and the two test scripts belong to the lead; a builder who needs a change there asks for it.
- **Phones:** `phone.tsx`, `phone.css`. After step 3. Done when every phone screen passes `pnpm photos` and `pnpm play`.
- **Main board:** `tv.tsx`, `tv.css`. After step 3. Done when every main board screen passes both, from 3 players to 10.
- **Sound:** `cues.ts`, `sound.ts`, `test/cues.test.ts`, the clips, `swap.ps1`. Starts as soon as Briggsy picks a voice. Done when a whole browser game plays with sound, each cue is written to the browser console, and `play.mjs` counts each one once.

**5. The new characters.** Bring in `ready/new-cards` before step 4 starts or right after the main board lands, never in the middle: it edits `words.ts`, `parts.tsx` and two beats in `tv.tsx`. Paint their three portraits and the Quitter's win.

**6. Review, then distill.** The whole-file review of everything since `a00382b83`, with someone trying to learn a secret role from a phone, the main board or a sound. Then `/distill`.

**7. Briggsy plays it** on the real TV with real phones, sound on, after their "swap it".

## How we know it works
- **`test/cues.test.ts`:** a view where only `connected` or `captain` changed makes no cue. No result cue comes before its beat. A refresh in mid-phase makes none for what has already happened.
- **`pnpm play`, `pnpm test` and `pnpm typecheck`** pass, with no check loosened.
- **`pnpm photos`** finds no text cut off or overlapping at any size, and the question box is still one height for every card.
- **One new check, in `longest()` in `photos.mjs`,** which already makes up its own room: the same seat, name and stopped clock, sent once for every card, with the bar shut. The page must be the same, letter for letter, in the night, the talk and the vote.
- **Held cards are compared too:** average brightness and color of the eleven finished cards, side by side. No card may stand out.
- **The look has no test.** Briggsy looks at it.

## What could go wrong
- **The faces drift between pictures.** Every prompt sends the same reference sheet, and portraits come before scenes.
- **Words land on a busy part of a painting.** The blank area is asked for in fractions of the frame ("the right third"), and `photos.mjs` checks the text against it.
- **A phone gets slow or hot.** Pictures are WebP: at most 120 KB for a portrait, 300 KB for a scene. The first real phone tries it in step 1.
- **The rebuild breaks a tap.** The same browser game that caught it before runs at every step.
