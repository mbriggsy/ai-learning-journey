# AI players for Mob Boss: where it stands

**What it is:** [SPEC.md](SPEC.md), with the pass marks and the measured results. The original ask is in [brief.md](brief.md).

**Done (December 28, 2026):** the text-only version. The brain, the voice, the room, the TV and the phones are built, joined and played through: 10 full games in real browsers, at 5, 6, 7 and 10 seats. All tests pass, and no test file from before this work was edited.

**Rules of the road**
- Branch `claude/big-bets-resume-c3ai8h`. Nothing merges to `main`, which deploys the live game, without Briggsy's yes. The v1 and v2 specs are not edited.
- He approved a separate preview online. **It isn't up:** PartyKit's hosted service shut down on October 23, 2026, which took the live game down too. Another session, "big-bets-werewolf", is moving the live game to partyserver on his own Cloudflare account, on `main`. Don't do that move here. When it lands: merge `main` into this branch, then point the preview at a separate worker with its own name.
- **Voices and paid services are parked** until he has played it. The casting is done: nine ElevenLabs voices picked, a reel sent to him, no verdict yet.
- Every push to GitHub also starts Vercel previews and counts against his daily limit. Push rarely.

**The exam is done** and its fixes are in: see SPEC.md.

**Next, in order**
1. Wait for the partyserver move, merge it, and re-run every test. This branch changed `src/server/room.ts`; keep both sides.
2. Put the preview on its own worker, and play one game at the real address.
3. Send him the link, say what is least likely to be fun, and stop.

**To play before then, from a laptop**, with the phones on the same Wi-Fi. In this folder, with the laptop's own address in place of `192.168.1.20`:

```bash
pnpm install
npx partykit dev                                          # first terminal
VITE_PARTYKIT_HOST=192.168.1.20:1999 npx vite --host      # second terminal
```

In PowerShell the second one is `$env:VITE_PARTYKIT_HOST="192.168.1.20:1999"; npx vite --host`.

Open `http://192.168.1.20:5173/host.html` on the TV or laptop, not `localhost`, or the QR code won't work on the phones. Tested by joining two phones and starting a game over a home-network address, in this container; not yet on his laptop.

**If voices come back**

| Gangster | Voice | id |
|---|---|---|
| Velvet | Rosie | `V1sMnmZsNBJuEOA7aVqB` |
| Brisket | Jacob L. | `HL5gV63zyFQqj0CXhajI` |
| Gauze | Nixie | `hgnWqggl2GuD6Xmc3ymR` |
| Canvas | Frank Sullivan | `bRlp5mUWs01wX4H4oW4X` |
| Ledger | Dr. Quibble (maybe too cartoony; alternate Kathleen Julie `DJpgP3rIDYoqtCH3IzV6`) | `RDSy0QN68yhrjuOgqzQ4` |
| Doily | Grandma Muffins (maybe too low) | `vFLqXa8bgbofGarf6fZh` |
| Jitney | Leonard | `CrnAdewtA3fMpomW673f` |
| Hearse | Julian (alternate James `xru6qZB94sJdkyqP12qN`) | `7p1Ofvcwsv7UBPoFNcpI` |
| Scoop | Genie (alternate Erby `n27L8GNoVt7SPUboEQb7`) | `BOJvo8WJ82GISb40oWi9` |

The live game would need its own ElevenLabs key on the server, a measured cost per game, and a change to the site's security policy.
