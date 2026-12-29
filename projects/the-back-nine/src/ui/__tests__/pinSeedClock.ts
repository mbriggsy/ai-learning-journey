/**
 * src/ui/__tests__/pinSeedClock.ts: imported for its effect, FIRST, by every test file that saves a balance or opens the
 * re-entry gate over a dev seed. It pins `Date` to a day inside the unit tests' seeds' own year.
 *
 * Why (insight 166): those seeds are plans of `SEED_BUILD_YEAR`, and since "Fresh balances" (2026-12-23) a drawer's Save
 * asks whether the calendar has passed the plan's first year. On the wall clock every such arm would change its answer on
 * New Year with no code change. The day is `GATE_DAY` (`devSeeds.ts`) while that falls in the seeds' year, and the year's
 * last day once a pricing row has shipped in a later one. It is read here from the constant `GATE_DAY` is made of: the
 * app's own store reads the clock as it loads, so the pin must stand before any module that loads it, `devSeeds` included.
 * `devSeedsBuildYear.test.ts` binds this day's calendar year to the seeds'. `Date` alone is faked, so timers and waits run.
 */
import { afterAll, vi } from 'vitest'
import { FIRST_UNAMBIGUOUS_SAVE_DAY } from '@engine/pricingVersion'

/** The last day of `SEED_BUILD_YEAR` (`devSeeds.ts`, which can't be read here: it would load the store unpinned). */
const LAST_SEED_DAY = Date.UTC(2026, 11, 31) / 86_400_000
/** The day the unit tests' seeds are viewed on, a local-calendar epoch-day. */
export const SEED_DAY: number = Math.min(FIRST_UNAMBIGUOUS_SAVE_DAY, LAST_SEED_DAY)

/** Pin the clock to a local-calendar epoch-day, at UTC noon: the same calendar day on the laptop and on CI. */
export const pinDay = (epochDay: number): void => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(epochDay * 86_400_000 + 43_200_000)
}
/** Back to the seeds' own day, after an arm that pinned another. */
export const pinSeedDay = (): void => pinDay(SEED_DAY)

pinSeedDay()
afterAll(() => {
  vi.useRealTimers()
})
