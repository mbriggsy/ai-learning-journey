/**
 * src/ui/screens/profile/blueprintView.ts: Profile → Blueprint, its pure composer (Act 6 · RC15; plan
 * docs/plans/6-rightcapital-ui-plan.md, RC15; ref 2.6). The plan on one page as tiles, on three folder tabs: Net Worth
 * (each person's accounts), Goals (a timeline of the household's events) and Income, Savings, Expenses (swim lanes).
 * Every tile opens the SAME drawer as its Profile card: the tiles are composed from the Profile pages' own views
 * (`profileView.ts`), so a target can never drift. Decides every word and every tile; the page draws and decides nothing.
 *
 * THE LAWS IT HOLDS:
 * - colour is never the only signal: every tile carries its category word (drawn in small caps above its name), and the
 *   legend names each colour in words;
 * - no joint column (B9 holds no joint ownership of an account, critique 13): an account is its owner's; the household's
 *   spending is one row under both people, said in words ("Both of you");
 * - THE LOANS (gap 4's U13, R9): on the Net Worth tab a one-person loan sits in its owner's column and a loan both owe
 *   sits once, in a "Both of you" row under the two columns, never in both; each tile is its balance in parentheses, as
 *   of the month it was read, with its last payment's year. On Goals each loan's last payment is a tile at its own
 *   calendar year (a loan ends in a calendar year, never one counted from the stop). Each tab names Loans in its legend
 *   only where the plan holds one ("Loan", the tile's own category word);
 * - the headline is "Invested accounts: $X", never a net worth (Balance Sheet prints that; a loan is never netted out of
 *   this one, R9), with the Net Worth page's own stopgap lines word for word;
 * - THE TIMELINE'S CALENDAR (insight 167): a budget line's years count from the household's work stop (year 0 = the
 *   first retirement year; the engine's anchor, `simulate.ts`, is the latest planned retirement offset). An all-retired
 *   household's anchor is the plan's first year (`startCalendarYear`, the drawer's own help says so). A working
 *   household's anchor IS the answer: its date's offset, from the answer's own build year (`heroLead`'s calendar claim),
 *   and where the answer reads the household's spending style, the style's own date, the year its rings read (the headline
 *   plan's R10), with the lines read at the year they then start in. So the stop tile and the budget lines take calendar
 *   years only from a SETTLED answer (the final tier, not re-figuring, a date found); otherwise they sit in "After work
 *   stops", placed by years after it. A calendar year is never faked, and a provisional date is never printed here at all;
 * - THE STOP TILE'S WORDS are the main answer's composer's (`headlineWords.ts`, no ring of its own): with the style read,
 *   its date with the style's odds, the date without it, and once per stop year the price, in the full voice;
 * - decisions read from the answer, never from ages (insight 132): the work-optional date is the answer's sentence;
 *   Medicare is worded as eligibility ("Eligible at 65"), and for a member still working as what the engine prices
 *   (from 65, or from the stop if later), never as an enrollment asserted from an age;
 * - every timeline year prints both people's ages beside it, on the engine's own clock (age = current age + years from
 *   the plan's first year), so a distance is never read without its calendar year (insight 134).
 * - ONE OF THE TWO HAS PASSED (`draft.passed`): one column, "You", holding what the plan for one counts (`planForOne`). The
 *   late one's accounts and income keep their names in it and open their own stored records; what went to someone else says
 *   so and is in no total. No stop, claim, age or Medicare of theirs: their Social Security record is a tile only where the
 *   run pays a survivor benefit on it.
 *
 * READ-ONLY (plan 4.0): a view-only tab's view carries no Add menu; its drawers open with no Save (the drawers read it).
 */
import { saleKept } from './drawers/oneTimeFields'
import type { BudgetLineItem, DateTrackOutcome, LoanRecord, PersonInputs, SimulationParams } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { ACCOUNT_KINDS } from '@shared/model'
import { budgetGoverns } from '@budget/budgetModel'
import { formatMoney, formatPercent } from '@intake/moneyFormat'
import { kindLabel } from '@intake/accountKinds'
import { takesDeposits } from '@intake/sanity'
import { isDateRoute } from '@intake/intakeMap'
import { lineDisplayName } from '@intake/budgetLines'
import { loanSchedule } from '@intake/loanSchedule'
import { purchaseYears } from '@intake/purchases'
import { purchaseNotCharged, purchaseWords } from './drawers/purchaseFields'
import { laterStopFor, spendsFromFirstStop, stopAgeMissing, typedStopsFor, workingPeople } from '@intake/laterStop'
import { stillForTwo } from '@intake/applyForOne'
import { lateSpouseYear, withLateSpouse } from '@engine/lateSpouse'
import { personOffsetsFor } from '@engine/simulate'
import { copy, slots, type StopTimes } from '../../copy'
import type { BandPlanClockAnchor } from '../../bandAnnotations'
import { heroLead } from '../../dateHero'
import { composeDateSplit } from '../../dateSplit'
import { headlineWords } from '../../headlineWords'
import { hostReadingFor } from '../../workbench/whatIfRun'
import type { BalancesYear } from '../../resultSave'
import { draftStopTimes, oneTimeMixOf, tablePerson } from '../../workbench/tableRun'
import { stopWords } from './stopWords'
import { loanEndedBefore, loanEndWords, loanOwedNow, monthYearWords, wallMonth } from './drawers/loanFields'
import { lateIn, livingIn, placeOf, runsOn, speaksToOne, spoken } from './forOne'
import {
  accountCardName,
  expensesView,
  firstToStop,
  goalsAdd,
  incomeAddItems,
  incomeView,
  netWorthView,
  oneTimeKindWord,
  oneTimeTargetOf,
  depositChangeRows,
  payChangeRows,
  savingsView,
  treatmentIdOf,
  type AddMenuView,
  type CardView,
  type ChangeRow,
  type DrawerTarget,
  type Treatment,
  purchaseTarget,
} from './profileView'

export type BlueprintTab = 'net-worth' | 'goals' | 'ise'
export const BLUEPRINT_TABS: readonly BlueprintTab[] = ['net-worth', 'goals', 'ise']

/** The colour a tile's edge and the legend's dash carry (the page maps each to a theme token). */
export type TileTone = 'green' | 'blue' | 'orange' | 'sky' | 'coral' | 'umber'

export interface LegendItem {
  readonly id: string
  readonly label: string
  readonly tone: TileTone
}

export interface BlueprintTile {
  /** Stamped as `data-profile-card`: focus comes back here when its drawer closes. Unique on its tab. */
  readonly id: string
  /** The legend entry it belongs to (Edit hides by it). */
  readonly legend: string
  /** The category word, drawn in small caps above the name (never the colour alone). */
  readonly category: string
  readonly tone: TileTone
  readonly name: string
  readonly value?: string
  readonly note?: string
  /** The answer's own work-optional date (the crown). */
  readonly crowned?: boolean
  /** What the household's spending style costs, under a stop tile that reads the style, in regular weight; once per stop
   *  year (two working people stop in one year, and the first tile carries it). */
  readonly price?: string
  /** A budget line that repeats (gap 4's U8): a repeat mark beside its name, its words saying how often. */
  readonly repeats?: boolean
  readonly target: DrawerTarget
}

export interface BlueprintPerson {
  readonly name: string
  /** "Age 66", or null with no age entered. */
  readonly age: string | null
}

export interface NetWorthColumn {
  readonly person: BlueprintPerson
  readonly tiles: readonly BlueprintTile[]
  /** The column's words when it holds no account. */
  readonly empty: string | null
}

export interface TimelineGroup {
  readonly key: string
  /** The year ("2031") or the years-after-the-stop words. */
  readonly label: string
  /** Both people's ages that year ("Alex 63 · Sam 65"), or the one left's ("Age 63"); null in the after-the-stop groups (no
   *  calendar year). */
  readonly ages: string | null
  readonly tiles: readonly BlueprintTile[]
}

export interface IseLane {
  readonly id: 'income' | 'savings' | 'expenses'
  readonly label: string
  /** One cell per person; null for the household's own row (`shared`). For one person every tile of the lane is in the one
   *  cell, and there is no such row. */
  readonly cells: readonly { readonly tiles: readonly BlueprintTile[]; readonly empty: string | null }[] | null
  readonly shared?: { readonly label: string; readonly tiles: readonly BlueprintTile[] }
}

export type BlueprintBody =
  | {
      readonly kind: 'net-worth'
      readonly columns: readonly NetWorthColumn[]
      /** The loans both people owe, once, under the two columns (gap 4's U13); absent with none. */
      readonly shared?: { readonly label: string; readonly tiles: readonly BlueprintTile[] }
    }
  | {
      readonly kind: 'goals'
      readonly groups: readonly TimelineGroup[]
      readonly after: { readonly heading: string; readonly intro: string; readonly groups: readonly TimelineGroup[] } | null
      readonly unplaced: { readonly heading: string; readonly tiles: readonly BlueprintTile[] } | null
    }
  | { readonly kind: 'ise'; readonly people: readonly BlueprintPerson[]; readonly lanes: readonly IseLane[] }

export interface BlueprintView {
  readonly title: string
  readonly intro: string
  readonly tabsLabel: string
  readonly tabs: readonly { readonly id: BlueprintTab; readonly label: string }[]
  readonly tab: BlueprintTab
  readonly legendLabel: string
  readonly legend: readonly LegendItem[]
  readonly headline: string
  /** The headline prints a figure (Net Worth's total). */
  readonly headlineFigure: boolean
  /** Lines under the headline (Net Worth's stopgaps; the hidden categories). */
  readonly notes: readonly string[]
  readonly edit: { readonly label: string; readonly legend: string }
  /** Absent on a read-only tab, and on Goals (its Profile page adds nothing either). */
  readonly add: AddMenuView | null
  readonly body: BlueprintBody
  /** Lines under the body (Goals' one-figure spending line). */
  readonly lines: readonly string[]
  /** The Goals tab over the answer's own sentence (the crowned date, or the no-date words), whatever Edit hides: the
   *  spending tiles read the crowned date even with the stops hidden. The panel draws the StaleBanner's lines then (the
   *  review's E3; milestone 3's review, round 2; `Shell.tsx`). */
  readonly answerShown: boolean
}

export interface BlueprintInput {
  readonly draft: ScenarioDraft
  readonly tab: BlueprintTab
  readonly readOnly: boolean
  readonly agedBalancesYear: number | undefined
  /** The year the balances on screen were entered and whether that is now (`balancesYearFor`; absent before any save): an
   *  inheritance or gift's Income tile carries R15's note by it, as its card does (gap 5's U4). */
  readonly balancesYear?: BalancesYear
  /** The store's committed answer and its re-figuring flag (the working household's stop year is the answer's). */
  readonly answer: ModelAnswer
  readonly refiguring: boolean
  /** The plan clock (`planClockAnchor`): the work-optional sentence reads it, as Snapshot's does. */
  readonly anchor: BandPlanClockAnchor
  /** Legend ids Edit has hidden on this tab. */
  readonly hidden?: ReadonlySet<string>
  /** R23's line (gap 9's U9), where the answered plan holds a spending style: printed on Goals while the stop tile shows
   *  the answer's date lead (still working) and that lead is not read with the style (not worked out, or the essentials'
   *  own date); where it is, the tile and the lines read the style and no such line prints (S13). The lead says which, the
   *  real reason, so the line is the scope alone (`planRuleScopeAlone`). Null or absent with none. */
  readonly ruleClause?: string | null
}

// ── Shared ───────────────────────────────────────────────────────────────────────────────────────────────────────

const dollars = (v: number): string => slots.workbenchFactDollars(formatMoney(Math.round(v)))
const person = (d: ScenarioDraft, i: number) => tablePerson(d, i, 0, 0)

function personOf(d: ScenarioDraft, i: number): BlueprintPerson {
  const age = d.people[i]?.currentAge
  return { name: person(d, i).label, age: age === undefined ? null : slots.bpAge(age) }
}

/** A Profile card as a tile: its kind's legend, its name, its first row as "label: value", its note. */
function tileOf(card: CardView, legend: LegendItem): BlueprintTile {
  const row = card.rows[0]
  return {
    id: card.id,
    legend: legend.id,
    category: legend.label,
    tone: legend.tone,
    name: card.name,
    ...(row !== undefined ? { value: slots.bpRowValue(row.label, row.value) } : {}),
    ...(card.note !== undefined ? { note: card.note } : {}),
    target: card.target,
  }
}

/** The person a Profile card belongs to, by its drawer target (null: the household's). */
function ownerOf(d: ScenarioDraft, target: DrawerTarget): number | null {
  switch (target.kind) {
    case 'salary':
    case 'social-security':
    case 'work-invest':
    case 'person':
      return target.index
    case 'income':
      return d.incomeStreams[target.index]?.ownerIndex ?? null
    case 'account':
      return d.enteredAccounts[target.index]?.ownerIndex ?? null
    // Retirement age is the one worker's, and both people's where both work.
    case 'later-stop': {
      const working = workingPeople(d)
      return working.length === 1 ? working[0]! : null
    }
    // A couple's inheritance or gift that is one person's sits in that person's cell; one that is both people's is the
    // household's (gap 5's U4), and so is a home sale, which carries no heir (gap 5's U7).
    case 'one-time': {
      const item = d.oneTimeInflows?.[target.index]
      return item !== undefined && 'heirIndex' in item ? (item.heirIndex ?? null) : null
    }
    default:
      return null
  }
}

/** The year the survivor benefit starts on the record of the one who passed, by the run's own rules (`lateSpouse.ts`): null with
 *  a fact of either record still owed, or where one's own benefit is never the smaller. A passing in the plan's first year pays
 *  from the next one. */
function survivorStartYear(d: ScenarioDraft): number | null {
  const run = runsOn(d)
  const late = run.forOne?.record
  const { currentAge, birthYear, birthMonth, pia, socialSecurityClaimAge } = run.people[0]
  if (late === undefined || currentAge === undefined || birthYear === undefined || pia === undefined || socialSecurityClaimAge === undefined) return null
  const start = d.startCalendarYear
  // A benefit reads no sex, stop or pay, so each stands blank here.
  const people: readonly PersonInputs[] = [{ sex: 'female', currentAge, birthYear, ...(birthMonth !== undefined ? { birthMonth } : {}), retirementAge: currentAge, earnedIncomeReal: 0, pia, socialSecurityClaimAge }]
  const years = 120 - currentAge
  // Of a run, `withLateSpouse` reads the record and the first calendar year alone.
  const params = { people, lateSpouse: late, overlay: { startCalendarYear: start } } as unknown as SimulationParams
  const pair = withLateSpouse(params, { people, offsets: personOffsetsFor(people).offsets, deathOffsets: [years] })
  for (let t = 0; t < years; t++) {
    const y = lateSpouseYear(t, pair).survivorYear
    if (y === undefined || !y.survivorEligible || !(y.survivorStream > y.ownStream)) continue
    if (t > 0) return start + t
    // Paid from the plan's first year: it started then or before.
    const yearAt = (age: number): number => start + age - currentAge
    return Math.min(start, late.survivorStartAge === undefined ? Math.max(late.passedYear + 1, yearAt(60)) : yearAt(late.survivorStartAge))
  }
  return null
}

/** The late one's Social Security record as a tile, at the year above. `nowYear`: the calendar's own, so a start it has passed reads in the past. */
function survivorTile(d: ScenarioDraft, legend: LegendItem, nowYear: number): { readonly tile: BlueprintTile; readonly year: number } | null {
  const late = lateIn(d)
  if (late === null) return null
  const year = survivorStartYear(d)
  if (year === null) return null
  const tile: BlueprintTile = {
    id: `ss-${late}`,
    legend: legend.id,
    category: legend.label,
    tone: legend.tone,
    name: slots.profileSocialSecurityOf(person(d, late).possessive),
    value: slots.bpSurvivorStart(year, year < nowYear),
    target: { kind: 'social-security', index: late },
  }
  return { tile, year }
}

// ── Net Worth ────────────────────────────────────────────────────────────────────────────────────────────────────

/** B9's four tax treatments and the inherited IRA's own, in the Investment pages' colours (pre-tax orange, Roth green,
 *  taxable blue, HSA sky, the inherited IRA umber, `palette.ts`'s slot 13). Keyed by treatment id, exhaustive (KTD20): the
 *  old lookup found the legend by its printed label with a `find(…)!`, which threw at runtime on a label it lacked. */
const TREATMENT_LEGEND: Readonly<Record<Treatment, LegendItem>> = {
  pretax: { id: 'pretax', label: copy.investBucketPretax, tone: 'orange' },
  roth: { id: 'roth', label: copy.investBucketRoth, tone: 'green' },
  taxable: { id: 'taxable', label: copy.investBucketTaxable, tone: 'blue' },
  hsa: { id: 'hsa', label: copy.investBucketHsa, tone: 'sky' },
  // U13: its own tone, never coral (Goals' spending wears it); the tile's category word names it, as on every tile.
  inherited: { id: 'inherited', label: copy.investBucketInherited, tone: 'umber' },
}
/** The legend's order on the page: the table's own order, so a treatment named there is drawn (never a hand list beside
 *  it that could leave one out, KTD20). */
const TREATMENTS: readonly LegendItem[] = Object.values(TREATMENT_LEGEND)
/** The Net Worth tab's Loans (gap 4's U13): coral, the one tile colour this tab leaves free (the Expenses lane's own on the
 *  third tab: money going out). Drawn only on a plan that holds a loan. */
const NET_WORTH_LOANS: LegendItem = { id: 'loan', label: copy.loanKind, tone: 'coral' }

/** A loan's Net Worth tile: its balance in parentheses, as of the month it was read, and its last payment's year (Net
 *  Worth's own row words). The card id and the drawer are Net Worth's (`loan-<id>`, the loan by its stable id). */
function loanTile(l: LoanRecord, firstYear: number): BlueprintTile {
  return {
    id: `loan-${l.id}`,
    legend: NET_WORTH_LOANS.id,
    category: copy.loanKind,
    tone: NET_WORTH_LOANS.tone,
    name: l.name,
    value: loanEndedBefore(l, firstYear) ? copy.loanPaidOff : loanOwedNow(l, wallMonth()) ? slots.netWorthDebt(dollars(l.balance)) : copy.loanNotBorrowed,
    note: (l.startsThen === true ? slots.bpLoanStarts : slots.bpLoanNote)(monthYearWords(l.balanceYear, l.balanceMonth), loanEndWords(l)),
    target: { kind: 'loan', id: l.id },
  }
}

function netWorthBody(d: ScenarioDraft): BlueprintBody {
  const loans = d.loans ?? []
  const one = speaksToOne(d)
  const late = lateIn(d)
  const shared = one ? [] : loans.filter((l) => l.owner === 'both').map((l) => loanTile(l, d.startCalendarYear))
  return {
    kind: 'net-worth',
    ...(shared.length > 0 ? { shared: { label: copy.blueprintBothOfYou, tiles: shared } } : {}),
    columns: livingIn(d).map((i) => {
      const tiles: BlueprintTile[] = []
      d.enteredAccounts.forEach((a, index) => {
        if (!one && a.ownerIndex !== i) return
        const legend = TREATMENT_LEGEND[treatmentIdOf(a.kind)]
        tiles.push({
          id: `account-${index}`,
          legend: legend.id,
          category: legend.label,
          tone: legend.tone,
          name: accountCardName(d, a),
          value: a.valueToday === undefined ? copy.profileNotAnswered : dollars(a.valueToday),
          ...(late !== null && placeOf(d, 'accountFrom', index) < 0 ? { note: slots.leftElsewhere(person(d, late).mid) } : {}),
          // The Net Worth page's own target: the account's drawer on what it holds.
          target: { kind: 'account', index, facet: 'holdings' },
        })
      })
      // The column's empty words count its accounts alone: a loan below them is not an account in this person's name.
      const accounts = tiles.length
      for (const l of loans) if (one || l.owner === (i === 0 ? 'first' : 'second')) tiles.push(loanTile(l, d.startCalendarYear))
      return { person: personOf(d, i), tiles, empty: accounts === 0 ? slots.bpNoAccounts(person(d, i).possessive) : null }
    }),
  }
}

// ── Goals ────────────────────────────────────────────────────────────────────────────────────────────────────────

const GOALS_LEGEND: readonly LegendItem[] = [
  { id: 'retirement', label: copy.profileKindRetirement, tone: 'green' },
  { id: 'social-security', label: copy.profileKindSocialSecurity, tone: 'blue' },
  { id: 'medicare', label: copy.profileKindMedicare, tone: 'sky' },
  { id: 'spending', label: copy.blueprintCatSpending, tone: 'coral' },
  // Gap 5's U4: an inheritance or gift at its calendar year, orange (RC_PAIRS: beside green, blue, the tile sky and red);
  // since U11 a home sale shares it, each tile printing its own kind's word. Drawn only on a plan that holds one, and
  // named by the kinds it holds (`blueprintView`'s legend).
  { id: 'one-time', label: copy.oneTimeKind, tone: 'orange' },
  // Gap 4's U13: each loan's last payment at its calendar year, umber (the one tile colour Goals leaves free); drawn only on
  // a plan that holds a loan.
  { id: 'loan', label: copy.loanKind, tone: 'umber' },
]
const goalsLegend = (id: string): LegendItem => GOALS_LEGEND.find((l) => l.id === id)!

/** Where the household's work stop sits: a calendar year (settled), or only words (the answer still to come). `year` is the
 *  first stop; `last` is there where one of them keeps working past it, and a budget's years count from that one. `ruled`: the
 *  words are the answer read with the household's spending style, and `price` what that costs, where S1 asks. */
export type StopAnchor =
  | { readonly kind: 'calendar'; readonly year: number; readonly last?: StopTimes['last']; readonly lead?: string; readonly edge?: boolean; readonly ruled?: true; readonly price?: string }
  | { readonly kind: 'unknown'; readonly lead?: string; readonly ruled?: true }

/**
 * The year 0 of the budget's frame. An all-retired household: the plan's first year. A working household: the answer's
 * date (its own build year plus its offset), only when the answer is SETTLED (final, not re-figuring, dated); a no-date
 * answer keeps its sentence and no year. Where the answer reads the household's spending style, that answer's own date
 * (the style's) and the composer's words: its lead with the style's odds, and the price. Read from the answer, never from
 * ages (insight 132).
 */
export function stopAnchor(d: ScenarioDraft, answer: ModelAnswer, refiguring: boolean, anchor: BandPlanClockAnchor, dateRoute: boolean): StopAnchor {
  if (!dateRoute) return { kind: 'calendar', year: d.startCalendarYear }
  if (answer.kind !== 'date' || answer.outcome.kind !== 'dates' || answer.tier !== 'final' || refiguring) return { kind: 'unknown' }
  const split = composeDateSplit(answer.outcome.floor, answer.outcome.lifestyle)
  const hero: DateTrackOutcome = split.kind === 'single' ? split.track : split.lifestyle
  // The answer's own calendar (heroLead's claim): its build year, with the plan clock that ages it.
  const today = heroLead(hero, answer.outcome.windowTopYears, { ...anchor, startCalendarYear: answer.draft.startCalendarYear })
  const reading = hostReadingFor(answer)
  const words = headlineWords(reading, { host: { kind: 'ringless' }, planClockYears: anchor.yearsSincePlanBuilt }, { lead: today })
  if (words.kind === 'ruled' && reading.kind === 'working') {
    // The style's own stop year, as the rings read it: with no date with the style, the sentence and no year.
    if (reading.stop.basis === 'window-last') return { kind: 'unknown', lead: words.ruledLead, ruled: true }
    return {
      kind: 'calendar',
      ...draftStopTimes(answer.draft, reading.stop.offsetYears),
      lead: words.ruledLead,
      edge: reading.edge,
      ruled: true,
      ...(words.price !== null ? { price: words.price } : {}),
    }
  }
  // As entered: the style not read (its reason said after the lead), or none held.
  const lead = words.kind === 'entered' ? words.lead : today
  if (hero.kind === 'no-date-in-window') return { kind: 'unknown', lead }
  const at = hero.kind === 'at-typed-stop' ? hero.atStop.offsetYears : hero.offsetYears
  return { kind: 'calendar', ...draftStopTimes(answer.draft, at), lead, edge: hero.kind === 'window-edge-unconfirmed' }
}

interface Placed {
  readonly tile: BlueprintTile
  /** A calendar year, a count of years after the stop, or neither (a fact still missing). */
  readonly at: { readonly kind: 'year'; readonly year: number } | { readonly kind: 'after'; readonly years: number } | { readonly kind: 'none' }
  /** Order inside a group: stops, claims, Medicare, spending, an inheritance or gift, then a loan's last payment. */
  readonly rank: number
}

/** A repeating line's words (gap 4's U8, R11): "every N years", never "a year" or "for N years"; with an end, how many
 *  times it is charged (its last on the calendar), counted through `isActiveAt`'s rule: start, then every N inside it. */
function repeatValue(line: BudgetLineItem, everyYears: number, amount: string, stop: StopAnchor): { readonly value: string; readonly once: boolean } {
  const times = line.endYear === undefined ? null : Math.floor((line.endYear - line.startYear) / everyYears) + 1
  const once = times === 1
  if (stop.kind === 'calendar') {
    const from = stop.year + line.startYear
    if (times === null) return { value: slots.bpLineEveryFrom(amount, everyYears, from), once }
    return { value: once ? slots.bpLineOnceIn(amount, from) : slots.bpLineEveryTimes(amount, everyYears, times, from + (times - 1) * everyYears), once }
  }
  if (times === null) return { value: slots.bpLineEveryOnward(amount, everyYears), once }
  return { value: once ? slots.bpLineOnce(amount) : slots.bpLineEveryTimesAfter(amount, everyYears, times), once }
}

/** A line's value with how its cost changes (gap 4's review): a line that goes up with prices reads as before. `charges`:
 *  a repeat charged more than once says "each time"; one charged once (its window holds one charge, `repeatValue`'s
 *  "once") never implies a second (round 2: "once, in 2026, the same dollar amount each time"). */
function withRate(value: string, line: BudgetLineItem, buildYear: number, charges: 'yearly' | 'repeat' | 'once'): string {
  const g = line.growthRate
  if (g === undefined || !Number.isFinite(g)) return value
  if (g !== 0) return slots.bpLineRising(value, buildYear, formatPercent(g))
  return charges === 'once' ? slots.bpLineSameDollarsOnce(value) : slots.bpLineSameDollars(value, charges === 'repeat')
}

function lineTile(line: BudgetLineItem, index: number, stop: StopAnchor, buildYear: number): Placed {
  const legend = goalsLegend('spending')
  const amount = formatMoney(Math.round(line.annualAmountReal))
  const years = line.endYear === undefined ? null : line.endYear - line.startYear + 1
  const base = { id: `bp-line-${index}`, legend: legend.id, category: legend.label, tone: legend.tone, name: lineDisplayName(line), target: { kind: 'living' } } as const
  if (!Number.isInteger(line.startYear) || line.startYear < 0) return { tile: { ...base, value: copy.profileNotAnswered }, at: { kind: 'none' }, rank: 3 }
  if (line.everyYears !== undefined) {
    const r = repeatValue(line, line.everyYears, amount, stop)
    const tile = { ...base, value: withRate(r.value, line, buildYear, r.once ? 'once' : 'repeat'), repeats: true }
    return { tile, at: stop.kind === 'calendar' ? { kind: 'year', year: stop.year + line.startYear } : { kind: 'after', years: line.startYear }, rank: 3 }
  }
  if (stop.kind === 'calendar') {
    const from = stop.year + line.startYear
    const value = years === null ? slots.bpLineFrom(amount, from) : slots.bpLineSpan(amount, years, stop.year + line.endYear!)
    return { tile: { ...base, value: withRate(value, line, buildYear, 'yearly') }, at: { kind: 'year', year: from }, rank: 3 }
  }
  const value = years === null ? slots.bpLineOnward(amount) : slots.bpLineFor(amount, years)
  return { tile: { ...base, value: withRate(value, line, buildYear, 'yearly') }, at: { kind: 'after', years: line.startYear }, rank: 3 }
}

function goalsBody(d: ScenarioDraft, stop: StopAnchor, nowYear: number): { body: BlueprintBody; lines: string[] } {
  const start = d.startCalendarYear
  const placed: Placed[] = []
  const living = livingIn(d)
  const run = runsOn(d)
  // One of two workers who keeps on past the first stop: their tile sits at the last one, and the date's on the other's.
  const later = laterStopFor(d)
  // A budget's years count from the last stop, or from the first where Retirement expenses start there.
  const fromFirst = spendsFromFirstStop(d)
  const budgetStop: StopAnchor = stop.kind === 'calendar' && stop.last !== undefined && !fromFirst ? { ...stop, year: stop.last.year } : stop
  // The engine's clock: a person's age in a year is their current age plus the years from the plan's first year.
  const yearAtAge = (i: number, age: number | undefined): number | null => {
    const now = d.people[i]?.currentAge
    return now === undefined || age === undefined ? null : start + (age - now)
  }
  for (const i of living) {
    const p = d.people[i]!
    const who = person(d, i)
    // The stop they entered, or that it is still owed beside the other one's: then B9 finds no date.
    const entered = stopWords(d, i)?.work ?? (stopAgeMissing(d).includes(i) ? copy.profileNotAnswered : undefined)
    // Each person's stop: a retired person's entered age; a working person's is the answer's date.
    const retirement = goalsLegend('retirement')
    const opens: DrawerTarget = p.workStatus === 'working' ? { kind: 'later-stop' } : { kind: 'person', index: i }
    const stopBase = { id: `retirement-${i}`, legend: retirement.id, category: retirement.label, tone: retirement.tone, name: slots.profileRetirementOf(who.possessive), target: opens } as const
    if (p.workStatus === 'working') {
      if (later?.personIndex === i) {
        placed.push(
          stop.kind === 'calendar' && stop.last !== undefined
            ? { tile: { ...stopBase, value: entered ?? slots.snapshotRingLastStop(stop.last.who, stop.last.year) }, at: { kind: 'year', year: stop.last.year }, rank: 0 }
            : { tile: { ...stopBase, value: entered ?? slots.bpKeepsWorking(later.years, firstToStop(d, i)) }, at: { kind: 'after', years: fromFirst ? later.years : 0 }, rank: 0 },
        )
      } else if (stop.kind === 'calendar') {
        // Everyone else still working stops in the one year, so the price stands once, on the first of them.
        const first = living.find((j) => d.people[j]!.workStatus === 'working' && j !== later?.personIndex) === i
        placed.push({
          tile: {
            ...stopBase,
            value: entered ?? stop.lead ?? copy.profileFindsDate,
            ...(stop.edge === true ? { note: slots.dateWindowEdgeNote(stop.year) } : {}),
            ...(stop.price !== undefined && first ? { price: stop.price } : {}),
            crowned: true,
          },
          at: { kind: 'year', year: stop.year },
          rank: 0,
        })
      } else {
        placed.push({
          tile: { ...stopBase, value: entered ?? stop.lead ?? copy.profileFindsDate },
          // "After" counts from the first year nobody works, which is not this one's stop where the other keeps on; or from
          // this one's, where Retirement expenses start there.
          at: later === undefined || fromFirst ? { kind: 'after', years: 0 } : { kind: 'none' },
          rank: 0,
        })
      }
    } else if (p.workStatus === 'retired' && p.retirementAge !== undefined) {
      const year = yearAtAge(i, p.retirementAge)
      placed.push({ tile: { ...stopBase, value: slots.profileStoppedAt(p.retirementAge) }, at: year === null ? { kind: 'none' } : { kind: 'year', year }, rank: 0 })
    } else {
      placed.push({ tile: { ...stopBase, value: copy.profileNotAnswered }, at: { kind: 'none' }, rank: 0 })
    }
    // Each claim age (the Income page's Social Security card's drawer).
    const ss = goalsLegend('social-security')
    const claimYear = yearAtAge(i, p.socialSecurityClaimAge)
    placed.push({
      tile: {
        id: `ss-${i}`,
        legend: ss.id,
        category: ss.label,
        tone: ss.tone,
        name: slots.profileSocialSecurityOf(who.possessive),
        value: p.socialSecurityClaimAge === undefined ? copy.profileNotAnswered : slots.bpClaimAt(p.socialSecurityClaimAge),
        target: { kind: 'social-security', index: i },
      },
      at: claimYear === null ? { kind: 'none' } : { kind: 'year', year: claimYear },
      rank: 1,
    })
    // Medicare at 65: eligibility, never an enrollment asserted from an age. For a member still working the engine bills
    // it from 65 or from the stop, whichever is later, so the tile says exactly that.
    const medicare = goalsLegend('medicare')
    const medicareYear = yearAtAge(i, 65)
    placed.push({
      tile: {
        id: `medicare-${i}`,
        legend: medicare.id,
        category: medicare.label,
        tone: medicare.tone,
        name: slots.bpMedicareOf(who.possessive),
        value: medicareYear === null ? copy.profileNotAnswered : p.workStatus !== 'working' ? copy.blueprintMedicareRetired : later?.coversBoth === false ? copy.blueprintMedicareFirstStop : copy.blueprintMedicareWorking,
        target: { kind: 'medicare' },
      },
      at: medicareYear === null ? { kind: 'none' } : { kind: 'year', year: medicareYear },
      rank: 2,
    })
  }
  const survivor = survivorTile(d, goalsLegend('social-security'), nowYear)
  if (survivor !== null) placed.push({ tile: survivor.tile, at: { kind: 'year', year: survivor.year }, rank: 1 })
  const lines: string[] = []
  // The lines the run reads: with one of them passed, each at one person's share until its card is saved again.
  if (budgetGoverns(run.budget) && run.budget !== undefined) run.budget.forEach((line, k) => placed.push(lineTile(line, k, budgetStop, start)))
  else lines.push(copy.blueprintSpendingOneFigure)
  // Each inheritance or gift and each home sale at its own calendar year (KTD1: never a year counted from the work stop),
  // on both routes; its own kind's word and its own drawer (gap 5's U11). A sale's value is the money it keeps, or, closed
  // by the save (R17), that it closed and its tax still counts: never "$0".
  const oneTime = goalsLegend('one-time')
  ;(d.oneTimeInflows ?? []).forEach((item, k) => {
    // One that went to someone else never comes: its card and its Income tile say so.
    if (placeOf(d, 'oneTimeFrom', k) < 0) return
    placed.push({
      tile: {
        id: `one-time-${k}`,
        legend: oneTime.id,
        category: oneTimeKindWord(item),
        tone: oneTime.tone,
        name: item.name,
        value:
          item.kind === 'gift' ? dollars(item.amountReal) : item.closed === true ? (item.year < start ? copy.profileRowClosed : copy.homeSaleTileClosed) : slots.homeSaleTileKept(dollars(saleKept(d, item))),
        target: oneTimeTargetOf(item, k),
      },
      at: { kind: 'year', year: item.year },
      rank: 4,
    })
  })

  // Each loan's last payment at its own calendar year (gap 4's U13): the walk's last-charge year, an early payoff's
  // included, in Net Worth's own words. A payment that never ends (refused by the drawer) has no year to sit at, and is
  // not a missing fact, so it draws no tile here (Net Worth's row says so).
  const loanLegend = goalsLegend('loan')
  for (const l of d.loans ?? []) {
    const end = loanSchedule(l, l.balanceYear, l.balanceYear).lastChargeYear
    if (end === null) continue
    placed.push({
      tile: { id: `bp-loan-${l.id}`, legend: loanLegend.id, category: copy.loanKind, tone: loanLegend.tone, name: l.name, value: loanEndWords(l), target: { kind: 'loan', id: l.id } },
      at: { kind: 'year', year: end },
      rank: 5,
    })
  }

  // Each purchase at its first calendar year still in the plan, never counted from the stop. It shares the spending
  // category: that is what it is, and every other tile colour is taken here. One the plan never charges sits at its own year.
  const spending = goalsLegend('spending')
  for (const p of d.purchases ?? []) {
    const never = purchaseNotCharged(d, p)
    placed.push({
      tile: {
        id: `bp-purchase-${p.id}`,
        legend: spending.id,
        category: copy.purchaseKind,
        tone: spending.tone,
        name: p.name,
        value: purchaseWords(p, start),
        ...(never !== null ? { note: never } : {}),
        ...(p.everyYears !== undefined && p.throughYear !== p.year ? { repeats: true } : {}),
        target: purchaseTarget(d, p),
      },
      at: { kind: 'year', year: purchaseYears(p, start, start + 100)[0] ?? p.year },
      rank: 4,
    })
  }

  const byRank = (a: Placed, b: Placed) => a.rank - b.rank
  const agesIn = (year: number): string | null => {
    const parts = living.flatMap((i) => {
      const now = d.people[i]?.currentAge
      if (now === undefined) return []
      return [living.length === 1 ? slots.bpAge(now + (year - start)) : slots.bpAgeOf(person(d, i).label, now + (year - start))]
    })
    return parts.length === 0 ? null : slots.bpAges(parts)
  }
  const years = [...new Set(placed.flatMap((p) => (p.at.kind === 'year' ? [p.at.year] : [])))].sort((a, b) => a - b)
  const groups: TimelineGroup[] = years.map((year) => ({
    key: `year-${year}`,
    label: String(year),
    ages: agesIn(year),
    tiles: placed.filter((p) => p.at.kind === 'year' && p.at.year === year).sort(byRank).map((p) => p.tile),
  }))
  const afterYears = [...new Set(placed.flatMap((p) => (p.at.kind === 'after' ? [p.at.years] : [])))].sort((a, b) => a - b)
  const after =
    afterYears.length === 0
      ? null
      : {
          heading: fromFirst ? copy.blueprintAfterFirstHeading : copy.blueprintAfterHeading,
          intro: typedStopsFor(d) !== undefined ? (fromFirst ? copy.blueprintAfterFirstTyped : copy.blueprintAfterTyped) : fromFirst ? copy.blueprintAfterFirstIntro : copy.blueprintAfterIntro,
          groups: afterYears.map((n) => ({
            key: `after-${n}`,
            label: slots.bpAfterStop(n, fromFirst),
            ages: null,
            tiles: placed.filter((p) => p.at.kind === 'after' && p.at.years === n).sort(byRank).map((p) => p.tile),
          })),
        }
  const none = placed.filter((p) => p.at.kind === 'none').sort(byRank).map((p) => p.tile)
  return {
    body: { kind: 'goals', groups, after, unplaced: none.length === 0 ? null : { heading: copy.blueprintUnplacedHeading, tiles: none } },
    lines,
  }
}

// ── Income, Savings, Expenses ────────────────────────────────────────────────────────────────────────────────────

const ISE_LEGEND: readonly LegendItem[] = [
  { id: 'income', label: copy.shellPageIncome, tone: 'green' },
  { id: 'savings', label: copy.shellPageSavings, tone: 'blue' },
  { id: 'expenses', label: copy.shellPageExpenses, tone: 'coral' },
]
const iseLegend = (id: IseLane['id']): LegendItem => ISE_LEGEND.find((l) => l.id === id)!

function iseBody(d: ScenarioDraft, readOnly: boolean, balances: BalancesYear | undefined, nowYear: number): BlueprintBody {
  const living = livingIn(d)
  const one = speaksToOne(d)
  const late = lateIn(d)
  const perPerson = (cards: readonly CardView[], legend: LegendItem, empty: (i: number) => string | null) =>
    living.map((i) => {
      const tiles = cards.filter((c) => one || ownerOf(d, c.target) === i).map((c) => tileOf(c, legend))
      return { tiles, empty: tiles.length === 0 ? empty(i) : null }
    })
  // A tile prints its card's first row alone, today's pay or deposit, so each later change stands under it, after what the card's
  // own note says.
  const withChanges = (c: CardView, changes: readonly ChangeRow[]): CardView =>
    changes.length === 0 ? c : { ...c, note: `${c.note === undefined ? '' : `${c.note} `}${changes.map((r) => slots.bpRowValue(r.label, r.value)).join('. ')}` }
  const withPayChanges = (c: CardView): CardView => (c.target.kind === 'salary' ? withChanges(c, payChangeRows(d, c.target.index)) : c)
  // Where left over income goes, and Tax deductions, are tiles only once answered: they owe nothing, and blank would add a row
  // to every plan.
  const income = incomeView(d, readOnly, balances).cards.map(withPayChanges).flatMap((c) => {
    if (c.id === 'retired-income') return d.retiredIncomeLeft === undefined ? [] : [c]
    if (c.id === 'later-stop') {
      // The tile prints the first row: Goals says already that B9 finds the date, and a second stop goes under the first.
      if (!d.people.some((p) => p.plannedStop !== undefined)) return c.rows.length > 1 ? [{ ...c, rows: c.rows.slice(1) }] : []
      const stops = c.rows.filter((r) => r.label !== copy.stopRowLastPay).slice(0, workingPeople(d).length)
      return [withChanges(c, stops.slice(1))]
    }
    if (c.id !== 'tax-deductions') return [c]
    const rows = c.rows.filter((r) => r.value !== copy.taxDeductionsNone)
    return rows.length > 0 ? [{ ...c, rows }] : []
  })
  // The household's own income (a both-people inheritance or gift): a "Both of you" row under the two cells, the Expenses
  // lane's shape (gap 5's U4). Absent while there is none.
  const incomeTile = (c: CardView): BlueprintTile => tileOf(c, c.id === 'tax-deductions' ? { ...iseLegend('income'), label: copy.taxDeductionsKind } : iseLegend('income'))
  const sharedIncome = one ? [] : income.filter((c) => ownerOf(d, c.target) === null).map(incomeTile)
  // One person's own cell holds the household's too, and the late one's record as what it still pays.
  const oneIncome = (): readonly BlueprintTile[] => {
    const survivor = survivorTile(d, iseLegend('income'), nowYear)
    return income.flatMap((c) => (late === null || c.id !== `ss-${late}` ? [incomeTile(c)] : survivor === null ? [] : [survivor.tile]))
  }
  const savings = savingsView(d, readOnly).cards.map((c) => {
    const account = c.target.kind === 'account' ? d.enteredAccounts[c.target.index] : undefined
    return account === undefined ? c : withChanges(c, depositChangeRows(d, account))
  })
  const expenses = expensesView(d).cards
  return {
    kind: 'ise',
    people: living.map((i) => personOf(d, i)),
    lanes: [
      {
        id: 'income',
        label: iseLegend('income').label,
        cells: one ? [{ tiles: oneIncome(), empty: null }] : perPerson(income, iseLegend('income'), () => null),
        ...(sharedIncome.length > 0 ? { shared: { label: copy.blueprintBothOfYou, tiles: sharedIncome } } : {}),
      },
      {
        id: 'savings',
        label: iseLegend('savings').label,
        // A retired person's accounts take no deposits (the Savings page's own rule): the cell says so. A working person's
        // empty cell is that person's own line (the Savings page's sentence is about the household), with door words
        // naming this page's Add menu only where it is drawn (a read-only tab has none). An unanswered work status is
        // never "work has stopped" (milestone 3's review, round 2): the cell says it is still needed, on Family.
        cells: perPerson(savings, iseLegend('savings'), (i) => {
          const status = d.people[i]?.workStatus
          if (status === 'working') return slots.bpNoDepositAccount(person(d, i).possessive, readOnly ? null : { menu: copy.blueprintAdd, item: copy.blueprintAddAccount })
          return status === 'retired' ? copy.blueprintNothingGoesIn : slots.profileWorkUnanswered(person(d, i).possessive)
        }),
      },
      {
        id: 'expenses',
        label: iseLegend('expenses').label,
        ...(one
          ? { cells: perPerson(expenses, iseLegend('expenses'), () => null) }
          : { cells: null, shared: { label: copy.blueprintBothOfYou, tiles: expenses.map((c) => tileOf(c, iseLegend('expenses'))) } }),
      },
    ],
  }
}

// ── The page ─────────────────────────────────────────────────────────────────────────────────────────────────────

const LEGENDS: Readonly<Record<BlueprintTab, readonly LegendItem[]>> = { 'net-worth': TREATMENTS, goals: GOALS_LEGEND, ise: ISE_LEGEND }
export const legendFor = (tab: BlueprintTab): readonly LegendItem[] => LEGENDS[tab]

/** The Add menus, the Profile pages' own (Net Worth's accounts; Income, Savings, Expenses: income and accounts). */
function addFor(tab: BlueprintTab, d: ScenarioDraft, readOnly: boolean, agedBalancesYear: number | undefined): AddMenuView | null {
  if (tab === 'goals') return goalsAdd(readOnly)
  if (readOnly) return null
  if (tab === 'net-worth') {
    // Less a home's figure: this page draws no tile for one (Balance Sheet and Cash Flows count it).
    const add = netWorthView(d, agedBalancesYear, readOnly).add
    return add === null ? null : { ...add, items: add.items.filter((i) => i.id !== 'home') }
  }
  return {
    label: copy.blueprintAdd,
    items: [
      { id: 'income', label: copy.blueprintAddIncome, items: incomeAddItems() },
      // This tab's accounts are Savings' (the deposits), so it offers only a kind that takes them (U10's per-page split): never
      // the inherited IRA, which Net Worth's Add menu offers.
      { id: 'account', label: copy.blueprintAddAccount, items: ACCOUNT_KINDS.filter(takesDeposits).map((k) => ({ id: k, label: kindLabel(k), target: { kind: 'new-account', accountKind: k } as const })) },
    ],
  }
}

/** Drop the tiles of every hidden legend entry (Edit's checklist). */
function hide(body: BlueprintBody, hidden: ReadonlySet<string>): BlueprintBody {
  if (hidden.size === 0) return body
  const keep = (tiles: readonly BlueprintTile[]) => tiles.filter((t) => !hidden.has(t.legend))
  const groups = (gs: readonly TimelineGroup[]) => gs.map((g) => ({ ...g, tiles: keep(g.tiles) })).filter((g) => g.tiles.length > 0)
  switch (body.kind) {
    case 'net-worth': {
      const shared = body.shared === undefined ? [] : keep(body.shared.tiles)
      const { shared: _drop, ...rest } = body
      return {
        ...rest,
        columns: body.columns.map((c) => ({ ...c, tiles: keep(c.tiles) })),
        ...(body.shared !== undefined && shared.length > 0 ? { shared: { ...body.shared, tiles: shared } } : {}),
      }
    }
    case 'goals': {
      const after = body.after === null ? null : { ...body.after, groups: groups(body.after.groups) }
      const unplaced = body.unplaced === null ? null : { ...body.unplaced, tiles: keep(body.unplaced.tiles) }
      return {
        ...body,
        groups: groups(body.groups),
        after: after !== null && after.groups.length > 0 ? after : null,
        unplaced: unplaced !== null && unplaced.tiles.length > 0 ? unplaced : null,
      }
    }
    case 'ise':
      return {
        ...body,
        lanes: body.lanes
          .filter((l) => !hidden.has(l.id))
          .map((l) => ({ ...l, ...(l.cells !== null ? { cells: l.cells.map((c) => ({ ...c, tiles: keep(c.tiles) })) } : {}) })),
      }
  }
}

export function blueprintView(input: BlueprintInput): BlueprintView {
  const { tab, readOnly, agedBalancesYear, answer, refiguring, anchor } = input
  // With one of them passed, the one left is "you" on this page. No Save reads it: a tile hands its drawer an index alone.
  const d = spoken(input.draft)
  const hidden = input.hidden ?? new Set<string>()
  // Goals names one-time money only on a plan that holds some (an entry with no tile would be a category of nothing), and
  // by the kinds it holds (gap 5's U11): an inheritance or gift, a home sale, or both.
  const mix = oneTimeMixOf((d.oneTimeInflows ?? []).filter((_, k) => placeOf(d, 'oneTimeFrom', k) >= 0).map((item) => item.kind))
  const oneTimeLabel = mix === 'sale' ? copy.homeSaleKind : mix === 'both' ? copy.blueprintCatOneTimeBoth : copy.oneTimeKind
  // Loans are named on Net Worth and Goals only on a plan that holds one (gap 4's U13).
  const hasLoans = (d.loans ?? []).length > 0
  const legend =
    tab === 'net-worth'
      ? hasLoans
        ? [...TREATMENTS, NET_WORTH_LOANS]
        : TREATMENTS
      : tab !== 'goals'
        ? legendFor(tab)
        : legendFor(tab)
            .filter((l) => (l.id !== 'one-time' || mix !== null) && (l.id !== 'loan' || hasLoans))
            .map((l) => (l.id === 'one-time' ? { ...l, label: oneTimeLabel } : l))
  const dateRoute = isDateRoute(d)
  let body: BlueprintBody
  let headline: string
  let notes: string[] = []
  let lines: string[] = []
  let answerShown = false
  if (tab === 'net-worth') {
    const worth = netWorthView(d, agedBalancesYear, readOnly)
    headline = slots.profileInvestmentTotal(copy.snapshotInvestedTitle, worth.total)
    notes = [...worth.notes]
    body = netWorthBody(d)
  } else if (tab === 'goals') {
    headline = copy.shellPageGoals
    const stop = stopAnchor(d, answer, refiguring, anchor, dateRoute)
    answerShown = stop.lead !== undefined
    const goals = goalsBody(d, stop, anchor.startCalendarYear + anchor.yearsSincePlanBuilt)
    body = goals.body
    lines = goals.lines
    if (dateRoute && answerShown && stop.ruled !== true && input.ruleClause != null) notes = [input.ruleClause]
    // The tiles hold one person's share of each line, and the card still holds the couple's.
    if (budgetGoverns(d.budget) && stillForTwo(d, 'retirement') && !hidden.has('spending')) notes.push(copy.blueprintLinesForOne)
  } else {
    headline = copy.blueprintTabIse
    body = iseBody(d, readOnly, input.balancesYear, anchor.startCalendarYear + anchor.yearsSincePlanBuilt)
  }
  const hiddenLabels = legend.filter((l) => hidden.has(l.id)).map((l) => l.label)
  const shown = hide(body, hidden)
  return {
    title: copy.shellPageBlueprint,
    intro: copy.blueprintIntro,
    tabsLabel: copy.blueprintTabsLabel,
    tabs: [
      { id: 'net-worth', label: copy.shellPageNetWorth },
      { id: 'goals', label: copy.shellPageGoals },
      { id: 'ise', label: copy.blueprintTabIse },
    ],
    tab,
    legendLabel: copy.blueprintLegendLabel,
    legend,
    headline,
    headlineFigure: tab === 'net-worth',
    notes: [...notes, ...(hiddenLabels.length > 0 ? [slots.bpHidden(hiddenLabels)] : [])],
    edit: { label: copy.blueprintEdit, legend: copy.blueprintEditLegend },
    add: addFor(tab, d, readOnly, agedBalancesYear),
    body: shown,
    lines,
    answerShown,
  }
}
