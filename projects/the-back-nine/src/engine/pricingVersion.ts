/**
 * ENGINE_PRICING_VERSION + ENGINE_PRICING_LEDGER — the verdict-side record of the engine's OWN
 * pricing changes (the engine-domain council, 2026-09-27, wf_bc99b1b1-f34, 8/10).
 *
 * WHY THIS EXISTS: every staleness clock (`src/store/staleness.ts`) diffs a CONSTANTS vintage
 * stamp. A change to how the ENGINE CODE prices something — a deflation per sim year, a price
 * frame, a line made inclusive — moves what a saved household's verdict, band and date recompute
 * to with every stamp equal, so the recompute arrived with no note (the U13 honesty spine: never
 * silently changed). `SOLVER_CODE_VERSION` re-stales a saved RECOMMENDATION; nothing covered the
 * spine answer. This ledger is that record: one row per engine-code change that moves a household's
 * recompute, with the exposure FAMILIES it reaches and the day it shipped.
 *
 * THE ENGINE NEVER READS IT. It is a pure code-side record: no clock, no draw, no run input — a
 * saved plan is always recomputed under the CURRENT code (the U13 rejection of a vintage-injection
 * seam stands). Its one reader is `deriveStaleness`'s `pricing` block, which compares each row's
 * ship day with the vault's own `savedAt` (persisted since 2026-07-09 — the first row's own ship day,
 * so a vault with no `savedAt` predates EVERY row, and a 2026-07-09 save is that row's ambiguous day)
 * — so no new persisted field is needed for the disclosure to ride WITH the recompute.
 *
 * THE BACKFILL (rows 1–9) was audited against git history 2026-09-27: every commit from 2026-07-09
 * that moves a saved household's recompute with no vintage stamp moving. Two such commits are NOT
 * rows because no family here can name them — the date-route band following the full-lifestyle track
 * (8d4d4e58, 2026-07-30) and the verdict's spending-room figure moving from a proxy to the spend solve
 * (6e4c065d, 2026-09-26): the register's *The engine-pricing ledger cannot name a date-route or
 * spending-figure change…* carries them. A third joined them on 2026-10-27: the survivor benefit's
 * RIB-LIM order (Social Security income, which no family names). It bumped `SOLVER_CODE_VERSION` to 12
 * all the same — a change no family can name is still scored when it can move a ranked figure.
 * (Since row 32, `socialSecurity` is a family. A fourth, 2026-12-15: a spending rule's reading counts the years after a run-out
 * at what they paid; the register's same entry has it. A fifth, 2026-12-28: a loan paid off in a home sale's year is paid from
 * the sale, solver 43; no family names a loan. A sixth, 2027-01: a loan whose early payoff a future's money could not make is still
 * owed in the years after a run-out. It moves no odds, date or ranking, so it bumps no solver number.)
 * Row 10 (the IRMAA growth base) shipped in `252b88da` — its own commit, so its `commits` field could
 * only carry a placeholder. Row 11 (the budgetless survivor-medical lean) likewise ships in its own
 * commit and carries a placeholder; its `shippedOn` must be that commit's local date. Row 12 (the
 * working-year tax floor) is the first row with a ROW-LEVEL `reach` qualifier (`'working-years'`): its
 * families are the shipped "your taxes" / "your state tax", but only a date-route household whose run
 * can reach a §7-clamped working year with outside income and a portfolio channel hears them — a
 * retired household's taxes did not move (the reader combines the reach read with each family's read,
 * `'unpriced'` beating `'unknown'` beating `'priced'`; rows 1–11 carry no reach and read as before).
 * Row 13 (the 3.8% surtax, the surtax build's U3) likewise ships in its own commit with a placeholder `commits` entry;
 * its `shippedOn` must be that commit's local date.
 * Rows 14 and 15 (the yearly yield build's two engine commits) likewise; row 15 is the first to declare `aca` (tax-free
 * interest moves the marketplace income with no tax move). Row 16 (gap 6's U12, the marketplace limit by coverage year)
 * likewise; it ships beside a constants vintage move (`fplGuidelineYear` 2025 → 2026, the newest guideline row), which
 * names the new figures, while this row names the engine's new method (the coverage-year keying, the deflation of a
 * row's nominal dollars, the newest row held flat in real dollars, the raw cliff compare).
 *
 * THE PARKED RESIDUALS (one-way doors the council parked, stated so no one reads the ledger as
 * total): (1) a save made AFTER a ship day by an OLD build (a stale PWA) reads as covered but was
 * figured by old code — a persisted `{ version, savedAt }` stamp would close it; (2) a
 * `reconfirm-input` row keys on the save day, so a pre-flip vault re-saved after the flip without its
 * spending being re-entered stops being asked — an affirmation-written marker would close it.
 *
 * APPEND-ONLY. A row is never edited or removed once shipped (a saved vault's disclosure depends on
 * it); a correction is a NEW row. `ENGINE_PRICING_VERSION` is the newest row's `version`.
 *
 * WHEN TO APPEND A ROW (the discipline, enforced by `pricingWitness.test.ts`): any change that can
 * move a figure a saved household's recompute shows — a tax, state-tax, Medicare, Marketplace or
 * contribution PRICER's output, or how a saved draft maps into run params — WITHOUT a constants
 * vintage stamp moving in the same change. (A constants change with a vintage bump is the vintage
 * clocks' job; do not double-disclose it here.) Declare EVERY family whose witness digest moved
 * (under-declaring reds; over-declaring is allowed but names a line that may not be true — declare
 * honestly). If the family is SCORED (it moves a ranked figure), bump `SOLVER_CODE_VERSION` in the
 * same change and record it on the row. Then re-pin the witness digest under the new version.
 *
 * `kind`:
 *  - `'reprice'` — the engine now prices a figure differently; the household is told the METHOD
 *    changed (never "the rules" — no law moved — and never a direction: a rosier and a harsher move
 *    read the same, the recompute itself carries the verdict).
 *  - `'reconfirm-input'` — what a household's OWN INPUT means changed (a premium the plan now prices
 *    itself used to belong inside typed spending), so the household is asked a conditional
 *    re-confirm instead.
 *
 * `sinceEpochDay` is the SHIP day (the commit's local calendar date, as an epoch-day — the same
 * date-level basis `savedAt` is minted on). A save made ON that day cannot be attributed to either
 * build, so the reader speaks it namelessly; a save strictly before it crossed the row.
 */
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'

/** The exposure family a pricing change reaches — each maps onto ONE existing producer's-output
 *  exposure read in `src/store/staleness.ts` (`PRICING_FAMILY_READS`, exhaustive by type).
 *  `spending` (row 11, 2026-10-08 council): how a saved household's own spend figure maps into the
 *  per-year spend the engine funds — today the budgetless survivor-medical lean, read through the
 *  engine's `survivorMedicalLeanMoves` (budgetless ∧ couple ∧ sampled ∧ M > 0 ∧ S > 0 ∧ r ≠ 1 —
 *  r = 1 is unmoved up to one ulp when M carries cents; r > 1, refused when committed but still
 *  priced if a vault carries it, moves the spend the other way).
 *  `socialSecurity` (row 32, the spousal part's start): what a run's people are paid in Social Security. It reaches any run
 *  with a benefit, so a row that moves fewer households says which by its `reach`.
 *  `cash` (row 33, the cash build): what the savings held in cash earn. Reaches a run that carries a cash share
 *  (`SimulationParams.cash`), a fund's own cash included. */
export type PricingFamily = 'tax' | 'stateTax' | 'medicare' | 'aca' | 'contributions' | 'spending' | 'socialSecurity' | 'cash' | 'lifespans'

/** A ROW-LEVEL qualifier narrowing WHICH households a row's families reach — each maps onto ONE
 *  producer's-output exposure read in `src/store/staleness.ts` (`PRICING_REACH_READS`, exhaustive by
 *  type). `'working-years'` (row v12, 2026-10-20): the change reaches only a run that can carry a
 *  §7-clamped working year with outside income and a portfolio income channel — the engine's own
 *  `dateSearch.workingYearTaxReach`, read through `intakeMap.workingYearTaxForRun`. Row 37 reads it too, for Medicare’s surcharge income:
 *  every date plan carries what a working year costs, so the read is `'priced'` wherever someone works. A qualifier, not a
 *  family: the noun it gates ("your taxes") is already shipped and true for every household it names
 *  (the 2026-10-20 plan's KTD8 — a new family would be a new phrase for the same noun).
 *  `'spousal-part'` (row 32, 2026-12-24): the change reaches only a couple whose spousal part turns on when it starts or on
 *  delayed credits (the engine's own `spousalPartTurnsOnStartOrCredits`, read through `intakeMap.spousalPartForRun`).
 *  `'state-deductions'` (row 34, 2026-12-24): the change reaches only a plan in a state whose base starts from federal income
 *  (North Carolina) that holds a counted past loss, giving straight from an IRA, or costs that could pass the state's
 *  standard deduction (the engine's own `stateDeductionsReach`, read through `intakeMap.stateDeductionsForRun`).
 *  `'first-year-65'` (row 35, 2026-12-24): only a plan that splits its first year at a 65th birthday
 *  (`intakeMap.firstYearSplitForRun`).
 *  `'carried-check'` (row 36, 2026-12-24): the change reaches only a couple where the one whose birth month is blank still
 *  works and is paid a spousal part a check late (the earnings test's own `carriedCheckCanMeetAFullYear`, read through
 *  `intakeMap.carriedCheckForRun`). */
export type PricingReach = 'working-years' | 'spousal-part' | 'state-deductions' | 'first-year-65' | 'carried-check'

export interface PricingLedgerRow {
  /** 1, 2, 3 … — strictly increasing, no gaps (shape-tested). */
  readonly version: number
  readonly kind: 'reprice' | 'reconfirm-input'
  /** Non-empty by type — a row that reaches no family discloses nothing and must not exist. */
  readonly families: readonly [PricingFamily, ...PricingFamily[]]
  /** For a `stateTax` row: the priced states whose profile the change reaches (a PA household
   *  is not told NC's standard deduction moved). Absent ⇔ the row declares no `stateTax`. */
  readonly states?: readonly string[]
  /** Gates EVERY family on the row (`states` included): a household whose reach read is `'unpriced'`
   *  hears nothing from this row, whatever its family reads say. ABSENT ⇔ the row reaches every
   *  household its families do — rows 1–11 (shape-tested: an absent reach reads exactly as before). */
  readonly reach?: PricingReach
  /** The ship day, ISO (the commit's local date). */
  readonly shippedOn: string
  readonly sinceEpochDay: number
  /** The `SOLVER_CODE_VERSION` that re-stales a saved recommendation for this change (the first
   *  version at or after it — `be0e1e76` shipped without a bump and v4 covered it). Non-decreasing
   *  across rows; the newest never exceeds the live constant. `null` = predates the solver (U15). */
  readonly solverCodeVersion: number | null
  /** The commit(s) that shipped it — the audit trail, never read. */
  readonly commits: readonly string[]
  /** What moved, for the next reader of this file — never rendered. Direction may be recorded
   *  HERE (a ledger comment), never in copy. */
  readonly what: string
}

const row = (r: Omit<PricingLedgerRow, 'sinceEpochDay'>): PricingLedgerRow => ({
  ...r,
  sinceEpochDay: epochDayFromIsoDate(r.shippedOn),
})

export const ENGINE_PRICING_LEDGER: readonly PricingLedgerRow[] = Object.freeze([
  row({
    version: 1,
    kind: 'reprice',
    families: ['tax'],
    shippedOn: '2026-07-09',
    solverCodeVersion: null,
    commits: ['9c9eb6ad'],
    what: 'The OBBBA senior bonus is priced only in calendar 2025–2028 (it had been credited in every sim year — a phantom ~$12k/yr MFJ deduction from 2029; harsher). Shipped the same day `savedAt` did (77ed4fa7), so a 2026-07-09 save is the ambiguous day.',
  }),
  row({
    version: 2,
    kind: 'reconfirm-input',
    families: ['medicare'],
    shippedOn: '2026-07-10',
    solverCodeVersion: null,
    commits: ['3454c224'],
    what: 'Medicare pricing: base Part B and its income surcharge moved OUT of typed spending — the plan prices them itself, so a vault whose spending still carries them double-counts (conservative). It also re-priced the population (an all-65+ household went from $0 Medicare to priced) — that half is named by the later Medicare rows.',
  }),
  row({
    version: 3,
    kind: 'reconfirm-input',
    families: ['medicare'],
    shippedOn: '2026-07-11',
    solverCodeVersion: null,
    commits: ['503213f4'],
    what: 'Medicare extras: Part D / Medigap / Medicare Advantage premiums moved OUT of typed spending (the same double-count, conservative); an absent or unanswered extras fork is now funded at the typical figure.',
  }),
  row({
    version: 4,
    kind: 'reprice',
    families: ['medicare'],
    shippedOn: '2026-07-19',
    solverCodeVersion: 1,
    commits: ['ca41256f', '45a69496'],
    what: 'Part B priced on the Trustees cost trend instead of real-flat (its IRMAA surcharges scale with it), and the Part D IRMAA add-ons trended per tier (Table V.E4; held at the 2035 level after — the disclosed optimistic tail). Harsher. The trend stamp is NEW in ca41256f, so a vault saved before it carries no `partBTrendVintage` and its clock stays quiet (absent = not-comparable) — this row is what discloses it.',
  }),
  row({
    version: 5,
    kind: 'reprice',
    families: ['tax'],
    shippedOn: '2026-09-24',
    solverCodeVersion: 4,
    commits: ['be0e1e76'],
    what: 'The §86 Social Security taxation thresholds deflate per sim year (frozen nominal) — more of the benefit taxed each year out (harsher; `retired` moved 9/10 → 8/10). Shipped without a solver bump; v4 covered it.',
  }),
  row({
    version: 6,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'contributions'],
    states: ['NC'],
    shippedOn: '2026-09-25',
    solverCodeVersion: 4,
    commits: ['e04823a4'],
    what: 'Frozen-nominal siblings: the NC standard deduction and the OBBBA senior bonus deflate per sim year, the senior bonus phases out per person, the HSA catch-up erodes on the runway (harsher).',
  }),
  row({
    version: 7,
    kind: 'reprice',
    families: ['medicare'],
    shippedOn: '2026-09-26',
    solverCodeVersion: 5,
    commits: ['42b078cf'],
    what: 'The top IRMAA line is inclusive ("at least"): a MAGI exactly on it bills the 85 % tier (harsher at the line).',
  }),
  row({
    version: 8,
    kind: 'reprice',
    families: ['medicare'],
    shippedOn: '2026-09-26',
    solverCodeVersion: 6,
    commits: ['1c97f55d'],
    what: 'The IRMAA price frame: every line compared as the law compares it, in the MAGI year’s real dollars — from bill 2028 each line sits about a CPI year higher, fewer surcharges billed (rosier).',
  }),
  row({
    version: 9,
    kind: 'reprice',
    families: ['medicare'],
    shippedOn: '2026-09-27',
    solverCodeVersion: 6,
    commits: ['2a0f6d80'],
    what: 'The health sheet’s Medicare step card prices a crossing at the BILL year’s scales, not 2026’s (a readout figure only — no scored number; e.g. `healthnc` $1,100 → $1,700 each).',
  }),
  row({
    version: 10,
    kind: 'reprice',
    families: ['medicare'],
    shippedOn: '2026-09-27',
    solverCodeVersion: 7,
    commits: ['(the IRMAA growth-base change, b9-11)'],
    what: 'The IRMAA growth base: tiers 1–4 carry CPI from their August-2025 base through `cpiGrowth` — the clamped level quotient had dropped a year (e.g. the 2028 tier-1 MFJ line $224,000 → $232,000; rosier).',
  }),
  row({
    version: 11,
    kind: 'reprice',
    families: ['spending'],
    shippedOn: '2026-10-09',
    solverCodeVersion: 11,
    commits: ['(the budgetless survivor-medical lean, b9-1)'],
    what: 'A budgetless couple’s entered out-of-pocket medical M is held whole in the survivor years: a survivor year spends m + r·(S − m), m = min(M, S), where it spent r·S (council wf_7eb3303c-7f3, 2026-10-08 — a DISCLOSED CONSERVATIVE LEAN under insight 055, the budget arm’s sticky-medical composition brought to the flat path; never a correction). Harsher at r < 1: +m·(1 − r) a survivor year (+$1,000 on `health` / `healthnc` / `healthgap` at M $4,000, r 0.75); `healthgap` borderline 7/10 → off-track 6/10 at the app’s spine run. Budgeted, single, OOP-blank (or M = 0) households are unmoved, and r = 1 ones up to one ulp when M carries cents (the exposure read is `survivorMedicalLeanMoves`); r > 1 is refused when committed, but a vault that carries one is priced, and there the spend falls by m·(r − 1). SCORED: the solver ranks on survival, so v11 re-stales saved recommendations.',
  }),
  row({
    version: 12,
    kind: 'reprice',
    families: ['tax', 'stateTax'],
    states: ['NC'],
    reach: 'working-years',
    shippedOn: '2026-10-21',
    solverCodeVersion: 11,
    commits: ['(the working-year tax floor, b9-5/b9-6)'],
    what: 'The working-year tax floor (docs/plans/features/working-year-tax-floor-build-spec.md): in a §7-clamped working year on the date route, what the portfolio supplies (a forced RMD, the household’s Roth conversion, the draw paying an enrolled member’s Medicare, the draw funding the tax) is now taxed on top of the household’s taxable pay plus clamped ongoing taxable (B) and its entered working-year investment income (I, the costliest of three readings — excluded / ordinary / preferential): T(base + P, ss) − T(base, ss) + T(0, ss); NC adds B + I to its AGI-derived base (PA and FL structurally unmoved). Harsher on every measured seed (lower past the §86 85 %-of-benefit cap for a large-benefit household — regime-conditional, KTD4): `dip`’s year-4 $34,000 conversion $180 → $5,880 federal. U4, measured at DEV_CRN_SEED on both tiers and both tracks: no crown and no non-monotone set moved on any date seed, every moved point moved down (`dip` lifestyle grade 0.89 → 0.88), and all eight date seeds are reached (conversion, RMD, the Medicare draw, or SS’s taxable share, now read on the pay-inclusive provisional, lifting IRMAA-MAGI). UNSCORED: the solver and the spend solve run only on the all-retired spine (`buildSolveRequest` returns spine-unready off it), which has no living worker, so SOLVER_CODE_VERSION stays 11 (KTD9) — the date-route Roth preview moves, unpersisted. The row-level `reach: \'working-years\'` gates BOTH families on `dateSearch.workingYearTaxReach`, so no retired household (an NC one included) is told. Residuals (KTD8): (a) an NC vault reached ONLY through Social Security is named for a state tax that did not move (no draw funds SS’s tax there — T(0, ss) is $0 at realistic benefits — so NC’s base gains nothing; only the IRMAA move (b) reaches it); (b) the second-order Medicare move — the B-informed taxable SS lifting IRMAA-MAGI, billed two years on — rides `tax` alone (row v5’s precedent), never a `medicare` line; (c) the header’s stale-PWA residual (1).',
  }),
  row({
    version: 13,
    kind: 'reprice',
    families: ['tax'],
    shippedOn: '2026-11-29',
    solverCodeVersion: 15,
    commits: ['(the 3.8% surtax charged, the surtax build’s U3, b9-6)'],
    what: 'The 3.8% net-investment-income tax (IRC §1411; docs/plans/features/niit-surtax-build-spec.md, KTD1 to KTD8) is charged inside every federal tax figure: 3.8 % of the smaller of the year’s net investment income and its MAGI over $250,000 joint / $200,000 single, each line frozen nominal and deflated by the price index for its calendar year (so it falls every year in real dollars). Investment income is the gain a taxable draw realizes, a home sale’s taxed part, a rental’s, an `other` stream’s and an after-tax annuity’s taxable part, and a working year’s entered investment income on the readings that tax it (the excluded reading takes none); IRA and 401(k) money, required and inherited-IRA withdrawals, conversions, pay, pensions, alimony and Social Security raise MAGI only. Both pricing sites carry it (a retired year’s gross-up, a working year’s floor readings and so its check’s tax line), so cash, lifetime tax, IRMAA’s history and ACA-MAGI all read it. Harsher only: a charge added can only lower a figure (dates come later or stay, grades and room fall or stay; measured before the build: `homesale`’s sale year about $15,300 in today’s dollars on the median path, and by hand `tablewidest`’s working-year check 3.8 % × ($26,400 rent + $21,000 entered investment income) = $1,801.20 a year). No reach qualifier: the line deflates to about $90,000 joint by 2066, so nearly every tax-on household with a taxable account is reached. SCORED: a conversion or IRA draw that lifts MAGI past the line now costs 3.8 cents more per dollar where the MAGI side binds, so SOLVER_CODE_VERSION 14 → 15. The tax vintage digest re-pinned with no TAX_YEAR bump (§1411 has not moved since 2013: a method change, this ledger’s job). Residuals (R10), each with its direction: the yearly yield of a taxable account nothing is drawn from (rosy — the ranking may lean toward strategies that leave the taxable account untouched; the plan’s U3 verification records the winners re-measured on the seeds U1 qualified); Form 8960 lines 9a to 10’s allocable deductions (gloomy); the $3,000 capital-loss offset (gloomy); `other` counted as investment income until the household is asked (gloomy); no surviving-spouse status for a widow(er) with a dependent child (gloomy); investment income asked only of members still working (rosy, pre-existing); an annuity’s exclusion ratio that never ends (rosy, pre-existing); the inflation part of a realized gain from a cost basis held in today’s dollars (rosy, pre-existing); plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 14,
    kind: 'reprice',
    families: ['tax', 'stateTax'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-02',
    solverCodeVersion: 16,
    commits: ['(the taxable cost basis follows prices, the yearly yield build’s U2 commit A, b9-1)'],
    what: 'The taxable cost basis follows prices (docs/plans/features/yearly-yield-build-spec.md, commit A, KTD1; the register’s basis entry, its Prescription (2)): the household paid a set number of dollars for what it holds, so at each funded year’s end, tax on, the whole basis (after the draw’s pro-rata cut and every arrival at full basis) is divided by the price rise into the next calendar year, from the later of the plan’s build year and the price index’s anchor year (`priceIndex.framePriceStep`, `cpiGrowth`). The inflation part of every later gain is now taxed, as the law taxes it; before, a basis held flat in today’s dollars was indexed (the rosy direction, insight 135). Harsher only on a household’s figures: a smaller basis only raises a draw’s realized gain, so its federal tax, its 3.8% surtax and a priced state’s tax (NC and PA tax a realized gain; FL none), and with them the gross, rise or stay; the marketplace and Medicare incomes rise with the gain and ride `tax`, as row v5’s §86 move did. SCORED: every candidate’s taxable draws after year 0 realize more gain, so SOLVER_CODE_VERSION 15 → 16 (a ranking can move either way: insight 133). Measured at the crown re-read (full precision, goal “leave more”): `order`’s winner and runner-up swap, a bracket fill converting $34,597 a year now ranked over proportional draws converting $49,070 (the share of futures that last 69.59% against 69.56%, where it read 69.64% against 69.74%), and its grade falls from just-do-it to coin-flip — proportional draws from the taxable account every year, so the shrinking basis taxes it more (−0.18 points against −0.04); `surplus`, `buckets` and `health` keep their winner, runner-up and grade. No reach qualifier. Residual, with its direction: a plan built before the index’s anchor year keeps its basis flat until the anchor, its first step the anchor year’s into the next (rosy, aged plants only); plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 15,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-02',
    solverCodeVersion: 17,
    commits: ['(the yearly yield charged, the yearly yield build’s U4 commit B, b9-1)'],
    what: 'The taxable account’s yearly yield is charged (docs/plans/features/yearly-yield-build-spec.md, commit B, KTD6 to KTD10; the register’s yield entry): each funded year whose opening taxable balance is above $0 pays that balance times the running profile (a typed 1099’s rates, or the dated estimate from the household’s stock, bond and cash shares), reinvested — no cash, no second market draw, the whole of it added to the basis at the year’s top. Interest and non-qualified dividends are ordinary income; qualified dividends and capital-gain distributions ride the long-term rates stacked on it; every taxable part is investment income for the 3.8% surtax and sits in AGI, §86’s provisional income, both health incomes and the deduction’s MAGI; NC and PA tax it on its own channel at the flat rate at any age (FL none); tax-free interest (typed only) enters §86’s provisional income and both health incomes and nothing else, so it moves the marketplace and Medicare incomes with no tax move — why `aca` and `medicare` are declared here. In a working year it is the portfolio’s own income, never the household’s outside income, so the floor’s three readings keep their figures. Run-built money takes the estimate. Harsher on nearly every household with taxable money: more tax each year, more MAGI (the `health` family’s first year now lands over the marketplace cliff, its conversion tile 22¢ → 12¢, NC’s twins 26¢ → 16¢; `healthss` re-tuned to keep its witness under the cliff), a rosier later gain on the credited basis. SCORED: SOLVER_CODE_VERSION 16 → 17 (a ranking can move either way: insight 133). No reach qualifier: every household with taxable money in any year is told. Residuals (R21), each with its direction or its measured counts (the plan’s U4 “As built”, 2026-12-02, 200 sampled futures plus the steady one on 13 spine seeds): the yield on dollars drawn at the year’s top (charged on the opening balance) reads gloomy on every path it moves (0 rosy of 2,613; e.g. `health` 190 gloomy, 11 unmoved; the typed tax-free arm on `health` 188 gloomy, 0 rosy); the missing arrival-year yield on required-withdrawal excess reads rosy on every path it moves (`surplus` 200 of 200 rosy; one typed tax-free path gloomy by $0.33, dust); a bond-heavy basis that passes its value realizes $0 at a draw, never the loss the law would book (gloomy: `health` 566 of 6,434 drawn path-years, on 88 of 201 paths); the per-account mix — the estimate uses the household blend, so it reads ROSY where the brokerage account holds the household’s bonds or cash and an IRA its stocks and gloomy the other way round (R22, measured on `health`: stocks in taxable beside bonds in the IRA reads $23,321 a year against its own $9,751 and puts the first year over the cliff where its own mix leaves it $9,618 under, about $9,300 a year of premium; the mirror reads $23,321 against $37,791, over the cliff either way); the stock sleeve stands for US stocks, so international holdings’ higher yield reads low (rosy, untyped accounts only); the Treasury-interest state exemption, NC and PA (gloomy); tax-free interest from another state’s bonds, which NC adds back and PA taxes (rosy); the §199A deduction on REIT dividends and the foreign tax credit (gloomy); box 2a’s unrecaptured §1250 and 28% gain at the long-term rates, and the shareholder’s own holding period for qualified dividends (rosy, small); rates and mix held for life (either way; re-verified yearly); a target-date fund whose ticker row stores its cash sleeve inside its bond share reads that cash sleeve at the bond sleeve’s rate (the direction follows the table’s two rates); a plan built before the index’s anchor year keeps its basis flat until the anchor (rosy, aged plants only); deposits into a typed account priced at the estimate (either way); a typed form has no 1099-INT box 10, so market discount reported yearly reads as $0 (rosy, rare); a typed form has no 1099-OID line, so original issue discount reads as $0 (rosy, typed accounts only), and the bond-premium boxes are left out, which reads interest high (gloomy); a typed form from an account funded or emptied during its tax year (rosy when funded, gloomy when emptied); plus the header’s stale-PWA residual (1). Measured at the crown re-read (full precision, goal “leave more”; every candidate rerun with the yield stripped reproduces the solver-16 read to the dollar, so the whole move is the yield): three winners move, each traced to the yield’s charged dollars and held with the first two residuals above corrected. `surplus` (one IRA, no taxable money until required withdrawals spill into it): its two bracket fills swap, converting $185,721 a year now over $148,300, since the larger conversion leaves less to spill over and pay the yearly yield’s tax. `order`: every conversion amount falls $5,675 a year (the grid’s rails count year 0’s yield as committed income), a bracket fill converting $28,922 is crowned alone on the share of futures that last (69.21%), and proportional draws, which keep a taxable account paying the yield, fall to 68.63%; still coin-flip. `health`: drawing taxable money first and converting $15,335 a year is crowned (94.20%, where proportional draws with no conversion led at 94.74%): the yield is marketplace income, so it raises the premium of every plan that already reports income and lifts a taxable-first plan’s early income over the poverty line, where the premium credit starts. Its grade, a confident lean, rests on an exact tie for second between a plan that converts and one that does not, and against the one that does not the conversion demotion reads a close call in both the built and the residual-corrected engine (council wf_61a00a4d-cc4, the Honesty Hawk’s veto on shipping it as is: the demotion is re-keyed at solver 18). `buckets` unchanged.',
  }),
  row({
    version: 16,
    kind: 'reprice',
    families: ['aca'],
    shippedOn: '2026-12-04',
    solverCodeVersion: 20,
    commits: ['(the marketplace limit by coverage year, gap 6’s U12, b9-12)'],
    what: 'The marketplace limit and the contribution table are read for each year’s own coverage year (docs/plans/features/fill-to-a-line-build-spec.md, U12; the register’s *The marketplace limit is the 2025 poverty guidelines held flat in 2026 dollars…*). Before, every year read the 2025 poverty guidelines and Rev. Proc. 2025-25’s table held flat in today’s dollars, so 2027’s limit for two sat about $724 above the law’s. Now coverage year 2026 reads the 2025 guidelines and the 2026 table (exactly as before), 2027 reads the 2026 guidelines (HHS, 2026-01-15: $15,960 for one, $5,680 per added person, a limit of $86,560 for two) and Rev. Proc. 2026-26’s table (2.15% to 10.22%), each guideline row’s nominal dollars divided by its coverage year’s price level (2027: 1.032, so about $83,876 for two and $61,860 for one in today’s dollars), a year past the newest row holds it flat in real dollars, and a year before 2026 (an aged plan) reads the 2026 row. The cliff test is now a raw “income above the limit” (§36B’s 400% is inclusive and a deflated limit is not a whole dollar, so the old round-up would have read a year up to $1 under the limit as over). Harsher in every marketplace year from 2027 on: the same income reads a larger share of the poverty line, the percentages are higher, and the limit is lower (one rosier edge: a year just under 100% of the poverty line can now read at or over it and gain a credit). Coverage 2026 and every household with no marketplace year from 2027 on are unmoved. SCORED: the solver’s marketplace anchor fills to each year’s own limit and every candidate with a 2027-on marketplace year is re-priced, so SOLVER_CODE_VERSION 19 → 20. No reach qualifier: the `aca` family read already names only a household priced on the marketplace. Residual, with its direction: a coverage year past 2027 holds 2027’s row flat in real dollars until its own guidelines are typed in (either way, small; HHS publishes each January, and `fplGuidelines.reverify.tripwire.test.ts` reds from 2027-02-01 until the 2027 guidelines are loaded); plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 17,
    kind: 'reprice',
    families: ['medicare'],
    shippedOn: '2026-12-04',
    solverCodeVersion: 21,
    commits: ['(the Medicare surcharge lines in the statute’s form, gap 6’s U5 step (2), b9-13)'],
    what: 'Every Medicare surcharge line after bill 2026 is the statute’s own (42 U.S.C. 1395r(i)(5); docs/plans/features/fill-to-a-line-build-spec.md, U5 step (2); the register’s *The Medicare surcharge lines are compounded from the rounded 2026 line…*): the tier’s statutory amount ($85,000 / $107,000 / $133,500 / $160,000 single, the top $500,000) times the 12-month CPI-U average ending August of the year before the bill over the one ending August 2018 (the top’s from August 2026, after its freeze through 2027), the factor carried to four places, rounded to the nearest $1,000 after; the realized averages are BLS’s published months (the August-2026 window has eleven: October 2025 was never published), and later Augusts are projected on the one Trustees path. Before, each line was the rounded 2026 line compounded by that path, which sat one $1,000 step off wherever rounding carried. The form reproduces every table CMS printed for 2020–2027, all 32 lines to the dollar. Bill 2026 and earlier are unmoved (the pinned 2026 lines are the form’s own 2026 output). Moved, single line (joint twice, the top’s 150 %): bill 2027’s tier 3 $176,000 → $177,000 (CMS’s printed line: the old form was harsh there) and 42 projected cells to 2082 by $1,000 each way, tier 1 lower in 2044, 2048, 2053, 2058 and on (harsher), tiers 2 to 4 mostly higher, the top in 2059 alone. SCORED: every bill, Medicare rail and anchor that reads a moved line re-prices or re-aims, so SOLVER_CODE_VERSION 20 → 21. No reach qualifier: the `medicare` family read already names only a household priced on Medicare. Residuals, each with its direction: CMS does not publish its rounding, so the four-place factor is the only simple rule that reproduces its tables, a factor truncated to four places fits as well, and the two can part only at a knife edge of a projected year (either way, $1,000); a projected August stands on the Trustees’ CPI-W path for CPI-U until BLS publishes it (either way; `cpiUWindow.reverify.tripwire.test.ts` reds from 2027-10-01 until August 2027’s window is loaded); plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 18,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-04',
    solverCodeVersion: 22,
    commits: ['(the published-line Medicare aim, gap 6’s U5 step (4), b9-14 and b9-15)'],
    what: 'Every fill the tool aims at a Medicare surcharge line now aims at the line already printed when the year’s conversion is made (docs/plans/features/fill-to-a-line-build-spec.md, U5 as ruled, council wf_db3f07a5-428; the register’s *The solver fills Roth conversions to the exact forecast Medicare surcharge line…*): for income year Y, the last safe dollar of bill Y + 1’s line (CMS prints it the November of Y), over year Y’s price level, where it aimed at bill Y + 2’s line, the one that year’s income actually meets but that is printed only after the year is done. The solver’s Medicare anchors, the bracket-fill order’s Medicare rail and a household’s fill to a Medicare line all read it; every bill and every crossing still reads the line the law applies. A year whose committed income already sits between the aim and the line (a window under a dollar wide before the aim) gets no added income from the bracket-fill rail: it stops at the year’s RMD, never at $0, which refused the RMD’s own cash and sold the taxable account’s gains over the line (b9-15, found by fillToLine.pbt’s Medicare arm; KTD7). A couple’s first-tier room falls by about $6,200 to $8,000 a year in 2026–2034 (2026’s aim is $224,000, CMS’s printed 2027 line, where the forecast line read $232,000). Measured on the twin before the build (`surplus`, `surpluswidest`, full precision): both crowns hold, each costs about $10,000 to $11,000 of mean after-tax bequest on the Trustees’ price path and gains about $36,000 to $44,000 if prices rise 2.0 % to 2.5 % a year. Harsher on the engine’s own path (less is filled under each Medicare line), and the rosy half of the either-way is closed: a year at its aim draws the surcharge only if prices fall between the two Augusts or the law changes. A plan whose fill moves pays different federal tax, NC or PA tax on a moved IRA draw, and in a year both billed for Medicare and priced on the marketplace a different premium credit, so all four families are declared. SCORED: the anchors’ amounts and the bracket-fill draws move, so SOLVER_CODE_VERSION 21 → 22. No reach qualifier. Residuals, each with its direction: the engine prices one plan decided today, so from 2027 on each year’s aim is its forecast of a line not yet printed, and at prices flat after August 2026 that forecast sits up to about $1,700 over the printed line (2027’s line rounded down), so such a year crosses where a household re-planning each November would not (rosy, flat or near-flat prices only); the gain realized by a taxable draw made after the fill can still carry a year past its aim (rosy where it passes the line; the register’s *The bracket-fill order’s Medicare rail lands over its own line…*); plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 19,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-07',
    solverCodeVersion: 23,
    commits: ['(the bracket-fill marketplace rail landed in the solve’s own sum, b9-cloud-21)'],
    what: 'Under the bracket-fill order, a year whose pre-tax fill stops at the marketplace limit now lands at or under it in the ACA solve’s own sum (the register’s *The bracket-fill order’s marketplace-limit rail fills income exactly ON the limit…*). The rail’s closed form put the year’s marketplace income on the limit in its own order of addition; the solve re-adds the parts in another (the gain before Social Security, a brokerage yield’s ordinary part last), so with incomes in fractions of a dollar it could land one float step over ($84,600 + 1.455e-11), and the raw compare then charged the year’s whole premium (5 of 400 four-decimal households with no yield, 28 of 400 with one). The fill is now judged through the solve’s own producers and stepped down only where that sum reads over; every other year is byte-identical (engine:identity: 89 of 89 keys). A household it reaches keeps the year’s discount, so the year draws less, and under bracket-fill the difference past the fill comes from taxable savings (less realized gain: less federal tax, less NC or PA tax, and in a year recorded for a Medicare bill less Medicare income) or from Roth, so all four families are declared. SCORED: a bracket-fill candidate was scored worse than it is, and the marketplace anchor, which threw on incomes typed to the cent, now settles its whole dollar, so SOLVER_CODE_VERSION 22 → 23. No reach qualifier. Rosier only where the old figure was wrong (a discount the law gives); residuals: the anchor is judged in the rail module’s order, not the run’s, so an anchored amount within about 1e-10 of the limit could still re-sum over in its run (either way, measure-near-zero); plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 20,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-07',
    solverCodeVersion: 24,
    commits: ['(the inherited split’s shortfall read from the balances, U11 round 3, b9-cloud-21)'],
    what: 'v19’s float dust through a third door (U11 round 3’s engine seat): with an inherited IRA, the general accounts’ shortfall was the year’s target less a re-sum of the allocation (`taxOverlay.inheritedSplit`), so about 2.9e-11 the general accounts could not “cover” was drawn as last-source inherited income, ordinary income that put the bracket-fill marketplace rail’s exact landing one float step over the limit: the year paid its whole premium ($24,000 against $10,426), and a marketplace-limit line plan converted $0 where its room was $23,852 (3 to 9 of 500 cents-typed households by coverage year; 6 of 200 line plans). The shortfall now reads the balances the allocator caps at, exactly 0 whenever the general accounts cover the target. engine:identity against the session’s base (8576a2a, before v19): 1 of 89 keys moved, `inherited`, nine figures by at most 1.455e-11 and none across a line. A household it reaches keeps the discount, so the same four families as v19 can move. SCORED: SOLVER_CODE_VERSION 23 → 24. No reach qualifier. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 21,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-07',
    solverCodeVersion: 26,
    commits: ['(the bracket-fill marketplace rail’s committed-over branch gives the RMD’s free fill, b9-cloud-22)'],
    what: 'Under the bracket-fill order, a year whose required withdrawal alone carries the household past the marketplace limit now spends that withdrawal’s own cash first (the register’s *The bracket-fill order’s marketplace-limit rail gives a $0 draw ceiling when the RMD alone is over the limit…*; the Medicare rail’s twin, fixed in v18). The rail gave a $0 pre-tax draw ceiling there, so the year’s need came from taxable savings (a realized gain: more federal tax, more NC or PA tax, and more Medicare income for a spouse already billed) and then from Roth, while the whole RMD moved to taxable; a draw up to the RMD adds no income, so the ceiling is now the RMD. On a hand household (an owner of 76 with a $3,000,000 IRA, a spouse of 60 on the marketplace, a $60,000 need, taxable at half its basis) the year drew $93,923 from the RMD where it sold $96,369 of taxable savings, and paid $7,488 of tax where it paid $9,935. Reach: an owner at RMD age with a spouse under 65 priced on the marketplace, on bracket-fill, whose committed income alone is past the limit; engine:identity names no dev seed or plant. The year’s own premium is the full one either way; later years move with the balances, so all four families are declared. SCORED: SOLVER_CODE_VERSION 25 → 26. No reach qualifier. Gloomy before, never rosy after (the old draw was the dearer one). Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 22,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-07',
    solverCodeVersion: 27,
    commits: ['(the bracket-fill rails count the gain the taxable draw after the fill realizes, b9-cloud-24)'],
    what: 'Under the bracket-fill order, the year’s pre-tax draw now stops where the SETTLED year lands at or under its rails, counting the gain the taxable draw that pays the rest of the need realizes (the register’s *The bracket-fill order’s Medicare rail lands over its own line…*). The ceiling was sized on committed income alone, so that gain carried the year past the line the fill stopped at: the marketplace limit (the whole discount lost), a Medicare step’s aim (on `surpluswidest`’s winner, every survivor year 2046–2050 over its aim by the gain, $1,160 to $2,467), or a bracket edge through the Social Security torpedo. Where a settled year drew taxable money at a gain and lands over a rail, the ceiling is re-solved on settled trials: each rail’s line is picked from the year at the RMD’s fill (the most gain it can realize), a line even that year is over taking each rail’s committed-over answer (the marketplace limit: the RMD; a Medicare step or a bracket edge: the next one up), then the largest fill whose settled year holds every picked line. Every other year keeps the closed form bit for bit. Measured before the build on the steady future of every dev seed’s bracket-fill candidates: 1,106 of 16,870 bracket-fill years over a rail, 489 over a line that bills (407 past the marketplace limit, almost all of them past it at any fill; 100 over a Medicare line); `healthline` with only its order flipped to bracket-fill lost its whole discount in every marketplace year 2026–2031, each one holdable. A line plan under bracket-fill now fills to its line (50 of 1,255 line years had stopped $3 or more short, none now). Gloomy before on every reach found (a bracket-fill candidate paid what its own rail was there to avoid), so all four families are declared; where a step or edge moves up the year draws more pre-tax, as for committed income past a line. SCORED: SOLVER_CODE_VERSION 26 → 27. No reach qualifier. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 23,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-19',
    solverCodeVersion: 28,
    commits: ['(a year on the poverty line pays and funds the full premium, the finish plan’s step 7)'],
    what: 'A year whose marketplace income sits on the 100% poverty line now pays and funds the full premium when nobody has pay too (the register’s *The ACA solve finds no root at the 100 %-FPL line and returns a non-root silently…*; a year with pay has done so since 2026-12-18). On the line the discounted premium drops the year’s income under it and the full premium lifts it over, so no premium fits its own income. The solve kept the last guess of its search: it reported the $19,200 premium and drew the cash for $8,875 of it (the register’s 40% case), and the missing $10,325 was booked as negative federal tax. Harsher, and only where the old figure was rosy. The year draws more, so taxable savings realize more gain (federal tax, NC and PA tax), and later years move with the balances, the Medicare bills with them (as row v21’s), so all four families are declared. Reach, at 1,000 futures: no dev seed or plant’s plan as entered; plans inside the searches of `health`, `healthnc`, `healthline` and `healthgap`, up to 181 futures of a plan (the most on `health` at 16,000: 2,553 futures, and 0.08 points of odds at most). SCORED: SOLVER_CODE_VERSION 27 → 28. No reach qualifier. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 24,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare', 'contributions'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-19',
    solverCodeVersion: 29,
    commits: ['(prices rise 2.41% a year to 2035, not 3.2%, the finish plan’s step 8)'],
    what: 'The one price path rises 2.41% a year from 2026 to 2035, the 2026 Social Security Trustees Report’s own index, where it rose 3.2% (`medicareCostTrend.cpiNearTermAvg` has the source and the cross-check). Every figure read against prices moves: Medicare’s premiums cost more in today’s dollars (the 2035 standard premium $291 a month, from $272); the federal lines frozen in dollars, the marketplace’s income limit past 2026, North Carolina’s deduction, the taxable basis and the HSA catch-up keep more of their value; the Medicare surcharge lines from bill year 2028 rise more slowly; a raise Guardrails skips for inflation is smaller. Spending fixed in dollars and loans cost more too: the `medicare-trend-2026b` stamp dates those.',
  }),
  row({
    version: 25,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-19',
    solverCodeVersion: 30,
    commits: ['(marketplace premiums grow faster than prices, the finish plan’s step 8, item 1)'],
    what: 'Marketplace cover now costs more in each later year than its age curve alone says (the register’s *Pre-65 health insurance is priced with no cost growth*): the published 2027 rise (12.7%, 10.0% over prices), then 2.2% a year over prices to 2036, easing to 1.9% by 2050 and 1.7% by 2100 (`marketplaceCostTrend`). Both price lists grow, the plan’s own premium and the benchmark. The law’s other half moves with them: past the 2027 table the share of income a household pays itself grows by premiums over income per person, 0.94% a year to 2036 (10.22% becomes 11.0% in 2035), so the discount does not swallow the whole rise. Harsher wherever a year pays the full price; a year with the discount pays the larger share, and the gap between its own plan and the benchmark grows. A household with a plan far below the benchmark can read a little rosier: the discount grows faster than its own premium. The year draws more, so taxable savings realize more gain (federal tax, NC and PA tax), and later years move with the balances, the Medicare bills with them, so all four families are declared. SCORED: SOLVER_CODE_VERSION 29 → 30. No reach qualifier. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 26,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare', 'spending'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-19',
    solverCodeVersion: 31,
    commits: ['(the drug plan, the supplement and out-of-pocket medical grow, the finish plan’s step 8, item 2)'],
    what: 'The costs Medicare’s own bill leaves out now grow faster than prices (`personalMedicalTrend`; they were held flat in today’s dollars). The premiums beyond Part B: the drug plan on the Trustees’ printed premiums, its 2030 step included, and the supplement on Medicare’s cost sharing per person, so the typical $244 a month reads 16% higher by 2030, 24% by 2035 and 71% by 2050. Out-of-pocket medical: 1.6% a year over prices before 65, Medicare’s cost sharing from 65; only the growth above the entered figure is added to spending, whole for a survivor and outside a spending rule, from the first year nobody works (a working year’s one flat cost holds the entered figure). Harsher for every household. The years draw more, so federal tax, NC and PA tax and the marketplace discount move with the income, and all five families are declared. SCORED: SOLVER_CODE_VERSION 30 → 31. No reach qualifier. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 27,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-19',
    solverCodeVersion: 32,
    commits: ['(the brackets and the standard deduction rise a little slower than prices, the finish plan’s step 8, item 3)'],
    what: 'The federal figures the law raises by the chained price index now lose 0.28% of their after-inflation value each year past 2026 (`chainedIndexGap`; they were held flat, as if the law used the same index as the engine’s prices): the seven brackets, the standard deduction, its age-65 addition and the 0% and 15% capital-gains lines. The joint 12% top, $100,800, reads $98,288 in 2035 and $95,303 in 2046. Harsher for every household that pays federal tax past 2026. A bracket-fill order and a conversion sized to a bracket stop at the lower line, and the years draw more, so NC and PA tax, the marketplace discount and the Medicare surcharges move with the income, and all four families are declared. SCORED: SOLVER_CODE_VERSION 31 → 32.',
  }),
  row({
    version: 28,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-23',
    solverCodeVersion: 33,
    commits: ['(a couple’s pre-tax draw comes from each person’s required withdrawal first)'],
    what: 'A year’s pre-tax draw now comes out of each person’s own required withdrawal first, and only the rest is split by the balance left (`taxOverlay.splitPerPersonPretax`; the register’s *More could leave a couple’s pre-tax accounts than the year taxed…*). It was split by balance alone, while each person’s required withdrawal still left in full: where one person’s share of the draw fell short of their own required withdrawal and the other’s ran past theirs, more left pre-tax than the year taxed, and the extra reached the taxable account at full basis, never taxed. By hand, at 75 with $600,000 beside 65 with $1,200,000 and a need below the $24,390 required: $35,637 left and $24,390 was taxed. Now both read $24,390. Reach: a couple who both hold pre-tax money, in a year with a required withdrawal; one dev seed (`tablewidest`, mainly its two years with one spouse past the age; same dates, its odds lower by at most 0.02 points at 16,000 futures). Every other year keeps the old split bit for bit. Harsher in the main (rosy before): the money stays pre-tax and is taxed when it leaves, so federal tax, NC and PA tax, the marketplace discount and the Medicare surcharges move in later years, and all four families are declared. SCORED: SOLVER_CODE_VERSION 32 → 33. No reach qualifier. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 29,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-23',
    solverCodeVersion: 34,
    commits: ['(a retired year’s income above its spending pays that year’s premiums and tax, lane G)'],
    what: 'In a year nobody works, income above the year’s spending now pays that year’s health premiums and income tax before savings pay any (the register’s *A retired year’s income above spending is dropped…*). The engine held the year’s need at $0 and dropped that income, then drew its tax and the premiums from savings, so a larger pension could make the money last in fewer futures. No tax, premium or credit formula moved: what moved is who pays the bills, so less is drawn, and the tax on that draw goes with it. A Roth conversion’s own tax and premium still come from savings: the income pays only the bills the year would have with no conversion, because what is left of it is not kept, and paying the conversion from it would make the conversion look free. Two parts of a conversion’s cost still fall on that income, and lean toward converting: the Medicare surcharge billed two years later, and a bill no open account can pay (before age 59½). What is left after the bills is still not kept.',
  }),
  row({
    version: 30,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare', 'contributions'],
    states: ['NC', 'PA'],
    shippedOn: '2026-12-24',
    solverCodeVersion: 35,
    commits: ['(the printed 2027 figures, keyed by year, the finish plan’s step 4)'],
    what: 'Every federal tax, payroll and deposit figure printed for one year is now a row keyed by its year: a calendar year reads the newest row at or before it, brought into the dollars of the plan’s own first year, and holds or shrinks from there. The 2027 rows are in: the brackets, the standard deduction, its age-65 addition and the capital-gains lines (Rev. Proc. 2026-35), the Social Security wage base and the earnings test’s two exempt amounts (91 FR 67380), the deposit limits (Notice 2026-66, Rev. Proc. 2026-24) and Medicare’s final 2027 premium, $209.40 where the Trustees projected $209.50 (91 FR 74570). In a plan built in 2026 every year from 2027 moves: the joint 12% top reads $101,601 in 2027 where the 2026 row had shrunk to $100,518, so income tax falls a little; the wage base reads $187,775, not $184,500, so pay above the old base pays more Social Security tax; the exempt amounts read $24,959 and $66,322, so a little less of an early benefit is held back; the workplace, HSA and annual-additions limits rise and the IRA limit, unchanged in print, falls to $7,324. Rosier in the main, through the wider lines: about 1.1% on the bracket tops and the gains lines, 1.0% on the standard deduction and 0.3% to 0.9% on the age-65 additions. On a higher-inflation stress a 2027 row read by an earlier-built plan falls with the extra inflation too, 2.8% at 3 points: harsher on every line but the wage base. A plan built in 2027 reads the 2027 rows as printed, stressed or not. The years draw less for tax, so NC and PA tax, the marketplace discount and the Medicare surcharges move with the income, and all five families are declared. SCORED: SOLVER_CODE_VERSION 34 → 35. No reach qualifier. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 31,
    kind: 'reprice',
    families: ['aca'],
    shippedOn: '2026-12-24',
    solverCodeVersion: 36,
    commits: ['(a marketplace plan is priced by the age on January 1, lane-mkt-age)'],
    what: 'A marketplace plan is now priced by each person’s age on January 1, the age the law uses (45 CFR 147.102(a)(1)(iii), 144.103; `healthOverlay.marketplaceAge`). Before, every year read the age reached in it, a year too old for everyone not born on January 1. Moves both ways: B9’s own prices fall (a couple reaching 63 and 61 in 2026: $945 a year on Pennsylvania’s average, $913 in Mecklenburg, $997 in Pinellas), and a price he typed keeps its first year and then follows the curve a year younger, which mostly climbs faster. A typed plan beside B9’s benchmark can cost more in its first year: the benchmark falls, and the discount with it. Someone still 20 on January 1 of the plan’s first year gets no B9 price now, and is asked for one. Another plan at full price, sold to one person or family, now rises on the same curve from the price he typed (45 CFR 147.102(a) covers it on healthcare.gov or not; `marketplaceFigures.otherPlanAgeStep`): it took premiums’ own growth alone, so it read rosy: 12% short at 63 for someone priced at 59. COBRA and a former employer’s plan are group plans and hold. The split by person and a price moved to a new year read the same age. The year someone turns 65 is Medicare’s, whole, unless their birth month is in: the months before it are then priced at 64, their age that January 1. Only `aca` is declared, as on row 16: no tax, state tax or Medicare rule moved, and a plan with nobody under 65 reads as it did to the cent; in a marketplace year the federal and state tax follow the draw, by up to a few hundred dollars. No reach qualifier: the family read names only a household whose run can reach the marketplace discount, so one where everyone under 65 has another plan hears nothing of its own rise; and a few of those named don’t move (a typed price whose only marketplace year is the first, or a year where the discount takes up the whole change). SCORED: SOLVER_CODE_VERSION 35 → 36. Residuals: a price typed under the old help (“at your ages today”) after that year’s birthday is a year too old, so it reads high (cautious); someone born on January 1 is priced a year too young (rosy); a younger spouse priced again when the older one leaves their policy in mid-year (rosy, small); the header’s stale-PWA residual (1).',
  }),
  row({
    version: 32,
    kind: 'reprice',
    families: ['socialSecurity'],
    reach: 'spousal-part',
    shippedOn: '2026-12-24',
    solverCodeVersion: 37,
    commits: ['(a spousal part is cut by the age it starts, and delayed credits come off it)'],
    what: 'Two faults on a couple whose lower full benefit is under half the other’s (42 U.S.C. §402(q)(1), (q)(3)(B)(ii), (q)(6), (k)(3)(A), (w)(1)). The spousal part was cut by the lower earner’s own claim age; the law cuts it by the age it starts, the later of the two claims, and not at all from full retirement age: $3,000 a month at 70 beside $800 at 62, both born 1964, pays $700, not $455 (rosier). And past full retirement age it was paid whole beside the lower earner’s own delayed credits; the law takes each credit dollar off it: $36,000 and $14,400 a year, the lower one at 70, pays $18,000 in all, not $21,456 (harsher). What pay holds back and gives back later follows the new amounts. The first row under `socialSecurity`: no other family names what moved, and folding it into `tax` would name the wrong thing.',
  }),
  row({
    version: 33,
    kind: 'reprice',
    families: ['cash'],
    shippedOn: '2026-12-24',
    solverCodeVersion: 38,
    commits: ['(money in cash earns a cash return, the cash build)'],
    what: 'The savings held in cash earn one return after inflation, 0.68% a year (`methodology.cashRealReturn`), the same in every future with no swing. They were grown and swung as bonds: 1% a year on average, swings of about 6% (the register’s *Money the household says is in cash is grown and swung like bonds*). Either way: the lower return is harsher, the missing swing rosier, and at small shares both are fractions of a point. Every figure that reads later balances moves with them (taxes on draws, the Medicare surcharge), but no tax or health method changed, so `cash` is declared alone. Reach: a run that carries a cash share, a fund’s own cash included. SCORED: SOLVER_CODE_VERSION 37 → 38. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 34,
    kind: 'reprice',
    families: ['tax', 'stateTax', 'aca', 'medicare'],
    states: ['NC'],
    reach: 'state-deductions',
    shippedOn: '2026-12-24',
    solverCodeVersion: 39,
    commits: ['(what lowers federal income lowers North Carolina’s tax too, lane nc-loss)'],
    what: 'North Carolina’s tax starts from federal income (G.S. 105-153.4(a)), so three things now lower it as they lower the federal tax. A capital loss carried in from past years comes off the state’s base, off gains and off other income alike; it was left out. Giving sent straight from an IRA is no longer added back as a withdrawal (the state added it back for 2014 through 2018 alone). And the state takes the larger of its standard deduction and its own itemized list, whatever the federal return took (G.S. 105-153.5(a)(2)): home-loan interest and property tax, $20,000 at most together, giving, and medical costs; it always took the standard deduction. Rosier for a plan it reaches, except where the smaller state tax leaves less to deduct on the federal return. By hand, a retired couple with $100,000 of income and a $20,000 loss: $97,000 less $25,500 at 3.99% is $2,852.85, where it was $2,972.55. Pennsylvania and Florida are unmoved to the bit. The years draw less for tax, so federal tax, the marketplace discount and the Medicare surcharges move with the income, and all four families are declared. SCORED: SOLVER_CODE_VERSION 38 → 39. Reach: `state-deductions`. Plus the header’s stale-PWA residual (1).',
  }),
  row({
    version: 35,
    kind: 'reprice',
    families: ['aca', 'medicare'],
    reach: 'first-year-65',
    shippedOn: '2026-12-24',
    solverCodeVersion: 40,
    commits: ['(a plan’s first year keeps the months before Medicare, lane-move-65)'],
    what: 'A plan’s first year is now split at a 65th birthday, as every later year already was (the register’s *Ages are whole years from the birth year alone…*): the months before the birthday month are charged at the cost of cover before Medicare, then Medicare starts. Before, that whole year was on Medicare. Only where the birth month is in and B9 holds what those months cost (`marketplaceFigures.pricedAt65`, `intakeMap.firstYearCoverOf`): a price typed for an earlier year, B9’s own price, the person’s own plan with its price, or the plan at work, $0. It reaches a plan moved into the year someone turns 65, and one begun in it on B9’s prices. Harsher at full price; at work, rosier by the months of Medicare no longer charged. The year’s draw, and so its tax, moves with it. No pricer moved.',
  }),
  row({
    version: 36,
    kind: 'reprice',
    families: ['socialSecurity'],
    reach: 'carried-check',
    shippedOn: '2026-12-24',
    solverCodeVersion: 41,
    commits: ['(the check held back in December never takes the first year alone below zero, lane-survivor-check)'],
    what: 'In the first year alone, Social Security could read below zero, by up to one monthly check: a spousal check that pay held back in December came off a year whose twelve checks that year’s own pay had already held (`earningsTest.ts`). Now it comes off last, and never more than is left, so the least the year reads is $0 (20 CFR 404.434, 62 FR 6114: a month held back sends no check, and a year holds twelve). It moves only a future where one of a couple dies, the other’s birth month is blank, their spousal part started by the one who died, whose month is in, pay held back that December, and pay holds more than eleven months of the next year. Social Security only rises, by at most one check of the widow(er) benefit, once. The savings rise where that year’s pay falls short of what it costs. They can fall where someone under 65 buys marketplace cover that year, because its discount counts Social Security. Every other year, future and couple reads as it did to the bit. SCORED: SOLVER_CODE_VERSION 40 → 41.',
  }),
  row({
    version: 37,
    kind: 'reprice',
    families: ['medicare'],
    reach: 'working-years',
    shippedOn: '2026-12-24',
    solverCodeVersion: 42,
    commits: ['(Medicare’s surcharge reads the pay the year’s tax reads, lane-medicare-income)'],
    what: 'Medicare’s income surcharge now reads a working year’s pay less what that year’s tax already leaves out: each worker’s own pre-tax deposits, and the health premiums taken before tax (42 U.S.C. §1395r(i)(4): adjusted gross income plus tax-free interest; 26 U.S.C. §§402(e)(3), 125). It read the whole pay, so one year had two pay figures (the register’s *Medicare’s income surcharge is figured on working-year income that is too high…*). At 16,000 futures `date`’s odds go from 86.25 to 86.36 in 100 and `date65`’s last year from 97.59 to 97.61; `dateshort` holds, and no date found on the seeds measured moves. Rosier only where the old figure was wrong, with two exceptions, the tax’s own (both on the register): a traditional IRA deposit comes off, though §219(g) allows none of it to a worker with a plan at work at incomes this high, and so does a catch-up deposit the law makes Roth (§414(v)(7)). Each is rosy, and can hide a whole step. Still gloomy: HSA money taken from pay stays in, as in the tax; a worker who dies before the planned stop keeps the whole pay in each year’s income to that stop, so in bills up to two years past it; and nobody files for a newer year’s income after a stop (Form SSA-44). The solver’s year frame reads the same pay where one keeps working past the first stop. Only `medicare` is declared, as on row 31: the taxes follow the draw. Reach `working-years`: every plan with someone still working. One with nothing taken off before tax is told too, though it reads as it did to the byte; a retired plan is not. SCORED: SOLVER_CODE_VERSION 37 → 38. Plus the header’s stale-PWA residual (1).',
  }),
  // `shippedOn` is a stand-in: the promote's own day replaces it, here and in `docs/plans/features/early-death.md`.
  row({
    version: 38,
    kind: 'reprice',
    families: ['lifespans'],
    shippedOn: '2027-01-05',
    solverCodeVersion: 44,
    commits: ['(deaths before 65, lane-early-death-b)'],
    what: 'A death can fall in any year from the one after today’s age, from the same Social Security life tables; before, nobody under 65 could die before 65 (the register’s *Nobody in the model can die before 65…*). With it, a future whose deaths change its health lists prices its own: the one left buys cover from the worker’s death, the one who died is out of the price, and a late worker’s pay leaves Medicare’s income. A 59½ hold lets go of the late one’s pre-tax money, and a budget’s years start at the last worker’s death. Direction: either. Most plans rise a little; a couple with about 7 or more years to go on one pay falls. The family read is `intakeMap.lifespansForRun`: someone living under 65 is named; a couple of 65 or older with one still working moved through Medicare’s income, and through a budget’s years where that worker dies before the stop, so it is hedged; everyone else is unmoved to the byte.',
  }),
])

export const ENGINE_PRICING_VERSION: number = ENGINE_PRICING_LEDGER[ENGINE_PRICING_LEDGER.length - 1]!.version

/**
 * The first epoch-day on which a save is unambiguously THIS build's — the day after the newest row
 * shipped. `savedAt` has day granularity, so a save ON a ship day may have been figured under either
 * build and the reader speaks it namelessly (by design). A dev plant or test fixture that models "saved
 * by the current build" must stamp `savedAt` at or after this day, never at the wall clock's today:
 * on a ship day that is the ambiguous day, and a fixture keyed to it reds CI on exactly the day a new
 * row lands and greens the next — a date bomb, not a test.
 */
export const FIRST_UNAMBIGUOUS_SAVE_DAY: number = ENGINE_PRICING_LEDGER[ENGINE_PRICING_LEDGER.length - 1]!.sinceEpochDay + 1
