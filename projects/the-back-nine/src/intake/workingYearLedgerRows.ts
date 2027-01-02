/**
 * The working-year money picture's rows, pure (`WorkingYearLedger.tsx`'s composition, moved out unchanged by Act 6 ·
 * RC13b so the walk's picture step and the Profile drawers draw one picture): which nonzero lines show, in what words,
 * under which legend. IT COMPUTES NO MONEY LINE: every line is the engine producer's (`workingYearLedger`, read through
 * `intakeMap.workingYearLedgerForRun`); its two detail figures read the run's built input (the investment income the tax
 * line names, `buildDateInput`'s own array) and the W line's monthly echo (the answer's yearly figure ÷ 12). The loan
 * line names its loans by each one's own schedule (gap 4's U12, `loanSchedule.ts`), which only says which loans it holds.
 */
import { lumpAfterSale, salePaidLoans } from './saleCosts'
import { priceFrameOf } from './ownRates'
import { birthMonthAskFor } from '@ui/birthMonthWords'
import { copy, slots, type CopyKey } from '@ui/copy'
import type {
  LoanRecord,
  WorkingYearHeldBackRaise,
  WorkingYearLedger,
  WorkingYearLedgerEvent,
  WorkingYearLedgerLaterYear,
  WorkingYearStateTaxReading,
} from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { formatMoney } from './moneyFormat'
import { loanSchedule } from './loanSchedule'
import { purchasesInYear } from './purchases'
import { missingFactLines } from './missingFacts'
import { raisedWorkingCost, typedStopsFor } from './laterStop'
import { planForOne } from './planForOne'
import { laterLines, type LaterLine } from './workingYearLines'
import { buildDateInput, discountWhileWorking, missingRequiredFacts, ownCoverPerson, workingYearCostFigure } from './intakeMap'
import { workingYearQuote, workingYearStateTaxReading } from './workingYearQuote'

export interface RowSpec {
  readonly label: string
  readonly value: string
  /** The row's own words (held-back Social Security, the monthly echo, a later year's reasons),
   *  each its own `<dd>` under the figure. */
  readonly details?: readonly string[]
  /** The bottom line: the picture's one emphasis. */
  readonly emphasis?: boolean
  /** A later working year: the year phrase, the figure and the reasons stack. */
  readonly stack?: boolean
}

/** One group of the picture: its legend and its rows (a group with no rows draws nothing). */
export interface LedgerGroup {
  readonly legend: string
  readonly rows: readonly RowSpec[]
}

/** The whole picture: the lead, then the groups in order, the savings-tax line after the fourth. */
export interface LedgerPicture {
  readonly lead: string
  readonly comingIn: LedgerGroup
  readonly goingOut: LedgerGroup
  readonly bottom: LedgerGroup
  readonly savings: LedgerGroup
  /** The line under "Also from your savings" (`savingsTaxLine`), or null. */
  readonly savingsTax: string | null
  readonly later: LedgerGroup
}

/** Who a per-member reason is about: the entered name, or the household's own words for it. */
function whoFor(d: ScenarioDraft, person: number): string {
  return d.people[person]?.name ?? (person === 0 ? copy.workingLedgerWhoYou : copy.workingLedgerWhoSpouse)
}

/** A loan's own name, by its index in the draft's list (gap 4's U12: the event carries the index, and the draft it
 *  was built from is the draft the picture is worded for). */
const loanNameFor = (d: ScenarioDraft, loan: number): string | undefined => d.loans?.[loan]?.name

/** The draft's loans whose own schedule charges the plan's first year: the loans inside year 0's loan line. */
const loansChargedInYear0 = (d: ScenarioDraft): readonly LoanRecord[] =>
  (d.loans ?? []).filter((loan) => (loanSchedule(loan, d.startCalendarYear, d.startCalendarYear).byYear[0] ?? 0) > 0)

/** Year 0's loan line's details: a loan paid off early in the plan's first year (its `payoffYear` that year, so year 0
 *  charges what is still owed, at once) in the paid-off event's words, since "your payments … on top of your figure" is
 *  wrong of a lump and the event loop never reads year 0 (b9-56, the loan half's review); every other loan charged in
 *  year 0 in the one "on top of your figure" sentence. */
function year0LoanDetails(d: ScenarioDraft): string[] {
  const charged = loansChargedInYear0(d)
  const paid = salePaidLoans(d, priceFrameOf(d))
  // One a home sale pays whole costs the year its usual payments.
  const paidOff = charged.filter((l) => l.payoffYear === d.startCalendarYear && lumpAfterSale(l, 1, paid) > 0)
  const paying = charged.filter((l) => !paidOff.includes(l))
  return [
    ...paidOff.map((l) => slots.workingLedgerEventLoanPaidOff(l.name)),
    ...(paying.length > 0 ? [slots.workingLedgerLoanOn(paying.map((l) => l.name))] : []),
  ]
}

/** One reason, worded — `null` for `stillShort`, which is never a reason of its own: it reads inside a
 *  run, or beside other events as where its short streak began (`shortSinceLine`). `calendarYear` is the year the
 *  event sits in (a loan's end names the year before it, its last payment's). A loan event whose index the draft does
 *  not hold is `null` too: intake builds every loan event from this draft's own list, so it never happens. */
function eventLine(e: WorkingYearLedgerEvent, d: ScenarioDraft, calendarYear: number): string | null {
  switch (e.code) {
    case 'claim':
      // Beside a survivor benefit, the line says which of the two it is.
      return d.forOne !== undefined ? copy.workingLedgerEventOwnClaimOne : slots.workingLedgerEventClaim(whoFor(d, e.person))
    case 'spousalStart':
      return slots.workingLedgerEventSpousalStart(whoFor(d, e.person))
    case 'claimFullYear':
      return d.forOne !== undefined ? copy.workingLedgerEventOwnFullYearOne : slots.workingLedgerEventClaimFullYear(whoFor(d, e.person))
    case 'spousalFullYear':
      return slots.workingLedgerEventSpousalFullYear(whoFor(d, e.person))
    case 'survivorStart':
      return copy.survivorBenefitStarts
    case 'survivorFullYear':
      return copy.workingLedgerEventSurvivorFullYear
    case 'medicareStarts':
      return slots.workingLedgerEventMedicareStarts(whoFor(d, e.person))
    case 'turns65':
      return slots.workingLedgerEventTurns65(whoFor(d, e.person))
    case 'catchUpStepDown':
      return slots.workingLedgerEventCatchUpStepDown(whoFor(d, e.person))
    case 'payUp':
      return slots.workingLedgerEventPayUp(whoFor(d, e.person))
    case 'payDown':
      return slots.workingLedgerEventPayDown(whoFor(d, e.person))
    case 'depositsUp':
      return slots.workingLedgerEventDepositsUp(whoFor(d, e.person))
    case 'depositsDown':
      return slots.workingLedgerEventDepositsDown(whoFor(d, e.person))
    case 'depositsLessPretax':
      return slots.workingLedgerEventDepositsLessPretax(whoFor(d, e.person))
    case 'incomeStarts':
      return slots.workingLedgerEventIncomeStarts(whoFor(d, e.person))
    case 'incomeEnds':
      return slots.workingLedgerEventIncomeEnds(whoFor(d, e.person))
    case 'loanStarts': {
      const loan = d.loans?.[e.loan]
      return loan === undefined ? null : calendarYear === loan.balanceYear ? slots.workingLedgerEventLoanStarts(loan.name) : slots.workingLedgerEventLoanMore(loan.name)
    }
    case 'loanEnds': {
      const name = loanNameFor(d, e.loan)
      return name === undefined ? null : slots.workingLedgerEventLoanEnds(name, calendarYear - 1)
    }
    case 'loanPaidOff': {
      const name = loanNameFor(d, e.loan)
      return name === undefined ? null : slots.workingLedgerEventLoanPaidOff(name)
    }
    case 'purchase': {
      const name = d.purchases?.[e.purchase]?.name
      return name === undefined ? null : slots.workingLedgerEventPurchase(name)
    }
    case 'earningsTestStep':
      return copy.workingLedgerEventEarningsTest
    case 'stateRateStep':
      return copy.workingLedgerEventStateRate
    case 'seniorBonusSunset':
      return copy.workingLedgerEventSeniorBonusEnds
    case 'saltCapDrop':
      return copy.workingLedgerEventSaltCapDrop
    case 'erosion':
      return copy.workingLedgerErosion
    case 'stillShort':
      return null
  }
}

const STOPGAP_YEAR = (y: WorkingYearLedgerLaterYear, d: ScenarioDraft): string[] =>
  y.withheldBasis === 'fraYearAtMost' ? [slots.workingLedgerLaterAtMost(birthMonthAskFor(d))] : []

/** Where a short year that only CONTINUES earlier short years says they began (`stillShort` beside the
 *  events it names, none of which can have made it short — the whole-file review's L-D1): the first year
 *  of its unbroken short streak, walked back over the short years the picture names (every short year is
 *  named, KTD12), into year 0 when that is short too. `null` if no short year comes right before it —
 *  the producer's contract says one always does, and the picture then adds no line rather than a wrong
 *  one. */
function shortSinceLine(ledger: WorkingYearLedger, y: WorkingYearLedgerLaterYear): string | null {
  if (!y.events.some((e) => e.code === 'stillShort')) return null
  let first = y
  for (let i = ledger.laterYears.indexOf(y) - 1; i >= 0; i--) {
    const prev = ledger.laterYears[i]!
    if (prev.yearsIn !== first.yearsIn - 1 || prev.bottomLine >= 0) break
    first = prev
  }
  if (first.yearsIn === 1 && ledger.year0.bottomLine < 0) return slots.workingLedgerStillShortSince(ledger.year0.calendarYear)
  return first === y ? null : slots.workingLedgerStillShortSince(first.calendarYear)
}

/** One later line (a year, or a run of short years) as its row. Exported for the Goals page's money picture card. */
export function laterRow(line: LaterLine, d: ScenarioDraft, ledger: WorkingYearLedger): RowSpec {
  const year0 = ledger.year0.calendarYear
  const since = (y: WorkingYearLedgerLaterYear): string[] => {
    const s = shortSinceLine(ledger, y)
    return s === null ? [] : [s]
  }
  if (line.kind === 'year') {
    const y = line.year
    const reasons = [...y.events.map((e) => eventLine(e, d, y.calendarYear)).filter((s): s is string => s !== null), ...since(y)]
    return {
      stack: true,
      label: slots.workingLedgerLaterYear(y.calendarYear),
      value:
        y.bottomLine < 0
          ? slots.workingLedgerLaterShort(formatMoney(-y.bottomLine))
          : slots.workingLedgerLaterLeftOver(formatMoney(y.bottomLine)),
      details: [...reasons, ...STOPGAP_YEAR(y, d)],
    }
  }
  const first = line.years[0]!
  const last = line.years[line.years.length - 1]!
  const shorts = line.years.map((y) => -y.bottomLine)
  const smaller = Math.min(...shorts)
  const larger = Math.max(...shorts)
  const anchor = line.anchor
  const reasons =
    anchor === null
      ? [slots.workingLedgerStillShortSince(year0)]
      : [...anchor.events.map((e) => eventLine(e, d, anchor.calendarYear)).filter((s): s is string => s !== null), ...since(anchor)]
  const single = line.years.length === 1
  return {
    stack: true,
    label: single
      ? slots.workingLedgerLaterYear(first.calendarYear)
      : slots.workingLedgerLaterRun(first.calendarYear, last.calendarYear),
    value: single
      ? slots.workingLedgerLaterShort(formatMoney(smaller))
      : smaller === larger
        ? slots.workingLedgerLaterShortEach(formatMoney(smaller))
        : slots.workingLedgerLaterShortRange(formatMoney(smaller), formatMoney(larger)),
    details: [...reasons, ...(line.years.some((y) => y.withheldBasis === 'fraYearAtMost') ? [slots.workingLedgerLaterAtMost(birthMonthAskFor(d))] : [])],
  }
}

/** What the run does with year 0's held-back months, in words (KTD11): when every one is credited, the
 *  one sentence; otherwise each reason the run credits some none, then "the rest" for any it credits —
 *  never a raise the run does not count. */
function heldBackRaiseLines(r: WorkingYearHeldBackRaise, d: ScenarioDraft): string[] {
  if (!r.untilBirthMonth && !r.pastFullRetirementAge) return r.credited ? [copy.workingLedgerHeldBackNote] : []
  return [
    ...(r.untilBirthMonth ? [slots.workingLedgerHeldBackNoteUntilBirthMonth(birthMonthAskFor(d))] : []),
    ...(r.pastFullRetirementAge ? [copy.workingLedgerHeldBackNotePastFra] : []),
    ...(r.credited ? [copy.workingLedgerHeldBackNoteRest] : []),
  ]
}

/** Where a working year's state tax on PAY went, by the W answer's state reading — `null` where the run
 *  itself charges it (NC) or there is none to charge (FL); otherwise the household holds it in W, said
 *  under the tax line, or on the W line when no tax line shows. Exhaustive over the readings, so a
 *  reading added later fails to compile here instead of silently dropping the line (insight 147). */
const STATE_TAX_IN_W: Readonly<
  Record<WorkingYearStateTaxReading, { readonly underTaxLine: CopyKey; readonly onCostLine: CopyKey } | null>
> = {
  'agi-derived': null,
  none: null,
  'class-based': { underTaxLine: 'workingLedgerIncomeTaxStatePayInW', onCostLine: 'workingLedgerCostStatePayInW' },
  unpriced: { underTaxLine: 'workingLedgerIncomeTaxStateInW', onCostLine: 'workingLedgerCostStateInW' },
}

/** The W line's monthly echo. A TYPED figure echoes its own stored unit, "as you gave it" — the one
 *  unit the draft records the household choosing. A KEPT figure (build 2's KTD10 stamp) echoes a month
 *  plainly: its money is the quote the household kept, yearly, so "$7,000 a month, as you gave it" would name a figure it
 *  never gave. So does an answer in two parts with a premium in it, or one given line by line: the sum is B9's, not a
 *  figure they typed.
 *  A CONFIRMED quote has no stored unit (the spend period can be relabelled after it), so it echoes only
 *  while the quote itself reads monthly, and never claims "as you gave it" (the b9-3 review: a relabel
 *  made that sentence false). `null` for a yearly answer. Where the run charges more than the answer, the line says why instead:
 *  an echo of the answer would stand under a figure it doesn't come to. */
function monthlyEcho(d: ScenarioDraft): string | null {
  if (raisedWorkingCost(planForOne(d)) !== undefined) return slots.laterJobCosts(copy.firstStopCame)
  const w = d.workingYearCost
  if (w === undefined) return null
  const monthly = formatMoney(workingYearCostFigure(w) / 12)
  if (w.kind === 'entered') {
    if (w.entryPeriod !== 'month') return null
    return w.keptOverQuoteReal !== undefined || (w.premiumsReal ?? 0) > 0 || w.itemized !== undefined ? slots.workingLedgerMonthlyPlain(monthly) : slots.workingLedgerMonthlyEcho(monthly)
  }
  const quote = workingYearQuote(d)
  return quote.source === 'spending' && quote.period === 'month' ? slots.workingLedgerMonthlyPlain(monthly) : null
}

/** The picture of a built ledger, in the household's words. `aged`: the plan was built before this calendar year
 *  (`planClockAnchor`), so the picture shows its first working year as entered. */
export function ledgerPicture(ledger: WorkingYearLedger, draft: ScenarioDraft, aged: boolean): LedgerPicture {
  const y0 = ledger.year0
  const { comingIn, goingOut, alsoFromSavings } = y0
  // The run's OWN carried working-year investment income (working members only — `buildDateInput`'s
  // array, the one the floor taxes). R5 keeps it out of Coming in, yet the tax line's figure includes
  // its tax (KTD8), so that line says so in the household's number — never a figure the reader must
  // back out of the tax themselves (the b9-3 walk and review, both).
  const investment = (buildDateInput(draft)?.workingYearInvestmentByPerson ?? []).reduce((s, x) => s + x, 0)
  // The tax line says what it holds (the b9-5 re-walk): "federal and state" only where the run charged a
  // state slice (NC on everything; PA on the income other than pay), "federal" elsewhere. Where the W step
  // asked the household to fold its state's tax on PAY into W — an unpriced state, or PA, whose tax on pay
  // the tool doesn't work out — a line says where that tax went, whatever the slice: under the tax line
  // where there is one, and on the W line where there is none (a year with no federal tax on the outside
  // income — the whole-file review). The reading is the W step's own (draft-keyed, KTD18), so the two
  // surfaces say the same thing.
  const stateTaxCharged = y0.taxOnOutsideIncomeState.dollars > 0
  const stateTaxInW = STATE_TAX_IN_W[workingYearStateTaxReading(draft)]
  const taxLineShows = goingOut.taxOnOutsideIncome.dollars > 0
  const amount = (dollars: number) => slots.workingLedgerAmount(formatMoney(dollars))
  const outflow = (dollars: number) => slots.workingLedgerOutflow(formatMoney(dollars))

  const heldBack = y0.socialSecurityHeldBack.dollars
  // A cut can take the whole of a benefit someone has started: the row then shows its $0, with the cut said under it.
  const cutToNothing = draft.socialSecurityCutPct === 100 && draft.people.some((p) => (p.pia ?? 0) > 0 && p.currentAge !== undefined && p.socialSecurityClaimAge !== undefined && p.currentAge >= p.socialSecurityClaimAge)
  const comingInRows: RowSpec[] = [
    ...(comingIn.pay.dollars > 0 ? [{ label: copy.workingLedgerPay, value: amount(comingIn.pay.dollars) }] : []),
    ...(comingIn.socialSecurity.dollars > 0 || heldBack > 0 || cutToNothing
      ? [
          {
            label: copy.workingLedgerSocialSecurity,
            value: amount(comingIn.socialSecurity.dollars),
            details: [
              ...(draft.socialSecurityCutPct !== undefined ? [slots.ssCutOn(draft.socialSecurityCutPct)] : []),
              ...(heldBack > 0
                ? [
                    y0.withheldBasis === 'fraYearAtMost'
                      ? slots.workingLedgerSsHeldBackAtMost(formatMoney(heldBack), birthMonthAskFor(draft))
                      : slots.workingLedgerSsHeldBack(formatMoney(heldBack)),
                    ...heldBackRaiseLines(y0.heldBackRaise, draft),
                  ]
                : []),
            ],
          },
        ]
      : []),
    ...(comingIn.otherIncome.dollars > 0
      ? [{ label: copy.workingLedgerOtherIncome, value: amount(comingIn.otherIncome.dollars) }]
      : []),
  ]
  const echo = monthlyEcho(draft)
  const goingOutRows: RowSpec[] = [
    ...(goingOut.payrollTax.dollars > 0
      ? [{ label: copy.workingLedgerPayrollTax, value: outflow(goingOut.payrollTax.dollars) }]
      : []),
    ...(taxLineShows
      ? [
          {
            label: stateTaxCharged ? copy.workingLedgerIncomeTaxFederalState : copy.workingLedgerIncomeTaxFederal,
            value: outflow(goingOut.taxOnOutsideIncome.dollars),
            details: [
              ...(investment > 0 ? [slots.workingLedgerIncomeTaxInvestment(formatMoney(investment))] : []),
              ...(stateTaxInW === null ? [] : [copy[stateTaxInW.underTaxLine]]),
            ],
          },
        ]
      : []),
    ...(goingOut.ownDeposits.dollars > 0
      ? [{ label: copy.workingLedgerDeposits, value: outflow(goingOut.ownDeposits.dollars) }]
      : []),
    ...(goingOut.workingYearCost.dollars > 0
      ? [
          {
            label: copy.workingLedgerCost,
            value: outflow(goingOut.workingYearCost.dollars),
            details: [
              ...(echo === null ? [] : [echo]),
              // The picture has no line for a premium paid through work or by a worker (the run charges none), so
              // the figure's own line says where one belongs, above the left over it would otherwise sit inside.
              ownCoverPerson(draft) === null ? copy.workingLedgerCostPremiumsInW : copy.workingLedgerCostPremiumsInWOwn,
              ...(stateTaxInW !== null && !taxLineShows ? [copy[stateTaxInW.onCostLine]] : []),
            ],
          },
        ]
      : []),
    // Gap 4's U12 (KTD8, KTD12): the year's loan payments, their own line after the figure for a working year, naming
    // each loan the line holds — those whose own schedule charges the plan's first year (the walk the engine's series
    // is summed from, `loanSchedule.ts`; never a figure here).
    ...(goingOut.loanPayments !== undefined && goingOut.loanPayments.dollars > 0
      ? [
          {
            label: copy.workingLedgerLoanPayments,
            value: outflow(goingOut.loanPayments.dollars),
            details: year0LoanDetails(draft),
          },
        ]
      : []),
    ...(goingOut.purchaseCost !== undefined && goingOut.purchaseCost.dollars > 0
      ? [
          {
            label: copy.workingLedgerPurchases,
            value: outflow(goingOut.purchaseCost.dollars),
            details: [slots.workingLedgerPurchaseOn(purchasesInYear(draft, draft.startCalendarYear).map((p) => p.name))],
          },
        ]
      : []),
  ]
  const short = y0.bottomLine < 0
  const bottomRows: RowSpec[] = [
    short
      ? {
          label: copy.workingLedgerShort,
          value: outflow(-y0.bottomLine),
          details: [copy.workingLedgerShortNote],
          emphasis: true,
        }
      : {
          label: copy.workingLedgerLeftOver,
          value: amount(y0.bottomLine),
          // No note (build 2): the left-over question right after the picture says what happens to it, and
          // nothing inside this shared picture may read the answer (the panel's W row holds it whole, R6).
          details: [],
          emphasis: true,
        },
  ]
  const surcharge = alsoFromSavings.medicareSurcharge.dollars
  const savingsRows: RowSpec[] = [
    ...(alsoFromSavings.coverBeforeMedicare !== undefined
      ? [{ label: copy.workingLedgerOwnCover, value: amount(alsoFromSavings.coverBeforeMedicare.dollars), details: [copy.workingLedgerOwnCoverFull, ...(discountWhileWorking(draft) ? [copy.workingLedgerOwnCoverDiscount] : [])] }]
      : []),
    ...(alsoFromSavings.medicarePremiums.dollars > 0
      ? [
          {
            label: copy.workingLedgerMedicare,
            value: amount(alsoFromSavings.medicarePremiums.dollars),
            details: surcharge > 0 ? [slots.workingLedgerMedicareSurcharge(formatMoney(surcharge))] : [],
          },
        ]
      : []),
    ...(alsoFromSavings.medicareExtras.dollars > 0
      ? [{ label: copy.workingLedgerMedicareExtras, value: amount(alsoFromSavings.medicareExtras.dollars) }]
      : []),
  ]
  const later = laterLines(ledger.laterYears).map((line) => laterRow(line, draft, ledger))
  return {
    lead: aged ? slots.workingLedgerLeadAged(y0.calendarYear) : slots.workingLedgerLead(y0.calendarYear),
    comingIn: { legend: copy.workingLedgerComingIn, rows: comingInRows },
    goingOut: { legend: copy.workingLedgerGoingOut, rows: goingOutRows },
    bottom: { legend: copy.workingLedgerBottomLine, rows: bottomRows },
    savings: { legend: copy.workingLedgerAlsoFromSavings, rows: savingsRows },
    savingsTax: y0.savingsTaxLine ? copy.workingLedgerSavingsTax : null,
    later: { legend: copy.workingLedgerLaterHeading, rows: later },
  }
}

/** The `'unknown'` face's lines (U8): no `<dl>` and no zeros — one calm line, then what stands in the way in the
 *  missing facts' own words (`missingFactLines`), or — with nothing missing — a plain "can't work it out" (the engine
 *  refused the run). The lead says "yet" only where every blocker is one the household can still enter. (The walk's face
 *  pointed at its answer strip instead; both left with Act 6 · RC14, and every host now echoes the facts.) */
export function ledgerUnknownLines(draft: ScenarioDraft): readonly string[] {
  const missing = missingRequiredFacts(draft)
  // A first stop this year, or already passed, leaves no whole working year before it: nothing is wrong with what they entered.
  if (missing.length === 0 && typedStopsFor(draft)?.firstStop === 0) return [copy.workingLedgerNoFullYear]
  const { stillNeeded, cannotPrice } = missingFactLines(missing)
  const answerable = stillNeeded !== null && cannotPrice === null
  return [
    answerable ? copy.workingLedgerUnknownLead : copy.workingLedgerUnknownLeadFinal,
    ...(stillNeeded !== null ? [stillNeeded] : []),
    ...(cannotPrice !== null ? [cannotPrice, copy.answerCannotPriceTail] : []),
    ...(missing.length === 0 ? [copy.workingLedgerUnknownRefused] : []),
  ]
}
