// Every picture that stands for a card or a player. Typed, so a new card without a picture fails `pnpm typecheck`
// instead of quietly showing somebody else's face.
import type { MachineKey } from '../bots/crew'
import { countsAs, SIDE, type Counted, type Role } from '../game/roles'
import type { RoundResult } from '../server/views'

/** Half-length portraits on a clear background, all framed alike. The page puts the same room behind every one of them. */
export const CARD_ART: Record<Role, string> = {
  monster: '/art/card/monster.webp', superfan: '/art/card/superfan.webp', psychic: '/art/card/psychic.webp', thief: '/art/card/thief.webp',
  tech: '/art/card/tech.webp', chief: '/art/card/chief.webp', guard: '/art/card/guard.webp', crew: '/art/card/crew.webp',
  leaver: '/art/card/leaver.webp', dragger: '/art/card/dragger.webp', pair: '/art/card/pair.webp',
  copycat: '/art/card/copycat.webp',
}
/** The square round each face, for lists. */
export const FACE_ART: Record<Role, string> = {
  monster: '/art/face/monster.webp', superfan: '/art/face/superfan.webp', psychic: '/art/face/psychic.webp', thief: '/art/face/thief.webp',
  tech: '/art/face/tech.webp', chief: '/art/face/chief.webp', guard: '/art/face/guard.webp', crew: '/art/face/crew.webp',
  leaver: '/art/face/leaver.webp', dragger: '/art/face/dragger.webp', pair: '/art/face/pair.webp',
  copycat: '/art/face/copycat.webp',
}
/** The computer players, for the main board. They go by the machine and never by its card. No frame: nobody may take one for a role. */
export const BOT_ART: Record<MachineKey, string> = {
  decaf: '/art/bot/decaf.webp', toner: '/art/bot/toner.webp', chirp: '/art/bot/chirp.webp', moldy: '/art/bot/moldy.webp', puddles: '/art/bot/puddles.webp',
  ounce: '/art/bot/ounce.webp', snooze: '/art/bot/snooze.webp', burpee: '/art/bot/burpee.webp', lint: '/art/bot/lint.webp',
}
/** One helmet for each badge number, 1 to 10. Each has its own shape on top. */
export const helmet = (n: number): string => `/art/helmet/${n}.webp`

export const ENDS = ['crew-won', 'crew-safe', 'crew-lost', 'monster-won', 'monster-lost', 'superfan-won', 'leaver-won', 'leaver-lost', 'nobody'] as const
type End = (typeof ENDS)[number]
/** What everyone sees who held no card in the round, by who won it. */
const END_FOR: Record<RoundResult['winner'], End> = { crew: 'crew-won', monster: 'monster-won', superfan: 'superfan-won', leaver: 'leaver-won', nobody: 'nobody' }
/**
 * The picture on a phone when the round is over. Briggsy, 2026-12-31: winners and losers "should be different and should
 * be also based if your crew vs monster". By the card held at the end, as the rules count it, so a Copycat gets the
 * picture of what it copied. A Monster drifts past the window only when one went out.
 */
export function endOf(winner: RoundResult['winner'], why: RoundResult['why'], me?: { final: Role; won: boolean }, copied?: Counted | null): End {
  const end = pictureOf(winner, why, me && { final: countsAs(me.final, copied), won: me.won })
  return end === 'crew-won' && why !== 'monster-out' ? 'crew-safe' : end
}
function pictureOf(winner: RoundResult['winner'], why: RoundResult['why'], me?: { final: Counted; won: boolean }): End {
  // The Quitter plays alone: won or lost, whoever else won.
  if (me?.final === 'leaver') return me.won ? 'leaver-won' : 'leaver-lost'
  if (!me || winner === 'nobody') return END_FOR[winner]
  if (me.won) return winner === 'superfan' ? 'superfan-won' : SIDE[me.final] === 'crew' ? 'crew-won' : 'monster-won'
  if (SIDE[me.final] !== 'crew') return why === 'monster-out' ? 'monster-lost' : 'nobody'
  // The soup has a Monster stirring it. When the Superfan wins alone, there was no Monster: the crew threw out one of their own.
  return winner === 'monster' ? 'crew-lost' : 'nobody'
}
export const endArt = (end: End): string => `/art/scene/end-${end}.webp`
