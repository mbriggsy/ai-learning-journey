# Plan 001: a rough game we can really play

Origin: `TODO.md` items 1 and 2, and `docs/big-bets/01-the-game.md`. Where they differ from `CLAUDE.md`, `CLAUDE.md` wins.

## What we get
Three to ten people play full rounds on the real TV with their real phones: join, secret card, the night, the talk timer, the vote, who won, what happened, play again. One command on a laptop starts it. Plain screens, art we already have.

**Not in this plan:** the cartoon ending (only a plain numbered list of the night, because `CLAUDE.md` rule 3 needs it), narrator or sound, AI players, new or paid art, accounts, putting it online, stats, more roles.

## How we know it works
1. Practice phones play whole games against the running server at every table size, 3 to 10, with no stuck round.
2. A leak test reads every message sent to every screen and finds nothing that seat may not know. The same test proves each phone did get its own secret (BURNED insight 027).
3. A second rules engine, written only from `docs/rules.md`, agrees with ours on 100,000 random games per table size.
4. The game deals only mixes where the crew win 40% to 60% of practice games. A size where nothing passes gets its single closest mix, named as an exception in `sim/RESULTS.md` and the final report.
5. Someone looks at every screen at TV size and at iPhone size.

**What these checks can't show:** whether it's fun, and how it behaves on a real iPhone, a real TV, home Wi-Fi or Windows. Everything here runs on Linux with pretend phones. So the README gives Briggsy a two-minute check with one real phone before the family sits down.

## The rules
They live in `docs/rules.md`, in our own words, and nowhere else. The builder reads that file whole. `src/game/engine.ts`, already drafted, does what it says.

Three calls made here:
- **Everyone acts at once.** No card's choice depends on an earlier card's result, so all players choose at the same moment and the server works out the results in the fixed order. That keeps the night short, and nobody can hear whose turn it is.
- **"Card" is the word for what gets swapped.** Two words for one thing would make the swaps harder to follow.
- **Eight cards for now:** the seven cast members in `CLAUDE.md` plus Regular Crew. A mix holds one to three Monsters and up to four Regular Crew (five at ten players). Every other card comes once at most.

**Briggsy's calls, with the default we build on** (listed again in the final report; none holds up the build):
- The monster card is called **the Monster**. "The Thing" is a famous film about this very idea.
- The other card names, the one-line goals and the harmless night questions are drafts.
- Until the psychic is redrawn, her card shows an eye drawn in code, not the key art. Regular Crew gets a plain jumpsuit badge.
- Everyone acts at once at night, instead of one card at a time.

## The round
The server holds one phase at a time. Every phase has an end time, so nobody can stall the game.

| Phase | Ends when | Time limit |
|---|---|---|
| `lobby` | the captain starts it, with 3 to 10 connected | none |
| `deal` (see your card) | everyone connected tapped Ready, and at least 6 s passed | 40 s |
| `night` (everyone chooses) | every seat locked in, and at least 12 s passed | 45 s, then random picks for the rest |
| `dawn` (what you learned) | everyone connected tapped Got it, and at least 8 s passed | 45 s |
| `talk` | the timer ends, or the captain calls the vote | 3, 5 or 7 min, set by the captain; 5 to start |
| `vote` | every seat voted, and at least 5 s passed | 60 s; no vote counts as no vote |
| `result` | the captain taps Next round, which goes straight to `deal` with everyone who is connected, played the last round, or was here waiting for the next one (gone for 5 minutes at most; for someone who waited, that counts from the result), or Back to lobby. With fewer than 3 connected, Next round is off and says why | none |

**Since 2026-12-31 there is no `dawn`:** the night goes straight to the talk, and what this page says about `dawn` happens there (plan 003).

- **Phases wait for sleeping phones.** In `night` and `vote`, a phone that was here at any time in the phase before gets the whole clock, so the time on the TV is the truth. One that was already gone gets 20 s. `deal` and `dawn` wait 20 s for a dropped phone. If nobody at all has acted, a phase runs to its limit. The TV says "Wake your phones" in the last 10 s of the talk and all through the vote.
- **If the laptop slept or the server was down** and the clock ran out meanwhile, everyone gets a fresh one, once per phase.
- **An answer ticked but not locked** is sent by the phone in the last second.
- **The captain** is the first connected player in join order, and during a round always someone in that round. A captain whose phone drops keeps the job for 20 s, then it passes on, and comes back when they do. The captain starts rounds, sets the talk time, calls the vote, and removes a player in the lobby or on the result screen.
- **In a round or not.** The players in a round are fixed when it starts. Someone who joins later waits, watches the TV, and is dealt in next round. A player who drops out keeps their seat and card.
- An 11th person is told the station is full.

## What each screen may know
The server builds every message by picking fields one at a time. Nothing copies the state and removes things from it.

**The TV, and every phone:** room code, phase, end time, server clock, talk length, players in join order (id, name, badge, connected, in this round), who the captain is, the mix as a count per card (public once a round starts).
- **Never** who has finished, or how many have, in `deal`, `night`, `dawn` or `vote`. The order people finish in is a clue.
- At `result` only: each player's dealt card and final card, the vats, the night's events, every vote, who went out, who won.

**One phone, also:** its own seat, its own dealt card, the choice it has to make, its own choice once locked, and from `dawn` on what it learned. At `vote`, its own vote.
- Never another player's card, except as part of what it learned.
- What it learned is built for that seat only, from this table. Known events hold cards their own player must not see, so passing one through whole is a leak. Anything not listed is dropped.

| Event | Who gets it | Fields sent |
|---|---|---|
| `monsters-meet` | each seat in `seats` | the other Monsters' seats |
| `monster-looks` | `seat` | `vat`, `saw` |
| `superfan-sees` | `seat` | `monsters` (may be empty) |
| `psychic-player` | `seat` | `target`, `saw` |
| `psychic-vats` | `seat` | `vats`, `saw` |
| `thief-steals` | `seat` | `target`, `got`; not that anyone else moved it |
| `tech-swaps` | `seat` | `targets`; **never `cards`** |
| `chief-swaps` | `seat` | `vat`; **never `got`** |
| `guard-checks` | `seat` | `saw` |

The player who was robbed or swapped is told nothing.

**Nothing is sent when a player acts in secret, except to that phone.** Everyone else hears from the server only when the phase changes, or someone joins, leaves or reconnects. Messages carry no counter that moves on a secret action.

**The phone itself must not tell.** Someone on the same couch can see it.
- `deal`, `night`, `dawn` and `vote` use one layout for every card: same colors, brightness, sizes and button places.
- **One night picker for all.** Every phone always shows all the other players and all three vats. The question itself ("Swap your card with a vat") is hidden until a finger holds it, like the card. The server sends each phone a question: its words and which picks count as an answer (one player, two players, one vat, two vats; the Psychic's allows one player or two vats).
- **Everyone taps.** Cards with nothing to choose get a harmless question of the same shape, picked from the shapes that cards in this round could really cause ("Which vat looks the least cursed?"). The server keeps that pick apart and hands the engine `{kind: 'none'}`, because the engine refuses anything else for those cards.
- Secrets show while a finger holds the panel down, and hide again on release. (Since 2026-12-31 a quick tap also opens one for 15 seconds, and anyone can pause: plan 002.) It works the same in `deal`, `night`, `dawn`, and under "What I know" in `talk` and `vote`.
- No sound or buzz from a phone, ever.

## Making the swaps clear
Losing track of the swaps is this game's known weak spot. So:
- At `dawn` every phone says three things, in the same places: "You were dealt X", "In the night you learned Y", and what they may know about the card they hold now. (Since 2026-12-31 that is the same doubt for everyone but the Night Guard: plan 002, part 4.)
- "What I know" repeats that all through the talk.
- At `result` the TV shows each player's card then and now side by side, with "SWAPPED" in words, and the night as a numbered list, in order.

## The parts
Each unit names its check. Paths are inside this project.

### Unit 0. The project
`package.json`, lockfile, `tsconfig.json`, `vite.config.ts` (two pages: `index.html` and `tv.html`), `vitest.config.ts`, `wrangler.jsonc` (the room, plus the built pages served from `dist/`). Same tools and versions as `projects/burned`, only the ones used: react, react-dom, qrcode.react, partyserver, partysocket, vite, vitest, wrangler, typescript, ws, playwright. No `workspace` file, no palette step.
**Check:** `pnpm install`, `pnpm typecheck`, `pnpm test` and `pnpm build` run from a clean copy.

### Unit 1. Rules engine
`src/game/roles.ts`, `src/game/engine.ts` (drafted). Pure code: no clock, no network, no partyserver (BURNED insight 022).
**Check:** `test/engine.test.ts`, hand-worked nights including a swap on a swap and every line of "Who wins". Then `test/second-engine.ts`, written by a helper given `docs/rules.md` and a pasted list of the types, and told not to open `engine.ts`. Compared on 100,000 random games per table size once, and on 2,000 per size in the normal test run.

### Unit 2. Fair mixes
`sim/` plays practice games and writes `src/game/mixes.ts`.
1. Copy the practice-game program from December 28 into `sim/`: `onuw.hpp`, `run.cpp`, `test.cpp` and what they need, from `/tmp/claude-0/s/895253717815/scratchpad/big-bets/trial/`. It isn't in the repo yet, and that folder is temporary, so do this first. Rename things so the banned names in `CLAUDE.md` rule 1 don't appear.
2. It plays different rules from ours. Change two things, each with a hand-worked test: a lone Monster looks at one vat, and knows what it saw; and when no Monster is at the table and only the Superfan goes out, the crew win.
3. Prove it: have it write out 20,000 of its own games (deal, choices, votes), replay them through `engine.ts`, and require the same final cards and the same winner every time. No percentage counts before this passes.
4. Try every mix of our eight cards for each size, 3 to 10, within the counts under "The rules". One Monster is allowed. In this program the monster side learns which lies work; the crew always tell the truth.
5. A mix passes when the crew win 40% to 60%, both with trained bots and with sloppy ones. Then measure the passing mixes again on at least 50,000 fresh games each, and drop those that fail, because picking the best-looking results flatters them.
6. Keep up to six per size. Among those that pass, prefer rounds where a missing Monster is rarer, and fewer Regular Crew. Where nothing passes, keep the one closest mix and mark it as an exception.
   - Leave out mixes where the monster side is dealt more seats than the crew in over 20% of rounds: without that cap, 3 and 5 players got only three-Monster mixes, and the crew started outnumbered half the time.
7. The game picks one of the size's mixes at random each round, and not the same one twice in a row when there is a choice.
**Check:** `sim/RESULTS.md` holds the table and its limits in plain words: simple bots, not people. A test checks every mix's size and card counts.

### Unit 3. The round, as pure code
`src/game/round.ts`: the state of a room and one function that takes the state, an event, the time and a random source, and returns the new state. Events: join, connect, disconnect, remove, start, ready, choose, got-it, vote, call-vote, next, back-to-lobby, talk-length, tick.
- Every event that belongs to a phase carries the **phase number** it was meant for. The number goes up at each phase change, and an old number is ignored, so a late tap or timer can't touch the next phase (BURNED insight 005).
- `nextDeadline(state)` returns the one time the server must wake up: the earliest of the time limit, the minimum time if everyone is done, and the moment a dropped seat is excused.
- Ids and tokens come in from outside, so tests are repeatable.
**Check:** `test/round.test.ts`: each phase's end, each time limit, drop-outs in every phase, every phone asleep when the vote opens, a phone that acts for a past phase, captain changes, late joiners, a player removed.

### Unit 4. What each screen gets
`src/server/views.ts`: `publicView(state)` and `phoneView(state, playerId)`, built field by field as above. `src/server/messages.ts`: checks every message from a phone, limits its size, and rejects anything unknown.
**Check:** `test/views.test.ts`. For thousands of random rounds, in every phase, take two states that differ only in something a seat may not know (another player's card, a choice, who is ready) and require that seat's view and the TV's view to be exactly the same. Next to it, require each seat's view to hold its own secret. Every row of the event table gets its own test, with the "never" fields checked by name. Over many rounds, harmless and real questions must come in the same shapes.

### Unit 5. The server
`src/server/room.ts`: a partyserver room on Cloudflare's local runner, like BURNED, so it can go online later without a rewrite. It is thin: take a message, run `round.ts`, save, send views, set the alarm.
- **Save first, then send,** so a restart never forgets something a screen has shown.
- **Sleep mode is off** (`hibernate: false`), unlike BURNED. With it on, the room is unloaded after about ten quiet seconds and starts again while the phones are still connected, which looks like everyone left.
- **Who is connected comes from the live sockets.** The room pings each one every 10 s and drops any silent for 25 s, because a sleeping iPhone goes quiet without saying so.
- **One alarm slot per room.** Every change stores the earliest wake-up time in it. Nothing else sets it. There is no idle limit at all (BURNED insight 038).
- **After a real restart** `onStart` loads the state, marks as dropped every player with no live socket, from that moment, and sets the alarm again. The phones reconnect by themselves within seconds, inside the 20 s excuse time.
- **Rejoining needs the token** the phone was given, kept in `localStorage`. Typing a name never gives back a seat, because that would hand over a secret card. If someone loses their token (new phone, private tab), they join as a new player for the next round, and the captain can remove the old seat.
- A second tab with the same token takes over, and the older tab is told so and stops reconnecting.
- The room code is four letters, no vowels, so it can't spell anything. The TV page makes it, puts it in its own address (`/tv?room=XXXX`), and reuses it after a refresh. Phones go to `/?room=XXXX`, from the QR code or by typing the code.
- Names are unique in a room, trimmed, 1 to 12 characters. Refused with words, not silently.
- A phone can't create a room: only opening the TV page does. Refusals after connecting are sent as a message the phone shows; the server doesn't rely on closing the socket to say no (BURNED insight 023).
- `room.ts` exports only the room class and the default handler, or the runner crashes at boot (BURNED insight 022).
- The page and the sockets come from one address and port. No address check: this runs at home, and a mistake there would lock every phone out.
**Check:** `test/play.mjs` (Unit 8), written together with this unit and run before any screen exists.

### Unit 6. The screens
`index.html` (phone) and `tv.html` (TV), React, plain CSS. Art: crops of the pictures already made, saved small in `public/art/`.
- **TV:** a title and QR code in the lobby, with the address and code in words; one screen per phase; the result in three beats: the votes, the card of whoever went out, then who won and what happened.
- **Phone:** one screen per phase. Thumb-sized buttons, text at least 16 px.
- **The psychic and Regular Crew** get symbols drawn in code, as listed under Briggsy's calls. Don't show the key art's psychic on a card or full-screen on her own.
- **Never color alone:** Crew has a shield and the word CREW, Monster has teeth and the word MONSTER. Players have a number as well as a color.
- **Plain http on the home network:** no `crypto.randomUUID` and no wake lock there, because browsers allow both only on https or localhost. Use `crypto.getRandomValues`. Phones may dim during the talk. When one wakes up it reconnects by itself, because iPhones drop the socket without saying so.
- Heights: `100vh` first, then `100svh` (BURNED insight 006). Lists must scroll. Holding a finger down must not select text or open the iPhone's own menu (Mob Boss `base.css` line 48). Nothing important under the iPhone's bottom bar.
- If the connection is lost for good, say so and show a Reconnect button (BURNED insight 036).
- If the TV goes away mid-round, phones carry on. The TV can be reopened at the same address.
**Check:** `test/photos.mjs` uses the practice phones to drive a room into each phase and takes photos of every screen at 1920×1080, 1366×768, 390×844 and 320×568, looked at by a person or helper, not just saved. Names of 12 wide letters, and ten players.

### Unit 7. Starting it
`pnpm install` once, then `pnpm start`. `scripts/start.mjs` builds the pages, finds the laptop's Wi-Fi address, starts the server on port 8787 and prints two lines: what to open on the TV, and what phones will see.
- It skips virtual network cards (Docker, WSL, VPN). `GARY_IP=...` overrides it.
- The QR code (on the TV page, Unit 6) uses the Wi-Fi address even when the TV page is opened as `localhost`. The address goes to the server with `--var` (BURNED insight 024).
- If port 8787 is busy, it says so and how to pick another. It never kills someone else's program.
- Works on Windows, where Briggsy runs it: no shell scripts, no bash-only commands. The first start may raise a Windows Firewall question, and the README says to allow it on private networks.
**Check:** started from a clean copy here on Linux. Windows can't be tested here, so the final report says so.

### Unit 8. Whole games
`test/play.mjs`: real sockets against the running server. It is written with Unit 5 and grows here. Three to ten practice phones and a TV play several rounds at each size, with drop-outs, rejoins, a server restart in the middle of a night, and a TV refresh. Every message to every screen is kept and searched for things that screen may not know. Then one full game in real browser windows, driven by clicks.

### Unit 9. Hand it over
1. Review: `projects/skills/ultramode-code-review`, whole files, with one reviewer trying to find out a secret card from a phone or the TV. Every finding is checked against the code before it is fixed.
2. `README.md`: how to start it, the two-minute check with one real phone, what to do if phones can't connect. `TODO.md` START HERE and the root `README.md` line that says there is nothing to play yet.
3. Lessons worth keeping go in `docs/insights/`.
4. Push the side branch. Don't merge. Tell Briggsy how to start it, his calls listed above, what wasn't tested, and the part least sure to be fun. Then stop.

## Order
0, 1, then 3 (with 2 beside it), 4, 5 with `test/play.mjs`, 6 with `test/photos.mjs`, 7, 8, 9.

## Traps, and where each is handled
| Trap | From | Unit |
|---|---|---|
| Private details slip out through an event list | BURNED `projection.ts` notes | 4 |
| Rejoining by name hands over a role | BURNED `room.ts`, Mob Boss QA H5 | 5 |
| A message or counter that moves when someone acts in secret | brief, code reading | 3, 4 |
| A lit phone, a pause or a number of taps gives a role away | `CLAUDE.md` rule 2 | 3, 6 |
| An old timer ends the new phase | BURNED 005 | 3 |
| One alarm slot, overwritten | brief, code reading | 5 |
| A long talk counts as idle and closes the room | BURNED 038 | 5 |
| Closing a socket during connect isn't seen by the phone | BURNED 023 | 5 |
| Tests can't load partyserver in Node | BURNED 022 | 1, 3, 4 |
| "No leak" passes because nothing was sent | BURNED 027 | 4, 8 |
| A phone shows the new phase with the old secret | BURNED 017 | 6: one message carries the whole view |
| iPhone: height, scrolling, sockets that die asleep | Mob Boss notes, BURNED 006 | 6 |
| Browser features missing on plain http | brief | 6 |
| Endless reconnecting | BURNED 036 | 6 |

## Small things readers raised, not folded in
- Units 5 and 6 are long lists; take them bullet by bullet.
- The numbered list of the night is the first step of `TODO.md` item 3, brought forward.
- Node test sockets send no page address. Nothing checks one, so that is fine.
- Where the traps table says "brief", the source is a reading of BURNED's `room.ts` and `projection.ts`, not a written lesson.
