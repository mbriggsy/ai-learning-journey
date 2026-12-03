---
title: The Yearly Yield - Plan
type: feat
date: 2026-11-29
deepened: 2026-11-29
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# The Yearly Yield - Plan

## Goal Capsule

- **Objective.** Every figure the tool shows or ranks on counts the interest and dividends a brokerage account pays each year, in the year it pays them, and figures a realized gain on a cost basis that loses value with prices as tax law does. That covers each year's income and tax, the 3.8% surtax, Social Security's taxed share, the marketplace and Medicare income lines and the room under them, the date, the grade, the spend room and the recommendation. Outside the residuals R21 records with their direction, neither the yield nor the basis reads rosier than the truth any more.
- **Means.** Commit A shrinks the taxable basis each year by the one price index (KTD1). Commit B adds a reinvested yield on the year's opening taxable balance, from the household's own 1099s or a sourced estimate, taxed by kind in every reader of the year's income (KTD4 to KTD11).
- **Authority.** Requirements win on product behavior and KTDs win on mechanism. Project law outranks both: `CLAUDE.md`, `docs/architecture.md` (§3 the one draw, §5 reduce-to-spine, §7.1, §8 constants), `docs/product.md` §4 (D7). Council `wf_e918a1c7-bf0` (`docs/council-log.md`, the 2026-11-29 row; the register's yield entry, its COUNCIL RULED bullet) outranks this plan on the model; a conflict found at build goes back to it, never quietly resolved. On a tax rule the Code and the IRS's forms and instructions (1099-DIV, 1099-INT, Pub 915, Form 8960, Form 8962) outrank this plan, and for the estimate's table each named fund's own published documents do.
- **Execution profile.** Commits on main, one per unit (the project's rule: no branches, no pull requests). Every commit that touches `src/engine`, `src/intake/intakeMap.ts` or the profile producer carries `pnpm engine:identity`'s first line in its message. U2 (commit A) is committed and its crown re-read before U3's first edit. U4 and U5 land back to back: between them the account drawer has no form section and the working-year question still says nothing about which money.
- **Who finishes.** The pilot builds every unit. New words ship flagged for Briggsy's read, never held (his 2026-07-11 clearance grant). What leaves the pilot: a recommendation flip traced to a disclosed residual goes to `/council` before U5; a council lean toward withholding a recommendation parks for Briggsy; the per-account mix stays his parked call (this build measures its cliff cost for him and builds nothing); the advocate's dissent changes the drawer's shape only on his read.
- **Stop conditions.** Stop and diagnose when:
  1. a key moves that the unit's prediction called IDENTICAL;
  2. a hand fixture disagrees with the engine (never re-pin to the engine's number; where the build itself breaks the fixture's own premise, the premise is restored as U2's step 5 says, and its hand figure stays);
  3. the gross-up throws in any sweep, or the k probe measures above 0.78;
  4. a crown's winner, runner-up or grade differs from the previous read (routed as U2's and U4's verification say);
  5. a primary source contradicts a KTD (a MAGI definition, a box's meaning, a sleeve's figure);
  6. a product params builder is found that does not carry the yield profile.

---

## Product Contract

### Summary

The engine charges the yearly interest and dividends of the household's taxable (brokerage) money in every simulated year. The yield is figured on the year's opening taxable balance from each account's typed 1099 figures, or from an estimate (the household's stock, bond and cash shares times a sourced, dated table), and it is reinvested: taxed that year, added to the cost basis, never spent. First, in a commit of its own, the basis stops holding its value in today's dollars and shrinks each year with prices. Tax-free interest, typed only, enters Social Security's provisional income and both health incomes. The account drawer shows the estimate in dollars and takes the forms; a cliff or surcharge readout resting on the estimate says so. Cash Flows' stopgap line goes, and Settings says how the yield is figured and that rates and mix are held.

### Problem Frame

The engine draws one blended total return a year, and a taxable account's yield rides inside it. Tax reaches it only as pro-rata gain on a later withdrawal (the `taxOverlay.ts` header's M5 bullet). So no year's ordinary income, §86 provisional income, marketplace income (ACA-MAGI), Medicare income (IRMAA-MAGI) or surtax base carries the yield the household really receives. The basis has the opposite lean: it is held at today's dollars forever, so the inflation part of every future gain is never taxed. Today the two errors roughly cancel in a draw's gain; fixing one without the other leaves an error that compounds (the council red team's derivation: after ten years on a 60/35/5 pool, a draw's gain share reads about 7% against a true 28% if the yield is credited to a basis that never shrinks).

The measurement (`f237db21`, the register's yield entry, MEASURED bullet) shows the gap is material wherever taxable money sits:
- On `?seed=health` the Health Care page prints "~$19,500 of room" under the marketplace cliff while the account's 2026 yield at the measurement's readings is $23,445, enough to put the steady path over the cliff in every marketplace year. Those readings take bonds at 5.0%, a 30-day SEC yield that KTD3 rejects because it runs above what bond funds pay. With the same stock and cash readings, the yield clears the room only if bonds pay about 3.74% or more ($19,475 of room less the $7,695 the stock and cash shares pay, over $315,000 of bonds). So whether `health` crosses is settled by the build's own sourced table (U3, step 1), not by this plan.
- Households whose required withdrawals build taxable money with no account entered (the `surplus` family): the yield would add to the surtax in 56 to 58% of their path-years and push 18 to 21% of their billed Medicare years over a surcharge step.

D7 (Briggsy, 2026-10-21) makes the gap a build: use the household's figures where given, ask where missing, say only the unknowable can't be known. Briggsy pulled it into Act 5 on 2026-11-11 (the workbench plan's KTD32). Until it lands, U19's marketplace and Medicare lines and U22 wait, and Cash Flows carries a stopgap line (`workbenchYieldAllYears`) that names the gap.

The origins are the register's Tier 0 *The taxable account's yield never reaches a year's tax base…*, *The brokerage account's cost basis is held at today's dollars forever…* (Prescription (2), SCHEDULED as this build's commit A) and *Investment income is asked only of whoever still works…* (its NEGATIVE: once the yield lands, the ask covers money outside entered accounts).

### Requirements

**The cost basis (commit A)**

- R1. Each year the taxable cost basis loses value with prices: the dollars the household paid stay fixed, so in the engine's real dollars the basis shrinks by that year's price rise, measured from the year the household typed it (KTD1). Every realized gain, its federal tax, its surtax and a priced state's tax read the result.

**What the yield is**

- R2. In each year whose opening taxable balance is above $0, taxable money pays a yield: that balance times the pool's profile, split four ways: ordinary income (interest, and dividends that are not qualified), qualified dividends, capital-gain distributions, and tax-free interest.
- R3. The yield is reinvested. It brings no cash toward the year's spending, the year's one market return already holds it (no second draw, no addition to the balance), and all of it, the tax-free part included, joins the cost basis at the year's top.
- R4. A year whose opening taxable balance is $0 carries no yield, and a run whose taxable ledger is $0 in every year of every path gives the same answer, byte for byte, as before this build (the workbench plan's R27).

**Where the rates come from**

- R5. A brokerage account the household gave its 1099 figures for uses them: 1099-DIV boxes 1a, 1b and 2a, 1099-INT boxes 1 and 3 (box 3 is Treasury interest, which box 1 leaves out), and tax-free interest (1099-INT box 8 plus 1099-DIV box 12), each divided by the account's December 31 balance for the same tax year.
- R6. An account without a complete form uses the estimate: the household's own stock, bond and cash shares (the blend its growth uses) times a dated, sourced table of each sleeve's yield, its qualified share and its capital-gain-distribution share, each share a fraction of that sleeve's whole yield. A blank box is never read as $0; a $0 typed in a box is $0.
- R7. Money the run itself moves into taxable carries the estimate: required-withdrawal excess, inherited-IRA cash beyond the year's need, one-time money (a home sale's kept money included), the left-over credit and taxable deposits.
- R8. Taxable money carries one dollar-weighted profile, set at year 0 from the entered accounts and re-weighted only when run-built money lands. Neither the rates nor the household's mix change over the years, and one plain line says so.

**How it is taxed**

- R9. Qualified dividends and capital-gain distributions are taxed at the long-term rates, stacked on ordinary income like a realized gain; the rest is ordinary income. All of the taxable yield is investment income for the 3.8% surtax and sits in the year's AGI, Social Security's provisional income, the marketplace income, the Medicare income (billed two years on) and the deduction's MAGI.
- R10. Tax-free interest is typed only, never estimated. It stays out of AGI, federal tax and the surtax, and it counts in Social Security's provisional income, the marketplace income and the Medicare income, all in the same commit.
- R11. A priced state taxes the taxable yield on its own channel: North Carolina at its flat rate inside its base, Pennsylvania at its flat rate at any age, Florida not at all. Tax-free interest enters no state's base.
- R12. In a working year whose draws the clamp holds at zero, the yield is the portfolio's own income. It never joins the household's outside income (pay, clamped other income and the entered investment income I) or the Medicare-income override, and the three readings of I keep today's figures bit for bit.
- R13. Every reader of a year's income carries the yield: federal tax with the surtax, Social Security's taxed share, the marketplace subsidy and its cliff, the Medicare surcharge two years on, a priced state's tax, the bracket-fill policy's room under each line, the solver's conversion anchors, the health readout and its conversion tiles, the year-by-year table's tax and income lines, and the working-year money picture's line that savings pays a tax.

**What the household sees**

- R14. A brokerage account's drawer says, in dollars, what the account would pay in a year at today's balance, and offers an optional section for one year's 1099 figures and that December 31 balance.
- R15. A marketplace-cliff or Medicare-surcharge readout whose reading rests on the estimate for an entered account (the room under the cliff or the word that a year is over it, a surcharge step) says so and takes the household to that account's form. Tax Strategies' Winner card carries no such line in this build: whether it gets one is Briggsy's call (Key Decisions).
- R16. The working-year investment-income question asks only for money outside the accounts entered in the plan.
- R17. Cash Flows stops saying the tool leaves the yield out. Settings' "Tax on investment income" row lists the yield, and a new Settings row says how the yield is figured and that the rates and the mix are held at today's.
- R18. When the table is re-verified and its figures change, a saved plan's re-entry says the figures it read were updated, through the blend clock's nameless line, and only for a run that reads the estimate.
- R23. Cash Flows' Income drill shows each year's yield as income with no money moved, the way it shows a home sale's taxed gain, so the year's tax never rises with no income behind it.

**What the build measures and leaves out**

- R19. The crown on `surplus`, `buckets`, `order` and `health` (goal "leave more", full precision) is read at HEAD, after commit A and after commit B, so no move is credited to the wrong commit.
- R20. Three residuals are measured per path, rosy and gloomy counted apart, with no direction claimed before: the yield on dollars drawn at the year's top, the missing arrival-year yield on required-withdrawal excess, and a bond-heavy basis that passes its value.
- R21. What the build still leaves out is recorded with its direction in the ledger rows and the register:
  - the residuals R20 measures (each with its measured counts);
  - the per-account mix: the estimate uses the household blend, so it reads ROSY where the brokerage account holds the household's bonds or cash and an IRA its stocks, and gloomy the other way round (U3's adversarial review, 2026-12-02, through the real producer and the shipped table: $500,000 of BND in brokerage beside $1.5M of VTI in an IRA reads $9,312 a year against $20,995 at BND's own row, $11,683 of taxable income missing, about three times `health`'s cliff margin; $500,000 of VMFXX reads $8,637 against $18,297; the parked entry's own layout, stocks in taxable and bonds in the IRA, reads $17,101 against $5,417, gloomy). R22 measures the cliff cost of both layouts;
  - the stock sleeve stands for US stocks, so international holdings' higher yield reads low (rosy, untyped accounts only);
  - the Treasury-interest state exemption, NC and PA (gloomy);
  - tax-free interest from another state's bonds, which NC adds back and PA taxes (rosy);
  - the §199A deduction on REIT dividends and the foreign tax credit (gloomy);
  - box 2a's unrecaptured §1250 and 28% gain priced at the long-term rates, and the shareholder's own holding period for qualified dividends (rosy, small);
  - rates and mix held for life (either way; re-verified yearly);
  - a target-date fund whose ticker row was corrected at the table's 2026-06-11 pin pass reads its cash sleeve at the bond sleeve's rate, because those 15 pinned rows (Fidelity Freedom, T. Rowe Price Retirement, State Street Target Retirement and one JPMorgan SmartRetirement fund) store the fund's cash inside its bond share (`tickerBlend.ts`'s header: `{stock, 100 − stock, cash: 0}`; 8.23% of Fidelity's Freedom Index Retirement Fund, by its row's citation; the direction follows the table's two rates). A money-market fund is not in this residual: its ticker rows store cash as 100, and so does the 3-choice classifier's cash choice, so it reads at the cash rate however it is entered;
  - a plan built before the index's anchor year keeps its basis flat until the anchor (rosy, aged plants only);
  - deposits into a typed account priced at the estimate (either way);
  - a typed form has no 1099-INT box 10 (market discount a holder elects under §1278(b) to report yearly, outside box 1), so it reads as $0 (rosy, rare: typed accounts holding individual discount bonds with the election made);
  - a typed form has no 1099-OID line, so original issue discount (box 1, and box 8 for Treasury obligations, such as a TIPS' inflation adjustment or a zero-coupon Treasury) reads as $0 (rosy, typed accounts only: the same miss the box-3 correction fixed; fund holders get no 1099-OID); the bond-premium boxes (1099-INT boxes 11 to 13) are left out too, which reads interest high (gloomy). Box meanings as known at planning, re-read with the other primaries at build;
  - a typed form from an account funded or emptied during its tax year (rosy when funded, gloomy when emptied; the drawer's dollar sentence shows the amount the form implies).
- R22. The per-account mix's cost at the marketplace cliff is measured for Briggsy: the yield under each brokerage account's own mix against the household blend, on the `health` family, on the parked entry's own case (stocks in taxable, bonds in pre-tax, the gloomy side) and on its mirror (bonds or cash in taxable, stocks in pre-tax, the rosy side U3's review measured). It is a scratch probe, and it goes into the close's "For Briggsy" line led by the pilot's recommendation (keep the household blend for the yield, or open the per-account mix), never the raw figure alone. The per-account mix is not built.

### Key Decisions

- **Two engine commits, the basis first and alone.** A yield credited to a basis that never shrinks leaves one rosy error that compounds; the basis fix was prescribed and unblocked. (Council-ruled, `wf_e918a1c7-bf0`.) Governs R1, R3, R19.
- **The estimate uses the household blend, not each account's own mix.** The register's *Each account's stock/bond mix is averaged into one household mix…* says nothing is built before Briggsy's ruling, and growth runs at the household blend. (Council-ruled.) Governs R6, R22.
- **The typed form's denominator is the same tax year's December 31 balance, and the form includes box 2a and tax-free interest.** These close the Honesty Hawk's veto conditions (a mismatched moment, a missing tax-free term, capital-gain distributions left out). (Council-ruled.) The plan adds 1099-INT box 3: box 1 is "interest not included in box 3", so a complete form without box 3 would read a household's Treasury interest as $0, rosy, and only for the household that typed its forms. (Pilot's correction in the veto's own terms, recorded for the council's row.) Governs R5, R10.
- **Tax-free interest enters no state's base; interest on another state's bonds is filed, not built.** (Council-ruled for Pennsylvania; the plan files North Carolina's add-back, N.C.G.S. §105-153.5(c)(1), with it.) Conflict call-out: `stateTax.ts` otherwise leans high where a channel cannot be split (its 59½ gate), and this residual leans low. No seed types tax-free interest, so nothing shipped moves; it returns to the council if a household's muni holdings make it material. Governs R11, R21.
- **Reinvested, on the opening balance, credited at the year's top.** Paid out would override the withdrawal-order lever; the opening balance keeps the gross-up one-dimensional. (Council-ruled.) Governs R2, R3, R20.
- **Run-built money takes the estimate.** No form exists for money the run creates. (Council-ruled.) Governs R7, R8.
- **I keeps its three readings; its question narrows to outside money.** The workbench plan's R27 forbids moving a working household with no taxable money. (Council-ruled.) Governs R12, R16.
- **Rates and mix are held at year 0's, and one line says so.** (Council-ruled.) Governs R8, R17.
- **Run-built money re-weights the pool when it lands.** The council ruled both "run-built money takes the estimate" and "the profile fixed at year 0", and with a typed form in one pooled ledger both cannot hold literally. KTD7 re-weights the pool by dollars when run-built money lands, and only then: the rates stay year 0's, and only the share on the estimate grows. (Pilot's reconciliation of two council rulings, recorded on the council's log row beside the tripwire and box-3 corrections.) Governs R7, R8.
- **Cash Flows' Income drill shows the year's yield (R23, KTD17).** Neither the council nor the workbench plan's U23 asks for it, but without it the Income tax column rises in a year with no income shown behind it; the home sale's taxed gain set the pattern (`homeSaleTaxedGain`). (Pilot's call, flagged.) Governs R23.
- **The estimate flag points only at entered accounts.** Money the run builds has no form to type; Settings' new row covers it. (Pilot's call, flagged.) Governs R15.
- **Tax Strategies' Winner card gets no estimate line in this build; whether it should is Briggsy's call.** The council's duty names cliff and Medicare-surcharge readouts only. The register's yield entry (its Prescription (2)) leaves any yield word on Tax Strategies to him, with no word until he rules. The card's ranking reads the same estimated yield, so the close's "For Briggsy" line asks him, with the line ready: the estimate line below, on the Winner card, linking the same way. Recommended default: no line. Almost no household types its forms, so the line would sit on the main recommendation card nearly all the time, and Settings' new row already says how the yield behind every figure is found. (Briggsy's call; recommended default, no line.) Governs R15.
- **The drawer ships the box-number section.** The advocate's dissent (one yearly dollar figure at today's holdings, no box numbers) flips it if Briggsy's read finds the section a stumble. (Council-ruled, with that named flip.) Governs R14.
- **Every new line is drafted by the pilot and ships flagged for Briggsy, never held.** (Council split: the drawer and every new line are yours-to-close.) Governs R14 to R17.

### Acceptance Examples

- AE1. **Covers R1.** Given a plan built in 2026 with $100,000 in a brokerage account on a typed $60,000 basis, a market that just keeps pace with prices, and $10,000 drawn from it in 2027: today's engine realizes $4,000.00 of gain; after commit A it realizes $4,186.05 (in 2027 dollars the balance is $103,200 on a $60,000 basis, so the draw's gain share is 41.86%).
- AE2. **Covers R1.** Given the same account in a plan built in 2024 (an aged plant): nothing is deflated before 2027, the first step after the anchor year, so its 2025 and 2026 draws realize exactly what they realize today.
- AE3. **Covers R4.** Given a household whose taxable ledger is $0 in every year of every path, every row and every readout field equals HEAD's, field for field.
- AE4. **Covers R5.** Given 2025 forms showing 1a $6,000, 1b $5,000, 2a $1,000, INT box 1 $2,000, INT box 3 $0, tax-free interest $1,500 and a December 31, 2025 balance of $400,000: the account's rates are ordinary 0.75%, qualified 1.25%, capital-gain distributions 0.25%, tax-free 0.375%. With $400 in box 3 instead, ordinary is 0.85%.
- AE5. **Covers R2, R3, R9, R10.** Given AE4's rates on a 2026 opening balance of $480,000: the yield is ordinary $3,600, qualified $6,000, distributions $1,200 and tax-free $1,800. AGI and investment income each rise by $10,800; the long-term stack by $7,200; Social Security's provisional income and the marketplace income each by $12,600; the Medicare income by $12,600 plus any rise in the taxed share of benefits; the basis by $12,600, at the year's top. The balance itself does not move.
- AE6. **Covers R6.** Given no forms and a household blend of 60/35/5, each part sums the three sleeves, each sleeve weighted by its share: distributions = Σ share × rate × d, qualified = Σ share × rate × q, ordinary = Σ share × rate × (1 − q − d), with q and d each sleeve's qualified and distribution shares. With the measurement's readings (stocks 1.1% at q = 0.9; bonds 5.0% and cash 3.9% at q = 0; d = 0 throughout) that is 2.011% ordinary and 0.594% qualified, $23,445 on $900,000, which matches the MEASURED bullet's `health` figure. The build's sourced table replaces these readings.
- AE7. **Covers R6.** Given a form section with one box blank, the drawer refuses to save it and the account keeps the estimate; given every box answered with 1099-INT boxes 1 and 3 typed as $0, the account's interest is $0; given 1b above 1a, the drawer refuses with a reason.
- AE8. **Covers R8.** Given a $300,000 typed account (1.0% ordinary, 1.0% qualified) and a $100,000 untyped one at AE6's estimate, the year-0 profile is 1.25275% ordinary and 0.8985% qualified, a quarter of it on the estimate.
- AE9. **Covers R7, R8.** Given AE8's profile on $400,000 kept at a year's end and $100,000 of required-withdrawal excess landing, next year's profile is 1.4044% ordinary and 0.8376% qualified. Given a household with no typed form, the profile never changes and no re-weighting runs.
- AE10. **Covers R11.** Given a $10,800 taxable yield in a 2026 year whose North Carolina base is already above its deduction, NC tax rises by $430.92; in Pennsylvania by $331.56 at any age; in Florida by $0. AE5's $1,800 of tax-free interest adds nothing to either state.
- AE11. **Covers R9.** Given a joint return in 2026 with no Social Security, MAGI of $240,000 and $5,000 of investment income before the yield, AE5's yield takes MAGI to $250,800 and investment income to $15,800, and the surtax goes from $0 to $30.40.
- AE12. **Covers R12.** Given a clamped working year with I of $21,000 and taxable money, the floor's three readings (their bases and the tax each base carries) equal HEAD's bit for bit; the yield sits in the portfolio's ordinary income, gain and investment income; the Medicare-income override is unchanged.
- AE13. **Covers R20.** Given an opening balance of $480,000 and $60,000 drawn at the year's top, the yield is still figured on $480,000.
- AE14. **Covers R20.** Given a bond-heavy pool whose basis has passed its value, a draw realizes $0 of gain, the basis is not capped, and the yield is still taxed in full.
- AE15. **Covers R15.** Given a household whose only brokerage account has a complete form, Health Care's marketplace fact (room or over-cliff), its Medicare step card and Tax → Details' Medicare note carry no estimate line; given one untyped brokerage account with dollars in it, each carries the line and its link opens that account's drawer at the form. Tax Strategies' Winner card carries none in either case (Key Decisions).

### Scope Boundaries

**Deferred to Follow-Up Work** (each gets a register entry or bullet in U7):

- The per-account derived mix: Briggsy's parked call, with R22's measured cliff cost on the entry.
- Tax-free interest from another state's bonds (NC's add-back, PA's tax): needs an ask for which state's bonds. The council filed PA's; this build files NC's with it.
- The solver anchor's later window years: they hold year 0's real yield as a skeleton (KTD8), so a conversion anchored to a line can miss it by a later year's balance change. Scoring stays exact, so this is optimality, not correctness.
- U19's marketplace and Medicare lines and U22 unblock when this build lands (KTD32); they are their own units.
- The money picture's investment-income line ("…which isn't counted as coming in") now has the "which money" premise its rewrite waited on: a bullet on the investment-income entry.
- Map gap 10 (per-year tax detail) gains the yield's dollars as one more line to split out.

**Non-goals, considered and not built:**

- Paying the yield out as cash. It would override the withdrawal-order lever, and the council ruled reinvested. Would change: a household that spends its dividends, which the drawer cannot ask about today.
- Capping the basis at the balance. The council: never cap; a gain floors at $0 as it does today.
- A second market draw, or adding the yield to the balance. The one total return holds it (architecture §3; `methodology.ts`'s total-return moments).
- A form for money the run builds. No such form exists.
- The Treasury-interest state exemption. Both state profiles already name it OUT; leaving it out can only overstate state tax. Would change: a bond-heavy household in NC or PA.
- The §199A REIT deduction and the foreign tax credit. Leaving either out can only overstate tax.
- Raising `GROSS_UP_MAX_PASSES`. KTD9 shows no new corner.
- Re-keying `dateSearch.workingYearTaxReach` on the yield. Ledger row v15 carries no reach qualifier, so every household the yield reaches is told through v15.
- Maps words for the yield. Cash Flows' drill (R23) shows it; Maps' home-sale sentence is its own feature, and map gap 10 splits the year's tax.
- A ceiling on a typed rate (a form from an account funded or emptied mid-year). The council's denominator rule stands; the drawer shows the dollars the form implies, which is where a household sees a wrong figure.

### Sources

- **The council and the register:** `docs/council-log.md` (the 2026-11-29 row, `wf_e918a1c7-bf0`); `docs/backlog.md`'s yield entry (MEASURED, COUNCIL RULED, its NEGATIVEs), the basis entry (Prescription (2), SCHEDULED), the investment-income entry (its NEGATIVE) and the per-account-mix entry; the workbench plan's KTD32, R27 and U23 (`docs/plans/5-workbench-plan.md`).
- **Primaries to re-read at build** (none was re-read in planning): 26 U.S.C. §1(h)(11) (qualified dividends), §852(b)(3) (capital-gain dividends), §86(b)(2) (tax-free interest in provisional income), §36B(d)(2)(B) (marketplace MAGI), 42 U.S.C. §1395r(i)(4) (Medicare MAGI), §1411(c)(1)(A)(i) and (d) (investment income; MAGI without tax-free interest); the IRS's 2025 instructions for 1099-DIV and 1099-INT (boxes 1a, 1b, 2a, 12; 1, 3, 8), Pub 550, Pub 915 Worksheet 1, Form 8960 and its instructions; N.C.G.S. §105-153.5(b)(1) and (c)(1); 72 P.S. §7303 (interest and dividends classes). For the table: each named fund's own published yield and tax-year qualified-dividend figures (KTD3).
- **Code:** `src/engine/taxOverlay.ts` (`solveGrossWithdrawal`, `prepareWorkingYearFloor`, `workingYearFederalCharge`, `federalTaxBesideSs`, the basis ledger at the year's end, the bracket-fill block, the health sink, the comment above `GROSS_UP_MAX_PASSES`); `src/engine/priceIndex.ts` (`cpiGrowth`); `src/intake/priceFrame.ts` (`nominalDeflator`); `src/engine/stateTax.ts`; `src/engine/healthOverlay.ts` (`MagiComponents`, `acaMagi`, `irmaaMagi`, and the tax-free landmine in its header); `src/engine/magiLandscape.ts`; `src/engine/solver/solveAnchor.ts`; `src/engine/simulate.ts` (the `taxInputs` hand-off, `validateParams`, the readout medians); `src/intake/intakeMap.ts` (`buildOverlay`, `blendSourceOf`, `householdStockWeight`, `blendTableReadForRun`); `src/ui/screens/investment/investmentView.ts` (`accountMix`, `blendedMix`); `src/intake/accountForm.ts` (`buildAccount`); `src/shared/model.ts`; `src/shared/scenarioCodec.ts` (`checkEnteredAccount`, the version-7 precedent); `src/ui/healthSheetChrome.ts` (`federalConversionMarginal`, the room fact, the Medicare step card); `src/store/staleness.ts` (the blend clock); `scripts/verify-state-tax.ts`; `src/ui/workbench/yearTableChrome.ts` (`yieldLine`).
- **Lessons (`docs/insights/`):** 007 and its 2026-11-29 extension (a new stacked channel: re-derive k, name every income that fills brackets without counting toward the binding side); 138 (growth through `cpiGrowth`, never a quotient of clamped levels); 143 (reach is every consumer); 148 (measure on a frozen copy, then make the tree reproduce it); 183 (an asked figure is the fact the law reads at its moment over its base); 185 (forced inflows go at the front of the gross; the yield is not one); 194 (a convention's direction is a per-path fact); 197 (test a new field on every branch, the older input's zero first); 133 (a lean on both arms has no net direction); 132 (a screen re-deriving a figure is a fork); 137 (the form is the oracle).

---

## Planning Contract

### Key Technical Decisions

- KTD1. **The basis shrinks one price step a year, in the frame the household typed it.** At each funded year's end the whole basis (after the draw's pro-rata cut and every arrival at full basis) is divided by the price rise into the next calendar year. That step is `cpiGrowth(C, C + 1)` when the year C is at or after B′, the later of the plan's build year and the price index's anchor year, and 1 otherwise; a step of 1 skips the division, so its bits stay.
  - B′'s rule moves from `nominalDeflator` (`src/intake/priceFrame.ts`) into `src/engine/priceIndex.ts`, and `nominalDeflator` calls it with its bits unchanged. The engine and intake then share one home for the build-year frame.
  - Arrivals deflate with the rest because each was bought during the year at that year's prices. The knife-edge branch, which rebuilds the buckets from the year's inflows, takes the same step.
  - The step runs only when tax is on: the basis prices nothing otherwise, and a tax-off run's `finalTaxableBasis` (read by `rankingStability.ts`) keeps its bits.
  - The horizon-end basis (`finalTaxableBasis`) is then in the next year's prices. No product code reads it: `terminalTaxableBasisReal` feeds only validation's ranking-stability and near-tie checks.
  - Rejected: `cumulativePriceIndex` as a level, which ignores the build year (a plan built in 2028 would shrink its typed basis by 2026→2028's rise in year 0); a quotient of two clamped levels (insight 138); a yearly `cpiGrowth` with no floor at B′, which throws for the aged plants' pre-2025 years (`cpiGrowth` refuses a base before `anchor − 1`).
- KTD2. **Commit A is a scored reprice of its own.**
  - Ledger row v14: `kind: 'reprice'`, families `tax` and `stateTax`, states NC and PA (both tax a realized gain), no reach qualifier. Its `what` names the aged-plant residual.
  - `SOLVER_CODE_VERSION` 15 → 16, with the pin in `pricingVersion.test.ts` re-pinned.
  - The pricing witness sees only exported pure functions (`docs/landmines.md`, the witness bullet), so it probes the build-year frame helper, and a planted "basis never shrinks" arm must move its digest.
  - k does not move: a smaller basis raises a draw's gain share, which the corners above `GROSS_UP_MAX_PASSES` already take at its largest, 1. The comment says so in one line.
- KTD3. **The estimate's table is a dated, sourced market snapshot outside the tax constants.**
  - A new module in `src/engine/constants/` (never under `tax.*`, whose values feed the tax vintage digest), exported through the index and registered in `ALL_CONSTANTS`. Per sleeve (stocks, bonds, cash): the yearly yield, its qualified share and its capital-gain-distribution share.
  - Each figure is a `Sourced` entry with `directionalUntilPinned: true`, `directionalKind: 'methodology-substrate'` and a `pinTo`: a market snapshot has no pin event, so it ships disclosed and never blocks the oracle token. A figure not yet sourced is an `Unsourced` sentinel, whose read throws.
  - Each sleeve's figures come from one named fund's own published documents, dated, all measured the same way a 1099 is: the fund's trailing twelve months of distributions over its price, from its own distribution history. Stocks from a broad US total-market index fund, bonds from a broad US aggregate bond index fund, cash from a federal money-market fund. A bond fund's 30-day SEC yield is rejected: it is a yield-to-maturity figure, not the income paid and taxed, and it runs above the payout while such funds hold discount bonds.
  - The shares are fractions of the sleeve's whole yield (R6). A fund publishes its qualified percentage as a share of its ordinary dividends (box 1b over 1a), so it is multiplied by (1 − the distribution share) before it is stored. Bonds' and cash's qualified shares are 0. Each distribution share is what the fund's own history shows.
  - A dated tripwire test beside the table (`yieldTable.reverify.tripwire.test.ts`, written like the spousal-rate and Medicare-trend tripwires) forces the yearly human re-verify: the table carries its own `verifiedOn` date, and the test reds a year after it, naming each fund's documents to re-read. It runs in `pnpm test`, so CI carries it with no new gate. (Pilot's call, 2026-11-29, b9-13, in place of the council's "a yearly nextDue record on verify:state-tax's pattern": the repo ruled this exact case in `src/engine/constants/__tests__/spousalRate.reverify.tripwire.test.ts`'s header, point 3, a script "would buy nothing a test does not" where no runtime clause withholds an answer, and this table blocks no oracle token. The council's aim, a yearly re-verify that goes red, is met in full; recorded on the council's log row.)
  - Rejected: a `tax.*` entry (the council: a market snapshot, not law); the measurement's web readings (secondary, dated 2026-11-25 to 11-30, never a shipped constant); a world stock fund for the stock sleeve (the council weighed the US readings, and R21 names the international lean, which the form fixes).
- KTD4. **One producer in intake builds the profile; the engine only multiplies.**
  - The household's stock, bond and cash shares: today the only three-way producer is the Investment page's (`accountMix`, `blendedMix` in `investmentView.ts`), which intake cannot import. It moves into intake as the one home both the page and the run read. Each account's blend comes through `blendSourceOf` (fund rows, classified tickers and hand mixes alike; the council's chair corrected a draft that read `manualBlend` alone), normalized by its own sum and weighted by `valueToday`. A test pins the stock share equal to `householdStockWeight`, which keeps its own arithmetic so `stockWeight`'s bits never move.
  - Each brokerage account's form becomes four rates by R5. Only `brokerage` is a taxable kind (`KIND_TO_BUCKET`).
  - Where `householdStockWeight` is null (no accounts, or $0 in all of them) the run grows at a stock weight of 0 (`buildParams`), so the shares follow it: stocks 0, the bond sleeve the rest. Never a 0 ÷ 0, and never a typed default; an income-only or gift-only household can still build taxable money.
  - It returns the year-0 pool profile (dollar-weighted over brokerage accounts at `valueToday`, the estimate standing in for an untyped one), the built-money profile (the estimate), and the entered accounts that rest on the estimate (R15's source). With no brokerage account entered, or only ones holding $0 (the codec admits a $0 balance, as for an account opened to take future deposits), the pool profile is the estimate: never a 0 ÷ 0. The same holds when no brokerage account with dollars carries a form: the producer hands over the estimate object itself as the pool, never a dollar-weighted mean of the same rates, which can miss the estimate by one rounding step ((3 × 0.1) ÷ 3 is 0.10000000000000002 in the engine's arithmetic). KTD7's skip then holds by design.
  - `buildOverlay` puts `{ pool, built }` on `OverlayParams` for every tax-on run, and `simulate` hands it to `TaxYearInputs`. `validateParams` and the overlay's backstop refuse a non-finite or negative rate. In the engine the field is presence-keyed (absent means no yield), so hand-built fixtures keep their figures; a test proves every product params builder carries it (the spine, the date route's candidates, a what-if's run, the solve request) — the stop condition guards the rest.
  - The drawer's dollar sentence and the flag read this producer, never a second derivation (insight 132).
  - A what-if's mix lever, which already replaces every account's mix and drops its ticker (`whatIf.ts`), also sets the forms aside: they describe holdings the lever replaced.
- KTD5. **The form is one optional field on a brokerage `EnteredAccount`, complete or absent; schema 11 → 12.**
  - It holds the tax year and seven dollar figures: 1a, 1b, 2a, 1099-INT boxes 1 and 3, tax-free interest, and the December 31 balance.
  - The codec refuses it on any other kind (the version-7 `refuseFields` pattern, both ways), a non-finite or negative figure, 1b above 1a, and a balance at or below $0; it checks the tax year's shape only (an integer), as it checks one-time money's year. A plan keeps its build year as it ages, so a ceiling at the build year would refuse every newer form, and a clock-read ceiling in the codec would read a saved plan as damaged.
  - The drawer asks the year: a choice of the two tax years before the year the balances are entered (`balancesYearFor`, insight 183's moment), the newer first. It never saves a partial form (AE7).
  - A kind change away from brokerage drops the form, as it drops the basis (`accountForm.ts`). Every other edit keeps it, a change to the mix or ticker included, as the basis and an inherited IRA's facts survive a mix edit today (`accountForm.ts`): clearing nine typed figures on a typo fix has no incident behind it, and the drawer's dollar sentence shows what the form implies, which is where a stale form shows (non-goal, a ceiling on a typed rate). Only the what-if mix lever sets forms aside (KTD4): it replaces the holdings outright. (Pilot's call, b9-1 2026-12-02, in place of the drafted rule that a mix or ticker edit cleared the form: the owner reader's fault, checked against `accountForm.ts`.)
  - `CURRENT_SCHEMA_VERSION` 12, by KTD16's rule and architecture §7.3's test (c): a version-11 copy's `buildAccount` would rebuild the account without the field and drop it on save. No real save exists (Briggsy's ruling), so no migration is built; the codec's newer-version refusal covers an older copy as it does today, and the step's writer-bug probe follows `versionSevenFieldIn`.
  - `buildAccount` (`accountForm.ts`) carries the form through every edit, as it carries `inherited`, or a balance edit drops it. The fact registry gets a nested record for it in this same step (`factRegistry.ts`), or the build fails to typecheck: `ACCOUNT_FACTS` marks the form's key nested, the nested kind's list of records gains the form's, `FactStamp` gains its arm, and `RECORDS` gains its row. No drawer asks the form until U5, so in U3 each of its eight fields (the tax year and the seven dollar figures) is marked not-a-fact, its one-line why saying no drawer asks it yet. Marked shown, the field walk (`factRegistry.test.tsx`, "shown fields no drawer stamps") would go red from U3's push through U4's; marked elsewhere, the test that pins the exact list of facts homed outside Profile would. U5 turns each field to shown in the `account` and `new-account` drawers, and the walk then proves every stamp.
  - The date vintage stamp gains the table's as-of date as an optional field (the working-years precedent: a save without it compares as absent and stays quiet), in the same step.
- KTD6. **The year's yield is figured once at the year's top and enters the gross-up as one optional, year-constant field** (the home sale's pattern, `GrossUpContext.homeSale`):
  1. Each part is the opening taxable balance (the year's top, before the required withdrawal, the conversion and the draw) times the pool's rate, only when tax is on, the run carries a profile and that balance is above $0. Otherwise the field is absent and every reader keeps its literal expression (R4).
  2. The basis takes the whole yield before the gross-up reads it, so a draw's gain is figured on (basis + yield) over the opening balance.
  3. Inside `solveGrossWithdrawal`, the ordinary part joins `nonSSordinary` as its own addend, like the inherited income. Qualified dividends and distributions join `gain` beside a sale's slice. The surtax's investment income adds the ordinary part to its sum. Tax-free interest joins only the first argument of `taxableSocialSecurity` (§86's other income), never `ordinaryPlusCapitalGainsTax`'s arguments, so it reaches neither the surtax's MAGI nor the deduction's.
  4. `MagiComponents` gains a required tax-free-interest field that `acaMagi` and `irmaaMagi` add; a +0 there keeps the sum's bits. The returned components carry the taxable yield through `nonSSordinary` and `realizedGain`, as they carry a sale's slice, so the marketplace solve, the Medicare history and the readout all see it.
  5. The state call gains a presence-keyed taxable-yield channel priced by a new profile treatment (NC and PA taxed at the flat rate at any age, FL the structural 0), cited to each state's interest and dividend primaries. The state's `realizedGain` channel keeps the draws' own gain. The new profile key moves `stateTaxVintageStamp`.
  6. In a clamped year, `workingYearFederalCharge` gains a required portfolio tax-free argument and `federalTaxBesideSs` a required provisional-only argument. Every other caller passes 0 (`prepareWorkingYearFloor`'s readings and its state floor's `taxAt`, `workingYearLawSteps`), so the readings keep their bits (R12); the charge passes the year's tax-free interest. `WorkingYearStateChannels` gains the yield channel.
  7. The health readout's investment income adds the ordinary part: the sink and the gross-up must sum the same parts (`investmentIncomeP50`'s doc, the surtax review).
  - Rejected: folding the yield into `GrossUpContext.ongoingTaxable` (the state would price it on the ongoing-income channel with no treatment of its own, and Pennsylvania's clamped-year check reads ongoing taxable income; KTD8's fold into `CommittedYearIncome.ongoingTaxable` is a different struct with no state reader); keying on the balance after the draw or an average balance (gross-dependent, so the fixed point would stop being one-dimensional, insight 007); a forced draw at the front of the gross (insight 185's pattern is for forced cash; the yield brings none).
- KTD7. **The profile is re-weighted only when run-built money lands, and only when the pool differs from the estimate.** At a funded year's end, with K the taxable money kept from the year (after the draw, grown) and A the run-built money landing (required-withdrawal excess and inherited cash beyond the gross, grown with the year; deposits, the left-over credit and one-time money, at face value), next year's profile is (K × pool + A × built) ÷ (K + A), computed only when A is above $0. When the running profile's four rates each equal the built profile's exactly (no typed account: KTD4 hands over the estimate itself as the pool, so the comparison never meets rounding noise), nothing is computed, so a run without forms keeps one profile throughout. The knife-edge branch resets to the built profile.
- KTD8. **The committed frames carry the yield.**
  - The bracket-fill block's `CommittedYearIncome` (not `GrossUpContext`: this struct has no state reader) adds the ordinary part to its `ongoingTaxable`, the qualified part and distributions to `committedGain` (summed with a sale's slice, present whenever the year carries a sale or a yield, even at $0), and a new optional `committedTaxFree` (present only when above $0). Absent terms keep every frame's literal arithmetic, so a run with no taxable money keeps its bits (R4).
  - `magiLandscape`'s readers each take the tax-free term by name, because two of them read the Medicare income as AGI today: `acaMagiAtFill` adds it; `irmaaMagiAtFill` adds it inside §86's argument and to the sum; `taxableIncomeAtFill` builds AGI itself in both branches (ordinary income plus the taxable share of benefits, the term inside §86's argument, plus the gain), never from `irmaaMagiAtFill`; and `acaCliffFillHeadroom`'s closed form subtracts it. The term never reaches the bracket edge's ordinary income or the deduction's MAGI.
  - The solver's anchor (`committedIncomeForYear`) carries year 0's yield from the entered balances times the pool profile in every window frame. Year 0 is exact; later frames are a skeleton that holds year 0's real yield. Scoring stays exact, so a skeleton miss costs optimality, never correctness (Scope Boundaries). `candidates.ts` refuses frames whose `committedGain` presence differs from the skeleton's, so the anchor sets each yield term in every frame whenever year 0's is above $0, the way U9 sets a sale's slice to $0 in a sale-free year of a run that carries one. Its frame check (`assertFrames`) gains the same presence and year-0 checks for `committedTaxFree`, and its messages stop calling `committedGain` a home-sale gain alone.
- KTD9. **k: the sup stays 0.78, re-derived and probed.** Each part is a year-constant addend: the ordinary part sits where `ongoingTaxable` sits, the long-term part where a sale's slice sits, tax-free interest only in §86's provisional income, and the credited basis only moves a draw's gain share inside [0, 1], which the corners already take at 1. A constant in the provisional income changes which §86 regime a year sits in and adds no slope. Insight 007's extension asks for every income that fills the brackets without counting toward the binding side: the ordinary part is ordinary investment income, the 0.76 corner's own kind (rent); tax-free interest fills no bracket and counts toward no MAGI the surtax reads, and it can only bring the 85% cap closer. Probe: the convergence sweep gains a yield axis (each part, tax-free interest, both filings, 2026 and 2066, each surtax side binding) and the witness's slope arm gains a yield arm. The comment above `GROSS_UP_MAX_PASSES` records the derivation and the highest k measured.
- KTD10. **Commit B is a scored reprice.**
  - Ledger row v15: families `tax`, `stateTax`, `aca` and `medicare`, states NC and PA, no reach qualifier (every household with taxable money in any year is reached). Its `what` names every R21 residual with its direction or its measured counts.
  - `SOLVER_CODE_VERSION` 16 → 17.
  - `stateTaxVintageStamp` moves with the new profile key, with a dated reason, as at the home-sale build.
  - The pricing witness gains probes for the yield's pure pricer (each part, both filings), the old probes kept as a verbatim slice, and a planted "yield ignored" arm that must move its digest (the v12 and v13 precedent).
- KTD11. **The estimate flag reads the producer's list.** A readout gets one plain line and a link when the household has an entered brokerage account with dollars resting on the estimate; the link opens that account's drawer at its form section through the existing drawer host (by the account's index where it has no id: `EnteredAccount.id` is optional). A household whose every brokerage account is typed, or that has none, gets no line. The readouts: the health sheet's marketplace fact in both its arms, the room under the cliff (`healthFigRoom`, `shadowRateHeadroom` in `healthSheetChrome.ts`) and the over-cliff reading (`acaCostCliffOverCliff`, which `health` shows after U4 only if the sourced table puts its yield above its room (U3, step 1)); its Medicare step card (`irmaaStep*`); the Tax → Details Medicare table's note (`taxStratIrmaaLineNote` in `taxRunsView.ts`). Tax Strategies' Winner card carries no line in this build: its ranking reads the same estimated yield, but whether it gets the line is Briggsy's call (Key Decisions; the register's yield entry, Prescription (2)), and if he says yes it takes the same line and link. Cash Flows' and Maps' Medicare figures carry no line: they show the year's charge, not the room to a line, and Settings' row says how the yield behind every figure is found.
- KTD12. **The table's staleness clock follows the blend clock.**
  - The stamp is the date the table's figures were last sourced, so it moves only when a figure changes, never on a re-verify that confirms them (the table's `verifiedOn` is separate).
  - It is compared like `workingYearsVintage` (a save without it is absent and quiet, `staleness.ts`), and a move is routed like `blendSnapshotAsOf`: a nameless clock in the aggregate line, never the "rules changed" register.
  - The exposure read is three-valued like its siblings ('unknown' for an unbuildable draft), read off the built params, and assembled in `src/ui/stalenessExposure.ts`. It reads 'priced' when the producer lists an estimated entered account, or the built overlay carries a source that can build taxable money: required withdrawals on with pre-tax money, a taxable deposit stream, a saved left-over, one-time money or an inherited IRA. Over-including only over-discloses.
- KTD13. **The health tiles stop reading the Medicare income as AGI.** `federalConversionMarginal` and the state tile both read `irmaaMagiP50` as the anchor year's AGI (`healthSheetChrome.ts`), which stops being true once it holds tax-free interest, and medians do not subtract (`HealthReadoutYear`'s own doc). So the sink records each path's AGI from the converged components (`nonSSordinary + realizedGain + ssBenefitTaxable`) and its tax-free interest; the readout emits an AGI median and a tax-free median, each present only when tax-free interest rode in the anchor year. Both tiles read the AGI median when present and `irmaaMagiP50` otherwise; only the federal tile adds the tax-free median to its provisional income. No shipped seed types a form, so no shipped tile moves.
  - Rejected: the Medicare-income median less a tax-free median (median(a + b) − median(b) is not median(a): a screen figure forked from the engine's, insight 132).
- KTD14. **The seed audit.** Two seeds carry I above $0 beside an entered brokerage account:
  - `tablewidest`'s $21,000 is, by its own docblock, that account's dividends (`devSeeds.ts`). After the yield it would be counted twice, so I goes to $0, with a dated docblock line. Ledger row v13's $1,801.20 figure stays as history.
  - `datesavedfourbuckets`' $30,000 sits beside a $60,000 account it could not come from, so it reads as outside money and stays, with a docblock line saying so.
  - Every other I above $0 seed holds no brokerage account and reads as outside money. The edits land in U4's commit, inside its prediction.
- KTD15. **Identity is predicted by measurement before each engine commit** (insight 148).
  - U2, per arm, because `engine:identity` digests each top-level field and the wire result carries `terminalTaxableBasisReal`: a scratch probe on the frozen copy records, per key, whether any path holds a positive basis at a year's end on or after B′ (the `*.taxAware` arms may move) and whether any path draws from taxable on a positive basis after year 0 (every other output arm may move). A key in neither set is predicted IDENTICAL.
  - U3: only the `inputs` arm moves, on every tax-on key (the profile rides the params); every output arm is IDENTICAL on all 88 keys.
  - U4: a key whose taxable ledger is $0 in every funded year of every path is predicted IDENTICAL on every output arm (the measurement's "None": the `failing` family and `datesolo`) except two: the stopgap's `investmentByPerson` field leaves the table's meta with `yieldLine`, so every key that records a table moves `table.meta.$keys` and loses `table.meta.investmentByPerson`. Every other key may move. No `--strip`: it would hide an unplanned move.
- KTD16. **The crown is read three times with one script.** `niitSolve.ts` (`b9-niit-tools`) solves `surplus`, `buckets`, `order` and `health` at full precision, goal "leave more", on the committed tree after U2 and after U4, each read against the one before it: after U2 against `solves-before.json` (HEAD `86814f2a`), after U4 against `solves-after-a.json`. No crown seed is re-tuned in this build, so the three reads compare the same households.
- KTD17. **The year's row carries the yield, for Cash Flows' drill (R23).** `LedgerLoopRow` gains an optional yield field (its taxable and tax-free parts), present only in a funded year that carries a yield, on the pattern of `homeSaleTaxedGain`: income with no money moved, so the row's taxable reconciliation is unchanged. Cash Flows' Income drill shows it as one line; nothing else renders it in this build. Comparisons' `samePayCheck` stays as it is: it compares the outside income a pay check carries, and the yield is portfolio income whose tax already sits in the compared `taxPaid`.
- KTD18. **The money picture's savings-tax line learns the yield.** Its trigger list (`savingsTaxLine` in `workingYearLedger.ts`: Medicare, a shortfall, a conversion, a required withdrawal, an inherited IRA, a home sale) gains a yield term: year 0's built overlay holds taxable money and carries a profile. Without it a working household with a brokerage account and no other trigger gets no line while savings pays the yield's tax every working year. Each earlier channel added its own term the same way (U12, gap 5's U9).

### High-Level Technical Design

Where the yield comes from and where it lands:

```mermaid
flowchart TB
  subgraph Intake
    A[Brokerage accounts: balance, typed 1099 form or none] --> P[Profile producer]
    M[Household stock/bond/cash shares: blendSourceOf, value-weighted] --> P
    T[Dated yield table: rate, qualified share, distribution share per sleeve] --> P
    P -->|pool + built profile| O[OverlayParams.taxableYield]
    P -->|accounts on the estimate| UI[Drawer sentence, estimate flag]
  end
  subgraph Year loop
    O --> Y[Year top: opening taxable balance x pool rates]
    Y -->|whole yield| B[Basis + yield]
    Y -->|ordinary| N[nonSSordinary]
    Y -->|qualified + distributions| G[gain, beside a sale's slice]
    Y -->|tax-free| S86[Section 86 provisional only]
    Y -->|taxable parts| ST[State channel: NC and PA flat, FL 0]
    N --> F[Federal tax + surtax]
    G --> F
    S86 --> F
    ST --> GR[Gross-up]
    F --> GR
    GR --> C[MagiComponents + tax-free field]
    C --> R[ACA solve, IRMAA history, readout, ledger rows]
    GR --> E[Year end: draw cuts basis pro rata, arrivals at full basis, profile re-weighted]
    E --> D[Basis divided by the price step: commit A]
  end
```

Each part of the yield and what it reaches (R9 to R11; the primaries in Sources):

| Part | AGI and federal ordinary income | Long-term stack | Surtax's investment income | §86 provisional | Marketplace income | Medicare income | Deduction's MAGI | NC and PA base | Basis |
|---|---|---|---|---|---|---|---|---|---|
| Ordinary (INT boxes 1 and 3, plus 1a less 1b) | yes | no | yes | yes | yes | yes | yes | yes | yes |
| Qualified dividends (1b) | in AGI, not ordinary | yes | yes | yes | yes | yes | yes | yes | yes |
| Capital-gain distributions (2a) | in AGI, not ordinary | yes | yes | yes | yes | yes | yes | yes | yes |
| Tax-free interest (INT 8, DIV 12) | no | no | no | yes | yes | yes | no | no | yes |

One funded year's order, with the new steps marked:
1. The opening balances; the required withdrawal; the conversion.
2. NEW: the yield from the opening taxable balance; the basis takes it.
3. The bracket-fill rails, from the committed frame (NEW: the yield's parts in it).
4. The gross-up, ACA solve and floor charge (NEW: the yield's parts as year constants).
5. The draw; the basis cut pro rata on the opening balance.
6. Growth; arrivals at full basis (NEW: the profile re-weighted when run-built money lands).
7. NEW (commit A): the basis divided by the price step into next year.

### Assumptions

- Today's plans are built in 2026, the price index's anchor year, so the build-year frame and the index agree. The aged plants (built 2020 and 2024) keep their basis flat until 2027 (R21).
- A typed form is the most recent full tax year's, and its rates apply from year 0 on: one moment, one base (insight 183).
- A brokerage account is entered once whatever its titling, so its form covers the whole account.
- No dev seed carries a form, so U4 moves every seed through the estimate; the typed path is proved by tests and by U6's walk typing a form live.
- Every "rests on the estimate" reading concerns entered accounts; run-built money is always estimated, and Settings' row says so.
- `health` and its siblings may change arm on the Health Care page (the room line becomes the over-cliff reading). That is the truth for those households, the reason the build exists.

### System-Wide Impact

- **Engine identity.** U2 moves the keys KTD15 predicts, per arm. U3 moves the `inputs` arm alone. U4 moves every key with taxable money in any funded year, `tablewidest`'s inputs included, and the table meta's keys on every key that records a table (the stopgap's field leaves).
- **Saved data.** Schema 12 (KTD5). The date vintage stamp gains an optional field. `stateTaxVintageStamp` moves, so a saved NC, PA or FL plan hears its state's line once.
- **The solver and saved recommendations.** `SOLVER_CODE_VERSION` 16, then 17: every saved recommendation reads as solved by an older engine. From U3, a saved recommendation's fingerprint (it serializes the whole built params, `src/engine/validation/solverRunFingerprint.ts`) changes for every tax-on plan, because the profile rides the params, and the saved card says "Your numbers have changed since then." (`savedRecommendation.ts`). That recurs at every re-verify that changes a table figure, yearly, for every tax-on household; today only the blend snapshot does it, and only for ticker households. The re-solve itself is right; only the sentence is wrong. Nothing is built now, and not because no real save exists (that ruling drops migrations for past saves, not words for future ones): the sentence first reaches a real save at the table's first figure-changing re-verify, about a year after this build. U7 files a register entry that says the fix is owed before then, so Briggsy's first real save does not hear a false sentence each year.
- **The worker wire.** No protocol change: the params and the readout cross by structured clone (`engineWire.ts`).
- **Staleness.** Ledger rows v14 and v15 name their families for every saved vault that crosses them; the yield clock (KTD12) speaks only when the table moves. A fixture or plant that models "saved by the current build" stamps `FIRST_UNAMBIGUOUS_SAVE_DAY`, never the wall clock's today, which is each row's ambiguous ship day (`docs/landmines.md`).
- **The oracle token.** The table is consumed (intake-baked) whenever the params carry a profile; as a methodology substrate it is disclosed and never blocks.
- **CI and the gates.** No new gate: the table's yearly re-verify is a dated tripwire test in `pnpm test` (KTD3), so CI's unit job carries it.
- **The workbench.** U19's marketplace and Medicare lines and U22 unblock (KTD32); the yield stopgap leaves Cash Flows.
- **Seed-pinned suites.** `src/ui/__tests__/devSeeds.test.ts`, `src/ui/__tests__/spendSolveSeedGate.test.ts` and `healthSheetSeedGate.test.ts` read seeds the build moves. A seed that leaves its band gets its move recorded in its docblock and the smallest knob re-tuned, never a loosened pin, and never a crown seed (KTD16). The `health` family needs its own rule, because all four seeds carry the same $900,000 brokerage account at 60/35/5, `health` is a crown seed, and `healthnc` and `healthgap` are its one-field twins, which the seed gate's conversion-tile test compares. In `healthSheetSeedGate.test.ts`:
  - **The conversion tiles** (`health` 22¢, `healthnc` and `healthgap` 26¢) are not re-tuned. Each pin and its docblock is re-derived by hand from the law (DND 012), never re-pinned to the engine's cents. The engine's new median AGI and marketplace income are the derivation's inputs, as they are today. Each is first checked against the old figure plus the year-0 yield worked by hand ($900,000 times the table, AE6's formula); a rise well short of that yield is stop condition 2. Past the cliff ($84,600) the credit is already gone, so a converted dollar loses none of it: the drag is 0, and the tiles read 12¢ and 16¢ (12% federal, plus North Carolina's 3.99% for the twins). Under the cliff the drag stays 9.96¢, 22¢ and 26¢ stand, and only the docblock's figures change.
  - **`healthss` is re-tuned.** It is neither a crown seed nor a twin, and it exists to show the Social Security a converted dollar pulls into tax. At the measurement's readings the yield takes its anchor over the cliff ($11,118 of room) and past §86's 85% cap (provisional income 71,940). There a converted dollar pulls in no more benefit, so the tile reads the bare bracket rate and can no longer tell the fix from the defect it guards. One knob of its own fixes it: the smallest move measured on the tree with the yield charged, either its spending (which also moves its row in `survivorSpendingBasisSeedGate.test.tsx`) or a conversion amount set on it alone. The knob keeps its 2026 anchor in the 85% phase below the cap, and under the cliff where the same knob reaches it. Its docblock records the move and why, and its bands and cents are re-derived by hand. If no single knob keeps it below the cap, it stays as it is, its pins are re-derived at the new state, and the lost witness is filed in the register (U7).
  - **The Medicare card** figures are the engine's own by that file's header, not hand fixtures, so stop condition 2 does not apply to them. `healthnc`'s step-card income and room (46,100 and 186,700) rise, likely first in U2 with the larger gain on its 2030 draws and then in U4 with the yield, and are re-read off the run as the header says. The line (232,700) and the crossing price (1,700 and 3,400, `tier1CrossingAt`) are worked outside the engine and must not move.
  - **The room arm.** With `healthss` under the cliff, one shipped seed still shows the room under the cliff for U5's flag and U6's walk. If none does, U5's room fixture carries that arm alone, as fixtures carried the over-cliff arm before this build, and U6 reads the over-cliff arm.
- **The fit gates.** `verify:fit:rv` needs `surplus` to keep an active Winner card; a flip to a hold or a no-change winner reds that job, and the gate's seed is re-picked as its own message says. Arms that read Health Care on the `health` seeds follow the new state.
- **Performance.** Four multiplies a path-year and a few adds a pass.
- **CSP.** No change: no library, no runtime style.
- **Docs.** Line citations move in `taxOverlay.ts`, `simulate.ts`, `healthOverlay.ts`, `magiLandscape.ts`, `model.ts`, `scenarioCodec.ts` and the drawer files; each commit that moves them or adds tests runs `pnpm doc:reanchor`, then `verify:doc-stats`.

### Risks

| Risk | Mitigation |
|---|---|
| A move from the basis fix is credited to the yield. | Commit A lands, is identity-checked and has its crown re-read alone (R19, KTD16). |
| The estimate's level is wrong by more than a cliff's margin (`health`: $3,970), and the cliff has no safe direction. | The table is primary-sourced and re-verified yearly (KTD3); a cliff or step readout resting on it says so and links to the form (KTD11). |
| Tax-free interest reaches the MAGIs but not §86, or the reverse (the code's own landmine). | One commit, one field in `MagiComponents`, one provisional argument; a test reads each of the three reads on one fixture (AE5). |
| A params builder drops the profile and a run reads calm with no yield. | The cross-builder test in U3; stop condition 6. |
| A new floor argument shifts the three readings. | Every base passes 0; AE12's bit-for-bit test on each branch, I = 0 first (insight 197). |
| A k corner the derivation missed throws for real inputs. | KTD9's derivation, the sweep's yield axis and the slope arm; the fail-loud throw names the year's yield. |
| A hand oracle mirrors the engine. | The fixtures are typed from the forms (Form 1040's Qualified Dividends and Capital Gain Tax Worksheet, Pub 915 Worksheet 1, Form 8960) in nominal dollars, never by calling the engine's functions (insight 137, DND 012). |
| The form's fields are dropped by an edit. | `buildAccount` carries them; a drawer test edits the balance of a typed account and keeps its form. |
| A rail-anchored conversion amount sits under its rail only in the anchor's frame, which for a later window year now holds year 0's yield as a skeleton (`recommendationView.ts`'s floor-safety note, KTD8). | The note is reworded to the skeleton frame in U4; scoring stays exact on the full run, so a miss costs optimality, and the anchor entry in the register carries it. |
| `engine:identity`'s tree side reads files as it starts (insight 148). | Finish every edit before the run; check edited files' times against the record's start. |

### Deferred to Implementation

- Exact names: the table module and its key, the form field, the profile fields, the producer, the state treatment key, the committed tax-free field, the readout field.
- The table's figures and the funds they come from, sourced at U3 within KTD3's rule.
- The `health` family's page state after U4, and which fit and Caddie arms follow it.

### The blind readers' minor faults (listed, not folded)

The three readers (`wf_d75d262e-dc9`) were checked against the code by `wf_f11b6cb8-304` (b9-1, 2026-12-02). Those that block or mislead are fixed in place above, and so are the minor ones that were a missing test file or a pilot's call. These four are true but a builder copes; each says the fix a builder makes.

- **Which witness grids widen (KTD2, KTD10).** An unmoved digest on a declared family reads as over-declared (`checkWitness` in `pricingWitness.test.ts`). For v14, add the frame-helper probe to the `tax` grid and one `stateTax` probe that combines the helper with the state pricer (a draw's gain on a stepped basis, priced through NC and PA): no state pricer changes, only how the pricers are combined. For v15, widen `stateTax` with the yield channel, `aca` (never declared before, pinned at v0) with tax-free interest through the ACA solve's synthetic components, and `medicare` with `irmaaMagi`. v14's `what` says its marketplace and Medicare moves (a bigger gain in both incomes) ride `tax`, as row v5's did; v15 declares `aca` and `medicare` because tax-free interest moves both incomes with no tax move.
- **How the crown re-reads run (KTD16).** After each commit: freeze its sha with `b9-yield-tools/freeze.mjs` into the session's scratchpad; copy `b9-niit-tools/niitSolve.ts` into that copy's `scripts/engine-sweep/` (its header wants a project root, and a copy left in the tree is a stray file `pnpm typecheck` and `pnpm lint` read); run it there with `--keys=surplus,buckets,order,health` (bare keys solve at "leave more", since none of the four carries a chosen goal, and they match `solves-before.json`'s keys); write `solves-after-a.json` and `solves-after-b.json` beside `solves-before.json` in `b9-yield-tools/`; check each record's solver version reads 16, then 17. Allow about an hour, run alone (`health` took 2,672 seconds).
- **The drawer's dollar sentence on an unanswered mix (KTD4).** `householdStockWeight` is also null when an entered account's mix doesn't resolve (`intakeMap.ts`). No run reaches that case (`missingRequiredFacts` refuses it before `buildParams` reads the weight), so the run's stocks-0 fallback stands. But the drawer's sentence reads the same producer on any draft, so while an account's mix is unanswered it shows no estimate, never an all-bond figure.
- **The link "at its form section" (KTD11, AE15).** An account drawer target opens by facet only (`'deposits' | 'holdings'`, `profileView.ts`), and no drawer scrolls to a section today. The link opens the `holdings` facet, where U5 puts the form below the basis. If the form sits below the fold at his laptop window, one optional field on the account target scrolls the section into view at open, and AE15's test reads that target.

---

## Implementation Units

### U1. Measure first (done before this plan)

- **Goal.** The yield's size on every seed and the crown before any change, both recorded.
- **Requirements.** R19, R20; KTD15, KTD16.
- **Dependencies.** None.
- **Files.** None in the repo beyond the register's MEASURED bullet (`f237db21`). The tools live outside it.
- **As measured (b9-13, 2026-11-29, HEAD `86814f2a`).**
  - The measurement: on every dev seed, the steady future plus 400 of the run's own futures, each funded path-year's opening taxable balance times the seed's own rate (web readings, secondary); committed as the register's MEASURED bullet in `f237db21`. Script and records: `~/.claude/projects/C--Users-brigg-ai-learning-journey-projects-the-back-nine/b9-yield-tools/` (`yieldMeasure.mts`, `full.json`, `full-date.json`, `summarize.mjs`, `freeze.mjs`).
  - The BEFORE crowns, full precision, goal "leave more", in `b9-yield-tools/solves-before.json`, identical to the surtax build's tree solves (`b9-niit-tools/solves-tree.json`):
    - `surplus`: `grid:bracket-fill:148300` over `grid:bracket-fill:185721`, just-do-it;
    - `buckets`: `grid:proportional:0`, tied with the baseline, coin-flip (no change);
    - `order`: `grid:proportional:49070` over `grid:bracket-fill:34597`, just-do-it;
    - `health`: `grid:proportional:0` over `baseline:proportional:20000`, just-do-it.
  - The solve script is `b9-niit-tools/niitSolve.ts`. A frozen HEAD copy sits in the b9-13 session's scratchpad (`yield/frozen-head`); a reboot can clear it, and `freeze.mjs` re-makes it from `86814f2a`.
- **Test expectation.** None: measurement only.
- **Verification.** Both records exist and name HEAD `86814f2a`.

### U2. Commit A: the cost basis follows prices

- **Goal.** The taxable basis shrinks each year with prices (R1), landed, identity-checked and crown-read before any yield code.
- **Requirements.** R1, R19; KTD1, KTD2, KTD15, KTD16.
- **Dependencies.** U1.
- **Files.**
  - `src/engine/priceIndex.ts` (the build-year frame helper), `src/intake/priceFrame.ts` (`nominalDeflator` calls it)
  - `src/engine/taxOverlay.ts` (the step at both year-end branches; the header's M5 bullet and the basis comment, which say the basis is never scaled; one line in the comment above `GROSS_UP_MAX_PASSES`)
  - `src/engine/pricingVersion.ts`, `src/engine/solver/solverCodeVersion.ts`
  - New `src/engine/__tests__/taxableBasisDeflation.test.ts`: the hand fixture and the year-level cases. It catches the rule and its composition; it misses a key-level move, which identity catches.
  - Existing tests: `src/engine/__tests__/ssThresholdDeflation.test.ts` (where `cpiGrowth` is pinned today; the frame helper's arms join it), `src/engine/__tests__/frozenNominalDeflation.test.ts`, `src/intake/__tests__/priceFrame.test.ts`, `src/engine/__tests__/taxOverlay.test.ts` (its basis pins and the fixtures step 5 names), `src/engine/__tests__/healthReadout.test.ts` and `src/engine/__tests__/medicarePricing.test.ts` (step 5's premise fixtures), `src/engine/__tests__/pricingWitness.test.ts`, `src/engine/__tests__/pricingVersion.test.ts`; the tests that pin a final basis (`src/engine/__tests__/workingYearCredit.test.ts`, `inheritedLedger.test.ts`, `oneTimeInflow.test.ts`); the seed-pinned suites where a band moves
  - The solver's reference cases (`src/engine/reference/solver-cases/*`: constant rate, leave more, bracket fill, the ACA cliff, the all-in ACA trap, the state companions) and `src/engine/validation/__tests__/optimalityOracle.test.ts`. Each runs tax-on from 2026 with zero real growth and a basis equal to the value, and its closed form rests on "basis == value ⇒ realizedGain ≡ 0"; a shrinking basis breaks that from year 1. The same cases run inside `solveWithMint` before every solve, so a changed ranking would withhold every household's recommendation.
- **Approach.**
  1. Before any edit, predict identity per arm on the frozen copy (KTD15) with a probe hook in a scratch copy.
  2. The frame helper and `nominalDeflator`'s delegation, bits unchanged (KTD1).
  3. The year-end step in both branches, after every arrival.
  4. Ledger v14, solver 16, the witness probe and its planted arm (KTD2).
  5. The reference cases keep their closed forms exact: each case's initial basis becomes its value times the horizon's cumulative price rise, worked out by hand from the table's CPI rates, so the shrinking basis never falls below the value and every draw's floored gain stays $0. Each case's boundary text says so; the oracle suite runs before the commit, and its expected values never move. Every basis raised this way is set $1,000 above that product, so a rounding error can never leave a cent of gain sitting on a line. The same fix covers every other fixture whose premise is "basis equals value, so no gain" across more than one year: its basis is raised the same way, its comment says why, and its hand figure never moves. Read from the code (not run before planning), two of them go red without it, because each fills a year exactly to a line and any gain at all tips a later year over it: `taxOverlay.test.ts`'s ACA-cliff rail case (its $20,852.32 of net premium) and its IRMAA-step rail case (its Medicare total of base premiums only). Three stay green, but their comments would go false: `taxOverlay.test.ts`'s contributed-from-zero HSA case, `healthReadout.test.ts`'s two death-year cases and `medicarePricing.test.ts`'s seed-to-history crossing. A pin of the old rule itself is not a premise: `taxOverlay.test.ts`'s two-year basis recurrence (its year-1 basis is the pro-rata cut with no price step) is re-derived by hand with the step, never copied from the engine. Any other suite that reds on commit A is sorted the same way: a broken premise is restored, an old rule's pin is re-derived by hand.
  6. The hand fixture, worked in nominal dollars from the forms: three years, one account, a typed basis, draws in years 1 and 2, a household past the surtax line, each year's gain, federal tax by the worksheet's lines, Form 8960's lines 12 to 17, and the end basis; converted to real dollars once at the end.
- **Execution note.** Write the hand fixture and AE1 red first, typed from the forms with figures worked on paper.
- **Patterns to follow.** `nominalDeflator`; `ssThresholdDeflation.test.ts`'s independent index by repeated multiplication; ledger row v13 and its witness arm.
- **Test scenarios.**
  - Covers AE1: the 2027 draw realizes $4,186.05, against $4,000.00 before.
  - Covers AE2: a plan built in 2024 deflates nothing in its 2024→2025 and 2025→2026 steps, and its first step is 2026→2027's.
  - A plan built in 2028: its first step is 2028→2029's, and year 0 draws on the typed basis exactly.
  - The knife-edge branch: a year whose ledger reads at or below $0 rebuilds the basis from the inflows and then takes the step.
  - Arrivals: required-withdrawal excess, a deposit and the left-over credit each enter at full basis, then shrink with the year's step.
  - A run with $0 basis in every year keeps every figure bit for bit.
  - The product of the engine's yearly steps from year 0 to year t matches an independent running product of the table's CPI rates (`ssThresholdDeflation.test.ts`'s oracle), and `nominalDeflator`, for build years 2020, 2024, 2026 and 2028. (Once `nominalDeflator` calls the helper, comparing the two directly proves nothing.)
  - A tax-off run with taxable money and required withdrawals on: the basis takes no step and `finalTaxableBasis` keeps its bits.
  - The witness: the planted "basis never shrinks" arm moves the digest.
  - The pin reads `{ solverCodeVersion: 16, newestRepriceVersion: 14, … }`.
- **Verification.**
  1. `engine:identity` against the parent: the MOVED set sits inside step 1's prediction, every predicted-IDENTICAL key is IDENTICAL, and each moved seed's readables are recorded in this plan's "As built".
  2. The crown re-read (KTD16) into `solves-after-a.json`. An unchanged winner, runner-up and grade passes. A flip is diagnosed by candidate and channel: a flip traced to the shrinking basis is the truth and ships, with v14's `what` naming it; anything else stops the build.
  3. The register's basis entry closes, with where its residual went (R21's aged-plant line).
- **As built (b9-1, 2026-12-02).**
  - The frame helper is `priceIndex.priceFrameBase` (B′) and `priceIndex.framePriceStep(build, C)` (1 before B′, never a `cpiGrowth` call there); `nominalDeflator` reads `priceFrameBase`, bits unchanged. The step sits once after both year-end branches, gated on `config.taxEnabled`, and skips a step of 1.
  - The prediction (KTD15) ran as a two-hook probe on a frozen copy of `dea53b6a` through `engine:identity`'s recorder (60 min): 10 keys IDENTICAL (the `failing` family and `datesolo`, no taxable money in any year), 78 may move, none end-only. `engine:identity` against `dea53b6a`: **MOVED 76 of 88**, every predicted-IDENTICAL key IDENTICAL, every move inside the may-move set (`failingwidest` and `yearfailingwidest` may have moved and did not); no source file changed during the run.
  - Readables, every one the harsher way: the spend solve $100 a month lower on `buckets` (7,300 → 7,200), `healthgap` (5,200 → 5,100), `healthnc` (7,000 → 6,900), `healthss` (7,100 → 7,000) and `inherited` (8,300 → 8,200); `healthgap`'s lasting share 63.85% → 62.25%, `health` 95.45% → 95.40%, `healthnc` 95.30% → 95.05%, `homesale` 97.65% → 97.55%, `order` 66.0% → 65.9%; `tablewidest`'s crowned date one year later (offset 6 → 7); the date seeds' lasting shares down by at most 0.05 points, their dates unmoved.
  - The hand fixture works the gain and the end basis in nominal dollars (Pub 550's sold-share basis, Form 8949's gain, converted to real once) and the federal tax by the Qualified Dividends and Capital Gain Tax Worksheet plus Form 8960 on the 2026 table, for a couple with $320,000 of pension past the surtax line (no Social Security, under 65). Year 0 draws too, to pay the pension's tax; it reads the typed basis exactly.
  - Fixtures, per step 5: the six reference cases take `handBasisAboveValue` (in `handTax.ts`: the value times the horizon's price rise as a running product of the table's rates, + $1,000); the bracket-fill, leave-more and ACA-cliff cases stayed green without it, but their "no gains" boundary would have gone false. Premises restored the same way: `taxOverlay.test.ts`'s ACA-cliff and IRMAA-step rail cases (both red without it, as read) and its contributed-from-zero HSA case, `healthReadout.test.ts`'s two death-year cases, `medicarePricing.test.ts`'s seed-to-history crossing. Old-rule pins re-derived by hand with the step (P = 1 + the near-term rate, every year through 2035): `workingYearCredit.test.ts` (8), `inheritedLedger.test.ts` (1), `oneTimeInflow.test.ts` (2), `taxOverlay.test.ts`'s two-year recurrence and its C2 taxable projection. `healthReadout.test.ts`'s random-market "gain 0" comment was already untrue before this commit (growth) and is left.
  - The witness: one basis slice both families read (build years 2020, 2024, 2026, 2028; spans 0 to 15); the state slice skips draw years before 2026, which the state tables refuse.
  - **The crown re-read** (`b9-yield-tools/solves-after-a.json`, on a frozen copy of `ff89aba1`, solver version 16, 26 min): `surplus` (`grid:bracket-fill:148300` over `grid:bracket-fill:185721`, just-do-it), `buckets` (`grid:proportional:0`, tied with the baseline, coin-flip, no change) and `health` (`grid:proportional:0` over `baseline:proportional:20000`, just-do-it) are unchanged. **`order` flips:** `grid:bracket-fill:34597` now ranks over `grid:proportional:49070` (lasting 69.59% against 69.56%; before, 69.64% against 69.74%), and its grade falls from just-do-it to coin-flip. Diagnosed by candidate and channel: commit A changes only the basis, and proportional draws from taxable every year, so the shrinking basis taxes it more (its lasting share −0.18 points against bracket fill's −0.04). Traced to the shrinking basis, so it is the truth and ships (U2's verification 2), named in v14's `what`. No test pins `order`'s winner; `verify:fit:rv` reads `surplus`, whose Winner card stands. U4's re-read compares against this record.

### U3. The yield profile reaches the engine, unpriced

- **Goal.** Everything the yield reads is in place (the table, its re-verify tripwire, the profile producer, the saved form and the hand-off), and nothing is charged yet, so the plumbing is proved apart from its price.
- **Requirements.** R5 to R8, R18 (the stamp's field); KTD3, KTD4, KTD5, KTD15.
- **Dependencies.** U2 committed and its crown re-read.
- **Files.**
  - The table: a new module in `src/engine/constants/`, `src/engine/constants/index.ts`; new `src/engine/constants/__tests__/yieldTable.reverify.tripwire.test.ts`
  - The producer: a new module in `src/intake/` for the household's three shares (moved from `src/ui/screens/investment/investmentView.ts`, which then reads it) and the profile; `src/intake/intakeMap.ts` (`buildOverlay`); `src/intake/whatIf.ts` (the mix lever sets the forms aside)
  - The saved form: `src/shared/model.ts` (the account field, `OverlayParams.taxableYield`, the date vintage stamp's optional field, `CURRENT_SCHEMA_VERSION`); `src/shared/scenarioCodec.ts` (`checkEnteredAccount`, the version-12 probe and ladder arm, the header's step list, and `checkDateVintageV3`'s optional string check for the stamp's new member, as `workingYearsVintage` has); `src/intake/accountForm.ts` (`buildAccount` carries the form through every edit and drops it only on a kind change, KTD5); `src/ui/workbench/factRegistry.ts` (the nested record, each of the form's fields not-a-fact until U5 gives it a drawer, KTD5); `src/engine/constants/index.ts` (`dateVintageStamp` gains the as-of)
  - The hand-off: `src/engine/simulate.ts` (`validateParams`, the `taxInputs` hand-off); `src/engine/taxOverlay.ts` (`TaxYearInputs` gains the field and its backstop; nothing reads it)
  - `src/engine/validation/consumedConstants.ts` (the table, intake-baked when the profile is present)
  - Tests: `src/engine/constants/__tests__/constants.shape.test.ts`, new `src/intake/__tests__/taxableYield.test.ts`, `src/ui/screens/investment/__tests__/investmentView.test.ts`, `src/intake/__tests__/whatIf.test.ts`, `src/shared/__tests__/scenarioCodec.test.ts`, `src/engine/validation/__tests__/consumedConstants.test.ts`, `src/engine/__tests__/simulate.test.ts`, `src/ui/screens/profile/drawers/__tests__/accountFields.test.tsx`, `src/ui/workbench/__tests__/factRegistry.test.tsx` (the field walk stays green while the form's fields are not-a-fact), `src/engine/constants/__tests__/vintageStamps.test.ts` (its exact `dateVintageStamp` pin gains the new member, read from the table's own as-of export); the suites that read the schema constant (`src/store/__tests__/` and `src/ui/__tests__/`, as listed by the version-11 step)
- **Approach.**
  1. Source the table from each fund's own documents within KTD3's rule, dated, with the table's own `verifiedOn`, and the tripwire test that reds a year after it, naming each fund's documents. With the table sourced, work out the year-0 yield on the `health` family's $900,000 account by hand (AE6's formula) and set it beside each seed's room: `health` $19,475, `healthnc` and `healthgap` $18,568, `healthss` $11,118. The side each lands on is U4's prediction for its Health Care page and its seed-gate pins (System-Wide Impact, seed-pinned suites). A seed whose hand-worked yield is within $2,000 of its room (about six-tenths of a point on the bond rate, over $315,000 of bonds) is near the line. The gross-up's own moves can carry it across (the yield's tax adds draws, and the credited basis trims their gain), and so can a later re-verify. Neither `health` nor its twins is re-tuned for it (KTD16): they ship in whichever state U4's run gives. Their docblocks and the tripwire's message name the reads a crossing moves (the conversion-tile pins in `healthSheetSeedGate.test.ts` and the Health Care fit arms for `health`, `healthnc` and `healthgap`), to be re-derived by hand in that re-verify's commit. Those pins are exact cents, so a crossing turns them red; it never passes unseen.
  2. Move the three-share producer down to intake, the Investment page reading the same function.
  3. The profile producer (KTD4) and its hand-off: `buildOverlay` attaches it for every tax-on run; `simulate` passes it through presence-keyed; validation on both layers.
  4. The saved form (KTD5) and the schema step, `buildAccount` and the fact registry with it.
  5. The mix lever sets forms aside.
- **Execution note.** Prove the producer on its own before wiring it: AE4, AE6 and AE8 as unit tests on the producer's output.
- **Patterns to follow.** `spousalRate.reverify.tripwire.test.ts` and the Medicare-trend tripwire; the version-7 step (`d55681abf`: `refuseFields` both ways, `versionSevenFieldIn`); `blendSourceOf`; the surtax build's U2 (a figure travels to the engine before it is priced); `consumedConstants`' intake-baked posture.
- **Test scenarios.**
  - Covers AE4: the form's four rates.
  - Covers AE6: the estimate from a 60/35/5 blend matches the formula; its total share equals the table's figures times the shares.
  - Covers AE8: the dollar-weighted pool and the quarter on the estimate.
  - The three shares sum to 1, and the stock share equals `householdStockWeight` for every dev seed (fund rows, classified tickers, hand mixes).
  - A household with no brokerage account, and one whose brokerage accounts all hold $0: the pool profile is the estimate, never NaN, and no account is listed on it.
  - Covers AE7: the codec refuses a partial form, 1b above 1a, a $0 balance, a tax year that is not an integer, and the form on a Roth account; a complete form with a box at $0 round-trips, and so does a form whose tax year is after the plan's build year.
  - A version-11 plan loads and saves as version 12; a plan claiming version 11 that carries the form is refused as a writer bug.
  - `buildAccount` keeps the form when the drawer edits the account's balance.
  - The mix lever: a what-if's run reads the estimate at the lever's mix for an account that had a form.
  - Every product params builder carries the profile: the spine, each date-route candidate, a what-if's run and the solve request.
  - `validateParams` refuses a NaN and a negative rate in either profile, in one message.
  - The tripwire: it passes before `verifiedOn` plus a year and reds after it (a pinned clock in the test), and its message names each fund's documents.
  - `consumedConstants` lists the table for a run carrying a profile and not for a tax-off run.
- **Verification.** `engine:identity` reads MOVED only on the `inputs` arm, on tax-on keys, and every output arm is IDENTICAL on all 88 keys. The tripwire passes.
- **As built (b9-2, 2026-12-02).**
  - The table (`src/engine/constants/yieldTable.ts`, `verifiedOn` 2026-12-02, as-of 2026-12-01): each fund's own Vanguard page and its tax-year 2025 qualified-dividend figures, every figure re-read by the pilot from the raw page data. Trailing twelve months by record date to the 12/01/2026 price: stocks VTI 3.9482 / 364.42 = 1.0834%, qualified share 0.9358 (93.58% of its dividends, no gains paid); bonds BND 2.967469 / 70.67 = 4.1991%; cash VMFXX 0.036594023 / 1.00 = 3.6594%; bonds and cash 0 qualified (Vanguard publishes none: "money market and bond funds won't distribute QDI"); no capital-gain distribution in any window, so every distribution share is 0. Rejected and recorded in the header: the 30-day SEC yields (VTI 1.02%, BND 5.03%, VMFXX 3.95%), the one-month distribution yields, and VTI over its last reinvest price. Counting BND by payable date instead would read 4.177%.
  - Step 1, worked on the household blend the estimate reads (KTD4; the pilot first worked it at the brokerage account's own 60/35/5, which the builder corrected): the `health` family's three accounts blend to 60.769/31.923/7.308, so the estimate is 1.65015% ordinary + 0.61612% qualified, $20,396 a year on the $900,000. `health` lands $921 over its $19,475 room, `healthnc` and `healthgap` $1,828 over $18,568, `healthss` $9,278 over $11,118: all four over the cliff at U4, the first three near the line. The table's header and the tripwire's message name the reads a crossing moves.
  - The producer: `src/intake/householdMix.ts` (the moved three shares, the Investment page re-exporting them) and `src/intake/taxableYield.ts` (pure on its table: `formRates`, `estimateRates`, `taxableYieldProfileFrom`; `taxableYieldProfile` passes the shipped table). The form is `EnteredAccount.yieldForm` (`YieldFormV12`); the rates `TaxableYieldRates`; the params field `OverlayParams.taxableYield`; the stamp `DateVintageV3.yieldTableAsOf`. Schema 12, its step and its older-reader judgment in architecture §7.3 (this commit, not U7's).
  - **For U5:** `householdYieldMix` falls back to stocks 0, bonds 1 with no signal where a mix does not resolve (as `buildParams` grows), so the drawer's dollar sentence must check that the account's mix resolves before it shows an estimate (the minor-faults list; U3's adversary, nit 4).
  - Built by one builder from this plan; reviewed by a plan-fidelity lens and an adversary, each finding checked (no blocker). Folded: architecture §7.3 written for the 11 → 12 step; the codec now refuses a December balance under $1 (a 1e-300 balance made Infinity rates the engine refuses on every run) and a hand mix whose parts sum to Infinity (an older hole the estimate would have read rosy); R21 and R22 name the per-account layout that reads ROSY (bonds or cash in taxable, stocks in an IRA: $500,000 of BND reads $9,312 against $20,995), and R21 gains 1099-INT box 10. The adversary checked the form's formula against the IRS's instructions: box 12 is not inside 1a, box 3 is outside box 1, box 8 and DIV box 12 never overlap.
  - `engine:identity` against `c495c337`: **MOVED 87 of 88**, exactly the 87 keys whose run is tax-on, each on `inputs.overlay` (date route) or `inputs.params` (spine) alone; `datesolo` IDENTICAL; every output arm IDENTICAL on all 88. Only docs and tests changed during the run; the two codec refusals landed after it and refuse inputs no key carries.

### U4. Commit B: the yield charged

- **Goal.** Every reader of a year's income carries the yield (R2 to R4, R9 to R13), the stopgap line leaves Cash Flows, and the crown is read a third time.
- **Requirements.** R2 to R4, R9 to R13, R17 (the stopgap's removal), R18 (the clock), R19 to R22, R23 (the row's field); KTD6 to KTD10, KTD12 to KTD18.
- **Dependencies.** U3.
- **Files.**
  - Engine: `src/engine/taxOverlay.ts` (the year's yield and basis credit, the gross-up field, the clamped branch's arguments, the re-weighting, the bracket-fill frame, the health sink, the throw's message, the k comment, the header's M5 bullet); `src/engine/healthOverlay.ts` (`MagiComponents`, `acaMagi`, `irmaaMagi`; the header's landmine becomes the rule as built); `src/engine/magiLandscape.ts`; `src/engine/stateTax.ts` and `src/engine/constants/stateTax.ts` (the treatment, the profile key, the vintage stamp's reason, the OUT notes for Treasury interest and other states' bonds); `src/engine/solver/solveAnchor.ts`, `src/engine/solver/candidates.ts`; `src/engine/simulate.ts` (the readout's tax-free median, the row join); `src/shared/model.ts` (the readout field, the row's yield field)
  - Pricing: `src/engine/pricingVersion.ts`, `src/engine/solver/solverCodeVersion.ts`; `src/engine/reference/solver-cases/*` (each world's rule boundaries state "no yield profile")
  - Readers outside the engine: `src/ui/healthSheetChrome.ts` (both tiles, KTD13); `src/store/staleness.ts`, `src/ui/stalenessExposure.ts` and the exposure read in `src/intake/intakeMap.ts` (KTD12); `src/ui/assumptionRegistry.ts` (the date-vintage text names its fourth figure); `src/engine/workingYearLedger.ts` and the trigger list in `src/shared/model.ts` (KTD18); `src/ui/recommendationView.ts` (the floor-safety note's frame, a comment only)
  - Seeds: `src/ui/devSeeds.ts` (KTD14)
  - Comments that go false in this commit: `dateSearch.workingYearTaxReach`'s docstring (`src/engine/dateSearch.ts`) and `staleness.ts`' note on it say the floor's reach has no portfolio channel the yield now adds; each says v15 carries the yield's reach. They land here, not in U7, because this commit runs the identity check anyway and is where they stop being true.
  - The stopgap: `src/ui/copy.ts` (`workbenchYieldAllYears`, `workbenchYieldAfterWork`, the `workbenchPairYield` slot), `src/ui/workbench/yearTableChrome.ts` (`yieldLine`), `src/ui/workbench/tableRun.ts` (the meta's `investmentByPerson`, read only by `yieldLine`), `src/ui/workbench/railChrome.ts`, `src/ui/screens/retirement/cashFlowsView.ts`
  - New `src/engine/__tests__/taxableYield.test.ts`: the nominal hand fixture and the year-level cases. It catches the rule and its composition; identity catches key-level moves.
  - Existing tests: `src/engine/__tests__/taxOverlay.test.ts` (the convergence sweep's yield axis), `src/engine/__tests__/netInvestmentIncomeTax.test.ts` (the slope arm's yield arm), `src/engine/__tests__/healthOverlay.test.ts`, `src/engine/__tests__/magiLandscape.test.ts`, `src/engine/__tests__/stateTax.test.ts`, `src/engine/solver/__tests__/solveAnchor.test.ts`, `src/engine/__tests__/healthReadout.test.ts`, `src/engine/__tests__/pricingWitness.test.ts`, `src/engine/__tests__/pricingVersion.test.ts`, `src/engine/constants/__tests__/vintageStamps.test.ts`, `src/ui/__tests__/healthSheetChrome.test.ts`, `src/store/__tests__/staleness.test.ts`, `src/engine/__tests__/workingYearLedger.test.ts`, `src/ui/__tests__/workingYearTaxDisclosure.test.ts` (it calls `workingYearFederalCharge`), `src/engine/solver/__tests__/candidates.test.ts` (`assertFrames`); `src/ui/workbench/__tests__/yearTableChrome.test.ts`, `src/ui/workbench/__tests__/railChrome.test.ts`, `src/ui/workbench/__tests__/tableRun.test.ts` (its RUN-1 test's three reads of `meta.investmentByPerson` go with the field; its two built-input checks stay its assertions), `src/ui/screens/retirement/__tests__/cashFlowsView.test.ts`, `src/ui/__tests__/copyGuard.test.ts`; the seed-pinned suites; `src/shared/__tests__/schemaVersionFloor.test.ts` (`FLOOR` 11 → 12, and the header's list of raises gains this one: the floor rises in the commit after the bump, never in U3's own, so a `git revert` of the bump cannot take its guard with it, `docs/architecture.md` §7.3)
- **Approach.**
  1. Predict identity on the frozen copy (KTD15), and read each named seed's expected move from the MEASURED bullet's table.
  2. The year's yield, its basis credit and the gross-up field (KTD6), the zero-balance branch first.
  3. The clamped branch's new arguments, every floor base at 0, each branch tested with I = 0 first and with no state priced (insight 197).
  4. The state channel and its profile treatment.
  5. The committed frames and the anchor (KTD8); the readout and the tile (KTD6 step 7, KTD13); the row's yield field, set where the year's row sets `homeSaleTaxedGain` (KTD17); the savings-tax line's yield trigger beside the others in `workingYearLedger.ts` (KTD18).
  6. The re-weighting (KTD7).
  7. The k derivation in the comment and the probe (KTD9).
  8. Ledger v15, solver 17, the vintage stamp's reason, the witness (KTD10).
  9. The staleness clock (KTD12); the seed audit (KTD14); the `health` family's seed-gate pins and `healthss`'s re-tune (System-Wide Impact, seed-pinned suites); the stopgap's removal.
  10. The residual measures (R20) and the per-account mix's cliff cost (R22), with scratch probes on the tree, recorded in this plan's "As built". The first residual is also measured on a scratch copy of `health` given a typed form with tax-free interest: crediting the whole yield to the basis cuts a top-of-year draw's gain by the tax-free share too, with no taxable income to offset it, so that arm can lean rosy where every estimate-only seed leans gloomy. Both counts go into R21's line and v15's `what`.
- **Execution note.** Write the nominal hand fixture and AE5, AE10 and AE11 red first, typed from the forms with figures worked on paper; the zero-taxable cases (AE3) before any yield case.
- **Patterns to follow.** `GrossUpContext.homeSale` and its committed gain (gap 5's U9); the inherited income's own addend in `nonSSordinary` (U12); the surtax build's U3 (required arguments, the witness widening, the planted arm); `blendTableReadForRun` and the blend clock.
- **Test scenarios.**
  - Covers AE3: a run with $0 taxable in every year of every path equals HEAD's rows and readout field for field; a year with a $0 opening balance carries no yield field.
  - Covers AE5: each part reaches exactly the reads the table in the High-Level Technical Design gives it, and the basis rises by $12,600 at the year's top while the balance does not move.
  - The nominal hand fixture: three years, one typed account, the index's price path, a draw in each year, each year's ordinary income, long-term stack, federal tax, surtax and end basis by the forms' lines, converted to real once.
  - Covers AE10: NC $430.92, PA $331.56 at ages under and over 59½, FL $0; tax-free interest in no state base.
  - Covers AE11: the surtax goes from $0 to $30.40.
  - Covers AE12: in a clamped year with I = $21,000, each reading's bases and base tax equal HEAD's bit for bit; the same with I = 0 (one reading) and with no state priced; the yield lands in the portfolio's increment (Cash Flows' income tax), never in the check's tax line, pinned so it never reads as a misfile.
  - Covers AE9: the re-weighting arithmetic; a run with no form runs no re-weighting; the knife-edge branch resets to the estimate.
  - Covers AE13 and AE14: the opening-balance key with a draw at the top; the basis past its value with a $0 gain and an uncapped basis.
  - Tax-free interest: one fixture reads §86's provisional income, the marketplace income and the Medicare income all up by it, and AGI, federal tax and the surtax unmoved.
  - The marketplace solve: a pre-65 household whose yield crosses the cliff prices the over-cliff year, on a hand-built fixture whose yield is well past its room (never on `health`, whose side of the line the sourced table decides).
  - The Medicare history: a year's yield raises the income recorded and billed two years on.
  - The bracket-fill rails: the ordinary yield lowers the room under the bracket edge one for one; tax-free interest moves the marketplace and Medicare rails only. A frame with tax-free interest and no qualified part has the same bracket-edge room as the frame without it, apart from §86's effect on the taxable share of benefits, and the marketplace cliff's closed form stops that many dollars sooner.
  - The money picture: a working household whose only trigger is a brokerage account gets the savings-tax line.
  - The household with no accounts (`householdStockWeight` null) that later builds taxable money: the estimate is the bond sleeve's, never NaN.
  - The anchor: year 0's frame carries the entered balances' yield, and every window frame carries the same presence.
  - The readout: the investment-income median includes the ordinary yield; the tile with a typed tax-free figure reads AGI without it, and with none is unchanged.
  - The convergence sweep's yield axis converges within 192 passes, and the slope arm stays under 0.78.
  - The witness: the planted "yield ignored" arm moves the digest; the old probes digest to their old pins.
  - The pin reads `{ solverCodeVersion: 17, newestRepriceVersion: 15, … }`.
  - The clock: a moved as-of speaks for a run on the estimate and stays silent for a run whose every account is typed and that builds no taxable money.
  - The stopgap: Cash Flows' notes, the paired table and Maps carry no yield line; `copyGuard` holds no orphaned key or slot.
  - The row: a funded year with a yield carries the field with each part; a year without one carries none; the taxable reconciliation (start less draw plus arrivals, grown) is unchanged.
  - A tax-off run with taxable money: no yield, no basis step, `finalTaxableBasis` bit for bit.
  - Treasury interest typed in box 3 lands in ordinary income and in the NC and PA bases.
- **Verification.**
  1. `engine:identity` against the parent: the MOVED set sits inside step 1's prediction, every predicted-IDENTICAL key is IDENTICAL, and the readables of `health`, `healthss`, `surplus`, `homesale`, `tablewidest`, `order`, `buckets` and `steer` are recorded in "As built" beside the MEASURED bullet's figures.
  2. The crown re-read (KTD16) into `solves-after-b.json`. An unchanged winner, runner-up and grade passes, and a pass is evidence for those seeds only. A flip is diagnosed by candidate and channel: one traced to the yield's charged dollars is the truth and ships, with v15's `what` naming it; one traced to a residual R20 names goes to `/council` with all three runs' figures before U5; a council lean toward withholding parks for Briggsy. Dropping the yield from any figure is never an option.
  3. The residual measures and R22's figures are recorded, each with rosy and gloomy counts kept apart.
  4. The `verify:fit` arms that read the changed slots, the `health` seeds' Health Care page and `tablewidest`'s text (its I goes to $0), on Windows, alone, with `-g`.
- **As built (b9-2, 2026-12-02; built by one builder from this plan, reviewed by a plan-fidelity lens and an adversary, both xhigh).**
  - Names: `taxOverlay.taxableYieldForYear` (the opening balance times the running rates, `undefined` at $0), `taxableYieldReads` (the one mapping from parts to reads: `ordinary`, `longTerm`, `investment`, `taxFree`, `stateBase`, `basisCredit`), `reweightTaxableYield` (KTD7); `GrossUpContext.taxableYield`; `MagiComponents.taxFreeInterest` (required); `federalTaxBesideSs`'s `provisionalOnly` and `workingYearFederalCharge`'s `portfolioTaxFree` (both required; every base passes 0); `WorkingYearStateChannels.taxableYield`; `StateTaxYearContext.taxableYield` priced by the profile's new `taxableYieldTreatment` (`ncTaxableYield`, `paTaxableYield`, FL `'none'`; consumed only by a tax-on run carrying the profile); `CommittedYearIncome.committedTaxFree`; `HealthYearSink.agi` / `taxFreeInterest` and `HealthReadoutYear.agiP50` / `taxFreeInterestP50` (present in a year some path carried tax-free interest); `LedgerLoopRow.taxableYield` (`TaxableYieldYear`, the four parts in dollars); the exposure read `intakeMap.yieldTableReadForRun` and `StalenessExposure.yieldTable`, the aggregate clock `'yieldTable'`. Ledger v15 (with `CROWN RE-READ: pending`), `SOLVER_CODE_VERSION` 17.
  - The year's order as built: the yield is figured right after the year's top (before the RMD's excess, the conversion and the draw move a dollar), the basis takes the whole of it, then the rails, the gross-up and the year end; the re-weighting runs after the year-end basis arrivals, and the knife-edge branch resets to `built`.
  - k: the comment above `GROSS_UP_MAX_PASSES` carries the derivation. Measured: the convergence sweep's yield axis (720 fixed points: each part, tax-free interest, both filings, 2026 and 2066, rent at $0 / $140,000 / $2,000,000, NC on) converges every run, highest k about 0.65 (joint 2026, Social Security $5,000,000, tax-free interest: the torpedo); the slope arm's 0.76 corner with the yield's interest standing for the rent reads the corner's own 0.758, tax-free interest beside it lowers it to 0.43 (the 85 % cap), a long-term part lowers or keeps it. No arm above 0.78.
  - The witness: four grids widened by a yield slice (`tax`, `stateTax`, `aca` declared for the first time, `medicare`), every earlier probe still digesting to its pre-v15 pin, and the planted "yield ignored" arm moving all four; a "tax-free interest misrouted to ordinary" arm moves `tax`.
  - Red first: the engine's fixtures (`taxableYield.test.ts`: the nominal hand fixture, AE5, AE10, AE11, AE12) were written after the code, then proved against the code with a planted "yield ignored" mutant (25 of 33 red), a "tax-free interest out of §86" mutant (3 red) and a "clamped year's ordinary yield out of the surtax" mutant (1 red, the Form 8960 arm added for it), each restored by file copy and `cmp`.
  - The `health` family (step 9), the engine's anchor through the seed gate's pipeline: `health` ACA-MAGI 65,125 → 90,875 (over the $84,600 cliff on every measured path; the rise 25,750 holds the hand-worked $20,396 yield, the yield's tax and the full premium past the cliff); `healthnc` and `healthgap` 66,032 → 92,261. All three show the over-cliff reading, and their conversion tiles are re-derived by hand: 12¢ (`health`) and 16¢ (the twins: 12 % + NC's 3.99 %; past the cliff the drag is 0). `healthnc`'s Medicare step card: its income 50,413 → 66,895 (the engine's own), the line 232,700 and the crossing price 1,700 / 3,400 unmoved. **`healthss` re-tuned**, its spending $60,000 → $38,000 (with the yield, $60,000 put AGI at 94,907, past §86's cap and the cliff; $40,000 stays past both, $39,000 reaches the 85 % phase but stays over the cliff, $38,000 reaches both): AGI 74,198, ACA-MAGI 84,039, about $600 of room (near the line), the tile 32¢ by hand; its survivor row moves to $29,500 / $38,000 a year. So `healthss` is the shipped seed that shows the room under the cliff (U5's flag, U6's walk); `health` shows the over-cliff arm.
  - The seed audit (KTD14): `tablewidest`'s I $21,000 → $0 with a dated docblock line; `datesavedfourbuckets` keeps its $30,000 (outside money beside a $60,000 account), its docblock says so, and its money picture now differs from its base's by one field, `savingsTaxLine` (KTD18, the yield's tax drawn from savings). Every other I-above-$0 seed holds no brokerage account (checked on all 27).
  - Premises the build broke, restored (U2's step 5 rule): the `steer` small-IRA witness, $25,000 → $20,000 (the anchor now commits year 0's yield, so the lowest rail fell inside $25,000); `devSeeds.test.ts`'s `health` readout arm (its subsidy-retained witness moved to `healthss`); the what-if mix lever's moved-fields pin now lists the estimate's four rate paths (the estimate follows the mix since U3).
  - **R20, measured** (scratch probe on a patched copy of the tree: per path, the built run against a truth run; 200 sampled futures plus the steady one on `surplus`, `buckets`, `order`, `health`, `healthnc`, `healthgap`, `healthss`, `homesale`, `steer`, `inherited`, `retired`, `pa`, `nc`; the date route not measured):
    1. the yield on dollars drawn at the year's top (truth: the yield on the opening balance less that year's taxable draw): **gloomy on every path it moves, rosy on none** (0 of 2,613; `surplus` 200 gloomy, `health` 190, `healthss` 201, `order` 79 with 122 unmoved). The tax-free arm (`health` and `healthss` given a typed form at AE4's rates scaled to $900,000, tax-free interest $9,000): still 0 rosy (188 and 201 gloomy) — the basis credit's tax-free share does not outweigh the tax on the drawn dollars' yield on any sampled path;
    2. the missing arrival-year yield on required-withdrawal excess (truth: half a year's yield on the excess in its arrival year): **rosy on every path it moves** (`surplus` 200 of 200, `health` 173 of 175, `inherited` 197 of 197); one typed tax-free path gloomy by $0.33 (dust);
    3. a bond-heavy basis past its value (counted, not run: a draw on a basis above the value realizes $0, never the loss the law books — gloomy): `health` 566 of 6,434 drawn path-years on 88 of 201 paths, `retired` 800 of 2,774 on 143 paths, `surplus` 793 of 3,594 on 162 paths.
  - **R22, measured** (the yield at each brokerage account's own mix against the household blend, through the seed gate's pipeline, anchor year): the `health` family at its 60/35/5 brokerage reads $20,724 against $20,396 — no side of the cliff changes (`healthss`'s room $561 → $171). The parked layout (stocks in taxable, bonds in the IRA, `health`'s dollars): the blend reads $23,321 a year against its own $9,751 and puts the first year over the cliff (ACA-MAGI 93,880, the $19,200 premium) where its own mix leaves it $9,618 under (74,982, $9,868 of premium): about $9,300 a year of premium, the gloomy side (`healthss` the same layout: $9,700). The mirror (bonds in taxable, stocks in the IRA): $23,321 against $37,791, over the cliff either way (108,761 against 93,880), the rosy side on the tax; cash in taxable $21,079 against $32,935, the same. For the close's "For Briggsy" line (the pilot leads with the recommendation).
  - Not done here (the pilot's): `engine:identity`, the crown re-read (v15's `what` holds the marked clause), the `verify:fit` arms, `doc:reanchor`.
  - **`engine:identity` against `8f3d26fb`: MOVED 87 of 88**, exactly the prediction written before the build: the eleven `failing` keys moved `table.meta.$keys` alone (the stopgap's `investmentByPerson` left), `datesolo` IDENTICAL, every other key inside the may-move set. Readables, base → tree: `health` lasting 95.4% → 94.7%, spend $7,000 → $6,800 a month; `healthnc` 95.05% → 93.9%, $6,900 → $6,800; `healthss` (re-tuned, spending $60,000 → $38,000) 99.3% → 100%, $7,000 → $6,900; `homesale` 97.55% → 97.25%; `order` 65.9% → 65.3%; `buckets` 97.0% → 96.85%; `surplus` and `steer` unmoved. **`tablewidest`'s crowned date comes a year EARLIER** (offset 7 → 6, lasting at the crown 87.9% → 85.1%): KTD14 sets its I to $0 because its docblock calls the $21,000 that account's dividends, and the estimate on its $1,140,000 stock-heavy brokerage account pays $13,621 a year ($11,141 of it qualified), so less income is taxed and most at the long-term rates. The seed's $21,000 overstated what that account pays (1.84% against VTI's 1.08%); traced, the truth under the sourced table, flagged for Briggsy.
  - The review (no blocker; both lenses found every cell of the High-Level Technical Design's table right and every oracle independent of the engine): folded a test of the year loop's bracket-fill frame (`taxableYield.test.ts`: the fill shrinks by the ordinary yield alone at the bracket edge, $6,000, and by every part, tax-free included, under the cliff, $11,700; nothing else ran bracket-fill with a profile), the shipped v14 row's `what` restored from HEAD (the ledger is append-only), `blendTableReadForRun`'s docblock moved back above it, a state-tax test that compared a call with itself dropped to its real claims, and two comments the yield made false. Left: the working-year investment-income question still asks for dividends "on top of your pay" until U5 narrows it (R16), so a household that typed its own brokerage dividends there is charged twice in a clamped year until U5 lands (gloomy); the savings-tax line also shows for a typed account whose only yield is tax-free interest with no Social Security (over-discloses only).
  - **For U7:** `docs/backlog.md:941` and `:967` and `docs/plans/6-rightcapital-ui-plan.md:699` still name the removed stopgap (`workbenchYieldAllYears`).
  - **The crown re-read (KTD16)** (`b9-yield-tools/solves-after-b.json`, on a frozen copy of `e1ac4109`, solver version 17, against `solves-after-a.json`): `buckets` unchanged (`grid:proportional:0` over the baseline, coin-flip); three flip. **Diagnosed by candidate and channel (b9-3, 12-02; records and scripts in `b9-yield-tools/u4-diagnosis/`):** every recorded candidate rerun on HEAD with the yield profile stripped reproduces the solver-16 read to the dollar (e.g. `health` `proportional:0` seed-B bequest $2,283,013) and with it on reproduces this read (`taxable-first:15335` $2,121,854), so U4's whole move is the yield; the grid's amounts moved only because the anchor counts year 0's yield as committed income (`order` −$5,675 a year, `buckets` −$8,761, `health` −$17,399, `surplus` none: no taxable money in year 0). The whole solve rerun with R20's residuals (1) and (2) corrected (a two-pass per path, `patch-truth.mjs`) crowns the same three **winners**, so each traces to the yield's charged dollars and ships, named in v15's `what`: `surplus`'s bracket fills swap ($185,721 now over $148,300: the larger conversion leaves less required-withdrawal money to spill into the taxable account and pay the yearly yield's tax; truth margins widen 8,862 → 9,281); `order` crowns `bracket-fill:28922` (the same edge re-anchored) alone on survival 69.21%, proportional falling 69.37% → 68.63% (it keeps a ~$220,000 taxable account paying the yield); `health` crowns `taxable-first:15335` at 94.20% through the marketplace: the yield raises the premium of plans that already report income (`proportional:0` year-0 median ACA-MAGI $43,000 → $65,000) and lifts a taxable-first plan's early income over the poverty line, where the credit starts (`taxable-first:0` $11,000 → $28,000, net premium $19,200 → $2,979). The **runner-up and grade do not hold**: on `health` and `order` second place is a near-tie that the corrected run breaks the other way, and the grade follows the runner-up through the conversion-near-tie demotion (`grade2x2.json`: against a fixed comparator both engines agree on every grade). `health`'s "A confident lean" rests on an exact survival tie for second (15,034 of 16,000 paths) broken by bequest toward a converting plan; against the tied plan that converts nothing both engines grade a close call (margin/SE 7.15–7.56 built, 4.23–6.48 corrected). Routed to `/council` (`wf_61a00a4d-cc4`, full, 8/10, execute; the Hawk's veto fired on shipping as built): **C, one unit at solver 18 before U5** — the demotion also tests the best-ranked plan that converts nothing (survival only, demote-only, crown and ranking byte-identical), the card's sampling tags and hinge line fixed in the same unit; the full ruling is `docs/council-log.md`'s 2026-12-02 row. **Built at `a32459a4` (solver 18; engine identity IDENTICAL 88 of 88):** solved against solver 17 (`u4-diagnosis/v17-*.json`, `v18-*.json`), `health` and `healthnc` keep every field byte-identical but the grade (just-do-it → coin-flip, the demotion firing against `proportional:0`); `healthgap` is byte-identical (already coin-flip, its runner-up converting). Owed: the fit arms that read the hinge slot and a Caddie read of `health`'s card.

### U5. The drawer, the estimate flag and the words

- **Goal.** The household can see and type the yield's source, a readout resting on the estimate says so, Cash Flows shows the yield behind each year's tax, and every line the build changes is drafted and flagged (R14 to R17, R23).
- **Requirements.** R14 to R17, R23; KTD4, KTD5 (the form's edit rules), KTD11, KTD17.
- **Dependencies.** U4, landed back to back with it.
- **Files.**
  - `src/ui/screens/profile/drawers/AccountDrawer.tsx`, `src/ui/screens/profile/drawers/accountFields.ts` (the form's fields in the `AccountField` union and `FIELD_LABEL`, the facet rule, the all-or-nothing walk on the inherited IRA's pattern), a new fields component beside `InheritedIraFields.tsx` if the drawer grows past one screen
  - `src/ui/healthSheetChrome.ts` (the line on the marketplace fact's two arms and the step card), `src/ui/screens/tax/taxRunsView.ts` (the line on the Medicare table's note), `src/ui/screens/retirement/cashFlowsView.ts` (the Income drill's yield line, beside the `home-sale-taxed` line)
  - `src/ui/copy.ts`; `src/ui/screens/settings/settingsView.ts` and `src/ui/assumptionRegistry.ts` (the new row's seat, the surtax row's list); `src/ui/copyGuard.ts`
  - `src/ui/workbench/factRegistry.ts` (each of the form's eight fields turns from not-a-fact to shown in the `account` and `new-account` drawers, KTD5; the drawer wraps each field in `Fact` with its stamp) and `src/ui/workbench/__tests__/factDrafts.ts` (the made-up household `FULL`'s brokerage account gains a complete form, by the file's rule that its households hold every saved field between them, so the walk opens a typed account's form section)
  - Tests: `src/ui/screens/profile/drawers/__tests__/accountFields.test.tsx`, `walkParity.test.tsx`, `walkLaws.test.tsx`, `src/ui/workbench/__tests__/factRegistry.test.tsx` (the field walk: each of the form's eight fields stamped in the account drawers), `src/ui/__tests__/healthSheetChrome.test.ts`, `src/ui/screens/tax/__tests__/taxRunsView.test.ts`, `src/ui/screens/settings/__tests__/settingsView.test.ts`, `src/ui/__tests__/copyGuard.test.ts` (the narrowed help is a copy change only: `copyGuard` covers its key, and U6's walk reads it on screen)
- **Approach.**
  1. The drawer's form section below the basis, brokerage only, with the dollar sentence above it from the producer.
  2. The estimate line and link on the three readouts (KTD11).
  3. The words below, drafted here and flagged; the builder may tighten them, never widen them. No figure is typed into copy: amounts come from the producer, the table's date from its as-of.
     - The dollar sentence, estimate: "At today's balance, this account would pay about {amount} a year in interest and dividends. That's an estimate from your overall mix of stocks, bonds and cash; adding your year-end tax forms would use this account's own figures instead."
     - The dollar sentence, typed: "From your {year} tax forms, this account would pay about {amount} a year at today's balance."
     - The section: "From your {year} 1099 forms (optional)"; "Tax year of these forms" (a choice of the two tax years before the year the balances are entered, the newer first); "Total ordinary dividends (1099-DIV, box 1a)"; "Qualified dividends (1099-DIV, box 1b)"; "Total capital gain distributions (1099-DIV, box 2a)"; "Interest income (1099-INT, box 1)"; "Interest on U.S. Savings Bonds and Treasury obligations (1099-INT, box 3)"; "Tax-exempt interest (1099-INT box 8, plus 1099-DIV box 12)"; "This account's balance on December 31, {year}". Its help: "Fill in every box, typing 0 where your form shows none, or leave them all blank to use the estimate." Its refusal: "Qualified dividends are part of total ordinary dividends, so box 1b can't be more than box 1a."
     - The estimate line: "This counts an estimate of what {whose} brokerage account pays in interest and dividends each year. Adding its year-end tax forms would use the account's own figures instead." Link: "Add them".
     - The narrowed question's help: "Interest and dividends from money that isn't in the accounts you've entered here, such as a bank account or CDs, on top of your pay. The tool already counts what your entered accounts pay. Enter 0 if you have none." The builder keeps whatever else the current help says that stays true.
     - The same drawer's intro (`workIncomeIntro`), whose second sentence says "just add any investment income on top": "We'll use the pay you entered earlier and count what your entered accounts pay; just add investment income from anywhere else." Its label (`workInvestmentLabel`): "Other investment income on top". The Income card's and drawer's title (`profileWorkInvestOf`): "{possessive} other investment income while working". Left alone, the intro would tell a working household with a brokerage account to type its dividends, which the yield then counts twice, as `tablewidest` did (KTD14).
     - The new row's name: "Interest and dividends". Its body: "Each year the tool counts the interest and dividends your brokerage accounts pay, taxes them that year, and adds them back to the account as if reinvested. Where you've added an account's 1099 forms, it uses those figures; otherwise it estimates them from your overall mix of stocks, bonds and cash, using published yields from {date}. It holds those rates, and your mix, where they are today for the whole plan. Money the plan itself moves into a brokerage account, such as required withdrawals you don't spend, is estimated the same way. Tax-exempt interest counts only when you enter it from your forms."
     - The "Tax on investment income" row's list gains, after "gains on what's sold from a taxable account": "the interest and dividends your brokerage accounts pay each year".
     - The working-year rows (`assumptionWorkingYearTaxValue` and the pay check's `assumptionWorkingYearCheckValue`): each list "like a Roth conversion, a required withdrawal, or money taken out for Medicare costs" gains "the interest and dividends a brokerage account pays" before its last item.
     - The Income drill's line, a drill-only row on the `home-sale-taxed` pattern (`cashFlowsHomeSaleTaxed` and its note): the header "Interest and dividends counted for tax", and its note "Interest and dividends counted for tax are what your brokerage accounts pay in the year. They count as that year's income, so their tax is inside Income tax, but the tool doesn't count them as money coming in: it keeps them in the account, as if reinvested, so they're already part of its growth. Tax-exempt interest isn't in this figure."
     - The money picture's line (`copy.ts`, "Plus any income tax on what savings pays out, which the answer counts too."): "Plus any income tax on what savings pays out or earns, which the answer counts too." A reinvested yield is earned, not paid out.
  4. Every new or changed string is quoted verbatim in the commit message and in this plan's "U5's new words" bullet, and every removed one is named there.
- **Patterns to follow.** The inherited IRA's blank-answer walk (`walkInheritedQuestions`, `errInheritedAnswerRequired`); the surtax build's U5 (a methodology row built by hand when its line carries a slot); `copyGuard.test.ts`'s `SLOT_RENDER` samples.
- **Test scenarios.**
  - Covers AE7: the drawer refuses a form with one box blank (box 3 among them), naming the blank, and refuses 1b above 1a with its reason; a form with every box answered saves, box 3 at $0 included.
  - The tax-year choice offers the two tax years before the year the balances are entered; an aged plan whose balances were entered in a later year takes that later year's forms, saves and reloads cleanly.
  - Covers AE15: with one untyped brokerage account with dollars, the marketplace fact (on a room fixture and on an over-cliff fixture), the step card and the Medicare note each carry the line, and Tax Strategies' Winner card carries none, and the link opens that account's drawer at the form; with the account typed, none does; with no brokerage account, none does.
  - The dollar sentence: the estimate wording with no form, the typed wording with one, each amount from the producer.
  - The form section shows on a brokerage account only; changing the kind drops the form; changing the balance, the mix or the ticker keeps it (KTD5).
  - Covers R23: Cash Flows' Income drill shows the year's yield line on a year that carries one, and no line on a year without.
  - The working-year rows name the yield in their lists, in both arms.
  - Settings' Tax Assumptions tab shows the new row after "Tax on investment income", whose list now names the yield.
  - `copyGuard`: no key or slot is left unrendered, and each new slot has its sample.
- **Verification.** The `verify:fit` arms that read the changed slots (the account drawer, Health Care's sheet, Tax → Details, Settings' Tax Assumptions tab, the Income page), on Windows, alone, with `-g` (`docs/landmines.md`, the fit gate's slot bullet).

### U6. The Caddie pre-walk on the changed screens

- **Goal.** A cold read of every surface whose words or state change.
- **Requirements.** R14 to R17, R23.
- **Dependencies.** U4, U5.
- **Files.** `docs/caddie/cold-read-log.md`; `e2e/caddie-walk.spec.ts`'s `SEED_EXTRAS` and walkers.
- **Approach.** Walk through `/caddie`:
  1. `seed:health`: the account drawer before and after a walker types a form; Health Care's sheet with the estimate line (the room or the over-cliff reading, whichever the yield leaves), then without it after the form; Tax → Details' Medicare note.
  2. `seed:date`: the Income page's narrowed question: its card title, the drawer's intro, its label and its help.
  3. Any seed on Settings → Tax Assumptions: the new row and the surtax row's list.
  4. `seed:surplus`: Cash Flows' notes with no stopgap line, and the Income drill's yield line in a year after required-withdrawal excess has built taxable money.
  5. One false-pass hunt over `health`'s Health Care page and `surplus`'s Cash Flows Income tax column for a calm-but-wrong reading.

  Each state is proven present in the bundle before any seat reads.
- **Test expectation.** None: a cold-read walk; the chaired card is the record.
- **Verification.** A chaired card is filed, and its findings are fixed or filed.

### U7. The docs and the register

- **Goal.** Every doc that says how taxable money is taxed says the yield and the shrinking basis are in, and every leftover has a home.
- **Requirements.** R21, R22.
- **Dependencies.** U2 to U6.
- **Files.**
  - `docs/architecture.md`: §7.1 bullets for the basis's frame, the yield's parts and reads, the floor's P rule and k; §7.2's MAGI definitions with tax-free interest; §8's table entry and its yearly tripwire.
  - `docs/product.md`: §4's scope line moves the yield IN.
  - `docs/glossary.md`: entries for the yield and the estimate.
  - `docs/roadmap.md`: a You-Are-Here row.
  - `docs/plans/5-workbench-plan.md`: KTD32 and U23 amended to the built state; U19 and U22 unblocked.
  - `docs/plans/rightcapital-map.md`: the gap the yield closes; a gap 10 bullet.
  - `docs/backlog.md`:
    - close the yield entry and the basis entry, with where each leftover went;
    - the investment-income entry: its ask narrowed (a dated bullet), and the money picture's line premise answered;
    - the per-account-mix entry: R22's measured cliff cost;
    - the frozen-mix entry: the held line ships as its stopgap;
    - new entries: other states' tax-free bond interest (NC and PA), the anchor's later-year skeleton, and each R21 residual not already homed.
  - `docs/landmines.md`: the floor's provisional-only argument; the three reads of tax-free interest; `magiLandscape`'s readers that once took the Medicare income as AGI; the presence-keyed profile and the cross-builder test.
  - `docs/backlog.md` also gains an entry for the saved recommendation's fingerprint moving at every table re-verify (System-Wide Impact).
- **Test expectation.** None: documents only.
- **Verification.** `pnpm verify:doc-stats` exits 0 after `pnpm doc:reanchor` has re-anchored moved citations once.

### U8. The whole-file review and /distill

- **Goal.** A whole-file review with an adversary over every changed file, every finding checked against the code before it is fixed, then the build's lessons distilled.
- **Requirements.** The whole Product Contract.
- **Dependencies.** U2 to U7.
- **Files.** Whatever the review's fixes touch; `docs/insights/`.
- **Approach.** `ultramode-code-review` over U2 to U7's commits, with at least one adversary on the gross-up's new branches and one on the saved form's round trip; fixes in their own commit; then `/distill`.
- **Test expectation.** None of its own: each fix carries the test that proves it.
- **Verification.** Every finding is fixed with its test or filed with its reason, and the distilled lessons are written.

---

## Verification Contract

| When | Check |
|---|---|
| Every commit | `pnpm typecheck`, `pnpm lint`, and the unit's test files (`pnpm vitest run <files>`) |
| A commit touching `src/engine`, `src/intake/intakeMap.ts` or the profile producer (U2, U3, U4) | `pnpm engine:identity` against its parent, alone on a quiet tree, with edits finished before it starts; its first line goes in the commit message, and its MOVED list is read against the unit's prediction (KTD15) |
| U2 and U4 | the crown re-read with `niitSolve.ts` on the committed tree (KTD16) |
| U3 | the table's tripwire test |
| A saved shape (U3) | the codec's round-trip and refusal tests; the schema pins |
| A copy slot added or removed (U4, U5) | its `SLOT_RENDER` sample in `copyGuard.test.ts` |
| A changed slot's text or a changed page state (U4, U5) | the `verify:fit` arms that read it, on Windows, alone, with `-g` |
| Any commit that adds tests or edits a cited file | the test count in README and the roadmap, `pnpm doc:reanchor`, then `pnpm verify:doc-stats`, before the push |
| After each push | CI's four jobs, read by the full sha |

---

## Definition of Done

- Each unit from U2 to U5 was opened with `/brief <its topic>`.
- Commit A landed, was identity-checked and had its crown re-read before U3's first edit.
- Each engine commit's MOVED list was read against its prediction with no unexplained key.
- AE1 to AE15 each hold in a named test, and both hand fixtures are worked from the forms in nominal dollars.
- The zero-taxable branch was tested before any yield case, and every new field was tested on every branch it joins (I = 0 first, no state priced).
- k was re-derived in the comment and probed by the sweep and the slope arm.
- The crown was read at HEAD, after A and after B, and each read is recorded.
- R20's residuals and R22's cliff cost are measured and recorded, rosy and gloomy apart.
- The Cash Flows stopgap line (`workbenchYieldAllYears`) left in commit B (U4).
- U6's card is filed, and the whole-file review ran with an adversary.
- Every new or changed string is quoted verbatim, and every removed one named, in this plan's "U5's new words" bullet and in the close's "For Briggsy" line, with R22's figures and the Winner card question (Key Decisions).
- The yield and basis entries are closed, and every R21 residual has its register home.
- No code from an abandoned approach is left in the diff.

