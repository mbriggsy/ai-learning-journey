/*
 * src/ui/workbench/tableRun.ts — the year-by-year table's runs, from the store's committed answer (workbench plan
 * U7, KTD9).
 *
 * The table shows the run behind the answer it sits beside, so everything here is built from the COMMITTED answer's
 * own draft and its own date outcome (`answer.draft`, `answer.outcome`), never from the live draft: an edit made while
 * a date search is still running can never show new facts at the old date's offset. A run is asked for only on a
 * FINAL answer: a provisional date is never crowned as final (`docs/architecture.md`'s provisional-class rule), so the
 * table waits for the final tier, and until then any earlier rows stay, marked as updating.
 *
 * Each committed answer yields two requests on one base, one per view: the steady future and the rough one
 * (`steadyFuture`, `roughFuture`), each a one-path run of U2's named future with U3's ledger rows on the base's own
 * spending pass. They are cheap (one path), so both run up front and the view switch is one tap with no wait. The
 * account grouping (`base.sources`) and the people's names ride with the request, captured from the same draft that
 * compiled the run (insight 081): the composer never reads the live draft. A what-if's rows (U14, `whatIfRun.ts`) come
 * from the same core ({@link tableRequestsOn}), so the plan's rows and the what-if's are built by one piece of code.
 */
import { priceFrameOf } from '@intake/ownRates'
import { lumpAfterSale, salePaidLoans } from '@intake/saleCosts'
import { purchasesToCome } from '@intake/budgetForm'
import { comesEveryYear } from '@intake/purchases'
import { firstCheckYear, firstFullYear } from '@engine/birthMonth'
import { firstYearWithNoPay, stopYearOfOffsets } from '@engine/benefitYear'
import { payOverExemptAt, testStopsAt } from '@engine/earningsTest'
import { pretaxPremiumTermsOf, type PretaxPremiumTerms } from '@engine/pretaxPremium'
import { buildTableBase, hasOtherCover, loansPaidEarlyFor, workingYearLeftOverShownState, type AccountSources, type TableBase, type TableRoute } from '@intake/intakeMap'
import { workingYearStateTaxReading } from '@intake/workingYearQuote'
import { enteredStopOf, stopYearsOf, type EnteredStop, type StopYearWhich } from '@intake/stopYears'
import { LEFT_OVER_CARRIES, type LeftOverShownState } from '@intake/workingYearLeftOverState'
import { personOffsetsFor, priceShiftOfRun, steadyFuture } from '@engine/simulate'
import { priceShiftFor, type PriceShift } from '@engine/priceIndex'
import { holdsOwnRates, investingCostOf } from '@intake/ownRates'
import { roughFuture } from '@engine/reference/roughSequence'
import { careHomeSaleItem, careHomeStart } from '@engine/longTermCare'
import { careHomeSaleOf, inCareHome, longTermCareParams } from '@intake/longTermCare'
import { lifePayoutItem } from '@engine/lifeInsurance'
import { sampleDeathYearOffset, survivalToYear } from '@engine/longevity'
import { isPricedState } from '@engine/constants/stateTax'
import { lateSpouseYear, withLateSpouse } from '@engine/lateSpouse'
import type { EngineRunRequest } from '@store/runLanes'
import type { ModelAnswer } from '@store/memoryModel'
import { accountKindWords } from '@intake/accountKinds'
import { lineDisplayName } from '@intake/budgetLines'
import { laterStopFor, plannedStopYear, typedStopsFor, workingPeople } from '@intake/laterStop'
import { isRothLinePlan, planAsEntered, rothStretches, type AccountKind, type ConversionLine, type EnteredAccount, type LedgerAfterRunOut, type LedgerYearRow, type MarketAssumptions, type NamedFuture, type OneTimeInflowKind, type PersonInputs, type SimulationParams, type SpendingRule, type SpendingStyleKind, type WorkingYearLeftOverKind, type WorkingYearStateTaxReading } from '@shared/model'
import { lineYearAbsences, type LineAbsence } from '@intake/conversionLines'
import type { ScenarioDraft } from '@store/memoryModel'
import type { LongevityPerson } from '@engine/longevity'
import { copy, slots, type CopyKey, type EnteredStopWords, type StopTimes } from '../copy'
import { styleName } from '../spendingStyleName'

export type TableView = 'steady' | 'rough'

/** How the table speaks of one person (copy.ts's slot contract): the entered name, else "you" / "your spouse". */
export interface TablePerson {
  /** Column-header form: the name, or "You" / "Your spouse". */
  readonly label: string
  /** Mid-sentence form: the name, or "you" / "your spouse". */
  readonly mid: string
  /** "Sam’s", "your", "your spouse’s". */
  readonly possessive: string
  /** "Sam’s", "yours", "your spouse’s". */
  readonly pronoun: string
  /** The first person's fallback: the verb agrees with "you". */
  readonly you: boolean
  readonly currentAge: number
  /** This person's age in the last year they are alive in the table's future (both views share the lifespans). */
  readonly lastAge: number
  /** Their birth month, where it is in. */
  readonly birthMonth?: number
  /** The run splits the plan's first year at this person's 65th birthday (`OverlayParams.medicareMidFirstYear`). */
  readonly splitsFirstYear?: true
}

/** One inherited IRA as its run names it (the Act 5 plan's U13), in `OverlayParams.inheritedIras`' order, which is the
 *  order every row's `inherited` entries keep (`accountSources`' `inherited` list, `buildOverlay`). */
export interface TableInherited {
  /** Mid-sentence: "Alex’s IRA inherited in 2023", "your IRA inherited in 2023". */
  readonly name: string
  /** A column's header: the same words, the first letter capital. */
  readonly label: string
  /** The entered account's id: how the paired form finds one account in two runs (U17's pace columns). */
  readonly accountId?: string
}

/** The year the last of them stops work in, whole or part of it worked, or undefined on the all-retired route: every stop year
 *  a page prints that is not the first one. */
export const lastStopYear = (meta: Pick<TableMeta, 'route' | 'stopYear' | 'lastStop'>): number | undefined =>
  meta.route === 'spine' ? undefined : (meta.lastStop?.year ?? meta.stopYear)

/** The run's first retired year: the first year NOBODY works (the separate-stops build's U5), or undefined on the
 *  all-retired route. `stopYear` is the first stop, the date's year; a page that counts retired years, or a budget, reads
 *  this one instead. It is {@link lastStopYear}, or the year after it where a stop they entered leaves months of pay in that
 *  year (the typed ages' T13): a year with pay in it is never a year with no one working. */
export const firstRetiredYear = (meta: Pick<TableMeta, 'route' | 'stopYear' | 'lastStop' | 'noPayFrom'>): number | undefined =>
  meta.route === 'spine' ? undefined : (meta.noPayFrom ?? lastStopYear(meta))

/** Whether the first year's spending is the household's own figure: on the full pass, and in a working year on either pass (the engine
 *  prints W there, `simulate.ts`'s ledger row); the essentials after work are the tool's. Never where a stop they entered falls in that
 *  year: its figure holds both costs, and what the worked months leave after an estimated tax. */
export const spendingAsEntered = (meta: Pick<TableMeta, 'track' | 'route' | 'stopYear' | 'startCalendarYear'>, r: Pick<LedgerYearRow, 'workingYear'>): boolean =>
  r.workingYear === undefined ? meta.track === 'full' : !(meta.route === 'typed' && meta.stopYear === meta.startCalendarYear)

/** The first stop they entered, where it was in a year before this draft's first: the year they entered it for, the earliest
 *  where both have passed. `left`: who still works, as an index into the people. A move to a later year leaves this, and the plan
 *  then runs as stopped on that January 1 with no pay (the typed ages' T7), so no page may say work stops in that first year. */
export function stopPassedOf(draft: ScenarioDraft): { readonly year: number; readonly left?: number } | undefined {
  const passed = typedStopsFor(draft)?.passed ?? []
  if (passed.length === 0) return undefined
  const left = workingPeople(draft).find((i) => !passed.includes(i))
  return { year: Math.min(...passed.map((i) => plannedStopYear(draft.people[i]!)!)), ...(left !== undefined ? { left } : {}) }
}

/** When work stops in a run, as every sentence that names its stop year takes it ({@link StopTimes}): the first stop and,
 *  where one of them keeps working past it, who and when. Undefined where the run has no stop year. */
export const stopTimesOf = (meta: Pick<TableMeta, 'stopYear' | 'lastStop' | 'people' | 'stopPassed'>): StopTimes | undefined => {
  if (meta.stopYear === undefined) return undefined
  const first = { year: meta.stopYear, ...(meta.stopPassed === true ? { passed: true as const } : {}) }
  const last = meta.lastStop
  if (last === undefined) return first
  const p = meta.people[last.person]!
  return { ...first, last: { who: p.label, mid: p.mid, year: last.year } }
}

/** Do two runs stop work alike: the same first stop and, where one of them works on after it, the same person and year? Every
 *  line that speaks once for both sides asks this, never the first stop alone (a what-if can move only who works longer). */
export const stopsAlike = (a: Pick<TableMeta, 'stopYear' | 'lastStop'>, b: Pick<TableMeta, 'stopYear' | 'lastStop'>): boolean =>
  a.stopYear === b.stopYear && a.lastStop?.year === b.lastStop?.year && a.lastStop?.person === b.lastStop?.person

/** The same off a draft, for a reading with no run's meta beside it: the stop `offsetYears` after the plan's first year. */
export function draftStopTimes(draft: ScenarioDraft, offsetYears: number): StopTimes {
  const year = draft.startCalendarYear + offsetYears
  // A passed stop runs in the plan's first year, and only there.
  const passed = offsetYears === 0 ? stopPassedOf(draft) : undefined
  const first = { year, ...(passed !== undefined ? { passed: true as const } : {}) }
  const later = laterStopFor(draft)
  const person = later?.personIndex ?? passed?.left
  if (person === undefined) return first
  const p = tablePerson(draft, person, 0, 0)
  return { ...first, last: { who: p.label, mid: p.mid, year: year + (later?.years ?? 0) } }
}

/** {@link firstRetiredYear} off a draft, for a reading with no run's meta beside it: the last stop's year, or the year after it
 *  where a stop they entered leaves months of pay in it. */
export function draftRetiredFrom(draft: ScenarioDraft, offsetYears: number): number {
  const typed = typedStopsFor(draft)
  const last = typed?.later
  const months = typed === undefined ? 0 : last !== undefined ? typed.monthsByPerson[last.personIndex]! : Math.max(...typed.monthsByPerson)
  return draft.startCalendarYear + offsetYears + (laterStopFor(draft)?.years ?? 0) + (months > 0 ? 1 : 0)
}

/** What the composer and the heading need beside the rows, all captured from the run's own compile. */
/** One claim ahead ({@link TableMeta.claims}). `start` is absent while the birth month is blank. */
export interface TableClaim {
  readonly person: number
  readonly t: number
  readonly start?: { readonly checkYear: number; readonly checkMonth: number; readonly fullFrom: number; /** Someone's pay before full retirement age can hold its first month back. */ readonly payCanHold: boolean }
}

/** The claims of a run's people that start in the plan's years and pay something. */
export function claimsAhead(people: readonly PersonInputs[], startCalendarYear: number, priceShift: PriceShift, pretaxPremium: PretaxPremiumTerms | undefined): readonly TableClaim[] {
  const { offsets, higherClaimOffset } = personOffsetsFor(people)
  return offsets.flatMap((o, person): TableClaim[] => {
    if (o.socialSecurityReal === 0 && o.spousalExcessAnnual === 0) return []
    // With no record of their own, nothing is paid until the other files too.
    const spousalOnly = o.socialSecurityReal === 0
    const t = spousalOnly ? Math.max(o.claim, higherClaimOffset) : o.claim
    if (t < 0) return []
    const start = spousalOnly ? o.spousalStart : o.ownStart
    if (start === undefined || people[person]!.birthMonth === undefined) return [{ person, t }]
    const first = firstCheckYear(start)
    // Pay over the year's exempt amount holds back a month owed while its earner works and is not yet at full retirement age. Theirs reaches whatever starts
    // here; the other one's reaches only a spousal part, so only where that part starts here too.
    const payCanHold = people.some(
      (p, i) => (i === person || (o.spousalExcessAnnual > 0 && o.spousalStart?.owed === start.owed)) && start.owed < Math.min(12 * stopYearOfOffsets(offsets[i]!) + (offsets[i]!.stopMonths ?? 0), testStopsAt(p)) && payOverExemptAt(p, i, offsets[i]!.earnedIncomeReal, pretaxPremium, start.owed, startCalendarYear, priceShift),
    )
    return [{ person, t, start: { checkYear: startCalendarYear + first, checkMonth: (start.check % 12) + 1, fullFrom: firstFullYear(start), payCanHold } }]
  })
}

/** The survivor benefit on a plan for the one who is left, by the engine's own years, with nothing held back for pay. */
export interface SurvivorBenefitAhead {
  /** The one who passed, as a sentence names them. */
  readonly who: string
  /** The first sim year it is the larger benefit, so the one paid. */
  readonly from: number
  /** Their own benefit was paid in the year before `from`, so this takes its place. */
  readonly overOwn?: true
  /** The first later year their own is the larger, so it takes the survivor benefit's place. */
  readonly ownFrom?: number
  /** The other one passed in the plan's first year, and B9 leaves out what that year could still pay. */
  readonly skipsFirstYear?: true
  /** It starts at an age, not at the passing: with no birth month in, B9 counts that year whole. */
  readonly byBirthday?: true
}

export function survivorBenefitAhead(params: SimulationParams, who: string): SurvivorBenefitAhead | undefined {
  if (params.lateSpouse === undefined) return undefined
  const pair = withLateSpouse(params, { people: params.people, offsets: personOffsetsFor(params.people).offsets, deathOffsets: [params.maxHorizonYears] })
  const years = Array.from({ length: params.maxHorizonYears }, (_, t) => lateSpouseYear(t, pair))
  const from = years.findIndex((y) => y.survivorYear?.winner === 'survivor')
  if (from < 0) return undefined
  const ownFrom = years.findIndex((y, t) => t > from && y.survivorYear?.winner === 'own')
  const age = params.people[0]!.currentAge
  // The age it can first be paid at: the one named, else 60.
  const firstAge = params.lateSpouse.survivorStartAge ?? 60
  const skipsFirstYear = from === 1 && pair.deathOffsets[1] === 1 && firstAge <= age
  return {
    who,
    from,
    ...(from > 0 && years[from - 1]!.paid > 0 ? { overOwn: true as const } : {}),
    ...(ownFrom > 0 ? { ownFrom } : {}),
    ...(skipsFirstYear ? { skipsFirstYear: true as const } : age + from === firstAge ? { byBirthday: true as const } : {}),
  }
}

/** The price frame of the run a table shows, with no stress on it: for a line a page prices by hand. */
export const priceFrameOfMeta = (meta: Pick<TableMeta, 'startCalendarYear' | 'inflationRate'>): PriceShift => priceShiftFor(undefined, meta.startCalendarYear, meta.inflationRate)

export interface TableMeta {
  readonly sources: AccountSources
  /** Each inherited IRA the run carries a ledger for, named (empty where it carries none). */
  readonly inherited: readonly TableInherited[]
  readonly track: 'full' | 'floor'
  readonly route: TableRoute
  /** The plan's build year: row one's calendar year (t = 0). */
  readonly startCalendarYear: number
  /** His own inflation as the run holds it (`SimulationParams.inflationRate`). PRESENT only on a run that carries one. Read
   *  through {@link priceFrameOfMeta}. */
  readonly inflationRate?: number
  /** The market of a plan with rates or costs of its own, for the words that quote it. PRESENT only there: every other run is in B9's. */
  readonly ownMarket?: MarketAssumptions
  /** What investing costs a year, in percent, already off `ownMarket`. PRESENT only above 0. */
  readonly investingCostPct?: number
  readonly people: readonly TablePerson[]
  /** On a plan for the one of a couple who is left: the other one, as a sentence names them, and the year they passed. */
  readonly passed?: { readonly who: string; readonly possessive: string; readonly year: number }
  /** Each claim that starts in the plan's years, off the run's own people (a what-if can move one): its claim year as a
   *  sim year, and, where the birth month is in, the month of its first check and the first year with all twelve. Absent
   *  with none ahead. */
  readonly claims?: readonly TableClaim[]
  /** PRESENT only on a plan for the one of a couple who is left, where a survivor benefit is paid in some year. */
  readonly survivorBenefit?: SurvivorBenefitAhead
  /** For a couple, the first year in which, across the many futures, one of the two has died in more than half of them
   *  (each lifespan drawn on its own, so both are living at row t in S₁(t)·S₂(t) of the futures: the first row under ½),
   *  as a calendar year. The steady future's first death sits later, at the earlier person's own middle year (Calibration's
   *  note names both; the register's Tier 2 *Three "middle" end balances…*, its death-year half). Absent for one person
   *  or a fixed horizon. */
  readonly firstDeathHalfway?: number
  /** The date route: the calendar year work stops in this table's run. */
  readonly stopYear?: number
  /** Beside `stopYear`, where one of them keeps working past it: who (an index into `people`), and the year they stop, read off
   *  the run's own people. ABSENT where they stop together. Read through {@link lastStopYear}, {@link firstRetiredYear} and
   *  {@link stopTimesOf}, never by hand. `medicareFrom`: the year the run starts charging that person Medicare while they
   *  still work (a later job with no cover for both, U6), read off the run's own onsets. PRESENT only where there is one. */
  readonly lastStop?: { readonly person: number; readonly year: number; readonly medicareFrom?: number }
  /** The run's first year with no pay in it, read off its own people, where that is the year after the last stop: a stop they
   *  entered leaves months of pay in the year work stops. PRESENT only there. Read through {@link firstRetiredYear}. */
  readonly noPayFrom?: number
  /** The first stop they entered was in a year before this run's first ({@link stopPassedOf}), so `stopYear` is no year anybody
   *  entered. PRESENT only then. Read through {@link stopTimesOf}. */
  readonly stopPassed?: true
  /** A what-if's run where who works past the first stop, or for how long, is not your plan's own. PRESENT only then, so a page
   *  that shows the what-if alone still names its stops. */
  readonly lastStopMoved?: true
  /** Beside `stopYear`: the answer's own stop (the band's, or the window top) or a what-if's stop-year lever
   *  (`buildTableBase`'s `stopFrom`), so the heading names a lever's year as the what-if's, never the answer's date. */
  readonly stopFrom?: 'answer' | 'lever'
  /** Beside `stopYear`, where the plan holds a spending style and that year is not the answer's own date read with it: why
   *  the run stops there ({@link EnteredStop}), and the PLAN's style, since the year came from the plan's answer. A what-if
   *  that drops the style, or tries another, still stops at the plan's entered year. PRESENT only then, so an unstyled
   *  plan's meta is what it was; absent on a stop-year lever, whose own sentence names its year. */
  readonly enteredStop?: PlanEnteredStop
  /** Your plan's side of a pair whose what-if holds a stop-year lever, built at the year the answer gives with the plan's
   *  style (KTD7: {@link headlineSideFor}): its rows are your plan without the style in that year, and the style named here
   *  is the one they leave out. PRESENT only on that run, so every other meta is what it was. */
  readonly atHeadline?: { readonly style: SpendingStyleKind }
  /** The W step's state-tax reading (`workingYearStateTaxReading`, the money picture's own): what the pay check's
   *  income tax holds, and whether the state's tax on pay sits in the household's figure for a working year. */
  readonly stateTaxReading: WorkingYearStateTaxReading
  /** Whether this run prices the household's state income tax (its own overlay's state, roster-filtered): where it
   *  doesn't, no income tax figure here holds a state tax, and the heading says so. */
  readonly statePriced: boolean
  /** Where the run can deduct the household's own costs in place of the standard deduction (its own `OverlayParams.itemized`):
   *  the tax pages then name the deduction each year used. `giving`: giving to charity is among them. PRESENT only then, so a
   *  plan with a blank Tax deductions card reads as it did. */
  readonly deducts?: { readonly giving: boolean }
  /** PRESENT only where the run carries a past loss and prices North Carolina, whose tax takes the loss as the federal tax does. */
  readonly pastLossesLowerNc?: true
  /** Build 2's left-over shown state for the answer's draft (the one draft-level read): why a working year's left
   *  over the run credits nothing is not kept. */
  readonly leftOverState: LeftOverShownState
  /** The stored left-over answer's kind on the same draft as `leftOverState` (absent where none is stored): the state
   *  alone hides it under "waiting on W" (R3's order), so a row's reason reads both (build 2's whole-file review,
   *  round 1, A3). */
  readonly leftOverAnswer?: WorkingYearLeftOverKind
  /** A what-if's rows only, and only where the plan's reason would be false beside them: the stored answer is "All of
   *  it", the plan carries no credit (so this run carries none: a what-if carries the PLAN's credit, U14), and the
   *  what-if's own draft reads a different shown state than the plan's. `leftOverState` and `leftOverAnswer` describe the
   *  plan, and their reasons state facts about the plan's draft ("your first working year has none", "your figure is
   *  out of date") that this table's own rows contradict, so a row says the plan keeps none instead (build 2's
   *  whole-file review, round 2; three seats reproduced it). Absent on the plan's own table and wherever the two drafts
   *  read the same state, where the plan's reason is true of both. */
  readonly leftOverPlanKeepsNone?: true
  /** The saved left over this run carries (its own params; absent where nothing is carried): the stored half of the
   *  credit's cap, so a row can name the cap that binds. */
  readonly leftOverSaved?: number
  /** Each one-time item this run carries, by the household's own name and its kind (gap 5's U5, KTD9; the kind since U11,
   *  so a sale's money is never named as a gift), index-aligned with `OverlayParams.oneTimeInflows` and so with every row's
   *  `oneTimeInByItem`: the Summary's Other inflows drill and the map name an item by it. PRESENT only when the run
   *  carries one-time money, as the row fields are. */
  readonly oneTime?: readonly OneTimeItemMeta[]
  /** Where the run's draft holds a Roth plan that fills to a line (gap 6), why each sim year of this run has no such line
   *  (`conversionLines.lineYearAbsences` on this run's own params, `null` where it has it): the pages that name the plan's
   *  years say why its window runs past them from these, read with the rows (`rothLinePlan.lineYears`' `absent`). PRESENT
   *  only for a plan that fills to a line. */
  readonly lineAbsences?: TableLineAbsences
  /** The same for each further line, where the plan's stretches fill to more than one. PRESENT only then. */
  readonly moreLineAbsences?: readonly TableLineAbsences[]
  /** Where the run charges loans and one of them carries an early payoff year (b9-56, the loan half's review): that year's
   *  loan cell holds what was still owed, paid at once, and Cash Flows' loan note says so. PRESENT only then. */
  readonly loanPaidOffEarly?: true
  /** The sim years this run charges a purchase, ascending: from the run-out on no row says which years hold one, and Cash
   *  Flows' note reads it here. PRESENT only where a year is charged. */
  readonly purchaseYears?: readonly number[]
  /** The run charges a purchase that can buy something to own: any but a home's yearly cost typed on its sale. */
  readonly buysThings?: true
  /** The loans a home sale pays off, wholly or in part, by name: that money is in no year's loan payments and in no
   *  one-time money. PRESENT only where a sale pays one. */
  readonly loansPaidBySale?: readonly { readonly name: string; readonly t: number; readonly part: boolean }[]
  /** What this run charges in each sim year for purchases that do not come every year (its own `oneOffPurchasesReal`): the
   *  year's note says why its spending jumps. PRESENT only where one is charged. */
  readonly oneOffPurchases?: readonly number[]
  /** The sim year this run's Retirement expenses start in, where that is the first of two stops
   *  (`AccumulationParams.retirementSpending`): a year with pay from then on charges them, and holds Pennsylvania's tax on
   *  pay. PRESENT only then. */
  readonly spendingFrom?: number
  /** Where the run's first year charges a purchase that does not come every year: a saved left over's yearly cap is worked
   *  out before it. PRESENT only then. */
  readonly oneOffInFirstYear?: true
  /** The long-term care card's box: the spending stops once everyone still living is in a care home. */
  readonly careStops?: true
  /** The calendar year it stops in, in the steady and rough futures (they share their lifespans); absent where it never
   *  does. Never a year before retirement spending starts: that one keeps its working cost. */
  readonly careStopsFrom?: number
  /** Someone under 65 has a plan that isn't plain marketplace cover ({@link hasOtherCover}), so the year's premium before
   *  Medicare is not all marketplace cover ({@link coverBeforeMedicareName}). PRESENT only then. */
  readonly otherCover?: true
  /** The run this one was raised from, in today's dollars. PRESENT only where the rows beside this meta stand in each year's own
   *  dollars (`src/ui/futureDollars.ts`, which alone writes it), so a page tells the two apart by the run it was handed. */
  readonly eachYear?: { readonly rows: readonly LedgerYearRow[]; readonly after: LedgerAfterRunOut | null; readonly meta: TableMeta; readonly fixedIncome: boolean }
}

/** What a year's premium before Medicare (`premiums.acaNet`) is called on every page that shows the rows. */
export const coverBeforeMedicareName = (meta: Pick<TableMeta, 'otherCover'>): string => (meta.otherCover === true ? copy.healthCoverHeading : copy.workbenchLineMarketplace)

/** {@link TableMeta.enteredStop}: why the run stops in its year, and the plan's style that puts the answer's date elsewhere. */
export interface PlanEnteredStop extends EnteredStop {
  readonly style: SpendingStyleKind
}

/** {@link TableMeta.enteredStop} as the stop sentences take it: the kind, and the plan's style by name; null where the run's
 *  year is the answer's own. */
export const enteredStopWords = (stop: PlanEnteredStop | null | undefined): EnteredStopWords | null => (stop == null ? null : { kind: stop.kind, rule: styleName(stop.style) })

/** On a run that spends the essentials alone (`track` 'floor'): the answer's date is figured on that level too. False where
 *  the plan's spending style finds a date on the full budget, so no line may credit the essentials with the answer's date. */
export const answerOnEssentials = (meta: Pick<TableMeta, 'enteredStop'>): boolean => meta.enteredStop?.kind !== 'essentials'

/** A line plan's line and why each sim year of the run has no such line ({@link TableMeta.lineAbsences}). */
export interface TableLineAbsences {
  readonly line: ConversionLine
  readonly years: readonly (LineAbsence | null)[]
}

/** What a run's one-time money can be: the household's own items, or a life insurance payout, which no saved item is. */
export type TableOneTimeKind = OneTimeInflowKind | 'lifeInsurance'

export interface OneTimeItemMeta {
  readonly name: string
  readonly kind: TableOneTimeKind
  /** The home sold when care begins (always last) or a life insurance payout (right before it), where its year never comes in
   *  the steady and rough futures: nothing says it was missed. */
  readonly neverDue?: true
  /** A sale that brings savings nothing, because none was kept. No run-out can make it late. */
  readonly bringsNone?: true
  /** The sim year of a sale whose loan takes all it keeps: no row shows it, so its year says whether a run-out came first. */
  readonly takenT?: number
}

/** Which kinds a set of one-time items holds, for the words that name them together (gap 5's U11). Null for none.
 *  Exhaustive over the kind (insight 147; the home-sale half's whole-file review): a kind added to the vocabulary fails
 *  to compile here, never silently named as a home sale's money. */
export type OneTimeMix = 'gift' | 'sale' | 'both'
export function oneTimeMixOf(kinds: Iterable<OneTimeInflowKind>): OneTimeMix | null {
  let gift = false
  let sale = false
  for (const k of kinds) {
    switch (k) {
      case 'gift':
        gift = true
        break
      case 'homeSale':
        sale = true
        break
      default: {
        const _exhaustive: never = k
        return _exhaustive
      }
    }
  }
  return gift && sale ? 'both' : gift ? 'gift' : sale ? 'sale' : null
}

/** A run's own mix: a life insurance payout alone, one beside gifts or home sales, or else the saved kinds' mix. */
export type RunOneTimeMix = OneTimeMix | 'life' | 'lifeBeside'
export function runOneTimeMixOf(kinds: readonly TableOneTimeKind[]): RunOneTimeMix | null {
  const saved = kinds.filter((k) => k !== 'lifeInsurance')
  const mix = oneTimeMixOf(saved)
  return saved.length === kinds.length ? mix : mix === null ? 'life' : 'lifeBeside'
}

interface OneTimeWords {
  readonly col: string
  readonly kept: string
  readonly taxable: string
  /** A key, since the sentence differs in future dollars (`futureDollarsWords.ts`). */
  readonly note: CopyKey
  readonly pairedNote: CopyKey
  readonly mapsKept: string
}

/** The words that name a plan's one-time money together, by the kinds it holds: an inheritance or gift's, a home sale's
 *  kept money, or both. One home for every screen that names them (Cash Flows' columns and note, the paired view's note,
 *  Maps' saving leaf and note, Settings' row name). */
export const ONE_TIME_WORDS: Readonly<
  Record<RunOneTimeMix, OneTimeWords> & Record<OneTimeMix, { readonly settingsName: string }>
> = {
  gift: {
    col: copy.cashFlowsColOneTime,
    kept: copy.cashFlowsColOneTimeKept,
    taxable: copy.cashFlowsColOneTimeTaxable,
    note: 'cashFlowsOneTimeNote',
    pairedNote: 'cashFlowsOneTimeNotePaired',
    mapsKept: copy.mapsOneTimeKept,
    settingsName: copy.assumptionOneTimeName,
  },
  sale: {
    col: copy.cashFlowsColOneTimeSale,
    kept: copy.cashFlowsColOneTimeKeptSale,
    taxable: copy.cashFlowsColOneTimeTaxableSale,
    note: 'cashFlowsOneTimeNoteSale',
    pairedNote: 'cashFlowsOneTimeNotePairedSale',
    mapsKept: copy.mapsOneTimeKeptSale,
    settingsName: copy.assumptionOneTimeNameSale,
  },
  both: {
    col: copy.cashFlowsColOneTimeBoth,
    kept: copy.cashFlowsColOneTimeKeptBoth,
    taxable: copy.cashFlowsColOneTimeTaxableBoth,
    note: 'cashFlowsOneTimeNoteBoth',
    pairedNote: 'cashFlowsOneTimeNotePairedBoth',
    mapsKept: copy.mapsOneTimeKeptBoth,
    settingsName: copy.assumptionOneTimeNameBoth,
  },
  life: {
    col: copy.cashFlowsColOneTimeLife,
    kept: copy.cashFlowsColOneTimeKeptLife,
    taxable: copy.cashFlowsColOneTimeTaxableLife,
    note: 'cashFlowsOneTimeNoteLife',
    pairedNote: 'cashFlowsOneTimeNotePairedLife',
    mapsKept: copy.mapsOneTimeKeptLife,
  },
  lifeBeside: {
    col: copy.cashFlowsColOneTimeLifeBeside,
    kept: copy.cashFlowsColOneTimeKeptLifeBeside,
    taxable: copy.cashFlowsColOneTimeTaxableLifeBeside,
    note: 'cashFlowsOneTimeNoteLifeBeside',
    pairedNote: 'cashFlowsOneTimeNotePairedLifeBeside',
    mapsKept: copy.mapsOneTimeKeptLifeBeside,
  },
}

/** The words naming a run's one-time money together, by the kinds its meta carries (the gift's on a run with none: their
 *  columns don't show then). Read by Cash Flows' single-run columns and note and by the paired Other inflows column
 *  (`railChrome.ts`), which reads the plan's run (the one-time what-if plan's KTD7). */
export const oneTimeWords = (meta: Pick<TableMeta, 'oneTime'>): OneTimeWords =>
  ONE_TIME_WORDS[runOneTimeMixOf((meta.oneTime ?? []).map((i) => i.kind)) ?? 'gift']

/** One item's own name where it shows alone (its drill column, its map leaf): a sale's names its money as kept from it.
 *  Exhaustive over the kind (insight 147). */
const ONE_TIME_ITEM_NAME: Readonly<Record<TableOneTimeKind, (name: string) => string>> = {
  gift: (name) => name,
  lifeInsurance: (name) => name,
  homeSale: (name) => slots.cashFlowsOneTimeSaleItem(name),
}
export const oneTimeItemName = (item: OneTimeItemMeta): string => ONE_TIME_ITEM_NAME[item.kind](item.name)

/** One view's request, or the rough market's refusal by name (a market whose correlation is not 0). */
export type ViewRequest = { readonly kind: 'run'; readonly request: EngineRunRequest } | { readonly kind: 'refused'; readonly reason: string }

declare const ruleLaneFacts: unique symbol
/**
 * The facts of the run a {@link RuleLane}'s rows came from: the whole {@link TableMeta} of the base that lane was built on.
 * A type of its own, so a reader of the lane's rows that is handed the table's meta does not compile: while someone works the
 * two can stop in different years, on different spending. Made by {@link ruleLaneOn} alone.
 */
export type RuleLaneMeta = TableMeta & {
  readonly [ruleLaneFacts]: true
  /** The lane's stop year was picked off the style's own reading (`stopYears.ts`' headline year, its rules 2 and 4): the
   *  style's date, or with none the window's last year. False on every other lane: all retired, a style not worked out,
   *  the essentials' own date, and a what-if's. */
  readonly yearFromStyle: boolean
}

/**
 * A carried side's RULE LANE (map gap 9's U8; KTD8, KTD10): the same two named futures as the table's own views, on the
 * `'rule'` ledger track, on params that KEEP the spending rule. Read by Retirement Details' two rule charts (R20, R21), and,
 * your plan's while someone works and the answer reads its style, by Snapshot's two dials and Health Care (the headline
 * plan's KTD6), each with the lane's own facts: no surface pairs rule-track rows with the plan as entered (insight 056).
 * `settings` is the rule the lane runs, as its params carry it: the chart menu offers the rule's chart from it before the
 * rows land, and the chart's words read its ages, starting rate and shares. ABSENT wherever the side's params carry no
 * rule (R26).
 */
export interface RuleLane {
  /** What its rows are read with: its stop year, its route, its spending track, who is in it. Every other fact below comes
   *  from the same base. */
  readonly meta: RuleLaneMeta
  readonly settings: SpendingRule
  /** The run leaves an out-of-pocket medical figure out of the rule's living spending (the engine's own pick in
   *  `cashTermsForYear`: the budget's `heldMedicalReal`, else `survivorOopMedicalReal`, above 0), so a year at the
   *  essentials records the hold figure LESS that medical: the chart's essentials words say so beside its dollars
   *  (U10's fix round, the essentials' dollar figure). */
  readonly medicalApart: boolean
  /** The out-of-pocket medical card the lane was built from is BLANK (never $0, which a budget answers): nothing is held for
   *  medical, so a year after a run-out still has any medical inside the spending figure to pay. The key figure then says
   *  "health premiums" where it would say "health costs", as Probability's fact 3 does (the whole-file review, 2026-12-16). */
  readonly medicalBlank: boolean
  /** The side's own budget lines that END inside the run (U10's second read, B-W1): each line's name as the drawer shows
   *  it and its last calendar year (its window's `endYear`, an offset from the work-stop anchor the params were compiled
   *  at, so the stop year plus that offset), from the draft the lane was built from. Only lines charged every year (a
   *  repeating line's last year need not be charged), and only where the budget governs the run. The rule chart names a
   *  line where the spending as entered steps down the year after it ends; never inferred from the step. */
  readonly lineEnds: readonly RuleLineEnd[]
  /** The calendar years this run's future has one-time money arriving in, once each, in order (the key figure's council,
   *  2026-12-16): every item of the params with money to add, less one left to someone else whose person has died by its
   *  year and any dated past the plan's last year, by the engine's own reading (`oneTimeYearTerms`) on the lane's shared
   *  lifespans. The key figure reads which side's run-out year each falls on or after. Empty for none. */
  readonly oneTimeYears: readonly number[]
  readonly views: Readonly<Record<TableView, ViewRequest>>
}

/** One budget line that ends inside the run ({@link RuleLane.lineEnds}). */
export interface RuleLineEnd {
  readonly name: string
  /** The last calendar year the line is charged. */
  readonly lastYear: number
}

export type TableRun =
  /** The table's two requests for this committed answer. `key` names the answer they belong to. */
  | {
      readonly kind: 'run'
      readonly key: string
      readonly meta: TableMeta
      readonly views: Readonly<Record<TableView, ViewRequest>>
      /** The rule lane ({@link RuleLane}): present only where the plan's params carry a spending rule. */
      readonly rule?: RuleLane
    }
  /** The answer is not one the table can be built on: the reason the table says. */
  | { readonly kind: 'withheld'; readonly reason: 'no-run' | 'no-date-answer' | 'band-missing' | 'no-ledger' }
  /** No final answer yet (pending, provisional, or none): any rows shown stay, marked as updating. */
  | { readonly kind: 'waiting' }
  /** The answer is an error: the table shows its calm error. */
  | { readonly kind: 'answer-error' }

/** The seed a named-future run carries. Its draws are the named scores, so no random draw is read; the seed is
 *  only echoed back. */
export const TABLE_SEED = 1

/** The person's words, as copy.ts's slots take them. */
/** {@link TableMeta.firstDeathHalfway}'s offset: the first row at which both are living in under half of the many futures
 *  (`survivalToYear` is exactly the share living at row t: `sampleDeathYearOffset` kills a person at the first age whose
 *  conditional survival is at or under their score, and the scores are drawn on their own). Undefined unless two people. */
export function firstDeathHalfwayOffset(people: readonly LongevityPerson[]): number | undefined {
  const [a, b] = people
  if (a === undefined || b === undefined || people.length !== 2) return undefined
  for (let t = 1; t <= 120; t++) if (survivalToYear(a, t) * survivalToYear(b, t) < 0.5) return t
  return undefined
}

export function tablePerson(draft: ScenarioDraft, i: number, currentAge: number, lastAge: number, splitsFirstYear = false): TablePerson {
  // On a plan for the one left, index 1 is the one who passed; on the stored plan the one left is "you", first or second.
  const one = draft.forOne
  const entered = one !== undefined && i === 1 ? one.lateName : draft.people[i]?.name?.trim()
  const unnamedYou = one === undefined && draft.passed !== undefined ? i !== draft.passed.personIndex : i === 0
  const birthMonth = draft.people[i]?.birthMonth
  const years = { currentAge, lastAge, ...(birthMonth !== undefined ? { birthMonth } : {}), ...(splitsFirstYear ? { splitsFirstYear: true as const } : {}) }
  if (entered !== undefined && entered !== '') {
    const possessive = `${entered}’s`
    return { label: entered, mid: entered, possessive, pronoun: possessive, you: false, ...years }
  }
  return unnamedYou
    ? { label: copy.personYou, mid: 'you', possessive: 'your', pronoun: 'yours', you: true, ...years }
    : { label: copy.personSpouse, mid: 'your spouse', possessive: 'your spouse’s', pronoun: 'your spouse’s', you: false, ...years }
}

/** An entered account by the name the household gave it (schema version 17), else by its owner and its kind ("your Roth
 *  IRA", "Sam’s 401(k)"). An inherited IRA is named by
 *  the year its owner died as well ("Alex’s IRA inherited in 2023"), so two of one heir's read apart (the Act 5 plan's
 *  U13) and each says when its ten-year clock started. Two of one heir's from deaths in the same year (one parent's
 *  IRAs at two custodians) add their place in the entered order, "(1 of 2)", or every screen, the tray's pace rows and
 *  Settings would name both alike. Every screen that names an entered account names it here. */
export function enteredAccountName(draft: ScenarioDraft, a: EnteredAccount): string {
  if (a.name !== undefined) return a.name
  // On a plan for one, an account that was the late one's keeps the name it had.
  const wasLate = (b: EnteredAccount): boolean => b.id !== undefined && draft.forOne?.lateIds.includes(b.id) === true
  const possessive = tablePerson(draft, wasLate(a) ? 1 : a.ownerIndex, 0, 0).possessive
  const deathYear = ACCOUNT_NAMING[a.kind] === 'death-year' ? a.inherited?.ownerDeathYear : undefined
  if (deathYear === undefined) return slots.workbenchAccountOf(possessive, accountKindWords(a))
  // A twin the household named reads by its name, so it never needs telling apart.
  const twins = draft.enteredAccounts.filter((b) => b.name === undefined && ACCOUNT_NAMING[b.kind] === 'death-year' && b.ownerIndex === a.ownerIndex && wasLate(b) === wasLate(a) && b.inherited?.ownerDeathYear === deathYear)
  const at = twins.findIndex((b) => b === a || (a.id !== undefined && b.id === a.id))
  // An account not yet in the draft (a drawer's new one) comes last.
  const count = at < 0 ? twins.length + 1 : twins.length
  return count > 1 ? slots.inheritedIraOfNth(possessive, deathYear, at < 0 ? count : at + 1, count) : slots.inheritedIraOf(possessive, deathYear)
}

/** How each kind's account is named: by its kind's words, or by the year its owner died. Exhaustive over the kinds
 *  (KTD20, insight 147), so a kind added later is named by a reviewed line, never by omission. */
const ACCOUNT_NAMING: Readonly<Record<AccountKind, 'kind' | 'death-year'>> = {
  '401k': 'kind',
  '403b': 'kind',
  'traditional-ira': 'kind',
  'roth-401k': 'kind',
  'roth-ira': 'kind',
  brokerage: 'kind',
  hsa: 'kind',
  'inherited-ira': 'death-year',
}

export const capFirst = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

/** The committed answer's key: one per figured answer and tier. The what-if's runs (U14, `whatIfRun.ts`) key on the
 *  same string, so a plan cell and a what-if cell pair only on one answer. */
export function answerKey(answer: Extract<ModelAnswer, { kind: 'headline' | 'date' }>): string {
  return `${answer.kind}:${answer.tier}:${answer.inputKey}`
}

/** The last age each person is alive in a named future, by the engine's own lifespan rule (alive while
 *  t < `sampleDeathYearOffset`). */
function lastAges(future: NamedFuture, people: readonly LongevityPerson[]): number[] {
  return people.map((p, i) => p.currentAge + sampleDeathYearOffset(p, future.longevityU[i] ?? 0.5) - 1)
}

/** The home sold when care begins, on the futures' lifespans (`ages`, each person's last); undefined where it never sells. */
function careSaleIn(params: SimulationParams, ages: readonly number[]): ReturnType<typeof careHomeSaleItem> {
  const start = params.overlay?.startCalendarYear
  if (start === undefined || params.careHome === undefined || params.longTermCare === undefined) return undefined
  return careHomeSaleItem(params.longTermCare, params.careHome, params.people.map((p, i) => (ages[i] ?? p.currentAge) - p.currentAge + 1), start)
}

/** The sim year the plan's care sale comes in a run's futures, or null where it never does: {@link careSaleIn}'s year, off the
 *  run's facts. Read by net worth, whose home counts until then. Not a fact on the meta: the weekly identity recorder reads
 *  {@link tableRequestsOn}'s whole. */
export function careSaleTOf(draft: ScenarioDraft, meta: Pick<TableMeta, 'people'>): number | null {
  const care = longTermCareParams(draft.longTermCareByPerson, 1).longTermCare
  if (careHomeSaleOf(draft) === undefined || care === undefined) return null
  return careHomeStart(care, (draft.longTermCareByPerson ?? []).map(inCareHome), meta.people.map((p) => p.lastAge - p.currentAge + 1)) ?? null
}

/** The life insurance payout on the futures' lifespans (`ages`, each person's last); undefined where none comes. */
function lifePayoutIn(params: SimulationParams, ages: readonly number[]): ReturnType<typeof lifePayoutItem> {
  const start = params.overlay?.startCalendarYear
  if (start === undefined || params.lifeInsurance === undefined) return undefined
  return lifePayoutItem(params.lifeInsurance, params.people, params.people.map((p, i) => (ages[i] ?? p.currentAge) - p.currentAge + 1), start)
}

/** Whose policy pays in the futures' lifespans: the first of them to die. */
function payoutName(draft: ScenarioDraft, ages: readonly number[]): string {
  const lastYear = (i: number): number => (ages[i] ?? 0) - (draft.people[i]?.currentAge ?? 0)
  return slots.lifeInsuranceOf(tablePerson(draft, lastYear(0) <= lastYear(1) ? 0 : 1, 0, 0).possessive)
}

/** {@link TableMeta.careStopsFrom}: the engine's own year on the futures' lifespans (`ages`, each person's last), or the
 *  first year after it that charges retirement spending: nobody works, or they start at the first of two stops. */
function careStopsFromOf(params: SimulationParams, ages: readonly number[], startCalendarYear: number): Pick<TableMeta, 'careStopsFrom'> {
  const deaths = params.people.map((p, i) => (ages[i] ?? p.currentAge) - p.currentAge + 1)
  const start = careHomeStart(params.longTermCare ?? [], params.careHome?.inCareHome ?? [], deaths)
  if (start === undefined) return {}
  const nobodyWorks = Math.max(...params.people.map((p, i) => Math.min(firstYearWithNoPay(p), deaths[i]!)))
  const from = Math.max(start, Math.min(nobodyWorks, params.overlay?.accumulation?.retirementSpending?.fromYear ?? nobodyWorks))
  return from < Math.max(...deaths) ? { careStopsFrom: startCalendarYear + from } : {}
}

/** {@link RuleLane.oneTimeYears}: `ages` is each person's last age in the lane's futures (`lastAges`). */
function oneTimeYearsOf(params: SimulationParams, ages: readonly number[]): readonly number[] {
  const start = params.overlay?.startCalendarYear
  if (start === undefined) return []
  const lastYear = (i: number): number => start + (ages[i] ?? 0) - (params.people[i]?.currentAge ?? 0)
  const planEnds = Math.max(...params.people.map((_, i) => lastYear(i)))
  const years = (params.overlay?.oneTimeInflows ?? [])
    .filter((item) => item.cashReal > 0 && item.year <= planEnds && !(item.leftTo === 'someone-else' && item.heirIndex !== undefined && item.year > lastYear(item.heirIndex)))
    .map((item) => item.year)
  // The home sold when care begins, in the futures' own year.
  const care = careSaleIn(params, ages)
  if (care !== undefined && care.cashReal > 0) years.push(care.year)
  const payout = lifePayoutIn(params, ages)
  if (payout !== undefined) years.push(payout.year)
  return [...new Set(years)].sort((a, b) => a - b)
}

/** A rule lane as {@link tableRequestsOn} builds it, with the facts of its own base put on it: that function's whole meta for
 *  the same base, and whether its year came off the style's reading ({@link RuleLaneMeta.yearFromStyle}). Put on here, never
 *  there: the weekly identity recorder reads that function's output whole. */
export const ruleLaneOn = (lane: Omit<RuleLane, 'meta'>, meta: TableMeta, yearFromStyle: boolean): RuleLane => ({ ...lane, meta: { ...meta, yearFromStyle } as RuleLaneMeta })

/** Whether a date answer's headline year was picked off its style's own reading (`stopYears.ts`' rules 2 and 4): the style
 *  was read, and the year is on the full budget, its date or with none the window's last year. Rule 1 (a style not read)
 *  and rule 3 (the essentials' own date) keep the entered year, and a stop they typed is no style's. */
function headlineFromStyle(outcome: Extract<ModelAnswer, { kind: 'date' }>['outcome']): boolean {
  if (outcome.kind !== 'dates' || outcome.rule === undefined || outcome.rule.kind === 'unread') return false
  const years = stopYearsOf(outcome)
  return years.kind === 'years' && years.headline.track === 'full' && years.headline.basis !== 'typed'
}

/**
 * Your plan's rule lane at one of its two stop years (`stopYears.ts`), its own facts on it: undefined where the plan holds
 * no spending style, or holds one that builds no rule, or its run is withheld. All retired, the two years are one run.
 *
 * At the entered year it says why the run stops there, as the table beside it does. At the headline year it says nothing of
 * it: that year is the answer's own, and the entered year's reason would call the style's date the date without the style.
 */
export function styleLaneFor(answer: Extract<ModelAnswer, { kind: 'headline' | 'date' }>, which: StopYearWhich): RuleLane | undefined {
  const { draft } = answer
  if (draft.spendingStyle === undefined) return undefined
  const base = buildTableBase(draft, answer.kind === 'date' ? answer.outcome : undefined, which)
  if (base.kind === 'withheld') return undefined
  const { meta, rule } = tableRequestsOn(draft, base, draft)
  if (rule === undefined) return undefined
  const fromStyle = which === 'headline' && answer.kind === 'date' && headlineFromStyle(answer.outcome)
  return ruleLaneOn(rule, which === 'entered' ? withEnteredStop(meta, answer) : meta, fromStyle)
}

/**
 * The table's runs for the store's current answer. The table stops at the entered year; your plan's rule lane at the
 * headline year (KTD6), the year its rings read: the style's date, or with none the window's last year, and the entered
 * year wherever the answer is not read with the style. All retired the two are one run. The weekly identity recorder reads
 * {@link tableRequestsOn} at the entered year directly, so the lane's year moves nothing it records.
 */
export function tableRunFor(answer: ModelAnswer): TableRun {
  if (answer.kind === 'compute-error') return { kind: 'answer-error' }
  if (answer.kind === 'inputs-incomplete') return { kind: 'withheld', reason: 'no-run' }
  if (answer.kind !== 'headline' && answer.kind !== 'date') return { kind: 'waiting' }
  if (answer.tier !== 'final') return { kind: 'waiting' }
  const draft = answer.draft
  const base = buildTableBase(draft, answer.kind === 'date' ? answer.outcome : undefined, 'entered')
  if (base.kind === 'withheld') return { kind: 'withheld', reason: base.reason }
  const { meta, views } = tableRequestsOn(draft, base, draft)
  const rule = styleLaneFor(answer, 'headline')
  return { kind: 'run', key: answerKey(answer), meta: withEnteredStop(meta, answer), views, ...(rule !== undefined ? { rule } : {}) }
}

/**
 * YOUR PLAN'S SIDE OF A PAIR WITH A STOP-YEAR LEVER (KTD7): your plan's own rows at the headline year, as entered. A lever
 * moves a what-if's ring and its tables to one year; set beside your plan's table at the entered year, a lever between the
 * two years would work longer than your plan on Probability and shorter on Comparisons and Cash Flows. So that side is
 * drawn at the year your plan's rings read, on that year's spending track, without the style (the tables never pair a
 * rule's spending with the plan's balances, insight 056), and says so ({@link TableMeta.atHeadline}).
 *
 * Only where the answer's year came off its style's reading (its date, or with none the window's last year); undefined
 * elsewhere, where the table's own rows and words are your plan's side. `ownRun`: the year or the track is not the table's,
 * so the side needs runs of its own; where they are the same the table's rows are this side's, its facts these. Keyed on
 * the answer, so a pair still pairs only on one answer.
 */
export function headlineSideFor(answer: ModelAnswer): { readonly run: Extract<TableRun, { kind: 'run' }>; readonly ownRun: boolean } | undefined {
  if (answer.kind !== 'date' || answer.tier !== 'final' || answer.outcome.kind !== 'dates' || !headlineFromStyle(answer.outcome)) return undefined
  const style = answer.draft.spendingStyle?.style
  const years = stopYearsOf(answer.outcome)
  if (style === undefined || years.kind !== 'years') return undefined
  const base = buildTableBase(answer.draft, answer.outcome, 'headline')
  if (base.kind === 'withheld') return undefined
  const { meta, views } = tableRequestsOn(answer.draft, base, answer.draft)
  return {
    run: { kind: 'run', key: answerKey(answer), meta: { ...meta, atHeadline: { style } }, views },
    ownRun: years.headline.offsetYears !== years.entered.offsetYears || years.headline.track !== years.entered.track,
  }
}

/**
 * A run's meta with {@link TableMeta.enteredStop} on it, read off the PLAN's committed answer: its date outcome and its
 * own draft's style, never a copy's (a what-if that drops the style keeps the plan's year, and the reason for it). The
 * plan's table and every copy's (`copyRunFor`) take it here, and a rule lane built at the entered year; never a run built at
 * the headline year ({@link styleLaneFor}). Not in {@link tableRequestsOn}: the weekly identity recorder reads that
 * function's meta whole, so a field added there would move its record.
 */
export function withEnteredStop(meta: TableMeta, answer: ModelAnswer): TableMeta {
  if (answer.kind !== 'date' || answer.outcome.kind !== 'dates' || meta.stopYear === undefined || meta.stopFrom === 'lever') return meta
  const style = answer.draft.spendingStyle?.style
  const stop = enteredStopOf(answer.outcome)
  return style === undefined || stop === null ? meta : { ...meta, enteredStop: { ...stop, style } }
}

/**
 * THE CORE the plan's table and a what-if's rows share (U14): a table base → the meta and the two views' requests.
 * `draft` is the one the base was compiled from (the plan's answer draft, or a what-if's copy); `leftOverDraft` is the
 * draft whose left-over credit the run carries (a what-if carries the PLAN's credit, so it passes the plan's draft):
 * the meta's shown state and stored answer are both read off it, so the two can never come from different drafts
 * (build 2's whole-file review, round 1, A3). Where the two drafts are different objects (a what-if's copy) and read
 * different shown states under a stored "All of it" the plan does not carry, the meta says so
 * (`leftOverPlanKeepsNone`, round 2): the plan's table passes one draft twice, so its meta never gains the key.
 *
 * The weekly identity recorder (`scripts/engine-sweep/record.ts`) reads this meta whole: a fact that is only a page's words
 * goes on it after, in {@link withEnteredStop}. (`oneOffPurchases` is the run's own input, so it stays here.)
 */
export function tableRequestsOn(
  draft: ScenarioDraft,
  base: Extract<TableBase, { kind: 'run' }>,
  leftOverDraft: ScenarioDraft,
): { readonly meta: TableMeta; readonly views: Readonly<Record<TableView, ViewRequest>>; readonly rule?: Omit<RuleLane, 'meta'> } {
  // Map gap 9 (the reacting-spending plan's KTD10): every lane here is the plan as entered, the plan's own table and a
  // copy's alike, so no row pairs a spending rule's spending with the plan's balances (insight 056). The rule's own lane
  // (U8, `rule` below) keeps it, on the same two futures. With no rule the params are the base's, as before.
  // Its early payoffs go back on: they came off with the style, and the years after a run-out read them.
  const asEntered = planAsEntered(base.params)
  const params = { ...asEntered, ...loansPaidEarlyFor(draft, asEntered.maxHorizonYears, priceShiftOfRun(asEntered)), paths: 1 }
  const steady = steadyFuture(params)
  const rough = roughFuture(params)
  const options = (namedFuture: NamedFuture) => ({
    namedFuture,
    ledgerRows: true,
    ...(base.track === 'floor' ? { ledgerTrack: 'floor' as const } : {}),
  })
  // The rule lane (U8): the base's own params, rule kept, one path, on the SAME two named futures (built once above, so
  // the lane can never read a future the table's views do not). Absent with no rule (R26: an unstyled plan's result is
  // deep-equal to what it was before U8).
  const ruleParams = base.params.spendingRule !== undefined ? { ...base.params, paths: 1 } : undefined
  const ruleOptions = (namedFuture: NamedFuture) => ({ namedFuture, ledgerRows: true, ledgerTrack: 'rule' as const })
  const ages = lastAges(steady, params.people)
  // The last stop of anyone in the run, in years from its first: the run's own people, never the draft's answer (insight 132).
  const stopOffsets = params.people.map((p) => p.retirementAge - p.currentAge)
  const lastStopOffset = Math.max(...stopOffsets)
  const noPayOffset = Math.max(...params.people.map(firstYearWithNoPay))
  // A stop that has passed runs in the first year. Whoever is still to stop in that same year stops after it all the same.
  const passed = base.stopOffsetYears === 0 ? stopPassedOf(draft) : undefined
  const stillToStop = lastStopOffset === 0 ? passed?.left : undefined
  const lastStopper = stillToStop ?? stopOffsets.indexOf(lastStopOffset)
  const lastStopperMedicare = params.overlay?.medicareOnsetSimYear?.[lastStopper]
  const accumulation = params.overlay?.accumulation
  const state = params.overlay?.retirementState
  const saved = accumulation?.workingYearLeftOverSavedReal
  const answerKind: WorkingYearLeftOverKind | undefined = leftOverDraft.workingYearLeftOver?.kind
  const leftOverState = workingYearLeftOverShownState(leftOverDraft)
  // The copy's own state is read only where it can matter: a different draft, a stored "All of it", a plan carrying none.
  const planKeepsNone =
    draft !== leftOverDraft && answerKind === 'saved' && !LEFT_OVER_CARRIES[leftOverState] && workingYearLeftOverShownState(draft) !== leftOverState
  // The params list is built from the draft's items in their order (`buildOverlay`), so the names line up with it.
  const roth = draft.rothConversion
  const paidBySale = salePaidLoans(draft, priceFrameOf(draft))
  // A home sold when care begins comes last, as each future's list has it.
  const listed = params.overlay?.oneTimeInflows !== undefined ? (draft.oneTimeInflows ?? []).map((item, k): OneTimeItemMeta => ({ name: item.name, kind: item.kind, ...(params.overlay!.oneTimeInflows![k]?.cashReal !== 0 ? {} : item.amountReal === 0 ? { bringsNone: true as const } : { takenT: item.year - draft.startCalendarYear }) })) : undefined
  // A life insurance payout holds its place before it, in every future.
  const planned = params.lifeInsurance === undefined ? listed : [...(listed ?? []), { name: payoutName(draft, ages), kind: 'lifeInsurance' as const, ...(lifePayoutIn(params, ages) === undefined ? { neverDue: true as const } : {}) }]
  const oneTime = params.careHome?.homeSale !== undefined ? [...(planned ?? []), { name: copy.careSaleName, kind: 'homeSale' as const, ...(careSaleIn(params, ages) === undefined ? { neverDue: true as const } : {}) }] : planned
  const cost = investingCostOf(draft)
  const absences = (roth === undefined ? [] : [...new Set(rothStretches(roth).filter(isRothLinePlan).map((s) => s.line))]).map((line) => ({ line, years: lineYearAbsences(params, line) }))
  return {
    meta: {
      sources: base.sources,
      inherited: base.sources.inherited.map((src) => {
        const account = draft.enteredAccounts[src.index]!
        const name = enteredAccountName(draft, account)
        return { name, label: capFirst(name), ...(account.id !== undefined ? { accountId: account.id } : {}) }
      }),
      track: base.track,
      route: base.route,
      startCalendarYear: draft.startCalendarYear,
      ...(params.inflationRate !== undefined ? { inflationRate: params.inflationRate } : {}),
      ...(holdsOwnRates(draft) || cost !== undefined ? { ownMarket: params.market } : {}),
      ...(cost !== undefined ? { investingCostPct: cost } : {}),
      people: params.people.map((p, i) => tablePerson(draft, i, p.currentAge, ages[i] ?? p.currentAge, params.overlay?.medicareMidFirstYear?.[i] === true)),
      ...(draft.forOne !== undefined ? { passed: { who: tablePerson(draft, 1, 0, 0).mid, possessive: tablePerson(draft, 1, 0, 0).possessive, year: draft.forOne.year } } : {}),
      ...(() => {
        const claims = claimsAhead(params.people, draft.startCalendarYear, priceShiftOfRun(params), pretaxPremiumTermsOf(params))
        return claims.length === 0 ? {} : { claims }
      })(),
      ...(() => {
        const survivorBenefit = survivorBenefitAhead(params, tablePerson(draft, 1, 0, 0).mid)
        return survivorBenefit === undefined ? {} : { survivorBenefit }
      })(),
      ...(() => {
        const t = params.longevityMode === 'sampled' ? firstDeathHalfwayOffset(params.people) : undefined
        return t === undefined ? {} : { firstDeathHalfway: draft.startCalendarYear + t }
      })(),
      ...(base.stopOffsetYears !== undefined ? { stopYear: draft.startCalendarYear + base.stopOffsetYears, stopFrom: base.stopFrom ?? 'answer' } : {}),
      ...(base.stopOffsetYears !== undefined && (lastStopOffset > base.stopOffsetYears || stillToStop !== undefined) ? { lastStop: { person: lastStopper, year: draft.startCalendarYear + lastStopOffset, ...(lastStopperMedicare !== undefined && lastStopperMedicare < lastStopOffset ? { medicareFrom: draft.startCalendarYear + Math.max(0, lastStopperMedicare) } : {}) } } : {}),
      ...(base.stopOffsetYears !== undefined && noPayOffset > Math.max(base.stopOffsetYears, lastStopOffset) ? { noPayFrom: draft.startCalendarYear + noPayOffset } : {}),
      ...(passed !== undefined ? { stopPassed: true as const } : {}),
      stateTaxReading: workingYearStateTaxReading(draft),
      statePriced: state !== undefined && isPricedState(state),
      ...(params.overlay?.itemized !== undefined ? { deducts: { giving: params.overlay.itemized.givingReal > 0 } } : {}),
      ...(state === 'NC' && params.overlay?.capitalLossCarryover !== undefined ? { pastLossesLowerNc: true as const } : {}),
      leftOverState,
      ...(answerKind !== undefined ? { leftOverAnswer: answerKind } : {}),
      ...(planKeepsNone ? { leftOverPlanKeepsNone: true as const } : {}),
      ...(saved !== undefined ? { leftOverSaved: saved } : {}),
      ...(oneTime !== undefined ? { oneTime } : {}),
      ...(params.loanPaymentsReal !== undefined && (draft.loans ?? []).some((l) => l.payoffYear !== undefined && lumpAfterSale(l, 1, paidBySale) > 0) ? { loanPaidOffEarly: true as const } : {}),
      ...(paidBySale.length > 0 ? { loansPaidBySale: draft.loans!.flatMap((l) => { const by = paidBySale.filter((p) => p.loanId === l.id).at(-1); return by === undefined ? [] : [{ name: l.name, t: by.year - draft.startCalendarYear, part: by.leftOver > 0 }] }) } : {}),
      ...(params.purchasesReal !== undefined ? { purchaseYears: params.purchasesReal.flatMap((due, t) => (due > 0 ? [t] : [])) } : {}),
      ...(purchasesToCome(draft).some((p) => !comesEveryYear(p)) ? { buysThings: true as const } : {}),
      ...(params.oneOffPurchasesReal !== undefined ? { oneOffPurchases: params.oneOffPurchasesReal } : {}),
      ...(params.overlay?.accumulation?.retirementSpending !== undefined ? { spendingFrom: params.overlay.accumulation.retirementSpending.fromYear } : {}),
      ...((params.oneOffPurchasesReal?.[0] ?? 0) > 0 ? { oneOffInFirstYear: true as const } : {}),
      ...(params.careHome?.stopLiving !== undefined ? { careStops: true as const, ...careStopsFromOf(params, ages, draft.startCalendarYear) } : {}),
      ...(hasOtherCover(draft) ? { otherCover: true as const } : {}),
      ...(absences[0] !== undefined ? { lineAbsences: absences[0] } : {}),
      ...(absences.length > 1 ? { moreLineAbsences: absences.slice(1) } : {}),
    },
    views: {
      steady: { kind: 'run', request: { params, seed: TABLE_SEED, options: options(steady) } },
      rough: rough.ok
        ? { kind: 'run', request: { params, seed: TABLE_SEED, options: options(rough.future) } }
        : { kind: 'refused', reason: rough.reason },
    },
    ...(ruleParams !== undefined && ruleParams.spendingRule !== undefined
      ? {
          rule: {
            settings: ruleParams.spendingRule,
            medicalApart: ((ruleParams.budget !== undefined ? ruleParams.spendingRule.heldMedicalReal : ruleParams.survivorOopMedicalReal) ?? 0) > 0,
            medicalBlank: draft.health.oopMedicalAnnual === undefined,
            lineEnds:
              ruleParams.budget === undefined
                ? []
                : (draft.budget ?? []).flatMap((line) => {
                    if (line.endYear === undefined || line.everyYears !== undefined) return []
                    // The lines' own years count from the last stop, or from the first of two. The style's start when nobody
                    // works, which can be later, so a line that ended before the style's first year is no step in it.
                    const linesFrom = base.stopOffsetYears === undefined ? 0 : Math.max(base.stopOffsetYears, lastStopOffset)
                    const styleFrom = base.stopOffsetYears === undefined ? 0 : Math.max(linesFrom, noPayOffset)
                    const lastT = (ruleParams.overlay?.accumulation?.retirementSpending?.fromYear ?? linesFrom) + line.endYear
                    return lastT < styleFrom ? [] : [{ name: lineDisplayName(line), lastYear: draft.startCalendarYear + lastT }]
                  }),
            oneTimeYears: oneTimeYearsOf(ruleParams, ages),
            views: {
              steady: { kind: 'run', request: { params: ruleParams, seed: TABLE_SEED, options: ruleOptions(steady) } },
              rough: rough.ok
                ? { kind: 'run', request: { params: ruleParams, seed: TABLE_SEED, options: ruleOptions(rough.future) } }
                : { kind: 'refused', reason: rough.reason },
            },
          },
        }
      : {}),
  }
}
