import { expect, type Page } from '@playwright/test'
import { test, byGateYear, REAL, REAL_DPR, PHONE, PHONE_DPR, gotoSeedFinal, settleLayout } from './reviewSurface'
import { hcAudit, hcFloorPx, hcMarkFailures, hcMarks, hcTextFailures } from './hcTextAudit'
import { copy, slots } from '../src/ui/copy'

/**
 * The RECOMMENDATION chart-text gate (`verify:fit:rv`, playwright.fit-rv.config.ts), rewritten for Act 6 · RC8 (plan
 * docs/plans/6-rightcapital-ui-plan.md, section 5.2's row for this harness: "rewritten on Tax Strategies (Summary bars,
 * the Winner card's hero), same serialized harness and job"). It stays on its own SERIALIZED harness because its subject
 * exists only after a full-precision worker solve (insight 121: CPU-bound solves beside the fit arms would starve them).
 *
 * WHAT IT DRIVES. `?seed=surplus`, the over-funded household whose solve commits a RECOMMENDED payload with a real
 * leave-more delta: Tax → Tax Strategies, "Leave more behind" on the page's own radio, Find, Calculating, then the Winner
 * card, polled for up to its seed's COMMITTED_LOCKUP_MS. A held card, or the no-change register, is a RED, never a skip: the gate
 * exists to read the hero's figure and the Summary bars, and a seed that stops committing one must be re-picked.
 *
 * WHAT IT AUDITS, at PHONE (the narrowest box: the two bars' printed figures sit closest) and REAL (his window):
 *  - the Winner card's hero: present, in the goal's words with its figure ("~$X more left to your heirs"), drawn at or
 *    above the clone's leaf floor (`--text-axis`), inside its card and the page, and never cut (no box hides its overflow);
 *    the check is new, so a shrunk-hero plant must red it once (the planted-fail discipline, insights 016/029);
 *  - the Summary bars (Highcharts' DOM, `hcTextAudit.ts`): the metric's name, each bar's printed figure and the legend
 *    present, visible, unclipped and at the floor; and the marks oracles: no printed figure over a bar or over the other
 *    figure, nothing past the chart's frame (RC8's look found the two figures overprinting each other on the phone).
 */

/** The committed solve's own wait, per seed: a guard against a hang, never a speed target. CI's machines differ by almost
 *  two to one for the same code, so each budget is read off the slowest one seen. Re-read the `[rv-lockup]` lines after
 *  any roster growth.
 *  - `surplus`: re-budgeted 2026-10-04 from CI's `[rv-lockup]` lines on the pooled v9 build (worst arm 175.2 s; 218.7 s
 *    at `a5f15bac`, run 47082426432).
 *  - `health` (2026-12-03): its first CI run (`a5f15bac`) ran past the shared 360 s on both tries. Its first CI
 *    `[rv-lockup]` reading, 332.1 s (`bb717433`, run 47111131980), came beside `surplus`'s 115 s, a ratio of 2.9; on
 *    the slowest runner seen (`surplus` 218.7 s) that scales to about 630 s, so 1,500 s stays about 2× the worst.
 *  - `tablewidest` (2026-12-19, someone still working): 155.3 s alone on the 20-thread laptop, 865.8 s on CI
 *    (`db896f83f`, run 50465109598). Re-budgeted 2026-12-23 from 1,800 s: ten CI readings from that day ran 834, 868, 886,
 *    1,045, 1,393, 1,456, 1,507, 1,515, 1,596 and 1,625 s. The slowest, 8% slower (what retired income paying its own
 *    bills adds to `simulate()`, at most), is 1,755 s, and 2,400 s leaves a third over that. No setting of the test makes
 *    the arm cheaper: the real pooled search, start to end, is what it proves. */
const COMMITTED_LOCKUP_MS: Readonly<Record<string, number>> = { surplus: 360_000, health: 1_500_000, tablewidest: 2_400_000 }
const lockupMs = (seed: string): number => {
  const ms = COMMITTED_LOCKUP_MS[seed]
  if (ms === undefined) throw new Error(`?seed=${seed} has no measured lockup budget: measure its [rv-lockup] on CI first`)
  return ms
}

const ARMS = [
  { name: 'PHONE', use: { viewport: PHONE, deviceScaleFactor: PHONE_DPR, isMobile: true, hasTouch: true } },
  { name: 'REAL', use: { viewport: REAL, deviceScaleFactor: REAL_DPR } },
] as const

/** A seed (default `?seed=surplus`) to its Winner card under a goal (default "Leave more behind"). */
async function gotoWinner(page: Page, seed = 'surplus', goal: string = copy.goalLeaveMoreLabel): Promise<void> {
  await gotoSeedFinal(page, seed)
  const modules = page.getByRole('navigation', { name: copy.shellModulesLabel })
  if (await modules.isVisible()) await modules.getByRole('link', { name: copy.shellModuleTax, exact: true }).click()
  else {
    await page.getByRole('button', { name: copy.shellMenuOpen, exact: true }).click()
    const menu = page.getByRole('dialog', { name: copy.shellMenuTitle })
    await menu.getByRole('link', { name: copy.shellPageTaxStrategies, exact: true }).click()
    await expect(menu).toHaveCount(0)
  }
  await expect(page.locator('main.result[data-shell-screen="tax-strategies"]'), 'Tax Strategies never showed').toBeAttached()
  const radio = page.getByRole('radio', { name: new RegExp(goal) })
  await radio.check()
  await expect(radio, 'the goal radio did not commit').toBeChecked()
  await page.getByRole('button', { name: copy.taxStratFind, exact: true }).click()
  await expect(page.locator('[data-calculating]'), 'Calculating never showed (a refusal would land at once here)').toBeVisible()
  const pendingAt = Date.now()
  await expect(page.locator('[data-winner], [data-notice="held"]'), 'no Winner card after the full-precision solve').toBeVisible({ timeout: lockupMs(seed) })
  // THE RE-BUDGET INSTRUMENT: CI's reporters print no per-test time on a green run, so this line is the measurement.
  const lockupS = (Date.now() - pendingAt) / 1000
  const arm = test.info().titlePath.at(-2) ?? test.info().title
  console.log(`[rv-lockup] ${arm}: ${lockupS.toFixed(1)} s of the ${lockupMs(seed) / 1000} s budget`)
  await expect(page.locator('[data-winner="active"]'), `?seed=${seed} produced no ACTIVE Winner card (a hold, or the no-change register): this gate has no figure to read; re-pick the seed`).toHaveCount(1)
  await settleLayout(page)
}

type HeroRead = { readonly text: string; readonly fontPx: number; readonly inCard: boolean; readonly inPage: boolean; readonly cut: string }

async function readHero(page: Page): Promise<HeroRead> {
  return page.locator('[data-winner-hero]').evaluate((el) => {
    const r = el.getBoundingClientRect()
    const card = el.closest('[data-winner]')!.getBoundingClientRect()
    let cut = ''
    for (let n: Element | null = el; n !== null && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n)
      const hides = (v: string) => v === 'hidden' || v === 'clip'
      if ((hides(cs.overflowX) && n.scrollWidth > n.clientWidth + 1) || (hides(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) || cs.textOverflow === 'ellipsis') {
        cut = `${n.tagName.toLowerCase()}.${(n.getAttribute('class') ?? '').slice(0, 40)}`
        break
      }
    }
    return {
      text: (el.textContent ?? '').trim(),
      fontPx: parseFloat(getComputedStyle(el).fontSize),
      inCard: r.left >= card.left - 1 && r.right <= card.right + 1 && r.top >= card.top - 1 && r.bottom <= card.bottom + 1,
      inPage: r.left >= -1 && r.right <= document.documentElement.clientWidth + 1,
      cut,
    }
  })
}

function heroFailures(h: HeroRead, floor: number): string[] {
  const out: string[] = []
  if (!/^~\$[\d,]+ more left to your heirs$/.test(h.text)) out.push(`words: the hero reads "${h.text}", not the leave-more hero with its figure`)
  if (h.fontPx < floor - 0.01) out.push(`shrunk: the hero renders at ${h.fontPx}px, under the ${floor}px floor`)
  if (!h.inCard) out.push('clipped: the hero leaves its card')
  if (!h.inPage) out.push('clipped: the hero leaves the page')
  if (h.cut !== '') out.push(`clipped: ${h.cut} hides the hero's overflow`)
  return out
}

for (const arm of ARMS) {
  test.describe(`Recommendation chart text — ${arm.name} (${arm.use.viewport.width}×${arm.use.viewport.height})`, () => {
    test.use({ ...arm.use, reducedMotion: 'reduce' })

    test('the Winner card’s hero and the Summary bars: readable, inside their boxes, never overprinting — and the hero audit bites', async ({ page }) => {
      await gotoWinner(page)
      const floor = await hcFloorPx(page)
      expect(floor, 'the --text-axis token did not resolve').toBeGreaterThanOrEqual(12)

      // THE HERO.
      expect(heroFailures(await readHero(page), floor), `${arm.name}: the Winner card’s hero`).toEqual([])
      // The plant, on the node itself: a shrunk hero must red the floor oracle with its own message, then come back.
      await page.locator('[data-winner-hero]').evaluate((el) => (el as HTMLElement).style.setProperty('font-size', '8px'))
      expect(heroFailures(await readHero(page), floor).some((f) => f.startsWith('shrunk:')), `${arm.name}: the planted 8px hero went unseen — the hero audit is vacuous`).toBe(true)
      await page.locator('[data-winner-hero]').evaluate((el) => (el as HTMLElement).style.removeProperty('font-size'))
      expect(heroFailures(await readHero(page), floor), `${arm.name}: the hero after the plant`).toEqual([])

      // THE SUMMARY BARS.
      await page.getByRole('tab', { name: copy.taxStratTabSummary }).click()
      await expect(page.locator('[data-chart="tax-summary"] .highcharts-series-group'), 'the Summary bars never drew').toBeAttached({ timeout: 30_000 })
      await page.locator('[data-summary-chart]').evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
      const figures = (await page.locator('[data-chart="tax-summary"] .highcharts-data-label text').allTextContents()).map((t) => t.trim())
      expect(figures, `${arm.name}: two printed figures, one per bar`).toHaveLength(2)
      for (const f of figures) expect(f, `${arm.name}: a bar prints "${f}", not a ~$ figure`).toMatch(/^~\$[\d.,]+(mm|k)?$/)
      const text = hcTextFailures(await hcAudit(page, '[data-chart="tax-summary"]', '[data-summary-chart]'), floor, {
        texts: [copy.taxStratMetricLeaveMore, copy.recVizWithLabel, copy.recVizWithoutLabel, ...figures],
        counts: { 'data-label': 2, 'legend-item': 2, 'axis-label': 3 },
      })
      expect(text, `${arm.name}: the Summary bars’ text`).toEqual([])
      expect(hcMarkFailures(await hcMarks(page, '[data-chart="tax-summary"]', '[data-summary-chart]')), `${arm.name}: the Summary bars’ marks`).toEqual([])
    })
  })
}

/**
 * THE NO-CONVERSION HINGE at his window (council wf_be96737b-9a7, 2026-12-03). `?seed=health` under "Leave more
 * behind" is where solver 18's demotion fires against a plan in ANOTHER order (`grid:proportional:0`) with the
 * winner's own twin ranked below it, so the card prints the longest hinge branch (three lines at 1440×731). Since gap
 * 6's U12 (`e3bfdcf7`, solver 20: the 2027 marketplace limit and table) that plan is the RUNNER-UP itself (it and
 * `grid:bracket-fill:15335`, tied for second at the 2026-12-02 crown read, swapped), so the branch was the runner-up
 * form; since solver 27 (b9-cloud-24: the bracket-fill rails count the post-fill draw's gain, so that candidate's
 * marketplace years keep the discount the old rail lost) `grid:bracket-fill:15335` is the runner-up again and the
 * no-conversion plan ranks third, so the branch was the other-order form, ranked (the winner's twin below it). Since solver 31 (2026-12-19, medical costs
 * outgrow prices) the form is the same and the plan that converts nothing is the low-tax-room one (`grid:bracket-fill:0`). No other
 * arm reads it: RC8's Winner-card fit arm drives `surplus`, where no demotion fires, and the first build of this line
 * pushed the card 8 px past the first frame unseen. The arm pins the branch's words through the shipped slot, the
 * line inside its card, and the whole card inside the first frame (the one-frame law).
 */
test.describe(`Recommendation chart text — the no-conversion hinge on ?seed=health (${REAL.width}×${REAL.height})`, () => {
  test.use({ viewport: REAL, deviceScaleFactor: REAL_DPR, reducedMotion: 'reduce' })

  test('“A close call” names the plan that converts nothing and the order it must not be confused with; the whole card stays in the first frame', async ({ page }) => {
    // The config's 900 s per test is under this seed's solve budget on CI: the budget plus five minutes for the rest.
    test.setTimeout(lockupMs('health') + 300_000)
    await gotoWinner(page, 'health')
    const grade = page.locator('[data-winner-grade]')
    await expect(grade.locator('p').first(), 'the grade word').toContainText(copy.recommendGradeCoinFlip)
    // Which order the plan that converts nothing takes is the search's own result, so it goes by the seeds' build year: built in 2027
    // it is the even split (read on 2026-12-29, solver 42). The form of the sentence is the same.
    const convertsNothing = byGateYear<string>({ 2026: copy.leverPolicyBracketFill, 2027: copy.leverPolicyProportional })
    const hinge = slots.recGradeNoteHingeNoConversionOtherOrderRanked(convertsNothing, copy.leverPolicyTaxableFirst)
    console.log(`[rv-hinge] health: the grade block reads ${JSON.stringify(await grade.locator('p').allTextContents())}`)
    await expect(grade.getByText(hinge, { exact: true }), 'the other-order hinge branch, ranked, word for word').toBeVisible()
    const boxes = await page.locator('[data-winner]').evaluate((card, text) => {
      const line = [...card.querySelectorAll('[data-winner-grade] p')].find((p) => (p.textContent ?? '').trim() === text)!
      const r = line.getBoundingClientRect()
      const c = card.getBoundingClientRect()
      return { lineInCard: r.top >= c.top - 1 && r.bottom <= c.bottom + 1 && r.left >= c.left - 1 && r.right <= c.right + 1, cardBottom: c.bottom }
    }, hinge)
    console.log(`[rv-hinge] health: the Winner card's bottom at ${boxes.cardBottom.toFixed(1)} of ${REAL.height}`)
    expect(boxes.lineInCard, 'the hinge line inside its card').toBe(true)
    expect(boxes.cardBottom, 'the whole Winner card inside the first frame').toBeLessThanOrEqual(REAL.height)
  })
})

/**
 * SOMEONE STILL WORKING, at his window. `?seed=tablewidest` (the longest names, a 13-year Roth plan that starts when work
 * stops, the three-line strategy sentence and the two-line hinge) is the fullest card a working couple reads. Its first
 * look ran 89 px past the frame. The one browser run of the pooled search, and of the dates run again with its pick, on a
 * working plan.
 */
test.describe(`Recommendation chart text — someone still working, ?seed=tablewidest (${REAL.width}×${REAL.height})`, () => {
  test.use({ viewport: REAL, deviceScaleFactor: REAL_DPR, reducedMotion: 'reduce' })

  test('the search runs at the year work stops; the whole card stays in the first frame, before and after its dates are checked', async ({ page }) => {
    test.setTimeout(lockupMs('tablewidest') + 600_000)
    await gotoWinner(page, 'tablewidest', copy.goalPayLessTaxLabel)
    const card = page.locator('[data-winner]')
    const bottom = async (): Promise<number> => card.evaluate((el) => el.getBoundingClientRect().bottom)
    await expect(card.locator('[data-winner-hero]')).toContainText(/^~\$[\d,]+ less in tax and health premiums/)
    expect(await bottom(), 'the whole Winner card inside the first frame').toBeLessThanOrEqual(REAL.height)
    await expect(page.locator('[data-footnotes]'), 'the year the figures stop work in').toContainText(/In all these figures, you stop working in 20\d\d/)
    await expect(card.locator('[data-winner-grade]'), 'the pick’s own dates land').toContainText(/With this strategy, /, { timeout: 480_000 })
    await settleLayout(page)
    const after = await bottom()
    console.log(`[rv-working] tablewidest: the Winner card's bottom at ${after.toFixed(1)} of ${REAL.height}`)
    expect(after, 'and after its dates are checked').toBeLessThanOrEqual(REAL.height)
  })
})
