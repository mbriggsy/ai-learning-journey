/**
 * Nothing from a retirement account before 59½ — U3 of `docs/plans/features/separate-stops-build-spec.md` (its D6 and D7).
 *
 * The couple: Alex is 57 and Sam is 61 in 2026, both retired, with no pay and no Social Security. $50,000 is in a brokerage
 * account at cost, $300,000 in Alex's pre-tax accounts, $100,000 in Sam's, and $200,000 in Alex's Roth. They spend $30,000.
 * Alex turns 60 in year 3. By hand, year 0 drawn in proportion: the open money is the brokerage account's 50,000 and Sam's
 * 100,000, so a third of the need comes from the first and two thirds from the second: $10,000 and $20,000. The 20,000 of
 * income sits under the 2026 joint standard deduction of $32,200 (Rev. Proc. 2025-32) and the brokerage draw has no gain,
 * so the year owes no tax.
 */
import { describe, expect, it } from 'vitest'
import { simulate, steadyFuture, type SimOutput } from '@engine/simulate'
import { retirementHeldAt } from '@engine/taxOverlay'
import { validationMarket } from '@engine/reference/methodology'
import type { DrawdownPolicy, OverlayParams, PersonInputs, SimulationParams } from '@shared/model'

const H = 6
const retired = (sex: 'male' | 'female', age: number): PersonInputs => ({
  sex, currentAge: age, birthYear: 2026 - age, retirementAge: age, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 67,
})
const HOLD: NonNullable<OverlayParams['retirementHold']> = { rothOwners: [true, false] }

interface Over {
  readonly ages?: readonly [number, number]
  readonly hold?: NonNullable<OverlayParams['retirementHold']>
  readonly policy?: DrawdownPolicy
  readonly taxable?: number
  readonly pretax?: readonly [number, number]
  readonly overlay?: Partial<OverlayParams>
}
const paramsOf = (o: Over = {}): SimulationParams => {
  const taxable = o.taxable ?? 50_000
  const pretaxByPerson = o.pretax ?? [300_000, 100_000]
  const pretax = pretaxByPerson[0] + pretaxByPerson[1]
  const [a, b] = o.ages ?? [57, 61]
  return {
    initialPortfolio: taxable + pretax + 200_000,
    annualSpendingReal: 30_000,
    stockWeight: 0.5,
    people: [retired('female', a), retired('male', b)],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: o.policy ?? 'proportional',
    ...(o.policy === 'custom' ? { drawdownOrder: ['roth', 'pretax', 'taxable'] as const } : {}),
    market: validationMarket.value,
    paths: 50,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: 2026,
      buckets: { taxable, pretax, roth: 200_000 },
      pretaxByPerson,
      initialTaxableBasis: taxable,
      filing: 'mfj',
      ...(o.hold !== undefined ? { retirementHold: o.hold } : {}),
      ...o.overlay,
    },
  }
}
const dist = (out: SimOutput) => {
  if (out.indeterminate || out.infeasible) throw new Error(`unexpected: ${out.reason}`)
  return out.distribution
}
const rowsOf = (p: SimulationParams) => dist(simulate({ ...p, paths: 1 }, 7, { namedFuture: steadyFuture(p), ledgerRows: true })).ledgerRows!
const reasonOf = (p: SimulationParams): string | null => {
  const out = simulate(p, 7)
  return out.indeterminate ? out.reason : null
}

describe('a year before the younger owner turns 60', () => {
  it('is paid from the open money alone: $10,000 from the brokerage account, $20,000 from Sam, no tax', () => {
    const year0 = rowsOf(paramsOf({ hold: HOLD }))[0]!
    expect(year0.draw.taxable).toBeCloseTo(10_000, 6)
    expect(year0.draw.pretax).toBeCloseTo(20_000, 6)
    expect(year0.draw.roth).toBe(0)
    expect(year0.pretaxDrawByPerson![0]).toBe(0)
    expect(year0.pretaxDrawByPerson![1]).toBeCloseTo(20_000, 6)
    expect(year0.taxPaid).toBeCloseTo(0, 6)
  })

  it.each<DrawdownPolicy>(['proportional', 'taxable-first', 'pre-tax-first', 'bracket-fill', 'custom'])(
    '%s never draws held money in years 0 to 2',
    (policy) => {
      const rows = rowsOf(paramsOf({ hold: HOLD, policy }))
      expect(rows).toHaveLength(H)
      for (const r of rows.slice(0, 3)) {
        expect(r.pretaxDrawByPerson![0], `year ${r.t}`).toBe(0)
        expect(r.draw.roth, `year ${r.t}`).toBe(0)
        expect(r.earlyPretaxDraw, `year ${r.t}`).toBe(false)
        expect(r.ranOut, `year ${r.t}`).toBe(false)
      }
    },
  )

  it('drawn in proportion, her accounts open in year 3, the year she turns 60', () => {
    const year3 = rowsOf(paramsOf({ hold: HOLD }))[3]!
    expect(year3.pretaxDrawByPerson![0]).toBeGreaterThan(0)
    expect(year3.draw.roth).toBeGreaterThan(0)
  })

  it('the same couple with no hold draws on both in year 0, so the arms above can fail', () => {
    const year0 = rowsOf(paramsOf())[0]!
    expect(year0.pretaxDrawByPerson![0]).toBeGreaterThan(0)
    expect(year0.draw.roth).toBeGreaterThan(0)
  })

  it('with every account held, income left over pays a conversion’s tax: the year does not run out', () => {
    // Both 57, a $100,000 pension, $30,000 spent, $30,000 converted, no brokerage money. 2026 tables: $130,000 less $32,200 =
    // $97,800 taxed: $2,480 + 12% of $73,000 = $11,240. Left: $70,000 − $11,240 = $58,760.
    const flat = Array.from({ length: H }, () => 100_000)
    const income = { incomeByPerson: [{ grossFull: flat, taxableFull: flat }, {}] }
    const year0 = rowsOf(paramsOf({ ages: [57, 57], hold: { rothOwners: [true, true] }, taxable: 0, overlay: { conversions: [30_000], income } }))[0]!
    expect(year0.ranOut).toBe(false)
    expect(year0.draw).toEqual({ taxable: 0, pretax: 0, roth: 0 })
    expect(year0.taxPaid).toBeCloseTo(11_240, 2)
    expect(year0.incomeNotKept).toBeCloseTo(58_760, 1)
    // Uneven brokerage balances under the $3,600 the conversion adds: each is drawn to $0 and the income pays the rest. A
    // rounding in that split once read some of these years as run out.
    for (let taxable = 100.0859135679; taxable < 1_700; taxable += 41.9973) {
      const r = rowsOf(paramsOf({ ages: [57, 57], hold: { rothOwners: [true, true] }, taxable, overlay: { conversions: [30_000], income } }))[0]!
      expect([r.ranOut, r.draw.taxable], `$${taxable}`).toEqual([false, taxable])
    }
    // On a plan that saves what is left, the part that stepped in is not saved too: $58,760 lands in taxable, and beside
    // $1,000 of brokerage money, all of it drawn, what is saved and the tax come to the $70,000 and that $1,000.
    const saving = (taxable: number) => rowsOf(paramsOf({ ages: [57, 57], hold: { rothOwners: [true, true] }, taxable, overlay: { conversions: [30_000], income, retiredIncomeSaved: true } }))[0]!
    const none = saving(0)
    expect([none.ranOut, none.incomeNotKept]).toEqual([false, 0])
    expect(none.incomeSaved).toBeCloseTo(58_760, 1)
    expect(none.end.taxable).toBeCloseTo(58_760, 1)
    const some = saving(1_000)
    expect(some.draw.taxable).toBe(1_000)
    expect(some.incomeSaved! + some.taxPaid).toBeCloseTo(71_000, 1)
    expect(some.end.taxable).toBeCloseTo(some.incomeSaved!, 6)
  })

  it('a conversion still moves held money, and what it moves stays held', () => {
    const year0 = rowsOf(paramsOf({ hold: HOLD, overlay: { conversions: [12_000] } }))[0]!
    expect(year0.conversion).toBe(12_000)
    expect(year0.pretaxDrawByPerson![0]).toBe(0)
    expect(year0.draw.roth).toBe(0)
  })

  it('a conversion shuts a pot that was open: the Roth is all Sam’s until Alex’s money lands in it', () => {
    const sams = { rothOwners: [false, true] }
    const open = rowsOf(paramsOf({ hold: sams }))
    const shut = rowsOf(paramsOf({ hold: sams, overlay: { conversions: [12_000] } }))
    for (const t of [0, 1, 2]) {
      expect(open[t]!.draw.roth, `no conversion, year ${t}`).toBeGreaterThan(0)
      expect(shut[t]!.draw.roth, `converted in year 0, year ${t}`).toBe(0)
    }
    expect(shut[3]!.draw.roth, 'the year Alex turns 60').toBeGreaterThan(0)
  })

  it('a conversion of Sam’s money alone leaves Sam’s pot open', () => {
    const rows = rowsOf(paramsOf({ hold: { rothOwners: [false, true] }, pretax: [0, 400_000], overlay: { conversions: [12_000] } }))
    for (const t of [0, 1, 2]) expect(rows[t]!.draw.roth, `year ${t}`).toBeGreaterThan(0)
  })
})

describe('when the open money is not enough', () => {
  const thin = { taxable: 20_000, pretax: [400_000, 0] as const }

  it('the future fails in that year: $20,000 open against $30,000 of spending, with $600,000 held', () => {
    const held = dist(simulate(paramsOf({ ...thin, hold: HOLD }), 7))
    expect(held.survivalFraction).toBe(0)
    expect(held.depletionYears.every((y) => y === 0)).toBe(true)
  })

  it('its last row says what is still held: $400,000 pre-tax and the $200,000 Roth pot, converted or not', () => {
    for (const overlay of [{}, { conversions: [12_000] }]) {
      const last = rowsOf(paramsOf({ ...thin, hold: HOLD, overlay })).at(-1)!
      expect([last.t, last.ranOut]).toEqual([0, true])
      expect(last.heldAtRunOut).toBeCloseTo(600_000, 6)
    }
  })

  it('and a run-out that holds nothing carries no such figure', () => {
    const last = rowsOf({ ...paramsOf(thin), annualSpendingReal: 900_000 }).at(-1)!
    expect(last.ranOut).toBe(true)
    expect('heldAtRunOut' in last).toBe(false)
  })

  it('and lasts where nothing is held', () => {
    expect(dist(simulate(paramsOf(thin), 7)).survivalFraction).toBe(1)
  })
})

describe('where the hold has nothing to do, the run is the run without it', () => {
  it('both are 60 or over', () => {
    const ages = [60, 64] as const
    expect(dist(simulate(paramsOf({ ages, hold: HOLD }), 7))).toEqual(dist(simulate(paramsOf({ ages }), 7)))
  })

  it('the brokerage account pays for every year before she turns 60', () => {
    const rich = { taxable: 1_000_000, policy: 'taxable-first' as const }
    expect(dist(simulate(paramsOf({ ...rich, hold: HOLD }), 7))).toEqual(dist(simulate(paramsOf(rich), 7)))
  })
})

describe('whose money is shut, by year and by who is living', () => {
  const people = [{ birthYear: 1969 }, { birthYear: 1965 }] as unknown as Parameters<typeof retirementHeldAt>[0]
  const at = (t: number, alive: boolean[], rothOwners = [true, false]) => retirementHeldAt(people, alive, rothOwners, 2026, t)

  it('opens in the year the owner turns 60, not the year they turn 59', () => {
    expect(at(2, [true, true])).toEqual({ owners: [true, false], roth: true })
    expect(at(3, [true, true])).toBeUndefined()
  })

  it('the Roth pot stays open while its only owner is past 60 and the other is not', () => {
    expect(at(0, [true, true], [false, true])).toEqual({ owners: [true, false], roth: false })
  })

  // 26 U.S.C. §72(t)(2)(A)(ii): money paid on or after the owner's death owes no 10% tax.
  it('a survivor under 60 holds their own alone, never what the other left; a survivor past 60 holds nothing', () => {
    expect(at(0, [true, false], [false, true])).toEqual({ owners: [true, false], roth: false })
    expect(at(0, [true, false], [true, true])).toEqual({ owners: [true, false], roth: true })
    expect(at(0, [false, true])).toBeUndefined()
  })
})

describe('the money of the one who has died', () => {
  // Alex, 57, and Sam, 61. Sam dies next year: the score just under 1 is the earliest death the life table has.
  const p: SimulationParams = { ...paramsOf({ hold: HOLD, taxable: 1_000 }), longevityMode: 'sampled' }
  const future = { ...steadyFuture(p), longevityU: [0.01, 0.999999] }
  const rows = dist(simulate({ ...p, paths: 1 }, 7, { namedFuture: future, ledgerRows: true })).ledgerRows!

  it('pays the one left before they turn 60, while their own stays shut', () => {
    expect(rows[1]!.draw.pretax).toBeGreaterThan(20_000) // $22,500 of spending on their own, all of it from what Sam left
    expect(rows[1]!.ranOut).not.toBe(true)
    expect(rows[1]!.draw.roth).toBe(0) // Alex's own Roth stays shut
    expect(rows.length).toBeGreaterThan(4)
  })
})

it('what the one left converts from the late one’s money is their own Roth money, shut until they turn 60', () => {
  // Alex, 52, has no pre-tax money; Sam, 61, dies next year and leaves $600,000. $50,000 a year is converted. Alex turns 60 in year 8.
  const p: SimulationParams = { ...paramsOf({ ages: [52, 61], hold: { rothOwners: [false, false] }, taxable: 20_000, pretax: [0, 600_000], overlay: { buckets: { taxable: 20_000, pretax: 600_000, roth: 0 }, conversions: [0, 50_000, 50_000, 50_000, 50_000, 50_000] } }), initialPortfolio: 620_000, longevityMode: 'sampled', maxHorizonYears: 12 }
  const rows = dist(simulate({ ...p, paths: 1 }, 7, { namedFuture: { ...steadyFuture(p), longevityU: [0.01, 0.999999] }, ledgerRows: true })).ledgerRows!
  expect(rows[1]!.conversion, '[non-vacuity] it converts').toBeGreaterThan(40_000)
  expect(rows.slice(1, 8).map((r) => [r.draw.roth, r.ranOut])).toEqual(new Array(7).fill([0, false]))
  expect(rows[7]!.start.roth).toBeGreaterThan(200_000)
  expect(rows.slice(1, 8).some((r) => r.rolledOver), 'still in Sam’s name').toBe(false)
  expect(rows[8]!.rolledOver).toBe(true)
})

describe('what is refused', () => {
  it('a hold with no per-owner split', () => {
    const p = paramsOf({ hold: HOLD })
    const { pretaxByPerson: _p, ...overlay } = p.overlay!
    expect(reasonOf({ ...p, overlay })).toMatch(/retirementHold needs pretaxByPerson/)
  })

  it('a Roth owner list that does not match the people', () => {
    expect(reasonOf(paramsOf({ hold: { rothOwners: [true] } }))).toMatch(/one yes or no per person/)
  })
})
