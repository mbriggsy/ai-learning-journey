/**
 * U10's small read, L-H4: the Living drawer's and Settings → Methodology's trigger lines on a typed starting share. The
 * engine's half is pinned by hand in `src/engine/__tests__/spendingRule.test.ts` ("a typed 5% on a plan whose own
 * start-year share is 4.2% moves both share lines"); this file holds the words' figures to it:
 *  - each figure `triggerReadingOf` prints is the line the engine's own year step (`openRuleYear`, `settleRuleYear`)
 *    crosses: savings a hair past it move, a hair short of it do not, on both sides of the steady market;
 *  - the first-year sentence's two shares (A-H6, L-W5) are where the first year's check flips;
 *  - on the walked seed (`budgetguardrails`, all retired) every future starts from one share, so one scale holds in every
 *    future, and it is the share the shell hands the drawer and Settings (`steadyStats`, the Snapshot ring's figure).
 * Expected words are typed by hand.
 */
import { describe, expect, it } from 'vitest'
import { RULE_EVENT, newRuleState, openRuleYear, settleRuleYear, type RuleFutureFacts } from '@engine/spendingRule'
import { simulate, steadyFuture } from '@engine/simulate'
import type { NamedFuture, SpendingRule, SpendingRuleYearTerms } from '@shared/model'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '../devSeeds'
import { copy, slots } from '../copy'
import { firstCheckOf, triggerReadingOf } from '../spendStyleFigures'
import { steadyStats } from '../screens/dashboard/snapshotView'

const FACTS: RuleFutureFacts = { startYear: 0, firstDeathYear: undefined, firstPersonAge: 65, survivorAge: undefined, ranOutAsEnteredYear: undefined }
const T: SpendingRuleYearTerms = { netUnclamped: 80_000, living: 80_000, cuttable: 80_000 }
const rule = (startingRate: number): SpendingRule => ({
  style: 'guardrails',
  cutBeforeAge: 80,
  raiseBeforeAge: 80,
  cutTriggerShare: 0.2,
  raiseTriggerShare: 0.2,
  cutSize: 0.1,
  raiseSize: 0.1,
  skipInflationAfterLoss: false,
  startingRate,
})

/** Year 1's landing year as the start year reads it: income covers it, so a move the start year finds due is held back
 *  (R5n's gate for a cut, R5s's stop for a raise from 1) and year 1 opens with the spending share at 100%. */
const COVERED: SpendingRuleYearTerms = { netUnclamped: -1_000_000, living: 80_000, cuttable: 80_000 }

/** The start year on 2,000,000 at the plan's own share, then year 1 with savings at `ratio` of the steady path (which
 *  stays at 2,000,000: each year draws and credits the same dollars). Year 1 draws little, so the raise's level line
 *  never stops it and the share test alone decides. Returns year 1's events. */
function yearOne(typed: number, own: number, ratio: number): number {
  const r = rule(typed)
  const s = newRuleState()
  const drawn = own * 2_000_000
  const settle = (t: number, opening: number, ruleDollars: number, nextTerms: SpendingRuleYearTerms) => {
    openRuleYear(s, r, FACTS, t, opening)
    return settleRuleYear(s, r, FACTS, { t, opening, ruleDollars, enteredDollars: drawn, enteredCredits: drawn, steadyGrowth: 1, terms: T, nextTerms, skipFactor: undefined })
  }
  settle(0, 2_000_000, drawn, COVERED)
  expect(s.m).toBe(1)
  expect(s.steadySavings).toBe(2_000_000)
  return settle(1, ratio * 2_000_000, 1_000, T)
}

/** Where the line sits as savings over the steady path's, from the printed gap: under it a cut, over it a raise. */
function ratioOf(gap: { readonly percent: string; readonly side: 'behind' | 'ahead' }, exact: number): number {
  const r = gap.side === 'behind' ? 1 - exact : 1 + exact
  expect(Math.abs(Math.abs(r - 1) * 100 - Number(gap.percent))).toBeLessThan(0.5)
  return r
}

describe('a typed start’s trigger figures are the engine’s own lines (L-H4)', () => {
  // A first-year share of about 4.2%: the walked seed's own until 2026-12-19, when its savings went from $830,000 to $900,000.
  const OWN = 0.041967421686747
  /** The walked seed's own now (`budgetguardrails`, the run below reads it): the same $34,832.96 draw over $900,000. */
  const SEED_OWN = 34_832.96 / 900_000

  it('5% typed: a cut at savings more than about 30% behind, 1.43 times; a raise at more than about 5% ahead, 0.95 times', () => {
    const cut = triggerReadingOf('cut', 0.2, 0.05, OWN, false)
    const raise = triggerReadingOf('raise', 0.2, 0.05, OWN, false)
    // 1.2 × 5 ÷ 4.1967 = 1.4297 and 0.8 × 5 ÷ 4.1967 = 0.9531 (hand arithmetic); savings at 1 ÷ 1.4297 = 0.6995 and
    // 1 ÷ 0.9531 = 1.0492 of the steady path's.
    expect(cut).toEqual({ kind: 'typed', start: '5', now: '4.2', times: '1.43', about: true, same: false, gap: { percent: '30', about: true, more: true, side: 'behind' } })
    expect(raise).toEqual({ kind: 'typed', start: '5', now: '4.2', times: '0.95', about: true, same: false, gap: { percent: '5', about: true, more: true, side: 'ahead' } })
    const cutAt = OWN / (1.2 * 0.05)
    const raiseAt = OWN / (0.8 * 0.05)
    if (cut?.kind !== 'typed' || raise?.kind !== 'typed') throw new Error('[test] not the typed form')
    ratioOf(cut.gap, 1 - cutAt)
    ratioOf(raise.gap, raiseAt - 1)
    expect(yearOne(0.05, OWN, cutAt * (1 - 1e-6))).toBe(RULE_EVENT.cut)
    expect(yearOne(0.05, OWN, cutAt * (1 + 1e-6))).toBe(0)
    expect(yearOne(0.05, OWN, raiseAt * (1 + 1e-6))).toBe(RULE_EVENT.raise)
    expect(yearOne(0.05, OWN, raiseAt * (1 - 1e-6))).toBe(0)
    // The words, both hosts.
    expect(slots.spendStyleTriggerTimes('cut', '1.2', cut)).toBe(
      'You chose to start from 5%, and your plan draws about 4.2% this year. So a cut needs the spending share to be more than about 1.43 times the savings share. Before the rule first changes your spending, that is savings more than about 30% behind a steady market.',
    )
    expect(slots.spendStyleTriggerTimes('raise', '0.8', raise)).toBe(
      'You chose to start from 5%, and your plan draws about 4.2% this year. So a raise needs the spending share to be less than about 0.95 times the savings share. Before the rule first changes your spending, that is savings more than about 5% ahead of a steady market.',
    )
    expect(slots.settingsSpendRuleCut('Alex', false, 80, '10', '20', cut)).toBe(
      // U11's A4: the scaled multiple leads, the box's setting named after it.
      'Your cut: Guardrails can lower your spending by 10% each year the spending share is more than about 1.43 times the savings share. You set 20%, but starting from 5% moves that trigger, because your plan draws about 4.2% this year. Before Guardrails first changes your spending, a cut needs savings more than about 30% behind a steady market. A cut can come only before Alex turns 80.',
    )
  })

  it('3% typed, below the plan’s own: the cut line sits ahead of the steady market (a cut even on it), the raise line far ahead', () => {
    const cut = triggerReadingOf('cut', 0.2, 0.03, OWN, false)
    const raise = triggerReadingOf('raise', 0.2, 0.03, OWN, false)
    // 1.2 × 3 ÷ 4.1967 = 0.8578: savings under 1.1658 of the steady path's cut, so "less than about 17% ahead"; the raise
    // at 0.8 × 3 ÷ 4.1967 = 0.5719, savings over 1.7486 of it, "more than about 75% ahead".
    expect(cut).toMatchObject({ times: '0.86', gap: { percent: '17', more: false, side: 'ahead' } })
    expect(raise).toMatchObject({ times: '0.57', gap: { percent: '75', more: true, side: 'ahead' } })
    const cutAt = OWN / (1.2 * 0.03)
    expect(yearOne(0.03, OWN, 1)).toBe(RULE_EVENT.cut) // the steady market itself cuts
    expect(yearOne(0.03, OWN, cutAt * (1 - 1e-6))).toBe(RULE_EVENT.cut)
    expect(yearOne(0.03, OWN, cutAt * (1 + 1e-6))).toBe(0)
    expect(slots.spendStyleTriggerTimes('cut', '1.2', cut)).toContain('that is savings less than about 17% ahead of a steady market.')
  })

  it('6% typed: the raise line sits behind the steady market (a raise can come with savings behind it)', () => {
    const raise = triggerReadingOf('raise', 0.2, 0.06, OWN, false)
    // 0.8 × 6 ÷ 4.1967 = 1.1438: savings over 0.8743 of the steady path's raise, "less than about 13% behind".
    expect(raise).toMatchObject({ times: '1.14', gap: { percent: '13', more: false, side: 'behind' } })
    const raiseAt = OWN / (0.8 * 0.06)
    expect(yearOne(0.06, OWN, raiseAt * (1 + 1e-6))).toBe(RULE_EVENT.raise)
    expect(yearOne(0.06, OWN, raiseAt * (1 - 1e-6))).toBe(0)
  })

  it('the box’s multiple never prints on a typed start: words where no scale is known; the box’s own reading at a worked-out start or an own share of 0', () => {
    expect(triggerReadingOf('cut', 0.2, 0.05, undefined, false)).toEqual({ kind: 'moves', start: '5', working: false })
    expect(triggerReadingOf('cut', 0.2, 0.05, OWN, true)).toEqual({ kind: 'moves', start: '5', working: true })
    expect(triggerReadingOf('raise', 0.2, Number.NaN, OWN, false)).toEqual({ kind: 'moves', start: null, working: false })
    // An own share of 0: the settle keeps the scale at 1, so the box's line is the engine's.
    expect(triggerReadingOf('cut', 0.2, 0.05, 0, false)).toEqual({ kind: 'calculated', gap: { percent: '17', about: true, more: true, side: 'behind' } })
    expect(triggerReadingOf('raise', 0.2, 'calculated', OWN, false)).toEqual({ kind: 'calculated', gap: { percent: '25', about: false, more: true, side: 'ahead' } })
    // A typed share that scales by a hair: the multiple prints as the box's, so no "not".
    const near = triggerReadingOf('cut', 0.2, 0.042, OWN, false)
    expect(near).toMatchObject({ kind: 'typed', times: '1.2', same: true })
    expect(slots.spendStyleTriggerTimes('cut', '1.2', near)).toBe(
      'Before the rule first changes your spending, that is savings more than about 17% behind a steady market.',
    )
    for (const r of [triggerReadingOf('cut', 0.2, 0.05, undefined, false), triggerReadingOf('cut', 0.2, 0.05, OWN, true), triggerReadingOf('cut', 0.2, 0.05, OWN, false)]) {
      expect(slots.spendStyleTriggerTimes('cut', '1.2', r)).not.toMatch(/ 1\.2 times/)
    }
    expect(slots.spendStyleTriggerTimes('cut', '1.2', triggerReadingOf('cut', 0.2, 0.05, OWN, true))).toBe(
      'You chose to start from 5%. In a future that draws less than that in its first year with no one working, a cut comes later. In one that draws more, it comes sooner.',
    )
    // A one-time cost this year: the check compares the typed share with the draw without it, so the words say so.
    expect(slots.spendStyleTriggerTimes('cut', '1.2', triggerReadingOf('cut', 0.2, 0.1, undefined, false, true))).toBe(
      'You chose to start from 10%. If your plan draws less than that in its first year, a cut comes later. If it draws more, it comes sooner. When B9 compares the two, it leaves out one-time costs.',
    )
    expect(slots.spendStyleTriggerTimes('raise', '0.8', triggerReadingOf('raise', 0.2, Number.NaN, OWN, false))).toBe(
      'The share you enter moves this line. If your plan draws less than that in its first year, a raise comes sooner. If it draws more, it comes later.',
    )
    expect(copy.spendStyleStartOwnHelp).toContain('If you enter more than your plan draws, cuts come later and raises come sooner.')
  })

  it('the first-year sentence’s two shares are where the first year’s check flips (A-H6, L-W5)', () => {
    const f = firstCheckOf(OWN, 0.05, 0.2, 0.2)
    expect(f).toEqual({ cutBelow: '3.5', raiseAbove: '5.25', move: 'none' })
    const first = (typed: number): number => {
      const r = rule(typed)
      const s = newRuleState()
      const drawn = OWN * 2_000_000
      openRuleYear(s, r, FACTS, 0, 2_000_000)
      return settleRuleYear(s, r, FACTS, { t: 0, opening: 2_000_000, ruleDollars: drawn, enteredDollars: drawn, enteredCredits: drawn, steadyGrowth: 1, terms: T, nextTerms: T, skipFactor: undefined })
    }
    expect(first((OWN / 1.2) * (1 - 1e-6))).toBe(RULE_EVENT.cut)
    expect(first((OWN / 1.2) * (1 + 1e-6))).toBe(0)
    expect(first((OWN / 0.8) * (1 + 1e-6))).toBe(RULE_EVENT.raise)
    expect(first((OWN / 0.8) * (1 - 1e-6))).toBe(0)
    expect(slots.settingsSpendRuleStartTyped('5', '4.2', f)).toContain(
      'At 5%, the first year’s check makes no cut or raise. That takes a share under about 3.5% for a cut, or over about 5.25% for a raise.',
    )
    // U11 round 2, S2: a move that cannot come in the first year is never named, nor its share given. At 6% a raise would
    // be due (own ÷ 6% = 0.70, under 0.8), at 3% a cut (1.40, over 1.2); with that move closed the check makes none.
    expect(firstCheckOf(OWN, 0.06, 0.2, 0.2)!.move, '[test setup]').toBe('raise')
    expect(firstCheckOf(OWN, 0.03, 0.2, 0.2)!.move, '[test setup]').toBe('cut')
    expect(firstCheckOf(OWN, 0.06, 0.2, 0.2, { cut: true, raise: false })).toEqual({ cutBelow: '3.5', raiseAbove: null, move: 'none' })
    expect(firstCheckOf(OWN, 0.03, 0.2, 0.2, { cut: false, raise: true })).toEqual({ cutBelow: null, raiseAbove: '5.25', move: 'none' })
    expect(firstCheckOf(OWN, 0.03, 0.2, 0.2, { cut: true, raise: false })).toEqual({ cutBelow: '3.5', raiseAbove: null, move: 'cut' })
    expect(firstCheckOf(OWN, 0.06, 0.2, 0.2, { cut: false, raise: true })).toEqual({ cutBelow: null, raiseAbove: '5.25', move: 'raise' })
  })

  it('on the walked seed, all retired, every future starts from one share, so one scale holds in every future; it is the share the shell hands down', () => {
    const base = DEV_SEEDS.budgetguardrails
    const g = base.spendingStyle
    if (g?.style !== 'guardrails') throw new Error('[test] the seed holds no Guardrails')
    const params = buildSpineParams({ ...base, spendingStyle: { ...g, startingRate: 0.05 } })
    if (params === null || params === undefined) throw new Error('[test] no params')
    const one = { ...params, paths: 1 }
    const steady = steadyFuture(one)
    const futures: NamedFuture[] = [
      steady,
      { ...steady, stockZ: steady.stockZ.map(() => -2), bondZ: steady.bondZ.map(() => -2) },
      { ...steady, stockZ: steady.stockZ.map(() => 2), bondZ: steady.bondZ.map(() => 2) },
      { ...steady, stockZ: steady.stockZ.map((_, i) => (i % 2 === 0 ? -1.7 : 1.5)), longevityU: steady.longevityU.map((u) => u * 0.6) },
    ]
    const starts = futures.map((f) => {
      const out = simulate(one, 11, { namedFuture: f, ledgerRows: true, ledgerTrack: 'rule' })
      if (out.indeterminate || out.infeasible) throw new Error('[test] the run did not resolve')
      const y0 = out.distribution.ledgerRows?.[0]?.ruleYear
      if (y0?.test === undefined) throw new Error('[test] no rule reading in the start year')
      return { rate: y0.watchedRate, x: y0.test.x }
    })
    // One own share, and the start year's x = own ÷ typed (the scale's inverse), in every future.
    for (const s of starts) expect(s).toEqual(starts[0])
    expect(starts[0]!.x).toBeCloseTo(starts[0]!.rate / 0.05, 12)
    expect(starts[0]!.rate).toBeCloseTo(SEED_OWN, 14)
    // The share the shell hands down: the steady future's first retired year on the plan as entered (`Shell.tsx`).
    const { spendingRule: _r, ...entered } = one
    const out = simulate(entered, 11, { namedFuture: steady, ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error('[test] the steady run did not resolve')
    const pct = steadyStats(out.distribution.ledgerRows ?? [], { route: 'spine', startCalendarYear: 2026 }).ratePercent
    expect(pct).not.toBeNull()
    expect(pct! / 100).toBeCloseTo(starts[0]!.rate, 14)
  })
})
