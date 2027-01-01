# The rules, in our words

The one place the rules are written down. `src/game/engine.ts` does what this says; if they differ, one of them is a bug.

## Setup
- 3 to 10 players. Deal one card to each player and put three spare cards in the vats, so a round uses players + 3 cards.
- The Night Guard is only in a round that has the Brain Thief or the Swap Tech. Nobody else can move the Guard's card.
- A round uses both Clone cards or neither, at most one Quitter, and at most one Safety Officer. The rules below also hold for any other mix, because the tests deal them.
- There is never more than one Copycat. A real round with three players has none, though the rules hold there too.
- The TV shows which cards are in the round, never who has them.

## The cards
| Card | Side | In the night |
|---|---|---|
| **The Monster** (it ate Gary) | Monster | Sees which other players were dealt or copied a Monster. If none were, looks at one vat. |
| **The Superfan** | Monster | Sees which players were dealt or copied a Monster, or that none were. The Monsters aren't told who the Superfan is. |
| **The Quitter** | Nobody's | Sleeps. Wins only by going out of the airlock ("Who wins"). |
| **The Copycat** | Any: see "The Copycat" | Goes first. Looks at one other player's card, never a vat, and copies it. |
| **The Clone** | Crew | Sees which other players were dealt or copied a Clone, or that none were. |
| **The Psychic** | Crew | Looks at one other player's card, or at two different vats. |
| **The Brain Thief** | Crew | Swaps their card with another player's, then looks at the new one. |
| **The Swap Tech** | Crew | Swaps the cards of two other players, without looking. |
| **The Chief** | Crew | Swaps their own card with one vat, without looking. |
| **The Night Guard** | Crew | Looks at their own card at the end of the night. |
| **The Safety Officer** | Crew | Sleeps. If they go out, so does the player they voted for ("The vote"). |
| **Regular Crew** | Crew | Sleeps. |

## The Copycat
- The player who was dealt the Copycat must look at one other player's card before anybody acts. It is always the card that player was dealt, because nothing has moved yet. That is the copied card. The player who was looked at isn't told.
- From then on, the Copycat card **counts as** the copied card until the round is over, wherever it lies and whoever holds it: its side, how it wins, and the Safety Officer's rule. It keeps counting as that card when the copied player's own card moves.
- To the eye it stays the Copycat: anybody who looks at it or takes it sees the Copycat, not what it counts as.
- In the night, the player who was dealt the Copycat does what the copied card does:

| It copied | What it does, and when |
|---|---|
| The Psychic, the Brain Thief, the Swap Tech or the Chief | Uses that power at once, right after looking and before anybody else acts. The player who was dealt that card still has their own turn later. |
| The Monster, the Superfan or the Clone | Acts in that card's turn, as one of them, in seat order. Monsters see it among the Monsters, the Superfan sees it among the Monsters, and Clones see it among the Clones. A Superfan isn't told that somebody copied them. |
| The Night Guard | Looks at their own card last of all, after every Night Guard. |
| The Quitter, the Safety Officer or Regular Crew | Nothing more. |

- A Copycat that was dealt to a vat copied nobody. It counts as Regular Crew, also when somebody takes it out of the vat.

## The night
1. Everyone acts on the card they were dealt or copied, even if it has moved by the time their turn comes. Who is a Monster, a Superfan or a Clone in the night goes by that too, never by a card that has moved.
2. The turns resolve in this order: the Copycat, Monsters, Superfan, Clones, Psychic, Brain Thief, Swap Tech, Chief, Night Guard. Two players with the same card act in seat order, except where "The Copycat" says otherwise.
3. What you see is the card as it lay at that moment. The Psychic, and a Monster who looks in a vat, see cards before any swap except one the Copycat made. The Brain Thief sees the card just taken, and it may be swapped away again afterwards. The Night Guard sees the final card. A player who swaps their own card swaps whatever they hold by then, which may no longer be the card they were dealt.
4. A card you pick up does nothing at night. From the vote on, it counts in full: your side, how you win, and the Safety Officer's rule.
5. If a player with a choice doesn't choose in time, the station picks for them at random. For the Psychic it picks a player, never vats. For the Copycat it picks what is missing: the player to copy, the choice the copied card asks for, or both.
6. Your phone tells you part of it at once. Monsters, the Superfan and Clones read who else started out as a Monster or a Clone while they answer the night's question; in a round with the Copycat, that is question 2. Everything else waits for dawn, because those cards can still move. So nobody talks until dawn.

## The vote
Here and under "Who wins", a card is what it counts as: a Copycat that copied the Safety Officer is a Safety Officer.
- After the talk, everyone votes at once for one other player. A vote for yourself doesn't count. A player may fail to vote.
- Whoever has the most votes goes out of the airlock. Everyone tied for the most goes.
- If nobody has more than one vote, nobody goes.
- **The Safety Officer takes somebody along:** if a player who holds the Safety Officer at the end goes out, the player they voted for goes out too, however few votes that player got. A Safety Officer with no vote that counts takes nobody. If the player taken along holds a Safety Officer as well, it happens again with that player's vote.
- Somebody who is already going out isn't taken along. Work through the Safety Officers in the order they go out: first those out by the votes, in seat order, then those taken along, in the order they were taken. The first one to reach a player is the one who took them.
- From here on, "went out" means either way: by the votes, or taken along.

## Who wins
Sides are decided by the card you hold **at the end**, not the one you were dealt. A Copycat has the side of what it counts as.

**The Quitter is on nobody's side.** A player who holds the Quitter wins if they went out, and loses if they didn't, whatever happens to everybody else. For everybody else:

- **A Monster went out:** the crew win. The monster side loses, even if crew went out too.
- **There is a Monster among the players and none went out:**
  - No Quitter went out: the monster side wins, Monsters and Superfan both. The Superfan may go out and still win.
  - A Quitter went out: the monster side loses, and so do the crew. Only a Quitter who went out wins.
- **No Monster among the players** (no player's card counts as one, wherever the Monster cards lie):
  - Nobody went out: the crew win. Every Superfan loses.
  - Only Superfans went out, one or more: the crew win. Every Superfan loses.
  - Anybody else went out, however many, with or without a Superfan: the crew lose. The Quitter counts here. If any player holds a Superfan, every Superfan wins.

A round is named after the crew when they win (also when every crew card is in the vats, so that no player wins with them), after the monster side when it wins with a Monster among the players, and after the Superfan when it wins with none. A Quitter who wins beside them doesn't change the name. If none of those win, the round is named after the Quitter if a Quitter went out, and after nobody if not.

## Where we differ from the box game, on purpose
The first eight cards were checked against the publisher's rulebook on 2026-12-31, rule by rule, by three separate readers, and the Quitter, the Safety Officer, the Clone and the Copycat by one more each time a card came in. Everything else matches.
- The Brain Thief and the Swap Tech must swap. In the box they may choose not to. The Psychic and a Monster on its own must look, too. The Copycat must use the power it copied.
- If a player with a choice runs out of time, the station picks. In the box, nothing moves (only the Chief must act).
- A player may fail to vote. In the box, everyone votes. So a Safety Officer here can go out and take nobody.
- If no Monster is at the table and only Superfans go out, one or both, the crew win. By the box's lists, nobody does.
- The Copycat isn't dealt with three players.
- The box doesn't say what a Copycat in the middle counts as when somebody takes it. Here it is Regular Crew.
- If there is a Monster among the players, and the Quitter and the Superfan go out but no Monster does, only the Quitter wins. The box's entries for those two cards give opposite answers.
- Some rounds have three Monsters, and big tables have four or five Regular Crew. The box holds two and three.
- The box's own starter deck (two Monsters, Psychic, Brain Thief, Swap Tech, Regular Crew) is never dealt: the crew won about 70% to 79% of its practice games.

## Computer players
A computer player is a player like any other. It is dealt a card, gets the same question at night, talks, votes, can go out, and wins or loses by every rule above. It knows only what a phone in its seat would show. It is never the captain, and no part of the game ends early because a computer player has finished.
