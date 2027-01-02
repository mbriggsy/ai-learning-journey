/*
 * src/intake/stress.ts — Retirement → Stress Test's stresses (Act 6 · RC11; plan docs/plans/6-rightcapital-ui-plan.md,
 * RC11): the ones B9 can run honestly today with no engine work, each an edit to a COPY of the committed plan's draft,
 * run on the what-if runner's one core on the plan's own futures (`src/ui/workbench/stressRun.ts`). Pure: no clock, no
 * store, no write path; a writer never touches the draft it is handed.
 *
 * ONE WRITER PER STRESS, each editing only its own input (the unit's test compares the copy field by field):
 *  - SOCIAL SECURITY pays X% less than the plan counts (the statements, less the plan's own cut, `benefitCut.ts`), from the start: every person's statement figure (`pia`, the
 *    benefit at full retirement age) scaled. The trace (RC11, 2026-11-25): `pia` is the ONLY entered input to a benefit.
 *    The engine derives every benefit from it (`socialSecurityBenefit.ts`): the own benefit (claim-age factor on `pia`),
 *    the spousal excess (0.5 of the higher `pia` less the lower), the survivor benefit (§202 off the deceased's `pia`)
 *    and the earnings test's held-back months (`earningsTest.ts`, off the same own and spousal figures), and a person
 *    already claiming has no separate "already receives" figure (it is `pia` and the claim age). The higher earner is
 *    picked by comparing the two `pia`s, which one scale keeps in order. So scaling `pia` scales every one of them.
 *  - OUT-OF-POCKET medical costs run X% higher: the figure (`health.oopMedicalAnnual`) scaled. It sits INSIDE the
 *    spending (the spend question's own words; `compileBudget` injects it into the essentials floor), so the household
 *    pays the rise: under a budget the total re-reconciles to the lines plus the new figure (the plan's own OOP write,
 *    `AssumptionPanel.tsx`'s), with no budget the one spending figure rises by the same dollars, and a working year's
 *    pay-check figure (W, which holds the same medical cost) rises by them too. On a plan with a spending style and no
 *    budget, the part that can't be cut rises by them as well, so no cut takes the rise back. Nothing else moves.
 *  - THE ACA SUBSIDY RULES switch: the `aca-subsidy` lever's own writer (`withEnhancedSubsidies`, the one write that
 *    lever's arm in `applyBundle` makes, so the same draft), to current law's smaller discount. Offered only where the
 *    marketplace discount can reach the plan (`marketplaceDiscountApplies`: a priced plan and someone under 65 today on the
 *    marketplace, or on COBRA, which ends there) AND
 *    the plan counts on the bigger discount coming back: on a plan already on current law the switch is the hopeful
 *    case, never a stress, and a bar that rose under "stress" (or a Combined bar it lifted) would read as false comfort.
 *    The gate reads today's ages, not the years a plan actually buys cover in: a plan whose years before 65 all sit on
 *    an employer plan still draws this bar, where it moves nothing.
 *
 *  - HEALTH PREMIUMS cost X% more, every year (2026-12-24, `docs/plans/features/stress-premiums-and-markets-build-spec.md`):
 *    every premium the run charges, at its own home. The marketplace premium AND the benchmark plan's, since the law sizes
 *    the discount from the second (raising one alone would charge the whole rise to the household, or none of it); each
 *    person's premiums beyond Part B; Medicare's Part B premium and income surcharge, which the engine prices itself
 *    (`medicarePremiumFactor`): one PARAMS EDIT. And the premiums inside a working year's cost, a DRAFT edit: the part and
 *    the total rise together (`raisedPremiums`). A working cost held as one total has no premium part to raise, and the
 *    tray says so. Long-term care and the medical costs they pay themselves are not premiums, and stay.
 *
 *  - LOWER RETURNS (the engine-stresses plan's U2, R3, KTD2): stocks, bonds and cash each earn X percentage points less on
 *    average every year. RightCapital's words are "reduces variable investment returns by the percentage indicated across
 *    the board"; B9 reads "percentage" as points, as its inflation row's own example does ("higher by 1%"). The draft
 *    holds no market (`buildParams` writes `productionMarket.value` into every run), so this stress is a PARAMS EDIT on
 *    the copy (`editParams`, KTD1): a NEW market with each mean lowered by X, the spreads and the correlation as they
 *    were, and the shared `productionMarket.value` never written. The futures stay the plan's: `buildDraws` reads no
 *    market input, so every future draws the same scores and only their returns fall (R14). The engine derives the log
 *    spread from the simple mean (`toLogMoments`), so a lower mean nudges the log spread up a hair; that is the model's
 *    own transform and stays (on the production market, at every size in the range, a drawn year's stock return comes
 *    out higher under the stress only past a score of about 6, its bond return past about 17: never, in practice).
 *
 *  - THE MARKET DROPS (the engine-stresses plan's U3, R1, R2, KTD3): the stocks held at the opening of one plan year fall
 *    X%, and that drop is the year's whole stock return in dollars (so in today's dollars the stocks also lose that year's
 *    inflation, `simulate`'s `shockYearRealStock`); bonds that year, and every later year, run as drawn (RightCapital:
 *    "investments are assumed to grow as they would have in the Baseline plan, one year after the market drop"). A PARAMS
 *    EDIT like lower returns: each drop appends its own entry to the run's `stockShocks` (`src/shared/model.ts`), so
 *    Combined carries both, each in its own year. "Now" is the plan's first year (sim year 0); "at retirement" is the year
 *    work stops, the stop offset the plan's own run is built at (`buildTableBase`'s, the band's or the window's top), so
 *    every bar on the page still reads the same stop year.
 *
 *  - HIGHER TAXES (the engine-stresses plan's U5, R5, KTD5): every tax the run charges is X% higher, every year — the
 *    federal brackets' rates, the long-term gain rates, the 3.8% surtax, the state rate and the payroll taxes on pay —
 *    with every bracket edge, deduction and line where it is (RightCapital: "an increase in the total taxes paid by the
 *    percentage indicated"). A PARAMS EDIT: the run's `taxRateFactor`, 1 plus the share. It needs no offer gate: every
 *    plan a stress runs on prices tax (`buildTableBase` withholds a tax-blind one), so there is always a tax to raise. It
 *    can't raise a state income tax the engine never charges (`taxStressUnreached`): a state the tool doesn't price (that
 *    tax sits inside the spending figure the household gave), and Pennsylvania's tax on pay in the working years (left to
 *    the household's own figure for a working year). The tray says which, under the stress's row.
 *
 *  - HIGHER INFLATION (the engine-stresses plan's U6, R4, KTD6): prices rise X points faster every year, and the investments'
 *    returns don't keep up (RightCapital: "Increases all inflation rates by the percentage indicated. For example, if general
 *    inflation is 2.5% and you indicate that inflation will be 1% higher, we will use 3.5% as the general inflation rate.";
 *    its return assumptions are not inflation rates, so they stay). Two halves from one choice: a PARAMS EDIT sets the run's
 *    `inflationShift` (every frozen figure the engine deflates, the poverty row, the Medicare surcharge lines' frame and the
 *    taxable basis) and takes each real mean m to (1 + m)(1 + i) ÷ (1 + i + s) − 1, with i the market's own inflation
 *    figure, so the nominal return each mean stood for is unchanged (`withMarketMeans`, KTD6.6); and a BUILD OPTION
 *    (`inflationShift` on the stressed draft, which the runner hands the copy's table base) shrinks every dollar figure
 *    intake fixes in dollars: a pension without a full raise, a home sale's price paid and exclusion, a budget line at the
 *    same dollar amount and the HSA catch-up (KTD6.3, KTD6.4). Social Security, spending and every indexed figure keep
 *    their real value: the engine runs in today's dollars. A figure printed for a year after the plan's first year is
 *    already in dollars, so it loses the shift's years up to its own. No offer gate: every plan a stress runs on prices tax, so it
 *    always has frozen tax lines to act on.
 *
 * A stress with nothing to act on is REFUSED BY NAME: no benefit to scale, no out-of-pocket figure to raise, no one under
 * 65 with a marketplace quote, a plan already on current law, or, for a drop, no stocks to drop, or a run that charges no health premium. "At retirement" is refused
 * too where it has no year of its own: nobody still works (the plan has no stop year), or the stop year is the plan's first
 * year, where it would be Market drop now again (both carry a year apart, so the engine never sees one year named twice).
 *
 * THE PLAN'S FACTS (KTD7): two gates need what only the plan AS COMPILED knows, never the draft: whether the run holds any
 * stocks (`stockWeight`, the household's blend collapsed) and the stop offset (only a date route's committed answer has
 * one). Both come from the committed answer's own table base (`planFacts`), read once by the page's hook and again by the
 * runner's core from the same base, so a refused stress never starts a run and Combined never waits on one. The refusal
 * lives here, where the household chooses, never in the engine (insight 203): the engine refuses only a malformed list.
 *
 * ONE TABLE (the engine-stresses plan's KTD8, docs/plans/features/engine-stresses-build-spec.md): every stress site reads
 * `STRESS_IDS` (the page's order) and the records keyed by it (`STRESS_RANGES` here; the words and colours in
 * `stressView.ts`, typed so a new id fails typecheck until each has its entry), so a new stress is one more entry and its
 * writer, never an edit to the hook, the settings, the tray or the tests that count bars.
 *
 * COMBINED'S ORDER IS NOT THE PAGE'S (KTD9): `STRESS_COMPOSITION_ORDER` is the order Combined writes in. The draft writers
 * write the copy's draft (they touch disjoint fields, so their order among themselves never matters); the copy is then
 * built (`copyRunFor`), and only then does each params edit run, in that order, on the built params. The market edits
 * compose lower returns first (it subtracts its points), then higher inflation's form on the result, whatever the page
 * shows first.
 *
 * WHICH CAN READ ABOVE BASELINE (the plan's R9): Social Security, lower returns, both market drops, higher taxes, a longer life, higher inflation and health premiums. A smaller benefit is
 * less income, and less income can drop a year under a line where a cost tied to income jumps (current law's marketplace
 * discount ends whole past its limit; Medicare's income surcharge rises in steps), saving more than the benefit lost.
 * Every smooth effect of the cut (tax on the benefit, the discount's slope) saves less than it costs. Lower returns and
 * the drops reach the same lines another way: smaller savings pay smaller required withdrawals (each is the balance over
 * a divisor) and less investment income (the taxable account's yield is a share of its balance), so a year's income can
 * fall under one of those lines too. Higher taxes shrinks the savings the same way (each year's bigger tax is drawn from
 * them); its own year's bigger draw only adds income, so the smaller savings are its one way up. The other two only add costs or take a discount away: a higher out-of-pocket figure
 * is more spending, drawn from savings as more income, never less; and at every income current law's discount is no
 * larger than the bigger discount it replaces. A longer life rises only for a couple: its deaths come later, so more of
 * the years are lived as a couple (two benefits, joint brackets, the couple's spending against a survivor's share), which
 * can cost the savings less than the same years alone. One person's longer life only adds years to fund at the end,
 * after every year it already had, so it can only lower the count. Higher inflation shrinks every cost fixed in dollars (a
 * payment that stays the same amount costs less in today's dollars each year), and its smaller savings and a pension
 * losing value faster can drop a year's income under one of those lines too. Dearer health premiums raise the benchmark by the
 * same share, so for a household whose own plan costs less than the benchmark the discount grows by more than its premium;
 * and they shrink the savings, the way above.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { budgetYearZeroFullTotal } from '@budget/budgetToSpending'
import type { ScenarioDraft } from '@store/memoryModel'
import { firstYearWithNoPay, stopYearOf } from '@engine/benefitYear'
import { isPricedState, type PricedState } from '@engine/constants/stateTax'
import type { LedgerYearRow, SimulationParams, StockShock, WorkingYearCostV3 } from '@shared/model'
import { countedPia, cutBenefit } from './benefitCut'
import { CASH_SHOWN_FROM } from './householdMix'
import { cobraIsOver, marketplaceDiscountApplies, nobodyOnMarketplace } from './intakeMap'
import { coverPriced, marketplaceFigures, otherCoverPrice } from './marketplaceFigures'
import { investingCostOf } from './ownRates'
import { holdFigureAnswered } from './spendingStyle'
import { withEnhancedSubsidies } from './whatIf'

/** The stresses, in the page's order (after Baseline; Combined last): RightCapital's, the drops first. */
export const STRESS_IDS = ['drop-now', 'drop-at-retirement', 'higher-taxes', 'social-security', 'longer-life', 'higher-inflation', 'out-of-pocket', 'subsidy-rules', 'health-premiums', 'lower-returns'] as const
export type StressId = (typeof STRESS_IDS)[number]

/** The order Combined writes its stresses in (KTD9; the module header): every id once. Higher inflation's market edit right
 *  after lower returns' (KTD9: lower returns subtracts its points, then inflation's form runs on the result). The drops
 *  last: each appends its own entry to the run's one list of drops, after the market edits. */
export const STRESS_COMPOSITION_ORDER: readonly StressId[] = ['social-security', 'out-of-pocket', 'health-premiums', 'subsidy-rules', 'lower-returns', 'higher-inflation', 'higher-taxes', 'longer-life', 'drop-now', 'drop-at-retirement']

/** The market drops: a stress whose offer needs the plan's stocks. */
export type DropStressId = 'drop-now' | 'drop-at-retirement'

/** What the offer gates read off the plan AS COMPILED (the module header's "the plan's facts"): the run's stock share, the
 *  stop offset its own run is built at (undefined where nobody still works: the spine), and the state whose income tax the
 *  run prices (undefined where it prices none: higher taxes' reach). */
export interface StressPlanFacts {
  readonly stockWeight: number
  /** Present only on a plan whose mix shifts and that has a stop year after its first: the stock share the savings hold as
   *  that year opens, the share of the year before it (a drop falls on what is held, before the year's own re-split). */
  readonly stockWeightAtStop?: number
  /** Present only where the plan holds no stocks today and its mix adds some later. */
  readonly stocksLater?: true
  readonly stopOffsetYears: number | undefined
  /** Present only where one of them keeps working past that stop: the first year nobody works, in years from the plan's first. */
  readonly lastStopOffsetYears?: number
  /** Present only where Retirement expenses start at the first of two stops: from then on the run prices Pennsylvania's tax on
   *  pay itself. */
  readonly spendsFromFirst?: true
  /** Present only where someone stops partway through the plan's first year: that year is then a working one, in part. */
  readonly worksPartOfFirstYear?: true
  readonly pricedState: PricedState | undefined
  /** Present only where the run counts a long-term care cost for anyone. */
  readonly careCost?: true
  /** Present only where the run prices no health cover at all (`overlay.healthcareEnabled`, which every premium it charges
   *  needs: Medicare's, the marketplace's and a working year's cost): health premiums has nothing to raise. */
  readonly noHealthPremiums?: true
}

/** Does the run hold stocks in any year (a mix that shifts can add some to a plan that holds none today)? */
const holdsStocksEver = (params: SimulationParams): boolean => params.stockWeight > 0 || (params.stockWeightByYear?.some((w) => w > 0) ?? false)

const stockWeightAtStop = (params: SimulationParams, stopOffsetYears: number | undefined): { readonly stockWeightAtStop?: number } => {
  const share = stopOffsetYears !== undefined && stopOffsetYears > 0 ? params.stockWeightByYear?.[stopOffsetYears - 1] : undefined
  return share === undefined ? {} : { stockWeightAtStop: share }
}

/** The facts from the plan's own table base: its built params and the stop offset it was built at (the one derivation the
 *  page's hook and the runner's core both read). The state is the BUILT overlay's, roster-filtered (an absent field,
 *  `'elsewhere'` and an unbuilt roster state price none), never the draft's (insight 081). */
export const planFacts = (params: SimulationParams, stopOffsetYears: number | undefined): StressPlanFacts => {
  const state = params.overlay?.retirementState
  const last = Math.max(...params.people.map((p) => p.retirementAge - p.currentAge))
  const stocksLater = !(params.stockWeight > 0) && holdsStocksEver(params)
  return { stockWeight: params.stockWeight, ...stockWeightAtStop(params, stopOffsetYears), ...(stocksLater ? { stocksLater: true as const } : {}), stopOffsetYears, ...(stopOffsetYears !== undefined && last > stopOffsetYears ? { lastStopOffsetYears: last } : {}), ...(params.overlay?.accumulation?.retirementSpending !== undefined ? { spendsFromFirst: true as const } : {}), ...(params.people.some((p) => stopYearOf(p) === 0 && p.stopYearMonths !== undefined) ? { worksPartOfFirstYear: true as const } : {}), pricedState: state !== undefined && isPricedState(state) ? state : undefined, ...(params.longTermCare !== undefined ? { careCost: true as const } : {}), ...(params.overlay?.healthcareEnabled !== true ? { noHealthPremiums: true as const } : {}) }
}

/** Which part of a state's income tax higher taxes can't raise on this plan, or null where it raises all of it: a state the
 *  run prices none of, or Pennsylvania's tax on pay in the working years (a working plan with a stop after its first January 1,
 *  whose working years leave that tax to the household's own figure: up to the first stop alone, where Retirement expenses
 *  start there). North Carolina, Florida and a retired Pennsylvania
 *  plan are raised whole. */
export function taxStressUnreached(facts: StressPlanFacts): 'state-unpriced' | 'pennsylvania-pay' | null {
  if (facts.pricedState === undefined) return 'state-unpriced'
  const until = facts.spendsFromFirst === true ? facts.stopOffsetYears : (facts.lastStopOffsetYears ?? facts.stopOffsetYears)
  if (facts.pricedState === 'PA' && until !== undefined && (until > 0 || facts.worksPartOfFirstYear === true)) return 'pennsylvania-pay'
  return null
}

/** What each size is a share of, in the plan's own figures (the tray's line under each sized row; D7's "in their own
 *  numbers", the register's *Stress Test's 2026-12-09 Caddie leftovers…* (b)). Read from the two places the writers read: the
 *  plan's built params (the opening savings and the stock share a drop acts on, `simulate`'s opening state; the market's
 *  own average returns and inflation figure) and the committed draft (the statement figures, the out-of-pocket figure, and
 *  whether a working year's figure rises with it). A longer life has no figure here: its base is each drawn lifespan. */
export interface StressBases {
  /** The plan's opening savings, every entered account (`initialPortfolio`; the overlay's buckets and any inherited IRAs
   *  sum to it, `validateParams`). */
  readonly savings: number
  readonly stockWeight: number
  /** The share a drop at retirement falls on, on a plan whose mix shifts ({@link StressPlanFacts.stockWeightAtStop}). */
  readonly stockWeightAtStop?: number
  /** The market's average yearly returns after inflation, and its inflation figure, as fractions. */
  readonly stockMean: number
  /** What investing costs is already off both averages. PRESENT only where the plan holds a cost. */
  readonly afterCosts?: true
  readonly bondMean: number
  readonly inflation: number
  /** What the plan's cash earns a year after inflation; absent on a run that holds none a page speaks of (`CASH_SHOWN_FROM`). */
  readonly cashReturn?: number
  /** Each figure the Social Security writer scales, as the plan counts it (`countedPia`: the statement's, less the plan's
   *  own cut): a year's benefit at full retirement age (the intake asks the monthly figure and stores it times 12), those
   *  above $0, in the plan's order. */
  readonly statementFigures: readonly number[]
  /** The plan is one person's. PRESENT only there. */
  readonly forOne?: true
  /** The plan's own Social Security cut, where it has one: the figures above are then no longer the ones entered. */
  readonly planCutPct?: number
  /** The out-of-pocket figure the medical writer raises, where the plan has one. */
  readonly outOfPocket: number | undefined
  /** The medical rise also lands on a working year's figure: the RUN carries W (the built params', never the draft's: an
   *  all-retired draft can hold a stored W its run never reads, insight 132). */
  readonly raisesWorkingYear: boolean
  /** The household's marketplace premium a month at today's ages and prices, before the discount (`marketplaceFigures`:
   *  typed, or B9's own price, which `estimated` marks), where the run charges one. */
  readonly marketplacePremium?: { readonly monthly: number; readonly estimated: boolean }
  /** COBRA, a former employer's plan and any other plan off the marketplace, together, a month at today's prices. */
  readonly otherCoverPremiums?: number
  /** The premiums inside a working year's cost, a year, where the run carries that cost and the household entered them
   *  apart. Absent beside `raisesWorkingYear`, the cost is one total whose premiums the stress can't reach. */
  readonly workingPremiums?: number
  /** The plan's savings at the opening of its stop year in the middle future, in today's dollars (the answer's own fan,
   *  `stressPlan`), where the plan has a stop year after its first and its answer drew a fan at it: what "at retirement"
   *  drops a share of. Absent, that line says nobody can know the figure and sizes the drop on today's stocks. */
  readonly stopYearSavings?: number
  /** The tax the plan's own run charges in its first year, with that year: what higher taxes raises a share of, in the
   *  household's own dollars (`firstYearTaxOf`, off the committed answer's year-by-year rows once they land: they are a run
   *  of their own, so the shell adds this after `stressBases`). Absent until then, and where the year charges no tax: the
   *  line keeps its worked example. */
  readonly firstYearTax?: FirstYearTax
}

/** A plan's first-year tax ({@link StressBases.firstYearTax}). */
export interface FirstYearTax {
  /** The calendar year of the plan's first row. */
  readonly year: number
  /** Every tax the run charges that year, in today's dollars: all of them rise with the stress. */
  readonly tax: number
  /** The figure holds a pay check's payroll tax (a working year), so the line says so. */
  readonly payroll: boolean
  /** The state income tax the figure leaves out, as the run does (`taxStressUnreached`): a state the tool prices none of,
   *  or Pennsylvania's tax on pay where the year is a working one. The line names it: "your plan's tax" with a state's
   *  tax missing would read low. */
  readonly leavesOut: 'state-unpriced' | 'pennsylvania-pay' | null
  /** Present only where the plan counts a long-term care cost: another future's first year can be taxed on more, so the
   *  line says whose figure it is ({@link firstYearTaxOf}). */
  readonly steadyOnly?: true
}

/** A plan's first-year tax is named only from this many dollars up: under it the year is all but untaxed (a year funded
 *  from savings already taxed), and the smallest slider's rise (5%) would be under $5, too small to print apart. */
export const FIRST_YEAR_TAX_FLOOR = 100

/**
 * The tax a plan's run charges in its first year, off its own year-by-year rows (the register's *Stress Test's
 * 2026-12-09 Caddie leftovers…* (b2)): the income tax the portfolio pays (`taxPaid`) and, in a working year, the pay
 * check's own income tax and payroll tax (`LedgerWorkingYear`), which is every tax `taxRateFactor` multiplies (the module
 * header's HIGHER TAXES). THE FIRST YEAR, because on a plan with no long-term care cost its tax is the same in every future:
 * the year's withdrawals come before its returns, so no market and no lifespan has moved anything yet (measured 2026-12-10
 * through the table's own two requests: the steady and the rough market's first rows agree to the cent on fourteen seeds,
 * and differ from the second year on). So the line names a figure of the plan's, never one future's. A CARE COST ENDS THAT:
 * it is charged in the last years of each life (`careCostForYear`, `@engine/longTermCare`), so a future with a short life
 * pays it in the first year, takes more out of savings and can owe more tax. There the figure is the steady market's alone,
 * and `steadyOnly` has the line say so. Null where the rows hold no first year, the
 * money ran out in it, it charges under {@link FIRST_YEAR_TAX_FLOOR}, or the rows are the essentials-only pass and the
 * year is a retired one (`essentialsOnly`: that pass withdraws for essentials alone, so its tax is not the plan's; a
 * working first year is the same on both passes). `facts` are the plan's as compiled: what the figure leaves out.
 */
export function firstYearTaxOf(rows: readonly LedgerYearRow[], startCalendarYear: number, facts: StressPlanFacts, essentialsOnly: boolean): FirstYearTax | null {
  const first = rows.find((r) => r.t === 0)
  if (first === undefined || first.ranOut) return null
  const working = first.workingYear !== undefined
  if (essentialsOnly && !working) return null
  const payroll = Math.max(0, first.workingYear?.payrollTax ?? 0)
  const tax = Math.max(0, first.taxPaid) + Math.max(0, first.workingYear?.taxOnOutsideIncome ?? 0) + payroll
  if (tax < FIRST_YEAR_TAX_FLOOR) return null
  const unreached = taxStressUnreached(facts)
  return { year: startCalendarYear, tax, payroll: payroll >= 1, leavesOut: unreached === 'pennsylvania-pay' && !working ? null : unreached, ...(facts.careCost === true ? { steadyOnly: true as const } : {}) }
}

/** Does the run charge a working year's cost in any year: it carries W, someone works in its first year (a run stopping on
 *  its first January 1 carries W and has no working year), and Retirement expenses don't start that same January. */
const chargesWorkingCost = (params: SimulationParams): boolean => {
  const acc = params.overlay?.accumulation
  return acc?.workingYearCostReal !== undefined && params.people.some((p) => firstYearWithNoPay(p) > 0) && (acc.retirementSpending === undefined || acc.retirementSpending.fromYear > 0 || acc.retirementSpending.monthsBefore !== undefined)
}

/** What health premiums raises, in the household's own figures ({@link StressBases}). */
function premiumBases(draft: ScenarioDraft, params: SimulationParams): Pick<StressBases, 'marketplacePremium' | 'otherCoverPremiums' | 'workingPremiums'> {
  const { enrolled } = marketplaceFigures(draft)
  // A plan's own price is there too where no year charges it: COBRA that is over, or a run with no cover before 65.
  const chargesCover = params.overlay?.enrolledPremium?.some((p) => p > 0) === true
  // Prices left over from before nobody was on the marketplace are charged in no year.
  const charged = enrolled !== undefined && !nobodyOnMarketplace(draft) && chargesCover
  const other = !chargesCover ? 0 : draft.people.reduce((sum, _, i) => sum + (coverPriced(draft, i) && !cobraIsOver(draft, i as 0 | 1) ? (otherCoverPrice(draft, i) ?? 0) : 0), 0)
  const w = draft.workingYearCost
  return {
    ...(other > 0 ? { otherCoverPremiums: other } : {}),
    ...(charged ? { marketplacePremium: { monthly: enrolled, estimated: draft.health.enrolledPremiumMonthlyToday === undefined } } : {}),
    ...((chargesWorkingCost(params) || (params.overlay?.accumulation?.retirementSpending?.premiumsReal ?? 0) > 0) && w?.kind === 'entered' && w.premiumsReal !== undefined ? { workingPremiums: w.premiumsReal } : {}),
  }
}

export const stressBases = (draft: ScenarioDraft, params: SimulationParams, stopYearSavings?: number, stopOffsetYears?: number): StressBases => ({
  savings: params.initialPortfolio,
  stockWeight: params.stockWeight,
  ...stockWeightAtStop(params, stopOffsetYears),
  stockMean: params.market.stock.mean,
  ...(investingCostOf(draft) === undefined ? {} : { afterCosts: true as const }),
  bondMean: params.market.bond.mean,
  inflation: params.market.inflation.mean,
  ...(params.cash !== undefined && Math.max(params.cash.weight, ...(params.cash.weightByYear ?? [])) >= CASH_SHOWN_FROM ? { cashReturn: params.cash.realReturn } : {}),
  // As the plan counts them: a stress on a plan with a cut of its own is a cut on top of a cut.
  statementFigures: [...draft.people.map((p) => p.pia ?? 0), draft.forOne?.record?.pia ?? 0].map((pia) => countedPia(draft, pia)).filter((pia) => pia > 0),
  ...(draft.people.length === 1 ? { forOne: true as const } : {}),
  ...(draft.socialSecurityCutPct !== undefined ? { planCutPct: draft.socialSecurityCutPct } : {}),
  outOfPocket: (draft.health.oopMedicalAnnual ?? 0) > 0 ? draft.health.oopMedicalAnnual : undefined,
  raisesWorkingYear: chargesWorkingCost(params),
  ...premiumBases(draft, params),
  ...(stopYearSavings !== undefined ? { stopYearSavings } : {}),
})

/** Each sized stress's slider: its bounds, step and the size it starts at, every value a whole number in the slider's own
 *  unit (RC11's two are percents of an input; the pilot's call, RC11). A stress with no entry is a switch, with no size.
 *  LOWER RETURNS is in percentage points (the pilot's call, the engine-stresses plan's U2, R10): it starts at 1, the size
 *  RightCapital's inflation row starts at, since its own asset-return start did not survive the screenshots; it tops out
 *  at 3, where a 50/50 mix of the production market (about 3% a year after inflation, `productionMarket`'s docblock)
 *  earns about nothing after inflation for the whole plan. Past that the bar stops being a stress anyone plans against.
 *  THE MARKET DROPS are percents of the stocks held, 5 to 50 in steps of 5, each starting at 20 (the pilot's call, the
 *  engine-stresses plan's U3, R10): 20 is RightCapital's own start for "now" (its tray, ref §2.13), and "at retirement"
 *  starts where "now" does so the two bars compare; 50 is about the deepest calendar-year fall US stocks have taken (1931),
 *  and a drop past it reads as an end of markets, not a stress.
 *  A LONGER LIFE is in whole years, 1 to 10, starting at 5 (the pilot's call, the plan's U4, R10): 5 is RightCapital's own
 *  start ("5 yrs. longer", its tray, ref §2.13), and 10 is twice it (U9 sized the tray's cell for "10 years longer"). The
 *  life table's last age (KTD4's cap) almost never binds inside the range: of 4,000 drawn deaths, 0 at 5 years and 5 at 10
 *  on `retired`, 1 and 8 on `health` (measured 2026-12-08, U4), so each figure moves nearly every death by what it names.
 *  HIGHER TAXES is a percent of every tax, 5 to 20 in steps of 5, starting at 20 (the pilot's call, the plan's U5, R10,
 *  KTD5): 20 is RightCapital's own worked example ("For example, if the client is paying $20,000/yr in taxes, a 20% higher
 *  tax stress will increase the tax expense to $24,000."), and it is also the top, so the slider can only make the stress milder: the engine proves its tax solve
 *  converges up to a factor of 1.2 (`ENGINE_MAX_TAX_RATE_FACTOR`; about 28% is the contraction's own edge, and 20% keeps
 *  the proof's margin).
 *  HIGHER INFLATION is in percentage points, 1 to 3, starting at 1 (the pilot's call, the plan's U6, R10): 1 is RightCapital's
 *  own start ("higher by 1%", its tray, ref §2.13), and 3 matches lower returns' top, where the real means fall about as
 *  far as lower returns' 3 points take them; past it a whole plan lived at 5½% inflation every year reads as a different
 *  economy, not a stress. The engine refuses a shift above 3 points (`ENGINE_MAX_INFLATION_SHIFT`), where Combined's tax
 *  solve is proven with higher taxes at its top. */
export const STRESS_RANGES = {
  'drop-now': { min: 5, max: 50, step: 5, start: 20 },
  'drop-at-retirement': { min: 5, max: 50, step: 5, start: 20 },
  'social-security': { min: 5, max: 50, step: 5, start: 20 },
  'out-of-pocket': { min: 10, max: 200, step: 10, start: 50 },
  // Percent of every premium (2026-12-24): starts where the drops, higher taxes and Social Security do, so the bars compare;
  // the top is every premium doubled. A slider's size, never a forecast of what premiums will do.
  'health-premiums': { min: 10, max: 100, step: 10, start: 20 },
  'lower-returns': { min: 1, max: 3, step: 1, start: 1 },
  'longer-life': { min: 1, max: 10, step: 1, start: 5 },
  'higher-taxes': { min: 5, max: 20, step: 5, start: 20 },
  'higher-inflation': { min: 1, max: 3, step: 1, start: 1 },
} as const
export type SizedStressId = keyof typeof STRESS_RANGES
export type SwitchStressId = Exclude<StressId, SizedStressId>
/** The sized stresses, in the page's order. */
export const SIZED_STRESS_IDS: readonly SizedStressId[] = STRESS_IDS.filter((id): id is SizedStressId => id in STRESS_RANGES)

export const isSizedStress = (id: StressId): id is SizedStressId => id in STRESS_RANGES

/** One chosen stress and its size (the stocks held fall `size`% at the opening of its year; every tax charged is `size`%
 *  higher; Social Security pays `size`% less, from the start; everyone lives `size` years longer; prices rise `size`
 *  points faster every year; every health premium costs `size`% more; out-of-pocket medical costs run `size`% higher; stocks, bonds and cash each earn `size` points less
 *  every year, on average), or a switch (the ACA subsidy rules to current law). */
export type StressChoice = { readonly id: SizedStressId; readonly size: number } | { readonly id: SwitchStressId }

/** Why a stress cannot run on this plan, by name. */
export type StressRefusal =
  | { readonly kind: 'no-benefit' }
  /** The out-of-pocket card is blank. Reached only with NO budget: under a governing budget a blank card is a fact the
   *  answer waits for (`missingRequiredFacts`), so no plan with one has bars to stress. */
  | { readonly kind: 'no-out-of-pocket' }
  /** The household answered $0: nothing to raise. */
  | { readonly kind: 'out-of-pocket-zero' }
  | { readonly kind: 'no-marketplace-years' }
  /** Someone is under 65, and their cover is another plan at full price: no discount to change. */
  | { readonly kind: 'no-marketplace-cover' }
  | { readonly kind: 'already-current-law' }
  /** The run charges no health premium of any kind. */
  | { readonly kind: 'no-health-premiums' }
  /** A drop on a run holding no stocks (its id, so each drop's line names its own bar). */
  | { readonly kind: 'no-stocks'; readonly id: DropStressId }
  /** A drop now on a plan holding no stocks yet, whose mix adds some later. */
  | { readonly kind: 'no-stocks-yet'; readonly id: DropStressId }
  /** A drop at retirement on a plan whose mix holds no stocks as its stop year opens. */
  | { readonly kind: 'no-stocks-at-stop' }
  /** "At retirement" where nobody still works: the plan has no stop year. */
  | { readonly kind: 'no-work-years' }
  /** "At retirement" where the stop year is the plan's first: it would be Market drop now again. */
  | { readonly kind: 'stops-this-year' }
  | { readonly kind: 'size-outside-range'; readonly id: SizedStressId; readonly size: number }

/** A params edit: the copy's BUILT params in, a new object out (never a write to the one handed in). */
export type ParamsEdit = (params: SimulationParams) => SimulationParams

/** A stress written on a copy: its draft, and, for a stress the draft can't carry, the edit of the copy's built params
 *  (`DraftCopy.editParams`, KTD1; the runner applies it after the copy's table base) and higher inflation's build option
 *  (`DraftCopy.inflationShift`, the points as a fraction, which the runner hands the copy's table base), or its refusal by
 *  name. */
export type StressedDraft =
  | { readonly ok: true; readonly draft: ScenarioDraft; readonly editParams?: ParamsEdit; readonly inflationShift?: number }
  | { readonly ok: false; readonly refusal: StressRefusal }

/**
 * The params with a NEW market whose stock and bond means, and the return cash earns, are each `f` of the plan's (KTD2; the plan's U6 reuses it for
 * higher inflation's returns, KTD6.6): the spreads, the correlation and every other field as they were. The market the
 * params point at is the shared `productionMarket.value`, so it is copied, never written.
 */
export function withMarketMeans(params: SimulationParams, f: (mean: number) => number): SimulationParams {
  const m = params.market
  return {
    ...params,
    market: { ...m, stock: { ...m.stock, mean: f(m.stock.mean) }, bond: { ...m.bond, mean: f(m.bond.mean) } },
    ...(params.cash !== undefined ? { cash: { ...params.cash, realReturn: f(params.cash.realReturn) } } : {}),
  }
}

/** A dollar figure snapped to the cent (the grain the engine reads a benefit at). */
const cents = (x: number): number => Math.round(x * 100) / 100

/** Each size's arithmetic, one home: the writers below run it, and the tray's line under each row prints it
 *  (`stressView.ts`' `sizeBase`), so the words can never name a figure the run did not use. */
/** An out-of-pocket figure running `size`% higher. */
export const raisedOutOfPocket = (was: number, size: number): number => cents(was * (1 + size / 100))
/** A health premium costing `size`% more. */
export const raisedPremium = (was: number, size: number): number => cents(was * (1 + size / 100))
/** An average return after inflation with `points` percentage points taken off it. */
export const loweredMean = (mean: number, points: number): number => mean - points / 100
/** An average return after inflation once prices rise `points` faster and the return in dollars stays put (KTD6.6). */
export const inflatedMean = (mean: number, inflation: number, points: number): number => ((1 + mean) * (1 + inflation)) / (1 + inflation + points / 100) - 1

/** Higher taxes' factor on every rate the run charges: 1 plus the share (KTD5). */
export const taxFactor = (size: number): number => 1 + size / 100
/** A tax bill at the same income under higher taxes: the factor times it. The run's own bill sits close to it, never
 *  exactly on it: usually a little above for a year paid from savings (the extra tax is itself drawn, and a pre-tax draw
 *  is taxed too: up to 4.3% over at 20% across the retired seeds, measured 2026-12-10), and a hair under on a plan that
 *  fills to an income line (each extra dollar drawn pushes a conversion dollar out: `healthline`, 0.1% under). A working
 *  year's tax on pay is this figure. */
export const raisedTax = (tax: number, size: number): number => tax * taxFactor(size)
/** The dollars a `size`% drop takes from stocks that are `stockWeight` of `savings` (the plan's first year: `simulate`
 *  opens with exactly that split). The drop is also the year's whole stock return in that year's dollars, so in today's
 *  dollars the stocks lose the year's inflation on top (`shockYearStockReturn`): the line says stocks earn nothing more
 *  that year. */
export const stockDropDollars = (savings: number, stockWeight: number, size: number): number => stockWeight * savings * (size / 100)

const inRange = (id: SizedStressId, size: number): boolean => {
  const r = STRESS_RANGES[id]
  return Number.isInteger(size) && size >= r.min && size <= r.max
}

/** Does a drop at retirement find stocks to fall on: the share held as the stop year opens, or the plan's one share. */
export const dropAtStopHasStocks = (facts: StressPlanFacts): boolean => (facts.stockWeightAtStop ?? facts.stockWeight) > 0

const noStocks = (facts: StressPlanFacts, id: DropStressId): StressRefusal => ({ kind: facts.stocksLater === true ? 'no-stocks-yet' : 'no-stocks', id })

/** Whether a stress can run on this plan, or why not: the draft for the stresses it can judge, the plan's compiled facts
 *  for the ones it can't (the module header). One case per id (a new id fails typecheck here until it has one). */
export function stressOffer(draft: ScenarioDraft, id: StressId, facts: StressPlanFacts): StressRefusal | null {
  switch (id) {
    case 'drop-now':
      return facts.stockWeight > 0 ? null : noStocks(facts, id)
    case 'drop-at-retirement':
      // No stocks first: with nothing to drop, "now" is refused too, so this line never points there.
      // A mix that shifts is judged on the share it holds as the stop year opens, whatever it holds today.
      if (facts.stockWeightAtStop !== undefined) {
        if (facts.stockWeightAtStop > 0) return null
        // None as that year opens: said of that year wherever the plan holds stocks in another one.
        return facts.stockWeight > 0 || facts.stocksLater === true ? { kind: 'no-stocks-at-stop' } : noStocks(facts, id)
      }
      if (!(facts.stockWeight > 0)) return noStocks(facts, id)
      if (facts.stopOffsetYears === undefined) return { kind: 'no-work-years' }
      return facts.stopOffsetYears > 0 ? null : { kind: 'stops-this-year' }
    case 'social-security':
      return [...draft.people.map((p) => p.pia ?? 0), draft.forOne?.record?.pia ?? 0].some((pia) => countedPia(draft, pia) > 0) ? null : { kind: 'no-benefit' }
    case 'out-of-pocket': {
      // A blank card and an answered $0 are different refusals: one is a number the tool lacks, the other the household's
      // own answer (insight 172's second extension: a missing figure never shares words with "doesn't apply").
      const figure = draft.health.oopMedicalAnnual
      if (figure === undefined) return { kind: 'no-out-of-pocket' }
      return figure > 0 ? null : { kind: 'out-of-pocket-zero' }
    }
    case 'subsidy-rules':
      if (!marketplaceDiscountApplies(draft)) return { kind: nobodyOnMarketplace(draft) ? 'no-marketplace-cover' : 'no-marketplace-years' }
      return draft.enhancedSubsidies === true ? null : { kind: 'already-current-law' }
    case 'health-premiums':
      return facts.noHealthPremiums === true ? { kind: 'no-health-premiums' } : null
    case 'longer-life':
      // Every run intake builds samples lifespans (`buildParams`' `longevityMode: 'sampled'`), so there is always a life to
      // lengthen; the engine refuses a fixed-horizon run carrying one (KTD4), which intake never builds.
      return null
    case 'lower-returns':
      // Every run holds a market (`buildParams` writes it into each): a plan holding no savings reads the same count under
      // this stress, which R9's grouped line names, never a stress that helps.
      return null
    case 'higher-taxes':
      // Every plan a stress runs on prices tax (the module header), so there is a tax to raise; a year that owes none reads
      // the same, which R9's grouped line names.
      return null
    case 'higher-inflation':
      // Every plan a stress runs on prices tax, so it carries the frozen tax lines a faster price rise shrinks, and every run
      // holds a market whose real returns fall (the module header).
      return null
  }
}

/** W, the pay check's yearly cost, raised by `dollars` of medical (its own figure, whichever kind it is). An itemized one
 *  raises its medical part with the total, so the parts still add up to it (his sit-down's note 30). */
function raisedW(w: WorkingYearCostV3, dollars: number): WorkingYearCostV3 {
  if (w.kind === 'confirmed') return { ...w, quotedReal: cents(w.quotedReal + dollars) }
  const raised = { ...w, amountReal: cents(w.amountReal + dollars) }
  return w.itemized === undefined ? raised : { ...raised, itemized: { ...w.itemized, medicalReal: cents(w.itemized.medicalReal + dollars) } }
}

/** W with the premiums inside it `size`% higher: the part and the total rise by the same dollars, so an itemized cost still
 *  adds up (the codec refuses it otherwise). A cost held as one total has no premium part: handed back as it was. */
function raisedPremiums(w: WorkingYearCostV3, size: number): WorkingYearCostV3 {
  if (w.kind !== 'entered' || w.premiumsReal === undefined) return w
  const now = raisedPremium(w.premiumsReal, size)
  // The part taken from pay before tax rises with the premiums it is part of. No rounding: it may never pass them.
  const pretax = w.pretaxPremiumsByPerson?.map((x) => (w.premiumsReal! > 0 ? (x * now) / w.premiumsReal! : x))
  return { ...w, premiumsReal: now, amountReal: cents(w.amountReal + now - w.premiumsReal), ...(pretax !== undefined ? { pretaxPremiumsByPerson: pretax } : {}) }
}

/** The run with every premium it is handed, and the ones the engine prices, `factor` times what they were. */
function withDearerPremiums(params: SimulationParams, factor: number): SimulationParams {
  const o = params.overlay
  if (o === undefined) return params
  const dearer = (xs: readonly number[]): number[] => xs.map((x) => x * factor)
  return {
    ...params,
    medicarePremiumFactor: factor,
    overlay: {
      ...o,
      ...(o.enrolledPremium !== undefined ? { enrolledPremium: dearer(o.enrolledPremium) } : {}),
      ...(o.slcsp !== undefined ? { slcsp: dearer(o.slcsp) } : {}),
      // The prices a future with an early death builds its own lists from: left as they were, those futures would pay today's.
      ...(o.coverByFuture?.parts !== undefined
        ? {
            coverByFuture: {
              ...o.coverByFuture,
              parts: o.coverByFuture.parts.map((p) => ({
                ...p,
                marketplacePremium: dearer(p.marketplacePremium),
                marketplaceBenchmark: dearer(p.marketplaceBenchmark),
                ...(p.other !== undefined ? { other: { ...p.other, premium: dearer(p.other.premium) } } : {}),
              })),
            },
          }
        : {}),
      ...(o.medicareExtrasMonthly !== undefined ? { medicareExtrasMonthly: dearer(o.medicareExtrasMonthly) } : {}),
    },
  }
}

/** The params with one more stock drop: `shock` (its `drop` a fraction, at the opening of sim year `year`), after any the
 *  params already carry (Combined's other drop). A new list, never a write to the one handed in. */
const withStockDrop = (params: SimulationParams, shock: StockShock): SimulationParams => ({ ...params, stockShocks: [...(params.stockShocks ?? []), shock] })

/** One stress written on a copy of `draft`, or its refusal by name, judged on the plan's `facts` (the module header).
 *  Never writes `draft`. One case per id (a new id fails typecheck here until it has one). */
export function applyStress(draft: ScenarioDraft, choice: StressChoice, facts: StressPlanFacts): StressedDraft {
  const refusal = stressOffer(draft, choice.id, facts)
  if (refusal !== null) return { ok: false, refusal }
  if (choice.id !== 'subsidy-rules' && !inRange(choice.id, choice.size)) {
    return { ok: false, refusal: { kind: 'size-outside-range', id: choice.id, size: choice.size } }
  }
  switch (choice.id) {
    case 'drop-now': {
      // Percent of the stocks held, so 20 is a drop of 0.2; the plan's first year is sim year 0.
      const shock = { year: 0, drop: choice.size / 100 }
      return { ok: true, draft, editParams: (params) => withStockDrop(params, shock) }
    }
    case 'drop-at-retirement': {
      // The gate passed, so the stop offset is a year after the first.
      const shock = { year: facts.stopOffsetYears!, drop: choice.size / 100 }
      return { ok: true, draft, editParams: (params) => withStockDrop(params, shock) }
    }
    case 'social-security': {
      const size = choice.size
      // From the figure the plan counts. A plan with a cut of its own hands it over in that figure (the copy carries no cut
      // of its own), so the run is the tray's after-figure to the cent.
      const people = draft.people.map((p) => (p.pia === undefined ? p : { ...p, pia: cutBenefit(countedPia(draft, p.pia), size) }))
      const { socialSecurityCutPct: _counted, ...rest } = draft
      // On a plan for one, the late one's record pays the survivor benefit: the same cut reaches it, or the stress skips it.
      const record = draft.forOne?.record
      const forOne = draft.forOne === undefined || record === undefined ? {} : { forOne: { ...draft.forOne, record: { ...record, pia: cutBenefit(countedPia(draft, record.pia), size) } } }
      return { ok: true, draft: { ...rest, ...forOne, people: people as unknown as ScenarioDraft['people'] } }
    }
    case 'out-of-pocket': {
      const was = draft.health.oopMedicalAnnual!
      const now = raisedOutOfPocket(was, choice.size)
      const rise = now - was
      const health = { ...draft.health, oopMedicalAnnual: now }
      const spending = budgetGoverns(draft.budget)
        ? budgetYearZeroFullTotal(draft.budget, now)
        : draft.annualSpendingReal === undefined
          ? undefined
          : cents(draft.annualSpendingReal + rise)
      return {
        ok: true,
        draft: {
          ...draft,
          health,
          ...(spending !== undefined ? { annualSpendingReal: spending } : {}),
          // With a style and no budget, the part of the one figure that can't be cut holds the medical too, so it rises by the
          // same dollars: left as it was, the style could cut the very cost this stress adds. Under a budget the run reads the
          // raised medical itself as held (`spendingRuleBuild`).
          ...(draft.spendingStyle !== undefined && !budgetGoverns(draft.budget) && holdFigureAnswered(draft.holdFigureReal) ? { holdFigureReal: cents(draft.holdFigureReal + rise) } : {}),
          ...(draft.workingYearCost !== undefined ? { workingYearCost: raisedW(draft.workingYearCost, rise) } : {}),
        },
      }
    }
    case 'subsidy-rules':
      // The lever's shared writer, called directly: `applyBundle` would hand back exactly this draft (its arm never
      // refuses), and it takes the balances' year, a clock this switch never reads.
      return { ok: true, draft: withEnhancedSubsidies(draft, false) }
    case 'health-premiums': {
      const size = choice.size
      const w = draft.workingYearCost
      return {
        ok: true,
        draft: w === undefined ? draft : { ...draft, workingYearCost: raisedPremiums(w, size) },
        editParams: (params) => withDearerPremiums(params, 1 + size / 100),
      }
    }
    case 'longer-life': {
      const years = choice.size
      return { ok: true, draft, editParams: (params) => ({ ...params, lifespanShiftYears: years }) }
    }
    case 'lower-returns': {
      // Points, so a whole number in the slider's unit becomes a fraction of a return: 1 point is 0.01.
      const points = choice.size
      return { ok: true, draft, editParams: (params) => withMarketMeans(params, (mean) => loweredMean(mean, points)) }
    }
    case 'higher-taxes': {
      // A percent of every tax, so 20 is a factor of 1.2 on every rate (KTD5).
      const factor = taxFactor(choice.size)
      return { ok: true, draft, editParams: (params) => ({ ...params, taxRateFactor: factor }) }
    }
    case 'higher-inflation': {
      // Points, so 1 is a shift of 0.01 on every year's price rise. The returns don't follow (KTD6.6): each real mean moves
      // so the nominal return it stood for, at the market's own inflation figure, is unchanged. The build option and the
      // params edit carry the same shift, from this one choice.
      const points = choice.size
      const shift = points / 100
      return {
        ok: true,
        draft,
        inflationShift: shift,
        editParams: (params) => {
          const inflation = params.market.inflation.mean
          return withMarketMeans({ ...params, inflationShift: shift }, (mean) => inflatedMean(mean, inflation, points))
        },
      }
    }
  }
}

/** Every chosen stress at once (Combined), in the composition order (KTD9): the draft writers' edits on one draft, and every
 *  params edit composed into one, each run on the one before it; the first refusal by name. */
export function applyStresses(draft: ScenarioDraft, choices: readonly StressChoice[], facts: StressPlanFacts): StressedDraft {
  let d = draft
  let edit: ParamsEdit | undefined
  let inflationShift: number | undefined
  for (const id of STRESS_COMPOSITION_ORDER) {
    const choice = choices.find((c) => c.id === id)
    if (choice === undefined) continue
    const next = applyStress(d, choice, facts)
    if (!next.ok) return next
    d = next.draft
    if (next.inflationShift !== undefined) inflationShift = next.inflationShift
    const own = next.editParams
    if (own !== undefined) {
      const before = edit
      edit = before === undefined ? own : (params) => own(before(params))
    }
  }
  return {
    ok: true,
    draft: d,
    ...(edit !== undefined ? { editParams: edit } : {}),
    ...(inflationShift !== undefined ? { inflationShift } : {}),
  }
}
