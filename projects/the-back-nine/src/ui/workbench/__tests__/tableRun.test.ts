import { describe, expect, it } from 'vitest'
import { draftRetiredFrom, draftStopTimes, firstRetiredYear, lastStopYear, stopPassedOf, stopTimesOf, styleLaneFor, tableRequestsOn, tableRunFor, spendingAsEntered } from '../tableRun'
import { retiredRows } from '../../screens/dashboard/snapshotView'
import { firstRetiredT, roughPlacement, withdrawn } from '../../screens/retirement/analysisRuns'
import { cashFlowsView, type CashFlowsInput } from '../../screens/retirement/cashFlowsView'
import { hostReadingFor } from '../whatIfRun'
import { simulate, steadyFuture } from '@engine/simulate'
import { roughFuture } from '@engine/reference/roughSequence'
import { buildDateInput, buildSpineParams, buildTableBase, isDateRoute } from '@intake/intakeMap'
import { DEV_SEEDS } from '../../devSeeds'
import { copy } from '../../copy'
import { STYLED_ENTERED, STYLED_WORKING, UNSTYLED } from '../../__tests__/styledAnswers'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { DateSearchOutcome, LaterStop, PlannedStop } from '@shared/model'

/**
 * The table's runs and the meta they carry (workbench plan U7, KTD9): each view asks for its own named future, and
 * every fact the composer and the heading read beside the rows is the run's own, never the draft's raw field.
 */

const headline = (draft: ScenarioDraft): ModelAnswer =>
  ({ kind: 'headline', tier: 'final', draft, inputKey: 'k' }) as unknown as ModelAnswer

const dated = (draft: ScenarioDraft, offsetYears: number): ModelAnswer =>
  ({
    kind: 'date',
    tier: 'final',
    draft,
    outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome,
    inputKey: 'k',
  }) as unknown as ModelAnswer

describe('tableRunFor — each view asks for its own future', () => {
  it('the steady view carries the steady future and the rough view the rough one (the U7 review’s T1)', () => {
    const run = tableRunFor(headline(DEV_SEEDS.retired))
    if (run.kind !== 'run' || run.views.steady.kind !== 'run' || run.views.rough.kind !== 'run') {
      throw new Error('[test setup] retired: no table run')
    }
    const params = run.views.steady.request.params
    const rough = roughFuture(params)
    if (!rough.ok) throw new Error('[test setup] the rough future was refused')
    expect(run.views.steady.request.options?.namedFuture).toEqual(steadyFuture(params))
    expect(run.views.rough.request.options?.namedFuture).toEqual(rough.future)
    expect(run.views.rough.request.options?.namedFuture).not.toEqual(steadyFuture(params))
  })
})

describe('the first year nobody works, where one of them keeps working past the stop year (the separate-stops build’s U5)', () => {
  const runAt = (draft: ScenarioDraft, offset: number) => {
    const run = tableRunFor(dated(draft, offset))
    if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('[test setup] no table run')
    const { params, options } = run.views.steady.request
    const out = simulate(params, 1, options)
    if (out.indeterminate || out.infeasible) throw new Error(`[test setup] ${out.reason}`)
    return { meta: run.meta, rows: out.distribution.ledgerRows! }
  }
  const later: ScenarioDraft = { ...DEV_SEEDS.dip, laterStop: { personIndex: 1, years: 4, payReal: 20_000, coversBoth: true } }

  it('the date names the first stop, and every count of retired years starts at the last one', () => {
    const { meta, rows } = runAt(later, 3)
    const start = meta.startCalendarYear
    expect([meta.stopYear, firstRetiredYear(meta)]).toEqual([start + 3, start + 7])
    expect(stopTimesOf(meta)).toEqual({ year: start + 3, last: { who: 'Sam', mid: 'Sam', year: start + 7 } })
    expect(draftStopTimes(later, 3), 'the same pair off the draft').toEqual(stopTimesOf(meta))
    expect(rows.slice(3, 7).every((r) => r.workingYear !== undefined), 'the years between are working years').toBe(true)
    expect(firstRetiredT(meta)).toBe(7)
    expect(retiredRows(rows, meta)[0]!.t).toBe(7)
  })

  it('a later job with no cover names the year its worker is charged Medicare; with cover, or while under 65, nothing is named', () => {
    const medicareFrom = (coversBoth: boolean, years: number) => runAt({ ...later, laterStop: { personIndex: 1, years, payReal: 20_000, coversBoth } }, 3).meta.lastStop!.medicareFrom
    const { startCalendarYear } = runAt(later, 3).meta
    // Sam is 57, so 65 comes in year 8: past a stop in year 7, inside one in year 10.
    expect([medicareFrom(false, 7), medicareFrom(false, 4), medicareFrom(true, 7)]).toEqual([startCalendarYear + 8, undefined, undefined])
  })

  it('where they stop together the meta carries no second year, and the two are one', () => {
    const { meta } = runAt(DEV_SEEDS.dip, 3)
    expect('lastStop' in meta).toBe(false)
    expect(stopTimesOf(meta)).toEqual({ year: meta.stopYear })
    expect(firstRetiredYear(meta)).toBe(meta.stopYear)
    expect(firstRetiredT(meta)).toBe(3)
  })

  describe('where the stops are entered', () => {
    const at = (d: ScenarioDraft, i: number, plannedStop: PlannedStop): ScenarioDraft => ({ ...d, people: d.people.map((p, j) => (j === i ? { ...p, plannedStop } : p)) as unknown as ScenarioDraft['people'] })
    const COUPLE = DEV_SEEDS.stopscouple
    const Y = COUPLE.startCalendarYear
    /** One stop year for both of them, each with its own month. */
    const together = (a: number, b: number) => at(at(DEV_SEEDS.dip, 0, { year: Y + 3, month: a }), 1, { year: Y + 3, month: b })

    it.each<[string, ScenarioDraft, number, number, number | undefined]>([
      ['both in December', together(12, 12), 3, 3, 4],
      ['one in January, the other in June', together(1, 6), 3, 3, 4],
      ['both in January', together(1, 1), 3, 3, undefined],
      ['the last one in January', COUPLE, 5, 8, undefined],
      ['the last one in December', at(COUPLE, 1, { year: Y + 8, month: 12 }), 5, 8, 9],
      ['the first this July, the last years later', at(COUPLE, 0, { year: Y, month: 7 }), 0, 8, undefined],
    ])('%s: the first year with no one working is the first row with no pay in it', (_what, d, first, last, after) => {
      const { meta, rows } = runAt(d, first)
      const paid = rows.filter((r) => r.workingYear !== undefined).map((r) => r.t)
      expect([meta.stopYear, lastStopYear(meta), meta.noPayFrom]).toEqual([Y + first, Y + last, after === undefined ? undefined : Y + after])
      expect('noPayFrom' in meta).toBe(after !== undefined)
      expect(firstRetiredT(meta)).toBe(Math.max(...paid) + 1)
      expect(retiredRows(rows, meta)[0]!.t).toBe(firstRetiredT(meta))
      expect(draftRetiredFrom(d, first), 'the same year off the draft').toBe(firstRetiredYear(meta))
    })

    it('the rough market’s words keep the year work stops, and a chart’s own start reads the year after', () => {
      const years = { start: 1966, end: 1995, years: 30, dropStart: 1973 }
      // A stop in the drop's second year, eight years in: the first year with no one working comes after the drop.
      const { meta } = runAt(at(COUPLE, 1, { year: Y + 8, month: 12 }), 5)
      expect(roughPlacement(meta, years)).toMatchObject({ stopYear: Y + 8, stopMeets: 1974, stopVsDrop: 'second', k: 9, kMeets: 1975, kVsDrop: 'after' })
    })

    it('a line’s last year counts from the stop, and one that ended in it is no step in the style’s years', () => {
      const line = { id: 'line-test', category: 'travel', label: 'Trips', annualAmountReal: 1_000, tier: 'discretionary', startYear: 0 } as const
      const ends = (month: number, endYear: number) => {
        const base = DEV_SEEDS.dateguardrails
        const styled = { ...base, budget: [...(base.budget ?? []), { ...line, endYear }] } as ScenarioDraft
        const both = [0, 1].reduce<ScenarioDraft>((d, i) => at(d, i, { year: Y + 3, month }), styled)
        const run = tableRunFor(dated(both, 3))
        if (run.kind !== 'run' || run.rule === undefined) throw new Error('[test setup] no rule lane')
        return run.rule.lineEnds.filter((l) => l.name === 'Trips').map((l) => l.lastYear)
      }
      expect([ends(12, 5), ends(1, 5)]).toEqual([[Y + 8], [Y + 8]])
      // Charged for the stop year alone: the style starts the year after a December stop, and that same year after a January one.
      expect([ends(12, 0), ends(1, 0)]).toEqual([[], [Y + 3]])
    })

    it('a stop from before the plan’s first year: the run holds it there, and nobody is said to stop in it', () => {
      const passed = at(COUPLE, 0, { year: Y - 2, month: 5 })
      const { meta } = runAt(passed, 0)
      expect(stopTimesOf(meta)).toEqual({ year: Y, passed: true, last: { who: 'Sam', mid: 'Sam', year: Y + 8 } })
      expect(draftStopTimes(passed, 0)).toEqual(stopTimesOf(meta))
      expect('passed' in draftStopTimes(passed, 2), 'another year on the chart is no passed stop').toBe(false)
      // Sam's own stop in the plan's first year comes after Alex's all the same.
      const samNow = at(passed, 1, { year: Y, month: 7 })
      const now = runAt(samNow, 0).meta
      expect(stopTimesOf(now)).toEqual({ year: Y, passed: true, last: { who: 'Sam', mid: 'Sam', year: Y } })
      expect(draftStopTimes(samNow, 0)).toEqual(stopTimesOf(now))
      expect(firstRetiredYear(now)).toBe(Y + 1)
      const bothPassed = at(passed, 1, { year: Y - 1, month: 7 })
      expect([stopTimesOf(runAt(bothPassed, 0).meta), stopPassedOf(bothPassed)]).toEqual([{ year: Y, passed: true }, { year: Y - 2 }])
    })

    it('Cash Flows never gives the other one’s Medicare as its own figure in the year the worker stops: that year charges them both', () => {
      // Alex, 67, covered at work until they stop; Sam, who has stopped, turns 65 next year.
      const pair = (stop: PlannedStop) => at({ ...DEV_SEEDS.stopsone, health: { ...DEV_SEEDS.stopsone.health, employerPlanCoversRetiredMember: true }, people: [{ ...DEV_SEEDS.stopsone.people[0], birthYear: Y - 67, currentAge: 67 }, { ...DEV_SEEDS.stopsone.people[1], birthYear: Y - 64, currentAge: 64 }] } as unknown as ScenarioDraft, 0, stop)
      const SAID = 'your savings pay Sam’s Medicare premiums while Alex still works'
      expect(cashFlows(pair({ year: Y + 2, month: 7 }), 2)).toContain(SAID)
      expect(cashFlows(pair({ year: Y + 1, month: 7 }), 1)).not.toContain(SAID)
    })

    it('the first year’s spending is an estimate where a stop entered falls in it, and the household’s own figure everywhere else', () => {
      // `runAt` reads each run as a date's; the app's own answer to a plan with stops entered is `typed`.
      const shown = (d: ScenarioDraft, first: number) => {
        const { meta, rows } = runAt(d, first)
        return spendingAsEntered(d.people.some((p) => p.plannedStop !== undefined) ? { ...meta, route: 'typed' } : meta, rows[0]!)
      }
      expect(shown(at(COUPLE, 0, { year: Y, month: 7 }), 0), 'July this year').toBe(false)
      expect(shown(COUPLE, 5), 'years away').toBe(true)
      expect(shown(DEV_SEEDS.dip, 0), 'no stop entered').toBe(true)
    })
  })

  it('no stop entered: neither fact is on the run, not even blank', () => {
    for (const { meta } of [runAt(DEV_SEEDS.dip, 3), runAt(later, 3), runAt(DEV_SEEDS.dip, 0)]) expect(['noPayFrom', 'stopPassed'].filter((k) => k in meta)).toEqual([])
    expect(draftStopTimes(later, 0)).toEqual({ year: later.startCalendarYear, last: { who: 'Sam', mid: 'Sam', year: later.startCalendarYear + 4 } })
  })

  /** Cash Flows' Summary over a run's own rows, as one string. */
  const cashFlows = (draft: ScenarioDraft, offset = 3): string => {
    const { meta, rows } = runAt(draft, offset)
    const input: CashFlowsInput = {
      tab: 'summary', drill: null, maps: { t: null, choice: 'flow' }, readOnly: false, accounts: 'end', future: 'steady', pick: 'plan',
      offers: { working: null, kept: [], recommended: false, paired: null },
      plan: { kind: 'ready', rows, after: null, meta, updating: false, answerKey: 'k' },
      roughYears: { start: 1966, end: 1995, years: 30, dropStart: 1973 },
      wallCalendarYear: meta.startCalendarYear, stateClause: null, planPrice: null,
    }
    return JSON.stringify(cashFlowsView(input))
  }

  it('Cash Flows says both stops, and what the years between bring in and draw, off the table’s own rows', () => {
    const { meta, rows } = runAt(later, 3)
    const start = meta.startCalendarYear
    const words = cashFlows(later)
    expect(words).toContain(`the first of you stops working in ${start + 3}, your date. Sam will stop in ${start + 7}.`)
    expect(words).toContain(`From ${start + 3} through ${start + 6}, your income after taxes is about $`)
    // By hand: Sam's $20,000 less 7.65% payroll tax is $18,470, and savings pay at least what that leaves of the year's cost.
    const first = rows[3]!.workingYear!
    expect(first.pay - first.payrollTax).toBeCloseTo(18_470, 6)
    expect(withdrawn(rows[3]!)).toBeGreaterThanOrEqual(first.shortfall)
    expect(first.shortfall).toBeGreaterThan(0)
    expect(cashFlows(DEV_SEEDS.dip), 'one stop: no such years').not.toContain('your income after taxes')
  })

  it('a plan that keeps its retirement accounts shut says how much is left in them when the rest runs out (D7)', () => {
    // `dip` holds a 401(k) and a Roth IRA and nothing else, so stopping at 57 leaves no open money at all.
    const held: ScenarioDraft = { ...DEV_SEEDS.dip, retirementAccountsHeld: true }
    const last = runAt(held, 0).rows.at(-1)!
    expect([last.t, last.ranOut]).toEqual([0, true])
    expect(last.heldAtRunOut).toBeCloseTo(1_083_000, 6) // $784,000 and $299,000
    expect(cashFlows(held, 0)).toContain('About $1,083,000 is still in accounts B9 doesn’t draw from until 59½.')
    expect(cashFlows(DEV_SEEDS.dip, 0)).not.toContain('is still in accounts')
  })

  it('a budget line’s last year counts from the last stop, where the budget starts', () => {
    const endOf = (d: ScenarioDraft) => {
      const run = tableRunFor(dated(d, 3))
      if (run.kind !== 'run' || run.rule === undefined) throw new Error('[test setup] no rule lane')
      return run.rule.lineEnds.map((l) => l.lastYear)
    }
    const line = { id: 'line-test', category: 'travel', label: 'Trips', annualAmountReal: 1_000, tier: 'discretionary', startYear: 0, endYear: 5 } as const
    const base = DEV_SEEDS.dateguardrails
    const both = { ...base, budget: [...(base.budget ?? []), line] }
    const { laterStop } = later
    expect(endOf({ ...both, laterStop: laterStop! }).at(-1)).toBe(base.startCalendarYear + 3 + 4 + 5)
    expect(endOf(both).at(-1)).toBe(base.startCalendarYear + 3 + 5)
    // Retirement expenses from the first stop: the line's years count from it, and one that ended before nobody works is no
    // step in the style's years.
    const first: LaterStop = { ...laterStop!, spendingStarts: 'first-stop' }
    expect(endOf({ ...both, laterStop: first }).at(-1)).toBe(base.startCalendarYear + 3 + 5)
    const short = { ...both, budget: [...(base.budget ?? []), { ...line, endYear: 2 }] }
    expect(endOf({ ...short, laterStop: first })).not.toContain(base.startCalendarYear + 3 + 2)
    expect(endOf({ ...short, laterStop: laterStop! }).at(-1)).toBe(base.startCalendarYear + 3 + 4 + 2)
  })
})

describe('tableRunFor — the meta is the run’s own', () => {
  it('working-year investment income is what the run prices: working members only, the date route only (RUN-1, W8)', () => {
    // A member switched to retired keeps a stale figure in the draft; the run never prices it. The built input is the
    // same with and without the stale figure. (The table's own read of it, `meta.investmentByPerson`, left with KTD32's
    // yield stopgap at the yearly yield build's U4; these two built-input checks stay.)
    const stale: ScenarioDraft = { ...DEV_SEEDS.date, health: { ...DEV_SEEDS.date.health, workingYearInvestmentByPerson: [0, 12_000] } }
    const clean: ScenarioDraft = { ...DEV_SEEDS.date, health: { ...DEV_SEEDS.date.health, workingYearInvestmentByPerson: [0, 0] } }
    expect(buildDateInput(stale)?.workingYearInvestmentByPerson, 'the stale slot builds nothing').toEqual(
      buildDateInput(clean)?.workingYearInvestmentByPerson,
    )
    // On the spine nobody works, so a figure left in the draft is never priced.
    const retiredStale: ScenarioDraft = {
      ...DEV_SEEDS.retired,
      health: { ...DEV_SEEDS.retired.health, workingYearInvestmentByPerson: [30_000, 0] },
    }
    expect(buildSpineParams(retiredStale), 'the spine ignores the field').toEqual(buildSpineParams(DEV_SEEDS.retired))
  })

  it('whether the run prices a state income tax comes from the run’s own overlay (W6)', () => {
    const at = (draft: ScenarioDraft) => {
      const run = tableRunFor(headline(draft))
      if (run.kind !== 'run') throw new Error('[test setup] no table run')
      return run.meta
    }
    expect(at(DEV_SEEDS.retired).statePriced, 'no state answered').toBe(false)
    expect(at(DEV_SEEDS.elsewhere).statePriced, 'a state the tool does not price').toBe(false)
    expect(at(DEV_SEEDS.nc).statePriced).toBe(true)
    expect(at(DEV_SEEDS.nc).stateTaxReading).toBe('agi-derived')
    expect(at(DEV_SEEDS.pa).stateTaxReading).toBe('class-based')
    expect(at(DEV_SEEDS.retired).stateTaxReading).toBe('unpriced')
  })

  it('the left-over answer’s state and the figure the run carries ride with the run (W3, W4)', () => {
    // `tablewidest` answered "saved": the run carries the figure, and a row can name the cap that binds.
    const saved = tableRunFor(dated(DEV_SEEDS.tablewidest, 6))
    if (saved.kind !== 'run') throw new Error('[test setup] tablewidest: no table run')
    const ask = saved.views.steady
    if (ask.kind !== 'run') throw new Error('[test setup] tablewidest: the steady view was refused')
    expect(saved.meta.leftOverState).toMatch(/^saved/)
    expect(saved.meta.leftOverSaved).toBeGreaterThan(0)
    expect(saved.meta.leftOverSaved).toBe(ask.request.params.overlay?.accumulation?.workingYearLeftOverSavedReal)
    // `date` never answered the question: nothing is carried.
    const unanswered = tableRunFor(dated(DEV_SEEDS.date, 4))
    if (unanswered.kind !== 'run') throw new Error('[test setup] date: no table run')
    expect(unanswered.meta.leftOverState).not.toMatch(/^saved/)
    expect(unanswered.meta.leftOverSaved).toBeUndefined()
  })

  it('a household with Social Security but no savings, pension, other income or premium is held back in words that never say it has no income (W10)', () => {
    const ssOnly: ScenarioDraft = { ...DEV_SEEDS.retired, enteredAccounts: [], incomeStreams: [] }
    expect(ssOnly.people.every((p) => (p.pia ?? 0) > 0), '[test setup] both draw Social Security').toBe(true)
    expect(tableRunFor(headline(ssOnly))).toEqual({ kind: 'withheld', reason: 'no-ledger' })
    // The words name what the condition reads (no account, no pension or other income stream, no premium), so a
    // household living on Social Security is never told it has no income.
    expect(copy.workbenchWithheldNoLedger).toMatch(/no pension or other income/)
    expect(copy.workbenchWithheldNoLedger).not.toMatch(/no savings, income/)
  })
})

describe('the rule lane (map gap 9’s U8; KTD8, KTD10, R26)', () => {
  const seeds = DEV_SEEDS as unknown as Record<string, ScenarioDraft>
  const answerFor = (draft: ScenarioDraft): ModelAnswer => (isDateRoute(draft) ? dated(draft, 3) : headline(draft))

  it('an unstyled plan’s table requests carry nothing new: its keys are the meta and the two views, no rule track anywhere (every unstyled dev seed)', () => {
    let seen = 0
    for (const [key, draft] of Object.entries(seeds)) {
      if (draft.spendingStyle !== undefined) continue
      const run = tableRunFor(answerFor(draft))
      if (run.kind !== 'run') continue
      seen++
      expect(Object.keys(run).sort(), key).toEqual(['key', 'kind', 'meta', 'views'])
      expect(JSON.stringify(run), key).not.toMatch(/"ledgerTrack":"rule"|spendingRule/)
    }
    expect(seen, '[test setup] the unstyled seeds built their tables').toBeGreaterThan(20)
  })

  it('a styled plan’s table requests are its unstyled twin’s, deep-equal, beside the one rule lane', () => {
    for (const key of ['budgetguardrails', 'floorceiling'] as const) {
      const styled = seeds[key]!
      const { spendingStyle: _s, ...twin } = styled
      const a = tableRunFor(headline(styled))
      const b = tableRunFor(headline(twin as ScenarioDraft))
      if (a.kind !== 'run' || b.kind !== 'run') throw new Error(`[test setup] ${key}: no table run`)
      const { rule, key: _ka, ...rest } = a
      const { key: _kb, ...twinRest } = b
      expect(rest, `${key}: the table lanes do not move with a style`).toEqual(twinRest)
      expect(rule, `${key}: the rule lane`).toBeDefined()
    }
  })

  it('the rule lane runs the same two named futures on the rule track, on params that keep the plan’s own rule', () => {
    const run = tableRunFor(headline(DEV_SEEDS.budgetguardrails))
    if (run.kind !== 'run' || run.rule === undefined) throw new Error('[test setup] no rule lane')
    const built = buildSpineParams(DEV_SEEDS.budgetguardrails)!
    expect(run.rule.settings).toEqual(built.spendingRule)
    for (const v of ['steady', 'rough'] as const) {
      const lane = run.rule.views[v]
      const view = run.views[v]
      if (lane.kind !== 'run' || view.kind !== 'run') throw new Error(`[test setup] ${v} refused`)
      expect(lane.request.params.spendingRule, v).toEqual(built.spendingRule)
      expect(lane.request.params.paths, v).toBe(1)
      expect(lane.request.options).toEqual({ namedFuture: view.request.options?.namedFuture, ledgerRows: true, ledgerTrack: 'rule' })
      // The table's own view stays the plan as entered.
      expect('spendingRule' in view.request.params, v).toBe(false)
    }
  })

  it('the rule lane says whether its run leaves an out-of-pocket medical figure out of living spending (the engine’s own pick: a budget’s heldMedicalReal, else survivorOopMedicalReal)', () => {
    const lane = (key: 'budgetguardrails' | 'floorceiling') => {
      const run = tableRunFor(headline(DEV_SEEDS[key]))
      if (run.kind !== 'run' || run.rule === undefined) throw new Error(`[test setup] ${key}: no rule lane`)
      return run.rule
    }
    const budget = lane('budgetguardrails')
    expect(budget.settings.heldMedicalReal, '[test setup] the budget seed enters medical').toBeGreaterThan(0)
    expect(budget.medicalApart).toBe(true)
    const hold = lane('floorceiling')
    const v = hold.views.steady
    if (v.kind !== 'run') throw new Error('[test setup] refused')
    expect(v.request.params.survivorOopMedicalReal ?? 0, '[test setup] the hold seed enters no medical').toBe(0)
    expect(hold.medicalApart).toBe(false)
  })

  it('a rule lane never reads the out-of-pocket medical as blank: no run is built until it is answered, and $0 is an answer', () => {
    const blank = (draft: ScenarioDraft) => {
      const run = tableRunFor(headline(draft))
      if (run.kind !== 'run' || run.rule === undefined) throw new Error('[test setup] no rule lane')
      return run.rule.medicalBlank
    }
    const { floorceiling, budgetguardrails } = DEV_SEEDS
    expect([floorceiling.health.oopMedicalAnnual, budgetguardrails.health.oopMedicalAnnual], '[test setup] one card at $0, one filled').toEqual([0, 6_000])
    expect(blank(floorceiling)).toBe(false)
    expect(blank(budgetguardrails)).toBe(false)
  })

  it('on the date route the plan’s rule lane rides the candidate the table is built at', () => {
    const run = tableRunFor(dated(DEV_SEEDS.dateguardrails, 5))
    if (run.kind !== 'run' || run.rule === undefined) throw new Error('[test setup] no rule lane on the date route')
    expect(run.rule.settings).toEqual(buildDateInput(DEV_SEEDS.dateguardrails)!.params.spendingRule)
  })
})

describe('why the run stops in its year, on a plan whose spending style puts the answer’s date elsewhere', () => {
  const metaOf = (answer: ModelAnswer) => {
    const run = tableRunFor(answer)
    if (run.kind !== 'run') throw new Error(`[test setup] ${run.kind}`)
    return run.meta
  }

  it('the meta says which, whether the style has a date in another year, and the plan’s style', () => {
    expect(metaOf(STYLED_WORKING.sooner.answer)).toMatchObject({ stopYear: 2035, stopFrom: 'answer', enteredStop: { kind: 'without', styleDatedElsewhere: true, style: 'guardrails' } })
    expect(metaOf(STYLED_WORKING.noneWith.answer)).toMatchObject({ stopYear: 2036, enteredStop: { kind: 'without', styleDatedElsewhere: false, style: 'guardrails' } })
    expect(metaOf(STYLED_WORKING.onlyWithEdge.answer)).toMatchObject({ stopYear: 2036, route: 'no-date', enteredStop: { kind: 'only-with', styleDatedElsewhere: false, style: 'floor-and-ceiling' } })
    expect(metaOf(STYLED_WORKING.onlyWithEssentials.answer)).toMatchObject({ stopYear: 2033, track: 'floor', enteredStop: { kind: 'essentials', styleDatedElsewhere: true, style: 'guardrails' } })
  })

  it('absent wherever today’s words are true: no style, one date both ways, none either way, the style unread, the essentials’ own date', () => {
    for (const answer of [UNSTYLED.working, STYLED_WORKING.sameFewer.answer, STYLED_WORKING.neither.answer, STYLED_ENTERED.dateFailed.answer, STYLED_ENTERED.essentials.answer]) {
      expect(metaOf(answer)).not.toHaveProperty('enteredStop')
    }
  })

  it('the requests the weekly identity recorder reads carry none of it, on a styled plan too', () => {
    const { answer } = STYLED_WORKING.sooner
    if (answer.kind !== 'date') throw new Error('[test setup] a date answer')
    const base = buildTableBase(answer.draft, answer.outcome, 'entered')
    if (base.kind !== 'run') throw new Error('[test setup] no base')
    const { meta, rule } = tableRequestsOn(answer.draft, base, answer.draft)
    expect(meta).not.toHaveProperty('enteredStop')
    expect(rule, 'the style’s lane takes its own facts after').toBeDefined()
    expect(rule).not.toHaveProperty('meta')
    const { enteredStop: _why, ...rest } = metaOf(answer)
    expect(rest, 'nothing else on the meta moves').toEqual(meta)
  })
})

describe('styleLaneFor — the style’s lane at either of the plan’s two stop years, with the facts of its own run on it', () => {
  type DateAnswer = Extract<ModelAnswer, { kind: 'date' }>
  const dateAnswer = (answer: ModelAnswer): DateAnswer => {
    if (answer.kind !== 'date') throw new Error('[test setup] a still-working answer')
    return answer
  }
  const laneOf = (answer: ModelAnswer, which: 'headline' | 'entered') => {
    const lane = styleLaneFor(dateAnswer(answer), which)
    if (lane === undefined || lane.views.steady.kind !== 'run') throw new Error(`[test setup] no lane at the ${which} year`)
    return { ...lane, ages: lane.views.steady.request.params.people.map((p) => p.retirementAge) }
  }
  const tableOf = (answer: ModelAnswer) => {
    const run = tableRunFor(answer)
    if (run.kind !== 'run' || run.rule === undefined) throw new Error('[test setup] no table run with a lane')
    return { ...run, rule: run.rule }
  }
  const WITHOUT = { kind: 'without', styleDatedElsewhere: true, style: 'guardrails' }

  /** The walked couple (2035 as entered, 2033 with Guardrails), with two things their seed lacks added by hand: their Travel
   *  line ends in its fourth retired year, and an estate comes in 2034, between the two years. */
  const WALKED: ModelAnswer = (() => {
    const answer = dateAnswer(STYLED_WORKING.sooner.answer)
    const draft: ScenarioDraft = {
      ...answer.draft,
      budget: answer.draft.budget!.map((line) => (line.label === 'Travel' ? { ...line, endYear: 3 } : line)),
      oneTimeInflows: [{ id: 'estate', kind: 'gift', name: 'Aunt Jo’s estate', year: 2034, amountReal: 50_000 }],
    }
    return { ...answer, draft }
  })()

  it('the walked couple: the lane at the headline year starts in 2033 with its own line’s last year; the table starts in 2035', () => {
    const lane = laneOf(WALKED, 'headline')
    expect(lane.meta).toMatchObject({ stopYear: 2033, stopFrom: 'answer', route: 'dated', track: 'full' })
    expect(lane.meta, 'never "the date without your Guardrails" of the date with them').not.toHaveProperty('enteredStop')
    expect(lane.lineEnds).toEqual([{ name: 'Travel', lastYear: 2036 }])
    expect(lane.oneTimeYears).toEqual([2034])
    expect(lane.ages, 'Alex at 65, Sam at 66').toEqual([65, 66])
    expect(lane.meta.yearFromStyle, 'the year came off the style’s own date').toBe(true)
    const table = tableOf(WALKED)
    expect(table.meta).toMatchObject({ stopYear: 2035, route: 'dated', track: 'full', enteredStop: WITHOUT })
    // KTD6: the table's own lane is the headline year's, the table staying at the entered year.
    expect(table.rule).toEqual(styleLaneFor(dateAnswer(WALKED), 'headline'))
    // At the entered year the same line ends two years later.
    expect(laneOf(WALKED, 'entered').lineEnds).toEqual([{ name: 'Travel', lastYear: 2038 }])
  })

  it('`datemixed` at a typed 4% start: the lane says the full budget and a date found, the table the essentials', () => {
    const { answer } = STYLED_WORKING.onlyWithEssentials
    expect(laneOf(answer, 'headline').meta).toMatchObject({ stopYear: 2034, route: 'dated', track: 'full' })
    expect(tableOf(answer).meta).toMatchObject({ stopYear: 2033, route: 'dated', track: 'floor', enteredStop: { kind: 'essentials', styleDatedElsewhere: true, style: 'guardrails' } })
  })

  it('no date with the style: the window’s last year, said to be none; the essentials’ own date: that year, on the essentials, at both', () => {
    expect(laneOf(STYLED_WORKING.noneWithGap.answer, 'headline').meta).toMatchObject({ stopYear: 2036, route: 'no-date', track: 'full' })
    expect(laneOf(STYLED_WORKING.noneWithGap.answer, 'entered').meta).toMatchObject({ stopYear: 2035, route: 'dated', track: 'full' })
    for (const which of ['headline', 'entered'] as const) expect(laneOf(STYLED_ENTERED.essentials.answer, which).meta, which).toMatchObject({ stopYear: 2033, route: 'dated', track: 'floor' })
  })

  it('the table’s own lane is the one at the headline year (KTD6): its year off the style wherever the answer reads it, else the table’s own year and facts', () => {
    for (const { name, answer } of Object.values(STYLED_WORKING)) {
      const table = tableOf(answer)
      expect(table.rule, name).toEqual(styleLaneFor(dateAnswer(answer), 'headline'))
      expect(table.rule.meta.yearFromStyle, name).toBe(hostReadingFor(answer).kind === 'working')
      expect(table.rule.meta.enteredStop, name).toBeUndefined()
    }
    // Not read with the style (not worked out, the essentials' own date): the table's year, track and facts, bar the reason
    // it stops there, which only the table says.
    for (const { name, answer } of [STYLED_ENTERED.dateFailed, STYLED_ENTERED.essentials]) {
      const table = tableOf(answer)
      const { yearFromStyle, ...facts } = table.rule.meta
      const { enteredStop: _why, ...own } = table.meta
      expect(yearFromStyle, name).toBe(false)
      expect(facts, name).toEqual(own)
    }
  })

  it('none at either year with no style, or one that builds no rule; all retired, the two years are one run', () => {
    for (const which of ['headline', 'entered'] as const) {
      expect(styleLaneFor(dateAnswer(UNSTYLED.working), which)).toBeUndefined()
      expect(styleLaneFor(STYLED_ENTERED.hold.answer as Extract<ModelAnswer, { kind: 'headline' }>, which)).toBeUndefined()
    }
    const retired = headline(DEV_SEEDS.budgetguardrails) as Extract<ModelAnswer, { kind: 'headline' }>
    expect(styleLaneFor(retired, 'headline')?.meta.route).toBe('spine')
    expect(styleLaneFor(retired, 'headline')).toEqual(styleLaneFor(retired, 'entered'))
  })
})
