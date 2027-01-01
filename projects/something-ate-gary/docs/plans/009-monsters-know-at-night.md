# Monsters know each other right away - Plan

2027-01-01. Paths are relative to `projects/something-ate-gary/`. Code read at `997fc3831`. Read cold by three who didn't write it: against the code, as a cheat, and as the family. What they found is in here.

## What changes, and why

Briggsy, playing a Monster: "why can't I see that Toner got dealt his monster card until dawn. Why not right away, when I'm looking at my card and answering the fake question?"

The held card in the night tells it first, in the words the phone already uses from dawn on. Then it asks the harmless question. Dawn tells it again.

| Card in hand (dealt, or copied) | No Copycat on the list | Copycat on the list |
|---|---|---|
| Monster, others are too | `Toner was dealt a Monster too.` / `Toner and Bo were dealt Monsters too.` | `Toner started out as a Monster too.` / `Toner and Bo started out as Monsters too.` |
| Superfan | `Toner was dealt a Monster.` / `Toner, Bo and Di were dealt Monsters.` | `Toner started out as a Monster.` / `Toner and Bo started out as Monsters.` |
| Superfan, no Monster | `No player was dealt a Monster.` | the same |
| Clone | `Vic was dealt the other Clone.` | `Vic started out as a Clone too.` / `Vic and Di started out as Clones too.` |
| Clone, alone | `The other Clone was dealt to a vat.` | `No other player was dealt a Clone.` |

The only Monster, the Night Guard, every card with a real choice and every sleeper keep their sentences.

## Decisions

1. **Dawn's words, written once.** One function makes the sentence for the night and for dawn. "Was dealt" is the warning that the card may have moved; "tonight" (the first draft) lost it. Dawn's "The other Clone was in a vat" becomes "was dealt to a vat", so that it is right at both times.
2. **"Fake question:" instead of "Play along:"** where that stood alone (Monster, Superfan, Clone, Night Guard). Right after two names, "Play along: pick two players" reads like the Monsters' move, or like an order to help them.
3. **In a round with the Copycat it comes with question 2.** Before that nobody knows who was copied. `questionFor` is told that the Copycat is on the list: the acting deal it gets doesn't show it.
4. **Nothing else about the question moves:** the same `takes`, the same harmless questions, the same number of random draws.
5. **One type size for every phone at the table.** Three long names don't fit at today's size, and the box must not grow. If this phone's own sentence decided, small letters would mark the Monster side. So the table decides, from what everybody can see: the card list says how many names a card can be told, and the widest names at the table how much room they take (`questionSize` in `src/client/words.ts`: three sizes, a `W` or an `M` counts as two letters). Never by measuring (insight 013). Question 1 stays as it is, but for a hair less on the narrowest phone.
6. **The locked screen uses the box's size too,** at every height: today it shows the same words half again as big, and now there are names in them.
7. **The sign after locking** becomes "Your answer is in. Look sleepy. Look at your phone again at dawn." Still the same for everybody, and now true for everybody.
8. **The main board asks for quiet**, in every round alike: "No talking until dawn." From now on some players know something while others still choose. In the box game their eyes are shut.
9. **A round saved with the old words** keeps them, and they stay true. Nothing to convert.

## Steps

1. `src/game/questions.ts`: `metText()` and `questionFor(dealt, seat, { names, cat }, rng)`. Both calls in `src/game/round.ts`: at the deal the names come from `here`, at the end of `copy` from `round.seats`. `src/client/words.ts` uses `metText()` for the same three facts.
2. `src/client/phone.tsx` and `phone.css`: the size (5, 6) and the sign (7). `src/client/tv.tsx`: the line (8).
3. Tests:
   - `test/views.test.ts`: every sentence in the table, typed from it. New: with the same list and the same random numbers, moving a card this seat isn't told about changes nothing in its question, and moving a partner does. Plant a leak and see it fail. `scramble()` can't see this, it leaves a seat's own stored question alone.
   - `test/round.test.ts:666`: a copied Monster and the Copycat read each other's names. `test/mixes.test.ts:18`, `test/views.test.ts:236`: the new argument.
   - `test/play.mjs`: in the real games, the night's sentence of every Monster, Superfan and Clone is the one in the table for what the round's own events say at the end. Its tap picker must read only what comes after the colon: "No player" would fool it.
   - `test/photos.mjs`: one, two and three of the widest names, three long real ones, nobody; the locked screen at `[...NIGHT, SE]` with two wide names in the answer; and a check that the letters are the same size for every card.
4. `docs/rules.md`, "The night": who is told at once, what waits for dawn, no talking.
5. Look at it: the photos, and one round on the every-seat page.

## Not in this

The order of the night, the votes, the timers, the machines (in the night they read only `takes`, after it only `learned`).
