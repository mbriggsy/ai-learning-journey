/**
 * The date-search (C3) — the exhaustive, non-monotone-robust sweep over the household
 * date-offset `Y` that produces the fuck-off date: the earliest work-stop offset at which
 * the headline statement reads on-track-or-better, with honest confidence machinery.
 *
 * THE DATE-SEARCH IS NOT THE SOLVER (R32) — it is an outer sweep over a BOUNDED window of
 * candidate offsets (`Y = 0..DATE_OFFSET_WINDOW_TOP`, ≤ 11 candidates), each candidate
 * running the EXISTING `simulate` on the SAME seed (CRN: the draw schedule is a pure
 * function of dimensions, so a tested `Y` moves which draws each phase consumes, never how
 * many or their order — R34's one continuous timeline). It is NOT bias-free either (§3c):
 * `survivalFraction` is an MC point estimate, and selecting the EARLIEST offset whose noisy
 * estimate clears the bar is a threshold-crossing argmin that biases the date EARLIER (the
 * lucky-noise candidate gets crowned — calm-but-wrong-OPTIMISTIC, the cardinal sin). The
 * shared-CRN seed makes per-candidate errors positively CORRELATED, so the keeps-holding
 * rule alone rubber-stamps the false-early offset rather than catching it. The defense is
 * the rule itself: crown off the QUANTIZED one-sided LOWER confidence bound.
 *
 * THE RULE (§3c — every term pinned, not vibed):
 *   - the bar = `BANDS.onTrack`, READ from confidence.ts (the date is DEFINED as "the
 *     earliest offset at which the headline reads on-track-or-better" — objective ≡
 *     headline, no second metric);
 *   - z = {@link DATE_SEARCH_Z} = 1.645 (one-sided 95% — the haircut guards exactly one
 *     direction, the false-early crown);
 *   - the lower bound `p̂ − z·SE` is quantized to `SURVIVAL_GRID` BEFORE the bar compare
 *     (`quantizeSurvival` — the headline's own reading; a date that flips across JS engines
 *     is the same hazard as a headline that does);
 *   - `paths` is pinned per tier ({@link DATE_SEARCH_PATHS}): the FINAL tier's 16,000 makes
 *     `z·SE ≤ ½·SURVIVAL_GRID` at the bar (the haircut moves the quantized reading at most
 *     one grid cell — a designed bounded effect, asserted in the suite); the PROVISIONAL
 *     tier (the during-entry refire posture) runs the headline's 2,000 — its coarser
 *     haircut errs later/conservative, a DESIGNED exemption rendered only under D1's
 *     provisional string class, never crowned as final.
 *
 * NEVER A BISECTION (R26; insight 013): the ACA 400%-FPL cliff is a documented engine
 * discontinuity, so "later = safer" is false — a later offset can FAIL where an earlier one
 * held. The sweep is exhaustive and the crown is the earliest offset that clears AND KEEPS
 * clearing through the window top, with any cleared-then-dipped region DISCLOSED.
 *
 * PURE: deterministic in (input, seed) — no clock/entropy/environment (engine-purity lint).
 * Async ONLY for the cooperative-cancellation seam: the injected `shouldContinue` is awaited
 * between candidate runs (the worker-side implementation does the real macrotask yield +
 * epoch compare in engineProtocol.ts — the same injected-dependency shape as the seed, so a
 * plain-environment test can drive cancellation directly).
 */
import { cashTermsForYear, personOffsetsFor, simulate, validateParams } from '@engine/simulate'
import { rmdStartAgeForBirthYear } from '@engine/rmd'
import { inheritedLastYear } from '@engine/inheritedRmd'
import { BANDS, outcomeStateAt, quantizeSurvival, summarize } from '@engine/confidence'
import { buildHealthcareStreams, type EnteredHealthSchedules, type FirstYearCover, type PersonCoverInput } from '@engine/healthcareStreams'
import { firstYearWithNoPay, payByYearOf, stopYearOf, type PayByYear } from '@engine/benefitYear'
import { reduceRuleFacts } from '@engine/spendingRule'
import { conversionRequested, planAsEntered } from '@shared/model'
import type {
  DateBand,
  DateOffsetReading,
  DateRuleOutcome,
  DateSearchOutcome,
  DateSearchTier,
  DateTrackOutcome,
  LaterStop,
  OverlayParams,
  PersonContributionStreams,
  PersonInputs,
  SimulationParams,
  SpendingRuleFacts,
  DateReadings,
  DateSurvivor,
  Distribution,
} from '@shared/model'

/**
 * The bounded offset-window top: candidates are `Y = 0..top` inclusive (≤ 11 runs).
 * ANSWER-BEARING, not a compute/UX knob (§3c): the top offset is the keeps-holding evidence
 * anchor, so a one-offset width change can flip outcome CLASSES (floor-confirmed vs
 * no-date-in-window). Pinned in the §3c "pinned, not vibed" family — plan-provenance (a
 * product-decided constant, not a sourced figure); any future change re-runs the §3c
 * honesty battery (both window-edge arms, dip-never-recovers, the two-seed stability test),
 * never tuned against a profile budget or the cold-read.
 */
export const DATE_OFFSET_WINDOW_TOP = 10

/** The last calendar year the search tries: the plan's own first year plus the top offset. The offsets count from the year
 *  the plan starts, never from today, so this year stays true of a plan opened in a later year, where a count of years from
 *  now does not. `topYears`: the top the answer was searched to (`DateSearchOutcome.windowTopYears`), where one is at hand. */
export const lastYearTried = (startCalendarYear: number, topYears: number = DATE_OFFSET_WINDOW_TOP): number => startCalendarYear + topYears

/**
 * The pinned per-tier path counts (§3c). `final` = 16,000: the smallest round count with
 * `z·SE ≤ ½·SURVIVAL_GRID` at the `BANDS.onTrack` bar (z²·p(1−p)/0.005² ≈ 13,800 at
 * p = 0.85) — the designed tolerance that keeps the conservative haircut sub-quantum.
 * `provisional` = the headline's 2,000 (the during-entry refire tier — same seed, same
 * CRN-uniform candidates, same rule; the coarser haircut errs later/conservative). The
 * counts are NOT caller-tunable — the tier name is the only dial (the 16k pin itself is a
 * contract, asserted in the suite).
 */
export const DATE_SEARCH_PATHS = { provisional: 2_000, final: 16_000 } as const satisfies Record<
  DateSearchTier,
  number
>

/** One-sided 95% (§3c): the haircut guards exactly one direction — the false-early crown. */
export const DATE_SEARCH_Z = 1.645

/** The date-search input: the ORIGINAL entered params (never mutated — every candidate is a
 *  pure transform of them) + the per-person working-year IRMAA-MAGI figures the override is
 *  built from (D1 collects them: whole pay plus investment income; the run takes off what each year's
 *  taxable pay leaves out, `simulate.medicareIncomeOverride`). The
 *  overlay's health streams carry the AGE-ANCHORED entered schedules ("what coverage would
 *  cost at each age, were you retired then") — the transform window-gates them per
 *  candidate, never time-shifts them (§3b). */
export interface DateSearchInput {
  readonly params: SimulationParams
  readonly workingYearIrmaaMagiByPerson?: readonly number[]
  /** The working-year tax floor (2026-10-20, KTD11): each person's RAW entered working-year
   *  investment income, derived beside `workingYearIrmaaMagiByPerson` under the SAME completeness gate
   *  (so `override − earnedIncomeReal === investment` for every working member, on today's pay). Y-INVARIANT (a
   *  per-person annual figure); `buildCandidateParams` lands it on the candidate's accumulation
   *  construct, where the engine prices it in each clamped working year. Absent ⇒ I = 0. */
  readonly workingYearInvestmentByPerson?: readonly number[]
  /** The interest and dividends of someone who has stopped while the other works, by person: the marketplace discount's income
   *  alone (`AccumulationParams.stoppedInvestmentByPerson`). Y-INVARIANT. Absent ⇒ byte-identical. */
  readonly stoppedInvestmentByPerson?: readonly number[]
  /** Each person's cover before Medicare, where anyone's is not the plain marketplace answer: every candidate's two price lists
   *  are composed from it (`healthcareStreams.composeCover`), because COBRA is counted from that candidate's own stop. Absent
   *  ⇒ the entered lists, window-gated, byte-identical. */
  readonly coverByPerson?: readonly PersonCoverInput[]
  /** Present on a couple's plan: a future whose deaths change the health lists builds its own (`OverlayParams.coverByFuture`). `parts`: each
   *  person's own part of the price, plain marketplace plans too, where the plan prices cover before Medicare. A second input on
   *  purpose: `coverByPerson` is a switch, and stays absent where every price is one quote. */
  readonly byFuture?: { readonly parts?: readonly PersonCoverInput[] }
  /** What B9 knows of the months before the birthday of someone who turns 65 in the plan's first year ({@link FirstYearCover}): each
   *  candidate's own stop settles whether they split that year. Absent ⇒ byte-identical. */
  readonly firstYearCover?: readonly FirstYearCover[]
  /** The working-year pay check (2026-10-21, KTD2): W, the household's yearly cost while anyone
   *  works. Y-INVARIANT; `buildCandidateParams` lands it on every candidate's rebuilt construct.
   *  Absent ⇒ every candidate is byte-identical to the run without it. */
  readonly workingYearCostReal?: number
  /** The employer's share of each person's `hsa` stream, per person per absolute sim-year (KTD6);
   *  truncated to [0, Y) per candidate like the streams it is a share of. Rides only with W. */
  readonly employerHsaByPerson?: readonly (readonly number[])[]
  /** Each worker's health premiums taken from pay before tax, per person per absolute sim-year; cut per candidate where the
   *  main job ends, or where its cover ends if that is sooner. Rides only with W. */
  readonly pretaxPremiumByPerson?: readonly (readonly number[])[]
  /** Build 2 (KTD2): the year-0 Left over a "saved" answer recorded, which intake writes here only while W is
   *  carried and fresh (R7). Y-INVARIANT; `buildCandidateParams` lands it beside W on every candidate's rebuilt
   *  construct (`AccumulationParams.workingYearLeftOverSavedReal`). Absent ⇒ every candidate is byte-identical
   *  to the run without it. */
  readonly workingYearLeftOverSavedReal?: number
  /** The health premiums the household entered apart inside W (`premiumsReal`), above $0: added back in the years between two
   *  stops where retirement spending started at the first and the later job's plan covers them both. Written only for a
   *  `laterStop` with `spendingStarts: 'first-stop'`. */
  readonly workingYearPremiumsReal?: number
  /** The one who keeps working after the tested stop (the separate-stops build's D1). Y-INVARIANT: the extra years and
   *  the later pay are the household's own answer, laid on top of every tested Y, never a second thing to search.
   *  Absent ⇒ every candidate is byte-identical to the run without it. */
  readonly laterStop?: LaterStop
  /** How many months of the year they stop each person works, by person: 1 to 11, or 0 for a stop on January 1
   *  (`PersonInputs.stopYearMonths`). Y-INVARIANT: every tested stop is the same month of its own year. Rides only with W.
   *  Absent ⇒ every candidate is byte-identical to the run without it. */
  readonly stopYearMonthsByPerson?: readonly number[]
  /** The first stop they typed, in years from the plan's first (`src/intake/laterStop.ts`). The sweep tries every year as
   *  before, for the bars of "Odds by stop year"; the answer is then read at this year, and no date is looked for. It also
   *  moves the answer's key when both stops move by one year, which changes nothing else on it. Absent: no stop is typed. */
  readonly typedFirstStop?: number
  /** Who typed an age they reached before the plan's first year, where anyone did: in the candidate of year 0 their COBRA months
   *  began some time ago ({@link HealthStreamPerson.coverEndedBefore}). Absent ⇒ byte-identical. */
  readonly stopsPassed?: readonly number[]
}

/** Why a later stop cannot be built on these people, or null when it can. Every clause is a misuse the intake never
 *  writes. */
export function laterStopRefusal(later: LaterStop, people: readonly PersonInputs[]): string | null {
  const person = people[later.personIndex]
  if (person === undefined || person.retirementAge <= person.currentAge) return 'the one who keeps working must be working today'
  if (!Number.isInteger(later.years) || later.years < 1) return `the extra years must be a whole number of 1 or more (got ${later.years})`
  if (later.payReal !== undefined && !(Number.isFinite(later.payReal) && later.payReal > 0)) return `a smaller job pays above $0 (got ${later.payReal})`
  return null
}

/** Sweep options: the compute tier + the cooperative-cancellation gate (awaited between
 *  candidate runs; default always-continue). */
export interface DateSweepOptions {
  readonly tier: DateSearchTier
  readonly shouldContinue?: () => Promise<boolean>
}

/** Where a job, or the cover it gives, ends: the sim year, and how many months of it still ran, 1 to 11. No months: January 1. */
interface JobEnd {
  readonly year: number
  readonly months?: number
}

/** One yearly stream cut where its job ends: every whole year before, and that year's own months of its figure. */
const cutAt = (s: readonly number[], { year, months }: JobEnd): readonly number[] =>
  months === undefined ? s.slice(0, year) : s.slice(0, year + 1).map((x, t) => (t === year ? (x * months) / 12 : x))

/** Truncate one per-person contribution stream family to the working window `[0, Y)` —
 *  contributions stop at the tested date (R31), partway through its year where they work part of it. */
function truncateStreams(pc: PersonContributionStreams, end: JobEnd): PersonContributionStreams {
  const cut = (s: readonly number[] | undefined) => (s === undefined ? undefined : cutAt(s, end))
  const taxable = cut(pc.taxable)
  const pretax = cut(pc.pretax)
  const roth = cut(pc.roth)
  const hsa = cut(pc.hsa)
  const employerMatch = cut(pc.employerMatch)
  const pretaxNotDeducted = cut(pc.pretaxNotDeducted)
  return {
    ...(taxable ? { taxable } : {}),
    ...(pretax ? { pretax } : {}),
    ...(roth ? { roth } : {}),
    ...(hsa ? { hsa } : {}),
    ...(employerMatch ? { employerMatch } : {}),
    ...(pretaxNotDeducted ? { pretaxNotDeducted } : {}),
  }
}

/** A person's working-year income for Medicare, by year: the entered figure (today's pay plus investment income, so taking the
 *  pay out leaves the investment income), re-based on each later year's own pay. A change back to today's pay is the entered
 *  figure itself. */
function medicareIncomeByYear(figure: number, person: PersonInputs | undefined): PayByYear {
  if (person === undefined) return figure
  const today = person.earnedIncomeReal
  const pay = payByYearOf(person)
  if (typeof pay === 'number') return figure
  if (!('changes' in pay)) return { before: figure, from: pay.from, after: figure - today + pay.after }
  return { first: figure, changes: pay.changes.map((c) => ({ from: c.from, pay: c.pay === today ? figure : figure - today + c.pay })) }
}

/** Person `p`'s changes of pay in a run whose main job ends at `end`: the later ones never pay, so they go, and a stop
 *  before them all builds the run a plan with none does. One dated in the year it ends pays that year's months. */
function withPayStepsUntil(p: PersonInputs, end: JobEnd): PersonInputs {
  if (p.paySteps === undefined) return p
  const { paySteps, ...rest } = p
  const reached = paySteps.filter((s) => s.fromAge < p.currentAge + end.year + (end.months === undefined ? 0 : 1))
  return reached.length === 0 ? rest : { ...rest, paySteps: reached }
}

/**
 * Build candidate `Y`'s parameters — the SINGLE owner of Y-dependent construction (§0/§3a).
 * "Set the tested date" is NOT one knob; from one `Y`, against the ORIGINAL entered params
 * (pure per candidate, never progressively mutated), it derives:
 *
 *   1. The PER-PERSON `retirementAge` overrides: each STILL-WORKING person (entered
 *      `retirementAge > currentAge`) gets `currentAge_i + Y`, so every working person's
 *      retire offset equals `Y` exactly — `(currentAge_i + Y) − currentAge_i = Y`, they
 *      coincide BY CONSTRUCTION regardless of differing ages (the engine has NO household
 *      age — §0). An ALREADY-RETIRED person (entered `retirementAge ≤ currentAge`; boundary
 *      equality counts as retired) keeps their entered age VERBATIM — never un-retired into
 *      phantom income (the bridge credits `earnedIncomeReal` for every `t < retire`).
 *      SS claim ages are held AS ENTERED (claim is not searched).
 *   2. The per-person contribution streams TRUNCATED to `[0, Y)` (contributions stop at the
 *      tested date, R31) — and the accumulation construct is ALWAYS PRESENT on a candidate
 *      (entered or empty): its presence keys the §7 working-year zero-withdrawal clamp (the
 *      date route's household lives on salary; a zero-valued-but-constructed run is
 *      deliberately NOT byte-identical to construct-absent — §1; `Y = 0` has no working
 *      years, so presence is inert there and the empty-window golden holds).
 *   3. The healthcare streams (§3b — `healthcareStreams.ts`, window-gated per `Y`, values
 *      never time-shifted), the per-person Medicare onset (`max(65 − currentAge_i, Y)` for
 *      the still-working), and the working-year IRMAA-MAGI override. `healthcareEnabled` is
 *      forced TRUE — a silently healthcare-blind date is never an open path (D1's decided
 *      posture; the validateParams date-route coverage rule enforces the streams' presence
 *      where they are answer-bearing). The IRMAA seed passes through Y-INVARIANT (pre-sim
 *      actual returns no candidate can move).
 *   4. `paths` = the tier's pinned count (the entered headline count is replaced).
 *
 * WITH A LATER STOP (`input.laterStop`, the separate-stops build): `Y` is the FIRST stop, the year the main jobs end. The one
 * who keeps working gets `Y + years`, at the smaller job's pay from `Y` where one is given, and everything above follows each
 * person's own stop: deposits (D4), the health window and Medicare's start. Both of those follow the cover (D5): they open at
 * the LAST stop where the later job's plan covers them both, and at `Y` where it does not, so the years between buy
 * marketplace cover beside their pay (U6). The years between stay §7 working years, priced on W (D2), or on
 * retirement spending where it starts at the first stop (`retirementSpending`).
 *
 * WITH MONTHS IN THE STOP YEAR (`input.stopYearMonthsByPerson`): each stop is partway through its year. What is paid or put in
 * (pay, deposits, the match, pre-tax premiums, the changes of pay) runs to the stop's month, so its window is a year longer. What
 * starts at the stop (the budget's years, cover before 65, Medicare) keeps the stop year. So the two are kept apart below: a
 * pay gate left on the stop year reads gloomy, but a cost or cover gate moved with the pay reads rosy.
 *
 * Throws on STRUCTURAL misuse (no overlay / tax off) — `runDateSearch` pre-rejects both
 * with the calm input-failure grammar, so the throw guards only a direct caller.
 */
export function buildCandidateParams(
  input: DateSearchInput,
  offsetYears: number,
  paths: number,
): SimulationParams {
  const { params } = input
  const overlay = params.overlay
  if (overlay === undefined || !overlay.taxEnabled) {
    throw new Error(
      '[dateSearch] buildCandidateParams requires the tax overlay (taxEnabled) — the date is never computed tax-blind (runDateSearch rejects this calmly up front)',
    )
  }
  if (!Number.isInteger(offsetYears) || offsetYears < 0) {
    throw new Error(`[dateSearch] offsetYears must be a non-negative integer (got ${offsetYears})`)
  }
  // Symmetric with the Y guard (a structural-misuse throw for direct callers): a bad `paths`
  // here would land on the candidate and only surface as a downstream validateParams rejection
  // misattributed to the candidate — or, for a caller that skips re-validation and hand-feeds
  // decideTrack, as a silently mis-sized SE (an optimistic crown). runDateSearch always injects
  // the tier's pinned count, so this bites only the direct caller it names.
  if (!Number.isInteger(paths) || paths <= 0) {
    throw new Error(`[dateSearch] paths must be a positive integer (got ${paths})`)
  }

  const later = input.laterStop
  if (later !== undefined) {
    const refusal = laterStopRefusal(later, params.people)
    if (refusal !== null) throw new Error(`[dateSearch] laterStop: ${refusal}`)
  }
  // The one who keeps working stops `years` after the tested Y (D1); everyone else who works stops at Y.
  const stopOf = (i: number): number => (later !== undefined && i === later.personIndex ? offsetYears + later.years : offsetYears)
  const typedMonths = input.stopYearMonthsByPerson
  if (typedMonths !== undefined && typedMonths.length !== params.people.length) {
    throw new Error(`[dateSearch] stopYearMonthsByPerson has ${typedMonths.length} entries for ${params.people.length} people`)
  }
  const monthsOf = (i: number): number | undefined => {
    const months = typedMonths?.[i] ?? 0
    return months !== 0 && params.people[i]!.retirementAge > params.people[i]!.currentAge ? months : undefined
  }
  const endOf = (year: number, months: number | undefined): JobEnd => (months === undefined ? { year } : { year, months })
  // The first stop's own months: a smaller job starts, and a later job without cover for both ends theirs, when the other stops.
  const firstStopMonths = later === undefined ? undefined : params.people.map((_, i) => (i === later.personIndex ? undefined : monthsOf(i))).find((m) => m !== undefined)
  // The main job's end: deposits, the match and the changes of pay end with it where a smaller one follows (D4), and run on
  // where the same job does.
  const depositsEnd = (i: number): JobEnd =>
    later?.payReal !== undefined && i === later.personIndex ? endOf(offsetYears, firstStopMonths) : endOf(stopOf(i), monthsOf(i))

  // (1) Per-person retirement overrides — still-working → currentAge + their stop; retired verbatim.
  const people = params.people.map((p, i) =>
    p.retirementAge > p.currentAge
      ? {
          ...withPayStepsUntil(p, depositsEnd(i)),
          retirementAge: p.currentAge + stopOf(i),
          ...(monthsOf(i) !== undefined ? { stopYearMonths: monthsOf(i)! } : {}),
          ...(later?.payReal !== undefined && i === later.personIndex
            ? { laterPay: { fromAge: p.currentAge + offsetYears, payReal: later.payReal, ...(firstStopMonths !== undefined ? { mainJobMonths: firstStopMonths } : {}) } }
            : {}),
        }
      : p,
  )
  // Cover at work ends with the job, but for a later job whose plan does not cover them both: theirs ends at Y (D5).
  const coverEndsAt = (i: number): JobEnd =>
    later !== undefined && !later.coversBoth && i === later.personIndex ? endOf(offsetYears, firstStopMonths) : endOf(stopYearOf(people[i]!), monthsOf(i))

  // (3) The per-candidate healthcare streams + onset + override (window-gate, never reshape).
  const figures = input.workingYearIrmaaMagiByPerson
  const entered: EnteredHealthSchedules = {
    ...(overlay.enrolledPremium ? { enrolledPremium: overlay.enrolledPremium } : {}),
    ...(overlay.slcsp ? { slcsp: overlay.slcsp } : {}),
    ...(overlay.oopMedical ? { oopMedical: overlay.oopMedical } : {}),
    ...(input.coverByPerson !== undefined ? { coverByPerson: input.coverByPerson } : {}),
    ...(input.firstYearCover !== undefined ? { firstYearCover: input.firstYearCover } : {}),
    ...(figures ? { workingYearIrmaaMagiByPerson: figures.map((f, i) => medicareIncomeByYear(f, people[i])) } : {}),
  }
  // Work runs to the first year with no pay (Medicare's income); cover ends in the stop year, so its price starts there.
  const healthPeople = people.map((p, i) => {
    const cover = coverEndsAt(i)
    return { currentAge: p.currentAge, retireOffset: firstYearWithNoPay(p), coverOffset: cover.year, ...(cover.months !== undefined ? { coverMonths: cover.months } : {}), ...(cover.year === 0 && input.stopsPassed?.includes(i) === true ? { coverEndedBefore: true as const } : {}) }
  })
  const streams = buildHealthcareStreams(healthPeople, entered)

  // (2) Contributions truncated to [0, Y); the construct ALWAYS present (the §7 clamp key).
  const enteredContributions = overlay.accumulation?.contributionsByPerson
  const contributionsByPerson = people.map((_, i) => truncateStreams(enteredContributions?.[i] ?? {}, depositsEnd(i)))

  // The transform AUTHORITATIVELY owns every Y-dependent overlay field: the gated streams,
  // the onset, and the override replace any entered values (the entered schedules are the
  // age-anchored INPUTS the builder gates — they never reach the engine ungated).
  //
  // R40 · KTD-8a — `income` is DELIBERATELY NOT destructured out: it is Y-INVARIANT (a pension is
  // received the same in real terms whatever date the household stops working), so it flows through
  // `...overlayBase` UN-truncated, compiled ONCE in `buildOverlay`/`buildParams`, never per candidate.
  // (Truncating it the way contributions are truncated would zero a retiree's pension over [0, Y),
  // un-modeling income they actually receive — the calm-but-wrong direction. The income-invariance
  // CRN test pins that two candidates differing only in Y carry the identical income vectors.)
  //
  // `medicareExtrasMonthly` (the ask-for-Medicare-extras unit) is likewise DELIBERATELY NOT
  // destructured out: the per-person premium dollar is Y-INVARIANT (what a person pays for
  // Part D/Medigap does not depend on the candidate stop date) — WHICH YEARS it charges is
  // decided engine-side by the per-candidate `medicareOnsetSimYear` ∩ living set. Stripping it
  // here would silently $0 every date candidate's extras — the forbidden shape (b), the
  // cardinal optimistic sin.
  const {
    enrolledPremium: _e,
    slcsp: _s,
    preMedicareCover: _c,
    oopMedical: _o,
    medicareOnsetSimYear: _m,
    medicareMidFirstYear: _f,
    irmaaMagiOverride: _w,
    accumulation: _a,
    coverByFuture: _b,
    ...overlayBase
  } = overlay
  // The working-year investment income (the working-year tax floor, KTD11) rides the construct
  // UN-truncated: it is a per-person annual figure, and the engine reads it only in a clamped year
  // (a member working at t), so the candidate's own window decides which years carry it.
  const investment = input.workingYearInvestmentByPerson
  // The working-year pay check (KTD2): W rides the construct as entered (Y-invariant, read only in a
  // clamped year); the employer-HSA stream is a share of the `hsa` streams, so it is cut to [0, Y)
  // exactly as they are. The input's per-person alignment is kept as given — validateParams refuses a
  // misaligned vector rather than this transform silently re-indexing it.
  const workingYearCost = input.workingYearCostReal
  const employerHsa = input.employerHsaByPerson?.map((s, i) => cutAt(s, depositsEnd(i)))
  // A later job that is the same one goes on taking the premium, but only while its plan does: where it covers nobody else
  // from `Y`, both of them buy marketplace cover, and that premium is never pre-tax (26 U.S.C. §125(f)(3)).
  const premiumsEnd = (i: number): JobEnd => {
    const [job, cover] = [depositsEnd(i), coverEndsAt(i)]
    const first = cover.year < job.year || (cover.year === job.year && (cover.months ?? 0) < (job.months ?? 0)) ? cover : job
    return first.year < 0 ? { year: 0 } : first
  }
  const pretaxPremium = input.pretaxPremiumByPerson?.map((s, i) => cutAt(s, premiumsEnd(i)))
  // Build 2 (KTD2): the saved left over rides the construct as entered, beside W (Y-invariant; the engine reads
  // it only in a clamped year, so the candidate's own window decides which years it can credit — none at Y = 0).
  const savedLeftOver = input.workingYearLeftOverSavedReal
  const candidateOverlay: OverlayParams = {
    ...overlayBase,
    healthcareEnabled: true,
    accumulation: {
      contributionsByPerson,
      ...(investment ? { workingYearInvestmentByPerson: investment } : {}),
      ...(input.stoppedInvestmentByPerson !== undefined ? { stoppedInvestmentByPerson: input.stoppedInvestmentByPerson } : {}),
      ...(workingYearCost !== undefined ? { workingYearCostReal: workingYearCost } : {}),
      ...(employerHsa ? { employerHsaByPerson: employerHsa } : {}),
      ...(pretaxPremium ? { pretaxPremiumByPerson: pretaxPremium } : {}),
      ...(savedLeftOver !== undefined ? { workingYearLeftOverSavedReal: savedLeftOver } : {}),
      // Retirement spending from the tested first stop. Where the later job covers them both, its premiums still come out
      // of pay; where it does not, marketplace cover or Medicare is charged from the first stop, so they are not added.
      ...(later?.spendingStarts === 'first-stop' && workingYearCost !== undefined
        ? {
            retirementSpending: {
              fromYear: offsetYears,
              ...(firstStopMonths !== undefined ? { monthsBefore: firstStopMonths } : {}),
              ...(later.coversBoth && (input.workingYearPremiumsReal ?? 0) > 0 ? { premiumsReal: input.workingYearPremiumsReal } : {}),
            },
          }
        : {}),
    },
    medicareOnsetSimYear: streams.medicareOnsetSimYear,
    ...(streams.medicareMidFirstYear ? { medicareMidFirstYear: streams.medicareMidFirstYear } : {}),
    ...(streams.enrolledPremium ? { enrolledPremium: streams.enrolledPremium } : {}),
    ...(streams.slcsp ? { slcsp: streams.slcsp } : {}),
    ...(streams.preMedicareCover ? { preMedicareCover: streams.preMedicareCover } : {}),
    ...(streams.oopMedical ? { oopMedical: streams.oopMedical } : {}),
    ...(streams.irmaaMagiOverride ? { irmaaMagiOverride: streams.irmaaMagiOverride } : {}),
    ...(input.byFuture !== undefined
      ? {
          coverByFuture: {
            people: healthPeople,
            entered: {
              ...(entered.oopMedical ? { oopMedical: entered.oopMedical } : {}),
              ...(entered.workingYearIrmaaMagiByPerson ? { workingYearIrmaaMagiByPerson: entered.workingYearIrmaaMagiByPerson } : {}),
            },
            ...(input.byFuture.parts !== undefined ? { parts: input.byFuture.parts } : {}),
            splitByPerson: input.coverByPerson !== undefined,
            coverEndsAhead: true,
          },
        }
      : {}),
  }

  return { ...params, people, paths, overlay: candidateOverlay }
}

/** The working-year tax floor's exposure read (U5): `'priced'` ⇔ some run the household's date
 *  search sweeps can reach a §7-clamped year the floor prices differently; `'unpriced'` is a PROOF
 *  that none can (every swept candidate is byte-identical with or without the floor). */
export type WorkingYearTaxReach = 'priced' | 'unpriced'

/**
 * Can the working-year tax floor (2026-10-20 — `docs/plans/features/working-year-tax-floor-build-spec.md`
 * U5, KTD8) move THIS household's date-route recompute? — the engine-pricing ledger's row-level
 * `reach: 'working-years'` read (`ENGINE_PRICING_LEDGER` v12, through `intakeMap.workingYearTaxForRun`
 * → `stalenessExposure.ts`), written ONCE here beside the transform that builds every candidate it
 * reads (insight 020: one predicate, every consumer).
 *
 * THE WALK, never a re-derivation (insight 081): every candidate `buildCandidateParams(input, Y, 1)`
 * for Y = 0..{@link DATE_OFFSET_WINDOW_TOP} (the path count is inert — no draw is read), and on each
 * the engine's OWN per-year cash seam (`cashTermsForYear` over `personOffsetsFor` — the builder
 * `simulate` itself calls), so "clamped", B, I and SS are the producer's figures. The death timelines
 * walked: no death, and — under sampled longevity with a couple — EACH single death (person i dies at
 * every offset d in [0, maxHorizonYears), the other alive throughout). That puts a still-working
 * survivor's §202 benefit and an inherited pre-tax pool inside the clamp's domain (insight 027: the
 * predicate's domain is the clamp's, never the no-death subset of it). A second death leaves no living
 * worker, so no clamped year is missed. A single-death year t < d IS the no-death year (a member is
 * alive iff t < their death offset), so each single-death timeline is walked from t = d.
 *
 * A clamped year reads `'priced'` when its outside income is non-zero (B > 0 OR I > 0 — at B = I = 0
 * the charge is today's T(P, ss) bit for bit; at B = 0 with I > 0 the ordinary and preferential
 * readings still sit on a non-zero base) AND the floor can move something in it — any of:
 *   - SS > 0 (own, spousal or the §202 survivor benefit): the returned taxable SS is now read on the
 *     provisional that carries the pay (KTD6), so it lifts the year's IRMAA-MAGI, billed two years on —
 *     the measured `dateborder` / `datesplit` / `datemixed` channel, where T(0, ss) is $0 and no tax draw
 *     is made at all. At a large benefit T(0, ss) > 0 is also a tax the portfolio funds, and that
 *     funding draw is priced on top of the pay;
 *   - a requested conversion in the year (`conversionRequested(overlay.conversions[t])`: an amount above $0, or any line
 *     target — gap 6's line plan reads as converting, the over-read);
 *   - a LIVING holder at or past `rmdStartAgeForBirthYear` (on the overlay's own derived birth year,
 *     `startCalendarYear − currentAge`) with pre-tax dollars — entered, contributed (deferral or
 *     match), or inherited from a member dead by t (the spousal rollover); on the aggregate pool (no
 *     per-person split) the holder is the first living member and any household pre-tax counts;
 *   - a LIVING member Medicare-enrolled at t (t ≥ that candidate's `medicareOnsetSimYear[i]`; the
 *     biological-65 default where absent) under `healthcareEnabled` — the premium draw;
 *   - an inherited IRA's ledger (the Act 5 plan's U12) in any row up to its law's last year that it has not left
 *     (its heir dead, left to someone else): the row books, paces or tops up from it, each ordinary income. A row
 *     that books and paces nothing still reads it — the top-up is the gross's, never known here (the over-read);
 *   - a home sale dated in the year (gap 5's U9): its taxed slice is a long-term gain in the year's federal and state
 *     charges and both MAGIs, on any living member's path; a slice the exclusion covers whole still reads it (the
 *     over-read).
 * Otherwise the year's portfolio income P is 0, the charge is T(0, ss) — today's figure — and nothing
 * moves. There are NO standalone age, pension or I triggers: with P = 0 and SS = 0, B and I change nothing.
 * The premium before Medicare is a channel this walk does not read. A candidate charges it in a clamped year where a later job
 * covers nobody (the separate-stops build's U6), or where the one who stopped has cover of their own (`coverByPerson`, 2026-12-24).
 * No plan of either kind can carry a stamp from before v12, the row this read was built for, so no line goes missing. Row v37
 * (Medicare's surcharge income) reads it too, and needs no portfolio channel: every date plan the app runs carries what a working
 * year costs, so it reads `'priced'` wherever someone works.
 *
 * DIRECTION OF THE RESIDUAL: `'priced'` may over-read (a conversion clamped to an empty pre-tax pool,
 * a premium the HSA pays, a candidate the sweep later rejects) — an over-present "worth a look" line,
 * the side the staleness module may err on. `'unpriced'` never under-reads: it is exactly the
 * complement of every channel the clamped year's portfolio income can come from.
 *
 * A RUN CARRYING W (the working-year pay check, `docs/plans/features/working-year-pay-check-build-spec.md`
 * KTD15) is not walked: it reads `'priced'` iff some person's retire offset is above 0, before the first
 * per-year read, and `'unpriced'` otherwise (no one works, so no year is clamped and nothing the floor or
 * the check prices exists). It may over-read the same way — a working year whose pay covers W, whose
 * portfolio income is nothing — and never under-reads: every W-present run with a worker has a clamped
 * year 0. A W-absent run walks bit-identically to the pre-check walk.
 *
 * No tax overlay ⇒ `'unpriced'` (no candidate is ever built — `runDateSearch` rejects calmly — and no
 * year is taxed). PURE, draw-free; cost ≈ 11 candidates × (1 + 2·H) timelines × H years of cash terms.
 *
 * ⚑ THE YEARLY YIELD (ledger v15, 2026-12-02, the yearly yield build's U4) IS A PORTFOLIO CHANNEL THIS WALK DOES NOT READ.
 * Since v15 a clamped year whose taxable money is above $0 carries portfolio income P (the account's interest and
 * dividends), priced on top of B and I like any other P, so "`'unpriced'` never under-reads" above holds for the floor's
 * reach as v12 scoped it, not for every working-year move. The walk is NOT re-keyed on the yield (the plan's non-goal):
 * v15 carries no reach qualifier, so every household the yield reaches is told through v15 itself, and v12's reach read
 * stays exactly what it was.
 */
export function workingYearTaxReach(input: DateSearchInput): WorkingYearTaxReach {
  const overlay = input.params.overlay
  if (overlay === undefined || !overlay.taxEnabled) return 'unpriced'
  for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) {
    if (workingYearTaxReachOfRun(buildCandidateParams(input, y, 1)) === 'priced') return 'priced'
  }
  return 'unpriced'
}

/**
 * {@link workingYearTaxReach}'s per-run walk over ONE built params object — exported so the SPINE
 * route's exposure read walks its own built params through the same code (`intakeMap.workingYearTaxForRun`)
 * rather than asserting "no worker ⇒ unpriced" from the route: a run with no accumulation construct
 * never clamps, and this reads exactly that from the producer's cash terms.
 */
export function workingYearTaxReachOfRun(params: SimulationParams): WorkingYearTaxReach {
  const overlay = params.overlay
  // The floor's stream is built only under the construct with tax on (`simulate`, KTD5).
  if (overlay === undefined || !overlay.taxEnabled || overlay.accumulation === undefined) return 'unpriced'
  const people = params.people
  const horizon = params.maxHorizonYears
  const { offsets, higherClaimOffset } = personOffsetsFor(people)
  // The pay check (KTD15): a run carrying W is read before any per-year cash term — its `cashTermsForYear`
  // would need a per-path earnings-test schedule this walk never builds. It reads `'priced'` iff someone
  // still works (a retire offset above 0 puts a clamped year at t = 0 on every timeline, and that year's
  // check and floor run whatever its numbers). The over-read is on the safe side (the residual below).
  if (overlay.accumulation.workingYearCostReal !== undefined) return offsets.some((o) => o.retire > 0) ? 'priced' : 'unpriced'
  const start = overlay.startCalendarYear
  // The overlay's OWN person ageing: `simulate` hands the overlay `birthYear = startCalendarYear −
  // currentAge`, so its age in sim-year t is `currentAge + t` (the RMD and biological-65 gates read it).
  const overlayBirthYears = people.map((p) => start - p.currentAge)
  const streams = overlay.accumulation.contributionsByPerson
  const positive = (s: readonly number[] | undefined): boolean => s !== undefined && s.some((x) => x > 0)
  const contributesPretax = (i: number): boolean => positive(streams[i]?.pretax) || positive(streams[i]?.employerMatch)
  const perPerson = overlay.pretaxByPerson
  const holdsPretax = (i: number): boolean => (perPerson?.[i] ?? 0) > 0 || contributesPretax(i)
  const householdHoldsPretax = overlay.buckets.pretax > 0 || people.some((_, i) => contributesPretax(i))
  const atRmdAge = (i: number, t: number): boolean => {
    const birthYear = overlayBirthYears[i]!
    return start + t - birthYear >= rmdStartAgeForBirthYear(birthYear)
  }
  const onset = overlay.medicareOnsetSimYear
  // U12: each inherited IRA's last row (its law's ten-year end, on the overlay's own heir birth year) and whether it
  // leaves the run at its heir's death. Absent with no inherited IRA: the channel below is never read.
  const inherited = overlay.inheritedIras?.map((l) => ({
    lastRow:
      inheritedLastYear({
        ownerBirthYear: l.ownerBirthYear,
        ...(l.ownerBornFirstHalf !== undefined ? { ownerBornFirstHalf: l.ownerBornFirstHalf } : {}),
        ownerDeathYear: l.ownerDeathYear,
        ...(l.ownerDiedBeforeApril1 !== undefined ? { ownerDiedBeforeApril1: l.ownerDiedBeforeApril1 } : {}),
        heirBirthYear: l.heirBirthYear ?? overlayBirthYears[l.heirIndex]!,
      }) - start,
    heir: l.heirIndex,
    leavesAtDeath: l.leftTo === 'someone-else',
  }))
  // Gap 5's U9 (KTD8): each home sale's sim year. Its taxed slice is a gain in that year's federal and state charges
  // and both MAGIs, so the year is reached whatever the slice (one the exclusion covers whole is the over-read). A gift
  // adds no taxable income and is not listed. Undefined with no one-time list: the channel below is never read.
  // A home sold when care begins has a year in each future: with someone working at the start it reads as reached.
  if (params.careHome?.homeSale !== undefined && offsets.some((o) => o.retire > 0)) return 'priced'
  const saleYears = overlay.oneTimeInflows?.flatMap((item) => (item.homeSale !== undefined ? [item.year - start] : []))

  /** Does clamped year t on this death timeline carry a portfolio income channel? */
  const portfolioIncomeIn = (t: number, deaths: readonly number[], ss: number): boolean => {
    if (ss > 0) return true
    // Gap 6's U2: a line target reads as converting (the over-read this walk may make; its search may size it to $0).
    if (conversionRequested(overlay.conversions?.[t])) return true
    if (saleYears !== undefined && saleYears.includes(t)) return true
    const alive = (i: number): boolean => t < (deaths[i] ?? 0)
    if (overlay.setWithdrawals?.pretaxByPerson.some((figures, i) => alive(i) && (figures[t] ?? 0) > 0) === true) return true
    if (inherited !== undefined && inherited.some((l) => t <= l.lastRow && !(l.leavesAtDeath && !alive(l.heir)))) return true
    if (overlay.rmdEnabled) {
      if (perPerson !== undefined) {
        for (let i = 0; i < people.length; i++) {
          if (!alive(i) || !atRmdAge(i, t)) continue
          if (holdsPretax(i)) return true
          // The spousal rollover: a member dead by t has already rolled their pool to the survivor.
          for (let j = 0; j < people.length; j++) if (j !== i && !alive(j) && holdsPretax(j)) return true
        }
      } else {
        // The aggregate pool rides the first living member (`resolveYear`'s `rmdOwner = living[0]`).
        let holder = -1
        for (let i = 0; i < people.length && holder < 0; i++) if (alive(i)) holder = i
        if (holder >= 0 && householdHoldsPretax && atRmdAge(holder, t)) return true
      }
    }
    if (overlay.healthcareEnabled === true) {
      for (let i = 0; i < people.length; i++) {
        if (!alive(i)) continue
        const o = onset?.[i]
        if (o !== undefined ? t >= o : people[i]!.currentAge + t >= 65) return true
      }
    }
    return false
  }

  /** Walk one death timeline from `from`, true at the first reached clamped year. */
  const reaches = (deaths: readonly number[], from: number): boolean => {
    for (let t = from; t < horizon; t++) {
      const cash = cashTermsForYear(t, params, offsets, deaths, higherClaimOffset)
      const outside = cash.workingYearOutside
      if (outside === undefined) continue
      if (outside.ordinaryBase <= 0 && outside.investmentIncome <= 0) continue
      if (portfolioIncomeIn(t, deaths, cash.ss)) return true
    }
    return false
  }

  const noDeath = people.map(() => horizon)
  if (reaches(noDeath, 0)) return 'priced'
  if (params.longevityMode === 'sampled' && people.length > 1) {
    for (let i = 0; i < people.length; i++) {
      for (let d = 0; d < horizon; d++) {
        if (reaches(people.map((_, j) => (j === i ? d : horizon)), d)) return 'priced'
      }
    }
  }
  return 'unpriced'
}

/** One candidate offset's raw sweep evidence (the decision rule derives the rest). */
export interface OffsetSurvival {
  readonly offsetYears: number
  readonly survivalFraction: number
}

/**
 * ONE offset's reading under the §3c rule: the survival fraction, its quantized one-sided lower confidence bound
 * (`p̂ − z·SE`, SE = √(p̂(1−p̂)/paths)), and whether that bound clears the bar. The one producer of a per-offset
 * reading: {@link decideTrack} maps every curve entry through it, and the workbench's what-if (U14) reads its own run
 * through it, so a what-if's odds and the committed curve's are one statistic. `paths` is the count the fraction was
 * sampled at (see decideTrack's coupling note).
 */
export function offsetReading(c: OffsetSurvival, paths: number): DateOffsetReading {
  const p = c.survivalFraction
  // Finiteness FIRST (insight 010): a NaN survival would sail through the ≥-bar compare
  // as a silent FAIL — a wrongly-pessimistic curve is still a wrong curve; fail loud.
  if (!Number.isFinite(p) || p < 0 || p > 1) {
    throw new Error(`[dateSearch] survivalFraction must be finite in [0, 1] (got ${p} at Y=${c.offsetYears})`)
  }
  const se = Math.sqrt((p * (1 - p)) / paths)
  const lower = Math.max(0, p - DATE_SEARCH_Z * se)
  const quantizedLowerBound = quantizeSurvival(lower)
  return {
    offsetYears: c.offsetYears,
    survivalFraction: p,
    quantizedLowerBound,
    clears: quantizedLowerBound >= BANDS.onTrack,
  }
}

/**
 * The survivor's reading at one stop year (the finish plan's step 6), off a run asked for it: {@link offsetReading} over the
 * futures that leave one of them on their own, the same statistic the year's own odds are. Undefined where the run
 * carries no survivor surface (one person, or no such future).
 */
export function survivorAtOffset(offsetYears: number, distribution: Distribution): DateSurvivor | undefined {
  const sc = distribution.survivorConditioned
  if (sc === undefined) return undefined
  const read = (survivalFraction: number): DateOffsetReading => offsetReading({ offsetYears, survivalFraction }, sc.survivorPhasePaths)
  return {
    offsetYears,
    futures: sc.survivorPhasePaths,
    lifestyle: read(sc.survivalFraction),
    ...(sc.floorSurvivalFraction !== undefined ? { floor: read(sc.floorSurvivalFraction) } : {}),
    incomeStepDownMonthlyReal: sc.incomeStepDownMonthlyReal,
    incomeBeforeStepMonthlyReal: sc.incomeBeforeStepMonthlyReal,
    incomeAfterStepMonthlyReal: sc.incomeAfterStepMonthlyReal,
    spendingBasis: sc.spendingBasis,
  }
}

/**
 * The §3c decision rule, pure and sweep-independent: derive each offset's quantized
 * one-sided lower confidence bound, crown the start of the LONGEST CLEARING SUFFIX (the
 * earliest offset that clears AND keeps clearing through the window top — it exists iff the
 * top offset clears), and classify into the three first-class outcomes. Every cleared
 * offset BELOW the candidate is by construction cleared-then-dipped (the candidate is the
 * earliest suffix start, so a failure separates them) — the non-monotone disclosure, the
 * ACA-cliff signature insight 013 predicts. Separated from the sweep so the rule is
 * testable on CONSTRUCTED curves (engineering a real MC fixture that dips at a chosen
 * offset would be the engine-as-oracle anti-pattern, DND/012).
 */
export function decideTrack(curve: readonly OffsetSurvival[], paths: number): DateTrackOutcome {
  if (curve.length === 0) throw new Error('[dateSearch] decideTrack requires a non-empty curve')
  // `paths` MUST be the path count every curve entry was actually sampled at (the SE at each
  // offset is √(p̂(1−p̂)/paths)): a caller passing fractions sampled at 2k with paths=16k gets a
  // too-narrow haircut — an optimistic crown. runDateSearch guarantees the coupling (one pinned
  // tier for both); a direct caller owns it. Single-sourced by contract, not carried per-entry
  // (the persisted OffsetSurvival shape stays minimal).
  if (!Number.isInteger(paths) || paths <= 0) {
    throw new Error(`[dateSearch] decideTrack paths must be a positive integer (got ${paths})`)
  }
  // THE DENSE-AXIS CONTRACT (v1): offsetYears === its array index, contiguous from 0. The rule's
  // entire honesty argument — "the earliest offset that clears AND KEEPS CLEARING through the
  // window top" — requires every intermediate offset to have been EVALUATED; on a gapped curve
  // an unevaluated dip between the crowned offset and the top (the exact ACA-cliff signature,
  // insight 013) would be skipped, crowning a falsely-EARLY date: the cardinal optimistic sin.
  // So a gapped/unsorted/re-based curve is rejected loudly, never "handled". This is also what
  // the only production producer emits (runDateSearch's dense 0..top sweep), and it makes any
  // index↔offset confusion in the suffix walk below HARMLESS by construction (the two are equal
  // — insight 015's mutation class closed by contract, not by detection). U9's two-track split
  // threads two spend figures through the SAME dense sweep, so the contract survives U9; revisit
  // only if the offset axis itself ever changes shape.
  curve.forEach((c, i) => {
    if (!Number.isInteger(c.offsetYears) || c.offsetYears !== i) {
      throw new Error(
        `[dateSearch] decideTrack requires a dense contiguous offset axis — offsetYears must equal its index (got ${c.offsetYears} at index ${i}); a gap would let an unevaluated dip crown a falsely-early date`,
      )
    }
  })
  const readings: DateOffsetReading[] = curve.map((c) => offsetReading(c, paths))

  // The candidate = the start of the longest clearing suffix (exists iff the top clears).
  const topIdx = readings.length - 1
  let candidateIdx: number | null = null
  if (readings[topIdx]?.clears === true) {
    let i = topIdx
    while (i >= 0 && readings[i]?.clears === true) i--
    candidateIdx = i + 1
  }

  // Cleared-then-dipped offsets: every clearing offset below the candidate (or ALL clearing
  // offsets when no candidate exists — each necessarily dipped before the failing top).
  const nonMonotoneOffsets = readings
    .filter((r, i) => r.clears && (candidateIdx === null || i < candidateIdx))
    .map((r) => r.offsetYears)

  if (candidateIdx === null) {
    return { kind: 'no-date-in-window', nonMonotoneOffsets, curve: readings }
  }
  const crowned = readings[candidateIdx]
  if (crowned === undefined) throw new Error('[dateSearch] internal: crowned reading missing') // unreachable
  const grade = {
    quantizedLowerBound: crowned.quantizedLowerBound,
    survivalFraction: crowned.survivalFraction,
    marginAboveBar: crowned.quantizedLowerBound - BANDS.onTrack,
  }
  const common = {
    offsetYears: crowned.offsetYears,
    grade,
    nonMonotoneOffsets,
    curve: readings,
  }
  // The window-FLOOR confirmed case (candidateIdx === 0) needs NO extra disclosure: the
  // keeps-holding evidence is MAXIMAL there (every later in-window offset was evaluated);
  // "work-optional AT today" is one-sided by design (negative offsets are never evaluated).
  return candidateIdx === topIdx
    ? { kind: 'window-edge-unconfirmed', ...common }
    : { kind: 'confirmed-date', ...common }
}

/**
 * A track where they typed their own stop: the same curve, read at that stop. `depletionYears` are this track's own, from
 * the run at that stop. {@link decideTrack} maps the curve, so its guards hold here too; the date it would name is dropped.
 */
export function typedTrack(
  curve: readonly OffsetSurvival[],
  paths: number,
  typedFirstStop: number,
  depletionYears: readonly number[],
): Extract<DateTrackOutcome, { kind: 'at-typed-stop' }> {
  const readings = decideTrack(curve, paths).curve
  const atStop = readings[typedFirstStop]
  if (atStop === undefined) throw new Error(`[dateSearch] the typed stop (Y=${typedFirstStop}) is not a year the sweep tried`)
  return { kind: 'at-typed-stop', atStop, outcomeState: outcomeStateAt(atStop.quantizedLowerBound, depletionYears), curve: readings }
}

/**
 * Run the date-search: validate EVERY candidate up front (all-or-nothing — §3), then sweep
 * `Y = 0..top` on ONE seed at the tier's pinned paths, awaiting the cooperative-cancellation
 * gate between candidate runs, and crown per the §3c rule.
 *
 * THE ALL-OR-NOTHING REJECTION POLICY: `validateParams` is cheap and draw-free, so every
 * candidate's params are validated BEFORE any pinned-path run is dispatched. ANY candidate
 * rejection ⇒ the run-level input-failure variant naming the offending candidate + reason —
 * NEVER drop-and-continue (an unevaluated offset voids the "earliest" claim and silently
 * narrows the answer-bearing window; the seed requirement is genuinely candidate-dependent,
 * so dropping the rejecting candidates would crown a false "confirmed earliest" from the
 * survivors). This routes to D1's input-incomplete placeholder for free (a validateParams
 * rejection IS input failure) and applies identically to both tiers.
 *
 * TRACKS (as built, P3·U9): a budget-carrying input sweeps BOTH tracks in the same
 * ~(window+1) sims — LIFESTYLE reads the full-spend curve, FLOOR reads the floor curve (the
 * decide step below). The degenerate single-total-spend budget keeps ONE aliased track
 * object, so both dates coincide (R27; rendered as one) and every pre-U9 run stays
 * byte-identical — test-pinned. The behavioral mixed cases are U9's tests (insight 014).
 *
 * THE RULE'S CURVE (map gap 9; the reacting-spending plan's R12, KTD6, KTD7, KTD10): an input carrying a spending rule
 * keeps it on every candidate, so each candidate's one call also yields the rule pass's survival and, reduced by the one
 * reducing function, its own four facts. The rule's date is that curve through the SAME `decideTrack`, published as
 * `rule` beside the two tracks; an unread candidate voids only it. Neither track, the band nor anything a caller ranks
 * reads it, and the band re-run carries no rule.
 *
 * A TYPED STOP (`input.typedFirstStop`): the sweep is the same, then every track is read at that stop ({@link typedTrack})
 * and the band is drawn there on the full budget, however low the odds. No date is named anywhere on the answer.
 */
export async function runDateSearch(
  input: DateSearchInput,
  seed: number,
  opts: DateSweepOptions,
): Promise<DateSearchOutcome> {
  const { params } = input
  const paths = DATE_SEARCH_PATHS[opts.tier]
  // The seed is PERSISTED on the 'dates' outcome with a bit-identical-reproduction contract
  // (model.ts — a reopened plan re-runs the identical headline), and a non-finite seed would
  // JSON-null on the U4 write (DND/009) while the engine silently ran on `seed|0 = 0` — the
  // persisted record would not even match what produced the result. Reject it as the defined
  // input failure (NaN-first, insight 010). The headline route's RNG-seed posture is tracked
  // separately (TODO) — this guards the NEW persisted surface C3 introduces.
  if (!Number.isInteger(seed)) {
    return { kind: 'input-failure', reason: `seed must be a finite integer (got ${seed})` }
  }
  if (params.people.length === 0) {
    return { kind: 'input-failure', reason: 'no people — the household is empty' }
  }
  // §0 — the all-retired household NEVER enters the sweep (the engine-layer mirror of D2's
  // route predicate, never caller-routing alone): the offset axis is undefined when no
  // work-stop exists to search. NEVER a `Y = 0` "work-optional today" crown (that would
  // conflate already-retired with work-optional-confirmed — an off-track retiree is
  // neither), never a candidate run. The boundary equality (retirementAge === currentAge)
  // counts as retired. Correctness, not just UX: a Y > 0 candidate would zero a retiree's
  // REAL ACA premium stream in [0, Y), un-pricing healthcare they actually pay.
  if (params.people.every((p) => p.retirementAge <= p.currentAge)) {
    return {
      kind: 'input-failure',
      reason:
        'every household member is already retired — the date-offset axis is undefined (the already-retired route is the spine-first confidence statement, §0)',
    }
  }
  if (params.overlay === undefined || !params.overlay.taxEnabled) {
    return {
      kind: 'input-failure',
      reason:
        'the date search requires the tax overlay (taxEnabled) — a tax-blind date is the superseded single-figure on-ramp, never silently computed',
    }
  }
  // The window top is the keeps-holding evidence anchor: a horizon at or below it would
  // grade the top candidates on an EMPTY retirement window (survival ≈ 1 by construction —
  // a structurally false clearing), so reject the degenerate geometry loudly.
  //
  // DISCLOSED SHALLOW-WINDOW RESIDUAL (C3 boundary review, 4 lenses converged): the guard's
  // principled core is NON-EMPTINESS — at maxHorizonYears == windowTop + 1 the Y = top
  // candidate still grades on a single retirement year (survival structurally near 1, the
  // optimistic direction), and the effect decays continuously as the horizon grows. No
  // principled minimum exists to pin here (any MIN_RETIREMENT_GRADING_YEARS would be vibed,
  // not derived — the §3c constants are pinned-or-nothing), and a real household's horizon is
  // longevity-derived (30–50yr), so the shallow geometry is reachable only by pathological
  // input. Accepted + pinned by a boundary test; D1's input shaping owns any user-facing
  // floor above this engine minimum.
  // A later stop pushes the top candidate's first retired year out by its own years, so the horizon must clear both.
  const lastStopYears = DATE_OFFSET_WINDOW_TOP + (input.laterStop?.years ?? 0)
  if (params.maxHorizonYears <= lastStopYears) {
    return {
      kind: 'input-failure',
      reason: `maxHorizonYears must exceed the ${lastStopYears}-year window top (a top candidate needs retirement years to grade honestly)`,
    }
  }

  const typedStop = input.typedFirstStop
  if (typedStop !== undefined && !(Number.isInteger(typedStop) && typedStop >= 0 && typedStop <= DATE_OFFSET_WINDOW_TOP)) {
    return { kind: 'input-failure', reason: `the typed stop must be a whole year from 0 to ${DATE_OFFSET_WINDOW_TOP} (got ${typedStop})` }
  }

  // ALL-OR-NOTHING up-front validation (cheap, draw-free — zero pinned-path runs yet).
  const candidates: SimulationParams[] = []
  for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) {
    let candidate: SimulationParams
    try {
      candidate = buildCandidateParams(input, y, paths)
    } catch (e) {
      return {
        kind: 'input-failure',
        reason: `candidate Y=${y} could not be constructed: ${e instanceof Error ? e.message : String(e)}`,
      }
    }
    const invalid = validateParams(candidate)
    if (invalid !== null) {
      return { kind: 'input-failure', reason: `candidate Y=${y} rejected: ${invalid}` }
    }
    candidates.push(candidate)
  }

  // The sweep — every candidate on the SAME seed at the SAME pinned paths (CRN-uniform).
  // P3·U9: a budget-carrying input sweeps BOTH tracks in the same ~(window+1) sims — each
  // candidate simulate runs the floor pass internally and emits `distribution.floor`, so
  // the floor curve costs no extra candidate runs (only the per-candidate second pass).
  const hasBudget = input.params.budget !== undefined
  // Map gap 9 (R12; KTD6, KTD7, KTD10): a spending rule rides every candidate (`buildCandidateParams` spreads the params),
  // so each candidate's one call yields the rule pass's survival beside the entered one; the rule's curve and each
  // candidate's own facts are gathered here, and nothing below that decides the entered date reads them.
  const rule = input.params.spendingRule
  const ages = input.params.people.map((p) => p.currentAge)
  const curveRule: OffsetSurvival[] = []
  const factsRule: SpendingRuleFacts[] = []
  let ruleUnread: string | undefined
  const shouldContinue = opts.shouldContinue ?? (() => Promise.resolve(true))
  const curve: OffsetSurvival[] = []
  const curveFloor: OffsetSurvival[] = []
  const survivorByOffset: DateSurvivor[] = []
  // At the typed stop, when each track's futures run out: its outcome word needs them, and no other year keeps them.
  const runOutAtTyped: { full: readonly number[]; floor: readonly number[]; rule: readonly number[] } = { full: [], floor: [], rule: [] }
  for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) {
    // The cooperative-cancellation gate (§3 worker seam): a lock or a newer request means
    // no further candidate is dispatched and the in-flight result is discarded unrendered
    // (the worker-side implementation yields a real macrotask + compares the epoch here).
    if (!(await shouldContinue())) return { kind: 'cancelled' }
    const candidate = candidates[y]
    if (candidate === undefined) throw new Error('[dateSearch] internal: candidate missing') // unreachable
    // The survivor reading only counts what the run already worked out, so no field the date is decided on moves.
    const out = simulate(candidate, seed, { survivorConditioned: 'both-tracks' })
    if (out.indeterminate) {
      // Defensive: validateParams accepted this candidate above, so an indeterminate here
      // is a gate/engine disagreement — surface it through the same calm grammar.
      return { kind: 'input-failure', reason: `candidate Y=${y} rejected: ${out.reason}` }
    }
    if (out.infeasible) {
      // The typed per-candidate INFEASIBLE sentinel (M6): a path's overlay computation
      // failed mid-run on gate-valid input (a solver non-convergence / fail-loud backstop).
      // The all-or-nothing policy applies exactly as for a rejection — an unevaluated
      // offset voids the "earliest" claim, so the RUN fails with the named reason (never
      // drop-and-continue, never a generic calm-error that hides WHICH offset broke).
      return {
        kind: 'input-failure',
        reason: `candidate Y=${y} infeasible: ${out.reason} (path ${out.pathIndex})`,
      }
    }
    curve.push({ offsetYears: y, survivalFraction: out.distribution.survivalFraction })
    if (y === typedStop) runOutAtTyped.full = out.distribution.depletionYears
    const survivor = survivorAtOffset(y, out.distribution)
    if (survivor !== undefined) survivorByOffset.push(survivor)
    if (hasBudget) {
      const fl = out.distribution.floor
      if (fl === undefined) {
        // Internal inconsistency (the engine's floor emission is param-driven): a
        // budget-carrying candidate that emits no floor would silently collapse the
        // two-date answer back to one — fail loud, never alias-and-continue.
        throw new Error(`[dateSearch] internal: candidate Y=${y} carried a budget but emitted no floor track`)
      }
      curveFloor.push({ offsetYears: y, survivalFraction: fl.survivalFraction })
      if (y === typedStop) runOutAtTyped.floor = fl.depletionYears
    }
    if (rule !== undefined) {
      const reading = out.distribution.rule
      // The engine's rule reading is param-driven: a ruled candidate with none is a defect (the floor's own guard).
      if (reading === undefined) throw new Error(`[dateSearch] internal: candidate Y=${y} carried a spending rule but emitted no rule reading`)
      if ('unread' in reading) {
        // KTD6: an unread offset voids "earliest" on the rule's curve as an unevaluated one does on the entered curve. The
        // first reason is kept; the entered date stands, and the sweep goes on for it.
        ruleUnread ??= `candidate Y=${y}: ${reading.reason}`
      } else if (ruleUnread === undefined) {
        // KTD7: the candidate's OWN facts, from its own rule pass and its own entered run-out years. KTD6 in letter (U11
        // round 1, item E3): a throw from the reducer (a defect: its own guards) voids the rule's curve as an unread
        // offset does, with its message; the entered date stands.
        let facts: SpendingRuleFacts | undefined
        try {
          facts = reduceRuleFacts(reading, ages, out.distribution.depletionYears)
        } catch (e) {
          ruleUnread = `candidate Y=${y}: the rule’s facts could not be reduced: ${e instanceof Error ? e.message : String(e)}`
        }
        if (facts !== undefined) {
          curveRule.push({ offsetYears: y, survivalFraction: reading.survivalFraction })
          if (y === typedStop) runOutAtTyped.rule = reading.depletionYears
          factsRule.push(facts)
        }
      }
    }
  }

  // P3·U9 — the two tracks. LIFESTYLE reads the full-spend curve; FLOOR reads the
  // essentials-only curve when a budget rode the run — two INDEPENDENTLY-derived
  // outcomes through the SAME decideTrack rule/z/grid (insight 047: the split must
  // never alias, or a consumer mutating one corrupts the other). The un-itemized
  // degenerate keeps the single aliased track object — one curve, two coincident
  // tracks, byte-identical to every pre-U9 run (test-pinned).
  const decide = (c: readonly OffsetSurvival[], track: keyof typeof runOutAtTyped): DateTrackOutcome =>
    typedStop === undefined ? decideTrack(c, paths) : typedTrack(c, paths, typedStop, runOutAtTyped[track])
  const lifestyle = decide(curve, 'full')
  const floor = hasBudget ? decide(curveFloor, 'floor') : lifestyle

  // D2 band: the crowned candidate's per-year projection fan, emitted ONCE — only when a date
  // was crowned (a no-date track has no offset to project; that surface shows no band). The
  // dense-axis contract guarantees `candidates[offsetYears]` IS the crowned candidate, and CRN
  // makes this fan-ON re-run byte-identical to the fan-OFF sweep reading that crowned the date —
  // so the band observes the very distribution behind the date, never a second drifting picture.
  // The sweep ran every candidate fan-OFF (perf + wire payload); this single targeted re-run at
  // the crowned offset is the decided cost (2026-06-28), not fattening every candidate.
  //
  // P3·U9 (council 2026-07-02) ruled the band crowns off the FLOOR track. ⚑ OVERTURNED by the
  // council of 2026-07-30 (docs/council-log.md, its 2026-07-30 row) on field evidence Q3 could not have had:
  // Q3 justified the floor-crowned band on the grounds that a track-naming note would keep the
  // range and the hero claim from silently disagreeing. The note could not do that job (it named a
  // DATE, never a SPENDING LEVEL), and the U17 §S6 cold read caught the result as a calm-but-wrong
  // BLOCKER — the reader binds a rising median and an $8M plume to their FULL life while the
  // picture prices the ESSENTIALS one. The band now rides the track the HERO CLAIM names.
  //
  // ⚑ WHAT SURVIVES Q3 VERBATIM, AND IS THE ONLY THING STANDING BETWEEN THIS FLIP AND A NEW LIE:
  // ALL THREE band fields ride ONE track. Q3's reasoning about mixed pairings was exactly right;
  // only its choice of WHICH track was wrong. So the track is decided ONCE, here, published on the
  // band as `track`, and the fan/state/offset each read that one decision — never three sibling
  // conditionals (insight 056). The measured worst case for getting this wrong: keying the state to
  // the full track while the fan stays floor-keyed renders an `on-track` tag over a median that
  // flatlines to $0 (full-track terminal $0 vs floor-track $4,366,017 on the floor-dated /
  // lifestyle-no-date shape) — the honest tag vouching for a ruined picture, worse than the defect
  // this flip repairs.
  //
  // THE INVARIANT HOLDS ON BOTH ARMS, and it is a proof rather than an assertion: a crowned reading
  // satisfies `clears: quantizedLowerBound >= BANDS.onTrack` (`offsetReading`); `lower <= p` since
  // DATE_SEARCH_Z > 0 and se >= 0; `quantizeSurvival` is monotone non-decreasing; and the band's
  // state comes from `buildHeadline` reading the SAME statistic through the SAME quantizer against
  // the SAME `BANDS.onTrack` reference. So `outcomeState` stays in {on-track, over-funded} —
  // model.ts's `never a fail state` promise — whichever track crowned.
  //
  // FLOOR IS THE FALLBACK, NOT THE DEFAULT: a household whose full-lifestyle date never lands in
  // the window (`datemixed`) has no lifestyle band to draw, so the band stays floor-keyed and the
  // surface owes a first-class "no full-lifestyle date in this window" tell. A can't-fund-the-full-
  // lifestyle tier is still words, never a hidden red band. The degenerate (tracks coincide) is
  // unaffected — both arms name the same offset.
  const dated = (t: DateTrackOutcome): boolean =>
    t.kind === 'confirmed-date' || t.kind === 'window-edge-unconfirmed'
  // THE ONE DECISION. Everything below reads `bandTrack`; nothing re-derives it. A typed stop is drawn on the full budget,
  // whatever its odds: it is the plan they asked about.
  const bandTrack: 'floor' | 'lifestyle' | undefined = typedStop !== undefined || dated(lifestyle)
    ? 'lifestyle'
    : dated(floor)
      ? 'floor'
      : undefined
  const crownedOffset = typedStop !== undefined
    ? typedStop
    : bandTrack === 'lifestyle'
      ? (lifestyle as Extract<DateTrackOutcome, { offsetYears: number }>).offsetYears
      : bandTrack === 'floor'
        ? (floor as Extract<DateTrackOutcome, { offsetYears: number }>).offsetYears
        : undefined
  // The crowned candidate already simulated cleanly in the sweep (it produced the crowning
  // reading), and bandFan/summarize perturb no feasibility — so a clean fan-ON re-run is
  // guaranteed. Guard defensively (indeterminate, then infeasible — mirroring the sweep grammar):
  // an indeterminate/infeasible here would be an engine inconsistency, so leave the band absent
  // rather than crash the crowned date.
  let band: DateBand | undefined
  let atDate: DateReadings | undefined
  if (crownedOffset !== undefined && bandTrack !== undefined) {
    // Honor the cooperative-cancellation seam before the most expensive single op (one final-tier
    // run): a newer/locked request arriving after the last sweep candidate must preempt it, exactly
    // as the sweep loop gates every candidate (the module's "async ONLY for cancellation" contract).
    if (!(await shouldContinue())) return { kind: 'cancelled' }
    // On the plan as entered (map gap 9, KTD10): the band draws the entered date's own futures, so it runs no rule pass
    // (the entered pass is the same with or without one, so the band is the very distribution behind the date either way).
    const crownedParams = planAsEntered(candidates[crownedOffset]!)
    // ONE branch, read from the ONE decision. The fan observes the floor pass iff the band is
    // floor-keyed; anything else re-creates the mixed pairing Q3 correctly forbade.
    const crownedOut = simulate(crownedParams, seed, {
      bandFan: true,
      // The health readout watches the full-spending pass alone, so a floor-keyed band carries none.
      ...(hasBudget && bandTrack === 'floor' ? { bandFanTrack: 'floor' as const } : { healthReadout: true }),
    })
    if (!crownedOut.indeterminate && !crownedOut.infeasible) {
      const fan = crownedOut.distribution.bandFan
      if (fan !== undefined) {
        const summary = summarize(crownedOut, crownedParams, seed)
        // …and the state rides the SAME decision. `floorReading` is the essentials reading of this
        // run; `headline` is the full-spend one. Keying this to anything but `bandTrack` is the
        // $0-median-under-an-on-track-tag failure the header describes.
        const trackedState = lifestyle.kind === 'at-typed-stop'
          ? lifestyle.outcomeState
          : hasBudget && bandTrack === 'floor' && summary.floorReading !== undefined
            ? summary.floorReading.outcomeState
            : summary.headline.outcomeState
        band = { fan, outcomeState: trackedState, offsetYears: crownedOffset, track: bandTrack }
        const { depletionYears, floor: floorTrack, healthReadout, taxAware } = crownedOut.distribution
        atDate = {
          offsetYears: crownedOffset,
          track: bandTrack,
          depletionYears: hasBudget && bandTrack === 'floor' && floorTrack !== undefined ? floorTrack.depletionYears : depletionYears,
          ...(healthReadout !== undefined && taxAware !== undefined
            ? { health: { readout: healthReadout, lifetimeNetPremiumReal: taxAware.lifetimeNetPremiumReal, lifetimeMedicareCostReal: taxAware.lifetimeMedicareCostReal } }
            : {}),
        }
      }
    }
  }

  // Map gap 9 (R12, KTD7): the rule's date, the stop that clears the same bar on the rule's curve by the same rule, beside
  // the entered date and never feeding it. Present only when the params carried a rule.
  const ruleDate: DateRuleOutcome | undefined =
    rule === undefined
      ? undefined
      : ruleUnread !== undefined
        ? { kind: 'unread', style: rule.style, reason: ruleUnread }
        : { kind: 'read', style: rule.style, track: decide(curveRule, 'rule'), facts: factsRule }

  return {
    kind: 'dates',
    floor,
    lifestyle,
    tier: opts.tier,
    windowTopYears: DATE_OFFSET_WINDOW_TOP,
    seed,
    ...(band !== undefined ? { band } : {}),
    ...(atDate !== undefined ? { atDate } : {}),
    ...(survivorByOffset.length > 0 ? { survivorByOffset } : {}),
    ...(ruleDate !== undefined ? { rule: ruleDate } : {}),
  }
}
