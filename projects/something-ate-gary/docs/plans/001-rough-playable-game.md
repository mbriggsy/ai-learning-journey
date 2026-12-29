# Plan 001: a rough game we can really play

Origin: `TODO.md` items 1 and 2, and `docs/big-bets/01-the-game.md`. Where they differ from `CLAUDE.md`, `CLAUDE.md` wins.

## What we get
Three to ten people play full rounds on the real TV with their real phones: join, secret card, the night, the talk timer, the vote, who won, what happened, play again. One command on a laptop starts it. Plain screens, art we already have.

**Not in this plan:** a cartoon ending, narrator or sound, AI players, new or paid art, accounts, putting it online, stats, more roles.

## How we know it works
1. Practice phones play whole games against the running server at every table size, 3 to 10, with no stuck round.
2. A leak test reads every message sent to every screen and finds nothing that seat may not know. The same test proves each phone did get its own secret (BURNED insight 027).
3. A second rules engine, written only from `docs/rules.md`, agrees with ours on 100,000 random games per table size.
4. Every mix the game can deal gives the crew 40% to 60% of wins in practice games.
5. Someone looks at every screen at TV size and at iPhone size.

What it can't show: whether it's fun. Only Briggsy's table can.

## The rules
They live in `docs/rules.md`, in our own words, and nowhere else. The builder reads that file whole. `src/game/engine.ts`, already drafted, does what it says.

Three calls made here:
- **Everyone acts at once.** No card's choice depends on an earlier card's result, so all players choose at the same moment and the server works out the results in the fixed order. That keeps the night short, and nobody can hear whose turn it is.
- **"Card" is the word for what gets swapped.** Two words for one thing would make the swaps harder to follow.
- **Eight cards for now:** the seven cast members in `CLAUDE.md` plus Regular Crew. A mix may hold two or three Things, and two of the Psychic or the Night Guard. The rest come once at most, except Regular Crew.

## The round
The server holds one phase at a time. Every phase has an end time, so nobody can stall the game.

| Phase | Ends when | Time limit |
|---|---|---|
| `lobby` | the captain starts it, with 3 to 10 connected | none |
| `deal` (see your card) | everyone tapped Ready, and at least 6 s passed | 40 s |
| `night` (everyone chooses) | everyone locked in, and at least 12 s passed | 45 s, then random picks for the rest |
| `dawn` (what you learned) | everyone tapped Got it, and at least 8 s passed | 45 s |
| `talk` | the timer ends, or more than half of the players tap "Vote now" | 3, 5 or 7 min, set by the captain; 5 to start |
| `vote` | everyone voted, and at least 5 s passed | 45 s; no vote counts as no vote |
| `result` | the captain taps Next round | none |

- **The captain** is the first connected player in join order, worked out fresh each time, so losing a phone never strands the table. The captain starts rounds, sets the talk time, removes a player in the lobby or on the result screen, and can call the vote early.
- **In a round or not.** The players in a round are fixed when it starts. Someone who joins later waits, watches the TV, and is dealt in next round. A player in the round who drops out keeps their seat and card; the time limits cover for them.
- "Everyone" means players in the round who are connected. A dropped phone never holds up a phase.

## What each screen may know
The server builds every message by picking fields one at a time. Nothing copies the state and removes things from it.

**The TV, and every phone:** room code, phase, end time, server clock, talk length, players in join order (id, name, badge, connected, in this round), who the captain is, the mix as a count per card (public once a round starts), how many tapped "Vote now" during talk.
- **Never** who has finished, or how many have, in `deal`, `night`, `dawn` or `vote`. The order people finish in is a clue.
- At `result` only: each player's dealt card and final card, the vats, the night's events, every vote, who went out, who won.

**One phone, also:** its own seat, its own dealt card, the choice it has to make, its own choice once locked, and from `dawn` on what it learned. At `vote`, its own vote.
- Never another player's card, except as part of what it learned.
- What it learned is built from the night's events, for that seat only, by a list of known event types. An unknown type is dropped.

**Nothing is sent when a player acts in secret, except to that phone.** Everyone else hears from the server only when the phase changes, someone joins, leaves or reconnects, or the "Vote now" count moves. Messages carry no counter that moves on a secret action.

**The phone itself must not tell.**
- `deal`, `night`, `dawn` and `vote` use one layout for every card: same colors, brightness, sizes and button places.
- **Everyone taps at night.** Cards with nothing to choose get a harmless question with the same picker ("Pick someone you'd trust with your sandwich"). Whether it asks for one pick or two is random, so the number of taps says nothing.
- `deal` and `dawn` show the secret only while a finger holds the card down, and it hides again on release. Holding also works later, in `talk`, under "What I know".
- No sound or buzz from a phone, ever.

## Making the swaps clear
Losing track of the swaps is this game's known weak spot. So:
- At `dawn` every phone says three things, in the same places: "You were dealt X", "In the night you learned Y", and "Your card may have moved" with the cards in this round that could have moved it. For a player who knows more, such as a Brain Thief who took a card, the third line says so: "You took X. Someone may have moved it since."
- "What I know" repeats that all through the talk.
- At `result` the TV shows each player's card then and now side by side, with "SWAPPED" in words, and the night as a numbered list, in order.

## The parts
Each unit names its check. Paths are inside this project.

### Unit 1. Rules engine
`src/game/roles.ts`, `src/game/engine.ts` (drafted). Pure code: no clock, no network, no partyserver (BURNED insight 022).
**Check:** `test/engine.test.ts`, hand-worked nights including a swap on a swap and every line of "Who wins". Then `test/second-engine.ts`, written by a helper who sees only `docs/rules.md` and the type definitions, compared on 100,000 random games per table size.

### Unit 2. Fair mixes
`sim/` plays practice games and writes `src/game/mixes.ts`: four to six mixes for each table size, or fewer if fewer pass.
1. Start from the practice-game program from December 28 (C++, 7 small files, copied into `sim/`). In it, both sides learn to lie by playing each other.
2. Limit it to our eight cards and the counts above. Prefer at most three Regular Crew, and always put at least two Things in the mix.
3. Keep a mix when the crew win 40% to 60% of games after both sides have learned, and also when the players are clumsier. For three and four players, also prefer mixes where a round with no Thing at the table is rarer.
4. Check the kept mixes by dealing and judging them with our own `engine.ts`.
5. The game picks one of the size's mixes at random each round, and not the same one twice in a row when there is a choice.
**Check:** the results table is saved in `sim/RESULTS.md` with the limits said plainly: simple bots, not people. A test checks every mix's size and card counts.
**If too few mixes pass at some size:** keep the closest ones and say so in `RESULTS.md` and the final report. Don't widen the range quietly.

### Unit 3. The round, as pure code
`src/game/round.ts`: the state of a room and one function that takes the state, an event and the time, and returns the new state. Events: join, rejoin, connect, disconnect, remove, start, ready, choose, got-it, vote-now, vote, call-vote, next, talk-length, tick.
- Every event that belongs to a phase carries the **phase number** it was meant for. The number goes up at each phase change, and an old number is ignored, so a late tap or timer can't touch the next phase (BURNED insight 005).
- `nextDeadline(state)` returns the one time the server must wake up: the earlier of the time limit and, if everyone is done, the minimum time.
- Ids and tokens come in from outside, so tests are repeatable.
**Check:** `test/round.test.ts`: each phase's end, each time limit, drop-outs in every phase, a phone that acts for a past phase, captain changes, late joiners, a player removed.

### Unit 4. What each screen gets
`src/server/views.ts`: `publicView(state)` and `phoneView(state, playerId)`, built field by field as above. `src/server/messages.ts`: checks every message from a phone, limits its size, and rejects anything unknown.
**Check:** `test/views.test.ts`. For thousands of random rounds, in every phase, take two states that differ only in something a seat may not know (another player's card, a choice, who is ready) and require that seat's view and the TV's view to be exactly the same. Next to it, require each seat's view to hold its own secret. The night question a passive card gets must not differ in shape from a real one.

### Unit 5. The server
`src/server/room.ts`: a partyserver room on Cloudflare's local runner, like BURNED, so it can go online later without a rewrite. It is thin: take a message, run `round.ts`, save, send views, set the alarm.
- **Save first, then send,** so a restart never forgets something a screen has shown.
- **One alarm slot per room.** Every change stores the earliest of all wake-up times in it. Nothing else sets it. A room nobody has connected to for 12 hours deletes itself; a room with a phone or TV connected never does, however long they talk (BURNED insight 038).
- **After a restart** `onStart` loads the state, treats everyone as disconnected until they reconnect, and sets the alarm again.
- **Rejoining needs the token** the phone was given, kept in `localStorage`. Typing a name never gives back a seat, because that would hand over a secret card. If someone loses their token (new phone, private tab), they join as a new player for the next round, and the captain can remove the old seat.
- A second tab with the same token takes over, and the older tab is told so and stops reconnecting.
- Names are unique in a room, trimmed, 1 to 12 characters. Refused with words, not silently.
- A phone can't create a room: only opening the TV page does. Refusals after connecting are sent as a message the phone shows; the server doesn't rely on closing the socket to say no (BURNED insight 023).
- `room.ts` exports only the room class and the default handler, or the runner crashes at boot (BURNED insight 022).
- The page and the sockets come from one address and port. Sockets are accepted only when the page's address matches the server's.

### Unit 6. The screens
`index.html` (phone) and `tv.html` (TV), React, plain CSS. Art: crops of the pictures already made, saved small in `public/art/`.
- **TV:** a title and QR code in the lobby, with the address and code in words; one screen per phase; the result in three beats: the votes, the card of whoever went out, then who won and what happened.
- **Phone:** one screen per phase. Thumb-sized buttons, text at least 16 px.
- **The psychic isn't shown as the fortune-teller** from the key art, because `CLAUDE.md` says to redraw her. Use the crystal ball alone. Regular Crew has no character yet, so it gets a plain jumpsuit badge drawn in code.
- **Never color alone:** Crew has a shield and the word CREW, Monster has teeth and the word MONSTER. Players have a number as well as a color.
- **Plain http on the home network:** no `crypto.randomUUID` and no wake lock there, because browsers allow both only on https or localhost. Use `crypto.getRandomValues`. Phones may dim during the talk. When one wakes up it reconnects by itself, because iPhones drop the socket without saying so.
- Heights: `100vh` first, then `100svh` (BURNED insight 006). Lists must scroll. Nothing important under the iPhone's bottom bar.
- If the connection is lost for good, say so and show a Reconnect button (BURNED insight 036).
- If the TV goes away mid-round, phones carry on. The TV can be reopened at the same address.
**Check:** photos of every screen at 1920×1080, 1366×768, 390×844 and 320×568, looked at by a person or helper, not just saved. Names of 12 wide letters, and ten players.

### Unit 7. Starting it
`pnpm install` once, then `pnpm start`. `scripts/start.mjs` builds the pages, finds the laptop's Wi-Fi address, starts the server on port 8787 and prints two lines: what to open on the TV, and what phones will see.
- It skips virtual network cards (Docker, WSL, VPN). `GARY_IP=...` overrides it.
- The QR code uses the Wi-Fi address even when the TV page is opened as `localhost`. The address goes to the server with `--var` (BURNED insight 024).
- If port 8787 is busy, it says so and how to pick another. It never kills someone else's program.
- Works on Windows, where Briggsy runs it: no shell scripts, no bash-only commands. The first start may raise a Windows Firewall question, and the README says to allow it on private networks.
**Check:** started from a clean copy here on Linux. Windows can't be tested here, so the final report says so.

### Unit 8. Whole games
`test/play.mjs`: real sockets against the running server. Three to ten practice phones and a TV play several rounds at each size, with drop-outs, rejoins, a server restart in the middle of a night, and a TV refresh. Every message to every screen is kept and searched for things that screen may not know. Then one full game in real browser windows.

## Order
1, then 2 and 3 together, 4, 5, 7, 6, 8. Then the review.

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
None yet.
