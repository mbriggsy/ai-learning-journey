# Health cover before 65: what was built, and what was not (2026-12-24)

The short record of `lane-health2`'s first ready. The code's own comments hold the detail: `healthcareStreams.composeCover`
(the two price lists), `healthcareStreams.cobraInYear` (COBRA's years), `acaRegime.discountRulesInYear` (does the discount reach
a year), `healthOverlay.premiumsByPerson` (who pays what), `intakeMap.coverInputs` and `ownMarketplaceCover`.

## What he gets
1. One of you has stopped, before 65, with cover of their own while the other works: B9 answers. It charges that person's own part
   of the price in the working years. The marketplace discount counts both people's income, the stopped one's interest and
   dividends included. If they could join the plan at work, there is no discount while that work goes on.
2. Each person under 65 has one of four kinds of cover before Medicare: marketplace, a former employer's plan, COBRA and then
   the marketplace, or another plan at full price. A plan off the marketplace never gets the discount.

## The law it rests on
- 26 U.S.C. §36B(c)(2)(B) and (C), 26 CFR §1.36B-2(c)(3): someone who COULD join a spouse's plan at work gets no discount, unless
  covering the family costs over a set share of income (10.22% in 2027). Turning the plan down does not help.
- 26 CFR §1.36B-2(c)(3)(iv): a former employer's plan or COBRA blocks the discount only while ENROLLED.
- §36B(b)(2)(A): the discount is capped at the MARKETPLACE premium.
- 29 U.S.C. §1162(2)(A)(i): COBRA lasts 18 months after a job ends, for the worker and the spouse.
- 42 U.S.C. §1395p(i): neither plan is cover from current work, so neither delays Medicare.

## Forks taken
- Whole years. A year that is part COBRA is charged at the dearer of COBRA and the marketplace, with no discount. A stop in the
  past is known only to the year, so its COBRA years are all part years.
- The year someone turns 65, with their birth month in: that same plan's price for the months before the birthday, then Medicare. COBRA's
  second year is COBRA's own price where those months are six or fewer and the stop is known to the start of a year; otherwise the
  dearer of the two, as any part year.
- "Could they join?" is one yes or no. B9 never asks what that plan costs, so a Yes can leave the discount too low; the card says so.
- No third price list. Where one is on the marketplace and one is not, the benchmark is held at the marketplace plan's own price,
  so the discount can never pay for the other plan. It leans gloomy, by up to the household's own share of the benchmark.
- A typed $0 benchmark on a plan that is all marketplace keeps the discount's limit, as before: its answer must not move.
- Changing who the two marketplace prices are for empties them: they are one quote.
- Another plan's price grows with marketplace premiums. Another plan at full price also rises with age, on the marketplace's own curve and
  January 1 ages: the law's age rule covers health insurance sold to a person or a family (45 CFR 147.102(a); `marketplace-age.md` names what is outside it). COBRA and a former employer's plan are
  group plans and take no age curve (`marketplaceFigures.otherPlanAgeStep`).

## Not built, and which way each leans
- HSA money can pay COBRA premiums tax-free (26 U.S.C. §223(d)(2)(C)(i)). B9 pays them from savings: gloomy. A former employer's plan
  or a marketplace plan before 65 can't be paid that way, except while drawing unemployment.
- Moving the plan to a new year can add one COBRA year for a stop now in the past, at the dearer price: gloomy.
- Someone at 64 on COBRA until Medicare is still asked for the two marketplace prices, which the run may not read.
- COBRA's 29- and 36-month cases (disability, a death or divorce, the worker already on Medicare): gloomy or neutral.
- An employer with fewer than 20 workers is outside the federal rule, and a state's can be shorter: rosy there. The card says it.
- An old employer's reimbursement account blocks the discount unless he opts out: rosy, never asked.
- The stopped one's interest and dividends drop out once the other stops: rosy, the register's *Investment income is asked only of
  whoever still works…*, still open for the rest.
- "Will that job's health plan cover you both?" (a later job): a No that means "it could, but we won't" loses the discount in law. B9
  gives it: rosy.
- After the money runs out in a working year, that year's premium for the stopped one is not priced, as no working year's is.
