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

## 1. Marketplace premiums (register: *Pre-65 health insurance is priced with no cost growth*)
- Growth above prices: CBO's benchmark for one fixed age, so the app's age curve is not counted twice. +2.2% a year from 2027.
- The household types today's quote. A plan made in 2026 sees 2027's rise, which is already known: +12.7% on KFF's final rates (not a
  government source). Decide: the cautious reading takes it, with its source named.
- After 2036: glide toward the Trustees' health-sector rate (+1.9% by 2050). One table, sourced.
- THE LAW'S OTHER HALF: the household's required share rises by premium growth over income growth (26 USC 36B(b)(3)(A)(ii)). Grow it with the
  benchmark or the discount comes out too generous. Premiums outgrow GDP per person by 0.9% a year, 2027 to 2034 (CMS tables, derived).
  **Settled 2026-12-19: the income measure is GDP per person.** Rev. Proc. 2014-37 §4.02 names it, and Rev. Proc. 2026-26 §2 keeps that method,
  changing only the premium measure (since 2026, HHS's, which counts individual-market premiums). Check: 9.5% x HHS's 2027 premium growth since
  2013 ($8,919 / $4,715) over GDP per person's (CMS Table 1, $93,752 / $53,279) gives 10.21%, against the printed 10.22%; personal income gives 10.05%.
  Going forward (CMS Tables 1 and 17, 2026 to 2034) premiums outgrow GDP per person by 0.94% a year, so the top share reaches about 11.0% in 2035.
  The second, larger adjustment (36B(b)(3)(A)(ii)(II)) stays off while the failsafe holds; the IRS says it holds for 2027.
- Hook: the engine owns the ratio, intake multiplies it into the two yearly arrays (the map's D1). Fix `healthSheetChrome.ts:806`, which reads
  today's quote for a later year.
- Size: about 2 hours of session time.

## 2. Out-of-pocket, drug plan and supplement (register: *Out-of-pocket medical costs and Medicare's drug-plan...*)
- Drug plan: the Trustees' base premium by year, with its 2030 jump. Supplement: no official forecast exists; the closest official measure is
  Medicare's cost sharing per person (+1.7% to 2035, +2.3% to 2050, +1.4% after). Say it is a stand-in.
- Out-of-pocket: +1.6% before 65, the cost-sharing path from 65. Only the growth above today's level is added to spending.
- Trap: a plan with out-of-pocket money must keep its survivor spending line (map, D3).
- Size: about 2 hours.

## 3. Brackets and the standard deduction (register: *Tax brackets and the standard deduction keep...*)
- Measured: at a quarter point a year the odds fall 0.6 points at most, on 23 of 37 retired seeds.
- The gap: 0.24 a year since 2000 (BLS, worked out from both indexes); Social Security's actuary uses about 0.3.
- Re-measure on the corrected price path, then one ratio in `taxCore` for brackets, deduction with its age addition, and the gains lines.
- Size: about 1 hour.

The basis: section 0 was sized at half a day and took about an hour and a half on 2026-12-19, most of it three helpers redoing about 150 test
figures side by side. Items 1 and 2 add a table and its readers to the same kind of test work.

Stop rule: any item that reaches double its size gets a cut brought to him, not another round.
