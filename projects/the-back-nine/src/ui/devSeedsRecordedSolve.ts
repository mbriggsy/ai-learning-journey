/**
 * THE RECORDED SOLVE behind `?vault=recbudgetguardrails` (`doctorRecordedSolveHolds`, `src/ui/devSeeds.ts`). GENERATED:
 * never edit it by hand; re-record it.
 *
 * HOW IT WAS MADE (2026-12-29, solver version 44): `node scripts/record-dev-solve.mjs` ran one real full-precision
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
  "buildYear": 2027,
  "goal": "leave-more",
  "solverCodeVersion": 44,
  "rankedIds": [
    "grid:bracket-fill:47671",
    "grid:bracket-fill:105048",
    "grid:proportional:47671",
    "grid:proportional:40207",
    "grid:bracket-fill:0",
    "grid:bracket-fill:40207",
    "grid:proportional:0",
    "baseline:proportional:0",
    "grid:proportional:105048",
    "grid:pre-tax-first:0",
    "conventional:taxable-first:0",
    "grid:proportional:117551",
    "grid:pre-tax-first:47671",
    "grid:taxable-first:47671",
    "grid:pre-tax-first:40207",
    "grid:taxable-first:40207",
    "grid:bracket-fill:117551",
    "grid:taxable-first:105048",
    "grid:pre-tax-first:105048",
    "grid:pre-tax-first:117551",
    "grid:taxable-first:117551",
    "grid:bracket-fill:195185",
    "grid:proportional:195185",
    "grid:bracket-fill:218610",
    "grid:bracket-fill:220035",
    "grid:proportional:218610",
    "grid:proportional:220035",
    "grid:bracket-fill:254219",
    "grid:bracket-fill:255185",
    "grid:proportional:254219",
    "grid:proportional:255185",
    "grid:bracket-fill:327185",
    "grid:bracket-fill:326478",
    "grid:taxable-first:195185",
    "grid:pre-tax-first:195185",
    "grid:taxable-first:220035",
    "grid:pre-tax-first:220035",
    "grid:taxable-first:218610",
    "grid:pre-tax-first:218610",
    "grid:proportional:326478",
    "grid:proportional:327185",
    "grid:taxable-first:254219",
    "grid:pre-tax-first:254219",
    "grid:taxable-first:255185",
    "grid:pre-tax-first:255185",
    "grid:bracket-fill:398068",
    "grid:bracket-fill:399185",
    "grid:bracket-fill:415900",
    "grid:proportional:398068",
    "grid:proportional:399185",
    "grid:taxable-first:326478",
    "grid:pre-tax-first:326478",
    "grid:taxable-first:327185",
    "grid:pre-tax-first:327185",
    "grid:bracket-fill:418435",
    "grid:proportional:418435",
    "grid:proportional:415900",
    "grid:bracket-fill:527721",
    "grid:bracket-fill:530885",
    "grid:taxable-first:398068",
    "grid:pre-tax-first:398068",
    "grid:taxable-first:399185",
    "grid:pre-tax-first:399185",
    "grid:proportional:527721",
    "grid:proportional:530885",
    "grid:taxable-first:415900",
    "grid:pre-tax-first:415900",
    "grid:taxable-first:418435",
    "grid:pre-tax-first:418435",
    "grid:bracket-fill:732687",
    "grid:bracket-fill:733184",
    "grid:proportional:732687",
    "grid:proportional:733184",
    "grid:taxable-first:527721",
    "grid:pre-tax-first:527721",
    "grid:taxable-first:530885",
    "grid:pre-tax-first:530885",
    "grid:bracket-fill:795435",
    "grid:bracket-fill:790792",
    "grid:proportional:790792",
    "grid:proportional:795435",
    "grid:taxable-first:732687",
    "grid:taxable-first:733184",
    "grid:taxable-first:790792",
    "grid:taxable-first:795435",
    "grid:pre-tax-first:732687",
    "grid:pre-tax-first:733184",
    "grid:pre-tax-first:790792",
    "grid:pre-tax-first:795435"
  ],
  "winner": {
    "id": "grid:bracket-fill:47671",
    "policy": "bracket-fill",
    "conversion": {
      "annualAmountReal": 47671,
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
  "fingerprintSha256": "40be55dd0d48454f2d8dae0c1cd0f629cf9f559c2086e31b58887849081265ed"
} as const
