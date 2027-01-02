import { describe, expect, it } from 'vitest'
import type { DateSearchOutcome, DateTrackOutcome } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { heroLead } from '../../../dateHero'
import { blueprintView, legendFor, type BlueprintInput, type BlueprintTile, type BlueprintView } from '../blueprintView'
import { goalsAdd } from '../profileView'
import { expensesView, incomeView, savingsView } from '../profileView'
import { tablePerson } from '../../../workbench/tableRun'

/**
 * Profile → Blueprint's composer (Act 6 · RC15; plan RC15's test scenarios): every tile names its category in words; no
 * joint column; every tile opens its Profile card's own drawer; the Goals timeline orders by year and prints both ages;
 * the work-optional date is the SETTLED answer's (a provisional or re-figuring answer prints no year at all); a working
 * household's budget lines take calendar years only from that date (insight 167). Every expected year is derived from the
 * fixture's own `startCalendarYear` and ages, never typed (insight 166).
 */

const retired = DEV_SEEDS.retired // Alex 66 and Sam 65, both retired; one traditional IRA, Alex's
const working = DEV_SEEDS.date // Alex 58 working, Sam 60 retired; Alex's 401(k), Sam's Roth IRA
const budgetRetired = DEV_SEEDS.budget // a retired couple with a budget, every line from year 0
const budgetWorking = DEV_SEEDS.datesplit // a working couple with a budget

const ANCHOR = (d: ScenarioDraft) => ({ startCalendarYear: d.startCalendarYear, yearsSincePlanBuilt: 0 })
const input = (draft: ScenarioDraft, over: Partial<BlueprintInput> = {}): BlueprintInput => ({
  draft,
  tab: 'net-worth',
  readOnly: false,
  agedBalancesYear: undefined,
  answer: { kind: 'pending' },
  refiguring: false,
  anchor: ANCHOR(draft),
  ...over,
})

function tilesOf(v: BlueprintView): BlueprintTile[] {
  const b = v.body
  if (b.kind === 'net-worth') return b.columns.flatMap((c) => [...c.tiles]).concat(b.shared?.tiles ?? [])
  if (b.kind === 'goals') return [...b.groups, ...(b.after?.groups ?? [])].flatMap((g) => [...g.tiles]).concat(b.unplaced?.tiles ?? [])
  return b.lanes.flatMap((l) => [...(l.cells ?? []).flatMap((c) => [...c.tiles]), ...(l.shared?.tiles ?? [])])
}

const track = (offsetYears: number, kind: 'confirmed-date' | 'window-edge-unconfirmed' = 'confirmed-date'): DateTrackOutcome => ({
  kind,
  offsetYears,
  grade: { quantizedLowerBound: 0.9, survivalFraction: 0.92, marginAboveBar: 0.05 },
  nonMonotoneOffsets: [],
  curve: [],
})
const noDate: DateTrackOutcome = { kind: 'no-date-in-window', bestQuantizedLowerBound: 0.6, nonMonotoneOffsets: [], curve: [] } as unknown as DateTrackOutcome
const dateAnswer = (draft: ScenarioDraft, t: DateTrackOutcome, tier: 'final' | 'provisional' = 'final'): ModelAnswer =>
  ({
    kind: 'date',
    tier,
    draft,
    inputKey: 'k',
    outcome: { kind: 'dates', tier, floor: t, lifestyle: t, windowTopYears: 15, seed: 1 } as unknown as DateSearchOutcome,
  }) as ModelAnswer

describe('every tab', () => {
  for (const tab of ['net-worth', 'goals', 'ise'] as const) {
    it(`${tab}: every tile prints a category word from the legend, and the legend names every colour it uses`, () => {
      for (const d of [retired, working, budgetRetired, budgetWorking]) {
        const v = blueprintView(input(d, { tab }))
        const legend = legendFor(tab)
        const tiles = tilesOf(v)
        expect(tiles.length).toBeGreaterThan(0)
        for (const t of tiles) {
          const entry = legend.find((l) => l.id === t.legend)
          expect(entry, `${t.id}: its legend entry`).toBeDefined()
          expect(t.category, `${t.id}: its category word`).toBe(entry!.label)
          expect(t.tone).toBe(entry!.tone)
        }
        expect(new Set(tiles.map((t) => t.id)).size, 'tile ids unique on a tab (focus returns by id)').toBe(tiles.length)
      }
    })
  }

  it('read-only: no Add menu on any tab', () => {
    for (const tab of ['net-worth', 'goals', 'ise'] as const) expect(blueprintView(input(working, { tab, readOnly: true })).add).toBeNull()
    expect(blueprintView(input(working, { tab: 'net-worth' })).add?.label).toBe(copy.profileAddAccount)
    expect(blueprintView(input(working, { tab: 'ise' })).add?.label).toBe(copy.blueprintAdd)
    expect(blueprintView(input(working, { tab: 'goals' })).add).toEqual(goalsAdd(false))
  })

  it('a purchase sits at its own calendar year in the spending category, opens its own drawer, and leaves with the Spending legend', () => {
    const d: ScenarioDraft = { ...working, purchases: [{ id: 'car', name: 'New car', year: 2031, amount: 40_000 }] }
    const shown = blueprintView(input(d, { tab: 'goals' }))
    const tile = tilesOf(shown).find((t) => t.id === 'bp-purchase-car')!
    expect([tile.name, tile.value, tile.category, tile.target]).toEqual(['New car', slots.bpLineOnceIn('40,000', 2031), copy.purchaseKind, { kind: 'purchase', id: 'car' }])
    const hidden = blueprintView(input(d, { tab: 'goals', hidden: new Set(['spending']) }))
    expect(tilesOf(hidden).some((t) => t.id === 'bp-purchase-car')).toBe(false)
  })
})

describe('Net Worth', () => {
  it('two columns, one per person, never a joint one; each account in its owner’s column once, opening its drawer on what it holds', () => {
    const b = blueprintView(input(working)).body
    if (b.kind !== 'net-worth') throw new Error('[test]')
    expect(b.columns).toHaveLength(2)
    working.enteredAccounts.forEach((a, index) => {
      const col = b.columns[a.ownerIndex]!
      expect(col.tiles.filter((t) => t.id === `account-${index}`)).toHaveLength(1)
      expect(col.tiles.find((t) => t.id === `account-${index}`)!.target).toEqual({ kind: 'account', index, facet: 'holdings' })
    })
    expect(b.columns[0]!.person).toEqual({ name: 'Alex', age: slots.bpAge(working.people[0].currentAge!) })
  })

  it('the headline is the invested accounts’ total, never a net worth, with the Net Worth page’s stopgap line word for word', () => {
    const v = blueprintView(input(retired))
    expect(v.headline).toBe(slots.profileInvestmentTotal(copy.snapshotInvestedTitle, '$1,120,000'))
    expect(v.headline).not.toMatch(/net worth/i)
    expect(v.headlineFigure).toBe(true)
    expect(v.notes).toContain(copy.snapshotInvestedStopgap)
  })

  it('a person with no account says so in their column', () => {
    const b = blueprintView(input(retired)).body
    if (b.kind !== 'net-worth') throw new Error('[test]')
    expect(b.columns[1]!.tiles).toEqual([])
    expect(b.columns[1]!.empty).toBe(slots.bpNoAccounts('Sam’s'))
  })
})

describe('Loans (gap 4\'s U13, R9)', () => {
  const mortgage = DEV_SEEDS.mortgage // retired's couple, a $300,000 mortgage both owe, paid through 2055
  const car = { ...mortgage.loans![0]!, id: 'loan-car', name: 'Car loan', owner: 'second' as const, balance: 30_000, monthlyPayment: 579.98 }
  const both = { ...mortgage, loans: [...mortgage.loans!, car] } as ScenarioDraft
  const netWorth = (d: ScenarioDraft) => {
    const b = blueprintView(input(d)).body
    if (b.kind !== 'net-worth') throw new Error('[test]')
    return b
  }

  it('a joint loan sits once, in the "Both of you" row under the two columns; a one-person loan in its owner\'s column alone', () => {
    const b = netWorth(both)
    expect(b.shared!.label).toBe(copy.blueprintBothOfYou)
    expect(b.shared!.tiles.map((t) => t.id)).toEqual(['loan-loan-mortgage'])
    expect(b.columns.flatMap((c) => c.tiles).some((t) => t.id === 'loan-loan-mortgage')).toBe(false)
    expect(b.columns[1]!.tiles.map((t) => t.id)).toEqual(['loan-loan-car'])
    expect(b.columns[0]!.tiles.some((t) => t.id === 'loan-loan-car')).toBe(false)
    // Sam holds no account: the column still says so, the loan below the words.
    expect(b.columns[1]!.empty).toBe(slots.bpNoAccounts('Sam’s'))
    expect(netWorth(retired).shared).toBeUndefined()
  })

  it('each loan tile: its balance in parentheses, the month it was read and its last payment, opening its own drawer', () => {
    const t = netWorth(mortgage).shared!.tiles[0]!
    expect(t).toMatchObject({
      category: copy.loanKind,
      name: 'Mortgage',
      value: '($300,000)',
      note: slots.bpLoanNote(`January ${mortgage.loans![0]!.balanceYear}`, slots.loanRowLastPayment(2055)),
      target: { kind: 'loan', id: 'loan-mortgage' },
    })
    const early = { ...mortgage, loans: [{ ...mortgage.loans![0]!, payoffYear: 2036 }] } as ScenarioDraft
    expect(netWorth(early).shared!.tiles[0]!.note).toBe(slots.bpLoanNote(`January ${mortgage.loans![0]!.balanceYear}`, slots.loanRowPaidOffEarly(2036)))
  })

  it('the headline stays the invested total, never net of a loan; the legend names Loan only on a plan holding one', () => {
    expect(blueprintView(input(mortgage)).headline).toBe(blueprintView(input(retired)).headline)
    for (const tab of ['net-worth', 'goals'] as const) {
      const v = blueprintView(input(both, { tab }))
      const entry = v.legend.find((l) => l.id === 'loan')!
      expect(entry.label).toBe(copy.loanKind)
      for (const t of tilesOf(v).filter((x) => x.legend === 'loan')) {
        expect(t.category).toBe(entry.label)
        expect(t.tone).toBe(entry.tone)
      }
      expect(blueprintView(input(retired, { tab })).legend.some((l) => l.id === 'loan')).toBe(false)
    }
  })

  it('Goals: each loan\'s last payment is a tile at its own calendar year, with both ages, opening the loan', () => {
    const b = blueprintView(input(both, { tab: 'goals' })).body
    if (b.kind !== 'goals') throw new Error('[test]')
    const at = (id: string) => b.groups.find((g) => g.tiles.some((t) => t.id === id))
    expect(at('bp-loan-loan-mortgage')!.label).toBe('2055')
    expect(at('bp-loan-loan-mortgage')!.ages).not.toBeNull()
    expect(at('bp-loan-loan-mortgage')!.tiles.find((t) => t.id === 'bp-loan-loan-mortgage')).toMatchObject({
      value: slots.loanRowLastPayment(2055),
      target: { kind: 'loan', id: 'loan-mortgage' },
    })
    // The car loan's 60 payments from January of the seeds' year end in the fifth December.
    expect(at('bp-loan-loan-car')!.label).toBe(String(car.balanceYear + 4))
  })

  it('Edit hides the loans, the joint row with them', () => {
    const v = blueprintView(input(both, { hidden: new Set(['loan']) }))
    expect(tilesOf(v).some((t) => t.legend === 'loan')).toBe(false)
    expect(v.body.kind === 'net-worth' && v.body.shared).toBeUndefined()
    expect(v.notes).toContain(slots.bpHidden([copy.loanKind]))
  })
})

describe('Goals', () => {
  const goals = (d: ScenarioDraft, over: Partial<BlueprintInput> = {}) => {
    const b = blueprintView(input(d, { tab: 'goals', ...over })).body
    if (b.kind !== 'goals') throw new Error('[test]')
    return b
  }
  const groupOf = (b: ReturnType<typeof goals>, id: string) => b.groups.find((g) => g.tiles.some((t) => t.id === id))

  it('a retired household: years in order, both ages beside each on the engine’s clock; each stop, claim and Medicare in its year', () => {
    const b = goals(retired)
    const years = b.groups.map((g) => Number(g.label))
    expect(years).toEqual([...years].sort((x, y) => x - y))
    const start = retired.startCalendarYear
    const [alex, sam] = retired.people
    const yearOf = (now: number, age: number) => start + (age - now)
    expect(groupOf(b, 'retirement-0')!.label).toBe(String(yearOf(alex.currentAge!, alex.retirementAge!)))
    expect(groupOf(b, 'ss-1')!.label).toBe(String(yearOf(sam.currentAge!, sam.socialSecurityClaimAge!)))
    const medicare = groupOf(b, 'medicare-1')!
    expect(medicare.label).toBe(String(yearOf(sam.currentAge!, 65)))
    expect(medicare.ages).toBe(slots.bpAges([slots.bpAgeOf('Alex', alex.currentAge! + (65 - sam.currentAge!)), slots.bpAgeOf('Sam', 65)]))
    expect(medicare.tiles.find((t) => t.id === 'medicare-1')!.value, 'eligibility, never an enrollment').toBe(copy.blueprintMedicareRetired)
    expect(b.after).toBeNull()
    expect(b.unplaced).toBeNull()
  })

  it('Goals’ tiles open the Profile cards’ own drawers: the person drawer, the Social Security drawer, the Medicare drawer', () => {
    const tiles = tilesOf(blueprintView(input(retired, { tab: 'goals' })))
    expect(tiles.find((t) => t.id === 'retirement-1')!.target).toEqual({ kind: 'person', index: 1 })
    expect(tiles.find((t) => t.id === 'ss-0')!.target).toEqual({ kind: 'social-security', index: 0 })
    expect(tiles.find((t) => t.id === 'medicare-0')!.target).toEqual({ kind: 'medicare' })
  })

  it('a retired household’s budget lines take the plan’s first year as year 0 (the drawer’s own frame)', () => {
    const b = goals(budgetRetired)
    const first = budgetRetired.budget![0]!
    const tile = b.groups.flatMap((g) => g.tiles).find((t) => t.id === 'bp-line-0')!
    expect(groupOf(b, 'bp-line-0')!.label).toBe(String(budgetRetired.startCalendarYear + first.startYear))
    expect(tile.value).toBe(slots.bpLineFrom(first.annualAmountReal.toLocaleString('en-US'), budgetRetired.startCalendarYear + first.startYear))
    expect(tile.target).toEqual({ kind: 'living' })
    expect(b.groups.some((g) => g.tiles.length === 0)).toBe(false)
  })

  it('one spending figure: no spending tiles, and the line that says why', () => {
    expect(tilesOf(blueprintView(input(retired, { tab: 'goals' }))).some((t) => t.legend === 'spending')).toBe(false)
    expect(blueprintView(input(retired, { tab: 'goals' })).lines).toEqual([copy.blueprintSpendingOneFigure])
  })

  it('a working household before its answer: the stop and every budget line wait in "After work stops", with no calendar year and no date', () => {
    const b = goals(budgetWorking)
    const after = b.after!
    expect(after.groups[0]!.label).toBe(slots.bpAfterStop(0))
    expect(after.groups.every((g) => g.ages === null)).toBe(true)
    const stop = after.groups[0]!.tiles.find((t) => t.id === 'retirement-0')!
    expect(stop.value).toBe(copy.profileFindsDate)
    expect(stop.crowned).toBeUndefined()
    // Both work here: both stops wait; no budget line is on the calendar; the claims and Medicare (ages) are.
    expect(after.groups[0]!.tiles.find((t) => t.id === 'retirement-1')!.value).toBe(copy.profileFindsDate)
    expect(b.groups.flatMap((g) => g.tiles).some((t) => t.legend === 'spending' || t.legend === 'retirement')).toBe(false)
    expect(groupOf(b, 'ss-0')).toBeDefined()
    // A retired member's own stop stays on the calendar (its year is an entered age, not the answer's).
    expect(groupOf(goals(working), 'retirement-1')).toBeDefined()
    const lifelong = budgetWorking.budget!.findIndex((l) => l.endYear === undefined)
    const tile = after.groups.flatMap((g) => g.tiles).find((t) => t.id === `bp-line-${lifelong}`)!
    expect(tile.value).toBe(slots.bpLineOnward(budgetWorking.budget![lifelong]!.annualAmountReal.toLocaleString('en-US')))
  })

  it('a SETTLED date: the crowned stop and the budget lines take the answer’s calendar (its build year plus the crowned offset)', () => {
    const offset = 6
    const answer = dateAnswer(budgetWorking, track(offset))
    const b = goals(budgetWorking, { answer })
    const stopYear = budgetWorking.startCalendarYear + offset
    const stopGroup = groupOf(b, 'retirement-0')!
    expect(stopGroup.label).toBe(String(stopYear))
    const stop = stopGroup.tiles.find((t) => t.id === 'retirement-0')!
    expect(stop.crowned).toBe(true)
    expect(stop.value).toBe(heroLead(track(offset), 15, ANCHOR(budgetWorking)))
    budgetWorking.budget!.forEach((line, k) => {
      expect(groupOf(b, `bp-line-${k}`)!.label, `line ${k}`).toBe(String(stopYear + line.startYear))
    })
    expect(b.after).toBeNull()
    // The date's distance never stands alone: its year group carries both ages.
    expect(stopGroup.ages).toBe(
      slots.bpAges([slots.bpAgeOf('Alex', budgetWorking.people[0].currentAge! + offset), slots.bpAgeOf('Sam', budgetWorking.people[1].currentAge! + offset)]),
    )
  })

  // Gap 4's U8 (R11): a repeating line's tile says how often, never "a year" or "for N years", beside a repeat mark.
  it('a line that repeats says "every N years": lifelong from its year, or how many times and the last; counted from the stop before a date', () => {
    const retiredRepeat: ScenarioDraft = {
      ...budgetRetired,
      budget: budgetRetired.budget!.map((l, i) => (i === 0 ? { ...l, everyYears: 5 } : i === 5 ? { ...l, startYear: 1, endYear: 14, everyYears: 5 } : i === 6 ? { ...l, endYear: 3, everyYears: 5 } : l)),
    }
    const start = retiredRepeat.startCalendarYear
    const tiles = goals(retiredRepeat).groups.flatMap((g) => g.tiles)
    const tile = (k: number) => tiles.find((t) => t.id === `bp-line-${k}`)!
    expect(tile(0).value).toBe(slots.bpLineEveryFrom('18,000', 5, start))
    expect(tile(0).repeats).toBe(true)
    // Years 1, 6 and 11 inside 1 to 14: three times, the last in the plan's first year + 11.
    expect(tile(5).value).toBe(slots.bpLineEveryTimes('12,000', 5, 3, start + 11))
    expect(tile(6).value).toBe(slots.bpLineOnceIn('6,000', start))
    expect(tile(1).repeats, 'a line that does not repeat carries no mark').toBeUndefined()
    const after = goals(DEV_SEEDS.daterepeat).after!.groups.flatMap((g) => g.tiles)
    const car = DEV_SEEDS.daterepeat.budget!.findIndex((l) => l.everyYears !== undefined)
    expect(after.find((t) => t.id === `bp-line-${car}`)!.value).toBe(slots.bpLineEveryOnward('40,000', 5))
  })

  // Gap 4's line-half review: a line that doesn't go up with prices names how its cost changes (round 1); a repeat charged
  // once never says "each time" (round 2: "once, in 2026, the same dollar amount each time").
  it('a line with its own rate names it: the same dollar amount each year or each time, or its plan-first-year price going up N% a year; a repeat charged once never says "each time"', () => {
    const rated: ScenarioDraft = {
      ...budgetRetired,
      budget: budgetRetired.budget!.map((l, i) =>
        i === 0 ? { ...l, growthRate: 0 } : i === 2 ? { ...l, growthRate: 0.08 } : i === 5 ? { ...l, everyYears: 5, growthRate: 0 } : i === 6 ? { ...l, endYear: 3, everyYears: 5, growthRate: 0 } : l,
      ),
    }
    const start = rated.startCalendarYear
    const tiles = goals(rated).groups.flatMap((g) => g.tiles)
    const tile = (k: number) => tiles.find((t) => t.id === `bp-line-${k}`)!
    expect(tile(0).value).toBe(slots.bpLineSameDollars(slots.bpLineFrom('18,000', start), false))
    expect(tile(2).value).toBe(slots.bpLineRising(slots.bpLineFrom('9,600', start), start, '8'))
    expect(tile(5).value).toBe(slots.bpLineSameDollars(slots.bpLineEveryFrom('12,000', 5, start), true))
    expect(tile(6).value).toBe(slots.bpLineSameDollarsOnce(slots.bpLineOnceIn('6,000', start)))
    expect(tile(1).value, 'a line that goes up with prices reads as before').toBe(slots.bpLineFrom('4,800', start))
  })

  it('a date in the last year B9 tries says no later year can confirm it', () => {
    const b = goals(working, { answer: dateAnswer(working, track(15, 'window-edge-unconfirmed')) })
    expect(b.groups.flatMap((g) => g.tiles).find((t) => t.id === 'retirement-0')!.note).toBe(slots.dateWindowEdgeNote(working.startCalendarYear + 15))
  })

  it('a provisional or re-figuring date prints no year at all (never a provisional date without its tag: here, none)', () => {
    for (const over of [{ answer: dateAnswer(working, track(6), 'provisional') }, { answer: dateAnswer(working, track(6)), refiguring: true }]) {
      const b = goals(working, over)
      expect(groupOf(b, 'retirement-0')).toBeUndefined()
      expect(b.after!.groups[0]!.tiles.find((t) => t.id === 'retirement-0')!.value).toBe(copy.profileFindsDate)
      expect(tilesOf(blueprintView(input(working, { tab: 'goals', ...over }))).some((t) => t.crowned === true)).toBe(false)
    }
  })

  it('no date in the window: the answer’s own sentence, and no calendar year for the stop', () => {
    const b = goals(working, { answer: dateAnswer(working, noDate) })
    const stop = b.after!.groups[0]!.tiles.find((t) => t.id === 'retirement-0')!
    expect(stop.value).toBe(slots.noDateInWindow(working.startCalendarYear + 15))
  })

  it('two stops: the date on the one who stops first, the other at their own year, and every budget line counted from the last', () => {
    const later = { ...budgetWorking, laterStop: { personIndex: 0 as const, years: 3, payReal: 15_000, coversBoth: false } }
    const first = later.startCalendarYear + 6
    const b = goals(later, { answer: dateAnswer(later, track(6)) })
    const tile = (id: string) => ({ year: groupOf(b, id)!.label, ...groupOf(b, id)!.tiles.find((t) => t.id === id)! })
    expect(tile('retirement-1')).toMatchObject({ year: String(first), crowned: true, value: heroLead(track(6), 15, ANCHOR(later)) })
    expect(tile('retirement-0')).toMatchObject({ year: String(first + 3), value: `Alex will stop in ${first + 3}.` })
    expect(tile('retirement-0').crowned).toBeUndefined()
    later.budget!.forEach((line, k) => {
      expect(tile(`bp-line-${k}`).year, `line ${k}`).toBe(String(first + 3 + line.startYear))
    })
    expect(tile('medicare-0').value, 'no cover for both: Medicare follows the first stop').toBe(copy.blueprintMedicareFirstStop)
    // Retirement expenses from the first stop: every line counts from it; before the answer, so does "after".
    const early = { ...later, laterStop: { ...later.laterStop, spendingStarts: 'first-stop' as const } }
    const e = goals(early, { answer: dateAnswer(early, track(6)) })
    early.budget!.forEach((line, k) => expect(groupOf(e, `bp-line-${k}`)!.label, `line ${k}`).toBe(String(first + line.startYear)))
    const before = goals(early).after!
    expect([before.heading, before.intro]).toEqual([copy.blueprintAfterFirstHeading, copy.blueprintAfterFirstIntro])
    const groupWith = (id: string) => before.groups.find((g) => g.tiles.some((t) => t.id === id))!.label
    expect([groupWith('retirement-1'), groupWith('retirement-0')]).toEqual([slots.bpAfterStop(0, true), slots.bpAfterStop(3, true)])
    // Before the answer: no year for either, and only the last stop opens the retired years.
    const waiting = goals(later)
    expect(waiting.after!.groups.flatMap((g) => g.tiles).find((t) => t.id === 'retirement-0')!.value).toBe('3 more years after Sam stops')
    expect(waiting.after!.groups.flatMap((g) => g.tiles).some((t) => t.id === 'retirement-1')).toBe(false)
  })

  it('a member still working: Medicare reads as what the engine prices (from 65, or from the stop if later)', () => {
    const tiles = tilesOf(blueprintView(input(working, { tab: 'goals' })))
    expect(tiles.find((t) => t.id === 'medicare-0')!.value).toBe(copy.blueprintMedicareWorking)
    expect(tiles.find((t) => t.id === 'medicare-1')!.value).toBe(copy.blueprintMedicareRetired)
  })

  it('answerShown: the Goals tab over the answer’s sentence (the crowned date, the no-date words), whatever Edit hides; false while pending or on another tab (the review’s E3)', () => {
    const settled = { tab: 'goals' as const, answer: dateAnswer(working, track(4)) }
    expect(blueprintView(input(working, settled)).answerShown).toBe(true)
    expect(blueprintView(input(working, { tab: 'goals', answer: dateAnswer(working, noDate) })).answerShown, 'the no-date words are the answer too').toBe(true)
    expect(blueprintView(input(working, { tab: 'goals' })).answerShown, 'pending: no sentence').toBe(false)
    expect(blueprintView(input(working, { ...settled, tab: 'net-worth' })).answerShown).toBe(false)
    // Milestone 3's review, round 2: with the stops hidden the spending tiles still read the crowned date.
    expect(blueprintView(input(working, { ...settled, hidden: new Set(['retirement']) })).answerShown, 'Edit hid the stops').toBe(true)
    expect(blueprintView(input(working, { ...settled, hidden: new Set(['retirement', 'social-security', 'medicare', 'spending']) })).answerShown, 'every category hidden').toBe(true)
    expect(blueprintView(input(retired, { tab: 'goals' })).answerShown, 'a retired household’s timeline prints no answer').toBe(false)
    // Gap 9's U9 (R23): the host's line prints on Goals only while the stop tile shows the answer's date lead.
    expect(blueprintView(input(working, { ...settled, ruleClause: 'LINE' })).notes).toEqual(['LINE'])
    expect(blueprintView(input(working, settled)).notes, 'no style: as it was').toEqual([])
    expect(blueprintView(input(working, { tab: 'goals', ruleClause: 'LINE' })).notes, 'pending: no date shown, no line').toEqual([])
    expect(blueprintView(input(retired, { tab: 'goals', ruleClause: 'LINE' })).notes, 'all retired: no date, no line').toEqual([])
  })

  it('a fact still missing puts its tile in "Not on the timeline yet", never at a guessed year', () => {
    const { socialSecurityClaimAge: _gone, ...noClaim } = working.people[1]
    const d = { ...working, people: [working.people[0], noClaim] } as ScenarioDraft
    const b = goals(d)
    expect(b.unplaced!.tiles.map((t) => t.id)).toEqual(['ss-1'])
    expect(b.unplaced!.tiles[0]!.value).toBe(copy.profileNotAnswered)
  })
})

describe('Income, Savings, Expenses', () => {
  it('an account’s later deposits stand on its Savings card, a row each, and under its tile', () => {
    const d = { ...working, enteredAccounts: working.enteredAccounts.map((a, k) => (k === 0 ? { ...a, depositSteps: [{ fromYear: 2030, annualContribution: 9_000, employerMatchAnnual: 4_000 }, { fromYear: 2032, annualContribution: 0 }] } : a)) }
    expect(savingsView(d, false).cards[0]!.rows.slice(2, 4)).toEqual([{ label: 'From 2030', value: '$9,000, match $4,000' }, { label: 'From 2032', value: '$0' }])
    const ise = blueprintView(input(d, { tab: 'ise' })).body
    if (ise.kind !== 'ise') throw new Error(ise.kind)
    expect(ise.lanes.find((l) => l.id === 'savings')!.cells![0]!.tiles[0]!.note).toBe('From 2030: $9,000, match $4,000. From 2032: $0')
  })

  it('changes of pay stand under the pay’s tile, which prints today’s alone', () => {
    const d: ScenarioDraft = { ...working, people: [{ ...working.people[0], paySteps: [{ fromYear: 2028, payReal: 60_000 }, { fromYear: 2030, payReal: 80_000 }] }, working.people[1]!] }
    const ise = blueprintView(input(d, { tab: 'ise' })).body
    if (ise.kind !== 'ise') throw new Error(ise.kind)
    expect(ise.lanes.find((l) => l.id === 'income')!.cells![0]!.tiles[0]!.note).toBe('From 2028: $60,000. From 2030: $80,000')
  })

  it('two people’s columns and the household’s row; every tile is its Profile card, opening the same drawer', () => {
    const v = blueprintView(input(working, { tab: 'ise' }))
    const b = v.body
    if (b.kind !== 'ise') throw new Error('[test]')
    expect(b.lanes.map((l) => l.id)).toEqual(['income', 'savings', 'expenses'])
    const cards = [...incomeView(working, false).cards, ...savingsView(working, false).cards, ...expensesView(working).cards]
    for (const t of tilesOf(v)) expect(t.target, t.id).toEqual(cards.find((c) => c.id === t.id)!.target)
    // The three cards with no tile until they are answered: when Alex stops, where left over income goes, and Tax deductions. All
    // owe nothing, and a typed $0 is an answer.
    const waits = ['later-stop', 'retired-income', 'tax-deductions']
    expect(tilesOf(v).map((t) => t.id).sort()).toEqual(cards.map((c) => c.id).filter((id) => !waits.includes(id)).sort())
    const people = [{ ...working.people[0], plannedStop: { year: working.startCalendarYear + 3, month: 1 } }, working.people[1]!] as unknown as ScenarioDraft['people']
    const answered: ScenarioDraft = { ...working, people, retiredIncomeLeft: 'spent', lossCarryover: { amount: 0, year: working.startCalendarYear } }
    const both = tilesOf(blueprintView(input(answered, { tab: 'ise' })))
    expect(both.map((t) => t.id).sort()).toEqual(cards.map((c) => c.id).sort())
    expect(both.find((t) => t.id === 'later-stop')).toMatchObject({ target: { kind: 'later-stop' }, value: expect.stringContaining(`Alex stops: In January ${working.startCalendarYear + 3}`) })
    expect(both.find((t) => t.id === 'tax-deductions')!.value).toBe(slots.bpRowValue(slots.taxDeductionsLoss(working.startCalendarYear), '$0'))
    // Alex's salary and Social Security in Alex's column; Sam (retired) puts nothing in.
    expect(b.lanes[0]!.cells![0]!.tiles.map((t) => t.id)).toEqual(['salary-0', 'ss-0', 'invest-0'])
    expect(b.lanes[1]!.cells![1]!.empty).toBe(copy.blueprintNothingGoesIn)
    expect(b.lanes[2]!.cells).toBeNull()
    expect(b.lanes[2]!.shared!.label).toBe(copy.blueprintBothOfYou)
  })

  // Milestone 3's review, round 2: a blank work status is never "work has stopped".
  it('an unanswered work status: the Savings cell says it is still needed on Family, never that work has stopped', () => {
    const { workStatus: _w, ...sam } = working.people[1]
    const b = blueprintView(input({ ...working, people: [working.people[0], sam] } as ScenarioDraft, { tab: 'ise' })).body
    if (b.kind !== 'ise') throw new Error('[test]')
    expect(b.lanes[1]!.cells![1]!.empty).toBe(slots.profileWorkUnanswered('Sam’s'))
  })

  it('a working person with no deposit account: that person’s own line, door words naming this page’s Add only where it is drawn (the review’s E1)', () => {
    const noAccounts: ScenarioDraft = { ...working, enteredAccounts: [] }
    const cell = (readOnly: boolean) => {
      const b = blueprintView(input(noAccounts, { tab: 'ise', readOnly })).body
      if (b.kind !== 'ise') throw new Error('[test]')
      return b.lanes[1]!.cells![0]!.empty
    }
    const possessive = tablePerson(noAccounts, 0, 0, 0).possessive
    expect(cell(false)).toBe(slots.bpNoDepositAccount(possessive, { menu: copy.blueprintAdd, item: copy.blueprintAddAccount }))
    expect(cell(false)).toContain(copy.blueprintAddAccount)
    expect(cell(true), 'a read-only tab has no Add: no door words').toBe(slots.bpNoDepositAccount(possessive, null))
    expect(cell(true)).not.toContain(copy.blueprintAddAccount)
    expect(blueprintView(input(noAccounts, { tab: 'ise', readOnly: true })).add, '[test setup] no Add menu read-only').toBeNull()
  })
})

describe('Edit', () => {
  it('a hidden category drops its tiles and is named under the headline', () => {
    const v = blueprintView(input(working, { hidden: new Set(['roth']) }))
    expect(tilesOf(v).some((t) => t.legend === 'roth')).toBe(false)
    expect(v.notes).toContain(slots.bpHidden([copy.investBucketRoth]))
    const ise = blueprintView(input(working, { tab: 'ise', hidden: new Set(['savings']) })).body
    expect(ise.kind === 'ise' && ise.lanes.map((l) => l.id)).toEqual(['income', 'expenses'])
  })
})
