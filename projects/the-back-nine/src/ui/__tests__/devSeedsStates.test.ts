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

/** The working seeds whose docblocks name the kind of date they find, or that were re-tuned to keep it, each with 2026's state at the
 *  quick tier. It is typed, not run again, because a search takes 10 to 20 seconds: read by the engine on 2026-12-29, and `devSeeds.test.ts` pins
 *  most of these on 2026's households. A pricing change that moves one on purpose moves its line here. The other working seeds vary
 *  one of these by a field of their own; what they show is read in the browser. */
const DATE_STATES: readonly (readonly [DevSeedKey, string])[] = [
  ['date', 'essentials window-edge-unconfirmed; whole spending window-edge-unconfirmed; one'],
  ['dateborder', 'essentials no-date-in-window; whole spending no-date-in-window; one'],
  ['datesplit', 'essentials confirmed-date; whole spending window-edge-unconfirmed; two dates'],
  ['datemixed', 'essentials window-edge-unconfirmed; whole spending no-date-in-window; one'],
  ['dip', 'essentials confirmed-date today; whole spending confirmed-date, dips; two dates'],
  ['date65', 'essentials confirmed-date today; whole spending confirmed-date today; one'],
  ['datenc', 'essentials confirmed-date today; whole spending confirmed-date today; one'],
  ['datesolo', 'essentials no-date-in-window; whole spending no-date-in-window; one'],
  ['atceiling', 'essentials confirmed-date today; whole spending confirmed-date today; one'],
  ['datesavedtypedcrowned', 'essentials confirmed-date; whole spending confirmed-date; one'],
  ['datesavedrisen', 'essentials no-date-in-window; whole spending no-date-in-window; one'],
  ['dateguardrails', 'essentials confirmed-date; whole spending window-edge-unconfirmed; two dates; with the style confirmed-date'],
  ['datefloorceiling', 'essentials confirmed-date; whole spending window-edge-unconfirmed; two dates; with the style confirmed-date'],
]

describe.skipIf(ONE_YEAR)(`the seeds built in ${GATE_YEAR} show the states of ${SEED_BUILD_YEAR}'s`, () => {
  it.each(KEYS.filter((k) => !isDateRoute(DEV_SEEDS[k])))('%s', (key) => {
    expect(retiredState(key, SHOWN[key])).toBe(retiredState(key, DEV_SEEDS[key]))
  }, 60_000)

  it.each(DATE_STATES)('%s, at the quick tier', async (key, state) => {
    expect(await dateState(SHOWN[key], 'provisional')).toBe(state)
  }, 240_000)

  // The one seed whose two tiers are the point: its "at the edge" note shows on the quick answer and goes on the final one.
  it('datesplit, at the final tier', async () => {
    expect(await dateState(SHOWN.datesplit, 'final')).toBe('essentials confirmed-date; whole spending confirmed-date; two dates')
  }, 600_000)
})
