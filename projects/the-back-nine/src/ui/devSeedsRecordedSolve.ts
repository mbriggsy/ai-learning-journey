/**
 * THE RECORDED SOLVE behind `?vault=recbudgetguardrails` (`doctorRecordedSolveHolds`, `src/ui/devSeeds.ts`). GENERATED:
 * never edit it by hand; re-record it.
 *
 * HOW IT WAS MADE (2026-12-23, solver version 34): `node scripts/record-dev-solve.mjs` ran one real full-precision
 * solve of the `budgetguardrails` household on "Leave more behind" through the app's own solve path: the dev server's
 * `?seed=budgetguardrails`, Tax → Tax Strategies, the goal, Find, the engine worker pool, the Winner card. It kept the
 * fields the saved record keeps (the winner's levers, the grade, the two verdict flags, the goal, the solver version),
 * the ranking's ids best first, the no-dollar register the Keep gesture copies, and a SHA-256 digest of the run's
 * fingerprint. No figure the run computed is kept (no dollars, odds or scores; the number in a candidate's id is its
 * yearly Roth conversion, a lever), and neither is its named driver: a saved record keeps none of them.
 *
 * RE-RECORD when `src/ui/__tests__/devSeedsRecordedSolve.test.ts` says the solver version or the household's run
 * moved (a solver version bump, or any change to what `budgetguardrails` asks the solver). From the project folder,
 * alone, nothing heavy beside it (about a minute on a 20-thread laptop):
 *     node scripts/record-dev-solve.mjs
 * It rewrites this file whole.
 */
export const BUDGET_GUARDRAILS_SOLVE = {
  "household": "budgetguardrails",
  "goal": "leave-more",
  "solverCodeVersion": 34,
  "rankedIds": [
    "grid:bracket-fill:111287",
    "grid:bracket-fill:46522",
    "grid:proportional:46522",
    "grid:proportional:45248",
    "grid:bracket-fill:45248",
    "grid:bracket-fill:0",
    "grid:proportional:0",
    "baseline:proportional:0",
    "conventional:taxable-first:0",
    "grid:pre-tax-first:0",
    "grid:proportional:111287",
    "grid:proportional:113031",
    "grid:pre-tax-first:46522",
    "grid:taxable-first:46522",
    "grid:pre-tax-first:45248",
    "grid:taxable-first:45248",
    "grid:bracket-fill:113031",
    "grid:bracket-fill:188731",
    "grid:pre-tax-first:111287",
    "grid:taxable-first:111287",
    "grid:pre-tax-first:113031",
    "grid:taxable-first:113031",
    "grid:proportional:188731",
    "grid:bracket-fill:210250",
    "grid:bracket-fill:211963",
    "grid:proportional:210250",
    "grid:proportional:211963",
    "grid:bracket-fill:246731",
    "grid:proportional:246731",
    "grid:taxable-first:188731",
    "grid:pre-tax-first:188731",
    "grid:bracket-fill:318731",
    "grid:bracket-fill:317522",
    "grid:taxable-first:211963",
    "grid:pre-tax-first:211963",
    "grid:taxable-first:210250",
    "grid:pre-tax-first:210250",
    "grid:proportional:317522",
    "grid:taxable-first:246731",
    "grid:pre-tax-first:246731",
    "grid:proportional:318731",
    "grid:bracket-fill:388080",
    "grid:bracket-fill:388731",
    "grid:bracket-fill:401326",
    "grid:proportional:388080",
    "grid:proportional:388731",
    "grid:proportional:401326",
    "grid:proportional:403781",
    "grid:taxable-first:317522",
    "grid:pre-tax-first:317522",
    "grid:taxable-first:318731",
    "grid:pre-tax-first:318731",
    "grid:bracket-fill:403781",
    "grid:bracket-fill:509617",
    "grid:bracket-fill:512681",
    "grid:taxable-first:388080",
    "grid:pre-tax-first:388080",
    "grid:taxable-first:388731",
    "grid:pre-tax-first:388731",
    "grid:taxable-first:403781",
    "grid:pre-tax-first:403781",
    "grid:proportional:509617",
    "grid:proportional:512681",
    "grid:taxable-first:401326",
    "grid:pre-tax-first:401326",
    "grid:bracket-fill:714172",
    "grid:bracket-fill:714730",
    "grid:taxable-first:509617",
    "grid:pre-tax-first:509617",
    "grid:proportional:714172",
    "grid:proportional:714730",
    "grid:taxable-first:512681",
    "grid:pre-tax-first:512681",
    "grid:bracket-fill:768931",
    "grid:bracket-fill:764434",
    "grid:proportional:764434",
    "grid:proportional:768931",
    "grid:taxable-first:714172",
    "grid:taxable-first:714730",
    "grid:taxable-first:764434",
    "grid:taxable-first:768931",
    "grid:pre-tax-first:714172",
    "grid:pre-tax-first:714730",
    "grid:pre-tax-first:764434",
    "grid:pre-tax-first:768931"
  ],
  "winner": {
    "id": "grid:bracket-fill:111287",
    "policy": "bracket-fill",
    "conversion": {
      "annualAmountReal": 111287,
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
  "fingerprintSha256": "584d1ed1a4428f4013635b9990043d5f51aadbd1916bb999fdcde8745dd215e5"
} as const
