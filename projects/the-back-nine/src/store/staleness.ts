/**
 * P3·U13 — the per-surface staleness reader (council 2026-07-09, wf_a1ef7e25-64d; the
 * build spec is docs/plans/features/u13-build-spec.md).
 *
 * ONE pure comparator: the RAW-decoded persisted scenario vs the CURRENT build's stamp
 * producers, judged at an injected wall-clock epoch-day. PURE by construction — no clock
 * read inside (the caller injects `todayEpochDay`), so every arm is table-testable and the
 * report is deterministic for a given (vault, today) pair.
 *
 * THE READ-SOURCE LAW (the council's adopted red-team constraint (a)): this function is
 * handed the scenario AS DECODED AT UNLOCK — before `draftFromScenario` normalizes it and
 * long before any re-save re-stamps it. Reading a post-resave draft would compare fresh
 * stamps against fresh stamps and never fire (silent-stale = the sin); reading it after a
 * mid-session edit + save would cry wolf. IntakeApp captures the report ONCE at unlock and
 * carries it as UI state.
 *
 * THE HONESTY SPINE (Q1): when a clock here fires, the surface presents the CURRENT-vintage
 * recompute WITH a calm "assumptions updated since your save" note — never a silent
 * recompute, never a re-presentation of a number the current constants can no longer
 * reproduce. When NO clock fires, the persisted seed makes the recompute byte-identical to
 * the saved answer (CRN determinism) — the no-drift case IS the plan's byte-identity claim.
 * The exception no VINTAGE clock sees is an ENGINE-DOMAIN pricing change (`1c97f55d` re-priced
 * IRMAA ROSIER with every stamp equal) — the ENGINE-PRICING LEDGER (`src/engine/pricingVersion.ts`,
 * the `pricing` block below) is its disclosure, keyed on `savedAt` against each change's ship day.
 *
 * ABSENT-STAMP = NOT-APPLICABLE (plan §298): a pre-U13 vault lacks savedAt/taxVintageDetail/
 * dateVintage — those clocks stay quiet (no false stale on legacy vaults), and every
 * "~N years since your save" claim is SUPPRESSED rather than fabricated (never derived from
 * `startCalendarYear`, the plan's first year, which is not when it was saved).
 *
 * DELIBERATELY QUIET CLOCKS (documented, not forgotten):
 * - `acaVerifiedOn` is EXCLUDED from the healthcare moved-compare: a re-verify that
 *   confirms the SAME law is provenance, not drift — firing on it would stale every vault
 *   monthly (alarm-when-fine is a lie in the safe direction, still a lie). A real regime
 *   change moves `acaStatus`/`coverageYear`/the numbers, which DO fire.
 * - The RMD-age rule has NO derivable drift today: the banded table (70½/72/73/75,
 *   effectiveFrom 2033) is birth-date-keyed and STATIC in the constants, so a re-derivation
 *   under any wall-clock prices the identical rule. A change to the RULE ITSELF arrives as
 *   a new `legalBasis`/`taxYear` and fires the tax clock. (The plan's "RMD-age rule" clock
 *   is satisfied structurally, not by a boolean that can never be true.)
 * - The senior-bonus SUNSET CROSSING has NO clock — REMOVED by the U13 ultramode review
 *   (2026-07-09, wf_44cdf86d-b71; a dated supersession of the ratified spec's "derived
 *   note", whose premise the review refuted against source). The filed engine unit has
 *   since SHIPPED (same day, council-ratified): `taxCore.seniorBonusFor` now prices the
 *   bonus only in calendar years [effectiveFrom .. sunsetAfter], and the crossing is
 *   STILL not drift — the save already priced the calendar-deterministic sunset, so a
 *   post-2028 re-open recomputes byte-identical. A "rules changed since your save" note
 *   on a byte-identical recompute is alarm-when-fine — the same lie the acaVerifiedOn
 *   exclusion refuses. A real extension/repeal moves `legalBasis`/`taxYear` (and the
 *   symmetric shape pins on the window) and fires the tax clock.
 * - `contributionMoved` is ROUTE-GATED quiet for an all-retired household (same review):
 *   contribution limits enter the engine only through the accumulation overlay
 *   (simulate.ts gates `contributions` on it), so a decumulation-only household's answer is
 *   byte-identical under any CONTRIBUTION_YEAR — and the annual limit bump would otherwise
 *   fire a false "your date" note at essentially every returning retired household.
 * - An ENGINE-DOMAIN change has NO clock — a structural blind spot, named (the Medicare
 *   pricing unit's ultramode review, 2026-07-10, 3-lens convergence, voted real-but-
 *   immaterial): these clocks diff CONSTANT vintages (stamp fields), never whether the APP
 *   ITSELF started pricing something it previously didn't. A pre-unit all-65+ vault
 *   recomputes LOWER on return (Medicare now priced) with every stamp equal — no note.
 *   Held immaterial at ship: the installed base is ~zero (pre-launch, dev plants only) and
 *   the drift direction is CONSERVATIVE (the answer drops — never calm-but-wrong). The
 *   sanctioned mechanism WHEN a real installed base exists is a Q7 saved-era entry
 *   (`appDefaults.ts` — the add-only era map exists for exactly this class); any future
 *   engine-domain unit shipping against real vaults must mint one, not a new clock here.
 *   [SUPERSEDED 2026-09-26 — the ultramode review wf_d11fd151-d48, G1.1–G1.3: `1c97f55d`
 *   re-priced IRMAA for every saved Medicare-priced vault, ROSIER wherever a tier bites from
 *   bill 2028 (`42b078cf` re-priced it too), with every stamp equal; and a Q7 era entry
 *   cannot express an engine-domain change (it keys on the one survivor-ratio knob, exempts
 *   overriders, reads no exposure) — so the "mint a Q7 era entry" remedy above is WITHDRAWN.
 *   CLOSED 2026-09-27 by the engine-domain council (wf_bc99b1b1-f34, 8/10): the ENGINE-PRICING
 *   LEDGER — one code-side row per engine-code change, its families mapped onto the exposure
 *   reads below, a row crossed when `savedAt` predates its ship day (absent `savedAt` crosses
 *   every row; the ship day itself speaks namelessly). It feeds `anyStale` ONLY — a method
 *   change is never "the rules changed". Its parked residuals (a save by an OLD build after a
 *   ship day; a re-saved pre-flip vault's spending) are stated in `pricingVersion.ts`.]
 * TWO PREDICATES, NOT ONE (the review's hero-echo catch): `rulesMoved` = a clock whose
 * firing means the CURRENT recompute genuinely differs from the saved answer (the hero's
 * "Some rules changed — this answer uses today's" echo may only ride THAT); `anyStale` =
 * anything worth a line at the gate, which ALSO includes the budget window re-confirms —
 * calendar-passage prompts on a byte-identical recompute ("worth a look", never "rules
 * changed"). Collapsing them made a lapsed travel budget fire a false "rules changed"
 * claim on the magic-moment surface.
 *
 * ── U17 §S4 — THE EXPOSURE GATE (the three-way that lands ON the two-predicate split) ──────
 * A bare vintage compare answers "did the TABLE move?", never "did THIS household's answer
 * move?". Shipped defect (pilot-verified 2026-07-25): `reentryChrome.ts` pushed one healthcare
 * line off the OR-collapse of all seven healthcare clocks, so an all-65+ household — which
 * takes `buildOverlay`'s Medicare-only branch (`intakeMap.ts:1224-1227`), ships NO
 * `enrolledPremium`, and can therefore NEVER open the engine's ACA gate
 * (`taxOverlay.ts:4484-4489`: `acaTable !== undefined && enrolledThisYear > 0 && pre65 > 0`) —
 * was told "Health-coverage rules have been updated" on a moved `acaStatus` stamp. They price
 * ZERO ACA. That is insight 101 inverted: the warning described its poster child, not the
 * predicate's extension. And it was never only a copy bug — `healthcare.moved` fed `rulesMoved`,
 * which drives BOTH the standing hero echo AND `savedRecommendation.ts`'s conjunct 3, so the
 * same falsehood would have demoted a still-valid saved recommendation to 'rules-changed'.
 *
 * EVERY clock now lands in exactly ONE of three buckets:
 *   1. FIRED AND EXPOSED  ⇒ the clock NAMES itself, and counts toward `rulesMoved`.
 *   2. FIRED, NOT EXPOSED ⇒ SILENT. Their recompute is byte-identical, so BOTH "rules changed"
 *      and "worth a look" are false — it counts toward NEITHER predicate.
 *   3. FIRED, UNATTRIBUTABLE ⇒ AGGREGATE under ONE nameless sentence, counting toward
 *      `anyStale` ONLY. We cannot claim their answer moved; we also refuse to go silent on
 *      drift we cannot attribute (the opposite sin — a silent stale).
 *
 * THE GOVERNING RULE (pilot ruling 2026-07-25 — this SUPERSEDES the first cut's "no run-layer
 * reader ⇒ aggregate" heuristic, which measured the wrong thing):
 *
 *   A clock NAMES itself iff the household's run consumed the TABLE THE STAMP DATES, decided
 *   by a producer's-output read. Whether the STAMP FIELD ITSELF has an engine reader is
 *   IRRELEVANT — dating a table is exactly what a vintage marker is for.
 *   AGGREGATE only where exposure is genuinely UNDECIDABLE: no producer read can attribute it.
 *
 * WHAT THE WITHDRAWN HEURISTIC WOULD HAVE SHIPPED — a SILENT STALE, built while fixing an
 * over-alarm. It bucketed `irmaa-freeze` to the aggregate because `irmaaTopTierFrozenThrough`
 * has no engine reader. But `irmaa.value` IS engine-read (simulate.ts:2621; solveAnchor.ts:319,295;
 * taxOverlay.ts:3810; healthOverlay.ts:964 — `boundPartBPricingSchedule`, where the tier ladder's Part D
 * add-ons feed `buildPartBPricingSchedule`), and
 * `consumedConstants.ts:140` puts the ENTIRE `health.` family in the consumed set on
 * `healthcareEnabled === true`. This repo's own tripwire
 * (`irmaaTopTierReindex.tripwire.test.ts:36-47`) prescribes that the 2028 re-index "bump the
 * `irmaa` constant + its constants.shape pins, then move `topTierFrozenThrough` forward" — the
 * priced table and its marker move TOGETHER, by construction. Under the heuristic a returning
 * `?seed=retired` vault would then read `unattributed:['irmaa-freeze']`, `rulesMoved:false`, the
 * hero echo dark, and `savedRecommendation`'s conjunct 3 `current:true` — on a ranking priced
 * against superseded IRMAA brackets. The clincher: `taxVintageDetail.taxYear` has no engine
 * reader either, and nobody would argue `taxMoved` should be nameless.
 *
 * WHERE "EXPOSED" STOPS — the boundary that keeps this rule from sliding into a re-simulation.
 * Exposure answers "did this run READ that table?", NEVER "did that table CHANGE this household's
 * number?". The second question is only answerable by running the engine again under both
 * vintages, which is precisely the work this whole module exists to avoid — the report is a
 * worth-a-look signal taken once at unlock, not a diff of two simulations.
 *
 * The live example, so the next reader does not re-open it (a reviewer raised it, 2026-07-25):
 * `irmaa-freeze` names the Medicare line for EVERY healthcare-priced household, including one
 * whose MAGI never reaches the first IRMAA tier and who therefore pays no surcharge either way.
 * That is deliberate and it is NOT the withdrawn heuristic returning. The run reads the IRMAA
 * schedule (`taxOverlay.ts:3810`) whenever Medicare is priced — that is the exposure fact, and it
 * is decidable at this seam. Whether the tiers bite depends on where a stochastic MAGI path
 * lands across the whole horizon (RMDs grow, a conversion spikes it), which is not a property of
 * the household's inputs at all and cannot be read from any builder's output. Gating on it would
 * require the simulation. Direction of the residual: over-alarm on a "worth a look" line, which
 * is the side this module is allowed to err on — unlike a missed name, which is a silent stale.
 *
 * SO: what a clock DATES decides its family (see {@link HEALTHCARE_CLOCK_FAMILIES}), and the
 * family's exposure read decides its bucket. The aggregate keeps exactly one structural member
 * — the blend snapshot, whose MAX-across-all-rows stamp genuinely cannot be attributed to a
 * household (`tickerBlend.ts:1573-1577`) — plus the unbuildable-draft residual.
 *
 * EXPOSURE IS INJECTED, NEVER RE-DERIVED HERE. `src/store/**` cannot import intake (eslint
 * layer law), so this module cannot call the params builders — and a re-derivation of a
 * producer's INPUTS forks from the producer at its first early return (insights 080/081: the
 * age-keyed `medicareUnpriced` predicate silently lied the day `dateSearch` became a SECOND
 * producer of `healthcareEnabled`). The caller therefore hands us {@link StalenessExposure},
 * computed at the ui/intake seam off the run's OWN BUILT PARAMS (`src/ui/stalenessExposure.ts`).
 * This function stays PURE and layer-clean: exposure is a parameter, not an import.
 *
 * TWO MORE INJECTED FACTS, AND NEITHER IS EXPOSURE ({@link WorkingYearAnswerStaleness}). Whether
 * the household's own W answer has gone stale (the pay check's KTD21, `isWorkingYearCostStale`) and
 * whether its "saved" left-over answer has moved (build 2's R12) are intake predicates over the
 * draft, so they arrive as a parameter — their own, beside the exposure record, never fields on it:
 * each compares an answer with the figure it was given against, which says nothing about what the
 * run priced. Both feed `anyStale` only. The engine keeps using the last W given (R4), and credits
 * a moved left over under the smaller of the stored and live figures (R8), so neither is a rule
 * that moved.
 */
import type { BudgetCategory, CurrentScenario, OneTimeGift, OneTimeHomeSale, OneTimeInflow } from '@shared/model'
import { appDefaultEraFor, CURRENT_APP_DEFAULT_VERSION } from '@shared/appDefaults'
import { healthcareVintageStamp } from '@engine/constants/health'
import { taxVintageStamp } from '@engine/constants/tax'
import { stateTaxVintageStamp, stateProfileKey, type PricedState } from '@engine/constants/stateTax'
import { dateVintageStamp } from '@engine/constants'
import { newestBalanceDay } from './balanceDates'
import {
  ENGINE_PRICING_LEDGER,
  type PricingFamily,
  type PricingLedgerRow,
  type PricingReach,
} from '@engine/pricingVersion'

/** Which healthcare clock moved. U17 §S4 split the v1 single line into FAMILY-specific lines:
 *  the ACA family and the Medicare family name themselves separately, each behind its OWN
 *  exposure read. WHICH family (or families) a clock belongs to is decided by the table it
 *  DATES — see {@link HEALTHCARE_CLOCK_FAMILIES}, the one mapping. */
export type HealthcareClock =
  | 'coverage-year'
  | 'aca-status'
  | 'fpl-guideline'
  | 'irmaa-freeze'
  | 'part-b'
  | 'extras-typical'
  | 'part-b-trend'

/** The two priced healthcare rulebooks, each with its OWN exposure read and its OWN sentence, and the one non-health
 *  reader of a healthcare table: `ratedSpending`, spending fixed in the household's own dollars (a line priced at its own
 *  rate, or a loan, gap 4's U6), divided by the price path the Medicare cost-trend table carries (gap 4's leftover (c)). A
 *  clock may date one or more. */
export type HealthcareFamily = 'aca' | 'medicare' | 'ratedSpending'

/**
 * WHICH PRICED TABLE(S) EACH CLOCK DATES — the ONE mapping, read by BOTH the bucketing and the
 * per-family booleans the copy renders. Two properties make the whole class of "an alarm nothing
 * is allowed to explain" unrepresentable:
 *   · EXHAUSTIVE BY TYPE (`Record<HealthcareClock, …>`): a new clock with no row is a COMPILE
 *     error, not a silently unmapped clock that raises `rulesMoved` with no line beneath it.
 *   · NON-EMPTY BY TYPE (the `[F, ...F[]]` tuple): a row cannot be emptied to `[]`, which would
 *     make the "every read is unpriced" silence arm vacuously true and quietly kill a clock.
 *
 * THE SOURCE FOR EACH ROW:
 *   · `coverage-year` — `COVERAGE_YEAR` moves with the year's printed Part B premium, so it names
 *     Medicare. Never the marketplace (since 2026-12-24): a new marketplace year always brings a
 *     guideline row (`annualRoll.tripwire.test.ts` arm 2 requires one), whose own `fpl-guideline`
 *     clock names it on the day it lands. The 2027 rows landed on 2026-12-04 and this year moved on
 *     2026-12-24, so naming the marketplace here told a plan saved between of a change it already had.
 *   · `aca-status` / `fpl-guideline` — the marketplace rulebook (`acaEnhancedSubsidyStatus`,
 *     `federalPovertyGuidelines`), priced only where the engine's per-year ACA gate can open
 *     (`taxOverlay.ts:4484-4489`).
 *   · `irmaa-freeze` — dates the IRMAA schedule, which IS engine-read on every healthcare-priced
 *     run (see the header's ruling). Medicare, exactly like `part-b`.
 *   · `part-b` / `part-b-trend` / `extras-typical` — the Medicare cost figures.
 *   · `part-b-trend` also dates `ratedSpending`: the trend table carries the price path (`cpiGrowth` reads
 *     `medicareCostTrend`), and a spending line at its own rate or a loan's payment is divided by that path's growth
 *     (`priceFrame.ts`), so a new edition re-prices it on a run that prices no Medicare at all (the register's gap 4
 *     leftover (c); the loan since gap 4's U6).
 */
const HEALTHCARE_CLOCK_FAMILIES: Readonly<
  Record<HealthcareClock, readonly [HealthcareFamily, ...HealthcareFamily[]]>
> = {
  'coverage-year': ['medicare'],
  'aca-status': ['aca'],
  'fpl-guideline': ['aca'],
  'irmaa-freeze': ['medicare'],
  'part-b': ['medicare'],
  'extras-typical': ['medicare'],
  'part-b-trend': ['medicare', 'ratedSpending'],
}

/** A clock that fired but may only be spoken NAMELESSLY (bucket 3): the blend snapshot (whose
 *  MAX-across-rows stamp cannot be attributed even to a household that DOES read the table), the yield table's as-of
 *  date (the yearly yield build's KTD12, routed like the blend snapshot: the estimate's figures were updated), and
 *  any clock whose exposure read came back `'unknown'` — today only the unbuildable-draft
 *  residual, which is why the non-healthcare members appear here at all (`workingYears` is the
 *  pay check's U13 clock, the working-years table's stamp). */
export type UnattributedClock = HealthcareClock | 'blend' | 'tax' | 'contribution' | 'workingYears' | 'yieldTable'

/** One constant family's answer to "did the run THIS report describes actually PRICE it?" —
 *  a producer's-output read, computed by the caller from the run's own built params.
 *
 *  - `'priced'`   — PROVEN priced ⇒ bucket 1, the clock names itself and raises `rulesMoved`.
 *  - `'unpriced'` — PROVEN unpriced ⇒ bucket 2, SILENT (the recompute is byte-identical).
 *  - `'unknown'`  — not decidable for THIS household from a producer's output ⇒ bucket 3,
 *                   AGGREGATE. Reserved for the genuinely undecidable case, never a
 *                   convenience default: a caller that guesses here manufactures a nameless
 *                   line out of nothing. */
export type ExposureRead = 'priced' | 'unpriced' | 'unknown'

/**
 * What the run this report describes actually priced. Injected (see the header's layer note);
 * built ONLY from producer OUTPUT — never from ages, geography, or any other builder INPUT.
 */
export interface StalenessExposure {
  /** Did the run BUILD a tax overlay at all (`overlayBuiltForRun` — the route's own builder's
   *  `params.overlay !== undefined`)? This is the FEDERAL tax family's gate: `taxEnabled: true`
   *  is hardcoded on every built overlay (`intakeMap.ts:1173`) and `consumedConstants.ts:119`
   *  gates the whole `tax.` family on exactly that flag — so a run that took `buildOverlay`'s
   *  degenerate early return (`intakeMap.ts:1075-1081`: no accounts, no premium, no income —
   *  reachable today by a save-ready Social-Security-only household) re-prices NO tax constant
   *  and is byte-identical under any tax vintage.
   *
   *  ITS OWN BIT, NEVER INFERRED FROM `medicare` (insight 081's shape). The two are CORRELATED
   *  today — and only by an accident of the intake gate: `missingRequiredFacts` REQUIRES the
   *  marketplace quote pair for any household with a pre-65 member (`intakeMap.ts:409-416`), and
   *  an all-65+ household takes the Medicare-only branch, so EVERY save-ready built overlay
   *  happens to carry `healthcareEnabled`. That is a coincidence of two unrelated rules, not a
   *  law: it breaks the day a third overlay branch ships, or the day the quote pair becomes
   *  optional. Deriving the tax gate from it would then silence a real federal rulebook move —
   *  the exact recurrence insight 080 records. `OVERLAY_NO_HEALTH` in `staleness.test.ts` is the
   *  deliberately-hypothetical fixture that keeps this arm falsifiable while they still agree. */
  readonly overlayBuilt: ExposureRead
  /** Did the run price Medicare — i.e. did its built overlay carry `healthcareEnabled`? This
   *  is ALSO the "did it price ANY healthcare constant" read: `consumedConstants.ts:140` gates
   *  the whole `health.*` family on exactly that flag, so `medicare === 'unpriced'` proves NO
   *  field of the healthcare vintage stamp can describe a change to this household's answer. */
  readonly medicare: ExposureRead
  /** Did the run price the ACA discount in some year — the built overlay's `healthcareEnabled`
   *  AND a finite positive `enrolledPremium[t]` (the engine's own per-year gate, minus the
   *  `pre65 > 0` term already baked into the built stream). ACA pricing IMPLIES Medicare
   *  pricing (both need `healthcareEnabled`), so `'priced'` here with `medicare: 'unpriced'`
   *  is a structurally impossible pair. */
  readonly aca: ExposureRead
  /** Did the run's built overlay carry the ACCUMULATION construct — i.e. does any working
   *  owner actually contribute (`contributionsPricedForRun`)? The date route is NOT sufficient
   *  on its own: `dateSearch.ts:369` forces `accumulation` onto EVERY candidate, but it
   *  truncates the BASE overlay's streams, and `contributionStreamsFor` returns `{}` for a
   *  non-working owner (`intakeMap.ts:884-889`) — so a date-route household whose accounts all
   *  belong to the retired spouse carries EMPTY streams on every candidate and reads no
   *  contribution limit (`consumedConstants.ts:174` gates the `contributions.` family on the
   *  construct's presence; the limits are read only inside `contributionStreamsFor`, the per-year deposit
   *  ceiling and the §415(c) match trim, which never run for them). */
  readonly contributions: ExposureRead
  /** Does the run's stock weight READ the dated ticker-blend table (`blendTableReadForRun`)?
   *  `resolveBlend` (`intakeMap.ts:519`) consults it ONLY for an account whose ticker hits
   *  a row; an all-manual-blend household — or one whose portfolio totals $0, where
   *  `householdStockWeight` returns null and the run takes the inert `?? 0` — is PROVABLY
   *  inert under any `BLEND_SNAPSHOT_AS_OF` bump. `'priced'` still never NAMES itself (see
   *  `date.blendMoved`): it only earns the household a seat in the nameless aggregate. */
  readonly blend: ExposureRead
  /** Does the 2026-10-08 survivor-medical lean move THIS run's spend (`survivorMedicalLeanForRun` —
   *  the engine's own `survivorMedicalLeanMoves` over the run's BUILT params: budgetless ∧ couple ∧
   *  sampled ∧ entered OOP medical > 0 ∧ spend > 0 ∧ survivor ratio ≠ 1)? The ledger's `spending`
   *  family read (v11). `'unpriced'` is a PROOF that no budgetless survivor year moved — byte-identical
   *  with the field absent or 0, a single person or a budget; at ratio 1 unmoved up to one ulp when
   *  the entered medical carries cents (never a displayed figure) — never a convenience default. A
   *  ratio above 1 reads `'priced'`: refused when committed, yet a vault can carry one, and there the
   *  lean moves the spend the other way. An unbuildable draft reads `'unknown'` like every sibling. */
  readonly spending: ExposureRead
  /** Does the run carry spending fixed in the household's own dollars (`priceFramedSpendingForRun` — the built params'
   *  compiled budget holds a rated track, or the run carries loans, gap 4's U6)? Each is divided by the price path's
   *  growth, which the Medicare cost-trend table carries, so `part-b-trend` dates it too. `'unpriced'` is a PROOF of
   *  no rated track and no loan, and no more: it is not a proof that nothing outside Medicare reads the path. A
   *  Guardrails skip reads it every year (`simulate`'s skip frame, `framePriceStep`) and is not counted here; every
   *  save-ready plan prices Medicare, so the `part-b-trend` clock still names itself on such a plan, though its line says
   *  nothing of the rule. */
  readonly ratedSpending: ExposureRead
  /** Can the 2026-10-20 working-year tax floor move THIS run (`workingYearTaxForRun` — the engine's own
   *  `dateSearch.workingYearTaxReach` over every candidate the date search sweeps, on the no-death and
   *  every single-death timeline)? The ledger's ROW-LEVEL `reach: 'working-years'` read (v12): `'priced'`
   *  ⇔ some swept run carries a §7-clamped working year with outside income (pay, clamped ongoing
   *  taxable, or entered working-year investment income) AND a portfolio income channel (SS, a
   *  conversion, an RMD-age holder's pre-tax pool, a Medicare-enrolled member's premium draw).
   *  `'unpriced'` is a PROOF that every swept run is byte-identical with or without the floor — the
   *  whole spine route (no living worker, no construct) and an unreached date-route household alike.
   *  An unbuildable draft reads `'unknown'` like every sibling. ⚑ Since ledger v15 (2026-12-02, the yearly yield) a
   *  clamped year's taxable money is a portfolio income channel this read does not walk; it is not re-keyed on it (the
   *  plan's non-goal): v15 carries no reach qualifier, so the yield's reach is told through v15 itself, and v12's reach
   *  stays the floor's as it shipped. v37 (Medicare's surcharge income) reads this too: with what a working year costs, which
   *  every date plan carries, it is `'priced'` wherever someone works. */
  readonly workingYearTax: ExposureRead
  /** Can what lowers federal income, or North Carolina's own itemized list, lower this run's state tax
   *  (`stateDeductionsForRun`, the engine's own test over the built overlay)? The ledger's `reach: 'state-deductions'` read.
   *  `'unpriced'` is a PROOF that the row moved nothing here. */
  readonly stateDeductions: ExposureRead
  /** Does THIS plan split its first year at a 65th birthday (`firstYearSplitForRun`)? The ledger's `reach: 'first-year-65'` read
   *  (v35). On the date route, at some stop B9 tries: it may over-read a stop the answer does not use, never under-read. */
  readonly firstYear65: ExposureRead
  /** Does THIS run carry the pay check's W (`workingYearCostForRun` — the date route's window-top
   *  candidate lands `workingYearCostReal` on its rebuilt construct)? The working-years table
   *  (payroll tax, the earnings test) has exactly one reader, the W-keyed check (KTD1: a run without
   *  W never reads it), so this is the U13 clock's exposure read — the same producer the
   *  methodology row's arm reads (insights 080/081). `'unpriced'` is a PROOF: the household is on the
   *  spine, which never carries W (a date-route draft without W is unbuildable: W is a missing fact). An unbuildable draft reads `'unknown'`
   *  like every sibling. NOT the household's answer facts (the stale W, and build 2's moved left
   *  over): those ride `deriveStaleness`'s own `answers` argument ({@link WorkingYearAnswerStaleness}),
   *  because each compares an answer with the figure it was given against, never a table with a run. */
  readonly workingYearCost: ExposureRead
  /** Does THIS run read the yield table's figures (`yieldTableReadForRun`, the yearly yield build's KTD12)? `'priced'` when
   *  the profile producer lists an entered brokerage account with dollars resting on the estimate, or the built overlay
   *  carries a source that can build taxable money (required withdrawals on with pre-tax money, a taxable deposit stream,
   *  a saved left-over, a retired year's saved income, one-time money or an inherited IRA), all of which take the estimate. Over-including only
   *  over-discloses. `'unpriced'` is a PROOF: no tax-on profile rides, or every entered brokerage account is typed and
   *  nothing builds taxable money. An unbuildable draft reads `'unknown'` like every sibling. Read ONLY by the yield
   *  table's clock, which never names itself (the nameless aggregate, as the blend clock). */
  readonly yieldTable: ExposureRead
  /** Is anyone in THIS run paid Social Security (`socialSecurityForRun`: a benefit above $0 on the built run)? */
  readonly socialSecurity: ExposureRead
  /** Does THIS run hold a spousal part that turns on when it starts or on delayed credits (`spousalPartForRun`, the engine's
   *  own test over the built run's people)? The ledger's `reach: 'spousal-part'` read. `'unpriced'` is a PROOF: the row moved
   *  nothing for them, to the byte. */
  readonly spousalPart: ExposureRead
  /** Does THIS run hold cash in some year (`cashInRunFor`: the built run's own `cash` key)? `'unpriced'` is a PROOF: a run
   *  with no cash share grows as it always has, to the byte. */
  readonly cash: ExposureRead
  /** Can THIS run reach a first year alone where a check held back in December meets a year pay holds whole
   *  (`carriedCheckForRun`, the earnings test's own read)? The ledger's `reach: 'carried-check'` read; `'unpriced'` is a PROOF. */
  readonly carriedCheck: ExposureRead
  /** Could counting deaths before 65 move THIS run (`lifespansForRun`)? The `lifespans` family's read; `'unpriced'` is a PROOF. */
  readonly lifespans: ExposureRead
  /** The priced state code THIS run actually priced (`pricedStateForRun`'s built-overlay
   *  read), or `undefined` for a household whose run prices no state tax. Closes the state
   *  clock's former KNOWN QUIET LIMITATION — see the clock below. */
  readonly pricedState: PricedState | undefined
}

/**
 * THE ENGINE'S OWN PRICING — each ledger family's ONE exposure read (the engine-domain council,
 * 2026-09-27). Exhaustive by type: a new `PricingFamily` with no read is a COMPILE error, never a
 * silently unmapped family. Every read is a producer's-output read already on
 * {@link StalenessExposure} — never an age or geography re-derivation (insights 080/081/088; the
 * register's age-keyed "Medicare-enrolled in a bill year ≥ 2028" gate was STRUCK by the council).
 *  - `stateTax` answers per ROW: a change to NC's profile reaches only a run that priced NC. A run
 *    that priced no state is `'unpriced'`, unless the whole draft was unbuildable (`overlayBuilt`
 *    `'unknown'`), where no read can say which profile it would have priced.
 */
const PRICING_FAMILY_READS: Readonly<
  Record<PricingFamily, (e: StalenessExposure, row: PricingLedgerRow) => ExposureRead>
> = {
  tax: (e) => e.overlayBuilt,
  stateTax: (e, row) =>
    e.pricedState !== undefined
      ? row.states?.includes(e.pricedState) === true
        ? 'priced'
        : 'unpriced'
      : e.overlayBuilt === 'unknown'
        ? 'unknown'
        : 'unpriced',
  medicare: (e) => e.medicare,
  aca: (e) => e.aca,
  contributions: (e) => e.contributions,
  spending: (e) => e.spending,
  socialSecurity: (e) => e.socialSecurity,
  cash: (e) => e.cash,
  lifespans: (e) => e.lifespans,
}

/**
 * A row's REACH qualifier — each one exposure read (exhaustive by type, like the families above). It
 * gates EVERY family on the row: the row speaks to a household only where BOTH its family's read AND
 * its reach read allow (`narrowerRead`). The 2026-10-20 working-year tax floor (ledger v12) is the
 * first: its families are "your taxes" / "your state tax", but only a run that can reach a §7-clamped
 * working year moved — telling every retired household its taxes moved would be false.
 */
const PRICING_REACH_READS: Readonly<Record<PricingReach, (e: StalenessExposure) => ExposureRead>> = {
  'working-years': (e) => e.workingYearTax,
  'spousal-part': (e) => e.spousalPart,
  'state-deductions': (e) => e.stateDeductions,
  'first-year-65': (e) => e.firstYear65,
  'carried-check': (e) => e.carriedCheck,
}

/** The narrower of two exposure reads on ONE row: `'unpriced'` beats `'unknown'` beats `'priced'`. A
 *  proof of non-exposure on EITHER axis is a proof the row moved nothing for this household (silent);
 *  an undecidable axis with no such proof stays undecidable (the nameless hedge); only priced on both
 *  is a named claim. `narrowerRead(x, 'priced') === x`, so a row with no reach reads exactly as before. */
const narrowerRead = (a: ExposureRead, b: ExposureRead): ExposureRead =>
  a === 'unpriced' || b === 'unpriced' ? 'unpriced' : a === 'unknown' || b === 'unknown' ? 'unknown' : 'priced'

/** The ONE order the named families are spoken in — Medicare LAST (its phrase carries its own
 *  trailing clause), and Social Security and cash before the marketplace, or "the cost of" would speak for both.
 *  Exhaustive: every family appears exactly once (a shape test pins it). */
export const PRICING_FAMILY_ORDER: readonly PricingFamily[] = ['tax', 'stateTax', 'contributions', 'socialSecurity', 'lifespans', 'cash', 'aca', 'spending', 'medicare']

export interface ExpiredBudgetLine {
  /** Index into the persisted `budget` array (the re-confirm names the line). */
  readonly index: number
  readonly category: BudgetCategory
  /** The line's last active year as persisted (offset from the work-stop anchor). */
  readonly endYear: number
  /** The same boundary as a calendar year (`startCalendarYear + endYear`) — what the
   *  re-confirm quotes ("your travel budget was set to end in 2028 — is that still right?"). */
  readonly endCalendarYear: number
}

/** Which words an item's R15 flag takes (gap 5's U10, the review wf_efe2d165-3c0):
 *  - `gift`: if its money came, those balances hold it, and the item counts it twice (the item should be deleted).
 *  - `sale-open`: a home sale with money kept that may have closed before the save: the household says so on the item
 *    (R17), so its money counts once and its tax still counts. NEVER "delete": that would drop a tax still owed and take
 *    the sale off the list the two-year rule reads, both rosy.
 *  - `sale-tax`: a home sale counting $0 kept (saved closed, or open with $0 kept), dated before the save year: only its
 *    tax can count twice, if the balances were entered after it was paid. No remedy is offered yet (the register's gap 5
 *    entry). */
export type OneTimeFlagKind = 'gift' | 'sale-open' | 'sale-tax'

/** Gap 5's R15 (KTD11): one item dated in or before the calendar year the plan's balances were last saved; `inSaveYear`
 *  is the year itself. Its words are its {@link OneTimeFlagKind}. */
export interface OneTimeInflowAtOrBeforeSave {
  /** Index into the persisted `oneTimeInflows` list. */
  readonly index: number
  readonly id: string
  readonly year: number
  readonly inSaveYear: boolean
  readonly flag: OneTimeFlagKind
}

/** An item's flag kind, exhaustive over the item's kind (insight 147). The ONE rule the gate, the card and the drawer
 *  read (gap 5's U11: the card's and the drawer's sale words key on it, never on a compare of their own). A drawer passes
 *  its live form as `{ kind, closed, amountReal }`, so an unsaved answer flags as it would once saved. */
export function oneTimeFlagKind(
  item: Pick<OneTimeGift, 'kind'> | (Pick<OneTimeHomeSale, 'kind' | 'closed'> & { readonly amountReal: number | undefined }),
): OneTimeFlagKind {
  switch (item.kind) {
    case 'gift':
      return 'gift'
    case 'homeSale':
      return item.closed === true || item.amountReal === 0 ? 'sale-tax' : 'sale-open'
    default: {
      const _exhaustive: never = item
      return _exhaustive
    }
  }
}

/** Through which year each flag kind is flagged. A sale counting $0 kept is quiet in the save year itself: its money is
 *  not counted, and the tax on a year's gain is paid after that year ends, so nothing counts twice (KTD11). */
const FLAGGED_THROUGH_SAVE_YEAR: Readonly<Record<OneTimeFlagKind, (year: number, saveYear: number) => boolean>> = {
  gift: (year, saveYear) => year <= saveYear,
  'sale-open': (year, saveYear) => year <= saveYear,
  'sale-tax': (year, saveYear) => year < saveYear,
}

/** Is an item of this flag kind, dated `year`, flagged against balances saved in `saveYear` (R15)? */
export const oneTimeFlagged = (flag: OneTimeFlagKind, year: number, saveYear: number): boolean => FLAGGED_THROUGH_SAVE_YEAR[flag](year, saveYear)

/** The calendar year the plan's balances were last entered (gap 5's R15 and R17, one rule). Since schema version 29 each
 *  balance carries its own date, and the NEWEST one speaks: money dated in or before that year may already sit in a
 *  balance, so the newest flags the most, the careful side. A plan whose balances carry no date reads `savedAt`'s year,
 *  or its first year when never saved (a draft's balances are being entered in its first year). Never today's year:
 *  balances entered in 2026 and viewed in 2028 still predate money dated 2027. */
export function balancesSaveYear(
  scenario: Pick<CurrentScenario, 'savedAt' | 'startCalendarYear'> & { readonly enteredAccounts?: CurrentScenario['enteredAccounts'] },
): number {
  const newest = newestBalanceDay(scenario.enteredAccounts)
  if (newest !== undefined) return epochDayToCalendarYear(newest)
  return scenario.savedAt === undefined ? scenario.startCalendarYear : epochDayToCalendarYear(scenario.savedAt)
}

/** R15's flag: every item dated in or before `saveYear`, in list order. On both routes alike (an item is keyed by its
 *  calendar year on either), and beside, never inside, the budget's wall-clock check. A home sale counting $0 kept (the
 *  plan's U10, KTD11) is flagged only when dated before the save year ({@link FLAGGED_THROUGH_SAVE_YEAR}), so every flag
 *  here is a line the gate shows and `anyStale` counts exactly those. */
export function oneTimeInflowsAtOrBeforeSave(
  items: readonly OneTimeInflow[] | undefined,
  saveYear: number,
): readonly OneTimeInflowAtOrBeforeSave[] {
  return (items ?? []).flatMap((item, index) => {
    const flag = oneTimeFlagKind(item)
    return FLAGGED_THROUGH_SAVE_YEAR[flag](item.year, saveYear)
      ? [{ index, id: item.id, year: item.year, inSaveYear: item.year === saveYear, flag }]
      : []
  })
}

export interface StalenessReport {
  /** Wall-time since the save. `null` = no `savedAt` anchor (a pre-U13 vault) — every
   *  "since your save" claim is suppressed. Days clamp at 0 (a future stamp from clock
   *  skew never yields a negative claim). */
  readonly elapsed: { readonly days: number; readonly saveYear: number } | null
  /** The wall-clock calendar year of `todayEpochDay` (derived once — the calendar the
   *  budget windows compare against; independent of `savedAt`). SAME BASIS as the persisted
   *  `startCalendarYear`: the caller injects a LOCAL-calendar epoch-day (`currentEpochDay`),
   *  because the plan anchor was minted from the household's local year — mixing a UTC wall
   *  year against the local anchor expired budget windows a few hours early every Dec 31
   *  (the review's basis-mismatch catch). */
  readonly wallYear: number
  /** The spine verdict's clock: the app methodology defaults moved since the save AND the
   *  household had taken the saved era's default (the Q7 saved-era rule — immunity keys on
   *  the SAVED era's default, NEVER the current one; an unknown saved era is not-comparable
   *  and stays quiet — an older build cannot describe a future version's delta). */
  readonly spine: { readonly appDefaultMoved: boolean }
  readonly controls: {
    /** The bracket-vintage stamp compare (`taxVintageDetail` vs `taxVintageStamp()`),
     *  EXPOSURE-GATED on `exposure.overlayBuilt` (U17 §S4, the F2 correction): a save-ready
     *  household with $0 accounts and Social-Security-only income takes `buildOverlay`'s
     *  degenerate early return, so `taxEnabled` is never set, `consumedConstants.ts:119` skips
     *  the whole `tax.` family, and their recompute is byte-identical under ANY tax vintage.
     *  Firing there would render `stalenessTax` + the hero echo and — once the record surface
     *  wires conjunct 3 — demote a still-valid recommendation, all for a rulebook they never
     *  read. Reachable: `stalenessExposure.test.ts`'s degenerate fixture has no missing facts. */
    readonly taxMoved: boolean
    /** The state-tax vintage clock (the state-tax unit): the household's OWN priced state's
     *  profile moved (`stateTaxVintage` vs `stateTaxVintageStamp()`). EXPOSURE-GATED on
     *  `exposure.pricedState` — the state the RUN priced — and PER-STATE (only that state's
     *  serialized profile is compared, so an NC rate step never alarms a PA/FL vault — the
     *  alarm-when-fine the header refuses). FL is a constitutional $0, byte-identical forever
     *  ⇒ an FL vault never fires. */
    readonly stateTaxMoved: boolean
  }
  readonly healthcare: {
    /** Any healthcare clock the household was PROVEN exposed to fired — the NAMED-line
     *  predicate (bucket 1). Silenced and aggregated clocks are excluded by construction. */
    readonly moved: boolean
    /** The exposed, NAMED clocks only. A clock in bucket 2 or 3 never appears here. */
    readonly movedClocks: readonly HealthcareClock[]
    /** A clock that DATES the ACA tables fired AND the run priced ACA ⇒ its own named line.
     *  Derived from {@link HEALTHCARE_CLOCK_FAMILIES} — the same mapping that bucketed the
     *  clock — so "named" and "has a line" cannot drift apart (the F7 self-contradiction). */
    readonly acaMoved: boolean
    /** The Medicare twin of {@link acaMoved}, off the same mapping. */
    readonly medicareMoved: boolean
    /** The price path's edition moved (`part-b-trend`) AND the run prices a spending line at its own rate: its own line,
     *  off the same mapping, so a run that prices no Medicare still hears why its answer moved. */
    readonly ratedSpendingMoved: boolean
    /** Fired, but PROVEN unexposed ⇒ silenced (bucket 2). Carried for the test seam ONLY — it
     *  enters NEITHER predicate and NO copy. Without it a silence arm could pass because the
     *  fixture failed to move the stamp rather than because the gate bit (insight 029). */
    readonly silencedClocks: readonly HealthcareClock[]
  }
  /** Bucket 3 — a reference table the app reads was re-dated, but no run-layer reader can say
   *  whether THIS household's answer moved. Counts toward `anyStale` ONLY, and speaks through
   *  ONE nameless sentence: naming a member here would claim exposure we cannot prove. */
  readonly unattributed: {
    readonly moved: boolean
    readonly clocks: readonly UnattributedClock[]
  }
  readonly date: {
    /** Contribution-limit table year moved, TWICE-GATED (U17 §S4, the F3 correction): the
     *  ROUTE gate (`!allRetired`) protects the WORDING — `stalenessDate` says "behind your
     *  date", which a household with no date must never hear — and `exposure.contributions`
     *  protects the CLAIM. "Structurally exposed because `dateSearch.ts:369` forces the
     *  accumulation construct" was necessary-but-not-sufficient, the very error the
     *  `extras-typical` conjunct (c) note calls out: the forced construct carries the BASE
     *  overlay's streams, and a date-route household whose accounts all belong to the retired
     *  spouse carries empty ones. */
    readonly contributionMoved: boolean
    /** The RAW ticker-blend snapshot compare — kept as the "did the stamp move?" fact for the
     *  non-vacuity arms; it names NO line on either route and NEVER feeds `rulesMoved`. Where
     *  it LANDED is the question: `exposure.blend === 'unpriced'` (no account resolves through
     *  the dated table, or the portfolio is $0) ⇒ SILENT, because that household is provably
     *  inert under any `BLEND_SNAPSHOT_AS_OF` bump; otherwise ⇒ the nameless AGGREGATE, because
     *  the stamp is one MAX `asOf` across ALL ticker rows (`tickerBlend.ts:1573-1577`) and no
     *  per-row comparison exists to say WHICH fund moved. That split is what makes the
     *  aggregate's sentence true of every household that hears it (insight 101, lens (c)). */
    readonly blendMoved: boolean
  }
  /** The pay check's two staleness facts (`docs/plans/features/working-year-pay-check-build-spec.md`),
   *  and build 2's left-over fact (`docs/plans/features/working-year-surplus-build-spec.md`, KTD9).
   *  Their own group, never inside `date`: the clock and the answers are different kinds of fact and
   *  feed different predicates, and `date`'s shape is the fuck-off-date fixture clocks'. */
  readonly workingYear: {
    /** U13's clock: the working-years table's stamp (`dateVintage.workingYearsVintage`) moved since
     *  the save AND this run carries W (`exposure.workingYearCost === 'priced'`) — the named line,
     *  counted toward `rulesMoved`. A save without the stamp is not comparable (quiet); a run
     *  without W reads the table nowhere (silent); an undecidable read lands in the aggregate. */
    readonly vintageMoved: boolean
    /** KTD21: the household's own W answer no longer matches the quote or the state-tax reading it
     *  was given against (the caller's `costStale`, {@link WorkingYearAnswerStaleness}) AND the run is
     *  not PROVEN to leave W unread (`exposure.workingYearCost !== 'unpriced'`). The engine keeps
     *  using the last figure given (R4), so this is "worth a look", counted toward `anyStale` ONLY,
     *  never `rulesMoved`.
     *  The exposure conjunct silences one case only: a W left on a spine-route draft (a household
     *  that answered it while working, then retired). That run never reads W, no surface there
     *  asks or shows it (the W step and the panel row are date-route), and KTD21 scopes the line to
     *  surfaces that show a date — a line about it would be alarm-when-fine with no door. On the
     *  date route a stored W is always 'priced' (or 'unknown', which keeps the line: fail-safe). */
    readonly costStale: boolean
    /** Build 2's R12 "moved" (KTD9): the household's "saved" left-over answer stored a year-0 figure
     *  that today's printed figure no longer matches (the caller's `leftOverStale`), silenced by the
     *  SAME exposure conjunct as {@link costStale}, and for the same reason: the figure reaches the
     *  engine only beside a carried W (R7), so a run PROVEN to read no W (a spine-route draft) reads
     *  no left-over figure either, and a line saying "the run counts the smaller" would be false
     *  there. 'unknown' keeps the line (fail-safe). Counted toward `anyStale` ONLY: the run credits
     *  under the smaller figure (R8), no rule moved. */
    readonly leftOverStale: boolean
  }
  /** Budget lines whose window has passed by pure calendar advance — ALREADY-RETIRED
   *  (spine-route) households only: their year-0 anchor is the save's `startCalendarYear`.
   *  A date-route household's budget anchors to the FUTURE crowned work-stop year, so no
   *  window can be "past" before work actually stops (Q6 — documented-inert, a dated
   *  supersession of the plan's route-agnostic wording). */
  readonly budget: { readonly expiredLines: readonly ExpiredBudgetLine[] }
  /** Gap 5's R15: the plan's inheritances and gifts dated in or before the year its balances were last saved
   *  ({@link balancesSaveYear}), each a line at the re-entry gate. Counted toward `anyStale` ONLY: no rule moved, and the
   *  run counts the item as entered. */
  readonly oneTimeMoney: { readonly atOrBeforeSave: readonly OneTimeInflowAtOrBeforeSave[] }
  /**
   * THE ENGINE'S OWN PRICING (`ENGINE_PRICING_LEDGER`) — a change to how the ENGINE CODE works a
   * figure out, with every constants stamp equal. Keyed on the vault's `savedAt` against each row's
   * SHIP day: no new persisted field. Feeds `anyStale` ONLY — never `rulesMoved` (no law moved: the
   * hero's "today's rules" echo and the record card's "rules have moved" would be false — insights
   * 074 / 101), never the saved-recommendation era (`SOLVER_CODE_VERSION` owns that).
   */
  readonly pricing: {
    /** Families a CROSSED `reprice` row reached AND the run priced (bucket 1), in
     *  {@link PRICING_FAMILY_ORDER}. The named method line speaks exactly these. */
    readonly namedFamilies: readonly PricingFamily[]
    /** A `reprice` row whose reach this household cannot be told about by name — saved ON the
     *  row's ship day (either build could have figured the save), or crossed with an undecidable
     *  (`'unknown'`) exposure — for a family not already named ⇒ the ONE nameless method line. */
    readonly hedged: boolean
    /** A `reconfirm-input` row (a premium that moved OUT of typed spending) reached a household
     *  whose run prices Medicare (or cannot be decided) ⇒ the conditional spending re-confirm. */
    readonly reconfirmMedicareSpending: boolean
    /** Any of the three — the at-least-one-line invariant's premise. */
    readonly moved: boolean
  }
  /** A RULEBOOK the household was PROVEN exposed to moved — the recompute genuinely differs
   *  from the saved answer. The ONLY predicate the hero's standing "Some rules changed since
   *  your save — this answer uses today's" echo may ride, and the ONLY one
   *  `savedRecommendation.ts`'s conjunct 3 may demote on. Bucket 2 (silenced) and bucket 3
   *  (unattributed) are EXCLUDED: neither supports the claim that their answer moved. */
  readonly rulesMoved: boolean
  /** Anything worth a line at the re-entry gate — `rulesMoved` OR an unattributed re-base OR a
   *  budget re-confirm OR an engine-pricing line (`pricing.moved`) OR a stale W answer
   *  (`workingYear.costStale`, KTD21) OR a moved left-over answer (`workingYear.leftOverStale`,
   *  build 2's KTD9) OR an inheritance or gift dated in or before the save year (`oneTimeMoney`,
   *  gap 5's R15). */
  readonly anyStale: boolean
}

/** Calendar year of an epoch-day (deterministic — Date used as pure math, never a clock).
 *  The day number's own calendar: for the LOCAL-calendar epoch-days `currentEpochDay`
 *  mints, this reads the household's local year; for a UTC day number, the UTC year. */
export function epochDayToCalendarYear(epochDay: number): number {
  return new Date(epochDay * 86_400_000).getUTCFullYear()
}

/** Where a fired clock lands, given the ONE exposure read that governs it (the header's
 *  three-way). ONE mapping, so no clock can be bucketed by a hand-rolled ternary that drifts from
 *  the law. `placeHealth` below is this same law generalised over a clock's family SET: named as
 *  soon as one dated family is priced, silent only when every one is proven unpriced. */
type Bucket = 'named' | 'silent' | 'aggregate'
const bucketFor = (read: ExposureRead): Bucket =>
  read === 'priced' ? 'named' : read === 'unpriced' ? 'silent' : 'aggregate'

/**
 * The household's own working-year ANSWERS, each judged against the figure it was given against —
 * the two facts {@link deriveStaleness} is handed because the store cannot import intake. ONE
 * required named object (build 2's KTD9), never two adjacent positional booleans: a swapped pair
 * would compile clean and speak one answer's staleness as the other's (the `GrossUpContext`
 * no-transposition precedent in `src/engine/taxOverlay.ts`). Neither field is an exposure read, and
 * neither joins {@link StalenessExposure}: each compares a stored answer with its own figure, not a
 * stamp with a table, so it says nothing about what the run priced (`stalenessExposure.ts`'s
 * built-reads-only law). Both fields REQUIRED, never optional-with-a-default (the house law at
 * `savedRecommendation.ts:91-94`): a caller that forgets one must fail to compile, never read a
 * silent `false`.
 */
export interface WorkingYearAnswerStaleness {
  /** KTD21 (the pay check): the W answer no longer matches the quote or the state-tax reading it
   *  was given against — `isWorkingYearCostStale` on the hydrated draft. */
  readonly costStale: boolean
  /** Build 2's R12 "moved": a "saved" left-over answer whose stored year-0 figure differs from
   *  today's printed one, with W carried and fresh, the picture known and the live figure at least
   *  $1. `false` BY PROOF at the saved-recommendation call site always (it never sees the answer).
   *  `IntakeApp` passes the real predicate (`workingYearLeftOverMoved`), and that predicate and the
   *  re-entry gate's moved sentence read ONE core over the draft, so the gate can never be handed this fact
   *  without its sentence (`ReentryLeftOverStale` in `src/ui/reentryChrome.ts` says what that mismatch
   *  costs the household). */
  readonly leftOverStale: boolean
}

/**
 * @param answers The household's own working-year answers' staleness ({@link WorkingYearAnswerStaleness}),
 *   computed by the caller off the hydrated draft. Each feeds `anyStale` ONLY, and each is silenced
 *   only where the exposure record proves the run never reads W (`workingYear.costStale`,
 *   `workingYear.leftOverStale`).
 * @param ledger The engine-pricing ledger the save is read against: always the shipped
 *   {@link ENGINE_PRICING_LEDGER} in the app. A test passes an earlier slice of it to pin one row's
 *   mechanism (a family, a state, a reach) that a later reach-less row re-crossing the same family would
 *   otherwise mask on every save before it (v14, 2026-12-02, masks v12's reach this way).
 */
export function deriveStaleness(
  scenario: CurrentScenario,
  todayEpochDay: number,
  exposure: StalenessExposure,
  answers: WorkingYearAnswerStaleness,
  ledger: readonly PricingLedgerRow[] = ENGINE_PRICING_LEDGER,
): StalenessReport {
  const wallYear = epochDayToCalendarYear(todayEpochDay)

  // ── the wall-time anchor ────────────────────────────────────────────────────────────
  const elapsed =
    scenario.savedAt === undefined
      ? null
      : {
          days: Math.max(0, todayEpochDay - scenario.savedAt),
          saveYear: epochDayToCalendarYear(scenario.savedAt),
        }

  // ── spine: the app methodology-default clock (Q7 — the saved-era rule) ─────────────
  let appDefaultMoved = false
  if (scenario.appDefaultVersion !== CURRENT_APP_DEFAULT_VERSION) {
    const era = appDefaultEraFor(scenario.appDefaultVersion)
    // Known era + the household's value IS that era's default ⇒ they took the default ⇒
    // the note fires. A differing value means they overrode it ⇒ immune. Unknown era ⇒
    // not-comparable ⇒ quiet (never coerced to "not overridden").
    appDefaultMoved = era !== undefined && scenario.survivorSpendingRatio === era.survivorSpendingRatio
  }

  // ── the three buckets, filled by every clock below ──────────────────────────────────
  const movedClocks: HealthcareClock[] = []
  const silencedClocks: HealthcareClock[] = []
  const unattributedClocks: UnattributedClock[] = []
  /** Place a fired NON-healthcare clock and answer "may it name itself?". The aggregate push
   *  is the fail-safe arm: an undecidable exposure NEVER goes quiet on real drift. */
  const nameable = (clock: UnattributedClock, read: ExposureRead): boolean => {
    const bucket = bucketFor(read)
    if (bucket === 'aggregate') unattributedClocks.push(clock)
    return bucket === 'named'
  }

  // ── controls: the tax clock ─────────────────────────────────────────────────────────
  // EXPOSURE-GATED on `overlayBuilt` (U17 §S4 — the F2 correction; see the field's own note).
  // The old comment here claimed the federal clock is "structurally always exposed" because
  // `taxEnabled: true` is hardcoded on every built overlay. The first half is true; the
  // conclusion was not — a household that builds NO overlay reaches a verdict all the same
  // (`buildParams` returns params with `initialPortfolio: 0` and the inert `stockWeight ?? 0`,
  // `intakeMap.ts:1283-1292`), so "no overlay ⇒ nothing to be stale about" was false.
  const currentTax = taxVintageStamp()
  const savedTax = scenario.taxVintageDetail
  const taxStampMoved =
    savedTax !== undefined &&
    (savedTax.taxYear !== currentTax.taxYear || savedTax.legalBasis !== currentTax.legalBasis)
  const taxMoved = taxStampMoved && nameable('tax', exposure.overlayBuilt)

  // ── controls: the state-tax clock (the state-tax unit) ──────────────────────────────
  // EXPOSURE-GATED on the state THIS RUN PRICED (`exposure.pricedState` — `pricedStateForRun`'s
  // built-overlay read), and PER-STATE: an NC vault is compared ONLY against the current NC
  // profile (never PA/FL — per-state via ONE derived stateProfileKey, so a branch that could
  // mis-select a sibling's profile is structurally impossible; the ultramode review's
  // wrong-profile mutant class, 2026-07-15). A pre-unit vault lacks the stamp (absent =
  // not-comparable, quiet). FL's profile is a constitutional $0, constant by construction ⇒ an
  // FL vault never fires. The serialized profile catches a FUTURE pinned rate step the
  // current-year rate misses.
  //
  // THE FORMER KNOWN QUIET LIMITATION IS CLOSED (U17 §S4 — the mechanism its own comment
  // prescribed). This clock used to key on the persisted GEOGRAPHY (`scenario.retirementState`
  // + `isPricedState`), not the run's pricing decision, because the store cannot call the
  // intake builders; a DEGENERATE-OVERLAY priced-state vault ($0 accounts, no income, no
  // premium — its run builds NO overlay and prices NO state tax) therefore read a false "rules
  // changed" note on a rate re-pin. The injected exposure IS that producer's-output flag, so
  // the geography re-derivation is gone. NEVER re-introduce `scenario.retirementState` here:
  // the draft field and the built overlay field diverge at `buildOverlay`'s early return
  // (insight 081), which is exactly the hole this closed.
  const savedStateTax = scenario.stateTaxVintage
  const pricedState = exposure.pricedState
  let stateTaxMoved = false
  if (savedStateTax !== undefined && pricedState !== undefined) {
    const key = stateProfileKey(pricedState)
    stateTaxMoved = savedStateTax[key] !== stateTaxVintageStamp()[key]
  }

  // ── healthcare: the seven clocks, each bucketed by the FAMILY IT DATES ───────────────
  // (acaVerifiedOn deliberately excluded — see header.)
  //
  // WHY EVERY HEALTHCARE CLOCK IS GATED, with the source that proves it: the engine consumes
  // the WHOLE `health.*` constant family iff `overlay.healthcareEnabled`
  // (`consumedConstants.ts:140`), so a run that built no healthcare overlay re-prices none of
  // it and no field of this stamp can describe a change to its answer. WHICH family a clock
  // answers to is {@link HEALTHCARE_CLOCK_FAMILIES}'s job — there is no second opinion here.
  //   · ACA family → `exposure.aca`. The engine's per-year ACA gate is
  //     `acaTable !== undefined && enrolledThisYear > 0 && pre65 > 0` (`taxOverlay.ts:4484-4489`);
  //     the Medicare-only branch ships NO quote pair, so it can never open — an all-65+
  //     household prices ZERO ACA and must stay SILENT on it.
  //   · Medicare family → `exposure.medicare`.
  //   · `coverage-year` names Medicare alone (the header says why), and only where the run priced it.
  //     The withdrawn "no engine reader ⇒ aggregate" heuristic is dead — see the header.
  const currentHealth = healthcareVintageStamp()
  const savedHealth = scenario.healthcareVintage
  /** Read the exposure governing one family — the ONE place a family maps to its read. */
  const readFor = (f: HealthcareFamily): ExposureRead =>
    f === 'aca' ? exposure.aca : f === 'medicare' ? exposure.medicare : exposure.ratedSpending
  /** Route one fired healthcare clock into its bucket, off the families it DATES. NAMED as soon
   *  as ONE dated family is priced (that family's line is true for them); SILENT only when EVERY
   *  dated family is proven unpriced (nothing it dates was consumed); AGGREGATE otherwise. The
   *  non-empty tuple type makes the `every` arm impossible to satisfy vacuously. */
  const placeHealth = (clock: HealthcareClock): void => {
    const reads = HEALTHCARE_CLOCK_FAMILIES[clock].map(readFor)
    if (reads.some((r) => r === 'priced')) movedClocks.push(clock)
    else if (reads.every((r) => r === 'unpriced')) silencedClocks.push(clock)
    else unattributedClocks.push(clock)
  }
  if (savedHealth !== undefined) {
    if (savedHealth.coverageYear !== currentHealth.coverageYear) placeHealth('coverage-year')
    if (savedHealth.acaStatus !== currentHealth.acaStatus) placeHealth('aca-status')
    if (savedHealth.fplGuidelineYear !== currentHealth.fplGuidelineYear) {
      placeHealth('fpl-guideline')
    }
    // THE IRMAA FREEZE HORIZON is a Medicare cost clock like any other (the F1 correction).
    // `topTierFrozenThrough` is itself engine-read since `1c97f55d` (`irmaaScheduleAsCompared`
    // holds the top line at its pinned figure through it) — and either way it DATES
    // the `irmaa` schedule, which every healthcare-priced run consumes, and this repo's own
    // tripwire prescribes moving the marker in the SAME commit that re-pins the brackets. See
    // the header's ruling for what the withdrawn heuristic would have silently swallowed.
    if (savedHealth.irmaaTopTierFrozenThrough !== currentHealth.irmaaTopTierFrozenThrough) {
      placeHealth('irmaa-freeze')
    }
    if (savedHealth.partBStandardMonthly !== currentHealth.partBStandardMonthly) {
      placeHealth('part-b')
    }
    // The extras-typical clock (the ask-for-Medicare-extras unit): fires ONLY when (a) the
    // saved stamp CARRIES the extras vintage (a pre-extras-unit vault lacks it — absence is
    // not-comparable, quiet, never coerced to "unchanged"), (b) the vintage moved, AND (c)
    // the vault is actually typical-EXPOSED — some member's fork is not an explicit
    // entered-dollar/affirmed-$0 (an absent field or an 'unanswered'/'typical' entry funds
    // the typical at recompute, so a typical revision genuinely moves THEIR answer; a
    // household of explicit dollars does not care — firing for them is alarm-when-fine).
    //
    // (c) IS NECESSARY BUT NOT SUFFICIENT (U17 §S4): an ABSENT `medicareExtrasByPerson`
    // satisfies it, yet a run that built NO healthcare overlay funds no extras at all
    // (`buildOverlay` resolves the vector only on `healthcareOn || medicareOnly`, and
    // `consumedConstants.ts:142` requires `medicareExtrasMonthly` present). The Medicare
    // exposure read the family mapping applies is what closes that.
    if (
      savedHealth.medicareExtrasTypicalVintage !== undefined &&
      savedHealth.medicareExtrasTypicalVintage !== currentHealth.medicareExtrasTypicalVintage &&
      (scenario.medicareExtrasByPerson === undefined ||
        scenario.medicareExtrasByPerson.some((e) => e.kind === 'typical' || e.kind === 'unanswered'))
    ) {
      placeHealth('extras-typical')
    }
    // The Part-B trend table's era (the trend sourcing unit): a new Trustees-edition adoption
    // mints a new vintage — every vault saved under the old table re-prices its Medicare years
    // under the new one. Absent on a pre-trend stamp = not-comparable, quiet (never coerced to
    // "unchanged").
    //
    // ITS "no exposure gate" COMMENT WAS FALSE and is swept here (U17 §S4, insight 087): the
    // trend schedule `partBPricingByT` is constructed ONLY under
    // `healthcareEnabled && config.taxEnabled` (`taxOverlay.ts:3818-3819`), so a run that built
    // no healthcare overlay never constructs it and re-prices no Medicare figure under the new edition.
    // It can still re-price a spending line at its own rate (the trend table carries the price path
    // `priceFrame.ts` divides by), which is why the clock dates `ratedSpending` too (gap 4's leftover (c)).
    // The same path's reach into the tax thresholds on a tax-on, healthcare-off run is the register's
    // open price-index entry (unreachable today: intake forces the quote pair).
    if (
      savedHealth.partBTrendVintage !== undefined &&
      savedHealth.partBTrendVintage !== currentHealth.partBTrendVintage
    ) {
      placeHealth('part-b-trend')
    }
  }
  // THE SELF-CONTRADICTION KILL (F7): both booleans read the SAME mapping that bucketed the
  // clock, and BOTH conjuncts are load-bearing. `movedClocks.some(...)` alone would render a
  // family's line for a clock that names a DIFFERENT family (a `coverage-year` move on an
  // all-65+ household names Medicare — it must not also speak the marketplace line); the
  // `readFor(f) === 'priced'` conjunct is what keeps each sentence true for its hearer. And
  // because a clock is NAMED only when at least one dated family is priced, every named clock
  // makes at least one of these true — so `rulesMoved` can never outrun the rendered copy.
  const familyMoved = (f: HealthcareFamily): boolean =>
    readFor(f) === 'priced' && movedClocks.some((c) => HEALTHCARE_CLOCK_FAMILIES[c].includes(f))
  const acaMoved = familyMoved('aca')
  const medicareMoved = familyMoved('medicare')
  const ratedSpendingMoved = familyMoved('ratedSpending')

  const allRetired = scenario.people.every((p) => p.workStatus === 'retired')

  // ── date: the two fixture clocks ─────────────────────────────────────────────────────
  // The contribution clock is ROUTE-gated (header) AND EXPOSURE-gated (U17 §S4's F3 fix). The
  // route gate keeps the WORDING honest — `stalenessDate` says "behind your date". The exposure
  // gate keeps the CLAIM honest: "every date candidate carries the accumulation construct
  // (`dateSearch.ts:369`) ⇒ structurally exposed" is necessary but NOT sufficient, because the
  // forced construct is filled from the BASE overlay's streams and `contributionStreamsFor`
  // returns `{}` for a non-working owner (`intakeMap.ts:884-889`). A 66/retired + 62/working couple
  // whose accounts all belong to the retired spouse is on the date route with EMPTY streams:
  // `workingYearsContribute` is false (`intakeMap.ts`), no `accumulation` reaches the base
  // overlay, and the limit tables' only pricing read (the §415(c) match trim) never runs.
  //
  // The blend clock never NAMES itself on either route (see `date.blendMoved`'s own note): the
  // snapshot is one MAX date over the whole ticker table, so even for a household that DOES read
  // the table no per-row comparison exists to attribute it — aggregate. For a household whose
  // accounts never resolve through the table, it is provably inert — SILENT.
  const currentDate = dateVintageStamp()
  const savedDate = scenario.dateVintage
  const contributionStampMoved =
    savedDate !== undefined && savedDate.contributionYear !== currentDate.contributionYear
  const contributionMoved =
    contributionStampMoved && !allRetired && nameable('contribution', exposure.contributions)
  const blendMoved =
    savedDate !== undefined && savedDate.blendSnapshotAsOf !== currentDate.blendSnapshotAsOf
  if (blendMoved && bucketFor(exposure.blend) !== 'silent') unattributedClocks.push('blend')

  // ── the yearly yield build's KTD12: the yield table's clock ─────────────────────────────
  // Compared like `workingYearsVintage` (a save minted before the table had an as-of lacks it: absent is not comparable,
  // quiet), routed like the blend snapshot (a nameless clock in the aggregate line, never the "rules changed" register:
  // a market snapshot re-verified, not a rule). The as-of moves only when a figure changes, never on a re-verify that
  // confirms them (the table's own `verifiedOn` is separate), so a fired clock always means the estimate's figures moved.
  // Silent where the run provably reads none of the table (every account typed, nothing builds taxable money).
  const yieldTableMoved =
    savedDate?.yieldTableAsOf !== undefined && savedDate.yieldTableAsOf !== currentDate.yieldTableAsOf
  if (yieldTableMoved && bucketFor(exposure.yieldTable) !== 'silent') unattributedClocks.push('yieldTable')

  // ── the pay check's U13: the working-years clock ─────────────────────────────────────
  // The working-years table (payroll tax, the earnings test) is read only by the W-keyed check
  // (KTD1), so the clock is EXPOSURE-gated on `exposure.workingYearCost` — does THIS run carry W —
  // and needs no route gate of its own: the spine never carries W, so its read is a proof of
  // 'unpriced'. The stamp is the healthcare sub-vintage shape: a save minted before the table had
  // a stamp lacks it — absent is not comparable, quiet, never coerced to "unchanged" or "moved".
  // An undecidable read goes to the aggregate through `nameable`, like every non-healthcare clock.
  const workingYearsVintageMoved =
    savedDate?.workingYearsVintage !== undefined &&
    savedDate.workingYearsVintage !== currentDate.workingYearsVintage &&
    nameable('workingYears', exposure.workingYearCost)
  // KTD21's stale answer, silent only where the run provably never reads W (see `costStale`'s note).
  const workingYearCostMoved = answers.costStale && exposure.workingYearCost !== 'unpriced'
  // Build 2's moved left over, under the same conjunct: its figure rides only beside a carried W
  // (R7), so a run proven to read no W reads no figure (see `leftOverStale`'s note).
  const workingYearLeftOverMoved = answers.leftOverStale && exposure.workingYearCost !== 'unpriced'

  // ── budget: expired time-boxed windows (spine route only — Q6) ───────────────────────
  const expiredLines: ExpiredBudgetLine[] = []
  if (allRetired && scenario.budget !== undefined) {
    // Years since the plan's first year — `startCalendarYear` is the budget windows' own year-0
    // anchor on this route, and a move to a later year (`src/ui/planMove.ts`) raises it, back to 0
    // here. Named for what it measures (U17 §S0.2, the repo-wide rename): it is
    // NOT "years since your save", which is `savedAt`'s job three blocks up and diverges from
    // this the moment a household re-saves an older plan.
    const yearsSincePlanBuilt = wallYear - scenario.startCalendarYear
    scenario.budget.forEach((line, index) => {
      if (line.endYear !== undefined && yearsSincePlanBuilt > line.endYear) {
        expiredLines.push({
          index,
          category: line.category,
          endYear: line.endYear,
          endCalendarYear: scenario.startCalendarYear + line.endYear,
        })
      }
    })
  }

  // ── gap 5's R15: one-time money dated in or before the save year (both routes) ────────
  // Keyed on the year the balances were SAVED, never the wall year the budget check above reads: balances saved in 2026
  // and viewed in 2028 predate money dated 2027, and a re-save in an item's own year turns its line on.
  const oneTimeAtOrBeforeSave = oneTimeInflowsAtOrBeforeSave(scenario.oneTimeInflows, balancesSaveYear(scenario))

  // ── the engine's own pricing (the ledger — the engine-domain council, 2026-09-27) ────────
  // A row is CROSSED when the save predates its ship day, or the vault carries no `savedAt` at all
  // (persisted since 2026-07-09 — before every row, so an absent stamp PROVES a pre-ledger save:
  // insight 102). A save ON the ship day is AMBIGUOUS (the day's saves may be figured under either
  // build) ⇒ the nameless line, never a named "since your save" claim it cannot support (the
  // header's suppress-never-fabricate law). A save AFTER it stays quiet — with the stale-build
  // residual named in the header (a save by an old PWA after the ship day was figured by old code).
  const savedAt = scenario.savedAt
  const namedPricing = new Set<PricingFamily>()
  const hedgedPricing = new Set<PricingFamily>()
  let reconfirmMedicareSpending = false
  for (const r of ledger) {
    const crossed = savedAt === undefined || savedAt < r.sinceEpochDay
    const sameDay = savedAt === r.sinceEpochDay
    if (r.kind === 'reconfirm-input') {
      // The re-confirm is CONDITIONAL ("if your spending still includes…"), so an ambiguous ship
      // day asks it too, and so does a stamp that lacks the extras marker (a healthcare stamp
      // minted before 2026-07-11 — or carried forward by an older build). Silent only where the
      // run provably prices no Medicare: a premium the plan does not price cannot be double-counted.
      const markerAbsent =
        scenario.healthcareVintage !== undefined && scenario.healthcareVintage.medicareExtrasTypicalVintage === undefined
      if ((crossed || sameDay || markerAbsent) && exposure.medicare !== 'unpriced') reconfirmMedicareSpending = true
      continue
    }
    if (!crossed && !sameDay) continue
    // The row-level reach (v12+): read ONCE per row, then narrowed into every family's read. A row with
    // no reach takes the family read verbatim (rows 1–11).
    const reachRead = r.reach === undefined ? undefined : PRICING_REACH_READS[r.reach](exposure)
    for (const f of r.families) {
      const familyRead = PRICING_FAMILY_READS[f](exposure, r)
      const read = reachRead === undefined ? familyRead : narrowerRead(familyRead, reachRead)
      if (read === 'unpriced') continue
      if (crossed && read === 'priced') namedPricing.add(f)
      else hedgedPricing.add(f)
    }
  }
  const pricingNamedFamilies = PRICING_FAMILY_ORDER.filter((f) => namedPricing.has(f))
  // A family already NAMED needs no nameless twin: a crossed row proves the method changed under
  // it, so an ambiguous earlier row adds nothing a reader could act on.
  const pricingHedged = [...hedgedPricing].some((f) => !namedPricing.has(f))
  const pricingMoved = pricingNamedFamilies.length > 0 || pricingHedged || reconfirmMedicareSpending

  // The two predicates, now fed by the three-way (header). `rulesMoved` takes bucket 1 ONLY —
  // every disjunct here is a NAMED clock: `taxMoved`/`contributionMoved`/`workingYearsVintageMoved`
  // already carry their exposure gate, `movedClocks` excludes the silenced and the aggregated, and
  // `blendMoved` is DELIBERATELY absent — a nameless re-base can never license the hero's "Some
  // rules changed" echo or `savedRecommendation`'s 'rules-changed' demotion. THE INVARIANT THAT
  // MUST HOLD (pinned in `reentry.test.tsx`): `rulesMoved === true` ⇒ `composeReentry` renders at
  // least one line. An alarm nothing is allowed to explain is worse than either arm of the three-way.
  const rulesMoved =
    appDefaultMoved ||
    taxMoved ||
    stateTaxMoved ||
    movedClocks.length > 0 ||
    contributionMoved ||
    workingYearsVintageMoved
  const unattributedMoved = unattributedClocks.length > 0
  // `pricingMoved` joins `anyStale` ONLY (the council's placement): a method change is worth a
  // line at the gate, but it never licenses the "rules changed" register. A stale W answer
  // (KTD21) joins it ONLY too: the household's own answer drifting from its inputs moves no rule
  // and no recompute (the engine keeps the last figure given, R4). So does a moved left-over
  // answer: the run credits under the smaller figure (R8), and no rule moved.
  const anyStale =
    rulesMoved ||
    unattributedMoved ||
    expiredLines.length > 0 ||
    pricingMoved ||
    workingYearCostMoved ||
    workingYearLeftOverMoved ||
    oneTimeAtOrBeforeSave.length > 0

  return {
    elapsed,
    wallYear,
    spine: { appDefaultMoved },
    controls: { taxMoved, stateTaxMoved },
    healthcare: {
      moved: movedClocks.length > 0,
      movedClocks,
      acaMoved,
      medicareMoved,
      ratedSpendingMoved,
      silencedClocks,
    },
    unattributed: { moved: unattributedMoved, clocks: unattributedClocks },
    date: { contributionMoved, blendMoved },
    workingYear: {
      vintageMoved: workingYearsVintageMoved,
      costStale: workingYearCostMoved,
      leftOverStale: workingYearLeftOverMoved,
    },
    budget: { expiredLines },
    oneTimeMoney: { atOrBeforeSave: oneTimeAtOrBeforeSave },
    pricing: {
      namedFamilies: pricingNamedFamilies,
      hedged: pricingHedged,
      reconfirmMedicareSpending,
      moved: pricingMoved,
    },
    rulesMoved,
    anyStale,
  }
}
