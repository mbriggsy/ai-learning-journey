// @vitest-environment jsdom
// First: the clock is a day in the seeds' own year before any module that reads it loads.
import '@ui/__tests__/pinSeedClock'
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef, useSyncExternalStore } from 'react'
import { unsavedBuffersHeld } from '@intake/unsavedBuffer'
import type { EnteredAccount } from '@shared/model'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { epochDayToCalendarYear } from '@store/staleness'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { currentEpochDay } from '../../../../scenarioFromDraft'
import { planClockAnchor } from '../../../../bandAnnotations'
import { ProfilePages } from '../../ProfilePages'
import { DrawerFor } from '../../drawerHost'
import { profileStore } from '../../__tests__/profileStore'
import { formatEpochDay, moveChecks } from '../balancesFields'

/**
 * The balances drawer on screen (`BalancesDrawer.tsx`), opened from Net Worth in its real host, and the account drawer's
 * note beside a balance that would move the plan. The rule under Save is `balancesFields.test.ts`'s. Every year here is
 * counted from the wall clock the drawers read, so no arm turns on a New Year.
 */
afterEach(cleanup)

const TODAY = currentEpochDay()
const YEAR = epochDayToCalendarYear(TODAY)
/** A day in last year, whatever today is. */
const ENTERED = Date.UTC(YEAR - 1, 10, 5) / 86_400_000

/** The retired seed's one account, and a second beside it. */
const [IRA] = DEV_SEEDS.retired.enteredAccounts
const COUPLE: ScenarioDraft = { ...DEV_SEEDS.retired, enteredAccounts: [IRA!, { ...IRA!, id: 'second', kind: 'roth-ira', ownerIndex: 1, valueToday: 80_000 }] }

/** The seed as a plan whose first year is `year`, every balance entered on `ENTERED`. */
const planOf = (year: number, d: ScenarioDraft = COUPLE): ScenarioDraft => ({
  ...d,
  startCalendarYear: year,
  people: [
    { ...d.people[0], currentAge: year - d.people[0].birthYear! },
    { ...d.people[1]!, currentAge: year - d.people[1]!.birthYear! },
  ],
  enteredAccounts: d.enteredAccounts.map((a) => ({ ...a, balanceAsOf: ENTERED })),
})
const listed: EnteredAccount = {
  id: 'listed',
  ownerIndex: 0,
  kind: 'brokerage',
  basis: 50_000,
  valueToday: 65_000,
  balanceAsOf: ENTERED,
  holdings: [
    { kind: 'fund', ticker: 'VTI', valueToday: 60_000, basis: 45_000 },
    { kind: 'cash', valueToday: 5_000 },
  ],
}

function NetWorthHost({ model, readOnly = false }: { readonly model: MemoryModel; readonly readOnly?: boolean }) {
  const snap = useSyncExternalStore(model.subscribe, model.getSnapshot)
  return (
    <ProfilePages
      screen="profile-net-worth"
      draft={snap.draft}
      model={model}
      readOnly={readOnly}
      headingRef={createRef<HTMLHeadingElement>()}
      agedBalancesYear={undefined}
      answer={snap.answer}
      refiguring={snap.refiguring}
      anchor={planClockAnchor(snap.draft.startCalendarYear, YEAR)}
      answerAnchor={planClockAnchor(snap.draft.startCalendarYear, YEAR)}
      onDrawerOpen={() => {}}
    />
  )
}

function type(field: HTMLElement, text: string) {
  act(() => field.focus())
  fireEvent.change(field, { target: { value: text } })
  act(() => field.blur())
}

/** Open it from Net Worth's button over `d`. */
function openFromNetWorth(d: ScenarioDraft) {
  const store = profileStore(d)
  render(<NetWorthHost model={store.model} />)
  fireEvent.click(screen.getByRole('button', { name: copy.profileNetWorthBalancesCta }))
  const dialog = screen.getByRole('dialog')
  const row = (i: number) => dialog.querySelector<HTMLElement>(`[data-balance-row="${i}"]`)!
  return { ...store, dialog, row, save: (name: string = copy.profileDrawerSave) => fireEvent.click(within(dialog).getByRole('button', { name })) }
}

describe('the rows', () => {
  it('in the plan’s own year: each account’s name, last balance and day, its box blank, and nothing said of a move', () => {
    const d = planOf(YEAR)
    const { dialog, row } = openFromNetWorth(d)
    expect(dialog).toHaveAccessibleName(copy.balancesDrawerTitle)
    expect(within(dialog).getByText(copy.balancesDrawerIntro)).toBeInTheDocument()
    expect(d.enteredAccounts.length, '[non-vacuity] the seed holds accounts').toBeGreaterThan(1)
    d.enteredAccounts.forEach((a, i) => {
      expect(row(i)).toHaveTextContent(slots.balancesRowWas(a.valueToday!.toLocaleString('en-US'), formatEpochDay(ENTERED)))
      expect(within(row(i)).getByLabelText(copy.balancesBoxBalance)).toHaveValue('')
    })
    expect(dialog.querySelector('[data-balances-move]')).toBeNull()
  })

  it('an account still owing its balance says so', () => {
    const d = planOf(YEAR)
    const { valueToday: _owed, balanceAsOf: _day, ...owing } = d.enteredAccounts[0]!
    const { row } = openFromNetWorth({ ...d, enteredAccounts: [owing, ...d.enteredAccounts.slice(1)] })
    expect(row(0)).toHaveTextContent(copy.profileNotAnswered)
  })

  it('an inherited IRA has its box; before a move its row says its yearly figures are asked after it, in the plan’s own year nothing', () => {
    const d = planOf(YEAR, DEV_SEEDS.inherited)
    const at = d.enteredAccounts.findIndex((a) => a.kind === 'inherited-ira')
    expect(at, '[non-vacuity] the seed holds one').toBeGreaterThanOrEqual(0)
    const here = openFromNetWorth(d)
    expect(within(here.row(at)).getByLabelText(copy.balancesBoxBalance)).toHaveValue('')
    expect(here.dialog.querySelector('[data-balance-yearly]')).toBeNull()
    cleanup()
    const behind = planOf(YEAR - 1, DEV_SEEDS.inherited)
    const old: ScenarioDraft = { ...behind, enteredAccounts: behind.enteredAccounts.map((a) => (a.inherited === undefined ? a : { ...a, inherited: { ...a.inherited, askedYear: YEAR - 1 } })) }
    const { dialog, row } = openFromNetWorth(old)
    expect(within(row(at)).getByLabelText(copy.balancesBoxBalance)).toHaveValue('')
    expect(row(at)).toHaveTextContent(copy.balancesYearlyAfterMove)
    expect(dialog.querySelectorAll('[data-balance-yearly]'), 'on those rows alone').toHaveLength(old.enteredAccounts.filter((a) => a.kind === 'inherited-ira').length)
  })

  it('an account held by lines: a box for each with its own last figure; a blank one is owed under its own box once another is filled, and forgiven once none is', () => {
    const d = planOf(YEAR)
    const { model, row, save } = openFromNetWorth({ ...d, enteredAccounts: [listed, ...d.enteredAccounts] })
    const before = model.getSnapshot().draft
    const vti = within(row(0)).getByLabelText('VTI')
    const cash = within(row(0)).getByLabelText(copy.balancesBoxCash)
    expect(vti).toHaveAccessibleDescription(expect.stringContaining('Was $60,000'))
    expect(cash).toHaveAccessibleDescription(expect.stringContaining('Was $5,000'))
    type(vti, '61,000')
    save()
    expect(cash).toHaveAttribute('aria-invalid', 'true')
    expect(cash).toHaveAccessibleDescription(expect.stringContaining(copy.errBalancesEveryLine))
    expect(vti).not.toHaveAttribute('aria-invalid')
    expect(model.getSnapshot().draft).toBe(before)
    type(vti, '')
    expect(cash, 'nothing entered here any more, so nothing owed').not.toHaveAttribute('aria-invalid')
  })
})

describe('Save', () => {
  it('in the plan’s own year: the entered balance lands dated today, the others keep theirs, one recompute, the drawer closes', async () => {
    const d = planOf(YEAR)
    const { model, recompute, row, save } = openFromNetWorth(d)
    type(within(row(0)).getByLabelText(copy.balancesBoxBalance), '512,345')
    save()
    const after = model.getSnapshot().draft
    expect(after.startCalendarYear).toBe(YEAR)
    expect([after.enteredAccounts[0]!.valueToday, after.enteredAccounts[0]!.balanceAsOf]).toEqual([512_345, TODAY])
    expect(after.enteredAccounts.slice(1)).toEqual(d.enteredAccounts.slice(1))
    expect(recompute).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.querySelector('[data-profile-card="account-0"] [data-networth-entered]')).toHaveTextContent(slots.netWorthBalanceEntered(formatEpochDay(TODAY)))
    expect(document.querySelector('[data-profile-card="account-1"] [data-networth-entered]')).toHaveTextContent(slots.netWorthBalanceEntered(formatEpochDay(ENTERED)))
  })

  it('in a later year: the title, Save’s word and the block name the move; every blank box is owed; with each entered, Save moves the plan and closes', async () => {
    const d = planOf(YEAR - 1)
    const { model, dialog, row, save } = openFromNetWorth(d)
    expect(dialog).toHaveAccessibleName(slots.balancesMoveTitle(YEAR))
    const block = dialog.querySelector('[data-balances-move]')!
    for (const line of [slots.balancesMoveIntro(YEAR - 1, YEAR), slots.balancesMoveCheck(YEAR, ['spending']), copy.balancesMoveAsks]) expect(block).toHaveTextContent(line)
    expect(block, 'no saved recommendation, so none is worked out again').not.toHaveTextContent(copy.balancesMoveRecommendation)
    expect(block.querySelector('[data-balances-passed]'), 'no cost has ended').toBeNull()
    expect(within(dialog).queryByText(copy.balancesDrawerIntro), 'a blank box keeps nothing here').toBeNull()
    const before = model.getSnapshot().draft
    const box = (i: number) => within(row(i)).getByLabelText(copy.balancesBoxBalance)
    type(box(0), '500,000')
    save(slots.balancesMoveSave(YEAR))
    expect(model.getSnapshot().draft, 'one balance never moves the plan').toBe(before)
    expect(box(0)).not.toHaveAttribute('aria-invalid')
    for (let i = 1; i < d.enteredAccounts.length; i += 1) expect(box(i)).toHaveAccessibleDescription(expect.stringContaining(copy.errBalancesEveryBalance))
    // The same figure entered again is an entry: he looked.
    d.enteredAccounts.forEach((a, i) => type(box(i), String(a.valueToday)))
    save(slots.balancesMoveSave(YEAR))
    const after = model.getSnapshot().draft
    expect(after.startCalendarYear).toBe(YEAR)
    expect(after.people.map((p) => p.currentAge)).toEqual(d.people.map((p) => p.currentAge! + 1))
    expect(after.enteredAccounts.map((a) => [a.valueToday, a.balanceAsOf])).toEqual(d.enteredAccounts.map((a) => [a.valueToday, TODAY]))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('names the costs that have ended, as the Expenses page names them', () => {
    const d: ScenarioDraft = {
      ...planOf(YEAR - 1),
      budget: [
        { id: 'roof', category: 'housing', label: 'New roof', annualAmountReal: 20_000, tier: 'essentials', startYear: 0, endYear: 0 },
        { id: 'trip', category: 'travel', label: '', annualAmountReal: 9_000, tier: 'discretionary', startYear: 0, endYear: 0 },
        { id: 'food', category: 'food', label: 'Groceries', annualAmountReal: 12_000, tier: 'essentials', startYear: 0 },
      ],
    }
    expect(d.people.every((p) => p.workStatus === 'retired'), '[test setup] their lines count from the first year').toBe(true)
    const { dialog } = openFromNetWorth(d)
    expect(dialog.querySelector('[data-balances-passed]')).toHaveTextContent(slots.balancesMovePassed(['New roof', copy.budgetCatTravel], YEAR))
  })

  it('names, before the move, what the new year asks him to check, and in any year what a new balance does not bring', () => {
    const d = planOf(YEAR - 1)
    // Someone still under 65 after the move, on a marketplace price he entered himself.
    const young: ScenarioDraft = {
      ...d,
      people: [{ ...d.people[0], birthYear: YEAR - 60, currentAge: 59 }, d.people[1]!],
      health: { ...d.health, enrolledPremiumMonthlyToday: 900, slcspMonthlyToday: 950 },
      enteredAccounts: [listed, ...d.enteredAccounts],
    }
    const checks = moveChecks(young, YEAR)
    expect(checks, '[non-vacuity] the prices are named').toContain(slots.balancesMoveCheckPrices(YEAR - 1, YEAR))
    const { dialog } = openFromNetWorth(young)
    expect([...dialog.querySelectorAll('[data-balances-check]')].map((p) => p.textContent)).toEqual(checks)
    const notes = dialog.querySelector('[data-balances-notes]')
    expect(notes).toHaveTextContent(copy.balancesNoteBasis)
    expect(notes).toHaveTextContent(copy.balancesNoteLines)
  })

  it('never past a box holding text it could not read', () => {
    const { model, row, save } = openFromNetWorth(planOf(YEAR - 1))
    const before = model.getSnapshot().draft
    type(within(row(0)).getByLabelText(copy.balancesBoxBalance), 'about 5')
    save(slots.balancesMoveSave(YEAR))
    expect(model.getSnapshot().draft).toBe(before)
    expect(within(row(0)).getByText(copy.profileInvalidMoney)).toBeInTheDocument()
  })
})

describe('the frame’s laws', () => {
  it('a typed balance holds the leave guard, and Escape asks before it drops it', () => {
    const { dialog, row } = openFromNetWorth(planOf(YEAR))
    expect(unsavedBuffersHeld()).toBe(0)
    type(within(row(0)).getByLabelText(copy.balancesBoxBalance), '1,000')
    expect(unsavedBuffersHeld()).toBeGreaterThan(0)
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(within(dialog).getByText(copy.profileUnsavedAsk)).toBeInTheDocument()
  })

  it('a read-only tab: no button on Net Worth, no Save in the drawer, and no word of a move it can’t make', () => {
    const { model } = profileStore(planOf(YEAR - 1))
    render(<NetWorthHost model={model} readOnly />)
    expect(screen.queryByRole('button', { name: copy.profileNetWorthBalancesCta })).toBeNull()
    cleanup()
    render(<DrawerFor target={{ kind: 'balances' }} model={model} open readOnly onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = screen.getByRole('dialog', { name: copy.balancesDrawerTitle })
    expect(within(dialog).queryByRole('button', { name: copy.profileDrawerSave })).toBeNull()
    expect(within(dialog).queryByRole('button', { name: slots.balancesMoveSave(YEAR) })).toBeNull()
    expect(dialog.querySelector('[data-balances-move]')).toBeNull()
  })

  it('pay and deposits are named only where someone works', () => {
    const first = (d: ScenarioDraft) => {
      const { dialog } = openFromNetWorth(planOf(YEAR - 1, d))
      const words = dialog.querySelector('[data-balances-move]')!.textContent!
      cleanup()
      return words
    }
    expect(first(DEV_SEEDS.date)).toContain(`Check your pay, spending and deposits for ${YEAR}.`)
    expect(first(COUPLE)).toContain(`Check your spending for ${YEAR}.`)
  })

  it('no accounts on a plan behind the calendar: Net Worth shows the button, and Save moves the plan with nothing to enter', async () => {
    const { model, dialog, save } = openFromNetWorth({ ...planOf(YEAR - 1), enteredAccounts: [] })
    expect(within(dialog).getByText(copy.balancesNoAccountsMove)).toBeInTheDocument()
    expect(within(dialog).queryByText(copy.balancesNoAccounts), 'an account added before the move is refused').toBeNull()
    save(slots.balancesMoveSave(YEAR))
    expect(model.getSnapshot().draft.startCalendarYear).toBe(YEAR)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByRole('button', { name: copy.profileNetWorthBalancesCta }), 'in its own year, nothing to enter').toBeNull()
  })

  it('no accounts: no button on Net Worth, and the drawer says where to add one', () => {
    const { model } = profileStore({ ...planOf(YEAR), enteredAccounts: [] })
    render(<NetWorthHost model={model} />)
    expect(screen.queryByRole('button', { name: copy.profileNetWorthBalancesCta })).toBeNull()
    cleanup()
    render(<DrawerFor target={{ kind: 'balances' }} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(screen.getByText(copy.balancesNoAccounts)).toBeInTheDocument()
  })
})

describe('an account’s own drawer', () => {
  const open = (d: ScenarioDraft, facet: 'holdings' | 'saving', { readOnly = false, saved = true } = {}) => {
    const { model } = profileStore(d)
    render(
      <DrawerFor
        target={{ kind: 'account', index: 0, facet }}
        model={model}
        open
        readOnly={readOnly}
        onClose={() => {}}
        onClosed={() => {}}
        finalFocus={() => null}
        {...(saved ? { balancesYear: { year: YEAR - 1, enteredNow: false } } : {})}
      />,
    )
    return { model, dialog: screen.getByRole('dialog') }
  }
  const note = slots.accountBalanceNeedsMove(YEAR - 1)

  it('on a saved plan behind the calendar, the balance says where to go; nowhere else', () => {
    const { dialog } = open(planOf(YEAR - 1), 'holdings')
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveAccessibleDescription(note)
    cleanup()
    const lines = planOf(YEAR - 1)
    open({ ...lines, enteredAccounts: [listed, ...lines.enteredAccounts] }, 'holdings')
    expect(screen.getAllByText(note), 'once, by its lines').toHaveLength(1)
    cleanup()
    for (const [why, d, facet, how] of [
      ['the plan’s own year', planOf(YEAR), 'holdings', {}],
      ['Savings asks no balance', planOf(YEAR - 1), 'saving', {}],
      ['a read-only tab', planOf(YEAR - 1), 'holdings', { readOnly: true }],
      ['a setup never saved', planOf(YEAR - 1), 'holdings', { saved: false }],
    ] as const) {
      open(d, facet, how)
      expect(screen.queryByText(note), why).toBeNull()
      cleanup()
    }
  })

  it('there a new balance is refused under its box and the plan stays; a deposit-free edit such as the name still saves', () => {
    const { model, dialog } = open(planOf(YEAR - 1), 'holdings')
    const before = model.getSnapshot().draft
    type(within(dialog).getByLabelText(copy.accountValueLabel), '432,100')
    const save = () => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
    save()
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveAttribute('aria-invalid', 'true')
    expect(within(dialog).getAllByText(note), 'said once: the refusal stands in for the note').toHaveLength(1)
    expect(model.getSnapshot().draft).toBe(before)
    type(within(dialog).getByLabelText(copy.accountValueLabel), String(before.enteredAccounts[0]!.valueToday))
    type(within(dialog).getByLabelText(copy.accountNameLabel), 'Old job')
    save()
    const after = model.getSnapshot().draft
    expect([after.startCalendarYear, after.enteredAccounts[0]!.name, after.enteredAccounts[0]!.balanceAsOf]).toEqual([YEAR - 1, 'Old job', ENTERED])
  })

  it('an account held by its lines says it once too after a refused Save, and again as the note once he edits', () => {
    const plan = planOf(YEAR - 1)
    const { dialog } = open({ ...plan, enteredAccounts: [listed, ...plan.enteredAccounts] }, 'holdings')
    const moves = () => dialog.querySelector('[data-profile-balance-moves]')
    expect(moves()).toHaveTextContent(note)
    const cash = within(dialog).getByLabelText(copy.holdingCashLabel)
    type(cash, '6,000')
    fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
    expect(moves()).toBeNull()
    expect(within(dialog).getAllByText(note)).toHaveLength(1)
    type(cash, '5,000')
    expect(moves(), 'the refusal is answered, so the note is back').toHaveTextContent(note)
  })
})
