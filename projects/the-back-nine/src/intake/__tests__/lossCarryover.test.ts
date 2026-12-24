import { describe, expect, it } from 'vitest'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams } from '../intakeMap'
import { countedLoss, lossFromAnotherYear } from '../lossCarryover'

/** A loss carried over from past years (lane tax-b5), from the saved plan to the run: it counts only above $0 and only for
 *  the plan's own first year. Everything else builds the run a blank card builds, key for key. */
const retired = DEV_SEEDS.retired
const Y = retired.startCalendarYear
const withLoss = (d: ScenarioDraft, amount: number, year = d.startCalendarYear): ScenarioDraft => ({ ...d, lossCarryover: { amount, year } })

describe('a loss carried over from past years, into the run', () => {
  it('typed for the plan’s first year: the run carries it, and nothing else about the run moves', () => {
    const params = buildSpineParams(withLoss(retired, 24_000))!
    expect(params.overlay!.capitalLossCarryover).toBe(24_000)
    const { capitalLossCarryover: _loss, ...overlay } = params.overlay!
    expect({ ...params, overlay }).toStrictEqual(buildSpineParams(retired))
  })

  it('blank, a typed $0, and a figure for another year all build the same run, with no such key', () => {
    const blank = buildSpineParams(retired)!
    expect(blank.overlay).not.toHaveProperty('capitalLossCarryover')
    for (const d of [withLoss(retired, 0), withLoss(retired, 24_000, Y - 1), withLoss(retired, 24_000, Y + 1), withLoss(retired, 0, Y - 1)]) {
      expect(countedLoss(d), JSON.stringify(d.lossCarryover)).toBeUndefined()
      expect(buildSpineParams(d), JSON.stringify(d.lossCarryover)).toStrictEqual(blank)
    }
  })

  it('a couple still working: every stop year the search tries starts from the same loss', () => {
    const date = DEV_SEEDS.date
    expect(buildDateInput(withLoss(date, 24_000))!.params.overlay!.capitalLossCarryover).toBe(24_000)
    expect(buildDateInput(withLoss(date, 0))).toStrictEqual(buildDateInput(date))
  })

  it('a household with no accounts, premium, income or one-time money is charged no tax, so its loss changes nothing', () => {
    const bare: ScenarioDraft = { ...retired, enteredAccounts: [], incomeStreams: [] }
    const params = buildSpineParams(bare)!
    expect([params.initialPortfolio, params.overlay]).toEqual([0, undefined])
    expect(buildSpineParams(withLoss(bare, 24_000))).toStrictEqual(params)
  })

  it('another year’s figure is told apart from a blank card, a $0 included', () => {
    expect([retired, withLoss(retired, 24_000), withLoss(retired, 0), withLoss(retired, 24_000, Y - 1), withLoss(retired, 0, Y - 1)].map(lossFromAnotherYear)).toEqual([false, false, false, true, true])
  })
})
