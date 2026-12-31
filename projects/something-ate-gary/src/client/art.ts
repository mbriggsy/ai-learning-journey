// Every picture that stands for a card or a player. Typed, so a new card without a picture fails `pnpm typecheck`
// instead of quietly showing somebody else's face.
import type { Role } from '../game/roles'

/** Half-length portraits on a clear background, all framed alike. The page puts the same room behind every one of them. */
export const CARD_ART: Record<Role, string> = {
  monster: '/art/card/monster.webp', superfan: '/art/card/superfan.webp', psychic: '/art/card/psychic.webp', thief: '/art/card/thief.webp',
  tech: '/art/card/tech.webp', chief: '/art/card/chief.webp', guard: '/art/card/guard.webp', crew: '/art/card/crew.webp',
}
/** The square round each face, for lists. */
export const FACE_ART: Record<Role, string> = {
  monster: '/art/face/monster.webp', superfan: '/art/face/superfan.webp', psychic: '/art/face/psychic.webp', thief: '/art/face/thief.webp',
  tech: '/art/face/tech.webp', chief: '/art/face/chief.webp', guard: '/art/face/guard.webp', crew: '/art/face/crew.webp',
}
/** One helmet for each badge number, 1 to 10. Each has its own shape on top. */
export const helmet = (n: number): string => `/art/helmet/${n}.webp`

/** Fetched by every phone at the start, so a peek never waits and never shows up on the network. */
export const preload = (): void => {
  for (const src of [...Object.values(CARD_ART), ...Object.values(FACE_ART), '/art/scene/cardroom.webp']) new Image().src = src
}
