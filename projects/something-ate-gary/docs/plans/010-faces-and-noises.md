# 010: A face and a noise for each computer player

U8 of plan 008, checked against the code at `0c46dad78` on 2027-01-01. Briggsy, 2027-01-01: "you're good to go on everything except the 2 big ideas".

**Goal:** you know who is talking before you read a word.

## What you see and hear
1. **The face.** In the large speech bubble on the main board, a machine's line shows its painted portrait where the helmet is now. The helmet stays as a small tag at the portrait's foot: the tail can't reach a seat to the right of the bubble (`bubbles.tsx`, `Tail`, stops at 63.5rem), and there the number says who it is. A person's line keeps the large helmet.
2. **The nine:** the objects in `src/bots/crew.ts`, painted in the cast's style: ink outlines, flat color, one shadow, grime, the ringed-planet sticker. A whole appliance with eyes and a mouth, on a clear background, each with its own outline so nobody needs the color. No frame, no card, no crew jumpsuit: nobody may take one for a role. The mood comes from `src/bots/jokes.ts` (tired, vengeful, panicking, cold, wordless, tactless, late, cheering, fluffy).
3. **One gesture, then a rest:** the portrait gives one small hop as a fresh bubble opens (`spoken-hop`: `hop`, `bounce` and `pop` are taken by the painted people, insight 023). None with reduced motion, and none after a refresh (the `fresh` class already decides that).
4. **The noise.** Each machine has one short noise, at most 0.9 s, in place of the shared pop. It should sound like the machine saying something, not like a stock effect.

## What doesn't change
- Phones. They fetch nothing new, and every list there picks people by helmet number and name. The ledge, the plug, the small earlier line, the lobby, the film and the airlock stay as they are.
- When a noise plays, its cue id (`<phaseNo>-line-<n>`), and that a person's line is silent.

## No leaks
Everybody sees the board and knows who the machines are. The picture, its size, its pose, its hop and the noise go by the machine's `key` and nothing else: not its card, its claim, its joke, or whether it lies. One picture and one noise each, for every line it says. The room for the text is the same for every machine's line.

## The build
1. `src/bots/crew.ts`: make `MACHINES` `as const satisfies readonly Machine[]` and export `type MachineKey`. `machineOf` keeps taking a string, because a saved room holds one, and returns an entry with its exact key.
2. `src/client/art.ts`: `BOT_ART: Record<MachineKey, string>`, each path written out as `/art/bot/<key>.webp`. A machine without a picture then fails the typecheck. The literal `/art/` matters: the build rewrites it.
3. `src/client/tv.tsx`: `...Object.values(BOT_ART)` in `KEPT`. Not in the phone's `KEPT`.
4. `src/client/bubbles.tsx`, `Spoken`: for a machine we know, and not in the small line, `<img className="spoken-face" alt="" draggable={false}>` and the `Badge` small beside it. An unknown key keeps the large helmet. Not inside a `Badge`: `.badge img` would stretch it.
5. `src/client/bubbles.css`: the padding stays 7.6rem for everybody, because the longest lines of a Copycat's round have 0.3rem to spare (`tv-machines-copycat`), and a fourth line would leave the bubble. The face gets its room by hanging over the bubble's left end, where there is 1rem of wall. It doesn't touch the small line, and the tail still meets the bubble.
6. `src/client/cues.ts`: `EFFECTS` gets `bot-<key>` for each machine, made from `MACHINES` with `as const` inside the `map`, or `Effect` becomes any string. The line's cue uses the speaker's. An unknown key gets `bubble`.
7. `src/client/sound.ts`, `play`: a `bot-` clip that didn't load falls back to `effect/bubble`, and the console says which of the two it was. So a machine without a noise yet keeps the pop.
8. Pictures: `C:/wt/gary-art`, one prompt file each, `scripts/paint.mjs`, 1:1, clear, Google's model (OpenAI's account was out of credits that hour; Briggsy has filled it again). A small script there, `bots.py`, trims and writes them, all standing on the same line, at most 50 KB each. `docs/art-log.md` from `log.py`.
9. Noises: ElevenLabs sound effects through the claude.ai connection, several takes each. Cut by `bots-mix.py` and leveled to the pop over 0.2 s, not 0.05, or a longer noise sounds louder. They go to `C:/wt/gary-sounds/effect/bot-<key>.mp3`, which `swap.ps1` already copies, and into `public/sound/effect` of the copy that is tested.

## Money
Pictures: painted for $0.62 ($10.19 of $30 is spent); stop at $3. Noises: from the 3,442 credits of the month that is paid; stop at 1,000. Nothing costs money per game.

## How we know it works
- **Unit** (`test/cues.test.ts`): each of the nine keys gives its own effect for its own line; a person's line gives none; an unknown key gives `bubble`. The two tests that use `decaf` and expect `bubble` change.
- **Photos** (`test/photos.mjs`): the board with each of the nine speaking, and the check finds that machine's own picture, loaded, in the large bubble. Every word of a spoken line inside its bubble, and the face clear of the small line: `findCut` sees neither today. `copycat` and `longest` at 1366 and 1920. Proven once with 9rem of padding.
- **Nothing fetched again:** the board half of `peeks` gets a table with machines and a line from each, and fails when any picture is asked for again. Proven once by taking `BOT_ART` out of `KEPT`.
- **Whole game:** `play.mjs machines` still counts one sound for each line of a machine, and each is the speaker's own clip, as played: with clips in place, a machine whose noise is missing fails it.
- **By eye:** all nine at true size on the board, next to the cast. **By ear:** Briggsy hears two in a real round, where the others still pop, before the other seven are made. The faces don't wait for that.

## Considered and not built
- The face in the phone's "What everyone said", in the lobby or behind the airlock's glass. Each is its own look change; ask him after he has seen the board.
- Two or three noises for each machine. One has to be learned first.
