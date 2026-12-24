import { describe, expect, it } from 'vitest'
import { validateParams } from '@engine/simulate'
import { canonicalIdentityToken, CURRENT_SCHEMA_VERSION, type CurrentScenario, type WhatIfLeverV6 } from '@shared/model'
import { undoPassed } from '@shared/passed'
import { decodeScenario, encodeScenario } from '@shared/scenarioCodec'
import type { PairDraft, PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { draftFromScenario } from '@ui/draftFromScenario'
import { scenarioFromDraft } from '@ui/scenarioFromDraft'
import { applyToStored, savedForOne } from '../applyForOne'
import { buildDateInput, buildSpineParams, isDateRoute, missingRequiredFacts } from '../intakeMap'
import { netWorthToday, planHomes } from '../netWorth'
import { planForOne, runnableWhatIfs } from '../planForOne'
import { applyStress } from '../stress'
import { applyBundle } from '../whatIf'

const mark = (d: ScenarioDraft, personIndex: 0 | 1, more: object = {}): ScenarioDraft => ({ ...d, passed: { personIndex, year: 2025, started: true, ...more } })

/** The same couple typed in the other order: every per-person place turned round. */
function turned(d: PairDraft): PairDraft {
  const [a, b] = d.people
  const flip = <T extends { readonly ownerIndex: number }>(x: T): T => ({ ...x, ownerIndex: 1 - x.ownerIndex })
  const pair = <T>(l: readonly T[] | undefined): readonly T[] | undefined => (l === undefined ? undefined : [l[1]!, l[0]!])
  const drop = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
  return drop({
    ...d,
    people: [b, a] as readonly [PersonDraft, PersonDraft],
    enteredAccounts: d.enteredAccounts.map(flip),
    incomeStreams: d.incomeStreams.map((s) => ({ ...s, ownerIndex: 1 - s.ownerIndex })) as unknown as PairDraft['incomeStreams'],
    medicareExtrasByPerson: pair(d.medicareExtrasByPerson),
    longTermCareByPerson: pair(d.longTermCareByPerson),
    health: drop({
      ...d.health,
      workingYearInvestmentByPerson: pair(d.health.workingYearInvestmentByPerson),
      preMedicareCoverByPerson: pair(d.health.preMedicareCoverByPerson),
    }),
  }) as PairDraft
}

const built = (d: ScenarioDraft) => (isDateRoute(d) ? buildDateInput(d)?.params : buildSpineParams(d))
/** Every dev seed nobody has marked. */
const COUPLES = Object.values(DEV_SEEDS).filter((d) => d.passed === undefined)
const HOUSEHOLDS = ['retired', 'budget', 'health', 'date', 'dip'] as const

describe('planForOne', () => {
  it('hands an unmarked plan back, the very same object, and makes one plan for one marked draft', () => {
    for (const d of COUPLES) expect(planForOne(d)).toBe(d)
    const m = mark(DEV_SEEDS.retired, 1)
    expect(planForOne(m)).toBe(planForOne(m))
    expect(planForOne(planForOne(m))).toBe(planForOne(m))
  })

  it.each(HOUSEHOLDS)('%s: marking either one builds a run of one the engine takes, or names what is owed', (key) => {
    for (const late of [0, 1] as const) {
      const d = mark(DEV_SEEDS[key], late, { started: false })
      const owed = missingRequiredFacts(d)
      const params = built(d)
      if (owed.length > 0) {
        // A price typed for two is owed again; nothing else of a finished plan is.
        expect(owed.map((f) => f.labelKey).filter((k) => !['enrolledPremiumLabel', 'slcspLabel'].includes(k)), `${key} ${late}`).toEqual([])
        continue
      }
      expect(params?.people).toHaveLength(1)
      expect(params?.lateSpouse?.passedYear).toBe(2025)
      expect(params?.overlay?.filing).toBe('single')
      expect(validateParams(params!)).toBeNull()
    }
  })

  it.each(HOUSEHOLDS)('%s: the same couple typed in the other order gives the same run', (key) => {
    for (const late of [0, 1] as const) {
      const one = built(mark(DEV_SEEDS[key], late, { started: false }))
      const other = built(mark(turned(DEV_SEEDS[key]), late === 0 ? 1 : 0, { started: false }))
      expect(canonicalIdentityToken(other ?? null)).toBe(canonicalIdentityToken(one ?? null))
    }
  })

  it('counts every dollar typed, whoever’s it was', () => {
    for (const key of HOUSEHOLDS) {
      const d = DEV_SEEDS[key]
      const typed = d.enteredAccounts.reduce((s, a) => s + (a.valueToday ?? 0), 0)
      expect(planForOne(mark(d, 1)).enteredAccounts.reduce((s, a) => s + (a.valueToday ?? 0), 0)).toBe(typed)
    }
  })

  it('steps one figure and a list of lines down by hand: medical and the essential home lines whole, the rest at the share', () => {
    const one = { ...DEV_SEEDS.retired, annualSpendingReal: 80_000, survivorSpendingRatio: 0.75, health: { ...DEV_SEEDS.retired.health, oopMedicalAnnual: 4_000 } }
    // 4,000 + 0.75 × 76,000
    expect(planForOne(mark(one, 1)).annualSpendingReal).toBe(61_000)
    const line = { tier: 'essentials', startYear: 0 } as const
    const lines = {
      ...one,
      annualSpendingReal: 54_000,
      budget: [
        { ...line, id: 'h', category: 'housing', annualAmountReal: 20_000 },
        { ...line, id: 'f', category: 'food', annualAmountReal: 10_000 },
        { ...line, id: 't', tier: 'discretionary', category: 'travel', annualAmountReal: 20_000 },
      ],
    } as unknown as ScenarioDraft
    const plan = planForOne(mark(lines, 1))
    expect(plan.budget!.map((l) => l.annualAmountReal)).toEqual([20_000, 7_500, 15_000])
    expect(plan.annualSpendingReal).toBe(46_500)
  })

  it('a home only the late one’s care would have sold is still owned: net worth counts it to the end, and never twice', () => {
    const nursing = { kind: 'nursing-home', yearlyCost: 120_000, years: 3 } as const
    const none = { kind: 'none' } as const
    const homeSale = { soldForReal: 400_000, amountReal: 300_000, paidDollars: 100_000, mainHome: true }
    const at = (care: ScenarioDraft['longTermCareByPerson'], kept: number | undefined) => {
      const { loans: _loans, oneTimeInflows: _money, homeKept: _home, ...rest } = DEV_SEEDS.retired
      const typed = { ...rest, longTermCareByPerson: care, careHomeChanges: { homeSale }, ...(kept !== undefined ? { homeKept: { worthReal: kept, asOf: 20_000 } } : {}) } as ScenarioDraft
      const accounts = typed.enteredAccounts.reduce((s, a) => s + (a.valueToday ?? 0), 0)
      const plan = planForOne(mark(typed, 1))
      return { plan, homes: netWorthToday(plan, { year: 2026, month: 6 })!.total! - accounts }
    }
    // Savings plus the $400,000 home. A "$0, no other home" beside it stays true, and a $90,000 cabin adds to it.
    expect(at([none, nursing], 0).homes).toBe(400_000)
    expect(at([none, nursing], undefined).homes).toBe(400_000)
    expect(at([none, nursing], 90_000).homes).toBe(490_000)
    const { plan } = at([none, nursing], 0)
    expect(planHomes(plan, [], null, null).map((h) => [h.id, h.worthReal, h.soldT])).toEqual([['kept', 0, null], ['care', 400_000, null]])
    expect(built(plan)?.careHome).toBeUndefined()
    // The one left has a care home of their own: the sale is theirs, and the home counts once.
    expect(at([nursing, nursing], 0).homes).toBe(400_000)
    expect(at([nursing, nursing], 0).plan.forOne!.homeNotSold).toBeUndefined()
  })

  it('a start age they never reached is a plan: the run takes 62, never the planned age', () => {
    const d = DEV_SEEDS.retired
    const people = [d.people[0], { ...d.people[1], birthYear: 1958, socialSecurityClaimAge: 70 }] as unknown as ScenarioDraft['people']
    const record = (more: object) => planForOne(mark({ ...d, people }, 1, more)).forOne!.record!
    expect(record({}).startedAge).toBe(62)
    expect(record({ startedAge: 66 }).startedAge).toBe(66)
    expect(record({ started: false }).startedAge).toBeUndefined()
  })

  it('a Social Security stress cuts the late one’s record with everyone’s', () => {
    const plan = planForOne(mark(DEV_SEEDS.retired, 1))
    const was = plan.forOne!.record!.pia
    const cut = applyStress(plan, { id: 'social-security', size: 20 } as Parameters<typeof applyStress>[1], {} as Parameters<typeof applyStress>[2])
    expect(cut.ok && cut.draft.forOne!.record!.pia).toBeCloseTo(was * 0.8, 2)
  })
})

describe('mark, save and undo', () => {
  it('undo gives the couple’s plan back to the byte, and the marked plan saves and opens with both people', () => {
    for (const d of COUPLES) expect(JSON.stringify(undoPassed(mark(d, 1)))).toBe(JSON.stringify(d))
    const saved = scenarioFromDraft(mark(DEV_SEEDS.retired, 1))
    expect(saved.ready && saved.scenario.people.length).toBe(2)
    expect(saved.ready && saved.scenario.passed).toEqual({ personIndex: 1, year: 2025, started: true })
  })

  it('a card saved for one counts in full, and undo puts the couple’s figures back', () => {
    const d = mark(DEV_SEEDS.retired, 1)
    const after = savedForOne(d, { ...d, annualSpendingReal: 50_000 }, 'retirement')
    expect(planForOne(after).annualSpendingReal).toBe(50_000)
    // A second Save never overwrites what the first one kept.
    const again = savedForOne(after, { ...after, annualSpendingReal: 48_000 }, 'retirement')
    expect(canonicalIdentityToken(undoPassed(again))).toBe(canonicalIdentityToken(DEV_SEEDS.retired))
    expect(scenarioFromDraft(again).ready).toBe(true)
  })

  it('two, then all four cards saved for one, saved and opened again: Undo saves the couple’s own bytes', () => {
    const text = (x: CurrentScenario): string => new TextDecoder().decode(encodeScenario(x))
    for (const key of ['health', 'budget', 'dip'] as const) {
      const d = { ...DEV_SEEDS[key], lossCarryover: { amount: 8_000, year: DEV_SEEDS[key].startCalendarYear } } as ScenarioDraft
      const scenarioOf = (x: ScenarioDraft): CurrentScenario => {
        const s = scenarioFromDraft(x)
        if (!s.ready) throw new Error(`${key}: not ready`)
        return { ...s.scenario, savedAt: 20_000 }
      }
      const bytes = (x: ScenarioDraft): string => text(scenarioOf(x))
      for (const late of [0, 1] as const) {
        let m = savedForOne(mark(d, late), { ...mark(d, late), annualSpendingReal: 41_000, budget: undefined, survivorSpendingRatio: 0.7 }, 'retirement')
        m = savedForOne(m, { ...m, lossCarryover: { amount: 1_000, year: d.startCalendarYear } }, 'deductions')
        // Saved and opened again, as the couple's own plan is: the same plan back.
        const opened = (x: ScenarioDraft): ScenarioDraft => {
          const read = decodeScenario(new TextEncoder().encode(bytes(x)))
          const draft = read.ok ? draftFromScenario(read.scenario as CurrentScenario) : null
          if (draft === null || !draft.ok) throw new Error(`${key}: does not open`)
          return draft.draft
        }
        expect(bytes(undoPassed(m)), `${key} ${late}: two cards`).toBe(bytes(d))
        expect(canonicalIdentityToken(undoPassed(opened(m))), `${key} ${late}: reopened`).toBe(canonicalIdentityToken(opened(d)))
        m = savedForOne(m, { ...m, workingYearCost: undefined, workingYearLeftOver: undefined }, 'working')
        m = savedForOne(m, { ...m, health: { ...m.health, enrolledPremiumMonthlyToday: 500, slcspMonthlyToday: 480 } }, 'health')
        expect(bytes(undoPassed(m)), `${key} ${late}: four cards`).toBe(bytes(d))
      }
    }
  })

  it('the saved record: a bad value is refused by name, and no version-48 plan can hold one', () => {
    const saved = scenarioFromDraft(mark(DEV_SEEDS.retired, 1))
    if (!saved.ready) throw new Error(saved.detail)
    const tryIt = (passed: unknown, version: number = CURRENT_SCHEMA_VERSION) =>
      decodeScenario(encodeScenario({ ...saved.scenario, passed, schemaVersion: version } as unknown as typeof saved.scenario))
    const good = { personIndex: 1, year: 2025, started: true }
    expect(tryIt(good).ok).toBe(true)
    for (const [bad, field] of [
      [{ ...good, personIndex: 2 }, 'personIndex'],
      [{ ...good, year: 2027 }, 'year'],
      [{ ...good, started: 'yes' }, 'started'],
      [{ ...good, startedAge: 61 }, 'startedAge'],
      [{ ...good, survivorStartAge: 59 }, 'survivorStartAge'],
      [{ ...good, savedSince: {} }, 'savedSince'],
      [{ ...good, savedSince: { retirement: { annualSpendingReal: 'x' } } }, 'savedSince'],
      [null, 'passed'],
    ] as const) {
      const r = tryIt(bad)
      expect(r.ok, field).toBe(false)
      expect(!r.ok && r.reason === 'corrupt' && r.detail).toContain(field)
    }
    const old = tryIt(good, 48)
    expect(!old.ok && old.reason === 'corrupt' && old.detail).toContain('scenario.passed')
  })
})

describe('Apply writes the plan for one back on the stored plan', () => {
  const LEVERS: readonly WhatIfLeverV6[] = [
    { kind: 'claim-age', personIndex: 0, claimAge: 70 },
    { kind: 'spending', op: 'total', annualSpendingReal: 41_000 },
    { kind: 'withdrawal-order', policy: 'pretax-first' } as unknown as WhatIfLeverV6,
    { kind: 'set-withdrawals', choice: { kind: 'list', list: [{ pot: 'pretax', personIndex: 0, amountReal: 5_000, firstYear: 2030, years: 2 }] } },
  ]
  it.each(LEVERS)('$kind', (lever) => {
    const young = (d: PairDraft): PairDraft => ({ ...d, people: d.people.map((p) => ({ ...p, currentAge: 66, birthYear: 1960, socialSecurityClaimAge: 68 })) as unknown as PairDraft['people'] })
    for (const late of [0, 1] as const) {
      const typed = mark(young(DEV_SEEDS.retired), late, { started: false })
      const onPlan = applyBundle(planForOne(typed), [lever], 2026)
      const stored = applyToStored(typed, [lever], 2026)
      expect(onPlan.ok && stored.ok, JSON.stringify([onPlan, stored]).slice(0, 300)).toBe(true)
      if (!onPlan.ok || !stored.ok) return
      expect(canonicalIdentityToken(buildSpineParams(stored.draft))).toBe(canonicalIdentityToken(buildSpineParams(onPlan.draft)))
    }
  })

  it('a kept what-if runs only on a plan of the head count it was made for', () => {
    const two = { id: 'a', name: 'Two', levers: [] }
    const one = { id: 'b', name: 'One', levers: [], madeForOne: true as const }
    const d = { ...DEV_SEEDS.retired, keptWhatIfs: [two, one] }
    expect(runnableWhatIfs(d)).toEqual([two])
    expect(runnableWhatIfs(planForOne(mark(d, 1)))).toEqual([one])
  })
})
