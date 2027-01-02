---
title: "A new search over every starting age named 70 and 69 as the best pair, where the law's own figures make 70 and 67 last longer: the spousal benefit had been wrong in both directions since June, and a hand-worked test had held one of the faults in place"
date: 2027-01-02
phase: Try every starting age (`d11e8ac36`, `c85e15cbf`) and the spousal benefit's repair (`1c85f812c`; pricing-ledger row 32, solver 37)
modules: [src/engine/socialSecurityBenefit.ts, src/engine/__tests__/spousalStart.test.ts, src/engine/__tests__/socialSecurityBenefit.test.ts, docs/decisions/ss-computation.md, docs/plans/features/best-claim-ages.md]
tags: [search, optimizer, ranking, winner-by-hand, neighbours, social-security, spousal-benefit, claim-age, delayed-credits, early-reduction, 402q, 402k, wrong-rule, golden-test, pinned-fault, two-faults, one-formula, opposite-signs, separate-couples, statute]
---

## Problem

Social Security got a button that tries every pair of starting ages and names the one the money lasts longest with. On a made-up
couple it named 70 and 69. Worked from the law, 70 and 67 last longer. The search was right about the engine. The engine was wrong
about the law.

Two faults sat in the spousal benefit, where one full benefit is under half the other:

- **Too high.** It was paid whole beside the lower earner's own delayed credits. The law takes those credits off it. Full benefits
  of $36,000 and $14,400 a year, the lower one at 70: B9 paid $21,456 and the law pays $18,000.
- **Too low.** It was cut by the lower earner's own starting age. The law cuts it by the age the spousal part itself starts. $3,000
  a month at 70 beside $800 at 62: B9 paid $455 of it and the law pays $700.

The search's own pick showed the first. Somebody reading the search's plan against the law found the second.

## Root Cause

The formula came in June with tests worked by hand, and the hand work used the same wrong rule. One test had the lower earner start
at 62 and the other at 67, and expected the early cut. By the law that part starts at 67 and is not cut at all. So the test held the
fault in place.

A plan runs at one pair of ages, and the answer there looks reasonable. A search runs every pair and keeps the highest, so an
error that flatters one corner becomes the recommendation.

## Fix

The search shipped with those pairs left out, and the page said how many. The engine was then repaired from the statute
(`spousalStart.test.ts`: nine pairs by hand, and the regulation's own printed example), and the pairs went back in.

The repair had to be measured on two couples. One fault needs the lower earner to start early and the other needs them to start
late, so they never meet in one household. At $78,000 of spending, the first couple's odds went from 90.1 to 92.6 in 100 and the
second's from 88.4 to 85.5. One couple alone would have shown half the change and the wrong story about its direction.

## Key Insight

A search is a test of the engine along the thing it varies, and it reports faults as winners. Before a search or a ranking ships,
take the winner and its neighbours and work them by hand from the source, not from the engine and not from the old test. Ask why
the winner beats the one beside it. If the reason isn't in the law or the arithmetic, it is a fault.

When you find one fault in a formula, look for a second with the other sign. List what each needs to show up, and give each its own household.

## Also Applies To

- [[023]]: an outside figure proves the arithmetic, not the choice of rule. Here the wrong rule was in the test as well.
- [[238]]: a search that liked Roth conversions too much, because their tax was paid with money nobody counted.
- Any new lever that lets the app sweep an input it only ever read at one value: stop years, conversion amounts, withdrawal orders.
