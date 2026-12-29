/**
 * src/ui/screens/retirement/TrayRecordDrawers.tsx: the Action Items tray's record forms, an income, an account, a loan and a
 * purchase a what-if adds. The Profile drawers save into the plan; these save a LEVER into the pending bundle and touch no plan.
 *
 * The income form is Profile's own boxes and rule (`IncomeBoxes`, `buildOtherIncome`), checked as a Save there is
 * (`checkEdit`) on a copy. The account form is small on purpose: an account a what-if adds opens at $0 and takes deposits
 * only, so it never asks a balance, a cost basis or what it holds. The loan form is Profile's boxes too (`LoanBoxes`,
 * `buildLoan`), with no statement to check a loan not yet taken against. The purchase form is Profile's boxes and rule again
 * (`PurchaseBoxes`, `buildPurchase`), from the plan's first year on. All four keep the id the record was first given, so an edit
 * replaces the same lever and Apply writes the record into the plan under it.
 */
import { asksDepositDeducted } from '@shared/depositSteps'
import { useState } from 'react'
import { ACCOUNT_KINDS, canonicalIdentityToken, INCOME_TYPES, type AccountKind, type EnteredAccount, type LoanRecord, type PurchaseRecord, type TickerClassification, type WhatIfAccountV24, type WhatIfIncomeStreamV24, type WhatIfLeverV6 } from '@shared/model'
import { freshStableId, idsInUse } from '@shared/stableIds'
import { accountFormFrom, buildAccount, type AccountFormState } from '@intake/accountForm'
import { kindLabel } from '@intake/accountKinds'
import { classifyLegs, legsOf, type Legs } from '@intake/allocation'
import type { LoanMonth } from '@intake/loanSchedule'
import { annualOf, periodWords, rereadOrBlank, shownIn } from '@intake/entryPeriod'
import { fieldErrorText } from '@intake/fieldErrors'
import { incomeFormFrom, type IncomeFormState } from '@intake/incomeForm'
import { isEmployerPlanKind, takesDeposits } from '@intake/sanity'
import { applyBundle, loansUnder, oneTimeInflowsUnder } from '@intake/whatIf'
import type { ScenarioDraft } from '@store/memoryModel'
import { Drawer, DrawerFields, MoneyInput, Select, TextInput } from '../../kit'
import { copy, slots } from '../../copy'
import { refusalWords } from '../../workbench/railChrome'
import { tablePerson } from '../../workbench/tableRun'
import { checkEdit, refused, type FieldErrors } from '../profile/drawers/drawerSave'
import { LegsFields } from '../profile/drawers/HoldingsFields'
import { IncomeBoxes } from '../profile/drawers/IncomeBoxes'
import { LoanBoxes } from '../profile/drawers/LoanBoxes'
import { buildLoan, loanCandidate, loanFormFrom, loanReadBacks, nextMonth, storedLoan, wallMonth, type LoanField, type LoanForm } from '../profile/drawers/loanFields'
import { buildOtherIncome, ownOtherIncomeField, type OtherIncomeField } from '../profile/drawers/otherIncomeFields'
import { PeriodChoice } from '../profile/drawers/PeriodChoice'
import { PurchaseBoxes } from '../profile/drawers/PurchaseBoxes'
import { buildPurchase, purchaseCandidate, purchaseFormFrom, purchaseReadBacks, purchaseTwinWords, storedPurchase, type PurchaseField, type PurchaseForm } from '../profile/drawers/purchaseFields'
import { useDrawerEdit } from '../profile/drawers/useDrawerBuffer'

/** The ids a new record must avoid: the plan's, and the ones this what-if already adds. */
const takenIds = (draft: ScenarioDraft, pending: readonly WhatIfLeverV6[]): Set<string> => idsInUse({ ...draft, keptWhatIfs: [...(draft.keptWhatIfs ?? []), { id: 'pending', name: '', levers: pending }] })

/** Every kind but the annuity: it is bought with savings, and its income alone would be money from nowhere. */
const TRAY_INCOME_TYPES = INCOME_TYPES.filter((t) => t !== 'annuity')

export function TrayIncomeDrawer({
  open,
  editing,
  draft,
  pending,
  onClose,
  onSave,
  onDelete,
}: {
  readonly open: boolean
  readonly editing: WhatIfIncomeStreamV24 | undefined
  readonly draft: ScenarioDraft
  readonly pending: readonly WhatIfLeverV6[]
  readonly onClose: () => void
  readonly onSave: (stream: WhatIfIncomeStreamV24) => void
  readonly onDelete: (stream: WhatIfIncomeStreamV24) => void
}) {
  const [seed] = useState<IncomeFormState>(() => {
    const form = incomeFormFrom(editing, draft)
    // A plan of one person asks no share for the other one, so none is kept.
    return { ...form, type: editing?.type ?? 'pension', ...(draft.people.length === 1 ? { survivorPct: form.survivorPct ?? 0 } : {}) }
  })
  const edit = useDrawerEdit<IncomeFormState, OtherIncomeField>(seed, open)
  // An annuity a kept what-if already holds still opens as what it is.
  const types = editing?.type === 'annuity' ? INCOME_TYPES : TRAY_INCOME_TYPES
  return (
    <Drawer
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
      title={copy.trayIncomeTitle}
      closeLabel={copy.profileDrawerClose}
      cancelLabel={copy.trayCancel}
      saveLabel={copy.traySave}
      onSave={() => {
        // Nothing edited, nothing rebuilt: a rebuild would start an income already paying at today's age.
        if (editing === undefined || edit.isDirty()) {
          const at = draft.incomeStreams.length
          const built = buildOtherIncome(draft, 'new', seed, edit.read())
          if (!built.ok) {
            edit.setCheck({ fields: built.fields, elsewhere: [] })
            return false
          }
          const check = checkEdit(draft, built.draft, ownOtherIncomeField(at))
          if (refused(check)) {
            edit.setCheck(check)
            return false
          }
          onSave({ ...built.draft.incomeStreams[at]!, id: editing?.id ?? freshStableId(takenIds(draft, pending)) })
        }
        onClose()
        return true
      }}
      {...(editing !== undefined ? { deleteLabel: copy.trayLineDelete, onDelete: () => onDelete(editing) } : {})}
    >
      <div className="flex flex-col gap-6" data-tray-income="">
        {edit.check.elsewhere.map((words) => (
          <p key={words} role="alert" className="text-body text-stone-900">
            {words}
          </p>
        ))}
        <IncomeBoxes edit={edit} opened={draft} readOnly={false} types={types} typeHelp={<p className="text-label text-stone-600 wide:col-span-2">{copy.trayIncomeNoAnnuity}</p>} />
      </div>
    </Drawer>
  )
}

type AccountField = 'kind' | 'deposit' | 'match' | 'hsaEmployer' | 'mix'
interface AccountForm extends Pick<AccountFormState, 'name' | 'ownerIndex' | 'kind' | 'annualContribution' | 'employerMatchAnnual' | 'hsaEmployerAnnual' | 'depositPeriod'> {
  readonly legs: Legs
}

const KIND_ITEMS = ACCOUNT_KINDS.filter(takesDeposits).map((k) => ({ value: k, label: kindLabel(k) }))

/** The account a filled form means, or each box's refusal. `id`: the record's own, kept across an edit. */
export function buildTrayAccount(
  draft: ScenarioDraft,
  form: AccountForm,
  id: string,
  balancesYear: number,
): { readonly ok: true; readonly account: WhatIfAccountV24 } | { readonly ok: false; readonly fields: FieldErrors<AccountField> } {
  const fields: { -readonly [K in AccountField]?: string } = {}
  const mix = classifyLegs(form.legs)
  if (mix.kind !== 'valid') fields.mix = mix.kind === 'invalid' && mix.reason === 'range' ? copy.errClassifierNumber : copy.errAccountMixRequired
  // Every blank is named at once, so this is read off the boxes and not off the built account.
  const goesIn = (form.annualContribution ?? 0) + (isEmployerPlanKind(form.kind ?? 'brokerage') ? (form.employerMatchAnnual ?? 0) : 0) + (form.kind === 'hsa' ? (form.hsaEmployerAnnual ?? 0) : 0)
  if (!(goesIn > 0)) fields.deposit = copy.trayAccountDepositNeeded
  const blend: TickerClassification | undefined = mix.kind === 'valid' ? mix.blend : undefined
  const state: AccountFormState = { ...accountFormFrom(undefined), ...form, valueToday: 0, basis: 0, manualBlend: blend }
  const built = buildAccount(state, draft, undefined)
  if (!built.ok) {
    const b = built.block
    if (b.kind === 'missing') fields.kind = copy[b.error]
    else if (b.kind === 'ceiling') fields[b.messageKey === 'errAdditionsCeiling' ? 'match' : 'deposit'] = fieldErrorText({ messageKey: b.messageKey, params: b.params })
    return { ok: false, fields }
  }
  const a: EnteredAccount = built.account
  if (blend === undefined || Object.keys(fields).length > 0) return { ok: false, fields }
  const account: WhatIfAccountV24 = { ...a, id, valueToday: 0, manualBlend: blend }
  // The arm's own refusals, here where the box is: a second person's HSA, and one person's accounts over the limit together.
  const tried = applyBundle(draft, [{ kind: 'new-account', account }], balancesYear)
  if (!tried.ok) {
    const words = refusalWords(tried.refusal, draft.startCalendarYear)
    return { ok: false, fields: tried.refusal.kind === 'deposits-over-limit' ? { deposit: words } : { kind: words } }
  }
  return { ok: true, account }
}

export function TrayAccountDrawer({
  open,
  editing,
  draft,
  balancesYear,
  pending,
  onClose,
  onSave,
  onDelete,
}: {
  readonly open: boolean
  readonly editing: WhatIfAccountV24 | undefined
  readonly draft: ScenarioDraft
  readonly balancesYear: number
  readonly pending: readonly WhatIfLeverV6[]
  readonly onClose: () => void
  readonly onSave: (account: WhatIfAccountV24) => void
  readonly onDelete: (account: WhatIfAccountV24) => void
}) {
  const working = ([0, 1] as const).filter((i) => draft.people[i]?.workStatus === 'working')
  const [seed] = useState<AccountForm>(() => {
    const f = accountFormFrom(editing)
    return {
      name: f.name,
      ownerIndex: editing === undefined ? (working[0] ?? 0) : f.ownerIndex,
      kind: f.kind,
      annualContribution: f.annualContribution,
      employerMatchAnnual: f.employerMatchAnnual,
      hsaEmployerAnnual: f.hsaEmployerAnnual,
      depositPeriod: f.depositPeriod,
      legs: legsOf(f.manualBlend),
    }
  })
  const edit = useDrawerEdit<AccountForm, AccountField>(seed, open)
  const { form, check, set, patch } = edit
  const err = (k: AccountField) => (check.fields[k] !== undefined ? { error: check.fields[k] } : {})
  const byMonth = form.depositPeriod === 'month'
  const box = (key: 'annualContribution' | 'employerMatchAnnual' | 'hsaEmployerAnnual', field: AccountField, label: string) => (
    <MoneyInput
      label={label}
      description={periodWords(form[key], form.depositPeriod)}
      value={form[key] === undefined ? undefined : shownIn(form[key], form.depositPeriod)}
      invalidMessage={copy.profileInvalidMoney}
      {...err(field)}
      onCommit={(v) => set(field, { [key]: v === undefined ? undefined : annualOf(v, edit.read().depositPeriod) })}
    />
  )
  return (
    <Drawer
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
      title={copy.trayAccountTitle}
      closeLabel={copy.profileDrawerClose}
      cancelLabel={copy.trayCancel}
      saveLabel={copy.traySave}
      onSave={() => {
        const built = buildTrayAccount(draft, edit.read(), editing?.id ?? freshStableId(takenIds(draft, pending)), balancesYear)
        if (!built.ok) {
          edit.setCheck({ fields: built.fields, elsewhere: [] })
          return false
        }
        onSave(built.account)
        onClose()
        return true
      }}
      {...(editing !== undefined ? { deleteLabel: copy.trayLineDelete, onDelete: () => onDelete(editing) } : {})}
    >
      <div className="flex flex-col gap-6" data-tray-account="">
        <p className="text-body text-stone-900">{copy.trayAccountOpens}</p>
        <DrawerFields>
          {working.length > 1 ? (
            <Select<'0' | '1'>
              label={copy.profileOwnerLabel}
              items={working.map((i) => ({ value: String(i) as '0' | '1', label: tablePerson(draft, i, 0, 0).label }))}
              value={String(form.ownerIndex) as '0' | '1'}
              onValueChange={(v) => patch({ ownerIndex: Number(v) as 0 | 1 })}
            />
          ) : null}
          <Select<AccountKind> label={copy.profileKindLabel} items={KIND_ITEMS} value={form.kind ?? null} placeholder={copy.profileChoose} {...err('kind')} onValueChange={(kind) => set('kind', { kind })} />
          <TextInput label={copy.accountNameLabel} value={form.name} maxLength={80} className="wide:col-span-2" onCommit={(name) => patch({ name })} />
          <div className="wide:col-span-2">
            <PeriodChoice
              name="tray-account-period"
              value={form.depositPeriod}
              readOnly={false}
              onPeriod={(to) => {
                const now = edit.read()
                if (to === now.depositPeriod) return
                const again = (v: number | undefined) => rereadOrBlank(v, now.depositPeriod, to)
                set('deposit', { depositPeriod: to, annualContribution: again(now.annualContribution), employerMatchAnnual: again(now.employerMatchAnnual), hsaEmployerAnnual: again(now.hsaEmployerAnnual) })
              }}
            />
          </div>
          {box('annualContribution', 'deposit', byMonth ? copy.accountContributionLabelMonth : copy.accountContributionLabel)}
          {form.kind !== undefined && asksDepositDeducted(form.kind) ? <p className="text-label text-stone-600 wide:col-span-2">{copy.depositDeductedWhatIf}</p> : null}
          {form.kind !== undefined && isEmployerPlanKind(form.kind) ? box('employerMatchAnnual', 'match', byMonth ? copy.accountMatchLabelMonth : copy.accountMatchLabel) : null}
          {form.kind === 'hsa' ? box('hsaEmployerAnnual', 'hsaEmployer', byMonth ? copy.accountHsaEmployerLabelMonth : copy.accountHsaEmployerLabel) : null}
          <LegsFields legs={form.legs} onLegs={(legs) => set('mix', { legs })} onEdit={() => set('mix', {})} readOnly={false} legend={copy.classifierLegend} help={copy.trayAccountMixNote} {...err('mix')} />
        </DrawerFields>
      </div>
    </Drawer>
  )
}

/** The new-loan form as it opens: a loan not yet taken, its first payment next month. One held from before a loan could start
 *  later opens on the month it holds, and gains the start only when a Save changes it. */
export function trayLoanFormFrom(stored: LoanRecord | undefined, now: LoanMonth, forOne = false): LoanForm {
  const start = stored === undefined ? nextMonth(now) : { year: stored.balanceYear, month: stored.balanceMonth }
  // A plan of one person asks no owner, so the loan is theirs.
  return { ...loanFormFrom(stored), ...(forOne ? { owner: 'first' as const } : {}), later: true, startMonth: start.month, startYear: start.year }
}

/** The loan a filled form means, or each box's refusal: Profile's own rule (`buildLoan`). `stored`: the loan as this
 *  what-if holds it. */
export function buildTrayLoan(
  draft: ScenarioDraft,
  stored: LoanRecord | undefined,
  id: string,
  seed: LoanForm,
  form: LoanForm,
  now: LoanMonth,
): { readonly ok: true; readonly loan: LoanRecord } | { readonly ok: false; readonly fields: FieldErrors<LoanField> } {
  if (stored !== undefined && canonicalIdentityToken(form) === canonicalIdentityToken(seed)) return { ok: true, loan: stored }
  const built = buildLoan(draft, stored, id, seed, form, now)
  return built.ok ? { ok: true, loan: storedLoan(built.draft, id)! } : built
}

export function TrayLoanDrawer({
  open,
  editing,
  draft,
  pending,
  balancesYear,
  onClose,
  onSave,
  onDelete,
}: {
  readonly open: boolean
  readonly editing: LoanRecord | undefined
  readonly draft: ScenarioDraft
  readonly pending: readonly WhatIfLeverV6[]
  readonly balancesYear: number
  readonly onClose: () => void
  readonly onSave: (loan: LoanRecord) => void
  readonly onDelete: (loan: LoanRecord) => void
}) {
  // This month, read once at open.
  const [now] = useState(() => wallMonth())
  const [seed] = useState<LoanForm>(() => trayLoanFormFrom(editing, now, draft.people.length === 1))
  const [id] = useState(() => editing?.id ?? freshStableId(takenIds(draft, pending)))
  const edit = useDrawerEdit<LoanForm, LoanField>(seed, open)
  // Read beside this what-if's own home sales: one it moves or leaves out pays another year's loan, or none.
  const readBacks = loanReadBacks({ ...draft, oneTimeInflows: oneTimeInflowsUnder(draft, pending, balancesYear), loans: loansUnder(draft, pending, balancesYear) ?? [] }, loanCandidate(edit.form, editing, id, now, draft.startCalendarYear), editing, now)
  return (
    <Drawer
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
      title={copy.trayLoanTitle}
      closeLabel={copy.profileDrawerClose}
      cancelLabel={copy.trayCancel}
      saveLabel={copy.traySave}
      onSave={() => {
        const built = buildTrayLoan(draft, editing, id, seed, edit.read(), now)
        if (!built.ok) {
          edit.setCheck({ fields: built.fields, elsewhere: [] })
          return false
        }
        onSave(built.loan)
        onClose()
        return true
      }}
      {...(editing !== undefined ? { deleteLabel: copy.trayLineDelete, onDelete: () => onDelete(editing) } : {})}
    >
      <div className="flex flex-col gap-6" data-tray-loan="">
        <p className="text-body text-stone-900">{copy.trayLoanSpent}</p>
        {/* A loan held from before a loan could start later is still charged from January. */}
        {editing !== undefined && editing.startsThen !== true ? <p className="text-body text-stone-900">{slots.trayLoanWholeYear(draft.startCalendarYear)}</p> : null}
        <LoanBoxes edit={edit} opened={draft} readOnly={false} />
        {readBacks.map((line) => (
          <p key={line} className="text-body text-stone-900 tabular-nums" data-loan-readback="">
            {line}
          </p>
        ))}
        <p className="border-l-2 border-stone-900 pl-3 text-body text-stone-900" data-loan-leave-out="">
          {copy.trayLoanLeaveOut}
        </p>
        <div className="flex flex-col gap-2 text-label text-stone-600">
          <p>{copy.loanVariableRate}</p>
          <p>{copy.loanFixedDollars}</p>
        </div>
      </div>
    </Drawer>
  )
}

/** The purchase a filled form means, or each box's refusal: Profile's own rule (`buildPurchase`), from the plan's first year
 *  on. `stored`: the purchase as this what-if holds it. */
export function buildTrayPurchase(
  draft: ScenarioDraft,
  stored: PurchaseRecord | undefined,
  id: string,
  seed: PurchaseForm,
  form: PurchaseForm,
): { readonly ok: true; readonly purchase: PurchaseRecord } | { readonly ok: false; readonly fields: FieldErrors<PurchaseField> } {
  const built = buildPurchase(draft, stored, id, seed, form, { fromPlanStart: true })
  return built.ok ? { ok: true, purchase: storedPurchase(built.draft, id)! } : built
}

export function TrayPurchaseDrawer({
  open,
  editing,
  draft,
  pending,
  onClose,
  onSave,
  onDelete,
}: {
  readonly open: boolean
  readonly editing: PurchaseRecord | undefined
  readonly draft: ScenarioDraft
  readonly pending: readonly WhatIfLeverV6[]
  readonly onClose: () => void
  readonly onSave: (purchase: PurchaseRecord) => void
  readonly onDelete: (purchase: PurchaseRecord) => void
}) {
  const [seed] = useState<PurchaseForm>(() => purchaseFormFrom(editing))
  const [id] = useState(() => editing?.id ?? freshStableId(takenIds(draft, pending)))
  const edit = useDrawerEdit<PurchaseForm, PurchaseField>(seed, open)
  const twin = purchaseTwinWords(draft, { id, name: edit.form.name })
  // A year refused at Save says the range under its box, once.
  const readBacks = edit.check.fields.year !== undefined ? [] : purchaseReadBacks(draft, purchaseCandidate(edit.form, id), { fromPlanStart: true })
  return (
    <Drawer
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
      title={copy.trayPurchaseTitle}
      closeLabel={copy.profileDrawerClose}
      cancelLabel={copy.trayCancel}
      saveLabel={copy.traySave}
      onSave={() => {
        const built = buildTrayPurchase(draft, editing, id, seed, edit.read())
        if (!built.ok) {
          edit.setCheck({ fields: built.fields, elsewhere: [] })
          return false
        }
        onSave(built.purchase)
        onClose()
        return true
      }}
      {...(editing !== undefined ? { deleteLabel: copy.trayLineDelete, onDelete: () => onDelete(editing) } : {})}
    >
      <div className="flex flex-col gap-6" data-tray-purchase="">
        <p className="text-body text-stone-900">{copy.trayPurchaseBorrow}</p>
        <PurchaseBoxes edit={edit} readOnly={false} fromPlanStart />
        {twin !== null ? (
          <p role="status" className="text-body text-stone-900 tabular-nums" data-purchase-twin="">
            {twin}
          </p>
        ) : null}
        {readBacks.map((line) => (
          <p key={line} className="text-body text-stone-900 tabular-nums" data-purchase-readback="">
            {line}
          </p>
        ))}
        <p className="border-l-2 border-stone-900 pl-3 text-body text-stone-900">{copy.trayPurchaseNoDoubleCount}</p>
        <p className="text-label text-stone-600">
          {copy.purchaseCash} {draft.people.length === 1 ? copy.purchaseKeptOne : copy.purchaseKept}
        </p>
      </div>
    </Drawer>
  )
}
