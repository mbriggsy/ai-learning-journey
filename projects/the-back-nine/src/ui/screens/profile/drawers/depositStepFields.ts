/**
 * src/ui/screens/profile/drawers/depositStepFields.ts: the pure half of an account's dated deposit changes (schema version 45,
 * lane savesteps), "from 2030, $X a year", under the account drawer's deposit boxes. A row holds the whole figures from its
 * year, never an amount added to the ones before.
 *
 * THE EMPLOYER'S FIGURE IS NEVER CARRIED ONTO A LOWER DEPOSIT: a match on a deposit no longer made is money that isn't there.
 * Until he types in a row's employer box, it shows the figure before the change where the deposit is no lower, and nothing where
 * it is, and a blank one is refused while the employer pays before it ({@link stepEmployerOf}, {@link depositStepErrors}).
 */
import { depositsInYear } from '@shared/depositSteps'
import type { AccountKind, DepositStep, EnteredAccount, SpendEntryPeriod } from '@shared/model'
import { rereadIn } from '@intake/entryPeriod'
import { oneTimeYearRange } from '@intake/intakeMap'
import { depositLimitIn, isEmployerPlanKind, takesDeposits } from '@intake/sanity'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'

/** One change as typed, its dollars the year's. `key` names the row on screen only, never saved. */
export interface DepositStepRow {
  readonly key: string
  readonly fromYear: number | undefined
  readonly annualContribution: number | undefined
  /** What he typed for the employer, or a saved change's own; read only once `employerTyped`. */
  readonly employer: number | undefined
  readonly employerTyped: boolean
}

type EmployerField = 'employerMatchAnnual' | 'hsaEmployerAnnual'
/** The employer figure an account of this kind carries, if any. */
export const employerFieldOf = (kind: AccountKind | undefined): EmployerField | null =>
  kind === undefined ? null : isEmployerPlanKind(kind) ? 'employerMatchAnnual' : kind === 'hsa' ? 'hsaEmployerAnnual' : null

/** The part of the drawer's form the changes are read with: today's figures are the ones before the first. */
export interface DepositStepForm {
  readonly kind: AccountKind | undefined
  readonly annualContribution: number | undefined
  readonly employerMatchAnnual: number | undefined
  readonly hsaEmployerAnnual: number | undefined
  readonly steps: readonly DepositStepRow[]
}

export function depositStepRows(a: EnteredAccount | undefined): readonly DepositStepRow[] {
  const field = employerFieldOf(a?.kind)
  return (a?.depositSteps ?? []).map((s, i) => {
    const before = field === null ? undefined : depositsInYear(a!, s.fromYear - 1)[field]
    const employer = field === null ? undefined : s[field]
    // Saved with none where the employer paid before it: the box says 0, as he answered.
    return { key: String(i), fromYear: s.fromYear, annualContribution: s.annualContribution, employer: employer ?? ((before ?? 0) > 0 ? 0 : undefined), employerTyped: true }
  })
}

export const newDepositStep = (rows: readonly DepositStepRow[]): DepositStepRow => ({
  key: String(rows.reduce((m, r) => Math.max(m, Number(r.key) + 1), 0)),
  fromYear: undefined,
  annualContribution: undefined,
  employer: undefined,
  employerTyped: false,
})

/** What went in just before a row's year: the latest change before it, else today's figures. A row with no year yet follows the
 *  latest change that has one. */
function beforeStep(form: DepositStepForm, row: DepositStepRow): { readonly own: number; readonly employer: number } {
  const earlier = form.steps.filter((r) => r.key !== row.key && r.fromYear !== undefined && (row.fromYear === undefined || r.fromYear < row.fromYear))
  const last = earlier.reduce<DepositStepRow | undefined>((m, r) => (m === undefined || r.fromYear! > m.fromYear! ? r : m), undefined)
  if (last !== undefined) return { own: last.annualContribution ?? 0, employer: stepEmployerOf(form, last) ?? 0 }
  const field = employerFieldOf(form.kind)
  return { own: form.annualContribution ?? 0, employer: field === null ? 0 : (form[field] ?? 0) }
}

/** The employer's figure in a row: his own once he types one, else the figure before the change, on a deposit no lower. */
export function stepEmployerOf(form: DepositStepForm, row: DepositStepRow): number | undefined {
  if (employerFieldOf(form.kind) === null) return undefined
  if (row.employerTyped) return row.employer
  const before = beforeStep(form, row)
  return row.annualContribution !== undefined && row.annualContribution >= before.own && before.employer > 0 ? before.employer : undefined
}

const blankRow = (r: DepositStepRow): boolean => r.fromYear === undefined && r.annualContribution === undefined && r.employer === undefined

export interface DepositStepErrors {
  readonly year?: string
  readonly own?: string
  readonly employer?: string
}

/** What keeps the changes from being saved, by row. A row left wholly blank is no change, and is not saved. */
export function depositStepErrors(d: ScenarioDraft, form: DepositStepForm): Readonly<Record<string, DepositStepErrors>> {
  const { first, last } = oneTimeYearRange(d)
  const out: Record<string, DepositStepErrors> = {}
  const taken = new Set<number>()
  for (const r of form.steps) {
    if (blankRow(r)) continue
    const y = r.fromYear
    const year =
      y === undefined
        ? copy.errDepositStepYear
        : !Number.isInteger(y) || y <= first || (last !== undefined && y > last)
          ? slots.errPurchaseYearRange(first + 1, last)
          : taken.has(y)
            ? copy.errDepositStepSameYear
            : undefined
    if (y !== undefined) taken.add(y)
    const own = r.annualContribution === undefined ? copy.errDepositStepAmount : undefined
    const employer = own === undefined && beforeStep(form, r).employer > 0 && stepEmployerOf(form, r) === undefined ? copy.errDepositStepEmployer : undefined
    if (year !== undefined || own !== undefined || employer !== undefined) {
      out[r.key] = { ...(year !== undefined ? { year } : {}), ...(own !== undefined ? { own } : {}), ...(employer !== undefined ? { employer } : {}) }
    }
  }
  return out
}

/** The changes as the account saves them, in order of year. Read only where {@link depositStepErrors} finds nothing. */
export function depositStepsOf(form: DepositStepForm): readonly DepositStep[] | undefined {
  const field = employerFieldOf(form.kind)
  const steps = form.steps
    .filter((r) => !blankRow(r))
    .map((r): DepositStep => {
      const employer = stepEmployerOf(form, r)
      return { fromYear: r.fromYear!, annualContribution: r.annualContribution!, ...(field !== null && employer !== undefined ? { [field]: employer } : {}) }
    })
    .sort((a, b) => a.fromYear - b.fromYear)
  return steps.length === 0 ? undefined : steps
}

/** The first refusal's own words, or null: what Save says on the field. */
export function depositStepRefusal(d: ScenarioDraft, form: DepositStepForm): string | null {
  if (form.kind === undefined || !takesDeposits(form.kind)) return null
  const e = Object.values(depositStepErrors(d, form))[0]
  return e === undefined ? null : (e.year ?? e.own ?? e.employer ?? null)
}

/** The legal limit on a row's deposits in its own year, in today's dollars: a later year's differs from the one the drawer prints
 *  for the first year, so he sees it before he types. Null with no year to read yet, no limit, or an unknown age. */
export function stepLimit(d: ScenarioDraft, ownerIndex: number, kind: AccountKind | undefined, row: DepositStepRow): { readonly year: number; readonly limit: number } | null {
  const { first, last } = oneTimeYearRange(d)
  const y = row.fromYear
  if (kind === undefined || y === undefined || !Number.isInteger(y) || y <= first || last === undefined || y > last) return null
  const limit = depositLimitIn(d, { kind, ownerIndex }, y)
  return limit === null ? null : { year: y, limit }
}

/** Whether some change puts in less of the household's own money than went in before it. */
export const someStepLowers = (form: DepositStepForm): boolean =>
  form.steps.some((r) => r.fromYear !== undefined && r.annualContribution !== undefined && r.annualContribution < beforeStep(form, r).own)

/** The rows read by the other period, as the boxes above them are: the digits stay, and what they mean moves. */
export const depositStepsReread = (rows: readonly DepositStepRow[], from: SpendEntryPeriod, to: SpendEntryPeriod): readonly DepositStepRow[] => {
  const reread = (v: number | undefined) => (v === undefined ? undefined : rereadIn(v, from, to))
  return rows.map((r) => ({ ...r, annualContribution: reread(r.annualContribution), employer: reread(r.employer) }))
}
