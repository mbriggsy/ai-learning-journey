/**
 * src/ui/screens/retirement/socialSecurityView.ts: Retirement → Social Security, the pure composers (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC9; ref 2.14; `rc-analysis/FRAME_social-security-cumulative-break-even.png`,
 * `comparison-tab-social-security-module__…png`, `summary-tab-social-security-module__…png`,
 * `FRAME_social-security-action-items-filing-instructions.png`).
 *
 * THE STRATEGIES ({@link claimStrategies}). Each is one claim age per person not yet claimed: your plan's own ages; the
 * earliest whole age still open, `max(62, current age)` (the `claim-age` lever takes whole years and refuses an age
 * already passed, `whatIf.ts`'s `claim-age-in-the-past`); full retirement age rounded up to the whole year
 * (`fraMonthsForBirthYear`), never before the current age; and 70. A strategy is a claim-age bundle holding a lever only
 * where its age differs from the plan's, so a strategy that IS the plan is the empty bundle (the plan's own rows and
 * reading, no run). Strategies with the same ages for everyone coincide: the first in order is kept (your plan's own
 * ages first) and a line names which coincide. A person already claiming is fixed, said in words, and never in a bundle.
 * The pair the search over every age found (`agesSearch.ts`) is one more choice, first in the order, once it is found: it
 * takes the place of a fixed choice that means the same ages, and it is never the plan's own.
 *
 * ONE FUTURE, NAMED. Every yearly figure is the steady market's (the ledger's `socialSecurity` per year), so every chart
 * title and key-metric sentence names it, and a one-path figure is never read as the odds (plan 4.0). The odds under
 * each Summary bar are each strategy's own many-futures reading, through the one ring composer (`ringFace`).
 *
 * READ WITH THE STYLE ({@link ClaimsNotesInput.styled}; 2026-12-28): where your plan's answer reads its spending style, so do
 * Summary's odds, at the year that answer gives, and a table straight under the bars, always open, gives each choice's count
 * with the style, without it, and what the style takes off spending. The dollars, the order and the leader stay as entered,
 * in the plan's entered stop year, and the notes say so: a choice ranked under a style could win by forcing more cuts.
 *
 * MONEY HAS A GRAIN (insight 146). The lifetime totals, their difference and the running totals the break-even compares
 * are each snapped to the grain they print at before they are compared or differenced, so "about the same" means equal
 * as printed, and a crossing is never decided on dollars the page cannot show.
 *
 * THE BREAK-EVEN ({@link breakEvenIndex}) is the year one side passes the other FOR GOOD, whichever picker holds the later
 * claim: two streams whose onsets are decoupled (two claim ages, a survivor benefit, a death before the later claim) can
 * cross more than once (insight 045), so the last change of lead is the one that holds, whether the side passing started
 * behind (an odd count of changes) or ahead (an even count). Only the steady market's years while one of you lives are
 * read: a crossing after the second death is not one. A last year whose two totals print the same has no leader, so it
 * reads "about the same" by then on either branch, never "stays ahead".
 */
import { claimStart, firstCheckYear } from '@engine/birthMonth'
import { birthMonthsOf } from '../../birthMonthWords'
import { fraMonthsForBirthYear } from '@engine/constants/socialSecurity'
import { householdBenefits } from '@engine/socialSecurityBenefit'
import { countedPia, hasBenefitToStart } from '@intake/benefitCut'
import { survivorBenefitOf } from '@intake/survivorBenefit'
import { SS_CLAIM_MAX, SS_CLAIM_MIN } from '@intake/sanity'
import { niceLattice, type DollarLattice } from '@viz/bandData'
import type { LedgerYearRow, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { offsetFromAge, type TimeAxis } from '../../displaySettings'
import { formatDeltaDollar, mmAxisFormatterFor } from '../../money'
import type { ReadWith } from '../../outcomeStates'
import { ringFace } from '../../ringReading'
import { answerOnEssentials, draftStopTimes, enteredStopWords, firstRetiredYear, stopTimesOf, tablePerson, type TableMeta, type TablePerson } from '../../workbench/tableRun'
import { styledHalfOf, type StyledHalf, type WhatIfReading, type WhatIfSlotView } from '../../workbench/whatIfRun'
import { lifespansLine } from '../../workbench/yearTableChrome'
import { compactDollars } from '../tax/summaryView'
import type { RunRows } from './cashFlowsView'
import type { StyledReading } from './stressView'
import { lowerNote, styleCells, type StyleTableView } from './styleTableView'

// ── The strategies ──────────────────────────────────────────────────────────────────────────────────────────────

export type StrategyId = 'searched' | 'plan' | 'earliest' | 'fra' | 'seventy'

/** RightCapital's order (its "Current strategy" first once "optimal" is set aside). */
export const STRATEGY_ORDER: readonly StrategyId[] = ['plan', 'earliest', 'fra', 'seventy']

const LABEL: Readonly<Record<StrategyId, string>> = {
  searched: copy.claimsStrategySearched,
  plan: copy.claimsStrategyPlan,
  earliest: copy.claimsStrategyEarliest,
  fra: copy.claimsStrategyFra,
  seventy: copy.claimsStrategySeventy,
}

const PHRASE: Readonly<Record<StrategyId, string>> = {
  searched: copy.claimsPhraseSearched,
  plan: copy.claimsPhrasePlan,
  earliest: copy.claimsPhraseEarliest,
  fra: copy.claimsPhraseFra,
  seventy: copy.claimsPhraseSeventy,
}

export interface ClaimStrategy {
  readonly id: StrategyId
  /** The picker's, the legend's and the bar's name. */
  readonly label: string
  /** The name inside a sentence ("starting at 70"). */
  readonly phrase: string
  /** Each person's claim age in this strategy; null for a person who has no choice (already claiming, or no benefit). */
  readonly ages: readonly (number | null)[]
  /** The claim-age levers: one per person whose age here differs from the plan's (empty: the plan itself). */
  readonly bundle: readonly WhatIfLeverV6[]
}

/** One person as the page speaks of them. */
export interface ClaimPerson {
  readonly index: number
  readonly words: TablePerson
  readonly currentAge: number
  readonly planAge: number
  readonly birthYear: number
  /** Social Security already started (the engine's own test: claimed once the current age reaches the claim age). */
  readonly claimed: boolean
  /** The plan's first year where {@link claimed} and the starting age is reached in that year, else null. Today can be before it (each
   *  January, for whoever starts that year), so the words name the year and never say it has started. Null too once the calendar has
   *  passed that year: it has started. */
  readonly startsIn: number | null
  /** A claim age to choose: not yet claimed, and a benefit to claim (their own, or a spouse's through theirs). */
  readonly chooser: boolean
  /** The yearly benefit in today's dollars this year, the engine's own amounts (`householdBenefits`): the own benefit,
   *  plus the spousal part only once the other person has filed (the engine pays it from the later of the two claims,
   *  `benefitYear.ts`'s `spousalStart`). */
  readonly benefit: number
  /** Someone's pay (their own, or for a spousal part the other person's) can hold part of {@link benefit} back this year,
   *  and the figure is from before that. */
  readonly heldBack: boolean
  /** Their first year of Social Security is in the plan, and B9 counts all of it: a benefit, a claim age not yet past, and
   *  no birth month. */
  readonly monthBlank: boolean
  /** Their month is blank, their own benefit started before the plan, and a spousal part starts after it, before the plan or
   *  in it, when the other one files, at an age that can cut it: the engine takes the whole age they turn that year (`spousalMonthsBeforeFra`,
   *  `socialSecurityBenefit.ts`). Asked at the earliest start this page shows for the other one. */
  readonly spousalMonthBlank: boolean
}

export type ClaimChoices =
  | {
      readonly kind: 'choices'
      readonly people: readonly ClaimPerson[]
      readonly strategies: readonly ClaimStrategy[]
      /** Which strategies coincide, one line per set (the dropped ones named beside the one kept). */
      readonly coincide: readonly string[]
      /** A line per person whose age is fixed (already claiming, or no benefit). */
      readonly fixed: readonly string[]
    }
  /** Everyone with a benefit already claims it: no choice left. `survivorLine`: on a plan for the one left, the benefit on the
   *  record of the one who passed, which can be the only one there is. */
  | { readonly kind: 'all-claimed'; readonly people: readonly ClaimPerson[]; readonly survivorLine?: string }
  /** No one has a benefit. */
  | { readonly kind: 'none' }

const capitalize = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

/** Full retirement age rounded up to the whole year (66 and 2 to 10 months for births from 1955 to 1959 → 67). */
export function fraWholeYears(birthYear: number): number {
  return Math.ceil(fraMonthsForBirthYear(birthYear, 'retirement') / 12)
}

/** Can a blank birth month change what a spousal part is cut by? The part starts the month `other` files at `claim`, before
 *  the plan or in it, and its cut is for life. Only a start later than January of the person's own claim year counts here (a
 *  blank month files in January): else the part starts with their own benefit, cut by the age they claimed at. Born in
 *  December, the person is furthest from full retirement age at the start: past it even so, no month of birth cuts the part. */
function blankMonthMovesSpousal(person: { readonly birthYear: number; readonly age: number; readonly claim: number }, other: { readonly age: number; readonly claim: number; readonly birthMonth?: number }): boolean {
  const claim = other.age > other.claim ? other.claim : Math.max(SS_CLAIM_MIN, other.age)
  // Months from January of the plan's first year.
  const filed = claimStart(claim - other.age, claim, other.birthMonth).owed
  const ownFiled = (birthMonth: number | undefined): number => claimStart(person.claim - person.age, person.claim, birthMonth).owed
  return filed > ownFiled(undefined) && 11 - 12 * person.age + fraMonthsForBirthYear(person.birthYear, 'retirement') > Math.max(filed, ownFiled(12))
}

/** The people of a committed draft, as the page speaks of them. `nowYear`: the calendar's own, so a start it has passed is said in the
 *  past. */
export function claimPeople(draft: ScenarioDraft, nowYear: number = draft.startCalendarYear): readonly ClaimPerson[] {
  const people = draft.people
  // A committed final answer's draft is complete; a person missing a fact is never offered a choice.
  const facts = people.map((p) =>
    p.pia !== undefined && p.socialSecurityClaimAge !== undefined && p.birthYear !== undefined && p.currentAge !== undefined
      ? { pia: countedPia(draft, p.pia), claim: p.socialSecurityClaimAge, birthYear: p.birthYear, ...(p.birthMonth === undefined ? {} : { birthMonth: p.birthMonth }), age: p.currentAge }
      : null,
  )
  const known = facts.every((f) => f !== null)
  const benefits = known ? householdBenefits(facts.map((f) => ({ piaAnnual: f!.pia, claimAge: f!.claim, birthYear: f!.birthYear, ...(f!.birthMonth === undefined ? {} : { birthMonth: f!.birthMonth }) }))) : []
  /** Started before full retirement age, still working, and not past the full-retirement year. */
  const payHoldsBack = (i: number): boolean => {
    const f = facts[i] ?? null
    return f !== null && f.age >= f.claim && draft.people[i]!.workStatus === 'working' && f.claim < fraWholeYears(f.birthYear) && f.age <= fraWholeYears(f.birthYear)
  }
  return people.map((_, i): ClaimPerson => {
    const f = facts[i] ?? null
    const age = f?.age ?? 0
    // With the month in, a first check that comes next January has not started this year.
    const claimed = f !== null && f.age >= f.claim && firstCheckYear(claimStart(f.claim - f.age, f.claim, f.birthMonth)) <= 0
    const other = facts[1 - i] ?? null
    const hasBenefit = f !== null && hasBenefitToStart(draft, i)
    const b = benefits[i]
    // The spousal part starts at the later of the two claims (`bothAliveYearBenefit`'s `spousalStart`): only the part the
    // engine already pays this year is "already received".
    const otherFiled = other !== null && other.age >= other.claim
    return {
      index: i,
      words: tablePerson(draft, i, age, age),
      currentAge: age,
      planAge: f?.claim ?? 0,
      birthYear: f?.birthYear ?? 0,
      claimed,
      startsIn: claimed && f.age === f.claim && nowYear <= draft.startCalendarYear ? draft.startCalendarYear : null,
      chooser: known && !claimed && hasBenefit,
      benefit: b === undefined ? 0 : b.ownAnnual + (otherFiled ? b.spousalExcessAnnual : 0),
      // A worker's excess is charged to the family on that record (`earningsTest.ts`), so a spousal part can be held back too.
      heldBack: claimed && (payHoldsBack(i) || ((b?.spousalExcessAnnual ?? 0) > 0 && payHoldsBack(1 - i))),
      spousalMonthBlank:
        f !== null && other !== null && draft.people[i]!.birthMonth === undefined && f.age > f.claim && (b?.spousalExcessAnnual ?? 0) > 0 &&
        blankMonthMovesSpousal(f, other),
      monthBlank: hasBenefit && f.age <= f.claim && draft.people[i]!.birthMonth === undefined,
    }
  })
}

/** On a plan for the one left, what the record of the one who passed pays and from when; null on any other plan, and where it
 *  pays nothing. The larger of the two is what a year counts, so their own benefit alone is never "your Social Security".
 *  `nowYear`: the calendar's own, so a start it has passed is said in the past. */
export function survivorLineOf(draft: ScenarioDraft, nowYear: number = draft.startCalendarYear): string | null {
  const s = survivorBenefitOf(draft)
  if (s === null) return null
  const left = draft.people[0]
  const held = left.workStatus === 'working' && s.age <= fraWholeYears(left.birthYear!)
  return slots.claimsSurvivorOne(tablePerson(draft, 1, 0, 0).possessive, formatDeltaDollar(s.yearlyReal), s.ahead ? s.year : null, s.waitsForJanuary, held, hasBenefitToStart(draft, 0), s.ahead && s.year < nowYear)
}

/** Each strategy's age for one person who chooses. */
function ageFor(id: Exclude<StrategyId, 'searched'>, p: ClaimPerson): number {
  if (id === 'plan') return p.planAge
  if (id === 'earliest') return Math.max(SS_CLAIM_MIN, p.currentAge)
  if (id === 'fra') return Math.max(fraWholeYears(p.birthYear), p.currentAge)
  return Math.max(SS_CLAIM_MAX, p.currentAge)
}

/** A list in words: "a", "a and b", "a, b and c". */
const listWords = (items: readonly string[]): string => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)!}`)

/** The strategies for a committed draft (plan RC9). `found`: the ages the search named, by person, once it has. */
export function claimStrategies(draft: ScenarioDraft, found: readonly number[] | null = null, nowYear: number = draft.startCalendarYear): ClaimChoices {
  const people = claimPeople(draft, nowYear)
  const choosers = people.filter((p) => p.chooser)
  const survivorLine = survivorLineOf(draft, nowYear)
  if (choosers.length === 0) {
    if (survivorLine !== null) return { kind: 'all-claimed', people, survivorLine }
    return people.some((p) => p.claimed && p.benefit > 0) ? { kind: 'all-claimed', people } : { kind: 'none' }
  }
  // Past full retirement age, starting "at" it can only mean starting now: with every chooser past it the choice goes, and
  // with one past it no coincide line says that today's age is full retirement age for them.
  const pastFra = (p: ClaimPerson): boolean => p.currentAge > fraWholeYears(p.birthYear)
  // One who has reached their starting age keeps it in every choice, though a December birthday's first check comes next January: no
  // what-if moves an age already reached (`applyBundle`), and one that tried would take the other one's choice down with it.
  const toCome = choosers.filter((p) => p.planAge > p.currentAge)
  const choosing = toCome.length > 0 ? toCome : choosers
  const reached = choosers.filter((p) => !choosing.includes(p))
  const fixedOrder = choosing.every(pastFra) ? STRATEGY_ORDER.filter((id) => id !== 'fra') : STRATEGY_ORDER
  const order: readonly StrategyId[] = found !== null ? ['searched', ...fixedOrder] : fixedOrder
  const all = order.map((id): ClaimStrategy => {
    const ages = people.map((p) => (!p.chooser ? null : reached.includes(p) ? p.planAge : id === 'searched' ? found![p.index]! : ageFor(id, p)))
    const bundle: WhatIfLeverV6[] = []
    people.forEach((p, i) => {
      const age = ages[i]
      if (age !== null && age !== undefined && age !== p.planAge) bundle.push({ kind: 'claim-age', personIndex: p.index, claimAge: age })
    })
    const one = id === 'plan' && draft.forOne !== undefined
    return { id, label: one ? copy.claimsStrategyPlanOne : LABEL[id], phrase: one ? copy.claimsPhrasePlanOne : PHRASE[id], ages, bundle }
  })
  const kept: ClaimStrategy[] = []
  const groups: ClaimStrategy[][] = []
  for (const s of all) {
    const key = s.ages.join(',')
    const at = kept.findIndex((k) => k.ages.join(',') === key)
    if (at === -1) {
      kept.push(s)
      groups.push([s])
    } else groups[at]!.push(s)
  }
  const coincide = groups
    .map((g) => (choosing.some(pastFra) ? g.filter((s) => s.id !== 'fra') : g))
    .filter((g) => g.length > 1)
    .map((g) => {
      const phrases = listWords(g.map((s) => s.phrase))
      const who = choosing.map((p) => ({ mid: p.words.mid, age: g[0]!.ages[p.index]! }))
      return who.length === 1 ? slots.claimsCoincideOne(who[0]!.mid, phrases, who[0]!.age, g.length) : slots.claimsCoincideMany(capitalize(phrases), listWords(who.map((w) => slots.claimsPersonAt(w.mid, w.age))))
    })
  // An already-filed person paid $0 so far (no benefit of their own, the spousal part waiting on the other's filing,
  // `claimPeople`) gets words with no figure: "already receives about ~$0 a year" read as a benefit that is nothing.
  const fixedLine = (p: ClaimPerson): string => {
    const other = people[1 - p.index]
    if (!p.claimed) return slots.claimsNoBenefit(capitalize(p.words.mid), p.words.you)
    if (p.benefit === 0 && other !== undefined && !other.claimed) return slots.claimsFixedSpousalPending(capitalize(p.words.mid), p.words.you, p.words.possessive, other.words.mid, other.words.you, p.startsIn)
    return slots.claimsFixed(capitalize(p.words.mid), p.words.you, p.words.possessive, formatDeltaDollar(p.benefit), p.heldBack, draft.socialSecurityCutPct !== undefined, p.startsIn)
  }
  const reachedLine = (p: ClaimPerson): string => slots.claimsFixedReached(capitalize(p.words.mid), p.words.you, nowYear > draft.startCalendarYear ? null : draft.startCalendarYear)
  const fixed = [...people.filter((p) => !p.chooser).map(fixedLine), ...reached.map(reachedLine), ...(survivorLine !== null ? [survivorLine] : [])]
  return { kind: 'choices', people, strategies: kept, coincide, fixed }
}

// ── The figures ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The grain a dollar figure prints at (`formatDeltaDollar`'s step), and the figure snapped to it (insight 146). */
export function snapToGrain(dollars: number): number {
  const v = Math.abs(dollars)
  const step = v < 10_000 ? 100 : v < 100_000 ? 1_000 : 10_000
  return Math.sign(dollars) * Math.round(v / step) * step
}

/** The last row index read: the steady market's second death (each person's last age alive in it), never past the rows. */
export function lastIndexOf(meta: TableMeta, rows: readonly LedgerYearRow[]): number {
  return Math.min(rows.length - 1, horizonOf(meta, rows))
}

/** The steady market's second death as a row index (each person's last age alive in it). */
const horizonOf = (meta: TableMeta, rows: readonly LedgerYearRow[]): number => {
  const h = Math.max(...meta.people.map((p) => p.lastAge - p.currentAge))
  return Number.isFinite(h) ? h : rows.length - 1
}

/** The yearly Social Security through the last index. */
export const yearly = (rows: readonly LedgerYearRow[], last: number): number[] => rows.slice(0, last + 1).map((r) => Math.max(0, r.socialSecurity))

/** The running totals of a yearly series. */
export function cumulative(series: readonly number[]): number[] {
  let sum = 0
  return series.map((v) => (sum += v))
}

/** The lifetime total: the sum of the yearly figures (the ledger rows' own `socialSecurity`). */
export const lifetimeTotal = (series: readonly number[]): number => series.reduce((a, b) => a + b, 0)

/**
 * THE BREAK-EVEN: the index of the last change of lead, the one that holds through the last year read, or null where the
 * lead never changed (one side led the whole way). The side that passes for good is the one that started behind after an
 * odd number of changes, and the side that started AHEAD after an even number: a lower earner claiming at 62 beside a
 * higher earner waiting to 70 leads full retirement age early, trails it for years, then passes it for good (milestone
 * 2's review, round 3: the old `lead !== first` rule read every even count as "no break-even" and the plan "staying
 * ahead" through twenty years of trailing). Each running total is snapped to its printed grain before the two are
 * compared (a tie at the printed grain is no lead), and only the indices given are read (the caller cuts them at the
 * second death).
 */
export function breakEvenIndex(a: readonly number[], b: readonly number[]): number | null {
  const n = Math.min(a.length, b.length)
  let lead = 0
  let since = -1
  let changed = false
  for (let t = 0; t < n; t++) {
    const d = snapToGrain(a[t]!) - snapToGrain(b[t]!)
    const s = d > 0 ? 1 : d < 0 ? -1 : 0
    if (s === 0 || s === lead) continue
    if (lead !== 0) changed = true
    lead = s
    since = t
  }
  return changed ? since : null
}

/** A ran-out run's last row index (the money ran out before the steady market's last year), else null. */
export const ranOutBefore = (meta: TableMeta, rows: readonly LedgerYearRow[]): number | null => {
  const end = rows[rows.length - 1]
  return end !== undefined && end.ranOut && rows.length - 1 < horizonOf(meta, rows) ? rows.length - 1 : null
}

/** A many-futures reading as the odds under a bar ("7 of 10"), through the one ring composer. */
export function oddsWords(reading: WhatIfReading, startCalendarYear: number, readWith: ReadWith = 'as-entered'): string {
  const face = ringFace(reading, readWith, startCalendarYear)
  return face.centre ?? face.caption
}
/** The same inside a sentence: a count carries its noun there, and a reading with no count keeps its own words. */
const oddsSaid = (reading: WhatIfReading, startCalendarYear: number, readWith: ReadWith): string => {
  const words = oddsWords(reading, startCalendarYear, readWith)
  return ringFace(reading, readWith, startCalendarYear).centre === undefined ? words : slots.claimsOddsCounted(words)
}

// ── The page's inputs ───────────────────────────────────────────────────────────────────────────────────────────

/** A strategy's many-futures reading, as the page may show it. */
export type ReadingState =
  /** `updating`: the reading is from before the latest change (an older answer's run, or the answer being worked out
   *  again), shown marked, never as current. */
  /** `reading`: the count without a spending style, always; `styled`: the same run read both ways, where the page reads one. */
  | { readonly kind: 'ready'; readonly reading: WhatIfReading; readonly styled?: StyledHalf; readonly updating: boolean }
  | { readonly kind: 'loading' }
  | { readonly kind: 'withheld'; readonly words: string }

/**
 * A choice's reading from its slot's view. `aKey`: the committed answer's (`answerKey`). Where the page reads the plan's style
 * (`styled`), a count from an older answer is not shown at all: that answer can have held another style, or other settings of
 * this one, and its cuts would be priced in the new ones' words. The slot learns of a new answer only at its next ask, after
 * paint, so its key is read here and not only its own `updating`.
 */
export function claimReading(v: WhatIfSlotView | null, at: { readonly styled: boolean; readonly aKey: string; readonly refiguring: boolean }, words: { readonly refused: (r: Extract<WhatIfSlotView, { kind: 'refused' }>['refusal']) => string; readonly withheld: (r: Extract<WhatIfSlotView, { kind: 'withheld' }>['reason']) => string }): ReadingState {
  if (v === null) return { kind: 'loading' }
  if (v.kind === 'refused') return { kind: 'withheld', words: words.refused(v.refusal) }
  if (v.kind === 'withheld') return { kind: 'withheld', words: words.withheld(v.reason) }
  if (v.kind === 'answer-error') return { kind: 'withheld', words: copy.workbenchTableAnswerError }
  const m = v.many
  if (m.kind === 'error') return { kind: 'withheld', words: copy.claimsRunsError }
  if (m.kind === 'loading') return { kind: 'loading' }
  const { whatIf: reading, extras, ruled } = m.value
  if (!at.styled) return { kind: 'ready', reading, updating: m.updating || at.refiguring }
  if (m.updating || m.answerKey !== at.aKey) return { kind: 'loading' }
  const half = styledHalfOf({ entered: reading, extras, ruled })
  return { kind: 'ready', reading, ...(half !== null ? { styled: half } : {}), updating: at.refiguring }
}

export type ClaimsChart = 'annual' | 'cumulative'

export const CLAIMS_CHARTS: readonly { readonly id: ClaimsChart; readonly label: string }[] = [
  { id: 'annual', label: copy.claimsChartAnnual },
  { id: 'cumulative', label: copy.claimsChartCumulative },
]

/** The notes every figured view carries: who is fixed, which strategies coincide, the lifespans the steady market uses,
 *  the working route's stop year, the plan's build year where it is not this year, the page's one state clause. */
export interface ClaimsNotesInput {
  readonly choices: Extract<ClaimChoices, { kind: 'choices' }>
  readonly stateClause: string | null
  /** The plan's age in years (`yearsSincePlanBuilt`): every age and year here is the build year's. */
  readonly planClockYears: number
  /** The scope line where the plan holds a spending style (ranking claim ages under a rule rewards the one that forces more
   *  cuts): R23's for the page, or, where Summary reads the style, Comparison's own. Null or absent with none. */
  readonly ruleClause?: string | null
  /** That style's name: the odds on Summary are your plan's without it, or with it where `styled`, and say so beside each
   *  count. Null with none. */
  readonly rule: string | null
  /** Your plan's answer read with that style (`hostReadingFor`): Summary's odds are then read with it too. */
  readonly styled?: StyledReading
}

/** On a plan built in an earlier year, the one line that its ages and years are as of that year (the page speaks the
 *  build year's ages: "applies at 63, in 2025" read in 2026 would be a present instruction already past). */
const asOfLine = (startCalendarYear: number, planClockYears: number): string[] => (planClockYears > 0 ? [slots.claimsAsOfBuild(startCalendarYear)] : [])

/** The lines on a blank birth month. A claim year counted whole: one line, said for everyone with a benefit still to start (or starting this year, whose
 *  first year is counted whole too) whose birth month is blank. A spousal part that starts after a benefit that started
 *  before the plan: its own line. */
export function blankMonthLine(people: readonly ClaimPerson[]): string[] {
  const blank = people.filter((p) => p.monthBlank).map((p) => p.words.possessive)
  return [...(blank.length === 0 ? [] : [slots.birthMonthBlank(birthMonthsOf(blank))]), ...people.filter((p) => p.spousalMonthBlank).map((p) => slots.birthMonthBlankSpousal(p.words.possessive))]
}

/** The sentence that says which year the page's runs stop work in, and whether that year is the plan's own date. */
export function stopLine(meta: TableMeta, place: 'claims' | 'totals' = 'claims'): { readonly line: string; readonly isDate: boolean } | null {
  const at = stopTimesOf(meta)
  if (meta.route === 'spine' || at === undefined) return null
  // Every strategy stops in the plan's entered year: said by what it is where the plan's spending style puts the answer's
  // own date elsewhere.
  const stop = enteredStopWords(meta.enteredStop)
  if (stop !== null) return { line: slots.enteredStop(place, at, stop), isDate: false }
  if (meta.route === 'typed') return { line: slots.typedStop(place, at), isDate: false }
  return meta.route === 'no-date' ? { line: slots.claimsWorkStopsNoDate(at, place), isDate: false } : { line: slots.claimsWorkStops(at, place), isDate: true }
}

/** `totals`: the style's name on a Summary whose odds are read with it, where these lines speak of its dollars alone. */
export function runNotes(meta: TableMeta, planClockYears: number, people: readonly ClaimPerson[], totals: string | null = null): string[] {
  const out = [lifespansLine(meta.people, false), ...blankMonthLine(people)]
  if (totals !== null) out.push(slots.claimsTotalsWithout(totals, meta.track))
  const stop = stopLine(meta, totals === null ? 'claims' : 'totals')
  if (stop !== null) {
    out.push(stop.line)
    // Pay can hold a benefit back only where some year here still has someone working: a plan can stop in its first.
    if ((firstRetiredYear(meta) ?? 0) > meta.startCalendarYear) out.push(copy.claimsWhileWorking)
  }
  // A floor-keyed band: the steady rows (and every ran-out line and "No lifetime total" read from them) are the
  // essentials-only pass once work stops, said as Health Care and Cash Flows say it.
  if (meta.track === 'floor' && totals === null) out.push(answerOnEssentials(meta) ? copy.claimsFloorTrack : copy.claimsFloorTrackAlone)
  out.push(...asOfLine(meta.startCalendarYear, planClockYears))
  return out
}

const pickerItems = (strategies: readonly ClaimStrategy[]) => strategies.map((s) => ({ value: s.id, label: s.label }))

/** The pickers' values: each side's own pick where it is still offered, else A the first strategy other than the plan
 *  and B your plan's own ages (plan RC9: B defaults to your plan). */
export function picks(strategies: readonly ClaimStrategy[], a: StrategyId | undefined, b: StrategyId | undefined): { readonly a: StrategyId; readonly b: StrategyId } {
  const has = (id: StrategyId | undefined) => id !== undefined && strategies.some((s) => s.id === id)
  const firstOther = strategies.find((s) => s.id !== 'plan')?.id ?? 'plan'
  return { a: has(a) ? a! : firstOther, b: has(b) ? b! : 'plan' }
}

// ── Comparison ──────────────────────────────────────────────────────────────────────────────────────────────────

export interface ClaimPoint {
  readonly age: number
  readonly value: number
}

export interface ClaimSeries {
  readonly id: string
  readonly name: string
  readonly role: 'alternative' | 'compared'
  readonly points: readonly ClaimPoint[]
}

export interface ClaimsComparisonInput {
  readonly chart: ClaimsChart
  readonly a: StrategyId | undefined
  readonly b: StrategyId | undefined
  readonly notes: ClaimsNotesInput
  /** Each strategy's steady-market rows (your plan's own: the plan's rows). */
  readonly rows: Partial<Record<StrategyId, RunRows>>
  /** The Display drawer's time axis (`displaySettings.ts`): the charts' x axis on the first person's age or the year. */
  readonly timeAxis: TimeAxis
}

export type ClaimsComparisonView =
  | {
      readonly kind: 'words'
      readonly words: string
      readonly a: StrategyId
      readonly b: StrategyId
      readonly items: readonly { readonly value: StrategyId; readonly label: string }[]
      readonly side: readonly string[]
    }
  | {
      readonly kind: 'pair'
      readonly chart: ClaimsChart
      readonly a: StrategyId
      readonly b: StrategyId
      readonly items: readonly { readonly value: StrategyId; readonly label: string }[]
      readonly title: string
      /** The x axis's title: whose age it is, or "Year" on the years axis. */
      readonly axisTitle: string
      /** What to add to a point's age to put it on the axis (`offsetFromAge`: 0 on the ages axis). The points, the
       *  crossing and its "Age N" words stay on the first person's age. */
      readonly axisOffset: number
      readonly series: readonly [ClaimSeries, ClaimSeries]
      readonly lattice: DollarLattice
      readonly axisDollar: (dollars: number) => string
      /** The cumulative chart's crossing (the break-even): where the ring sits and its age label. */
      readonly crossing?: { readonly age: number; readonly value: number; readonly label: string }
      readonly hero: string
      readonly heroLine: string
      readonly description: string
      /** Who is fixed and which strategies coincide: beside the key metric, or first under the chart on a tight page where someone has started. */
      readonly fixed: readonly string[]
      /** Under the chart: the lifespans the steady market uses, the working route's stop year, the state clause. */
      readonly notes: readonly string[]
      readonly updating: boolean
    }

/** A run's state, reduced to what a view needs. */
type Ready = Extract<RunRows, { kind: 'ready' }>

function readyOrWords(runs: readonly (RunRows | undefined)[]): { readonly ready: readonly Ready[] } | { readonly words: string } {
  for (const r of runs) if (r?.kind === 'withheld') return { words: r.words }
  if (runs.some((r) => r?.kind === 'error')) return { words: copy.claimsRunsError }
  if (runs.some((r) => r === undefined || r.kind !== 'ready')) return { words: copy.claimsRunsWaiting }
  return { ready: runs as readonly Ready[] }
}

export function claimsComparisonView(input: ClaimsComparisonInput): ClaimsComparisonView {
  const { choices } = input.notes
  const strategies = choices.strategies
  const { a, b } = picks(strategies, input.a, input.b)
  const items = pickerItems(strategies)
  const fixedNotes = [...choices.fixed, ...choices.coincide]
  const words = (w: string): ClaimsComparisonView => ({ kind: 'words', words: w, a, b, items, side: fixedNotes })
  const one = choices.people.length === 1
  if (a === b) return words(one ? copy.claimsPickTwoOne : copy.claimsPickTwo)
  const sa = strategies.find((s) => s.id === a)!
  const sb = strategies.find((s) => s.id === b)!
  const got = readyOrWords([input.rows[a], input.rows[b]])
  if ('words' in got) return words(got.words)
  const [ra, rb] = got.ready as [Ready, Ready]
  const meta = rb.meta
  const last = Math.min(lastIndexOf(ra.meta, ra.rows), lastIndexOf(rb.meta, rb.rows))
  const ya = yearly(ra.rows, last)
  const yb = yearly(rb.rows, last)
  const first = meta.people[0]!
  const ageAt = (t: number) => first.currentAge + t
  const cumulativeChart = input.chart === 'cumulative'
  const va = cumulativeChart ? cumulative(ya) : ya
  const vb = cumulativeChart ? cumulative(yb) : yb
  const lattice = niceLattice(Math.max(1, ...va, ...vb))
  const notes = [...runNotes(meta, input.notes.planClockYears, choices.people), ...(input.notes.stateClause !== null ? [input.notes.stateClause] : []), ...(input.notes.ruleClause != null ? [input.notes.ruleClause] : [])]
  const series: [ClaimSeries, ClaimSeries] = [
    { id: 'claims-a', name: sa.label, role: 'alternative', points: va.map((value, t) => ({ age: ageAt(t), value })) },
    { id: 'claims-b', name: sb.label, role: 'compared', points: vb.map((value, t) => ({ age: ageAt(t), value })) },
  ]
  const base = {
    kind: 'pair' as const,
    chart: input.chart,
    a,
    b,
    items,
    title: slots.claimsInSteady(CLAIMS_CHARTS.find((c) => c.id === input.chart)!.label),
    axisTitle: input.timeAxis === 'years' ? copy.chartAxisYear : slots.claimsAgeAxis(capitalize(first.possessive)),
    axisOffset: offsetFromAge(input.timeAxis, { startYear: meta.startCalendarYear, startAge: first.currentAge }),
    series,
    lattice,
    axisDollar: mmAxisFormatterFor(lattice.ceiling),
    description: cumulativeChart ? copy.claimsCumulativeDescription : copy.claimsAnnualDescription,
    fixed: fixedNotes,
    notes,
    updating: ra.updating || rb.updating,
  }
  // A run whose money ran out before the steady market's last year stops its rows there: its totals can't be read.
  for (const [s, r] of [
    [sa, ra],
    [sb, rb],
  ] as const) {
    const out = ranOutBefore(r.meta, r.rows)
    if (out !== null) return { ...base, hero: copy.claimsNoTotal, heroLine: slots.claimsRanOut(s.label, r.meta.startCalendarYear + out) }
  }
  if (!cumulativeChart) {
    const diff = snapToGrain(lifetimeTotal(ya)) - snapToGrain(lifetimeTotal(yb))
    const fig = formatDeltaDollar(diff)
    if (fig === '0') return { ...base, hero: copy.claimsAboutSame, heroLine: (one ? slots.claimsSameLineOne : slots.claimsSameLine)(sa.phrase, sb.phrase) }
    return { ...base, hero: slots.claimsMoreHero(fig, diff > 0 ? 'more' : 'less'), heroLine: (one ? slots.claimsMoreLineOne : slots.claimsMoreLine)(sa.phrase, sb.phrase) }
  }
  const t = breakEvenIndex(va, vb)
  const year = (i: number) => meta.startCalendarYear + i
  // The lead that holds is the last one at the printed grain (`breakEvenIndex`'s own rule): a tie in the last year is
  // no lead, so it never hands the lead to the side that trailed throughout.
  let lead = 0
  for (let i = Math.min(va.length, vb.length) - 1; i >= 0 && lead === 0; i--) lead = Math.sign(snapToGrain(va[i]!) - snapToGrain(vb[i]!))
  if (lead === 0) return { ...base, hero: copy.claimsAboutSame, heroLine: slots.claimsSamePaid(sa.phrase, sb.phrase) }
  // The totals print the same in the last year read: no side leads there, so never "stays ahead through" it (the
  // yearly view says "About the same" of the same two totals). Checked before either branch: a crossing followed by a
  // tied last year is not a lead that holds either, so it draws no ring.
  if (snapToGrain(va[last]!) === snapToGrain(vb[last]!))
    return { ...base, hero: copy.claimsAboutSame, heroLine: slots.claimsLevelByLine(year(last), first.possessive, ageAt(last), sa.phrase, sb.phrase) }
  if (t === null) {
    const [leader, other] = lead > 0 ? [sa, sb] : [sb, sa]
    return { ...base, hero: copy.claimsNoBreakEven, heroLine: slots.claimsNoBreakEvenLine(year(last), first.possessive, ageAt(last), leader.phrase, other.phrase) }
  }
  const leaderIsA = snapToGrain(va[t]!) > snapToGrain(vb[t]!)
  const [leader, other] = leaderIsA ? [sa, sb] : [sb, sa]
  const label = slots.claimsBreakEvenAge(ageAt(t))
  return {
    ...base,
    crossing: { age: ageAt(t), value: Math.max(va[t]!, vb[t]!), label },
    hero: label,
    heroLine: slots.claimsBreakEvenLine(capitalize(first.possessive), year(t), leader.phrase, other.phrase),
  }
}

// ── Summary ─────────────────────────────────────────────────────────────────────────────────────────────────────

export interface ClaimBar {
  readonly id: StrategyId
  readonly name: string
  /** The lifetime total, or null where the run's money ran out first (its total can't be read). */
  readonly total: number | null
  readonly figure: string
  /** The same figure in the axis's `mm` dialect, three figures, for a bar too narrow for the full one (the phone). */
  readonly compactFigure: string
  readonly odds: string
  readonly role: 'alternative' | 'compared'
  readonly point: string
}

export interface ClaimsSummaryInput {
  readonly notes: ClaimsNotesInput
  readonly rows: Partial<Record<StrategyId, RunRows>>
  readonly readings: Partial<Record<StrategyId, ReadingState>>
}

export type ClaimsSummaryView =
  | { readonly kind: 'words'; readonly words: string; readonly side: readonly string[] }
  | {
      readonly kind: 'bars'
      readonly title: string
      readonly bars: readonly ClaimBar[]
      readonly lattice: DollarLattice
      readonly axisDollar: (dollars: number) => string
      readonly hero: string
      readonly heroLine: string
      readonly oddsLine: string
      readonly description: string
      /** Each choice's count both ways and what the style takes off spending; absent where the odds read no style. */
      readonly table?: StyleTableView
      /** Beside the key metric: what the odds under the bars are. */
      readonly side: readonly string[]
      /** As {@link ClaimsComparisonView}'s. */
      readonly fixed: readonly string[]
      readonly notes: readonly string[]
      readonly updating: boolean
    }

export function claimsSummaryView(input: ClaimsSummaryInput): ClaimsSummaryView {
  const { choices, rule, styled } = input.notes
  const withStyle = styled !== undefined
  const readWith: ReadWith = withStyle ? 'style' : 'as-entered'
  const fixedNotes = [...choices.fixed, ...choices.coincide]
  const one = choices.people.length === 1
  const strategies = choices.strategies
  const got = readyOrWords(strategies.map((s) => input.rows[s.id]))
  if ('words' in got) return { kind: 'words', words: got.words, side: fixedNotes }
  for (const s of strategies) {
    const r = input.readings[s.id]
    if (r?.kind === 'withheld') return { kind: 'words', words: r.words, side: fixedNotes }
    if (r === undefined || r.kind !== 'ready') return { kind: 'words', words: copy.claimsRunsWaiting, side: fixedNotes }
  }
  const ready = got.ready
  const meta = ready.find((_, i) => strategies[i]!.id === 'plan')?.meta ?? ready[0]!.meta
  const ranOut: string[] = []
  const readingOf = (id: StrategyId) => input.readings[id] as Extract<ReadingState, { kind: 'ready' }>
  /** The reading a choice's odds print: with the style where the page reads one, or null where that pass of its run failed. */
  const shownOf = (id: StrategyId): WhatIfReading | null => {
    const r = readingOf(id)
    return !withStyle ? r.reading : r.styled?.kind === 'read' ? r.styled.pair.ruled : null
  }
  const bars = strategies.map((s, i): ClaimBar => {
    const r = ready[i]!
    const out = ranOutBefore(r.meta, r.rows)
    if (out !== null) ranOut.push(withStyle && rule !== null ? slots.claimsRanOutWithout(rule, s.label, r.meta.startCalendarYear + out) : slots.claimsRanOut(s.label, r.meta.startCalendarYear + out))
    // Each bar totals its OWN years through the steady market's second death: a strategy whose money ran out sets no
    // window for the rest (the runs that last share the same lifespans, so their windows agree).
    const total = out === null ? snapToGrain(lifetimeTotal(yearly(r.rows, lastIndexOf(r.meta, r.rows)))) : null
    const reading = shownOf(s.id)
    const odds = reading === null ? copy.stressTableNone : oddsWords(reading, r.meta.startCalendarYear, readWith)
    const figure = total === null ? copy.claimsNoTotal : slots.claimsFigure(formatDeltaDollar(total))
    const compactFigure = total === null ? copy.claimsNoTotal : slots.claimsFigure(compactDollars(total))
    return { id: s.id, name: s.label, total, figure, compactFigure, odds, role: s.id === 'plan' ? 'compared' : 'alternative', point: (one ? slots.claimsBarPointOne : slots.claimsBarPoint)(s.label, figure, odds, rule, withStyle) }
  })
  const totals = bars.flatMap((b) => (b.total === null ? [] : [b.total]))
  const lattice = niceLattice(Math.max(1, ...totals))
  // With the found pair among them the choices' own words are longer: who is fixed and which coincide run under the chart, at the
  // page's whole width, so Summary keeps its one frame.
  const under = strategies.some((s) => s.id === 'searched')
  const notes = [...ranOut, ...(under && fixedNotes.length > 0 ? [fixedNotes.join(' ')] : []), ...runNotes(meta, input.notes.planClockYears, choices.people, withStyle ? rule : null), ...(input.notes.stateClause !== null ? [input.notes.stateClause] : []), ...(input.notes.ruleClause != null && !withStyle ? [input.notes.ruleClause] : [])]
  const shownReadings = strategies.map((s) => readingOf(s.id))
  // On the essentials-only pass the odds under the bars are that pass's, said beside them as the ring says it.
  const floorPass = !withStyle && shownReadings.some((r) => r.reading.kind === 'offset' && r.reading.track === 'floor')
  const top = totals.length === 0 ? null : Math.max(...totals)
  const leaders = top === null ? [] : bars.filter((b) => b.total === top)
  const planBar = bars.find((b) => b.id === 'plan')
  const leadPhrase = listWords(leaders.map((b) => strategies.find((s) => s.id === b.id)!.phrase))
  const said = (b: ClaimBar): string | null => {
    const reading = shownOf(b.id)
    return reading === null ? null : oddsSaid(reading, meta.startCalendarYear, readWith)
  }
  const planSaid = planBar === undefined ? null : said(planBar)
  const topSaid = leaders.length === 1 && leaders[0]!.id !== 'plan' ? said(leaders[0]!) : null
  const start = meta.startCalendarYear
  const stop = styled?.kind === 'working' ? { at: draftStopTimes(styled.draft, styled.stop.offsetYears), basis: styled.stop.basis } : null
  const oddsNote =
    rule === null ? (one ? copy.claimsOddsNoteOne : copy.claimsOddsNote) : withStyle ? slots.claimsOddsNoteWith(rule, one, stop) : (one ? slots.claimsOddsNoteWithoutOne : slots.claimsOddsNoteWithout)(rule)
  const table: StyleTableView | undefined =
    styled === undefined || rule === null
      ? undefined
      : {
          label: slots.claimsTableLabel(rule),
          heads: { row: copy.claimsTableChoice, with: slots.stressTableWith(rule), without: copy.stressTableWithout, cost: copy.stressTableCost },
          rows: strategies.map((s) => {
            const r = readingOf(s.id)
            // A starting age changes no spending, so every choice's cuts are shares of your plan's.
            return { id: s.id, name: s.label, detail: '', ...styleCells({ half: r.styled ?? null, entered: r.reading, waiting: false }, { draft: styled.draft, style: styled.style, base: 'plan', startCalendarYear: start }) }
          }),
          notes: [...strategies.filter((s) => shownOf(s.id) === null).map((s) => slots.stressBarUnread(s.label, rule)), ...lowerNote(strategies.flatMap((s) => { const half = readingOf(s.id).styled; return half?.kind === 'read' ? [half.pair] : [] }), rule, start), slots.claimsNotRanked(rule)],
        }
  return {
    kind: 'bars',
    title: slots.claimsInSteady(copy.claimsSummaryTitle),
    bars,
    lattice,
    axisDollar: mmAxisFormatterFor(lattice.ceiling),
    hero: top === null ? copy.claimsNoTotal : slots.claimsFigure(formatDeltaDollar(top)),
    // A bar with no lifetime total (its money ran out first) narrows the claim to the strategies with one.
    heroLine: top === null ? '' : slots.claimsSummaryLine(leadPhrase, leaders.length, totals.length < bars.length),
    oddsLine:
      planSaid === null
        ? ''
        : topSaid !== null
          ? (one ? slots.claimsSummaryOddsOne : slots.claimsSummaryOdds)(topSaid, planSaid, rule, withStyle)
          : (one ? slots.claimsSummaryOddsPlanOne : slots.claimsSummaryOddsPlan)(planSaid, rule, withStyle),
    ...(table !== undefined ? { table } : {}),
    description: one ? copy.claimsBarsDescriptionOne : copy.claimsBarsDescription,
    side: [oddsNote, ...(floorPass ? [copy.snapshotRingEssentialsNote] : [])],
    fixed: under ? [] : fixedNotes,
    notes,
    updating: ready.some((r) => r.updating) || shownReadings.some((r) => r.updating),
  }
}

// ── No choice left ──────────────────────────────────────────────────────────────────────────────────────────────

export interface ClaimsSettledView {
  readonly lines: readonly string[]
  readonly notes: readonly string[]
}

/** Why nobody has a starting age left to choose: everyone has started, or starts in the plan's own first year. */
function noChoiceLeft(people: readonly ClaimPerson[]): string {
  const starts = people.find((p) => p.startsIn !== null)?.startsIn
  return starts === undefined || starts === null ? copy.claimsNoChoiceLeft : slots.claimsNoChoiceLeftStarts(starts)
}

/** Everyone already claims: each one's benefit and the lifetime total, and that no claim choice is left (plan RC9). While
 *  the plan's rows are from before the latest change (`updating`), the re-figuring line says so beside the old figures.
 *  R23's line (`ruleClause`) rides only where the plan runs out in the steady market (U10's walk, D-W5): every other
 *  figure here is a benefit (each one's from the draft's claims, the total the rows' own `socialSecurity` over the
 *  steady lifespans), which no spending rule moves, and the plan's "rule-invariant readers take no line" holds. The
 *  run-out year is a spending outcome: Guardrails with a typed starting share acts on a steady market
 *  (`spendingRule.ts`, the scale set from the typed rate and the test `x = m × steadySavings ÷ savings ÷ scale`). */
export function claimsSettledView(people: readonly ClaimPerson[], plan: RunRows, stateClause: string | null, planClockYears: number, ruleClause: string | null = null, cut = false, survivorLine?: string): ClaimsSettledView {
  const one = people.length === 1
  const own = one ? people[0]! : null
  const each = people.map((p) =>
    p.benefit > 0 ? slots.claimsReceives(capitalize(p.words.mid), p.words.you, formatDeltaDollar(p.benefit), p.heldBack, cut) : slots.claimsNoBenefit(capitalize(p.words.mid), p.words.you),
  )
  const lines =
    own === null
      ? [noChoiceLeft(people), ...each]
      : [
          ...(own.benefit > 0 ? [own.startsIn === null ? copy.claimsNoChoiceLeftOne : slots.claimsNoChoiceLeftStartsOne(own.startsIn), slots.claimsReceivesOne(formatDeltaDollar(own.benefit), own.heldBack, cut)] : [copy.claimsNoOwnBenefitOne]),
          ...(survivorLine !== undefined ? [survivorLine] : []),
        ]
  if (plan.kind !== 'ready') return { lines: [...lines, plan.kind === 'withheld' ? plan.words : plan.kind === 'error' ? copy.claimsRunsError : copy.claimsRunsWaiting], notes: [] }
  const last = lastIndexOf(plan.meta, plan.rows)
  const out = ranOutBefore(plan.meta, plan.rows)
  const total = (one ? slots.claimsLifetimeTotalOne : slots.claimsLifetimeTotal)(formatDeltaDollar(snapToGrain(lifetimeTotal(yearly(plan.rows, last)))))
  return {
    lines: [...lines, out === null ? total : slots.claimsRanOut(copy.claimsStrategyPlan, plan.meta.startCalendarYear + out), ...(plan.updating ? [copy.answerRefiguringCaption] : [])],
    notes: [...runNotes(plan.meta, planClockYears, people), ...(stateClause !== null ? [stateClause] : []), ...(ruleClause !== null && out !== null ? [ruleClause] : [])],
  }
}

// ── Action Items: the filing instructions ───────────────────────────────────────────────────────────────────────

export interface ClaimsSteps {
  readonly heading: string
  /** Numbered in order; each person named once. */
  readonly steps: readonly string[]
  readonly note: string
  /** On a plan built in an earlier year: its ages and filing years are as of that year. */
  readonly asOf?: string
}

/** The steps of the one left, in the order they come: their own benefit, and the survivor benefit where it starts in the plan and
 *  is ever the larger of the two at this choice's age. One the calendar has passed is no step: the line above says it started. */
function stepsForOne(strategy: ClaimStrategy, p: ClaimPerson, draft: ScenarioDraft, planClockYears: number): ClaimsSteps {
  const start = draft.startCalendarYear
  const age = strategy.ages[0] ?? p.planAge
  const s = survivorBenefitOf(draft, age)
  const steps = [
    { year: start + (age - p.currentAge), words: slots.claimsStepOwnOne(age, start + (age - p.currentAge)) },
    ...(s !== null && s.ahead && s.larger && s.year >= start + planClockYears ? [{ year: s.year, words: slots.claimsStepSurvivorOne(tablePerson(draft, 1, 0, 0).possessive, s.age, s.year) }] : []),
  ].sort((a, b) => a.year - b.year)
  const asOf = asOfLine(start, planClockYears)[0]
  return { heading: slots.claimsStepsHeading(strategy.label), steps: steps.map((x) => x.words), note: copy.claimsStepsNote, ...(asOf !== undefined ? { asOf } : {}) }
}

/** The numbered filing instructions composed from strategy A (RightCapital's Action Items here are instructions).
 *  `planClockYears` is the plan's age in years: the ages and years are the build year's, said once where that is past. */
export function claimsSteps(strategy: ClaimStrategy, people: readonly ClaimPerson[], startCalendarYear: number, planClockYears: number, draft?: ScenarioDraft): ClaimsSteps {
  if (draft?.forOne !== undefined) return stepsForOne(strategy, people[0]!, draft, planClockYears)
  const steps = people.map((p) => {
    const who = capitalize(p.words.mid)
    const age = strategy.ages[p.index]
    if (p.chooser && age !== null && age !== undefined) return slots.claimsStepFiles(who, p.words.you, age, startCalendarYear + (age - p.currentAge))
    // Filed but paid nothing yet (`fixedLine`'s test): the spousal part waits on the other's filing, so never "already
    // started Social Security".
    const other = people[1 - p.index]
    if (p.claimed && p.benefit === 0 && other !== undefined && !other.claimed) return slots.claimsStepSpousalPending(who, p.words.you, p.words.possessive, other.words.mid, other.words.you, p.startsIn)
    return p.claimed ? slots.claimsStepClaimed(who, p.words.you, p.startsIn) : slots.claimsNoBenefit(who, p.words.you)
  })
  const asOf = asOfLine(startCalendarYear, planClockYears)[0]
  return { heading: slots.claimsStepsHeading(strategy.label), steps, note: copy.claimsStepsNote, ...(asOf !== undefined ? { asOf } : {}) }
}
