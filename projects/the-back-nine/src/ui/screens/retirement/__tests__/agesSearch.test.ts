import { describe, expect, it } from 'vitest'
import { runEngine } from '@engine/engineProtocol'
import { fromWire, type EngineWire } from '@engine/engineWire'
import { deriveSeedB } from '@engine/validation/heldOutSeed'
import { buildSpineParams } from '@intake/intakeMap'
import { NEVER_DEPLETED, type SimulationParams } from '@shared/model'
import type { SpawnedEngine } from '@store/engineClient'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { createRunPool } from '@store/runPool'
import { DEV_SEEDS } from '../../../devSeeds'
import { planReadingFor } from '../../../workbench/whatIfRun'
import { agePairs, agesBundle, choosePair, firstLookKeeps, onYourOwn, searchAges, type Ages, type Counted, type Lasting } from '../agesSearch'

const RETIRED = DEV_SEEDS['retired']!
/** The retired couple with these facts on its two people. */
const couple = (a: Partial<ScenarioDraft['people'][number]>, b: Partial<ScenarioDraft['people'][number]>, more: Partial<ScenarioDraft> = {}): ScenarioDraft =>
  ({ ...RETIRED, people: [{ ...RETIRED.people[0]!, ...a }, { ...RETIRED.people[1]!, ...b }], ...more }) as ScenarioDraft
const BORN_1964 = { birthYear: 1964, currentAge: 62, retirementAge: 61 }

describe('the pairs', () => {
  it('every whole age each can still choose, 62 to 70, never one already passed', () => {
    const p = agePairs(couple({ ...BORN_1964, socialSecurityClaimAge: 67 }, { ...BORN_1964, socialSecurityClaimAge: 67 }))
    expect(p.kind === 'pairs' && [p.pairs.length, p.pairs[0], p.pairs.at(-1), p.leftOut]).toEqual([81, [62, 62], [70, 70], []])
    // 66 and 65 now: five ages and six.
    const later = agePairs(RETIRED)
    expect(later.kind === 'pairs' && [later.pairs.length, later.pairs[0]]).toEqual([30, [66, 65]])
  })

  it('someone already collecting keeps their age, and nobody left to choose is no search', () => {
    const one = agePairs(couple({ currentAge: 66, socialSecurityClaimAge: 65 }, {}))
    expect(one.kind === 'pairs' && one.pairs.map((a) => a[0])).toEqual([65, 65, 65, 65, 65, 65])
    expect(agePairs(couple({ socialSecurityClaimAge: 65 }, { socialSecurityClaimAge: 64 })).kind).toBe('none')
    expect(agePairs(couple({}, {}, { socialSecurityCutPct: 100 })).kind, 'a cut of all of it').toBe('none')
  })

  it('leaves out the pairs whose spousal benefit the engine counts too low or too high, and says whose', () => {
    // $36,000 and $9,600: half of the first is $18,000, so the second has a spousal add-on. Both 62: left out where the
    // second starts first and before 67, their full retirement age: 62 with 63 to 70 (8), 63 (7), 64 (6), 65 (5), 66 (4).
    // And at 68, 69 and 70, where delayed credits come off the add-on in law (§402(k)(3)(A)) and not in the engine: 3 × 9.
    const p = agePairs(couple({ ...BORN_1964, pia: 36_000 }, { ...BORN_1964, pia: 9_600 }))
    expect(p.kind === 'pairs' && [p.pairs.length, p.leftOut]).toEqual([24, [{ reason: 'spousal-counted-high', personIndex: 1, pairs: 27 }, { reason: 'spousal-counted-low', personIndex: 1, pairs: 30 }]])
    // Born 1959, full at 66 and 10 months: starting at 67 already earns two months of credits.
    const born59 = agePairs(couple({ ...BORN_1964, pia: 36_000, socialSecurityClaimAge: 66 }, { birthYear: 1959, currentAge: 66, retirementAge: 61, pia: 9_600, socialSecurityClaimAge: 67 }))
    expect(born59).toMatchObject({ kind: 'plan-left-out', reason: 'spousal-counted-high' })
    // No add-on, nothing left out.
    const none = agePairs(couple({ ...BORN_1964, pia: 36_000 }, { ...BORN_1964, pia: 18_000 }))
    expect(none.kind === 'pairs' && none.pairs.length).toBe(81)
  })

  it('a spouse with no benefit of their own never starts first', () => {
    const p = agePairs(couple({ ...BORN_1964, pia: 36_000 }, { ...BORN_1964, pia: 0 }))
    expect(p.kind === 'pairs' && [p.pairs.length, p.leftOut.map((l) => l.reason), p.pairs.every(([a, b]) => b! >= a!)]).toEqual([45, ['spousal-only'], true])
  })

  it('a plan whose own ages are such a pair is not searched', () => {
    const p = agePairs(couple({ ...BORN_1964, pia: 36_000, socialSecurityClaimAge: 70 }, { ...BORN_1964, pia: 9_600, socialSecurityClaimAge: 63 }))
    expect(p).toEqual({ kind: 'plan-left-out', reason: 'spousal-counted-low', personIndex: 1 })
  })

  it('someone who has reached their age keeps it, though a December birthday’s first check comes next January', () => {
    const p = agePairs(couple({ ...BORN_1964, socialSecurityClaimAge: 62, birthMonth: 12 }, { ...BORN_1964, socialSecurityClaimAge: 67 }))
    expect(p.kind === 'pairs' && p.choices[0]).toEqual([62])
  })

  it('on a plan opened two years on: no age already passed, and a person whose own age has come keeps it', () => {
    const later = agePairs(couple({ ...BORN_1964, socialSecurityClaimAge: 67 }, { ...BORN_1964, socialSecurityClaimAge: 64 }), 2)
    expect(later.kind === 'pairs' && later.choices).toEqual([[64, 65, 66, 67, 68, 69, 70], [64]])
  })

  it('a pair is one lever per age that moves', () => {
    expect(agesBundle([67, 67], [67, 67])).toEqual([])
    expect(agesBundle([67, 67], [70, 67])).toEqual([{ kind: 'claim-age', personIndex: 0, claimAge: 70 }])
  })
})

describe('the first look', () => {
  const look = (paths: number, fails: readonly number[]): Lasting => {
    const futures = new Uint8Array(paths).fill(1)
    for (const f of fails) futures[f] = 0
    return { paths, count: paths - fails.length, futures }
  }
  const range = (from: number, n: number) => Array.from({ length: n }, (_, k) => from + k)

  it('keeps a pair within the give, or whose gap the futures they differ on could explain, and the plan always', () => {
    // 2,000 futures: the give is 5. Best fails 100. Same futures plus 5: in. Plus 14: 14 > 5.5 + 3·√14 = 16.7 is false, in.
    // Plus 20: 5.5 + 3·√20 = 18.9 < 20, out. Same count gap of 20 with 60 futures that differ: 5.5 + 3·√60 = 28.7, in.
    const best = look(2_000, range(0, 100))
    const looks = [best, look(2_000, range(0, 105)), look(2_000, range(0, 114)), look(2_000, range(0, 120)), look(2_000, range(20, 120)), look(2_000, range(0, 900))]
    expect(firstLookKeeps(looks, 5)).toEqual([0, 1, 2, 4, 5])
    expect(firstLookKeeps(looks, 0)).toEqual([0, 1, 2, 4])
  })
})

describe('the choice', () => {
  const c = (a: number, b: number, count: number, lifetime: number | null): Counted => ({ ages: [a, b], count, lifetime })
  const PLAN: Ages = [67, 67]
  const pick = (counted: readonly Counted[], working: boolean) => {
    const got = choosePair(counted, PLAN, 16_000, working)
    return got === null ? null : { pick: got.pick.ages, top: got.top.ages }
  }

  it('the plan’s ages stand within 40 of 16,000 futures, and 41 is out', () => {
    expect(pick([c(67, 67, 14_000, 1), c(70, 70, 14_040, 2)], false)).toBeNull()
    expect(pick([c(67, 67, 14_000, 1), c(70, 70, 14_041, 2)], false)).toEqual({ pick: [70, 70], top: [70, 70] })
  })

  it('all retired: the most futures, never fewer for more dollars; dollars break an exact tie', () => {
    const near = [c(67, 67, 14_000, 1), c(70, 68, 14_500, 1_200_000), c(70, 70, 14_499, 1_300_000)]
    expect(pick(near, false)?.pick).toEqual([70, 68])
    expect(pick([...near.slice(0, 2), c(70, 70, 14_500, 1_300_000)], false)?.pick).toEqual([70, 70])
  })

  it('someone still working: the most dollars within the give of the top, and the top is named', () => {
    const near = [c(67, 67, 14_000, 1), c(70, 68, 14_500, 1_200_000), c(70, 70, 14_460, 1_300_000), c(69, 70, 14_459, 1_400_000)]
    expect(pick(near, true)).toEqual({ pick: [70, 70], top: [70, 68] })
  })

  it('someone still working: never a pair that itself fails to beat the plan by the give', () => {
    expect(pick([c(67, 67, 14_000, 1), c(70, 68, 14_050, 1_200_000), c(70, 70, 14_020, 1_300_000)], true)?.pick).toEqual([70, 68])
  })

  it('no lifetime total ranks last, then the fewest years moved, then the lower ages', () => {
    expect(pick([c(67, 67, 100, 1), c(70, 70, 500, null), c(62, 62, 500, 900_000)], false)?.pick).toEqual([62, 62])
    expect(pick([c(67, 67, 100, 1), c(70, 70, 500, 5), c(68, 67, 500, 5), c(67, 68, 500, 5)], false)?.pick).toEqual([67, 68])
  })
})

/**
 * WORKED BY HAND, from the rules in 42 U.S.C. §402 (opened at govinfo.gov, 2023 edition, 2026-12-24) and SSA's page text as a
 * web search returned it that day (ssa.gov itself is closed to the build machine): worker 5/9 of 1% a month for 36 months,
 * then 5/12 of 1% (`oact/quickcalc/early_late.html`), so 60 months early pays 70%; delayed credit 8% a year to 70, so 124%;
 * the survivor's limit, the higher of 82.5% of the full benefit or what the worker got (`policy/docs/workingpapers/wp92.html`).
 * Both born 1964 (full retirement age 67). Full benefits $3,000 and $1,000 a month.
 */
describe('on your own, four corners by hand', () => {
  const draft = couple({ ...BORN_1964, pia: 36_000 }, { ...BORN_1964, pia: 12_000 })
  it.each([
    // The first, on their own: their own benefit is always the larger. The second: the survivor benefit on the first's record.
    // First at 62: own $2,100. Limit: max(82.5% × 3,000 = 2,475, 2,100) = 2,475. First at 70: $3,720, passed on whole.
    [[62, 62], [2_100 * 12, 2_475 * 12]],
    [[62, 70], [2_100 * 12, 2_475 * 12]],
    [[70, 62], [3_720 * 12, 3_720 * 12]],
    [[70, 70], [3_720 * 12, 3_720 * 12]],
  ] as const)('%j', (ages, monthly) => {
    onYourOwn(draft, ages).forEach((v, i) => expect(v).toBeCloseTo(monthly[i]!, 6))
  })

  it('reads a birth month: starting at 62 is then 59 months early, not 60', () => {
    // §402(a) pays from the first month 62 the whole month: 36 × 5/9% + 23 × 5/12% = 29.583…% off $3,000 is $2,112.50 own.
    const months = couple({ ...BORN_1964, pia: 36_000, birthMonth: 6 }, { ...BORN_1964, pia: 12_000, birthMonth: 6 })
    expect(onYourOwn(months, [62, 62])[0]).toBeCloseTo(2_112.5 * 12, 6)
  })

  it('counts the household’s own cut', () => {
    // 20% less: $2,400 full, 124% at 70 = $2,976.
    expect(onYourOwn({ ...draft, socialSecurityCutPct: 20 }, [70, 70])[1]).toBeCloseTo(2_976 * 12, 6)
  })
})

describe('the search', () => {
  /** A worker whose runs last by a rule on the ages, the seed and the futures, with the plan's rows from the real engine. */
  const worker = (lasts: (ages: Ages, seed: number, paths: number) => number, log: { ages: Ages; seed: number; paths: number }[] = []) => () =>
    ({
      remote: {
        run: async (params: SimulationParams, seed: number, options?: Parameters<typeof runEngine>[2]): Promise<EngineWire> => {
          if (options?.ledgerRows === true) return runEngine(params, seed, options)
          const ages = params.people.map((p) => p.socialSecurityClaimAge)
          log.push({ ages, seed, paths: params.paths })
          const real = runEngine({ ...params, paths: 50 }, seed)
          if (real.kind !== 'resolved') return real
          const n = lasts(ages, seed, params.paths)
          return { ...real, depletionYears: Int32Array.from({ length: params.paths }, (_, i) => (i < n ? NEVER_DEPLETED : 5)), survivalFraction: n / params.paths, headline: { ...real.headline, outcomeState: 'on-track', xOfTen: { ...real.headline.xOfTen, value: Math.floor((n / params.paths) * 10) } } }
        },
      },
      terminate: () => {},
      release: () => {},
    }) as unknown as SpawnedEngine
  const run = fromWire(runEngine(buildSpineParams(RETIRED)!, RETIRED.seed!, {}))
  if (!run.ok) throw new Error('[test setup] the retired plan runs')
  const answer = { kind: 'headline', tier: 'final', inputKey: 'k', draft: RETIRED, result: run.result } as unknown as Extract<ModelAnswer, { kind: 'headline' }>
  const search = (spawn: () => SpawnedEngine, size = 1) => searchAges({ answer, seed: RETIRED.seed!, balancesYear: RETIRED.startCalendarYear!, planClockYears: 0 }, createRunPool(spawn, size), () => {})
  const setB = deriveSeedB(RETIRED.seed!)
  /** 90%, plus a point for each year either waits. */
  const waiting = (ages: Ages, _s: number, paths: number) => Math.round(paths * (0.9 + 0.01 * (ages[0]! + ages[1]! - 134)))

  it('chooses on a second set and counts again on the plan’s own, the same on one worker or three', async () => {
    const log: { ages: Ages; seed: number; paths: number }[] = []
    const one = await search(worker(waiting, log))
    expect([one.tried, one.found?.ages, one.found?.lasting, one.plan.lasting, one.aheadOnce]).toEqual([30, [70, 70], 15_360, 14_400, false])
    expect(log.filter((l) => l.paths === 2_000 && l.seed === setB)).toHaveLength(30)
    expect(log.filter((l) => l.seed !== setB).map((l) => l.seed)).toEqual([RETIRED.seed, RETIRED.seed, RETIRED.seed])
    expect(await search(worker(waiting), 3)).toEqual(one)
  })

  it('a pair ahead on the second set alone is not named', async () => {
    const got = await search(worker((ages, seed, paths) => (seed === setB ? waiting(ages, seed, paths) : Math.round(paths * 0.9))))
    expect([got.found, got.aheadOnce]).toEqual([null, true])
  })

  it('a pair whose own bar would print a lower count than the plan’s is not named', async () => {
    const got = await search(worker((ages, seed, paths) => (seed !== setB && paths < 16_000 ? 0 : waiting(ages, seed, paths))))
    expect([got.found, got.aheadOnce]).toEqual([null, true])
  })

  it('everything lasts: the plan’s ages stand, and the pair that pays the most is shown beside them', async () => {
    const got = await search(worker((_a, _s, paths) => paths))
    // 70 with 68, 69 and 70 all print $1,300,000: the fewest years from the plan's 67 and 67 is shown.
    expect([got.found, got.aheadOnce, got.mostPaidIs, got.mostPaid?.ages, got.mostPaid?.lifetime]).toEqual([null, false, 'other', [70, 68], 1_300_000])
  })

  it('with one birth month in, the plan’s own pair is counted on the very run Probability reads, and the month moved it', async () => {
    // Alex's month in, Sam's blank. Every run of the plan's own ages on the plan's own futures is the real engine's.
    const seed = RETIRED.seed!
    const draft = couple({ birthMonth: 6 }, {})
    const params = buildSpineParams(draft)!
    const lastsIn = (p: SimulationParams): number => {
      const wire = runEngine(p, seed, {})
      if (wire.kind !== 'resolved') throw new Error('[test setup] the plan runs')
      return wire.depletionYears.filter((y) => y === NEVER_DEPLETED).length
    }
    const committed = fromWire(runEngine(params, seed, {}))
    if (!committed.ok) throw new Error('[test setup] the plan runs')
    const own = { ...answer, draft, result: committed.result } as typeof answer
    const asked: SimulationParams[] = []
    const spawn = (): SpawnedEngine => {
      const stand = worker((_a, _s, paths) => paths)()
      const run = async (p: SimulationParams, s: number, options?: Parameters<typeof runEngine>[2]): Promise<EngineWire> => {
        const real = s === seed && options?.ledgerRows !== true && p.people.every((x, i) => x.socialSecurityClaimAge === draft.people[i]!.socialSecurityClaimAge)
        if (!real) return stand.remote.run(p, s, options)
        asked.push(p)
        return runEngine(p, s, options)
      }
      return { ...stand, remote: { run } } as unknown as SpawnedEngine
    }
    const got = await searchAges({ answer: own, seed, balancesYear: draft.startCalendarYear!, planClockYears: 0 }, createRunPool(spawn, 1), () => {})
    // The plan's own household to the last field, on more futures: at the ring's 2,000 it is the ring's own count.
    expect(asked).toEqual([{ ...params, paths: 16_000 }])
    const ring = planReadingFor(own)
    expect(ring?.kind === 'headline' && Math.round(ring.survivalFraction! * 2_000)).toBe(lastsIn({ ...asked[0]!, paths: 2_000 }))
    expect(got.plan.lasting).toBe(lastsIn({ ...params, paths: 16_000 }))
    expect(got.plan.lasting, 'a blank month counts otherwise').not.toBe(lastsIn({ ...buildSpineParams(RETIRED)!, paths: 16_000 }))
  }, 90_000)

  it('a run with no reading ends it whole', async () => {
    const lost = () => ({ remote: { run: async () => ({ kind: 'calm-error', reason: 'refused' }) }, terminate: () => {}, release: () => {} }) as unknown as SpawnedEngine
    await expect(search(lost)).rejects.toThrow('refused')
  })
})
