---
title: Social Security — try every starting age
doc-type: record
status: built
created: 2026-12-23
derives-from: [docs/product.md, docs/plans/rightcapital-map.md]
---

# Try every starting age (Retirement → Social Security)

A press tries every pair of starting ages the two of you can still choose, and names the pair your money lasts in the most futures with,
beside your plan's own ages. Nothing in the engine, the saved plan, the pricing ledger or the solver changed.

Code: `src/ui/screens/retirement/agesSearch.ts` (the pairs, the choice), `agesView.ts` (the words), `useAgesSearch.ts` (start and stop),
`src/store/runPool.ts` (its workers). Tests stand beside each.

## What is tried

Whole ages 62 to 70, never one already passed (on a plan opened in a later year, as of that year), for each person with a benefit who has not started: 81 pairs at most. Each is the plan with those ages, through the
what-if runner the page's fixed choices use: the same stop year, withdrawal order, Roth conversions and Social Security cut, and **no spending
style** (an age that forces more cuts would win by them).

**Three kinds of pair are left out, and the page says which and how many.** The first two arise only where one full benefit is under half the other. The register's
*A spousal add-on is counted at the wrong age…* has the engine's fix; when it lands, those pairs come back in.
- *The spousal add-on counted too low:* the lower earner starts first, before full retirement age.
- *The spousal add-on counted too high:* the lower earner starts after full retirement age. Before these were left out, the search named 70 and 69 for a couple where the law's figures
  make 70 and 67 last in more futures.
- *A spouse with no benefit of their own starting first:* the law pays a spousal benefit only once the other person has started. This one stays.

Where the plan's own ages are such a pair, B9 has nothing sound to compare with, so it says that and does not search.

## How the pair is chosen

1. Every pair at 2,000 futures on a second set (`deriveSeedB` of the plan's seed). A pair goes on if it is within 1 future in 400 of the top, or if the futures
   where only one of the two lasts could explain its gap (3 standard errors). The plan's own pair always goes on.
2. Those at 16,000 futures, on the same second set.
3. If the plan's own ages are within 1 in 400 of the top (`workingTieTolerance`), they stand.
4. Otherwise one pair is chosen. **All retired:** the top itself; lifetime Social Security breaks an exact tie only. D1 (`docs/product.md`) never trades a retired
   plan's odds for dollars, so the brief's "most dollars within 1 in 400" was not used there. **Someone still working:** of the pairs within 1 in 400 of the top that
   also beat the plan by more than that, the one that pays the most lifetime Social Security, and the page names the top pair too.
5. The chosen pair and the plan's own run again at 16,000 on the plan's own futures. The pair must beat the plan by more than 1 in 400 there too, and its bar must not print a lower
   count than the plan's. If not, the plan's ages stand and the page says another pair was ahead only once.

The ranking counts full spending on every plan (D1 never ranks on the essentials). The table shows step 5's counts. On a retired plan the page's bars use 2,000 futures, so the two can
differ a little; the page says so.

**The page is one frame at his window.** What was left out, what the count leaves out, and any sentence a figure can't be read without stay in sight under the table; the rest is
in one closed row, "How B9 compared these ages". The note under "on their own, each year" is always in sight, the year work stops where it is not the plan's own date, and the note on the two
counts where another column prints more futures than the first. `agesView.test.ts` checks that no sentence is lost between the two. The phone prints every note in one list.

## The lane

A search makes workers of its own, half the solve pool's number, and ends them when it finishes. It touches no epoch and never resets the main worker, so it can't cancel a recommendation or a date
search. Cancel, any edit, a new answer and a lost worker each end it with no half answer. It is never saved and never starts by itself. Without workers a press says B9 can't, since it would hold the page still.

## Proof

**The quick first look loses nothing.** Every pair at 16,000 futures on six made-up couples, against the short way (2026-12-24). "Top group": within 1 in 400 of the top.

| Couple | Pairs | Counted in full the short way | Top group | Lost by the short way | Top, and the plan's own (of 16,000) |
|---|---|---|---|---|---|
| Retired | 30 | 6 | 3 | none | 70/69: 14,650; 67/67: 13,612 |
| Retired, 12% more spending | 30 | 7 | 2 | none | 70/69: 11,203; 67/67: 10,230 |
| Retired, marketplace years | 81 | 15 | 4 | none | 70/69: 14,798; 67/67: 14,398 |
| The same, one with a small benefit | 61 | 12 | 3 | none | 70/68: 14,146; 67/67: 13,795 |
| Still working | 81 | 4 | 1 | none | 70/70: 14,531; 67/67: 13,791 |
| Still working, starting at 62 | 81 | 9 | 3 | none | 70/65: 15,046; 62/62: 13,782 |

(The fourth couple ran before the pairs counted too high were left out; its count of pairs is now smaller.)

**By hand.** The survivor figures for one couple's four corner pairs (62/62, 62/70, 70/62, 70/70) are worked in `agesSearch.test.ts` from 42 U.S.C. §402 (govinfo.gov, 2023 edition, opened 2026-12-24) and from
SSA's page text as a web search returned it that day. ssa.gov was closed to the build machine, so nobody has checked them against its pages.
