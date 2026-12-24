/** The results pages on a plan for the one of a couple who is left (lane-op-a): the survivor benefit's own years, and the
 *  sentences that spoke of two people. Figures are worked by hand from Social Security's rules, never from the engine's. */
import { describe, expect, it } from 'vitest'
import { runEngine } from '@engine/engineProtocol'
import { buildSpineParams } from '@intake/intakeMap'
import { planForOne } from '@intake/planForOne'
import { applyStress, STRESS_IDS, stressBases, stressOffer } from '@intake/stress'
import { applyBundle } from '@intake/whatIf'
import type { LedgerYearRow } from '@shared/model'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { claimYearNotes } from '../birthMonthWords'
import { copy, slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { conversionLineDetail } from '../rothLinePlan'
import { stressTrayView } from '../screens/retirement/stressView'
import { trayLoanFormFrom } from '../screens/retirement/TrayRecordDrawers'
import { headlineAnswer } from '../screens/tax/__tests__/fixtures'
import { refusalWords } from '../workbench/railChrome'
import { tableRunFor } from '../workbench/tableRun'
import { START_SETTINGS, type StressOffers } from '../workbench/useStress'

/** Alex, born 1960, $30,000 a year at 67. Sam, born 1961, $24,000 at 67. The plan starts in 2026. */
const couple = DEV_SEEDS.retired
type Passed = NonNullable<ScenarioDraft['passed']>
const marked = (passed: Passed, sam: Partial<PersonDraft> = {}, alex: Partial<PersonDraft> = {}): ScenarioDraft => ({
  ...couple,
  people: [{ ...couple.people[0], ...alex }, { ...couple.people[1]!, ...sam }],
  passed,
})
/** The same couple typed in the other order. */
const turned = (d: ScenarioDraft): ScenarioDraft => ({
  ...d,
  people: [d.people[1]!, d.people[0]],
  enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, ownerIndex: (1 - a.ownerIndex) as 0 | 1 })),
  medicareExtrasByPerson: [d.medicareExtrasByPerson![1]!, d.medicareExtrasByPerson![0]!],
  passed: { ...d.passed!, personIndex: (1 - d.passed!.personIndex) as 0 | 1 },
})

/** Each year of the steady table: its Social Security and its notes. */
function yearsOf(typed: ScenarioDraft): { readonly benefit: (year: number) => number; readonly notes: (year: number) => readonly string[] } {
  const run = tableRunFor(headlineAnswer(planForOne(typed)))
  if (run.kind !== 'run') throw new Error(run.kind)
  const { steady } = run.views
  if (steady.kind !== 'run') throw new Error(steady.kind)
  const { request } = steady
  const wire = runEngine(request.params, request.seed, request.options)
  if (wire.kind !== 'resolved' || wire.ledgerRows === undefined) throw new Error('[test] no rows')
  const rows: readonly LedgerYearRow[] = wire.ledgerRows
  const at = (year: number) => rows[year - 2026]!
  return { benefit: (y) => at(y).socialSecurity, notes: (y) => claimYearNotes(run.meta, at(y), rows) }
}

const FACTS = { stockWeight: 0.6, stopOffsetYears: undefined, pricedState: undefined } as const
const stressOffers = (d: ScenarioDraft) => Object.fromEntries(STRESS_IDS.map((id) => [id, stressOffer(d, id, FACTS)])) as unknown as StressOffers

const BLANK = 'B9 counts a full first year of Social Security until you add your birth month, under Profile → Family.'

describe('the survivor benefit on Cash Flows, whichever of the two is typed first', () => {
  const both = (name: string, d: ScenarioDraft, check: (y: ReturnType<typeof yearsOf>) => void) =>
    it.each([['typed as they are', d], ['typed the other way round', turned(d)]] as const)(`${name}: %s`, (_, plan) => check(yearsOf(plan)))

  // Sam is 66 in 2027. Someone born in 1961 gets the whole survivor benefit at 66 and 10 months (SSA's survivor table), and
  // loses 28.5% spread over the 82 months from 60: 10 months early is 10/82 of it. 30,000 × (1 − 0.285 × 10/82) = 28,957.32.
  both('Alex passed in the plan’s first year', marked({ personIndex: 0, year: 2026, started: false }), (y) => {
    expect(y.benefit(2026)).toBe(0)
    expect(y.benefit(2027)).toBeCloseTo(28_957, -1)
    expect(y.notes(2026)).toEqual(['B9 counts no survivor benefit in the year Alex passed. It starts in 2027.'])
    expect(y.notes(2027)).toEqual([])
    // Sam's own $24,000 at 67 never beats it, so the year Sam meant to start says nothing.
    expect(y.benefit(2028)).toBeCloseTo(28_957, -1)
    expect(y.notes(2028)).toEqual([])
  })

  both('Alex’s own benefit takes the survivor benefit’s place', marked({ personIndex: 1, year: 2024, started: false }), (y) => {
    // At most Sam's $24,000 in 2026, then Alex's own $30,000 at 67 in 2027.
    expect(y.benefit(2026)).toBeGreaterThan(0)
    expect(y.benefit(2026)).toBeLessThanOrEqual(24_000)
    expect(y.benefit(2027)).toBeCloseTo(30_000, 0)
    expect(y.notes(2026)).toEqual([])
    expect(y.notes(2027)).toEqual(['Your own Social Security takes the place of the survivor benefit.', BLANK])
  })

  // Born in June 1960, 67 in June 2027: the first payment comes the month after.
  both('the same with the birth month in', marked({ personIndex: 1, year: 2024, started: false }, {}, { birthMonth: 6 }), (y) => {
    expect(y.notes(2027)).toEqual(['Your own Social Security starts to pay in July 2027. It takes the place of the survivor benefit.'])
  })

  // Sam's own at 65 is 24 months early: 24,000 × (1 − 24 × 5/900) = 20,800. At 67 the whole of Alex's 30,000.
  both('a survivor benefit started at a named age', marked({ personIndex: 0, year: 2024, started: false, survivorStartAge: 67 }, { socialSecurityClaimAge: 65 }), (y) => {
    expect(y.benefit(2027)).toBeCloseTo(20_800, 0)
    expect(y.benefit(2028)).toBeCloseTo(30_000, 0)
    expect(y.notes(2028)).toEqual(['The survivor benefit from Social Security starts. It takes the place of your own benefit.', BLANK])
  })

  it('while pay holds it all back nothing starts, and the first year paid says so', () => {
    const d = marked({ personIndex: 1, year: 2026, started: false })
    const run = tableRunFor(headlineAnswer(planForOne(d)))
    if (run.kind !== 'run') throw new Error(run.kind)
    // Alex is 58, so the benefit is payable from 2028; pay holds back every year of it through 2031.
    const meta = { ...run.meta, claims: [{ person: 0, t: 9 }], survivorBenefit: { who: 'Sam', from: 2, ownFrom: 9, byBirthday: true as const } }
    const rows = Array.from({ length: 11 }, (_, t) => ({ t, alive: [true], socialSecurity: t < 6 ? 0 : t < 9 ? 19_000 : 28_000 }) as unknown as LedgerYearRow)
    const said = rows.flatMap((r) => claimYearNotes(meta, r, rows).map((n) => `${2026 + r.t}: ${n}`))
    expect(said).toEqual(['2032: The survivor benefit from Social Security starts.', '2035: Your own Social Security takes the place of the survivor benefit.', `2035: ${BLANK}`])
    // The first year's note names no start that pay takes away.
    expect(claimYearNotes({ ...meta, survivorBenefit: { who: 'Sam', from: 1, skipsFirstYear: true as const } }, rows[0]!, rows)).toEqual(['B9 counts no survivor benefit in the year Sam passed.'])
  })

  it('a couple’s table carries none of it', () => {
    const run = tableRunFor(headlineAnswer(couple))
    expect(run.kind === 'run' && 'survivorBenefit' in run.meta).toBe(false)
  })
})

describe('Stress Test and the tray', () => {
  const one = planForOne(marked({ personIndex: 0, year: 2024, started: false }))
  it('the Social Security stress cuts the late one’s record too, and is offered where only that record pays', () => {
    const alone = planForOne(marked({ personIndex: 0, year: 2024, started: false }, { pia: 0 }))
    expect(stressOffers(alone)['social-security']).toBeNull()
    const cut = applyStress(alone, { id: 'social-security', size: 20 }, FACTS)
    if (!cut.ok) throw new Error('[test] refused')
    expect(buildSpineParams(cut.draft)!.lateSpouse!.pia).toBe(24_000)
  })
  it('the longer-life row speaks to one person, and a couple’s is what it was', () => {
    const label = (d: ScenarioDraft) =>
      stressTrayView(START_SETTINGS, START_SETTINGS, stressOffers(d), undefined, stressBases(d, buildSpineParams(d)!)).rows.find((r) => r.id === 'longer-life')!.label
    expect(label(one)).toBe('You live longer than B9 estimates')
    expect(label(couple)).toBe(copy.stressTrayLongerLife)
  })
  it('the surcharge line names nobody: one person pays it', () => {
    const place = { year: 2027, value: 109_000, medicare: { monthly: 81, billYear: 2029, enrolled: [0] } }
    expect(conversionLineDetail('medicare-1', place, [undefined])).toBe(
      '$109,000 of income for Medicare in 2027. Over that, the surcharge is about $81 a month on the 2029 bill. Both in today’s dollars.',
    )
    expect(conversionLineDetail('medicare-1', place, ['Alex', 'Sam'])).toBe(slots.trayRothLineDetailMedicare('109,000', 2027, '81', 2029, 'Alex', false))
  })
  it('a new loan is theirs with no owner asked, and a new account they can’t fill is refused in words for one', () => {
    expect(trayLoanFormFrom(undefined, { year: 2026, month: 5 }, true).owner).toBe('first')
    expect(trayLoanFormFrom(undefined, { year: 2026, month: 5 }).owner).toBeUndefined()
    const lever = { kind: 'new-account', account: { id: 'n1', ownerIndex: 0, kind: 'roth-ira', valueToday: 0, annualContribution: 1_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 } } } as never
    const tried = applyBundle(one, [lever], 2026)
    if (tried.ok) throw new Error('[test] applied')
    expect(refusalWords(tried.refusal, 2026)).toBe(copy.trayRefusedAccountOwnerOne)
    const two = applyBundle(couple, [lever], 2026)
    expect(!two.ok && refusalWords(two.refusal, 2026)).toBe(copy.trayRefusedAccountOwner)
  })
})
