/**
 * A SEED STILL SHOWS WHAT IT IS NAMED FOR IN THE YEAR THE BROWSER BUILDS IT IN. `devSeeds.test.ts` pins each seed's state on
 * 2026's households. Once a pricing row of a later year moves the gate, the browser shows that year's, whose tax tables and birth
 * years differ, so a state can slip with nothing red (`nc` read "borderline" in 2027, `datesplit` lost its confirmed date).
 * This holds the two years' states equal, by the engine. A red here is a seed to re-tune for that year in `devSeeds.ts`, by its
 * own docblock's rule. While both years are one, there is nothing to compare.
 */
import { describe, expect, it } from 'vitest'
import { runDateSearch } from '@engine/dateSearch'
import { runEngine } from '@engine/engineProtocol'
import { buildDateInput, buildSpineParams, isDateRoute } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import type { DateTrackOutcome } from '@shared/model'
import { DEV_SEEDS, GATE_YEAR, SEED_BUILD_YEAR, seedsBuiltIn, type DevSeedKey } from '../devSeeds'

const SHOWN = seedsBuiltIn(GATE_YEAR)
const ONE_YEAR = GATE_YEAR === SEED_BUILD_YEAR
const KEYS = Object.keys(DEV_SEEDS) as DevSeedKey[]

/** Named for a priced state before 65, not for its room: that sits within one step of the line, and falls on either side. */
const ROOM_IS_NOT_ITS_POINT: ReadonlySet<DevSeedKey> = new Set(['healthnc'])

function retiredState(key: DevSeedKey, d: ScenarioDraft): string {
  const params = buildSpineParams(d)
  if (params === null) return 'no run'
  const wire = runEngine(params, d.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
  if (wire.kind !== 'resolved') return wire.kind
  const essentials = wire.floorReading === undefined ? '' : `, essentials ${wire.floorReading.outcomeState}`
  return `${wire.headline.outcomeState}${ROOM_IS_NOT_ITS_POINT.has(key) ? '' : `, ${wire.dollar.direction}`}${essentials}`
}

/** Which kind of date each track finds, whether earlier years cleared and then didn't, and which track stops first. */
async function dateState(d: ScenarioDraft, tier: 'provisional' | 'final'): Promise<string> {
  const out = await runDateSearch(buildDateInput(d)!, d.seed!, { tier })
  if (out.kind !== 'dates') return out.kind
  const track = (t: DateTrackOutcome): string =>
    'offsetYears' in t ? `${t.kind}${t.offsetYears === 0 ? ' today' : ''}${t.nonMonotoneOffsets.length > 0 ? ', dips' : ''}` : t.kind
  const split = 'offsetYears' in out.floor && 'offsetYears' in out.lifestyle && out.floor.offsetYears !== out.lifestyle.offsetYears
  const styled = out.rule === undefined ? '' : out.rule.kind === 'read' ? `; with the style ${track(out.rule.track)}` : `; with the style ${out.rule.kind}`
  return `essentials ${track(out.floor)}; whole spending ${track(out.lifestyle)}; ${split ? 'two dates' : 'one'}${styled}`
}

/** The working seeds whose docblocks name the kind of date they find, or that were re-tuned to keep it. The others vary one of these by a
 *  field of its own; what they show is read in the browser. */
const NAMED_FOR_A_DATE = [
  'date', 'dateborder', 'datesplit', 'datemixed', 'dip', 'date65', 'datenc', 'datesolo', 'atceiling', 'datesavedtypedcrowned', 'datesavedrisen',
  'dateguardrails', 'datefloorceiling',
] as const satisfies readonly DevSeedKey[]

describe.skipIf(ONE_YEAR)(`the seeds built in ${GATE_YEAR} show the states of ${SEED_BUILD_YEAR}'s`, () => {
  it.each(KEYS.filter((k) => !isDateRoute(DEV_SEEDS[k])))('%s', (key) => {
    expect(retiredState(key, SHOWN[key])).toBe(retiredState(key, DEV_SEEDS[key]))
  }, 60_000)

  it.each(NAMED_FOR_A_DATE)('%s, at the quick tier', async (key) => {
    expect(await dateState(SHOWN[key], 'provisional')).toBe(await dateState(DEV_SEEDS[key], 'provisional'))
  }, 240_000)

  // The seeds whose docblocks promise the final answer too: `datesplit`'s "at the edge" note goes on it, `dip`'s dip stays.
  it.each(['datesplit', 'dip'] as const)('%s, at the final tier', async (key) => {
    expect(await dateState(SHOWN[key], 'final')).toBe(await dateState(DEV_SEEDS[key], 'final'))
  }, 600_000)
})
