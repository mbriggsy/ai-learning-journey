/**
 * Retirement → Health Care's composers (plan RC10's Test scenarios): no part is ever a stack total; every part's legend
 * says "middle cost each year"; a year below the cohort bar draws nothing; the marketplace cliff share prints over a
 * year only where most futures buy marketplace cover, in the sheet's count words, naming its base; IRMAA's words are the
 * sheet composer's; a date on the full budget reads that date's own futures, with no fact card; every other working answer
 * names the steady market and says where the spread shows; the lifetime figure is the median of each future's own sum; the tray's facts open their drawers and the subsidy row is a what-if.
 */
import { describe, expect, it } from 'vitest'
import type { DateReadings, HealthReadout, HealthReadoutYear, LedgerYearRow, TaxAwareDistribution } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { acaEnhancedSubsidyStatus } from '@engine/constants/health'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { buildDateInput, buildSpineParams, pricedStateForRun } from '@intake/intakeMap'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate } from '@engine/simulate'
import { DEV_SEEDS } from '@ui/devSeeds'
import { copy, slots } from '../../../copy'
import { composeHealthSheet } from '../../../healthSheetChrome'
import { expensesView, goalsView } from '../../profile/profileView'
import { tablePerson, type TableMeta } from '../../../workbench/tableRun'
import type { TimeAxis } from '../../../displaySettings'
import { healthPartOptions } from '@viz/charts/healthPartsOptions'
import { cliffRuns, healthCareView, healthTrayView, HEALTH_PARTS, lifetimeMedians, type HealthChartsView } from '../healthCareView'
import { yieldEstimateFlags } from '../../../yieldEstimateFlag'

const FRESH = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 1
const draft = DEV_SEEDS.health // Alex 61, Sam 59, retired, a marketplace quote pair

const year = (k: number, over: Partial<HealthReadoutYear> = {}): HealthReadoutYear => ({
  yearsFromNow: k,
  acaNetPremiumP50: 0,
  medicareBaseP50: 0,
  irmaaSurchargeP50: 0,
  medicareExtrasP50: 0,
  medicareEnrolledP50: 0,
  acaMagiP50: 60_000,
  irmaaMagiP50: 60_000,
  ssBenefitP50: 0,
  taxPaidP50: 0,
  conversionP50: 0,
  overCliffFraction: 0,
  acaPricedFraction: 0,
  cohortFraction: 1,
  ...over,
})

/** Four marketplace years, then Medicare; the cohort thins below the bar from year 9. */
const readout: HealthReadout = {
  byYear: [
    year(1, { acaNetPremiumP50: 8_900, acaPricedFraction: 1, overCliffFraction: 0.04 }),
    year(2, { acaNetPremiumP50: 9_000, acaPricedFraction: 1, overCliffFraction: 0.16 }),
    year(3, { acaNetPremiumP50: 9_050, acaPricedFraction: 1, overCliffFraction: 0.21 }),
    year(4, { acaNetPremiumP50: 9_100, acaPricedFraction: 0.1, overCliffFraction: 0.5 }),
    year(5, { acaNetPremiumP50: 4_600, medicareBaseP50: 2_700, medicareExtrasP50: 2_900, medicareEnrolledP50: 1, acaPricedFraction: 1, overCliffFraction: 0.97 }),
    year(6, { medicareBaseP50: 5_800, irmaaSurchargeP50: 0, medicareExtrasP50: 5_900, medicareEnrolledP50: 2, irmaaMagiP50: 90_000 }),
    year(7, { medicareBaseP50: 6_000, medicareExtrasP50: 5_900, medicareEnrolledP50: 2 }),
    year(8, { medicareBaseP50: 6_100, medicareExtrasP50: 5_900, medicareEnrolledP50: 2, cohortFraction: 0.5 }),
    year(9, { medicareBaseP50: 6_300, medicareExtrasP50: 5_900, medicareEnrolledP50: 2, cohortFraction: 0.49 }),
    year(10, { medicareBaseP50: 6_400, medicareExtrasP50: 5_900, medicareEnrolledP50: 2, cohortFraction: 0.3 }),
  ],
}

/** Per-future lifetime premiums whose part-medians do NOT add up to the median of the sums. */
const taxAware = {
  lifetimeNetPremiumReal: [10_000, 50_000, 90_000],
  lifetimeMedicareCostReal: [300_000, 200_000, 100_000],
} as unknown as TaxAwareDistribution

/** The retired route's input with every default, for a test that sets one field of its own. */
const retiredInput = () => ({
  estimate: [], conversionCounter: { kind: 'none' as const },
  answer: { kind: 'headline' as const, draft, readout, taxAware, depletionYears: [-1, -1, -1] },
  steady: { kind: 'loading' as const },
  todayEpochDay: FRESH,
  sincePlanBuilt: 0,
  refiguring: false,
  timeAxis: 'ages' as const,
})

const retired = (over: { readout?: HealthReadout; taxAware?: TaxAwareDistribution; depletionYears?: readonly number[]; refiguring?: boolean; draft?: typeof draft; timeAxis?: TimeAxis } = {}) =>
  healthCareView({
    estimate: [], conversionCounter: { kind: 'none' as const },
    answer: { kind: 'headline', draft: over.draft ?? draft, readout: 'readout' in over ? over.readout : readout, taxAware: over.taxAware ?? taxAware, depletionYears: over.depletionYears ?? [-1, -1, -1] },
    steady: { kind: 'loading' },
    todayEpochDay: FRESH,
    sincePlanBuilt: 0,
    refiguring: over.refiguring ?? false,
    timeAxis: over.timeAxis ?? 'ages',
  })

const charts = (v: ReturnType<typeof healthCareView>): HealthChartsView => {
  if (v.kind !== 'charts') throw new Error(`expected charts, got words: ${v.words}`)
  return v
}

describe('the four parts: never stacked, one scale, one age range', () => {
  it('draws exactly the four parts, each bar its own part’s middle cost (no series is a total of others)', () => {
    const v = charts(retired())
    expect(v.parts.map((p) => p.id)).toEqual(HEALTH_PARTS)
    const at = (part: string, i: number) => v.parts.find((p) => p.id === part)!.bars[i]!.value
    // Year 5: every part has a figure; each bar is that part's own median, never the sum of the four.
    expect([at('aca', 4), at('medicare', 4), at('irmaa', 4), at('extras', 4)]).toEqual([4_600, 2_700, 0, 2_900])
    const sum = 4_600 + 2_700 + 2_900
    for (const p of v.parts) for (const b of p.bars) expect(b.value).not.toBe(sum)
  })

  it('every part’s legend says "middle cost each year"', () => {
    for (const p of charts(retired()).parts) expect(p.legend).toBe(copy.healthLegendMiddle)
    expect(copy.healthLegendMiddle).toBe('Middle cost each year')
  })

  it('a year below the cohort bar draws nothing: the bars stop at the last quotable year, on every part', () => {
    const v = charts(retired())
    for (const p of v.parts) expect(p.bars.length).toBe(8) // years 1..8 (cohort 0.5 is the bar itself)
    expect(v.ages).toEqual({ first: 61, last: 68 })
  })

  it('row k sits at calendar start + k − 1 and age + k − 1 (insight 134: a premium is a flow paid during sim-year k − 1)', () => {
    const b = charts(retired()).parts[0]!.bars[0]!
    expect([b.age, b.year]).toEqual([61, draft.startCalendarYear])
    expect(b.point).toBe(slots.healthYearPoint('Alex’s age', 61, draft.startCalendarYear, copy.healthPartAca, '8,900', false))
  })

  it('a bar read alone keeps the legend’s qualifier: the middle cost (retired), the steady market (working)', () => {
    // The hover and the screen reader read one bar's sentence without its legend, so the sentence carries the qualifier.
    expect(charts(retired()).parts[0]!.bars[0]!.point).toContain('a middle cost of ~$8,900')
    expect(charts(working()).parts[1]!.bars[0]!.point).toMatch(/~\$2,600 in the steady market$/)
  })

  it('the four share one lattice, topped over the largest bar of any part', () => {
    const v = charts(retired())
    const top = Math.max(...v.parts.flatMap((p) => p.bars.map((b) => b.value)))
    expect(v.lattice.ceiling).toBeGreaterThanOrEqual(top)
  })
})

describe('the marketplace cliff share', () => {
  it('prints over a year only where at least half the futures buy marketplace cover, in the sheet’s count words', () => {
    const runs = charts(retired()).parts.find((p) => p.id === 'aca')!.cliff
    // Year 1 rounds to 0 (nothing); years 2 and 3 are 2 of 10 (one stretch); year 4 is priced in 1 of 10 futures (no
    // share, however high its over-cliff fraction); year 5 rounds to 10, the adverse ceiling.
    expect(runs.map((r) => [r.fromAge, r.toAge, r.label])).toEqual([
      [62, 63, slots.xOfTen(2)],
      [65, 65, 'more than 9 of 10'],
    ])
  })

  it('a year where 10% of futures price the marketplace prints no share', () => {
    const only = { byYear: [year(1, { acaNetPremiumP50: 9_000, acaPricedFraction: 0.1, overCliffFraction: 0.9 })] }
    expect(cliffRuns(only, 61, { title: 'Alex’s age', offset: 0 })).toEqual([])
  })

  it('never prints "10 of 10" and never good-news words (insight 089)', () => {
    for (const r of charts(retired()).parts[0]!.cliff) {
      expect(r.label).not.toMatch(/10 of 10|better than/)
      expect(r.point).not.toMatch(/10 of 10|better than/)
    }
  })

  it('names its base: the futures that buy marketplace cover that year', () => {
    const v = charts(retired())
    for (const r of v.parts[0]!.cliff) expect(r.point).toContain('futures that buy marketplace cover that year')
    expect(copy.healthCliffKey).toContain('of 10 futures that buy marketplace cover that year')
    expect(v.notes.find((g) => g.id === 'aca')!.lines).toContain(copy.healthCliffKey)
  })

  it('only the marketplace part carries a cliff, and the working route none', () => {
    const v = charts(retired())
    for (const p of v.parts.filter((x) => x.id !== 'aca')) expect(p.cliff).toEqual([])
    for (const p of charts(working()).parts) expect(p.cliff).toEqual([])
  })

  it('the caption rides the marketplace chart exactly when a bracket draws: every stretch’s count, in order, naming its base', () => {
    const v = charts(retired())
    const aca = v.parts.find((p) => p.id === 'aca')!
    expect(aca.cliff.length, '[test setup] the retired draft draws a bracket').toBeGreaterThan(0)
    // Pinned once in words: the counts print here, never over the brackets (2026-12-02).
    expect(aca.cliffKey).toBe(
      'About how many of 10 futures that buy marketplace cover lose the whole discount, by Alex’s age. 62 to 63: 2 of 10. 65: more than 9 of 10. A bracket over the bars marks each stretch.',
    )
    for (const r of aca.cliff) expect(aca.cliffKey).toContain(r.label)
    for (const p of v.parts.filter((x) => x.id !== 'aca')) expect(p.cliffKey).toBeUndefined()
    for (const p of charts(working()).parts) expect(p.cliffKey).toBeUndefined()
  })
})

describe('gap 9’s U9 (R23): the host’s line', () => {
  it('closes the retired route’s footnotes and the working route’s; nothing with none', () => {
    const line = 'Every figure on this page uses spending as entered, without Guardrails. Retirement → Analysis shows your plan with Guardrails, under Probability and Retirement Details.'
    const plain = charts(retired())
    const styled = charts(healthCareView({ ...retiredInput(), ruleClause: line }))
    expect(styled.footnotes).toEqual([...plain.footnotes, line])
    expect(charts(working({}, 'ages', line)).footnotes).toEqual([...charts(working()).footnotes, line])
  })
})

describe('the words come from the sheet’s composers', () => {
  it('IRMAA’s words are the health sheet composer’s own step card, with the stopgap until a per-year share exists', () => {
    const v = charts(retired())
    const sheet = composeHealthSheet(readout, draft, FRESH, pricedStateForRun(draft), 0)
    const irmaa = v.notes.find((g) => g.id === 'irmaa')!
    expect(irmaa.facts).toEqual(sheet.facts.filter((f) => f.id === 'step'))
    expect(irmaa.lines).toEqual([copy.healthIrmaaStopgap])
  })

  it('the estimate line (KTD11) rides the marketplace fact, the mixed years’ card and the step card under their parts, and nothing else (the mixed card measures a room to a line too: council wf_cab79ec0-d53)', () => {
    const flags = yieldEstimateFlags(draft, false)
    expect(flags.length, '[non-vacuity] the health seed’s brokerage account rests on the estimate').toBe(1)
    const v = charts(healthCareView({ ...retiredInput(), estimate: flags }))
    const facts = v.notes.flatMap((g) => g.facts)
    expect(facts.map((f) => f.id), '[non-vacuity] all three readouts draw').toEqual(expect.arrayContaining(['discount', 'mixed', 'step']))
    for (const f of facts) expect(f.estimate, f.id).toEqual(f.id === 'discount' || f.id === 'mixed' || f.id === 'step' ? flags : undefined)
    // No flags (every account typed, or none): the facts are the sheet's own.
    expect(charts(retired()).notes.flatMap((g) => g.facts).every((f) => f.estimate === undefined)).toBe(true)
  })

  it('every sheet fact lands under its part, and the extras block sits directly under the Medicare card', () => {
    const v = charts(retired())
    const sheet = composeHealthSheet(readout, draft, FRESH, pricedStateForRun(draft), 0)
    expect(v.notes.flatMap((g) => g.facts).map((f) => f.id).sort()).toEqual(sheet.facts.map((f) => f.id).sort())
    const medicare = v.notes.find((g) => g.id === 'medicare')!
    expect(medicare.facts.map((f) => f.id)).toEqual(['medicare'])
    expect(medicare.lines[0]).toBe(copy.medicareExtrasSheetLead)
    // The dated rules line rides the marketplace part (the household has a marketplace quote).
    expect(v.notes.find((g) => g.id === 'aca')!.lines).toContain(sheet.statusLine)
  })

  it('the Medicare affirmation and its residual ship together, the residual carrying the held-flat sentence and the one state clause', () => {
    const f = charts(retired()).footnotes
    const at = f.indexOf(copy.verdictMedicarePriced)
    expect(at).toBeGreaterThanOrEqual(0)
    expect(f[at + 1]).toContain(copy.medicareExtrasSheetHeldFlat)
    expect(f[at + 1]).toContain('B9 doesn’t work out your state’s income tax')
    // The omissions list drops its state item: the residual already names it (one state clause per page).
    expect(f).toContain(copy.controlHealthOmissionsNoteStatePriced)
    expect(f).not.toContain(copy.controlHealthOmissionsNote)
    expect(f).toContain(copy.controlHealthSurvivorNote)
  })

  it('under the bigger discount the survivor note names a smaller discount, never one that disappears (no line ends it there)', () => {
    const f = charts(retired({ draft: { ...draft, enhancedSubsidies: true } })).footnotes
    expect(f).toContain(copy.healthSurvivorNoteEnhanced)
    expect(f).not.toContain(copy.controlHealthSurvivorNote)
    expect(copy.healthSurvivorNoteEnhanced).not.toMatch(/disappear|\bend\b/)
  })

  it('the HSA line rides only where the plan holds an HSA (the old sheet’s own rule)', () => {
    expect(charts(retired()).footnotes).not.toContain(copy.controlHealthHsaNote)
    const withHsa = { ...draft, enteredAccounts: [...draft.enteredAccounts, { id: 'acct-0-hsa', ownerIndex: 0 as const, kind: 'hsa' as const, valueToday: 20_000 }] }
    const v = healthCareView({ estimate: [], conversionCounter: { kind: 'none' as const }, answer: { kind: 'headline', draft: withHsa, readout, taxAware, depletionYears: [-1] }, steady: { kind: 'loading' }, todayEpochDay: FRESH, sincePlanBuilt: 0, refiguring: false, timeAxis: 'ages' })
    expect(charts(v).footnotes).toContain(copy.controlHealthHsaNote)
  })

  it('long-term care is on no chart here, so the page says whether the plan counts one (Build 1)', () => {
    const blank = charts(retired()).footnotes
    expect(blank).toContain(copy.careHealthNoteBlank)
    expect(blank).not.toContain(copy.careHealthNoteEntered)
    const home = { kind: 'home', yearlyCost: 60_000, years: 2 } as const
    const entered = charts(retired({ draft: { ...draft, longTermCareByPerson: [home, home] } })).footnotes
    expect(entered).toContain(copy.careHealthNoteEntered)
    expect(entered).not.toContain(copy.careHealthNoteBlank)
    // One of them only: the line names who has a cost and who has none, never "is in your plan".
    const one = charts(retired({ draft: { ...draft, longTermCareByPerson: [{ kind: 'none' }, home] } })).footnotes
    expect(one.filter((l) => l.includes('long-term care'))).toEqual([slots.careHealthNotePartial(tablePerson(draft, 1, 0, 0).mid, tablePerson(draft, 0, 0, 0).mid)])
    // "No care cost" for both, their answer, reads as a blank card does.
    expect(charts(retired({ draft: { ...draft, longTermCareByPerson: [{ kind: 'none' }, { kind: 'none' }] } })).footnotes).toContain(copy.careHealthNoteBlank)
  })

  it('a run with no readout charts nothing and says why', () => {
    expect(retired({ readout: undefined })).toEqual({ kind: 'words', words: copy.healthNone })
  })

  it('a household with no marketplace years (everyone 65 or older) gets no marketplace notes, only the Medicare ones', () => {
    const f = charts(retired({ draft: DEV_SEEDS.date65 })).footnotes
    expect(f).not.toContain(copy.controlHealthSurvivorNote)
    expect(f).not.toContain(copy.controlHealthOmissionsNoteStatePriced)
    expect(f).toContain(copy.healthSurvivorNoteMedicare)
    expect(f).toContain(copy.healthOmissionsNoteMedicare)
    for (const l of f) expect(l).not.toMatch(/discount|copays|help with premiums/i)
  })
})

describe('futures whose money runs out (the readout prices only years a future could still pay for)', () => {
  it('with most futures out of money before the first year, it charts nothing and says why (never a flat $0)', () => {
    expect(retired({ depletionYears: [0, 0, 0, 0, 0, 0, 0, -1, -1, -1] })).toEqual({ kind: 'words', words: copy.healthRunsOutWords })
  })

  it('a year where fewer than half the futures still have money draws nothing; the year a future runs out is not funded', () => {
    // Four futures never run out; six run out in sim-year 3, which the readout does not price for them (row 4). Rows 1-3
    // are priced for all ten; row 4 for four of ten, below the bar.
    const v = charts(retired({ depletionYears: [-1, -1, -1, -1, 3, 3, 3, 3, 3, 3] }))
    for (const p of v.parts) expect(p.bars.length).toBe(3)
    expect(v.ages).toEqual({ first: 61, last: 63 })
    // The cliff brackets stop with the bars.
    expect(v.parts[0]!.cliff.every((r) => r.toAge <= 63)).toBe(true)
    // The shorter axis is said in words: from the first undrawn year, most futures have run out of money.
    expect(v.metricLines).toContain(slots.healthChartsStop(v.axisTitle, 64))
    // Every quotable year drawn: no such line.
    expect(charts(retired()).metricLines.some((l) => l.includes('the charts stop there'))).toBe(false)
  })

  // The register's *The rules line's pre-walk found five things…* (c): the Part B bars halved near Alex's 83 with no word.
  it('where the median count on Medicare falls from two to one, a line under Part B names the year and the cause; never where it never falls', () => {
    const halved: HealthReadout = {
      byYear: readout.byYear.map((y) => (y.yearsFromNow === 7 ? { ...y, medicareBaseP50: 3_000, medicareEnrolledP50: 1 } : y.yearsFromNow === 8 ? { ...y, medicareEnrolledP50: 1 } : y)),
    }
    const v = charts(retired({ readout: halved }))
    // Row 7 is sim-year 6: Alex (61 today) is 67, in the plan's first year + 6.
    const line = slots.healthMedicareOneLeft(v.axisTitle, 61 + 6, draft.startCalendarYear + 6)
    // After the extras block, never between it and the Medicare card whose "the lines below" points at it (his 2026-10-16 ruling).
    expect(v.notes.find((g) => g.id === 'medicare')?.lines.at(-1)).toBe(line)
    expect(JSON.stringify(v.notes.filter((g) => g.id !== 'medicare'))).not.toContain('count one of you')
    // Year 5's single enrollee (the younger not yet 65) is a count that never reached two: no line.
    expect(JSON.stringify(charts(retired()))).not.toContain('count one of you')
  })

  it('where any future runs out, the lifetime figures say each future’s total stops there', () => {
    expect(charts(retired({ depletionYears: [-1, -1, -1, -1, 9, 9, 9, 9, 9, 9] })).metricLines).toContain(copy.healthLifetimeStopsAtRunOut)
    expect(charts(retired()).metricLines).not.toContain(copy.healthLifetimeStopsAtRunOut)
  })
})

describe('the store figuring again', () => {
  it('veils the retired route’s old charts while the answer is figured again, and says so', () => {
    expect(charts(retired({ refiguring: true })).updating).toBe(true)
    expect(charts(retired({ refiguring: true })).updatingLabel).toBe(copy.answerRefiguringCaption)
    expect(charts(retired()).updating).toBe(false)
  })
})

describe('the lifetime figure', () => {
  it('is the median of each future’s own sum, never a sum of medians; each part its own median', () => {
    // Sums per future: 310k, 250k, 190k → median 250k (the part medians happen to add up here; the sets below differ).
    expect(lifetimeMedians(taxAware)).toEqual({ total: 250_000, aca: 50_000, medicare: 200_000 })
    const uneven = { lifetimeNetPremiumReal: [0, 0, 90_000], lifetimeMedicareCostReal: [100_000, 300_000, 0] } as unknown as TaxAwareDistribution
    // Sums 100k, 300k, 90k → median 100k. And a set where the two disagree:
    const differ = { lifetimeNetPremiumReal: [0, 50_000, 60_000], lifetimeMedicareCostReal: [300_000, 0, 10_000] } as unknown as TaxAwareDistribution
    // Sums 300k, 50k, 70k → median 70k; the part medians 50k + 10k = 60k would be the sum-of-medians lie.
    expect(lifetimeMedians(uneven)!.total).toBe(100_000)
    expect(lifetimeMedians(differ)!.total).toBe(70_000)
    const v = charts(retired({ taxAware: differ }))
    expect(v.hero).toBe(slots.healthFigure('70,000'))
    expect(v.metricLines).toEqual([slots.healthLifetimeAca('50,000'), slots.healthLifetimeMedicare('10,000'), copy.healthLifetimeEachOwn])
  })
})

// ── Cover before Medicare that isn't all marketplace cover (2026-12-24) ────────────────────────────────────────────

describe('a plan with cover that isn’t marketplace cover', () => {
  const cobra = DEV_SEEDS.healthcobra
  const cobraCovers = cobra.health.preMedicareCoverByPerson!
  /** Nobody on the marketplace: Alex on another plan at full price, Sam still on a former employer's. */
  const nobody: ScenarioDraft = {
    ...cobra,
    health: { ...cobra.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 700 }, cobraCovers[1]!] },
  }
  const runOf = (d: ScenarioDraft) => {
    const out = simulate({ ...buildSpineParams(d)!, paths: 60 }, 7, { healthReadout: true })
    if (out.indeterminate || out.infeasible) throw new Error('[test setup] the run resolves')
    return out.distribution
  }
  const pageOf = (d: ScenarioDraft) => {
    const dist = runOf(d)
    return charts(healthCareView({ ...retiredInput(), answer: { kind: 'headline', draft: d, readout: dist.healthReadout, taxAware: dist.taxAware, depletionYears: dist.depletionYears } }))
  }

  it('`healthcobra`: the first part, the intro and the lifetime line say "Cover before Medicare", and the cost card never says "the plan you’d buy"', () => {
    const v = pageOf(cobra)
    expect(v.parts[0]!.title).toBe(copy.healthCoverHeading)
    expect(v.intro).toBe(copy.healthIntroOtherCover)
    expect(v.metricLines[0]).toContain(copy.healthCoverHeading)
    const aca = v.notes.find((g) => g.id === 'aca')!
    expect(aca.title).toBe(copy.healthCoverHeading)
    // Alex's COBRA years (2026 and 2027) have no discount to speak of, so the card reads the first marketplace year.
    const cost = aca.facts.find((f) => f.id === 'coverage')!
    expect(cost.lines[0]).toMatch(/^In 2028, your cover before Medicare could cost about \$[\d,]+, after any marketplace discount\.$/)
    expect(JSON.stringify(v)).not.toContain('the plan you’d buy')
    // The discount can still reach Alex, so its rules line stays; nobody works, so no cover comes through work.
    expect(aca.lines.some((l) => l.startsWith('These figures use current law.'))).toBe(true)
    expect(v.footnotes).toContain(copy.controlHealthSurvivorNote)
    expect(v.footnotes).not.toContain(copy.healthCoverThroughWork)
    // The two marketplace seeds keep every name they had.
    expect(charts(retired()).intro).toBeUndefined()
    expect(charts(retired()).parts[0]!.title).toBe('Marketplace cover, after any discount')
  })

  it('nobody on the marketplace: no discount rules line, no discount fact, and footnotes that speak of no discount but keep copays', () => {
    const v = pageOf(nobody)
    expect(v.parts[0]!.bars[0]!.value, '[non-vacuity] the premium is still charged').toBeGreaterThan(10_000)
    expect(v.notes.find((g) => g.id === 'aca'), 'no fact and no line under it').toBeUndefined()
    expect(v.footnotes).toContain(copy.healthSurvivorNoteMedicare)
    expect(v.footnotes).toContain(copy.healthOmissionsNoteOtherCover)
    expect(copy.healthOmissionsNoteOtherCover).toContain('Copays and deductibles differ from plan to plan')
    expect(v.footnotes.join(' ')).not.toMatch(/discount|help with premiums/)
  })

  it('`datesolo`: the one still working is covered through work and says so, though the other one’s premium draws from the first year', () => {
    const input = buildDateInput(DEV_SEEDS.datesolo)!
    const pageAt = (d: ScenarioDraft, offsetYears: number) => {
      const out = simulate(buildCandidateParams(buildDateInput(d)!, offsetYears, 60), 7, { healthReadout: true })
      if (out.indeterminate || out.infeasible) throw new Error('[test setup] the run resolves')
      const dist = out.distribution
      const atDate = { offsetYears, health: { readout: dist.healthReadout!, ...dist.taxAware! }, depletionYears: dist.depletionYears } as unknown as DateReadings
      return charts(healthCareView({ ...retiredInput(), answer: { kind: 'date', draft: d, atDate, typed: false, provisional: false } }))
    }
    expect(input.coverByPerson, '[test setup] Sam has cover of their own').toBeDefined()
    const v = pageAt(DEV_SEEDS.datesolo, 4)
    expect(v.parts[0]!.bars[0]!.value).toBeGreaterThan(1_000)
    expect(v.footnotes).toContain(copy.healthCoverThroughWork)
    // Stopping now, both have a premium from the first year: nothing comes through work.
    expect(pageAt(DEV_SEEDS.datesolo, 0).footnotes).not.toContain(copy.healthCoverThroughWork)
  })
})

// ── The working route ───────────────────────────────────────────────────────────────────────────────────────────

const row = (t: number, premiums: LedgerYearRow['premiums'], over: Partial<LedgerYearRow> = {}): LedgerYearRow =>
  ({ t, premiums, premiumsByPerson: [{ ...premiums, cover: 'medicare' }, { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0, cover: 'none' }], alive: [true, true], ranOut: false, ...over }) as unknown as LedgerYearRow

const meta = {
  route: 'dated',
  startCalendarYear: 2026,
  stopYear: 2030,
  people: [
    { label: 'Alex', mid: 'Alex', possessive: 'Alex’s', pronoun: 'Alex’s', you: false, currentAge: 66, lastAge: 69 },
    { label: 'Sam', mid: 'Sam', possessive: 'Sam’s', pronoun: 'Sam’s', you: false, currentAge: 65, lastAge: 68 },
  ],
} as unknown as TableMeta

function working(over: Partial<TableMeta> = {}, timeAxis: TimeAxis = 'ages', ruleClause?: string, workingDraft: ScenarioDraft = DEV_SEEDS.date65) {
  const rows = [
    row(0, { acaNet: 0, medicare: 3_000, irmaaSurcharge: 400, medicareExtras: 2_900 }),
    row(1, { acaNet: 0, medicare: 3_100, irmaaSurcharge: 0, medicareExtras: 2_900 }),
    row(2, { acaNet: 0, medicare: 6_200, irmaaSurcharge: 0, medicareExtras: 5_800 }),
    row(3, { acaNet: 0, medicare: 6_300, irmaaSurcharge: 0, medicareExtras: 5_800 }),
    row(4, { acaNet: 0, medicare: 6_400, irmaaSurcharge: 0, medicareExtras: 5_800 }),
  ]
  return healthCareView({
    estimate: [], conversionCounter: { kind: 'none' as const },
    answer: { kind: 'date', draft: workingDraft, atDate: undefined, typed: false, provisional: false },
    steady: { kind: 'ready', rows, after: null, meta: { ...meta, ...over }, updating: false, answerKey: 'k' } as never,
    todayEpochDay: FRESH,
    sincePlanBuilt: 0,
    refiguring: false,
    timeAxis,
    ...(ruleClause !== undefined ? { ruleClause } : {}),
  })
}

describe('the working route: the steady market’s own rows', () => {
  it('names the steady market in the title and legend', () => {
    const v = charts(working())
    expect(v.route).toBe('working')
    expect(v.title).toBe(slots.healthInSteady(copy.healthChartTitle))
    for (const p of v.parts) expect(p.legend).toBe(copy.healthLegendSteady)
    expect(v.description).toBe(copy.healthDescriptionSteady)
  })

  it('its first footnote says where the spread across the futures shows, by the case it is missing in', () => {
    const first = (v: ReturnType<typeof working>) => charts(v).footnotes[0]
    expect(first(working({ route: 'no-date', track: 'full' }))).toBe(copy.healthSteadyAloneNoDate)
    expect(first(working({ track: 'floor' }))).toBe(copy.healthSteadyAloneEssentials)
    // A style held comes first: with one, neither a date nor the full budget brings the spread.
    for (const over of [{ track: 'full' }, { track: 'floor' }, { route: 'no-date', track: 'full' }] as const)
      expect(first(working(over, 'ages', undefined, DEV_SEEDS.dateguardrails))).toBe(copy.healthSteadyAloneStyle)
    // A dated full budget with no readings names no cause it cannot know.
    expect(first(working({ track: 'full' }))).toBe(copy.healthSteadyAlone)
    for (const l of [copy.healthSteadyAlone, copy.healthSteadyAloneNoDate, copy.healthSteadyAloneEssentials, copy.healthSteadyAloneStyle])
      expect(l).not.toMatch(/isn’t built|stopped working|you stop working|once everyone/)
  })

  it('splits the ledger’s Medicare bill into its base and its surcharge, and stops at the steady future’s second death', () => {
    const v = charts(working())
    const part = (id: string) => v.parts.find((p) => p.id === id)!.bars.map((b) => b.value)
    expect(part('medicare')).toEqual([2_600, 3_100, 6_200, 6_300])
    expect(part('irmaa')).toEqual([400, 0, 0, 0])
    expect(v.ages).toEqual({ first: 66, last: 69 })
  })

  it('one path: the parts add up to its total exactly', () => {
    const v = charts(working())
    const total = [3_000 + 2_900, 3_100 + 2_900, 6_200 + 5_800, 6_300 + 5_800].reduce((a, b) => a + b, 0)
    expect(v.hero).toBe(slots.healthFigure(Intl.NumberFormat('en-US').format(Math.round(total / 1_000) * 1_000)))
  })

  it('says when work stops in words for a page of charts (no "table")', () => {
    expect(charts(working()).footnotes).toContain(slots.healthStopsIn({ year: 2030 }))
    expect(charts(working({ route: 'no-date' })).footnotes).toContain(slots.healthNoDate({ year: 2030 }))
    for (const l of [...charts(working()).footnotes, ...charts(working({ route: 'no-date' })).footnotes]) expect(l).not.toMatch(/\btable\b/)
  })

  it('on a floor-keyed band the rows are the essentials-only pass: the hero and a note say so (lower spending, lower premiums)', () => {
    const floor = charts(working({ track: 'floor' }))
    expect(floor.heroLine).toBe(copy.healthHeroLineSteadyEssentials)
    expect(floor.footnotes).toContain(copy.healthFloorTrack)
    // Where the plan's spending style finds a date on the full budget, the line no longer credits the answer's date to the
    // essentials; the stop line is today's until this page follows that date.
    const styled = charts(working({ track: 'floor', enteredStop: { kind: 'essentials', styleDatedElsewhere: true, style: 'guardrails' } }))
    expect(styled.footnotes).toContain(
      'After you stop working, these figures assume you spend on your Essential lines and leave out your extras. Less spending can mean less income, and so lower premiums than with your full spending.',
    )
    expect(styled.footnotes.filter((l) => l !== copy.healthFloorTrackAlone)).toEqual(floor.footnotes.filter((l) => l !== copy.healthFloorTrack))
    const full = charts(working({ track: 'full' }))
    expect(full.heroLine).toBe(copy.healthHeroLineSteady)
    expect(full.footnotes).not.toContain(copy.healthFloorTrack)
  })

  it('waits for the steady rows, and says so when they fail', () => {
    const at = (steady: never) => healthCareView({ estimate: [], conversionCounter: { kind: 'none' as const }, answer: { kind: 'date', draft: DEV_SEEDS.date65, atDate: undefined, typed: false, provisional: false }, steady, todayEpochDay: FRESH, sincePlanBuilt: 0, refiguring: false, timeAxis: 'ages' })
    expect(at({ kind: 'loading' } as never)).toEqual({ kind: 'words', words: copy.healthRowsWaiting })
    expect(at({ kind: 'error' } as never)).toEqual({ kind: 'words', words: copy.healthRowsError })
  })
})

// ── The date route (the finish plan's step 6) ───────────────────────────────────────────────────────────────────

/** Two years of cover through work (nobody priced), then the retired readout's years from its third on. */
const workFirst: HealthReadout = { byYear: readout.byYear.map((y) => (y.yearsFromNow <= 2 ? year(y.yearsFromNow) : y)) }

const atDate = (over: Partial<DateReadings> = {}): DateReadings => ({
  offsetYears: 2,
  track: 'lifestyle',
  depletionYears: [-1, -1, -1],
  health: { readout: workFirst, lifetimeNetPremiumReal: taxAware.lifetimeNetPremiumReal, lifetimeMedicareCostReal: taxAware.lifetimeMedicareCostReal },
  ...over,
})

const dated = (over: { atDate?: DateReadings; draft?: ScenarioDraft; refiguring?: boolean; provisional?: boolean } = {}) =>
  healthCareView({
    ...retiredInput(),
    answer: { kind: 'date', draft: over.draft ?? DEV_SEEDS.dip, atDate: over.atDate ?? atDate(), typed: false, provisional: over.provisional ?? false },
    refiguring: over.refiguring ?? false,
  })

describe('the date route: someone still works and the full budget has a date', () => {
  it('reads that date’s own futures as the retired page does, without waiting for the steady rows', () => {
    const v = charts(dated())
    expect(v.route).toBe('date')
    expect([v.title, v.description, v.heroLine]).toEqual([copy.healthChartTitle, copy.healthDescription, copy.healthHeroLine])
    const twin = charts(retired({ readout: workFirst }))
    expect(v.parts.map((p) => [p.legend, p.bars.map((b) => b.value), p.cliff.map((c) => c.label)])).toEqual(twin.parts.map((p) => [p.legend, p.bars.map((b) => b.value), p.cliff.map((c) => c.label)]))
    expect(v.parts[0]!.cliff.length, '[non-vacuity] a cliff share draws').toBeGreaterThan(0)
    // The lifetime figures: the median of each future's own sum (250k), and each part's own median.
    expect(v.hero).toBe(slots.healthFigure('250,000'))
    expect(v.metricLines).toEqual([slots.healthLifetimeAca('50,000'), slots.healthLifetimeMedicare('200,000'), copy.healthLifetimeEachOwn])
  })

  it('draws no fact card: in a working year the readout’s income leaves out pay (docs/landmines.md)', () => {
    expect(charts(dated()).notes.flatMap((g) => g.facts)).toEqual([])
    expect(charts(retired({ readout: workFirst })).notes.flatMap((g) => g.facts).length, '[non-vacuity] the same readout fills them, retired').toBeGreaterThan(0)
  })

  it('says when work stops, and where the premiums of the blank first years sit', () => {
    const start = DEV_SEEDS.dip.startCalendarYear
    expect(charts(dated()).footnotes.slice(0, 2)).toEqual([slots.healthStopsIn({ year: start + 2 }), copy.healthCoverThroughWork])
    // One already on Medicare while the other works under 65: the worker's premiums are left out of these charts too.
    const oneOnMedicare = { byYear: workFirst.byYear.map((y) => (y.yearsFromNow <= 2 ? year(y.yearsFromNow, { medicareBaseP50: 2_700, medicareEnrolledP50: 1 }) : y)) }
    expect(charts(dated({ atDate: atDate({ health: { ...atDate().health!, readout: oneOnMedicare } }) })).footnotes).toContain(copy.healthCoverThroughWork)
    const bothOnMedicare = { byYear: workFirst.byYear.map((y) => (y.yearsFromNow <= 2 ? year(y.yearsFromNow, { medicareBaseP50: 5_400, medicareEnrolledP50: 2 }) : y)) }
    expect(charts(dated({ atDate: atDate({ health: { ...atDate().health!, readout: bothOnMedicare } }) })).footnotes).not.toContain(copy.healthCoverThroughWork)
    // Marketplace cover from the first year: no cover through work to explain.
    const priced = charts(dated({ atDate: atDate({ offsetYears: 0, health: { ...atDate().health!, readout } }) }))
    expect(priced.footnotes[0]).toBe(slots.healthStopsIn({ year: start }))
    expect(priced.footnotes).not.toContain(copy.healthCoverThroughWork)
  })

  it('with two stops, names both', () => {
    const line = charts(dated({ draft: DEV_SEEDS.datetwostops })).footnotes[0]!
    const start = DEV_SEEDS.datetwostops.startCalendarYear
    expect(line).toContain(`the first of you stops working in ${start + 2}`)
    expect(line).toMatch(/ will stop in \d{4}\.$/)
  })

  it('stops the charts where most futures have run out, and veils them while the answer is figured again', () => {
    const v = charts(dated({ atDate: atDate({ depletionYears: [4, 4, -1] }) }))
    expect(v.ages.last - v.ages.first, 'sim-years 0 to 3').toBe(3)
    expect(v.metricLines).toContain(copy.healthLifetimeStopsAtRunOut)
    expect(charts(dated({ refiguring: true }))).toMatchObject({ updating: true, updatingLabel: copy.answerRefiguringCaption })
  })

  it('veils a provisional date and says so, since the final answer can still move it; a change on top speaks first', () => {
    expect(charts(dated())).toMatchObject({ updating: false })
    expect(charts(dated({ provisional: true }))).toMatchObject({ updating: true, updatingLabel: copy.answerProvisionalTag })
    expect(charts(dated({ provisional: true, refiguring: true }))).toMatchObject({ updating: true, updatingLabel: copy.answerRefiguringCaption })
  })

  it('a date on the essentials alone (no health readings) or a held style keeps the steady market’s page', () => {
    const waiting = { kind: 'words', words: copy.healthRowsWaiting }
    expect(dated({ atDate: atDate({ track: 'floor', health: undefined }) })).toEqual(waiting)
    expect(dated({ draft: DEV_SEEDS.dateguardrails })).toEqual(waiting)
  })
})

// ── The time axis (Act 6 · RC18, the Display drawer) ────────────────────────────────────────────────────────────

describe('the time axis: the first person’s age by default, the calendar year on the years axis', () => {
  const start = draft.startCalendarYear
  /** The chart the page draws for a part, as `HealthCare.tsx` hands it over. */
  const drawn = (v: HealthChartsView, id: string) => {
    const part = v.parts.find((p) => p.id === id)!
    const o = healthPartOptions({
      id,
      name: part.title,
      bars: part.bars,
      cliff: part.cliff,
      ages: v.ages,
      axisOffset: v.axisOffset,
      axisTitle: v.axisTitle,
      lattice: v.lattice,
      axisDollar: v.axisDollar,
      words: { title: 'T', credits: 'C', end: 'E', legend: 'L', legendItem: 'I', description: 'D' },
      height: 120,
    })
    const series = o.series as { id: string; data: { x: number }[] }[]
    return { x: o.xAxis as { min: number; max: number }, bars: series[0]!.data.map((d) => d.x), cliff: series.slice(1).map((s) => s.data.map((d) => d.x)) }
  }

  it('ages (the default) read as before: whose age, no offset, the stretches spoken in ages', () => {
    const v = charts(retired())
    expect(v.axisTitle).toBe('Alex’s age')
    expect(v.axisOffset).toBe(0)
    const cliff = v.parts[0]!.cliff
    expect(cliff[0]!.point).toBe(slots.healthCliffPoint(62, 63, 'Alex’s age', 2))
    const d = drawn(v, 'aca')
    expect(d.bars[0]).toBe(61)
    expect([d.x.min, d.x.max]).toEqual([60.5, 68.5])
  })

  it('years: every bar, bracket and the min/max on the calendar year, titled "Year"; the stretches spoken in years, never "Year 62"', () => {
    const v = charts(retired({ timeAxis: 'years' }))
    expect(v.axisTitle).toBe(copy.chartAxisYear)
    expect(v.axisOffset).toBe(start - 61)
    // The view keeps its ages (the chart maps them once); a bar's sentence names its age and its year on either axis.
    expect(v.ages).toEqual({ first: 61, last: 68 })
    expect(v.parts[0]!.bars[0]!.point).toBe(charts(retired()).parts[0]!.bars[0]!.point)
    const cliff = v.parts[0]!.cliff
    expect(cliff.map((r) => [r.fromAge, r.toAge])).toEqual([
      [62, 63],
      [65, 65],
    ])
    expect(cliff[0]!.point).toBe(slots.healthCliffPoint(start + 1, start + 2, copy.chartAxisYear, 2))
    expect(cliff[0]!.point).not.toMatch(/Year \d{2}\b/)
    // The caption names the stretches in calendar years too, never ages.
    expect(v.parts[0]!.cliffKey).toBe(
      slots.healthCliffCaption('year', [
        { from: start + 1, to: start + 2, label: slots.xOfTen(2) },
        { from: start + 4, to: start + 4, label: 'more than 9 of 10' },
      ]),
    )
    expect(v.parts[0]!.cliffKey).toContain(`by year. ${start + 1} to ${start + 2}: 2 of 10.`)
    const d = drawn(v, 'aca')
    expect(d.bars).toEqual(Array.from({ length: 8 }, (_, i) => start + i))
    expect([d.x.min, d.x.max]).toEqual([start - 0.5, start + 7 + 0.5])
    // The first stretch (ages 62 to 63) brackets years start + 1 to start + 2.
    expect(d.cliff[0]).toEqual([start + 1 - 0.4, start + 1 - 0.4, start + 1.5, start + 2 + 0.4, start + 2 + 0.4])
  })

  it('the working route: the steady rows on the calendar year (Alex 66 in 2026)', () => {
    expect(charts(working()).axisOffset).toBe(0)
    const v = charts(working({}, 'years'))
    expect(v.axisTitle).toBe(copy.chartAxisYear)
    expect(v.axisOffset).toBe(2026 - 66)
    expect(drawn(v, 'medicare').bars).toEqual([2026, 2027, 2028, 2029])
  })
})

// ── The tray ────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the Action Items tray: B9’s health inputs', () => {
  // The Profile cards the tray reads (RC13b: Goals' and Expenses' own composers).
  const sections = [...goalsView(draft, false).cards, ...expensesView(draft).cards]

  it('the subsidy rules are a what-if (the aca-subsidy lever), shown with the plan’s rules', () => {
    const t = healthTrayView(sections, { planEnhanced: false }, false)
    expect(t.aca).toEqual({ label: copy.workbenchRailAcaTitle, value: copy.leverHealthRegimeReverted, help: copy.leverHealthRegimeRevertedHelp, lever: 'aca-subsidy' })
    expect(healthTrayView(sections, undefined, false).aca).toBeUndefined()
  })

  it('each plan fact shows its values and opens its own drawer, saying a change there changes the plan', () => {
    const t = healthTrayView(sections, { planEnhanced: false }, false)
    expect(t.facts.map((f) => f.id), 'the health facts in the walk’s order').toEqual(['health', 'medical', 'medicare'])
    const oop = t.facts.find((f) => f.id === 'medical')!
    expect(oop.door).toEqual({ kind: 'living', section: 'medical' })
    expect(oop.rows).toEqual([{ label: copy.profileRowMedicalInside, value: slots.workbenchFactPerYear('4,000') }])
    expect(t.facts.find((f) => f.id === 'medicare')!.door).toEqual({ kind: 'medicare' })
    expect(t.facts.find((f) => f.id === 'health')!.door).toEqual({ kind: 'health' })
    expect(t.factsNote).toBe(copy.healthTrayFactsNote)
  })

  it('a read-only tab opens no drawer', () => {
    const t = healthTrayView(sections, { planEnhanced: true }, true)
    for (const f of t.facts) expect(f.door).toBeNull()
    expect(t.factsNote).toBe(copy.healthTrayReadOnly)
  })
})
