/**
 * src/ui/screens/profile/drawers/passedFields.ts: "Sam has passed", the pure half: the form at the foot of a person's drawer,
 * what the engine can't run refused under its own box (`src/engine/lateSpouse.ts`), and the one record it writes. Marking writes
 * `passed` and nothing else, so taking it off gives back the couple's plan (`undoPassed`).
 */
import type { PassedCard } from '@shared/model'
import { undoPassed } from '@shared/passed'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import type { FieldErrors } from './drawerSave'

export interface PassedForm {
  readonly year: number | undefined
  readonly started: boolean | undefined
  /** Asked only where the start age typed for them is above the age they reached. */
  readonly startedAge: number | undefined
  readonly survivorStartAge: number | undefined
}
export type PassedField = 'passedYear' | 'passedStarted' | 'passedStartedAge' | 'passedSurvivorAge'

export const FRESH_PASSED: PassedForm = { year: undefined, started: undefined, startedAge: undefined, survivorStartAge: undefined }

export function passedFormFrom(d: ScenarioDraft, i: 0 | 1): PassedForm | undefined {
  const p = d.passed
  return p?.personIndex !== i ? undefined : { year: p.year, started: p.started, startedAge: p.startedAge, survivorStartAge: p.survivorStartAge }
}

/** Does the drawer hold the line: never on the other one of a couple where one has passed. */
export const canMarkPassed = (d: ScenarioDraft, i: 0 | 1): boolean => d.people.length === 2 && (d.passed === undefined || d.passed.personIndex === i)

/** The age they reached in the year typed, where both years are known. */
const reachedIn = (d: ScenarioDraft, i: 0 | 1, year: number | undefined): number | undefined => {
  const born = d.people[i]?.birthYear
  return born === undefined || year === undefined ? undefined : year - born
}

/** Is the age their benefit started asked: they had started, old enough to, and the age typed for them is one they never reached
 *  or none at all. */
export function asksStartedAge(d: ScenarioDraft, i: 0 | 1, form: PassedForm): boolean {
  const reached = reachedIn(d, i, form.year)
  if (form.started !== true || reached === undefined || reached < 62) return false
  const typed = d.people[i]?.socialSecurityClaimAge
  return typed === undefined || typed > reached
}

export function passedProblems(d: ScenarioDraft, i: 0 | 1, form: PassedForm, thisYear: number): FieldErrors<PassedField> {
  const out: Partial<Record<PassedField, string>> = {}
  const who = tablePerson(d, i, 0, 0)
  const name = who.you ? copy.passedThisPerson : who.label
  const reached = reachedIn(d, i, form.year)
  if (form.year === undefined) out.passedYear = copy.passedYearNeeded
  else if (form.year > thisYear) out.passedYear = copy.passedYearAhead
  else if (form.year > d.startCalendarYear) out.passedYear = slots.passedYearMoveFirst(d.startCalendarYear, thisYear)
  else if (form.year < 1900 || (reached !== undefined && reached <= 0)) out.passedYear = slots.passedYearBeforeBirth(name)
  if (form.started === undefined) out.passedStarted = copy.passedAnswerNeeded
  else if (form.started && reached !== undefined && reached < 62) out.passedStarted = slots.passedTooYoung(name, reached)
  if (asksStartedAge(d, i, form) && (form.startedAge === undefined || form.startedAge < 62 || form.startedAge > Math.min(70, reached!))) {
    out.passedStartedAge = slots.passedStartedAgeRange(Math.min(70, reached!))
  }
  const leftBorn = d.people[1 - i]?.birthYear
  if (form.survivorStartAge !== undefined) {
    const from = Math.max(60, form.year === undefined || leftBorn === undefined ? 60 : form.year - leftBorn)
    if (form.survivorStartAge < from || form.survivorStartAge > 119) out.passedSurvivorAge = slots.passedSurvivorAgeFrom(from)
  }
  return out
}

/** The mark put on, changed or taken off. The same draft where nothing about it moved. */
export function buildPassed(
  d: ScenarioDraft,
  i: 0 | 1,
  seed: PassedForm | undefined,
  form: PassedForm | undefined,
  thisYear: number,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<PassedField> } {
  if (form === seed) return { ok: true, draft: d }
  if (form === undefined) return { ok: true, draft: d.passed?.personIndex === i ? undoPassed(d) : d }
  const fields = passedProblems(d, i, form, thisYear)
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  const since = d.passed?.savedSince
  return {
    ok: true,
    draft: {
      ...d,
      passed: {
        personIndex: i,
        year: form.year!,
        started: form.started!,
        ...(asksStartedAge(d, i, form) ? { startedAge: form.startedAge! } : {}),
        ...(form.survivorStartAge !== undefined ? { survivorStartAge: form.survivorStartAge } : {}),
        ...(since !== undefined ? { savedSince: since } : {}),
      },
    },
  }
}

const CARD_NAMES: Readonly<Record<PassedCard, () => string>> = {
  retirement: () => copy.profileKindLiving,
  working: () => copy.profileWorkingCostName,
  deductions: () => copy.taxDeductionsName,
  health: () => copy.profileHealthName,
}
/** The cards whose figures go back to the couple's with Undo, by name. */
export const cardsGoingBack = (d: ScenarioDraft): readonly string[] => (Object.keys(d.passed?.savedSince ?? {}) as PassedCard[]).map((c) => CARD_NAMES[c]())
