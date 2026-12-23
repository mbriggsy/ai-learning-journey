// @vitest-environment jsdom
/** Investment → Allocation Path and its drawer (the shifting mix build): the page's years, the drawer's refusals, the tray. */
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { MixPath } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { railOffers } from '../../../workbench/railChrome'
import { goalsView } from '../../profile/profileView'
import { buildMixPath, mixPathFormFrom, type MixPathForm } from '../../profile/drawers/mixPathFields'
import { AllocationPath } from '../AllocationPath'
import { allocationPathView } from '../allocationPathView'
import { assetAllocationView, mixScopes } from '../investmentView'

afterEach(cleanup)

const base = DEV_SEEDS.retired
const Y = base.startCalendarYear
const PATH: MixPath = { stockPct: 40, bondPct: 45, cashPct: 15, byYear: Y + 10, fromYear: Y + 4 }
const withPath = (mixPath: MixPath): ScenarioDraft => ({ ...base, mixPath })
const page = (d: ScenarioDraft) => {
  const v = allocationPathView(d, 'ages')
  if (v.kind !== 'path') throw new Error('expected the page')
  return v
}

describe('the page', () => {
  it('folds the years the mix holds and prints each year it moves; every year adds up to 100', () => {
    const v = page(withPath(PATH))
    expect(v.lead).toBe(slots.mixPathMoves(Y + 4, Y + 10))
    expect(v.rows.map((r) => r.years)).toEqual([slots.mixPathHeldYears(Y, Y + 4), ...[5, 6, 7, 8, 9].map((t) => String(Y + t)), slots.mixPathAndAfter(Y + 10)])
    expect(v.rows.at(-1)!.pcts).toEqual({ stock: '40%', bond: '45%', cash: '15%' })
    v.parts[0]!.points.forEach((p, i) => expect(v.parts.reduce((s, part) => s + part.points[i]!.pct, 0), String(p.year)).toBe(100))
    expect(v.notes).toContain(copy.mixPathSalesHelp)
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
    expect(screen.getByText(copy.assetCashLine)).toBeInTheDocument()
    rerender(<AllocationPath headingRef={{ current: null }} view={page(withPath(PATH))} />)
    expect(screen.queryByRole('button', { name: copy.mixPathChange })).toBeNull()
  })
})

describe('the drawer’s Save', () => {
  const seed = mixPathFormFrom(base)
  const build = (over: Partial<MixPathForm>) => buildMixPath(base, seed, { ...seed, moves: true, stock: 40, bond: 45, cash: 15, byYear: Y + 10, ...over })

  it('saves a whole change, with and without a start', () => {
    expect(build({})).toEqual({ ok: true, draft: { ...base, mixPath: { stockPct: 40, bondPct: 45, cashPct: 15, byYear: Y + 10 } } })
    expect(build({ fromYear: Y + 4 })).toEqual({ ok: true, draft: withPath(PATH) })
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
    expect(fields({ fromYear: Y + 10 })).toEqual({ fromYear: slots.mixPathFromRange(Y, Y + 9) })
    expect(Object.keys(fields({ fromYear: Y - 1 }))).toEqual(['fromYear'])
  })

  it('“it stays as it is” drops the saved change, and an untouched Save moves nothing', () => {
    const d = withPath(PATH)
    const s = mixPathFormFrom(d)
    expect(buildMixPath(d, s, s)).toEqual({ ok: true, draft: d })
    expect(buildMixPath(d, s, { ...s, moves: false })).toEqual({ ok: true, draft: base })
  })
})

describe('where else it shows', () => {
  it('Asset Allocation, on a picker narrower than all accounts, names the one mix today and the one it moves to', () => {
    const { dip } = DEV_SEEDS
    const by = dip.startCalendarYear + 10
    const v = assetAllocationView({ draft: { ...dip, mixPath: { ...PATH, byYear: by } }, scope: mixScopes(dip)[1]!.value, whatIf: { name: '', levers: [] } })
    if (v.kind !== 'mix' || v.scope === 'all') throw new Error('[test setup] a narrower picker')
    // The accounts' blend is 97.17% stocks (the run's own share, read off the built params).
    expect(v.notes[0]).toBe(slots.assetOneMixLinePath(97, 40, by))
  })

  it('Goals’ card names the mix and the year; a plan with none says it stays', () => {
    const value = (d: ScenarioDraft) => goalsView(d).cards.find((c) => c.id === 'mix-path')!.rows[0]!.value
    expect(value(base)).toBe(copy.mixPathStays)
    expect(value(withPath(PATH))).toBe(slots.mixPathValue(40, 45, 15, Y + 10))
  })

  it('the what-if tray is told of a live path only', () => {
    expect(railOffers(base, undefined).mix.path).toBeUndefined()
    expect(railOffers(withPath(PATH), undefined).mix.path).toEqual({ stockShare: 0.4, byYear: Y + 10 })
    expect(railOffers(withPath({ ...PATH, byYear: Y, fromYear: Y - 2 }), undefined).mix.path).toBeUndefined()
  })
})
