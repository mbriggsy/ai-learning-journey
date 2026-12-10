/**
 * The Hawk's narrowed ban (the pay check's KTD19; council `wf_2247c0df-73b`): no string the pay check
 * ships says "conservative", "worst case" or "only later". ONE home for the lexicon and its planted
 * corpus, imported by both of its sweeps — the methodology row's (`workingYearTaxDisclosure.test.ts`)
 * and every new W-step / money-picture / panel-row / staleness string (`copyGuard.test.ts`) — so the
 * two can never drift apart. A non-test module inside `__tests__/` (the `solveIdentityFixtures.ts`
 * precedent): lint-exempt, never collected as a suite.
 *
 * Deliberately NOT catalog-wide: `assumptionMarketProvenance` ("A deliberately conservative default …")
 * predates the ruling and is out of its scope, so each sweep names the strings it owns.
 */
export interface HawkBanPattern {
  readonly word: string
  readonly re: RegExp
  /** Samples the pattern MUST catch — the non-vacuity corpus (burned/070). */
  readonly mustCatch: readonly string[]
}

export const HAWK_BAN: readonly HawkBanPattern[] = [
  {
    word: 'conservative',
    re: /\bconservativ/i,
    mustCatch: ['A conservative reading of your investment income.', 'Priced conservatively, on purpose.', 'The Conservative choice.'],
  },
  {
    word: 'worst case',
    re: /\bworst[\s-]+case\b/i,
    mustCatch: ['The tool takes the worst case.', 'A worst-case reading.', 'Worst  case, it costs more.'],
  },
  {
    word: 'only later',
    re: /\bonly\s+later\b/i,
    mustCatch: ['It applies only later, once you stop.', 'Only later years count.'],
  },
]

/**
 * BUILD 2's lean ban (`docs/plans/features/working-year-surplus-build-spec.md` R16): no string about the
 * working-year left over says which way the credit moves the answer — its reach can run either way
 * (insight 143), and it is unmeasured until U11. Swept over the left-over strings ONLY (`copyGuard.test.ts`),
 * never over a composed line (W's stale line rightly says "can look better" beside the left-over clause).
 * "later" alone is NOT banned: R6's own lines must say "a later year above" and "no later year's left over".
 */
export const LEFT_OVER_LEAN_BAN: readonly HawkBanPattern[] = [
  {
    word: 'earlier',
    re: /\bearlier\b/i,
    mustCatch: ['Your date comes earlier.', 'It moves the date earlier by a year.', 'Earlier than before.'],
  },
  {
    word: 'better',
    re: /\bbetter\b/i,
    mustCatch: ['The answer looks a little better.', 'Better than it was.'],
  },
  {
    word: 'worse',
    re: /\bworse\b/i,
    mustCatch: ['It can look a little worse.', 'Worse than before.'],
  },
  {
    word: 'conservative',
    re: /\bconservativ/i,
    mustCatch: ['A conservative choice.', 'Priced conservatively.'],
  },
  {
    word: 'a later date',
    re: /\b(comes|moves|lands|pushes)\b[^.]*\blater\b/i,
    mustCatch: ['Your date comes later.', 'It moves your date a year later.', 'It pushes the date later.'],
  },
  // Build 2's whole-file review, round 2, T3: the pattern above misses the base forms ("can come later"). A second
  // pattern, not a replacement, because the one above also reaches past four words and past a comma. Bounded to four
  // words between, so "what your spending figures come to also counts the shortfall of each later working year"
  // (`assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort`) stays clear.
  {
    word: 'a later date (base forms)',
    re: /\b(come|move|land|push)(e?s)?\s+(?:\S+\s+){0,4}later\b/i,
    mustCatch: ['Your date can come later.', 'It could land a year later.', 'That would push the date later.'],
  },
  // Build 2's whole-file review, round 1, F3: the Apply note shipped "so it can read lower than this comparison", a
  // direction none of the patterns above named; its old clause is the first sample, so the pattern can never lose it.
  {
    word: 'reads lower / higher',
    re: /\b(reads?|reading)\b[^.]*\b(lower|higher)\b/i,
    mustCatch: [
      'Until you confirm it, your answer counts none of the left over from pay as saved, so it can read lower than this comparison.',
      'The answer reads higher than before.',
      'Reading it this way, the figure is lower.',
    ],
  },
  // Round 2, T3: R16 bans the direction, not one verb. Left-over strings only: the shared HAWK_BAN would red four
  // legitimate pay-check strings ("higher pay", "higher earners", the stale line's "lower" counts).
  {
    word: 'lower / higher / sooner',
    re: /\b(lower|higher|sooner)\b/i,
    mustCatch: ['Until you confirm it, so it can look lower.', 'With the left over, it can come out higher.', 'With the left over, you could stop sooner.'],
  },
]
