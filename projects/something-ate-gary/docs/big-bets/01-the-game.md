# Build the game: SOMETHING ATE GARY

## The goal
A finished hidden-role party game for 3 to 10 people in one room, on a TV and their phones. One night of secret actions and card swaps, three spare cards in the middle, five minutes of talk, one vote. It is for the owner's game nights, and to be the first of their party games that could be sold. The gain: BURNED and Mob Boss can't be sold cleanly; this one should be, and strangers should ask to play again.

## How it is measured
With real groups who have never played: do they finish without help and ask for another? Two bars hold throughout: every screen could be a frame from a hit adult cartoon, and nothing on a phone or the TV hints at who did what in the night. Write down the pass marks and the number of groups before anyone plays. Made-up games and bots find bugs; they are never a score to reach.

## Tests the workers can't see
A separate checker keeps these and tells the builders only pass or fail:
- A second rules engine, written from the rules alone by an agent who hasn't seen the first. They must agree on 100,000 simulated games at each table size, 3 to 10.
- A search for leaks: everything sent to each phone and the TV, plus timing, sound and brightness.
- New groups' sessions.

## What to beat
- Old version: BURNED, for finish.
- Best rival: the One Night Ultimate Werewolf box, whose app only narrates. Its complaints: quiet players get lost, and newcomers don't grasp the swaps.
- Also netgames.io and Wolftown.

## Where it lives
New folder: `projects/something-ate-gary`. Read, but don't change:
- `projects/burned/src/server/room.ts` (1,488 lines: rooms, rejoining) and `projection.ts` beside it (284 lines: who sees what).
- `projects/undercover-mob-boss/src/client/audio` (narrator), `src/client/views/vote.ts` and `role-reveal.ts`.

Work on a separate branch. Pushes to main that touch BURNED or Mob Boss redeploy live games, and Mob Boss's notes say its website redeploys on every push to main.

## Why it is built that way today
BURNED's server holds the truth and sends each screen only fields picked by hand, so a new secret stays hidden by default. Mob Boss records its narrator ahead of time, so games have no delay or cost.

## The hardest part
Secrecy beyond the data. A lit phone, a pause or a tap can give a role away. BURNED once leaked drawn cards through its event log, despite its rules. Next: making newcomers understand their card may have changed.

## What we already know
- Rules are free to reuse; names, wording and art are not. Avoid "One Night" and "Ultimate Werewolf" in the product. Lawyer check before any sale.
- BURNED's own spec forbids making money. Mob Boss is under a non-commercial license, so copy only general code the owner wrote, never its rules text or art.
- BURNED took about 194 hours, estimated from gaps between commits. About 12% of its code is close to reusable.
- BURNED ends a room after 15 minutes without a player action.
- Rival box: "over 1 million copies sold" (its own claim), best with 6 to 8.
- Three web searches found nothing else with this name. App stores and trademarks weren't checked. Searches read summaries, not full pages.
- The $300,000 studio cost is our estimate.
- The cast so far, by classic role: werewolf, the thing that ate Gary; minion, its superfan intern; seer, the psychic; robber, the brain thief; troublemaker, the swap-machine technician; drunk, the chief scientist; insomniac, the night guard. The plain villager has no character yet.

## What Claude needs from the owner
- A yes or no on the look. The key art that sets it is `art/key.jpg`, beside the briefs. The look has decided which games here got finished.
- Groups of new players.
- A Gemini or ElevenLabs key, through the secure form, never pasted in chat, and a spending limit.
- A yes before anything goes public or on sale.
