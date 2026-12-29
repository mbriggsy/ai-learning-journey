// @vitest-environment jsdom
// First: the clock is a day in the seeds' own year before any module that reads it loads.
import { pinDay, pinSeedDay } from '@ui/__tests__/pinSeedClock'
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { isWorkingYearCostStale } from '@intake/workingYearQuote'
import { planForOne } from '@intake/planForOne'
import type { EnteredAccount, IncomeStream, LoanRecord, OneTimeGift, OneTimeHomeSale } from '@shared/model'
import { undoPassed } from '@shared/passed'
import type { PairDraft, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { scenarioFromDraft } from '../../../../scenarioFromDraft'
import { FOR_TWO } from '../../__tests__/forTwoWords'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import type { DrawerTarget } from '../../profileView'
import { TrayIncomeDrawer, TrayLoanDrawer } from '../../../retirement/TrayRecordDrawers'
import { accountFormFromDraft, buildAccountEdit, depositStepShortYears } from '../accountFields'
import { buildBalancesEdit } from '../balancesFields'
import { buildWorkInvest, workInvestFormFrom } from '../incomeFields'
import { buildLoan, loanFormFrom, wallMonth } from '../loanFields'
import { buildOtherIncome, otherIncomeFormFrom } from '../otherIncomeFields'

/**
 * Income, accounts, loans, deductions and Family once one of the two has passed, on the real drawers and the real store, for each
 * order. Alex, born 1960 (or 1969, still working), stands first; Sam, born 1961 (or 1969), second. The passing is in 2026, the
 * seeds' own year. Every figure is worked by hand beside its check.
 */
afterEach(cleanup)

const mark = <D extends ScenarioDraft>(d: D, personIndex: 0 | 1, more: object = {}): D => ({ ...d, passed: { personIndex, year: 2026, started: false, ...more } })
const BLEND = { kind: 'exact', stockPct: 100, bondPct: 0, cashPct: 0 } as const
const BONDS = { kind: 'exact', stockPct: 0, bondPct: 100, cashPct: 0 } as const
const INHERITED = { ownerBirthYear: 1938, ownerDeathYear: 2023, askedYear: 2026, askedFigure: { kind: 'computed', decemberBalance: 50_000 }, takenInAskedYear: 0, earlierWithdrawals: [], pace: { kind: 'law-minimum' } } as const

/** A couple with one record of each kind for each of them. */
const both = <T,>(f: (i: 0 | 1) => T): readonly T[] => [f(0), f(1)]
const BROKERAGE = (i: 0 | 1): EnteredAccount => ({ id: `brk-${i}`, ownerIndex: i, kind: 'brokerage', name: `Taxable ${i}`, valueToday: 100_000, basis: 60_000, manualBlend: BLEND })
const INHERITS = (i: 0 | 1, leftTo: 'other-member' | 'someone-else' = 'other-member'): EnteredAccount => ({ id: `inh-${i}`, ownerIndex: i, kind: 'inherited-ira', valueToday: 50_000, manualBlend: BONDS, inherited: { ...INHERITED, leftTo } })
const PENSION = (i: 0 | 1): IncomeStream => ({ ownerIndex: i, name: `Pension ${i}`, type: 'pension', annualRealToday: 12_000, startAge: 70, colaMode: 'real-flat', survivorPct: 0.5 })
const GIFT = (i: 0 | 1): OneTimeGift => ({ id: `gift-${i}`, kind: 'gift', name: `Gift ${i}`, year: 2030, amountReal: 40_000, heirIndex: i, leftTo: 'other-member' })
const LOAN = (owner: LoanRecord['owner']): LoanRecord => ({ id: `loan-${owner}`, name: `Loan ${owner}`, owner, balance: 30_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 579.98 })
const SALE = (year: number): OneTimeHomeSale => ({ id: 'sale', kind: 'homeSale', name: 'Home', year, amountReal: 100_000, soldForReal: 900_000, paidDollars: 100_000, mainHome: true })

const RETIRED: PairDraft = {
  ...(DEV_SEEDS.retired as PairDraft),
  enteredAccounts: [...both(BROKERAGE), ...both((i) => INHERITS(i))],
  incomeStreams: both(PENSION),
  oneTimeInflows: both(GIFT),
  loans: [LOAN('first'), LOAN('second'), LOAN('both')],
}
/** Both still working, each with a 401(k) that takes deposits now and other ones from 2030. */
const WORKING: PairDraft = {
  ...(DEV_SEEDS.dip as PairDraft),
  enteredAccounts: both((i) => ({ id: `work-${i}`, ownerIndex: i, kind: '401k', name: `Work ${i}`, valueToday: 100_000, manualBlend: BLEND, annualContribution: 8_000, employerMatchAnnual: 4_000, depositSteps: [{ fromYear: 2030, annualContribution: 10_000, employerMatchAnnual: 4_000 }] })),
  health: { ...DEV_SEEDS.dip.health, workingYearInvestmentByPerson: [1_000, 2_500] },
  loans: [LOAN('both')],
}

function open(draft: ScenarioDraft, target: DrawerTarget) {
  const { model } = profileStore(draft)
  render(<DrawerFor target={target} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  const dialog = screen.getByRole('dialog')
  return {
    dialog,
    text: () => dialog.textContent ?? '',
    draft: () => model.getSnapshot().draft,
    type: (label: string, value: string) => {
      const box = within(dialog).getByRole('textbox', { name: label })
      act(() => box.focus())
      fireEvent.change(box, { target: { value } })
      act(() => box.blur())
    },
    pick: (label: string) => act(() => fireEvent.click(within(dialog).getByRole('radio', { name: label }))),
    choose: async (label: string, option: string) => {
      const user = userEvent.setup({ advanceTimers: () => {} })
      await user.click(within(dialog).getByRole('combobox', { name: label }))
      await user.click(await screen.findByRole('option', { name: option }))
    },
    save: () => act(() => fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))),
  }
}
const asks = (w: ReturnType<typeof open>, label: string): boolean => w.text().includes(label)

describe.each([
  { late: 0 as const, left: 1 as const, name: 'Alex' },
  { late: 1 as const, left: 0 as const, name: 'Sam' },
])('$name has passed', ({ late, left, name }) => {
  const retired = mark(RETIRED, late)
  const working = mark(WORKING, late)

  const DRAWERS: readonly (readonly [string, ScenarioDraft, DrawerTarget])[] = [
    ...both((i) => ['a person', RETIRED, { kind: 'person', index: i }] as const),
    ...both((i) => ['Social Security', RETIRED, { kind: 'social-security', index: i }] as const),
    ...both((i) => ['a pension', RETIRED, { kind: 'income', index: i }] as const),
    ...both((i) => ['a gift', RETIRED, { kind: 'one-time', index: i }] as const),
    ...[0, 1, 2, 3].map((index) => ['an account', RETIRED, { kind: 'account', index, facet: 'holdings' }] as const),
    ...both((i) => ['deposits', WORKING, { kind: 'account', index: i, facet: 'deposits' }] as const),
    ...(RETIRED.loans ?? []).map((l) => ['a loan', RETIRED, { kind: 'loan', id: l.id }] as const),
    ['a home sale', { ...RETIRED, oneTimeInflows: [SALE(2028)] }, { kind: 'home-sale', index: 0 }],
    ['the state', WORKING, { kind: 'state' }],
    ['pay', WORKING, { kind: 'salary', index: left }],
    ['outside interest', WORKING, { kind: 'work-invest', index: left }],
    ['income left over', RETIRED, { kind: 'retired-income' }],
    ['deductions', { ...RETIRED, lossCarryover: { amount: 8_000, year: 2026 } }, { kind: 'tax-deductions' }],
    ['balances', RETIRED, { kind: 'balances' }],
    ['a new pension', RETIRED, { kind: 'new-income', type: 'pension' }],
    ['a new gift', RETIRED, { kind: 'new-one-time' }],
    ['a new sale', RETIRED, { kind: 'new-home-sale' }],
    ['a new loan', RETIRED, { kind: 'new-loan' }],
    ['a new account', WORKING, { kind: 'new-account', accountKind: 'brokerage' }],
    ['a new inherited IRA', RETIRED, { kind: 'new-account', accountKind: 'inherited-ira' }],
  ]

  it('no drawer speaks to two people', () => {
    let couples = 0
    for (const [which, d, target] of DRAWERS) {
      const w = open(mark(d, late), target)
      expect(w.text(), `${which} ${JSON.stringify(target)}`).not.toMatch(FOR_TWO)
      cleanup()
      if (FOR_TWO.test(open(d, target).text())) couples++
      cleanup()
    }
    // The couple's own drawers do, or the check above would pass on anything.
    expect(couples).toBeGreaterThan(12)
  })

  it('an edit of any record keeps every other fact as stored, and Undo gives the couple’s plan with that edit alone', () => {
    const rename = (d: PairDraft, target: DrawerTarget, label: string): { readonly marked: ScenarioDraft; readonly couples: ScenarioDraft } => {
      const after = [mark(d, late), d].map((plan) => {
        const w = open(plan, target)
        w.type(label, 'Renamed')
        w.save()
        const saved = w.draft()
        cleanup()
        return saved
      })
      return { marked: after[0]!, couples: after[1]! }
    }
    for (const i of [0, 1] as const) {
      for (const [d, target, label] of [
        [RETIRED, { kind: 'income', index: i }, copy.accountNameLabel],
        [RETIRED, { kind: 'one-time', index: i }, copy.oneTimeNameLabel],
        [RETIRED, { kind: 'account', index: i, facet: 'holdings' }, copy.accountNameLabel],
        [RETIRED, { kind: 'account', index: i + 2, facet: 'holdings' }, copy.accountNameLabel],
        [RETIRED, { kind: 'loan', id: i === 0 ? 'loan-first' : 'loan-second' }, copy.loanNameLabel],
        [WORKING, { kind: 'account', index: i, facet: 'holdings' }, copy.accountNameLabel],
      ] as const) {
        const { marked, couples } = rename(d, target, label)
        expect(JSON.stringify(couples), 'the edit landed').toContain('Renamed')
        expect(undoPassed(marked), JSON.stringify(target)).toEqual(couples)
      }
    }
  })

  it('their Social Security is a record: the start age is asked only where they had started', () => {
    // Born 1960 and 1961: the law's full retirement age is 67 for both.
    const box = slots.ssLateStartedAge(`${name}’s`)
    const not = open(retired, { kind: 'social-security', index: late })
    expect(asks(not, box) || asks(not, copy.ssClaimLabel)).toBe(false)
    expect(not.text()).toContain(`${name}’s full retirement age was 67.`)
    expect(not.text()).not.toContain(copy.ssStopEarlyNote)
    cleanup()
    // They had started at 64. In 2026 Alex was 66 and Sam 65, so 70 is an age neither reached.
    const started = mark({ ...RETIRED, people: RETIRED.people.map((p) => ({ ...p, socialSecurityClaimAge: 64 })) as unknown as PairDraft['people'] }, late, { started: true })
    const had = open(started, { kind: 'social-security', index: late })
    had.type(box, '70')
    had.save()
    expect(had.text()).toContain(slots.passedStartedAgeRange(late === 0 ? 66 : 65))
    had.type(box, '63')
    had.save()
    expect(had.draft().people[late]!.socialSecurityClaimAge).toBe(63)
    expect(planForOne(had.draft()).forOne?.record?.startedAge).toBe(63)
    cleanup()
    // A mark with its own age keeps the question on Family.
    expect(asks(open(mark(started, late, { started: true, startedAge: 62 }), { kind: 'social-security', index: late }), box)).toBe(false)
  })

  it('outside interest of theirs is counted with the one left’s, and said', () => {
    // $1,000 a year was entered for Alex and $2,500 for Sam.
    const theirs = late === 0 ? '$1,000' : '$2,500'
    expect(open(working, { kind: 'work-invest', index: left }).text()).toContain(slots.workInvestLate(theirs, name))
    cleanup()
    // Theirs stays as stored under a Save, even where their work status says they had stopped.
    const stopped = mark({ ...WORKING, people: WORKING.people.map((p, i) => (i === late ? { ...p, workStatus: 'retired' as const } : p)) as unknown as PairDraft['people'] }, late)
    const built = buildWorkInvest(stopped, left, workInvestFormFrom(stopped, left), { amount: 700, pick: 'yes', period: 'year' })
    expect(built.ok && built.draft.health.workingYearInvestmentByPerson).toEqual(late === 0 ? [1_000, 700] : [700, 2_500])
  })

  it('other income: theirs asks how much goes on, and a new one is the one left’s', () => {
    const w = open(retired, { kind: 'income', index: late })
    expect(asks(w, copy.incomeSurvivorLabelOne)).toBe(true)
    expect(w.text()).toContain(slots.incomeLateAge(name))
    cleanup()
    const own = open(retired, { kind: 'income', index: left })
    expect(asks(own, copy.incomeSurvivorLabel) || asks(own, copy.incomeSurvivorLabelOne) || asks(own, copy.incomeOwnerLegend)).toBe(false)
    cleanup()
    // Every box a new pension shows, filled. Nothing asked what keeps paying after the one left, so none of it does.
    const form = { ...otherIncomeFormFrom(retired, { type: 'pension' }), annualRealToday: 6_000, receivingNow: true, colaMode: 'real-flat' as const }
    const built = buildOtherIncome(retired, 'new', form, form)
    expect(built.ok && built.draft.incomeStreams[2]).toMatchObject({ ownerIndex: left, annualRealToday: 6_000, survivorPct: 0 })
    expect(built.ok && scenarioFromDraft(built.draft).ready).toBe(true)
    // The what-if's form has the same boxes, on a plan already for one.
    const one = planForOne(retired)
    const tried = buildOtherIncome(one, 'new', form, { ...form, ownerIndex: 0 })
    expect(tried.ok && tried.draft.incomeStreams.at(-1)).toMatchObject({ ownerIndex: 0, survivorPct: 0 })
  })

  it('a gift: a new one is the one left’s, and one of theirs that goes elsewhere adds nothing', () => {
    const w = open(retired, { kind: 'new-one-time' })
    expect(asks(w, copy.oneTimeWhoseLegend)).toBe(false)
    w.type(copy.oneTimeNameLabel, 'Mom’s estate')
    w.type(copy.oneTimeYearFieldLabel, '2031')
    w.type(copy.oneTimeAmountLabel, '20000')
    w.save()
    expect(w.draft().oneTimeInflows?.[2]).toMatchObject({ name: 'Mom’s estate', heirIndex: left, leftTo: 'someone-else' })
    expect(planForOne(w.draft()).oneTimeInflows).toHaveLength(3)
    expect(scenarioFromDraft(w.draft()).ready).toBe(true)
    cleanup()
    const theirs = open(retired, { kind: 'one-time', index: late })
    expect(theirs.dialog.querySelector('[data-one-time-readback]')).not.toBeNull()
    theirs.pick(copy.oneTimeLeftToNoOne)
    expect(theirs.dialog.querySelector('[data-one-time-readback]')).toBeNull()
    expect(theirs.text()).toContain(slots.leftElsewhere(name))
  })

  it('a home sold two years after says the law can leave out more than B9 does', () => {
    // The gain is over $500,000 in every year here. The run leaves out $500,000 in 2027, the year after, and $250,000 from 2028.
    const said = (year: number): string => {
      const text = open({ ...retired, oneTimeInflows: [SALE(year)] }, { kind: 'home-sale', index: 0 }).text()
      expect(text).toContain(slots.homeSalePaidLate({ mid: name, possessive: `${name}’s` }))
      cleanup()
      return text
    }
    const line = `The law can leave out up to $500,000 for 2 years after ${name} passed. B9 does that only through 2027, so this tax can be too high.`
    expect(said(2027)).toContain('$500,000 of the gain is left out')
    expect(said(2027)).not.toContain(line)
    expect(said(2028)).toContain('$250,000 of the gain is left out')
    expect(said(2028)).toContain(line)
    expect(said(2029)).not.toContain(line)
  })

  it('a dated sale takes the place of one only their care home counted, and never blocks', () => {
    const care = both((i) => (i === late ? { kind: 'nursing-home' as const, yearlyCost: 90_000, years: 2 } : { kind: 'none' as const }))
    const d: PairDraft = { ...RETIRED, oneTimeInflows: undefined, longTermCareByPerson: care, careHomeChanges: { homeSale: { amountReal: 1_000, soldForReal: 500_000, paidDollars: 100_000, mainHome: true } } }
    const add = (plan: ScenarioDraft) => {
      const w = open(plan, { kind: 'new-home-sale' })
      w.type(copy.oneTimeNameLabel, 'Home')
      w.type(copy.homeSaleYearFieldLabel, '2030')
      w.type(copy.homeSaleSoldForLabel, '500000')
      w.type(copy.homeSaleKeptLabel, '1000')
      w.type(copy.homeSalePaidLabel, '100000')
      const [main, rented] = [within(w.dialog).getAllByRole('radio', { name: copy.profileYes })[0]!, within(w.dialog).getAllByRole('radio', { name: copy.profileNo })[1]!]
      act(() => fireEvent.click(main))
      act(() => fireEvent.click(rented))
      w.save()
      const saved = w.draft()
      cleanup()
      return saved
    }
    expect(add(d).oneTimeInflows, 'a couple’s plan sells one home').toBeUndefined()
    const after = add(mark(d, late))
    expect(after.oneTimeInflows).toHaveLength(1)
    expect(after.careHomeChanges).toBeUndefined()
    expect(scenarioFromDraft(after).ready).toBe(true)
  })

  it('a new loan is the one left’s, in Profile and in the what-if tray', () => {
    const form = { ...loanFormFrom(undefined), name: 'Car', balance: 10_000, interestRate: 0.05, monthlyPayment: 400 }
    const saved = (d: ScenarioDraft) => {
      const built = buildLoan(d, undefined, 'new', loanFormFrom(undefined), form, wallMonth())
      return built.ok ? built.draft.loans?.at(-1)?.owner : built.fields
    }
    expect(saved(RETIRED)).toEqual({ owner: copy.errLoanOwner })
    expect(saved(retired)).toBe(left === 0 ? 'first' : 'second')
    expect(saved(planForOne(retired))).toBe('first')
    expect(asks(open(retired, { kind: 'loan', id: 'loan-both' }), copy.loanOwnerLegend)).toBe(false)
    cleanup()
    // The tray's forms open on the plan for one, and ask nobody whose it is.
    const tray = { open: true, editing: undefined, draft: planForOne(retired), pending: [], balancesYear: 2026, onClose: () => {}, onSave: () => {}, onDelete: () => {} }
    render(<TrayLoanDrawer {...tray} />)
    expect(screen.getByRole('dialog').textContent).not.toContain(copy.loanOwnerLegend)
    cleanup()
    render(<TrayIncomeDrawer {...tray} />)
    const income = screen.getByRole('dialog').textContent
    expect([copy.incomeOwnerLegend, copy.incomeSurvivorLabel, copy.incomeSurvivorLabelOne].filter((l) => income?.includes(l))).toEqual([])
  })

  it('their accounts take no deposit, keep the ones entered, and no limit of theirs refuses a Save', () => {
    // $60,000 is over any 401(k) limit for 2026: the couple's own Save refuses it, on a box a plan for one doesn't draw.
    const over = { ...WORKING, enteredAccounts: WORKING.enteredAccounts.map((a) => (a.ownerIndex === late ? { ...a, annualContribution: 60_000 } : a)) }
    const w = open(mark(over, late), { kind: 'account', index: late, facet: 'deposits' })
    expect(w.text()).toContain(slots.profileDepositsLate(name))
    expect(asks(w, copy.accountContributionLabel)).toBe(false)
    w.type(copy.accountNameLabel, 'Old plan')
    w.save()
    const kept = over.enteredAccounts[late]!
    expect(w.draft().enteredAccounts[late]).toEqual({ ...kept, name: 'Old plan' })
  })

  it('an account of theirs made the one left’s brings none of their deposits', async () => {
    const w = open(working, { kind: 'account', index: late, facet: 'deposits' })
    await w.choose(copy.profileOwnerLabel, copy.personYou)
    w.save()
    const { annualContribution, employerMatchAnnual, depositSteps, ownerIndex } = w.draft().enteredAccounts[late]!
    expect({ annualContribution, employerMatchAnnual, depositSteps, ownerIndex }).toEqual({ annualContribution: undefined, employerMatchAnnual: undefined, depositSteps: undefined, ownerIndex: left })
  })

  it('a deposit change is judged on one pay, not on two', () => {
    // Alex earns $75,000 and Sam $35,000. A working year costs the two $36,000: $20,000 of it, Home, one person still pays whole,
    // and 75% of the other $16,000 is $12,000, so it costs one $32,000. The one left puts $24,000 in from 2030, and the car loan
    // takes $6,960 in 2030, about $6,300 of today's. That is $62,300 before tax.
    //  - Sam alone: pay tax is 7.65% of $35,000, $2,678, and $35,000 less $24,000 leaves no income tax. $65,000 out of $35,000 is
    //    about $30,000 short.
    //  - Alex alone: $12,700 is left for tax. Pay tax is $5,738. Income tax on $51,000 and $3,500 of interest, less $16,100, is
    //    10% of $12,400 and 12% of $26,000, $4,360. Together $10,098, so no year is short.
    //  - The two together have $110,000, so none is short.
    const steps = [{ fromYear: 2030, annualContribution: 24_000, employerMatchAnnual: 4_000 }]
    const d: PairDraft = { ...WORKING, enteredAccounts: WORKING.enteredAccounts.map((a, i) => (i === left ? { ...a, depositSteps: steps } : a)) }
    const short = (plan: ScenarioDraft) => {
      const seed = accountFormFromDraft(plan, { index: left })
      return depositStepShortYears(plan, left, seed, seed)
    }
    expect(isWorkingYearCostStale(d), 'the figure for a working year is the plan’s own').toBe(false)
    expect(short(d)).toBeNull()
    // The health card saved for one, so its price is the one left's; and a survivor benefit from 67, 2036, past the picture's ten years.
    const one = short(mark(d, late, { survivorStartAge: 67, savedSince: { health: {} } }))
    if (left === 0) expect(one).toBeNull()
    else {
      expect(one?.first).toBe(2030)
      expect(one?.worst).toBeGreaterThan(29_000)
      expect(one?.worst).toBeLessThan(31_000)
    }
  })

  it('a brokerage account’s cost basis says it may reset, by one figure or by its lines', () => {
    for (const i of [0, 1] as const) {
      expect(open(retired, { kind: 'account', index: i, facet: 'holdings' }).text()).toContain(slots.accountBasisLate(name))
      cleanup()
    }
    const held = { ...BROKERAGE(left), holdings: [{ kind: 'fund' as const, ticker: 'VTI', valueToday: 100_000, basis: 60_000 }], manualBlend: undefined }
    expect(open({ ...retired, enteredAccounts: [held] }, { kind: 'account', index: 0, facet: 'holdings' }).text()).toContain(slots.accountBasisLate(name))
    cleanup()
    expect(open(retired, { kind: 'account', index: 2, facet: 'holdings' }).text()).not.toContain(slots.accountBasisLate(name))
  })

  it('an inherited IRA: who got theirs is asked, and the one left’s own saves without it', () => {
    const w = open(retired, { kind: 'account', index: 2 + late, facet: 'holdings' })
    expect(asks(w, slots.inheritedLeftToLegendOne(name))).toBe(true)
    w.pick(copy.inheritedSomeoneElse)
    expect(w.text()).toContain(slots.leftElsewhere(name))
    w.save()
    expect(planForOne(w.draft()).enteredAccounts.map((a) => a.id)).toEqual(['brk-0', 'brk-1', `inh-${left}`])
    cleanup()
    expect(asks(open(retired, { kind: 'account', index: 2 + left, facet: 'holdings' }), slots.inheritedLeftToLegend('you', true))).toBe(false)
    // A new one of the one left's: every question asked is answered, and the one not asked is saved for the couple's plan.
    const seed = accountFormFromDraft(retired, { index: 2 + left })
    const { leftTo: _unasked, ...answers } = seed.inherited
    const built = buildAccountEdit(retired, 'new', seed, { ...seed, inherited: answers })
    expect(built.ok && built.draft.enteredAccounts[4]?.inherited?.leftTo).toBe('someone-else')
    expect(built.ok && scenarioFromDraft(built.draft).ready).toBe(true)
  })

  it('an inherited IRA that went to someone else is in no mix, and a new year owes no balance for it', () => {
    // The brokerage account is all stocks. The inherited IRA, all bonds, is not B9's to count.
    const d = mark({ ...RETIRED, enteredAccounts: [BROKERAGE(left), INHERITS(late, 'someone-else')] }, late)
    const text = open(d, { kind: 'account', index: 0, facet: 'holdings' }).text()
    expect(text).toContain('100% stocks, 0% bonds')
    cleanup()
    const inJanuary = Math.floor(Date.UTC(2027, 0, 15) / 86_400_000)
    pinDay(inJanuary)
    const move = open(d, { kind: 'balances' }).text()
    pinSeedDay()
    cleanup()
    expect(move).toContain(slots.balancesMoveTitle(2027))
    expect(move).toContain(slots.leftElsewhere(name))
    expect(move).not.toMatch(FOR_TWO)
    const built = buildBalancesEdit(d, { '0:value': 110_000 }, inJanuary)
    expect(built.ok && built.draft.startCalendarYear).toBe(2027)
    const couples = buildBalancesEdit(undoPassed(d), { '0:value': 110_000 }, inJanuary)
    expect(couples.ok ? {} : couples.fields).toEqual({ '1:value': copy.errBalancesEveryBalance })
  })

  it('deductions: an old loss is quoted as entered, and care is asked for the one left alone', () => {
    // $8,000 was entered for 2025. The plan starts in 2026, so none of it counts, and it was never $4,000.
    const care = (who: 0 | 1) => both((i) => (i === who ? { kind: 'home' as const, yearlyCost: 60_000, years: 2 } : { kind: 'none' as const }))
    const d = { ...RETIRED, lossCarryover: { amount: 8_000, year: 2025 }, taxDeductions: { medical: true as const, care: true as const } }
    const theirs = open(mark({ ...d, longTermCareByPerson: care(late) }, late), { kind: 'tax-deductions' })
    expect(theirs.text()).toContain('$8,000 for 2025')
    expect(asks(theirs, copy.taxDeductionsCare)).toBe(false)
    cleanup()
    expect(asks(open(mark({ ...d, longTermCareByPerson: care(left) }, late), { kind: 'tax-deductions' }), copy.taxDeductionsCare)).toBe(true)
  })

  it('the state asks for tax on pay only while the one left works', () => {
    const says = (d: ScenarioDraft): boolean => {
      const said = open({ ...d, retirementState: 'PA' }, { kind: 'state' }).dialog.querySelector('[data-state-pay-tax]') !== null
      cleanup()
      return said
    }
    const one = (who: 0 | 1): PairDraft => ({ ...WORKING, people: WORKING.people.map((p, i) => (i === who ? p : { ...p, workStatus: 'retired' as const, retirementAge: 56, earnedIncomeReal: 0 })) as unknown as PairDraft['people'] })
    expect([says(one(left)), says(mark(one(left), late))]).toEqual([true, true])
    expect([says(one(late)), says(mark(one(late), late))]).toEqual([true, false])
  })
})
