/**
 * Social Security, Health Care, Tax, Settings and reopening on a plan for the one of a couple who is left (lane-op-b). The
 * figures here are worked by hand from the statutes, for the first person of the plan passed and for the second.
 */
import { describe, expect, it } from 'vitest'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import { simulate } from '@engine/simulate'
import { buildSpineParams } from '@intake/intakeMap'
import { homeSaleReadBack } from '@intake/oneTimeInflow'
import { planForOne } from '@intake/planForOne'
import type { OneTimeHomeSale } from '@shared/model'
import type { ModelAnswer, PairDraft, PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { planClockAnchor } from '../bandAnnotations'
import { DEV_SEEDS } from '../devSeeds'
import { composeHealthSheet, type HealthSheetView } from '../healthSheetChrome'
import type { RunRows } from '../screens/retirement/cashFlowsView'
import { healthCareView } from '../screens/retirement/healthCareView'
import { claimsSettledView, claimsSteps, claimStrategies } from '../screens/retirement/socialSecurityView'
import { lineText, SETTINGS_TABS, settingsRows } from '../screens/settings/settingsView'
import { form1040View } from '../screens/tax/form1040View'
import { taxEstimateView } from '../screens/tax/taxEstimateView'
import { detailsView } from '../screens/tax/taxRunsView'
import { tableRunFor } from '../workbench/tableRun'

/** `retired`'s couple with `left` and `late` in the two places, `late` first or second. */
function marked(late: 0 | 1, left: Partial<PersonDraft>, lates: Partial<PersonDraft>, passed: object = {}, more: Partial<ScenarioDraft> = {}): ScenarioDraft {
  const base = DEV_SEEDS.retired as PairDraft
  const l = { ...base.people[0], ...left }
  const s = { ...base.people[1], ...lates }
  return {
    ...base,
    ...more,
    people: late === 1 ? [l, s] : [s, l],
    enteredAccounts: base.enteredAccounts.map((a) => ({ ...a, ownerIndex: late === 1 ? 0 : 1 })),
    passed: { personIndex: late, year: 2025, started: false, ...passed },
  } as ScenarioDraft
}
// 68 in 2026, own full benefit $12,000 started at 62. Born in 1958, full retirement age is 66 and 8 months: 56 months early
// takes 36 × 5/9% and 20 × 5/12%, 28 1/3% in all (20 CFR 404.410), so $8,600.
const LEFT = { birthYear: 1958, currentAge: 68, pia: 12_000, socialSecurityClaimAge: 62 }
// Passed in 2025 at 64, never started: the full benefit whole (20 CFR 404.338), and the one left is past their own full
// retirement age, so nothing comes off it: $30,000.
const LATE = { name: 'Sam', birthYear: 1961, currentAge: 65, pia: 30_000, socialSecurityClaimAge: 67 }

/** The marketplace price of the one left, entered since. */
const OWN_PRICE = {
  passed: { savedSince: { health: {} } },
  more: { health: { ...DEV_SEEDS.retired.health, enrolledPremiumMonthlyToday: 900, slcspMonthlyToday: 850 } },
}

const choices = (d: ScenarioDraft) => claimStrategies(planForOne(d))
const loading = { kind: 'loading' } as RunRows
const settled = (d: ScenarioDraft): readonly string[] => {
  const c = choices(d)
  if (c.kind !== 'all-claimed') throw new Error(c.kind)
  return claimsSettledView(c.people, loading, null, 0, null, d.socialSecurityCutPct !== undefined, c.survivorLine).lines
}

const TWO = /\b(both|each|one|either|neither|first|second|last|other|two) of you\b|you(’|')?re both|you both|your lifetimes|each person|on your own\b|for two\b|a couple\b|widow|survivor(?! benefit)|deceased|\bdead\b/i

/** What {@link TWO} finds in a page's words, past the share's own sentences, which compare one person with two. */
const foundIn = (words: readonly string[]): string =>
  words.flatMap((w) => TWO.exec(w.replace(/75% of what a couple does|share of spending for two|card you entered for two/g, ''))?.[0] ?? []).join(' | ')
const settingsWords = (d: ScenarioDraft): readonly string[] =>
  SETTINGS_TABS.flatMap((t) => settingsRows(d, false, planClockAnchor(2026, 2026), d)[t]).map((r) => [r.name, ...r.values, ...r.lines.map(lineText), r.door?.label ?? ''].join(' '))

describe.each([0, 1] as const)('a plan for the one left, person %i passed', (late) => {
  it('Social Security: their own benefit and the survivor benefit each by name, never “no benefit” or the small one alone', () => {
    const lines = settled(marked(late, LEFT, LATE))
    expect(lines).toContain('Your own benefit is about $8,600 a year.')
    expect(lines).toContain('The survivor benefit on Sam’s record starts in 2026, at about $30,000 a year. From then on, B9 counts the larger of that and your own benefit.')
    const later = claimStrategies(planForOne(marked(late, LEFT, LATE)), null, 2027)
    expect(later.kind === 'all-claimed' && later.survivorLine).toContain('The survivor benefit on Sam’s record started in 2026, at about $30,000 a year.')
    // No benefit of their own: the page said nobody in the plan had one.
    const none = settled(marked(late, { ...LEFT, pia: 0 }, LATE))
    expect(none[0]).toBe('You have no Social Security benefit of your own, so there is no starting age to choose.')
    expect(none[1]).toBe('The survivor benefit on Sam’s record starts in 2026, at about $30,000 a year.')
    // The plan's own cut takes a tenth off both: $7,740, printed $7,700, and $27,000.
    expect(settled(marked(late, LEFT, LATE, {}, { socialSecurityCutPct: 10 })).join(' ')).toMatch(/own benefit at about \$7,700 a year.*about \$27,000 a year/)
    // Neither record pays: no line, and the page's “none” words.
    expect(choices(marked(late, { ...LEFT, pia: 0 }, { ...LATE, pia: 0 })).kind).toBe('none')
  })

  it('the start: a passing in the plan’s first year waits for January, a named age waits for it, an old one has begun', () => {
    const at = (d: ScenarioDraft) => settled(d).find((l) => l.startsWith('The survivor benefit'))
    expect(at(marked(late, LEFT, LATE, { year: 2026 }))).toContain('starts in 2027, at about $30,000 a year. B9 starts it in the January after a passing.')
    // Passed in 2020: it began in 2021, at 63. Full age for it is 66 and 4 months for a birth in 1958, 40 of the 76 months from
    // 60 were left, and 28.5% × 40/76 is 15%: $25,500, which prints in thousands.
    expect(at(marked(late, LEFT, LATE, { year: 2020 }))).toMatch(/^The survivor benefit on Sam’s record is about \$26,000 a year\. Each year,/)
    // 58 now: it starts at 60, in 2028, at 71.5% of $30,000 (42 U.S.C. 402(q)), $21,450.
    const young = choices(marked(late, { ...LEFT, birthYear: 1968, currentAge: 58, socialSecurityClaimAge: 67 }, LATE, OWN_PRICE.passed, OWN_PRICE.more))
    if (young.kind !== 'choices') throw new Error(young.kind)
    expect(young.fixed).toEqual(['The survivor benefit on Sam’s record starts in 2028, at about $21,000 a year. From then on, B9 counts the larger of that and your own benefit.'])
    const d = planForOne(marked(late, { ...LEFT, birthYear: 1968, currentAge: 58, socialSecurityClaimAge: 67 }, LATE, OWN_PRICE.passed, OWN_PRICE.more))
    expect(claimsSteps(young.strategies[0]!, young.people, 2026, 0, d).steps).toEqual(['You apply for the survivor benefit on Sam’s record at 60, in 2028.', 'You apply for your own Social Security benefit at 67, in 2035.'])
    // Opened after the survivor benefit's own year: it has started, so there is nothing left to apply for.
    expect(claimsSteps(young.strategies[0]!, young.people, 2026, 3, d).steps.join(' ')).not.toContain('survivor benefit')
    expect(young.strategies[0]!.label).toBe('Your plan’s age')
  })

  it('Health Care: what the next surcharge line adds is one person’s, once', () => {
    // The 2028 bill's first step, for one person: Part B's $81.20 at 2028's premium ($224.50 over $202.90) is $89.84, and Part D
    // adds $16.30 (2026 Trustees Report, tables V.E2 and V.E4): $106.14 a month, $1,273.72 a year, over two years of prices at
    // 2.41% is $1,214. The page showed “a year each” and “about $2,400 a year” while both are on it.
    const run = fromWire(runEngine({ ...buildSpineParams(marked(late, LEFT, LATE))!, paths: 200 }, 7, { bandFan: true, survivorConditioned: true, healthReadout: true }))
    if (!run.ok) throw new Error('refused')
    const draft = planForOne(marked(late, LEFT, LATE))
    const readout = run.result.distribution.healthReadout
    const sheet: HealthSheetView = composeHealthSheet(readout, draft, 20_812, undefined)
    const step = sheet.facts.find((f) => f.id === 'step')!
    expect(step.figure).toBe('+~$1,200 a year')
    expect(step.lines.join(' ')).toContain('could add about $1,200 a year.')
    expect(JSON.stringify(sheet)).not.toMatch(TWO)
    const page = healthCareView({
      answer: { kind: 'headline', draft, readout, taxAware: run.result.distribution.taxAware, depletionYears: run.result.distribution.depletionYears },
      steady: loading,
      todayEpochDay: 20_812,
      sincePlanBuilt: 0,
      refiguring: false,
      timeAxis: 'ages',
      estimate: [],
      conversionCounter: { kind: 'none' },
    } as unknown as Parameters<typeof healthCareView>[0])
    if (page.kind !== 'charts') throw new Error(page.words)
    expect(page.people).toBeUndefined()
    expect(JSON.stringify(page)).not.toMatch(TWO)
    expect(page.footnotes.join(' ')).toContain('After a passing, you can ask Social Security to use a newer year’s income.')
    // A care cost of their own is said as theirs, with nobody else to name.
    const care = marked(late, LEFT, LATE, {}, { longTermCareByPerson: [0, 1].map((i) => (i === late ? { kind: 'none' } : { kind: 'home-aide', years: 3, yearlyToday: 60_000 })) as unknown as NonNullable<ScenarioDraft['longTermCareByPerson']> })
    const said = healthCareView({ answer: { kind: 'headline', draft: planForOne(care), readout, taxAware: undefined, depletionYears: [] }, steady: loading, todayEpochDay: 20_812, sincePlanBuilt: 0, refiguring: false, timeAxis: 'ages', estimate: [], conversionCounter: { kind: 'none' } } as unknown as Parameters<typeof healthCareView>[0])
    expect(JSON.stringify(said)).not.toContain('and none for')
  })

  it('a home sold by the year after the passing leaves out $500,000, and later $250,000 (26 U.S.C. 121(b)(4))', () => {
    const sale = (year: number): OneTimeHomeSale => ({ kind: 'homeSale', name: 'Home', year, soldForReal: 900_000, paidDollars: 300_000, amountReal: 0, mainHome: true }) as unknown as OneTimeHomeSale
    const left = (year: number, passed: number): number => {
      const rb = homeSaleReadBack(marked(late, LEFT, LATE, { year: passed }), sale(year))
      expect(rb.survivorGain).toBeUndefined()
      return Math.round(rb.gain.excludedReal * rb.deflator)
    }
    // A gain of $600,000 in 2026.
    expect([left(2026, 2025), left(2026, 2024), left(2027, 2026), left(2028, 2026)]).toEqual([500_000, 250_000, 500_000, 250_000])
  })

  it('Settings: one person’s rows, and the door opens their own card', () => {
    const d = marked(late, LEFT, LATE, {}, {
      spendingStyle: DEV_SEEDS.budgetguardrails.spendingStyle!,
      oneTimeInflows: [{ kind: 'homeSale', name: 'Home', year: 2027, soldForReal: 900_000, paidDollars: 300_000, amountReal: 0, mainHome: true }] as unknown as NonNullable<ScenarioDraft['oneTimeInflows']>,
    })
    const plan = planForOne(d)
    const rows = settingsRows(plan, false, planClockAnchor(2026, 2026), plan)
    expect(foundIn(settingsWords(plan))).toBe('')
    for (const key of ['date', 'datesaved', 'dateguardrails', 'floorceiling'] as const) {
      expect(foundIn(settingsWords(planForOne({ ...DEV_SEEDS[key], passed: { personIndex: late, year: 2026, started: false } }))), key).toBe('')
    }
    const all = SETTINGS_TABS.flatMap((t) => rows[t])
    const row = (seat: string) => all.find((r) => r.seat === seat)
    const words = all.map((r) => [r.name, ...r.values, ...r.lines.map(lineText), r.door?.label ?? ''].join(' '))
    expect(row('medicare-extras')!.values).toHaveLength(1)
    expect(row('outlive-order')).toBeUndefined()
    expect(row('survivor-ss')!.name).toBe('Social Security on Sam’s record')
    expect(row('social-security-cut')!.door).toMatchObject({ target: { kind: 'social-security', index: 1 - late } })
    expect(words.join(' ')).toContain('That is up to $500,000 for a sale by 2026, and up to $250,000 after that.')
    // Saved again since: the share for one steps nothing down.
    const saved = planForOne({ ...d, passed: { ...d.passed!, savedSince: { retirement: {}, working: {}, deductions: {}, health: {} } as never } })
    expect(settingsRows(saved, false, planClockAnchor(2026, 2026), saved).methodology.some((r) => r.seat === 'survivor-ratio')).toBe(false)
  })

  it('Settings: Expenses while you work, still for two, is B9’s figure for one; once that card is saved again, it is what they entered', () => {
    // `date65`'s couple confirmed $78,000; one person's share, 75%, is $58,500.
    const [works, stopped] = DEV_SEEDS.date65.people
    const base: PairDraft = { ...DEV_SEEDS.date65, people: late === 1 ? [works, stopped] : [stopped, works] }
    const passed = { personIndex: late, year: 2025, started: false }
    const own = { kind: 'entered', amountReal: 50_000, entryPeriod: 'year', stateTaxReading: 'unpriced' } as const
    const said = (d: ScenarioDraft): readonly string[] => settingsWords(planForOne(d)).filter((w) => w.includes('$58,500 a year') || w.includes('$50,000 a year'))
    expect(said({ ...base, passed })).toEqual([expect.stringContaining('$58,500 a year, B9’s figure for one person.')])
    expect(said({ ...base, workingYearCost: own, passed: { ...passed, savedSince: { working: {} } } })).toEqual([expect.stringContaining('$50,000 a year. You entered it.')])
  })

  it('Tax: the year of the passing says why it shows one person’s rates, and no other year does', () => {
    const rowsOf = (d: ScenarioDraft): Extract<RunRows, { kind: 'ready' }> => {
      const run = tableRunFor({ kind: 'headline', tier: 'final', draft: planForOne(d), inputKey: 'k' } as unknown as ModelAnswer)
      if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('no steady run')
      const { params, seed, options } = run.views.steady.request
      const res = simulate(params, seed, options)
      if (res.indeterminate || res.infeasible) throw new Error('no rows')
      return { kind: 'ready', rows: res.distribution.ledgerRows ?? [], after: null, meta: run.meta, updating: false, answerKey: 'k' }
    }
    const plan = rowsOf(marked(late, LEFT, LATE, { year: 2026 }))
    const note = 'Sam passed in 2026, so the law lets you file jointly for that year. B9 doesn’t know what Sam was paid that year, so it uses one person’s rates. Your real tax can differ.'
    const estimate = (year: number) => {
      const v = taxEstimateView({ chart: 'rate', year, plan, timeAxis: 'ages', stateClause: null, ownHsaDeposits: false })
      if (v.kind !== 'chart') throw new Error(v.words)
      return v
    }
    const form = (year: number) => {
      const v = form1040View({ year, plan, stateClause: null })
      if (v.kind !== 'form') throw new Error(v.words)
      return v.filing
    }
    expect(estimate(2026).yearNotes[0]).toBe(note)
    expect(estimate(2027).yearNotes).not.toContain(note)
    expect([form(2026), form(2027)]).toEqual([`Single. ${note}`, 'Single.'])
    expect(JSON.stringify(estimate(2026))).not.toMatch(TWO)
    for (const table of ['withdrawals', 'medicare'] as const) {
      const v = detailsView({ table, pick: 'plan', future: 'steady', rows: plan, estimate: [] })
      if (v.kind !== 'table') throw new Error(v.kind)
      expect(foundIn(v.notes)).toBe('')
      // 2026's first line for one person: $109,000 (CMS, November 2025).
      if (table === 'medicare') expect(v.notes.join(' ')).toContain('In 2026 the line is $109,000 for one person.')
    }
  })
})

describe('a plan for two', () => {
  it('keeps every sentence of these pages, one of the couple’s words among them', () => {
    const d = DEV_SEEDS.retired
    expect(planForOne(d)).toBe(d)
    const words = SETTINGS_TABS.flatMap((t) => settingsRows(d, false, planClockAnchor(2026, 2026), d)[t]).map((r) => [r.name, ...r.lines.map(lineText)].join(' ')).join(' ')
    expect(words).toMatch(TWO)
  })
})

describe.each([0, 1] as const)('the marketplace discount’s limit for the one left, person %i passed', (late) => {
  it('is one person’s: 400% of $15,650, $62,600 in 2026, where two people’s is $84,600 (26 U.S.C. 36B, HHS 2025 guidelines)', () => {
    const d = marked(late, { birthYear: 1967, currentAge: 59, pia: 22_000, socialSecurityClaimAge: 67 }, LATE, OWN_PRICE.passed, OWN_PRICE.more)
    const run = fromWire(runEngine({ ...buildSpineParams(d)!, paths: 200 }, 7, { bandFan: true, survivorConditioned: true, healthReadout: true }))
    if (!run.ok) throw new Error('refused')
    const words = composeHealthSheet(run.result.distribution.healthReadout, planForOne(d), 20_812, undefined).facts.flatMap((f) => f.lines).join(' ')
    expect(words).toContain('$62,600')
    expect(words).not.toContain('$84,600')
  })
})
