/**
 * PROBE INERTNESS (the solve-time build, 2026-10-03) — the named-driver probe's ACA-regime world is
 * skipped wherever `acaRegimeReachable` (`src/engine/acaRegime.ts`) is false. A FALSE "inert" would
 * skip a world that can flip the crown and ship the sampling-noise sentinel where the ACA driver
 * belongs — calm-but-wrong — so the skip is proven EXACT here, not argued:
 *
 *  1. the rule's truth table, the over-approximation (a premium with no pre-65 member) pinned TRUE;
 *  2. the inert side: on a world the rule calls unreachable, the flipped regime's `simulate` output is
 *     bit-identical to the base's — every drawdown policy plus a conversion, on both solve seeds — on
 *     the real Medicare-only `retired` household, on `healthnc` with its premiums zeroed (healthcare
 *     on, a quote stream present, nothing priced) AND on `healthcobra` with neither on the marketplace (a premium
 *     charged every year before 65, at a $0 benchmark, `acaRegime.discountRulesInYear`);
 *  3. non-vacuity: on the real priced household the flip DOES move the output;
 *  4. the driver: the inert skip names exactly what the legacy flip names, with zero crown calls;
 *  5. the census: every read of the regime flag and of the ACA table's contents, pinned — a new one
 *     reds here and forces the rule's soundness to be re-argued (the module's EDIT-TOGETHER warning);
 *  6. the witness: the shipped solve simulates NO enhanced-regime world on a Medicare-only household,
 *     where the legacy guard simulated the whole roster on both seeds there.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { DRAWDOWN_POLICIES, type SimulationParams } from '@shared/model'
import * as sim from '@engine/simulate'
import { acaRegimeReachable } from '@engine/acaRegime'
import { buildSpineParams } from '@intake/intakeMap'
import { buildSolveRequest } from '@intake/solveDispatch'
import { acaEnhancedSubsidyStatus } from '@engine/constants'
import { bitEqual } from '../../solver/__tests__/bitIdentity'
import { applyCandidate, type CandidateStrategy } from '../../solver/candidates'
import { solveWithMint } from '../../solver/solveEntry'
import { ACA_ENHANCED_PROBE, ACA_ENHANCED_PROBE_HEALTHCARE_GUARD, namedDriverProbe } from '../gradeCalibration'
import { deriveSeedB } from '../heldOutSeed'
import { epochDayFromIsoDate } from '../oracleToken'
import { resolveDevSeed } from '../../../ui/devSeeds'

vi.mock('@engine/simulate', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/simulate')>()
  return { ...real, simulate: vi.fn(real.simulate) }
})
const simulateMock = vi.mocked(sim.simulate)

const SEED_A = 0xbada55
const SEED_B = deriveSeedB(SEED_A)
const TODAY = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5

/** A dev seed's spine params at a small path count — the household the live solve's base is built from. */
const spine = (seed: string, paths = 64): SimulationParams => {
  const p = buildSpineParams(resolveDevSeed(seed)!)
  if (p === null) throw new Error(`${seed}: no spine params`)
  return { ...p, paths }
}
const flip = (p: SimulationParams): SimulationParams => ACA_ENHANCED_PROBE_HEALTHCARE_GUARD.transform(p)

/** `healthcobra` with neither on the marketplace: a former employer's plan and another at full price, each until 65. */
const wholePlans = (paths = 64): SimulationParams => {
  const d = resolveDevSeed('healthcobra')!
  const p = buildSpineParams({
    ...d,
    health: { ...d.health, preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 950 }, { kind: 'former-employer', premiumMonthlyToday: 420 }] },
  })
  if (p === null) throw new Error('whole plans: no spine params')
  return { ...p, paths }
}

const conversion: CandidateStrategy = {
  policy: 'proportional',
  conversion: { annualAmountReal: 30_000, startYearOffset: 0, years: 5 },
  provenance: 'grid',
}
const strategies: readonly CandidateStrategy[] = [
  ...DRAWDOWN_POLICIES.filter((policy) => policy !== 'custom').map((policy): CandidateStrategy => ({ policy, conversion: null, provenance: 'grid' })),
  conversion,
]

describe('acaRegimeReachable — the truth table', () => {
  const on = { healthcareEnabled: true } as const
  it.each([
    ['no overlay', undefined, false],
    ['healthcare off, a premium entered', { enrolledPremium: [5_000] }, false],
    ['healthcare on, no quote stream (the Medicare-only branch)', on, false],
    ['healthcare on, every premium 0', { ...on, enrolledPremium: [0, 0, 0] }, false],
    ['healthcare on, one positive premium', { ...on, enrolledPremium: [0, 4_200, 0] }, true],
    // The deliberate over-approximation: no pre-65 member is ever checked here — "reachable" (the probe
    // runs) is the safe side, and the differential below proves nothing is lost on the unreachable side.
    ['healthcare on, a positive premium (ages not consulted)', { ...on, enrolledPremium: [1] }, true],
    // Health cover before 65 (2026-12-24): with `preMedicareCover` on the run a $0 benchmark says nobody gets the discount
    // that year. Without it a typed $0 benchmark is a marketplace year like any other, as it always was.
    ['another plan alone: a premium, a $0 benchmark, `preMedicareCover`', { ...on, enrolledPremium: [5_040], slcsp: [0], preMedicareCover: [{ marketplace: [0], other: [5_040] }] }, false],
    ['the same two lists with no `preMedicareCover`', { ...on, enrolledPremium: [5_040], slcsp: [0] }, true],
    ['`preMedicareCover` and no benchmark list at all', { ...on, enrolledPremium: [5_040], preMedicareCover: [{ marketplace: [0], other: [5_040] }] }, false],
    ['another plan, then one marketplace year', { ...on, enrolledPremium: [5_040, 9_000], slcsp: [0, 8_500], preMedicareCover: [{ marketplace: [0, 9_000], other: [5_040, 0] }] }, true],
    ['a benchmark in a year with no premium', { ...on, enrolledPremium: [5_040, 0], slcsp: [0, 8_500], preMedicareCover: [{ marketplace: [0, 0], other: [5_040, 0] }] }, false],
  ] as const)('%s → %s', (_label, overlay, expected) => {
    expect(acaRegimeReachable(overlay as SimulationParams['overlay'])).toBe(expected)
  })

  it('binds to the real households: the Medicare-only spine is unreachable, the priced pre-65 spine reachable', () => {
    expect(acaRegimeReachable(spine('retired').overlay)).toBe(false)
    expect(acaRegimeReachable(spine('healthnc').overlay)).toBe(true)
    // The probe's own transform agrees: inapplicable (`=== base`) exactly where the rule says so.
    const retired = spine('retired')
    expect(ACA_ENHANCED_PROBE.transform(retired)).toBe(retired)
    const healthnc = spine('healthnc')
    expect(ACA_ENHANCED_PROBE.transform(healthnc)).not.toBe(healthnc)
    // COBRA runs out onto the marketplace, so the seed as shipped is reachable; with neither ever there it is not.
    expect(acaRegimeReachable(spine('healthcobra').overlay)).toBe(true)
    const whole = wholePlans()
    expect(ACA_ENHANCED_PROBE.transform(whole)).toBe(whole)
  })
})

describe('the inert side — the flipped regime is bit-identical wherever the rule says unreachable', () => {
  const zeroedHealthnc = (): SimulationParams => {
    const p = spine('healthnc')
    const premiums = p.overlay!.enrolledPremium!
    expect(premiums.some((e) => e > 0), 'the fixture must START priced').toBe(true)
    // The prices a future with an early death would build its own list from go too: with them in, that future is priced.
    const { coverByFuture: _futures, ...overlay } = p.overlay!
    expect(acaRegimeReachable({ ...overlay, enrolledPremium: premiums.map(() => 0), coverByFuture: _futures! })).toBe(true)
    return { ...p, overlay: { ...overlay, enrolledPremium: premiums.map(() => 0) } }
  }
  const worlds: ReadonlyArray<readonly [string, () => SimulationParams]> = [
    ['retired (Medicare-only, no quote stream)', () => spine('retired')],
    ['healthnc with every premium zeroed (healthcare on, a stream, nothing priced)', zeroedHealthnc],
    ['healthcobra on two whole plans (a premium charged, a $0 benchmark, nobody on the marketplace)', wholePlans],
  ]
  for (const [label, build] of worlds) {
    it(`${label}: every policy + a conversion, seedA and seedB`, () => {
      const base = build()
      expect(base.overlay?.healthcareEnabled, 'the flip is only exercised on a healthcare-on world').toBe(true)
      expect(acaRegimeReachable(base.overlay)).toBe(false)
      const flipped = flip(base)
      expect(flipped.overlay?.enhancedSubsidies, 'the legacy flip really flipped').toBe(true)
      for (const c of strategies) {
        for (const seed of [SEED_A, SEED_B]) {
          const d = bitEqual(sim.simulate(applyCandidate(base, c), seed), sim.simulate(applyCandidate(flipped, c), seed))
          expect(d, `${label} · ${c.policy}${c.conversion ? ' + conversion' : ''} · seed ${seed}`).toEqual({ ok: true })
        }
      }
    }, 120_000)
  }

  it('[non-vacuity] the two whole plans do charge a premium in every year before 65, with a $0 benchmark; one of them on COBRA then the marketplace, the flip moves the output', () => {
    const { enrolledPremium, slcsp, preMedicareCover } = wholePlans().overlay!
    const priced = enrolledPremium!.flatMap((e, t) => (e > 0 ? [t] : []))
    expect(priced, 'Alex 61 and Sam 59: Sam turns 65 in year 6').toEqual([0, 1, 2, 3, 4, 5])
    for (const t of priced) expect(slcsp![t], `year ${t}`).toBe(0)
    expect(preMedicareCover).toHaveLength(2)
    const shipped = spine('healthcobra')
    expect(bitEqual(sim.simulate(shipped, SEED_A), sim.simulate(flip(shipped), SEED_A)).ok).toBe(false)
  }, 60_000)

  it('NON-VACUITY: on the real priced household the flip moves the output', () => {
    const base = spine('healthnc')
    const d = bitEqual(sim.simulate(base, SEED_A), sim.simulate(flip(base), SEED_A))
    expect(d.ok, 'the enhanced regime must reach a priced pre-65 household — else the differential above proves nothing').toBe(false)
  }, 60_000)
})

describe('the driver — the skip names exactly what the legacy flip named', () => {
  it('a Medicare-only world: zero crown calls, the same sentinel the legacy flip reached by re-crowning', () => {
    const base = spine('retired')
    const crowns: SimulationParams[] = []
    const crownFor = (p: SimulationParams): string => {
      crowns.push(p)
      return 'the-base-winner' // the inert world re-crowns the base winner (proven bit-identical above)
    }
    const opts = { base, candidates: strategies, goal: 'pay-less-tax' as const, tieTolerance: 0, seed: SEED_A, baselineCrown: 'the-base-winner', crownFor }
    expect(namedDriverProbe(opts)).toEqual({ driver: 'sampling-noise-near-tie' })
    expect(crowns).toHaveLength(0)
    expect(namedDriverProbe({ ...opts, probes: [ACA_ENHANCED_PROBE_HEALTHCARE_GUARD] })).toEqual({ driver: 'sampling-noise-near-tie' })
    expect(crowns, 'the legacy guard re-searched the flipped world').toHaveLength(1)
  })
})

describe('the census — every read of the regime and of the ACA table contents, pinned', () => {
  const ENGINE = resolve(import.meta.dirname, '../..')
  const sources = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) return name === '__tests__' ? [] : sources(full)
      return /\.(ts|mts|cts|tsx)$/.test(name) ? [full] : []
    })

  it('the `enhancedSubsidies` file set — a new reader must re-argue acaRegime.ts', () => {
    const readers = sources(ENGINE)
      .filter((f) => readFileSync(f, 'utf-8').includes('enhancedSubsidies'))
      .map((f) => relative(ENGINE, f).replaceAll('\\', '/'))
      .sort()
    expect(readers).toEqual([
      'acaRegime.ts', // the rule
      'roth.ts', // the control preview's regime toggle (builds params; no simulate read)
      'simulate.ts', // forwards the flag into the overlay — its ONE read
      'solver/solveAnchor.ts', // the enumerator's ACA-cliff anchor (the probe never re-enumerates)
      'taxOverlay.ts', // the type, the destructure, the table select
      'validation/consumedConstants.ts', // the token's consumed-set walk (not a simulated quantity)
      'validation/gradeCalibration.ts', // the probe itself
    ])
    const lines = (f: string) => readFileSync(join(ENGINE, f), 'utf-8').split(/\r?\n/).filter((l) => l.includes('enhancedSubsidies')).length
    expect(lines('simulate.ts'), 'simulate forwards the flag on exactly one line').toBe(1)
    expect(lines('taxOverlay.ts'), 'taxOverlay: the type field, the destructure, the table select').toBe(3)
  })

  // Since 2026-12-24 a premium can be charged with nobody on the marketplace: `preMedicareCover` and a $0 benchmark, which the
  // rule calls unreachable. Re-argued, site by site: the rail reads no table there (`discountRulesThisYear`, the rule's own
  // `discountRulesInYear`); the two solves do, and a credit is max(0, benchmark − share), $0 at a $0 benchmark under either
  // table, so the net premium is the full one both ways. The two-whole-plans world above holds it bit for bit.
  it('the ACA table CONTENTS are read at exactly three sites, each behind a positive enrolled premium', () => {
    const src = readFileSync(join(ENGINE, 'taxOverlay.ts'), 'utf-8')
    const reads = src
      .split(/\r?\n/)
      .filter((line) => /acaTableFor\(|acaTableFor\.\w|\(acaTableFor[,)]/.test(line))
      .map((line) => line.trim())
    expect(reads).toEqual([
      // The year after a run-out's tail (`priceRunOutTail`, the plan's U10, above the loop): a marketplace year after the run-out, priced
      // through the loop's own call, only behind the loop's own gate (`enrolled > 0 &&`, someone living under 65).
      'acaTableFor(regime.calendarYear),',
      // The priced ACA year's own coverage-year table (gap 6's U12), handed to `settleYear`'s solveAcaFundedGross (gap
      // 6's U1, KTD3: the year's fixed part, `beforeSettle`, which sits above `settleYear` in the loop) — only when
      // `acaPricedThisYear` (the line above it), whose conjuncts carry `enrolledThisYear > 0`.
      '? { enrolled: enrolledThisYear, table: acaTableFor(regime.calendarYear), outsideIncome: marketplaceOutsideIncome(workingYearOutsideThisYear) }',
      // The cliff rail (`settleOnRails`, the conditional's `enrolledForRail > 0 &&` conjunct); the enhanced regime's
      // table carries no cliff, so no rail.
      '? cliffMagiFor(acaTableFor(yearRegime.calendarYear), fplForHousehold(yearRegime.livingCount, yearRegime.calendarYear, yearRegime.priceShift))',
    ])
    // …and every gate carries the positive-premium conjunct the rule mirrors.
    expect(src).toMatch(/enrolledForRail > 0 &&\s+discountRulesThisYear &&/)
    expect(src).toContain('const discountRulesThisYear = discountRulesInYear(enrolledPremium[t], slcsp[t], preMedicareCover)')
    expect(src).toContain('enrolledThisYear > 0 &&')
    expect(src).toMatch(/aca: acaPricedThisYear\s+\? \{ enrolled: enrolledThisYear, table: acaTableFor/)
    expect(src).toContain('Number.isFinite(enrolled) && enrolled > 0 &&')
  })
})

describe('the witness — the shipped solve simulates no enhanced-regime world on a Medicare-only household', () => {
  it('legacy guard: the whole rankable roster on both seeds in the flipped world; shipped: none', () => {
    const req = buildSolveRequest({ ...resolveDevSeed('retired')!, chosenGoal: 'pay-less-tax' }, TODAY)
    if (typeof req === 'string') throw new Error(req)
    const small = {
      ...req,
      candidates: [
        ...req.candidates.filter((c) => c.provenance !== 'grid'),
        ...req.candidates.filter((c) => c.provenance === 'grid' && c.conversion !== null).slice(0, 3),
      ],
      base: { ...req.base, paths: 64 },
      _gradeMinPaths: 50,
    }
    const enhancedRuns = () => simulateMock.mock.calls.filter((c) => c[0].overlay?.enhancedSubsidies === true).length

    simulateMock.mockClear()
    expect(solveWithMint({ ...small, _probeEveryHealthcareWorld: true }).kind).toBe('recommended')
    // Red-first: the legacy guard really ran the flipped world (were this 0, the next line proves nothing).
    expect(enhancedRuns()).toBe(2 * small.candidates.length)

    simulateMock.mockClear()
    expect(solveWithMint(small).kind).toBe('recommended')
    expect(enhancedRuns()).toBe(0)
  }, 120_000)
})
