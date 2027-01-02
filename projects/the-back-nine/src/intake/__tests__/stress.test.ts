import { describe, expect, it } from 'vitest'
import { budgetYearZeroFullTotal } from '@budget/budgetToSpending'
import { productionMarket } from '@engine/reference/methodology'
import { medicareCostTrend } from '@engine/constants'
import { ENGINE_MAX_TAX_RATE_FACTOR, validateParams } from '@engine/simulate'
import { householdBenefits, survivorBenefitAnnual } from '@engine/socialSecurityBenefit'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { canonicalIdentityToken, type DateSearchOutcome } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { buildDateInput, buildSpineParams, buildTableBase, cobraIsOver } from '../intakeMap'
import { applyStress, applyStresses, planFacts, stressBases, stressOffer, STRESS_COMPOSITION_ORDER, STRESS_IDS, STRESS_RANGES, type StressChoice, type StressPlanFacts } from '../stress'
import { acaApplicablePercentage } from '@engine/constants'
import { slidingScalePtc } from '@engine/healthOverlay'
import { isWorkingYearCostStale, itemizedWorkingYearCost } from '../workingYearQuote'
import { itemizedWorkingCostReal, pretaxOver } from '@shared/workingCostParts'

/**
 * Act 6 · RC11's stress writers (plan RC11, "Test scenarios"): each changes ONLY its own input on a copy of the plan's
 * draft, compared field by field; the draft handed in is never written; a stress with nothing to act on is refused by
 * name; Combined is every chosen stress at once.
 */

/** Every leaf path where two drafts differ (objects and arrays of objects recursed). */
function diffPaths(a: unknown, b: unknown, path = ''): string[] {
  if (canonicalIdentityToken(a) === canonicalIdentityToken(b)) return []
  const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object'
  if (isObj(a) && isObj(b)) {
    if (Array.isArray(a) !== Array.isArray(b)) return [path]
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    return [...keys].flatMap((k) => diffPaths(a[k], b[k], path === '' ? k : `${path}.${k}`))
  }
  return [path]
}

/** A deep-frozen draft: any write to it throws. */
function frozen<T>(v: T): T {
  if (v !== null && typeof v === 'object') {
    for (const k of Object.keys(v)) frozen((v as Record<string, unknown>)[k])
    Object.freeze(v)
  }
  return v
}

/** The plan's facts as compiled on the spine (nobody works, so no stop offset): the run's own stock share. */
const spineFacts = (d: ScenarioDraft): StressPlanFacts => planFacts(buildSpineParams(d)!, undefined)
/** A working plan's facts at a stop offset (the gates read only these two numbers; the runner's tests compile real ones). */
const workingFacts = (stopOffsetYears: number, stockWeight = 0.6): StressPlanFacts => ({ stockWeight, stopOffsetYears, pricedState: undefined })

function copyOf(draft: ScenarioDraft, choice: StressChoice, facts: StressPlanFacts = spineFacts(health)): ScenarioDraft {
  const r = applyStress(draft, choice, facts)
  if (!r.ok) throw new Error(`[test setup] refused: ${JSON.stringify(r.refusal)}`)
  return r.draft
}

const health = DEV_SEEDS.health
const enhanced: ScenarioDraft = { ...health, enhancedSubsidies: true }
const datesplit = DEV_SEEDS.datesplit

describe('the Social Security stress: every statement figure scaled, nothing else', () => {
  it('moves each person’s pia alone, by the size, and never writes the draft it was handed', () => {
    const before = JSON.stringify(health)
    const copy = copyOf(frozen(structuredClone(health)), { id: 'social-security', size: 20 })
    expect(diffPaths(health, copy).sort()).toEqual(['people.0.pia', 'people.1.pia'])
    expect(copy.people.map((p) => p.pia)).toEqual(health.people.map((p) => Math.round(p.pia! * 0.8 * 100) / 100))
    expect(JSON.stringify(health)).toBe(before)
  })

  it('the trace holds in the engine: own, spousal and survivor benefits all scale with pia (dime rounding aside)', () => {
    const copy = copyOf(health, { id: 'social-security', size: 25 })
    const people = (d: ScenarioDraft) => d.people.map((p) => ({ piaAnnual: p.pia!, claimAge: p.socialSecurityClaimAge!, birthYear: p.birthYear! }))
    const was = householdBenefits(people(health))
    const now = householdBenefits(people(copy))
    // One SSA dime per month per piece, a year of them: $1.20 a year.
    was.forEach((b, i) => {
      expect(Math.abs(now[i]!.ownAnnual - 0.75 * b.ownAnnual)).toBeLessThanOrEqual(1.2)
      expect(Math.abs(now[i]!.spousalExcessAnnual - 0.75 * b.spousalExcessAnnual)).toBeLessThanOrEqual(1.2)
    })
    // A spousal excess, where one exists, scales too: a lower earner under half the higher's figure.
    const spousal: ScenarioDraft = { ...health, people: [health.people[0]!, { ...health.people[1]!, pia: 6_000 }] as unknown as ScenarioDraft['people'] }
    const sWas = householdBenefits(people(spousal))[1]!.spousalExcessAnnual
    const sNow = householdBenefits(people(copyOf(spousal, { id: 'social-security', size: 25 })))[1]!.spousalExcessAnnual
    expect(sWas).toBeGreaterThan(0)
    expect(Math.abs(sNow - 0.75 * sWas)).toBeLessThanOrEqual(1.2)
    const dead = people(health)[0]!
    const deadNow = people(copy)[0]!
    expect(Math.abs(survivorBenefitAnnual(deadNow, health.people[1]!.birthYear!, 70) - 0.75 * survivorBenefitAnnual(dead, health.people[1]!.birthYear!, 70))).toBeLessThanOrEqual(1.2)
  })

  it('refuses by name where nobody has a benefit, and a size outside its range', () => {
    const none: ScenarioDraft = { ...health, people: health.people.map((p) => ({ ...p, pia: 0 })) as unknown as ScenarioDraft['people'] }
    expect(applyStress(none, { id: 'social-security', size: 20 }, spineFacts(health))).toEqual({ ok: false, refusal: { kind: 'no-benefit' } })
    expect(applyStress(health, { id: 'social-security', size: STRESS_RANGES['social-security'].max + 5 }, spineFacts(health))).toEqual({
      ok: false,
      refusal: { kind: 'size-outside-range', id: 'social-security', size: STRESS_RANGES['social-security'].max + 5 },
    })
  })
})

describe('the out-of-pocket stress: the figure scaled, and the spending that holds it raised by the same dollars', () => {
  it('no budget: the figure and the one spending figure, nothing else', () => {
    const copy = copyOf(frozen(structuredClone(health)), { id: 'out-of-pocket', size: 50 })
    expect(diffPaths(health, copy).sort()).toEqual(['annualSpendingReal', 'health.oopMedicalAnnual'])
    expect(copy.health.oopMedicalAnnual).toBe(health.health.oopMedicalAnnual! * 1.5)
    expect(copy.annualSpendingReal! - health.annualSpendingReal!).toBeCloseTo(health.health.oopMedicalAnnual! * 0.5, 6)
  })

  it('a spending style and no budget: the part that can’t be cut rises by the same dollars, so no cut takes the rise back', () => {
    // $6,000 of medical, half as much again: $3,000 more, on the spending and on the $40,000 that can't be cut.
    const styled: ScenarioDraft = { ...health, health: { ...health.health, oopMedicalAnnual: 6_000 }, holdFigureReal: 40_000, spendingStyle: DEV_SEEDS.budgetguardrails.spendingStyle! }
    const copy = copyOf(frozen(structuredClone(styled)), { id: 'out-of-pocket', size: 50 })
    expect(diffPaths(styled, copy).sort()).toEqual(['annualSpendingReal', 'health.oopMedicalAnnual', 'holdFigureReal'])
    expect(copy.holdFigureReal).toBe(43_000)
    expect(copy.annualSpendingReal! - styled.annualSpendingReal!).toBeCloseTo(3_000, 6)
    // Left alone where no run reads it: with no style, under a budget (the raised medical is held itself), or left blank.
    const { spendingStyle: _style, ...plain } = styled
    expect(copyOf(plain, { id: 'out-of-pocket', size: 50 }).holdFigureReal).toBe(40_000)
    const budgeted: ScenarioDraft = { ...DEV_SEEDS.budgetguardrails, holdFigureReal: 40_000, health: { ...DEV_SEEDS.budgetguardrails.health, oopMedicalAnnual: 6_000 } }
    expect(copyOf(budgeted, { id: 'out-of-pocket', size: 50 }).holdFigureReal).toBe(40_000)
    const { holdFigureReal: _hold, ...blank } = styled
    expect('holdFigureReal' in copyOf(blank, { id: 'out-of-pocket', size: 50 })).toBe(false)
  })

  it('under a budget: the total re-reconciles to the lines plus the new figure (the plan’s own OOP write)', () => {
    const budgeted: ScenarioDraft = { ...DEV_SEEDS.budget, health: { ...DEV_SEEDS.budget.health, oopMedicalAnnual: 5_000 } }
    const reconciled: ScenarioDraft = { ...budgeted, annualSpendingReal: budgetYearZeroFullTotal(budgeted.budget!, 5_000) }
    const copy = copyOf(reconciled, { id: 'out-of-pocket', size: 100 })
    expect(diffPaths(reconciled, copy).sort()).toEqual(['annualSpendingReal', 'health.oopMedicalAnnual'])
    expect(copy.annualSpendingReal).toBe(budgetYearZeroFullTotal(budgeted.budget!, 10_000))
    expect(copy.annualSpendingReal! - reconciled.annualSpendingReal!).toBeCloseTo(5_000, 6)
  })

  it('a working plan: the pay check’s yearly cost rises by the same dollars, and stays as fresh as it was', () => {
    const copy = copyOf(datesplit, { id: 'out-of-pocket', size: 50 }, workingFacts(5))
    const paths = diffPaths(datesplit, copy).sort()
    expect(paths.filter((p) => !p.startsWith('workingYearCost.'))).toEqual(['annualSpendingReal', 'health.oopMedicalAnnual'])
    expect(paths.filter((p) => p.startsWith('workingYearCost.'))).toHaveLength(1)
    const figure = (d: ScenarioDraft) => (d.workingYearCost!.kind === 'confirmed' ? d.workingYearCost!.quotedReal : d.workingYearCost!.amountReal)
    expect(figure(copy) - figure(datesplit)).toBeCloseTo(datesplit.health.oopMedicalAnnual! * 0.5, 6)
    expect(isWorkingYearCostStale(copy)).toBe(isWorkingYearCostStale(datesplit))
  })

  it('an itemized pay check raises its medical part with the total, so the parts still add up (his sit-down’s note 30)', () => {
    const listed: ScenarioDraft = { ...datesplit, workingYearCost: itemizedWorkingYearCost(datesplit, { lines: [{ category: 'food', label: '', annualAmountReal: 80_000 }], medicalReal: 6_000 }, 9_000, 'year') }
    const w = copyOf(listed, { id: 'out-of-pocket', size: 50 }, workingFacts(5)).workingYearCost
    if (w?.kind !== 'entered') throw new Error('[test setup] an entered answer')
    const rise = datesplit.health.oopMedicalAnnual! * 0.5
    expect(w.amountReal).toBeCloseTo(95_000 + rise, 6)
    expect(itemizedWorkingCostReal(w.itemized!, w.premiumsReal!)).toBeCloseTo(w.amountReal, 6)
  })

  it('refuses by name where the plan has no out-of-pocket figure', () => {
    const blank: ScenarioDraft = { ...DEV_SEEDS.retired, health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: undefined } }
    expect(applyStress(blank, { id: 'out-of-pocket', size: 50 }, spineFacts(DEV_SEEDS.retired))).toEqual({ ok: false, refusal: { kind: 'no-out-of-pocket' } })
  })

  it('refuses an answered $0 under its own name: the household’s answer, never a missing figure', () => {
    const zero: ScenarioDraft = { ...DEV_SEEDS.retired, health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: 0 } }
    expect(applyStress(zero, { id: 'out-of-pocket', size: 50 }, spineFacts(zero))).toEqual({ ok: false, refusal: { kind: 'out-of-pocket-zero' } })
  })
})

describe('the health premiums stress: every premium the run charges, and nothing else', () => {
  it('raises the marketplace premium, the benchmark, the premiums beyond Part B and the engine’s own Medicare factor by one share', () => {
    const draft = health
    const params = buildSpineParams(draft)!
    const run = applyStress(frozen(structuredClone(draft)), { id: 'health-premiums', size: 20 }, spineFacts(draft))
    if (!run.ok) throw new Error('[test setup] refused')
    expect(diffPaths(draft, run.draft), 'a retired plan’s draft is as it was').toEqual([])
    const before = JSON.stringify(params)
    const ran = run.editParams!(params)
    expect(JSON.stringify(params), 'the params handed in are never written').toBe(before)
    expect([...new Set(diffPaths(params, ran).map((p) => p.replace(/\.\d+$/, '')))].sort()).toEqual([
      'medicarePremiumFactor',
      ...[0, 1].flatMap((i) => [`overlay.coverByFuture.parts.${i}.marketplaceBenchmark`, `overlay.coverByFuture.parts.${i}.marketplacePremium`]),
      'overlay.enrolledPremium',
      'overlay.medicareExtrasMonthly',
      'overlay.slcsp',
    ])
    // A future with an early death is charged the raised price too.
    params.overlay!.coverByFuture!.parts!.forEach((part, i) => part.marketplacePremium.forEach((x, t) => expect(ran.overlay!.coverByFuture!.parts![i]!.marketplacePremium[t]).toBeCloseTo(x * 1.2, 9)))
    expect(ran.medicarePremiumFactor).toBe(1.2)
    for (const k of ['enrolledPremium', 'slcsp', 'medicareExtrasMonthly'] as const) {
      expect(params.overlay![k]!.some((p) => p > 0), `[non-vacuity] ${k}`).toBe(true)
      ran.overlay![k]!.forEach((p, i) => expect(p, `${k} ${i}`).toBeCloseTo(params.overlay![k]![i]! * 1.2, 9))
    }
    expect(validateParams(ran)).toBeNull()
  })

  it('one marketplace year by hand (section 36B, 2026): at the benchmark the net holds; a plan $2,000 under it costs $400 LESS', () => {
    // One person at 300% of the 2025 poverty line, $15,650: income $46,950, and Rev. Proc. 2025-25 has them pay 9.96% of it
    // toward the benchmark plan, $4,676.22. The discount is the benchmark less that. Benchmark $12,000: the discount is
    // $7,323.78. At 20% more it is $14,400 − $4,676.22 = $9,723.78.
    const net = (premium: number, benchmark: number) => premium - Math.min(premium, slidingScalePtc(46_950, benchmark, 46_950 / 3, acaApplicablePercentage.value))
    expect(net(12_000, 12_000)).toBeCloseTo(4_676.22, 6)
    expect(net(10_000, 12_000)).toBeCloseTo(2_676.22, 6)
    const run = applyStress(health, { id: 'health-premiums', size: 20 }, spineFacts(health))
    if (!run.ok) throw new Error('[test setup] refused')
    const params = buildSpineParams(health)!
    const ran = run.editParams!({ ...params, overlay: { ...params.overlay!, enrolledPremium: [12_000, 10_000], slcsp: [12_000, 12_000] } }).overlay!
    expect(net(ran.enrolledPremium![0]!, ran.slcsp![0]!)).toBeCloseTo(4_676.22, 6)
    expect(net(ran.enrolledPremium![1]!, ran.slcsp![1]!)).toBeCloseTo(2_276.22, 6)
  })

  it('a working year: the premium part and the total rise together, line by line or not, and the plan still saves', () => {
    const itemized = itemizedWorkingYearCost(datesplit, { lines: [{ category: 'food', label: '', annualAmountReal: 80_000 }], medicalReal: 6_000 }, 9_000, 'year')
    const { itemized: _lines, ...oneFigure } = itemized as Extract<typeof itemized, { kind: 'entered' }>
    for (const cost of [itemized, oneFigure]) {
      const listed: ScenarioDraft = { ...datesplit, workingYearCost: cost }
      const w = copyOf(listed, { id: 'health-premiums', size: 50 }, workingFacts(5)).workingYearCost
      if (w?.kind !== 'entered') throw new Error('[test setup] an entered answer')
      // $9,000 at 50% more is $13,500, so $95,000 becomes $99,500.
      expect([w.premiumsReal, w.amountReal]).toEqual([13_500, 99_500])
      if (w.itemized !== undefined) {
        expect(itemizedWorkingCostReal(w.itemized, w.premiumsReal!)).toBeCloseTo(w.amountReal, 6)
        expect(w.itemized.medicalReal, 'medical costs are not premiums').toBe(6_000)
      }
    }
    // The part taken from pay before tax rises by the same share, all of the premiums included: it never passes them.
    for (const [parts, at] of [[[6_000, 0], [9_000, 0]], [[4_500, 4_500], [6_750, 6_750]]] as const) {
      const w = copyOf({ ...datesplit, workingYearCost: { ...itemized, pretaxPremiumsByPerson: parts } as typeof itemized }, { id: 'health-premiums', size: 50 }, workingFacts(5)).workingYearCost
      if (w?.kind !== 'entered') throw new Error('[test setup] an entered answer')
      w.pretaxPremiumsByPerson!.forEach((x, i) => expect(x).toBeCloseTo(at[i]!, 6))
      expect(pretaxOver(w.pretaxPremiumsByPerson!, w.premiumsReal!)).toBe(false)
    }
    // Both health stresses at once: each moves its own part.
    const both = applyStresses({ ...datesplit, workingYearCost: itemized }, [{ id: 'health-premiums', size: 50 }, { id: 'out-of-pocket', size: 50 }], workingFacts(5))
    if (!both.ok || both.draft.workingYearCost?.kind !== 'entered') throw new Error('[test setup] an entered answer')
    expect(itemizedWorkingCostReal(both.draft.workingYearCost.itemized!, both.draft.workingYearCost.premiumsReal!)).toBeCloseTo(both.draft.workingYearCost.amountReal, 6)
  })

  it('a working cost held as one total does not move', () => {
    expect(datesplit.workingYearCost?.kind, '[test setup]').toBe('confirmed')
    expect(diffPaths(datesplit, copyOf(datesplit, { id: 'health-premiums', size: 50 }, workingFacts(5)))).toEqual([])
  })

  it('a first year worked until July charges a working year’s cost, and one that stops on January 1 charges none', () => {
    const d = DEV_SEEDS.stopsone
    const stopsIn = (month: number): ScenarioDraft => ({ ...d, people: [{ ...d.people[0]!, plannedStop: { year: d.startCalendarYear, month } }, d.people[1]!] })
    const raises = (plan: ScenarioDraft) => stressBases(plan, buildCandidateParams(buildDateInput(plan)!, 0, 1)).raisesWorkingYear
    expect([stopsIn(7), stopsIn(1)].map(raises)).toEqual([true, false])
  })

  it('a price no year charges is never said to rise: COBRA that is over, or cover the run leaves out', () => {
    const d = DEV_SEEDS.healthcobra
    const other = (plan: ScenarioDraft, params = buildSpineParams(plan)!) => stressBases(plan, params).otherCoverPremiums
    // COBRA at $950 a month and a former employer's plan at $420.
    expect(other(d)).toBe(1_370)
    // Alex stopped at 57 and is 61 now, Sam earlier still: the 18 months are long over, and $420 is all that is charged.
    const old = { ...d, people: [{ ...d.people[0], birthYear: 1965, currentAge: 61, retirementAge: 57 }, { ...d.people[1], retirementAge: 55 }] as unknown as ScenarioDraft['people'] }
    expect(cobraIsOver(old, 0), '[test setup]').toBe(true)
    expect(other(old)).toBe(420)
    const params = buildSpineParams(d)!
    expect(other(d, { ...params, overlay: { ...params.overlay!, enrolledPremium: params.overlay!.enrolledPremium!.map(() => 0) } })).toBeUndefined()
  })

  it('is refused by name where the run charges no health premium, and off its range', () => {
    // Every plan with savings and its health answers in prices some cover, so the run without it is made by hand.
    const params = buildSpineParams(health)!
    const none = planFacts({ ...params, overlay: { ...params.overlay!, healthcareEnabled: false } }, undefined)
    expect(stressOffer(health, 'health-premiums', none)).toEqual({ kind: 'no-health-premiums' })
    expect(stressOffer(health, 'health-premiums', spineFacts(health))).toBeNull()
    for (const size of [0, 5, 110]) expect(applyStress(health, { id: 'health-premiums', size }, spineFacts(health))).toEqual({ ok: false, refusal: { kind: 'size-outside-range', id: 'health-premiums', size } })
  })
})

describe('the subsidy-rules stress: the aca-subsidy lever to current law, where it is a stress at all', () => {
  it('moves the one regime key (the lever’s own write), and nothing else', () => {
    const copy = copyOf(frozen(structuredClone(enhanced)), { id: 'subsidy-rules' })
    expect(diffPaths(enhanced, copy)).toEqual(['enhancedSubsidies'])
    expect('enhancedSubsidies' in copy).toBe(false)
  })

  it('is absent with no years before 65, and refused on a plan already on current law (it could only help there)', () => {
    expect(stressOffer({ ...DEV_SEEDS.retired, enhancedSubsidies: true }, 'subsidy-rules', spineFacts(DEV_SEEDS.retired))).toEqual({ kind: 'no-marketplace-years' })
    expect(stressOffer({ ...DEV_SEEDS.date65, enhancedSubsidies: true }, 'subsidy-rules', workingFacts(5))).toEqual({ kind: 'no-marketplace-years' })
    expect(stressOffer(health, 'subsidy-rules', spineFacts(health))).toEqual({ kind: 'already-current-law' })
    // On COBRA until Medicare, stopped at 64 this year: someone is under 65 and no year has marketplace cover.
    const until65: ScenarioDraft = { ...DEV_SEEDS.healthcobra, enhancedSubsidies: true, health: { ...DEV_SEEDS.healthcobra.health, irmaaMagiSeed: [80_000, 80_000] }, people: [{ ...DEV_SEEDS.healthcobra.people[0]!, birthYear: DEV_SEEDS.healthcobra.startCalendarYear - 64, currentAge: 64, retirementAge: 64 }, DEV_SEEDS.healthcobra.people[1]!] }
    expect(stressOffer(until65, 'subsidy-rules', spineFacts(until65))).toEqual({ kind: 'no-marketplace-years' })
    // Someone is under 65, but on another plan at full price: a refusal of its own.
    const cobra: ScenarioDraft = { ...DEV_SEEDS.healthcobra, enhancedSubsidies: true }
    const nobody: ScenarioDraft = { ...cobra, health: { ...cobra.health, preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 700 }, cobra.health.preMedicareCoverByPerson![1]!] } }
    expect(stressOffer(nobody, 'subsidy-rules', spineFacts(nobody))).toEqual({ kind: 'no-marketplace-cover' })
    expect(stressOffer(cobra, 'subsidy-rules', spineFacts(cobra)), 'COBRA ends on the marketplace').toBeNull()
    expect(stressOffer(enhanced, 'subsidy-rules', spineFacts(enhanced))).toBeNull()
  })
})

describe('the lower-returns stress: the draft as it was, and an edit of the built params lowering each market mean', () => {
  it('lowers the stock and the bond mean by the points, and nothing else; the shared market is never written', () => {
    const shared = structuredClone(productionMarket.value)
    const r = applyStress(frozen(structuredClone(health)), { id: 'lower-returns', size: 2 }, spineFacts(health))
    if (!r.ok || r.editParams === undefined) throw new Error(`[test setup] ${JSON.stringify(r)}`)
    expect(r.draft).toEqual(health)
    const plan = buildSpineParams(health)!
    // The plan's params point at the shared market itself: the edit must copy it, never write it.
    expect(plan.market).toBe(productionMarket.value)
    const stressed = r.editParams(plan)
    // 2 points off each mean, against the market's own figures read before the edit ran.
    expect(stressed.market.stock.mean).toBeCloseTo(shared.stock.mean - 0.02, 12)
    expect(stressed.market.bond.mean).toBeCloseTo(shared.bond.mean - 0.02, 12)
    expect({ ...stressed.market, stock: shared.stock, bond: shared.bond }).toEqual(shared)
    expect([stressed.market.stock.stdDev, stressed.market.bond.stdDev]).toEqual([shared.stock.stdDev, shared.bond.stdDev])
    expect({ ...stressed, market: plan.market, cash: plan.cash }).toEqual(plan)
    expect(productionMarket.value).toEqual(shared)
    expect(plan.market).toEqual(shared)
  })

  it('is offered on every plan, and refuses a size outside its range or off its whole points', () => {
    for (const [seed, facts] of [[health, spineFacts(health)], [DEV_SEEDS.retired, spineFacts(DEV_SEEDS.retired)], [datesplit, workingFacts(5)]] as const) {
      expect(stressOffer(seed, 'lower-returns', facts)).toBeNull()
    }
    const { min, max } = STRESS_RANGES['lower-returns']
    for (const size of [min - 1, max + 1, 1.5]) {
      expect(applyStress(health, { id: 'lower-returns', size }, spineFacts(health))).toEqual({ ok: false, refusal: { kind: 'size-outside-range', id: 'lower-returns', size } })
    }
  })
})

/** `d` with every account's money in bonds and cash (no ticker, so the hand mix is the one the run reads). */
function allBonds(d: ScenarioDraft): ScenarioDraft {
  const accounts = d.enteredAccounts.map(({ ticker: _ticker, ...a }) => ({ ...a, manualBlend: { kind: 'exact' as const, stockPct: 0, bondPct: 80, cashPct: 20 } }))
  return { ...d, enteredAccounts: accounts as unknown as ScenarioDraft['enteredAccounts'] }
}

describe('the market drops: the draft as it was, and one more drop on the run, in its own year', () => {
  it('"now" adds a drop at the plan’s first year, "at retirement" at the stop offset; the params are otherwise untouched', () => {
    const plan = buildSpineParams(health)!
    expect(plan.stockShocks).toBeUndefined()
    const now = applyStress(frozen(structuredClone(health)), { id: 'drop-now', size: 20 }, spineFacts(health))
    if (!now.ok || now.editParams === undefined) throw new Error(`[test setup] ${JSON.stringify(now)}`)
    expect(now.draft).toEqual(health)
    const dropped = now.editParams(plan)
    expect(dropped.stockShocks).toEqual([{ year: 0, drop: 0.2 }])
    expect({ ...dropped, stockShocks: undefined }).toEqual({ ...plan, stockShocks: undefined })
    // A working plan's facts put "at retirement" in its stop year; the size is a percent of the stocks held.
    const later = applyStress(datesplit, { id: 'drop-at-retirement', size: 35 }, workingFacts(7))
    if (!later.ok || later.editParams === undefined) throw new Error(`[test setup] ${JSON.stringify(later)}`)
    expect(later.draft).toBe(datesplit)
    expect(later.editParams(plan).stockShocks).toEqual([{ year: 7, drop: 0.35 }])
  })

  it('appends to a list the params already carry, never writing it', () => {
    const carried = frozen({ ...buildSpineParams(health)!, stockShocks: [{ year: 0, drop: 0.2 }] })
    const r = applyStress(datesplit, { id: 'drop-at-retirement', size: 20 }, workingFacts(3))
    if (!r.ok || r.editParams === undefined) throw new Error('[test setup]')
    expect(r.editParams(carried).stockShocks).toEqual([{ year: 0, drop: 0.2 }, { year: 3, drop: 0.2 }])
    expect(carried.stockShocks).toEqual([{ year: 0, drop: 0.2 }])
  })

  it('a run holding no stocks refuses both drops, each by its own id (a real compile: every account in bonds and cash)', () => {
    const bonds = allBonds(health)
    const facts = spineFacts(bonds)
    expect(facts.stockWeight).toBe(0)
    expect(stressOffer(bonds, 'drop-now', facts)).toEqual({ kind: 'no-stocks', id: 'drop-now' })
    // No stocks comes first: "at retirement" never points to a "now" that is refused too.
    expect(stressOffer(bonds, 'drop-at-retirement', facts)).toEqual({ kind: 'no-stocks', id: 'drop-at-retirement' })
    expect(stressOffer(datesplit, 'drop-at-retirement', workingFacts(5, 0))).toEqual({ kind: 'no-stocks', id: 'drop-at-retirement' })
    // A mix with any stocks is offered "now", on either route.
    expect(spineFacts(health).stockWeight).toBeGreaterThan(0)
    expect(stressOffer(health, 'drop-now', spineFacts(health))).toBeNull()
    expect(stressOffer(datesplit, 'drop-now', workingFacts(5))).toBeNull()
  })

  it('"at retirement" is refused where nobody works (no stop year) and where the stop year is the plan’s first; offered after it', () => {
    expect(stressOffer(health, 'drop-at-retirement', spineFacts(health))).toEqual({ kind: 'no-work-years' })
    expect(stressOffer(datesplit, 'drop-at-retirement', workingFacts(0))).toEqual({ kind: 'stops-this-year' })
    expect(applyStress(datesplit, { id: 'drop-at-retirement', size: 20 }, workingFacts(0))).toEqual({ ok: false, refusal: { kind: 'stops-this-year' } })
    expect(stressOffer(datesplit, 'drop-at-retirement', workingFacts(1))).toBeNull()
  })

  it('refuses a size outside its range or off its whole percents', () => {
    for (const id of ['drop-now', 'drop-at-retirement'] as const) {
      const { min, max, start } = STRESS_RANGES[id]
      expect([min, max, start]).toEqual([5, 50, 20])
      for (const size of [min - 5, max + 5, 12.5]) {
        expect(applyStress(datesplit, { id, size }, workingFacts(5))).toEqual({ ok: false, refusal: { kind: 'size-outside-range', id, size } })
      }
    }
  })
})

describe('a longer life: the draft as it was, and the years added to every drawn lifespan on the run', () => {
  it('sets the shift on the built params and nothing else; offered on every plan; refuses a size off its range', () => {
    const plan = buildSpineParams(health)!
    const r = applyStress(frozen(structuredClone(health)), { id: 'longer-life', size: 5 }, spineFacts(health))
    if (!r.ok || r.editParams === undefined) throw new Error(`[test setup] ${JSON.stringify(r)}`)
    expect(r.draft).toEqual(health)
    const longer = r.editParams(plan)
    expect(longer.lifespanShiftYears).toBe(5)
    expect({ ...longer, lifespanShiftYears: undefined }).toEqual({ ...plan, lifespanShiftYears: undefined })
    expect(plan.lifespanShiftYears).toBeUndefined()
    // Every run intake builds samples lifespans, so every plan has one to lengthen.
    expect(plan.longevityMode).toBe('sampled')
    for (const [seed, facts] of [[health, spineFacts(health)], [DEV_SEEDS.retired, spineFacts(DEV_SEEDS.retired)], [datesplit, workingFacts(5)]] as const) {
      expect(stressOffer(seed, 'longer-life', facts)).toBeNull()
    }
    expect([STRESS_RANGES['longer-life'].min, STRESS_RANGES['longer-life'].max, STRESS_RANGES['longer-life'].start]).toEqual([1, 10, 5])
    for (const size of [0, 11, 2.5]) {
      expect(applyStress(health, { id: 'longer-life', size }, spineFacts(health))).toEqual({ ok: false, refusal: { kind: 'size-outside-range', id: 'longer-life', size } })
    }
  })
})

describe('higher taxes: the draft as it was, and every tax rate times 1 plus the share on the run', () => {
  it('sets the factor on the built params and nothing else; offered on every plan; refuses a size off its range', () => {
    const plan = buildSpineParams(health)!
    const r = applyStress(frozen(structuredClone(health)), { id: 'higher-taxes', size: 20 }, spineFacts(health))
    if (!r.ok || r.editParams === undefined) throw new Error(`[test setup] ${JSON.stringify(r)}`)
    expect(r.draft).toEqual(health)
    const taxed = r.editParams(plan)
    expect(taxed.taxRateFactor).toBe(1.2)
    expect({ ...taxed, taxRateFactor: undefined }).toEqual({ ...plan, taxRateFactor: undefined })
    expect(plan.taxRateFactor).toBeUndefined()
    // Every size the slider allows is a factor the engine admits (its convergence proof stops at 1.2), and 20 is the top.
    expect([STRESS_RANGES['higher-taxes'].min, STRESS_RANGES['higher-taxes'].max, STRESS_RANGES['higher-taxes'].start]).toEqual([5, 20, 20])
    for (let size = STRESS_RANGES['higher-taxes'].min; size <= STRESS_RANGES['higher-taxes'].max; size += STRESS_RANGES['higher-taxes'].step) {
      const run = applyStress(health, { id: 'higher-taxes', size }, spineFacts(health))
      if (!run.ok || run.editParams === undefined) throw new Error(`[test] ${size}`)
      expect(validateParams(run.editParams(plan)), `size ${size}`).toBeNull()
      expect(run.editParams(plan).taxRateFactor).toBeLessThanOrEqual(ENGINE_MAX_TAX_RATE_FACTOR)
    }
    for (const [seed, facts] of [[health, spineFacts(health)], [DEV_SEEDS.retired, spineFacts(DEV_SEEDS.retired)], [datesplit, workingFacts(5)]] as const) {
      expect(stressOffer(seed, 'higher-taxes', facts)).toBeNull()
    }
    for (const size of [0, 25, 12.5]) {
      expect(applyStress(health, { id: 'higher-taxes', size }, spineFacts(health))).toEqual({ ok: false, refusal: { kind: 'size-outside-range', id: 'higher-taxes', size } })
    }
  })

  it('the facts read the BUILT overlay’s state, roster-filtered: NC priced, an unpriced state none', () => {
    expect(spineFacts(DEV_SEEDS.healthnc).pricedState).toBe('NC')
    expect(spineFacts(health).pricedState).toBe(buildSpineParams(health)!.overlay?.retirementState === 'NC' ? 'NC' : undefined)
    expect(spineFacts({ ...health, retirementState: 'elsewhere' }).pricedState).toBeUndefined()
  })
})

describe('Combined: every chosen stress at once', () => {
  it('carries the tax factor beside the market edits and a longer life, each touching only its own field', () => {
    const plan = buildSpineParams(health)!
    const r = applyStresses(health, [{ id: 'lower-returns', size: 1 }, { id: 'higher-taxes', size: 15 }, { id: 'longer-life', size: 3 }], spineFacts(health))
    if (!r.ok || r.editParams === undefined) throw new Error(`[test setup] ${JSON.stringify(r)}`)
    const composed = r.editParams(plan)
    expect(composed.taxRateFactor).toBe(1.15)
    expect(composed.lifespanShiftYears).toBe(3)
    expect(composed.market.stock.mean).toBeCloseTo(plan.market.stock.mean - 0.01, 12)
  })

  it('carries both drops, each in its own year, after the market edits', () => {
    const choices: StressChoice[] = [{ id: 'drop-at-retirement', size: 30 }, { id: 'lower-returns', size: 2 }, { id: 'drop-now', size: 20 }]
    const r = applyStresses(datesplit, choices, workingFacts(6))
    if (!r.ok || r.editParams === undefined) throw new Error('[test setup]')
    const plan = buildSpineParams(health)!
    const all = r.editParams(plan)
    expect(all.stockShocks).toEqual([{ year: 0, drop: 0.2 }, { year: 6, drop: 0.3 }])
    expect(all.market.stock.mean).toBeCloseTo(plan.market.stock.mean - 0.02, 12)
    expect({ ...all, market: plan.market, cash: plan.cash, stockShocks: undefined }).toEqual({ ...plan, stockShocks: undefined })
  })

  it('composes in an order holding every stress once', () => {
    expect([...STRESS_COMPOSITION_ORDER].sort()).toEqual([...STRESS_IDS].sort())
  })

  it('carries a draft stress and a params edit together: the draft writer’s fields, and the edit beside them', () => {
    const r = applyStresses(health, [{ id: 'lower-returns', size: 1 }, { id: 'social-security', size: 20 }], spineFacts(health))
    if (!r.ok || r.editParams === undefined) throw new Error('[test setup] refused, or no edit')
    expect(r.draft).toEqual(copyOf(health, { id: 'social-security', size: 20 }))
    const plan = buildSpineParams(r.draft)!
    const stressed = r.editParams(plan)
    expect(stressed.market.stock.mean).toBeCloseTo(productionMarket.value.stock.mean - 0.01, 12)
    expect({ ...stressed, market: plan.market, cash: plan.cash }).toEqual(plan)
    // With no params stress chosen, Combined carries no edit at all.
    const drafts = applyStresses(health, [{ id: 'social-security', size: 20 }, { id: 'out-of-pocket', size: 50 }], spineFacts(health))
    expect(drafts.ok && 'editParams' in drafts).toBe(false)
  })

  it('is the writers composed, each field its own writer’s', () => {
    const choices: StressChoice[] = [{ id: 'subsidy-rules' }, { id: 'out-of-pocket', size: 50 }, { id: 'social-security', size: 20 }]
    const r = applyStresses(frozen(structuredClone(enhanced)), choices, spineFacts(enhanced))
    if (!r.ok) throw new Error('[test setup] refused')
    const each = copyOf(copyOf(copyOf(enhanced, choices[2]!), choices[1]!), choices[0]!)
    expect(r.draft).toEqual(each)
    expect(diffPaths(enhanced, r.draft).sort()).toEqual(['annualSpendingReal', 'enhancedSubsidies', 'health.oopMedicalAnnual', 'people.0.pia', 'people.1.pia'])
  })

  it('refuses by name when one chosen stress cannot run', () => {
    expect(applyStresses(health, [{ id: 'social-security', size: 20 }, { id: 'subsidy-rules' }], spineFacts(health))).toEqual({ ok: false, refusal: { kind: 'already-current-law' } })
  })
})

describe('the higher-inflation stress (the engine-stresses plan’s U6): the run’s shift and its market, and the build option', () => {
  const inflation = productionMarket.value.inflation.mean
  it('sets the run’s shift, and moves each real mean so the nominal return it stood for holds; spreads and correlation stay', () => {
    const shared = structuredClone(productionMarket.value)
    const r = applyStress(frozen(structuredClone(health)), { id: 'higher-inflation', size: 2 }, spineFacts(health))
    if (!r.ok || r.editParams === undefined) throw new Error(`[test setup] ${JSON.stringify(r)}`)
    expect(r.draft).toEqual(health)
    expect(r.inflationShift).toBe(0.02)
    const plan = buildSpineParams(health)!
    const stressed = r.editParams(plan)
    expect(stressed.inflationShift).toBe(0.02)
    expect(stressed.market.stock.mean).toBeCloseTo(((1 + shared.stock.mean) * (1 + inflation)) / (1 + inflation + 0.02) - 1, 12)
    expect(stressed.market.bond.mean).toBeCloseTo(((1 + shared.bond.mean) * (1 + inflation)) / (1 + inflation + 0.02) - 1, 12)
    expect({ ...stressed.market, stock: shared.stock, bond: shared.bond }).toEqual(shared)
    expect([stressed.market.stock.stdDev, stressed.market.bond.stdDev]).toEqual([shared.stock.stdDev, shared.bond.stdDev])
    expect({ ...stressed, market: plan.market, cash: plan.cash, inflationShift: undefined }).toEqual({ ...plan, inflationShift: undefined })
    expect(productionMarket.value).toEqual(shared)
    expect(validateParams(stressed)).toBeNull()
  })

  it('is offered on every plan, and refuses a size outside 1 to 3 points or off its whole points', () => {
    for (const [seed, facts] of [[health, spineFacts(health)], [DEV_SEEDS.retired, spineFacts(DEV_SEEDS.retired)], [datesplit, workingFacts(5)]] as const) {
      expect(stressOffer(seed, 'higher-inflation', facts)).toBeNull()
    }
    expect(STRESS_RANGES['higher-inflation']).toEqual({ min: 1, max: 3, step: 1, start: 1 })
    for (const size of [0, 4, 1.5]) {
      expect(applyStress(health, { id: 'higher-inflation', size }, spineFacts(health))).toEqual({ ok: false, refusal: { kind: 'size-outside-range', id: 'higher-inflation', size } })
    }
  })

  it('in Combined composes after lower returns (KTD9): the points off first, then inflation’s form on the result; the build option rides', () => {
    const plan = buildSpineParams(health)!
    const r = applyStresses(health, [{ id: 'higher-inflation', size: 1 }, { id: 'lower-returns', size: 2 }, { id: 'higher-taxes', size: 20 }], spineFacts(health))
    if (!r.ok || r.editParams === undefined) throw new Error('[test setup]')
    expect(r.inflationShift).toBe(0.01)
    const all = r.editParams(plan)
    expect(all.market.stock.mean).toBeCloseTo(((1 + plan.market.stock.mean - 0.02) * (1 + inflation)) / (1 + inflation + 0.01) - 1, 12)
    expect(all.inflationShift).toBe(0.01)
    expect(all.taxRateFactor).toBe(1.2)
    // With no inflation chosen, Combined carries no build option.
    const none = applyStresses(health, [{ id: 'lower-returns', size: 1 }], spineFacts(health))
    expect(none.ok && 'inflationShift' in none).toBe(false)
  })

  it('the build option starts after the plan’s own build year: on a plan built the year after the price index’s anchor, the HSA’s year-0 ceiling is the plan’s own and falls faster from year 1', () => {
    const S = 0.03
    const trend = medicareCostTrend.value
    const built = trend.anchorYear + 1
    const seed = DEV_SEEDS.tablewidest
    const draft: ScenarioDraft = {
      ...seed,
      startCalendarYear: built,
      people: seed.people.map((p) => ({ ...p, birthYear: p.birthYear! + 1 })) as unknown as ScenarioDraft['people'],
      // The 56-year-old's own HSA, paid in past its ceiling with no employer dollar, so each year's deposit IS that year's
      // ceiling: the family limit plus the $1,000 age-55 catch-up, a figure the law fixes in dollars.
      enteredAccounts: seed.enteredAccounts.map((a) => (a.kind === 'hsa' ? { ...a, ownerIndex: 0, annualContribution: 20_000, hsaEmployerAnnual: 0 } : a)),
    }
    const leftOver = { fromPlan: undefined }
    const noDate = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
    const NO_DATE = { kind: 'dates', floor: noDate, lifestyle: noDate, tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1 } as DateSearchOutcome
    const hsa = (inflationShift?: number): readonly number[] => {
      // A date plan whose search found no date builds at the stop-year lever's offset: five working years here.
      const base = buildTableBase(draft, NO_DATE, 'entered', { leftOver, offsetYears: 5, ...(inflationShift !== undefined ? { inflationShift } : {}) })
      if (base.kind !== 'run') throw new Error(`[test setup] no run (${base.reason})`)
      return base.params.overlay!.accumulation!.contributionsByPerson[0]!.hsa!
    }
    const law = hsa()
    const shifted = hsa(S)
    // Year 0 is the build year: the price rise into it is behind the household, so the stress copy's ceiling is the plan's.
    expect(law[0]).toBeLessThan(20_000)
    expect(shifted[0]).toBe(law[0])
    // The plan's dollars are its build year's, so its catch-up starts at the printed $1,000. Year 1 is the first year prices
    // reach it and the first the shift reaches: the catch-up alone loses the value, by its closed form.
    const r = trend.cpiNearTermAvg
    expect(law[1]! - shifted[1]!).toBeCloseTo(1_000 / (1 + r) - 1_000 / (1 + r + S), 6)
    expect(law[0]! - law[1]!).toBeCloseTo(1_000 - 1_000 / (1 + r), 6)
  })

  it('the build option shrinks every dollar figure intake fixes in dollars, by its closed form, and writes no engine field', () => {
    const S = 0.01
    const start = DEV_SEEDS.budget.startCalendarYear!
    const trend = medicareCostTrend.value
    const edge = trend.anchorYear + trend.premiums.length
    const level = (calendar: number): number =>
      calendar <= trend.anchorYear
        ? 1
        : Math.pow(1 + trend.cpiNearTermAvg + S, Math.min(calendar, edge) - trend.anchorYear) * Math.pow(1 + trend.cpiUltimate + S, Math.max(0, calendar - edge))
    const age0 = DEV_SEEDS.budget.people[0].currentAge!
    const draft: ScenarioDraft = {
      ...DEV_SEEDS.budget,
      incomeStreams: [
        { ownerIndex: 0, type: 'pension', annualRealToday: 20_000, startAge: age0, colaMode: 'nominal-flat', survivorPct: 0 },
        { ownerIndex: 0, type: 'annuity', annualRealToday: 10_000, startAge: age0, colaMode: 'fixed-pct', colaPct: 0.02, survivorPct: 0, qualified: true },
      ],
      budget: DEV_SEEDS.budget.budget!.map((l, i) => (i === 0 ? { ...l, growthRate: 0 } : i === 1 ? { ...l, growthRate: 0.15 } : l)),
      oneTimeInflows: [
        { id: 'sale', kind: 'homeSale', name: 'Selling the house', year: start + 5, amountReal: 300_000, soldForReal: 900_000, paidDollars: 250_000, mainHome: true },
      ],
    }
    const leftOver = { fromPlan: undefined }
    const lawBase = buildTableBase(draft, undefined, 'entered', { leftOver })
    const shiftedBase = buildTableBase(draft, undefined, 'entered', { leftOver, inflationShift: S })
    if (lawBase.kind !== 'run' || shiftedBase.kind !== 'run') throw new Error('[test setup] no run')
    const law = lawBase.params
    const shifted = shiftedBase.params
    // No engine field: the stress's params edit sets the run's shift, never the build.
    expect(shifted.inflationShift).toBeUndefined()
    // A pension with no raise loses value at the market's inflation plus the shift; a fixed raise stays as entered.
    const t = 10
    const flatShifted = 20_000 * Math.pow(1 / (1 + inflation + S), t)
    const raisedShifted = 10_000 * Math.pow((1 + 0.02) / (1 + inflation + S), t)
    expect(shifted.overlay!.income!.incomeByPerson[0]!.grossFull![t]).toBeCloseTo(flatShifted + raisedShifted, 6)
    expect(law.overlay!.income!.incomeByPerson[0]!.grossFull![t]).toBeCloseTo(20_000 * Math.pow(1 / (1 + inflation), t) + 10_000 * Math.pow(1.02 / (1 + inflation), t), 6)
    // A line at the same dollar amount takes the shifted deflator; a line at its own rate keeps its unstressed factors
    // (and a 15% line throws nothing).
    const rated = (p: typeof law) => p.budget!.rated!
    expect(rated(shifted)[0]!.factorByT[t]).toBeCloseTo(1 / level(start + t), 9)
    expect(rated(shifted)[1]!.factorByT).toEqual(rated(law)[1]!.factorByT)
    expect(rated(law)[0]!.factorByT[t]).toBeGreaterThan(rated(shifted)[0]!.factorByT[t]!)
    // A home sale's price paid and exclusion are fixed dollars: its deflator is the shifted level of its year.
    expect(shifted.overlay!.oneTimeInflows![0]!.homeSale!.deflator).toBeCloseTo(level(start + 5), 9)
    expect(law.overlay!.oneTimeInflows![0]!.homeSale!.deflator).toBeLessThan(shifted.overlay!.oneTimeInflows![0]!.homeSale!.deflator)
  })
})
