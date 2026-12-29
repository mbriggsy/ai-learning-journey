# AI players for Mob Boss: where it stands

**What it is:** [SPEC.md](SPEC.md), with the pass marks and the measured results. The original ask is in [brief.md](brief.md).

**Done (December 28, 2026):** the text-only version. The brain, the voice, the room, the TV and the phones are built, joined and played through: 10 full games in real browsers, at 5, 6, 7 and 10 seats. All tests pass, and no test file from before this work was edited.

**Play it:** https://undercover-mob-boss-gangsters.briggsy007.workers.dev/host on the TV; phones scan the code.

**Rules of the road**
- Branch `claude/big-bets-resume-c3ai8h`. Nothing merges to `main`, which deploys the live game, without Briggsy's yes. The v1 and v2 specs are not edited.
- The live game now runs on his own Cloudflare account, from `main`. That move is merged here. The preview is a separate worker, `undercover-mob-boss-gangsters` (`wrangler.gangsters.jsonc`), deployed by `.github/workflows/preview-mob-boss-gangsters.yml` for a commit with `[preview]` in its message. Never deploy this branch with plain `wrangler deploy`: that is the live game.
- **Voices and paid services are parked** until he has played it. The casting is done: nine ElevenLabs voices picked, a reel sent to him, no verdict yet.
- A push with `[preview]` replaces the running copy and ends any game being played on it, up to 5 minutes later. Never push one while the family is playing.

**The exam is done** and its fixes are in: see SPEC.md.

**Next, in order**
1. Stop until Briggsy has played it. What he says decides what changes.
2. Before a merge to `main` (his yes): a whole-file review of the branch, then `/distill`.

**To play from a laptop instead**, with the phones on the same Wi-Fi and the laptop's own address in place of `192.168.1.20`: `pnpm install`, then `pnpm run dev:server` in one terminal and `VITE_GAME_HOST=192.168.1.20:1999 npx vite --host` in another. Open `http://192.168.1.20:5173/host.html`, not `localhost`, or the QR code won't work on the phones.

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
