# Your spending style in the stress tests

> **What is left (2026-12-28, lane `stress-style`):** units 3, 4 and 5 below. Units 1 and 2 are on `ready/stress-style-1`. The brief, with
> every trap and fork, is `git show origin/tower/stress-style:projects/the-back-nine/docs/tower/stress-style.md`.

## Built

- **The engine.** A market drop in the style's first year counts as falling behind (`docs/architecture.md` §7.8). The out-of-pocket stress
  raises the part that can't be cut.
- **Stress Test on your plan.** Where the answer reads the style (`barsReadStyle`), every bar does, at the answer's own stop year. The table
  under the chart gives each count both ways and the cuts (`StressTable`, `styleCost`).

## Left, in this order

1. **Unit 3, Stress Test on a what-if,** with the what-if's own style. Today its bars leave the style out and the page says so.
   - `stressRunFor`'s last argument, `whatIfCopy` and `stressSubject`'s what-if arm all pass `false`. Turn the three together, or the drop's
     year, the offers and the bars use different stop years.
   - `styleToken` and `stressKey` read your plan's style only. The what-if's own style has to be in its key too.
   - `stressView` takes `styled` as your plan's whole reading. The what-if has no such reading: build the pair from its `unstressed` run
     (`styledHalfOf`), and take the draft, the style and the stop year from the what-if's copy.
   - The cuts of a what-if that changes spending are shares of its own spending: the price base is `'what-if'`, never `'plan'`.
   - A what-if can drop the style, or hold one your plan doesn't. Each then reads its own way.
   - Words that go when it is read: `stressRuleScopeWhatIf`. They stay where the what-if's style is not read.
2. **Unit 4, Social Security Summary's odds:** retired first, then working. `floorceiling` is the seed; `budgetguardrails` has no claim
   choice left. Never rank the choices by the count with a style.
3. **Unit 5, the Winner card's line,** through `pickBelowPlan`'s reading, so it can never disagree with Probability.

Each unit needs one fresh reader, pictures at both sizes, and a host row in `styledHeadline.test.ts`.

## Worth knowing

- `styledHalfOf` (`whatIfRun.ts`) turns one run into its count both ways. Use it; never write a second one.
- `styleCost` prints the cuts wherever a future has one. `stylePrice` hides them where the count is lower.
- Don't edit files while the fit harness runs. Its pages reload, and a date seed then fails as "the chart never drew".
