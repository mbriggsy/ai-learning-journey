/**
 * R19 sanity — the UI half, decomposed per rule (phase-2 U5 contract, built by
 * D1). Each rule is a discrete, testable predicate that blocks ONLY true
 * impossibilities; coherent-but-dire input ($0 portfolio + positive spend)
 * flows through to an honest "0 of 10". The engine's `validateParams` is the
 * numeric-domain BACKSTOP — these rules exist so no impossible combination
 * even reaches it, with a calm message at the field that caused it.
 *
 * THE STATUS-CONDITIONAL AGE RULE (D1 supersession of U5's unconditional
 * "retirement age before current age"): for an already-RETIRED person,
 * `retirementAge ≤ currentAge` is the LEGITIMATE entry (the stop age) — the
 * contradiction to catch is status-vs-age DISAGREEMENT (retired + a stop age in
 * the future). A still-working person is never asked the question at all (the
 * placeholder is intakeMap-constructed, strictly > currentAge).
 *
 * DIRECTIONAL RE-VALIDATION IS A PURE RECOMPUTE: `validateDraft(draft, touched)`
 * derives every firing from the CURRENT draft each call — no imperative
 * "mark dirty" state. A rule fires iff (1) every input it needs is present,
 * and (2) its TARGET field has been touched (committed at least once), so an
 * upstream Back-edit automatically re-fires downstream rules at the point of
 * edit while never flagging questions the user hasn't reached. Downstream
 * answers are KEPT (the draft is never wiped) — exactly the contract's
 * "keeps answers, re-validates dependents". A third argument, `provenance`,
 * carries the one confirmation `touched` cannot express: a draft hydrated from a
 * persisted vault / dev seed answered the spend-period force-confirm in a PRIOR
 * session, and a fresh IntakeFlow mount starts `touched` empty (see
 * {@link SanityProvenance}).
 *
 * ONE RECORDED EXCEPTION to (1): `working-cost-unanswered`, the pay check's W gate (KTD3), fires on an ABSENT
 * (or stale) W: the W drawer's Save and the stepper's Expenses step ask for W through it, on its own path, listed
 * only in that step's fields. W is ALSO a missing fact on the date route wherever it does not carry (council
 * wf_4e81f0de-84e, 2026-12-09; the walk's provisional answer, which that would have held, left at RC14): the
 * missing fact withholds the answer while W is owed, and this gate refuses a Save, the only one of the two that
 * catches a STALE W (it still rides the run, so it is never missing). Every other rule still never fires on
 * absence.
 *
 * VALIDATION TIMING is the flow's job (blur / attempt-to-advance, never per
 * keystroke; clear on re-edit) — these predicates are timing-free.
 */
import type { CatalogMessage, SlottedErrorParams } from '@ui/copy'
import type { ScenarioDraft } from '@store/memoryModel'
import type { AccountKind, EnteredAccount } from '@shared/model'
import { depositsInYear } from '@shared/depositSteps'
import { colaRateInRange } from '@shared/incomeBounds'
import { formatMoney } from './moneyFormat'
import {
  catchUpForAge,
  contributionLimitsFor,
  type CatchUpAccountKind,
} from '@engine/constants/contributions'
import { cumulativePriceIndex, frameDollarsPer, priceFrameYear, priceShiftFor, type PriceShift } from '@engine/priceIndex'
// An import CYCLE, safe by use: `intakeMap` imports this file's ceiling helpers, and the W gate
// reads `isDateRoute` from it. (The stale predicate's module, `workingYearQuote`, no longer reads
// `intakeMap` — build 2's KTD2 moved the W figure's read there — so this pair is the whole loop.)
// Neither side reads the other's bindings at module top level — every use is inside a function or a
// rule's `check` — and it must stay that way (the simulate/earningsTest cycle's rule).
import { isDateRoute } from './intakeMap'
import { plannedStopYear } from './laterStop'
import { priceFrameOf } from './ownRates'
import { isWorkingYearCostStale, workingYearCostGateMessage } from './workingYearQuote'

/** Engine longevity-table ceiling (SSA snapshot support, P1-exit pin pass). */
const MAX_MODEL_AGE = 119
export const SS_CLAIM_MIN = 62
export const SS_CLAIM_MAX = 70

/** The PIA magnitude ceiling (R19 period defense, the SS sibling of the spend
 *  force-confirm): the model stores ANNUAL pia but the field enters the MONTHLY
 *  statement figure (×12 on commit), so a yearly figure fat-fingered into the
 *  monthly box stores 12× the real benefit. This is a deliberately GENEROUS
 *  impossibility bound, NOT a tight COLA figure: the SSA maximum monthly benefit
 *  is $4,152 at full retirement age and $5,181 at age 70 in 2026 (ssa.gov;
 *  grounding-confirmed 2026-06-14) → ~$62,172/yr absolute max. $100,000/yr is
 *  ~1.6× that ceiling, so it never false-rejects a real high earner (with ~17
 *  years of COLA headroom — no annual re-verify burden) while it catches the
 *  consequential 12× misentries (any benefit ≳ $700/mo entered as the yearly
 *  total). A real benefit under the bound that is still wrong is the second-line
 *  case the magnitude check is explicitly NOT the first defense for.
 *  Exported for the widest plants' legality pins (`devSeeds.test.ts`), which plant a benefit one dollar
 *  over it as a counter-case, read here, never re-typed. */
export const PIA_CEILING_ANNUAL = 100_000

/** The period-confirm floor (R19 period defense, line one): while the spend
 *  unit is still the UNCONFIRMED default, an entered figure at or above this
 *  MONTH-view amount forces an explicit $/month-vs-$/year answer — the engine
 *  can never run on 1/12× or 12× the real figure. NO upper bound: a figure above
 *  a plausible monthly spend, left under the 'month' default (e.g. 55000 → the
 *  engine sees $660k/yr), is exactly the 12× silent misentry this line exists to
 *  catch; an honest $55k/MONTH household taps the unit once and is never nagged
 *  again (the explicit-declaration disarm). Below the floor a spend is
 *  unambiguously monthly: almost no couple lives on less than $25,000 a year, so a
 *  yearly figure typed as a month's still lands at or above it. It was 8,000 until his
 *  sit-down's note 31: that refused an ordinary $9,000 a month with "Each month" already
 *  picked. A slip under the floor reads spending too HIGH, the cautious side, and the
 *  year it comes to is said under the box. */
const SPEND_AMBIGUOUS_MIN = 25_000

/** Deposits over a legal limit, by 50 cents or more: the limit is in whole dollars, and its twelfth typed to the cent
 *  (716.67 a month into an $8,600 IRA) comes back a few cents over. One home for the drawer's check and the plan's rules. */
export const overLegalLimit = (total: number, limit: number): boolean => total - limit >= 0.5

/** A money figure its own field would SHOW as $0: `formatMoney` prints whole dollars, so anything
 *  under 50¢ in the unit it was typed in reads "$0". The zero rules (`spend-zero`, `working-cost-zero`)
 *  refuse exactly what the field shows as $0, so a typo of cents can never run as a nearly free year
 *  behind a "$0" on screen (the whole-file review, 2026-10-30). One home, read by both rules. */
export function showsAsZero(typedInItsPeriod: number): boolean {
  return typedInItsPeriod < 0.5
}

/** Field paths — the violation↔field association targets (aria-describedby ids
 *  derive from these). */
export type FieldPath = string
export const personField = (index: number, field: string): FieldPath =>
  `people.${index}.${field}`
export const accountField = (index: number, field: string): FieldPath =>
  `enteredAccounts.${index}.${field}`
export const incomeField = (index: number, field: string): FieldPath =>
  `incomeStreams.${index}.${field}`
/** The pay check's W paths (KTD3, KTD17), kept apart on purpose: the gate lands on `.answer`
 *  (the W step's fields only — never the panel's); the zero and period rules land on the figure's
 *  own path, where both the step and the panel commit it; `.entryPeriod` is the period rule's one
 *  disarm, set and dropped by the W question's face as the unit on screen is answered or not
 *  (ruling 38 — so the step's arrival never touches it, and never clears `.answer`'s neighbour). */
export const WORKING_COST_ANSWER_FIELD: FieldPath = 'workingYearCost.answer'
export const WORKING_COST_FIELD: FieldPath = 'workingYearCost'
export const WORKING_COST_PERIOD_FIELD: FieldPath = 'workingYearCost.entryPeriod'

// ---------------------------------------------------------------------------
// Contribution ceilings (R19 via C1) — ONE source for both the AccountEntry
// form's pre-add check and the advance-time rules below. "You can't contribute
// more than today's limit": ceilings key to the CURRENT age (the per-runway-
// year step-down is intakeMap's stream expansion, slice (e)).
// ---------------------------------------------------------------------------

/** Which deposit ceiling an account kind's deposits fall under: one of the three statutory families; `null`, uncapped
 *  (deposits with no statutory ceiling); or `'takes-no-deposits'`, a kind no deposit may go into at all. The last two are
 *  never one answer (the Act 5 plan's KTD20): an uncapped kind skips every ceiling check, while a kind that takes no
 *  deposits is refused by every deposit path (`buildAccount`, the rail's offers, the what-if's deposits arm, the rule
 *  below). The inherited IRA (U13) takes none. */
export type DepositCeiling = CatchUpAccountKind | null | 'takes-no-deposits'

/** THE one kind→deposit-ceiling table: exhaustive, so a new kind fails to compile here until its deposits are decided
 *  (insight 147). `familyOf` (`intakeMap.ts`) and the limit lines read it, never a copy. */
const KIND_TO_CATCHUP: Readonly<Record<AccountKind, DepositCeiling>> = {
  '401k': 'employerPlan',
  '403b': 'employerPlan',
  'roth-401k': 'employerPlan',
  'traditional-ira': 'ira',
  'roth-ira': 'ira',
  hsa: 'hsa',
  brokerage: null, // no statutory ceiling
  // An heir never adds money to an inherited IRA: it takes no deposits (U13, KTD20).
  'inherited-ira': 'takes-no-deposits',
}

/** A kind's deposit ceiling, as the one table holds it. */
export const depositCeilingOf = (kind: AccountKind): DepositCeiling => KIND_TO_CATCHUP[kind]

/** Can money be deposited into an account of this kind at all? */
export const takesDeposits = (kind: AccountKind): boolean => KIND_TO_CATCHUP[kind] !== 'takes-no-deposits'

export const isEmployerPlanKind = (kind: AccountKind): boolean =>
  KIND_TO_CATCHUP[kind] === 'employerPlan'

/** The per-PERSON statutory employee-contribution ceiling for an account kind at
 *  an age (combined across that person's accounts of the same family — §402(g)
 *  is per person across plans; the IRA limit is traditional+Roth combined).
 *  HSA uses the FAMILY figure (coverage tier is unasked — block only the true
 *  impossibility). Brokerage → null (uncapped). A kind that takes no deposits → 0: nothing may go in.
 *  `startCalendarYear`: the plan's first year. Its own printed limits are the answer, whatever the age asked about: a later
 *  year's limits are {@link contributionCeilingInYear}'s. */
export function contributionCeilingFor(kind: AccountKind, age: number, startCalendarYear: number): number | null {
  return contributionCeilingInYear(kind, age, startCalendarYear, priceShiftFor(undefined, startCalendarYear, undefined))
}

/** A deposit limit printed for `limitYear`, in the run's dollars. Limits printed for a year AFTER the run's first year come
 *  in by that year's price level, as every later table does (`priceIndex.frameDollarsPer`). Limits printed for the run's
 *  own first year, or an earlier one, are the printed figures: the screens call this the legal limit, so it is never grown
 *  by a forecast. A plan built after the newest printed year therefore reads that year's limits, one raise low: the
 *  cautious side (a deposit is trimmed, never let past the law), until the new year's limits are in. */
const limitInPlanDollars = (printed: number, limitYear: number, priceShift: PriceShift): number =>
  limitYear > priceFrameYear(priceShift) ? printed * frameDollarsPer(limitYear, priceShift) : printed

/** The same per-person ceiling for one runway year (`calendarYear`), in the engine's REAL
 *  dollars — the accumulation stream's per-year trim reads this, never the first-year figure above. Each year reads the
 *  newest limits printed at or before it, and holds them flat past the last row.
 *  Every figure in the three families is CPI-indexed by law (flat-real is right for it) EXCEPT the
 *  HSA age-55 catch-up: statute-FIXED at $1,000 (IRC §223(b)(3)(B); §223(g)(1)'s COLA list names
 *  (b)(2), never (b)(3)), so in real dollars it shrinks by the price level — `÷ cumulativePriceIndex`
 *  of that calendar year (the frozen-nominal Tier 0, 2026-09-25; identity at the anchor year, so the
 *  R19 entry gate's today figure is unchanged). Required year, never defaulted: a NaN / absent year
 *  throws inside the index (a silent flat catch-up is the rosy default this exists to remove). `priceShift`: the stress
 *  copy's higher-inflation shift (the engine-stresses plan's KTD6.3; 0 on every plan's own build), REQUIRED. */
export function contributionCeilingInYear(kind: AccountKind, age: number, calendarYear: number, priceShift: PriceShift): number | null {
  // Every kind validates the year, not only the one that reads it — the fail-loud promise above is
  // the function's, never a branch's (a NaN year from a desynced caller must surface on a 401(k) too).
  if (!Number.isInteger(calendarYear)) {
    throw new Error(`[sanity] contributionCeilingInYear: calendarYear must be an integer calendar year (got ${calendarYear})`)
  }
  const catchUpKind = KIND_TO_CATCHUP[kind]
  if (catchUpKind === null) return null
  if (catchUpKind === 'takes-no-deposits') return 0
  const limits = contributionLimitsFor(calendarYear)
  const catchUp = catchUpForAge(age, catchUpKind, limits)
  if (catchUpKind === 'employerPlan') return limitInPlanDollars(limits.employerPlan.value.electiveDeferral + catchUp, limits.year, priceShift)
  if (catchUpKind === 'ira') return limitInPlanDollars(limits.ira.value.contributionLimit + catchUp, limits.year, priceShift)
  return limitInPlanDollars(limits.hsa.value.contributionFamily, limits.year, priceShift) + catchUp / cumulativePriceIndex(calendarYear, priceShift)
}

/** The per-PLAN employee+employer annual-additions ceiling (§415(c)) in the plan's first year. Catch-up
 *  dollars sit ON TOP of the year's printed figure — the ceiling is the figure PLUS the
 *  applicable band, never the bare cap (the C1 note's explicit trap). */
export function annualAdditionsCeilingFor(age: number, startCalendarYear: number): number {
  return annualAdditionsCeilingInYear(age, startCalendarYear, priceShiftFor(undefined, startCalendarYear, undefined))
}

/** The same ceiling for one runway year, in the run's dollars ({@link contributionCeilingInYear}'s rule). */
export function annualAdditionsCeilingInYear(age: number, calendarYear: number, priceShift: PriceShift): number {
  const limits = contributionLimitsFor(calendarYear)
  return limitInPlanDollars(limits.annualAdditions415c.value + catchUpForAge(age, 'employerPlan', limits), limits.year, priceShift)
}

/** The ceiling errors' pre-formatted params — ONE assembly for BOTH firing paths (the
 *  advance-time rules below AND AccountEntry's Add-time pre-check), so the two surfaces can
 *  never desync on the quoted figure: same canonical ceiling in, same formatted dollar out.
 *  Formatting is the intake layer's job (its own money formatter) — copy slots receive
 *  PRE-formatted strings, and the limit is computed at fire time, never a re-typed dollar. */
export const ceilingParams = (limit: number): SlottedErrorParams => ({
  limitFormatted: formatMoney(limit),
})

/** Sums a person's entered contributions across accounts of one ceiling family.
 *  For the HSA family the EMPLOYER contribution counts too (employer + employee
 *  share one statutory HSA limit); `hsaEmployerAnnual` is set on HSA accounts only,
 *  so it is 0 for the employerPlan/ira families and never perturbs them. */
const combinedContribution = (
  d: ScenarioDraft,
  ownerIndex: number,
  family: CatchUpAccountKind,
): number =>
  d.enteredAccounts.reduce((sum, a) => {
    if (a.ownerIndex !== ownerIndex) return sum
    if (KIND_TO_CATCHUP[a.kind] !== family) return sum
    return (
      sum +
      (Number.isFinite(a.annualContribution ?? NaN) ? a.annualContribution! : 0) +
      (Number.isFinite(a.hsaEmployerAnnual ?? NaN) ? a.hsaEmployerAnnual! : 0)
    )
  }, 0)

/** The same sum in `calendarYear`, each account's dated change in force counted. */
const combinedInYear = (d: ScenarioDraft, ownerIndex: number, family: CatchUpAccountKind, calendarYear: number): number =>
  d.enteredAccounts.reduce((sum, a) => {
    if (a.ownerIndex !== ownerIndex || KIND_TO_CATCHUP[a.kind] !== family) return sum
    const goesIn = depositsInYear(a, calendarYear)
    return sum + (goesIn.annualContribution ?? 0) + (goesIn.hsaEmployerAnnual ?? 0)
  }, 0)

/** The age the owner of account `a` turns in `calendarYear`, or null where the limits have no age to read: an unknown one, past
 *  the table's 120, or an owner who has stopped working (whose deposits run nothing). */
function limitAgeIn(d: ScenarioDraft, a: Pick<EnteredAccount, 'ownerIndex'>, calendarYear: number): number | null {
  const owner = d.people[a.ownerIndex]
  if (owner?.workStatus !== 'working' || owner.currentAge === undefined || !Number.isInteger(owner.currentAge)) return null
  const age = owner.currentAge + calendarYear - d.startCalendarYear
  return Number.isInteger(age) && age >= 0 && age <= 120 ? age : null
}

/** The legal limit on this person's deposits of one kind in a later year, in the plan's dollars, or null where there is none to
 *  give: an uncapped kind, one that takes no deposits, or no age to read ({@link limitAgeIn}). */
export function depositLimitIn(d: ScenarioDraft, a: Pick<EnteredAccount, 'kind' | 'ownerIndex'>, calendarYear: number): number | null {
  const age = limitAgeIn(d, a, calendarYear)
  return age === null || !takesDeposits(a.kind) ? null : contributionCeilingInYear(a.kind, age, calendarYear, priceFrameOf(d))
}

/** The path of one dated change's figure (schema version 45). */
export const depositStepField = (account: number, step: number, field: 'annualContribution' | 'employerMatchAnnual'): FieldPath =>
  accountField(account, `depositSteps.${step}.${field}`)

/** Every dated deposit change over the limit of its OWN year, at that year's age (R19 by year): the deposits of all that person's
 *  accounts of the kind together, whichever of them the change is on. The limit is the run's own for that year
 *  ({@link contributionCeilingInYear}), so a figure it refuses is one the run would trim. */
function depositStepsOverCeiling(d: ScenarioDraft): SanityViolation[] {
  return d.enteredAccounts.flatMap((a, i) => {
    const family = KIND_TO_CATCHUP[a.kind]
    if (family === null || family === 'takes-no-deposits') return []
    return (a.depositSteps ?? []).flatMap((s, k): SanityViolation[] => {
      const ceiling = depositLimitIn(d, a, s.fromYear)
      if (ceiling === null || !overLegalLimit(combinedInYear(d, a.ownerIndex, family, s.fromYear), ceiling)) return []
      return [
        {
          rule: 'contribution-over-ceiling',
          field: depositStepField(i, k, 'annualContribution'),
          messageKey: 'errDepositStepCeiling',
          params: { year: String(s.fromYear), planYear: String(d.startCalendarYear), ...ceilingParams(ceiling) },
        },
      ]
    })
  })
}

/** Every dated change whose deposit and match together pass its own year's §415(c) limit. */
function depositStepsOverAdditions(d: ScenarioDraft): SanityViolation[] {
  const shift = priceFrameOf(d)
  return d.enteredAccounts.flatMap((a, i) =>
    !isEmployerPlanKind(a.kind)
      ? []
      : (a.depositSteps ?? []).flatMap((s, k): SanityViolation[] => {
          const age = limitAgeIn(d, a, s.fromYear)
          if (age === null) return []
          const ceiling = annualAdditionsCeilingInYear(age, s.fromYear, shift)
          if (!overLegalLimit(s.annualContribution + (s.employerMatchAnnual ?? 0), ceiling)) return []
          return [
            {
              rule: 'additions-over-415c',
              field: depositStepField(i, k, 'employerMatchAnnual'),
              messageKey: 'errDepositStepAdditions',
              params: { year: String(s.fromYear), planYear: String(d.startCalendarYear), ...ceilingParams(ceiling) },
            },
          ]
        }),
  )
}

/** A violation = the rule + the field it lands on + its catalog-addressed message. The
 *  message rides the ONE typed channel copy.ts exports ({@link CatalogMessage}): a static
 *  CopyKey for every ordinary violation, or a slotted key + pre-formatted `params` for the
 *  two limit-quoting ceiling errors (F10). FieldError owns the render fork. */
export type SanityViolation = {
  readonly rule: string
  /** The field the calm inline message attaches to (role="alert" +
   *  aria-invalid + aria-describedby — the error grammar). */
  readonly field: FieldPath
} & CatalogMessage

/** Session provenance a PURE rule cannot derive from the draft alone — the draft
 *  is byte-identical whether freshly typed or restored, so a "was this answered
 *  in a PRIOR session?" fact must be threaded in by the caller.
 *
 *  `periodConfirmed` — the spend entry period was explicitly answered before
 *  this session. A draft hydrated from a persisted vault (draftFromScenario) or
 *  a complete dev seed necessarily cleared the flow's force-confirm gate before
 *  it was ever written (the codec keeps `spendEntryPeriod` as an authored unit,
 *  not a default). A fresh IntakeFlow mount starts `touched` EMPTY, so that
 *  prior confirmation cannot survive as a touched entry — provenance is the only
 *  channel it has. With it set, revisiting the spend AMOUNT (touching
 *  `annualSpendingReal` without re-tapping the period) must NOT re-fire the nag.
 *  A fresh draft leaves this false/absent, so the first-session honesty affordance
 *  (a silent 'month' default misread as 'year' is a 12× error) is unchanged.
 *
 *  The W figure's period (the pay check's KTD17) has NO provenance flag: its one disarm is the
 *  touched path `WORKING_COST_PERIOD_FIELD`, set and dropped by the W question's face alone
 *  (`WorkingCostDrawer.tsx`, Phase B ruling 38). An entered W the face mounts over cleared this gate
 *  before it could be committed, so the face marks its unit answered at mount — and drops the mark
 *  the moment that figure is gone. A flag captured once where the surface opened could not: it
 *  outlived the figure it vouched for (the whole-file review, 2026-10-30), and a later figure typed
 *  under the untapped month then ran 12× unasked. Never the spend flag above: answering one period
 *  says nothing about the other. */
export interface SanityProvenance {
  readonly periodConfirmed?: boolean
}

interface SanityRule {
  readonly id: string
  /** The field this rule guards (the firing site — must be touched to fire). */
  readonly target: (draft: ScenarioDraft) => readonly FieldPath[]
  /** Returns violations given EVERY input it needs is present; absent inputs ⇒
   *  the rule simply does not fire (never a default — burned/062) — save the one
   *  recorded exception, `working-cost-unanswered` (the header's KTD3 note). `touched`
   *  is available for confirmation-class rules (the period force-confirm clears
   *  the instant its control is explicitly answered THIS session); `provenance`
   *  carries the equivalent PRIOR-session confirmation a hydrated draft can't
   *  express through `touched` (a fresh mount starts it empty). */
  readonly check: (
    draft: ScenarioDraft,
    touched: ReadonlySet<FieldPath>,
    provenance: SanityProvenance,
  ) => readonly SanityViolation[]
}

const perPerson = (
  draft: ScenarioDraft,
  fn: (p: ScenarioDraft['people'][number], i: number) => SanityViolation | null,
): SanityViolation[] =>
  draft.people.map(fn).filter((v): v is SanityViolation => v !== null)

const RULES: readonly SanityRule[] = [
  {
    // Status-vs-age disagreement — the ONLY age-direction rule (status-conditional).
    id: 'retired-stop-age-in-future',
    target: (d) => d.people.map((_, i) => personField(i, 'retirementAge')),
    check: (d) =>
      perPerson(d, (p, i) =>
        p.workStatus === 'retired' &&
        p.retirementAge !== undefined &&
        p.currentAge !== undefined &&
        Number.isFinite(p.retirementAge) &&
        Number.isFinite(p.currentAge) &&
        p.retirementAge > p.currentAge
          ? { rule: 'retired-stop-age-in-future', field: personField(i, 'retirementAge'), messageKey: 'errStopAgeInFuture' }
          : null,
      ),
  },
  {
    // A planned stop in a year before the plan's first, typed either way: a move to a new year brings it, and the plan then runs as
    // stopped on that January 1, with no pay (the typed ages' T7). Someone who has passed away plans nothing.
    id: 'planned-stop-passed',
    target: (d) => d.people.map((_, i) => personField(i, 'plannedStop')),
    check: (d) =>
      perPerson(d, (p, i) =>
        p.workStatus === 'working' && d.passed?.personIndex !== i && (plannedStopYear(p) ?? Infinity) < d.startCalendarYear
          ? { rule: 'planned-stop-passed', field: personField(i, 'plannedStop'), messageKey: 'errPlannedStopPassed' }
          : null,
      ),
  },
  {
    id: 'ss-claim-window',
    target: (d) => d.people.map((_, i) => personField(i, 'socialSecurityClaimAge')),
    check: (d) =>
      perPerson(d, (p, i) =>
        p.socialSecurityClaimAge !== undefined &&
        Number.isFinite(p.socialSecurityClaimAge) &&
        (p.socialSecurityClaimAge < SS_CLAIM_MIN || p.socialSecurityClaimAge > SS_CLAIM_MAX)
          ? { rule: 'ss-claim-window', field: personField(i, 'socialSecurityClaimAge'), messageKey: 'errSsClaimWindow' }
          : null,
      ),
  },
  {
    // The PIA magnitude ceiling: the MONTHLY statement figure is stored ×12, so a
    // yearly total fat-fingered into the monthly box stores an impossible benefit
    // (the 12× misentry the spend force-confirm guards on the spend side). Compare
    // the stored ANNUAL pia against the generous impossibility bound.
    id: 'pia-over-ceiling',
    target: (d) => d.people.map((_, i) => personField(i, 'pia')),
    check: (d) =>
      perPerson(d, (p, i) =>
        p.pia !== undefined && Number.isFinite(p.pia) && p.pia > PIA_CEILING_ANNUAL
          ? { rule: 'pia-over-ceiling', field: personField(i, 'pia'), messageKey: 'errPiaCeiling' }
          : null,
      ),
  },
  {
    id: 'survivor-ratio-ceiling',
    target: () => ['survivorSpendingRatio'],
    check: (d) =>
      Number.isFinite(d.survivorSpendingRatio) && d.survivorSpendingRatio > 1
        ? [{ rule: 'survivor-ratio-ceiling', field: 'survivorSpendingRatio', messageKey: 'errSurvivorRatio' }]
        : [],
  },
  {
    // U12 ultramode: the FLOOR mirror of the ceiling above — the side the cardinal rule
    // actually needs fenced. A committed ratio ≤ 0 zeroes the survivor phase's spending, so
    // survival INFLATES (optimistic — and the Monte-Carlo fan is structurally blind to a
    // deterministic scalar, insight 050). The engine's validateParams accepts 0 (finiteNonNeg),
    // so this entry rule is the sole floor. `≤ 0` on a finite value only — an impossibility
    // (a surviving spouse spends SOMETHING), never a guessed plausibility band (burned/062);
    // absence stays the panel's own blank-refusal channel.
    id: 'survivor-ratio-floor',
    target: () => ['survivorSpendingRatio'],
    check: (d) =>
      d.survivorSpendingRatio !== undefined &&
      Number.isFinite(d.survivorSpendingRatio) &&
      d.survivorSpendingRatio <= 0
        ? [{ rule: 'survivor-ratio-floor', field: 'survivorSpendingRatio', messageKey: 'errSurvivorRatioFloor' }]
        : [],
  },
  {
    // U12 (the widened F9 gate, council 2026-07-08): an EXPLICIT $0/negative spend is an
    // entry error, never a simulable household — the engine ACCEPTS 0 (a legitimate
    // degenerate for draw-schedule isolation, simulate.test.ts), so this intake rule +
    // missingRequiredFacts' not-validly-present clause are the product-level defense.
    // On a finite value only: absence stays the missing-fact channel's job. "$0" is what the field
    // SHOWS (`showsAsZero`, in the unit it was typed in), so 40¢ a month refuses like a typed 0.
    id: 'spend-zero',
    target: () => ['annualSpendingReal'],
    check: (d) =>
      d.annualSpendingReal !== undefined &&
      Number.isFinite(d.annualSpendingReal) &&
      showsAsZero(d.spendEntryPeriod === 'month' ? d.annualSpendingReal / 12 : d.annualSpendingReal)
        ? [{ rule: 'spend-zero', field: 'annualSpendingReal', messageKey: d.passed !== undefined || d.people.length === 1 ? 'errSpendZeroOne' : 'errSpendZero' }]
        : [],
  },
  {
    // The ask-for-Medicare-extras half-answer (insight 059's family): the 'entered' fork arm
    // with NO committed dollar is self-contradictory — named at the field, blocking advance.
    // The engine-side resolution funds the TYPICAL for it (conservative, never a silent $0),
    // and the codec's monthly-iff-'entered' biconditional refuses it at Save; this rule is
    // the surface-honest first line: finish the answer or unsay it.
    id: 'medicare-extras-entered-blank',
    target: (d) => (d.medicareExtrasByPerson ?? []).map((_, i) => `medicareExtrasByPerson.${i}.monthly`),
    check: (d) =>
      (d.medicareExtrasByPerson ?? []).flatMap((e, i) =>
        e.kind === 'entered' && e.monthly === undefined
          ? [
              {
                rule: 'medicare-extras-entered-blank',
                field: `medicareExtrasByPerson.${i}.monthly`,
                messageKey: 'errMedicareExtrasBlank' as const,
              },
            ]
          : [],
      ),
  },
  {
    id: 'birth-year-in-future',
    target: (d) => d.people.map((_, i) => personField(i, 'birthYear')),
    check: (d) =>
      perPerson(d, (p, i) =>
        p.birthYear !== undefined &&
        Number.isFinite(p.birthYear) &&
        p.birthYear > d.startCalendarYear
          ? { rule: 'birth-year-in-future', field: personField(i, 'birthYear'), messageKey: 'errBirthYearFuture' }
          : null,
      ),
  },
  {
    // The period force-confirm (R19, line one of the monthly-vs-annual
    // defense): a spend figure coherent BOTH ways blocks advance until the
    // user explicitly answers the period control — never silently computed on
    // the entry default. Renders through the same calm grammar; clears the
    // instant the segment is tapped (touched gains 'spendEntryPeriod').
    id: 'spend-period-unconfirmed',
    target: () => ['annualSpendingReal'],
    check: (d, touched, provenance) => {
      if (d.annualSpendingReal === undefined || !Number.isFinite(d.annualSpendingReal)) return []
      // Disarmed by an explicit answer THIS session (touched gains
      // 'spendEntryPeriod' the instant the segment is tapped) OR the equivalent
      // PRIOR-session answer a hydrated/restored draft carries as provenance:
      // its period cleared this same gate before the vault was written, and a
      // fresh IntakeFlow mount starts `touched` empty, so provenance is the only
      // way that confirmation survives the round-trip (the restored-draft revisit
      // false-fire this closes).
      if (provenance.periodConfirmed === true || touched.has('spendEntryPeriod')) return []
      const entered =
        d.spendEntryPeriod === 'month' ? d.annualSpendingReal / 12 : d.annualSpendingReal
      // No upper bound (the named second line of defense): a figure ABOVE a
      // plausible monthly spend, left under the unconfirmed 'month' default, is
      // the 12× misentry ($55k typed as monthly = $660k/yr) the old [MIN,MAX]
      // band let sail straight through to a confident-but-wrong verdict.
      return entered >= SPEND_AMBIGUOUS_MIN
        ? [
            {
              rule: 'spend-period-unconfirmed',
              field: 'annualSpendingReal',
              messageKey: 'periodConfirmPrompt',
            },
          ]
        : []
    },
  },
  {
    // The C1 contribution ceiling (R19): a person's combined contributions to
    // one ceiling family above today's statutory limit is a true impossibility.
    // Violations attach to EVERY contributing account field of that family so
    // the message lands where the user is looking.
    id: 'contribution-over-ceiling',
    target: (d) => d.enteredAccounts.flatMap((a, i) => [accountField(i, 'annualContribution'), ...(a.depositSteps ?? []).map((_, k) => depositStepField(i, k, 'annualContribution'))]),
    check: (d) => {
      const out: SanityViolation[] = depositStepsOverCeiling(d)
      d.enteredAccounts.forEach((a, i) => {
        const family = KIND_TO_CATCHUP[a.kind]
        if (family === null) return // uncapped
        if (family === 'takes-no-deposits') {
          // Refused whatever the owner's age: nothing may go into this kind of account (KTD20).
          if (Number.isFinite(a.annualContribution ?? NaN) && a.annualContribution! > 0) {
            out.push({ rule: 'contribution-over-ceiling', field: accountField(i, 'annualContribution'), messageKey: 'accountTakesNoDeposits' })
          }
          return
        }
        const owner = d.people[a.ownerIndex]
        if (owner?.currentAge === undefined || !Number.isFinite(owner.currentAge)) return
        if (!Number.isInteger(owner.currentAge) || owner.currentAge < 0 || owner.currentAge > 120) return
        const ceiling = contributionCeilingFor(a.kind, owner.currentAge, d.startCalendarYear)
        if (ceiling !== null && overLegalLimit(combinedContribution(d, a.ownerIndex, family), ceiling)) {
          out.push({
            rule: 'contribution-over-ceiling',
            field: accountField(i, 'annualContribution'),
            messageKey: 'errContributionCeiling',
            params: ceilingParams(ceiling),
          })
        }
      })
      return out
    },
  },
  {
    // §415(c) annual additions per plan: employee + employer match above the
    // cap PLUS the catch-up band (the band sits on top — never the bare cap).
    id: 'additions-over-415c',
    target: (d) => d.enteredAccounts.flatMap((a, i) => [accountField(i, 'employerMatchAnnual'), ...(a.depositSteps ?? []).map((_, k) => depositStepField(i, k, 'employerMatchAnnual'))]),
    check: (d) => {
      const out: SanityViolation[] = depositStepsOverAdditions(d)
      d.enteredAccounts.forEach((a, i) => {
        if (!isEmployerPlanKind(a.kind)) return
        const owner = d.people[a.ownerIndex]
        if (owner?.currentAge === undefined || !Number.isInteger(owner.currentAge)) return
        if (owner.currentAge < 0 || owner.currentAge > 120) return
        const total = (a.annualContribution ?? 0) + (a.employerMatchAnnual ?? 0)
        const ceiling = annualAdditionsCeilingFor(owner.currentAge, d.startCalendarYear)
        if (Number.isFinite(total) && overLegalLimit(total, ceiling)) {
          out.push({
            rule: 'additions-over-415c',
            field: accountField(i, 'employerMatchAnnual'),
            messageKey: 'errAdditionsCeiling',
            params: ceilingParams(ceiling),
          })
        }
      })
      return out
    },
  },
  {
    // The engine's longevity table tops out at 119 (SSA snapshot support) — an
    // age past it is a model-domain impossibility, not an implausibility.
    id: 'age-beyond-model',
    target: (d) => d.people.map((_, i) => personField(i, 'birthYear')),
    check: (d) =>
      perPerson(d, (p, i) =>
        p.currentAge !== undefined &&
        Number.isFinite(p.currentAge) &&
        p.currentAge > MAX_MODEL_AGE
          ? { rule: 'age-beyond-model', field: personField(i, 'birthYear'), messageKey: 'errAgeBeyondModel' }
          : null,
      ),
  },
  // ── R40 other-income ENTITY-SCALAR ranges (the entity-side gate KTD-4 names) ──
  // `survivorPct` / `taxableFraction` / `exclusionFraction` are multiplied away at
  // compile, so the engine's `validateParams` never sees them to range-check — the
  // ONLY guards are the intake form's own controls AND these rules (the U8 restore
  // codec is the third). Each must land in [0,1]; an out-of-range scalar is a true
  // impossibility (a survivor can't keep 120% of a benefit). The OtherIncomeEntry
  // form is the in-flow gate (it commits atomically); these fire on a directly
  // mutated draft / a restored blob — the same calm grammar, amount-free.
  {
    id: 'income-survivor-range',
    target: (d) => d.incomeStreams.map((_, i) => incomeField(i, 'survivorPct')),
    check: (d) => {
      const out: SanityViolation[] = []
      d.incomeStreams.forEach((s, i) => {
        if (Number.isFinite(s.survivorPct) && (s.survivorPct < 0 || s.survivorPct > 1)) {
          out.push({ rule: 'income-survivor-range', field: incomeField(i, 'survivorPct'), messageKey: 'errIncomeSurvivorRange' })
        }
      })
      return out
    },
  },
  {
    id: 'income-taxable-range',
    target: (d) => d.incomeStreams.map((_, i) => incomeField(i, 'taxableFraction')),
    check: (d) => {
      const out: SanityViolation[] = []
      d.incomeStreams.forEach((s, i) => {
        // The direct `taxableFraction` exists only on the pension/rental/other arm
        // (KTD-6 union); the annuity non-qual arm carries `exclusionFraction`, checked
        // by its own rule. A present-but-out-of-range fraction is the impossibility.
        if (
          (s.type === 'pension' || s.type === 'rental' || s.type === 'other') &&
          s.taxableFraction !== undefined &&
          Number.isFinite(s.taxableFraction) &&
          (s.taxableFraction < 0 || s.taxableFraction > 1)
        ) {
          out.push({ rule: 'income-taxable-range', field: incomeField(i, 'taxableFraction'), messageKey: 'errIncomeTaxableRange' })
        }
      })
      return out
    },
  },
  {
    id: 'income-exclusion-range',
    target: (d) => d.incomeStreams.map((_, i) => incomeField(i, 'exclusionFraction')),
    check: (d) => {
      const out: SanityViolation[] = []
      d.incomeStreams.forEach((s, i) => {
        if (
          s.type === 'annuity' &&
          s.qualified === false &&
          Number.isFinite(s.exclusionFraction) &&
          (s.exclusionFraction < 0 || s.exclusionFraction > 1)
        ) {
          out.push({ rule: 'income-exclusion-range', field: incomeField(i, 'exclusionFraction'), messageKey: 'errIncomeExclusionRange' })
        }
      })
      return out
    },
  },
  {
    // `colaPct` is REQUIRED-and-finite when colaMode is 'fixed-pct' (absent/null is
    // corruption — never coerced to 0, the optimistic-erosion direction; KTD-2 / the
    // U8 codec mirrors this). The compile already fails LOUD as NaN at every year, but
    // the calm form/restore message lands here at the field.
    id: 'income-cola-pct-required',
    target: (d) => d.incomeStreams.map((_, i) => incomeField(i, 'colaPct')),
    check: (d) => {
      const out: SanityViolation[] = []
      d.incomeStreams.forEach((s, i) => {
        if (s.colaMode === 'fixed-pct' && (s.colaPct === undefined || !Number.isFinite(s.colaPct))) {
          out.push({ rule: 'income-cola-pct-required', field: incomeField(i, 'colaPct'), messageKey: 'errIncomeColaPct' })
        }
      })
      return out
    },
  },
  {
    // A present-and-finite `fixed-pct` colaPct OUTSIDE the GROUNDED band [COLA_PCT_MIN, COLA_PCT_MAX]
    // is a gross mis-entry (a 30%/yr COLA compounds to fantasy real income). Unlike the [0,1] shares
    // above, a COLA is a RATE with no definitional bound, so the ceiling is a cited constant
    // (@shared/incomeBounds, council 2026-07-01) — the SOLE defense, since the deterministic seedless
    // overlay is invisible to the confidence fan. HARD refuse (mirrors the codec's needColaRate), same
    // 0.05 as the form's refuse-to-commit, so intake and the restore codec cannot desync.
    id: 'income-cola-pct-range',
    target: (d) => d.incomeStreams.map((_, i) => incomeField(i, 'colaPct')),
    check: (d) => {
      const out: SanityViolation[] = []
      d.incomeStreams.forEach((s, i) => {
        if (s.colaMode === 'fixed-pct' && s.colaPct !== undefined && Number.isFinite(s.colaPct) && !colaRateInRange(s.colaPct)) {
          out.push({ rule: 'income-cola-pct-range', field: incomeField(i, 'colaPct'), messageKey: 'errIncomeColaRange' })
        }
      })
      return out
    },
  },
  // ── The pay check's W — what a year costs while someone still works (KTD3, KTD17). Appended last
  //    so every earlier `sanity.ts:NN` citation holds. ──
  {
    // KTD3 — the header's ONE recorded exception: it fires on an ABSENT W (the codec keeps W optional, R2;
    // on the date route a W that does not carry is also a missing fact, the header), so the W step asks
    // for it through this rule on its own path, listed ONLY in that step's fields.
    // The panel commits W on `WORKING_COST_FIELD` and `validateField` filters by field, so this gate
    // never reaches the panel (KTD3: the panel never touches `.answer`). It fires while W is absent or
    // STALE (R4): the walk cannot complete on an answer that no longer matches the quote or the state
    // reading it was given against. A pure draft read — the stale predicate is draft-keyed and never
    // builds params (Phase B ruling 18), so the flow can evaluate it on every commit. Its MESSAGE fits what
    // the step shows (the U11 walk's (ad)): "answer it above" where nothing is answered on screen, and over a
    // stale held figure the ways out the face draws (`workingYearCostGateMessage`, the note's own core).
    id: 'working-cost-unanswered',
    target: () => [WORKING_COST_ANSWER_FIELD],
    check: (d) =>
      isDateRoute(d) && (d.workingYearCost === undefined || isWorkingYearCostStale(d))
        ? [{ rule: 'working-cost-unanswered', field: WORKING_COST_ANSWER_FIELD, ...workingYearCostGateMessage(d) }]
        : [],
  },
  {
    // KTD17 — `spend-zero`'s W mirror: a working year that costs $0 is an entry error, never a free
    // year (the engine takes W as given, so 0 would run rosy). The walk writes a typed 0 into the
    // draft so this rule can hold Continue on it (ruling 17); `buildDateInput` never carries it, the
    // codec refuses it, and the panel never commits it (`commitRefusing` checks the mutated draft
    // first). A `confirmed` answer cannot be 0: the codec refuses one. "$0"
    // is what the field SHOWS (`showsAsZero`): 40¢ a month refuses like a typed 0, never runs as W.
    id: 'working-cost-zero',
    target: () => [WORKING_COST_FIELD],
    check: (d) => {
      const w = d.workingYearCost
      return w?.kind === 'entered' &&
        Number.isFinite(w.amountReal) &&
        showsAsZero(w.entryPeriod === 'month' ? w.amountReal / 12 : w.amountReal)
        ? [{ rule: 'working-cost-zero', field: WORKING_COST_FIELD, messageKey: 'errWorkingCostZero' }]
        : []
    },
  },
  {
    // KTD17 — `spend-period-unconfirmed`'s W mirror, on the same floor (`SPEND_AMBIGUOUS_MIN`, never
    // re-typed). The W figure's untapped period is MONTH on every household, so a monthly figure
    // read 12× low can never pass silently: a figure at or above the floor in the month view asks
    // which period was meant. Disarmed only by touched gaining `WORKING_COST_PERIOD_FIELD` — the W
    // face's mark that the unit on screen is answered (a period tap, the Keep door's named unit, or an
    // entered W the face mounted over: ruling 38) — NEVER by the spend flag. Mutually exclusive with
    // `working-cost-zero` (under 50¢ vs at or above the floor), so the two never render twin FieldErrors under one DOM id.
    id: 'working-cost-period-unconfirmed',
    target: () => [WORKING_COST_FIELD],
    check: (d, touched) => {
      const w = d.workingYearCost
      if (w?.kind !== 'entered' || !Number.isFinite(w.amountReal)) return []
      // Line by line, every box names its own unit, so there is no one figure to ask about (his sit-down's note 30).
      if (w.itemized !== undefined || touched.has(WORKING_COST_PERIOD_FIELD)) return []
      const entered = w.entryPeriod === 'month' ? w.amountReal / 12 : w.amountReal
      return entered >= SPEND_AMBIGUOUS_MIN
        ? [{ rule: 'working-cost-period-unconfirmed', field: WORKING_COST_FIELD, messageKey: 'periodConfirmPrompt' }]
        : []
    },
  },
]

/**
 * The pure validation surface. A violation appears iff its rule fires on the
 * current draft AND its field has been touched (committed) — so back-nav
 * upstream edits re-fire dependents at the point of edit, and untouched
 * downstream questions are never pre-flagged.
 */
export function validateDraft(
  draft: ScenarioDraft,
  touched: ReadonlySet<FieldPath>,
  provenance: SanityProvenance = {},
): readonly SanityViolation[] {
  return RULES.flatMap((rule) => rule.check(draft, touched, provenance)).filter((v) =>
    touched.has(v.field),
  )
}

/** Every field a rule can land on in this draft (each rule's own targets). A Profile drawer's Save (Act 6 · RC13a) checks
 *  the edited draft with all of them touched: a drawer has no later Continue, so a fact this edit makes impossible
 *  anywhere (a birth year that moves an account's deposits over its limit) must refuse here or reach the answer
 *  (insight 158). */
export function allRuleFields(draft: ScenarioDraft): readonly FieldPath[] {
  return [...new Set(RULES.flatMap((rule) => rule.target(draft)))]
}

/** Violations for ONE field (the blur-time per-field check). */
export function validateField(
  draft: ScenarioDraft,
  field: FieldPath,
  touched: ReadonlySet<FieldPath> = new Set(),
  provenance: SanityProvenance = {},
): readonly SanityViolation[] {
  return RULES.flatMap((rule) => rule.check(draft, touched, provenance)).filter((v) => v.field === field)
}

/** The period probe's touched set: ONLY the spend-period gate's target, so `validateDraft`'s touched-filter admits exactly
 *  that rule's violation. */
export const PERIOD_PROBE_TOUCHED: ReadonlySet<FieldPath> = new Set(['annualSpendingReal'])

/** Would the spend-period force-confirm fire on this draft in a session with no touches and no provenance? Asked through
 *  the rule's OWN predicate (`spend-period-unconfirmed`), never a re-typed copy of its ambiguity math. A draft that trips
 *  it can only have reached the plan past an explicit period answer (every road to it, the walk, the stepper and the
 *  Living drawer, gates on this rule; the two roads that write a yearly figure without asking, the worksheet's escape to
 *  one figure and the tray's spending total, write it under "Each year", the unit it came in: milestone 3's review,
 *  round 3), so it is that answer's receipt; a draft that does not trip it (a figure under the
 *  floor in its shown unit was never asked) proves nothing. The completed-intake disarm (`IntakeApp.tsx`) and the Living
 *  drawer's receipt (`ExpensesDrawers.tsx`, milestone 3's review, round 2) both read it; each adds its own budget
 *  clause (a governing budget asks no unit). */
export function periodGateTrips(draft: ScenarioDraft): boolean {
  return validateDraft(draft, PERIOD_PROBE_TOUCHED, {}).some((v) => v.rule === 'spend-period-unconfirmed')
}
