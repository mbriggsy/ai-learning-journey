/**
 * Gap 9's U7, passes 3b and 3c: the pinned caption prints each base's limit and plan as figures read over the years its
 * count includes (pass 3c, the 3b verification's ranges R1 to R3: 3b read every plan year, so an end could be a first rule
 * year, a year no future reaches, or a limit no counted year met). Checked on REAL runs: each future's finished rule pass
 * is recorded as the engine folds it (a pass-through of `foldRuleFuture`, the way the pass tests reach the longevity
 * draw), and an independent read of each year, written here from its own terms, finds the years that SPENT at a limit (a
 * cent or more under its plan, at Floor and Ceiling's lower limit or at the essentials where a cent is cuttable). Then:
 * the futures with such a year are the caption's count; each base is present exactly where a counted year fell in it, with
 * the limits those years met; every counted year lies inside its base's figures; and every printed end (the limit's, the
 * plan's, each limit's own span) is a figure some counted year met, to the whole dollar the sentence prints. No expected
 * figure is read from the engine.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { simulate } from '@engine/simulate'
import { reduceRuleFacts, runOutYearPaid, type RulePass } from '@engine/spendingRule'
import { buildSpineParams } from '@intake/intakeMap'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildLiving, livingFormFrom, stagedShare } from '@ui/screens/profile/drawers/expensesFields'
import type { ScenarioDraft } from '@store/memoryModel'
import { NEVER_DEPLETED, type BudgetLineItem, type RuleLimitBase, type SpendingRule, type SpendingRuleRead } from '@shared/model'

interface Folded {
  readonly p: number
  readonly rule: SpendingRule
  readonly facts: RulePass['facts']
  readonly terms: RulePass['terms']
  readonly ruleLiving: readonly number[]
  /** The future's own horizon: someone is living in years `[0, horizon)`. */
  readonly horizon: number
  /** The year the rule's pass ran out, or NEVER_DEPLETED: its run-out year is recorded at the rule's ask, never counted. */
  readonly depletionYear: number
  /** The year after a run-out (U4): the pass's recorded ratios and deltas, and its run-out tail, as the fold was handed them. */
  readonly ratio: readonly number[]
  readonly delta: readonly number[]
  readonly tail: RulePass['runOutTail']
}
const record: { on: boolean; futures: Folded[] } = { on: false, futures: [] }
vi.mock('@engine/spendingRule', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/spendingRule')>()
  return {
    ...real,
    foldRuleFuture: (...args: Parameters<typeof real.foldRuleFuture>) => {
      const [, p, pass, horizon, depletionYear] = args
      if (record.on) {
        record.futures.push({
          p,
          rule: pass.rule,
          facts: pass.facts,
          terms: [...pass.terms],
          ruleLiving: [...pass.tally.ruleLiving],
          horizon,
          depletionYear,
          ratio: [...pass.tally.ratio],
          delta: [...pass.tally.delta],
          tail: structuredClone((pass as RulePass).runOutTail),
        })
      }
      return real.foldRuleFuture(...args)
    },
  }
})
afterEach(() => {
  record.on = false
  record.futures = []
})

const bg = DEV_SEEDS.budgetguardrails
const fc = (d: ScenarioDraft, lowerShare?: number): ScenarioDraft => ({ ...d, spendingStyle: { ...floorCeilingAtDefaults(), ...(lowerShare !== undefined ? { lowerShare } : {}) } }) as ScenarioDraft
const ess = () => bg.budget!.filter((l) => l.tier === 'essentials')
const line = (category: string, annualAmountReal: number, more: Record<string, unknown> = {}) =>
  ({ id: `line-${category}`, category, label: category, annualAmountReal, tier: 'discretionary', startYear: 0, ...more }) as BudgetLineItem
/** `budgetguardrails` saved through the Living drawer with the typed box at 5% and the skip off (the U10 walk's typed
 *  household, whose R14 pair the Pass goldens pin at 2,000 futures: 228 lost, 65 saved; this file replays it per future). */
const bgTyped = ((): ScenarioDraft => {
  const form0 = livingFormFrom(bg)
  if (form0.style !== 'guardrails') throw new Error('[test] budgetguardrails is not on Guardrails')
  const saved = buildLiving(bg, form0, { ...form0, guardrails: { ...form0.guardrails, skipInflationAfterLoss: false, start: 'typed', typedRate: stagedShare(0.05) } })
  if (!saved.ok) throw new Error('[test] the drawer refused the save')
  return saved.draft
})()
const withLines = (d: ScenarioDraft, f: (l: BudgetLineItem) => BudgetLineItem, extra: BudgetLineItem[] = [], spending?: number): ScenarioDraft =>
  ({ ...d, budget: [...d.budget!.map(f), ...extra], ...(spending !== undefined ? { annualSpendingReal: spending } : {}) }) as ScenarioDraft
const HOUSEHOLDS: Record<string, ScenarioDraft> = {
  // A lower share of 0 (the drawer's "never below the plan"): no budget, a budget, every line essential. No year was cut.
  fc0: fc(DEV_SEEDS.floorceiling, 0),
  budfc0: fc(bg, 0),
  allessential_fc0: fc(withLines(bg, (l) => ({ ...l, tier: 'essentials' })), 0),
  // A one-time line in the first rule year (its 85% never met: the rule opens at the plan).
  car0_fc: fc(withLines(bg, (l) => l, [line('transportation', 25_000, { id: 'line-car', endYear: 0 })], 65_600 + 25_000)),
  // A line rising at its own rate (late years no counted future reaches).
  rated_fc: fc(withLines(bg, (l) => (l.category === 'food' ? { ...l, growthRate: 0.06 } : l.category === 'travel' ? { ...l, growthRate: 0 } : l))),
  // A mortgage that ends: the lower limit moves among the counted years.
  mortgagefc: fc(withLines(bg, (l) => (l.category === 'housing' ? { ...l, endYear: 6 } : l))),
  mortgageg: withLines(bg, (l) => (l.category === 'housing' ? { ...l, endYear: 6 } : l)),
  // `rampfc`: the essentials bind in its first years, 85% after a travel line starts (each limit met at one figure).
  rampfc: fc({ ...bg, budget: [...ess(), line('gifts', 4_000), line('travel', 30_000, { startYear: 3 })], annualSpendingReal: 41_600 + 4_000 + 6_000 } as ScenarioDraft),
  // The review's one-time car in year 5: only the plan moves.
  smallextras_car: withLines(
    bg,
    (l) => (l.category === 'travel' ? { ...l, annualAmountReal: 3_000 } : l.category === 'gifts' ? { ...l, annualAmountReal: 2_000 } : l),
    [line('transportation', 25_000, { id: 'line-car', startYear: 5, endYear: 5 })],
    41_600 + 5_000 + 6_000,
  ),
  // `levelfc`: the bases bind at different limits.
  levelfc: fc({ ...bg, budget: [...ess(), line('travel', 8_000)], annualSpendingReal: 41_600 + 8_000 + 6_000 } as ScenarioDraft),
  floorceiling: DEV_SEEDS.floorceiling,
  retiredg: { ...DEV_SEEDS.floorceiling, spendingStyle: guardrailsAtDefaults() } as ScenarioDraft,
  // U11 round 1, item E5 [2]: a typed 5% start with the skip off, so R14's pair has both lost and saved futures to replay.
  bgtyped5_noskip: bgTyped,
  // U11 round 2, item P1: `floorceiling` with every account at 60% (the round 2 reviewer's household), where most futures
  // with one of them on their own at the drift's age had already run out, so fact 4's recount binds.
  fc_x06: { ...DEV_SEEDS.floorceiling, enteredAccounts: DEV_SEEDS.floorceiling.enteredAccounts!.map((a) => ({ ...a, valueToday: a.valueToday! * 0.6 })) } as ScenarioDraft,
  // The after-run-out review: every budget line's last year is 26, savings at 60% (the rule seat's household), so some
  // years after a run-out ask nothing for living.
  bg_x06_ends: { ...bg, enteredAccounts: bg.enteredAccounts!.map((a) => ({ ...a, valueToday: a.valueToday! * 0.6 })), budget: bg.budget!.map((l) => ({ ...l, endYear: 26 })) } as ScenarioDraft,
  // The same review: the mortgage line ends in year 10, savings at 80% (the probability seat's adversary's household), so
  // every year after a run-out holds the lower essentials.
  bg_x08_mortgage: { ...bg, enteredAccounts: bg.enteredAccounts!.map((a) => ({ ...a, valueToday: a.valueToday! * 0.8 })), budget: bg.budget!.map((l) => (l.category === 'housing' ? { ...l, endYear: 10 } : l)) } as ScenarioDraft,
}

/** What a year SPENT at, read here from its own terms: a cent or more under its plan, then Floor and Ceiling's lower limit
 *  (checked first), else the essentials where a cent or more is cuttable; null where it spent at or above its plan or above
 *  both limits. */
function limitSpent(rule: SpendingRule, terms: Folded['terms'][number], spent: number): 'lower' | 'essentials' | null {
  if (terms === undefined || !(terms.living > 0) || !(Math.round((terms.living - spent) * 100) > 0)) return null
  if (rule.style === 'floor-and-ceiling' && Math.round((spent - (1 - rule.lowerShare) * terms.living) * 100) <= 0) return 'lower'
  if (Math.round(terms.cuttable * 100) > 0 && Math.round((spent - (terms.living - terms.cuttable)) * 100) <= 0) return 'essentials'
  return null
}

/** The middle value of a list, or the mean of the two middle values for an even count. */
const middle = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 === 1 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}

/**
 * The year after a run-out (U4, KTD5, KTD7), recounted on the real futures the fold was handed. Each future's ratio in
 * each year with someone living is placed here from its own tally and tail: a funded year at its recorded ratio; from its
 * run-out year on, 1 before the rule's start year, else what the year paid over its plan, through the one helper every
 * reader calls (`runOutYearPaid`, proven against hand figures in `runOutTail.test.ts`). Then each year's median over the
 * futures with someone living, and over those in a survivor year, against the reading; each against the median the old
 * fold made, with each year from the run-out at the rule's last ask (`tally.ratio[D]`): never above it. Fact 3's block
 * is recounted the same way, from max(D + 1, start year), by base (one of you from the future's first-death year): a pair
 * only where the plan has living spending that year, its future counted either way; whether the plan as entered was out of
 * money by then is read off the entered run's own list of run-out years (`entered`), not off the rule's facts.
 */
function afterRunOutRecount(
  label: string,
  read: SpendingRuleRead,
  entered: readonly number[],
): { readonly lower: { readonly living: number; readonly survivor: number }; readonly pairs: number; readonly zeroPlanYears: number; readonly enteredOut: number } {
  const years = read.medianRatioByYear.length
  const now = Array.from({ length: years }, (): number[] => [])
  const old = Array.from({ length: years }, (): number[] => [])
  const nowS = Array.from({ length: years }, (): number[] => [])
  const oldS = Array.from({ length: years }, (): number[] => [])
  const newBase = () => ({ paid: [] as number[], entered: [] as number[], essentials: [] as number[], futures: new Set<number>(), nothing: 0, nothingIn: new Set<number>(), enteredOut: 0 })
  const bases = { couple: newBase(), alone: newBase() }
  let zeroPlanYears = 0
  for (const f of record.futures) {
    const D = f.depletionYear
    for (let t = 0; t < f.horizon && t < years; t++) {
      let r: number
      if (D === NEVER_DEPLETED || t < D) r = f.ratio[t]!
      else if (t < f.facts.startYear) r = 1
      else {
        const entry = f.tail?.[t - D]
        expect(entry?.t, `${label}: future ${f.p}'s tail holds year ${t}`).toBe(t)
        const terms = f.terms[t]!
        const paid = runOutYearPaid({ entry: entry!, terms, last: f.ratio[D]!, runOutDelta: f.delta[D]! })
        r = paid.ratio
        if (t > D) {
          const b = bases[f.facts.firstDeathYear !== undefined && t >= f.facts.firstDeathYear ? 'alone' : 'couple']
          b.futures.add(f.p)
          if (!(terms.living > 0)) zeroPlanYears++
          else {
            b.paid.push(paid.living)
            b.entered.push(terms.living)
            b.essentials.push(terms.living - terms.cuttable)
            if (entered[f.p] !== NEVER_DEPLETED && entered[f.p]! <= t) b.enteredOut++
            if (Math.round(paid.living * 100) <= 0) {
              b.nothing++
              b.nothingIn.add(f.p)
            }
          }
        }
      }
      const was = D === NEVER_DEPLETED || t < D ? f.ratio[t]! : f.ratio[D]!
      now[t]!.push(r)
      old[t]!.push(was)
      if (f.facts.firstDeathYear !== undefined && t >= f.facts.firstDeathYear) {
        nowS[t]!.push(r)
        oldS[t]!.push(was)
      }
    }
  }
  let lowerLiving = 0
  let lowerSurvivor = 0
  for (let t = 0; t < years; t++) {
    for (const [name, got, xs, was] of [
      ['fact 1', read.medianRatioByYear[t]!, now[t]!, old[t]!],
      ['fact 4', read.survivorMedianRatioByYear[t]!, nowS[t]!, oldS[t]!],
    ] as const) {
      if (xs.length === 0) continue
      expect(got, `${label}: year ${t}'s ${name} median, recounted`).toBeCloseTo(middle(xs), 12)
      expect(got, `${label}: year ${t}'s ${name} median never above the old fold's`).toBeLessThanOrEqual(middle(was) + 1e-12)
      if (got < middle(was) - 1e-9) {
        if (name === 'fact 1') lowerLiving++
        else lowerSurvivor++
      }
    }
  }
  for (const name of ['couple', 'alone'] as const) {
    const b = bases[name]
    const got = read.afterRunOut?.[name]
    expect(got === undefined, `${label}: fact 3's ${name} base is present exactly where it has a pair`).toBe(b.paid.length === 0)
    if (got === undefined) continue
    expect([got.years, got.futures, got.yearsWithNothing, got.futuresWithNothing, got.yearsEnteredOut], `${label}: fact 3's ${name} counts`).toEqual([
      b.paid.length,
      b.futures.size,
      b.nothing,
      b.nothingIn.size,
      b.enteredOut,
    ])
    expect([got.essentialsLow, got.essentialsHigh], `${label}: fact 3's ${name} essentials, over its own years`).toEqual([Math.min(...b.essentials), Math.max(...b.essentials)])
    expect(got.livingPaid, `${label}: fact 3's ${name} paid median`).toBeCloseTo(middle(b.paid), 6)
    expect(got.livingEntered, `${label}: fact 3's ${name} entered median`).toBeCloseTo(middle(b.entered), 6)
  }
  expect(read.afterRunOut === undefined, `${label}: the block is absent exactly where no base has a pair`).toBe(bases.couple.paid.length + bases.alone.paid.length === 0)
  return {
    lower: { living: lowerLiving, survivor: lowerSurvivor },
    pairs: bases.couple.paid.length + bases.alone.paid.length,
    zeroPlanYears,
    enteredOut: bases.couple.enteredOut + bases.alone.enteredOut,
  }
}

interface CountedYear {
  readonly kind: 'lower' | 'essentials'
  readonly spent: number
  readonly plan: number
}

describe('pass 3c, on real runs: every printed end is a figure some counted year met, every counted year lies inside, and the count recounts', () => {
  for (const [label, draft] of Object.entries(HOUSEHOLDS)) {
    it(label, () => {
      const p = buildSpineParams(draft)
      if (p === null || p === undefined) throw new Error(`[test] ${label} builds no params`)
      const params = { ...p, paths: 400 }
      record.on = true
      const out = simulate(params, draft.seed!)
      record.on = false
      if (out.indeterminate || out.infeasible) throw new Error(`[test] ${label}: ${out.reason}`)
      const read = out.distribution.rule as SpendingRuleRead
      const facts = reduceRuleFacts(read, params.people.map((x) => x.currentAge), out.distribution.depletionYears)
      expect(record.futures.length, '[test setup] one fold per future that ran').toBeGreaterThan(300)
      const bases: Record<'couple' | 'alone', CountedYear[]> = { couple: [], alone: [] }
      let counted = 0
      // Funded years only (the run-out population council, 2026-12-13): a future that ran out is read up to the year
      // before its run-out year. Each future's years on a limit are counted too (measured ruling 4), and (B-H5, fix round
      // 2) whether any of those years spent a cent or more under its plan, on a limit or not.
      const years: number[] = []
      let underCount = 0
      // Council P's Q1: each future's funded years above its plan, where it has any, replayed from its own terms.
      const aboveYears: number[] = []
      for (const f of record.futures) {
        let onLimit = 0
        let under = 0
        // Section E part 2: the funded years a cent or more ABOVE the plan, the run-out year never among them.
        let above = 0
        const funded = f.depletionYear === NEVER_DEPLETED ? f.ruleLiving.length : f.depletionYear
        for (let t = f.facts.startYear; t < funded; t++) {
          const yt = f.terms[t]
          if (yt !== undefined && Math.round((yt.living - f.ruleLiving[t]!) * 100) > 0) under = 1
          if (yt !== undefined && Math.round((f.ruleLiving[t]! - yt.living) * 100) > 0) above++
          const kind = limitSpent(f.rule, f.terms[t], f.ruleLiving[t]!)
          if (kind === null) continue
          onLimit++
          bases[f.facts.firstDeathYear !== undefined && t >= f.facts.firstDeathYear ? 'alone' : 'couple'].push({ kind, spent: f.ruleLiving[t]!, plan: f.terms[t]!.living })
        }
        if (onLimit > 0) {
          counted++
          years.push(onLimit)
        }
        expect(read.yearsOnLimit[f.p], `${label}: future ${f.p}'s years on a limit`).toBe(onLimit)
        expect(read.yearBelowPlan[f.p], `${label}: future ${f.p}'s funded year under its plan`).toBe(under)
        expect(read.yearsAbovePlan[f.p], `${label}: future ${f.p}'s funded years above its plan`).toBe(above)
        if (above > 0) aboveYears.push(above)
        underCount += under
      }
      // R14's pair and its mirror, from the two passes' run-out years and the counts above (section E part 2).
      const entered = out.distribution.depletionYears
      const ruleOut = (i: number) => read.depletionYears[i] !== NEVER_DEPLETED
      const enteredOut = (i: number) => entered[i] !== NEVER_DEPLETED
      const futuresIdx = read.depletionYears.map((_, i) => i)
      const lost = futuresIdx.filter((i) => ruleOut(i) && !enteredOut(i))
      const saved = futuresIdx.filter((i) => !ruleOut(i) && enteredOut(i))
      expect([facts.lostFutures, facts.lostFuturesAbovePlan], `${label}: R14's pair`).toEqual([lost.length, lost.filter((i) => read.yearsAbovePlan[i]! > 0).length])
      expect([facts.savedFutures, facts.savedBelowPlan], `${label}: its mirror`).toEqual([saved.length, saved.filter((i) => read.yearBelowPlan[i] === 1).length])
      expect(facts.yearOnLimitFutures, `${label}: the count`).toBe(counted)
      expect(facts.yearBelowPlanFutures, `${label}: the futures with a year under the plan`).toBe(underCount)
      expect(underCount, `${label}: never fewer than the futures on a limit`).toBeGreaterThanOrEqual(counted)
      // The typical count: the middle of the counted futures' years (the mean of the two middles for an even count).
      const sorted = [...years].sort((a, b) => a - b)
      const mid = sorted.length >> 1
      const typical = sorted.length === 0 ? undefined : sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1]! + sorted[mid]!) / 2
      expect(facts.yearsOnLimitMedian, `${label}: the typical years on a limit`).toBe(typical)
      // Council P's Q1: the futures above the plan and their typical years, by the same middle (absent where none).
      const aboveSorted = [...aboveYears].sort((a, b) => a - b)
      const aboveMid = aboveSorted.length >> 1
      const aboveTypical = aboveSorted.length === 0 ? undefined : aboveSorted.length % 2 === 1 ? aboveSorted[aboveMid] : (aboveSorted[aboveMid - 1]! + aboveSorted[aboveMid]!) / 2
      expect([facts.yearAbovePlanFutures, facts.yearsAbovePlanMedian], `${label}: the futures above the plan and their typical years`).toEqual([aboveSorted.length, aboveTypical])
      expect('yearsAbovePlanMedian' in facts, `${label}: the median's key only where some future is above`).toBe(aboveSorted.length > 0)
      // U11 round 1, item E1: the drift's run-out count, recounted from each future's own horizon and run-out year: among
      // the futures with someone living in the drift's year, those whose run-out year is at or before it.
      const drift = facts.drift
      if (drift !== undefined) {
        // Whose age, by the plan's own ages and each future's own horizon: every person's latest of 90, 85 and 80 at which
        // at least half the futures have someone living, then the latest of those years, the younger person's on a tie.
        const ages = params.people.map((x) => x.currentAge)
        const half = (t: number) => t >= 0 && 2 * record.futures.filter((f) => t < f.horizon).length >= record.futures.length
        const own = ages.flatMap((a, person) => [90, 85, 80].filter((age) => half(age - a)).slice(0, 1).map((age) => ({ person, age, year: age - a, now: a })))
        const [whose] = own.sort((x, y) => y.year - x.year || x.now - y.now)
        expect([drift.person, drift.age, drift.year], `${label}: whose age the drift is read at`).toEqual([whose!.person, whose!.age, whose!.year])
        const living = record.futures.filter((f) => drift.year < f.horizon)
        expect(drift.living, `${label}: the drift's living futures`).toBe(living.length)
        expect(drift.ranOutBy, `${label}: the drift's futures already run out`).toBe(living.filter((f) => f.depletionYear !== NEVER_DEPLETED && f.depletionYear <= drift.year).length)
      }
      if (label === 'bgtyped5_noskip') expect(drift?.ranOutBy, `[test setup] ${label}'s drift holds futures that ran out, so the recount binds`).toBeGreaterThan(0)
      // U11 round 2, item P1: fact 4's count, recounted the same way over each year's survivor-year futures (someone
      // living, in or after the future's own first-death year), every year of the run, and at the drift's year.
      const inSurvivorYear = (f: Folded, t: number) => t < f.horizon && f.facts.firstDeathYear !== undefined && t >= f.facts.firstDeathYear
      const ranOutBy = (f: Folded, t: number) => f.depletionYear !== NEVER_DEPLETED && f.depletionYear <= t
      read.survivorRanOutByYear.forEach((n, t) => {
        const ys = record.futures.filter((f) => inSurvivorYear(f, t))
        expect([read.survivorCountByYear[t], n], `${label}: year ${t}'s survivor-year futures and those run out`).toEqual([ys.length, ys.filter((f) => ranOutBy(f, t)).length])
      })
      const sd = facts.survivorDrift
      if (sd !== undefined && drift !== undefined) {
        const ys = record.futures.filter((f) => inSurvivorYear(f, drift.year))
        expect([sd.futures, sd.ranOutBy], `${label}: fact 4's futures and those already run out`).toEqual([ys.length, ys.filter((f) => ranOutBy(f, drift.year)).length])
      }
      if (label === 'fc_x06') expect((sd?.ranOutBy ?? 0) * 2, `[test setup] ${label}: half or more of fact 4's futures ran out, so the recount binds`).toBeGreaterThanOrEqual(sd?.futures ?? 1)
      const moved = afterRunOutRecount(label, read, entered)
      // The witness (insight 029): on the two households where futures run out most, both medians read lower than the old
      // fold's somewhere, and fact 3's block is gathered from real pairs.
      if (label === 'bgtyped5_noskip' || label === 'fc_x06') {
        expect(moved.pairs, `[test setup] ${label} has years after a run-out`).toBeGreaterThan(0)
        expect(moved.lower.living, `${label}: some year of fact 1's median strictly lower`).toBeGreaterThan(0)
        expect(moved.lower.survivor, `${label}: some year of fact 4's median strictly lower`).toBeGreaterThan(0)
      }
      // The after-run-out review's witnesses: some pairs sit after the plan as entered's own run-out and some do not; years
      // that ask nothing for living are met and left out; and the pairs' essentials are not the whole run's span.
      if (label === 'bgtyped5_noskip') expect([moved.enteredOut > 0, moved.enteredOut < moved.pairs], `[test setup] ${label}: out as entered in some of those years, not all`).toEqual([true, true])
      if (label === 'bg_x06_ends') expect(moved.zeroPlanYears, `[test setup] ${label}: years after a run-out that ask nothing for living`).toBeGreaterThan(0)
      if (label === 'bg_x08_mortgage') {
        expect(read.afterRunOut!.couple!.essentialsHigh, `[test setup] ${label}: those years hold lower essentials than the plan's first ones`).toBeLessThan(facts.coupleEssentials!.high)
      }
      // A lower share of 0: no year was cut, so nothing counts and no limit prints.
      if (label.endsWith('fc0')) expect([counted, underCount], `${label}: no year under its plan`).toEqual([0, 0])
      const whole = (v: number) => Math.round(v)
      for (const name of ['couple', 'alone'] as const) {
        const ys = bases[name]
        const b: RuleLimitBase | undefined = read.limitsMet[name]
        expect(b === undefined, `${label}: the ${name} base is present exactly where a counted year fell in it`).toBe(ys.length === 0)
        if (b === undefined) continue
        const kinds = new Set(ys.map((y) => y.kind))
        expect(b.kind, `${label}: what the ${name} base met`).toBe(kinds.size === 2 ? 'both' : [...kinds][0])
        const met = (end: number, of: (y: CountedYear) => number, kind?: CountedYear['kind']) => ys.some((y) => (kind === undefined || y.kind === kind) && whole(of(y)) === whole(end))
        for (const [end, v, of, kind] of [
          ['limitLow', b.limitLow, (y: CountedYear) => y.spent, undefined],
          ['limitHigh', b.limitHigh, (y: CountedYear) => y.spent, undefined],
          ['planLow', b.planLow, (y: CountedYear) => y.plan, undefined],
          ['planHigh', b.planHigh, (y: CountedYear) => y.plan, undefined],
          ...(b.lower ? ([['lower.low', b.lower.low, (y: CountedYear) => y.spent, 'lower'], ['lower.high', b.lower.high, (y: CountedYear) => y.spent, 'lower']] as const) : []),
          ...(b.essentials ? ([['essentials.low', b.essentials.low, (y: CountedYear) => y.spent, 'essentials'], ['essentials.high', b.essentials.high, (y: CountedYear) => y.spent, 'essentials']] as const) : []),
        ] as const) {
          expect(met(v, of, kind), `${label}: the ${name} base's ${end} ($${whole(v)}) is a figure a counted year met`).toBe(true)
        }
        for (const y of ys) {
          expect(whole(y.spent), `${label}: a counted ${name} year inside its limit's figures`).toBeGreaterThanOrEqual(whole(b.limitLow))
          expect(whole(y.spent)).toBeLessThanOrEqual(whole(b.limitHigh))
          expect(whole(y.plan), `${label}: a counted ${name} year inside its plan's figures`).toBeGreaterThanOrEqual(whole(b.planLow))
          expect(whole(y.plan)).toBeLessThanOrEqual(whole(b.planHigh))
        }
      }
      // On a limit, the caption's figures are these; off one, none print.
      const d = facts.deepest
      if (d !== undefined && (d.ranOut === true ? d.limit !== undefined : d.atLimit !== 'none')) expect(d.limit, `${label}: the caption reads the counted years' figures`).toBe(read.limitsMet)
      if (label === 'car0_fc' || label === 'rated_fc' || label === 'mortgagefc' || label === 'rampfc') expect(d !== undefined && d.ranOut !== true ? d.atLimit : undefined, `[test setup] ${label}'s pick sits on a limit`).not.toBe('none')
    })
  }
})
