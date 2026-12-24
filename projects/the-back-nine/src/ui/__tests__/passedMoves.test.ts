/**
 * A plan with one of the two passed, moved to a new year, and Undo after it: the couple's plan comes back as their own move would
 * have left it. And the sentences that spoke to two people about a year of work still to come. The fresh reader's finds.
 */
import './pinSeedClock'
import { describe, expect, it } from 'vitest'
import { savedForOne } from '@intake/applyForOne'
import { missingRequiredFacts } from '@intake/intakeMap'
import { planForOne } from '@intake/planForOne'
import { validateDraft } from '@intake/sanity'
import { canonicalIdentityToken } from '@shared/model'
import { undoPassed } from '@shared/passed'
import type { PairDraft, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../devSeeds'
import { bandTrackNote } from '../fanNotes'
import { movedToYear } from '../planMove'
import { scenarioFromDraft } from '../scenarioFromDraft'
import { settingsRows } from '../screens/settings/settingsView'
import { setupPage } from '../screens/setup/stepperView'
import { planClockAnchor } from '../bandAnnotations'

const mark = (d: ScenarioDraft, personIndex: 0 | 1, year = 2025): ScenarioDraft => ({ ...d, passed: { personIndex, year, started: false } })
const token = canonicalIdentityToken
const budget = DEV_SEEDS.budget
const later: PairDraft = { ...budget, budget: budget.budget!.map((l, i) => (i === budget.budget!.length - 1 ? { ...l, startYear: 1 } : i === 0 ? { ...l, endYear: 3 } : l)) } as PairDraft
/** The late one worked, the one left had stopped: the couple's dated lines wait for the last stop, theirs count from the first year. */
const oneWorked: PairDraft = { ...later, people: [{ ...later.people[0], workStatus: 'working', earnedIncomeReal: 60_000, retirementAge: 68 }, later.people[1]] } as PairDraft

describe('Undo after the plan has moved a year is the couple’s own plan, moved', () => {
  const forOne = (d: ScenarioDraft): ScenarioDraft => savedForOne(d, { ...d, annualSpendingReal: 40_000, budget: undefined }, 'retirement')
  const health = (d: ScenarioDraft): ScenarioDraft => savedForOne(d, { ...d, health: { ...d.health, enrolledPremiumMonthlyToday: 700, slcspMonthlyToday: 650 } }, 'health')
  const cases: readonly (readonly [string, ScenarioDraft, (d: ScenarioDraft) => ScenarioDraft])[] = [
    ['nothing saved since', DEV_SEEDS.health, (d) => d],
    ['a line that starts next year, Retirement expenses saved for one', later, forOne],
    ['a price typed for two, Health saved for one', DEV_SEEDS.health, health],
    ['the late one alone worked, nothing saved for one', oneWorked, (d) => d],
    ['the look-back income of the late one alone', { ...DEV_SEEDS.health, people: [{ ...DEV_SEEDS.health.people[0], birthYear: 1961, currentAge: 65 }, { ...DEV_SEEDS.health.people[1], birthYear: 1970, currentAge: 56 }] } as ScenarioDraft, (d) => d],
  ]
  it.each(cases)('%s', (_name, couple, save) => {
    for (const late of [0, 1] as const) {
      const moved = movedToYear(save(mark(couple, late)), 2027, 'pick-up')
      expect(moved.startCalendarYear).toBe(2027)
      expect(token(undoPassed(moved)), `person ${late}`).toBe(token(movedToYear(couple, 2027, 'pick-up')))
    }
  })

  it('a card saved for one moves as one person’s, and the couple’s total still adds up', () => {
    const moved = movedToYear(forOne(mark(later, 1)), 2027, 'pick-up')
    expect(planForOne(moved).annualSpendingReal).toBe(40_000)
    const back = scenarioFromDraft(undoPassed(moved))
    expect(back.ready).toBe(true)
    // It owes what its own move would owe, and no more.
    expect(missingRequiredFacts(undoPassed(moved))).toEqual(missingRequiredFacts(movedToYear(later, 2027, 'pick-up')))
  })

  it('lines dated from the first year for one keep their calendar years', () => {
    const before = planForOne(mark(oneWorked, 0)).budget!
    const after = planForOne(movedToYear(mark(oneWorked, 0), 2027, 'pick-up')).budget!
    // The line to 2029 (year 3 of 2026) is year 2 of 2027, at the same one person's amount.
    expect([before[0]!.endYear, after[0]!.endYear]).toEqual([3, 2])
    expect(after.map((l) => l.annualAmountReal)).toEqual(before.map((l) => l.annualAmountReal))
  })
})

describe('what a card saved for one can change comes back with Undo', () => {
  it('the spending style, chosen or taken off, and the county a price is for', () => {
    const styled = DEV_SEEDS.floorceiling
    const { spendingStyle: _style, holdFigureReal: _hold, ...plain } = styled
    const on = mark(plain as ScenarioDraft, 1)
    expect(token(undoPassed(savedForOne(on, { ...on, spendingStyle: styled.spendingStyle! }, 'retirement')))).toBe(token(plain as ScenarioDraft))
    const off = mark(styled, 1)
    expect(token(undoPassed(savedForOne(off, { ...plain, passed: off.passed! } as ScenarioDraft, 'retirement')))).toBe(token(styled))
    const priced = mark(DEV_SEEDS.health, 1)
    const area = { state: 'NC', countyFips: '37183' } as unknown as NonNullable<ScenarioDraft['health']['marketplaceArea']>
    expect(token(undoPassed(savedForOne(priced, { ...priced, health: { ...priced.health, marketplaceArea: area } }, 'health')))).toBe(token(DEV_SEEDS.health))
  })

  it('a plan marked before its spending was ever entered still saves', () => {
    const { annualSpendingReal: _spend, spendEntryPeriod: _period, ...blank } = DEV_SEEDS.retired
    const d = mark(blank as ScenarioDraft, 1)
    expect(scenarioFromDraft(savedForOne(d, { ...d, annualSpendingReal: 50_000, spendEntryPeriod: 'month' }, 'retirement')).ready).toBe(true)
  })

  it('saving Retirement expenses for one leaves the working years’ figure where it was', () => {
    const base = DEV_SEEDS.dip
    const d = mark({ ...base, health: { ...base.health, oopMedicalAnnual: 6_000 } } as ScenarioDraft, 1)
    const saved = savedForOne(d, { ...d, budget: d.budget!.map((l) => ({ ...l, annualAmountReal: l.annualAmountReal / 2 })), health: { ...d.health, oopMedicalAnnual: 2_000 } }, 'retirement')
    expect(planForOne(saved).workingYearCost).toMatchObject({ amountReal: (planForOne(d).workingYearCost as { amountReal: number }).amountReal })
  })
})

describe('one person is never told what two do', () => {
  it('the range’s note about working years, whose figure is B9’s until its card is saved', () => {
    const view = { band: { track: 'lifestyle' }, workingYearFigure: { figure: '32,000', quote: '36,000', last: false }, spendsFromFirst: false }
    const said = (forOne?: { readonly b9sFigure: boolean }) => bandTrackNote({ ...view, ...(forOne !== undefined ? { forOne } : {}) } as unknown as Parameters<typeof bandTrackNote>[0])
    expect(said()).toBe('This range uses $32,000 for each working year, the figure you entered. After you both stop working, it uses your spending of $36,000 a year, as your date does.')
    expect(said({ b9sFigure: true })).toBe('This range uses $32,000 for each working year, B9’s figure for one person. After you stop working, it uses your spending of $36,000 a year, as your date does.')
    expect(said({ b9sFigure: false })).toBe('This range uses $32,000 for each working year, the figure you entered. After you stop working, it uses your spending of $36,000 a year, as your date does.')
  })

  it('the walk-through, a $0 spending, and a withdrawal set from the late one’s accounts', () => {
    for (const step of ['family', 'expenses'] as const) {
      const v = setupPage(mark(DEV_SEEDS.dip, 1), step) as { readonly view?: { readonly intro: string } }
      expect(v.view!.intro).not.toMatch(/two of you|you both|either of you/)
    }
    const zero = mark({ ...DEV_SEEDS.retired, annualSpendingReal: 0 }, 1)
    expect(validateDraft(zero, new Set(['annualSpendingReal'])).map((v) => v.messageKey)).toContain('errSpendZeroOne')
    const set = { id: 'a', pot: 'pretax', personIndex: 1, amountReal: 9_000, firstYear: 2027, lastYear: 2029 }
    const rows = settingsRows(planForOne(mark({ ...DEV_SEEDS.retired, setWithdrawals: [set] } as unknown as ScenarioDraft, 1)), true, planClockAnchor(2026, 2026), null, null)
    expect(JSON.stringify(rows)).toContain('A withdrawal you set from Sam’s pre-tax accounts ended when Sam passed, so B9 doesn’t count it.')
  })
})
