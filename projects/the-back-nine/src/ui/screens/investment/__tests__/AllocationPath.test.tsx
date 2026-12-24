// @vitest-environment jsdom
/** Investment → Allocation Path and its drawer (the shifting mix build): the page's years, the drawer's refusals, the tray. */
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { SeriesAreaOptions } from 'highcharts/highcharts.src'
import type { MixPath } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { cashReturnWords } from '../../../cashReturn'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { railOffers } from '../../../workbench/railChrome'
import { goalsView } from '../../profile/profileView'
import { profileStore } from '../../profile/__tests__/profileStore'
import { DrawerFor } from '../../profile/drawerHost'
import { buildMixPath, mixPathFormFrom, type MixPathForm } from '../../profile/drawers/mixPathFields'
import { yieldEstimateFlags } from '../../../yieldEstimateFlag'
import { mixPathOptions } from '@viz/charts/mixPathOptions'
import { AllocationPath } from '../AllocationPath'
import { allocationPathView } from '../allocationPathView'
import { assetAllocationView, mixScopes } from '../investmentView'

afterEach(cleanup)

const base = DEV_SEEDS.retired
const Y = base.startCalendarYear
const PATH: MixPath = { stockPct: 40, bondPct: 45, cashPct: 15, byYear: Y + 10, fromYear: Y + 5 }
const withPath = (mixPath: MixPath): ScenarioDraft => ({ ...base, mixPath })
const page = (d: ScenarioDraft) => {
  const v = allocationPathView(d, 'ages')
  if (v.kind !== 'path') throw new Error('expected the page')
  return v
}

describe('the page', () => {
  it('folds the years the mix holds and prints each year it moves; every year adds up to 100', () => {
    const v = page(withPath(PATH))
    expect(v.lead).toBe(slots.mixPathMoves(Y + 5, Y + 10))
    expect(v.rows.map((r) => r.years)).toEqual([slots.mixPathHeldYears(Y, Y + 4), ...[5, 6, 7, 8, 9].map((t) => String(Y + t)), slots.mixPathAndAfter(Y + 10)])
    expect(v.rows.at(-1)!.pcts).toEqual({ stock: '40%', bond: '45%', cash: '15%' })
    v.parts[0]!.points.forEach((p, i) => expect(v.parts.reduce((s, part) => s + part.points[i]!.pct, 0), String(p.year)).toBe(100))
    expect(v.notes).toContain(copy.mixPathSalesHelp)
    expect(v.notes[0], 'which part is which, in words: colour is never the only signal').toBe(copy.mixPathChartOrder)
  })

  it('the chart draws what the page says: stocks at the bottom, cash at the top, at today’s mix first and the new one from its year', () => {
    const v = page(withPath(PATH))
    const words = { title: 't', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' }
    const o = mixPathOptions({ parts: v.parts, axisTitle: v.axisTitle, axisOffset: v.axisOffset, pointWords: v.pointWords, words, height: 300 })
    const series = o.series as SeriesAreaOptions[]
    // Highcharts stacks the first series on top; the legend runs the other way.
    expect(series.map((s) => s.name)).toEqual([copy.assetCash, copy.assetBonds, copy.assetStocks])
    expect(o.legend?.reversed).toBe(true)
    // No two parts share a look with the colour taken away: solid, striped, dotted.
    expect(series.map((s) => s.className)).toEqual(['b9-dots', 'b9-stripes', 'b9-solid'])
    // `retired` holds 60 / 30 / 10 today and moves to 40 / 45 / 15, ten years in.
    const heights = (t: number) => series.map((s) => Math.round((s.data![t] as { y: number }).y * 1e6) / 1e6)
    expect([heights(0), heights(4), heights(10), heights(20)]).toEqual([[10, 30, 60], [10, 30, 60], [15, 45, 40], [15, 45, 40]])
  })

  it('a move to no cash draws the slope down to nothing, then no cash edge at all', () => {
    const v = page(withPath({ ...PATH, bondPct: 60, cashPct: 0 }))
    const words = { title: 't', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' }
    const o = mixPathOptions({ parts: v.parts, axisTitle: v.axisTitle, axisOffset: v.axisOffset, pointWords: v.pointWords, words, height: 300 })
    const [cash, bonds] = (o.series as SeriesAreaOptions[]).map((s) => s.data!.map((p) => (p as { y: number | null }).y))
    expect([cash![9]! > 0, cash![10], cash![11], cash!.at(-1)]).toEqual([true, 0, null, null])
    expect(bonds).not.toContain(null)
  })

  it('with no path, one row and the door to enter one; with one already over, it says so', () => {
    const v = page(base)
    expect([v.lead, v.door, v.rows.length]).toEqual([copy.mixPathHeld, copy.mixPathEnter, 1])
    const over = page(withPath({ ...PATH, byYear: Y, fromYear: Y - 2 }))
    expect([over.lead, over.rows.length]).toEqual([slots.mixPathPassed(Y, Y), 1])
  })

  it('draws the cash line and the door; a view-only tab has no door', () => {
    const { rerender } = render(<AllocationPath headingRef={{ current: null }} view={page(withPath(PATH))} onEdit={vi.fn()} />)
    expect(screen.getByRole('button', { name: copy.mixPathChange })).toBeInTheDocument()
    expect(screen.getByText(slots.cashGrows(cashReturnWords()))).toBeInTheDocument()
    rerender(<AllocationPath headingRef={{ current: null }} view={page(withPath(PATH))} />)
    expect(screen.queryByRole('button', { name: copy.mixPathChange })).toBeNull()
  })
})

describe('the drawer’s Save', () => {
  const seed = mixPathFormFrom(base)
  const build = (over: Partial<MixPathForm>) => buildMixPath(base, seed, { ...seed, moves: true, stock: 40, bond: 45, cash: 15, byYear: Y + 10, ...over })

  it('saves a whole change, with and without a start', () => {
    expect(build({})).toEqual({ ok: true, draft: { ...base, mixPath: { stockPct: 40, bondPct: 45, cashPct: 15, byYear: Y + 10 } } })
    expect(build({ fromYear: Y + 5 })).toEqual({ ok: true, draft: withPath(PATH) })
  })

  it('refuses a missing part, a sum off 100, and years outside the plan or out of order, each by its own words', () => {
    const fields = (over: Partial<MixPathForm>) => {
      const r = build(over)
      return r.ok ? {} : r.fields
    }
    expect(fields({ cash: undefined })).toEqual({ mix: copy.workbenchRailMixNeedsAll })
    expect(fields({ cash: 10 })).toEqual({ mix: slots.workbenchRailMixSum('95') })
    expect(Object.keys(fields({ byYear: Y }))).toEqual(['byYear'])
    expect(Object.keys(fields({ byYear: 20_300 }))).toEqual(['byYear'])
    expect(fields({ fromYear: Y + 11 })).toEqual({ fromYear: slots.mixPathFromRange(Y + 1, Y + 10) })
    expect(Object.keys(fields({ fromYear: Y }))).toEqual(['fromYear'])
  })

  it('“it stays as it is” drops the saved change, and an untouched Save moves nothing', () => {
    const d = withPath(PATH)
    const s = mixPathFormFrom(d)
    expect(buildMixPath(d, s, s)).toEqual({ ok: true, draft: d })
    expect(buildMixPath(d, s, { ...s, moves: false })).toEqual({ ok: true, draft: base })
  })
})

describe('the drawer', () => {
  const open = () => {
    render(<DrawerFor target={{ kind: 'mix-path' }} model={profileStore(base).model} open readOnly={false} onClose={vi.fn()} onClosed={vi.fn()} finalFocus={() => null} />)
    act(() => fireEvent.click(screen.getByRole('radio', { name: copy.mixPathYes })))
  }
  const fill = (label: string, value: string) => {
    const box = screen.getByRole('textbox', { name: label })
    act(() => {
      fireEvent.focus(box)
      fireEvent.change(box, { target: { value } })
      fireEvent.blur(box)
    })
  }

  it('a Save refused on the mix scrolls to the mix’s own line, before a refused year under it', async () => {
    const seen: string[] = []
    const was = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { seen.push(this.textContent ?? '') }
    try {
      open()
      for (const [label, v] of [[copy.workbenchRailMixStocks, '60'], [copy.workbenchRailMixBonds, '30'], [copy.workbenchRailMixCash, '5'], [copy.mixPathByLabel, String(Y)]] as const) fill(label, v)
      act(() => fireEvent.click(screen.getByRole('button', { name: copy.profileDrawerSave })))
      await waitFor(() => expect(seen).toEqual([slots.workbenchRailMixSum('95')]))
      expect(screen.getByRole('textbox', { name: copy.mixPathByLabel }), '[test setup] the year is refused too').toHaveAttribute('aria-invalid', 'true')
    } finally {
      HTMLElement.prototype.scrollIntoView = was
    }
  })

  it('a part that is no whole number is told what a part can be; a year keeps the year’s example', () => {
    open()
    fill(copy.workbenchRailMixStocks, '62.5')
    expect(screen.getByText(copy.mixPathPartInvalid)).toBeInTheDocument()
    expect(screen.queryByText(copy.trayInvalidWhole)).toBeNull()
    fill(copy.mixPathByLabel, 'soon')
    expect(screen.getByText(copy.trayInvalidWhole)).toBeInTheDocument()
  })
})

describe('where else it shows', () => {
  it('Asset Allocation, under every picker, names the one mix today and the one it moves to', () => {
    const { dip } = DEV_SEEDS
    const by = dip.startCalendarYear + 10
    const scopes = mixScopes(dip).map((s) => s.value)
    expect(scopes[0], '[test setup] all accounts, then narrower pickers').toBe('all')
    expect(scopes.length).toBeGreaterThan(1)
    for (const scope of scopes) {
      const v = assetAllocationView({ draft: { ...dip, mixPath: { ...PATH, byYear: by } }, scope, whatIf: { name: '', levers: [] } })
      if (v.kind !== 'mix' || v.scope !== scope) throw new Error('[test setup] the picker')
      // The accounts' blend is 97.17% stocks (the run's own share, read off the built params).
      expect(v.notes[0]).toBe(slots.assetOneMixLinePath(97, dip.startCalendarYear, 40, by))
    }
  })

  it('a line quoting a brokerage account’s payout says the figure changes with the mix, on a live path only', () => {
    const lines = (d: ScenarioDraft) => yieldEstimateFlags(d, true).map((f) => f.line)
    const health = DEV_SEEDS.health
    expect(lines(health).length, '[test setup] a brokerage account with dollars').toBeGreaterThan(0)
    const by = health.startCalendarYear + 5
    expect(lines({ ...health, mixPath: { stockPct: 20, bondPct: 70, cashPct: 10, byYear: by } })).toEqual(lines(health).map((l) => `${l} ${slots.yieldMixMoves(by)}`))
  })

  it('Goals’ card names the mix and the year; a plan with none says it stays', () => {
    const value = (d: ScenarioDraft) => goalsView(d, false).cards.find((c) => c.id === 'mix-path')!.rows[0]!.value
    expect(value(base)).toBe(copy.mixPathStays)
    expect(value(withPath(PATH))).toBe(slots.mixPathValue(40, 45, 15, Y + 10))
  })

  it('the what-if tray is told of a live path only', () => {
    expect(railOffers(base, undefined).mix.path).toBeUndefined()
    expect(railOffers(withPath(PATH), undefined).mix.path).toEqual({ stockShare: 0.4, byYear: Y + 10 })
    expect(railOffers(withPath({ ...PATH, byYear: Y, fromYear: Y - 2 }), undefined).mix.path).toBeUndefined()
  })
})
