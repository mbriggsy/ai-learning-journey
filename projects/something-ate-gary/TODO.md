# TODO: Something Ate Gary

## START HERE
**What's next is in this file on `main`,** which is newer than this copy: Briggsy is playing, and his notes get built here as he gives them. This copy keeps what was built, what was checked, and his open calls.

**Built** (plan: `docs/plans/001-rough-playable-game.md`): 3 to 10 players, a room on the TV, joining by phone, secret cards, one night, the talk, the vote, the result, next round. Eleven kinds of card, dealt only in mixes that came out near even with practice players (`sim/RESULTS.md`).

**Checked on Linux and on Briggsy's Windows laptop, with practice phones only:**
- `pnpm test`: the rules against a second engine written blind, what each screen may know, and that only the Night Guard is told what card they hold now.
- `pnpm play`: whole games at every size, with drop-outs, sleeping phones, a TV refresh and the plug pulled in the middle of a night. Every message searched for leaks.
- `pnpm photos`: every screen at four sizes, looked at.
- A review with 32 findings, all fixed except the two listed below. Then a second review of those fixes: four more small problems, all fixed.

**Not checked:**
- A real iPhone or Android phone, and a real TV.
- Whether Windows Firewall lets another device in. The laptop has the rule for `C:/wt/gary`; another folder will ask again.
- Whether it is fun, and whether the bots' even odds hold for people. The practice crew never lie by mistake, so real tables probably lean toward the Monster side.

## Briggsy's calls
Built on these defaults. Each is easy to change.
- The monster card is called **the Monster**. "The Thing" is a famous film about this very idea.
- **The three newest cards' names** (plan 005): the Quitter (or the Lifer, the Short-Timer), the Safety Officer (or the Clinger, the Janitor), the Clone (or the Roommate, the Ex). A name is written once, in `CARD` in `src/game/roles.ts`; `docs/rules.md` and the cast list in `CLAUDE.md` follow by hand once he has picked.
- The other card names, the one-line goals and the harmless night questions are drafts.
- The Psychic shows an eye drawn in code until she is redrawn. Regular Crew gets a jumpsuit patch.
- Everyone acts at once at night, instead of one card at a time.

## Small things from the review, not done
- The votes appear all at once. Counting them in one by one would build tension; it fits better with the cartoon ending.
- A name spelled with look-alike letters from another alphabet still gets in. Their number is different, and the captain can remove them.

## Later
- **AI crew for the empty chairs** (`docs/big-bets/03-ai-crew.md`): wait to see what the Mob Boss AI players teach us.
- **Friends drawn as the crew** (`docs/big-bets/08-friends-as-crew.md`): keep photos and names out of this public repo.
