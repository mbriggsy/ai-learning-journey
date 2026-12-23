import type { WorkingYearCostV3 } from '@shared/model'
import { describe, expect, it } from 'vitest'
import {
  accountField,
  annualAdditionsCeilingFor,
  contributionCeilingFor,
  incomeField,
  personField,
  validateDraft,
  validateField,
  WORKING_COST_ANSWER_FIELD,
  WORKING_COST_FIELD,
  WORKING_COST_PERIOD_FIELD,
} from '../sanity'
import { formatMoney } from '../moneyFormat'
import { fieldErrorText } from '../fieldErrors'
import type { ScenarioDraft, PersonDraft } from '@store/memoryModel'
import type { IncomeStream } from '@shared/model'

/** R19 UI-half rules: per-rule fire AND boundary-pass pairs (the phase-2 U5
 *  test contract), the status-conditional supersession, touched gating, and
 *  the directional back-nav re-fire. */

const draft = (
  p0: PersonDraft = {},
  p1: PersonDraft = {},
  over: Partial<ScenarioDraft> = {},
): ScenarioDraft => ({
  people: [p0, p1],
  enteredAccounts: [],
  incomeStreams: [],
  tickerClassifications: {},
  health: {},
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  filing: 'mfj',
  startCalendarYear: 2026,
  taxVintage: 'OBBBA-2025',
  appDefaultVersion: 'test',
  ...over,
  spendEntryPeriod: over.spendEntryPeriod ?? 'month',
})

const touchedAll = new Set([
  personField(0, 'retirementAge'),
  personField(0, 'socialSecurityClaimAge'),
  personField(0, 'birthYear'),
  personField(1, 'retirementAge'),
  'survivorSpendingRatio',
])

describe('sanity — the status-conditional age rule (D1 supersession)', () => {
  it('fires: a RETIRED person whose stop age is in the future (status-vs-age disagreement)', () => {
    const d = draft({ workStatus: 'retired', retirementAge: 66, currentAge: 65 })
    const v = validateDraft(d, touchedAll)
    expect(v).toMatchObject([{ rule: 'retired-stop-age-in-future', messageKey: 'errStopAgeInFuture' }])
  })

  it('boundary passes: stop age EQUAL to current age (stopped this year)', () => {
    const d = draft({ workStatus: 'retired', retirementAge: 65, currentAge: 65 })
    expect(validateDraft(d, touchedAll)).toEqual([])
  })

  it('passes: a stop age well in the past (retired at 62, now 68 — the legitimate negative offset)', () => {
    const d = draft({ workStatus: 'retired', retirementAge: 62, currentAge: 68 })
    expect(validateDraft(d, touchedAll)).toEqual([])
  })

  it('never fires for a STILL-WORKING person (the placeholder is > currentAge by construction)', () => {
    const d = draft({ workStatus: 'working', retirementAge: 66, currentAge: 65 })
    expect(validateDraft(d, touchedAll)).toEqual([])
  })
})

describe('sanity — SS claim window', () => {
  const claim = (age: number) =>
    validateDraft(draft({ socialSecurityClaimAge: age }), touchedAll)
  it('61 fires / 62 passes (lower boundary)', () => {
    expect(claim(61)).toMatchObject([{ rule: 'ss-claim-window' }])
    expect(claim(62)).toEqual([])
  })
  it('71 fires / 70 passes (upper boundary)', () => {
    expect(claim(71)).toMatchObject([{ rule: 'ss-claim-window' }])
    expect(claim(70)).toEqual([])
  })
})

describe('sanity — PIA magnitude ceiling (the 12× monthly-vs-yearly misentry guard)', () => {
  const touchedPia = new Set([personField(0, 'pia')])
  const pia = (annual: number) => validateDraft(draft({ pia: annual }), touchedPia)
  it('fires above the bound: a $2,500/mo benefit ($30k/yr) fat-fingered into the monthly box → stored ×12 = $360k', () => {
    expect(pia(360_000)).toMatchObject([{ rule: 'pia-over-ceiling', messageKey: 'errPiaCeiling' }])
  })
  it('passes a real high earner: the SSA age-70 maximum (~$5,181/mo → ~$62,172/yr) is under the bound', () => {
    expect(pia(62_172)).toEqual([])
  })
  it('boundary: exactly $100,000/yr passes, just above fires', () => {
    expect(pia(100_000)).toEqual([])
    expect(pia(100_001)).toMatchObject([{ rule: 'pia-over-ceiling' }])
  })
})

describe('sanity — survivor ratio ceiling', () => {
  it('>100% fires / exactly 100% passes', () => {
    expect(
      validateDraft(draft({}, {}, { survivorSpendingRatio: 1.01 }), touchedAll),
    ).toMatchObject([{ rule: 'survivor-ratio-ceiling' }])
    expect(validateDraft(draft({}, {}, { survivorSpendingRatio: 1 }), touchedAll)).toEqual([])
  })
})

describe('sanity — survivor ratio floor (U12 ultramode: the un-fenced optimistic side)', () => {
  it('an explicit 0 fires — a zeroed survivor share inflates survival, the cardinal-sin direction', () => {
    // The engine's validateParams accepts 0 (finiteNonNeg), so this entry rule is the SOLE
    // floor; without it the AssumptionPanel editor committed 0 and the widowed years' spending
    // vanished from every path.
    expect(validateDraft(draft({}, {}, { survivorSpendingRatio: 0 }), touchedAll)).toMatchObject([
      { rule: 'survivor-ratio-floor', messageKey: 'errSurvivorRatioFloor' },
    ])
  })

  it('a negative ratio fires; a low-but-positive ratio passes (plausibility stays the user’s call)', () => {
    expect(validateDraft(draft({}, {}, { survivorSpendingRatio: -0.1 }), touchedAll)).toMatchObject([
      { rule: 'survivor-ratio-floor' },
    ])
    expect(validateDraft(draft({}, {}, { survivorSpendingRatio: 0.4 }), touchedAll)).toEqual([])
  })
})

describe('sanity — birth year + model-age domain', () => {
  it('a future birth year fires / the current year passes', () => {
    expect(validateDraft(draft({ birthYear: 2027 }), touchedAll)).toMatchObject([
      { rule: 'birth-year-in-future' },
    ])
    expect(validateDraft(draft({ birthYear: 2026 }), touchedAll)).toEqual([])
  })
  it('age 120 fires / 119 passes (the SSA-table ceiling)', () => {
    expect(validateDraft(draft({ currentAge: 120 }), touchedAll)).toMatchObject([
      { rule: 'age-beyond-model' },
    ])
    expect(validateDraft(draft({ currentAge: 119 }), touchedAll)).toEqual([])
  })
})

describe('sanity — coherent-but-dire flows through (only impossibilities block)', () => {
  // SUPERSEDED PIN (U12, council 2026-07-08 — the hawk's F9 veto): this arm previously
  // pinned "$0 spend raises NO violation (→ the honest 0-of-10 path)". That rationale was
  // factually BACKWARDS — a $0 spend never depletes, so it renders a confident 10-of-10
  // "over-funded" on a household spending nothing (the rosiest calm-but-wrong), not 0-of-10.
  // WORSE, the old pin was VACUOUS (insight 029): `touchedAll` never contained
  // 'annualSpendingReal', so the touch filter alone produced its expected [] — the rule
  // layer was never exercised. These arms use a touched set that actually includes the
  // field. The coherent-but-dire doctrine's real case is the $0 PORTFOLIO with positive
  // spend (the module header's own example) — that path is untouched and stays clean.
  const touchedSpend = new Set([...touchedAll, 'annualSpendingReal'])
  it('a $0 SPEND now fires spend-zero (the F9 widened gate) — it was never coherent-but-dire', () => {
    const d = draft(
      { workStatus: 'retired', retirementAge: 64, currentAge: 65 },
      { workStatus: 'retired', retirementAge: 64, currentAge: 65 },
      { annualSpendingReal: 0 },
    )
    expect(validateDraft(d, touchedSpend)).toMatchObject([
      { rule: 'spend-zero', field: 'annualSpendingReal', messageKey: 'errSpendZero' },
    ])
  })
  it('a positive spend raises no spend-zero violation (the release sibling)', () => {
    const d = draft(
      { workStatus: 'retired', retirementAge: 64, currentAge: 65 },
      { workStatus: 'retired', retirementAge: 64, currentAge: 65 },
      { annualSpendingReal: 48_000 },
    )
    expect(validateDraft(d, touchedSpend)).toEqual([])
  })
  it('a spend the field SHOWS as $0 fires spend-zero too: 40¢ a month blocks, 50¢ passes (one edge with W’s rule)', () => {
    const retired = { workStatus: 'retired', retirementAge: 64, currentAge: 65 } as const
    const shown = (annualSpendingReal: number, spendEntryPeriod: 'month' | 'year') =>
      validateDraft(draft(retired, retired, { annualSpendingReal, spendEntryPeriod }), touchedSpend).map((v) => v.rule)
    expect(shown(4.8, 'month')).toEqual(['spend-zero'])
    expect(shown(6, 'month')).toEqual([])
    expect(shown(0.49, 'year')).toEqual(['spend-zero'])
    expect(shown(0.5, 'year')).toEqual([])
  })
  it('an ABSENT spend stays the missing-fact channel’s job — no spend-zero violation', () => {
    const d = draft(
      { workStatus: 'retired', retirementAge: 64, currentAge: 65 },
      { workStatus: 'retired', retirementAge: 64, currentAge: 65 },
      {},
    )
    expect(validateDraft(d, touchedSpend)).toEqual([])
  })
})

describe('sanity — touched gating + directional re-validation', () => {
  it('an untouched field never pre-flags (the violation waits for its commit)', () => {
    const d = draft({ workStatus: 'retired', retirementAge: 66, currentAge: 65 })
    expect(validateDraft(d, new Set())).toEqual([])
    // …but the field-scoped blur check sees it regardless (its own commit).
    expect(validateField(d, personField(0, 'retirementAge'))).toHaveLength(1)
  })

  it('a back-nav upstream edit re-fires the downstream rule at the point of edit (answers kept)', () => {
    // Entered: retired at 64, then current age 65 — coherent; both committed.
    const before = draft({ workStatus: 'retired', retirementAge: 64, currentAge: 65, birthYear: 1961 })
    const touched = new Set([personField(0, 'birthYear'), personField(0, 'retirementAge')])
    expect(validateDraft(before, touched)).toEqual([])

    // Back: the user corrects the birth year — current age re-derives to 63.
    // The DOWNSTREAM stop-age answer is KEPT (still 64 in the draft) but its
    // rule now fires — same calm message, surfaced by the same pure recompute.
    const after = draft({ workStatus: 'retired', retirementAge: 64, currentAge: 63, birthYear: 1963 })
    expect(validateDraft(after, touched)).toMatchObject([
      { rule: 'retired-stop-age-in-future', field: personField(0, 'retirementAge') },
    ])
  })
})

describe('sanity — the spend period force-confirm (R19 line one; D1 review AB1)', () => {
  const touchedSpend = new Set(['annualSpendingReal'])

  it('forces a confirm ABOVE the old band ceiling under the unconfirmed month default (the 12× misentry)', () => {
    // User typed 55000 under the default 'month' (means $55k/yr) → stored 660000;
    // entered (month-view) = 55000, above the old $50k ceiling that let it sail
    // through to a confident $660k/yr verdict. The floor now has no upper bound.
    const d = draft({}, {}, { annualSpendingReal: 660_000, spendEntryPeriod: 'month' })
    expect(validateDraft(d, touchedSpend)).toMatchObject([
      { rule: 'spend-period-unconfirmed', messageKey: 'periodConfirmPrompt' },
    ])
  })

  it('still forces a confirm for an in-band figure (the original case holds)', () => {
    const d = draft({}, {}, { annualSpendingReal: 360_000, spendEntryPeriod: 'month' }) // entered = 30k
    expect(validateDraft(d, touchedSpend)).toMatchObject([
      { rule: 'spend-period-unconfirmed', messageKey: 'periodConfirmPrompt' },
    ])
  })

  it('does NOT fire below the floor (an unambiguously-monthly small figure)', () => {
    const d = draft({}, {}, { annualSpendingReal: 60_000, spendEntryPeriod: 'month' }) // entered = 5k < 25k
    expect(validateDraft(d, touchedSpend)).toEqual([])
  })

  // His sit-down's note 31: at 8,000 the floor refused an ordinary month's figure with "Each month" already picked.
  it('an ordinary month saves unasked, and the floor asks: 24,999 a month passes, 25,000 is asked', () => {
    const at = (month: number) => validateDraft(draft({}, {}, { annualSpendingReal: month * 12, spendEntryPeriod: 'month' }), touchedSpend).map((v) => v.rule)
    for (const month of [8_000, 9_000, 20_000, 24_999]) expect(at(month), String(month)).toEqual([])
    expect(at(25_000)).toEqual(['spend-period-unconfirmed'])
  })

  it('clears the instant the period is explicitly declared (the disarm)', () => {
    const d = draft({}, {}, { annualSpendingReal: 660_000, spendEntryPeriod: 'month' })
    expect(validateDraft(d, new Set(['annualSpendingReal', 'spendEntryPeriod']))).toEqual([])
  })
})

describe('sanity — the spend period force-confirm honors hydration provenance (the restored-draft revisit)', () => {
  // A draft hydrated from a persisted vault / complete dev seed cleared the flow's
  // force-confirm BEFORE it was ever written; a fresh IntakeFlow mount starts `touched`
  // empty, so that prior confirmation survives ONLY as provenance. Revisiting the spend
  // AMOUNT (touching annualSpendingReal, NOT re-tapping the period) must not re-nag —
  // the persisted unit is the household's authored, validated choice.
  const revisitTouched = new Set(['annualSpendingReal']) // amount touched, period NOT

  it('restored draft + revisit spend without touching the period → NO nag (periodConfirmed disarms)', () => {
    const d = draft({}, {}, { annualSpendingReal: 660_000, spendEntryPeriod: 'month' }) // month-view 55k, over the floor
    // Without provenance it DOES fire — that is exactly the false-fire this closes.
    expect(validateDraft(d, revisitTouched)).toMatchObject([{ rule: 'spend-period-unconfirmed' }])
    // With provenance the nag is disarmed even though 'spendEntryPeriod' is untouched.
    expect(validateDraft(d, revisitTouched, { periodConfirmed: true })).toEqual([])
  })

  it('also disarms a persisted YEAR period on revisit (year is never the entry default — only a prior explicit choice)', () => {
    // spendEntryPeriod='year' → entered = the annual figure itself; a hydrated draft carries
    // no touched 'spendEntryPeriod', so pre-fix the nag false-fires on the year arm too.
    const d = draft({}, {}, { annualSpendingReal: 120_000, spendEntryPeriod: 'year' })
    expect(validateDraft(d, revisitTouched)).toMatchObject([{ rule: 'spend-period-unconfirmed' }])
    expect(validateDraft(d, revisitTouched, { periodConfirmed: true })).toEqual([])
  })

  it('fresh draft (no/false provenance), period never touched → the nag STILL fires exactly as today', () => {
    const d = draft({}, {}, { annualSpendingReal: 660_000, spendEntryPeriod: 'month' })
    // The 2-arg call flow.tsx makes today (provenance absent) is unchanged.
    expect(validateDraft(d, revisitTouched)).toMatchObject([
      { rule: 'spend-period-unconfirmed', messageKey: 'periodConfirmPrompt' },
    ])
    // An EXPLICIT periodConfirmed:false is identical — a fresh session never suppresses the guard.
    expect(validateDraft(d, revisitTouched, { periodConfirmed: false })).toMatchObject([
      { rule: 'spend-period-unconfirmed' },
    ])
  })

  it('fresh draft, period explicitly touched THIS session → still disarmed (touched wins without provenance)', () => {
    const d = draft({}, {}, { annualSpendingReal: 660_000, spendEntryPeriod: 'month' })
    expect(validateDraft(d, new Set(['annualSpendingReal', 'spendEntryPeriod']))).toEqual([])
  })

  it('provenance never MANUFACTURES a violation: a below-floor spend stays clean with periodConfirmed either way', () => {
    const d = draft({}, {}, { annualSpendingReal: 60_000, spendEntryPeriod: 'month' }) // entered = 5k < 25k floor
    expect(validateDraft(d, revisitTouched, { periodConfirmed: true })).toEqual([])
    expect(validateDraft(d, revisitTouched, { periodConfirmed: false })).toEqual([])
  })
})

describe('sanity — the combined HSA family ceiling (employer + employee share one limit)', () => {
  // The advance-time backstop the form's single-account pre-check structurally CANNOT
  // cover: a combined personal+employer total over the one HSA family limit — including
  // across two same-owner HSAs (allowed by missingRequiredFacts, which only blocks HSAs
  // owned by DIFFERENT people). Ceilings are source-bound (contributionCeilingFor), never
  // re-typed here (DND 012).
  const touchedContribution = new Set([accountField(0, 'annualContribution')])
  const hsaDraft = (over: Partial<ScenarioDraft>): ScenarioDraft =>
    draft({ workStatus: 'working', currentAge: 61, birthYear: 1965 }, {}, over)

  it('fires when personal + employer COMBINED exceed the family ceiling (one account) — and QUOTES the limit (F10)', () => {
    const ceiling = contributionCeilingFor('hsa', 61, 2026)!
    const d = hsaDraft({
      enteredAccounts: [
        { ownerIndex: 0, kind: 'hsa', valueToday: 30_000, annualContribution: ceiling - 1000, hsaEmployerAnnual: 1001 },
      ],
    })
    // The params pin is SOURCE-BOUND: the pre-formatted limit is built from the real ceiling
    // helper + the intake money formatter — never a re-typed dollar (DND 012).
    expect(validateDraft(d, touchedContribution)).toMatchObject([
      {
        rule: 'contribution-over-ceiling',
        messageKey: 'errContributionCeiling',
        params: { limitFormatted: formatMoney(ceiling) },
      },
    ])
  })

  it('the advance-time §415(c) rule QUOTES its own limit too (params ride the additions violation — F10)', () => {
    const ceiling = annualAdditionsCeilingFor(61, 2026)
    const d = hsaDraft({
      enteredAccounts: [
        {
          ownerIndex: 0,
          kind: '401k',
          valueToday: 500_000,
          annualContribution: 10_000,
          employerMatchAnnual: ceiling - 10_000 + 1,
        },
      ],
    })
    expect(validateDraft(d, new Set([accountField(0, 'employerMatchAnnual')]))).toMatchObject([
      {
        rule: 'additions-over-415c',
        messageKey: 'errAdditionsCeiling',
        params: { limitFormatted: formatMoney(ceiling) },
      },
    ])
  })

  it('boundary passes: personal + employer exactly at the family ceiling', () => {
    const ceiling = contributionCeilingFor('hsa', 61, 2026)!
    const d = hsaDraft({
      enteredAccounts: [
        { ownerIndex: 0, kind: 'hsa', valueToday: 30_000, annualContribution: ceiling - 1000, hsaEmployerAnnual: 1000 },
      ],
    })
    expect(validateDraft(d, touchedContribution)).toEqual([])
  })

  it('catches two SAME-OWNER HSAs whose combined personal+employer exceeds the limit (the cross-account backstop)', () => {
    const ceiling = contributionCeilingFor('hsa', 61, 2026)!
    const d = hsaDraft({
      enteredAccounts: [
        { ownerIndex: 0, kind: 'hsa', valueToday: 10_000, annualContribution: ceiling - 1000 },
        { ownerIndex: 0, kind: 'hsa', valueToday: 5_000, hsaEmployerAnnual: 1001 },
      ],
    })
    expect(validateDraft(d, touchedContribution)).toMatchObject([{ rule: 'contribution-over-ceiling' }])
  })
})

// ---------------------------------------------------------------------------
// R40 other-income ENTITY-SCALAR ranges (the entity-side gate KTD-4 names — the
// engine multiplies these scalars away, so its validateParams never sees them;
// the ONLY guards are the form's controls AND these rules AND the U8 codec).
// These fire on a directly-mutated draft / a restored blob (no touched state),
// so they are exercised via validateField (touched-independent). The fixtures
// are the SHAPE the U8 restore path produces (`JSON.parse + as` erases the
// discriminated union, so a corrupt scalar IS representable post-restore).
// ---------------------------------------------------------------------------

const incomeDraft = (streams: readonly IncomeStream[]): ScenarioDraft => draft({}, {}, { incomeStreams: streams })

describe('sanity — R40 income entity-scalar ranges (fail-loud, the KTD-4 entity gate)', () => {
  it('survivorPct > 1 fires LOUD (a survivor cannot keep more than 100% of a benefit)', () => {
    const s: IncomeStream = { ownerIndex: 0, type: 'pension', annualRealToday: 30_000, startAge: 65, colaMode: 'real-flat', survivorPct: 1.2 }
    expect(validateField(incomeDraft([s]), incomeField(0, 'survivorPct'))).toMatchObject([
      { rule: 'income-survivor-range', messageKey: 'errIncomeSurvivorRange' },
    ])
  })

  it('survivorPct < 0 fires LOUD (never coerced to 0)', () => {
    const s: IncomeStream = { ownerIndex: 1, type: 'rental', annualRealToday: 12_000, startAge: 60, colaMode: 'real-flat', survivorPct: -0.1 }
    expect(validateField(incomeDraft([s]), incomeField(0, 'survivorPct'))).toMatchObject([
      { rule: 'income-survivor-range' },
    ])
  })

  it('survivorPct at the [0,1] boundaries PASSES (0 and 1 are legal)', () => {
    const s0: IncomeStream = { ownerIndex: 0, type: 'pension', annualRealToday: 30_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0 }
    const s1: IncomeStream = { ownerIndex: 0, type: 'pension', annualRealToday: 30_000, startAge: 65, colaMode: 'real-flat', survivorPct: 1 }
    expect(validateField(incomeDraft([s0]), incomeField(0, 'survivorPct'))).toEqual([])
    expect(validateField(incomeDraft([s1]), incomeField(0, 'survivorPct'))).toEqual([])
  })

  it('taxableFraction > 1 on a pension/rental/other fires LOUD', () => {
    const s: IncomeStream = { ownerIndex: 0, type: 'other', annualRealToday: 5_000, startAge: 70, colaMode: 'nominal-flat', survivorPct: 0.5, taxableFraction: 1.5 }
    expect(validateField(incomeDraft([s]), incomeField(0, 'taxableFraction'))).toMatchObject([
      { rule: 'income-taxable-range', messageKey: 'errIncomeTaxableRange' },
    ])
  })

  it('exclusionFraction > 1 on a NON-QUALIFIED annuity fires LOUD (the annuity analog)', () => {
    const s: IncomeStream = { ownerIndex: 0, type: 'annuity', qualified: false, exclusionFraction: 1.4, annualRealToday: 20_000, startAge: 66, colaMode: 'nominal-flat', survivorPct: 0.5 }
    expect(validateField(incomeDraft([s]), incomeField(0, 'exclusionFraction'))).toMatchObject([
      { rule: 'income-exclusion-range', messageKey: 'errIncomeExclusionRange' },
    ])
  })

  it('colaMode=fixed-pct with an ABSENT colaPct fires LOUD (never coerced to 0 — the optimistic-erosion sin)', () => {
    // The restore-corruption shape: a fixed-pct stream whose REQUIRED colaPct is gone.
    const s = { ownerIndex: 0, type: 'pension', annualRealToday: 40_000, startAge: 60, colaMode: 'fixed-pct', survivorPct: 1 } as unknown as IncomeStream
    expect(validateField(incomeDraft([s]), incomeField(0, 'colaPct'))).toMatchObject([
      { rule: 'income-cola-pct-required', messageKey: 'errIncomeColaPct' },
    ])
  })

  it('colaMode=fixed-pct WITH a finite colaPct passes (the legal in-form shape)', () => {
    const s: IncomeStream = { ownerIndex: 0, type: 'pension', annualRealToday: 40_000, startAge: 60, colaMode: 'fixed-pct', colaPct: 0.02, survivorPct: 1 }
    expect(validateField(incomeDraft([s]), incomeField(0, 'colaPct'))).toEqual([])
  })

  it('colaMode=fixed-pct with a NON-FINITE colaPct (NaN / null) fires LOUD — not just the absent-key case', () => {
    // The rule guards `!Number.isFinite` as well as absent, because JSON.parse on a
    // restored blob yields colaPct:null (Number.isFinite(null)===false) or a NaN.
    // Reducing the guard to `=== undefined` would silently pass these corrupt rates.
    const sNaN = { ownerIndex: 0, type: 'pension', annualRealToday: 40_000, startAge: 60, colaMode: 'fixed-pct', colaPct: NaN, survivorPct: 1 } as unknown as IncomeStream
    expect(validateField(incomeDraft([sNaN]), incomeField(0, 'colaPct'))).toMatchObject([
      { rule: 'income-cola-pct-required', messageKey: 'errIncomeColaPct' },
    ])
    const sNull = { ownerIndex: 0, type: 'pension', annualRealToday: 40_000, startAge: 60, colaMode: 'fixed-pct', colaPct: null, survivorPct: 1 } as unknown as IncomeStream
    expect(validateField(incomeDraft([sNull]), incomeField(0, 'colaPct'))).toMatchObject([
      { rule: 'income-cola-pct-required', messageKey: 'errIncomeColaPct' },
    ])
  })

  it('colaMode=fixed-pct with an OUT-OF-RANGE colaPct fires the range rule; boundary values pass (not over-strict)', () => {
    // A fat-fingered 0.30 (30%/yr) compounds to fantasy real income the confidence fan is structurally
    // blind to — the grounded ceiling (COLA_PCT_MAX, council 2026-07-01) is the sole defense. HARD
    // refuse at the SAME 0.05 the restore codec + the form enforce (no intake↔codec desync).
    const hot: IncomeStream = { ownerIndex: 0, type: 'pension', annualRealToday: 40_000, startAge: 60, colaMode: 'fixed-pct', colaPct: 0.3, survivorPct: 1 }
    expect(validateField(incomeDraft([hot]), incomeField(0, 'colaPct'))).toMatchObject([
      { rule: 'income-cola-pct-range', messageKey: 'errIncomeColaRange' },
    ])
    // NOT over-strict (insight 046/043): the inclusive ceiling (0.05), a real 3% COLA, flat 0, and a
    // nominally-decaying stream (-0.02, the conservative non-sin direction) raise NOTHING.
    for (const colaPct of [0.05, 0.03, 0, -0.02]) {
      const ok: IncomeStream = { ownerIndex: 0, type: 'pension', annualRealToday: 40_000, startAge: 60, colaMode: 'fixed-pct', colaPct, survivorPct: 1 }
      expect(validateField(incomeDraft([ok]), incomeField(0, 'colaPct'))).toEqual([])
    }
  })

  it('the taxable/exclusion range rules DISCRIMINATE by type — a cross-arm scalar on the wrong arm is IGNORED (no false fire)', () => {
    // A restored blob (JSON.parse + as) erases the discriminated union, so a corrupt
    // scalar on the wrong arm IS representable. The rule's `type ∈ {...}` guard is the
    // only thing scoping it; dropping that guard would fire on the wrong arm. Prove
    // the discrimination: an annuity bearing a (cast) taxableFraction:1.5 raises NO
    // income-taxable-range, and a pension bearing an exclusionFraction:1.5 raises NO
    // income-exclusion-range. (taxableFraction lives on pension/rental/other only;
    // exclusionFraction on the non-qual annuity only — KTD-6.)
    const annuityWithTaxable = { ownerIndex: 0, type: 'annuity', qualified: true, taxableFraction: 1.5, annualRealToday: 20_000, startAge: 66, colaMode: 'nominal-flat', survivorPct: 0.5 } as unknown as IncomeStream
    expect(validateField(incomeDraft([annuityWithTaxable]), incomeField(0, 'taxableFraction'))).toEqual([])

    const pensionWithExclusion = { ownerIndex: 0, type: 'pension', exclusionFraction: 1.5, annualRealToday: 30_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0.5 } as unknown as IncomeStream
    expect(validateField(incomeDraft([pensionWithExclusion]), incomeField(0, 'exclusionFraction'))).toEqual([])
  })

  it('a clean in-range stream raises NO income violations across every income field', () => {
    const s: IncomeStream = { ownerIndex: 0, type: 'pension', annualRealToday: 30_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0.5, taxableFraction: 0.9 }
    const d = incomeDraft([s])
    for (const f of ['survivorPct', 'taxableFraction', 'exclusionFraction', 'colaPct'] as const) {
      expect(validateField(d, incomeField(0, f))).toEqual([])
    }
  })
})

// ---------------------------------------------------------------------------
// The pay check's W rules (`docs/plans/features/working-year-pay-check-build-spec.md` KTD3, KTD17).
// Every expected value is the rule's own contract, typed by hand.
// ---------------------------------------------------------------------------

describe('sanity — the pay check’s W rules (KTD3, KTD17)', () => {
  const working: PersonDraft = { workStatus: 'working', currentAge: 58 }
  const retired: PersonDraft = { workStatus: 'retired', currentAge: 60, retirementAge: 58 }
  /** A date-route draft whose quote is $84,000 (budgetless, monthly spend period). */
  const dateDraft = (over: Partial<ScenarioDraft> = {}): ScenarioDraft =>
    draft(working, retired, { annualSpendingReal: 84_000, spendEntryPeriod: 'month', ...over })
  const gateTouched = new Set([WORKING_COST_ANSWER_FIELD])
  const figureTouched = new Set([WORKING_COST_FIELD])
  const confirmed84 = { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced' } as const
  const entered = (amountReal: number, entryPeriod: 'month' | 'year') =>
    ({ kind: 'entered', amountReal, entryPeriod, stateTaxReading: 'unpriced' }) as const

  it('the three paths are distinct — the gate never lands on the figure or the period path', () => {
    expect(new Set([WORKING_COST_ANSWER_FIELD, WORKING_COST_FIELD, WORKING_COST_PERIOD_FIELD]).size).toBe(3)
  })

  it('the W gate FIRES ON AN ABSENT W on the date route (the doctrine’s one recorded exception), and only once touched', () => {
    expect(validateDraft(dateDraft(), gateTouched)).toEqual([
      { rule: 'working-cost-unanswered', field: WORKING_COST_ANSWER_FIELD, messageKey: 'errWorkingCostUnanswered' },
    ])
    // Untouched, nothing shows (no alert before the first Continue).
    expect(validateDraft(dateDraft(), new Set())).toEqual([])
  })

  it('the W gate is silent on the all-retired route — the spine never reads W', () => {
    expect(validateDraft(draft(retired, retired, { annualSpendingReal: 84_000 }), gateTouched)).toEqual([])
  })

  it('a fresh answer of either kind clears the gate; a STALE one holds it (R4)', () => {
    expect(validateDraft(dateDraft({ workingYearCost: confirmed84 }), gateTouched)).toEqual([])
    expect(validateDraft(dateDraft({ workingYearCost: entered(90_000, 'year') }), gateTouched)).toEqual([])
    // The quote moved by one dollar: the confirmed answer no longer matches it.
    const moved = dateDraft({ workingYearCost: confirmed84, annualSpendingReal: 84_001 })
    expect(validateDraft(moved, gateTouched).map((v) => v.rule)).toEqual(['working-cost-unanswered'])
    // The state reading moved: an entered answer stales too.
    const ncMove = dateDraft({ workingYearCost: entered(90_000, 'year'), retirementState: 'NC' })
    expect(validateDraft(ncMove, gateTouched).map((v) => v.rule)).toEqual(['working-cost-unanswered'])
  })

  it('the gate’s message fits what the card shows: the two figures to enter, the note’s Keep over an answer in two parts, or why the box is blank', () => {
    const message = (d: ScenarioDraft) => {
      const [v] = validateDraft(d, gateTouched)
      if (v === undefined) throw new Error('the gate did not fire')
      const { rule: _rule, field: _field, ...m } = v
      return m
    }
    // Absent, a yes the spending fell below, and an old typed figure stale on the state: the premiums are still to answer.
    expect(message(dateDraft())).toEqual({ messageKey: 'errWorkingCostUnanswered' })
    expect(message(dateDraft({ workingYearCost: confirmed84, annualSpendingReal: 80_000 }))).toEqual({ messageKey: 'errWorkingCostUnanswered' })
    expect(message(dateDraft({ workingYearCost: entered(90_000, 'year'), retirementState: 'NC' }))).toEqual({ messageKey: 'errWorkingCostUnanswered' })
    // An answer in two parts stale on the state: both boxes are filled, so the message names the Keep door, in its unit.
    expect(message(dateDraft({ workingYearCost: { ...entered(84_000, 'month'), premiumsReal: 6_000 }, retirementState: 'NC' }))).toEqual({
      messageKey: 'errWorkingCostStaleKeep',
      params: { keepLabel: 'Keep $7,000 a month' },
    })
    // A yes the spending rose past: the box is blank, and the message says why, both figures yearly.
    expect(message(dateDraft({ workingYearCost: confirmed84, annualSpendingReal: 90_000 }))).toEqual({
      messageKey: 'errWorkingCostStaleBelowQuote',
      params: { heldFormatted: '84,000', quoteFormatted: '90,000' },
    })
    // A KEPT figure the spending rose past (build 2's KTD10): the same. And with the state moved too.
    const kept84 = { ...entered(84_000, 'year'), keptOverQuoteReal: 80_000 } as const
    expect(message(dateDraft({ workingYearCost: kept84, annualSpendingReal: 90_000 }))).toEqual({
      messageKey: 'errWorkingCostStaleBelowQuote',
      params: { heldFormatted: '84,000', quoteFormatted: '90,000' },
    })
    expect(message(dateDraft({ workingYearCost: kept84, annualSpendingReal: 90_000, retirementState: 'NC' }))).toEqual({
      messageKey: 'errWorkingCostStaleBelowQuote',
      params: { heldFormatted: '84,000', quoteFormatted: '90,000' },
    })
    // …in the month view too, and to the cent a cent apart.
    expect(message(dateDraft({ workingYearCost: { ...kept84, entryPeriod: 'month' }, annualSpendingReal: 90_000 }))).toEqual({
      messageKey: 'errWorkingCostStaleBelowQuote',
      params: { heldFormatted: '84,000', quoteFormatted: '90,000' },
    })
    expect(message(dateDraft({ workingYearCost: kept84, annualSpendingReal: 84_000.01 }))).toEqual({
      messageKey: 'errWorkingCostStaleBelowQuote',
      params: { heldFormatted: '84,000.00', quoteFormatted: '84,000.01' },
    })
    // A kept figure stale on the state alone sits at or above the quote: its premiums are still to answer.
    expect(message(dateDraft({ workingYearCost: kept84, retirementState: 'NC' }))).toEqual({ messageKey: 'errWorkingCostUnanswered' })
  })

  it('the stale-figure messages, typed by hand as the step renders them', () => {
    expect(fieldErrorText({ messageKey: 'errWorkingCostStaleBelowQuote', params: { heldFormatted: '84,000', quoteFormatted: '90,000' } })).toBe(
      'Your $84,000 a year is below your spending figure of $90,000 a year. Enter what you spend now and your health premiums.',
    )
    expect(fieldErrorText({ messageKey: 'errWorkingCostStaleKeep', params: { keepLabel: 'Keep $7,000 a month' } })).toBe(
      'To go on, choose “Keep $7,000 a month” above, or type a new figure.',
    )
  })

  it('the gate never reaches the panel’s field — `validateField` on the figure path holds no gate', () => {
    expect(validateField(dateDraft(), WORKING_COST_FIELD)).toEqual([])
    expect(validateField(dateDraft(), WORKING_COST_ANSWER_FIELD).map((v) => v.rule)).toEqual(['working-cost-unanswered'])
  })

  it('working-cost-zero: an entered $0 blocks at the figure; a figure above $0 passes', () => {
    expect(validateDraft(dateDraft({ workingYearCost: entered(0, 'month') }), figureTouched)).toEqual([
      { rule: 'working-cost-zero', field: WORKING_COST_FIELD, messageKey: 'errWorkingCostZero' },
    ])
    expect(validateDraft(dateDraft({ workingYearCost: entered(1, 'year') }), figureTouched)).toEqual([])
    // A confirmed answer is never the zero rule's (a $0 quote offers no "yes").
    expect(validateDraft(dateDraft({ workingYearCost: confirmed84 }), figureTouched)).toEqual([])
  })

  it('working-cost-zero refuses what the field SHOWS as $0: 40¢ a month blocks, 50¢ passes (the whole-file review)', () => {
    // 40¢ a month is $4.80 a year; the field prints whole dollars, so it reads "$0" — and would run as W.
    expect(validateDraft(dateDraft({ workingYearCost: entered(4.8, 'month') }), figureTouched).map((v) => v.rule)).toEqual([
      'working-cost-zero',
    ])
    // 50¢ a month prints "$1": a figure the household can see, so it is theirs.
    expect(validateDraft(dateDraft({ workingYearCost: entered(6, 'month') }), figureTouched)).toEqual([])
    // Typed yearly, the edge is the yearly figure itself.
    expect(validateDraft(dateDraft({ workingYearCost: entered(0.49, 'year') }), figureTouched).map((v) => v.rule)).toEqual([
      'working-cost-zero',
    ])
    expect(validateDraft(dateDraft({ workingYearCost: entered(0.5, 'year') }), figureTouched)).toEqual([])
  })

  it('the W period rule: a month-view figure at the floor asks the unit; below it passes (the spend rule’s 25,000 floor)', () => {
    // $90,000 typed under the untapped month → stored 1,080,000 a year → asked.
    expect(validateDraft(dateDraft({ workingYearCost: entered(1_080_000, 'month') }), figureTouched)).toEqual([
      { rule: 'working-cost-period-unconfirmed', field: WORKING_COST_FIELD, messageKey: 'periodConfirmPrompt' },
    ])
    // Exactly the floor (25,000 a month) is asked; one dollar under passes.
    expect(validateDraft(dateDraft({ workingYearCost: entered(300_000, 'month') }), figureTouched)).toHaveLength(1)
    expect(validateDraft(dateDraft({ workingYearCost: entered(299_988, 'month') }), figureTouched)).toEqual([])
    // $7,000 a month (84,000 a year) passes.
    expect(validateDraft(dateDraft({ workingYearCost: entered(84_000, 'month') }), figureTouched)).toEqual([])
    // A yearly 40,000 is at the floor in the month view, so it is asked too.
    expect(validateDraft(dateDraft({ workingYearCost: entered(40_000, 'year') }), figureTouched)).toHaveLength(1)
  })

  // Note 30: line by line, every box names its own unit, so there is no one figure to ask about.
  it('an itemized W is never asked its unit, whatever it comes to', () => {
    const lines = [{ category: 'housing', label: '', annualAmountReal: 1_080_000 }] as const
    const itemized = { ...entered(1_080_000, 'month'), premiumsReal: 0, itemized: { lines, medicalReal: 0 } } as WorkingYearCostV3
    expect(validateDraft(dateDraft({ workingYearCost: itemized }), figureTouched)).toEqual([])
  })

  it('the W period rule is disarmed only by ITS period path in touched (the W face’s mark) — never by the spend flag', () => {
    const d = dateDraft({ workingYearCost: entered(1_080_000, 'month') })
    expect(validateDraft(d, new Set([WORKING_COST_FIELD, WORKING_COST_PERIOD_FIELD]))).toEqual([])
    // The spend period's provenance says nothing about W's unit.
    expect(validateDraft(d, figureTouched, { periodConfirmed: true }).map((v) => v.rule)).toEqual([
      'working-cost-period-unconfirmed',
    ])
    // And a tap on the SPEND period does not disarm it either.
    expect(validateDraft(d, new Set([WORKING_COST_FIELD, 'spendEntryPeriod'])).map((v) => v.rule)).toEqual([
      'working-cost-period-unconfirmed',
    ])
  })

  it('the zero and period rules never fire together (they would share one error id)', () => {
    for (const amount of [0, 1, 299_988, 300_000, 1_080_000]) {
      for (const period of ['month', 'year'] as const) {
        const v = validateDraft(dateDraft({ workingYearCost: entered(amount, period) }), figureTouched)
        expect(v.length, `${amount} ${period}`).toBeLessThanOrEqual(1)
      }
    }
  })
})
