/**
 * src/ui/screens/profile/drawers/accountFields.ts: the account drawer, its pure half (Act 6 · RC13a). One account is one
 * record shown on two cards: its deposits on Savings, its balance and mix on Net Worth, its name, owner and kind on both.
 * The drawer opens on the facet its page shows (`deposits` or `holdings`); a new account from Net Worth shows all of it.
 *
 * The account is built by the walk's ONE decision tree (`buildAccount`, moved out of `AccountEntry.tsx`): a missing kind
 * or balance, a typed split that is not 100%, and the C1 ceilings at Add time, each refusal on the field it names; the
 * ceilings across every account of one owner and one kind are the accounts step's Continue rules, which the frame runs on
 * Save (`drawerSave.ts`), so two accounts of one owner over the shared limit are refused exactly as intake refuses them.
 *
 * THE MIX, by hand or by fund. By hand is the walk's own entry (the three legs, `allocation.ts`'s `classifyLegs`: blank
 * legs commit no mix and the missing-fact gate names it; a typed split that misses 100 never commits). By fund is the
 * account's `ticker`, the path `intakeMap`'s `blendSourceOf` already reads (the dev seeds' VTI and VFIFX): a fund the
 * bundled table knows reads the fund company's own mix; one it doesn't asks the household's mix for that ticker, kept in
 * `tickerClassifications` (answered once, used by every account that holds it): a single stock (saved as the `simple`
 * choice `stocks`, which nothing else writes) or a fund's split, by the same three legs. A ticker'd account keeps no
 * hand-entered mix (the run never reads one beside a ticker). By its holdings (schema version 17, `holdings`): each fund or
 * stock and its dollars, and its cash ({@link readHoldings}); the typed balance stays the balance, and lines that miss it
 * by a dollar or more are refused (docs/decisions/portfolio-holdings.md).
 *
 * AN INHERITED IRA (U13) is the kind's own field set: who inherited it, its balance and its mix, then its questions, the
 * one decision tree `walkInheritedQuestions` (`src/intake/inheritedIraQuestions.ts`) asks and judges; never a deposit, a
 * match or an HSA's employer money. Its kind is locked: added only from Net Worth's own Add entry, and never one an
 * ordinary account can become. Save builds its facts from the walk, or names the question that refuses it.
 *
 * A BROKERAGE ACCOUNT'S 1099 FIGURES (the yearly yield build's U5; R14, KTD5, AE7): an optional section under the mix, the
 * tax year (a choice of the two tax years before the year the balances are entered, `balancesYearFor`'s frame, the newer
 * first) and seven dollar boxes, ALL OR NOTHING ({@link readYieldForm}): every box blank uses the estimate (no form, and a
 * saved one is cleared), every box answered is the form, a $0 typed is a real $0, and anything between is refused on each
 * blank box. Each box is the kit's `MoneyInput`, so text its parser refuses keeps its own words and stops Save in the
 * drawer frame (`data-typed-refused`, insight 180): blank, 0 and refused stay three things (insight 059). A bank account
 * shows two of the seven until asked for the rest ({@link bankYieldShort}, his sit-down's note 29). The form rides
 * every edit and leaves only with the kind (`takesYieldForm`, the one keep-and-drop rule). Above it, the dollar sentence
 * ({@link accountYieldSentence}) reads the run's one producer (`taxableYield.ts`) on the draft this Save would write.
 *
 * A Save with nothing changed writes nothing.
 */
import { asksDeducted, buildAccount, accountFormFrom, takesYieldForm, type AccountFormState } from '@intake/accountForm'
import { liveMixPath } from '@intake/mixPath'
import { isBankAccount } from '@intake/accountKinds'
import { datedBalances, heldInEarlierMonth } from '@store/balanceDates'
import { accountName } from '../../investment/investmentView'
import { isSingleStock } from '@intake/householdMix'
import { classifyLegs, legsOf, type Legs } from '@intake/allocation'
import { accountField, allRuleFields, validateDraft, type FieldPath } from '@intake/sanity'
import { carriesWorkingYearCost, workingYearLedgerForRun } from '@intake/intakeMap'
import { workingYearCostStaleness } from '@intake/workingYearQuote'
import { depositStepRefusal, depositStepRows, depositStepsOf, depositStepsReread, type DepositStepRow } from './depositStepFields'
import { findBlendRow, type TickerBlendRow } from '@engine/reference/tickerBlend'
import {
  canonicalIdentityToken,
  YIELD_FORM_MIN_DECEMBER_BALANCE,
  type AccountKind,
  type EnteredAccount,
  type HoldingV17,
  type InheritedPace,
  type SpendEntryPeriod,
  type TickerClassification,
  type YieldFormV12,
} from '@shared/model'
import {
  INHERITED_OWNER_BORN_FROM,
  INHERITED_QUESTION_IDS,
  inheritedAnswersFrom,
  walkInheritedQuestions,
  type InheritedAnswers,
  type InheritedContext,
  type InheritedInvalid,
  type InheritedQuestionId,
  type InheritedRefusal,
  type InheritedWalk,
} from '@intake/inheritedIraQuestions'
import { rereadIn } from '@intake/entryPeriod'
import { formatMoney } from '@intake/moneyFormat'
import { tablePerson } from '../../../workbench/tableRun'
import type { ScenarioDraft } from '@store/memoryModel'
import { lateIn, runsOn, speaksToOne, spoken } from '../forOne'
import type { FieldErrors } from './drawerSave'
import { fieldErrorText } from '@intake/fieldErrors'
import { copy, slots, type AccountDrop } from '../../../copy'
import { oneTimeSaveYear, type BalancesYear } from '../../../resultSave'
import { estimateDollars, formDollars, mixWords } from '../../../yieldDollars'

/** Which part of the account a drawer shows: what goes in and into which account (on Savings: `deposits` an account already
 *  there, `saving` a new one, his sit-down's notes 27 and 36), what it holds (Net Worth), or all of it. */
export type AccountFacet = 'deposits' | 'holdings' | 'saving' | 'all'

/** One of the 1099 form's seven dollar boxes (every figure of the saved form but its tax year). */
export type YieldBox = Exclude<keyof YieldFormV12, 'taxYear'>

/** Each box's label, by the form's tax year: an exhaustive Record over the saved form's dollar figures (insight 147), so a
 *  figure added to `YieldFormV12` fails to compile here until the drawer asks it. Its order is the drawer's. */
const YIELD_BOX_LABEL: Readonly<Record<YieldBox, (taxYear: number) => string>> = {
  ordinaryDividends: () => copy.yieldFormOrdinaryLabel,
  qualifiedDividends: () => copy.yieldFormQualifiedLabel,
  capitalGainDistributions: () => copy.yieldFormCapitalGainsLabel,
  interest: () => copy.yieldFormInterestLabel,
  treasuryInterest: () => copy.yieldFormTreasuryLabel,
  taxFreeInterest: () => copy.yieldFormTaxFreeLabel,
  decemberBalance: (taxYear) => slots.yieldFormBalanceLabel(taxYear),
}

/** The seven boxes in the drawer's order. */
export const YIELD_BOXES = Object.keys(YIELD_BOX_LABEL) as readonly YieldBox[]

/** A box's label for the form's tax year. */
export const yieldBoxLabel = (box: YieldBox, taxYear: number): string => YIELD_BOX_LABEL[box](taxYear)

/** The drawer's name for one of the form's eight fields (the tax year and the seven boxes). */
export type YieldFormField = `yield.${keyof YieldFormV12}`
export const yieldField = (k: keyof YieldFormV12): YieldFormField => `yield.${k}`
export const YIELD_FORM_FIELDS: readonly YieldFormField[] = [yieldField('taxYear'), ...YIELD_BOXES.map(yieldField)]

/** The form as the drawer holds it: the tax year (always one of the offered years) and each box, `undefined` while blank. */
export interface YieldFormDraft {
  readonly taxYear: number
  readonly boxes: Readonly<Record<YieldBox, number | undefined>>
}

const BLANK_BOXES = Object.fromEntries(YIELD_BOXES.map((b) => [b, undefined])) as Readonly<Record<YieldBox, undefined>>

/** The tax years the form may be for: the two before the year the balances are entered (insight 183: the form's year-end
 *  balance and the balances today belong to one moment), the newer first. `handed` is the shell's frame
 *  (`balancesYearFor`); absent, the draft's own reading (`oneTimeSaveYear`). */
export function yieldTaxYears(d: Pick<ScenarioDraft, 'savedAt' | 'startCalendarYear'>, handed: BalancesYear | undefined): readonly [number, number] {
  const entered = oneTimeSaveYear(d, handed)
  return [entered - 1, entered - 2]
}

/** The drawer's form from a saved one, or blank for the newer offered year. */
function yieldFormDraftFrom(saved: YieldFormV12 | undefined, years: readonly [number, number]): YieldFormDraft {
  if (saved === undefined) return { taxYear: years[0], boxes: BLANK_BOXES }
  const { taxYear, ...boxes } = saved
  return { taxYear, boxes }
}

/** What a bank sends: the 1099-INT's interest, and the statement's December balance every rate divides by. */
export const BANK_YIELD_BOXES: readonly YieldBox[] = ['interest', 'decemberBalance']
const BANK_HIDDEN_BOXES: readonly YieldBox[] = YIELD_BOXES.filter((b) => !BANK_YIELD_BOXES.includes(b))

/** Does a box only the full form shows hold a figure other than 0? A money market fund entered as cash gets a 1099-DIV,
 *  so its form is never cut to the two boxes. */
export const holdsOtherYieldFigure = (f: YieldFormDraft): boolean => BANK_HIDDEN_BOXES.some((b) => (f.boxes[b] ?? 0) !== 0)

/** Is any of the seven boxes filled in? The 1099 section then opens with its boxes drawn (his sit-down's note 41). */
export const yieldFormStarted = (f: YieldFormDraft): boolean => YIELD_BOXES.some((b) => f.boxes[b] !== undefined)

/** Does this account show only its bank's two boxes (note 29)? `shownAll`: the full form was asked for, or needed, since the
 *  drawer opened. */
export const bankYieldShort = (form: Pick<AccountDrawerForm, 'bank' | 'yieldForm'>, shownAll: boolean): boolean =>
  form.bank === true && !shownAll && !holdsOtherYieldFigure(form.yieldForm)

/** The two-box form as {@link readYieldForm} reads it: with either box typed the hidden ones are 0; with both blank they are
 *  blank too, so a saved form cleared in both goes back to the estimate. */
export function withBankYieldZeros(f: YieldFormDraft): YieldFormDraft {
  const rest = BANK_YIELD_BOXES.some((b) => f.boxes[b] !== undefined) ? 0 : undefined
  return { ...f, boxes: { ...f.boxes, ...Object.fromEntries(BANK_HIDDEN_BOXES.map((b) => [b, rest])) } }
}

/** What the form's boxes say (AE7): `blank` (every box blank: the estimate), `complete` (the saved form), or `refused`
 *  with each refusal on its box: a blank beside typed ones (never read as $0, insight 059), box 1b above box 1a, or a
 *  December balance under `YIELD_FORM_MIN_DECEMBER_BALANCE` (every rate divides by it; the codec's own floor). Text a box could not read never reaches here: the kit's box
 *  keeps it and the drawer's Save refuses first (insight 180). */
export type YieldFormRead =
  | { readonly kind: 'blank' }
  | { readonly kind: 'complete'; readonly form: YieldFormV12 }
  | { readonly kind: 'refused'; readonly fields: Readonly<Partial<Record<YieldFormField, string>>> }

export function readYieldForm(f: YieldFormDraft): YieldFormRead {
  const blank = YIELD_BOXES.filter((b) => f.boxes[b] === undefined)
  if (blank.length === YIELD_BOXES.length) return { kind: 'blank' }
  // Every refusal on one Save (the U6 fix round, M41), each under its own box: a blank's words, then each cross-box rule
  // wherever its own boxes are typed, so a blank never hides the swap or the floor until a second Save.
  const fields: Partial<Record<YieldFormField, string>> = {}
  for (const b of blank) fields[yieldField(b)] = copy.errYieldFormBoxBlank
  const { qualifiedDividends: q, ordinaryDividends: o, decemberBalance: bal } = f.boxes
  if (q !== undefined && o !== undefined && q > o) fields[yieldField('qualifiedDividends')] = copy.errYieldFormQualifiedOverTotal
  if (bal !== undefined && !(bal >= YIELD_FORM_MIN_DECEMBER_BALANCE)) {
    fields[yieldField('decemberBalance')] = slots.errYieldFormBalanceUnder(formatMoney(YIELD_FORM_MIN_DECEMBER_BALANCE))
  }
  if (Object.keys(fields).length > 0) return { kind: 'refused', fields }
  const b = f.boxes as Readonly<Record<YieldBox, number>>
  return { kind: 'complete', form: { taxYear: f.taxYear, ...b } }
}

export type AccountField =
  | 'name'
  | 'owner'
  | 'kind'
  | 'value'
  | 'basis'
  | 'mixHow'
  | 'mix'
  | 'ticker'
  | 'tickerMix'
  | 'holdings'
  | 'deposit'
  | 'match'
  | 'hsaEmployer'
  | 'steps'
  | 'deducted'
  | YieldFormField
  | InheritedQuestionId

/** What Savings asks of an account, new or already saved: one list, so a saved one never loses its basics (note 36). */
const SAVINGS_FIELDS: readonly AccountField[] = ['name', 'owner', 'kind', 'deposit', 'match', 'hsaEmployer', 'steps', 'deducted']

/** The fields each facet shows (the rest of the record is the other card's). An inherited IRA's questions sit with its
 *  holdings: it takes no deposits, so Savings never opens it. Savings asks an account's name, owner and kind with its
 *  deposits, and no balance or mix; a bank account keeps its one balance box there too (`AccountDrawer`'s `shows`): its
 *  cash is the only thing that says it is a bank account once saved (`isBankAccount`). */
export const FACET_FIELDS: Readonly<Record<AccountFacet, readonly AccountField[]>> = {
  deposits: SAVINGS_FIELDS,
  saving: SAVINGS_FIELDS,
  holdings: ['name', 'owner', 'kind', 'value', 'basis', 'mixHow', 'mix', 'ticker', 'tickerMix', 'holdings', ...YIELD_FORM_FIELDS, ...INHERITED_QUESTION_IDS],
  all: ['name', 'owner', 'kind', 'value', 'basis', 'mixHow', 'mix', 'ticker', 'tickerMix', 'holdings', ...YIELD_FORM_FIELDS, 'deposit', 'match', 'hsaEmployer', 'steps', 'deducted', ...INHERITED_QUESTION_IDS],
}

/** What a ticker the fund table doesn't know is: one company's stock, or a fund whose split the household gives. */
export type TickerWhat = 'stock' | 'fund'
export interface TickerAnswer {
  readonly what: TickerWhat | undefined
  readonly legs: Legs
}

/** One fund or stock line as typed. `key` names the line on screen only, never saved. */
export interface HoldingLine extends TickerAnswer {
  readonly key: string
  readonly ticker: string
  readonly valueToday: number | undefined
  /** The line's own cost basis, asked on a brokerage account. */
  readonly basis: number | undefined
}

export interface AccountDrawerForm {
  /** What the household calls the account, or `undefined`. */
  readonly name: string | undefined
  readonly ownerIndex: 0 | 1
  readonly kind: AccountKind | undefined
  /** The balance as one typed figure. An account that lists what it holds takes its lines' sum instead ({@link accountBalanceOf}). */
  readonly valueToday: number | undefined
  /** The account's cost basis as one typed total. Blank where its lines already give it ({@link linesBasis}). */
  readonly basis: number | undefined
  readonly annualContribution: number | undefined
  readonly employerMatchAnnual: number | undefined
  readonly hsaEmployerAnnual: number | undefined
  /** How the three deposit boxes are typed and shown. The figures above stay the year's ({@link withDepositPeriod}). */
  readonly depositPeriod: SpendEntryPeriod
  /** The deposits from a later year on, as typed (`depositStepFields.ts`). */
  readonly steps: readonly DepositStepRow[]
  /** Is a traditional IRA's deposit deducted on the tax return? `undefined` until he says ({@link asksDeductedOf}). */
  readonly depositDeducted: boolean | undefined
  readonly mixHow: 'hand' | 'fund' | 'lines'
  /** The hand-typed legs (whole or decimal percents, as typed). */
  readonly legs: Legs
  /** The fund's ticker as typed. */
  readonly ticker: string
  /** What a ticker B9 doesn't know is, and a fund's split. */
  readonly tickerWhat: TickerWhat | undefined
  readonly tickerLegs: Legs
  /** The account's lines as typed (a new list opens on one blank line), and its cash. */
  readonly lines: readonly HoldingLine[]
  readonly cash: number | undefined
  /** A bank account (note 25): a brokerage account whose one box is its cash. Absent on a form built elsewhere. */
  readonly bank?: boolean
  /** An inherited IRA's answers (blank on every other kind). */
  readonly inherited: InheritedAnswers
  /** The calendar year an inherited IRA's figures are asked for (KTD25): a saved account's own, or the year it is entered. */
  readonly inheritedYear: number
  /** An inherited IRA's pace, carried unchanged (a new one: "only what the law requires", KTD21; the tray changes it). */
  readonly inheritedPace: InheritedPace
  /** A brokerage account's 1099 figures as typed (held on every kind, read only on a brokerage account). */
  readonly yieldForm: YieldFormDraft
  /** The tax years the form may be for, the newer first ({@link yieldTaxYears}). */
  readonly yieldTaxYears: readonly [number, number]
}

/** The deposits read by the other period: the digits in each box stay and what they mean moves, as a budget line's do.
 *  All three move, and every later year's with them, the ones this kind doesn't show included, or a kind changed later would bring one back twelve times off. */
export function withDepositPeriod(form: AccountDrawerForm, to: SpendEntryPeriod): Partial<AccountDrawerForm> {
  const reread = (annual: number | undefined) => (annual === undefined ? undefined : rereadIn(annual, form.depositPeriod, to))
  return {
    depositPeriod: to,
    annualContribution: reread(form.annualContribution),
    employerMatchAnnual: reread(form.employerMatchAnnual),
    hsaEmployerAnnual: reread(form.hsaEmployerAnnual),
    steps: depositStepsReread(form.steps, form.depositPeriod, to),
  }
}

export const normalTicker = (t: string): string => t.trim().toUpperCase()

/** The mix boxes for a ticker: the plan's own mix for that fund where it holds one ("B9 uses this mix for every account
 *  that holds this fund"), else blank. Read at open AND when the ticker box commits a different fund (milestone 3's
 *  review, round 3): left showing the old boxes, blank boxes over a fund the plan holds a mix for read as "every leg
 *  cleared" at Save, and the blank branch below deleted the mix every account holding that fund shares. */
export function tickerLegsFor(d: ScenarioDraft, ticker: string): Legs {
  return tickerAnswerFor(d, ticker).legs
}

/** The plan's own answer for a ticker the fund table doesn't know: a single stock, a fund's split, or blank. */
export function tickerAnswerFor(d: ScenarioDraft, ticker: string): TickerAnswer {
  const t = normalTicker(ticker)
  const saved = t === '' ? undefined : d.tickerClassifications[t]
  if (saved === undefined) return { what: undefined, legs: legsOf(undefined) }
  return isSingleStock(saved) ? { what: 'stock', legs: legsOf(undefined) } : { what: 'fund', legs: legsOf(saved) }
}

/** A blank line, its key past every other's. */
export function newHoldingLine(lines: readonly HoldingLine[]): HoldingLine {
  const next = lines.reduce((m, l) => Math.max(m, Number(l.key) + 1), 0)
  return { key: String(next), ticker: '', valueToday: undefined, basis: undefined, what: undefined, legs: legsOf(undefined) }
}

/** Only a brokerage account is asked a cost basis: the others aren't taxed on a sale's gain. */
export const takesBasis = (kind: AccountKind | undefined): boolean => kind === 'brokerage'

type HoldingsTyped = Pick<AccountDrawerForm, 'lines' | 'cash'>
/** What the lines and the cash add up to. */
export const holdingsTotal = (f: HoldingsTyped): number => f.lines.reduce((s, l) => s + (l.valueToday ?? 0), 0) + (f.cash ?? 0)
/** A line with nothing typed on it. `brokerage`: its cost basis box is on screen, so a figure there counts; on any other
 *  kind a basis left from before the kind changed is out of sight, and never turns a blank line into a refusal. */
export const lineBlank = (l: HoldingLine, brokerage: boolean): boolean =>
  normalTicker(l.ticker) === '' && l.valueToday === undefined && (!brokerage || l.basis === undefined)
/** Nothing typed on any line, nor any cash. */
export const holdingsBlank = (f: HoldingsTyped, brokerage: boolean): boolean => f.cash === undefined && f.lines.every((l) => lineBlank(l, brokerage))

/** An account's balance from its lines: every line's dollars, plus the cash. `undefined` while any line still owes its
 *  dollars, so a part sum is never read as the whole. */
function linesBalance(f: HoldingsTyped, brokerage: boolean): number | undefined {
  if (holdingsBlank(f, brokerage)) return undefined
  return f.lines.some((l) => !lineBlank(l, brokerage) && l.valueToday === undefined) ? undefined : holdingsTotal(f)
}

/** The account's balance today: its lines' sum where it lists what it holds (his sit-down's note 9, 2026-12-20: the lines
 *  already say it, so it is never typed twice), else the typed figure. ONE home: Save, the inherited IRA's questions and
 *  the 1099 sentence all read it. */
export const accountBalanceOf = (form: HoldingsTyped & Pick<AccountDrawerForm, 'kind' | 'mixHow' | 'valueToday'>): number | undefined =>
  form.mixHow === 'lines' ? linesBalance(form, takesBasis(form.kind)) : form.valueToday

/** A brokerage account's cost basis from its lines: every line's own, plus the cash, whose basis is its dollars.
 *  `undefined` while any line still owes one, so a part sum is never read as the whole. */
export function linesBasis(f: HoldingsTyped): number | undefined {
  if (holdingsBlank(f, true)) return undefined
  let sum = f.cash ?? 0
  for (const l of f.lines) {
    if (lineBlank(l, true)) continue
    if (l.basis === undefined) return undefined
    sum += l.basis
  }
  return sum
}

/** The cost basis an account saves: its lines' once every one has its own, else the total the household typed, else none
 *  (and the plan's still-needed list names it). */
export const accountBasisOf = (form: HoldingsTyped & Pick<AccountDrawerForm, 'kind' | 'mixHow' | 'basis'>): number | undefined =>
  (form.mixHow === 'lines' && takesBasis(form.kind) ? linesBasis(form) : undefined) ?? form.basis

/** The lines as they would be saved, and why they can't be, every reason at once. A line left wholly blank is no line; a
 *  ticker with no answer yet saves as it does on a one-ticker account, and the plan's still-needed list names the account. */
export function readHoldings(form: HoldingsTyped & Pick<AccountDrawerForm, 'kind'>): { readonly holdings: readonly HoldingV17[]; readonly refusal: string | null } {
  const said: string[] = []
  const brokerage = takesBasis(form.kind)
  const holdings: HoldingV17[] = []
  const seen = new Set<string>()
  form.lines.forEach((l, i) => {
    if (lineBlank(l, brokerage)) return
    const ticker = normalTicker(l.ticker)
    if (ticker === '') {
      said.push(slots.errHoldingTicker(i + 1))
      return
    }
    if (seen.has(ticker)) said.push(slots.errHoldingTwice(ticker))
    seen.add(ticker)
    if (l.valueToday === undefined) said.push(slots.errHoldingDollars(ticker))
    const split = findBlendRow(ticker) === undefined && l.what !== 'stock' ? legsRefusal(l.legs) : null
    if (split !== null) said.push(slots.errHoldingSplit(ticker, split))
    holdings.push({ kind: 'fund', ticker, valueToday: l.valueToday ?? 0, ...(brokerage && l.basis !== undefined ? { basis: l.basis } : {}) })
  })
  if (form.cash !== undefined && form.cash > 0) holdings.push({ kind: 'cash', valueToday: form.cash })
  if (said.length === 0 && !(holdingsTotal(form) > 0)) said.push(copy.errHoldingsNone)
  return { holdings, refusal: said.length === 0 ? null : said.join(' ') }
}

const SINGLE_STOCK: TickerClassification = { kind: 'simple', choice: 'stocks' }

/** The plan's ticker answers with this one written in: a stock, a fund's split, or (every box cleared) none, as a blank
 *  hand mix clears `manualBlend` (milestone 3's review, B4), never the old mix kept under boxes that show none. A ticker
 *  the fund table knows needs no answer. */
function withTickerAnswer(was: ScenarioDraft['tickerClassifications'], ticker: string, a: TickerAnswer): ScenarioDraft['tickerClassifications'] {
  if (findBlendRow(ticker) !== undefined) return was
  if (a.what === 'stock') return { ...was, [ticker]: SINGLE_STOCK }
  const split = classifyLegs(a.legs)
  if (split.kind === 'valid') return { ...was, [ticker]: split.blend }
  if (split.kind === 'blank' && was[ticker] !== undefined) {
    const { [ticker]: _gone, ...others } = was
    return others
  }
  return was
}

/** Is `next` a different fund from `was` (case and spaces aside)? */
export const tickerMoved = (was: string, next: string): boolean => normalTicker(was) !== normalTicker(next)

/** The year an inherited IRA's figures are asked for: a saved account keeps its own while the plan still holds that
 *  year; a new one (or one the plan has moved past) takes the year it is entered, never before the plan's first. */
function inheritedYearFor(d: ScenarioDraft, a: EnteredAccount | undefined, wallCalendarYear: number): number {
  const saved = a?.inherited?.askedYear
  return saved !== undefined && saved >= d.startCalendarYear ? saved : Math.max(wallCalendarYear, d.startCalendarYear)
}

/** What an account holds, as the form has it: what the change into a bank account sets aside and the change back returns
 *  ({@link intoBank}, {@link outOfBank}). */
export type HeldBeforeBank = Pick<AccountDrawerForm, 'mixHow' | 'lines' | 'cash' | 'valueToday'>

/** The kind changed to a bank account: one cash box, its balance the one the account had. */
export const intoBank = (was: AccountDrawerForm): Partial<AccountDrawerForm> => ({
  kind: 'brokerage',
  bank: true,
  mixHow: 'lines',
  lines: [],
  cash: was.bank === true ? was.cash : (accountBalanceOf(was) ?? was.valueToday),
})

/** The kind changed from a bank account to `kind`: what the account held before it became one comes back (`before`), or on
 *  Savings, which shows no mix, a list of funds would be gone from a saved account with nothing on screen saying so (note
 *  36). With nothing to bring back, the balance goes to the account's own box and the mix is asked as for any new account. */
export function outOfBank(was: AccountDrawerForm, kind: AccountKind, before: HeldBeforeBank | null): Partial<AccountDrawerForm> {
  if (before === null) return { kind, bank: false, mixHow: 'hand', valueToday: was.cash, cash: undefined, lines: [newHoldingLine([])] }
  return { kind, bank: false, ...before, ...(before.mixHow !== 'lines' ? { valueToday: was.cash ?? before.valueToday } : {}) }
}

/** What a Save would take off a saved account because its kind was changed, by the words `slots.accountKindDrops` names it
 *  with: a bank account is its cash alone, and only a brokerage account carries a cost basis and 1099 figures. Savings shows
 *  none of them, so it says so before he saves (note 36's review); on Net Worth he sees the boxes go. */
export function dropsWithKind(saved: EnteredAccount, form: Pick<AccountDrawerForm, 'kind' | 'bank'>): readonly AccountDrop[] {
  const losesForms = saved.yieldForm !== undefined && !takesYieldForm(form.kind)
  if (isBankAccount(saved)) return losesForms ? ['forms'] : []
  const toBank = form.bank === true
  const drops: AccountDrop[] = []
  if (toBank && saved.holdings !== undefined) drops.push('funds')
  if (toBank && saved.ticker !== undefined) drops.push('ticker')
  if (toBank && saved.manualBlend !== undefined) drops.push('mix')
  if ((toBank || !takesBasis(form.kind)) && (saved.basis !== undefined || (saved.holdings ?? []).some((h) => h.kind === 'fund' && h.basis !== undefined))) drops.push('basis')
  if (losesForms) drops.push('forms')
  return drops
}

/** The first-run stepper's pre-made card with nothing filled in (note 36: Save then adds no account): its owner and kind
 *  as it opened, and every box blank. How often is no box: with no deposit it says nothing. */
export const starterBlank = (form: AccountDrawerForm, seed: AccountDrawerForm): boolean =>
  form.ownerIndex === seed.ownerIndex &&
  form.kind === seed.kind &&
  form.bank === seed.bank &&
  form.steps.length === 0 &&
  [form.name, form.valueToday, form.annualContribution, form.employerMatchAnnual, form.hsaEmployerAnnual].every((v) => v === undefined)

/** Does the other person already have an HSA, and is this account one too? B9 can price only one (the gate's
 *  `kindHsaBothSpouses`), so the drawer says so before he fills it in (note 36). With one of them passed, every HSA is the one
 *  left's, and B9 prices them all. */
export const otherHasHsa = (d: ScenarioDraft, index: number | 'new', form: Pick<AccountDrawerForm, 'kind' | 'ownerIndex'>): boolean =>
  !speaksToOne(d) &&
  form.kind === 'hsa' && d.enteredAccounts.some((a, i) => i !== index && a.kind === 'hsa' && a.ownerIndex !== form.ownerIndex)

/** The form for the account at `index`, or a new account of `kind`. `wallCalendarYear`: today's year, which a new
 *  inherited IRA's figures are asked for (the plan's first year when not given). `balances`: the year the balances on
 *  screen were entered (`DrawerBodyProps.balancesYear`), which the 1099 form's tax years are counted back from. */
export function accountFormFromDraft(
  d: ScenarioDraft,
  at: { readonly index: number } | { readonly kind: AccountKind; readonly ownerIndex?: 0 | 1; readonly bank?: true },
  wallCalendarYear: number = d.startCalendarYear,
  balances?: BalancesYear,
): AccountDrawerForm {
  const a = 'index' in at ? d.enteredAccounts[at.index] : undefined
  const base = accountFormFrom(a)
  const ticker = a?.ticker ?? ''
  const funds = (a?.holdings ?? []).filter((h) => h.kind === 'fund')
  const cashLines = (a?.holdings ?? []).filter((h) => h.kind === 'cash')
  const ownerIndex = 'index' in at ? base.ownerIndex : (at.ownerIndex ?? 0)
  const inheritedYear = inheritedYearFor(d, a, wallCalendarYear)
  const inheritedPace: InheritedPace = a?.inherited?.pace ?? { kind: 'law-minimum' }
  const taxYears = yieldTaxYears(d, balances)
  // A new bank account opens on its cash box alone, under its own name; so does any saved account that holds only cash,
  // which reads as a bank account (`isBankAccount`, note 25).
  const opensBank = 'kind' in at && at.bank === true
  const bank = opensBank || (a !== undefined && isBankAccount(a))
  const cash = cashLines.length === 0 ? undefined : cashLines.reduce((s, h) => s + h.valueToday, 0)
  const lines =
    funds.length === 0
      ? bank || cash !== undefined
        ? []
        : [newHoldingLine([])]
      : funds.map((h, i) => ({ key: String(i), ticker: h.ticker, valueToday: h.valueToday, basis: h.basis, ...tickerAnswerFor(d, h.ticker) }))
  return {
    name: opensBank ? copy.bankAccountName : base.name,
    ownerIndex,
    kind: 'index' in at ? base.kind : at.kind,
    valueToday: base.valueToday,
    // Where every line has its own, the saved figure is their sum: no typed total to fall back on once a line is cleared.
    basis: takesBasis(base.kind) && linesBasis({ lines, cash }) !== undefined ? undefined : base.basis,
    annualContribution: base.annualContribution,
    employerMatchAnnual: base.employerMatchAnnual,
    hsaEmployerAnnual: base.hsaEmployerAnnual,
    depositPeriod: base.depositPeriod,
    steps: depositStepRows(a),
    depositDeducted: base.depositDeducted,
    mixHow: bank || a?.holdings !== undefined ? 'lines' : a?.ticker !== undefined ? 'fund' : 'hand',
    bank,
    legs: legsOf(a?.manualBlend),
    ticker,
    tickerWhat: tickerAnswerFor(d, ticker).what,
    tickerLegs: tickerLegsFor(d, ticker),
    lines,
    cash,
    inherited: inheritedAnswersFrom(a?.inherited, inheritedContextOf(d, { ownerIndex, inheritedYear, inheritedPace })),
    inheritedYear,
    inheritedPace,
    yieldForm: yieldFormDraftFrom(a?.yieldForm, taxYears),
    yieldTaxYears: taxYears,
  }
}

/** What the inherited IRA's walk reads besides the answers: the heir is the account's owner, as the form holds it. */
export function inheritedContextOf(
  d: ScenarioDraft,
  form: Pick<AccountDrawerForm, 'ownerIndex' | 'inheritedYear' | 'inheritedPace'> & { readonly valueToday?: number | undefined },
): InheritedContext {
  return {
    heirIndex: form.ownerIndex,
    heirBirthYear: d.people[form.ownerIndex]?.birthYear,
    couple: d.people.length > 1,
    askedYear: form.inheritedYear,
    startCalendarYear: d.startCalendarYear,
    pace: form.inheritedPace,
    ...(form.valueToday !== undefined ? { balanceToday: form.valueToday } : {}),
  }
}

/** The other member, by name: who gets the account if the heir dies first. */
export const otherMemberLabel = (d: ScenarioDraft, heirIndex: 0 | 1): string => tablePerson(d, heirIndex === 0 ? 1 : 0, 0, 0).label
/** …inside a sentence. */
export const otherMemberMid = (d: ScenarioDraft, heirIndex: 0 | 1): string =>
  heirIndex === lateIn(d) ? tablePerson(d, heirIndex === 0 ? 1 : 0, 0, 0).mid : otherMemberLabel(d, heirIndex)

/** Each refusal's words (KTD17, KTD25), from the walk's own years and figures. */
const REFUSAL_WORDS: Readonly<Record<InheritedRefusal, (d: ScenarioDraft, heir: 0 | 1, w: InheritedWalk['words']) => string>> = {
  roth: () => copy.inheritedRefuseRoth,
  spouse: () => copy.inheritedRefuseSpouse,
  'job-plan': () => copy.inheritedRefuseJobPlan,
  successor: () => copy.inheritedRefuseSuccessor,
  'estate-or-trust': () => copy.inheritedRefuseEstate,
  'with-entity': () => copy.inheritedRefuseWithEntity,
  'pre-2020': () => copy.inheritedRefusePre2020,
  'eligible-age': () => copy.inheritedRefuseEligibleAge,
  disabled: () => copy.inheritedRefuseDisabled,
  'child-under-21': () => copy.inheritedRefuseChild,
  'past-end': (_d, _h, w) => slots.inheritedRefusePastEnd(w.lastYear ?? w.askedYear),
  'death-year-unknown': () => copy.inheritedRefuseDeathYearUnknown,
  'figure-mismatch': (d, h, w) => slots.inheritedRefuseFigureMismatch(formatMoney(w.computedFigure ?? 0), tablePerson(d, h, 0, 0).possessive),
  shared: (_d, _h, w) => slots.inheritedRefuseShared(w.sharedBy ?? w.askedYear - 1, w.askedYear),
  'missed-minimum': () => copy.inheritedRefuseMissedMinimum,
  'death-year-late': () => copy.inheritedRefuseDeathYearLate,
  split: (d, h) => slots.inheritedRefuseSplit(otherMemberMid(d, h)),
}

/** Each impossible figure's words. */
const INVALID_WORDS: Readonly<Record<InheritedInvalid, (form: AccountDrawerForm, w: InheritedWalk['words']) => string>> = {
  'birth-year-range': (_f, w) => slots.inheritedBirthYearRange(INHERITED_OWNER_BORN_FROM, w.askedYear),
  'death-before-birth': () => copy.inheritedDiedBeforeBorn,
  'death-after-asked': (_f, w) => slots.inheritedDiedAfterAsked(w.askedYear),
  'december-zero': (_f, w) => slots.inheritedDecemberZero(w.askedYear - 1),
  'pace-year': (f, w) =>
    slots.inheritedPaceYearOutside(f.inheritedPace.kind === 'even-to-year' ? f.inheritedPace.lastYear : w.askedYear, w.askedYear, w.lastYear ?? w.askedYear),
}

/** The walk's refusal and impossible figure as words on their questions: what the drawer shows as soon as the answer is
 *  given, and what Save refuses with. */
export function inheritedFieldErrors(d: ScenarioDraft, form: AccountDrawerForm, walk: InheritedWalk): FieldErrors<AccountField> {
  const out: Partial<Record<AccountField, string>> = {}
  if (walk.refusal !== null) out[walk.refusal.at] = REFUSAL_WORDS[walk.refusal.why](spoken(d), form.ownerIndex, walk.words)
  if (walk.invalid !== null) out[walk.invalid.at] = INVALID_WORDS[walk.invalid.why](form, walk.words)
  return out
}

/** Is who gets an inherited IRA after its heir asked. Of a couple, always. Once one of them has passed, only of theirs: it says
 *  whether B9 counts the account. */
export const asksLeftTo = (d: ScenarioDraft, heirIndex: 0 | 1): boolean => lateIn(d) === null || heirIndex === lateIn(d)

/** The answers with the one the drawer doesn't ask: a saved answer as it is, a blank as "someone else", the lower figure if Undo
 *  brings back two. */
function withUnaskedLeftTo(d: ScenarioDraft, form: AccountDrawerForm): InheritedAnswers {
  const key = String(form.ownerIndex)
  return asksLeftTo(d, form.ownerIndex) || form.inherited.leftTo?.key === key ? form.inherited : { ...form.inherited, leftTo: { value: 'someone-else', key } }
}

/** The inherited IRA's walk over this form. */
export const inheritedWalkOf = (d: ScenarioDraft, form: AccountDrawerForm): InheritedWalk =>
  walkInheritedQuestions(withUnaskedLeftTo(d, form), inheritedContextOf(d, { ...form, valueToday: accountBalanceOf(form) }))

/** The fund the bundled table knows for a typed ticker, or undefined. */
export function knownFund(ticker: string): TickerBlendRow | undefined {
  const t = normalTicker(ticker)
  return t === '' ? undefined : findBlendRow(t)
}

/** The words for a typed split the walk refuses (the leg range, then the sum). */
function legsRefusal(legs: Legs): string | null {
  const r = classifyLegs(legs)
  if (r.kind !== 'invalid') return null
  if (r.reason === 'range') return copy.errClassifierNumber
  // Three plain numbers here (`classifyLegs` found the range good); a blank box counts as 0, as it does there.
  const sum = [legs.stock, legs.bond, legs.cash].reduce((s, leg) => s + Number(leg.replace(/[%\s]/g, '')), 0)
  return slots.errClassifierSum(String(Number(sum.toFixed(3))))
}

/** An account's deposits, every key as stored. */
function depositsAsStored(a: EnteredAccount): Pick<EnteredAccount, 'annualContribution' | 'employerMatchAnnual' | 'hsaEmployerAnnual' | 'depositPeriod' | 'depositSteps' | 'depositDeducted'> {
  const { annualContribution, employerMatchAnnual, hsaEmployerAnnual, depositPeriod, depositSteps, depositDeducted } = a
  return {
    ...(annualContribution !== undefined ? { annualContribution } : {}),
    ...(employerMatchAnnual !== undefined ? { employerMatchAnnual } : {}),
    ...(hsaEmployerAnnual !== undefined ? { hsaEmployerAnnual } : {}),
    ...(depositPeriod !== undefined ? { depositPeriod } : {}),
    ...(depositSteps !== undefined ? { depositSteps } : {}),
    ...(depositDeducted !== undefined ? { depositDeducted } : {}),
  }
}

/** No deposits: what the form holds once an account of the one who passed is made the one left's. Theirs came from their pay. */
export const NO_DEPOSITS: Pick<AccountDrawerForm, 'annualContribution' | 'employerMatchAnnual' | 'hsaEmployerAnnual' | 'steps' | 'depositDeducted'> = {
  annualContribution: undefined,
  employerMatchAnnual: undefined,
  hsaEmployerAnnual: undefined,
  steps: [],
  depositDeducted: undefined,
}

/** Does the drawer ask whether this deposit is deducted? `buildAccount`'s own rule ({@link asksDeducted}), read off the form as
 *  typed: a dated change counts once its deposit is typed. */
export const asksDeductedOf = (d: ScenarioDraft, form: AccountDrawerForm): boolean =>
  asksDeducted(
    { kind: form.kind, annualContribution: form.annualContribution, depositSteps: depositStepsOf(form) },
    form.ownerIndex !== lateIn(d) && d.people[form.ownerIndex]?.workStatus === 'working',
  )

/** Save's one rule for the account drawer. `balanceMayWait`: an account still owing its balance saves without one, and the
 *  plan's still-needed list names it on Net Worth: on Savings, which shows no balance box (his sit-down's note 27), and on
 *  Net Worth for an account already in the plan without one, so he can rename it (note 36). A bank account's box is shown
 *  on Savings too, and its blank cash is still refused there. `yearlyMayWait`: the balances drawer enters a balance alone,
 *  so an inherited IRA already in the plan with yearly questions unanswered keeps the answers it has, and the plan's
 *  still-needed list goes on naming them. An answer that refuses the account refuses it there too. */
export function buildAccountEdit(
  d: ScenarioDraft,
  index: number | 'new',
  seed: AccountDrawerForm,
  form: AccountDrawerForm,
  { balanceMayWait = false, yearlyMayWait = false }: { readonly balanceMayWait?: boolean; readonly yearlyMayWait?: boolean } = {},
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<AccountField> } {
  const initial: EnteredAccount | undefined = index === 'new' ? undefined : d.enteredAccounts[index]
  const basis = accountBasisOf(form)
  // A list that can't be summed yet is refused by name below (`readHoldings`), never as a missing balance: it has no box.
  const balance = form.mixHow === 'lines' ? holdingsTotal(form) : form.valueToday
  // Nothing edited: nothing written. But two accounts still owe what the drawer now shows, so this Save writes it: one that
  // holds only cash, saved before its lines gave its basis, and one whose saved lines miss its saved balance.
  if (initial !== undefined && canonicalIdentityToken(form) === canonicalIdentityToken(seed) && basis === initial.basis && balance === initial.valueToday) {
    return { ok: true, draft: d }
  }
  const fund = form.mixHow === 'fund'
  const hand = form.mixHow === 'hand' ? classifyLegs(form.legs) : null
  const held = form.mixHow === 'lines' ? readHoldings(form) : null
  // The 1099 form (KTD5): read only on a kind that carries one; its refusals stand beside any other this Save finds.
  const yieldRead: YieldFormRead = takesYieldForm(form.kind) ? readYieldForm(form.yieldForm) : { kind: 'blank' }
  const yieldRefused: FieldErrors<AccountField> = yieldRead.kind === 'refused' ? yieldRead.fields : {}
  // A bank account has one box, its balance, so a blank one is refused in the balance's own words.
  const heldRefused: FieldErrors<AccountField> =
    held === null || held.refusal === null ? {} : form.bank === true ? { value: copy.errAccountValueRequired } : { holdings: held.refusal }
  const refuse = (fields: FieldErrors<AccountField>) => ({ ok: false as const, fields: { ...yieldRefused, ...heldRefused, ...fields } })
  // Nothing goes into an account of the one who passed any more (`planForOne`), so the drawer asks no deposit of it and no limit
  // refuses one. The ones entered stay as stored, for Undo; an account made another kind keeps none.
  const lates = form.ownerIndex === lateIn(d)
  const state: AccountFormState = {
    name: form.name,
    ownerIndex: form.ownerIndex,
    kind: form.kind,
    valueToday: balance,
    basis,
    annualContribution: lates ? undefined : form.annualContribution,
    employerMatchAnnual: lates ? undefined : form.employerMatchAnnual,
    hsaEmployerAnnual: lates ? undefined : form.hsaEmployerAnnual,
    depositPeriod: form.depositPeriod,
    depositSteps: undefined,
    depositDeducted: lates ? undefined : form.depositDeducted,
    manualBlend: hand?.kind === 'valid' ? hand.blend : undefined,
    allocationInvalid: hand?.kind === 'invalid',
    ticker: fund ? normalTicker(form.ticker) : undefined,
    holdings: held?.holdings,
    inherited: undefined,
    // A brokerage account's 1099 figures (schema version 12), as the drawer's form section holds them: seeded from the
    // committed account, so an edit of the balance, the mix or the ticker carries them across untouched; every box cleared
    // clears them; `buildAccount` keeps them only while the kind carries a form.
    yieldForm: yieldRead.kind === 'complete' ? yieldRead.form : undefined,
  }
  if (form.kind === 'inherited-ira') {
    // The questions first: a refusal, an impossible figure, the heir's birth year still to enter, or a blank answer
    // each holds the account back on its own question, before any account is built.
    const walk = inheritedWalkOf(d, form)
    const stopped = inheritedFieldErrors(d, form, walk)
    if (Object.keys(stopped).length > 0) return { ok: false, fields: stopped }
    if (walk.needsHeirBirthYear) {
      return { ok: false, fields: { owner: slots.inheritedNeedsHeirBirthYear(tablePerson(spoken(d), form.ownerIndex, 0, 0).possessive) } }
    }
    const facts = walk.facts ?? (yearlyMayWait ? initial?.inherited : undefined)
    if (facts === undefined) {
      const blank: Partial<Record<AccountField, string>> = {}
      for (const id of walk.blank) blank[id] = copy.errInheritedAnswerRequired
      return { ok: false, fields: blank }
    }
    state.inherited = facts
  }
  // Hand-typed, with every box blank, on an account that held a ticker or a list: saved, it would drop what it held
  // without a word. A mix never yet given still saves blank, and the plan's still-needed list names it. So does a bank
  // account changed to another kind on Savings, which has no mix box to ask in: its cash was its balance, and that stays.
  const leftBank = balanceMayWait && initial !== undefined && isBankAccount(initial)
  const dropsHeld: FieldErrors<AccountField> =
    hand?.kind === 'blank' && !leftBank && (initial?.holdings !== undefined || initial?.ticker !== undefined) ? { mix: copy.errAccountMixRequired } : {}
  // The later deposits are read only where the drawer asks them: for an owner still working.
  if (!lates && d.people[form.ownerIndex]?.workStatus === 'working') {
    const refused = depositStepRefusal(d, form)
    if (refused !== null) return refuse({ steps: refused })
    state.depositSteps = depositStepsOf(form)
  }
  const built = buildAccount(state, d, initial, { balanceMayWait })
  if (!built.ok) {
    const b = built.block
    if (b.kind === 'missing') return refuse(b.error === 'errAccountKindRequired' ? { kind: copy[b.error] } : { value: copy[b.error] })
    if (b.kind === 'allocation') return refuse({ mix: legsRefusal(form.legs) ?? copy.errClassifierNumber })
    if (b.kind === 'no-deposits') return refuse({ deposit: copy.accountTakesNoDeposits })
    // Unreachable from the drawer (the walk above built the facts); named so no caller can write a factless one.
    if (b.kind === 'inherited-facts') return refuse({ kind: copy.errInheritedAnswerRequired })
    const words = fieldErrorText({ messageKey: b.messageKey, params: b.params })
    if (b.messageKey === 'errAdditionsCeiling') return refuse({ match: words })
    return refuse(form.kind === 'hsa' ? { deposit: words, hsaEmployer: words } : { deposit: words })
  }
  const account = lates && initial?.kind === built.account.kind ? { ...built.account, ...depositsAsStored(initial) } : built.account
  let classifications = d.tickerClassifications
  if (fund) {
    const ticker = normalTicker(form.ticker)
    if (ticker === '') return refuse({ ticker: copy.errProfileTickerRequired })
    const split = findBlendRow(ticker) === undefined && form.tickerWhat !== 'stock' ? legsRefusal(form.tickerLegs) : null
    if (split !== null) return refuse({ tickerMix: split })
    classifications = withTickerAnswer(classifications, ticker, { what: form.tickerWhat, legs: form.tickerLegs })
  }
  if (Object.keys(dropsHeld).length > 0) return refuse(dropsHeld)
  if (yieldRead.kind === 'refused' || (held !== null && held.refusal !== null)) return refuse({})
  if (held !== null) for (const l of form.lines) if (!lineBlank(l, takesBasis(form.kind))) classifications = withTickerAnswer(classifications, normalTicker(l.ticker), l)
  const next = [...d.enteredAccounts]
  if (index === 'new') next.push(account)
  else next[index] = account
  return { ok: true, draft: { ...d, enteredAccounts: next, tickerClassifications: classifications } }
}

/** Delete: the account leaves the list (the walk's Remove). A kept what-if that names it is refused by name from then on
 *  (`whatIf.ts`'s `account-gone`), never re-aimed. One that held a balance in an earlier month is kept for Balance Sheet's
 *  History (`deletedAccounts`), under the name the screens show now: an unnamed account's is worked out from the live list. */
export function deleteAccount(d: ScenarioDraft, index: number, today: number): ScenarioDraft {
  const gone = d.enteredAccounts[index]
  const next: ScenarioDraft = { ...d, enteredAccounts: d.enteredAccounts.filter((_, j) => j !== index) }
  if (gone === undefined) return next
  const balances = datedBalances(gone)
  if (!heldInEarlierMonth(balances, today)) return next
  return { ...next, deletedAccounts: [...(d.deletedAccounts ?? []), { name: accountName(d, gone), kind: gone.kind, deletedOn: today, balances }] }
}

/** History's own Delete: an account kept there by mistake leaves the history too. The list is never left empty. */
export function forgetDeletedAccount(d: ScenarioDraft, index: number): ScenarioDraft {
  const { deletedAccounts, ...rest } = d
  const left = (deletedAccounts ?? []).filter((_, j) => j !== index)
  return left.length === 0 ? rest : { ...rest, deletedAccounts: left }
}

/** The rules' fields on this account (`index` is where it sits, or will sit once added), by the drawer's names. */
export function ownAccountField(index: number): (field: FieldPath) => AccountField | null {
  return (field) => (field === accountField(index, 'annualContribution') ? 'deposit' : field === accountField(index, 'employerMatchAnnual') ? 'match' : field.startsWith(accountField(index, 'depositSteps.')) ? 'steps' : null)
}

/** The first change to the end of the ten-year picture, where a year comes up short after it: the years, and the worst of them.
 *  Read off the money picture of the plan this Save would write, never summed here; null where that picture is not known, its
 *  figure for a working year is out of date, or no such year is short. */
export function depositStepShortYears(
  d: ScenarioDraft,
  index: number | 'new',
  seed: AccountDrawerForm,
  form: AccountDrawerForm,
): { readonly first: number; readonly last: number; readonly count: number; readonly worst: number } | null {
  if (form.steps.length === 0 || form.ownerIndex === lateIn(d)) return null
  const built = buildAccountEdit(d, index, seed, form, { balanceMayWait: true })
  if (!built.ok) return null
  const from = built.draft.enteredAccounts[index === 'new' ? built.draft.enteredAccounts.length - 1 : index]?.depositSteps?.[0]?.fromYear
  // The run's own picture: with one of them passed, one pay and one person's costs.
  const run = runsOn(built.draft)
  if (from === undefined || !carriesWorkingYearCost(run) || workingYearCostStaleness(run) !== null) return null
  // A figure over its year's limit is refused at Save, and the run would trim it: no year is read off it.
  const at = index === 'new' ? built.draft.enteredAccounts.length - 1 : index
  const own = ownAccountField(at)
  if (validateDraft(built.draft, new Set(allRuleFields(built.draft)), { periodConfirmed: true }).some((v) => own(v.field) === 'steps')) return null
  const ledger = workingYearLedgerForRun(run)
  if (ledger === 'unknown') return null
  const short = ledger.workingYears.filter((y) => y.calendarYear >= from && y.bottomLine < 0)
  if (short.length === 0) return null
  return { first: short[0]!.calendarYear, last: short.at(-1)!.calendarYear, count: short.length, worst: Math.max(...short.map((y) => -y.bottomLine)) }
}

/**
 * The drawer's dollar sentence (R14) above the 1099 form: what this account would pay in a year at today's balance, from
 * the run's one producer through `yieldDollars.ts` (insight 132: the readout lines read the same functions, so the two
 * figures never disagree). On a complete form, its own rates at today's balance. On a blank one, the estimate the run would
 * read for the draft this Save would write, with the mix it reads and which way it misses; Settings' "Interest and dividends" row has the three funds and their rates. On a form partly typed or
 * refused, a figure stays on screen (M12), worded by what a refused Save leaves in the plan: a re-edited saved form keeps
 * its saved forms, never the estimate. Null where there is nothing honest to say: not a brokerage account, no balance
 * yet, a draft this Save would refuse, a household mix that does not resolve (the producer then falls back to all bonds,
 * which would print an all-bond figure while a mix is still unanswered), or a yield that rounds to $0.
 */
function accountYieldWords(d: ScenarioDraft, index: number | 'new', seed: AccountDrawerForm, form: AccountDrawerForm): string | null {
  const today = accountBalanceOf(form)
  if (!takesYieldForm(form.kind) || today === undefined || !(today > 0)) return null
  const read = readYieldForm(form.yieldForm)
  if (read.kind === 'complete') {
    const amount = formDollars(read.form, today)
    return amount === null ? null : slots.accountYieldTyped(read.form.taxYear, amount)
  }
  // The estimate, read on the draft this Save would write with the form's boxes as blank: a half-typed form must not
  // block it, and the estimate never reads a form.
  const asBlank: AccountDrawerForm = read.kind === 'blank' ? form : { ...form, yieldForm: { taxYear: form.yieldForm.taxYear, boxes: BLANK_BOXES } }
  const built = buildAccountEdit(d, index, seed, asBlank)
  // The mix of the accounts the run counts: one that went to someone else is out of it.
  const est = built.ok ? estimateDollars(runsOn(built.draft), today) : null
  if (read.kind === 'refused') {
    // A refused Save writes nothing: a saved form stays in the plan until this one is complete and saved.
    const saved = index === 'new' ? undefined : d.enteredAccounts[index]?.yieldForm
    if (saved !== undefined) {
      const kept = formDollars(saved, today)
      return kept === null ? null : slots.accountYieldPartialSaved(saved.taxYear, kept, est?.amount ?? null)
    }
    return est === null || est.amount === null ? null : slots.accountYieldPartialEstimate(est.amount)
  }
  if (!built.ok || est === null || est.amount === null) return null
  if (form.bank === true) return slots.accountYieldEstimateBank(est.amount)
  return slots.accountYieldEstimate({ amount: est.amount, mix: mixWords(est.mix) })
}

/** {@link accountYieldWords}, and on a plan whose mix shifts, that its figure changes with the mix. */
export function accountYieldSentence(d: ScenarioDraft, index: number | 'new', seed: AccountDrawerForm, form: AccountDrawerForm): string | null {
  const words = accountYieldWords(d, index, seed, form)
  const path = liveMixPath(d)
  return words === null || path === null ? words : `${words} ${slots.yieldMixMoves(path.byYear)}`
}
