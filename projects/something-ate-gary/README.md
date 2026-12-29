# Something Ate Gary

![Something Ate Gary: a bargain-bin space station crew all pointing at each other, one of them a blob in Gary's wig](docs/big-bets/art/poster.jpg)

**Status: a rough version you can play.** The rules, the rooms and the screens work. The cartoon ending, the voices and most of the art are still to come.

Something on a cheap space station ate Gary. Now it's wearing one of the crew.

A hidden-role party game for 3 to 10 people in one room, on a TV and their phones. One night of secret moves and card swaps, five minutes of arguing, one vote. Your own card may have changed while you slept, so you might be lying without knowing it. Then the TV shows what really happened. (One day, as a cartoon.)

The rules follow the one-night werewolf style of game. The name, words, art and cast are our own.

## Start it

You need a laptop on the home Wi-Fi with [Node](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io/installation). In this folder:

```
pnpm install
pnpm start
```

The first line is only needed once. The second prints two addresses: one for the TV, one for the phones.

1. **TV:** plug the laptop into the TV and open the TV address in Chrome or Edge, full screen (F11). A TV's own web browser may be too old.
2. **Phones:** scan the code on the TV. They must be on the same Wi-Fi as the laptop.
3. The first person to join is the captain. Their phone starts the game.

The first time, Windows may ask if **workerd** (the game's server) can use the network. **Tick both private and public networks, then Allow**, or no phone will get in: Windows often marks home Wi-Fi as public. It can ask again after an update, or if you move the folder. Stop the game with Ctrl+C. Rounds are saved: start it again, and the TV and phones carry on where they were.

## Try it with one phone first (two minutes)

Do this before the family sits down.

1. Start the game, open the TV page, and scan the code with a real phone. Type a name. It should show up on the TV.
2. Open the phone address in two tabs on the laptop: one normal, one private. Type the four letters from the TV and join with two more names. You now have three players.
3. On the phone, tap **Start the round**. Hold the bar to see your card, and let go: the card must vanish at once. Nothing should get selected, and no menu should pop up.
4. Tap **I have seen it** everywhere. At night, answer the question on the laptop tabs, but lock the real phone's screen for ten seconds. Unlock it: it should come back by itself, with the same card.
5. Finish the round. The TV should show the votes, who went out, then who won.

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
