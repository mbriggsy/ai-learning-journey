// @vitest-environment jsdom
// First: the clock is a day in the seeds' own year before any module that reads it loads.
import '@ui/__tests__/pinSeedClock'
/**
 * EVERY PAGE OF A PLAN FOR THE ONE WHO IS LEFT, READ. A real answer from the shipped store and builders, every route the shell
 * has (`ROUTE_ROWS`, so a page added later joins by itself), every folder tab and closed part on it, then every drawer Profile
 * offers: no sentence may speak to two people, name the one left as "on your own" to come, or use a word the plan never uses of
 * the one who passed. The unmarked couple trips it, or it would prove nothing.
 *
 * It can't see: words Highcharts draws itself (jsdom draws no chart), the page that reopens a saved plan, and words for a state
 * these households are not in.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { planForOne } from '@intake/planForOne'
import type { PairDraft, ScenarioDraft } from '@store/memoryModel'
import { appModel } from '../../appModel'
import { DEV_SEEDS } from '../../devSeeds'
import { DrawerFor } from '../../screens/profile/drawerHost'
import { profileStore } from '../../screens/profile/__tests__/profileStore'
import { drawerTargets } from '../../workbench/__tests__/drawerTargets'
import { copy } from '../../copy'
import { ROUTE_ROWS, type Route } from '../routes'
import { RoutedShell } from './routedShell'

afterEach(cleanup)
// jsdom draws no chart, and says so at length.
vi.spyOn(console, 'error').mockImplementation(() => {})
vi.setConfig({ testTimeout: 600_000 })

const TWO =
  /\b(both|each|one|either|neither|first|second|last|other) of you\b|\btwo of you\b|\byou both\b|\byou(’|')?re both\b|\beach person\b|\bper person\b|\bon your own\b|\beveryone still\b|\byour spouse\b|\bwidow|\bsurvivor(?! benefit)|\bdeceased\b|\bdead\b/i

/** What a reader or a screen reader meets under `root`: each element's own words whole, and its spoken attributes. A widest form
 *  held only for height is hidden from both. */
function sentencesOf(root: ParentNode): string[] {
  const out = new Set<string>()
  for (const el of root.querySelectorAll('*')) {
    if (el.closest('[aria-hidden="true"].invisible, script, style') !== null) continue
    for (const a of ['aria-label', 'aria-description', 'title', 'alt', 'placeholder']) {
      const v = el.getAttribute(a)
      if (v !== null && v !== '') out.add(v)
    }
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== '')) out.add(el.textContent!.replace(/\s+/g, ' ').trim())
  }
  return [...out]
}

const settle = async (): Promise<void> => {
  // The lanes of a test's own thread answer in turn, so a page is still once two looks in a row show no work.
  const busy = (): boolean => document.querySelector('[aria-busy="true"]') !== null || [copy.workbenchTableLoading, copy.claimsWaiting, copy.stressWaiting].some((w) => document.body.textContent!.includes(w))
  let still = 0
  for (let i = 0; i < 400 && still < 2; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 5))
    })
    still = busy() ? 0 : still + 1
  }
}

/** Every page of `typed`, its tabs and closed parts pressed once each: what it says, by page. */
async function crawl(typed: ScenarioDraft, tier: 'final' | 'provisional'): Promise<Map<string, string[]>> {
  appModel.update(() => typed)
  await appModel.recompute(tier)
  const live = appModel.getSnapshot()
  const answer = { ...live.answer, tier: 'final' } as typeof live.answer
  if (answer.kind !== 'headline' && answer.kind !== 'date') throw new Error(`no answer: ${answer.kind}`)
  const plan = planForOne(live.draft)
  expect(answer.draft.people).toHaveLength(typed.passed === undefined ? 2 : 1)
  const pages = new Map<string, string[]>()
  for (const row of ROUTE_ROWS) {
    const route: Route = { module: row.module, page: row.page, ...(row.tab !== undefined ? { tab: row.tab } : {}) }
    const at = render(<RoutedShell save={{ kind: 'none' }} snapshot={{ ...live, answer, draft: plan }} typedDraft={live.draft} model={appModel} wallCalendarYear={plan.startCalendarYear} initialRoute={route} />)
    await settle()
    const said = new Set(sentencesOf(document.body))
    const pressed = new Set<string>()
    for (;;) {
      const next = [...document.querySelectorAll<HTMLElement>('main.result [role="tab"], main.result button[aria-expanded="false"]')].find((b) => {
        const k = `${b.getAttribute('role')} ${b.textContent} ${b.getAttribute('aria-label')}`
        // A folder tab that is a route of its own is another row's.
        return !pressed.has(k) && b.getAttribute('aria-haspopup') === null
      })
      if (next === undefined || pressed.size > 40) break
      pressed.add(`${next.getAttribute('role')} ${next.textContent} ${next.getAttribute('aria-label')}`)
      await act(async () => {
        fireEvent.click(next)
      })
      await settle()
      for (const s of sentencesOf(document.body)) said.add(s)
    }
    pages.set(`${row.module}/${row.page}${row.tab === undefined ? '' : `/${row.tab}`}`, [...said])
    at.unmount()
  }
  for (const target of drawerTargets(typed)) {
    const { model } = profileStore(typed)
    render(<DrawerFor target={target} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    pages.set(`drawer ${JSON.stringify(target)}`, sentencesOf(document.body))
    cleanup()
  }
  if (process.env.CRAWL_OUT !== undefined) (await import('node:fs')).writeFileSync(process.env.CRAWL_OUT, [...pages].map(([p, t]) => `## ${p}\n${t.join('\n')}`).join('\n'))
  return pages
}

const tripped = (pages: Map<string, string[]>): string[] => [...pages].flatMap(([page, said]) => said.filter((s) => TWO.test(s)).map((s) => `${page}: ${s.slice(0, 260)}`))
const passed = (d: PairDraft, personIndex: 0 | 1, year: number, started: boolean): ScenarioDraft => ({ ...d, passed: { personIndex, year, started } })

/** `dateguardrails` with the one who works typed second, and the marketplace price of one person entered since. */
const styledSecond = ((): ScenarioDraft => {
  const d = DEV_SEEDS.dateguardrails
  const flip = <T extends { readonly ownerIndex: number }>(x: T): T => ({ ...x, ownerIndex: 1 - x.ownerIndex })
  const pair = <T,>(l: readonly T[] | undefined): readonly T[] | undefined => (l === undefined ? undefined : [l[1]!, l[0]!])
  const { workingYearInvestmentByPerson: invest, ...health } = d.health
  return {
    ...d,
    people: [d.people[1], d.people[0]],
    enteredAccounts: d.enteredAccounts.map(flip),
    incomeStreams: d.incomeStreams.map((s) => flip(s as typeof s & { ownerIndex: number })),
    ...(d.medicareExtrasByPerson !== undefined ? { medicareExtrasByPerson: pair(d.medicareExtrasByPerson) } : {}),
    health: { ...health, ...(invest !== undefined ? { workingYearInvestmentByPerson: pair(invest) } : {}), enrolledPremiumMonthlyToday: 900, slcspMonthlyToday: 850 },
    passed: { personIndex: 0, year: 2025, started: false, savedSince: { health: { enrolledPremiumMonthlyToday: 1_800, slcspMonthlyToday: 1_700 } } },
  } as ScenarioDraft
})()

describe('no page of a plan for one speaks to two people', () => {
  it.each([
    ['both retired, the second passed the year before', DEV_SEEDS.passed, 'final'],
    ['both retired, the first passed in the plan’s first year', passed(DEV_SEEDS.retired, 0, 2026, true), 'final'],
    ['the one left still works, the other passed in the plan’s first year', passed(DEV_SEEDS.date65, 1, 2026, true), 'provisional'],
['the one left still works, typed second, on Guardrails, the price for one entered', styledSecond, 'provisional'],
  ] as const)('%s', async (_name, draft, tier) => {
    const pages = await crawl(draft, tier)
    for (const [page, said] of pages) expect(said.join(' ').length, `${page} says something`).toBeGreaterThan(40)
    expect(tripped(pages)).toEqual([])
  })

  it('the same couple, unmarked, trips it on page after page', async () => {
    const pages = await crawl(DEV_SEEDS.retired, 'provisional')
    expect(new Set(tripped(pages).map((t) => t.split(':')[0])).size).toBeGreaterThan(10)
  })
})
