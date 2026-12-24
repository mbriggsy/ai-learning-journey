---
title: "Spending by year: a purchase in any calendar year, and when retirement spending starts"
doc-type: plan
status: both features built
created: 2026-12-23
---

# Spending by year

Two features from Briggsy's menu, Build 2 (2026-12-21), which are RightCapital's. This is the record of what was built and why.

**What he gets:** he can put a car or a trip in any calendar year, before or after he stops working, and B9 charges it that year and
counts it in his date. If the two of them stop in different years, he can say Retirement expenses start at the first stop. A plan that
leaves both blank gets today's answer to the byte.

## The saved shape (version 30, one step for both)

- `CurrentScenario.purchases`: a list, absent when there are none. Each has a stable id, a name, a calendar year, an amount above $0 in
  today's dollars, and may repeat (`everyYears` 1 to 50, `throughYear`) and rise at its own rate. A blank repeat means once, so 1 is the
  only way to say "every year"; a budget line refuses 1, because there a blank means every year.
- `LaterStop.spendingStarts`: `'first-stop'` or `'second-stop'`. Absent means nobody has answered, and runs as the second stop. The two are
  kept apart because a choice B9 made is never shown as his answer. `laterStopFor` takes `'second-stop'` off, so a run sees `'first-stop'` or
  no field.
- A year before the plan's first or past its last is never refused: a plan must not become unopenable as years pass.

## Feature 1: a purchase

- **Charged** the loans' way (`purchasesReal`): inside spending in a year the run draws for, its own line on the pay check in a working
  year. A death never shrinks it, a spending style never cuts it, and it counts in the essentials-only odds. The date search never moves it.
- **`oneOffPurchasesReal`** is the part that does not come every year. Two figures a rule sets once and keeps leave it out: the cap on a
  saved left over, and Guardrails' starting share. A yearly cost stays in both, as a loan does.
- **After the money runs out** a purchase is inside Spending and Shortage, counted once. No column shows it apart there, and a note says so.
- **A purchase explains its own short year only**, never the short years after it. A yearly one explains them.

## Feature 2: when retirement spending starts

- **Engine:** `AccumulationParams.retirementSpending` (`fromYear`, `premiumsReal`), written per tested stop by `buildCandidateParams`. The
  budget is never compiled again: only the year its own years count from moves (`budgetYearZero`, shared by the year loop and the
  containment gate).
- **A year between** has a living worker at or after `fromYear`. It stays a working year: pay, taxes, the earnings test, deposits and cover
  are untouched. Its cost is the year's retirement spending, with medical growth and the survivor's share, in place of the working-year cost.
  Loans, care and purchases stay their own lines.
- **Health premiums** entered apart are added back while the later job covers them both. With no cover for both, marketplace cover or
  Medicare is charged from the first stop, so they are not.
- **Pennsylvania's tax on pay** lives inside the working-year cost, which a year between does not read. There the run charges it on gross
  pay (`stateTaxedPay`). A state B9 does not price, a city tax and other costs taken from pay go on Goals as a purchase every year with
  a last year, never into Retirement expenses, which run for life.
- **Pages** count a budget line's years from the run's own `fromYear`, or from `yearsToSpending` where they hold only a draft.
  "The first year nobody works" keeps its one meaning.

## Choices, each with its lean

- Blank stays the second stop. RightCapital's default is the first.
- A year between charges full spending on both counts, as every working year does, so the essentials-only date reads late (the careful side).
- The spending style starts when nobody works. The years between spend as entered.
- After a death in a year between, the premiums are held whole (the careful side).

## A plan that moves to a new year

A purchase keeps its calendar year when the plan's first year rises (`asOfYear`), and so does the start of Retirement expenses, which counts
from a stop. A payment in a year the move passes is never charged by the moved plan, so the balances drawer asks about each one before he
saves (`purchasesLeftBehind`). A purchase's cost joins the dollar figures the move tells him to check (`figuresToCheck`).

## Not built

A purchase paid with a loan. A purchase as a what-if is built ([the what-if tray's record](what-if-levers-build-spec.md)); a purchase
already in the plan is still changed under Profile → Goals, never in the tray.
