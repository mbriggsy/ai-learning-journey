/**
 * src/ui/screens/profile/forOne.ts: how Profile speaks once one of the two has passed. Profile holds the stored plan of two
 * (`draft.passed`), so these say who is still asked about, what their names are, and what the runs read. Each hands back what a
 * couple's page always read where nobody has passed.
 */
import { stillForTwo } from '@intake/applyForOne'
import { planForOne } from '@intake/planForOne'
import { undoPassed } from '@shared/passed'
import type { ScenarioDraft } from '@store/memoryModel'

const BOTH = [0, 1] as const
type Marked = Pick<ScenarioDraft, 'people' | 'passed'>

/** Where the ones still living stand in this plan's people: both of a couple, or the one left. On a plan already for one, 0. */
export const livingIn = (d: Marked): readonly (0 | 1)[] =>
  d.people.length === 1 ? [0] : d.passed === undefined ? BOTH : d.passed.personIndex === 0 ? [1] : [0]

/** Where the one who passed stands in the stored plan, or null. */
export const lateIn = (d: Marked): 0 | 1 | null => (d.passed === undefined || d.people.length !== 2 ? null : d.passed.personIndex === 0 ? 0 : 1)

/** Does this page speak to one person: one of the two has passed, or the plan is already for one. */
export const speaksToOne = (d: Marked): boolean => livingIn(d).length === 1

const made = new WeakMap<ScenarioDraft, ScenarioDraft>()
/** The stored plan with the one left called "you", as every results page calls them: for a page's words, never for a Save. Family
 *  and the drawer that asks their name read the plan itself. With no mark, the plan itself. */
export function spoken(d: ScenarioDraft): ScenarioDraft {
  const late = lateIn(d)
  if (late === null) return d
  const held = made.get(d)
  if (held !== undefined) return held
  const people = d.people.map((p, i) => {
    if (i === late) return p
    const { name: _named, ...rest } = p
    return rest
  }) as unknown as ScenarioDraft['people']
  const out = { ...d, people } as ScenarioDraft
  made.set(d, out)
  return out
}

/** The plan a working year's cost is held against: the couple's, until its own card is saved for one (`planForOne`). */
export const costHeldAgainst = (d: ScenarioDraft): ScenarioDraft => (stillForTwo(d, 'working') ? undoPassed(d) : d)

/** The plan the runs read, and the place in it of an entry of the stored plan's own list: -1 where B9 leaves it out. */
export const runsOn = planForOne
export const placeOf = (d: ScenarioDraft, list: 'accountFrom' | 'incomeFrom' | 'oneTimeFrom', index: number): number => {
  // A plan already for one holds its own lists, in its own places.
  if (lateIn(d) === null) return index
  return planForOne(d).forOne![list].indexOf(index)
}
