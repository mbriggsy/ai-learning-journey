# The must-fix list (step 8): its order, sizes and sources

> Written 2026-12-19 (b9-140). The growth figures and where each was read: [health-cost-growth.md](../../research/health-cost-growth.md).

Done: item 4 (the Social Security statement), `2f192d2b7`.

## 0. ✅ The price path (done 2026-12-19; it went first: it makes his answer wrong, and items 1 to 3 stand on it)
`medicareCostTrend.cpiNearTermAvg` 3.2% -> 2.41%. Size: half a day, nearly all of it test figures worked by hand from the old rate.
- Re-derive each pinned figure from the source, never by pasting what the engine now prints (DND 012).
- New pricing-version row 24 (tax, stateTax with its states, aca, medicare, contributions), `SOLVER_CODE_VERSION` 29, vintage `medicare-trend-2026b`.
- Docs that state 3.2%: architecture, the Medicare trend research and spec, the register's Medicare-aim entry (3105 on).
- Look again at words and frames on the seeds whose date or odds move.
- Identity line: predicts every key with a year after 2026 that reads a price, a Medicare bill or a loan.

## 1. ✅ Marketplace premiums (done 2026-12-19; register: *Repaying too much marketplace discount at tax time…*, once *Pre-65 health insurance is priced with no cost growth*)
- Built as one sourced table, `marketplaceCostTrend`: KFF's published 2027 rise (12.7%, 10.0% over prices), CBO's 2.2% a year over prices to 2036,
  then easing to the Trustees' health-sector rate (1.9% by 2050, 1.7% by 2100).
- The law's other half is in the same table: the household's required share grows by premiums over GDP per person, 0.94% a year (10.22% becomes
  11.0% in 2035). Rev. Proc. 2014-37 §4.02 names that income measure and Rev. Proc. 2026-26 §2 keeps it.
- The engine owns the growth (`marketplaceGrowthFactors`, `acaTableForCoverageYear`); intake multiplies it into both price lists
  (`marketplacePriceByYear`), and the health page's conversion tile reads the same builder.
- Next year's published rise is ADDED to `publishedSteps`; never replace an earlier one.
- Lean, the cautious side: a quote typed late in 2026, or updated in a later year, grows from the plan's build year.

## 2. ✅ Out-of-pocket, drug plan and supplement (done 2026-12-19; register: *Out-of-pocket medical costs and Medicare's drug-plan...*)
- Built as one sourced table, `personalMedicalTrend`.
- Drug plan and supplement: one factor a year on each person's figure (`medicareExtrasGrowth`), weighed as the typical $243.99 is made up ($38.99 of
  drug plan). The drug plan follows the Trustees' base premium by year, its 2030 jump included; the supplement follows Medicare's cost sharing per
  person, a stand-in, and the app says it is an estimate. The typical figure reads 16% higher by 2030, 24% by 2035 and 71% by 2050.
- The typical figure is a 2026 price, so a plan built later starts from it grown and repriced to its own year (`typicalExtrasMonthlyFor`).
- Out-of-pocket: +1.6% before 65, the cost-sharing path from 65, each person on their own age. Only the growth above the entered figure is added to
  spending (`medicalGrowthReal`), on the path the loans ride; the survivor's spending line is read without it.
- The lean left, rosy and small: a working year's one flat cost holds the entered figure ungrown.

## 3. ✅ Brackets and the standard deduction (done 2026-12-19; register: *Tax brackets and the standard deduction keep...*)
- Built as one sourced ratio, `chainedIndexGap`: 0.28% a year less after inflation, CBO's February 2026 forecast of the chained index
  against CPI-U (BLS measured 0.24 against CPI-W since 2000; the forecast is the cautious end).
- One reader, `taxCore.chainedIndexShare`: the brackets, the deduction with its age addition, and the gains lines. 2026 is untouched.
- The solver's bracket anchors walk each bracket by its place in the table and read every window year's own top.
- **Step 4: built 2026-12-23, as this bullet asked.** The table is keyed by year (`federalTaxTablesByYear`), and each row comes into the plan's own
  dollars (`priceIndex.frameDollarsPer`), so 2027's joint 12% top reads $101,601 in a 2026 plan and $104,050 in a 2027 one. Why it was not a plain retype: the shrink itself starts again from the new `TAX_YEAR`, but the price path's anchor stays 2026, so a
  2027 figure typed in as printed reads 2.41% too wide in every later year (joint 12% top $104,050, where $101,601 is right), and a plan's 2026
  year would read 2027's table. Key the federal table by year, and divide each row by its own year's price level, as `fplForHousehold` does for
  the poverty line. Pin both: 2026 reads the 2026 table, and 2027's top reads $101,601.

The basis: section 0 was sized at half a day and took about an hour and a half on 2026-12-19, most of it three helpers redoing about 150 test
figures side by side. Items 1 and 2 add a table and its readers to the same kind of test work.

Stop rule: any item that reaches double its size gets a cut brought to him, not another round.
