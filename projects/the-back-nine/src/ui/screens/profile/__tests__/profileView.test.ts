import { describe, expect, it } from 'vitest'
import { ACCOUNT_KINDS } from '@shared/model'
import { kindLabel } from '@intake/accountKinds'
import { carriedPrices } from '@intake/marketplaceFigures'
import { formatMoney } from '@intake/moneyFormat'
import type { ScenarioDraft } from '@store/memoryModel'
import { asOfYear } from '@store/setupDraft'
import { workingYearCostStaleNote } from '@intake/workingYearLeftOver'
import { workingYearCostStaleness } from '@intake/workingYearQuote'
import { workingYearLeftOverShownState } from '@intake/intakeMap'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { DEV_SEEDS } from '../../../devSeeds'
import { enteredAccountName } from '../../../workbench/tableRun'
import { copy, slots } from '../../../copy'
import { cardIdOf, expensesView, familyView, goalsView, incomeView, leftOverValue, limitLines, netWorthView, savingsView, type AddMenuView, type DrawerTarget } from '../profileView'

/**
 * Profile → Family, Income, Savings and Net Worth's composer (Act 6 · RC13a; plan RC13's cards and test scenarios): the cards
 * keep B9's input order and the retired / working split, a read-only view carries no write action (plan 4.0), Net Worth
 * says "Invested accounts" and carries both stopgap lines word for word (retyped here by hand: a copy edit must move
 * this pin too), and the Add menus offer every account kind once.
 */

const retired = DEV_SEEDS.retired // two retired people, one traditional IRA
const working = DEV_SEEDS.date // Alex still working, Sam retired; a 401(k) and a Roth IRA by fund

const ids = (v: { readonly cards: readonly { readonly id: string }[] }) => v.cards.map((c) => c.id)
const leaves = (add: AddMenuView): DrawerTarget[] => add.items.flatMap((i) => ('items' in i ? i.items.map((l) => l.target) : [i.target]))

describe('Family', () => {
  it('the two people’s cards, then the home state; a retired person shows the age they stopped', () => {
    const v = familyView(retired)
    expect(ids(v)).toEqual(['person-0', 'person-1', 'state', 'heirs'])
    expect(v.cards[0]!.kind).toBe(copy.profileKindClient)
    expect(v.cards[1]!.kind).toBe(copy.profileKindCoClient)
    expect(v.cards[0]!.rows.find((r) => r.label === copy.profileRowWork)?.value).toBe('Stopped at 65')
    expect(familyView(working).cards[0]!.rows.find((r) => r.label === copy.profileRowWork)?.value).toBe(copy.workStatusWorking)
  })

  it('an unanswered home state says so and names what it means, never a default state', () => {
    const { retirementState: _none, ...noState } = retired
    expect(familyView(noState).cards[2]!.note).toBe(copy.profileStateUnanswered)
    expect(familyView({ ...retired, retirementState: 'PA' }).cards[2]!.note).toBe(copy.stateOptionPA)
  })
})

describe('Income', () => {
  it('a retired household: no Salary and no investment-income-while-working card, a Social Security card each', () => {
    expect(ids(incomeView(retired, false))).toEqual(['ss-0', 'ss-1', 'retired-income', 'tax-deductions'])
  })

  it('a working household: Salary for the working person only and when they stop, then Social Security, then the working-year income, then other income, in the walk’s order', () => {
    const withPension = {
      ...working,
      incomeStreams: [{ ownerIndex: 1, type: 'pension', annualRealToday: 12_000, startAge: 60, colaMode: 'real-flat', survivorPct: 0.5 } as const],
    }
    expect(ids(incomeView(withPension, false))).toEqual(['salary-0', 'later-stop', 'ss-0', 'ss-1', 'invest-0', 'income-0', 'retired-income', 'tax-deductions'])
  })

  it('Already started is drawn only once an earlier year held the start: each January, whoever starts that year has not yet', () => {
    const at = (socialSecurityClaimAge: number) => ({ ...retired, people: [{ ...retired.people[0], socialSecurityClaimAge }, retired.people[1]] as const })
    const age = retired.people[0].currentAge!
    expect(incomeView(at(age), false).cards[0]!.rows.map((r) => r.label), 'starts this year: the Starts row names it').toEqual([copy.profileRowMonthlyAtFra, copy.profileRowStarts])
    const v = incomeView(at(age - 1), false)
    expect(v.cards[0]!.rows.find((r) => r.label === copy.profileRowClaiming)?.value).toBe(copy.profileYes)
    expect(v.cards[1]!.rows.map((r) => r.label)).toEqual([copy.profileRowMonthlyAtFra, copy.profileRowStarts])
  })

  // Milestone 3's review, B7: unknown where either age is. No box asks it, so it is never "Not answered yet" (his
  // sit-down's note 42): the row isn't drawn.
  it('no Already started row when the claim age or the current age is unknown', () => {
    const { socialSecurityClaimAge: _c, ...noClaim } = retired.people[0]
    const { currentAge: _a, ...noAge } = retired.people[1]
    const v = incomeView({ ...retired, people: [noClaim, noAge] }, false)
    for (const c of v.cards) expect(c.rows.some((r) => r.label === copy.profileRowClaiming)).toBe(false)
  })

  // Milestone 3's review, X8: the card carries the start and end and the raise rule the deleted facts page printed.
  it('an other-income card says when it pays with its end, and how it keeps up with inflation; never "Now" past its end', () => {
    const age = retired.people[0].currentAge!
    const base = { ownerIndex: 0, type: 'pension', annualRealToday: 12_000, colaMode: 'real-flat', survivorPct: 0.5 } as const
    const card = (s: Record<string, unknown>) => {
      const c = incomeView({ ...retired, incomeStreams: [{ ...base, ...s } as never] }, false).cards.find((x) => x.id === 'income-0')!
      return { pays: c.rows.find((r) => r.label === copy.profileRowPays)?.value, raise: c.rows.find((r) => r.label === copy.profileRowAgainstInflation)?.value }
    }
    expect(card({ startAge: age - 2, endAge: 70 }).pays).toBe(`Now, through age 70`)
    expect(card({ startAge: age - 2 }).pays).toBe('Now, for life')
    expect(card({ startAge: age + 1 }).pays).toBe(`From age ${age + 1}, for life`)
    expect(card({ startAge: age + 1, endAge: age + 5 }).pays).toBe(`From age ${age + 1} through age ${age + 5}`)
    expect(card({ startAge: age - 6, endAge: age - 2 }).pays).toBe(`Ended at ${age - 2}`)
    // `currentAge` is the age reached in the plan's first year. "It pays now" is stored as that same age, so a start at it may be a
    // birthday still ahead, and an end one year back may still be that person's age today: neither line says "Now" or "Ended".
    const year = retired.startCalendarYear
    expect(card({ startAge: age }).pays).toBe(`In ${year} and after, for life`)
    expect(card({ startAge: age, endAge: age + 4 }).pays).toBe(`In ${year} and after, through age ${age + 4}`)
    expect(card({ startAge: age, endAge: age }).pays).toBe(`In ${year}, through age ${age}`)
    expect(card({ startAge: age - 6, endAge: age - 1 }).pays).toBe(`Through age ${age - 1}: B9 counts none from ${year}`)
    expect(card({ startAge: age }).raise).toBe(copy.incomeColaReal)
    expect(card({ startAge: age, colaMode: 'nominal-flat' }).raise).toBe(copy.incomeColaNominal)
    expect(card({ startAge: age, colaMode: 'fixed-pct', colaPct: 0.02 }).raise).toBe('Rises 2% a year')
  })

  it('the Add income menu offers every kind of other income; a read-only view has none', () => {
    const add = incomeView(working, false).add!
    // Gap 5's U4 (R1): an inheritance or gift is the last entry.
    expect(leaves(add).map((t) => (t.kind === 'new-income' ? t.type : t.kind))).toEqual(['pension', 'rental', 'alimony', 'annuity', 'other', 'new-one-time', 'new-home-sale'])
    expect(incomeView(working, true).add).toBeNull()
    // Milestone 3's review, X12's class: no door words where no Add menu is drawn.
    expect(incomeView(working, false).lines).toContain(copy.profileIncomeOtherNone)
    expect(incomeView(working, true).lines).toContain(copy.profileIncomeOtherNoneReadOnly)
    expect(incomeView(working, true).lines).not.toContain(copy.profileIncomeOtherNone)
  })
})

describe('Savings', () => {
  it('one card per account whose owner still works; a retired owner’s account carries no deposits', () => {
    expect(ids(savingsView(working, false))).toEqual(['account-0'])
    const card = savingsView(working, false).cards[0]!
    expect(card.rows.map((r) => r.label)).toEqual([copy.accountContributionLabel, copy.accountMatchLabel, slots.profileRowLimit(2026)])
  })

  it('nobody working: no cards, no Add menu, the line that says why', () => {
    const v = savingsView(retired, false)
    expect(v.cards).toEqual([])
    expect(v.add).toBeNull()
    expect(v.lines).toEqual([copy.profileSavingsNoneWorking])
  })

  // Milestone 3's review, round 2: "neither of you is working" only where both said retired.
  it('nobody working and a work status unanswered: the line names whose status is still needed on Family, never "neither of you is working"', () => {
    const { workStatus: _w, ...sam } = retired.people[1]
    expect(savingsView({ ...retired, people: [retired.people[0], sam] } as ScenarioDraft, false).lines).toEqual([slots.profileWorkUnanswered('Sam’s')])
    const { workStatus: _a, ...alex } = retired.people[0]
    expect(savingsView({ ...retired, people: [alex, sam] } as ScenarioDraft, false).lines).toEqual([slots.profileWorkUnanswered('Alex’s and Sam’s')])
  })

  it('read-only: no Add menu', () => {
    expect(savingsView(working, true).add).toBeNull()
  })

  // Milestone 3's review, X12: "Add one with Add account" only where the Add menu is drawn.
  it('a working household with no account of a working owner: the door words with an Add menu, none on a read-only tab', () => {
    const noAccounts = { ...working, enteredAccounts: [] }
    expect(savingsView(noAccounts, false).lines).toEqual([copy.profileSavingsNoAccounts])
    expect(savingsView(noAccounts, true).lines).toEqual([copy.profileSavingsNoAccountsReadOnly])
    expect(netWorthView(noAccounts, undefined, false).investment.empty).toBe(copy.profileNetWorthNoAccounts)
    expect(netWorthView(noAccounts, undefined, true).investment.empty).toBe(copy.profileNetWorthNoAccountsReadOnly)
  })

  it('the balances button: with an account, or on a plan behind the calendar even with none; never on a read-only tab', () => {
    const none = { ...working, enteredAccounts: [] }
    const shown = (d: ScenarioDraft, readOnly: boolean, behind: boolean) => netWorthView(d, undefined, readOnly, undefined, behind).balances !== null
    expect([shown(working, false, false), shown(none, false, false), shown(none, false, true)]).toEqual([true, false, true])
    expect([shown(working, true, true), shown(none, true, true)]).toEqual([false, false])
  })

  it('of two IRAs inherited in one year, one named by the household: the other needs no "(2 of 2)"', () => {
    const first = DEV_SEEDS.inherited.enteredAccounts.find((a) => a.kind === 'inherited-ira')!
    const pair = (name?: string): ScenarioDraft => ({
      ...DEV_SEEDS.inherited,
      enteredAccounts: [{ ...first, id: 'ira-1', ...(name === undefined ? {} : { name }) }, { ...first, id: 'ira-2' }],
    })
    const names = (d: ScenarioDraft) => d.enteredAccounts.map((a) => enteredAccountName(d, a))
    expect(names(pair()).map((n) => / \((\d) of 2\)$/.exec(n)?.[1])).toEqual(['1', '2'])
    const [named, other] = names(pair('Aunt’s IRA'))
    expect(named).toBe('Aunt’s IRA')
    expect(other).not.toMatch(/ of 2\)$/)
  })

  it('a named account reads by its name, with its kind in the line under it; a list of holdings is named line by line', () => {
    const [first] = retired.enteredAccounts
    const { manualBlend: _mix, ticker: _ticker, ...rest } = first!
    const d: ScenarioDraft = {
      ...retired,
      enteredAccounts: [{ ...rest, name: 'old job’s plan', holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 10 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 5 }, { kind: 'cash', valueToday: 1 }] }],
      tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'stocks' } },
    }
    const plain = netWorthView(retired, undefined, false).investment.rows[0]!
    const row = netWorthView(d, undefined, false).investment.rows[0]!
    expect(row.name).toBe('Old job’s plan')
    expect(row.meta).toBe(`${kindLabel(first!.kind)} · ${plain.meta}`)
    expect(row.detail).toBe('Holds VTI, ZZZQX and cash')
    // A kind whose own words say how it is taxed never says it twice.
    const owner = plain.meta.split(' · ')[1]!
    const metaOf = (kind: 'roth-ira' | 'brokerage') => netWorthView({ ...d, enteredAccounts: [{ ...d.enteredAccounts[0]!, kind }] }, undefined, false).investment.rows[0]!.meta
    expect(metaOf('roth-ira')).toBe(slots.profileAccountMeta(kindLabel('roth-ira'), owner))
    // "Brokerage account" doesn't, so its row does (his sit-down's note 41: one name in the menu, the drawer and the rows).
    expect(metaOf('brokerage')).toBe(`${kindLabel('brokerage')} · ${slots.profileAccountMeta(copy.investBucketTaxable, owner)}`)
    expect(netWorthView({ ...d, tickerClassifications: {} }, undefined, false).investment.rows[0]!.detail).toBe(copy.profileMixTickerNone)
  })
})

describe('Net Worth', () => {
  it('the plum band is "Invested accounts" and its total the entered balances’ sum, never "Total Net Worth"', () => {
    const v = netWorthView(working, undefined, false)
    expect(v.bandLabel).toBe('Invested accounts')
    expect(v.bandLabel).not.toMatch(/net worth/i)
    expect(v.total).toBe('$1,100,000')
    expect(v.investment.rows.map((r) => r.id)).toEqual(['account-0', 'account-1'])
    expect(v.investment.rows[0]!.detail).toMatch(/^Mix: the fund VTI \(/)
  })

  it('asks what his funds and any adviser cost while he has not said: never once answered, view only, or with no accounts', () => {
    const ask = (d: typeof retired, readOnly = false) => netWorthView(d, undefined, readOnly).costsAsk
    expect(ask(retired)).toEqual({ line: copy.ownCostsAsk, link: copy.ownCostsAskLink, target: { kind: 'own-rates', section: 'costs' } })
    expect([ask({ ...retired, investingCostPct: 0 }), ask({ ...retired, investingCostPct: 0.4 }), ask(retired, true), ask({ ...retired, enteredAccounts: [] })]).toEqual([null, null, null, null])
    // Opened from its line, the drawer belongs to no row, so none is dimmed.
    expect(cardIdOf({ kind: 'own-rates', section: 'costs' })).toBeNull()
  })

  it('a Savings card says what B9 assumes of an unanswered IRA deposit, and what part of a high earner’s may have to be Roth', () => {
    const date = DEV_SEEDS.date
    const [k401] = date.enteredAccounts
    const notes = (accounts: readonly object[], pay = 150_000) =>
      savingsView({ ...date, people: [{ ...date.people[0], earnedIncomeReal: pay }, date.people[1]!], enteredAccounts: accounts } as typeof date, false).cards.map((c) => c.note)
    const ira = { id: 'i', ownerIndex: 0, kind: 'traditional-ira', ticker: 'VTI', valueToday: 0, annualContribution: 5_000 }
    expect(notes([k401!, ira, { ...ira, depositDeducted: false }])).toEqual([undefined, copy.depositDeductedNote, undefined])
    expect(notes([{ ...k401!, annualContribution: 32_500 }], 150_001)).toEqual(['About $8,000 of the pre-tax deposits at work may have to be Roth.'])
    expect(notes([{ ...k401!, annualContribution: 32_500 }])).toEqual([undefined])
  })

  it('the stopgap line, word for word (the inherited IRA’s left when its drawer landed, U13)', () => {
    const v = netWorthView(retired, undefined, false)
    expect(v.notes.slice(1)).toEqual(['B9 doesn’t count your home, or any account you haven’t added.'])
    // A plan holding a figure for a home owned today: Balance Sheet's net worth counts it, so no line says B9 doesn't.
    const counted = ['Your invested accounts leave out your home. Net worth on Balance Sheet counts it. B9 doesn’t count any account you haven’t added.']
    expect(netWorthView(DEV_SEEDS.homesale, undefined, false).notes.slice(1)).toEqual(counted)
    expect(netWorthView({ ...retired, homeKept: { worthReal: 1, asOf: 20_810 } }, undefined, false).notes.slice(1)).toEqual(counted)
    // $0 says there is no home; a sale that has closed holds none either.
    expect(netWorthView({ ...retired, homeKept: { worthReal: 0, asOf: 20_810 } }, undefined, false).notes.slice(1)).toEqual([copy.snapshotInvestedStopgapNoHome])
    const closed = { ...DEV_SEEDS.homesale, oneTimeInflows: DEV_SEEDS.homesale.oneTimeInflows!.map((i) => ({ ...i, amountReal: 0, closed: true as const })) } as typeof retired
    expect(netWorthView(closed, undefined, false).notes.slice(1)).toEqual([copy.snapshotInvestedStopgapSale])
  })

  it('the Home kind: “Not entered” until it is, never $0; then one row with the day it was entered', () => {
    const blank = netWorthView(retired, undefined, false)
    expect([blank.home.total, blank.home.rows, blank.hasHome]).toEqual([copy.homeKeptBlank, [], false])
    const v = netWorthView({ ...retired, homeKept: { worthReal: 0, asOf: 20_810 } }, undefined, false)
    expect(v.home).toMatchObject({ total: '$0', empty: null, rows: [{ id: 'home-kept', balance: '$0', target: { kind: 'home-kept' } }] })
    expect(v.home.rows[0]!.entered).toContain('2026')
    expect(v.total).toBe(blank.total)
  })

  it('aged balances name the oldest one’s year, the one date a page can give for balances entered on different days', () => {
    expect(netWorthView(retired, 2025, false).notes[0]).toBe('Balances as you entered them. The oldest is from 2025.')
  })

  it('an account added on Savings with no balance yet reads "Not answered yet" on Net Worth, and the total leaves it out (note 27)', () => {
    const first = retired.enteredAccounts[0]!
    const { valueToday: _owed, ...owing } = first
    const view = netWorthView({ ...retired, enteredAccounts: [owing, first] }, undefined, false).investment
    expect(view.rows[0]!.balance).toBe(copy.profileNotAnswered)
    expect(view.rows[0]!.target).toEqual({ kind: 'account', index: 0, facet: 'holdings' })
    expect(view.total).toBe(netWorthView({ ...retired, enteredAccounts: [first] }, undefined, false).investment.total)
    expect(first.valueToday, '[non-vacuity] the other account holds dollars').toBeGreaterThan(0)
  })

  it('an account with no mix says the plan needs one', () => {
    const { manualBlend: _gone, ...bare } = retired.enteredAccounts[0]!
    expect(netWorthView({ ...retired, enteredAccounts: [bare] }, undefined, false).investment.rows[0]!.detail).toBe(copy.profileMixNone)
  })

  // His sit-down's note 41: the answer waits on a brokerage account's cost basis, and its row said nothing.
  it('a brokerage account with no cost basis says so on a line of its own; with one, or on another kind, nothing', () => {
    const owed = (a: Pick<ScenarioDraft['enteredAccounts'][number], 'kind' | 'basis'>) => {
      const d: ScenarioDraft = { ...retired, enteredAccounts: [{ id: 'a', ownerIndex: 0, valueToday: 250_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 }, ...a }] }
      return netWorthView(d, undefined, false).investment.rows[0]!.owed
    }
    expect(owed({ kind: 'brokerage' })).toBe(copy.profileBasisNone)
    expect(owed({ kind: 'brokerage', basis: 0 })).toBeUndefined()
    expect(owed({ kind: 'roth-ira' })).toBeUndefined()
  })

  // Each page's Add menu pinned to its own kinds (the Act 5 plan's KTD20: the hand list split per page). A kind added to
  // `ACCOUNT_KINDS` reds the first pin until Net Worth decides it, and the second until Savings does: Net Worth holds
  // every account, Savings only a kind that takes deposits (gap 3's inherited IRA sits on the first list alone).
  const kindsOf = (add: AddMenuView) => leaves(add).flatMap((t) => (t.kind === 'new-account' && t.bank !== true ? [t.accountKind] : []))
  // A bank account is the brokerage kind under its own name, so it stands beside the kinds and is never counted as one.
  const BANK = { kind: 'new-account', accountKind: 'brokerage', bank: true }
  it('the Add account menu offers every account kind exactly once, under the four tax treatments, then the inherited IRA as its own entry (U13), then Home, then Loan (gap 4’s U7); read-only has none', () => {
    const add = netWorthView(retired, undefined, false).add!
    expect(add.items.map((i) => i.label)).toEqual([
      copy.investBucketPretax,
      copy.investBucketRoth,
      copy.kindBrokerage,
      copy.bankAccountAdd,
      copy.investBucketHsa,
      copy.investBucketInherited,
      copy.homeKeptKind,
      copy.loanKind,
    ])
    expect(kindsOf(add).sort()).toEqual([...ACCOUNT_KINDS].sort())
    expect(add.items.find((i) => i.id === 'bank')).toMatchObject({ target: BANK })
    expect(leaves(add).filter((t) => t.kind !== 'new-account')).toEqual([{ kind: 'home-kept' }, { kind: 'new-loan' }])
    expect(netWorthView(retired, undefined, true).add).toBeNull()
    // Net Worth asks the whole account, its balance included (never the Savings drawer's what-goes-in alone).
    expect(leaves(add).filter((t) => t.kind === 'new-account' && t.onSavings === true)).toEqual([])
  })

  it('Savings’ Add account menu offers each kind that takes deposits exactly once (all seven today), under the same four groups', () => {
    const add = savingsView(working, false).add!
    expect(add.items.map((i) => i.label)).toEqual([copy.investBucketPretax, copy.investBucketRoth, copy.kindBrokerage, copy.bankAccountAdd, copy.investBucketHsa])
    expect(add.items.find((i) => i.id === 'bank')).toMatchObject({ target: BANK })
    expect(kindsOf(add).sort()).toEqual(['401k', '403b', 'brokerage', 'hsa', 'roth-401k', 'roth-ira', 'traditional-ira'])
    // Every account added here opens on what goes in; its balance waits for Net Worth (his sit-down's note 27).
    expect(leaves(add).every((t) => t.kind === 'new-account' && t.onSavings === true)).toBe(true)
  })
})

describe('the lines under a deposit', () => {
  it('an HSA says its limit is the family plan’s, and a Roth IRA that a high income lowers it; a 401(k) has the limit alone', () => {
    const lines = (kind: 'hsa' | 'roth-ira' | '401k') => limitLines(working, { kind, ownerIndex: 0 })
    expect(lines('hsa')).toEqual([expect.stringContaining('can deposit up to'), copy.profileLimitHsaFamily])
    expect(lines('roth-ira')).toEqual([expect.stringContaining('can deposit up to'), copy.profileLimitRothIncome])
    expect(lines('401k')).toHaveLength(1)
  })
})

describe('the card a drawer returns focus to', () => {
  it('a record’s own card; a new record’s card once it has landed', () => {
    expect(cardIdOf({ kind: 'account', index: 1, facet: 'holdings' })).toBe('account-1')
    expect(cardIdOf({ kind: 'new-account', accountKind: 'hsa' })).toBeNull()
    expect(cardIdOf({ kind: 'new-account', accountKind: 'hsa' }, 2)).toBe('account-2')
  })
})

describe('Expenses and Goals (RC13b)', () => {
  const ids = (cards: readonly { readonly id: string }[]) => cards.map((c) => c.id)

  it('a retired household: retirement expenses with medical inside, no working-years card; Goals with each stop age and Medicare, no money picture', () => {
    const d = DEV_SEEDS.retired
    expect(ids(expensesView(d).cards)).toEqual(['living'])
    const goals = goalsView(d, false)
    expect(ids(goals.cards)).toEqual(['retirement-0', 'retirement-1', 'mix-path', 'medicare', 'long-term-care', 'life-insurance'])
    // Build 1: a blank Long-term care card says no cost is counted; one person's cost is named, the other's row says none.
    const care = (x: typeof d) => goalsView(x, false).cards.find((c) => c.id === 'long-term-care')!
    expect([care(d).rows.map((r) => r.value), care(d).note]).toEqual([[copy.careRowNone, copy.careRowNone], copy.careCardBlankNote])
    const one = care({ ...d, longTermCareByPerson: [{ kind: 'home', yearlyCost: 80_080, years: 2 }, { kind: 'none' }] })
    expect(one.rows.map((r) => r.value)).toEqual([slots.careRowValue(copy.careKindHome, '80,080', 2), copy.careRowNone])
    expect('note' in one).toBe(false)
    const nursing = [{ kind: 'nursing-home', yearlyCost: 134_200, years: 2 }, { kind: 'none' }] as const
    expect(care({ ...d, longTermCareByPerson: nursing, careHomeChanges: { stopsLiving: true } }).rows.slice(2), 'the box has its own row').toEqual([{ label: copy.careRowBoxes, value: copy.careRowStops }])
    expect(care({ ...d, longTermCareByPerson: nursing }).rows).toHaveLength(2)
    expect(care({ ...d, longTermCareByPerson: [{ kind: 'none' }, { kind: 'none' }] }).note, 'their answer "none" reads as blank does').toBe(copy.careCardBlankNote)
    expect(goals.cards[0]!.rows[0]!.value).toBe(slots.profileStoppedAt(d.people[0].retirementAge!))
    expect(goals.cards[0]!.target, 'a Retirement card opens the person drawer: one home for the work status').toEqual({ kind: 'person', index: 0 })
  })

  it('Goals: Add offers a purchase, a card per purchase names what it costs and when, and one the plan never charges says so; read-only has no Add', () => {
    const d = { ...DEV_SEEDS.retired, purchases: [{ id: 'car', name: 'New car', year: 2031, amount: 40_000 }, { id: 'old', name: 'Old trip', year: 2020, amount: 9_000 }] }
    const goals = goalsView(d, false)
    expect(leaves(goals.add!)).toEqual([{ kind: 'new-purchase' }, { kind: 'new-home-sale' }])
    expect(goalsView(d, true).add).toBeNull()
    const [car, old] = ['purchase-car', 'purchase-old'].map((id) => goals.cards.find((c) => c.id === id)!)
    expect(car!.rows).toEqual([{ label: copy.purchaseRowWhen, value: slots.bpLineOnceIn('40,000', 2031) }])
    expect('note' in car!).toBe(false)
    expect(old!.note).toBe(slots.purchaseBeforePlan(d.startCalendarYear))
    expect(cardIdOf(car!.target)).toBe('purchase-car')
  })

  it('a working household: the working-years card first (W and the left-over answer) and the money picture; the quote and coverage under 65', () => {
    const d = DEV_SEEDS.date
    expect(ids(expensesView(d).cards)).toEqual(['working-cost', 'living'])
    const goals = goalsView(d, false)
    expect(ids(goals.cards)).toEqual(['retirement-0', 'retirement-1', 'retirement-hold', 'mix-path', 'health', 'medicare', 'long-term-care', 'life-insurance', 'money-picture'])
    expect(goals.cards[0]!.rows[0]!.value).toBe(copy.profileFindsDate)
    expect(goals.cards.find((c) => c.id === 'health')!.rows.map((r) => r.label)).toEqual([copy.profileRowPremium, copy.profileRowBenchmark, copy.profileRowCoverage])
    const picture = goals.cards.find((c) => c.id === 'money-picture')!
    expect(picture.target, 'the picture and its question, never the cost he answered on Expenses').toEqual({ kind: 'working-cost', pictureOnly: true })
    expect(picture.rows[0]!.label).toBe(slots.profileLeftOverIn(d.startCalendarYear))
  })

  // 2026-12-24: who has which cover, at what price, and the two answers behind the discount of the one who stopped.
  it('the health card names each person’s cover where it isn’t all marketplace cover, and shows the two prices only while someone needs them', () => {
    const rows = (d: ScenarioDraft) => goalsView(d, false).cards.find((c) => c.id === 'health')!.rows.map((r) => [r.label, r.value])
    const cobra = DEV_SEEDS.healthcobra
    const covers = cobra.health.preMedicareCoverByPerson!
    const alex = ['Alex’s cover', 'COBRA: $950 a month. Then marketplace cover.']
    const sam = ['Sam’s cover', 'A former employer’s plan: $420 a month']
    expect(rows(cobra)).toEqual([alex, sam, [copy.profileRowPremium, '$900 a month'], [copy.profileRowBenchmark, '$850 a month']])
    const nobody: ScenarioDraft = { ...cobra, health: { ...cobra.health, enrolledPremiumMonthlyToday: 0, preMedicareCoverByPerson: [{ kind: 'full-price' }, covers[1]!] } }
    expect(rows(nobody)).toEqual([['Alex’s cover', `Another plan at full price: ${copy.profileNotAnswered}`], sam])
    expect(goalsView(nobody, false).cards.find((c) => c.id === 'health')!.note, 'a leftover $0 price nobody uses is not called wrong').toBeUndefined()
    expect(rows(DEV_SEEDS.datesolo)).toEqual([
      ['Sam’s cover', copy.healthCoverMarketplace],
      [copy.profileRowPremium, '$1,100 a month'],
      [copy.profileRowBenchmark, '$1,000 a month'],
      [copy.profileRowCoverage, copy.employerCoverageOwn],
      [copy.profileRowCouldJoin, copy.healthCouldJoinNo],
      [copy.profileRowStoppedIncome, '$4,000 a year'],
    ])
    // They could join that plan: no discount to figure, so their income is not asked. The worker's plan is the one after work.
    const joins: ScenarioDraft = { ...DEV_SEEDS.datesolo, health: { ...DEV_SEEDS.datesolo.health, couldJoinPlanAtWork: true, preMedicareCoverByPerson: [{ kind: 'former-employer', premiumMonthlyToday: 0 }, { kind: 'marketplace' }] } }
    expect(rows(joins).map((r) => r[0])).toEqual(['Alex’s cover after work', 'Sam’s cover', copy.profileRowPremium, copy.profileRowBenchmark, copy.profileRowCoverage, copy.profileRowCouldJoin])
    expect(rows(joins)[0]![1]).toBe('A former employer’s plan: $0 a month')
  })

  // His sit-down's note 26: B9's prices are never shown as his, and an out-of-date list says so on the card that uses it.
  it('the health card says whose prices it shows, and from 2027-12-01 that B9’s list is out of date', () => {
    const typed = DEV_SEEDS.date.health
    const d: ScenarioDraft = { ...DEV_SEEDS.date, startCalendarYear: 2026, retirementState: 'NC', health: { ...typed, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, marketplaceArea: '37119' } }
    const card = (x: ScenarioDraft, day?: number) => goalsView(x, false, day).cards.find((c) => c.id === 'health')!
    const from = (x: ScenarioDraft) => card(x).rows.find((r) => r.label === copy.profileRowPricesFrom)?.value
    expect(from(d)).toBe('B9’s 2027 list, Mecklenburg County')
    expect(from({ ...d, health: { ...d.health, enrolledPremiumMonthlyToday: 1_500 } })).toBe('B9’s 2027 list, Mecklenburg County. The plan’s price is yours.')
    expect(from({ ...d, health: typed }), 'both typed: his own, as before').toBeUndefined()
    const due = epochDayFromIsoDate('2027-12-01')
    expect(card(d, due - 1).note).toBeUndefined()
    expect(card(d, due).note).toBe(slots.marketplacePricesOverdue(2027))
    // Note 39: a $0 kept from before the drawer refused one is named on the card.
    expect(card({ ...d, health: { ...d.health, enrolledPremiumMonthlyToday: 0 } }, due).note).toBe(copy.errHealthPriceZero)
  })

  // The yearly update: a plan moved to 2027 holds prices he typed for 2026, and the card shows what B9 works out from them.
  it('the health card of a plan moved to a later year shows the prices worked out for it, and says which year he entered them for', () => {
    const d: ScenarioDraft = asOfYear({ ...DEV_SEEDS.date, startCalendarYear: 2026, retirementState: 'NC' }, 2027)
    const card = (x: ScenarioDraft, day = epochDayFromIsoDate('2027-06-01')) => goalsView(x, false, day).cards.find((c) => c.id === 'health')!
    const typed = DEV_SEEDS.date.health.enrolledPremiumMonthlyToday!
    const now = carriedPrices(d)!
    expect(now.enrolled!, '[non-vacuity] the year moves the price').toBeGreaterThan(typed)
    expect(card(d).rows[0]!.value).toBe(slots.workbenchFactPerMonth(formatMoney(Math.round(now.enrolled!))))
    const [plan, benchmark] = [formatMoney(typed), formatMoney(DEV_SEEDS.date.health.slcspMonthlyToday!)]
    expect(card(d).note, 'his own figures, never the rows’').toBe(`For 2026, you entered $${plan} and $${benchmark} a month. The prices here are B9’s for 2027, worked out from yours.`)
    const one = { ...d, health: { ...d.health, slcspMonthlyToday: undefined, marketplaceArea: '37119' } }
    expect(card(one).note).toBe(`For 2026, you entered $${plan} a month for the plan you’d buy. Its price here is B9’s for 2027, worked out from yours.`)
    expect(card(one, epochDayFromIsoDate('2027-12-01')).note, 'B9’s list past due comes first').toBe(`${slots.marketplacePricesOverdue(2027)} ${card(one).note}`)
    expect(card({ ...DEV_SEEDS.date, startCalendarYear: 2026 }).note, 'a plan not moved says nothing').toBeUndefined()
  })

  it('and so does a plan off the marketplace: the row holds this year’s price, the note his own', () => {
    const card = (x: ScenarioDraft) => goalsView(x, false, epochDayFromIsoDate('2027-06-01')).cards.find((c) => c.id === 'health')!
    const both = DEV_SEEDS.healthcobra // Alex on COBRA at $950, then the marketplace; Sam on a former employer's plan at $420
    const d = asOfYear(both, 2027)
    expect(card(d).rows.slice(0, 2).map((r) => r.value)).toEqual([slots.profileCoverCobra('$1,070 a month'), slots.profileCoverPriced(copy.healthCoverFormer, '$473 a month')])
    const [plan, benchmark] = [d.health.enrolledPremiumMonthlyToday!, d.health.slcspMonthlyToday!].map(formatMoney)
    const covers = 'For 2026, you entered $950 a month for Alex’s cover and $420 a month for Sam’s cover. Their prices here are B9’s for 2027, worked out from yours.'
    expect(card(d).note).toBe(`${slots.profilePricesCarried({ from: 2026, to: 2027, plan: plan!, benchmark: benchmark! })} ${covers}`)
    // Nobody on the marketplace: a price left from before is on no row, so nothing says it.
    const [alex, sam] = both.people
    const former = both.health.preMedicareCoverByPerson![1]!
    const alone = asOfYear({ ...both, people: [{ ...alex, birthYear: 1962, currentAge: 64 }, sam], health: { ...both.health, preMedicareCoverByPerson: [{ kind: 'marketplace' }, former] } }, 2027)
    expect(card(alone).note).toBe('For 2026, you entered $420 a month for Sam’s cover. Its price here is B9’s for 2027, worked out from yours.')
    expect(card(both).note, 'a plan not moved says nothing').toBeUndefined()
  })

  // His sit-down's note 21: unanswered, the run adds none of the left over to savings, and the figure alone read as if it did.
  it('the money picture says whether the left over goes into savings: waiting with a note, then the answer with none', () => {
    const picture = (d: ScenarioDraft) => goalsView(d, false).cards.find((c) => c.id === 'money-picture')!
    const { workingYearLeftOver: _gone, ...unanswered } = DEV_SEEDS.datesaved
    expect(workingYearLeftOverShownState(unanswered), '[test setup]').toBe('absent')
    expect(picture(unanswered).rows[1]).toEqual({ label: copy.profileRowGoesToSavings, value: copy.profileNotAnswered })
    expect(picture(unanswered).note).toBe(copy.profileLeftOverWaiting)
    expect(workingYearLeftOverShownState(DEV_SEEDS.datesaved), '[test setup]').toBe('saved')
    expect(picture(DEV_SEEDS.datesaved).rows[1]!.value).toBe(leftOverValue(DEV_SEEDS.datesaved))
    expect(picture(DEV_SEEDS.datesaved).note).toBeUndefined()
  })

  it('while both work, each Retirement card opens the later-stop question and says who works on; the picture says where it stops', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.dip, laterStop: { personIndex: 1, years: 3, coversBoth: true } }
    const cards = goalsView(d, false).cards
    expect(cards[0]!.rows[0]!.value).toBe(copy.profileFindsDate)
    expect(cards[1]!.rows[0]!.value).toBe(slots.bpKeepsWorking(3, 'Alex'))
    for (const card of cards.slice(0, 2)) expect(card.target).toEqual({ kind: 'later-stop' })
    const answered = { ...d, workingYearLeftOver: { kind: 'spent' as const } }
    expect(workingYearLeftOverShownState(answered), '[test setup]').toBe('spent')
    expect(goalsView(answered, false).cards.find((c) => c.id === 'money-picture')!.note).toBe(slots.moneyPictureEnds('Sam'))
  })

  it('the working-years card: his own figure by the month and the year, as the retirement card prints it; the left-over row only once Goals has asked', () => {
    const { stateTaxReading } = DEV_SEEDS.dip.workingYearCost!
    const d: ScenarioDraft = {
      ...DEV_SEEDS.dip,
      workingYearLeftOver: { kind: 'spent' },
      workingYearCost: { kind: 'entered', amountReal: 60_000, premiumsReal: 6_000, entryPeriod: 'month', stateTaxReading },
    }
    expect(workingYearCostStaleness(d), '[test setup] his own figure, still standing').toBeNull()
    expect(workingYearLeftOverShownState(d), '[test setup] Goals has asked').toBe('spent')
    const card = expensesView(d).cards.find((c) => c.id === 'working-cost')!
    expect(card.rows.map((r) => r.label)).toEqual([copy.profileRowWorkingYear, copy.profileRowLeftOver])
    expect(card.rows[0]!.value).toBe('$5,000 a month ($60,000 a year)')
  })

  it('THE W GAP: a working household with no W reads so on its card, and the money picture says what it waits for', () => {
    const { workingYearCost: _w, ...noW } = DEV_SEEDS.date
    const w = expensesView(noW).cards.find((c) => c.id === 'working-cost')!
    expect(w.rows, 'one row, in the words every card uses for a blank').toEqual([{ label: copy.profileRowWorkingYear, value: 'Not answered yet' }])
    expect(w.note).toBe('Until you’ve both stopped working.')
    const picture = goalsView(noW, false).cards.find((c) => c.id === 'money-picture')!
    expect(picture.rows).toEqual([])
    expect(picture.note).toBe(copy.profileMoneyPictureNoW)
    expect(picture.target, 'no figure yet: the card asks for it').toEqual({ kind: 'working-cost' })
    // His sit-down's note 38: with the figure in, another missing fact never reopens the Expenses question.
    const noPrices = { ...DEV_SEEDS.date, health: { ...DEV_SEEDS.date.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, marketplaceArea: undefined } }
    const waiting = goalsView(noPrices, false).cards.find((c) => c.id === 'money-picture')!
    expect(waiting.rows, '[test setup] no picture without the prices').toEqual([])
    expect(waiting.target).toEqual({ kind: 'working-cost', pictureOnly: true })
  })

  // Milestone 3's review, X3: a stale W draws no ledger (it read "Left over in 2026: $16,985" where year 0 runs short).
  it('a STALE W (?seed=datesavedrisenshort): the money picture draws no rows, only the W drawer’s own stale words', () => {
    const d = DEV_SEEDS.datesavedrisenshort
    expect(workingYearCostStaleness(d), '[test setup] the seed’s W is stale').not.toBeNull()
    const picture = goalsView(d, false).cards.find((c) => c.id === 'money-picture')!
    expect(picture.rows).toEqual([])
    expect(picture.note).toBe(workingYearCostStaleNote(d))
    expect(picture.note).not.toContain('16,985')
    expect(picture.target, 'a figure to confirm: the card opens that question').toEqual({ kind: 'working-cost' })
  })

  it('a governing budget: the card gives the lines’ figure, with its tier split; a blank medical figure says the answer waits for it (beside one figure too)', () => {
    const d = DEV_SEEDS.budget
    const living = expensesView(d).cards.find((c) => c.id === 'living')!
    expect(living.rows[0]!.label).toBe(copy.profileRowSpending)
    expect(living.note).toMatch(/./)
    const blank = { ...d, health: { ...d.health, oopMedicalAnnual: undefined } }
    expect(expensesView(blank).cards.find((c) => c.id === 'living')!.rows[1]).toEqual({ label: copy.profileRowMedicalOnTop, value: copy.profileMedicalOwed })
    const retired = DEV_SEEDS.retired
    const medicalOf = (p: ScenarioDraft) => expensesView(p).cards.find((c) => c.id === 'living')!.rows[1]
    const one = { ...retired, health: { ...retired.health, oopMedicalAnnual: undefined } }
    expect(medicalOf(one)).toEqual({ label: copy.profileRowMedicalInside, value: copy.profileMedicalOwed })
    expect(medicalOf({ ...one, annualSpendingReal: undefined }), 'no spending yet: the spending is what the card owes').toEqual({ label: copy.profileRowMedicalInside, value: copy.profileNotAnswered })
  })

  // Gap 4's U8: a repeat charged in the first year makes the year-0 figures that year's, and the repeat inside is named.
  it('a repeat in the first year: the figure and the split say "in your first year", and the car inside them is named; none says "a year"', () => {
    const d = DEV_SEEDS.daterepeat
    const living = expensesView(d).cards.find((c) => c.id === 'living')!
    expect(living.rows[0]!.value).toBe(slots.workbenchFactSpendBudgetFirstYear('118,000'))
    expect(`${living.rows[0]!.label} ${living.rows[0]!.value}`, 'one name for the row, whichever way it was entered').toBe('Spending $118,000 in your first year')
    expect(living.note).toContain(slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 0))
    expect(living.note).toContain('In your first year, essential: about $')
    expect(living.note).not.toContain('a year.')
    expect(expensesView(DEV_SEEDS.budget).cards.find((c) => c.id === 'living')!.rows[0]!.value, 'no repeat: "a year" as before').toBe('$65,600 a year, including $6,000 of medical')
  })

  // U10's walk (b9-100, A-W2 and A-W10): under a budget the card's figure holds the out-of-pocket medical on top of the
  // lines, so it names it ("$41,600 + $18,000 ≠ $65,600" read as a sum that failed); no medical, no clause; one figure,
  // never (the medical is inside the figure the household typed). The survivor row says what its percent is of.
  it('the Living card names the medical a budget’s figure holds, and what the survivor’s percent is of', () => {
    const d = DEV_SEEDS.budget
    expect(d.health.oopMedicalAnnual, '[test setup] the budget seed’s medical').toBe(6_000)
    const rows = expensesView(d).cards.find((c) => c.id === 'living')!.rows
    expect(`${rows[0]!.label} ${rows[0]!.value}`).toBe('Spending $65,600 a year, including $6,000 of medical')
    const noMedical = { ...d, health: { ...d.health, oopMedicalAnnual: 0 } }
    expect(expensesView(noMedical).cards.find((c) => c.id === 'living')!.rows[0]!.value).toBe('$65,600 a year')
    expect(expensesView(DEV_SEEDS.floorceiling).cards.find((c) => c.id === 'living')!.rows[0]!.value).not.toContain('medical')
    expect(rows.map((r) => r.label)).toContain('Spending if one of you is on your own')
  })
})
