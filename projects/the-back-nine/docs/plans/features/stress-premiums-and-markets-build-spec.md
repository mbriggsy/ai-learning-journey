# Higher premiums in a stress test, and three more market stories (built 2026-12-24)

**Health premiums, a bar on Retirement → Stress Test.** Every health premium B9 charges costs 10% to 100% more, starting at 20%.
- The stress is one writer in `src/intake/stress.ts`. It raises the marketplace premium and the benchmark plan's together (the law sizes the
  discount from the benchmark), each person's premiums beyond Part B, and the premiums inside a working year's cost (the part and the total).
- Part B and Medicare's income surcharge are priced in the engine, so they take one factor, `SimulationParams.medicarePremiumFactor`: absent, no
  code runs. `docs/architecture.md`'s table of stress inputs has its row.
- Long-term care, medical costs he pays himself, and premiums counted inside his spending stay. A working cost held as one total has no premium
  part to raise. The tray says all three.
- The bar can stand above his plan: with a plan cheaper than the benchmark, the discount grows by more than the premium.
- Two drafts with one working total and different premiums inside build one plan and two copies, so the stress joins `readsBeyondAnswerKey`.
- The size is a slider's, not a forecast. No sentence says what premiums have done.

**Three more markets, on Cash Flows, Comparisons, Savings and Retirement Details.** Strong, flat and crash: the rules, what each may say and why are in
[`workbench-one-future.md`](../../decisions/workbench-one-future.md) §1.
- `src/ui/workbench/markets.ts` has the ids, `marketWords.ts` the picker's list and the captions (one exhaustive switch each), `marketRows.ts`
  the runs: one request, on its own lane, only while a market is picked. `marketName` in `copy.ts` is the one name in a sentence.
- Typecheck does not catch a leftover `=== 'steady' ? … : rough`. A new market is checked by reading each page in it.

**Not built.** A rough market that starts when work stops: what the working years run on first is not settled (the register's closed entry on the
two named futures). Care costs in the premiums bar: care is not a premium, and one bar that moves both explains neither.
