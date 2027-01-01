/**
 * The year's Social Security pieces, by who is alive: the both-alive gates and the §202 survivor year (build 2
 * KTD13). Moved verbatim out of `simulate.ts` so the earnings test (`earningsTest.ts`) can compose the same pieces
 * without importing `simulate.ts`, which imports it: this leaf reads only the Social Security sub-engine and the
 * shared model. `simulate.ts` re-exports every name here.
 */
import { adjustOwnBenefitAnnual, realizedClaimAgeAtDeath, survivorBenefitAnnual, type BenefitPerson } from '@engine/socialSecurityBenefit'
import { checksInYear, firstCheckYear, paidForChecks, type ClaimStart } from '@engine/birthMonth'
import type { PayByYear, PersonInputs } from '@shared/model'

export type { PayByYear }

/** The pay of sim year `t`, the one read of a {@link PayByYear}. It knows nothing of the person's stop or death: every
 *  caller applies its own alive-and-working filter first, as it did when the pay was one figure. A year before the plan
 *  (the earnings test asks for one) reads the first figure. */
export function payInYear(pay: PayByYear, t: number): number {
  if (typeof pay === 'number') return pay
  if (!('changes' in pay)) return t < pay.from ? pay.before : pay.after
  for (let k = pay.changes.length - 1; k >= 0; k--) if (pay.changes[k]!.from <= t) return pay.changes[k]!.pay
  return pay.first
}

/** Every figure a {@link PayByYear} can answer with, for a check of them all. */
export const payFigures = (pay: PayByYear): readonly number[] =>
  typeof pay === 'number' ? [pay] : 'changes' in pay ? [pay.first, ...pay.changes.map((c) => c.pay)] : [pay.before, pay.after]

const MONTHS = 12

/** The sim year a person's work stops in, whole or part of it worked. What starts at the stop counts from here: the budget's
 *  years, cover and Medicare, and every stop year a page prints. */
export const stopYearOf = (p: Pick<PersonInputs, 'currentAge' | 'retirementAge'>): number => p.retirementAge - p.currentAge

/** The first sim year a person has no pay in: the stop year, or the year after it where they work part of the stop year
 *  (`PersonInputs.stopYearMonths`). Every "do they work in year t?" asks this one. */
export const firstYearWithNoPay = (p: Pick<PersonInputs, 'currentAge' | 'retirementAge' | 'stopYearMonths'>): number =>
  stopYearOf(p) + (p.stopYearMonths === undefined ? 0 : 1)

type PaidPerson = Pick<PersonInputs, 'currentAge' | 'retirementAge' | 'stopYearMonths' | 'earnedIncomeReal' | 'laterPay' | 'paySteps'>

/** The main job's yearly pay in sim year `t`, before any part year. */
const mainPayIn = (p: PaidPerson, t: number): number => p.paySteps?.findLast((s) => s.fromAge - p.currentAge <= t)?.payReal ?? p.earnedIncomeReal

/** The year a smaller job takes over partway, with both yearly pays: `undefined` in every other year. */
function jobsMeetIn(p: PaidPerson, t: number): { readonly months: number; readonly main: number; readonly small: number } | undefined {
  const later = p.laterPay
  if (later?.mainJobMonths === undefined || later.fromAge - p.currentAge !== t) return undefined
  return { months: later.mainJobMonths, main: mainPayIn(p, t), small: later.payReal }
}

/** {@link payByYearOf} where a year holds part of a job: the stop year pays its months, and the year a smaller job takes over
 *  pays each job for its own. A change of pay dated in that year counts for the months the main job has left. */
function payWithPartYears(p: PaidPerson): PayByYear {
  const later = p.laterPay
  const takesOver = later === undefined ? Infinity : later.fromAge - p.currentAge
  const meet = jobsMeetIn(p, takesOver)
  const changes = (p.paySteps ?? []).map((s) => ({ from: s.fromAge - p.currentAge, pay: s.payReal })).filter((c) => c.from < takesOver)
  if (meet !== undefined) changes.push({ from: takesOver, pay: (meet.main * meet.months + meet.small * (MONTHS - meet.months)) / MONTHS })
  if (later !== undefined) changes.push({ from: meet === undefined ? takesOver : takesOver + 1, pay: later.payReal })
  const pay = { first: p.earnedIncomeReal, changes }
  if (p.stopYearMonths === undefined) return pay
  const stop = stopYearOf(p)
  return { first: pay.first, changes: [...changes.filter((c) => c.from < stop), { from: stop, pay: (payInYear(pay, stop) * p.stopYearMonths) / MONTHS }] }
}

/** The share of sim year `t`'s pay a person earns in its first `months` months, where the pay is not even over the year: the stop
 *  year pays nothing after the stop, and the year a smaller job takes over pays the main job first. `undefined` where it is even. */
export function payShareBefore(p: PaidPerson, t: number, months: number): number | undefined {
  if (p.stopYearMonths !== undefined && t === stopYearOf(p)) return Math.min(months, p.stopYearMonths) / p.stopYearMonths
  const meet = jobsMeetIn(p, t)
  if (meet === undefined) return undefined
  const paidBy = (m: number): number => Math.min(m, meet.months) * meet.main + Math.max(0, m - meet.months) * meet.small
  return paidBy(months) / paidBy(MONTHS)
}

/** A person's pay by year: today's, the changes they entered while the main job lasts, then a smaller job after it. The smaller
 *  job takes the place of every change from its own first year on. With neither, the flat figure itself. */
export function payByYearOf(p: PaidPerson): PayByYear {
  const later = p.laterPay
  if (p.stopYearMonths !== undefined || later?.mainJobMonths !== undefined) return payWithPartYears(p)
  if (p.paySteps === undefined) return later === undefined ? p.earnedIncomeReal : { before: p.earnedIncomeReal, from: later.fromAge - p.currentAge, after: later.payReal }
  const mainJob = p.paySteps.filter((s) => later === undefined || s.fromAge < later.fromAge)
  return { first: p.earnedIncomeReal, changes: [...mainJob, ...(later === undefined ? [] : [later])].map((s) => ({ from: s.fromAge - p.currentAge, pay: s.payReal })) }
}

/** Per-person, simulation-relative offsets (whole years from year 0). */
export interface PersonOffsets {
  /** The first sim year with no pay ({@link firstYearWithNoPay}), so `t < retire` is a year they work in, whole or part. The
   *  stop year itself is {@link stopYearOfOffsets}. */
  readonly retire: number
  /** How many months of year `retire` − 1 they work, where they stop partway through it. Absent: every year before `retire` whole. */
  readonly stopMonths?: number
  readonly claim: number
  /** The pay of each working year; read it through {@link payInYear}, never directly. */
  readonly earnedIncomeReal: PayByYear
  /** The claim-age-adjusted OWN Social Security benefit (annual real), resolved pre-loop by the SS
   *  sub-engine (`householdBenefits().ownAnnual`). The slot name is retained from the pre-`pia`
   *  scalar; it now holds the DERIVED own benefit, not the entered figure. */
  readonly socialSecurityReal: number
  /** The Method-C spousal EXCESS (annual real), resolved pre-loop (`householdBenefits().spousalExcessAnnual`).
   *  0 for the higher earner and for an earner whose own PIA ≥ 50% of the higher PIA. The seam gates its
   *  START at max(this person's claim, the higher earner's claim) and its END at the first death (it lives
   *  only in the all-alive branch — once a spouse dies the §202 survivor benefit replaces it; plan §7). */
  readonly spousalExcessAnnual: number
  /** When their own benefit starts, by the month: present only where their birth month is in. Absent: the whole of year
   *  `claim` and every year after. */
  readonly ownStart?: ClaimStart
  /** When their spousal excess starts, by the month: the later of the two claims, present where either month is in. */
  readonly spousalStart?: ClaimStart
  /** The whole age this person starts a survivor benefit, where a one-person run names it (`lateSpouse.ts`, its one
   *  writer). Absent: the first age allowed, locked at the death. */
  readonly survivorStartAge?: number
}

/** {@link stopYearOf}, off the offsets. */
export const stopYearOfOffsets = (o: Pick<PersonOffsets, 'retire' | 'stopMonths'>): number => (o.stopMonths === undefined ? o.retire : o.retire - 1)

/** How many months of sim year `t` a living person works: 12, 0 from `retire` on, or the stop year's own months. */
export const monthsWorkedIn = (o: Pick<PersonOffsets, 'retire' | 'stopMonths'>, t: number): number =>
  t >= o.retire ? 0 : o.stopMonths !== undefined && t === o.retire - 1 ? o.stopMonths : MONTHS

/** One person as the benefit sub-engine reads them: the one copy, so none can drop the birth month. */
export const benefitPersonOf = (p: PersonInputs, claimAge: number = p.socialSecurityClaimAge): BenefitPerson => ({
  piaAnnual: p.pia,
  claimAge,
  birthYear: p.birthYear,
  ...(p.birthMonth === undefined ? {} : { birthMonth: p.birthMonth }),
})

/** The earnings test's crediting months IN EFFECT in one survivor year — see {@link survivorYearBenefit}. */
export interface SurvivorYearCredits {
  /** On the survivor's own retirement benefit: 0 until the year after the survivor's FRA year. */
  readonly survivorOwn: number
  /** On the widow(er) benefit itself: the at-62 recompute's months, then the at-FRA recompute's. */
  readonly widow: number
  /** The deceased's own months, for the RIB-LIM cap: 0 until the year after the deceased's (would-be) FRA year. */
  readonly deceasedOwn: number
}

/** One survivor year's Social Security — see {@link survivorYearBenefit}. */
export interface SurvivorYearBenefit {
  /** The living spouse — an index into `people` and the offsets. */
  readonly survivorIdx: number
  /** The spouse who died — an index into `people` and the offsets. */
  readonly deceasedIdx: number
  /** The deceased's record as the widow(er) benefit reads it: their PIA at the claim age they
   *  REALIZED (`realizedClaimAgeAtDeath` — the planned age, capped by the age at death). */
  readonly deceased: BenefitPerson
  /** The age the widow(er) benefit starts at, locked: max(60, the survivor's age at the death), or the age named. */
  readonly survivorStartAge: number
  /** The widow(er) benefit at the locked start age, real $ a year, before the age-60 gate. */
  readonly survivorStream: number
  /** The widow(er) benefit is payable this year: the survivor is at least 60, or the age named. */
  readonly survivorEligible: boolean
  /** The survivor's own benefit this year: once they have claimed it, else 0. */
  readonly ownStream: number
  /** The benefit paid: max(own, the widow(er) benefit when payable). */
  readonly paid: number
  /** Which benefit `paid` is: `'survivor'` when the payable widow(er) benefit is strictly the larger,
   *  `'own'` when the survivor's own benefit is paid (a tie is `'own'`: the widow(er) benefit adds
   *  nothing over it), `'none'` when nothing is payable this year. */
  readonly winner: 'own' | 'survivor' | 'none'
  /** Present only where the survivor's birth month is in: the month of this year (0 to 12) each benefit is first owed for.
   *  `ownStream` and `survivorStream` are then full yearly rates from that month on, and `paid` counts this year's checks. */
  readonly owedFrom?: { readonly own: number; readonly widow: number }
}

/**
 * One survivor year's Social Security (plan §6) — the ONE home of the §202 composition. It is read by
 * `cashTermsForYear` (`simulate.ts`; the year's `ss` once a spouse has died) and, from the pay check's earnings
 * test on (`docs/plans/features/working-year-pay-check-build-spec.md`, KTD10), by the test's schedule,
 * which has to know which benefit a working widow(er) is paid before it can hold it back or credit it.
 *
 * It replaces the old `$0-until-own-claim` stub. Once one spouse has died, the survivor each year
 * collects max(their OWN benefit, the survivor benefit on the deceased's record). The survivor
 * benefit's age-reduction factor is LOCKED at the survivor's age when the stream starts (max(60, age
 * at the first death)) and held FLAT — it does NOT ramp toward 100% as the survivor ages (a ramp would
 * optimistically overstate the early-widowhood floor: the cardinal calm-but-wrong sin). The deceased's
 * DRCs flow through and RIB-LIM caps a deceased who claimed reduced — all inside
 * `survivorBenefitAnnual`, applied to the deceased's REALIZED claim age: a worker can't file after
 * death, so a deceased who died before their PLANNED claim age realized only the credits they lived to
 * earn — `realizedClaimAgeAtDeath` caps the planned age at age-at-death (an unfiled pre-FRA death lands
 * on the full PIA, never a phantom delayed credit; 20 CFR §404.313 / RS 00615.301). Passing the
 * planned age verbatim would overstate the survivor floor on early-death paths — the cardinal
 * optimistic sin, on exactly the early-widowhood scenario this branch exists to harden. The spousal
 * excess does NOT carry into widowhood (it ended at the death).
 *
 * `undefined` unless this is a survivor year — someone has died and someone is alive. The
 * `aliveCount >= 1` + index guards skip the people-of-one death and the all-dead year. Constant once
 * the death offset is fixed: PURE and draw-free (CRN-safe), a function of the death timeline + inputs.
 *
 * `credits` (optional) are the earnings test's crediting months IN EFFECT this year (KTD10; the
 * schedule in `earningsTest.ts` owns when each takes effect): the survivor's own benefit and the
 * widow(er) benefit are paid as recomputed, and the deceased's months raise the RIB-LIM cap. Every
 * credited survivor year is composed here and nowhere else. Absent, or all 0, takes exactly the
 * uncredited path.
 */
export function survivorYearBenefit(
  t: number,
  people: readonly PersonInputs[],
  offsets: readonly PersonOffsets[],
  deathOffsets: readonly number[],
  credits?: SurvivorYearCredits,
): SurvivorYearBenefit | undefined {
  let aliveCount = 0
  for (let i = 0; i < deathOffsets.length; i++) if (t < (deathOffsets[i] ?? 0)) aliveCount++
  if (aliveCount === offsets.length) return undefined // everyone alive: not a survivor year
  let survivorIdx = -1
  let deceasedIdx = -1
  for (let i = 0; i < offsets.length; i++) {
    if (offsets[i] === undefined) continue
    if (t < (deathOffsets[i] ?? 0)) survivorIdx = i
    else deceasedIdx = i
  }
  if (aliveCount < 1 || survivorIdx < 0 || deceasedIdx < 0) return undefined
  const s = people[survivorIdx]
  const d = people[deceasedIdx]
  const sOff = offsets[survivorIdx]
  if (s === undefined || d === undefined || sOff === undefined) return undefined
  const deceasedDeathOffset = deathOffsets[deceasedIdx] ?? 0
  const deceasedClaim = realizedClaimAgeAtDeath(d.socialSecurityClaimAge, d.birthYear, d.currentAge + deceasedDeathOffset)
  const deceased = benefitPersonOf(d, deceasedClaim)
  // A named start age takes the lock's place: nothing on that record before it, and its own reduction from then on, flat.
  const named = sOff.survivorStartAge
  const survivorStartAge = named ?? Math.max(60, s.currentAge + deceasedDeathOffset)
  // A benefit that starts at a death is paid from January, since the month of a death can't be known: with the survivor's
  // birth month in, its reduction counts from that January too.
  // A named age starts at its birthday month, as 60 does, so nothing comes before the birthday.
  const beforeBirthday = s.birthMonth === undefined || named !== undefined ? 0 : s.birthMonth - 1
  const survivorStream =
    credits === undefined || (credits.widow === 0 && credits.deceasedOwn === 0)
      ? survivorBenefitAnnual(deceased, s.birthYear, survivorStartAge, undefined, beforeBirthday)
      : survivorBenefitAnnual(deceased, s.birthYear, survivorStartAge, { widow: credits.widow, deceased: credits.deceasedOwn }, beforeBirthday)
  const firstAge = named ?? 60
  const survivorEligible = s.currentAge + t >= firstAge // the AGED widow(er) benefit starts at 60 (§202(e)(1)(B)(i)); the disabled one from 50 is not modeled
  // With the month in, the own benefit counts from the year its first month is owed (a December birthday at 62: the next).
  const owned = sOff.ownStart === undefined ? t >= sOff.claim : 12 * (t + 1) > sOff.ownStart.owed
  const ownStream =
    owned
      ? credits === undefined || credits.survivorOwn === 0
        ? sOff.socialSecurityReal
        : adjustOwnBenefitAnnual(s.pia, s.socialSecurityClaimAge, s.birthYear, credits.survivorOwn, s.birthMonth)
      : 0
  const payableSurvivor = survivorEligible ? survivorStream : 0
  if (sOff.ownStart !== undefined && s.birthMonth !== undefined) {
    // The year by its checks. The widow(er) benefit is owed from the month 60 is reached (20 CFR 404.337(a)), and all year in
    // every other year; from the own benefit's first check the larger of the two is paid.
    const startsThisYear = s.currentAge + t === firstAge
    const widowChecks = startsThisYear ? 12 - s.birthMonth : 12
    const ownChecks = checksInYear(sOff.ownStart, t)
    const cents = (x: number): number => Math.round(paidForChecks(x, 1) * 100)
    const both = Math.max(cents(ownStream), cents(payableSurvivor))
    // A named start can come after the own benefit's: the year then opens on the own benefit alone.
    const paidByCheck =
      ownChecks > widowChecks
        ? (cents(ownStream) * (ownChecks - widowChecks) + both * widowChecks) / 100
        : (cents(payableSurvivor) * (widowChecks - ownChecks) + both * ownChecks) / 100
    return {
      survivorIdx,
      deceasedIdx,
      deceased,
      survivorStartAge,
      survivorStream,
      survivorEligible,
      ownStream,
      paid: paidByCheck,
      winner: paidByCheck === 0 ? 'none' : payableSurvivor > ownStream ? 'survivor' : 'own',
      owedFrom: { own: Math.min(12, Math.max(0, sOff.ownStart.owed - 12 * t)), widow: startsThisYear ? s.birthMonth - 1 : survivorEligible ? 0 : 12 },
    }
  }
  const paid = Math.max(ownStream, payableSurvivor)
  const winner = paid === 0 ? 'none' : payableSurvivor > ownStream ? 'survivor' : 'own'
  return { survivorIdx, deceasedIdx, deceased, survivorStartAge, survivorStream, survivorEligible, ownStream, paid, winner }
}

/** One living person's Social Security in a year both spouses are alive — see {@link bothAliveYearBenefit}. */
export interface BothAliveYearBenefit {
  /** The first sim year their own benefit is paid: their claim offset. */
  readonly ownStart: number
  /** The first sim year their spousal excess is paid: max(their claim, the higher earner's claim). */
  readonly spousalStart: number
  /** Their own benefit this year: the amount from `ownStart` on, else 0. */
  readonly own: number
  /** Their spousal excess this year: the amount from `spousalStart` on, else 0. */
  readonly spousal: number
  /** How many checks of each come this year: present only where a birth month places that start ({@link PersonOffsets}).
   *  `ownStart` and `spousalStart` are then the first year with a check. */
  readonly ownChecks?: number
  readonly spousalChecks?: number
}

/** {@link bothAliveYearBenefit} with a birth month in: each piece by its checks. */
function byChecks(t: number, offset: PersonOffsets, higherClaimOffset: number, ownAnnual: number, spousalAnnual: number): BothAliveYearBenefit {
  const { ownStart: own, spousalStart: spousal } = offset
  const ownChecks = own === undefined ? (t >= offset.claim ? 12 : 0) : checksInYear(own, t)
  const spousalChecks = spousal === undefined ? (t >= Math.max(offset.claim, higherClaimOffset) ? 12 : 0) : checksInYear(spousal, t)
  return {
    ownStart: own === undefined ? offset.claim : firstCheckYear(own),
    spousalStart: spousal === undefined ? Math.max(offset.claim, higherClaimOffset) : firstCheckYear(spousal),
    own: paidForChecks(ownAnnual, ownChecks),
    spousal: paidForChecks(spousalAnnual, spousalChecks),
    ...(own === undefined ? {} : { ownChecks }),
    ...(spousal === undefined ? {} : { spousalChecks }),
  }
}

/**
 * One living person's Social Security in a year BOTH spouses are alive — the one home of the both-alive
 * gates. `cashTermsForYear` (`simulate.ts`) sums these pieces into the year's `ss`, and the pay check's earnings
 * test (`earningsTest.ts`) composes the same pieces at its credited amounts, so the two can never
 * disagree on who is paid what (insight 081).
 *
 * The own benefit is paid once its owner has claimed it. The Method-C spousal EXCESS is paid once BOTH
 * the recipient and the higher earner have filed: start = max(this claim, the higher earner's claim),
 * RS 00202.001's worker-must-be-entitled gate. The excess is 0 for the higher earner and for a
 * non-recipient, so paying it gated is safe. Its END gate is the caller's: once a spouse dies, the §202
 * survivor year ({@link survivorYearBenefit}) owns Social Security, so the excess vanishes at the first
 * death and never double-counts with the survivor stream (plan §7).
 *
 * Where a birth month is in, the start year (and, for a December birthday at 62, the next) pays only its checks
 * (`birthMonth.ts`); a blank month pays the whole of it.
 *
 * The amounts default to the run's own (`socialSecurityReal`, `spousalExcessAnnual`); the earnings test
 * passes the credited ones. PURE and draw-free (CRN-safe).
 */
export function bothAliveYearBenefit(
  t: number,
  offset: PersonOffsets,
  higherClaimOffset: number,
  ownAnnual: number = offset.socialSecurityReal,
  spousalAnnual: number = offset.spousalExcessAnnual,
): BothAliveYearBenefit {
  if (offset.ownStart !== undefined || offset.spousalStart !== undefined) return byChecks(t, offset, higherClaimOffset, ownAnnual, spousalAnnual)
  const ownStart = offset.claim
  const spousalStart = Math.max(offset.claim, higherClaimOffset)
  return {
    ownStart,
    spousalStart,
    own: t >= ownStart ? ownAnnual : 0,
    spousal: t >= spousalStart ? spousalAnnual : 0,
  }
}
