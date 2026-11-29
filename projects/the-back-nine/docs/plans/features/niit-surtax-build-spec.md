---
title: The 3.8% Surtax on Investment Income - Plan
type: feat
date: 2026-11-28
deepened: 2026-11-28
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The 3.8% Surtax on Investment Income - Plan

## Goal Capsule

- **Objective.** Every federal tax figure the tool shows or ranks on includes the 3.8% surtax on investment income wherever the household's income passes the law's line. That covers each year's tax, a working year's check, the year-0 money picture, the date, the grade, the spend room and the recommendation's lifetime cost. Outside the residuals R10 records with their direction, leaving the surtax out never makes an answer read rosier than the truth.
- **Means.** One pure surtax term inside the one federal total, fed a net-investment-income figure that travels as its own term from intake through both pricing sites (KTD1 to KTD5).
- **Authority.** Requirements win on product behavior and KTDs win on mechanism. Project law outranks both: `CLAUDE.md`, `docs/architecture.md` (the invariants, §7 tax, §8 constants), `docs/product.md` §4 (D7). On the tax rule itself, 26 U.S.C. §1411 and the IRS's Form 8960 (2025) and its instructions outrank this plan. A conflict found at build is fixed toward the primary and recorded here.
- **Execution profile.** Commits on main, one per unit (the project's rule: no branches, no pull requests). Every commit that touches `src/engine`, `src/intake/intakeMap.ts` or `src/intake/otherIncome.ts` carries `pnpm engine:identity`'s first line in its message. U3, U4 and U5 land back to back, because between U3 and U5 the words still say the surtax isn't counted.
- **Who finishes.** The pilot builds every unit. New words ship flagged for Briggsy's read, never held (his 2026-07-11 clearance grant). The forks that leave the pilot are a flipped recommendation traced to draw gain, which goes to `/council` before U5, and a council lean toward withholding the recommendation, which parks for Briggsy (U3's verification). Briggsy's yield-word call (the Key Decisions) never holds U5.
- **Stop conditions.** Stop and diagnose when:
  1. a key moves that U1's predicate predicted IDENTICAL;
  2. a recommendation's winner or runner-up differs between U1's and U3's measurement (diagnosed, then routed as U3's verification says);
  3. the gross-up throws in any sweep;
  4. a hand-worked Form 8960 fixture disagrees with the engine (never re-pin to the engine's number);
  5. a primary source contradicts a KTD.

---

## Product Contract

### Summary

The engine charges the net-investment-income tax (NIIT, IRC §1411) in every simulated year: retired years, a working year's check and a home sale's year. Investment income is figured from what the engine already produces and what the household enters. That means the gain a taxable-account draw realizes, a home sale's taxed part, rent, the taxed part of an annuity bought with after-tax money, `other` income for now, and a working year's entered investment income. Retirement-account money raises the income the line is measured against but is never the surtax's base. The two lines ($250,000 joint, $200,000 single) are frozen in nominal dollars, so they fall every year in the engine's real dollars. Every sentence that says the surtax isn't counted goes, and Methodology says how it is figured.

### Problem Frame

Nothing in `src/engine/` charges the surtax. `niit` in `src/engine/constants/tax.ts` is "OUT-but-disclosed", and `tax.niit` is a deliberately-OUT record in `src/engine/validation/consumedConstants.ts`. Its docblock's reason, "neither sequencing nor conversion moves it", is false at the primary: a conversion or IRA draw raises MAGI, which is Form 8960 line 13. Each such dollar costs 3.8 cents whenever MAGI's excess over the line is the smaller side.

D7 (Briggsy, 2026-10-21) sorted the surtax as "figure it". Since the pay check, a working household over the line has its check's tax line read low, so that year's cash reads high, one way: rosy. On `homesale` the surtax is certain, about $15,300 in today's dollars in the sale's year (2030) on the median path. There it moves the Probability page's room line one $100 step high (the register's MEASURED bullet). The U11 pre-walk card (`docs/caddie/cold-read-log.md`, 2026-11-28) is HARD-FLAG, held for this build alone.

The origin is the register's Tier 0 entry *The 3.8% surtax on investment income is never charged…* in `docs/backlog.md` (its MEASURED bullet, Prescription and NEGATIVE), and `TODO.md`'s close-block bullet "The surtax build bites first". It is built ahead of its place in Briggsy's map order (`docs/plans/rightcapital-map.md`, item 12) because it is a Tier 0 rosy error in features already shipped (the working-year check and the home sale), and the U11 card holds for it; the map's "measure first" is U1.

### Requirements

**What counts as investment income**

- R1. A year's net investment income is the sum of these:
  - the gain realized on a taxable-account draw;
  - a home sale's taxed part;
  - a rental stream's taxable part;
  - the taxable part of an annuity bought with after-tax money;
  - an `other` stream's taxable part (until the household is asked, KTD6);
  - in a clamped working year, the entered investment income I on the readings that tax it (KTD5).
- R2. These are never investment income, though each raises MAGI where it is taxable:
  - IRA, 401(k) and inherited-IRA withdrawals, Roth conversions and required withdrawals;
  - pay, pensions and alimony;
  - an annuity paid from a retirement account;
  - Social Security.

**How it is priced**

- R3. The surtax is 3.8% of the smaller of the year's net investment income and its MAGI over the line, and never below 0 (Form 8960 lines 12 to 17). MAGI is the year's AGI.
- R4. The line is $250,000 on a joint return and $200,000 on a single return. A joint return covers years with both spouses living, plus the year of a death. Each line is in that year's real dollars: the statute's figure divided by the price index for that calendar year.
- R5. The surtax is part of the year's federal tax wherever that tax is figured: a retired year's gross-up, a working year's check (its tax line and the portfolio's increment) and a sale year. Every reader of the tax therefore carries it: cash, shortfall, lifetime tax, IRMAA's look-back and ACA.
- R6. A run whose every year has no investment income, or MAGI at or under the line, reads byte-identical to today's. The new investment vectors and the readout's median investment-income field are presence-keyed (absent when zero), and the pricer's term is a structural +0 (KTD2, KTD4, KTD9).

**What the household sees**

- R7. The health sheet's conversion tile counts the surtax a converted dollar adds in the run.
- R8. Every sentence that says the surtax isn't counted goes. A new methodology row, on Settings' Tax Assumptions tab beside the conversion-tax and working-year-tax rows, says how it is figured, in plain words, including the stopgap for `other` income.
- R9. The U11 pre-walk card's hold is re-walked on the changed screens and released or re-held with its reason.

**What it still leaves out**

- R10. What the surtax still leaves out is recorded with its direction in the pricing ledger row and the register:
  - the yearly yield of a taxable account nothing is drawn from (rosy);
  - the allocable deductions on Form 8960 lines 9a to 10 (gloomy);
  - the $3,000 capital-loss offset (gloomy);
  - `other` counted as investment income (gloomy);
  - no surviving-spouse status for a widow(er) with a dependent child (gloomy);
  - investment income asked only for members still working (rosy, pre-existing);
  - an annuity's exclusion ratio that never ends (rosy, pre-existing);
  - the inflation part of a realized gain, from a cost basis held in today's dollars (rosy, pre-existing: the register's *The brokerage account's cost basis is held at today's dollars forever…*).

### Key Decisions

- **Build the surtax now, on the investment income the engine already produces, ahead of the yearly yield model.** Every figure moves toward the truth, since adding a real charge only lowers it. The ranking may tilt (the Risks table's first row): that is measured at U1 and U3, never stated before, and the yield gap stays its own build. Governs R1, R10.
- **`other` income counts as investment income until the household is asked.** That is never rosy, and D7's ask is filed as its own build. Governs R1, R8.
- **No new screen shows the surtax in its own dollars.** It rides inside federal tax until map gap 10 (per-year tax detail) splits federal, state and payroll. Governs R5.
- **A line the build makes false is removed, never reworded.** This includes Briggsy's `recDiscNiit` (his 2026-10-05 words). A list sentence loses the item and keeps its grammar, and every changed string ships flagged. Governs R8.
- **The surtax on an undrawn taxable account's yearly yield gets no new word in this build.** On Cash Flows it is already covered: whenever a year holds taxable money, the stopgap list under the table carries `workbenchYieldAllYears` ("The tool leaves out the interest and dividends your taxable savings earn each year: they aren't in any year's income or tax here, and in real life they are taxed every year"), beside `recDiscNiit` in `cashFlowsView.ts`'s `stopgapLines`. Tax Strategies loses `recDiscNiit`, its only surtax word, and carries no yield word. Whether it should is Briggsy's: the register's yield entry gives him every yield-disclosure word, after his off-course discussion (its Prescription (2)). Default: no word until then. This plan's commit puts it in that session's "For Briggsy" line, before U1; it never holds U5 (his clearance grant). Governs R8, R10.

### Acceptance Examples

- AE1. **Covers R3, R4.** Given a joint return in 2026 with $65,000 of investment income ($40,000 brokerage gain, $10,000 dividends, $15,000 net rent) and $267,500 of MAGI, the surtax is $665.00.
- AE2. **Covers R2, R3.** Given AE1 plus a $50,000 Roth conversion, the surtax is $2,470.00. The conversion adds $1,805 though it is never investment income.
- AE3. **Covers R1, R4.** Given a joint home sale realizing $600,000 with $500,000 excluded, $125,000 of other investment income and $300,000 of MAGI, the surtax is $1,900.
- AE4. **Covers R4.** Given a single return with $220,000 of MAGI that includes $50,000 of investment income, the surtax is $760.
- AE5. **Covers R4.** Given a couple where one spouse dies in year d, year d meets the $250,000 line and year d + 1 the $200,000 line. A sale in year d + 1 excludes $500,000 and meets the $200,000 line.
- AE6. **Covers R4.** Given the same real MAGI and investment income in 2026 and in 2036, with the MAGI side binding in 2036, the 2036 surtax is larger, because the real line is the 2026 line divided by the index's growth. Where investment income is the smaller side in both years, the two are equal.
- AE7. **Covers R6.** Given a household with investment income every year and MAGI under the line every year, its rows equal the rows computed with investment income set to zero, field for field.
- AE8. **Covers R1, R5.** Given a clamped working year with a rental in the outside income and entered I, both count on every reading that taxes them, and the check's tax line carries the surtax.
- AE9. **Covers R7.** Given a pre-65 anchor where MAGI is over the line and its excess is below investment income, the tile adds 3.8¢ times the AGI step a converted dollar makes. Where investment income is the smaller side, it adds nothing.

### Scope Boundaries

**Deferred to Follow-Up Work** (each gets a register entry or bullet in U7):

- A taxable account's yearly dividends and interest: the register's Tier 0 *The taxable account's yield never reaches a year's tax base…* gains the surtax as one more yearly read it misses.
- Asking what an `other` stream is (interest, dividends, rent or royalties?). It needs a saved-plan field, so it is a codec and schema change. New entry.
- Asking a rental's taxable part in rental terms (rent less its expenses and depreciation). The help text speaks annuity language today. New entry.
- A conversion anchor or bracket-fill rail at the surtax's line. Scoring is exact, so this is optimality, not correctness. New entry.
- The surtax in its own dollars: a bullet on map gap 10.

**Non-goals, considered and not built:**

- Form 8960 lines 9a to 10 (investment interest, allocable state tax). Leaving them out can only overstate the tax, and only where investment income is the smaller side. Advisory fees are disallowed anyway (2025 instructions, line 9c). Would change: a household that itemizes large state tax in years where investment income binds.
- The §1211 $3,000 loss offset. Losses already floor at 0 engine-wide (gloomy).
- A surviving spouse with a dependent child (§2(a), $250,000 for two years). The engine never files that status (gloomy).
- Married filing separately ($125,000). The engine has no such filing status.
- A reach qualifier on the ledger row. The line deflates to about $90,000 joint by 2066, so nearly every tax-on household with a taxable account is reached.
- Raising `GROSS_UP_MAX_PASSES`. KTD7 shows no reachable corner needs it.

### Sources

- **Primaries, read 2026-11-28:**
  - 26 U.S.C. §1411 (law.cornell.edu): (a)(1) the lesser of; (b) the lines, no indexing clause; (c)(1)(A)(i) and (iii), (c)(5) the plan-distribution exclusion.
  - Form 8960 (2025) and its instructions dated Feb 4, 2026 (irs.gov `f8960.pdf`, `i8960.pdf`): lines 1 to 17; line 4a takes net rent; line 9c disallows advisory fees; the line 14 table.
  - Treas. Reg. §1.1411-1(d)(1) (annuities: the §72 taxable part), -1(d)(4)(ii) (wages, alimony and Social Security excluded), -2(b)(2) (the $760 example), -4(d)(3) Ex. 3 (§121), -8(b)(2) (a Roth conversion is a plan distribution).
  - §2(a), §6013(a)(2), §7703(a)(1) (the death year is joint).
  - The IRS's Q&A on the NIIT, used as a cross-check only: #11 Ex. 2 is AE3's $1,900. Its fee list is stale against the 2025 instructions.
- **Code:** `src/engine/taxCore.ts` (`ordinaryPlusCapitalGainsTax`, `federalMagi`, `taxableSocialSecurity`, `seniorBonusFor`); `src/engine/taxOverlay.ts` (`solveGrossWithdrawal`, `federalTaxBesideSs`, `prepareWorkingYearFloor`, `workingYearFederalCharge`, `costliestReading`, `workingYearCashLines`, the comment above `GROSS_UP_MAX_PASSES`); `src/engine/payrollTax.ts` and `additionalMedicareTax` in `src/engine/constants/workingYears.ts` (the same two lines, deflated); `src/intake/otherIncome.ts` (`compileIncomeStreams`, `effectiveTaxableFraction`); `src/engine/simulate.ts` (`ongoingIncomeForYear`, `cashTermsForYear`); `src/engine/homeSale.ts`; `src/ui/healthSheetChrome.ts` (`federalConversionMarginal`); `src/engine/pricingVersion.ts`; `src/engine/solver/solverCodeVersion.ts`.
- **Lessons (`docs/insights/`):** 135 (frozen nominal means deflate, in the frame of what it meets); 007 (a stacked channel raises k); 137 (the form is the oracle); 143 (reach is every consumer); 148 (measure on a frozen copy first); 132 (a UI re-derivation is a fork); 133 (a lean on both arms has no net direction); 185.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **One pure pricer in `taxCore` prices the surtax: 3.8% × max(0, min(investment income, MAGI − line)).** The line is the filing's statute figure ÷ `cumulativePriceIndex(calendarYear)`. The `niit` constant gains `{ rate, thresholdMfj, thresholdSingle }`, the `additionalMedicareTax` shape. The line meets engine MAGI in the same year, so the index is its frame, as for §86 (architecture §7.1) and the Additional Medicare Tax (architecture §8, the working-years bullet). Rejected: intake's household deflator. That frame belongs to figures the household types, which is why the home-sale exclusion uses it beside the price paid.
- KTD2. **The surtax joins the federal total inside `ordinaryPlusCapitalGainsTax`, through a REQUIRED investment-income argument, added last and only when positive.** So every caller must state its investment income. Below the line the total keeps its bits because `max(0, ·)` returns +0 and the federal sum is never −0 (`progressiveOrdinaryTax` returns a literal 0; `capitalGainsTax` floors through `Math.max`). The positive-only add is belt-and-braces. Presence against a structural zero (the planner's request asked for the call): the term is a structural +0, never a presence key, because the function's inputs carry no "absent" state and +0 keeps every bit; the vectors (KTD4) and the readout field (KTD9) are presence-keyed. MAGI is the function's own `federalMagi`. The product callers are `solveGrossWithdrawal` and the private `federalTaxBesideSs`, whose own callers are `prepareWorkingYearFloor`, `workingYearFederalCharge` and `workingYearLawSteps`. Rejected:
  - an optional argument defaulting to 0, because a forgotten caller compiles and reads calm (the `disclosuresFor` trapdoor named in `healthSheetChrome.ts`);
  - a bolt-on after the gross-up or after the ACA solve, because ACA-MAGI would then come from a gross without the surtax, reading rosy.
- KTD3. **Investment income is its own term at every call, never derived from the gain argument.**
  - The portfolio's part, P_nii, is the draw's realized gain plus the sale's taxed part: the existing `gain` local in `solveGrossWithdrawal`.
  - An unclamped year adds the ongoing other income's investment part.
  - A clamped year adds the floor reading's base (KTD5).
  - The leftover deduction that shelters gain in `ordinaryPlusCapitalGainsTax` never shelters investment income: Form 8960 line 12 takes no standard deduction.
- KTD4. **Intake compiles per-person investment-income vectors beside the taxable ones, by kind:**
  - rental: its taxable part;
  - an annuity bought with after-tax money (`qualified: false`): its taxable part, 1 − the exclusion fraction;
  - `other`: its taxable part (KTD6);
  - pension, alimony and a `qualified: true` annuity: 0.

  Each vector is built like `taxableFull` and `taxableSurvivor`: survivor percent and the owner's window included, and dropped when all-zero. `validateParams`' existing income-vector loop (finite and non-negative, one message) covers the two new vectors, and the overlay's backstop mirrors it. No check that an investment entry stays at or under its taxable twin: each is built from the same per-stream term (`gross × effectiveTaxableFraction`) as the twin, so it cannot exceed it, and an excess could only overstate the surtax. The engine's select returns the year's investment part, and `cashTermsForYear` splits it on the §7 clamp exactly as it splits `taxable`. In a clamped year `WorkingYearOutsideIncome` gains the investment part of B. The leaves are compiled, never saved, so there is no codec change and no schema version. One persisted thing does move: the saved recommendation's fingerprint serializes the whole built params (`solverRunFingerprint.ts`), so after U2 a recommendation saved with a rental, `other` stream or after-tax annuity reads "inputs-changed", a wrong cause on a record U3's solver bump demotes anyway. No real save exists (Briggsy's ruling), so nothing is built for it.
- KTD5. **Each working-year reading carries its own investment-income base.** I is tax-exempt on the excluded reading, so it is out of both MAGI and investment income there (Form 8960 instructions: tax-exempt interest is excluded). `zeroTax`, T(0, ss), takes 0. The charge adds P_nii on top. The ordinary and preferential readings gain the same surtax, and the excluded reading gains no more. So the costliest reading can switch only on a tie (`costliestReading` takes the first). Its one other reader, `workingYearLawSteps`, matters only for 2028, and a tie with the surtax charged in 2028 would need a price index above about 1.86: unreachable. The surtax is non-decreasing in both its inputs, so `WORKING_YEAR_INCREMENT_FLOOR` holds across its kink.

  | Reading | Ordinary base | Gain base | Investment-income base |
  |---|---|---|---|
  | excluded | B | 0 | B's investment part |
  | ordinary | B + I | 0 | B's investment part + I |
  | preferential | B | I | B's investment part + I |

- KTD6. **`other` income counts as investment income until the household is asked.** That reading is never rosy: a $40,000 stream of consulting pay over the line would add up to $1,520 a year that does not exist. No shipped seed carries `other`. Methodology says so, and the ask is a register entry, because it needs a saved field (D7: the note survives only while its build is open).
- KTD7. **`GROSS_UP_MAX_PASSES` stays 192. k is re-derived through the Social Security torpedo's bound, not a bracket cap.**
  - **Where each side binds.** The MAGI side binds only where MAGI less investment income is under the line. Social Security's 1.85 multiplier also needs taxable benefits below 85% of the benefit. Together these bound provisional income by (line − the 50% band's $6,000 joint or $4,500 single) ÷ 0.85 + §86's second base: about $331,000 joint and $264,000 single in 2026, all deflating together. Taxable benefits ride on top, up to about the line, so the ordinary base reaches about $434,000 joint and $346,000 single.
  - **The corners**, each including NC's 0.04 (checked against the 2026 constants in `src/engine/constants/tax.ts`):
    - joint, the 12% bracket with the 0→15% straddle: (0.12 + 0.15 + 0.038) × 1.85 + 0.04 ≈ 0.61 (a sliver about $400 wide in 2026, widening as the line deflates); the joint ordinary base tops out in the 24% bracket, ≈ 0.55;
    - single, the 35% bracket, reached through ordinary investment income (rent, `other`, a `qualified: false` annuity, I on the ordinary reading): (0.35 + 0.038) × 1.85 + 0.04 ≈ 0.76. Witness, 2026, single, NC: rent $140,000 and Social Security $230,000 give $192,350 of taxable benefits (uncapped; the cap is $195,500), MAGI $332,350, investment income above MAGI − $200,000, and ordinary taxable $314,200 inside the 35% band. The corner closes once the index passes about 1.27;
    - torpedo capped, the 15→20% straddle: 0.35 + 0.05 + 0.038 + 0.04 ≈ 0.48 (an uncapped torpedo would need provisional income over $331,000);
    - a taxable-funded dollar at the 15→20% straddle, torpedo uncapped, investment income binding: g·(0.20 + 0.038) + 0.85·g·(0.35 + 0.05) + 0.04·g ≈ 0.62 at g = 1 (0.59 in the 37% bracket). Where MAGI binds, the gain also lifts provisional income, so it adds 0.038·1.85·g; those corners top out near 0.56·g.
  - **The senior bonus.** Its phase-out band ends exactly at the joint line ($150,000 + $100,000, both deflated by the same index) and at $175,000 single, $25,000 under the single line. So the band and the MAGI side never stack.
  - **A late year** only lowers k: the bound falls by 1 ÷ index while the brackets and gain breakpoints stay flat in real dollars.
  - **sup k stays 0.78.** At the comment's pre-tax straddle corner, MAGI less investment income is far over the line, so the surtax adds 0 to a pre-tax dollar there. The highest new corner is 0.76, about 100 passes at its roughly $10^5 tax. The 0.725 unbounded tail and the comment's 185 passes stand. The comment records that the headroom over the surtax corner is 0.02.
  - **Rejected:** the naive +0.070 on every corner (about 284 passes, at corners the bound shows unreachable), and raising the cap.
- KTD8. **The pricing commit is a scored reprice, landed whole:**
  - `ENGINE_PRICING_LEDGER` row v13 (`kind: 'reprice'`, families `['tax']`, no reach qualifier, R10's residuals in its `what`);
  - `SOLVER_CODE_VERSION` 14 → 15, with the pin in `pricingVersion.test.ts` re-pinned;
  - the pricing witness widened (KTD8's rule in U3);
  - the tax vintage digest re-pinned without a `TAX_YEAR` bump, with a dated reason. §1411 has not moved since 2013, so this is a method change, which is the ledger's job (`pricingVersion.ts`: "do not double-disclose").
- KTD9. **The health tile counts the surtax by carrying the anchor year's median investment income on the readout.**
  - The tile adds 0.038 × `agiStep` only where, at the medians, MAGI is over the line and its excess is below investment income. `agiStep` already holds the benefit the dollar pulls into tax.
  - The field is present only when the anchor year's median investment income is above 0, the overlay's PRESENT-only pattern for readout fields. So U4 moves the readout arm only on keys whose anchor median is positive, and `engine:identity` (which digests the readout as one value) still shows a stray change to an existing field on every other key. It lands in its own commit after the pricing commit.
  - Rejected: a flat 3.8¢ (rosy by 3.2¢ in the torpedo); adding whenever MAGI is over the line (overstates in the common case, where IRA draws already push the excess past investment income).
  - The two medians are not one path's figures. That is the sheet's standing convention (it already pairs `irmaaMagiP50` with `ssBenefitP50`), named in the tile's doc.
- KTD10. **Identity is predicted by measurement on a frozen copy, before any code.**
  - A static predicate cannot work. The engine builds a taxable bucket mid-run from a household that starts with none: a forced RMD's excess is relocated to taxable at full basis (`taxOverlay.ts`'s year loop), and inherited paced cash beyond the gross, one-time money (a sale's kept money included, taxed or not) and the working-year left-over credit all land there; the bucket grows, and a later draw realizes gain. Every dev seed holds a taxable or a pre-tax account, so a predicate listing those sources calls all 88 keys "may move" and catches nothing. `surplus` is the worked case: a traditional IRA alone, yet its RMD excess ($103,000 to $137,000 a year from year 9) builds a taxable bucket drawn in 17 later years with MAGI over the deflated line (measured at the document check, 2026-11-28).
  - So U1 measures an upper bound on each key's surtax with a scratch probe (U1, steps 2 and 3). A key whose run prices no federal tax, or whose bound is 0 on every path and year, is predicted IDENTICAL. Every other key may move, and its MOVED arms are read line by line.
  - No `--strip`: it drops an arm on every key at once and would hide an unplanned move.
  - Recommendation winners are measured on the frozen copy and on the tree.
- KTD11. **The words: remove what the build makes false, fix grammar where a list loses an item, and add one methodology row (on Settings' Tax Assumptions tab).**
  - An arm left empty renders no note. That is `rothOmissionsNoteStatePricedAll65`, whose only item is the surtax.
  - The row names the rate, the two lines, that the tax falls on the smaller of investment income and income past the line, that the lines don't rise with prices, what counts and what doesn't, and that "Other" income can make it read high.
  - It never states when dividends or interest are taxed. A sentence like that was withdrawn on 2026-10-20/21 because a cold reader took it as a tax rule (the register's yield entry).

### High-Level Technical Design

Where investment income comes from and where the surtax lands:

```mermaid
flowchart TB
  subgraph Intake
    S[Income streams by kind] --> C[compileIncomeStreams: taxable + investment vectors]
    I[Working-year investment income I]
    H[Home sale: taxedReal]
  end
  subgraph Year loop
    C --> Sel[ongoingIncomeForYear: gross, taxable, investment part]
    Sel -->|unclamped year| G[solveGrossWithdrawal]
    Sel -->|clamped year: B and B's investment part| F[prepareWorkingYearFloor: three readings]
    I --> F
    H --> G
    G -->|investment income = P_nii: draw gain + sale's taxed part, plus the ongoing investment part| T[ordinaryPlusCapitalGainsTax with investment income]
    F -->|reading base + P_nii| T
    T --> N[surtax: 3.8% of min of investment income and MAGI over the deflated line]
  end
  N --> Gross[gross and fundingNet]
  N --> Check[check tax line: costliest baseTax minus zeroTax]
  Gross --> R[taxPaid, lifetime tax, IRMAA history two years on, ACA-MAGI]
  Check --> R
```

What each income is (R1, R2; Form 8960):

| Income | Investment income? | In MAGI? |
|---|---|---|
| Gain realized on a taxable draw | yes | yes |
| A home sale's taxed part (excluded part) | yes (no) | yes (no) |
| Rental stream's taxable part | yes | yes |
| Annuity, `qualified: false`: its taxable part | yes | yes |
| Annuity, `qualified: true` | no | yes |
| `other` stream's taxable part | yes (KTD6 stopgap) | yes |
| Working-year I (ordinary or preferential reading) | yes | yes |
| Working-year I (excluded reading) | no | no |
| IRA, 401(k), inherited-IRA withdrawals, conversions, required withdrawals | no | yes |
| Pay, pension, alimony (taxable part), taxable Social Security | no | yes |

### Assumptions

- A rental's entered taxable part stands for its net rent (Form 8960 line 4a). The help text asks it in annuity language, and the default of 1 overstates (gloomy, filed in U7).
- Today's plans are built in 2026, the price index's anchor year, so the deflated line and household figures share a frame. A plan built later reads the line a little low against its figures (gloomy). That is the same property §86 and the Additional Medicare Tax carry, and the register's *A plan built after the price index's anchor year mixes two years' dollars…* gains a bullet.
- No seed needs adding. `tablewidest` carries a rental ($26,400) and I ($21,000) and is over the line at year 0, so it exercises the floor's investment-income base. `homesale` exercises the sale, and the date seeds with I exercise the working year.
- Taxable-account dividends reach investment income only as gain on a later draw. The surtax inherits that timing from the engine's one-return model, and the yield entry owns it.

### System-Wide Impact

- **Engine identity.** U2 moves only the `inputs` arm, on keys whose compiled params carry an investment vector. U3 moves keys per KTD10's measured prediction. U4 moves the readout arm only on keys whose anchor-year median investment income is positive (KTD9).
- **The MAGI landscape.** `magiLandscape.ts` prices no federal tax (it reads brackets, the deduction stack and taxable Social Security), so the surtax moves none of its rails. Its anchors miss the surtax's line, an optimality gap deferred above (the conversion-anchor entry), and its marginal-rate read feeds the health tile, which U4 fixes.
- **The solver and saved recommendations.** `SOLVER_CODE_VERSION` 15 makes every saved recommendation read as solved by an older engine. The `rec*` aged plants show it.
- **Staleness.** Ledger row v13 names every tax-on vault (the `tax` family reads `overlayBuilt`).
- **The oracle token.** Once consumed, `niit` joins the pinning walk. It stays `directionalUntilPinned: false` with a dated primary citation (the regex in `constants.shape.test.ts`), or every tax-on household's token is withheld.
- **Performance.** One more array read per person-year in the hot loop, and one more `min`/`max` per gross-up pass.
- **CSP and saved data.** No change: no new library, no saved field.
- **Docs.** Line citations move in `taxOverlay.ts`, `taxCore.ts`, `simulate.ts`, `model.ts` and `otherIncome.ts`, and U2 to U5 each add tests, which moves the test count in README and the roadmap. Each such commit runs `pnpm doc:reanchor`, then `verify:doc-stats` (the Verification Contract's row).

### Risks

| Risk | Mitigation |
|---|---|
| The ranking may tilt toward strategies that leave the taxable account untouched, whose yearly yield the engine never sees (R10). Its direction is unmeasured until U3, and a correct surtax can also flip a winner for reasons unrelated to the yield (AE2's conversion cost). | U1 and U3 measure winners on seeds that can show the tilt; a flip stops the build and U3's verification routes it by channel; v13's `what` and the yield entry name the lean, hedged per insight 133. |
| A caller passes the gain argument as investment income, or forgets it. | KTD2's required argument; KTD5's table; a test per reading. |
| Byte identity breaks below the line. | KTD2's positive-only add, last in the sum; AE7's test; U3's identity run against KTD10. |
| A k corner the proof missed throws for real inputs. | KTD7's derivation in the comment; the sweep's new axis; the existing burned/062 throw fails loud and names the year's investment income. |
| A hand oracle mirrors the engine (insight 137). | The Form 8960 helper is typed from the form's lines; AE1 to AE4's figures come from the primaries, never from engine output; `solveGrossM5` and `federalByWorksheet` gain the form's term, not a call to the pricer. |
| `engine:identity`'s tree side reads files when it starts (insight 148). | Finish every edit before the run; check edited files' mtimes against the record's start. |

### Deferred to Implementation

- Exact names (the pricer, the vectors, the readout field, the outside-income field).
- Which seeds U1 crowns. The rule is in U1.

### The blind readers' minor findings (2026-11-28), for the unit named

Listed here, not folded into the units (the plan step's rule). Each is checked against the code.

- **U1:** `homesale`'s room. The MEASURED bullet's $7,300 charged the surtax once as kept money lost (its 1x bound); the gross-up also taxes the dollars that pay it, toward the 2x bound, so the built room may read $7,300 or $7,200. Either passes; anything else is diagnosed, never re-pinned.
- **U2:** the field for B's investment part in `WorkingYearOutsideIncome` must not reuse `investmentIncome`, which already means the entered I there and in `WorkingYearCheckTerms`.
- **U2 stays its own commit**, though its identity run costs about 32 minutes: its "every output arm IDENTICAL on all 88 keys" is the plan's strongest key-level proof that the plumbing changes no output.
- **U3:** `prepareWorkingYearFloor`'s own finite-and-non-negative check covers only B and I. U2 guarded the new `ordinaryBaseInvestment` field at the overlay's stream backstop and in `validateParams`; once U3 makes the floor read it, add it to that check too (U2's builder, 2026-11-29).
- **U3:** one run-level test that an RMD and an inherited IRA's withdrawal raise the MAGI side but never the base. AE2 checks a conversion at the pricer only, and the Act 5 plan promised this test once a surtax exists.
- **U3:** the seed-pinned suites `src/ui/__tests__/devSeeds.test.ts` (bands and equalities on keys the build reaches: `pa`, the `surplus` family, `tablewidest`) and `src/ui/__tests__/spendSolveSeedGate.test.ts` (`surplus`'s room). A seed that leaves its band gets its move recorded in its docblock and the smallest knob re-tuned, never a loosened pin (insight 135).
- **U3:** `surplus` is also `verify:fit:rv`'s seed (`e2e/chart-text-rv.spec.ts` needs an ACTIVE Winner card). A shipped flip that turns it into a hold or a no-change winner reds that CI job; re-pick the gate's seed as its own message says.

---

## Implementation Units

### U1. Measure first: the predicate and the winners, on a frozen copy

- **Goal.** Write down, before any code, which keys can move and what each recommendation crowns today.
- **Requirements.** R5, R6, R10; KTD10.
- **Dependencies.** None.
- **Files.** This plan (its "As measured" bullet). The frozen copy, the probe copy and their scripts live outside the repo, beside `engine:identity`'s frozen copies.
- **Approach.**
  1. Freeze HEAD with `git archive`, as `scripts/engine-sweep/run.mjs` does. This copy is never edited.
  2. Copy the freeze once more as a scratch probe copy, never committed. In it, add one hook in the pattern of the overlay's existing probe hooks (`irmaaMagiRecorded`, `floorPrepared`) that records, per path and year: the realized gain (`solveGrossWithdrawal`'s `gain` local, the sale's taxed part included), the year's ongoing taxable other income, a clamped year's I, `federalMagi`, the filing and the deflated line. Drive it with `engine:identity`'s own recorder (`scripts/engine-sweep/record.ts`) in the probe copy, so every run the identity check makes passes the hook.
  3. Per key, bound the surtax in each path and year by 3.8% × max(0, min(gain + ongoing taxable other income + I, MAGI − line)). It is an upper bound because all ongoing taxable income stands in for its investment part. A key whose run prices no federal tax, or whose bound is 0 everywhere, is predicted IDENTICAL; every other key may move. Record the prediction and each moving key's largest bound.
  4. For the seeds the register names (`date`, `atceiling`, `date65`, `datenc`, `dateborder`, `dip`, `homesale`) and `tablewidest`, write the expected move in words.
     - `tablewidest`: about 3.8% × (rent + I) in each working year, investment income binding, worked by hand.
     - `homesale`: its readables are checked against the MEASURED bullet (room about $7,300 a month at 1x); they are never re-derived as a new source.
  5. Pick the recommendation seeds from step 2's records. A dev seed qualifies when the app solves its Tax Strategies winner and some retired year draws a gain from a taxable bucket while MAGI is over that year's deflated line. The bucket may start with a gain or be built by forced RMD excess, as on `surplus`. Take `surplus` and the three other qualifiers with the largest year-0 embedded gain in a taxable account, and record the full qualifying list, where it was cut, and the years that qualified each. For each chosen seed, record its winner, runner-up and ranking figures from a full-precision solve on the frozen copy: a scratch `.mts` run with `pnpm exec tsx --tsconfig tsconfig.json`, calling `buildSolveRequest` and `solveWithMint` (`src/intake/solveDispatch.ts`, `src/engine/solver/solveEntry.ts`; the TODO's "Driving the app" recipe). If no seed qualifies, the tilt goes to `/council` as unmeasured before U5.
- **Execution note.** Landmines from insight 148: make the `node_modules` junction from PowerShell, give the runner absolute spec paths, and remove a junction alone before deleting its folder.
- **Test expectation.** None. This unit only measures, and its record is the plan's "As measured" bullet.
- **Verification.** Every key has a prediction, and each chosen seed has a recorded winner and runner-up, all before U2's first edit.
- **As measured (2026-11-29, b9-6, on `ffb1bcde`).** The probe copy's record took 68 minutes with the hook in (88 keys, nothing threw). The hook diff, the three scripts and every record live in `~/.claude/projects/C--Users-brigg-ai-learning-journey-projects-the-back-nine/b9-niit-tools/` (`probe-hooks.diff`, `niitProbe.ts`, `niitQualify.ts`, `niitSolve.ts`, `full.json.niit.json`, `qualify.json`, `solves-head.json`, `solves-head-health.json`); U3 re-runs `niitSolve.ts` on the tree.
  - **Predicted IDENTICAL (11):** `datesolo` (prices no federal tax); `steer` (bound 0 on all 444,042 converged passes); `failing`, `failingentered`, `failingtypical`, `pafailingone`, `pafailingtypical`, `yearfailing`, `yearfailingentered`, `yearpafailing`, `yearpafailingone` (bound 0 on all 2,002 passes each). **Every other key (77) may move.**
  - **The named seeds** (each with the share of converged passes whose bound is positive, and the largest bound, a tail path, with where it lands). A real charge only lowers a figure, so each date can only stay or come later, and each grade and room only stay or fall.
    - `date` 6% ($35,695, 2066); `atceiling` 9% ($99,995, 2066); `date65` 24% ($30,205, 2062); `datenc` 24% ($32,948, 2062); `dateborder` 2% ($6,219, 2067); `dip` 3% ($28,259, 2066).
    - `tablewidest` 88%: each working year's check gains 3.8% × ($26,400 rent + $21,000 I) = $1,801.20, investment income being the smaller side (pay of $262,000 and $188,000 puts MAGI about $220,000 over the $250,000 line at year 0); retired years add the draws' gain.
    - `homesale` 10%: the sale year, 2030 (largest $25,049 on a tail path; the MEASURED bullet's median is about $15,300), then retired draws from 2036 to 2071. Room $7,300 or $7,200 (the minor list's U1 note).
    - `surplus` 33%: retired draws from 2036 to 2071 only, from the taxable bucket its RMD excess builds.
  - **Recommendation seeds.** 27 qualify (`qualify.json`). By year-0 embedded gain: `buckets` and `inherited` ($150,000), `order` ($120,000), `health`, `healthgap`, `healthnc` and `healthss` ($100,000), then 20 with none, `surplus` among them. `inherited` solves to withheld (`demotion-axis-uncalibrated`; no winner is shown, its internal crown `grid:proportional:6804` over `grid:proportional:0`), so it does not meet "the app solves its winner". The cut: `surplus`, `buckets`, `order` and `health` (the first $100,000 seed by name). `order` qualifies on only 12 passes (2066 to 2072), so its reading of the tilt is weak.
  - **Winners on the frozen copy** (full precision, goal "leave more" for all four: none carries a chosen goal, and it is the `verify:fit:rv` gate's goal):
    - `surplus`: `grid:bracket-fill:148300` ($5,195,002) over `grid:bracket-fill:185721` ($5,192,578, $2,425 behind); baseline `baseline:proportional:0` ($4,947,042); grade just-do-it. The pair sits $2,425 apart on $5.2M, so a flip here is plausible; U3's routing decides it.
    - `buckets`: no change. `grid:proportional:0` ties the baseline at $1,462,584 (survival 97.31%); grade coin-flip.
    - `order`: `grid:proportional:49070` ($620,886) over `grid:bracket-fill:34597` ($607,759); baseline `baseline:custom:0` ($582,863); grade just-do-it (sub-tenth collapse).
    - `health`: `grid:proportional:0` ($2,310,487) over its baseline `baseline:proportional:20000` ($2,299,564, the household's standing $20,000 conversion); grade just-do-it (sub-tenth collapse). Its solve took 37 minutes, the others 11 to 14.

### U2. The investment-income figure reaches the engine, unpriced

- **Goal.** Investment income travels from intake to both pricing sites with nothing charged yet, so its plumbing is proved apart from its price.
- **Requirements.** R1, R2; KTD3, KTD4.
- **Dependencies.** U1.
- **Files.**
  - `src/engine/constants/tax.ts`: only `homeSaleExclusion`'s note, which says leaving the late spouse's half reset out leans either way (higher where the home rose, lower on a step-down; the register's *On a survivor path a home sale's gain misses two survivor rules…*). The planner's request put it in the first `src/engine` commit; a note edit moves no vintage stamp.
  - `src/shared/model.ts` (`PersonIncomeStream` gains the two vectors)
  - `src/intake/otherIncome.ts` (`compileIncomeStreams`: per-kind investment fraction, accumulated like `taxable`)
  - `src/engine/simulate.ts` (`ongoingIncomeForYear` returns the investment part; `cashTermsForYear` splits it on the clamp; the finiteness loop; `validateParams`)
  - `src/engine/taxOverlay.ts` (`WorkingYearOutsideIncome` gains B's investment part as a REQUIRED field; `TaxYearInputs` gains the unclamped per-year investment array and the overlay's check on it; the overlay's backstops)
  - `src/intake/__tests__/otherIncome.test.ts`, `src/engine/__tests__/taxOverlay.test.ts`, `src/engine/__tests__/simulate.test.ts` (its exact-object pins on `ongoingIncomeForYear` and `workingYearOutside` gain the new field)
  - The hand-built `WorkingYearOutsideIncome` objects (about 49, across `dateSearch`, the engine's `oneTimeInflow`, `pricingWitness`, `simulate`, `taxOverlay`, `workingYearCheck`, `workingYearCredit`, `workingYearLedger` and `workingYearTaxDisclosure` tests) gain the field. Required, because an optional field defaulting to 0 is KTD2's trapdoor again.
- **Approach.**
  1. Per kind, per KTD4. The survivor vector multiplies by the stream's survivor percent inside the owner's `[start, end]` window, exactly as `taxableSurvivor` does.
  2. Drop an all-zero vector, so a run without one reads absent.
  3. Split the investment part on the §7 clamp: into `TaxYearInputs`' new array in an unclamped year, into the floor's outside income in a clamped one. Neither site reads it yet. Only object fields are added, so lint sees nothing unused.
- **Patterns to follow.** `taxableFull`/`taxableSurvivor` and the `hasSignal` drop in `otherIncome.ts`; the `taxable` split in `cashTermsForYear`.
- **Test scenarios.**
  - A rental of $26,400 with taxable part 1: the investment vector equals the taxable vector in every year of its window, and is absent outside it.
  - A `qualified: false` annuity with exclusion 0.4: investment = 0.6 × gross. With exclusion 1: no vector at all.
  - A pension, alimony and a `qualified: true` annuity together: no investment vector.
  - An `other` stream: investment = its taxable part.
  - A rental with survivor percent 0.5, owner dies in year d: from d + 1 the survivor vector is half the taxable rent.
  - `validateParams` refuses a NaN entry and a negative entry in either investment vector, through the existing income-vector message.
  - A clamped year with a rental: the floor's outside income carries the rental's investment part; the gross-up's ongoing investment part is 0.
  - An unclamped retired year with a rental, through `simulate`'s own hand-off (not an overlay-level object): `TaxYearInputs`' new array carries the rental's investment part. The array is optional like its siblings (`ongoingTaxableGrossUp?`), so a missed hand-off compiles; this test and U3's run-level twin are what catch it.
- **Verification.** `engine:identity` reads MOVED only on the `inputs` arm, only on keys whose params now carry an investment vector. Every output arm is IDENTICAL on all 88 keys.

### U3. The surtax charged

- **Goal.** Both pricing sites charge the surtax per R3 to R5, with the constants, ledger, solver version, witness and fixtures moved in one commit.
- **Requirements.** R1 to R6, R10; KTD1, KTD2, KTD3, KTD5, KTD7, KTD8.
- **Dependencies.** U2.
- **Files.**
  - `src/engine/constants/tax.ts`:
    - `niit.value` becomes `{ rate, thresholdMfj, thresholdSingle }`; its `status` field leaves the value (nothing reads it, and the shape test pins the value whole). It gains a primary citation and consumed status; its docblock says how the surtax is figured and that a conversion moves it.
    - `inOutRule`'s note moves NIIT to IN.
  - `src/engine/taxCore.ts` (the pricer; `ordinaryPlusCapitalGainsTax`'s required argument)
  - `src/engine/taxOverlay.ts` (both sites; the readings' bases; the k comment; the throw names the year's investment income)
  - `src/engine/validation/consumedConstants.ts`, `src/engine/pricingVersion.ts`, `src/engine/solver/solverCodeVersion.ts`
  - `src/engine/reference/solver-cases/*` (declare "investment income 0" in each world's rule boundaries)
  - New `src/engine/__tests__/netInvestmentIncomeTax.test.ts` (the Form 8960 helper and the year-level cases). It catches the rule and the composition; it misses a key-level move, which `engine:identity` catches.
  - Existing tests (all under `src/engine/__tests__/` unless named): `frozenNominalDeflation.test.ts`, `taxOverlay.test.ts`, `oneTimeInflow.test.ts` (the engine's, not intake's namesake), `inheritedLedger.test.ts`, `workingYearCheck.test.ts`, `src/ui/__tests__/workingYearTaxDisclosure.test.ts` (its engine call sites here; its copy in U5), `pricingWitness.test.ts`, `pricingVersion.test.ts`, `src/engine/constants/__tests__/vintageStamps.test.ts`, `src/engine/constants/__tests__/constants.shape.test.ts`, `src/engine/validation/__tests__/consumedConstants.test.ts`
- **Approach.**
  1. The pricer, its exported line helper (U4 imports it) and the required argument (KTD1, KTD2). Update every caller:
     - `ordinaryPlusCapitalGainsTax`: the two product sites (inside `federalTaxBesideSs` and `solveGrossWithdrawal`), the re-export in `taxOverlay.ts`, and 17 test calls in `inheritedLedger`, `pricingWitness`, `taxOverlay` and `workingYearTaxDisclosure` tests;
     - `federalTaxBesideSs`: its three private callers;
     - `workingYearFederalCharge` gains a portfolio investment-income argument: its product call in `solveGrossWithdrawal` and 10 test calls in `pricingWitness`, `taxOverlay` and `workingYearTaxDisclosure` tests.
  2. `solveGrossWithdrawal`: investment income = `gain` + the ongoing investment part. In the clamped branch the charge receives `gain` as P_nii.
  3. `prepareWorkingYearFloor` and `federalTaxBesideSs`: each reading's base per KTD5. `workingYearLawSteps` passes the costliest reading's base, inert for its `ssTaxable` read.
  4. `consumedConstants`: drop `tax.niit` from `NOT_RUN_CONSUMED` in `consumedConstants.ts`, and from `EXCLUDED_ROWS` in its test (whose "tax ON" arm's `not.toContain('tax.niit')` flips); add its witness row.
  5. Ledger v13 and solver 15 (KTD8).
  6. Widen the pricing witness: probes with investment income over the line on each side and each filing; the old probes kept as a verbatim legacy slice; a planted "surtax ignored" arm that must move the digest (the v12 precedent).
  7. Re-pin the vintage digest with a dated reason.
  8. Rewrite the comment above `GROSS_UP_MAX_PASSES` with KTD7's corners.
  9. Hand oracles: `federalByWorksheet` (`oneTimeInflow.test.ts`) and `solveGrossM5` (`taxOverlay.test.ts`) gain a Form 8960 term by line. The $600,000 non-excludable-gain fixture is re-derived by hand from the form.
- **Execution note.** Write the Form 8960 helper and AE1 to AE4 red first against the pricer, typed from the form's lines with figures from the primaries.
- **Patterns to follow.** `payrollTax.ts`'s deflated line; `seniorBonusFor`; ledger row v12, the witness's floor probes and the `fullyGoneAbove` vintage re-pin (paired with v6); `ssThresholdDeflation.test.ts`'s `oracleIndex` by `Math.pow`.
- **Test scenarios.**
  - Covers AE1: the helper by line gives $65,000 (line 12), $267,500 (13), $17,500 (15 and 16), and $665.00 (17), and the pricer agrees at the 2026 index.
  - Covers AE2: with the $50,000 conversion, $2,470.00. The conversion is in MAGI and never in investment income.
  - Covers AE3: a sale's taxed part through `homeSaleTaxableGain` gives the Q&A's $1,900.
  - Covers AE4: single, $760.
  - Covers AE6 (in `frozenNominalDeflation.test.ts`): at the anchor, MAGI exactly at the line owes 0. Ten years out the same real MAGI and investment income owe 3.8% of the excess over line ÷ `oracleIndex(year)`. Monotone in year.
  - Covers AE7: under the line all horizon with investment income > 0, the pricer returns +0 (`Object.is`). The federal total and a full run's rows equal the investment-income-0 call field for field.
  - Covers AE5: a scripted death in year d gives the joint line in d and the single line in d + 1. A sale in d + 1 pairs the $500,000 exclusion with the $200,000 line.
  - Covers AE8: a clamped year with rent and I, investment income binding. The check's tax line rises by 3.8% × (rent + I), and the costliest reading is the same reading as without the surtax.
  - The excluded reading's investment base excludes I. With the surtax binding, the excluded reading never becomes the costliest.
  - A sale in a clamped year that lifts MAGI over the line: the surtax on the base's I lands in the portfolio's increment (Cash Flows' Income tax), not in the check's tax line. That is the floor's attribution rule, pinned so it never reads as a misfile.
  - Through `simulate`, a retired household with no taxable bucket and rent over the line: each row's `taxPaid` rises by 3.8% of the binding side over the same run with the surtax at 0, so the unclamped investment array reaches the gross-up.
  - IRMAA's history: a year whose surtax raises the gross records a higher IRMAA MAGI, read two years on.
  - A pre-65 household over the line: ACA-MAGI comes from the gross that pays the surtax.
  - The convergence sweep's new axis converges within 192 passes. It covers a large rental with an uncapped torpedo, both filings, 2026 and 2066, and each side binding.
  - `consumedConstants`: a tax-on run lists `tax.niit`.
  - The shape test pins `niit.value` whole.
  - The ledger and solver pin reads `{ solverCodeVersion: 15, newestRepriceVersion: 13, … }`.
- **Verification.**
  1. `engine:identity`'s MOVED set sits inside U1's may-move set, and every predicted-IDENTICAL key is IDENTICAL. The readables of each moved named seed (date, grade, room) are recorded in this plan's "As built" bullet.
  2. U1's recommendation measurement is re-run on the tree, on the seeds U1 step 5 qualified; their count goes into U7's yield-entry bullet. An unchanged winner and runner-up passes, and a pass is evidence for those seeds only. A flip stops the build before U5. Diagnose which candidate's surtax rose and through which channel:
     - a flip traced to the MAGI channel (a conversion's or IRA draw's surtax, as in AE2) is the truth: it ships, and v13's `what` names it;
     - a flip traced to draw gain goes to `/council` with both runs' figures: ship with v13 naming the lean, or not. If the council favors withholding the changed recommendation until the yield build, that changes what the product promises, a framing fork, so it parks for Briggsy with the council's recommendation.
     Dropping the surtax from any figure is never an option: it reads rosy, against the Goal Capsule and R1.
- **As built (2026-11-29, b9-6).** `engine:identity` MOVED 75 of 88 keys vs `ab44150`, every one inside U1's 77 may-move keys; all 11 predicted IDENTICAL stayed IDENTICAL, and `failingwidest` and `yearfailingwidest` (may-move) did not move.
  - **Readables of the named seeds:** `homesale` lasting share 97.95% → 97.65%, room $7,400 → $7,300 (inside the MEASURED bullet's 1x to 2x bounds); `tablewidest` lasting share 86.1% → 85.7%, its date unchanged at year 6; `date`, `atceiling`, `date65`, `datenc`, `dateborder`, `dip` and `surplus`: every readable (date, lasting share, room) unchanged, only their tax figures moved.
  - **The winners on the tree** (U1's four seeds, the same full-precision solves; `solves-tree.json` in the tools folder): no flip. Winner, runner-up and grade are unchanged on all four. `surplus`'s winner and runner-up figures are unchanged to the dollar while its baseline (proportional, drawing taxable gain) falls $4,489 to $4,942,553, so its margin over the household's own plan widens; `buckets` stays no change (all arms fall $905 together); `order`'s winner falls $86; `health`'s winner falls $4,228 and its baseline $3,380. So on these seeds the lean shows as a wider margin, never a different pick. U7's yield-entry bullet carries this, worded per insight 133.
  - **The review** (three lenses, every finding refuted independently, `wf_a64e777e-9a7`; fixes `wf_e5ff974f-f98`): five minor findings, all fixed. Two comments corrected (an index-year count; the convergence sweep's reach, now saying the 0.61 and 0.76 corners are guarded by the derivation and the slope arm, with a taxable-first fixed point measured at k ≈ 0.758, still under 0.78). The R5 test now reads the IRMAA-MAGI the history records. Two new clamped-year run-level arms each kill a planted fault at the clamped call site (the portfolio's investment income passed as 0, rosy; as the conversion too, gloomy), verified red and restored byte for byte. `datesavedrisen`'s 2035 bottom line re-pinned 67,650 → 67,046, the $604 surtax on I that year.

### U4. The health tile counts the surtax

- **Goal.** `federalConversionMarginal` reports what the run charges on a converted dollar once the surtax is in.
- **Requirements.** R7; KTD9.
- **Dependencies.** U3.
- **Files.**
  - `src/shared/model.ts` (`HealthReadoutYear` gains the anchor year's median investment income); `src/engine/taxOverlay.ts` (`HealthYearSink` and its per-year push); `src/engine/simulate.ts` (the readout's medians)
  - `src/ui/healthSheetChrome.ts`; the line comes from U3's exported line helper in `@engine/taxCore`, never re-typed (the UI already imports from it)
  - `src/engine/__tests__/healthReadout.test.ts`, `src/ui/__tests__/healthSheetChrome.test.ts` (its readout default and its four `federalConversionMarginal` calls), `src/ui/screens/retirement/__tests__/healthCareView.test.ts` (its readout default)
- **Approach.** Per KTD9. Name the medians convention in the function's doc. No existing pin moves: the highest test AGI is $170,000 joint, under the line. AE9's binding case needs a benefit above about $158,000 joint (or $127,000 single) at the anchor, so its fixture uses mismatched medians, like the sheet's existing $200,000 case.
- **Patterns to follow.** The tile's existing finite differences on `taxableSocialSecurity` and `deductionStack` (one producer, nothing re-typed).
- **Test scenarios.**
  - Covers AE9: in the 85% phase with the MAGI side binding, the tile adds 0.038 × 1.85 ≈ 7.0¢ over today's figure. With investment income the smaller side, it adds nothing.
  - MAGI under the line, or no investment income: the figure equals today's exactly.
  - The readout's median investment income matches a hand median over a small path set.
- **Verification.** `engine:identity` reads MOVED only on `spine.healthReadout` and `deep.healthReadout`, only on keys whose anchor-year median investment income is positive (the field is absent elsewhere, KTD9), and nothing else moves.
- **As built (b9-7, 2026-11-29).**
  - The tile's surtax is a finite difference on the engine's own `netInvestmentIncomeTax` across the AGI step, the tile's existing pattern, so neither the rate nor the deflated line is re-typed. It equals KTD9's 0.038 × `agiStep` where the income past the line is the smaller side and +0 where investment income is; a step that straddles either kink reads the part on the far side. `investmentIncome` is a required argument (the absent field passes 0).
  - The field records the converged components' `realizedGain` plus the context's `ongoingInvestment`: the pair the gross-up hands the pricer.
  - Identity vs `095e5d7`: MOVED 76 of 88, each on its `healthReadout` arm alone. The sentence above was loose: the readout moves wherever ANY year's median is positive, and every key with a readout has such a year (KTD10's mid-run taxable bucket). The 12 unmoved are the 11 failing spine seeds and the refused `datesolo`. The move is additive: re-recording `health`, `homesale` and `tablewidest` with the field stripped reads the base bit for bit.
  - On screen: no shipped seed's tile moves (`healthSheetSeedGate.test.ts` pins 26¢ on the priced seeds and 28¢ on the early-claim seed through the real engine). AE9's 44¢ → 51¢ is the unit fixture's.

### U5. The words

- **Goal.** No sentence says the surtax is uncounted, and a new row on Settings' Tax Assumptions tab says how it is counted.
- **Requirements.** R8; KTD6, KTD11.
- **Dependencies.** U3 (and U4 before the Caddie walk).
- **Files.**
  - `src/ui/copy.ts`:
    - remove `recDiscNiit`, the `homeSaleSurtax` slot, `settingsOneTimeSaleLine`'s last sentence, and the second sentence of `assumptionWorkingYearTaxOmissions` (its first sentence stays true);
    - take the surtax out of `controlHealthOmissionsNote`, `controlHealthOmissionsNoteStatePriced`, `healthOmissionsNoteMedicare` and the six `rothOmissionsNote*`, deleting `rothOmissionsNoteStatePricedAll65` outright (its only item is the surtax);
    - add the new row's name and words (step 3);
    - fix the comments that carry the old premise.
  - `src/ui/recommendationView.ts` (the `niit` disclosure id: its type union, its builder entry, `DISCLOSURE_ORDER` and the comment that orders the scope note before it)
  - `src/ui/screens/retirement/cashFlowsView.ts` (its appended note)
  - `src/ui/stateTaxDisclosure.ts`: `composeRothOmissionsNote` returns `string | null` and returns `null` for an empty arm; its one product caller, `src/ui/screens/retirement/trayView.ts` (`rothNotes`), renders nothing on `null`. Health Care's notes come from `composeControlHealthOmissionsNote` and `healthOmissionsNoteMedicare`, edited in `copy.ts` above
  - `src/ui/screens/profile/drawers/oneTimeFields.ts`, `HomeSaleDrawer.tsx` (the read-back's surtax field)
  - `src/ui/screens/settings/settingsView.ts` (the sale line on the Methodology tab; the new row pushed onto the `tax` array, which renders on the Tax Assumptions tab after `conversion-tax` and `working-year-tax`). The row is hand-built the way the one-time-money row is (`{ seat, name, values, lines }`), because its lines carry a slot and a `METHODOLOGY_DISCLOSURES` entry takes only static `lineKeys`. `src/ui/assumptionRegistry.ts` gains only its `AssumptionSeat`. `src/ui/copyGuard.ts`
  - `e2e/rc-screens.spec.ts`: its "Gap 5 · U11 · a home sale" arm reads `slots.homeSaleSurtax`. `tsconfig.json` leaves `e2e` out, so typecheck won't flag the removed slot; only the fit run would.
  - Tests: `src/ui/__tests__/recommendationView.test.ts` (the arms that pin "the scope note right before NIIT" and `recDiscNiit` verbatim are rewritten or deleted), `src/ui/screens/tax/__tests__/strategiesView.test.ts`, `src/ui/shell/__tests__/Shell.test.tsx`, `src/ui/screens/retirement/__tests__/cashFlowsView.test.ts`, `src/ui/__tests__/workingYearTaxDisclosure.test.ts` (its copy and its row list), `src/ui/__tests__/stateTaxDisclosure.test.ts`, `src/ui/screens/retirement/__tests__/trayView.test.ts`, `src/ui/screens/retirement/__tests__/ActionItemsTray.test.tsx` (its omissions array names `rothOmissionsNoteStatePricedAll65`), `src/ui/screens/retirement/__tests__/healthCareView.test.ts`, `src/ui/screens/settings/__tests__/settingsView.test.ts`, `src/ui/screens/profile/drawers/__tests__/homeSaleDrawer.test.tsx`, `src/ui/__tests__/copyGuard.test.ts`
- **Approach.**
  1. Removals first (KTD11). A list that keeps one item takes a singular verb ("it could move this picture").
  2. No methodology row lists what federal tax counts today (the rows are market, longevity, survivor-ss, outlive-order, conversion-tax and working-year-tax), so the words get a new row in the `tax` array, on Settings' Tax Assumptions tab. Its body is a slot that reads `niit.value`'s rate, `thresholdMfj` and `thresholdSingle` directly, the way `settingsOneTimeSaleLine` reads `homeSaleExclusion.value`. Never the pricer's deflated line helper: in any year but the index's anchor it returns an amount no law sets, beside the words "set by law". Never type $250,000, $200,000 or 3.8% into copy: the shape gate's inlined-values list leaves those figures out as too common, so nothing would catch a drift.
  3. The words, drafted here and flagged (the builder may tighten them, never widen them). The row's name, a static copy key with no figure in it: "Tax on investment income". Its body: "Federal tax includes the 3.8% tax on investment income once your income for the year passes $250,000 for a couple or $200,000 for one person. It's charged on whichever is smaller: your investment income, or how far your income goes past that line. Those two lines are set by law and don't rise with prices, so in today's dollars they fall a little each year. Investment income here means gains on what's sold from a taxable account, the taxed part of a home sale, rent, the taxed part of an annuity bought with after-tax money, investment income while working, and any income entered as "Other". The tool doesn't ask what "Other" income is, so if it isn't investment income, this tax can read high. Money taken from retirement accounts, conversions to a Roth included, is never investment income, but it counts toward the income measured against the line."
  4. `settingsOneTimeSaleLine` keeps its survivor clause ("this tool does neither, so a survivor's taxed gain can read high"), though U3's code note says the left-out reset leans either way. The register's Tier 0 *On a survivor path a home sale's gain misses two survivor rules…* already records that both "can read high" lines name only the usual direction, and its build changes them. Leave them for that build, not this one.
  5. Every new or changed string is quoted verbatim in the commit message and in the plan's "U5's new words" bullet, and every removed one is named there too, Briggsy's own `recDiscNiit` and the `homeSaleSurtax` slot that carries his words included (the register gives him any change to his words).
- **Patterns to follow.** `composeRothOmissionsNote`'s per-arm composition; the `SLOT_RENDER` samples in `copyGuard.test.ts`.
- **Test scenarios.**
  - Tax Strategies' disclosures no longer include `niit`: `DISCLOSURE_ORDER` reads `['ss-claim-fixed', 'inherited-pace', 'all-in-scope', 'state-tax', 'heir-bracket', 'aca-slcsp']`, and the one-household list in `strategiesView.test.ts` drops `'niit'`.
  - The state-priced, all-65 Roth arm composes no note, and the tray renders no empty "Not counted here:".
  - `healthOmissionsNoteMedicare`'s remaining item reads with a singular verb.
  - The sale drawer's read-back has no surtax line on `homesale`.
  - Settings' Home sales row ends at its survivor sentence.
  - The `working-year-tax` row on the Tax Assumptions tab carries one sentence in both arms. The new row renders on that tab, after `working-year-tax`.
  - `copyGuard`: no key or slot is left unrendered, and a new slot has its sample.
- **Verification.** The `verify:fit` arms that read the changed slots (Health Care's footnotes, the tray's Roth row, Settings' Methodology and Tax Assumptions tabs, and `rc-screens.spec.ts`'s home-sale arm), run on Windows alone with `-g` (`docs/landmines.md`, the fit gate's slot bullet).
- **U5's new words (b9-7, 2026-11-29; each flagged for Briggsy, none held).**
  - REMOVED, Briggsy's own words: `recDiscNiit` ("A federal surtax on higher investment income isn't counted here, and it could apply.") on Tax Strategies, Cash Flows' notes and as `assumptionWorkingYearTaxOmissions`' second sentence; the `homeSaleSurtax` slot that carried them on the sale drawer ("…and it could apply to this gain, so {year}'s tax may read low."); the same sentence at the end of `settingsOneTimeSaleLine`. The `niit` disclosure id left `recommendationView.ts`.
  - REMOVED outright: `rothOmissionsNoteStatePricedAll65` ("Not counted here: the net-investment-income tax — it could move this picture."); that arm now composes no note.
  - CHANGED (the surtax taken out of each list):
    - `rothOmissionsNote`: "Not counted here: state income tax and pre-65 health-plan side effects — each could move this picture."
    - `rothOmissionsNoteStatePriced`: "Not counted here: pre-65 health-plan side effects — they could move this picture."
    - `rothOmissionsNoteAll65`: "Not counted here: state income tax — it could move this picture."
    - `rothOmissionsNoteAcaPriced`: "Not counted here: state income tax and differences in plan cost-sharing — each could move this picture. The income-based discount itself is already in these numbers, including what a conversion does to it."
    - `rothOmissionsNoteStatePricedAcaPriced`: "Not counted here: differences in plan cost-sharing — they could move this picture. The income-based discount itself is already in these numbers, including what a conversion does to it."
    - `controlHealthOmissionsNote`: "Not counted here: state income tax, differences in plan cost-sharing, state-level subsidy top-ups, and a surviving spouse's chance to have the Medicare surcharge rechecked sooner — each could move this picture."
    - `controlHealthOmissionsNoteStatePriced`: the same without "state income tax,".
    - `healthOmissionsNoteMedicare`: "Not counted here: a surviving spouse's chance to have the Medicare surcharge rechecked sooner — it could move this picture."
    - `assumptionWorkingYearTaxOmissions`: its first sentence alone.
  - The plan's rule said a one-item list takes "it"; the build tightened it to the noun's own number ("they" for "side effects" and "differences", "it" for "state income tax" and "chance").
  - NEW, Settings → Tax Assumptions, after the working-year row: the name "Tax on investment income" and the plan's step 3 words, tightened in one place ("the taxed part of a home sale's gain", where the draft said "of a home sale"), the rate and both lines read from `niit.value`.

### U6. The Caddie pre-walk on the changed screens

- **Goal.** A cold read of every surface whose words change. The U11 card's own release condition, "PILOT-CLEARED when the surtax build charges it" (`docs/caddie/cold-read-log.md`), is met at U3; this walk confirms it or re-holds it with a reason. A figure that moves with no new words is U3's readables, a correctness question the Caddie does not own.
- **Requirements.** R9.
- **Dependencies.** U4, U5.
- **Files.** `docs/caddie/cold-read-log.md`; `e2e/caddie-walk.spec.ts`'s `SEED_EXTRAS`, which today has a row for `homesale` alone:
  1. `homesale` gains a `pickTab(copy.settingsTabTax)` capture: the walk opens only Settings' Methodology tab today, and no walker reaches Tax Assumptions.
  2. A tray walker: open Action Items, pick Strategies → the Roth row, choose "a set amount each year" (the omissions note renders only then: `ActionItemsTray.test.tsx`). Rows for `nc` (state-priced, all 65+) and for a pre-65 seed on marketplace coverage, chosen at U6 from the arm the tray shows.
- **Approach.** Walk through `/caddie` with `CADDIE_TARGETS`:
  1. `seed:homesale`: the sale drawer's read-back, Settings → Methodology's Home sales row, Settings → Tax Assumptions' new row and trimmed `working-year-tax` row, Health Care's footnotes, Cash Flows' notes under the table.
  2. The tray walker's two seeds: the Roth row's note.
  3. `solve:surplus`: Tax Strategies' disclosures, which render only after a solve.
  4. One false-pass hunt over the sale's figure screens (Probability's room line, Cash Flows' Summary and Income drill, Maps on 2030), for a calm-but-wrong reading.

  Each state is proven present in the bundle before any seat reads.
- **Test expectation.** None. A cold-read walk; the chaired card is the record.
- **Verification.** A chaired card is filed. U11's card says released, or re-held with the hold's reason.
- **As built (b9-7, 2026-11-29).** The card (`docs/caddie/cold-read-log.md`, 2026-11-29) is PILOT-CLEARED for the unit's slice, and U11's card is released. Two rounds changed U5's words, each flagged for Briggsy:
  - the row's first sentence: "…passes $250,000 for the two of you together (one line for the couple, not one each), or $200,000 once one of you is on your own. That income is your total for the year before deductions: pay, pensions, the taxed part of Social Security, money taken from retirement accounts (conversions to a Roth included) and investment income. The tax is charged on whichever is smaller…";
  - its list item "the investment income you enter for a working year", and its last sentence cut to "Money taken from retirement accounts is never investment income.";
  - `assumptionWorkingYearTaxOmissions`: "The investment income you enter for a working year counts only for whoever is still working; the tool doesn't ask for it from someone who has stopped."
  - Three seats asked why dividends and interest are not on the row's list (the yield residual): parked on Briggsy's yield call, never drafted (KTD11). U7's register pass carries the Cash Flows pointer (`verdictStatePricedDoorTail`), the Winner card's mixed rounding grains and the yield's reach on Health Care's marketplace room.

### U7. The docs and register

- **Goal.** Every doc that says how tax is figured says the surtax is in, and every leftover has a home.
- **Requirements.** R10.
- **Dependencies.** U3 to U6.
- **Files.**
  - `docs/architecture.md`: a §7 bullet (what counts, the line's frame, the readings' bases, KTD7's corners); §8's `niit` consumed; the IN list; the surtax taken out of §7's home-sale bullet's "Left out" list and out of both of §7.4's "What it leaves out" bullets.
  - `docs/product.md`: NIIT moves to IN in §4's D6 row and in Scope boundaries' tax IN/OUT line, by the line's own test, as the state-tax unit did; it leaves R40's income-side OUT list.
  - `docs/decisions/other-income-r40.md`: a dated note on its NIIT line that the surtax build moved it IN (the record keeps its original words).
  - `docs/glossary.md`: an entry for the surtax.
  - `docs/roadmap.md`: a You-Are-Here row.
  - `docs/plans/rightcapital-map.md`: gap 12's NIIT built; a gap 10 bullet.
  - `docs/backlog.md`:
    - close the surtax entry with where each leftover went;
    - the Tier 3 *Knowingly omitted costs* bullet;
    - bullets on the yield entry (U3's measured winners and the count of seeds that measured the tilt, worded per insight 133; its Prescription (2) gains the surtax slice for Briggsy's words; its title's "nothing says so" is stale against Cash Flows' `workbenchYieldAllYears`), the annuity exclusion-ratio entry, the price-index-anchor entry, and the brokerage cost-basis entry (its build moves the surtax's base, so its hand fixture carries the Form 8960 term);
    - the Tier 0 *The 2026-10-06 pre-land read's other pre-existing findings…*: its NIIT-direction bullet answered by U1 and U3's measurement, its `working-year-tax` "here" bullet closed by U5's removal;
    - new entries for the `other` ask, the rental's taxable part in rental terms, and a surtax-line conversion anchor.
  - `docs/plans/5-workbench-plan.md`: its lines that keep `recDiscNiit` verbatim and say the engine computes no investment-income surtax, amended to the built state.
  - `docs/landmines.md`: the per-reading investment base; the required argument. (The positive-only add guards a −0 that KTD2 shows cannot occur, so it gets no landmine.)
- **Test expectation.** None. Documents only.
- **Verification.** `pnpm verify:doc-stats` exits 0, after `pnpm doc:reanchor` has re-anchored moved citations once.
- **As built (b9-8, 2026-11-29).** Every file above, plus the stale lines the build made false outside the list: the roadmap's gap 5, workbench U7 slice 2 and RC20 rows; the Act 6 plan's honesty inventory and gap order; the early-withdrawal spec's KTD7 (the docstring at `solveGrossWithdrawal` says 0.78 since U3); and in the register, the long-term-care, working-year-row, small-gaps and Medicare-pointer entries.
  - **The register:** the surtax entry is CLOSED with where each leftover went (every R10 residual, every deferred item, each non-goal as "considered, not built" with its direction). Four new entries: the `other` ask and the rental's taxable part in rental terms (Tier 1, both gloomy), a conversion anchor at the surtax's line (Tier 1, optimality), and the Winner card's figures not subtracting to its headline (Tier 2: each arm and the headline round on the same $10,000 step but separately, so ~$5,200,000 − ~$4,940,000 reads $260,000 beside "~$250,000 more"; U6's card called it mixed grains). *A disabled primary told apart by tint alone…* closed too: its one open item, why the tool leaves the surtax out, lost its premise.
  - The yield entry's title now says that outside a clamped working year only Cash Flows' notes name the gap (`workbenchYieldAllYears`); its lead words are unchanged, so every citation of it still resolves.
  - The register's `staleness.ts` citations near the healthcare-clock bullets were stale from before b9-6; six were re-pointed by content.
  - `pnpm doc:reanchor HEAD` moved 26 doc-to-doc citations once (25 checked as pure shifts by `check-reanchor-moves.mjs`); the frozen records (`e2e/held/fit-24px-measurements.md`, `docs/council-log.md`, the quoted examples in `docs/landmines.md`) were put back. No code file moved, so the positional pair-check had nothing to pair.

### The whole-file review (b9-8, 2026-11-29)

- **Who read it.** Seven lenses on opus at xhigh, each reading whole files over `400288e2..54360da0` against one contract brief: correctness, architecture and contracts, testing, idiom and simplicity, the words and the tile, and two adversaries (thresholds and kinks; caller contracts and state changes). None crashed.
- **No wrong figure.** Correctness re-derived AE1 to AE4 by hand. The caller adversary traced every route investment income takes into the pricer and probed a death year: each year's tax matched the hand formula to within 3e-8, full rent then half, joint line then single. The kinks adversary swept about 3.4 million gross-up points: the steepest surtax slope is 0.758 (single 2026, rent $75,000, Social Security $195,000), under the 0.78 the pass cap is sized for, and the overall maximum is still the old straddle corner, which the surtax does not touch.
- **Fixed, each checked against the code first:**
  - A test gap, proved by a planted fault. The floor's one-reading branch (no entered I) with B's investment part above 0 was priced by no test: setting that reading's investment base to 0 passed all 3,166 engine and intake tests, and it would drop a working household's surtax on rent (rosy). The new arm in `netInvestmentIncomeTax.test.ts` ($26,400 of rent, MAGI $426,400, $1,003.20 by Form 8960's lines) fails on that fault and passes on the code.
  - The Settings row's second sentence (flagged for Briggsy): "That income is your total for the year before deductions: pay, pensions, the taxed part of Social Security, money taken from retirement accounts (conversions to a Roth included) and investment income." now reads "That income is everything taxed in the year, before deductions: pay, pensions, the taxed part of Social Security and of money taken from retirement accounts (conversions to a Roth included), investment income, and any other taxed income." The old words counted a Roth withdrawal, which is never income, and left out taxed alimony.
  - Stale comments: `netInvestmentIncomeTaxLine`'s docblock said the tile reads it (the tile reaches it through the pricer); `federalConversionMarginal`'s formula and its byte-identity sentence left out the surtax term; `investmentIncomeP50`'s doc called the sum "never re-assembled" when the readout sink sums the same two parts as the gross-up (it now says a new source must be added to both); `copy.ts`'s "the single-item variant says it" (two arms say "they"); `rankingStability.ts`'s tax-accrual citation, 4 lines off since before this build.
- **Advisory, not fixed:** the state floor and `workingYearLawSteps` read only `.ssTaxable` through `federalTaxBesideSs` (bit-identical either way; a refactor would need an identity run for no figure); the Settings row's test cannot tell `niit.value` from typed-in figures (a law change is rare, and a test for it would mock the constants module); the tray's empty Roth arm is proven at the composer, not the tray; `solveGrossM5`'s Form 8960 term never fires (every caller sits under the line; the sale-slice arms own the shared `gain`); the tile reads the line from the draft's filing like its bracket term (a survivor's median path at the first marketplace year could read up to 7¢ low, rare); the line deflates on the Trustees price path while flat-dollar income deflates at the market's mean (shared with §86, insight 135's frame); the Settings row shows for a household whose run prices no tax (as its sibling rows do).
- **Rounds two and three were not run.** The fix diff is one test arm, comments and one sentence: no new code path for a second round to read, and the harm gate's question (can a figure read rosier with no word?) is the one both adversaries answered for the build.

---

## Verification Contract

| When | Check |
|---|---|
| Every commit | `pnpm typecheck`, `pnpm lint`, and the unit's test files (`pnpm vitest run <files>`) |
| A commit touching `src/engine`, `src/intake/intakeMap.ts` or `src/intake/otherIncome.ts` (U2, U3, U4) | `pnpm engine:identity` against its parent, alone on a quiet tree, with edits finished before it starts. Its first line goes in the commit message, and its MOVED list is read against U1's predictions. |
| U3 | U1's recommendation measurement re-run on the tree |
| A copy slot added or removed (U5) | its `SLOT_RENDER` sample in `copyGuard.test.ts` |
| A changed slot's text (U5) | the `verify:fit` arms that read it, on Windows, alone, with `-g` |
| Any commit that adds tests or edits a cited file (U2 to U5, U7) | the test count in README and the roadmap updated, `pnpm doc:reanchor`, then `pnpm verify:doc-stats`, before the push |
| After each push | CI's four jobs, read by the full sha |

---

## Definition of Done

- Each engine or words unit (U1 to U5) was opened with `/brief <its topic>`.
- U1's predictions were written before U2's first edit, and U3's MOVED list was read against them with no unexplained key.
- AE1 to AE9 each hold in a named test.
- The whole-file review ran with an adversary, and every finding was verified against the code.
- U6's card is filed, and U11's hold is released or re-held with its reason.
- Every scope item and residual has its register entry or bullet, and the surtax entry is closed.
- Every new or changed string is quoted verbatim, and every removed one named, in the plan's "U5's new words" bullet and in the close's "For Briggsy" line.
- No code from an abandoned approach is left in the diff.
