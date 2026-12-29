import { describe, expect, it } from 'vitest'
import { survivalToYear } from '@engine/longevity'
import {
  DEV_SEEDS,
  doctorArrivedVault,
  doctorRecordHolds,
  doctorRecordedSolveHolds,
  doctorRecordSuperseded,
  doctorStaleVault,
  doctorStateStaleVault,
  doctorWorkingYearsStaleVault,
  doctorYearlyReturn,
  doctorYearlyReturnByLines,
  doctorYearlyReturnRecord,
  agedWorkingYearsVintage,
  AGED_PLANTS,
  GATE_DAY,
  NAME_CEILING,
  RETURN_DAY,
  SEED_BUILD_YEAR,
  SPENDING_CEILING_PER_MONTH,
} from '../devSeeds'
import {
  PIA_CEILING_ANNUAL,
  WORKING_COST_ANSWER_FIELD,
  WORKING_COST_FIELD,
  WORKING_COST_PERIOD_FIELD,
  accountField,
  incomeField,
  personField,
  validateDraft,
} from '@intake/sanity'
import { PER_MONTH_DISPLAY_STEP, formatPerMonth } from '../money'
import { reserveClauseFor } from '../verdictSentence'
import { heldYesBelowQuote, isWorkingYearCostStale, workingYearCostStaleness, writeEnteredWorkingYearCost } from '@intake/workingYearQuote'
import {
  workingYearCheckAtQuote,
  workingYearCostStaleDoor,
  workingYearCostStaleLine,
  workingYearCostStaleNote,
  workingYearLeftOverMoved,
} from '@intake/workingYearLeftOver'
import { floorLineText, heroLead } from '../dateHero'
import { planClockAnchor } from '../bandAnnotations'
import type { ScenarioDraft } from '@store/memoryModel'
import { CURRENT_SCHEMA_VERSION, type CurrentScenario, type SimulationParams, type SpendingRule } from '@shared/model'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { holdFigureNotes } from '@intake/spendingStyle'
import { decodeScenario, encodeScenario } from '@shared/scenarioCodec'
import { SOLVER_CODE_VERSION } from '@engine/solver/solverCodeVersion'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { deriveSavedRecommendationStatus } from '@store/savedRecommendation'
import { epochDayToCalendarYear } from '@store/staleness'
import { scenarioFromDraft, currentEpochDay } from '../scenarioFromDraft'
import { draftFromScenario } from '../draftFromScenario'
import { floorRelief } from '../twoTier'
import { composeDateSplit } from '../dateSplit'
import {
  accountSources,
  buildDateInput,
  buildSpineParams,
  dateStatePriced,
  healthcarePriced,
  isDateRoute,
  missingRequiredFacts,
  pricedStateForRun,
  spineMedicarePriced,
  workingYearLedgerForRun,
  workingYearLeftOverLive,
  workingYearLeftOverShownState,
  medicareExtrasDisclosureView,
} from '@intake/intakeMap'
import { composeMedicareExtrasTypicalNote, showMedicarePricedNote } from '../healthSheetChrome'
import { simulate, validateParams, ENGINE_MAX_DOLLAR } from '@engine/simulate'
import { runEngine, engineApi } from '@engine/engineProtocol'
import { solveFromWire } from '@engine/engineWire'
import { buildSolveRequest } from '@intake/solveDispatch'
import { isBankAccount } from '@intake/accountKinds'
import { findBlendRow } from '@engine/reference/tickerBlend'
import { accountBalanceOf, accountBasisOf, accountFormFromDraft } from '../screens/profile/drawers/accountFields'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { acaEnhancedSubsidyStatus } from '@engine/constants'
import { stateTaxVintageStamp } from '@engine/constants/stateTax'
import { deriveStaleness } from '@store/staleness'
import { ENGINE_PRICING_LEDGER, FIRST_UNAMBIGUOUS_SAVE_DAY } from '@engine/pricingVersion'
import { medicareExtrasTypical } from '@engine/constants/health'
import { exposureForDraft } from '../stalenessExposure'
import { composeReentry } from '../reentryChrome'
import { copy, slots } from '../copy'
import {
  buildCandidateParams,
  runDateSearch,
  DATE_OFFSET_WINDOW_TOP,
  DATE_SEARCH_PATHS,
  type DateSearchInput,
} from '@engine/dateSearch'
import type { WorkingYearCashLines } from '@engine/taxOverlay'
import { workingYearBottomLine } from '@engine/workingYearLedger'
import type { DateSearchOutcome } from '@shared/model'
import type { ModelAnswer } from '@store/memoryModel'
import { tableRunFor } from '../workbench/tableRun'
import { composeYearTable } from '../workbench/yearTableChrome'
import {
  CROWNED_401K,
  councilBudgetHousehold,
  TM_NEAR_IRMAA_LINE,
  typedBelowCrownedHousehold,
  typedBelowPensionHousehold,
} from '@intake/__tests__/typedBelowWitnesses'

/**
 * THE FIT GATE'S CALENDAR (the one-frame composites plan, KTD2). The seeds are plans built in
 * `SEED_BUILD_YEAR`, and every fit harness views them on `GATE_DAY` or a plant's declared day. The year
 * is read off the ENGINE-PRICING LEDGER here, never off `GATE_DAY` (whose definition could move with it),
 * so the day a ledger row ships in a later calendar year this arm goes red, and nothing else does: the
 * plants would otherwise be viewed in a year their plans were not built in.
 */
describe("the fit gate's calendar: the seeds' build year binds to the gate's day", () => {
  const yearOf = (epochDay: number): number => new Date(epochDay * 86_400_000).getUTCFullYear()
  const isoOf = (epochDay: number): string => new Date(epochDay * 86_400_000).toISOString().slice(0, 10)

  it('the first unambiguous save day falls in the seeds\' build year — a later ledger year is the build-year roll', () => {
    expect(
      yearOf(FIRST_UNAMBIGUOUS_SAVE_DAY),
      `THE SEEDS' BUILD-YEAR ROLL IS DUE: an engine-pricing ledger row shipped in ${yearOf(FIRST_UNAMBIGUOUS_SAVE_DAY)}, ` +
        `so the gate's day (${isoOf(FIRST_UNAMBIGUOUS_SAVE_DAY)}) is no longer in SEED_BUILD_YEAR (${SEED_BUILD_YEAR}). ` +
        'Roll it as a job, never a date bump (the register\'s build-year-roll entry): SEED_BUILD_YEAR in ' +
        'src/ui/devSeeds.ts; every seed\'s birth years with it (the same people); the outcome pins the roll ' +
        'moves; and the year literals in e2e/rc-screens.spec.ts.',
    ).toBe(SEED_BUILD_YEAR)
    expect(GATE_DAY, "the gate's day is the first unambiguous save day, read, never typed").toBe(FIRST_UNAMBIGUOUS_SAVE_DAY)
  })

  it('the yearly return is the same calendar date one year after the gate\'s day (see also the "not sure" seeds below)', () => {
    const [y, md] = [isoOf(GATE_DAY).slice(0, 4), isoOf(GATE_DAY).slice(4)]
    // An independent route to the same day: the ISO date with its year bumped (29 February excepted —
    // the doctor's docblock rolls it to 1 March; the gate's day is not one).
    expect(md, 'the gate\'s day is a 29 February — this route cannot say which day follows').not.toBe('-02-29')
    expect(isoOf(RETURN_DAY)).toBe(`${Number(y) + 1}${md}`)
    expect(yearOf(RETURN_DAY)).toBe(SEED_BUILD_YEAR + 1)
  })
})

/**
 * THE "NOT SURE" EXTRAS SEEDS (the one-frame composites plan's U2, KTD5): `patypical` and `failingtypical`
 * are their bases with every person answering "not sure" on Medicare extras, the answer the intake writes
 * (`{ kind: 'typical', adoptionVintage }`), never a stripped field (a pre-extras save, which adds a gate
 * line). The sweep above proves each engine-accepted; these arms prove the answer, its round trip, the
 * staleness silence of a fresh save (with the clock firing on a moved vintage as its control, insight 103)
 * and each verdict, pinned as the engine found it. The rung-3 key council's three "not sure" bases
 * (`wf_540221e4-42d`: `surplustypical`, `offtracktypical`, `pafailingtypical`) ride the same arms, each beside the
 * one other field its docblock names (the spend, the state), written here from the base, never read off the seed.
 */
describe('the "not sure" Medicare-extras seeds (the composites plan\'s U2, and the rung-3 key council\'s plants)', () => {
  const TYPICAL = [
    ['patypical', 'pa', {}],
    ['failingtypical', 'failing', {}],
    ['surplustypical', 'surplus', {}],
    ['offtracktypical', 'retired', { annualSpendingReal: 8_500 * 12 }],
    ['pafailingtypical', 'failing', { retirementState: 'PA' }],
    // The frames-outside plan's U1: the Pennsylvania room plant, `surplustypical` in Pennsylvania.
    ['pasurplustypical', 'surplus', { retirementState: 'PA' }],
  ] as const
  const notSure = { kind: 'typical', adoptionVintage: medicareExtrasTypical.value.vintage } as const
  // A save "by this build" sits at or after the first unambiguous save day, never at the wall clock's today: on a ledger
  // row's ship day that is the ambiguous day and the gate speaks its nameless line (`FIRST_UNAMBIGUOUS_SAVE_DAY`'s
  // docblock — the date bomb the surtax build's row v13 tripped on its own ship day, 2026-11-29).
  const TODAY = Math.max(currentEpochDay(), FIRST_UNAMBIGUOUS_SAVE_DAY)

  for (const [key, base, also] of TYPICAL) {
    const named = Object.keys(also).length === 0 ? 'nothing else changed' : `only ${Object.keys(also).join(', ')} besides`
    it(`'${key}' is '${base}' with every person answering "not sure", ${named}`, () => {
      const { medicareExtrasByPerson: extras, ...rest } = DEV_SEEDS[key]
      const { medicareExtrasByPerson: _baseExtras, ...baseRest } = DEV_SEEDS[base]
      expect(extras).toEqual(DEV_SEEDS[base].people.map(() => notSure))
      expect(rest).toEqual({ ...baseRest, ...also })
      // Non-vacuity: each named change really differs from the base, so the spread above is not a no-op.
      for (const [field, value] of Object.entries(also)) expect(DEV_SEEDS[base][field as keyof ScenarioDraft], field).not.toEqual(value)
    })

    it(`'${key}' keeps the typical answer and its live vintage through the codec's round trip`, () => {
      const built = scenarioFromDraft(DEV_SEEDS[key])
      expect(built.ready, `${key} must be save-ready`).toBe(true)
      if (!built.ready) throw new Error('unreachable — asserted above')
      const round = decodeScenario(encodeScenario(built.scenario))
      expect(round.ok, `${key} must survive the codec`).toBe(true)
      if (!round.ok) throw new Error('unreachable — asserted above')
      expect(round.droppedAtoms).toEqual([])
      expect((round.scenario as CurrentScenario).medicareExtrasByPerson).toEqual(DEV_SEEDS[base].people.map(() => notSure))
    })

    it(`'${key}': a fresh save fires no staleness clock, and the same save under a moved extras vintage fires the extras-typical clock`, () => {
      const d = DEV_SEEDS[key]
      const minted = scenarioFromDraft(d)
      if (!minted.ready) throw new Error(`${key} must be save-ready`)
      const built = { ...minted, scenario: { ...minted.scenario, savedAt: Math.max(minted.scenario.savedAt ?? FIRST_UNAMBIGUOUS_SAVE_DAY, FIRST_UNAMBIGUOUS_SAVE_DAY) } }
      const exposure = exposureForDraft(d)
      const fresh = deriveStaleness(built.scenario, TODAY, exposure, { costStale: false, leftOverStale: false })
      expect(fresh.healthcare.movedClocks, `${key}: nothing moved at a fresh save`).toEqual([])
      expect(fresh.anyStale, `${key}: a fresh save speaks no gate line`).toBe(false)
      // The control: the clock is live for this household, so the silence above is the vintage matching.
      const hv = built.scenario.healthcareVintage
      expect(hv?.medicareExtrasTypicalVintage, 'the save stamps the extras vintage').toBe(medicareExtrasTypical.value.vintage)
      const moved: CurrentScenario = {
        ...built.scenario,
        healthcareVintage: { ...hv!, medicareExtrasTypicalVintage: 'an-extras-vintage-before-this-build' },
      }
      const aged = deriveStaleness(moved, TODAY, exposure, { costStale: false, leftOverStale: false })
      expect(aged.healthcare.movedClocks, `${key}: the typical answer is exposed, so a moved vintage fires`).toEqual(['extras-typical'])
    })
  }

  it("each verdict through the real engine, pinned as found: 'patypical' borderline, 'failingtypical' already-failing", () => {
    const verdict = (key: 'patypical' | 'failingtypical'): string => {
      const d = DEV_SEEDS[key]
      const params = buildSpineParams(d)
      expect(params, `${key}: buildSpineParams`).not.toBeNull()
      const wire = runEngine(params!, d.seed!)
      expect(wire.kind, `${key}: a resolved run`).toBe('resolved')
      if (wire.kind !== 'resolved') throw new Error('unreachable — asserted above')
      return wire.headline.outcomeState
    }
    // Found 2026-11-20: "not sure" funds the typical extras for both people, more than `pa`'s entered pair
    // ($220 + $0), and tips Pennsylvania from on-track to borderline: the "Borderline" face its plants carry.
    expect(verdict('patypical'), 'the typical extras tip pa (on-track) to borderline').toBe('borderline')
    expect(verdict('failingtypical')).toBe('already-failing')
  })

  // The rung-3 key council's four bases. The key reads the SHOWN direction, so each pins its direction beside its
  // state: the engine forks `rethink` from `trim` on the state (`buildDollar`, `src/engine/confidence.ts`), and a
  // drift that moved one across would re-aim the plant at a different edge of the key.
  it("the council's bases through the real engine, pinned as found: room, trim and two rethinks", () => {
    const reading = (key: 'surplustypical' | 'offtracktypical' | 'pafailingtypical' | 'failingentered') => {
      const d = DEV_SEEDS[key]
      const params = buildSpineParams(d)
      expect(params, `${key}: buildSpineParams`).not.toBeNull()
      const wire = runEngine(params!, d.seed!)
      expect(wire.kind, `${key}: a resolved run`).toBe('resolved')
      if (wire.kind !== 'resolved') throw new Error('unreachable — asserted above')
      return { state: wire.headline.outcomeState, direction: wire.dollar.direction }
    }
    // Found 2026-11-21 (b9-8), before any pin was typed.
    expect(reading('surplustypical'), '"Well on track" with room to spend').toEqual({ state: 'over-funded', direction: 'room' })
    expect(reading('offtracktypical'), 'the one off-track seed, its clause a trim').toEqual({ state: 'off-track', direction: 'trim' })
    expect(reading('pafailingtypical'), "Pennsylvania's exemptions leave it short").toEqual({ state: 'already-failing', direction: 'rethink' })
    expect(reading('failingentered'), 'the entered answer leaves it short').toEqual({ state: 'already-failing', direction: 'rethink' })
  })

  it("'failingentered' is 'failing' with 'retired''s entered extras answer, and nothing else changed", () => {
    const { medicareExtrasByPerson: extras, ...rest } = DEV_SEEDS.failingentered
    expect(extras).toEqual([{ kind: 'entered', monthly: 220 }, { kind: 'none' }])
    expect(extras).toEqual(DEV_SEEDS.retired.medicareExtrasByPerson)
    expect(DEV_SEEDS.failing.medicareExtrasByPerson, '`failing` itself answers nothing (the control)').toBeUndefined()
    expect(rest).toEqual(DEV_SEEDS.failing)
  })
})

/**
 * THE WIDEST PLANTS (the frames-outside plan's U1, KTD2 to KTD4 and KTD12): `failingwidest` (class B's widest),
 * `surpluswidest` (class A's widest) and the Pennsylvania room plant `pasurplustypical` (whose "not sure" arms ride the
 * TYPICAL list above). LEGAL means intake-legal with every rule's fields touched, engine-accepted, inside the design
 * ceiling, and saveable (KTD2, KTD4). `validateDraft` reports only violations on touched fields and its rule list is not
 * exported, so the touched set is built by hand and named here; planted counter-cases prove it reads each family a plant
 * could break: the household's survivor share, a person's benefit base, an income stream's shares, the spend's period.
 * Every expected width derives from `SPENDING_CEILING_PER_MONTH` through the shipped formatters, never typed, so a moved
 * ceiling reds the width pins.
 */
describe("the widest plants (the frames-outside plan's U1)", () => {
  // `paofftrackone` (round 2 of the frames-outside build's review): the off-track class at its widest closed-axis members,
  // at today's figures, held to the same legality. b9-1: the review's remaining derived members' bases and A's relief
  // combination, held to it too.
  const PLANTS = [
    'failingwidest', 'surpluswidest', 'pasurplustypical', 'paofftrackone', 'pabudgetone', 'paone', 'pafailingone', 'surpluswidestrelief',
  ] as const
  const WIDEST = ['failingwidest', 'surpluswidest'] as const

  /** KTD2's named touched set: per person the retirement age, claim age, birth year and benefit base; the survivor
   *  share; the spend and its period confirmation; each person's Medicare extras figure; each account's contribution and
   *  employer match; each income stream's survivor, taxable, exclusion and cost-of-living fields; W's answer, amount
   *  and period. */
  const touchedFor = (d: ScenarioDraft): Set<string> =>
    new Set([
      ...d.people.flatMap((_, i) => ['retirementAge', 'socialSecurityClaimAge', 'birthYear', 'pia'].map((f) => personField(i, f))),
      'survivorSpendingRatio',
      'annualSpendingReal',
      'spendEntryPeriod',
      ...d.people.map((_, i) => `medicareExtrasByPerson.${i}.monthly`),
      ...d.enteredAccounts.flatMap((_, i) => ['annualContribution', 'employerMatchAnnual'].map((f) => accountField(i, f))),
      ...d.incomeStreams.flatMap((_, i) => ['survivorPct', 'taxableFraction', 'exclusionFraction', 'colaPct'].map((f) => incomeField(i, f))),
      WORKING_COST_ANSWER_FIELD,
      WORKING_COST_FIELD,
      WORKING_COST_PERIOD_FIELD,
    ])
  const rulesFired = (d: ScenarioDraft, touched: ReadonlySet<string> = touchedFor(d)): string[] =>
    validateDraft(d, touched).map((v) => v.rule)

  const run = (d: ScenarioDraft) => {
    const params = buildSpineParams(d)
    if (params === null) throw new Error('not a spine household')
    const wire = runEngine(params, d.seed!, { survivorConditioned: true })
    if (wire.kind !== 'resolved') throw new Error(`the run did not resolve: ${wire.kind}`)
    return wire
  }

  /** The largest monthly figure the ceiling holds, as shown: the ceiling less one display step, through the shipped
   *  formatter. Its length is every monthly figure's widest width under the ceiling (tabular numerals). */
  const WIDEST_MONTHLY = SPENDING_CEILING_PER_MONTH - PER_MONTH_DISPLAY_STEP
  const WIDEST_SHOWN = formatPerMonth(WIDEST_MONTHLY)
  /** The household's own monthly figures as the frame shows them: the spend, the survivor's spend, the step-down. */
  const shownMonthly = (d: ScenarioDraft) => {
    const reading = run(d).survivorReading
    if (reading?.spendingBasis === undefined) throw new Error('no survivor reading with its spending basis')
    return {
      spend: formatPerMonth(d.annualSpendingReal! / 12),
      survivor: formatPerMonth(reading.spendingBasis.survivorMonthlyReal),
      stepDown: formatPerMonth(reading.incomeStepDownMonthlyReal),
    }
  }
  const insideCeiling = (figures: Record<string, string>): boolean =>
    Object.values(figures).every((f) => Number(f.replace(/,/g, '')) <= WIDEST_MONTHLY)
  /** The figure the room clause's reserved sentence quotes, through the shipped `reserveClauseFor`. */
  const reserveFigure = (monthly: number): string => {
    const clause = reserveClauseFor({ outcomeState: 'over-funded', xOfTen: 9, spendPerMonthReal: monthly, direction: 'room' })
    const figure = /At about \$([\d,]+) a month/.exec(clause ?? '')?.[1]
    if (figure === undefined) throw new Error(`no figure in the reserved sentence: ${clause}`)
    return figure
  }

  for (const key of PLANTS) {
    it(`'${key}' passes every sanity rule with every rule's fields touched, the engine accepts it, and it saves`, () => {
      const d = DEV_SEEDS[key]
      expect(rulesFired(d), `${key}: the sanity rules`).toEqual([])
      const params = buildSpineParams(d)
      expect(params, `${key}: a spine household`).not.toBeNull()
      expect(validateParams(params!), `${key}: the engine accepts it`).toBeNull()
      const built = scenarioFromDraft(d)
      expect(built.ready, `${key}: save-ready`).toBe(true)
      if (!built.ready) throw new Error('unreachable — asserted above')
      const round = decodeScenario(encodeScenario(built.scenario))
      expect(round.ok, `${key}: it survives the codec`).toBe(true)
      if (!round.ok) throw new Error('unreachable — asserted above')
      expect(round.droppedAtoms).toEqual([])
    })
  }

  it("the touched set reads each family: planted counter-cases on a copy of 'failingwidest', each refused by exactly its own rule", () => {
    const d = DEV_SEEDS.failingwidest
    const [p0, p1] = d.people
    const [s0, s1] = d.incomeStreams
    if (s0 === undefined || s1 === undefined || s0.type !== 'annuity' || s0.qualified) throw new Error('the plant carries two non-qualified annuities')
    expect(rulesFired({ ...d, survivorSpendingRatio: 2 })).toEqual(['survivor-ratio-ceiling'])
    expect(rulesFired({ ...d, people: [{ ...p0, pia: PIA_CEILING_ANNUAL + 1 }, p1] })).toEqual(['pia-over-ceiling'])
    expect(rulesFired({ ...d, incomeStreams: [{ ...s0, exclusionFraction: 1.5 }, s1] })).toEqual(['income-exclusion-range'])
    const pension = {
      ownerIndex: s0.ownerIndex,
      annualRealToday: s0.annualRealToday,
      startAge: s0.startAge,
      colaMode: s0.colaMode,
      survivorPct: s0.survivorPct,
      type: 'pension' as const,
      taxableFraction: 1.5,
    }
    expect(rulesFired({ ...d, incomeStreams: [pension, s1] })).toEqual(['income-taxable-range'])
    const unconfirmed = touchedFor(d)
    unconfirmed.delete('spendEntryPeriod')
    expect(rulesFired(d, unconfirmed), 'the period confirmation is in the set').toEqual(['spend-period-unconfirmed'])
  })

  it('each verdict and direction through the real engine, pinned as found, and the combination U1 picked', () => {
    // Found 2026-11-21 (b9-3), before any pin was typed.
    const b = run(DEV_SEEDS.failingwidest)
    expect({ state: b.headline.outcomeState, direction: b.dollar.direction }).toEqual({ state: 'already-failing', direction: 'rethink' })
    expect(floorRelief(b.headline, b.floorReading, 0), "B's widest renders the relief combination").not.toBeNull()
    const a = run(DEV_SEEDS.surpluswidest)
    expect({ state: a.headline.outcomeState, direction: a.dollar.direction }).toEqual({ state: 'over-funded', direction: 'room' })
    expect(a.floorReading, "A's widest carries no budget, so no essentials card: the inline combination").toBeUndefined()
    const pa = run(DEV_SEEDS.pasurplustypical)
    expect({ state: pa.headline.outcomeState, direction: pa.dollar.direction }).toEqual({ state: 'over-funded', direction: 'room' })
  }, 60_000)

  it("each widest plant's monthly figures sit inside the ceiling at the ceiling's widest width, and A's reserve at its widest", () => {
    for (const key of WIDEST) {
      const figures = shownMonthly(DEV_SEEDS[key])
      expect(insideCeiling(figures), `${key}: ${JSON.stringify(figures)}`).toBe(true)
      for (const [name, figure] of Object.entries(figures)) expect(figure, `${key}: the ${name} figure`).toHaveLength(WIDEST_SHOWN.length)
    }
    expect(shownMonthly(DEV_SEEDS.failingwidest).spend, "B spends the ceiling's largest shown figure").toBe(WIDEST_SHOWN)
    // A's room clause, while its figure is worked out, reserves the sentence at three times the spend: as wide as that
    // figure gets under the ceiling, and wider than any monthly figure.
    const aReserve = reserveFigure(DEV_SEEDS.surpluswidest.annualSpendingReal! / 12)
    expect(aReserve).toHaveLength(reserveFigure(WIDEST_MONTHLY).length)
    expect(aReserve.length).toBeGreaterThan(WIDEST_SHOWN.length)
  }, 60_000)

  it("a copy of 'failingwidest' spending above the ceiling fails the ceiling pin, and so does a copy whose step-down shows above it", () => {
    const d = DEV_SEEDS.failingwidest
    const [essentials, travel] = d.budget!
    const stepAYear = PER_MONTH_DISPLAY_STEP * 12
    const overSpend: ScenarioDraft = {
      ...d,
      budget: [essentials!, { ...travel!, annualAmountReal: travel!.annualAmountReal + stepAYear }],
      annualSpendingReal: d.annualSpendingReal! + stepAYear,
    }
    const spendFigures = shownMonthly(overSpend)
    expect(spendFigures.spend, 'one step over shows the ceiling itself').toBe(formatPerMonth(SPENDING_CEILING_PER_MONTH))
    expect(insideCeiling(spendFigures)).toBe(false)
    const overStepDown: ScenarioDraft = { ...d, incomeStreams: d.incomeStreams.map((s) => ({ ...s, annualRealToday: SPENDING_CEILING_PER_MONTH * 12 })) }
    const stepDownFigures = shownMonthly(overStepDown)
    expect(Number(stepDownFigures.stepDown.replace(/,/g, '')), 'the step-down shows above the ceiling').toBeGreaterThan(WIDEST_MONTHLY)
    expect(insideCeiling(stepDownFigures)).toBe(false)
  }, 60_000)

  it('each widest plant differs from its base only in the fields its docblock names, and each named field differs', () => {
    const cases = [
      ['failingwidest', 'pafailingtypical', ['people', 'medicareExtrasByPerson', 'enteredAccounts', 'incomeStreams', 'budget', 'annualSpendingReal']],
      ['surpluswidest', 'pasurplustypical', ['people', 'medicareExtrasByPerson', 'incomeStreams', 'annualSpendingReal']],
      ['paofftrackone', 'offtracktypical', ['retirementState', 'people', 'medicareExtrasByPerson']],
      ['pabudgetone', 'budget', ['retirementState', 'people', 'medicareExtrasByPerson']],
      ['paone', 'patypical', ['people', 'medicareExtrasByPerson']],
      ['pafailingone', 'pafailingtypical', ['people', 'medicareExtrasByPerson']],
      ['surpluswidestrelief', 'surpluswidest', ['budget']],
    ] as const
    for (const [key, base, named] of cases) {
      const plant: Record<string, unknown> = { ...DEV_SEEDS[key] }
      const from: Record<string, unknown> = { ...DEV_SEEDS[base] }
      const others = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => !(named as readonly string[]).includes(k)))
      expect(others(plant), `${key}: everything else is ${base}'s`).toEqual(others(from))
      for (const field of named) expect(plant[field], `${key}.${field} differs from ${base}`).not.toEqual(from[field])
      // Within `people`, only person 0's name moved.
      const nameless = (d: ScenarioDraft) => d.people.map(({ name: _name, ...rest }) => rest)
      expect(nameless(DEV_SEEDS[key]), `${key}: the people, names aside`).toEqual(nameless(DEV_SEEDS[base]))
      expect(DEV_SEEDS[key].people[1]?.name).toBe(DEV_SEEDS[base].people[1]?.name)
    }
    // B's one account: its balance only (its kind and blend kept, so the doors stay the class's own).
    const balanceless = (d: ScenarioDraft) => d.enteredAccounts.map(({ valueToday: _v, ...rest }) => rest)
    expect(balanceless(DEV_SEEDS.failingwidest)).toEqual(balanceless(DEV_SEEDS.pafailingtypical))
  })

  it("'paofftrackone' through the real engine, pinned as found: off-track, its clause a trim, one person at the name ceiling alone on typical", () => {
    const d = DEV_SEEDS.paofftrackone
    const wire = run(d)
    expect({ state: wire.headline.outcomeState, direction: wire.dollar.direction }, 'off-track in Pennsylvania, as offtracktypical').toEqual({
      state: 'off-track',
      direction: 'trim',
    })
    expect(d.people[0]?.name?.length, 'person 0 named at the name ceiling').toBe(NAME_CEILING)
    expect(d.medicareExtrasByPerson?.map((e) => e.kind), 'person 0 alone on "not sure", person 1 affirmed $0').toEqual(['typical', 'none'])
  })

  it("the review's remaining derived members' bases and A's relief combination through the real engine, pinned as found", () => {
    const reading = (key: 'pabudgetone' | 'paone' | 'pafailingone' | 'surpluswidestrelief') => {
      const d = DEV_SEEDS[key]
      expect(d.people[0]?.name?.length, `${key}: person 0 named at the name ceiling`).toBe(NAME_CEILING)
      expect(d.medicareExtrasByPerson?.map((e) => e.kind), `${key}: person 0 alone on "not sure", person 1 affirmed $0`).toEqual(['typical', 'none'])
      expect(d.retirementState, `${key}: Pennsylvania's clause`).toBe('PA')
      const wire = run(d)
      return {
        state: wire.headline.outcomeState,
        direction: wire.dollar.direction,
        relief: floorRelief(wire.headline, wire.floorReading, 0) !== null,
      }
    }
    // Found 2026-11-22 (b9-1), before any pin was typed.
    expect(reading('pabudgetone'), "budget's own face: Borderline over its essentials card").toEqual({
      state: 'borderline',
      direction: 'on-the-line',
      relief: true,
    })
    // ⚑ The one-person form lifts `patypical` across the edge (one person's typical figure less to fund); the direction,
    // which the plan's classes key on, is unchanged.
    expect(reading('paone'), 'patypical reads borderline; affirming person 1 at $0 reads on-track').toEqual({
      state: 'on-track',
      direction: 'on-the-line',
      relief: false,
    })
    expect(reading('pafailingone'), "pafailingtypical's face").toEqual({ state: 'already-failing', direction: 'rethink', relief: false })
    // U1's A relief reading said "On track" too (the composites README's b9-3 section, `zzarelief`).
    expect(reading('surpluswidestrelief'), "A's relief combination: the essentials card over the folded survivor card").toEqual({
      state: 'on-track',
      direction: 'room',
      relief: true,
    })
  }, 60_000)

  it("each widest plant's one name is exactly the name ceiling, and the residual's one typical sentence names it", () => {
    for (const key of WIDEST) {
      const d = DEV_SEEDS[key]
      const name = d.people[0]!.name!
      expect(name, `${key}: a real-looking name at the ceiling`).toHaveLength(NAME_CEILING)
      expect(d.medicareExtrasByPerson?.map((e) => e.kind), `${key}: one person alone on "not sure"`).toEqual(['typical', 'none'])
      const note = composeMedicareExtrasTypicalNote(medicareExtrasDisclosureView(d))
      const figure = /about \$([\d,]+) a month/.exec(note ?? '')?.[1]
      expect(figure, `${key}: the typical figure`).toBeDefined()
      expect(note, `${key}: the one-person sentence`).toBe(slots.medicareExtrasTypicalOne(name, figure!))
    }
  })
})

/**
 * The dev-seed validity proof (the SAME render-anchor coupling intakeMap.test.ts
 * pins): a seed jumps straight to `phase='result'`, so it MUST build params the
 * REAL engine validator accepts — otherwise the seed lands on an indeterminate /
 * input-failure screen instead of the worded answer it exists to reach. Proven
 * against `validateParams`, not the seed's own formula (DND 012 spirit).
 */
describe('dev seeds reach a worded (engine-accepted) answer', () => {
  // EVERY registered seed (not just the original two) must build engine-accepted params — a seed that
  // doesn't lands on an indeterminate/input-failure screen instead of the worded answer + band it
  // exists to cold-read. Iterating the registry auto-covers every seed added later (D2d added the
  // `borderline` spine + `dateborder` date seeds for the two-pane honesty cold-read).
  /** The seeds that exist to reach an honest REFUSAL rather than a worded answer, each mapped to
   *  the fact that must refuse it. They are exempt from the acceptance law above — and NOT
   *  silently: the battery below asserts each one refuses, for the named reason, and that the
   *  refusal is `unrepresentable` (an "absent" refusal here would mean the seed is merely
   *  under-filled, i.e. a broken seed wearing an exemption). A skip-list with no counter-assertion
   *  is how a broken seed hides, so this map is the assertion's SOURCE, never a bypass. */
  const REFUSAL_SEEDS: Partial<Record<keyof typeof DEV_SEEDS, string>> = {
    datehsas: 'kindHsaBothSpouses',
  }

  for (const [key, d] of Object.entries(DEV_SEEDS)) {
    const refusedBy = REFUSAL_SEEDS[key as keyof typeof DEV_SEEDS]
    if (refusedBy !== undefined) {
      it(`'${key}' refuses honestly — '${refusedBy}', as an unrepresentable shape`, () => {
        const facts = missingRequiredFacts(d)
        const fact = facts.find((m) => m.labelKey === refusedBy)
        expect(fact, `${key}: must be refused by ${refusedBy}`).toBeDefined()
        expect(fact?.kind, `${key}: a refusal seed must not read as merely under-filled`).toBe(
          'unrepresentable',
        )
        // Exactly the intended refusal — a second unrelated gap would mean the seed is broken and
        // its refusal is being reached for the wrong reason (the vacuous-green shape).
        expect(facts.map((m) => m.labelKey), `${key}: no incidental gaps`).toEqual([refusedBy])
        expect(buildDateInput(d), `${key}: no date may be built`).toBeNull()
      })
      continue
    }
    it(`'${key}' builds input the engine validator accepts`, () => {
      expect(missingRequiredFacts(d), `${key}: missing required facts`).toEqual([])
      if (isDateRoute(d)) {
        // Date route: EVERY candidate offset must validate (the all-or-nothing sweep, dateSearch.ts).
        const input = buildDateInput(d)
        expect(input, `${key}: buildDateInput`).not.toBeNull()
        for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y += 1) {
          expect(
            validateParams(buildCandidateParams(input!, y, DATE_SEARCH_PATHS.provisional)),
            `${key}: candidate Y=${y}`,
          ).toBeNull()
        }
      } else {
        const params = buildSpineParams(d)
        expect(params, `${key}: buildSpineParams`).not.toBeNull()
        expect(validateParams(params!), `${key}: spine params`).toBeNull() // accepted — no UI/engine drift
      }
    })
  }

  // Pin the routing of the two foundational seeds explicitly (a regression in isDateRoute would
  // silently send a seed down the wrong surface even while its params still validate).
  it('routes the foundational seeds correctly (retired → spine, date → date)', () => {
    expect(isDateRoute(DEV_SEEDS.retired)).toBe(false)
    expect(isDateRoute(DEV_SEEDS.date)).toBe(true)
  })

  // The 'failing' seed exists to cold-read the figure-LESS already-failing "rethink" clause
  // (Council 2026-06-29). Validator-acceptance (above) only proves it reaches a worded answer — pin
  // the OUTCOME against the REAL engine so a parameter drift can't quietly slide it to off-track (the
  // reworded trim clause) and strand the cold-read. Proven, not believed (manifesto).
  it("'failing' lands already-failing through the real engine (the rethink-clause cold-read seed actually fails)", () => {
    const d = DEV_SEEDS.failing
    const params = buildSpineParams(d)
    expect(params, 'failing: buildSpineParams').not.toBeNull()
    const wire = runEngine(params!, d.seed!)
    expect(wire.kind, 'failing: a feasible, resolved run (not infeasible/error)').toBe('resolved')
    if (wire.kind !== 'resolved') return
    expect(wire.headline.outcomeState, 'survival ≈ 0 AND median depletion ≤ 2yr').toBe('already-failing')
    expect(wire.dollar.direction, 'already-failing forks to the figure-less rethink clause').toBe('rethink')
  })

  // The 'borderline' seed exists to cold-read the two-pane HONESTY render (D2d): a calm
  // "Borderline, 7 of 10" verdict beside a band whose lower percentiles descend to $0. Its
  // PURPOSE is the named state — the Medicare pricing unit (2026-07-10) proved the gap: the
  // seed drifted to off-track un-pinned and only `budget`'s pin said so. Pin the state
  // against the real engine (re-tune the account knob, don't loosen the pin — the budget
  // pin's own law).
  it("'borderline' lands borderline through the real engine (the two-pane honesty cold-read seed renders its named state)", () => {
    const d = DEV_SEEDS.borderline
    const params = buildSpineParams(d)
    expect(params, 'borderline: buildSpineParams').not.toBeNull()
    const wire = runEngine(params!, d.seed!)
    expect(wire.kind, 'borderline: a feasible, resolved run').toBe('resolved')
    if (wire.kind !== 'resolved') return
    expect(wire.headline.outcomeState, 'the named state IS the purpose').toBe('borderline')
  })

  // The U9b 'budget' seed exists to cold-read the TWO-TIER relief line (council 2026-07-02 Q2).
  // Pin the ARM against the real engine: the full track must stay a scared-but-honest borderline 7 of 10
  // while the essentials floor reads on track at 9 of 10 (over-funded until 2026-12-19, when medical costs
  // began to outgrow prices; the line needs two different readings, never that one). If a constants or
  // engine change moves either reading, the seed no longer drives the surface it exists for, and
  // this test says so (re-tune the lines, don't loosen the pin).
  it("'budget' lands the two-tier relief through the real engine (borderline full track, on-track floor)", () => {
    const d = DEV_SEEDS.budget
    const params = buildSpineParams(d)
    expect(params, 'budget: buildSpineParams').not.toBeNull()
    const wire = runEngine(params!, d.seed!)
    expect(wire.kind, 'budget: a feasible, resolved run').toBe('resolved')
    if (wire.kind !== 'resolved') return
    expect(wire.floorReading, 'a budget run must carry the floor reading').toBeDefined()
    expect([wire.headline.outcomeState, wire.headline.xOfTen.value], 'the full track: scared-but-honest').toEqual(['borderline', 7])
    expect([wire.floorReading!.outcomeState, wire.floorReading!.xOfTen.value], 'the essentials floor: the relief').toEqual(['on-track', 9])
    expect(
      floorRelief(wire.headline, wire.floorReading, 0),
      'the relief gate must EARN the subordinate line (no degenerate collapse)',
    ).not.toBeNull()
  })

  // The U11 'health' seed exists to cold-read the FULL Healthcare sheet on the spine route:
  // a retired pre-65 couple whose headline run emits the per-year healthReadout series. Pin
  // the OUTCOME against the real engine: the run resolves, the series rides the wire, year 0
  // is a PRICED marketplace year with a REAL net premium, and the door predicate holds — so the sheet this seed exists
  // to drive actually opens with its empirical lines populated. Proven, not believed (manifesto).
  // 2026-12-02 (the yearly yield build's U4): the brokerage account's yearly yield puts year 0 over the cliff on (nearly)
  // every path, so the whole enrolled premium is paid (the seed's docblock); the subsidy-retained witness is `healthss`,
  // re-tuned under the cliff, below.
  it("'health' lands a resolved spine answer CARRYING the per-year healthReadout series (priced year 0, real net premium)", () => {
    const d = DEV_SEEDS.health
    expect(isDateRoute(d), 'health: the spine route (all retired)').toBe(false)
    expect(healthcarePriced(d), 'health: the Healthcare door predicate holds').toBe(true)
    const params = buildSpineParams(d)
    expect(params, 'health: buildSpineParams').not.toBeNull()
    const wire = runEngine(params!, d.seed!, { healthReadout: true })
    expect(wire.kind, 'health: a feasible, resolved run').toBe('resolved')
    if (wire.kind !== 'resolved') return
    expect(wire.healthReadout, 'the series must ride the wire').toBeDefined()
    const year0 = wire.healthReadout!.byYear[0]!
    expect(year0.acaPricedFraction, 'year 0 prices the marketplace for (nearly) every path').toBeGreaterThan(0.9)
    expect(year0.acaNetPremiumP50, 'a real premium was paid').toBeGreaterThan(0)
    expect(year0.overCliffFraction, 'the yield puts year 0 over the cliff on (nearly) every path').toBeGreaterThan(0.9)
    expect(year0.acaNetPremiumP50, 'past the cliff the whole enrolled premium is paid').toBeCloseTo(1_600 * 12, 6)
    expect(year0.acaMagiP50, 'the shadow-rate anchor is live').toBeGreaterThan(0)
    // `healthss` keeps the subsidy under the cliff (its re-tune, 2026-12-02): a real subsidy retained.
    const ss = runEngine(buildSpineParams(DEV_SEEDS.healthss)!, DEV_SEEDS.healthss.seed!, { healthReadout: true })
    if (ss.kind !== 'resolved') throw new Error('healthss: not resolved')
    const ss0 = ss.healthReadout!.byYear[0]!
    expect(ss0.acaNetPremiumP50, 'healthss: a real premium was paid').toBeGreaterThan(0)
    expect(ss0.acaNetPremiumP50, 'healthss: a real subsidy was retained (under the enrolled total)').toBeLessThan(1_600 * 12)
  })

  // P3·U11 follow-up — the 'date65' seed is the ALL-65+ STILL-WORKING date-route drive for the
  // priced-Medicare disclosure (insight 080). Pin what the disclosure keys off: it date-ROUTES (Alex
  // still working), reads healthcarePriced FALSE (no pre-65 member ⇒ no ACA door for the residual to
  // defer to) yet prices Medicare STRUCTURALLY on the date route, and crowns a real date so the fit
  // arm's floor band + odds ladder actually render (a no-date hero would mount neither). The retired
  // age-predicate called this exact household "Medicare not priced" — this seed proves the fix live.
  it("'date65' date-routes an all-65+ still-working household with NO ACA door, and crowns a real date (the fit-arm drive)", async () => {
    const d = DEV_SEEDS.date65
    expect(isDateRoute(d), 'date65: one member still working ⇒ the date route').toBe(true)
    expect(healthcarePriced(d), 'date65: no pre-65 member ⇒ no ACA door').toBe(false)
    const input = buildDateInput(d)
    expect(input, 'date65: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, d.seed!, { tier: 'provisional' })
    expect(out.kind, 'date65: a dates outcome').toBe('dates')
    if (out.kind !== 'dates') return
    // The hero (lifestyle) track crowns a real date — so the ladder + floor band mount for the fit arm.
    expect(['confirmed-date', 'window-edge-unconfirmed'], 'lifestyle crowned (the hero is dated)').toContain(
      out.lifestyle.kind,
    )
  }, 120_000)

  // Health cover before 65 (2026-12-24): the two seeds on something other than the plain marketplace answer.
  it("'datesolo' answers, with no date in the window: `date`'s odds when they stop today, lower at every later stop, where Sam's own premium was charged while Alex worked", async () => {
    const curveOf = async (key: 'date' | 'datesolo') => {
      const out = await runDateSearch(buildDateInput(DEV_SEEDS[key])!, DEV_SEEDS[key].seed!, { tier: 'provisional' })
      if (out.kind !== 'dates') throw new Error(`${key}: no dates outcome`)
      return { kind: out.lifestyle.kind, odds: out.lifestyle.curve.map((c) => c.survivalFraction) }
    }
    const [solo, both] = [await curveOf('datesolo'), await curveOf('date')]
    expect(solo.kind).toBe('no-date-in-window')
    expect(both.kind, 'the plan at work covers them both').toBe('window-edge-unconfirmed')
    expect(solo.odds).toHaveLength(DATE_OFFSET_WINDOW_TOP + 1)
    expect(solo.odds[0], 'nobody works: the two households are one').toBe(both.odds[0])
    for (let y = 1; y <= DATE_OFFSET_WINDOW_TOP; y++) expect(solo.odds[y]!, `stop in ${y}`).toBeLessThan(both.odds[y]!)
    // Pinned as found (2,000 futures), with deaths before 65: 85.45% at the last stop tested, against `date`'s 86.65%.
    expect([solo.odds.at(-1), both.odds.at(-1)]).toEqual([0.8545, 0.8665])
  }, 240_000)

  it("'healthcobra' lands a resolved spine answer: both off the marketplace for two years, at full price; then Alex on it with a discount, Sam's own price beside it", () => {
    const d = DEV_SEEDS.healthcobra
    expect(isDateRoute(d)).toBe(false)
    expect(healthcarePriced(d)).toBe(true)
    const wire = runEngine(buildSpineParams(d)!, d.seed!, { healthReadout: true })
    if (wire.kind !== 'resolved') throw new Error('healthcobra: not resolved')
    const { byYear, byPerson } = wire.healthReadout!
    // $950 and $420 a month, whole: no discount reaches either plan.
    expect(byYear[0]!.acaNetPremiumP50).toBeCloseTo((950 + 420) * 12, 6)
    // Alex alone is on the marketplace, so a year with the discount is a year Alex is living: the life table's own odds, on 2,000 futures.
    const alex = byPerson![0]!.years.map((y) => y.livingFraction)
    expect(byYear.slice(0, 7).map((y) => y.acaPricedFraction), 'the discount: only once COBRA is over, to Alex’s 65th').toEqual([0, 0, alex[2], alex[3], 0, 0, 0])
    for (const t of [2, 3]) expect(alex[t]!, `Alex living in year ${t}`).toBeCloseTo(survivalToYear({ sex: d.people[0].sex!, currentAge: d.people[0].currentAge! }, t), 2)
    expect(byPerson!.map((p) => p.years.slice(0, 7).map((y) => (y.otherFraction ?? 0) > 0)), 'another plan: Alex two years, Sam to 65').toEqual([
      [true, true, false, false, false, false, false],
      [true, true, true, true, true, true, false],
    ])
    expect(byPerson![0]!.years.slice(0, 7).map((y) => y.marketplaceFraction)).toEqual([0, 0, alex[2], alex[3], 0, 0, 0])
  })

  // The U9b 'datesplit' seed exists to cold-read the floor/lifestyle SPLIT (council 2026-07-02 Q3):
  // both tracks dated, the floor EARLIER (the expected ordering — no R27 inversion note). Provisional
  // tier for suite speed; the wide crown gap makes the arm tier-robust — MEASURED 2026-07-31 through
  // the real search: floor 2 at BOTH tiers, lifestyle 10 provisional / 9 final, so `floor < lifestyle`
  // holds either way. (This comment used to read "≈1 vs ≈8 at design time"; both figures were stale and
  // matched nothing the engine returns. The arm only ever asserted the ORDERING, which is why nothing
  // caught them — the numbers lived in prose, never in an expectation.)
  it("'datesplit' lands a dated floor<lifestyle split through the real date search", async () => {
    const input = buildDateInput(DEV_SEEDS.datesplit)
    expect(input, 'datesplit: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, DEV_SEEDS.datesplit.seed!, { tier: 'provisional' })
    expect(out.kind, 'datesplit: a dates outcome').toBe('dates')
    if (out.kind !== 'dates') return
    const datedKinds = ['confirmed-date', 'window-edge-unconfirmed']
    expect(datedKinds, 'floor crowned').toContain(out.floor.kind)
    expect(datedKinds, 'lifestyle crowned').toContain(out.lifestyle.kind)
    if (!('offsetYears' in out.floor) || !('offsetYears' in out.lifestyle)) return
    expect(out.floor.offsetYears, 'floor strictly earlier').toBeLessThan(out.lifestyle.offsetYears)
    // THE CROWNS THEMSELVES, NOT JUST THEIR ORDER. Six prose copies of this pair were wrong for 22
    // engine commits — one labelled "Engine-proven" — precisely because the arm asserted an ORDERING
    // and a RANGE and never a VALUE. A figure that matters lives in an expectation or it drifts.
    // PROVISIONAL tier (2,000 paths): the coarser haircut errs later, so lifestyle crowns one year
    // LATER here than it does on the tier the live surface runs. See the final-tier arm below.
    expect(out.floor.offsetYears, 'provisional floor crown').toBe(2)
    expect(out.floor.kind, 'provisional floor kind').toBe('confirmed-date')
    expect(out.lifestyle.offsetYears, 'provisional lifestyle crown').toBe(10)
    expect(out.lifestyle.kind, 'provisional lifestyle kind — the weakest-evidence crown').toBe(
      'window-edge-unconfirmed',
    )
    const view = composeDateSplit(out.floor, out.lifestyle)
    expect(view.kind, 'the render composes a SPLIT, not the degenerate single date').toBe('split')
    if (view.kind !== 'split') return
    expect(view.inverted, 'the expected ordering must NOT cry the inversion note').toBe(false)
  }, 120_000)

  /**
   * THE TIER THE LIVE SURFACE ACTUALLY RUNS — and the tier no arm had ever pinned.
   *
   * `IntakeApp.tsx` awaits a provisional commit and THEN dispatches final, so the result screen
   * settles on FINAL (`Result.tsx`). Every existing datesplit arm runs `provisional` for suite
   * speed, which means the crowns a household actually reads were backed by nothing but a comment.
   *
   * The pair is the point: floor holds at 2 across both tiers, but lifestyle moves 10 → 9 AND its
   * kind strengthens `window-edge-unconfirmed` → `confirmed-date`. That difference is a live,
   * never-cold-read surface — during the reveal the edge hedge (`copy.dateWindowEdgeNote`) RENDERS
   * off the provisional reading and then WITHDRAWS when final lands, with no provisional marker on
   * the hero. Pinning both tiers here turns that transient from prose into a contract, so a re-tune
   * that quietly collapses or widens it fails in the suite instead of in front of a reader.
   *
   * The number is never optimistic in either direction: `dateSearch.ts:31` records that the coarse
   * haircut "errs later/conservative", so provisional shows the LATER date. The defect this pins is
   * REGISTER (a provisional reading rendered in the final register), never an over-promise.
   */
  it("'datesplit' at the FINAL tier — the crowns the live surface renders, and the edge hedge that withdraws", async () => {
    const input = buildDateInput(DEV_SEEDS.datesplit)
    expect(input, 'datesplit: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, DEV_SEEDS.datesplit.seed!, { tier: 'final' })
    expect(out.kind, 'datesplit: a dates outcome').toBe('dates')
    if (out.kind !== 'dates') return
    // THE KINDS ARE ASSERTED BEFORE THE NARROWING GUARD, DELIBERATELY (insight 029). An
    // `offsetYears`-absent crown would otherwise hit the `return` below and pass this arm GREEN
    // without evaluating a single crown — the arm would report that the live tier is pinned while
    // pinning nothing. Asserting the kinds first makes that state fail loudly, and a dated kind
    // carries `offsetYears` by construction, so the guard becomes type narrowing rather than a
    // silent exit.
    expect(out.floor.kind, 'final floor kind').toBe('confirmed-date')
    expect(
      out.lifestyle.kind,
      'final lifestyle kind — the hedge the provisional tier owed is DISCHARGED here, which is why ' +
        'it visibly withdraws mid-reveal',
    ).toBe('confirmed-date')
    if (!('offsetYears' in out.floor) || !('offsetYears' in out.lifestyle)) return
    expect(out.floor.offsetYears, 'the floor crown is TIER-ROBUST — 2 at both tiers').toBe(2)
    expect(out.lifestyle.offsetYears, 'final lifestyle crown — one year EARLIER than provisional').toBe(9)
  }, 300_000)

  // P3·U13 follow-up (the Caddie card-#4 unblock, 2026-07-10): the '?vault=datestale' AGED
  // plant — the datesplit household doctored 2 calendar years stale. The plant exists to render
  // the floor's ABOUT-NOW arm (`dateFloorCoveredNow`: the recomputed floor crown sits AT the
  // 2-year clock, 0 excluded — offset 0 short-circuits to the plain covered line)
  // beside a still-ANCHORED hero (the lifestyle crown beyond the window). Proven through the
  // REAL return chain — doctor → draftFromScenario → buildDateInput → the real date search —
  // so a drift in ANY link (a doctored shape the hydrator refuses; a crown shift out of the
  // window under the 2024 year-0 tax anchoring) fails HERE, not at his cold read. Provisional
  // tier for suite speed — the crown gap is tier-robust (MEASURED 2026-07-31: floor 2 at BOTH tiers,
  // lifestyle 10 provisional / 9 final). ⚠️ The floor sits EXACTLY ON the `<= ELAPSED_PLAN_YEARS`
  // boundary asserted below, not inside it: a re-tune pushing it to 3 kills this plant's whole reason
  // to exist. The hero's own arrived arm (`dateInYearsPast`) is not reachable from THIS base — but it
  // is no longer unmintable anywhere: U17 §S6 minted it on `dip` as `?vault=datearrived` (the
  // "NOT coherently mintable" line this comment used to cite was scoped to `datesplit` and read as
  // universal — see the plant registry's own 2026-07-27 correction).
  it("'datestale' (the aged datesplit plant) keeps the floor crown INSIDE the 2-year window and the lifestyle crown beyond it — the dateFloorCoveredNow + anchored-hero pair the plant exists to render", async () => {
    const built = scenarioFromDraft(DEV_SEEDS.datesplit)
    expect(built.ready, 'datesplit must be save-ready').toBe(true)
    if (!built.ready) return
    const TODAY = currentEpochDay()
    const aged = doctorStaleVault(built.scenario, TODAY)
    // Coherence pin (the first chair pass's own catch): the savedAt aging and the plan-anchor
    // aging must describe the SAME save moment — ~760 days ≈ the 2-calendar-year anchor delta.
    expect(aged.startCalendarYear).toBe(built.scenario.startCalendarYear - 2)
    expect(aged.savedAt).toBe(TODAY - 760)
    const rehydrated = draftFromScenario(aged)
    expect(rehydrated.ok, 'the hydrator must accept the doctored shape').toBe(true)
    if (!rehydrated.ok) return
    const input = buildDateInput(rehydrated.draft)
    expect(input, 'datestale: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, rehydrated.draft.seed!, { tier: 'provisional' })
    expect(out.kind, 'datestale: a dates outcome').toBe('dates')
    if (out.kind !== 'dates') return
    const datedKinds = ['confirmed-date', 'window-edge-unconfirmed']
    expect(datedKinds, 'floor crowned').toContain(out.floor.kind)
    expect(datedKinds, 'lifestyle crowned').toContain(out.lifestyle.kind)
    if (!('offsetYears' in out.floor) || !('offsetYears' in out.lifestyle)) return
    const ELAPSED_PLAN_YEARS = 2 // wall time − the doctored startCalendarYear
    expect(out.floor.offsetYears, 'floor crown must be > 0 (0 short-circuits past the arrived arms)').toBeGreaterThan(0)
    expect(out.floor.offsetYears, 'floor crown not past the clock → an arrived arm (dateFloorCoveredNow at 2, its measured offset)').toBeLessThanOrEqual(ELAPSED_PLAN_YEARS)
    expect(out.lifestyle.offsetYears, 'lifestyle crown BEYOND the window → the hero stays anchored, never arrived').toBeGreaterThan(ELAPSED_PLAN_YEARS)
  }, 120_000)

  // The U9b 'datemixed' seed exists to cold-read the MIXED arm (floor dated, lifestyle not within
  // the window — the words + how-close hero with the essentials-alone beat). The R27 INVERSION
  // (the datemixed band-pairing arm is added below — see 'the FLOOR-KEYED FALLBACK')
  // seed ('dateinvert') does NOT exist YET — and is now OWED rather than unreachable. ⚠️ CORRECTED
  // 2026-08-01 (086: the twin comment in devSeeds.ts moved in the same commit): this used to read
  // "unreachable in v1 … reactivates with U10's Roth conversions". U10 SHIPPED, so that trigger has
  // already fired. The pre-U10 impossibility probe is a dated record, not a standing bound — see
  // the corrected R27 NOTE in devSeeds.ts for what is hypothesis vs what is proven.
  it("'datemixed' lands floor-dated + lifestyle-no-date through the real date search", async () => {
    const input = buildDateInput(DEV_SEEDS.datemixed)
    expect(input, 'datemixed: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, DEV_SEEDS.datemixed.seed!, { tier: 'provisional' })
    expect(out.kind, 'datemixed: a dates outcome').toBe('dates')
    if (out.kind !== 'dates') return
    expect(['confirmed-date', 'window-edge-unconfirmed'], 'floor crowned').toContain(out.floor.kind)
    expect(out.lifestyle.kind, 'lifestyle must NOT crown inside the window').toBe('no-date-in-window')
    const view = composeDateSplit(out.floor, out.lifestyle)
    expect(view.kind, 'the render composes a SPLIT').toBe('split')
    if (view.kind !== 'split') return
    expect(view.inverted, 'floor-dated + lifestyle-no-date is the EXPECTED ordering, not R27').toBe(false)

    // ⚑ THE FLOOR-KEYED FALLBACK — the arm that did not exist, on the ONE household in the repo that
    // reaches it (council 2026-07-30). `datemixed` is the only shape whose lifestyle never crowns, so
    // it is the only live witness that the band falls back to the floor with ALL THREE fields on that
    // one track. Before this arm, nothing in the suite touched `out.band` on this shape at all.
    //
    // WHY IT MATTERS MORE THAN IT LOOKS: the measured worst case for keying the state and the fan to
    // different tracks here is an `on-track` tag over a median that flatlines to $0 (the full-track
    // terminal is $0 where the floor track holds ~$4.4M) — the honest tag vouching for a ruined
    // picture. And it would ship SILENTLY: `band.outcomeState` has no production reader today, so no
    // cold read, no fit arm and no a11y check can see it. A test is the only witness there is.
    expect(out.band, 'the floor crowned, so a band is emitted').toBeDefined()
    expect(out.band!.track, 'no lifestyle date in the window ⇒ the band falls back to the FLOOR').toBe('floor')
    // Step 6: the readings beside it ride the same decision: the essentials' run-outs, no health figures (the readout
    // watches the full-spending pass alone), and a survivor's essentials share well above the full budget's.
    expect(out.atDate!.track).toBe('floor')
    expect(out.atDate!.health).toBeUndefined()
    const lasting = out.atDate!.depletionYears.filter((y) => y === -1).length / out.atDate!.depletionYears.length
    expect(lasting, 'the essentials curve at that year').toBe(out.floor.curve[out.band!.offsetYears]!.survivalFraction)
    const left = out.survivorByOffset![out.band!.offsetYears]!
    expect(left.floor!.survivalFraction).toBeGreaterThan(left.lifestyle.survivalFraction + 0.3)
    expect(out.band!.offsetYears, 'the offset rides the same track as the tag').toBe(
      (out.floor as Extract<typeof out.floor, { offsetYears: number }>).offsetYears,
    )
    expect(
      ['on-track', 'over-funded'],
      'model.ts: a crowned band is on-track-or-better — never a fail state',
    ).toContain(out.band!.outcomeState)
  }, 120_000)

  // U10 — the 'dip' seed IS the hard pre-ship gate's engine half (council 2026-06-29): a REAL
  // engine-produced non-monotone lifestyle curve via the budget-collision channel (the go-go-years
  // travel window sliding across the absolute-year conversion window over the 400%-FPL cliff — the
  // mechanism record lives on the seed). The pin is EXACT (fixed seed ⇒ deterministic sweep): the
  // cleared-then-dipped offsets below a crown at 5 (it was [0,1,2] until 2026-12-19, when premium growth took the two
  // years that cleared by the least under the bar; the state the seed exists for, a year that clears and later ones that don't, holds; [0, 1] since deaths before 65
  // were counted, 2026-12-29, with [0] still at the final tier: more futures last when they stop at once), and the FLOOR track monotone (no dips)
  // — the lifestyle-specificity that proves the mechanism is the collision, not a portfolio artifact.
  // A drift here means the ENGINE changed under the gate's seed — stop and re-derive, never re-pin
  // blind (insight 025's reactivation discipline).
  it("'dip' lands a NON-MONOTONE dated lifestyle track (nm=[0, 1], crown@5) with a monotone floor through the real date search", async () => {
    const input = buildDateInput(DEV_SEEDS.dip)
    expect(input, 'dip: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, DEV_SEEDS.dip.seed!, { tier: 'provisional' })
    expect(out.kind, 'dip: a dates outcome').toBe('dates')
    if (out.kind !== 'dates') return
    expect(out.lifestyle.kind, 'lifestyle crowned (the ladder mounts on a dated hero)').toBe('confirmed-date')
    if (out.lifestyle.kind !== 'confirmed-date') return
    expect(out.lifestyle.offsetYears, 'the durable crown').toBe(5)
    expect(out.lifestyle.nonMonotoneOffsets, 'the cleared-then-dipped early offsets — the dip tell').toEqual([0, 1])
    expect(out.floor.kind, 'floor crowned').toBe('confirmed-date')
    if (out.floor.kind !== 'confirmed-date') return
    expect(out.floor.nonMonotoneOffsets, 'the floor NEVER dips — the collision is lifestyle-specific').toEqual([])
  }, 120_000)

  // U10 — the 'order' seed is the ONLY seed that drives the persisted 'custom' drawdown policy + an
  // explicit `drawdownOrder`. Its job is twofold: prove the order GOVERNS (not the inert single-pool
  // case), and survive the Save round-trip byte-faithfully (below). Here we pin the OUTCOME against
  // the real engine: the three-bucket household resolves tax-aware, and running the SAME household
  // `proportional` pays a visibly different lifetime tax — the order is not inert. An INEQUALITY, not
  // a hand-typed figure (a dev seed, not a golden): a constants/engine drift can move both sides, but
  // it can't make a Roth-first order and a pro-rata order pay the SAME lifetime tax on split buckets.
  it("'order' drives a GOVERNING custom drawdown order (custom ≠ proportional lifetime tax) through the real engine", () => {
    const d = DEV_SEEDS.order
    const custom = buildSpineParams(d)
    expect(custom, 'order: buildSpineParams').not.toBeNull()
    expect(custom!.drawdownPolicy, 'the seed carries the custom policy').toBe('custom')
    expect(custom!.drawdownOrder, 'the seed carries the explicit bucket order').toEqual(['roth', 'pretax', 'taxable'])

    const customWire = runEngine(custom!, d.seed!)
    expect(customWire.kind, 'order: a feasible, resolved run').toBe('resolved')
    if (customWire.kind !== 'resolved') return
    // Tax-aware means the overlay ran (the buckets are real) — the precondition for the order to
    // matter at all. A worded, confident answer (never the indeterminate input-failure screen).
    expect(customWire.taxAware, 'the run is tax-aware (buckets exist ⇒ the order can govern)').toBeDefined()
    expect(customWire.headline.outcomeState, 'order: a confident (worded) answer').not.toBe('indeterminate')

    // The SAME household, drawn PROPORTIONALLY (drop the order, name the pro-rata policy) on the SAME
    // seed = the same CRN paths, so any lifetime-tax difference is the sequencing choice ALONE.
    const { drawdownOrder: _dropped, ...rest } = custom!
    const proportional = { ...rest, drawdownPolicy: 'proportional' as const }
    const propWire = runEngine(proportional, d.seed!)
    expect(propWire.kind, 'order: the proportional control resolves too').toBe('resolved')
    if (propWire.kind !== 'resolved') return
    expect(propWire.taxAware, 'the proportional control is tax-aware too').toBeDefined()

    const sum = (a: Float64Array) => a.reduce((s, x) => s + x, 0)
    const customTax = sum(customWire.taxAware!.lifetimeTaxPaidReal)
    const propTax = sum(propWire.taxAware!.lifetimeTaxPaidReal)
    expect(customTax, 'the custom order changes lifetime tax vs proportional — it GOVERNS').not.toBe(propTax)
  })

  // U10 — THE ROUND-TRIP: the 'custom' policy + the exact drawdownOrder must survive
  // scenarioFromDraft (the SAME codec encode→decode the Save ceremony + `?vault=order` run) byte-
  // faithfully. The codec enforces the biconditional (order present iff policy 'custom'), so a decode
  // that silently decayed the policy to 'proportional' would DROP the order (and the biconditional
  // would reject the mismatched pair) — pinning both fields on the DECODED scenario proves neither
  // half can quietly rot. This is the verified-open gap: no prior seed exercised 'custom' here.
  it("'order' survives the Save round-trip with its custom policy + exact drawdown order intact", () => {
    const ready = scenarioFromDraft(DEV_SEEDS.order)
    expect(ready.ready, `order: scenarioFromDraft (${ready.ready ? '' : ready.detail})`).toBe(true)
    if (!ready.ready) return
    expect(ready.scenario.drawdownPolicy, 'the policy survives decode as custom').toBe('custom')
    expect(ready.scenario.drawdownOrder, 'the exact bucket order survives decode').toEqual([
      'roth',
      'pretax',
      'taxable',
    ])
  })
})

// ===========================================================================
// The state-carrying seed increment — the priced/answered state faces + the statestale gate.
// Every seed pins the PRODUCER'S OUTPUT (`pricedStateForRun`, insight 081 — never draft truthiness)
// PLUS the engine-proven relation to its state-absent twin (the `'order'` seed's inequality idiom —
// a dev seed pins RELATIONS the engine can't drift under, never a hand-typed golden dollar).
// ===========================================================================
describe('the state-tax seed faces (the state-carrying seed increment)', () => {
  const sumF64 = (a: Float64Array): number => a.reduce((s, x) => s + x, 0)
  const f64Equal = (a: Float64Array, b: Float64Array): boolean =>
    a.length === b.length && a.every((v, i) => v === b[i])

  /** The state-ABSENT twin — `retiredOnTrack` with NO retirementState (prices no state tax). Every
   *  state face is `{ ...retiredOnTrack, retirementState }`, so the twin is the exact same household
   *  minus the state term — any wire delta is the state overlay ALONE (same seed ⇒ same CRN paths). */
  const twinWire = () => {
    const w = runEngine(buildSpineParams(DEV_SEEDS.retired)!, DEV_SEEDS.retired.seed!)
    if (w.kind !== 'resolved') throw new Error('twin: expected a resolved wire')
    return w
  }
  const spineWire = (key: 'nc' | 'pa' | 'fl' | 'elsewhere') => {
    const d = DEV_SEEDS[key]
    const w = runEngine(buildSpineParams(d)!, d.seed!)
    if (w.kind !== 'resolved') throw new Error(`${key}: expected a resolved wire`)
    return w
  }

  // nc — the PRICED flagship. Pin `pricedStateForRun === 'NC'` (the producer's output) + the engine
  // INEQUALITY (NC prices a HIGHER lifetime tax than the twin: the flat rate taxes the pretax draw AND
  // the realized gains on the taxable bucket this household forms from reinvested RMD surplus) + the
  // engine-PROVEN outcomeState.
  //
  // ⚠️ THE BAND CROSSING IS GONE, AND IT WAS NOT A REGRESSION. Until 2026-08-02 the NC drag pushed
  // this household across the on-track edge to BORDERLINE (0.8425 vs the twin's 0.8585). S.L.
  // 2026-41 § 44.1(a) cut NC's 2027+ rate from the held-forward 3.99% to 3.49/3.24/2.99 — a real,
  // enacted tax cut — so the drag no longer reaches the edge and the household lands ON-TRACK.
  // The INEQUALITY below is the load-bearing pin and still bites; only its magnitude moved.
  //
  // The standing C3 law says "re-tune the account knob on drift, never loosen the pin" — but it
  // CANNOT be applied here, and that is deliberate, not laziness: `ncAffirmation` is a pure spread
  // of `retiredOnTrack` (devSeeds.ts) with ONE field changed, and this test's twin IS
  // `DEV_SEEDS.retired`. Giving `nc` its own accounts to force a crossing would destroy the
  // same-household-one-difference invariant that makes the twin comparison honest — a worse trade
  // than losing the crossing. Restoring a band-crossing state face needs a NEW purpose-built seed
  // with its own state-off twin; filed as a pilot fixture mint (register Tier 4), not silently invented here.
  it("'nc' prices NC and NC tax moves lifetime tax up — the drag no longer crosses the band (post S.L. 2026-41)", () => {
    expect(pricedStateForRun(DEV_SEEDS.nc)).toBe('NC')
    const twin = twinWire()
    const nc = spineWire('nc')
    expect(
      sumF64(nc.taxAware!.lifetimeTaxPaidReal),
      'NC prices a strictly HIGHER lifetime tax than the state-absent twin',
    ).toBeGreaterThan(sumF64(twin.taxAware!.lifetimeTaxPaidReal))
    expect(nc.headline.outcomeState, 'engine-proven: the cut NC schedule leaves this household on-track').toBe(
      'on-track',
    )
    expect(twin.headline.outcomeState, 'the twin (state-absent) is on-track too — NC no longer moves the band').toBe('on-track')
  })

  // healthnc — THE PRICED PRE-65 WITNESS (Card 4, the four-faces Caddie walk 2026-09-11). The
  // register's prescription named `datenc` as the "priced, pre-65" red-first target; `datenc`
  // spreads `stillWorkingAllMedicare` (66/65) — ALL-65+, so its clause already rode the residual.
  // No seed was both pre-65 AND priced, so the matrix's fourth cell had no live plant. `healthnc`
  // = the `health` household (61/59, ACA-priced, reaches the Healthcare door) in North Carolina:
  // the run prices NC (the producer's output), the door predicate holds, so the residual is
  // structurally WITHHELD — and the verdict's state clause must arrive by the standalone note.
  // Pinned at the seams the surfaces read (pricing facts, never ages): `pricedStateForRun` and
  // both inputs of `showMedicarePricedNote`. The twin is `health` itself (one field changed).
  it("'healthnc' prices NC on a household whose residual is WITHHELD (pre-65, the Healthcare door) — the standalone-note cell's live plant", () => {
    const d = DEV_SEEDS.healthnc
    expect(pricedStateForRun(d), 'the spine producer prices NC').toBe('NC')
    expect(healthcarePriced(d), 'a pre-65 member ⇒ the Healthcare door').toBe(true)
    expect(
      showMedicarePricedNote({ medicarePriced: spineMedicarePriced(d), reachesHealthDoor: healthcarePriced(d) }),
      'the residual (and its embedded state clause) is withheld on this household',
    ).toBe(false)
    const twin = runEngine(buildSpineParams(DEV_SEEDS.health)!, DEV_SEEDS.health.seed!)
    const nc = runEngine(buildSpineParams(d)!, d.seed!)
    if (twin.kind !== 'resolved' || nc.kind !== 'resolved') throw new Error('healthnc: expected resolved wires')
    expect(
      sumF64(nc.taxAware!.lifetimeTaxPaidReal),
      'NC prices a strictly HIGHER lifetime tax than the state-absent `health` twin (the flat rate on the pretax draw + the brokerage gains)',
    ).toBeGreaterThan(sumF64(twin.taxAware!.lifetimeTaxPaidReal))
  })

  // pa — the DERIVED "usually small". Working memory GUESSED byte-identity; the engine refutes
  // it. At qualified age (both 65+) PA exempts the IRA withdrawal + SS, but it taxes the realized
  // capital gains on the taxable bucket the household develops from reinvested RMD surplus
  // (`capGains: taxed-ordinary` at 3.07%), so PA lifetime tax is slightly ABOVE the twin — a small
  // non-zero state tax that does NOT move the verdict (one future of 2,000, still on-track). Pin the
  // TRUE relation, not the refuted byte-identity. The one future (re-measured 2026-12-24, cash's own return): it runs out in
  // its 37th and last year, where the twin ends that year with $584 left. While cash grew as bonds, the one future of
  // the twin that ended closer to $0 than that paid PA nothing.
  it("'pa' prices PA and levies a SMALL non-zero tax (realized gains at qualified age) that leaves the verdict unmoved — NOT byte-identical", () => {
    expect(pricedStateForRun(DEV_SEEDS.pa)).toBe('PA')
    const twin = twinWire()
    const pa = spineWire('pa')
    expect(
      sumF64(pa.taxAware!.lifetimeTaxPaidReal),
      'PA prices a small non-zero tax ABOVE the twin (taxable-account gains, exempt withdrawals)',
    ).toBeGreaterThan(sumF64(twin.taxAware!.lifetimeTaxPaidReal))
    expect(Math.round((twin.survivalFraction - pa.survivalFraction) * 2_000), 'the small piece costs one future of 2,000').toBe(1)
    expect(pa.headline.outcomeState, 'the verdict is unmoved — still on-track').toBe('on-track')
  })

  // fl — the constitutional-$0 honesty demonstration. FL is PRICED (`pricedStateForRun === 'FL'`) yet
  // `stateIncomeTax` early-returns a structural literal 0 (rateSchedule null), so a priced-FL run is
  // BYTE-IDENTICAL to the state-absent twin. The affirmation "no state income tax — nothing to add"
  // ships as an honest fact, not an unbuilt-state omission.
  it("'fl' prices FL yet is BYTE-IDENTICAL to the twin (the constitutional-$0 honesty demonstration)", () => {
    expect(pricedStateForRun(DEV_SEEDS.fl)).toBe('FL')
    const twin = twinWire()
    const fl = spineWire('fl')
    expect(fl.survivalFraction, 'survival byte-identical').toBe(twin.survivalFraction)
    expect(f64Equal(fl.terminalValuesReal, twin.terminalValuesReal), 'terminal wealth byte-identical').toBe(true)
    expect(
      f64Equal(fl.taxAware!.lifetimeTaxPaidReal, twin.taxAware!.lifetimeTaxPaidReal),
      'lifetime tax byte-identical ($0 FL added structurally)',
    ).toBe(true)
  })

  // elsewhere — the ANSWERED-but-unpriced face. `'elsewhere'` is an explicit roster member (a persisted
  // fact, distinct from never-asked absent) but NOT in PRICED_STATES, so `pricedStateForRun` reads
  // undefined (roster membership, NEVER a truthy string) and the engine takes the structural `+ 0`
  // no-op branch ⇒ BYTE-IDENTICAL to the twin (the reduce-to-spine membership witness, spec S2.5). The
  // verdict renders the residual monolith verbatim with no state clause.
  it("'elsewhere' reads UNPRICED (pricedStateForRun undefined) and is BYTE-IDENTICAL to the twin (the reduce-to-spine membership witness)", () => {
    expect(pricedStateForRun(DEV_SEEDS.elsewhere)).toBeUndefined()
    const twin = twinWire()
    const el = spineWire('elsewhere')
    expect(el.survivalFraction).toBe(twin.survivalFraction)
    expect(f64Equal(el.terminalValuesReal, twin.terminalValuesReal), 'terminal byte-identical').toBe(true)
    expect(
      f64Equal(el.taxAware!.lifetimeTaxPaidReal, twin.taxAware!.lifetimeTaxPaidReal),
      'lifetime tax byte-identical',
    ).toBe(true)
  })

  // datenc — the DATE-route NC witness (insight 080: the second producer gets its OWN live witness).
  // The date route reads state off `dateStatePriced` (`buildDateInput`'s overlayBase — the vector every
  // swept candidate inherits), never the spine's `buildSpineParams` (null here). Pin BOTH the DATE
  // producer's output === 'NC' AND a real crown, so a roster-gate regression that failed to price — or
  // falsely priced — an off-route household surfaces HERE. Provisional tier for suite speed
  // (the 120s-timeout idiom).
  it("'datenc' date-routes and prices NC via the DATE producer, crowning a real date", async () => {
    const d = DEV_SEEDS.datenc
    expect(isDateRoute(d), 'datenc: one member still working ⇒ the date route').toBe(true)
    expect(dateStatePriced(d), 'the DATE producer (dateStatePriced) prices NC').toBe('NC')
    expect(pricedStateForRun(d), 'the route-aware union prices NC').toBe('NC')
    const input = buildDateInput(d)
    expect(input, 'datenc: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, d.seed!, { tier: 'provisional' })
    expect(out.kind, 'datenc: a dates outcome').toBe('dates')
    if (out.kind !== 'dates') return
    expect(
      ['confirmed-date', 'window-edge-unconfirmed'],
      'lifestyle crowned (the fit arm mounts the ladder + floor band on a dated hero)',
    ).toContain(out.lifestyle.kind)
  }, 120_000)
})

// ===========================================================================
// The `?vault=statestale` aged plant — the NC-priced spine household doctored stale THIS SAME YEAR
// via the LIGHT doctor (`doctorStateStaleVault`; F2 supersession 2026-07-16). It is the ONLY live
// route to the `stalenessStateTax` gate note, fired in ISOLATION. Proven through the REAL
// scenarioFromDraft → doctorStateStaleVault → (deriveStaleness | hydrate → validateParams → run)
// chain — a drift in the doctor, the reader, OR the engine's priced-state year bound fails HERE.
//
// WHY THE LIGHT DOCTOR (the bug this shape supersedes): routing `statestale` through the FULL
// doctorStaleVault aged `startCalendarYear` −2 (→ 2024), and the engine's priced-state lower bound
// (simulate.ts:2098-2101) correctly REFUSES a priced-NC household whose year-0 precedes NC's earliest
// rate row (2026) → the affirm recompute demoted to the R19 calm indeterminate (S2's live drive
// caught it). The engine-acceptance arm below is the pin that would have caught it up front.
// ===========================================================================
describe('the statestale aged plant (the state-tax gate note; light doctor, F2 supersession)', () => {
  const TODAY = currentEpochDay()

  // Arm 1 — the doctored NC vault FIRES `controls.stateTaxMoved` through the real staleness reader,
  // in ISOLATION: the household's own NC profile is aged one rate-step back (3.99%@2026 → 4.49%@2024)
  // so `stateProfileKey('NC')` diverges, while the PA sibling and EVERY other clock (tax/health/blend/
  // contribution/appDefault) stay quiet — the light doctor leaves those vintages fresh. The isolation
  // is the point: a cleaner face-#4 cold read where only the state note renders.
  it("'statestale' fires controls.stateTaxMoved in ISOLATION (every other clock quiet) through the real staleness reader", () => {
    const built = scenarioFromDraft(DEV_SEEDS.nc)
    expect(built.ready, 'nc must be save-ready').toBe(true)
    if (!built.ready) return
    const aged = doctorStateStaleVault(built.scenario, TODAY)
    expect(aged.retirementState, 'the base is the NC-priced household').toBe('NC')
    expect(aged.startCalendarYear, 'the light doctor leaves startCalendarYear UNTOUCHED (the whole point)').toBe(
      built.scenario.startCalendarYear,
    )
    expect(aged.stateTaxVintage!.ncProfile, 'the NC profile was aged (diverges from the current stamp)').not.toBe(
      stateTaxVintageStamp().ncProfile,
    )
    expect(aged.stateTaxVintage!.paProfile, 'only the household OWN state (NC) was touched — PA is fresh').toBe(
      stateTaxVintageStamp().paProfile,
    )
    // U17 §S4 — the exposure record is the REAL one for this seed (`pricedStateForRun` reads NC
    // off the built overlay), so the clock is proven to fire through the producer's-output gate.
    const report = deriveStaleness(aged, TODAY, exposureForDraft(DEV_SEEDS.nc), { costStale: false, leftOverStale: false })
    expect(report.controls.stateTaxMoved, "the NC household's own profile moved ⇒ the state-tax clock fires").toBe(true)
    expect(report.rulesMoved, 'a rulebook moved ⇒ the hero echo may ride').toBe(true)
    // ISOLATION — the fresh vintages leave every OTHER clock dark.
    expect(report.controls.taxMoved, 'the federal tax vintage is fresh').toBe(false)
    expect(report.healthcare.moved, 'the healthcare vintage is fresh').toBe(false)
    expect(report.date.blendMoved, 'the blend snapshot is fresh').toBe(false)
    expect(report.date.contributionMoved, 'the contribution year is fresh (and route-gated)').toBe(false)
    expect(report.spine.appDefaultMoved, 'the app-default era is current').toBe(false)
  })

  // Arm 2 — the ENGINE-ACCEPTANCE pin (the arm that would have caught the superseded bug): the
  // doctored statestale vault, hydrated and re-built, must be ACCEPTED by the real engine validator
  // and RESOLVE to a real worded answer — never the R19 calm indeterminate. Because the light doctor
  // leaves `startCalendarYear` at 2026 (≥ NC's 2026 rate row), validateParams accepts and the run
  // lands the SAME engine-proven verdict as `?seed=nc` (only savedAt + the state stamp moved,
  // neither of which the engine reads). That verdict is ON-TRACK since the 2026-08-02 S.L. 2026-41
  // rate cut — see the `nc` arm above for why the old BORDERLINE face is gone. The coupling to
  // `nc` is the real invariant here; the literal below must always match that arm's expectation.
  it("'statestale' is ENGINE-ACCEPTED and resolves to a real verdict — never the R19 indeterminate (the pin that would have caught the superseded −2y bug)", () => {
    const built = scenarioFromDraft(DEV_SEEDS.nc)
    if (!built.ready) return
    const aged = doctorStateStaleVault(built.scenario, TODAY)
    const hydrated = draftFromScenario(aged)
    expect(hydrated.ok, 'the hydrator accepts the doctored aged NC vault').toBe(true)
    if (!hydrated.ok) return
    const params = buildSpineParams(hydrated.draft)
    expect(params, 'statestale: buildSpineParams').not.toBeNull()
    expect(
      validateParams(params!),
      'the engine ACCEPTS the doctored priced-NC household (startCalendarYear 2026 ≥ NC rate row)',
    ).toBeNull()
    const wire = runEngine(params!, hydrated.draft.seed!)
    expect(wire.kind, 'statestale: a feasible, resolved run — never the R19 indeterminate').toBe('resolved')
    if (wire.kind !== 'resolved') return
    expect(wire.headline.outcomeState, 'the same engine-proven verdict as fresh nc — savedAt/stamp do not move it').toBe(
      'on-track',
    )
  })

  // Arm 3 — the DRIFTED-VAULT clean-badge law: the doctored state stamp does NOT survive to read
  // dirty. On hydrate → re-encode under the CURRENT build, the state-tax stamp RE-MINTS fresh (the
  // vintage stamp IS in scenarioIdentity — not savedAt-stripped), erasing the drift. Mirrors the
  // draftFromScenario.test.ts clean-badge test.
  it("'statestale' — the doctored state-tax stamp re-mints fresh on hydrate (reads CLEAN, never dirty from the stamp)", () => {
    const built = scenarioFromDraft(DEV_SEEDS.nc)
    if (!built.ready) return
    const aged = doctorStateStaleVault(built.scenario, TODAY)
    const hydrated = draftFromScenario(aged)
    expect(hydrated.ok).toBe(true)
    if (!hydrated.ok) return
    const reencoded = scenarioFromDraft(hydrated.draft)
    expect(reencoded.ready).toBe(true)
    if (!reencoded.ready) return
    expect(
      reencoded.scenario.stateTaxVintage,
      'the drift is erased — the stamp re-mints to the current build',
    ).toEqual(stateTaxVintageStamp())
    expect(reencoded.scenario.stateTaxVintage, 'the drifted stamp did NOT survive the re-mint').not.toEqual(
      aged.stateTaxVintage,
    )
  })

  // Arm 4 — the doctors stay in their lanes. (a) The light doctor FAILS LOUD on a non-priced base
  // (a wiring error must never silently produce a vault whose state clock can't fire). (b) The full
  // doctorStaleVault no longer touches the state stamp AT ALL now that the divergence logic moved out
  // — so a stateless base ('stale' → retired, 'datestale' → datesplit) keeps its FRESH state stamp
  // and stays byte-identical to today (the regression pin the code move earns).
  it('the doctors stay in their lanes: the light doctor rejects a non-priced base; doctorStaleVault never touches the state stamp', () => {
    // (a) fail-loud on a stateless base.
    const statelessBuilt = scenarioFromDraft(DEV_SEEDS.datesplit)
    expect(statelessBuilt.ready).toBe(true)
    if (!statelessBuilt.ready) return
    expect(() => doctorStateStaleVault(statelessBuilt.scenario, TODAY), 'a non-priced base is a wiring error').toThrow()
    // (b) doctorStaleVault leaves the state stamp fresh for a stateless base.
    const aged = doctorStaleVault(statelessBuilt.scenario, TODAY)
    expect(aged.retirementState, 'the stateless base has no retirementState').toBeUndefined()
    expect(aged.stateTaxVintage, 'doctorStaleVault leaves the state stamp untouched — the fresh current stamp').toEqual(
      statelessBuilt.scenario.stateTaxVintage,
    )
    expect(
      deriveStaleness(aged, TODAY, exposureForDraft(DEV_SEEDS.datesplit), { costStale: false, leftOverStale: false }).controls.stateTaxMoved,
      'a stateless household never fires the clock',
    ).toBe(false)
  })

  // Arm 5 — the review's fold (6-lens convergence): the fail-loud pair is COMPLETE. (a) FL passes
  // `isPricedState` but its null rateSchedule can never diverge — without the agedStateProfile
  // throw, an FL statestale plant would be the exact "silent no-op whose clock can't fire" the
  // light doctor's guard promises away. (b) The full doctorStaleVault now enforces its
  // never-take-a-priced-base rule (its −2y anchor trips the engine's priced-state year bound →
  // R19 indeterminate, the F2-superseded bug) instead of holding it in prose.
  it('the fail-loud pair is complete: FL refuses the light doctor; a priced base refuses the full doctor', () => {
    const flBuilt = scenarioFromDraft(DEV_SEEDS.fl)
    expect(flBuilt.ready).toBe(true)
    if (!flBuilt.ready) return
    expect(
      () => doctorStateStaleVault(flBuilt.scenario, TODAY),
      'FL (priced, schedule-less) can never fire the clock — must throw, never a silent no-op',
    ).toThrow(/never diverge|no rate step/)
    const ncBuilt = scenarioFromDraft(DEV_SEEDS.nc)
    expect(ncBuilt.ready).toBe(true)
    if (!ncBuilt.ready) return
    expect(
      () => doctorStaleVault(ncBuilt.scenario, TODAY),
      'a priced-state base through the FULL doctor is the F2-superseded bug — must throw',
    ).toThrow(/doctorStateStaleVault/)
  })
})

// ===========================================================================
// P4·U16 — the recommend-second WITNESS seed (the surplus / over-funded regime), engine-proven.
// Driven through the REAL intake solve builder (`buildSolveRequest`) → the REAL in-process engine
// (`engineApi.runSolve` — the memoryModel real-engine precedent, no worker mock), at the SHIPPED fast
// test path counts (base.paths 256 + _gradeMinPaths 50, the exact seams solveEntry/solveDispatch use)
// so the 16k-path live solve is CI-tractable; the anchor/candidate/ranking/seed derivation under test
// is untouched. The pin is the SEED CONTRACT (the insight-081 discipline, mirrored from the state-tax
// faces): a constants/engine drift that moves the regime fails HERE — re-tune the household, never
// loosen the pin (the standing C3 law). TODAY is pinned inside the ACA freshness window (the
// solveEntry.test convention) so the witness mints regardless of wall-clock.
//
// NOTE (the no-change witness — RECORDED, 2026-07-22): a companion no-change devSeed engine-proven at
// the shipped fast counts is NOT achievable, so it is not registered. (1) `payload.noChange` (the
// conventional taxable-first/conv-0 winning) is structurally unreachable for a natural LIVE household:
// `enumerateSolveCandidates` anchors conversions near-free, so a beneficial conversion exists over any
// real horizon, and where conversions ARE killed (very over-funded / short-horizon) the conventional
// loses the sequencing tie-break to an earlier-enumerated identical grid candidate (confirmed across
// ~45 probed households, both goals, single- and multi-bucket, ages 66–83). (2) The alternative live
// route, `subTenthCollapse`, needs full-precision (16k-path) survival convergence to a shared display
// tenth and does NOT fire at the fast test counts. The no-change RENDER stays covered where a render
// witness belongs — RecommendationSurface.test.tsx / recommendationView.test.ts drive a synthetic
// `noChange`/`subTenthCollapse` payload — the correct home for a shape the live engine can't reach at
// test cost. The SURPLUS render (this witness) covers the committed `recommended` path live.
//
// ⚠️ CORRECTED 2026-08-03 — THE CONCLUSION ABOVE IS NO LONGER TRUE, THOUGH ITS REASONING STILL IS.
// Premise (1) remains correct as written: the CONVENTIONAL taxable-first/conv-0 arm winning really is
// structurally unreachable for a natural live household. But `noChange` STOPPED MEANING THAT. It now
// means "the crowned plan is the one the household already runs" (select.ts's `isNoChange`), and that
// is not only reachable, it fired on the FIRST multi-bucket household tried: `?seed=buckets` was driven
// end-to-end in real Chromium at full precision on 2026-08-03 and landed the compose state —
// "You're already on one of the strongest paths we tested" — with the nameplate "Compared with your
// plan today" above it. So a LIVE no-change witness now exists and this seed is it.
//
// That run is also the clearest statement of the defect the re-anchoring fixed: this household's own
// `proportional` order IS the winner, so under the old conventional-keyed flag `noChange` would have
// been FALSE and the surface would have rendered an ACTIVE dollar hero urging them to switch — to the
// plan they are already on — measured against an arm labelled "your plan today" that was not theirs.
//
// NOT pinned as a fast-count assertion here ON PURPOSE: the browser run is 16k-path full precision, and
// premise (2)'s warning about fast-count convergence still applies, so pinning `noChange` at 256 paths
// would be the loosened-knob failure the C3 law forbids. The id pin below is precision-independent.
// ===========================================================================
describe('the recommend-second witness seed (engine-proven solve regime)', () => {
  const FRESH = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5

  /**
   * Drive a witness seed + goal through the REAL builder → REAL engine at the fast test counts.
   *
   * ⚠️ EVERY CALLER MUST PASS AN EXPLICIT `60_000` TIMEOUT. Vitest's default is 20s, and one call
   * measured **18.0s alone on an idle machine** (2026-08-05) — a ~2s margin that the full suite's
   * file-level parallelism erases. The `'health'` witness shipped in `94ea8d00` WITHOUT the argument
   * and reddened `pnpm test` from that commit onward while passing in isolation every time it was
   * checked, which is exactly how it got through. Green-when-filtered is not green.
   */
  const solveWitness = (key: 'surplus' | 'buckets' | 'health' | 'failing', goal: 'leave-more' | 'pay-less-tax') => {
    const draft: ScenarioDraft = { ...DEV_SEEDS[key], chosenGoal: goal }
    const req0 = buildSolveRequest(draft, FRESH)
    expect(typeof req0, `${key}: buildSolveRequest must BUILD (a typed refusal here is a broken seed)`).not.toBe('string')
    if (typeof req0 === 'string') throw new Error('unreachable')
    const req = { ...req0, base: { ...req0.base, paths: 256 }, _gradeMinPaths: 50 }
    const view = solveFromWire(engineApi.runSolve(req))
    expect(view.ok, `${key}: solveFromWire`).toBe(true)
    if (!view.ok) throw new Error('unreachable')
    return view.payload
  }

  // The 'surplus' seed exists to cold-read the Q1 delta-as-hero SURPLUS render (an over-funded active
  // recommendation, NOT the compose state). Pin the two structured flags the render keys on against the
  // real engine: surplusRegime TRUE (over-funded on both seed sets) and noChange FALSE (the crown is an
  // active move — an over-funded household still has a beneficial conversion, so the conventional never
  // wins). The mutant killer lives on the noChange pin: inverting it to `.toBe(true)` goes red.
  // ── "YOUR PLAN TODAY" MUST BE THEIR WHOLE PLAN — the 2026-08-03 conversion half ─────────────────
  //
  // `retiredHealth` (`?seed=health`) is the ONLY already-retired seed carrying an applied Roth lever
  // ($20k/yr for 4 years from offset 0), so it is the repo's only live witness for the other of the two
  // coupled tax controls. Until this fix, `enumerateCandidates` had no field in which the household's
  // conversion could be expressed: the injected baseline was minted `conversion: null` and
  // `applyCandidate` stripped the base's schedule, so the arm the surface labels "Compared with your
  // plan today" was their withdrawal order with their conversion DELETED — a different "today" from
  // the one the spine band directly above it draws from the same draft.
  //
  // The pin is `noActionBaseline.id` (the `?seed=buckets` precedent, and precision-independent — the
  // id is derived from the candidate, not from any sampled figure): `baseline:proportional:20000`, in
  // which the trailing amount IS the household's own lever. The unit seam is pinned in
  // `solveAnchor.test.ts` as a reduce-to-spine identity; THIS is the same claim end-to-end through the
  // real intake builder and the real engine, on a real seeded household.
  it("'health' — the injected baseline carries the household's OWN conversion, end-to-end through the real builder + engine", () => {
    const p = solveWitness('health', 'leave-more')
    expect(p.kind, 'the seed must mint a real recommendation').toBe('recommended')
    if (p.kind !== 'recommended') throw new Error('unreachable')

    // The whole defect in one assertion: `:20000`, not `:0`.
    expect(p.noActionBaseline.id, "the displayed baseline is the household's order AND their lever").toBe(
      'baseline:proportional:20000',
    )
    // Non-vacuity — this would pass for the wrong reason if the seed ever lost its lever or its order.
    expect(DEV_SEEDS.health.rothConversion, 'the seed still carries the lever this witness needs').toEqual({
      annualAmountReal: 20_000,
      startYearOffset: 0,
      years: 4,
    })
    expect(DEV_SEEDS.health.drawdownPolicy, 'the seed still runs a non-conventional order').toBe('proportional')
    // …and the arm really is the household's plan, not a re-anchored grid amount that happens to match.
    expect(p.noActionBaseline.conversion).toEqual(DEV_SEEDS.health.rothConversion)
    // THE BUDGET IS MEASURED, NOT GUESSED (the 120s-timeout idiom): the whole solve scores every
    // candidate, and SOLVER_CODE_VERSION 8 (the IRMAA window anchors) grew this mid-window household's
    // roster 33 → 73 — CI read 21.4 s at v7, 43.1 s at v8, and 60.1 s (timed out at 60) on a runner
    // ~1.4× slower across the board, 2026-09-28. A cheaper witness would need a smaller roster, which is
    // not the claim under test.
    // v9 (53f1ae71, the window-frame anchors) grew it again 73 → 97 — CI read 39.6 s (run 37166135388,
    // 2026-10-04), still inside 120 s.
  }, 120_000)

  it("'surplus' lands an OVER-FUNDED active recommendation (surplusRegime true, noChange false) through the real solve", () => {
    const p = solveWitness('surplus', 'leave-more')
    expect(p.kind, 'the over-funded household MINTS a real recommendation (stateless + fresh ACA)').toBe(
      'recommended',
    )
    if (p.kind !== 'recommended') return
    expect(p.surplusRegime, 'over-funded on BOTH seed sets → the surplus pivot (Q1 delta-as-hero)').toBe(true)
    expect(
      p.noChange,
      'the crown is an ACTIVE move (a beneficial conversion beats the conventional) — never no-change',
    ).toBe(false)
    // The 120s-timeout idiom, measured: v8's IRMAA window anchors grew this roster 49 → 69 — CI read
    // 23.3 s at v7, 28.6 s / 34.3 s at v8 (the second on a ~1.4× slower runner), 2026-09-28.
    // v9 (53f1ae71) grew it again 69 → 93 — CI read 14.7 s (run 37166135388, 2026-10-04).
  }, 120_000)

  /**
   * THE UNWITNESSABLE WITNESS (2026-09-04) — `?seed=failing` through the REAL builder + engine on BOTH
   * goals. Until this arm existed the household came back `mint-failed{stability}` — the harness's
   * "nothing moved" vacuity: a $60k IRA under a ~$72k year-one draw depletes on every path in year 0
   * before the year's tax accrues, so every recorded vector is zero whatever is converted ($50,268 and
   * its $51,268 variant both run UNCLAMPED inside the pool) — and rendered the generic "try again" line, a retry that
   * cannot succeed because the vacuity is structural (register: "`?seed=failing` mint-fails"). It is a
   * TYPED refusal now, named off the trigger (the perturbation), never off the verdict.
   * THE MUTANT KILLER: `householdVacuity` returning null reds both goals back to `mint-failed`.
   */
  for (const goal of ['leave-more', 'pay-less-tax'] as const) {
    it(`'failing' (${goal}) is UNWITNESSABLE through the real solve — the typed refusal, never mint-failed`, () => {
      const p = solveWitness('failing', goal)
      expect(p.kind, 'the harness cannot witness this household — a decision, not a defect').toBe('unwitnessable')
      if (p.kind !== 'unwitnessable') return
      expect(p.reason).toBe('perturbation-inert')
      expect(p.solverCodeVersion).toBe(SOLVER_CODE_VERSION)
      // Non-vacuity: the seed still IS the household the trigger describes — one small pre-tax pool
      // under a spend that outruns it in year one. A future "repair" of the seed that funds it would
      // make the pin above pass for the wrong reason, so it must fail HERE first.
      const [ira] = DEV_SEEDS.failing.enteredAccounts
      expect(DEV_SEEDS.failing.enteredAccounts, 'one pre-tax pool, nothing else to draw on').toHaveLength(1)
      expect(ira?.kind).toBe('traditional-ira')
      expect(DEV_SEEDS.failing.annualSpendingReal, 'the spend outruns the whole pool inside year one').toBeGreaterThan(
        ira?.valueToday ?? Number.POSITIVE_INFINITY,
      )
    }, 60_000)
  }

  /**
   * THE MULTI-BUCKET WITNESS — the first seed on which the withdrawal ORDER is observable at all, and
   * the only live proof that the arm labelled "your plan today" IS the household's entered order.
   *
   * Every other seed holds effectively one drawable bucket (`retiredOnTrack` and its spreads carry a
   * single Traditional IRA), so `taxable-first` and `proportional` are the identical decumulation and
   * the two candidate arms COINCIDE — which is exactly why the baseline-nameplate defect survived every
   * seed and every walk. `?vault=rec` cannot help: it plants a hand-built payload and runs no solve.
   *
   * THE MUTANT KILLER: re-anchoring `solve.ts` step (6) to `search.conventionalBaseline` reds the id
   * assertion here (`baseline:proportional:0` → `conventional:taxable-first:0`), and with it the four
   * shipped copy strings that call this arm the reader's own plan.
   */
  it("'buckets' displays the household's OWN order as the no-action baseline (the ordering witness)", () => {
    const draft = DEV_SEEDS.buckets
    // Non-vacuity FIRST — the pin below is only meaningful if this household's order can actually
    // diverge from the conventional one. Two guards: ≥2 drawable buckets, and an order that is NOT
    // `taxable-first`. A future "simplification" of the seed that breaks either makes the id
    // assertion pass for the wrong reason, so it must fail HERE instead.
    expect(draft.enteredAccounts.length, 'a one-bucket household cannot witness an ordering claim').toBeGreaterThanOrEqual(2)
    expect(draft.drawdownPolicy, 'the witness must NOT be on the conventional order').not.toBe('taxable-first')
    expect(draft.drawdownPolicy).toBe('proportional')

    const p = solveWitness('buckets', 'leave-more')
    expect(p.kind, 'the multi-bucket household MINTS a real recommendation').toBe('recommended')
    if (p.kind !== 'recommended') return
    expect(
      p.noActionBaseline.id,
      'the arm the surface labels "your plan today" must BE the household’s entered order — not the ' +
        'fixed conventional taxable-first candidate (that mismatch WAS the shipped defect)',
    ).toBe('baseline:proportional:0')
    expect(p.noActionBaseline.policy).toBe('proportional')
    // The conventional arm is genuinely present and genuinely different — so the assertion above is a
    // real choice between two available arms, never the only thing the solve could have returned.
    expect(p.rankedIds, 'the conventional arm must exist to be chosen AGAINST').toContain('conventional:taxable-first:0')
  }, 60_000)
})

// ===========================================================================
// The NO-PRETAX STEER witness seed (the steer-seed increment, 2026-07-23) — the first walkable face
// of `blocked{no-pretax}`. The chain of custody across three suites: THIS file pins the builder's
// TYPED refusal + the realistic arm (overlay PRESENT, pretax exactly 0 — never the degenerate
// no-overlay household); memoryModel.test pins the store landing the reason verbatim as the gap;
// RecommendationSurface.test pins the gap rendering `recommendNoPretaxNote`. The live arc is the
// caddie walk's `solve:steer` target (invite → GoalPicker → confirm → the steer note, no solve).
// ===========================================================================
describe('the no-pretax steer witness seed (engine-proven refusal regime)', () => {
  const FRESH_STEER = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5

  it("'steer' is the REALISTIC no-pretax arm: overlay PRESENT with buckets.pretax exactly 0 (producer's output)", () => {
    const params = buildSpineParams(DEV_SEEDS.steer)
    expect(params, 'the spine builds (the verdict resolves before the refusal)').not.toBeNull()
    expect(params!.overlay, 'the overlay is PRESENT — never the degenerate no-overlay arm').toBeDefined()
    expect(params!.overlay!.buckets.pretax, 'no pre-tax dollars — the refusal precondition').toBe(0)
    expect(params!.overlay!.buckets.roth, 'the split is REAL (roth dollars present)').toBeGreaterThan(0)
    expect(params!.overlay!.buckets.taxable, 'the split is REAL (taxable dollars present)').toBeGreaterThan(0)
  })

  it("'steer' → buildSolveRequest returns the TYPED 'no-pretax' refusal on BOTH goals (the reason-swap mutant killer)", () => {
    expect(buildSolveRequest({ ...DEV_SEEDS.steer, chosenGoal: 'leave-more' }, FRESH_STEER)).toBe('no-pretax')
    expect(buildSolveRequest({ ...DEV_SEEDS.steer, chosenGoal: 'pay-less-tax' }, FRESH_STEER)).toBe('no-pretax')
  })

  it("'steer' resolves a calm ON-TRACK spine verdict (recorded 2026-07-23; the invite face is a confident answer)", () => {
    const w = runEngine(buildSpineParams(DEV_SEEDS.steer)!, DEV_SEEDS.steer.seed!)
    expect(w.kind).toBe('resolved')
    if (w.kind !== 'resolved') return
    expect(w.headline.outcomeState, 'recorded, not assumed — re-tune the accounts on drift (C3 law)').toBe('on-track')
  })

  // The vacuity lens's two holes (review wf_6f89fe6f-35a re-run), closed with REAL-builder witnesses
  // (probed 2026-07-23 before pinning — recorded, not assumed):
  it("the SMALL-IRA sub-arm: entered pre-tax dollars BELOW every rail still land 'no-pretax' (the reword's justification, test-proven)", () => {
    // The steer household + one small traditional IRA: overlay PRESENT with that pre-tax pool, yet every
    // rail-anchored conversion amount exceeds the post-RMD headroom (candidates.ts:731), so the
    // roster is conversion-free and the builder refuses 'no-pretax'. This is the household the
    // note's "doesn't have enough of them entered" was reworded FOR — the claim is now bitten.
    // 2026-12-02 (the yearly yield build's U4, KTD8): the premise restored, $25,000 → $20,000. The anchor now commits
    // the taxable account's year-0 yield (about $9,600 of interest and $3,500 of qualified dividends in every frame),
    // so every rail leaves that much less room and the lowest rail-anchored amount fell inside $25,000 (measured: the
    // $25,000 household builds a solve, the $20,000 one refuses). The witness's claim is unchanged.
    const blend = { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 } as const
    const smallIra: ScenarioDraft = {
      ...DEV_SEEDS.steer,
      enteredAccounts: [
        ...DEV_SEEDS.steer.enteredAccounts,
        { ownerIndex: 0, kind: 'traditional-ira', valueToday: 20_000, manualBlend: blend },
      ],
      chosenGoal: 'leave-more',
    }
    const params = buildSpineParams(smallIra)
    expect(params?.overlay, 'the overlay is PRESENT — dollars were entered').toBeDefined()
    expect(params!.overlay!.buckets.pretax, 'the entered pre-tax pool').toBe(20_000)
    expect(buildSolveRequest(smallIra, FRESH_STEER), 'entered-but-under-every-rail refuses no-pretax').toBe('no-pretax')
  })

  // The SAME household, now with the shipped Roth lever APPLIED — the arm the 2026-08-03 baseline fix
  // could have silently narrowed. The injected user baseline carries the household's own conversion
  // from that day forward, and it is deliberately UNSCREENED, so a `conversion !== null` gate would
  // read it as proof of a rail-anchored grid and hand this household a solve the validation harness
  // was never given a grid to perturb. `solveDispatch` screens on `anchoredRail` for exactly this
  // reason; the refusal must be unmoved by an applied lever.
  it("the small-IRA household still refuses 'no-pretax' WITH a conversion applied — the user baseline is not an anchored grid", () => {
    const blend = { kind: 'exact', stockPct: 60, bondPct: 30, cashPct: 10 } as const
    // The small-IRA arm's household ($20,000 since the yearly yield build's U4, its premise restored above).
    const withLever: ScenarioDraft = {
      ...DEV_SEEDS.steer,
      enteredAccounts: [
        ...DEV_SEEDS.steer.enteredAccounts,
        { ownerIndex: 0, kind: 'traditional-ira', valueToday: 20_000, manualBlend: blend },
      ],
      rothConversion: { annualAmountReal: 10_000, startYearOffset: 0, years: 3 },
      chosenGoal: 'leave-more',
    }
    // The lever REALLY IS live on the params (else this pin would pass for the wrong reason).
    expect(buildSpineParams(withLever)?.overlay?.conversions, 'the applied lever reaches the overlay').toBeDefined()
    expect(buildSolveRequest(withLever, FRESH_STEER), 'an applied lever does not buy a solve').toBe('no-pretax')
  })

  it("the DEGENERATE no-overlay arm (solveDispatch line set===null) also maps to 'no-pretax' through the REAL builder", () => {
    // $0 accounts (no premium, no income beyond SS) ⇒ buildSpineParams is NON-null but writes NO
    // overlay ⇒ enumerateSolveCandidates returns null ⇒ the FIRST refusal arm fires. The planted
    // reason-swap on that arm ('spine-unready') would tell this household a FALSE dependency story
    // ("once that answer is complete again" — it IS complete); this pin reds it.
    const degenerate: ScenarioDraft = { ...DEV_SEEDS.steer, enteredAccounts: [], chosenGoal: 'leave-more' }
    const params = buildSpineParams(degenerate)
    expect(params, 'the degenerate household still RESOLVES a spine answer').not.toBeNull()
    expect(params!.overlay, 'no overlay — the line-74 arm discriminator').toBeUndefined()
    expect(buildSolveRequest(degenerate, FRESH_STEER), 'the no-overlay arm refuses no-pretax too').toBe('no-pretax')
  })
})

// ===========================================================================
// The `?vault=stale` aged plant — the RETIRED spine household through the FULL doctor. U17 §S4
// adds this arm: the vertical-fit gate HARD-PINS this plant's gate-note COUNT, and until now that
// count was hand-derived from the copy layer. Deriving it here — through the real
// doctor → hydrate → exposure → reader → composer chain — means the fit arm's number has a unit
// source, and a future clock re-bucketing fails HERE (fast) instead of only in the 90-second
// Chromium run (the insight-051 tell: `statestale` had its reader arm, `stale` did not). It
// earned that keep immediately: the F-pass moved this count TWICE (3 → 3 → 2) and this arm named
// the new number both times before the browser ever ran.
// ===========================================================================
describe('the stale aged plant (the re-entry gate notes, exposure-gated)', () => {
  const TODAY = currentEpochDay()

  it("'stale' composes EXACTLY the lines its doctored stamps and the engine-pricing ledger can honestly support — tax NAMED, the Medicare family NAMED, the blend re-date SILENT, the ledger's method line when a reprice crossed the save, and the Medicare-spending re-confirm", () => {
    const built = scenarioFromDraft(DEV_SEEDS.retired)
    expect(built.ready, 'retired must be save-ready').toBe(true)
    if (!built.ready) return
    const aged = doctorStaleVault(built.scenario, TODAY)
    const rehydrated = draftFromScenario(aged)
    expect(rehydrated.ok, 'the hydrator must accept the doctored shape').toBe(true)
    if (!rehydrated.ok) return

    // The EXPOSURE comes from the hydrated draft's own built params — the shipped path.
    const exposure = exposureForDraft(rehydrated.draft)
    // The all-65+ household: the overlay IS built (one $1.12M IRA ⇒ tax priced), Medicare priced
    // through buildOverlay's Medicare-only branch, ACA structurally unpriced (no quote pair ⇒ the
    // engine's ACA gate can never open), no contributions (both retired), and NO blend-table read
    // (its single account carries a per-account manual blend, never a ticker), and no survivor-medical
    // lean (no out-of-pocket medical entered — the ledger's v11 `spending` family is silent), and the
    // working-year tax floor's reach is silent (a spine run carries no accumulation construct, so it never
    // clamps — ledger v12's row-level reach narrows to unpriced), and it carries no pay check's W (a
    // spine run never does — the working-years clock's read is silent). The aging does NOT move any of
    // this — `currentAge` is persisted per person and rides the strip verbatim.
    expect(exposure).toEqual({
      overlayBuilt: 'priced',
      medicare: 'priced',
      aca: 'unpriced',
      contributions: 'unpriced',
      blend: 'unpriced',
      spending: 'unpriced',
      ratedSpending: 'unpriced',
      workingYearTax: 'unpriced',
      firstYear65: 'unpriced',
      stateDeductions: 'unpriced',
      workingYearCost: 'unpriced',
      // The yield table (the yearly yield build's KTD12): its required withdrawals can move money into taxable, which
      // takes the estimate. The doctor never moves the table's as-of, so the read names no line here.
      yieldTable: 'priced',
      // Ledger v32 and v36: they are paid Social Security, and neither has a spousal part.
      socialSecurity: 'priced',
      spousalPart: 'unpriced',
      // A tenth of its one account is in cash (ledger v33's `cash` family).
      cash: 'priced',
      carriedCheck: 'unpriced',
      lifespans: 'unpriced',
      pricedState: undefined,
    })

    // No W on this retired base, so KTD21's stale-answer flag is false (the intake predicate reads null).
    const report = deriveStaleness(aged, TODAY, exposure, { costStale: false, leftOverStale: false })
    // What the doctor moved (devSeeds.ts): taxVintageDetail, coverageYear −1,
    // partBStandardMonthly −10, blendSnapshotAsOf −1y; the extras vintage is STRIPPED (a
    // pre-extras-era save ⇒ not-comparable ⇒ quiet).
    expect(report.controls.taxMoved).toBe(true)
    expect(
      report.healthcare.movedClocks,
      'coverage-year (the Medicare half of the ACA/IRMAA key) + Part B both NAME themselves',
    ).toEqual(['coverage-year', 'part-b'])
    expect(report.healthcare.medicareMoved).toBe(true)
    expect(report.healthcare.acaMoved, 'they price zero marketplace years — that line would be false').toBe(false)
    expect(
      report.unattributed.clocks,
      'NOTHING is nameless here: the blend re-date is provably inert for a manual-blend household',
    ).toEqual([])
    expect(report.date.blendMoved, 'and the blend stamp DID move — the silence is the gate biting').toBe(true)
    expect(report.rulesMoved, 'the hero echo may ride — tax + the Medicare figures genuinely moved').toBe(true)

    const view = composeReentry(aged, report, { costStale: null, leftOverStale: null, typedBelow: null }, [])
    // THE ENGINE-PRICING LINES (the ledger — the engine-domain council, 2026-09-27), from an
    // INDEPENDENT oracle over the ledger rows, never the reader's code: the plant saves ~760 days
    // back, so every `reprice` row shipped after that save and reaching a family this household
    // prices (tax, cash, Medicare — no state, no contributions, no marketplace) is spoken in ONE method
    // line; the full doctor STRIPS the extras marker, so the Medicare-spending re-confirm always
    // asks. A row with a row-level `reach` (v12's 'working-years') is excluded: this household's reach
    // read is pinned `unpriced` above, and an unpriced reach silences every family on its row.
    // Derived against the plant's own savedAt, so the pin can never drift with the calendar.
    const crossed = new Set(
      ENGINE_PRICING_LEDGER.filter((r) => r.kind === 'reprice' && r.reach === undefined && r.sinceEpochDay > aged.savedAt!).flatMap(
        (r) => [...r.families],
      ),
    )
    const phrases = [
      ...(crossed.has('tax') ? [copy.stalenessPricingTax] : []),
      ...(crossed.has('cash') ? [copy.stalenessPricingCash] : []),
      ...(crossed.has('medicare') ? [copy.stalenessPricingMedicare] : []),
    ]
    const methodLine = phrases.length === 0 ? [] : [slots.stalenessPricing([phrases.slice(0, -1).join(', '), ...phrases.slice(-1)].filter((p) => p !== '').join(' and '), crossed.has('medicare'))]
    expect(report.pricing.namedFamilies).toEqual([...(crossed.has('tax') ? ['tax'] : []), ...(crossed.has('cash') ? ['cash'] : []), ...(crossed.has('medicare') ? ['medicare'] : [])])
    expect(report.pricing.reconfirmMedicareSpending, 'the stripped extras marker always asks').toBe(true)
    expect(report.rulesMoved, 'the ledger never feeds the rules register — the echo rides the TWO vintage clocks only').toBe(true)
    // THE FIT ARM'S NUMBER, derived rather than decreed. `e2e/rc-screens.spec.ts`'s `?vault=stale` arm pins
    // `.reentry-notes p` at exactly this length (off the same ledger oracle; `vertical-fit.spec.ts`'s until RC21a).
    expect(view.noteLines).toEqual([
      copy.stalenessTax,
      copy.stalenessMedicare,
      ...methodLine,
      copy.stalenessReconfirmMedicareSpending,
    ])
    expect(view.elapsedLine, 'the ~760-day save reads "about 2 years ago"').toBe(slots.reentryElapsedYears(2))
  })

  // THE ENGINE-ACCEPTANCE PIN (insight 085) — and until now the ONE aged plant that lacked a fast
  // one. `statestale` got this arm the day the −2y aging demoted it to the R19 calm indeterminate;
  // its SPINE sibling, which rides the very doctor that caused that bug, never did. Its only
  // witnesses were a ~90-second Chromium fit arm (`e2e/rc-screens.spec.ts` drives `?vault=stale`
  // through a real unlock to a settled home; `vertical-fit.spec.ts`'s until RC21a) and a DIFFERENT plant's date-route arm over
  // a DIFFERENT base — `retired` is all-retired and `dateSearch.ts:779` refuses such a household
  // outright, so no date-route arm can ever cover it. This is the insight-051 tell: the plant
  // shipped its fit pin before it had a unit source. Now a doctored shape the engine would refuse
  // fails HERE, in under a second.
  it("'stale' is ENGINE-ACCEPTED on the SPINE path and resolves to a real verdict — the fast arm its Chromium-only coverage was standing in for", () => {
    const built = scenarioFromDraft(DEV_SEEDS.retired)
    expect(built.ready, 'retired must be save-ready').toBe(true)
    if (!built.ready) return
    const aged = doctorStaleVault(built.scenario, TODAY)
    const hydrated = draftFromScenario(aged)
    expect(hydrated.ok, 'the hydrator accepts the doctored aged spine vault').toBe(true)
    if (!hydrated.ok) return
    const params = buildSpineParams(hydrated.draft)
    expect(params, 'stale: buildSpineParams').not.toBeNull()
    expect(
      validateParams(params!),
      'the engine ACCEPTS the doctored household — a stateless base has no priced-state year bound to trip',
    ).toBeNull()
    const wire = runEngine(params!, hydrated.draft.seed!)
    expect(wire.kind, 'a feasible, RESOLVED run — never the R19 calm indeterminate').toBe('resolved')
    if (wire.kind !== 'resolved') return

    // ⚑ PINNED AS FOUND, NOT AS EXPECTED — and the difference is the point. Fresh `retired` is
    // ON-TRACK (0.8555, the documented knife-edge sitting on the 0.85 band edge); this plant reads
    // BORDERLINE. The cause is MEASURED: `doctorStaleVault` ages `startCalendarYear` alone, so the
    // overlay's DERIVED birth year (`startCalendarYear − currentAge`, simulate.ts:679) forks from
    // each person's STATED `birthYear` — here 1958/1959 derived against 1960/1961 stated, which
    // straddles the SECURE-2.0 RMD band edge (`bornThrough: 1959 → 73` vs `null → 75`) for BOTH
    // people. The doctored household is therefore forced into RMDs two years earlier than the
    // household it claims to represent, and `PersonInputs` (model.ts:99) documents
    // `currentAge === startCalendarYear − birthYear` as an invariant that fresh scenarios hold
    // (verified: fresh derives 1960/1961, exactly its stated pair).
    //
    // NOT REPAIRED HERE, deliberately, and the obvious repair is a trap: aging `currentAge` by the
    // same depth makes `buildSpineParams` return NULL outright, because a `'retired'` person owes
    // `retirementAge <= currentAge` (sanity.ts:11-14) and 64 < 65 breaks it. Aging `birthYear`
    // instead — the lever `doctorArrivedVault` uses — moves this seed's FRA band too (1960 is the
    // first year of the 67y0m band; 1958 reads 66y8m), and `retired` is documented KNIFE-EDGE. So
    // any correction is a real engine-input change to a knife-edge fixture with its own re-tune,
    // never a ride-along. Filed. If a future pass fixes the doctor, THIS LINE MUST CHANGE
    // CONSCIOUSLY — that is what pinning the actual value buys.
    expect(
      wire.headline.outcomeState,
      'BORDERLINE — the doctored build year forks the derived birth year across the RMD band edge (see above); pinned as found',
    ).toBe('borderline')
  })
})

// ===========================================================================
// U17 §S5 — the RECORD-BEARING plants (`?vault=rec` / `?vault=recold`). Before them NO route in
// this repo carried a saved recommendation, so `pnpm verify:fit` mounted the vault-return frame
// WITHOUT the one piece of new content S5 drops onto it, and the human reviewer could not cold-read
// the card at all. The fit arm over `?vault=rec` measures what these plants render — and (the
// insight-051 tell: `stale` shipped its fit pin before it had a unit source) the STANDING each
// plant produces is derived HERE, through the real doctor → hydrate → builder → fingerprint →
// trichotomy chain, so a plant that quietly stopped holding fails in a second instead of only in
// the ninety-second Chromium run.
// ===========================================================================
describe('the record-bearing plants (the remembered recommendation the fit gate measures)', () => {
  const TODAY = currentEpochDay()

  /** The plant's own chain, up to the point the app takes over: build the seed, stamp it a save by this
   *  build (`runPlantDevVault`'s floor), doctor it, run the vault round-trip, and hydrate exactly as unlock
   *  does. Returns both halves the trichotomy needs. `base` and `today` are parameters (the composites
   *  plan's U3): its plants ride other bases and are viewed on the gate's calendar, never the wall clock. */
  function plant(
    doctor: (s: CurrentScenario, today: number) => CurrentScenario,
    base: keyof typeof DEV_SEEDS = 'retired',
    today: number = TODAY,
  ) {
    const built = scenarioFromDraft(DEV_SEEDS[base])
    expect(built.ready, `${base} must be save-ready`).toBe(true)
    if (!built.ready) throw new Error('unreachable — asserted above')
    const thisBuildSave: CurrentScenario = {
      ...built.scenario,
      savedAt: Math.max(built.scenario.savedAt ?? FIRST_UNAMBIGUOUS_SAVE_DAY, FIRST_UNAMBIGUOUS_SAVE_DAY),
    }
    const doctored = doctor(thisBuildSave, today)
    // THE PLANT'S OWN GUARD, re-run here: a doctor adds its atom AFTER the save gate ran, and the
    // record is the codec's ONE tolerated non-fatal drop — an invalid one would be DELETED at
    // unlock and the plant would land a record-FREE vault (which reads as a broken CARD, not a
    // broken FIXTURE, and costs its reader the whole debugging session).
    const round = decodeScenario(encodeScenario(doctored))
    expect(round.ok, 'the doctored scenario must survive the codec').toBe(true)
    if (!round.ok) throw new Error('unreachable — asserted above')
    expect(round.droppedAtoms, 'the planted record must NEVER be a tolerated drop').toEqual([])
    expect(round.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    if (round.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('unreachable — asserted above')
    const scenario = round.scenario
    const record = scenario.savedRecommendation
    expect(record, 'the plant exists to carry a record').not.toBeUndefined()
    const hydrated = draftFromScenario(scenario)
    expect(hydrated.ok, 'the hydrator must accept the planted shape').toBe(true)
    if (!hydrated.ok || record === undefined) throw new Error('unreachable — asserted above')
    // The FRESH run identity, off the HYDRATED draft — the exact production path
    // `appModel.currentDraftFingerprint()` takes (`buildSolveRequest` → `solverRunFingerprint`),
    // never a value read back off the record it is about to be compared to.
    const request = buildSolveRequest(hydrated.draft, today)
    expect(typeof request, 'a planted household must still build a solve run').not.toBe('string')
    if (typeof request === 'string') throw new Error('unreachable — asserted above')
    const freshFingerprint = solverRunFingerprint(request.base, request.candidates, request.ranking, {
      seedA: request.seedA,
      tieTolerance: request.tieTolerance,
    })
    return {
      scenario,
      record,
      freshFingerprint,
      hydrated: hydrated.draft,
      status: deriveSavedRecommendationStatus({
        record,
        scenario,
        freshFingerprint,
        todayEpochDay: today,
        exposure: exposureForDraft(hydrated.draft),
      }),
    }
  }

  it("'rec' — the memory STILL HOLDS: every conjunct passes, and the identity is the engine's own product for THIS household", () => {
    const { record, status, freshFingerprint } = plant(doctorRecordHolds)

    // Conjunct 1, and the reason this record cannot be hand-typed: the persisted identity IS what
    // this build's own producer computes for the planted household.
    expect(record.fingerprint).toBe(freshFingerprint)
    expect(record.fingerprint, "the engine's own schema tag rides INSIDE the canon form").toContain(
      '"fp"=s"solver-run-fp/v2"',
    )
    expect(record.fingerprint.length, 'a real canon serialization, never a placeholder').toBeGreaterThan(200)

    // Conjunct 2: the RUN's ranking-code version is this build's.
    expect(record.solverCodeVersion).toBe(SOLVER_CODE_VERSION)

    // Conjunct 3: the era is the LIVE stamp set, so no rulebook clock can fire against it. Compared
    // against a REAL save's stamps, not against the stamp producers this fixture also calls.
    const freshSave = scenarioFromDraft(DEV_SEEDS.retired)
    expect(freshSave.ready).toBe(true)
    if (!freshSave.ready) return
    expect(record.era).toEqual({
      appDefaultVersion: freshSave.scenario.appDefaultVersion,
      taxVintageDetail: freshSave.scenario.taxVintageDetail,
      stateTaxVintage: freshSave.scenario.stateTaxVintage,
      healthcareVintage: freshSave.scenario.healthcareVintage,
      dateVintage: freshSave.scenario.dateVintage,
    })
    expect(status.eraStaleness.rulesMoved, 'a live-stamped era cannot be stale').toBe(false)

    // THE STANDING the fit arm reads: holds, with NO cause clause beneath it.
    expect(status.causes).toEqual([])
    expect(status.current).toBe(true)

    // …and the age clause SUPPRESSES (minted today) — the minimal holds face.
    expect(epochDayToCalendarYear(record.mintedAt)).toBe(epochDayToCalendarYear(TODAY))
  })

  it("'recold' — SUPERSEDED for TWO causes at once, each from a real producer (insight 101: the clause LIST, never one poster child)", () => {
    const { record, status, freshFingerprint } = plant(doctorRecordSuperseded)

    // The household raised their spend AFTER the save, so the fresh run identity is a
    // DIFFERENT real fingerprint (not a doctored string: both sides come from the same producer).
    expect(record.fingerprint).not.toBe(freshFingerprint)
    expect(freshFingerprint).toContain('"fp"=s"solver-run-fp/v2"')
    // The record was written by a LATER build (the compare is `!==`, fail-closed BOTH
    // ways; `− 1` is unmintable today, the live constant being 1 and the codec flooring at ≥ 1).
    expect(record.solverCodeVersion).toBe(SOLVER_CODE_VERSION + 1)

    // With the solver moved, B9 can't know whether a number did (`numbersCause`), though here one did.
    expect(status.causes).toEqual(['solver-changed', 'inputs-unknown'])
    expect(status.current).toBe(false)
    // The rulebook cause is deliberately DARK — the era stays fresh (the one field of this record
    // no hand should doctor), so its absence is the clock working, never the clock broken.
    expect(status.eraStaleness.rulesMoved).toBe(false)

    // The aged mint — this plant is also the only live route to the card's "Saved in <year>" slot.
    expect(epochDayToCalendarYear(record.mintedAt)).toBeLessThan(epochDayToCalendarYear(TODAY))
    expect(TODAY - record.mintedAt, 'aged, but far inside the codec epoch-day floor').toBe(400)
  })

  it('the two plants differ ONLY in what they claim to differ in (the twin guard: two frames that must stay comparable)', () => {
    const holds = plant(doctorRecordHolds)
    const superseded = plant(doctorRecordSuperseded)
    const strip = (s: CurrentScenario) => {
      const { savedRecommendation: _record, annualSpendingReal: _spend, ...rest } = s
      return rest
    }
    expect(strip(superseded.scenario)).toEqual(strip(holds.scenario))
    expect(superseded.scenario.annualSpendingReal).toBe(holds.scenario.annualSpendingReal + 6_000)
    // Both carry the picked goal — a saved recommendation only exists for a household that ran one.
    expect(holds.scenario.chosenGoal).toBe('leave-more')
    expect(superseded.scenario.chosenGoal).toBe('leave-more')
  })
})

// ===========================================================================
// The one-frame composites plan's U3 — the YEARLY-RETURN and Pennsylvania record plants (`yearpa`,
// `yearfailing`, `yearrec`, `recpa`, `yearparec`), the tallest real frames the fit gate will measure.
// Each is driven THROUGH THE REGISTRY (`AGED_PLANTS[key]`: its base, its doctor, its declared view day),
// so a mis-wired base, doctor or day fails here, and each doctor is called with the plant's declared day
// passed in (`RETURN_DAY`, or `GATE_DAY` for `recpa`), never the wall clock. The chain is the plant's own:
// a save by this build → the doctor → the vault round trip → the unlock hydrate → the exposure → the
// staleness reader and the gate composer → (a record plant) the trichotomy → the engine.
// ===========================================================================
describe('the yearly-return and Pennsylvania record plants (the one-frame composites plan\'s U3)', () => {
  // The rung-3 key council's four yearly returns (`wf_540221e4-42d`) ride every yearly-return arm too.
  // Round 2 of the frames-outside build's review: its four derived members' yearly returns ride every arm too.
  const YEARLY = [
    'yearpa', 'yearfailing', 'yearrec', 'yearparec', 'yearsurplus', 'yearofftrack', 'yearpafailing', 'yearfailingentered',
    'yearpaofftrackone', 'yearsurpluswidest', 'yearfailingwidest', 'yearpasurplus',
    // b9-1: the review's remaining derived members a year on.
    'yearpaone', 'yearparecone', 'yearpafailingone',
  ] as const
  const RECORDS = ['yearrec', 'yearparec', 'yearparecone'] as const
  // `recbudget` (the record card's seat plan's U11) is `recpa`'s shape over the budget household: every fresh-record arm
  // here reads it too.
  type U3Key = (typeof YEARLY)[number] | 'recpa' | 'recbudget'
  const NOTHING_STALE = { costStale: false, leftOverStale: false } as const
  const NO_SENTENCES = { costStale: null, leftOverStale: null, typedBelow: null } as const

  function planted(key: U3Key | 'yearwork' | 'yearworkstyled' | 'yeartwostops' | 'yearlines') {
    const entry = AGED_PLANTS[key]
    if (entry === undefined) throw new Error(`[test setup] ${key} is not registered in AGED_PLANTS`)
    const today = entry.viewDay ?? GATE_DAY
    const built = scenarioFromDraft(DEV_SEEDS[entry.base])
    if (!built.ready) throw new Error(`[test setup] ${key}'s base ${entry.base} must be save-ready`)
    const save: CurrentScenario = {
      ...built.scenario,
      savedAt: Math.max(built.scenario.savedAt ?? FIRST_UNAMBIGUOUS_SAVE_DAY, FIRST_UNAMBIGUOUS_SAVE_DAY),
    }
    const doctored = entry.doctor(save, today)
    // The plant's own guard (`runPlantDevVault`): a doctored atom must survive the codec, and the record is
    // its one tolerated drop, so a dropped record would land a record-free vault.
    const round = decodeScenario(encodeScenario(doctored))
    expect(round.ok, `${key}: the doctored scenario survives the codec`).toBe(true)
    if (!round.ok) throw new Error('unreachable — asserted above')
    expect(round.droppedAtoms, `${key}: no atom is dropped (no 'record-dropped')`).toEqual([])
    if (round.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error(`${key}: not the current schema`)
    const scenario = round.scenario
    const hydrated = draftFromScenario(scenario)
    if (!hydrated.ok) throw new Error(`${key}: the planted vault does not hydrate: ${hydrated.detail}`)
    const exposure = exposureForDraft(hydrated.draft)
    const report = deriveStaleness(scenario, today, exposure, NOTHING_STALE)
    const view = composeReentry(scenario, report, NO_SENTENCES, missingRequiredFacts(hydrated.draft))
    return { entry, today, save, doctored, scenario, draft: hydrated.draft, exposure, report, view }
  }

  it('the registry declares each plant\'s base, doctor and view day', () => {
    expect(AGED_PLANTS.yearpa).toEqual({ base: 'patypical', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearfailing).toEqual({ base: 'failingtypical', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearrec).toEqual({ base: 'retired', doctor: doctorYearlyReturnRecord, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.recpa, 'a fresh record plant is viewed on GATE_DAY: it declares no day').toEqual({ base: 'patypical', doctor: doctorRecordHolds })
    expect(AGED_PLANTS.yearparec).toEqual({ base: 'patypical', doctor: doctorYearlyReturnRecord, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearsurplus).toEqual({ base: 'surplustypical', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearofftrack).toEqual({ base: 'offtracktypical', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearpafailing).toEqual({ base: 'pafailingtypical', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearfailingentered).toEqual({ base: 'failingentered', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearpaofftrackone).toEqual({ base: 'paofftrackone', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearsurpluswidest).toEqual({ base: 'surpluswidest', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearfailingwidest).toEqual({ base: 'failingwidest', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearpasurplus).toEqual({ base: 'pasurplustypical', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearpaone).toEqual({ base: 'paone', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearparecone).toEqual({ base: 'paone', doctor: doctorYearlyReturnRecord, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearpafailingone).toEqual({ base: 'pafailingone', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.recbudget, 'a fresh record plant is viewed on GATE_DAY: it declares no day').toEqual({ base: 'budget', doctor: doctorRecordHolds })
  })

  for (const key of YEARLY) {
    it(`'${key}' moves only the save day and two stamps (a year behind a fresh save's) beside any record and its goal, and keeps its start year and answers`, () => {
      const { save, doctored } = planted(key)
      // Independent of the doctor: the fresh save's own stamps, one year back by arithmetic here.
      const freshTax = save.taxVintageDetail!
      const freshHealth = save.healthcareVintage!
      expect(doctored.taxVintageDetail).toEqual({ taxYear: freshTax.taxYear - 1, legalBasis: freshTax.legalBasis })
      expect(doctored.healthcareVintage).toEqual({
        ...freshHealth,
        coverageYear: freshHealth.coverageYear - 1,
        partBStandardMonthly: freshHealth.partBStandardMonthly - 10,
      })
      expect(doctored.healthcareVintage!.medicareExtrasTypicalVintage, 'a save from after the extras question keeps its vintage').toBe(
        medicareExtrasTypical.value.vintage,
      )
      expect(doctored.startCalendarYear, 'the doctor never moves the start year (KTD3)').toBe(SEED_BUILD_YEAR)
      const strip = (s: CurrentScenario) => {
        const { savedAt: _a, taxVintageDetail: _t, healthcareVintage: _h, savedRecommendation: _r, chosenGoal: _g, ...rest } = s
        return rest
      }
      expect(strip(doctored), `${key}: every answer and every other stamp is its base's, byte for byte`).toEqual(strip(save))
      expect(doctored.medicareExtrasByPerson, 'the extras answer rides through').toEqual(save.medicareExtrasByPerson)
    })

    it(`'${key}' saves on the gate's day at its yearly return, so the gate speaks no engine-pricing line (derived from the ledger)`, () => {
      const { scenario, report, today } = planted(key)
      expect(today).toBe(RETURN_DAY)
      expect(scenario.savedAt, 'at RETURN_DAY the floor binds: the save lands on GATE_DAY itself').toBe(GATE_DAY)
      expect(scenario.savedAt!, 'never before the first unambiguous save day').toBeGreaterThanOrEqual(FIRST_UNAMBIGUOUS_SAVE_DAY)
      // An independent oracle over the ledger rows, never the reader's code: rows crossed by, or shipped on,
      // the save day. None may exist, so no method line, nameless twin or spending re-confirm can speak.
      const crossedOrSameDay = ENGINE_PRICING_LEDGER.filter((r) => r.sinceEpochDay >= scenario.savedAt!)
      expect(crossedOrSameDay, 'no ledger row reaches a save on the first unambiguous day').toEqual([])
      expect(report.pricing.namedFamilies).toEqual([])
      expect(report.pricing.hedged).toBe(false)
      expect(report.pricing.reconfirmMedicareSpending, 'the extras marker is present and no row was crossed').toBe(false)
    })

    it(`'${key}''s gate speaks exactly the tax and Medicare lines, derived through the reader and the composer, and "about a year ago"`, () => {
      const { report, view, exposure, scenario, today } = planted(key)
      // The exposure that gates every clock: an all-65+ spine household with an IRA (tax priced), Medicare
      // priced, no marketplace years, no priced state for the stateless bases.
      expect(exposure.overlayBuilt).toBe('priced')
      expect(exposure.medicare).toBe('priced')
      expect(exposure.aca, 'everyone is 65 or over: no marketplace year').toBe('unpriced')
      expect(report.controls.taxMoved, 'the bracket year is a year behind').toBe(true)
      expect(report.controls.stateTaxMoved, 'the state stamp is fresh').toBe(false)
      expect(report.healthcare.movedClocks).toEqual(['coverage-year', 'part-b'])
      expect(report.healthcare.medicareMoved).toBe(true)
      expect(report.healthcare.acaMoved, 'they price no marketplace year, so that line would be false').toBe(false)
      expect(report.spine.appDefaultMoved).toBe(false)
      expect(report.unattributed.clocks).toEqual([])
      expect(report.budget.expiredLines, 'no budget window ends between the save and the return').toEqual([])
      expect(report.rulesMoved, 'the hero echo rides').toBe(true)
      // THE GATE'S LINES, the number U6's arm will pin: exactly two staleness notes.
      expect(view.noteLines).toEqual([copy.stalenessTax, copy.stalenessMedicare])
      expect(today - scenario.savedAt!, 'a calendar year from GATE_DAY').toBeGreaterThanOrEqual(365)
      expect(view.elapsedLine, 'the elapsed line fires from 365 days and rounds to one year').toBe(slots.reentryElapsedYears(1))
    })
  }

  for (const key of [...YEARLY, 'recpa', 'recbudget'] as const) {
    it(`'${key}' is ENGINE-ACCEPTED and resolves to its base's own verdict (insight 085), pinned as found`, () => {
      const { draft, entry } = planted(key)
      const verdictOf = (d: ScenarioDraft, label: string): string => {
        const params = buildSpineParams(d)
        expect(params, `${label}: buildSpineParams`).not.toBeNull()
        expect(validateParams(params!), `${label}: the engine accepts it`).toBeNull()
        const wire = runEngine(params!, d.seed!)
        expect(wire.kind, `${label}: a resolved run, never the R19 indeterminate`).toBe('resolved')
        if (wire.kind !== 'resolved') throw new Error('unreachable — asserted above')
        return wire.headline.outcomeState
      }
      const found = verdictOf(draft, key)
      // The doctors move the save day, two stamps and the record, none of them an engine input, so the
      // verdict is the base's: the mechanism, checked beside the literal.
      expect(found, `${key} reads its base's verdict`).toBe(verdictOf(DEV_SEEDS[entry.base], entry.base))
      const AS_FOUND: Record<U3Key, string> = {
        yearpa: 'borderline',
        yearfailing: 'already-failing',
        yearrec: 'on-track',
        recpa: 'borderline',
        recbudget: 'borderline',
        yearparec: 'borderline',
        yearsurplus: 'over-funded',
        yearofftrack: 'off-track',
        yearpafailing: 'already-failing',
        yearfailingentered: 'already-failing',
        yearpaofftrackone: 'off-track',
        yearsurpluswidest: 'over-funded',
        yearfailingwidest: 'already-failing',
        yearpasurplus: 'over-funded',
        yearpaone: 'on-track',
        yearparecone: 'on-track',
        yearpafailingone: 'already-failing',
      }
      expect(found).toBe(AS_FOUND[key])
    })
  }

  for (const key of RECORDS) {
    it(`'${key}' — the record no longer holds for ONE cause, the rulebooks, against an era a year behind`, () => {
      const { scenario, draft, today, save } = planted(key)
      const record = scenario.savedRecommendation
      expect(record, `${key} carries a record`).not.toBeUndefined()
      if (record === undefined) throw new Error('unreachable — asserted above')
      // The era is the planted plan's own five stamps, and those are a fresh save's, aged by a year here.
      expect(record.era).toEqual({
        appDefaultVersion: scenario.appDefaultVersion,
        taxVintageDetail: scenario.taxVintageDetail,
        stateTaxVintage: scenario.stateTaxVintage,
        healthcareVintage: scenario.healthcareVintage,
        dateVintage: scenario.dateVintage,
      })
      expect(record.era.taxVintageDetail.taxYear).toBe(save.taxVintageDetail!.taxYear - 1)
      expect(record.era.healthcareVintage.coverageYear).toBe(save.healthcareVintage!.coverageYear - 1)
      expect(record.era.stateTaxVintage, 'the state rulebook is untouched').toEqual(save.stateTaxVintage)
      // The fresh identity, off the hydrated draft (the production path), equals the record's.
      const request = buildSolveRequest(draft, today)
      if (typeof request === 'string') throw new Error(`${key}: no solve run builds (${request})`)
      const freshFingerprint = solverRunFingerprint(request.base, request.candidates, request.ranking, {
        seedA: request.seedA,
        tieTolerance: request.tieTolerance,
      })
      expect(record.fingerprint).toBe(freshFingerprint)
      expect(record.solverCodeVersion).toBe(SOLVER_CODE_VERSION)
      const status = deriveSavedRecommendationStatus({
        record,
        scenario,
        freshFingerprint,
        todayEpochDay: today,
        exposure: exposureForDraft(draft),
      })
      expect(status.causes, 'one cause: the card reads "no longer holds" for the rulebooks alone').toEqual(['rules-changed'])
      expect(status.current).toBe(false)
      // Minted on the save day, a calendar year before the return: the card's "Saved in <year>" slot speaks.
      expect(record.mintedAt).toBe(scenario.savedAt)
      expect(epochDayToCalendarYear(record.mintedAt)).toBeLessThan(epochDayToCalendarYear(RETURN_DAY))
      expect(scenario.chosenGoal, 'a record exists only beside a picked goal').toBe('leave-more')
    })
  }

  it("'recpa' — Pennsylvania's record still holds on the gate's day: every conjunct passes", () => {
    const { scenario, draft, today } = planted('recpa')
    expect(today).toBe(GATE_DAY)
    const record = scenario.savedRecommendation
    if (record === undefined) throw new Error('recpa carries no record')
    const request = buildSolveRequest(draft, today)
    if (typeof request === 'string') throw new Error(`recpa: no solve run builds (${request})`)
    const freshFingerprint = solverRunFingerprint(request.base, request.candidates, request.ranking, {
      seedA: request.seedA,
      tieTolerance: request.tieTolerance,
    })
    const status = deriveSavedRecommendationStatus({ record, scenario, freshFingerprint, todayEpochDay: today, exposure: exposureForDraft(draft) })
    expect(status.causes).toEqual([])
    expect(status.current).toBe(true)
    expect(scenario.retirementState).toBe('PA')
  })

  it("'recpa''s gate is silent: a fresh save under fresh stamps, viewed on the day it was saved", () => {
    const { view } = planted('recpa')
    expect(view.noteLines, 'no staleness line').toEqual([])
    expect(view.elapsedLine).toBeNull()
  })

  // The record card's seat plan's U11 (KTD11): the budget household's record, held on the gate's day.
  it("'recbudget' — the budget household's record still holds on the gate's day: every conjunct passes, no cause", () => {
    const { scenario, draft, today } = planted('recbudget')
    expect(today).toBe(GATE_DAY)
    const record = scenario.savedRecommendation
    if (record === undefined) throw new Error('recbudget carries no record')
    const request = buildSolveRequest(draft, today)
    if (typeof request === 'string') throw new Error(`recbudget: no solve run builds (${request})`)
    const freshFingerprint = solverRunFingerprint(request.base, request.candidates, request.ranking, {
      seedA: request.seedA,
      tieTolerance: request.tieTolerance,
    })
    expect(record.fingerprint, 'the record names this very household’s run').toBe(freshFingerprint)
    const status = deriveSavedRecommendationStatus({ record, scenario, freshFingerprint, todayEpochDay: today, exposure: exposureForDraft(draft) })
    expect(status.causes).toEqual([])
    expect(status.current).toBe(true)
    expect(scenario.chosenGoal, 'a record exists only beside a picked goal').toBe('leave-more')
  })

  it("'recbudget' carries the budget, and its reading earns the relief line with the survivor statement folded behind it (the frame no other record plant reaches)", () => {
    const { draft } = planted('recbudget')
    expect(draft.budget, 'the itemized budget rides the save').toEqual(DEV_SEEDS.budget.budget)
    const params = buildSpineParams(draft)
    if (params === null) throw new Error('recbudget: not a spine household')
    // The app's spine run carries the survivor phase (the worker's options; the census's pipeline).
    const wire = runEngine(params, draft.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (wire.kind !== 'resolved') throw new Error(`recbudget: the run did not resolve: ${wire.kind}`)
    // The hero folds the survivor statement exactly when the relief line holds the one inline count
    // (`ConfidenceStatement`: `relief ? <details> : inline`), so both halves are the fold's condition.
    expect(floorRelief(wire.headline, wire.floorReading, 0), 'the relief line renders').not.toBeNull()
    expect(wire.survivorReading, 'the survivor statement renders, so it folds behind the relief line').toBeDefined()
  }, 60_000)

  it("'recbudget''s gate is silent: a fresh save under fresh stamps, viewed on the day it was saved", () => {
    const { view } = planted('recbudget')
    expect(view.noteLines, 'no staleness line').toEqual([])
    expect(view.elapsedLine).toBeNull()
  })

  // The new-year plants (the build menu's "Fresh balances, and moving your plan to the new year").
  it("the new-year plants 'yearwork', 'yearworkstyled', 'yeartwostops' and 'yearlines' open a calendar year after their plan's first year, every balance dated by the save", () => {
    expect(AGED_PLANTS.yearwork).toEqual({ base: 'date', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearworkstyled).toEqual({ base: 'dateguardrails', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yeartwostops).toEqual({ base: 'datetwostops', doctor: doctorYearlyReturn, viewDay: RETURN_DAY })
    expect(AGED_PLANTS.yearlines).toEqual({ base: 'buckets', doctor: doctorYearlyReturnByLines, viewDay: RETURN_DAY })
    for (const key of ['yearwork', 'yearworkstyled', 'yeartwostops', 'yearlines'] as const) {
      const { draft, scenario, today } = planted(key)
      expect(scenario.startCalendarYear, `${key}: the start year is never doctored`).toBe(SEED_BUILD_YEAR)
      expect(epochDayToCalendarYear(today), `${key}: viewed in the next calendar year`).toBe(SEED_BUILD_YEAR + 1)
      expect(scenario.savedAt, `${key}: saved on the gate's day`).toBe(GATE_DAY)
      expect(draft.enteredAccounts.map((a) => a.balanceAsOf), `${key}: each balance opens on the save's own day`).toEqual(draft.enteredAccounts.map(() => GATE_DAY))
      expect(missingRequiredFacts(draft), `${key}: nothing is owed`).toEqual([])
    }
  })

  it("'yearwork' is ENGINE-ACCEPTED: `date`'s couple with one still working, on `date`'s own search inputs", () => {
    const { draft } = planted('yearwork')
    expect(draft.people.map((p) => p.workStatus)).toEqual(['working', 'retired'])
    const input = buildDateInput(draft)
    expect(input).not.toBeNull()
    expect(input).toEqual(buildDateInput(DEV_SEEDS.date))
  })

  it("'yearlines' is ENGINE-ACCEPTED: one account by lines whose balance and basis are its lines' sums, and one bank account", () => {
    const { draft } = planted('yearlines')
    const listed = draft.enteredAccounts.filter((a) => a.holdings !== undefined)
    expect(listed.map((a) => isBankAccount(a))).toEqual([false, true])
    // Read back through the account drawer's own form, so a plant it would save differently reds.
    for (const a of listed) {
      const form = accountFormFromDraft(draft, { index: draft.enteredAccounts.indexOf(a) }, SEED_BUILD_YEAR)
      expect(accountBalanceOf(form), a.id).toBe(a.valueToday)
      expect(accountBasisOf(form), a.id).toBe(a.basis)
    }
    const funds = listed[0]!.holdings!.flatMap((h) => (h.kind === 'fund' ? [h] : []))
    expect(funds.map((h) => h.ticker)).toEqual(['VTI', 'BND'])
    for (const h of funds) {
      expect(findBlendRow(h.ticker), `${h.ticker}: the fund table knows it`).toBeDefined()
      expect(h.basis, `${h.ticker}: its own cost basis`).toBeDefined()
    }
    const params = buildSpineParams(draft)
    expect(params).not.toBeNull()
    expect(validateParams(params!)).toBeNull()
    expect(runEngine(params!, draft.seed!).kind).toBe('resolved')
  })

  it("the by-lines doctor fails loud on a base with no brokerage account", () => {
    const built = scenarioFromDraft(DEV_SEEDS.retired)
    if (!built.ready) throw new Error('[test setup] retired must be save-ready')
    expect(() => doctorYearlyReturnByLines(built.scenario, RETURN_DAY)).toThrow(/brokerage account/)
  })

  it('the yearly-return doctor fails loud on a base with no tax or healthcare stamp — never a silent no-op', () => {
    const built = scenarioFromDraft(DEV_SEEDS.patypical)
    if (!built.ready) throw new Error('[test setup] patypical must be save-ready')
    const { healthcareVintage: _h, ...noHealth } = built.scenario
    const { taxVintageDetail: _t, ...noTax } = built.scenario
    expect(() => doctorYearlyReturn(noHealth, RETURN_DAY)).toThrow(/tax and a healthcare stamp/)
    expect(() => doctorYearlyReturn(noTax, RETURN_DAY)).toThrow(/tax and a healthcare stamp/)
    // The control: the same base with both stamps doctors cleanly, so the throws above are the guard.
    expect(() => doctorYearlyReturn(built.scenario, RETURN_DAY)).not.toThrow()
  })
})

// ===========================================================================
// U17 §S6 — the ARRIVED plant (`?vault=datearrived`). The hero's arrived arm (`dateInYearsPast`)
// shipped in §S2.5 with UNIT arms only: every aged fixture in this repo crowns its lifestyle track
// BEYOND the elapsed window (`datesplit` at 10 against an elapsed 2), so no live route reached the
// sentence and the four parked aged-surface tone calls had nothing to cold-read. This plant is that
// route. Its properties are MEASURED here through the real doctor → hydrate → date-search chain
// rather than decreed, because every one of them is a claim a crown drift can silently falsify —
// and a plant whose hero quietly reverts to the anchored count reads as a broken FEATURE rather
// than a broken FIXTURE, which costs its reader the whole session.
// ===========================================================================
describe('the arrived aged plant (the first live route to the hero\'s dateInYearsPast arm)', () => {
  // The seeds' own day, never the wall clock's (insight 166): the doctor counts back from the seeds' year, so on a real day
  // in a later year the app's clock reads a year more than it aged the plan by.
  const TODAY = GATE_DAY

  function plantArrived(): { fresh: CurrentScenario; aged: CurrentScenario; depth: number } {
    const built = scenarioFromDraft(DEV_SEEDS.dip)
    expect(built.ready, 'dip must be save-ready').toBe(true)
    if (!built.ready) throw new Error('dip is not save-ready — the arrived plant has no base')
    const aged = doctorArrivedVault(built.scenario, TODAY)
    return { fresh: built.scenario, aged, depth: built.scenario.startCalendarYear - aged.startCalendarYear }
  }

  // Arm 1 — THE MODEL INVARIANT THIS DOCTOR EXISTS TO HOLD. `PersonInputs` (model.ts:99) documents
  // `currentAge === startCalendarYear − birthYear`, and the engine reads a birth year through TWO
  // paths that must agree: the SS sub-engine's stated `p.birthYear` (FRA / DRC / deemed-filing) and
  // the tax overlay's DERIVED `startCalendarYear − currentAge` (simulate.ts:679). Aging the build
  // clock ALONE forks them by the full depth — silently, because nothing in the codec, the hydrator
  // or the sanity layer enforces the invariant. The arm pins all three halves: currentAge frozen
  // (so the engine sees the same household), birthYear moved by the SAME depth, invariant intact.
  it('moves BOTH birth-year clocks together — the model invariant survives the aging, so the engine\'s two birth-year reads cannot fork', () => {
    const { fresh, aged, depth } = plantArrived()
    expect(depth, 'the build clock actually moved (never a silent no-op)').toBeGreaterThan(0)
    expect(aged.people.length).toBe(fresh.people.length)
    aged.people.forEach((p, i) => {
      const before = fresh.people[i]
      expect(before, `person ${i} exists in the fresh scenario`).toBeDefined()
      if (before === undefined) return
      expect(p.currentAge, `person ${i}: currentAge is UNTOUCHED — the engine sees the same household`).toBe(
        before.currentAge,
      )
      expect(p.birthYear, `person ${i}: birthYear moved by the SAME depth as the build clock`).toBe(
        before.birthYear - depth,
      )
      expect(p.currentAge, `person ${i}: currentAge === startCalendarYear − birthYear still holds AFTER aging`).toBe(
        aged.startCalendarYear - p.birthYear,
      )
    })
    // The TWO CLOCKS ARE INDEPENDENT BY DESIGN (§S0): the build year is written once and survives
    // every re-save; `savedAt` is the LAST save. This plant exercises that split deliberately —
    // built six years ago, saved recently — so the save-elapsed line stays under a year and every
    // vintage is legitimately fresh, leaving the BUILD clock as the frame's only aged signal.
    expect(aged.savedAt, 'the last save is RECENT — inside the year').toBeGreaterThan(TODAY - 365)
    expect(aged.savedAt, 'and is genuinely in the past').toBeLessThan(TODAY)
  })

  // Arm 2 — THE ENGINE-ACCEPTANCE PIN (insight 085): a doctored fixture is a new producer of
  // persisted state, and the engine's fail-loud gates are part of its consumer chain. Driven
  // through the REAL date search, so a crown drift, a hydrator refusal, or a year-bound rejection
  // fails HERE (seconds) instead of at a ninety-second Chromium run or, worse, at his cold read.
  it("'datearrived' is ENGINE-ACCEPTED and crowns lifestyle STRICTLY BEHIND the elapsed window — the arrived precondition, measured", async () => {
    const { aged, depth } = plantArrived()
    const hydrated = draftFromScenario(aged)
    expect(hydrated.ok, 'the hydrator accepts the doctored arrived shape').toBe(true)
    if (!hydrated.ok) return
    const input = buildDateInput(hydrated.draft)
    expect(input, 'datearrived: buildDateInput').not.toBeNull()
    const out = await runDateSearch(input!, hydrated.draft.seed!, { tier: 'provisional' })
    expect(out.kind, 'a real dates outcome — never the R19 calm indeterminate').toBe('dates')
    if (out.kind !== 'dates') return
    expect(['confirmed-date', 'window-edge-unconfirmed'], 'lifestyle crowned').toContain(out.lifestyle.kind)
    if (!('offsetYears' in out.lifestyle) || !('offsetYears' in out.floor)) return
    expect(
      out.lifestyle.offsetYears,
      'the lifestyle crown sits STRICTLY behind the elapsed window — the whole precondition for dateInYearsPast',
    ).toBeLessThan(depth)
    // NOT an incidental observation: the floor crowning at 0 is exactly why this plant lights ONE
    // arrived arm and not two. `floorLineText` short-circuits offset 0 BEFORE the three-way split
    // (`dateHero.ts`, mirroring heroLead's free-today precedence), so neither arrived floor arm
    // can fire here — `dateFloorCoveredNow`'s live route is `?vault=datestale`. Arm 3 proves the
    // consequence on the renderer rather than leaving it as a comment.
    expect(out.floor.offsetYears, 'the floor crowns at 0 — the plain covered line, never an arrived arm').toBe(0)
  }, 120_000)

  // Arm 3 — THE RENDERED IDIOM. The crown NUMBERS are not the deliverable; the SENTENCE is. Arm 2
  // could stay green while a renderer change quietly stopped reaching the past arm, so this drives
  // the real exported renderers over the real search output (insight 032: a test that re-derives a
  // producer's arithmetic proves the arithmetic, never that the surface still calls it).
  it('renders the ARRIVED hero sentence and the SHORT-CIRCUITED floor line through the real renderers', async () => {
    const { aged, depth } = plantArrived()
    const hydrated = draftFromScenario(aged)
    if (!hydrated.ok) return
    const input = buildDateInput(hydrated.draft)
    if (input === null) return
    const out = await runDateSearch(input, hydrated.draft.seed!, { tier: 'provisional' })
    if (out.kind !== 'dates') return
    const view = composeDateSplit(out.floor, out.lifestyle)
    expect(view.kind, 'the arrived plant composes a SPLIT').toBe('split')
    if (view.kind !== 'split') return
    if (!('offsetYears' in out.lifestyle)) return

    // The anchor comes from the SHIPPED producer, against the same local-calendar wall year the app
    // reads — never a hand-built literal (the §S0 lesson: a copy of a producer's arithmetic is not
    // a pin, and this arm's whole claim is that the plant's depth reaches the app's predicate).
    const anchor = planClockAnchor(aged.startCalendarYear, epochDayToCalendarYear(TODAY))
    expect(anchor.yearsSincePlanBuilt, 'the app-side clock agrees with the doctor\'s depth').toBe(depth)

    expect(
      heroLead(view.lifestyle, DATE_OFFSET_WINDOW_TOP, anchor),
      'the hero takes the STRICTLY-PAST arm — "That year has passed."',
    ).toBe(slots.dateInYearsPast(aged.startCalendarYear + out.lifestyle.offsetYears))

    // The floor's short-circuit stated as an EQUIVALENCE rather than a re-typed string: under a
    // zero offset the anchored render must be byte-identical to the un-anchored one, which IS what
    // "offset 0 short-circuits before the three-way split" means. Re-typing the covered sentence
    // here would pin the copy, not the branch.
    expect(
      floorLineText(view, DATE_OFFSET_WINDOW_TOP, anchor),
      'offset 0 renders the plain covered line — anchored and un-anchored agree exactly',
    ).toBe(floorLineText(view, DATE_OFFSET_WINDOW_TOP, undefined))
  }, 120_000)

  // Arm 4 — THE FAIL-LOUD GUARD IS REACHABLE. The doctor refuses a base that already violates the
  // invariant, because over such a base shifting birthYear by the depth would PRESERVE the fork
  // rather than close it. A guard nothing exercises is a comment (insight 048).
  it('REFUSES a base that already breaks the invariant, rather than propagating the fork', () => {
    const built = scenarioFromDraft(DEV_SEEDS.dip)
    if (!built.ready) return
    const broken: CurrentScenario = {
      ...built.scenario,
      people: built.scenario.people.map((p, i) => (i === 0 ? { ...p, birthYear: p.birthYear - 3 } : p)),
    }
    expect(() => doctorArrivedVault(broken, TODAY)).toThrow(/model invariant/i)
  })

  // Arm 5 — THE STATELESS REQUIREMENT IS ENFORCED, not merely documented. A priced-state base
  // rejects at any depth ≥1 on the engine's priced-state year bound (simulate.ts:2098-2101), which is
  // insight 085's own origin story — so the doctor fail-louds at the plant instead of shipping a
  // fixture that renders the R19 calm indeterminate and reads as a broken feature.
  it('REFUSES a priced-state base (the insight-085 bound), rather than minting an R19 fixture', () => {
    const built = scenarioFromDraft(DEV_SEEDS.nc)
    if (!built.ready) return
    expect(() => doctorArrivedVault(built.scenario, TODAY)).toThrow(/priced-state base/i)
  })
})

// ===========================================================================
// The working-year tax floor (2026-10-20 — `docs/plans/features/working-year-tax-floor-build-spec.md`
// U3's integration witness; engine tests never import @ui, so it lives here). `dip`'s crowned Y = 5
// candidate, built through the REAL date-route builders (`buildDateInput` → `buildCandidateParams`),
// re-shaped to a ZERO market (stocks and bonds mean 0 / stdDev 0 ⇒ every simple return is exp(0) − 1
// = 0 exactly, and the 0.14 % its fund holds in cash earns 0) over a FIXED 5-year horizon on one path — so the only money that leaves the portfolio
// is year 4's tax, and every figure below is derived BY HAND from the primary IRS table (DND 012 —
// never from `src/engine/constants/tax.ts`, never from the function under test).
//
// THE HAND DERIVATION. Rev. Proc. 2025-32 (read 2026-10-20): §4.01 Table 1 (MFJ) — 10 % to 24,800,
// 12 % to 100,800, 22 % to 211,400; §4.14(1) the 32,200 MFJ standard deduction; §4.03 the 0 % LTCG
// edge at 98,900 of taxable income, 15 % above. The figures below are worked on the 2026 table, then
// restated for 2030 at the end. Calendar 2030 (sim year 4) reads the newest printed table, 2027's (Rev. Proc.
// 2026-35, read 2026-12-23): 10 % to 25,600, 12 % to 104,050, 22 % to 218,250; the 33,200 MFJ standard
// deduction; the 0 % LTCG edge at 102,100. One price step (2.41 %) brings it into 2026's dollars, and the law
// raises it 0.28 % a year slower than prices for the three years after: K = 0.9972³ ÷ 1.0241 = 0.96829 of each.
//   Premises (pinned in the first arm — insight 023, walk every rule boundary first): nobody is 65
//   (age 61 in year 4 ⇒ no §63(f) addition, no senior bonus); no SS (both claim at 62 = year 5); no
//   RMD (born 1969); no ACA (a clamped working year carries no priced premium); no state; no taxable
//   bucket (the draw realizes no gain).
//   Year 4 OPENS at pre-tax 784,000 + 4 × (8,000 deferral + 4,000 match) = 832,000, Roth 299,000 (the
//   contributions credit end-of-year). The 34,000 conversion leaves 798,000 / 333,000, so the
//   proportional draw g is s = 798,000 / 1,131,000 = 798/1131 pre-tax (ordinary income) and the rest
//   Roth (tax-free).
//   B = (75,000 − 8,000) + (35,000 − 0) = 102,000 (the match is not Alex's pay) → taxable 69,800 →
//   T = 10 % × 24,800 + 12 % × 45,000 = 2,480 + 5,400 = 7,880.
//   · I EXCLUDED: 69,800 + 34,000 + s·g = 103,800 + s·g → 2,480 + 12 % × 76,000 + 22 % × (3,000 + s·g)
//     = 12,260 + 0.22·s·g ⇒ +4,380 + 0.22·s·g.
//   · I ORDINARY (B + I = 112,000 → taxable 79,800 → 2,480 + 6,600 = 9,080): 113,800 + s·g → 11,600 +
//     22 % × (13,000 + s·g) = 14,460 + 0.22·s·g ⇒ +5,380 + 0.22·s·g.
//   · I PREFERENTIAL: the ordinary half is the excluded reading's (+4,380 + 0.22·s·g); the 10,000 gain
//     block stacks on 69,800 → 79,800 in the base (all ≤ 98,900: 0 %) and on 103,800 + s·g → with the
//     portfolio's income (all > 98,900: 15 %) ⇒ +1,500 ⇒ +5,880 + 0.22·s·g — the COSTLIEST reading, so
//     it is the charge (the build's decision 4: the plan's "ordinary wins on `dip`" was wrong).
//   T(0, ss) = 0 (no SS), so the year's tax solves g = 5,880 + 0.22·s·g ⇒ g = 5,880 / (1 − 0.22·s).
//   Every s·g lands inside the 22 % bracket (113,800 + s·g ≪ 211,400), so the closed form holds.
//   I = 0 ⇒ only the excluded reading: g = 4,380 / (1 − 0.22·s). B = I = 0 ⇒ today's wage-blind
//   figure: 34,000 + s·g − 32,200 = 1,800 + s·g, all at 10 % ⇒ g = 180 / (1 − 0.10·s).
//   · IN 2030: the deduction and the 12 % top are (33,200 + 104,050) × K = 132,897.50 together, so the 136,000 of
//     pay and conversion reaches 3,102.50 past the 12 % top, not 3,000: 12 % × 34,000 + 10 % × 3,102.50 =
//     4,390.25 excluded, 5,890.25 preferential (the 0 % gains edge, 102,100 × K = 98,862.18, still splits the
//     same way, and the 22 % top, 211,328.80, is still far off), and the wage-blind 34,000 − 33,200 × K =
//     1,852.85 at 10 % = 185.28.
//   Terminal: 1,083,000 + 5 × 12,000 of contributions − g = 1,143,000 − g (the conversion moves dollars
//   between buckets; nothing else leaves).
// ===========================================================================
describe('the working-year tax floor — `dip`’s year-4 conversion priced on top of its pay (U3 integration, hand-derived)', () => {
  const S = 798_000 / 1_131_000 // = 798/1131, the year-4 draw's pre-tax share
  const K = 0.9972 ** 3 / 1.0241 // what 2030 keeps of a printed 2027 bracket top or deduction, in 2026's dollars
  const EXCLUDED = 0.12 * 34_000 + 0.1 * (102_000 + 34_000 - (33_200 + 104_050) * K) // 4,390.25
  const G_I_ON = (EXCLUDED + 1_500) / (1 - 0.22 * S) // ≈ 6,972.57 — the preferential reading
  const G_I_OFF = EXCLUDED / (1 - 0.22 * S) // ≈ 5,196.95 — the excluded reading alone
  const G_WAGE_BLIND = (0.1 * (34_000 - 33_200 * K)) / (1 - 0.1 * S) // ≈ 199.35 — the floor-absent arm
  const END = 1_083_000 + 5 * 12_000 // 1,143,000

  const zeroMarket = (p: SimulationParams): SimulationParams => ({
    ...p,
    market: { ...p.market, stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 } }, ...(p.cash !== undefined ? { cash: { ...p.cash, realReturn: 0 } } : {}),
    longevityMode: 'fixed-horizon',
    maxHorizonYears: 5,
  })
  const builtInput = (): DateSearchInput => {
    const input = buildDateInput(DEV_SEEDS.dip)
    if (input === null) throw new Error('dip must build a date input')
    return input
  }
  const candidate = (input: DateSearchInput): SimulationParams => zeroMarket(buildCandidateParams(input, 5, 1))
  /** One deterministic path. The band fan observes the ESSENTIALS-FLOOR pass (dip carries a budget),
   *  so the floor pass's year-end balances are visible beside the full pass's terminal + taxAware. */
  const run = (p: SimulationParams) => {
    const out = simulate(p, DEV_SEEDS.dip.seed!, { bandFan: true, bandFanTrack: 'floor' })
    if (out.indeterminate) throw new Error(`unexpected indeterminate: ${out.reason}`)
    if (out.infeasible) throw new Error(`unexpected infeasible: ${out.reason}`)
    return out.distribution
  }

  it('the derivation’s premises hold on the BUILT candidate (insight 023 — every rule boundary walked first)', () => {
    const input = builtInput()
    expect(input.workingYearInvestmentByPerson, 'I rides the built date input (KTD11)').toEqual([10_000, 0])
    const p = candidate(input)
    expect(
      p.people.map((x) => [x.currentAge, x.retirementAge, x.socialSecurityClaimAge, x.birthYear, x.earnedIncomeReal]),
      'both stop at 62 (Y = 5) and claim at 62 (year 5) — no SS, no 65, no RMD in years 0–4',
    ).toEqual([
      [57, 62, 62, 1969, 75_000],
      [57, 62, 62, 1969, 35_000],
    ])
    const o = p.overlay!
    expect(o.taxEnabled).toBe(true)
    expect(o.filing).toBe('mfj')
    expect(o.startCalendarYear, 'year 4 is calendar 2030').toBe(2026)
    expect(o.retirementState, 'no state priced').toBeUndefined()
    expect(o.buckets).toEqual({ taxable: 0, pretax: 784_000, roth: 299_000 })
    expect(o.conversions?.slice(0, 5), 'the absolute-year conversion: year 4 only inside the horizon').toEqual([
      0, 0, 0, 0, 34_000,
    ])
    // W rides the accumulation since U10 (the seed's own $36,000 quote), and with it — under W alone — the
    // employer's HSA stream the own-deposits line takes back out ($0 here: no HSA). Against $110,000 of pay
    // no working year runs short (measured 2026-10-30: zero short path-years at every offset, both tiers)
    // and nobody has claimed before year 5, so no earnings test reaches years 0–4 — the derivation below is
    // W-blind.
    expect(o.accumulation, 'the Y-truncated streams + the raw investment vector + the seed’s W').toEqual({
      contributionsByPerson: [{ pretax: [8_000, 8_000, 8_000, 8_000, 8_000], employerMatch: [4_000, 4_000, 4_000, 4_000, 4_000] }, {}],
      workingYearInvestmentByPerson: [10_000, 0],
      workingYearCostReal: 36_000,
      employerHsaByPerson: [
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ],
    })
    expect(o.enrolledPremium?.slice(0, 5), 'no priced ACA premium in a working year').toEqual([0, 0, 0, 0, 0])
    expect(o.medicareOnsetSimYear, 'nobody Medicare-enrolled inside the 5-year horizon').toEqual([8, 8])
    expect(p.drawdownPolicy).toBe('proportional')
    expect(p.budget, 'a budget ⇒ the essentials-floor pass runs (the floor-track arm below)').toBeDefined()
  })

  it('I = 10,000 (the built input): the PREFERENTIAL reading prices year 4 — lifetime tax = 5,890.25 / (1 − 0.22·s), terminal = 1,143,000 − g, buckets split by s', () => {
    const d = run(candidate(builtInput()))
    const tax = d.taxAware!.lifetimeTaxPaidReal[0]!
    // Lifetime = year 4's tax alone: years 0–3 carry no portfolio income, so their charge is exactly 0.
    expect(tax).toBeCloseTo(G_I_ON, 6)
    expect(d.terminalValuesReal[0]).toBeCloseTo(END - G_I_ON, 6)
    // Per bucket: pre-tax 798,000 − s·g + the year-4 12,000 credit; Roth 333,000 − (1 − s)·g; no taxable.
    expect(d.taxAware!.terminalPretaxReal[0]).toBeCloseTo(798_000 + 12_000 - S * G_I_ON, 6)
    expect(d.taxAware!.terminalRothReal[0]).toBeCloseTo(333_000 - (1 - S) * G_I_ON, 6)
    expect(d.taxAware!.terminalTaxableReal[0]).toBe(0)
  })

  it('I = 0 (the built input with the investment vector stripped): the excluded reading alone — 4,390.25 / (1 − 0.22·s); I-on and I-off differ', () => {
    const { workingYearInvestmentByPerson: _stripped, ...withoutI } = builtInput()
    const off = run(candidate(withoutI))
    const offTax = off.taxAware!.lifetimeTaxPaidReal[0]!
    expect(offTax).toBeCloseTo(G_I_OFF, 6)
    expect(offTax, 'the figure by hand').toBeCloseTo(4_390.2505 / (1 - 0.22 * S), 3)
    expect(off.terminalValuesReal[0]).toBeCloseTo(END - G_I_OFF, 6)
    const onTax = run(candidate(builtInput())).taxAware!.lifetimeTaxPaidReal[0]!
    expect(onTax, 'I is live: the 10,000 moves the year-4 tax').not.toBe(offTax)
    // The move is the preferential block's own 1,500, grossed up: 1,500 / (1 − 0.22·s).
    expect(onTax - offTax).toBeCloseTo(1_500 / (1 - 0.22 * S), 6)
  })

  it('a ZERO-VALUED stream (no pay, no investment ⇒ B = I = 0) passes R8 and prices exactly the wage-blind figure — 185.28 / (1 − 0.10·s)', () => {
    const p = candidate(builtInput())
    const zeroValued: SimulationParams = {
      ...p,
      // No pay: Alex's 8,000 deferral above 0 pay floors at 0 per person, so B = 0; no vector ⇒ I = 0.
      people: p.people.map((x) => ({ ...x, earnedIncomeReal: 0 })),
      overlay: { ...p.overlay!, accumulation: { contributionsByPerson: p.overlay!.accumulation!.contributionsByPerson } },
    }
    const d = run(zeroValued) // resolves ⇒ the present-but-zero entries pass the R8 cross-check
    const tax = d.taxAware!.lifetimeTaxPaidReal[0]!
    expect(tax).toBeCloseTo(G_WAGE_BLIND, 6)
    expect(tax, 'the floor-absent figure by hand').toBeCloseTo(185.2846 / (1 - 0.1 * S), 3)
    expect(d.terminalValuesReal[0]).toBeCloseTo(END - G_WAGE_BLIND, 6)
  })

  it('the ESSENTIALS-FLOOR pass inherits the same outside income: its year-4 end balance equals the full pass’s terminal exactly', () => {
    // `simulate` surfaces no floor-pass TAX (taxAware is full-track only), but the floor pass's BALANCES
    // are observable through the floor-track band fan. Every year here is clamped, so the floor pass's
    // net is 0 too and its year-4 end balance is 1,143,000 − (its own year-4 tax): equal by Object.is to
    // the full pass's terminal ⇒ both passes priced year 4 identically. A floor pass that lost the
    // stream would throw the R8 cross-check (the mask rides with it); one that lost both would price
    // the wage-blind 199.35 and end ~6,773 higher.
    const d = run(candidate(builtInput()))
    expect(d.floor, 'the floor pass ran').toBeDefined()
    const fan = d.bandFan!.byYear
    expect(fan.map((y) => y.yearsFromNow)).toEqual([0, 1, 2, 3, 4, 5])
    for (let k = 1; k <= 4; k++) {
      expect(fan[k]!.p50, `end of year ${k - 1}: the contributions alone — no tax, no draw`).toBeCloseTo(1_083_000 + 12_000 * k, 6)
    }
    expect(Object.is(fan[5]!.p50, d.terminalValuesReal[0]), 'floor pass year-4 end ≡ full pass terminal').toBe(true)
    expect(fan[5]!.p50).toBeCloseTo(END - G_I_ON, 6)
  })
})

// ---------------------------------------------------------------------------
// The pay check's W on the seeds (`docs/plans/features/working-year-pay-check-build-spec.md` U8, U10,
// U13). U10's general rule: EVERY date seed carries a confirmed W minted on its OWN final draft
// (`withConfirmedW`), and no spine seed carries one. The stale-W witness is the one exception, minted on
// `date`'s draft before its spending moved. Aged plants model a save made after this build shipped, so
// each carries its base's W through its doctor, still fresh — except `wyclock`, whose STAMP is aged on
// purpose (its answer stays fresh; the clock is what fires).
// ---------------------------------------------------------------------------
describe('the pay check’s W on the seeds (U8, U10, U13)', () => {
  // At or after the first unambiguous save day, as the typical seeds' arm above says (the ship-day date bomb).
  const TODAY = Math.max(currentEpochDay(), FIRST_UNAMBIGUOUS_SAVE_DAY)
  const keys = Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[]

  it('every date seed carries W and no spine seed does — no const literal leaks it into a spread', () => {
    const carrying = keys.filter((k) => DEV_SEEDS[k].workingYearCost !== undefined).sort()
    expect(carrying).toEqual(keys.filter((k) => isDateRoute(DEV_SEEDS[k])).sort())
    // Named, so a seed that falls off the date route cannot take its W with it unseen.
    expect(carrying).toEqual([
      'atceiling', 'birthmonth', 'date', 'date65', 'dateborder', 'datecoststale', 'datefixed', 'datefloorceiling', 'dateguardrails', 'datehsas', 'dateinherit', 'datelateleftover', 'dateloan', 'datemixed', 'datenc', 'datencguardrails', 'daterepeat', 'daterising', 'datesaved',
      'datesavedfourbuckets', 'datesavedmoved', 'datesavedrisen', 'datesavedrisenlater', 'datesavedrisenshort', 'datesavedstale', 'datesavedtyped',
      'datesavedtypedcrowned', 'datesavedtypedmoved', 'datesavedtypednearline', 'datesavedtypedpension', 'datesavedtypedsticky', 'dateshort',
      'datesolo',
      'datesplit', 'datetwostops', 'dip', 'dipkept', 'tablewidest',
    ])
  })

  it('every W-carrying seed reads NOT stale through the one predicate — except the six stale-W witnesses', () => {
    const STALE = ['datecoststale', 'datesavedstale', 'datesavedrisen', 'datesavedrisenshort', 'datesavedrisenlater', 'datesavedfourbuckets']
    for (const [key, d] of Object.entries(DEV_SEEDS)) {
      if (d.workingYearCost === undefined) continue
      expect(isWorkingYearCostStale(d), key).toBe(STALE.includes(key))
    }
  })

  it('every aged plant built through its OWN doctor reads not stale — its W rides the save untouched', () => {
    const plants = Object.entries(AGED_PLANTS)
    expect(plants.map(([k]) => k).sort()).toEqual([
      'datearrived', 'datestale', 'passedworking', 'rec', 'recbudget', 'recbudgetguardrails', 'recold', 'recpa', 'stale', 'statestale', 'wyclock',
      'yearfailing', 'yearfailingentered', 'yearfailingwidest', 'yearlines', 'yearofftrack', 'yearpa', 'yearpafailing', 'yearpafailingone',
      'yearpaofftrackone', 'yearpaone', 'yearparec', 'yearparecone', 'yearpasurplus', 'yearrec', 'yearsurplus', 'yearsurpluswidest', 'yeartwostops', 'yearwork', 'yearworkstyled',
    ])
    for (const [key, plant] of plants) {
      const built = scenarioFromDraft(DEV_SEEDS[plant!.base])
      if (!built.ready) throw new Error(`[test setup] ${key}'s base ${plant!.base} must be save-ready`)
      const hydrated = draftFromScenario(plant!.doctor(built.scenario, TODAY))
      if (!hydrated.ok) throw new Error(`[test setup] ${key} must hydrate: ${hydrated.detail}`)
      expect(hydrated.draft.workingYearCost, `${key} carries exactly its base's W`).toEqual(DEV_SEEDS[plant!.base].workingYearCost)
      expect(isWorkingYearCostStale(hydrated.draft), key).toBe(false)
    }
  })

  it('a minted W is the "yes" the W step would store on that seed’s OWN draft — its own quote, its own reading', () => {
    // Each quote HAND-DERIVED from the seed's literal (never through KTD5's function — DND 012): the
    // spending figure where no budget governs; with one, the lines active in year 0 plus the
    // out-of-pocket medical figure, minus a discretionary line that ends or starts later.
    const quoted = (quotedReal: number, stateTaxReading: 'unpriced' | 'agi-derived' = 'unpriced') => ({
      kind: 'confirmed',
      quotedReal,
      stateTaxReading,
    })
    expect(DEV_SEEDS.date.workingYearCost).toEqual(quoted(84_000))
    expect(DEV_SEEDS.atceiling.workingYearCost).toEqual(quoted(84_000))
    expect(DEV_SEEDS.datesolo.workingYearCost).toEqual(quoted(84_000))
    expect(DEV_SEEDS.datehsas.workingYearCost).toEqual(quoted(84_000))
    expect(DEV_SEEDS.dateborder.workingYearCost).toEqual(quoted(74_000))
    // 20,000 + 4,000 + 10,000 + 6,000 + 6,000 essentials, 14,000 + 6,000 lifelong discretionary, + 8,000 medical.
    expect(DEV_SEEDS.datesplit.workingYearCost).toEqual(quoted(74_000))
    // 24,000 + 5,000 + 12,000 + 6,000 + 5,000 essentials, 26,000 + 12,000 lifelong discretionary, + 8,000 medical.
    expect(DEV_SEEDS.datemixed.workingYearCost).toEqual(quoted(98_000))
    // Home 20,000 + Living 16,000; the go-go travel line ends (year 3), so it is left out; no medical figure.
    expect(DEV_SEEDS.dip.workingYearCost).toEqual(quoted(36_000))
    expect(DEV_SEEDS.date65.workingYearCost).toEqual(quoted(78_000))
    // NC's base system starts from federal AGI.
    expect(DEV_SEEDS.datenc.workingYearCost).toEqual(quoted(78_000, 'agi-derived'))
    expect(DEV_SEEDS.dateshort.workingYearCost).toEqual(quoted(70_000))
  })

  it('the stale-W witness is `date`’s answer after its spending moved: $84,000 confirmed, $78,000 now (quote moved, reading did not)', () => {
    expect(DEV_SEEDS.datecoststale.workingYearCost).toEqual({ kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced' })
    expect(DEV_SEEDS.datecoststale.annualSpendingReal).toBe(78_000)
    expect(workingYearCostStaleness(DEV_SEEDS.datecoststale)).toEqual({ quoteMoved: true, readingMoved: false })
    // Everything else is `date`’s own draft — whose own W (U10) is the same answer, still fresh there.
    expect(DEV_SEEDS.date.workingYearCost).toEqual(DEV_SEEDS.datecoststale.workingYearCost)
    const { workingYearCost: _w, annualSpendingReal: _s, ...rest } = DEV_SEEDS.datecoststale
    const { workingYearCost: _dw, annualSpendingReal: _ds, ...dateRest } = DEV_SEEDS.date
    expect(rest).toEqual(dateRest)
  })

  // U6's SEED SWEEPS, owed to U10 (U6: "The seed sweeps run in U10"). On every W-carrying buildable date
  // seed, the money picture's year 0 IS the run's own year 0 (`Object.is`, through the probe hook, on the run
  // the picture describes: the window-top candidate, one path, nobody dies), every named later year's cash is
  // its own year's, every year the RUN finds short is named (the producer-omission oracle), and the shown
  // lines sum to the bottom line exactly. U6a pinned the same on test-local constructs; this is the seeds.
  it('the money picture’s year 0 IS the run’s own on every W-carrying seed, every short year is named, and the shown lines sum to the bottom line', () => {
    let swept = 0
    for (const key of keys) {
      const d = DEV_SEEDS[key]
      if (d.workingYearCost === undefined || missingRequiredFacts(d).length > 0) continue
      const ledger = workingYearLedgerForRun(d)
      if (ledger === 'unknown') throw new Error(`${key}: a buildable W-carrying seed must draw a picture`)
      const params = { ...buildCandidateParams(buildDateInput(d)!, DATE_OFFSET_WINDOW_TOP, 1), longevityMode: 'fixed-horizon' as const }
      const byYear: WorkingYearCashLines[] = []
      const run = simulate(params, d.seed!, { _workingYearProbe: { checkComposed: (t, _floor, lines) => (byYear[t] = lines) } })
      expect(run.indeterminate === true || run.infeasible === true, `${key}: the run resolves`).toBe(false)
      // The picture ends at the first stop; a run whose smaller job follows it goes on checking its own years.
      expect(byYear.length, `${key}: the run composed a check in every working year`).toBe(DATE_OFFSET_WINDOW_TOP + (d.laterStop?.years ?? 0))
      const l = byYear[0]!
      const y0 = ledger.year0
      expect(Object.is(y0.comingIn.pay.exact, l.pay), `${key}: pay`).toBe(true)
      expect(Object.is(y0.comingIn.socialSecurity.exact, l.socialSecurity), `${key}: Social Security paid`).toBe(true)
      expect(Object.is(y0.comingIn.otherIncome.exact, l.ongoingIncome), `${key}: other income`).toBe(true)
      expect(Object.is(y0.goingOut.payrollTax.exact, l.payroll.total), `${key}: payroll tax`).toBe(true)
      expect(Object.is(y0.goingOut.taxOnOutsideIncome.exact, l.taxOnOutsideIncome), `${key}: tax on the outside income`).toBe(true)
      expect(Object.is(y0.goingOut.ownDeposits.exact, l.ownDeposits), `${key}: own deposits`).toBe(true)
      expect(Object.is(y0.goingOut.workingYearCost.exact, l.workingYearCost), `${key}: W`).toBe(true)
      // Gap 4's U12: the loan line is the run's own, present exactly where the run's year 0 charges a loan.
      expect('loanPayments' in y0.goingOut, `${key}: a loan line exactly where the run charges one`).toBe('loanPayments' in l)
      expect(Object.is(y0.goingOut.loanPayments?.exact, l.loanPayments), `${key}: the loan payments`).toBe(true)
      expect(Object.is(y0.cash, l.cash), `${key}: the cash`).toBe(true)
      for (const y of ledger.laterYears) expect(Object.is(y.cash, byYear[y.yearsIn]!.cash), `${key}: year ${y.yearsIn}'s cash`).toBe(true)
      const named = new Set(ledger.laterYears.map((y) => y.yearsIn))
      for (let t = 1; t < DATE_OFFSET_WINDOW_TOP; t++) {
        if (workingYearBottomLine(byYear[t]!.cash) < 0) expect(named.has(t), `${key}: the run's short year ${t} is named`).toBe(true)
      }
      // The whole-window rebuild's every-year field (KTD1): EVERY year of the window is the run's own, named or not, its
      // print on the one grain — so a year the picture does not list can never be read off the listed year before it.
      expect(ledger.workingYears.length, `${key}: one entry per working year of the window`).toBe(DATE_OFFSET_WINDOW_TOP)
      ledger.workingYears.forEach((w, t) => {
        expect(w.yearsIn, `${key}: entry ${t} is year ${t}`).toBe(t)
        expect(w.calendarYear, `${key}: entry ${t}'s calendar year`).toBe(y0.calendarYear + t)
        expect(Object.is(w.cash, byYear[t]!.cash), `${key}: year ${t}'s cash is the run's`).toBe(true)
        expect(w.bottomLine, `${key}: year ${t}'s print`).toBe(workingYearBottomLine(byYear[t]!.cash))
      })
      expect(ledger.workingYears[0]!.bottomLine, `${key}: entry 0 is year 0's own print`).toBe(y0.bottomLine)
      for (const y of ledger.laterYears) expect(y.bottomLine, `${key}: year ${y.yearsIn} as listed`).toBe(ledger.workingYears[y.yearsIn]!.bottomLine)
      const shown =
        y0.comingIn.pay.dollars + y0.comingIn.socialSecurity.dollars + y0.comingIn.otherIncome.dollars -
        y0.goingOut.payrollTax.dollars - y0.goingOut.taxOnOutsideIncome.dollars - y0.goingOut.ownDeposits.dollars -
        y0.goingOut.workingYearCost.dollars - (y0.goingOut.loanPayments?.dollars ?? 0)
      expect(shown, `${key}: the shown lines sum to the bottom line`).toBe(y0.bottomLine)
      swept++
    }
    // Every buildable date seed carries W (the arm above), so this is all twenty of them, the short seed, the
    // later-left-over witness (U15), build 2's three saved witnesses (U9), U11's risen twin and its two (ae) arms
    // (short at the quote, a later year short at the quote), U11 walk 6's retype (R1: a typed W, fresh), the
    // four-bucket twin (council (6)), the retype after a move (the walk-6 round review's pair), the whole-window
    // rebuild's two (the pension household and the crowned one), the tax rider's two walk-8 twins (the near-line
    // household and the all-sticky one), the year-by-year table's widest household (the workbench's U7), gap 4's
    // repeat witness (`daterepeat`, U3), its two rated-line witnesses (`datefixed`, `daterising`, U4), gap 5's
    // one-time money witness (`dateinherit`, U3), gap 4's working-year loan witness (`dateloan`, U12: its year-0 loan
    // line is in the sum above) and gap 9's still-working rule seeds (`dateguardrails`, U5; `datencguardrails`, U7;
    // `datefloorceiling`, U11's B12) included, and `datesolo` (health cover before 65: Sam's own premium comes from savings, so
    // the check's lines are `date`'s own).
    expect(swept, 'the sweep reached every buildable W-carrying seed').toBe(37)
  })

  // The whole-window rebuild's every-year field (KTD1) on two witnesses the typed-below line reads. A (`datesavedtyped`):
  // ten working years, 2026 through 2035, entry 0 year 0's own. The DRIFT household (the round review's RF-A construction:
  // `datesavedrisen` with Sam's $10,000 nominal-flat alimony, typed at $84,000): its alimony shrinks in real terms every
  // year, so the years the picture does not list print figures of their own, below the listed year before them — the
  // case where carrying a listed row forward reads wrong (the plan's NEGATIVE). Each print is worked by hand below
  // from the printed tables (until 2026-12-23 it was the plan's research probe's, amended), and the sweep above
  // cross-checks each against the run.
  it('the every-year field: A has ten entries, 2026 through 2035; the drift household’s unlisted years print their own figures', () => {
    const a = workingYearLedgerForRun(DEV_SEEDS.datesavedtyped)
    if (a === 'unknown') throw new Error('datesavedtyped draws a picture')
    expect(a.workingYears.map((w) => w.calendarYear)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035])
    expect(a.workingYears[0]!.bottomLine).toBe(a.year0.bottomLine)
    expect(Object.is(a.workingYears[0]!.cash, a.year0.cash)).toBe(true)
    const alimony: NonNullable<ScenarioDraft['incomeStreams']>[number] = {
      ownerIndex: 1,
      type: 'alimony',
      executedAfter2018: true,
      annualRealToday: 10_000,
      startAge: 50,
      endAge: 90,
      colaMode: 'nominal-flat',
      survivorPct: 0,
    }
    const drift = writeEnteredWorkingYearCost({ ...DEV_SEEDS.datesavedrisen, incomeStreams: [alimony] }, 84_000, 'year')
    const ledger = workingYearLedgerForRun(drift)
    if (ledger === 'unknown') throw new Error('the drift household draws a picture')
    expect(ledger.laterYears.map((y) => y.calendarYear), 'the picture lists only the event years').toEqual([2031, 2033, 2035])
    // Each year's cash is 150,000 of pay + Sam's 10,000 of alimony ÷ 1.03ⁿ (his own 3% estimate, a flat dollar amount) + Social
    // Security − 11,475 of payroll tax − 20,000 of deposits − 84,000 − the federal tax, printed rounded down. The costliest
    // reading taxes the 30,000 of investment income as ordinary, so the tax tops out in the 22% bracket: 22% of the income less
    // C, C = 22% × the deduction + 10% × the 12% top + 2% × the 10% top.
    //   2026: C = 22% × 32,200 + 10% × 100,800 + 2% × 24,800 = 17,660, the tax 35,200 − 17,660 = 17,540: 26,985.
    //   From 2027 the 2027 table: C = 22% × 33,200 + 10% × 104,050 + 2% × 25,600 = 18,221, + 22% × 1,700 = 374 for each person 65
    //   (Sam from 2031, both from 2033), × 0.9972^(year − 2027) ÷ 1.0241. So C is 17,792.21 in 2027, over 2026's: that year's tax
    //   is lower, 17,407.79. By 2030 it is 17,643.17, under it.
    // Sam's 24,000 of benefits start in 2033 and Alex's 27,999.60 in 2035, 85% of each taxed. 2035's income is $204,199.66,
    // over Form 8960's line of $250,000 ÷ 1.0241⁹ ≈ $201,771, so the 3.8% surtax adds $92.29. 2033 and 2034 ($180,400) stay
    // under their lines. Raw cash: 26,825.95, 26,493.35, 26,169.13, 25,853.04, 25,905.98, 25,604.46, 45,181.51, 44,893.69,
    // 67,284.29.
    expect(ledger.workingYears.map((w) => w.bottomLine)).toEqual([26_985, 26_825, 26_493, 26_169, 25_853, 25_905, 25_604, 45_181, 44_893, 67_284])
  })

  // Build 2's KTD4 arm (U4): inside the run, year 0's Left over is the money picture's own printed bottom line, on
  // every W-carrying seed. A figure of ENGINE_MAX_DOLLAR caps nothing, so the year-0 credit is R8's other terms:
  // the smaller of the raw cash and the printed figure, wherever that figure is at least $1 (`datenc`'s $1,644.95
  // credits 1,644), and nothing on the short witness, in any year.
  it('build 2 (KTD4): each W seed’s year-0 credit at ENGINE_MAX_DOLLAR is the smaller of its raw cash and its picture’s printed bottom line', () => {
    let swept = 0
    for (const key of keys) {
      const d = DEV_SEEDS[key]
      if (d.workingYearCost === undefined || missingRequiredFacts(d).length > 0) continue
      const ledger = workingYearLedgerForRun(d)
      if (ledger === 'unknown') throw new Error(`${key}: a buildable W-carrying seed must draw a picture`)
      const input: DateSearchInput = { ...buildDateInput(d)!, workingYearLeftOverSavedReal: ENGINE_MAX_DOLLAR }
      const params = { ...buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, 1), longevityMode: 'fixed-horizon' as const }
      const credits: number[] = []
      const run = simulate(params, d.seed!, { _workingYearProbe: { creditComposed: (t, c) => (credits[t] = c) } })
      expect(run.indeterminate === true || run.infeasible === true, `${key}: the run resolves`).toBe(false)
      expect(credits.length, `${key}: a credit composed in every working year`).toBe(DATE_OFFSET_WINDOW_TOP + (d.laterStop?.years ?? 0))
      const y0 = ledger.year0
      const expected = y0.bottomLine >= 1 ? Math.min(y0.cash, y0.bottomLine) : 0
      expect(Object.is(credits[0], expected), `${key}: year 0 credits ${expected}, got ${credits[0]}`).toBe(true)
      if (key === 'datenc') expect(credits[0], 'datenc: the printed grain binds').toBe(1_644)
      if (key === 'dateshort') expect(credits.every((c) => c === 0), 'dateshort: short in year 0, so nothing in any year').toBe(true)
      swept++
    }
    // `dateloan` (gap 4's U12) among them: its year-0 cash is after the loan line, so the credit never counts the lender's money.
    expect(swept, 'the sweep reached every buildable W-carrying seed (the thirty-seven above)').toBe(37)
  })

  // Build 2's U9 (KTD14): the three saved witnesses, each minted through the shipped write. Every figure typed by
  // hand from the primaries (DND 012): `date`'s $16,985 (`workingYearCredit.test.ts`), and the moved witness's
  // $27,537 = pay 165,000 − payroll 12,622.50 (7.65 % under the $184,500 base) − federal tax 20,840 (2026 MFJ:
  // taxable 165,000 + the $30,000 investment income − deposits 20,000 − standard deduction 32,200 = 142,800 →
  // 2,480 + 9,120 + 22 % × 42,000) − deposits 20,000 − W 84,000 = 27,537.50, printed 27,537 (the build-2
  // record's `year0check.mts`: MATCH).
  it('build 2 (U9): `datesaved` carries "All of it" at its own $16,985 into the date input and through the save; otherwise it is `date`', () => {
    const d = DEV_SEEDS.datesaved
    expect(d.workingYearLeftOver).toEqual({ kind: 'saved', quotedReal: 16_985 })
    expect(workingYearLeftOverShownState(d)).toBe('saved')
    expect(buildDateInput(d)!.workingYearLeftOverSavedReal).toBe(16_985)
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('[test setup] datesaved draws a picture')
    expect(ledger.year0.bottomLine, 'its year-0 Left over is its stored figure').toBe(16_985)
    const { workingYearLeftOver: _a, ...rest } = d
    expect(rest).toEqual(DEV_SEEDS.date)
    // The save path keeps the answer: the registry round-trip suites compare two post-save forms and would
    // stay green if the save dropped it, so this reads the save itself.
    const saved = scenarioFromDraft(d)
    if (!saved.ready) throw new Error(saved.detail)
    expect(saved.scenario.workingYearLeftOver).toEqual({ kind: 'saved', quotedReal: 16_985 })
  })

  it('build 2 (U9): `datesavedmoved` is `datesaved` after a raise to $165,000 — W still fresh, the live figure $27,537, the stored $16,985 still carried (saved, moved)', () => {
    const d = DEV_SEEDS.datesavedmoved
    expect(isWorkingYearCostStale(d), 'the quote reads the spending, never the pay').toBe(false)
    expect(workingYearLeftOverLive(d)).toBe(27_537)
    expect(workingYearLeftOverShownState(d)).toBe('saved-moved')
    expect(buildDateInput(d)!.workingYearLeftOverSavedReal, 'the engine takes the smaller itself (R8)').toBe(16_985)
    const { people: [p0, p1], ...rest } = d
    const { people: [s0, s1], ...savedRest } = DEV_SEEDS.datesaved
    expect(rest).toEqual(savedRest)
    expect(p1).toEqual(s1)
    expect({ ...p0, earnedIncomeReal: s0.earnedIncomeReal }).toEqual(s0)
    expect(p0.earnedIncomeReal).toBe(165_000)
  })

  it('build 2 (U9): `datesavedstale` is `datecoststale` with "All of it" stored before the spending moved — waiting on W, and its date input is `datecoststale`’s exactly (R7: nothing carried)', () => {
    const d = DEV_SEEDS.datesavedstale
    expect(d.workingYearLeftOver).toEqual({ kind: 'saved', quotedReal: 16_985 })
    expect(workingYearCostStaleness(d)).toEqual({ quoteMoved: true, readingMoved: false })
    expect(workingYearLeftOverShownState(d)).toBe('waiting-on-w')
    expect(workingYearLeftOverLive(d), 'a stale W still rides at $84,000: never moved').toBe(16_985)
    const { workingYearLeftOver: _a, ...rest } = d
    expect(rest).toEqual(DEV_SEEDS.datecoststale)
    expect(buildDateInput(d)).toEqual(buildDateInput(DEV_SEEDS.datecoststale))
  })

  // U11's RISEN twin (the Caddie record's (p)): the stale-W witness with its spending RAISED past W, so the ONE
  // line the Result and the gate say carries W's sentence, the year-level lean, R12's clause and what a check at
  // the quote adds at most, in that order (the walk's (ae)) — the composition `datesavedstale` can never show
  // (its quote fell, so no lean rides). Every figure is the seed's own input or hand-derived, never read off the
  // product: the yes to $84,000 on `date`'s draft (its spending then), the spending raised to $90,000, the stored
  // $16,985 (`datesaved`'s arm above), and year 0 at $90,000: pay 150,000 − payroll tax 11,475 − tax on outside
  // income 17,540 − deposits 20,000 − W 90,000 = $10,985.
  it('build 2 (U11, (ae)): `datesavedrisen` is `datesaved` with its spending raised to $90,000 — W below the quote, waiting on W, nothing carried (R7), and its line is W’s sentence, R2’s gap lean, the clause, then the most a check adds ($10,985), what lowers it and what a lower figure does', () => {
    const d = DEV_SEEDS.datesavedrisen
    expect(d.workingYearLeftOver).toEqual({ kind: 'saved', quotedReal: 16_985 })
    expect(workingYearCostStaleness(d)).toEqual({ quoteMoved: true, readingMoved: false })
    expect(heldYesBelowQuote(d), 'the yes sits below today’s quote: the lean rides and the Keep door is withheld').toBe(true)
    expect(workingYearLeftOverShownState(d)).toBe('waiting-on-w')
    expect(workingYearLeftOverLive(d), 'a stale W still rides at $84,000: never moved').toBe(16_985)
    expect(workingYearCostStaleNote(d)).toBe(
      `${slots.workingCostStaleQuote('84,000', '90,000')} ${slots.workingCostStaleLeftOverInflated('84,000', '6,000', '90,000', false)}`,
    )
    // Council `wf_7fa86902-35c`'s order: the note, the either-way lead ("update": no Keep door below the quote),
    // "This answer now:" with the stored figure dated, then "If a working year costs $90,000:" and year 0 there.
    // As parts since U11 walk 5's (bi), with after work's $90,000 first under "This answer now:" ((bl)) and why none of
    // the $16,985 is added until they update ((bh)).
    expect(workingYearCostStaleLine(d)).toEqual({
      // On the line the gap comparison is scoped and the survivor part closes it (U11 walk 8's W8-R12 (a)): Sam can die
      // from 2032 (his 66) while Alex still works, and the survivor rule counts 75 % of $84,000 and of $90,000.
      opening: [slots.workingCostStaleQuote('84,000', '90,000'), slots.workingCostStaleLeftOverInflated('84,000', '6,000', '90,000', true), copy.workingCostStaleEitherWayUpdate].join(' '),
      segments: [
        {
          label: copy.workingCostStaleLabelNow,
          sentences: [
            slots.workingCostStaleAfterWork('90,000', true),
            slots.workingCostStaleLeftOverAnswered('16,985'),
            slots.workingCostStaleLeftOverNoneUpdate('16,985', '84,000'),
            slots.workingCostStaleNoSmallerAmount('90,000'),
          ],
        },
        {
          label: slots.workingCostStaleLabelIf('90,000'),
          sentences: [
            slots.workingCostStaleLeftOverIfCapped('10,985', 2026, '90,000', false),
            slots.workingCostStaleEachDollar('90,000', '10,985'),
            slots.workingCostStaleLowerAddsMore('90,000', '10,985', '6,000', '16,985'),
          ],
        },
      ],
      closing: [
        slots.workingCostTypedBelowSurvivorCharges({ typed: '84,000', quote: '90,000', source: 'spending', names: 'answers' }, ['63,000', '67,500']),
        slots.workingCostTypedBelowSurvivorLess({ typed: '84,000', quote: '90,000', source: 'spending', names: 'answers' }, '4,500', 2),
      ],
    })
    const { annualSpendingReal, ...rest } = d
    const { annualSpendingReal: savedSpending, ...savedRest } = DEV_SEEDS.datesaved
    expect(rest, 'otherwise it is `datesaved`').toEqual(savedRest)
    expect([savedSpending, annualSpendingReal]).toEqual([84_000, 90_000])
    // R7: a stale W carries nothing, so the date input is the same household's with no answer at all.
    const { workingYearLeftOver: _a, ...answerless } = d
    expect(buildDateInput(d)).toEqual(buildDateInput(answerless))
  })

  // The risen twin's two other arms (the walk's (ae), council `wf_fc80029e-d93`: "witnesses for laterShort and
  // firstShort"). Figures hand-derived from `date`'s year-0 sum above: at $105,000, 150,000 − 11,475 − 17,540 −
  // 20,000 − 105,000 = −4,015; with Sam's $10,000 of alimony (signed after 2018, so not taxed to Sam: the tax line
  // stays $17,540), year 0 at $105,000 is −4,015 + 10,000 = $5,985 and at the stale $84,000 it is $26,985; the
  // alimony ends at 62, so 2029 (Sam 63) is short as the short arm's 2029 is, by $3,983. After the run, 2033 (a claim) prints left
  // over and no later row is short (b9-2's probe, `u11-ae\probe-latershort.out.txt`): the gain years resume there.
  it('(ae): `datesavedrisenshort` is `datesaved` with its spending raised to $105,000 — waiting on W, nothing carried, and a check at the quote leaves year 0 $4,015 short, so the line says a check adds none of the $16,985', () => {
    const d = DEV_SEEDS.datesavedrisenshort
    expect(d.workingYearLeftOver).toEqual({ kind: 'saved', quotedReal: 16_985 })
    expect(heldYesBelowQuote(d)).toBe(true)
    expect(workingYearLeftOverShownState(d)).toBe('waiting-on-w')
    expect(workingYearLeftOverLive(d), 'a stale W still rides at $84,000').toBe(16_985)
    // Each year's shortfall in year order (`byYear`, which the walk-9 form council's amount rule reads to name each group
    // with its years): $4,015 in 2026 (the derivation above). From 2027 the tax reads the 2027 table, 35,200 − 18,221 ×
    // 0.9972^(year − 2027) ÷ 1.0241 (18,221 = 22% × 33,200 + 10% × 104,050 + 2% × 25,600; 2026's own is 17,660): 17,407.79 in 2027,
    // $132.21 under 2026's 17,540, then a little more each year, 17,556.83 by 2030. Sam's age-65 addition makes the 18,221 18,595
    // from 2031 (+ 22% × 1,700): 17,245.10 and 17,295.38. Each shortfall is that tax − 13,525, printed rounded up.
    expect(workingYearCheckAtQuote(d)).toEqual({
      kind: 'firstShort',
      run: { firstYear: 2026, lastYear: 2032, least: 3_721, most: 4_032, byYear: [4_015, 3_883, 3_933, 3_983, 4_032, 3_721, 3_771] },
    })
    const { annualSpendingReal, ...rest } = d
    const { annualSpendingReal: _s, ...savedRest } = DEV_SEEDS.datesaved
    expect(rest, 'otherwise it is `datesaved`').toEqual(savedRest)
    expect(annualSpendingReal).toBe(105_000)
    const { workingYearLeftOver: _a, ...answerless } = d
    expect(buildDateInput(d), 'R7: nothing carried').toEqual(buildDateInput(answerless))
  })

  it('(ae): `datesavedrisenlater` is the short arm with Sam’s $10,000 of alimony to 62 — waiting on W at $26,985; at the quote year 0 has $5,985 and 2029 comes up $3,983 short', () => {
    const d = DEV_SEEDS.datesavedrisenlater
    expect(workingYearLeftOverShownState(d)).toBe('waiting-on-w')
    expect(workingYearLeftOverLive(d), 'the alimony lifts year 0 at the stale $84,000').toBe(26_985)
    expect(workingYearCheckAtQuote(d)).toEqual({
      kind: 'capped',
      year: 2026,
      leftOver: 5_985,
      laterShort: { firstYear: 2029, lastYear: 2032, least: 3_721, most: 4_032, byYear: [3_983, 4_032, 3_721, 3_771], resumesFrom: 2033 },
    })
    const { incomeStreams, ...rest } = d
    const { incomeStreams: none, ...shortRest } = DEV_SEEDS.datesavedrisenshort
    expect(none).toEqual([])
    expect(rest, 'otherwise it is `datesavedrisenshort`').toEqual(shortRest)
    expect(incomeStreams).toEqual([
      { ownerIndex: 1, type: 'alimony', executedAfter2018: true, annualRealToday: 10_000, startAge: 50, endAge: 62, colaMode: 'real-flat', survivorPct: 0 },
    ])
    const { workingYearLeftOver: _a, ...answerless } = d
    expect(buildDateInput(d), 'R7: nothing carried').toEqual(buildDateInput(answerless))
    // Both plant as vaults (the gate's witnesses): each is save-ready and keeps its answer through the save.
    for (const key of ['datesavedrisenshort', 'datesavedrisenlater'] as const) {
      const saved = scenarioFromDraft(DEV_SEEDS[key])
      if (!saved.ready) throw new Error(`${key}: ${saved.detail}`)
      expect(saved.scenario.workingYearLeftOver, key).toEqual({ kind: 'saved', quotedReal: 16_985 })
    }
  })

  // Council `wf_22858e04-f7a` (6): the gate's route in his first frame with all four bucket rows. The twin adds two
  // accounts that take no deposit, so every working-year figure is `datesavedrisenlater`'s, and its stale line, door and
  // money picture are that seed's to the letter (the fit arm reuses its words); the read-back is what grows.
  // 2026-12-02 (the yearly yield build's KTD18): one picture field differs on purpose — the brokerage account's yield is
  // the portfolio's own income, whose tax savings pays, so year 0 shows the savings-tax line its base does not.
  it('council (6): `datesavedfourbuckets` is `datesavedrisenlater` plus a brokerage and an HSA, no deposit — the same stale line, door and picture, and a gate reading four bucket rows and both benefit rows', () => {
    const d = DEV_SEEDS.datesavedfourbuckets
    const base = DEV_SEEDS.datesavedrisenlater
    const { enteredAccounts, ...rest } = d
    const { enteredAccounts: baseAccounts, ...baseRest } = base
    expect(rest, 'otherwise it is `datesavedrisenlater`').toEqual(baseRest)
    expect(enteredAccounts.slice(0, baseAccounts.length), 'its base’s two accounts, first and unchanged').toEqual(baseAccounts)
    expect(enteredAccounts.slice(baseAccounts.length)).toEqual([
      { id: 'acct-0-brokerage', ownerIndex: 0, kind: 'brokerage', ticker: 'VTI', valueToday: 60_000, basis: 45_000 },
      { id: 'acct-1-hsa', ownerIndex: 1, kind: 'hsa', ticker: 'VTI', valueToday: 18_000 },
    ])
    expect(workingYearLeftOverShownState(d)).toBe('waiting-on-w')
    expect(workingYearLeftOverLive(d)).toBe(26_985)
    const picture = workingYearLedgerForRun(d)
    const basePicture = workingYearLedgerForRun(base)
    if (picture === 'unknown' || picture === null || basePicture === 'unknown' || basePicture === null) throw new Error('both pictures build')
    expect(picture.year0.savingsTaxLine, 'the yield’s tax is drawn from savings (KTD18)').toBe(true)
    expect(basePicture.year0.savingsTaxLine, 'its base has no trigger').toBe(false)
    expect({ ...picture, year0: { ...picture.year0, savingsTaxLine: false } }, 'otherwise no deposit moves, so every figure is its base’s').toEqual(basePicture)
    expect(workingYearCheckAtQuote(d)).toEqual(workingYearCheckAtQuote(base))
    expect(workingYearCostStaleLine(d)).toEqual(workingYearCostStaleLine(base))
    expect(workingYearCostStaleDoor(d)).toEqual(workingYearCostStaleDoor(base))
    // The gate's read-back, composed from the save as the gate composes it: the four rows in bucket order, then both
    // people's benefits by the month.
    const built = scenarioFromDraft(d)
    if (!built.ready) throw new Error(`datesavedfourbuckets: ${built.detail}`)
    expect(built.scenario.workingYearLeftOver, 'it plants as a vault with its answer').toEqual({ kind: 'saved', quotedReal: 16_985 })
    const report = deriveStaleness(built.scenario, TODAY, exposureForDraft(d), { costStale: true, leftOverStale: false })
    const view = composeReentry(built.scenario, report, { costStale: null, leftOverStale: null, typedBelow: null }, [])
    expect(view.balanceRows).toEqual([
      { label: copy.reentryBucketPretax, value: '$900,000' },
      { label: copy.reentryBucketRoth, value: '$200,000' },
      { label: copy.reentryBucketTaxable, value: '$60,000' },
      { label: copy.reentryBucketHsa, value: '$18,000' },
    ])
    expect(view.benefitRows).toEqual([
      { label: 'Alex', value: slots.reentryBenefitMonthly('2,333') },
      { label: 'Sam', value: slots.reentryBenefitMonthly('2,000') },
    ])
  })

  // The walk-6 round review's pair on its own seed (b9-5): `datesavedrisenlater` with its old $84,000 TYPED back in. W is
  // fresh, and the left over moved to $26,985 at the typed figure (the alimony), so R1's line and the moved words speak
  // together; the moved core carries the typed figure, so every host names it.
  it('the pair’s witness: `datesavedtypedmoved` is `datesavedrisenlater` retyped to $84,000 — fresh, moved to $26,985 at it, the core naming the typed figure, and it plants as a vault with its answer', () => {
    const d = DEV_SEEDS.datesavedtypedmoved
    expect(d, 'the seed IS the retype, through the W step’s own write').toEqual(
      writeEnteredWorkingYearCost(DEV_SEEDS.datesavedrisenlater, 84_000, 'year'),
    )
    expect(isWorkingYearCostStale(d), 'a typed figure is fresh').toBe(false)
    expect(workingYearLeftOverShownState(d)).toBe('saved-moved')
    expect(workingYearLeftOverMoved(d)).toEqual({ stored: 16_985, live: 26_985, typedBelow: '84,000' })
    const built = scenarioFromDraft(d)
    if (!built.ready) throw new Error(`datesavedtypedmoved: ${built.detail}`)
    expect(built.scenario.workingYearLeftOver, 'it plants as a vault with its answer').toEqual({ kind: 'saved', quotedReal: 16_985 })
  })

  // The whole-window rebuild's two seeds (walk 8's added targets), each built in `devSeeds.ts` itself (never by importing the
  // test builder, which imports `DEV_SEEDS`) and pinned EQUAL to the builder U3's witness pins read: the pension household
  // (five spans) and the crowned one (a span past the headline's date). Both fresh, both "saved, moved" as TM is, and
  // both plant as a vault with their answer, so walk 8 takes them as `seed:` and `vault:` targets.
  it('the whole-window rebuild’s seeds: `datesavedtypedpension` and `datesavedtypedcrowned` ARE the U3 witness builders’ households — fresh, moved to $26,985 at the typed $84,000, and each plants as a vault with its answer', () => {
    expect(DEV_SEEDS.datesavedtypedpension).toEqual(typedBelowPensionHousehold())
    expect(DEV_SEEDS.datesavedtypedcrowned).toEqual(typedBelowCrownedHousehold())
    expect(DEV_SEEDS.datesavedtypedcrowned.enteredAccounts[0], 'only Alex’s 401(k) differs from TM’s').toMatchObject({ kind: '401k', valueToday: CROWNED_401K })
    expect(DEV_SEEDS.datesavedtypedcrowned.enteredAccounts.slice(1)).toEqual(DEV_SEEDS.datesavedtypedmoved.enteredAccounts.slice(1))
    for (const key of ['datesavedtypedpension', 'datesavedtypedcrowned'] as const) {
      const d = DEV_SEEDS[key]
      expect(isWorkingYearCostStale(d), `${key}: a typed figure is fresh`).toBe(false)
      expect(workingYearLeftOverShownState(d), key).toBe('saved-moved')
      expect(workingYearLeftOverMoved(d), key).toEqual({ stored: 16_985, live: 26_985, typedBelow: '84,000' })
      const built = scenarioFromDraft(d)
      if (!built.ready) throw new Error(`${key}: ${built.detail}`)
      expect(built.scenario.workingYearLeftOver, `${key} plants as a vault with its answer`).toEqual({ kind: 'saved', quotedReal: 16_985 })
    }
  })

  // The tax rider build's walk-8 twins (`docs/plans/features/typed-below-tax-rider-build-spec.md`, walk 8's reads): built in
  // devSeeds.ts and pinned EQUAL to the test witnesses the rider's engine proof and the survivor build's AE1 read. Each
  // figure below is the shipped producer's own (b9-3's probe, 2026-11-16): both are fresh typed figures that read
  // "saved, moved", and both plant as a vault with their answer, so walk 8 takes them as `seed:` and `vault:` targets.
  it('the tax rider’s walk-8 twins: `datesavedtypednearline` IS the near-line household and `datesavedtypedsticky` IS C on an all-sticky budget — fresh, moved, and each plants as a vault with its answer', () => {
    expect(DEV_SEEDS.datesavedtypednearline).toEqual(TM_NEAR_IRMAA_LINE)
    expect(DEV_SEEDS.datesavedtypedsticky).toEqual(councilBudgetHousehold(1))
    const cases = [
      ['datesavedtypednearline', { stored: 16_985, live: 18_185, typedBelow: '84,000' }],
      ['datesavedtypedsticky', { stored: 5_985, live: 20_985, typedBelow: '90,000' }],
    ] as const
    for (const [key, moved] of cases) {
      const d = DEV_SEEDS[key]
      expect(isWorkingYearCostStale(d), `${key}: a typed figure is fresh`).toBe(false)
      expect(workingYearLeftOverShownState(d), key).toBe('saved-moved')
      expect(workingYearLeftOverMoved(d), key).toEqual(moved)
      const built = scenarioFromDraft(d)
      if (!built.ready) throw new Error(`${key}: ${built.detail}`)
      expect(built.scenario.workingYearLeftOver, `${key} plants as a vault with its answer`).toEqual({ kind: 'saved', quotedReal: moved.stored })
    }
  })

  // Build 2's U15 (KTD14): the household R5 never asks, minted dark. Its year 0 prints short, and the run itself
  // finds a left over in a later working year — the gap the filed D7 item names.
  it('build 2 (U15): the later-left-over witness prints short in year 0, and its own run finds a left over in a later working year', () => {
    const d = DEV_SEEDS.datelateleftover
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('datelateleftover: a buildable W-carrying seed must draw a picture')
    expect(ledger.year0.bottomLine, 'year 0 prints short or $0, so the question is never asked (R5)').toBeLessThan(1)
    expect(d.workingYearCost?.kind, 'it carries a confirmed W').toBe('confirmed')
    const params = { ...buildCandidateParams(buildDateInput(d)!, DATE_OFFSET_WINDOW_TOP, 1), longevityMode: 'fixed-horizon' as const }
    const printed: number[] = []
    simulate(params, d.seed!, { _workingYearProbe: { checkComposed: (t, _floor, lines) => (printed[t] = workingYearBottomLine(lines.cash)) } })
    expect(printed[0], 'the run’s own year 0 is the picture’s').toBe(ledger.year0.bottomLine)
    // The docblock's mechanism, pinned (the Phase A review): Alex's own benefit arrives in full in the year she
    // turns 67 (born 1963, so 2030, year 4 of a 2026 start), past the earnings test. Years 1–3 still run short,
    // and every working year from year 4 has a left over of at least $1.
    expect(printed.length, 'ten working years at the window top').toBe(DATE_OFFSET_WINDOW_TOP)
    expect(printed.slice(1, 4).every((x) => x < 1), 'years 1–3 run short').toBe(true)
    expect(printed.slice(4).every((x) => x >= 1), 'every working year from year 4 has a left over').toBe(true)
  })

  it('the short witness’s money picture runs SHORT in year 0 and in every later working year, with Social Security held back', () => {
    const ledger = workingYearLedgerForRun(DEV_SEEDS.dateshort)
    expect(ledger).not.toBe('unknown')
    if (ledger === 'unknown') return
    expect(ledger.year0.bottomLine).toBeLessThan(0)
    expect(ledger.year0.socialSecurityHeldBack.dollars).toBeGreaterThan(0)
    // Every later working year is named (a short year always is) and short.
    expect(ledger.laterYears.map((y) => y.yearsIn)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (const y of ledger.laterYears) expect(y.bottomLine, `year ${y.yearsIn}`).toBeLessThan(0)
  })

  // U10's "the short seed draws on every working path-year", through the RUN on drawn futures (the arm above
  // reads the no-death picture). Measured 2026-10-30 at both tiers, every offset: short on every checked
  // path-year (`b9-u10-tools\precount.mts`); here 200 paths at the window top, the full pass only (no budget).
  it('the short witness draws on EVERY working path-year of 200 drawn futures — the run itself, not only the picture', () => {
    const input = buildDateInput(DEV_SEEDS.dateshort)!
    let checked = 0
    let short = 0
    const res = simulate(buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, 200), DEV_SEEDS.dateshort.seed!, {
      _workingYearProbe: {
        checkDrawn: (_t, x) => {
          checked++
          if (x.shortfall > 0) short++
        },
      },
    })
    expect(res.indeterminate === true || res.infeasible === true, 'the run resolves').toBe(false)
    expect(checked, 'non-vacuous: the run checked its working years').toBeGreaterThan(1_000)
    expect(short, 'every checked working path-year runs short').toBe(checked)
  })

  it('doctorWorkingYearsStaleVault ages ONLY the working-years stamp and savedAt, and its clock fires in ISOLATION', () => {
    const built = scenarioFromDraft(DEV_SEEDS.dateshort)
    expect(built.ready, 'dateshort must be save-ready').toBe(true)
    if (!built.ready) return
    const aged = doctorWorkingYearsStaleVault(built.scenario, TODAY)
    expect(aged.dateVintage!.workingYearsVintage).toBe(agedWorkingYearsVintage(built.scenario.dateVintage!.workingYearsVintage!))
    expect(aged.dateVintage!.workingYearsVintage).not.toBe(built.scenario.dateVintage!.workingYearsVintage)
    // Nothing the quote or the run reads moved, so the W answer stays fresh (no re-mint).
    const { savedAt: _a, dateVintage: _b, ...agedRest } = aged
    const { savedAt: _c, dateVintage: _d, ...builtRest } = built.scenario
    expect(agedRest).toEqual(builtRest)
    const report = deriveStaleness(aged, TODAY, exposureForDraft(DEV_SEEDS.dateshort), {
      costStale: isWorkingYearCostStale(DEV_SEEDS.dateshort),
      leftOverStale: false,
    })
    expect(report.workingYear).toEqual({ vintageMoved: true, costStale: false, leftOverStale: false })
    expect(report.rulesMoved).toBe(true)
    expect(report.controls.taxMoved).toBe(false)
    expect(report.controls.stateTaxMoved).toBe(false)
    expect(report.healthcare.moved).toBe(false)
    expect(report.date).toEqual({ contributionMoved: false, blendMoved: false })
    expect(composeReentry(aged, report, { costStale: null, leftOverStale: null, typedBelow: null }, []).noteLines).toEqual([copy.stalenessWorkingYears])
  })

  it('the light doctor is ENGINE-ACCEPTED: the aged vault hydrates, builds and dates like the fresh seed (insight 085)', async () => {
    const built = scenarioFromDraft(DEV_SEEDS.dateshort)
    if (!built.ready) return
    const aged = doctorWorkingYearsStaleVault(built.scenario, TODAY)
    const hydrated = draftFromScenario(aged)
    expect(hydrated.ok, 'the hydrator accepts the doctored vault').toBe(true)
    if (!hydrated.ok) return
    const input = buildDateInput(hydrated.draft)
    expect(input, 'buildDateInput').not.toBeNull()
    expect(input!.workingYearCostReal, 'the doctored vault still carries its W').toBe(70_000)
    const out = await runDateSearch(input!, hydrated.draft.seed!, { tier: 'provisional' })
    expect(out.kind, 'a dates outcome, never a refusal').toBe('dates')
  }, 120_000)

  // `?vault=wyclock` — the registry plant (`AGED_PLANTS.wyclock`, the light doctor over `date`), driven
  // the way `runPlantDevVault` + the unlock gate drive it: build, doctor, hydrate, read the exposure off
  // the HYDRATED draft. The working-years line must be the gate's ONLY note (the `statestale` precedent).
  it("'wyclock' fires the working-years clock in ISOLATION on the unlock gate — one note, and the affirm runs `date`'s own inputs", () => {
    const plant = AGED_PLANTS.wyclock
    expect(plant?.base, 'the plant rides the flagship date household').toBe('date')
    expect(plant?.doctor, 'through the light doctor').toBe(doctorWorkingYearsStaleVault)
    const built = scenarioFromDraft(DEV_SEEDS.date)
    if (!built.ready) throw new Error('[test setup] date must be save-ready')
    const aged = plant!.doctor(built.scenario, TODAY)
    const hydrated = draftFromScenario(aged)
    if (!hydrated.ok) throw new Error(`[test setup] wyclock must hydrate: ${hydrated.detail}`)
    const report = deriveStaleness(aged, TODAY, exposureForDraft(hydrated.draft), {
      costStale: isWorkingYearCostStale(hydrated.draft),
      leftOverStale: false,
    })
    expect(report.workingYear).toEqual({ vintageMoved: true, costStale: false, leftOverStale: false })
    expect(composeReentry(aged, report, { costStale: null, leftOverStale: null, typedBelow: null }, []).noteLines).toEqual([copy.stalenessWorkingYears])
    // The doctor moves no engine input (only `savedAt` and the stamp), so the affirm's recompute is
    // `?seed=date`'s own: identical date-search inputs, and the search is deterministic in them.
    expect(buildDateInput(hydrated.draft)).toEqual(buildDateInput(DEV_SEEDS.date))
  })

  // `?vault=datecoststale` — the stale-W witness planted UNDOCTORED (KTD21's unlock line, U10): its own
  // answer no longer matches its quote, and nothing else moved, so the gate's ONLY note is its stale
  // line — never a rules line (it rides `anyStale`, never `rulesMoved`). Since b9-7 that line is the W
  // step's own sentence, composed from the hydrated draft; `IntakeApp` reads it through
  // `workingYearCostStaleLine`, which is exactly that sentence on a draft with no "saved" answer (build 2's
  // clause rides only a saved answer waiting on W): both figures and the cause (no lean: $84,000 held above
  // $78,000 now is the safe side).
  it("'datecoststale' as a vault speaks KTD21's stale line alone on the unlock gate — never a rules line", () => {
    const minted = scenarioFromDraft(DEV_SEEDS.datecoststale)
    if (!minted.ready) throw new Error('[test setup] datecoststale must be save-ready')
    const built = { ...minted, scenario: { ...minted.scenario, savedAt: Math.max(minted.scenario.savedAt ?? FIRST_UNAMBIGUOUS_SAVE_DAY, FIRST_UNAMBIGUOUS_SAVE_DAY) } }
    const hydrated = draftFromScenario(built.scenario)
    if (!hydrated.ok) throw new Error(`[test setup] datecoststale must hydrate: ${hydrated.detail}`)
    expect(hydrated.draft.workingYearCost, 'the stale answer survives the save').toEqual(DEV_SEEDS.datecoststale.workingYearCost)
    const report = deriveStaleness(built.scenario, TODAY, exposureForDraft(hydrated.draft), {
      costStale: isWorkingYearCostStale(hydrated.draft),
      leftOverStale: false,
    })
    expect(report.workingYear).toEqual({ vintageMoved: false, costStale: true, leftOverStale: false })
    expect(report.rulesMoved, 'a stale answer is not a rules change').toBe(false)
    const line = workingYearCostStaleLine(hydrated.draft)
    expect(line, '$84,000 held above $78,000 now — the safe side, so no lean is said').toEqual({
      opening: slots.workingCostStaleQuote('84,000', '78,000'),
      segments: [],
    })
    // Its door names "confirm or change" (the spending fell: the W row's Keep door is real): on the gate its heading, the
    // scope sentence and the route under the buttons (council `wf_22858e04-f7a`); on the Result its button alone (no
    // "saved" answer, so the line leans on the act nowhere else).
    const gateDoor = {
      heading: slots.workingCostStaleDoorHeadingConfirm('84,000'),
      scope: slots.workingCostStaleGateScopeConfirm('84,000'),
      route: slots.workingCostStaleGateRoute(copy.stalenessPayCheckCta),
    }
    expect(workingYearCostStaleDoor(hydrated.draft)).toEqual({ act: 'confirmOrChange', result: null, gate: gateDoor })
    const parts = { opening: `${copy.stalenessPayCheckGateLead} ${slots.workingCostStaleQuote('84,000', '78,000')}`, segments: [], door: null }
    const view = composeReentry(built.scenario, report, { costStale: { line: line!, door: gateDoor, canChange: true }, leftOverStale: null, typedBelow: null }, [])
    expect(view.noteLines).toEqual([{ text: parts.opening, parts }])
    expect(view.door).toEqual(gateDoor)
  })

  it('the light doctor fails LOUD on a plan that never reads the table, and on a stamp it cannot age', () => {
    // `date` with its W stripped: every date seed carries W since U10, so the W-free plan is built here.
    const { workingYearCost: _w, ...wFree } = DEV_SEEDS.date
    const plain = scenarioFromDraft(wFree)
    if (!plain.ready) throw new Error('[test setup] the W-free date plan must be save-ready')
    expect(() => doctorWorkingYearsStaleVault(plain.scenario, TODAY)).toThrow(/W-carrying/)
    expect(agedWorkingYearsVintage('working-years-2026a')).toBe('working-years-2025a')
    expect(() => agedWorkingYearsVintage('wy-2026')).toThrow(/unrecognised/)
  })
})

// ---------------------------------------------------------------------------
// THE YEAR-BY-YEAR TABLE'S WIDEST HOUSEHOLD (the workbench plan's U7, slice 3): `tablewidest` exists so the fit gate
// judges the table on the household where every column prints (insight 123). Pinned here: its widest facts, and,
// through the real engine at its crowned stop (6 years out, 2032, read in real Chromium on 2026-11-23), every column
// the table can draw and balances at seven digits. The fit gate's own arm re-reads the columns at the live crown.
// ---------------------------------------------------------------------------
describe('the year-by-year table’s widest household (the workbench’s U7)', () => {
  const d = DEV_SEEDS.tablewidest

  it('carries the widest facts: both names at the name ceiling, spending inside the design ceiling, every source kind', () => {
    expect(d.people.map((p) => p.name?.length)).toEqual([NAME_CEILING, NAME_CEILING])
    expect(d.annualSpendingReal! / 12).toBeLessThan(SPENDING_CEILING_PER_MONTH)
    const s = accountSources(d)
    expect(s.pretaxByPerson.map((p) => p.length > 0), 'a pre-tax source for each person').toEqual([true, true])
    expect([s.roth, s.taxable, s.hsa].map((src) => src.length > 0), 'Roth, taxable and HSA sources').toEqual([true, true, true])
    expect(d.workingYearLeftOver?.kind, 'year 0’s left over kept, so the from-pay column holds all three lines').toBe('saved')
  })

  it('at its crowned stop, the steady future prints every column the table can draw, its largest figure at seven digits', () => {
    const outcome = {
      kind: 'dates',
      tier: 'final',
      windowTopYears: DATE_OFFSET_WINDOW_TOP,
      seed: 1,
      band: { offsetYears: 6, track: 'lifestyle' },
    } as unknown as DateSearchOutcome
    const run = tableRunFor({ kind: 'date', tier: 'final', draft: d, outcome, inputKey: 'k' } as unknown as ModelAnswer)
    if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error(`[test setup] tablewidest: no steady run (${run.kind})`)
    const { params, seed, options } = run.views.steady.request
    const out = simulate(params, seed, options)
    const rows = out.indeterminate || out.infeasible ? [] : (out.distribution.ledgerRows ?? [])
    const table = composeYearTable({ rows, meta: run.meta, view: 'steady' })
    expect(table.columns.map((c) => c.id)).toEqual([
      'person-0', 'person-1', 'social-security', 'spending', 'income-tax', 'pay-check', 'from-pay', 'health',
      'pretax-moves', 'taxable', 'pretax-0', 'pretax-1', 'roth', 'hsa',
    ])
    const largest = Math.max(...table.rows.flatMap((r) => r.cells.flat()).map((f) => f?.dollars ?? 0))
    expect(String(largest), 'balances at seven digits, inside the design ceiling').toHaveLength(7)
  })
})

/**
 * THE SEEDS' LITERAL IDS (schema version 6, the workbench plan's U9): every seed carries a typed id on every account
 * and budget line, unique within its plan, so the open-time mint never runs on a seed — a seed saved, then opened,
 * keeps the very ids it was typed with (a seed route and a vault return of the same plan agree).
 */
describe('the seeds carry literal stable ids (schema version 6)', () => {
  it.each(Object.keys(DEV_SEEDS) as (keyof typeof DEV_SEEDS)[])('%s: an id on every account and line, unique within its kind, and the open-time mint leaves them as typed', (key) => {
    const d = DEV_SEEDS[key]
    for (const [what, ids] of [
      ['account', d.enteredAccounts.map((a) => a.id)],
      ['line', (d.budget ?? []).map((l) => l.id)],
    ] as const) {
      expect(ids.every((id) => typeof id === 'string' && id.length > 0), `${key}: every ${what} carries an id`).toBe(true)
      expect(new Set(ids).size, `${key}: ${what} ids are unique`).toBe(ids.length)
    }
    const saved = scenarioFromDraft(d)
    if (!saved.ready) throw new Error(`${key}: ${saved.detail}`)
    const reopened = draftFromScenario(saved.scenario)
    if (!reopened.ok) throw new Error(reopened.detail)
    expect(reopened.draft.enteredAccounts.map((a) => a.id), key).toEqual(d.enteredAccounts.map((a) => a.id))
    expect((reopened.draft.budget ?? []).map((l) => l.id), key).toEqual((d.budget ?? []).map((l) => l.id))
  })
})

/**
 * MAP GAP 9'S RULE SEEDS (`docs/plans/features/reacting-spending-build-spec.md`, U5 step 5; the seeds' block in
 * `devSeeds.ts`). Each is driven the vault's way (save, codec, open), then built, validated and run to a real outcome
 * (insight 085's engine-acceptance pin), and its built params carry the rule with every default setting and the right
 * held figure: the hold figure on the no-budget seed, the entered medical on the budget seeds (KTD3). The outcome is the
 * plan as entered, so it must equal the base's (R10): the mechanism, checked beside the literal pinned as found.
 */
describe('map gap 9’s rule seeds (U5 step 5): each its base household with a style, engine-accepted, carrying its rule', () => {
  const BASE = { budgetguardrails: 'budget', floorceiling: 'retired', dateguardrails: 'datesplit', datencguardrails: 'datenc', datefloorceiling: 'datesplit' } as const
  type RuleSeed = keyof typeof BASE
  /** The base household. Three hold their own first balance, stated here, so every other field is still checked against the base:
   *  `floorceiling` (2026-12-19, so its count with the style still reads "better than 9 of 10"), and `dateguardrails` and
   *  `datefloorceiling`, which stay at the $1,130,000 their counts were measured on (`datesplit` moved to $1,140,000 that day, and back 2026-12-24). */
  const FIRST_BALANCE: Partial<Record<RuleSeed, number>> = { floorceiling: 1_170_000, dateguardrails: 1_130_000, datefloorceiling: 1_130_000 }
  const baseOf = (key: RuleSeed): ScenarioDraft => {
    const base = DEV_SEEDS[BASE[key]]
    const first = FIRST_BALANCE[key]
    return first === undefined ? base : { ...base, enteredAccounts: base.enteredAccounts!.map((x, i) => (i === 0 ? { ...x, valueToday: first } : x)) }
  }
  const STYLE: Record<RuleSeed, ScenarioDraft['spendingStyle']> = {
    budgetguardrails: guardrailsAtDefaults(),
    floorceiling: floorCeilingAtDefaults(),
    dateguardrails: guardrailsAtDefaults(),
    datencguardrails: guardrailsAtDefaults(),
    datefloorceiling: floorCeilingAtDefaults(),
  }
  /** Saved and opened as the vault does, so the style and the hold figure are proven to ride the codec. */
  const reopen = (d: ScenarioDraft): ScenarioDraft => {
    const saved = scenarioFromDraft(d)
    if (!saved.ready) throw new Error(`[test setup] not save-ready: ${saved.detail}`)
    const round = decodeScenario(encodeScenario(saved.scenario))
    if (!round.ok) throw new Error('[test setup] the codec refused the save')
    if (round.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error('[test setup] not the current schema')
    const opened = draftFromScenario(round.scenario)
    if (!opened.ok) throw new Error(opened.detail)
    return opened.draft
  }
  /** The seeds with no budget: each holds a hold figure of 60% of its base's spending (KTD13). */
  const NO_BUDGET: readonly RuleSeed[] = ['floorceiling', 'datencguardrails']
  /** The rule each builds, from the spec (KTD1, KTD3), never from the builder. */
  const ruleOf = (key: RuleSeed): SpendingRule => {
    const d = DEV_SEEDS[key]
    return NO_BUDGET.includes(key)
      ? { ...STYLE[key]!, holdFigureReal: 0.6 * baseOf(key).annualSpendingReal! }
      : { ...STYLE[key]!, heldMedicalReal: d.health.oopMedicalAnnual! }
  }

  it('each is its base seed with the defaults record’s style, a hold figure only where there is no budget, and nothing else changed', () => {
    for (const key of Object.keys(BASE) as RuleSeed[]) {
      const seed = DEV_SEEDS[key]
      const base = baseOf(key)
      expect(seed.spendingStyle, `${key}: the defaults record’s style`).toEqual(STYLE[key])
      const { spendingStyle: _s, holdFigureReal: hold, ...rest } = seed
      expect(rest, `${key}: every other field is ${BASE[key]}’s, its W included (minted on its own draft, which the style does not move)`).toEqual(base)
      expect(hold, `${key}: a hold figure only on a plan with no budget`).toBe(NO_BUDGET.includes(key) ? 0.6 * base.annualSpendingReal! : undefined)
    }
    // The age the style adds: the cut's and the raise's age are read against the first person, under 80 at the start.
    for (const key of Object.keys(BASE) as RuleSeed[]) expect(DEV_SEEDS[key].people[0]!.currentAge!, key).toBeLessThan(80)
    // The no-budget seeds' hold figures sit above their medical and at or under their spending (KTD13's two notes stay quiet).
    for (const key of NO_BUDGET) expect(holdFigureNotes(DEV_SEEDS[key]), key).toEqual([])
  })

  for (const key of ['budgetguardrails', 'floorceiling'] as const) {
    it(`'${key}' is ENGINE-ACCEPTED on the spine: its rule rides the save, its run reads the rule, and its count is ${BASE[key]}’s (insight 085, R10)`, () => {
      const draft = reopen(DEV_SEEDS[key])
      const params = buildSpineParams(draft)
      if (params === null) throw new Error(`${key}: not a spine household`)
      expect(params.spendingRule, `${key}: the rule, every default setting and its held figure`).toEqual(ruleOf(key))
      expect(validateParams(params), `${key}: the engine accepts it`).toBeNull()
      const wire = runEngine(params, draft.seed!)
      if (wire.kind !== 'resolved') throw new Error(`${key}: a resolved run, never the R19 indeterminate: ${wire.kind}`)
      expect(wire.rule !== undefined && !('unread' in wire.rule), `${key}: the rule’s reading is read, not unread`).toBe(true)
      const base = runEngine(buildSpineParams(baseOf(key))!, baseOf(key).seed!)
      if (base.kind !== 'resolved') throw new Error(`[test setup] ${BASE[key]} resolves`)
      expect(wire.headline, `${key}: the headline is the plan as entered, ${BASE[key]}’s own`).toEqual(base.headline)
      const AS_FOUND: Record<typeof key, string> = { budgetguardrails: 'borderline', floorceiling: 'on-track' }
      expect(wire.headline.outcomeState).toBe(AS_FOUND[key])
    }, 60_000)
  }

  it("'dateguardrails' is ENGINE-ACCEPTED on the date route: every candidate carries its rule, the search reads the rule’s date, and the entered dates are its base household’s (R10, R12)", async () => {
    const draft = reopen(DEV_SEEDS.dateguardrails)
    expect(isDateRoute(draft)).toBe(true)
    const input = buildDateInput(draft)
    if (input === null) throw new Error('dateguardrails: buildDateInput')
    for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) {
      const c = buildCandidateParams(input, y, DATE_SEARCH_PATHS.provisional)
      expect(c.spendingRule, `candidate ${y}: the rule and its held medical`).toEqual(ruleOf('dateguardrails'))
      expect(validateParams(c), `candidate ${y}: the engine accepts it`).toBeNull()
    }
    const out = await runDateSearch(input, draft.seed!, { tier: 'provisional' })
    if (out.kind !== 'dates') throw new Error(`dateguardrails: a dates outcome, got ${out.kind}`)
    expect(out.rule?.kind, 'the rule’s date is read').toBe('read')
    const plain = baseOf('dateguardrails')
    const base = await runDateSearch(buildDateInput(plain)!, plain.seed!, { tier: 'provisional' })
    if (base.kind !== 'dates') throw new Error('[test setup] the base household dates')
    expect(out.lifestyle, 'the entered lifestyle date is the base household’s').toEqual(base.lifestyle)
    expect(out.floor, 'the essentials date is the base household’s').toEqual(base.floor)
    expect(`${out.lifestyle.kind}@${'offsetYears' in out.lifestyle ? out.lifestyle.offsetYears : '-'}`, 'pinned as found: the base household’s provisional crown').toBe('window-edge-unconfirmed@10')
  }, 240_000)

  it("'datencguardrails' is ENGINE-ACCEPTED on the date route with no budget: every candidate carries the rule with its hold figure, the rule’s date is read with each candidate’s own facts, and the entered dates are datenc’s (R10, R12)", async () => {
    const draft = reopen(DEV_SEEDS.datencguardrails)
    expect(isDateRoute(draft)).toBe(true)
    const input = buildDateInput(draft)
    if (input === null) throw new Error('datencguardrails: buildDateInput')
    for (let y = 0; y <= DATE_OFFSET_WINDOW_TOP; y++) {
      const c = buildCandidateParams(input, y, DATE_SEARCH_PATHS.provisional)
      expect(c.spendingRule, `candidate ${y}: the rule and its hold figure`).toEqual(ruleOf('datencguardrails'))
      expect(validateParams(c), `candidate ${y}: the engine accepts it`).toBeNull()
    }
    const out = await runDateSearch(input, draft.seed!, { tier: 'provisional' })
    if (out.kind !== 'dates') throw new Error(`datencguardrails: a dates outcome, got ${out.kind}`)
    if (out.rule?.kind !== 'read') throw new Error(`datencguardrails: the rule’s date is read, got ${out.rule?.kind}`)
    expect(out.rule.facts, 'one candidate’s facts per offset').toHaveLength(DATE_OFFSET_WINDOW_TOP + 1)
    const base = await runDateSearch(buildDateInput(DEV_SEEDS.datenc)!, DEV_SEEDS.datenc.seed!, { tier: 'provisional' })
    if (base.kind !== 'dates') throw new Error('[test setup] datenc dates')
    expect(out.lifestyle, 'the entered lifestyle date is datenc’s').toEqual(base.lifestyle)
    expect(out.floor, 'the essentials date is datenc’s').toEqual(base.floor)
    // Pinned as found (b9-92, 2026-12-12; the final tier reads the same): both crown today, so the block reads "the same".
    const at = (t: { kind: string; offsetYears?: number }) => `${t.kind}@${t.offsetYears ?? '-'}`
    expect(at(out.lifestyle)).toBe('confirmed-date@0')
    expect(at(out.rule.track)).toBe('confirmed-date@0')
  }, 240_000)

  it("'recbudgetguardrails' holds a record that still holds, and its fingerprint is recbudget’s: choosing a style never marks a saved recommendation out of date (KTD10)", () => {
    expect(AGED_PLANTS.recbudgetguardrails).toEqual({ base: 'budgetguardrails', doctor: doctorRecordedSolveHolds })
    const plant = (key: 'recbudgetguardrails' | 'recbudget') => {
      const entry = AGED_PLANTS[key]!
      const built = scenarioFromDraft(DEV_SEEDS[entry.base])
      if (!built.ready) throw new Error(`[test setup] ${entry.base} must be save-ready`)
      const save: CurrentScenario = { ...built.scenario, savedAt: Math.max(built.scenario.savedAt ?? FIRST_UNAMBIGUOUS_SAVE_DAY, FIRST_UNAMBIGUOUS_SAVE_DAY) }
      const round = decodeScenario(encodeScenario(entry.doctor(save, GATE_DAY)))
      if (!round.ok) throw new Error(`${key}: the codec refused the plant`)
      expect(round.droppedAtoms, `${key}: no atom dropped`).toEqual([])
      if (round.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) throw new Error(`${key}: not the current schema`)
      const opened = draftFromScenario(round.scenario)
      if (!opened.ok) throw new Error(opened.detail)
      return { scenario: round.scenario, draft: opened.draft }
    }
    const styled = plant('recbudgetguardrails')
    const plain = plant('recbudget')
    expect(styled.draft.spendingStyle, 'the style rides the plant').toEqual(guardrailsAtDefaults())
    const record = styled.scenario.savedRecommendation
    if (record === undefined) throw new Error('recbudgetguardrails carries no record')
    const request = buildSolveRequest(styled.draft, GATE_DAY)
    if (typeof request === 'string') throw new Error(`recbudgetguardrails: no solve run builds (${request})`)
    const freshFingerprint = solverRunFingerprint(request.base, request.candidates, request.ranking, { seedA: request.seedA, tieTolerance: request.tieTolerance })
    expect(record.fingerprint, 'the record names this household’s run').toBe(freshFingerprint)
    expect(record.fingerprint, 'and it is the unstyled household’s').toBe(plain.scenario.savedRecommendation!.fingerprint)
    const status = deriveSavedRecommendationStatus({ record, scenario: styled.scenario, freshFingerprint, todayEpochDay: GATE_DAY, exposure: exposureForDraft(styled.draft) })
    expect(status.causes).toEqual([])
    expect(status.current).toBe(true)
  })
})
