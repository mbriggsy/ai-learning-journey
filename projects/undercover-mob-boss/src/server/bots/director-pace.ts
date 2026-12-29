/** How long things take at an AI table, in ms. Tuned to feel like people, not a machine. */

export type Span = readonly [min: number, max: number];

export const PACE = {
  acknowledgeRole: [1000, 4000] as Span,
  vote: [1500, 5000] as Span,
  mayorPick: [3000, 6000] as Span,
  cards: [2500, 5000] as Span,
  /** The Mayor's pause once the talking has died down. They have had time to think. */
  afterTalk: [900, 1900] as Span,
  botAnswers: [1000, 2000] as Span,
  /** Let the policy land on the TV before anyone is asked about it. */
  beforeCardTalk: 3000,
  beforePowerTalk: 800,
  /** If the Mayor is still thinking after this, turn to the Commissioner. */
  askNextAfter: 8000,
  /** How long a question stays open. No answer is an answer. */
  askFor: 20_000,
  /** After an investigation the Mayor has a file to open, read and burn first. */
  askForCheck: 35_000,
  betweenLines: 350,
  beforeConfess: 5000,
  /** Between two fingers pointed by the same person. */
  humanGap: 8000,
  /**
   * Someone whose phone is gone gets this long to come back before the table
   * plays on for them, and only if another person is sitting there waiting.
   */
  coverAbsent: 120_000,
  /** Once covered, they aren't waited for again until they return. */
  coverAgain: 6000,
} as const;

/** Statements one person may volunteer (accuse or vouch) in a round. */
export const HUMAN_LINES_PER_ROUND = 2;

/** Long enough to read from the couch. */
export function holdFor(text: string): number {
  return Math.min(6500, Math.round(1800 + 55 * text.length));
}

/** A person's own words were just said out loud in the room, so the line can move on sooner. */
export function holdForHuman(text: string): number {
  return Math.min(4000, Math.round(1000 + 40 * text.length));
}
