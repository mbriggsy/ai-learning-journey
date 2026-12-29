# The rules, in our words

The one place the rules are written down. `src/game/engine.ts` does what this says; if they differ, one of them is a bug.

## Setup
- 3 to 10 players. Deal one card to each player and put three spare cards in the vats, so a round uses players + 3 cards.
- The TV shows which cards are in the round, never who has them.

## The cards
| Card | Side | In the night |
|---|---|---|
| **The Monster** (it ate Gary) | Monster | Monsters see each other. A Monster with no other Monster among the players looks at one vat. |
| **The Superfan** | Monster | Sees who the Monsters are, or that there are none among the players. The Monsters aren't told who the Superfan is. |
| **The Psychic** | Crew | Looks at one other player's card, or at two different vats. |
| **The Brain Thief** | Crew | Swaps their card with another player's, then looks at the new one. |
| **The Swap Tech** | Crew | Swaps the cards of two other players, without looking. |
| **The Chief** | Crew | Swaps their own card with one vat, without looking. |
| **The Night Guard** | Crew | Looks at their own card at the end of the night. |
| **Regular Crew** | Crew | Sleeps. |

## The night
1. Everyone acts on the card they were dealt, even if it has moved by the time their turn comes.
2. The turns resolve in this order: Monsters, Superfan, Psychic, Brain Thief, Swap Tech, Chief, Night Guard. Two players with the same card act in seat order.
3. What you see is the card as it lay at that moment. The Psychic sees cards before any swap. The Brain Thief sees the card just taken, and it may be swapped away again afterwards. The Night Guard sees the final card. A player who swaps their own card swaps whatever they hold by then, which may no longer be the card they were dealt.
4. A card you pick up does nothing at night. It only decides your side.
5. If a player with a choice doesn't choose in time, the station picks for them at random. For the Psychic it picks a player, never vats.

## The vote
- After the talk, everyone votes at once for one other player. A vote for yourself doesn't count. A player may fail to vote.
- Whoever has the most votes goes out of the airlock. Everyone tied for the most goes.
- If nobody has more than one vote, nobody goes.

## Who wins
Sides are decided by the card you hold **at the end**, not the one you were dealt.

- **A Monster went out of the airlock:** the crew win. The monster side loses, even if crew went out too.
- **There is a Monster among the players and none went out:** the monster side wins, Monsters and Superfan both. The Superfan may be thrown out and still win.
- **No Monster among the players** (they are all in the vats):
  - Nobody went out: the crew win. The Superfan, if any player holds it, loses.
  - Someone other than a Superfan went out, alone or along with the Superfan: the crew lose. If a player holds the Superfan, the Superfan wins. If not, nobody wins.
  - Only the Superfan went out: the crew win.
