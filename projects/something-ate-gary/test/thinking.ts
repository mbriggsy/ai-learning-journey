// Tables laid out by hand, for the two tests of what machines think.
import { speak } from '../src/bots/play'
import type { Claim, Said } from '../src/game/claims'
import { ROLES, type Role } from '../src/game/roles'
import type { Fact, PhoneView, You } from '../src/server/views'
import { mulberry } from './rng'

export const NAMES = ['Ann', 'Vic', 'Decaf', 'Chirp', 'Toner']
/** What the phone of `me` shows in the talk. Seats 2 and up are machines. */
export function seen(cards: Role[], me: number, dealt: Role, learned: Fact[], claims: [by: number, ...says: Said[]][], copied?: You['copied']): PhoneView {
  const you: You = { id: `p${me}`, seat: me, dealt, question: null, pick: null, learned, vote: null, done: false, ...(copied ? { copied } : {}) }
  const count = (role: Role) => cards.filter((c) => c === role).length
  return {
    code: 'BCDF', phase: 'talk', phaseNo: 4, startedAt: 0, endsAt: 300_000, pausedAt: null, talkMinutes: 5, captain: 'p0', result: null, you,
    players: NAMES.slice(0, cards.length - 3).map((name, seat) => ({ id: `p${seat}`, name, badge: seat + 1, connected: true, seat, ...(seat > 1 ? { bot: name.toLowerCase() } : {}) })),
    mix: ROLES.flatMap((role) => (count(role) ? [{ role, count: count(role) }] : [])),
    claims: claims.map(([by, ...says], i): Claim => ({ by, at: 20_000 + i * 10_000, says, joke: null })),
  }
}
export const dealt = (role: Role): Said => ({ is: 'dealt', role }), night = (fact: Fact): Said => ({ is: 'night', fact })
export const took = (target: number, got: Role): Said => night({ type: 'thief-steals', target, got })
export const many = <T,>(n: number, f: (rng: () => number) => T): T[] => Array.from({ length: n }, (_, i) => f(mulberry(i * 101 + 7)))
export const judges = (v: PhoneView) => many(40, (rng) => speak(v, { seat: v.you.seat!, does: 'judge', joke: false }, rng).says)
export const MIX: Role[] = ['monster', 'monster', 'psychic', 'thief', 'tech', 'crew', 'crew', 'crew']
