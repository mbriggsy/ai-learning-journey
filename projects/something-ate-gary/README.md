# Something Ate Gary

![Something Ate Gary: a bargain-bin space station crew all pointing at each other, one of them a blob in Gary's wig](docs/big-bets/art/poster.jpg)

**Status: a rough version you can play, waiting for its first real game night.** The rules, the rooms and the screens work with practice players. Nobody has tried it on a real phone or TV yet. Every screen is painted. After the vote, the board plays last night as a short cartoon. A narrator talks, and an orchestra plays.

Something on a cheap space station ate Gary. Now it's wearing one of the crew.

A hidden-role party game for 3 to 10 people in one room, on a TV and their phones. A single night of secret moves and card swaps, five minutes of arguing, one vote. Your own card may have changed while you slept, so you might be lying without knowing it. Then the TV shows what really happened, as a cartoon.

It belongs to an old family of party games: secret sides, a night of quiet cheating, a vote. The name, words, art and cast are our own.

## Start it

You need a laptop on the home Wi-Fi with [Node](https://nodejs.org) 22.19 or newer and [pnpm](https://pnpm.io/installation). In this folder:

```
pnpm install
pnpm start
```

The first line is only needed once. The second prints two addresses: one to open on the laptop, one for the phones.

**Plug the laptop in and set sleep to Never for the evening** (on Windows: Settings, System, Power). Nobody touches it during a game, so it would doze off and take the TV with it. The TV page also asks the laptop to stay awake, but don't count on that alone.

1. **TV:** plug the laptop into the TV and open the `localhost` address in Chrome or Edge, full screen (F11). Press any key there once to let the sound in; the speaker in the corner sets how loud the music, the voice and the effects are, and the M key mutes them all. A TV's own web browser may be too old, but you can try: it needs the phone address with `/tv` on the end.
2. **Phones:** scan the code on the TV. They must be on the same Wi-Fi as the laptop.
3. The first person to join is the captain. Their phone starts the game. If it falls asleep for more than 20 seconds, the next person takes over until it wakes.
4. **Need a break?** The clock at the top of every phone is a button. Anyone can tap it to stop the clock for everybody, and anyone can start it again. You can still look and answer meanwhile.

The first time, Windows may ask if **workerd** (the game's server) can use the network. **Tick both private and public networks, then Allow**, or no phone will get in: Windows often marks home Wi-Fi as public. It can ask again after an update, or if you move the folder. Stop the game with Ctrl+C. Rounds are saved: start it again, and the TV and phones carry on where they were.

## Try it with one phone first (two minutes)

Do this before the family sits down.

1. Start the game, open the TV page, and scan the code with a real phone. Type a name. It should show up on the TV.
2. Open the phone address in two tabs on the laptop: one normal, one private. Type the four letters from the TV and join with two more names. You now have three players.
3. On the phone, tap **Start the round**. Tap the bar to see your card, and tap again to hide it. Then hold the bar and let go: the card must vanish at once. Nothing should get selected, and no menu should pop up.
4. Tap **I have seen it** everywhere. At night, answer the question on the laptop tabs, but lock the real phone's screen for ten seconds. Unlock it: it should come back by itself, with the same card.
5. Finish the round. On the real phone, tap **Call the vote** twice, or you will wait five minutes. Then vote on all three. The TV should show the votes, then last night as a short cartoon (up to a minute), then who went out of the airlock, then who won. If nobody got two votes, it says so before the cartoon and skips the airlock.

## Too few people?

The captain can fill the empty chairs with computer players: tap **Add 4 computer players** in the lobby or after a round (the number is what it takes to make five; after that it says **Add a computer player**). They are the station's machines, from a tired coffee machine to a smoke alarm that panics. They get a card like everybody else, and they talk, lie and vote. What they say goes up on the TV. To answer them, tap **Say what I was** or **Say who I suspect** on your phone; it doesn't have to be true. They cost nothing, and one person can play a whole round with them. When the chairs run out, the newest machine gives up its seat to the next person who joins.

## Try it alone

With the game running, open a second terminal here and run `pnpm solo`. One page opens with the TV and four phones side by side, and each one is its own player. `pnpm solo 3` gives three. At night you have 45 seconds for all of them, and a seat you miss gets a random answer, so tap any phone's clock to pause and take your time. In a round with the Copycat there are two questions, and the first is over after 20 seconds: stop the clock there too. To play only such rounds, start the game with `GARY_CARD=copycat` in front (`$env:GARY_CARD='copycat'; pnpm start` in PowerShell).

## If something is wrong

- **Phones can't open the page.** Check they are on the same Wi-Fi (not the guest one, and not mobile data), and that Windows Firewall allows **workerd** on both private and public networks.
- **Still nothing.** The game may have picked the wrong network. Find the laptop's Wi-Fi address (on Windows, type `ipconfig`) and give it: `pnpm start 192.168.1.20`
- **"Port 8787 is busy."** The game is already open in another window. Close that one, or use another port: `pnpm start 8788`
- **The TV page was closed.** Open the TV address again with the room's letters on the end: `/tv?room=XXXX`. The letters are in the corner of every phone.
- **A player has a new phone, or lost their seat.** They join again under another name and are in from the next round. The captain can remove the old name between rounds.

## Checks

`pnpm test` runs the rules and secrecy tests. `pnpm play` plays whole games at every table size against the real server, and pulls the plug in the middle of a night. `pnpm photos` takes a picture of every screen. The last two need Playwright's browser: `pnpm exec playwright install chromium`.

## More

- [docs/rules.md](docs/rules.md): the rules, in our words
- [CLAUDE.md](CLAUDE.md): the ground rules for building it
- [TODO.md](TODO.md): what's next
- [docs/big-bets/](docs/big-bets/): the research and briefs this started from (December 28, 2026)
