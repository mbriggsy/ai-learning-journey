/**
 * One other-income stream's entry form, its pure half: the flat form the `IncomeStream` union is entered through, the
 * form a committed stream seeds, and the ONE decision tree that builds the stream or names the no-safe-default fact
 * that blocks it (R40 · KTD-3/4/6/7/8). Moved out of `OtherIncomeEntry.tsx` by Act 6's RC13a, unchanged, so the walk's
 * entry and the Profile pages' income drawer build a stream through the same rule (never a fork; insight 058). The
 * component's header holds the why of each field.
 */
import type { CopyKey } from '@ui/copy'
import type { ColaMode, IncomeStream, IncomeTaxTreatment, IncomeType, SpendEntryPeriod } from '@shared/model'
import { colaRateInRange } from '@shared/incomeBounds'
import type { ScenarioDraft } from '@store/memoryModel'

/** A CONTINUING type surfaces the survivor-% (alimony terminates by law → 0). */
export const isContinuingType = (type: IncomeType | undefined): boolean =>
  type === 'pension' || type === 'rental' || type === 'annuity' || type === 'other'

/** The field each in-range/format error belongs to — so the ONE rendered error's id matches the invalid field's
 *  `aria-describedby`. The required/missing errors have no single invalid field → they fall through to the save slot. */
export const INCOME_ERROR_OWNER_FIELD: Partial<Record<CopyKey, string>> = {
  errIncomeColaPct: 'income.colaPct',
  errIncomeColaRange: 'income.colaPct',
  errIncomeSurvivorRange: 'income.survivorPct',
  errIncomeTaxableRange: 'income.taxableFraction',
  errIncomeExclusionRange: 'income.exclusionFraction',
}

export interface IncomeFormState {
  ownerIndex: 0 | 1
  type: IncomeType | undefined
  /** What the household calls it; blank, its owner and kind name it. */
  name: string | undefined
  /** The year's amount, however its box shows it (`period`). */
  annualRealToday: number | undefined
  period: SpendEntryPeriod
  receivingNow: boolean | undefined
  startAge: number | undefined
  endAge: number | undefined
  colaMode: ColaMode | undefined
  colaPct: number | undefined
  survivorPct: number | undefined
  taxableFraction: number | undefined
  // alimony
  executedAfter2018: boolean | undefined
  modifiedAdoptsPost2018Rules: boolean
  // annuity
  annuityQualified: boolean | undefined
  exclusionFraction: number | undefined
}

/** Reconstruct the form state from a persisted entity (the union → flat form). */
export function incomeFormFrom(initial: IncomeStream | undefined, draft: ScenarioDraft): IncomeFormState {
  const ownerIndex = (initial?.ownerIndex as 0 | 1) ?? 0
  const currentAge = draft.people[ownerIndex]?.currentAge
  // Paying now = started AND not past its last paying age (milestone 3's review, round 2): an ENDED stream reads "later"
  // with its stored start, so an edit rebuilds it unchanged; read as "now" it re-anchored the start at today's age, past
  // its end, and every Save was refused (end before start).
  const receivingNow =
    initial === undefined || currentAge === undefined
      ? undefined
      : initial.startAge <= currentAge && (initial.endAge === undefined || initial.endAge >= currentAge)
  return {
    ownerIndex,
    type: initial?.type,
    name: initial?.name,
    annualRealToday: initial?.annualRealToday,
    // A new one starts by the month, as a pension, rent or annuity is paid (his sit-down's note 37); a saved one as it was.
    period: initial === undefined ? 'month' : (initial.amountPeriod ?? 'year'),
    receivingNow,
    startAge: initial?.startAge,
    endAge: initial?.endAge,
    colaMode: initial?.colaMode,
    colaPct: initial?.colaPct,
    survivorPct: initial?.survivorPct,
    taxableFraction:
      initial !== undefined &&
      (initial.type === 'pension' || initial.type === 'rental' || initial.type === 'other')
        ? initial.taxableFraction
        : undefined,
    executedAfter2018: initial?.type === 'alimony' ? initial.executedAfter2018 : undefined,
    modifiedAdoptsPost2018Rules:
      initial?.type === 'alimony' ? initial.modifiedAdoptsPost2018Rules === true : false,
    annuityQualified: initial?.type === 'annuity' ? initial.qualified : undefined,
    exclusionFraction:
      initial?.type === 'annuity' && initial.qualified === false ? initial.exclusionFraction : undefined,
  }
}

// A share fraction is in range iff present AND ∈ [0,1]. An out-of-range scalar
// (parsePercent has NO upper clamp — "150" → 1.5) is a TRUE impossibility (a
// survivor can't keep 120% of a benefit; an exclusion > 1 drives effective
// taxable NEGATIVE — the optimistic-MAGI sin). It must NEVER commit, and it is
// NEVER silently coerced (clamping 1.5→1 is the calm-but-wrong coercion the form
// exists to refuse; burned/062). The form is the in-flow gate — sanity's
// income-*-range rules + U8's codec are the restore backstops, not this path.
const shareInRange = (v: number): boolean => v >= 0 && v <= 1

/** Build the persisted entity, OR every no-safe-default fact that is missing / out
 *  of range, in the drawer's field order. A discriminated result (not bare null) so the gate
 *  and the calm message share ONE decision tree — a blocked Save always names
 *  WHAT is missing (WCAG 3.3.1), never a silent dead button, and names ALL of it at
 *  once, as the loan drawer does (his sit-down's note 37: one blank per press sent him round again). */
export function buildIncomeStream(
  form: IncomeFormState,
  draft: ScenarioDraft,
): { ok: true; stream: IncomeStream } | { ok: false; errors: readonly CopyKey[] } {
  const currentAge = draft.people[form.ownerIndex]?.currentAge
  const errors: CopyKey[] = []
  if (form.type === undefined) errors.push('errIncomeTypeRequired')
  if (form.annualRealToday === undefined) errors.push('errIncomeAmountRequired')
  if (form.receivingNow === undefined) errors.push('errIncomeTimingRequired')
  // The start age: already-receiving anchors at the owner's CURRENT age (KTD-8b
  // clamps it to t=0); a future stream needs an explicit start age.
  const startAge = form.receivingNow === undefined ? undefined : form.receivingNow ? currentAge : form.startAge
  // Unanswered timing already names itself; "paying now" with no birth year can't anchor.
  if (form.receivingNow !== undefined && startAge === undefined) errors.push('errIncomeStartAgeRequired')
  // A last paying age before the first is no stream at all (milestone 3's review, X8): refused under the end age.
  if (form.endAge !== undefined && startAge !== undefined && form.endAge < startAge) errors.push('errIncomeEndBeforeStart')
  if (form.colaMode === undefined) errors.push('errIncomeColaModeRequired')
  // fixed-pct requires a finite COLA rate (KTD-2 — never coerced to 0)…
  if (form.colaMode === 'fixed-pct') {
    if (form.colaPct === undefined || !Number.isFinite(form.colaPct)) errors.push('errIncomeColaPct')
    // …AND within the grounded band. A rate outside it (a fat-fingered 30%/yr) compounds to fantasy
    // real income the confidence fan is structurally blind to — the never-deplete sin. HARD refuse
    // at the SAME 0.05 the restore codec enforces (@shared/incomeBounds, council 2026-07-01), never
    // a soft override (nothing legitimate sits between the ceiling and the sin band).
    else if (!colaRateInRange(form.colaPct)) errors.push('errIncomeColaRange')
  }
  // The optional advanced taxableFraction (pension/rental/other) — when entered,
  // it MUST be in range (out-of-range understates/over-states MAGI; never commits). Judged only on the kinds that ask it:
  // one left from before a change of kind has no box, so its refusal would show nowhere.
  const asksTaxable = form.type === 'pension' || form.type === 'rental' || form.type === 'other'
  if (asksTaxable && form.taxableFraction !== undefined && !shareInRange(form.taxableFraction)) errors.push('errIncomeTaxableRange')
  // The tax-treatment union arm (KTD-6) — each type's MUST-ASK field gates here.
  // Typed as the real union so an arm's literal is checked against its member at
  // authoring time (a `{ type:'pension', exclusionFraction }` contradiction won't
  // compile — KTD-6's "unrepresentable" promise, locally enforced). Undefined only where an error is already named.
  let treatment: IncomeTaxTreatment | undefined
  let survivorPct: number | undefined
  const askSurvivorPct = (): void => {
    if (form.survivorPct === undefined) errors.push('errIncomeSurvivorRequired')
    else if (!shareInRange(form.survivorPct)) errors.push('errIncomeSurvivorRange')
    survivorPct = form.survivorPct
  }
  switch (form.type) {
    case 'pension':
    case 'rental':
    case 'other': {
      askSurvivorPct()
      treatment = {
        type: form.type,
        ...(form.taxableFraction !== undefined ? { taxableFraction: form.taxableFraction } : {}),
      }
      break
    }
    case 'alimony': {
      survivorPct = 0 // terminates at death by law (§71(b)(1)(D))
      if (form.executedAfter2018 === undefined) errors.push('errIncomeAlimonyDateRequired')
      else {
        treatment =
          form.executedAfter2018 === false
            ? {
                type: 'alimony',
                executedAfter2018: false,
                modifiedAdoptsPost2018Rules: form.modifiedAdoptsPost2018Rules,
              }
            : { type: 'alimony', executedAfter2018: true }
      }
      break
    }
    case 'annuity': {
      askSurvivorPct()
      if (form.annuityQualified === undefined) errors.push('errIncomeAnnuityKindRequired')
      else if (form.annuityQualified) treatment = { type: 'annuity', qualified: true }
      else if (form.exclusionFraction === undefined) errors.push('errIncomeExclusionRequired')
      else if (!shareInRange(form.exclusionFraction)) errors.push('errIncomeExclusionRange')
      else treatment = { type: 'annuity', qualified: false, exclusionFraction: form.exclusionFraction }
      break
    }
  }
  if (errors.length > 0 || treatment === undefined || survivorPct === undefined || startAge === undefined) return { ok: false, errors }
  const name = form.name?.trim() ?? ''
  const stream = {
    ownerIndex: form.ownerIndex,
    ...(name !== '' ? { name } : {}),
    annualRealToday: form.annualRealToday,
    ...(form.period === 'month' ? { amountPeriod: 'month' as const } : {}),
    startAge,
    ...(form.endAge !== undefined ? { endAge: form.endAge } : {}),
    colaMode: form.colaMode,
    ...(form.colaMode === 'fixed-pct' && form.colaPct !== undefined ? { colaPct: form.colaPct } : {}),
    survivorPct,
    ...treatment,
    // TS collapses a union under object spread, so the final cast can't be fully
    // eliminated — but `treatment` is the real union, so each ARM is checked above.
  } as IncomeStream
  return { ok: true, stream }
}
