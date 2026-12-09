/**
 * The engine-stresses plan's U4 (KTD4, R6): a longer life. Every person's drawn death moves `lifespanShiftYears` later,
 * capped at the life table's last age, once, before any reader of the death offsets; the draws themselves never move.
 *
 * Two independent paths to the expected answer (DND 012), neither through the shift's own code:
 *  - BY HAND on a flat market: a single person's money falls by the spending each year the path runs, so its end balance
 *    names the path's last year, which must be the drawn death plus N, or the cap, worked out here.
 *  - BY EQUIVALENCE on a real couple's plan (`health`: tax, Social Security, survivor benefit, filing, spending): a run
 *    shifted by N on chosen lifespan scores must equal, year row for year row, an UNshifted run whose scores put each death
 *    exactly where the shift does. Every reader then reads the same deaths, the survivor included, so a reader the shift
 *    missed (one that still read the drawn death) breaks the equality.
 */
import { describe, expect, it } from 'vitest'
import { buildDraws, simulate, steadyFuture, validateParams, type SimOutput } from '@engine/simulate'
import { sampleDeathYearOffset, type LongevityPerson } from '@engine/longevity'
import { SURVIVAL_MAX_AGE, survivalProbability } from '@engine/reference/mortality'
import type { PersonInputs, SimulationParams } from '@shared/model'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

const MALE_112: PersonInputs = { sex: 'male', currentAge: 112, birthYear: 1950, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 }

/** A flat, zero-return market: every year's return is exactly 0, so a balance falls by the spending and nothing else. */
function flatSingle(over: Partial<SimulationParams> = {}): SimulationParams {
  return {
    initialPortfolio: 1000,
    annualSpendingReal: 10,
    stockWeight: 0.5,
    people: [MALE_112],
    survivorSpendingRatio: 1,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 64,
    maxHorizonYears: SURVIVAL_MAX_AGE - 112 + 1,
    longevityMode: 'sampled',
    ...over,
  }
}

const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution
}

/** The score that puts `person`'s death at offset `d`: the life table's chance of living to `age + d`, given alive now
 *  (the draw dies at the first age whose chance falls to the score). Checked against the sampler, fail-loud. */
function scoreFor(person: LongevityPerson, d: number): number {
  const base = survivalProbability(person.sex, person.currentAge)
  const u = survivalProbability(person.sex, person.currentAge + d) / base
  if (sampleDeathYearOffset(person, u) !== d) throw new Error(`[test setup] no score puts age ${person.currentAge}'s death at ${d}`)
  return u
}

describe('a longer life on a flat market, by hand: each death N years later, capped at the life table’s last age', () => {
  it('a single person at 112: the path runs to the drawn death plus 5, or to 119, never earlier', () => {
    const seed = 0x51f7
    const plan = flatSingle()
    const drawn = buildDraws(seed, plan.paths, plan.maxHorizonYears, 1).longevityU.map((row) => sampleDeathYearOffset(MALE_112, row[0]!))
    const cap = SURVIVAL_MAX_AGE - 112
    const shifted = drawn.map((d) => Math.max(d, Math.min(d + 5, cap)))
    // The witnesses the case needs: a death the shift moves the full 5, and one the cap stops short.
    expect(drawn.some((d) => d + 5 <= cap)).toBe(true)
    expect(drawn.some((d) => d + 5 > cap)).toBe(true)
    const before = dist(simulate(plan, seed)).terminalValuesReal
    const after = dist(simulate({ ...plan, lifespanShiftYears: 5 }, seed)).terminalValuesReal
    // Each year runs 10 of spending at a 0 return: the end balance is 1000 less 10 a year, the path's years its death.
    expect(before).toEqual(drawn.map((d) => 1000 - 10 * Math.min(d, plan.maxHorizonYears)))
    expect(after).toEqual(shifted.map((d) => 1000 - 10 * Math.min(d, plan.maxHorizonYears)))
    // No path ends while the person lives: every shifted death sits inside the horizon.
    expect(shifted.every((d) => d < plan.maxHorizonYears)).toBe(true)
  })
})

describe('a longer life on a real couple’s plan: every reader moves with the shifted deaths (an equivalence)', () => {
  // A named future runs one path.
  const plan = { ...buildSpineParams(DEV_SEEDS.health)!, paths: 1 }
  const people: LongevityPerson[] = plan.people.map((p) => ({ sex: p.sex, currentAge: p.currentAge }))
  const caps = people.map((p) => SURVIVAL_MAX_AGE - p.currentAge)
  const future = (deaths: readonly number[]) => ({ ...steadyFuture(plan), longevityU: deaths.map((d, i) => scoreFor(people[i]!, d)) })
  const run = (p: SimulationParams, deaths: readonly number[]) => dist(simulate(p, 7, { namedFuture: future(deaths), ledgerRows: true }))

  it('each death 5 years later: the shifted run equals the unshifted run at the shifted deaths, year row for year row', () => {
    const drawn = [20, 26]
    const shifted = drawn.map((d, i) => Math.max(d, Math.min(d + 5, caps[i]!)))
    expect(shifted).toEqual([25, 31])
    const stressed = run({ ...plan, lifespanShiftYears: 5 }, drawn)
    expect(stressed.ledgerRows!.length).toBeGreaterThan(0)
    expect(stressed).toEqual(run(plan, shifted))
    // Not vacuous: the shift changed the run.
    expect(run(plan, drawn)).not.toEqual(stressed)
  })
})

describe('the cap can reorder the deaths, and the run reads the shifted order (by hand, on a flat couple)', () => {
  it('he dies last unshifted (6 against 5) and first shifted (his cap 7 against her 9): the step-down and the end move with it', () => {
    // A man of 112 (the table's last age 119 caps him at 7) and a woman of 110 (cap 9), on the flat market: 10 a year of
    // spending while both live, half that after the first death, so the end balance names the first death and the last.
    const him = { ...MALE_112, birthYear: 1950 }
    const her: PersonInputs = { ...him, sex: 'female', currentAge: 110 }
    const couple = flatSingle({ people: [him, her], survivorSpendingRatio: 0.5, paths: 1, maxHorizonYears: SURVIVAL_MAX_AGE - 110 + 1 })
    const longevityU = [scoreFor({ sex: 'male', currentAge: 112 }, 6), scoreFor({ sex: 'female', currentAge: 110 }, 5)]
    const at = (p: SimulationParams) => dist(simulate(p, 3, { namedFuture: { ...steadyFuture(p), longevityU } })).terminalValuesReal[0]
    // Unshifted: both live 5 years (50), he alone the 6th (5): 1000 − 55.
    expect(at(couple)).toBe(945)
    // Shifted 5: he is capped at 7, she lives to 9, so he dies FIRST now: both live 7 years (70), she alone 2 more (10).
    expect(at({ ...couple, lifespanShiftYears: 5 })).toBe(920)
  })
})

describe('validateParams: a longer life is a whole number of years on sampled lifespans', () => {
  it('refuses each malformed shift by name, and a fixed-horizon run', () => {
    const refused = (n: number, over: Partial<SimulationParams> = {}) => validateParams(flatSingle({ lifespanShiftYears: n, ...over }))
    expect(refused(Number.NaN)).toBe('lifespanShiftYears must be finite')
    expect(refused(Number.POSITIVE_INFINITY)).toBe('lifespanShiftYears must be finite')
    for (const n of [0, -1, 2.5]) expect(refused(n)).toMatch(/^lifespanShiftYears must be a whole number of years ≥ 1/)
    expect(refused(5, { longevityMode: 'fixed-horizon' })).toBe('lifespanShiftYears needs sampled lifespans (fixed-horizon draws none to shift)')
    expect(refused(5)).toBeNull()
    expect(validateParams(flatSingle())).toBeNull()
  })
})
