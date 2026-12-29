// @vitest-environment jsdom
// First: the clock is a day in the seeds' own year before any module that reads it loads.
import { pinDay, pinSeedDay } from '@ui/__tests__/pinSeedClock'
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { annualAdditions415c2026, catchUpForAge, contributionLimitsFor, employerPlan2026, ira2026 } from '@engine/constants/contributions'
import { blendOf, buildDateInput, missingRequiredFacts } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import { annualAdditionsCeilingFor, contributionCeilingFor } from '@intake/sanity'
import { unsavedBuffersHeld } from '@intake/unsavedBuffer'
import type { AccountKind, EnteredAccount, WhatIfLeverV6 } from '@shared/model'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS, GATE_DAY, RETURN_DAY } from '../../../../devSeeds'
import { movedToYear } from '../../../../planMove'
import { copy, slots } from '../../../../copy'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import type { DrawerTarget } from '../../profileView'
import { yieldTableBonds, yieldTableCash, yieldTableStocks } from '@engine/constants'
import { encodeScenario, decodeScenario } from '@shared/scenarioCodec'
import { draftFromScenario } from '../../../../draftFromScenario'
import { currentEpochDay, scenarioFromDraft } from '../../../../scenarioFromDraft'
import { accountBalanceOf, accountFormFromDraft, accountYieldSentence, buildAccountEdit, deleteAccount, ownAccountField, readYieldForm, starterBlank, YIELD_BOXES, yieldBoxLabel, type AccountDrawerForm } from '../accountFields'
import { buildAccountSave } from '../balancesFields'
import { saveEdit } from '../drawerSave'
import { epochDayToCalendarYear } from '@store/staleness'
import { accountKindWords, isBankAccount, kindLabel } from '@intake/accountKinds'
import { enteredAccountName } from '../../../../workbench/tableRun'

/** The day an account's balance was entered, some weeks before the pinned day. */
const ENTERED = GATE_DAY - 40

/** January 2, 2027, as an epoch day. */
const NEW_YEAR_2027 = Date.UTC(2027, 0, 2) / 86_400_000

/** A label as the testing library's matcher reads the page: a no-break space is a space. */
const plain = (s: string): string => s.replace(/\u00a0/g, ' ')

/**
 * The account's honesty laws, on the code that carries them since Act 6 · RC14 deleted the walk's account entry
 * (`AccountEntry.tsx`, `AllocationEntry.tsx`): the Profile account drawer (`AccountDrawer.tsx`) over its pure half
 * (`accountFields.ts`), which runs the walk's one decision tree (`buildAccount`, `src/intake/accountForm.ts`) and the
 * one leg rule (`classifyLegs`, `src/intake/allocation.ts`), its Save through `drawerSave.ts`.
 *
 * What it guards: a typed split that is not 100% never commits (and never a stale blend under a screen showing another);
 * a blank mix commits no blend and the missing-fact gate names it; a leg typed "60%" is the number shown, and a leg that
 * is not a plain 0–100 number is refused in its own words; a missing kind or balance is named; a field the kind or the
 * owner makes inapplicable never reaches the plan; an HSA's employer money shares the one family ceiling; the C1
 * ceilings fire one dollar over and pass at the boundary, quoting the limit; a brokerage deposit is uncapped; a new
 * account is minted a fresh id and an edit keeps its own. The leg rule's own grammar is `allocation.test.ts`'s; the
 * cross-account backstops are `sanity.test.ts`'s and `drawerSave.test.ts`'s.
 */
afterEach(cleanup)

const date = DEV_SEEDS.date // Alex 58 working (a 401(k) with a match), Sam 60 retired

/** Alex at 61 (the 60–63 super catch-up band), still working, with no accounts yet: every ceiling is this one account's. */
const at61: ScenarioDraft = {
  ...date,
  people: [{ ...date.people[0], currentAge: 61, birthYear: 1965 }, date.people[1]!],
  enteredAccounts: [],
}

/** One committed Roth IRA holding 60/30/10, for the edit arms. */
const withRoth: ScenarioDraft = {
  ...at61,
  enteredAccounts: [{ id: 'acct-kept', ownerIndex: 0, kind: 'roth-ira', valueToday: 100_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 } }],
}

/** A new account of `kind` for Alex, its form edited by `over`, built (not saved). */
function buildNew(d: ScenarioDraft, kind: AccountKind | undefined, over: Partial<AccountDrawerForm>) {
  const seed = accountFormFromDraft(d, { kind: kind ?? 'brokerage', ownerIndex: 0 })
  return buildAccountEdit(d, 'new', seed, { ...seed, kind, ...over })
}

/** The account a build added (or put back at `index`). */
function builtAccount(res: ReturnType<typeof buildAccountEdit>, index = -1): EnteredAccount {
  if (!res.ok) throw new Error(`[test setup] refused: ${JSON.stringify(res.fields)}`)
  return res.draft.enteredAccounts.at(index)!
}

/** A new account of `kind` for Alex through the whole Save (the entry form's tree, then every walk rule). */
function saveNew(model: MemoryModel, kind: AccountKind, over: Partial<AccountDrawerForm>) {
  const before = model.getSnapshot().draft
  const seed = accountFormFromDraft(before, { kind, ownerIndex: 0 })
  return saveEdit(model, (d) => buildAccountEdit(d, 'new', seed, { ...seed, ...over }), ownAccountField(before.enteredAccounts.length))
}

describe('the kind and the owner decide which facts an account can carry', () => {
  const every = { valueToday: 100_000, basis: 60_000, annualContribution: 5_000, employerMatchAnnual: 3_000, hsaEmployerAnnual: 1_000 }

  it('a cost basis only on a brokerage account; a match only on an employer plan; employer money only on an HSA', () => {
    expect(builtAccount(buildNew(at61, 'brokerage', every))).toMatchObject({ basis: 60_000 })
    expect(builtAccount(buildNew(at61, 'brokerage', every))).not.toHaveProperty('employerMatchAnnual')
    const plan = builtAccount(buildNew(at61, '401k', every))
    expect(plan).toMatchObject({ employerMatchAnnual: 3_000, annualContribution: 5_000 })
    expect(plan).not.toHaveProperty('basis')
    expect(plan).not.toHaveProperty('hsaEmployerAnnual')
    const hsa = builtAccount(buildNew(at61, 'hsa', every))
    expect(hsa).toMatchObject({ hsaEmployerAnnual: 1_000, annualContribution: 5_000 })
    expect(hsa).not.toHaveProperty('employerMatchAnnual')
  })

  it('a retired owner’s account carries no deposit and no match, whatever the form held (the inapplicable class)', () => {
    const seed = accountFormFromDraft(at61, { kind: '401k', ownerIndex: 1 })
    const res = buildAccountEdit(at61, 'new', seed, { ...seed, ...every })
    const account = builtAccount(res)
    expect(account.ownerIndex).toBe(1)
    expect(account).not.toHaveProperty('annualContribution')
    expect(account).not.toHaveProperty('employerMatchAnnual')
  })

  it('the drawer asks only what the kind and the owner can carry', () => {
    const open = (target: DrawerTarget) => {
      cleanup()
      renderDrawer(target, at61)
      return screen.getByRole('dialog')
    }
    let d = open({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 })
    expect(within(d).getByLabelText(copy.accountBasisLabel)).toBeInTheDocument()
    expect(within(d).queryByLabelText(copy.accountMatchLabel)).toBeNull()
    expect(within(d).queryByLabelText(copy.accountHsaEmployerLabel)).toBeNull()
    expect(within(d).getByLabelText(copy.accountContributionLabel)).toBeInTheDocument()
    d = open({ kind: 'new-account', accountKind: '401k', ownerIndex: 0 })
    expect(within(d).queryByLabelText(copy.accountBasisLabel)).toBeNull()
    expect(within(d).getByLabelText(copy.accountMatchLabel)).toBeInTheDocument()
    expect(within(d).queryByLabelText(copy.accountHsaEmployerLabel)).toBeNull()
    d = open({ kind: 'new-account', accountKind: 'hsa', ownerIndex: 0 })
    expect(within(d).queryByLabelText(copy.accountMatchLabel)).toBeNull()
    expect(within(d).getByLabelText(copy.accountHsaEmployerLabel)).toBeInTheDocument()
    d = open({ kind: 'new-account', accountKind: '401k', ownerIndex: 1 })
    expect(within(d).queryByLabelText(copy.accountContributionLabel)).toBeNull()
    expect(within(d).queryByLabelText(copy.accountMatchLabel)).toBeNull()
    expect(within(d).getByText(copy.profileDepositsRetired)).toBeInTheDocument()
  })

  // Milestone 3's review, X9: "stopped working" only for a person marked retired.
  it('an owner whose work status is blank: no deposit box, and a line saying it is still needed on Family, never "stopped working"', () => {
    const { workStatus: _w, ...sam } = at61.people[1]!
    renderDrawer({ kind: 'new-account', accountKind: '401k', ownerIndex: 1 }, { ...at61, people: [at61.people[0], sam] })
    const d = screen.getByRole('dialog')
    expect(within(d).queryByLabelText(copy.accountContributionLabel)).toBeNull()
    expect(within(d).getByText(copy.profileDepositsWorkUnanswered)).toBeInTheDocument()
    expect(within(d).queryByText(copy.profileDepositsRetired)).toBeNull()
  })

  // Milestone 3's review, A7: a new account's title follows the kind picked in the drawer.
  it('a new account’s title names the kind picked in the drawer', async () => {
    renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, at61)
    expect(screen.getByRole('dialog', { name: slots.profileNewAccountTitle(copy.kindBrokerage) })).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindRothIra }))
    expect(screen.getByRole('dialog', { name: slots.profileNewAccountTitle(copy.kindRothIra) })).toBeInTheDocument()
  })
})

// Milestone 3's review, B4: every leg of an unknown fund's mix cleared lets the household's mix go, as a blank hand mix does.
describe('an unknown fund’s mix cleared', () => {
  it('drops the household’s classification for that fund, never keeping the old mix under blank boxes', () => {
    const blend = { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 } as const
    const held: ScenarioDraft = {
      ...at61,
      enteredAccounts: [{ id: 'acct-fund', ownerIndex: 0, kind: 'roth-ira', valueToday: 100_000, ticker: 'ZZZQX' }],
      tickerClassifications: { ...at61.tickerClassifications, ZZZQX: blend },
    }
    const seed = accountFormFromDraft(held, { index: 0 })
    expect(seed.mixHow, '[test setup] the fund face').toBe('fund')
    const res = buildAccountEdit(held, 0, seed, { ...seed, tickerLegs: { stock: '', bond: '', cash: '' } })
    expect(res.ok && res.draft.tickerClassifications.ZZZQX).toBeUndefined()
    expect(res.ok && res.draft.enteredAccounts[0]!.ticker).toBe('ZZZQX')
  })

  // Milestone 3's review, round 3: the mix is shared by every account holding the fund, and a ticker typed in another
  // account's drawer left its boxes blank, so Save read them as cleared and deleted the first account's mix too.
  it('a second account typing a fund the plan holds a mix for shows that mix in its boxes, and Save keeps it for both', async () => {
    const blend = { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 } as const
    const held: ScenarioDraft = {
      ...at61,
      enteredAccounts: [{ id: 'acct-fund', ownerIndex: 0, kind: 'roth-ira', valueToday: 100_000, ticker: 'ZZZQX' }],
      tickerClassifications: { ...at61.tickerClassifications, ZZZQX: blend },
    }
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, held)
    type(within(dialog).getByLabelText(copy.accountValueLabel), '50,000')
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileMixHow }))
    await user.click(await screen.findByRole('option', { name: copy.profileMixByTicker }))
    type(within(dialog).getByLabelText(copy.profileTickerLabel), 'zzzqx')
    expect(within(dialog).getByLabelText(copy.classifierStockPct)).toHaveValue('60')
    expect(within(dialog).getByLabelText(copy.classifierBondPct)).toHaveValue('30')
    expect(within(dialog).getByLabelText(copy.classifierCashPct)).toHaveValue('10')
    act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave })))
    const after = model.getSnapshot().draft
    expect(after.enteredAccounts.map((a) => a.ticker)).toEqual(['ZZZQX', 'ZZZQX'])
    expect(after.tickerClassifications.ZZZQX).toEqual(blend)
  })
})

describe('what an account holds, line by line (his sit-down, notes 2, 4 and 6)', () => {
  const pickMix = async (dialog: HTMLElement, how: string) => {
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileMixHow }))
    await user.click(await screen.findByRole('option', { name: how }))
  }
  const line = (dialog: HTMLElement, n: number) => within(within(dialog).getByRole('group', { name: slots.holdingLine(n) }))
  const press = (dialog: HTMLElement, name: string) => act(() => fireEvent.click(within(dialog).getByRole('button', { name })))

  it('three lines and cash save as typed, under the name given; with a list no box asks the balance: it is the lines’ sum, said beside the figure it replaces', async () => {
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, at61)
    type(within(dialog).getByLabelText(copy.accountNameLabel), '  Joint brokerage ')
    type(within(dialog).getByLabelText(copy.accountValueLabel), '100,000')
    await pickMix(dialog, copy.profileMixByLines)
    expect(within(dialog).getAllByLabelText(copy.accountValueLabel), 'the lines say the balance: the one box left is the first line’s own').toEqual([line(dialog, 1).getByLabelText(copy.holdingDollarsLabel)])
    type(line(dialog, 1).getByLabelText(copy.profileTickerLabel), 'vti')
    expect(dialog, 'no dollars yet: no sum').not.toHaveTextContent('Total so far')
    type(line(dialog, 1).getByLabelText(copy.holdingDollarsLabel), '60,000')
    press(dialog, copy.holdingAdd)
    expect(line(dialog, 2).getByLabelText(copy.profileTickerLabel), 'a line just added takes the cursor').toHaveFocus()
    type(line(dialog, 2).getByLabelText(copy.profileTickerLabel), 'zzzqx')
    expect(dialog, 'a line owing its dollars: a part sum is never called the balance').toHaveTextContent('Total so far: $60,000.')
    type(line(dialog, 2).getByLabelText(copy.holdingDollarsLabel), '20,000')
    // A ticker B9 doesn't know is asked what it is; a single stock needs nothing more.
    const user = userEvent.setup()
    await user.click(line(dialog, 2).getByRole('combobox', { name: slots.tickerWhat('ZZZQX') }))
    await user.click(await screen.findByRole('option', { name: copy.tickerWhatStock }))
    expect(line(dialog, 2).getByText(copy.tickerStockNote)).toBeInTheDocument()
    expect(line(dialog, 2).queryByLabelText(copy.classifierStockPct)).toBeNull()
    type(within(dialog).getByLabelText(copy.holdingCashLabel), '5,000')
    expect(dialog).toHaveTextContent('Total: $85,000. B9 uses it as the account’s balance, so check it against your statement. It replaces the $100,000 you had before.')
    press(dialog, copy.profileDrawerSave)
    const after = model.getSnapshot().draft
    expect(after.enteredAccounts).toHaveLength(1)
    const { id: _id, ...saved } = after.enteredAccounts[0]!
    expect(saved).toEqual({
      name: 'Joint brokerage',
      ownerIndex: 0,
      kind: 'brokerage',
      valueToday: 85_000,
      balanceAsOf: currentEpochDay(),
      holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 60_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 20_000 }, { kind: 'cash', valueToday: 5_000 }],
    })
    expect(after.tickerClassifications.ZZZQX).toEqual({ kind: 'simple', choice: 'stocks' })
  })

  // Note 8: on a brokerage account each fund or stock has its own cost basis, and the account's is their sum plus the cash.
  const joint = (over: Partial<EnteredAccount> = {}): ScenarioDraft => ({
    ...at61,
    enteredAccounts: [
      {
        id: 'acct-joint', ownerIndex: 0, kind: 'brokerage', valueToday: 100_000,
        holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 70_000 }, { kind: 'fund', ticker: 'BND', valueToday: 20_000 }, { kind: 'cash', valueToday: 10_000 }],
        ...over,
      },
    ],
  })
  const owesBasis = (d: ScenarioDraft): boolean => missingRequiredFacts(d).some((f) => f.labelKey === 'accountBasisLabel')

  it('each line’s own cost basis: the typed total counts until every line has one, then their sum plus the cash replaces it, and the drawer says each before Save', () => {
    const { model, dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, joint({ basis: 55_000 }))
    expect(within(dialog).getAllByLabelText(copy.accountBasisLabel), 'one box a line, and none for the whole account').toHaveLength(2)
    expect(dialog).toHaveTextContent('B9 uses the $55,000 you entered for the whole account until every fund and stock has its own cost basis.')
    type(line(dialog, 1).getByLabelText(copy.accountBasisLabel), '42,000')
    expect(dialog, 'one of two: the typed total still counts').toHaveTextContent('B9 uses the $55,000 you entered')
    type(line(dialog, 2).getByLabelText(copy.accountBasisLabel), '21,500')
    expect(dialog).toHaveTextContent('Total cost basis: $73,500, cash included. It replaces the $55,000 you entered for the whole account.')
    press(dialog, copy.profileDrawerSave)
    const saved = model.getSnapshot().draft
    expect(saved.enteredAccounts[0]).toEqual({
      ...joint().enteredAccounts[0],
      basis: 73_500,
      holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 70_000, basis: 42_000 }, { kind: 'fund', ticker: 'BND', valueToday: 20_000, basis: 21_500 }, { kind: 'cash', valueToday: 10_000 }],
    })
    expect(owesBasis(saved)).toBe(false)
  })

  it('a part sum is never the whole: with no total typed, one line’s basis saves and the account still owes its own; a line cleared later owes again, never the old sum', () => {
    const owing = joint()
    const seed = accountFormFromDraft(owing, { index: 0 })
    const part = buildAccountEdit(owing, 0, seed, { ...seed, lines: seed.lines.map((l, i) => (i === 0 ? { ...l, basis: 42_000 } : l)) })
    expect(builtAccount(part, 0)).not.toHaveProperty('basis')
    expect(builtAccount(part, 0).holdings?.[0]).toMatchObject({ basis: 42_000 })
    expect(part.ok && owesBasis(part.draft)).toBe(true)
    const { dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, owing)
    expect(dialog).toHaveTextContent('Not answered yet: the cost basis for VTI and BND.')
    // A typed $0 is a figure, never a blank.
    const whole = buildAccountEdit(owing, 0, seed, { ...seed, lines: seed.lines.map((l, i) => ({ ...l, basis: i === 0 ? 42_000 : 0 })) })
    expect(builtAccount(whole, 0).basis).toBe(52_000)
    if (!whole.ok) return
    const again = accountFormFromDraft(whole.draft, { index: 0 })
    expect(again.basis, 'no typed total where the lines give it').toBeUndefined()
    expect(buildAccountEdit(whole.draft, 0, again, again), 'opened and saved as it was: nothing written').toEqual({ ok: true, draft: whole.draft })
    const cleared = buildAccountEdit(whole.draft, 0, again, { ...again, lines: again.lines.map((l, i) => (i === 0 ? { ...l, basis: undefined } : l)) })
    expect(builtAccount(cleared, 0)).not.toHaveProperty('basis')
  })

  it('a line with only a cost basis typed is refused by name, never dropped; on a kind that asks none, a basis left behind is neither saved nor refused', () => {
    const d = joint({ basis: 55_000 })
    const seed = accountFormFromDraft(d, { index: 0 })
    const stray = { ...seed.lines[0]!, key: '9', ticker: '', valueToday: undefined, basis: 7_000 }
    expect(buildAccountEdit(d, 0, seed, { ...seed, lines: [...seed.lines, stray] })).toEqual({ ok: false, fields: { holdings: slots.errHoldingTicker(3) } })
    const moved = builtAccount(buildAccountEdit(d, 0, seed, { ...seed, kind: 'roth-ira', lines: [...seed.lines.map((l) => ({ ...l, basis: 1_000 })), stray] }), 0)
    expect(moved).not.toHaveProperty('basis')
    expect(moved.holdings).toEqual(joint().enteredAccounts[0]!.holdings)
  })

  it('cash alone: its cost basis is its dollars, so one saved before this still owing a basis gets it on Save', () => {
    const cashOnly = joint({ holdings: [{ kind: 'cash', valueToday: 100_000 }] })
    expect(owesBasis(cashOnly), '[test setup] it owes one').toBe(true)
    const seed = accountFormFromDraft(cashOnly, { index: 0 })
    const res = buildAccountEdit(cashOnly, 0, seed, seed)
    expect(builtAccount(res, 0).basis).toBe(100_000)
  })

  it('a bank account (note 13): named, no ticker line, and the cash alone is its balance and its cost basis; opened again it asks no more', () => {
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0, bank: true }, at61)
    expect(dialog).toHaveTextContent('New account: Bank account')
    expect(within(dialog).getByLabelText(copy.accountNameLabel)).toHaveValue('Bank account')
    expect(within(dialog).queryByLabelText(copy.profileTickerLabel)).toBeNull()
    // Note 25: one box, "Balance today", and no mix to choose.
    expect(within(dialog).getByRole('combobox', { name: copy.profileKindLabel })).toHaveTextContent(copy.bankAccountAdd)
    expect(within(dialog).queryByRole('combobox', { name: copy.profileMixHow })).toBeNull()
    expect(within(dialog).queryByLabelText(copy.holdingCashLabel)).toBeNull()
    type(within(dialog).getByLabelText(copy.accountValueLabel), '12,000')
    expect(dialog, 'one figure adds nothing up').not.toHaveTextContent('add up to')
    press(dialog, copy.profileDrawerSave)
    const after = model.getSnapshot().draft
    const { id: _id, ...saved } = after.enteredAccounts[0]!
    expect(saved).toEqual({ name: 'Bank account', ownerIndex: 0, kind: 'brokerage', valueToday: 12_000, balanceAsOf: currentEpochDay(), basis: 12_000, holdings: [{ kind: 'cash', valueToday: 12_000 }] })
    expect(owesBasis(after)).toBe(false)
    const again = accountFormFromDraft(after, { index: 0 })
    expect(again.lines).toEqual([])
    expect(buildAccountEdit(after, 0, again, again)).toEqual({ ok: true, draft: after })
  })

  // His sit-down's note 25: "I picked bank account, but there isn't a savings/checking kind of account for me to select".
  it('a bank account saved before note 25 (brokerage, cash only) reopens as Bank account; a blank balance is refused on its box', () => {
    const cashOnly = joint({ name: 'Checking', holdings: [{ kind: 'cash', valueToday: 9_000 }] })
    const { dialog, model } = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, cashOnly)
    expect(within(dialog).getByRole('combobox', { name: copy.profileKindLabel })).toHaveTextContent(copy.bankAccountAdd)
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveValue('9,000')
    expect(within(dialog).queryByRole('combobox', { name: copy.profileMixHow })).toBeNull()
    type(within(dialog).getByLabelText(copy.accountValueLabel), '')
    press(dialog, copy.profileDrawerSave)
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveAttribute('aria-invalid', 'true')
    expect(model.getSnapshot().draft.enteredAccounts[0]!.holdings).toEqual([{ kind: 'cash', valueToday: 9_000 }])
  })

  it('Bank account in the Kind menu: picked, the mix goes and the balance carries; left for Brokerage, the mix comes back with the balance in its box', async () => {
    const { dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, at61)
    const user = userEvent.setup()
    expect(within(dialog).getByRole('combobox', { name: copy.profileMixHow })).toBeInTheDocument()
    type(within(dialog).getByLabelText(copy.accountValueLabel), '4,000')
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.bankAccountAdd }))
    expect(dialog).toHaveTextContent('New account: Bank account')
    expect(within(dialog).queryByRole('combobox', { name: copy.profileMixHow })).toBeNull()
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveValue('4,000')
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindBrokerage }))
    expect(within(dialog).getByRole('combobox', { name: copy.profileMixHow })).toBeInTheDocument()
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveValue('4,000')
  })

  it('a bank account says so on its Savings card, its Net Worth row and its default name', () => {
    const cashOnly = joint({ holdings: [{ kind: 'cash', valueToday: 9_000 }] })
    expect(isBankAccount(cashOnly.enteredAccounts[0]!)).toBe(true)
    expect(accountKindWords(cashOnly.enteredAccounts[0]!)).toBe(copy.bankAccountName)
    expect(enteredAccountName(cashOnly, cashOnly.enteredAccounts[0]!)).toMatch(/Bank account$/)
    expect(isBankAccount({ kind: 'brokerage', holdings: [{ kind: 'cash' }, { kind: 'fund' }] })).toBe(false)
    expect(isBankAccount({ kind: 'roth-ira', holdings: [{ kind: 'cash' }] })).toBe(false)
  })

  it('switching how the mix is entered keeps the cost basis: one ticker’s total stays the typed total over its line, and leaving the list puts the lines’ sum back in the account’s own box', async () => {
    const one: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-joint', ownerIndex: 0, kind: 'brokerage', valueToday: 100_000, basis: 55_000, ticker: 'VTI' }] }
    const first = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, one)
    await pickMix(first.dialog, copy.profileMixByLines)
    expect(line(first.dialog, 1).getByLabelText(copy.accountBasisLabel)).toHaveValue('')
    expect(first.dialog).toHaveTextContent('B9 uses the $55,000 you entered')
    cleanup()
    const listedJoint = joint({ basis: 73_500, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 90_000, basis: 63_500 }, { kind: 'cash', valueToday: 10_000 }] })
    const { dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, listedJoint)
    type(line(dialog, 1).getByLabelText(copy.holdingDollarsLabel), '95,000')
    await pickMix(dialog, copy.profileMixByHand)
    expect(within(dialog).getByLabelText(copy.accountBasisLabel)).toHaveValue('73,500')
    expect(within(dialog).getByLabelText(copy.accountValueLabel), 'the lines’ sum, never the balance saved before them').toHaveValue('105,000')
  })

  it('a list in place of a mix by hand, the total unchanged, enters no balance: it keeps its date, and a saved plan behind the calendar takes it; another total is refused there', () => {
    const d: ScenarioDraft = {
      ...at61,
      enteredAccounts: [{ id: 'acct-hand', ownerIndex: 0, kind: 'traditional-ira', valueToday: 100_000, balanceAsOf: ENTERED, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 } }],
    }
    const seed = accountFormFromDraft(d, { index: 0 })
    const asList = (dollars: number): AccountDrawerForm => ({ ...seed, mixHow: 'lines', lines: [{ ...seed.lines[0]!, ticker: 'VTI', valueToday: dollars }] })
    expect(d.startCalendarYear, '[test setup] the return day is past the plan’s first year').toBeLessThan(epochDayToCalendarYear(RETURN_DAY))
    const same = buildAccountSave(d, 0, seed, asList(100_000), RETURN_DAY, { saved: true })
    expect(same.ok, JSON.stringify(same)).toBe(true)
    if (!same.ok) return
    expect(same.draft.enteredAccounts[0]).toMatchObject({ valueToday: 100_000, balanceAsOf: ENTERED, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 100_000 }] })
    expect([same.draft.startCalendarYear, same.draft.enteredAccounts[0]!.pastBalances]).toEqual([d.startCalendarYear, undefined])
    expect(buildAccountSave(d, 0, seed, asList(105_000), RETURN_DAY, { saved: true })).toEqual({ ok: false, fields: { holdings: slots.accountBalanceNeedsMove(d.startCalendarYear) } })
  })

  it('a saved list that misses its balance: the drawer shows the sum, and a Save with nothing edited writes it', () => {
    const d = joint({ basis: 55_000, valueToday: 120_000, balanceAsOf: ENTERED })
    const { model, dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, d)
    expect(dialog).toHaveTextContent('Total: $100,000. B9 uses it as the account’s balance, so check it against your statement. It replaces the $120,000 you had before.')
    press(dialog, copy.profileDrawerSave)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toEqual({ ...d.enteredAccounts[0], valueToday: 100_000 })
    expect(model.getSnapshot().draft.enteredAccounts[0]!.balanceAsOf, 'a repair, not an entry: the day it had').toBe(ENTERED)
  })

  it('what reads the balance reads the lines’ sum, and nothing while a line owes its dollars: the 1099 sentence and the inherited IRA’s questions', () => {
    const boxes = { ordinaryDividends: 6_000, qualifiedDividends: 0, capitalGainDistributions: 0, interest: 0, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 400_000 }
    const d = joint({ basis: 55_000 })
    const seed = accountFormFromDraft(d, { index: 0 })
    // The typed balance left behind by the saved account is $100,000; the lines now come to $480,000: 1.5% is $7,200.
    const form: AccountDrawerForm = { ...seed, yieldForm: { taxYear: 2025, boxes }, lines: seed.lines.map((l, i) => (i === 0 ? { ...l, valueToday: 450_000 } : l)) }
    expect(accountBalanceOf(form)).toBe(480_000)
    expect(accountYieldSentence(d, 0, seed, form)).toBe(slots.accountYieldTyped(2025, '7,200'))
    const owing: AccountDrawerForm = { ...form, lines: form.lines.map((l, i) => (i === 1 ? { ...l, valueToday: undefined } : l)) }
    expect(accountBalanceOf(owing)).toBeUndefined()
    expect(accountYieldSentence(d, 0, seed, owing), 'never priced on a part sum').toBeNull()
  })

  it('every refusal on one Save, each naming its line: no ticker, no dollars, a ticker listed twice, a split that misses 100', () => {
    const seed = accountFormFromDraft(at61, { kind: 'brokerage', ownerIndex: 0 })
    const blank = seed.lines[0]!
    const at = (key: string, over: Partial<typeof blank>) => ({ ...blank, key, ...over })
    const res = buildAccountEdit(at61, 'new', seed, {
      ...seed,
      valueToday: 100,
      mixHow: 'lines',
      lines: [
        at('0', { valueToday: 10 }),
        at('1', { ticker: 'VTI' }),
        at('2', { ticker: 'vti', valueToday: 5 }),
        at('3', { ticker: 'ZZZQX', valueToday: 5, what: 'fund', legs: { stock: '60', bond: '30', cash: '20' } }),
        at('4', {}),
      ],
    })
    expect(res).toEqual({
      ok: false,
      fields: { holdings: [slots.errHoldingTicker(1), slots.errHoldingDollars('VTI'), slots.errHoldingTwice('VTI'), slots.errHoldingSplit('ZZZQX', slots.errClassifierSum('110'))].join(' ') },
    })
    const none = buildAccountEdit(at61, 'new', seed, { ...seed, valueToday: 100, mixHow: 'lines' })
    expect(none).toEqual({ ok: false, fields: { holdings: copy.errHoldingsNone } })
  })

  const listed: ScenarioDraft = {
    ...at61,
    enteredAccounts: [
      {
        id: 'acct-lines', name: 'Job plan', ownerIndex: 0, kind: '401k', valueToday: 90_000, annualContribution: 5_000,
        holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 60_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 30_000 }],
      },
      { id: 'acct-one', ownerIndex: 0, kind: 'roth-ira', valueToday: 10_000, ticker: 'ZZZQX' },
    ],
    tickerClassifications: { ZZZQX: { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 } },
  }

  it('a deposit changed on Savings keeps the name and every line', () => {
    const seed = accountFormFromDraft(listed, { index: 0 })
    const res = buildAccountEdit(listed, 0, seed, { ...seed, annualContribution: 6_000 })
    expect(builtAccount(res, 0)).toEqual({ ...listed.enteredAccounts[0], annualContribution: 6_000 })
    expect(res.ok && res.draft.tickerClassifications).toEqual(listed.tickerClassifications)
  })

  it('the yearly deposit says where it goes on an account that lists what it holds, and only there (note 14)', () => {
    const list = renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, listed)
    expect(within(list.dialog).getByLabelText(copy.accountContributionLabel), '[test setup] its owner still works').toBeInTheDocument()
    expect(list.dialog).toHaveTextContent(copy.accountDepositWhole)
    cleanup()
    expect(renderDrawer({ kind: 'account', index: 1, facet: 'deposits' }, listed).dialog).not.toHaveTextContent(copy.accountDepositWhole)
  })

  it('a line taken out leaves the split another account reads; changed to hand-typed, the account keeps no lines', () => {
    const seed = accountFormFromDraft(listed, { index: 0 })
    expect(seed.lines.map((l) => [l.ticker, l.what])).toEqual([['VTI', undefined], ['ZZZQX', 'fund']])
    const less = buildAccountEdit(listed, 0, seed, { ...seed, valueToday: 60_000, lines: seed.lines.slice(0, 1) })
    expect(builtAccount(less, 0).holdings).toEqual([{ kind: 'fund', ticker: 'VTI', valueToday: 60_000 }])
    expect(less.ok && less.draft.tickerClassifications).toEqual(listed.tickerClassifications)
    const hand = builtAccount(buildAccountEdit(listed, 0, seed, { ...seed, mixHow: 'hand', legs: { stock: '50', bond: '50', cash: '' } }), 0)
    expect(hand.holdings).toBeUndefined()
    expect(hand.manualBlend).toEqual({ kind: 'exact', stockPct: 50, bondPct: 50, cashPct: 0 })
    // Hand-typed with nothing typed would drop the lines (or the one ticker) without a word: refused until a mix is typed.
    const blank = { ok: false, fields: { mix: copy.errAccountMixRequired } }
    expect(buildAccountEdit(listed, 0, seed, { ...seed, mixHow: 'hand' })).toEqual(blank)
    const one = accountFormFromDraft(listed, { index: 1 })
    expect(buildAccountEdit(listed, 1, one, { ...one, mixHow: 'hand' })).toEqual(blank)
  })

  it('the one ticker already typed opens the list, with the balance as its dollars', async () => {
    const { dialog } = renderDrawer({ kind: 'account', index: 1, facet: 'holdings' }, listed)
    await pickMix(dialog, copy.profileMixByLines)
    expect(line(dialog, 1).getByLabelText(copy.profileTickerLabel)).toHaveValue('ZZZQX')
    expect(line(dialog, 1).getByLabelText(copy.holdingDollarsLabel)).toHaveValue('10,000')
    expect(line(dialog, 1).getByLabelText(copy.classifierStockPct)).toHaveValue('60')
  })

  it('a whole account in one stock: the one-ticker entry asks what it is, and saves it as a stock', async () => {
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, at61)
    type(within(dialog).getByLabelText(copy.accountValueLabel), '50,000')
    await pickMix(dialog, copy.profileMixByTicker)
    type(within(dialog).getByLabelText(copy.profileTickerLabel), 'zzzqx')
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: slots.tickerWhat('ZZZQX') }))
    await user.click(await screen.findByRole('option', { name: copy.tickerWhatStock }))
    press(dialog, copy.profileDrawerSave)
    const after = model.getSnapshot().draft
    expect(after.enteredAccounts[0]).toMatchObject({ ticker: 'ZZZQX', valueToday: 50_000 })
    expect(after.tickerClassifications.ZZZQX).toEqual({ kind: 'simple', choice: 'stocks' })
    expect(missingRequiredFacts(after).filter((m) => m.labelKey === 'classifierLegend')).toEqual([])
  })
})

describe('the mix', () => {
  it('a committed account carries the typed blend', () => {
    const res = buildNew(at61, 'roth-ira', { valueToday: 100_000, legs: { stock: '70', bond: '25', cash: '5' } })
    expect(builtAccount(res)).toMatchObject({ kind: 'roth-ira', valueToday: 100_000, manualBlend: { kind: 'exact', stockPct: 70, bondPct: 25, cashPct: 5 } })
  })

  it('a TYPED split that is not 100% never commits: refused under the mix in the sum’s words, the store untouched; repaired, the repaired blend commits (never a silent discard)', () => {
    const { model, recompute } = profileStore(at61)
    const before = model.getSnapshot().draft
    const bad = saveNew(model, 'roth-ira', { valueToday: 100_000, legs: { stock: '60', bond: '30', cash: '20' } })
    expect(bad.saved).toBe(false)
    if (bad.saved) return
    expect(bad.check.fields).toEqual({ mix: slots.errClassifierSum('110') })
    expect(model.getSnapshot().draft).toBe(before)
    expect(recompute).not.toHaveBeenCalled()
    const good = saveNew(model, 'roth-ira', { valueToday: 100_000, legs: { stock: '60', bond: '30', cash: '10' } })
    expect(good.saved).toBe(true)
    expect(model.getSnapshot().draft.enteredAccounts.at(-1)!.manualBlend).toEqual({ kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 })
  })

  it('EDITING a committed valid blend into a non-100 split never re-commits the stale valid one', () => {
    const seed = accountFormFromDraft(withRoth, { index: 0 })
    expect(seed.legs, 'the drawer shows the committed split').toEqual({ stock: '60', bond: '30', cash: '10' })
    const res = buildAccountEdit(withRoth, 0, seed, { ...seed, legs: { ...seed.legs, stock: '70' } })
    expect(res).toEqual({ ok: false, fields: { mix: slots.errClassifierSum('110') } })
    const fixed = buildAccountEdit(withRoth, 0, seed, { ...seed, valueToday: 110_000, legs: { stock: '60', bond: '30', cash: '10' } })
    expect(builtAccount(fixed, 0).manualBlend).toEqual({ kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 })
  })

  it('a BLANK mix commits without a blend, and the missing-fact gate names it (the honest not-answered-yet channel)', () => {
    const res = buildNew(at61, 'roth-ira', { valueToday: 100_000 })
    const account = builtAccount(res)
    expect(account).not.toHaveProperty('manualBlend')
    expect(missingRequiredFacts({ ...at61, enteredAccounts: [account] }).map((f) => f.labelKey)).toContain('classifierLegend')
  })

  it('CLEARING every leg of a committed blend is not an error: the blend is gone (never the old one re-committed) and the gate names it', () => {
    const seed = accountFormFromDraft(withRoth, { index: 0 })
    const res = buildAccountEdit(withRoth, 0, seed, { ...seed, legs: { stock: '', bond: '', cash: '' } })
    const account = builtAccount(res, 0)
    expect(account).not.toHaveProperty('manualBlend')
    expect(account.id).toBe('acct-kept')
    expect(missingRequiredFacts(res.ok ? res.draft : at61).map((f) => f.labelKey)).toContain('classifierLegend')
  })

  it('a blank leg reads as zero: 100 / blank / blank is a valid 100/0/0 split', () => {
    const res = buildNew(at61, 'roth-ira', { valueToday: 100_000, legs: { stock: '100', bond: '', cash: '' } })
    expect(builtAccount(res).manualBlend).toEqual({ kind: 'exact', stockPct: 100, bondPct: 0, cashPct: 0 })
  })

  it('a leg typed "60%" is the number it shows; a leg that is not a plain 0–100 number is refused in ITS OWN words, never as the sum’s', () => {
    const ok = buildNew(at61, 'roth-ira', { valueToday: 100_000, legs: { stock: '60%', bond: ' 30 ', cash: '10' } })
    expect(builtAccount(ok).manualBlend).toEqual({ kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 })
    // "1e2" was once valued 100 by a bare Number(); 150 is out of range.
    for (const stock of ['1e2', '150']) {
      expect(buildNew(at61, 'roth-ira', { valueToday: 100_000, legs: { stock, bond: '', cash: '' } }), stock).toEqual({ ok: false, fields: { mix: copy.errClassifierNumber } })
    }
  })

  it('a legacy `simple` blend seeds the legs it means (cash ⇒ 0 / 0 / 100); untouched it stays the household’s own answer, and an edit re-commits that same split', () => {
    const legacy: ScenarioDraft = { ...withRoth, enteredAccounts: [{ ...withRoth.enteredAccounts[0]!, manualBlend: { kind: 'simple', choice: 'cash' } }] }
    const seed = accountFormFromDraft(legacy, { index: 0 })
    expect(seed.legs).toEqual({ stock: '0', bond: '0', cash: '100' })
    const untouched = buildAccountEdit(legacy, 0, seed, seed)
    expect(untouched.ok && untouched.draft).toBe(legacy)
    const edited = builtAccount(buildAccountEdit(legacy, 0, seed, { ...seed, valueToday: 120_000 }), 0)
    expect(blendOf(edited.manualBlend!)).toEqual(blendOf({ kind: 'simple', choice: 'cash' }))
  })
})

describe('a refused Save always names the missing fact, never a silent dead button', () => {
  it('no kind names the kind; no balance names the balance', () => {
    expect(buildNew(at61, undefined, { valueToday: 100_000 })).toEqual({ ok: false, fields: { kind: copy.errAccountKindRequired } })
    expect(buildNew(at61, 'roth-ira', {})).toEqual({ ok: false, fields: { value: copy.errAccountValueRequired } })
  })

  it('in the drawer: a Save with no balance shows the line under the balance, bound to it, and the store is untouched', () => {
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61)
    const before = model.getSnapshot().draft
    fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
    const balance = within(dialog).getByLabelText(copy.accountValueLabel)
    const alert = within(dialog).getByRole('alert')
    expect(alert).toHaveTextContent(copy.errAccountValueRequired)
    expect(balance).toHaveAttribute('aria-invalid', 'true')
    expect(balance.getAttribute('aria-describedby') ?? '').toContain(alert.id)
    expect(model.getSnapshot().draft).toBe(before)
  })
})

// His sit-down's note 27 (ruling A): on Savings the drawer asks what goes in and into which account, and the balance waits.
describe('an account on Savings asks what goes in; its balance waits for Net Worth', () => {
  const press = (dialog: HTMLElement, name: string) => act(() => fireEvent.click(within(dialog).getByRole('button', { name })))
  const owes = (d: ScenarioDraft, key: string) => missingRequiredFacts(d).filter((f) => f.labelKey === key).map((f) => f.accountIndex)

  it('name, owner, kind and the deposits; no balance, cost basis, mix or 1099 form; Save keeps it with its balance owed', () => {
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0, onSavings: true }, at61)
    for (const label of [copy.accountNameLabel, copy.accountContributionLabel]) expect(within(dialog).getByLabelText(label)).toBeInTheDocument()
    for (const name of [copy.profileOwnerLabel, copy.profileKindLabel]) expect(within(dialog).getByRole('combobox', { name })).toBeInTheDocument()
    for (const label of [copy.accountValueLabel, copy.accountBasisLabel, copy.yieldFormOrdinaryLabel]) expect(within(dialog).queryByLabelText(label), label).toBeNull()
    expect(within(dialog).queryByRole('combobox', { name: copy.profileMixHow })).toBeNull()
    expect(dialog).not.toHaveTextContent(copy.classifierLegend)
    expect(within(dialog).getByText(copy.accountBalanceOnNetWorth)).toBeInTheDocument()
    type(within(dialog).getByLabelText(copy.accountContributionLabel), '8,000')
    press(dialog, copy.profileDrawerSave)
    const after = model.getSnapshot().draft
    const { id: _id, ...saved } = after.enteredAccounts[0]!
    expect(saved).toEqual({ ownerIndex: 0, kind: 'brokerage', annualContribution: 8_000 })
    expect(owes(after, 'accountValueLabel')).toEqual([0])
    expect(owes(after, 'accountBasisLabel')).toEqual([0])
    expect(owes(after, 'classifierLegend')).toEqual([0])
  })

  it('a bank account keeps its one balance box on Savings, and a blank one is still refused (its cash says it is a bank account)', () => {
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0, bank: true, onSavings: true }, at61)
    expect(within(dialog).queryByText(copy.accountBalanceOnNetWorth)).toBeNull()
    press(dialog, copy.profileDrawerSave)
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveAttribute('aria-invalid', 'true')
    expect(within(dialog).queryByText(slots.profileRefusedHidden(copy.holdingsLabel, copy.errHoldingsNone)), 'refused on its own box, never from the top').toBeNull()
    expect(within(dialog).getByRole('alert'), 'in the balance’s own words, not a fund list’s').toHaveTextContent(copy.errAccountValueRequired)
    expect(model.getSnapshot().draft.enteredAccounts).toEqual([])
    type(within(dialog).getByLabelText(copy.accountValueLabel), '5,000')
    expect(within(dialog).queryByRole('alert'), 'typing clears it').toBeNull()
    press(dialog, copy.profileDrawerSave)
    const saved = model.getSnapshot().draft.enteredAccounts[0]!
    expect(saved).toMatchObject({ kind: 'brokerage', valueToday: 5_000, holdings: [{ kind: 'cash', valueToday: 5_000 }] })
    expect(isBankAccount(saved)).toBe(true)
  })

  it('a bank balance typed on Savings stays on screen when the kind is changed, since Save keeps it', async () => {
    const user = userEvent.setup()
    const { model, dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0, bank: true, onSavings: true }, at61)
    type(within(dialog).getByLabelText(copy.accountValueLabel), '5,000')
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: '401(k)' }))
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveValue('5,000')
    expect(within(dialog).queryByText(copy.accountBalanceOnNetWorth)).toBeNull()
    press(dialog, copy.profileDrawerSave)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ kind: '401k', valueToday: 5_000 })
  })

  it('an account still owing its balance: its Savings card edits the deposit; its Net Worth drawer renames it and leaves the balance owed (note 36)', () => {
    const owing: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'owed', ownerIndex: 0, kind: '401k', annualContribution: 5_000 }] }
    const deposits = renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, owing)
    type(within(deposits.dialog).getByLabelText(copy.accountContributionLabel), '9,000')
    press(deposits.dialog, copy.profileDrawerSave)
    expect(deposits.model.getSnapshot().draft.enteredAccounts[0]).toEqual({ id: 'owed', ownerIndex: 0, kind: '401k', annualContribution: 9_000 })
    cleanup()
    const held = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, owing)
    type(within(held.dialog).getByLabelText(copy.accountNameLabel), 'Work plan')
    press(held.dialog, copy.profileDrawerSave)
    const after = held.model.getSnapshot().draft
    expect(after.enteredAccounts[0]).toEqual({ id: 'owed', name: 'Work plan', ownerIndex: 0, kind: '401k', annualContribution: 5_000 })
    expect(owes(after, 'accountValueLabel'), 'the waiting list still names it').toEqual([0])
    cleanup()
    // A balance the plan already has is never cleared by a Save.
    const has = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, withRoth)
    type(within(has.dialog).getByLabelText(copy.accountValueLabel), '')
    press(has.dialog, copy.profileDrawerSave)
    expect(within(has.dialog).getByLabelText(copy.accountValueLabel)).toHaveAttribute('aria-invalid', 'true')
    expect(has.model.getSnapshot().draft).toBe(withRoth)
  })

  // Everything a saved brokerage account can carry, so a Savings edit that lost any of it would show.
  const FULL_ACCOUNT: EnteredAccount = {
    id: 'acct-full',
    ownerIndex: 0,
    kind: 'brokerage',
    valueToday: 90_000,
    basis: 70_000,
    annualContribution: 6_000,
    depositPeriod: 'month',
    holdings: [
      { kind: 'fund', ticker: 'VTI', valueToday: 60_000, basis: 40_000 },
      { kind: 'fund', ticker: 'BND', valueToday: 20_000, basis: 20_000 },
      { kind: 'cash', valueToday: 10_000 },
    ],
    yieldForm: { taxYear: 2025, ordinaryDividends: 900, qualifiedDividends: 700, capitalGainDistributions: 0, interest: 100, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 80_000 },
  }
  const full: ScenarioDraft = { ...at61, enteredAccounts: [FULL_ACCOUNT] }

  it('a saved account keeps its name, owner and kind on Savings; renaming it there changes nothing else it holds', () => {
    const { model, dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, full)
    for (const name of [copy.profileOwnerLabel, copy.profileKindLabel]) expect(within(dialog).getByRole('combobox', { name })).toBeInTheDocument()
    for (const label of [copy.accountValueLabel, copy.accountBasisLabel]) expect(within(dialog).queryByLabelText(label), label).toBeNull()
    expect(within(dialog).queryByText(copy.accountBalanceOnNetWorth), 'its balance is already in').toBeNull()
    type(within(dialog).getByLabelText(copy.accountNameLabel), 'House money')
    press(dialog, copy.profileDrawerSave)
    expect(model.getSnapshot().draft.enteredAccounts).toEqual([{ ...FULL_ACCOUNT, name: 'House money' }])
  })

  it('its kind changed on Savings to a bank account and back loses nothing it holds', async () => {
    const user = userEvent.setup()
    const { model, dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, full)
    const pick = async (kind: string) => {
      await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
      await user.click(await screen.findByRole('option', { name: kind }))
    }
    expect(dialog.querySelector('[data-profile-kind-drops]')).toBeNull()
    await pick(copy.bankAccountAdd)
    expect(within(dialog).getByLabelText(copy.accountValueLabel), 'a bank account’s one box, its whole balance').toHaveValue('90,000')
    // Saved now, it would lose what only Net Worth shows, so Savings says so first.
    expect(within(dialog).getByText('If you save this change, B9 deletes this account’s funds and cost basis. Its balance stays.')).toBeInTheDocument()
    await pick(copy.kindRoth401k)
    expect(within(dialog).getByText('If you save this change, B9 deletes this account’s cost basis and 1099 figures. Its balance stays.')).toBeInTheDocument()
    await pick(copy.kindBrokerage)
    expect(dialog.querySelector('[data-profile-kind-drops]'), 'back to its own kind: nothing is lost').toBeNull()
    expect(within(dialog).queryByLabelText(copy.accountValueLabel)).toBeNull()
    type(within(dialog).getByLabelText(copy.accountContributionLabelMonth), '600')
    press(dialog, copy.profileDrawerSave)
    expect(model.getSnapshot().draft.enteredAccounts).toEqual([{ ...FULL_ACCOUNT, annualContribution: 7_200 }])
  })

  it('a saved bank account changed to another kind on Savings keeps its balance and owes its mix', async () => {
    const user = userEvent.setup()
    const bank: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-bank', ownerIndex: 0, kind: 'brokerage', valueToday: 9_000, balanceAsOf: ENTERED, basis: 9_000, holdings: [{ kind: 'cash', valueToday: 9_000 }] }] }
    const { model, dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, bank)
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindRothIra }))
    expect(within(dialog).getByText(copy.accountHoldsOnNetWorth)).toBeInTheDocument()
    expect(dialog.querySelector('[data-profile-kind-drops]')).toBeNull()
    press(dialog, copy.profileDrawerSave)
    const after = model.getSnapshot().draft
    expect(after.enteredAccounts).toEqual([{ id: 'acct-bank', ownerIndex: 0, kind: 'roth-ira', valueToday: 9_000, balanceAsOf: ENTERED }])
    expect(owes(after, 'classifierLegend')).toEqual([0])
  })

  it('Delete is on Savings too: the first press says it also leaves Net Worth, the second deletes it', () => {
    const { model, dialog } = renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, full)
    expect(dialog).not.toHaveTextContent(copy.accountDeleteAlsoNetWorth)
    press(dialog, copy.profileDrawerDelete)
    expect(dialog).toHaveTextContent(copy.accountDeleteAlsoNetWorth)
    expect(model.getSnapshot().draft).toBe(full)
    press(dialog, copy.profileDrawerDeleteConfirm)
    expect(model.getSnapshot().draft.enteredAccounts).toEqual([])
    cleanup()
    const held = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, full)
    press(held.dialog, copy.profileDrawerDelete)
    expect(held.dialog, 'Net Worth is the page he is on').not.toHaveTextContent(copy.accountDeleteAlsoNetWorth)
  })

  it('the pre-made card saved with every box blank adds nothing; a deposit, a name or another kind adds it, and so does the Add menu', async () => {
    const starter = { kind: 'new-account', accountKind: '401k', ownerIndex: 0, onSavings: true } as const
    const count = (r: ReturnType<typeof renderDrawer>) => r.model.getSnapshot().draft.enteredAccounts.length
    let r = renderDrawer(starter, at61)
    fireEvent.click(within(r.dialog).getByRole('radio', { name: copy.periodMonth }))
    press(r.dialog, copy.profileDrawerSave)
    expect(count(r)).toBe(0)
    cleanup()
    for (const label of [copy.accountContributionLabel, copy.accountMatchLabel, copy.accountNameLabel]) {
      r = renderDrawer(starter, at61)
      type(within(r.dialog).getByLabelText(label), '0')
      press(r.dialog, copy.profileDrawerSave)
      expect(count(r), label).toBe(1)
      cleanup()
    }
    const user = userEvent.setup()
    r = renderDrawer(starter, at61)
    await user.click(within(r.dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindRoth401k }))
    press(r.dialog, copy.profileDrawerSave)
    expect(count(r)).toBe(1)
    cleanup()
    r = renderDrawer({ kind: 'new-account', accountKind: '401k', onSavings: true }, at61)
    press(r.dialog, copy.profileDrawerSave)
    expect(count(r), 'picked from the menu, so asked for').toBe(1)
  })

  it('a brokerage or bank account says which owner to choose for one they own together, tied to that box; not once nobody works, nor on another kind', () => {
    const helpOf = (dialog: HTMLElement) => within(dialog).queryByText(copy.accountOwnerHelp)
    for (const bank of [{}, { bank: true }] as const) {
      const { dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0, ...bank }, at61)
      expect(within(dialog).getByRole('combobox', { name: copy.profileOwnerLabel }).getAttribute('aria-describedby') ?? '').toContain(helpOf(dialog)!.id)
      cleanup()
    }
    expect(helpOf(renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61).dialog)).toBeNull()
    cleanup()
    const retired: ScenarioDraft = { ...at61, people: [{ ...at61.people[0], workStatus: 'retired' }, at61.people[1]!] }
    expect(helpOf(renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, retired).dialog)).toBeNull()
  })

  it('a second person’s HSA says at once that B9 can price only one; a second one of the same person’s doesn’t', () => {
    const one: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'hsa', ownerIndex: 1, kind: 'hsa', valueToday: 5_000 }] }
    const words = slots.accountHsaTaken('Sam’s')
    expect(renderDrawer({ kind: 'new-account', accountKind: 'hsa', ownerIndex: 0, onSavings: true }, one).dialog).toHaveTextContent(words)
    cleanup()
    expect(renderDrawer({ kind: 'new-account', accountKind: 'hsa', ownerIndex: 1 }, one).dialog).not.toHaveTextContent('can price only one')
    cleanup()
    expect(renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, one).dialog, 'the one it has').not.toHaveTextContent('can price only one')
  })

  it('a new account from Net Worth still asks the whole account, and refuses a Save without a balance', () => {
    expect(buildNew(at61, '401k', { annualContribution: 1_000 })).toEqual({ ok: false, fields: { value: copy.errAccountValueRequired } })
  })
})

describe('in the drawer, a leg typed and never blurred is part of the Save', () => {
  it('a valid split typed with no blur commits the FRESH blend; a valid split changed to 110 with no blur is refused', () => {
    let r = renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61)
    type(within(r.dialog).getByLabelText(copy.accountValueLabel), '100000')
    type(within(r.dialog).getByLabelText(copy.classifierStockPct), '60')
    type(within(r.dialog).getByLabelText(copy.classifierBondPct), '30')
    type(within(r.dialog).getByLabelText(copy.classifierCashPct), '10', true)
    fireEvent.click(within(r.dialog).getByRole('button', { name: copy.profileDrawerSave }))
    expect(r.model.getSnapshot().draft.enteredAccounts.at(-1)!.manualBlend).toEqual({ kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 })

    cleanup()
    r = renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61)
    const before = r.model.getSnapshot().draft
    type(within(r.dialog).getByLabelText(copy.accountValueLabel), '100000')
    type(within(r.dialog).getByLabelText(copy.classifierStockPct), '60')
    type(within(r.dialog).getByLabelText(copy.classifierBondPct), '30')
    type(within(r.dialog).getByLabelText(copy.classifierCashPct), '10')
    type(within(r.dialog).getByLabelText(copy.classifierCashPct), '20', true)
    expect(within(r.dialog).queryByRole('alert'), 'silent while typing').toBeNull()
    fireEvent.click(within(r.dialog).getByRole('button', { name: copy.profileDrawerSave }))
    expect(r.model.getSnapshot().draft).toBe(before)
    expect(within(r.dialog).getByRole('alert')).toHaveTextContent(slots.errClassifierSum('110'))
  })

  // The walk's laws on the mix's refusal (back-nine-design: errors are tied to the field as text, never colour alone;
  // they clear the instant the field is edited again, not on its blur). The drawer's three leg boxes carry neither.
  it('the mix’s refusal is tied to each % box (aria-invalid + aria-describedby) and clears the instant a leg is edited again', () => {
    const { dialog } = renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61)
    type(within(dialog).getByLabelText(copy.accountValueLabel), '100000')
    type(within(dialog).getByLabelText(copy.classifierStockPct), '60')
    type(within(dialog).getByLabelText(copy.classifierBondPct), '30')
    type(within(dialog).getByLabelText(copy.classifierCashPct), '20')
    fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
    const alert = within(dialog).getByRole('alert')
    expect(alert).toHaveTextContent(slots.errClassifierSum('110'))
    for (const label of [copy.classifierStockPct, copy.classifierBondPct, copy.classifierCashPct]) {
      const leg = within(dialog).getByLabelText(label)
      expect.soft(leg, label).toHaveAttribute('aria-invalid', 'true')
      expect.soft(leg.getAttribute('aria-describedby') ?? '', label).toContain(alert.id)
    }
    type(within(dialog).getByLabelText(copy.classifierCashPct), '10', true)
    expect(within(dialog).queryByRole('alert'), 'forgiven on the first keystroke, not the blur').toBeNull()
  })
})

describe('an HSA’s employer money', () => {
  it('a committed HSA carries both the personal and the employer deposit', () => {
    const res = buildNew(at61, 'hsa', { valueToday: 20_000, annualContribution: 2_000, hsaEmployerAnnual: 1_000 })
    expect(builtAccount(res)).toMatchObject({ kind: 'hsa', annualContribution: 2_000, hsaEmployerAnnual: 1_000 })
  })

  it('shares the ONE family ceiling with the personal deposit: combined one dollar over is refused under both, quoting the limit; exactly at it passes', () => {
    const ceiling = contributionCeilingFor('hsa', 61, at61.startCalendarYear)!
    const { model } = profileStore(at61)
    const over = saveNew(model, 'hsa', { valueToday: 20_000, annualContribution: ceiling - 1_000, hsaEmployerAnnual: 1_001 })
    expect(over.saved).toBe(false)
    if (over.saved) return
    const words = slots.errContributionCeiling(formatMoney(ceiling))
    expect(over.check.fields).toEqual({ deposit: words, hsaEmployer: words })
    expect(saveNew(model, 'hsa', { valueToday: 20_000, annualContribution: ceiling - 1_000, hsaEmployerAnnual: 1_000 }).saved).toBe(true)
  })
})

describe('the C1 ceilings (fire one dollar over AND pass at the boundary)', () => {
  it('at 61 the deferral plus the 60–63 super band passes; one dollar over is refused, quoting that ceiling', () => {
    const ceiling = contributionCeilingFor('401k', 61, at61.startCalendarYear)!
    // The composition: the canonical deferral plus the age band (values source-bound in the constants module, never
    // re-typed here). The super band is its own figure, above the regular catch-up and not 150% of it (the C1 trap).
    const limits = contributionLimitsFor(at61.startCalendarYear)
    const superBand = catchUpForAge(61, 'employerPlan', limits)
    expect(ceiling).toBe(employerPlan2026.value.electiveDeferral + superBand)
    expect(superBand).toBeGreaterThan(catchUpForAge(55, 'employerPlan', limits))
    expect(superBand).not.toBe(1.5 * catchUpForAge(55, 'employerPlan', limits))

    const { model } = profileStore(at61)
    const over = saveNew(model, '401k', { valueToday: 500_000, annualContribution: ceiling + 1 })
    expect(over.saved || over.check.fields).toEqual({ deposit: slots.errContributionCeiling(formatMoney(ceiling)) })
    expect(saveNew(model, '401k', { valueToday: 500_000, annualContribution: ceiling }).saved).toBe(true)
  })

  it('an IRA’s ceiling is the base plus the age-50 catch-up; under 50 the bare base', () => {
    const limits = contributionLimitsFor(2026)
    expect(contributionCeilingFor('roth-ira', 61, 2026)).toBe(ira2026.value.contributionLimit + catchUpForAge(61, 'ira', limits))
    expect(catchUpForAge(61, 'ira', limits)).toBeGreaterThan(0)
    expect(contributionCeilingFor('traditional-ira', 45, 2026)).toBe(ira2026.value.contributionLimit)
  })

  it('deposit plus match over the §415(c) cap PLUS the band is refused under the match, quoting it; at it passes', () => {
    const ceiling = annualAdditionsCeilingFor(61, at61.startCalendarYear)
    // The band sits ON TOP: never the bare cap (the C1 note's explicit trap).
    expect(ceiling).toBe(annualAdditions415c2026.value + catchUpForAge(61, 'employerPlan', contributionLimitsFor(at61.startCalendarYear)))
    expect(ceiling).toBeGreaterThan(annualAdditions415c2026.value)
    const deferral = employerPlan2026.value.electiveDeferral
    const { model } = profileStore(at61)
    const over = saveNew(model, '401k', { valueToday: 500_000, annualContribution: deferral, employerMatchAnnual: ceiling - deferral + 1 })
    expect(over.saved || over.check.fields).toEqual({ match: slots.errAdditionsCeiling(formatMoney(ceiling)) })
    expect(saveNew(model, '401k', { valueToday: 500_000, annualContribution: deferral, employerMatchAnnual: ceiling - deferral }).saved).toBe(true)
  })

  it('a brokerage deposit is uncapped (no statutory ceiling): a deposit far over every plan limit saves', () => {
    expect(contributionCeilingFor('brokerage', 61, at61.startCalendarYear)).toBeNull()
    const { model } = profileStore(at61)
    expect(saveNew(model, 'brokerage', { valueToday: 500_000, annualContribution: 250_000 }).saved).toBe(true)
  })
})

describe('the stable id (schema version 6)', () => {
  it('a new account is minted a fresh random id, never one an account, a line or a kept what-if holds or names', () => {
    const held: ScenarioDraft = {
      ...at61,
      enteredAccounts: [{ id: 'acct-held', ownerIndex: 1, kind: 'roth-ira', valueToday: 5_000 }],
      budget: [{ id: 'line-held', category: 'food', label: '', annualAmountReal: 1_000, tier: 'essentials', startYear: 0 }],
      keptWhatIfs: [{ id: 'wi-held', name: 'n', levers: [{ kind: 'deposits', accountId: 'acct-named', annualContribution: 1 } as unknown as WhatIfLeverV6] }],
    }
    const id = builtAccount(buildNew(held, 'brokerage', { valueToday: 40_000 })).id
    expect(id).toMatch(/^[0-9a-f]{24}$/)
    expect(['acct-held', 'line-held', 'wi-held', 'acct-named']).not.toContain(id)
  })

  it('an edit keeps the account’s id: the tree rebuilds the account from its fields and carries the id across', () => {
    const initial = { id: 'acct-kept', ownerIndex: 0, kind: 'brokerage', valueToday: 100_000, basis: 60_000 } as const
    const d: ScenarioDraft = { ...at61, enteredAccounts: [initial] }
    const seed = accountFormFromDraft(d, { index: 0 })
    expect(builtAccount(buildAccountEdit(d, 0, seed, { ...seed, valueToday: 120_000 }), 0)).toEqual({ ...initial, valueToday: 120_000 })
  })

  it('on the store: add, edit, add, delete the first, add — every edit keeps its id, and the ids stay unique', () => {
    const { model } = profileStore(at61)
    const ids = () => model.getSnapshot().draft.enteredAccounts.map((a) => a.id)
    expect(saveNew(model, 'roth-ira', { valueToday: 250_000 }).saved).toBe(true)
    const [first] = ids()
    const seed = accountFormFromDraft(model.getSnapshot().draft, { index: 0 })
    expect(saveEdit(model, (d) => buildAccountEdit(d, 0, seed, { ...seed, valueToday: 260_000 }), ownAccountField(0)).saved).toBe(true)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ id: first, valueToday: 260_000 })
    expect(saveNew(model, 'brokerage', { valueToday: 50_000 }).saved).toBe(true)
    model.update((d) => deleteAccount(d, 0, 20_810))
    expect(saveNew(model, 'brokerage', { valueToday: 50_000 }).saved).toBe(true) // two accounts with identical facts
    const after = ids()
    expect(after).toHaveLength(2)
    expect(after.every((id) => typeof id === 'string' && id.length > 0)).toBe(true)
    expect(new Set(after).size).toBe(2)
    expect(after).not.toContain(first)
  })
})

describe('the day a balance was entered and the balances it replaced (schema version 29)', () => {
  const kept = { balanceAsOf: 20_445, pastBalances: [{ asOf: 20_080, valueToday: 90_000 }] } as const
  const held: ScenarioDraft = {
    ...at61,
    enteredAccounts: [
      { ...withRoth.enteredAccounts[0]!, ...kept },
      { id: 'acct-lines', ownerIndex: 0, kind: 'brokerage', valueToday: 80_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 60_000 }, { kind: 'cash', valueToday: 20_000 }], ...kept },
    ],
  }
  const edited = (index: number, over: Partial<AccountDrawerForm>, opts?: { balanceMayWait: boolean }) => {
    const seed = accountFormFromDraft(held, { index })
    const account = builtAccount(buildAccountEdit(held, index, seed, { ...seed, ...over }, opts), index)
    expect(account, '[non-vacuity] the edit rebuilt the account').not.toEqual(held.enteredAccounts[index])
    return account
  }

  it('an edit that enters no balance carries both across: the name, the mix, a deposit on Savings, the kind, a line’s cost basis', () => {
    const lines = accountFormFromDraft(held, { index: 1 }).lines
    for (const account of [
      edited(0, { name: 'My Roth' }),
      edited(0, { legs: { stock: '80', bond: '20', cash: '' } }),
      edited(0, { annualContribution: 5_000 }, { balanceMayWait: true }),
      edited(0, { kind: 'traditional-ira' }),
      edited(1, { name: 'Joint' }),
      edited(1, { lines: lines.map((l) => ({ ...l, basis: 40_000 })) }),
    ]) expect(account).toMatchObject(kept)
  })

  it('a new account, and an account with neither, gets neither from the rebuild', () => {
    const added = builtAccount(buildNew(held, 'roth-ira', { valueToday: 1_000 }))
    const seed = accountFormFromDraft(withRoth, { index: 0 })
    const renamed = builtAccount(buildAccountEdit(withRoth, 0, seed, { ...seed, name: 'My Roth' }), 0)
    for (const account of [added, renamed]) {
      expect(account).not.toHaveProperty('balanceAsOf')
      expect(account).not.toHaveProperty('pastBalances')
    }
  })
})

describe('the open buffer holds the leave-page guard only while it holds work', () => {
  it('a blank new account holds nothing; a committed balance holds; cleared back it releases; unmounted it releases', () => {
    const { dialog, view } = renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61)
    expect(unsavedBuffersHeld()).toBe(0)
    const balance = within(dialog).getByLabelText(copy.accountValueLabel)
    type(balance, '100000')
    expect(unsavedBuffersHeld()).toBe(1)
    type(balance, '')
    expect(unsavedBuffersHeld()).toBe(0)
    type(balance, '5000')
    view.unmount()
    expect(unsavedBuffersHeld()).toBe(0)
  })
})

/** The account drawer over the real store, open, as the Profile host mounts it. */
function renderDrawer(target: DrawerTarget, start: ScenarioDraft) {
  const { model, recompute } = profileStore(start)
  const view = render(<DrawerFor target={target} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  return { model, recompute, view, dialog: screen.getByRole('dialog') }
}

/** Type as a person does: focus, the text, and (unless `keepFocus`) the blur that commits it. */
function type(field: HTMLElement, text: string, keepFocus = false) {
  act(() => field.focus())
  fireEvent.change(field, { target: { value: text } })
  if (!keepFocus) act(() => field.blur())
}

describe('the required choice is announced up front (the walk’s aria-required, kept by the kit’s Select since RC14)', () => {
  it('a new account’s kind says it is required before any Save', () => {
    const { dialog } = renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61)
    expect(within(dialog).getByRole('combobox', { name: copy.profileKindLabel })).toHaveAttribute('aria-required', 'true')
    expect(within(dialog).getByRole('combobox', { name: copy.profileOwnerLabel })).not.toHaveAttribute('aria-required')
  })
})

describe('a brokerage account’s 1099 figures ride every edit (schema version 12, the yearly yield build’s KTD5)', () => {
  const form = { taxYear: 2025, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 400, taxFreeInterest: 1_500, decemberBalance: 400_000 }
  const typed: EnteredAccount = { id: 'acct-typed', ownerIndex: 0, kind: 'brokerage', valueToday: 420_000, basis: 300_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, yieldForm: form }
  const d: ScenarioDraft = { ...at61, enteredAccounts: [typed] }
  const edit = (over: Partial<AccountDrawerForm>): EnteredAccount => {
    const seed = accountFormFromDraft(d, { index: 0 })
    return builtAccount(buildAccountEdit(d, 0, seed, { ...seed, ...over }), 0)
  }

  it('a balance edit keeps the form (the drawer seeds its section from the committed account’s own)', () => {
    expect(edit({ valueToday: 450_000 })).toEqual({ ...typed, valueToday: 450_000 })
  })

  it('a mix edit keeps the form', () => {
    const account = edit({ legs: { stock: '70', bond: '25', cash: '5' } })
    expect(account.manualBlend).toEqual({ kind: 'exact', stockPct: 70, bondPct: 25, cashPct: 5 })
    expect(account.yieldForm).toEqual(form)
  })

  it('a ticker edit (by fund) keeps the form', () => {
    const account = edit({ mixHow: 'fund', ticker: 'VTI' })
    expect(account.ticker).toBe('VTI')
    expect(account).not.toHaveProperty('manualBlend')
    expect(account.yieldForm).toEqual(form)
  })

  it('a kind change away from brokerage drops the form (as it drops the basis)', () => {
    const account = edit({ kind: 'roth-ira' })
    expect(account.kind).toBe('roth-ira')
    expect(account).not.toHaveProperty('yieldForm')
    expect(account).not.toHaveProperty('basis')
  })
})

/**
 * THE 1099 FORM IN THE DRAWER (the yearly yield build's U5; R14, KTD5, AE7). The section sits under the mix on a brokerage
 * account, all or nothing: every box blank is the estimate, every box answered is the form, $0 typed is a real $0, and a
 * box left blank beside typed ones is refused under that box (insight 059: never read as $0). Text a box cannot read stays
 * refused in its own words and stops the Save in the drawer frame (insight 180). The figures in AE4's arm are the plan's
 * own, worked by hand from the forms: (6,000 − 5,000 + 2,000 + 400) ÷ 400,000 = 0.85% ordinary, 5,000 ÷ 400,000 = 1.25%
 * qualified, 1,000 ÷ 400,000 = 0.25% distributions, 1,500 ÷ 400,000 = 0.375% tax-free: 2.725% in all.
 */
describe('the 1099 form in the account drawer (the yearly yield build’s U5)', () => {
  const Y = at61.startCalendarYear
  const AE4 = { ordinaryDividends: '6,000', qualifiedDividends: '5,000', capitalGainDistributions: '1,000', interest: '2,000', treasuryInterest: '400', taxFreeInterest: '1,500', decemberBalance: '400,000' } as const
  // The labels hold no-break spaces ("box 1a"); the testing library's matcher normalizes the page's text, not ours.
  const label = (box: (typeof YIELD_BOXES)[number], year = Y - 1) => plain(yieldBoxLabel(box, year))
  const save = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
  /** Open the 1099 boxes, which wait behind one button (note 41). */
  const unfold = (dialog: HTMLElement) => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.yieldFormOpen })))
  /** A new brokerage account of $480,000 at 60/35/5, its boxes opened and typed from `boxes` (absent: left blank). */
  function newAccount(boxes: Partial<Record<(typeof YIELD_BOXES)[number], string>>, start: ScenarioDraft = at61) {
    const r = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, start)
    type(within(r.dialog).getByLabelText(copy.accountValueLabel), '480,000')
    type(within(r.dialog).getByLabelText(copy.classifierStockPct), '60')
    type(within(r.dialog).getByLabelText(copy.classifierBondPct), '35')
    type(within(r.dialog).getByLabelText(copy.classifierCashPct), '5')
    unfold(r.dialog)
    for (const [box, text] of Object.entries(boxes)) type(within(r.dialog).getByLabelText(label(box as (typeof YIELD_BOXES)[number])), text)
    return r
  }

  it('the boxes wait behind one button, the estimate above it; the press draws them all, moves focus to their heading, and is gone (note 41)', () => {
    const r = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, { ...at61, enteredAccounts: [{ id: 'a', ownerIndex: 0, kind: 'brokerage', valueToday: 480_000, basis: 1, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 } }] })
    expect(within(r.dialog).queryByLabelText(label('interest'))).toBeNull()
    expect(within(r.dialog).queryByRole('heading', { name: slots.yieldFormHeading(Y - 1) })).toBeNull()
    expect(r.dialog.querySelector('[data-account-yield-sentence]')).not.toBeNull()
    unfold(r.dialog)
    for (const box of YIELD_BOXES) expect(within(r.dialog).getByLabelText(label(box)), box).toHaveValue('')
    expect(within(r.dialog).getByRole('heading', { name: slots.yieldFormHeading(Y - 1) })).toHaveFocus()
    expect(within(r.dialog).queryByRole('button', { name: copy.yieldFormOpen })).toBeNull()
    expect(unsavedBuffersHeld(), 'opening the boxes alone holds nothing to save').toBe(0)
  })

  it('every box answered, each non-zero (insight 183: the forms’ year and balance are the base): saved exactly as typed, for the newer tax year by default', () => {
    const { dialog, model } = newAccount(AE4)
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts.at(-1)!.yieldForm).toEqual({
      taxYear: Y - 1,
      ordinaryDividends: 6_000,
      qualifiedDividends: 5_000,
      capitalGainDistributions: 1_000,
      interest: 2_000,
      treasuryInterest: 400,
      taxFreeInterest: 1_500,
      decemberBalance: 400_000,
    })
  })

  it('every box blank: no form (the estimate); a box typed $0 is a real $0 (box 1 and box 3 both $0 save)', () => {
    let r = newAccount({})
    save(r.dialog)
    expect(r.model.getSnapshot().draft.enteredAccounts.at(-1)).not.toHaveProperty('yieldForm')
    cleanup()
    r = newAccount({ ...AE4, interest: '0', treasuryInterest: '0' })
    save(r.dialog)
    expect(r.model.getSnapshot().draft.enteredAccounts.at(-1)!.yieldForm).toMatchObject({ interest: 0, treasuryInterest: 0 })
  })

  it('AE7: one box blank (box 3) is refused under that box, naming it, and the store is untouched; typed $0 it saves', () => {
    const { treasuryInterest: _blank, ...rest } = AE4
    const { dialog, model } = newAccount(rest)
    const before = model.getSnapshot().draft
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    const box3 = within(dialog).getByLabelText(label('treasuryInterest'))
    expect(box3).toHaveAttribute('aria-invalid', 'true')
    const alert = within(dialog).getByRole('alert')
    expect(alert).toHaveTextContent(copy.errYieldFormBoxBlank)
    expect(box3.getAttribute('aria-describedby') ?? '').toContain(alert.id)
    // Only the blank box is refused: every typed one stands.
    for (const box of YIELD_BOXES.filter((b) => b !== 'treasuryInterest')) expect.soft(within(dialog).getByLabelText(label(box)), box).not.toHaveAttribute('aria-invalid')
    type(box3, '0')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts.at(-1)!.yieldForm?.treasuryInterest).toBe(0)
  })

  it('AE7: box 1b above box 1a is refused with its reason, under box 1b', () => {
    const { dialog, model } = newAccount({ ...AE4, qualifiedDividends: '6,001' })
    const before = model.getSnapshot().draft
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    expect(within(dialog).getByLabelText(label('qualifiedDividends'))).toHaveAttribute('aria-invalid', 'true')
    expect(within(dialog).getByRole('alert')).toHaveTextContent(copy.errYieldFormQualifiedOverTotal)
  })

  it('a December balance of $0 is refused (every rate divides by it; the codec refuses the same)', () => {
    const { dialog, model } = newAccount({ ...AE4, decemberBalance: '0' })
    const before = model.getSnapshot().draft
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    // The floor is the codec's own constant ($1), quoted from it, never typed into the words.
    expect(within(dialog).getByRole('alert')).toHaveTextContent(slots.errYieldFormBalanceUnder('1'))
  })

  it('text a box cannot read stays refused in its own words, marked, and the Save writes nothing (never read as blank, insight 059)', () => {
    // Every other box blank: were the refused text read as blank, the form would be "every box blank" and save as the
    // estimate under the refusal on screen.
    const { dialog, model } = newAccount({ interest: '1e3' })
    const before = model.getSnapshot().draft
    const box = within(dialog).getByLabelText(label('interest'))
    expect(box).toHaveAttribute('data-typed-refused')
    expect(box).toHaveValue('1e3')
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    expect(within(dialog).getByRole('alert')).toHaveTextContent(copy.profileInvalidMoney)
  })

  it('the pure walk tells blank, $0 and refused apart per box', () => {
    const boxes = Object.fromEntries(YIELD_BOXES.map((b) => [b, undefined])) as Record<(typeof YIELD_BOXES)[number], number | undefined>
    expect(readYieldForm({ taxYear: 2025, boxes })).toEqual({ kind: 'blank' })
    const zero = { ...boxes, decemberBalance: 1, ordinaryDividends: 0, qualifiedDividends: 0, capitalGainDistributions: 0, interest: 0, treasuryInterest: 0, taxFreeInterest: 0 }
    expect(readYieldForm({ taxYear: 2025, boxes: zero })).toEqual({ kind: 'complete', form: { taxYear: 2025, ...zero } })
    expect(readYieldForm({ taxYear: 2025, boxes: { ...zero, taxFreeInterest: undefined } })).toEqual({ kind: 'refused', fields: { 'yield.taxFreeInterest': copy.errYieldFormBoxBlank } })
  })

  it('M41: one Save reports every refusal at once, each under its own box (a blank never hides the swap or the floor)', () => {
    const boxes = { ordinaryDividends: 6_500, qualifiedDividends: 22_000, capitalGainDistributions: 1_500, interest: 500, treasuryInterest: undefined, taxFreeInterest: 0, decemberBalance: 0 }
    expect(readYieldForm({ taxYear: 2025, boxes })).toEqual({
      kind: 'refused',
      fields: {
        'yield.treasuryInterest': copy.errYieldFormBoxBlank,
        'yield.qualifiedDividends': copy.errYieldFormQualifiedOverTotal,
        'yield.decemberBalance': slots.errYieldFormBalanceUnder('1'),
      },
    })
    // A cross-box rule waits for its own boxes: 1b over a blank 1a, or a blank balance, is the blank's refusal alone.
    expect(readYieldForm({ taxYear: 2025, boxes: { ...boxes, ordinaryDividends: undefined, decemberBalance: undefined } })).toEqual({
      kind: 'refused',
      fields: { 'yield.ordinaryDividends': copy.errYieldFormBoxBlank, 'yield.treasuryInterest': copy.errYieldFormBoxBlank, 'yield.decemberBalance': copy.errYieldFormBoxBlank },
    })
  })

  it('M41 in the drawer: the walk’s hurried form (1a and 1b swapped, box 3 blank) shows both refusals on the first Save, each under its box', () => {
    const { treasuryInterest: _blank, ...rest } = AE4
    const { dialog, model } = newAccount({ ...rest, ordinaryDividends: '5,000', qualifiedDividends: '6,000' })
    const before = model.getSnapshot().draft
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    const alerts = within(dialog).getAllByRole('alert')
    expect(alerts.map((a) => a.textContent)).toEqual([copy.errYieldFormQualifiedOverTotal, copy.errYieldFormBoxBlank])
    expect(within(dialog).getByLabelText(label('qualifiedDividends')).getAttribute('aria-describedby') ?? '').toContain(alerts[0]!.id)
    expect(within(dialog).getByLabelText(label('treasuryInterest')).getAttribute('aria-describedby') ?? '').toContain(alerts[1]!.id)
  })

  it('U8’s review: a refused form, then the kind changed to one that takes no form: no stale refusal at the top, Save goes through with no form; changed back, the boxes still carry what was refused', async () => {
    const { treasuryInterest: _blank, ...rest } = AE4
    const { dialog, model } = newAccount(rest)
    const before = model.getSnapshot().draft
    save(dialog)
    expect(model.getSnapshot().draft).toBe(before)
    expect(within(dialog).getByLabelText(label('treasuryInterest'))).toHaveAttribute('aria-invalid', 'true')
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindRothIra }))
    // The form is gone with the kind, and so is every word about it: nothing listed at the drawer's top, no alert at all.
    expect(within(dialog).queryByLabelText(label('treasuryInterest'))).toBeNull()
    expect(dialog.querySelector('[data-profile-drawer-errors]')).toBeNull()
    expect(within(dialog).queryByRole('alert')).toBeNull()
    // Back to brokerage: the box still holds the blank Save refused, and still says so under it.
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindBrokerage }))
    expect(within(dialog).getByLabelText(label('treasuryInterest'))).toHaveAttribute('aria-invalid', 'true')
    expect(dialog.querySelector('[data-profile-drawer-errors]')).toBeNull()
    // A Roth IRA saves with no form (the kind's keep-and-drop rule), the refusal never standing in the way.
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindRothIra }))
    save(dialog)
    const saved = model.getSnapshot().draft.enteredAccounts.at(-1)!
    expect(saved.kind).toBe('roth-ira')
    expect(saved).not.toHaveProperty('yieldForm')
  })

  it('M44 and M13: box 1b carries a standing hint, and the December balance box says where it comes from and what it is for', () => {
    const { dialog } = newAccount({})
    const hint = within(dialog).getByText(plain(copy.yieldFormQualifiedHelp))
    expect(within(dialog).getByLabelText(label('qualifiedDividends')).getAttribute('aria-describedby') ?? '').toContain(hint.id)
    const balanceHelp = within(dialog).getByText(slots.yieldFormBalanceHelp(Y - 1))
    expect(within(dialog).getByLabelText(label('decemberBalance')).getAttribute('aria-describedby') ?? '').toContain(balanceHelp.id)
  })

  it('M42 and M43: the tax year takes a row of its own, every box is row-aligned, and no code breaks at its hyphen or space', () => {
    const { dialog } = newAccount({})
    const year = within(dialog).getByRole('combobox', { name: copy.yieldFormTaxYearLabel })
    expect(year.closest('.wide\\:col-span-2'), 'the tax year spans the wide grid').not.toBeNull()
    for (const box of YIELD_BOXES) expect(within(dialog).getByLabelText(label(box)).closest('.grid-rows-subgrid'), box).not.toBeNull()
    // A word joiner holds each form's name together at its hyphen, a no-break space each "box 1a".
    for (const box of YIELD_BOXES.filter((b) => b !== 'decemberBalance')) {
      const words = yieldBoxLabel(box, Y - 1)
      expect(words, box).not.toMatch(/1099-|-(DIV|INT)|box /)
      expect(words.replace(/\u2060/g, ''), box).toMatch(/1099-(DIV|INT)/)
      expect(words, box).toMatch(/box\u00a0\d/)
    }
  })

  it('the tax year offers the two years before the year the balances are entered, the newer first', async () => {
    const { dialog } = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, at61)
    unfold(dialog)
    expect(within(dialog).getByRole('heading', { name: slots.yieldFormHeading(Y - 1) })).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: copy.yieldFormTaxYearLabel }))
    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual([String(Y - 1), String(Y - 2)])
  })

  it('an aged plan whose balances were entered in a later year takes that later year’s forms, saves, and reloads cleanly', async () => {
    const entered = Y + 2
    const { model } = profileStore(at61)
    render(
      <DrawerFor
        target={{ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }}
        model={model}
        open
        readOnly={false}
        onClose={() => {}}
        onClosed={() => {}}
        finalFocus={() => null}
        balancesYear={{ year: entered, enteredNow: true }}
      />,
    )
    const dialog = screen.getByRole('dialog')
    unfold(dialog)
    expect(within(dialog).getByRole('heading', { name: slots.yieldFormHeading(entered - 1) })).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: copy.yieldFormTaxYearLabel }))
    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual([String(entered - 1), String(entered - 2)])
    await user.keyboard('{Escape}')
    type(within(dialog).getByLabelText(copy.accountValueLabel), '480,000')
    type(within(dialog).getByLabelText(copy.classifierStockPct), '100')
    for (const [box, text] of Object.entries(AE4)) type(within(dialog).getByLabelText(plain(yieldBoxLabel(box as (typeof YIELD_BOXES)[number], entered - 1))), text)
    save(dialog)
    const saved = model.getSnapshot().draft
    expect(saved.enteredAccounts.at(-1)!.yieldForm?.taxYear).toBe(entered - 1)
    // Reload: the save gate's scenario through the codec and back to a draft.
    const ready = scenarioFromDraft(saved)
    if (!ready.ready) throw new Error(`[test setup] the save gate refused: ${JSON.stringify(ready)}`)
    const decoded = decodeScenario(encodeScenario(ready.scenario))
    if (!decoded.ok) throw new Error(`[test setup] the codec refused: ${JSON.stringify(decoded)}`)
    const hydrated = draftFromScenario(decoded.scenario as typeof ready.scenario)
    if (!hydrated.ok) throw new Error('[test setup] the draft refused')
    expect(hydrated.draft.enteredAccounts.at(-1)!.yieldForm).toEqual(saved.enteredAccounts.at(-1)!.yieldForm)
    // Reopened under the same frame, the saved year is the one shown.
    expect(accountFormFromDraft(hydrated.draft, { index: hydrated.draft.enteredAccounts.length - 1 }, entered, { year: entered, enteredNow: false }).yieldForm.taxYear).toBe(entered - 1)
  })

  it('the section shows on a brokerage account only; a kind changed away hides it (its stamps with it) and drops the saved form', async () => {
    const form = { taxYear: Y - 1, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 400, taxFreeInterest: 1_500, decemberBalance: 400_000 }
    const typed: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-typed', ownerIndex: 0, kind: 'brokerage', valueToday: 480_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, yieldForm: form }] }
    for (const kind of ['roth-ira', '401k', 'hsa'] as const) {
      cleanup()
      const { dialog } = renderDrawer({ kind: 'new-account', accountKind: kind, ownerIndex: 0 }, at61)
      expect(dialog.querySelector('[data-profile-section="yield-form"]'), kind).toBeNull()
    }
    cleanup()
    const { dialog, model } = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, typed)
    expect(dialog.querySelectorAll('[data-fact^="yieldForm."]')).toHaveLength(8)
    expect(within(dialog).getByLabelText(label('interest'))).toHaveValue('2,000')
    const user = userEvent.setup()
    await user.click(within(dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.kindRothIra }))
    expect(dialog.querySelector('[data-profile-section="yield-form"]')).toBeNull()
    expect(dialog.querySelectorAll('[data-fact^="yieldForm."]')).toHaveLength(0)
    save(dialog)
    const account = model.getSnapshot().draft.enteredAccounts[0]!
    expect(account.kind).toBe('roth-ira')
    expect(account).not.toHaveProperty('yieldForm')
  })

  it('a balance typed in the drawer keeps the form; every box cleared clears it (the estimate again)', () => {
    const form = { taxYear: Y - 1, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 400, taxFreeInterest: 1_500, decemberBalance: 400_000 }
    const typed: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-typed', ownerIndex: 0, kind: 'brokerage', valueToday: 480_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, yieldForm: form }] }
    let r = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, typed)
    type(within(r.dialog).getByLabelText(copy.accountValueLabel), '500,000')
    save(r.dialog)
    expect(r.model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ valueToday: 500_000, yieldForm: form })
    cleanup()
    r = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, typed)
    for (const box of YIELD_BOXES) type(within(r.dialog).getByLabelText(label(box)), '')
    expect(within(r.dialog).getByLabelText(label('interest')), 'the last figure cleared never folds the boxes under him').toBeInTheDocument()
    save(r.dialog)
    expect(r.model.getSnapshot().draft.enteredAccounts[0]).not.toHaveProperty('yieldForm')
  })

  it('Savings’ deposits facet shows no form and its Save keeps the saved one', () => {
    const form = { taxYear: Y - 1, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 400, taxFreeInterest: 1_500, decemberBalance: 400_000 }
    const typed: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-typed', ownerIndex: 0, kind: 'brokerage', valueToday: 480_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, yieldForm: form }] }
    const { dialog, model } = renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, typed)
    expect(dialog.querySelector('[data-profile-section="yield-form"]')).toBeNull()
    type(within(dialog).getByLabelText(copy.accountContributionLabel), '12,000')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ annualContribution: 12_000, yieldForm: form })
  })
})

/** His sit-down's note 17: his brokerage deposits come out of each paycheck, so a deposit takes the month or the year. The
 *  saved figures stay the year's: the engine and the legal limits read those. */
describe('deposits by the month or the year (his sit-down’s note 17)', () => {
  const withAccount = (over: object): ScenarioDraft => ({
    ...at61,
    enteredAccounts: [{ id: 'acct-d', ownerIndex: 0, kind: 'brokerage', valueToday: 50_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, ...over }],
  })
  const open = (start: ScenarioDraft) => renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, start)
  const save = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
  const month = () => screen.getByRole('radio', { name: copy.periodMonth })
  const year = () => screen.getByRole('radio', { name: copy.periodYear })

  it('opens on each year; by the month the digits stay, the line under the box says the year’s, and the year’s figure is what is saved', () => {
    const { dialog, model } = open(withAccount({ annualContribution: 500 }))
    expect(year()).toBeChecked()
    expect(within(dialog).getByText('That’s about $42 a month.')).toBeInTheDocument()
    expect(within(dialog).queryByText(copy.accountDepositPaychecks), 'he already chose each year').toBeNull()
    fireEvent.click(month())
    expect(within(dialog).getByLabelText(copy.accountContributionLabelMonth)).toHaveValue('500')
    expect(within(dialog).getByText('That’s $6,000 a year.')).toBeInTheDocument()
    expect(within(dialog).getByText(copy.accountDepositPaychecks)).toBeInTheDocument()
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ annualContribution: 6_000, depositPeriod: 'month' })
    // Reopened, it reads as typed; back to the year, the key is gone, never 'year' or undefined.
    cleanup()
    const again = open(model.getSnapshot().draft)
    expect(month()).toBeChecked()
    expect(within(again.dialog).getByLabelText(copy.accountContributionLabelMonth)).toHaveValue('500')
    fireEvent.click(year())
    save(again.dialog)
    const back = again.model.getSnapshot().draft.enteredAccounts[0]!
    expect(back.annualContribution).toBe(500)
    expect(back).not.toHaveProperty('depositPeriod')
  })

  it('one choice reads both of a 401(k)’s boxes, and the legal limit judges the year’s figure', () => {
    const { dialog, model } = open(withAccount({ kind: '401k', annualContribution: 1_000, employerMatchAnnual: 400 }))
    expect(within(dialog).getByRole('group', { name: copy.periodLegendBoth })).toBeInTheDocument()
    fireEvent.click(month())
    expect(within(dialog).getByLabelText(copy.accountMatchLabelMonth)).toHaveValue('400')
    type(within(dialog).getByLabelText(copy.accountContributionLabelMonth), '9,000')
    save(dialog)
    expect(within(dialog).getByRole('alert'), '$108,000 a year is over the limit').toBeInTheDocument()
    type(within(dialog).getByLabelText(copy.accountContributionLabelMonth), '1,000')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ annualContribution: 12_000, employerMatchAnnual: 4_800, depositPeriod: 'month' })
  })

  it('the legal limit’s own twelfth, typed to the cent, is no breach: $716.67 a month into a 50-plus IRA saves as $8,600.04', () => {
    const { dialog, model } = open(withAccount({ kind: 'traditional-ira' }))
    fireEvent.click(month())
    type(within(dialog).getByLabelText(copy.accountContributionLabelMonth), '717')
    save(dialog)
    expect(within(dialog).getByRole('alert'), '$8,604 a year is over').toBeInTheDocument()
    type(within(dialog).getByLabelText(copy.accountContributionLabelMonth), '716.67')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]!.annualContribution).toBeCloseTo(8_600.04, 2)
  })

  it('an account with no deposit keeps no period, and a Net Worth edit carries the one it has', () => {
    const none = open(withAccount({}))
    fireEvent.click(month())
    save(none.dialog)
    expect(none.model.getSnapshot().draft.enteredAccounts[0]).not.toHaveProperty('depositPeriod')
    cleanup()
    const held = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, withAccount({ annualContribution: 6_000, depositPeriod: 'month' }))
    type(within(held.dialog).getByLabelText(copy.accountValueLabel), '51,000')
    save(held.dialog)
    expect(held.model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ valueToday: 51_000, annualContribution: 6_000, depositPeriod: 'month' })
  })
})

/** An account's deposits from a later year on (schema version 45, lane savesteps). Alex is 61 in 2026, still working. */
describe('deposits from a later year on', () => {
  const withAccount = (over: object, start: ScenarioDraft = at61): ScenarioDraft => ({
    ...start,
    enteredAccounts: [{ id: 'acct-d', ownerIndex: 0, kind: '401k', valueToday: 50_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, ...over }],
  })
  const TODAY = { annualContribution: 10_000, employerMatchAnnual: 4_000 }
  const open = (start: ScenarioDraft) => renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, start)
  const press = (dialog: HTMLElement, name: string) => fireEvent.click(within(dialog).getByRole('button', { name }))
  const save = (dialog: HTMLElement) => press(dialog, copy.profileDrawerSave)
  const row = (dialog: HTMLElement, i = 0) => within(dialog.querySelectorAll<HTMLElement>('[data-deposit-step]')[i]!)
  const fill = (dialog: HTMLElement, i: number, year: string, own: string) => {
    press(dialog, copy.depositStepAdd)
    type(row(dialog, i).getByLabelText(copy.depositStepYearLabel), year)
    type(row(dialog, i).getByLabelText(copy.accountContributionLabel), own)
  }

  it('a rise opens the employer’s box with the figure before it; a lower deposit asks for it, and never carries it', () => {
    const { dialog, model } = open(withAccount(TODAY))
    fill(dialog, 0, '2030', '12,000')
    expect(row(dialog).getByLabelText(copy.accountMatchLabel)).toHaveValue('4,000')
    type(row(dialog).getByLabelText(copy.accountContributionLabel), '6,000')
    expect(row(dialog).getByLabelText(copy.accountMatchLabel)).toHaveValue('')
    expect(within(dialog).getByText(copy.depositStepSpent)).toBeInTheDocument()
    save(dialog)
    expect(row(dialog).getByRole('alert')).toHaveTextContent(copy.errDepositStepEmployer)
    type(row(dialog).getByLabelText(copy.accountMatchLabel), '1,500')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]!.depositSteps).toEqual([{ fromYear: 2030, annualContribution: 6_000, employerMatchAnnual: 1_500 }])
  })

  it('several are saved in order of year, each asked against the one before it, and open again as saved', () => {
    const { dialog, model, view } = open(withAccount(TODAY))
    fill(dialog, 0, '2032', '0')
    fill(dialog, 1, '2029', '12,000')
    type(row(dialog, 0).getByLabelText(copy.accountMatchLabel), '0')
    save(dialog)
    const saved = model.getSnapshot().draft
    expect(saved.enteredAccounts[0]!.depositSteps).toEqual([
      { fromYear: 2029, annualContribution: 12_000, employerMatchAnnual: 4_000 },
      { fromYear: 2032, annualContribution: 0, employerMatchAnnual: 0 },
    ])
    view.unmount()
    const again = open(saved)
    save(again.dialog)
    expect(again.model.getSnapshot().draft, 'nothing edited, nothing written').toBe(saved)
    press(again.dialog, slots.depositStepDelete(2032, 2))
    save(again.dialog)
    expect(again.model.getSnapshot().draft.enteredAccounts[0]!.depositSteps).toHaveLength(1)
    press(again.dialog, slots.depositStepDelete(2029, 1))
    save(again.dialog)
    expect(again.model.getSnapshot().draft.enteredAccounts[0], 'the last one deleted takes the list with it').not.toHaveProperty('depositSteps')
  })

  it('refused on its own box: no year, a year not after the plan’s first, the same year twice, no deposit; a row left blank is no change', () => {
    const { dialog, model } = open(withAccount(TODAY))
    fill(dialog, 0, '2026', '12,000')
    fill(dialog, 1, '2030', '')
    fill(dialog, 2, '2030', '13,000')
    fill(dialog, 3, '', '13,000')
    press(dialog, copy.depositStepAdd)
    save(dialog)
    const alerts = [0, 1, 2, 3, 4].map((i) => row(dialog, i).queryAllByRole('alert').map((a) => a.textContent))
    expect(alerts).toEqual([[expect.stringContaining('from 2027 to')], [copy.errDepositStepAmount], [copy.errDepositStepSameYear], [copy.errDepositStepYear], []])
    press(dialog, slots.depositStepDelete(undefined, 4))
    for (const i of [2, 1]) fireEvent.click(row(dialog, i).getByRole('button', { name: slots.depositStepDelete(2030, i + 1) }))
    type(row(dialog, 0).getByLabelText(copy.depositStepYearLabel), '2027')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]!.depositSteps).toEqual([{ fromYear: 2027, annualContribution: 12_000, employerMatchAnnual: 4_000 }])
  })

  it('a 2026 plan opened in January 2027: the limit, the refusal and the help name the plan’s own dollars, never today’s', () => {
    pinDay(NEW_YEAR_2027)
    try {
      const { dialog } = open(withAccount({ annualContribution: 10_000 }))
      fill(dialog, 0, '2030', '34,000')
      save(dialog)
      expect(within(dialog).getByRole('alert')).toHaveTextContent('In 2030, the deposits are over $33,200, in 2026 dollars.')
      expect(within(dialog).getByText('Enter each figure in full, in 2026 dollars. Each change holds until the next one, or until the main job ends.')).toBeInTheDocument()
      expect(row(dialog).getByText(/\$33,200 in 2030, in 2026 dollars/)).toBeInTheDocument()
    } finally {
      pinSeedDay()
    }
  })

  it('the year’s own limit stands under the row, and a figure over it is refused with the year and the limit', () => {
    // At 65 in 2030: (25,500 + 8,500) ÷ 1.0241 = 33,199.88.
    const { dialog, model } = open(withAccount({ annualContribution: 10_000 }))
    fill(dialog, 0, '2030', '34,000')
    expect(row(dialog).getByText(/^Alex can deposit up to \$33,200 in 2030, in 2026 dollars, across /)).toBeInTheDocument()
    save(dialog)
    expect(within(dialog).getByRole('alert')).toHaveTextContent('In 2030, the deposits are over $33,200, in 2026 dollars. That is the legal limit at that age.')
    type(row(dialog).getByLabelText(copy.accountContributionLabel), '33,200')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]!.depositSteps).toEqual([{ fromYear: 2030, annualContribution: 33_200 }])
  })

  it('by the month the digits stay and the year’s figure is saved; a balance edit carries the changes; a kind with no match drops its figure', () => {
    const steps = [{ fromYear: 2030, annualContribution: 12_000, employerMatchAnnual: 4_000 }]
    const { dialog, model, view } = open(withAccount({ ...TODAY, depositSteps: [{ fromYear: 2030, annualContribution: 1_000, employerMatchAnnual: 400 }] }))
    fireEvent.click(within(dialog).getByRole('radio', { name: copy.periodMonth }))
    expect(row(dialog).getByLabelText(copy.accountContributionLabelMonth)).toHaveValue('1,000')
    type(within(dialog).getAllByLabelText(copy.accountContributionLabelMonth)[0]!, '900')
    type(within(dialog).getAllByLabelText(copy.accountMatchLabelMonth)[0]!, '300')
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ annualContribution: 10_800, depositPeriod: 'month', depositSteps: [{ fromYear: 2030, annualContribution: 12_000, employerMatchAnnual: 4_800 }] })
    view.unmount()
    const held = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, withAccount({ ...TODAY, depositSteps: steps }))
    type(within(held.dialog).getByLabelText(copy.accountValueLabel), '51,000')
    save(held.dialog)
    expect(held.model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ valueToday: 51_000, depositSteps: steps })
    const d = withAccount({ ...TODAY, depositSteps: steps })
    const seed = accountFormFromDraft(d, { index: 0 })
    const res = buildAccountEdit(d, 0, seed, { ...seed, kind: 'brokerage', basis: 1 })
    expect(res.ok && res.draft.enteredAccounts[0]!.depositSteps).toEqual([{ fromYear: 2030, annualContribution: 12_000 }])
    const hsa = buildAccountEdit(d, 0, seed, { ...seed, kind: 'hsa', annualContribution: 1_000, steps: seed.steps.map((s) => ({ ...s, annualContribution: 2_000 })) })
    expect(hsa.ok && hsa.draft.enteredAccounts[0]!.depositSteps, 'a match never becomes the employer’s HSA deposit').toEqual([{ fromYear: 2030, annualContribution: 2_000 }])
  })

  it('the first-run card with only a later deposit is not blank', () => {
    const seed = accountFormFromDraft(at61, { kind: '401k', ownerIndex: 0 })
    expect(starterBlank(seed, seed)).toBe(true)
    expect(starterBlank({ ...seed, steps: [{ key: '0', fromYear: 2030, annualContribution: 6_000, employer: undefined, employerTypedAs: null }] }, seed)).toBe(false)
  })

  it('a rise the pay can’t cover is taken, and the drawer says the years, the worst of them, and that savings pay; a plan with no working cost says nothing', () => {
    const brokerage = (start: ScenarioDraft) => withAccount({ kind: 'brokerage', basis: 1, annualContribution: 0 }, start)
    const { dialog, model, view } = open(brokerage(at61))
    fill(dialog, 0, '2030', '1,000')
    expect(dialog.querySelector('[data-deposit-step-short]')).toBeNull()
    type(row(dialog).getByLabelText(copy.accountContributionLabel), '200,000')
    const said = dialog.querySelector('[data-deposit-step-short]')!.textContent!
    expect(said).toMatch(/^If you’re still working from 2030 through 2035, each year comes up short, by up to \$[\d,]+\. B9 draws that money from your savings\. B9 uses the pay you entered for each year/)
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]!.depositSteps).toHaveLength(1)
    view.unmount()
    const { workingYearCost: _w, ...none } = at61
    const early = open(brokerage(none))
    fill(early.dialog, 0, '2030', '200,000')
    expect(early.dialog.querySelector('[data-deposit-step-short]')).toBeNull()
  })
})

/**
 * THE DOLLAR SENTENCE (R14; the U6 fix round's M4, M5, M11, M12, M30): what the account would pay in a year at today's
 * balance, from the run's one producer. The estimate's expected figure is worked here by AE6's formula from the shipped
 * table's own rows (Σ share × sleeve yield; no tax-free interest), never by calling the producer; the typed one from AE4's
 * rates by hand (2.725%).
 */
describe('the drawer’s dollar sentence', () => {
  const sentenceOf = () => document.querySelector('[data-account-yield-sentence]')?.textContent ?? null
  const hundreds = (v: number) => formatMoney(Math.round(v / 100) * 100)
  const AE4_FORM = { taxYear: 2025, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 400, taxFreeInterest: 1_500, decemberBalance: 400_000 }
  const typedAt61: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-typed', ownerIndex: 0, kind: 'brokerage', valueToday: 480_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, yieldForm: AE4_FORM }] }

  it('on the estimate: the figure first, the mix it reads with its shares, and which way it misses (M4, M5)', () => {
    const r = renderDrawer({ kind: 'new-account', accountKind: 'brokerage', ownerIndex: 0 }, at61)
    expect(sentenceOf(), 'no balance yet: nothing to say').toBeNull()
    type(within(r.dialog).getByLabelText(copy.accountValueLabel), '900,000')
    expect(sentenceOf(), 'no mix yet: never an all-bond figure').toBeNull()
    type(within(r.dialog).getByLabelText(copy.classifierStockPct), '60')
    type(within(r.dialog).getByLabelText(copy.classifierBondPct), '35')
    type(within(r.dialog).getByLabelText(copy.classifierCashPct), '5')
    const rate = 0.6 * yieldTableStocks.value.yield + 0.35 * yieldTableBonds.value.yield + 0.05 * yieldTableCash.value.yield
    expect(sentenceOf()).toBe(slots.accountYieldEstimate({ amount: hundreds(900_000 * rate), mix: { stock: '60', bond: '35', cash: '5' } }))
    expect(sentenceOf()).toContain('5% cash. It can be too high or too low. It is usually too low for foreign-stock funds and funds that pay out gains.')
    // The shipped table (2026-12-01) puts it near R22's measured $20,724 for this mix (a sanity bound, not the pin).
    expect(900_000 * rate).toBeGreaterThan(15_000)
    expect(900_000 * rate).toBeLessThan(30_000)
  })

  it('an account invested unlike the rest: the sentence names the mix of all the accounts, never this one’s own (M5)', () => {
    // Copylaw's case: a $900,000 IRA at 100/0/0 beside a $900,000 brokerage account at 20/80/0 blends to 60/40/0.
    const d: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-ira', ownerIndex: 0, kind: 'traditional-ira', valueToday: 900_000, manualBlend: { kind: 'exact', stockPct: 100, bondPct: 0, cashPct: 0 } }] }
    const seed = accountFormFromDraft(d, { kind: 'brokerage', ownerIndex: 0 })
    const form: AccountDrawerForm = { ...seed, valueToday: 900_000, legs: { stock: '20', bond: '80', cash: '0' } }
    const rate = 0.6 * yieldTableStocks.value.yield + 0.4 * yieldTableBonds.value.yield
    const words = accountYieldSentence(d, 'new', seed, form)
    expect(words).toBe(
      slots.accountYieldEstimate({ amount: hundreds(900_000 * rate), mix: { stock: '60', bond: '40', cash: '0' } }),
    )
    expect(words).toContain('the mix of all your accounts: 60% stocks, 40% bonds and 0% cash.')
  })

  it('on the household’s own forms (M11; his sit-down’s note 11): the figure first, what the plan does with it, where it comes from (AE4: 2.725% × $480,000 = $13,080)', () => {
    renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, typedAt61)
    expect(sentenceOf()).toBe(
      'From your 2025 forms, this account pays about $13,100 a year at today’s balance. B9 counts any tax on it every year.',
    )
  })

  it('M12: a form partly typed or refused keeps a figure on screen, worded by what a refused Save leaves in the plan', () => {
    const seed = accountFormFromDraft(at61, { kind: 'brokerage', ownerIndex: 0 })
    const rate = 0.6 * yieldTableStocks.value.yield + 0.4 * yieldTableBonds.value.yield
    const estimate = hundreds(480_000 * rate)
    // No saved form: the account stays on the estimate, half-typed or refused.
    const partly: AccountDrawerForm = { ...seed, valueToday: 480_000, legs: { stock: '60', bond: '40', cash: '0' }, yieldForm: { ...seed.yieldForm, boxes: { ...seed.yieldForm.boxes, interest: 2_000 } } }
    expect(accountYieldSentence(at61, 'new', seed, partly)).toBe(slots.accountYieldPartialEstimate(estimate))
    const swapped: AccountDrawerForm = { ...partly, yieldForm: { taxYear: 2025, boxes: { ...AE4_FORM, ordinaryDividends: 5_000, qualifiedDividends: 6_000 } } }
    expect(accountYieldSentence(at61, 'new', seed, swapped)).toBe(slots.accountYieldPartialEstimate(estimate))
    // A saved form re-edited with a box cleared: a refused Save writes nothing, so the plan keeps the saved forms (never
    // "the plan uses the estimate"), with the estimate a blank form would use beside it.
    const savedSeed = accountFormFromDraft(typedAt61, { index: 0 })
    const cleared: AccountDrawerForm = { ...savedSeed, yieldForm: { ...savedSeed.yieldForm, boxes: { ...savedSeed.yieldForm.boxes, interest: undefined } } }
    const rate535 = 0.6 * yieldTableStocks.value.yield + 0.35 * yieldTableBonds.value.yield + 0.05 * yieldTableCash.value.yield
    const words = accountYieldSentence(typedAt61, 0, savedSeed, cleared)
    expect(words).toBe(slots.accountYieldPartialSaved(2025, '13,100', hundreds(480_000 * rate535)))
    expect(words).toMatch(/B9 keeps your saved 2025 forms/)
  })

  it('M12 in the drawer: the figure stays on screen through the refused Save', () => {
    const r = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, typedAt61)
    type(within(r.dialog).getByLabelText(plain(yieldBoxLabel('interest', 2025))), '')
    expect(sentenceOf()).toMatch(/^Until you enter every box and save, B9 keeps your saved 2025 forms: about \$13,100 a year/)
    fireEvent.click(within(r.dialog).getByRole('button', { name: copy.profileDrawerSave }))
    expect(within(r.dialog).getByRole('alert')).toHaveTextContent(copy.errYieldFormBoxBlank)
    expect(sentenceOf()).toMatch(/^Until you enter every box and save, B9 keeps your saved 2025 forms/)
  })

  it('a small account’s yield reads in whole dollars, and one that rounds to $0 says nothing (never "$0")', () => {
    const seed = accountFormFromDraft(at61, { kind: 'brokerage', ownerIndex: 0 })
    const small: AccountDrawerForm = { ...seed, valueToday: 1_000, legs: { stock: '100', bond: '', cash: '' } }
    const stock = yieldTableStocks.value.yield
    expect(accountYieldSentence(at61, 'new', seed, small)).toBe(
      slots.accountYieldEstimate({ amount: formatMoney(Math.round(1_000 * stock)), mix: { stock: '100', bond: '0', cash: '0' } }),
    )
    // $40 of stocks pays well under 50¢ a year (40 × the stock sleeve's yield): no sentence at all.
    expect(40 * stock, '[test setup] rounds to $0').toBeLessThan(0.5)
    expect(accountYieldSentence(at61, 'new', seed, { ...small, valueToday: 40 })).toBeNull()
  })

  it('not on any other kind', () => {
    renderDrawer({ kind: 'new-account', accountKind: 'roth-ira', ownerIndex: 0 }, at61)
    type(screen.getByLabelText(copy.accountValueLabel), '100,000')
    expect(sentenceOf()).toBeNull()
  })
})

describe('the inherited IRA’s drawer (the Act 5 plan’s U13)', () => {
  const seed = DEV_SEEDS.inherited
  const at = seed.enteredAccounts.findIndex((a) => a.kind === 'inherited-ira')

  it('editing its balance keeps every inherited fact', () => {
    const open = accountFormFromDraft(seed, { index: at })
    const res = buildAccountEdit(seed, at, open, { ...open, valueToday: 123_456 })
    const account = builtAccount(res, at)
    expect(account.valueToday).toBe(123_456)
    expect(account.inherited).toEqual(seed.enteredAccounts[at]!.inherited)
  })

  it('a new one shows its kind locked, “Who inherited it”, its questions, and no deposit field', () => {
    const { dialog } = renderDrawer({ kind: 'new-account', accountKind: 'inherited-ira', ownerIndex: 0 }, seed)
    expect(within(dialog).getByRole('combobox', { name: copy.profileKindLabel })).toHaveAttribute('data-disabled')
    expect(within(dialog).getByRole('combobox', { name: copy.inheritedHeirLabel })).toBeInTheDocument()
    expect(within(dialog).getByRole('group', { name: copy.inheritedTreatmentLegend })).toBeInTheDocument()
    expect(within(dialog).queryByLabelText(copy.accountContributionLabel)).toBeNull()
    expect(dialog.querySelector('[data-profile-section="deposits"]')).toBeNull()
  })

  it('a refused answer shows its words on its question at once, and Save writes no account', async () => {
    const { dialog, model } = renderDrawer({ kind: 'new-account', accountKind: 'inherited-ira', ownerIndex: 0 }, seed)
    await userEvent.click(within(within(dialog).getByRole('group', { name: copy.inheritedTreatmentLegend })).getByLabelText(copy.kindRothIra))
    expect(within(dialog).getByText(copy.inheritedRefuseRoth)).toBeInTheDocument()
    expect(within(dialog).getByText(copy.inheritedRefusedMeans), 'what the refusal means for his answer').toBeInTheDocument()
    expect(within(dialog).queryByRole('group', { name: slots.inheritedFromSpouseLegend('Alex') })).toBeNull()
    const before = model.getSnapshot().draft
    const form = { ...accountFormFromDraft(before, { kind: 'inherited-ira', ownerIndex: 0 }), valueToday: 50_000 }
    const res = buildAccountEdit(before, 'new', form, { ...form, inherited: { ...form.inherited, treatment: { value: 'roth', key: '' } } })
    expect(res).toEqual({ ok: false, fields: { treatment: copy.inheritedRefuseRoth } })
  })

  it('an answer that rules out a SAVED one never says the plan leaves it out: the plan still holds it as last saved', async () => {
    const { dialog } = renderDrawer({ kind: 'account', index: at, facet: 'holdings' }, seed)
    await userEvent.click(within(within(dialog).getByRole('group', { name: copy.inheritedTreatmentLegend })).getByLabelText(copy.kindRothIra))
    expect(within(dialog).getByText(copy.inheritedRefuseRoth)).toBeInTheDocument()
    expect(within(dialog).queryByText(copy.inheritedRefusedMeans)).toBeNull()
  })

  it('a Save with any answer blank is refused, naming each blank question, and writes nothing', () => {
    const { model } = profileStore(seed)
    const res = saveNew(model, 'inherited-ira', { valueToday: 50_000, legs: { stock: '60', bond: '40', cash: '0' } })
    expect(res.saved).toBe(false)
    if (res.saved) return
    expect(res.check.fields.treatment).toBe(copy.errInheritedAnswerRequired)
    expect(res.check.fields.leftTo).toBe(copy.errInheritedAnswerRequired)
    expect(model.getSnapshot().draft).toBe(seed)
  })

  it('every question answered on the served side saves the account with the facts the walk built', () => {
    const { model } = profileStore(seed)
    const y = seed.startCalendarYear
    const k = (value: string, key = '') => ({ value, key })
    const res = saveNew(model, 'inherited-ira', {
      valueToday: 80_000,
      legs: { stock: '60', bond: '40', cash: '0' },
      inherited: {
        treatment: k('traditional'), fromSpouse: k('no', '0'), heldAtDeath: k('own-ira'), ownerInherited: k('no'), named: k('named', '0'),
        ownerBirthYear: 1945, ownerDeathYear: 2024, disabledAtDeath: k('no', '0'), childUnder21AtDeath: k('no', '0'),
        movedInSince: k('no', String(y)), decemberBalance: 80_000, hasCustodianFigure: k('no'), sharedUnsplit: k('no', '2024'), takenThisYear: 0,
        // A 2024 death after the date: 2025's minimum and the death-year deadline are asked, keyed by the owner's dates.
        minimumsTaken: k('yes', '1945||2024||2025-2025'), deathYearTakenInTime: k('yes', '1945||2024|'), earlier: {}, leftTo: k('other-member', '0'),
      } as never,
    })
    expect(res, JSON.stringify(res)).toMatchObject({ saved: true })
    const added = model.getSnapshot().draft.enteredAccounts.at(-1)!
    expect(added.kind).toBe('inherited-ira')
    expect(added.inherited).toMatchObject({ ownerBirthYear: 1945, ownerDeathYear: 2024, askedYear: y, askedFigure: { kind: 'computed', decemberBalance: 80_000 }, leftTo: 'other-member', pace: { kind: 'law-minimum' } })
    expect(added).not.toHaveProperty('annualContribution')
  })
})

// His sit-down's note 29: a bank sends one figure, so a bank account's 1099 section asks two boxes, and the rest wait behind
// a button.
describe('a bank account’s 1099 section (note 29): the interest and the December balance, the other boxes one press away', () => {
  const Y = accountFormFromDraft(at61, { kind: 'brokerage', ownerIndex: 0 }).yieldTaxYears[0]
  const name = (box: (typeof YIELD_BOXES)[number]) => plain(yieldBoxLabel(box, Y))
  const bankOf = (yieldForm?: EnteredAccount['yieldForm']): ScenarioDraft => ({
    ...at61,
    enteredAccounts: [{ id: 'acct-bank', name: 'Checking', ownerIndex: 0, kind: 'brokerage', valueToday: 9_000, basis: 9_000, holdings: [{ kind: 'cash', valueToday: 9_000 }], ...(yieldForm !== undefined ? { yieldForm } : {}) }],
  })
  const TWO = { taxYear: Y, ordinaryDividends: 0, qualifiedDividends: 0, capitalGainDistributions: 0, interest: 45, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 9_000 }
  const open = (d: ScenarioDraft) => {
    const r = renderDrawer({ kind: 'account', index: 0, facet: 'holdings' }, d)
    const box = (b: (typeof YIELD_BOXES)[number]) => within(r.dialog).queryByLabelText(name(b))
    return {
      ...r,
      box,
      drawn: () => YIELD_BOXES.filter((b) => box(b) !== null),
      press: (label: string) => act(() => fireEvent.click(within(r.dialog).getByRole('button', { name: label }))),
      saved: () => r.model.getSnapshot().draft.enteredAccounts[0]!.yieldForm,
      sentence: () => r.dialog.querySelector('[data-account-yield-sentence]')?.textContent,
    }
  }

  it('two boxes and the bank’s own estimate; both typed save with the hidden boxes at 0', () => {
    const r = open(bankOf())
    expect(r.drawn()).toEqual(['interest', 'decemberBalance'])
    expect(r.dialog).toHaveTextContent(copy.yieldFormBankHelp)
    expect(r.dialog).toHaveTextContent(slots.yieldFormBankBalanceHelp(Y))
    // A lone bank account: the household's mix is all cash.
    expect(r.sentence()).toBe(slots.accountYieldEstimateBank(formatMoney(Math.round(9_000 * yieldTableCash.value.yield))))
    expect(r.dialog).not.toHaveTextContent('foreign-stock funds')
    type(r.box('interest')!, '45')
    type(r.box('decemberBalance')!, '9,000')
    expect(r.sentence()).toContain(`your ${Y} forms`)
    r.press(copy.profileDrawerSave)
    expect(r.saved()).toEqual(TWO)
  })

  it('one typed alone is refused on the other, in words that fit two boxes', () => {
    const r = open(bankOf())
    type(r.box('interest')!, '45')
    r.press(copy.profileDrawerSave)
    expect(r.saved()).toBeUndefined()
    expect(within(r.dialog).getByRole('alert')).toHaveTextContent(copy.errYieldFormBankBoxBlank)
    expect(r.box('decemberBalance')).toHaveAttribute('aria-invalid', 'true')
    expect(r.dialog).not.toHaveTextContent(copy.errYieldFormBoxBlank)
  })

  it('a saved two-box form reopens as two boxes: untouched it writes nothing, cleared in both it goes back to the estimate', () => {
    const before = bankOf(TWO)
    const same = open(before)
    expect(same.drawn()).toEqual(['interest', 'decemberBalance'])
    const at = same.model.getSnapshot().draft
    same.press(copy.profileDrawerSave)
    expect(same.model.getSnapshot().draft).toBe(at)
    cleanup()
    const r = open(before)
    type(r.box('interest')!, '')
    type(r.box('decemberBalance')!, '')
    r.press(copy.profileDrawerSave)
    expect(r.model.getSnapshot().draft.enteredAccounts[0]).not.toHaveProperty('yieldForm')
  })

  it('the button shows all seven, the hidden ones reading the 0 they counted as, moves focus to the first, and is gone; alone it holds nothing to save', () => {
    const blank = open(bankOf())
    blank.press(copy.yieldFormShowAll)
    expect(blank.drawn()).toEqual(YIELD_BOXES)
    expect(blank.box('ordinaryDividends')).toHaveFocus()
    expect(blank.box('ordinaryDividends')).toHaveValue('')
    expect(within(blank.dialog).queryByRole('button', { name: copy.yieldFormShowAll })).toBeNull()
    expect(unsavedBuffersHeld()).toBe(0)
    cleanup()
    const r = open(bankOf())
    type(r.box('interest')!, '45')
    r.press(copy.yieldFormShowAll)
    expect(r.box('interest')).toHaveValue('45')
    expect(r.box('ordinaryDividends')).toHaveValue('0')
    expect(r.box('decemberBalance')).toHaveValue('')
  })

  it('a form with a figure in another box (a money market’s 1099-DIV) opens in full, and stays full once that figure is typed to 0', () => {
    const r = open(bankOf({ ...TWO, ordinaryDividends: 300, interest: 0 }))
    expect(r.drawn()).toEqual(YIELD_BOXES)
    type(r.box('ordinaryDividends')!, '0')
    expect(r.drawn()).toEqual(YIELD_BOXES)
  })

  it('a brokerage account’s refused form changed to a bank account leaves no refusal on two blank boxes', async () => {
    const d: ScenarioDraft = { ...at61, enteredAccounts: [{ id: 'acct-b', ownerIndex: 0, kind: 'brokerage', valueToday: 9_000, basis: 9_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 } }] }
    const r = open(d)
    r.press(copy.yieldFormOpen)
    type(r.box('ordinaryDividends')!, '0')
    r.press(copy.profileDrawerSave)
    expect(r.box('interest'), '[test setup] refused on the blanks').toHaveAttribute('aria-invalid', 'true')
    const user = userEvent.setup()
    await user.click(within(r.dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: copy.bankAccountAdd }))
    expect(r.drawn()).toEqual(['interest', 'decemberBalance'])
    for (const b of ['interest', 'decemberBalance'] as const) expect(r.box(b), b).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('changed to another kind, it is the full form with its figures kept', async () => {
    const r = open(bankOf(TWO))
    const user = userEvent.setup()
    await user.click(within(r.dialog).getByRole('combobox', { name: copy.profileKindLabel }))
    await user.click(await screen.findByRole('option', { name: kindLabel('brokerage') }))
    expect(r.drawn()).toEqual(YIELD_BOXES)
    expect(r.box('interest')).toHaveValue('45')
    expect(r.box('decemberBalance')).toHaveValue('9,000')
  })
})

describe('a traditional IRA’s deposit: does he deduct it?', () => {
  const ira: EnteredAccount = { id: 'ira', ownerIndex: 0, kind: 'traditional-ira', ticker: 'VTI', valueToday: 1_000 }
  const open = (a: EnteredAccount) => renderDrawer({ kind: 'account', index: 0, facet: 'deposits' }, { ...at61, enteredAccounts: [a] })
  const asked = () => screen.queryByRole('group', { name: copy.depositDeductedQuestion })
  const save = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))

  it('asked once a deposit is typed, with nothing chosen and what B9 assumes; No is saved and says what it does', () => {
    const { dialog, model } = open(ira)
    expect(asked()).toBeNull()
    type(within(dialog).getByLabelText(copy.accountContributionLabel), '5,000')
    const group = within(asked()!)
    for (const r of group.getAllByRole('radio')) expect(r).not.toBeChecked()
    expect(within(dialog).getByText(copy.depositDeductedUnsaid)).toBeInTheDocument()
    fireEvent.click(group.getByRole('radio', { name: copy.profileNo }))
    expect(within(dialog).getByText(copy.depositDeductedNo)).toBeInTheDocument()
    save(dialog)
    expect(model.getSnapshot().draft.enteredAccounts[0]).toMatchObject({ annualContribution: 5_000, depositDeducted: false })
  })

  it('never asked of a deposit at work, a Roth IRA, or an account with no deposit', () => {
    for (const a of [{ ...ira, kind: '401k' as const, annualContribution: 5_000 }, { ...ira, kind: 'roth-ira' as const, annualContribution: 5_000 }, { ...ira, annualContribution: 0 }]) {
      cleanup()
      open(a)
      expect(asked(), a.kind).toBeNull()
    }
  })

  it('an account of the one who passed keeps the answer through an edit, for Undo', () => {
    const d: ScenarioDraft = { ...at61, passed: { personIndex: 0, year: at61.startCalendarYear, started: true }, enteredAccounts: [{ ...ira, annualContribution: 5_000, depositDeducted: false }] }
    const seed = accountFormFromDraft(d, { index: 0 })
    expect(builtAccount(buildAccountEdit(d, 0, seed, { ...seed, name: 'Old IRA' }), 0)).toMatchObject({ annualContribution: 5_000, depositDeducted: false })
  })
})

describe('the catch-up that must be Roth', () => {
  const plan = employerPlan2026.value
  const all = plan.electiveDeferral + catchUpForAge(58, 'employerPlan', contributionLimitsFor(2026))
  const high: ScenarioDraft = { ...date, people: [{ ...date.people[0], earnedIncomeReal: 200_000 }, date.people[1]!] }
  /** The first account's deposits, open. `balancesYear` absent: a plan never saved. */
  const opened = (d: ScenarioDraft, balancesYear?: { readonly year: number; readonly enteredNow: boolean }) => {
    render(<DrawerFor target={{ kind: 'account', index: 0, facet: 'deposits' }} model={profileStore(d).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} {...(balancesYear === undefined ? {} : { balancesYear })} />)
    const dialog = screen.getByRole('dialog')
    return {
      dialog,
      // The first box is today's; a dated change has one of its own under it.
      deposit: (to: number) => type(within(dialog).getAllByLabelText(copy.accountContributionLabel)[0]!, String(to)),
      line: () => dialog.querySelector('[data-deposit-roth-part]')?.textContent ?? null,
    }
  }

  it('said beside the deposit as it is typed, in the order the limit allows', () => {
    const { deposit, line } = opened(high)
    expect(line()).toBeNull()
    deposit(all)
    expect(line()).toBe(
      'If an employee earned over $150,000 at this job in 2025, $8,000 of the 2026 pre-tax deposits must be Roth. To enter that, lower the pre-tax deposits at work to $24,500 a year in all. After you save, add a Roth 401(k) under Profile → Net Worth. Give it a balance of $0, a mix, and a deposit of $8,000 a year.',
    )
    // The first step done, the second is still said.
    deposit(plan.electiveDeferral)
    expect(line()).toBe('If you lowered this deposit to make $8,000 a year Roth, one step is left. After you save, add a Roth 401(k) under Profile → Net Worth. Give it a balance of $0, a mix, and a deposit of $8,000 a year.')
  })

  it('by the month, the same two steps: a twelfth to the cent lands on the limit', () => {
    const { dialog, line } = opened({ ...high, enteredAccounts: [{ ...high.enteredAccounts[0]!, annualContribution: all, depositPeriod: 'month' }] })
    expect(line()).toContain('$8,000 of the 2026 pre-tax deposits')
    type(within(dialog).getByLabelText(copy.accountContributionLabelMonth), '2,041.67')
    expect(line()).toContain('to make $8,000 a year Roth')
  })

  it('any other cut is a cut: no new deposit is asked for', () => {
    const saved = (annualContribution: number): ScenarioDraft => ({ ...high, enteredAccounts: [{ ...high.enteredAccounts[0]!, annualContribution }] })
    const { deposit, line } = opened(saved(all))
    expect(line()).toContain('$8,000 of the 2026 pre-tax deposits')
    for (const to of [20_000, 12_000, 0]) {
      deposit(to)
      expect(line(), String(to)).toBeNull()
    }
    cleanup()
    // A slip of the keyboard, put back.
    const slip = opened(saved(20_000))
    slip.deposit(325_000)
    expect(slip.line(), 'never more than the law’s own catch-up').toContain('$8,000 of the 2026 pre-tax deposits')
    slip.deposit(20_000)
    expect(slip.line()).toBeNull()
  })

  it('where the forms can’t take the steps, it says what the law asks and stops', () => {
    const law = 'If an employee earned over $150,000 at this job in 2025, $8,000 of the 2026 pre-tax deposits must be Roth.'
    const full: ScenarioDraft = { ...high, enteredAccounts: [{ ...high.enteredAccounts[0]!, annualContribution: all }] }
    // Beside a dated change: a new Roth deposit would run on past it, over 2027's own limit.
    const dated = opened({ ...full, enteredAccounts: [{ ...full.enteredAccounts[0]!, depositSteps: [{ fromYear: 2027, annualContribution: 33_000 }] }] })
    expect(dated.line()).toBe(law)
    dated.deposit(plan.electiveDeferral)
    expect(dated.line()).toBeNull()
    cleanup()
    // A saved plan opened in January as it is: a new account's balance has to wait for the move.
    pinDay(NEW_YEAR_2027)
    try {
      const january = opened(full, { year: 2026, enteredNow: false })
      expect(january.line()).toBe(law)
      january.deposit(plan.electiveDeferral)
      expect(january.line()).toBeNull()
      cleanup()
      // A setup left open over New Year: the second step's balance would move the plan, and 2026's part can be over 2027's limit.
      expect(opened(full, undefined).line()).toBe(law)
    } finally {
      pinSeedDay()
    }
  })

  it('after the move to 2027 the steps still work, at 64 too, where 2026’s deposit is over the new limit', () => {
    // Born 1963: 63 in 2026, with that age's higher catch-up in full, and 64 in 2027.
    const at63: ScenarioDraft = {
      ...high,
      people: [{ ...high.people[0], birthYear: 1963, currentAge: 63 }, high.people[1]!],
      enteredAccounts: [{ ...high.enteredAccounts[0]!, annualContribution: 35_750 }],
    }
    const moved = movedToYear(at63, 2027, 'drawer')
    expect(moved.people[0].currentAge).toBe(64)
    pinDay(NEW_YEAR_2027)
    try {
      expect(opened(moved, { year: 2027, enteredNow: true }).line()).toBe(
        'If an employee earned over $155,000 at this job in 2026, $8,500 of the 2027 pre-tax deposits must be Roth. To enter that, lower the pre-tax deposits at work to $25,500 a year in all. After you save, add a Roth 401(k) under Profile → Net Worth. Give it a balance of $0, a mix, and a deposit of $8,500 a year.',
      )
      const { model } = profileStore(moved)
      const today = currentEpochDay()
      const seed = accountFormFromDraft(moved, { index: 0 })
      expect(saveEdit(model, (d) => buildAccountSave(d, 0, seed, { ...seed, annualContribution: 25_500 }, today, { saved: true }), ownAccountField(0)).saved).toBe(true)
      const roth = accountFormFromDraft(model.getSnapshot().draft, { kind: 'roth-401k', ownerIndex: 0 })
      const res = saveEdit(model, (d) => buildAccountSave(d, 'new', roth, { ...roth, valueToday: 0, legs: { stock: '60', bond: '40', cash: '0' }, annualContribution: 8_500 }, today, { saved: true }), ownAccountField(1))
      expect(res.saved).toBe(true)
    } finally {
      pinSeedDay()
    }
  })

  it('never under an account that takes none of those deposits', () => {
    const { dialog } = renderDrawer({ kind: 'new-account', accountKind: '403b', ownerIndex: 0 }, { ...high, enteredAccounts: [{ ...high.enteredAccounts[0]!, annualContribution: all }] })
    expect(dialog.querySelector('[data-deposit-roth-part]')).toBeNull()
  })

  it('what it says to do works: the deposit lowered first, then a Roth 401(k) with $0, a mix and only a deposit, and nothing is still needed', () => {
    const { model } = profileStore({ ...high, enteredAccounts: [{ ...high.enteredAccounts[0]!, annualContribution: all }] })
    const roth = { valueToday: 0, legs: { stock: '60', bond: '40', cash: '0' }, annualContribution: 8_000 } as const
    expect(saveNew(model, 'roth-401k', roth).saved, 'the limit covers both accounts').toBe(false)
    const seed = accountFormFromDraft(model.getSnapshot().draft, { index: 0 })
    expect(saveEdit(model, (d) => buildAccountEdit(d, 0, seed, { ...seed, annualContribution: plan.electiveDeferral }), ownAccountField(0)).saved).toBe(true)
    expect(saveNew(model, 'roth-401k', roth).saved).toBe(true)
    const after = model.getSnapshot().draft
    expect(after.enteredAccounts.at(-1)).toMatchObject({ kind: 'roth-401k', valueToday: 0, annualContribution: 8_000 })
    expect(missingRequiredFacts(after)).toEqual([])
    const deposits = buildDateInput(after)!.params.overlay!.accumulation!.contributionsByPerson[0]!
    expect([deposits.pretax![0], deposits.roth![0]]).toEqual([plan.electiveDeferral, 8_000])
  })
})
