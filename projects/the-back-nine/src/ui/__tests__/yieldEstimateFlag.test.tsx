// @vitest-environment jsdom
/**
 * The estimate line (the yearly yield build's KTD11, R15, AE15; insight 100: words that name an action promise a
 * control). One flag per entered brokerage account with dollars and no 1099 form, from the run's one producer; its link
 * carries its door, and "Add them" opens THAT account's drawer at its form, in every state that draws a link. None where
 * every brokerage account is typed, none where there is none; on a read-only tab the line stays and no link draws (the
 * health tray's rule); an account named by id and gone since opens no drawer, never another account (`liveDoor`); and
 * never on Tax Strategies' Winner card in this build (Briggsy's call, the plan's Key Decisions).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { EnteredAccount, YieldFormV12 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../devSeeds'
import { copy, slots } from '../copy'
import { yieldEstimateFlags } from '../yieldEstimateFlag'
import { YieldEstimateLines } from '../screens/YieldEstimateLines'
import { DrawerFor, liveDoor } from '../screens/profile/drawerHost'
import { profileStore } from '../screens/profile/__tests__/profileStore'

afterEach(cleanup)

const base = DEV_SEEDS.date // Alex (index 0) and Sam (index 1)
const FORM: YieldFormV12 = { taxYear: 2025, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 400, taxFreeInterest: 1_500, decemberBalance: 400_000 }
const brokerage = (over: Partial<EnteredAccount>): EnteredAccount => ({
  id: 'acct-b',
  ownerIndex: 1,
  kind: 'brokerage',
  valueToday: 300_000,
  manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 },
  ...over,
})
const roth: EnteredAccount = { id: 'acct-r', ownerIndex: 0, kind: 'roth-ira', valueToday: 200_000, manualBlend: { kind: 'exact', stockPct: 100, bondPct: 0, cashPct: 0 } }
const withAccounts = (accounts: readonly EnteredAccount[]): ScenarioDraft => ({ ...base, enteredAccounts: [...accounts] })

describe('which readouts get a line: the producer’s accounts on the estimate', () => {
  const DOOR = { kind: 'account', index: 1, facet: 'holdings', section: 'yield-form', accountId: 'acct-b' } as const

  it('one untyped brokerage account with dollars: one line naming its owner, and a link to that account at its form', () => {
    const d = withAccounts([roth, brokerage({})])
    expect(yieldEstimateFlags(d, false)).toEqual([{ line: slots.yieldEstimateLine('Sam’s', null), add: { link: copy.yieldEstimateAdd, door: DOOR } }])
    expect(slots.yieldEstimateLine('your', null)).toContain('what your brokerage account pays')
  })

  it('a read-only tab keeps the line (the figure still rests on the estimate) and carries no link', () => {
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({})]), true)).toEqual([{ line: slots.yieldEstimateLine('Sam’s', null) }])
  })

  it('the account typed: no line; none entered, or one holding $0: no line', () => {
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({ yieldForm: FORM })]), false)).toEqual([])
    expect(yieldEstimateFlags(withAccounts([roth]), false)).toEqual([])
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({ valueToday: 0 })]), false)).toEqual([])
  })

  it('one typed and one untyped: only the untyped one is flagged; an account with no id is found by its place', () => {
    const { id: _none, ...noId } = brokerage({ ownerIndex: 0 })
    const flags = yieldEstimateFlags(withAccounts([brokerage({ yieldForm: FORM }), noId as EnteredAccount]), false)
    expect(flags.map((f) => f.add?.door)).toEqual([{ kind: 'account', index: 1, facet: 'holdings', section: 'yield-form' }])
    expect(flags[0]!.line).toBe(slots.yieldEstimateLine('Alex’s', null))
  })

  it('two of one owner’s brokerage accounts on the estimate: each line names its balance, so the two never read alike', () => {
    const flags = yieldEstimateFlags(withAccounts([brokerage({}), brokerage({ id: 'acct-b2', valueToday: 120_000 })]), false)
    expect(flags.map((f) => f.line)).toEqual([slots.yieldEstimateLine('Sam’s', '300,000'), slots.yieldEstimateLine('Sam’s', '120,000')])
    expect(flags[0]!.line).toContain('what Sam’s brokerage account holding $300,000 pays')
    // A typed twin still counts: the one untyped line names which account it is.
    expect(yieldEstimateFlags(withAccounts([brokerage({ yieldForm: FORM }), brokerage({ id: 'acct-b2', valueToday: 120_000 })]), false)[0]!.line).toBe(
      slots.yieldEstimateLine('Sam’s', '120,000'),
    )
  })
})

describe('“Add them” opens that account’s drawer at its form, and only that account', () => {
  it('the link sits with its line and hands over the flag’s own door', () => {
    const flags = yieldEstimateFlags(withAccounts([roth, brokerage({})]), false)
    const onOpen = vi.fn()
    render(<YieldEstimateLines flags={flags} onOpen={onOpen} />)
    const line = screen.getByText((_, el) => el?.getAttribute('data-yield-estimate') === '' && (el.textContent ?? '').startsWith(flags[0]!.line))
    fireEvent.click(within(line).getByRole('button', { name: copy.yieldEstimateAdd }))
    expect(onOpen).toHaveBeenCalledWith(flags[0]!.add!.door)
  })

  it('the door opens the account’s drawer with focus on its 1099 form’s heading, described by the dollar sentence', async () => {
    const d = withAccounts([roth, brokerage({})])
    const [flag] = yieldEstimateFlags(d, false)
    render(<DrawerFor target={flag!.add!.door} model={profileStore(d).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const dialog = screen.getByRole('dialog')
    const section = dialog.querySelector('[data-profile-section="yield-form"]')
    expect(section).not.toBeNull()
    expect(within(dialog).getByLabelText(copy.accountValueLabel)).toHaveValue('300,000')
    const heading = section!.querySelector('[data-yield-form-heading]')!
    await waitFor(() => expect(document.activeElement).toBe(heading))
    const sentence = section!.querySelector('[data-account-yield-sentence]')!
    expect(heading.getAttribute('aria-describedby')).toBe(sentence.id)
    // The form's help is read with every box.
    const help = within(dialog).getByText(copy.yieldFormHelp)
    for (const box of section!.querySelectorAll('input[inputmode="decimal"]')) expect(box.getAttribute('aria-describedby') ?? '').toContain(help.id)
  })

  it('the account moved in the live list since the readout read it: the door finds it by its id', () => {
    const [flag] = yieldEstimateFlags(withAccounts([roth, brokerage({})]), false)
    // An account added before it since: the stale index 1 now holds the new one.
    const live = withAccounts([roth, { ...roth, id: 'acct-new', valueToday: 5_000 }, brokerage({})])
    expect(liveDoor(flag!.add!.door, live.enteredAccounts)).toEqual({ ...flag!.add!.door, index: 2 })
    render(<DrawerFor target={flag!.add!.door} model={profileStore(live).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(within(screen.getByRole('dialog')).getByLabelText(copy.accountValueLabel)).toHaveValue('300,000')
  })

  it('the account deleted since: no drawer opens (never another account, never a new one), and the host is let go', async () => {
    const [flag] = yieldEstimateFlags(withAccounts([roth, brokerage({})]), false)
    // The stale index 1 now holds a different account, which must never open in its place.
    const live = withAccounts([roth, { ...roth, id: 'acct-other', valueToday: 7_000 }])
    expect(liveDoor(flag!.add!.door, live.enteredAccounts)).toBeNull()
    const { model } = profileStore(live)
    const onClose = vi.fn()
    const onClosed = vi.fn()
    render(<DrawerFor target={flag!.add!.door} model={model} open readOnly={false} onClose={onClose} onClosed={onClosed} finalFocus={() => null} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() => expect(onClosed).toHaveBeenCalled())
    expect(onClose).toHaveBeenCalledWith(null)
    expect(model.getSnapshot().draft).toBe(live)
    // A door with no id keeps its place; any other door passes unchanged.
    expect(liveDoor({ kind: 'account', index: 1, facet: 'holdings' }, live.enteredAccounts)).toEqual({ kind: 'account', index: 1, facet: 'holdings' })
    expect(liveDoor({ kind: 'medicare' }, live.enteredAccounts)).toEqual({ kind: 'medicare' })
  })
})

describe('where the line is drawn (KTD11): never on Tax Strategies’ Winner card in this build', () => {
  /** Every source file under src/ui (tests aside). */
  const SRC = join(__dirname, '..')
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n)
      if (statSync(p).isDirectory()) return n === '__tests__' ? [] : files(p)
      return /\.(ts|tsx)$/.test(n) ? [p] : []
    })
  const using = (word: RegExp) =>
    files(SRC)
      .filter((p) => word.test(readFileSync(p, 'utf8')))
      .map((p) => relative(SRC, p).replace(/\\/g, '/'))
      .sort()

  it('the flags are built only where the readouts’ runs are hosted, and drawn only by Health Care’s facts and Tax → Details', () => {
    expect(using(/yieldEstimateFlags\(/)).toEqual(['shell/Shell.tsx', 'yieldEstimateFlag.ts'])
    expect(using(/<YieldEstimateLines\b/)).toEqual(['screens/retirement/HealthCare.tsx', 'screens/tax/Details.tsx'])
    // The Winner card's files never reach the flag.
    for (const f of ['screens/tax/TaxStrategies.tsx', 'screens/tax/Strategies.tsx', 'screens/tax/strategiesView.ts', 'recommendationView.ts']) {
      expect(readFileSync(join(SRC, f), 'utf8'), f).not.toMatch(/yieldEstimate/)
    }
  })
})
