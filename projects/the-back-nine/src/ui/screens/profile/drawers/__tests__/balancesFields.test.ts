import { describe, expect, it } from 'vitest'
import { validateParams } from '@engine/simulate'
import { buildDateInput, buildSpineParams, missingRequiredFacts } from '@intake/intakeMap'
import { computedAskedFigure } from '@intake/inheritedIra'
import { marketplaceFigures } from '@intake/marketplaceFigures'
import { contributionCeilingFor } from '@intake/sanity'
import type { ScenarioDraft } from '@store/memoryModel'
import type { EnteredAccount, PlannedStop, PurchaseRecord } from '@shared/model'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { movedChanges, movedToYear } from '../../../../planMove'
import { oldBalancesOf } from '../../../../resultSave'
import { unsavedWorkPending } from '../../../../resultSave'
import { scenarioFromDraft } from '../../../../scenarioFromDraft'
import { profileStore } from '../../__tests__/profileStore'
import { accountFormFromDraft } from '../accountFields'
import { balanceRows, balancesNotes, buildAccountSave, buildBalancesEdit, moveChecks, movesToYear, type BalanceBoxId, type BalancesForm } from '../balancesFields'
import { saveEdit } from '../drawerSave'
import { buildSocialSecurity, ownSocialSecurityField, socialSecurityFormFrom } from '../incomeFields'

/**
 * The balances drawer's rule, and the rule an account's own drawer follows for a balance (`balancesFields.ts`; the build
 * menu's "Fresh balances, and moving your plan to the new year"). Its two "done when" lines: a plan saved in one year
 * and updated the next gives the same answer as a new plan with the same numbers, and only entering a balance changes
 * its date.
 */

const day = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / 86_400_000
const SAVED = day(2026, 12, 20)
const NEXT_YEAR = day(2027, 1, 5)

/** A plan as a save holds it: every balance dated the day it was saved. */
const savedOn = (d: ScenarioDraft, on: number): ScenarioDraft => ({ ...d, enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, balanceAsOf: on })) })

const working = savedOn(DEV_SEEDS.date, SAVED)
const retired = savedOn(DEV_SEEDS.retired, SAVED)

/** Every box filled with its balance plus `more`. */
const everyBox = (d: ScenarioDraft, more: number): BalancesForm =>
  Object.fromEntries(balanceRows(d).flatMap((r) => r.boxes.map((b) => [b.id, (b.was ?? 0) + more])))

/** The same household entered new in `year`, written by hand: the first year, each age from its birth year, each balance. */
const enteredNewIn = (d: ScenarioDraft, year: number, more: number): ScenarioDraft => ({
  ...d,
  startCalendarYear: year,
  people: [
    { ...d.people[0], currentAge: year - d.people[0].birthYear! },
    { ...d.people[1]!, currentAge: year - d.people[1]!.birthYear! },
  ],
  enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, valueToday: a.valueToday! + more })),
})

/** The look-back income once the year the move asks for is in. */
const withLookBack = (d: ScenarioDraft): ScenarioDraft => ({ ...d, health: { ...d.health, irmaaMagiSeed: [80_000, 75_000] } })

describe('a plan saved in one year and updated the next gives the same answer as a new plan with the same numbers', () => {
  it('[non-vacuity] the seeds are 2026 plans with birth years', () => {
    for (const d of [working, retired]) {
      expect(d.startCalendarYear).toBe(2026)
      expect(d.people.every((p) => p.birthYear !== undefined)).toBe(true)
    }
    expect(movesToYear(working, SAVED)).toBeNull()
    expect(movesToYear(working, NEXT_YEAR)).toBe(2027)
  })

  it('a working couple: the run reads as for the same numbers entered new that year, and not as the unmoved plan read them', () => {
    const built = buildBalancesEdit(working, everyBox(working, 25_000), NEXT_YEAR)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect(built.draft.startCalendarYear).toBe(2027)
    const moved = buildDateInput(built.draft)
    expect(moved, `the moved plan runs: ${JSON.stringify(missingRequiredFacts(built.draft))}`).not.toBeNull()
    // Its marketplace prices are the ones B9 works out for 2027 from what he typed for 2026 (`marketplaceQuoteYear.test.ts`
    // proves those), as if he had typed them.
    const fresh = enteredNewIn(working, 2027, 25_000)
    const { enrolled, slcsp } = marketplaceFigures(built.draft)
    expect(enrolled, '[non-vacuity] the seed types its prices').toBeGreaterThan(working.health.enrolledPremiumMonthlyToday!)
    expect(moved).toEqual(buildDateInput({ ...fresh, health: { ...fresh.health, enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp } }))
    // The bug this closes: the same balances in the plan left at 2026 are read a year young, with a year more of pay.
    const unmoved: ScenarioDraft = { ...working, enteredAccounts: working.enteredAccounts.map((a) => ({ ...a, valueToday: a.valueToday! + 25_000 })) }
    expect(moved).not.toEqual(buildDateInput(unmoved))
  })

  it('a retired couple: the same, once the look-back income the move asks for is in', () => {
    const built = buildBalancesEdit(retired, everyBox(retired, -10_000), NEXT_YEAR)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    const moved = buildSpineParams(withLookBack(built.draft))
    expect(moved, `the moved plan runs: ${JSON.stringify(missingRequiredFacts(withLookBack(built.draft)))}`).not.toBeNull()
    expect(moved).toEqual(buildSpineParams(withLookBack(enteredNewIn(retired, 2027, -10_000))))
  })

  it('a retired couple with every fact the move changes: budget lines (one ended, one repeating), a Roth plan', () => {
    const base = savedOn(DEV_SEEDS.budget, SAVED)
    expect(base.people.every((p) => p.workStatus === 'retired') && (base.budget?.length ?? 0) >= 3, '[non-vacuity] a retired couple with three lines').toBe(true)
    const lines = base.budget!
    const d: ScenarioDraft = {
      ...base,
      budget: [
        { ...lines[0]!, startYear: 0, endYear: 0 }, // 2026 alone: ended, kept in the new first year
        { ...lines[1]!, startYear: 2, endYear: 6 }, // 2028 to 2032
        { ...lines[2]!, startYear: 1, everyYears: 3 }, // 2027, 2030, 2033…
        ...lines.slice(3), // $27,200 a year, for life
      ],
      annualSpendingReal: 51_200, // 2026's: $18,000 + $27,200, and $6,000 of medical costs
      rothConversion: { annualAmountReal: 10_000, startYearOffset: 2, years: 3 }, // 2028 to 2030
    }
    expect(validateParams(buildSpineParams(d)!), '[test setup] the engine takes the plan before the move').toBeNull()
    const built = buildBalancesEdit(d, everyBox(d, 5_000), NEXT_YEAR)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    // By hand, in the 2027 frame: each line's calendar years as entered, the Roth plan's too.
    const fresh = enteredNewIn(d, 2027, 5_000)
    const byHand: ScenarioDraft = {
      ...fresh,
      budget: [
        { ...lines[0]!, startYear: 0, endYear: 0 },
        { ...lines[1]!, startYear: 1, endYear: 5 },
        { ...lines[2]!, startYear: 0, everyYears: 3 },
        ...lines.slice(3),
      ],
      annualSpendingReal: 60_800, // 2027's: the groceries line ($9,600) is due that year
      rothConversion: { annualAmountReal: 10_000, startYearOffset: 1, years: 3 },
    }
    const moved = buildSpineParams(withLookBack(built.draft))
    expect(moved, `the moved plan runs: ${JSON.stringify(missingRequiredFacts(withLookBack(built.draft)))}`).not.toBeNull()
    expect(moved).toEqual(buildSpineParams(withLookBack(byHand)))
    expect(validateParams(moved!), 'the engine takes the moved plan: its spending is its lines’ first-year total').toBeNull()
    expect(moved, '[non-vacuity] the lines and the Roth plan reach the run').not.toEqual(buildSpineParams(withLookBack({ ...byHand, budget: fresh.budget!, rothConversion: d.rothConversion! })))
  })

  it('the moved plan can be saved at once, with someone 64 or older: last year’s income stays and the new year’s is asked', () => {
    expect(retired.health.irmaaMagiSeed, '[non-vacuity] the seed holds a look-back pair').toHaveLength(2)
    expect(retired.people.some((p) => 2027 - p.birthYear! >= 64), '[non-vacuity] someone is 64 or older after the move').toBe(true)
    const built = buildBalancesEdit(retired, everyBox(retired, 0), NEXT_YEAR)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect(built.draft.health.irmaaMagiSeed).toStrictEqual([retired.health.irmaaMagiSeed![1]])
    expect(scenarioFromDraft(built.draft).ready, 'a plan that can’t be saved would lose the balances to a closed tab').toBe(true)
    expect(missingRequiredFacts(built.draft)).toEqual([{ labelKey: 'qIrmaaSeedHeading', year: 2026 }])
    expect(movedToYear(retired, 2026, 'drawer'), 'no move, no change').toBe(retired)
  })
})

describe('a later year owes every balance before the plan moves', () => {
  it('a box left blank is owed by name, and nothing moves: an old balance never rides into the new year', () => {
    const [first, second] = balanceRows(working).flatMap((r) => r.boxes)
    expect(second, '[non-vacuity] the seed has two boxes').toBeDefined()
    const built = buildBalancesEdit(working, { [first!.id]: 500_000 }, NEXT_YEAR)
    expect(built.ok).toBe(false)
    if (built.ok) return
    expect(built.fields[second!.id]).toBe(copy.errBalancesEveryBalance)
    expect(built.fields[first!.id]).toBeUndefined()
    expect(buildBalancesEdit(working, {}, NEXT_YEAR).ok, 'every box blank is refused too').toBe(false)
  })

  it('in the plan’s own year a blank box keeps its balance and its date, and a blank Save changes nothing', () => {
    const [first] = balanceRows(working).flatMap((r) => r.boxes)
    const built = buildBalancesEdit(working, { [first!.id]: 500_000 }, SAVED + 5)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    const [entered, ...rest] = built.draft.enteredAccounts
    expect([entered!.valueToday, entered!.balanceAsOf, entered!.pastBalances]).toEqual([500_000, SAVED + 5, [{ asOf: SAVED, valueToday: first!.was }]])
    expect(rest).toEqual(working.enteredAccounts.slice(1))
    expect(built.draft.startCalendarYear).toBe(2026)
    const blank = buildBalancesEdit(working, {}, SAVED + 5)
    expect(blank.ok && blank.draft).toBe(working)
  })

  describe('an inherited IRA', () => {
    const d = savedOn(DEV_SEEDS.inherited, SAVED)
    const mine = balanceRows(d).filter((r) => r.yearlyFor !== undefined)
    /** The questions a plan still owes on these accounts, by the account and the question's own words. */
    const owed = (plan: ScenarioDraft) => missingRequiredFacts(plan).flatMap((m) => (mine.some((r) => r.index === m.accountIndex) ? [[m.accountIndex, m.labelKey]] : []))

    it('[non-vacuity] the seed holds two, one with a yearly figure and one the law asks none of, and nothing is owed before the move', () => {
      expect(mine.map((r) => [r.how, r.boxes.length, r.yearlyFor])).toEqual([['one', 1, 2026], ['one', 1, 2026]])
      expect(mine.map((r) => d.enteredAccounts[r.index]!.inherited!.askedFigure.kind)).toEqual(['computed', 'not-asked'])
      expect(owed(d)).toEqual([])
    })

    it('its balance is owed in a later year like every other: left blank it stops the move, by name', () => {
      const { [mine[0]!.boxes[0]!.id]: _blank, ...form } = everyBox(d, 1_000)
      const built = buildBalancesEdit(d, form, NEXT_YEAR)
      expect(built).toEqual({ ok: false, fields: { [mine[0]!.boxes[0]!.id]: copy.errBalancesEveryBalance } })
    })

    it('entered, the plan moves with the new balance on it, dated; its yearly figure is still asked, and the plan can be saved meanwhile', () => {
      const built = buildBalancesEdit(d, everyBox(d, -30_000), NEXT_YEAR)
      expect(built.ok, JSON.stringify(built)).toBe(true)
      if (!built.ok) return
      expect(built.draft.startCalendarYear).toBe(2027)
      for (const r of mine) {
        const was = d.enteredAccounts[r.index]!
        expect(built.draft.enteredAccounts[r.index]).toEqual({ ...was, valueToday: was.valueToday! - 30_000, balanceAsOf: NEXT_YEAR, pastBalances: [{ asOf: SAVED, valueToday: was.valueToday }] })
      }
      expect(owed(built.draft)).toEqual(mine.map((r) => [r.index, 'inheritedFigureLabel']))
      expect(buildSpineParams(withLookBack(built.draft)), 'no answer runs until they are in').toBeNull()
      expect(scenarioFromDraft(built.draft).ready, 'and the balances just entered are never lost to a closed tab').toBe(true)
    })

    // The review's open question: every shape the asked year's figure takes, with the amounts asked beside it.
    it.each([
      ['the custodian’s figure', { ownerBirthYear: 1938, ownerDeathYear: 2023 }, { askedFigure: { kind: 'custodian', decemberBalance: 190_000 } }],
      ['a death in the asked year: the owner’s own amount still to come out', { ownerBirthYear: 1938, ownerDeathYear: 2026 }, { askedFigure: { kind: 'death-year', untaken: 5_000 }, takenInAskedYear: 2_000 }],
      ['a death the year before, its amount still owed beside this year’s figure', { ownerBirthYear: 1938, ownerDeathYear: 2025 }, { askedFigure: { kind: 'computed', decemberBalance: 190_000 }, deathYearUntaken: 3_000 }],
      ['a chosen last year', { ownerBirthYear: 1938, ownerDeathYear: 2023 }, { pace: { kind: 'even-to-year', lastYear: 2031 } }],
    ] as const)('its box takes a new balance and leaves every answer as it was: %s', (_why, owner, facts) => {
      const at = mine[0]!.index
      const account = d.enteredAccounts[at]!
      const figure = 'askedFigure' in facts && facts.askedFigure.kind === 'custodian' ? { askedFigure: { ...facts.askedFigure, figure: Math.round(computedAskedFigure({ ...owner, heirBirthYear: d.people[account.ownerIndex]!.birthYear! }, 2026, 190_000)) } } : {}
      const inherited = { ...account.inherited!, ...owner, ...facts, ...figure } as NonNullable<EnteredAccount['inherited']>
      const plan: ScenarioDraft = { ...d, enteredAccounts: d.enteredAccounts.map((a, i) => (i === at ? { ...a, inherited } : a)) }
      expect(owed(plan), '[test setup] the plan owes nothing on it').toEqual([])
      const built = buildBalancesEdit(plan, everyBox(plan, 1_000), NEXT_YEAR)
      expect(built.ok, JSON.stringify(built)).toBe(true)
      if (!built.ok) return
      expect(built.draft.enteredAccounts[at]).toMatchObject({ valueToday: account.valueToday! + 1_000, balanceAsOf: NEXT_YEAR })
      expect(built.draft.enteredAccounts[at]!.inherited).toEqual(inherited)
      expect(owed(built.draft)).toContainEqual([at, 'inheritedFigureLabel'])
    })

    it('while its yearly figure is still owed, a balance entered again is taken, and the figure is still asked', () => {
      const moved = buildBalancesEdit(d, everyBox(d, 0), NEXT_YEAR)
      if (!moved.ok) throw new Error('[test setup] the plan moves')
      const box = mine[0]!.boxes[0]!.id
      for (const [today, first] of [[NEXT_YEAR + 40, 2027], [day(2028, 1, 9), 2028]] as const) {
        const again = buildBalancesEdit(moved.draft, first === 2027 ? { [box]: 173_000 } : { ...everyBox(moved.draft, 0), [box]: 173_000 }, today)
        expect(again.ok, JSON.stringify(again)).toBe(true)
        if (!again.ok) return
        expect(again.draft.startCalendarYear).toBe(first)
        expect(again.draft.enteredAccounts[mine[0]!.index]).toMatchObject({ valueToday: 173_000, balanceAsOf: today, inherited: d.enteredAccounts[mine[0]!.index]!.inherited })
        expect(owed(again.draft)).toContainEqual([mine[0]!.index, 'inheritedFigureLabel'])
      }
      // The account's own drawer still asks them: a balance there never saves past a blank question.
      const own = accountFormFromDraft(moved.draft, { index: mine[0]!.index })
      expect(buildAccountSave(moved.draft, mine[0]!.index, own, { ...own, valueToday: 173_000 }, NEXT_YEAR + 40, { saved: true }).ok).toBe(false)
    })
  })

  it('an account that now holds nothing: a bank account and one held by lines say to delete it; one held as one figure takes $0', () => {
    const [first] = working.enteredAccounts
    const { manualBlend: _mix, ticker: _fund, ...bare } = first!
    const bank: EnteredAccount = { id: 'bank', ownerIndex: 0, kind: 'brokerage', name: 'Bank', valueToday: 9_000, basis: 9_000, balanceAsOf: SAVED, holdings: [{ kind: 'cash', valueToday: 9_000 }] }
    const listed: EnteredAccount = { ...bare, id: 'listed', valueToday: 65_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 60_000 }, { kind: 'cash', valueToday: 5_000 }] }
    const d: ScenarioDraft = { ...working, enteredAccounts: [bank, listed, ...working.enteredAccounts] }
    const none = Object.fromEntries(balanceRows(d).flatMap((r) => r.boxes.map((b) => [b.id, 0])))
    for (const today of [SAVED + 5, NEXT_YEAR]) {
      expect(buildBalancesEdit(d, none, today)).toEqual({ ok: false, fields: { '0:cash': copy.errBalancesZero, '1:line:0': copy.errBalancesZero } })
    }
    const one = buildBalancesEdit(working, { [balanceRows(working)[0]!.boxes[0]!.id]: 0 }, SAVED + 5)
    expect(one.ok && one.draft.enteredAccounts[0]!.valueToday).toBe(0)
  })

  it('a mix that changes over the years: a change still to come asks him to check each account’s mix; one that is over by the new year says so, in the Goals card’s words', () => {
    const { mixPath: _none, ...plain } = working
    const until = (byYear: number): ScenarioDraft => ({ ...plain, mixPath: { stockPct: 50, bondPct: 40, cashPct: 10, byYear } })
    const extra = (d: ScenarioDraft) => moveChecks(d, 2027).filter((s) => !moveChecks(plain, 2027).includes(s))
    expect(extra(until(2028))).toEqual([slots.balancesMoveCheckMix(2027)])
    for (const over of [2027, 2026]) expect(extra(until(over)), String(over)).toEqual([slots.balancesMoveTrips(copy.balancesMoveYourMix, slots.mixPathPassed(over, 2027))])
  })

  it('a stop typed for the plan’s first year has passed after the move: it names them, and a later one asks nothing', () => {
    const asks = (plannedStop: PlannedStop) => moveChecks({ ...working, people: [{ ...working.people[0]!, plannedStop }, ...working.people.slice(1)] as unknown as ScenarioDraft['people'] }, 2027).filter((s) => !moveChecks(working, 2027).includes(s))
    const passed = [slots.balancesMoveTrips('Alex', copy.errPlannedStopPassed)]
    expect(asks({ year: 2026, month: 12 })).toEqual(passed)
    expect(asks({ age: working.people[0]!.currentAge! }), 'typed by age').toEqual(passed)
    expect(asks({ year: 2027, month: 1 })).toEqual([])
  })

  it('a purchase he was to pay for in a year the move passes: it asks whether he paid, once each; one still to come, or one every year, asks nothing', () => {
    const of = (p: Partial<PurchaseRecord>, to = 2027): readonly string[] =>
      moveChecks({ ...working, purchases: [{ id: 'car', name: 'New car', year: 2026, amount: 40_000, ...p }] }, to).filter((s) => !moveChecks(working, to).includes(s))
    expect(of({})).toEqual(['Did you pay for “New car” in 2026? After the move, B9 does not charge it. If you have not paid yet, change its year under Profile → Goals.'])
    // Every 5 years: its first year sets every later one, so it is never told to move it.
    expect(of({ everyYears: 5 })).toEqual(['Did you pay for “New car” in 2026? After the move, B9 charges only the later ones. If you have not paid yet, add it as a new purchase under Profile → Goals.'])
    expect(of({ year: 2021, everyYears: 5, throughYear: 2026 })[0]).toContain('B9 does not charge it.')
    expect(of({ everyYears: 2 }, 2029)[0], 'a plan opened three years on').toContain('in 2026 and 2028?')
    for (const none of [{ year: 2027 }, { year: 2025 }, { everyYears: 1 }]) expect(of(none), JSON.stringify(none)).toEqual([])
  })

  it('a loan he was to pay off early in a year the move passes: it asks whether he did, before he saves', () => {
    const d: ScenarioDraft = { ...working, loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: 2026 }] }
    const asks = (x: ScenarioDraft, to = 2027) => moveChecks(x, to).filter((s) => !moveChecks(working, to).includes(s))
    expect(asks(d)).toEqual(['Did you pay off “Mortgage” in 2026? After the move, B9 counts it as paid. If you still owe it, enter a new year to pay it off early under Profile → Net Worth.'])
    expect(asks({ ...d, loans: [{ ...d.loans![0]!, payoffYear: 2027 }] })).toEqual([])
    const { payoffYear: _none, ...natural } = d.loans![0]!
    expect(asks({ ...d, loans: [natural] }), 'its own payments go on').toEqual([])
    // A setup that moves by itself asks the same, once, until he has changed the year.
    const now = movedToYear(d, 2027, 'pick-up')
    const asked = (x: ScenarioDraft) => movedChanges(d, x).filter((s) => s.includes('“Mortgage”'))
    expect(asked(now)).toEqual(['Did you pay off “Mortgage” in 2026? B9 counts it as paid. If you still owe it, enter a new year to pay it off early on Net Worth.'])
    expect(asked({ ...now, loans: [{ ...d.loans![0]!, payoffYear: 2028 }] })).toEqual([])
  })

  it('a purchase in the year the balances are for may be paid already: the drawer says B9 still charges it', () => {
    const of = (p: Partial<PurchaseRecord>, year = 2026): readonly string[] =>
      balancesNotes({ ...working, purchases: [{ id: 'car', name: 'New car', year: 2026, amount: 40_000, ...p }] }, year).filter((s) => !balancesNotes(working, year).includes(s))
    expect(of({})).toEqual(['B9 still charges “New car” in 2026. If you have paid for it, delete it under Profile → Goals.'])
    // Deleting a repeat would drop its later years too.
    expect(of({ everyYears: 5 })).toEqual(['B9 still charges “New car” in 2026. If you have paid for it, change its first year to 2031 under Profile → Goals.'])
    expect(of({ year: 2021, everyYears: 5, throughYear: 2030 })[0]).toContain('delete it')
    expect(of({ year: 2027 }, 2027), 'a move made later in 2027').toHaveLength(1)
    for (const none of [{ year: 2027 }, { everyYears: 1 }]) expect(of(none), JSON.stringify(none)).toEqual([])
  })

  it('health prices he entered: named as the marketplace’s, or as his health plans’ where one is off the marketplace; never once nobody it is for is under 65', () => {
    const couple = savedOn(DEV_SEEDS.healthcobra, SAVED) // Alex 61 on COBRA, Sam 59 on a former employer's plan
    const said = (d: ScenarioDraft) => moveChecks(d, 2027).filter((s) => s.startsWith('You entered your'))
    expect(said(savedOn(DEV_SEEDS.health, SAVED))).toEqual([slots.balancesMoveCheckPrices(2026, 2027)])
    expect(said(couple)).toEqual([slots.balancesMoveCheckPrices(2026, 2027, true)])
    const [alex, sam] = couple.people
    const { preMedicareCoverByPerson: [cobra, former] = [] } = couple.health
    // Alex turns 65 in 2027 on marketplace cover. Sam's own price is still named, and at $0 there is none to name.
    const older = { ...alex, birthYear: 1962, currentAge: 64 }
    expect(said({ ...couple, people: [older, sam!], health: { ...couple.health, preMedicareCoverByPerson: [{ kind: 'marketplace' }, former!] } })).toEqual([slots.balancesMoveCheckPrices(2026, 2027, true)])
    expect(said({ ...couple, people: [older, sam!], health: { ...couple.health, preMedicareCoverByPerson: [cobra!, { ...former!, premiumMonthlyToday: 0 }] } })).toEqual([])
  })

  it('a deposit the new age puts over its limit never blocks the balance, on its own account or another, and the drawer names it first', () => {
    // 63 in 2026, depositing that age's limit; at 64 the limit is lower.
    const at63 = contributionCeilingFor('401k', 63, 2026)!
    expect(contributionCeilingFor('401k', 64, 2027)!, '[non-vacuity] the limit falls at 64').toBeLessThan(at63)
    const i = working.enteredAccounts.findIndex((a) => a.kind === '401k')
    expect(i, '[non-vacuity] the seed holds a 401(k)').toBeGreaterThanOrEqual(0)
    const owner = working.enteredAccounts[i]!.ownerIndex
    const d: ScenarioDraft = {
      ...working,
      people: working.people.map((p, k) => (k === owner ? { ...p, birthYear: 1963, currentAge: 63 } : p)) as unknown as ScenarioDraft['people'],
      enteredAccounts: working.enteredAccounts.map((a, k) => (k === i ? { ...a, annualContribution: at63, employerMatchAnnual: 0 } : a)),
    }
    expect(moveChecks(d, 2027).some((s) => s.startsWith(slots.balancesMoveTrips(balanceRows(d)[i]!.name, '').trim())), moveChecks(d, 2027).join(' | ')).toBe(true)
    expect(moveChecks(working, 2027), 'a plan the year trips nothing on names only the prices he entered').toEqual([slots.balancesMoveCheckPrices(2026, 2027)])
    const { model } = profileStore(d)
    const res = saveEdit(model, (draft) => buildBalancesEdit(draft, everyBox(draft, 1_000), NEXT_YEAR), () => null)
    expect(res.saved, JSON.stringify(res)).toBe(true)
    expect(model.getSnapshot().draft.startCalendarYear).toBe(2027)
  })
})

describe('balances entered and not saved yet are unsaved work: leaving the page asks', () => {
  const encoded = (d: ScenarioDraft) => {
    const ready = scenarioFromDraft(d)
    if (!ready.ready) throw new Error(`[test setup] ${ready.detail}`)
    return ready
  }
  it.each([
    ['a plan just moved to the new year', NEXT_YEAR, 2027],
    ['the same figures entered again in the plan’s own year, where only their dates move', SAVED + 5, 2026],
  ] as const)('%s', (_why, today, first) => {
    for (const plan of [working, retired]) {
      const disk = { kind: 'saved', scenario: encoded(plan).scenario } as const
      expect(unsavedWorkPending(disk, encoded(plan), false), '[non-vacuity] the plan as saved').toBe(false)
      const built = buildBalancesEdit(plan, everyBox(plan, 0), today)
      if (!built.ok) throw new Error(JSON.stringify(built.fields))
      expect(built.draft.startCalendarYear).toBe(first)
      expect(unsavedWorkPending(disk, scenarioFromDraft(built.draft), false)).toBe(true)
    }
  })
})

describe('only entering a balance changes its date', () => {
  const first = balanceRows(working)[0]!.boxes[0]!

  it('an entered balance is dated today and the one it replaces is kept', () => {
    const built = buildBalancesEdit(working, everyBox(working, 1_000), NEXT_YEAR)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    for (const [k, a] of built.draft.enteredAccounts.entries()) {
      expect([a.valueToday, a.balanceAsOf, a.pastBalances]).toEqual([working.enteredAccounts[k]!.valueToday! + 1_000, NEXT_YEAR, [{ asOf: SAVED, valueToday: working.enteredAccounts[k]!.valueToday }]])
    }
  })

  it('the same figure entered again is an entry: he looked, so its date moves and the old point is kept', () => {
    const built = buildBalancesEdit(working, { [first.id]: first.was }, SAVED + 5)
    expect(built.ok && built.draft.enteredAccounts[0]).toMatchObject({ valueToday: first.was, balanceAsOf: SAVED + 5, pastBalances: [{ asOf: SAVED, valueToday: first.was }] })
  })

  it('a correction on the same day replaces the figure and adds no point', () => {
    const once = buildBalancesEdit(working, { [first.id]: 500_000 }, SAVED + 5)
    if (!once.ok) throw new Error('refused')
    const twice = buildBalancesEdit(once.draft, { [first.id]: 505_000 }, SAVED + 5)
    expect(twice.ok && twice.draft.enteredAccounts[0]).toMatchObject({ valueToday: 505_000, balanceAsOf: SAVED + 5, pastBalances: [{ asOf: SAVED, valueToday: first.was }] })
  })

  it('another card’s Save leaves every account as it was, in any year', () => {
    const { model } = profileStore(working)
    const seed = socialSecurityFormFrom(working, 0)
    const res = saveEdit(model, (d) => buildSocialSecurity(d, 0, seed, { ...seed, monthly: (seed.monthly ?? 2_000) + 100 }), ownSocialSecurityField(0))
    expect(res.saved).toBe(true)
    expect(model.getSnapshot().draft.enteredAccounts).toBe(working.enteredAccounts)
    expect(model.getSnapshot().draft.startCalendarYear, 'and the plan stays in its year').toBe(2026)
  })
})

describe('an account’s own drawer', () => {
  const seed = accountFormFromDraft(working, { index: 0 })

  it('a deposit moves no date and no year, in any year', () => {
    const deposit = buildAccountSave(working, 0, seed, { ...seed, annualContribution: (seed.annualContribution ?? 0) + 1_000 }, NEXT_YEAR, { saved: true })
    expect(deposit.ok).toBe(true)
    if (!deposit.ok) return
    expect([deposit.draft.startCalendarYear, deposit.draft.enteredAccounts[0]!.balanceAsOf, deposit.draft.enteredAccounts[0]!.pastBalances]).toEqual([2026, SAVED, undefined])
  })

  it('a balance in the plan’s own year is dated, and the one it replaces is kept', () => {
    const built = buildAccountSave(working, 0, seed, { ...seed, valueToday: 777_000 }, SAVED + 3, { saved: true })
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect(built.draft.startCalendarYear).toBe(2026)
    expect(built.draft.enteredAccounts[0]).toMatchObject({ valueToday: 777_000, balanceAsOf: SAVED + 3, pastBalances: [{ asOf: SAVED, valueToday: seed.valueToday }] })
  })

  it('a balance cleared on Savings is kept with its day, as a replaced one is, and comes back dated when he enters it again; one entered that same day is a correction', () => {
    const clear = (d: ScenarioDraft, today: number, saved = true) => {
      const form = accountFormFromDraft(d, { index: 0 })
      const built = buildAccountSave(d, 0, form, { ...form, valueToday: undefined }, today, { balanceMayWait: true, saved })
      if (!built.ok) throw new Error(JSON.stringify(built.fields))
      return built.draft
    }
    const held = { asOf: SAVED, valueToday: seed.valueToday }
    // In a later year too: clearing enters no balance, so it moves no plan and is not refused.
    for (const today of [SAVED + 3, NEXT_YEAR]) {
      const after = clear(working, today)
      expect(after.startCalendarYear).toBe(2026)
      expect(after.enteredAccounts[0]).toMatchObject({ pastBalances: [held] })
      expect(['valueToday', 'balanceAsOf'].filter((k) => after.enteredAccounts[0]![k as keyof EnteredAccount] !== undefined)).toEqual([])
      expect(after.enteredAccounts.slice(1)).toEqual(working.enteredAccounts.slice(1))
    }
    const owed = clear(working, SAVED + 3)
    const form = accountFormFromDraft(owed, { index: 0 })
    const again = buildAccountSave(owed, 0, form, { ...form, valueToday: 777_000 }, SAVED + 9, { balanceMayWait: true, saved: true })
    expect(again.ok && again.draft.enteredAccounts[0]).toMatchObject({ valueToday: 777_000, balanceAsOf: SAVED + 9, pastBalances: [held] })
    expect(clear(working, SAVED).enteredAccounts[0]).not.toHaveProperty('pastBalances')
  })

  it('a balance on a SAVED plan behind the calendar is refused, with where to go: one balance never moves a plan', () => {
    const built = buildAccountSave(working, 0, seed, { ...seed, valueToday: 777_000 }, NEXT_YEAR, { saved: true })
    expect(built).toEqual({ ok: false, fields: { value: slots.accountBalanceNeedsMove(2026) } })
  })

  it('a ticker corrected in an account’s list enters no balance: the date stays, and a saved plan behind the calendar takes it', () => {
    const { manualBlend: _mix, ticker: _fund, ...bare } = working.enteredAccounts[0]!
    const account: EnteredAccount = { ...bare, valueToday: 65_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 60_000 }, { kind: 'cash', valueToday: 5_000 }] }
    const d: ScenarioDraft = { ...working, enteredAccounts: [account, ...working.enteredAccounts.slice(1)] }
    const form = accountFormFromDraft(d, { index: 0 })
    const saveLines = (lines: typeof form.lines, today: number) => buildAccountSave(d, 0, form, { ...form, lines }, today, { saved: true })
    for (const today of [SAVED + 3, NEXT_YEAR]) {
      const corrected = saveLines([{ ...form.lines[0]!, ticker: 'VOO' }], today)
      expect(corrected.ok, JSON.stringify(corrected)).toBe(true)
      if (!corrected.ok) return
      expect(corrected.draft.enteredAccounts[0]).toMatchObject({ balanceAsOf: SAVED, holdings: [{ ticker: 'VOO', valueToday: 60_000 }, { valueToday: 5_000 }] })
      expect([corrected.draft.enteredAccounts[0]!.pastBalances, corrected.draft.startCalendarYear]).toEqual([undefined, 2026])
    }
    // A line's own dollars are a balance, even where the total is the same.
    const split = saveLines([{ ...form.lines[0]!, valueToday: 45_000 }, { ...form.lines[0]!, key: '1', ticker: 'BND', valueToday: 15_000 }], SAVED + 3)
    expect(split.ok && split.draft.enteredAccounts[0]!.balanceAsOf).toBe(SAVED + 3)
  })

  it('on a plan never saved (a setup left open over New Year) it moves the plan, as the pick-up of a kept setup does', () => {
    const built = buildAccountSave(working, 0, seed, { ...seed, valueToday: 777_000 }, NEXT_YEAR)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect([built.draft.startCalendarYear, built.base?.startCalendarYear]).toEqual([2027, 2027])
    expect(built.draft.enteredAccounts[0]).toMatchObject({ valueToday: 777_000, balanceAsOf: NEXT_YEAR })
    expect(built.draft.people[0].currentAge).toBe(working.people[0].currentAge! + 1)
  })

  it('…and dates the balances he has not entered in last year’s, so the old-balance line names them; last year’s look-back income stays', () => {
    // Kept from before balances had days, picked up in December, and its tab left open over New Year.
    const [ira] = DEV_SEEDS.retired.enteredAccounts
    const d: ScenarioDraft = { ...DEV_SEEDS.retired, enteredAccounts: [ira!, { ...ira!, id: 'second', valueToday: 80_000 }], health: { ...DEV_SEEDS.retired.health, irmaaMagiSeed: [80_000, 85_000] } }
    expect(d.enteredAccounts.some((a) => 'balanceAsOf' in a), '[test setup] no balance has a day').toBe(false)
    const form = accountFormFromDraft(d, { index: 0 })
    const built = buildAccountSave(d, 0, form, { ...form, valueToday: 1_050_000 }, NEXT_YEAR)
    expect(built.ok, JSON.stringify(built)).toBe(true)
    if (!built.ok) return
    expect(built.draft.startCalendarYear).toBe(2027)
    expect(built.draft.enteredAccounts.map((a) => [a.valueToday, a.balanceAsOf])).toEqual([[1_050_000, NEXT_YEAR], [80_000, day(2026, 12, 31)]])
    expect(oldBalancesOf(built.draft, NEXT_YEAR)).toEqual([{ index: 1, year: 2026 }])
    expect(built.draft.health.irmaaMagiSeed).toStrictEqual([85_000])
  })

  it('a new account with a balance is dated the day it is entered', () => {
    const fresh = accountFormFromDraft(working, { kind: 'roth-ira' })
    const added = buildAccountSave(working, 'new', fresh, { ...fresh, valueToday: 40_000, legs: { ...fresh.legs, stock: '100' } as typeof fresh.legs }, SAVED + 1, { saved: true })
    expect(added.ok, JSON.stringify(added)).toBe(true)
    if (!added.ok) return
    const account = added.draft.enteredAccounts.at(-1)!
    expect([account.valueToday, account.balanceAsOf, account.pastBalances]).toEqual([40_000, SAVED + 1, undefined])
  })
})

describe('an account that lists what it holds is entered whole', () => {
  const { manualBlend: _mix, ticker: _fund, ...bare } = working.enteredAccounts[0]!
  const listed: EnteredAccount = {
    ...bare,
    valueToday: 65_000,
    holdings: [
      { kind: 'fund', ticker: 'VTI', valueToday: 40_000 },
      { kind: 'fund', ticker: 'BND', valueToday: 20_000 },
      { kind: 'cash', valueToday: 5_000 },
    ],
  }
  const d: ScenarioDraft = { ...working, enteredAccounts: [listed, ...working.enteredAccounts.slice(1)] }
  const ids = balanceRows(d)[0]!.boxes.map((b) => b.id)
  const SAME_YEAR = SAVED + 5

  it('a box for each line, by its ticker, and one for cash; the drawer says what a new balance does not bring', () => {
    expect(balanceRows(d)[0]).toMatchObject({ how: 'lines', was: 65_000, asOf: SAVED })
    expect(balanceRows(d)[0]!.boxes.map((b) => [b.label, b.was])).toEqual([['VTI', 40_000], ['BND', 20_000], [copy.balancesBoxCash, 5_000]])
    expect(balancesNotes(d, 2026)).toContain(copy.balancesNoteLines)
    expect(balancesNotes(working, 2026)).not.toContain(copy.balancesNoteLines)
  })

  it('one line entered and the others blank: each blank one is owed, and nothing is saved', () => {
    const built = buildBalancesEdit(d, { [ids[0]!]: 44_000 }, SAME_YEAR)
    expect(built).toEqual({ ok: false, fields: { [ids[1]!]: copy.errBalancesEveryLine, [ids[2]!]: copy.errBalancesEveryLine } })
  })

  it('every line entered: the lines, the total and the date move together', () => {
    const form: Partial<Record<BalanceBoxId, number>> = { [ids[0]!]: 44_000, [ids[1]!]: 19_000, [ids[2]!]: 7_000 }
    const built = buildBalancesEdit(d, form, SAME_YEAR)
    expect(built.ok, JSON.stringify(built)).toBe(true)
    if (!built.ok) return
    const a = built.draft.enteredAccounts[0]!
    expect(a.holdings!.map((h) => h.valueToday)).toEqual([44_000, 19_000, 7_000])
    expect([a.valueToday, a.balanceAsOf, a.pastBalances]).toEqual([70_000, SAME_YEAR, [{ asOf: SAVED, valueToday: 65_000 }]])
  })

  it('a line entered as 0 is a line he sold: it leaves the list', () => {
    const form: Partial<Record<BalanceBoxId, number>> = { [ids[0]!]: 61_000, [ids[1]!]: 0, [ids[2]!]: 7_000 }
    const built = buildBalancesEdit(d, form, SAME_YEAR)
    expect(built.ok, JSON.stringify(built)).toBe(true)
    if (!built.ok) return
    const a = built.draft.enteredAccounts[0]!
    expect(a.holdings).toEqual([
      { kind: 'fund', ticker: 'VTI', valueToday: 61_000 },
      { kind: 'cash', valueToday: 7_000 },
    ])
    expect(a.valueToday).toBe(68_000)
  })
})
