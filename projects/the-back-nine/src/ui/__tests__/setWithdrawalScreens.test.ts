/** Set withdrawals on the screens: the tray's boxes to a lever or the words that hold them, and every page's words for the money a
 *  year moved out of pre-tax. The rows are the app's own steady run of made-up plans. */
import { describe, expect, it } from 'vitest'
import type { SetWithdrawal } from '@shared/model'
import { DEV_SEEDS } from '@ui/devSeeds'
import { copy, slots } from '../copy'
import { solveFactsFor } from '../solveFacts'
import { setWithdrawalSaid, setWithdrawalYearNotes } from '../setWithdrawalWords'
import { settingsRows } from '../screens/settings/settingsView'
import { nextSetForm, setFormOf, setOfForm, setsCommit, type SetForm } from '../screens/retirement/trayView'
import { railOffers } from '../workbench/railChrome'
import { movedBySet } from '../workbench/yearTableChrome'
import type { ScenarioDraft } from '@store/memoryModel'

const PLAN = DEV_SEEDS.retired
const Y = PLAN.startCalendarYear
const roth = (firstYear: number, years: number, amountReal = 20_000): SetWithdrawal => ({ pot: 'roth', amountReal, firstYear, years })
const young: ScenarioDraft = { ...PLAN, people: [{ ...PLAN.people[0], name: 'Alex', currentAge: 58 }, { ...PLAN.people[1], name: 'Sam', currentAge: 70 }] }

describe('the tray', () => {
  const waits = (d: ScenarioDraft, forms: readonly SetForm[], wall = Y) => {
    const out = setsCommit(d, forms, wall)
    return out.kind === 'wait' ? out.words : out.lever
  }
  it('waits, in words, on a blank box, a year gone by, a year before 60 and a shared year; two waits name which one', () => {
    const f = setFormOf(roth(Y, 5))
    expect(waits(PLAN, [{ ...f, amount: undefined }])).toBe(copy.traySetNeedsAmount)
    expect(waits(PLAN, [{ ...f, amount: 0 }])).toBe(copy.traySetNeedsAmount)
    expect(waits(PLAN, [{ ...f, firstYear: undefined }])).toBe(copy.traySetNeedsStart)
    expect(waits(PLAN, [{ ...f, years: 0 }])).toBe(copy.traySetNeedsYears)
    expect(waits(PLAN, [f, { ...f, firstYear: undefined }])).toBe('Set withdrawal 2: Enter the first year.')
    expect(waits(PLAN, [f], Y + 1)).toBe(slots.workbenchRailRothStartPast(Y + 1))
    expect(waits(PLAN, [f, { ...f, firstYear: Y + 4 }])).toBe(slots.traySetShareYear('your Roth accounts', Y + 4))
    expect(waits(young, [{ source: 'pretax:0', amount: 1, firstYear: Y, years: 9 }])).toBe(
      `Before 59½, the law can add a 10% tax, and B9 doesn’t count it. Start in ${Y + 2} or later, when Alex turns 60.`,
    )
  })
  it('makes the lever, none for the plan’s own in any order, and the explicit none; a running one takes a new figure after its first year', () => {
    const [a, b] = [roth(Y, 5), { pot: 'pretax', personIndex: 1, amountReal: 5_000, firstYear: Y, years: 2 } as const]
    expect(waits(PLAN, [setFormOf(a), setFormOf(b)])).toEqual({ kind: 'set-withdrawals', choice: { kind: 'list', list: [a, b] } })
    const held = { ...PLAN, setWithdrawals: [a, b] }
    expect(waits(held, [setFormOf(b), setFormOf(a)])).toBeNull()
    expect(waits(held, [])).toEqual({ kind: 'set-withdrawals', choice: { kind: 'none' } })
    expect(waits(PLAN, [])).toBeNull()
    expect(waits(held, [setFormOf({ ...a, amountReal: 30_000 }), setFormOf(b)], Y + 2)).toMatchObject({ choice: { list: [{ amountReal: 30_000 }, b] } })
  })
  it('a new one opens at the first year free to it, and an offered group is one the household holds', () => {
    const at = (forms: readonly SetForm[]) => nextSetForm(young, forms, [{ value: 'pretax:0' }], Y).firstYear
    expect(at([])).toBe(Y + 2)
    expect(at([{ source: 'pretax:0', amount: 1, firstYear: Y + 2, years: 5 }])).toBe(Y + 7)
    expect(setOfForm({ source: 'pretax:1', amount: 5, firstYear: Y, years: 1 })).toEqual({ pot: 'pretax', personIndex: 1, amountReal: 5, firstYear: Y, years: 1 })
    expect(railOffers({ ...PLAN, enteredAccounts: [] }, undefined).sets).toBeUndefined()
    const kinds = railOffers({ ...PLAN, rothConversion: undefined, enteredAccounts: [{ ...PLAN.enteredAccounts[0]!, kind: '401k', ownerIndex: 1 }] }, undefined).sets!.sources
    expect(kinds).toEqual([{ pot: 'pretax', personIndex: 1 }])
  })
  it('says the figure in one sentence, the years left out and the end at a death', () => {
    const w: SetWithdrawal = { pot: 'pretax', personIndex: 0, amountReal: 20_000, firstYear: Y, years: 5 }
    expect(setWithdrawalSaid(young, w)).toBe(`$20,000 a year from Alex’s pre-tax accounts, from ${Y} to ${Y + 4}`)
    expect(setWithdrawalSaid(young, roth(2030, 1))).toBe('$20,000 from your Roth accounts in 2030')
    expect(setWithdrawalYearNotes(young, w)).toEqual([`B9 draws nothing for it in ${Y} and ${Y + 1}. Alex is not 60 yet then.`, 'It ends if Alex passes.'])
    expect(setWithdrawalYearNotes(PLAN, roth(Y, 5))).toEqual([])
  })
  it('one whose years the plan has moved past says so, and never that it ends at a death', () => {
    const pretax: SetWithdrawal = { pot: 'pretax', personIndex: 0, amountReal: 20_000, firstYear: Y - 2, years: 2 }
    expect(setWithdrawalYearNotes(PLAN, pretax)).toEqual([slots.setWithdrawalPassed(Y)])
    expect(setWithdrawalYearNotes(PLAN, { ...pretax, years: 3 }), 'a year left').toEqual(['It ends if Alex passes.'])
  })
})

describe('the pages', () => {
  it('Settings’ withdrawal order says a set withdrawal comes first, so it never contradicts the order above it', () => {
    const lines = (d: ScenarioDraft) => settingsRows(d, true, { startCalendarYear: Y, yearsSincePlanBuilt: 0 }, null, null).methodology.find((r) => r.seat === 'drawdown')!.lines
    const d: ScenarioDraft = { ...PLAN, drawdownPolicy: 'pre-tax-first' }
    expect(lines(d)).toEqual([copy.leverPolicyPreTaxFirstHelp])
    expect(lines({ ...d, setWithdrawals: [roth(2030, 5)] })).toEqual([copy.leverPolicyPreTaxFirstHelp, 'You set $20,000 a year from your Roth accounts, from 2030 to 2034.', copy.cashFlowsSetNote])
  })
  it('Tax Strategies hears of them on both routes', () => {
    for (const d of [PLAN, DEV_SEEDS.date]) {
      expect(solveFactsFor(d).setHeld).toBe(false)
      expect(solveFactsFor({ ...d, setWithdrawals: [{ pot: 'taxable', amountReal: 5_000, firstYear: d.startCalendarYear + 15, years: 9 }] }).setHeld).toBe(true)
    }
  })
  it('money a set withdrawal moved is never called required', () => {
    expect(movedBySet({ setAboveRequired: 0, rmdToTaxable: 9 })).toBe(false)
    expect(movedBySet({ rmdToTaxable: 9 })).toBe(false)
    expect(movedBySet({ setAboveRequired: 12, rmdToTaxable: 0 }), 'the year spent it all').toBe(false)
    expect(movedBySet({ setAboveRequired: 12, rmdToTaxable: 9 })).toBe(true)
  })
})
