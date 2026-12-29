# Your spending style in the stress tests, the starting ages and the Winner card

> **Built whole, 2026-12-28.** Lanes `stress-style` (the engine and Stress Test on your plan) and `stress-style-b` (the rest).

One run gives both counts: as entered, and with the style. Each page below shows both, and what the style takes off spending, in one
table that is always open (`styleTableView.ts`, `StyleTable.tsx`). A count with a style never stands without its cost.

## What reads the style

- **The engine.** A market drop in the style's first year counts as falling behind (`docs/architecture.md` §7.8). The out-of-pocket stress
  raises the part that can't be cut.
- **Stress Test on your plan.** Where the answer reads the style (`barsReadStyle`), every bar does, at the answer's own stop year.
- **Stress Test on a what-if.** Every bar keeps the style the what-if's own copy holds, at your plan's headline year or the year the what-if
  sets (`whatIfCopy`). It is the run Probability's ring makes of the same what-if. Where a what-if changes spending, its cuts are shares of its
  own spending.
- **Social Security, Summary.** The odds under each choice, at the answer's own stop year. The dollars, the order and the leader stay as
  entered, at the entered stop year, and the notes name both years. Comparison and Every age stay as entered, and each says so.
- **Tax Strategies, under the Winner card.** This strategy and your plan, off Probability's own reading of the pick (`pickBesidePlan`). The
  ranking, the dollars and the card's own counts stay as entered, and the card says which counts those are.

Where the style is not read, each page's figures stay as entered. Stress Test and Social Security's Summary then say why this plan's
answer reads none: it wasn't worked out, or only the essentials have a date. Comparison and Every age read none in any state, so that is never
their reason (`claimsRuleScopes`).

## Rules that hold

- Nothing is ranked by a count with a style: a choice could win by forcing more cuts.
- `styledHalfOf` (`whatIfRun.ts`) turns one run into its count both ways, and `styleCells` turns that into a row. Never write a second one.
- `styleCost` prints the cuts wherever a future has one. `stylePrice` hides them where the count is lower.
- No count from an older answer shows on Social Security's Summary or under the Winner card: it can hold another style or other settings.
- A new page that shows the count needs its row in `src/ui/__tests__/styledHeadline.test.ts`.

## Left as entered on purpose

Health Care's two care bars, Calibration, Cash Flows' tables, Maps and the plain Analysis charts. Each says so.
