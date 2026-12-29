/**
 * THE RECORDED SOLVE behind `?vault=recbudgetguardrails` (`doctorRecordedSolveHolds`, `src/ui/devSeeds.ts`). GENERATED:
 * never edit it by hand; re-record it.
 *
 * HOW IT WAS MADE (2026-12-29, solver version 43): `node scripts/record-dev-solve.mjs` ran one real full-precision
 * solve of the `budgetguardrails` household on "Leave more behind" through the app's own solve path: the dev server's
 * `?seed=budgetguardrails`, Tax → Tax Strategies, the goal, Find, the engine worker pool, the Winner card. It kept the
 * fields the saved record keeps (the winner's levers, the grade, the two verdict flags, the goal, the solver version),
 * the ranking's ids best first, the no-dollar register the Keep gesture copies, and a SHA-256 digest of the run's
 * fingerprint. No figure the run computed is kept (no dollars, odds or scores; the number in a candidate's id is its
 * yearly Roth conversion, a lever), and neither is its named driver: a saved record keeps none of them.
 *
 * RE-RECORD when `src/ui/__tests__/devSeedsRecordedSolve.test.ts` says the solver version, the household's run or the
 * gate's year moved (a solver version bump, any change to what `budgetguardrails` asks the solver, or the first pricing
 * row of a new year: `buildYear` is the year the browser's seeds were built in). From the project folder, alone,
 * nothing heavy beside it (about a minute on a 20-thread laptop):
 *     node scripts/record-dev-solve.mjs
 * It rewrites this file whole.
 */
export const BUDGET_GUARDRAILS_SOLVE = {
  "household": "budgetguardrails",
  "buildYear": 2026,
  "goal": "leave-more",
  "solverCodeVersion": 43,
  "rankedIds": [
    "grid:bracket-fill:112553",
    "grid:bracket-fill:46522",
    "grid:proportional:46522",
    "grid:proportional:45574",
    "grid:bracket-fill:0",
    "grid:bracket-fill:45574",
    "grid:proportional:0",
    "baseline:proportional:0",
    "conventional:taxable-first:0",
    "grid:bracket-fill:113031",
    "grid:pre-tax-first:0",
    "grid:proportional:112553",
    "grid:proportional:113031",
    "grid:pre-tax-first:46522",
    "grid:taxable-first:46522",
    "grid:pre-tax-first:45574",
    "grid:taxable-first:45574",
    "grid:pre-tax-first:112553",
    "grid:taxable-first:112553",
    "grid:pre-tax-first:113031",
    "grid:taxable-first:113031",
    "grid:bracket-fill:188731",
    "grid:proportional:188731",
    "grid:bracket-fill:211963",
    "grid:proportional:211963",
    "grid:bracket-fill:246731",
    "grid:proportional:246731",
    "grid:taxable-first:188731",
    "grid:pre-tax-first:188731",
    "grid:bracket-fill:318731",
    "grid:bracket-fill:317522",
    "grid:taxable-first:211963",
    "grid:pre-tax-first:211963",
    "grid:proportional:317522",
    "grid:proportional:318731",
    "grid:taxable-first:246731",
    "grid:pre-tax-first:246731",
    "grid:bracket-fill:388080",
    "grid:bracket-fill:388731",
    "grid:bracket-fill:403781",
    "grid:proportional:388080",
    "grid:proportional:388731",
    "grid:taxable-first:317522",
    "grid:pre-tax-first:317522",
    "grid:proportional:403781",
    "grid:taxable-first:318731",
    "grid:pre-tax-first:318731",
    "grid:bracket-fill:512681",
    "grid:taxable-first:388731",
    "grid:pre-tax-first:388731",
    "grid:taxable-first:388080",
    "grid:pre-tax-first:388080",
    "grid:proportional:512681",
    "grid:taxable-first:403781",
    "grid:pre-tax-first:403781",
    "grid:bracket-fill:714172",
    "grid:bracket-fill:714730",
    "grid:proportional:714172",
    "grid:proportional:714730",
    "grid:taxable-first:512681",
    "grid:pre-tax-first:512681",
    "grid:bracket-fill:768931",
    "grid:proportional:768931",
    "grid:taxable-first:714172",
    "grid:taxable-first:714730",
    "grid:taxable-first:768931",
    "grid:pre-tax-first:714172",
    "grid:pre-tax-first:714730",
    "grid:pre-tax-first:768931"
  ],
  "winner": {
    "id": "grid:bracket-fill:112553",
    "policy": "bracket-fill",
    "conversion": {
      "annualAmountReal": 112553,
      "startYearOffset": 0,
      "years": 3
    }
  },
  "grade": {
    "grade": "coin-flip",
    "subTenthCollapse": false
  },
  "noChange": false,
  "surplusRegime": false,
  "noDollarRegister": false,
  "fingerprintSha256": "a9f53ccb6e91015195df1ff36437368610ed7eef23d4f968c297b317d62aebe9"
} as const
