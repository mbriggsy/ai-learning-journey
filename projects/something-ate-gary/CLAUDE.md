# Something Ate Gary: ground rules

A hidden-role party game for the TV and phones, made for family game nights. Fun in the room is the only score that counts. No sales, store or company-party work unless Briggsy asks for it.

## The bar
**Could this screen be a frame from a hit adult cartoon?** Yes or no, for every screen. `docs/big-bets/art/key.jpg` sets the look. The look decides whether a game here gets finished: the shelved ones failed on looks, not code.

## Rules that don't bend
1. **Everything on screen is ours.** Never use the names "One Night" or "Ultimate Werewolf", the rulebook's wording, or anything from Rick and Morty: names, faces, catchphrases. Never name a real show or character in an image prompt.
2. **No leaks.** The server holds the truth and sends each screen only what that seat may know, field by field. A lit phone, a pause, a sound or a tap can give a role away too, so every phone does something at every step of the night.
3. **Your card may have changed, and the game must make that clear.** Losing track of the swaps is the known weak spot of this kind of game.
4. **Never color alone.** Sides, roles and states also need a shape, icon or word.
5. **Real faces and family names never go in this repo.** It is public.
6. **Paid art, voices and services need a spending limit from Briggsy first.**

## The cast
Twelve, all painted: the Monster (the thing that ate Gary), the Superfan (the intern), the Quitter, the Copycat (the station's cat), the Clone, the Psychic, the Brain Thief, the Swap Tech, the Chief, the Night Guard, the Safety Officer and the Regular Crew member. Briggsy settled the names of the Quitter, the Safety Officer and the Clone on 2026-12-31; "the Copycat" is our working name. The names on screen are written once, in `CARD` in `src/game/roles.ts`. The narrator's three Superfan lines in `src/client/lines.ts` are recorded speech and name the card too.

## What to reuse (read it, don't change it)
- `projects/burned/src/server/room.ts` and `projection.ts`: rooms, rejoining, and who may see what. This is the base, because it saves the game through a server restart.
- `projects/undercover-mob-boss/src/client/audio`, `views/vote.ts`, `views/role-reveal.ts`, `host/gazette`: narrator, vote, role reveal, end-of-game recap.

Copy code we wrote, never Mob Boss's rules text or art, or Burned's art: they come with other people's licenses and characters.
