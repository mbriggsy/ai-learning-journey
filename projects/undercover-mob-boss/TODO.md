# TODO: Undercover Mob Boss

## START HERE
**Get the AI-gangster version to Briggsy, then stop until he has played it.** It lets two people play a full table. It is built and examined on the side branch `claude/big-bets-resume-c3ai8h`; its `docs/v3/ai-players/HANDOFF.md` says where it stands.

1. **Preview link:** needs Briggsy's yes to use the Cloudflare login for a second worker, `undercover-mob-boss-gangsters`. On his yes, the cloud session deploys it (a commit with `[preview]` in its message): https://claude.ai/code/session_015ciZWZ5Zqcea22aJWQSVpt
2. **Before it merges to main:** a whole-file review of the branch, with an adversary and every finding verified (its exam ran, but no whole-file review is on record), then `/distill` with the list below. Nothing merges without his yes: main is the live game.
3. **Voices stay parked** until he has played the text version.

**Check at start:**
- Is the live game up? `node scripts/check-live.mjs` ends with ALL GOOD.
- Is the short link back? `curl -s https://undercover-mob-boss.vercel.app/host` names script files; one of them must contain `briggsy007.workers.dev`, not `partykit.dev`. Vercel hit its daily build limit at about 11 PM on 2026-12-28. If the limit has lifted and the page is still old, any push to main rebuilds it.
- Did the build-main-only setting take (`git.deploymentEnabled` in four `vercel.json` files)? `gh api "repos/mbriggsy/ai-learning-journey/deployments?per_page=20" -q '.[].environment'` should show no new Preview rows from branches that have it.

## Distill candidates
- A finished game died with its host and nobody knew for two months: hosted PartyKit shut down 2026-10-23, found 2026-12-28 when Briggsy opened the game. Anything live on someone else's platform needs a look now and then.
- Playwright's `isVisible({ timeout })` looks once and ignores the timeout; use `waitFor`. One browser test here had been a coin toss because of it.
- `@cloudflare/workers-types` redefines `Element` and breaks page code: the worker gets its own tsconfig.

## Deferred (reopen when inspired)
- Ambient music: amazeballs or nothing
- Sound effects and haptics
- Veto drama screen
- App icon: `public/assets/icon-512.png` is a placeholder black square
- Gazette share or screenshot: needs a better screenshot library, and a compact mode for very long games
- Card art: some corrupt cards have transparent areas that show different background tones
- Narrator variety: the code picks from several lines per moment; it needs more recorded lines
- Wish list: live AI narrator, moving city map, AR mode, tournaments, voice commands, The Speakeasy, live streams

## Landmines
The standing ones are in `CLAUDE.md`. Also:
- **Browser tests:** iPhone-browser (WebKit) runs have known timing failures. On 2026-12-28 only Chrome was run: 125 tests, all passing once the coin-toss test was fixed.
- **`playwright install` hung on this laptop** under Node 26 with Playwright 1.58: the old browser build downloads and never finishes. Point a throwaway config's `launchOptions.executablePath` at the newer headless shell already in `%LOCALAPPDATA%/ms-playwright`.

## Regenerate narrator and art
```bash
pnpm run generate-narrator --trigger nomination --force   # every variant for a moment
pnpm run generate-narrator --only nomination-2 --force    # one variant
pnpm run generate-assets --only <asset-id> --force
```

## Trailer
```bash
cd videos/trailer
pnpm run studio           # preview in the browser ("Trailer" composition)
pnpm run render           # writes out/trailer-landscape.mp4
```
