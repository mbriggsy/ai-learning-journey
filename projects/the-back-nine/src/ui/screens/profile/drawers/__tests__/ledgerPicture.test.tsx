// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { WorkingYearHeldBackRaise, WorkingYearLedger, WorkingYearLedgerLaterYear, WorkingYearLedgerYear0 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '@ui/copy'
import { DEV_SEEDS } from '@ui/devSeeds'
import { workingYearLedgerForRun } from '@intake/intakeMap'
import { confirmedWorkingYearCost } from '@intake/workingYearQuote'
import { formatMoney } from '@intake/moneyFormat'
import { ledgerPicture, ledgerUnknownLines } from '@intake/workingYearLedgerRows'
import { expensesView, goalsView } from '../../profileView'
import { LedgerPicture } from '../WorkingCostDrawer'

/**
 * Act 6 · RC14: the walk's `WorkingYearLedger.tsx` left with the walk; its arms moved here, onto the face the money
 * picture now has, the working-years drawer's (`LedgerPicture`, over the same composer `ledgerPicture`),
 * and its unknown face's arms onto `ledgerUnknownLines` (the drawer prints those lines as they are). Retired with the walk:
 * the heading level the walk's host chose (the drawer's groups are h4 under its own h3) and the walk's pointer at its
 * answer strip (the strip left setup; every host now echoes the facts).
 *
 * The money picture's face (`docs/plans/features/working-year-pay-check-build-spec.md` R16, KTD12, U8) over
 * HAND-BUILT pictures — the component computes nothing, so every branch of its wording is reachable
 * without an engine run; the one real-seed arm proves it shows the producer's dollars as they are.
 * Assertions read TEXT only (color stripped): the groups, the minus signs, the bottom line's word and sign.
 */

afterEach(cleanup)

const amt = (dollars: number) => ({ dollars, exact: dollars })

/** What the run does with year 0's held-back months (the schedule's crediting rule), by reason. */
const NO_RAISE: WorkingYearHeldBackRaise = { credited: false, untilBirthMonth: false, pastFullRetirementAge: false }
const raise = (over: Partial<WorkingYearHeldBackRaise>): WorkingYearHeldBackRaise => ({ ...NO_RAISE, ...over })

const year0 = (over: Partial<WorkingYearLedgerYear0> = {}): WorkingYearLedgerYear0 => ({
  calendarYear: 2026,
  comingIn: { pay: amt(60_000), socialSecurity: amt(0), otherIncome: amt(0) },
  socialSecurityHeldBack: amt(0),
  withheldBasis: 'law',
  heldBackRaise: NO_RAISE,
  goingOut: { payrollTax: amt(4_590), taxOnOutsideIncome: amt(1_200), ownDeposits: amt(6_000), workingYearCost: amt(50_000) },
  taxOnOutsideIncomeState: amt(0),
  bottomLine: -1_790,
  cash: -1_790,
  alsoFromSavings: { medicarePremiums: amt(0), medicareSurcharge: amt(0), medicareExtras: amt(0) },
  savingsTaxLine: true,
  ...over,
})

const later = (yearsIn: number, bottomLine: number, events: WorkingYearLedgerLaterYear['events'], over: Partial<WorkingYearLedgerLaterYear> = {}): WorkingYearLedgerLaterYear => ({
  yearsIn,
  calendarYear: 2026 + yearsIn,
  events,
  bottomLine,
  cash: bottomLine,
  withheldBasis: 'law',
  ...over,
})

const draft = (over: Partial<ScenarioDraft> = {}): ScenarioDraft => ({
  ...DEV_SEEDS.date,
  people: [{ ...DEV_SEEDS.date.people[0], name: 'Alex' }, { ...DEV_SEEDS.date.people[1]!, name: 'Sam' }],
  workingYearCost: { kind: 'entered', amountReal: 50_000, entryPeriod: 'year', stateTaxReading: 'unpriced' },
  ...over,
})

/** A hand-built ledger as these tests write it, year 0 and the named later years, with the required every-year field
 *  (the whole-window rebuild's KTD1) filled from them: the picture draws nothing from that field, so its entries only
 *  have to type-check and agree with the rows they rest on. */
const withWindow = (ledger: Omit<WorkingYearLedger, 'workingYears'>): WorkingYearLedger => ({
  ...ledger,
  workingYears: [
    { yearsIn: 0, calendarYear: ledger.year0.calendarYear, bottomLine: ledger.year0.bottomLine, cash: ledger.year0.cash },
    ...ledger.laterYears.map((y) => ({ yearsIn: y.yearsIn, calendarYear: y.calendarYear, bottomLine: y.bottomLine, cash: y.cash })),
  ],
})

const renderPicture = (ledger: Omit<WorkingYearLedger, 'workingYears'>, d: ScenarioDraft = draft(), aged = false) =>
  render(<LedgerPicture picture={ledgerPicture(withWindow(ledger), d, aged)} />)

/** The `<dd>` value beside a `<dt>` label. */
const valueOf = (label: string) => {
  const dt = screen.getByText(label, { selector: 'dt' })
  return dt.parentElement?.querySelector('[data-ledger-value]')?.textContent
}

describe('the money picture — year 0 (R16)', () => {
  it('groups the lines under legends that each say "each year", every outflow with a minus sign, the bottom line with a word AND a sign', () => {
    renderPicture({ year0: year0(), laterYears: [] })
    for (const legend of [copy.workingLedgerComingIn, copy.workingLedgerGoingOut, copy.workingLedgerBottomLine]) {
      expect(screen.getByRole('heading', { level: 4, name: legend })).toBeInTheDocument()
      expect(legend).toMatch(/each year$/)
    }
    expect(valueOf(copy.workingLedgerPay)).toBe('$60,000')
    expect(valueOf(copy.workingLedgerPayrollTax)).toBe('−$4,590')
    expect(valueOf(copy.workingLedgerIncomeTaxFederal)).toBe('−$1,200')
    expect(valueOf(copy.workingLedgerDeposits)).toBe('−$6,000')
    expect(valueOf(copy.workingLedgerCost)).toBe('−$50,000')
    expect(valueOf(copy.workingLedgerShort)).toBe('−$1,790')
    expect(screen.getByText(copy.workingLedgerShortNote)).toBeInTheDocument()
    expect(screen.getByText(copy.workingLedgerSavingsTax)).toBeInTheDocument()
  })

  it('shows only the NONZERO lines — no Social Security, other income or savings group when they are $0', () => {
    renderPicture({ year0: year0(), laterYears: [] })
    expect(screen.queryByText(copy.workingLedgerSocialSecurity)).toBeNull()
    expect(screen.queryByText(copy.workingLedgerOtherIncome)).toBeNull()
    expect(screen.queryByRole('heading', { name: copy.workingLedgerAlsoFromSavings })).toBeNull()
    expect(screen.queryByRole('heading', { name: copy.workingLedgerLaterHeading })).toBeNull()
  })

  it('a year left over reads the word and the figure with NO note under it (build 2: the left-over question after the picture says what happens to it, and nothing in the picture reads the answer); $0 reads the same way', () => {
    renderPicture({ year0: year0({ bottomLine: 2_210, cash: 2_210, savingsTaxLine: false }), laterYears: [] })
    expect(valueOf(copy.workingLedgerLeftOver)).toBe('$2,210')
    const bottomRow = (): Element | null | undefined =>
      screen.getByText(copy.workingLedgerLeftOver).closest('[data-ledger-row]')
    expect(bottomRow(), '[test setup] the Left over row').toBeTruthy()
    expect(bottomRow()?.querySelectorAll('[data-ledger-detail]').length, 'no sentence under the Left over row').toBe(0)
    expect(screen.queryByText(copy.workingLedgerSavingsTax)).toBeNull()
    cleanup()
    renderPicture({ year0: year0({ bottomLine: 0, cash: 0 }), laterYears: [] })
    expect(valueOf(copy.workingLedgerLeftOver)).toBe('$0')
    expect(bottomRow()?.querySelectorAll('[data-ledger-detail]').length).toBe(0)
  })

  it('the Social Security row shows what is PAID and names what the test held back inside the row — never in the sum', () => {
    renderPicture({
      year0: year0({
        comingIn: { pay: amt(60_000), socialSecurity: amt(8_597), otherIncome: amt(0) },
        socialSecurityHeldBack: amt(9_763),
        heldBackRaise: raise({ credited: true }),
      }),
      laterYears: [],
    })
    expect(valueOf(copy.workingLedgerSocialSecurity)).toBe('$8,597')
    const row = screen.getByText(copy.workingLedgerSocialSecurity, { selector: 'dt' }).closest<HTMLElement>('[data-ledger-row]')!
    expect(within(row).getByText(slots.workingLedgerSsHeldBack('9,763'))).toBeInTheDocument()
    expect(within(row).getByText(copy.workingLedgerHeldBackNote)).toBeInTheDocument()
  })

  // The raise words say only what the run does with the held-back months (the earnings-test schedule's
  // own crediting rule): every month credited reads the one sentence; otherwise each reason, in order,
  // then "the rest" for any it credits.
  it.each([
    ['the year someone reaches full retirement age (the stopgap)', raise({ untilBirthMonth: true }), [slots.workingLedgerHeldBackNoteUntilBirthMonth('both birth months')]],
    ['someone past full retirement age', raise({ pastFullRetirementAge: true }), [copy.workingLedgerHeldBackNotePastFra]],
    [
      'a younger worker’s own months beside a spouse past it',
      raise({ credited: true, pastFullRetirementAge: true }),
      [copy.workingLedgerHeldBackNotePastFra, copy.workingLedgerHeldBackNoteRest],
    ],
    [
      'a younger worker’s own months beside a spouse in that year',
      raise({ credited: true, untilBirthMonth: true }),
      [slots.workingLedgerHeldBackNoteUntilBirthMonth('both birth months'), copy.workingLedgerHeldBackNoteRest],
    ],
    [
      'all three',
      raise({ credited: true, untilBirthMonth: true, pastFullRetirementAge: true }),
      [slots.workingLedgerHeldBackNoteUntilBirthMonth('both birth months'), copy.workingLedgerHeldBackNotePastFra, copy.workingLedgerHeldBackNoteRest],
    ],
  ] as const)('held back where the run credits some months none — %s — never claims the raise for them', (_name, heldBackRaise, lines) => {
    renderPicture({ year0: year0({ socialSecurityHeldBack: amt(2_760), heldBackRaise }), laterYears: [] })
    const row = screen.getByText(copy.workingLedgerSocialSecurity, { selector: 'dt' }).closest<HTMLElement>('[data-ledger-row]')!
    const details = [...row.querySelectorAll('[data-ledger-detail]')].map((d) => d.textContent)
    expect(details).toEqual([slots.workingLedgerSsHeldBack('2,760'), ...lines])
    expect(details).not.toContain(copy.workingLedgerHeldBackNote)
  })

  it('a plan with a Social Security cut says so inside the row, so the smaller figure is never read as the check paid today', () => {
    const paid = year0({ comingIn: { pay: amt(60_000), socialSecurity: amt(12_000), otherIncome: amt(0) } })
    renderPicture({ year0: paid, laterYears: [] }, draft({ socialSecurityCutPct: 15 }))
    expect(screen.getByText(slots.ssCutOn(15))).toBeInTheDocument()
    cleanup()
    renderPicture({ year0: paid, laterYears: [] })
    expect(screen.queryByText(slots.ssCutOn(15))).toBeNull()
  })

  it('a 100% cut on a benefit that has started keeps the row at $0 with the cut under it; nobody started, no row', () => {
    const d = draft({ socialSecurityCutPct: 100 })
    const at = (claim: number) => ({ ...d, people: [d.people[0], { ...d.people[1]!, currentAge: 66, socialSecurityClaimAge: claim }] }) as ScenarioDraft
    renderPicture({ year0: year0(), laterYears: [] }, at(66))
    expect(screen.getByText(slots.ssCutOn(100))).toBeInTheDocument()
    cleanup()
    const waits = at(70)
    renderPicture({ year0: year0(), laterYears: [] }, { ...waits, people: [{ ...waits.people[0], socialSecurityClaimAge: 70 }, waits.people[1]!] })
    expect(screen.queryByText(slots.ssCutOn(100))).toBeNull()
  })

  it('a benefit held back IN FULL still shows its row ($0 paid) with the held-back words', () => {
    renderPicture({ year0: year0({ socialSecurityHeldBack: amt(15_120) }), laterYears: [] })
    expect(valueOf(copy.workingLedgerSocialSecurity)).toBe('$0')
    expect(screen.getByText(slots.workingLedgerSsHeldBack('15,120'))).toBeInTheDocument()
  })

  it('the full-retirement-age year carries the stopgap words (K10), and never the raise the stopgap does not count', () => {
    renderPicture({
      year0: year0({
        socialSecurityHeldBack: amt(780),
        withheldBasis: 'fraYearAtMost',
        heldBackRaise: raise({ untilBirthMonth: true }),
        comingIn: { pay: amt(60_000), socialSecurity: amt(20_000), otherIncome: amt(0) },
      }),
      laterYears: [],
    })
    expect(screen.getByText(slots.workingLedgerSsHeldBackAtMost('780', 'both birth months'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerHeldBackNoteUntilBirthMonth('both birth months'))).toBeInTheDocument()
    expect(screen.queryByText(copy.workingLedgerHeldBackNote)).toBeNull()
  })

  it('a W given monthly echoes the household’s own unit; a yearly one does not', () => {
    renderPicture(
      { year0: year0(), laterYears: [] },
      draft({ workingYearCost: { kind: 'entered', amountReal: 50_004, entryPeriod: 'month', stateTaxReading: 'unpriced' } }),
    )
    expect(screen.getByText(slots.workingLedgerMonthlyEcho('4,167'))).toBeInTheDocument()
    cleanup()
    renderPicture({ year0: year0(), laterYears: [] })
    expect(document.body.textContent).not.toContain('as you gave it')
    cleanup()
    // A confirmed quote of a monthly spend period echoes too — the step showed it monthly — but never
    // "as you gave it": its unit is the quote's, which a later relabel can move (the b9-3 review).
    renderPicture(
      { year0: year0(), laterYears: [] },
      draft({ annualSpendingReal: 84_000, spendEntryPeriod: 'month', workingYearCost: { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced' } }),
    )
    expect(screen.getByText(slots.workingLedgerMonthlyPlain('7,000'))).toBeInTheDocument()
    expect(document.body.textContent).not.toContain('as you gave it')
    cleanup()
    // …and after the spend period is relabelled to a year, no monthly echo at all.
    renderPicture(
      { year0: year0(), laterYears: [] },
      draft({ annualSpendingReal: 84_000, spendEntryPeriod: 'year', workingYearCost: { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced' } }),
    )
    expect(document.body.textContent).not.toContain('a month')
    cleanup()
    // A KEPT figure (build 2's KTD10 stamp) shown monthly after a unit tap echoes its month, never "as you
    // gave it": the household kept $84,000 a year and never gave $7,000 a month — the tap converts it (the
    // U11 walk's (ab)). Yearly, no echo.
    const kept = { kind: 'entered', amountReal: 84_000, stateTaxReading: 'unpriced', keptOverQuoteReal: 80_000 } as const
    renderPicture({ year0: year0(), laterYears: [] }, draft({ workingYearCost: { ...kept, entryPeriod: 'month' } }))
    expect(screen.getByText(slots.workingLedgerMonthlyPlain('7,000'))).toBeInTheDocument()
    expect(document.body.textContent).not.toContain('as you gave it')
    cleanup()
    renderPicture({ year0: year0(), laterYears: [] }, draft({ workingYearCost: { ...kept, entryPeriod: 'year' } }))
    expect(document.body.textContent).not.toContain('a month')
  })

  it('a pension in year 0 is its own Coming-in row, so the shown lines still sum to the bottom line (30,000 + 20,000 − 2,295 − 50,000 = −2,295)', () => {
    renderPicture({
      year0: year0({
        comingIn: { pay: amt(30_000), socialSecurity: amt(0), otherIncome: amt(20_000) },
        goingOut: { payrollTax: amt(2_295), taxOnOutsideIncome: amt(0), ownDeposits: amt(0), workingYearCost: amt(50_000) },
        bottomLine: -2_295,
        cash: -2_295,
      }),
      laterYears: [],
    })
    expect(valueOf(copy.workingLedgerOtherIncome)).toBe('$20,000')
    expect(valueOf(copy.workingLedgerShort)).toBe('−$2,295')
  })

  it('a confirmed BUDGET quote never echoes a month, whatever the spend period reads (its unit is the budget’s year)', () => {
    const budget = [{ label: 'Home', category: 'housing' as const, tier: 'essentials' as const, annualAmountReal: 50_000, startYear: 0 }]
    renderPicture(
      { year0: year0(), laterYears: [] },
      draft({ budget, annualSpendingReal: 50_000, spendEntryPeriod: 'month', workingYearCost: { kind: 'confirmed', quotedReal: 50_000, stateTaxReading: 'unpriced' } }),
    )
    expect(document.body.textContent).not.toContain('a month')
  })

  it('Medicare is paid from savings in its own group, never netted, with its income surcharge named inside the row', () => {
    renderPicture({
      year0: year0({ alsoFromSavings: { medicarePremiums: amt(4_100), medicareSurcharge: amt(1_036), medicareExtras: amt(2_928) } }),
      laterYears: [],
    })
    const group = screen.getByRole('heading', { name: copy.workingLedgerAlsoFromSavings }).parentElement!
    expect(within(group).getByText('$4,100')).toBeInTheDocument()
    expect(within(group).getByText(slots.workingLedgerMedicareSurcharge('1,036'))).toBeInTheDocument()
    expect(within(group).getByText('$2,928')).toBeInTheDocument()
    expect(group.textContent).not.toContain('−') // paid from savings, outside the sum: no outflow sign
  })

  it('reads the plan clock: an aged plan says it shows its first year as entered', () => {
    renderPicture({ year0: year0(), laterYears: [] }, draft(), true)
    expect(screen.getByText(slots.workingLedgerLeadAged(2026))).toBeInTheDocument()
    cleanup()
    renderPicture({ year0: year0(), laterYears: [] })
    expect(screen.getByText(slots.workingLedgerLead(2026))).toBeInTheDocument()
  })

  it('no loan line (the absent branch, first): a picture with no loan payments draws no Loan payments row', () => {
    renderPicture({ year0: year0(), laterYears: [] })
    expect(screen.queryByText(copy.workingLedgerLoanPayments)).toBeNull()
  })

  it('a loan line is its own Going-out row after the figure for a working year, naming the loans it holds, and the lines still sum (60,000 − 4,590 − 1,200 − 6,000 − 50,000 − 6,960 = −8,750)', () => {
    const car = { id: 'loan-car', name: 'Car loan', owner: 'both', balance: 30_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 579.98 } as const
    // A loan read in 2020 and paid off in 2021 charges nothing in the plan's first year, so the line does not name it.
    const old = { ...car, id: 'loan-old', name: 'Old loan', balance: 5_000, balanceYear: 2020, interestRate: 0, monthlyPayment: 500 } as const
    renderPicture(
      {
        year0: year0({ goingOut: { ...year0().goingOut, loanPayments: amt(6_960) }, bottomLine: -8_750, cash: -8_750 }),
        laterYears: [],
      },
      draft({ loans: [old, car] }),
    )
    expect(valueOf(copy.workingLedgerLoanPayments)).toBe('−$6,960')
    expect(valueOf(copy.workingLedgerShort)).toBe('−$8,750')
    const row = screen.getByText(copy.workingLedgerLoanPayments).closest('[data-ledger-row]') as HTMLElement
    expect(within(row).getByText('These are your payments on “Car loan”. Leave them out of “Expenses while you work”, or B9 counts them twice.')).toBeInTheDocument()
    // After the W row, in the Going-out group's order.
    const labels = [...document.querySelectorAll('dt')].map((dt) => dt.textContent)
    expect(labels.indexOf(copy.workingLedgerLoanPayments)).toBe(labels.indexOf(copy.workingLedgerCost) + 1)
  })

  it('is never an alarm: no alert, no live region', () => {
    const { container } = renderPicture({ year0: year0(), laterYears: [later(1, -2_000, [{ code: 'stillShort' }])] })
    expect(container.querySelector('[role="alert"], [aria-live], [role="status"]')).toBeNull()
  })
})

describe('the money picture — later working years (KTD12)', () => {
  it('names each year conditionally, with its signed bottom line and its reasons in the household’s names', () => {
    renderPicture({
      year0: year0({ bottomLine: 1_000, cash: 1_000 }),
      laterYears: [
        later(3, 900, [{ code: 'claim', person: 1 }, { code: 'medicareStarts', person: 1 }]),
        later(5, -2_400, [{ code: 'incomeEnds', person: 0 }]),
      ],
    })
    expect(screen.getByText(slots.workingLedgerLaterYear(2029))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterLeftOver('900'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerEventClaim('Sam'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerEventMedicareStarts('Sam'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterYear(2031))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterShort('2,400'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerEventIncomeEnds('Alex'))).toBeInTheDocument()
  })

  it('an unnamed member reads as "you" / "your spouse"', () => {
    const d = draft()
    renderPicture(
      { year0: year0(), laterYears: [later(2, -100, [{ code: 'turns65', person: 0 }, { code: 'catchUpStepDown', person: 1 }])] },
      { ...d, people: [{ ...d.people[0], name: undefined }, { ...d.people[1]!, name: undefined }] },
    )
    expect(screen.getByText(slots.workingLedgerEventTurns65(copy.workingLedgerWhoYou))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerEventCatchUpStepDown(copy.workingLedgerWhoSpouse))).toBeInTheDocument()
  })

  it('collapses a run of short years no event explains into ONE line naming the first year’s cause', () => {
    renderPicture({
      year0: year0({ bottomLine: 500, cash: 500 }),
      laterYears: [
        later(4, -3_100, [{ code: 'incomeEnds', person: 1 }]),
        later(5, -3_300, [{ code: 'stillShort' }]),
        later(6, -3_400, [{ code: 'stillShort' }]),
        later(7, -3_400, [{ code: 'stillShort' }]),
      ],
    })
    expect(screen.getByText(slots.workingLedgerLaterRun(2030, 2033))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterShortRange('3,100', '3,400'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerEventIncomeEnds('Sam'))).toBeInTheDocument()
    expect(screen.queryByText(slots.workingLedgerLaterYear(2031))).toBeNull()
  })

  it('a run that continues a short year 0 names year 0 as its cause, and equal years read one figure', () => {
    renderPicture({
      year0: year0({ bottomLine: -1_000, cash: -1_000 }),
      laterYears: [later(1, -1_000, [{ code: 'stillShort' }]), later(2, -1_000, [{ code: 'stillShort' }])],
    })
    expect(screen.getByText(slots.workingLedgerLaterRun(2027, 2028))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterShortEach('1,000'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerStillShortSince(2026))).toBeInTheDocument()
  })

  it('a short year whose only events cannot have made it short says where its short streak began, beside them (L-D1)', () => {
    // Year 0 is short; 2027–2028 stay short. 2028's only event raises the bottom line (a release), so the
    // producer marks it `stillShort` beside that event — the reader must not take the event as the cause.
    renderPicture({
      year0: year0({ bottomLine: -1_000, cash: -1_000 }),
      laterYears: [
        later(1, -1_200, [{ code: 'claim', person: 0 }]),
        later(2, -800, [{ code: 'earningsTestStep' }, { code: 'stillShort' }]),
      ],
    })
    const row = screen.getByText(slots.workingLedgerLaterYear(2028)).closest('[data-ledger-row]') as HTMLElement
    expect(within(row).getByText(copy.workingLedgerEventEarningsTest)).toBeInTheDocument()
    expect(within(row).getByText(slots.workingLedgerStillShortSince(2026))).toBeInTheDocument()
    cleanup()
    // A streak that began in a later year names that year, and a run anchored on such a year carries it too.
    renderPicture({
      year0: year0({ bottomLine: 500, cash: 500 }),
      laterYears: [
        later(3, -2_000, [{ code: 'incomeEnds', person: 1 }]),
        later(4, -1_900, [{ code: 'medicareStarts', person: 1 }, { code: 'stillShort' }]),
        later(5, -1_900, [{ code: 'stillShort' }]),
      ],
    })
    expect(screen.getByText(slots.workingLedgerLaterRun(2030, 2031))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerEventMedicareStarts('Sam'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerStillShortSince(2029))).toBeInTheDocument()
  })

  it('a short year no event explains, after a year that was not short, reads the erosion line', () => {
    renderPicture({ year0: year0({ bottomLine: 10, cash: 10 }), laterYears: [later(6, -40, [{ code: 'erosion' }])] })
    expect(screen.getByText(copy.workingLedgerErosion)).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterShort('40'))).toBeInTheDocument()
  })

  it('the household-wide reasons and the full-retirement-age stopgap read in plain words', () => {
    renderPicture({
      year0: year0(),
      laterYears: [
        later(1, -10, [{ code: 'stateRateStep' }]),
        later(3, -20, [{ code: 'seniorBonusSunset' }]),
        later(4, -30, [{ code: 'earningsTestStep' }], { withheldBasis: 'fraYearAtMost' }),
      ],
    })
    expect(screen.getByText(copy.workingLedgerEventStateRate)).toBeInTheDocument()
    expect(screen.getByText(copy.workingLedgerEventSeniorBonusEnds)).toBeInTheDocument()
    expect(screen.getByText(copy.workingLedgerEventEarningsTest)).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterAtMost('both birth months'))).toBeInTheDocument()
  })

  // Gap 4's U12 (R10, KTD12): a loan's end and its early payoff, each naming the loan by the household's own name.
  const CAR = { id: 'loan-car', name: 'Car loan', owner: 'both', balance: 30_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 579.98 } as const
  const HOME = { ...CAR, id: 'loan-home', name: 'Mortgage', balance: 300_000, monthlyPayment: 1_798.65 } as const

  it('a loan’s end names the loan and its last payment’s year (the year before the row); an early payoff names the loan', () => {
    renderPicture(
      {
        year0: year0({ bottomLine: 1_000, cash: 1_000 }),
        laterYears: [later(3, -9_000, [{ code: 'loanPaidOff', loan: 1 }]), later(5, 2_500, [{ code: 'loanEnds', loan: 0 }])],
      },
      draft({ loans: [CAR, HOME] }),
    )
    const ends = screen.getByText(slots.workingLedgerLaterYear(2031)).closest('[data-ledger-row]') as HTMLElement
    expect(within(ends).getByText('“Car loan” is paid off. Its last payment is in 2030.')).toBeInTheDocument()
    const paidOff = screen.getByText(slots.workingLedgerLaterYear(2029)).closest('[data-ledger-row]') as HTMLElement
    expect(within(paidOff).getByText('You pay off the rest of “Mortgage” this year, all at once.')).toBeInTheDocument()
  })

  it('a loan event whose index the draft does not hold adds no line (intake builds every one from the draft’s own list)', () => {
    renderPicture({ year0: year0(), laterYears: [later(2, -100, [{ code: 'loanEnds', loan: 3 }, { code: 'stillShort' }])] }, draft({ loans: [CAR] }))
    const row = screen.getByText(slots.workingLedgerLaterYear(2028)).closest('[data-ledger-row]') as HTMLElement
    expect(within(row).queryByText(/paid off/)).toBeNull()
  })

  it('a named later year at exactly $0 reads left over $0, never short', () => {
    renderPicture({ year0: year0(), laterYears: [later(2, 0, [{ code: 'claim', person: 0 }])] })
    expect(screen.getByText(slots.workingLedgerLaterLeftOver('0'))).toBeInTheDocument()
    expect(screen.queryByText(slots.workingLedgerLaterShort('0'))).toBeNull()
  })

  it('a single short year right after a short year 0 reads ITS OWN shortfall, and a run through the full-retirement-age year keeps the at-most words', () => {
    renderPicture({
      year0: year0(),
      laterYears: [
        later(1, -3_100, [{ code: 'stillShort' }]),
        later(3, -900, [{ code: 'earningsTestStep' }], { withheldBasis: 'fraYearAtMost' }),
        later(4, -900, [{ code: 'stillShort' }]),
      ],
    })
    expect(screen.getByText(slots.workingLedgerLaterYear(2027))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterShort('3,100'))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterRun(2029, 2030))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLaterAtMost('both birth months'))).toBeInTheDocument()
  })
})

describe('the money picture — the engine’s own figures (a real seed)', () => {
  it('shows `dateshort`’s year 0 exactly as the producer rounded it, and the lines sum to the bottom line', () => {
    const d = DEV_SEEDS.dateshort
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('[test setup] dateshort must draw a picture')
    renderPicture(ledger, d)
    const y = ledger.year0
    const inSum = y.comingIn.pay.dollars + y.comingIn.socialSecurity.dollars + y.comingIn.otherIncome.dollars
    const outSum =
      y.goingOut.payrollTax.dollars + y.goingOut.taxOnOutsideIncome.dollars + y.goingOut.ownDeposits.dollars + y.goingOut.workingYearCost.dollars
    expect(inSum - outSum).toBe(y.bottomLine)
    expect(y.bottomLine).toBeLessThan(0) // the short witness
    expect(valueOf(copy.workingLedgerShort)).toBe(slots.workingLedgerOutflow(formatMoney(-y.bottomLine)))
    expect(valueOf(copy.workingLedgerPay)).toBe(slots.workingLedgerAmount(formatMoney(y.comingIn.pay.dollars)))
    expect(y.socialSecurityHeldBack.dollars).toBeGreaterThan(0) // the early claimant who works
    expect(screen.getByText(slots.workingLedgerSsHeldBack(formatMoney(y.socialSecurityHeldBack.dollars)))).toBeInTheDocument()
    // Alex (63, claimed at 62) is years from full retirement age, so every month held back is credited.
    expect(y.heldBackRaise).toEqual({ credited: true, untilBirthMonth: false, pastFullRetirementAge: false })
    expect(screen.getByText(copy.workingLedgerHeldBackNote)).toBeInTheDocument()
  })

  it('`dateloan` (gap 4’s U12): year 0’s Loan payments row is the producer’s figure, its joint car loan named, the lines summing to the bottom line; 2031 names its end', () => {
    const d = DEV_SEEDS.dateloan
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('[test setup] dateloan must draw a picture')
    renderPicture(ledger, d)
    const y = ledger.year0
    // Year 0 is the build year, so the loan's 12 × $579.98 is undeflated.
    expect(y.goingOut.loanPayments?.exact).toBe(12 * 579.98)
    expect(valueOf(copy.workingLedgerLoanPayments)).toBe(slots.workingLedgerOutflow(formatMoney(y.goingOut.loanPayments!.dollars)))
    const inSum = y.comingIn.pay.dollars + y.comingIn.socialSecurity.dollars + y.comingIn.otherIncome.dollars
    const outSum =
      y.goingOut.payrollTax.dollars + y.goingOut.taxOnOutsideIncome.dollars + y.goingOut.ownDeposits.dollars + y.goingOut.workingYearCost.dollars +
      y.goingOut.loanPayments!.dollars
    expect(inSum - outSum).toBe(y.bottomLine)
    expect(screen.getByText(slots.workingLedgerLoanOn(['Car loan']))).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerEventLoanEnds('Car loan', 2030))).toBeInTheDocument()
  })

  it('`dateloan` paid off early in the plan’s first year (b9-56): year 0’s Loan payments row names the payoff, never “on top of your figure”', () => {
    const base = DEV_SEEDS.dateloan
    const d: ScenarioDraft = { ...base, loans: [{ ...base.loans![0]!, payoffYear: base.startCalendarYear }] }
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('[test setup] dateloan must draw a picture')
    renderPicture(ledger, d)
    // Read in January of the plan's first year with a payoff that year: year 0 charges the $30,000 as read, at once.
    expect(ledger.year0.goingOut.loanPayments?.exact).toBe(30_000)
    expect(valueOf(copy.workingLedgerLoanPayments)).toBe(slots.workingLedgerOutflow(formatMoney(ledger.year0.goingOut.loanPayments!.dollars)))
    expect(screen.getByText(slots.workingLedgerEventLoanPaidOff('Car loan'))).toBeInTheDocument()
    expect(screen.queryByText(slots.workingLedgerLoanOn(['Car loan']))).toBeNull()
  })

  it('the tax line says what it holds, read off the RUN’s state slice: "federal and state" only where a state tax was charged', () => {
    // `date`'s household (Alex working, $150,000), W confirmed under each state's own reading.
    const ledgerFor = (retirementState: ScenarioDraft['retirementState']) => {
      const base: ScenarioDraft = { ...DEV_SEEDS.date, ...(retirementState === undefined ? {} : { retirementState }) }
      const w = confirmedWorkingYearCost(base)
      if (w === null) throw new Error('[test setup] the quote is $0')
      const d: ScenarioDraft = { ...base, workingYearCost: w }
      const ledger = workingYearLedgerForRun(d)
      if (ledger === 'unknown') throw new Error(`[test setup] ${String(retirementState)} must draw a picture`)
      return { d, ledger }
    }
    const inWLines = [copy.workingLedgerIncomeTaxStateInW, copy.workingLedgerIncomeTaxStatePayInW]
    const cases = [
      // NC taxes everything in the run (agi-derived): a state slice, nothing left for W.
      { state: 'NC', label: copy.workingLedgerIncomeTaxFederalState, slice: true, inW: null },
      // PA: the run prices its tax on the $30,000 of investment income (the slice), never on pay — the
      // W step asked for that, so the line says where it went.
      { state: 'PA', label: copy.workingLedgerIncomeTaxFederalState, slice: true, inW: copy.workingLedgerIncomeTaxStatePayInW },
      // No state set (unpriced): federal only, and the tax on pay — if the state has one — went to W.
      { state: undefined, label: copy.workingLedgerIncomeTaxFederal, slice: false, inW: copy.workingLedgerIncomeTaxStateInW },
      // FL has no income tax: federal only, nothing to fold anywhere.
      { state: 'FL', label: copy.workingLedgerIncomeTaxFederal, slice: false, inW: null },
    ] as const
    for (const c of cases) {
      const { d, ledger } = ledgerFor(c.state)
      expect(ledger.year0.taxOnOutsideIncomeState.dollars > 0, `${String(c.state)}: the run's state slice`).toBe(c.slice)
      renderPicture(ledger, d)
      const row = screen.getByText(c.label, { selector: 'dt' }).closest<HTMLElement>('[data-ledger-row]')!
      for (const line of inWLines) {
        if (line === c.inW) expect(within(row).getByText(line), `${String(c.state)}`).toBeInTheDocument()
        else expect(within(row).queryByText(line), `${String(c.state)}`).toBeNull()
      }
      // Said once: where the tax line shows, the W line carries no second reminder.
      const costRow = screen.getByText(copy.workingLedgerCost, { selector: 'dt' }).closest<HTMLElement>('[data-ledger-row]')!
      for (const line of [copy.workingLedgerCostStatePayInW, copy.workingLedgerCostStateInW]) {
        expect(within(costRow).queryByText(line), `${String(c.state)}: no second reminder`).toBeNull()
      }
      cleanup()
    }
  })

  it('a year with NO tax line still says where the state tax on pay went — on the W line (PA, and no state set)', () => {
    // `date`'s couple with Alex part-time at $28,000, $3,000 into the 401(k) and no investment income:
    // MFJ, so $25,000 of wages sits under the $32,200 standard deduction — no federal tax on the outside
    // income, no tax line. The W step asked a PA or unpriced household to put its state's tax on pay in W.
    const lowPay = (retirementState: ScenarioDraft['retirementState']): ScenarioDraft => {
      const { workingYearCost: _none, retirementState: _s, ...rest } = DEV_SEEDS.date
      const base: ScenarioDraft = {
        ...rest,
        people: [{ ...rest.people[0]!, earnedIncomeReal: 28_000 }, rest.people[1]!],
        enteredAccounts: [{ ...rest.enteredAccounts[0]!, annualContribution: 3_000, employerMatchAnnual: 0 }, rest.enteredAccounts[1]!],
        health: { ...rest.health, workingYearInvestmentByPerson: [0, 0] },
        ...(retirementState === undefined ? {} : { retirementState }),
      }
      const w = confirmedWorkingYearCost(base)
      if (w === null) throw new Error('[test setup] the quote is $0')
      return { ...base, workingYearCost: w }
    }
    const cases = [
      { state: 'PA', onCost: copy.workingLedgerCostStatePayInW },
      { state: undefined, onCost: copy.workingLedgerCostStateInW },
      { state: 'FL', onCost: null },
      { state: 'NC', onCost: null },
    ] as const
    for (const c of cases) {
      const d = lowPay(c.state)
      const ledger = workingYearLedgerForRun(d)
      if (ledger === 'unknown') throw new Error(`[test setup] ${String(c.state)} must draw a picture`)
      renderPicture(ledger, d)
      if (c.state !== 'NC') {
        // NC's run charges its own tax on pay, so it needs no reminder wherever its line lands; every other
        // state here has no tax line at all.
        expect(ledger.year0.goingOut.taxOnOutsideIncome.dollars, `${String(c.state)}: no tax line`).toBe(0)
        expect(screen.queryByText(copy.workingLedgerIncomeTaxFederal, { selector: 'dt' })).toBeNull()
      }
      const costRow = screen.getByText(copy.workingLedgerCost, { selector: 'dt' }).closest<HTMLElement>('[data-ledger-row]')!
      for (const line of [copy.workingLedgerCostStatePayInW, copy.workingLedgerCostStateInW]) {
        if (line === c.onCost) expect(within(costRow).getByText(line), String(c.state)).toBeInTheDocument()
        else expect(within(costRow).queryByText(line), String(c.state)).toBeNull()
      }
      // The picture has no premium line, so the figure's own row says where a premium from pay belongs, in every state.
      expect(within(costRow).getByText(copy.workingLedgerCostPremiumsInW), String(c.state)).toBeInTheDocument()
      // Never both: the tax line's own reminder is absent with its line.
      expect(screen.queryByText(copy.workingLedgerIncomeTaxStatePayInW)).toBeNull()
      expect(screen.queryByText(copy.workingLedgerIncomeTaxStateInW)).toBeNull()
      cleanup()
    }
  })

  it('the tax line names the working-year investment income its figure includes — the RUN’s figure, $30,000 for `date`', () => {
    const w = confirmedWorkingYearCost(DEV_SEEDS.date)
    if (w === null) throw new Error('[test setup] date quotes $0')
    const d: ScenarioDraft = { ...DEV_SEEDS.date, workingYearCost: w }
    expect(d.health.workingYearInvestmentByPerson, 'the fixture: Alex works with $30,000 of it').toEqual([30_000, 0])
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('[test setup] date must draw a picture')
    expect(ledger.year0.goingOut.taxOnOutsideIncome.dollars, 'the line shows').toBeGreaterThan(0)
    renderPicture(ledger, d)
    const row = screen.getByText(copy.workingLedgerIncomeTaxFederal, { selector: 'dt' }).closest<HTMLElement>('[data-ledger-row]')!
    expect(within(row).getByText(slots.workingLedgerIncomeTaxInvestment('30,000'))).toBeInTheDocument()
    cleanup()
    // A figure the draft holds for a member who no longer works never reaches the run, so the line
    // never names it: the run's own vector, not the draft's.
    const stopped: ScenarioDraft = {
      ...d,
      health: { ...d.health, workingYearInvestmentByPerson: [0, 5_000] },
    }
    const again = workingYearLedgerForRun(stopped)
    if (again === 'unknown') throw new Error('[test setup] the variant must draw a picture')
    renderPicture(again, stopped)
    expect(document.body.textContent).not.toContain('investment income you entered')
  })
})

describe('the money picture — the unknown face (U8)', () => {
  it('names a fact this version cannot price in the missing facts’ own words (the drawer prints these lines, no list and no zeros)', () => {
    const lines = ledgerUnknownLines(DEV_SEEDS.datehsas)
    // Nothing the household can add draws a picture: no "yet", and the cannot-price block's own closing line.
    expect(lines).toEqual([copy.workingLedgerUnknownLeadFinal, `${copy.answerCannotPrice} ${copy.kindHsaBothSpouses}`, copy.answerCannotPriceTail])
  })

  it('names facts still to enter apart from a refusal', () => {
    const lines = ledgerUnknownLines({ ...DEV_SEEDS.date, annualSpendingReal: undefined })
    // Every blocker is one the household can still enter: the lead keeps its "yet".
    expect(lines[0]).toBe(copy.workingLedgerUnknownLead)
    expect(lines.some((l) => l.startsWith(`${copy.answerStillNeeded} `) && l.includes(copy.profileKindLiving))).toBe(true)
    expect(lines).not.toContain(copy.workingLedgerUnknownRefused)
  })

  it('with nothing missing (the engine refused the run), says so plainly', () => {
    expect(ledgerUnknownLines(DEV_SEEDS.date)).toEqual([copy.workingLedgerUnknownLeadFinal, copy.workingLedgerUnknownRefused])
  })

  it.each([
    ['one worker who stops this year', DEV_SEEDS.stopsone, [[0, 10]]],
    ['one worker whose stop has passed', DEV_SEEDS.stopsone, [[-1, 10]]],
    ['one of two who stops this year, and the other three years on', DEV_SEEDS.stopscouple, [[0, 6], [3, 1]]],
  ] as const)('%s: nothing is wrong with their answers, so it says the plan has no full working year before that stop', (_who, seed, stops) => {
    const people = seed.people.map((p, i) => (stops[i] === undefined ? p : { ...p, plannedStop: { year: seed.startCalendarYear + stops[i][0], month: stops[i][1] } }))
    const d: ScenarioDraft = { ...seed, people: people as unknown as ScenarioDraft['people'] }
    const said = 'This shows the full working years before the first stop you entered. Your plan has none.'
    expect(ledgerUnknownLines(d)).toEqual([said])
    expect(expensesView(d).cards.concat(goalsView(d, false).cards).find((c) => c.id === 'money-picture')!.note).toBe(said)
  })
})
