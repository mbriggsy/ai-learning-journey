/**
 * Randomness that is a pure function of what the bot can see: the same view
 * always rolls the same number. Every draw names its purpose, so adding one
 * never shifts another.
 */
export function roll(seed: number, ...parts: (string | number)[]): number {
  let h = (seed ^ 0x9e3779b9) | 0;
  for (const part of parts) {
    const text = String(part);
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  }
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Pick an index: the best score usually wins, close scores share. `u` is a roll. */
export function softPick(scores: number[], heat: number, u: number): number {
  const top = Math.max(...scores);
  const weights = scores.map((s) => Math.exp((s - top) / heat));
  let left = u * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    left -= weights[i];
    if (left < 0) return i;
  }
  return scores.indexOf(top);
}
