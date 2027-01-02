import { describe, expect, it } from 'vitest'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import type { ConversionLine, EnteredAccount, LedgerLoopRow, OneTimeInflow, PurchaseRecord, RothConversionLinePlan, RothConversionPlan, WhatIfLeverV6 } from '@shared/model'
import { applyBundle } from '@intake/whatIf'
import { saleKept } from '../../profile/drawers/oneTimeFields'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { planClockAnchor } from '../../../bandAnnotations'
import { applyState, leverTarget, pairedColumnsFor, railOffers, stopWords, withLever } from '../../../workbench/railChrome'
import { nominalDeflator } from '@intake/priceFrame'
import { composeRothOmissionsNote } from '../../../stateTaxDisclosure'
import {
  acaPricedForRun,
  buildSpineParams,
  buildTableBase,
  draftPretaxTotal,
  healthcarePriced,
  isDateRoute,
  medicareOnlyPriced,
  pricedStateForRun,
} from '@intake/intakeMap'
import { lineYearsInRun } from '@intake/conversionLines'
import { irmaa, medicareCostTrend, partB2026 } from '@engine/constants/health'
import { runEngine } from '@engine/engineProtocol'
import { tableRequestsOn, tableRunFor } from '../../../workbench/tableRun'
import { simulate } from '@engine/simulate'
import { acaTableForCoverageYear, fplForHousehold } from '@engine/healthOverlay'
import { bracketTopLineValue } from '@engine/magiLandscape'
import { formatCeilingDollar } from '../../../money'
import type { ModelAnswer } from '@store/memoryModel'
import type { RunRows } from '../cashFlowsView'
import { conversionLineChoice } from '../../../rothLinePlan'
import { headlineExtras, headlineReadingFor, planRunOffset, whatIfRunFor, type WhatIfSlotView } from '../../../workbench/whatIfRun'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING, UNSTYLED } from '../../../__tests__/styledAnswers'
import { yieldEstimateFlags } from '../../../yieldEstimateFlag'
import {
  acaCommit,
  claimCommit,
  depositCommit,
  employerCommit,
  lineAmountLine,
  lineCommit,
  addedIncomeWords,
  addedLoanWords,
  loanCommit,
  addedLineWords,
  drawerLine,
  mixCommit,
  moveBucket,
  oneTimeCommit,
  orderCommit,
  paceCommit,
  pickReadsLower,
  nextStretchForm,
  rothCommit,
  rothFieldsFor,
  rothFormsFor,
  rothModeFor,
  rothStretchesCommit,
  type RothCommit,
  type RothStretchForm,
  copayHelpReach,
  discountEndsReach,
  discountEndsWords,
  rothNotes,
  stockFallCommit,
  stopCommit,
  stopsCommit,
  stopsFormFrom,
  stopsMove,
  styleCommit,
  totalCommit,
  trayApply,
  trayView,
  withoutHidden,
  awaitingWithoutHidden,
  type TrayInput,
  type TrayRowView,
} from '../trayView'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * The Action Items tray's composer (plan 6, RC4, "The Action Items tray"): which rows show in which column group, the
 * compared values, the changed marks, how a typed value becomes a lever, the pending bundle's refusal by name, and
 * Apply's face. Everything U15's tests proved about the levers carries over here: deposits checked by the family-wide
 * rule (`applyBundle`'s `validateDraft`), the employer figure asked again on a lowered deposit, refusals by name, the
 * stop-year words for two earners, no lean words.
 */

const dip = DEV_SEEDS.dip
const retired = DEV_SEEDS.retired
const ANCHOR = planClockAnchor(dip.startCalendarYear, dip.startCalendarYear)

function input(draft: ScenarioDraft, over: Partial<TrayInput> = {}): TrayInput {
  const planStop = draft.people.some((p) => p.workStatus === 'working') ? { year: draft.startCalendarYear + 5 } : undefined
  return {
    draft,
    balancesYear: BALANCES_YEAR,
    offers: railOffers(draft, planStop),
    pending: [],
    committed: [],
    hidden: new Set(),
    awaitingEmployer: new Map(),
    anchor: planClockAnchor(draft.startCalendarYear, draft.startCalendarYear),
    ...over,
  }
}
const rowsOf = (v: ReturnType<typeof trayView>): TrayRowView[] => [...v.left, ...v.right].flatMap((s) => s.rows)
const row = (v: ReturnType<typeof trayView>, id: string) => rowsOf(v).find((r) => r.id === id)

describe('the column groups (ref 2.8’s table)', () => {
  it('a working household: Financial goals, Savings, Expenses on the left; Strategies on the right; the stop year offers the window only', () => {
    const v = trayView(input(dip))
    expect(v.left.map((s) => s.title)).toEqual([copy.traySectionGoals, copy.traySectionSavings, copy.traySectionExpenses])
    expect(v.right.map((s) => s.title)).toEqual([copy.traySectionStrategies])
    const stop = row(v, 'stop-year')!
    // Two earners: a year for each of them (schema version 24), both your plan's own.
    expect(stop.control).toMatchObject({
      kind: 'stops',
      value: { years: [dip.startCalendarYear + 5, dip.startCalendarYear + 5] },
      offer: { planYear: dip.startCalendarYear + 5, min: dip.startCalendarYear, max: dip.startCalendarYear + DATE_OFFSET_WINDOW_TOP },
    })
    expect(stop.notes).toEqual([stopWords(dip, railOffers(dip, { year: dip.startCalendarYear + 5 }).stop!.working, dip.startCalendarYear + 5), copy.trayStopsNote])
    // What a deposit change means rides the Savings group.
    expect(v.left.find((s) => s.id === 'savings')!.notes).toEqual([copy.workbenchRailDepositsSpent])
  })

  it('an all-retired household: no stop year and no deposits, so the left holds Expenses alone', () => {
    const v = trayView(input(retired))
    expect(v.left.map((s) => s.id)).toEqual(['expenses'])
    expect(row(v, 'stop-year')).toBeUndefined()
    expect(rowsOf(v).some((r) => r.lever === 'deposits')).toBe(false)
  })

  it('Social Security: its own row, then one indented row per person not yet claimed, by name, each compared as an age', () => {
    const v = trayView(input(dip))
    const group = row(v, 'claim-age')!
    expect(group).toMatchObject({ label: copy.traySocialSecurity, control: { kind: 'group' }, compared: '' })
    const claims = rowsOf(v).filter((r) => r.lever === 'claim-age' && r.control.kind === 'claim')
    expect(claims.length).toBe(railOffers(dip, { year: dip.startCalendarYear + 5 }).claims.length)
    for (const c of claims) {
      expect(c.indent).toBe(true)
      expect(c.compared).toMatch(/^Age \d+$/)
    }
  })

  it('a budget household’s expenses are its lines by id, and can take a new line; one without has the one figure', () => {
    const budgeted = Object.values(DEV_SEEDS).find((d) => (d.budget ?? []).some((l) => l.id !== undefined))!
    const v = trayView(input(budgeted))
    expect(v.canAddLine).toBe(true)
    expect(rowsOf(v).filter((r) => r.control.kind === 'line').length).toBe(budgeted.budget!.filter((l) => l.id !== undefined).length)
    const plain = trayView(input(retired))
    expect(plain.canAddLine).toBe(false)
    expect(row(plain, 'spending:total')!.compared).toBe(slots.trayDollars(retired.annualSpendingReal!.toLocaleString('en-US')))
  })
})

describe('a line that repeats or changes at its own rate, carried (gap 4’s U9; the tray offers neither)', () => {
  const car = { id: 'line-car', category: 'transportation', label: 'A new car', annualAmountReal: 40_000, tier: 'essentials', startYear: 0, everyYears: 5 } as const

  it('a repeat line’s row compares "$40,000 every 5 years", never "a year"; a line without one compares its dollars', () => {
    const v = trayView(input(DEV_SEEDS.daterepeat))
    expect(row(v, 'spending:line:line-car')!.compared).toBe(slots.trayLineEvery('40,000', 5))
    expect(slots.trayLineEvery('40,000', 5)).toBe('$40,000 every\u00a05\u00a0years') // "every 5 years" held on one line
    expect(row(v, 'spending:line:line-food')!.compared).toBe(slots.trayDollars('16,000'))
  })

  it('a tray edit of a line keeps its repeat and rate: the replace carries both, and a change to them alone is no change', () => {
    const rated = { ...car, growthRate: 0.03 }
    expect(lineCommit(rated, { ...rated, annualAmountReal: 45_000 })).toEqual({ kind: 'spending', op: 'replace', line: { ...rated, annualAmountReal: 45_000 } })
    expect(lineCommit(rated, { ...rated })).toBeNull()
    // KTD13: `sameLine` compares only what the tray can edit, so a repeat or rate that differs alone is no change (the
    // review of gap 4's line half: the arm above compared two identical lines and pinned nothing).
    expect(lineCommit(rated, { ...rated, growthRate: 0.07, everyYears: 3 })).toBeNull()
    expect(lineCommit({ ...car, growthRate: 0 }, car)).toBeNull()
  })

  it('an amount typed in the row takes the plan line’s repeat, and its start where it repeats; the rest is the shown line’s (gap 4’s leftover (b))', () => {
    const live = { ...car, everyYears: 4, startYear: 1 }
    const kept = { ...car, growthRate: 0.03, tier: 'discretionary' as const, startYear: 3, endYear: 20 }
    expect(lineAmountLine(live, kept, 35_000)).toEqual({ ...kept, everyYears: 4, startYear: 1, annualAmountReal: 35_000 })
    // A plan line that no longer repeats: the repeat goes, and the stored window stays (gap 2's stale window, phase moot).
    const { everyYears: _gone, ...flat } = live
    const got = lineAmountLine(flat, kept, 35_000)
    expect('everyYears' in got).toBe(false)
    expect(got.startYear).toBe(3)
    expect(got.endYear).toBe(20)
    // A plan line that never repeated, under a replace that never did: only the amount moves.
    const { everyYears: _none, ...plain } = car
    expect(lineAmountLine(plain, { ...plain, startYear: 2 }, 9_000)).toEqual({ ...plain, startYear: 2, annualAmountReal: 9_000 })
  })

  it('an added line that repeats reads "$40,000 every 5 years" on its row too; one without reads "a year"', () => {
    const v = trayView(input(dip, { pending: [{ kind: 'spending', op: 'add', line: car }] }))
    expect(row(v, 'spending:line:line-car')!.control).toMatchObject({ kind: 'added', line: car })
    expect(addedLineWords(car)).toBe(slots.trayLineEvery('40,000', 5))
    const { everyYears: _e, ...yearly } = car
    expect(addedLineWords(yearly)).toBe(slots.workbenchRailPerYear('40,000'))
  })

  it('the line drawer’s Save keeps an edited line’s repeat, rate and category; a blank Through year drops its key; a new line is "other" with no extra key', () => {
    const edited = { ...car, endYear: 20, growthRate: 0.03 }
    expect(drawerLine(edited, 'line-car', { label: 'A new car', amount: 45_000, tier: 'essentials', startYear: 1 })).toEqual({
      id: 'line-car', category: 'transportation', label: 'A new car', annualAmountReal: 45_000, tier: 'essentials', startYear: 1, everyYears: 5, growthRate: 0.03,
    })
    expect(drawerLine(edited, 'line-car', { label: 'A new car', amount: 45_000, tier: 'essentials', startYear: 1, endYear: 25 }).endYear).toBe(25)
    const fresh = drawerLine(undefined, 'line-new', { label: 'Boat', amount: 9_000, tier: 'discretionary', startYear: 0 })
    expect(fresh).toEqual({ id: 'line-new', category: 'other', label: 'Boat', annualAmountReal: 9_000, tier: 'discretionary', startYear: 0 })
    expect(Object.keys(fresh)).toEqual(['id', 'category', 'label', 'annualAmountReal', 'tier', 'startYear'])
  })
})

describe('pending until Refresh: the changed marks and the pending compare', () => {
  it('a row is changed only while the PENDING bundle holds its lever; pending and committed differing is Refresh’s work', () => {
    const lever: WhatIfLeverV6 = { kind: 'spending', op: 'total', annualSpendingReal: 60_000 }
    const before = trayView(input(retired))
    expect(row(before, 'spending:total')!.changed).toBe(false)
    expect(before.pendingDiffers).toBe(false)
    const after = trayView(input(retired, { pending: [lever] }))
    expect(row(after, 'spending:total')!.changed).toBe(true)
    expect(row(after, 'spending:total')!.control).toMatchObject({ kind: 'total', value: 60_000 })
    expect(after.pendingDiffers).toBe(true)
    expect(trayView(input(retired, { pending: [lever], committed: [lever] })).pendingDiffers).toBe(false)
  })

  it('a value put back to the plan’s own is no lever at all (no lever that changes nothing is held)', () => {
    expect(totalCommit(80_000, 80_000)).toBeNull()
    expect(totalCommit(80_000, undefined)).toBeNull()
    expect(totalCommit(80_000, 60_000)).toEqual({ kind: 'spending', op: 'total', annualSpendingReal: 60_000 })
    expect(stopCommit(2031, 2031)).toBeNull()
    expect(stopCommit(2031, 2033)).toEqual({ kind: 'stop-year', calendarYear: 2033 })
    expect(acaCommit(false, false)).toBeNull()
    expect(acaCommit(false, true)).toEqual({ kind: 'aca-subsidy', enhanced: true })
    const line = { id: 'l1', category: 'travel', label: 'Trips', annualAmountReal: 9_000, tier: 'discretionary', startYear: 0 } as const
    expect(lineCommit(line, { ...line })).toBeNull()
    expect(lineCommit(line, { ...line, annualAmountReal: 5_000 })).toEqual({ kind: 'spending', op: 'replace', line: { ...line, annualAmountReal: 5_000 } })
  })

  it('a row the Edit drawer hides is gone from the tray and its lever leaves the pending bundle (it goes back to the plan)', () => {
    const levers: WhatIfLeverV6[] = [
      { kind: 'aca-subsidy', enhanced: true },
      { kind: 'claim-age', personIndex: 0, claimAge: 70 },
      { kind: 'mix', stockPct: 60, bondPct: 30, cashPct: 10 },
    ]
    expect(withoutHidden(levers, new Set(['claim-age', 'mix']))).toEqual([{ kind: 'aca-subsidy', enhanced: true }])
    expect(row(trayView(input(dip, { hidden: new Set(['mix']) })), 'mix')).toBeUndefined()
    // The checklist still names it, so it can be shown again.
    expect(trayView(input(dip, { hidden: new Set(['mix']) })).editSections.flatMap((s) => s.items.map((i) => i.id))).toContain('mix')
  })

  it('hiding a lowered deposit’s row drops its wait for the employer’s figure (it would hold the what-if with nothing on screen); other waits stay', () => {
    const awaiting = new Map([
      ['acct-a', 6_000],
      ['acct-b', 4_000],
    ])
    expect([...awaitingWithoutHidden(awaiting, new Set(['deposits:acct-a', 'mix']))]).toEqual([['acct-b', 4_000]])
    // Nothing it holds was hidden: the same map back (no needless write).
    expect(awaitingWithoutHidden(awaiting, new Set(['mix']))).toBe(awaiting)
  })
})

describe('deposits (D7; the plan’s U15): the employer figure at a lower deposit', () => {
  const offers = railOffers(dip, { year: dip.startCalendarYear + 5 })
  const withEmployer = offers.deposits.find((d) => d.employer !== undefined)!

  it('[test setup] the working seed has an account carrying an employer dollar', () => {
    expect(withEmployer).toBeDefined()
    expect(withEmployer.planDeposit).toBeGreaterThan(1_000)
  })

  it('lowering the own deposit sends nothing and waits for the employer’s figure; the sub-row asks for it, blank', () => {
    const lowered = withEmployer.planDeposit - 1_000
    const out = depositCommit(withEmployer, undefined, lowered)
    expect(out).toEqual({ lever: null, awaiting: lowered })
    const v = trayView(input(dip, { awaitingEmployer: new Map([[withEmployer.accountId, lowered]]) }))
    const employer = row(v, `deposits:${withEmployer.accountId}:employer`)!
    expect(employer.control).toMatchObject({ kind: 'employer', value: undefined, deposit: lowered })
    expect(employer.notes, 'its waiting words are the row’s held words, drawn by the tray').toEqual([])
    expect(row(v, `deposits:${withEmployer.accountId}`)!.changed).toBe(true)
    // The figure given: the lever, whole, carrying both.
    const lever = employerCommit(withEmployer, lowered, 500)!
    expect(lever).toMatchObject({ kind: 'deposits', accountId: withEmployer.accountId, annualContribution: lowered, [withEmployer.employer!.field]: 500 })
    // Lowered again, a lever already holding a figure keeps it.
    expect(depositCommit(withEmployer, lever, lowered - 500).lever).toMatchObject({ annualContribution: lowered - 500, [withEmployer.employer!.field]: 500 })
  })

  it('raising it asks nothing: the plan’s employer figure stands, and no sub-row shows', () => {
    const out = depositCommit(withEmployer, undefined, withEmployer.planDeposit + 1_000)
    expect(out.awaiting).toBeUndefined()
    expect(out.lever).toEqual({ kind: 'deposits', accountId: withEmployer.accountId, annualContribution: withEmployer.planDeposit + 1_000 })
    const v = trayView(input(dip, { pending: [out.lever!] }))
    expect(row(v, `deposits:${withEmployer.accountId}:employer`)).toBeUndefined()
  })

  it('a traditional IRA’s deposit says B9 counts it as deducted, unless he has answered that question', () => {
    const at = (over: Partial<EnteredAccount>, to: number) => {
      const draft: ScenarioDraft = { ...dip, enteredAccounts: [...dip.enteredAccounts, { id: 'ira', ownerIndex: withEmployer.ownerIndex, kind: 'traditional-ira', ticker: 'VTI', valueToday: 400_000, ...over }] }
      const offer = railOffers(draft, { year: dip.startCalendarYear + 5 }).deposits.find((d) => d.accountId === 'ira')!
      const { lever } = depositCommit(offer, undefined, to)
      return row(trayView(input(draft, { pending: lever === null ? [] : [lever] })), 'deposits:ira')?.notes
    }
    // An IRA with no deposit today: an answer he gave went with the deposit, so nothing else on the page can say it.
    expect(at({}, 7_000)).toEqual([copy.depositDeductedWhatIf])
    expect(at({ annualContribution: 0 }, 7_000)).toEqual([copy.depositDeductedWhatIf])
    expect(at({ annualContribution: 5_000, depositDeducted: false }, 7_000), 'answered No: the what-if taxes it').toEqual([])
    expect(at({ annualContribution: 5_000, depositDeducted: true }, 7_000)).toEqual([])
    expect(at({ annualContribution: 5_000 }, 0), 'taken away').toEqual([])
    expect(at({ kind: 'roth-ira' }, 7_000)).toEqual([])
  })

  it('deposits over the family-wide yearly ceiling are refused by name before any Refresh (the writers’ own check)', () => {
    const over: WhatIfLeverV6 = { kind: 'deposits', accountId: withEmployer.accountId, annualContribution: 500_000, [withEmployer.employer!.field]: withEmployer.employer!.plan }
    const v = trayView(input(dip, { pending: [over] }))
    expect(v.refusal).toBe(`In ${dip.startCalendarYear}, these deposits, added up, go over the law’s yearly limit. Lower one to try this what-if.`)
  })
})

describe('the other levers’ commits', () => {
  it('a claim age outside the window is refused with words; the plan’s own age is no lever', () => {
    const claim = railOffers(dip, { year: dip.startCalendarYear + 5 }).claims[0]!
    const from = Math.max(62, claim.currentAge)
    expect(claimCommit(claim, from - 1)).toEqual({ error: slots.workbenchRailClaimRange(from) })
    expect(claimCommit(claim, 71)).toEqual({ error: slots.workbenchRailClaimRange(from) })
    expect(claimCommit(claim, claim.planAge)).toEqual({ lever: null })
    const other = claim.planAge === 70 ? 69 : 70
    expect(claimCommit(claim, other)).toEqual({ lever: { kind: 'claim-age', personIndex: claim.personIndex, claimAge: other } })
  })

  it('the withdrawal order: the plan’s own policy is no lever; a custom order moves one bucket a step', () => {
    const offer = { policy: 'proportional' as const, order: undefined }
    expect(orderCommit(offer, 'proportional', ['taxable', 'pretax', 'roth'])).toBeNull()
    expect(orderCommit(offer, 'pre-tax-first', ['taxable', 'pretax', 'roth'])).toEqual({ kind: 'withdrawal-order', policy: 'pre-tax-first' })
    expect(moveBucket(['taxable', 'pretax', 'roth'], 'roth', -1)).toEqual(['taxable', 'roth', 'pretax'])
    expect(moveBucket(['taxable', 'pretax', 'roth'], 'taxable', -1)).toEqual(['taxable', 'pretax', 'roth'])
    expect(orderCommit(offer, 'custom', ['roth', 'taxable', 'pretax'])).toEqual({ kind: 'withdrawal-order', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'] })
  })

  it('the mix: a lever only when all three parts are typed, each 0 to 100, and add to 100, words otherwise', () => {
    expect(mixCommit({}, false), 'nothing typed and no lever held: no choice at all').toEqual({})
    expect(mixCommit({ stock: 60 }, false)).toEqual({ error: copy.workbenchRailMixNeedsAll })
    // A part cleared beside an earlier mix lever waits with words, so Refresh and Apply never run that lever under it.
    expect(mixCommit({ stock: 60, bond: 30 }, true)).toEqual({ error: copy.workbenchRailMixNeedsAll })
    expect(mixCommit({}, true)).toEqual({ error: copy.workbenchRailMixNeedsAll })
    expect(mixCommit({ stock: 120, bond: 0, cash: 0 }, false), 'a part over 100 is refused in words, never blanked').toEqual({ error: copy.workbenchRailMixPartRange })
    expect(mixCommit({ stock: 60, bond: 30, cash: 5 }, false)).toEqual({ error: slots.workbenchRailMixSum('95') })
    expect(mixCommit({ stock: 60, bond: 30, cash: 10 }, true)).toEqual({ lever: { kind: 'mix', stockPct: 60, bondPct: 30, cashPct: 10 } })
  })

  it('on a plan whose mix shifts, the mix row says a mix entered here holds for life in its place, before one is entered and after', () => {
    const by = dip.startCalendarYear + 12
    const shifting = { ...dip, mixPath: { stockPct: 40, bondPct: 50, cashPct: 10, byYear: by } }
    for (const pending of [[], [{ kind: 'mix', stockPct: 60, bondPct: 30, cashPct: 10 }]] as const) {
      expect(row(trayView(input(shifting, { pending })), 'mix')!.notes).toEqual([slots.trayMixHoldsOne(by), copy.trayMixNotePath])
    }
    expect(row(trayView(input(shifting)), 'mix')!.compared).toContain(`40% from ${by}`)
    expect(row(trayView(input(dip)), 'mix')!.notes).toEqual([copy.workbenchRailMixNote])
  })

  it('Roth conversions: none, or a plan whole in all three fields; a missing field and a passed first year each wait with words', () => {
    const start = dip.startCalendarYear
    expect(rothCommit(undefined, 'none', {}, start, ANCHOR, start)).toEqual({ kind: 'lever', lever: null })
    expect(rothCommit({ annualAmountReal: 1, startYearOffset: 0, years: 1 }, 'none', {}, start, ANCHOR, start)).toEqual({ kind: 'lever', lever: { kind: 'roth', conversion: { kind: 'none' } } })
    expect(rothCommit(undefined, 'amount', { startYear: start, years: 5 }, start, ANCHOR, start)).toEqual({ kind: 'wait', words: copy.trayRothNeedsAmount })
    expect(rothCommit(undefined, 'amount', { amount: 20_000, years: 5 }, start, ANCHOR, start)).toEqual({ kind: 'wait', words: copy.trayRothNeedsStart })
    expect(rothCommit(undefined, 'amount', { amount: 20_000, startYear: start }, start, ANCHOR, start)).toEqual({ kind: 'wait', words: copy.trayRothNeedsYears })
    // A plan opened two years after it was built: the build year has passed (the ONE plan-clock producer decides).
    const aged = planClockAnchor(start, start + 2)
    expect(rothCommit(undefined, 'amount', { amount: 20_000, startYear: start + 1, years: 5 }, start, aged, start + 2)).toEqual({ kind: 'wait', words: slots.workbenchRailRothStartPast(start + 2) })
    expect(rothCommit(undefined, 'amount', { amount: 20_000, startYear: start + 2, years: 5 }, start, aged, start + 2)).toEqual({
      kind: 'lever',
      lever: { kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 2, years: 5 } } },
    })
  })
})

describe('the Roth row holding several stretches', () => {
  const start = retired.startCalendarYear
  const amount = (a: number, from: number, years: number): RothStretchForm => ({ mode: 'amount', fields: { amount: a, startYear: from, years } })
  const planOf = (c: RothCommit) => (c.kind === 'lever' && c.lever?.kind === 'roth' && c.lever.conversion.kind === 'plan' ? c.lever.conversion.plan : c)
  const commit = (plan: RothConversionPlan | undefined, forms: readonly RothStretchForm[], anchor = ANCHOR, wall = start) => rothStretchesCommit(plan, forms, start, anchor, wall)

  it('makes one lever in order of first year; two that touch at one amount are one stretch; one is today’s plan; none is None', () => {
    const line: RothStretchForm = { mode: 'line', fields: { line: 'bracket-22', startYear: start, years: 2 } }
    expect(planOf(commit(undefined, [amount(20_000, start + 5, 3), line]))).toEqual({ stretches: [{ line: 'bracket-22', startYearOffset: 0, years: 2 }, { annualAmountReal: 20_000, startYearOffset: 5, years: 3 }] })
    const long = { annualAmountReal: 20_000, startYearOffset: 0, years: 5 }
    expect(planOf(commit(undefined, [amount(20_000, start, 2), amount(20_000, start + 2, 3)]))).toEqual(long)
    expect(commit(long, [amount(20_000, start, 2), amount(20_000, start + 2, 3)]), 'the plan’s own, typed in two').toEqual({ kind: 'lever', lever: null })
    expect(commit(undefined, [amount(20_000, start, 5)])).toEqual(rothCommit(undefined, 'amount', { amount: 20_000, startYear: start, years: 5 }, start, ANCHOR, start))
    expect(commit(long, [])).toEqual({ kind: 'lever', lever: { kind: 'roth', conversion: { kind: 'none' } } })
  })

  it('waits on a stretch not whole yet, by its number, and on two that share a year, by the year', () => {
    const blank = nextStretchForm([amount(20_000, start, 3)], start)
    expect(blank).toEqual({ mode: 'amount', fields: { startYear: start + 3, years: 5 } })
    expect(commit(undefined, [amount(20_000, start, 3), blank])).toEqual({ kind: 'wait', words: slots.trayRothStretchNeeds(2, copy.trayRothNeedsAmount) })
    expect(commit(undefined, [amount(20_000, start, 3), amount(5_000, start + 2, 1)])).toEqual({ kind: 'wait', words: slots.trayRothShareYear(start + 2) })
    expect(nextStretchForm([amount(20_000, start, 1)], start + 4).fields.startYear, 'never a year already passed').toBe(start + 4)
  })

  it('a stretch the plan holds that has already begun stays, or changes its length; another passed first year is refused', () => {
    const plan: RothConversionPlan = { stretches: [{ annualAmountReal: 20_000, startYearOffset: 0, years: 4 }, { annualAmountReal: 9_000, startYearOffset: 6, years: 2 }] }
    const wall = start + 2
    const aged = planClockAnchor(start, wall)
    const [begun, later] = rothFormsFor(undefined, plan, start, wall)
    expect(commit(plan, [begun!, later!], aged, wall)).toEqual({ kind: 'lever', lever: null })
    expect(planOf(commit(plan, [begun!], aged, wall)), 'the later one deleted').toEqual({ annualAmountReal: 20_000, startYearOffset: 0, years: 4 })
    expect(planOf(commit(plan, [amount(20_000, start, 3), later!], aged, wall))).toMatchObject({ stretches: [{ years: 3 }, {}] })
    expect(commit(plan, [amount(21_000, start, 4), later!], aged, wall)).toEqual({ kind: 'wait', words: slots.trayRothStretchNeeds(1, slots.workbenchRailRothStartPast(wall)) })
  })

  it('a plan of one stretch already begun, with one added and deleted again, is the plan: no change, no wait', () => {
    const plan: RothConversionPlan = { annualAmountReal: 20_000, startYearOffset: 0, years: 4 }
    const wall = start + 1
    expect(commit(plan, rothFormsFor(undefined, plan, start, wall), planClockAnchor(start, wall), wall)).toEqual({ kind: 'lever', lever: null })
    expect(commit(plan, [amount(21_000, start, 4)], planClockAnchor(start, wall), wall)).toEqual({ kind: 'wait', words: slots.workbenchRailRothStartPast(wall) })
  })

  it('a stretch whose line is in none of its years still says it converts nothing while another is edited; a shared reason is said once', () => {
    const d = DEV_SEEDS.health
    const list = (a: number): RothConversionPlan => ({ stretches: [{ annualAmountReal: a, startYearOffset: 0, years: 2 }, { line: 'marketplace-limit', startYearOffset: 6, years: 2 }] })
    const notes = row(trayView(input({ ...d, rothConversion: list(9_000) }, { pending: [{ kind: 'roth', conversion: { kind: 'plan', plan: list(12_000) } }] })), 'roth')!.notes
    expect(notes).toContain(slots.trayRothHeldNoLine(copy.conversionLineMarketplaceLimit, 2032, 2033))
    expect(new Set(notes).size).toBe(notes.length)
  })

  it('names each stretch in the compared column and the years between them; its fill advice stays off beside several', () => {
    const plan: RothConversionPlan = { stretches: [{ annualAmountReal: 20_000, startYearOffset: 0, years: 2 }, { line: 'medicare-1', startYearOffset: 4, years: 2 }] }
    const r = row(trayView(input({ ...retired, rothConversion: plan })), 'roth')!
    expect(r.compared).toBe(`$20,000 a year for 2 years, starting in ${start}; then up to ${copy.conversionLineMedicare1} in ${start + 4} and ${start + 5}, where it applies`)
    expect(r.notes).toContain(slots.trayRothGapYears([start + 2, start + 3]))
    expect(r.notes, 'a caution for a Medicare fill holds for one of several').toContain(copy.trayRothMedicareLineNote)
    expect(row(trayView(input({ ...retired, rothConversion: plan }, { pending: [{ kind: 'roth', conversion: { kind: 'none' } }] })), 'roth')!.notes).not.toContain(slots.trayRothGapYears([start + 2, start + 3]))
  })
})

// Gap 6's U3: the tray SHOWS a line plan it holds: its compared value names the line and the years the committed rows fill
// to it, and the row opens on that plan (U7 adds choosing one, below).
describe('the Roth row holding a line plan (gap 6, U3)', () => {
  const LIMIT: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
  const start = retired.startCalendarYear

  it('its compared value names the line and the committed rows’ years, never an amount', () => {
    const draft: ScenarioDraft = { ...retired, rothConversion: LIMIT }
    const rows = [0, 1, 2, 3, 4, 5].map((t) => ({ t, conversion: t === 2 ? 0 : 18_000, ...(t <= 2 ? { lineFill: { kind: 'marketplace-limit', target: 86_000 } } : {}) }) as unknown as LedgerLoopRow)
    const v = trayView(input(draft, { committedRows: { plan: LIMIT, rows, startCalendarYear: start } }))
    expect(row(v, 'roth')!.compared).toBe(slots.workbenchFactRothLine(copy.conversionLineMarketplaceLimit, [start, start + 1], [start + 2]))
    expect(row(v, 'roth')!.compared).not.toMatch(/\$/)
    // No rows in hand: the line alone.
    expect(row(trayView(input(draft)), 'roth')!.compared).toBe(slots.workbenchFactRothLine(copy.conversionLineMarketplaceLimit, null))
  })

  it('the row opens on the line plan: its mode, its line and window, and no amount', () => {
    expect(rothModeFor(LIMIT)).toBe('line')
    expect(rothModeFor({ annualAmountReal: 1, startYearOffset: 0, years: 1 })).toBe('amount')
    expect(rothModeFor(undefined)).toBe('none')
    expect(rothFieldsFor(undefined, LIMIT, start, start)).toEqual({ line: 'marketplace-limit', startYear: start, years: 6 })
  })

  it('keeping the line plan is no lever; a set amount replaces it; none takes it out', () => {
    expect(rothCommit(LIMIT, 'line', rothFieldsFor(undefined, LIMIT, start, start), start, ANCHOR, start)).toEqual({ kind: 'lever', lever: null })
    // A set amount typed over the line plan is a change (a line and an amount are never the same plan).
    expect(rothCommit(LIMIT, 'amount', { amount: 20_000, startYear: start, years: 6 }, start, ANCHOR, start)).toEqual({
      kind: 'lever',
      lever: { kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 0, years: 6 } } },
    })
    expect(rothCommit(LIMIT, 'none', {}, start, ANCHOR, start)).toEqual({ kind: 'lever', lever: { kind: 'roth', conversion: { kind: 'none' } } })
    // A held line plan over an amount plan is that line plan as the lever.
    expect(rothCommit({ annualAmountReal: 20_000, startYearOffset: 0, years: 6 }, 'line', { line: 'marketplace-limit', startYear: start, years: 6 }, start, ANCHOR, start)).toEqual({
      kind: 'lever',
      lever: { kind: 'roth', conversion: { kind: 'plan', plan: LIMIT } },
    })
  })
})

// Gap 6's U7 (`docs/plans/features/fill-to-a-line-build-spec.md`, KTD11 and KTD12): the Roth row's third choice, a fill to a
// line the row's picker names. The offers and the wait words read the run's own built params (`lineYearsInRun`), the echo
// the committed rows (`lineFillYears`); `healthline` is `health` filling to the marketplace limit from 2026 for eight years.
describe('the Roth row’s fill to a line (gap 6, U7)', () => {
  const healthline = DEV_SEEDS.healthline
  const start = healthline.startCalendarYear
  const ALL_OFFERED = ['bracket-10', 'bracket-12', 'bracket-22', 'bracket-24', 'bracket-32', 'medicare-1', 'medicare-2', 'medicare-3', 'medicare-4', 'marketplace-limit']
  const rothRow = (v: ReturnType<typeof trayView>) => row(v, 'roth')!
  const linesOf = (v: ReturnType<typeof trayView>) => {
    const c = rothRow(v).control
    if (c.kind !== 'roth') throw new Error('not the Roth row')
    return c.choices.map((x) => x.value)
  }
  const labelOf = (v: ReturnType<typeof trayView>, line: string) => {
    const c = rothRow(v).control
    if (c.kind !== 'roth') throw new Error('not the Roth row')
    return c.choices.find((x) => x.value === line)?.label
  }
  const limitName = copy.conversionLineMarketplaceLimit
  const detailOf = (v: ReturnType<typeof trayView>, line: string) => {
    const c = rothRow(v).control
    if (c.kind !== 'roth') throw new Error('not the Roth row')
    return c.choices.find((x) => x.value === line)?.detail
  }

  it('[test setup] the seed fills to the marketplace limit from 2026 for eight years, past Sam’s 65th (2032)', () => {
    expect(healthline.rothConversion).toEqual({ line: 'marketplace-limit', startYearOffset: 0, years: 8 })
    expect(healthline.people[1]!.currentAge! + (2032 - start)).toBe(65)
  })

  it('the picker offers the marketplace limit only where the committed run prices a marketplace year under rules with a limit, and Medicare lines only where some year is billed', () => {
    const health = DEV_SEEDS.health
    expect(linesOf(trayView(input(health))), 'a marketplace couple: every offered line').toEqual(ALL_OFFERED)
    // The enhanced rules carry no limit in any year: the limit is not offered (an amount plan holds no line of its own).
    expect(linesOf(trayView(input({ ...health, enhancedSubsidies: true }))), 'no limit under the enhanced rules').toEqual(ALL_OFFERED.filter((l) => l !== 'marketplace-limit'))
    // Everyone on Medicare: no marketplace year, every year's income billed.
    expect(linesOf(trayView(input(retired))), 'no marketplace year').toEqual(ALL_OFFERED.filter((l) => l !== 'marketplace-limit'))
    // The years, on the run's built params: the limit in 2026 to 2031 (Sam is 65 in 2032); a Medicare line from 2028's
    // income (Alex's first bill, 2030, reads the income of two years before), to the bill that still falls in the horizon.
    const params = buildSpineParams(health)!
    expect(lineYearsInRun(params, 'marketplace-limit')).toEqual([0, 1, 2, 3, 4, 5])
    const billed = lineYearsInRun(params, 'medicare-1')
    expect(billed[0]).toBe(2)
    expect(billed[billed.length - 1]).toBe(params.maxHorizonYears - 1 - irmaa.value.magiLookbackYears)
    expect(lineYearsInRun(params, 'bracket-22')).toHaveLength(params.maxHorizonYears)
    // Healthcare off: no Medicare line and no limit in any year; a bracket top still in every year.
    const off = { ...params, overlay: { ...params.overlay!, healthcareEnabled: false } }
    expect(lineYearsInRun(off, 'medicare-1')).toEqual([])
    expect(lineYearsInRun(off, 'marketplace-limit')).toEqual([])
    expect(lineYearsInRun(off, 'bracket-12')).toHaveLength(params.maxHorizonYears)
    expect(lineYearsInRun(null, 'bracket-12'), 'no run, no line').toEqual([])
  })

  // Review round 1, P2: priced at 2026's schedule the first line read "about $96 a month each in 2026", while no
  // conversion from 2026 on is billed before 2028 and the engine bills `health`'s first reachable bill (2030) higher.
  // THE ORACLE IS THE TRUSTEES' ROWS (DND 012, the step card's own derivation, `healthSheetSeedGate.test.ts`'s
  // `tier1CrossingAt`): Part B = the 2026 tier-1 surcharge × V.E2(bill) ÷ the 2026 standard premium, Part D = V.E4(bill)
  // [tier 1], both deflated to 2026 dollars by the near-term CPI.
  it('the picker names each line, and under it says where the line sits and what crossing it costs: a Medicare line its monthly surcharge on the first bill a fill can reach, for whoever is on Medicare then, in today’s dollars', () => {
    const t = medicareCostTrend.value
    const bill = 2030 // `health`: Alex's first bill, which reads 2028's income
    const partB = (irmaa.value.tiers[0]!.partBSurchargeMonthly * t.premiums.find((r) => r.calendarYear === bill)!.nominalMonthly) / partB2026.value.standardPremiumMonthly
    const partD = t.partDIrmaa.find((r) => r.calendarYear === bill)!.addOnsMonthly[0]!
    const monthly = Math.round((partB + partD) / Math.pow(1 + t.cpiNearTermAvg, bill - t.anchorYear))
    const v = trayView(input(DEV_SEEDS.health))
    // The box shows the name alone, for every kind (the price moved under it in the list: the U9 card's (f)).
    for (const l of ALL_OFFERED) expect(labelOf(v, l)).toBe(conversionLineChoice(l as ConversionLine))
    expect(labelOf(v, 'medicare-1')).toBe(slots.trayRothLineChoice(copy.conversionLineMedicare1))
    // On the 2030 bill only Alex (65 that year) is on Medicare; Sam (63) is not, so it never says "each".
    const med = detailOf(v, 'medicare-1')!
    expect(med).toMatch(new RegExp(`^\\$[\\d,]+ of income for Medicare in 2028\\. Over that, the surcharge is about \\$${monthly.toLocaleString('en-US')} a month for Alex on the 2030 bill\\. Both in today’s dollars\\.$`))
    const tier = irmaa.value.tiers[0]!
    expect(monthly, 'not the 2026 schedule’s figure').toBeGreaterThan(Math.round(tier.partBSurchargeMonthly + tier.partDSurchargeMonthly))
    // A bracket top: its place in taxable income, the first year a plan can fill to it (2026), from the brackets table.
    expect(detailOf(v, 'bracket-22')).toBe(slots.trayRothLineDetailBracket(Math.round(bracketTopLineValue('bracket-22', 'mfj', 2026, 0)).toLocaleString('en-US'), 2026))
    // The marketplace limit: its place, and the year's discount at the limit that one dollar over it ends (the benchmark
    // less the top band's share of the limit, capped by the enrolled premium; the seed's own run figures).
    const params = buildSpineParams(DEV_SEEDS.health)!
    const limit = 4 * fplForHousehold(2, 2026, 0)
    const table = acaTableForCoverageYear(false, 2026)
    // The table carries percents (9.96 at the top band for 2026), so the share is that over 100.
    const discount = Math.min(params.overlay!.enrolledPremium![0]!, params.overlay!.slcsp![0]! - (table.bands.at(-1)!.applicablePctHigh / 100) * limit)
    expect(discount, 'premise: a real discount at the limit').toBeGreaterThan(1_000)
    expect(detailOf(v, 'marketplace-limit')).toBe(slots.trayRothLineDetailMarketplace(Math.round(limit).toLocaleString('en-US'), 2026, formatCeilingDollar(discount)))
    for (const l of ALL_OFFERED) expect(`${labelOf(v, l)} ${detailOf(v, l)}`).not.toMatch(/cliff/i)
  })

  it('a Medicare line priced on a bill with both of them on Medicare says "for each of you"', () => {
    // `healthss`: both past 65 by the first bill a fill can reach.
    const v = trayView(input(DEV_SEEDS.healthss))
    const med = detailOf(v, 'medicare-1')
    expect(med, 'premise: the run offers the first Medicare line').toBeDefined()
    expect(med).toMatch(/ a month for each of you on the \d{4} bill\. Both in today’s dollars\.$/)
  })

  // Review round 1, P3: on a plan opened a year after it was built, the line years count from the plan clock's first open
  // year: a couple both 64 when the plan was built in 2026 has the limit in 2026 only, which no plan can start in in 2027.
  it('an aged plan is offered no line whose only years have passed', () => {
    const aged: ScenarioDraft = {
      ...DEV_SEEDS.health,
      people: [
        { ...DEV_SEEDS.health.people[0]!, birthYear: 1962, currentAge: 64 },
        { ...DEV_SEEDS.health.people[1]!, birthYear: 1962, currentAge: 64 },
      ],
      // Both 64: the intake asks the income two years back (the Medicare look-back's seed).
      health: { ...DEV_SEEDS.health.health, irmaaMagiSeed: [80_000, 80_000] },
    }
    expect(lineYearsInRun(buildSpineParams(aged), 'marketplace-limit'), '[test setup] the limit in 2026 alone').toEqual([0])
    const fresh = trayView(input(aged))
    expect(linesOf(fresh), 'opened in its own year: offered').toContain('marketplace-limit')
    const aYearOn = trayView(input(aged, { anchor: planClockAnchor(2026, 2027) }))
    expect(linesOf(aYearOn), 'a year on: never offered').not.toContain('marketplace-limit')
    expect(linesOf(aYearOn)).toContain('medicare-1')
  })

  // Review round 1 (the plan-fidelity reader's C): no billed Medicare year from the plan's first open year on, through the
  // tray's own offers. Every product household's run bills Medicare from 65 to its horizon, so the case is reached by the
  // plan clock: `retired` opened late enough that its last billed income year (two before the horizon's end) has passed,
  // while a bracket top (every year) is still offered.
  it('a plan with no billed Medicare year left is offered no Medicare line through the tray (a bracket top still)', () => {
    const horizon = buildSpineParams(retired)!.maxHorizonYears
    const late = planClockAnchor(retired.startCalendarYear, retired.startCalendarYear + horizon - 2)
    const lines = linesOf(trayView(input(retired, { anchor: late })))
    expect(lines.filter((l) => l.startsWith('medicare-')), 'no Medicare line').toEqual([])
    expect(lines).toContain('bracket-12')
    // A year earlier, the last billed income year is still open: the Medicare lines are offered.
    expect(linesOf(trayView(input(retired, { anchor: planClockAnchor(retired.startCalendarYear, retired.startCalendarYear + horizon - 3) })))).toContain('medicare-1')
  })

  // Review round 1, P2 (the date route): a floor-crowned band has no lifestyle offset, so the tray read no run and offered
  // nothing while the what-if's own run and Apply judged the band's offset. The tray reads that offset (`planRunOffset`).
  it('on the date route the tray offers the lines of the run the what-if and Apply read (`datemixed`, floor-crowned at 7)', () => {
    const datemixed = DEV_SEEDS.datemixed
    const outcome = { kind: 'dates', band: { offsetYears: 7, track: 'floor' }, lifestyle: { kind: 'no-date' }, floor: { offsetYears: 7 } } as never
    const answer = { kind: 'date', tier: 'final', draft: datemixed, outcome } as never
    const offset = planRunOffset(answer)
    expect(offset, 'the band’s offset, as `buildTableBase` builds it').toBe(7)
    expect(linesOf(trayView(input(datemixed))), 'no offset: no run to read').toEqual([])
    const v = trayView(input(datemixed, { runOffset: offset! }))
    expect(linesOf(v)).toEqual(expect.arrayContaining(['bracket-12', 'medicare-1']))
    // The row and Apply agree: the same offset in `applyBundle` runs a line the row offers.
    const pick: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { line: linesOf(v)[0]!, startYearOffset: 7, years: 3 } } }
    expect(applyBundle(datemixed, [pick], BALANCES_YEAR, offset).ok).toBe(true)
  })

  it('where the style’s date is another year, that offset is the headline’s: the year the what-if’s ring, the row and Apply all read (`dateguardrails`, 2033 against 2035 as entered)', () => {
    const { answer } = STYLED_WORKING.sooner
    if (answer.kind !== 'date') throw new Error('[test setup]')
    const offset = planRunOffset(answer)
    expect(offset).toBe(7)
    const run = whatIfRunFor(answer, 1, [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], BALANCES_YEAR, true)
    expect(run.kind === 'run' && run.offsetYears, 'the run the ring reads').toBe(offset)
    const line = linesOf(trayView(input(answer.draft, { runOffset: offset! })))[0]!
    const pick: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { line, startYearOffset: 7, years: 2 } } }
    expect(applyBundle(answer.draft, [pick], BALANCES_YEAR, offset).ok).toBe(true)
  })

  it('a plan whose own line the run no longer has keeps that line in the picker with the row’s wait words', () => {
    const enhanced: ScenarioDraft = { ...healthline, enhancedSubsidies: true }
    const v = trayView(input(enhanced))
    expect(linesOf(v), 'the plan’s own line kept').toContain('marketplace-limit')
    expect(rothRow(v).notes[0]).toBe(slots.rothPlanEchoLine(limitName, []))
    // Where the run has it, no such words.
    expect(rothRow(trayView(input(healthline))).notes).not.toContain(slots.rothPlanEchoLine(limitName, []))
  })

  it('a window moved off every year the picked line applies keeps the pick and shows the wait words on the row, never twice', () => {
    const moved: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'marketplace-limit', startYearOffset: 6, years: 2 } } }
    const v = trayView(input(DEV_SEEDS.health, { pending: [moved] }))
    expect(linesOf(v)).toContain('marketplace-limit')
    expect(rothRow(v).refusal, 'the row’s announced refusal').toBe(slots.workbenchRailRefusedRothLine(limitName, 2032, 2033))
    expect(rothRow(v).notes).not.toContain(slots.workbenchRailRefusedRothLine(limitName, 2032, 2033))
    expect(v.refusal, 'said on the row, not again under the tray').toBeUndefined()
    // One year of the window has it: no words, and the bundle runs.
    const reaching: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'marketplace-limit', startYearOffset: 5, years: 3 } } }
    expect(rothRow(trayView(input(DEV_SEEDS.health, { pending: [reaching] }))).refusal).toBeUndefined()
    expect(applyBundle(DEV_SEEDS.health, [reaching], BALANCES_YEAR).ok).toBe(true)
  })

  it('a bundle that turns on the enhanced subsidy rules beside a marketplace-limit plan is refused with the row’s wait words', () => {
    const v = trayView(input(healthline, { pending: [{ kind: 'aca-subsidy', enhanced: true }] }))
    expect(rothRow(v).refusal).toBe(slots.workbenchRailRefusedRothLine(limitName, 2026, 2033))
    expect(v.refusal).toBeUndefined()
    // The Roth row hidden by the Edit drawer: the words move under the tray, never lost.
    const hidden = trayView(input(healthline, { pending: [{ kind: 'aca-subsidy', enhanced: true }], hidden: new Set(['roth']) }))
    expect(row(hidden, 'roth')).toBeUndefined()
    expect(hidden.refusal).toBe(slots.workbenchRailRefusedRothLine(limitName, 2026, 2033))
    // The same rules beside a fill to a bracket top run: the top is in every year.
    const bracket: ScenarioDraft = { ...healthline, rothConversion: { line: 'bracket-12', startYearOffset: 0, years: 8 } }
    expect(applyBundle(bracket, [{ kind: 'aca-subsidy', enhanced: true }], BALANCES_YEAR).ok).toBe(true)
  })

  it('Covers AE2: the echo names 2026 to 2028 for a six-year marketplace-limit plan whose younger spouse turns 65 in 2029 (the engine’s own rows)', () => {
    const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
    const ae2: ScenarioDraft = {
      ...DEV_SEEDS.health,
      people: [
        { ...DEV_SEEDS.health.people[0]!, birthYear: 1963, currentAge: 63 },
        { ...DEV_SEEDS.health.people[1]!, birthYear: 1964, currentAge: 62 },
      ],
      rothConversion: plan,
    }
    const base = buildTableBase(ae2, undefined, 'entered')
    if (base.kind !== 'run') throw new Error('the table is withheld')
    const steady = tableRequestsOn(ae2, base, ae2).views.steady
    if (steady.kind !== 'run') throw new Error('the steady view is refused')
    const wire = runEngine(steady.request.params, steady.request.seed, steady.request.options)
    if (wire.kind !== 'resolved' || wire.ledgerRows === undefined) throw new Error('no rows')
    const committedRows = { plan, rows: wire.ledgerRows, startCalendarYear: start }
    const v = trayView(input(ae2, { committedRows }))
    expect(rothRow(v).compared).toBe(slots.workbenchFactRothLine(limitName, [2026, 2027, 2028]))
  }, 60_000)

  // The register's Tier 2 *A line plan the tray holds doesn't say which years of its window it fills until it is applied*,
  // its applied-window half (the U9 Caddie card): the compared column names 2026 to 2031 beside the row's own "First
  // year 2026" and "For how many years 8", so the row says why 2032 and 2033 have no limit, from the committed rows
  // and their run's own reading. While a Roth what-if is held, the row names neither (the held plan's own years are the
  // entry's other half).
  it('the applied plan’s window runs past its line: the row says why 2032 and 2033 have no limit (`healthline`)', () => {
    const plan = healthline.rothConversion as RothConversionLinePlan
    const base = buildTableBase(healthline, undefined, 'entered')
    if (base.kind !== 'run') throw new Error('the table is withheld')
    const req = tableRequestsOn(healthline, base, healthline)
    const steady = req.views.steady
    if (steady.kind !== 'run') throw new Error('the steady view is refused')
    const wire = runEngine(steady.request.params, steady.request.seed, steady.request.options)
    if (wire.kind !== 'resolved' || wire.ledgerRows === undefined) throw new Error('no rows')
    expect(req.meta.lineAbsences?.line).toBe('marketplace-limit')
    const committedRows = { plan, rows: wire.ledgerRows, startCalendarYear: start, lineAbsences: req.meta.lineAbsences! }
    const why = slots.linePlanWindowWhy([
      { years: [2032], reason: { kind: 'turning-65', who: 'one-of-two' } },
      { years: [2033], reason: { kind: 'on-medicare', living: 'both' } },
    ])
    const v = trayView(input(healthline, { committedRows }))
    expect(rothRow(v).compared).toBe(slots.workbenchFactRothLine(limitName, [2026, 2027, 2028, 2029, 2030, 2031]))
    expect(rothRow(v).notes).toContain(why)
    expect(why).toBe(
      'In 2032 one of you turns 65. B9 counts that whole year on Medicare, so there’s no limit to fill up to then. But the months before the birthday are still marketplace cover. The real limit still applies to 2032’s income. In 2033 you’re both on Medicare, so there’s no marketplace limit to fill up to.',
    )
    const held = trayView(input(healthline, { committedRows, pending: [{ kind: 'roth', conversion: { kind: 'plan', plan: { ...plan, years: 6 } } }] }))
    expect(rothRow(held).notes, 'a held Roth what-if: not the plan’s window words').not.toContain(why)
    // Without the run's reading (rows from before it was carried), the row names nothing it cannot ground.
    const bare = trayView(input(healthline, { committedRows: { plan, rows: wire.ledgerRows, startCalendarYear: start } }))
    expect(rothRow(bare).notes).not.toContain(why)
  }, 60_000)

  // The same entry's HELD half: a line plan the tray holds has no rows yet, so its years and reasons come from the
  // what-if's own built params (the copy `applyBundle` builds, the run Apply reads), with everyone living. The register's
  // own case: `health` holding a fill to the first Medicare line from 2026 for five years converts nothing in 2026 and 2027,
  // which no bill reads (Alex's first bill, 2030, reads 2028's income), and the row never said so.
  it('a held line plan whose window runs past its line names its years and why the rest have none; a whole window or a refused one, nothing', () => {
    const hold = (plan: RothConversionLinePlan, draft: ScenarioDraft = DEV_SEEDS.health) =>
      rothRow(trayView(input(draft, { pending: [{ kind: 'roth', conversion: { kind: 'plan', plan } }] }))).notes
    const medicare = hold({ line: 'medicare-1', startYearOffset: 0, years: 5 })
    expect(medicare).toContain(
      'In this what-if, the first Medicare surcharge line applies each year from 2028 to 2030. Medicare sets your first bill, in 2030, from 2028’s income. So 2026 and 2027 have no surcharge line to fill up to.',
    )
    // The oracle beside the words: the run's own Medicare line years on the copy's params start at 2028.
    expect(lineYearsInRun(buildSpineParams(DEV_SEEDS.health), 'medicare-1')[0]).toBe(2)
    expect(hold({ line: 'marketplace-limit', startYearOffset: 0, years: 8 })).toContain(
      slots.linePlanHeldWindow(limitName, [2026, 2027, 2028, 2029, 2030, 2031], [
        { years: [2032], reason: { kind: 'turning-65', who: 'one-of-two' } },
        { years: [2033], reason: { kind: 'on-medicare', living: 'both' } },
      ]),
    )
    // A window wholly inside the line's years: the fields already say it all.
    expect(hold({ line: 'marketplace-limit', startYearOffset: 0, years: 3 }).some((n) => n.startsWith('In this what-if, the '))).toBe(false)
    // A bundle refused for the line (no year has it under the bigger discount): the row's wait words, never this note.
    const refused = trayView(
      input(DEV_SEEDS.health, {
        pending: [
          { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'marketplace-limit', startYearOffset: 0, years: 8 } } },
          { kind: 'aca-subsidy', enhanced: true },
        ],
      }),
    )
    expect(rothRow(refused).refusal).toBeDefined()
    expect(rothRow(refused).notes.some((n) => n.startsWith('In this what-if, the '))).toBe(false)
  }, 60_000)

  it('switching amount → line → amount keeps the window and replaces the kind; a line waits for its pick; Back’s fields are the plan’s own kind', () => {
    const fields = { amount: 20_000, line: 'bracket-22' as const, startYear: start + 1, years: 4 }
    expect(rothCommit(undefined, 'line', fields, start, ANCHOR, start)).toEqual({
      kind: 'lever',
      lever: { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'bracket-22', startYearOffset: 1, years: 4 } } },
    })
    expect(rothCommit(undefined, 'amount', fields, start, ANCHOR, start)).toEqual({
      kind: 'lever',
      lever: { kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 1, years: 4 } } },
    })
    const { line: _line, ...noLine } = fields
    expect(rothCommit(undefined, 'line', noLine, start, ANCHOR, start)).toEqual({ kind: 'wait', words: copy.trayRothNeedsLine })
    expect(rothCommit(undefined, 'line', { line: 'bracket-22', startYear: start }, start, ANCHOR, start)).toEqual({ kind: 'wait', words: copy.trayRothNeedsYears })
    // Back to the plan: the plan's own kind and fields (an amount plan opens with no line, a line plan with no amount).
    const amountPlan = { annualAmountReal: 20_000, startYearOffset: 0, years: 4 }
    expect([rothModeFor(amountPlan), rothFieldsFor(undefined, amountPlan, start, start)]).toEqual(['amount', { amount: 20_000, startYear: start, years: 4 }])
    expect([rothModeFor(healthline.rothConversion as RothConversionLinePlan), rothFieldsFor(undefined, healthline.rothConversion as RothConversionLinePlan, start, start)]).toEqual([
      'line',
      { line: 'marketplace-limit', startYear: start, years: 8 },
    ])
  })

  it('a line plan in either column carries the yield’s source line; a Medicare line its published-line words; an amount plan neither', () => {
    const estimate = yieldEstimateFlags(healthline, true).filter((f) => f.source === 'estimate').map((f) => f.line)
    expect(estimate.length, '[test setup] the seed’s brokerage account runs on the estimate').toBeGreaterThan(0)
    const lineNotes = rothRow(trayView(input(healthline))).notes
    for (const l of estimate) expect(lineNotes).toContain(l)
    expect(lineNotes).not.toContain(copy.trayRothMedicareLineNote)
    const medicare: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'medicare-1', startYearOffset: 0, years: 8 } } }
    expect(rothRow(trayView(input(DEV_SEEDS.health, { pending: [medicare] }))).notes).toContain(copy.trayRothMedicareLineNote)
    const amountNotes = rothRow(trayView(input(DEV_SEEDS.health))).notes
    expect(amountNotes).not.toContain(copy.trayRothMedicareLineNote)
    for (const l of estimate) expect(amountNotes).not.toContain(l)
  })
})

describe('the Roth row’s honesty lines (the deleted Roth sheet’s, ported with their surface: plan 5.2)', () => {
  const plan = { annualAmountReal: 20_000, startYearOffset: 1, years: 5 }
  const rothRow = (v: ReturnType<typeof trayView>) => row(v, 'roth')!

  it('[test setup] the retired seed is offered the Roth row and holds no conversion of its own', () => {
    expect(railOffers(retired, undefined).roth).toEqual({ plan: undefined })
  })

  it('a what-if holding a conversion plan carries the funding note and the omissions note, through the sheet’s own composer', () => {
    const notes = rothRow(trayView(input(retired, { pending: [{ kind: 'roth', conversion: { kind: 'plan', plan } }] }))).notes
    expect(notes).toEqual(rothNotes(retired, undefined))
    expect(notes).toContain(copy.rothFundingNote)
    expect(notes).toContain(composeRothOmissionsNote(pricedStateForRun(retired) !== undefined, medicareOnlyPriced(retired), acaPricedForRun(retired, undefined)))
  })

  it('no plan in either column (the row on None): no Roth lines at all', () => {
    expect(rothRow(trayView(input(retired))).notes).toEqual([])
    expect(rothRow(trayView(input(retired, { pending: [{ kind: 'roth', conversion: { kind: 'none' } }] }))).notes).toEqual([])
  })

  it('the plan’s own conversion keeps the lines even while the what-if tries none (its column still holds a plan)', () => {
    const converting: ScenarioDraft = { ...retired, rothConversion: plan }
    expect(rothRow(trayView(input(converting, { pending: [{ kind: 'roth', conversion: { kind: 'none' } }] }))).notes).toEqual(rothNotes(converting, undefined))
  })

  it('the omissions note names the discount the numbers carry: the plan’s bigger one, or each side’s once the run tries current law (the committed bundle, never a pending edit)', () => {
    const bigger: ScenarioDraft = { ...DEV_SEEDS.healthnc!, enhancedSubsidies: true, rothConversion: plan }
    expect(acaPricedForRun(bigger, undefined), '[test setup] healthnc prices the marketplace').toBe(true)
    const notes = (committed: readonly WhatIfLeverV6[], pending: readonly WhatIfLeverV6[] = committed) => rothRow(trayView(input(bigger, { pending, committed }))).notes
    const cl: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: false }
    expect(notes([])).toContain(composeRothOmissionsNote(pricedStateForRun(bigger) !== undefined, false, true, 'bigger'))
    expect(notes([cl])).toContain(composeRothOmissionsNote(pricedStateForRun(bigger) !== undefined, false, true, 'each-plan-bigger'))
    expect(notes([], [cl]), 'a pending pick not yet run leaves the numbers on the plan’s rules').toContain(composeRothOmissionsNote(pricedStateForRun(bigger) !== undefined, false, true, 'bigger'))
    const current: ScenarioDraft = { ...bigger, enhancedSubsidies: undefined }
    expect(rothRow(trayView(input(current, { pending: [], committed: [{ kind: 'aca-subsidy', enhanced: true }] }))).notes).toContain(
      composeRothOmissionsNote(pricedStateForRun(current) !== undefined, false, true, 'each-what-if-bigger'),
    )
  })

  it('nobody on the marketplace: the discount rules have no row, and the note leaves out no health cost a conversion can’t change', () => {
    const cobra = DEV_SEEDS.healthcobra
    const nobody: ScenarioDraft = { ...cobra, health: { ...cobra.health, preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 700 }, cobra.health.preMedicareCoverByPerson![1]!] } }
    expect(railOffers(cobra, undefined).aca).toEqual({ planEnhanced: false })
    expect(railOffers(nobody, undefined).aca).toBeUndefined()
    expect(rothNotes(cobra, undefined)).toContain(copy.rothOmissionsNoteAcaPriced)
    expect(rothNotes(nobody, undefined)).toContain(copy.rothOmissionsNoteAll65)
    expect(rothNotes({ ...nobody, retirementState: 'FL' }, undefined), 'nothing is left out').toEqual([copy.rothFundingNote])
    // Someone who could join the plan at work, stopping when they turn 65: a run that never prices the discount either.
    const joins: ScenarioDraft = { ...DEV_SEEDS.datesolo, health: { ...DEV_SEEDS.datesolo.health, couldJoinPlanAtWork: true } }
    expect(rothNotes(joins, 7)).toContain(copy.rothOmissionsNoteAll65)
    expect(rothNotes(joins, 2), 'two years on, both are on the marketplace').toContain(copy.rothOmissionsNoteAcaPriced)
  })

  it('the Medicare residual rides only where no health door is reached (the sheet’s own gate), and some seed carries it', () => {
    const seeds = Object.values(DEV_SEEDS)
    const carrying = seeds.filter((d) => rothNotes(d, undefined).includes(copy.rothMedicareResidualNote))
    expect(carrying.length, 'non-vacuity: a seed whose run priced Medicare with no health door').toBeGreaterThan(0)
    for (const d of seeds.filter((x) => healthcarePriced(x))) expect(rothNotes(d, undefined)).not.toContain(copy.rothMedicareResidualNote)
  })
})

describe('the copay clause’s D7 gate (`copayHelpReach`; the register’s *The 2026-10-06 pre-land read’s other pre-existing findings…*, its D7 bullet)', () => {
  type Ready = Extract<RunRows, { kind: 'ready' }>
  /** The plan's two named futures through the page's own request (`tableRunFor`), as the Shell's table runs read them. */
  const futures = (d: ScenarioDraft): readonly [Ready, Ready] => {
    const run = tableRunFor({ kind: 'headline', tier: 'final', draft: d, inputKey: 'k' } as unknown as ModelAnswer)
    if (run.kind !== 'run') throw new Error(`no run: ${run.kind}`)
    const one = (f: 'steady' | 'rough'): Ready => {
      const ask = run.views[f]
      if (ask.kind !== 'run') throw new Error(`the ${f} future was refused`)
      const res = simulate(ask.request.params, ask.request.seed, ask.request.options)
      const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
      return { kind: 'ready', rows, after: null, meta: run.meta, updating: false, answerKey: 'k' }
    }
    return [one('steady'), one('rough')]
  }
  /** The plan without its conversion: what the Shell's `{ roth: none }` slot runs. */
  const noConversion = (d: ScenarioDraft): ScenarioDraft => {
    const { rothConversion: _dropped, ...rest } = d
    return rest as ScenarioDraft
  }
  const healthnc = DEV_SEEDS.healthnc!
  const marketplaceYears = (r: Ready) => r.rows.filter((x) => x.acaIncome !== undefined)

  it('healthnc (b9-34’s card): without its conversion every marketplace year clears 2.5 × the poverty line in both futures, so the gate reads "above"', () => {
    expect(healthnc.rothConversion, '[test setup] healthnc holds a Roth plan of its own').toBeDefined()
    const [steady, rough] = futures(noConversion(healthnc))
    expect(marketplaceYears(steady).length, 'non-vacuity: marketplace years in the steady future').toBeGreaterThan(0)
    expect(marketplaceYears(rough).length, 'non-vacuity: marketplace years in the rough future').toBeGreaterThan(0)
    // The oracle, outside the gate's helper: coverage year 2026 reads HHS' 2025 guidelines, $21,150 for two, and the help
    // ends at 250 % of it (45 CFR § 155.305(g)(1)(i)(C)): $52,875, the register's figure.
    const first = marketplaceYears(steady)[0]!
    expect(steady.meta.startCalendarYear + first.t, '[test setup] the first marketplace year is coverage year 2026').toBe(2026)
    expect(first.alive.filter(Boolean).length, '[test setup] both living').toBe(2)
    expect(first.acaIncome!, 'its income for the marketplace without a conversion sits over $52,875').toBeGreaterThan(52_875)
    expect(copayHelpReach([steady, rough])).toBe('above')
  })

  it('the same household spending $60,000: the steady market clears the line and the rough one dips under it, so the clause stays', () => {
    const [steady, rough] = futures({ ...noConversion(healthnc), annualSpendingReal: 60_000 })
    expect(copayHelpReach([steady]), '[test setup] the steady future alone would drop the clause').toBe('above')
    expect(copayHelpReach([rough])).toBe('maybe')
    expect(copayHelpReach([steady, rough]), 'the rough market keeps it: a year there sits at or under the line').toBe('maybe')
  })

  it('a year exactly at the line still qualifies ("does not exceed"), on the cent grain; a cent over it does not', () => {
    const [steady] = futures(noConversion(healthnc))
    const i = steady.rows.findIndex((x) => x.acaIncome !== undefined)
    const r = steady.rows[i]!
    const line = 2.5 * fplForHousehold(r.alive.filter(Boolean).length, steady.meta.startCalendarYear + r.t, 0)
    const at = (income: number): Ready => ({ ...steady, rows: steady.rows.map((x, j) => (j === i ? { ...x, acaIncome: income } : x)) })
    expect(copayHelpReach([at(line)])).toBe('maybe')
    expect(copayHelpReach([at(line + 0.004)]), 'float dust under a cent reads at the line').toBe('maybe')
    expect(copayHelpReach([at(line + 0.01)])).toBe('above')
  })

  // A plan built in 2027 is in 2027's dollars, so it meets 2027's poverty line as printed: coverage 2027 reads HHS' 2026
  // guidelines (91 FR 1797: $15,960 + $5,680 for the second person), $21,640 for two. The help ends at 250 % of it, $54,100; a
  // 2026 plan reads that same figure one price rise lower, $54,100 ÷ 1.0241 = $52,826.87.
  /** The same household a year on: the same ages, balances and Roth plan, built in 2027. */
  const builtIn2027 = (d: ScenarioDraft): ScenarioDraft => ({ ...d, startCalendarYear: 2027, people: [{ ...d.people[0], birthYear: d.people[0].birthYear! + 1 }, { ...d.people[1]!, birthYear: d.people[1]!.birthYear! + 1 }] })

  it('a plan built in 2027 reads the copay line at 2027’s printed $54,100: $53,500 keeps the clause there, and drops it in the 2027 of a plan built in 2026', () => {
    const [steady, rough] = futures(noConversion(builtIn2027(healthnc)))
    const years = marketplaceYears(steady)
    expect(steady.meta.startCalendarYear + years[0]!.t, '[test setup] its first marketplace year is coverage year 2027').toBe(2027)
    for (const r of [...years, ...marketplaceYears(rough)].filter((x) => x.alive.filter(Boolean).length === 2)) expect(r.acaIncome!, `${2027 + r.t}`).toBeGreaterThan(54_100)
    expect(copayHelpReach([steady, rough]), 'every year clears it').toBe('above')
    // One year's income planted at a figure, the rest left over the line.
    const at = (run: Ready, calendarYear: number, income: number): Ready => ({
      ...run,
      rows: run.rows.map((x) => (run.meta.startCalendarYear + x.t === calendarYear ? { ...x, acaIncome: income } : x)),
    })
    expect(copayHelpReach([at(steady, 2027, 54_100)]), 'at the line').toBe('maybe')
    expect(copayHelpReach([at(steady, 2027, 54_100.01)]), 'a cent over it').toBe('above')
    expect(copayHelpReach([at(steady, 2027, 53_500)])).toBe('maybe')
    const [older] = futures(noConversion(healthnc))
    expect(copayHelpReach([at(older, 2027, 53_500)]), 'in 2026’s dollars the same line is $52,826.87').toBe('above')
    expect(copayHelpReach([at(older, 2027, 52_826.87)])).toBe('maybe')
  })

  it('a run not in hand, or still on an older answer, keeps the clause; so does a run with no marketplace year', () => {
    const [steady, rough] = futures(noConversion(healthnc))
    for (const notReady of [{ kind: 'loading' }, { kind: 'error' }, { kind: 'withheld', words: 'w' }, { ...rough, updating: true }] as const) {
      expect(copayHelpReach([steady, notReady]), notReady.kind).toBe('maybe')
    }
    expect(copayHelpReach([]), 'no run at all').toBe('maybe')
    const [retiredSteady] = futures(retired)
    expect(marketplaceYears(retiredSteady).length, '[test setup] the all-65+ seed has no marketplace year').toBe(0)
    expect(copayHelpReach([retiredSteady])).toBe('maybe')
  })

  it('the Roth row’s note reads the gate: "above" adds what the tool knows after the clause, which stays; absent keeps the words as shipped', () => {
    const rothRow = (v: ReturnType<typeof trayView>) => row(v, 'roth')!
    const held: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 0, years: 4 } } }
    const shipped = rothRow(trayView(input(healthnc, { pending: [held] }))).notes
    expect(shipped).toContain(composeRothOmissionsNote(true, false, true))
    const above = rothRow(trayView(input(healthnc, { pending: [held], copayHelp: 'above' }))).notes
    expect(above).toContain(composeRothOmissionsNote(true, false, true, 'current', 'above'))
    expect(above.join(' '), 'the clause stays').toContain('which a conversion’s extra income can cost you')
    expect(above.join(' ')).toContain(copy.rothCopayHelpTooHigh)
    expect(rothRow(trayView(input(healthnc, { pending: [held], copayHelp: 'maybe' }))).notes).toEqual(shipped)
  })

  // The Roth row's discount line (the register's Tier 2 *The Roth row says a conversion "can shrink or end" the
  // marketplace discount…*): the same runs read for the years the plan's own conversions take past the discount's limit.
  describe('the discount line: the years the plan’s own conversions end the marketplace discount (`discountEndsReach`)', () => {
    const reach = (d: ScenarioDraft) => discountEndsReach(futures(d), futures(noConversion(d)), d.enhancedSubsidies === true)

    const futureOf = (
      years: number[],
      shrinkYears: number[],
      costYears: number[],
      tax: number,
      discount: number,
      outsideYears: number[] = [],
      closestShrink: { year: number; gap: number; limit: number } | null = null,
    ) => ({
      years, shrinkYears, closestShrink, costYears, tax, discount, outsideYears,
      limit: years.length === 0 ? null : { year: years[0]!, value: 84_600 },
    })
    const NONE = futureOf([], [], [], 0, 0)
    const FULL = { statePriced: true, fill: true, showNone: true, readAt: null }

    it('healthnc: 2026 to 2029 in the steady market, 2026 alone in the rough one (which shrinks the rest), the limit in dollars, two facts priced', () => {
      // The oracle for the first year's limit, outside the helper: coverage year 2026 reads HHS' 2025 guidelines, $21,150
      // for two, and the discount ends past 400 % of it (26 U.S.C. § 36B(c)(1)(A), current law): $84,600.
      const [steady] = futures(healthnc)
      const [steadyWithout] = futures(noConversion(healthnc))
      const y2026 = steady.rows.find((r) => steady.meta.startCalendarYear + r.t === 2026)!
      const w2026 = steadyWithout.rows.find((r) => r.t === y2026.t)!
      expect(y2026.acaIncome!, 'with its conversion, 2026 is past $84,600').toBeGreaterThan(84_600)
      expect(w2026.acaIncome!, 'without it, 2026 is under').toBeLessThanOrEqual(84_600)
      const d = reach(healthnc)!
      expect(d.steady.years).toEqual([2026, 2027, 2028, 2029])
      expect(d.steady.shrinkYears).toEqual([])
      expect(d.steady.limit, 'the first crossing year’s limit, the oracle’s $84,600').toEqual({ year: 2026, value: 84_600 })
      expect(d.rough.years, 'the rough market: only 2026 crosses').toEqual([2026])
      expect(d.rough.shrinkYears, 'the rough market: the later conversions still shrink the discount').toEqual([2027, 2028, 2029])
      // The shrink years' distance (re-measured 2026-12-24, cash’s own return, ledger v33): the closest is 2028, $1,805 under.
      // It was $1,797: 2027 opens with less, so 2028's brokerage account is $120 smaller and pays
      // $2.70 less interest and dividends, sells with $3.60 less gain, and the IRA gives $1.80 less.
      expect(d.steady.closestShrink).toBeNull()
      expect(d.rough.closestShrink?.year).toBe(2028)
      expect(Math.round(d.rough.closestShrink!.gap)).toBe(1_805)
      // The steady market's four years, measured through the app's own calls (2026-12-24, ledger v33): $15,338 of tax, $49,619 of discount
      // (Health Care's block, the middle future across the many futures, reads ~$15,400 and ~$49,500 for the same years).
      expect(d.steady.costYears).toEqual([2026, 2027, 2028, 2029])
      expect(d.steady.outsideYears).toEqual([])
      expect(Math.round(d.steady.tax)).toBe(15_338)
      expect(Math.round(d.steady.discount)).toBe(49_619)
      expect(discountEndsWords(d, FULL)).toBe(
        'The marketplace discount on your premium ends once your income goes over a limit. The limit changes each year: it’s $84,600 in 2026. Help with copays and deductibles ends at a lower limit. In the steady market, your plan’s conversions take your income over the discount’s limit from 2026 to 2029. Without them, those years would stay under. In the rough market, they take your income over the limit in 2026 only. There, they shrink the discount from 2027 to 2029. In the years they only shrink it, 2028 comes closest to losing it, in the rough market. Your income is about $1,800 under that year’s limit of $84,523. That gap is income, not an amount to convert. B9 can draw a conversion’s tax from your savings, and that draw can count as income too. So converting even part of the gap can end that year’s whole discount. So can a fund payout or a sale your plan doesn’t count. In the steady market, from 2026 to 2029, your plan’s conversions would lose about $50,000 of discount in all. They would also add about $16,000 of income tax. But the converted money won’t be taxed again when it comes out. Your answer already counts the lost discount and the income tax. To see your plan without them, choose “None” here. Or choose “Fill up to a line”, then “The income limit for the marketplace discount”. That converts only up to the limit in each year it applies, and nothing in other years. Press Refresh to see either one. A year at the limit keeps its discount, but one dollar over loses all of it. That leaves no room for a fund payout or a sale your plan doesn’t count.',
      )
    })

    it('healthss (the card’s hold): the figures cover every marketplace year it converts in, 2026 too; 2029 is named outside them; the rough market says what still shrinks', () => {
      const d = reach(DEV_SEEDS.healthss!)!
      expect(d.steady.years, '2026 sits a little under the limit even with its conversion').toEqual([2027, 2028])
      expect(d.steady.shrinkYears, 'but its conversion still shrinks 2026’s discount').toEqual([2026])
      expect(d.steady.costYears, 'every marketplace year it converts in').toEqual([2026, 2027, 2028])
      expect(d.steady.outsideYears, '2029 is a Medicare year: off the marketplace').toEqual([2029])
      expect(d.rough.years).toEqual([])
      expect(d.rough.shrinkYears).toEqual([2026, 2027, 2028])
      // Measured (2026-12-24, cash’s own return, ledger v33: $2 more discount, because the plan without them grows a little less and its
      // premium in 2027 and 2028 is $2 lower): 2026 alone adds about $3,800 of tax and $2,500 of discount, so a card that priced
      // only the crossing years, 2027 and 2028, left about $6,300 out.
      expect(Math.round(d.steady.tax)).toBe(13_761)
      expect(Math.round(d.steady.discount)).toBe(28_672)
      const words = discountEndsWords(d, { statePriced: false, fill: true, showNone: true, readAt: null })!
      expect(words).toContain(`The limit changes each year: it’s $${Math.round(d.steady.limit!.value).toLocaleString('en-US')} in 2027.`)
      expect(words).toContain('In the steady market, your plan’s conversions take your income over the discount’s limit in 2027 and 2028. Without them, those years would stay under. They also shrink the discount in 2026.')
      expect(words).toContain('In the rough market, they take no year’s income over the limit. But they shrink the discount from 2026 to 2028.')
      // The register's Tier 2 *…"shrink" only…*: 2026 sits a few hundred dollars under the limit in both markets. The
      // oracle for the limit, outside the helper: coverage 2026 reads HHS' 2025 guidelines, $21,150 for two, × 4 = $84,600
      // (26 U.S.C. § 36B(c)(1)(A)); the gap is that less the plan's own 2026 income for the marketplace.
      const [steady] = futures(DEV_SEEDS.healthss!)
      const y2026 = steady.rows.find((r) => steady.meta.startCalendarYear + r.t === 2026)!
      const oracleGap = 84_600 - y2026.acaIncome!
      expect(oracleGap, '[test setup] b9-40 measured about $561').toBeGreaterThan(500)
      expect(oracleGap).toBeLessThan(600)
      expect(d.steady.closestShrink?.year).toBe(2026)
      expect(d.steady.closestShrink!.gap).toBeCloseTo(oracleGap, 2)
      expect(d.rough.closestShrink?.year, 'the rough market’s closest of 2026 to 2028 is the same first year').toBe(2026)
      expect(words, 'both markets print the same year and gap, so no market is named; rounded down as Calibration prints it').toContain(
        'In the years they only shrink it, 2026 comes closest to losing it, in both markets. Your income is about $500 under that year’s limit of $84,600. That gap is income, not an amount to convert.',
      )
      expect(words.indexOf('comes closest'), 'after the markets, before the figures').toBeLessThan(words.indexOf('conversions would lose about'))
      expect(words.indexOf('comes closest')).toBeGreaterThan(words.indexOf('from 2026 to 2028.'))
      expect(words).toContain('In the steady market, from 2026 to 2028, your plan’s conversions would lose about $29,000 of discount in all.')
      expect(words, 'the state is unpriced, so the tax is the federal one').toContain('They would also add about $14,000 of federal income tax.')
      expect(words).toContain('Your conversion in 2029 isn’t in these figures: you’re not on the marketplace then.')
    })

    it('a plan built in 2027: the limit is 2027’s printed $86,560 in every marketplace year, in the words and in the years that cross', () => {
      // 400 % of $21,640 (HHS' 2026 guidelines for two, which coverage 2027 reads), no price step: the plan is in 2027's
      // dollars. No later guideline is printed, so the figure holds. A limit one price rise low ($84,523) would say 2029
      // and 2030 cross too.
      const LIMIT = 86_560
      const plan = builtIn2027(healthnc)
      const [steady, rough] = futures(plan)
      const [steadyWithout, roughWithout] = futures(noConversion(plan))
      const judged = (p: Ready, w: Ready) => {
        const converting = p.rows.filter((r) => r.acaIncome !== undefined && r.conversion >= 1)
        const crosses = (r: (typeof converting)[number]) => r.acaIncome! > LIMIT && w.rows.find((x) => x.t === r.t)!.acaIncome! <= LIMIT
        const under = converting.filter((r) => !crosses(r))
        return {
          years: converting.filter(crosses).map((r) => 2027 + r.t),
          shrinkYears: under.map((r) => 2027 + r.t),
          gap: Math.min(...under.map((r) => LIMIT - r.acaIncome!)),
        }
      }
      const byHand = { steady: judged(steady, steadyWithout), rough: judged(rough, roughWithout) }
      const d = reach(plan)!
      for (const market of ['steady', 'rough'] as const) {
        expect(d[market].years, market).toEqual(byHand[market].years)
        expect(d[market].shrinkYears, market).toEqual(byHand[market].shrinkYears)
        expect(d[market].limit, market).toEqual({ year: 2027, value: LIMIT })
        expect(d[market].closestShrink!.limit, market).toBe(LIMIT)
        expect(d[market].closestShrink!.gap, market).toBeCloseTo(byHand[market].gap, 2)
      }
      expect(byHand.steady.years, '[non-vacuity] measured 2026-12-23: some years cross and some only shrink').toEqual([2027, 2028])
      expect(byHand.steady.shrinkYears).toEqual([2029, 2030])
      const words = discountEndsWords(d, FULL)!
      expect(words).toContain('The limit changes each year: it’s $86,560 in 2027.')
      expect(words).toContain('In the steady market, your plan’s conversions take your income over the discount’s limit in 2027 and 2028.')
      expect(words).toContain('under that year’s limit of $86,560.')
    })

    it('each fact rounds up on its own (never below the truth); no tax fact where the tax rounds to nothing, the discount still priced', () => {
      const words = discountEndsWords({ steady: futureOf([2026], [], [2026], 0.4, 10_250), rough: NONE }, FULL)!
      expect(words).toContain('In the steady market, in 2026, your plan’s conversions would lose about $11,000 of discount.')
      expect(words).not.toContain('income tax,')
      expect(words).toContain('Your answer already counts the lost discount.')
    })

    it('the shrink years’ distance: the smaller gap across the markets, its market named where the two differ, right at it under a dollar, nothing with no shrink year', () => {
      const crossing = (closest: { year: number; gap: number; limit: number } | null, shrink: number[]) => futureOf([2026], shrink, [2026, ...shrink], 4_000, 10_000, [], closest)
      const both = discountEndsWords({ steady: crossing({ year: 2027, gap: 1_740, limit: 84_523 }, [2027]), rough: crossing({ year: 2028, gap: 762.4, limit: 83_102.4 }, [2028]) }, FULL)!
      expect(both).toContain('2028 comes closest to losing it, in the rough market. Your income is about $700 under that year’s limit of $83,102.')
      expect(both, 'the guard rides right after the figure').toContain('limit of $83,102. That gap is income, not an amount to convert.')
      expect(both.match(/comes closest/g), 'one sentence, never one per market').toHaveLength(1)
      const at = discountEndsWords({ steady: crossing({ year: 2027, gap: 0.4, limit: 84_523 }, [2027]), rough: NONE }, FULL)!
      expect(at).toContain('2027 comes closest to losing it, in the steady market. Your income is at that year’s limit of $84,523. One dollar more would end that year’s whole discount. A fund payout or a sale your plan doesn’t count would do it.')
      expect(at).not.toContain('$0 under')
      expect(discountEndsWords({ steady: crossing(null, []), rough: NONE }, FULL)).not.toContain('comes closest')
    })

    it('a market with nothing to say says nothing (its years may sit past the limit without the conversions)', () => {
      const words = discountEndsWords({ steady: futureOf([2026], [], [2026], 4_000, 10_000), rough: NONE }, FULL)!
      expect(words).not.toContain('rough market')
    })

    it('the controls: the fill (with the one-dollar guard) only where offered, None only where the what-if doesn’t hold it', () => {
      const d = { steady: futureOf([2026], [], [2026], 4_000, 10_000), rough: NONE }
      expect(discountEndsWords(d, FULL)).toContain('Press Refresh to see either one. A year at the limit keeps its discount, but one dollar over loses all of it. That leaves no room for a fund payout or a sale your plan doesn’t count.')
      const plain = discountEndsWords(d, { statePriced: true, fill: false, showNone: true, readAt: null })!
      expect(plain).toContain('To see your plan without them, choose “None” here, then press Refresh.')
      expect(plain).not.toContain('Fill up to a line')
      expect(plain, 'no fill, no guard').not.toContain('one dollar over')
      const fillOnly = discountEndsWords(d, { statePriced: true, fill: true, showNone: false, readAt: null })!
      expect(fillOnly).not.toContain('choose “None”')
      expect(fillOnly).toContain('one dollar over loses all of it')
      expect(discountEndsWords(d, { statePriced: true, fill: false, showNone: false, readAt: null })).toMatch(/already counts the lost discount and the income tax\.$/)
    })

    // W16 of the U11 cold read: on `dateloan` the answer stops in 2026 with Guardrails while the plan's table, which these
    // figures come from, stops in 2031, the date without it. There the line names that year in the words every such page
    // uses, and never says the figures are counted in the answer.
    it('where the answer reads the style at another year, the line names the year its figures are read at, never "already counted"', () => {
      const d = { steady: futureOf([2031], [], [2030, 2031], 4_000, 10_000, [2029]), rough: NONE }
      const at = { at: { year: 2031 }, stop: { kind: 'without', rule: 'Guardrails' } } as const
      const words = discountEndsWords(d, { ...FULL, readAt: at })!
      expect(words).toContain(`Your conversion in 2029 isn’t in these figures: you’re not on the marketplace then. ${slots.enteredStop('figures', { year: 2031 }, at.stop)} To see your plan without them`)
      expect(slots.enteredStop('figures', { year: 2031 }, at.stop)).toBe('In these figures, you stop working in 2031, the date without your Guardrails.')
      expect(words).not.toContain('already counts')
      // Everything else is the line as before.
      expect(words.replace(` ${slots.enteredStop('figures', { year: 2031 }, at.stop)}`, ' Your answer already counts the lost discount and the income tax.')).toBe(discountEndsWords(d, FULL))
      // The row carries the table's own stop to the line.
      const held: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 0, years: 4 } } }
      const notes = row(trayView(input(healthnc, { pending: [held], copayHelp: 'above', discountEnds: reach(healthnc)!, committedStop: at })), 'roth')!.notes
      expect(notes.some((n) => n.includes(slots.enteredStop('figures', { year: 2031 }, at.stop)) && !n.includes('already counts'))).toBe(true)
    })

    it('the bigger discount has no limit, so nothing crosses and the row adds no line; a fill to the limit sits at it, never past', () => {
      const bigger = reach({ ...healthnc, enhancedSubsidies: true })!
      expect(bigger.steady.years.length + bigger.rough.years.length).toBe(0)
      expect(discountEndsWords(bigger, FULL)).toBeNull()
      const line = reach(DEV_SEEDS.healthline!)!
      expect(line.steady.years.length + line.rough.years.length, 'healthline fills to the limit').toBe(0)
    })

    it('a run not in hand or still on an older answer reads nothing (a stale run could name another answer’s years)', () => {
      const plan = futures(healthnc)
      const without = futures(noConversion(healthnc))
      for (const notReady of [{ kind: 'loading' }, { kind: 'error' }, { kind: 'withheld', words: 'w' }, { ...without[1], updating: true }] as const) {
        expect(discountEndsReach(plan, [without[0], notReady], false), notReady.kind).toBeNull()
        expect(discountEndsReach([plan[0], notReady], without, false), notReady.kind).toBeNull()
      }
      expect(discountEndsReach(plan, [without[0]], false), 'one entry: a bundle the run could not ask').toBeNull()
      expect(discountEndsWords(null, FULL)).toBeNull()
    })

    it('the row: the line follows the omissions note; the fill is named where offered and neither column fills to it; None leaves when the what-if holds it', () => {
      const held: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 0, years: 4 } } }
      const d = reach(healthnc)!
      const v = row(trayView(input(healthnc, { pending: [held], copayHelp: 'above', discountEnds: d })), 'roth')!
      expect(v.control.kind === 'roth' && v.control.choices.some((c) => c.value === 'marketplace-limit'), '[test setup] the row offers the fill to the limit').toBe(true)
      const omissions = composeRothOmissionsNote(true, false, true, 'current', 'above')!
      expect(v.notes.indexOf(discountEndsWords(d, FULL)!), 'right after the omissions note').toBe(v.notes.indexOf(omissions) + 1)
      const fillHeld: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'marketplace-limit', startYearOffset: 0, years: 4 } } }
      const filling = row(trayView(input(healthnc, { pending: [fillHeld], copayHelp: 'above', discountEnds: d })), 'roth')!.notes
      expect(filling).toContain(discountEndsWords(d, { statePriced: true, fill: false, showNone: true, readAt: null }))
      const noneHeld: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'none' } }
      expect(row(trayView(input(healthnc, { pending: [noneHeld], copayHelp: 'above', discountEnds: d })), 'roth')!.notes).toContain(
        discountEndsWords(d, { statePriced: true, fill: true, showNone: false, readAt: null }),
      )
      const none = { steady: NONE, rough: NONE }
      expect(row(trayView(input(healthnc, { pending: [held], copayHelp: 'above', discountEnds: none })), 'roth')!.notes).toEqual(
        row(trayView(input(healthnc, { pending: [held], copayHelp: 'above' })), 'roth')!.notes,
      )
    })
  })
})

describe('the pending bundle’s refusals, by name', () => {
  it('a stop year outside the window, a spending total on a budget household, a line already gone: each in its own words', () => {
    const outside: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: dip.startCalendarYear + DATE_OFFSET_WINDOW_TOP + 3 }
    expect(trayView(input(dip, { pending: [outside] })).refusal).toBe(slots.workbenchRailRefusedStopWindow(dip.startCalendarYear, dip.startCalendarYear + DATE_OFFSET_WINDOW_TOP))
    const budgeted = Object.values(DEV_SEEDS).find((d) => (d.budget ?? []).some((l) => l.id !== undefined))!
    expect(trayView(input(budgeted, { pending: [{ kind: 'spending', op: 'total', annualSpendingReal: 1 }] })).refusal).toBe(copy.workbenchRailRefusedTotalOnBudget)
    expect(trayView(input(budgeted, { pending: [{ kind: 'spending', op: 'remove', lineId: 'no-such-line' }] })).refusal).toBe(copy.workbenchRailRefusedLineGone)
    expect(trayView(input(dip)).refusal).toBeUndefined()
  })
})

describe('Apply’s face', () => {
  const spend: WhatIfLeverV6 = { kind: 'spending', op: 'total', annualSpendingReal: 60_000 }
  const stop: WhatIfLeverV6 = { kind: 'stop-year', calendarYear: dip.startCalendarYear + 7 }
  const mix: WhatIfLeverV6 = { kind: 'mix', stockPct: 50, bondPct: 50, cashPct: 0 }

  it('an open Apply on a rules what-if says which rules it puts the plan on (the rules line group’s (d))', () => {
    const bigger: ScenarioDraft = { ...DEV_SEEDS.health, enhancedSubsidies: true }
    expect(trayApply({ draft: bigger, balancesYear: BALANCES_YEAR, committed: [{ kind: 'aca-subsidy', enhanced: false }], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'open', words: copy.trayApplyRulesCurrent })
  })

  it('a read-only tab has no Apply, only its words', () => {
    expect(trayApply({ draft: retired, balancesYear: BALANCES_YEAR, committed: [spend], pendingDiffers: false, current: true, readOnly: true })).toEqual({ kind: 'hidden', words: copy.workbenchRailApplyReadOnly })
  })

  it('withheld for a stop year, the mix, or both, with each reason; waiting while the tray holds changes not yet run', () => {
    expect(trayApply({ draft: dip, balancesYear: BALANCES_YEAR, committed: [stop], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'shut', words: copy.workbenchRailApplyWithheldStop })
    expect(trayApply({ draft: dip, balancesYear: BALANCES_YEAR, committed: [mix], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'shut', words: copy.workbenchRailApplyWithheldMix })
    expect(trayApply({ draft: dip, balancesYear: BALANCES_YEAR, committed: [stop, mix], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'shut', words: copy.workbenchRailApplyWithheldBoth })
    expect(trayApply({ draft: retired, balancesYear: BALANCES_YEAR, committed: [spend], pendingDiffers: true, current: true, readOnly: false })).toEqual({ kind: 'shut', words: copy.trayApplyRefreshFirst })
    expect(trayApply({ draft: retired, balancesYear: BALANCES_YEAR, committed: [spend], pendingDiffers: false, current: false, readOnly: false })).toEqual({ kind: 'shut', words: copy.workbenchRailApplyWaiting })
    expect(trayApply({ draft: retired, balancesYear: BALANCES_YEAR, committed: [], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'shut' })
    expect(trayApply({ draft: retired, balancesYear: BALANCES_YEAR, committed: [spend], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'open' })
  })

  it('a spending what-if on a confirmed working-year cost says the cost must be confirmed again', () => {
    const draft = DEV_SEEDS.datesaved
    const lever: WhatIfLeverV6 =
      draft.budget !== undefined
        ? (() => {
            const line = draft.budget.find((x) => x.id !== undefined)!
            return { kind: 'spending', op: 'replace', line: { ...line, id: line.id!, annualAmountReal: line.annualAmountReal - 6_000 } }
          })()
        : { kind: 'spending', op: 'total', annualSpendingReal: (draft.annualSpendingReal ?? 0) - 6_000 }
    expect(trayApply({ draft, balancesYear: BALANCES_YEAR, committed: [lever], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'open', words: copy.workbenchRailApplyLeftOver })
  })
})

describe('the tray’s words never lean (R20)', () => {
  const LEAN = [/\bhelps? you\b/i, /\bcosts? you\b/i, /\bbetter\b/i, /\bworse\b/i, /\bsafer\b/i]
  it('no row label, compared value, note or section note on any seed leans (the Roth sheet’s ported disclosures aside)', () => {
    for (const draft of Object.values(DEV_SEEDS)) {
      const v = trayView(input(draft))
      // The Roth row's lines are the deleted sheet's disclosures, ported verbatim and swept by copyGuard's own roth*
      // gates: the funding note says which way a modelling choice leans ("could make converting look a little better
      // than shown"), a disclosure, never the tray's word on a lever.
      const ported = new Set(rothNotes(draft, undefined))
      const texts = [...v.left, ...v.right].flatMap((s) => [s.title, ...s.notes, ...s.rows.flatMap((r) => [r.label, r.compared, ...r.notes.filter((n) => !ported.has(n))])])
      for (const t of texts) expect(LEAN.some((re) => re.test(t)), t).toBe(false)
    }
  })
})

describe('an inherited IRA is never pre-tax money to the tray (the Act 5 plan’s U13, R24)', () => {
  it('a household whose only pre-tax money is inherited gets no Roth row and no “Pre-tax first” order', () => {
    const inherited = DEV_SEEDS.inherited.enteredAccounts.find((a) => a.kind === 'inherited-ira')!
    const d: ScenarioDraft = { ...DEV_SEEDS.steer, enteredAccounts: [...DEV_SEEDS.steer.enteredAccounts, { ...inherited, ownerIndex: 0 }] }
    expect(draftPretaxTotal(DEV_SEEDS.steer), '[test setup] the steer household holds no pre-tax money of its own').toBe(0)
    expect(draftPretaxTotal(d)).toBe(0)
    expect(railOffers(d, undefined).roth).toBeUndefined()
    const order = row(trayView(input(d)), 'withdrawal-order')
    expect(order, '[test setup] the order row is drawn').toBeDefined()
    expect(order!.control.kind === 'order' && order!.control.offered).not.toContain('pre-tax-first')
  })
})

describe('the inherited-IRA pace (U17, KTD21)', () => {
  const inh = DEV_SEEDS.inherited
  const A = 'acct-0-inherited-ira-2023' // the plan's pace: only what the law requires; the law empties it in 2033
  const B = 'acct-0-inherited-ira-2021' // the plan's pace: even amounts; the law empties it in 2031
  const offerOf = (id: string) => railOffers(inh, undefined).paces.find((p) => p.accountId === id)!

  it('Strategies holds the pace group over one indented row per inherited IRA, named by its account, after the withdrawal order', () => {
    const v = trayView(input(inh))
    const ids = v.right[0]!.rows.map((r) => r.id)
    expect(ids.slice(ids.indexOf('withdrawal-order') + 1, ids.indexOf('withdrawal-order') + 5)).toEqual(['set-withdrawals', 'inherited-pace', `inherited-pace:${A}`, `inherited-pace:${B}`])
    expect(row(v, 'inherited-pace')).toMatchObject({ label: copy.trayPaceTitle, control: { kind: 'group' }, notes: [copy.trayPaceNote] })
    expect(row(v, `inherited-pace:${A}`)).toMatchObject({ label: 'Alex’s IRA inherited in 2023', compared: copy.trayPaceLawMinimum, indent: true, changed: false })
    expect(row(v, `inherited-pace:${B}`)).toMatchObject({ label: 'Alex’s IRA inherited in 2021', compared: slots.trayPaceEven(2031), indent: true })
    expect(v.editSections.find((s) => s.title === copy.traySectionStrategies)!.items.map((i) => i.id)).toContain('inherited-pace')
    // No inherited IRA, no pace row.
    expect(rowsOf(trayView(input(retired))).some((r) => r.lever === 'inherited-pace')).toBe(false)
  })

  it('an account the law empties in its asked year takes everything whatever the pace, so it offers no row', () => {
    const lastYear = inh.enteredAccounts.map((a) => (a.id === A && a.inherited !== undefined ? { ...a, inherited: { ...a.inherited, askedYear: 2033 } } : a))
    expect(railOffers({ ...inh, enteredAccounts: lastYear }, undefined).paces.map((p) => p.accountId)).toEqual([B])
  })

  /** The pace's year checks on a fresh plan: built this year, opened this year. */
  const FRESH = [inh.startCalendarYear, planClockAnchor(inh.startCalendarYear, inh.startCalendarYear), inh.startCalendarYear] as const
  it('a rule picked: the plan’s own is no lever; another is the lever on that account alone', () => {
    expect(paceCommit(offerOf(A), 'law-minimum', undefined, ...FRESH)).toEqual({ kind: 'lever', lever: null })
    expect(paceCommit(offerOf(B), 'even', undefined, ...FRESH)).toEqual({ kind: 'lever', lever: null })
    expect(paceCommit(offerOf(A), 'even', undefined, ...FRESH)).toEqual({ kind: 'lever', lever: { kind: 'inherited-pace', accountId: A, pace: { kind: 'even' } } })
    expect(paceCommit(offerOf(B), 'law-minimum', undefined, ...FRESH)).toEqual({ kind: 'lever', lever: { kind: 'inherited-pace', accountId: B, pace: { kind: 'law-minimum' } } })
  })

  it('"ending in a chosen year" waits for a year, and refuses in words a year outside the asked year to the law’s last, before any run', () => {
    const a = offerOf(A)
    expect([a.firstYear, a.lastYear]).toEqual([inh.startCalendarYear, 2033])
    expect(paceCommit(a, 'even-to-year', undefined, ...FRESH)).toEqual({ kind: 'wait', words: slots.trayPaceNeedsYear(a.firstYear, 2033) })
    for (const year of [2034, a.firstYear - 1, 2029.5]) {
      expect(paceCommit(a, 'even-to-year', year, ...FRESH), String(year)).toEqual({ kind: 'wait', words: slots.trayPaceYearRange(a.firstYear, 2033) })
    }
    // The ends are in: the asked year and the law's last year.
    for (const year of [a.firstYear, 2033]) {
      expect(paceCommit(a, 'even-to-year', year, ...FRESH)).toEqual({ kind: 'lever', lever: { kind: 'inherited-pace', accountId: A, pace: { kind: 'even-to-year', lastYear: year } } })
    }
    // The same bounds as the writer's own (`applyBundle`): what the tray lets through, the writer runs.
    const ok = paceCommit(a, 'even-to-year', 2033, ...FRESH)
    if (ok.kind !== 'lever' || ok.lever === null) throw new Error('[test setup]')
    expect(applyBundle(inh, [ok.lever], BALANCES_YEAR).ok).toBe(true)
    expect(applyBundle(inh, [{ kind: 'inherited-pace', accountId: A, pace: { kind: 'even-to-year', lastYear: 2034 } }], BALANCES_YEAR)).toMatchObject({ ok: false, refusal: { kind: 'pace-year-outside' } })
  })

  it('on a plan opened a year after it was built, a last year already gone is refused in words before any run', () => {
    const a = offerOf(A)
    const aged = [inh.startCalendarYear, planClockAnchor(inh.startCalendarYear, inh.startCalendarYear + 1), inh.startCalendarYear + 1] as const
    expect(paceCommit(a, 'even-to-year', a.firstYear, ...aged)).toEqual({ kind: 'wait', words: slots.trayPaceYearPast(inh.startCalendarYear + 1) })
    expect(paceCommit(a, 'even-to-year', a.firstYear + 1, ...aged)).toMatchObject({ kind: 'lever' })
    // The waiting and range words start at this year, never naming the gone asked year the row would then refuse.
    expect(paceCommit(a, 'even-to-year', undefined, ...aged)).toEqual({ kind: 'wait', words: slots.trayPaceNeedsYear(inh.startCalendarYear + 1, 2033) })
    expect(paceCommit(a, 'even-to-year', 2034, ...aged)).toEqual({ kind: 'wait', words: slots.trayPaceYearRange(inh.startCalendarYear + 1, 2033) })
  })

  it('two accounts’ pace levers hold two targets: pulling one leaves the other', () => {
    const onA: WhatIfLeverV6 = { kind: 'inherited-pace', accountId: A, pace: { kind: 'even' } }
    const onB: WhatIfLeverV6 = { kind: 'inherited-pace', accountId: B, pace: { kind: 'law-minimum' } }
    expect(leverTarget(onA)).not.toBe(leverTarget(onB))
    const both = withLever(withLever([], leverTarget(onA), onA), leverTarget(onB), onB)
    expect(both).toEqual([onA, onB])
    const v = trayView(input(inh, { pending: both }))
    expect([row(v, `inherited-pace:${A}`)!.changed, row(v, `inherited-pace:${B}`)!.changed]).toEqual([true, true])
    expect(row(v, `inherited-pace:${A}`)!.control).toMatchObject({ value: { kind: 'even' } })
    const pulled = withLever(both, leverTarget(onA), null)
    expect(pulled).toEqual([onB])
    const after = trayView(input(inh, { pending: pulled }))
    expect([row(after, `inherited-pace:${A}`)!.changed, row(after, `inherited-pace:${B}`)!.changed]).toEqual([false, true])
  })

  it('the Edit drawer hiding the pace group drops every pace lever, and nothing else', () => {
    const order: WhatIfLeverV6 = { kind: 'withdrawal-order', policy: 'taxable-first' }
    const bundle: WhatIfLeverV6[] = [{ kind: 'inherited-pace', accountId: A, pace: { kind: 'even' } }, order, { kind: 'inherited-pace', accountId: B, pace: { kind: 'law-minimum' } }]
    expect(withoutHidden(bundle, new Set(['inherited-pace']))).toEqual([order])
    expect(withoutHidden(bundle, new Set(['claim-age']))).toEqual(bundle)
  })
})

describe('single stocks (U21)', () => {
  const brokerage = (paid: number | undefined) =>
    ({ id: 'acct-b', ownerIndex: 0, kind: 'brokerage', valueToday: 180_000, basis: 110_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 100_000, basis: 60_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 80_000, ...(paid !== undefined ? { basis: paid } : {}) }] }) as const
  const holding = (paid: number | undefined): ScenarioDraft => ({
    ...dip,
    enteredAccounts: [...dip.enteredAccounts, brokerage(paid)],
    tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'stocks' } },
  })
  const ID = 'stock-fall:ZZZQX'
  const fall = (to: 'half' | 'zero'): WhatIfLeverV6 => ({ kind: 'stock-fall', ticker: 'ZZZQX', to })
  const stocksOf = (v: ReturnType<typeof trayView>) => v.right.find((s) => s.id === 'stocks')

  it('a household that holds a single stock gets a row with its dollars, three choices and an Edit item; one that holds none gets no section', () => {
    const v = trayView(input(holding(50_000)))
    expect(stocksOf(v)).toMatchObject({ title: copy.traySectionStocks, notes: [copy.trayStockNote] })
    expect(row(v, ID)).toMatchObject({ label: slots.trayStockLabel('ZZZQX'), compared: '$80,000', changed: false, notes: [], control: { choices: ['none', 'half', 'zero'], value: 'none' } })
    expect(v.editSections.at(-1)).toEqual({ title: copy.traySectionStocks, items: [{ id: ID, label: slots.trayStockLabel('ZZZQX') }] })
    const none = trayView(input(dip))
    expect(stocksOf(none)).toBeUndefined()
    expect(none.editSections.some((s) => s.title === copy.traySectionStocks)).toBe(false)
  })

  it('a held fall says what it takes off the savings, and that a loss lowers no tax only where the stock ends below what was paid', () => {
    const held = (paid: number, to: 'half' | 'zero') => row(trayView(input(holding(paid), { pending: [fall(to)] })), ID)!
    expect(held(50_000, 'half')).toMatchObject({ changed: true, notes: [slots.trayStockLost('$40,000'), copy.trayStockLoss], control: { value: 'half' } })
    expect(held(10_000, 'half').notes).toEqual([slots.trayStockLost('$40,000')])
    expect(held(10_000, 'zero').notes).toEqual([slots.trayStockLost('$80,000'), copy.trayStockLoss])
  })

  it('with its cost basis blank the row offers no fall and says what is missing; a held one stays shown, refused in words', () => {
    const v = trayView(input(holding(undefined)))
    expect(row(v, ID)).toMatchObject({ notes: [slots.trayStockNeedsBasis('ZZZQX')], control: { choices: ['none'], value: 'none' } })
    const kept = trayView(input(holding(undefined), { pending: [fall('half')] }))
    expect(row(kept, ID)).toMatchObject({ notes: [slots.trayStockNeedsBasis('ZZZQX')], control: { choices: ['none', 'half'], value: 'half' } })
    expect(kept.refusal).toBe(slots.workbenchRailRefusedStockBasis('ZZZQX'))
  })

  it('a stock sold since the what-if was kept still has its row, at $0, so the way back to no fall is there and the other changes can stay', () => {
    const order: WhatIfLeverV6 = { kind: 'withdrawal-order', policy: 'taxable-first' }
    const v = trayView(input(dip, { pending: [fall('half'), order] }))
    expect(row(v, ID)).toMatchObject({ compared: '$0', changed: true, notes: [], control: { choices: ['none', 'half'], value: 'half' } })
    expect(v.refusal).toBe(slots.workbenchRailRefusedStockGone('ZZZQX'))
    expect(trayView(input(dip, { pending: [order] })).refusal).toBeUndefined()
    expect(stocksOf(trayView(input(dip, { pending: [order] })))).toBeUndefined()
  })

  it('all retired with a rule that starts today, the row says what the rule compares the savings with, whatever its settings; not while someone works', () => {
    const styled = (base: ScenarioDraft, startingRate: 'calculated' | number): ScenarioDraft => ({
      ...base,
      enteredAccounts: [...base.enteredAccounts, brokerage(10_000)],
      tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'stocks' } },
      holdFigureReal: 30_000,
      spendingStyle: { ...guardrailsAtDefaults(), startingRate },
    })
    const said = (d: ScenarioDraft, ...more: WhatIfLeverV6[]) => row(trayView(input(d, { pending: [fall('half'), ...more] })), ID)!.notes
    const words = slots.trayStockRuleSees(copy.spendStyleGuardrails)
    expect(said(styled(retired, 'calculated'))).toEqual([slots.trayStockLost('$40,000'), words])
    expect(words).toBe('Guardrails compares your savings with what they were before the fall.')
    expect(said(styled(retired, 0.05))).toEqual([slots.trayStockLost('$40,000'), words])
    expect(said(styled(dip, 'calculated'))).not.toContain(words)
    // The style the what-if itself picks is the one that runs, so the one named.
    const floor: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'rule', rule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } }
    expect(said(styled(retired, 0.05), floor)).toContain(slots.trayStockRuleSees(copy.spendStyleFloorCeiling))
    expect(said(styled(retired, 'calculated'), { kind: 'spending-style', choice: { kind: 'none' } })).toEqual([slots.trayStockLost('$40,000')])
  })

  it('no fall is no lever, and hiding the row in the Edit drawer drops its lever', () => {
    expect(stockFallCommit('ZZZQX', 'none')).toBeNull()
    expect(stockFallCommit('ZZZQX', 'zero')).toEqual(fall('zero'))
    expect(withoutHidden([fall('half'), { kind: 'withdrawal-order', policy: 'taxable-first' }], new Set([ID]))).toEqual([{ kind: 'withdrawal-order', policy: 'taxable-first' }])
  })
})

describe('one-time money (the one-time what-if plan’s U4, KTD5 and KTD7)', () => {
  const homesale = DEV_SEEDS.homesale
  const dateinherit = DEV_SEEDS.dateinherit
  const SALE = 'one-time-inflow:sale-home'
  const GIFT = 'one-time-inflow:gift-estate'
  const sale = (id: string, name: string, year: number, over: Partial<Extract<OneTimeInflow, { kind: 'homeSale' }>> = {}): OneTimeInflow => ({
    id,
    kind: 'homeSale',
    name,
    year,
    amountReal: 450_000,
    soldForReal: 1_100_000,
    paidDollars: 250_000,
    mainHome: true,
    ...over,
  })
  const gift = (id: string, name: string, year: number): OneTimeInflow => ({ id, kind: 'gift', name, year, amountReal: 100_000 })
  const withItems = (draft: ScenarioDraft, items: readonly OneTimeInflow[]): ScenarioDraft => ({ ...draft, oneTimeInflows: items })
  const control = (r: TrayRowView | undefined) => {
    if (r?.control.kind !== 'one-time') throw new Error(`[test setup] not a one-time row: ${JSON.stringify(r)}`)
    return r.control
  }
  const oneTimeSection = (v: ReturnType<typeof trayView>) => v.right.find((s) => s.id === 'one-time')

  it('AE1: `homesale` shows the section after Strategies with one row: its name, the plan’s year compared, the three choices', () => {
    const v = trayView(input(homesale))
    expect(v.right.map((s) => s.title)).toEqual([copy.traySectionStrategies, copy.traySectionOneTime])
    const r = row(v, SALE)!
    expect(r).toMatchObject({ label: 'Selling the house', compared: '2030', changed: false, notes: [], lever: 'one-time-inflow' })
    expect(control(r)).toMatchObject({ choices: ['planned', 'out', 'moved'], value: 'planned', year: 2030 })
    expect(slots.trayOneTimePlanned(2030)).toBe('In 2030, as planned')
    expect(v.editSections.find((s) => s.title === copy.traySectionOneTime)!.items).toEqual([{ id: SALE, label: 'Selling the house' }])
  })

  it('a plan with no one-time item, or whose only item is a closed sale, has no section and no Edit drawer item for it', () => {
    for (const draft of [dip, withItems(homesale, [sale('s', 'Sold last spring', 2026, { closed: true, amountReal: 0 })])]) {
      const v = trayView(input(draft))
      expect(oneTimeSection(v)).toBeUndefined()
      expect(v.editSections.some((s) => s.title === copy.traySectionOneTime)).toBe(false)
    }
  })

  it('a gift’s move takes the offer’s years: on `dateinherit` 2027 to the plan’s last; 2026 has the counts-twice words, 2025 and past the last the range words, a blank waits, its own year is no lever', () => {
    const offer = control(row(trayView(input(dateinherit)), GIFT)).offer
    expect(offer).toMatchObject({ planYear: 2030, firstYear: 2027, lastYear: 2088, startYear: 2026, balancesYear: 2026, leaveOut: true, move: true })
    expect(oneTimeCommit(offer, 'moved', 2027)).toEqual({ kind: 'lever', lever: { kind: 'one-time-inflow', itemId: 'gift-estate', op: 'move', year: 2027 } })
    expect(oneTimeCommit(offer, 'moved', 2088)).toMatchObject({ kind: 'lever', lever: { year: 2088 } })
    expect(oneTimeCommit(offer, 'moved', 2026)).toEqual({ kind: 'wait', words: slots.trayOneTimeGiftYearInBalances(2027, 2088, 2026, 2026) })
    // The open years lead, as a sale's refused year's do, so the words say the year isn't taken before they say why.
    expect(slots.trayOneTimeGiftYearInBalances(2027, 2088, 2026, 2026)).toMatch(/^Enter a year from 2027 to 2088\. Your balances are as of 2026\. /)
    expect(slots.trayOneTimeGiftYearInBalances(2027, 2088, 2026, 2026)).toContain('B9 then asks whether it has come in')
    expect(oneTimeCommit(offer, 'moved', 2025)).toEqual({ kind: 'wait', words: slots.trayOneTimePickYear(2027, 2088) })
    expect(oneTimeCommit(offer, 'moved', 2089)).toEqual({ kind: 'wait', words: slots.trayOneTimePickYear(2027, 2088) })
    expect(oneTimeCommit(offer, 'moved', undefined)).toEqual({ kind: 'wait', words: slots.trayOneTimePickYear(2027, 2088) })
    expect(oneTimeCommit(offer, 'moved', 2030)).toEqual({ kind: 'lever', lever: null })
    expect(oneTimeCommit(offer, 'planned', 2034)).toEqual({ kind: 'lever', lever: null })
    expect(oneTimeCommit(offer, 'out', 2030)).toEqual({ kind: 'lever', lever: { kind: 'one-time-inflow', itemId: 'gift-estate', op: 'leave-out' } })
  })

  it('every year the commit lets through is one the arm runs, and every year it holds back the arm refuses (one rule, one clock)', () => {
    for (const [draft, id] of [
      [dateinherit, GIFT],
      [homesale, SALE],
    ] as const) {
      for (const balancesYear of [2026, 2028]) {
        const offer = control(row(trayView(input(draft, { balancesYear })), id)).offer
        for (let year = 2020; year <= 2095; year++) {
          const out = oneTimeCommit(offer, 'moved', year)
          if (out.kind === 'lever' && out.lever === null) continue
          const lever: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: offer.itemId, op: 'move', year }
          expect(applyBundle(draft, [lever], balancesYear).ok, `${offer.name} to ${year}, balances ${balancesYear}`).toBe(out.kind === 'lever')
        }
      }
    }
  })

  it('AE11: on `homesale` a move takes 2031 onward; 2028 has the sale’s words and holds no lever, never clamped', () => {
    const offer = control(row(trayView(input(homesale)), SALE)).offer
    expect(offer).toMatchObject({ firstYear: 2031, lastYear: 2080, mainHome: true })
    expect(oneTimeCommit(offer, 'moved', 2028)).toEqual({ kind: 'wait', words: slots.trayOneTimeSaleYearRange(2031, 2080, 2030) })
    expect(slots.trayOneTimeSaleYearRange(2031, 2080, 2030)).toBe(
      'Enter a year from 2031 to 2080. A home sale can only move to a later year here. Your answers about living there, and what you’d keep, are for 2030.',
    )
    expect(oneTimeCommit(offer, 'moved', 2031)).toMatchObject({ kind: 'lever', lever: { op: 'move', year: 2031 } })
  })

  it('a sale dated in the plan’s last year offers “as planned” and “Leave it out” only, with no note', () => {
    const r = row(trayView(input(withItems(homesale, [sale('sale-home', 'Selling the house', 2080)]))), SALE)!
    expect(control(r).choices).toEqual(['planned', 'out'])
    expect(r.notes).toEqual([])
  })

  it('AE12: a gift dated 2026 on balances as of 2026 offers its year and “Leave it out” with the flagged note; a kept move shows its held choice and the refusal line, and gives way to “Leave it out”', () => {
    const draft = withItems(dateinherit, [gift('gift-estate', 'Aunt Jo’s estate', 2026)])
    const r = row(trayView(input(draft)), GIFT)!
    expect(control(r).choices).toEqual(['planned', 'out'])
    expect(r.notes).toEqual([slots.trayOneTimeFlaggedGiftNote('Aunt Jo’s estate', 2026, 2026)])
    const kept: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'gift-estate', op: 'move', year: 2030 }
    const v = trayView(input(draft, { pending: [kept], committed: [kept] }))
    expect(control(row(v, GIFT))).toMatchObject({ choices: ['planned', 'out', 'moved'], value: 'moved', year: 2030 })
    expect(v.refusal).toBe(slots.workbenchRailRefusedOneTimeUnsettledGift('Aunt Jo’s estate', 2026, 2026))
    const out = oneTimeCommit(control(row(v, GIFT)).offer, 'out', 2030)
    if (out.kind !== 'lever' || out.lever === null) throw new Error('[test setup] no leave-out')
    const replaced = withLever([kept], GIFT, out.lever)
    expect(replaced).toEqual([{ kind: 'one-time-inflow', itemId: 'gift-estate', op: 'leave-out' }])
    expect(trayView(input(draft, { pending: replaced })).refusal).toBeUndefined()
  })

  it('AE7: open sales dated 2026 on balances as of 2026 (one keeping money, one keeping $0) show no choice and the in-question note; a kept leave-out shows its way back and the refusal line', () => {
    const draft = withItems(homesale, [sale('a', 'Selling the house', 2026), sale('b', 'Selling the cabin', 2026, { amountReal: 0, mainHome: false })])
    const v = trayView(input(draft))
    expect(control(row(v, 'one-time-inflow:a')).choices).toEqual(['planned'])
    expect(row(v, 'one-time-inflow:a')!.notes).toEqual([slots.trayOneTimeUnsettledSaleNote('Selling the house', 2026, 2026)])
    expect(control(row(v, 'one-time-inflow:b')).choices).toEqual(['planned'])
    expect(row(v, 'one-time-inflow:b')!.notes).toEqual([slots.trayOneTimeUnsettledSaleNote('Selling the cabin', 2026, 2026)])
    const kept: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'a', op: 'leave-out' }
    const held = trayView(input(draft, { pending: [kept], committed: [kept] }))
    const r = row(held, 'one-time-inflow:a')!
    expect(control(r)).toMatchObject({ choices: ['planned', 'out'], value: 'out' })
    expect(r.changed).toBe(true)
    // A refused change says nothing of what it would do: only the row's own note, and the footer's refusal says why.
    expect(r.notes).toEqual([slots.trayOneTimeUnsettledSaleNote('Selling the house', 2026, 2026)])
    expect(held.refusal).toBe(slots.workbenchRailRefusedOneTimeUnsettledSale('Selling the house', 2026, 2026))
  })

  it('an aged frame (balances as of 2030): a sale dated 2029 keeping $0 shows no choice and the in-question note; a closed sale has no row', () => {
    const draft = withItems(homesale, [sale('a', 'Selling the house', 2029, { amountReal: 0 }), sale('c', 'Sold already', 2027, { amountReal: 0, closed: true, mainHome: false })])
    const v = trayView(input(draft, { balancesYear: 2030 }))
    expect(control(row(v, 'one-time-inflow:a')).choices).toEqual(['planned'])
    expect(row(v, 'one-time-inflow:a')!.notes).toEqual([slots.trayOneTimeUnsettledSaleNote('Selling the house', 2029, 2030)])
    expect(row(v, 'one-time-inflow:c')).toBeUndefined()
  })

  it('AE8: two main-home sales show no choice, each naming the other; a main-home sale beside one not answered as the main home keeps every choice', () => {
    const two = trayView(input(withItems(homesale, [sale('a', 'Selling the house', 2030), sale('b', 'Selling the cabin', 2032)])))
    expect(control(row(two, 'one-time-inflow:a')).choices).toEqual(['planned'])
    expect(row(two, 'one-time-inflow:a')!.notes).toEqual([slots.trayOneTimeMainHomesNote('Selling the house', 'Selling the cabin')])
    expect(row(two, 'one-time-inflow:b')!.notes).toEqual([slots.trayOneTimeMainHomesNote('Selling the cabin', 'Selling the house')])
    const mixed = trayView(input(withItems(homesale, [sale('a', 'Selling the house', 2030), sale('b', 'Selling the cabin', 2032, { mainHome: false })])))
    expect(control(row(mixed, 'one-time-inflow:a')).choices).toEqual(['planned', 'out', 'moved'])
    expect(control(row(mixed, 'one-time-inflow:b')).choices).toEqual(['planned', 'out', 'moved'])
  })

  it('the tray refuses on the balances’ year it is handed: a gift dated 2030 moved to 2027 is refused on balances as of 2028, runs on 2026', () => {
    const move: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'gift-estate', op: 'move', year: 2027 }
    expect(trayView(input(dateinherit, { pending: [move], balancesYear: 2028 })).refusal).toBe(slots.workbenchRailRefusedOneTimeInBalances('Aunt Jo’s estate', 2027, 2028))
    expect(trayView(input(dateinherit, { pending: [move], balancesYear: 2026 })).refusal).toBeUndefined()
    // The offer reads the same clock: its first year is the one after the balances', and 2027's words leave out the ask.
    const offer = control(row(trayView(input(dateinherit, { balancesYear: 2028 })), GIFT)).offer
    expect(offer.firstYear).toBe(2029)
    expect(oneTimeCommit(offer, 'moved', 2027)).toEqual({ kind: 'wait', words: slots.trayOneTimeGiftYearInBalances(2029, 2088, 2027, 2028) })
    // A year before the balances' year never sends the household to the Income page: the drawer asks whether the money
    // came only for the balances' own year, so 2027 there would save with no question and count twice (the review's round 1).
    for (const words of [slots.trayOneTimeGiftYearInBalances(2029, 2088, 2027, 2028), slots.workbenchRailRefusedOneTimeInBalances('Aunt Jo’s estate', 2027, 2028)]) {
      expect(words).toContain('Your balances are as of 2028. Money that came in 2027 may already be in them, and then it counts twice.')
      expect(words).not.toContain('Profile → Income')
    }
    // The balances' own year does: the drawer asks there.
    expect(slots.workbenchRailRefusedOneTimeInBalances('Aunt Jo’s estate', 2028, 2028)).toContain(
      'To plan on it in 2028, change its year under Profile → Income. B9 then asks whether it has come in.',
    )
  })

  it('a changed row says what it does in the household’s dollars (R3, U5’s card): a sale left out, its tax with the money kept; moved, the new year; a gift, its amount, and moved, how today’s dollars lean', () => {
    const left = row(trayView(input(homesale, { pending: [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }] })), SALE)!
    // `homesale` spends one figure: no line to time to the sale, so no spending-lines sentence.
    expect(homesale.budget).toBeUndefined()
    expect(left.notes).toEqual([slots.trayOneTimeSaleLeftOut('$450,000')])
    expect(left.notes[0]).toBe('This what-if leaves out the $450,000 you keep and the sale’s tax.')
    const moved = row(trayView(input(homesale, { pending: [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 }] })), SALE)!
    expect(moved.notes).toEqual([slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000')])
    expect(slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000')).toMatch(/^B9 assumes you live there as your main home until 2034\./)
    // A sale not answered as the main home assumes nothing about living there.
    const rental = withItems(homesale, [sale('sale-home', 'Selling the rental', 2030, { mainHome: false })])
    const rentalMoved = row(trayView(input(rental, { pending: [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 }] })), SALE)!
    const dollars = (n: number) => `$${n.toLocaleString('en-US')}`
    const rentalKept = control(row(trayView(input(rental)), SALE)).offer.amount
    expect(rentalMoved.notes).toEqual([slots.trayOneTimeSaleMoved(2034, 2030, false, dollars(rentalKept))])
    expect(rentalMoved.notes[0]).not.toMatch(/main home/)
    // On a plan with spending lines, a line timed to the sale's year stays there, and the sentence says which way it leans.
    const budgeted = Object.values(DEV_SEEDS).find((d) => (d.budget ?? []).some((l) => l.id !== undefined))!
    const linesSale = withItems({ ...homesale, budget: budgeted.budget }, [sale('sale-home', 'Selling the house', 2030)])
    const linesKept = control(row(trayView(input(linesSale)), SALE)).offer.amount
    const linesLeft = row(trayView(input(linesSale, { pending: [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }] })), SALE)!
    expect(linesLeft.notes).toEqual([`${slots.trayOneTimeSaleLeftOut(dollars(linesKept))} ${slots.trayOneTimeSaleHousing(2030, 'lines')}`])
    expect(slots.trayOneTimeSaleHousing(2030, 'lines')).toBe('Your spending lines keep their own start and end years. If a cost of this home still ends in 2030, this what-if can look better than it should. If a cost of the next home still starts after that, it can look worse.')
    // A purchase that comes every year keeps its years too, so a plan with one and no lines says so.
    const home: PurchaseRecord = { id: 'home', name: 'Costs of this home', year: 2026, amount: 24_000, everyYears: 1, throughYear: 2030 }
    const next: PurchaseRecord = { id: 'next', name: 'Costs of the next home', year: 2031, amount: 14_000, everyYears: 1 }
    const withCosts: ScenarioDraft = { ...homesale, purchases: [home, next] }
    const out: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }
    const notes = (d: ScenarioDraft, lever: WhatIfLeverV6) => row(trayView(input(d, { pending: [lever] })), SALE)!.notes
    expect(notes(withCosts, out)).toEqual([`${slots.trayOneTimeSaleLeftOut('$450,000')} ${slots.trayOneTimeSaleHousing(2030, 'purchases')}`])
    expect(notes(withCosts, { kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 })).toEqual([
      `${slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000')} ${slots.trayOneTimeSaleHousing(2030, 'purchases')}`,
    ])
    expect(notes({ ...linesSale, purchases: [home, next] }, out)).toEqual([`${slots.trayOneTimeSaleLeftOut(dollars(linesKept))} ${slots.trayOneTimeSaleHousing(2030, 'both')}`])
    // A next home's price paid as a purchase, or its loan, is still charged with the sale left out or moved, and the note
    // names each (finds 20, 21 and 24); one in another year is not the move's.
    const price: PurchaseRecord = { id: 'price', name: 'Next home', year: 2030, amount: 200_000 }
    const nextLoan = { ...DEV_SEEDS.mortgage.loans![0]!, id: 'next', name: 'Next home loan', balanceYear: 2031, startsThen: true } as const
    const dearer: ScenarioDraft = { ...homesale, purchases: [price], loans: [nextLoan] }
    const still = 'This what-if still pays for “Next home” in 2030. It still makes the payments on “Next home loan”. If that is only because of this sale, this what-if can look worse than it should.'
    expect(notes(dearer, out)).toEqual([`${slots.trayOneTimeSaleLeftOut('$450,000')} ${still}`])
    expect(notes(dearer, { kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 })).toEqual([`${slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000')} ${still}`])
    expect(notes({ ...homesale, purchases: [{ ...price, year: 2029 }], loans: [{ ...nextLoan, balanceYear: 2033 }] }, out)).toEqual([slots.trayOneTimeSaleLeftOut('$450,000')])
    const ran = applyBundle(dearer, [out], 2026)
    if (!ran.ok) throw new Error('[test setup] the bundle was refused')
    const run = buildSpineParams(ran.draft)!
    expect([run.purchasesReal![4], run.loanPaymentsReal![5]! > 0], 'and it is what the run does').toEqual([200_000, true])
    // And it is what the run does: with the sale left out, both homes' costs stay in their own years.
    const left2 = applyBundle(withCosts, [out], 2026)
    if (!left2.ok) throw new Error('[test setup] the bundle was refused')
    expect(buildSpineParams(left2.draft)!.purchasesReal!.slice(0, 7)).toEqual([24_000, 24_000, 24_000, 24_000, 24_000, 14_000, 14_000])
    // The costs typed on the sale itself follow it, so no warning: what they do, and what the loan it pays off does.
    const linked = [{ ...home, saleId: 'sale-home', saleSide: 'before' }, { ...next, saleId: 'sale-home', saleSide: 'after' }] as const
    const costed: ScenarioDraft = { ...homesale, purchases: linked, loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: 2030 }] }
    const net = `$${Math.round(saleKept(costed, costed.oneTimeInflows![0] as Extract<OneTimeInflow, { kind: "homeSale" }>)).toLocaleString('en-US')}`
    expect(net, 'the loan came out of it').not.toBe('$450,000')
    expect(notes(costed, out)).toEqual([`${slots.trayOneTimeSaleLeftOut(net)} This home’s yearly costs go on, and your next home’s never start. “Mortgage” goes back to its own payments, with no early payoff.`])
    expect(notes(costed, { kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 })).toEqual([
      `${slots.trayOneTimeSaleMoved(2034, 2030, true, '$450,000')} ${copy.trayOneTimeSaleCostsMove} The early payoff of “Mortgage” moves to 2034 too.`,
    ])
    // The loan's boxes hold the year this what-if pays it off in, so the plan's own year can be typed as a change; the plan's stands beside.
    const loanRow = (lever: WhatIfLeverV6) => {
      const r = row(trayView(input(costed, { pending: [lever] })), `loan:${costed.loans![0]!.id}`)!
      if (r.control.kind !== 'loan') throw new Error('[test setup] no loan row')
      return r.control
    }
    const movedLoan = loanRow({ kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 })
    expect([movedLoan.loan.payoffYear, movedLoan.plan.payoffYear]).toEqual([2034, 2030])
    expect(loanCommit(movedLoan.loan, { payoffYear: 2030 }, 2026, 2026)).toMatchObject({ kind: 'lever', lever: { payoffYear: 2030 } })
    expect(loanRow(out).loan.payoffYear).toBeUndefined()
    const giftLeft = row(trayView(input(dateinherit, { pending: [{ kind: 'one-time-inflow', itemId: 'gift-estate', op: 'leave-out' }] })), GIFT)!
    expect(giftLeft.notes).toEqual([slots.trayOneTimeGiftLeftOut('$250,000')])
    expect(giftLeft.notes[0]).toBe('This what-if leaves out its $250,000.')
    const giftMoved = row(trayView(input(dateinherit, { pending: [{ kind: 'one-time-inflow', itemId: 'gift-estate', op: 'move', year: 2034 }] })), GIFT)!
    // A set $250,000 in 2034, in the plan's 2026 dollars, by the one price path (KTD3), to the nearest $1,000.
    const worth = Math.round(250_000 / nominalDeflator(2026, 8, 0) / 1000) * 1000
    expect(worth).toBeLessThan(250_000)
    expect(giftMoved.notes).toEqual([slots.trayOneTimeGiftMoved('$250,000', 2034, `$${worth.toLocaleString('en-US')}`)])
    expect(giftMoved.notes[0]).toMatch(/^In 2034, B9 still counts \$250,000 in today’s dollars\. If it’s a fixed \$250,000, by then it would equal about \$\d{3},000 in today’s dollars/)
    // The set sum is priced from the plan's first year, never from the balances' year (the review's round 1): on balances
    // as of 2028 the same move quotes the same figure, which an offset counted from 2028 would not.
    const later = row(trayView(input(dateinherit, { pending: [{ kind: 'one-time-inflow', itemId: 'gift-estate', op: 'move', year: 2034 }], balancesYear: 2028 })), GIFT)!
    expect(later.notes).toEqual(giftMoved.notes)
    expect(Math.round(250_000 / nominalDeflator(2026, 6, 0) / 1000) * 1000, '[test setup] the wrong offset quotes another figure').not.toBe(worth)
  })

  it('a moved gift’s set sum rounds to a scale that fits it, and a move too small to change it says nothing of a set sum (the review’s round 1)', () => {
    const small = (amount: number) => withItems(dateinherit, [{ id: 'gift-estate', kind: 'gift', name: 'Aunt Jo’s estate', year: 2030, amountReal: amount }])
    const movedNotes = (amount: number, year: number) => row(trayView(input(small(amount), { pending: [{ kind: 'one-time-inflow', itemId: 'gift-estate', op: 'move', year }] })), GIFT)!.notes
    // $10,000 to 2034: the nearest $100, below the face amount (was "about $10,000", contradicting its own lean).
    const worth = Math.round(10_000 / nominalDeflator(2026, 8, 0) / 100) * 100
    expect(worth).toBeLessThan(10_000)
    expect(movedNotes(10_000, 2034)).toEqual([slots.trayOneTimeGiftMoved('$10,000', 2034, `$${worth.toLocaleString('en-US')}`)])
    // $1,000 to 2027: a set sum one year out is worth within $50 of its face, so only the first sentence shows.
    expect(movedNotes(1_000, 2027)).toEqual([slots.trayOneTimeGiftMoved('$1,000', 2027, undefined)])
    expect(slots.trayOneTimeGiftMoved('$1,000', 2027, undefined)).toBe('In 2027, B9 still counts $1,000 in today’s dollars.')
  })

  it('a kept move to the item’s own year is no change (R14, AE11): no line says it moves, and Apply names no move (the review’s round 1)', () => {
    const redated = withItems(homesale, [sale('sale-home', 'Selling the house', 2031)])
    const toOwn: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2031 }
    const r = row(trayView(input(redated, { pending: [toOwn], committed: [toOwn] })), SALE)!
    expect(r.notes, 'no moved note, no "likely low for a later sale"').toEqual([])
    const applied = trayApply({ draft: redated, balancesYear: BALANCES_YEAR, committed: [toOwn], pendingDiffers: false, current: true, readOnly: false })
    expect(JSON.stringify(applied)).not.toContain(slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2031 }]))
    // A real move still says both.
    const real: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 }
    expect(row(trayView(input(redated, { pending: [real] })), SALE)!.notes).not.toEqual([])
    expect(trayApply({ draft: redated, balancesYear: BALANCES_YEAR, committed: [real], pendingDiffers: false, current: true, readOnly: false })).toEqual({
      kind: 'open',
      words: slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2034 }]),
    })
  })

  it('the Edit drawer hides a one-time row, and its Save drops that row’s lever', () => {
    const v = trayView(input(homesale, { hidden: new Set([SALE]) }))
    expect(row(v, SALE)).toBeUndefined()
    expect(v.editSections.find((s) => s.title === copy.traySectionOneTime)!.items).toEqual([{ id: SALE, label: 'Selling the house' }])
    const lever: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }
    const mix: WhatIfLeverV6 = { kind: 'mix', stockPct: 50, bondPct: 50, cashPct: 0 }
    expect(withoutHidden([lever, mix], new Set([SALE]))).toEqual([mix])
  })

  it('beside Apply (R7): a leave-out names the item Apply would delete; a move names the year Apply writes; beside the working-year note, both show', () => {
    const open = (draft: ScenarioDraft, committed: readonly WhatIfLeverV6[]) =>
      trayApply({ draft, balancesYear: BALANCES_YEAR, committed, pendingDiffers: false, current: true, readOnly: false })
    expect(open(homesale, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }])).toEqual({ kind: 'open', words: slots.trayOneTimeApplyDeletes(['Selling the house']) })
    expect(slots.trayOneTimeApplyDeletes(['Selling the house'])).toBe('Applying deletes “Selling the house” from your plan, with everything you entered for it.')
    expect(slots.trayOneTimeApplyDeletes(['A', 'B', 'C'])).toBe('Applying deletes “A”, “B” and “C” from your plan, with everything you entered for them.')
    expect(open(homesale, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 }])).toEqual({ kind: 'open', words: slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2034 }]) })
    expect(slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2034 }])).toBe('Applying moves “Selling the house” to 2034 in your plan.')
    expect(slots.trayOneTimeApplyMoves([{ name: 'A', year: 2031 }, { name: 'B', year: 2032 }, { name: 'C', year: 2033 }])).toBe('Applying moves “A” to 2031, “B” to 2032 and “C” to 2033 in your plan.')
    // A sale with its housing costs and the loan it pays off: Apply says what else it writes.
    const costed: ScenarioDraft = {
      ...homesale,
      purchases: [{ id: 'h', name: 'Costs of this home', year: 2026, amount: 24_000, everyYears: 1, throughYear: 2030, saleId: 'sale-home', saleSide: 'before' }],
      loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: 2030 }],
    }
    expect(open(costed, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }])).toEqual({
      kind: 'open',
      words: 'Applying deletes “Selling the house” from your plan. This home’s costs stay in your plan, as a purchase with no last year. “Mortgage” goes back to its own payments, with no early payoff.',
    })
    expect(open(costed, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 }])).toEqual({
      kind: 'open',
      words: `${slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2034 }])} ${slots.homeSaleLoansMoved(['Mortgage'], 2034)}`,
    })
    // What was entered apart from the sale stays, so “everything” is never said of it, and the words ride on after the press (find 23).
    const apart: ScenarioDraft = { ...homesale, purchases: [{ id: 'price', name: 'Next home', year: 2030, amount: 200_000 }] }
    expect(open(apart, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }])).toEqual({
      kind: 'open',
      words: `Applying deletes “Selling the house” from your plan. ${copy.homeSaleOthersStay}`,
    })
    expect(open(apart, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 }])).toEqual({
      kind: 'open',
      words: `${slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2034 }])} ${copy.homeSaleOthersStay}`,
    })
    expect(applyState(apart, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }], BALANCES_YEAR, true)).toMatchObject({ saleNote: copy.homeSaleOthersStay })
    expect(applyState(homesale, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }], BALANCES_YEAR, true)).not.toHaveProperty('saleNote')
    // The same what-if gives the loan a year of its own: nothing says it moves with the sale.
    expect(open(costed, [{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'move', year: 2034 }, { kind: 'loan', loanId: costed.loans![0]!.id, payoffYear: 2029 }])).toEqual({
      kind: 'open',
      words: slots.trayOneTimeApplyMoves([{ name: 'Selling the house', year: 2034 }]),
    })
    expect(pairedColumnsFor([{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }], costed)).toContain('spending')
    expect(pairedColumnsFor([{ kind: 'one-time-inflow', itemId: 'sale-home', op: 'leave-out' }], homesale)).not.toContain('spending')
    // A confirmed working-year cost with a left-over credit, and a gift on it: a spending change and a leave-out.
    const saved = withItems(DEV_SEEDS.datesaved, [gift('g', 'Aunt Jo’s estate', 2030)])
    const spending: WhatIfLeverV6 =
      saved.budget !== undefined
        ? (() => {
            const line = saved.budget.find((x) => x.id !== undefined)!
            return { kind: 'spending', op: 'replace', line: { ...line, id: line.id!, annualAmountReal: line.annualAmountReal - 6_000 } }
          })()
        : { kind: 'spending', op: 'total', annualSpendingReal: (saved.annualSpendingReal ?? 0) - 6_000 }
    expect(open(saved, [spending, { kind: 'one-time-inflow', itemId: 'g', op: 'leave-out' }])).toEqual({
      kind: 'open',
      words: `${copy.workbenchRailApplyLeftOver} ${slots.trayOneTimeApplyDeletes(['Aunt Jo’s estate'])}`,
    })
  })
})

describe('the spending style row (map gap 9, the reacting-spending plan’s U6; R18, KTD14)', () => {
  const styleRow = (v: ReturnType<typeof trayView>) => row(v, 'spending-style')!
  const choicesOf = (r: TrayRowView) => (r.control.kind === 'style' ? r.control.choices : [])
  const styled = DEV_SEEDS.budgetguardrails
  const plain = DEV_SEEDS.budget

  it('sits in Strategies after the allocation row, compares the plan’s own style by the drawer’s names, and is in the Edit drawer’s list', () => {
    const v = trayView(input(styled))
    const ids = v.right.find((s) => s.id === 'strategies')!.rows.map((r) => r.id)
    expect(ids.indexOf('spending-style'), 'right after the allocation row').toBe(ids.indexOf('mix') + 1)
    expect(styleRow(v)).toMatchObject({ label: copy.trayStyleTitle, compared: copy.spendStyleGuardrails, changed: false, notes: [] })
    expect(styleRow(trayView(input(plain))).compared).toBe(copy.spendStyleNone)
    expect(styleRow(trayView(input(DEV_SEEDS.floorceiling))).compared).toBe(copy.spendStyleFloorCeiling)
    expect(v.editSections.find((s) => s.title === copy.traySectionStrategies)!.items).toContainEqual({ id: 'spending-style', label: copy.trayStyleTitle })
  })

  it('a rule the plan doesn’t hold is that rule at its defaults; the plan’s own style is no lever; keeps pace on a plan with a rule is the none choice', () => {
    expect(styleCommit(plain.spendingStyle, 'guardrails')).toEqual({ kind: 'spending-style', choice: { kind: 'rule', rule: guardrailsAtDefaults() } })
    expect(styleCommit(plain.spendingStyle, 'floor-and-ceiling')).toEqual({ kind: 'spending-style', choice: { kind: 'rule', rule: floorCeilingAtDefaults() } })
    expect(styleCommit(plain.spendingStyle, 'none'), 'keeps pace on a plan that keeps pace: the plan again').toBeNull()
    // A plan holding Guardrails at settings of its own: picking Guardrails is the plan again, so the what-if runs the plan's
    // own settings, never the defaults.
    const own = { ...guardrailsAtDefaults(), cutSize: 0.05 }
    expect(styleCommit(own, 'guardrails')).toBeNull()
    expect(styleCommit(own, 'none')).toEqual({ kind: 'spending-style', choice: { kind: 'none' } })
    expect(styleCommit(own, 'floor-and-ceiling')).toEqual({ kind: 'spending-style', choice: { kind: 'rule', rule: floorCeilingAtDefaults() } })
  })

  it('each rule’s second line says which settings picking it runs: the plan’s own, the usual ones, or a kept what-if’s own', () => {
    const own = { ...guardrailsAtDefaults(), cutSize: 0.05 }
    const plan = { ...plain, spendingStyle: own }
    expect(choicesOf(styleRow(trayView(input(plan))))).toEqual([
      { value: 'none', label: copy.spendStyleNone },
      { value: 'guardrails', label: copy.spendStyleGuardrails, detail: copy.trayStylePlanSettings },
      { value: 'floor-and-ceiling', label: copy.spendStyleFloorCeiling, detail: copy.trayStyleUsualSettings },
    ])
    // A kept what-if holding Floor and Ceiling at its own shares says so under that choice.
    const kept: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'rule', rule: { ...floorCeilingAtDefaults(), upperShare: 0.3 } } }
    const v = trayView(input(plan, { pending: [kept] }))
    expect(choicesOf(styleRow(v))[2]).toEqual({ value: 'floor-and-ceiling', label: copy.spendStyleFloorCeiling, detail: copy.trayStyleOwnSettings })
    expect(styleRow(v)).toMatchObject({ changed: true, control: { value: 'floor-and-ceiling' } })
  })

  it('a held lever is the row’s changed value: a rule, or keeps pace over a plan’s rule', () => {
    const rule = styleCommit(plain.spendingStyle, 'guardrails')!
    expect(styleRow(trayView(input(plain, { pending: [rule] })))).toMatchObject({ changed: true, compared: copy.spendStyleNone, control: { kind: 'style', value: 'guardrails' } })
    const none = styleCommit(styled.spendingStyle, 'none')!
    expect(styleRow(trayView(input(styled, { pending: [none] })))).toMatchObject({ changed: true, compared: copy.spendStyleGuardrails, control: { kind: 'style', value: 'none' } })
  })

  it('KTD14: a plan with no budget and no hold figure offers no rule, and the notes line says where the figure is asked; one with it, or with a budget, offers both', () => {
    expect(retired.budget === undefined && retired.holdFigureReal === undefined, 'the premise: no budget, no hold figure').toBe(true)
    const bare = styleRow(trayView(input(retired)))
    expect(choicesOf(bare).map((c) => c.value)).toEqual(['none'])
    expect(bare.notes).toEqual([copy.trayStyleNeedsHold])
    for (const d of [DEV_SEEDS.floorceiling, plain, { ...retired, holdFigureReal: 0 }]) {
      const r = styleRow(trayView(input(d)))
      expect(choicesOf(r).map((c) => c.value)).toEqual(['none', 'guardrails', 'floor-and-ceiling'])
      expect(r.notes).toEqual([])
    }
    // A kept what-if holding a rule on such a plan still shows what it holds, with its way back.
    const kept = styleCommit(undefined, 'guardrails')!
    const r = styleRow(trayView(input(retired, { pending: [kept] })))
    expect(choicesOf(r).map((c) => c.value)).toEqual(['none', 'guardrails'])
    expect(r.notes).toEqual([copy.trayStyleNeedsHold])
    // …and Apply stays shut on it with its own reason, run or not: applying it would save a style that builds no rule.
    for (const pendingDiffers of [false, true]) {
      expect(trayApply({ draft: retired, balancesYear: BALANCES_YEAR, committed: [kept], pendingDiffers, current: !pendingDiffers, readOnly: false })).toEqual({ kind: 'shut', words: copy.workbenchRailApplyWithheldStyle })
    }
    expect(trayApply({ draft: { ...retired, holdFigureReal: 0 }, balancesYear: BALANCES_YEAR, committed: [kept], pendingDiffers: false, current: true, readOnly: false })).toEqual({ kind: 'open' })
  })

  it('S21: still working, a style picked here is read by the what-if’s own ring, so the row says nothing of it, with a style or without, as all retired', () => {
    expect(dip.spendingStyle, 'the premise: dip holds no style').toBeUndefined()
    for (const d of [DEV_SEEDS.dateguardrails, dip, styled]) {
      const notes = styleRow(trayView(input(d))).notes
      expect(notes, d === dip ? 'dip' : d === styled ? 'styled' : 'dateguardrails').toEqual([])
    }
  })

  it('the hold note says where the figure is asked and that both can then be tried here, on either route: a style picked here is read on either', () => {
    const working = { ...DEV_SEEDS.date, budget: undefined, holdFigureReal: undefined, spendingStyle: undefined }
    expect(isDateRoute(working), 'the premise: still working').toBe(true)
    const row = styleRow(trayView(input(working)))
    expect(choicesOf(row).map((c) => c.value), 'no budget, no hold figure: no rule offered').toEqual(['none'])
    expect(row.notes, 'one note').toEqual([copy.trayStyleNeedsHold])
    for (const line of row.notes) {
      expect(line).not.toContain('no what-if is read')
      expect(line).not.toContain('read only on your plan')
    }
    // A kept what-if holding a rule on that plan: the same one note.
    const kept = styleCommit(undefined, 'guardrails')!
    expect(styleRow(trayView(input(working, { pending: [kept] }))).notes).toEqual([copy.trayStyleNeedsHold])
    // All retired, the same.
    expect(styleRow(trayView(input(retired))).notes).toEqual([copy.trayStyleNeedsHold])
    expect(copy.trayStyleNeedsHold).toMatch(/^To try Guardrails or Floor and Ceiling here, B9 needs to know how much of your spending can’t be cut\. .* B9 keeps your figure\.$/)
  })

  it('hiding the row drops its lever (the Edit drawer’s Save)', () => {
    const rule = styleCommit(plain.spendingStyle, 'guardrails')!
    expect(withoutHidden([rule], new Set(['spending-style']))).toEqual([])
    expect(row(trayView(input(plain, { hidden: new Set(['spending-style']) })), 'spending-style')).toBeUndefined()
  })

  it('Apply replaces the plan’s style with the lever’s, and never touches the hold figure', () => {
    const fc = applyBundle(DEV_SEEDS.floorceiling, [styleCommit(DEV_SEEDS.floorceiling.spendingStyle, 'guardrails')!], BALANCES_YEAR)
    expect(fc.ok && fc.draft.spendingStyle).toEqual(guardrailsAtDefaults())
    expect(fc.ok && fc.draft.holdFigureReal).toBe(DEV_SEEDS.floorceiling.holdFigureReal)
    const none = applyBundle(styled, [styleCommit(styled.spendingStyle, 'none')!], BALANCES_YEAR)
    expect(none.ok && 'spendingStyle' in none.draft).toBe(false)
  })
})

describe('Recommended beside Apply, where it reads lower than your plan with the household’s spending style', () => {
  /** The side that shows Recommended, its run landed: the counts of one of the recorded answers, as that run's own. */
  const landed = (answer: ModelAnswer, updating = false): WhatIfSlotView => {
    if (answer.kind !== 'headline') throw new Error('[test setup] an all-retired answer')
    const reading = { kind: 'headline', headline: answer.result.headline } as const
    const loading = { kind: 'loading' } as const
    return { kind: 'shown', many: { kind: 'ready', value: { plan: reading, whatIf: reading, extras: headlineExtras(answer.result) }, answerKey: 'k1', updating }, steady: loading, rough: loading, planHealth: loading }
  }
  // Each recorded answer's count with its style: better than 9 of 10, 9 of 10, 4 of 10.
  const top = STYLED_RETIRED.higherToTop.answer
  const nine = STYLED_RETIRED.higher.answer
  const four = STYLED_RETIRED.higherHalfRanOut.answer

  it('gives both printed counts, the pick’s first', () => {
    expect(pickReadsLower(nine, landed(four))).toBe('With your Guardrails, this strategy has lower odds than your plan: 4 of 10 futures against 9 of 10. B9 ranked it without Guardrails.')
    expect(pickReadsLower(top, landed(nine))).toBe('With your Guardrails, this strategy has lower odds than your plan: 9 of 10 futures against better than 9 of 10. B9 ranked it without Guardrails.')
    expect(pickReadsLower(STYLED_RETIRED.higherFloorCeiling.answer, landed(nine))).toBe(
      'With your Floor and Ceiling, this strategy has lower odds than your plan: 9 of 10 futures against better than 9 of 10. B9 ranked it without Floor and Ceiling.',
    )
  })

  it('says nothing on equal or higher printed counts, before the pick’s run has landed on this answer, or where a style was not read', () => {
    expect(pickReadsLower(nine, landed(nine)), 'equal').toBeUndefined()
    expect(pickReadsLower(four, landed(nine)), 'higher').toBeUndefined()
    expect(pickReadsLower(nine, null), 'no run').toBeUndefined()
    expect(pickReadsLower(nine, landed(four, true)), 'an older answer’s run').toBeUndefined()
    expect(pickReadsLower(nine, landed(STYLED_ENTERED.failed.answer)), 'the pick’s style not read').toBeUndefined()
    expect(pickReadsLower(STYLED_ENTERED.failed.answer, landed(four)), 'your plan’s style not read').toBeUndefined()
    expect(pickReadsLower(UNSTYLED.retired, landed(UNSTYLED.retired)), 'no style').toBeUndefined()
    expect(pickReadsLower(STYLED_WORKING.sooner.answer, landed(four)), 'still working, beside an all-retired run').toBeUndefined()
  })

  it('still working: both counts are read at the headline’s own stop year, or nothing is said', () => {
    const { answer } = STYLED_WORKING.sooner
    const plan = headlineReadingFor(answer)
    if (plan?.kind !== 'working' || plan.ruled.kind !== 'offset') throw new Error('[test setup] a styled working answer')
    const { ruled, facts, stop } = plan
    /** The pick's own run at `offsetYears`, lasting in 4 of 10 futures with the style. */
    const landedAt = (offsetYears: number): WhatIfSlotView => {
      const loading = { kind: 'loading' } as const
      const reading = { ...ruled, reading: { offsetYears, survivalFraction: 0.45, quantizedLowerBound: 0.44, clears: false } }
      return { kind: 'shown', many: { kind: 'ready', value: { plan: plan.entered, whatIf: plan.entered, ruled: { kind: 'read', reading, facts } }, answerKey: 'k1', updating: false }, steady: loading, rough: loading, planHealth: loading }
    }
    expect(pickReadsLower(answer, landedAt(stop.offsetYears))).toBe('With your Guardrails, this strategy has lower odds than your plan: 4 of 10 futures against 9 of 10. B9 ranked it without Guardrails.')
    expect(pickReadsLower(answer, landedAt(stop.offsetYears + 1)), 'another stop year').toBeUndefined()
  })

  it('stands first beside an open Apply, and never beside a shut or a hidden one', () => {
    const LOWER = 'With your Guardrails, this strategy has lower odds than your plan: 7 of 10 futures against 8 of 10. B9 ranked it without Guardrails.'
    const ask = { draft: DEV_SEEDS.budgetguardrails, balancesYear: BALANCES_YEAR, committed: [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }] as readonly WhatIfLeverV6[], pendingDiffers: false, readsLower: LOWER }
    expect(trayApply({ ...ask, current: true, readOnly: false })).toEqual({ kind: 'open', words: LOWER })
    expect(trayApply({ ...ask, dateNote: 'The date.', current: true, readOnly: false }), 'the year work stops is said first').toEqual({ kind: 'open', words: `The date. ${LOWER}` })
    expect(trayApply({ ...ask, current: false, readOnly: false })).toEqual({ kind: 'shut', words: copy.workbenchRailApplyWaiting })
    expect(trayApply({ ...ask, current: true, readOnly: true })).toEqual({ kind: 'hidden', words: copy.workbenchRailApplyReadOnly })
  })
})

describe('U9: the Roth row’s line years beside a stop row that names the year your plan’s rings read', () => {
  const plan: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 8 }
  const d: ScenarioDraft = { ...DEV_SEEDS.dip, filing: 'mfj', rothConversion: plan }
  const rows = [{ t: 9, lineFill: { kind: 'marketplace-limit', target: 100_000 }, conversion: 5_000 }] as unknown as LedgerLoopRow[]
  const committedRows = { plan, rows, startCalendarYear: d.startCalendarYear }
  const rothOf = (over: Partial<TrayInput>) => trayView(input(d, { committedRows, ...over })).right.flatMap((s) => s.rows).find((r) => r.id === 'roth')!

  it('says which year they are read with where the table stops elsewhere; says nothing where it stops in the stop row’s own year', () => {
    const at = d.startCalendarYear + 9
    expect(rothOf({ committedStop: { at: { year: at }, stop: { kind: 'without', rule: 'Guardrails' } } }).notes[0]).toBe(
      `These conversion years assume you stop working in ${at}, the date without your Guardrails.`,
    )
    expect(rothOf({ committedStop: { at: { year: at }, stop: { kind: 'only-with', rule: 'Guardrails' } } }).notes[0]).toBe(
      `Without your Guardrails, B9 found no date through ${at}. So these conversion years assume you stop working in ${at}, the last year B9 tries.`,
    )
    expect(rothOf({}).notes.join(' ')).not.toContain('These conversion years')
    // A plan whose rows name no year of its line: no years to read, so nothing to say of them.
    expect(rothOf({ committedRows: { ...committedRows, rows: [] }, committedStop: { at: { year: at }, stop: { kind: 'without', rule: 'Guardrails' } } }).notes.join(' ')).not.toContain('These conversion years')
  })
})

describe('a stop year for each of two people who both work (schema version 24)', () => {
  const draft = DEV_SEEDS.dip
  const Y = draft.startCalendarYear
  const offer = { min: Y, max: Y + 10, planYear: Y + 5, planLater: undefined }
  const both = stopsFormFrom(Y + 5, undefined)
  const tray = (d: ScenarioDraft, pending: readonly WhatIfLeverV6[]) =>
    trayView({ draft: d, balancesYear: BALANCES_YEAR, offers: railOffers(d, { year: Y + 5 }), pending, committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: planClockAnchor(d.startCalendarYear, d.startCalendarYear) })
  const stopRow = (d: ScenarioDraft, pending: readonly WhatIfLeverV6[]) => tray(d, pending).left.flatMap((s) => s.rows).find((r) => r.id === 'stop-year')!

  it('your plan’s own years are no lever; both moved alike are the first stop alone', () => {
    expect(stopsCommit(offer, both)).toEqual({ kind: 'levers', stop: null, later: null })
    expect(stopsCommit(offer, { years: [Y + 7, Y + 7] })).toEqual({ kind: 'levers', stop: { kind: 'stop-year', calendarYear: Y + 7 }, later: null })
  })

  it('one of them later waits for the job, then its pay, then its cover, and only then is a lever', () => {
    const later = stopsMove(offer, both, 1, Y + 8)
    expect(stopsCommit(offer, later)).toEqual({ kind: 'wait', words: copy.laterStopJobNeeded, on: 'job' })
    expect(stopsCommit(offer, { ...later, job: 'smaller' })).toEqual({ kind: 'wait', words: copy.laterStopPayNeeded, on: 'pay' })
    expect(stopsCommit(offer, { ...later, job: 'smaller', pay: 20_000 })).toEqual({ kind: 'wait', words: copy.trayStopsCoversNeeded, on: 'covers' })
    expect(stopsCommit(offer, { ...later, job: 'smaller', pay: 20_000, covers: false })).toEqual({
      kind: 'levers',
      stop: null,
      later: { kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex: 1, years: 3, payReal: 20_000, coversBoth: false } } },
    })
  })

  it('when the two cross, one person’s job and cover never pass to the other', () => {
    const planLater = { personIndex: 1, years: 2, payReal: 20_000, payPeriod: 'month', coversBoth: true } as const
    const plan = { ...offer, planLater }
    const form = stopsFormFrom(Y + 5, planLater)
    expect(form.years).toEqual([Y + 5, Y + 7])
    expect(stopsCommit(plan, form), 'your plan’s own later stop is no lever').toEqual({ kind: 'levers', stop: null, later: null })
    const crossed = stopsMove(plan, form, 0, Y + 9)
    expect(crossed).toEqual({ years: [Y + 9, Y + 7], who: 0 })
    expect(stopsMove(plan, crossed, 0, Y + 5), 'back again reads your plan’s').toEqual(form)
    expect(stopsCommit(plan, stopsMove(plan, form, 1, Y + 5))).toEqual({ kind: 'levers', stop: null, later: { kind: 'later-stop', choice: { kind: 'together' } } })
    // The first stop a year later with the second year kept: both levers, and how the pay is shown rides along.
    expect(stopsCommit(plan, stopsMove(plan, form, 0, Y + 6))).toEqual({
      kind: 'levers',
      stop: { kind: 'stop-year', calendarYear: Y + 6 },
      later: { kind: 'later-stop', choice: { kind: 'later', laterStop: { ...planLater, years: 1 } } },
    })
  })

  it('when Retirement expenses start: its own lever, never a wait, and it stays when the two cross', () => {
    const planLater = { personIndex: 1, years: 2, coversBoth: true } as const
    const plan = { ...offer, planLater }
    const form = stopsFormFrom(Y + 5, planLater)
    const first = { ...form, spending: 'first-stop' as const }
    expect(stopsCommit(plan, first)).toEqual({ kind: 'levers', stop: null, later: { kind: 'later-stop', choice: { kind: 'later', laterStop: { ...planLater, spendingStarts: 'first-stop' } } } })
    expect(stopsMove(plan, first, 0, Y + 9)).toEqual({ years: [Y + 9, Y + 7], who: 0, spending: 'first-stop' })
    expect(stopsMove(plan, stopsMove(plan, first, 0, Y + 9), 0, Y + 5)).toEqual(first)
    const answered = { ...offer, planLater: { ...planLater, spendingStarts: 'first-stop' as const } }
    expect(stopsCommit(answered, stopsFormFrom(Y + 5, answered.planLater)), 'your plan’s own answer is no lever').toEqual({ kind: 'levers', stop: null, later: null })
    const together = stopsFormFrom(Y + 5, undefined)
    expect(stopsCommit(answered, stopsMove(answered, together, 1, Y + 7)), 'back from “the same year” keeps your plan’s answer').toEqual({ kind: 'levers', stop: null, later: null })
  })

  it('a first stop outside the window, or a gap past 20 years, is refused in words, never clamped', () => {
    expect(stopsCommit(offer, { years: [Y + 12, Y + 12] })).toMatchObject({ kind: 'wait', words: slots.trayStopsWindow(Y, Y + 10) })
    expect(stopsCommit(offer, { years: [Y, Y + 21], who: 1, job: 'same', covers: true })).toMatchObject({ kind: 'wait', words: slots.trayStopsGap(20), on: 1 })
  })

  it('the row reads the held levers, its sentence reads the copy, and hiding it drops both levers', () => {
    const later: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex: 1, years: 3, coversBoth: true } } }
    const pending: readonly WhatIfLeverV6[] = [{ kind: 'stop-year', calendarYear: Y + 6 }, later]
    const row = stopRow(draft, pending)
    expect(row.control).toMatchObject({ kind: 'stops', value: { years: [Y + 6, Y + 9], job: 'same', covers: true } })
    expect(row.notes[0]).toBe(slots.workbenchRailStopFirst(Y + 6))
    expect(withoutHidden(pending, new Set(['stop-year']))).toEqual([])
    // Kept in a year the plan has since moved past: refused, and the later stop still held still shows.
    expect(stopRow(draft, [{ kind: 'stop-year', calendarYear: Y - 1 }, later]).control).toMatchObject({ value: { job: 'same', covers: true } })
  })

  describe('where the stops are entered (the typed ages’ T17)', () => {
    const typed = DEV_SEEDS.stopscouple // Alex in May, five years out; Sam on a smaller job until the January three years later
    const T = typed.startCalendarYear
    const noDate = (words: string) => expect(words).not.toMatch(/your date|works out|never changes/)

    it('the row names each one’s month, a year picked there keeps it, and it says Apply writes the year', () => {
      expect(stopRow(typed, []).notes).toEqual([`Alex stops in May ${T + 5}, at 63. Sam stops in January ${T + 8}, at 66.`, copy.trayStopNoteEntered])
      const row = stopRow(typed, [{ kind: 'stop-year', calendarYear: T + 7 }])
      expect(row.notes[0]).toBe(`Alex stops in May ${T + 7}, at 65. Sam stops in January ${T + 10}, at 68.`)
      expect(row.control).toMatchObject({ value: { years: [T + 7, T + 10] } })
      row.notes.forEach(noDate)
    })

    it('one worker’s row says the same of one stop', () => {
      const one = DEV_SEEDS.stopsone
      const view = trayView({ draft: one, balancesYear: BALANCES_YEAR, offers: railOffers(one, { year: one.startCalendarYear + 1 }), pending: [{ kind: 'stop-year', calendarYear: one.startCalendarYear + 4 }], committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: planClockAnchor(one.startCalendarYear, one.startCalendarYear) })
      const row = view.left.flatMap((s) => s.rows).find((r) => r.id === 'stop-year')!
      expect(row.notes[0]).toContain(`stops in July ${one.startCalendarYear + 4}`)
      expect(row.notes[1]).toBe(copy.trayStopNoteEntered)
    })

    it('two stops in one year over a saved later job: the row opens in one year, and two years again take the saved answers up', () => {
      const same = { ...typed, people: [typed.people[0], { ...typed.people[1]!, plannedStop: { year: T + 5, month: 1 } }] } as ScenarioDraft
      const control = stopRow(same, []).control
      if (control.kind !== 'stops') throw new Error('the two stops’ row')
      expect(control.value).toEqual({ years: [T + 5, T + 5] })
      expect(stopsMove(control.offer, control.value, 1, T + 7)).toEqual({ years: [T + 5, T + 7], who: 1, job: 'smaller', pay: 20_000, covers: true, spending: 'first-stop' })
    })
  })

  it('with one of them working the single stop row stays', () => {
    const one: ScenarioDraft = { ...draft, people: draft.people.map((p, i) => (i === 1 ? { ...p, workStatus: 'retired' as const } : p)) as unknown as ScenarioDraft['people'] }
    expect(stopRow(one, []).control.kind).toBe('stop')
  })
})

describe('an income and an account a what-if adds (schema version 24)', () => {
  const draft = DEV_SEEDS.dip
  const levers: readonly WhatIfLeverV6[] = [
    { kind: 'new-income', stream: { id: 'income-new', name: 'Harbor pension', ownerIndex: 0, type: 'pension', annualRealToday: 12_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0 } },
    { kind: 'new-account', account: { id: 'acct-new', name: 'New Roth', ownerIndex: 0, kind: 'roth-ira', valueToday: 0, annualContribution: 1_000, manualBlend: { kind: 'simple', choice: 'stocks' } } },
  ]
  const view = (d: ScenarioDraft, pending: readonly WhatIfLeverV6[]) =>
    trayView({ draft: d, balancesYear: BALANCES_YEAR, offers: railOffers(d, undefined), pending, committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: planClockAnchor(d.startCalendarYear, d.startCalendarYear) })

  it('each is a row of its own section, marked as added; with none, there is no Income section', () => {
    const left = view(draft, levers).left
    expect(left.find((s) => s.id === 'income')?.rows).toMatchObject([{ id: 'new-income:income-new', label: 'Harbor pension', added: copy.workbenchRailLineNew }])
    expect(left.find((s) => s.id === 'savings')?.rows.at(-1)).toMatchObject({ id: 'new-account:acct-new', label: 'New Roth', added: copy.workbenchRailLineNew })
    expect(view(draft, []).left.some((s) => s.id === 'income')).toBe(false)
  })

  it('the first added income says once what the plan does with income no one spends; unanswered says what "spent" says', () => {
    const two = [levers[0]!, { kind: 'new-income', stream: { ...(levers[0] as Extract<WhatIfLeverV6, { kind: 'new-income' }>).stream, id: 'income-two' } }] as readonly WhatIfLeverV6[]
    const notes = (d: ScenarioDraft) => view(d, two).left.find((s) => s.id === 'income')!.rows.map((r) => r.notes)
    expect(notes(draft)).toEqual([[copy.trayIncomeLeftSpent], []])
    expect(notes({ ...draft, retiredIncomeLeft: 'spent' })).toEqual([[copy.trayIncomeLeftSpent], []])
    expect(notes({ ...draft, retiredIncomeLeft: 'saved' })).toEqual([[copy.trayIncomeLeftSaved], []])
  })

  it('an added income says when it starts, and when it ends where it does', () => {
    const pays = (startAge: number, endAge?: number) =>
      addedIncomeWords(draft, { id: 'income-new', name: 'Consulting', ownerIndex: 0, type: 'other', annualRealToday: 30_000, startAge, ...(endAge !== undefined ? { endAge } : {}), colaMode: 'real-flat', survivorPct: 0 })
    expect(pays(62)).toBe('$30,000 a year, from age 62')
    expect(pays(62, 65)).toBe('$30,000 a year, from age 62\u00a0through\u00a065')
    expect(pays(62, 62)).toBe('$30,000 a year, at age 62 only')
    // Alex is 57: an income that began before then is already paying.
    expect(pays(57)).toBe('$30,000 a year')
    expect(pays(57, 65)).toBe('$30,000 a year, through age 65')
    expect(pays(50, 55), 'over before today: the run pays none of it').toBe('Ended at 55')
    expect(pays(50, 56), 'over last year, when Alex may still be 56').toBe(`Through age 56: B9 counts none from ${draft.startCalendarYear}`)
  })

  it('a new account is offered only while someone works', () => {
    expect(view(draft, []).canAddAccount).toBe(true)
    expect(view(DEV_SEEDS.retired, []).canAddAccount).toBe(false)
  })
})

describe('the plan’s loans, and one a what-if adds (schema version 27)', () => {
  const draft = DEV_SEEDS.mortgage
  const LOAN = draft.loans![0]!
  const view = (d: ScenarioDraft, pending: readonly WhatIfLeverV6[]) =>
    trayView({ draft: d, balancesYear: BALANCES_YEAR, offers: railOffers(d, undefined), pending, committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: planClockAnchor(d.startCalendarYear, d.startCalendarYear) })
  const loans = (d: ScenarioDraft, pending: readonly WhatIfLeverV6[]) => view(d, pending).left.find((s) => s.id === 'loans')

  it('the boxes: the plan’s own figures and blanks are no lever; each refusal names its box and its limit', () => {
    expect(loanCommit(LOAN, {}, 2026, 2026)).toEqual({ kind: 'lever', lever: null })
    expect(loanCommit(LOAN, { monthlyPayment: 1_798.65 }, 2026, 2026)).toEqual({ kind: 'lever', lever: null })
    expect(loanCommit(LOAN, { monthlyPayment: 2_300 }, 2026, 2026)).toEqual({ kind: 'lever', lever: { kind: 'loan', loanId: LOAN.id, monthlyPayment: 2_300 } })
    expect(loanCommit(LOAN, { monthlyPayment: 2_300, payoffYear: 2036 }, 2026, 2026)).toEqual({ kind: 'lever', lever: { kind: 'loan', loanId: LOAN.id, monthlyPayment: 2_300, payoffYear: 2036 } })
    expect(loanCommit(LOAN, { monthlyPayment: 1_798 }, 2026, 2026)).toEqual({ kind: 'wait', on: 'payment', words: slots.trayLoanPaymentLow('1,798.65') })
    expect(loanCommit(LOAN, { payoffYear: 2056 }, 2026, 2026)).toEqual({ kind: 'wait', on: 'year', words: slots.trayLoanYearLate(2055) })
    expect(loanCommit(LOAN, { monthlyPayment: 2_300, payoffYear: 2050 }, 2026, 2026)).toEqual({ kind: 'wait', on: 'year', words: slots.trayLoanYearPaid('2,300', 2043) })
    expect(loanCommit(LOAN, { payoffYear: 2027 }, 2028, 2026), 'a year already over').toEqual({ kind: 'wait', on: 'year', words: slots.errLoanPayoffPast(2028) })
    expect(loanCommit({ ...LOAN, payoffYear: 2027 }, { payoffYear: 2028 }, 2028, 2026), 'a loan already over').toEqual({ kind: 'wait', on: 'year', words: slots.trayLoanYearEnded(2027) })
    expect(loanCommit(LOAN, { monthlyPayment: 2_300 }, 2027, 2027), 'a balance from before the plan’s first year').toEqual({ kind: 'wait', on: 'payment', words: slots.trayLoanOldBalance(2027) })
    const lastYear = { ...LOAN, balance: 6_000, monthlyPayment: 700 }
    expect(loanCommit(lastYear, { payoffYear: 2027 }, 2026, 2026), 'a loan that ends this year has no earlier year').toEqual({ kind: 'wait', on: 'year', words: slots.trayLoanYearEnded(2026) })
    expect(loanCommit(lastYear, { monthlyPayment: 800 }, 2027, 2027)).toEqual({ kind: 'wait', on: 'payment', words: slots.trayLoanYearEnded(2026) })
  })

  it('a changed loan says what the change does; the plan’s own early year, when it goes, is named', () => {
    const notes = (d: ScenarioDraft, over: { monthlyPayment?: number; payoffYear?: number }) => loans(d, [{ kind: 'loan', loanId: LOAN.id, ...over }])!.rows[0]!.notes
    expect(notes(draft, { monthlyPayment: 2_300 })).toEqual(['At $2,300 a month from January 2026, you pay it off in August 2043.'])
    expect(notes(draft, { payoffYear: 2036 })).toEqual([slots.loanLumpReadBack(2036, '251,057')])
    expect(notes(draft, { monthlyPayment: 2_300, payoffYear: 2036 }), 'one end, never two').toEqual([slots.loanLumpReadBack(2036, '168,897')])
    const readInMay: ScenarioDraft = { ...draft, loans: [{ ...LOAN, balanceMonth: 5 }] }
    expect(notes(readInMay, { monthlyPayment: 2_300 }).at(-1), 'the first year is charged whole').toBe(slots.trayLoanCharged(2026))
    expect(notes(readInMay, { payoffYear: 2036 })).toHaveLength(1)
    const lastYears: ScenarioDraft = { ...draft, startCalendarYear: 2027, loans: [{ ...LOAN, balanceMonth: 3 }] }
    expect(notes(lastYears, { monthlyPayment: 2_300 }), 'a balance from before the plan’s first year is refused').toEqual([])
    const early: ScenarioDraft = { ...draft, loans: [{ ...LOAN, payoffYear: 2050 }] }
    expect(notes(early, { monthlyPayment: 2_300 })).toEqual([slots.trayLoanEnds('2,300', 'January 2026', 'August 2043'), slots.trayLoanYearDropped(2050)])
    // A home sale this what-if moves takes the early year along, so the year dropped is not the one in the plan: none is named.
    const sale = { id: 'sale-1', kind: 'homeSale', name: 'Selling the house', year: 2040, amountReal: 400_000, soldForReal: 900_000, paidDollars: 250_000, mainHome: true } as const
    const sold: ScenarioDraft = { ...draft, loans: [{ ...LOAN, payoffYear: 2040 }], oneTimeInflows: [sale] }
    const both = loans(sold, [{ kind: 'one-time-inflow', itemId: 'sale-1', op: 'move', year: 2048 }, { kind: 'loan', loanId: LOAN.id, monthlyPayment: 2_300 }])!.rows[0]!.notes
    expect(both).toEqual([slots.trayLoanEnds('2,300', 'January 2026', 'August 2043')])
  })

  it('the section is there for a plan with a loan; the balance-still-owed line joins once a what-if touches one', () => {
    expect(loans(draft, [])!.notes).toEqual([])
    expect(loans(draft, [{ kind: 'loan', loanId: LOAN.id, payoffYear: 2036 }])!.notes).toEqual([copy.trayLoanOwed])
    expect(loans(DEV_SEEDS.retired, [])).toBeUndefined()
  })

  it('an added loan is a marked row with its payment and its end; a changed loan gone from the plan keeps a row to take it off', () => {
    const boat = { ...LOAN, id: 'loan-new', name: 'Boat', balance: 25_000, monthlyPayment: 483.32 }
    expect(addedLoanWords(boat)).toBe('$483.32 a month, last payment in 2030')
    expect(addedLoanWords({ ...boat, payoffYear: 2028 })).toBe('$483.32 a month, paid off early in 2028')
    expect(loans(DEV_SEEDS.retired, [{ kind: 'new-loan', loan: boat }])!.rows).toMatchObject([{ id: 'new-loan:loan-new', label: 'Boat', added: copy.workbenchRailLineNew }])
    const gone = view(DEV_SEEDS.retired, [{ kind: 'loan', loanId: 'loan-old', payoffYear: 2036 }])
    expect(gone.left.find((s) => s.id === 'loans')!.rows).toMatchObject([{ id: 'loan:loan-old', label: copy.trayLoanGone, changed: true, control: { kind: 'loan-gone' } }])
    expect(gone.refusal).toBe(copy.trayRefusedLoanGone)
  })
})
