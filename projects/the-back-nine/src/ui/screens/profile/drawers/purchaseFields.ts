/**
 * src/ui/screens/profile/drawers/purchaseFields.ts: the pure half of a purchase's drawer on Goals (the spending-by-year
 * build), and the words its card and its Blueprint tile share. A purchase is named by its stable id everywhere, never by
 * its place in the list (insight 201). Deleting the last one takes the key with it: the field is absent, never empty.
 */
import { oneTimeYearRange } from '@intake/intakeMap'
import { formatMoney, formatPercent } from '@intake/moneyFormat'
import { ratedLineFactor } from '@intake/priceFrame'
import { priceFrameOf } from '@intake/ownRates'
import { purchaseYears, withPurchases } from '@intake/purchases'
import { canonicalIdentityToken, type PurchaseRecord } from '@shared/model'
import { EVERY_YEARS_MAX, growthRateInRange, purchaseEveryYearsInRange } from '@shared/spendingBounds'
import type { ScenarioDraft } from '@store/memoryModel'
import type { LineChange } from '@intake/budgetForm'
import { copy, slots } from '../../../copy'
import type { FieldErrors } from './drawerSave'

export type PurchaseField = 'name' | 'amount' | 'year' | 'everyYears' | 'throughYear' | 'growthRate'

/** The drawer's buffered fields, each blank until typed. */
export interface PurchaseForm {
  readonly name: string | undefined
  readonly amount: number | undefined
  readonly year: number | undefined
  readonly everyYears: number | undefined
  readonly throughYear: number | undefined
  readonly change: LineChange
  /** The percent box, kept while another answer is chosen, so going back never asks for it again. */
  readonly rate: number | undefined
}

export const storedPurchase = (d: ScenarioDraft, id: string): PurchaseRecord | undefined => (d.purchases ?? []).find((p) => p.id === id)

export function purchaseFormFrom(stored: PurchaseRecord | undefined): PurchaseForm {
  const g = stored?.growthRate
  return {
    name: stored?.name,
    amount: stored?.amount,
    year: stored?.year,
    everyYears: stored?.everyYears,
    throughYear: stored?.throughYear,
    change: g === undefined ? 'prices' : g === 0 ? 'same' : 'rate',
    rate: g === undefined || g === 0 ? undefined : g,
  }
}

const positive = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v) && v > 0

/** The purchase the fields describe, for the read-backs: null until each figure it needs is one the run takes. */
export function purchaseCandidate(form: PurchaseForm, id: string): PurchaseRecord | null {
  if (!positive(form.amount) || form.year === undefined || !Number.isInteger(form.year)) return null
  if (form.everyYears !== undefined && !purchaseEveryYearsInRange(form.everyYears)) return null
  const through = form.everyYears === undefined ? undefined : form.throughYear
  if (through !== undefined && (!Number.isInteger(through) || through < form.year)) return null
  if (form.change === 'rate' && !(positive(form.rate) && growthRateInRange(form.rate))) return null
  return {
    id,
    name: form.name?.trim() ?? '',
    year: form.year,
    amount: form.amount,
    ...(form.everyYears !== undefined ? { everyYears: form.everyYears } : {}),
    ...(through !== undefined ? { throughYear: through } : {}),
    ...(form.change === 'prices' ? {} : { growthRate: form.change === 'same' ? 0 : form.rate! }),
  }
}

/** The calendar years the plan charges this purchase, or an empty list. An unknown age leaves the plan's last year open, so
 *  the walk reads a century on. */
function chargedYears(d: ScenarioDraft, p: PurchaseRecord): readonly number[] {
  const { first, last } = oneTimeYearRange(d)
  return purchaseYears(p, first, last ?? first + 100)
}

/** Why the plan never charges this purchase, or null where it does. */
export function purchaseNotCharged(d: ScenarioDraft, p: PurchaseRecord): string | null {
  if (chargedYears(d, p).length > 0) return null
  const { first, last } = oneTimeYearRange(d)
  return p.year < first || last === undefined ? slots.purchaseBeforePlan(first) : slots.purchaseAfterPlan(last)
}

/** What it costs and when, in one line: the card's value and the Blueprint tile's. A repeat counts from its first payment the
 *  plan still charges: a plan moved to a later year has some behind it. With none left, it says the years he entered. */
export function purchaseWords(p: PurchaseRecord, buildYear: number): string {
  const amount = formatMoney(Math.round(p.amount))
  const n = p.everyYears
  let value: string
  let once = false
  const from = n === undefined || p.year >= buildYear ? p.year : p.year + Math.ceil((buildYear - p.year) / n) * n
  const first = p.throughYear !== undefined && from > p.throughYear ? p.year : from
  if (n === undefined) {
    value = slots.bpLineOnceIn(amount, p.year)
    once = true
  } else if (p.throughYear === undefined) value = n === 1 ? slots.bpLineFrom(amount, first) : slots.bpLineEveryFrom(amount, n, first)
  else {
    const times = Math.floor((p.throughYear - first) / n) + 1
    once = times === 1
    value = once
      ? slots.bpLineOnceIn(amount, first)
      : n === 1
        ? slots.bpLineSpan(amount, times, p.throughYear)
        : slots.bpLineEveryTimes(amount, n, times, first + (times - 1) * n)
  }
  // One with nothing left to pay (the plan has moved past it) names no price path: its price in the new first year says nothing.
  if (p.growthRate === undefined || purchaseYears(p, buildYear, buildYear + 150).length === 0) return value
  if (p.growthRate !== 0) return slots.bpLineRising(value, buildYear, formatPercent(p.growthRate))
  return once ? slots.bpLineSameDollarsOnce(value) : slots.bpLineSameDollars(value, n !== 1)
}

/** Under the fields: the years a repeat is charged, what an own yearly change makes it cost, and why it is never charged.
 *  `fromPlanStart` (a what-if's purchase): a first year outside the plan's is refused at Save and by the run, for a repeat
 *  too, so it reads back the years it may be in, never that it costs nothing. */
export function purchaseReadBacks(d: ScenarioDraft, candidate: PurchaseRecord | null, { fromPlanStart = false }: { readonly fromPlanStart?: boolean } = {}): readonly string[] {
  if (candidate === null) return []
  const { first, last } = oneTimeYearRange(d)
  if (fromPlanStart && (candidate.year < first || (last !== undefined && candidate.year > last))) return [slots.errPurchaseYearRange(first, last)]
  const never = purchaseNotCharged(d, candidate)
  if (never !== null) return [never]
  const years = chargedYears(d, candidate)
  const g = candidate.growthRate
  const at = years[0]!
  const lines: string[] = []
  if (candidate.everyYears !== undefined) lines.push(slots.budgetRepeatYears(years.slice(0, 4), years.length > 4, true))
  if (g !== undefined) {
    const factor = ratedLineFactor(g, d.startCalendarYear, at - d.startCalendarYear, priceFrameOf(d))
    // The pace against prices is the rate's own, read ten years on as a budget line's is: in the first year they tie.
    const later = ratedLineFactor(g, d.startCalendarYear, 10, priceFrameOf(d))
    const pace = Math.abs(later - 1) <= 0.01 ? 'same' : later < 1 ? 'slower' : 'faster'
    lines.push(slots.purchaseRateReadBack(pace, at, formatMoney(Math.round(candidate.amount * factor))))
  }
  return lines
}

/** Where the plan holds another purchase by this name (spaces at its ends and capitals aside), the words that say a what-if
 *  adds a second one: its run charges both, and its form and its row say so. Null with none. The purchase itself, once Apply
 *  has written it into the plan, is no other one: the arm refuses it by its id. Its cost and years alone, with no yearly
 *  change, so the sentence stays short. */
export function purchaseTwinWords(d: ScenarioDraft, p: { readonly id: string; readonly name: string | undefined }): string | null {
  const as = (n: string) => n.trim().toLowerCase()
  const typed = as(p.name ?? '')
  const twin = typed === '' ? undefined : (d.purchases ?? []).find((x) => x.id !== p.id && as(x.name) === typed)
  if (twin === undefined) return null
  const { growthRate: _own, ...costAndYears } = twin
  return slots.trayPurchaseTwin(twin.name.trim(), purchaseWords(costAndYears, d.startCalendarYear))
}

export const deletePurchase = (d: ScenarioDraft, id: string): ScenarioDraft => withPurchases(d, (d.purchases ?? []).filter((p) => p.id !== id))

/** Save: the edited purchase in the list (an edit in its own place, a new one on the end), or every refusal under its
 *  field. A year is judged only when it was typed now: one saved earlier still saves after the plan has moved past it. A
 *  repeat may have begun before the plan (every 8 years since 2024), by one longest repeat at most. `fromPlanStart`: a
 *  what-if's purchase, not made yet, so its first year is the plan's first or later, for a repeat too, and it is judged on
 *  every Save: a kept one the plan has since moved past can't run. */
export function buildPurchase(
  d: ScenarioDraft,
  stored: PurchaseRecord | undefined,
  id: string,
  seed: PurchaseForm,
  form: PurchaseForm,
  { fromPlanStart = false }: { readonly fromPlanStart?: boolean } = {},
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<PurchaseField> } {
  if (!fromPlanStart && stored !== undefined && canonicalIdentityToken(form) === canonicalIdentityToken(seed)) return { ok: true, draft: d }
  const fields: FieldErrors<PurchaseField> = {}
  if ((form.name?.trim() ?? '') === '') fields.name = copy.errPurchaseName
  if (!positive(form.amount) || form.amount < 1) fields.amount = copy.errPurchaseAmount
  const { first, last } = oneTimeYearRange(d)
  const from = form.everyYears === undefined || fromPlanStart ? first : first - EVERY_YEARS_MAX.value
  if (form.year === undefined || !Number.isInteger(form.year)) fields.year = copy.errPurchaseYear
  else if ((fromPlanStart || form.year !== stored?.year) && (form.year < from || (last !== undefined && form.year > last))) fields.year = slots.errPurchaseYearRange(from, last)
  if (form.everyYears !== undefined && !purchaseEveryYearsInRange(form.everyYears)) fields.everyYears = copy.errPurchaseRepeat
  if (form.everyYears !== undefined && form.throughYear !== undefined && !(Number.isInteger(form.throughYear) && form.throughYear >= (form.year ?? form.throughYear) && form.throughYear <= first + 150)) {
    fields.throughYear = copy.errPurchaseThrough
  }
  if (form.change === 'rate' && !(positive(form.rate) && growthRateInRange(form.rate))) fields.growthRate = copy.errBudgetRateRange
  const typed = purchaseCandidate(form, id)
  // A home's cost whose sale is gone opens here. It stays one while it comes every year (`comesEveryYear` trusts the link).
  const purchase = typed === null || typed.everyYears !== 1 || stored?.saleId === undefined || stored.saleSide === undefined ? typed : { ...typed, saleId: stored.saleId, saleSide: stored.saleSide }
  if (Object.keys(fields).length > 0 || purchase === null) return { ok: false, fields }
  const list = [...(d.purchases ?? [])]
  const at = list.findIndex((p) => p.id === id)
  if (at < 0) list.push(purchase)
  else list[at] = purchase
  return { ok: true, draft: withPurchases(d, list) }
}
