// @vitest-environment jsdom
/**
 * The estimate line (the yearly yield build's KTD11, R15, AE15; insight 100: words that name an action promise a
 * control). One flag per entered brokerage account with dollars and no 1099 form, from the run's one producer; its link
 * carries its door, and "Add them" opens THAT account's drawer at its form, in every state that draws a link. None where
 * every brokerage account is typed, none where there is none; on a read-only tab the line stays and no link draws (the
 * health tray's rule); an account named by id and gone since opens no drawer, never another account (`liveDoor`); and
 * never on Tax Strategies' Winner card in this build (Briggsy's call, the plan's Key Decisions). Since the U6 fix round the
 * line quotes the drawer's own figure (M6, one derivation: `yieldDollars.ts`), and a typed account keeps a source line in
 * the same place, naming its forms' year and figure, with "Change them" to the same door (M10).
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
import { accountFormFromDraft, accountYieldSentence } from '../screens/profile/drawers/accountFields'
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

describe('which readouts get a line: the producer’s accounts, on the estimate or on their forms', () => {
  const DOOR = { kind: 'account', index: 1, facet: 'holdings', section: 'yield-form', accountId: 'acct-b' } as const
  // Hand-worked (never through the producer): the Roth's 100/0/0 on $200,000 and the brokerage account's 60/40/0 on
  // $300,000 blend to 76% stocks and 24% bonds; at the table's VTI and BND yields (`yieldTable.ts`, about 1.08% and 4.2%;
  // the shape gate keeps the table's own figures out of every other file) that is 1.831% a year, $5,494 on $300,000, $5,500 on the sentence's $100 grain. FORM pays 6,000 + 1,000 + 2,000 + 400 + 1,500 =
  // $10,900 on $400,000 (box 1b inside 1a), 2.725%, $8,175 on $300,000: $8,200.
  const ESTIMATE = '5,500'
  const TYPED = '8,200'

  it('one untyped brokerage account with dollars: one line naming its owner and the estimate’s figure, and a link to that account at its form', () => {
    const d = withAccounts([roth, brokerage({})])
    expect(yieldEstimateFlags(d, false)).toEqual([{ source: 'estimate', line: slots.yieldEstimateLine('Sam’s', null, ESTIMATE), add: { link: copy.yieldEstimateAdd, door: DOOR } }])
    expect(slots.yieldEstimateLine('your', null, ESTIMATE)).toContain('what your brokerage account pays in interest and dividends. That’s about $5,500 a year at today’s balance.')
  })

  it('a named account’s line says its name, with no balance beside it even where the owner has two', () => {
    const d = withAccounts([roth, brokerage({ name: 'Joint brokerage' }), brokerage({ id: 'acct-c', valueToday: 100_000 })])
    const [first, second] = yieldEstimateFlags(d, true).map((f) => f.line)
    expect(first).toContain('of what Joint brokerage pays in interest and dividends. That’s about $')
    expect(second).toContain('of what Sam’s brokerage account holding $100,000 pays in interest and dividends. That’s about $')
    // Two given one name are told apart by their balances.
    const same = withAccounts([roth, brokerage({ name: 'Joint' }), brokerage({ id: 'acct-c', ownerIndex: 0, name: 'Joint', valueToday: 100_000 })])
    const lines = yieldEstimateFlags(same, true).map((f) => f.line)
    expect(lines[0]).toContain('of what Joint holding $300,000 pays in interest and dividends. That’s about $')
    expect(lines[1]).toContain('of what Joint holding $100,000 pays in interest and dividends. That’s about $')
  })

  it('an unnamed bank account (a brokerage account that holds only cash) is called a bank account, never a brokerage', () => {
    const cash: Partial<EnteredAccount> = { holdings: [{ kind: 'cash', valueToday: 300_000 }] }
    const lineFor = (over: Partial<EnteredAccount>) => yieldEstimateFlags(withAccounts([roth, brokerage({ ...cash, ...over })]), true)[0]!.line
    expect(lineFor({})).toContain('of what Sam’s bank account pays in interest and dividends')
    expect(lineFor({ yieldForm: FORM })).toMatch(/^This counts the 2025 1099 forms of Sam’s bank account\./)
    expect(lineFor({ name: 'Rainy day' })).toContain('of what Rainy day pays')
  })

  it('the line’s figure is the drawer sentence’s own (M6: one derivation, so the two never disagree)', () => {
    const d = withAccounts([roth, brokerage({})])
    const seed = accountFormFromDraft(d, { index: 1 })
    expect(accountYieldSentence(d, 1, seed, seed)).toContain(`pays about $${ESTIMATE} a year`)
    expect(yieldEstimateFlags(d, false)[0]!.line).toContain(`about $${ESTIMATE} a year`)
    // The typed account: the line's figure is the drawer's typed sentence's.
    const typed = withAccounts([roth, brokerage({ yieldForm: FORM })])
    const typedSeed = accountFormFromDraft(typed, { index: 1 })
    expect(accountYieldSentence(typed, 1, typedSeed, typedSeed)).toContain(`pays about $${TYPED} a year`)
    expect(yieldEstimateFlags(typed, false)[0]!.line).toContain(`about $${TYPED} a year`)
  })

  it('a read-only tab keeps the line (the figure still rests on its source) and carries no link', () => {
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({})]), true)).toEqual([{ source: 'estimate', line: slots.yieldEstimateLine('Sam’s', null, ESTIMATE) }])
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({ yieldForm: FORM })]), true)).toEqual([{ source: 'typed', line: slots.yieldTypedLine('Sam’s', null, 2025, TYPED) }])
  })

  it('the account typed (M10): a source line in the same place naming its forms’ year and figure, with “Change them” to the same door; none entered, or one holding $0: no line', () => {
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({ yieldForm: FORM })]), false)).toEqual([
      { source: 'typed', line: slots.yieldTypedLine('Sam’s', null, 2025, TYPED), add: { link: copy.yieldTypedChange, door: DOOR } },
    ])
    expect(slots.yieldTypedLine('Sam’s', null, 2025, TYPED)).toBe(
      'This counts the 2025 1099 forms of Sam’s brokerage account. That’s about $8,200 a year in interest and dividends at today’s balance.',
    )
    expect(yieldEstimateFlags(withAccounts([roth]), false)).toEqual([])
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({ valueToday: 0 })]), false)).toEqual([])
    expect(yieldEstimateFlags(withAccounts([roth, brokerage({ valueToday: 0, yieldForm: FORM })]), false)).toEqual([])
  })

  it('one typed and one untyped: the estimate’s line first, then the typed one; an account with no id is found by its place', () => {
    const { id: _none, ...noId } = brokerage({ ownerIndex: 0 })
    const flags = yieldEstimateFlags(withAccounts([brokerage({ yieldForm: FORM }), noId as EnteredAccount]), false)
    expect(flags.map((f) => [f.source, f.add?.door])).toEqual([
      ['estimate', { kind: 'account', index: 1, facet: 'holdings', section: 'yield-form' }],
      ['typed', { kind: 'account', index: 0, facet: 'holdings', section: 'yield-form', accountId: 'acct-b' }],
    ])
    expect(flags[0]!.line).toMatch(/^This counts B9’s estimate of what Alex’s brokerage account pays in interest and dividends\. That’s about \$[\d,]+ a year/)
    expect(flags[1]!.line).toMatch(/^This counts the 2025 1099 forms of Sam’s brokerage account\. That’s about \$[\d,]+ a year/)
  })

  it('two of one owner’s brokerage accounts: each line names its balance, so the two never read alike', () => {
    const d = withAccounts([brokerage({}), brokerage({ id: 'acct-b2', valueToday: 120_000 })])
    const flags = yieldEstimateFlags(d, false)
    expect(flags.map((f) => f.line)).toEqual([
      slots.yieldEstimateLine('Sam’s', '300,000', flags[0]!.line.match(/about \$([\d,]+)/)![1]!),
      slots.yieldEstimateLine('Sam’s', '120,000', flags[1]!.line.match(/about \$([\d,]+)/)![1]!),
    ])
    expect(flags[0]!.line).toContain('of what Sam’s brokerage account holding $300,000 pays in interest and dividends. That’s about $')
    // A typed twin still counts: both lines name which account they are.
    const mixed = yieldEstimateFlags(withAccounts([brokerage({ yieldForm: FORM }), brokerage({ id: 'acct-b2', valueToday: 120_000 })]), false)
    expect(mixed.map((f) => f.line.match(/holding \$([\d,]+)/)?.[1])).toEqual(['120,000', '300,000'])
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

  it('a typed account’s line (M10): its own mark, and “Change them” hands over the same door; read-only, no link', () => {
    const flags = yieldEstimateFlags(withAccounts([roth, brokerage({ yieldForm: FORM })]), false)
    const onOpen = vi.fn()
    const { unmount } = render(<YieldEstimateLines flags={flags} onOpen={onOpen} />)
    expect(document.querySelector('[data-yield-estimate]')).toBeNull()
    const line = document.querySelector('[data-yield-typed]')!
    expect(line.textContent).toBe(`${flags[0]!.line} ${copy.yieldTypedChange}`)
    fireEvent.click(within(line as HTMLElement).getByRole('button', { name: copy.yieldTypedChange }))
    expect(onOpen).toHaveBeenCalledWith({ kind: 'account', index: 1, facet: 'holdings', section: 'yield-form', accountId: 'acct-b' })
    unmount()
    render(<YieldEstimateLines flags={yieldEstimateFlags(withAccounts([roth, brokerage({ yieldForm: FORM })]), true)} onOpen={onOpen} />)
    expect(document.querySelector('[data-yield-typed]')!.textContent).toBe(flags[0]!.line)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('“Change them” opens the typed account’s drawer at its form, the typed sentence above it', async () => {
    const d = withAccounts([roth, brokerage({ yieldForm: FORM })])
    const [flag] = yieldEstimateFlags(d, false)
    render(<DrawerFor target={flag!.add!.door} model={profileStore(d).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const section = screen.getByRole('dialog').querySelector('[data-profile-section="yield-form"]')!
    await waitFor(() => expect(document.activeElement).toBe(section.querySelector('[data-yield-form-heading]')))
    expect(section.querySelector('[data-account-yield-sentence]')!.textContent).toContain('this account pays about $8,200 a year')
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

describe('focus survives the Save: the link the drawer hands focus back to stays the focused link when its line turns typed (U8’s review)', () => {
  const twoAccounts = (typedFirst: boolean) =>
    withAccounts([brokerage({ ownerIndex: 0, ...(typedFirst ? { yieldForm: FORM } : {}) }), brokerage({ id: 'acct-b2', ownerIndex: 1, valueToday: 120_000 })])

  it('one account: the same button stays mounted and focused as “Add them” becomes “Change them”', () => {
    const before = withAccounts([roth, brokerage({})])
    const after = withAccounts([roth, brokerage({ yieldForm: FORM })])
    const { rerender } = render(<YieldEstimateLines flags={yieldEstimateFlags(before, false)} onOpen={() => {}} />)
    const link = screen.getByRole('button', { name: copy.yieldEstimateAdd })
    link.focus()
    rerender(<YieldEstimateLines flags={yieldEstimateFlags(after, false)} onOpen={() => {}} />)
    const changed = screen.getByRole('button', { name: copy.yieldTypedChange })
    expect(changed).toBe(link)
    expect(document.activeElement).toBe(link)
  })

  it('two accounts, the first one typed: its row moves below the other’s (estimates list first), and focus follows its link', () => {
    const { rerender } = render(<YieldEstimateLines flags={yieldEstimateFlags(twoAccounts(false), false)} onOpen={() => {}} />)
    const first = document.querySelector<HTMLButtonElement>('[data-yield-estimate-add="0"]')!
    first.focus()
    const flags = yieldEstimateFlags(twoAccounts(true), false)
    expect(flags.map((f) => [f.source, f.add!.door.index])).toEqual([
      ['estimate', 1],
      ['typed', 0],
    ])
    rerender(<YieldEstimateLines flags={flags} onOpen={() => {}} />)
    const moved = document.querySelector<HTMLButtonElement>('[data-yield-typed-change="0"]')!
    expect(moved).toBe(first)
    expect(document.activeElement).toBe(first)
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

  it('the flags are built only where the readouts’ runs are hosted, and drawn only by Health Care’s facts, Tax → Details, Tax → Calibration and Tax Estimate', () => {
    // Gap 6's U7: the tray's Roth row draws the estimated accounts' lines (no link) wherever either column fills to a line.
    expect(using(/yieldEstimateFlags\(/)).toEqual(['screens/retirement/trayView.ts', 'shell/Shell.tsx', 'yieldEstimateFlag.ts'])
    // Gap 6's U8: Calibration's lines are figured on the same taxable account's yield, so it carries the lines too (its
    // build spec's step 4), a tab beside the Winner card's, never inside it.
    expect(using(/<YieldEstimateLines\b/)).toEqual(['screens/retirement/HealthCare.tsx', 'screens/tax/Calibration.tsx', 'screens/tax/Details.tsx', 'screens/tax/Form1040.tsx', 'screens/tax/TaxEstimate.tsx'])
    // The Winner card's files never reach the flag.
    for (const f of ['screens/tax/TaxStrategies.tsx', 'screens/tax/Strategies.tsx', 'screens/tax/strategiesView.ts', 'recommendationView.ts']) {
      expect(readFileSync(join(SRC, f), 'utf8'), f).not.toMatch(/yieldEstimate/)
    }
  })
})
