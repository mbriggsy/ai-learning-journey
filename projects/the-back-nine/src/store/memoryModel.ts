/**
 * memoryModel — the in-memory session/engine-client orchestrator for the magic
 * moment (phase-2 cross-cutting contract #1; created BY D1 as the U5 reshape).
 *
 * NOT passive data. Six obligations (the contract's (a)–(f)):
 *  (a) rides the single long-lived engine handle (`engineClient` — an eager
 *      module-level singleton outside any render path; StrictMode-proof);
 *  (b) mints the per-scenario 32-bit seed EXACTLY once via crypto.getRandomValues
 *      at the first engine dispatch, stores it as a first-class model field
 *      (`draft.seed`), reuses it for every recompute, and it persists UNCHANGED
 *      at Save (the reloaded headline is byte-identical to the screenshot; the
 *      P3 controls + P4 solver reuse it as the shared-draw CRN seed — `seedA`);
 *  (c) exposes the worker-vs-main-thread capability flag (set at client
 *      construction, never inside src/engine);
 *  (d) is the recompute home. It once held a rounding-hysteresis seam (U12's sticky
 *      display triple); Act 6 · RC4 ruled every printed count RAW and RC21 deleted
 *      the seam, so a count is always the engine's own quantized headline
 *      (`rawDisplayed`; insight 072 holds the seam's history);
 *  (e) holds the ONE plaintext shape — `ScenarioDraft`, the same field names as
 *      the to-be-persisted `CurrentScenario` (mapped FROM it, so a rename breaks both
 *      together). No parallel intake shape, no field-mapping layer: Save is a
 *      clean serialize of the completed draft (U8's field-fidelity guard rests
 *      on this);
 *  (f) stamps each dispatched run with a monotonic request epoch and DISCARDS
 *      any resolved result older than the latest committed epoch, so racing
 *      in-flight runs never render a stale intermediate — and (W9-R7) commits a
 *      resolved answer only when it was built from the NEWEST inputs the household
 *      asked for, records with it the draft it was figured from, and raises
 *      `refiguring` while a run on different inputs is in flight (see `recompute`).
 *
 * THE DATE-ROUTE EPOCH ORDER (C3 forward item (b), engineProtocol.ts:213-221):
 * result-discard alone cannot stop a sweep already running worker-side — the
 * dispatcher calls `engine.setLatestEpoch(epoch)` BEFORE
 * `engine.runDateSearch(..., epoch)` (same MessagePort ⇒ FIFO ⇒ the commit
 * lands first and cancels any older in-flight sweep between candidates), then
 * correlates by PROMISE IDENTITY on resolve (the outcome deliberately carries
 * no epoch). The headline route's OWN discard is the same main-thread commit-
 * if-newer rule — but it too bumps the worker epoch up front (AT2), so a date→
 * spine switch cancels any in-flight sweep instead of letting it run to the end.
 *
 * REQUIRED-FACT ABSENCE IS NEVER DEFAULTED — AND ONE AUTHORITY DECIDES IT
 * (burned/062; amended U12 2026-07-08, council wf_dff75c2f-9e3, resolving this
 * header's old promise that builders emit engine sentinels — they never did,
 * and a pure "engine decides" contract is IMPOSSIBLE for intake-domain facts:
 * an absent ACA quote pair builds params that VALIDATE fine, healthcare
 * silently unpriced — the optimistic direction — which is exactly why the
 * intake requires them). The resolved doctrine: a required user-fact not
 * validly present stays `undefined` (or invalid) in the draft, and
 * `missingRequiredFacts` is the ONE authority that says so — the builders
 * return null exactly when it is non-empty (U12 widened it to
 * NOT-VALIDLY-PRESENT: a zeroed spend is missing, not a household). The
 * engine's R19 gate stays the decider for everything DISPATCHED (out-of-range
 * params map to INDETERMINATE — the second layer). Whenever it is asked,
 * builder-null commits `inputs-incomplete` — the store RECORDS the intake
 * authority's verdict, it never fabricates an engine result and never holds a
 * stale confident headline over a draft that no longer supports one. There is
 * no `?? 0`, no "skip with a reasonable default".
 *
 * Crypto note: this is the store layer — `crypto.getRandomValues` is allowed
 * here (U0's lint bans it only inside src/engine; the seed is INJECTED into the
 * engine per its purity contract).
 */
import type {
  DateSearchTier,
  DateSearchOutcome,
  DollarAdjustment,
  EnteredAccount,
  HealthIntakeV3,
  IncomeStream,
  OutcomeState,
  PersonInputsV3,
  RecommendationGoal,
  CurrentScenario,
  SimulationParams,
  SimulationResult,
  TickerClassification,
} from '@shared/model'
import { canonicalIdentityToken } from '@shared/model'
import type { ForOne } from '@shared/passed'
import type { DateSearchInput } from '@engine/dateSearch'
import { appDefaultEraFor, CURRENT_APP_DEFAULT_VERSION } from '@shared/appDefaults'
import { fromWire, dateSearchFromWire, solveFromWire } from '@engine/engineWire'
// TYPE-ONLY (erased — the solver stays out of the store bundle; the token is minted worker-side and
// never crosses the wire). The solve DISPATCH is store orchestration; the request is built by the
// injected builder (U16's real builder; tests drive a fake), the payload reconstructed by solveFromWire.
import type { SolvePayload, SolveRequest } from '@engine/solver/solveEntry'
import type { SpendSolveOutcome } from '@engine/spendSolve'
// The PURE commit-epoch guard for the solve lane (§S6, cancel.ts) — a runtime import of one leaf
// predicate (it drags no MC compute; cancel.ts imports only the version constant). The UNCONDITIONAL
// discard rule lives in ONE tested home, wired here (insight 048 — the decision is never inlined).
import { shouldCommitSolve } from '@engine/solver/cancel'
// U16 §S1 — the solve-run FINGERPRINT (invalidation SOURCE-BINDS to this pure identity, never a
// bespoke epoch mirror — the forked-seam trap). A runtime import of one pure leaf function: it
// reaches only `solverCandidateId` + a self-contained canonical serializer (candidates.ts's heavy
// magiLandscape/taxCore imports are unreachable from that path — tree-shaken). The store computes BOTH the dispatched run's identity AND the fresh-vs-committed diff
// with this one function, so the comparison is apples-to-apples.
import { solverRunFingerprint, type SolverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { isEngineReset, type EngineClient } from './engineClient'

// ---------------------------------------------------------------------------
// The draft shape — CurrentScenario mid-population. Same fields, same names; the
// required USER-FACTS are optional while uncollected (sentinels at the builder
// seam, never defaults), the methodology fields are pre-applied and surfaced.
// Mapped FROM CurrentScenario so the compile breaks if the shapes drift apart.
// ---------------------------------------------------------------------------

/** Person mid-entry: every asked fact optional until answered. */
export type PersonDraft = Partial<PersonInputsV3>

/** Health entry mid-population: same fields as `HealthIntakeV3`, but the
 *  per-person/per-year arrays tolerate HOLES (an unanswered member) while the
 *  flow is in progress. The persisted V3 arrays are complete by construction —
 *  Save gates on completeness (U8), and JSON would silently null an undefined
 *  element (DND/009), so holes never reach disk. */
export interface HealthDraft
  extends Omit<HealthIntakeV3, 'workingYearInvestmentByPerson' | 'irmaaMagiSeed'> {
  readonly workingYearInvestmentByPerson?: readonly (number | undefined)[]
  readonly irmaaMagiSeed?: readonly (number | undefined)[]
}

/** The single in-memory plaintext shape (contract (e)). */
export interface ScenarioDraft
  extends Partial<
    // `budget` is optional in the DRAFT exactly as it is in v3: absent = the
    // un-itemized degenerate (P3·U9). The store is ESLint-banned from importing
    // @budget, so the reconciliation invariant (`annualSpendingReal` == the budget's
    // year-0 full total incl. injected OOP medical) is maintained at the intake/ui
    // CALL SITE — every writer applies the items AND the reconciled scalar in ONE
    // `model.update` (the builder's `commitBudgetPatch`; the oop-medical step's
    // re-reconcile), so no consumer observes the two disagreeing.
    // `rothConversion`/`drawdownOrder` (P3·U10) ride the same additive-optional
    // contract: absent = no lever / a named policy; the custom-order⟺'custom'
    // biconditional is maintained at the control's single `model.update` write site
    // (the codec re-proves it at Save — scenarioFromDraft round-trips the pair).
    // `enhancedSubsidies` (P3·U11) is presence-keyed `true` — the sheet's Apply
    // strips the key on revert (absence IS the statutory reverted regime); the
    // healthcare sheet writes ONLY this key (the single-key write fence, insight 058).
    // `healthcareVintage` (P3·U11) rides the draft for the shape tie only — the SAVE
    // path stamps it fresh from the current build's constants (scenarioFromDraft),
    // so whatever the draft carries is never the written truth.
    // `savedAt`/`taxVintageDetail`/`dateVintage` (P3·U13) ride the same
    // stamped-fresh-at-save contract (scenarioFromDraft overwrites all four stamps +
    // appDefaultVersion); the draft's copies exist for the shape tie and for U13's
    // staleness reader, which reads the RAW-decoded persisted model at unlock — never
    // the draft (a re-save would have re-stamped it: reading the draft cries wolf).
    // `medicareExtrasByPerson` (the ask-for-Medicare-extras unit) is a TOP-LEVEL key
    // deliberately — nested under `health` it would dodge the R7 assumption-registry
    // compile gate (Record<keyof ScenarioDraft>). The V3 entry type itself tolerates a
    // mid-entry 'entered'-without-dollar at the TYPE level (the biconditional is
    // codec-enforced at Save); the ONE write-shape helper (`writeMedicareExtras`,
    // questions.tsx) always emits complete two-entry arrays ('unanswered' fills), so
    // per-person holes never exist and no hole-tolerant draft twin is needed.
    // `retirementState` (the state-tax unit) rides the draft so intake/panel can read+write it
    // (the R7 seat + the picker). A TOP-LEVEL key (never nested under `health`) so the
    // assumption-registry compile gate fires. It is a USER FACT, not a stamped-fresh field:
    // scenarioFromDraft carries it via `...draft` (unlike the vintage stamps below). ABSENT =
    // never-asked (disclosed-out); an explicit 'elsewhere' persists as a fact. `stateTaxVintage`
    // (the state-tax clock) rides the same stamped-fresh-at-save contract as the other vintages
    // (scenarioFromDraft overwrites it from the current build's constants; the draft's copy exists
    // for the shape tie and for U13's staleness reader, which reads the RAW-decoded model).
    Pick<
      CurrentScenario,
      | 'annualSpendingReal'
      | 'seed'
      | 'budget'
      | 'rothConversion'
      | 'drawdownOrder'
      | 'enhancedSubsidies'
      | 'medicareExtrasByPerson'
      | 'retirementState'
      | 'healthcareVintage'
      | 'savedAt'
      | 'taxVintageDetail'
      | 'dateVintage'
      | 'stateTaxVintage'
      // Act-4 · U15 — the chosen Tier-2 goal (additive-optional; ABSENT = the unset sentinel).
      // A USER FACT carried via `...draft` at Save (the retirementState precedent), NOT a
      // stamped-fresh vintage. intake/GoalPicker (U16) reads+writes it; the solve precondition
      // refuses to dispatch while it is unset (no Tier-1-only tie-break crowned as advice).
      | 'chosenGoal'
      // The assumed heir bracket (additive-optional; ABSENT = the household took our default,
      // which is a DIFFERENT FACT from having chosen 0.24). It belongs in THIS optional block and
      // gets NO seed in `createMemoryModel` — seeding it would make every household look like it
      // had answered, and modelling it on `survivorSpendingRatio` (the required block below)
      // would fail `needFinite` on every vault written before the seat shipped.
      | 'heirBracket'
      // The pay check's W — what a year costs while someone still works (additive-optional;
      // ABSENT = never answered, so no working-year check runs). A USER FACT carried via
      // `...draft` at Save, never seeded and never re-stamped. The draft never holds a
      // figure-less `entered` (KTD4: the type-a-figure choice lives in the W step's component
      // state until a valid figure commits), and a panel clear keeps the last committed answer.
      | 'workingYearCost'
      // The same card started and not finished (added inside schema version 23; ABSENT = nothing typed, or finished). Carried
      // via `...draft` at Save, never seeded, and no run reads it: the cost above stays absent beside it.
      | 'workingYearCostStarted'
      // Build 2's left-over answer (schema version 5; ABSENT = unanswered, never defaulted to a
      // reply). A USER FACT carried via `...draft` at Save, never seeded and never re-stamped. It
      // is HELD through a W clear, a typed $0 and a route change, and stays inert until W is fresh
      // again (U7): `buildDateInput` decides what reaches the engine, never this draft.
      | 'workingYearLeftOver'
      // The workbench's kept what-ifs (schema version 6; ABSENT = none kept). A USER FACT carried via
      // `...draft` at Save, never seeded and never re-stamped; the plan's own answer never reads it (a
      // what-if runs on a copy of the draft), so no injected builder may touch it.
      | 'keptWhatIfs'
      // One-time money in (schema version 9; gap 5's plan, KTD2; ABSENT = none). A USER FACT carried via `...draft`
      // at Save, never seeded and never re-stamped, and never held as an empty list: deleting the last item removes
      // the key, so a plan with none writes nothing.
      | 'oneTimeInflows'
      // Loans (schema version 14; gap 4's plan, KTD7; ABSENT = none). A USER FACT carried via `...draft` at Save, never
      // seeded and never re-stamped (its read month and year are the loan drawer's to stamp, when a balance changes),
      // and never held as an empty list: deleting the last loan removes the key, so a plan with none writes nothing.
      | 'loans'
      // The spending style and the hold figure (schema version 15; the reacting-spending plan's KTD11; ABSENT = keeps
      // pace with inflation, and not answered). USER FACTS carried via `...draft` at Save, never seeded and never
      // re-stamped. The hold figure is a fact of the plan apart from the style: kept when the style goes back to keeping
      // pace, and never read as `?? 0` (KTD14).
      | 'spendingStyle'
      | 'holdFigureReal'
      // Who keeps working after the first stop, and the 59½ rule (schema version 16; the separate-stops build's D8; ABSENT
      // = they stop together, and no rule). USER FACTS carried via `...draft` at Save, never seeded and never re-stamped.
      | 'laterStop'
      // "Neither of us works longer", an answer (schema version 23; ABSENT = not answered, and the run is the same).
      | 'stopTogether'
      // Each person's long-term care cost (schema version 25; ABSENT = no care cost is counted). A USER FACT carried via
      // `...draft` at Save.
      | 'longTermCareByPerson'
      // The purchases, each in its own calendar year (schema version 30; ABSENT = none). A USER FACT carried via `...draft`
      // at Save.
      | 'purchases'
      // The boxes beside each person's long-term care cost (schema version 34; ABSENT = no box is on). A USER FACT carried via `...draft` at Save.
      | 'careHomeChanges'
      // Each person's life insurance policy (schema version 41; ABSENT = none). A USER FACT carried via `...draft` at Save.
      | 'lifeInsuranceByPerson'
      | 'retirementAccountsHeld'
      // A mix that moves to a new one by a year (schema version 26; the shifting mix build; ABSENT = today's mix for life).
      // A USER FACT carried via `...draft` at Save, never seeded and never re-stamped.
      | 'mixPath'
      // A Social Security cut, a whole percent (schema version 31; ABSENT = full benefits, never filled in by B9). A USER
      // FACT carried via `...draft` at Save.
      | 'socialSecurityCutPct'
      // His own growth and inflation rates (schema version 48; ABSENT = B9's own, never filled in by B9). A USER FACT carried
      // via `...draft` at Save.
      | 'ownRates'
      // What investing costs a year (schema version 50; ABSENT = not said, and nothing comes off). A USER FACT carried via `...draft`
      // at Save.
      | 'investingCostPct'
      // One of the two has passed (schema version 49; ABSENT = both are living). A USER FACT carried via `...draft` at Save.
      | 'passed'
      // The accounts he deleted, kept for Balance Sheet's History, and his notes on the plan (schema version 32; ABSENT =
      // none). Carried via `...draft` at Save, never seeded, never held empty, and read by no params builder.
      | 'deletedAccounts'
      | 'planNotes'
      // What a home he keeps is worth (schema version 40; ABSENT = not answered). Read by net worth alone.
      | 'homeKept'
      // What past months cost, by category (schema version 46; ABSENT = nothing typed, never held empty). Read by Dashboard →
      // Past Spending alone, and by no params builder.
      | 'pastSpending'
      | 'retiredIncomeLeft'
      // A capital loss carried over from past years (schema version 37; lane tax-b5; ABSENT = not answered, which runs as no
      // loss). A USER FACT carried via `...draft` at Save, with the year he typed it for, never re-stamped with a newer one.
      | 'lossCarryover'
      // What they may deduct on their tax return (schema version 42; lane tax-b5; ABSENT = not answered, the standard
      // deduction every year). A USER FACT carried via `...draft` at Save.
      | 'taxDeductions'
      // Their heirs (schema version 44; ABSENT = not answered). DISPLAY ONLY: no run reads them. Carried via `...draft` at Save.
      | 'heirs'
      // The set withdrawals (schema version 47; ABSENT = none, never an empty list). A LEVER, like the Roth plan.
      | 'setWithdrawals'
      // Act-4 · U17 — the saved-recommendation record (additive-optional; ABSENT = never saved
      // one). A USER FACT carried via `...draft` at Save (the chosenGoal/retirementState
      // precedent), MINTED ONCE by the S5 save gesture and NEVER re-stamped: putting it in
      // scenarioFromDraft's stamped-fresh block beside the vintages is insight 073 verbatim (a
      // per-encode stamp inside a compared payload turns every identity compare into a clock
      // compare, and every same-day test stays green). It also SURVIVES `update()`'s
      // invalidateStaleSolve untouched — that demotion is about the LIVE solve lane, while this
      // is a memory of what was once recommended; `savedRecommendation.ts`'s trichotomy is what
      // reports its staleness, and a draft edit silently erasing the record would destroy the
      // very evidence the re-entry warning is built from.
      | 'savedRecommendation'
    >
  >,
    Pick<
      CurrentScenario,
      | 'spendEntryPeriod'
      | 'survivorSpendingRatio'
      | 'drawdownPolicy'
      | 'filing'
      | 'startCalendarYear'
      | 'taxVintage'
      | 'appDefaultVersion'
    > {
  readonly people: readonly [PersonDraft, PersonDraft] | readonly [PersonDraft]
  readonly enteredAccounts: readonly EnteredAccount[]
  readonly incomeStreams: readonly IncomeStream[]
  readonly tickerClassifications: Readonly<Record<string, TickerClassification>>
  readonly health: HealthDraft
  /** RUN-ONLY, never saved: on the plan for the one left of a couple ({@link ForOne}), which `src/intake/planForOne.ts` alone
   *  makes from the stored plan of two. `people` is one person exactly where this is present. */
  readonly forOne?: ForOne
}

/** The stored plan: always both people, whoever is living. */
export type PairDraft = Omit<ScenarioDraft, 'people'> & { readonly people: readonly [PersonDraft, PersonDraft] }

// Compile-time: a completed draft's field set IS the v3 field set — no parallel
// shape can drift in (the single-shape tie). TWO named exceptions: the draft has
// no `schemaVersion` — it is prepended at U8's encrypt/Save step (contract #1e),
// never carried mid-entry — and `forOne` rides a run's own plan alone, which `scenarioFromDraft` never encodes.
type _DraftKeysAreV3Keys = Exclude<keyof ScenarioDraft, 'forOne'> extends keyof CurrentScenario ? true : never
type _V3KeysAreDraftKeys = keyof CurrentScenario extends keyof ScenarioDraft | 'schemaVersion'
  ? true
  : never
const _draftShapeTied: _DraftKeysAreV3Keys & _V3KeysAreDraftKeys = true
void _draftShapeTied

// ---------------------------------------------------------------------------
// The answer snapshot the surface renders (cross-cutting #6's transport):
// `pending` governs ONLY the pre-first-resolve window; once any result has
// committed, later dispatches HOLD the last answer (the surface morphs, never
// re-blanks). `compute-error` is the non-verdict retry mode.
// ---------------------------------------------------------------------------

export type ModelAnswer =
  | { readonly kind: 'idle' } // no recompute asked yet, or a work status still unanswered
  | { readonly kind: 'pending' } // first dispatch in flight, nothing ever resolved
  // The resolved arms RECORD WHICH RECOMPUTE TIER COMMITTED them (`tier`): the real-browser
  // harnesses synchronize on it (Result.tsx mirrors it as `data-answer-tier`, and every e2e settle
  // waits for "final" with `data-answer-refiguring` absent — `SETTLED_RESULT`, e2e/reviewSurface.ts —
  // because a class-absence wait was proven vacuous: the fit gate's first draft waited on the
  // provisional tag's classes, which the hero did not render then). The date hero has worn the
  // provisional tag over a provisional-tier answer since W9-R7 (`answerView.ts`'s module note).
  // REQUIRED, not optional: a commit that forgot the stamp would silently break that
  // synchronization — the compiler holds the door. Note the spine's two tiers are byte-identical
  // TODAY (the spine run below ignores the tier); the stamp still records the truthful fact —
  // whether the 'final' dispatch is the one that landed.
  //
  // W9-R7 (KTD1, KTD2): each resolved arm also carries the draft it was FIGURED FROM (`draft`) and
  // a key of its BUILT engine input (`inputKey`; see `runKey`). Every sentence that describes the
  // shown answer reads `draft`, never the live one, which an edit moves before the answer does; the
  // controls keep the live draft. Both REQUIRED, as `tier` is: a sibling field on the snapshot let a
  // test plant an answer beside a null draft, and a "fall back to the live draft" there would bring
  // the defect back, so the compiler holds the door here. Session-only, never serialized.
  | {
      readonly kind: 'headline'
      readonly result: SimulationResult
      readonly tier: DateSearchTier
      readonly draft: ScenarioDraft
      readonly inputKey: string
    } // spine route (incl. outcomeState 'indeterminate')
  | {
      readonly kind: 'date'
      readonly outcome: DateSearchOutcome
      readonly tier: DateSearchTier
      readonly draft: ScenarioDraft
      readonly inputKey: string
    } // date route (incl. its defined input-failure)
  // U12 (the F9 demotion, council 2026-07-08): a required fact is not validly present
  // when a recompute is asked, before or after a first answer (`missingRequiredFacts` — the one authority; the
  // builders return null on it). Deliberately TIER-LESS: this is not an answer, and the
  // vertical-fit gate's data-answer-tier="final" wait must never satisfy on it (Result's
  // tier mirror narrows on headline|date only). answerView routes it to the fallback
  // strip, which names the still-missing facts from the draft.
  | { readonly kind: 'inputs-incomplete' }
  | { readonly kind: 'compute-error'; readonly reason: string }

// ---------------------------------------------------------------------------
// U15 §S5 (5) — the TIER-LESS solve lifecycle (the recommend-second dispatch/pending/committed
// arm, mirroring U12's tier-less `inputs-incomplete`). Every user-READ state is a structured
// flag + a MACHINE label — NO copy is authored in this unit (the pending-state CHARACTER — what
// the wait feels like — is decided AFTER profile.ts reports real numbers; ⚑ digest, his eye may
// re-cut it). NO fabricated tier: a solve is a recommendation, not a spine/date answer, so it
// carries no DateSearchTier (the vertical-fit gate's data-answer-tier="final" wait must never
// satisfy on a solve state — Result mirrors ModelAnswer only, never SolveAnswer). This is WIRING,
// not chrome: U16's GoalPicker + rendered beats read these flags, they are never rendered here.
// ---------------------------------------------------------------------------

/** The builder's TYPED refusal (the steer-seed increment, 2026-07-23 — the old builder-NULL
 *  convention collapsed every unbuildable draft into one `buckets-defaulted` gap, whose note told
 *  a false accounts story on a facts-broken re-dispatch, and a false "lump sum" story on every
 *  household — the intake's mandatory account kinds mean a lump-sum entry cannot exist):
 *   - `no-pretax`     — NOT ENOUGH pre-tax savings for a strategy to rank (no tax overlay at all,
 *                       or no anchored conversion candidate — which includes an entered-but-small
 *                       pre-tax pool below every rail; the honest bucket precondition);
 *   - `no-roth-years` — someone still works, and required withdrawals have begun by the year work stops, so
 *                       no year is left to move money to Roth in first. Never `no-pretax`, whose note asks
 *                       for more pre-tax savings: this couple may hold plenty;
 *   - `spine-unready` — the draft cannot build the run's base right now (a missing fact, an unminted
 *                       seed, or, with someone still working, no final date for these inputs to read a
 *                       stop year from) — the strategy read follows the main answer. */
export type SolveBlockReason = 'no-pretax' | 'no-roth-years' | 'spine-unready'

/** The precondition the solve was NOT dispatched on (§S5 (3)) — each a structured flag the U16
 *  surface routes (goal-unset ⇒ present the GoalPicker; no-pretax / no-roth-years / spine-unready ⇒ their own calm
 *  named-reason notes). Never a fabricated recommendation on an unmet precondition (burned/062). */
export type SolvePreconditionGap = 'goal-unset' | SolveBlockReason

/** A date answer that found dates to read (or said there are none): the only arm a stop year can come from. */
export type DatesOutcome = Extract<DateSearchOutcome, { readonly kind: 'dates' }>

/** A finished solve's pick, as the solver names it: its withdrawal order and its Roth plan. */
export type SolvedPick = Pick<Extract<SolvePayload, { readonly kind: 'recommended' }>['winner'], 'policy' | 'conversion' | 'drawdownOrder'>

/**
 * The dates run once more with the pick on the plan (someone still working): would taking it move the year work stops?
 * `planKey` is the inputs of the plan's own final date it is to be compared with. Read it through {@link winnerDatesOf},
 * which drops a check the plan's answer has since moved past.
 */
export type WinnerDates = { readonly planKey: string } & (
  | { readonly state: 'checking' }
  | { readonly state: 'checked'; readonly outcome: DatesOutcome }
  | { readonly state: 'failed' }
)

export type SolveAnswer =
  | { readonly kind: 'idle' } // no solve invited yet (the second beat not opened)
  // A precondition blocked the dispatch — the solve was NEVER sent (no Tier-1-only tie-break
  // crowned as advice). `label` is a stable MACHINE key (no copy), equal to `gap`. Structurally
  // DISTINCT from a committed withheld payload (§S1): a pre-dispatch USER precondition (goal /
  // buckets), never a worker-computed refusal — two calm states, both naming the true reason.
  | { readonly kind: 'blocked'; readonly gap: SolvePreconditionGap; readonly label: SolvePreconditionGap }
  // A solve is in flight (the calm "working on it" window). `label` is a machine key; the
  // wait's CHARACTER is deferred (profile.ts), so no copy rides here. `fingerprint` is WHAT IT IS
  // SOLVING ON — the edit-time kill in `update()` diffs a fresh fingerprint against it (the same
  // one home the committed arm uses; never a closure-side mirror, the §S1 forked-seam trap).
  // `dateOutcome`, here and on the committed arm: with someone still working, the final date answer the
  // run's stop year was read from, so a screen names the year this solve used and never the newest
  // date's. ABSENT exactly when everyone is retired: such a run has no stop year.
  | { readonly kind: 'pending'; readonly label: 'solving'; readonly fingerprint: SolverRunFingerprint; readonly dateOutcome?: DatesOutcome }
  // A solve committed — the reconstructed payload (recommended / refused / withheld /
  // token-withheld / mint-failed / unwitnessable; each its own structured flag via `payload.kind`). `fingerprint`
  // is the solver-run identity it was solved on (§S1) — the committed arm carries WHAT IT SOLVED
  // ON, so a later draft edit diffs a freshly-built fingerprint against it (source-bound to
  // solverRunFingerprint, never a bespoke mirror).
  | { readonly kind: 'committed'; readonly payload: SolvePayload; readonly fingerprint: SolverRunFingerprint; readonly dateOutcome?: DatesOutcome; readonly winnerDates?: WinnerDates }
  // §S1 INVALIDATION: a draft mutation changed a ranking-affecting input since this rec was found,
  // so the committed rec no longer describes the current household. Demoted to this structured
  // state — NEVER a stale rec rendered as current, and NEVER an auto-re-solve (re-solving is
  // INVITED, like the beat itself). Mirrors U12's tier-less inputs-incomplete demotion on the solve
  // channel; TIER-LESS by construction (the vertical-fit gate must never satisfy on it). `label` is
  // a machine key; the copy (`recommendStale*` — heading + body + re-open CTA) is minted in copy.ts
  // and rendered as ONE coherent card in RecommendationSurface (F-B).
  | { readonly kind: 'stale'; readonly label: 'inputs-changed' }
  // The worker promise rejected (worker death / clone failure) — the calm retry mode, never an
  // uncaught rejection into the UI (the recompute() precedent).
  | { readonly kind: 'compute-error'; readonly reason: string }

/** The spend solve's lane (register Tier 1 *The spending floor — a real solve*; council
 *  wf_faa1af2d-052). Separate from `answer` and `solve`: it sizes the verdict clause of the answer
 *  CURRENTLY committed, and every new commit resets it to `idle` — so a `resolved` spend in a
 *  snapshot always belongs to that snapshot's answer (no epoch needs to cross into the UI).
 *   - `idle`     — nothing sized (not dispatched: provisional tier, no magnitude, a budget, the
 *                   main-thread fallback — or cancelled / failed): the clause stays figure-less.
 *   - `pending`  — a solve is in flight for the committed answer.
 *   - `resolved` — the solve's outcome (sized or a named unsized reason). */
export type SpendAnswer =
  | { readonly kind: 'idle' }
  | { readonly kind: 'pending' }
  | { readonly kind: 'resolved'; readonly outcome: Exclude<SpendSolveOutcome, { readonly kind: 'cancelled' }> }

export interface MemoryModelSnapshot {
  readonly draft: ScenarioDraft
  readonly answer: ModelAnswer
  /** U15 §S5 (5) — the recommend-second solve lifecycle (tier-less; a SEPARATE channel from
   *  `answer`, which stays the spine/date first beat). `idle` until the second beat is invited. */
  readonly solve: SolveAnswer
  /** The spend solve for the committed spine answer's clause — see {@link SpendAnswer}. */
  readonly spend: SpendAnswer
  /** W9-R7 (KTD4) — true exactly while the newest recompute is in flight on engine inputs different
   *  from the shown answer's (or over a shown `inputs-incomplete` / `compute-error`, which have no
   *  inputs to match); false over `idle` and `pending` (the pending view is its own working state).
   *  Written inside `commit` before its single notify, so no frame pairs a new answer with an old
   *  flag. A fact about the store, not about one answer: its default, false, can never recreate the
   *  shown-answer-names-new-inputs defect in a test that plants an answer. */
  readonly refiguring: boolean
  /** With someone still working: the last FINAL date answer this plan had, held while an edit's new one is
   *  worked out. Read it through {@link dateStandingOf}. Optional because its absence is the closed reading
   *  (no final date yet), so a snapshot that forgets it withholds and never claims a date. */
  readonly heldDate?: DatesOutcome
  readonly runningInWorker: boolean
}

/** Where a working household's date stands:
 *   - `none`    — this plan has no final date to read: the first is still being worked out, or the search
 *                 refused its inputs;
 *   - `held`    — it had one, and the answer on screen is not a final one for the newest inputs;
 *   - `settled` — the answer on screen is the final one, and nothing newer is in flight. */
export type DateStanding = 'none' | 'held' | 'settled'

/**
 * The one reader of "is the date settled". A new solve needs `settled`: its stop year comes from the date. A saved
 * strategy needs only that it is not `none`: it is judged at the held stop until the next final date (working it out
 * again on every spending-style change must not hide it). The tier is read as well as `refiguring`, which is false
 * while a provisional date sharpens into its own final. Everyone retired reads `none`: such a plan has no date.
 */
export function dateStandingOf(s: Pick<MemoryModelSnapshot, 'answer' | 'refiguring' | 'heldDate'>): DateStanding {
  if (s.heldDate === undefined) return 'none'
  return s.answer.kind === 'date' && s.answer.tier === 'final' && !s.refiguring ? 'settled' : 'held'
}

/** With someone still working and no final date yet: is the first one still on its way? False once that search has refused,
 *  failed or been held for a missing fact, when a page says so and never waits. */
export function firstDateComing(s: Pick<MemoryModelSnapshot, 'draft' | 'answer' | 'refiguring' | 'heldDate'>): boolean {
  if (!s.draft.people.some((p) => p.workStatus === 'working') || dateStandingOf(s) !== 'none') return false
  if (s.refiguring) return true
  const { answer } = s
  return !(answer.kind === 'compute-error' || answer.kind === 'inputs-incomplete' || (answer.kind === 'date' && answer.tier === 'final'))
}

/** The pick's own dates, only where they stand beside the answer on screen. Undefined reads "not checked", never "your
 *  date stays": no check was sent (no worker to run it in), or the one held was for another answer. */
export function winnerDatesOf(s: Pick<MemoryModelSnapshot, 'answer' | 'refiguring' | 'heldDate' | 'solve'>): WinnerDates | undefined {
  if (dateStandingOf(s) !== 'settled' || s.answer.kind !== 'date' || s.solve.kind !== 'committed') return undefined
  return s.solve.winnerDates?.planKey === s.answer.inputKey ? s.solve.winnerDates : undefined
}

// ---------------------------------------------------------------------------
// The params-builder seam — intakeMap's exports (slice (e)) plug in here; tests
// drive the orchestration mechanics through fakes. A builder returns null
// whenever `missingRequiredFacts` is non-empty (the ONE intake-domain
// authority — U12 widened it to not-validly-present) or the draft can't shape
// params at all; otherwise the engine-shaped input, and the engine's R19 gate
// remains the decider for everything dispatched. See the module header for why
// builder-null (not an engine sentinel) carries intake-domain incompleteness,
// and recompute() for the `inputs-incomplete` demotion.
// ---------------------------------------------------------------------------

export interface ParamsBuilders {
  /** The plan a run reads: the stored one, or, where one of the two has passed, the plan for the one left. Injected, because
   *  the store may not import intake. ABSENT: every draft is its own plan. */
  readonly planOf?: (draft: ScenarioDraft) => ScenarioDraft
  readonly buildSpineParams: (draft: ScenarioDraft) => SimulationParams | null
  readonly buildDateInput: (draft: ScenarioDraft) => DateSearchInput | null
  /** U15 §S5 — build the on-demand solve request from the draft (the enumerated roster + the
   *  household params + the injected `todayEpochDay` clock read). Returns a TYPED {@link
   *  SolveBlockReason} when the draft cannot honestly build one (the steer-seed increment,
   *  2026-07-23 — the old builder-NULL convention collapsed every arm into one gap whose note told
   *  the wrong story on a facts-broken re-dispatch; burned/062 refuses a defaulted measurement,
   *  and the refusal now NAMES which precondition failed). OPTIONAL: a model wired without it never
   *  dispatches a solve (the U16 builder plugs in here; the P2/P3 surfaces don't carry it). The
   *  chosen-goal precondition is checked BEFORE this (memoryModel reads `draft.chosenGoal` directly
   *  for a precise `goal-unset` gap). The oracle-cleared token is NOT the builder's concern — it is
   *  minted worker-side inside `runSolve` (it cannot cross the wire).
   *  `dateOutcome`: the final date answer a working household's stop year is read from. The store hands
   *  the whole answer over because it may not import intake, which owns that read; undefined = no final
   *  date to read, and the builder refuses a working household then. */
  readonly buildSolveDispatch?: (draft: ScenarioDraft, dateOutcome?: DatesOutcome) => SolveRequest | SolveBlockReason
  /** The date search on the draft as Apply would leave it with this pick, for {@link WinnerDates}. OPTIONAL: a model wired
   *  without it never checks. Null = the draft with the pick on it can build no date search, so the check has failed. */
  readonly buildWinnerDateInput?: (draft: ScenarioDraft, pick: SolvedPick) => DateSearchInput | null
}

export interface MemoryModelDeps {
  readonly client: EngineClient
  readonly builders: ParamsBuilders
  /** Injectable for tests; defaults to one crypto.getRandomValues uint32. */
  readonly mintSeed?: () => number
  /** Injectable calendar anchor for tests; defaults to the wall clock (store
   *  layer — the engine itself stays timeless; this becomes the STORED
   *  `startCalendarYear` param). */
  readonly startCalendarYear?: number
}

/** What a date search run beside the plan's own came to ({@link MemoryModel.searchDateBeside}). `stopped`: a newer run took
 *  the engine before it finished, so nothing is known and it can be asked again. */
export type SearchBeside = { readonly kind: 'dates'; readonly outcome: DatesOutcome } | { readonly kind: 'stopped' } | { readonly kind: 'failed' }

export interface MemoryModel {
  subscribe(listener: () => void): () => void
  getSnapshot(): MemoryModelSnapshot
  /** Apply an edit to the draft (back-nav-safe: every step reads/writes THIS
   *  model — no per-step local copy to lose). Does NOT auto-recompute: the flow
   *  calls `recompute()` on question-COMMIT (never per keystroke). It DOES cancel (§S6): a
   *  ranking-affecting edit while a solve is PENDING demotes it to `stale` and resets the engine
   *  worker, which rejects every call in flight on it — a queued recompute or preview is killed,
   *  not resumed, and the caller owes the next dispatch. */
  update(mutate: (draft: ScenarioDraft) => ScenarioDraft): void
  /** Dispatch the state-appropriate engine run for the current draft: the
   *  date-search when ≥1 person's ASKED work status is 'working'; the spine
   *  headline when all are 'retired' (status drives routing — never inferred
   *  from salary). A required fact owed commits `inputs-incomplete`, no run. A draft whose built
   *  input is the shown answer's own, at a tier no higher than the shown one, never
   *  reaches the engine: it settles from the shown answer at once (W9-R7, KTD3).
   *
   *  Resolves `false` when a newer recompute was dispatched before this one settled,
   *  or when its run was held (cancelled, or killed by an engine reset); `true`
   *  otherwise. A provisional/final pair dispatches its final only on `true` (KTD7):
   *  a provisional a newer edit superseded must not send its final. */
  recompute(tier?: DateSearchTier): Promise<boolean>
  /** U15 §S5 (5) — invite the recommend-second solve for the current draft (the SECOND beat,
   *  a separate channel from `recompute`'s first beat). Refuses to dispatch on an unmet
   *  precondition (goal unset ⇒ `blocked{goal-unset}`; the injected builder returns its TYPED
   *  refusal ⇒ `blocked{no-pretax | no-roth-years | spine-unready}`), never fabricating a recommendation.
   *  Otherwise dispatches the worker solve (which mints the oracle-cleared token) and commits the
   *  reconstructed payload if newer (the epoch-discard discipline). No-op if no solve builder is
   *  wired (P2/P3 models). */
  dispatchSolve(): Promise<void>
  /** One more full date search, for a page that sets another run's dates beside the plan's. On the store's CURRENT epoch:
   *  it never stops the plan's own search, and the next recompute stops it. Writes nothing to the snapshot. `failed` at
   *  once with no worker, where the search would freeze the page. */
  searchDateBeside(input: DateSearchInput, seed: number): Promise<SearchBeside>
  /** U17 §S5 — the solve fingerprint the CURRENT draft WOULD produce, or `null` when the draft can
   *  no longer build a solve request (a defaulted bucket / a removed required fact). `null` is
   *  fail-CLOSED: it reads as `inputs-unavailable`, NEVER as "nothing changed".
   *
   *  THIS IS NOT THE RECORD'S MINT BASIS, and the distinction is load-bearing. A saved
   *  recommendation stamps the COMMITTED `SolveAnswer.fingerprint` — the identity of the run it
   *  actually describes. This method is the OTHER operand of
   *  `deriveSavedRecommendationStatus`: what the draft would solve NOW. The two are equal at the
   *  mint and diverge afterwards, and that divergence IS the staleness mechanism. Minting from
   *  this side instead would stamp the record with inputs the recommendation was never computed
   *  against — on a stale draft, a calm-but-wrong memory rather than a detectable one.
   *
   *  `goal`: the same run at another goal (a saved pick's own), to tell a changed goal from changed numbers. */
  currentDraftFingerprint(goal?: RecommendationGoal): SolverRunFingerprint | null
}

// ---------------------------------------------------------------------------
// THE DISPLAY TRIPLE. U12 built a sticky-rounding seam here (a hysteresis hold on the displayed count and word, direction-
// gated and pair-coupled: insight 072). Act 6 · RC4 ruled every count the clone prints RAW (an empty what-if returns the
// plan's own bytes, so a held "Your plan" beside it would print two counts for one plan), which left the seam with no
// printed reader, and RC21 deleted it with its tests (`resolveStickyDisplay`, `HEADLINE_STICKY_EPS`, the snapshot's
// `displayed` and its capture in `commit`). What stays is the triple a sentence composes from, read raw.
// ---------------------------------------------------------------------------

/** The spine DISPLAY triple a verdict sentence composes from: the count, the verdict word, the dollar's direction (a
 *  function of the word: the engine emits them as a pair), and the entered spend the run scaled its trim from. */
export interface DisplayTriple {
  readonly xOfTen: number
  readonly outcomeState: OutcomeState
  /** The entered spend per month the run scaled its trim from: the spend clause quotes it (`spendClauseFor`). */
  readonly spendPerMonthReal: number
  readonly direction: DollarAdjustment['direction']
}

/**
 * THE RAW DISPLAY TRIPLE (Act 6 · RC4's ruling, 2026-11-24: RAW everywhere the clone prints a count): the engine's own
 * quantized headline, present exactly on a complete, non-indeterminate spine answer, null everywhere else.
 */
export function rawDisplayed(answer: ModelAnswer): DisplayTriple | null {
  if (answer.kind !== 'headline' || answer.result.headline.outcomeState === 'indeterminate') return null
  // A result carries its dollar on every real run; one built without it (a test's hand-built answer) composes no sentence.
  const { headline, dollar } = answer.result
  if (dollar === undefined) return null
  return { xOfTen: headline.xOfTen.value, outcomeState: headline.outcomeState, spendPerMonthReal: dollar.spendPerMonthReal, direction: dollar.direction }
}

const defaultMintSeed = (): number => {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0]! // integer in [0, 2^32) — satisfies the engine's integer-seed gate
}

/** The in-memory draft's identity key — IntakeApp's unsaved-work guard (2026-09-03) compares the
 *  LIVE draft with its mount baseline through the SAME canonicalizer the disk compare uses
 *  (model.ts `scenarioIdentityKey`), so a keystroke that changes nothing, or is edited back, reads
 *  clean. Drafts are plain JSON data (HealthDraft holes encode as 'U' on both sides); the
 *  canonicalizer THROWS on a function/symbol/bigint, which is the honest failure for a draft that
 *  never came off a keyboard. */
export const draftIdentityKey = (d: ScenarioDraft): string => canonicalIdentityToken(d)

/** W9-R7 (KTD2) — a run's identity: a route-tagged key of its BUILT engine input. Never
 *  `draftIdentityKey`: the draft carries fields the engine never reads (the goal, the heirs'
 *  bracket, a saved record, the save stamps, the spend's entry period, the names, W's entry
 *  period), and the first run's seed mint swaps the draft object after the build. The tier and the
 *  seed ride BESIDE the input, never in it: a sharpen keeps its key, and the seed never changes once
 *  minted. */
const runKey = (route: 'date' | 'spine', input: DateSearchInput | SimulationParams): string =>
  `${route}:${canonicalIdentityToken(input)}`

const TIER_RANK: Readonly<Record<DateSearchTier, number>> = { provisional: 0, final: 1 }

export function createMemoryModel(deps: MemoryModelDeps): MemoryModel {
  const mintSeed = deps.mintSeed ?? defaultMintSeed
  const startYear = deps.startCalendarYear ?? new Date().getFullYear()

  let draft: ScenarioDraft = {
    people: [{}, {}],
    enteredAccounts: [],
    incomeStreams: [],
    tickerClassifications: {},
    health: {},
    // Methodology defaults — pre-applied and SURFACED (R7; editable in P3),
    // never silent stand-ins for a required user-fact. (spendEntryPeriod is the
    // documented ENTRY default — the ambiguous-band force-confirm makes the
    // user own it explicitly before the engine ever runs on it.)
    spendEntryPeriod: 'month',
    // Single-sourced from the era map (P3·U13) — the staleness reader's saved-era
    // comparison is only honest if the shipped default and the era entry can't drift.
    survivorSpendingRatio: appDefaultEraFor(CURRENT_APP_DEFAULT_VERSION)!.survivorSpendingRatio,
    drawdownPolicy: 'proportional',
    filing: 'mfj',
    startCalendarYear: startYear,
    taxVintage: 'OBBBA-2025',
    appDefaultVersion: CURRENT_APP_DEFAULT_VERSION,
  }

  let answer: ModelAnswer = { kind: 'idle' }
  // U15 §S5 (5) — the solve lifecycle state (a SEPARATE channel from `answer`).
  let solveAnswer: SolveAnswer = { kind: 'idle' }
  // The spend lane: its state + its OWN cancel epoch (worker-side `latestSpendEpoch`). Minted on
  // every dispatch and on every cancel, so a superseded resolve is recognised by `my !== spendEpoch`.
  let spendAnswer: SpendAnswer = { kind: 'idle' }
  let spendEpoch = 0

  // (f) — the epoch pair: `dispatched` mints (monotonic), `committed` gates
  // rendering. A resolve whose epoch ≤ committed is DISCARDED unrendered.
  let dispatchedEpoch = 0
  let committedEpoch = 0
  // W9-R7 — the NEWEST dispatch: what the household last asked for (KTD3, KTD4). Every recompute
  // that gets past the router writes it: a real dispatch (unsettled until it commits or is held), a
  // same-input settle (settled at once, keyed by the shown answer) and the builder-null demotion
  // (settled at once, keyless). A keyed run commits only when its key is this one's, so no run built
  // from inputs the household has since replaced reaches the screen — the A→B→A revert included,
  // where B is not cancellable on the spine. `refiguring` derives from it in ONE place.
  let newestEpoch = 0
  let newestKey: string | null = null
  let newestSettled = true
  let refiguring = false
  // U15 — the solve's OWN epoch pair (commit-if-newer on the solve channel, so a rapid
  // re-invite discards a stale in-flight solve). The lane's CANCEL is the edit-time kill in
  // `update()` — a worker reset, since the solve is one synchronous call; cancel.ts's cooperative
  // seam stays the deferred granularity call (U16 §S1).
  let solveDispatchedEpoch = 0
  let solveCommittedEpoch = 0

  // Has a spine beat (a headline or a date) ever committed? The recommend-second gate reads it (`dispatchSolve`). It
  // gated the F9 `inputs-incomplete` demotion too until 2026-12-09; that now commits before the first answer as well
  // (`recompute`'s builder-null branch says why).
  let everResolved = false

  // The last FINAL date answer, the one a working household's solve reads its stop year from. Kept apart from `answer`,
  // which every edit's provisional date replaces: a provisional stop can differ from the final one, and judging a pick
  // at it would mark a good pick out of date and then take it back. `seed` is the plan's own (opening another plan
  // replaces the draft in this same store, and one plan's stop year says nothing about the other's).
  let settledDate: { readonly outcome: DatesOutcome; readonly inputKey: string; readonly seed: number | undefined } | null = null

  /** One date search beside the plan's own, on an epoch already sent, so it stops nothing and the next recompute stops it. */
  const searchBeside = async (input: DateSearchInput, seed: number, epoch: number): Promise<SearchBeside> => {
    try {
      const res = dateSearchFromWire(await deps.client.engine.runDateSearch(input, seed, 'final', epoch))
      if (!res.ok) return { kind: 'failed' }
      return res.outcome.kind === 'cancelled' ? { kind: 'stopped' } : res.outcome.kind === 'dates' ? { kind: 'dates', outcome: res.outcome } : { kind: 'failed' }
    } catch (e) {
      return { kind: isEngineReset(e) ? 'stopped' : 'failed' }
    }
  }

  /** The plan every run reads ({@link ParamsBuilders.planOf}). `draft` itself is what is saved and edited. */
  const plan = (): ScenarioDraft => deps.builders.planOf?.(draft) ?? draft

  /** This plan's held final date: judges a solve already made, while a new date may be in the works. Undefined with
   *  none held, or with everyone retired. */
  const heldDate = (): DatesOutcome | undefined =>
    settledDate !== null && settledDate.seed === draft.seed && plan().people.some((p) => p.workStatus === 'working') ? settledDate.outcome : undefined

  /** The held date only where it was figured on the draft's inputs as they stand now: what a NEW solve may run on. */
  const currentDate = (): DatesOutcome | undefined => {
    const held = heldDate()
    if (held === undefined) return undefined
    const input = deps.builders.buildDateInput(plan())
    return input !== null && runKey('date', input) === settledDate!.inputKey ? held : undefined
  }

  const listeners = new Set<() => void>()
  let snapshot: MemoryModelSnapshot = {
    draft,
    answer,
    solve: solveAnswer,
    spend: spendAnswer,
    refiguring,
    runningInWorker: deps.client.runningInWorker,
  }

  const notify = () => {
    const held = heldDate()
    snapshot = {
      draft,
      answer,
      solve: solveAnswer,
      spend: spendAnswer,
      refiguring,
      ...(held !== undefined ? { heldDate: held } : {}),
      runningInWorker: deps.client.runningInWorker,
    }
    for (const l of listeners) l()
  }

  /** KTD4's one derivation: the newest dispatch is unsettled and the shown answer is not its inputs
   *  (a keyless shown arm has no inputs, so it never is). Off over `idle` and `pending`. */
  const deriveRefiguring = (): boolean => {
    if (newestSettled) return false
    switch (answer.kind) {
      case 'headline':
      case 'date':
        return answer.inputKey !== newestKey
      case 'inputs-incomplete':
      case 'compute-error':
        return true
      case 'idle':
      case 'pending':
        return false
    }
  }

  /** Re-derive the flag; true when it moved (the caller owes a notify). */
  const refreshRefiguring = (): boolean => {
    const next = deriveRefiguring()
    const moved = next !== refiguring
    refiguring = next
    return moved
  }

  /** Mark the newest dispatch: a real dispatch passes `settled: false`; the same-input settle and the
   *  builder-null demotion pass `true` (KTD3, KTD4). */
  const markNewest = (epoch: number, key: string | null, settled: boolean): void => {
    newestEpoch = epoch
    newestKey = key
    newestSettled = settled
  }

  /**
   * Hold a check of the pick's own dates where one is owed: a finished pick beside this plan's settled final date, and no
   * check held for that date yet. Mutates `solveAnswer`; returns the run to send, if one is needed. A pick that IS the
   * plan today has the plan's own dates and needs none.
   *
   * It runs on the store's CURRENT epoch, never a new one: a new one sent to the worker would cancel the plan's own date
   * run. The next real recompute raises the worker's epoch past it, and that is what stops it.
   */
  const holdWinnerDates = (): (() => Promise<void>) | undefined => {
    const build = deps.builders.buildWinnerDateInput
    // On the main thread half a minute of work would freeze the page, so there is no check there.
    if (build === undefined || !deps.client.runningInWorker) return undefined
    if (solveAnswer.kind !== 'committed' || solveAnswer.payload.kind !== 'recommended') return undefined
    // An edit not yet sent to the engine leaves the old date on screen looking settled: `currentDate` sees past it.
    const planDates = currentDate()
    if (planDates === undefined || answer.kind !== 'date' || answer.tier !== 'final' || refiguring) return undefined
    const planKey = answer.inputKey
    if (solveAnswer.winnerDates?.planKey === planKey) return undefined
    const input = build(plan(), solveAnswer.payload.winner)
    // They typed their stops, so no strategy moves the year and there is nothing to check.
    if (input?.typedFirstStop !== undefined) return undefined
    if (input === null) {
      solveAnswer = { ...solveAnswer, winnerDates: { planKey, state: 'failed' } }
      return undefined
    }
    if (runKey('date', input) === planKey) {
      solveAnswer = { ...solveAnswer, winnerDates: { planKey, state: 'checked', outcome: planDates } }
      return undefined
    }
    const held: WinnerDates = { planKey, state: 'checking' }
    solveAnswer = { ...solveAnswer, winnerDates: held }
    const seed = planDates.seed
    const epoch = dispatchedEpoch
    return async () => {
      const res = await searchBeside(input, seed, epoch)
      const landed: WinnerDates | null =
        res.kind === 'stopped' ? null : res.kind === 'dates' ? { planKey, state: 'checked', outcome: res.outcome } : { planKey, state: 'failed' }
      // Only the check still held may land: a pick gone out of date, or a check for a newer answer, has replaced it.
      if (solveAnswer.kind !== 'committed' || solveAnswer.winnerDates !== held) return
      if (landed !== null) {
        solveAnswer = { ...solveAnswer, winnerDates: landed }
        notify()
        return
      }
      // Stopped before it finished: forget it, and ask again if the plan's date still stands. If it does not, its next
      // final date asks.
      const { winnerDates: _stopped, ...unchecked } = solveAnswer
      solveAnswer = unchecked
      notifyAndCheck()
    }
  }

  /** The notify of every place a pick can come to stand beside a settled date. The check is held before the screens hear,
   *  so none shows the pick unchecked for a frame, and sent after, behind whatever runs they ask for. */
  const notifyAndCheck = (): void => {
    const send = holdWinnerDates()
    notify()
    void send?.()
  }

  /** A run that returns HELD (a cancelled sweep, an engine reset) commits nothing; when it was the
   *  newest dispatch, nothing is in flight for the household's latest inputs any more, so the flag
   *  clears (KTD4). Notifies only when the flag moved. */
  const settleHeld = (epoch: number): void => {
    if (epoch !== newestEpoch || newestSettled) return
    newestSettled = true
    if (refreshRefiguring()) notify()
  }

  const ensureSeed = (): number => {
    if (draft.seed === undefined) {
      draft = { ...draft, seed: mintSeed() } // minted ONCE; persisted unchanged at Save
    }
    return draft.seed!
  }

  const commit = (epoch: number, next: ModelAnswer): void => {
    if (epoch <= committedEpoch) return // stale — discard unrendered (f)
    // W9-R7 (KTD3) — beside the epoch guard: a keyed arm commits only when it was built from the
    // NEWEST inputs. An older run on the same inputs may still land (a provisional while its own
    // final runs, the straddling pair's final built after the edit); a run on replaced inputs never
    // does. The keyless arms commit as before.
    if ((next.kind === 'headline' || next.kind === 'date') && next.inputKey !== newestKey) return
    committedEpoch = epoch
    if (epoch === newestEpoch) newestSettled = true
    if (next.kind === 'headline' || next.kind === 'date') everResolved = true
    // A new answer's clause is unsized until ITS spend solve lands — the previous answer's figure
    // must never ride the new sentence (a resolve for an older commit is dropped by the epoch guard).
    spendAnswer = { kind: 'idle' }
    answer = next
    // The flag re-derives INSIDE the commit, before its single notify (KTD4, the burned/017 rule): no listener sees the
    // new answer beside the old flag.
    refreshRefiguring()
    // A final date can move the stop year with no edit behind it, so the solve is judged again here, before the single
    // notify: no listener sees the old pick beside a date it was not solved at.
    if (next.kind === 'date' && next.tier === 'final') {
      settledDate = next.outcome.kind === 'dates' ? { outcome: next.outcome, inputKey: next.inputKey, seed: next.outcome.seed } : null
      rejudgeSolve()
    }
    notifyAndCheck()
  }

  /** Cancel an in-flight spend solve (worker-side, between probes). The spend solve always runs on the
   *  spine worker; on the single-worker path (`poolSizeFor` 0 — ≤ 3 logical cores — or a pooled solve's
   *  one retry after a pool death) the recommendation beat would queue behind it there (council
   *  wf_faa1af2d-052: the second beat never queues behind it). A pooled solve runs on its own lane
   *  (engineClient.ts `runPooledSolve`) and would not, but the store cannot see which path a solve takes,
   *  so the cancel stays unconditional. The clause falls back to figure-less (never wrong, just unsized). */
  const cancelSpend = (): void => {
    if (spendAnswer.kind !== 'pending') return
    void deps.client.engine.setLatestSpendEpoch(++spendEpoch).catch(() => {})
    spendAnswer = { kind: 'idle' }
  }

  /** Size the committed spine answer's clause with the REAL spend solve (spendSolve.ts). Dispatched
   *  only after a FINAL spine commit, only in a worker (a seconds-long solve would freeze the main-thread
   *  fallback), only when the engine reads a magnitude (room / trim) and no budget governs spending.
   *  Every resolve is dropped unless it still belongs to the committed answer AND the newest dispatch. */
  const dispatchSpend = async (forEpoch: number, params: SimulationParams, seed: number): Promise<void> => {
    const my = ++spendEpoch
    spendAnswer = { kind: 'pending' }
    notify()
    let next: SpendAnswer = { kind: 'idle' }
    try {
      const wire = await deps.client.engine.runSpendSolve(params, seed, forEpoch, my)
      if (wire.kind === 'spend-solve' && wire.outcome.kind !== 'cancelled') next = { kind: 'resolved', outcome: wire.outcome }
    } catch {
      // a reset / dead worker: the clause stays figure-less (held below like every other resolve)
    }
    if (my !== spendEpoch || forEpoch !== committedEpoch) return
    spendAnswer = next
    notify()
  }

  // U15 §S5 (5) — the solve channel's commit-if-newer (mirrors `commit`'s epoch discard, on the
  // solve's OWN epoch pair). THE LAW: every rendered solve-lane state EXCEPT pending advances the
  // committed epoch through this commitSolve (blocked, committed, compute-error alike — a blocked
  // transition is still epoch-gated: an OLDER worker RESOLVE races a NEWER local blocked/committed
  // transition, and committing the stale resolve OVER the newer state is exactly the bug the epoch
  // pair closes). `pending` is the sole exception: it does not advance the committed epoch, it MARKS
  // the newest dispatch (solveDispatchedEpoch), and the resolve path additionally HOLDS unless its
  // own epoch IS that newest dispatch (the epoch pair carries the whole discipline; the edit-time
  // kill in `update()` advances it BEFORE it resets the worker, which is what holds the killed
  // dispatch's rejection).
  const commitSolve = (epoch: number, next: SolveAnswer): void => {
    // The UNCONDITIONAL commit-epoch guard (§S6 — cancel.ts's pure seam): a resolved solve commits
    // ONLY if strictly newer than the last committed. A superseded solve NEVER renders, whatever its
    // speed (the Act-2 request-epoch discipline extended to the solve lane).
    if (!shouldCommitSolve(epoch, solveCommittedEpoch)) return
    solveCommittedEpoch = epoch
    solveAnswer = next
    notifyAndCheck()
  }

  // U16 §S1 — the solve-run fingerprint of a dispatched request (its whole ranking-affecting input
  // set; see solverRunFingerprint's header for the fail-closed scope). Computed store-side from the
  // SAME request handed to the worker, so the committed identity and every fresh diff share one
  // definition (never a re-typed subset).
  const fingerprintOf = (request: SolveRequest): SolverRunFingerprint =>
    solverRunFingerprint(request.base, request.candidates, request.ranking, {
      seedA: request.seedA,
      tieTolerance: request.tieTolerance,
    })

  // The CURRENT draft's solve fingerprint, or null when the draft can no longer build a solve
  // request (a defaulted bucket / a removed required fact — itself an invalidation). Built through
  // the SAME injected builder dispatchSolve uses, so the fresh identity is never a bespoke
  // re-derivation of the run. With someone still working it is judged at the HELD stop year, so a
  // pick stands while an edit's new date is worked out; the final date judges it again (`commit`).
  const currentDraftFingerprint = (goal?: RecommendationGoal): SolverRunFingerprint | null => {
    const build = deps.builders.buildSolveDispatch
    if (build === undefined) return null
    const request = build(goal === undefined ? plan() : { ...plan(), chosenGoal: goal }, heldDate())
    return typeof request === 'string' ? null : fingerprintOf(request)
  }

  // §S1 INVALIDATION: demote a COMMITTED solve whose fingerprint no longer matches the current
  // draft to the structured `stale` state. Only the committed arm demotes; a null fresh fingerprint
  // (the draft can't build a run any more) is itself a change. Mutates `solveAnswer` in place — the
  // caller owns the notify. Returns true iff it demoted. It NEVER dispatches: re-solving is invited,
  // never stormed on a draft edit (the planted auto-re-solve mutant re-dispatches here, which the
  // no-auto-resolve test forbids).
  // THE ONE "did the ranking inputs move?" compare, shared by the committed demotion, the edit-time
  // kill and the resolve-time guard — a null fresh fingerprint (the draft can no longer build a run)
  // is itself a move. Three sites, one derivation.
  const fingerprintMoved = (against: SolverRunFingerprint): boolean => {
    const fresh = currentDraftFingerprint()
    return fresh === null || fresh !== against
  }
  const STALE_SOLVE: SolveAnswer = { kind: 'stale', label: 'inputs-changed' }

  const invalidateStaleSolve = (): boolean => {
    if (solveAnswer.kind !== 'committed') return false
    if (!fingerprintMoved(solveAnswer.fingerprint)) return false
    solveAnswer = STALE_SOLVE
    return true
  }

  // The blocked BUILDER-REFUSAL states are SELF-HEALING (the steer-seed increment; insight-100 —
  // both steer notes PROMISE "once fixed, this can run", and a promise without its mechanism is
  // the F2 class): an edit, or a final date landing, re-derives the gap through the SAME injected
  // builder, on the date a dispatch would use now. A now-buildable draft demotes blocked → idle (the
  // invite door RETURNS structurally — never a dead note over a fixed household); a different refusal
  // re-lands so the note tells the CURRENT truth (a facts-fix on a no-pretax household moves
  // spine-unready → no-pretax, never a stale story). goal-unset stays (its steer is the invite door
  // itself, and the goal is not a builder input). Direct mutation like invalidateStaleSolve — epochs
  // untouched (the blocked commit already out-epochs any stale in-flight; a NEW dispatch mints
  // higher); the caller owns the notify. NEVER an auto-re-solve.
  const healBlockedSolve = (): void => {
    if (solveAnswer.kind !== 'blocked' || solveAnswer.gap === 'goal-unset') return
    const build = deps.builders.buildSolveDispatch
    if (build === undefined) return
    // Mirror dispatchSolve's own precedence: a cleared goal is the goal-unset gap (the invite
    // + picker steer — invitable), never a builder reason for a question the builder doesn't own.
    const fresh: SolveRequest | SolvePreconditionGap =
      draft.chosenGoal === undefined ? 'goal-unset' : build(plan(), currentDate())
    if (typeof fresh !== 'string') solveAnswer = { kind: 'idle' }
    else if (fresh !== solveAnswer.gap) solveAnswer = { kind: 'blocked', gap: fresh, label: fresh }
  }

  /** The solve judged again because the held date moved, not the draft; the caller owns the notify. A pending run
   *  solving at a stop that has since moved goes stale by its epoch alone, which holds its late result. No engine reset
   *  here: that would also reject every what-if run in flight, for a run nobody edited. The old run finishes unread. */
  const rejudgeSolve = (): void => {
    if (solveAnswer.kind === 'pending' && fingerprintMoved(solveAnswer.fingerprint)) {
      solveCommittedEpoch = ++solveDispatchedEpoch
      solveAnswer = STALE_SOLVE
    }
    invalidateStaleSolve()
    healBlockedSolve()
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    getSnapshot: () => snapshot,

    searchDateBeside: (input, seed) => (deps.client.runningInWorker ? searchBeside(input, seed, dispatchedEpoch) : Promise.resolve({ kind: 'failed' })),

    update(mutate) {
      draft = mutate(draft)
      // §S6 — THE EDIT-TIME KILL (2026-09-03, the register's *The solve lane…*). A fingerprint-moving
      // edit while a solve is PENDING supersedes the run. The worker's runSolve is ONE synchronous
      // call (the solver's generator steps, 7e0365c1, are driven to completion inside it with no
      // event-loop yield; the cooperative seam's predicate cannot even cross the wire), so the
      // superseded solve would keep the ONE worker for its remaining minutes while THIS edit's own
      // recompute queued behind it — and would resolve into `stale` anyway (the pending-during-edit
      // guard). Demote NOW through commitSolve, minting through `++solveDispatchedEpoch`: the killed
      // dispatch's rejection (and, on the main-thread fallback, its late resolve) is then held by BOTH
      // guards — dispatchSolve's `epoch !== solveDispatchedEpoch` and commitSolve's committed-epoch
      // compare — and, the part that is LOAD-BEARING, the dispatched epoch stays monotonic PAST the
      // stale commit, so the household's next re-invite mints strictly above it (a `+ 1` commit
      // without the advance would collide the next dispatch with the committed epoch and discard
      // that solve forever — pinned). Then reset the worker so the recompute that follows this edit
      // lands in seconds, not minutes. (That starvation is the SINGLE-WORKER case: `poolSizeFor` → 0
      // under 4 logical cores, or the pooled lane's one single-thread retry after a pool death. On the
      // default pooled lane — 225d8da4, engineClient.ts `runPooledSolve` — the solve never occupies
      // the spine worker and the recompute never queued behind it; there the reset's job is to kill
      // the superseded lane: `reset()` kills every pooled run first with `EngineResetError` and no
      // retry, so a stale run neither commits nor keeps burning cores.) The spine reset is SEQUENTIAL
      // (one spine worker at a time — U16 §S1's ruling in letter and rationale, amended for the solve
      // lane alone by the pool, 225d8da4; its premise "the spine lane never starves" was scoped to the
      // FIRST beat, and the U15 profile's 72 s solve is the measured starvation the ruling named as its
      // trigger). THE TRADE, decided: the kill is one-way — an edit that is then
      // reverted has still destroyed the run (the resolve-time compare would have kept it), and the
      // household re-invites through the stale card's own door; minutes of a frozen headline were the
      // worse sin. A non-fingerprint edit leaves the solve running. Never an auto-re-solve.
      if (solveAnswer.kind === 'pending' && fingerprintMoved(solveAnswer.fingerprint)) {
        commitSolve(++solveDispatchedEpoch, STALE_SOLVE)
        deps.client.reset()
      }
      // §S1 invalidation: a draft edit that changes the solver-run fingerprint demotes a committed
      // recommendation to `stale` — never a stale rec rendered as current, and NEVER an auto-re-solve
      // (re-solving is invited, not stormed). A no-op for every non-committed solve state.
      invalidateStaleSolve()
      healBlockedSolve()
      notify()
    },

    async recompute(tier: DateSearchTier = 'provisional'): Promise<boolean> {
      const runs = plan()
      const anyWorking = runs.people.some((p) => p.workStatus === 'working')
      const allStatusesAnswered = runs.people.every((p) => p.workStatus !== undefined)
      // Work-status is THE router: unanswered, nothing is built and nothing runs, and the answer is
      // `inputs-incomplete` like any other owed fact (2026-12-19: setup's Complete now opens the plan
      // past a blank one, and `idle` there read as an answer on its way for good).

      // Build BEFORE any state change: builder-null = intake-domain
      // incompleteness (`missingRequiredFacts`, the ONE authority — U12 widened
      // it to not-validly-present, so a zeroed spend lands here too). HOLDING a
      // stale confident verdict is the cardinal sin the F9 veto named (a
      // cleared-or-zeroed spend must never keep "over-funded" on screen) —
      // demote to `inputs-incomplete`. The epoch mint + worker-side cancel keep
      // an older in-flight sweep from landing OVER the demotion.
      //
      // BEFORE THE FIRST ANSWER TOO (2026-12-09, the W withhold's review). This
      // branch used to leave a never-resolved model `idle`, for the walk's
      // mid-intake strip; the walk left at RC14 and setup sends no recompute, so
      // every caller now stands in the workspace, whose table pages read `idle`
      // as "an answer is on its way". A plan saved with a fact still owed (the
      // working-year cost, since council wf_4e81f0de-84e) and reopened never
      // gets a first answer: Snapshot's tiles and Cash Flows said "Being worked
      // out…" for good beside "Still needed". `inputs-incomplete` is the store
      // recording the intake authority's verdict (the header), whenever it is
      // asked.
      const input = allStatusesAnswered && anyWorking ? deps.builders.buildDateInput(runs) : null
      const params = allStatusesAnswered && !anyWorking ? deps.builders.buildSpineParams(runs) : null
      if (anyWorking ? input === null : params === null) {
        const epoch = ++dispatchedEpoch
        // The demotion is the newest dispatch, settled at once and keyless (KTD4), so an older run
        // resolving after it can neither commit (no key matches null) nor raise the flag.
        markNewest(epoch, null, true)
        void deps.client.engine.setLatestEpoch(epoch).catch(() => {}) // best-effort cancel signal (see below)
        commit(epoch, { kind: 'inputs-incomplete' })
        return true
      }

      // W9-R7 — the run's identity, from the BUILT input and before any await (KTD2; insight 030: a
      // value read across an await is a stale view). `builtFrom` is the draft these builders saw,
      // captured before `ensureSeed` swaps the draft object on a first run (KTD1).
      const builtFrom = runs
      const key = anyWorking ? runKey('date', input!) : runKey('spine', params!)

      // THE SAME-INPUT SETTLE (KTD3): the built input is the shown answer's own and the tier is no
      // higher than the shown one's — a blur that changed nothing, a label or display-only edit, the
      // A→B→A revert. No engine run: it becomes the newest dispatch (so nothing built from other
      // inputs can commit after it), refreshes the shown arm's draft to the live one in place (the
      // same key, so only fields the engine never reads differ), settles at once and notifies once.
      // It never goes through `commit`: the committed epoch, the shown answer (its display triple is
      // read from it, raw) and the spend lane all stay (a sized spend clause still describes this very
      // answer). The worker-side cancel fires
      // only on the date route and only while a run on a DIFFERENT key is in flight (the A→B→A
      // revert: the worker drops B's sweep between candidates); a spine run is not cancellable, and
      // the newest-key test in `commit` already holds it off.
      if ((answer.kind === 'headline' || answer.kind === 'date') && answer.inputKey === key && TIER_RANK[tier] <= TIER_RANK[answer.tier]) {
        const differentInFlight = !newestSettled && newestKey !== key
        const epoch = ++dispatchedEpoch
        markNewest(epoch, key, true)
        if (anyWorking && differentInFlight) void deps.client.engine.setLatestEpoch(epoch).catch(() => {})
        answer = { ...answer, draft: builtFrom }
        refreshRefiguring()
        // The shown answer is this draft's from here on, so its held date is too: another plan opened with the very
        // same inputs brings its own seed, and no run is coming to hold a date for it.
        if (settledDate !== null && settledDate.inputKey === key && settledDate.seed !== draft.seed) {
          settledDate = { ...settledDate, seed: draft.seed }
          rejudgeSolve()
        }
        notifyAndCheck()
        return true
      }

      const epoch = ++dispatchedEpoch
      markNewest(epoch, key, false)
      // The cancel signal is route-INDEPENDENT (AT2, D1 review): bump the
      // worker-side epoch before ANY dispatch so a spine recompute ALSO cancels
      // an in-flight date sweep (FIFO on the same port), not only a date→date
      // supersession. ORDER IS LOAD-BEARING (C3 item (b)): this commit must reach
      // the worker before the next dispatch so an older sweep cancels between
      // candidates. Harmless + idempotent for the spine route (run() ignores it). Fire-and-forget,
      // so its rejection is swallowed HERE: a worker reset (or a dead worker) rejects it, and a void
      // promise must never surface as an unhandled rejection — it is a best-effort signal either way.
      void deps.client.engine.setLatestEpoch(epoch).catch(() => {})
      // `pending` exists only in the pre-first-resolve window; once anything has committed we hold
      // the last answer visible (no re-blank). The flag rises here when this run's inputs are not the
      // shown answer's (KTD4) — one notify covers both moves, and none when neither moved. A model that
      // has never resolved and stands at `inputs-incomplete` (a plan opened with a fact owed, the fact
      // now given) is in that window too: its first run shows `pending`, never "the table needs the
      // same facts" over a draft that owes none. After a first answer, a demoted model keeps
      // `inputs-incomplete` with the flag up while its repair run computes, as before.
      const wasIdle = answer.kind === 'idle' || (answer.kind === 'inputs-incomplete' && !everResolved)
      if (wasIdle) answer = { kind: 'pending' }
      if (refreshRefiguring() || wasIdle) notify()

      try {
        if (anyWorking) {
          const seed = ensureSeed()
          const wire = await deps.client.engine.runDateSearch(input!, seed, tier, epoch)
          const res = dateSearchFromWire(wire)
          // A superseded sweep resolves `cancelled` — HOLD the prior answer, never
          // commit it: committing renders AnswerStrip's null arm → a blanked strip
          // until the newer epoch lands (the no-re-blank contract, AC1/D1 review).
          if (res.ok && res.outcome.kind === 'cancelled') {
            settleHeld(epoch)
            return false
          }
          commit(
            epoch,
            res.ok
              ? { kind: 'date', outcome: res.outcome, tier, draft: builtFrom, inputKey: key }
              : { kind: 'compute-error', reason: res.reason },
          )
          return epoch === newestEpoch
        } else {
          const seed = ensureSeed()
          // The spine headline run opts into the per-year percentile fan (the U6/U7 band INPUT), the
          // U7 survivor-conditioned surface (the "as the survivor" reading), AND the U11 per-year
          // healthcare readout (the Healthcare sheet's series — emitted only when the overlay prices
          // healthcare; absence is the honest categorical-door shape). All three are byte-identical
          // to an opted-out run on the headline statistics (the reduce-to-spine guard) — they only
          // OBSERVE. The date route deliberately requests NONE (its many sweep candidates would blow
          // the wire payload; and it renders a timing claim, not a joint-solvency verdict).
          const wire = await deps.client.engine.run(params!, seed, { bandFan: true, survivorConditioned: true, healthReadout: true })
          const res = fromWire(wire)
          commit(
            epoch,
            res.ok
              ? { kind: 'headline', result: res.result, tier, draft: builtFrom, inputKey: key }
              : { kind: 'compute-error', reason: res.reason },
          )
          // The clause's REAL figure (the spend lane) — after the FINAL commit only, and only when
          // this commit is the one standing (a stale resolve was discarded by `commit` above).
          const d = res.ok ? res.result.dollar.direction : null
          if (
            tier === 'final' &&
            committedEpoch === epoch &&
            deps.client.runningInWorker &&
            (d === 'room' || d === 'trim') &&
            params!.budget === undefined
          ) {
            void dispatchSpend(epoch, params!, seed)
          }
          return epoch === newestEpoch
        }
      } catch (e) {
        // A RESET — this run was killed by the household's own edit (`update()` → `client.reset()`)
        // — HOLDS the prior answer (the no-re-blank contract): the killed run described a superseded
        // draft, and this lane's next dispatch carries the edit. On the Result screen every update is
        // paired with its recompute (recomputeBoth / recompute('final')); in the intake the next
        // question-commit advance recomputes (flow.tsx) — the strip's existing cadence, no worse than
        // the not-yet-recomputed edit it already tolerates between advances. Never a compute-error
        // render for a run the household killed. Any OTHER rejection (a dead worker, a clone
        // failure) is the calm compute-error mode — never an uncaught rejection into the UI.
        if (isEngineReset(e)) {
          settleHeld(epoch)
          return false
        }
        commit(epoch, { kind: 'compute-error', reason: 'engine-unavailable' })
        return epoch === newestEpoch
      }
    },

    async dispatchSolve(): Promise<void> {
      // No solve builder wired (P2/P3 models) ⇒ the second beat is not reachable; stay idle.
      const build = deps.builders.buildSolveDispatch
      if (build === undefined) return

      // PRECONDITION 1 — the chosen goal (§S5 (3); docs/plans/4-recommendation.md, the
      // "A chosen Tier-2 goal" bullet). Read the draft DIRECTLY so the gap is precise
      // (`goal-unset` ⇒ U16 presents the GoalPicker first). The solve is never dispatched while
      // unset — no Tier-1-only tie-break is crowned as advice (burned/062).
      if (draft.chosenGoal === undefined) {
        // A LOCAL decision, but epoch-gated all the same: mint the newest solve epoch and commit
        // through commitSolve, so a stale in-flight resolve (an older dispatch still pending
        // worker-side) is discarded by the commit-epoch guard instead of landing OVER this blocked
        // state (no worker-side cancel on the solve lane — the epoch pair carries the discipline).
        const epoch = ++solveDispatchedEpoch
        commitSolve(epoch, { kind: 'blocked', gap: 'goal-unset', label: 'goal-unset' })
        return
      }

      // PRECONDITION 2 — the builder's TYPED refusal (docs/plans/4-recommendation.md, the
      // "Per-account buckets" bullet; the steer-seed increment): the injected builder names WHICH
      // precondition failed (`no-pretax` / `no-roth-years` / `spine-unready`) instead of the old one-size null. An
      // unbuildable draft is a silent measurement, the calm-but-wrong shape — refuse with the TRUE
      // reason, never solve on it and never mis-name the gap.
      // With someone still working, the date it stops at must be final AND figured on these very inputs; a held date
      // an edit has moved past is withheld, and the builder refuses without one.
      const dateOutcome = currentDate()
      const request = build(plan(), dateOutcome)
      if (typeof request === 'string') {
        // Epoch-gated for the same reason as goal-unset above: mint + commit so a stale in-flight
        // resolve is discarded rather than rendered over this blocked state.
        const epoch = ++solveDispatchedEpoch
        commitSolve(epoch, { kind: 'blocked', gap: request, label: request })
        return
      }

      // RECOMMEND-SECOND ORDERING (§S1): the solve DISPATCHES only after the spine beat has
      // committed — the spine lane never starves behind the solve (on the single-worker path they
      // share one worker; the pooled lane, 225d8da4, runs beside the spine). Source-binds to
      // `everResolved` (raised by the first committed headline or date), never a bespoke ordering mirror.
      // Belt-and-suspenders behind the UI (the affordance lives in the doors region, shown only
      // post-spine-commit): a no-op keeps the solve channel dormant until the first beat lands. NOT
      // a `blocked` arm — the two blocked states name USER preconditions (goal / buckets); this is a
      // structural ordering guard, not a user gap.
      if (!everResolved) return

      // Dispatch. Compute the run FINGERPRINT from the SAME request handed to the worker (§S1) so
      // the committed arm carries exactly what it solved on. Mint the epoch, render the pending
      // state, and commit-if-newer on resolve (a rapid re-invite discards the stale in-flight solve).
      // The oracle-cleared token is minted worker-side inside runSolve (it cannot cross the wire);
      // every payload arm is a NAMED bin (insight 092).
      const dispatchedFingerprint = fingerprintOf(request)
      const epoch = ++solveDispatchedEpoch
      // On the single-worker path (poolSize < 2, or the pool's one single-thread retry) the
      // recommendation shares the spine worker with the spend solve; on the pooled lane (225d8da4) it
      // runs beside it. Either way an in-flight spend solve yields to it (council wf_faa1af2d-052) —
      // the clause falls back to figure-less rather than delay the second beat.
      cancelSpend()
      const solvedAt = dateOutcome !== undefined ? { dateOutcome } : {}
      solveAnswer = { kind: 'pending', label: 'solving', fingerprint: dispatchedFingerprint, ...solvedAt }
      notify()
      try {
        const wire = await deps.client.engine.runSolve(request)
        const view = solveFromWire(wire)
        // A cooperatively-ABORTED solve (§S6) is a superseded run that bailed mid-flight — HOLD the
        // prior answer, never commit it (the date route's `cancelled` discipline: committing a
        // non-answer would blank the surface). The commit-epoch guard discards a stale result once a
        // NEWER solve has committed, but the newer one may still be in flight — so recognize the
        // aborted bin explicitly and hold. (Reachable only once the worker-epoch transport is wired —
        // the granularity call deferred to the profile, §S6 — but handled now so it is never rendered.)
        if (view.ok && view.payload.kind === 'aborted') return
        // HOLD unless this dispatch is still the latest. The epoch pair carries the whole discipline:
        // an OLDER solve resolving after a NEWER dispatch must not render its stale result over the
        // newer pending (the date route's cancelled-hold mirror), and — since the edit-time kill in
        // `update()` advances the epoch before it resets the worker — a KILLED dispatch's late resolve
        // (the main-thread fallback, which has no worker to reset) lands here and holds too. commitSolve's
        // own committed-epoch guard is defense-in-depth; this guard is load-bearing while the newer
        // dispatch is still PENDING (nothing committed yet).
        if (epoch !== solveDispatchedEpoch) return
        if (view.ok) {
          // PENDING-DURING-EDIT guard (§S1, the calm-but-wrong close) — DEFENSE-IN-DEPTH since the
          // §S6 edit-time kill in `update()`: a fingerprint-moving EDIT now demotes and out-epochs
          // this dispatch before it can resolve, so through `update()` this arm cannot fire. It stays
          // for the one path that bypasses the kill — the injected builder deriving a different
          // request for the SAME draft at resolve time than it did at dispatch (pinned with exactly
          // that builder): the just-computed rec would describe a superseded household, so commit
          // `stale`, never a rec for the old inputs shown as current for even one frame.
          commitSolve(
            epoch,
            fingerprintMoved(dispatchedFingerprint)
              ? STALE_SOLVE
              : { kind: 'committed', payload: view.payload, fingerprint: dispatchedFingerprint, ...solvedAt },
          )
        } else {
          commitSolve(epoch, { kind: 'compute-error', reason: view.reason })
        }
      } catch {
        // A rejected engine promise (worker death, clone failure) is the calm compute-error mode —
        // but still epoch-held: a superseded dispatch's rejection must not blank the newer pending.
        // The edit-time kill's own rejection (EngineResetError) lands here and is held by this same
        // guard — `update()` advanced the epoch before it reset the worker, so no reset-specific arm.
        if (epoch !== solveDispatchedEpoch) return
        commitSolve(epoch, { kind: 'compute-error', reason: 'engine-unavailable' })
      }
    },

    // Surfaced, never re-defined: the ONE fresh-fingerprint derivation lives at the closure above
    // (`:694-697` bans a re-typed subset). S5's trichotomy consumes it through this member.
    currentDraftFingerprint,
  }
}
