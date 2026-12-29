/**
 * SOLVER_CODE_VERSION — the solver's ranking-logic version stamp (U15 §S0.5; the runway
 * ratification's hard requirement).
 *
 * WHY IT EXISTS: a saved recommendation (U17) persists the WINNER + the retained runner-up
 * scored under a SPECIFIC version of the ranking code. When that recommendation is re-opened,
 * the solver code may have moved (a new objective statistic, a re-calibrated shrinkage, a
 * widened candidate grid) — and a ranking silently produced under an OLD code stamp, presented
 * as current advice, is the calm-but-wrong sin. This stamp rides the solve payload (S5) so U17
 * can detect "minted under an older solver" and RE-RUN rather than trust blind.
 *
 * BUMP DISCIPLINE (the whole point): increment this on ANY change that can move a candidate
 * ranking or the selection —
 *   - the objective statistic (objective.ts / evaluate.ts's Tier-2 read),
 *   - the shrinkage / deterministic-selection math (select.ts),
 *   - the deterministic tie-break (candidateTieBreak),
 *   - the candidate enumerator's grid or the RMD-first legality filter (candidates.ts),
 *   - the shared apply seam (applyCandidate),
 *   - a SCORED overlay's pricing (a change that moves a ranked figure),
 *   - anything else of ours the solve request is built from (`src/intake/solveDispatch.ts`): the market's odds, Social
 *     Security's formulas, the search's settings, the fingerprint's own format. A kept recommendation whose fingerprint moved
 *     with this version and every rulebook clock still says "Your numbers have changed", which would then be false.
 * A pure refactor that provably cannot move any ranked figure does NOT bump it. When in doubt,
 * BUMP — an over-cautious re-run is honest; a stale ranking read as current is not.
 *
 * U17 owns the persistence + the re-entry staleness compare; U15 only MINTS this and EMITS it
 * on the payload (S5). It is a monotone integer, never a float / sentinel (the shape test pins
 * that).
 *
 * U17's COMPARE IS `!==`, NOT `<` (shipped at U17·S3 — a dated correction of this file's own
 * earlier prediction, swept here so the comment cannot become a false description of live code:
 * insight 087). `store/savedRecommendation.ts` refuses to re-present a saved recommendation whose
 * `solverCodeVersion` differs from this constant IN EITHER DIRECTION. A record from an OLDER
 * build is the obvious case; a record from a NEWER build — a vault written by a later build and
 * opened by this one, which the backup-restore and multi-device paths make real — is EQUALLY
 * un-re-presentable, because THIS build's ranking code cannot reproduce that build's ranking. A
 * `<` would silently bless it. Fail closed both ways.
 */
/*
 * VERSION 2 (2026-08-03) — the displayed baseline and `noChange` were re-anchored from the
 * CONVENTIONAL arm onto the HOUSEHOLD'S OWN entered strategy (`solve.ts` step (6), `select.ts`'s
 * `isNoChange`). The candidate RANKING did not move — the shrinkage prior and the incumbent
 * tie-break still anchor on the conventional arm — but `noChange` is PERSISTED on
 * `SavedRecommendationV3`, and a v1 record's `noChange` was computed against a different question
 * ("is the winner the conventional default?") than a v2 record's ("is the winner what you already
 * run?"). Re-presenting a v1 flag under v2 copy would say "you're already on one of the strongest
 * paths" on exactly the households this change exists to stop lying to. Bumped under this file's
 * own when-in-doubt rule: an over-cautious re-run is honest; a stale flag read as current is not.
 */
/*
 * VERSION 3 (2026-08-03) — the injected user baseline now carries the household's OWN ROTH
 * CONVERSION, not just their withdrawal order. v2 re-anchored the displayed arm onto the household's
 * entered strategy but `enumerateCandidates` had no field in which a conversion could be expressed,
 * so the arm was minted `conversion: null` and `applyCandidate` stripped the base's schedule — the
 * plan labelled "your plan today" was theirs with their conversion deleted. This one DOES move the
 * ranking (unlike v2): the roster gains a candidate the rail-anchored grid never contained, that
 * candidate can be crowned, `solverCandidateId` for the baseline arm is no longer always `:0`, and
 * `sameDecumulationPlan` — hence the persisted `noChange` — now compares a conversion that used to be
 * unconditionally absent. Every saved record therefore re-runs. Bumped on the enumerator clause of
 * the discipline above, not the when-in-doubt clause.
 */
/*
 * VERSION 4 (2026-09-25) — a SCORED overlay's pricing moved, twice in two days: the §86 Social
 * Security thresholds deflate per sim year (`be0e1e76`, 2026-09-24 — which should have bumped this
 * and did not; this bump covers it), and on 2026-09-25 the NC standard deduction deflates per sim
 * year, the OBBBA senior bonus deflates AND phases out per person (IRS Schedule 1-A), and the HSA
 * catch-up erodes on the runway. Every one moves the tax the ranked arms pay, so a v3 record's
 * ranking was scored under pricing this build no longer runs. Bumped on the SCORED-overlay clause.
 *
 * VERSION 5 (2026-09-26) — the top IRMAA tier's line is INCLUSIVE by statute ("at least $500,000",
 * 42 U.S.C. §1395r(i)(3)(C)(i)(III); 150 % joint): a MAGI exactly ON $750,000 MFJ / $500,000 single
 * now bills the 85 % tier (the SCORED-overlay clause — healthOverlay.irmaaTierApplies), and the
 * candidate grid's top IRMAA anchor moved one whole dollar under that line (the enumerator clause —
 * candidates.ts via magiLandscape.nextIrmaaStepLine). A v4 record's top-step arm was scored at a
 * bill the law does not charge.
 *
 * VERSION 6 (2026-09-26) — the IRMAA PRICE FRAME: every line is compared AS the law compares it,
 * nominal MAGI(Y − 2) against nominal line(Y), in the MAGI year's real dollars
 * (healthOverlay.irmaaScheduleAsCompared — §1395r(i)(4)(B)(i) + (i)(5)). From bill year 2028 every line
 * sits about one year of CPI above the pinned 2026 figure, so a SCORED overlay's pricing moved (fewer
 * surcharges billed) and the enumerator's IRMAA anchors moved up (the bracket-fill and solver rails).
 *
 * VERSION 7 (2026-09-27) — the price frame's GROWTH base: tiers 1–4's lines carry CPI from their
 * August-2025 base, one year BEFORE the index anchor, and v6 read that growth as a quotient of two
 * clamped index LEVELS — index(2025) = index(2026) = 1 — so the August-2025 → August-2026 step was lost
 * and every tiers-1–4 line from bill 2027 sat one CPI year low (insight 138). The growth now rides
 * `priceIndex.cpiGrowth` (unclamped, the same Trustees path). A SCORED overlay's pricing moved (fewer
 * surcharges billed — e.g. the 2028 tier-1 MFJ line $224,000 → $232,000) and the enumerator's
 * tiers-1–4 IRMAA anchors moved up with their lines; the top tier's anchors did not move (its base,
 * August 2026, IS the anchor).
 *
 * VERSION 8 (2026-09-28) — the enumerator's IRMAA anchors read EVERY billed year of the conversion
 * window, each in its OWN committed frame, not year 0's lines and income alone (candidates.ts
 * `IrmaaAnchorContext`; solveAnchor.ts `committedIncomeForYear`; council wf_71f675da-8cf; the register's
 * Tier 1 *The solver's IRMAA conversion anchors sit one dollar under the line only in YEAR 0…*). A
 * candidate repeats one amount every window year while each year's lines move AND its committed income
 * moves — Social Security arrives at each claim age — so a year-0 anchor crossed its own tier in later
 * billed years (on `retired`, every tier from 2027, when the first claim adds 85 % of $30,000 to MAGI).
 * The grid gains, per tier, a window point that adds no crossing in any billed year beside the kept
 * first-billed-year point (whose rail now names its `firstCrossingMagiYear`), and a household first
 * enrolled mid-window — whose year-0 bill met no one at 65 — now gets IRMAA anchors at all. The
 * enumerator clause: new candidates can be crowned. Ranking logic only — no pricer moved, so no
 * `ENGINE_PRICING_LEDGER` row (pricingVersion.test pins the split).
 *
 * VERSION 9 (2026-10-03) — the enumerator's ACA-cliff and bracket-edge anchors read EVERY conversion-window
 * year in its OWN committed frame too (candidates.ts `WindowAnchorContext` + the one window walk all three
 * rails share, `railAcrossWindow`; solveAnchor.ts; the register's Tier 1 *The solver's ACA-cliff and
 * bracket-edge anchors sit under their rail only in YEAR 0's committed frame…*). The OBBBA senior bonus
 * ends after 2028 (the deduction stack shrinks) and Social Security arrives at each claim age, so a year-0
 * anchor crossed its own edge in later window years — on `retired`, every edge's first-year point from
 * 2027 (the 100,800 edge: $148,300 first-year, $90,400 holding). Per edge the grid keeps the first-year
 * point (its rail naming its `firstCrossingYear`) and gains the window point; the ACA cliff is judged only
 * in the years the engine prices ACA under it (that year's premium + a living pre-65 member). Rosters
 * grew 858 → 1,142 over the 15 solvable dev seeds (`retired` 69 → 93, `healthnc` 73 → 97). Ranking
 * logic only — no pricer moved, so no `ENGINE_PRICING_LEDGER` row (pricingVersion.test pins the split).
 *
 * VERSION 10 (2026-10-05) — the pay-less-tax Tier-2 statistic moved from mean lifetime INCOME tax to mean
 * lifetime ALL-IN cost (income tax + the net ACA premium + Medicare: base Part B + IRMAA + the Part D /
 * Medigap / MA extras), per Briggsy's 2026-10-05 "All-in cost" ruling — the objective-statistic clause
 * above. One field across all five read sites (`evaluate.tier2`, `objective.goalHeadlineStatistic`,
 * `objectiveHeadline.headlineStatisticFromDistribution`, `select.goalPerPathA`,
 * `gradeCalibration.pairedDecisionDiffs`), each composing the per-path sum through
 * `objectiveHeadline.lifetimeAllInCostPerPath` (the register's Tier 0 *Pay-less-tax ranks on income tax
 * alone…*; build spec `pay-less-tax-all-in-build-spec.md`). Ranking logic only — no pricer moved, so no
 * `ENGINE_PRICING_LEDGER` row (pricingVersion.test pins the split). The stamp is global, so leave-more
 * records re-stale too: an over-re-run, accepted under the when-in-doubt rule. Also covered here: Phase A's
 * finiteness seam (`simulate.ts`, a non-finite premium or Medicare total routes the candidate infeasible)
 * could in principle mark a previously scored candidate infeasible; it is unreachable in practice (the
 * premium sits inside the gross withdrawal, so an overflow trips the terminal check first) and landed one
 * commit before this bump.
 *
 * VERSION 11 (2026-10-09) — a SCORED pricing change on the spend side: a BUDGETLESS couple's
 * household-entered out-of-pocket medical M now rides `SimulationParams.survivorOopMedicalReal` and is
 * held whole in the survivor years (`simulate.budgetlessSurvivorSpending`: m + r·(S − m), m = min(M, S),
 * where the flat path spent r·S — the 2026-10-08 council's DISCLOSED CONSERVATIVE LEAN, wf_7eb3303c-7f3,
 * insight 055). Every candidate's survivor-year spend rises by m·(1 − r), so Tier 1 (survival) is
 * scored on a different spend; ship gate 1 (wf_d98e02fb-08c) measured the crown and runner-up unmoved on
 * `health` / `healthnc` / `healthgap` at 4k and 16k on both seeds, but a v10 record was still ranked
 * under spend this build no longer funds. The SCORED-overlay clause; `ENGINE_PRICING_LEDGER` v11 (the new
 * `spending` family) records the same version. Budgeted, single and OOP-blank (or M = 0) households are
 * unmoved, and r = 1 ones up to one ulp when M carries cents; the stamp is global, so their records
 * re-stale too (the when-in-doubt over-re-run).
 *
 * VERSION 12 (2026-10-27) — a change that can move a ranked figure, under this file's head rule ("ANY
 * change that can move a candidate ranking"): the survivor benefit's RIB-LIM now applies AFTER the
 * survivor's age reduction, and every amount in it reads ONE PIA floored to the dime
 * (`socialSecurityBenefit.survivorBenefitAnnual`; POMS RS 00615.320 A.3, the RS 00615.322 D worksheet,
 * Social Security Act §215(a); the register's CLOSED Tier 0 *The widow(er) benefit is capped before the
 * survivor's age reduction…*). On a path where a spouse who claimed before FRA dies and leaves the other
 * under survivor-FRA, the widow(er) benefit rises; where it is the benefit paid (a survivor year pays the
 * larger of it and the survivor's own), Tier 1 survival and every Tier 2 statistic are scored on more
 * income than a v11 record saw. The dime floor moves the other way, on a PIA with odd cents: by at most a
 * dime a month for an early claimer at or past survivor-FRA, and by up to two dimes a month for a deceased
 * with delayed credits, at any survivor start age (the credits carry the raw PIA's sub-dime excess past a
 * dime: $1,000.49 claimed at 70 paid $1,240.60, the law $1,240.40).
 * A death is drawn no earlier than the year after max(current age, 65), so a same-age couple under 66
 * reaches the reorder only through a death at 66; an age-gapped couple whose older spouse claimed early
 * reaches it on more. No pricer moved — Social Security income is no `PricingFamily` — so
 * `ENGINE_PRICING_LEDGER` appends no row (pricingVersion.test pins the split; the register's
 * ledger-cannot-name entry carries the change). The stamp is global, so every record re-stales (the
 * when-in-doubt over-re-run).
 *
 * VERSION 13 (2026-11-27) — the Act 5 plan's U12, slice 2: an inherited IRA's withdrawal (what the year books and
 * paces) is committed income in every frame the anchors read (`solveAnchor.committedIncomeForYear`: year 0's asked
 * figures, then the steady path's later rows) and in the engine's bracket-fill rails (`CommittedYearIncome`'s
 * `inheritedDistribution`, read by `magiLandscape.ordinaryAtFill` and the ACA-cliff closed form). A household
 * holding one gets a different conversion roster and, under bracket-fill, a different fill. Ranking logic only: no
 * pricer moved and no saved plan can hold an inherited IRA before U13, so `ENGINE_PRICING_LEDGER` appends no row
 * (pricingVersion.test pins the split). The stamp is global, so every record re-stales (the when-in-doubt
 * over-re-run; no real save exists).
 *
 * VERSION 14 (2026-11-28) — gap 5's U9: a home sale's federally taxed slice is a committed long-term gain in every
 * frame the anchors read (`solveAnchor.committedIncomeForYear`, through `simulate.homeSaleCommittedGainAllLiving`:
 * everyone living, 0 in a year with none) and in the engine's bracket-fill rails (`CommittedYearIncome`'s
 * `committedGain`, read by `magiLandscape`'s two MAGIs, §86's provisional, the deduction's MAGI and the ACA-cliff
 * closed form, never the ordinary income the bracket edge compares). A household selling a home gets a different
 * conversion roster and, under bracket-fill, a different fill. Ranking logic for a run with a sale only: a run without
 * one prices byte for byte and no saved plan can hold a sale's figures before U10, so `ENGINE_PRICING_LEDGER` appends
 * no row (pricingVersion.test pins the split). The stamp is global, so every record re-stales (the when-in-doubt
 * over-re-run; no real save exists).
 *
 * VERSION 15 (2026-11-29) — the surtax build's U3 (`docs/plans/features/niit-surtax-build-spec.md`, KTD8): the 3.8%
 * net-investment-income tax is charged inside every federal tax figure (`taxCore.netInvestmentIncomeTax`, through the
 * required investment-income argument of `ordinaryPlusCapitalGainsTax`, at both pricing sites). A SCORED pricing
 * change: a conversion or IRA draw that lifts MAGI past the line pays 3.8 cents more per dollar wherever the MAGI side
 * is the smaller one, and every taxable draw's gain over the line pays it too, so candidates' lifetime tax, bequest and
 * survival move. It appends `ENGINE_PRICING_LEDGER` row v13 recording this same version (pricingVersion.test pins the
 * pair). The stamp is global, so every record re-stales (no real save exists).
 *
 * VERSION 16 (2026-12-02) — the yearly yield build's commit A (`docs/plans/features/yearly-yield-build-spec.md`, KTD1,
 * KTD2): the taxable cost basis is divided by the price step into the next year at each funded year's end, tax on, from
 * the later of the build year and the price index's anchor (`priceIndex.framePriceStep`). A SCORED pricing change: every
 * taxable draw after year 0 realizes more gain, so candidates' lifetime tax, bequest and survival move. It appends
 * `ENGINE_PRICING_LEDGER` row v14 recording this same version (pricingVersion.test pins the pair). The stamp is global,
 * so every record re-stales (no real save exists).
 *
 * VERSION 17 (2026-12-02) — the yearly yield build's commit B (`docs/plans/features/yearly-yield-build-spec.md`, KTD6 to
 * KTD10): a taxable account's yearly interest and dividends are charged in every year whose opening taxable balance is
 * above $0 (ordinary income, the long-term stack, the 3.8% surtax, §86, both health incomes, a priced state's own
 * channel), credited to the basis at the year's top, and committed in the bracket-fill rails and the solver's anchor
 * frames (year 0's yield as a skeleton on every window frame). A SCORED pricing change: every candidate that keeps taxable
 * money pays the yield's tax each year, so lifetime tax, bequest and survival move, and the anchored conversion amounts
 * stop that many dollars short of each line. It appends `ENGINE_PRICING_LEDGER` row v15 recording this same version
 * (pricingVersion.test pins the pair). The stamp is global, so every record re-stales (no real save exists).
 *
 * VERSION 18 (2026-12-02) — the conversion-near-tie demotion also reads the best-ranked scored candidate that converts
 * nothing (council wf_61a00a4d-cc4, the U4 crown re-read): where the winner and the runner-up both convert, on the
 * survival axis, `gradeOnFamily` applies the same 10× SE test against that candidate (`select.bestNoConversionIndex`,
 * read off the shipped `rankedIndices`), evaluated on the same B-family member seeds. Demote-only: the crown, the
 * runner-up, `rankedIds`, the multiple and the tie tolerance do not move, and a grade whose runner-up already converts
 * nothing is byte-identical. `health`'s "A confident lean" rested on its converting runner-up's exact tie for second
 * with a plan that converts nothing; against that plan the test reads a close call. A persisted grade can move, so a
 * solver-17 record would re-present a grade this build no longer gives (the when-in-doubt clause). Grade logic only:
 * no pricer moved, so `ENGINE_PRICING_LEDGER` appends no row (pricingVersion.test pins the split). The stamp is global,
 * so every record re-stales (no real save exists).
 *
 * NO BUMP (2026-12-03) — the payload names the plan that converts nothing the demotion read
 * (`SolveRecommendation.noConversionComparator`, council wf_be96737b-9a7), so the grade's hinge line can say which plan
 * (on `health` a different order from the winner, not the winner minus its conversion). It is ADD-ONLY and read-only: the
 * grade stage reports which plan it read (`GradeSolveOutcome.noConversionRead`) with the same calls, the same family and
 * the same decision, and `noConversionComparatorFor` reads ranks off the shipped `rankedIndices`, so no figure, rank,
 * crown, runner-up or grade moves. It is NEVER SAVED: the saved record is an explicit projection of named payload fields
 * (`savedRecommendationMint.ts`), so a solver-18 record re-presents exactly what this build gives. The stamp guards a
 * ranking a saved record could re-present stale; nothing here can make one stale.
 *
 * VERSION 19 (2026-12-03) — gap 6's U3 (`docs/plans/features/fill-to-a-line-build-spec.md`, KTD2, KTD8): the household's
 * Roth plan can fill to a LINE (`RothConversionLinePlan`), and that plan rides the roster as the user-baseline candidate,
 * so it can be ranked, crowned and minted. The enumerator and selection clauses: the candidate id's third field is a line
 * token for a line plan (`baseline:<policy>:line=<line>`, `candidates.candidateConversionToken`; a `:0` would read as
 * the no-conversion baseline), `sameDecumulationPlan` (hence the persisted `noChange`) and `candidateTieBreak` compare
 * the plan's kind and line (a line plan sorts after every amount of its policy), the mint's trend clause reads a line
 * plan as converting, the withheld levers carry the line, and ranking stability perturbs only an amount plan. The grid
 * is unchanged and no saved plan can hold a line before schema 13 (U4); for a roster with no line plan every id, order
 * and figure is as before. No pricer moved, so `ENGINE_PRICING_LEDGER` appends no row (pricingVersion.test pins the
 * split). The stamp is global, so every record re-stales (no real save exists).
 *
 * VERSION 20 (2026-12-04) — gap 6's U12 (`docs/plans/features/fill-to-a-line-build-spec.md`; the register's *The
 * marketplace limit is the 2025 poverty guidelines held flat in 2026 dollars…*): the poverty guidelines and the reverted
 * contribution table are read for each year's own coverage year (coverage 2027 reads the 2026 guidelines and Rev. Proc.
 * 2026-26; each guideline row deflated by its coverage year's price level; the newest row held flat in real dollars past
 * it), and the ACA solve's cliff compare is raw. A SCORED pricing change: every candidate with a marketplace year from
 * 2027 on pays a different premium, and the marketplace anchor (`solveAnchor.deriveConversionAnchor`, now one limit per
 * priced year, `WindowAnchorContext.acaCliffMagiByPricedYear`) fills each year to its own limit, so the roster's anchored
 * amounts move. It appends `ENGINE_PRICING_LEDGER` row v16 recording this same version (pricingVersion.test pins the
 * pair). The stamp is global, so every record re-stales (no real save exists).
 *
 * VERSION 21 (2026-12-04) — gap 6's U5 step (2) (`docs/plans/features/fill-to-a-line-build-spec.md`, U5's as-ruled
 * note; the register's *The Medicare surcharge lines are compounded from the rounded 2026 line…*): every Medicare
 * surcharge line after bill 2026 is the statute's own amount indexed by the realized CPI-U and rounded after
 * (`healthOverlay.irmaaStatuteSingleLine`), never the rounded 2026 line compounded, so lines move $1,000 where rounding
 * carried (bill 2027's tier 3 to CMS's printed $177,000; 43 bill-year cells to 2082, both ways). A SCORED pricing
 * change: every bill, Medicare rail and anchor that reads a moved line re-prices or re-aims, so the roster's figures and
 * anchored amounts move. It appends `ENGINE_PRICING_LEDGER` row v17 recording this same version (pricingVersion.test
 * pins the pair). The stamp is global, so every record re-stales (no real save exists).
 *
 * VERSION 22 (2026-12-04) — gap 6's U5 step (4) (`docs/plans/features/fill-to-a-line-build-spec.md`, U5's as-ruled
 * note; council wf_db3f07a5-428; the register's *The solver fills Roth conversions to the exact forecast Medicare surcharge
 * line…*): THE PUBLISHED-LINE AIM. Every Medicare rail, anchor and line fill aims at the last safe dollar of the line
 * already printed when the year's conversion is made — bill Y + 1's for income year Y (`healthOverlay`'s
 * `publishedLines`, read by `magiLandscape.medicareTierAim` alone) — where it aimed at bill Y + 2's forecast line; every
 * bill and crossing still reads the line. `candidates.railAcrossWindow`'s first-year hold, window emission and
 * self-check read the aim (`overAimAt`), the open set and `firstCrossingMagiYear` stay on the line, and an `irmaa-step`
 * rail carries its `aim` beside its `threshold`; where committed income already sits between the aim and the line the
 * bracket-fill rail stops at the year's RMD, never $0 (`magiLandscape.irmaaStepFillHeadroom`, b9-15). A SCORED change: the Medicare anchors' amounts and every bracket-fill
 * draw that binds at a Medicare rail move. It appends `ENGINE_PRICING_LEDGER` row v18 recording this same version
 * (pricingVersion.test pins the pair). The stamp is global, so every record re-stales (no real save exists).
 *
 * VERSION 23 (2026-12-07) — the bracket-fill marketplace rail lands in the solve's own sum (the register's *The
 * bracket-fill order's marketplace-limit rail fills income exactly ON the limit…*, b9-cloud-21). The rail's closed form
 * put a year's marketplace income ON the limit in its own sum, the solve re-added the parts in another order and could
 * land one float step over, and the raw compare then charged the year's whole premium (a bracket-fill candidate scored
 * worse than it is; a marketplace-limit line plan converting $0). `magiLandscape.acaCliffFillLanded` now judges the fill
 * through the solve's own producers (`taxOverlay`'s `portfolioOrdinaryIncome` and `federalGain`, read by `acaMagi`) and
 * steps it down only where that sum reads over; and the marketplace anchor settles its whole dollar in its own sum
 * (`candidates.largestWholeDollarWithin`), where incomes typed to the cent made its floor re-sum over and the window walk
 * threw. A SCORED change for the households it reaches; `engine:identity` read every dev seed and plant byte-identical
 * (89 of 89), so no crown moved. It appends `ENGINE_PRICING_LEDGER` row v19 recording this same version.
 *
 * VERSION 24 (2026-12-07) — the same dust through a third door (U11 round 3's engine seat, b9-cloud-21): an inherited
 * IRA's general-account shortfall was the target less a RE-SUM of the allocation (`taxOverlay.inheritedSplit`), whose
 * float dust (about 2.9e-11) was drawn as last-source inherited income, so the rail's exact landing read over the
 * limit and the year paid its whole premium (a marketplace-limit line plan converted $0). It now reads the shortfall
 * from the balances the allocator caps at. `engine:identity` vs the session's base: MOVED 1 of 89 (`inherited`: nine
 * figures by at most 1.455e-11, none across a line). It appends `ENGINE_PRICING_LEDGER` row v20 recording this version.
 *
 * VERSION 25 (2026-12-07) — the solver's marketplace anchor is judged in the run's own sum (the register's Tier 1 *The
 * solver's marketplace anchor is judged in the rail module's order of addition…*, b9-cloud-22). The anchor settled its
 * whole dollar in `magiLandscape.acaMagiAtFill`, which added a home sale's gain after Social Security and folded a
 * yield's ordinary part into the ongoing income, where the solve adds the gain first and the yield's ordinary part
 * last; where limit − baseline was a whole dollar, the anchored candidate's run landed one float step over 2026's
 * $84,600 and paid its whole premium (24 of 3,000 households with a sale typed to the cent, 3 of 500 with a yield alone,
 * 5 of 3,000 with both, through the app's own calls). `acaMagiAtFill` is now the solve's sum (`portfolioOrdinaryIncome`, moved here from
 * `taxOverlay` and read by the solve, then the gain, then the benefit, through `healthOverlay.acaMagi`), the frame
 * carries the yield's ordinary part apart (`committedYieldOrdinary`), and the bracket-fill rail's landing judges
 * through the same function. The enumerator clause: an anchored amount moves by $1 for a household it reaches. Ranking
 * logic only: no pricer moved (every rail's arithmetic is the pre-split association, and the landing's sum is bit for
 * bit the one it computed), so `ENGINE_PRICING_LEDGER` appends no row (pricingVersion.test pins the split).
 *
 * VERSION 26 (2026-12-07) — the bracket-fill marketplace rail gives the RMD's own free fill where the RMD alone is over
 * the limit (the register's Tier 1 *The bracket-fill order's marketplace-limit rail gives a $0 draw ceiling when the RMD
 * alone is over the limit…*, b9-cloud-22; the Medicare rail's twin, fixed at 22). `magiLandscape.acaCliffFillHeadroom`
 * and `acaCliffFillLanded` returned $0 there, which as a pre-tax DRAW ceiling refused the RMD's own cash: the year's need
 * came from taxable savings at a gain (more tax; more Medicare income for a spouse billed on it) and then Roth, while the
 * RMD moved to taxable. They now return `c.rmd` (a fill up to it adds no income); a conversion's room reads it less the
 * RMD, floored at 0, so no line search moves. A SCORED pricing change for the households it reaches (a bracket-fill
 * candidate paid tax it did not owe); `engine:identity` names what moved. It appends `ENGINE_PRICING_LEDGER` row v21
 * recording this version.
 *
 * VERSION 27 (2026-12-07) — the bracket-fill rails count the gain the taxable draw after the fill realizes (the register's
 * Tier 1 *The bracket-fill order's Medicare rail lands over its own line…*, b9-cloud-24). The year's pre-tax draw ceiling
 * was sized on committed income alone, so the taxable draw that paid the rest of the need realized a gain that carried
 * the year past the very line the fill stopped at: a marketplace year lost its whole discount, a Medicare year paid the
 * step, the Social Security torpedo crossed a bracket edge. Where a settled year drew taxable money at a gain and lands
 * over a rail, `taxOverlay`'s `settleOnRails` now re-solves the ceiling on settled trials, each rail's line picked from
 * the RMD's trial; every other year keeps the closed form bit for bit. A SCORED pricing change (a bracket-fill candidate
 * paid a premium, a surcharge or tax its own rail was there to avoid); `engine:identity` names what moved. It appends
 * `ENGINE_PRICING_LEDGER` row v22 recording this version.
 *
 * VERSION 28 (2026-12-19): a year on the 100% poverty line pays the full premium (the register's *The ACA solve finds no
 * root at the 100 %-FPL line and returns a non-root silently…*). On the line no premium fits its own income, and the
 * solve returned the last guess of its search, which funded thousands less than it charged. Since 2026-12-18 a year with
 * pay has paid and funded the full premium there; now every year does (`healthOverlay.solveAcaFundedGross`). A SCORED
 * pricing change: a plan that steers income to the line was scored better than it is. No pick, runner-up or grade moved
 * on the four dev households whose searches reach it. It appends `ENGINE_PRICING_LEDGER` row v23 recording this version.
 * The same version holds the search for a household still working, which no saved record predates: its Roth years open at
 * the first stop and again once both are 65 (`solveAnchor.workingWindowsFor`), and its pick is the best plan for the goal
 * within a quarter of a point of the best odds, ranked unshrunk on the middle future's figure
 * (`constants/solver.workingTieTolerance`, `solve.ts`). A
 * retired household's roster and rule are what they were.
 *
 * VERSION 29 (2026-12-19): prices rise 2.41% a year to 2035, not 3.2% (`medicareCostTrend.cpiNearTermAvg`). A SCORED pricing
 * change: every candidate's taxes, Medicare bills and marketplace help are read against the one price path, and the rails
 * a fill stops at move with it. It appends `ENGINE_PRICING_LEDGER` row v24 recording this version.
 *
 * VERSION 30 (2026-12-19): marketplace premiums grow faster than prices, and the household's required share grows with them
 * (`marketplaceCostTrend`). A SCORED pricing change: a candidate that keeps the discount in a later year keeps a larger one,
 * and one that loses it pays a larger premium. It appends `ENGINE_PRICING_LEDGER` row v25 recording this version.
 *
 * VERSION 31 (2026-12-19): the drug plan, the supplement and out-of-pocket medical grow faster than prices
 * (`personalMedicalTrend`). A SCORED pricing change: every candidate's later years cost more, so what is left and the odds
 * move. It appends `ENGINE_PRICING_LEDGER` row v26 recording this version.
 *
 * VERSION 32 (2026-12-19): the brackets, the standard deduction, its age-65 addition and the capital-gains lines lose 0.28%
 * of their real value a year (`chainedIndexGap`). A SCORED pricing change: every candidate pays a little more tax in later
 * years, and the bracket tops a fill or a conversion aims at move. It appends `ENGINE_PRICING_LEDGER` row v27 recording
 * this version.
 *
 * VERSION 33 (2026-12-23): a couple's pre-tax draw comes from each person's required withdrawal first, so what leaves
 * pre-tax is what the year taxes (`taxOverlay.splitPerPersonPretax`). A SCORED pricing change for a couple who both hold
 * pre-tax money: a candidate moved untaxed dollars to the brokerage account in a year where one person's share of the draw fell short of
 * their required withdrawal and the other's ran past theirs. It appends `ENGINE_PRICING_LEDGER` row v28 recording this version.
 *
 * VERSION 34 (2026-12-23): in a year nobody works, income above the year's spending pays that year's premiums and tax before
 * savings pay any (`TaxYearInputs.incomeAboveSpending`), but not the tax or premium a conversion adds that year,
 * where an open account can pay it. A SCORED pricing change: on a plan with such years every candidate
 * draws less in them, so what is left, the tax and the odds move. It appends `ENGINE_PRICING_LEDGER` row v29 recording
 * this version.
 *
 * VERSION 35 (2026-12-24): the printed 2027 figures, keyed by year (`federalTaxTablesByYear`, `workingYearsRowsByYear`,
 * `contributionLimitsByYear`). A SCORED pricing change: every year from 2027 reads the 2027 brackets, deduction and gains lines
 * (about 1% wider than 2026's, shrunk), so every candidate pays a little less tax and the bracket tops a fill or a conversion
 * aims at move. It appends `ENGINE_PRICING_LEDGER` row v30 recording this version.
 *
 * VERSION 36 (2026-12-24): a marketplace plan is priced by each person's age on January 1, not the age reached in the year
 * (`healthOverlay.marketplaceAge`). A SCORED pricing change: a retired plan with someone under 65 pays another premium in
 * those years, and the discount's benchmark moves with it. Another plan at full price rises with age on the same curve. It
 * appends `ENGINE_PRICING_LEDGER` row v31 recording this version.
 *
 * VERSION 37 (2026-12-24): a spousal part is cut by the age it starts, and the lower earner's delayed credits come off it
 * (`socialSecurityBenefit.householdBenefits`). A SCORED pricing change on a couple of that shape: every candidate's Social
 * Security moves, and with it the draws, the tax and the odds. It appends `ENGINE_PRICING_LEDGER` row v32 recording this version.
 *
 * VERSION 38 (2026-12-24): the savings held in cash earn one cash return with no swing, where they were grown and swung as
 * bonds (`methodology.cashRealReturn`). A SCORED pricing change: on a plan that holds cash, every candidate's later balances move. It appends
 * `ENGINE_PRICING_LEDGER` row v33 recording this version.
 *
 * VERSION 39 (2026-12-24): in North Carolina a past loss, giving straight from an IRA and the state's own itemized list lower
 * the state's tax (`stateTax.stateIncomeTax`). A SCORED pricing change on a plan that holds one of them: a year's state tax
 * falls, and with it what a conversion or a pre-tax dollar costs there. It appends `ENGINE_PRICING_LEDGER` row v34 recording
 * this version.
 *
 * VERSION 40 (2026-12-24): a plan's first year is split at a 65th birthday where B9 holds what the months before it cost
 * (`OverlayParams.medicareMidFirstYear`). A SCORED pricing change: on such a plan every candidate pays another premium that year, and
 * the marketplace limit applies to a first-year conversion. It appends `ENGINE_PRICING_LEDGER` row v35 recording this version.
 *
 * VERSION 41 (2026-12-24): a spousal check held back in December never takes the first year alone below zero
 * (`earningsTest.earningsTestSchedule`). A SCORED pricing change on a couple of that shape: a future that reaches such a year
 * draws less in it where pay falls short of what the year costs, and can pay more for marketplace cover where someone under 65
 * buys it. It appends `ENGINE_PRICING_LEDGER` row v36 recording this version.
 *
 * VERSION 42 (2026-12-24): Medicare's surcharge reads a working year's pay less the pre-tax deposits and before-tax premiums
 * that year's tax already leaves out (`simulate.medicareIncomeOverride`). A SCORED pricing change on a plan with someone still
 * working: a candidate's first Medicare bills can fall a step, and the draws, the tax and the odds with them. It appends
 * `ENGINE_PRICING_LEDGER` row v37 recording this version.
 *
 * VERSION 43 (2026-12-28): a loan whose early payoff falls in a home sale's year is paid from that sale's money, in intake
 * (`salePaidLoans`, `src/intake/saleCosts.ts`), after that year's own payments, where the run drew it from savings before the money came. A SCORED change on a
 * plan that holds such a pair, for every candidate alike: the sale's year draws less, so its tax falls. No family names a
 * loan, so no `ENGINE_PRICING_LEDGER` row records it (`pricingVersion.ts`' list of such changes).
 *
 * VERSION 44 (deaths before 65): a death can fall before 65, and a future where one does prices its own cover before Medicare
 * (`longevity.sampleDeathYearOffset`, `OverlayParams.coverByFuture`). A SCORED pricing change on a plan with someone under 65: every
 * candidate's futures end at other years. One with someone of 65 or older at work moves too: that pay leaves Medicare's income at a
 * death, and a budget's years start there. It appends `ENGINE_PRICING_LEDGER` row v38 recording this version.
 */
export const SOLVER_CODE_VERSION = 44
