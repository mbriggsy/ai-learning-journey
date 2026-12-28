/**
 * One account's entry form, its pure half: the form's shape, the form a committed account seeds, and the ONE decision
 * tree that builds the account or names the fact that blocks it (missing kind or balance, a typed split that is not
 * 100%, the C1 ceilings at Add time). Moved out of `AccountEntry.tsx` by Act 6's RC13a, unchanged, so the walk's entry
 * and the Profile pages' account drawer build an account through the same rule (never a fork; insight 058). The
 * component's header holds the why of each arm.
 */
import type { SlottedErrorKey, SlottedErrorParams } from '@ui/copy'
import type { AccountKind, DepositStep, EnteredAccount, HoldingV17, InheritedIraV7, SpendEntryPeriod, TickerClassification, YieldFormV12 } from '@shared/model'
import { asksDepositDeducted, EMPLOYER_DEPOSIT_FIELD, everOwnDeposit } from '@shared/depositSteps'
import type { ScenarioDraft } from '@store/memoryModel'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { classifyLegs, legsOf } from './allocation'
import { annualAdditionsCeilingFor, ceilingParams, contributionCeilingFor, isEmployerPlanKind, overLegalLimit, takesDeposits } from './sanity'

export interface AccountFormState {
  /** What the household calls the account, trimmed; `undefined` where it gave no name. */
  name: string | undefined
  ownerIndex: 0 | 1
  kind: AccountKind | undefined
  valueToday: number | undefined
  basis: number | undefined
  annualContribution: number | undefined
  employerMatchAnnual: number | undefined
  hsaEmployerAnnual: number | undefined
  /** How the deposits are shown (schema version 20). The three figures above stay the year's. */
  depositPeriod: SpendEntryPeriod
  /** The deposits from a later year on (schema version 45): carried through every rebuild, an edit that shows none of them
   *  included. {@link keptDepositSteps} says which of their figures the account's kind and owner keep. */
  depositSteps: readonly DepositStep[] | undefined
  /** Does he deduct a traditional IRA's deposit on his tax return (schema version 50)? Carried through every rebuild;
   *  {@link asksDeducted} says when it is kept. */
  depositDeducted: boolean | undefined
  manualBlend: TickerClassification | undefined
  /** The account's one ticker, or the lines it holds: carried through every rebuild, so an edit that shows neither (a
   *  Savings deposit) keeps both. At most one of `manualBlend`, `ticker` and `holdings` is set (the codec's rule). */
  ticker: string | undefined
  holdings: readonly HoldingV17[] | undefined
  /** The allocation reported a typed-but-not-100 split: the account must not commit. */
  allocationInvalid: boolean
  /** An inherited IRA's facts (U13), built by the drawer's questions (`inheritedIraQuestions.ts`): carried through every
   *  rebuild, so an edit of the balance or the mix keeps them. Read only on the `inherited-ira` kind. */
  inherited: InheritedIraV7 | undefined
  /** A brokerage account's 1099 figures (schema version 12, the yearly yield build's KTD5): carried through every
   *  rebuild, a balance, mix or ticker edit included, and kept only while the kind is `brokerage` ({@link takesYieldForm}).
   *  The account drawer's 1099 section asks them (the build's U5): complete or absent, never partial. */
  yieldForm: YieldFormV12 | undefined
}

/** Does an account of this kind carry 1099 figures? Only a brokerage account (the one taxable kind, `KIND_TO_BUCKET`;
 *  the codec refuses the form on any other). ONE home for the form's keep-and-drop (insight 144): `buildAccount` keeps the
 *  form only while it holds, and the account drawer shows the form's section (and its eight fact stamps) only while it
 *  holds, so a kind changed away drops the section, its stamps and the saved figures together (KTD5). */
export const takesYieldForm = (kind: AccountKind | undefined): boolean => kind === 'brokerage'

/** Is "do you deduct it?" a question for this account? A traditional IRA of someone still working, with a deposit of their own today
 *  or from a later year. ONE home for the question and for the answer's keep-and-drop, so a changed kind, a cleared deposit or
 *  an owner who has stopped drops both together. */
export const asksDeducted = (form: Pick<AccountFormState, 'kind' | 'annualContribution' | 'depositSteps'>, ownerWorking: boolean): boolean =>
  ownerWorking &&
  form.kind !== undefined &&
  asksDepositDeducted(form.kind) &&
  everOwnDeposit({
    ...(form.annualContribution !== undefined ? { annualContribution: form.annualContribution } : {}),
    ...(form.depositSteps !== undefined ? { depositSteps: form.depositSteps } : {}),
  })

/** Does a saved account's deposit still wait for that answer? B9 reads it as deducted until then. */
export const owesDeductedAnswer = (a: EnteredAccount, ownerWorking: boolean): boolean =>
  a.depositDeducted === undefined &&
  asksDeducted({ kind: a.kind, annualContribution: a.annualContribution, depositSteps: a.depositSteps }, ownerWorking)

/** The reason an account could not be built: each arm names the fact in plain text. */
export type AccountBlock =
  | { readonly kind: 'missing'; readonly error: 'errAccountKindRequired' | 'errAccountValueRequired' }
  | { readonly kind: 'allocation' }
  /** A deposit typed on a kind that takes none (sanity's `takesDeposits`; the Act 5 plan's KTD20). */
  | { readonly kind: 'no-deposits' }
  /** An inherited IRA with no facts: the codec holds the kind and its facts together, so it is never written (U13). */
  | { readonly kind: 'inherited-facts' }
  | { readonly kind: 'ceiling'; readonly messageKey: SlottedErrorKey; readonly params: SlottedErrorParams }

/** The form as seeded from a committed account (or blank for a new one): ONE producer, read by the form's initial state
 *  AND by its unsaved-buffer compare, so "has this form moved?" is measured against exactly what it opened with. */
export function accountFormFrom(initial: EnteredAccount | undefined): AccountFormState {
  return {
    name: initial?.name,
    ownerIndex: (initial?.ownerIndex as 0 | 1) ?? 0,
    kind: initial?.kind,
    valueToday: initial?.valueToday,
    basis: initial?.basis,
    annualContribution: initial?.annualContribution,
    employerMatchAnnual: initial?.employerMatchAnnual,
    hsaEmployerAnnual: initial?.hsaEmployerAnnual,
    depositPeriod: initial?.depositPeriod ?? 'year',
    depositSteps: initial?.depositSteps,
    depositDeducted: initial?.depositDeducted,
    manualBlend: initial?.manualBlend,
    ticker: initial?.ticker,
    holdings: initial?.holdings,
    // A seeded blend is READ, never trusted: the codec's exact arm checks finiteness only, so
    // a stored 60/50/10 would otherwise re-commit untouched under a screen showing 60/50/10.
    allocationInvalid:
      initial?.manualBlend !== undefined && classifyLegs(legsOf(initial.manualBlend)).kind === 'invalid',
    inherited: initial?.inherited,
    yieldForm: initial?.yieldForm,
  }
}

/** The dated changes an account of this kind keeps, on today's deposits' own rules: only for a working owner and a kind that takes
 *  deposits, a match only at work, an employer's HSA dollar only on an HSA. Never an empty list. */
function keptDepositSteps(form: Pick<AccountFormState, 'depositSteps'>, kind: AccountKind, ownerWorking: boolean): Pick<EnteredAccount, 'depositSteps'> {
  if (!ownerWorking || !takesDeposits(kind) || form.depositSteps === undefined || form.depositSteps.length === 0) return {}
  const field = EMPLOYER_DEPOSIT_FIELD[kind]
  return {
    depositSteps: form.depositSteps.map((s) => {
      const employer = field === null ? undefined : s[field]
      return { fromYear: s.fromYear, annualContribution: s.annualContribution, ...(field !== null && employer !== undefined ? { [field]: employer } : {}) }
    }),
  }
}

/** Build the account, OR the specific reason it cannot be: one decision tree, in form order, so the gate and the calm
 *  message can never desync. `initial` is the committed account an edit rebuilds (its id, its balance's day and
 *  its past balances ride across), absent for a new one (a fresh id is minted). `balanceMayWait`: a Savings drawer, which
 *  asks only what goes in (his sit-down's note 27), saves the account with no balance, and the plan's still-needed list
 *  names it; every drawer that asks the balance still refuses without one. */
export function buildAccount(
  form: AccountFormState,
  draft: ScenarioDraft,
  initial: EnteredAccount | undefined,
  { balanceMayWait = false }: { readonly balanceMayWait?: boolean } = {},
): { ok: true; account: EnteredAccount } | { ok: false; block: AccountBlock } {
  const owner = draft.people[form.ownerIndex]
  const ownerWorking = owner?.workStatus === 'working'
  const isHsa = form.kind === 'hsa'
  if (form.kind === undefined) return { ok: false, block: { kind: 'missing', error: 'errAccountKindRequired' } }
  if (form.valueToday === undefined && !balanceMayWait) {
    return { ok: false, block: { kind: 'missing', error: 'errAccountValueRequired' } }
  }
  // A typed split that does not make 100% never commits — and never silently drops
  // to "no blend" either (that was the 2026-08-20 discard). Blank legs are not this
  // arm: they commit blend-less and the missing-fact gate names them.
  if (form.allocationInvalid) return { ok: false, block: { kind: 'allocation' } }
  if (form.kind === 'inherited-ira' && form.inherited === undefined) return { ok: false, block: { kind: 'inherited-facts' } }
  // A kind that takes no deposits refuses one by its kind, never by a $0 ceiling's words (KTD20). Only a working owner's
  // deposit is kept below, so only theirs can be refused.
  if (ownerWorking && !takesDeposits(form.kind) && (form.annualContribution ?? 0) > 0) {
    return { ok: false, block: { kind: 'no-deposits' } }
  }
  // Ceiling pre-check at Add time (same helpers as the sanity rules — the
  // advance-time rules remain the backstop for combined-across-accounts).
  if (
    ownerWorking &&
    owner?.currentAge !== undefined &&
    Number.isInteger(owner.currentAge) &&
    owner.currentAge >= 0 &&
    owner.currentAge <= 120
  ) {
    const ceiling = contributionCeilingFor(form.kind, owner.currentAge, draft.startCalendarYear)
    // HSA: employer + personal share ONE family ceiling. Every other capped kind:
    // the personal elective ceiling (an employer-plan match is the §415(c) check).
    const ownContribution = (form.annualContribution ?? 0) + (isHsa ? (form.hsaEmployerAnnual ?? 0) : 0)
    if (ceiling !== null && overLegalLimit(ownContribution, ceiling)) {
      return {
        ok: false,
        block: { kind: 'ceiling', messageKey: 'errContributionCeiling', params: ceilingParams(ceiling) },
      }
    }
    const additionsCeiling = annualAdditionsCeilingFor(owner.currentAge, draft.startCalendarYear)
    if (
      isEmployerPlanKind(form.kind) &&
      overLegalLimit((form.annualContribution ?? 0) + (form.employerMatchAnnual ?? 0), additionsCeiling)
    ) {
      return {
        ok: false,
        block: {
          kind: 'ceiling',
          messageKey: 'errAdditionsCeiling',
          params: ceilingParams(additionsCeiling),
        },
      }
    }
  }
  const deposits: Pick<EnteredAccount, 'annualContribution' | 'employerMatchAnnual' | 'hsaEmployerAnnual' | 'depositSteps'> = {
    // A kind that takes no deposits carries none, not even a $0 one (the codec refuses the field on it, U13).
    ...(ownerWorking && takesDeposits(form.kind) && form.annualContribution !== undefined
      ? { annualContribution: form.annualContribution }
      : {}),
    ...(ownerWorking && isEmployerPlanKind(form.kind) && form.employerMatchAnnual !== undefined
      ? { employerMatchAnnual: form.employerMatchAnnual }
      : {}),
    ...(ownerWorking && isHsa && form.hsaEmployerAnnual !== undefined
      ? { hsaEmployerAnnual: form.hsaEmployerAnnual }
      : {}),
    ...keptDepositSteps(form, form.kind, ownerWorking),
  }
  return {
    ok: true,
    account: {
      // THE ID RIDES THROUGH THE REBUILD (schema version 6): this form rebuilds the account from its
      // fields, so an edit carries the committed account's id across by hand — dropping it would
      // silently orphan every kept what-if's deposits lever that names this account. A new account
      // (Add) mints a random id no live account or line holds and no kept what-if names. An edit
      // never mints: ids enter a draft only at its open (`draftFromScenario`) and at an Add.
      ...(initial === undefined
        ? { id: freshStableId(idsInUse(draft)) }
        : initial.id !== undefined
          ? { id: initial.id }
          : {}),
      ...(form.name !== undefined ? { name: form.name } : {}),
      ownerIndex: form.ownerIndex,
      kind: form.kind,
      ...(form.valueToday !== undefined ? { valueToday: form.valueToday } : {}),
      // The day the balance was entered and the balances it replaced (schema version 29) ride through the rebuild as the id
      // does, from the committed account: no box shows them, so the form never holds them.
      ...(initial?.balanceAsOf !== undefined ? { balanceAsOf: initial.balanceAsOf } : {}),
      ...(initial?.pastBalances !== undefined ? { pastBalances: initial.pastBalances } : {}),
      ...(form.kind === 'brokerage' && form.basis !== undefined ? { basis: form.basis } : {}),
      ...deposits,
      // How the deposits are shown rides only beside one, and by the year is the key ABSENT (schema version 20).
      ...(form.depositPeriod === 'month' && Object.keys(deposits).length > 0 ? { depositPeriod: 'month' as const } : {}),
      ...(form.depositDeducted !== undefined && asksDeducted(form, ownerWorking) ? { depositDeducted: form.depositDeducted } : {}),
      ...(form.manualBlend !== undefined ? { manualBlend: form.manualBlend } : {}),
      ...(form.ticker !== undefined ? { ticker: form.ticker } : {}),
      ...(form.holdings !== undefined ? { holdings: form.holdings } : {}),
      ...(form.kind === 'inherited-ira' && form.inherited !== undefined ? { inherited: form.inherited } : {}),
      // The 1099 figures ride every edit and leave only with the kind (KTD5): a kind change away from brokerage drops
      // them, as it drops the basis (the codec refuses them on any other kind).
      ...(takesYieldForm(form.kind) && form.yieldForm !== undefined ? { yieldForm: form.yieldForm } : {}),
    },
  }
}
