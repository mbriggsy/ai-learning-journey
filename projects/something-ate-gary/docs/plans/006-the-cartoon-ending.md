# Plan 006: the cartoon ending

*Final, 2026-12-31, after three blind readers: a builder, a cheat, and a family at the table. No code is written.*

Briggsy, 2026-12-31: "It's just software, easy enough to change if we don't like it." The idea is in [02-the-cartoon-ending.md](../big-bets/02-the-cartoon-ending.md). This is the family version: one laptop, one TV, nothing shared, no cost per game. Where this plan and `CLAUDE.md` differ, `CLAUDE.md` wins.

## What we get
After the votes are read, the main board plays a short film of last night. Everybody's card lies face down along the bottom, under their helmet and name. Above it, each thing that happened gets a few seconds: the Brain Thief creeps up on a sleeping helmet, two cards rise, turn over, cross, and land in each other's places. When it ends, every card is face up where it really ended. Then the airlock opens, and then the winner. On the screens it is always called "the film".

## Where it sits
Votes, **film**, airlock ("Out"), ending.

- **Before "Out", not after it.** "Out" shows the last card of whoever goes. If that is a Monster, the room knows the crew won, and the film has lost its question. The votes screen says who goes and shows no card. The film then answers what everyone is shouting: "who is Di now?"
- **Too early:** cards start face down, and one turns up only when a scene uses it. With all of them up from the start, a sharp player could name the winner at once in 65% of three-player rounds and 30% of seven-player ones. This way it is at most 6% (500 nights at each of 3, 4, 5 and 7 players, with random votes).
- **Too late:** the airlock lasts 6 seconds instead of 8, because it is now the punch line. The winner's name then usually comes 11 to 15 seconds after the first moment anybody could be sure of it.
- **The votes screen says when nobody goes.** Today it stays silent, and the film would leave that open for half a minute. Once the last vote has landed, the line at the bottom starts: "Nobody got two votes. Nobody goes out." The counts are already up, so it gives nothing away. Somebody taken along by the Safety Officer is still not marked before the airlock: it would name who holds that card.
- `beatsFor` returns `film`, `out` and `ending`. `film` is when "Out" starts today: 7 seconds, or 10 with ten players. `out` is `film` plus the film's length. `ending` is `out` plus 6 seconds.

## How long
| Part | Seconds |
|---|---|
| Title: "Last night", the cards face down, and who goes out | 4 |
| The Monsters' scene | 5 |
| Anybody else meets or looks | 4 |
| Two cards swap | 7 |
| Closing: "Morning", every card up | 5 |

- **Measured** on 40,000 random nights a table size, with the mixes the game deals. The usual film is 21 seconds with three players, 29 with five and 36 with ten; the longest are 28, 39 and 47, the shortest 13. The winner usually shows at 34, 42 and 52 seconds, at the latest at 63.
- **No film is longer than 55 seconds.** The Copycat can add 11. If the scenes add up to more, `film.ts` shortens all of them by the same factor, so sound, phones and board agree.
- A night with no event gets one scene, "Nobody got up. Suspicious.", so a made-up result doesn't break the page.

## Skipping
- During the film every phone has the small button "Skip the film", the same kind as "Back to the lobby". It takes two taps: "Tap again: ends it for everyone". Never the big button: that one means "do your part". Anyone may, as with the pause. Computer players never do.
- The phone sends `skip`. The server keeps the time of the first one, counted from the start of the result, and sends it to every screen inside the result as `skipped`. Then `out` is that moment on the board, on the phones and in the sound, and a refresh works out the same.
- The server doesn't need to know the film's length. The screens hold `skipped` between the film's start and its end, so an early one skips all of it and a late one changes nothing.
- The laptop can't skip: a board may only say that it is a board, and any key there already means "sound on".

## What is on the screen
**A player and a card are two things:**
- **A player** is a helmet and a strip of tape with a name. That never changes. Asleep, it is that helmet on a pillow with a lump of blanket, whatever the card.
- **An actor** is the card a player was dealt, played by our cast, with the player's helmet and name in front. People act on the card they were dealt even after it has moved. So the actor, and every "Ann, the Chief", is read from `dealt`: never from the card held now, and never from the kind of event.

**The places** fill the bottom: one for each player and each vat, exactly where the ending puts them, with the helmet, the name, and the card lying there now. Whoever the votes threw out has the stamp "Out" on their place from the first second. Places that take part get a thick outline and an arrow, never only a color.

**The stage** is above them: a painted room at night. The board is always 96 by 54, so every size is fixed (all in rem):

| Thing | Left | Top | Wide | High |
|---|---|---|---|---|
| Caption, two lines on a wall screen; a long one gets smaller letters, like the ending's story | 1 | 0.5 | 94 | 7.5 |
| Actor, cut straight where the places begin | 1 | 8.5 | 24 | 24 |
| Their helmet and tape, standing on that line in front of them | 2 | 26.9 | 22 | 5.6 |
| Speech bubble (over the sleeper when they talk; between two heads in a meeting) | 24.5 | 9 | 13.5 | 8 |
| Two raised cards, one size at every table | 38.5 and 53 | 11.5 | 11.5 | 16.8, then their tape |
| Who it happens to: one to four side by side, or the vats | 67 | 10 | 28 | 22.5 |
| A meeting: two to four actors across the whole stage | from 1 | 8.5 | 23 each | 24 |
| The places | 1 to 95 | 32.5 | as in the ending | 19.5 |

**Following a card:**
- It is face down until a scene names it: the actor's card, a card that is looked at, both cards in a swap. From then on it stays up. The closing turns up the rest.
- Where it was dealt, it has no mark. Once it has moved it carries a strip of tape: "Ann's", or "from Vat 1". So a card that moves twice is still the same card, and two Regular Crew cards can be told apart.
- A swap: the cards rise and turn up (1 s), wait to be read (2 s), cross (1 s), wait again with the news (2 s), and drop into the other place (1 s).
- The closing puts the ending's tags on the places: "Swapped", or "Came back". That one replaces "Swapped ×2" on both screens, because with the Copycat a card can come home after three moves.

**One night worked out by hand** (run through the engine, a real five-player mix). Dealt: Ann the Monster, Bo the Brain Thief, Cy the Swap Tech, Di the Chief, Ed the Night Guard. In the vats: Superfan, Regular Crew, Monster. The votes threw out Di.

| Scene | Turns up | What moves | Line 2 |
|---|---|---|---|
| Title | nothing | nothing | Di goes out. But who is Di now? |
| Ann opens Vat 1 | Ann's Monster, the Superfan | nothing | none |
| Bo visits Ann | Bo's Brain Thief | Ann's Monster to Bo, Bo's Brain Thief to Ann | Bo is the Monster now. Bo looked. |
| Cy pulls the lever on Bo and Di | Cy's Swap Tech, Di's Chief | Ann's Monster to Di, Di's Chief to Bo | Di is the Monster now. Di is asleep. |
| Di trades with Vat 2 | the Regular Crew there | Ann's Monster to Vat 2, Regular Crew to Di | Di was dealt the Chief, so Di still does that job. With the Monster. |
| Ed checks | Ed's Night Guard | nothing | none |
| Morning | the Monster in Vat 3 | nothing | Line 1: Di was the Monster for a while. Di never knew. |

That is 4 + 5 + 7 + 7 + 7 + 4 + 5 = 39 seconds. The airlock then says Di was Regular Crew, and nobody wins.

**Other hard cases:**
- **The Swap Tech undoes the Brain Thief.** Both cards go home, lose their tape, and get "Came back".
- **Nothing is swapped** (30% of three-player nights). The room can't be sure of that before the closing, because the cards that slept are still face down.
- **Somebody joins or leaves, the page is refreshed, or the laptop dozed.** The film reads the round's seats, never the list of players. The scene comes from the clock and starts partway in.

## The scenes
Line 1 shows at once. **Line 2 is only for news,** never for what the cards already show. A bubble is one of six, picked by room code and round like the narrator's lines, so a refresh gives the same one.

| Event | On the stage | Line 1 / line 2 | Bubbles |
|---|---|---|---|
| `monsters-meet` | The closet. One second of dark, with only helmets and names. Then the light snaps on: Monsters, nose to nose in the same wig. | Ann and Bo meet in the dark. / Monsters. Both of them. ("All three of them.") | "Nice hair." "It was Gary's." · "You too?" "Me too!" · "Same wig." "Awkward." · "I'm full." "Liar." · "Did you save me some?" "No." · "Shh." "You shh." |
| `monster-looks` | The vats. The same dark second; line 1 waits for the light. The Monster with knife, fork and napkin. The vat's card bobs up. | Ann, the only player dealt a Monster, opens Vat 1. | "Needs salt." · "Is this soup?" · "Smells like Gary." · "Just a snack." · "Do you deliver?" · "So lonely. So hungry." Another Monster: "There you are." |
| `superfan-sees` | The closet. The Superfan, arms up; the Monsters' helmets on pillows, hearts rising. | Ann, the Superfan, looks for the Monsters. / If none: None of you was dealt one. Sad. | "Sign my face!" · "Best night ever!" · "I knitted you a scarf!" · "Can I have a tooth?" · "We're basically related!" · "I'm never washing this hand!" If none: "But I baked a cake." |
| `pair-meets`, two or more | The bunks. The same Clone twice, one mirrored, pointing at each other. | Ann and Bo bump into each other. / Clones. Both of them. | "You're the copy." "No, you are." · "Nice face." "It's mine." · "Stop copying me." "Stop copying me." · "I was first." "Prove it." · "You drip." "You drip." · "You got my good ear." "Too late." |
| `pair-meets`, one | The vats. The Clone knocks on the glass. | Ann, the Clone, looks for the other one. / Still in a vat. | "Hello? Me?" · "Lazy." · "I'll wait." · "Green is not my color." · "Save me a towel." · "Still in the bath. Typical." |
| `psychic-player` | The bunks. The Psychic lifts the eye patch, a beam comes out, the sleeper's card floats up in it. | Ann, the Psychic, looks at Bo's card. | "I knew that." · "My third eye itches." · "I also see lunch." · "The spirits say: yikes." · "I see a card." · "That will be ten dollars." |
| `psychic-vats` | The vats. The same beam, on two tanks. | Ann, the Psychic, looks in Vat 1 and Vat 3. | "I see green." · "The future is wet." · "This counts as work." · "Two for one." · "The spirits can't swim." · "I see bubbles." |
| `thief-steals` | The bunks. The Brain Thief leans over the sleeper with a plunger. Pop. | Ann, the Brain Thief, visits Bo. / News. | "Ooh. Roomy." · "Barely used." · "Finders keepers." The sleeper: "Five more minutes." · "Not the good brain." · "Is it Tuesday?" She got a Monster: the horrified picture, "Oh no. It bites." |
| `tech-swaps` | The bunks. The Swap Tech throws the big lever, sparks between two sleepers, the light flickers once. | Ann, the Swap Tech, pulls the lever on Bo and Cy. / News. | "What does this do?" · "Not my problem." · "Did it work? Don't care." A sleeper: "Who turned me around?" · "I feel taller." · "That tickles." |
| `chief-swaps` | The vats. The Chief, one hand over her eyes, up to the elbow in the tank. | Ann, the Chief, trades cards with Vat 2. / News. | "Don't tell me." · "I don't look. I manage." · "Fine. Surprise me." · "It's slippery." · "I'll blame the intern." · "Is it supposed to blink?" |
| `guard-checks` | The bunks. The Night Guard, a shaking flashlight on their own card. | Ed, the Night Guard, checks their own card. / If it changed: Ed was dealt the Night Guard. Not any more. | "Still me. I checked twice." · "Same old me." · "Still me. Is that good?" · "Nobody wants to be me." · "I counted my teeth, too." · "Nothing happened. I think." If it changed: "That is not my card." |

- **Three shapes hold all of them:** meet, look and swap. A scene is a shape, a room, an actor, who it happens to, and words.
- **The news in a swap** is the first of these that is true, or nothing. Both cards alike: "Two Regular Crew cards. Nobody will ever know." The actor gives away another card than the one dealt: "Di was dealt the Chief, so Di still does that job. With the Monster." A Monster lands at a player: "Bo is the Monster now.", then "Bo looked." for the thief, "Bo didn't look." for the Chief, "Bo is asleep." for anybody else.
- **The title's line 2:** "Di goes out. But who is Di now?", "Bo and Di go out. But who are they now?" or "Nobody goes out. Was that wise?" Somebody taken along isn't named.
- **The closing's line 1** is about this round, the first of these that is true: "Di was the Monster for a while. Di never knew." (Neither dealt it nor left with it, and didn't take it as the thief.) "Not one of you kept your own card." "Not one card moved. You did this to each other." "Only Cy voted for a Monster. Nobody listened." (And no Monster went out.) "By morning, every Monster was in a vat. Awkward." "Bo went to bed as Regular Crew. Bo woke up as the Monster." In the other rounds, 15% to 35% of them: "Nobody comes out of this well.", "You know what you did." or "It seemed like a good idea at the time."
- **The closing's line 2:** "Wake your phones." Nobody has touched one for up to a minute.

**The Copycat (plan 007) gets a row when it is merged.** The table of scenes is typed over every kind of event, so `pnpm typecheck` fails until then.
- `copycat-looks`: the bunks, the cat drawing a face on its mask while it stares at the sleeper's card. "Ann, the Copycat, looks at Bo's card. / Ann's card counts as the Brain Thief now." From here on that card carries "as Brain Thief" wherever it lies, read from plan 007's `counts`. A card that counts as a Monster is a Monster in the news and in the closing.
- **It also turns up in the old scenes:** among the Monsters, as a third Clone, as the last to check a card. The words above hold for it, because "Monsters. Both of them." doesn't say dealt, and the rest reads the dealt card. It is drawn as the cat, and always speaks from its own six: "Meow. I mean, hello." · "I am a human person." · "I pay taxes." · "Where is the tuna?" · "This is my real face." · "Hire me."

**Claims from the talk (plan 008).** Its `lastCard(claims, seat)` gives the newest card a seat claimed in public, or null. When that isn't the card they were dealt, a yellow note hangs on the actor: "Said: Regular Crew". The closing puts it on the places. Only tables with a computer player have claims; without them nothing is missing, and nothing says so.

## The phones
The same words for every seat, whoever won: "Check out the main board" and one line. Votes: "The votes are being read out." Film: "The cameras saw everything.", with the skip button. Airlock: "Time for the airlock.", which is true also when nobody goes. The result and its buttons come at `ending`, as now. The whole result reaches every screen when the votes close, as today, so no phone, picture or sound may act on it before its moment.

## Sound
Captions carry the names, since the narrator can't say typed ones. He speaks over the title, in every swap as the cards cross, and over the closing: 17 lines, 577 letters a pass, recorded with the rest once Briggsy has picked a voice. A missing clip is skipped, as today.
- `film`: "Before anybody leaves, or nobody does, a short film." / "The cameras saw everything. So did I." / "Here is last night. I took out the snoring." / "You did this. I only filmed it." / "This is last night. Please do not talk over it."
- `film-thief`: "That is not where that goes." / "That is theft. I will allow it." / "Please wash your hands."
- `film-tech`: "I am not cleaning that lever." / "The warranty does not cover that." / "Nobody asked for that."
- `film-chief`: "No peeking. That is policy." / "A decision was made. Nobody looked." / "That vat was for display only."
- `film-end`: "And that is who you are now." / "The end. Somebody should apologize." / "That was last night. I have filed a complaint."

**Four new effects,** one a scene: `film` (a machine starts), `meet` (the Monsters and the Clones), `look` and `swap`. The closing uses `morning` again. They come from tries already paid for in `C:/wt/gary-sounds/tries`, or from plain waves, by a small new `film-sounds.py` there that writes only these four. Never run `make.py`: it overwrites all sixteen effects. For `swap` pick another try than `whoosh-4`, which is the airlock's. **Nothing is bought.**

**Two rules for a skip.** A film sound counts only if its time is earlier than `out`. The narrator is cut short only when the skip really moved `out` to an earlier time. When it did, look back to just before the airlock, or its sound can fall between two looks at the clock.

## Moving, and a slow laptop
- Every movement is a CSS animation of position, size or fade, so the browser does it without our code running. The page picks the scene from the clock. Each scene, known by `phaseNo` and its number, notes once how late it was opened and starts all its animations that far in. That is what makes a refresh land right.
- No blur, no filters, no transitions. A scene is drawn once, not on every tick. If pictures drop, the film gets choppy, never late.
- **Less motion:** the rule in `base.css` stops all animations. So what a scene looks like at rest is how it ends: light on, both lines up, the bubble out, cards in their new places, an arrow between two that swapped. The film becomes a comic strip.
- A card is built at its raised size and shrunk in its place, so it is sharp in both. Its tape picks the size of its letters by counting them: `Name` measures wrongly inside something that is scaled.

## Pictures
**Reused:** the portraits (cards, and any actor without a pose). The Monster: `win-monster-goo` at the vats; the portrait, its mirror image and `suitroom-goo` in the closet. Not `talk-goo`, which has the Psychic in it, and not `corridor-goo`, which has feet. `suitroom-fan`, `win-monster-fan`, `airlock-tech` at his lever, the ten helmets, the vat, the card back.

**New,** all with OpenAI, as before. The rooms are asked for with the counter where `win-leaver` has it, and a plain wall in the top quarter. The people are sent with their portrait. Every name starts with `film-`, so this build's cost can be added up from the ledger.

| What | Pictures | Tries each | Expected |
|---|---|---|---|
| Rooms with nobody in them: the bunks, the vats, the closet with a shrine to the Monster | 3 | 3 | $0.54 |
| People, clear background: Psychic lifting the patch, Brain Thief with a plunger, Brain Thief horrified, Chief not looking, Night Guard with a flashlight, Clone pointing | 6 | 3 | $1.08 |
| A pillow and a lump of blanket, feet sticking out, no head | 1 | 3 | $0.18 |
| The Copycat drawing on its mask, once plan 007 has its portrait | 1 | 3 | $0.18 |
| **Total,** at 6 cents a try | **11** | | **$1.98** |

**Spend at most $8 of new money on these.** The other two builds share the same $30. The film works before any of them exist: portraits and the empty `win-leaver` room stand in.

## Files
**New, and only ours:** `src/client/film.ts`, from a result to the scenes: when each starts, who acts, what turns up, which two places swap, who holds what before and after. No screen, no clock, and it imports only types, so that `play.mjs` can load it in plain node. `film-words.ts`: every caption and bubble. `film-screen.tsx` and `film.css`: the places, the stage, the three shapes, the list of pictures to keep. It never imports `tv.tsx`, which starts the page. `test/film.test.ts`. `public/art/film/`: the eleven pictures.

**Shared, so small, and added at the end of a list where there is one.** The film is merged last and does the fitting.

| File | What changes |
|---|---|
| `src/client/beats.ts` | `beatsFor` takes the result instead of a number, gains `film`, and the airlock is 6 seconds |
| `src/client/tv.tsx`, `tv.css` | One more screen in `ResultScreen`; the "nobody goes" line in `Votes`; "Came back"; the film's pictures in `KEPT`, with the vat and the card back, which only the phones load today. Whoever drifts off does it in 5.6 seconds instead of 7.6 |
| `src/client/phone.tsx` | `WatchTv` gets the three lines and the button |
| `src/client/cues.ts`, `sound.ts`, `lines.ts`, `words.ts` | The film's moments, four effects and the two rules; the same four names and the hush; the five lists; `the()` exported |
| `src/game/round.ts`, `src/server/messages.ts`, `views.ts` | The event `skip`, and `skipped` on the round, optional, because rooms saved by an older build lack it; `skip`; `result.skipped`, the time or null |
| `test/cues`, `round`, `views`, `play.mjs`, `photos.mjs` | Below |
| `README.md` lines 5, 9 and 41, `docs/art-log.md`, `TODO.md` | The film is no longer "still to come" |

**Outside the repo:** `log.py` in `C:/wt/gary-art` writes into `C:/wt/gary-build`, another session's folder. Give it the folder as an argument, if plan 007 hasn't yet. A small `film-cut.py` there shrinks our pictures. Never run `crowd.py`.

## Order
1. **`film.ts`, `film-words.ts` and their test.** *Done when the random nights pass and each break below turns the test red.*
2. **Beats, skip, the votes line, phones and sound,** with a plain page of captions for the film. *Done when `pnpm test` and `pnpm play` pass.*
3. **The places, the stage and the flying cards,** with portraits and one room. Lay it out first with ten players and three Monsters. From here the film is whole and could be played. *Done when every scene is photographed with 3, 5, 6 and 10 players, and the closing shows the ending's cards.*
4. **The new pictures.** *Done when each was looked at full size beside `key.jpg`.*
5. **Bubbles, beams, sparks and effects.** *Done when the still version and the slow laptop have been looked at.*
6. **Bring in `sag/look` with the Copycat and the computer players:** the Copycat's row and the claims. Read every row aloud with a Copycat in it. *Done when all the checks pass again.*
7. **The whole-file review,** with somebody trying to learn a card or the winner before its moment. Then the lessons.
8. **Briggsy watches it** on the every-seat page, then on the TV. **Reload the main board and every phone first,** or start a new room.

## How we know it works
- **Random nights** (`film.test.ts`): 2,000 a table size, half with the game's mixes and half with any cards at all. The film gets only the dealt cards and the events. After its last scene every card lies where the engine says, once. Every event has one scene, in order. No card is up before the scene that uses it, and all are at the end. "Swapped" and "Came back" agree with `whatMoved`. No caption gives a player a dealt card they didn't have. No film is over 55 seconds.
- **Break it on purpose:** leave out the Chief's swap; let the Swap Tech swap by name instead of by place; use the actor's card now instead of the dealt one; turn a card up one scene early. A test must go red each time.
- **Skip** (`round.test.ts`, `cues.test.ts`): the first one counts, the second changes nothing, one from an older phase or outside the result is ignored, and the next round starts without it. A skip in the middle leaves exactly the airlock and the winner to be heard. One after the film's end changes nothing and cuts nobody short.
- **Old rooms** (`views.test.ts`): a result saved without `skipped` still draws.
- **Whole games** (`play.mjs`): in the browser game the film plays to the end. Its length and its sounds are the ones `film.ts` gives for that round, and its last cards are the ones the ending shows. In another game a phone skips, and every screen gets the same time.
- **Photos** (`photos.mjs`): made-up results get `skipped: 0`, so their film has no length and no other time in that file changes. `peeks()` gets one result that isn't skipped, or a film picture missing from `KEPT` goes unseen. New part `film`: every kind of event at two still moments, the title and the closing, with names of twelve W's, and one run with less motion. For a still, send the result with a new `phaseNo`, pause every animation, and set its time; `ready()` stops waiting for the film's animations. In `table()`, three players watch the whole film, with 90 seconds of patience and a refresh of the board in the middle; the other three tables skip by two real taps on the captain's phone.
- **Two lines never photographed before:** the votes with nobody voting and ten long names, and the ending with all ten phones asleep. Fix either if it runs into something.
- **Slow laptop:** once, by hand, a ten-player swap with the processor slowed four times: at least 30 pictures a second.
- **Somebody has to look:** a recording of one ten-player film with three swaps, a frame every quarter second. No face cut off, nobody in two places, no card lost sight of. A test can't say whether it is funny. Briggsy can.

## What could go wrong
- **A page left open from the build before this one shows the winner in the middle of the film,** and looks normal doing it. Swap only between rounds, and reload every screen first (step 8).
- **Ten small places can't be read from the couch.** They have the ending's sizes, and whatever matters rises to the stage. Look at it on the TV.
- **Phones fall asleep during it,** the captain's too. The closing says to wake them, the captain's job passes on as today, and any phone that is awake can skip.
- **It gets old.** It is short, the jokes come in sixes, and the closing is about this round.

## Briggsy's calls, with the default we build on
1. **The film plays before the airlock opens.** Or after it, if you'd rather see at once who you threw out.
2. **Anyone can skip it for everyone, with two taps on a small button.** Or only the captain: one line to change.
3. **It plays every round.** Or a switch in the lobby.
4. **The jokes and the narrator's lines above.** Strike any you don't like.

## Not in this plan
Sharing or saving it, a tall version, any video service, 100,000 hidden nights, measuring with groups; the talk and the vote as scenes; music; moving mouths; a pause during the film; watching it again; scenes for the cards that sleep; any new rule.

## What the readers found
- **Cards face up from the start give the winner away** (cheat, builder). Right, and measured again: they start face down. That also does more than turning the Monsters over last, for a scream (family): their scene opens dark, then the light snaps on.
- **When nobody goes out, the screens disagree** (cheat, family). The votes screen says it now, and the narrator and the phones say only what is always true.
- **The film never shows who was thrown out** (family). "Out" is on their place, and the title asks who they are now.
- **The Copycat makes old captions false** (builder, cheat). Every "the Chief" comes from the dealt card, a test checks it, and "Swapped ×2" became "Came back".
- **After a skip, film sounds would still play, or cut off the airlock** (builder). Two rules under Sound, both tested.
- **One person can end it for everyone** (family). Half taken: a small button, not the big one. It stays anyone's, so a sleeping captain can't hold up the room. Call 2.
- **Too slow after the last card moves** (family). Looks take 4 seconds, the closing 5, the airlock 6. The Night Guard keeps a scene: three times in four their card is face down until then.
- **Line 2 reads out what the cards show, and the closing says nothing about this night** (family). Line 2 is only for news, and the closing is about this round.
- **The number on each card is a rule to learn** (family). Tape with a name, only on cards that moved.
- **The jokes run out by round four, and the middle is silent** (family). Six bubbles each, sleepers who talk, nine spoken lines for the swaps.
- **No sizes for the stage, and the counter is covered** (builder). A table in rem, laid out before the rooms are painted.
- **`make.py` would overwrite approved sounds, and `talk-goo` has two characters in it** (builder). A small script of our own, and the Monster's pictures are named.
- **The photo tables would time out, stills would be random, and the limits of 70 and 32 seconds were wrong** (builder, cheat). One table waits, three skip, stills are paused, and there is one limit, on the film itself.
- **Phones will sleep through it** (builder). "Wake your phones." in the closing, and a photo with all ten asleep.
- **An old page shows the winner early** (cheat). In step 8 and in what could go wrong.
- **"There are none", beside two Monsters in the vats** (cheat). "None of you was dealt one."
- **"$8" could be read as 11 cents, and claims were drawn for a plan nobody had written** (builder). It is new money. Plan 008 has the claims now; they come in step 6, and show only where they were a lie.
