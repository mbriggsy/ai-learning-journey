import { describe, expect, it } from 'vitest'
import { validateParams } from '@engine/simulate'
import { buildDateInput, buildSpineParams, missingRequiredFacts } from '@intake/intakeMap'
import { marketplaceFigures } from '@intake/marketplaceFigures'
import { contributionCeilingFor } from '@intake/sanity'
import type { ScenarioDraft } from '@store/memoryModel'
import type { EnteredAccount } from '@shared/model'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { movedToYear } from '../../../../planMove'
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
    { ...d.people[1], currentAge: year - d.people[1].birthYear! },
  ],
  enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, valueToday: a.valueToday! + more })),
})

/** The look-back income as he enters it after a move (the plan asks for both years). */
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

  it('a retired couple: the same, once the look-back income the move asks for again is in', () => {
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

  it('the moved plan can be saved at once, with someone 64 or older: the half-known look-back income goes and is asked whole', () => {
    expect(retired.health.irmaaMagiSeed, '[non-vacuity] the seed holds a look-back pair').toHaveLength(2)
    expect(retired.people.some((p) => 2027 - p.birthYear! >= 64), '[non-vacuity] someone is 64 or older after the move').toBe(true)
    const built = buildBalancesEdit(retired, everyBox(retired, 0), NEXT_YEAR)
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect(built.draft.health.irmaaMagiSeed).toBeUndefined()
    expect(scenarioFromDraft(built.draft).ready, 'a plan that can’t be saved would lose the balances to a closed tab').toBe(true)
    expect(missingRequiredFacts(built.draft).map((m) => m.labelKey)).toContain('qIrmaaSeedHeading')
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

  it('an inherited IRA has no box and is never owed here: the plan asks for its yearly figures after the move', () => {
    const d = savedOn(DEV_SEEDS.inherited, SAVED)
    const row = balanceRows(d).find((r) => r.how === 'own-drawer')
    expect(row, '[non-vacuity] the seed holds an inherited IRA').toBeDefined()
    expect(row!.boxes).toEqual([])
    const built = buildBalancesEdit(d, everyBox(d, 1_000), NEXT_YEAR)
    expect(built.ok && built.draft.startCalendarYear).toBe(2027)
    expect(built.ok && missingRequiredFacts(built.draft).some((m) => m.accountIndex === row!.index), 'and no answer runs until they are in').toBe(true)
  })

  it('a deposit the new age puts over its limit never blocks the balance, on its own account or another, and the drawer names it first', () => {
    // 63 in 2026, depositing that age's limit; at 64 the limit is lower.
    const at63 = contributionCeilingFor('401k', 63)!
    expect(contributionCeilingFor('401k', 64)!, '[non-vacuity] the limit falls at 64').toBeLessThan(at63)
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
    expect(balancesNotes(d)).toContain(copy.balancesNoteLines)
    expect(balancesNotes(working)).not.toContain(copy.balancesNoteLines)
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
