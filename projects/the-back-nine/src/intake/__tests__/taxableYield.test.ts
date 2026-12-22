import { describe, expect, it } from 'vitest'
import {
  estimateRates,
  formRates,
  householdYieldMix,
  SHIPPED_YIELD_TABLE,
  taxableYieldProfile,
  taxableYieldProfileFrom,
  type YieldTable,
} from '../taxableYield'
import { buildDateInput, buildSpineParams, buildTableBase, householdStockWeight } from '../intakeMap'
import { applyBundle } from '../whatIf'
import { buildSolveRequest } from '../solveDispatch'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS } from '@engine/dateSearch'
import { validateParams } from '@engine/simulate'
import { runTaxAwareDecumulation, taxableYieldForYear, taxableYieldReads } from '@engine/taxOverlay'
import { stateIncomeTax } from '@engine/stateTax'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { EnteredAccount, LedgerLoopRow, SimulationParams, TaxableYieldRates, YieldFormV12 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

/**
 * The yearly yield build's U3 (`docs/plans/features/yearly-yield-build-spec.md`, KTD4; R5 to R8): the ONE producer of
 * the taxable money's yield profile, proved on its own before the wiring (the plan's execution note), then carried by
 * every product params builder. Every expected figure is worked by hand from the acceptance examples' own readings,
 * never from the producer's formula re-typed (DND 012).
 */

const exact = (stockPct: number, bondPct: number, cashPct: number) => ({ kind: 'exact', stockPct, bondPct, cashPct }) as const
const brokerage = (valueToday: number, extra: Partial<EnteredAccount> = {}): EnteredAccount => ({
  ownerIndex: 0,
  kind: 'brokerage',
  valueToday,
  basis: valueToday,
  manualBlend: exact(60, 35, 5),
  ...extra,
})
const facts = (enteredAccounts: readonly EnteredAccount[]): Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'> => ({
  enteredAccounts,
  tickerClassifications: {},
})

/** AE6's own readings (the measurement's): stocks 1.1% at q 0.9; bonds 5.0% and cash 3.9% at q 0; d 0 throughout. */
const AE6_TABLE: YieldTable = {
  stock: { yield: 0.011, qualifiedShare: 0.9, distributionShare: 0 },
  bond: { yield: 0.05, qualifiedShare: 0, distributionShare: 0 },
  cash: { yield: 0.039, qualifiedShare: 0, distributionShare: 0 },
}

/** AE4's 2025 forms: 1a $6,000, 1b $5,000, 2a $1,000, INT box 1 $2,000, INT box 3 $0, tax-free $1,500, December 31 $400,000. */
const AE4_FORM: YieldFormV12 = {
  taxYear: 2025,
  ordinaryDividends: 6_000,
  qualifiedDividends: 5_000,
  capitalGainDistributions: 1_000,
  interest: 2_000,
  treasuryInterest: 0,
  taxFreeInterest: 1_500,
  decemberBalance: 400_000,
}

const expectRates = (got: TaxableYieldRates, want: TaxableYieldRates, digits = 14): void => {
  expect(got.ordinary, 'ordinary').toBeCloseTo(want.ordinary, digits)
  expect(got.qualified, 'qualified').toBeCloseTo(want.qualified, digits)
  expect(got.capitalGainDistributions, 'capital-gain distributions').toBeCloseTo(want.capitalGainDistributions, digits)
  expect(got.taxFree, 'tax-free').toBeCloseTo(want.taxFree, digits)
}

const allFinite = (r: TaxableYieldRates): boolean => Object.values(r).every((x) => Number.isFinite(x))

describe('the typed form (R5)', () => {
  it('AE4: the account’s four rates, each figure over the December 31 balance', () => {
    // By hand: ordinary (6,000 − 5,000 + 2,000 + 0) / 400,000 = 3,000 / 400,000 = 0.75%; qualified 5,000 / 400,000 =
    // 1.25%; distributions 1,000 / 400,000 = 0.25%; tax-free 1,500 / 400,000 = 0.375%.
    expectRates(formRates(AE4_FORM), { ordinary: 0.0075, qualified: 0.0125, capitalGainDistributions: 0.0025, taxFree: 0.00375 })
  })

  it('AE4: with $400 in box 3 (Treasury interest, which box 1 leaves out), ordinary is 0.85%', () => {
    // By hand: (6,000 − 5,000 + 2,000 + 400) / 400,000 = 3,400 / 400,000 = 0.85%; the other three unchanged.
    expectRates(formRates({ ...AE4_FORM, treasuryInterest: 400 }), { ordinary: 0.0085, qualified: 0.0125, capitalGainDistributions: 0.0025, taxFree: 0.00375 })
  })

  it('AE7: every box answered with 1099-INT boxes 1 and 3 at $0 — the account’s interest is $0', () => {
    const noInterest = formRates({ ...AE4_FORM, interest: 0, treasuryInterest: 0 })
    // By hand: (6,000 − 5,000 + 0 + 0) / 400,000 = 0.25%: the dividends left over, no interest.
    expect(noInterest.ordinary).toBeCloseTo(0.0025, 14)
  })
})

describe('the estimate (R6)', () => {
  it('AE6 with its own readings: 2.011% ordinary and 0.594% qualified at 60/35/5, $23,445 on $900,000', () => {
    // By hand: stocks 0.60 × 1.1% = 0.66%, of which 0.9 is qualified (0.594%) and 0.066% ordinary; bonds 0.35 × 5.0% =
    // 1.75%; cash 0.05 × 3.9% = 0.195%. Ordinary 0.066 + 1.75 + 0.195 = 2.011%; qualified 0.594%; distributions 0.
    const r = estimateRates({ stock: 0.6, bond: 0.35, cash: 0.05 }, AE6_TABLE)
    expectRates(r, { ordinary: 0.02011, qualified: 0.00594, capitalGainDistributions: 0, taxFree: 0 })
    // (2.011% + 0.594%) × $900,000 = 2.605% × 900,000 = $23,445, the MEASURED bullet's `health` figure.
    expect((r.ordinary + r.qualified + r.capitalGainDistributions) * 900_000).toBeCloseTo(23_445, 6)
  })

  it('AE6 through the producer: a 60/35/5 household with no form reads the estimate as its pool — the SAME object — and lists its account', () => {
    const d = facts([brokerage(900_000, { id: 'acct-b' })])
    const out = taxableYieldProfileFrom(d, AE6_TABLE)
    expect(out.pool, 'the pool IS the estimate (KTD4: never a re-computed mean)').toBe(out.built)
    expectRates(out.built, { ordinary: 0.02011, qualified: 0.00594, capitalGainDistributions: 0, taxFree: 0 })
    expect(out.estimatedAccounts).toEqual([{ index: 0, id: 'acct-b' }])
  })

  it('the total yield equals each sleeve’s rate times its share (the three parts split it whole)', () => {
    const mix = { stock: 0.5, bond: 0.3, cash: 0.2 }
    const r = estimateRates(mix, AE6_TABLE)
    // By hand: 0.5 × 1.1% + 0.3 × 5.0% + 0.2 × 3.9% = 0.55 + 1.5 + 0.78 = 2.83%.
    expect(r.ordinary + r.qualified + r.capitalGainDistributions).toBeCloseTo(0.0283, 14)
    // A sleeve whose share of distributions is d splits its yield three ways, by hand: 2% at q 0.5 and d 0.25 on a whole
    // stock mix reads 0.5% ordinary, 1% qualified and 0.5% distributions.
    const split = estimateRates({ stock: 1, bond: 0, cash: 0 }, { ...AE6_TABLE, stock: { yield: 0.02, qualifiedShare: 0.5, distributionShare: 0.25 } })
    expectRates(split, { ordinary: 0.005, qualified: 0.01, capitalGainDistributions: 0.005, taxFree: 0 })
  })

  it('the shipped table at a 60/35/5 mix (the `health` brokerage account’s own, the per-account reading Briggsy parked): 1.69437% ordinary + 0.60832% qualified, $20,724 on $900,000', () => {
    const r = estimateRates({ stock: 0.6, bond: 0.35, cash: 0.05 }, SHIPPED_YIELD_TABLE)
    expect(r.ordinary).toBeCloseTo(0.0169437, 7)
    expect(r.qualified).toBeCloseTo(0.0060832, 7)
    expect(r.capitalGainDistributions).toBe(0)
    expect(r.taxFree, 'tax-free interest is never estimated (R10)').toBe(0)
    expect(Math.round((r.ordinary + r.qualified) * 900_000)).toBe(20_724)
  })

  it('the `health` family reads the HOUSEHOLD blend, not its brokerage account’s 60/35/5 (KTD4): $20,396 a year on the $900,000', () => {
    const d = DEV_SEEDS.health
    // By hand from the seed's three accounts: stocks 0.6 × 900k + 0.6 × 900k + 0.7 × 150k = 1,185k of 1,950k; bonds
    // 315k + 270k + 37.5k = 622.5k; cash 45k + 90k + 7.5k = 142.5k.
    const mix = householdYieldMix(d)
    expect(mix.stock).toBeCloseTo(1_185 / 1_950, 14)
    expect(mix.bond).toBeCloseTo(622.5 / 1_950, 14)
    expect(mix.cash).toBeCloseTo(142.5 / 1_950, 14)
    const out = taxableYieldProfile(d)
    expect(out.pool).toBe(out.built)
    // U3 step 1 (the table module's header): 2.26627% of $900,000 is $20,396.
    expect(Math.round((out.pool.ordinary + out.pool.qualified + out.pool.capitalGainDistributions) * 900_000)).toBe(20_396)
  })
})

describe('the pool (R8)', () => {
  it('AE8: a $300,000 typed account (1.0% ordinary, 1.0% qualified) beside a $100,000 untyped one at AE6’s estimate — 1.25275% ordinary, 0.8985% qualified, a quarter on the estimate', () => {
    // The typed account's forms: 1a $6,000 of which 1b $3,000, no interest, on a December 31 balance of $300,000 —
    // (6,000 − 3,000) / 300,000 = 1.0% ordinary and 3,000 / 300,000 = 1.0% qualified.
    const typedForm: YieldFormV12 = { ...AE4_FORM, ordinaryDividends: 6_000, qualifiedDividends: 3_000, capitalGainDistributions: 0, interest: 0, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 300_000 }
    expectRates(formRates(typedForm), { ordinary: 0.01, qualified: 0.01, capitalGainDistributions: 0, taxFree: 0 })
    const d = facts([brokerage(300_000, { id: 'typed', yieldForm: typedForm }), brokerage(100_000, { id: 'untyped' })])
    const out = taxableYieldProfileFrom(d, AE6_TABLE)
    // By hand: ordinary (300,000 × 1.0% + 100,000 × 2.011%) / 400,000 = (3,000 + 2,011) / 400,000 = 1.25275%;
    // qualified (3,000 + 594) / 400,000 = 0.8985%.
    expectRates(out.pool, { ordinary: 0.0125275, qualified: 0.008985, capitalGainDistributions: 0, taxFree: 0 })
    expectRates(out.built, { ordinary: 0.02011, qualified: 0.00594, capitalGainDistributions: 0, taxFree: 0 })
    expect(out.estimatedAccounts).toEqual([{ index: 1, id: 'untyped' }])
    const onEstimate = out.estimatedAccounts.reduce((t, a) => t + d.enteredAccounts[a.index]!.valueToday!, 0)
    expect(onEstimate / 400_000, 'a quarter of the pool rests on the estimate').toBe(0.25)
  })

  it('only brokerage accounts weigh the pool: a pre-tax or Roth account’s dollars never enter it (they still set the household blend)', () => {
    const typed = brokerage(200_000, { yieldForm: AE4_FORM })
    const d = facts([typed, { ownerIndex: 0, kind: 'traditional-ira', valueToday: 800_000, manualBlend: exact(60, 35, 5) }])
    const out = taxableYieldProfileFrom(d, AE6_TABLE)
    // The one brokerage account is typed, so the pool is its own rates exactly (a mean over one account).
    expectRates(out.pool, formRates(AE4_FORM))
    expect(out.estimatedAccounts).toEqual([])
  })

  it('an account without an id is listed by its place alone', () => {
    const out = taxableYieldProfileFrom(facts([brokerage(50_000)]), AE6_TABLE)
    expect(out.estimatedAccounts).toEqual([{ index: 0 }])
  })

  it('no brokerage account: the pool is the estimate (same object), never NaN, no account listed', () => {
    const out = taxableYieldProfileFrom(facts([{ ownerIndex: 0, kind: 'roth-ira', valueToday: 500_000, manualBlend: exact(60, 35, 5) }]), AE6_TABLE)
    expect(out.pool).toBe(out.built)
    expect(allFinite(out.pool)).toBe(true)
    expectRates(out.pool, { ordinary: 0.02011, qualified: 0.00594, capitalGainDistributions: 0, taxFree: 0 })
    expect(out.estimatedAccounts).toEqual([])
  })

  it('brokerage accounts all at $0 (a typed one among them): the pool is the estimate (same object), never NaN, no account listed', () => {
    const d = facts([brokerage(0, { yieldForm: AE4_FORM }), brokerage(0), { ownerIndex: 0, kind: 'roth-ira', valueToday: 500_000, manualBlend: exact(60, 35, 5) }])
    const out = taxableYieldProfileFrom(d, AE6_TABLE)
    expect(out.pool).toBe(out.built)
    expect(allFinite(out.pool)).toBe(true)
    expect(out.estimatedAccounts).toEqual([])
  })

  it('no account at all, or every account at $0: the shares follow the run’s stock weight of 0 (bonds 1), so the estimate is the bond sleeve’s rate, never NaN', () => {
    for (const accounts of [[], [brokerage(0), { ownerIndex: 0, kind: 'roth-ira', valueToday: 0, manualBlend: exact(100, 0, 0) } as EnteredAccount]]) {
      const d = facts(accounts)
      expect(householdYieldMix(d)).toEqual({ stock: 0, bond: 1, cash: 0 })
      const out = taxableYieldProfileFrom(d, AE6_TABLE)
      expect(out.pool).toBe(out.built)
      expectRates(out.pool, { ordinary: 0.05, qualified: 0, capitalGainDistributions: 0, taxFree: 0 })
      expect(out.estimatedAccounts).toEqual([])
    }
  })

  it('brokerage accounts with dollars and no form: the pool is the estimate (same object), and each such account is listed', () => {
    const d = facts([brokerage(100_000, { id: 'a' }), brokerage(0, { id: 'empty' }), brokerage(200_000, { id: 'b' })])
    const out = taxableYieldProfileFrom(d, AE6_TABLE)
    expect(out.pool).toBe(out.built)
    expect(out.estimatedAccounts).toEqual([{ index: 0, id: 'a' }, { index: 2, id: 'b' }])
  })
})

describe('the household’s three shares — the blend growth uses', () => {
  it('sum to 1, and the stock share equals householdStockWeight on every dev seed where that is non-null (fund rows, classified tickers, hand mixes)', () => {
    let checked = 0
    for (const [key, d] of Object.entries(DEV_SEEDS)) {
      const w = householdStockWeight(d)
      if (w === null) continue
      const mix = householdYieldMix(d)
      expect(mix.stock + mix.bond + mix.cash, key).toBeCloseTo(1, 12)
      expect(mix.stock, key).toBe(w)
      checked += 1
    }
    expect(checked, '[non-vacuity] the seeds were walked').toBeGreaterThan(30)
    // The seeds reach every branch of `blendSourceOf`: a fund row (`dip`'s VTI) and a hand mix (`health`).
    expect(DEV_SEEDS.dip.enteredAccounts.some((a) => a.ticker !== undefined)).toBe(true)
  })

  it('a classified ticker (one the fund table lacks) reads the household’s classification, as the run does', () => {
    const d: Pick<ScenarioDraft, 'enteredAccounts' | 'tickerClassifications'> = {
      enteredAccounts: [brokerage(100_000, { ticker: 'ZZZQX', manualBlend: exact(100, 0, 0) }), { ownerIndex: 0, kind: 'roth-ira', valueToday: 100_000, manualBlend: exact(100, 0, 0) }],
      tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'bonds' } },
    }
    expect(householdYieldMix(d)).toEqual({ stock: 0.5, bond: 0.5, cash: 0 })
  })
})

describe('every product params builder carries the profile (KTD4; stop condition 6)', () => {
  /** The draft's own profile, from the one producer. */
  const profileOf = (d: ScenarioDraft) => {
    const { pool, built } = taxableYieldProfile(d)
    return { pool, built }
  }
  const carried = (params: SimulationParams | null | undefined, d: ScenarioDraft, label: string): void => {
    expect(params, `${label}: builds`).toBeTruthy()
    expect(params!.overlay?.taxEnabled, `${label}: a tax-on run`).toBe(true)
    expect(params!.overlay?.taxableYield, `${label}: carries the profile`).toEqual(profileOf(d))
    expect(validateParams(params!), `${label}: the engine admits it`).toBeNull()
  }

  it('the spine (buildSpineParams), on every all-retired dev seed that builds a tax-on overlay', () => {
    let checked = 0
    for (const [key, d] of Object.entries(DEV_SEEDS)) {
      const p = buildSpineParams(d)
      if (p === null || p.overlay === undefined) continue
      carried(p, d, key)
      checked += 1
    }
    expect(checked, '[non-vacuity]').toBeGreaterThan(10)
    // A typed form rides through: the pool is its own mean, never the estimate.
    const typed: ScenarioDraft = {
      ...DEV_SEEDS.health,
      enteredAccounts: DEV_SEEDS.health.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: AE4_FORM } : a)),
    }
    const p = buildSpineParams(typed)
    carried(p, typed, 'health with a typed form')
    expect(p!.overlay!.taxableYield!.pool).not.toEqual(p!.overlay!.taxableYield!.built)
    expectRates(p!.overlay!.taxableYield!.pool, formRates(AE4_FORM))
  })

  it('each date-route candidate (buildDateInput → buildCandidateParams), at every offset in the window', () => {
    const d = DEV_SEEDS.date
    const input = buildDateInput(d)
    expect(input).not.toBeNull()
    expect(input!.params.overlay?.taxableYield).toEqual(profileOf(d))
    for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) {
      const c = buildCandidateParams(input!, y, DATE_SEARCH_PATHS.final)
      expect(c.overlay?.taxableYield, `offset ${y}`).toEqual(profileOf(d))
    }
  })

  it('a what-if’s run (applyBundle → the table base the slot runs)', () => {
    const d = DEV_SEEDS.health
    const applied = applyBundle(d, [{ kind: 'aca-subsidy', enhanced: true }], d.startCalendarYear)
    if (!applied.ok) throw new Error(`[test setup] refused: ${JSON.stringify(applied.refusal)}`)
    const base = buildTableBase(applied.draft, undefined, 'entered', { leftOver: { fromPlan: undefined } })
    if (base.kind !== 'run') throw new Error(`[test setup] withheld: ${base.reason}`)
    carried(base.params, applied.draft, 'the what-if')
  })

  it('the solve request (buildSolveRequest): its base params', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.health, chosenGoal: 'leave-more' }
    const req = buildSolveRequest(d, 20_790)
    if (typeof req === 'string') throw new Error(`[test setup] refused: ${req}`)
    expect(req.base.overlay?.taxableYield).toEqual(profileOf(d))
  })

  it('a draft that builds no tax overlay (no accounts, no premium, no income, no gift) carries no profile', () => {
    const bare: ScenarioDraft = { ...DEV_SEEDS.retired, enteredAccounts: [], incomeStreams: [] }
    expect(bare.health.enrolledPremiumMonthlyToday, '[test setup] no marketplace premium').toBeUndefined()
    expect(bare.oneTimeInflows, '[test setup] no one-time money').toBeUndefined()
    const p = buildSpineParams(bare)
    expect(p).not.toBeNull()
    expect(p!.overlay).toBeUndefined()
  })
})

describe('the yield charged (the yearly yield build’s U4): what intake hands the engine, end to end', () => {
  it('Treasury interest typed in box 3 lands in ordinary income and in NC’s and PA’s bases (box 1 leaves it out; the Treasury exemption is a named residual)', () => {
    // AE4's forms with $400 in box 3, on $400,000 at the year's top: ordinary (6,000 − 5,000 + 2,000 + 400) = 3,400, qualified
    // 5,000, distributions 1,000, tax-free 1,500 (never in a state base). By hand: NC 3.99% × 9,400 = 375.06, PA 3.07% ×
    // 9,400 = 288.58 — where box 3 at $0 reads 9,000: 359.10 and 276.30.
    const rates = formRates({ ...AE4_FORM, treasuryInterest: 400 })
    const reads = taxableYieldReads(taxableYieldForYear(400_000, rates)!)
    expect(reads.ordinary).toBeCloseTo(3_400, 9)
    expect(reads.stateBase).toBeCloseTo(9_400, 9)
    const rise = (state: 'NC' | 'PA', base: number) => {
      const ctx = { state, filing: 'mfj' as const, calendarYear: 2026, priceShift: 0 as const, pretaxDistribution: 0, conversion: 0, ongoingTaxable: 100_000, realizedGain: 0, ssBenefitTaxable: 0, minLivingAge: 66 }
      return stateIncomeTax({ ...ctx, taxableYield: base }) - stateIncomeTax(ctx)
    }
    expect(rise('NC', reads.stateBase)).toBeCloseTo(375.06, 9)
    expect(rise('PA', reads.stateBase)).toBeCloseTo(288.58, 9)
    const noBox3 = taxableYieldReads(taxableYieldForYear(400_000, formRates(AE4_FORM))!)
    expect(rise('NC', noBox3.stateBase)).toBeCloseTo(359.1, 9)
    expect(rise('PA', noBox3.stateBase)).toBeCloseTo(276.3, 9)
  })

  it('the household with no accounts (`householdStockWeight` null) that later builds taxable money: a gift lands, and the next year pays the bond sleeve’s estimate on it — never NaN', () => {
    const giftOnly: ScenarioDraft = {
      ...DEV_SEEDS.retired,
      enteredAccounts: [],
      incomeStreams: [],
      oneTimeInflows: [{ id: 'g', kind: 'gift', name: 'A gift', year: DEV_SEEDS.retired.startCalendarYear, amountReal: 200_000 }],
    }
    expect(householdStockWeight(giftOnly), '[test setup] no accounts: the run grows at a stock weight of 0').toBeNull()
    const params = buildSpineParams(giftOnly)
    expect(params?.overlay?.taxableYield, 'the gift builds an overlay, which carries the profile').toBeDefined()
    const bond = SHIPPED_YIELD_TABLE.bond
    expectRates(params!.overlay!.taxableYield!.built, {
      ordinary: bond.yield * (1 - bond.qualifiedShare - bond.distributionShare),
      qualified: bond.yield * bond.qualifiedShare,
      capitalGainDistributions: bond.yield * bond.distributionShare,
      taxFree: 0,
    })
    // The overlay year loop on that very profile. A run whose total is $0 ends in year 0 (the year loop's ruin floor), so
    // the money it holds before the gift is a $1,000 Roth, nothing it is asked to fund: the yield alone is read.
    const rows: LedgerLoopRow[] = []
    runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 1_000 }, [0, 0], [0, 0], [0, 0], 0, 'proportional', { taxEnabled: true, rmdEnabled: false, household: { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1960 }, spouse: { birthYear: 1961 } } }, {
      oneTimeInflows: [{ year: 2026, cashReal: 200_000 }],
      taxableYield: params!.overlay!.taxableYield!,
      ledgerOut: rows,
    })
    expect(rows[0]!.start.taxable, 'year 0 opens with no taxable money').toBe(0)
    expect('taxableYield' in rows[0]!, 'so it pays no yield').toBe(false)
    const y1 = rows[1]!.taxableYield!
    expect(rows[1]!.start.taxable, 'the gift is there next year').toBeGreaterThan(0)
    expect(Object.values(y1).every((x) => Number.isFinite(x))).toBe(true)
    expect(y1.ordinary / rows[1]!.start.taxable).toBeCloseTo(bond.yield, 12)
  })
})
