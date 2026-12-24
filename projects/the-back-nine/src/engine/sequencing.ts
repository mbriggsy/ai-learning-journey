/**
 * Withdrawal sequencing — the named drawdown policies (R9), the SECOND control's
 * substrate. A policy decides WHICH account bucket funds each year's net withdrawal;
 * it decides *which bucket*, never *what return*, so it consumes ZERO random draws
 * and is CRN-neutral by construction (contract #2: all buckets share the one market
 * draw). The manual control (P3·U10) and the solver (P4·U15) DRIVE this substrate —
 * neither re-implements decumulation.
 *
 * P1 SCOPE: the spine runs on a single pool, where every policy is INERT (one bucket
 * → one source). This module is built + unit-tested here against the account-bucket
 * abstraction; it is WIRED into the per-year decumulation in U2, where the buckets
 * (and the tax context `bracket-fill` needs) actually exist.
 *
 * `bracket-fill` (U2 · M6a) is the MECHANISM — fill discretionary pre-tax (cheap ordinary
 * income) up to an INJECTED per-year ceiling, then draw tax-free (taxable, then Roth) — with
 * the ceiling VALUE supplied by the caller, NOT decided here. Since U11 the caller is normally
 * `taxOverlay`'s own per-year derivation (`magiLandscape` — min of the bracket-edge / ACA-cliff /
 * IRMAA-step rail headrooms; `docs/research/pre65-healthcare.md` §line 74: during ACA years the
 * subsidy ceiling, not the tax bracket, is the binding constraint), with an explicit
 * `OverlayParams.bracketFillCeilings` entry as the override seam. At `+Infinity` (the explicit
 * uncapped escape) it recovers `pre-tax-first` exactly, so a single pool stays inert
 * (reduce-to-spine).
 */
import type { DrawdownOrderKey, DrawdownPolicy, LedgerAfterRunOut, LedgerLoopRow, LedgerRetiredYearAfterRunOut, LedgerRunOutYear, LedgerYearAfterRunOut, LedgerYearPaid, LedgerYearRow } from '@shared/model'

/** The account buckets the policy allocates across. `hsa` (U3 · M5) is the 4th,
 *  MEDICAL-EARMARKED bucket: it shares the one market draw like every bucket (contract #2)
 *  but is NEVER a general drawdown source — qualified medical outflow only (`taxOverlay.ts`
 *  drains it against the year's qualified cap; Pub 969 via `hsaFourthBucketRules`). Optional:
 *  absent ⇒ 0 ⇒ byte-identical to the 3-bucket overlay (the as-we-go reduce-to-spine default). */
export interface AccountBuckets {
  readonly taxable: number
  readonly pretax: number
  readonly roth: number
  readonly hsa?: number
}

export type BucketKey = keyof AccountBuckets
/** The GENERAL drawdown sources — every bucket EXCEPT the medical-earmarked `hsa`. Typing the
 *  draw orders and the withdrawal record on this key (not `BucketKey`) makes "general spending
 *  can never be routed through the HSA" a COMPILE-TIME fact, not a runtime convention — the
 *  structural half of the M5 laundering guard (the behavioral half is the general-depletion
 *  check in `taxOverlay.ts`). */
export type GeneralBucketKey = Exclude<BucketKey, 'hsa'>
export type BucketWithdrawals = Record<GeneralBucketKey, number>

// Compile-time: the persisted custom-order vocabulary (@shared `DrawdownOrderKey`) IS this
// engine key set, both directions — a bucket added to either side breaks the build here, so
// the persisted order and the allocator can never drift apart (burned/063 single-source).
type _OrderKeysCover = DrawdownOrderKey extends GeneralBucketKey ? true : never
type _OrderKeysCovered = GeneralBucketKey extends DrawdownOrderKey ? true : never
const _orderKeysTied: _OrderKeysCover & _OrderKeysCovered = true
void _orderKeysTied

const ZERO: BucketWithdrawals = { taxable: 0, pretax: 0, roth: 0 }

/** The hsa-INCLUSIVE sum of the four buckets (all ride the one shared market draw). With no inherited IRA it IS
 *  the authoritative figure `stepYear` advances; with one, that figure is {@link portfolioTotal}. Distinct from
 *  {@link generalDrawableTotal}: the two diverge exactly when `hsa > 0` (dark at `hsa = 0` — insight 014's
 *  crossing class). */
export const totalAcrossBuckets = (b: AccountBuckets): number => b.taxable + b.pretax + b.roth + (b.hsa ?? 0)

/** The AUTHORITATIVE portfolio total (the Act 5 plan's KTD22): the four buckets plus each inherited IRA's ledger,
 *  which sit inside the total and outside `AccountBuckets`. The one home of that sum — the overlay's opening
 *  state, its `totalBefore`, and the R19 sum gate all read it. With no ledger it returns
 *  {@link totalAcrossBuckets} itself (never `+ 0`), so a run without one is byte-identical. */
export const portfolioTotal = (b: AccountBuckets, inherited?: readonly number[]): number =>
  inherited === undefined ? totalAcrossBuckets(b) : inherited.reduce((acc, x) => acc + x, totalAcrossBuckets(b))

/** A sink row's OPENING invested total (the Act 5 plan's KTD22, U12): {@link portfolioTotal} over the row's four
 *  buckets and each inherited ledger's start. The one figure every reader of a row's opening total reads — with no
 *  inherited ledger on the row it is {@link totalAcrossBuckets} of `start` itself. */
export const ledgerRowStartTotal = (r: Pick<LedgerLoopRow, 'start' | 'inherited'>): number =>
  portfolioTotal(r.start, r.inherited?.map((e) => e.start))

/** A sink row's CLOSING invested total (KTD22, U12): {@link portfolioTotal} over the row's four buckets and each
 *  inherited ledger's end. A total of the four buckets alone would show a faster inherited pace leaving MORE money,
 *  as the pace moves money from the uncounted ledger into the counted taxable bucket. */
export const ledgerRowEndTotal = (r: Pick<LedgerLoopRow, 'end' | 'inherited'>): number =>
  portfolioTotal(r.end, r.inherited?.map((e) => e.end))

/** What a sink row's inherited ledgers paid toward the year (KTD22, U12): each one's withdrawal less the part moved to
 *  taxable, as pre-tax's draw leaves out a required withdrawal moved to taxable. 0 with no ledger on the row. The one
 *  figure every reader of the year's inherited spending reads. */
export const ledgerRowInheritedSpent = (r: Pick<LedgerLoopRow, 'inherited'>): number =>
  (r.inherited ?? []).reduce((s, e) => s + (e.taken - e.movedToTaxable), 0)

/** A year's OPENING SAVINGS (map gap 9, the reacting-spending plan's KTD9; R29): the year's invested total, the HSA
 *  and every inherited ledger included, after any market drop, less an inherited balance that leaves the run that year
 *  (an account left to someone else: never the household's that year, so a rate over it would read low). The one
 *  figure a withdrawal rate divides by, for both spending rules, both loops and every chart. With nothing leaving it
 *  is the total itself (never `− 0`). */
export const openingSavings = (total: number, inheritedLeaving: number | undefined): number =>
  inheritedLeaving === undefined ? total : total - inheritedLeaving

/** The WATCHED DOLLARS of a year (KTD9, the plan's R5d): what the accounts paid toward the year — the three draws, the
 *  HSA's spending, each inherited IRA's spent part and a gift sent straight from an IRA (it pays for giving in the year's
 *  spending). Never a conversion, never a required withdrawal moved to the brokerage account (both move money between
 *  accounts), never an inherited balance that left the run. */
export const watchedDollars = (
  taxable: number,
  pretax: number,
  roth: number,
  hsaSpend: number,
  inheritedSpent: number | undefined,
  iraGift: number | undefined,
): number => {
  const general = taxable + pretax + roth + hsaSpend
  const beforeGift = inheritedSpent === undefined ? general : general + inheritedSpent
  return iraGift === undefined ? beforeGift : beforeGift + iraGift
}

/** The WATCHED RATE (KTD9, R29): the year's watched dollars over its opening savings, a fraction (0.04 is 4%). On the
 *  overlay-free spine the dollars are the year's net withdrawal. With no savings to divide by it is 0, never a
 *  not-a-number: a caller that must tell "no rate" from "a rate of 0" reads the opening savings itself. */
export const watchedRate = (dollars: number, opening: number): number => (opening > 0 ? dollars / opening : 0)

/** A sink row's opening savings: {@link openingSavings} over {@link ledgerRowStartTotal} and the row's leaving
 *  inherited balances, summed in ledger order. */
export const ledgerRowOpeningSavings = (r: Pick<LedgerLoopRow, 'start' | 'inherited'>): number =>
  openingSavings(ledgerRowStartTotal(r), r.inherited?.reduce((s, e) => s + e.leftTheRun, 0))

/** A sink row's watched dollars: {@link watchedDollars} over the row's own draws, HSA spend,
 *  {@link ledgerRowInheritedSpent} and gift from an IRA. */
export const ledgerRowWatchedDollars = (r: Pick<LedgerLoopRow, 'draw' | 'hsaSpend' | 'inherited' | 'iraGift'>): number =>
  watchedDollars(r.draw.taxable, r.draw.pretax, r.draw.roth, r.hsaSpend, r.inherited === undefined ? undefined : ledgerRowInheritedSpent(r), r.iraGift?.total)

/** A sink row's DEPOSITS, every account's together: the household's and the employer's (`contribution` holds both).
 *  Never the left-over credit or one-time money, which land beside them ({@link ledgerRowMoneyIn}). */
export const ledgerRowDeposits = (r: Pick<LedgerLoopRow, 'contribution'>): number => totalAcrossBuckets(r.contribution)

/** The inherited balances a sink row LEFT TO SOMEONE ELSE that year (an heir died), summed in ledger order: out of the
 *  total, never spending, never anyone's income. Undefined with no inherited ledger on the row. */
export const ledgerRowLeftTheRun = (r: Pick<LedgerLoopRow, 'inherited'>): number | undefined =>
  r.inherited?.reduce((s, e) => s + e.leftTheRun, 0)

/** What LEFT a sink row's invested total during the year, before growth: the watched dollars
 *  ({@link ledgerRowWatchedDollars}) plus an inherited balance left to someone else that year. Never a conversion and
 *  never a required withdrawal or inherited cash moved to the brokerage account: those stay inside the total. With no
 *  inherited ledger on the row it is the watched dollars themselves (never `+ 0`). */
export const ledgerRowMoneyOut = (r: Pick<LedgerLoopRow, 'draw' | 'hsaSpend' | 'inherited' | 'iraGift'>): number => {
  const left = ledgerRowLeftTheRun(r)
  return left === undefined ? ledgerRowWatchedDollars(r) : ledgerRowWatchedDollars(r) + left
}

/** What a yearly row KEPT of its left over, in taxable at year end: a working year's credit, or a retired year's saved
 *  income (never both in one year). */
export const ledgerRowLeftOverKept = (r: Pick<LedgerLoopRow, 'leftOverCredit' | 'incomeSaved'>): number =>
  r.incomeSaved === undefined ? r.leftOverCredit : r.leftOverCredit + r.incomeSaved

/** What LANDED in a sink row's invested total at the year's end, after growth, at face value: the deposits to every
 *  account ({@link ledgerRowDeposits}), the left over kept ({@link ledgerRowLeftOverKept}) and one-time money. The year the money
 *  runs out forfeits all three, so its row gives 0. */
export const ledgerRowMoneyIn = (r: Pick<LedgerLoopRow, 'contribution' | 'leftOverCredit' | 'incomeSaved' | 'oneTimeIn'>): number => {
  const landed = ledgerRowDeposits(r) + ledgerRowLeftOverKept(r)
  return r.oneTimeIn === undefined ? landed : landed + r.oneTimeIn
}

/** A sink row's MARKET GROWTH in dollars: what the year's one shared growth factor added to, or took from, the money
 *  still in the accounts after the year's withdrawals (the loop's own order: withdrawals, then growth, then the
 *  year-end deposits, which earn nothing in the year they land). In a funded year
 *    {@link ledgerRowStartTotal} − {@link ledgerRowMoneyOut} + growth + {@link ledgerRowMoneyIn} = {@link ledgerRowEndTotal}
 *  by the loop's arithmetic (`LedgerLoopRow`'s docblock). A row's dollars are today's dollars, so this is growth after
 *  rising prices and can be below 0 in a year the market rose. UNDEFINED on the year the money runs out: that row does
 *  not reconcile (its `growthScale` is 0 only because nothing set it), so it has no growth figure, never a false loss
 *  of HSA or held money still there. 0 on a funded year whose `growthScale` is 0 (it closes on its inflows alone).
 *  Never `end − start`: that also holds the year's deposits and withdrawals. */
export const ledgerRowMarketGrowth = (
  r: Pick<LedgerLoopRow, 'start' | 'draw' | 'hsaSpend' | 'inherited' | 'iraGift' | 'growthScale' | 'ranOut'>,
): number | undefined =>
  r.ranOut ? undefined : r.growthScale === 0 ? 0 : (ledgerRowStartTotal(r) - ledgerRowMoneyOut(r)) * (r.growthScale - 1)

/** The year's CASH COMING IN on a yearly row: pay, Social Security, other income, what the accounts paid out (each
 *  inherited IRA's whole withdrawal, the part moved to taxable included: it goes out again in {@link ledgerRowCashOut}),
 *  one-time money, and a gift sent straight from an IRA (the spending on the other side holds the giving). Income with no
 *  money moved (a sale's taxed gain, the yield, a booked inherited withdrawal) is in neither side, nor is the employer's match, which never passes through the household's hands. */
export const ledgerRowCashIn = (r: LedgerYearRow): number => {
  const beforeGift =
    r.payByPerson.reduce((s, x) => s + x, 0) +
    r.socialSecurity +
    r.otherIncomeByPerson.reduce((s, x) => s + x.gross, 0) +
    r.draw.taxable +
    r.draw.pretax +
    r.draw.roth +
    r.hsaSpend +
    (r.inherited ?? []).reduce((s, e) => s + e.taken, 0) +
    (r.oneTimeIn ?? 0)
  return r.iraGift === undefined ? beforeGift : beforeGift + r.iraGift.total
}

/** The year's CASH SPENT AND SAVED on a yearly row: spending (medical, loan payments and a long-term care cost inside it), the health premiums
 *  (the income surcharge inside Medicare's), income tax, the pay
 *  check's two taxes, the household's own deposits, the left over kept, the inherited cash moved to taxable and one-time
 *  money kept. Never the income not kept: that is what is left. In a funded year {@link ledgerRowCashIn} less this is the
 *  row's `incomeNotKept` to within $2: the left over's whole-dollar snap is the only slack. UNDEFINED where the row
 *  does not hold what the year paid: a working year with no cost given (no `spending`), and the year the money runs out
 *  (its spending and premiums are what the year asked for) unless `paid` says what that year paid
 *  ({@link ledgerRunOutYearOf}): then it is the spending paid, the tax and the premiums, less the bills left unpaid. */
export const ledgerRowCashOut = (r: LedgerYearRow, paid?: LedgerRunOutYear): number | undefined =>
  r.ranOut
    ? paid === undefined
      ? undefined
      : paid.spendingPaid + r.taxPaid + r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras - paid.unpaidBills
    : r.spending === undefined
    ? undefined
    : r.spending +
      r.premiums.acaNet +
      r.premiums.medicare +
      r.premiums.medicareExtras +
      r.taxPaid +
      (r.workingYear === undefined ? 0 : r.workingYear.taxOnOutsideIncome + r.workingYear.payrollTax + r.workingYear.ownDeposits) +
      ledgerRowLeftOverKept(r) +
      (r.inherited ?? []).reduce((s, e) => s + e.movedToTaxable, 0) +
      (r.oneTimeIn ?? 0)

/** The income a year from the run-out on had left, or undefined where it fell short: money paid out equals money in there,
 *  and a 0 would read as a year that worked. */
export const ledgerIncomeLeft = (y: LedgerRunOutYear | LedgerRetiredYearAfterRunOut): number | undefined => (y.shortBy > 0 ? undefined : y.incomeLeft)

/** What the run-out year paid, off the engine's list beside the rows; undefined where the money lasts, the list could not
 *  be read, or the money ran out in a working year (the engine prices no bill of one). */
export function ledgerRunOutYearOf(after: LedgerAfterRunOut | null): LedgerRunOutYear | undefined {
  const first = after !== null && 'years' in after ? after.years[0] : undefined
  return first?.kind === 'run-out' ? first : undefined
}

/** A run's rows with the run-out year AS PAID: its spending, its loan payments and its income not kept from the engine's
 *  list, in place of what the year asked for. The rows themselves where there is nothing to say
 *  ({@link ledgerRunOutYearOf}). Its tax and premiums stay as billed ({@link LedgerRunOutYear} says how much went unpaid),
 *  and its draws and income are money that really moved. */
export function ledgerRowsAsPaid(rows: readonly LedgerYearRow[], after: LedgerAfterRunOut | null): readonly LedgerYearRow[] {
  const paid = ledgerRunOutYearOf(after)
  if (paid === undefined) return rows
  return rows.map((r) =>
    r.ranOut && r.t === paid.t ? { ...r, spending: paid.spendingPaid, ...(r.loanPayments !== undefined ? { loanPayments: paid.loanPaid } : {}), incomeNotKept: paid.incomeLeft } : r,
  )
}

/** The years after the run-out year, in year order: empty where the money lasts or the list could not be read. */
export const ledgerLaterYears = (after: LedgerAfterRunOut | null): readonly Exclude<LedgerYearAfterRunOut, LedgerRunOutYear>[] =>
  after !== null && 'years' in after ? after.years.slice(1).filter((y) => y.kind !== 'run-out') : []

/** A later year's cash coming in: its Social Security, other income and, in a working year, its pay. No savings pay it. */
export const ledgerLaterCashIn = (y: Exclude<LedgerYearAfterRunOut, LedgerRunOutYear>): number =>
  y.socialSecurity + y.otherIncomeByPerson.reduce((s, x) => s + x.gross, 0) + (y.kind === 'working' ? y.payByPerson.reduce((s, x) => s + x, 0) : 0)

/** What a later year paid out: the spending paid, the tax and the premiums billed, less the bills left unpaid. Undefined
 *  in a working year, whose bills the run does not price. */
export const ledgerLaterCashOut = (y: Exclude<LedgerYearAfterRunOut, LedgerRunOutYear>): number | undefined =>
  y.kind === 'working' ? undefined : y.spendingPaid + y.taxBilled + y.premiums.acaNet + y.premiums.medicare + y.premiums.medicareExtras - y.unpaidBills

/** A later year's income left, undefined where it fell short (as {@link ledgerIncomeLeft}) or was not priced. */
export const ledgerLaterIncomeLeft = (y: Exclude<LedgerYearAfterRunOut, LedgerRunOutYear>): number | undefined =>
  y.kind === 'working' ? undefined : ledgerIncomeLeft(y)

/** How much of a year's Shortage its long-term care cost brings: the Shortage less what it would be with no care cost
 *  (tax and premiums do not read the cost), so a part of `shortBy`, never beside it. Undefined where care brings none. */
export const ledgerCareShortage = (y: Pick<LedgerYearPaid, 'shortBy'>, careCost: number | undefined): number | undefined => {
  const part = Math.min(y.shortBy, careCost ?? 0)
  return part > 0 ? part : undefined
}

/** The EMPLOYER'S part of a working row's deposits: `contribution` holds the household's and the employer's together,
 *  `workingYear.ownDeposits` the household's alone, both from the one deposit schedule. Undefined with no pay check on
 *  the row, and in the year the money runs out, which forfeits its deposits. */
export const ledgerRowEmployerDeposits = (r: LedgerYearRow): number | undefined =>
  r.ranOut || r.workingYear === undefined ? undefined : ledgerRowDeposits(r) - r.workingYear.ownDeposits

/** The GENERAL-drawable total (taxable + pretax + roth) — what a year's spending withdrawal can
 *  actually be funded from. The `hsa` bucket is excluded: it pays only the qualified-medical cap
 *  (U3 · M5), never general spending. */
export const generalDrawableTotal = (b: AccountBuckets): number => b.taxable + b.pretax + b.roth

/** Conventional fixed draw orders (taxable→pre-tax→Roth is the textbook default). Typed on
 *  `GeneralBucketKey`, so an order naming `hsa` is a compile error (the M5 laundering guard). */
const ORDER: Record<'taxable-first' | 'pre-tax-first', readonly GeneralBucketKey[]> = {
  'taxable-first': ['taxable', 'pretax', 'roth'],
  'pre-tax-first': ['pretax', 'taxable', 'roth'],
}

/** Draw `target` from the buckets in `order`, exhausting each before the next. */
function ordered(buckets: AccountBuckets, target: number, order: readonly GeneralBucketKey[]): BucketWithdrawals {
  const out: BucketWithdrawals = { ...ZERO }
  let remaining = target
  for (const key of order) {
    if (remaining <= 0) break
    const take = Math.min(remaining, buckets[key])
    out[key] = take
    remaining -= take
  }
  return out
}

/** Draw `target` pro-rata to each bucket's balance. */
function proportional(buckets: AccountBuckets, target: number, total: number): BucketWithdrawals {
  if (total <= 0) return { ...ZERO }
  return {
    taxable: target * (buckets.taxable / total),
    pretax: target * (buckets.pretax / total),
    roth: target * (buckets.roth / total),
  }
}

/**
 * Bracket-fill (U2 · M6a): fill DISCRETIONARY pre-tax up to `ceiling` (the cheap ordinary-income
 * room — a tax-bracket edge now, an ACA-MAGI ceiling in U3), then draw the rest tax-free (taxable,
 * then Roth — Roth preserved last). If the tax-free buckets cannot cover the remaining spending,
 * fall back to drawing the rest from pre-tax ABOVE the ceiling: the ceiling caps *discretionary*
 * ordinary income, it must never leave a year's spending unfunded. `ceiling === +Infinity` recovers
 * `pre-tax-first` exactly (the no-ceiling default). The per-bucket draws sum to `target` whenever the
 * buckets collectively cover it, and no bucket is ever overdrawn.
 */
function bracketFill(buckets: AccountBuckets, target: number, ceiling: number): BucketWithdrawals {
  const out: BucketWithdrawals = { ...ZERO }
  let remaining = target
  // 1. Pre-tax up to the ceiling (never more than the balance or the remaining need).
  out.pretax = Math.min(remaining, buckets.pretax, Math.max(0, ceiling))
  remaining -= out.pretax
  // 2. Tax-free / preferential: taxable, then Roth.
  out.taxable = Math.min(remaining, buckets.taxable)
  remaining -= out.taxable
  out.roth = Math.min(remaining, buckets.roth)
  remaining -= out.roth
  // 3. Tax-free exhausted but spending still short → the rest from pre-tax above the ceiling.
  if (remaining > 0) {
    out.pretax += Math.min(remaining, buckets.pretax - out.pretax)
  }
  return out
}

/** The household's own set withdrawals as one year's first sources of cash: the part of their pre-tax figures above the
 *  required withdrawals, then their Taxable figure, then their Roth figure. */
export interface SetFirstDraw {
  readonly pretax: number
  readonly taxable: number
  readonly roth: number
  /** All the pre-tax money that comes out this year whatever it is needed for ({@link pretax} is part of it). A Taxable or a
   *  Roth figure pays only what the need holds past it: more would sell shares, or empty a Roth, to refill Taxable. */
  readonly forcedPretax: number
}

/** What each set withdrawal pays of one year's need: never more than its figure, what is still needed, or what its pot holds. */
export function setFirstDrawn(buckets: AccountBuckets, netWithdrawal: number, first: SetFirstDraw): BucketWithdrawals {
  const need = Math.min(Math.max(0, netWithdrawal), generalDrawableTotal(buckets))
  const pretax = Math.min(need, first.pretax, buckets.pretax)
  const past = Math.max(0, need - Math.max(first.forcedPretax, pretax))
  const taxable = Math.min(past, first.taxable, buckets.taxable)
  const roth = Math.min(past - taxable, first.roth, buckets.roth)
  return { taxable, pretax, roth }
}

/**
 * One year's draw: the household's set withdrawals first ({@link setFirstDrawn}), then the withdrawal order pays the rest from
 * what is left. The gross-up's passes and the year's own ledger both come through here, so they can never disagree. A
 * bracket-fill ceiling is on the whole pre-tax draw, so the first part counts against it. No set withdrawal this year ⇒
 * {@link allocateWithdrawal} itself.
 */
export function allocateYearDraw(
  buckets: AccountBuckets,
  netWithdrawal: number,
  policy: DrawdownPolicy,
  bracketFillCeiling: number,
  customOrder: readonly GeneralBucketKey[] | undefined,
  first: SetFirstDraw | undefined,
): BucketWithdrawals {
  if (first === undefined) return allocateWithdrawal(buckets, netWithdrawal, policy, bracketFillCeiling, customOrder)
  const set = setFirstDrawn(buckets, netWithdrawal, first)
  const left = { ...buckets, taxable: buckets.taxable - set.taxable, pretax: buckets.pretax - set.pretax, roth: buckets.roth - set.roth }
  const rest = allocateWithdrawal(left, netWithdrawal - set.pretax - set.taxable - set.roth, policy, Math.max(0, bracketFillCeiling - set.pretax), customOrder)
  return { taxable: set.taxable + rest.taxable, pretax: set.pretax + rest.pretax, roth: set.roth + rest.roth }
}

/**
 * Allocate a net withdrawal across the GENERAL buckets per `policy`. The per-bucket draws sum
 * to `min(max(0, netWithdrawal), generalDrawableTotal)` — you cannot draw more than exists, and
 * the medical-earmarked `hsa` bucket is never a source (the returned record cannot even name it
 * — `BucketWithdrawals` is keyed on `GeneralBucketKey`). PURE: a deterministic function of
 * balances + policy, no randomness (CRN-neutral).
 *
 * On a SINGLE non-empty bucket every policy returns the identical allocation (drawing
 * from the only source) — the "policy inert on one pool" half of reduce-to-spine.
 */
export function allocateWithdrawal(
  buckets: AccountBuckets,
  netWithdrawal: number,
  policy: DrawdownPolicy,
  /** `bracket-fill` only: the year's max DISCRETIONARY pre-tax draw (the cheap ordinary-income
   *  room to the caller's target edge). `+Infinity` (the default) ⇒ no ceiling ⇒ `pre-tax-first`. */
  bracketFillCeiling: number = Number.POSITIVE_INFINITY,
  /** `custom` only (P3·U10): the user's own exhaust-in-order bucket sequence — a permutation of
   *  the three GENERAL buckets (`hsa` is unrepresentable in the type; the M5 laundering guard).
   *  REQUIRED when `policy === 'custom'`; validateParams enforces the pairing upstream, and the
   *  fail-loud below is the direct-caller backstop (burned/062). */
  customOrder?: readonly GeneralBucketKey[],
): BucketWithdrawals {
  const total = generalDrawableTotal(buckets)
  const target = Math.min(Math.max(0, netWithdrawal), total)
  if (target === 0) return { ...ZERO }

  switch (policy) {
    case 'proportional':
      return proportional(buckets, target, total)
    case 'taxable-first':
      return ordered(buckets, target, ORDER['taxable-first'])
    case 'pre-tax-first':
      return ordered(buckets, target, ORDER['pre-tax-first'])
    case 'bracket-fill':
      // Fill pre-tax to the injected ceiling, then tax-free; `+Infinity` recovers pre-tax-first.
      return bracketFill(buckets, target, bracketFillCeiling)
    case 'custom':
      // The user's own order (P3·U10). A missing order is a caller bug the upstream biconditional
      // (codec + validateParams) makes unreachable — refusing loud beats allocating from a guessed
      // order (burned/062: a masked bad input is worse than an honest reject).
      if (customOrder === undefined) {
        throw new Error("[sequencing] policy 'custom' requires a customOrder")
      }
      return ordered(buckets, target, customOrder)
    default:
      // The union is exhaustive at compile time, but the worker boundary is untyped (structured
      // clone) — an out-of-union policy here would otherwise fall through and return `undefined`,
      // which the caller dereferences (alloc.pretax) → TypeError → calm-error. simulate's
      // validateParams rejects this upstream as indeterminate; THIS is the fail-loud backstop for a
      // direct caller, never a silent undefined (burned/062). (U3-exit code-review pilot.)
      throw new Error(`[sequencing] unknown drawdown policy: ${String(policy)}`)
  }
}
