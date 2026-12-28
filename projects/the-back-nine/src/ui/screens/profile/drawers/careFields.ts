/**
 * src/ui/screens/profile/drawers/careFields.ts: the pure half of Goals' Long-term care drawer (the build menu's Build 1,
 * 2026-12-23). One section per person: a kind of care, its yearly cost in today's dollars, and how many years. A kind
 * fills in a national cost, in the dollars of the plan's first year, and he can change it. A person with a kind and no cost is refused on Save, so a saved answer is
 * always whole. "No care cost" for both is saved too, as their answer; it runs as a blank card does.
 */
import { CARE_YEARS_MAX, CARE_YEARS_MIN, type CareHomeChanges, type CareHomeSale, type LongTermCareEntryV25, type LongTermCareKind } from '@shared/model'
import { hasCareCost, inCareHome, isCareHomeKind, typicalCareCostFor } from '@intake/longTermCare'
import { askHomesAgain } from '@intake/netWorth'
import { fieldErrorText } from '@intake/fieldErrors'
import { buildHomeSale, type HomeSaleForm } from '@intake/oneTimeInflow'
import { LONG_TERM_CARE_TYPICAL } from '@intake/referenceData'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '../../../copy'
import { lateIn } from '../forOne'
import type { FieldErrors } from './drawerSave'

type Built<K extends string> = { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<K> }

export type CarePick = 'none' | LongTermCareKind

export interface CarePersonForm {
  readonly kind: CarePick
  readonly yearlyCost: number | undefined
  readonly years: number
}
export interface CareForm {
  readonly people: readonly [CarePersonForm, CarePersonForm]
  /** The box "Stop your retirement expenses". It is kept while its section is not drawn, and saved only
   *  where someone's care is in a care home. */
  readonly stopsLiving: boolean
  /** The box "Count the sale of your home", and its answers: a dated sale's, less the name and the year. */
  readonly sellsHome: boolean
  readonly sale: CareSaleForm
}
export type CareSaleForm = Pick<HomeSaleForm, 'soldForReal' | 'amountReal' | 'paidDollars' | 'mainHome' | 'rentedOrDepreciated'>
export type CareField = 'cost0' | 'cost1' | 'stopsLiving' | 'sellsHome' | keyof CareSaleForm

const NO_SALE: CareSaleForm = { soldForReal: undefined, amountReal: undefined, paidDollars: undefined, mainHome: undefined, rentedOrDepreciated: undefined }

/** Whether the plan already sells a home on Income: the box then gives way to a line, since a plan counts one sale. */
export const sellsHomeOnIncome = (d: ScenarioDraft): boolean => (d.oneTimeInflows ?? []).some((i) => i.kind === 'homeSale')

/** The box's sale, through the dated sale's own rules (`buildHomeSale`), so the two refuse the same answers. */
function buildCareSale(form: CareSaleForm): { readonly ok: true; readonly sale: CareHomeSale } | { readonly ok: false; readonly fields: FieldErrors<CareField> } {
  // A year after the save's, so no closed question is asked; neither the year nor the name is kept.
  const built = buildHomeSale({ ...form, nextHomeReal: undefined, costBeforeReal: undefined, costAfterReal: undefined, name: '-', year: 2, arrivedBySave: undefined }, { range: { first: 1, last: 3 }, couple: true, saveYear: 1 }, '-')
  if (!built.ok) {
    const fields: { -readonly [K in CareField]?: string } = {}
    for (const r of built.refusals) {
      if (r.field === 'name' || r.field === 'year' || r.field === 'arrivedBySave' || r.field === 'nextHomeReal' || r.field === 'costBeforeReal' || r.field === 'costAfterReal') continue
      fields[r.field] = r.message.messageKey === 'errOneTimeMainHomeRequired' ? copy.careSaleMainRequired : r.message.messageKey === 'errOneTimeSoldForZero' ? copy.careSaleSoldForZero : r.message.messageKey === 'errOneTimeRentedYes' ? copy.careSaleRentedYes : fieldErrorText(r.message)
    }
    return { ok: false, fields }
  }
  const { soldForReal, amountReal, paidDollars, mainHome } = built.item
  return { ok: true, sale: { soldForReal, amountReal, paidDollars, mainHome } }
}

/** Whether the boxes are drawn: someone's care is in a care home. */
export const careBoxesShown = (form: CareForm): boolean => form.people.some((p) => p.kind !== 'none' && isCareHomeKind(p.kind))

/** The years a care need can last, for the drawer's list. */
export const CARE_YEARS: readonly number[] = Array.from({ length: CARE_YEARS_MAX - CARE_YEARS_MIN + 1 }, (_, i) => CARE_YEARS_MIN + i)

/** The national cost a kind fills in for a plan that starts in `startCalendarYear`, or nothing for an amount of his own. */
export function typicalCareCost(kind: CarePick, startCalendarYear: number): number | undefined {
  return kind === 'none' || kind === 'own' ? undefined : typicalCareCostFor(kind, startCalendarYear)
}

/** What a never-answered drawer opens with: RightCapital's default, home care for two years. It counts only once saved. */
const defaultPerson = (startCalendarYear: number): CarePersonForm => ({
  kind: LONG_TERM_CARE_TYPICAL.defaultKind,
  yearlyCost: typicalCareCostFor(LONG_TERM_CARE_TYPICAL.defaultKind, startCalendarYear),
  years: LONG_TERM_CARE_TYPICAL.defaultYears,
})
const NO_COST: CarePersonForm = { kind: 'none', yearlyCost: undefined, years: LONG_TERM_CARE_TYPICAL.defaultYears }

/** Whether nobody has answered the card yet: the drawer then opens with the default, and says nothing counts before Save. */
export function careNeverAnswered(d: ScenarioDraft): boolean {
  return d.longTermCareByPerson === undefined
}

/** `readOnly`: a view-only tab has no Save, so a never-answered plan opens on what it counts, no cost, never the default. Someone
 *  who has passed has no care to come: their part of the form is empty, and {@link buildCare} keeps what is stored for them. */
export function careFormFrom(d: ScenarioDraft, readOnly = false): CareForm {
  const saved = d.longTermCareByPerson
  const late = lateIn(d)
  if (saved === undefined) {
    const opened = readOnly ? NO_COST : defaultPerson(d.startCalendarYear)
    return { people: [late === 0 ? NO_COST : opened, late === 1 ? NO_COST : opened], stopsLiving: false, sellsHome: false, sale: NO_SALE }
  }
  const person = (i: 0 | 1): CarePersonForm => {
    if (i === late) return NO_COST
    const entry = saved[i]
    return hasCareCost(entry) ? { kind: entry.kind, yearlyCost: entry.yearlyCost, years: entry.years } : NO_COST
  }
  const sale = d.careHomeChanges?.homeSale
  return {
    people: [person(0), person(1)],
    stopsLiving: d.careHomeChanges?.stopsLiving === true,
    sellsHome: sale !== undefined,
    // A saved sale answered the last question no: a yes is refused.
    sale: sale === undefined ? NO_SALE : { ...sale, rentedOrDepreciated: false },
  }
}

/** A person's section after a new kind is chosen: the kind's national cost replaces the figure; his own amount keeps it. */
export function withCareKind(person: CarePersonForm, kind: CarePick, startCalendarYear: number): CarePersonForm {
  if (kind === 'none') return { ...person, kind, yearlyCost: undefined }
  return { ...person, kind, yearlyCost: typicalCareCost(kind, startCalendarYear) ?? person.yearlyCost }
}

/** Do the stored boxes rest on the care home of the one who passed? No run reads them now (`planForOne`), and a Save where the
 *  one left has no care home leaves them as they are, so Undo finds them (`buildSale` puts a dated sale in that sale's place). */
export const boxesOfLate = (d: ScenarioDraft): boolean => {
  const late = lateIn(d)
  return late !== null && inCareHome(d.longTermCareByPerson?.[late])
}

export function buildCare(d: ScenarioDraft, form: CareForm): Built<CareField> {
  const fields: { -readonly [K in CareField]?: string } = {}
  const late = lateIn(d)
  const entries = form.people.map((p, i): LongTermCareEntryV25 => {
    if (i === late) return d.longTermCareByPerson?.[late] ?? { kind: 'none' }
    if (p.kind === 'none') return { kind: 'none' }
    if (p.yearlyCost === undefined || !(p.yearlyCost > 0)) {
      fields[i === 0 ? 'cost0' : 'cost1'] = copy.careCostNeeded
      return { kind: 'none' }
    }
    return { kind: p.kind, yearlyCost: p.yearlyCost, years: p.years }
  })
  const boxes = careBoxesShown(form)
  const sale = boxes && form.sellsHome && !sellsHomeOnIncome(d) ? buildCareSale(form.sale) : undefined
  if (sale?.ok === false) Object.assign(fields, sale.fields)
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  const changes: CareHomeChanges = { ...(boxes && form.stopsLiving ? { stopsLiving: true as const } : {}), ...(sale?.ok === true ? { homeSale: sale.sale } : {}) }
  // "No care cost" for both is their answer, and it is saved: reopened, the drawer shows it, never the default again.
  const { careHomeChanges: before, ...rest } = d
  const kept = !boxes && boxesOfLate(d) ? before : Object.keys(changes).length > 0 ? changes : undefined
  return { ok: true, draft: askHomesAgain(d, { ...rest, longTermCareByPerson: entries, ...(kept !== undefined ? { careHomeChanges: kept } : {}) }) }
}

/** No walk rule names this card's fields: every refusal is the build's own. */
export const ownCareField = (): CareField | null => null
