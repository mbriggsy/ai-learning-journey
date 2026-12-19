# Health-cost growth: primary sources (read 2026-12-19)

> Read 2026-12-19 for the finish plan's step 8 ([the plan](../plans/features/health-cost-growth-build-spec.md)). Section 0 is settled: the price path was corrected to 2.41% the same day.
> The downloaded files are in the session's record folder, not the repo.

READ = I opened the document or data file. DERIVED = my arithmetic on READ figures. UNVERIFIED = seen only in a search summary. Trustees pages are printed pages (PDF page = printed + 6). Downloads sit in `sources\` beside this file.

## 0. Stop first: the app's 3.2% price rate looks wrong
Table II.D1 (p.23) does print CPI 3.2 for 2026-2035 (the 2025 edition prints 3.2 for 2025-2034 too). The same report's other series rule it out as the yearly price path.
- **Proof (DERIVED).** The Figure II.F2 data give the average SMI premium in constant 2025 dollars: $224.245 (2026), $341.535 (2035). 2026 in nominal dollars is $202.90 + $27.22 = $230.12, so 2026 prices rose 2.6%. At 3.2% a year after that, the 2035 premium is $465.35. Less Part B's $360.60, Part D would average $104.75. The base premium is only $77.81, and p.211 says the average paid "will continue to be somewhat less than the base". At 2.4% it is $73.28, which fits.
- **Implied path (DERIVED, Table V.D1 nominal over Figure II.F2 constant dollars):** 2.64% (2026), 2.46%, 2.40%, 2.41%, 2.37%, 2.36%, 2.38%, 2.37%, 2.38%, 2.37% (2035). **2026-2035 average: 2.39%.** It tracks the CPI-U line in NHE Table 1, not its GDP deflator.
- **Effect.** By 2035 the app's price level is 7.4% too high (1.328 against 1.237). Part B's 2035 premium in 2026 dollars is $291.6, not $271.6; real growth is +4.1% a year, not +3.3%. That error is rosy for Part B. It runs harsh for tax lines frozen in dollars.
- **Not closed.** The yearly CPI-W table (2026 OASDI report, Table V.B1) is on ssa.gov, which refused me (403). The report does not name II.F2's deflator. I cannot say what the 3.2 measures.

**So use the REAL rates below, each deflated by its own source's prices. Do not deflate these nominal paths by 3.2%.**

## 1. Marketplace premiums, pre-65
| Source (READ) | Printed | Nominal/yr | Own CPI-U | Real/yr (DERIVED) |
|---|---|---|---|---|
| **CBO Feb 2026 baseline**, benchmark premium, age 21 | $5,880 (2026), 5,950, 6,180, 6,460, 6,860, 7,170, 7,460, 7,720, 8,120, 8,520, $8,850 (2036) | 4.17% 2026-36; **4.51% 2027-36** | 2.30%; 2.27% | +1.83%; **+2.19%** |
| CBO 2026 Premium Growth Model, age and sex held fixed | $8,987 (2026) to $14,228 (2036) | 4.70%; 4.64% from 2027 | same | +2.35%; +2.31% |
| Same model, ageing left in | $9,229 to $15,131 | 5.07% | same | +2.71% (do not use) |
| NHE 2025-34 Table 17, private insurance per enrollee "(excluding Medigap)" | $9,222 (2026), $9,659 (2027), $13,155 (2034) | 4.54%; 4.51% from 2027 | 2.41%; 2.40% | +2.08%; +2.06% |
| NHE Table 17, direct purchase per enrollee | $5,994 (2025), $6,969 (2026), $9,589 (2034) | 4.07% from 2026 | 2.41% | +1.63% |

- **Row read:** "Nationwide Average Annual Benchmark Premium for a 21-Year-Old ACA Marketplace Enrollee" (workbook 60523-2026-02, sheet PTC_02-2026, row 38). One person, **constant age**, nominal, gross of subsidy. The app's age curve can sit on top with no double count.
- **Model:** "HISIM2 uses premium growth projections that exclude the effects of demographic changes." It covers employer and nongroup plans together and excludes Medigap.
- **Distorted years.** NHE direct purchase jumps 16.3% in 2026 as 3.7 million people leave after the enhanced credits expire. That line also contains Medigap. NHE rows are an ageing pool.
- **CBO's 2027 step (+1.2%) has already failed.** KFF's final rates (READ; not a government source) put the age-40 benchmark at $624 a month in 2026 and $703 in 2027, **+12.7%**. CMS's 2027 fact sheet prints no average benchmark.
- **Indexing is not a projection.** The HHS 2027 premium adjustment percentage (1.8916 = $8,919/$4,715, p.2) looks back to 2013 and uses the older NHE edition. Rev. Proc. 2026-26 sets the 2027 top applicable percentage at 10.22%, on NHE 2025-34. DERIVED: premiums outgrow GDP per person by 0.9% a year over 2027-34, so that percentage drifts up too. I did not check whether the income measure has changed since Rev. Proc. 2014-37 (GDP per person).

**Recommend: CBO benchmark, +2.2% real a year from 2027.** Use the average; the yearly steps carry $10 rounding.
- *Cautious:* apply the actual 2027 jump first (about +10% real), then +2.3%.
- *Hopeful:* CBO as printed from 2026, +1.8%.
- *Against it:* CBO missed the first year by 11 points, and the cause (a sicker pool) may not be finished.

## 2. Part D plan premium
2026 Trustees Report, Table V.E2, p.207, base beneficiary premium (READ):

| | 2026 | 2027 | 2028 | 2029 | 2030 | 2031 | 2032 | 2033 | 2034 | 2035 |
|---|---|---|---|---|---|---|---|---|---|---|
| Printed | 38.99 | 41.33 | 43.81 | 46.44 | **68.93** | 71.27 | 71.59 | 74.01 | 75.48 | 77.81 |
| 2026 dollars (DERIVED, implied path) | 38.99 | 40.34 | 41.76 | 43.22 | 62.67 | 63.30 | 62.11 | 62.72 | 62.48 | 62.91 |

- 2026-35: 7.98% nominal, +5.5% real. Almost all of it is the 6% cap to 2029 and one 2030 reset (+48%); 2030-35 is flat in real terms (+0.1%). **Use the year table, never an average.**
- p.148: the change "is projected to result in a substantial premium increase from $46.44 in 2029 to $68.93 in 2030". CMS confirmed $41.33 for 2027 (READ).
- The base is not what people pay. Average paid: $23.95 (2025), $27.22 (2026), p.211. CMS puts stand-alone plans' total premium at $35.09 (2026) and $36 (2027).

**Recommend: V.E2 by year, then section 5.**
- *Cautious:* as printed. *Hopeful:* scale to the average paid, about 70% of the base in 2026.
- *Against it:* the 2030 step is a legal formula that Congress has softened before, and plan choice moves a real premium more than the base does.

## 3. Medigap and Medicare Advantage
**No official projection of Medigap premiums found** at CMS, CBO or the Trustees. NHE projections fold Medigap into direct purchase. What exists (READ):

| Measure | Printed | Nominal/yr | Real/yr |
|---|---|---|---|
| Medigap per enrollee, **history**, NHE historical Table 21 | $1,650 (2001), $2,559 (2013), $3,128 (2025) | 2.70% 2001-25; 1.69% 2013-25 | **-1.0%** 2013-25 |
| ASPE study of Medigap premiums (data to 2010) | "3.8 percent, compared to a 5.4 percent" for Medicare per person | 3.8% 2001-10 | not worked out |
| SMI cost sharing per person, Figure II.F2 data (total out-of-pocket less premium) | $295.0 (2026), $344.5 (2035), $485.6 (2050), $636.0 (2070) a month, 2025 dollars | already real | **+1.7%** to 2035; **+2.3%** 2035-50; **+1.4%** 2050-70 |
| Part B cost per beneficiary, Table V.D1, p.204 | $9,776 (2026), $17,618 (2035) | 6.76% | +4.3% |
| Part A hospital deductible, Table V.E1, p.206 | $1,736 (2026), $2,296 (2035) | 3.16% | +0.8% |

**Recommend (a proxy, and say so): SMI cost sharing, +1.7% to 2035, +2.3% to 2050, +1.4% after.** It is the official measure closest to what Medigap pays for.
- *Cautious:* Part B cost per person, +4.3% to 2035. *Hopeful:* flat real; history ran below prices.
- *Against it:* it includes Part D cost sharing, which Medigap does not cover, and leaves out Part A. The official Medigap history grew slower, though plan mix (newer, leaner plans) pulls that history down.
- None of these includes one person's own ageing. ASPE: "Attained-age rated premiums, conversely, rise as the beneficiary ages."

**Medicare Advantage:** no multi-year projection found. CMS gives one year: the average falls "from $14.37 in 2026 to $12.00 in 2027". Hold it flat and say why.

## 4. Out-of-pocket medical spending
| Source (READ) | Printed | Nominal/yr | Own CPI-U | Real/yr |
|---|---|---|---|---|
| **NHE 2025-34 Table 3**, out-of-pocket **per capita** | $1,826 (2026), 1,892, 1,974, 2,053, 2,139, 2,223, 2,314, 2,412, $2,512 (2034) | 4.07% | 2.41% | **+1.62%** |
| Same, total | $627.9B to $883.2B | 4.4% | | not for a household |
| Trustees SMI cost sharing per person (section 3) | | | | +1.74% 2026-35 |

Two separate official measures agree, one for all ages and one for Medicare.

**Recommend: +1.6% real before 65 (NHE); from 65, the Trustees' cost-sharing path in section 3.**
- *Cautious:* +2.3%, the 2035-50 rate, throughout. *Hopeful:* +0.2%, the growth of the Part D cap ($2,100 to $2,650).
- *Against it:* NHE per capita covers everyone, so it carries some population ageing (65+ goes from about 19% to 21% of people). If the app ages this cost as well, that part is counted twice. It also reflects insurance changes, not one person's care.

## 5. After the window (about 2036 on)
| Body | Printed (READ) | Applies to | Real over its CPI (DERIVED) |
|---|---|---|---|
| Trustees, p.167 | "GDP plus 0.7 percent (or 4.3 percent) for 2050, gradually declining to GDP plus 0.4 percent by 2100 (or 4.1 percent)" | **Overall health sector**, per person | **+1.9% to +1.7%** |
| Trustees, p.17 | Part D: 4.1% (2050) to 3.9% (2100) | Part D per beneficiary, no demographics | +1.7% to +1.5% |
| Trustees, p.17 | Part B: 3.8% | Part B per beneficiary | +1.4% |
| CBO Feb 2026 long-term data, sheet 2 | Points over potential GDP per person, 2037 to 2056: Medicare total 1.43 to 0.23; Part B 2.39 to 0.20; Part D 1.40 to 0.60; Medicaid 0.30 to 0.60 | Those programs only; **no private-insurance row** | 0.60 in 2056 is about +1.8% |
| CBO April 2023 slides (NLM copy) | "additional cost growth in health care overall in 2052 is 0.6 percent" | Overall health sector; older edition | about +1.8% |

CBO's definition (NLM copy, 2023): "the extent to which the growth rate of nominal health care spending per person (adjusted for demographic changes) exceeds the growth rate of potential GDP per person."

**Recommend for marketplace: glide from +2.2% in 2036 to +1.9% by 2050, then to +1.7% by 2100.** The Trustees also interpolate years 11 to 25 (p.174). Part D: +1.7% to +1.5%. Medigap and out-of-pocket from 65: section 3's path, +1.4% after 2050 (+1.3% from 2070).
- *Cautious:* hold +2.2%. *Hopeful:* +1.4%, the Part B rate.
- *Against it:* no official body projects one family's premium to 2070. These are sector averages.

## 6. Prices each source uses
| Source | Measure | Rates |
|---|---|---|
| CBO Feb 2026 | CPI-U | 2.92% (2026), 2.55%, 2.36%, 2.29%, then about 2.26%; 2.27% by 2056 |
| NHE 2025-34, Table 1 | CPI-U | 2.6% (2026), 2.5%, then 2.4% |
| Medicare Trustees | CPI-W, ultimate | 2.4% printed (p.15); implied path in section 0 |

The app's path is CPI-W and the others are CPI-U. I made no adjustment for the gap. Real = (1 + nominal) / (1 + own CPI) - 1.

## 7. The index the tax law uses (item 3; read 2026-12-19)
**Recommend 0.28% a year:** how much less than prices the brackets, the standard deduction, its age-65 addition and the capital-gains lines rise.

| Source (READ) | Printed | Chained | Compared with | Gap a year (DERIVED) |
|---|---|---|---|---|
| CBO Feb 2026, calendar years | chained CPI-U 183.112 (2026) to 223.479 (2036); CPI-U 331.807 to 416.542 | 2.01% | CPI-U 2.30% | 0.282% of value; 0.279% over 2031-2036 |
| BLS, Nov 2000 to Nov 2026 | SUUR0000SA0, CWUR0000SA0, CUUR0000SA0 | 2.313% | CPI-W 2.550%, CPI-U 2.561% | 0.237 points to CPI-W |
| BLS, Nov 2015 to Nov 2026 | same | 2.945% | CPI-W 3.235%, CPI-U 3.212% | 0.290 points to CPI-W |

- The app's path is CPI-W and CBO's gap is to CPI-U. No adjustment: the two differ by 0.01 a year since 2000. CBO's gap is the cautious end.
- CBO's forecast stops in 2036; the rate is held after it. Its long-term file has no chained series.
- **The law (READ, law.cornell.edu):** 26 USC 1(f)(3) and (6) define the chained adjustment, the 12 months ending each August. 1(j)(3)(B) applies it to the
  brackets, 63(c)(7)(B)(ii) to the standard deduction, 63(c)(4) to the age-65 addition, 1(j)(5)(C) to the 0% and 15% gains lines. Each rounds down to $50.
- UNVERIFIED: Social Security's actuary is said to use about 0.3 (ssa.gov refuses scripted reads).

## Not opened, not sourced
- **cbo.gov:** every PDF and page answered with a CAPTCHA, including the July 2026 report "Federal Subsidies for Health Insurance, 2026 to 2036" (62539). CBO figures above come from **CBO's own GitHub data** instead. UNVERIFIED: that report is said to call 2027 benchmark growth modest and then track private spending per enrollee.
- **ssa.gov:** 403 on the 2026 OASDI report. UNVERIFIED: it reaches the 2.4% ultimate CPI in 2028, and lists 2.4% COLAs for 2027-2035.
- **healthaffairs.org:** 403 on the NHE article. I used the CMS tables and summary behind it.
- No official source found for: Medigap projections, Medicare Advantage premiums past 2027, a private-insurance long-run rate in CBO's 2026 data, or a government average for the 2027 benchmark.

## URLs
- Trustees 2026: cms.gov/files/document/2026-medicare-trustees-report.pdf; figure data: cms.gov/files/zip/2026-expanded-supplementary-tables-figures.zip ("2026TR Figures.xlsx", sheet II.F2; its header says 2024 dollars, but its 2025 value equals the nominal one, so it is 2025 dollars)
- NHE projections (June 24, 2026): cms.gov/files/zip/nhe-projections-tables.zip; history: cms.gov/files/zip/nhe-tables.zip
- CBO: github.com/US-CBO/cbo-data-baseline-detail (data/processed/premium_tax_credit/baseline_2026-02.csv); /premium-growth-model (output/baseline_2026/pgm_2026.csv, docs/report/baseline_2026/report.qmd); /cbo-data (long_term_budget/annual_fy_2026-02.csv, economic_projections/calendar_2026-02.csv)
- CBO, the chained index: github.com/US-CBO/cbo-data (data/economic/economic_projections/calendar_2026-02.csv); BLS: api.bls.gov (series above)
- CBO slides: collections.nlm.nih.gov/txt/nlm:nlmuid-9918662583906676-pdf (0.6 percent); nlmuid-9918733583106676-pdf (definition)
- HHS: cms.gov/files/document/2027-papi-parameters-guidance-2026-01-29.pdf; IRS: irs.gov/pub/irs-drop/rp-26-26.pdf
- CMS 2027: cms.gov/newsroom/press-releases/medicare-advantage-medicare-prescription-drug-programs-expected-remain-stable-2027; cms.gov/newsroom/fact-sheets/medicare-part-d-2027-national-average-monthly-bid-amount-information
- KFF: kff.org/affordable-care-act/9-things-to-watch-for-the-2027-aca-open-enrollment-period/ (Table 1, corrected Nov 6, 2026)
- ASPE: aspe.hhs.gov/basic-report/variation-and-trends-medigap-premiums
