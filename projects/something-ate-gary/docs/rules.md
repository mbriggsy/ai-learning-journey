# The rules, in our words

The one place the rules are written down. `src/game/engine.ts` does what this says; if they differ, one of them is a bug.

## Setup
- 3 to 10 players. Deal one card to each player and put three spare cards in the vats, so a round uses players + 3 cards.
- The Night Guard is only in a round that has the Brain Thief or the Swap Tech. Nobody else can move the Guard's card.
- A round uses both Clone cards or neither, at most one Quitter, and at most one Safety Officer. The rules below also hold for any other mix, because the tests deal them.
- The TV shows which cards are in the round, never who has them.

## The cards
| Card | Side | In the night |
|---|---|---|
| **The Monster** (it ate Gary) | Monster | Monsters see each other. A Monster with no other Monster among the players looks at one vat. |
| **The Superfan** | Monster | Sees who the Monsters are, or that there are none among the players. The Monsters aren't told who the Superfan is. |
| **The Quitter** | Nobody's | Sleeps. Wins only by going out of the airlock ("Who wins"). |
| **The Clone** | Crew | Sees which other players were dealt a Clone, or that none were. In a real round, none means the other Clone is in the vats. |
| **The Psychic** | Crew | Looks at one other player's card, or at two different vats. |
| **The Brain Thief** | Crew | Swaps their card with another player's, then looks at the new one. |
| **The Swap Tech** | Crew | Swaps the cards of two other players, without looking. |
| **The Chief** | Crew | Swaps their own card with one vat, without looking. |
| **The Night Guard** | Crew | Looks at their own card at the end of the night. |
| **The Safety Officer** | Crew | Sleeps. If they go out, so does the player they voted for ("The vote"). |
| **Regular Crew** | Crew | Sleeps. |

## The night
1. Everyone acts on the card they were dealt, even if it has moved by the time their turn comes.
2. The turns resolve in this order: Monsters, Superfan, Clones, Psychic, Brain Thief, Swap Tech, Chief, Night Guard. Two players with the same card act in seat order.
3. What you see is the card as it lay at that moment. The Psychic sees cards before any swap. The Brain Thief sees the card just taken, and it may be swapped away again afterwards. The Night Guard sees the final card. A player who swaps their own card swaps whatever they hold by then, which may no longer be the card they were dealt.
4. A card you pick up does nothing at night. From the vote on, it counts in full: your side, how you win, and the Safety Officer's rule.
5. If a player with a choice doesn't choose in time, the station picks for them at random. For the Psychic it picks a player, never vats.

## The vote
- After the talk, everyone votes at once for one other player. A vote for yourself doesn't count. A player may fail to vote.
- Whoever has the most votes goes out of the airlock. Everyone tied for the most goes.
- If nobody has more than one vote, nobody goes.
- **The Safety Officer takes somebody along:** if a player who holds the Safety Officer at the end goes out, the player they voted for goes out too, however few votes that player got. A Safety Officer with no vote that counts takes nobody. If the player taken along holds a Safety Officer as well, it happens again with that player's vote.
- Somebody who is already going out isn't taken along. Work through the Safety Officers in the order they go out: first those out by the votes, in seat order, then those taken along, in the order they were taken. The first one to reach a player is the one who took them.
- From here on, "went out" means either way: by the votes, or taken along.

## Who wins
Sides are decided by the card you hold **at the end**, not the one you were dealt.

**The Quitter is on nobody's side.** A player who holds the Quitter wins if they went out, and loses if they didn't, whatever happens to everybody else. For everybody else:

- **A Monster went out:** the crew win. The monster side loses, even if crew went out too.
- **There is a Monster among the players and none went out:**
  - No Quitter went out: the monster side wins, Monsters and Superfan both. The Superfan may go out and still win.
  - A Quitter went out: the monster side loses, and so do the crew. Only the Quitter wins.
- **No Monster among the players** (they are all in the vats):
  - Nobody went out: the crew win. The Superfan, if any player holds it, loses.
  - Only Superfans went out: the crew win. The Superfan loses.
  - Anybody else went out, however many, with or without a Superfan: the crew lose. The Quitter counts here. If a player holds the Superfan, the Superfan wins.

A round is named after the crew when they win (also when every crew card is in the vats, so that no player wins with them), after the monster side when it wins with a Monster among the players, and after the Superfan when it wins with none. A Quitter who wins beside them doesn't change the name. If none of those win, the round is named after the Quitter if a Quitter went out, and after nobody if not.

## Where we differ from the box game, on purpose
The first eight cards were checked against the publisher's rulebook on 2026-12-31, rule by rule, by three separate readers, and the Quitter, the Safety Officer and the Clone by one more. Everything else matches.
- The Brain Thief and the Swap Tech must swap. In the box they may choose not to. The Psychic and a Monster on its own must look, too.
- If a player with a choice runs out of time, the station picks. In the box, nothing moves (only the Chief must act).
- A player may fail to vote. In the box, everyone votes. So a Safety Officer here can go out and take nobody.
- If no Monster is at the table and only the Superfan goes out, the crew win. By the box's lists, nobody does.
- If there is a Monster among the players, and the Quitter and the Superfan go out but no Monster does, only the Quitter wins. The box's entries for those two cards give opposite answers.
- Some rounds have three Monsters, and big tables have four or five Regular Crew. The box holds two and three.
- The box's own starter deck (two Monsters, Psychic, Brain Thief, Swap Tech, Regular Crew) is never dealt: the crew won about 70% to 79% of its practice games.

## Computer players
A computer player is a player like any other. It is dealt a card, gets the same question at night, talks, votes, can go out, and wins or loses by every rule above. It knows only what a phone in its seat would show. It is never the captain, and no part of the game ends early because a computer player has finished.
