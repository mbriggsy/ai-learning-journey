---
title: "The finish plan: version 1"
doc-type: plan
status: building (Briggsy's go, 2026-12-18)
created: 2026-12-18
---

# The finish plan: version 1

**Done means:** Briggsy's real plan runs in its permanent home on his laptop, with 2027 tax numbers, and no known error that
changes his answer. It says when each of them can stop, and what to do with the money after that.

There is no target date until step 7 is sized (his ruling, 2026-12-18: "less worried about dates. Just that we have a plan to finish").

The rules this plan runs under are in the project `CLAUDE.md`, *The finish plan*. This page holds the steps.

## The work, in order

Sizes are full-speed days, the pilot's guesses. A step that reaches double its size stops and goes to Briggsy with a cut.

| Step | What | Size | Status |
|---|---|---|---|
| 1 | **Wrap up gap 9.** Build the last fix (B2) and its tests (part D), then the no-style proof, `pnpm build` and `pnpm verify:csp`. No rounds 2 and 3. | 1 day | **done 2026-12-18** (`71e8979b4`, `eef04ab22`) |
| 2 | **Rewrite pass.** The screens print 901 different sentences on the plans read, and 270 run over 20 words. Those first, by the five word rules. | 1 to 2 days | **done 2026-12-18** (`6b2499d25`, `a0dcd0633`, `f16c6be21`, `5a3d7b8d9`, `0da8f1d05`) |
| 3 | **Briggsy's sit-down.** 30 minutes with his real numbers, nothing saved. The pilot writes down what looks wrong, confusing or missing, and checks that no year draws from a retirement account before 59½. | his 30 minutes | under way: all 42 of his notes are built. Left: the checks on his complete plan (`TODO.md`, *Waiting on Briggsy*) |
| 4 | **2027 update.** The yearly tax figures, then the marketplace health insurance law's re-check. | 1 day | the figures built 2026-12-24 (`d6786031e`), and nothing has to land on January 1. Left: the marketplace-law pass, from noon on January 3 and before 2027-01-06 00:00 UTC, and its promote |
| 5 | **Separate stop years and a smaller job.** The household says who works longer, for how many years, and what a smaller job pays. The date counts it. It can also say no retirement account is touched before 59½. Left blank, today's answer does not move. | 3 to 6 days | **done 2026-12-18** |
| 6 | **The readings a working couple is missing.** How the survivor would fare, how many futures run out at each age, and the range of health costs. Retired couples have all three. | 1 to 3 days | **done 2026-12-18** |
| 7 | **The withdrawal strategy for a working couple**, below. | about step 5's size, which took 4.5 hours | **done 2026-12-19** (his go 2026-12-18, the quarter-point rule included): [its plan](features/working-strategy-build-spec.md) |
| 8 | **The must-fix list**, below. | 2 to 4 days | **done 2026-12-19** |
| 9 | **Ship.** Build the permanent home, put version 1 in it, and he saves his real plan. | 1 to 2 days | the home built 2026-12-19, the door and the save walk 2026-12-23; his first real save comes after step 4, and never before January 1 (his ruling, 2026-11-20) |

**Where each step's detail lives.** Step 4: `TODO.md`'s *Dated* table. Step 5:
[separate-stops-build-spec.md](features/separate-stops-build-spec.md), which closes the register's *Two working spouses always
stop work in the same year…* and *Pay is one steady figure all the way to the stop date…*. Step 6: the register's *The working household's readings at its date…* and *The date route never shows how a survivor would
fare…*. Step 9: U24 in [5-workbench-plan.md](5-workbench-plan.md), and `TODO.md`'s
*Before his first real save*.

## The withdrawal strategy (step 7)

Added by Briggsy on 2026-12-18: "we need a withdrawal strategy." The app recommends which accounts to draw from and when to
convert to Roth, for a household where someone still works. His goals for it:

- **60 to 65:** keep taxable income low enough to get help with health insurance.
- **65 to 75:** get ahead of required withdrawals, if they would be a problem.
- **Throughout:** pay the least tax overall.

Its design and size are [working-strategy-build-spec.md](features/working-strategy-build-spec.md) (2026-12-18); he sees both before any
building. What was known before it:

- It builds on the search all-retired households have. That search tries one withdrawal order for life and one Roth window, so
  changing the approach by age is new work. Its register entries: *Date-route recommend-second parity…*, *The date route's
  Tier-1 key is unruled…*, *The solver never proposes a line plan…*, *A Roth conversion comes from every pre-tax account by a set split…*.
- It comes after step 5, because it has to know when each of them stops.
- Measured 2026-12-18 at the final tier: the withdrawal order alone moves a stop year's odds by 1.7 points at most on two working
  seeds (`tablewidest`, `datesavedfourbuckets`, four orders each), where one more working year adds about 3 to 6 around 2032. Roth
  conversions and tax paid were not measured.

## The must-fix list (step 8)

The sit-down adds to it. Its order, sizes and sources: [health-cost-growth-build-spec.md](features/health-cost-growth-build-spec.md). First, found
2026-12-19: ✅ the price path ran 3.2% a year to 2035 where the Trustees' own index runs 2.41% (it made every answer wrong, so it goes in). Then, by register title:

- ✅ *Pre-65 health insurance is priced with no cost growth…* (done 2026-12-19)
- ✅ *Out-of-pocket medical costs and Medicare's drug-plan and supplement premiums never grow…* (done 2026-12-19)
- ✅ *Tax brackets and the standard deduction keep their full 2026 value after inflation…* (done 2026-12-19)
- ✅ His sit-down, note 8: each fund and stock line on a brokerage account asks its own cost basis (done 2026-12-19)
- ✅ *The Social Security statement's default figure assumes continued earnings…* (done 2026-12-19)
- ✅ His sit-down, note 7: setup keeps every entry, Next never stops him, and the app has one permanent address (done 2026-12-19; it was U24's first step, pulled forward from step 9)
- ✅ His sit-down, note 1: Social Security asks the age you'll start, not the year (done 2026-12-19)
- ✅ His sit-down, notes 2 to 6: an account lists its funds, stocks and cash, takes a name, and says what the plan does with dividends (done 2026-12-19)
- ✅ His sit-down, note 6's what-if: one single stock falls by half or to zero (done 2026-12-19; the Act 5 plan's U21)
- ✅ The what-if comparison on Probability says the finer count beside "X of 10" (done 2026-12-19; his go, the same day: "Let's fucking add it bro"). A couple whose savings last in 96 in 100 futures, and 93 in a what-if, read "Both read 9 of 10." and nothing more. The big number stays "X of 10". The finer count comes from the same run as the ring above it, on both sides

## The build menu, beside the steps

Beside the nine steps, Briggsy picked RightCapital features from a menu (46 on 2026-12-21, one more on 2026-12-24), and they run
alongside, not after. Each one's record is in [features/](features/README.md).

| His pick | Count | What |
|---|---|---|
| Ordered | 47 | 45 are built (2026-12-24). Two are off: *The alternative minimum tax*, measured and left out on his word (2026-12-25), and *More kinds of investments*, by his answer |
| Started on his general go | 1 | *Your spending style in the stress tests* (2026-12-28, under his go to keep building while he is away; he has not ordered it by name). Built whole: Stress Test on your plan and on a what-if, Social Security's odds, and the counts under the Winner card ([the record](features/stress-style.md)) |
| Started on his general go | 1 | *Downsizing or moving* (2026-12-28; he has not ordered it by name). What each home costs a year is typed on the home sale and follows it, and the sale pays off its loan ([record](features/downsizing.md)) |
| Marked No, built since, and he kept it | 1 | *Fund and adviser fees* (built 2026-12-28 while he was away, since a blank answer read a little too good; "Cool on the cost thingy", 2026-12-29). Blank changes nothing |
| Marked No, ordered since | 1 | *Pay that changes* (2026-12-29: "I guess having the pay cut feature wouldn't hurt"). Built the same day; it goes live in January, after early deaths |
| Ordered by him, not on the menu | 1 | *A typed retirement age for each of them* (2027-01-01: "I want to add retirement ages"). The plan runs on the ages he types, and B9's own earliest year goes ("Let's drop it"). Planned 2027-01-01 ([the plan](features/typed-stop-ages.md)); the build is next |
| Later | 12 | each waits until he orders it |
| No | 16 | not built |

## After version 1

Built only if he misses them: the rest of the plan's own years after a run-out (what is left of U15b, and U16 to U18, in
[its plan](features/after-run-out-phase-b-build-spec.md)), and the
10% charge before 59½ (its plan is written).
