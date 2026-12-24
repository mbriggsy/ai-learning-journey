/**
 * Set withdrawals, the intake half: the saved list (`CurrentScenario.setWithdrawals`) to the engine's input
 * (`OverlayParams.setWithdrawals`), and the one answer to "in which years does B9 take this one?" that the tray, the what-if,
 * Settings and Cash Flows share.
 *
 * NEVER BEFORE 60. B9 does not charge the law's 10% tax on money taken from a retirement account before 59½, so a set withdrawal
 * there would show too well. The tray and the what-if refuse a new one by name. One already in the plan can land there after a
 * birth year or a Roth account changes: its early years are left out of the run, and every screen that lists it says so.
 */
import type { SetWithdrawal, SetWithdrawalParams, SetWithdrawalPot } from '@shared/model'
import { SET_WITHDRAWAL_AGE } from '@engine/setWithdrawals'
import type { ScenarioDraft } from '@store/memoryModel'
import { KIND_TO_BUCKET } from './intakeMap'

type Plan = Pick<ScenarioDraft, 'people' | 'enteredAccounts' | 'startCalendarYear' | 'rothConversion'>
type Source = { readonly pot: SetWithdrawalPot; readonly personIndex?: number | undefined }

/** Whose 60th year a withdrawal waits for: the person whose pre-tax money it is, or everyone who has a Roth account (both of
 *  them where none is entered) and, on a plan that converts, everyone whose pre-tax money can move into one. No one, for Taxable. */
function waitsFor(d: Plan, w: Source): readonly number[] {
  if (w.pot === 'taxable') return []
  if (w.pot === 'pretax') return [w.personIndex!]
  const counts = (a: ScenarioDraft['enteredAccounts'][number]): boolean => KIND_TO_BUCKET[a.kind] === 'roth' || (d.rothConversion !== undefined && KIND_TO_BUCKET[a.kind] === 'pretax')
  const owners = d.people.flatMap((_, i) => (d.enteredAccounts.some((a) => a.ownerIndex === i && counts(a)) ? [i] : []))
  return owners.length > 0 ? owners : d.people.map((_, i) => i)
}

/** The first calendar year a set withdrawal can come from these accounts, and who it waits for: `null` where nothing holds it
 *  (every one of them is 60 in the plan's first year, or it is Taxable). An age not known yet waits for nothing: no run is
 *  built without it. */
export function setWithdrawalOpens(d: Plan, w: Source): { readonly year: number; readonly personIndex: number } | null {
  let latest: { readonly year: number; readonly personIndex: number } | null = null
  for (const personIndex of waitsFor(d, w)) {
    const age = d.people[personIndex]?.currentAge
    if (age === undefined || age >= SET_WITHDRAWAL_AGE) continue
    const year = d.startCalendarYear + SET_WITHDRAWAL_AGE - age
    if (latest === null || year > latest.year) latest = { year, personIndex }
  }
  return latest
}

export const lastYearOf = (w: Pick<SetWithdrawal, 'firstYear' | 'years'>): number => w.firstYear + w.years - 1

/** Its years from the plan's first year on that B9 leaves out, and who they wait for: the years before {@link setWithdrawalOpens}. */
export function setWithdrawalLeftOut(d: Plan, w: SetWithdrawal): { readonly years: readonly number[]; readonly personIndex: number } | null {
  const opens = setWithdrawalOpens(d, w)
  if (opens === null) return null
  const years: number[] = []
  for (let y = Math.max(w.firstYear, d.startCalendarYear); y <= Math.min(lastYearOf(w), opens.year - 1); y++) years.push(y)
  return years.length === 0 ? null : { years, personIndex: opens.personIndex }
}

/** Why B9 can take a withdrawal in no year of the plan, or null. `lastPlanYear` is undefined while an age is not known. */
export function setWithdrawalNever(d: Plan, w: SetWithdrawal, lastPlanYear: number | undefined): 'ended' | 'after-plan' | 'under-60' | null {
  if (lastYearOf(w) < d.startCalendarYear) return 'ended'
  if (lastPlanYear !== undefined && w.firstYear > lastPlanYear) return 'after-plan'
  const opens = setWithdrawalOpens(d, w)
  return opens !== null && lastYearOf(w) < opens.year ? 'under-60' : null
}

/** The engine's key, PRESENCE-KEYED: undefined where no figure falls in a year the run can take it, so such a plan builds the
 *  run of a plan with none. */
export function setWithdrawalsParams(d: Plan & Pick<ScenarioDraft, 'setWithdrawals'>, horizonYears: number): SetWithdrawalParams | undefined {
  const track = (): number[] => new Array<number>(horizonYears).fill(0)
  const pretaxByPerson = d.people.map(track)
  const roth = track()
  const taxable = track()
  let any = false
  for (const w of d.setWithdrawals ?? []) {
    const into = w.pot === 'pretax' ? pretaxByPerson[w.personIndex]! : w.pot === 'roth' ? roth : taxable
    const from = Math.max(w.firstYear, setWithdrawalOpens(d, w)?.year ?? d.startCalendarYear, d.startCalendarYear)
    for (let y = from; y <= Math.min(lastYearOf(w), d.startCalendarYear + horizonYears - 1); y++) {
      into[y - d.startCalendarYear]! += w.amountReal
      any = true
    }
  }
  return any ? { pretaxByPerson, taxable, roth } : undefined
}

/** The first year two of a list share from one kind of account and one person, or null: B9 would not know which figure to use. */
export function sharedSetYear(list: readonly SetWithdrawal[]): number | null {
  for (const [i, a] of list.entries())
    for (const b of list.slice(i + 1))
      if (a.pot === b.pot && a.personIndex === b.personIndex && a.firstYear <= lastYearOf(b) && b.firstYear <= lastYearOf(a)) return Math.max(a.firstYear, b.firstYear)
  return null
}

export const sameSetWithdrawal = (a: SetWithdrawal, b: SetWithdrawal): boolean =>
  a.pot === b.pot && a.personIndex === b.personIndex && a.amountReal === b.amountReal && a.firstYear === b.firstYear && a.years === b.years
/** Two lists that ask for the same withdrawals, whatever their order. */
export const sameSetWithdrawals = (a: readonly SetWithdrawal[], b: readonly SetWithdrawal[]): boolean =>
  a.length === b.length && a.every((w) => b.some((x) => sameSetWithdrawal(w, x)))

/** The list: set it, or strip the KEY when empty (never `[]`). */
export function withSetWithdrawals(d: ScenarioDraft, list: readonly SetWithdrawal[]): ScenarioDraft {
  if (list.length > 0) return { ...d, setWithdrawals: list }
  const { setWithdrawals: _list, ...rest } = d
  return rest
}
