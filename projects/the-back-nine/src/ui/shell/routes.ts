/**
 * src/ui/shell/routes.ts: the shell's one route table (plan docs/plans/6-rightcapital-ui-plan.md, section 3.1,
 * "Routing" and "No dead tabs"). Pure: no React, no history, no DOM.
 *
 * A route is a module (the top bar's word), a page (the sub-nav's word) and, where the page has folder tabs, a tab.
 * Each row of {@link ROUTE_ROWS} is one screen that exists; a module, page or tab shows only when a row names it, so
 * no nav word ever leads to nothing. Each screen unit adds its rows here.
 *
 * The route is mirrored to the address's hash (`#/retirement/analysis/probability`) by IntakeApp. The hash names the page
 * and nothing else: no plan data ever rides in it.
 */
import { copy } from '../copy'

/** The top bar's modules, in RightCapital's order (ref 1.2). A module shows only when a row names it. */
export const MODULE_ORDER = ['dashboard', 'investment', 'retirement', 'tax', 'estate', 'profile'] as const
/** The top bar's modules, plus Settings (RC18): the gear's page, never a module word in the bar (no row of its module
 *  is in `MODULE_ORDER`, so `navModules` never lists it), reached by the gear and by its own address. Summary, the page he prints, is the same: the lock menu and Snapshot reach it. */
export type ModuleId = (typeof MODULE_ORDER)[number] | 'settings' | 'summary'

/** The screens the shell can draw. RC3's Snapshot, RC4's Probability (with its Action Items tray, RC4b), RC7's
 *  Confidence (Analysis's second folder tab, a route of its own like Probability) and RC6's Cash
 *  Flows (its Summary and Accounts folder tabs are the page's own state, not routes), RC8's Tax Strategies (its four
 *  folder tabs the page's own state too), RC9's Social Security (its Comparison and Summary tabs the same) and RC10's Health
 *  Care are rebuilt, RC11's Stress Test is new (RightCapital's slot, between Analysis and Social Security), and RC12 adds Investment's Asset Allocation and Tax Allocation; RC13a adds Profile's Net Worth, Income, Savings and
 *  Family, and RC13b its Goals and Expenses (RightCapital's order, ref 1.2), every saved fact in a drawer of theirs: the
 *  workbench room's facts page, the last interim tab, is gone. RC18 adds Settings, the gear's page (no module word: the gear
 *  reaches it). RC15 adds Profile's Blueprint, and RC16 Dashboard's Balance Sheet. RC17 adds Analysis's Comparisons, Savings
 *  and Retirement Details tabs, routes of their own like Probability's (RightCapital's order; Savings is
 *  'analysis-savings', since Profile's Savings page is 'profile-savings'). */
export type ScreenId =
  | 'snapshot'
  | 'balance-sheet'
  | 'cash-cushion'
  | 'past-spending'
  | 'probability'
  | 'confidence'
  | 'comparisons'
  | 'analysis-savings'
  | 'retirement-details'
  | 'cash-flows'
  | 'social-security'
  | 'tax-strategies'
  | 'tax-estimate'
  | 'health-care'
  | 'stress-test'
  | 'asset-allocation'
  | 'single-stocks'
  | 'tax-allocation'
  | 'allocation-path'
  | 'holdings'
  | 'estate-flowchart'
  | 'profile-net-worth'
  | 'profile-goals'
  | 'profile-income'
  | 'profile-savings'
  | 'profile-expenses'
  | 'profile-family'
  | 'profile-blueprint'
  | 'profile-notes'
  | 'settings'
  | 'summary'

export interface RouteRow {
  readonly module: ModuleId
  readonly page: string
  readonly pageLabel: string
  /** The page's folder tab, where the page has them. */
  readonly tab?: string
  readonly tabLabel?: string
  readonly screen: ScreenId
  /** The screen's own heading. */
  readonly title: string
}

export interface Route {
  readonly module: ModuleId
  readonly page: string
  readonly tab?: string
}

/** The words for each module a row can name. A module with a row and no word here is a test failure. */
export const MODULE_LABELS: Readonly<Partial<Record<ModuleId, string>>> = {
  dashboard: copy.shellModuleDashboard,
  investment: copy.shellModuleInvestment,
  retirement: copy.shellModuleRetirement,
  tax: copy.shellModuleTax,
  estate: copy.shellModuleEstate,
  profile: copy.shellModuleProfile,
}

/** Every screen that exists, each module's pages in RightCapital's order (ref 1.2). */
export const ROUTE_ROWS: readonly RouteRow[] = [
  { module: 'dashboard', page: 'snapshot', pageLabel: copy.shellPageSnapshot, screen: 'snapshot', title: copy.shellPageSnapshot },
  // RC16: Balance Sheet beside Snapshot (its Current, Details and History folder tabs are the page's own state, not routes).
  { module: 'dashboard', page: 'balance-sheet', pageLabel: copy.shellPageBalanceSheet, screen: 'balance-sheet', title: copy.shellPageBalanceSheet },
  // Cash Cushion, where RightCapital's Liquidity tab sits: after Balance Sheet.
  { module: 'dashboard', page: 'cash-cushion', pageLabel: copy.shellPageCashCushion, screen: 'cash-cushion', title: copy.shellPageCashCushion },
  { module: 'dashboard', page: 'past-spending', pageLabel: copy.shellPagePastSpending, screen: 'past-spending', title: copy.shellPagePastSpending },
  // RC12: Investment's two pages (its Summary and Detail folder tabs are Asset Allocation's own state, not routes).
  { module: 'investment', page: 'asset-allocation', pageLabel: copy.shellPageAssetAllocation, screen: 'asset-allocation', title: copy.shellPageAssetAllocation },
  // Single Stocks, where RightCapital's Concentration tab sits: after Asset Allocation, before Tax Allocation.
  { module: 'investment', page: 'single-stocks', pageLabel: copy.shellPageSingleStocks, screen: 'single-stocks', title: copy.shellPageSingleStocks },
  { module: 'investment', page: 'tax-allocation', pageLabel: copy.shellPageTaxAllocation, screen: 'tax-allocation', title: copy.shellPageTaxAllocation },
  // The shifting mix build: RightCapital's second Investment tab; here it sits after Tax Allocation.
  { module: 'investment', page: 'allocation-path', pageLabel: copy.shellPageAllocationPath, screen: 'allocation-path', title: copy.shellPageAllocationPath },
  // Holdings, RightCapital's last Investment tab: one table of every holding.
  { module: 'investment', page: 'holdings', pageLabel: copy.shellPageHoldings, screen: 'holdings', title: copy.shellPageHoldings },
  {
    module: 'retirement',
    page: 'analysis',
    pageLabel: copy.shellPageAnalysis,
    tab: 'probability',
    tabLabel: copy.probabilityTab,
    screen: 'probability',
    title: copy.analysisTitle,
  },
  {
    module: 'retirement',
    page: 'analysis',
    pageLabel: copy.shellPageAnalysis,
    tab: 'confidence',
    tabLabel: copy.confidenceTab,
    screen: 'confidence',
    title: copy.analysisTitle,
  },
  // RC17: the folder tabs in RightCapital's order (Probability, Confidence, Comparisons, Savings, Retirement Details).
  { module: 'retirement', page: 'analysis', pageLabel: copy.shellPageAnalysis, tab: 'comparisons', tabLabel: copy.comparisonsTab, screen: 'comparisons', title: copy.analysisTitle },
  { module: 'retirement', page: 'analysis', pageLabel: copy.shellPageAnalysis, tab: 'savings', tabLabel: copy.analysisSavingsTab, screen: 'analysis-savings', title: copy.analysisTitle },
  {
    module: 'retirement',
    page: 'analysis',
    pageLabel: copy.shellPageAnalysis,
    tab: 'retirement-details',
    tabLabel: copy.retirementDetailsTab,
    screen: 'retirement-details',
    title: copy.analysisTitle,
  },
  { module: 'retirement', page: 'stress-test', pageLabel: copy.shellPageStressTest, screen: 'stress-test', title: copy.shellPageStressTest },
  { module: 'retirement', page: 'social-security', pageLabel: copy.shellPageSocialSecurity, screen: 'social-security', title: copy.shellPageSocialSecurity },
  { module: 'retirement', page: 'health-care', pageLabel: copy.shellPageHealthCare, screen: 'health-care', title: copy.shellPageHealthCare },
  { module: 'retirement', page: 'cash-flows', pageLabel: copy.shellPageCashFlows, screen: 'cash-flows', title: copy.shellPageCashFlows },
  { module: 'tax', page: 'strategies', pageLabel: copy.shellPageTaxStrategies, screen: 'tax-strategies', title: copy.shellPageTaxStrategies },
  // RightCapital puts Tax Estimate first; here it is second, so the Tax word still lands on the recommendation.
  { module: 'tax', page: 'estimate', pageLabel: copy.shellPageTaxEstimate, screen: 'tax-estimate', title: copy.shellPageTaxEstimate },
  // Estate, between Tax and Profile as RightCapital has it: its Flow tab alone.
  { module: 'estate', page: 'flowchart', pageLabel: copy.shellPageEstateFlowchart, screen: 'estate-flowchart', title: copy.shellPageEstateFlowchart },
  // RC13a and RC13b: Profile's pages in RightCapital's order (Net Worth · Goals · Income · Savings · Expenses · Family).
  { module: 'profile', page: 'net-worth', pageLabel: copy.shellPageNetWorth, screen: 'profile-net-worth', title: copy.shellPageNetWorth },
  { module: 'profile', page: 'goals', pageLabel: copy.shellPageGoals, screen: 'profile-goals', title: copy.shellPageGoals },
  { module: 'profile', page: 'income', pageLabel: copy.shellPageIncome, screen: 'profile-income', title: copy.shellPageIncome },
  { module: 'profile', page: 'savings', pageLabel: copy.shellPageSavings, screen: 'profile-savings', title: copy.shellPageSavings },
  { module: 'profile', page: 'expenses', pageLabel: copy.shellPageExpenses, screen: 'profile-expenses', title: copy.shellPageExpenses },
  { module: 'profile', page: 'family', pageLabel: copy.shellPageFamily, screen: 'profile-family', title: copy.shellPageFamily },
  // RC15: Blueprint, the last of RightCapital's pages in Profile. Its three folder tabs are the page's own state, not routes.
  { module: 'profile', page: 'blueprint', pageLabel: copy.shellPageBlueprint, screen: 'profile-blueprint', title: copy.shellPageBlueprint },
  // Notes (lane-i): B9's own page, his words about the plan.
  { module: 'profile', page: 'notes', pageLabel: copy.shellPageNotes, screen: 'profile-notes', title: copy.shellPageNotes },
  // RC18: the gear's page. Its folder tabs are the page's own state, not routes (as Cash Flows' and Tax Strategies' are).
  { module: 'settings', page: 'plan', pageLabel: copy.settingsTitle, screen: 'settings', title: copy.settingsTitle },
  // Lane paper: the one page he can print. Never a nav word; the lock menu, beside the backup, and Snapshot open it.
  { module: 'summary', page: 'plan', pageLabel: copy.shellPageSummary, screen: 'summary', title: copy.shellPageSummary },
]

/** The home: setup's end, a reopened vault and every dev seed land on Dashboard → Snapshot (RC4; RC3's door landed here). */
export const LANDING: Route = { module: 'dashboard', page: 'snapshot' }

export const routeEquals = (a: Route, b: Route): boolean => a.module === b.module && a.page === b.page && a.tab === b.tab
const sameRoute = routeEquals

/** The route of the first row showing `screen` (every screen has exactly one row). */
export function routeOfScreen(screen: ScreenId, rows: readonly RouteRow[] = ROUTE_ROWS): Route {
  const row = rows.find((r) => r.screen === screen)
  if (row === undefined) throw new Error(`routes: no row shows ${screen}`)
  return routeOf(row)
}

/** The route a row is. */
export const routeOf = (row: RouteRow): Route => (row.tab === undefined ? { module: row.module, page: row.page } : { module: row.module, page: row.page, tab: row.tab })

/** The row a route names, or undefined. */
export function rowFor(route: Route, rows: readonly RouteRow[] = ROUTE_ROWS): RouteRow | undefined {
  return rows.find((r) => sameRoute(routeOf(r), route))
}

/** The hash a route is mirrored to: `#/module/page` or `#/module/page/tab`. */
export function routeHash(route: Route): string {
  return `#/${route.module}/${route.page}${route.tab === undefined ? '' : `/${route.tab}`}`
}

/**
 * The route a hash names. An exact row wins; a known page with an unknown tab lands on that page's first tab; a known
 * module with an unknown page (or one whose page has no screen yet) lands on the module's first page. A hash that names
 * no module with a screen is not a shell address: `null`.
 */
export function parseHash(hash: string, rows: readonly RouteRow[] = ROUTE_ROWS): Route | null {
  const parts = hash.replace(/^#\/?/, '').split('/').filter((p) => p !== '')
  const [module, page, tab] = parts
  if (module === undefined) return null
  const inModule = rows.filter((r) => r.module === module)
  const first = inModule[0]
  if (first === undefined) return null
  const onPage = inModule.filter((r) => r.page === page)
  const exact = onPage.find((r) => r.tab === tab)
  if (exact !== undefined && parts.length <= 3) return routeOf(exact)
  return routeOf(onPage[0] ?? first)
}

export interface NavPage {
  readonly id: string
  readonly label: string
  /** The page's first screen: where its sub-nav word goes. */
  readonly route: Route
}

export interface NavModule {
  readonly id: ModuleId
  readonly label: string
  /** The module's first page: where its top-bar word goes. */
  readonly route: Route
  readonly pages: readonly NavPage[]
}

/** The top bar's modules and each one's pages: only those a row names, in RightCapital's order. */
export function navModules(rows: readonly RouteRow[] = ROUTE_ROWS, labels: Readonly<Partial<Record<ModuleId, string>>> = MODULE_LABELS): readonly NavModule[] {
  const out: NavModule[] = []
  for (const id of MODULE_ORDER) {
    const inModule = rows.filter((r) => r.module === id)
    const first = inModule[0]
    if (first === undefined) continue
    const label = labels[id]
    if (label === undefined) throw new Error(`routes: the ${id} module has a screen and no word`)
    const pages: NavPage[] = []
    for (const row of inModule) {
      if (pages.some((p) => p.id === row.page)) continue
      pages.push({ id: row.page, label: row.pageLabel, route: routeOf(row) })
    }
    out.push({ id, label, route: routeOf(first), pages })
  }
  return out
}
