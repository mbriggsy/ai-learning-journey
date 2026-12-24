// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { simulate } from '@engine/simulate'
import type { ModelAnswer } from '@store/memoryModel'
import type { EngineRunRequest, Lane } from '@store/runLanes'
import type { SimulationResult } from '@shared/model'
import { DEV_SEEDS } from '../../devSeeds'
import { marketName } from '../../copy'
import { MARKET_VIEWS, type MarketView } from '../markets'
import { historyEndYear, MARKET_ITEMS, marketCaption, TWO_MARKET_ITEMS } from '../marketWords'
import { isPickedMarket, marketRequest, useMarketRows, type MarketSource } from '../marketRows'
import { tableRunFor, type TableMeta } from '../tableRun'

/**
 * The strong, the flat and the first-year-crash market on the pages (2026-12-24): a new market runs only while it is picked,
 * on the side's own plan, and its rows never show under another market's name or another side's.
 */
const spine = (draft: (typeof DEV_SEEDS)['retired'], inputKey = 'k') => {
  const run = tableRunFor({ kind: 'headline', tier: 'final', draft, inputKey } as unknown as ModelAnswer)
  if (run.kind !== 'run') throw new Error('[test setup] no run')
  return run
}
const run = spine(DEV_SEEDS.retired)
const had = { steady: () => 'STEADY', rough: () => 'ROUGH' }
const meta = (stopYear?: number): TableMeta => ({ ...run.meta, startCalendarYear: 2026, ...(stopYear === undefined ? {} : { route: 'dated', stopYear, stopFrom: 'answer' }) }) as TableMeta

/** A lane whose asks are answered by hand, by the real engine. */
function heldLane() {
  const waiting: { ask: EngineRunRequest; done: (r: unknown) => void }[] = []
  const request = vi.fn((ask: EngineRunRequest) => new Promise((done) => waiting.push({ ask, done })))
  const land = async () => {
    for (const { ask, done } of waiting.splice(0)) {
      const o = simulate(ask.params, ask.seed, ask.options)
      done({ kind: 'ok', value: o as unknown as SimulationResult })
    }
    await act(async () => {})
  }
  return { lane: { request } as unknown as Lane<EngineRunRequest, SimulationResult>, request, land }
}

describe('a picked market’s request', () => {
  it('is the side’s own steady request with the future swapped, and nothing else', () => {
    if (run.views.steady.kind !== 'run') throw new Error('[test setup]')
    const { options, ...rest } = run.views.steady.request
    for (const m of ['strong', 'flat', 'crash'] as const) {
      const ask = marketRequest(run.views.steady, m)
      if (ask.kind !== 'run') throw new Error(ask.reason)
      const { options: own, ...same } = ask.request
      expect(same).toEqual(rest)
      expect({ ...own, namedFuture: null }).toEqual({ ...options, namedFuture: null })
      expect(own!.namedFuture).not.toEqual(options!.namedFuture)
    }
  })
})

describe('useMarketRows', () => {
  const plan: MarketSource = { side: 'plan', run }
  it('asks nothing in the steady or the rough market, once in a picked one, and never shows one market’s rows as another’s', async () => {
    const { lane, request, land } = heldLane()
    const h = renderHook(({ m }: { m: MarketView }) => useMarketRows(isPickedMarket(m) ? plan : null, m, lane), { initialProps: { m: 'steady' as MarketView } })
    h.rerender({ m: 'rough' })
    expect(request).not.toHaveBeenCalled()
    h.rerender({ m: 'flat' })
    expect(request).toHaveBeenCalledTimes(1)
    expect(h.result.current).toBeUndefined()
    await land()
    const flat = h.result.current
    expect(flat?.kind).toBe('rows')
    h.rerender({ m: 'crash' })
    expect(h.result.current, 'the flat rows never stand under the crash').toBeUndefined()
    await land()
    expect(h.result.current?.kind === 'rows' && flat?.kind === 'rows' && h.result.current.rows).not.toEqual(flat?.kind === 'rows' && flat.rows)
    h.rerender({ m: 'steady' })
    expect(h.result.current).toBeUndefined()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('a newer answer of the same side keeps the older rows, under their own key; another side’s never show', async () => {
    const { lane, land } = heldLane()
    const h = renderHook(({ s }: { s: MarketSource }) => useMarketRows(s, 'strong', lane), { initialProps: { s: plan } })
    await land()
    const newer: MarketSource = { side: 'plan', run: spine(DEV_SEEDS.retired, 'k2') }
    h.rerender({ s: newer })
    expect(h.result.current?.key, 'held, so the page marks it as updating').toBe(run.key)
    await land()
    expect(h.result.current?.key).toBe(newer.run!.key)
    h.rerender({ s: { side: 'what-if:x', run } })
    expect(h.result.current).toBeUndefined()
  })
})

describe('what each market says of itself', () => {
  it('names every market once in the full list, and two in Tax’s and a spending rule’s', () => {
    expect(MARKET_ITEMS.map((i) => i.value)).toEqual([...MARKET_VIEWS])
    expect(new Set(MARKET_ITEMS.map((i) => i.label)).size).toBe(5)
    expect(TWO_MARKET_ITEMS.map((i) => i.value)).toEqual(['steady', 'rough'])
    expect(MARKET_VIEWS.map(marketName)).toEqual(['the steady market', 'the rough market', 'the strong market', 'the flat market', 'the crash market'])
  })

  it('the captions, on a retired plan', () => {
    const say = (m: MarketView) => marketCaption(m, [{ name: 'Your plan', meta: meta() }], had)
    expect([say('steady'), say('rough')]).toEqual(['STEADY', 'ROUGH'])
    expect(say('strong')).toBe('One future in a strong market, with middle lifespans, and never a forecast. From 2026, the market repeats history’s 1949 to 1978, scaled to your plan’s returns. From 1926 to 1995, no other 30 years were better to live on savings held half in stocks. It is strong because of the order its years come in, not because they earn more. With few stocks, your plan can end with less here than in the steady market. From 2056, the market is steady.')
    expect(say('flat')).toBe('One future, in a flat market, with middle lifespans. Stocks and bonds earn nothing after inflation, every year. Cash earns about 0.7% a year after inflation, as in every market. Markets can do worse. It is never a forecast.')
    expect(say('crash')).toBe('One future, in a crash market, with middle lifespans. Stocks lose about 37% after inflation in 2026, as in 1931, their worst year from 1926 to 1995. Bonds earn their middle return. From 2027, the market is steady. Markets can do worse.')
  })

  it('on a plan still working: where the years land, never that they were the best start', () => {
    const two = [{ name: 'Your plan', meta: meta(2035) }, { name: 'New what-if', meta: meta() }]
    const strong = marketCaption('strong', two, had)
    expect(strong).toContain('Your plan: the first year with no one working, 2035, repeats history’s 1958.')
    expect(strong, 'the side already retired has no such year').not.toContain('New what-if:')
    expect(strong).not.toMatch(/were better/)
    expect(marketCaption('strong', [two[0]!, { name: 'New what-if', meta: meta(2035) }], had), 'one stop, no name').toContain('. The first year with no one working, 2035, repeats history’s 1958.')
    expect(marketCaption('strong', [two[0]!, { name: 'New what-if', meta: meta(2056) }], had)).toContain('New what-if: the first year with no one working, 2056, comes after those years.')
    expect(marketCaption('crash', two, had)).toContain('That year is a working year for only one of these two.')
    expect(marketCaption('crash', [two[0]!], had)).toContain('That year is a working year.')
  })

  it('only the rough and the strong market end on a history year', () => {
    expect(MARKET_VIEWS.map((m) => historyEndYear(m, 1995))).toEqual([undefined, 1995, 1978, undefined, undefined])
  })
})
