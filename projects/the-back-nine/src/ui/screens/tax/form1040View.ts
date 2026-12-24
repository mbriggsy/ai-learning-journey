/**
 * src/ui/screens/tax/form1040View.ts: Tax → Tax Estimate → Details, the pure composer (tax by year; RightCapital's 1040,
 * ref §2.18). One plan year laid out on the lines of the 2026 Form 1040 (irs.gov, read 2026-12-23), from the plan's own
 * row in the steady market. It works out no tax: each line is the engine's figure (`LedgerTaxParts`) or a sum of lines.
 *
 * A LINE B9 CAN'T FILL IS BLANK, with the reason beside it: never a guess, never a $0 that reads as an answer. Where B9
 * keeps one figure for two lines, the two share a row and the row says so.
 *
 * It adds up by hand: every figure is rounded to the dollar first, then summed, as the form's own instructions allow, and
 * the page ends on the Estimate tab's own total. In future dollars (`futureDollars.ts`) every line comes off the raised row, so
 * the same sums hold, and the head names the year's dollars.
 */
import { copy, slots } from '../../copy'
import { inEachYearsDollars } from '../../futureDollars'
import { priceFrameYear } from '@engine/priceIndex'
import { priceFrameOfMeta } from '../../workbench/tableRun'
import type { RunRows } from '../retirement/cashFlowsView'
import type { MapsScrubber } from '../retirement/mapsView'
import { charitableGiving, medicalDeductionFloor } from '@engine/constants'
import type { TableMeta } from '../../workbench/tableRun'
import { chosenYear, dollars, passedYearNote, pastLossesOf, pastLossesWords, printed, printedDeductionPartsOf, printedSigned, stateClauseIn, yearDollarLines, yearTaxNotes, type SplitRow } from './taxEstimateView'

export interface FormLine {
  /** The form's own line number, or two that share a row; empty for a part of the row above and for lines off the form. */
  readonly line: string
  readonly label: string
  /** The figure, or null for a line B9 leaves blank. */
  readonly amount: string | null
  /** Why a line is blank, how it differs from the form's, or what the year's income is in today's dollars. */
  readonly why?: string
  /** `part`: shown on the form's inner column, not added again. `total`: a sum. */
  readonly role?: 'part' | 'total'
}

export interface FormSection {
  readonly id: 'income' | 'deductions' | 'tax' | 'other'
  /** Null where nothing follows it but the total: the taxes off the form, for a household with none. */
  readonly title: string | null
  readonly lines: readonly FormLine[]
}

export type Form1040View =
  | { readonly kind: 'waiting' | 'withheld'; readonly words: string }
  | {
      readonly kind: 'form'
      readonly year: number
      readonly filing: string
      /** What the form is, and whose dollars it is in. */
      readonly about: string
      readonly scrubber: MapsScrubber
      readonly heading: string
      readonly sections: readonly FormSection[]
      readonly notes: readonly string[]
      readonly updating: boolean
    }

export interface Form1040Input {
  readonly year: number | null
  readonly plan: RunRows
  readonly stateClause: string | null
  readonly ruleClause?: string | null
  /** The household's own Social Security cut (`cutLineOf`), which line 6a's figure counts; null or absent with none. */
  readonly cutLine?: string | null
}

const sum = (xs: readonly number[]): number => xs.reduce((s, x) => s + dollars(x), 0)

/** A share of income as its lines name it: "7.5", "0.5". */
const percentOf = (share: number): string => String(Math.round(share * 1000) / 10)

/** The form's lines for one row, in its order. `deducts`: what the plan's run could deduct (`TableMeta.deducts`). `incomeToday`: said
 *  under line 9 ({@link yearDollarLines}). */
export function formSections(r: SplitRow, year: number, { statePriced, deducts, pastLossesLowerNc }: Pick<TableMeta, 'statePriced' | 'deducts' | 'pastLossesLowerNc'>, incomeToday: string | null): readonly FormSection[] {
  const p = r.taxParts
  const wages = sum(r.payTaxableByPerson)
  const qualified = dollars(p.qualifiedDividends)
  const dividends = dollars(p.interest) + qualified
  const retirement = sum([p.pretaxTaxed, r.conversion, p.inheritedTaxed])
  const security = dollars(p.socialSecurityTaxed)
  // Line 7a is one net figure, as on the form: the gains left after past losses, less what those losses take off other income.
  const gain = Math.max(0, dollars(p.gain) - qualified) - pastLossesOf(r)
  const lossWords = pastLossesWords(r, year, { ...(pastLossesLowerNc ? { pastLossesLowerNc } : {}) })
  const additional = sum([...r.otherIncomeByPerson.map((o) => o.taxable), p.enteredInvestment])
  // Each reason only where the household has that income.
  const additionalWhy = [
    ...(dollars(p.enteredInvestment) > 0 ? [copy.form1040EnteredWhy] : []),
    ...(r.otherIncomeByPerson.some((o) => dollars(o.taxable) > 0) ? [copy.form1040AdditionalWhy] : []),
  ]
  const total = wages + dividends + retirement + security + gain + additional
  const used = printedDeductionPartsOf(r)
  const { itemized } = used
  const given = dollars(r.iraGift?.total ?? 0)
  const tax = sum([p.ordinaryTax, p.gainsTax])
  const extra = sum([p.surtax, p.additionalMedicare])
  const unknown = dollars(p.unknownKindTax)
  const state = dollars(p.stateTax)
  const payroll = dollars(r.workingYear?.payrollTax ?? 0) - dollars(p.additionalMedicare)
  const line = (no: string, label: string, n: number, more: Partial<FormLine> = {}): FormLine => ({ line: no, label, amount: printed(n), ...more })
  // The three lines past losses can take under $0. Line 15 stops at $0, as the form says.
  const signed = (no: string, label: string, n: number, more: Partial<FormLine> = {}): FormLine => line(no, label, n, { amount: printedSigned(n), ...more })
  const blank = (no: string, label: string, why: string): FormLine => ({ line: no, label, amount: null, why })
  const offForm = [
    ...(unknown > 0 ? [line('', copy.taxEstimatePartUnknown, unknown)] : []),
    ...(statePriced ? [line('', copy.taxEstimatePartState, state)] : []),
    ...(r.workingYear !== undefined ? [line('', copy.form1040Payroll, payroll)] : []),
  ]
  const part = (label: string, n: number, no = ''): FormLine[] => (dollars(n) === 0 ? [] : [line(no, label, n, { role: 'part' })])
  const deductionLines: FormLine[] =
    itemized !== undefined
      ? [
          line('12e', copy.form1040Itemized, itemized.total, { why: copy.form1040ItemizedWhy }),
          ...part(copy.form1040PartStateLocal, itemized.stateAndLocal),
          ...part(copy.form1040PartHomeLoans, itemized.homeInterest),
          ...part(slots.form1040PartGiving(percentOf(charitableGiving.value.floorShareOfIncome)), itemized.giving),
          ...part(slots.form1040PartMedical(percentOf(medicalDeductionFloor.value)), itemized.medical),
          ...(itemized.cut > 0 ? [signed('', copy.form1040PartCut, -itemized.cut, { role: 'part' })] : []),
          blank('12f', copy.form1040Charity, copy.form1040CharityItemized),
        ]
      : [
          line('12e', copy.form1040Standard, used.standard, { why: deducts === undefined ? copy.form1040StandardWhy : copy.form1040StandardLarger }),
          deducts?.giving === true ? line('12f', copy.form1040Charity, used.giving, given > 0 ? { why: copy.form1040CharityFromIra } : {}) : blank('12f', copy.form1040Charity, copy.form1040CharityNone),
        ]
  return [
    {
      id: 'income',
      title: copy.form1040Income,
      lines: [
        line('1a', (r.pretaxPremium ?? 0) > 0 ? copy.form1040WagesPremiums : copy.form1040Wages, wages),
        line('2a', copy.form1040TaxFree, p.taxFreeInterest, { role: 'part' }),
        line('3a', copy.form1040Qualified, qualified, { role: 'part' }),
        line('2b, 3b', copy.form1040Dividends, dividends, { why: copy.form1040DividendsWhy }),
        ...(given > 0 ? [line('4a, 5a', copy.form1040RetirementAll, retirement + given, { role: 'part', why: slots.form1040GivenWhy(printed(given)) })] : []),
        line('4b, 5b', copy.form1040Retirement, retirement, { why: copy.form1040RetirementWhy }),
        ...part(copy.form1040RetirementDraw, p.pretaxTaxed),
        ...part(copy.form1040RetirementConversion, r.conversion),
        ...part(copy.form1040RetirementInherited, p.inheritedTaxed),
        line('6a', copy.form1040Security, r.socialSecurity, { role: 'part' }),
        line('6b', copy.form1040SecurityTaxed, security),
        signed('7a', copy.form1040Gain, gain, lossWords.length > 0 ? { why: lossWords.join(' ') } : {}),
        line('8', copy.form1040Additional, additional, additionalWhy.length > 0 ? { why: additionalWhy.join(' ') } : {}),
        signed('9', copy.form1040TotalIncome, total, { role: 'total', ...(incomeToday !== null ? { why: incomeToday } : {}) }),
        blank('10', copy.form1040Adjustments, sum(r.payByPerson) > 0 ? copy.form1040AdjustmentsWhy : copy.form1040NotCounted),
        signed('11a', copy.form1040Agi, total, { role: 'total' }),
      ],
    },
    {
      id: 'deductions',
      title: copy.form1040Deductions,
      lines: [
        ...deductionLines,
        line('13a', copy.form1040Senior, used.senior),
        blank('13b', copy.form1040Business, copy.form1040NotCounted),
        line('14', copy.form1040DeductionTotal, used.total, { role: 'total' }),
        line('15', copy.form1040Taxable, total - used.total, { role: 'total', ...(dollars(p.gainTaxable) > 0 ? { why: copy.form1040TaxableWhy } : {}) }),
      ],
    },
    {
      id: 'tax',
      title: copy.form1040Tax,
      lines: [
        line('16', copy.form1040IncomeTax, tax),
        ...part(copy.form1040GainsTax, p.gainsTax),
        blank('17', copy.form1040Amt, copy.form1040AmtWhy),
        blank('19, 20', copy.form1040Credits, r.acaIncome !== undefined ? copy.form1040CreditsWhy : copy.form1040NoCredits),
        line('23', copy.form1040Other, extra, r.earlyPretaxDraw ? { why: copy.taxYearEarlyDraw } : {}),
        ...part(copy.taxEstimatePartSurtax, p.surtax),
        ...part(copy.form1040AdditionalMedicare, p.additionalMedicare),
        line('24a', copy.form1040TotalTax, tax + extra, { role: 'total' }),
      ],
    },
    {
      id: 'other',
      title: offForm.length > 0 ? copy.form1040OffForm : null,
      lines: [
        ...offForm,
        line('', copy.form1040AllTaxes, tax + extra + unknown + state + Math.max(0, payroll), { role: 'total' }),
      ],
    },
  ]
}

export function form1040View(input: Form1040Input): Form1040View {
  const { plan } = input
  if (plan.kind === 'withheld') return { kind: 'withheld', words: plan.words }
  if (plan.kind === 'error') return { kind: 'withheld', words: copy.calibrationError }
  if (plan.kind !== 'ready') return { kind: 'waiting', words: copy.calibrationWaiting }
  const chosen = chosenYear(plan, input.year)
  if (chosen === null) return { kind: 'withheld', words: copy.taxYearNoSplit }
  const { rows, row, year, scrubber } = chosen
  const last = plan.rows.at(-1)!
  const { incomeToday, rest } = yearDollarLines(plan.meta, row)
  return {
    kind: 'form',
    year,
    filing: [row.filing === 'mfj' ? copy.form1040Joint : copy.form1040Single, ...passedYearNote(plan.meta, year)].join(' '),
    about: inEachYearsDollars(plan.meta) ? slots.form1040NotAReturnEach(Math.max(year, priceFrameYear(priceFrameOfMeta(plan.meta)))) : copy.form1040NotAReturn,
    scrubber,
    heading: scrubber.years[scrubber.index]!.text,
    sections: formSections(row, year, plan.meta, incomeToday),
    notes: [
      ...(input.cutLine != null ? [input.cutLine] : []),
      ...(plan.meta.track === 'floor' ? [copy.taxEstimateFloorTrack] : []),
      ...rest,
      ...(row.workingYear !== undefined ? [copy.taxYearWorking] : []),
      ...yearTaxNotes({ ...row, earlyPretaxDraw: false }, plan.meta.stateTaxReading, plan.meta.spendingFrom), // line 23 says the early draw's
      copy.form1040PaymentsNote,
      ...stateClauseIn(row, plan.meta.stateTaxReading, input.stateClause, plan.meta.spendingFrom),
      ...(dollars(row.taxParts.unknownKindTax) > 0 ? [copy.taxYearUnknownKind] : []),
      ...(last.ranOut ? [slots.taxYearRunsOut(plan.meta.startCalendarYear + last.t)] : []),
      ...(rows.length < plan.rows.length ? [copy.taxYearSomeNoSplit] : []),
      ...(input.ruleClause != null ? [input.ruleClause] : []),
    ],
    updating: plan.updating,
  }
}
