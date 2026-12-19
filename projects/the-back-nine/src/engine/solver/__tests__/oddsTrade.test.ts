/**
 * The quarter-point rule for a household still working (D1, Briggsy's ruling of 2026-12-18): a plan exactly a quarter of a
 * point behind the best odds is always in, one future more is always out, the goal then ranks on the middle future's figure
 * (the one the page prints, never the average), and the payload says what that gave up and bought, on the second set of futures.
 */
import { describe, expect, it } from 'vitest'
import { NEVER_DEPLETED, type DepletionYear, type Distribution } from '@shared/model'
import { solverMinBPaths, solverWorkingOddsGive, workingTieTolerance } from '@engine/constants'
import type { CandidateOutcome } from '../../validation/evaluate'
import type { CandidateStrategy } from '../candidates'
import { oddsTradeFor } from '../oddsTrade'
import type { CandidateEvaluation } from '../search'
import { selectCore } from '../select'

const FUTURES = solverMinBPaths.value
const tolerance = workingTieTolerance(FUTURES)
const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

/** A scored outcome: `lasting` of `of` futures, and each future's lifetime tax (a few stand for all). */
function outcome(candidate: CandidateStrategy, lasting: number, of: number, tax: readonly number[], left: readonly number[] = tax.map(() => 0)): CandidateOutcome {
  const zeros = tax.map(() => 0)
  const depletionYears: readonly DepletionYear[] = Array.from({ length: of }, (_, i) => (i < lasting ? NEVER_DEPLETED : 20))
  const distribution: Distribution = {
    terminalValuesReal: left,
    depletionYears,
    survivalFraction: lasting / of,
    taxAware: {
      lifetimeTaxPaidReal: tax, terminalTaxableReal: left, terminalPretaxReal: zeros, terminalRothReal: zeros, terminalHsaReal: zeros, terminalTaxableBasisReal: zeros,
      lifetimeNetPremiumReal: zeros, lifetimeMedicareCostReal: zeros,
    },
  }
  return {
    kind: 'scored', candidate, distribution,
    score: { survival: lasting / of, lifetimeTaxMeanReal: mean(tax), lifetimeAllInCostMeanReal: mean(tax), terminalGrossMeanReal: mean(left), afterTaxBequestMeanReal: mean(left) },
  }
}
const CONVENTIONAL: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
const FILL: CandidateStrategy = { policy: 'bracket-fill', conversion: null, provenance: 'grid' }
const EVEN: CandidateStrategy = { policy: 'proportional', conversion: null, provenance: 'grid' }

describe('the quarter point', () => {
  it('is 40 futures of 16,000: at every count, 40 behind is in and 41 is out (a bare 0.0025 refuses 40 at most of them)', () => {
    expect([solverWorkingOddsGive.value, FUTURES]).toEqual([0.0025, 16_000])
    let bareRefuses = 0
    for (let best = 41; best <= FUTURES; best++) {
      const gap = (behind: number) => best / FUTURES - (best - behind) / FUTURES
      if (!(gap(40) <= tolerance) || gap(41) <= tolerance) throw new Error(`wrong at ${best}`)
      if (!(gap(40) <= 0.0025)) bareRefuses++
    }
    expect(bareRefuses, '[non-vacuity] the floats are why').toBeGreaterThan(5_000)
  })

  it('the goal ranks inside it, and nothing outside it wins', () => {
    const best = 13_940
    const pick = (goal: 'pay-less-tax' | 'leave-more', behind: number) => {
      const r = selectCore({
        // The cheaper, richer plan is `behind` futures back.
        outcomesA: [outcome(CONVENTIONAL, best, FUTURES, [900, 900], [100, 100]), outcome(FILL, best - behind, FUTURES, [880, 880], [120, 120])],
        goal, tieTolerance: tolerance, conventionalIndex: 0, rankOn: 'middle', ...(goal === 'leave-more' ? { heirBracket: 0.24 } : {}),
      })
      if (r.kind !== 'selected') throw new Error('[test] withheld')
      return r.winnerIndex
    }
    for (const goal of ['pay-less-tax', 'leave-more'] as const) expect([pick(goal, 40), pick(goal, 41)], goal).toEqual([1, 0])
  })

  it('the middle future ranks the goal, not the average one rich future pulls: the two pick different plans here', () => {
    // Equal odds. FILL is better in the middle future ($200 of tax, $500 left), EVEN on the average.
    const fill = outcome(FILL, 90, 100, [100, 200, 9_000], [100, 500, 600])
    const even = outcome(EVEN, 90, 100, [100, 300, 1_000], [100, 400, 9_000])
    const order = (goal: 'pay-less-tax' | 'leave-more', rankOn: 'average' | 'middle') => {
      const r = selectCore({ outcomesA: [even, fill], goal, tieTolerance: tolerance, shrinkage: 'off', rankOn, heirBracket: 0.24 })
      if (r.kind !== 'selected') throw new Error('[test] withheld')
      return r.rankedIndices
    }
    for (const goal of ['pay-less-tax', 'leave-more'] as const) {
      expect([order(goal, 'middle'), order(goal, 'average')], goal).toEqual([[1, 0], [0, 1]])
    }
  })

  it('plans level on the goal go to the better odds, never to list order: nothing is given up for nothing', () => {
    // Every middle future leaves $0. EVEN is 20 futures behind and first in the list, and is the conventional plan.
    const none = (c: CandidateStrategy, lasting: number) => outcome(c, lasting, FUTURES, [100, 100], [0, 0])
    for (const list of [[none(EVEN, 5_459), none(FILL, 5_479)], [none(FILL, 5_479), none(EVEN, 5_459)]]) {
      const conventionalIndex = list.findIndex((o) => o.candidate === EVEN)
      const r = selectCore({ outcomesA: list, goal: 'leave-more', tieTolerance: tolerance, conventionalIndex, rankOn: 'middle', heirBracket: 0.24 })
      expect(r.kind === 'selected' && list[r.winnerIndex]!.candidate).toBe(FILL)
    }
  })

  it('the middle ranks unshrunk: a small lead over the conventional plan stands', () => {
    // The lead is $1 in every future but one, where FILL costs far more, so the average's noise margin dwarfs it.
    const conventional = outcome(CONVENTIONAL, 90, 100, [100, 300, 1_000])
    const r = selectCore({ outcomesA: [conventional, outcome(FILL, 90, 100, [99, 299, 5_000])], goal: 'pay-less-tax', tieTolerance: tolerance, conventionalIndex: 0, rankOn: 'middle' })
    expect(r.kind === 'selected' && r.winnerIndex).toBe(1)
  })
})

describe('what the rule gave up and bought', () => {
  const ev = (id: string, candidate: CandidateStrategy, a: CandidateOutcome, b: CandidateOutcome): CandidateEvaluation => ({ id, candidate, a, b })
  // Ten futures on the second set. The middle figures are the medians, far from averages one rich future pulls up.
  const today = ev('today', EVEN, outcome(EVEN, 80, 100, [500, 500]), outcome(EVEN, 6, 10, [100, 300, 9_000]))
  const pick = ev('pick', FILL, outcome(FILL, 84, 100, [300, 300]), outcome(FILL, 8, 10, [90, 200, 9_900]))
  const odds = ev('odds', CONVENTIONAL, outcome(CONVENTIONAL, 85, 100, [450, 450]), outcome(CONVENTIONAL, 9, 10, [80, 260, 8_000]))
  const trade = oddsTradeFor({ evaluations: [today, pick, odds], goal: 'pay-less-tax', heirBracket: undefined, pick, runnerUp: odds, today })

  it('counts and middle figures come off the second set; the best-odds plan is the deciding set’s', () => {
    expect(trade.futures).toBe(10)
    expect([trade.pick, trade.today, trade.bestOdds].map((p) => [p.id, p.lasting, p.middleReal])).toEqual([['pick', 8, 200], ['today', 6, 300], ['odds', 9, 260]])
    expect(trade.runnerUp?.id).toBe('odds')
  })

  it('two plans tied at the best odds: the better middle figure is the one given up, though its average is worse', () => {
    const cheaper = ev('cheaper', EVEN, outcome(EVEN, 85, 100, [400, 400, 9_000]), outcome(EVEN, 9, 10, [70, 250, 8_000]))
    expect(oddsTradeFor({ evaluations: [today, pick, odds, cheaper], goal: 'pay-less-tax', heirBracket: undefined, pick, runnerUp: undefined, today }).bestOdds.id).toBe('cheaper')
  })

  it('leave more reads what is left after the heirs’ tax', () => {
    const rich = ev('rich', FILL, outcome(FILL, 84, 100, [1, 1], [700, 700]), outcome(FILL, 8, 10, [1, 1, 1], [100, 400, 9_000]))
    expect(oddsTradeFor({ evaluations: [rich], goal: 'leave-more', heirBracket: 0.24, pick: rich, runnerUp: undefined, today: rich }).pick.middleReal).toBe(400)
  })
})
