# A mix that shifts with age: the record

Built 2026-12-23 on branch `wt-mix`, from Briggsy's Build 2. RightCapital's page is Investment → Allocation Path.

## What the household gets

He enters the mix his savings move to (stocks, bonds and cash), the year they get there, and, if he likes, the year the
move starts. The plan runs each year on that year's mix. Investment → Allocation Path draws the mix by year, with a table
and both ages. The card is Goals' "A mix that shifts with age"; the page opens the same drawer. First-run setup never asks.

## The rule (`src/intake/mixPath.ts`, the one home)

- Year 0 is the plan's own first year, `startCalendarYear`, never the clock. It holds today's mix exactly.
- The start he enters is the first year that differs from today's mix; blank is the plan's second year. Each part moves by
  the same amount a year to the end year, then stays. The same year in both boxes is one change, all at once.
- An end at or before the plan's first year runs nothing, and the card says so. No mix to move from runs nothing, nor
  does a target the accounts already hold.
- Entered years: the end from the plan's second year to its last, the start at or before it. The parts add up to 100.
- Household-level, never per account (the closed register entry on per-account mixes keeps the household blend).

## The engine

- `SimulationParams.stockWeightByYear`, presence-keyed: absent is the earlier run to the byte. No new draw.
- The steady growth factor is one number or one per year (`SteadyGrowth`), so a reader that forgets does not compile.
- The brokerage yield (`TaxableYieldProfile.shift`) moves each running rate by a share of the change in B9's estimate
  between the two mixes. It never moves toward the target's own rates: that would erase the 1099 figures he typed.
- Stress Test's drop at retirement falls on the share held as the stop year opens, which is the year before's.

## Forks taken

- The what-if tray's mix lever still means one mix for life. On a plan with a path it drops the path on the copy, and the
  tray says so, before a mix is entered and after.
- Calendar years, not "years to retirement": a stop year is B9's answer for a household still working, not an entry.
  RightCapital uses years to retirement, and allows several steps; B9 has one target.
- Cash is one of the three parts everywhere but in the growth, where it still rides the bonds. "Cash that acts like cash"
  waits on Briggsy. When it comes it adds a cash share by year off the same `mixIn`, and no second saved-shape step.
- B9 counts no tax or health cost on the sales that shift a mix. The card says so; the register's Tier 0 *The sales that
  shift a mix are untaxed…* has the build.

## Proof

- Outside figures: Early Retirement Now's Safe Withdrawal Rate series, part 20 (2017-09-20), two printed ten-year glidepath
  tables, matched to the dollar through the spine and the tax loop.
- A flat path is the same bytes as none, every field, on four seeds. The spending rule's steady savings equal the loop's
  own opening savings on a path.
- Timing against the parent `d4fd6598c`, on a cloud machine and not the laptop: 9.75 s before, 9.66 s after (the median of
  four rounds of thirteen runs at 600 futures).
- The answer, at 2,000 futures: `retired` (60% stocks) 85.9 in 100 held, 85.1 moving to 40/50/10 over ten years. `date` (98%
  stocks) 61.5 to 56.3 stopping in four years, 87.1 to 90.6 stopping in ten.

## Where the saved-shape number, 26, is typed

One step for the lane. To renumber, change each of these and nothing else:

- `src/shared/model.ts`: `CURRENT_SCHEMA_VERSION`, the step list and the field list above and below it, `MixPath`'s and
  `mixPath`'s comments.
- `src/shared/scenarioCodec.ts`: the ladder header, the field-generation line under it, `versionTwentySixFieldIn`, the
  field check's comment, `checkMixPath`'s comment, and the step itself.
- `src/store/memoryModel.ts`: one comment.
- `docs/architecture.md`: the older-reader paragraph and the ladder diagram.
- Tests: `scenarioCodec.test.ts` (`WITH_V26`, the pin, the refusal, the ladder list), `scenarioFromDraft.test.ts`,
  `session.test.ts` (two), `setupDraft.test.ts`, and the floor in `schemaVersionFloor.test.ts`, in its own commit.
