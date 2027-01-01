/**
 * The Social Security earnings test (the working-year pay check — `docs/plans/features/
 * working-year-pay-check-build-spec.md`, R12–R15, KTD10, KTD11; U3): what a household is really
 * PAID in Social Security while someone works before full retirement age, and the months that
 * withholding is credited back later.
 *
 * PER PATH (one death timeline), for every sim year, it composes each living person's benefits by
 * RECORD — their own, the spousal excess on the higher earner's record, or, once a spouse has died,
 * the survivor year read from `survivorYearBenefit` (the one home of the §202 year; insight 081) —
 * then charges each working person's EXCESS EARNINGS against them, month by month:
 *  - Excess: $1 for every $2 of the year's wages (gross pay, less {@link EarningsTestPath.pretaxPremium}) above the lower exempt amount in a year wholly
 *    before the full-retirement-age (FRA) year; in that year, $1 for every $3 of the pre-FRA months'
 *    wages above the higher amount (42 U.S.C. §403(f)(3)), floored to the dollar. Wages only — never
 *    pensions, investment income or Social Security (§403(f)(5)).
 *  - An earner's excess is charged first against the FAMILY on their own record — their own benefit
 *    plus the spouse's spousal excess on it (§403(b)(1); 20 CFR 404.434(b)(1)) — over the EARNER's
 *    chargeable months, keyed on the earner's FRA and never the payee's (§403(f)(1)(B)): a spouse past
 *    FRA still loses months to a younger worker's excess, and earns no credit for them.
 *  - The month the excess runs out, the rest of that family's benefits is paid in proportion to each
 *    payee's benefit before the age, dual-entitlement and family-maximum reductions (404.439): the
 *    worker's PIA against the spouse's full spousal rate. Each share is capped at what that payee gets
 *    with no excess charged and floored to the dollar (404.304(f)). A share the cap trims is NOT re-paid
 *    to the other payee (gloomy until a primary says otherwise).
 *  - A beneficiary's own excess comes next, against only their own remaining benefits
 *    (404.434(b)(2)–(3); POMS RS 02501.095 B.4). A dead worker's earnings never withhold the widow(er)
 *    benefit (404.311(b); §403(b)(1)(B)). A survivor is tested on their own wages against the
 *    RETIREMENT FRA (§403(f)(9); POMS RS 02501.021 B.3).
 *  - Excess beyond the year's chargeable benefits is forgiven, never carried (POMS RS 02501.095 B.1).
 *  - Every month with a full or partial deduction is a CREDITING month for each benefit in the charged
 *    pool that month (POMS RS 00615.482 B.1–B.2 — the spouse's too, even when the partial month pays her
 *    share in full; on one person's two benefits, a deduction from her payment is a deduction from each,
 *    §403(b)(1)), and each benefit is later paid recomputed without those months (§402(q)(7)): the own
 *    and spousal benefits from the year after the PAYEE's FRA year; the widow(er) benefit at 62 and at
 *    survivor FRA (20 CFR 404.412(b)), counting only months before survivor FRA; the deceased's own
 *    months raise the RIB-LIM cap from the year after their actual or would-be FRA year (POMS
 *    RS 00615.320 B.2.c, RS 00615.598). Months withheld before the plan's first year are invisible.
 *
 * THE ANNUAL FRAME (KTD11). The engine pays a claim for every month of its claim year and holds no
 * birth month, so:
 *  - The attained age in sim year t is `currentAge + t` — the frame every Social Security gate this
 *    composes with uses (the claim, survivor eligibility at 60, the locked widow(er) start age); it is
 *    KTD10's calendar year − birth year under the model's documented `currentAge === startCalendarYear
 *    − birthYear` invariant. The calendar year picks only which printed exempt amounts a year reads
 *    (`workingYearsRowsByYear`), never an age or an FRA year.
 *  - The FRA year is the LAST calendar year the birth year's FRA can fall in (age 67 for every 1959+
 *    cohort). A year before it is tested at the lower amount. In it, the STOPGAP charges the most the
 *    year can hold back — the pre-FRA months of the latest birth month, `(FRA + 11) mod 12` (eleven for
 *    1960+, nine for 1959's 66y10m), of earnings above the higher amount at $1 for $3, against that many
 *    months — and credits none of them (gloomy; pinned so the filed birth-month ask sees it move).
 *  - In the FRA year, a benefit the engine PRICES AS BEGUN AT FRA — the payee's own claim made that
 *    year, or a widow(er) benefit that starts that year (both unreduced) — is not tested: the engine pays
 *    it from January, the rosy whole-year residual the plan discloses for a claim at FRA (KTD11, U9) and
 *    the birth-month ask closes. A benefit that began in an earlier year is tested. So is a spousal excess
 *    the other spouse's filing starts this year for a payee who claimed their own early: it is priced
 *    uncut, as begun at FRA, but that filing may come months before the payee's birthday, so the year holds
 *    the most it can. The hold is gloomy; the uncut price leans a little rosy, for good (the birth month
 *    closes both). A survivor's chargeable amount there is what she was entitled to before
 *    FRA: the larger of her own and her widow(er) benefit, of those that qualify.
 *  - Credits count only from years CERTAINLY before FRA (before the earliest calendar year the FRA
 *    can fall in — the same year for every 1960+ cohort), so a credit can never exceed the benefit's
 *    months early. A year that might hold FRA (1959's age-66 year, reachable only on a plan that
 *    starts before 2026) is withheld at the lower amount and credits nothing: gloomy.
 *  - The year of death is the last year alive, a full twelve months (§403(f)(3)).
 *
 * WITH A BIRTH MONTH IN (`birthMonth.ts`; the frame above stays, line for line, for whoever's month is blank):
 *  - FRA is one month. Only pay before it counts (§403(f)(3), (j)), so the FRA year is charged at its real months and
 *    credits them, and a January birthday has no test in that year.
 *  - Each piece is owed from its own first month, and the charge runs over the months OWED (20 CFR 404.434): a benefit begun
 *    at FRA has no month before it, and a December claim's one month is tested though its check comes the next year.
 *  - Cash is one check later. What is held for January to November leaves this year's checks and December's leaves next
 *    January's. Where someone works today and already collects, the year before the plan is charged the same way for its
 *    December alone, or typing a month would pay a January check the law held. It credits nothing (invisible, as above).
 *  - Someone left alone with their own month blank has each year counted as twelve whole months, so a spousal check held back
 *    last December comes off the first year alone after that year's own charge, and never more than the charge leaves: with
 *    December and k more months held, 11 - k checks come, never fewer than none.
 *  - While both live, a credit is owed from the FRA month and paid from the check after it, but not in a month that is itself
 *    held back. In a survivor year each recompute still starts the next January: gloomy, by under a year.
 *
 * PURE: a function of the path's inputs and the canonical constants; reads no clock, consumes no draw
 * (CRN-safe). A path the test never reaches returns the shared {@link NO_EARNINGS_TEST}; it allocates
 * no schedule arrays, but the scan that decides it does build its small per-path state. Fails loud on
 * a non-finite or out-of-range wage or benefit — never a silent $0 (burned/062).
 *
 * NO IMPORT CYCLE: `simulate.ts` imports this module (since A6, the pay check's check), and this module never
 * imports `simulate.ts` — the benefit-year pieces come from the `benefitYear.ts` leaf and the dollar cap from
 * `engineDomain.ts` (build 2's U2); `importCycles.test.ts` pins the engine cycle-free.
 */
import {
  earningsTestWithholdingRates,
  fraMonthsForBirthYear,
  spousalRate,
  workingYearsRowFor,
  workingYearsRowsByYear,
  type WorkingYearsRow,
} from '@engine/constants'
import { frameDollarsPer, type PriceShift } from '@engine/priceIndex'
import { adjustOwnBenefitAnnual, householdBenefits, type BenefitCredits } from '@engine/socialSecurityBenefit'
import { pretaxPremiumInYear, type PretaxPremiumTerms } from '@engine/pretaxPremium'
import { benefitPersonOf, bothAliveYearBenefit, monthsWorkedIn, payFigures, payInYear, payShareBefore, survivorYearBenefit, type PayByYear, type PersonOffsets, type SurvivorYearCredits } from '@engine/benefitYear'
import { firstMonthOwed, type ClaimStart } from '@engine/birthMonth'
import { ENGINE_MAX_DOLLAR } from '@engine/engineDomain'
import type { PersonInputs } from '@shared/model'

const MONTHS = 12
/** The widow(er) benefit's first recompute (20 CFR 404.412(b)): "the month of attainment of age 62". */
const WIDOW_FIRST_RECOMPUTE_AGE = 62

/** One path's inputs — what {@link cashTermsForYear}-style callers already hold per path. */
export interface EarningsTestPath {
  readonly people: readonly PersonInputs[]
  /** From `personOffsetsFor(people)` — the derived own benefit and spousal excess the run pays. */
  readonly offsets: readonly PersonOffsets[]
  /** This path's death offsets: person i is alive in sim year t iff t < deathOffsets[i]. */
  readonly deathOffsets: readonly number[]
  readonly higherClaimOffset: number
  /** Every sim year the caller will read: the schedule covers t < horizonYears, and
   *  {@link socialSecurityPaid} throws on a read past it. */
  readonly horizonYears: number
  /** The run's price frame (`priceIndex.ts`' header): the exempt amounts are printed for one year, and a plan built in a
   *  later year reads them in its own first year's dollars. REQUIRED, so typecheck lists every caller; `0` for a run with
   *  no calendar (no tax overlay) and for a plan built in or before the price path's anchor year. */
  readonly priceShift: PriceShift
  /** The calendar year of sim year 0: each year reads the exempt amounts printed for it. REQUIRED, so typecheck lists every
   *  caller; `undefined` only for a run with no calendar (no tax overlay), which reads the oldest printed row. */
  readonly startCalendarYear: number | undefined
  /** Health premiums taken from pay before tax: out of the wages the test counts (42 U.S.C. §§403(f)(5), 409(a)(4)(I)). Counting
   *  them holds back months the law pays, each one credited for life. REQUIRED, so typecheck lists every caller; `undefined` where nobody entered one. */
  readonly pretaxPremium: PretaxPremiumTerms | undefined
}

/** One person's crediting months on each benefit, over the whole path. */
export interface CreditMonths {
  readonly own: number
  readonly spousal: number
  /** On the widow(er) benefit, before survivor FRA (the at-62 recompute uses those before 62). */
  readonly widow: number
}

/** The shared schedule of a path the earnings test never reaches: no living worker is owed a benefit
 *  in a year the test applies to. A caller pays its composed benefits unchanged. */
export interface NoEarningsTest {
  readonly tested: false
}

/** A path the earnings test reaches. Every array is indexed by sim year t < horizonYears. */
export interface EarningsTestYears {
  readonly tested: true
  /** The household's Social Security PAID in year t (real $): owed less withheld, credits included.
   *  With the pay check on, this IS the year's one Social Security figure in EVERY year, worked or
   *  retired (R11) — cash, taxable benefits and IRMAA-MAGI all read it, so withheld benefits are never
   *  taxed (R15) and a credit raises every later year. Read it through {@link socialSecurityPaid}. */
  readonly paid: Float64Array
  /** The household benefits the test held back in year t (real $, ≥ 0). */
  readonly withheld: Float64Array
  /** 1 where some of year t's withholding comes from a year that may hold FRA — the stopgap's most the
   *  year can hold back, so the figure is "at most" (the money picture's `'fraYearAtMost'`). */
  readonly fraYearAtMost: Uint8Array
  /** Why year t's held-back months do or do not raise a benefit later in THIS run, one bit per reason
   *  ({@link HELD_BACK_CREDITED}, {@link HELD_BACK_UNTIL_BIRTH_MONTH}, {@link HELD_BACK_PAST_FRA}); 0 where
   *  nothing is held back. On the crediting rule itself, so a month reads credited exactly when it counts
   *  in `creditMonths`. The money picture's held-back words read year 0's. */
  readonly heldBackCredit: Uint8Array
  /** Each person's crediting months over the path (each in effect from its own recompute year). */
  readonly creditMonths: readonly CreditMonths[]
  /** Per EARNER, index-aligned to `people`: the excess earnings their own pay charged in year t (real $,
   *  ≥ 0) — min(the excess, the benefits it could reach), before the dollar floors of the month it ran
   *  out in; the rest is forgiven. 0 in a year they are not tested. Never per payee: a spousal start on
   *  a working earner's record re-splits his charge across the family (404.439), so his own benefit's
   *  hold falls while his charge stands. A start or a credit only widens what an excess can reach, so a
   *  fall here is the test's own step (the FRA year's smaller excess and fewer months, the end of the
   *  test) — the money picture's release. */
  readonly chargedExcess: readonly Float64Array[]
}

/** A held-back month that is a crediting month for its benefit: it raises that benefit later. */
export const HELD_BACK_CREDITED = 1
/** A held-back month the run credits nothing only because its year may hold FRA — the earner's (the
 *  stopgap's charge marks no deduction month) or the payee's (KTD11) — where the law credits the pre-FRA
 *  months a birth month would place: gloomy, until the birth-month ask. */
export const HELD_BACK_UNTIL_BIRTH_MONTH = 2
/** A held-back month from a payee certainly past FRA all year, whom the law credits nothing (§402(q)(7)
 *  removes only months inside the reduction period): a spousal excess a younger worker's pay charges — in
 *  his FRA year's stopgap too, whose charge marks no deduction month — or, on the 1955–56 cohorts (whose
 *  survivor-FRA year falls before the retirement one), a widow(er) benefit her own pay charges. */
export const HELD_BACK_PAST_FRA = 4

/** One held-back month of one benefit, classified. `deducted`: the month is a deduction month on that
 *  benefit (a charge in a year certainly before the EARNER's FRA); the frame pair is the PAYEE's for that
 *  benefit (survivor FRA for a widow(er) benefit). The crediting branch is the settle's own test.
 *  The PAYEE's age is read first: a payee past FRA all year is credited nothing whatever the earner's
 *  birth month would place, so a month the earner's stopgap (or 1959's may-hold-FRA year) leaves
 *  undeducted is PAST_FRA there, never UNTIL_BIRTH_MONTH (the b9-9 review's E-C1: the first build read
 *  those months as waiting on the birth-month ask). Only two charges reach such a payee — a worker past
 *  FRA is never tested — and both credit nothing by law: the earner's charge on a spousal excess on
 *  their record, and a 1955–56 widow(er)'s own test in her retirement-FRA year, past her survivor FRA.
 *  As `creditBeforeAge ≤ fraYearAge`, a credited month is never past FRA: the order moves no other month. */
const heldBackReason = (deducted: boolean, age: number, creditBeforeAge: number, fraYearAge: number): number =>
  age > fraYearAge
    ? HELD_BACK_PAST_FRA
    : !deducted
      ? HELD_BACK_UNTIL_BIRTH_MONTH
      : age < creditBeforeAge
        ? HELD_BACK_CREDITED
        : HELD_BACK_UNTIL_BIRTH_MONTH

export type EarningsTestSchedule = NoEarningsTest | EarningsTestYears

/** The one shared no-test schedule (frozen; allocated once). */
export const NO_EARNINGS_TEST: NoEarningsTest = Object.freeze({ tested: false as const })

/**
 * Year t's Social Security under the pay check (R11): the schedule's paid figure on a tested path, or
 * the figure the caller composed itself on a path the test never reaches. A read past the horizon the
 * schedule was built for throws — never an undefined figure, never a silent fall back to the
 * unwithheld one.
 */
export function socialSecurityPaid(schedule: EarningsTestSchedule, t: number, composed: number): number {
  if (!schedule.tested) return composed
  if (!Number.isInteger(t) || t < 0 || t >= schedule.paid.length) {
    throw new Error(`[earningsTest] year ${t} is outside the schedule's horizon (${schedule.paid.length} years) — build it for every year the caller reads`)
  }
  return schedule.paid[t]!
}

type TestKind = 'none' | 'before' | 'fraYear'

/** One person's fixed FRA frame, in whole years of attained age. */
interface PersonFrame {
  readonly fraMonths: number
  readonly survivorFraMonths: number
  /** The last age whose year the retirement FRA can fall in: the test's FRA year (the stopgap). */
  readonly fraYearAge: number
  /** The most pre-FRA months that year can hold (the latest birth month's): the stopgap's count. */
  readonly fraYearMonthsAtMost: number
  /** The first age whose year the retirement FRA can fall in: credits count only before it. */
  readonly creditBeforeAge: number
  /** The survivor-FRA pair, for the widow(er) benefit's crediting and its recompute. */
  readonly survivorFraYearAge: number
  readonly survivorCreditBeforeAge: number
  /** Where the birth month is in: the months 62, retirement FRA and survivor FRA fall in, counted from January of sim year 0
   *  (`birthMonth.ts`' frame). The FRA year and its count above are then exact, and the two `…CreditBeforeAge` are unread. */
  readonly months?: { readonly sixtyTwo: number; readonly fra: number; readonly survivorFra: number }
}

const frameFor = (p: PersonInputs): PersonFrame => {
  const fraMonths = fraMonthsForBirthYear(p.birthYear, 'retirement')
  const survivorFraMonths = fraMonthsForBirthYear(p.birthYear, 'survivor')
  if (p.birthMonth !== undefined) {
    // The month they reach an age of `a` months: the birthday month of the year they turn that age. (An age past 62 is
    // reached in the birthday month, so the claim rule at 63 gives the month's place.)
    const at = (a: number): number => a - MONTHS * p.currentAge + firstMonthOwed(63, p.birthMonth!)
    const months = { sixtyTwo: at(WIDOW_FIRST_RECOMPUTE_AGE * MONTHS), fra: at(fraMonths), survivorFra: at(survivorFraMonths) }
    const fraYearAge = p.currentAge + Math.floor(months.fra / MONTHS)
    const survivorFraYearAge = p.currentAge + Math.floor(months.survivorFra / MONTHS)
    return {
      fraMonths,
      survivorFraMonths,
      fraYearAge,
      fraYearMonthsAtMost: months.fra - MONTHS * (fraYearAge - p.currentAge),
      creditBeforeAge: fraYearAge,
      survivorFraYearAge,
      survivorCreditBeforeAge: survivorFraYearAge,
      months,
    }
  }
  return {
    fraMonths,
    survivorFraMonths,
    fraYearAge: Math.floor((fraMonths + MONTHS - 1) / MONTHS),
    // A December birth reaches FRA (fraMonths + 11) months after the January it was born in: that
    // month's place in its calendar year is the count of pre-FRA months before it.
    fraYearMonthsAtMost: (fraMonths + MONTHS - 1) % MONTHS,
    creditBeforeAge: Math.floor(fraMonths / MONTHS),
    survivorFraYearAge: Math.floor((survivorFraMonths + MONTHS - 1) / MONTHS),
    survivorCreditBeforeAge: Math.floor(survivorFraMonths / MONTHS),
  }
}

/** The first month a person's own pay can hold nothing back, counted from January of sim year 0 (`birthMonth.ts`' frame): their
 *  full-retirement-age month, or, with their birth month blank, the latest it can be. For a page that says whether pay can
 *  hold back a benefit; the schedule below reads the same frame. */
export const testStopsAt = (p: PersonInputs): number => {
  const frame = frameFor(p)
  return MONTHS * (frame.fraYearAge - p.currentAge) + frame.fraYearMonthsAtMost
}

/** Whether a spousal check held back in December can meet a first year alone whose own pay holds every month: someone whose
 *  birth month is blank and who still works, with a spousal part whose check comes after the month it is owed for (the other's
 *  month is in, and theirs is the later claim), owed by the December before a year wholly under their full-retirement-age
 *  year. The pricing ledger's `'carried-check'` reach (`pricingVersion.ts`): every other household's schedule is unmoved. */
export const carriedCheckCanMeetAFullYear = (people: readonly PersonInputs[], offsets: readonly PersonOffsets[]): boolean =>
  people.some((p, i) => {
    const { retire, spousalExcessAnnual, spousalStart } = offsets[i]!
    if (p.birthMonth !== undefined || spousalStart === undefined || spousalStart.check === spousalStart.owed) return false
    const lastYearUnderFra = frameFor(p).fraYearAge - 1 - p.currentAge
    return retire > 0 && spousalExcessAnnual > 0 && lastYearUnderFra >= 1 && spousalStart.owed < MONTHS * lastYearUnderFra
  })

const testKind = (frame: PersonFrame, age: number): TestKind =>
  age < frame.fraYearAge ? 'before' : age === frame.fraYearAge && frame.fraYearMonthsAtMost > 0 ? 'fraYear' : 'none'

/** The year's excess earnings in whole dollars (§403(f)(3); "reduced to the next lower multiple of
 *  $1"), in exact integer cents: wages are at most ENGINE_MAX_DOLLAR, so every product below stays
 *  far under 2^53. In the FRA year only the pre-FRA months' wages count (`preFraMonths` twelfths of a
 *  steady year's — wages count by the month earned, POMS RS 02501.080 B.2.b). */
const excessDollars = (wages: number, kind: 'before' | 'fraYear', preFraMonths: number, exempt: ExemptCents): number => {
  const wageCents = Math.round(wages * 100)
  const rates = earningsTestWithholdingRates.value
  if (kind === 'before') {
    const over = wageCents - exempt.lower
    return over <= 0 ? 0 : Math.floor((over * rates.beforeFraYear.withheld) / (rates.beforeFraYear.per * 100))
  }
  const over = preFraMonths * wageCents - MONTHS * exempt.higher // scaled by 12 to stay in integers
  return over <= 0 ? 0 : Math.floor((over * rates.fraYear.withheld) / (rates.fraYear.per * MONTHS * 100))
}

/** {@link excessDollars} of person `p`'s wages in sim year `t`. In the full-retirement-age year of someone whose pay is not even
 *  over the year, the wages before that birthday are counted themselves: a stop year's pay is already cut to the months worked. */
const excessOf = (p: PersonInputs, t: number, wages: number, kind: 'before' | 'fraYear', preFraMonths: number, exempt: ExemptCents): number => {
  const share = kind === 'fraYear' ? payShareBefore(p, t, preFraMonths) : undefined
  return share === undefined ? excessDollars(wages, kind, preFraMonths, exempt) : excessDollars(wages * share, kind, MONTHS, exempt)
}

/** The two exempt amounts in whole cents of the run's dollars. */
interface ExemptCents {
  readonly lower: number
  readonly higher: number
}

/** One row's printed exempt amounts in the run's dollars, as whole cents. They rise with wages, so each is held at its
 *  printed value in the run's frame (`priceIndex.frameDollarsPer`); in the row's own year that is the printed figure exactly. */
function exemptCentsFor(row: WorkingYearsRow, priceShift: PriceShift): ExemptCents {
  const amounts = row.exemptAmounts.value
  const inFrame = frameDollarsPer(row.calendarYear, priceShift)
  if (inFrame === 1) return { lower: amounts.lowerAnnual * 100, higher: amounts.higherAnnual * 100 }
  return { lower: Math.round(amounts.lowerAnnual * 100 * inFrame), higher: Math.round(amounts.higherAnnual * 100 * inFrame) }
}

/** Whether pay of `pay` a year holds anything back from a benefit first owed in month `owed` (months from January of sim year
 *  0): the pay of that month's own year is over the year's exempt amount. A December claim is so asked of its own year, though
 *  its check comes in January. Person `i`'s premiums taken before tax are out of it, as they are below, in a year everyone is
 *  living. The caller has checked that the earner still works and is short of {@link testStopsAt} then.
 *  For a page's words; the schedule below charges the same excess. */
export const payOverExemptAt = (p: PersonInputs, i: number, pay: PayByYear, pretaxPremium: PretaxPremiumTerms | undefined, owed: number, startCalendarYear: number, priceShift: PriceShift): boolean => {
  const frame = frameFor(p)
  const t = Math.floor(owed / MONTHS)
  const kind = testKind(frame, p.currentAge + t)
  const wages = Math.max(0, payInYear(pay, t) - (pretaxPremium === undefined ? 0 : pretaxPremiumInYear(pretaxPremium, i, t, true)))
  return kind !== 'none' && excessOf(p, t, wages, kind, frame.fraYearMonthsAtMost, exemptCentsFor(workingYearsRowFor(startCalendarYear + t), priceShift)) > 0
}

/** An annual benefit as whole monthly cents. The sub-engine dime-floors every monthly amount
 *  (`applyFactorAnnual`), so a twelfth is always a whole number of cents; anything else is a wiring
 *  fault. */
const monthlyCents = (annual: number, label: string): number => {
  const cents = Math.round(annual * 100)
  if (cents % MONTHS !== 0) {
    throw new Error(`[earningsTest] ${label} (${annual} a year) is not twelve whole monthly cents — the sub-engine's dime-round was bypassed`)
  }
  return cents / MONTHS
}

const floorToDollarCents = (cents: number): number => Math.floor(cents / 100) * 100

/** Takes up to `cut` cents off month `m` of one benefit's remaining amounts; returns what is left to cut. */
const takeFrom = (remaining: Float64Array, m: number, cut: number): number => {
  const take = Math.min(cut, remaining[m]!)
  remaining[m] = remaining[m]! - take
  return cut - take
}

const assertPath = (path: EarningsTestPath): void => {
  const { people, offsets, deathOffsets, horizonYears } = path
  if (people.length > 2) throw new Error(`[earningsTest] a household is one or two people (got ${people.length})`)
  if (offsets.length !== people.length || deathOffsets.length !== people.length) {
    throw new Error('[earningsTest] people, offsets and deathOffsets must be index-aligned')
  }
  if (!Number.isInteger(horizonYears) || horizonYears < 0) {
    throw new Error(`[earningsTest] horizonYears must be a whole number ≥ 0 (got ${horizonYears})`)
  }
  offsets.forEach((o, i) => {
    const pay = o.earnedIncomeReal
    for (const w of payFigures(pay)) {
      if (!Number.isFinite(w) || w < 0 || w > ENGINE_MAX_DOLLAR) {
        throw new Error(`[earningsTest] person ${i}'s wages must be finite, ≥ 0 and ≤ ENGINE_MAX_DOLLAR (got ${w}) — insight 010`)
      }
    }
    for (const [label, x] of [['own benefit', o.socialSecurityReal], ['spousal excess', o.spousalExcessAnnual]] as const) {
      if (!Number.isFinite(x) || x < 0) throw new Error(`[earningsTest] person ${i}'s ${label} must be finite and ≥ 0 (got ${x})`)
    }
    if (!Number.isInteger(deathOffsets[i])) throw new Error(`[earningsTest] person ${i}'s death offset must be a whole year (got ${deathOffsets[i]})`)
  })
}

/**
 * One path's earnings-test schedule — see the module docblock for the law it follows. Returns
 * {@link NO_EARNINGS_TEST} when no living worker (t before their retire offset) is owed a benefit in a
 * year the test applies to.
 */
export function earningsTestSchedule(path: EarningsTestPath): EarningsTestSchedule {
  assertPath(path)
  const { people, offsets, deathOffsets, higherClaimOffset, horizonYears } = path
  const n = people.length
  const frames = people.map(frameFor)
  const anyMonth = people.some((p) => p.birthMonth !== undefined)
  // The exempt amounts of sim year t: its calendar year's printed row, each row worked out once, when a year first asks.
  let exemptRow: WorkingYearsRow | undefined
  let exemptCents: ExemptCents | undefined
  const exemptIn = (t: number): ExemptCents => {
    const row = path.startCalendarYear === undefined ? workingYearsRowsByYear[0]! : workingYearsRowFor(path.startCalendarYear + t)
    if (exemptCents === undefined || row !== exemptRow) {
      exemptRow = row
      exemptCents = exemptCentsFor(row, path.priceShift)
    }
    return exemptCents
  }
  /** Person i's wages in year t, as the test counts them. */
  const testedWages = (i: number, t: number): number => {
    const pay = payInYear(offsets[i]!.earnedIncomeReal, t)
    return path.pretaxPremium === undefined ? pay : Math.max(0, pay - pretaxPremiumInYear(path.pretaxPremium, i, t, deathOffsets.every((d) => t < d)))
  }
  // An own claim made early. It also marks a spousal excess that starts in the payee's FRA year as one that can start before
  // their birthday, by the other spouse's filing (the header's FRA-year rule).
  const claimedEarly = people.map((p, i) => p.socialSecurityClaimAge * MONTHS < frames[i]!.fraMonths)

  // ---- Per-path state (the credit counters and the credited amounts, computed once when due). ----
  const ownCredits = [0, 0]
  const spousalCredits = [0, 0]
  const widowCredits = [0, 0]
  const widowCreditsBefore62 = [0, 0]
  const creditedOwn: (number | undefined)[] = [undefined, undefined]
  const creditedSpousal: (number | undefined)[] = [undefined, undefined]

  // The raised amounts, read only once their count is final: from the year after the FRA year (every credit was earned
  // before FRA), or, with the birth month in, from the FRA month once that year's charge has run.
  const raisedOwn = (i: number): number => {
    const p = people[i]!
    return (creditedOwn[i] ??= adjustOwnBenefitAnnual(p.pia, p.socialSecurityClaimAge, p.birthYear, ownCredits[i], p.birthMonth))
  }
  const raisedSpousal = (i: number): number => {
    if (creditedSpousal[i] === undefined) {
      const credits: BenefitCredits[] = people.map((_, j) => ({ own: 0, spousal: j === i ? spousalCredits[i]! : 0 }))
      creditedSpousal[i] = householdBenefits(people.map((p) => benefitPersonOf(p)), credits)[i]!.spousalExcessAnnual
    }
    return creditedSpousal[i]!
  }
  const ownAmount = (i: number, t: number): number =>
    ownCredits[i] === 0 || people[i]!.currentAge + t <= frames[i]!.fraYearAge ? offsets[i]!.socialSecurityReal : raisedOwn(i)
  const spousalAmount = (i: number, t: number): number =>
    spousalCredits[i] === 0 || people[i]!.currentAge + t <= frames[i]!.fraYearAge ? offsets[i]!.spousalExcessAnnual : raisedSpousal(i)

  // ---- One year's benefits by record. ----
  // Per person, the two pieces cash is paid in: the OWN piece (on their own record) and one AUX piece —
  // the spousal excess on the other spouse's record while both live, or the widow(er) benefit's part
  // above the survivor's own. Beside them, what the FRA-year rule needs: each benefit's start year and
  // whether it can start before the payee's FRA month — and, in a survivor year, the widow(er) benefit itself.
  const ownA = [0, 0]
  const auxA = [0, 0]
  const ownStart = [0, 0]
  const auxStart = [0, 0]
  const auxEarly = [false, false]
  let auxIsWidow = false
  let widowPayable = 0
  let gross = 0
  // Where a birth month places a start: the first month of the year (0 to 12) each piece is owed for, and whether its cash
  // comes a check later. `ownA` and `auxA` stay full yearly rates, $0 only where no month of the year is owed. A survivor's
  // months before the own claim hold the widow(er) benefit alone, so her AUX piece starts at `auxFrom` and is the widow(er)
  // benefit whole until `ownFrom`. Blank months: 0 and no lag.
  const ownFrom = [0, 0]
  const auxFrom = [0, 0]
  const ownLags = [false, false]
  const auxLags = [false, false]
  const fromMonth = (start: ClaimStart, t: number): number => Math.min(MONTHS, Math.max(0, start.owed - MONTHS * t))

  const compose = (t: number): void => {
    ownA[0] = ownA[1] = auxA[0] = auxA[1] = 0
    let aliveCount = 0
    for (let i = 0; i < n; i++) if (t < deathOffsets[i]!) aliveCount++
    gross = 0
    auxIsWidow = false
    widowPayable = 0
    if (aliveCount === n) {
      // The same both-alive pieces cashTermsForYear sums (bothAliveYearBenefit, the one home of their
      // gates), at the credited amounts and summed in its order, so a year with nothing withheld and no
      // credit in effect pays the same float the run pays today (R18). A credit only exists for a piece
      // already paid in an earlier year, so reading the amounts before the gates reads nothing new.
      for (let i = 0; i < n; i++) {
        const pieces = bothAliveYearBenefit(t, offsets[i]!, higherClaimOffset, ownAmount(i, t), spousalAmount(i, t))
        gross += pieces.own
        gross += pieces.spousal
        ownA[i] = pieces.own
        auxA[i] = pieces.spousal
        ownStart[i] = pieces.ownStart
        auxStart[i] = pieces.spousalStart
        auxEarly[i] = claimedEarly[i]!
        if (!anyMonth) continue
        const { ownStart: own, spousalStart: aux } = offsets[i]!
        ownLags[i] = own !== undefined
        ownFrom[i] = own === undefined ? 0 : fromMonth(own, t)
        if (own !== undefined) ownA[i] = ownFrom[i]! < MONTHS ? ownAmount(i, t) : 0
        auxLags[i] = aux !== undefined && aux.check > aux.owed
        auxFrom[i] = aux === undefined ? 0 : fromMonth(aux, t)
        if (aux !== undefined) {
          auxA[i] = auxFrom[i]! < MONTHS ? spousalAmount(i, t) : 0
          auxStart[i] = Math.floor(aux.owed / MONTHS)
        }
      }
      return
    }
    if (aliveCount !== 1 || n !== 2) return // a lone person's death or an all-dead year pays nothing
    const s = t < deathOffsets[0]! ? 0 : 1
    const d = 1 - s
    const sAge = people[s]!.currentAge + t
    const sFrame = frames[s]!
    const credits: SurvivorYearCredits = {
      survivorOwn: sAge > sFrame.fraYearAge ? ownCredits[s]! : 0,
      widow:
        sAge > sFrame.survivorFraYearAge
          ? widowCredits[s]!
          : sAge > WIDOW_FIRST_RECOMPUTE_AGE
            ? widowCreditsBefore62[s]!
            : 0,
      deceasedOwn: people[d]!.currentAge + t > frames[d]!.fraYearAge ? ownCredits[d]! : 0,
    }
    const anyCredit = credits.survivorOwn !== 0 || credits.widow !== 0 || credits.deceasedOwn !== 0
    const sy = survivorYearBenefit(t, people, offsets, deathOffsets, anyCredit ? credits : undefined)
    if (sy === undefined) return
    gross = sy.paid
    auxIsWidow = true
    widowPayable = sy.survivorEligible ? sy.survivorStream : 0
    ownStart[s] = offsets[s]!.claim
    auxStart[s] = Math.max(deathOffsets[d]!, 60 - people[s]!.currentAge) // the first year the widow(er) benefit is payable
    auxEarly[s] = sy.survivorStartAge * MONTHS < sFrame.survivorFraMonths
    if (sy.winner === 'own') ownA[s] = sy.paid
    else if (sy.winner === 'survivor') {
      ownA[s] = sy.ownStream
      auxA[s] = sy.paid - sy.ownStream
    }
    if (!anyMonth) return
    ownFrom.fill(0)
    auxFrom.fill(0)
    const monthIn = sy.owedFrom !== undefined
    ownLags[s] = monthIn
    auxLags[s] = monthIn
    if (sy.owedFrom !== undefined) {
      ownA[s] = sy.ownStream
      auxA[s] = Math.max(0, widowPayable - (sy.owedFrom.own < MONTHS ? sy.ownStream : 0))
      ownFrom[s] = sy.owedFrom.own
      auxFrom[s] = sy.owedFrom.widow
    }
  }

  /** Who works and is tested in year t. */
  const earnerKind = (i: number, t: number): TestKind => {
    if (!(t < deathOffsets[i]!) || !(Math.max(0, t) < offsets[i]!.retire)) return 'none'
    return testKind(frames[i]!, people[i]!.currentAge + t)
  }
  /** How many months of year t person i's excess can be charged against: those before full retirement age, and none after the
   *  month they stop (20 CFR 404.435(a)(7): no month without work is reduced in the first year that has one). */
  const chargeableMonths = (i: number, kind: 'before' | 'fraYear', t: number): number =>
    Math.min(kind === 'before' ? MONTHS : frames[i]!.fraYearMonthsAtMost, monthsWorkedIn(offsets[i]!, t))
  /** A benefit its payee's own excess can reach: any payable one in a year before the FRA year; in the
   *  FRA year, one that began in an earlier year or can start before their FRA month. */
  const qualifies = (amount: number, start: number, early: boolean, kind: TestKind, t: number): boolean =>
    amount > 0 && (kind === 'before' || (kind === 'fraYear' && (start < t || early)))
  /** Person i's chargeable benefits this year, in real $ a year: what their own excess can reach. Both
   *  pieces before the FRA year. In it: while both spouses live, the pieces that qualify, summed (her
   *  own and her spousal excess are paid side by side); for a survivor, the larger of her own and her
   *  widow(er) benefit, of those that qualify — before FRA she is paid the larger of the benefits she was
   *  entitled to then, never the widow(er) benefit's part above an own claim made at FRA. */
  const chargeableAnnual = (i: number, kind: TestKind, t: number): number => {
    if (kind === 'none') return 0
    if (frames[i]!.months !== undefined) {
      // By the month: whatever is owed before the FRA month, each month at its own amount (the loop reads them).
      const until = chargeableMonths(i, kind, t)
      const auxOwed = auxIsWidow ? widowPayable : auxA[i]!
      return (ownFrom[i]! < until ? ownA[i]! : 0) + (auxFrom[i]! < until ? auxOwed : 0)
    }
    if (kind === 'before') return ownA[i]! + auxA[i]!
    const ownQualifies = qualifies(ownA[i]!, ownStart[i]!, claimedEarly[i]!, kind, t)
    if (!auxIsWidow) {
      return (ownQualifies ? ownA[i]! : 0) + (qualifies(auxA[i]!, auxStart[i]!, auxEarly[i]!, kind, t) ? auxA[i]! : 0)
    }
    const widowQualifies = qualifies(widowPayable, auxStart[i]!, auxEarly[i]!, kind, t)
    return Math.max(ownQualifies ? ownA[i]! : 0, widowQualifies ? widowPayable : 0)
  }
  /** Whose record holds the other spouse's spousal excess this year (−1 if none). */
  const recordHolderOf = (i: number): number => (!auxIsWidow && n === 2 && auxA[i]! > 0 ? 1 - i : -1)

  const isTestedYear = (t: number): boolean => {
    for (let i = 0; i < n; i++) if (chargeableAnnual(i, earnerKind(i, t), t) > 0) return true
    return false
  }

  // ---- The fast path: scan the working years for one the test applies to. ----
  let lastWorkYear = -1
  for (let i = 0; i < n; i++) lastWorkYear = Math.max(lastWorkYear, Math.min(offsets[i]!.retire, deathOffsets[i]!) - 1)
  // With a birth month in, the December before the plan is charged too, for its check in the plan's first January.
  const firstYear = anyMonth ? -1 : 0
  let anyTested = false
  for (let t = firstYear; t <= Math.min(lastWorkYear, horizonYears - 1); t++) {
    compose(t)
    if (isTestedYear(t)) {
      anyTested = true
      break
    }
  }
  if (!anyTested) return NO_EARNINGS_TEST

  // ---- The tested pass, over the whole horizon (a credit raises every later year). ----
  const paid = new Float64Array(horizonYears)
  const withheld = new Float64Array(horizonYears)
  const fraYearAtMost = new Uint8Array(horizonYears)
  const heldBackCredit = new Uint8Array(horizonYears)
  const chargedExcess = people.map(() => new Float64Array(horizonYears))
  const rate = spousalRate.value
  const remOwn = [new Float64Array(MONTHS), new Float64Array(MONTHS)]
  const remAux = [new Float64Array(MONTHS), new Float64Array(MONTHS)]
  const fullOwn = [new Float64Array(MONTHS), new Float64Array(MONTHS)]
  const fullAux = [new Float64Array(MONTHS), new Float64Array(MONTHS)]
  const dedOwn = [new Uint8Array(MONTHS), new Uint8Array(MONTHS)]
  const dedAux = [new Uint8Array(MONTHS), new Uint8Array(MONTHS)]
  // What December's months held back, off the next January's check: the cents, whether the whole check went, and why.
  const noCarry = { cents: 0, whole: false, reason: 0 }
  const carryOwn = [noCarry, noCarry]
  const carryAux = [noCarry, noCarry]
  let carryWasWidow = false

  /** Each piece's monthly cents this year, from its first month owed. */
  const fillMonths = (): void => {
    for (let i = 0; i < n; i++) {
      const own = monthlyCents(ownA[i]!, `person ${i}'s own benefit`)
      const aux = monthlyCents(auxA[i]!, `person ${i}'s ${auxIsWidow ? 'widow(er)' : 'spousal'} benefit`)
      fullOwn[i]!.fill(own)
      fullAux[i]!.fill(aux)
      if (ownFrom[i]! > 0) {
        fullOwn[i]!.fill(0, 0, ownFrom[i])
        if (auxIsWidow) fullAux[i]!.fill(monthlyCents(widowPayable, `person ${i}'s widow(er) benefit before their own claim`), 0, ownFrom[i])
      }
      if (auxFrom[i]! > 0) fullAux[i]!.fill(0, 0, auxFrom[i])
      remOwn[i]!.set(fullOwn[i]!)
      remAux[i]!.set(fullAux[i]!)
      dedOwn[i]!.fill(0)
      dedAux[i]!.fill(0)
    }
  }
  /** Is month `m` of year `t` before the payee's FRA for that benefit: a crediting month if it is a deduction month? */
  const creditable = (i: number, t: number, m: number, widow: boolean): boolean => {
    const frame = frames[i]!
    if (frame.months !== undefined) return MONTHS * t + m < (widow ? frame.months.survivorFra : frame.months.fra)
    return people[i]!.currentAge + t < (widow ? frame.survivorCreditBeforeAge : frame.creditBeforeAge)
  }
  const reasonFor = (i: number, t: number, m: number, widow: boolean, deducted: boolean): number => {
    const frame = frames[i]!
    if (frame.months !== undefined) return !creditable(i, t, m, widow) ? HELD_BACK_PAST_FRA : deducted ? HELD_BACK_CREDITED : HELD_BACK_UNTIL_BIRTH_MONTH
    return heldBackReason(
      deducted,
      people[i]!.currentAge + t,
      widow ? frame.survivorCreditBeforeAge : frame.creditBeforeAge,
      widow ? frame.survivorFraYearAge : frame.fraYearAge,
    )
  }

  for (let t = firstYear; t < horizonYears; t++) {
    compose(t)
    let withheldCents = 0
    let raiseCents = 0
    let reasons = 0
    // The check held back last December, where the one left alone has their month blank: taken after this year's own charge.
    let carriedCents = 0
    let carriedReason = 0
    const testedYear = t <= lastWorkYear && isTestedYear(t)
    if (testedYear || anyMonth) fillMonths()
    if (anyMonth) {
      // Last December's months, off this January's check.
      for (let i = 0; i < n; i++) {
        // A death between the two: January's check is the widow(er) benefit's now, whatever was owed in December. So it is
        // charged on last year's pay as if that benefit had been owed all of last year: held where that pay reaches December.
        if (auxIsWidow && !carryWasWidow && ownLags[i]! && auxFrom[i] === 0 && t < deathOffsets[i]!) {
          const widow = monthlyCents(widowPayable, `person ${i}'s widow(er) benefit in January`)
          const january = offsets[i]!.ownStart!.owed >= MONTHS * t ? widow : fullOwn[i]![0]! + fullAux[i]![0]!
          // (Someone turning 60 this January has no check for the December before it.)
          // (Someone who stopped during that year did not work in its December.)
          if (january > 0 && people[i]!.currentAge + t > 60 && earnerKind(i, t - 1) === 'before' && monthsWorkedIn(offsets[i]!, t - 1) === MONTHS) {
            const unpaid = MONTHS * january - excessDollars(testedWages(i, t - 1), 'before', 0, exemptIn(t - 1)) * 100
            if (unpaid < january) withheldCents += january - (unpaid <= 0 ? 0 : floorToDollarCents(unpaid))
          }
          carryOwn[i] = noCarry
          carryAux[i] = noCarry
          continue
        }
        const pieces = t < deathOffsets[i]! ? [[carryOwn, fullOwn], [carryAux, fullAux]] as const : []
        for (const [carry, full] of pieces) {
          const c = carry[i]!
          if (c.cents === 0) continue
          // An own benefit first owed this January is not in its check: that one is December's, the widow(er) benefit whole.
          const widowWhole = carry === carryAux && auxIsWidow && offsets[i]!.ownStart?.owed === MONTHS * t
          const check = widowWhole ? monthlyCents(widowPayable, `person ${i}'s widow(er) benefit in December`) : full[i]![0]!
          const held = c.whole ? check : Math.min(c.cents, check)
          if (auxIsWidow && !ownLags[i]!) {
            carriedCents = held
            carriedReason = c.reason
            continue
          }
          withheldCents += held
          reasons |= c.reason
        }
        carryOwn[i] = noCarry
        carryAux[i] = noCarry
      }
      carryWasWidow = auxIsWidow
    }
    if (testedYear) {
      // The earner whose record holds a spousal excess goes first (§403(f)(1): the worker's excess is
      // charged before the excess of anyone entitled on the worker's record); otherwise index order.
      const lowerWithSpousal = n === 2 && recordHolderOf(1) >= 0 ? 1 : n === 2 && recordHolderOf(0) >= 0 ? 0 : -1
      const order = lowerWithSpousal >= 0 ? [1 - lowerWithSpousal, lowerWithSpousal] : n === 2 ? [0, 1] : [0]
      for (const e of order) {
        const kind = earnerKind(e, t)
        if (kind === 'none') continue
        // With the earner's month in, a month's own amounts are the cap: nothing is owed in them that the test can't reach.
        const monthIn = frames[e]!.months !== undefined
        const reachable = chargeableAnnual(e, kind, t)
        const selfCap = monthIn ? (reachable > 0 ? Infinity : 0) : monthlyCents(reachable, `person ${e}'s chargeable benefits`)
        // The other spouse's spousal excess on THIS earner's record — reachable only in a month the
        // earner is entitled to their own benefit before FRA (§403(b)(1)(B)).
        const q = n === 2 ? 1 - e : -1
        const ownQualifies = monthIn || kind === 'before' ? ownA[e]! > 0 : qualifies(ownA[e]!, ownStart[e]!, claimedEarly[e]!, kind, t)
        const familyCharged = ownQualifies && q >= 0 && recordHolderOf(q) === e
        if (selfCap === 0 && !familyCharged) continue
        const preFraMonths = frames[e]!.fraYearMonthsAtMost
        const excessFullCents = excessOf(people[e]!, t, testedWages(e, t), kind, preFraMonths, exemptIn(t)) * 100
        let excessCents = excessFullCents
        if (excessCents === 0) continue
        // Only a charge certainly before the earner's FRA credits anything (KTD11): any charged month where the month is in.
        const credits = monthIn || people[e]!.currentAge + t < frames[e]!.creditBeforeAge
        const months = chargeableMonths(e, kind, t)
        for (let m = 0; m < months && excessCents > 0; m++) {
          // The earner's own benefits this month: their chargeable amount, or what is left of it after an
          // earlier earner's charge — taken off the own piece first, then the other.
          const self = Math.min(selfCap, remOwn[e]![m]! + remAux[e]![m]!)
          const fam = familyCharged ? remAux[q]![m]! : 0
          const pool = self + fam
          if (pool === 0) continue
          if (!credits) {
            if (t >= 0) fraYearAtMost[t] = 1
          } else {
            if (self > 0 && remOwn[e]![m]! > 0) dedOwn[e]![m] = 1
            if (self > 0 && remAux[e]![m]! > 0) dedAux[e]![m] = 1
            if (fam > 0) dedAux[q]![m] = 1
          }
          if (excessCents >= pool) {
            excessCents -= pool
            takeFrom(remAux[e]!, m, takeFrom(remOwn[e]!, m, self))
            if (familyCharged) remAux[q]![m] = 0
            continue
          }
          const rest = pool - excessCents
          excessCents = 0
          if (fam > 0 && self > 0) {
            // The record holder is the higher earner, who has no spousal benefit of their own.
            if (remAux[e]![m]! > 0) throw new Error('[earningsTest] the earner whose record holds a spousal benefit carries one too — impossible under Method C')
            // 404.439: the family's rest, split worker PIA : spouse's full spousal rate, each share
            // capped at its unwithheld amount and floored to the dollar; a trimmed share is not re-paid.
            remOwn[e]![m] = remOwn[e]![m]! - self + floorToDollarCents(Math.min(rest / (1 + rate), self))
            remAux[q]![m] = floorToDollarCents(Math.min((rest * rate) / (1 + rate), fam))
          } else {
            // One payee: the rest floored to the dollar, taken off that payee's pieces in the pool, own
            // first (the split between one person's two benefits never reaches cash).
            const cut = pool - floorToDollarCents(rest)
            if (self > 0) takeFrom(remAux[e]!, m, takeFrom(remOwn[e]!, m, cut))
            else remAux[q]![m] = remAux[q]![m]! - cut
          }
        }
        // What this earner's excess took, in exact cents; whatever it could not reach is forgiven.
        if (t >= 0) chargedExcess[e]![t] = (excessFullCents - excessCents) / 100
      }
      // Settle the year: what was held back, the crediting months it earned each benefit, and why each
      // held-back month does or does not raise a benefit later (on the same crediting rule).
      for (let i = 0; i < n; i++) {
        const frame = frames[i]!
        let ownMonths = 0
        let auxMonths = 0
        let auxMonthsBefore62 = 0
        for (let m = 0; m < MONTHS; m++) {
          const heldOwn = fullOwn[i]![m]! - remOwn[i]![m]!
          const heldAux = fullAux[i]![m]! - remAux[i]![m]!
          const ownReason = heldOwn > 0 ? reasonFor(i, t, m, false, dedOwn[i]![m]! === 1) : 0
          const auxReason = heldAux > 0 ? reasonFor(i, t, m, auxIsWidow, dedAux[i]![m]! === 1) : 0
          const december = m === MONTHS - 1
          if (december && ownLags[i]! && heldOwn > 0) carryOwn[i] = { cents: heldOwn, whole: remOwn[i]![m] === 0, reason: t < 0 ? 0 : ownReason }
          else {
            withheldCents += heldOwn
            reasons |= ownReason
          }
          if (december && auxLags[i]! && heldAux > 0) carryAux[i] = { cents: heldAux, whole: remAux[i]![m] === 0, reason: t < 0 ? 0 : auxReason }
          else {
            withheldCents += heldAux
            reasons |= auxReason
          }
          if (creditable(i, t, m, false)) ownMonths += dedOwn[i]![m]!
          if (creditable(i, t, m, auxIsWidow)) auxMonths += dedAux[i]![m]!
          if (frame.months === undefined ? people[i]!.currentAge + t < WIDOW_FIRST_RECOMPUTE_AGE : MONTHS * t + m < frame.months.sixtyTwo) auxMonthsBefore62 += dedAux[i]![m]!
        }
        if (t < 0) continue // months held before the plan's first year are invisible
        ownCredits[i] = ownCredits[i]! + ownMonths
        if (auxIsWidow) {
          widowCredits[i] = widowCredits[i]! + auxMonths
          widowCreditsBefore62[i] = widowCreditsBefore62[i]! + auxMonthsBefore62
        } else spousalCredits[i] = spousalCredits[i]! + auxMonths
      }
    }
    if (carriedCents > 0) {
      // Only the widow(er) benefit's part is carried, and only one of the two is alive to be paid it.
      const left = remAux[t < deathOffsets[0]! ? 0 : 1]!.reduce((sum, cents) => sum + cents, 0)
      const taken = Math.min(carriedCents, left)
      withheldCents += taken
      if (taken > 0) reasons |= carriedReason
    }
    if (t < 0) continue
    // A credit is owed from the FRA month and paid a check later: this year's checks for the months from it to November.
    // December's comes next January, at next year's raised amount.
    if (anyMonth && !auxIsWidow) {
      for (let i = 0; i < n; i++) {
        const fra = frames[i]!.months?.fra
        if (fra === undefined || !(t < deathOffsets[i]!) || fra < MONTHS * t || fra >= MONTHS * (t + 1)) continue
        const lift = (raised: number, full: Float64Array, rem: Float64Array): void => {
          for (let m = fra - MONTHS * t; m < MONTHS - 1; m++) if (full[m]! > 0 && rem[m] === full[m]) raiseCents += raised - full[m]!
        }
        if (ownCredits[i]! > 0) lift(monthlyCents(raisedOwn(i), `person ${i}'s credited benefit`), fullOwn[i]!, remOwn[i]!)
        if (spousalCredits[i]! > 0) lift(monthlyCents(raisedSpousal(i), `person ${i}'s credited spousal benefit`), fullAux[i]!, remAux[i]!)
      }
    }
    heldBackCredit[t] = reasons
    withheld[t] = withheldCents / 100
    // A year with nothing held back pays the composed float itself — the run's own figure, bit for bit
    // (R18). A year with withholding pays its remaining checks, summed in exact cents: owed − withheld
    // in floating point leaves a crumb (a year withheld in full read −3.6e-12).
    paid[t] = withheldCents === 0 && raiseCents === 0 ? gross : (Math.round(gross * 100) - withheldCents + raiseCents) / 100
  }

  return {
    tested: true,
    paid,
    withheld,
    fraYearAtMost,
    heldBackCredit,
    creditMonths: people.map((_, i) => ({ own: ownCredits[i]!, spousal: spousalCredits[i]!, widow: widowCredits[i]! })),
    chargedExcess,
  }
}
