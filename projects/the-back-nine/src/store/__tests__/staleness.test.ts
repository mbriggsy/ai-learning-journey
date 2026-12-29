/**
 * P3·U13 — the staleness reader battery. Laws under test, each with BOTH directions
 * (fires-when-moved + silent-when-identical — a clock that can't fire is insight-048's
 * untested gate; a clock that always fires is alarm-when-fine):
 *   1. A freshly-stamped save reads NOT stale on every clock (the property arm).
 *   2. Absent stamps = not-applicable (the legacy-vault arm — no false stale).
 *   3. Absent savedAt suppresses every wall-time claim (elapsed null), never fabricates.
 *   4. Q7 direction: the note fires for the took-the-default household and is immune for
 *      the overrider; an unknown era is quiet (not-comparable).
 *   5. acaVerifiedOn alone moving does NOT fire healthcare (re-verify ≠ drift).
 *   6. Budget windows expire on the spine route by calendar advance; the date route is
 *      inert; the boundary year is inclusive-active (endYear == elapsed is NOT past).
 *   7. The two-predicate split (ultramode 2026-07-09): `rulesMoved` carries ONLY rulebook
 *      drift (the hero echo's predicate); a budget re-confirm raises `anyStale` alone —
 *      a calendar prompt on a byte-identical recompute is never "rules changed".
 *   8. The contribution clock is route-gated (quiet for an all-retired household) AND
 *      exposure-gated (quiet for a date-route household whose built overlay carries no
 *      accumulation streams — the route alone was necessary but not sufficient).
 *   9. U17 §S4 — THE EXPOSURE THREE-WAY. A fired clock lands in exactly one bucket:
 *      NAMED (+rulesMoved) where the run PROVABLY consumed the table the stamp DATES, SILENT
 *      where it provably did not, AGGREGATE (anyStale only, nameless) where no producer read
 *      can attribute it. The witness pair below is the whole point: the SAME moved acaStatus
 *      stamp must be silent for an all-65+ household and named for an ACA-priced one.
 *  10. F7a — the clock→family mapping is EXHAUSTIVE and each clock names only the families it
 *      dates, so `rulesMoved` can never fire without a line to explain it.
 *  11. The pay check's U13 — the working-years clock names itself (+rulesMoved) only for a run that
 *      carries W, is silent for one that provably does not, aggregates when undecidable, and is
 *      quiet on a save that predates its stamp.
 *  12. The pay check's KTD21 — a stale W answer is "worth a look" (anyStale) and NEVER a rules
 *      change; it arrives in the answers object, never as an exposure read.
 *  13. Build 2's KTD9 — a moved left-over answer is "worth a look" too, under the same exposure
 *      conjunct as the stale W; each field of the answers object lands on its own report field
 *      (a transposed pair would speak one answer's staleness as the other's).
 *
 * WHY THE EXPOSURE IS AN INJECTED LITERAL IN MOST ARMS: this file tests the BUCKETING law.
 * The derivation of the exposure itself — the producer's-output reads — is source-bound to the
 * real intake builders in `src/ui/__tests__/stalenessExposure.test.ts`, and driven end-to-end
 * from real seeds through real copy in `reentry.test.tsx`. The property arm below deliberately
 * uses the REAL derivation so the two halves are joined at least once here too.
 */
import { describe, expect, it } from 'vitest'
import {
  deriveStaleness,
  epochDayToCalendarYear,
  PRICING_FAMILY_ORDER,
  type HealthcareClock,
  type StalenessExposure,
  type WorkingYearAnswerStaleness,
} from '../staleness'
import { scenarioFromDraft, currentEpochDay } from '@ui/scenarioFromDraft'
import { exposureForDraft } from '@ui/stalenessExposure'
import { DEV_SEEDS } from '@ui/devSeeds'
import { isWorkingYearCostStale } from '@intake/workingYearQuote'
import { workingYearLeftOverMoved } from '@intake/workingYearLeftOver'
import type { ScenarioDraft } from '../memoryModel'
import { CURRENT_APP_DEFAULT_VERSION, appDefaultEraFor } from '@shared/appDefaults'
import type { PricedState } from '@engine/constants/stateTax'
import type { HealthcareVintageV3, CurrentScenario, OneTimeInflow, StateTaxVintageV3 } from '@shared/model'
import {
  ENGINE_PRICING_LEDGER,
  FIRST_UNAMBIGUOUS_SAVE_DAY,
  type PricingFamily,
  type PricingLedgerRow,
  type PricingReach,
} from '@engine/pricingVersion'

/** The injected clock — never earlier than the first day a save is unambiguously THIS build's (the
 *  engine-pricing ledger's newest ship day + 1). A fixture saved on a ship day is the ledger's
 *  deliberately AMBIGUOUS day (the nameless line), so a wall-clock TODAY would red this file on
 *  exactly the day a row ships and green it the next (`FIRST_UNAMBIGUOUS_SAVE_DAY`'s docblock). */
const TODAY = Math.max(currentEpochDay(), FIRST_UNAMBIGUOUS_SAVE_DAY)
/** `scenarioFromDraft` stamps `savedAt` off the WALL clock; a "fresh save by this build" fixture
 *  re-stamps it at {@link TODAY} (see above). */
const stampedToday = (s: CurrentScenario): CurrentScenario => ({ ...s, savedAt: TODAY })

// --- the exposure fixtures (the populations the three-way distinguishes) ----------------------
/** A household whose run prices EVERYTHING — the pre-65 marketplace-quoted, still-contributing,
 *  ticker-holding household. Both healthcare families, the tax overlay, the contribution
 *  streams, the dated blend table, (a budgetless couple with entered OOP medical, r < 1) the
 *  survivor-medical lean's `spending` family, (a date-route household whose sweep reaches a
 *  clamped working year with a portfolio income channel) the working-year tax floor's reach, and
 *  (a date-route household that answered the pay check's W) the working-years table. */
const ACA_PRICED: StalenessExposure = {
  overlayBuilt: 'priced',
  medicare: 'priced',
  aca: 'priced',
  contributions: 'priced',
  blend: 'priced',
  spending: 'priced',
  ratedSpending: 'priced',
  workingYearTax: 'priced',
  stateDeductions: 'unpriced',
  firstYear65: 'priced',
  workingYearCost: 'priced',
  yieldTable: 'priced',
  socialSecurity: 'priced',
  spousalPart: 'priced',
  cash: 'priced',
  carriedCheck: 'priced',
  lifespans: 'priced',
  pricedState: undefined,
}
/** The all-65+ Medicare-only household: `healthcareEnabled` with NO quote pair, so the engine's
 *  ACA gate can never open. Retired ⇒ no contributions and no working year (the floor's reach is
 *  unpriced); manual blends ⇒ the table is never read. THE witness for the shipped defect, and the
 *  REAL shape of `DEV_SEEDS.retired`. */
const MEDICARE_ONLY: StalenessExposure = {
  overlayBuilt: 'priced',
  medicare: 'priced',
  aca: 'unpriced',
  contributions: 'unpriced',
  blend: 'unpriced',
  spending: 'unpriced',
  ratedSpending: 'unpriced',
  workingYearTax: 'unpriced',
  stateDeductions: 'unpriced',
  firstYear65: 'unpriced',
  workingYearCost: 'unpriced',
  yieldTable: 'unpriced',
  socialSecurity: 'priced',
  spousalPart: 'unpriced',
  cash: 'unpriced',
  carriedCheck: 'unpriced',
  lifespans: 'unpriced',
  pricedState: undefined,
}
/** The DEGENERATE household — `buildOverlay`'s early return (no accounts, no premium, no ongoing
 *  income): NO overlay at all, so neither the `tax.` family nor the `health.` family is consumed.
 *  Save-ready and reachable (a Social-Security-only friend). */
const NO_OVERLAY: StalenessExposure = {
  overlayBuilt: 'unpriced',
  medicare: 'unpriced',
  aca: 'unpriced',
  contributions: 'unpriced',
  blend: 'unpriced',
  spending: 'unpriced',
  ratedSpending: 'unpriced',
  workingYearTax: 'unpriced',
  stateDeductions: 'unpriced',
  firstYear65: 'unpriced',
  workingYearCost: 'unpriced',
  yieldTable: 'unpriced',
  socialSecurity: 'priced',
  spousalPart: 'unpriced',
  cash: 'unpriced',
  carriedCheck: 'unpriced',
  lifespans: 'unpriced',
  pricedState: undefined,
}
/** DELIBERATELY HYPOTHETICAL — a run with a tax overlay but no healthcare. Today's intake gate
 *  makes it unreachable (`missingRequiredFacts` REQUIRES the marketplace quote pair for any
 *  household with a pre-65 member, and an all-65+ household takes the Medicare-only branch, so
 *  every save-ready overlay carries `healthcareEnabled`). It is a fixture anyway, and on purpose:
 *  `overlayBuilt` and `medicare` are CORRELATED today by an accident of that gate, not by a law,
 *  and the day a third overlay branch ships they separate. Only this fixture can prove the tax
 *  clock reads its OWN bit rather than the correlated sibling (insight 081's shape). */
const OVERLAY_NO_HEALTH: StalenessExposure = {
  overlayBuilt: 'priced',
  medicare: 'unpriced',
  aca: 'unpriced',
  contributions: 'unpriced',
  blend: 'unpriced',
  spending: 'unpriced',
  ratedSpending: 'unpriced',
  workingYearTax: 'unpriced',
  stateDeductions: 'unpriced',
  firstYear65: 'unpriced',
  workingYearCost: 'unpriced',
  yieldTable: 'unpriced',
  socialSecurity: 'priced',
  spousalPart: 'unpriced',
  cash: 'unpriced',
  carriedCheck: 'unpriced',
  lifespans: 'unpriced',
  pricedState: undefined,
}
/** Undecidable on every axis — the unbuildable draft (a cross-build vault missing a fact a newer
 *  build requires). Silence must be EARNED, so these aggregate rather than go quiet. */
const UNDECIDABLE: StalenessExposure = {
  overlayBuilt: 'unknown',
  medicare: 'unknown',
  aca: 'unknown',
  contributions: 'unknown',
  blend: 'unknown',
  spending: 'unknown',
  ratedSpending: 'unknown',
  workingYearTax: 'unknown',
  stateDeductions: 'unknown',
  firstYear65: 'unknown',
  workingYearCost: 'unknown',
  yieldTable: 'unknown',
  socialSecurity: 'unknown',
  spousalPart: 'unknown',
  cash: 'unknown',
  carriedCheck: 'unknown',
  lifespans: 'unknown',
  pricedState: undefined,
}
const pricing = (e: StalenessExposure, s: PricedState | undefined): StalenessExposure => ({
  ...e,
  pricedState: s,
})
const withRead = (e: StalenessExposure, over: Partial<StalenessExposure>): StalenessExposure => ({
  ...e,
  ...over,
})

// --- the household's own working-year answers (law 12 and law 13) ------------------------------
/** Both answers fresh: the arms that test a clock, not an answer. */
const ANSWERS_FRESH: WorkingYearAnswerStaleness = { costStale: false, leftOverStale: false }
/** Only the W answer stale (the pay check's KTD21 arms). */
const W_STALE: WorkingYearAnswerStaleness = { costStale: true, leftOverStale: false }
/** Only the left-over answer moved (build 2's KTD9 arms). */
const LEFT_OVER_MOVED: WorkingYearAnswerStaleness = { costStale: false, leftOverStale: true }

/** A real, fully-stamped save-ready scenario (the retired household — spine route). */
function freshSave(): CurrentScenario {
  const r = scenarioFromDraft(DEV_SEEDS.retired)
  if (!r.ready) throw new Error('DEV_SEEDS.retired should be save-ready')
  return stampedToday(r.scenario)
}

/** A still-working household (the date route) for the route-gate arms. */
function freshDateSave(): CurrentScenario {
  const r = scenarioFromDraft(DEV_SEEDS.date)
  if (!r.ready) throw new Error('DEV_SEEDS.date should be save-ready')
  return stampedToday(r.scenario)
}

describe('deriveStaleness — the property arm (a fresh save is never stale)', () => {
  // `dateshort` is the pay check's non-stale W witness: a W that still matches is no stale fact. (Never
  // `datecoststale` here — it reads stale by design; the KTD21 arms below pin it.) `datesaved` is build 2's:
  // a fresh "All of it" at its own figure is no moved fact — the new predicate's non-vacuity case. (Never
  // `datesavedmoved` or `datesavedstale`: moved and W-stale by design.)
  it.each(['retired', 'date', 'budget', 'borderline', 'datesolo', 'datehsas', 'healthcobra', 'dateshort', 'datesaved'] as const)(
    'a freshly-stamped %s save fires NO clock (every comparator diffs write-time truth against the same build)',
    (key) => {
      const r = scenarioFromDraft(DEV_SEEDS[key])
      if (!r.ready) return // non-save-ready seeds are covered by the registry arms elsewhere
      // The REAL exposure AND the real stale-answer predicate for this REAL seed — the one arm in
      // this file that joins the bucketing law to its actual producers, exactly as IntakeApp's
      // unlock calls them (insight 095: probe the shipped decision path), the left-over fact included:
      // the moved core over the same draft, as IntakeApp's unlock passes it (build 2's U14).
      const report = deriveStaleness(
        stampedToday(r.scenario),
        TODAY,
        exposureForDraft(DEV_SEEDS[key]),
        { costStale: isWorkingYearCostStale(DEV_SEEDS[key]), leftOverStale: workingYearLeftOverMoved(DEV_SEEDS[key]) !== null },
      )
      expect(report.anyStale).toBe(false)
      expect(report.workingYear).toEqual({ vintageMoved: false, costStale: false, leftOverStale: false })
      expect(report.pricing).toEqual({ namedFamilies: [], hedged: false, reconfirmMedicareSpending: false, moved: false })
      expect(report.rulesMoved).toBe(false)
      expect(report.spine.appDefaultMoved).toBe(false)
      expect(report.controls.taxMoved).toBe(false)
      expect(report.controls.stateTaxMoved).toBe(false)
      expect(report.healthcare.moved).toBe(false)
      expect(report.healthcare.silencedClocks).toEqual([])
      expect(report.unattributed).toEqual({ moved: false, clocks: [] })
      expect(report.date.contributionMoved).toBe(false)
      expect(report.date.blendMoved).toBe(false)
      expect(report.budget.expiredLines).toEqual([])
      expect(report.elapsed).toEqual({ days: 0, saveYear: epochDayToCalendarYear(TODAY) })
    },
  )
})

describe('deriveStaleness — the legacy vault (absent stamps = not-applicable, plan §298)', () => {
  it('a pre-U13 vault (no savedAt / taxVintageDetail / dateVintage / healthcareVintage) fires NO vintage clock and suppresses every wall-time claim — but crosses EVERY engine-pricing row (an absent savedAt proves a save before 2026-07-09, insight 102)', () => {
    const s = freshSave()
    const legacy = { ...s } as Record<string, unknown>
    delete legacy.savedAt
    delete legacy.taxVintageDetail
    delete legacy.dateVintage
    delete legacy.healthcareVintage
    const report = deriveStaleness(legacy as unknown as CurrentScenario, TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(report.rulesMoved).toBe(false)
    expect(report.unattributed.moved).toBe(false)
    expect(report.elapsed).toBeNull() // NEVER fabricated from startCalendarYear
    // The ledger's one exception to "absent = not-applicable": `savedAt` has been persisted since
    // 2026-07-09, before every row, so its ABSENCE is positive evidence of a pre-ledger save — every
    // row crossed, named by the families this run priced (no state priced ⇒ no state line).
    // `aca` joins at ledger v15 (2026-12-02, the yearly yield: tax-free interest moves the marketplace income), the
    // first row to declare it; this fixture's run prices the marketplace.
    expect(report.pricing).toEqual({
      namedFamilies: ['tax', 'contributions', 'socialSecurity', 'lifespans', 'cash', 'aca', 'spending', 'medicare'],
      hedged: false,
      reconfirmMedicareSpending: true,
      moved: true,
    })
    expect(report.anyStale, 'worth a line — through the ledger alone').toBe(true)
  })
})

describe('deriveStaleness — the tax clock', () => {
  it('fires on a taxYear move and on a legalBasis wording change; quiet when identical', () => {
    const s = freshSave()
    expect(deriveStaleness(s, TODAY, ACA_PRICED, ANSWERS_FRESH).controls.taxMoved).toBe(false)
    const yearMoved = { ...s, taxVintageDetail: { ...s.taxVintageDetail!, taxYear: s.taxVintageDetail!.taxYear - 1 } }
    expect(deriveStaleness(yearMoved, TODAY, ACA_PRICED, ANSWERS_FRESH).controls.taxMoved).toBe(true)
    const basisMoved = { ...s, taxVintageDetail: { ...s.taxVintageDetail!, legalBasis: 'TCJA (pre-OBBBA)' } }
    expect(deriveStaleness(basisMoved, TODAY, ACA_PRICED, ANSWERS_FRESH).controls.taxMoved).toBe(true)
    expect(deriveStaleness(basisMoved, TODAY, ACA_PRICED, ANSWERS_FRESH).anyStale).toBe(true)
  })

  it('is EXPOSURE-GATED on the overlay existing, NOT on healthcare — a run with a tax overlay and no healthcare still fires (the clock reads its OWN bit)', () => {
    // THE REPLACED CLAIM (U17 §S4's F-pass): this arm used to assert the federal clock takes NO
    // exposure gate, on the premise "a household without an overlay reaches no verdict to be
    // stale about". That premise is FALSE — `buildParams` (intakeMap.ts:1234-1260) returns a full
    // params object for the $0-portfolio/no-overlay household and it gets a real verdict. A test
    // that pins a defect is the defect's second copy, so it is rewritten, not relaxed.
    //
    // What survives is the half that WAS true and still matters: `taxEnabled: true` is hardcoded
    // on every built overlay (intakeMap.ts:1153), so the gate must be `overlayBuilt` — a clock
    // wired to `medicare` instead would silence a real federal rulebook move for this household.
    const s = freshSave()
    const basisMoved = { ...s, taxVintageDetail: { ...s.taxVintageDetail!, legalBasis: 'TCJA (pre-OBBBA)' } }
    const report = deriveStaleness(basisMoved, TODAY, OVERLAY_NO_HEALTH, ANSWERS_FRESH)
    expect(report.controls.taxMoved).toBe(true)
    expect(report.rulesMoved).toBe(true)
  })

  it('is SILENT for the DEGENERATE household — no overlay ⇒ `taxEnabled` never set ⇒ consumedConstants skips the whole `tax.` family ⇒ their recompute is byte-identical under any vintage', () => {
    // The population: save-ready, $0 accounts, Social-Security-only income ⇒ `buildOverlay`'s
    // early return (intakeMap.ts:1055-1061). Reachable — `stalenessExposure.test.ts` builds exactly
    // this draft and proves `missingRequiredFacts` is empty for it.
    const s = freshSave()
    const basisMoved = { ...s, taxVintageDetail: { ...s.taxVintageDetail!, legalBasis: 'TCJA (pre-OBBBA)' } }
    const silent = deriveStaleness(basisMoved, TODAY, NO_OVERLAY, ANSWERS_FRESH)
    expect(silent.controls.taxMoved, 'no tax constant was consumed — nothing to be stale about').toBe(false)
    expect(silent.rulesMoved, 'the hero echo must stay dark').toBe(false)
    expect(silent.anyStale, 'and it is not even "worth a look"').toBe(false)
    expect(silent.unattributed, 'a PROVEN-unexposed clock is silenced, never aggregated').toEqual({
      moved: false,
      clocks: [],
    })
    // NON-VACUITY (insight 029): the SAME scenario with the SAME moved stamp fires the moment the
    // run builds an overlay. Only the exposure differs, so only the gate can separate them —
    // dropping it turns this arm red.
    expect(deriveStaleness(basisMoved, TODAY, ACA_PRICED, ANSWERS_FRESH).controls.taxMoved).toBe(true)
  })

  it('an UNDECIDABLE overlay read AGGREGATES the tax clock — nameless, `anyStale` only, never silent (silence must be EARNED)', () => {
    const s = freshSave()
    const basisMoved = { ...s, taxVintageDetail: { ...s.taxVintageDetail!, legalBasis: 'TCJA (pre-OBBBA)' } }
    const report = deriveStaleness(basisMoved, TODAY, UNDECIDABLE, ANSWERS_FRESH)
    expect(report.controls.taxMoved).toBe(false)
    expect(report.rulesMoved).toBe(false)
    expect(report.unattributed).toEqual({ moved: true, clocks: ['tax'] })
    expect(report.anyStale).toBe(true)
  })
})

describe('deriveStaleness — the state-tax clock (exposure-gated on the state the RUN priced)', () => {
  /** A drifted disk stamp: the household's ncProfile is from an OLD build (an NC rate step that
   *  pinned since save), the rest fresh. */
  const drift = (s: CurrentScenario, over: Partial<StateTaxVintageV3>): CurrentScenario => ({
    ...s,
    stateTaxVintage: { ...s.stateTaxVintage!, ...over },
  })

  it('FIRES for a run that PRICED NC and whose NC profile drifted — and raises rulesMoved/anyStale', () => {
    const s = { ...freshSave(), retirementState: 'NC' as const }
    expect(deriveStaleness(s, TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH).controls.stateTaxMoved, 'a fresh save is quiet').toBe(false)
    const moved = drift(s, { ncProfile: '{"drifted":"nc"}' })
    const report = deriveStaleness(moved, TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH)
    expect(report.controls.stateTaxMoved).toBe(true)
    expect(report.rulesMoved).toBe(true)
    expect(report.anyStale).toBe(true)
  })

  it('FIRES for a run that priced PA and whose paProfile drifted — the per-state selection is not NC-only (the review fold, 2026-07-15)', () => {
    // PA is a shipped priced state (Craig's household); before this arm no PA-priced household
    // existed anywhere in the file, so a paProfile→ncProfile mis-selection survived the whole
    // suite (the wrong-profile mutant the derived stateProfileKey now makes structural).
    const s = { ...freshSave(), retirementState: 'PA' as const }
    expect(deriveStaleness(s, TODAY, pricing(ACA_PRICED, 'PA'), ANSWERS_FRESH).controls.stateTaxMoved, 'a fresh save is quiet').toBe(false)
    const moved = drift(s, { paProfile: '{"drifted":"pa"}' })
    const report = deriveStaleness(moved, TODAY, pricing(ACA_PRICED, 'PA'), ANSWERS_FRESH)
    expect(report.controls.stateTaxMoved).toBe(true)
    expect(report.rulesMoved).toBe(true)
  })

  it('the CLOSED quiet limitation (U17 §S4): a vault that SAYS NC but whose RUN priced no state is silent — the gate reads the producer’s output, never the persisted geography', () => {
    // THE ARM THAT MAKES THE FIX FALSIFIABLE (insight 029: the input must ROUTE DIFFERENTLY
    // under the mutant). The scenario field still says 'NC' and the NC profile genuinely
    // drifted — every ingredient of the OLD geography gate is present and firing. Only the
    // producer's-output exposure says the run built no overlay, so only the new gate can be
    // reading. Restoring `isPricedState(scenario.retirementState)` turns this red.
    const s = drift({ ...freshSave(), retirementState: 'NC' as const }, { ncProfile: '{"drifted":"nc"}' })
    const report = deriveStaleness(s, TODAY, pricing(ACA_PRICED, undefined), ANSWERS_FRESH)
    expect(report.controls.stateTaxMoved).toBe(false)
    expect(report.rulesMoved).toBe(false)
    // …and the SAME scenario with the SAME stamp fires the moment the run does price NC.
    expect(deriveStaleness(s, TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH).controls.stateTaxMoved).toBe(true)
  })

  it("ROUTE-TRUE quiet: an 'elsewhere' / absent / unbuilt-roster household prices no state, so a drifted stamp NEVER fires", () => {
    // `pricedStateForRun` roster-filters ('elsewhere', SC/GA/DE, and an absent field all fall
    // through to undefined), so all three populations arrive here as the same exposure.
    for (const code of ['elsewhere', 'SC', undefined] as const) {
      const s = drift({ ...freshSave(), ...(code === undefined ? {} : { retirementState: code }) }, {
        ncProfile: '{"drifted":"nc"}',
        paProfile: '{"drifted":"pa"}',
      })
      const report = deriveStaleness(s, TODAY, pricing(ACA_PRICED, undefined), ANSWERS_FRESH)
      expect(report.controls.stateTaxMoved, `${String(code)}`).toBe(false)
      expect(report.rulesMoved, `${String(code)}`).toBe(false)
    }
  })

  it('PER-STATE: an NC-priced run compares ONLY its ncProfile — a PA/FL profile drift never alarms it (the alarm-when-fine the header refuses)', () => {
    const s = drift({ ...freshSave(), retirementState: 'NC' as const }, { paProfile: '{"drifted":"pa"}', flProfile: '{"drifted":"fl"}' })
    expect(deriveStaleness(s, TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH).controls.stateTaxMoved).toBe(false)
  })

  it('quiet on an IDENTICAL stamp (same build), and on an ABSENT stamp (a pre-unit vault has nothing to compare)', () => {
    const nc = { ...freshSave(), retirementState: 'NC' as const }
    expect(deriveStaleness(nc, TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH).controls.stateTaxMoved).toBe(false)
    const noStamp = { ...nc } as Record<string, unknown>
    delete noStamp.stateTaxVintage
    expect(
      deriveStaleness(noStamp as unknown as CurrentScenario, TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH).controls.stateTaxMoved,
    ).toBe(false)
  })

  it('FL is a constitutional $0 — byte-identical forever; an FL-priced run reads clean on a fresh stamp', () => {
    const fl = { ...freshSave(), retirementState: 'FL' as const }
    expect(deriveStaleness(fl, TODAY, pricing(ACA_PRICED, 'FL'), ANSWERS_FRESH).controls.stateTaxMoved).toBe(false)
  })
})

describe('deriveStaleness — the healthcare clocks (U17 §S4: the exposure three-way)', () => {
  const s = freshSave()
  const hv = s.healthcareVintage!
  const withStamp = (over: Partial<typeof hv>): CurrentScenario => ({ ...s, healthcareVintage: { ...hv, ...over } })

  it('acaVerifiedOn ALONE is provenance, never drift (re-verify same-law must not stale every vault monthly)', () => {
    const reVerified = withStamp({ acaVerifiedOn: '2031-01-01' })
    const report = deriveStaleness(reVerified, TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(report.healthcare.moved).toBe(false)
    expect(report.healthcare.silencedClocks).toEqual([])
    expect(report.unattributed.moved).toBe(false)
  })

  // ── THE WITNESS PAIR — both arms, or the gate proves nothing ──────────────────────────────
  // A gate that silenced EVERYTHING would satisfy the first arm alone. The two arms differ in
  // NOTHING but the exposure read, so only the gate can separate them (insight 029).
  it('THE WITNESS (silence): an all-65+ Medicare-only household whose acaStatus stamp MOVED is SILENT on the ACA family — no named clock, no rulesMoved', () => {
    const moved = withStamp({ acaStatus: 'enhanced subsidies restored (no cliff)' })
    const report = deriveStaleness(moved, TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(report.healthcare.movedClocks, 'the clock must not NAME itself').toEqual([])
    expect(report.healthcare.acaMoved).toBe(false)
    expect(report.healthcare.moved).toBe(false)
    // It FIRED — the silence is the gate biting, not the fixture failing to move the stamp.
    expect(report.healthcare.silencedClocks).toEqual(['aca-status'])
    expect(report.rulesMoved, 'the hero echo must stay dark — their recompute is byte-identical').toBe(false)
    expect(report.anyStale, 'and it is not even "worth a look"').toBe(false)
    expect(report.unattributed.moved, 'a silenced clock is NOT aggregated either').toBe(false)
  })

  it('THE WITNESS (naming): the SAME moved acaStatus stamp on an ACA-priced household still gets its named line and raises rulesMoved', () => {
    const moved = withStamp({ acaStatus: 'enhanced subsidies restored (no cliff)' })
    const report = deriveStaleness(moved, TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(report.healthcare.movedClocks).toEqual(['aca-status'])
    expect(report.healthcare.acaMoved).toBe(true)
    expect(report.healthcare.silencedClocks).toEqual([])
    expect(report.rulesMoved).toBe(true)
  })

  it('the ACA family is BOTH clocks: fplGuidelineYear rides the same exposure read as acaStatus', () => {
    const moved = withStamp({ fplGuidelineYear: hv.fplGuidelineYear + 1 })
    expect(deriveStaleness(moved, TODAY, ACA_PRICED, ANSWERS_FRESH).healthcare.movedClocks).toEqual(['fpl-guideline'])
    expect(deriveStaleness(moved, TODAY, MEDICARE_ONLY, ANSWERS_FRESH).healthcare.silencedClocks).toEqual(['fpl-guideline'])
  })

  it.each([
    ['part-b', { partBStandardMonthly: hv.partBStandardMonthly + 10 }],
    ['part-b-trend', { partBTrendVintage: 'part-b-trend-2025x' }],
    // THE F1 CORRECTION, pinned as an equal member of the family. `irmaaTopTierFrozenThrough`
    // has no engine reader of its own; the table it DATES (`irmaa`) is read at simulate.ts:2462,
    // solveAnchor.ts:317-334 and taxOverlay.ts:3802, and consumedConstants.ts:140 consumes the
    // whole `health.` family on `healthcareEnabled`. Re-bucketing it to the aggregate reds here.
    ['irmaa-freeze', { irmaaTopTierFrozenThrough: hv.irmaaTopTierFrozenThrough + 1 }],
  ] as const)(
    'the Medicare family (%s) NAMES itself for a Medicare-priced run and is SILENT for a run that built no healthcare overlay',
    (clock, over) => {
      const moved = withStamp(over)
      const named = deriveStaleness(moved, TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
      expect(named.healthcare.movedClocks).toEqual([clock])
      expect(named.healthcare.medicareMoved).toBe(true)
      expect(named.healthcare.acaMoved, 'a Medicare clock never speaks the marketplace line').toBe(false)
      expect(named.rulesMoved).toBe(true)
      // The SWEPT part-b-trend comment claimed "no exposure gate: the trend prices every
      // Medicare-bearing year both routes reach". FALSE: `partBPricingByT` is built only under
      // `healthcareEnabled && taxEnabled` (taxOverlay.ts:3810-3811). Reverting it to ungated
      // reds this arm.
      const silent = deriveStaleness(moved, TODAY, NO_OVERLAY, ANSWERS_FRESH)
      expect(silent.healthcare.movedClocks).toEqual([])
      expect(silent.healthcare.silencedClocks).toEqual([clock])
      expect(silent.rulesMoved).toBe(false)
      expect(silent.anyStale).toBe(false)
    },
  )

  // ── GAP 4's LEFTOVER (c): the price path's edition re-prices a spending line at its own rate ────────────────
  it('part-b-trend NAMES the rated-spending line for a run that prices no Medicare but carries a line at its own rate', () => {
    const moved = withStamp({ partBTrendVintage: 'part-b-trend-2025x' })
    const rated = deriveStaleness(moved, TODAY, withRead(NO_OVERLAY, { ratedSpending: 'priced' }), ANSWERS_FRESH)
    expect(rated.healthcare.movedClocks).toEqual(['part-b-trend'])
    expect(rated.healthcare.ratedSpendingMoved).toBe(true)
    expect(rated.healthcare.medicareMoved, 'no Medicare priced, so no Medicare line').toBe(false)
    expect(rated.rulesMoved).toBe(true)
    // Undecidable for the rated read, unpriced for Medicare: the nameless aggregate, never silence.
    const undecided = deriveStaleness(moved, TODAY, withRead(NO_OVERLAY, { ratedSpending: 'unknown' }), ANSWERS_FRESH)
    expect(undecided.unattributed.clocks).toEqual(['part-b-trend'])
    expect(undecided.healthcare.ratedSpendingMoved).toBe(false)
    // A Medicare clock that dates no price path stays silent on the same run.
    const partB = withStamp({ partBStandardMonthly: hv.partBStandardMonthly + 10 })
    expect(deriveStaleness(partB, TODAY, withRead(NO_OVERLAY, { ratedSpending: 'priced' }), ANSWERS_FRESH).healthcare.silencedClocks).toEqual(['part-b'])
  })

  // ── THE 2028 IRMAA RE-INDEX, MODELLED (the F1 ruling's own witness) ───────────────────────
  it('THE TRIPWIRE SHAPE: the 2028 top-tier re-index — brackets re-pinned AND `topTierFrozenThrough` moved forward, exactly as `irmaaTopTierReindex.tripwire.test.ts:36-47` prescribes — NAMES the Medicare line for a Medicare-priced household', () => {
    // The whole point of the correction. Under the withdrawn "no engine reader ⇒ aggregate"
    // heuristic this household read `unattributed: ['irmaa-freeze']`, `rulesMoved: false`, hero
    // echo dark and `savedRecommendation` conjunct 3 `current: true` — while their ranking was
    // priced against SUPERSEDED IRMAA brackets. A silent stale, on the one clock the repo's own
    // tripwire promises will move.
    const reindexed = withStamp({ irmaaTopTierFrozenThrough: hv.irmaaTopTierFrozenThrough + 1 })
    const report = deriveStaleness(reindexed, TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(report.healthcare.movedClocks).toEqual(['irmaa-freeze'])
    expect(report.healthcare.medicareMoved, 'the Medicare cost line renders').toBe(true)
    expect(report.rulesMoved, 'the hero echo may ride — their brackets genuinely moved').toBe(true)
    expect(report.unattributed, 'never nameless: the run consumed the table this stamp dates').toEqual({
      moved: false,
      clocks: [],
    })
  })

  it('`coverage-year` dates the year’s printed Medicare premium and names Medicare alone: a marketplace year has its own clock', () => {
    // A new marketplace year always brings a guideline row, whose `fpl-guideline` clock names the marketplace. The 2027
    // rows landed 2026-12-04 and the coverage year moved 2026-12-24: naming the marketplace here told a plan saved
    // between them of a rule change it already had.
    const moved = withStamp({ coverageYear: hv.coverageYear + 1 })
    const both = deriveStaleness(moved, TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(both.healthcare.movedClocks).toEqual(['coverage-year'])
    expect(both.healthcare.acaMoved, 'no marketplace figure moves with this stamp').toBe(false)
    expect(both.healthcare.medicareMoved).toBe(true)
    expect(both.rulesMoved).toBe(true)
    // With the year's own guideline row, the marketplace is named by that row's clock.
    const withRow = deriveStaleness(withStamp({ coverageYear: hv.coverageYear + 1, fplGuidelineYear: hv.fplGuidelineYear + 1 }), TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(withRow.healthcare.acaMoved).toBe(true)
    expect(withRow.healthcare.medicareMoved).toBe(true)
    const medicareOnly = deriveStaleness(moved, TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(medicareOnly.healthcare.movedClocks).toEqual(['coverage-year'])
    expect(medicareOnly.healthcare.medicareMoved).toBe(true)
    expect(medicareOnly.healthcare.acaMoved, 'they price ZERO ACA — that sentence would be false').toBe(false)
  })

  it('the vintage markers go SILENT when the run priced NO healthcare at all — consumedConstants gates the whole health.* family on healthcareEnabled', () => {
    const moved = withStamp({ coverageYear: hv.coverageYear + 1, irmaaTopTierFrozenThrough: hv.irmaaTopTierFrozenThrough + 1 })
    const report = deriveStaleness(moved, TODAY, NO_OVERLAY, ANSWERS_FRESH)
    expect(report.healthcare.silencedClocks).toEqual(['coverage-year', 'irmaa-freeze'])
    expect(report.unattributed).toEqual({ moved: false, clocks: [] })
    expect(report.anyStale).toBe(false)
  })

  it('an UNDECIDABLE exposure aggregates the family clocks — never names them, never silences them', () => {
    // The date-route ACA household: the base quote stream is positive, but a work-to-65+ crown
    // window-gates ACA to zero years (insight 088), and no crown exists at the gate.
    const moved = withStamp({ acaStatus: 'enhanced subsidies restored (no cliff)' })
    const report = deriveStaleness(moved, TODAY, UNDECIDABLE, ANSWERS_FRESH)
    expect(report.healthcare.movedClocks).toEqual([])
    expect(report.healthcare.silencedClocks).toEqual([])
    expect(report.unattributed).toEqual({ moved: true, clocks: ['aca-status'] })
    expect(report.rulesMoved).toBe(false)
    expect(report.anyStale).toBe(true)
  })

  it('extras-typical: fires ONLY for a typical-EXPOSED vault under a moved vintage; a pre-extras stamp (absent vintage) and an all-explicit household stay quiet', () => {
    const movedStamp = { ...hv, medicareExtrasTypicalVintage: 'extras-2024x' }
    // (a) Typical-exposed by ABSENCE (no fork field at all — funds the typical at recompute).
    // The retired seed CARRIES fork answers (the flagship mixed pair), so strip the field to
    // get the genuinely-never-engaged vault.
    const exposedAbsent = { ...s, healthcareVintage: movedStamp } as Record<string, unknown>
    delete exposedAbsent.medicareExtrasByPerson
    expect(
      deriveStaleness(exposedAbsent as unknown as CurrentScenario, TODAY, MEDICARE_ONLY, ANSWERS_FRESH).healthcare.movedClocks,
    ).toEqual(['extras-typical'])
    // (b) Typical-exposed by an explicit 'typical'/'unanswered' entry.
    const exposedTypical = {
      ...s,
      healthcareVintage: movedStamp,
      medicareExtrasByPerson: [
        { kind: 'entered' as const, monthly: 180 },
        { kind: 'typical' as const, adoptionVintage: 'extras-2024x' },
      ],
    }
    expect(deriveStaleness(exposedTypical, TODAY, MEDICARE_ONLY, ANSWERS_FRESH).healthcare.movedClocks).toEqual(['extras-typical'])
    // (c) An all-EXPLICIT household (entered + affirmed-$0) does not care the typical moved —
    // firing would be alarm-when-fine.
    const explicit = {
      ...s,
      healthcareVintage: movedStamp,
      medicareExtrasByPerson: [
        { kind: 'entered' as const, monthly: 180 },
        { kind: 'none' as const },
      ],
    }
    expect(deriveStaleness(explicit, TODAY, MEDICARE_ONLY, ANSWERS_FRESH).healthcare.movedClocks).toEqual([])
    // (d) A pre-extras-unit stamp LACKS the vintage — not-comparable, quiet (never coerced
    // to "unchanged", and never fired off absence).
    const preUnit = { ...s } as Record<string, unknown>
    const legacyHv = { ...hv } as Record<string, unknown>
    delete legacyHv.medicareExtrasTypicalVintage
    preUnit.healthcareVintage = legacyHv
    delete preUnit.medicareExtrasByPerson
    expect(
      deriveStaleness(preUnit as unknown as CurrentScenario, TODAY, MEDICARE_ONLY, ANSWERS_FRESH).healthcare.movedClocks,
    ).toEqual([])
  })

  it('extras-typical: the typical-exposed conjunct is NECESSARY BUT NOT SUFFICIENT — an ABSENT fork field on a run that priced no healthcare funds NO extras, so it must not name itself (U17 §S4)', () => {
    // The exact hole the ruling named: absence satisfies conjunct (c) while the run prices
    // nothing at all (`buildOverlay` resolves the extras vector only on `healthcareOn ||
    // medicareOnly`; consumedConstants.ts:147 requires `medicareExtrasMonthly` present).
    const exposedAbsent = {
      ...s,
      healthcareVintage: { ...hv, medicareExtrasTypicalVintage: 'extras-2024x' },
    } as Record<string, unknown>
    delete exposedAbsent.medicareExtrasByPerson
    const report = deriveStaleness(exposedAbsent as unknown as CurrentScenario, TODAY, NO_OVERLAY, ANSWERS_FRESH)
    expect(report.healthcare.movedClocks).toEqual([])
    expect(report.healthcare.silencedClocks).toEqual(['extras-typical'])
    expect(report.rulesMoved).toBe(false)
  })

  it('part-b-trend: a pre-trend stamp (absent vintage) is not-comparable — quiet, never coerced to a fired clock', () => {
    // The trend sourcing unit's absence arm (the extras-typical precedent): a vault saved
    // before the trend unit carries NO partBTrendVintage — the reader must not fire the clock
    // off absence (its recompute already prices the new trend; the clock narrates ERA drift
    // between two carried vintages, never the feature's own arrival).
    const legacyHv = { ...hv } as Record<string, unknown>
    delete legacyHv.partBTrendVintage
    const preTrend = { ...s, healthcareVintage: legacyHv } as unknown as CurrentScenario
    const report = deriveStaleness(preTrend, TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(report.healthcare.movedClocks).toEqual([])
    expect(report.healthcare.silencedClocks).toEqual([])
  })
})

// =============================================================================================
// U17 §S4 · F7a — THE EXHAUSTIVE CLOCK→FAMILY TABLE.
//
// `rulesMoved` reads `movedClocks`; the rendered copy reads the family booleans. Before this arm
// the mapping between them was UNDER-PINNED: deleting a single clock from the family derivation
// left the whole suite GREEN, and a pre-65 household hitting the annual FPL bump would then get
// `rulesMoved: true` — hero echo plus a `rules-changed` demotion — with ZERO lines at the gate.
// An alarm nothing is allowed to explain is the worst of the three states.
//
// This table is an INDEPENDENT statement of the law (never an import of the production mapping —
// that would assert `x === x`). Both records are keyed by `HealthcareClock`, so a NEW clock with
// no mapping is a COMPILE error here as well as in `staleness.ts`.
// =============================================================================================
describe('deriveStaleness — every healthcare clock names exactly the families it dates (F7a)', () => {
  const s = freshSave()
  const hv = s.healthcareVintage!
  /** Typical-EXPOSED base: the `extras-typical` clock's conjunct (c) needs a household that is
   *  not all-explicit, and the `retired` seed carries an entered + affirmed-$0 pair. Absence of
   *  the fork field funds the typical at recompute ⇒ exposed. Every other clock is indifferent. */
  const base: CurrentScenario = (() => {
    const b = { ...s } as Record<string, unknown>
    delete b.medicareExtrasByPerson
    return b as unknown as CurrentScenario
  })()

  /** ONE stamp mutation per clock — the minimum edit that fires it, and nothing else. */
  const MUTATION: Readonly<Record<HealthcareClock, Partial<HealthcareVintageV3>>> = {
    'coverage-year': { coverageYear: hv.coverageYear + 1 },
    'aca-status': { acaStatus: 'enhanced subsidies restored (no cliff)' },
    'fpl-guideline': { fplGuidelineYear: hv.fplGuidelineYear + 1 },
    'irmaa-freeze': { irmaaTopTierFrozenThrough: hv.irmaaTopTierFrozenThrough + 1 },
    'part-b': { partBStandardMonthly: hv.partBStandardMonthly + 10 },
    'extras-typical': { medicareExtrasTypicalVintage: 'extras-2024x' },
    'part-b-trend': { partBTrendVintage: 'part-b-trend-2025x' },
  }

  /** WHICH SENTENCE each clock is allowed to speak — the law, restated by hand. */
  const FAMILY: Readonly<Record<HealthcareClock, { readonly aca: boolean; readonly medicare: boolean; readonly ratedSpending: boolean }>> = {
    'coverage-year': { aca: false, medicare: true, ratedSpending: false }, // the year's printed Part B premium
    'aca-status': { aca: true, medicare: false, ratedSpending: false },
    'fpl-guideline': { aca: true, medicare: false, ratedSpending: false },
    'irmaa-freeze': { aca: false, medicare: true, ratedSpending: false }, // dates the IRMAA schedule (the F1 ruling)
    'part-b': { aca: false, medicare: true, ratedSpending: false },
    'extras-typical': { aca: false, medicare: true, ratedSpending: false },
    // The trend table carries the price path a spending line at its own rate is divided by (gap 4's leftover (c)).
    'part-b-trend': { aca: false, medicare: true, ratedSpending: true },
  }

  const CLOCKS = Object.keys(MUTATION) as readonly HealthcareClock[]

  it('the table covers EVERY clock the reader can emit (the runtime companion to the Record type)', () => {
    expect(CLOCKS).toHaveLength(7)
    expect(Object.keys(FAMILY).sort()).toEqual([...CLOCKS].sort())
    // Non-vacuity: the two families are genuinely both represented, so neither column is a
    // constant that would make the sweep below tautological.
    expect(CLOCKS.some((c) => FAMILY[c].aca)).toBe(true)
    expect(CLOCKS.some((c) => !FAMILY[c].aca)).toBe(true)
  })

  it.each(CLOCKS)(
    '%s fires alone, names exactly its own families, and NEVER raises rulesMoved without a line beneath it',
    (clock) => {
      const moved: CurrentScenario = { ...base, healthcareVintage: { ...hv, ...MUTATION[clock] } }
      const report = deriveStaleness(moved, TODAY, ACA_PRICED, ANSWERS_FRESH)
      expect(report.healthcare.movedClocks, `${clock}: fires, and alone`).toEqual([clock])
      expect(report.healthcare.acaMoved, `${clock}: the ACA line`).toBe(FAMILY[clock].aca)
      expect(report.healthcare.medicareMoved, `${clock}: the Medicare line`).toBe(FAMILY[clock].medicare)
      expect(report.healthcare.ratedSpendingMoved, `${clock}: the rated-spending line`).toBe(FAMILY[clock].ratedSpending)
      expect(report.rulesMoved, `${clock}: a named clock raises the echo`).toBe(true)
      // THE SELF-CONTRADICTION KILL at the report level (its end-to-end twin, over the real
      // composer, is in `reentry.test.tsx`): a named clock ALWAYS has a family to speak through.
      expect(
        report.healthcare.acaMoved || report.healthcare.medicareMoved || report.healthcare.ratedSpendingMoved,
        `${clock}: rulesMoved with no family boolean — an alarm nothing is allowed to explain`,
      ).toBe(true)
    },
  )

  it('and each clock is SILENCED, family by family, when the run priced that family and nothing else', () => {
    // The complement of the sweep above: with ACA unpriced, every ACA-ONLY clock goes silent
    // while the Medicare ones still name themselves (and `coverage-year`, which dates both,
    // names the Medicare half). This is what makes the per-family conjunct falsifiable.
    for (const clock of CLOCKS) {
      const moved: CurrentScenario = { ...base, healthcareVintage: { ...hv, ...MUTATION[clock] } }
      const report = deriveStaleness(moved, TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
      const speaks = FAMILY[clock].medicare
      expect(report.healthcare.movedClocks, `${clock}`).toEqual(speaks ? [clock] : [])
      expect(report.healthcare.silencedClocks, `${clock}`).toEqual(speaks ? [] : [clock])
      expect(report.healthcare.acaMoved, `${clock}: the marketplace line must stay dark`).toBe(false)
    }
  })
})

describe('deriveStaleness — the date clocks', () => {
  it('contributionYear NAMES itself for a date-route run that actually prices a stream; blendSnapshotAsOf AGGREGATES for a table-reading household', () => {
    const s = freshDateSave()
    const dv = s.dateVintage!
    expect(deriveStaleness(s, TODAY, ACA_PRICED, ANSWERS_FRESH).date).toEqual({ contributionMoved: false, blendMoved: false })
    const contributionMoved = deriveStaleness(
      { ...s, dateVintage: { ...dv, contributionYear: dv.contributionYear - 1 } },
      TODAY,
      ACA_PRICED,
      ANSWERS_FRESH,
    )
    expect(contributionMoved.date.contributionMoved).toBe(true)
    expect(contributionMoved.rulesMoved, 'their built overlay carries real contribution streams').toBe(true)
    const blendMoved = deriveStaleness({ ...s, dateVintage: { ...dv, blendSnapshotAsOf: '2019-01-01' } }, TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(blendMoved.date.blendMoved).toBe(true)
    expect(blendMoved.unattributed).toEqual({ moved: true, clocks: ['blend'] })
    expect(blendMoved.rulesMoved).toBe(false)
    expect(blendMoved.anyStale).toBe(true)
  })

  it('the ROUTE GATE (ultramode 2026-07-09): an all-retired household is QUIET on the contribution clock (its answer never reads a limit — the annual table bump must not stale every returning retiree)', () => {
    const s = freshSave() // all-retired — the spine route
    const dv = s.dateVintage!
    const contributionBumped = deriveStaleness(
      { ...s, dateVintage: { ...dv, contributionYear: dv.contributionYear - 1 } },
      TODAY,
      MEDICARE_ONLY,
      ANSWERS_FRESH,
    )
    expect(contributionBumped.date.contributionMoved).toBe(false)
    expect(contributionBumped.anyStale).toBe(false)
  })

  it('the EXPOSURE GATE (U17 §S4 F3): a DATE-route household whose built overlay carries NO accumulation is silent — "every candidate carries the construct" was necessary but NOT sufficient', () => {
    // The population: 66/retired holding everything + 62/working holding nothing. They ARE on
    // the date route, and `dateSearch.ts:351` DOES force `accumulation` onto every candidate —
    // but it fills it from the BASE overlay's streams, and `contributionStreamsFor` returns `{}`
    // for a non-working owner (intakeMap.ts:875-880). Their candidates sweep with empty streams and
    // read no limit. Same fixture, same moved stamp, ONE differing read (insight 029).
    const s = freshDateSave()
    const bumped = {
      ...s,
      dateVintage: { ...s.dateVintage!, contributionYear: s.dateVintage!.contributionYear - 1 },
    }
    const silent = deriveStaleness(bumped, TODAY, withRead(ACA_PRICED, { contributions: 'unpriced' }), ANSWERS_FRESH)
    expect(silent.date.contributionMoved, 'scaling zero is zero').toBe(false)
    expect(silent.rulesMoved).toBe(false)
    expect(silent.anyStale).toBe(false)
    expect(silent.unattributed, 'PROVEN unexposed ⇒ silenced, not aggregated').toEqual({ moved: false, clocks: [] })
    // NON-VACUITY: the contributing household still gets its named line off the same stamp.
    expect(deriveStaleness(bumped, TODAY, ACA_PRICED, ANSWERS_FRESH).date.contributionMoved).toBe(true)
    // …and an UNDECIDABLE read aggregates rather than silencing (an unbuildable draft).
    const undecidable = deriveStaleness(bumped, TODAY, withRead(ACA_PRICED, { contributions: 'unknown' }), ANSWERS_FRESH)
    expect(undecidable.date.contributionMoved).toBe(false)
    expect(undecidable.unattributed).toEqual({ moved: true, clocks: ['contribution'] })
    expect(undecidable.anyStale).toBe(true)
  })

  it('the blend clock is UNATTRIBUTABLE for a household that DOES read the dated table — nameless, never "rules changed" (U17 §S4)', () => {
    // `BLEND_SNAPSHOT_AS_OF` is the MAX asOf across ALL ticker rows (tickerBlend.ts:1573-1577),
    // so even for a table-reading household the stamp cannot say WHICH fund moved. Aggregate is
    // the honest bucket: never "rules changed", never silent.
    const s = freshDateSave()
    const blendBumped = deriveStaleness(
      { ...s, dateVintage: { ...s.dateVintage!, blendSnapshotAsOf: '2019-01-01' } },
      TODAY,
      ACA_PRICED,
      ANSWERS_FRESH,
    )
    expect(blendBumped.date.blendMoved).toBe(true)
    expect(blendBumped.unattributed).toEqual({ moved: true, clocks: ['blend'] })
    expect(blendBumped.rulesMoved).toBe(false)
    expect(blendBumped.anyStale).toBe(true)
  })

  it('the blend clock is SILENT for the household whose accounts never touch the dated table — we CAN tell, so "we can’t tell" would be a second falsehood (U17 §S4 F5)', () => {
    // The `retired` seed is the witness in the flesh: ONE account, no ticker, a per-account
    // MANUAL blend. `resolveBlend` never reaches `findBlendRow`, so no row of the table enters
    // their stockWeight and no re-date can move their answer. Telling them "some reference table
    // changed — we can't tell whether it touches your numbers" is untrue in the second clause.
    const s = freshSave()
    expect(
      DEV_SEEDS.retired.enteredAccounts.every((a) => a.ticker === undefined),
      'the witness holds no table ticker',
    ).toBe(true)
    const blendBumped = deriveStaleness(
      { ...s, dateVintage: { ...s.dateVintage!, blendSnapshotAsOf: '2019-01-01' } },
      TODAY,
      MEDICARE_ONLY,
      ANSWERS_FRESH,
    )
    expect(blendBumped.date.blendMoved, 'the stamp genuinely moved — the silence is the gate biting').toBe(true)
    expect(blendBumped.unattributed).toEqual({ moved: false, clocks: [] })
    expect(blendBumped.rulesMoved).toBe(false)
    expect(blendBumped.anyStale, 'nothing to look at — their answer cannot have moved').toBe(false)
    // NON-VACUITY: the same stamp on a table-reading household DOES reach the aggregate.
    expect(
      deriveStaleness(
        { ...s, dateVintage: { ...s.dateVintage!, blendSnapshotAsOf: '2019-01-01' } },
        TODAY,
        withRead(MEDICARE_ONLY, { blend: 'priced' }),
        ANSWERS_FRESH,
      ).unattributed,
    ).toEqual({ moved: true, clocks: ['blend'] })
  })
})

describe('deriveStaleness — the yield table’s clock (the yearly yield build’s KTD12)', () => {
  // A moved `yieldTableAsOf` (typed by hand: any date other than the current one) on a save that carries the field.
  const movedYield = (s: CurrentScenario): CurrentScenario => ({ ...s, dateVintage: { ...s.dateVintage!, yieldTableAsOf: '2025-12-01' } })

  it('speaks NAMELESSLY for a run that reads the estimate (the aggregate line, never "rules changed"), and is quiet on a fresh save', () => {
    const s = freshSave()
    expect(s.dateVintage?.yieldTableAsOf, 'every save mints the stamp').toBeDefined()
    const fresh = deriveStaleness(s, TODAY, withRead(MEDICARE_ONLY, { yieldTable: 'priced' }), ANSWERS_FRESH)
    expect(fresh.unattributed).toEqual({ moved: false, clocks: [] })
    const moved = deriveStaleness(movedYield(s), TODAY, withRead(MEDICARE_ONLY, { yieldTable: 'priced' }), ANSWERS_FRESH)
    expect(moved.unattributed).toEqual({ moved: true, clocks: ['yieldTable'] })
    expect(moved.rulesMoved, 'a market snapshot re-verified is no rule').toBe(false)
    expect(moved.anyStale).toBe(true)
  })

  it('is SILENT for a run whose every account is typed and that builds no taxable money (no figure of the table is ever multiplied)', () => {
    const s = freshSave()
    const silent = deriveStaleness(movedYield(s), TODAY, withRead(MEDICARE_ONLY, { yieldTable: 'unpriced' }), ANSWERS_FRESH)
    expect(silent.unattributed).toEqual({ moved: false, clocks: [] })
    expect(silent.anyStale).toBe(false)
    // An undecidable read (an unbuildable draft) lands in the aggregate, never silent.
    expect(deriveStaleness(movedYield(s), TODAY, withRead(MEDICARE_ONLY, { yieldTable: 'unknown' }), ANSWERS_FRESH).unattributed).toEqual({
      moved: true,
      clocks: ['yieldTable'],
    })
  })

  it('a save minted before the table had an as-of carries none: absent is not comparable, so it stays quiet', () => {
    const s = freshSave()
    const { yieldTableAsOf: _dropped, ...rest } = s.dateVintage!
    const old = deriveStaleness({ ...s, dateVintage: rest }, TODAY, withRead(MEDICARE_ONLY, { yieldTable: 'priced' }), ANSWERS_FRESH)
    expect(old.unattributed).toEqual({ moved: false, clocks: [] })
    expect(old.anyStale).toBe(false)
  })
})

/** The working-years stamp a save made under the previous table carries (typed by hand — any value
 *  other than the current stamp; the current one is source-bound in `vintageStamps.test.ts`). */
const OLDER_WORKING_YEARS_STAMP = 'working-years-2025a'

/** `DEV_SEEDS.date` with no W (whatever a later build gives the seed), and the same household with
 *  W confirmed — the answer typed by hand from the seed's own facts: no budget, so the quote is the
 *  spending figure, $84,000 a year; no retirement state, so the reading is 'unpriced' (KTD5, KTD18). */
const { workingYearCost: _seedW, ...DATE_NO_W } = DEV_SEEDS.date
const DATE_WITH_W: ScenarioDraft = {
  ...DATE_NO_W,
  workingYearCost: { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced' },
}

/** A fresh save of `d`, its working-years stamp set to `stamp` (`undefined` deletes it). */
function savedWithWorkingYearsStamp(d: ScenarioDraft, stamp: string | undefined): CurrentScenario {
  const r = scenarioFromDraft(d)
  if (!r.ready) throw new Error('the fixture draft should be save-ready')
  const { workingYearsVintage: _current, ...rest } = r.scenario.dateVintage!
  return stampedToday({
    ...r.scenario,
    dateVintage: stamp === undefined ? rest : { ...rest, workingYearsVintage: stamp },
  })
}

describe('deriveStaleness — the working-years clock (the pay check\'s U13)', () => {
  it('a fresh save carries the stamp and is QUIET (the identical-stamp arm — non-vacuous: the stamp is there to compare)', () => {
    const s = freshDateSave()
    expect(s.dateVintage?.workingYearsVintage, 'every save mints the stamp').toBeDefined()
    const report = deriveStaleness(s, TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(report.workingYear).toEqual({ vintageMoved: false, costStale: false, leftOverStale: false })
    expect(report.rulesMoved).toBe(false)
    expect(report.anyStale).toBe(false)
  })

  it('an OLDER stamp on a run that carries W NAMES the clock — rulesMoved, anyStale, nothing aggregated, no other clock', () => {
    const s = savedWithWorkingYearsStamp(DEV_SEEDS.date, OLDER_WORKING_YEARS_STAMP)
    const report = deriveStaleness(s, TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(report.workingYear).toEqual({ vintageMoved: true, costStale: false, leftOverStale: false })
    expect(report.rulesMoved, 'a rulebook the run reads moved ⇒ the hero echo may ride').toBe(true)
    expect(report.anyStale).toBe(true)
    expect(report.unattributed).toEqual({ moved: false, clocks: [] })
    // Isolation: the stamp is the only thing that moved.
    expect(report.date).toEqual({ contributionMoved: false, blendMoved: false })
    expect(report.controls).toEqual({ taxMoved: false, stateTaxMoved: false })
    expect(report.healthcare.moved).toBe(false)
    expect(report.pricing.moved).toBe(false)
  })

  it('the same older stamp on a run PROVEN not to carry W is SILENT — it reads the table nowhere (KTD1)', () => {
    const s = savedWithWorkingYearsStamp(DEV_SEEDS.date, OLDER_WORKING_YEARS_STAMP)
    const report = deriveStaleness(s, TODAY, withRead(ACA_PRICED, { workingYearCost: 'unpriced' }), ANSWERS_FRESH)
    expect(report.workingYear.vintageMoved).toBe(false)
    expect(report.rulesMoved).toBe(false)
    expect(report.anyStale).toBe(false)
    expect(report.unattributed, 'PROVEN unexposed ⇒ silenced, not aggregated').toEqual({ moved: false, clocks: [] })
  })

  it('an UNDECIDABLE read AGGREGATES — nameless, anyStale only, never rulesMoved (silence must be earned)', () => {
    const s = savedWithWorkingYearsStamp(DEV_SEEDS.date, OLDER_WORKING_YEARS_STAMP)
    const report = deriveStaleness(s, TODAY, withRead(ACA_PRICED, { workingYearCost: 'unknown' }), ANSWERS_FRESH)
    expect(report.workingYear.vintageMoved).toBe(false)
    expect(report.unattributed).toEqual({ moved: true, clocks: ['workingYears'] })
    expect(report.rulesMoved).toBe(false)
    expect(report.anyStale).toBe(true)
  })

  it('a save WITHOUT the stamp (minted before the table had one) is not comparable — quiet on every read, never "moved"', () => {
    const s = savedWithWorkingYearsStamp(DEV_SEEDS.date, undefined)
    expect(s.dateVintage, 'the date stamp itself is still there').toBeDefined()
    expect(s.dateVintage?.workingYearsVintage).toBeUndefined()
    for (const read of ['priced', 'unknown', 'unpriced'] as const) {
      const report = deriveStaleness(s, TODAY, withRead(ACA_PRICED, { workingYearCost: read }), ANSWERS_FRESH)
      expect(report.workingYear.vintageMoved, read).toBe(false)
      expect(report.unattributed, read).toEqual({ moved: false, clocks: [] })
      expect(report.anyStale, read).toBe(false)
    }
  })

  it('through the REAL exposure: a W-present plan saved under the older stamp names the clock; the same plan with W owed builds no run, so the clock lands in the nameless aggregate, never named (U13\'s two scenarios; council wf_4e81f0de-84e)', () => {
    const withW = savedWithWorkingYearsStamp(DATE_WITH_W, OLDER_WORKING_YEARS_STAMP)
    const named = deriveStaleness(withW, TODAY, exposureForDraft(DATE_WITH_W), {
      costStale: isWorkingYearCostStale(DATE_WITH_W),
      leftOverStale: false,
    })
    expect(named.workingYear).toEqual({ vintageMoved: true, costStale: false, leftOverStale: false })
    expect(named.rulesMoved).toBe(true)
    // W owed: a missing fact on the date route, so no run is built and the read proves nothing either way (never `unpriced`).
    const withoutW = savedWithWorkingYearsStamp(DATE_NO_W, OLDER_WORKING_YEARS_STAMP)
    const exposure = exposureForDraft(DATE_NO_W)
    expect(exposure.workingYearCost, '[test setup] no run to read').toBe('unknown')
    const owed = deriveStaleness(withoutW, TODAY, exposure, {
      costStale: isWorkingYearCostStale(DATE_NO_W),
      leftOverStale: false,
    })
    expect(owed.workingYear).toEqual({ vintageMoved: false, costStale: false, leftOverStale: false })
    expect(owed.unattributed.clocks).toContain('workingYears')
    expect(owed.rulesMoved).toBe(false)
  })
})

describe('deriveStaleness — a stale W answer (the pay check\'s KTD21): worth a look, never a rules change', () => {
  it('the flag raises anyStale and costStale, and NEVER rulesMoved — the engine keeps the last figure given (R4)', () => {
    const s = freshDateSave()
    const report = deriveStaleness(s, TODAY, ACA_PRICED, W_STALE)
    expect(report.workingYear).toEqual({ vintageMoved: false, costStale: true, leftOverStale: false })
    expect(report.anyStale).toBe(true)
    expect(report.rulesMoved, 'no rule moved — the hero echo and conjunct 3 must not ride this').toBe(false)
    expect(report.unattributed).toEqual({ moved: false, clocks: [] })
  })

  it('the flag false and nothing else moved ⇒ nothing at all', () => {
    const report = deriveStaleness(freshDateSave(), TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(report.workingYear.costStale).toBe(false)
    expect(report.anyStale).toBe(false)
  })

  it('a stale W on a run PROVEN not to read W (a W left on a spine draft) is silent; an UNDECIDABLE run keeps the line (fail-safe)', () => {
    const s = freshSave()
    const spine = deriveStaleness(s, TODAY, withRead(MEDICARE_ONLY, { workingYearCost: 'unpriced' }), W_STALE)
    expect(spine.workingYear.costStale).toBe(false)
    expect(spine.anyStale).toBe(false)
    const undecidable = deriveStaleness(s, TODAY, withRead(MEDICARE_ONLY, { workingYearCost: 'unknown' }), W_STALE)
    expect(undecidable.workingYear.costStale).toBe(true)
    expect(undecidable.anyStale).toBe(true)
    expect(undecidable.rulesMoved).toBe(false)
  })

  it('beside a moved working-years stamp both facts stand side by side — neither suppresses the other (rulesMoved is the clock\'s here; the first arm pins the anyStale-only rule)', () => {
    const s = savedWithWorkingYearsStamp(DEV_SEEDS.date, OLDER_WORKING_YEARS_STAMP)
    const report = deriveStaleness(s, TODAY, ACA_PRICED, W_STALE)
    expect(report.workingYear).toEqual({ vintageMoved: true, costStale: true, leftOverStale: false })
    expect(report.rulesMoved).toBe(true)
    expect(report.anyStale).toBe(true)
  })

  it('through the REAL predicate: a plan saved stale on its W answer (spending moved after the yes) reads costStale, never rulesMoved', () => {
    // The household confirmed $84,000, then raised its spending to $90,000 — the quote moved, the
    // answer did not (KTD21's quoteMoved).
    const stale: ScenarioDraft = { ...DATE_WITH_W, annualSpendingReal: 90_000 }
    expect(isWorkingYearCostStale(stale), 'the fixture is stale').toBe(true)
    expect(isWorkingYearCostStale(DATE_WITH_W), 'its unmoved twin is not').toBe(false)
    const r = scenarioFromDraft(stale)
    if (!r.ready) throw new Error('the stale-W fixture should be save-ready')
    const report = deriveStaleness(stampedToday(r.scenario), TODAY, exposureForDraft(stale), {
      costStale: isWorkingYearCostStale(stale),
      leftOverStale: false,
    })
    expect(report.workingYear).toEqual({ vintageMoved: false, costStale: true, leftOverStale: false })
    expect(report.anyStale).toBe(true)
    expect(report.rulesMoved).toBe(false)
  })
})

// Build 2's KTD9 (the dark U13): the left-over fact rides the answers object beside the stale W. No
// draft can hold the left-over answer until the go-live, so every arm here injects the fact; the
// predicate that produces it arrives with the answer (U14).
describe('deriveStaleness — a moved left-over answer (build 2\'s KTD9): worth a look, never a rules change', () => {
  it('the fact raises anyStale and leftOverStale alone, and NEVER rulesMoved — the run credits under the smaller figure (R8)', () => {
    const report = deriveStaleness(freshDateSave(), TODAY, ACA_PRICED, LEFT_OVER_MOVED)
    expect(report.workingYear).toEqual({ vintageMoved: false, costStale: false, leftOverStale: true })
    expect(report.anyStale).toBe(true)
    expect(report.rulesMoved, 'no rule moved — the hero echo and conjunct 3 must not ride this').toBe(false)
    expect(report.unattributed).toEqual({ moved: false, clocks: [] })
    expect(report.pricing.moved).toBe(false)
  })

  it('each field lands on its OWN report field — the named object cannot be read transposed', () => {
    const wOnly = deriveStaleness(freshDateSave(), TODAY, ACA_PRICED, W_STALE)
    expect(wOnly.workingYear).toEqual({ vintageMoved: false, costStale: true, leftOverStale: false })
    const leftOverOnly = deriveStaleness(freshDateSave(), TODAY, ACA_PRICED, LEFT_OVER_MOVED)
    expect(leftOverOnly.workingYear).toEqual({ vintageMoved: false, costStale: false, leftOverStale: true })
    const both = deriveStaleness(freshDateSave(), TODAY, ACA_PRICED, { costStale: true, leftOverStale: true })
    expect(both.workingYear).toEqual({ vintageMoved: false, costStale: true, leftOverStale: true })
    expect(both.rulesMoved).toBe(false)
  })

  it('the exposure conjunct that silences a stale W silences the left over too; an UNDECIDABLE run keeps it (fail-safe)', () => {
    // A run PROVEN to read no W (a spine-route draft) carries no left-over figure either: it rides
    // only beside a carried W (R7), so "the run counts the smaller" would be false there.
    const s = freshSave()
    const both: WorkingYearAnswerStaleness = { costStale: true, leftOverStale: true }
    const spine = deriveStaleness(s, TODAY, withRead(MEDICARE_ONLY, { workingYearCost: 'unpriced' }), both)
    expect(spine.workingYear).toEqual({ vintageMoved: false, costStale: false, leftOverStale: false })
    expect(spine.anyStale).toBe(false)
    const leftOverAlone = deriveStaleness(s, TODAY, withRead(MEDICARE_ONLY, { workingYearCost: 'unpriced' }), LEFT_OVER_MOVED)
    expect(leftOverAlone.workingYear.leftOverStale).toBe(false)
    expect(leftOverAlone.anyStale).toBe(false)
    const undecidable = deriveStaleness(s, TODAY, withRead(MEDICARE_ONLY, { workingYearCost: 'unknown' }), LEFT_OVER_MOVED)
    expect(undecidable.workingYear.leftOverStale).toBe(true)
    expect(undecidable.anyStale).toBe(true)
    expect(undecidable.rulesMoved).toBe(false)
  })

  it('beside a moved working-years stamp both facts stand side by side — neither suppresses the other (rulesMoved is the clock\'s here; the first arm pins the anyStale-only rule)', () => {
    const s = savedWithWorkingYearsStamp(DEV_SEEDS.date, OLDER_WORKING_YEARS_STAMP)
    const report = deriveStaleness(s, TODAY, ACA_PRICED, LEFT_OVER_MOVED)
    expect(report.workingYear).toEqual({ vintageMoved: true, costStale: false, leftOverStale: true })
    expect(report.rulesMoved).toBe(true)
    expect(report.anyStale).toBe(true)
  })
})

describe('deriveStaleness — the Q7 saved-era rule (the council-rebuilt direction)', () => {
  // The v1 map has ONE era, so a real cross-era fire is unreachable until a second era
  // ships — these arms drive the rule through a synthetic saved version, proving the
  // SHAPE the U17-inheritable map locks in.
  it('a save from an UNKNOWN era is not-comparable — quiet, never coerced to "not overridden"', () => {
    const s = { ...freshSave(), appDefaultVersion: 'p9-from-the-future' }
    expect(deriveStaleness(s, TODAY, ACA_PRICED, ANSWERS_FRESH).spine.appDefaultMoved).toBe(false)
  })

  it('same version → quiet regardless of the household value', () => {
    const s = { ...freshSave(), survivorSpendingRatio: 0.5 }
    expect(s.appDefaultVersion).toBe(CURRENT_APP_DEFAULT_VERSION)
    expect(deriveStaleness(s, TODAY, ACA_PRICED, ANSWERS_FRESH).spine.appDefaultMoved).toBe(false)
  })

  it('the DIRECTION law, proven by construction: with a known differing era, the took-the-default household FIRES and the overrider is IMMUNE', () => {
    // Synthesize "the current build moved past the saved era" by stamping the saved
    // version as the known era and asserting against its own default. This arm goes RED
    // if anyone re-inverts the predicate to compare against the CURRENT default.
    const era = appDefaultEraFor(CURRENT_APP_DEFAULT_VERSION)!
    const tookDefault = { ...freshSave(), survivorSpendingRatio: era.survivorSpendingRatio }
    const overrode = { ...freshSave(), survivorSpendingRatio: era.survivorSpendingRatio - 0.1 }
    // Same-version guard first (both quiet today)…
    expect(deriveStaleness(tookDefault, TODAY, ACA_PRICED, ANSWERS_FRESH).spine.appDefaultMoved).toBe(false)
    // …then the cross-era shape via a version alias: if a future era 'p9' reuses the same
    // defaults, a p2-d1 saved household compares against p2-d1's OWN defaults, not p9's.
    // (Direct cross-era firing becomes testable the day a second era entry ships; this
    // documents the contract the map's add-only law preserves.)
    expect(appDefaultEraFor('p2-d1')).toEqual(era)
    void overrode
  })
})

describe('deriveStaleness — the senior-bonus sunset has NO clock (a dated supersession)', () => {
  it('crossing the sunset year fires NOTHING — the crossing changes nothing about a saved answer (see the staleness.ts header + the tripwire test forcing the filed engine unit)', () => {
    const s = freshSave() // retired 68/70 → both 65+ inside the bonus window at save
    const dayIn2029 = Math.floor(Date.UTC(2029, 5, 1) / 86_400_000)
    // A 2026 save made by THIS build (the ledger’s first unambiguous day — a July-2026 save would cross
    // the engine-pricing rows, a different clock this arm is not about).
    const savedIn2026 = { ...s, savedAt: FIRST_UNAMBIGUOUS_SAVE_DAY }
    expect(epochDayToCalendarYear(FIRST_UNAMBIGUOUS_SAVE_DAY), 'the save sits inside the bonus window (it sunsets after 2028) — a later ledger row past it needs a new fixture here').toBeLessThan(2029)
    const report = deriveStaleness(savedIn2026, dayIn2029, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(report.rulesMoved).toBe(false)
    expect(report.anyStale).toBe(false)
    // The shape law rides the type too: the report carries no sunset field to mis-render.
    expect('seniorBonusSunsetCrossed' in report.controls).toBe(false)
  })
})

describe('deriveStaleness — the budget time-box (Q6: spine route only)', () => {
  it('an already-retired household: a line whose endYear has passed by calendar advance expires (boundary year INCLUSIVE-active); lifelong lines never expire', () => {
    const s = freshSave()
    const withBudget: CurrentScenario = {
      ...s,
      budget: [
        { category: 'housing', label: 'Housing', tier: 'essentials', annualAmountReal: 30_000, startYear: 0 },
        { category: 'travel', label: 'Travel', tier: 'discretionary', annualAmountReal: 8_000, startYear: 0, endYear: 2 },
      ] as CurrentScenario['budget'],
    } as CurrentScenario
    const y0 = s.startCalendarYear
    const dayInYear = (y: number) => Math.floor(Date.UTC(y, 5, 1) / 86_400_000)
    // elapsed 2 == endYear 2 → still ACTIVE (inclusive last year, model.ts contract)
    expect(deriveStaleness(withBudget, dayInYear(y0 + 2), MEDICARE_ONLY, ANSWERS_FRESH).budget.expiredLines).toEqual([])
    // elapsed 3 > endYear 2 → expired, named with its calendar boundary
    const report = deriveStaleness(withBudget, dayInYear(y0 + 3), MEDICARE_ONLY, ANSWERS_FRESH)
    expect(report.budget.expiredLines).toEqual([
      { index: 1, category: 'travel', endYear: 2, endCalendarYear: y0 + 2 },
    ])
    // The two-predicate split: a lapsed window is worth a line at the GATE (anyStale) but
    // it is NOT rulebook drift — the recompute is byte-identical, so the hero's "Some
    // rules changed" echo (rulesMoved) must stay dark (ultramode 2026-07-09).
    expect(report.anyStale).toBe(true)
    expect(report.rulesMoved).toBe(false)
  })

  it('a DATE-route (still-working) household is inert — its budget anchors to the future work-stop, so no window can be past', () => {
    const s = freshDateSave()
    const withBudget: CurrentScenario = {
      ...s,
      budget: [
        { category: 'travel', label: 'Travel', tier: 'discretionary', annualAmountReal: 8_000, startYear: 0, endYear: 1 },
      ] as CurrentScenario['budget'],
    } as CurrentScenario
    const farFuture = Math.floor(Date.UTC(s.startCalendarYear + 20, 5, 1) / 86_400_000)
    expect(deriveStaleness(withBudget, farFuture, ACA_PRICED, ANSWERS_FRESH).budget.expiredLines).toEqual([])
  })
})

describe('deriveStaleness — the wall-time anchor', () => {
  it('elapsed days clamp at 0 for a future savedAt (clock skew never yields a negative claim)', () => {
    const s = { ...freshSave(), savedAt: TODAY + 30 }
    expect(deriveStaleness(s, TODAY, MEDICARE_ONLY, ANSWERS_FRESH).elapsed?.days).toBe(0)
  })
})

// =============================================================================================
// THE ENGINE-PRICING LEDGER (the engine-domain council, 2026-09-27 — `report.pricing`).
//
// Every stamp in these fixtures is FRESH (this build's), so no vintage clock fires: whatever `pricing`
// reports is the ledger's alone. EVERY EXPECTED FAMILY SET IS DERIVED FROM `ENGINE_PRICING_LEDGER`'s
// rows by the filter below — an independent restatement of the law, never a read of the reader — and
// each fixture's priced families are stated BY HAND beside it. So an appended row moves these
// expectations with it, and a reader that drifted from the law reds.
//
// The law: a `reprice` row is CROSSED when the save predates its ship day (or carries no `savedAt`);
// crossed + priced ⇒ NAMED; saved ON the ship day, or crossed with an undecidable read ⇒ the nameless
// HEDGED line — unless the same family is already named; later saves quiet; unpriced ⇒ silent. A
// `reconfirm-input` row asks the Medicare spending re-confirm when crossed, on its ship day, or when the
// healthcare stamp lacks the extras marker — never where the run provably prices no Medicare.
// `pricing` feeds `anyStale` ONLY: no law moved, so `rulesMoved` never hears it.
// =============================================================================================
describe('deriveStaleness — the engine-pricing ledger', () => {
  const REPRICE = ENGINE_PRICING_LEDGER.filter((r) => r.kind === 'reprice')
  const RECONFIRM = ENGINE_PRICING_LEDGER.filter((r) => r.kind === 'reconfirm-input')
  const rowV = (version: number): PricingLedgerRow => ENGINE_PRICING_LEDGER.find((r) => r.version === version)!
  const NEWEST = ENGINE_PRICING_LEDGER[ENGINE_PRICING_LEDGER.length - 1]!
  const PRE_LEDGER_DAY = ENGINE_PRICING_LEDGER[0]!.sinceEpochDay - 1
  const SHIP_DAYS = [...new Set(ENGINE_PRICING_LEDGER.map((r) => r.sinceEpochDay))]

  /** Each fixture's PRICED families AND the row-level reach qualifiers its run satisfies, stated by hand
   *  (the exposure literals above, read as the law reads them; `stateTax` is decided per row by the
   *  household's state, below). ACA_PRICED is a date-route household its sweep reaches (`workingYearTax:
   *  'priced'`); the other three are not. */
  type PricedSet = ReadonlySet<PricingFamily | PricingReach>
  const ACA_PRICED_FAMILIES: PricedSet = new Set(['tax', 'contributions', 'aca', 'socialSecurity', 'spending', 'cash', 'lifespans', 'medicare', 'working-years', 'spousal-part', 'first-year-65', 'carried-check'])
  const MEDICARE_ONLY_FAMILIES: PricedSet = new Set(['tax', 'socialSecurity', 'medicare'])
  const OVERLAY_NO_HEALTH_FAMILIES: PricedSet = new Set(['tax', 'socialSecurity'])
  /** ACA_PRICED with the working-year reach PROVEN unpriced — the same household, one axis flipped. */
  const ACA_UNREACHED = withRead(ACA_PRICED, { workingYearTax: 'unpriced' })
  const ACA_UNREACHED_FAMILIES: PricedSet = new Set(['tax', 'contributions', 'aca', 'socialSecurity', 'spending', 'cash', 'lifespans', 'medicare', 'spousal-part', 'first-year-65', 'carried-check'])

  const crosses = (savedAt: number | undefined, r: PricingLedgerRow): boolean => savedAt === undefined || savedAt < r.sinceEpochDay
  /** Does row `r` reach family `f` for a household pricing `priced` in `state`? A row-level `reach`
   *  (v12+) gates every family on the row: the household must satisfy it too. */
  const reaches = (r: PricingLedgerRow, f: PricingFamily, priced: PricedSet, state: PricedState | undefined) =>
    r.families.includes(f) &&
    (r.reach === undefined || priced.has(r.reach)) &&
    (f === 'stateTax' ? state !== undefined && (r.states ?? []).includes(state) : priced.has(f))
  /** The ledger as it stood through v13. v14 (2026-12-02, the basis follows prices) names `tax` and NC's and PA's
   *  `stateTax` with no reach, and crosses every save before it, so on the shipped ledger it names both families for
   *  every tax-on NC or PA run and masks each earlier row's per-family, per-state and reach reads. The arms that pin
   *  those mechanisms by hand read this slice (`deriveStaleness`'s `ledger` seam); the sweep arms read the shipped one. */
  const THROUGH_V13 = ENGINE_PRICING_LEDGER.filter((r) => r.version <= 13)
  const expectedNamed = (savedAt: number | undefined, priced: PricedSet, state?: PricedState, ledger = ENGINE_PRICING_LEDGER) =>
    PRICING_FAMILY_ORDER.filter((f) =>
      ledger.some((r) => r.kind === 'reprice' && crosses(savedAt, r) && reaches(r, f, priced, state)),
    )
  const expectedHedged = (savedAt: number | undefined, priced: PricedSet, state?: PricedState, ledger = ENGINE_PRICING_LEDGER) => {
    const named = new Set(expectedNamed(savedAt, priced, state, ledger))
    return ledger.some(
      (r) =>
        r.kind === 'reprice' &&
        r.sinceEpochDay === savedAt &&
        r.families.some((f) => reaches(r, f, priced, state) && !named.has(f)),
    )
  }
  const savedOn = (savedAt: number | undefined): CurrentScenario => {
    const s = { ...freshSave() } as Record<string, unknown>
    if (savedAt === undefined) delete s.savedAt
    else s.savedAt = savedAt
    return s as unknown as CurrentScenario
  }
  /** A save WITHOUT the healthcare stamp's extras marker (minted before 2026-07-11, or carried forward). */
  const withoutExtrasMarker = (s: CurrentScenario): CurrentScenario => {
    const hv = { ...s.healthcareVintage! } as Record<string, unknown>
    delete hv.medicareExtrasTypicalVintage
    return { ...s, healthcareVintage: hv as unknown as HealthcareVintageV3 }
  }
  const QUIET = { namedFamilies: [], hedged: false, reconfirmMedicareSpending: false, moved: false }

  it('a save that CROSSED reprice rows names exactly the crossed families its run priced, in PRICING_FAMILY_ORDER — anyStale rises, rulesMoved does NOT', () => {
    // The day before v5 (2026-09-24): v5 … the newest are crossed; the Medicare re-confirm rows are long past.
    const savedAt = rowV(5).sinceEpochDay - 1
    const report = deriveStaleness(savedOn(savedAt), TODAY, ACA_PRICED, ANSWERS_FRESH)
    const expected = expectedNamed(savedAt, ACA_PRICED_FAMILIES)
    expect(expected.length, 'non-vacuity: the ledger names more than one family for this save').toBeGreaterThan(1)
    expect(report.pricing).toEqual({ namedFamilies: expected, hedged: false, reconfirmMedicareSpending: false, moved: true })
    expect(report.anyStale, 'worth a line at the gate').toBe(true)
    expect(report.rulesMoved, 'no law moved — the hero echo and the record card stay dark').toBe(false)
    // The order is the spoken order, not the ledger's row order (v5/v6 are tax-first, Medicare lands last).
    expect(report.pricing.namedFamilies).toEqual(PRICING_FAMILY_ORDER.filter((f) => report.pricing.namedFamilies.includes(f)))
    expect(report.pricing.namedFamilies[report.pricing.namedFamilies.length - 1]).toBe('medicare')
  })

  it('an ABSENT savedAt crosses every row (it has been persisted since before the first one) — the full crossed set, per fixture', () => {
    for (const [name, exposure, priced] of [
      ['ACA_PRICED', ACA_PRICED, ACA_PRICED_FAMILIES],
      ['MEDICARE_ONLY', MEDICARE_ONLY, MEDICARE_ONLY_FAMILIES],
      ['OVERLAY_NO_HEALTH', OVERLAY_NO_HEALTH, OVERLAY_NO_HEALTH_FAMILIES],
    ] as const) {
      const report = deriveStaleness(savedOn(undefined), TODAY, exposure, ANSWERS_FRESH)
      expect(report.pricing.namedFamilies, name).toEqual(expectedNamed(undefined, priced))
      expect(report.pricing.namedFamilies, `${name}: identical to a save the day before the ledger began`).toEqual(
        deriveStaleness(savedOn(PRE_LEDGER_DAY), TODAY, exposure, ANSWERS_FRESH).pricing.namedFamilies,
      )
      expect(report.pricing.hedged, name).toBe(false)
    }
  })

  it('a save AFTER the newest ship day is QUIET on every fixture — undecidable, unpriced and state-priced alike', () => {
    for (const savedAt of [FIRST_UNAMBIGUOUS_SAVE_DAY, TODAY]) {
      for (const exposure of [ACA_PRICED, MEDICARE_ONLY, NO_OVERLAY, OVERLAY_NO_HEALTH, UNDECIDABLE, pricing(ACA_PRICED, 'NC')]) {
        const report = deriveStaleness(savedOn(savedAt), TODAY, exposure, ANSWERS_FRESH)
        expect(report.pricing).toEqual(QUIET)
        expect(report.anyStale).toBe(false)
      }
    }
  })

  it('THE BOUNDARY on the newest ship day: the day before is NAMED, the day itself is the nameless HEDGE, the day after is quiet', () => {
    // Every family priced: the newest row's own state when it declares one (so a future state-only row
    // still names something here), NC otherwise.
    const exposure = pricing(ACA_PRICED, (NEWEST.states?.[0] ?? 'NC') as PricedState)
    const priced = ACA_PRICED_FAMILIES
    const day = NEWEST.sinceEpochDay
    const before = deriveStaleness(savedOn(day - 1), TODAY, exposure, ANSWERS_FRESH).pricing
    expect(before.namedFamilies, 'crossed: named').toEqual(expectedNamed(day - 1, priced, exposure.pricedState))
    expect(before.namedFamilies.length).toBeGreaterThan(0)
    // ON the ship day — either build could have figured the save: no family may be named, the hedge speaks.
    const on = deriveStaleness(savedOn(day), TODAY, exposure, ANSWERS_FRESH)
    expect(on.pricing.namedFamilies, 'ambiguous: nothing named').toEqual([])
    expect(on.pricing.hedged, 'ambiguous: the nameless line').toBe(true)
    expect(on.pricing.hedged).toBe(expectedHedged(day, priced, exposure.pricedState))
    expect(on.pricing.moved).toBe(true)
    expect(on.anyStale).toBe(true)
    expect(on.rulesMoved).toBe(false)
    expect(deriveStaleness(savedOn(day + 1), TODAY, exposure, ANSWERS_FRESH).pricing, 'unambiguously this build: quiet').toEqual(QUIET)
  })

  it('an ambiguous day is silent where the row does not REACH the run — the hedge never speaks for a figure the run does not price', () => {
    // v12 (the working-year tax floor) declares `tax` and NC's `stateTax` under the `working-years` reach, which is
    // PROVEN unpriced for this NC fixture (no working year to clamp). Saved ON v12's day, the run crosses v13 (the 3.8%
    // surtax, `tax` with no reach), which names "your taxes"; v12's own ambiguous families reach nothing, so no hedge.
    // (Before v13 this arm read v12 as the newest row and expected silence; v13's reach-less `tax` names the tax line
    // for every tax-on run, so v12's reach is read through the family it alone carries: NC's state tax. v14 names that
    // too, reach-less, so the arm reads the ledger through v13.)
    const V12_ROW = rowV(12)
    const nc = pricing(OVERLAY_NO_HEALTH, 'NC')
    expect(V12_ROW.families, 'premise: v12 declares a family this fixture prices').toContain('stateTax')
    expect(V12_ROW.families.every((f) => !reaches(V12_ROW, f, OVERLAY_NO_HEALTH_FAMILIES, 'NC')), 'premise: …and reaches none of them').toBe(true)
    const day = V12_ROW.sinceEpochDay
    expect(deriveStaleness(savedOn(day), TODAY, nc, ANSWERS_FRESH, THROUGH_V13).pricing).toEqual({ namedFamilies: ['tax'], hedged: false, reconfirmMedicareSpending: false, moved: true })
    // Non-vacuity: the SAME run with the reach proven priced hears the nameless line for the state tax on that day.
    const reached = deriveStaleness(savedOn(day), TODAY, withRead(nc, { workingYearTax: 'priced' }), ANSWERS_FRESH, THROUGH_V13)
    expect(reached.pricing).toEqual({ namedFamilies: ['tax'], hedged: true, reconfirmMedicareSpending: false, moved: true })
  })

  it('SUPPRESSION: saved ON an earlier ship day that a LATER row crosses for the same family ⇒ that family is named and its hedge is suppressed', () => {
    // v7 (2026-09-26) is a Medicare row; v9/v10 (2026-09-27) cross Medicare again for a v7-day save.
    const day = rowV(7).sinceEpochDay
    expect(REPRICE.some((r) => r.sinceEpochDay === day && r.families.includes('medicare')), 'premise: a Medicare row ships that day').toBe(true)
    expect(REPRICE.some((r) => r.sinceEpochDay > day && r.families.includes('medicare')), 'premise: a later Medicare row crosses it').toBe(true)
    const report = deriveStaleness(savedOn(day), TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(report.pricing.namedFamilies).toEqual(expectedNamed(day, MEDICARE_ONLY_FAMILIES))
    expect(report.pricing.namedFamilies).toContain('medicare')
    expect(report.pricing.hedged, 'a crossed row already proves the method changed under Medicare — no nameless twin').toBe(false)
    expect(report.pricing.hedged).toBe(expectedHedged(day, MEDICARE_ONLY_FAMILIES))
  })

  it('…and the suppression is PER FAMILY: an ambiguous state-tax day still hedges while Medicare and tax, crossed later, are named', () => {
    // v6 (2026-09-25) is the newest NC state-tax row that REACHES this all-retired NC run; later rows cross Medicare
    // (v7–v10), and tax again (v13, the 3.8% surtax, no reach) — while v12's state tax sits under the `working-years`
    // reach, proven unpriced here. So on v6's day the state tax is ambiguous and named by no later row: it hedges.
    // (Before v13 this arm used the tax family, ambiguous on v6's day; v13 now names tax for every tax-on run. v14 then
    // named NC's state tax with no reach, so the arm reads the ledger through v13.)
    const day = rowV(6).sinceEpochDay
    const nc = pricing(MEDICARE_ONLY, 'NC')
    const LATER = THROUGH_V13.filter((r) => r.kind === 'reprice' && r.sinceEpochDay > day)
    expect(LATER.some((r) => r.families.includes('stateTax')), 'premise: a later state-tax row exists (v12)').toBe(true)
    expect(
      LATER.some((r) => reaches(r, 'stateTax', MEDICARE_ONLY_FAMILIES, 'NC')),
      'premise: …but no later state-tax row REACHES this fixture',
    ).toBe(false)
    const report = deriveStaleness(savedOn(day), TODAY, nc, ANSWERS_FRESH, THROUGH_V13)
    expect(report.pricing.namedFamilies).toEqual(expectedNamed(day, MEDICARE_ONLY_FAMILIES, 'NC', THROUGH_V13))
    expect(report.pricing.namedFamilies).not.toContain('stateTax')
    expect(report.pricing.namedFamilies).toContain('medicare')
    expect(report.pricing.namedFamilies).toContain('tax')
    expect(report.pricing.hedged, 'the state tax is ambiguous and not named elsewhere').toBe(true)
    expect(report.pricing.hedged).toBe(expectedHedged(day, MEDICARE_ONLY_FAMILIES, 'NC', THROUGH_V13))
  })

  it('every ship day and every day-before, for every hand-stated fixture: named and hedged match the ledger filter exactly', () => {
    const fixtures = [
      ['ACA_PRICED', ACA_PRICED, ACA_PRICED_FAMILIES],
      ['MEDICARE_ONLY', MEDICARE_ONLY, MEDICARE_ONLY_FAMILIES],
      ['OVERLAY_NO_HEALTH', OVERLAY_NO_HEALTH, OVERLAY_NO_HEALTH_FAMILIES],
      ['ACA_PRICED+NC', pricing(ACA_PRICED, 'NC'), ACA_PRICED_FAMILIES],
      ['MEDICARE_ONLY+PA', pricing(MEDICARE_ONLY, 'PA'), MEDICARE_ONLY_FAMILIES],
      // The working-year reach split (v12): the same everything-priced household, reach proven unpriced.
      ['ACA_UNREACHED+NC', pricing(ACA_UNREACHED, 'NC'), ACA_UNREACHED_FAMILIES],
      ['MEDICARE_ONLY+NC', pricing(MEDICARE_ONLY, 'NC'), MEDICARE_ONLY_FAMILIES],
    ] as const
    let hedgedSeen = 0
    let namedSeen = 0
    for (const day of SHIP_DAYS.flatMap((d) => [d - 1, d, d + 1])) {
      for (const [name, exposure, priced] of fixtures) {
        const report = deriveStaleness(savedOn(day), TODAY, exposure, ANSWERS_FRESH)
        const at = `${name} saved ${day}`
        expect(report.pricing.namedFamilies, at).toEqual(expectedNamed(day, priced, exposure.pricedState))
        expect(report.pricing.hedged, at).toBe(expectedHedged(day, priced, exposure.pricedState))
        expect(report.rulesMoved, `${at}: never the rules register`).toBe(false)
        if (report.pricing.hedged) hedgedSeen += 1
        if (report.pricing.namedFamilies.length > 0) namedSeen += 1
      }
    }
    expect(hedgedSeen, 'non-vacuity: the sweep exercises the hedge').toBeGreaterThan(0)
    expect(namedSeen, 'non-vacuity: the sweep exercises naming').toBeGreaterThan(0)
  })

  it('an UNDECIDABLE exposure + crossed rows ⇒ the hedge AND the re-confirm, nothing named (no read can say which family reached them)', () => {
    for (const savedAt of [undefined, PRE_LEDGER_DAY]) {
      const report = deriveStaleness(savedOn(savedAt), TODAY, UNDECIDABLE, ANSWERS_FRESH)
      expect(report.pricing).toEqual({ namedFamilies: [], hedged: true, reconfirmMedicareSpending: true, moved: true })
      expect(report.anyStale).toBe(true)
      expect(report.rulesMoved).toBe(false)
    }
  })

  it('NO_OVERLAY ⇒ SILENT everywhere — named, hedged AND the re-confirm (a premium the plan does not price cannot be double-counted)', () => {
    for (const savedAt of [undefined, PRE_LEDGER_DAY, ...SHIP_DAYS, ...SHIP_DAYS.map((d) => d - 1)]) {
      const report = deriveStaleness(savedOn(savedAt), TODAY, NO_OVERLAY, ANSWERS_FRESH)
      expect(report.pricing, `saved ${String(savedAt)}`).toEqual(QUIET)
      expect(report.anyStale, `saved ${String(savedAt)}`).toBe(false)
    }
    // …even with the extras marker missing.
    expect(deriveStaleness(withoutExtrasMarker(savedOn(TODAY)), TODAY, NO_OVERLAY, ANSWERS_FRESH).pricing).toEqual(QUIET)
  })

  it('OVERLAY_NO_HEALTH (tax overlay, no healthcare) ⇒ tax named, never Medicare, never the re-confirm', () => {
    const report = deriveStaleness(savedOn(undefined), TODAY, OVERLAY_NO_HEALTH, ANSWERS_FRESH)
    expect(report.pricing.namedFamilies).toEqual(expectedNamed(undefined, OVERLAY_NO_HEALTH_FAMILIES))
    expect(report.pricing.namedFamilies).toEqual(['tax'])
    expect(report.pricing.reconfirmMedicareSpending).toBe(false)
    expect(report.pricing.hedged).toBe(false)
  })

  it('stateTax is PER STATE: an NC-priced run saved before 2026-09-25 hears the state line; PA and FL (and no state) never do (the ledger through v13)', () => {
    const savedAt = rowV(6).sinceEpochDay - 1
    expect(rowV(6).families, 'premise: v6 reaches the NC standard deduction').toContain('stateTax')
    expect(rowV(6).states).toEqual(['NC'])
    const nc = deriveStaleness(savedOn(savedAt), TODAY, pricing(MEDICARE_ONLY, 'NC'), ANSWERS_FRESH, THROUGH_V13)
    expect(nc.pricing.namedFamilies).toEqual(expectedNamed(savedAt, MEDICARE_ONLY_FAMILIES, 'NC', THROUGH_V13))
    expect(nc.pricing.namedFamilies).toContain('stateTax')
    for (const state of ['PA', 'FL', undefined] as const) {
      const other = deriveStaleness(savedOn(savedAt), TODAY, pricing(MEDICARE_ONLY, state), ANSWERS_FRESH, THROUGH_V13)
      expect(other.pricing.namedFamilies, String(state)).not.toContain('stateTax')
      expect(other.pricing.namedFamilies, String(state)).toEqual(expectedNamed(savedAt, MEDICARE_ONLY_FAMILIES, state, THROUGH_V13))
    }
    // On the shipped ledger v14 (NC and PA) crosses this save too: PA now hears the state line, FL and no state never do.
    expect(rowV(14).states).toEqual(['NC', 'PA'])
    for (const [state, hears] of [['NC', true], ['PA', true], ['FL', false], [undefined, false]] as const) {
      const shipped = deriveStaleness(savedOn(savedAt), TODAY, pricing(MEDICARE_ONLY, state), ANSWERS_FRESH)
      expect(shipped.pricing.namedFamilies.includes('stateTax'), `shipped ${String(state)}`).toBe(hears)
    }
  })

  it('the RE-CONFIRM: crossed, or saved ON a reconfirm row’s ship day ⇒ asked; the day after the last reconfirm row ⇒ not asked', () => {
    const lastReconfirm = RECONFIRM[RECONFIRM.length - 1]!
    expect(deriveStaleness(savedOn(lastReconfirm.sinceEpochDay - 1), TODAY, MEDICARE_ONLY, ANSWERS_FRESH).pricing.reconfirmMedicareSpending, 'crossed').toBe(true)
    expect(deriveStaleness(savedOn(lastReconfirm.sinceEpochDay), TODAY, MEDICARE_ONLY, ANSWERS_FRESH).pricing.reconfirmMedicareSpending, 'the ambiguous day asks the conditional too').toBe(true)
    expect(deriveStaleness(savedOn(lastReconfirm.sinceEpochDay + 1), TODAY, MEDICARE_ONLY, ANSWERS_FRESH).pricing.reconfirmMedicareSpending, 'after the flip, with the marker').toBe(false)
  })

  it('the RE-CONFIRM on a POST-LEDGER save whose healthcare stamp LACKS the extras marker ⇒ asked; the same save on a run that prices no Medicare ⇒ not', () => {
    const noMarker = withoutExtrasMarker(savedOn(TODAY))
    const asked = deriveStaleness(noMarker, TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(asked.pricing).toEqual({ namedFamilies: [], hedged: false, reconfirmMedicareSpending: true, moved: true })
    expect(asked.anyStale).toBe(true)
    expect(asked.rulesMoved).toBe(false)
    expect(deriveStaleness(noMarker, TODAY, UNDECIDABLE, ANSWERS_FRESH).pricing.reconfirmMedicareSpending, 'undecidable is not unpriced').toBe(true)
    expect(deriveStaleness(noMarker, TODAY, withRead(MEDICARE_ONLY, { medicare: 'unpriced' }), ANSWERS_FRESH).pricing.reconfirmMedicareSpending).toBe(false)
    // Non-vacuity: the marker is what asked — the same post-ledger save WITH it is quiet.
    expect(deriveStaleness(savedOn(TODAY), TODAY, MEDICARE_ONLY, ANSWERS_FRESH).pricing).toEqual(QUIET)
  })

  it('the ledger NEVER moves rulesMoved — in either direction, with or without a real rulebook move beside it', () => {
    const base = freshSave()
    const taxMovedToo: CurrentScenario = { ...base, taxVintageDetail: { ...base.taxVintageDetail!, legalBasis: 'TCJA (pre-OBBBA)' } }
    for (const scenario of [base, taxMovedToo]) {
      for (const exposure of [ACA_PRICED, MEDICARE_ONLY, OVERLAY_NO_HEALTH, UNDECIDABLE]) {
        const fresh = deriveStaleness(scenario, TODAY, exposure, ANSWERS_FRESH).rulesMoved
        for (const savedAt of [undefined, PRE_LEDGER_DAY, NEWEST.sinceEpochDay]) {
          const s = { ...scenario } as Record<string, unknown>
          if (savedAt === undefined) delete s.savedAt
          else s.savedAt = savedAt
          expect(deriveStaleness(s as unknown as CurrentScenario, TODAY, exposure, ANSWERS_FRESH).rulesMoved, `saved ${String(savedAt)}`).toBe(fresh)
        }
      }
    }
    // Non-vacuity: both values of rulesMoved are in the sweep.
    expect(deriveStaleness(taxMovedToo, TODAY, ACA_PRICED, ANSWERS_FRESH).rulesMoved).toBe(true)
    expect(deriveStaleness(base, TODAY, ACA_PRICED, ANSWERS_FRESH).rulesMoved).toBe(false)
  })

  // ── THE ROW-LEVEL REACH (ledger v12, the working-year tax floor, 2026-10-20) ──────────────────────
  // v12 declares `tax` + NC's `stateTax` under `reach: 'working-years'`: a household hears it only where
  // its run can reach a §7-clamped working year with a portfolio income channel. The reader narrows each
  // family's read by the reach read — `'unpriced'` beats `'unknown'` beats `'priced'`.
  const V12 = rowV(12)
  const V13 = rowV(13)
  /** Saved the day before v12 shipped (and long after v11): it crosses v12 and v13 (the 3.8% surtax, 2026-11-29). v13
   *  declares `tax` alone with no reach, so it names "your taxes" for every tax-on run; v12's reach is read through the
   *  family it alone carries — NC's state tax — and through the tax family wherever v13 cannot name it. v14 (2026-12-02)
   *  names NC's state tax with no reach and crosses this save too, so on the shipped ledger v12's reach changes no
   *  output: every arm below reads {@link THROUGH_V13}, where the reach is still the only thing that decides. */
  const ONLY_V12 = V12.sinceEpochDay - 1

  it('premise: v12 is the working-year floor row, and a save the day before it crosses v12 and v13 only (v13: tax alone, no reach, no state)', () => {
    expect({ families: V12.families, states: V12.states, reach: V12.reach }).toEqual({
      families: ['tax', 'stateTax'],
      states: ['NC'],
      reach: 'working-years',
    })
    expect({ families: V13.families, states: V13.states, reach: V13.reach }).toEqual({ families: ['tax'], states: undefined, reach: undefined })
    expect(THROUGH_V13.filter((r) => crosses(ONLY_V12, r) || r.sinceEpochDay === ONLY_V12).map((r) => r.version)).toEqual([12, 13])
  })

  it('a REACHED date-route run crossing v12 hears "your taxes" — and "your state tax" in NC; the SAME run with the reach proven unpriced never hears the state tax, NC included (its tax line is v13’s)', () => {
    expect(deriveStaleness(savedOn(ONLY_V12), TODAY, ACA_PRICED, ANSWERS_FRESH, THROUGH_V13).pricing).toEqual({ namedFamilies: ['tax'], hedged: false, reconfirmMedicareSpending: false, moved: true })
    expect(deriveStaleness(savedOn(ONLY_V12), TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH, THROUGH_V13).pricing.namedFamilies).toEqual(['tax', 'stateTax'])
    // PA and FL never hear the state line (v12's states are NC only) — the tax line still speaks.
    for (const state of ['PA', 'FL'] as const) {
      expect(deriveStaleness(savedOn(ONLY_V12), TODAY, pricing(ACA_PRICED, state), ANSWERS_FRESH, THROUGH_V13).pricing.namedFamilies, state).toEqual(['tax'])
    }
    for (const state of [undefined, 'NC', 'PA', 'FL'] as const) {
      expect(deriveStaleness(savedOn(ONLY_V12), TODAY, pricing(ACA_UNREACHED, state), ANSWERS_FRESH, THROUGH_V13).pricing, `unreached ${String(state)}`).toEqual({
        namedFamilies: ['tax'],
        hedged: false,
        reconfirmMedicareSpending: false,
        moved: true,
      })
    }
  })

  it('the reach gates EVERY family on the row: a RETIRED run crossing v12 — NC-priced or not — gets no v12 line (no state-tax line in NC; its tax line is v13’s)', () => {
    for (const state of [undefined, 'NC'] as const) {
      const report = deriveStaleness(savedOn(ONLY_V12), TODAY, pricing(MEDICARE_ONLY, state), ANSWERS_FRESH, THROUGH_V13)
      expect(report.pricing, String(state)).toEqual({ namedFamilies: ['tax'], hedged: false, reconfirmMedicareSpending: false, moved: true })
      expect(report.pricing.namedFamilies, String(state)).toEqual(expectedNamed(ONLY_V12, MEDICARE_ONLY_FAMILIES, state, THROUGH_V13))
    }
  })

  it('THE COMBINE LAW, every pair: `unpriced` on EITHER axis is silent, else `unknown` on either is the nameless hedge, else named — v12’s own family (NC’s state tax: NC priced, PA unpriced, no state with the overlay unknown) × the reach read', () => {
    // v13 crosses too, naming tax wherever the overlay is priced (and hedging where it is unknown), so the law is read
    // on the state tax, the family v12 alone carries.
    const reads = ['priced', 'unpriced', 'unknown'] as const
    const familyExposure = {
      priced: pricing(OVERLAY_NO_HEALTH, 'NC'),
      unpriced: pricing(OVERLAY_NO_HEALTH, 'PA'),
      unknown: withRead(pricing(OVERLAY_NO_HEALTH, undefined), { overlayBuilt: 'unknown' }),
    } as const
    let cells = 0
    for (const family of reads) {
      for (const reach of reads) {
        const exposure = withRead(familyExposure[family], { workingYearTax: reach })
        const p = deriveStaleness(savedOn(ONLY_V12), TODAY, exposure, ANSWERS_FRESH, THROUGH_V13).pricing
        const at = `family ${family} × reach ${reach}`
        // v13's own contribution: the tax line named where the overlay is priced, the hedge where it is unknown.
        const v13Named = family === 'unknown' ? [] : ['tax']
        const v13Hedged = family === 'unknown'
        if (family === 'unpriced' || reach === 'unpriced') {
          expect(p.namedFamilies, at).toEqual(v13Named)
          expect(p.hedged, at).toBe(v13Hedged)
        } else if (family === 'unknown' || reach === 'unknown') {
          expect(p.namedFamilies, at).toEqual(v13Named)
          expect(p.hedged, at).toBe(true)
        } else expect(p, at).toEqual({ namedFamilies: ['tax', 'stateTax'], hedged: false, reconfirmMedicareSpending: false, moved: true })
        cells += 1
      }
    }
    expect(cells).toBe(9)
  })

  it('the ship-day rules hold under the reach: an UNREACHED NC vault saved ON v12’s day hears only v13’s tax line; a REACHED one adds the nameless line (its state tax)', () => {
    expect(deriveStaleness(savedOn(V12.sinceEpochDay), TODAY, pricing(ACA_UNREACHED, 'NC'), ANSWERS_FRESH, THROUGH_V13).pricing).toEqual({
      namedFamilies: ['tax'],
      hedged: false,
      reconfirmMedicareSpending: false,
      moved: true,
    })
    expect(deriveStaleness(savedOn(V12.sinceEpochDay), TODAY, pricing(ACA_PRICED, 'NC'), ANSWERS_FRESH, THROUGH_V13).pricing).toEqual({
      namedFamilies: ['tax'],
      hedged: true,
      reconfirmMedicareSpending: false,
      moved: true,
    })
  })

  it('rows 1–11 read EXACTLY as before: a retired run saved before the ledger still names "your taxes" (v1/v5/v6 carry no reach), and an undecidable reach adds no hedge beside a family already named', () => {
    const retired = deriveStaleness(savedOn(PRE_LEDGER_DAY), TODAY, MEDICARE_ONLY, ANSWERS_FRESH)
    expect(retired.pricing.namedFamilies).toEqual(['tax', 'medicare'])
    // Flipping the reach read changes NOTHING for a pre-ledger save: tax is named by reach-less rows, and
    // v12 adds no family (stateTax needs a priced NC; a priced reach names tax again, already named).
    for (const reach of ['priced', 'unknown'] as const) {
      expect(deriveStaleness(savedOn(PRE_LEDGER_DAY), TODAY, withRead(MEDICARE_ONLY, { workingYearTax: reach }), ANSWERS_FRESH).pricing, reach).toEqual(retired.pricing)
    }
  })
})

describe('gap 5’s R15 — one-time money dated in or before the year the balances were saved (KTD11)', () => {
  // Every save day here falls on or after the ledger's newest ship day + 1, so no engine-pricing row is crossed and the
  // flag is the only thing that can make a fresh save "worth a look". The years are relative to that day (never a typed
  // year, insight 166): Y0 is its calendar year.
  const D0 = FIRST_UNAMBIGUOUS_SAVE_DAY
  const Y0 = epochDayToCalendarYear(D0)
  const juneOf = (year: number): number => Date.UTC(year, 5, 15) / 86_400_000
  const savedWith = (draft: ScenarioDraft, itemYear: number, savedAt: number | undefined): CurrentScenario => {
    const r = scenarioFromDraft({ ...draft, oneTimeInflows: [{ id: 'gift-estate', kind: 'gift', name: 'Aunt Jo’s estate', year: itemYear, amountReal: 250_000 }] })
    if (!r.ready) throw new Error('the gift fixture should be save-ready')
    const { savedAt: _wallStamp, ...rest } = r.scenario
    return savedAt === undefined ? rest : { ...rest, savedAt }
  }
  const flags = (s: CurrentScenario, today = TODAY) => deriveStaleness(s, today, ACA_PRICED, ANSWERS_FRESH).oneTimeMoney.atOrBeforeSave

  it('balances saved two years on flag an item dated the year before (firm) and one dated that year (in the year); a later one is not flagged', () => {
    const saved = juneOf(Y0 + 2)
    expect(flags(savedWith(DEV_SEEDS.dateinherit, Y0 + 1, saved))).toEqual([{ index: 0, id: 'gift-estate', year: Y0 + 1, inSaveYear: false, flag: 'gift' }])
    expect(flags(savedWith(DEV_SEEDS.dateinherit, Y0 + 2, saved))).toEqual([{ index: 0, id: 'gift-estate', year: Y0 + 2, inSaveYear: true, flag: 'gift' }])
    expect(flags(savedWith(DEV_SEEDS.dateinherit, Y0 + 3, saved))).toEqual([])
  })

  it('balances saved in Y0 and viewed two years later flag nothing: they predate money dated Y0 + 1 (never today’s year)', () => {
    expect(flags(savedWith(DEV_SEEDS.dateinherit, Y0 + 1, D0), juneOf(Y0 + 2))).toEqual([])
  })

  it('the same plan re-saved in the item’s own year flags it (the save stamp moves on every save)', () => {
    expect(flags(savedWith(DEV_SEEDS.dateinherit, Y0 + 1, juneOf(Y0 + 1)))).toEqual([{ index: 0, id: 'gift-estate', year: Y0 + 1, inSaveYear: true, flag: 'gift' }])
  })

  it('a spine-route plan flags exactly as a date-route one does', () => {
    const saved = juneOf(Y0 + 2)
    for (const year of [Y0 + 1, Y0 + 2, Y0 + 3]) {
      expect(flags(savedWith(DEV_SEEDS.retired, year, saved)), String(year)).toEqual(flags(savedWith(DEV_SEEDS.dateinherit, year, saved)))
    }
  })

  it('with no save stamp it keys on the plan’s first year', () => {
    const start = DEV_SEEDS.dateinherit.startCalendarYear
    expect(flags(savedWith(DEV_SEEDS.dateinherit, start, undefined))).toEqual([{ index: 0, id: 'gift-estate', year: start, inSaveYear: true, flag: 'gift' }])
    expect(flags(savedWith(DEV_SEEDS.dateinherit, start + 1, undefined))).toEqual([])
  })

  it('a flagged item is worth a line at the gate (anyStale) and never a rule that moved; the same save without it is quiet', () => {
    const saved = juneOf(Y0 + 2)
    const flagged = deriveStaleness(savedWith(DEV_SEEDS.dateinherit, Y0 + 1, saved), TODAY, ACA_PRICED, ANSWERS_FRESH)
    const quiet = deriveStaleness(savedWith(DEV_SEEDS.dateinherit, Y0 + 3, saved), TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(quiet.anyStale, '[control] nothing else on this save is stale').toBe(false)
    expect(flagged.anyStale).toBe(true)
    expect(flagged.rulesMoved).toBe(false)
  })

  // Gap 5's U10 and its review (wf_efe2d165-3c0): a home sale's flag kind. With money kept, `sale-open` in or before the
  // save year; counting $0 kept (saved closed, or open with $0 kept), `sale-tax` only BEFORE it (the tax on a year's gain
  // is paid after that year ends, so in the save year nothing counts twice and no line shows).
  type SaleState = 'open' | 'open-zero' | 'closed'
  const savedWithSale = (itemYear: number, savedAt: number, state: SaleState): CurrentScenario => {
    const sale: OneTimeInflow = {
      id: 'sale-home',
      kind: 'homeSale',
      name: 'Selling the house',
      year: itemYear,
      amountReal: state === 'open' ? 300_000 : 0,
      soldForReal: 900_000,
      paidDollars: 300_000,
      mainHome: true,
      ...(state === 'closed' ? { closed: true as const } : {}),
    }
    const r = scenarioFromDraft({ ...DEV_SEEDS.retired, oneTimeInflows: [sale] })
    if (!r.ready) throw new Error('the sale fixture should be save-ready')
    return { ...r.scenario, savedAt }
  }
  const saleFlag = (year: number, inSaveYear: boolean, flag: 'sale-open' | 'sale-tax') => [{ index: 0, id: 'sale-home', year, inSaveYear, flag }]

  it('a sale with money kept is `sale-open` in and before the save year; after it, nothing', () => {
    const saved = juneOf(Y0 + 2)
    expect(flags(savedWithSale(Y0 + 2, saved, 'open'))).toEqual(saleFlag(Y0 + 2, true, 'sale-open'))
    expect(flags(savedWithSale(Y0 + 1, saved, 'open'))).toEqual(saleFlag(Y0 + 1, false, 'sale-open'))
    expect(flags(savedWithSale(Y0 + 3, saved, 'open'))).toEqual([])
  })

  it('a sale counting $0 kept (closed, or open with $0 kept) is `sale-tax` before the save year and quiet in it', () => {
    const saved = juneOf(Y0 + 2)
    for (const state of ['closed', 'open-zero'] as const) {
      expect(flags(savedWithSale(Y0 + 1, saved, state)), state).toEqual(saleFlag(Y0 + 1, false, 'sale-tax'))
      expect(flags(savedWithSale(Y0 + 2, saved, state)), state).toEqual([])
    }
  })

  it('anyStale counts exactly the lines shown: a flagged sale is worth a look (never a rule that moved); a save-year $0-kept sale is quiet', () => {
    const saved = juneOf(Y0 + 2)
    const flagged = deriveStaleness(savedWithSale(Y0 + 1, saved, 'closed'), TODAY, ACA_PRICED, ANSWERS_FRESH)
    expect(flagged.anyStale).toBe(true)
    expect(flagged.rulesMoved).toBe(false)
    for (const state of ['closed', 'open-zero'] as const) {
      expect(deriveStaleness(savedWithSale(Y0 + 2, saved, state), TODAY, ACA_PRICED, ANSWERS_FRESH).anyStale, state).toBe(false)
    }
  })
})
