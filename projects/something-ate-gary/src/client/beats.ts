/**
 * The result comes in three beats, counted in ms from the start of the phase, so a refreshed TV lands on the right one.
 * The votes land one at a time, so a full table needs longer. Count the seats of that round, never the people in the
 * room: somebody can join while the votes are read, and the beats would jump.
 */
export const voteLands = (i: number): number => 1_000 + i * 700
export function beatsFor(seats: number): { out: number; ending: number } {
  const out = Math.max(7_000, 3_000 + seats * 700)
  return { out, ending: out + 8_000 }
}
