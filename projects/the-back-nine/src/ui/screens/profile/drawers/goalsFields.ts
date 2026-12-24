/**
 * src/ui/screens/profile/drawers/goalsFields.ts: Goals' Health care before Medicare and Medicare drawers, their pure half
 * (Act 6 · RC13b). Each writes the draft the way the walk's own steps write it (the quote step, the employer-coverage
 * step, the Medicare-extras fork and the look-back income step: `steps.ts`' writers, one write shape per fact) and only
 * what the form changed from its seed. The Retirement card opens the Family person drawer (the work status and the stop
 * age have one home, `familyFields.ts`).
 */
import { showsAsZero, type FieldPath } from '@intake/sanity'
import { asks65, carriedCover, carriedPrices, coverKindOf, marketplaceAreaOf, monthsBefore65ThisYear, needsMarketplacePrice, onAskedQuote } from '@intake/marketplaceFigures'
import type { PreMedicareCoverKind } from '@shared/model'
import { intakeStepIds, writeEmployerCoverage, writeHealthQuote, writeIrmaaSeed, writeMarketplaceArea, writeMedicareExtrasAmount, writeMedicareExtrasPick, writeOwnCoverFacts, writePreMedicareCover } from '@intake/steps'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { lateIn, runsOn } from '../forOne'
import type { FieldErrors } from './drawerSave'

/** `fields` beside a draft: refusals of its own, shown with the save check's (`saveEdit`). */
type Built<K extends string> = { readonly ok: true; readonly draft: ScenarioDraft; readonly fields?: FieldErrors<K> } | { readonly ok: false; readonly fields: FieldErrors<K> }

// ── Health care before Medicare: the marketplace quote pair, and who covers a retired member while the other works ──

/** The two prices as TYPED: beside a picked place, a blank one is B9's own (`marketplaceFigures`), shown and never saved. One
 *  typed for an earlier year than the plan now starts in opens as what B9 works out from it for this year (`carriedPrices`):
 *  the box holds what the run reads, so a price copied, or left beside a new one, is this year's. Left alone, it is not
 *  written, and what he typed stays. */
export interface HealthForm {
  /** Where B9 takes the prices from, or undefined: he types both. */
  readonly area: string | undefined
  readonly enrolled: number | undefined
  readonly slcsp: number | undefined
  readonly covered: boolean | undefined
  /** Each person's cover before Medicare; a plan with no answer is on the marketplace. A price stays with its box while
   *  another kind is tried, and only a plan that has one is saved with it. One typed for an earlier year opens as the two
   *  above do (`carriedCover`). */
  readonly covers: readonly [HealthCover, HealthCover]
  /** Could the one who stopped join the plan at work; their own interest and dividends. */
  readonly couldJoin: boolean | undefined
  readonly stoppedIncome: number | undefined
}
export interface HealthCover {
  readonly kind: PreMedicareCoverKind
  readonly price: number | undefined
}
export type HealthField = 'area' | 'enrolled' | 'slcsp' | 'covered' | 'covers' | 'couldJoin' | 'stoppedIncome'

const coverFrom = (d: ScenarioDraft, i: number): HealthCover => ({
  kind: coverKindOf(d.health, i),
  price: carriedCover(d, i)?.now ?? d.health.preMedicareCoverByPerson?.[i]?.premiumMonthlyToday,
})

const withCovers = (d: ScenarioDraft, covers: HealthForm['covers']): ScenarioDraft => ({ ...d, health: { ...d.health, preMedicareCoverByPerson: covers.map(saved) } })

/** Are the drawer's two prices asked for whoever turns 65 in the plan's first year too: the plan's own answer
 *  (`marketplaceFigures.asks65`), under the covers on screen. A place picked now empties a price typed for the others alone, and
 *  B9's prices hold them, so one typed over those is for them too. */
const formAsks65 = (d: ScenarioDraft, form: Pick<HealthForm, 'covers'> & { readonly area?: string | undefined }): boolean => {
  const on = withCovers(d, form.covers)
  if (asks65(on)) return true
  return form.area !== undefined && form.area !== marketplaceAreaOf(d) && d.people.some((p, i) => monthsBefore65ThisYear(p) > 0 && needsMarketplacePrice(form.covers[i]!.kind))
}
/** The plan's own year, written beside prices asked for them too, so no reader takes them for the others' alone. */
const markOf = (d: ScenarioDraft, form: Pick<HealthForm, 'covers' | 'area' | 'enrolled' | 'slcsp'>): { readonly marketplaceQuoteYear?: number } =>
  (form.enrolled !== undefined || form.slcsp !== undefined) && formAsks65(d, form) ? { marketplaceQuoteYear: d.startCalendarYear } : {}

/** The plan with the form's answers in it, for every question the drawer asks of what is on screen (whose price is needed,
 *  who has cover of their own, B9's own prices), so the drawer and the saved plan can never judge them two ways. The boxes
 *  hold this year's prices, so the earlier year the saved ones were for goes: with it, B9 would raise them twice. The mark goes on
 *  last ({@link markOf}): the writers judge it by the plan before the form. */
export const withHealthForm = (d: ScenarioDraft, form: HealthForm): ScenarioDraft => {
  const { marketplaceQuoteYear: _earlier, ...health } = d.health
  const written = writeOwnCoverFacts(
    writePreMedicareCover(
      {
        ...d,
        health: {
          ...health,
          marketplaceArea: form.area,
          enrolledPremiumMonthlyToday: form.enrolled,
          slcspMonthlyToday: form.slcsp,
          employerPlanCoversRetiredMember: form.covered,
        },
      },
      [saved(form.covers[0]), saved(form.covers[1])],
    ),
    form,
  )
  return marked(written, markOf(d, form))
}
const marked = (d: ScenarioDraft, mark: { readonly marketplaceQuoteYear?: number }): ScenarioDraft => {
  const { marketplaceQuoteYear: _was, ...health } = d.health
  return { ...d, health: { ...health, ...mark } }
}
const saved = ({ kind, price }: HealthCover) => ({ kind, ...(price !== undefined ? { premiumMonthlyToday: price } : {}) })

/** Whom the two marketplace prices are for: they are one quote, so a change here empties a typed one. */
export const quotedPeople = (d: ScenarioDraft, form: Pick<HealthForm, 'covers'> & { readonly area?: string | undefined }): string => {
  const on = withCovers(d, form.covers)
  const too = formAsks65(d, form)
  return d.people.flatMap((p, i) => (onAskedQuote(on, i) || (too && p.currentAge === 65 && needsMarketplacePrice(form.covers[i]!.kind)) ? [i] : [])).join()
}

export const healthFormFrom = (d: ScenarioDraft): HealthForm => {
  const { enrolled, slcsp } = carriedPrices(d) ?? { enrolled: d.health.enrolledPremiumMonthlyToday, slcsp: d.health.slcspMonthlyToday }
  return {
    area: marketplaceAreaOf(d),
    enrolled,
    slcsp,
    covered: d.health.employerPlanCoversRetiredMember,
    covers: [coverFrom(d, 0), coverFrom(d, 1)],
    couldJoin: d.health.couldJoinPlanAtWork,
    stoppedIncome: d.health.stoppedInvestmentIncome,
  }
}

/** His own price under half the benchmark: likely one with the discount already off, so the drawer asks him to check it. A
 *  note, never a refusal: a cheap Bronze plan can be a real answer. */
export const healthPriceReadsLow = (typed: number | undefined, benchmark: number | undefined): boolean =>
  typed !== undefined && benchmark !== undefined && !showsAsZero(typed) && typed < benchmark / 2

/** Save. With one of the two passed the form was asked of the plan for the one left, so its answers are built on that plan and
 *  then written in their own places: the prices, and the cover of the one left. The late one's cover stays as it was stored, and
 *  so do the answers about a plan at work that covers someone who stopped. */
export function buildHealth(d: ScenarioDraft, seed: HealthForm, form: HealthForm): Built<HealthField> {
  const late = lateIn(d)
  if (late === null) return builtHealth(d, seed, form)
  const plan = runsOn(d)
  const built = builtHealth(plan, seed, form)
  if (!built.ok) return built
  if (built.draft === plan) return { ok: true, draft: d }
  const { enrolledPremiumMonthlyToday, slcspMonthlyToday, marketplaceArea, marketplaceQuoteYear, preMedicareCoverByPerson: own } = built.draft.health
  const { marketplaceQuoteYear: _year, preMedicareCoverByPerson: stored, ...health } = d.health
  const covers = ([0, 1] as const).map((i) => (i === late ? stored?.[late] : own?.[0]) ?? { kind: 'marketplace' as const })
  return {
    ok: true,
    draft: {
      ...d,
      health: {
        ...health,
        enrolledPremiumMonthlyToday,
        slcspMonthlyToday,
        marketplaceArea,
        ...(marketplaceQuoteYear !== undefined ? { marketplaceQuoteYear } : {}),
        ...(covers.every((c) => c.kind === 'marketplace') ? {} : { preMedicareCoverByPerson: covers }),
      },
    },
  }
}

function builtHealth(d: ScenarioDraft, seed: HealthForm, form: HealthForm): Built<HealthField> {
  // healthcare.gov can show a plan at $0 after its discount, and the run reads 0 as no cost for cover at all (his sit-down's
  // note 39). A $0 benchmark may stay: it means no discount, the cautious side.
  if (form.enrolled !== undefined && showsAsZero(form.enrolled)) return { ok: false, fields: { enrolled: copy.errHealthPriceZero } }
  let next = d
  if (form.area !== seed.area) next = writeMarketplaceArea(next, form.area)
  if (form.enrolled !== seed.enrolled) next = writeHealthQuote(next, 'enrolled', form.enrolled)
  if (form.slcsp !== seed.slcsp) next = writeHealthQuote(next, 'slcsp', form.slcsp)
  // A coverage answer is a pick, never cleared (the step offers no "not sure" arm).
  if (form.covered !== undefined && form.covered !== seed.covered) next = writeEmployerCoverage(next, form.covered)
  if (form.covers.some((c, i) => c.kind !== seed.covers[i]!.kind || c.price !== seed.covers[i]!.price)) next = writePreMedicareCover(next, [saved(form.covers[0]), saved(form.covers[1])])
  // A price or a plan changed: every price is now this year's, and says whom it was asked for.
  if (next.health.marketplaceQuoteYear !== d.health.marketplaceQuoteYear || form.enrolled !== seed.enrolled || form.slcsp !== seed.slcsp) next = marked(next, markOf(d, form))
  if (form.couldJoin !== seed.couldJoin || form.stoppedIncome !== seed.stoppedIncome) next = writeOwnCoverFacts(next, form)
  return { ok: true, draft: next }
}

export const ownHealthField = (field: FieldPath): HealthField | null =>
  field === 'health.enrolledPremiumMonthlyToday'
    ? 'enrolled'
    : field === 'health.slcspMonthlyToday'
      ? 'slcsp'
      : field === 'health.employerPlanCoversRetiredMember'
        ? 'covered'
        : null

// ── Medicare: each person's extras beyond Part B (the fork: nothing, a figure of their own, or the tool's typical), and the
//    surcharge's look-back income two years back and last year ─────────────────────────────────────────────────────────

export type ExtrasPick = 'none' | 'entered' | 'typical'

export interface MedicareForm {
  readonly picks: readonly [ExtrasPick | undefined, ExtrasPick | undefined]
  /** Each person's own monthly figure (an entered pick's). */
  readonly amounts: readonly [number | undefined, number | undefined]
  /** The look-back income: two years back, then last year. */
  readonly seed: readonly [number | undefined, number | undefined]
}
export type MedicareField = 'extras0' | 'extras1' | 'seed0' | 'seed1'

export function medicareFormFrom(d: ScenarioDraft): MedicareForm {
  const pick = (i: 0 | 1): ExtrasPick | undefined => {
    const e = d.medicareExtrasByPerson?.[i]
    return e === undefined || e.kind === 'unanswered' ? undefined : e.kind
  }
  const amount = (i: 0 | 1): number | undefined => {
    const e = d.medicareExtrasByPerson?.[i]
    return e?.kind === 'entered' ? e.monthly : undefined
  }
  return { picks: [pick(0), pick(1)], amounts: [amount(0), amount(1)], seed: [d.health.irmaaMagiSeed?.[0], d.health.irmaaMagiSeed?.[1]] }
}

export function buildMedicare(d: ScenarioDraft, seed: MedicareForm, form: MedicareForm): Built<MedicareField> {
  let next = d
  for (const i of [0, 1] as const) {
    const pick = form.picks[i]
    // The fork first (a fresh "entered" starts blank, a re-tap keeps the figure), then the figure typed under it.
    if (pick !== undefined && pick !== seed.picks[i]) next = writeMedicareExtrasPick(next, i, pick)
    if (pick === 'entered' && form.amounts[i] !== seed.amounts[i]) next = writeMedicareExtrasAmount(next, i, form.amounts[i])
  }
  for (const i of [0, 1] as const) if (form.seed[i] !== seed.seed[i]) next = writeIrmaaSeed(next, i, form.seed[i])
  // The later year alone would save as [null, figure], which the save check refuses: ask for the older, and keep what he typed.
  // Only where the drawer shows the two boxes.
  if (form.seed[0] === undefined && form.seed[1] !== undefined && intakeStepIds(runsOn(d)).includes('irmaa-seed'))
    return { ok: true, draft: next, fields: { seed0: slots.errIrmaaSeedOlderBlank(d.startCalendarYear - 2, d.startCalendarYear - 1) } }
  return { ok: true, draft: next }
}

export const ownMedicareField = (field: FieldPath): MedicareField | null =>
  field === 'medicareExtrasByPerson.0.monthly'
    ? 'extras0'
    : field === 'medicareExtrasByPerson.1.monthly'
      ? 'extras1'
      : field === 'health.irmaaMagiSeed.0'
        ? 'seed0'
        : field === 'health.irmaaMagiSeed.1'
          ? 'seed1'
          : null
