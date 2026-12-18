import { describe, expect, it } from 'vitest'
import { COHORT_FADE, truncateFanAtThinCohort } from '@viz/cohort'
import { caveatSeat, selectElevatedAnswer, resolvedFocusKey } from '../answerView'
import { copy, slots } from '../copy'
import { bandTrackNote, fanNoDateWords } from '../fanNotes'
import { READING_FIXTURES, SURVIVOR_FIXTURES } from '../preview/fixtures'
import { DATE_FIXTURES, DATE_WINDOW_TOP } from '../preview/dateFixtures'
import { DEV_SEEDS } from '../devSeeds'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { workingYearFigureBesideQuote } from '@intake/workingYearLeftOver'
import type { MemoryModelSnapshot, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { BandFan, DateBand, DateRuleOutcome, DateTrackOutcome, OutcomeState, SimulationResult, SurvivorReading } from '@shared/model'

/**
 * D2 state-adaptive routing (answerView.selectElevatedAnswer) — the test-oracle core: every committed
 * answer.kind maps to the correct elevated LEAD surface + view, the route is read from the answer (and
 * from isDateRoute only for the route-less pending/error states), and the defensive `fallback` arm
 * fires for the genuinely-incomplete states. resolvedFocusKey fires exactly on a resolved landing.
 */

const draft = (over: Partial<ScenarioDraft> = {}): ScenarioDraft => ({
  people: [{}, {}],
  enteredAccounts: [],
  incomeStreams: [],
  tickerClassifications: {},
  health: {},
  spendEntryPeriod: 'month',
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  filing: 'mfj',
  startCalendarYear: 2026,
  taxVintage: 'OBBBA-2025',
  appDefaultVersion: 'test',
  ...over,
})

/** The answered draft and run key every planted resolved answer carries (W9-R7, KTD1); `snap` swaps in
 *  the snapshot's own draft, so these fixtures read as a settled page (the answer figured from the
 *  draft on screen). */
const PLANTED = { draft: draft(), inputKey: 'test' } as const

// isDateRoute = "is anyone still working?" — one working person routes date-first; all-retired spine.
const working = draft({ people: [{ workStatus: 'working' }, { workStatus: 'retired' }] })
const retired = draft({ people: [{ workStatus: 'retired' }, { workStatus: 'retired' }] })
// A complete all-retired draft (both current ages present) — the band annotations need them.
const retiredWithAges = draft({
  people: [
    { workStatus: 'retired', currentAge: 66 },
    { workStatus: 'retired', currentAge: 64 },
  ],
})

const snap = (answer: ModelAnswer, d: ScenarioDraft): MemoryModelSnapshot => ({
  draft: d,
  answer: answer.kind === 'headline' || answer.kind === 'date' ? { ...answer, draft: d } : answer,
  solve: { kind: 'idle' }, // U15 solve channel — answerView reads the first beat only
  spend: { kind: 'idle' }, // the spend lane
  refiguring: false,
  runningInWorker: true,
})

const noop = (): void => undefined

// A still-working couple WITH ages — the date band annotations need both current ages.
const workingWithAges = draft({
  people: [
    { workStatus: 'working', currentAge: 58 },
    { workStatus: 'retired', currentAge: 60 },
  ],
})

// A confirmed-date track crowned at a chosen offset (the fuck-off date) — for the band-threading tests.
const confirmedAt = (offsetYears: number): DateTrackOutcome => ({
  kind: 'confirmed-date',
  offsetYears,
  grade: { quantizedLowerBound: 0.9, survivalFraction: 0.92, marginAboveBar: 0.05 },
  nonMonotoneOffsets: [],
  curve: [],
})

// A minimal crowned DateBand: a fan from today to `lastYear` (positive p90 ⇒ not $0-screened), the
// engine tag, and the crowned offset the marker reads (the band is self-describing — A6).
// `track` defaults to 'lifestyle' — the post-flip NORMAL case (council 2026-07-30): the band rides
// the track the hero claim names. Floor-keying is the FALLBACK for a household whose full-lifestyle
// date never lands in the window, and an arm that means it must say so explicitly.
const dateBandTo = (
  lastYear: number,
  offsetYears: number,
  p90 = 1_000_000,
  track: DateBand['track'] = 'lifestyle',
): DateBand => ({
  fan: {
    byYear: Array.from({ length: lastYear + 1 }, (_, t) => ({
      yearsFromNow: t,
      p10: 0,
      p25: 0,
      p50: p90 / 2,
      p75: (p90 * 3) / 4,
      p90,
      cohortFraction: 1,
    })),
  },
  outcomeState: 'on-track',
  offsetYears,
  track,
})

// A 'dates' outcome from the shared DateTrackOutcome fixture (v1 degenerate budget: floor ≡ lifestyle).
// `bandData` (optional) rides the outcome the way the engine emits it for a crowned date.
const datesAnswer = (track: DateTrackOutcome = DATE_FIXTURES.confirmed, bandData?: DateBand): ModelAnswer => ({
  kind: 'date',
  outcome: {
    kind: 'dates',
    floor: track,
    lifestyle: track,
    tier: 'final',
    windowTopYears: DATE_WINDOW_TOP,
    seed: 1,
    ...(bandData ? { band: bandData } : {}),
  },
  tier: 'final',
  ...PLANTED,
})

const distributionWith = (bandFan?: BandFan): SimulationResult['distribution'] => ({
  terminalValuesReal: [],
  depletionYears: [],
  survivalFraction: 0,
  ...(bandFan ? { bandFan } : {}),
})

// A committed headline answer. The fixture's per-year fan rides on result.distribution.bandFan (as the
// real worker wire now delivers it), so the spine band path is exercised; pass an explicit fan to override.
const headlineAnswer = (
  state: OutcomeState,
  bandFan: BandFan | undefined = READING_FIXTURES[state].band,
  survivorReading?: SurvivorReading,
): ModelAnswer => ({
  kind: 'headline',
  result: {
    headline: READING_FIXTURES[state].headline,
    dollar: READING_FIXTURES[state].dollar,
    distribution: distributionWith(bandFan),
    ...(survivorReading ? { survivorReading } : {}),
    seed: 1,
  },
  tier: 'final',
  ...PLANTED,
})

describe('selectElevatedAnswer — D2 state-adaptive routing', () => {
  it('idle → fallback (the quiet strip names what is still missing)', () => {
    expect(selectElevatedAnswer(snap({ kind: 'idle' }, working), noop)).toEqual({ kind: 'fallback' })
  })

  it('pending on the date route → the FuckOffDate pending view', () => {
    expect(selectElevatedAnswer(snap({ kind: 'pending' }, working), noop)).toEqual({
      kind: 'date',
      view: { kind: 'pending' },
    })
  })

  it('pending on the spine route → the ConfidenceStatement pending view', () => {
    expect(selectElevatedAnswer(snap({ kind: 'pending' }, retired), noop)).toEqual({
      kind: 'spine',
      view: { kind: 'pending' },
    })
  })

  it('compute-error routes to the date surface and threads onRetry through', () => {
    const r = selectElevatedAnswer(snap({ kind: 'compute-error', reason: 'x' }, working), noop)
    if (r.kind !== 'date' || r.view.kind !== 'compute-error') throw new Error('expected a date compute-error view')
    expect(r.view.onRetry).toBe(noop)
  })

  it('compute-error on the spine route → the ConfidenceStatement compute-error view', () => {
    const r = selectElevatedAnswer(snap({ kind: 'compute-error', reason: 'x' }, retired), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'compute-error') throw new Error('expected a spine compute-error view')
    expect(r.view.onRetry).toBe(noop)
  })

  it('a date "dates" outcome → the FuckOffDate view carrying the FLOOR track + window top', () => {
    expect(selectElevatedAnswer(snap(datesAnswer(), working), noop)).toEqual({
      kind: 'date',
      view: { kind: 'dates', floor: DATE_FIXTURES.confirmed, lifestyle: DATE_FIXTURES.confirmed, windowTopYears: DATE_WINDOW_TOP },
    })
  })

  /* ⚑ THE MARKER NAMES THE BAND'S OWN TRACK — and this arm exists because its absence was PROVEN,
   * not suspected (council 2026-07-30, the FLIP). Before it, reverting `answerView`'s
   * `band.track === 'floor'` back to the old `composeDateSplit(...).kind === 'split'` re-derivation
   * left the ENTIRE suite green — 96 arms across answerView, FuckOffDate and bandAnnotations all
   * passed with the mutant planted. `verify:fit` could not see it either: `grep 'Essentials date'`
   * over `e2e/` returns exactly one hit, on the `datearrived` arm, whose marker is withdrawn anyway.
   *
   * WHAT WOULD HAVE SHIPPED: a both-dated household is STILL `kind === 'split'`, so the old question
   * answered `true` while the band now rides LIFESTYLE — painting "Essentials date" onto a marker
   * sitting at the lifestyle year. That is the chair-verified S6 defect exactly, re-created by the
   * fix meant to cure it, on `?seed=dip` (the date route's own fit fixture) where the offset moves
   * 0 → 5 and a named marker renders for the first time.
   *
   * THE LESSON, worth more than the arm: consuming the shared producer is NOT the same as asking it
   * the right question. The old code obeyed insight 081 to the letter — it DID call `composeDateSplit`
   * rather than re-typing its logic — and was still wrong, because split-ness and which-track-drew-the-
   * band are different facts that happened to coincide until the flip. */
  it('the work-stops marker names the BAND\'s track: a LIFESTYLE-keyed band never wears the "Essentials date" label', () => {
    const lifestyleBand = dateBandTo(40, 6, 1_000_000, 'lifestyle')
    const r = selectElevatedAnswer(snap(datesAnswer(confirmedAt(6), lifestyleBand), workingWithAges), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    const workStops = r.view.bandAnnotations?.find((m) => m.id === 'work-stops')
    expect(workStops?.label).toBe(copy.bandClockWorkStopsLabel)
    expect(workStops?.label).not.toBe(copy.bandClockWorkStopsSplitLabel)
  })

  it('…and a FLOOR-keyed band (no full-lifestyle date in the window) still DOES wear it — the label follows the track, not the flip', () => {
    const floorBand = dateBandTo(40, 6, 1_000_000, 'floor')
    const r = selectElevatedAnswer(snap(datesAnswer(confirmedAt(6), floorBand), workingWithAges), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    const workStops = r.view.bandAnnotations?.find((m) => m.id === 'work-stops')
    expect(workStops?.label).toBe(copy.bandClockWorkStopsSplitLabel)
  })

  it('a "dates" outcome WITH a crowned band → the view carries the band + the FUTURE work-stops annotations', () => {
    const bandData = dateBandTo(40, 6)
    const r = selectElevatedAnswer(snap(datesAnswer(confirmedAt(6), bandData), workingWithAges), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    expect(r.view.band).toBe(bandData)
    const ann = r.view.bandAnnotations
    expect(ann?.[0]?.id).toBe('today')
    expect(ann?.[ann.length - 1]?.id).toBe('horizon')
    // the date route's signature (vs the spine): a FUTURE "work stops" marker at the crowned offset —
    // ages 58+6 / 60+6, honest precisely because the household has not stopped working yet.
    const workStops = ann?.find((m) => m.id === 'work-stops')
    expect(workStops?.yearsFromNow).toBe(6)
    expect(workStops?.ages).toBe('64 / 66')
    // the horizon marker tracks the fan's ACTUAL last year, not a nominal maxHorizon
    expect(ann?.find((m) => m.id === 'horizon')?.yearsFromNow).toBe(40)
  })

  it('threads the AGED savedAnchor to the band derivers — year 0 renames to the BUILD marker, wall-Today at x = the plan clock (the U13 one-time-base law; a dropped thread would silently resurrect "Today" on the build column)', () => {
    const bandData = dateBandTo(40, 6)
    const r = selectElevatedAnswer(
      snap(datesAnswer(confirmedAt(6), bandData), workingWithAges),
      noop,
      { startCalendarYear: 2024, yearsSincePlanBuilt: 2 },
    )
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    const ann = r.view.bandAnnotations
    expect(ann?.[0]?.id).toBe('built')
    const today = ann?.find((m) => m.id === 'today')
    expect(today?.yearsFromNow).toBe(2)
    expect(today?.ages).toBe('60 / 62') // CURRENT ages (58/60 saved + 2)
  })

  it('a $0-portfolio date band (all-$0 fan) drops the band — no honest dollar scale (mirrors the spine screen)', () => {
    const zeroBand: DateBand = {
      fan: {
        byYear: [
          { yearsFromNow: 0, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, cohortFraction: 1 },
          { yearsFromNow: 1, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, cohortFraction: 1 },
        ],
      },
      outcomeState: 'on-track',
      track: 'lifestyle',
      offsetYears: 6,
    }
    const r = selectElevatedAnswer(snap(datesAnswer(confirmedAt(6), zeroBand), workingWithAges), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    expect(r.view.band).toBeUndefined()
    expect(r.view.bandAnnotations).toBeUndefined()
  })

  it('a date input-failure → fallback (names the missing inputs, never a hero date)', () => {
    expect(
      selectElevatedAnswer(snap({ kind: 'date', outcome: { kind: 'input-failure', reason: 'x' }, tier: 'final', ...PLANTED }, working), noop),
    ).toEqual({ kind: 'fallback' })
  })

  it('a date cancelled outcome → fallback (defensive; memoryModel never commits cancelled)', () => {
    expect(
      selectElevatedAnswer(snap({ kind: 'date', outcome: { kind: 'cancelled' }, tier: 'final', ...PLANTED }, working), noop),
    ).toEqual({ kind: 'fallback' })
  })

  it('a worded headline → the ConfidenceStatement reading carrying headline + dollar + the band, no provisional eyebrow', () => {
    const r = selectElevatedAnswer(snap(headlineAnswer('on-track'), retired), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    expect(r.view.headline).toBe(READING_FIXTURES['on-track'].headline)
    expect(r.view.dollar).toBe(READING_FIXTURES['on-track'].dollar)
    // The per-year fan rides the worded reading, CUT at the dead-cohort threshold (cold-read
    // 2026-07-03: the chart ends where too few couples remain — this fixture decays past 0.5).
    const src = READING_FIXTURES['on-track'].band!
    expect(r.view.band?.byYear).toEqual(truncateFanAtThinCohort(src.byYear))
    expect(r.view.band!.byYear.length).toBeLessThan(src.byYear.length) // the cut genuinely fired here
    expect(r.view.band!.byYear.every((y) => y.cohortFraction >= COHORT_FADE.full)).toBe(true)
    expect(r.view.provisional).toBeUndefined()
  })

  it('a worded reading WITH a survivor reading → the spine view carries it (the quieter second statement)', () => {
    const reading = SURVIVOR_FIXTURES['on-track']
    const r = selectElevatedAnswer(snap(headlineAnswer('on-track', undefined, reading), retiredWithAges), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    expect(r.view.survivorReading).toBe(reading)
  })

  it('a worded reading with NO survivor reading → the spine view omits it (render nothing on absence — insight 044)', () => {
    const r = selectElevatedAnswer(snap(headlineAnswer('on-track'), retiredWithAges), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    expect(r.view.survivorReading).toBeUndefined()
  })

  it('the worded reading derives household-clock annotations from the draft ages + the fan’s actual last year', () => {
    const r = selectElevatedAnswer(snap(headlineAnswer('on-track'), retiredWithAges), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    const ann = r.view.bandAnnotations
    expect(ann?.[0]?.id).toBe('today')
    expect(ann?.[ann.length - 1]?.id).toBe('horizon')
    // intermediate decade-age ticks sit between the named endpoints (the x-axis isn't bare)
    expect(ann?.some((m) => m.id.startsWith('age-'))).toBe(true)
    const fan = READING_FIXTURES['on-track'].band
    if (!fan) throw new Error('the on-track fixture carries a band')
    const drawn = truncateFanAtThinCohort(fan.byYear)
    const last = drawn[drawn.length - 1]
    // the horizon marker tracks the DRAWN last year — the dead-cohort cut, not a nominal maxHorizon
    expect(ann?.find((m) => m.id === 'horizon')?.yearsFromNow).toBe(last?.yearsFromNow)
  })

  it('a $0-portfolio fan (all-$0) drops the band — there is no honest dollar scale (insight 044)', () => {
    const zeroFan: BandFan = {
      byYear: [
        { yearsFromNow: 0, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, cohortFraction: 1 },
        { yearsFromNow: 1, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, cohortFraction: 1 },
      ],
    }
    const r = selectElevatedAnswer(snap(headlineAnswer('on-track', zeroFan), retiredWithAges), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    expect(r.view.band).toBeUndefined()
    expect(r.view.bandAnnotations).toBeUndefined()
  })

  it('a worded headline with no fan present → a reading with no band (defensive; the production wire always carries one)', () => {
    // Build directly: passing `undefined` to headlineAnswer would trip its default back to the fixture fan.
    const answer: ModelAnswer = {
      kind: 'headline',
      result: {
        headline: READING_FIXTURES['on-track'].headline,
        dollar: READING_FIXTURES['on-track'].dollar,
        distribution: distributionWith(undefined),
        seed: 1,
      },
      tier: 'final',
      ...PLANTED,
    }
    const r = selectElevatedAnswer(snap(answer, retiredWithAges), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    expect(r.view.band).toBeUndefined()
  })

  it('an indeterminate headline → fallback (incomplete, not a crowned verdict)', () => {
    expect(selectElevatedAnswer(snap(headlineAnswer('indeterminate'), retired), noop)).toEqual({
      kind: 'fallback',
    })
  })
})

describe('resolvedFocusKey — the one-shot landing announce', () => {
  it('is undefined while pending / error / fallback (focus left alone until the answer lands)', () => {
    expect(resolvedFocusKey({ kind: 'fallback' })).toBeUndefined()
    expect(resolvedFocusKey({ kind: 'date', view: { kind: 'pending' } })).toBeUndefined()
    expect(resolvedFocusKey({ kind: 'spine', view: { kind: 'pending' } })).toBeUndefined()
    expect(resolvedFocusKey({ kind: 'date', view: { kind: 'compute-error', onRetry: noop } })).toBeUndefined()
  })

  it('a resolved date reading yields a stable key (equal inputs → equal key, no re-announce)', () => {
    const a = resolvedFocusKey({
      kind: 'date',
      view: { kind: 'dates', floor: DATE_FIXTURES.confirmed, lifestyle: DATE_FIXTURES.confirmed, windowTopYears: DATE_WINDOW_TOP },
    })
    const b = resolvedFocusKey({
      kind: 'date',
      view: { kind: 'dates', floor: DATE_FIXTURES.confirmed, lifestyle: DATE_FIXTURES.confirmed, windowTopYears: DATE_WINDOW_TOP },
    })
    expect(a).toBeDefined()
    expect(a).toBe(b)
  })

  it('a resolved spine reading yields a stable key distinct from the date key', () => {
    const dateKey = resolvedFocusKey({
      kind: 'date',
      view: { kind: 'dates', floor: DATE_FIXTURES.confirmed, lifestyle: DATE_FIXTURES.confirmed, windowTopYears: DATE_WINDOW_TOP },
    })
    const spineKey = resolvedFocusKey({
      kind: 'spine',
      view: {
        kind: 'reading',
        headline: READING_FIXTURES['on-track'].headline,
        dollar: READING_FIXTURES['on-track'].dollar,
      },
    })
    expect(spineKey).toBeDefined()
    expect(spineKey).not.toBe(dateKey)
  })

  it('the no-date-in-window track still gets a key (the no-date answer announces too)', () => {
    expect(
      resolvedFocusKey({
        kind: 'date',
        view: { kind: 'dates', floor: DATE_FIXTURES.noDate, lifestyle: DATE_FIXTURES.noDate, windowTopYears: DATE_WINDOW_TOP },
      }),
    ).toBe('date:no-date-in-window:none')
  })
})

// W9-R7 (KTD5) — the band describes the shown answer, so every figure it names (the ages, the two spending
// levels, the caption's working-year figure) comes from the draft that answer was figured from; an edit not
// yet re-figured moves the live draft only. The routing of pending and compute-error stays live.
describe('selectElevatedAnswer — W9-R7: the band reads the ANSWERED draft, never the live one', () => {
  const answeredAt = (answer: ModelAnswer, answered: ScenarioDraft, live: ScenarioDraft): MemoryModelSnapshot => ({
    draft: live,
    answer: answer.kind === 'headline' || answer.kind === 'date' ? { ...answer, draft: answered } : answer,
    solve: { kind: 'idle' },
    spend: { kind: 'idle' },
    refiguring: false,
    runningInWorker: true,
  })

  it('the work-stops ages: an age edit not yet re-figured leaves them at the answered draft’s', () => {
    const live = draft({
      people: [
        { workStatus: 'working', currentAge: 59 },
        { workStatus: 'retired', currentAge: 61 },
      ],
    })
    const r = selectElevatedAnswer(answeredAt(datesAnswer(confirmedAt(6), dateBandTo(40, 6)), workingWithAges, live), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    expect(r.view.bandAnnotations?.find((m) => m.id === 'work-stops')?.ages).toBe('64 / 66') // 58+6 / 60+6, not 59+6 / 61+6
  })

  it('the SPINE band’s readout ages: an age edit not yet re-figured leaves them at the answered draft’s', () => {
    const live = draft({
      people: [
        { workStatus: 'retired', currentAge: 70 },
        { workStatus: 'retired', currentAge: 68 },
      ],
    })
    const r = selectElevatedAnswer(answeredAt(headlineAnswer('on-track'), retiredWithAges, live), noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    const settled = selectElevatedAnswer(answeredAt(headlineAnswer('on-track'), live, live), noop)
    if (settled.kind !== 'spine' || settled.view.kind !== 'reading') throw new Error('expected a spine reading')
    expect(r.view.bandAges?.(0)).toBeDefined()
    expect(r.view.bandAges?.(0)).not.toBe(settled.view.bandAges?.(0)) // 66 / 64, never the live 70 / 68
  })

  it('the caption’s working-year figure and the two spending levels: the answered draft’s, and gone once the answer is figured at the live draft', () => {
    const answered = DEV_SEEDS.datesavedtypedsticky // a typed W below the quote, on an all-sticky budget
    const live: ScenarioDraft = { ...answered, budget: undefined, workingYearCost: undefined }
    const premise = workingYearFigureBesideQuote(answered)
    expect(premise, 'the seed prints its working-year figure beside the quote').not.toBeNull()
    const band = dateBandTo(40, 6)
    const r = selectElevatedAnswer(answeredAt(datesAnswer(confirmedAt(6), band), answered, live), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    expect(r.view.workingYearFigure).toEqual(premise)
    expect(r.view.spendLevels).toBeDefined()
    // The settled twin at the live draft names neither (the same view machinery, so the arm above is not vacuous).
    const s = selectElevatedAnswer(answeredAt(datesAnswer(confirmedAt(6), band), live, live), noop)
    if (s.kind !== 'date' || s.view.kind !== 'dates') throw new Error('expected a date dates view')
    expect(s.view.workingYearFigure).toBeUndefined()
    expect(s.view.spendLevels).toBeUndefined()
  })
})

describe('selectElevatedAnswer — W9-R7: the eyebrow flags ride presence-keyed (KTD6, KTD8)', () => {
  const atTier = (a: ModelAnswer, tier: 'provisional' | 'final'): ModelAnswer =>
    a.kind === 'headline' || a.kind === 'date' ? { ...a, tier } : a
  const flagged = (s: MemoryModelSnapshot): MemoryModelSnapshot => ({ ...s, refiguring: true })
  const dateView = (s: MemoryModelSnapshot) => {
    const r = selectElevatedAnswer(s, noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    return r.view
  }
  const spineView = (s: MemoryModelSnapshot) => {
    const r = selectElevatedAnswer(s, noop)
    if (r.kind !== 'spine' || r.view.kind !== 'reading') throw new Error('expected a spine reading')
    return r.view
  }

  it('a settled date answer (final tier, flag off) carries NEITHER key — the view before W9-R7, whole', () => {
    const v = dateView(snap(datesAnswer(), working))
    expect(v).not.toHaveProperty('refiguring')
    expect(v).not.toHaveProperty('provisional')
  })

  it('a provisional-tier date answer with the flag off carries the tag — a first landing included (Briggsy, 2026-11-19: "Yes, tag it")', () => {
    // No "followed an edit" signal exists: the ruling tags every provisional-tier date, so the tier alone decides.
    const v = dateView(snap(atTier(datesAnswer(), 'provisional'), working))
    expect(v.provisional).toBe(true)
    expect(v).not.toHaveProperty('refiguring')
  })

  it('the flag on a date answer: the re-figuring line, and never the tag beside it — at either tier (one slot, the line outranks)', () => {
    for (const tier of ['provisional', 'final'] as const) {
      const v = dateView(flagged(snap(atTier(datesAnswer(), tier), working)))
      expect(v.refiguring).toBe(true)
      expect(v).not.toHaveProperty('provisional')
    }
  })

  it('the flag on a spine reading: the re-figuring line; the spine never carries the tag, even at the provisional tier (its tiers are byte-identical)', () => {
    expect(spineView(flagged(snap(headlineAnswer('on-track'), retired))).refiguring).toBe(true)
    const settled = spineView(snap(atTier(headlineAnswer('on-track'), 'provisional'), retired))
    expect(settled).not.toHaveProperty('refiguring')
    expect(settled).not.toHaveProperty('provisional')
  })

  it('the spine reading carries the answer’s input key (the record card’s seat plan, KTD2): the fold’s open state is keyed to it; provisional and final share it, and the date view carries none', () => {
    const keyed = (a: ModelAnswer, inputKey: string): ModelAnswer =>
      a.kind === 'headline' || a.kind === 'date' ? { ...a, inputKey } : a
    expect(spineView(snap(keyed(headlineAnswer('on-track'), 'key-a'), retired)).inputKey).toBe('key-a')
    // The byte-identical provisional → final step keeps the key, so an opened fold survives it.
    const provisional = spineView(snap(atTier(keyed(headlineAnswer('on-track'), 'key-a'), 'provisional'), retired))
    expect(provisional.inputKey).toBe('key-a')
    // Over a re-figuring the shown answer's key rides unchanged beside the flag (the fold closes on the flag).
    expect(spineView(flagged(snap(keyed(headlineAnswer('on-track'), 'key-a'), retired))).inputKey).toBe('key-a')
    expect(dateView(snap(datesAnswer(), working))).not.toHaveProperty('inputKey')
  })

  it('the flag over a keyless arm drives no words here: the incomplete fallback and the retry view are unchanged', () => {
    expect(selectElevatedAnswer(flagged(snap({ kind: 'inputs-incomplete' }, working)), noop)).toEqual({ kind: 'fallback' })
    const err = selectElevatedAnswer(flagged(snap({ kind: 'compute-error', reason: 'x' }, working)), noop)
    expect(err).toEqual({ kind: 'date', view: { kind: 'compute-error', onRetry: noop } })
  })
})

/**
 * THE CAVEAT'S SEAT, as a pure table (the record card's seat plan, KTD1): every reachable state, built through
 * `selectElevatedAnswer` from a planted snapshot, maps to one place. `computing` is IntakeApp's (`pending`, or
 * idle with nothing missing), so it is true on exactly those rows. Today's seat has two places, and the band
 * never moves the caveat (the plan's R6): a band-less reading keeps the actions node like every other frame.
 */
describe('caveatSeat — where the R13 caveat sits, one decision for every reachable state', () => {
  const zeroFan: BandFan = {
    byYear: [
      { yearsFromNow: 0, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, cohortFraction: 1 },
      { yearsFromNow: 1, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, cohortFraction: 1 },
    ],
  }
  const inputFailure: ModelAnswer = { kind: 'date', outcome: { kind: 'input-failure', reason: 'x' }, tier: 'final', ...PLANTED }
  type Row = readonly [name: string, snapshot: MemoryModelSnapshot, computing: boolean, seat: ReturnType<typeof caveatSeat>]
  const rows: readonly Row[] = [
    ['spine reading with a band', snap(headlineAnswer('on-track'), retiredWithAges), false, { caveat: 'actions', inLead: true, band: true }],
    ['spine reading on a $0 portfolio (the screen drops the band)', snap(headlineAnswer('on-track', zeroFan), retiredWithAges), false, { caveat: 'actions', inLead: true, band: false }],
    ['spine indeterminate headline (the fallback strip)', snap(headlineAnswer('indeterminate', undefined), retired), false, { caveat: 'actions', inLead: false, band: false }],
    ['spine compute-error', snap({ kind: 'compute-error', reason: 'x' }, retired), false, { caveat: 'actions', inLead: false, band: false }],
    ['spine inputs-incomplete (the fallback strip)', snap({ kind: 'inputs-incomplete' }, retired), false, { caveat: 'actions', inLead: false, band: false }],
    ['spine pending (computing)', snap({ kind: 'pending' }, retired), true, { caveat: 'none', inLead: false, band: false }],
    ['date crowned with a band', snap(datesAnswer(confirmedAt(6), dateBandTo(40, 6)), workingWithAges), false, { caveat: 'actions', inLead: true, band: true }],
    ['date no-date answer (no band)', snap(datesAnswer(DATE_FIXTURES.noDate), working), false, { caveat: 'actions', inLead: true, band: false }],
    ['date input-failure (the fallback strip)', snap(inputFailure, working), false, { caveat: 'actions', inLead: false, band: false }],
    ['date compute-error', snap({ kind: 'compute-error', reason: 'x' }, working), false, { caveat: 'actions', inLead: false, band: false }],
    ['date inputs-incomplete (the fallback strip)', snap({ kind: 'inputs-incomplete' }, working), false, { caveat: 'actions', inLead: false, band: false }],
    ['date pending (computing)', snap({ kind: 'pending' }, working), true, { caveat: 'none', inLead: false, band: false }],
    ['idle with a fact still missing (a terminal non-answer, not computing)', snap({ kind: 'idle' }, retired), false, { caveat: 'actions', inLead: false, band: false }],
    ['idle with nothing missing (the one-frame crunch, computing)', snap({ kind: 'idle' }, DEV_SEEDS.retired), true, { caveat: 'none', inLead: false, band: false }],
  ]

  for (const [name, snapshot, computing, seat] of rows) {
    it(`${name} → ${seat.caveat}${seat.inLead ? ', seated in the hero' : ''}${seat.band ? ', band drawn' : ''}`, () => {
      const elevated = selectElevatedAnswer(snapshot, noop)
      expect(caveatSeat(elevated, computing)).toEqual(seat)
      // The actions node seats in the hero exactly where the landing announce keys (one derivation, never two).
      expect(seat.inLead).toBe(resolvedFocusKey(elevated) !== undefined)
    })
  }

  it('the table covers every answer kind the store commits — a new kind fails to compile here until it joins the table', () => {
    const kinds: Record<ModelAnswer['kind'], true> = {
      idle: true,
      pending: true,
      headline: true,
      date: true,
      'inputs-incomplete': true,
      'compute-error': true,
    }
    expect(new Set(rows.map(([, s]) => s.answer.kind))).toEqual(new Set(Object.keys(kinds)))
  })
})

// Gap 4's U15 (R12's repeat half): on the date route the fan's track note quotes the budget's first-year levels ("a year
// to start"); a repeat charged in that first year is named beside them, and only then.
describe('selectElevatedAnswer — the spending levels with a repeat in the first year (gap 4’s U15)', () => {
  const answeredAt = (answer: ModelAnswer, answered: ScenarioDraft, live: ScenarioDraft): MemoryModelSnapshot => ({
    draft: live,
    answer: answer.kind === 'headline' || answer.kind === 'date' ? { ...answer, draft: answered } : answer,
    solve: { kind: 'idle' },
    spend: { kind: 'idle' },
    refiguring: false,
    runningInWorker: true,
  })
  it('on `daterepeat` the levels carry the car and the track note names it; on `dip` (no repeat) neither does', () => {
    const band = dateBandTo(40, 6)
    const r = selectElevatedAnswer(answeredAt(datesAnswer(confirmedAt(6), band), DEV_SEEDS.daterepeat, DEV_SEEDS.daterepeat), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    const named = slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 0)
    expect(r.view.spendLevels?.firstYearRepeat).toBe(named)
    expect(bandTrackNote(r.view)).toContain(` ${named}`)
    const plain = selectElevatedAnswer(answeredAt(datesAnswer(confirmedAt(6), band), DEV_SEEDS.dip, DEV_SEEDS.dip), noop)
    if (plain.kind !== 'date' || plain.view.kind !== 'dates') throw new Error('expected a date dates view')
    expect(plain.view.spendLevels, '[test setup] dip carries a budget').toBeDefined()
    expect(plain.view.spendLevels?.firstYearRepeat).toBeUndefined()
    expect(bandTrackNote(plain.view)).not.toContain('comes back every')
  })

  // The review of gap 4's line half: "a year to start" is the first year after work stops, the band's own offset, where
  // the engine charges a rated line at its factor, never its typed amount.
  it('on `daterising` the levels price the rising Living line at the band’s offset: $16,000 × 1.05^6 ÷ 1.032^6 at offset 6, hand-derived; `dip` reads its typed figures', () => {
    const band = dateBandTo(40, 6)
    const rising = selectElevatedAnswer(answeredAt(datesAnswer(confirmedAt(6), band), DEV_SEEDS.daterising, DEV_SEEDS.daterising), noop)
    const plain = selectElevatedAnswer(answeredAt(datesAnswer(confirmedAt(6), band), DEV_SEEDS.dip, DEV_SEEDS.dip), noop)
    if (rising.kind !== 'date' || rising.view.kind !== 'dates' || plain.kind !== 'date' || plain.view.kind !== 'dates') throw new Error('expected date dates views')
    expect(plain.view.spendLevels?.full, '[test setup] dip’s year-0 total').toBe(78_000)
    // 2027 to 2032 at the index's near-term 3.2 % (the price index's sourced path; `priceFrame.test.ts` pins it).
    const extra = 16_000 * (1.05 ** 6 / 1.032 ** 6 - 1)
    expect(rising.view.spendLevels?.full).toBeCloseTo(78_000 + extra, 6)
    expect(rising.view.spendLevels?.essentials, 'Living is an essential').toBeCloseTo(plain.view.spendLevels!.essentials + extra, 6)
    expect(extra, '[test setup] about $1,700 more').toBeGreaterThan(1_600)
  })

  // Round 2 of the line half's review. Every figure hand-derived from the index's near-term 3.2 % (2027 on), never through
  // `ratedLineFactor`. A split answer: the floor crowns at `floorAt`, the lifestyle (and the band) at `bandAt`.
  const splitAt = (floorAt: number, bandAt: number): ModelAnswer => {
    const a = datesAnswer(confirmedAt(bandAt), dateBandTo(40, bandAt))
    if (a.kind !== 'date' || a.outcome.kind !== 'dates') throw new Error('[test setup] a dates answer')
    return { ...a, outcome: { ...a.outcome, floor: confirmedAt(floorAt) } }
  }
  const levelsOf = (d: ScenarioDraft, answer: ModelAnswer) => {
    const r = selectElevatedAnswer(answeredAt(answer, d, d), noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    return r.view
  }
  const withLine = (d: ScenarioDraft, label: string, patch: Partial<NonNullable<ScenarioDraft['budget']>[number]>): ScenarioDraft => ({
    ...d,
    budget: d.budget!.map((l) => (l.label === label ? { ...l, ...patch } : l)),
  })

  it('a rated repeat charged in the first year is named at its price at the band’s offset, the same price the full figure holds: $40,000 × 1.05^6 ÷ 1.032^6 = $44,373; $40,000 ÷ 1.032^6 = $33,112 for one that stays the same dollar amount', () => {
    const rising = withLine(DEV_SEEDS.daterepeat, 'A new car', { growthRate: 0.05 })
    const v = levelsOf(rising, datesAnswer(confirmedAt(6), dateBandTo(40, 6)))
    expect(v.spendLevels?.firstYearRepeat).toBe(slots.budgetRepeatInFirstYear('A new car', '44,373', 5, 0))
    expect(v.spendLevels?.full, 'the full figure holds the car at the same price').toBeCloseTo(118_000 + 4_372.878436648, 4)
    const fixed = withLine(DEV_SEEDS.daterepeat, 'A new car', { growthRate: 0, endYear: 12 })
    expect(levelsOf(fixed, datesAnswer(confirmedAt(6), dateBandTo(40, 6))).spendLevels?.firstYearRepeat).toBe(slots.budgetRepeatInFirstYear('A new car', '33,112', 5, 0))
    expect(levelsOf(DEV_SEEDS.daterepeat, datesAnswer(confirmedAt(6), dateBandTo(40, 6))).spendLevels?.firstYearRepeat, 'a car that goes up with prices keeps its typed price').toBe(
      slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 0),
    )
  })

  it('the shift prices only rated lines on in year 0, splits by tier, and reads the band’s offset, not the floor’s', () => {
    // A rated EXTRA: the full figure moves by 42,000 × (1.08^6 ÷ 1.032^6 − 1) = $13,171.35; the essentials never do.
    const extra = levelsOf(withLine(DEV_SEEDS.dip, 'Go-go years', { growthRate: 0.08 }), datesAnswer(confirmedAt(6), dateBandTo(40, 6))).spendLevels!
    expect(extra.full).toBeCloseTo(78_000 + 13_171.353637911, 4)
    expect(extra.essentials, 'an extra is never in the essentials').toBe(36_000)
    // A rated line starting in year 2 is in no year-0 total, so nothing moves.
    const later = levelsOf(withLine(DEV_SEEDS.dip, 'Living', { growthRate: 0.05, startYear: 2 }), datesAnswer(confirmedAt(6), dateBandTo(40, 6))).spendLevels!
    expect(later.full).toBe(62_000)
    expect(later.essentials).toBe(20_000)
    // Floor at 3, band (lifestyle) at 8: priced at 8, 16,000 × (1.05^8 ÷ 1.032^8 − 1) = $2,373.71, never at 3 ($851.90).
    const split = levelsOf(DEV_SEEDS.daterising, splitAt(3, 8)).spendLevels!
    expect(split.full).toBeCloseTo(78_000 + 2_373.707438106, 4)
  })

  it('the track note puts the repeat right after the full figure on the full arm, and after the full figure’s sentence on the floor arm', () => {
    const named = slots.budgetRepeatInFirstYear('A new car', '40,000', 5, 0)
    const full = bandTrackNote(levelsOf(DEV_SEEDS.daterepeat, datesAnswer(confirmedAt(6), dateBandTo(40, 6)))) ?? ''
    expect(full).toBe(slots.bandPricesFullBudgetWithLevels('120,000', '76,000', named))
    expect(full.indexOf(named), 'before the essentials figure').toBeLessThan(full.indexOf('Your essentials alone'))
    const floor = bandTrackNote(levelsOf(DEV_SEEDS.daterepeat, datesAnswer(confirmedAt(6), dateBandTo(40, 6, 1_000_000, 'floor'))))
    expect(floor).toBe(`${slots.bandPricesEssentialsWithLevels('76,000', '120,000')} ${named}`)
  })

  // Gap 4's U13 (R12's loan half): every track note that quotes a figure says the loan payments come on top of those
  // figures, through their last year; a note that quotes none says nothing of them.
  it('on `dateloan` the track note ends with the car loan on top of its figures, on both arms; `dip` (no loan) carries none', () => {
    const loan = slots.bandLoansOnTop(DEV_SEEDS.dateloan.loans![0]!.balanceYear + 4)
    expect(loan).toBe(`Your loan payments come on top of these figures through ${DEV_SEEDS.dateloan.loans![0]!.balanceYear + 4}.`)
    for (const track of ['lifestyle', 'floor'] as const) {
      const answer = datesAnswer(confirmedAt(6), dateBandTo(40, 6, 1_000_000, track))
      const withLoan = levelsOf(DEV_SEEDS.dateloan, answer)
      const without = levelsOf(DEV_SEEDS.dip, answer)
      expect(withLoan.loans, track).toEqual({ lastYear: DEV_SEEDS.dateloan.loans![0]!.balanceYear + 4 })
      expect(without.loans, track).toBeUndefined()
      expect(bandTrackNote(withLoan), track).toBe(`${bandTrackNote(without)} ${loan}`)
    }
  })

  it('the loans follow only a note that quotes a figure: never the full-budget or essentials note with no figure', () => {
    const loans = { lastYear: 2055 }
    const band = (track: 'lifestyle' | 'floor') => ({ track }) as unknown as DateBand
    expect(bandTrackNote({ band: band('lifestyle'), loans })).toBe(copy.bandPricesFullBudgetNote)
    expect(bandTrackNote({ band: band('floor'), loans })).toBe(copy.bandPricesEssentialsNote)
    const w = { figure: '84,000', quote: '90,000', last: false }
    expect(bandTrackNote({ band: band('lifestyle'), loans, workingYearFigure: w })).toBe(
      `${slots.bandCountsWorkingYearsNote('84,000', '90,000', false)} ${slots.bandLoansOnTop(2055)}`,
    )
    // While a newer run is in flight, the caption's own tail still closes the note.
    expect(bandTrackNote({ band: band('lifestyle'), loans, workingYearFigure: w, refiguring: true })?.endsWith(`2055. ${copy.answerRefiguringCaption}`)).toBe(true)
  })

  // The run charges a loan beside the working-year figure through its last year, and every date answer's draft carries that
  // figure (council wf_4e81f0de-84e: W is a missing fact on the date route until it does), so the sentence rides at every
  // stop. (b9-56's narrower arm, for a run with no working-year figure, left with that run.)
  it('the loan sentence rides at every stop, the car loan ended or not: the run charges it beside W in each working year', () => {
    const last = DEV_SEEDS.dateloan.loans![0]!.balanceYear + 4 // the car's last payment, December of Y + 4
    const at = (offset: number) => datesAnswer(confirmedAt(offset), dateBandTo(40, offset))
    for (const offset of [2, 4, 5, 6]) expect(levelsOf(DEV_SEEDS.dateloan, at(offset)).loans, `stop in Y + ${offset}`).toEqual({ lastYear: last })
  })
})

/**
 * A still-working plan that holds a spending style: the fan is the plan as entered, so its note opens on how it spends, the
 * year work stops in it and that no range read with the style exists, on every such plan (council B's FAN words with S14 and
 * S17 in docs/decisions/spending-rule-council-headline.md). Every sentence typed by hand.
 */
describe('the fan of a plan that holds a spending style', () => {
  const GUARDRAILS = guardrailsAtDefaults()
  const view = (d: ScenarioDraft, answer: ModelAnswer, refiguring = false) => {
    const r = selectElevatedAnswer({ ...snap(answer, d), refiguring }, noop)
    if (r.kind !== 'date' || r.view.kind !== 'dates') throw new Error('expected a date dates view')
    return r.view
  }
  const answerAt = (offsetYears: number, track: DateBand['track'] = 'lifestyle', rule?: object): ModelAnswer => {
    const a = datesAnswer(confirmedAt(offsetYears), dateBandTo(40, offsetYears, 1_000_000, track))
    if (a.kind !== 'date' || a.outcome.kind !== 'dates') throw new Error('[test setup] a dates answer')
    return { ...a, outcome: { ...a.outcome, ...(rule === undefined ? {} : { rule: rule as DateRuleOutcome }) } }
  }
  const dip: ScenarioDraft = { ...DEV_SEEDS.dip, spendingStyle: GUARDRAILS }
  const LEVELS = 'This range prices your full budget — about $78,000 a year to start. Your essentials alone, medical included, would be about $36,000.'

  it('a budget: the basis, the year and the missing range, then today’s two levels, in one paragraph; whatever the style’s own date came to', () => {
    const note = `With spending as entered, work stopping in 2032. The range with your Guardrails isn’t built yet. ${LEVELS}`
    const read = (offset: number) => ({ kind: 'read', style: 'guardrails', track: confirmedAt(offset), facts: [] })
    for (const [state, rule] of [
      ['another date with the style', read(4)],
      ['the same date', read(6)],
      ['a date that could not be read', { kind: 'unread', style: 'guardrails', reason: 'x' }],
      ['no reading at all', undefined],
    ] as const) {
      expect(bandTrackNote(view(dip, answerAt(6, 'lifestyle', rule))), state).toBe(note)
    }
    expect(bandTrackNote(view(DEV_SEEDS.dip, answerAt(6))), 'no style: as it was').toBe(LEVELS)
  })

  it('a band on the essentials’ date says the essentials, never spending as entered', () => {
    const mixed: ScenarioDraft = { ...DEV_SEEDS.datemixed, spendingStyle: GUARDRAILS }
    expect(bandTrackNote(view(mixed, answerAt(7, 'floor')))).toBe(
      'On the essentials alone, without Guardrails, work stopping in 2033. The range with your Guardrails isn’t built yet. This range prices your essentials only — about $60,000 a year to start, medical included. Your full budget would be about $98,000.',
    )
  })

  it('no budget: the level sentence ends on what the range leaves out, never on the life the date is measured against, which may be the style’s', () => {
    const opens = 'With spending as entered, work stopping in 2032. The range with your Floor and Ceiling isn’t built yet.'
    const band = { track: 'lifestyle' } as unknown as DateBand
    const unstyledFan = { style: 'floor-and-ceiling', stop: { year: 2032 } } as const
    expect(bandTrackNote({ band, unstyledFan })).toBe(`${opens} This range prices your full budget, without Floor and Ceiling.`)
    const workingYearFigure = { figure: '84,000', quote: '90,000', last: false }
    const counted = 'This range counts each working year at your own figure of $84,000 a year. Once you’ve both stopped working, it counts your spending of $90,000 a year'
    expect(bandTrackNote({ band, unstyledFan, workingYearFigure })).toBe(`${opens} ${counted}, without Floor and Ceiling.`)
    expect(bandTrackNote({ band, workingYearFigure }), 'no style: as it was').toBe(`${counted}. That is the same life your date is measured against.`)
    expect(bandTrackNote({ band })).toBe('This range prices your full budget — the same life your date is measured against.')
  })

  it('the loans’ sentence and the re-figuring line close the note as before', () => {
    const loan: ScenarioDraft = { ...DEV_SEEDS.dateloan, spendingStyle: GUARDRAILS }
    const tail = `Your loan payments come on top of these figures through ${DEV_SEEDS.dateloan.loans![0]!.balanceYear + 4}. ${copy.answerRefiguringCaption}`
    const note = bandTrackNote(view(loan, answerAt(6), true)) ?? ''
    expect(note.startsWith('With spending as entered, work stopping in 2032. The range with your Guardrails isn’t built yet. This range prices your full budget')).toBe(true)
    expect(note.endsWith(tail)).toBe(true)
  })

  it('the provisional date keeps its tag, and its fan the same note as the final’s', () => {
    const provisional = view(dip, { ...answerAt(6), tier: 'provisional' } as ModelAnswer)
    expect(provisional.provisional).toBe(true)
    expect(bandTrackNote(provisional)).toBe(bandTrackNote(view(dip, answerAt(6))))
  })

  it('the view of a plan with no style carries none of it', () => {
    expect(view(DEV_SEEDS.dip, answerAt(6))).not.toHaveProperty('unstyledFan')
    expect(view(dip, answerAt(6)).unstyledFan).toEqual({ style: 'guardrails', stop: { year: 2032 } })
  })

  it('no fan for want of a date: a plan dated only with its style says whose range is missing; with no date either way, today’s words', () => {
    const none: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
    const noDate = (rule: DateTrackOutcome): ModelAnswer => {
      const a = datesAnswer(none)
      if (a.kind !== 'date' || a.outcome.kind !== 'dates') throw new Error('[test setup] a dates answer')
      return { ...a, outcome: { ...a.outcome, rule: { kind: 'read', style: 'guardrails', track: rule, facts: [] } } }
    }
    expect(fanNoDateWords(view(dip, noDate(confirmedAt(5))))).toBe('Without your Guardrails, your plan has no date in its window, so there’s no range to draw. The range with your Guardrails isn’t built yet.')
    expect(fanNoDateWords(view(dip, noDate(none)))).toBe('Your answer has no date yet, so there’s no range to draw.')
    expect(fanNoDateWords(view(DEV_SEEDS.dip, datesAnswer(none)))).toBe('Your answer has no date yet, so there’s no range to draw.')
  })
})
