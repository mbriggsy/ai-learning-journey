/**
 * If a bot's brain fails, the table still has to move. These are the moves that
 * could be legal from what the bot can see; the room tries them in order and the
 * rules engine turns down any that aren't.
 */

import type { GameAction } from '../../shared/types';
import type { PlayerState, PrivateData } from '../../shared/protocol';

export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function possibleMoves(
  meId: string,
  state: PlayerState,
  priv: PrivateData,
  random: () => number,
): GameAction[] {
  const others = shuffled(state.players.filter((p) => p.isAlive && p.id !== meId).map((p) => p.id), random);
  const discards = (type: 'mayor-discard' | 'commissioner-discard', count: number): GameAction[] =>
    shuffled(Array.from({ length: count }, (_, cardIndex) => ({ type, cardIndex })), random);

  switch (state.subPhase) {
    case 'role-reveal-waiting':
      return [{ type: 'acknowledge-role', playerId: meId }];
    case 'nomination-pending':
      return others.map((targetId) => ({ type: 'nominate', targetId }));
    case 'election-voting':
      return [{ type: 'vote', playerId: meId, vote: random() < 0.5 ? 'approve' : 'block' }];
    case 'policy-mayor-discard':
      return discards('mayor-discard', priv.mayorCards?.length ?? 3);
    case 'policy-commissioner-discard':
      return discards('commissioner-discard', priv.commissionerCards?.length ?? 2);
    case 'policy-veto-response':
      return [{ type: 'veto-response', approved: random() < 0.5 }];
    case 'policy-peek-viewing':
      return [{ type: 'acknowledge-peek' }];
    case 'executive-power-pending': {
      const type =
        state.executivePower === 'investigate' ? 'investigate' as const
        : state.executivePower === 'special-nomination' ? 'special-nominate' as const
        : 'execute' as const;
      return others.map((targetId) => ({ type, targetId }));
    }
    default:
      return [];
  }
}
