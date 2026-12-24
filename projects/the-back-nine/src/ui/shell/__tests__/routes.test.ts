import { describe, expect, it } from 'vitest'
import { LANDING, MODULE_LABELS, MODULE_ORDER, navModules, parseHash, routeHash, routeOf, rowFor, ROUTE_ROWS, type RouteRow } from '../routes'

/**
 * The shell's one route table (Act 6 · RC2; plan 6, section 3.1 "Routing" and "No dead tabs"): a module, page or tab
 * shows only when a screen exists; every hash the table makes reads back to the same route; an unknown hash lands on
 * its module's first page; and a hash carries nothing but the page's name.
 */

const row = (r: Partial<RouteRow> & Pick<RouteRow, 'module' | 'page'>): RouteRow => ({
  pageLabel: r.page,
  screen: 'cash-flows',
  title: r.page,
  ...r,
})

describe('routes — no dead tabs', () => {
  it('only modules with a screen show, in RightCapital’s order; Dashboard, Investment, Retirement, Tax, Estate and Profile', () => {
    expect(navModules().map((m) => m.id)).toEqual(['dashboard', 'investment', 'retirement', 'tax', 'estate', 'profile'])
    expect(navModules().find((m) => m.id === 'estate')!.pages.map((p) => p.id)).toEqual(['flowchart'])
    expect(navModules().find((m) => m.id === 'investment')!.pages.map((p) => p.id)).toEqual(['asset-allocation', 'single-stocks', 'tax-allocation', 'allocation-path', 'holdings'])
    // RC16: Balance Sheet beside Snapshot, in RightCapital's order.
    expect(navModules().find((m) => m.id === 'dashboard')!.pages.map((p) => p.id)).toEqual(['snapshot', 'balance-sheet', 'cash-cushion', 'past-spending'])
    expect(navModules().find((m) => m.id === 'retirement')!.pages.map((p) => p.id)).toEqual(['analysis', 'stress-test', 'social-security', 'health-care', 'cash-flows'])
    // Tax Strategies first, so the Tax word lands on the recommendation (RightCapital opens on its Tax Estimate).
    expect(navModules().find((m) => m.id === 'tax')!.pages.map((p) => p.id)).toEqual(['strategies', 'estimate'])
    // Every module with a screen has its word.
    for (const m of navModules()) expect(MODULE_LABELS[m.id]).toBe(m.label)
  })

  it('a module with no built page is absent; a page appears when its row is added', () => {
    const rows = [row({ module: 'profile', page: 'goals' })]
    expect(navModules(rows, { profile: 'Profile' }).map((m) => m.id)).toEqual(['profile'])
    const more = [row({ module: 'dashboard', page: 'snapshot' }), ...rows]
    expect(navModules(more, { profile: 'Profile', dashboard: 'Dashboard' }).map((m) => m.id)).toEqual(['dashboard', 'profile'])
    expect(navModules(more, { profile: 'Profile', dashboard: 'Dashboard' })[0]!.pages.map((p) => p.id)).toEqual(['snapshot'])
  })

  it('a module with a screen and no word is refused, never drawn blank', () => {
    expect(() => navModules([row({ module: 'tax', page: 'strategies' })], {})).toThrow(/tax/)
  })

  it('the order holds whatever the rows’ order', () => {
    const rows = [row({ module: 'profile', page: 'goals' }), row({ module: 'retirement', page: 'analysis' })]
    expect(navModules(rows, { profile: 'P', retirement: 'R' }).map((m) => m.id)).toEqual(['retirement', 'profile'])
    expect(MODULE_ORDER).toEqual(['dashboard', 'investment', 'retirement', 'tax', 'estate', 'profile'])
  })
})

describe('routes — the hash', () => {
  it('every hash the table produces parses back to the same route', () => {
    for (const r of ROUTE_ROWS) {
      const route = routeOf(r)
      expect(parseHash(routeHash(route))).toEqual(route)
      expect(rowFor(route)).toBe(r)
    }
    expect(routeHash({ module: 'retirement', page: 'analysis', tab: 'probability' })).toBe('#/retirement/analysis/probability')
  })

  it('an unknown page or tab lands on its module’s first page; a known page with no tab on its first tab', () => {
    expect(parseHash('#/retirement/savings')).toEqual({ module: 'retirement', page: 'analysis', tab: 'probability' })
    expect(parseHash('#/retirement/stress-test')).toEqual({ module: 'retirement', page: 'stress-test' })
    // RightCapital's Risk page has no screen here: its address lands on Asset Allocation. Allocation Path's own opens it.
    expect(parseHash('#/investment/risk')).toEqual({ module: 'investment', page: 'asset-allocation' })
    expect(parseHash('#/investment/allocation-path')).toEqual({ module: 'investment', page: 'allocation-path' })
    expect(parseHash('#/retirement/analysis')).toEqual({ module: 'retirement', page: 'analysis', tab: 'probability' })
    // Confidence is its own tab since RC7; an unknown tab on the page still lands on Probability.
    expect(parseHash('#/retirement/analysis/confidence')).toEqual({ module: 'retirement', page: 'analysis', tab: 'confidence' })
    // RC17: Comparisons, Savings and Retirement Details are tabs of their own, in RightCapital's order.
    expect(parseHash('#/retirement/analysis/comparisons')).toEqual({ module: 'retirement', page: 'analysis', tab: 'comparisons' })
    expect(parseHash('#/retirement/analysis/savings')).toEqual({ module: 'retirement', page: 'analysis', tab: 'savings' })
    expect(parseHash('#/retirement/analysis/retirement-details')).toEqual({ module: 'retirement', page: 'analysis', tab: 'retirement-details' })
    expect(ROUTE_ROWS.filter((r) => r.page === 'analysis').map((r) => r.tab)).toEqual(['probability', 'confidence', 'comparisons', 'savings', 'retirement-details'])
    expect(parseHash('#/retirement/analysis/net-worth')).toEqual({ module: 'retirement', page: 'analysis', tab: 'probability' })
    // The interim What if tab left with RC4b (its levers are Probability's Action Items tray): its old address lands on Probability.
    expect(parseHash('#/retirement/analysis/what-if')).toEqual({ module: 'retirement', page: 'analysis', tab: 'probability' })
    expect(parseHash('#/retirement')).toEqual({ module: 'retirement', page: 'analysis', tab: 'probability' })
    // Net Worth is Profile's first page; Goals and Expenses arrived with RC13b, and the interim facts page left with it:
    // its old address lands on Net Worth.
    expect(parseHash('#/profile/net-worth')).toEqual({ module: 'profile', page: 'net-worth' })
    expect(parseHash('#/profile/goals')).toEqual({ module: 'profile', page: 'goals' })
    expect(parseHash('#/profile/expenses')).toEqual({ module: 'profile', page: 'expenses' })
    // Blueprint (RC15), then Notes, B9's own; Blueprint's folder tabs are the page's own state, so a tab in the address lands on it.
    expect(parseHash('#/profile/blueprint')).toEqual({ module: 'profile', page: 'blueprint' })
    expect(parseHash('#/profile/blueprint/goals')).toEqual({ module: 'profile', page: 'blueprint' })
    expect(navModules().find((m) => m.id === 'profile')!.pages.map((p) => p.id)).toEqual(['net-worth', 'goals', 'income', 'savings', 'expenses', 'family', 'blueprint', 'notes'])
    expect(parseHash('#/profile/facts')).toEqual({ module: 'profile', page: 'net-worth' })
    expect(parseHash('#/retirement/cash-flows/extra/parts')).toEqual({ module: 'retirement', page: 'cash-flows' })
  })

  it('a hash naming no module with a screen is not a shell address', () => {
    expect(parseHash('')).toBeNull()
    expect(parseHash('#')).toBeNull()
    expect(parseHash('#/insurance/plan')).toBeNull()
    expect(parseHash('#section-2')).toBeNull()
  })

  it('a hash names the page and nothing else: no figure, no name, no plan data', () => {
    for (const r of ROUTE_ROWS) expect(routeHash(routeOf(r))).toMatch(/^#\/[a-z-]+\/[a-z-]+(\/[a-z-]+)?$/)
    expect(parseHash(routeHash(LANDING))).toEqual(LANDING)
  })

  it('the door lands on Dashboard → Snapshot (RC3)', () => {
    expect(LANDING).toEqual({ module: 'dashboard', page: 'snapshot' })
    expect(rowFor(LANDING)!.screen).toBe('snapshot')
    expect(parseHash('#/dashboard')).toEqual(LANDING)
  })
})
