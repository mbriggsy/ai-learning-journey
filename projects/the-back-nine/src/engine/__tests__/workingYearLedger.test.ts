/**
 * The working-year money picture — U6a (A7 of `docs/plans/features/working-year-pay-check-build-spec.md`: R16;
 * KTD12). One engine producer composes year 0 of a W-present run's check line by line, and every later
 * working year that changes or runs short, through the same functions the run's year loop calls.
 *
 * THE ORACLES. Every line's VALUE is pinned two ways: against the overlay's own recorded year (the probe hook,
 * `Object.is` — the picture can never drift from the run), and, where a figure is the point of the arm, by a
 * figure typed here by hand from the primaries (DND 012): the 2026 brackets and standard deductions (Rev.
 * Proc. 2025-32) and 2027's from its own year on (Rev. Proc. 2026-35), FICA's 6.2 % + 1.45 % (26 U.S.C. §3101), §86's worksheet (IRS Pub 915) and the earnings
 * test's worked example re-derived in `earningsTest.test.ts`. The later-year events are typed from each
 * household's own calendar (who claims when, who turns 65 when, which law step lands when), never read back
 * from the producer.
 *
 * THE CONSTRUCTS are the date route's own window-top candidates (`buildCandidateParams(input,
 * DATE_OFFSET_WINDOW_TOP, 1)`), built here from test-local households: what U6b's intake read will hand the
 * producer. Each runs a ten-year horizon, the window itself, so every year the picture reads is a working year
 * (one arm cuts the horizon shorter, to pin the producer's cap). A retired member under 65 still needs an
 * entered marketplace quote for `validateParams` (the coverage rule): `acaZeros` enters a $0 one.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { personOffsetsFor, simulate, type SimOutput } from '@engine/simulate'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { earningsTestSchedule, type EarningsTestYears } from '@engine/earningsTest'
import {
  prepareWorkingYearFloor,
  workingYearCashLines,
  workingYearLawSteps,
  type PreparedWorkingYearFloor,
  type WorkingYearCashLines,
} from '@engine/taxOverlay'
import {
  roundLinesToBottomLine,
  workingYearBottomLine,
  workingYearLedger,
  type WorkingYearDraftEvent,
} from '@engine/workingYearLedger'
import { validationMarket } from '@engine/reference/methodology'
import { stateRateForYear } from '@engine/constants'
import type {
  AccountBalances,
  ConversionEntry,
  IncomeParams,
  InheritedLedgerParams,
  PersonContributionStreams,
  PersonInputs,
  RetirementState,
  SimulationParams,
  WorkingYearLedger,
  WorkingYearLedgerEvent,
  WorkingYearLedgerYear0,
} from '@shared/model'

const START = 2026
const WINDOW = DATE_OFFSET_WINDOW_TOP
const cents = (x: number): number => Math.round(x * 100)
const flat = (n: number, v: number): number[] => Array.from({ length: n }, () => v)

/** A working member (the candidate moves their stop to the window top); the overlay's birth year is START − age. */
const worker = (p: Partial<PersonInputs> & Pick<PersonInputs, 'currentAge'>): PersonInputs => ({
  sex: 'male',
  birthYear: START - p.currentAge,
  retirementAge: p.currentAge + 1,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 67,
  ...p,
})
const retiree = (p: Partial<PersonInputs> & Pick<PersonInputs, 'currentAge'>): PersonInputs => ({
  sex: 'female',
  birthYear: START - p.currentAge,
  retirementAge: p.currentAge,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 67,
  ...p,
})

interface Household {
  readonly people: readonly PersonInputs[]
  readonly W: number
  readonly state?: RetirementState
  readonly buckets?: AccountBalances
  readonly pretaxByPerson?: readonly number[]
  readonly contributionsByPerson?: readonly PersonContributionStreams[]
  readonly income?: IncomeParams
  readonly irmaaSeed?: readonly number[]
  readonly extras?: readonly number[]
  readonly conversions?: readonly ConversionEntry[]
  readonly hsaOwnerIndex?: number
  /** Each member's entered working-year investment income (I). */
  readonly investment?: readonly number[]
  /** A retired member under 65: the coverage rule wants a marketplace quote for each such year (0 = none). */
  readonly acaZeros?: boolean
  /** Gap 4's U12: the loans' real charge in each year of the window. */
  readonly loan?: readonly number[]
}

/** The window-top candidate for a household — the run U6b's intake read will hand the producer. */
const candidateOf = (h: Household): SimulationParams => {
  const buckets = h.buckets ?? { taxable: 0, pretax: 400_000, roth: 0 }
  const base: SimulationParams = {
    initialPortfolio: buckets.taxable + buckets.pretax + buckets.roth + (buckets.hsa ?? 0),
    annualSpendingReal: 40_000,
    stockWeight: 0.5,
    people: h.people,
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'pre-tax-first',
    market: validationMarket.value,
    paths: 1,
    maxHorizonYears: WINDOW,
    longevityMode: 'fixed-horizon',
    ...(h.loan !== undefined ? { loanPaymentsReal: h.loan } : {}),
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: START,
      buckets,
      filing: h.people.length > 1 ? 'mfj' : 'single',
      healthcareEnabled: true,
      ...(h.state !== undefined ? { retirementState: h.state } : {}),
      ...(h.pretaxByPerson !== undefined ? { pretaxByPerson: h.pretaxByPerson } : {}),
      ...(h.conversions !== undefined ? { conversions: h.conversions } : {}),
      ...(h.income !== undefined ? { income: h.income } : {}),
      ...(h.irmaaSeed !== undefined ? { irmaaMagiSeed: h.irmaaSeed } : {}),
      ...(h.extras !== undefined ? { medicareExtrasMonthly: h.extras } : {}),
      ...(h.hsaOwnerIndex !== undefined ? { hsaOwnerIndex: h.hsaOwnerIndex } : {}),
      ...(h.acaZeros ? { enrolledPremium: flat(WINDOW, 0), slcsp: flat(WINDOW, 0) } : {}),
      accumulation: { contributionsByPerson: h.contributionsByPerson ?? h.people.map(() => ({})) },
    },
  }
  return buildCandidateParams(
    {
      params: base,
      // D1's working-year IRMAA figure: pay plus the entered investment income, for a working member.
      workingYearIrmaaMagiByPerson: h.people.map((p, i) =>
        p.retirementAge > p.currentAge ? p.earnedIncomeReal + (h.investment?.[i] ?? 0) : 0,
      ),
      ...(h.investment !== undefined ? { workingYearInvestmentByPerson: h.investment } : {}),
      workingYearCostReal: h.W,
    },
    WINDOW,
    1,
  )
}

const ledgerOf = (params: SimulationParams, draftEvents: readonly WorkingYearDraftEvent[] = []): WorkingYearLedger =>
  workingYearLedger({ params, draftEvents })

const dist = (o: SimOutput) => {
  if (o.indeterminate) throw new Error(`unexpected indeterminate: ${o.reason}`)
  if (o.infeasible) throw new Error(`unexpected infeasible: ${o.reason}`)
  return o.distribution
}

/** The run's own composed years, through the probe hook: one path, fixed horizon, every year a working year. */
const recordedYears = (params: SimulationParams) => {
  const byYear: { floor: PreparedWorkingYearFloor; lines: WorkingYearCashLines }[] = []
  const d = dist(
    simulate(params, 11, {
      healthReadout: true,
      _workingYearProbe: { checkComposed: (t, floor, lines) => (byYear[t] = { floor, lines }) },
    }),
  )
  expect(byYear.length, 'the run composed a check in every working year').toBe(WINDOW)
  return { byYear, healthReadout: d.healthReadout }
}

/** Year 0 matches the overlay's own year 0 line for line, every named later year's cash its own year's — and
 *  every later year the RUN finds short is named (R16), whatever the picture's own composition says. */
const expectMatchesTheRun = (params: SimulationParams, ledger: WorkingYearLedger): void => {
  const { byYear } = recordedYears(params)
  const l = byYear[0]!.lines
  const y0 = ledger.year0
  expect(y0.comingIn.pay.exact).toBe(l.pay)
  expect(y0.comingIn.socialSecurity.exact).toBe(l.socialSecurity)
  expect(y0.comingIn.otherIncome.exact).toBe(l.ongoingIncome)
  expect(y0.goingOut.payrollTax.exact).toBe(l.payroll.total)
  expect(y0.goingOut.taxOnOutsideIncome.exact).toBe(l.taxOnOutsideIncome)
  expect(y0.goingOut.ownDeposits.exact).toBe(l.ownDeposits)
  expect(y0.goingOut.workingYearCost.exact).toBe(l.workingYearCost)
  // Gap 4's U12: the loan line is the run's own, and present exactly when the run's year 0 carries one.
  expect('loanPayments' in y0.goingOut).toBe('loanPayments' in l)
  expect(y0.goingOut.loanPayments?.exact).toBe(l.loanPayments)
  expect(y0.cash).toBe(l.cash)
  for (const y of ledger.laterYears) expect(y.cash, `year ${y.yearsIn}`).toBe(byYear[y.yearsIn]!.lines.cash)
  const named = new Set(ledger.laterYears.map((y) => y.yearsIn))
  for (let t = 1; t < byYear.length; t++) {
    if (workingYearBottomLine(byYear[t]!.lines.cash) < 0) expect(named.has(t), `the run's short year ${t} is named`).toBe(true)
  }
  // The every-year field (the whole-window rebuild's KTD1): every year of the window, named or not, is the run's own
  // cash and its print on the one grain; entry 0 is year 0's.
  expect(ledger.workingYears.length, 'one entry per working year').toBe(byYear.length)
  ledger.workingYears.forEach((w, t) => {
    expect(w.yearsIn, `entry ${t}`).toBe(t)
    expect(w.calendarYear, `entry ${t}'s calendar year`).toBe(y0.calendarYear + t)
    expect(Object.is(w.cash, byYear[t]!.lines.cash), `year ${t}'s cash`).toBe(true)
    expect(w.bottomLine, `year ${t}'s print`).toBe(workingYearBottomLine(byYear[t]!.lines.cash))
  })
  expect(ledger.workingYears[0]!.bottomLine).toBe(y0.bottomLine)
}

/** The producer's picture of a run, cross-checked against the run itself. */
const checked = (params: SimulationParams, draftEvents: readonly WorkingYearDraftEvent[] = []): WorkingYearLedger => {
  const ledger = ledgerOf(params, draftEvents)
  expectMatchesTheRun(params, ledger)
  return ledger
}

const lineSum = (y0: WorkingYearLedgerYear0): number =>
  y0.comingIn.pay.dollars +
  y0.comingIn.socialSecurity.dollars +
  y0.comingIn.otherIncome.dollars -
  y0.goingOut.payrollTax.dollars -
  y0.goingOut.taxOnOutsideIncome.dollars -
  y0.goingOut.ownDeposits.dollars -
  y0.goingOut.workingYearCost.dollars -
  (y0.goingOut.loanPayments?.dollars ?? 0)

/** Every number in the picture is finite, and no shown figure is −0 (DND 009). */
const expectFiniteAndSigned = (ledger: WorkingYearLedger): void => {
  const walk = (x: unknown, path: string): void => {
    if (typeof x === 'number') {
      expect(Number.isFinite(x), path).toBe(true)
      if (/dollars$|bottomLine$/.test(path)) expect(Object.is(x, -0), `${path} is −0`).toBe(false)
      return
    }
    if (x !== null && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, `${path}.${k}`)
  }
  walk(ledger, 'ledger')
  for (const a of [
    ledger.year0.comingIn.pay,
    ledger.year0.comingIn.socialSecurity,
    ledger.year0.comingIn.otherIncome,
    ...Object.values(ledger.year0.goingOut),
    ...Object.values(ledger.year0.alsoFromSavings),
    ledger.year0.socialSecurityHeldBack,
  ]) {
    expect(a.dollars).toBeGreaterThanOrEqual(0)
    expect(a.exact).toBeGreaterThanOrEqual(0)
  }
}

/** A printed tax figure in 2026 dollars, `t` years after 2026, by hand: 2026's own in 2026; from 2027 the 2027 table's (Rev.
 *  Proc. 2026-35), brought back one year of prices (the Trustees' 2.41 %) and keeping 0.9972 of the year before's value. */
const law = (printed2026: number, printed2027: number, t: number): number => (t === 0 ? printed2026 : (printed2027 / 1.0241) * 0.9972 ** (t - 1))
/** Single, by hand, `t` years after 2026: the tax on ordinary income that ends inside the 12 % bracket. The deduction is
 *  $16,100 in 2026 and $16,600 in 2027 ($2,050 and $2,100 more at 65), the 10 % bracket $12,400 and $12,800 (`law`). */
const taxOnPay = (income: number, t: number, at65 = false): number => {
  const firstBand = law(12_400, 12_800, t)
  const deduction = at65 ? law(16_100 + 2_050, 16_600 + 2_100, t) : law(16_100, 16_600, t)
  return 0.1 * firstBand + 0.12 * (income - deduction - firstBand)
}
/** A later year's printed bottom line, by hand: the whole dollar at or below the cash (a draw reads a dollar up, a
 *  surplus a dollar down). */
const prints = (cash: number): number => Math.floor(cash)

const eventsOf = (ledger: WorkingYearLedger): { yearsIn: number; events: readonly WorkingYearLedgerEvent[] }[] =>
  ledger.laterYears.map((y) => ({ yearsIn: y.yearsIn, events: y.events }))

/** The producer's own input, the path's earnings-test schedule on the picture's no-death timeline — read here
 *  only to show an arm's premise (what the household's figures do, what each earner's charge does). */
const scheduleOf = (params: SimulationParams): EarningsTestYears => {
  const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
  const deathOffsets = params.people.map(() => params.maxHorizonYears)
  const s = earningsTestSchedule({ people: params.people, offsets, deathOffsets, higherClaimOffset, horizonYears: WINDOW, priceShift: 0, startCalendarYear: START, pretaxPremium: undefined })
  if (!s.tested) throw new Error('the construct never reaches the earnings test')
  return s
}

// ===========================================================================
// THE ONE EARNER — single, 50 in 2026, $40,000 of pay and a $6,000 pre-tax 401(k) deferral, no Social Security,
// no state (A6's hand fixture, `workingYearCheck.test.ts`). By hand, 2026 single (Rev. Proc. 2025-32: standard
// deduction $16,100; 10 % to $12,400, 12 % to $50,400):
//   tax on the pay = 10 % × 12,400 + 12 % × (34,000 − 16,100 − 12,400) = 1,240 + 660 = 1,900;
//   payroll = (6.2 % + 1.45 %) × 40,000 = 3,060;
//   W = 35,000 ⇒ cash = 40,000 − 3,060 − 1,900 − 6,000 − 35,000 = −5,960 (short) in 2026 (the 0.9 % line is nowhere
//   near); −5,944.90 in 2027, on that year's own higher table, and about $6 a year shorter after it, as the deduction and
//   the brackets slip behind prices (`taxOnPay`).
// ===========================================================================
const EARNER = worker({ sex: 'female', currentAge: 50, earnedIncomeReal: 40_000 })
const earner = (W: number): SimulationParams =>
  candidateOf({ people: [EARNER], W, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }] })
/** The one earner's cash `t` years in, by hand, before any loan. */
const earnerCash = (W: number, t: number): number => 40_000 - 3_060 - taxOnPay(34_000, t) - 6_000 - W

describe('year 0, line by line (R16, KTD12): the one earner', () => {
  it('short: pay 40,000 · payroll −3,060 · tax −1,900 · deposits −6,000 · W −35,000 ⇒ Short $5,960 — and it is the run’s own year 0', () => {
    const params = earner(35_000)
    const ledger = ledgerOf(params)
    const y0 = ledger.year0
    expect(y0.calendarYear).toBe(2026)
    expect(y0.comingIn.pay.dollars).toBe(40_000)
    expect(y0.comingIn.socialSecurity.dollars).toBe(0)
    expect(y0.comingIn.otherIncome.dollars).toBe(0)
    expect(y0.goingOut.payrollTax.dollars).toBe(3_060)
    expect(y0.goingOut.taxOnOutsideIncome.dollars).toBe(1_900)
    expect(y0.goingOut.ownDeposits.dollars).toBe(6_000)
    expect(y0.goingOut.workingYearCost.dollars).toBe(35_000)
    expect(cents(y0.cash)).toBe(-596_000)
    expect(y0.bottomLine).toBe(-5_960)
    expect(lineSum(y0)).toBe(y0.bottomLine)
    expect(y0.savingsTaxLine).toBe(true) // the shortfall is drawn from savings
    expectMatchesTheRun(params, ledger)
    expectFiniteAndSigned(ledger)
  })

  it('every later year is short with no event of its own (less in 2027, then a few dollars more each year): each is named, every one `stillShort` (year 0 was short)', () => {
    const ledger = ledgerOf(earner(35_000))
    expect(ledger.laterYears.map((y) => y.yearsIn)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    // 2027: tax 1,884.90, cash −5,944.90. 2035: the deduction $15,849.80 and the first bracket $12,221.54, tax 1,933.59,
    // cash −5,993.59.
    expect([prints(earnerCash(35_000, 1)), prints(earnerCash(35_000, 9))], 'the hand figures').toEqual([-5_945, -5_994])
    for (const y of ledger.laterYears) {
      expect(y.events).toEqual([{ code: 'stillShort' }])
      expect(y.bottomLine).toBe(prints(earnerCash(35_000, y.yearsIn)))
      expect(y.calendarYear).toBe(START + y.yearsIn)
      expect(y.withheldBasis).toBe('law')
    }
  })

  it('a higher-taxes copy: year 0 is the run’s own, its stressed tax lines included (build 2’s whole-file review, round 1, A4)', () => {
    // The picture prepared year 0's floor without the params' `taxRateFactor` while the overlay's year loop passes it,
    // so a stressed read printed an unstressed year 0 above a credit capped on the stressed run.
    const params = { ...earner(20_000), taxRateFactor: 1.2 }
    const stressed = checked(params)
    expect(stressed.year0.goingOut.taxOnOutsideIncome.exact, '[non-vacuous] the factor raises year 0’s tax').toBeGreaterThan(ledgerOf(earner(20_000)).year0.goingOut.taxOnOutsideIncome.exact)
  })

  it('not short: W = 20,000 ⇒ Left over $9,040, no later year named, no worded tax line (nothing drawn, nothing billed)', () => {
    const params = earner(20_000)
    const ledger = ledgerOf(params)
    expect(ledger.year0.bottomLine).toBe(9_040)
    expect(lineSum(ledger.year0)).toBe(9_040)
    expect(ledger.year0.savingsTaxLine).toBe(false)
    expect(ledger.laterYears).toEqual([])
    expectMatchesTheRun(params, ledger)
  })
})

// ===========================================================================
// SOCIAL SECURITY WHILE WORKING — U3's worked example (`earningsTest.test.ts`): both born 1963, 63 in 2026. He
// claimed at 62 on a PIA of $25,714.32 a year ($1,500.00 a month after the reduction) and works for $60,000; she
// is on the spousal benefit alone ($696.40 a month). The test holds back $17,760.60 of 2026's $26,356.80 and pays
// $8,596.20. Beside it here: her pension of $7,200 a year, his $5,000 deferral with a $2,500 match (never charged),
// W = $30,000. By hand, 2026 joint (Rev. Proc. 2025-32: standard deduction $32,200; 10 % to $24,800, 12 % to
// $100,800):
//   B = 60,000 − 5,000 + 7,200 = 62,200; provisional = 62,200 + ½ × 8,596.20 = 66,498.10, over $44,000, so the
//   taxable benefit is the 85 % cap, 0.85 × 8,596.20 = 7,306.77 (Pub 915: 6,000 + 0.85 × 22,498.10 is larger);
//   taxable income = 62,200 + 7,306.77 − 32,200 = 37,306.77; tax = 2,480 + 12 % × 12,506.77 = 3,980.8124;
//   T(0, ss) = 0 (provisional 4,298.10 is under $32,000), so the tax on the outside income is $3,980.81;
//   payroll = 7.65 % × 60,000 = 4,590;
//   cash = 60,000 + 8,596.20 + 7,200 − 4,590 − 3,980.8124 − 5,000 − 30,000 = 32,225.3876.
// ===========================================================================
const HIM = worker({ currentAge: 63, birthYear: 1963, earnedIncomeReal: 60_000, pia: 25_714.32, socialSecurityClaimAge: 62 })
const HER = retiree({ currentAge: 63, birthYear: 1963, socialSecurityClaimAge: 62 })
const claimingCouple = candidateOf({
  people: [HIM, HER],
  W: 30_000,
  acaZeros: true,
  contributionsByPerson: [{ pretax: flat(WINDOW, 5_000), employerMatch: flat(WINDOW, 2_500) }, {}],
  income: { incomeByPerson: [{}, { grossFull: flat(WINDOW, 7_200), taxableFull: flat(WINDOW, 7_200) }] },
})

describe('Social Security while working (R12, R16): the paid figure is in the sum, the held-back figure is named beside it', () => {
  it('2026: paid $8,596.20 in the lines, $17,760.60 held back outside them; the lines sum to the dollar', () => {
    const ledger = ledgerOf(claimingCouple)
    const y0 = ledger.year0
    expect(cents(y0.comingIn.socialSecurity.exact)).toBe(859_620)
    expect(cents(y0.socialSecurityHeldBack.exact)).toBe(1_776_060)
    expect(y0.socialSecurityHeldBack.dollars).toBe(17_761)
    expect(y0.withheldBasis).toBe('law')
    // Both 63, both years from FRA: every month held back is credited (the schedule's own reason, passed on).
    expect(y0.heldBackRaise).toEqual({ credited: true, untilBirthMonth: false, pastFullRetirementAge: false })
    expect(cents(y0.comingIn.otherIncome.exact)).toBe(720_000)
    expect(cents(y0.goingOut.ownDeposits.exact)).toBe(500_000) // the match is the employer’s, never charged
    expect(cents(y0.goingOut.payrollTax.exact)).toBe(459_000)
    expect(cents(y0.goingOut.taxOnOutsideIncome.exact)).toBe(398_081)
    expect(cents(y0.cash)).toBe(3_222_539)
    // Largest remainder: $8,596.20 → $8,596 and $3,980.81 → $3,981, against Left over $32,225.
    expect(y0.comingIn.socialSecurity.dollars).toBe(8_596)
    expect(y0.goingOut.taxOnOutsideIncome.dollars).toBe(3_981)
    expect(y0.bottomLine).toBe(32_225)
    expect(lineSum(y0)).toBe(32_225) // the held-back $17,761 is not in it
    expectMatchesTheRun(claimingCouple, ledger)
    expectFiniteAndSigned(ledger)
  })

  it('the later years, by their own calendar: 2027 reads its own exempt amount; 2028 both turn 65 and her Medicare starts; 2029 the senior bonus ends; 2030 his test steps; 2031 his credit starts', () => {
    // 2027: the lower exempt amount goes from $24,480 to 2027's, $24,958.50 in 2026 dollars, so his excess falls from
    // 17,760 to 17,520 and the couple is paid $8,836.60 where 2026 paid $8,596.20 (`earningsTest.test.ts`): a test step with
    // no claim. 2028 and 2029 hold that amount level, so it is never named again. 2028: both are 65 (count65 0 → 2, tax on the outside income was owed in 2027) and her
    // onset is 65 (she is retired); his is the stop. 2029: the bonus window [2025, 2028] closes, and 2028's MAGI
    // (≈ $69,500) was under the $150,000 phase-out start. 2030 is his FRA year: eleven months of $5,000 is under the
    // higher amount, so nothing is held back — the paid figure jumps to $26,356.80 with no claim. 2031 pays both
    // benefits recomputed on the 33 credited months ($32,302.80), again with no claim: both are test steps.
    const s = scheduleOf(claimingCouple)
    expect([0, 1, 2, 3, 4, 5].map((t) => cents(s.paid[t]!)), 'paid, 2026 to 2031').toEqual([859_620, 883_660, 883_660, 883_660, 2_635_680, 3_230_280])
    const ledger = ledgerOf(claimingCouple)
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 1, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 2, events: [{ code: 'medicareStarts', person: 1 }, { code: 'turns65', person: 0 }, { code: 'turns65', person: 1 }] },
      { yearsIn: 3, events: [{ code: 'seniorBonusSunset' }] },
      { yearsIn: 4, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 5, events: [{ code: 'earningsTestStep' }] },
    ])
    expect(ledger.laterYears.map((y) => y.calendarYear)).toEqual([2027, 2028, 2029, 2030, 2031])
    for (const y of ledger.laterYears) expect(y.bottomLine).toBeGreaterThan(0)
  })
})

// ===========================================================================
// THE FRA-YEAR FLAG (KTD11's stopgap): the held-back figure in a year that may hold FRA is "at most".
// ===========================================================================
describe('the full-retirement-age year carries `fraYearAtMost` (KTD11, R16)', () => {
  it('a 1959-born early claimant working in 2026 (his FRA year, 66 and 10 months): year 0 holds back $8,280, at most', () => {
    // FRA 802 months: the latest birth month leaves 9 pre-FRA months. Excess = (9 × 120,000 − 12 × 65,160) ÷ 36
    // = 298,080 ÷ 36 = $8,280, a whole dollar (§403(f)(3), the 1-for-3 amount; FR Doc 2025-19763's $65,160).
    const params = candidateOf({
      people: [worker({ currentAge: 67, birthYear: 1959, earnedIncomeReal: 120_000, pia: 30_000, socialSecurityClaimAge: 62 })],
      W: 60_000,
    })
    const ledger = ledgerOf(params)
    expect(ledger.year0.withheldBasis).toBe('fraYearAtMost')
    expect(cents(ledger.year0.socialSecurityHeldBack.exact)).toBe(828_000)
    // The stopgap credits none of its months, so the picture never claims their later raise.
    expect(ledger.year0.heldBackRaise).toEqual({ credited: false, untilBirthMonth: true, pastFullRetirementAge: false })
    expectMatchesTheRun(params, ledger)
  })

  it('a younger worker’s pay holding back a spouse past FRA: his months are credited, hers raise nothing by law', () => {
    // He: born 1964, 62, claimed at 62, works for $60,000. She: born 1958 (FRA 66y8m), 68, spousal only on his
    // record. His excess is charged against the family on his record, her spousal months too; she is past FRA
    // all year, so §402(q)(7) has no reduction month to remove for them.
    const params = candidateOf({
      people: [
        worker({ currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: 60_000, pia: 24_000, socialSecurityClaimAge: 62 }),
        retiree({ currentAge: 68, birthYear: 1958, socialSecurityClaimAge: 62 }),
      ],
      W: 60_000,
      irmaaSeed: [70_000, 70_000], // she is on Medicare: the lookback's two years, under the first tier
    })
    const ledger = ledgerOf(params)
    expect(ledger.year0.socialSecurityHeldBack.exact).toBeGreaterThan(0)
    expect(ledger.year0.heldBackRaise).toEqual({ credited: true, untilBirthMonth: false, pastFullRetirementAge: true })
  })

  it('a year with nothing held back carries no reason at all', () => {
    const params = candidateOf({ people: [worker({ currentAge: 58, birthYear: 1968, earnedIncomeReal: 120_000, pia: 30_000 })], W: 60_000 })
    const ledger = ledgerOf(params)
    expect(ledger.year0.socialSecurityHeldBack.exact).toBe(0)
    expect(ledger.year0.heldBackRaise).toEqual({ credited: false, untilBirthMonth: false, pastFullRetirementAge: false })
  })

  it('a 1960-born early claimant: 2026 holds back the whole benefit (the law’s figure); the 2027 entry, his FRA year, is a test step at most', () => {
    // Claimed at 62: $2,500 × 0.70 = $1,750 a month, $21,000 a year. 2026 (age 66): (120,000 − 24,480) ÷ 2 = 47,760
    // ≥ 21,000, so all of it is held back, paid $0. 2027 (age 67), on 2027's higher amount ($66,321.65 in 2026 dollars):
    // (11 × 120,000 − 12 × 66,321.65) ÷ 36 = 14,559.45 → $14,559 held back, $6,441 paid.
    const params = candidateOf({
      people: [worker({ currentAge: 66, birthYear: 1960, earnedIncomeReal: 120_000, pia: 30_000, socialSecurityClaimAge: 62 })],
      W: 60_000,
    })
    const ledger = ledgerOf(params)
    expect(ledger.year0.withheldBasis).toBe('law')
    expect(ledger.year0.comingIn.socialSecurity.exact).toBe(0)
    expect(cents(ledger.year0.socialSecurityHeldBack.exact)).toBe(2_100_000)
    const y2027 = ledger.laterYears.find((y) => y.calendarYear === 2027)
    expect(y2027?.withheldBasis).toBe('fraYearAtMost')
    expect(y2027?.events).toEqual([{ code: 'earningsTestStep' }])
    expect([cents(scheduleOf(params).withheld[1]!), cents(scheduleOf(params).paid[1]!)]).toEqual([1_455_900, 644_100])
    expectMatchesTheRun(params, ledger)
  })
})

// ===========================================================================
// THE LATER-YEAR EVENTS (KTD12): a quiet household names nothing, and each discrete step names its own year.
// The lone worker: 55 in 2026 (born 1971), $90,000 of pay, a $20,000 401(k) deferral (under the 50+ ceiling),
// an HSA at the self-only ceiling with the age-55 catch-up ($5,400), drifting down as the catch-up's frozen
// $1,000 erodes, a nominal-flat $12,000 pension already in pay (eroding with prices), a claim at 67 (2038 —
// past the window). The deduction and the brackets slip behind prices too. Every change is drift, so nothing is named.
// ===========================================================================
const LONE = worker({ currentAge: 55, birthYear: 1971, earnedIncomeReal: 90_000, pia: 30_000, socialSecurityClaimAge: 67 })
const loneStreams: PersonContributionStreams = {
  pretax: flat(WINDOW, 20_000),
  hsa: Array.from({ length: WINDOW }, (_, t) => 5_400 - 10 * t),
}
const erodingPension = Array.from({ length: WINDOW }, (_, t) => 12_000 / 1.025 ** t)
const loneHousehold = (over: Partial<Household> = {}): Household => ({
  people: [LONE],
  W: 40_000,
  hsaOwnerIndex: 0,
  contributionsByPerson: [loneStreams],
  income: { incomeByPerson: [{ grossFull: erodingPension, taxableFull: erodingPension }] },
  ...over,
})

describe('the later years (KTD12): drift never names a year; each discrete event does, gated on this household', () => {
  it('no events: the lone worker, no state — `laterYears` is empty', () => {
    const params = candidateOf(loneHousehold())
    const ledger = ledgerOf(params)
    expect(ledger.laterYears).toEqual([])
    expect(ledger.year0.bottomLine).toBeGreaterThan(0)
    expectMatchesTheRun(params, ledger)
  })

  it('one event: plus a retired, already-claimed spouse of 67 — exactly one entry, the 2029 senior-bonus sunset', () => {
    // She (born 1959) claimed at 65 and is on Medicare from the start, so nothing about her changes; neither
    // spouse has a spousal excess (each PIA is over half the other's). One 65+ filer puts the bonus on 2026–2028
    // returns (MAGI ≈ $100,000, under the $150,000 start), and 2029 is the first year past its window.
    const params = candidateOf(
      loneHousehold({
        people: [LONE, retiree({ currentAge: 67, birthYear: 1959, pia: 24_000, socialSecurityClaimAge: 65 })],
        W: 50_000,
        irmaaSeed: [80_000, 80_000],
        contributionsByPerson: [loneStreams, {}],
        income: { incomeByPerson: [{ grossFull: erodingPension, taxableFull: erodingPension }, {}] },
      }),
    )
    const ledger = ledgerOf(params)
    expect(ledger.laterYears).toHaveLength(1)
    expect(ledger.laterYears[0]).toMatchObject({ yearsIn: 3, calendarYear: 2029, events: [{ code: 'seniorBonusSunset' }] })
    expectMatchesTheRun(params, ledger)
  })

  it('NC: the same lone worker in North Carolina — exactly 2027, 2030 and 2033 (S.L. 2026-41’s rate steps)', () => {
    const params = candidateOf(loneHousehold({ state: 'NC' }))
    const ledger = ledgerOf(params)
    expect(ledger.laterYears.map((y) => y.calendarYear)).toEqual([2027, 2030, 2033])
    for (const y of ledger.laterYears) expect(y.events).toEqual([{ code: 'stateRateStep' }])
    // Non-vacuity: NC's line is really in the tax on the outside income (the gate reads it).
    const noState = ledgerOf(candidateOf(loneHousehold()))
    expect(ledger.year0.goingOut.taxOnOutsideIncome.exact).toBeGreaterThan(noState.year0.goingOut.taxOnOutsideIncome.exact)
    expectMatchesTheRun(params, ledger)
  })

  it('a later short year: a $30,000 pension that ends after 2029 turns 2030 short — the stream’s end names it, every short year after is `stillShort`', () => {
    // $60,000 of pay, no deposits, W = $60,000. 2026–2029: B = 90,000, taxable 73,900, tax 1,240 + 4,560 + 22 % ×
    // 23,500 = 10,970; cash = 60,000 + 30,000 − 4,590 − 10,970 − 60,000 = 14,440 (2026's figures; 2027–2029 owe a little
    // less). From 2030: B = 60,000, which at 2026's figures owes 1,240 + 12 % × 31,500 = 5,020; on 2030's deduction
    // ($16,073.58) and first bracket ($12,394.08) it owes 5,023.29; cash = 60,000 − 4,590 − 5,023.29 − 60,000 = −9,613.29.
    const pension = Array.from({ length: WINDOW }, (_, t) => (t < 4 ? 30_000 : 0))
    const params = candidateOf({
      people: [worker({ currentAge: 55, birthYear: 1971, earnedIncomeReal: 60_000, pia: 30_000, socialSecurityClaimAge: 67 })],
      W: 60_000,
      income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension }] },
    })
    const ledger = ledgerOf(params, [{ yearsIn: 4, code: 'incomeEnds', person: 0 }])
    expect(ledger.year0.bottomLine).toBe(14_440)
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 4, events: [{ code: 'incomeEnds', person: 0 }] },
      ...[5, 6, 7, 8, 9].map((yearsIn) => ({ yearsIn, events: [{ code: 'stillShort' }] })),
    ])
    const cashFrom2030 = (t: number) => 60_000 - 4_590 - taxOnPay(60_000, t) - 60_000
    expect(prints(cashFrom2030(4)), 'the hand figure').toBe(-9_614)
    for (const y of ledger.laterYears) expect(y.bottomLine).toBe(prints(cashFrom2030(y.yearsIn)))
    expectMatchesTheRun(params, ledger)
  })

  it('a short year after a year that was not short, with no event named, is `erosion`', () => {
    // The same household with the year-4 pension end left unnamed (a draft that missed it): 2030 is short with no
    // event, the year before was not.
    const pension = Array.from({ length: WINDOW }, (_, t) => (t < 4 ? 30_000 : 0))
    const ledger = checked(
      candidateOf({
        people: [worker({ currentAge: 55, birthYear: 1971, earnedIncomeReal: 60_000, pia: 30_000, socialSecurityClaimAge: 67 })],
        W: 60_000,
        income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension }] },
      }),
    )
    expect(ledger.laterYears[0]).toMatchObject({ yearsIn: 4, events: [{ code: 'erosion' }] })
    expect(ledger.laterYears.slice(1).every((y) => y.events[0]?.code === 'stillShort')).toBe(true)
  })

  it('catch-up step-down: a 63-year-old at the 60–63 catch-up steps down at 64 (2027, the deposits reason); 65 in 2028; the bonus ends 2029', () => {
    // 2026 deferral $35,750 (the $24,500 limit + the $11,250 ages-60–63 catch-up), then $32,500 (+ the $8,000 50+
    // catch-up) from 64. No Social Security. He turns 65 in 2028 with federal tax owed in 2027, so the larger
    // deduction lowers it; the bonus then rides the 2028 return (MAGI $67,500) and ends after it.
    const params = candidateOf({
      people: [worker({ currentAge: 63, birthYear: 1963, earnedIncomeReal: 100_000 })],
      W: 30_000,
      contributionsByPerson: [{ pretax: Array.from({ length: WINDOW }, (_, t) => (t === 0 ? 35_750 : 32_500)) }],
    })
    const ledger = ledgerOf(params, [{ yearsIn: 1, code: 'catchUpStepDown', person: 0 }])
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 1, events: [{ code: 'catchUpStepDown', person: 0 }] },
      { yearsIn: 2, events: [{ code: 'turns65', person: 0 }] },
      { yearsIn: 3, events: [{ code: 'seniorBonusSunset' }] },
    ])
    expectMatchesTheRun(params, ledger)
  })

  it('a claim and a spousal start: he files at 67 in 2029 and her spousal benefit starts with it; he turns 65 in 2027', () => {
    // He: born 1962, 64, $80,000, PIA $36,000, files at 67 (his FRA — untested). She: born 1960, 66, retired, her
    // own $6,000 PIA claimed at 62; her spousal excess (half his PIA, less hers) starts when he files. Both 65+
    // from 2027, so the bonus ends after 2028 — 2029 carries it beside the two starts.
    const him = worker({ currentAge: 64, birthYear: 1962, earnedIncomeReal: 80_000, pia: 36_000, socialSecurityClaimAge: 67 })
    const her = retiree({ currentAge: 66, birthYear: 1960, pia: 6_000, socialSecurityClaimAge: 62 })
    const couple = (people: PersonInputs[]) => candidateOf({ people, W: 40_000, irmaaSeed: [70_000, 70_000] })
    const params = couple([him, her])
    const ledger = ledgerOf(params)
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 1, events: [{ code: 'turns65', person: 0 }] },
      {
        yearsIn: 3,
        events: [{ code: 'claim', person: 0 }, { code: 'spousalStart', person: 1 }, { code: 'seniorBonusSunset' }],
      },
    ])
    expectMatchesTheRun(params, ledger)
    // The same household listed the other way round: the events keep their fixed order (code, then person).
    const swapped = checked(couple([her, him]))
    expect(eventsOf(swapped)[1]).toEqual({
      yearsIn: 3,
      events: [{ code: 'claim', person: 1 }, { code: 'spousalStart', person: 0 }, { code: 'seniorBonusSunset' }],
    })
  })

  it('a claim the test holds back in full still names its year: the held-back figure moves while the paid one stays $0', () => {
    // Born 1964, 62, $150,000, PIA $30,000 claimed at 63 (2027): 48 months early, 75 % → $1,875 a month, $22,500
    // a year; (150,000 − 24,958.50) ÷ 2 → 62,520 ≥ 22,500, so all of it is held back and 2027 pays $0, as 2026 did.
    // He turns 65 in 2029 (tax owed in 2028 — the bonus window is closed by then). 2031 is his FRA year: the
    // stopgap's eleven months hold back all eleven of theirs ((11 × 150,000 − 12 × 66,321.65) ÷ 36 → 23,726 ≥ 20,625)
    // and the twelfth is paid; 2032 pays the benefit recomputed on its 48 credited months, untested — two steps.
    const params = candidateOf({
      people: [worker({ currentAge: 62, birthYear: 1964, earnedIncomeReal: 150_000, pia: 30_000, socialSecurityClaimAge: 63 })],
      W: 80_000,
    })
    const ledger = ledgerOf(params)
    expect(ledger.year0.comingIn.socialSecurity.exact).toBe(0)
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 1, events: [{ code: 'claim', person: 0 }] },
      { yearsIn: 3, events: [{ code: 'turns65', person: 0 }] },
      { yearsIn: 5, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 6, events: [{ code: 'earningsTestStep' }] },
    ])
    expect(ledger.laterYears.map((y) => y.withheldBasis)).toEqual(['law', 'law', 'fraYearAtMost', 'law'])
    expectMatchesTheRun(params, ledger)
  })

  it('a spousal-only filer’s own filing is her claim: her Social Security starts with it in 2027 (and he turns 65 that year)', () => {
    // He: born 1962, 64, $80,000, PIA $36,000 claimed at 62 in 2024. She: born 1965, 61, retired, no PIA of her
    // own, files at 62 in 2027 — her spousal benefit (half his PIA) starts with her filing, his having filed.
    const params = candidateOf({
      people: [
        worker({ currentAge: 64, birthYear: 1962, earnedIncomeReal: 80_000, pia: 36_000, socialSecurityClaimAge: 62 }),
        retiree({ currentAge: 61, birthYear: 1965, socialSecurityClaimAge: 62 }),
      ],
      W: 40_000,
      acaZeros: true,
    })
    const ledger = ledgerOf(params)
    expect(ledger.laterYears[0]).toMatchObject({
      yearsIn: 1,
      events: [{ code: 'claim', person: 1 }, { code: 'turns65', person: 0 }],
    })
    expectMatchesTheRun(params, ledger)
  })

  it('gated on this household: turning 65 and the bonus’s end name nothing where no federal tax on the outside income is owed', () => {
    // Born 1962, 64, $10,000 of pay, no Social Security: under the $16,100 deduction, so the larger deduction at
    // 65 (2027) and the bonus ending after 2028 move nothing.
    const params = candidateOf({ people: [worker({ currentAge: 64, birthYear: 1962, earnedIncomeReal: 10_000 })], W: 5_000 })
    const ledger = checked(params)
    expect(ledger.year0.goingOut.taxOnOutsideIncome.exact).toBe(0)
    expect(ledger.laterYears).toEqual([])
  })

  it('turning 65 is named where it LOWERS the tax, even to $0: $17,000 of pay owes $90 at 64 and nothing at 65', () => {
    // Single, born 1962, $17,000 of pay, W = $5,000. 2026: 10 % × (17,000 − 16,100) = $90. 2027: the larger deduction at 65
    // and the bonus take it to $0 — the bottom line rises $90 (payroll 1,300.50: 10,609.50 → 10,699.50). 2029
    // owes nothing either, nor does any year after it (17,000 is under the 65+ deduction even in 2035: (16,600 + 2,100) ÷ 1.0241
    // × 0.9972⁸ = 17,854.90), so the bonus's end names nothing.
    const ledger = checked(candidateOf({ people: [worker({ currentAge: 64, birthYear: 1962, earnedIncomeReal: 17_000 })], W: 5_000 }))
    expect(ledger.year0.bottomLine).toBe(10_609)
    expect(ledger.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([[1, 10_699, [{ code: 'turns65', person: 0 }]]])
  })

  it('gated on this household: NC’s rate steps are named where NC’s line is above 0 — and only there', () => {
    // $14,000 of pay: under the $16,100 federal deduction (federal $0) but over NC’s $12,750 (state > $0) — the
    // steps are named. $10,000: under both — nothing is.
    const at = (pay: number) =>
      checked(candidateOf({ people: [worker({ currentAge: 55, birthYear: 1971, earnedIncomeReal: pay })], W: 5_000, state: 'NC' }))
    const named = at(14_000)
    expect(named.year0.goingOut.taxOnOutsideIncome.exact).toBeGreaterThan(0)
    expect(named.laterYears.map((y) => y.calendarYear)).toEqual([2027, 2030, 2033])
    expect(at(10_000).laterYears).toEqual([])
  })

  it('gated on this household: a bonus phased out by income has no sunset to name', () => {
    // Joint: he is 60, $225,000 of pay; she is 67, retired, $36,000 of Social Security from 65. The taxable benefit
    // (≈ 0.85 × 36,000) puts 2028’s MAGI near $256,000 — past the $250,000 where the bonus is gone — so 2029 is
    // not named (without the benefit, $225,000 would still have left a bonus). He turns 65 in 2031 and files at 67
    // in 2033 (his FRA: untested).
    const params = candidateOf({
      people: [
        worker({ currentAge: 60, birthYear: 1966, earnedIncomeReal: 225_000, pia: 30_000, socialSecurityClaimAge: 67 }),
        retiree({ currentAge: 67, birthYear: 1959, pia: 36_000, socialSecurityClaimAge: 65 }),
      ],
      W: 120_000,
      irmaaSeed: [250_000, 250_000],
    })
    const ledger = ledgerOf(params)
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 5, events: [{ code: 'turns65', person: 0 }] },
      { yearsIn: 7, events: [{ code: 'claim', person: 0 }] },
    ])
    expectMatchesTheRun(params, ledger)
  })

  it('the bonus’s MAGI is the costliest reading’s: investment income read as ordinary income phases it out, so no sunset is named', () => {
    // Joint: he is 60, $225,000 of pay and $30,000 of entered investment income (I); she is 67, retired, no
    // benefit. The costliest reading takes I as ordinary income: MAGI $255,000, past the $250,000 where the bonus is
    // gone. (The reading without I, $225,000, would still carry a bonus.) I is taxed but never money in (R5).
    const params = candidateOf({
      people: [
        worker({ currentAge: 60, birthYear: 1966, earnedIncomeReal: 225_000 }),
        retiree({ currentAge: 67, birthYear: 1959 }),
      ],
      W: 120_000,
      investment: [30_000, 0],
      irmaaSeed: [250_000, 250_000],
    })
    const ledger = ledgerOf(params)
    expect(ledger.year0.comingIn.pay.exact).toBe(225_000)
    expect(ledger.year0.comingIn.otherIncome.exact).toBe(0)
    expect(eventsOf(ledger)).toEqual([{ yearsIn: 5, events: [{ code: 'turns65', person: 0 }] }])
    expectMatchesTheRun(params, ledger)
  })

  it('the bonus’s end is named where it RAISES the tax from $0: a 2028 return the bonus zeroed, a 2029 one that owes', () => {
    // Single, born 1960 (66), $20,000 of pay, no Social Security, W = $10,000. By hand (Rev. Proc. 2025-32): the
    // deduction is 16,100 + 2,050 (65+, unmarried) + the bonus, so 2026–2028 owe $0; 2029 has no bonus, and its deduction
    // (2027's 16,600 + 2,100) is worth 18,700 ÷ 1.0241 × 0.9972² = 18,157.82: 10 % × (20,000 − 18,157.82) = $184.22. Payroll
    // 7.65 % × 20,000 = 1,530; cash 8,470 through 2028, then 8,285.78.
    const single = checked(candidateOf({ people: [worker({ currentAge: 66, birthYear: 1960, earnedIncomeReal: 20_000 })], W: 10_000 }))
    expect(single.year0.goingOut.taxOnOutsideIncome.exact).toBe(0)
    expect(single.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([[3, 8_285, [{ code: 'seniorBonusSunset' }]]])
    // Joint, both born 1960, $22,000 of pay each, W = $30,000: 2027's 33,200 + 2 × 1,700 = 36,600, worth 36,600 ÷ 1.0241 ×
    // 0.9972² = 35,538.84 in 2029, against 44,000 owes 10 % × 8,461.16 = $846.12 — the two bonuses zeroed it through 2028. Cash
    // 44,000 − 3,366 − 30,000 = 10,634, then 9,787.88.
    const couple = checked(
      candidateOf({
        people: [
          worker({ currentAge: 66, birthYear: 1960, earnedIncomeReal: 22_000 }),
          worker({ sex: 'female', currentAge: 66, birthYear: 1960, earnedIncomeReal: 22_000 }),
        ],
        W: 30_000,
      }),
    )
    expect(couple.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([[3, 9_787, [{ code: 'seniorBonusSunset' }]]])
  })

  it('the bonus’s end is NOT named where it moves nothing: a pension that ends after 2028 leaves 2029 owing $0', () => {
    // Single, born 1960, $10,000 of pay and a $20,000 pension through 2028, W = $5,000. 2026–2028 owe tax on
    // $30,000 against a deduction under it; 2029's $10,000 is far under the 65+ deduction alone (18,157.82),
    // so losing the bonus raised nothing: only the pension's end is named. Cash 2029 = 10,000 − 765 − 5,000 = 4,235.
    const pension = Array.from({ length: WINDOW }, (_, t) => (t < 3 ? 20_000 : 0))
    const ledger = checked(
      candidateOf({
        people: [worker({ currentAge: 66, birthYear: 1960, earnedIncomeReal: 10_000 })],
        W: 5_000,
        income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension }] },
      }),
      [{ yearsIn: 3, code: 'incomeEnds', person: 0 }],
    )
    expect(ledger.year0.goingOut.taxOnOutsideIncome.exact).toBeGreaterThan(0)
    expect(ledger.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([[3, 4_235, [{ code: 'incomeEnds', person: 0 }]]])
  })

  it('the bonus’s sunset reads the year before’s own MAGI: a 2029 claim that would phase it out is not read back into 2028', () => {
    // Single, born 1960, $150,000 of pay, PIA $40,000 filed at 69 in 2029 (24 delayed months: $49,600, untested
    // past FRA). 2028's MAGI is the pay alone, inside the $75,000–$175,000 phase-out (6 %), so 2028 carried a
    // bonus and 2029 loses it; 2029's own MAGI (the pay plus 85 % of $49,600) is past where the bonus is gone,
    // so a sunset read on 2029's benefit would find no bonus and name nothing.
    const ledger = checked(
      candidateOf({
        people: [worker({ currentAge: 66, birthYear: 1960, earnedIncomeReal: 150_000, pia: 40_000, socialSecurityClaimAge: 69 })],
        W: 60_000,
      }),
    )
    expect(eventsOf(ledger)).toEqual([{ yearsIn: 3, events: [{ code: 'claim', person: 0 }, { code: 'seniorBonusSunset' }] }])
  })

  it('beside a claim, a credit taking effect is still the test’s own step: 2033 names his claim AND her credit', () => {
    // Both born 1965 (61). She works for $90,000, PIA $24,000, files at 65 (2030): 24 months early, $20,800 a
    // year, all held back in 2030–2031 ((90,000 − 24,958.50) ÷ 2 → 32,520); 2032 is her FRA year (KTD11's stopgap:
    // (11 × 90,000 − 12 × 66,321.65) ÷ 36 → $5,392 held back, at most). 2033: her withheld months are credited and
    // nothing is held back. He works for $10,000, PIA $12,000, files at 68 in 2033 ($12,960; his PIA is half
    // hers, so no spousal excess either way). 2033's Social Security rises by his $12,960 AND her credit — two
    // reasons. Both turn 65 in 2030, with tax owed on $100,000 of pay in 2029.
    const ledger = checked(
      candidateOf({
        people: [
          worker({ currentAge: 61, birthYear: 1965, earnedIncomeReal: 10_000, pia: 12_000, socialSecurityClaimAge: 68 }),
          worker({ sex: 'female', currentAge: 61, birthYear: 1965, earnedIncomeReal: 90_000, pia: 24_000, socialSecurityClaimAge: 65 }),
        ],
        W: 40_000,
      }),
    )
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 4, events: [{ code: 'claim', person: 1 }, { code: 'turns65', person: 0 }, { code: 'turns65', person: 1 }] },
      { yearsIn: 6, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 7, events: [{ code: 'claim', person: 0 }, { code: 'earningsTestStep' }] },
    ])
    expect(ledger.laterYears.map((y) => y.withheldBasis)).toEqual(['law', 'fraYearAtMost', 'law'])
  })

  it('beside a claim, a release alone and a credit alone are each the test’s own step (her claim in his FRA year, or the year after)', () => {
    // He is the worked example's (born 1963, $60,000, $1,500 a month from 62): 2026 holds back 17,760 of his 18,000 and
    // 2027–2029 17,520, on 2027's exempt amount — its own step, in 2027 alone; 2030 is his FRA year, and eleven months of
    // $5,000 is under the higher amount, so nothing is held — a RELEASE
    // with no credit yet; 2031 pays his benefit recomputed on the credited months — a CREDIT with nothing left to
    // release. She (born 1963, retired, her own $24,000 PIA, no spousal excess either way) files at 67 (2030) or at
    // 68 (2031), so her claim lands beside each in turn. Both turn 65 in 2028 (her Medicare starts; he still
    // works), and the bonus ends after 2028.
    const withHerClaimAt = (claimAge: number) =>
      checked(
        candidateOf({
          people: [HIM, retiree({ currentAge: 63, birthYear: 1963, pia: 24_000, socialSecurityClaimAge: claimAge })],
          W: 30_000,
          acaZeros: true,
        }),
      )
    const common = [
      { yearsIn: 1, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 2, events: [{ code: 'medicareStarts', person: 1 }, { code: 'turns65', person: 0 }, { code: 'turns65', person: 1 }] },
      { yearsIn: 3, events: [{ code: 'seniorBonusSunset' }] },
    ]
    expect(eventsOf(withHerClaimAt(67))).toEqual([
      ...common,
      { yearsIn: 4, events: [{ code: 'claim', person: 1 }, { code: 'earningsTestStep' }] },
      { yearsIn: 5, events: [{ code: 'earningsTestStep' }] },
    ])
    expect(eventsOf(withHerClaimAt(68))).toEqual([
      ...common,
      { yearsIn: 4, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 5, events: [{ code: 'claim', person: 1 }, { code: 'earningsTestStep' }] },
    ])
  })

  it('beside a claim the test holds back in full, a spouse’s release is still the test’s own step — though the household’s held-back figure RISES', () => {
    // He: born 1964, 62, $150,000, PIA $30,000 claimed at 63 (2027): 48 months early, 25 % off ⇒ $1,875 a month,
    // $22,500 a year; (150,000 − 24,958.50) ÷ 2 → 62,520 ≥ 22,500, so all of it is held back from 2027. She: born
    // 1960, 66, $60,000, PIA $24,000 claimed at 62: 60 months early, 30 % off ⇒ $1,400 a month, $16,800 a year;
    // 2026 (before her FRA year) (60,000 − 24,480) ÷ 2 = 17,760 ≥ 16,800 holds it all back; 2027 is her FRA year,
    // (11 × 60,000 − 12 × 66,321.65) ÷ 36 < 0, so nothing is — her $16,800 is RELEASED. Each PIA is over half the
    // other's: no spousal excess. 2027 pays $16,800 (hers) and holds back $22,500 (his): the held-back figure
    // rises by $5,700, so read on the household it hid her release, and the year's only reason was his claim,
    // paid $0. By who charged it: her excess's charge falls 16,800 → 0 while his rises 0 → 22,500.
    // 2028 pays her benefit recomputed on 2026's twelve credited months (48 months early: $18,000) — a credit.
    // 2029: he turns 65 (tax owed on $210,000 of pay), and the bonus she carried on the 2028 return (MAGI about
    // $225,000, under where the $6,000 is gone) ends. 2031 is his FRA year: the stopgap holds back eleven of his
    // months (23,726 ≥ 20,625) and pays the twelfth; 2032 pays his benefit recomputed on 2027–2030's 48 months
    // ($30,000), untested — two more steps.
    const params = candidateOf({
      people: [
        worker({ currentAge: 62, birthYear: 1964, earnedIncomeReal: 150_000, pia: 30_000, socialSecurityClaimAge: 63 }),
        worker({ sex: 'female', currentAge: 66, birthYear: 1960, earnedIncomeReal: 60_000, pia: 24_000, socialSecurityClaimAge: 62 }),
      ],
      W: 120_000,
    })
    const s = scheduleOf(params)
    expect([cents(s.withheld[0]!), cents(s.withheld[1]!)], 'the household’s held-back figure rises').toEqual([1_680_000, 2_250_000])
    expect([cents(s.paid[0]!), cents(s.paid[1]!)]).toEqual([0, 1_680_000])
    expect([cents(s.chargedExcess[1]![0]!), cents(s.chargedExcess[1]![1]!)], 'her charge falls: the release').toEqual([1_680_000, 0])
    expect([cents(s.chargedExcess[0]![0]!), cents(s.chargedExcess[0]![1]!)], 'his starts with his claim').toEqual([0, 2_250_000])
    const ledger = checked(params)
    expect(eventsOf(ledger)).toEqual([
      { yearsIn: 1, events: [{ code: 'claim', person: 0 }, { code: 'earningsTestStep' }] },
      { yearsIn: 2, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 3, events: [{ code: 'turns65', person: 0 }, { code: 'seniorBonusSunset' }] },
      { yearsIn: 5, events: [{ code: 'earningsTestStep' }] },
      { yearsIn: 6, events: [{ code: 'earningsTestStep' }] },
    ])
    expect(ledger.laterYears.map((y) => y.withheldBasis)).toEqual(['law', 'law', 'law', 'fraYearAtMost', 'law'])
  })

  it('a spousal start on a working earner’s record releases nothing: his own hold falls by 404.439’s split, and only her claim is named', () => {
    // He: born 1964, 62, works, claimed at 62. She: born 1962, 64, retired, no PIA of her own; she
    // files at 66 (2028), starting her spousal excess on his record: half his PIA, 12 months early, 11/12 of it
    // (25/36 % a month), dime-floored monthly. 2027 is his own step, on 2027's exempt amount ($24,958.50 in 2026 dollars),
    // which 2028 holds level. From 2028 his excess is charged against the family — his benefit
    // and hers — and the month it runs out is split his PIA : her full spousal rate (1 : 0.5), each share floored
    // to the dollar. His charge stands, so nothing is released; his OWN benefit's hold falls (read per payee, a
    // release), and the household's held-back figure moves only by the floors — either way.
    //  · PIA $24,000, $50,000 of pay: his $1,400.00 a month; hers $916.60. Excess (50,000 − 24,958.50) ÷ 2 → 12,520.
    //    2027: eight months of $1,400 (11,200) and $1,320 of the ninth ⇒ $12,520.00 held, $4,280.00 paid. 2028: the
    //    family's $2,316.60 a month, five months (11,583.00), then 937.00 of the sixth — its rest, 1,379.60,
    //    pays him ⌊919.73⌋ = $919 and her ⌊459.87⌋ = $459 ⇒ $938.60 held that month, $12,521.60 in all (UP
    //    $1.60); his own hold 5 × 1,400 + 481 = $7,481 (DOWN from $12,520).
    //  · PIA $24,180, $42,000 of pay: his $1,410.50 a month; hers $923.50. Excess (42,000 − 24,958.50) ÷ 2 → 8,520.
    //    2027: six months (8,463.00), then 57.00 of the seventh, whose rest 1,353.50 is paid $1,353 ⇒ $57.50
    //    held that month, $8,520.50 in all. 2028: the family's $2,334.00 a month, three months (7,002.00), then
    //    1,518.00 of the fourth — its rest, 816.00, pays him $544 and her $272 ⇒ $8,520.00 held (DOWN $0.50:
    //    read on the household, a release) and $19,488 paid; his own hold 3 × 1,410.50 + 866.50 = $5,098.
    const withHim = (pia: number, pay: number) =>
      candidateOf({
        people: [
          worker({ currentAge: 62, birthYear: 1964, earnedIncomeReal: pay, pia, socialSecurityClaimAge: 62 }),
          retiree({ currentAge: 64, birthYear: 1962, socialSecurityClaimAge: 66 }),
        ],
        W: 30_000,
        acaZeros: true,
        irmaaSeed: [50_000, 50_000],
      })
    for (const [pia, pay, held2027, held2028, charge] of [
      [24_000, 50_000, 1_252_000, 1_252_160, 1_252_000],
      [24_180, 42_000, 852_050, 852_000, 852_000],
    ] as const) {
      const params = withHim(pia, pay)
      const s = scheduleOf(params)
      expect([cents(s.withheld[1]!), cents(s.withheld[2]!)], `PIA ${pia}: the household's held-back figure`).toEqual([held2027, held2028])
      expect([cents(s.chargedExcess[0]![1]!), cents(s.chargedExcess[0]![2]!)], `PIA ${pia}: his charge stands`).toEqual([charge, charge])
      const ledger = checked(params)
      expect(ledger.laterYears.find((y) => y.yearsIn === 1)?.events, `PIA ${pia}: 2027, his own step`).toContainEqual({ code: 'earningsTestStep' })
      expect(ledger.laterYears.find((y) => y.yearsIn === 2)?.events, `PIA ${pia}: 2028`).toEqual([{ code: 'claim', person: 1 }])
    }
    expect(cents(scheduleOf(withHim(24_180, 42_000)).paid[2]!)).toBe(1_948_800)
  })

  it('2027’s new exempt amount beside a claim is the test’s own step: it lowers his charge, which her claim never does', () => {
    // The household above with her filing a year sooner (born 1961, 66 in 2027). 2026 charges him (50,000 − 24,480) ÷ 2 =
    // 12,760; 2027 12,520, on that year's own amount: a release, so 2027 names both. 2028 holds the amount level: nothing.
    const params = candidateOf({
      people: [
        worker({ currentAge: 62, birthYear: 1964, earnedIncomeReal: 50_000, pia: 24_000, socialSecurityClaimAge: 62 }),
        retiree({ currentAge: 65, birthYear: 1961, socialSecurityClaimAge: 66 }),
      ],
      W: 30_000,
      irmaaSeed: [50_000, 50_000],
    })
    expect([0, 1, 2].map((t) => cents(scheduleOf(params).chargedExcess[0]![t]!))).toEqual([1_276_000, 1_252_000, 1_252_000])
    const ledger = checked(params)
    expect(ledger.laterYears.find((y) => y.yearsIn === 1)?.events).toEqual([{ code: 'claim', person: 1 }, { code: 'earningsTestStep' }])
    expect(ledger.laterYears.find((y) => y.yearsIn === 2)).toBeUndefined()
  })

  it('turning 65 is named where the year itself owes: a claim at 65 makes 2031 owe after five years under the deduction', () => {
    // Single, born 1966 (60), $15,800 of pay — under the deduction in every year before the claim ($16,100 in 2026; 2027's
    // $16,600 is worth 16,073.58 by 2030), so 2026–2030 owe $0 — and a PIA of $40,000 filed at 65 in 2031: 24 months
    // early, 156/180 of it, $2,888.80 a month dime-floored, $34,665.60 a year, nothing held back ($15,800 is under the
    // lower exempt amount). 2031's provisional income is 15,800 + ½ × 34,665.60 = 33,132.80, over the $25,000 line (in
    // real dollars the line is lower still), so at least ½ × 8,132.80 = 4,066.40 of the benefit is taxable: 15,800 +
    // 4,066.40 − (16,600 + 2,100) ÷ 1.0241 × 0.9972⁴ = 19,866.40 − 18,056.28 ≥ 1,810.12 is taxed, $181.01 or more — the year owes,
    // and owes more without the addition at 65. Gated on 2030 alone, it was not named.
    const params = candidateOf({
      people: [worker({ currentAge: 60, birthYear: 1966, earnedIncomeReal: 15_800, pia: 40_000, socialSecurityClaimAge: 65 })],
      W: 12_000,
    })
    const { byYear } = recordedYears(params)
    expect(byYear[4]!.lines.taxOnOutsideIncomeParts.federal, '2030 owes nothing').toBe(0)
    expect(byYear[5]!.lines.taxOnOutsideIncomeParts.federal, '2031 owes').toBeGreaterThan(181)
    expect(cents(byYear[5]!.lines.socialSecurity)).toBe(3_466_560)
    expect(eventsOf(checked(params))).toEqual([{ yearsIn: 5, events: [{ code: 'claim', person: 0 }, { code: 'turns65', person: 0 }] }])
  })

  it('a short year no named event can have made short is short by drift: Medicare’s onset beside it is never the run’s reason', () => {
    // He: born 1971 (55), $20,000 of pay and a nominal-flat $10,000 pension (eroding with prices); she: born 1962
    // (64), retired, Medicare from 65 in 2027, a $0 marketplace quote before it. No federal tax in any year
    // (B = 30,000 in 2026 and less after; the joint deduction is still worth 31,699 in 2035), no state, no Social Security, no deposits; payroll 7.65 % ×
    // 20,000 = 1,530. W = 28,370: cash = 20,000 + 10,000 ÷ 1.025^t − 1,530 − 28,370 = 10,000 ÷ 1.025^t − 9,900 —
    // +100.00 in 2026, then −143.90, −381.86, −614.01, −840.49, −1,061.46, −1,277.03, −1,487.35, −1,692.53,
    // −1,892.71. 2027 turns short by the pension's erosion; its one event, her Medicare, is paid from savings and
    // never in the sum, so it cannot be what made the year short — and the short years after it would read it as
    // theirs. Her turning 65 names nothing (no federal tax either year).
    const pension = Array.from({ length: WINDOW }, (_, t) => 10_000 / 1.025 ** t)
    const ledger = checked(
      candidateOf({
        people: [
          worker({ currentAge: 55, birthYear: 1971, earnedIncomeReal: 20_000 }),
          retiree({ currentAge: 64, birthYear: 1962 }),
        ],
        W: 28_370,
        acaZeros: true,
        irmaaSeed: [30_000, 30_000],
        income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension }, {}] },
      }),
    )
    expect(ledger.year0.bottomLine).toBe(100)
    expect(ledger.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([
      [1, -144, [{ code: 'medicareStarts', person: 1 }, { code: 'erosion' }]],
      ...[-382, -615, -841, -1_062, -1_278, -1_488, -1_693, -1_893].map((b, k) => [k + 2, b, [{ code: 'stillShort' }]]),
    ])
  })

  it('a short year after a short year, whose only event lowers its tax, is `stillShort` beside it; one an income’s end makes shorter is not', () => {
    // Single, born 1964 (62), $40,000 of pay and a $5,000 pension through 2030, no deposits, W = $45,000; 65 in
    // 2029, past the senior bonus's window. By hand (Rev. Proc. 2025-32; 10 % to $12,400, then 12 %): 2026 owes
    // 1,240 + 12 % × (45,000 − 16,100 − 12,400) = 3,220, cash 45,000 − 3,060 − 3,220 − 45,000 = −6,280; 2027, on its own
    // table, 3,204.90, and 2028 $6.15 more. 2029: the deduction is 2027's 16,600 + 2,100, worth 18,157.82 by then, and the
    // bracket 12,428.88: 1,242.89 + 12 % × 14,413.29 = 2,972.48, cash
    // −6,032.48 — still short, and the larger deduction only helped. 2031: the pension's end, on 18,056.28 and 12,359.38:
    // 1,235.94 + 12 % × 9,584.34 = 2,386.06, cash 40,000 − 3,060 − 2,386.06 − 45,000 = −10,446.06 — the end made it
    // shorter, so it is the year's reason.
    const pension = Array.from({ length: WINDOW }, (_, t) => (t < 5 ? 5_000 : 0))
    const ledger = checked(
      candidateOf({
        people: [worker({ currentAge: 62, birthYear: 1964, earnedIncomeReal: 40_000 })],
        W: 45_000,
        income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension }] },
      }),
      [{ yearsIn: 5, code: 'incomeEnds', person: 0 }],
    )
    expect(ledger.year0.bottomLine).toBe(-6_280)
    const printed = (t: number) => prints(40_000 + pension[t]! - 3_060 - taxOnPay(40_000 + pension[t]!, t, t >= 3) - 45_000)
    expect([1, 2, 3, 5].map(printed), 'the hand figures').toEqual([-6_265, -6_272, -6_033, -10_447])
    expect(ledger.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([
      [1, printed(1), [{ code: 'stillShort' }]],
      [2, printed(2), [{ code: 'stillShort' }]],
      [3, printed(3), [{ code: 'turns65', person: 0 }, { code: 'stillShort' }]],
      [4, printed(4), [{ code: 'stillShort' }]],
      [5, printed(5), [{ code: 'incomeEnds', person: 0 }]],
      ...[6, 7, 8, 9].map((t) => [t, printed(t), [{ code: 'stillShort' }]]),
    ])
  })

  it('each event’s direction, on households short in every year: one that cannot lower the bottom line carries `stillShort` beside it, one that can does not', () => {
    // The calendars of the arms above, each under a W no year's pay covers, so every later year is short and
    // follows a short year. Cannot lower it: a claim, a test step, turning 65, a deposit stepping down. Can: a
    // state rate step (the law steps say only THAT the rate moved), the senior bonus's end. Savings deep enough,
    // in a Roth, that no path runs out inside the window.
    const deep = { taxable: 0, pretax: 0, roth: 3_000_000 }
    const shortEvery = (params: SimulationParams, draftEvents: readonly WorkingYearDraftEvent[] = []) => {
      const ledger = checked(params, draftEvents)
      expect(ledger.year0.bottomLine).toBeLessThan(0)
      expect(ledger.laterYears.map((y) => y.yearsIn)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
      for (const y of ledger.laterYears) expect(y.bottomLine, `year ${y.yearsIn}`).toBeLessThan(0)
      return ledger.laterYears.map((y) => y.events)
    }
    const still = [{ code: 'stillShort' }]
    // The 1960-born early claimant ($120,000): 2027 his FRA year's stopgap pays $6,441; 2028 his benefit
    // recomputed on 2026's twelve credited months; the bonus his 2028 return carried (MAGI $120,000, inside the
    // single phase-out) ends with 2029.
    expect(
      shortEvery(
        candidateOf({
          people: [worker({ currentAge: 66, birthYear: 1960, earnedIncomeReal: 120_000, pia: 30_000, socialSecurityClaimAge: 62 })],
          W: 150_000,
          buckets: deep,
        }),
      ),
    ).toEqual([
      [{ code: 'earningsTestStep' }, ...still],
      [{ code: 'earningsTestStep' }, ...still],
      [{ code: 'seniorBonusSunset' }],
      ...[4, 5, 6, 7, 8, 9].map(() => still),
    ])
    // Turning 65 the year a claim makes the year owe (the 2031 arm above).
    expect(
      shortEvery(
        candidateOf({
          people: [worker({ currentAge: 60, birthYear: 1966, earnedIncomeReal: 15_800, pia: 40_000, socialSecurityClaimAge: 65 })],
          W: 60_000,
          buckets: deep,
        }),
      ),
    ).toEqual([...[1, 2, 3, 4].map(() => still), [{ code: 'claim', person: 0 }, { code: 'turns65', person: 0 }, ...still], ...[6, 7, 8, 9].map(() => still)])
    // The 63-year-old's catch-up step-down in 2027, 65 in 2028, the bonus's end in 2029.
    expect(
      shortEvery(
        candidateOf({
          people: [worker({ currentAge: 63, birthYear: 1963, earnedIncomeReal: 100_000 })],
          W: 100_000,
          buckets: deep,
          contributionsByPerson: [{ pretax: Array.from({ length: WINDOW }, (_, t) => (t === 0 ? 35_750 : 32_500)) }],
        }),
        [{ yearsIn: 1, code: 'catchUpStepDown', person: 0 }],
      ),
    ).toEqual([
      [{ code: 'catchUpStepDown', person: 0 }, ...still],
      [{ code: 'turns65', person: 0 }, ...still],
      [{ code: 'seniorBonusSunset' }],
      ...[4, 5, 6, 7, 8, 9].map(() => still),
    ])
    // A claim and a spousal start (the arm above, his filing moved to 68 in 2030, past the bonus's end): he turns
    // 65 in 2027; the bonus both carried on the 2028 return ends with 2029; his own filing in 2030 starts her
    // spousal excess on his record.
    expect(
      shortEvery(
        candidateOf({
          people: [
            worker({ currentAge: 64, birthYear: 1962, earnedIncomeReal: 80_000, pia: 36_000, socialSecurityClaimAge: 68 }),
            retiree({ currentAge: 66, birthYear: 1960, pia: 6_000, socialSecurityClaimAge: 62 }),
          ],
          W: 120_000,
          buckets: deep,
          irmaaSeed: [70_000, 70_000],
        }),
      ),
    ).toEqual([
      [{ code: 'turns65', person: 0 }, ...still],
      still,
      [{ code: 'seniorBonusSunset' }],
      [{ code: 'claim', person: 0 }, { code: 'spousalStart', person: 1 }, ...still],
      ...[5, 6, 7, 8, 9].map(() => still),
    ])
    // The one earner (short $5,960 in 2026 and close to it every year after) with a $2,000 pension that starts in 2029: 12 % of it is taxed,
    // so the year is $1,760 less short, and still short.
    const starting = Array.from({ length: WINDOW }, (_, t) => (t < 3 ? 0 : 2_000))
    expect(
      shortEvery(
        candidateOf({
          people: [EARNER],
          W: 35_000,
          contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }],
          income: { incomeByPerson: [{ grossFull: starting, taxableFull: starting }] },
        }),
        [{ yearsIn: 3, code: 'incomeStarts', person: 0 }],
      ),
    ).toEqual([still, still, [{ code: 'incomeStarts', person: 0 }, ...still], ...[4, 5, 6, 7, 8, 9].map(() => still)])
    // The lone worker in North Carolina: S.L. 2026-41's steps in 2027, 2030 and 2033.
    const nc = shortEvery(candidateOf(loneHousehold({ state: 'NC', W: 120_000, buckets: deep })))
    expect(nc.map((events, k) => [k + 1, events])).toEqual(
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map((t) => [t, [1, 4, 7].includes(t) ? [{ code: 'stateRateStep' }] : still]),
    )
  })

  it('a draft event names the member it is about, once a year: her pension’s end is hers, and two streams ending together are one reason', () => {
    // The worked-example couple (he works; she is retired, on the spousal benefit and a pension): 2032 has no
    // event of its own.
    const in2032 = (ledger: WorkingYearLedger) => ledger.laterYears.find((y) => y.yearsIn === 6)?.events
    expect(in2032(checked(claimingCouple)), 'the control').toBeUndefined()
    const hers = checked(claimingCouple, [{ yearsIn: 6, code: 'incomeEnds', person: 1 }])
    expect(in2032(hers)).toEqual([{ code: 'incomeEnds', person: 1 }])
    const twice = checked(claimingCouple, [
      { yearsIn: 6, code: 'incomeEnds', person: 1 },
      { yearsIn: 6, code: 'incomeEnds', person: 1 },
      { yearsIn: 6, code: 'incomeEnds', person: 0 },
    ])
    expect(in2032(twice)).toEqual([{ code: 'incomeEnds', person: 0 }, { code: 'incomeEnds', person: 1 }])
  })

  it('a draft event outside the later working years is never read; a malformed one throws wherever it sits', () => {
    const params = earner(20_000)
    expect(ledgerOf(params, [{ yearsIn: 0, code: 'incomeStarts', person: 0 }, { yearsIn: 12, code: 'incomeEnds', person: 0 }]).laterYears).toEqual([])
    expect(() => ledgerOf(params, [{ yearsIn: 1.5, code: 'incomeEnds', person: 0 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: -3, code: 'incomeEnds', person: 0 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'incomeEnds', person: 1 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'incomeEnds', person: -1 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'incomeEnds', person: 0.5 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'claim' as never, person: 0 }])).toThrow(/malformed draft event/)
  })
})

// ===========================================================================
// GAP 4's U12 (KTD8, KTD12): a loan in the working years — year 0's own going-out line, and the loan-coded events.
// The one earner at W = 20,000: cash 9,040 before any loan (`earner`'s hand figures above), less the year's loan.
// ===========================================================================
const earnerWithLoan = (loan: readonly number[], W = 20_000): SimulationParams =>
  candidateOf({ people: [EARNER], W, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }], loan })

describe('a loan in the working years (gap 4’s U12, KTD8, KTD12)', () => {
  it('no loan (the absent branch, first): year 0’s going-out lines carry no loan key', () => {
    expect('loanPayments' in ledgerOf(earner(20_000)).year0.goingOut).toBe(false)
  })

  it('a loan that charges nothing in year 0 writes no year-0 line; the later years’ cash still carries it (2026’s 9,040 − 2,500 = 6,540, moved by each year’s own tax)', () => {
    const ledger = checked(earnerWithLoan([0, ...flat(WINDOW - 1, 2_500)]))
    expect('loanPayments' in ledger.year0.goingOut).toBe(false)
    expect(ledger.year0.bottomLine).toBe(9_040)
    // 2027: 9,040 + 15.10 − 2,500 = 6,555.10; 2035: 9,040 − 33.59 − 2,500 = 6,506.41.
    const withLoan = (t: number) => prints(earnerCash(20_000, t) - 2_500)
    expect([withLoan(1), withLoan(9)], 'the hand figures').toEqual([6_555, 6_506])
    expect(ledger.workingYears.slice(1).map((w) => w.bottomLine)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(withLoan))
  })

  it('year 0 shows the loan as its own going-out line, and the lines sum to the bottom line exactly: a $2,500.40 loan reads $2,501 beside “Left over $6,539”', () => {
    // cash = 9,040 − 2,500.40 = 6,539.60, which prints $6,539 (a surplus rounds down). Every other line is whole, so the
    // loan's −2,500.40 takes its floor, −2,501, and the six lines sum to the print with no bump:
    // 40,000 − 3,060 − 1,900 − 6,000 − 20,000 − 2,501 = 6,539.
    const ledger = checked(earnerWithLoan(flat(WINDOW, 2_500.4)))
    const y0 = ledger.year0
    expect(y0.goingOut.loanPayments).toEqual({ dollars: 2_501, exact: 2_500.4 })
    expect(y0.goingOut.workingYearCost).toEqual({ dollars: 20_000, exact: 20_000 })
    expect(cents(y0.cash)).toBe(653_960)
    expect(y0.bottomLine).toBe(6_539)
    expect(lineSum(y0)).toBe(y0.bottomLine)
    expectFiniteAndSigned(ledger)
  })

  it('a loan that ends inside the window names its end the year after its last payment (`loanEnds`): 2031 reads 9,030 where 2026 read 6,540', () => {
    // 2031's tax on the pay is 1,909.38, $9.38 over 2026's: cash 9,040 − 9.38 = 9,030.62, with no loan.
    const loan = Array.from({ length: WINDOW }, (_, t) => (t < 5 ? 2_500 : 0))
    expect(prints(earnerCash(20_000, 5)), 'the hand figure').toBe(9_030)
    const ledger = checked(earnerWithLoan(loan), [{ yearsIn: 5, code: 'loanEnds', loan: 0 }])
    expect(ledger.laterYears.map((y) => [y.yearsIn, y.calendarYear, y.bottomLine, y.events])).toEqual([[5, 2031, 9_030, [{ code: 'loanEnds', loan: 0 }]]])
    expect(ledger.year0.bottomLine).toBe(6_540)
  })

  it('a last payment can never lower the bottom line: a short year naming only `loanEnds` is short by drift too', () => {
    // W = 35,000: cash −5,960 − 2,500 = −8,460 in year 0 and within $16 of it in each of years 1–4, every year short. A draft that named the end in year 3
    // (a wrong year) gives the year no reason to be short, so it continues the short years before it.
    const loan = Array.from({ length: WINDOW }, (_, t) => (t < 5 ? 2_500 : 0))
    const ledger = checked(earnerWithLoan(loan, 35_000), [{ yearsIn: 3, code: 'loanEnds', loan: 0 }])
    expect(ledger.laterYears.find((y) => y.yearsIn === 3)?.events).toEqual([{ code: 'loanEnds', loan: 0 }, { code: 'stillShort' }])
  })

  it('an early payoff names its year (`loanPaidOff`), which can lower the bottom line: its lump turns the year short with no drift named', () => {
    // $2,500 a year in years 0–2, a $30,000 lump in year 3 (what is still owed, paid at once), nothing after: year 3's
    // cash is 9,040 − 30,000 = −20,960, and its tax is $2.82 under 2026's (1,897.18 against 1,900): −20,957.18. Named, the
    // payoff is the year's reason; unnamed (the control), it is erosion.
    const loan = Array.from({ length: WINDOW }, (_, t) => (t < 3 ? 2_500 : t === 3 ? 30_000 : 0))
    const named = checked(earnerWithLoan(loan), [{ yearsIn: 3, code: 'loanPaidOff', loan: 0 }])
    expect(prints(earnerCash(20_000, 3) - 30_000), 'the hand figure').toBe(-20_958)
    expect(named.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([[3, -20_958, [{ code: 'loanPaidOff', loan: 0 }]]])
    const unnamed = checked(earnerWithLoan(loan))
    expect(unnamed.laterYears.map((y) => [y.yearsIn, y.events])).toEqual([[3, [{ code: 'erosion' }]]])
  })

  it('a loan event names the loan it is about, once a year, after the member events, in loan order', () => {
    const ledger = checked(earnerWithLoan(flat(WINDOW, 2_500)), [
      { yearsIn: 2, code: 'loanEnds', loan: 1 },
      { yearsIn: 2, code: 'loanEnds', loan: 0 },
      { yearsIn: 2, code: 'loanEnds', loan: 0 },
      { yearsIn: 2, code: 'incomeEnds', person: 0 },
    ])
    expect(ledger.laterYears[0]).toMatchObject({
      yearsIn: 2,
      events: [{ code: 'incomeEnds', person: 0 }, { code: 'loanEnds', loan: 0 }, { code: 'loanEnds', loan: 1 }],
    })
  })

  it('a malformed loan event throws wherever it sits; an index the engine cannot bound is read as given (intake builds it from the loans list and owns it)', () => {
    const params = earner(20_000)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'loanEnds' } as never])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'loanEnds', loan: -1 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'loanPaidOff', loan: 0.5 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1.5, code: 'loanPaidOff', loan: 0 }])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'loanEnds', person: 0 } as never])).toThrow(/malformed draft event/)
    expect(() => ledgerOf(params, [{ yearsIn: 1, code: 'incomeEnds', loan: 0 } as never])).toThrow(/malformed draft event/)
    expect(ledgerOf(params, [{ yearsIn: 1, code: 'loanEnds', loan: 7 }]).laterYears[0]?.events).toEqual([{ code: 'loanEnds', loan: 7 }])
  })
})

// ===========================================================================
// THE TAX ON THE OUTSIDE INCOME, BY GOVERNMENT — the law steps read which side moved (`taxOnOutsideIncomeParts`).
// ===========================================================================
describe('the tax on the outside income splits by government, and the parts sum to the line', () => {
  it('no state: all of it federal ($1,900 on the one earner); NC under the federal deduction: all of it state', () => {
    const fed = recordedYears(earner(35_000)).byYear[0]!.lines
    expect(fed.taxOnOutsideIncomeParts).toEqual({ federal: fed.taxOnOutsideIncome, state: 0 })
    expect(cents(fed.taxOnOutsideIncomeParts.federal)).toBe(190_000)
    // $14,000 of pay in NC: under the $16,100 federal deduction, over NC's $12,750.
    const nc = recordedYears(
      candidateOf({ people: [worker({ currentAge: 55, birthYear: 1971, earnedIncomeReal: 14_000 })], W: 5_000, state: 'NC' }),
    ).byYear[0]!.lines
    expect(nc.taxOnOutsideIncomeParts.federal).toBe(0)
    expect(nc.taxOnOutsideIncomeParts.state).toBe(nc.taxOnOutsideIncome)
    expect(nc.taxOnOutsideIncome).toBeGreaterThan(0)
  })

  it('the picture carries the STATE slice beside the line, outside the sum — the run’s own part, $0 with no state', () => {
    const fedParams = earner(35_000)
    const fed = ledgerOf(fedParams)
    expect(fed.year0.taxOnOutsideIncomeState).toEqual({ dollars: 0, exact: 0 })
    expect(fed.year0.goingOut.taxOnOutsideIncome.dollars).toBe(1_900)
    const ncParams = candidateOf({ people: [worker({ currentAge: 55, birthYear: 1971, earnedIncomeReal: 14_000 })], W: 5_000, state: 'NC' })
    const nc = ledgerOf(ncParams)
    const lines = recordedYears(ncParams).byYear[0]!.lines
    expect(nc.year0.taxOnOutsideIncomeState.exact).toBe(lines.taxOnOutsideIncomeParts.state)
    expect(nc.year0.taxOnOutsideIncomeState.dollars).toBe(Math.round(lines.taxOnOutsideIncomeParts.state))
    expect(nc.year0.taxOnOutsideIncomeState.dollars).toBeGreaterThan(0)
    // A slice, never a term: the bottom line is still the groups' own sum.
    expect(lineSum(nc.year0)).toBe(nc.year0.bottomLine)
    expectFiniteAndSigned(nc)
  })

  it('a malformed floor fails loud: a reading whose tax is not a number, or a floor with no reading, throws — never a NaN cash', () => {
    const floor = prepareWorkingYearFloor(
      { ordinaryBase: 40_000, investmentIncome: 0, ordinaryBaseInvestment: 0 },
      { ssBenefit: 0, filing: 'single', count65: 0, calendarYear: START, priceShift: 0, minLivingAge: 50 },
    )
    const terms = { wagesByPerson: [40_000], ongoingGross: 0, ownDeposits: 0, workingYearCost: 20_000, ongoingTaxable: 0, investmentIncome: 0, allAlive: true } // allAlive: build 2 KTD5 (a named edit)
    expect(Number.isFinite(workingYearCashLines(terms, floor).cash)).toBe(true) // the control
    expect(() => workingYearCashLines(terms, { ...floor, readings: [{ ...floor.readings[0]!, baseTax: Number.NaN }] })).toThrow(
      /negative or not a number/,
    )
    expect(() => workingYearCashLines(terms, { ...floor, readings: [] })).toThrow(/holds no reading/)
  })
})

// ===========================================================================
// ALSO PAID FROM SAVINGS — Medicare only, never in the sum (R16), read through `medicareChargeForYear`.
// A date65-shaped household: he is 66 and still working ($120,000, a $20,000 deferral), she is 65, retired and on
// Medicare from the start, with $150 a month of extras; a 2024 MAGI of $260,000 puts the first bills on a surcharge.
// ===========================================================================
describe('also paid from savings (R16): the Medicare group is the overlay’s own year-0 charge', () => {
  const params = candidateOf({
    people: [
      worker({ currentAge: 66, birthYear: 1960, earnedIncomeReal: 120_000, pia: 30_000, socialSecurityClaimAge: 67 }),
      retiree({ currentAge: 65, birthYear: 1961, pia: 24_000, socialSecurityClaimAge: 67 }),
    ],
    W: 70_000,
    irmaaSeed: [260_000, 260_000],
    extras: [0, 150],
    contributionsByPerson: [{ pretax: flat(WINDOW, 20_000) }, {}],
  })

  it('the base, the surcharge and the extras are `Object.is` the readout’s year 0, every one non-zero, none in the sum', () => {
    const ledger = ledgerOf(params)
    const { healthReadout } = recordedYears(params)
    const year0 = healthReadout!.byYear[0]!
    const g = ledger.year0.alsoFromSavings
    expect(g.medicarePremiums.exact - g.medicareSurcharge.exact).toBe(year0.medicareBaseP50)
    expect(g.medicareSurcharge.exact).toBe(year0.irmaaSurchargeP50)
    expect(g.medicareExtras.exact).toBe(year0.medicareExtrasP50)
    expect(g.medicareSurcharge.exact).toBeGreaterThan(0)
    expect(g.medicarePremiums.exact).toBeGreaterThan(g.medicareSurcharge.exact)
    expect(cents(g.medicareExtras.exact)).toBe(180_000) // $150 × 12
    expect(g.medicareExtras.dollars).toBe(1_800)
    expect(g.medicarePremiums.dollars).toBe(Math.round(g.medicarePremiums.exact))
    expect(lineSum(ledger.year0)).toBe(ledger.year0.bottomLine)
    expect(ledger.year0.savingsTaxLine).toBe(true)
    expectMatchesTheRun(params, ledger)
    expectFiniteAndSigned(ledger)
  })

  it('cover of the one who stopped (2026-12-24): year 0’s full price off the run’s own list, before the discount, never in the sum; absent where none is charged', () => {
    expect('coverBeforeMedicare' in ledgerOf(params).year0.alsoFromSavings, 'the shape every other picture had').toBe(false)
    const young = candidateOf({
      people: [worker({ currentAge: 58, birthYear: 1968, earnedIncomeReal: 120_000 }), retiree({ currentAge: 60, birthYear: 1966 })],
      W: 70_000,
      contributionsByPerson: [{ pretax: flat(WINDOW, 20_000) }, {}],
    })
    const h = young.maxHorizonYears
    const until = (n: number, v: number) => Array.from({ length: h }, (_, t) => (t < n ? v : 0))
    const withCover = (premium: number, slcsp: number): typeof young => ({
      ...young,
      overlay: {
        ...young.overlay!,
        enrolledPremium: until(5, premium),
        slcsp: until(5, slcsp),
        preMedicareCover: [{ marketplace: until(0, 0), other: until(0, 0) }, { marketplace: until(5, premium), other: until(0, 0) }],
        accumulation: { ...young.overlay!.accumulation!, workingYearInvestmentByPerson: [0, 0] },
      },
    })
    const before = ledgerOf(withCover(0, 0)).year0
    expect('coverBeforeMedicare' in before.alsoFromSavings).toBe(false)
    const { year0 } = ledgerOf(withCover(6_808.4, 6_000))
    expect(year0.alsoFromSavings.coverBeforeMedicare).toEqual({ exact: 6_808.4, dollars: 6_808 })
    expect([year0.bottomLine, year0.goingOut, year0.comingIn]).toEqual([before.bottomLine, before.goingOut, before.comingIn])
    expect([before.savingsTaxLine, year0.savingsTaxLine]).toEqual([false, true])
    // With no discount to get, the run charges exactly the figure the picture prints.
    expect(recordedYears(withCover(6_808.4, 0)).healthReadout!.byYear[0]!.acaNetPremiumP50).toBe(6_808.4)
  })
})

// ===========================================================================
// THE WORDED TAX LINE's trigger (KTD12): Medicare, extras or a shortfall from savings, or a conversion or an
// RMD landing in year 0. The one earner at W = 20,000 has none of them (above), so each arm adds one.
// ===========================================================================
describe('the worded tax line shows exactly on KTD12’s trigger: year 0 bills Medicare, draws from savings, or lands a conversion or a required withdrawal', () => {
  it('a draw is read at the picture’s grain: a hand-$0.00 year whose float reads −3.6e-12 is "Left over $0", with no line', () => {
    // Single, 50, $18,040 of pay and a $6,000 pre-tax deferral: B = 12,040, under the deduction in every year ($16,100 in
    // 2026, still worth 15,849.80 in 2035), so no tax creeps up and every year is 2026's. By hand: payroll 7.65 % ×
    // 18,040 = 1,380.06; at W = 10,659.94 the cash is exactly $0.00.
    const ledger = checked(
      candidateOf({ people: [worker({ currentAge: 50, earnedIncomeReal: 18_040 })], W: 10_659.94, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }] }),
    )
    expect(Math.abs(ledger.year0.cash)).toBeLessThan(1e-9) // float dust on a hand $0.00
    // Non-vacuity: the float lands BELOW $0, so the run draws dust and a raw `shortfall > 0` gate would fire.
    expect(ledger.year0.cash < 0).toBe(true)
    expect(Object.is(ledger.year0.bottomLine, 0)).toBe(true)
    expect(ledger.year0.savingsTaxLine).toBe(false)
    expect(ledger.workingYears.every((y) => y.cash < 0), 'the same dust in every later year').toBe(true)
    expect(ledger.laterYears).toEqual([])
  })

  it('a Roth conversion in year 0 shows it; one only in a later year does not', () => {
    const at = (conversions: number[]) =>
      checked(candidateOf({ people: [EARNER], W: 20_000, conversions, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }] }))
    expect(at([5_000]).year0.savingsTaxLine).toBe(true)
    expect(at([0, 5_000]).year0.savingsTaxLine).toBe(false)
  })

  it('gap 6’s U2: a LINE target in year 0 reads as converting (the over-read); one only in a later year does not', () => {
    const at = (conversions: ConversionEntry[]) =>
      checked(candidateOf({ people: [EARNER], W: 20_000, conversions, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }] }))
    expect(at([{ line: 'bracket-12' }]).year0.savingsTaxLine).toBe(true)
    expect(at([0, { line: 'bracket-12' }]).year0.savingsTaxLine).toBe(false)
  })

  it('an inherited IRA’s withdrawal in year 0 shows it (the owner’s untaken death-year amount alone is enough); one that books and paces nothing in year 0 does not (U12)', () => {
    // The one earner (born 1976) at W = 20,000 has no trigger (above). Each arm adds one inherited IRA in 2026.
    const at = (over: Partial<InheritedLedgerParams>) => {
      const ledger: InheritedLedgerParams = {
        ownerBirthYear: 1960, // died 2025 at 65, before the required beginning date: no 2026 minimum
        ownerDeathYear: 2025,
        heirIndex: 0,
        balance: 80_000,
        openYear: START,
        openYearFigure: 0,
        takenInOpenYear: 0,
        earlierWithdrawals: [],
        pace: { kind: 'law-minimum' },
        ...over,
      }
      const base = earner(20_000)
      return checked({ ...base, initialPortfolio: base.initialPortfolio + ledger.balance, overlay: { ...base.overlay!, inheritedIras: [ledger] } })
    }
    expect(at({}).year0.savingsTaxLine).toBe(false)
    expect(at({ ownerBirthYear: 1945, deathYearUntaken: 2_000 }).year0.savingsTaxLine).toBe(true)
    expect(at({ ownerBirthYear: 1945, openYearFigure: 2_500 }).year0.savingsTaxLine).toBe(true)
    expect(at({ pace: { kind: 'even' } }).year0.savingsTaxLine).toBe(true) // the pace takes $8,000 (ten years left)
  })

  it('a brokerage account whose year-0 money pays a yield shows it (the yearly yield build’s KTD18); the same money with no profile, or a profile beside $0 of taxable money, does not', () => {
    // The one earner (single) at W = 20,000 has no trigger (above). Each arm puts $100,000 in a brokerage account.
    const rates = { ordinary: 0.02, qualified: 0.006, capitalGainDistributions: 0, taxFree: 0 }
    const at = (taxable: number, withProfile: boolean) => {
      const base = earner(20_000)
      return checked({
        ...base,
        initialPortfolio: base.initialPortfolio + taxable,
        overlay: {
          ...base.overlay!,
          buckets: { ...base.overlay!.buckets, taxable },
          initialTaxableBasis: taxable,
          ...(withProfile ? { taxableYield: { pool: rates, built: rates } } : {}),
        },
      })
    }
    expect(at(100_000, true).year0.savingsTaxLine).toBe(true)
    expect(at(100_000, false).year0.savingsTaxLine).toBe(false)
    expect(at(0, true).year0.savingsTaxLine).toBe(false)
  })

  it('a home sale in year 0 with a taxed slice shows it; one the exclusion covers whole, or one in a later year, does not (gap 5’s U9)', () => {
    // The one earner (single) at W = 20,000 has no trigger (above). Pub 523: a main home sold for $600,000, paid
    // $300,000, at deflator 1, gains $300,000; a single filer leaves out $250,000, so $50,000 is taxed. Sold for
    // $500,000 the $200,000 gain is under the exclusion: nothing taxed. Not a main home, the whole gain is taxed.
    const at = (year: number, soldForReal: number, excludable: boolean) => {
      const base = earner(20_000)
      const sale = { year, cashReal: 100_000, homeSale: { soldForReal, paidDollars: 300_000, excludable, deflator: 1 } }
      return checked({ ...base, overlay: { ...base.overlay!, oneTimeInflows: [sale] } })
    }
    expect(at(START, 600_000, true).year0.savingsTaxLine).toBe(true)
    expect(at(START, 500_000, true).year0.savingsTaxLine).toBe(false)
    expect(at(START, 500_000, false).year0.savingsTaxLine).toBe(true)
    expect(at(START + 1, 600_000, true).year0.savingsTaxLine).toBe(false)
  })


  it('a required withdrawal: a 75-year-old still working with pre-tax money shows it (start age 73); at 72 it does not', () => {
    // Born 1951: the SECURE 2.0 start age is 73. Born 1954: also 73, so at 72 nothing is required yet. A worker's
    // Medicare waits for the stop, so neither year bills Medicare.
    const at = (currentAge: number) =>
      checked(candidateOf({ people: [worker({ currentAge, birthYear: START - currentAge, earnedIncomeReal: 50_000 })], W: 20_000 }))
    expect(at(75).year0.savingsTaxLine).toBe(true)
    expect(at(72).year0.savingsTaxLine).toBe(false)
    // At the start age itself (born 1953, 73 in 2026): the run takes the year's required withdrawal, so it shows.
    expect(at(73).year0.savingsTaxLine).toBe(true)
  })

  it('the RMD and conversion arms read the run’s own switches: RMDs off, or a conversion with no pre-tax money, shows nothing', () => {
    // The 75-year-old above with the required withdrawal switched off; the one earner converting from an empty
    // pre-tax pool (the run converts min(asked, pool) = $0).
    const rmdOn = candidateOf({ people: [worker({ currentAge: 75, birthYear: 1951, earnedIncomeReal: 50_000 })], W: 20_000 })
    expect(checked({ ...rmdOn, overlay: { ...rmdOn.overlay!, rmdEnabled: false } }).year0.savingsTaxLine).toBe(false)
    const emptyPool = candidateOf({
      people: [EARNER],
      W: 20_000,
      conversions: [5_000],
      buckets: { taxable: 0, pretax: 0, roth: 400_000 },
      contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }],
    })
    expect(checked(emptyPool).year0.savingsTaxLine).toBe(false)
  })

  it('on the per-person split, only the holder at RMD age counts: the 75-year-old’s own pool shows it, the 60-year-old’s does not', () => {
    const at = (pretaxByPerson: number[]) =>
      checked(
        candidateOf({
          people: [
            worker({ currentAge: 75, birthYear: 1951, earnedIncomeReal: 50_000 }),
            worker({ sex: 'female', currentAge: 60, birthYear: 1966, earnedIncomeReal: 40_000 }),
          ],
          W: 30_000,
          pretaxByPerson,
        }),
      )
    expect(at([400_000, 0]).year0.savingsTaxLine).toBe(true)
    expect(at([0, 400_000]).year0.savingsTaxLine).toBe(false)
  })
})

// The inherited IRA’s state channel in a working year (KTD23): the clamped year prices it through `workingYearStateCharge`,
// not the retired gross-up, so it has its own arm (gap 3’s review, T1).
describe('an inherited withdrawal in a working year: the state channel', () => {
  it('North Carolina charges its rate on all of it; Pennsylvania exempts it, like Florida (KTD23; gap 3’s review, T1)', () => {
    // The one earner's pay base ($34,000 after the deferral) is above NC's $12,750 deduction, so NC's rate falls on
    // every inherited dollar: 2026's 3.99 % × $60,000 = $2,394. The owner died in 2020 before the required beginning
    // date (no minimums) and the chosen last year is 2026, so all $60,000 comes out in year 0; the year's surplus pay
    // needs nothing from savings, so the withdrawal's own cash pays its tax and no other draw moves the base.
    const ledger: InheritedLedgerParams = {
      ownerBirthYear: 1960,
      ownerDeathYear: 2020,
      heirIndex: 0,
      balance: 60_000,
      openYear: START,
      openYearFigure: 0,
      takenInOpenYear: 0,
      earlierWithdrawals: [],
      pace: { kind: 'even-to-year', lastYear: START },
    }
    const lifetimeTax = (state: RetirementState | undefined, withLedger: boolean): number => {
      const base = candidateOf({ people: [EARNER], W: 20_000, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }], ...(state !== undefined ? { state } : {}) })
      const params: SimulationParams = withLedger
        ? { ...base, initialPortfolio: base.initialPortfolio + ledger.balance, overlay: { ...base.overlay!, inheritedIras: [ledger] } }
        : base
      return dist(simulate(params, 11)).taxAware!.lifetimeTaxPaidReal[0]!
    }
    const added = (state: RetirementState) => lifetimeTax(state, true) - lifetimeTax(state, false)
    const expected = stateRateForYear('NC', START) * 60_000
    expect(expected).toBeCloseTo(2_394, 9) // the hand figure, so a moved constant reds here first
    expect(added('NC') - added('FL')).toBeCloseTo(expected, 6)
    expect(added('PA')).toBeCloseTo(added('FL'), 6)
    // Non-vacuity: the withdrawal really is taxed in the working year (its federal tax), so a dropped channel cannot
    // pass by moving nothing.
    expect(added('FL')).toBeGreaterThan(0)
  })
})

// ===========================================================================
// THE CLOSED FORM (KTD8): at year 0, T(0, ss) — the tax Social Security carries by itself, which savings funds and
// the picture never shows — is $0, federally and in every priced state.
// ===========================================================================
describe('the closed form: year-0 `zeroTax` is $0, federal and state (KTD8)', () => {
  it('on every construct above, the run’s own year-0 floor reads $0 for both', () => {
    for (const params of [earner(35_000), claimingCouple, candidateOf(loneHousehold({ state: 'NC' })), candidateOf(loneHousehold({ state: 'PA' }))]) {
      const floor = recordedYears(params).byYear[0]!.floor
      expect(floor.zeroTax).toBe(0)
      expect(floor.stateFloor?.zeroTax ?? 0).toBe(0)
      checked(params)
    }
  })

  it('at a benefit above the largest Social Security pays ($70,000 a year a person), joint and single, NC', () => {
    // Joint: provisional ½ × 140,000 = 70,000; taxable = min(0.85 × 140,000, 6,000 + 0.85 × 26,000 = 28,100) =
    // 28,100, under the $32,200 deduction ⇒ $0. Single: provisional 35,000; taxable = 4,500 + 0.85 × 1,000 = 5,350,
    // under $16,100 ⇒ $0. NC exempts Social Security.
    for (const [ssBenefit, filing] of [[140_000, 'mfj'], [70_000, 'single']] as const) {
      const floor = prepareWorkingYearFloor(
        { ordinaryBase: 0, investmentIncome: 0, ordinaryBaseInvestment: 0 },
        { ssBenefit, filing, count65: 0, calendarYear: START, priceShift: 0, pricedState: 'NC', minLivingAge: 60 },
      )
      expect(floor.zeroTax).toBe(0)
      expect(floor.stateFloor?.zeroTax).toBe(0)
    }
  })
})

// ===========================================================================
// ROUNDING (KTD12, as built A7): the cent is the grain; the lines sum to the bottom line exactly.
// ===========================================================================
describe('rounding: KTD12’s bottom line on the cash snapped to the cent; largest remainder twice', () => {
  it('cash −0.40 reads −1 (a draw reads at least "Short $1"); +0.70 reads 0; −0 never appears', () => {
    expect(workingYearBottomLine(-0.4)).toBe(-1)
    expect(workingYearBottomLine(0.7)).toBe(0)
    expect(Object.is(workingYearBottomLine(0.7), 0)).toBe(true)
    expect(Object.is(workingYearBottomLine(-0), 0)).toBe(true)
    expect(Object.is(workingYearBottomLine(-0.001), 0)).toBe(true) // under half a cent is not money
    expect(workingYearBottomLine(-0.006)).toBe(-1)
  })

  it('through the producer: an earner on $20,000 at W = 12,470.40 is Short $1, at 12,469.30 Left over $0 — the lines sum either way, and every later year reads the same', () => {
    // $20,000 of pay and a $6,000 pre-tax deferral: B = 14,000, under the deduction in every year ($16,100 in 2026, still
    // worth 15,849.80 in 2035), so no tax creeps up and the cash is the same every year. Payroll 7.65 % × 20,000 = 1,530;
    // cash = 20,000 − 1,530 − 6,000 − W: −0.40 and +0.70.
    const low = (W: number) =>
      candidateOf({ people: [worker({ currentAge: 50, earnedIncomeReal: 20_000 })], W, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }] })
    const shortLedger = checked(low(12_470.4))
    const short = shortLedger.year0
    expect(cents(short.cash)).toBe(-40)
    expect(short.bottomLine).toBe(-1)
    expect(lineSum(short)).toBe(-1)
    const overLedger = checked(low(12_469.3))
    const over = overLedger.year0
    expect(cents(over.cash)).toBe(70)
    expect(Object.is(over.bottomLine, 0)).toBe(true)
    expect(lineSum(over)).toBe(0)
    // The same rule on every later year (KTD12): the flat −$0.40 is short every year, each named at −$1; the
    // flat +$0.70 is never short, so nothing is named.
    expect(shortLedger.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual(
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map((t) => [t, -1, [{ code: 'stillShort' }]]),
    )
    expect(overLedger.laterYears).toEqual([])
  })

  it('a true half-cent draw reads at least "Short $1", whichever way the float lands (the tie goes to the gloomy side)', () => {
    // Single, 50, a $6,000 deferral, $72,570 of pay. By hand (Rev. Proc. 2025-32; 26 U.S.C. §3101): B = 66,570;
    // taxable 50,470; tax = 1,240 + 4,560 + 22 % × 70 = 5,815.40; payroll = 7.65 % × 72,570 = 5,551.605 (a half
    // cent); cash = 72,570 − 5,551.605 − 5,815.40 − 6,000 − W = 55,202.995 − W. At W = 55,203 that is −$0.005, at
    // W = 55,215 −$12.005: KTD12 reads them "Short $1" and "Short $13". (The float lands just under or over each
    // tie; snapped to the nearest cent with ties upward, they read $0 and "Short $12" — rosy.)
    const at = (W: number) =>
      checked(candidateOf({ people: [worker({ currentAge: 50, earnedIncomeReal: 72_570 })], W, contributionsByPerson: [{ pretax: flat(WINDOW, 6_000) }] }))
    const halfCent = at(55_203)
    expect(halfCent.year0.bottomLine).toBe(-1)
    expect(lineSum(halfCent.year0)).toBe(-1)
    // The later years by hand (22 % past the 12 % band's top, $50,400 in 2026 and $52,025 in 2027): 2027 owes 5,793.30, $22.09
    // left over, and 2028 and 2029 less of it; from 2030 the brackets have slipped far enough that every year is short again,
    // −8.42, −33.12, −57.75, −82.31, −106.81 and −131.23: `erosion`, then `stillShort`.
    const cashIn = (t: number): number => {
      const [first, second] = [law(12_400, 12_800, t), law(50_400, 52_025, t)]
      const taxable = 66_570 - law(16_100, 16_600, t)
      const tax = 0.1 * first + 0.12 * (Math.min(taxable, second) - first) + 0.22 * Math.max(0, taxable - second)
      return 72_570 - 5_551.605 - tax - 6_000 - 55_203
    }
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map((t) => cents(cashIn(t))), 'the hand figures').toEqual([2_209, 1_595, 982, -842, -3_312, -5_775, -8_231, -10_681, -13_123])
    expect(halfCent.laterYears.map((y) => [y.yearsIn, y.bottomLine, y.events])).toEqual([
      [4, -9, [{ code: 'erosion' }]],
      ...[-34, -58, -83, -107, -132].map((b, k) => [k + 5, b, [{ code: 'stillShort' }]]),
    ])
    const twelve = at(55_215)
    expect(twelve.year0.bottomLine).toBe(-13)
    expect(lineSum(twelve.year0)).toBe(-13)
    expect(workingYearBottomLine(-0.005)).toBe(-1)
    expect(workingYearBottomLine(-12.005)).toBe(-13)
    expect(workingYearBottomLine(12.005)).toBe(12)
  })

  it('float dust never moves a dollar: a $3,060.0000000000005 payroll line reads $3,060', () => {
    const lines = [40_000, -(3_060 + 5e-13), -1_900, -6_000, -35_000]
    const cash = lines.reduce((a, b) => a + b, 0)
    expect(roundLinesToBottomLine(lines, cash)).toEqual([40_000, -3_060, -1_900, -6_000, -35_000])
  })

  it('largest remainder: the cents that do not fit go to the largest remainders, first-listed on a tie, and a whole line never moves', () => {
    // 10.60 + 20.70 − 5.10 = 26.20 ⇒ 26: floors 10 + 20 − 6 = 24, two dollars to place. −5.10 sits 0.90 above
    // its floor of −6, the largest remainder, then 20.70: ⇒ 10, 21, −5 (each within a dollar of its figure).
    expect(roundLinesToBottomLine([10.6, 20.7, -5.1], 26.2)).toEqual([10, 21, -5])
    // A tie (.50 and .50) goes to the first; the whole $7 line never takes a bump.
    expect(roundLinesToBottomLine([0.5, 0.5, 7], 8)).toEqual([1, 0, 7])
    // Stage 1: the cents miss the cash by one (each line rounds down by 0.4¢) — the line furthest off takes it.
    expect(roundLinesToBottomLine([1.004, 2.004, 3.004], 6.012)).toEqual([1, 2, 3])
    // Stage 1 decides the dollar: a line of $0.996 is $1.00 to the cent, but the cash it must meet is $0.99 —
    // the line gives back the cent and reads $0, against "Left over $0".
    expect(roundLinesToBottomLine([0.996], 0.994)).toEqual([0])
    // Stage 1 hands the cent to the line rounded furthest from its figure: $0.494 (0.4¢ short), not $0.502 (0.2¢),
    // so the two meet the $1 bottom line at a 50¢–50¢ tie, which goes to the first.
    expect(roundLinesToBottomLine([0.494, 0.502], 0.996)).toEqual([1, 0])
  })
})

describe('workingYearLawSteps reads consecutive years of one household', () => {
  it('two floors a year apart compare; two years apart throw', () => {
    const floorIn = (calendarYear: number) =>
      prepareWorkingYearFloor(
        { ordinaryBase: 50_000, investmentIncome: 0, ordinaryBaseInvestment: 0 },
        { ssBenefit: 0, filing: 'single', count65: 0, calendarYear, priceShift: 0, pricedState: 'NC', minLivingAge: 55 },
      )
    expect(workingYearLawSteps(floorIn(2026), floorIn(2027))).toEqual({ stateRateStep: true, seniorBonusSunset: false, saltCapDrop: false, stateSaltCapDrop: false })
    expect(workingYearLawSteps(floorIn(2027), floorIn(2028))).toEqual({ stateRateStep: false, seniorBonusSunset: false, saltCapDrop: false, stateSaltCapDrop: false })
    expect(() => workingYearLawSteps(floorIn(2026), floorIn(2028))).toThrow(/consecutive/)
  })
})

// ===========================================================================
// WHAT THE PRODUCER REFUSES.
// ===========================================================================
describe('the producer throws on a run it cannot describe', () => {
  it('a run without W, a run nobody works in, and a run validateParams refuses', () => {
    const noW = earner(20_000)
    const withoutW: SimulationParams = {
      ...noW,
      overlay: { ...noW.overlay!, accumulation: { contributionsByPerson: noW.overlay!.accumulation!.contributionsByPerson } },
    }
    expect(() => ledgerOf(withoutW)).toThrow(/carries W/)
    const retired = candidateOf({ people: [EARNER], W: 20_000, acaZeros: true })
    const nobodyWorks: SimulationParams = { ...retired, people: [{ ...EARNER, retirementAge: EARNER.currentAge }] }
    expect(() => ledgerOf(nobodyWorks)).toThrow(/nobody works/)
    expect(() => ledgerOf({ ...noW, paths: 0 })).toThrow(/not computable/)
  })

  it('a run whose workers stop in different years, or where a smaller job follows: the picture ends where the first main job does, so no stop or pay cut goes unnamed', () => {
    // Two workers on the window-top candidate, then one of them moved to stop after three years, or onto a smaller
    // job after two: the picture is the shared years alone, figure for figure the ones the two-worker run reads.
    const both = candidateOf({
      people: [worker({ currentAge: 55, earnedIncomeReal: 70_000 }), worker({ sex: 'female', currentAge: 55, earnedIncomeReal: 70_000 })],
      W: 50_000,
      acaZeros: true, // the one who stops at 58 is a retired member under 65 from then on
    })
    const staggered: SimulationParams = { ...both, people: [both.people[0]!, { ...both.people[1]!, retirementAge: 58 }] }
    const whole = ledgerOf(both)
    expect(ledgerOf(staggered).workingYears.map((y) => y.yearsIn)).toEqual([0, 1, 2])
    expect(ledgerOf(staggered).workingYears).toEqual(whole.workingYears.slice(0, 3))
    expect(ledgerOf(staggered).year0).toEqual(whole.year0)
    const smallerJob: SimulationParams = { ...both, people: [both.people[0]!, { ...both.people[1]!, laterPay: { fromAge: 57, payReal: 20_000 } }] }
    expect(ledgerOf(smallerJob).workingYears).toEqual(whole.workingYears.slice(0, 2))
  })
})

describe('the run’s horizon caps the picture', () => {
  it('a four-year horizon under a ten-year stop composes years 0..3 only (all short on the one earner)', () => {
    const ledger = ledgerOf({ ...earner(35_000), maxHorizonYears: 4 })
    expect(ledger.laterYears.map((y) => [y.yearsIn, y.events])).toEqual([1, 2, 3].map((t) => [t, [{ code: 'stillShort' }]]))
  })
})

// ===========================================================================
// THE IMPORT ALLOWLIST (KTD12, its "Ruled before A7" bullet, and A7's two additions): the producer reaches the
// engine only through the run's own functions — nothing from `@engine/taxCore`, `@engine/stateTax`, the
// constants, `@engine/healthOverlay`, the date search or any non-engine layer.
// ===========================================================================
const ALLOWED: Readonly<Record<string, readonly string[] | 'any'>> = {
  '@shared/model': 'any',
  // `inheritedCommittedIncomeSteady` (the Act 5 plan's U12, slice 2) is the overlay loop's own ledger functions on the
  // steady walk: the savings-tax line's inherited arm reads year 0 through it.
  // `capitalLossSteady` and `itemizedYearSteady` are the steady frames of a carried-over loss and of what the household could
  // itemize, which the solver's anchor reads too: both lower the tax the pay carries.
  // `homeSaleCommittedGainAllLiving` (gap 5's U9) is the year loop's own `homeSaleYear` with everyone living: the line's
  // home-sale arm reads year 0 through it.
  // `priceShiftOfRun` (2026-12-10) is the run's own price shift, built from the params' `inflationShift` and build year as the
  // year loop builds it: the picture of a stress copy reads its lines in the copy's frame.
  '@engine/simulate': ['cashTermsForYear', 'personOffsetsFor', 'overlayHouseholdFor', 'bothAliveYearBenefit', 'payInYear', 'validateParams', 'inheritedCommittedIncomeSteady', 'homeSaleCommittedGainAllLiving', 'capitalLossSteady', 'priceShiftOfRun', 'stopYearOfOffsets', 'itemizedYearSteady'],
  '@engine/earningsTest': 'any',
  '@engine/pretaxPremium': 'any',
  // One person with a late spouse's record: the pair and the year the run itself reads.
  '@engine/lateSpouse': ['lateSpouseYear', 'withLateSpouse'],
  '@engine/payrollTax': 'any',
  '@engine/taxOverlay': [
    'prepareWorkingYearFloor',
    // The yearly yield build's KTD18: the year loop's own yield read; the savings-tax line's yield arm reads year 0 through it.
    'taxableYieldForYear',
    'overlayYearContext',
    'workingYearCashLines',
    'medicareChargeForYear',
    'workingYearLawSteps',
    'deductionRisesAt65',
    // types only: the year-loop objects the composition passes through
    'HouseholdYear',
    'OverlayYearContext',
    'PreparedWorkingYearFloor',
    'WorkingYearCashLines',
  ],
  '@engine/rmd': ['rmdStartAgeForBirthYear'],
  // Build 2's U3 (KTD4): the printed grain's one home, which the overlay reads too; the bottom line is re-exported.
  '@engine/moneyGrain': ['bottomLineFromCents', 'finite', 'toCents', 'workingYearBottomLine'],
}

/** Every module a source text reaches, read by the TypeScript parser — `import` and `export … from`
 *  declarations wherever they sit (indented, several on a line, after a comment), with the names each brings
 *  in (`*` for a whole module), plus every `import()` and `require()` call. */
const importsOf = (source: string): { module: string; names: string[] }[] => {
  const found: { module: string; names: string[] }[] = []
  const visit = (node: ts.Node): void => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier !== undefined) {
      const names: string[] = []
      if (ts.isImportDeclaration(node)) {
        const clause = node.importClause
        if (clause?.name !== undefined) names.push('default')
        const bindings = clause?.namedBindings
        if (bindings !== undefined && ts.isNamespaceImport(bindings)) names.push('*')
        if (bindings !== undefined && ts.isNamedImports(bindings)) for (const e of bindings.elements) names.push((e.propertyName ?? e.name).text)
      } else if (node.exportClause !== undefined && ts.isNamedExports(node.exportClause)) {
        for (const e of node.exportClause.elements) names.push((e.propertyName ?? e.name).text)
      } else names.push('*')
      found.push({ module: (node.moduleSpecifier as ts.StringLiteral).text, names })
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      found.push({ module: 'a dynamic import', names: [] })
    }
    ts.forEachChild(node, visit)
  }
  visit(ts.createSourceFile('scan.ts', source, ts.ScriptTarget.Latest, true))
  return found
}
const offendersOf = (source: string): string[] => {
  const offenders: string[] = []
  for (const { module, names } of importsOf(source)) {
    const allowed = ALLOWED[module]
    if (allowed === undefined) offenders.push(module)
    else if (allowed !== 'any') for (const n of names) if (!allowed.includes(n)) offenders.push(`${module}: ${n}`)
  }
  return offenders
}

describe('the import allowlist (KTD12): the picture composes the run’s own functions and nothing else', () => {
  const source = readFileSync(join(__dirname, '..', 'workingYearLedger.ts'), 'utf-8')

  it('every import of `workingYearLedger.ts` is on the list', () => {
    const imports = importsOf(source)
    // Non-vacuity, by a second reader: TypeScript's own pre-processor finds the same modules.
    const preProcessed = ts.preProcessFile(source, true, true).importedFiles.map((f) => f.fileName)
    expect(imports.map((i) => i.module)).toEqual(preProcessed)
    expect(imports.length).toBeGreaterThanOrEqual(5)
    expect(offendersOf(source)).toEqual([])
  })

  it('the scan bites: a tax primitive, a constant, the health overlay, a stray overlay name or a dynamic import is caught', () => {
    expect(offendersOf(`import { ordinaryIncomeTax } from '@engine/taxCore'`)).toEqual(['@engine/taxCore'])
    expect(offendersOf(`import { irmaa } from '@engine/constants'`)).toEqual(['@engine/constants'])
    expect(offendersOf(`import { medicareAnnualCharge } from '@engine/healthOverlay'`)).toEqual(['@engine/healthOverlay'])
    expect(offendersOf(`import {\n  workingYearCashLines,\n  workingYearFederalCharge,\n} from '@engine/taxOverlay'`)).toEqual([
      '@engine/taxOverlay: workingYearFederalCharge',
    ])
    expect(offendersOf(`import { simulate } from '@engine/simulate'`)).toEqual(['@engine/simulate: simulate'])
    expect(offendersOf(`const m = await import('@engine/stateTax')`)).toEqual(['a dynamic import'])
  })

  it('the scan bites where a line regex is blind: indented, a second import on one line, after a comment, a re-export, a namespace, require', () => {
    expect(offendersOf(`  import { stateIncomeTax } from '@engine/stateTax'`)).toEqual(['@engine/stateTax'])
    expect(offendersOf(`import { workingYearCashLines } from '@engine/taxOverlay'; import { irmaa } from '@engine/constants'`)).toEqual([
      '@engine/constants',
    ])
    expect(offendersOf(`/* note */ import { ordinaryIncomeTax } from '@engine/taxCore'`)).toEqual(['@engine/taxCore'])
    expect(offendersOf(`export { ordinaryIncomeTax } from '@engine/taxCore'`)).toEqual(['@engine/taxCore'])
    expect(offendersOf(`export * from '@engine/taxOverlay'`)).toEqual(['@engine/taxOverlay: *'])
    expect(offendersOf(`import * as sim from '@engine/simulate'`)).toEqual(['@engine/simulate: *'])
    expect(offendersOf(`const t = require('@engine/taxCore')`)).toEqual(['a dynamic import'])
  })
})

describe('a claim year by its checks, where a birth month is in', () => {
  // A worker of 65 who claims at 67 in 2028 and works on: no test at 67, so only the claim's own checks move the year.
  const at = (birthMonth?: number) =>
    ledgerOf(candidateOf({ people: [worker({ currentAge: START - 1961, earnedIncomeReal: 60_000, pia: 24_000, ...(birthMonth === undefined ? {} : { birthMonth }) })], W: 40_000 }))
      .laterYears.map((y) => [y.calendarYear, ...y.events.map((e) => e.code).filter((c) => ['claim', 'claimFullYear', 'earningsTestStep'].includes(c))])
      .filter((y) => y.length > 1)

  it('June: the claim is named in its year and the first full year after it, never as the test’s step', () => {
    expect(at(6)).toEqual([[2028, 'claim'], [2029, 'claimFullYear']])
  })
  it('December: no check comes in the claim year, so the start is named the year after', () => {
    expect(at(12)).toEqual([[2029, 'claim']])
  })
  it('blank: the claim year alone, as ever', () => {
    expect(at()).toEqual([[2028, 'claim']])
  })
})
