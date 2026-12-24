/**
 * Set withdrawals: a yearly figure the household takes from one kind of account, in the years it chooses. This file holds the
 * wiring check and one year's pre-tax arithmetic; `sequencing.allocateYearDraw` holds what the year spends first, and the
 * year loop (`taxOverlay.ts`) is the one caller of each.
 *
 * PRE-TAX MONEY: a person's year is the larger of their required withdrawal (what a gift from an IRA has not met) and their
 * figure, never more than they hold. All of it is taxed, and what the year does not need moves to Taxable, as a required
 * withdrawal does. TAXABLE and ROTH: at most what the year needs, since more would only move money.
 */
import type { SetWithdrawalParams } from '@shared/model'

/** The first whole age whose every withdrawal is past 59½: before it the law adds a 10% tax B9 does not charge. */
export const SET_WITHDRAWAL_AGE = 60

/** Why a run's set withdrawals cannot be read, or null. One check for `validateParams` and the overlay's own backstop. */
export function setWithdrawalsRefusal(
  set: SetWithdrawalParams,
  plan: { readonly years: number; readonly taxOn: boolean; readonly pretaxByPerson: boolean; readonly ageAt: (person: number, t: number) => number; readonly people: number },
): string | null {
  if (!plan.taxOn) return 'setWithdrawals need tax on'
  if (!plan.pretaxByPerson) return 'setWithdrawals need the per-person pre-tax split'
  if (!Array.isArray(set.pretaxByPerson) || set.pretaxByPerson.length !== plan.people) return 'setWithdrawals must hold one pre-tax track a person'
  let any = false
  for (const track of [set.taxable, set.roth, ...set.pretaxByPerson]) {
    if (!Array.isArray(track) || track.length < plan.years) return 'setWithdrawals must hold one figure a year of the horizon'
    for (const v of track as readonly unknown[]) {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return 'setWithdrawals must hold finite figures of at least 0'
      if (v > 0) any = true
    }
  }
  for (let i = 0; i < plan.people; i++) {
    const track: readonly number[] = set.pretaxByPerson[i]!
    if (track.some((v, t) => v > 0 && plan.ageAt(i, t) < SET_WITHDRAWAL_AGE)) return `setWithdrawals take pre-tax money before a person turns ${SET_WITHDRAWAL_AGE}`
  }
  return any ? null : 'setWithdrawals must be absent when every figure is 0 (one OFF shape)'
}

/** What one person's pre-tax money pays out this year: the larger of what is still required and their figure, which is held to
 *  the balance. The required part is never cut here (a market drop can leave less than it: the ledger's own cap). */
export const forcedPretax = (required: number, figure: number, held: number): number => Math.max(required, Math.min(figure, held))
