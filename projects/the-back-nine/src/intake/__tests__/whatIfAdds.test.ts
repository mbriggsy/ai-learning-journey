import { describe, expect, it } from 'vitest'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildOtherIncome, otherIncomeFormFrom } from '@ui/screens/profile/drawers/otherIncomeFields'
import type { EnteredAccount, WhatIfAccountV24, WhatIfIncomeStreamV24, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildDateInput } from '../intakeMap'
import { applyBundle } from '../whatIf'

/** The what-if tray's version-24 levers: who works past the first stop, a new income and a new account, each written on a copy. */
const YEAR = 2026
const dip = DEV_SEEDS.dip
const LATER = { personIndex: 1, years: 3, payReal: 20_000, coversBoth: false } as const
const later: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'later', laterStop: LATER } }
const stream: WhatIfIncomeStreamV24 = { id: 'income-new', ownerIndex: 0, type: 'pension', annualRealToday: 12_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0.5 }
const addIncome: WhatIfLeverV6 = { kind: 'new-income', stream }
const account: WhatIfAccountV24 = { id: 'acct-new', ownerIndex: 0, kind: 'brokerage', valueToday: 0, basis: 0, annualContribution: 1_000, manualBlend: { kind: 'exact', stockPct: 50, bondPct: 50, cashPct: 0 } }
const addAccount = (over: Partial<WhatIfAccountV24> = {}): WhatIfLeverV6 => {
  const { basis: _basis, ...rest } = account
  return { kind: 'new-account', account: (over.kind === undefined ? { ...account, ...over } : { ...rest, ...over }) as WhatIfAccountV24 }
}
const applied = (d: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): ScenarioDraft => {
  const out = applyBundle(d, bundle, YEAR)
  if (!out.ok) throw new Error(out.refusal.kind)
  return out.draft
}
const refusal = (d: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): string => {
  const out = applyBundle(d, bundle, YEAR)
  return out.ok ? 'applied' : out.refusal.kind
}
const retire = (d: ScenarioDraft, i: number): ScenarioDraft => ({ ...d, people: d.people.map((p, j) => (j === i ? { ...p, workStatus: 'retired' as const } : p)) as unknown as ScenarioDraft['people'] })

describe('later-stop', () => {
  it('writes the plan’s own field on the copy, and the run’s input reads it; "together" takes a plan’s later stop off', () => {
    const copied = applied(dip, [later])
    expect(copied.laterStop).toEqual(LATER)
    expect(copied).not.toHaveProperty('stopTogether')
    expect(buildDateInput(copied)?.laterStop).toEqual(LATER)
    const together = applied(copied, [{ kind: 'later-stop', choice: { kind: 'together' } }])
    expect(together).not.toHaveProperty('laterStop')
    expect(together.stopTogether).toBe(true)
    expect(buildDateInput(together)).toEqual(buildDateInput(dip))
  })

  it('is refused by name where one of them has stopped working', () => {
    expect(refusal(retire(dip, 1), [later])).toBe('later-stop-one-works')
  })
})

describe('new-income', () => {
  it('joins the end of the list with its id, and no id reaches the run', () => {
    const copied = applied(dip, [addIncome])
    expect(copied.incomeStreams.at(-1)).toEqual(stream)
    const { id: _id, ...bare } = stream
    expect(buildDateInput(copied)).toEqual(buildDateInput({ ...dip, incomeStreams: [...dip.incomeStreams, bare] }))
  })

  it('applied, then edited on the Income page, then run again: refused, never paid twice', () => {
    const plan = applied(dip, [addIncome])
    expect(refusal(plan, [addIncome])).toBe('income-already-there')
    const at = plan.incomeStreams.length - 1
    const seed = otherIncomeFormFrom(plan, { index: at })
    const edited = buildOtherIncome(plan, at, seed, { ...seed, annualRealToday: 15_000 })
    if (!edited.ok) throw new Error(JSON.stringify(edited.fields))
    expect(edited.draft.incomeStreams[at]).toMatchObject({ id: 'income-new', annualRealToday: 15_000 })
    expect(refusal(edited.draft, [addIncome])).toBe('income-already-there')
  })
})

describe('new-account', () => {
  it('joins the end of the list, and its deposit reaches the run', () => {
    const copied = applied(dip, [addAccount()])
    expect(copied.enteredAccounts.at(-1)).toEqual(account)
    const deposits = (d: ScenarioDraft) => JSON.stringify(buildDateInput(d)?.params.overlay?.accumulation)
    expect(deposits(copied)).not.toBe(deposits(dip))
  })

  it('is applied before a mix lever, whichever comes first in the bundle', () => {
    const mix: WhatIfLeverV6 = { kind: 'mix', stockPct: 20, bondPct: 80, cashPct: 0 }
    expect(applied(dip, [mix, addAccount()])).toEqual(applied(dip, [addAccount(), mix]))
  })

  it('is refused by name: an id the plan holds, an owner who stopped working, a second person’s HSA, deposits over the limit', () => {
    expect(refusal(applied(dip, [addAccount()]), [addAccount()])).toBe('account-already-there')
    expect(refusal(retire(dip, 0), [addAccount()])).toBe('new-account-owner-not-working')
    const hsa: EnteredAccount = { id: 'hsa-1', ownerIndex: 1, kind: 'hsa', valueToday: 500, manualBlend: account.manualBlend }
    const others = dip.enteredAccounts.filter((a) => a.kind !== 'hsa')
    expect(refusal({ ...dip, enteredAccounts: [...others, hsa] }, [addAccount({ kind: 'hsa' })])).toBe('new-account-second-hsa')
    expect(refusal(dip, [addAccount({ kind: 'roth-ira', annualContribution: 90_000 })])).toBe('deposits-over-limit')
  })
})
