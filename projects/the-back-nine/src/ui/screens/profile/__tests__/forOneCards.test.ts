import { describe, expect, it } from 'vitest'
import type { EnteredAccount, IncomeStream, OneTimeHomeSale } from '@shared/model'
import { homeSaleReadBack } from '@intake/oneTimeInflow'
import { cardOpenedForOne, savedForOne } from '@intake/applyForOne'
import { planForOne } from '@intake/planForOne'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { FOR_TWO } from './forTwoWords'
import { expensesView, familyView, goalsView, incomeView, netWorthView, savingsView, type CardsPageView, type CardView } from '../profileView'

/**
 * Profile's cards once one of the two has passed, worked by hand for each order (Alex, born 1960, first; Sam, born 1961, second).
 * A figure on a card is the run's own: what no run counts is in no total, and a price or a cost for two is not shown as one's.
 */
const mark = (d: ScenarioDraft, personIndex: 0 | 1, more: object = {}): ScenarioDraft => ({ ...d, passed: { personIndex, year: 2026, started: false, ...more } })
const card = (v: CardsPageView, id: string): CardView | undefined => v.cards.find((c) => c.id === id)
const row = (c: CardView | undefined, label: string) => c?.rows.find((r) => r.label === label)?.value
const PAGES = (d: ScenarioDraft): readonly unknown[] => [familyView(d), incomeView(d, false), savingsView(d, false), expensesView(d), goalsView(d, false), netWorthView(d, undefined, false)]

describe.each([
  { late: 0 as const, left: 1 as const, name: 'Alex' },
  { late: 1 as const, left: 0 as const, name: 'Sam' },
])('$name has passed', ({ late, left, name }) => {
  const retired = mark(DEV_SEEDS.retired, late)

  it('Family gives them no age', () => {
    expect(row(card(familyView(retired), `person-${late}`), copy.profileRowBorn)).toBe(late === 0 ? '1960' : '1961')
    expect(row(card(familyView(retired), `person-${left}`), copy.profileRowBorn)).toBe(left === 0 ? '1960 (age 66)' : '1961 (age 65)')
  })

  it('their Social Security card is a record, and plans no start for them', () => {
    const c = card(incomeView(retired, false), `ss-${late}`)
    expect(c?.name).toBe(`${name}’s Social Security`)
    expect(row(c, copy.profileRowStarts)).toBeUndefined()
    expect(row(c, copy.ssLateRowStarted)).toBe('No')
    expect(row(c, copy.ssLateRowSurvivor)).toBe(copy.ssLateEarliest)
    const said = card(incomeView(mark(DEV_SEEDS.retired, late, { started: true, startedAge: 64, survivorStartAge: 70 }), false), `ss-${late}`)
    expect(row(said, copy.ssLateRowStarted)).toBe('Yes, at 64')
    // The one left is 70 in 2030 (Alex) or 2031 (Sam).
    expect(row(said, copy.ssLateRowSurvivor)).toBe(left === 0 ? 'At 70, in 2030' : 'At 70, in 2031')
    // An age already reached in the year of the passing: the run pays from the year after it, 2027.
    const now = card(incomeView(mark(DEV_SEEDS.retired, late, { survivorStartAge: 65 }), false), `ss-${late}`)
    expect(row(now, copy.ssLateRowSurvivor)).toBe('In 2027')
    expect(card(incomeView(retired, false), `ss-${left}`)?.name).toBe('Your Social Security')
  })

  it('their pension pays its share, from the age the one left is then', () => {
    const pension = { ownerIndex: late, type: 'pension', annualRealToday: 12_000, startAge: 70, colaMode: 'real-flat', survivorPct: 0.5 } as IncomeStream
    const page = (s: IncomeStream) => card(incomeView({ ...retired, incomeStreams: [s] }, false), 'income-0')
    // Alex's 70 is 2030, when Sam is 69. Sam's 70 is 2031, when Alex is 71. Half of $12,000 is $6,000.
    expect(row(page(pension), copy.profileRowPays)).toBe(late === 0 ? 'From age 69, for life' : 'From age 71, for life')
    expect(page(pension)?.note).toBe(slots.incomeLateKept(`${name}’s`, 0.5, '$6,000'))
    const ended = page({ ...pension, survivorPct: 0 })
    expect(row(ended, copy.profileRowPays)).toBeUndefined()
    expect(ended?.note).toBe(slots.incomeLateEnded(name))
    expect(page({ ...pension, ownerIndex: left })?.note).toBeUndefined()
  })

  it('an inherited IRA and a gift that go to someone else are in no total, and say so', () => {
    const inherited = { id: 'inh', ownerIndex: late, kind: 'inherited-ira', valueToday: 50_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 }, inherited: { ownerDeathYear: 2023, leftTo: 'someone-else' } } as unknown as EnteredAccount
    const d = { ...retired, enteredAccounts: [...retired.enteredAccounts, inherited], oneTimeInflows: [{ id: 'g', kind: 'gift' as const, name: 'Aunt’s house', year: 2030, amountReal: 40_000, heirIndex: late, leftTo: 'someone-else' as const }] }
    const v = netWorthView(d, undefined, false)
    expect(v.total).toBe('$1,120,000')
    expect(v.investment.rows.map((r) => r.leftOut)).toEqual([undefined, slots.leftElsewhere(name)])
    expect(netWorthView(planForOne(d), undefined, false).total).toBe('$1,120,000')
    expect(card(incomeView(d, false), 'one-time-0')?.note).toBe(slots.leftElsewhere(name))
  })

  it('no card asks after them, and no page speaks to two people', () => {
    for (const seed of ['retired', 'budget', 'health', 'date', 'dip'] as const) {
      const d = mark(DEV_SEEDS[seed], late)
      expect(goalsView(d, false).cards.map((c) => c.id)).not.toContain(`retirement-${late}`)
      const goals = goalsView(d, false).cards.filter((c) => c.id === 'medicare' || c.id === 'long-term-care' || c.id === 'health')
      expect(JSON.stringify(goals), seed).not.toContain(name)
      for (const page of PAGES(d)) expect(JSON.stringify(page), seed).not.toMatch(FOR_TWO)
      // The couple's own pages do, or the check above would pass on anything.
      expect(JSON.stringify(PAGES(DEV_SEEDS[seed]))).toMatch(FOR_TWO)
    }
  })

  it('a health price is the one left’s own, and one typed for two is not shown as theirs', () => {
    // Both were under 65 and one quote covered them, so the one left owes a quote of their own.
    const { health } = DEV_SEEDS
    const d = mark({ ...health, people: health.people.map((p) => ({ ...p, birthYear: 1964, currentAge: 62 })) as unknown as typeof health.people }, late)
    expect(planForOne(d).forOne!.priceWasForTwo).toBe(true)
    const c = card(goalsView(d, false), 'health')
    expect(row(c, copy.profileRowPremium)).toBe(copy.profileNotAnswered)
    expect(c?.note).toContain(copy.passedPricesForTwo)
  })

  it('a life insurance policy counts for nothing, and says what to do with money still to come', () => {
    const policy = { amount: 500_000, ends: 'never' as const, paysOther: true }
    const c = card(goalsView({ ...retired, lifeInsuranceByPerson: [policy, policy] }, false), 'life-insurance')
    expect(c?.note).toContain(slots.lifeLateNotCounted(`${name}’s`))
    expect(c?.note).toContain(copy.lifeOwnNotCounted)
  })

  it('a home sold by the year after leaves out $500,000, and $250,000 after that', () => {
    // Sold for $900,000 in that year's own prices, bought for $100,000: the gain is over $500,000 in every case.
    const sale = (year: number): OneTimeHomeSale => ({ id: 's', kind: 'homeSale', name: 'Home', year, amountReal: 0, soldForReal: 900_000, paidDollars: 100_000, mainHome: true })
    const out = (year: number) => {
      const r = homeSaleReadBack(retired, sale(year))
      return [Math.round(r.gain.excludedReal * r.deflator), r.survivorGain]
    }
    expect([out(2026), out(2027), out(2028), out(2032)]).toEqual([[500_000, undefined], [500_000, undefined], [250_000, undefined], [250_000, undefined]])
    expect(homeSaleReadBack(planForOne(retired), sale(2027)).gain).toEqual(homeSaleReadBack(retired, sale(2027)).gain)
  })
})

it('outside interest entered for the one who passed is said on the card of the one who works', () => {
  const d = { ...DEV_SEEDS.dip, health: { ...DEV_SEEDS.dip.health, workingYearInvestmentByPerson: [1_000, 2_500] as const } }
  for (const [late, left, figure, name] of [[0, 1, '$1,000', 'Alex'], [1, 0, '$2,500', 'Sam']] as const) {
    expect(card(incomeView(mark(d, late), false), `invest-${left}`)?.note).toBe(slots.workInvestLate(figure, name))
  }
})

it('a “yes” to the couple’s working-year figure stays good when Retirement expenses is saved for one, and so does its left over', () => {
  const d = { ...DEV_SEEDS.datesaved, passed: { personIndex: 1 as const, year: 2026, started: false } }
  expect(planForOne(d).workingYearLeftOver).toEqual(d.workingYearLeftOver)
  const saved = savedForOne(d, { ...d, annualSpendingReal: 50_000 }, 'retirement')
  expect(planForOne(saved).workingYearLeftOver).toEqual(d.workingYearLeftOver)
})

it('a loss typed for another year is not halved by a Save of its card', () => {
  const d = mark({ ...DEV_SEEDS.retired, lossCarryover: { amount: 8_000, year: 2025 } }, 1)
  expect(cardOpenedForOne(d, 'deductions').lossCarryover?.amount).toBe(8_000)
  expect(cardOpenedForOne({ ...d, lossCarryover: { amount: 8_000, year: 2026 } }, 'deductions').lossCarryover?.amount).toBe(4_000)
})
