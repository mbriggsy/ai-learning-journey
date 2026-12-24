/**
 * src/shared/passed.ts: one of the two has passed (schema version 49; `PassedRecordV49`), the parts no layer owns alone: who is
 * living, and the couple's plan given back by Undo. The codec checks a saved record by the plan this Undo would give, and the
 * Family card presses it, so the two can never disagree. What the one left's own runs read is `src/intake/planForOne.ts`.
 */
import type { CareHomeSale, CurrentScenario, LateSpouseParams, PassedCard, PassedRecordV49 } from './model'

type Fields = Partial<Omit<CurrentScenario, 'people' | 'schemaVersion' | 'health'>> & { readonly health?: Partial<CurrentScenario['health']> }

/** The people still living, in their order. */
export const livingOf = <P>(d: { readonly people: readonly P[]; readonly passed?: { readonly personIndex: number } }): readonly P[] =>
  d.passed === undefined ? d.people : d.people.filter((_, i) => i !== d.passed!.personIndex)

/** `into` with every key of `keys` as `from` holds it: its value, or no key at all. */
function putBack<T extends object>(into: T, from: object, keys: readonly string[]): T {
  const out = { ...into } as Record<string, unknown>
  for (const k of keys) {
    const was = (from as Record<string, unknown>)[k]
    if (was === undefined) delete out[k]
    else out[k] = was
  }
  return out as T
}

/** The couple's plan again: no mark, and every figure a card's Save replaced since put back. With no card saved since, the
 *  plan is the one the mark was put on, key for key. */
export function undoPassed<D extends { readonly passed?: PassedRecordV49 | undefined; readonly health?: object }>(d: D): D {
  if (d.passed === undefined) return d
  const { passed, ...rest } = d
  const { retirement, working, deductions, health } = passed.savedSince ?? {}
  let out = rest as unknown as Fields
  if (retirement !== undefined) {
    out = putBack(out, retirement, ['annualSpendingReal', 'spendEntryPeriod', 'budget', 'holdFigureReal', 'survivorSpendingRatio'])
    out = { ...out, health: putBack(out.health ?? {}, retirement, ['oopMedicalAnnual']) }
  }
  if (working !== undefined) out = putBack(out, working, ['workingYearCost', 'workingYearLeftOver', 'workingYearCostStarted'])
  if (deductions !== undefined) out = putBack(out, deductions, ['lossCarryover', 'taxDeductions'])
  if (health !== undefined) {
    out = { ...out, health: putBack(out.health ?? {}, health, ['enrolledPremiumMonthlyToday', 'slcspMonthlyToday', 'marketplaceQuoteYear', 'preMedicareCoverByPerson']) }
  }
  return out as unknown as D
}

/** What the plan for the one left carries beside its one person, for the runs and the pages: run-only, made by
 *  `src/intake/planForOne.ts` and never saved. In such a plan person 0 is the one left; index 1, where a page asks for it, is
 *  the one who passed. */
export interface ForOne {
  /** Where the two stand in the stored plan's `people`. */
  readonly leftIndex: 0 | 1
  readonly lateIndex: 0 | 1
  /** The one who passed, by the first name typed for them, or undefined where none was. */
  readonly lateName: string | undefined
  /** The name typed for the one left, for the two places that print it (the top bar and the printed page). */
  readonly leftName: string | undefined
  /** The calendar year they passed. */
  readonly year: number
  /** Their Social Security record as entered, before the plan's own cut. Undefined while a fact of it is still owed. */
  readonly record: LateSpouseParams | undefined
  /** The facts of that record still owed, by the field they are typed in. */
  readonly owed: readonly ('birthYear' | 'pia' | 'socialSecurityClaimAge')[]
  /** The late one's own accounts and other income, by id: they keep their name, and take no new deposit. */
  readonly lateIds: readonly string[]
  /** Where each kept entry stands in the stored plan's own list: a door opens it there. */
  readonly accountFrom: readonly number[]
  readonly incomeFrom: readonly number[]
  readonly oneTimeFrom: readonly number[]
  /** The cards whose figures are still the couple's, stepped down here by B9's own rule. */
  readonly forTwo: Readonly<Record<PassedCard, boolean>>
  /** The one left has a life insurance policy, which pays nobody in this plan. */
  readonly ownPolicy: boolean
  /** The late one's care home years were four or more, so a home sold for care leaves out one person's amount alone. */
  readonly lateLongInCare: boolean
  /** The home the couple's plan sold for care where only the late one was ever in a care home: this plan never sells it, and the
   *  one left still owns it. ABSENT: no such home. */
  readonly homeNotSold?: CareHomeSale
  /** A marketplace price in the plan was for the two of them, so it is not used. */
  readonly priceWasForTwo: boolean
}
