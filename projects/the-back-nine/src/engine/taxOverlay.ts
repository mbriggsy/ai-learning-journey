/**
 * The tax-and-accounts overlay (P1·U2) — decumulation that is AWARE of account
 * buckets + tax. It is the structural sibling of the earned-income bridge
 * (cross-cutting contract #3): a per-year deterministic transform of the cash-flow
 * term, indexed by absolute year, consuming ZERO random draws (CRN-safe by the same
 * argument). The bridge nets the withdrawal DOWN; this overlay grosses it UP (tax,
 * RMD-forced distributions, and conversions all increase the cash a year needs).
 *
 * THE LOAD-BEARING SEAM (the reduce-to-spine golden invariant). The authoritative
 * portfolio TOTAL is advanced by the SAME {@link stepYear} the validated spine uses —
 * the overlay never re-implements the growth/rebalance math, so within-year order can
 * never drift. Per-bucket balances are a parallel ledger consumed only by the tax
 * computation; they never feed back into the total when tax is OFF — with ONE deliberate,
 * tested M5 exception: when the run starts with a live `hsa` bucket, the LEDGER's
 * general-drawable split drives the general-depletion guard (a year whose gross need
 * exceeds taxable+pretax+roth is unfundable even though the hsa-inclusive total is
 * positive), under ANY config including OFF. That guard is `hsaLive`-gated, so the
 * EXHAUSTIVE OFF condition below — which has no hsa bucket — is untouched. Under
 * the EXHAUSTIVE OFF condition — buckets collapsed to one pool AND conversion = 0 AND
 * tax off AND RMD-inert (AND no hsa bucket) — the total trajectory is BYTE-IDENTICAL
 * (same seed) to the Trinity/Bengen-validated spine. The golden cases are never perturbed.
 *
 * One shared market draw (contract #2): every bucket grows by the SAME blended return
 * `stepYear` applies to the total — buckets differ only in tax treatment, never in
 * return assumption (this is what structurally forecloses asset-location).
 *
 * MILESTONE STATUS — built incrementally. This is M6a: the MFJ→single survivor filing switch
 * (the wire into `simulate.ts` lives there).
 *   - M1 (done): the seam + the reduce-to-spine lock.
 *   - M2 (done): RMD-forced distribution as a pre-tax→taxable ledger relocation. With tax
 *     OFF an active RMD is TOTAL-NEUTRAL (the two buckets grow identically, contract #2).
 *   - M3 (done): ordinary-income tax on the bracket schedule (MFJ/single) + the deduction
 *     stack (standard + age-65 addition + senior bonus with its MAGI phase-out). The cash
 *     a year needs is grossed up to net `spending` AFTER the tax that withdrawal triggers —
 *     a bounded per-year FIXED POINT (gross = net + tax, tax depends on the pre-tax drawn,
 *     which depends on the gross). This is where an RMD finally BITES: the tax leaves the
 *     portfolio, so terminalReal drops BELOW the spine. CRN-safe (the fixed point reads zero draws).
 *   - M4 (done): the Social-Security provisional-income layer (IRS Pub 915 Worksheet 1) folds
 *     INTO the SAME fixed point. Ordinary income = the pre-tax distributed + the taxable portion
 *     of the SS benefit; provisional income (pre-tax distributed + 50% of the benefit) rises with
 *     the gross-up, so the SS inclusion is solved jointly, not bolted on. The ×1.85 "tax torpedo"
 *     raises the contraction factor. Funding a year from Roth/taxable instead of pre-tax keeps
 *     provisional down — the SS-torpedo half of why sequencing is a control (R9).
 *   - M5 (this): Roth CONVERSION (pretax→roth relocation, taxed as ordinary income, RMD-first
 *     legality) + CAP-GAINS/QD STACKING (a taxable-bucket withdrawal realizes a pro-rata capital
 *     gain, taxed at the preferential 0/15/20% schedule STACKED on ordinary taxable income). Both
 *     fold into the SAME fixed point. The realized gain now ALSO enters provisional income (M4's
 *     deferred boundary) and the senior-bonus MAGI — but is taxed at preferential rates, never the
 *     ordinary base, and is sheltered by any unused deduction (the QDCGT-worksheet effect). The
 *     new ledger is the taxable bucket's BASIS (absolute $, NOT scaled by growth — growth is
 *     unrealized gain — but divided by the price step into the next year at each funded year's end, from
 *     B′ on, tax on only: the household paid fixed NOMINAL dollars, so in the engine's real dollars the basis
 *     loses value with prices; the yearly yield plan's commit A, KTD1). Within-year order: RMD → conversion (reserved out of the draw pool) →
 *     spending. THE YEARLY YIELD (the yearly yield plan's commit B, KTD6 to KTD9, `docs/plans/features/
 *     yearly-yield-build-spec.md`): each funded year whose OPENING taxable balance is above $0 pays that balance times
 *     the running profile ({@link TaxYearInputs.taxableYield}: a typed 1099's rates or the dated estimate), reinvested —
 *     no cash, no second market draw (the one total return already holds it), the whole of it added to the basis at the
 *     year's top. Its ordinary part (interest, non-qualified dividends) is `nonSSordinary`'s own addend; its qualified
 *     dividends and capital-gain distributions sit in the gain beside a sale's slice (the long-term stack); every taxable
 *     part is investment income for the 3.8% surtax and rides a priced state's own channel; tax-free interest (typed
 *     only) enters §86's provisional income and both health incomes (`MagiComponents.taxFreeInterest`) and nothing else.
 *     In a §7-clamped working year it is the PORTFOLIO's own income (R12): it rides the floor's portfolio arguments,
 *     never the outside income B or I, so the floor's three readings keep their bits. A run with no profile, tax off, or
 *     a $0 opening taxable balance keeps every literal expression (R4). Worst-case contraction k ≈ 0.74 (the cap-gains
 *     15→20% straddle × the SS torpedo); GROSS_UP_MAX_PASSES was 128 at M5 — the state-tax unit
 *     re-derived k_total ≈ 0.78 (the flat state term, no SS torpedo) and raised it to 192; higher taxes' factor
 *     (the engine-stresses plan's U5) scales k to 0.78·f and raised it to 768 (see below).
 *   - M6a (this): the MFJ→single survivor filing switch. The overlay reads a per-year
 *     {@link HouseholdYear} regime ({@link TaxYearInputs.householdYears}) — supplied by
 *     `simulate.ts`, which owns the per-path death timeline — so filing, the 65+ deduction
 *     count, and the RMD-owner age all become survivor-aware. With NO stream the static
 *     household (both alive every year, filing as configured) is used VERBATIM, so every
 *     M1–M5 fixture is byte-identical. The aggregated pre-tax pool passes to the surviving
 *     spouse on the first death (spousal rollover ⇒ RMD on the survivor's own age, which can
 *     pause if they are below their RMD start age).
 *   - M6b·A: the Joint Life & Last Survivor divisor. `selectRmdDivisor` switches off the Uniform
 *     Lifetime Table when the sole-beneficiary spouse is >10yr younger (gap ≥ 11), using the
 *     now-SOURCED Pub 590-B Table II grid (a LARGER divisor → a SMALLER RMD — flat ULT overstates
 *     forced income for an age-gapped couple and can invert a conversion ranking).
 *   - M6b·B (this): per-person pre-tax splitting. When the caller supplies `initialPretaxByPerson`,
 *     each spouse's IRA forces its OWN RMD on its OWN age (+ its own sole-spouse beneficiary), and
 *     a deceased spouse's IRA rolls to the survivor — tracked in a per-person sub-ledger of
 *     `buckets.pretax` (Σ === it). ABSENT ⇒ the M6a aggregate pool (all pre-tax on the owner), the
 *     byte-identical default; the two paths agree when all pre-tax sits on the owner (equivalence golden).
 *
 * PURE: no entropy/clock/environment (the engine-purity lint covers `src/engine/**`).
 */
import { checkStockWeightByYear, droppedState, stepYear, stockDropAt, totalValue, type DecumulationResult, type PortfolioState } from '@engine/decumulation'
import {
  allocateYearDraw,
  type SetFirstDraw,
  generalDrawableTotal,
  ledgerRowInheritedSpent,
  openingSavings,
  portfolioTotal,
  watchedDollars,
  type AccountBuckets,
  type BucketWithdrawals,
  type GeneralBucketKey,
} from '@engine/sequencing'
import { ruleIncomeAboveSpending, ruleLedgerYear, rulePassNet, rulePassSettle, ruleYearReturn, steadyGrowthAt, type RuleLoop, type SteadyGrowth } from '@engine/spendingRule'
import {
  inheritedLastYear,
  inheritedMinimum,
  inheritedPacedWithdrawal,
  inheritedRows,
  inheritedSchedule,
  type InheritedAccountOwner,
  type InheritedRows,
  type InheritedYear,
} from '@engine/inheritedRmd'
import {
  irmaa,
  isPricedState,
  STATE_TAX_PROFILES,
  stateItemizedHomeCostsCapFor,
  stateStandardDeductionFor,
  stateRateForYear,
  type AcaApplicablePercentageTable,
  type PricedState,
} from '@engine/constants'
// The RMD divisor + start-age are re-homed to `@engine/rmd` (U16 §S1) — the ONE producer shared
// with the live solve-request anchor deriver, so the render-layer builder never re-derives them.
import { rmdStartAgeForBirthYear, selectRmdDivisor } from '@engine/rmd'
import {
  federalMagi,
  federalTaxParts,
  ordinaryPlusCapitalGainsTax,
  ordinaryTaxableIncome,
  seniorBonusAvailableIn,
  seniorBonusFor,
  taxableSocialSecurity,
  deductionStack,
  yearDeduction,
  type YearDeduction,
} from '@engine/taxCore'
import { stateIncomeTax } from '@engine/stateTax'
import { carriesHomeSale, homeSaleDeathOffsets, homeSaleYear, type HomeSaleStateChannels, type HomeSaleYear } from '@engine/homeSale'
import {
  acaCliffFillLanded,
  acaMagiAtFill,
  bracketEdgeFillHeadroom,
  bracketEdgeFillTo,
  cliffMagiFor,
  irmaaMagiAtFill,
  irmaaStepFillHeadroom,
  irmaaStepFillTo,
  lineAim,
  lineFillRoom,
  medicareStepAimAbove,
  nextBracketEdgeAbove,
  portfolioOrdinaryIncome,
  taxableIncomeAtFill,
  type CommittedYearIncome,
  type LineFrame,
} from '@engine/magiLandscape'
import { premiumsByPerson, solveAcaFundedGross, fplForHousehold, withinCopayHelp, acaTableForCoverageYear, medicareAnnualCharge, medicareExtrasGrowth, marketplaceIncome, irmaaMagi, irmaaScheduleAsCompared, boundPartBPricingSchedule, hsaQualifiedSpend, type GrossUpSolution, type MagiComponents, type PartBYearPricing } from '@engine/healthOverlay'
import { payrollTaxForYear, type PayrollTaxYear } from '@engine/payrollTax'
import { someoneOnMarketplace, type PartYear } from '@engine/turning65'
import { workingYearBottomLine, workingYearCredit } from '@engine/moneyGrain'
import { ENGINE_MAX_DOLLAR } from '@engine/engineDomain'
import { cumulativePriceIndex, framePriceStep, type PriceShift, priceShiftFor } from '@engine/priceIndex'
import { capitalLossLimitReal, capitalLossUsed, splitCapitalLoss, type CapitalLossSplit } from '@engine/capitalLoss'
import { iraGiftAge, iraGiftLimitReal, iraGiftsForYear, itemizedRefusal, SALT_CAP_DROP_YEAR, saltCapReal, stateItemizedDeduction, type IraGiftYear } from '@engine/itemized'
import { forcedPretax, setWithdrawalsRefusal } from '@engine/setWithdrawals'
import {
  NEVER_DEPLETED,
  conversionEntryWellFormed,
  isBracketTopLine,
  isConversionLineTarget,
  isMedicareLine,
  isRetirementState,
  type ConversionEntry,
  type ConversionLine,
  type DepletionYear,
  type DrawdownPolicy,
  type FilingStatus,
  INHERITED_LEFT_TO,
  type InheritedLedgerParams,
  type ItemizedParams,
  type ItemizedYear,
  type LedgerInheritedEntry,
  type LedgerBalances,
  type LedgerLineFill,
  type LedgerLoopRow,
  type LedgerSetWithdrawal,
  type LedgerTaxParts,
  type LedgerWorkingYear,
  type OneTimeInflowParams,
  type PersonPremiums,
  type RetirementState,
  type RunOutRetiredEntry,
  type RunOutTailEntry,
  type SetWithdrawalParams,
  type StockShock,
  type TaxableYieldProfile,
  type TaxableYieldRates,
  type TaxableYieldShift,
  type TaxableYieldYear,
  PersonCoverParts,
} from '@shared/model'
import { discountRulesInYear } from '@engine/acaRegime'

// Filing status is shared model vocabulary (the persisted scenario speaks it too). Re-exported
// here so existing `@engine/taxOverlay` importers keep their path.
export type { FilingStatus }

/** One person the overlay ages each simulated year. Birth year keys the SECURE-2.0 RMD
 *  start-age band (72/73/75) AND the age-65 deduction additions; age in sim-year `t` =
 *  `startCalendarYear + t − birthYear` (a ±1yr birth-month approximation, sufficient for
 *  the discrete thresholds). */
export interface OverlayPerson {
  readonly birthYear: number
}

/** The household the overlay taxes: the filing status, the calendar anchor, and the people
 *  whose ages drive RMDs + the 65+ deduction additions. M3 uses a fixed `filing`; the
 *  MFJ→single survivor switch (flipping `filing` at the first death) is M6. */
export interface Household {
  readonly startCalendarYear: number
  readonly filing: FilingStatus
  /** The pre-tax pool's owner, whose age drives the pool RMD (per-person pre-tax splitting
   *  is deferred to M6b's schemaVersion-2 shape). */
  readonly owner: OverlayPerson
  readonly spouse?: OverlayPerson
  /** The household's retirement state of residence (the state-tax unit). ABSENT/undefined ⇒ the
   *  disclosed-out posture: the state layer is a STRUCTURAL `+ 0` (byte-identical to the spine).
   *  PRESENT + in `PRICED_STATES` ⇒ that state's income tax folds into the gross-up fixed point +
   *  `totalTaxPaidReal`. A recognised-but-unbuilt roster code or `'elsewhere'` also takes the `+ 0`
   *  branch (never the module — a computed-then-zeroed value would perturb the float lineage). */
  readonly retirementState?: RetirementState
  /** The years someone goes from marketplace cover (or cover at work) to Medicare partway through, by sim year
   *  (`turning65.partYearsFor`, worked out once per run by `simulate.overlayHouseholdFor`). ABSENT where no birth month makes
   *  one: every year is then priced whole, by the literal whole-year expressions. */
  readonly partYears?: readonly (PartYear | undefined)[]
  /** The last calendar year of a joint return, on a run of one person whose spouse has passed: the year they passed. ABSENT on
   *  every other run. Read for Medicare's look-back to a year BEFORE the plan, and for a home sale's exclusion. */
  readonly jointReturnThrough?: number
}

/**
 * One simulated year's household regime (M6a) — the survivor-aware override `simulate.ts`
 * supplies per-year (it owns the per-path death timeline). `living` is the people alive that
 * year, in PEOPLE-ORDER, so `living[0]` is the aggregated pre-tax pool's holder: the original
 * owner while alive, else the surviving spouse who inherited it (spousal rollover ⇒ the RMD
 * keys off the survivor's OWN age + RMD-start band, which can pause RMDs if they are younger).
 *
 * Filing is derived: MFJ iff ≥2 are alive, else single — the survivor files single the year
 * AFTER the first death (no QSS grace, §Strand 5: the empty-nest retired couple). The 65+
 * deduction count is the count of living filers ≥ 65 that year. `living[1]` (when present) is
 * the sole-spouse beneficiary whose age drives the JLLS divisor (M6b·A — a >10yr-younger
 * sole spouse switches the owner's RMD off ULT onto the Joint Life & Last Survivor table).
 *
 * Absent (no `householdYears` stream) ⇒ the STATIC household: both people present every year,
 * filing as configured — the verbatim M1–M5 path, so every existing fixture is byte-identical.
 */
export interface HouseholdYear {
  readonly living: readonly OverlayPerson[]
}

/**
 * Overlay configuration. `taxEnabled` and `rmdEnabled` are INDEPENDENT switches — RMD is a
 * forced-distribution mechanic, not a tax, and tax can apply with no RMD (a 60-year-old's
 * pre-tax withdrawals). Any ON config carries the `household` (tax needs ages + filing even
 * when RMD is off); the bare `{ taxEnabled: false, rmdEnabled: false }` is the EXHAUSTIVE-OFF
 * golden anchor (no household, a pure pass-through that reduces byte-identically to the spine).
 */
export type TaxOverlayConfig =
  | { readonly taxEnabled: false; readonly rmdEnabled: false }
  | { readonly taxEnabled: boolean; readonly rmdEnabled: boolean; readonly household: Household }

/** A tax-aware decumulation result: the spine's total-trajectory result (the only thing
 *  the outcome distribution reads), plus the final per-bucket balances + the taxable
 *  bucket's horizon-end cost basis (auxiliary ledger; the latter makes `finalBuckets.taxable`
 *  interpretable as value-vs-embedded-gain). NOTE (M6): `finalTaxableBasis`/`finalBuckets`
 *  are this RUN's horizon-end figures — and `simulate` calls the overlay with each path's
 *  OWN horizon (`min(sampled last death, maxHorizonYears)`), so per-path they ARE the
 *  sampled-death-year snapshot the P4 §1014/IRD leave-more objective needs; `simulate`
 *  collects them onto `Distribution.taxAware` (the solver output contract). */
export interface TaxAwareResult extends DecumulationResult {
  readonly finalBuckets: AccountBuckets
  /** The taxable bucket's cost basis at the end of the horizon (real $, finite per DND/009;
   *  0 when the portfolio depleted). Unscaled by market growth — appreciation is unrealized gain. */
  readonly finalTaxableBasis: number
  /** Σ of every year's federal income tax actually paid (real $; U3 · M6 — the solver output
   *  contract's lifetime-tax surface): the gross-up's ordinary + preferential cap-gains tax,
   *  read off the converged year as `grossWithdrawal − fundingNet − netAcaPremium` (the dollars
   *  that left BEYOND spending, Medicare cost, HSA-paid spend, and the ACA premium — each of
   *  those is its own surface). 0 with tax off. The FOURTH parallel ACCOUNTING surface: it
   *  never perturbs the reduce-to-spine total (the tax already left via the grossed-up
   *  withdrawal) and accrues AFTER the depletion check like its three siblings. PURE
   *  ACCOUNTING, never a solver search variable (insight 013 stays out of every residual). */
  readonly totalTaxPaidReal: number
  /** Σ of every year's pre-65 ACA net premium actually paid (real $; U3 · M3 Slice 4). 0 when the
   *  healthcare overlay is off / inert (healthcare disabled, no enrolled premium, or the age gate
   *  zeroed it). It NEVER perturbs the reduce-to-spine total: `terminalReal` already reflects each
   *  premium via the grossed-up withdrawal that funds it — this is the parallel ACCOUNTING surface. */
  readonly totalNetPremiumReal: number
  /** Σ of every year's post-65 Medicare premium cost actually funded (real $; U3 · M4): the base
   *  Part B premium + the IRMAA Part B/D surcharge, per Medicare-enrolled (≥65) member. 0 when the
   *  healthcare overlay is off / inert or nobody is ≥65. Like `totalNetPremiumReal` it is the parallel
   *  ACCOUNTING surface — `terminalReal` already reflects each cost via the grossed-up withdrawal that
   *  funds it, so this never perturbs the reduce-to-spine total. (The income-sensitive surcharge is the
   *  strategy-relevant slice; the base premium is the income-invariant remainder.) */
  readonly totalMedicareCostReal: number
  /** Σ of every year's QUALIFIED, MAGI-invisible HSA spend actually paid out of the hsa bucket
   *  (real $; U3 · M5). 0 when the hsa bucket is absent/empty or tax is off. The parallel ACCOUNTING
   *  surface, like its two siblings above: the spend already flowed through the year's outflow
   *  (`grossWithdrawal + hsaSpend` → stepYear) and the hsa ledger, so this never perturbs the
   *  reduce-to-spine total; accrued AFTER the depletion check (a year the portfolio could not fund
   *  accrues nothing). */
  readonly totalQualifiedHsaSpendReal: number
  /** The inherited IRAs' summed balance at the end of the horizon (real $, the Act 5 plan's U12; 0 when the
   *  portfolio depleted). PRESENT iff the run carried inherited ledgers. */
  readonly finalInherited?: number
}

/**
 * The optional per-year tax-input streams + the taxable cost basis, grouped into ONE object so
 * the two same-typed `number[]` streams (`ssBenefits`, `conversions`) can never be silently
 * transposed at a call site (a positional swap would compile clean and tax conversions as Social
 * Security — calm-but-wrong). The financial streams (`ssBenefits`/`conversions`/`initialTaxableBasis`)
 * are read ONLY when tax is ON; with tax OFF the overlay is a pure pass-through (reduce-to-spine),
 * so an absent object is the EXHAUSTIVE-OFF anchor.
 *
 * The streams are indexed by ABSOLUTE year and aligned to `netWithdrawals`; a missing tail entry
 * defaults to 0 (no benefit / no conversion that year — `?? 0`), NEVER ending the path (the
 * returns/withdrawals arrays govern the horizon). `simulate.ts` (M6a) supplies these alongside
 * `netWithdrawals` as independent per-year inputs.
 */
export interface TaxYearInputs {
  /** Per-year real Social-Security benefit (M4). Drives provisional-income SS taxation. */
  readonly ssBenefits?: readonly number[]
  /** Per year nobody works, the household's income above its spending (real $, 0 elsewhere): it pays the year's health
   *  premiums and income tax before savings pay any, as those bills stand at a conversion of $0 (a conversion's extra tax
   *  and premium come from savings). What it does not pay is the ledger row's `incomeLeft`; no balance takes it unless `incomeLeftSaved` rides. The year's `netWithdrawals` entry is 0 wherever this is above 0. On a spending rule's pass the rule forms
   *  its own from its start year on (`ruleIncomeAboveSpending`). Read only with tax on. ABSENT ⇒ 0 every year. */
  readonly incomeAboveSpending?: readonly number[]
  /** What {@link incomeAboveSpending} leaves after the bills is saved: it lands in taxable at year end, once, at full basis
   *  and with no growth in the year it lands (`OverlayParams.retiredIncomeSaved`). A year the money runs out saves nothing. */
  readonly incomeLeftSaved?: true
  /** Per-year requested Roth conversion (M5): pretax→roth relocation taxed as ordinary income.
   *  Clamped per year to `[0, priorYearEndPretax − RMD]` (RMD-first legality; the RMD is
   *  non-convertible). The conversion's principal is NOT spent — only its tax joins the gross-up.
   *  Gap 6's U2 (KTD1): an entry may instead be a LINE TARGET (`@shared/model`'s `ConversionLineTarget`) — the year converts the
   *  largest whole dollar in that same clamp whose settled year lands at or under the line's aim (KTD4), or $0 where
   *  the year's rules lack the line (KTD6). A malformed entry or a line outside the closed list fails loud. */
  readonly conversions?: readonly ConversionEntry[]
  /** The taxable bucket's cost basis at year 0 (real $). REQUIRED when tax is ON and the taxable
   *  bucket is non-empty — there is NO safe default (0 over-taxes every realization; the full value
   *  silently makes cap-gains a no-op), so an absent basis FAILS LOUD (burned/062). */
  readonly initialTaxableBasis?: number
  /** Per-year household regime (M6a): the survivor-aware filing / 65+ count / RMD-owner override
   *  {@link HouseholdYear}. Read whenever tax OR RMD is on (the survivor RMD-owner switch matters
   *  even with tax off); ABSENT ⇒ the static household every year (the verbatim M1–M5 path). It
   *  never threatens reduce-to-spine: under the EXHAUSTIVE OFF condition the gross-up is inert
   *  (gross = net) and the RMD is 0, so the regime changes nothing regardless of its contents. */
  readonly householdYears?: readonly HouseholdYear[]
  /** Per-year `bracket-fill` ceiling OVERRIDE (M6a · U11): the max DISCRETIONARY pre-tax draw
   *  that year. Read ONLY when the policy is `bracket-fill`. An EXPLICIT entry wins (the
   *  direct-caller / P4-solver injection seam — and the explicit `+Infinity` recovers
   *  pre-tax-first exactly); a MISSING entry is DERIVED in the year loop from the committed
   *  gross-independent income via `magiLandscape` (min of the bracket-edge / ACA-cliff /
   *  IRMAA-step rail headrooms, each active only where the engine actually prices it) — the
   *  old missing ⇒ +Infinity ⇒ silent pre-tax-first degrade is retired. */
  readonly bracketFillCeilings?: readonly number[]
  /** Per-person INITIAL pre-tax split (M6b·B), aligned by index to the household's canonical
   *  people (owner = 0, spouse = 1). Its sum MUST equal `initialBuckets.pretax` (validated).
   *  PRESENT ⇒ each spouse's IRA computes its OWN RMD on its OWN age (+ its own sole-spouse
   *  beneficiary for the Joint-Life divisor); a deceased spouse's IRA rolls to the survivor.
   *  ABSENT ⇒ the M6a AGGREGATE pool (all pre-tax attributed to the owner) — the verbatim
   *  M1–M6a path, byte-identical. Read only when the overlay is active (tax or RMD on); with
   *  the EXHAUSTIVE OFF condition the aggregate path runs and reduce-to-spine is untouched. */
  readonly initialPretaxByPerson?: readonly number[]
  /** The 59½ hold (`OverlayParams.retirementHold`): who has a Roth account. Needs the per-person split. */
  readonly retirementHold?: { readonly rothOwners: readonly boolean[] }
  // --- U3 · M3 Slice 4: the pre-65 ACA premium-funding streams. ABSENT / `healthcareEnabled` false
  //     ⇒ the healthcare-blind path (byte-identical to the M6b overlay). ACA is structurally coupled
  //     to tax (its MAGI comes from the gross-up's components), so `healthcareEnabled` with tax OFF
  //     fails loud (the overlay backstop, mirroring `simulate`'s validateParams). ---
  /** Master switch for the pre-65 ACA overlay. Per year it prices ONLY when ALSO a finite positive
   *  `enrolledPremium[t]` is supplied AND ≥1 living member is pre-65 (the age gate); otherwise the
   *  year is the tax-only gross-up (inert). REQUIRES `config.taxEnabled`. */
  readonly healthcareEnabled?: boolean
  /** Selects the ARPA/IRA ENHANCED applicable-% table (no 400%-FPL cliff; flat 8.5% open top band)
   *  over the statutory cliff regime. ABSENT/false ⇒ the statutory cliff regime. */
  readonly enhancedSubsidies?: boolean
  /** Per-year Second-Lowest-Cost Silver Plan benchmark premium (real $), the §36B PTC basis, indexed
   *  by ABSOLUTE year. In a priced year a MISSING/non-finite entry fails LOUD through the ACA solver's
   *  R19 backstop (burned/062) — `slcsp[t] = 0` is the EXPLICIT no-subsidy value, absent is an error. */
  readonly slcsp?: readonly number[]
  /** Per-year enrolled-plan premium the household pays BEFORE any PTC (real $), indexed by ABSOLUTE
   *  year. A finite positive entry in a pre-65 year triggers the outer ACA fixed point. */
  readonly enrolledPremium?: readonly number[]
  /** Who holds which cover before Medicare ({@link OverlayParams.preMedicareCover}): the split by person, and whether a $0
   *  benchmark means nobody gets the discount that year (`acaRegime.discountRulesInYear`). Absent ⇒ byte-identical. */
  readonly preMedicareCover?: readonly PersonCoverParts[]
  /** The 2 PRE-SIM IRMAA-MAGI values `[MAGI[−2], MAGI[−1]]` (real $), seeding the post-65 IRMAA
   *  feed-forward for sim years 0..lookback−1 (M4). Year t's surcharge keys off IRMAA-MAGI[t−2]; for
   *  t < lookback the lagged MAGI predates the sim, so it comes from here. REQUIRED (fail-loud) iff a
   *  member is Medicare-enrolled (≥65) in such a year — a default 0 would zero the surcharge → understate
   *  cost → overstate survival (burned/062). Read only when healthcare is on (⇒ tax on); inert otherwise. */
  readonly irmaaMagiSeed?: readonly number[]
  // --- C3 §3b: the per-person Medicare onset + the working-year IRMAA-MAGI override + the
  //     bridge-year mask. ALL THREE absent ⇒ the byte-identical pre-C3 overlay (the onset
  //     default IS today's biological predicate; the override write is `+ 0`; the mask arms
  //     are throw-or-nothing). ---
  /** Per-person Medicare-enrollment ONSET (sim-year terms), aligned to the household's CANONICAL
   *  people (owner = 0, spouse = 1 — the M6b alignment): person i is Medicare-enrolled from
   *  sim-year `medicareOnsetSimYear[i]` (≤ 0 = enrolled before the sim). ABSENT ⇒ biological 65
   *  (`ageInSimYear ≥ 65`) — provably today's predicate verbatim. ONLY the IRMAA gate + pricing
   *  count read it (`resolveYear`'s `medicareEnrolledCount`); `count65` stays BIOLOGICAL for the
   *  §63(f)/senior-bonus deduction stack and the ACA `pre65` denominator (a 65+ worker keeps the
   *  age-65 deduction and is not a marketplace member). The enrolled count intersects the LIVING
   *  set (a dead spouse is never billed) — a 4th consumer of OverlayPerson reference identity. */
  readonly medicareOnsetSimYear?: readonly number[]
  /** Per-year ADDITIVE working-year IRMAA-MAGI override (real $, ABSOLUTE-year-indexed): the
   *  recording sites write `irmaaMagiHistory[t] = override[t] + irmaaMagi(components)` — ADDITIVE,
   *  never replacement (a working-year conversion / claimed-while-working SS / a 73+ worker's RMD
   *  lands in the COMPUTED component; replacement or max() would understate; additive errs only
   *  conservative/later, and equals replacement in the common clamped working year whose computed
   *  MAGI is exactly 0). Covers the bridge years a lagged read can land on (the seed covers only
   *  `t < lookback` — structurally the ONLY window it can reach). */
  readonly irmaaMagiOverride?: readonly number[]
  /** Per-person Medicare-EXTRAS monthly premium (the ask-for-Medicare-extras unit — real $,
   *  aligned to the CANONICAL people: owner = 0, spouse = 1). Charged as a per-person
   *  HETEROGENEOUS Σ — each Medicare-priced year adds `Σ over medicareEnrolledIndices of
   *  extras[idx] × 12`, so each person's own premium ends at THEIR death and the surviving
   *  high-premium spouse keeps their FULL premium (count×avg is the forbidden shape — it
   *  reproduces the optimistic survivor under-charge). Gated by the SAME predicate as base Part B
   *  (healthcare on + ≥1 living member enrolled); grown each year ({@link medicareExtrasGrowth});
   *  EXCLUDED from the HSA qualified-spend `medicareCost` arg (Pub 969 — Medigap is not a qualified
   *  premium) while still joining the funding need. ABSENT / all-zero ⇒ byte-identical (Σ 0). */
  readonly medicareExtrasMonthly?: readonly number[]
  /** Per-year bridge-year mask (`bridge[t] = ∃i: t < retireOffset_i && t < deathOffset_i &&
   *  earnedIncomeReal_i > 0` — the bridge's own dead-earner predicate shape), assembled PER-PATH
   *  by `simulate` beside `householdYears` (zero-draw, CRN-safe). The overlay's two C3 fail-loud
   *  arms ride it: (1) the masked LAGGED-READ throw — `lag ≥ 0 && mask[lag]` with no finite
   *  override coverage of `lag` ⇒ throw (the true mirror of the `irmaaMagiSeed` throw: the lagged
   *  read otherwise returns a FINITE ≈$0 clamped-working-year MAGI → lowest tier → understated
   *  surcharge, SILENTLY); (2) the ACA price-gate arm — a PRICED ACA year at a masked `t` is
   *  wage-blind (MagiComponents has no wage component → phantom near-max PTC in the subsidy band,
   *  the OPTIMISTIC direction) ⇒ throw. HONEST LIMITATION (recorded, §3b): both arms are
   *  necessarily MASK-CONDITIONAL for a direct caller — an omitted mask is byte-identity-
   *  indistinguishable from a no-bridge run (`netWithdrawals` arrives pre-collapsed, so "bridge
   *  year" is structurally inexpressible without it); `healthcareStreams.ts` + this mask are what
   *  any bridge-carrying caller supplies. Absent ⇒ byte-identical (throw-or-nothing; burned/062). */
  readonly bridgeYearMask?: readonly boolean[]
  // --- U3 · M5: the HSA spend-side streams. ABSENT / `hsa` 0 ⇒ the 3-bucket path byte-identical. ---
  /** Per-year out-of-pocket QUALIFIED medical cost (real $), indexed by ABSOLUTE year. CAP-ONLY —
   *  PINNED: it sizes the HSA qualified-spend cap and NEVER joins the year's funding need (the
   *  household retirement-spend figure is DEFINED as already including OOP medical — the containment
   *  premise; premiums are the only health cost priced on top). A missing tail entry ⇒ 0 (no OOP that
   *  year). Read only when tax is ON and the run has a live hsa bucket; inert otherwise — at `hsa = 0`
   *  an OOP-bearing year's gross need is UNCHANGED (the falsifiable cap-only contract). */
  readonly oopMedical?: readonly number[]
  /** WHICH canonical person owns the household HSA (0 = owner, 1 = spouse — the `people` index,
   *  M6b alignment). The 65+ Medicare-premium spend privilege keys to the OWNER's age, never the
   *  spouse's (Pub 969 via `hsaFourthBucketRules`), so the identity moves the answer: REQUIRED
   *  (fail-loud, burned/062 — a person-0 default is an in-range default) whenever tax is ON and the
   *  run can ever hold HSA dollars (initial balance OR a positive hsa contribution inflow — the C2
   *  `hsaLive` property). On the owner's death the HSA rolls to the surviving spouse (the
   *  spouse-beneficiary assumption) and the privilege re-keys to the survivor's age IMMEDIATELY
   *  (ownership transfers at death — unlike IRMAA's +2yr billing lag). v1 models ONE household HSA;
   *  the contribution side (C2) routes each person's hsa stream into this one household bucket. */
  readonly hsaOwnerIndex?: number
  // --- C2: the accumulation contribution inflows. ABSENT ⇒ the byte-identical decumulation-only
  //     overlay (every read is `?? 0` and every fold is `x + 0`, exact IEEE no-ops). ---
  /** Per-year, PRE-COLLAPSED per-bucket contribution inflows (C2 §2c), indexed by ABSOLUTE year,
   *  AUXILIARY (a missing/short/holed entry ⇒ a $0-inflow year, never the end of data). The
   *  CALLER assembles these PER-PATH (§7's B×C consequence): person-keyed streams → the
   *  alive∧working filter (`t < deathOffset_i && t < retire_i`) → the HSA owner-enrollment
   *  zeroing → person→bucket aggregation — assembling death-truncation here per-path is what
   *  stops a dead spouse's phantom contributions resurrecting at the overlay layer. Each year's
   *  amounts are credited END-OF-YEAR at face value AFTER the bucket-scale (stepYear owns the
   *  crediting convention, contract #3); they never enter the draw pool, the withdrawal
   *  allocation, the RMD forced-excess base, or the basis pro-rata denominator (an end-of-year
   *  arrival is not drawable, convertible, or RMD-base in its arrival year). */
  readonly contributions?: readonly YearContribution[]
  // --- R40: the ongoing other-income TAXABLE feeds (KTD-9's structural split). ABSENT ⇒ the
  //     byte-identical no-income overlay (every read is `?? 0` and every fold is `x + 0`). ---
  /** Per-year ongoing other-income taxable that enters the GROSS-UP (seam 2; ABSOLUTE-year-indexed,
   *  AUXILIARY — a missing/short entry ⇒ a $0 year). Added to `nonSSordinary` at the single producer
   *  (`solveGrossWithdrawal`), so SS-§86 / ACA-MAGI / IRMAA-MAGI all rise by it ONCE (KTD-1); it ALSO
   *  nets the withdrawal upstream (seam 1, in `simulate`). The UNCLAMPED-year taxable: the income funds
   *  the spend, the portfolio funds its tax. (The clamped working-year taxable rides the IRMAA-only
   *  feed below, never this one — KTD-9.) */
  readonly ongoingTaxableGrossUp?: readonly number[]
  /** Per-year ongoing other-income taxable that lifts IRMAA-MAGI ONLY (KTD-9; ABSOLUTE-year-indexed,
   *  AUXILIARY). The §7-CLAMPED working-year taxable: the wages fund its tax OUTSIDE the portfolio, so
   *  it must NOT mint a phantom gross-up withdrawal — but it STILL belongs in IRMAA-MAGI, where the
   *  wages-only override does not reach (the engine owns each modeled stream's IRMAA-MAGI in ALL years,
   *  clamped and unclamped). Recorded ADDITIVELY at the IRMAA-MAGI history site, counted exactly once;
   *  it never mints a gross-up WITHDRAWAL and never reaches ACA-MAGI (a clamped working year prices no
   *  ACA). It DOES sit in the year's tax base since the working-year tax floor (2026-10-20, KTD2): the
   *  same dollars ride {@link workingYearOutsideIncome}'s `ordinaryBase` — the ordinary base, the §86
   *  provisional, the senior-bonus MAGI, the gain-stacking base and NC's base — as income whose own tax
   *  the household pays outside the portfolio (only what the PORTFOLIO's income adds on top is funded). */
  readonly ongoingTaxableIrmaaOnly?: readonly number[]
  /** The 3.8% surtax build (`docs/plans/features/niit-surtax-build-spec.md`, KTD3/KTD4): per-year the part of
   *  {@link ongoingTaxableGrossUp} that is net investment income — a rental's, an `other` stream's and an annuity's
   *  bought with after-tax money taxable part, never a pension's, alimony's or a retirement-account annuity's
   *  (ABSOLUTE-year-indexed, AUXILIARY — a missing/short entry ⇒ a $0 year). The UNCLAMPED years only: a clamped
   *  year's investment part rides {@link WorkingYearOutsideIncome.ordinaryBaseInvestment}. `simulate` supplies it
   *  only when a stream carries investment income (absent ⇒ every year $0). Priced since the surtax build's U3 (the 3.8% surtax, `taxCore.netInvestmentIncomeTax`). */
  readonly ongoingInvestmentGrossUp?: readonly number[]
  /** The working-year tax floor (2026-10-20 — `docs/plans/features/working-year-tax-floor-build-spec.md`):
   *  per-year OUTSIDE income of each §7-CLAMPED working year, ABSOLUTE-year-indexed, a HOLE in every
   *  unclamped year. A present entry prices that year's tax as what the portfolio's own income adds on
   *  top of the household's pay and investment income, plus SS's own tax ({@link prepareWorkingYearFloor});
   *  a hole is the literal pre-floor year. `simulate` builds it from the SAME `cashTermsForYear` call
   *  that decides the clamp, whenever the accumulation construct rides with tax on. THE CROSS-CHECK
   *  (R8): with tax on, the construct marker (`contributions` present) AND `bridgeYearMask` present,
   *  every masked year must carry an entry and every entry must sit on a masked year — under the
   *  construct the mask IS the clamp (`∃` a living worker), so a mismatch is a wiring fault and throws
   *  (a silently dropped floor re-opens the wage-blind optimistic year). A present entry is finite ≥ 0
   *  in every field; an entry with no construct marker throws (a floor needs a clamp to describe). */
  readonly workingYearOutsideIncome?: readonly (WorkingYearOutsideIncome | undefined)[]
  /** The working-year pay check (2026-10-21 — `docs/plans/features/working-year-pay-check-build-spec.md`,
   *  KTD6): per-year {@link WorkingYearCheckTerms} of each §7-CLAMPED year, ABSOLUTE-year-indexed, a HOLE
   *  in every unclamped year. `simulate` builds it from the SAME `cashTermsForYear` call as the floor's
   *  stream, and supplies it only when the household answered W. A present entry runs the check: the
   *  year's shortfall ({@link workingYearCashLines}) is added to `fundingNet` and drawn like any other
   *  need. ABSENT ⇒ no year is checked (the pre-check overlay, byte-identical). THE CROSS-CHECK (KTD16,
   *  the floor's R8 mirror): a present entry is finite ≥ 0 in every field; an entry needs tax on and the
   *  construct marker (`contributions`); and a stream that is supplied must carry an entry in EXACTLY the
   *  years the floor's stream does (the floor's own check ties those to the bridge mask) — a check with no
   *  floor would have no tax to read, and a floored year with no check silently drops its shortfall (the
   *  rosy direction). */
  readonly workingYearCheck?: readonly (WorkingYearCheckTerms | undefined)[]
  /** Build 2, the working-year left over (`docs/plans/features/working-year-surplus-build-spec.md`, R8–R11,
   *  KTD3): the whole-dollar year-0 Left over a "saved" answer was given against. PRESENT ⇒ each checked year
   *  in which everyone is alive (its terms' `allAlive`) credits
   *    min(cash, its printed grain, year 0's printed Left over on THIS path, this figure)
   *  to the taxable account at year end — `stepYear`'s contribution argument, the taxable fold after the growth
   *  scale, the basis at full value, and both arms of the knife-edge branch, never `contributionTotal` — and a
   *  credit at or below 0 is skipped. A short year has no left over, so it credits nothing; a depleted year
   *  forfeits the credit as it forfeits a deposit; a path whose year 0 is not a checked year credits nothing.
   *  The grain is the money picture's own (`moneyGrain.ts`), so a credit never exceeds the dollar the household
   *  was shown. ABSENT ⇒ no credit code runs and year 0's figure is never computed (byte-identical by
   *  construction). THE BACKSTOP (R11): a whole dollar from 1 to `ENGINE_MAX_DOLLAR`; a `workingYearCheck`
   *  stream must be SUPPLIED (an empty one is an offset-0 candidate: nothing to credit, never a throw); and a
   *  stream with any entry must carry year 0's. */
  readonly workingYearLeftOverSavedReal?: number
  /** The Act 5 plan's U12: one ledger per inherited IRA (`OverlayParams.inheritedIras`, passed through). PRESENT ⇒
   *  each ledger sits inside the authoritative total (`initialBuckets` plus the ledgers' balances is the opening
   *  total), pays out its paced withdrawal toward the year's need first, is the year's last source, and leaves the
   *  run in the year after the heir's death when it was left to someone else. Needs tax on (it throws
   *  otherwise). ABSENT ⇒ every term below is structurally absent: byte-identical (AE7). */
  readonly inheritedLedgers?: readonly InheritedLedgerParams[]
  /** Gap 5's U2: one-time money in (`OverlayParams.oneTimeInflows`, passed through; KTD1 to KTD3, KTD12). PRESENT ⇒
   *  each item whose calendar year is the loop's year adds its cash to the year-end taxable credit, at the same four
   *  sites as build 2's left-over credit (`stepYear`'s contribution, the basis at full value, the taxable fold after
   *  the growth scale, the knife-edge branch) and never to `contributionTotal`, which feeds the ACA empty-overlap
   *  throw; a couple's one-person item left to someone else counts only while its heir is living; a year that runs
   *  the money out forfeits it. Needs tax on (it throws otherwise). ABSENT ⇒ every site reads build 2's credit alone
   *  and no row carries a one-time field: byte-identical. U9: an item carrying `homeSale` also charges its taxed slice
   *  in its year (KTD6 to KTD8) — the federal gain, §86, both MAGIs, the state's own two channels, the working-year
   *  charges, the bracket-fill rails and the row's `homeSaleTaxedGain`; a list with no sale runs none of that code. */
  readonly oneTimeInflows?: readonly OneTimeInflowParams[]
  /** The yearly yield build's U3 (KTD4): the taxable money's yield profile (`OverlayParams.taxableYield`, passed through
   *  presence-keyed by `simulate`). Checked here ({@link taxableYieldProfileValid}, the backstop) and charged since U4
   *  (KTD6): with tax on, each year whose opening taxable balance is above $0 pays that balance times the running profile
   *  ({@link taxableYieldForYear}; `pool` at year 0, re-weighted toward `built` only when run-built money lands, KTD7).
   *  ABSENT ⇒ no yield: every reader keeps its literal expression. */
  readonly taxableYield?: TaxableYieldProfile
  /** The capital loss carried into year 0 (`OverlayParams.capitalLossCarryover`, passed through presence-keyed by
   *  `simulate`): finite, above $0, tax on. ABSENT ⇒ no loss code runs. */
  readonly capitalLossCarryover?: number
  /** The household's set withdrawals (`OverlayParams.setWithdrawals`, passed through presence-keyed). ABSENT ⇒ none. */
  readonly setWithdrawals?: SetWithdrawalParams
  /** What the household could itemize, on this path ({@link ItemizedPath}). ABSENT ⇒ the standard deduction, and no itemizing
   *  or IRA gift code runs. */
  readonly itemized?: ItemizedPath
  /** The engine-stresses plan's KTD3 (`SimulationParams.stockShocks`, passed through presence-keyed by `simulate`, which
   *  has already set each shock year's stock return to a nominal 0, real `1/(1 + i + s) − 1`). PRESENT ⇒ each shock year opens with the state's stocks
   *  fallen by the drop (`droppedState`) and every balance inside the state's total scaled by the state's own ratio: the
   *  four buckets, each person's pre-tax ledger and every inherited ledger. The taxable basis doesn't move (a fall in
   *  price is not a sale). ABSENT ⇒ no drop code runs: byte-identical. */
  readonly stockShocks?: readonly StockShock[]
  /** The mix that shifts (`SimulationParams.stockWeightByYear`, passed through presence-keyed by `simulate`): the stock
   *  share each sim year's `stepYear` rebalances to, one entry per year of the horizon (a short list THROWS). Entry 0 is
   *  the `stockWeight` argument (`validateParams`), which still splits the opening state. ABSENT ⇒ every year reads
   *  `stockWeight`, the same number in the same expressions: byte-identical. */
  readonly stockWeightByYear?: readonly number[]
  /** The engine-stresses plan's KTD5 (`SimulationParams.taxRateFactor`, passed through presence-keyed by `simulate`):
   *  the multiple of every tax rate a stress copy charges, handed to each producer the year loop calls — the gross-up's
   *  federal and state tax, a clamped year's floor and charge, and its pay check's payroll tax. ABSENT ⇒ no factor reaches
   *  any producer: byte-identical. */
  readonly taxRateFactor?: number
  /** Higher premiums (`SimulationParams.medicarePremiumFactor`, passed through presence-keyed by `simulate`): the multiple
   *  of every year's Part B premium and income surcharge, bound once into the run's Part B pricing. ABSENT ⇒ the
   *  schedule is the one it always was: byte-identical. */
  readonly medicarePremiumFactor?: number
  /** The engine-stresses plan's KTD6 (`SimulationParams.inflationShift`, passed through presence-keyed by `simulate`): the
   *  points a stress copy's prices rise faster every year, read by every frozen figure the year loop deflates (through the
   *  year's context, {@link OverlayYearContext.priceShift}) and by the taxable basis' yearly price step. ABSENT ⇒ every
   *  reader is handed 0, which leaves each price level's bits as they were: byte-identical. */
  readonly inflationShift?: number
  /** The household's own inflation (`SimulationParams.inflationRate`), presence-keyed as the shift is. */
  readonly inflationRate?: number
  /** Map gap 9 (the reacting-spending plan's KTD2, KTD6; `simulate` spreads it into ONE call, never into the inputs the
   *  passes share): `record` makes this the ENTERED pass, which writes each year's watched dollars and year-end credits
   *  for the rule's pass (an observation it never reads); `pass` makes this the RULE'S pass, whose year net is formed
   *  after the year's market drop and before the first reader of the net, and whose funded year is settled after the
   *  growth. ABSENT ⇒ no rule code runs: every reader keeps the literal `netWithdrawals[t]`. */
  readonly spendingRule?: RuleLoop
  /** PROBE-ONLY — the pay check's observation hook ({@link WorkingYearProbe}); never set by product code. */
  readonly _workingYearProbe?: WorkingYearProbe
  // --- U6/U7 band fan: an OPTIONAL output sink (not an input). ABSENT ⇒ no observation, the
  //     pre-fan path verbatim. ---
  /** An optional sink the caller passes to OBSERVE the per-year portfolio total: each iterated
   *  year pushes `totalValue(state)` AFTER that year's `stepYear` (index t = the value at the END
   *  of sim-year t; the depletion year pushes exactly $0 — the ruin floor records itself). A PURE
   *  OBSERVATION — writing to an injected array changes no computation, so a run WITH the sink is
   *  byte-identical to one without it (the reduce-to-spine band-fan guard). Years after depletion
   *  are not iterated (the loop breaks); the CALLER fills those alive-but-broke years as $0 from
   *  the path's own horizon (the overlay does not know the couple's death year). Mutable by
   *  contract (the overlay pushes into it), unlike the readonly input streams above. */
  balancesOut?: number[]
  // --- P3·U11 healthcare readout: a second OPTIONAL output sink (the balancesOut twin). ---
  /** An optional sink observing the per-year HEALTHCARE quantities the overlay already computes
   *  and previously discarded. One entry per FUNDED year, pushed at the same after-the-depletion-
   *  check site the Σ accruals use (a year the portfolio could not fund records nothing — the
   *  sibling rule), so each array's length ≤ the funded-year count and the arrays stay index-
   *  aligned with each other. A PURE OBSERVATION — byte-identical with or without the sink. */
  healthOut?: HealthYearSink
  /** The year-by-year table's sink (workbench plan U3, KTD5): one {@link LedgerLoopRow} per funded
   *  year, pushed at the end of the year's body once the ledgers are re-derived, then one flagged row
   *  for the year the money runs out (`ranOut`). Needs tax on (it throws otherwise). A PURE
   *  OBSERVATION: byte-identical with or without it. */
  ledgerOut?: LedgerLoopRow[]
  /** The year after a run-out's sink (`docs/plans/features/after-run-out-build-spec.md`, KTD1 to KTD4;
   *  {@link RunOutTailEntry}). On a run that runs out in year D it receives the run-out year's entry, its shortfall from
   *  the depletion test's own figures (copied at the break, KTD4), then one entry per year from D + 1 to the run's last
   *  year: for a retired year, the tax and premiums (the marketplace premium after its credit before 65) that year's own
   *  income still pays with nothing left to draw, priced after the loop by {@link priceRunOutTail} through the year's own
   *  context, the gross-up at net 0 on an empty pool and Medicare's two-year income lookback continued on a copy of the
   *  history (KTD2); for a clamped working year, a marker, the year walked only to write its history entry (U10). A run
   *  that lasts adds nothing. Needs tax on (it throws otherwise, `ledgerOut`'s twin). ABSENT ⇒ no capture and no tail
   *  run: byte-identical by construction.
   *  A PURE OBSERVATION: the tail writes nothing but its own entries. */
  runOutTailOut?: RunOutTailEntry[]
}

/** The per-year healthcare observation arrays (P3·U11 — parallel, index-aligned, one entry per
 *  funded year). The overlay PUSHES; the caller aggregates (medians / fractions across paths). */
export interface HealthYearSink {
  /** Net ACA premium paid that year (enrolled − PTC, ≥ 0; 0 in a non-priced year). */
  readonly acaNetPremium: number[]
  /** Base Medicare cost that year (base Part B × enrolled count × 12 — income-invariant). */
  readonly medicareBase: number[]
  /** IRMAA surcharge that year (the income-sensitive step on top of the base, per person
   *  × enrolled count × 12) — SPLIT from the base so the danger-years story is tellable. */
  readonly irmaaSurcharge: number[]
  /** Medicare-EXTRAS cost that year (Σ over living∩enrolled of each person's own premium × 12)
   *  — its OWN line, SPLIT from `medicareBase` so the base-Part-B readout never silently
   *  inflates (and the base − surcharge subtraction stays exact). */
  readonly medicareExtras: number[]
  /** The Medicare-ENROLLED count the base line was billed on that year (`resolveYear`'s
   *  living ∩ enrolled, per-person onset-aware) — index-aligned with `medicareBase`, so the
   *  readout can say WHO the base figure covers (council 2026-09-13: the health sheet's
   *  enrollment frame reads this, never a UI-side biological age-65 proxy). 0 when nobody is
   *  enrolled (a pre-65 year, or a year the regime is absent). */
  readonly medicareEnrolled: number[]
  /** The year's converged ACA-MAGI (full-SS calculator) — the readout's empirical anchor. In a
   *  §7-CLAMPED working year (the working-year tax floor) it is a MIXED figure: the portfolio's own
   *  income, plus a taxable SS computed on a provisional that also carries the household's pay and
   *  investment income (which the components themselves exclude). The date's readout carries such
   *  years (`DateReadings.health`) and no page reads this field off one (`healthCareView.ts`). */
  readonly acaMagi: number[]
  /** The year's IRMAA-MAGI (taxable-SS calculator) — the distinct second anchor (mixed in a clamped
   *  working year, exactly as `acaMagi` above). */
  readonly irmaaMagi: number[]
  /** The year's FULL Social Security benefit — the converged `ssBenefitFull` component both MAGIs
   *  read (observed, never consumed): the health sheet prices the benefit taxation a converted
   *  dollar triggers off it, since the two MAGIs' medians cannot be subtracted back into it. */
  readonly ssBenefit: number[]
  /** The year's net investment income as the surtax was charged on it (the surtax build's U4, KTD9): the converged
   *  components' `realizedGain` (the draw's realized gain plus a sale's taxed part) plus the year's ongoing investment
   *  part, the same `gain + ongoingInvestment` the gross-up hands `ordinaryPlusCapitalGainsTax`. In a §7-CLAMPED working
   *  year it is the portfolio's part alone (the outside income's investment part rides the floor; the ongoing vector
   *  carries unclamped years only), unread there: no page reads it off a date's readout. Observed, never consumed. */
  readonly investmentIncome: number[]
  /** The year's AGI (the yearly yield build's U4, KTD13): the converged components' `nonSSordinary + realizedGain +
   *  ssBenefitTaxable` — the Medicare income LESS tax-free interest, which the readout cannot recover from medians.
   *  In a clamped working year it leaves out pay, so no page reads it there. Observed, never consumed. */
  readonly agi: number[]
  /** The year's tax-free interest (U4, KTD13): the converged components' `taxFreeInterest` (0 in a year with none).
   *  Observed, never consumed. */
  readonly taxFreeInterest: number[]
  /** The year's deductible costs as its tax read them (`MagiComponents.itemized`). Present only when the run carries
   *  {@link TaxYearInputs.itemized}. Observed, never consumed. */
  readonly itemized?: ItemizedYear[]
  /** The year's income tax the portfolio funds (`taxPaidThisYear`: federal, state and the 3.8% surtax, the same figure the
   *  ledger's `taxPaid` and the lifetime tax sum read). Observed, never consumed: the health sheet's conversion tile prices
   *  a conversion that crosses the marketplace line as a block, from this figure and the net premium in two runs on the
   *  same futures, one without that year's conversion. */
  readonly taxPaid: number[]
  /** The year's Roth conversion as the overlay made it (`conversion`: the requested figure clamped to the pre-tax money
   *  left after the year's required withdrawal; 0 in a year with none). Observed, never consumed: the conversion tile reads
   *  whether the anchor year carries one, and how much, off this, never off the draft (insight 132). */
  readonly conversion: number[]
  /** The year's ACA cliff state: 1 = priced and landed strictly over the 400%-FPL cliff
   *  (PTC 0); 0 = priced, under (or at) the cliff; -1 = not an ACA-priced year. */
  readonly acaCliffState: number[]
  /** The year's reach to help with copays and deductibles (`healthOverlay.withinCopayHelp` on the year's `acaMagi`, its
   *  people living and its calendar year): 1 = priced on the marketplace and at or under that help's line; 0 = priced,
   *  over it; -1 = not a year priced on the marketplace (the ledger's `acaIncome` presence, the tray gate's population).
   *  Observed, never consumed: the readout counts the futures with a year at 1. */
  readonly acaCopayHelp: number[]
  /** Each person's part of the year's premiums, in the run's people order (`healthOverlay.premiumsByPerson`: the same split
   *  the ledger's row carries), and who is alive in the year. Filled only where the caller gives the array. Observed, never
   *  consumed. */
  readonly people?: { readonly premiums: readonly PersonPremiums[]; readonly alive: readonly boolean[] }[]
}

/** One year's per-person, per-bucket contribution inflow (C2). All real $, finite ≥ 0
 *  (NaN-first-guarded at BOTH validateParams and the overlay backstop — insights 008/010).
 *
 *  EVERY channel is PER-PERSON (aligned to the household's canonical people: owner = 0,
 *  spouse = 1) — deliberately, not just pretax: per-person attribution is what lets the
 *  overlay DEATH-VET every credit (a nonzero slot on a DEAD person fails loud on all four
 *  channels). The C2 boundary review's wave-2 panel proved the alternative untenable both
 *  ways: an unattributable aggregate scalar can NEVER be death-vetted (the phantom dead-
 *  spouse credit lands silently — optimistic), while a blunt "reject any aggregate when
 *  someone is dead" throws on the LEGITIMATE surviving-worker contribution simulate itself
 *  emits. Attribution dissolves the dilemma. The overlay sums each channel internally. */
export interface YearContribution {
  /** → the taxable bucket; each dollar enters at FULL basis (after-tax: basis += Σ, UNSCALED). */
  readonly taxableByPerson: readonly number[]
  /** → the pretax bucket, incl. the employer match (match → pretax even on a Roth 401(k)
   *  deferral — the confirmed default rule). When the per-person pre-tax ledger is active each
   *  slot credits its OWN person's ledger (an aggregate-only credit would desync next year's
   *  per-person RMD — the no-parallel-ledger-drift contract). */
  readonly pretaxByPerson: readonly number[]
  /** → the roth bucket. */
  readonly rothByPerson: readonly number[]
  /** → the hsa bucket (already owner-enrollment-zeroed by the caller's assembly — C2 §3b). */
  readonly hsaByPerson: readonly number[]
}

const EMPTY_BUCKETS: AccountBuckets = { taxable: 0, pretax: 0, roth: 0, hsa: 0 }

// The statutory age threshold for the §63(f) age-65 additional standard deduction AND the
// OBBBA senior bonus. It is structurally embedded in the constant identifiers themselves
// (`age65Addition*`, `seniorBonus.perPerson65Plus`), not a free-floating sourced figure, so
// it is named here rather than added to the curated constants table.
const AGE_65_THRESHOLD = 65

// Gross-up fixed-point controls. The per-year map gross ↦ net + tax(gross) is a monotone,
// continuous, piecewise-linear self-map that starts below its UNIQUE fixed point and converges
// from below at a linear rate set by the worst-case effective marginal rate k = d(tax)/d(gross)
// of a marginal PRE-TAX gross dollar. That dollar lifts ordinary taxable income by (1 +
// ssInclusionSlope) — the Social-Security "tax torpedo" (M4): an extra ordinary dollar pulls up
// to 0.85 of an SS dollar into taxation (income response ≤ ×1.85) — and, with the realized
// capital gain stacked on TOP of ordinary taxable income (M5), pushing ordinary income up also
// shoves that fixed gain block ACROSS a cap-gains rate breakpoint, owing the rate JUMP on the
// shifted dollars.
//
//   k = (m_ord + j) × (1 + ssInclusionSlope) + m_state × (1 + stateSSInclusionSlope)
//
// where m_ord ≤ 0.37 is the ordinary marginal rate and j is the cap-gains rate jump at a
// STRADDLED breakpoint (0.15 at the 0→15% point, 0.05 at the 15→20% point; 0 if the gain block
// straddles neither). M4's worst case was k = 0.37 × 1.85 ≈ 0.685 (top 37% bracket, torpedo
// uncapped). M5's worst REACHABLE corner is HIGHER: ordinary taxable income parked in the 35%
// bracket with a realized-gain block straddling the MFJ 15→20% cap-gains breakpoint while the
// torpedo is still uncapped → k_fed = (0.35 + 0.05) × 1.85 ≈ 0.74. Witness: nonSS pre-tax draw +
// conversion ≈ $150k, a huge SS benefit (~$0.8M, keeping taxable-SS uncapped: 0.85·SS still
// above the inclusion) so ordinary income ≈ $645k → ordinary taxable just under the 15→20%
// breakpoint with the gain on top, senior bonus long gone, marginal dollar pre-tax-sourced.
//
// THE STATE TERM (the state-tax unit — a correctness obligation, insights 006/007). A marginal
// pre-tax gross dollar now ALSO owes the flat state rate m_state on the state's ordinary base. The
// roster's income-tax states (NC ≈0.04, PA ≈0.03) EXEMPT Social Security, so `stateSSInclusionSlope
// = 0` — the state term rides WITHOUT the ×1.85 torpedo — and their FLAT rate has no bracket jump,
// so the term is a constant m_state ADDED UNIFORMLY across every federal regime (it never shifts
// WHICH corner is worst). k_state = m_state × (1 + 0) ≈ 0.04 (NC, the higher of the two). So at the
// federal-worst corner k_total = k_fed + k_state ≈ 0.74 + 0.04 ≈ 0.78 < 1 — still a contraction, and
// the sup is still the SAME self-limiting cap-gains-straddle corner (the state term lifts every
// regime's k equally). FUTURE LANDMINE (S2.8, the standing constraint): a GRADUATED state (SC/GA/DE)
// would add a state marginal rate that VARIES across a STATE bracket edge — a NEW straddle channel
// that could open a k ≥ 1 corner (the exact insight-007 disjointness risk). Re-derive k the instant a
// graduated state joins the roster; a FLAT state can only lift k by a constant, never re-order corners.
//
// The other corners are all LOWER and mutually DISJOINT by income region: the 37% bracket sits
// ABOVE both cap-gains breakpoints (j = 0 → k = 0.685); the 0→15% straddle needs the 12% bracket
// (k ≈ 0.50); the senior-bonus phase-out band sits at ≤ 24% with the torpedo often capped
// (k ≲ 0.61 — re-derived 2026-09-25 for the PER-PERSON phase-out, Schedule 1-A: a both-65+ couple's
// deduction falls 0.12 per MAGI dollar, not 0.06, so the band's worst reachable corner — the 0→15 %
// straddle in the 12 % bracket, torpedo uncapped — is (0.12 + 0.15) × 1.85 × 1.12 + 0.04 ≈ 0.60. The
// band closes at $250k of MAGI; it reaches the 24 % bracket only in its last ~$2.8k (AGI ≈ $247.2k–
// $250k at 2026 figures), where even an uncapped torpedo gives 0.24 × 1.85 × 1.12 + 0.04 ≈ 0.54.
// Both under 0.78.) So the federal-only k_sup ≈ 0.74 (≈ 0.78 with the state term, below). IMPORTANT: the contraction is NOT automatic — the UNCONSTRAINED
// sum of marginal channels (ordinary + torpedo + senior-bonus + cap-gains straddle) exceeds 1, so
// slope < 1 rests entirely on these regimes being unreachable simultaneously. A future constants
// change (a breakpoint shift) could open a k ≥ 1 corner and silently break convergence — re-derive
// k if the breakpoints move (insight 006: a probe that "confirms" the old k is usually sampling
// the wrong regime; the cap-gains corner is invisible to a pre-tax-only / large-net probe).
// THE SUNSET (council 2026-07-09): the senior-bonus phase-out channel exists ONLY in calendar
// years [2025..2028] — in a post-sunset year that corner vanishes entirely, so per-year k can
// only SHRINK below the bound above. The k_total ≈ 0.78 witness never used the bonus channel
// (senior bonus long gone at ~$645k ordinary), so the bound and its pass count are year-invariant.
//
// THE WORKING-YEAR FLOOR (2026-10-20 — KTD3 / KTD11 of `docs/plans/features/working-year-tax-floor-
// build-spec.md`; the derivation the council's dissent named as a flip condition, "the preferential k
// exceeds about 0.78"). In a §7-clamped year the map is gross ↦ net + max over the readings r of
// [T(base_r + P(gross)) − T(base_r)] + T(0, ss), and each reading is the SAME monotone map with a
// YEAR-CONSTANT base:
//   - EXCLUDED (B) and ORDINARY (B + I): the base sits in the ordinary argument exactly where a year-
//     constant conversion or `ongoingTaxable` sits, so the corners above already range over it;
//   - PREFERENTIAL (ordinary B, gain I): I is a year-constant gain block in the gain argument and in
//     §86's other income, stacked UNDER the draw's own realized gain — the corner algebra never asked
//     where the gain block comes from, so k = (m_ord + j) × (1 + ssInclusionSlope) + m_state is
//     unchanged: the 0→15 % straddle needs ordinary taxable income under the 0 % edge (Rev. Proc.
//     2025-32 §4.03: $98,900 MFJ / $49,450 single), inside the 12 % bracket ($100,800 / $50,400) —
//     k ≲ 0.60 even with the per-person senior-bonus phase-out; the 15→20 % straddle ($613,700 MFJ) sits
//     in the 35 % bracket — k ≲ 0.78, the same sup.
// Subtracting the year-constant T(base_r) (or T(0, ss)) changes no slope; a max of monotone k-Lipschitz
// maps is monotone and k-Lipschitz; and the EXACTNESS branch (`baseTax === zeroTax`) is chosen once per
// year, so each pass evaluates one fixed formula. The state half is ONE increment over a constant base
// (NC takes B + I once, at its flat rate), added beside the federal max, so it adds the same m_state ≈
// 0.04 to the sum's slope whichever reading wins. So k_sup ≈ 0.78 stands, the dissent's flip condition
// does not fire, and the cap stands. Measured (the 2026-10-20 review's faithful-copy probe): worst 67
// passes over a 24k-point B × I × SS × NC × filing grid, no non-convergence. FLOAT: at an absurd base the T(base + P) − T(base) cancellation quantizes the
// increment at about ulp(T(base)) — roughly $1e-4 at B = $1e12, above GROSS_UP_EPSILON — but the map
// stays monotone on that staircase, so the iteration still lands on an exact fixed point (|Δ| = 0):
// measured converging to B = $2e12, I = $1e12, a sub-cent quantum, never a throw.
//
// A HOME SALE'S SLICE (gap 5's U9, insight 007's re-check): the slice is a gross-independent constant in the gain
// argument and §86's other income — the preferential reading's I above, stacked the same way — and a flat-rate constant
// on a priced state's own channel, so it adds no slope and k_sup ≈ 0.78 stands: it can only move WHICH regime a year
// sits in (a big slice caps the torpedo or closes the senior-bonus band, both lowering k). What it does lift is the
// tax carried AT the straddle corner, no longer the bounded ~$0.7M of corner (1) below: each slice is under
// ENGINE_MAX_DOLLAR (validateParams), so a year's tax stays inside the ~$10^13 the unbounded tail (2) already budgets,
// and past ~$4.5e8 of tax the float staircase (spacing ≈ 2.2e-16 of the gross, the FLOAT note above) caps the passes
// near ln(4.5e15)/ln(1/0.78) ≈ 145 whatever the size — the U9 test runs a sale at the dollar ceiling to convergence.
//
// THE 3.8% SURTAX (the surtax build's U3, KTD7 of `docs/plans/features/niit-surtax-build-spec.md`; insight 007's
// re-check). The surtax is 0.038 × min(NII, MAGI − line), line = the statute's $250,000 joint / $200,000 single over the
// year's price index. It adds slope on ONE side at a time, and k is re-derived through the Social Security torpedo's
// bound, not a bracket cap — the naive +0.070 (0.038 × 1.85) on every corner above would ask ~284 passes at corners the
// bound shows unreachable.
//   - WHERE EACH SIDE BINDS. The MAGI side binds only where MAGI less investment income is under the line; a pre-tax
//     dollar then owes 0.038 on each dollar of MAGI it adds (× 1.85 while the torpedo is uncapped). The torpedo's
//     1.85 also needs taxable benefits below 85 % of the benefit. Together these bound provisional income by
//     (line − the 50 % band's $6,000 joint / $4,500 single) ÷ 0.85 + §86's second base: about $331,000 joint and
//     $264,000 single in 2026, all deflating together. Taxable benefits ride on top, up to about the line, so the
//     ordinary base reaches about $434,000 joint and $346,000 single. Where investment income binds, a pre-tax dollar
//     adds no surtax at all; a taxable-funded (gain) dollar adds 0.038 itself.
//   - THE CORNERS, each with NC's ≈0.04 (checked against the 2026 constants):
//       · joint, the 12 % bracket with the 0→15 % straddle: (0.12 + 0.15 + 0.038) × 1.85 + 0.04 ≈ 0.61 (a sliver about
//         $400 wide in 2026, widening as the line deflates); the joint ordinary base tops out in the 24 % bracket, ≈ 0.55;
//       · single, the 35 % bracket, reached through ORDINARY investment income (rent, `other`, an after-tax annuity, I on
//         the ordinary reading): (0.35 + 0.038) × 1.85 + 0.04 ≈ 0.76. Witness, 2026, single, NC: rent $140,000 and
//         Social Security $230,000 give $192,350 of taxable benefits (uncapped; the cap is $195,500), MAGI $332,350,
//         investment income above MAGI − $200,000, and ordinary taxable $314,200 inside the 35 % band. The corner closes
//         once the index passes about 1.27;
//       · torpedo capped, the 15→20 % straddle: 0.35 + 0.05 + 0.038 + 0.04 ≈ 0.48 (an uncapped torpedo there would need
//         provisional income over $331,000);
//       · a taxable-funded dollar at the 15→20 % straddle, torpedo uncapped, investment income binding: g·(0.20 + 0.038)
//         + 0.85·g·(0.35 + 0.05) + 0.04·g ≈ 0.62 at g = 1 (0.59 in the 37 % bracket). Where MAGI binds, the gain also
//         lifts provisional income, so it adds 0.038·1.85·g instead; under the bound those corners top out near 0.56·g.
//   - THE SENIOR BONUS never stacks with the MAGI side: its phase-out band ends exactly at the joint line ($150,000 +
//     $100,000, both deflated by the same index) and at $175,000 single, $25,000 under the single line.
//   - A LATE YEAR only lowers k: the bound falls by 1 ÷ index while the brackets and gain breakpoints fall only 0.28% a year in real
//     dollars (a newly printed table can lift them, which lowers k too).
//   - THE WORKING-YEAR FLOOR: each reading's investment base is year-constant (KTD5) and the portfolio's own investment
//     income is the draw's gain, so a reading is the same monotone map with the corners above; I on the ordinary
//     reading is the single corner's ordinary investment income.
//   - THE SHRINKING BASIS (commit A, KTD2) adds no corner: a smaller basis only raises a draw's gain share inside
//     [0, 1], and the corners above already take it at its largest, 1.
//   - THE YEARLY YIELD (commit B, KTD9; insight 007's extension re-checked): every part is a YEAR-CONSTANT addend,
//     figured once from the opening balance, so it moves which regime a year sits in and adds no slope of its own.
//     · Its ordinary part sits in `nonSSordinary` exactly where `ongoingTaxable` sits, and it is ORDINARY INVESTMENT
//       INCOME: the very kind (rent) that fills the ordinary brackets without counting toward MAGI less investment
//       income, the binding side of the single 0.76 corner above. So the corners already range over it; it opens none.
//     · Its qualified dividends and capital-gain distributions sit in the gain where a sale's slice sits (the home-sale
//       note above): a constant gain block under the draw's own gain, the preferential reading's shape.
//     · Its tax-free interest sits only in §86's provisional income: it fills no bracket and counts toward no MAGI the
//       surtax reads; a constant there can only move a year along §86's phases, toward the 85 % cap (which lowers k).
//     · The basis credit only moves a draw's gain share inside [0, 1], which the corners already take at 1; the state
//       channel is a flat-rate constant (the state term above).
//     So SUP k STAYS 0.78 at the law's rates and the cap stands. Probed by the convergence sweep's yield axis
//     (`taxOverlay.test.ts`: each part, tax-free interest, both filings, 2026 and 2066, each surtax side binding) and
//     the witness's slope arm (`netInvestmentIncomeTax.test.ts`). Measured 2026-12-02: the
//     highest k on the sweep's 720 yield-axis fixed points is about 0.65 (joint 2026, Social Security $5,000,000, a
//     $1,000,000 taxable half paying 3% tax-free interest: the torpedo, not the yield); the slope arm's corner with the
//     yield's interest standing where the rent stood reads the corner's own 0.758, tax-free interest beside it caps the
//     torpedo and lowers it to 0.43, and a long-term part beside it lowers or keeps it. No yield arm exceeds 0.78.
//   - SUP k STAYS 0.78. At the federal-worst pre-tax straddle corner above (ordinary ≈ $645k), MAGI less investment
//     income is far over the line, so the surtax adds 0 to a pre-tax dollar there. The highest new corner is 0.76, about
//     ln(10^5/ε)/ln(1/0.76) ≈ 100 passes at its roughly $10^5 tax; the headroom over it is 0.02. The 0.725 unbounded
//     tail and its 185 passes below stand, and the cap stood at 192 (raising it was rejected then: no reachable
//     corner needed it; higher taxes' factor, below, makes one). The 0.61 and 0.76 corners are upper bounds from this derivation, and they are reachable: a
//     taxable-first fixed point (single 2026, NC, rent $140,000, SS $230,000, a small full-basis taxable bucket, then
//     pre-tax) measured k ≈ 0.758 on the 2026-11-29 review, still under 0.78. They are guarded by this derivation and
//     the witness's slope arm (`netInvestmentIncomeTax.test.ts`), not by the convergence sweep: its surtax axis
//     (taxOverlay.test.ts; a large rental, both filings, 2026 and 2066) draws proportionally from a 50/50 pool, never a
//     pure pre-tax marginal dollar, and shows convergence across the axis with a highest measured k of about 0.66.
//
// HIGHER TAXES (the engine-stresses plan's KTD5, U5; `SimulationParams.taxRateFactor`). A stress copy multiplies every
// rate by f — the ordinary bands, the gain rates and their jumps j, the surtax, the state rate — and every term of k
// above is a rate times a multiplier no rate moves (the torpedo's 1.85, the senior bonus's 1.12, the gain share g), so
// k_f = 0.78·f at the same corner, and every corner keeps its income region, so the disjointness argument stands as
// written. Payroll tax is charged on pay, never on a withdrawal, so it adds nothing to k. The contraction holds below
// f = 1/0.78 ≈ 1.28; the factor is capped at f = 1.2 (`ENGINE_MAX_TAX_RATE_FACTOR`, refused past it by validateParams:
// RightCapital's own 20% example), where k_sup = 0.936. A run without the factor charges the law's rates, keeps k ≤ 0.78,
// and stops at the pass it converges on, so raising the cap below moves no run that converged inside 192: only a run
// that would have thrown runs longer. Measured 2026-12-09 on an 8,640-point scan of real fixed points (both filings, 2026
// and 2040, rent × Social Security × a taxable account and its basis × net × conversion, NC): the highest k at the law's
// rates was 0.7799, the 15→20% straddle corner above to the digit, and at f = 1.2 it was 0.869, the 37% tail with the
// torpedo uncapped ((0.685 + NC's rate) × 1.2); the slope arm in `taxOverlay.test.ts` pins that witness. At f = 1.2, 12 of
// the scan's 17,280 runs (each point and a $100 step) THREW at the old 192-pass cap, all with a $1,000,000 benefit (joint,
// 2026, nothing else is the plainest), and every one converges at 768; the sweep pins that input.
//
// 768 passes SUFFICE at k_sup = 0.936, the factor's top (geometric: n ≈ ln(tax/ε)/ln(1/k), ε = 10^-7). Two corners,
// mirroring the federal derivation: (1) the self-limiting cap-gains-straddle corner pins a bounded tax, ~$0.7M at the
// law's rates and ~$0.84M at f = 1.2 → ln(8.4·10^12)/ln(1/0.936) ≈ 450 passes (≈ 119 at k = 0.78); (2) the UNBOUNDED-tax
// top-37%-bracket tail — where j = 0 (the 37% bracket sits ABOVE both cap-gains breakpoints) so k = (0.685 + m_state)·f
// ≈ 0.87 at the top — bounded CONSERVATIVELY with k_sup = 0.936 at a ~1.2·10^13 tax → ln(1.2·10^20)/ln(1/0.936) ≈ 699
// (≈ 185 at k = 0.78). The surtax's single corner, 0.76·f ≈ 0.91 at its ~$10^5 tax, needs about 302. So 768 (= the prior
// 192 × 4) clears every corner with about a tenth to spare, the headroom 192 held over 185. The early-exit on convergence
// keeps the common case cheap; MAX_PASSES stays a FAIL-LOUD backstop — a non-converged year THROWS, never an in-range
// default (burned/062). The convergence stress sweeps in the tests probe the k_total ≈ 0.78 regime directly WITH STATE ON
// at the federal-worst corner (low-basis taxable pool straddling the breakpoints × large SS × NC × SMALL net), and again
// at f = 1.2 with a slope arm that must read above 0.78 (the regime the cap was raised for) and under 0.936, so the cap
// can't be silently trimmed toward a value that throws for real gain-straddle inputs.
const GROSS_UP_EPSILON = 1e-7 // dollars
const GROSS_UP_MAX_PASSES = 768
/** The cap for a year that carries a capital loss. While a gain dollar uses up part of the yearly limit against other
 *  income (a band no wider than that limit), it is taxed as ORDINARY income beside the preferential gains stacked on it, so
 *  the slope there sits above the bound derived above: about 0.82, and 0.98 at the highest tax stress (measured
 *  2026-12-24 on `taxCore`'s functions, joint, a large benefit, the 15/20% straddle). Crossing a $3,000 band to
 *  {@link GROSS_UP_EPSILON} at 0.981 takes about 1,260 passes. Outside the band the derived bound holds. */
const LOSS_YEAR_MAX_PASSES = 2_048
/** The cap for a year of a run that could itemize. A deduction that shrinks as income rises makes a dollar of withdrawal add
 *  more than a dollar of taxable income: 1.3 times where the state and local cap phases down, 1.075 over the medical floor,
 *  about 1.05 under the high-income cut. The slope of the map can then pass 1 inside such a band. The map still rises with the
 *  gross (North Carolina's own list can dip it by under a cent a dollar, which no pass turns into a cycle) and starts under its lowest fixed point, so the passes reach that point whatever the slope on the way (from below,
 *  no pass can step over it); a steep band only costs passes, and past every band the bound derived above holds. Measured
 *  2026-12-24 (each part alone and all together, with a carried-over loss and without, NC, both filings, 2026 to 2031):
 *  with a benefit up to $150,000 the highest slope is 0.56 (0.67 at the highest tax stress) and no year took over 70
 *  passes. Only a benefit no one is paid ($500,000 and up) reaches a slope of 1.00 (1.20 stressed), and the most passes in
 *  300,000 random years there was 1,929. A year past the cap throws, as everywhere. */
const ITEMIZING_MAX_PASSES = 16_384

// =========================================================================
// Pure federal-tax primitives (M3–M5) — EXTRACTED VERBATIM to `taxCore.ts` (U11 pre-work)
// so the U11 MAGI-landscape module can consume them without an import cycle. Re-exported
// here so every existing `@engine/taxOverlay` import path holds (burned/063 single source:
// there is still exactly ONE implementation — taxCore).
// =========================================================================

export { ordinaryIncomeTax, taxableSocialSecurity, capitalGainsTax, ordinaryPlusCapitalGainsTax } from '@engine/taxCore'

// =========================================================================
// Ages
// =========================================================================

function ageInSimYear(person: OverlayPerson, startCalendarYear: number, t: number): number {
  return startCalendarYear + t - person.birthYear
}

/** The count of the household's filers who are ≥ 65 in sim-year `t` (drives the age-65
 *  addition multiplier and the senior-bonus base). */
function count65PlusInSimYear(household: Household, t: number): number {
  let count = 0
  if (ageInSimYear(household.owner, household.startCalendarYear, t) >= AGE_65_THRESHOLD) count++
  if (household.spouse && ageInSimYear(household.spouse, household.startCalendarYear, t) >= AGE_65_THRESHOLD) count++
  return count
}

/** Sim-year `t`'s resolved tax identity: the filing status, the 65+ deduction count, and the
 *  RMD pool-holder (+ the JLLS sole-spouse arg, M6b). */
export interface ResolvedYear {
  readonly filing: FilingStatus
  readonly count65: number
  /** The Medicare-ENROLLED living count (C3 §3b): `|living ∩ {i : t ≥ onset_i}|`. With no onset
   *  signal it EQUALS `count65` (the biological default — today's predicate verbatim, byte-
   *  identical). ONLY the IRMAA gate + pricing count read this; everything else (the deduction
   *  stack, the ACA `pre65` denominator) stays on the biological `count65` — a 65+ member working
   *  past 65 (onset > their 65th sim-year) keeps the age-65 deduction and stays out of the
   *  marketplace count while accruing ZERO Medicare cost (base Part B included — the pricing
   *  count gates both). */
  readonly medicareEnrolledCount: number
  /** The CANONICAL indices (owner = 0, spouse = 1) of the living∩enrolled set — the per-person
   *  companion of `medicareEnrolledCount` (the ask-for-Medicare-extras unit): the extras Σ reads
   *  each enrolled person's OWN premium off `OverlayParams.medicareExtrasMonthly[idx]`, so the
   *  heterogeneous vector charges exactly the living-enrolled members and each person's extras
   *  END at their death (count×avg is forbidden — it under-charges the surviving high-premium
   *  spouse). Holds only IDENTITY-MATCHED members (a stranger living ref has no canonical index),
   *  so `length ≤ medicareEnrolledCount` in general and `===` exactly when reference identity
   *  holds — which the year loop's identity guard ENFORCES for every extras-carrying run (the
   *  FIFTH identity consumer): a stranger ref must throw there, never silently drop a member's
   *  premium from the Σ (the cost-understating direction). The COUNT keeps the verbatim legacy
   *  semantics (a stranger ref on the no-onset path still bills base Part B biologically). */
  readonly medicareEnrolledIndices: readonly number[]
  /** People alive this year = the ACA FPL household size (U3 · M3 Slice 4). The pre-65 count the
   *  age gate reads is `livingCount − count65` (living members under 65). */
  readonly livingCount: number
  /** The aggregated pre-tax pool's holder this year — the survivor after the first death.
   *  `undefined` only if nobody is alive (defensive; the horizon guarantees ≥1 living). */
  readonly rmdOwner: OverlayPerson | undefined
  /** The sole-spouse beneficiary whose age selects the JLLS divisor (M6b·A) when >10yr younger. */
  readonly rmdSpouse: OverlayPerson | undefined
}

/**
 * Resolve sim-year `t`'s filing / 65+ count / RMD-owner (M6a). With an injected per-year
 * {@link HouseholdYear} stream (supplied by `simulate.ts`, which owns the death timeline) the
 * LIVING set drives all three: filing is MFJ iff ≥2 alive else single, the 65+ count is the
 * living filers ≥ 65, and the pool holder is `living[0]` (people-order ⇒ the original owner
 * while alive, else the surviving spouse who inherited it). WITHOUT a stream entry it falls back
 * to the static household — both people present every year, filing as configured — VERBATIM the
 * M1–M5 behaviour (so every existing fixture is byte-identical). Reads ZERO draws (CRN-safe).
 */
function resolveYear(
  household: Household,
  householdYears: readonly HouseholdYear[],
  t: number,
  medicareOnsetSimYear?: readonly number[],
): ResolvedYear {
  // The per-person Medicare-enrollment predicate (C3 §3b). With NO onset signal it is the
  // biological-65 predicate VERBATIM (`ageInSimYear ≥ 65` — the same compare count65 makes), so
  // medicareEnrolledCount === count65 by construction and every pre-C3 run is byte-identical.
  // With a signal, the canonical INDEX keys the lookup (owner = 0, spouse = 1 — the M6b
  // alignment); a living ref matching NEITHER canonical person is a reference-identity breach
  // the up-front guard in the year loop rejects loudly (insight 020 — the onset consumer is in
  // its gate), so the defensive biological fallback here is never the silent answer.
  const enrolledAt = (p: OverlayPerson, canonicalIdx: number): boolean => {
    const onset = canonicalIdx >= 0 ? medicareOnsetSimYear?.[canonicalIdx] : undefined
    if (onset !== undefined) return t >= onset
    return ageInSimYear(p, household.startCalendarYear, t) >= AGE_65_THRESHOLD
  }
  const canonicalIndexOf = (p: OverlayPerson): number =>
    p === household.owner ? 0 : p === household.spouse ? 1 : -1
  const injected = householdYears[t]
  if (injected !== undefined) {
    const living = injected.living
    const filing: FilingStatus = living.length >= 2 ? 'mfj' : 'single'
    let count65 = 0
    let medicareEnrolledCount = 0
    const medicareEnrolledIndices: number[] = []
    for (const p of living) {
      if (ageInSimYear(p, household.startCalendarYear, t) >= AGE_65_THRESHOLD) count65++
      // The enrolled COUNT intersects the living set (C3 §3b) — computed here, the sibling of
      // count65, so a dead spouse is never billed (a count over all entered persons would bill
      // a dead member's Part B forever). VERBATIM legacy semantics: a stranger living ref (no
      // canonical identity — legal on the aggregate no-onset path) still counts biologically.
      // The canonical INDEX list rides along for the extras Σ (the extras unit) and holds only
      // identity-matched members — the year loop's identity guard throws for any stranger ref
      // on an extras-carrying run, so the idx ≥ 0 filter can never silently drop a premium.
      const idx = canonicalIndexOf(p)
      if (enrolledAt(p, idx)) {
        medicareEnrolledCount++
        if (idx >= 0) medicareEnrolledIndices.push(idx)
      }
    }
    return {
      filing,
      count65,
      medicareEnrolledCount,
      medicareEnrolledIndices,
      livingCount: living.length,
      rmdOwner: living[0],
      rmdSpouse: living[1],
    }
  }
  // Static (M5): both people present every year, filing as configured — verbatim M1–M5.
  const staticIndices: number[] = []
  if (enrolledAt(household.owner, 0)) staticIndices.push(0)
  if (household.spouse && enrolledAt(household.spouse, 1)) staticIndices.push(1)
  return {
    filing: household.filing,
    count65: count65PlusInSimYear(household, t),
    medicareEnrolledCount: staticIndices.length,
    medicareEnrolledIndices: staticIndices,
    livingCount: household.spouse ? 2 : 1,
    rmdOwner: household.owner,
    rmdSpouse: household.spouse,
  }
}

/** Sim-year `t`'s household context — see {@link overlayYearContext}. */
export interface OverlayYearContext extends ResolvedYear {
  /** The sim year's calendar year, `household.startCalendarYear + t`. */
  readonly calendarYear: number
  /** The run's higher-inflation shift (the engine-stresses plan's KTD6; {@link TaxYearInputs.inflationShift}, 0 without
   *  it): every frozen figure the year deflates by {@link calendarYear}'s price level reads it. REQUIRED, so every context
   *  built from this one carries it on. */
  readonly priceShift: PriceShift
  /** The household's retirement state when it is PRICED (`isPricedState` membership); absent for an
   *  absent state, `'elsewhere'` or an unbuilt roster code — the structural `+ 0` state branch. */
  readonly pricedState?: PricedState
  /** The MIN integer age among this year's LIVING members — the household-granularity qualified-age
   *  gate of a class-based age-gated state (PA 59½). +Infinity when nobody is alive (defensive; the
   *  horizon guarantees one), which reads as "qualified". */
  readonly minLivingAge: number
}

/**
 * Sim-year `t`'s household context — the one producer of the year's tax identity: {@link ResolvedYear}
 * (filing, the 65+ count, who is Medicare-enrolled, the living count, the RMD holder) plus the calendar
 * year, the priced state and the living-age floor. The year loop and the working-year money picture
 * (`workingYearLedger.ts`, the pay check's KTD12) both read it, so the two can never disagree on a year's household. The living
 * set is resolveYear's (`householdYears[t]`, else the static household). Reads ZERO draws (CRN-safe).
 */
export function overlayYearContext(
  household: Household,
  householdYears: readonly HouseholdYear[],
  t: number,
  priceShift: PriceShift,
  medicareOnsetSimYear?: readonly number[],
): OverlayYearContext {
  const resolved = resolveYear(household, householdYears, t, medicareOnsetSimYear)
  // The living set is resolveYear's rmdOwner/rmdSpouse (living[0]/living[1]); the aggregate draw and
  // conversion are NOT per-person-attributable, so the state's age gate is household-granularity
  // conservative (all-living-must-be-qualified — see stateIncomeTax).
  const livingPeople = [resolved.rmdOwner, resolved.rmdSpouse].filter((p): p is OverlayPerson => p !== undefined)
  const minLivingAge =
    livingPeople.length > 0
      ? Math.min(...livingPeople.map((p) => ageInSimYear(p, household.startCalendarYear, t)))
      : Number.POSITIVE_INFINITY
  const state = household.retirementState
  return {
    ...resolved,
    calendarYear: household.startCalendarYear + t,
    priceShift,
    ...(state !== undefined && isPricedState(state) ? { pricedState: state } : {}),
    minLivingAge,
  }
}

/** What {@link medicareBillsIncomeYear} reads — the year loop's own streams. */
export interface MedicareBillInputs {
  /** Healthcare is on (the run's active ACA table is present — the gate every Medicare read sits under). */
  readonly healthcareOn: boolean
  readonly household: Household
  /** The per-year living stream (survivor-aware); empty = the static household. */
  readonly householdYears: readonly HouseholdYear[]
  readonly medicareOnsetSimYear: readonly number[] | undefined
  /** The income year, as a sim year. */
  readonly t: number
  /** The IRMAA look-back (the bill for income year t lands at t + lookback). */
  readonly lookback: number
  /** The path's horizon (the year loop's length). */
  readonly horizon: number
}

/**
 * Is income year `t` BILLED on this path — does the IRMAA income it records ever price a Medicare bill? The test
 * the bracket-fill order's Medicare rail reads (factored out of it, gap 6's U1) and the rule for when a Medicare line
 * exists in a year (the plan's KTD6). Every conjunct of the rail's original test (insight 027): healthcare on, the
 * bill year `t + lookback` inside the horizon, and someone Medicare-enrolled in the bill year on the path's own
 * death and enrollment stream (`resolveYear` reads `householdYears` and the onset vector). Reads zero draws.
 */
export function medicareBillsIncomeYear(inputs: MedicareBillInputs): boolean {
  if (!inputs.healthcareOn || !(inputs.t + inputs.lookback < inputs.horizon)) return false
  return resolveYear(inputs.household, inputs.householdYears, inputs.t + inputs.lookback, inputs.medicareOnsetSimYear).medicareEnrolledCount > 0
}

/**
 * The IRMAA income a year records (C3 §3b, R40 · KTD-9): the ONE sum the history write reads (and gap 6's Medicare
 * line reads, KTD5). Three feeds, each counted EXACTLY ONCE, ADDITIVE (never replacement):
 *  (1) `override` — the wages / non-modeled-MAGI working-year component ({@link TaxYearInputs.irmaaMagiOverride}[t]);
 *  (2) `irmaaMagi(components)` — the computed gross-up MAGI, which ALREADY includes the UNCLAMPED ongoing taxable
 *      (it rode `nonSSordinary` via `ongoingTaxableGrossUp`);
 *  (3) `irmaaOnly` — the §7-CLAMPED working-year ongoing taxable, kept OUT of the gross-up (the wages fund its tax —
 *      no phantom withdrawal) but STILL in IRMAA-MAGI (the engine owns each modeled stream's IRMAA-MAGI in ALL years).
 * In a clamped working year feed (2)'s ongoing component is 0 and feed (3) carries it; in an unclamped year feed (3) is
 * 0 and feed (2) carries it — never both. Absent feeds ⇒ `?? 0`, an exact IEEE no-op. The sum's order is the history
 * write's own, `(override + computed) + irmaaOnly`, so the recorded figure keeps its bits.
 */
export function recordedIrmaaIncome(
  override: number | undefined,
  components: MagiComponents,
  irmaaOnly: number | undefined,
): number {
  return (override ?? 0) + irmaaMagi(components) + (irmaaOnly ?? 0)
}

/** One sim year's Medicare charge — see {@link medicareChargeForYear}. */
export interface MedicareYearCharge {
  /** Base Part B + the IRMAA surcharge for every living enrolled member, as billed — the only Medicare
   *  premium the HSA may pay (Pub 969). */
  readonly cost: number
  /** The IRMAA surcharge slice of `cost`, from the same tier lookup (the base is `cost − surcharge`). */
  readonly surcharge: number
  /** The entered Part D / Medigap / Medicare Advantage premiums of the living enrolled members, × 12 —
   *  kept apart from `cost` (Medigap is Pub 969's named exclusion; the readout's base reads `cost`). */
  readonly extras: number
}

/** What {@link medicareChargeForYear} reads — the year loop's own streams; the IRMAA schedule and the
 *  Part B pricing are the engine's one binding of the sourced constants, bound inside. */
export interface MedicareChargeInputs {
  readonly household: Household
  /** The per-year living stream (survivor-aware); empty = the static household. */
  readonly householdYears: readonly HouseholdYear[]
  readonly medicareOnsetSimYear?: readonly number[]
  readonly t: number
  /** The run's higher-inflation shift ({@link TaxYearInputs.inflationShift}; 0 without it), for the IRMAA lines' price
   *  frame. REQUIRED. */
  readonly priceShift: PriceShift
  /** Sim-year `t`'s enrolled members: the pricing count and their canonical indices. */
  readonly year: Pick<ResolvedYear, 'medicareEnrolledCount' | 'medicareEnrolledIndices'>
  /** IRMAA-MAGI recorded for every earlier sim year (the lagged bill reads index t − lookback). */
  readonly irmaaMagiHistory: readonly number[]
  /** The MAGI of a bill whose look-back year predates the sim, by sim year. */
  readonly irmaaMagiSeed: readonly number[]
  readonly irmaaMagiOverride: readonly number[]
  readonly bridgeYearMask: readonly boolean[]
  readonly medicareExtrasMonthly?: readonly number[]
  /** The run's per-sim-year Part B pricing, when the caller has already bound it (the year loop does,
   *  once per path). Absent, the year's own slot is bound here through the same binding — every value
   *  of its walk is keyed on the calendar year alone, so a one-year slice IS the run schedule's slot
   *  (the identity `irmaaBillScalesFor` reads; test-pinned). */
  readonly partBPricing?: readonly PartBYearPricing[]
  /** Higher premiums ({@link TaxYearInputs.medicarePremiumFactor}), for the year bound here: a `partBPricing` handed in
   *  already carries it. REQUIRED, `undefined` on a run with none. */
  readonly premiumFactor: number | undefined
}

/** One person's own premiums beyond Part B for a year, at the year's growth ({@link medicareExtrasGrowth}); `months`: how many
 *  of its twelve they are on Medicare. */
export const medicareExtrasForYear = (monthly: readonly number[], person: number, growth: number, months = 12): number => (monthly[person] ?? 0) * months * growth

const NO_MEDICARE_YEAR_CHARGE: MedicareYearCharge = Object.freeze({ cost: 0, surcharge: 0, extras: 0 })

/**
 * Sim-year `t`'s Medicare charge (M4 + the extras unit): the base Part B and IRMAA surcharge of every
 * living Medicare-enrolled member, and their entered extras. The year loop funds it, and the
 * working-year money picture's "also paid from savings" group reads the same function at year 0
 * (`workingYearLedger.ts`, the pay check's KTD7 / KTD12). Nothing is charged in a year nobody is enrolled.
 *
 * The surcharge is a 2-year-LAGGED feed-forward (research §4c), never a fixed point: the bill of year t
 * reads IRMAA-MAGI[t − lookback] (the seed when that year predates the sim) against the lines of that
 * MAGI year's price frame, at the filing status of that lagged year (so the survivor MFJ→single flip is
 * itself lagged). The extras are each enrolled member's OWN premium, by canonical index, so a person's
 * extras end at their death (count × average is the forbidden shape — it under-charges the surviving
 * high-premium spouse), grown from today's figure to the year billed ({@link medicareExtrasGrowth}).
 *
 * In a year someone's Medicare starts partway through (`Household.partYears`), the base, the surcharge and the extras are
 * billed for each person's own months; the surcharge's line is still read on the whole look-back year's income.
 *
 * THROWS (burned/062, insight 010) when the lagged read lands on a bridge year with no finite working-
 * year override (a clamped year's computed MAGI is ≈$0 — a silent lowest tier), or when the MAGI it
 * needs is missing or non-finite.
 */
export function medicareChargeForYear(inputs: MedicareChargeInputs): MedicareYearCharge {
  const { household, t, year } = inputs
  if (!(year.medicareEnrolledCount > 0)) return NO_MEDICARE_YEAR_CHARGE
  const irmaaSchedule = irmaa.value
  const lookback = irmaaSchedule.magiLookbackYears
  const lag = t - lookback
  // The masked LAGGED-READ arm (C3 §3b — the true mirror of the seed throw below, which cannot fire
  // here: a lagged read landing on a clamped WORKING year returns a FINITE ≈$0 computed MAGI → lowest
  // tier → understated surcharge → a falsely-early date, SILENTLY). A bridge year at the lagged index
  // demands finite override coverage of that index — the additive write is what recorded it into
  // history, so absent coverage means the recorded value was computed-only ≈$0. Mask-conditional for a
  // direct caller (recorded limitation, §3b).
  if (lag >= 0 && inputs.bridgeYearMask[lag] === true && !Number.isFinite(inputs.irmaaMagiOverride[lag])) {
    throw new Error(
      `[taxOverlay] IRMAA's lagged read lands on BRIDGE year ${lag} with no finite irmaaMagiOverride[${lag}] — ` +
        `a clamped working year's computed IRMAA-MAGI is ≈$0, silently pricing the lowest tier (understated cost, ` +
        `the falsely-early-date direction); supply the working-year override (C3 §3b; burned/062)`,
    )
  }
  const magiForBill = lag >= 0 ? inputs.irmaaMagiHistory[lag] : inputs.irmaaMagiSeed[t]
  // Finiteness FIRST (insight 010): a missing seed for a near-65 start, or a NaN, must FAIL LOUD — never
  // default 0 (a phantom $0 surcharge → understated cost → overstated survival, the cardinal
  // calm-but-wrong sin; burned/062). validateParams shields `simulate`; this is the direct-caller backstop.
  if (magiForBill === undefined || !Number.isFinite(magiForBill)) {
    throw new Error(
      `[taxOverlay] IRMAA needs a finite IRMAA-MAGI[t−${lookback}] for sim year ${t} (a Medicare-enrolled member) — ` +
        `supply irmaaMagiSeed[${t}] for a sim starting within ${lookback}yr of age 65 (no default 0; burned/062, insight 010)`,
    )
  }
  const filingForBill =
    lag >= 0
      ? resolveYear(household, inputs.householdYears, lag, inputs.medicareOnsetSimYear).filing
      : // A year before the plan: the return filed for THAT year picks the lines (20 CFR 418.1120(b)), so one through the year
        // a late spouse passed was a joint one.
        household.jointReturnThrough !== undefined && household.startCalendarYear + lag <= household.jointReturnThrough
        ? 'mfj'
        : household.filing
  // THE PRICE FRAME: the bill of calendar year start + t compares the MAGI of start + lag (a seed year
  // when lag < 0) against that bill year's lines, in the MAGI year's real dollars.
  const billSchedule = irmaaScheduleAsCompared(irmaaSchedule, household.startCalendarYear + lag, inputs.priceShift)
  const partBYear =
    inputs.partBPricing !== undefined
      ? inputs.partBPricing[t]
      : boundPartBPricingSchedule(household.startCalendarYear + t, 1, inputs.priceShift, inputs.premiumFactor)[0]
  if (partBYear === undefined) {
    throw new Error(`[taxOverlay] the Part B pricing schedule does not cover sim year ${t} — it is built for the run's whole horizon`)
  }
  // One tier lookup prices the bill and its surcharge slice, at the year's own trend scales — the
  // readout's base = cost − surcharge is exact by construction.
  const months = household.partYears?.[t]?.medicareMonths
  const bill = medicareAnnualCharge(
    magiForBill,
    filingForBill,
    year.medicareEnrolledCount,
    billSchedule,
    partBYear.baseMonthlyReal,
    partBYear.scales,
    months === undefined ? undefined : year.medicareEnrolledIndices.reduce((sum, i) => sum + months[i]!, 0),
  )
  let extras = 0
  if (inputs.medicareExtrasMonthly !== undefined) {
    const growth = medicareExtrasGrowth(household.startCalendarYear, household.startCalendarYear + t)
    for (const idx of year.medicareEnrolledIndices) extras += medicareExtrasForYear(inputs.medicareExtrasMonthly, idx, growth, months?.[idx])
  }
  return { cost: bill.cost, surcharge: bill.surcharge, extras }
}

// =========================================================================
// RMD (M2) — `rmdStartAgeForBirthYear` + `selectRmdDivisor` are re-homed to `@engine/rmd`
// (imported above; the ONE producer shared with the live solve anchor deriver, U16 §S1).
// =========================================================================

/**
 * The forced RMD for sim-year `t`: the prior-year-end pre-tax balance ÷ the (resolved) owner's
 * divisor, once that owner reaches their birth-year RMD age (else 0). The owner is the year's
 * pool holder — the survivor after the first death (spousal rollover), so post-death the RMD
 * keys off the SURVIVOR's own age + RMD-start band (and pauses if they are younger than it).
 * NON-CONVERTIBLE — distributed as ordinary income FIRST. Reads ZERO draws (CRN-safe).
 */
function rmdForYear(priorYearEndPretax: number, config: TaxOverlayConfig, resolved: ResolvedYear, t: number): number {
  if (!config.rmdEnabled) return 0
  const owner = resolved.rmdOwner
  if (owner === undefined) return 0 // nobody alive to force-distribute (defensive)
  const { startCalendarYear } = config.household
  const ownerAge = startCalendarYear + t - owner.birthYear
  if (ownerAge < rmdStartAgeForBirthYear(owner.birthYear)) return 0
  const spouse = resolved.rmdSpouse
  const spouseAge = spouse ? startCalendarYear + t - spouse.birthYear : undefined
  return priorYearEndPretax / selectRmdDivisor(ownerAge, spouseAge)
}

// =========================================================================
// Per-person pre-tax splitting (M6b·B)
// =========================================================================
// M6a tracked ONE aggregated pre-tax pool RMD'd on the holder's age. M6b·B splits pre-tax PER
// PERSON so each spouse's IRA is forced on its OWN age + its OWN sole-spouse beneficiary (the
// Joint-Life divisor). The per-person ledger is a sub-ledger of `buckets.pretax` (Σ === it); it
// is active ONLY when the caller supplies `initialPretaxByPerson`. With it ABSENT the aggregate
// M6a path runs verbatim (byte-identical). The two paths AGREE when all pre-tax sits on the owner
// (the equivalence golden) — x/x = 1 and 0/x = 0 are exact, so the pro-rata splits reduce cleanly.

/** The household's canonical people in owner→spouse order — the per-person ledger's index basis. */
function canonicalPeople(household: Household): readonly OverlayPerson[] {
  return household.spouse ? [household.owner, household.spouse] : [household.owner]
}

/** Per-canonical-person alive-ness for sim-year `t`. With an injected living set a canonical
 *  person is alive iff present BY REFERENCE — `simulate` threads the SAME `OverlayPerson` objects
 *  through `household.owner`/`spouse` and the `living` array, so identity is stable across years.
 *  With no stream the static household keeps both alive every year (the no-death per-person case). */
function aliveCanonical(
  people: readonly OverlayPerson[],
  householdYears: readonly HouseholdYear[],
  t: number,
): boolean[] {
  const injected = householdYears[t]
  if (injected === undefined) return people.map(() => true)
  return people.map((p) => injected.living.includes(p))
}

/** Canonical person `i`'s first sim year NOT living on this path (gap 5's U9: the `deathOffset` `simulate.ts` builds the
 *  household years from, read back off them through {@link aliveCanonical}); `horizon` for a person living through
 *  every year the run reaches, where any later value reads the same (`homeSaleJointExclusionAt` compares it with a
 *  year inside the horizon). */
function firstYearNotLiving(people: readonly OverlayPerson[], householdYears: readonly HouseholdYear[], i: number, horizon: number): number {
  for (let t = 0; t < horizon; t++) if (aliveCanonical(people, householdYears, t)[i] !== true) return t
  return horizon
}

/** Each LIVING person's forced RMD on THEIR OWN prior-year-end pre-tax ÷ THEIR OWN divisor (own
 *  age + own sole-spouse beneficiary), once past their birth-year RMD age (else 0). A deceased
 *  person's pre-tax has already rolled to the survivor (see the loop), so only living holders
 *  distribute. The sole-spouse beneficiary is the OTHER living canonical person (the couple model). */
function perPersonRmd(
  ledger: readonly number[],
  people: readonly OverlayPerson[],
  alive: readonly boolean[],
  startCalendarYear: number,
  rmdEnabled: boolean,
  t: number,
): number[] {
  return people.map((person, i) => {
    if (!rmdEnabled || !alive[i]) return 0
    const pretax = ledger[i] ?? 0
    if (pretax <= 0) return 0
    const age = startCalendarYear + t - person.birthYear
    if (age < rmdStartAgeForBirthYear(person.birthYear)) return 0
    const otherIdx = i === 0 ? 1 : 0
    const other = people[otherIdx]
    const spouseAge = other && alive[otherIdx] ? startCalendarYear + t - other.birthYear : undefined
    return pretax / selectRmdDivisor(age, spouseAge)
  })
}

/**
 * Advance the per-person pre-tax ledger one year and return the AGGREGATE forced excess (Σ
 * per-person), which the aggregate bucket update consumes too — so `Σ ledger_post` reconciles to
 * `buckets.pretax_post`. The aggregate spending pre-tax draw and the (already aggregate-clamped)
 * conversion are split across living holders by {@link splitPerPersonPretax}. Each person's
 * RMD excess beyond their own spending draw relocates to (aggregate) taxable; survivors grow by
 * the one shared factor (contract #2 — no asset-location). `ledger` is MUTATED to post-growth.
 *
 * What leaves the ledgers (`allocPretax` + the returned excess) is `max(allocPretax, Σ perRmd)`, the very
 * distribution {@link solveGrossWithdrawal} taxes: the split pays the draw from the RMDs first, so an excess is left
 * over only in a year whose RMDs together pass the draw (`requiredWithdrawalPerPerson.test.ts`). The one exception
 * is a stock drop that leaves an account below its own RMD: less leaves than is taxed.
 */
function advancePerPersonLedger(
  ledger: number[],
  perRmd: readonly number[],
  conversion: number,
  allocPretax: number,
  scale: number,
  held?: readonly boolean[],
): number {
  const { drawPretax, spendDraw } = splitPerPersonPretax(ledger, perRmd, conversion, allocPretax, held)
  let forcedExcessTotal = 0
  for (let i = 0; i < ledger.length; i++) {
    const dp = drawPretax[i]!
    const ap = spendDraw[i]!
    const fe = Math.min(Math.max(0, (perRmd[i] ?? 0) - ap), dp - ap)
    forcedExcessTotal += fe
    ledger[i] = (dp - ap - fe) * scale
  }
  return forcedExcessTotal
}

/**
 * The per-person split of a year's pre-tax movements, the one home {@link advancePerPersonLedger} and the
 * year-by-year sink both read: each person's draw-time balance after their share of the conversion (by
 * CONVERTIBLE room, `pretax − rmd`) and their share of the spending pre-tax draw: from each person's own RMD first
 * (pro-rata to the RMDs while they cover the draw), then the rest by the room left after it. A split by balance alone
 * drew on a spouse with no RMD while the other's RMD still left in full, so more left pre-tax than the year taxed.
 * With no RMD this year, or one open holder, the split is by balance, which is the same rule there.
 */
function splitPerPersonPretax(
  ledger: readonly number[],
  perRmd: readonly number[],
  conversion: number,
  allocPretax: number,
  held?: readonly boolean[],
): { readonly drawPretax: number[]; readonly spendDraw: number[] } {
  const convertible = ledger.map((p, i) => Math.max(0, p - (perRmd[i] ?? 0)))
  const totalConvertible = convertible.reduce((a, b) => a + b, 0)
  const drawPretax = ledger.map(
    (p, i) => p - (totalConvertible > 0 ? conversion * (convertible[i]! / totalConvertible) : 0),
  )
  // The 59½ hold: an owner under the line pays none of the spending draw. No hold ⇒ the balances themselves.
  const open = held === undefined ? drawPretax : drawPretax.map((dp, i) => (held[i] === true ? 0 : dp))
  // One pass, as this runs in every year of every path. An RMD is on the prior year-end balance, so a stock drop since
  // can leave less than it: `requiredOf` caps it at what is there.
  const requiredOf = (i: number): number => Math.min(perRmd[i] ?? 0, open[i]!)
  let totalDraw = 0
  let totalRequired = 0
  let holders = 0
  for (let i = 0; i < open.length; i++) {
    totalDraw += open[i]!
    totalRequired += requiredOf(i)
    if (open[i]! > 0) holders++
  }
  if (totalRequired <= 0 || holders < 2) {
    return { drawPretax, spendDraw: open.map((dp) => (totalDraw > 0 ? allocPretax * (dp / totalDraw) : 0)) }
  }
  if (allocPretax <= totalRequired) {
    return { drawPretax, spendDraw: open.map((_, i) => allocPretax * (requiredOf(i) / totalRequired)) }
  }
  const rest = allocPretax - totalRequired
  const totalRoom = totalDraw - totalRequired
  return {
    drawPretax,
    spendDraw: open.map((dp, i) => requiredOf(i) + (totalRoom > 0 ? rest * ((dp - requiredOf(i)) / totalRoom) : 0)),
  }
}

/** IRC §72(t)(2)(A)(i): a distribution on or after the day a person reaches 59½ owes no early-withdrawal
 *  additional tax. The engine's ages are whole years, so a whole age of 59 or less sits under it. */
const PENALTY_FREE_AGE = 59.5

/** A ledger row's set withdrawals: each figure, what of it the year took, and why it took less. */
function setWithdrawalRows(
  first: SetFirstDraw,
  pretax: readonly { readonly asked: number; readonly taken: number }[],
  drawn: BucketWithdrawals,
  held: AccountBuckets,
  open: AccountBuckets,
): LedgerSetWithdrawal[] {
  const rows: LedgerSetWithdrawal[] = []
  pretax.forEach(({ asked, taken }, personIndex) => {
    if (asked > 0) rows.push({ pot: 'pretax', personIndex, asked, taken, ...(taken < asked ? { short: 'balance' as const } : {}) })
  })
  for (const pot of ['taxable', 'roth'] as const) {
    const asked = first[pot]
    if (!(asked > 0)) continue
    const taken = Math.min(asked, drawn[pot])
    const short = taken >= asked ? undefined : taken < open[pot] ? ('need' as const) : open[pot] < held[pot] ? ('age' as const) : ('balance' as const)
    rows.push({ pot, asked, taken, ...(short !== undefined ? { short } : {}) })
  }
  return rows
}

/** Whose Roth money a conversion from person `i`'s pre-tax money makes. To convert what the late one left, the one left first has to own
 *  it, so it is then their own, and it waits with theirs (26 U.S.C. §§402(c)(9), 408(d)(3)(C)(ii)). */
const convertedOwner = (i: number, alive: readonly boolean[] | null): number => {
  const left = alive === null || alive[i] === true ? -1 : alive.indexOf(true)
  return left < 0 ? i : left
}

/** What the 59½ hold keeps shut in sim year `t` (the separate-stops build's D6), or undefined when it holds nothing, so a
 *  year with no one under the line takes the path of a run with no hold. `owners`: whose pre-tax money is shut, a living
 *  person under the line. `roth`: the whole Roth pot, while any living owner of it is under the line. Someone who has died shuts nothing:
 *  money paid to the one left after an owner's death owes no 10% tax (26 U.S.C. §72(t)(2)(A)(ii)), as long as it stays in the late
 *  owner's name, so the year loop leaves it in their slot until the one left is past the line. */
export function retirementHeldAt(
  people: readonly OverlayPerson[],
  alive: readonly boolean[],
  rothOwners: readonly boolean[],
  startCalendarYear: number,
  t: number,
): { readonly owners: readonly boolean[]; readonly roth: boolean } | undefined {
  const owners = people.map((p, i) => alive[i] === true && ageInSimYear(p, startCalendarYear, t) < PENALTY_FREE_AGE)
  if (!owners.includes(true)) return undefined
  return { owners, roth: rothOwners.some((owns, i) => owns && owners[i] === true) }
}

// =========================================================================
// The gross-up fixed point (M3)
// =========================================================================

/**
 * Solve the per-year gross withdrawal as a bounded fixed point: withdraw enough to net `net`
 * of spending AFTER the tax that withdrawal itself triggers.
 *
 * `drawPool` is the bucket state the spending draw allocates against — the Roth `conversion` has
 * ALREADY been relocated out of pre-tax into Roth by the caller (so the draw can never re-claim
 * the converted pre-tax). Each pass:
 *   - The taxable draw realizes a pro-rata share of embedded capital gain
 *     (`alloc.taxable × (1 − basis/value)`, floored at 0 for down-market losses).
 *   - Ordinary income = the pre-tax distributed (`max(alloc.pretax, rmd)`) + the `conversion`
 *     (ordinary income; it does NOT satisfy the non-convertible RMD) + the taxable portion of SS.
 *   - Provisional income — selecting that SS portion via {@link taxableSocialSecurity} — now
 *     includes the realized gain in its "other income" (M5: cap gains are in AGI), so the SS layer
 *     and the cap-gains realization both fold into the SAME fixed point rather than sitting outside.
 *   - The tax is {@link ordinaryPlusCapitalGainsTax}: progressive ordinary tax on the deduction-
 *     reduced ordinary income + the preferential cap-gains tax on the gain stacked on top, with the
 *     senior-bonus deduction phased on the gain-inclusive MAGI and any unused deduction sheltering
 *     the gain.
 *
 * Monotone-increasing and bounded (a contraction — worst-case effective marginal rate k ≈ 0.78 with
 * the state term and the 3.8% surtax, 0.78·f under higher taxes' factor f ≤ 1.2, see {@link GROSS_UP_MAX_PASSES}) →
 * converges from below. THROWS if it has not converged within
 * {@link GROSS_UP_MAX_PASSES} (no in-range default, burned/062).
 *
 * Returns the converged gross AND the floored MAGI ingredients read off the converging pass (M3 —
 * a {@link GrossUpSolution}): the ACA solver derives `acaMagi(components)` from these EXACT floored
 * locals (realizedGain after its Math.max(0,·)) rather than recomputing MAGI off a raw-gain ledger
 * (the named sign-inversion). The `gross` scalar is byte-identical to the pre-M3 scalar return, so
 * the reduce-to-spine golden is untouched.
 */
/**
 * The year-constant inputs to {@link solveGrossWithdrawal}, bundled into ONE named object so the
 * seven same-typed scalars (rmd, conversion, taxableBasis, count65, ssBenefit, bracketFillCeiling …)
 * can never be silently TRANSPOSED at a call site — a positional swap would compile clean and
 * mis-tax the year (the calm-but-wrong class). This mirrors the exact discipline {@link TaxYearInputs}
 * already applies to the per-year streams. `net` stays a separate leading argument because the ACA
 * solver's `fundNet` closure VARIES it (baseNet + a candidate premium) while this context is fixed.
 * (U3-exit code-review pilot — ts-idiom.)
 */
interface GrossUpContext {
  readonly drawPool: AccountBuckets
  readonly policy: DrawdownPolicy
  /** The user's own bucket order (P3·U10) — read only when `policy === 'custom'` (the
   *  allocateWithdrawal pairing; validated upstream, fail-loud below it). */
  readonly customOrder?: readonly GeneralBucketKey[]
  /** The household's set withdrawals, the year's first sources of cash ({@link allocateYearDraw}). ABSENT in a year with none. */
  readonly setFirst?: SetFirstDraw
  readonly rmd: number
  readonly conversion: number
  readonly taxableBasis: number
  readonly filing: FilingStatus
  readonly count65: number
  /** The sim year's CALENDAR year (`household.startCalendarYear + t`) — windows the OBBBA
   *  senior bonus inside the deduction stack (the sunset unit, council 2026-07-09), deflating its
   *  frozen per-person amount and phase-out start inside that window (`taxCore.seniorBonusFor`,
   *  2026-09-25), AND deflates the frozen §86 provisional-income thresholds
   *  (`taxCore.taxableSocialSecurity`, 2026-09-24) and a priced state's frozen standard deduction
   *  (`stateIncomeTax`, 2026-09-25 — the same year keys the state's dated rate) via
   *  `cumulativePriceIndex` in EVERY year, not only 2025–2028 — never clamp it or pass the anchor
   *  year. Year-constant like everything else here, so the fixed point stays 1-D. */
  readonly calendarYear: number
  /** Higher inflation (the engine-stresses plan's KTD6; {@link TaxYearInputs.inflationShift}): the run's price shift, read
   *  wherever {@link calendarYear} deflates a frozen figure. REQUIRED (0 without the stress), year-constant. */
  readonly priceShift: PriceShift
  readonly ssBenefit: number
  readonly bracketFillCeiling: number
  /** R40 — this year's ongoing other-income TAXABLE that enters ordinary income (seam 2; KTD-1):
   *  a pension/rental/annuity/pre-2019-alimony's taxable portion. Folded into `nonSSordinary` at the
   *  SINGLE producer below, so the §86 SS provisional, ACA-MAGI, and IRMAA-MAGI all rise by it ONCE
   *  (seams 3/4/5 ride the one `nonSSordinary` term). 0 in a no-income run (the `?? 0` default keeps
   *  every fold an exact IEEE no-op — reduce-to-spine byte-identical). This is the gross-up feed; the
   *  KTD-9 clamped-working-year IRMAA-only taxable is recorded separately at the history site. */
  readonly ongoingTaxable: number
  /** The surtax build's U3 (KTD3): the part of {@link ongoingTaxable} that is net investment income — a rental's, an
   *  `other` stream's and an after-tax annuity's taxable part (`TaxYearInputs.ongoingInvestmentGrossUp[t]`, 0 when
   *  absent). The year's investment income is the portfolio's own (the draw's realized gain plus a home sale's taxed
   *  part — the `gain` local) plus this; it is never derived from the gain argument. 0 in a clamped year (the clamped
   *  ongoing income's investment part rides the floor's `ordinaryBaseInvestment`). REQUIRED, so the one builder below
   *  cannot leave it out and read calm. */
  readonly ongoingInvestment: number
  /** The household's retirement state (the state-tax unit). READ only inside the `isPricedState`
   *  MEMBERSHIP branch below — absent / `'elsewhere'` / an unbuilt roster code take the structural
   *  `+ 0` no-op (the state module is NEVER called for them; a computed-then-zeroed value would
   *  perturb the reduce-to-spine float lineage). Year-constant like everything else here. */
  readonly retirementState?: RetirementState
  /** The MIN integer age among this year's LIVING members — the household-granularity qualified-age
   *  gate for a class-based age-gated state (PA 59½). Year-constant; consumed only by the state term. */
  readonly minLivingAge: number
  /** Higher taxes ({@link TaxYearInputs.taxRateFactor}): the multiple of every rate the year's federal and state tax
   *  charge. ABSENT ⇒ the law's rates (a clamped year's floor carries its own copy). */
  readonly taxRateFactor?: number
  /** The working-year tax floor (2026-10-20): this §7-CLAMPED year's outside income — the
   *  household's taxable pay + clamped ongoing taxable (B) and its entered working-year investment
   *  income (I) — and the floor the year loop prepared from it ONCE ({@link prepareWorkingYearFloor};
   *  the pay check's KTD7 hoist). PRESENT only in a clamped year under the accumulation construct (the
   *  caller's `workingYearOutsideIncome[t]`); ABSENT ⇒ the literal pre-floor expression below, so every
   *  unclamped, construct-absent and retired-route year is byte-identical. Year-constant, so the fixed
   *  point stays 1-D. */
  readonly workingYear?: {
    readonly outside: WorkingYearOutsideIncome
    readonly floor: PreparedWorkingYearFloor
  }
  /** The year's inherited-IRA draws (the Act 5 plan's U12), year-constant like everything here. PRESENT only
   *  when the run carries an inherited ledger; ABSENT ⇒ the literal pre-U12 expressions below. */
  readonly inherited?: InheritedYearDraw
  /** Gap 5's U9 (KTD7): the year's home sales — the federal slice, a gross-independent addend to the gain the federal
   *  tax, §86 and the returned MAGI components read, and the two state channels, never the state's `realizedGain`
   *  (Pennsylvania would tax an excluded gain). PRESENT only in a year with a sale dated in it; ABSENT ⇒ the literal
   *  pre-U9 expressions below. */
  readonly homeSale?: HomeSaleYear
  /** The yearly yield build's U4 (KTD6): where the year's yield lands ({@link taxableYieldReads}), a year-constant set of
   *  addends figured once at the year's top from the OPENING taxable balance, so the fixed point stays 1-D (insight 007).
   *  PRESENT only in a tax-on year with a profile and an opening taxable balance above $0; ABSENT ⇒ the literal pre-U4
   *  expressions below. */
  readonly taxableYield?: TaxableYieldReads
  /** A year that opens with a carried-over capital loss (`capitalLoss.ts`): the balance, the year's limit against other
   *  income, and the year's gains no draw makes (a home sale's taxed slice, gain distributions: never qualified
   *  dividends). Year-constant: a pass splits it, and only the year loop moves the balance. ABSENT ⇒ the literal
   *  expressions below. */
  readonly capitalLoss?: CapitalLossYear
  /** What the household could itemize this year, its state income tax at $0: each pass works the state's tax out first and
   *  puts it in. Year-constant. ABSENT ⇒ the standard deduction and the literal expressions below. */
  readonly items?: ItemizedYear
  /** The year's gifts straight from an IRA: out of every federal read, and handed to the state on their own channel, which
   *  decides by its own base ({@link StateTaxYearContext.iraGift}). ABSENT in a year with none. */
  readonly iraGift?: number
}

/** What a run could itemize, on one path (`simulate` builds it beside the path's household years): the run's own entry, and
 *  the parts a death or a job moves, one entry a year. */
export interface ItemizedPath {
  readonly entered: ItemizedParams
  /** The year's property tax and home-loan interest: the entered lists, less what the care card's boxes end on this path. */
  readonly propertyTax: readonly number[]
  readonly homeInterest: readonly number[]
  /** Giving as the pass spends it: the survivor's share after a death, $0 once care stops the expenses that hold it, and $0
   *  every year on the essentials pass. */
  readonly giving: readonly number[]
  /** The year's long-term care cost where it counts, else $0. */
  readonly care: readonly number[]
  /** No one is at work: the only years medical costs and gifts from an IRA count. */
  readonly nobodyWorks: readonly boolean[]
}

/** {@link GrossUpContext.capitalLoss}. */
interface CapitalLossYear {
  readonly balance: number
  readonly limit: number
  readonly otherGains: number
}

/** The year's net investment income after a carried-over loss's part against other income, never under $0 (Form 8960 line
 *  5a takes the return's own net figure, down to the yearly limit; Reg. §1.1411-4(d)(3)(ii), Example 1). */
const investmentAfterLoss = (investment: number, split: CapitalLossSplit | undefined): number =>
  split === undefined ? investment : Math.max(0, investment - split.other)

/** A carried-over loss after a death: the law lets the one who passed use their share on their last return and no later
 *  (IRS Publication 550, "Decedent's capital loss"), and nobody asks whose loss it is, so each person living last year is
 *  read as owning an equal share. */
const lossAfterDeaths = (balance: number, livingBefore: number, livingNow: number): number =>
  livingNow < livingBefore ? (balance * livingNow) / livingBefore : balance

/** How much of its carried-over loss a settled year used up ({@link capitalLossUsed}). `outsideIncome` is a working
 *  year's pay and investment income; `payUnseen` marks a year someone works with no pay on record, whose taxable income is
 *  not known: it uses the whole limit, the cautious side. */
function capitalLossUsedInYear(
  c: MagiComponents,
  outsideIncome: number,
  payUnseen: boolean,
  year: { readonly filing: FilingStatus; readonly count65: number; readonly calendarYear: number; readonly priceShift: PriceShift },
): number {
  const split = c.capitalLoss
  if (split === undefined) return 0
  if (payUnseen) return split.gain + split.other
  const agi = c.nonSSordinary + c.ssBenefitTaxable + outsideIncome + c.realizedGain
  return capitalLossUsed(split, agi - deductionStack(year.filing, year.count65, agi, year.calendarYear, year.priceShift, c.itemized))
}

/** Gap 6's KTD3: the part of a tax-on year fixed BEFORE its conversion is settled — computed once at the year's top
 *  (the Medicare charge, the HSA spend, the ACA gate, the working-year floor, the pay check, `fundingNet`) and read by
 *  every settled trial, never written by one. */
interface YearBeforeSettle {
  readonly regime: OverlayYearContext
  readonly household: Household
  /** The cash the year must fund (spending + Medicare + extras − the HSA spend + a pay-check shortfall), less a retired
   *  year's income above its spending ({@link TaxYearInputs.incomeAboveSpending}), so below 0 where that income is more. */
  readonly fundingNet: number
  /** Present exactly when the year is priced on the marketplace (the year loop's `acaPricedThisYear`). */
  readonly aca:
    | {
        readonly enrolled: number
        readonly table: AcaApplicablePercentageTable
        /** The year's marketplace income no withdrawal brings ({@link marketplaceOutsideIncome}): 0 in a year nobody works. */
        readonly outsideIncome: number
      }
    | undefined
  /** The §7-clamped year's floor, as prepared once (absent in every unclamped year). */
  readonly workingYear: GrossUpContext['workingYear']
}

/** Gap 6's KTD3: one settled trial of a year — what depends on the conversion `c`. */
interface SettledYear {
  readonly conversion: number
  /** The draw-time buckets after the conversion (pre-tax → Roth). */
  readonly drawPool: AccountBuckets
  readonly bracketFillCeiling: number
  readonly grossWithdrawal: number
  /** The year's income above spending that its tax and premiums did not take; absent in a year with none. */
  readonly incomeLeft?: number
  /** The gross-up's converged year; absent with tax off (gross = net). */
  readonly solved: SolvedYear | undefined
}

/** A tax-on settled trial's converged gross-up (gap 6's KTD3). */
interface SolvedYear {
  readonly grossUpCtx: GrossUpContext
  readonly components: MagiComponents
  /** The marketplace solve's net premium and over-the-limit flag; absent in a year not priced on the marketplace. */
  readonly aca: { readonly netPremium: number; readonly overCliff: boolean } | undefined
}

/**
 * The income a bracket-top line reads in a settled year (gap 6's KTD5): ordinary taxable income as
 * `ordinaryPlusCapitalGainsTax` computes it on the converged components (gains stack above it). In a clamped working
 * year it adds the pay and the entered investment income as ordinary — the costliest of that income's three readings for
 * this figure — so the year lands under the line in every reading. The one producer the search and the probe read.
 */
function bracketLineIncome(
  comp: MagiComponents,
  outside: WorkingYearOutsideIncome | undefined,
  year: { readonly filing: FilingStatus; readonly count65: number; readonly calendarYear: number; readonly priceShift: PriceShift },
): number {
  const ordinary =
    outside === undefined
      ? comp.nonSSordinary + comp.ssBenefitTaxable
      : comp.nonSSordinary + comp.ssBenefitTaxable + outside.ordinaryBase + outside.investmentIncome
  return ordinaryTaxableIncome(ordinary, comp.realizedGain, year.filing, year.count65, year.calendarYear, year.priceShift, comp.itemized)
}

/** A working year's income for the marketplace beyond what the portfolio brings (the separate-stops build's U6): the pay
 *  after its own pre-tax deposits and the ongoing taxable income (B), plus the entered investment income (I). Both count in
 *  full: I has no tax character on the wire, and every kind of it sits in this income. 0 in a year nobody works. */
const marketplaceOutsideIncome = (outside: WorkingYearOutsideIncome | undefined): number =>
  outside === undefined
    ? 0
    : outside.stoppedInvestment === undefined
      ? outside.ordinaryBase + outside.investmentIncome
      : outside.ordinaryBase + outside.investmentIncome + outside.stoppedInvestment

/** One settled trial of a line year (gap 6's KTD4, KTD5): the conversion tried, the settled year, the line's yes/no
 *  answer ("at or under the line's aim") and the line's settled income the secant steers on. */
interface LineTrial {
  readonly c: number
  readonly settled: SettledYear
  readonly yes: boolean
  readonly metric: number
}

/** The line search's step cap. Bisection alone halves the bracket each step, so 64 steps reach a whole dollar from any
 *  finite bound below 2^64; a search past the cap throws, never returns an unchecked side (burned/062). */
const LINE_SEARCH_MAX_STEPS = 64
/** The secant steps a line search may take before it bisects (each lands with a local pair; a piecewise-linear income
 *  with a kink or two between the pair and c* needs two or three). */
const LINE_SEARCH_SECANT_STEPS = 6

/** The bracket-fill rail search (`settleOnRails`): a trial the closed form settled is held within the rails' own
 *  bisection ε (`magiLandscape`'s LANDSCAPE_EPSILON), so a re-sum's float dust never re-solves a year; the search stops
 *  with its held fill within half a cent of the largest held one (or its binding income within that of its line); and
 *  a search past its pass cap is a caller bug, refused loudly (burned/062). */
const RAIL_HELD_EPSILON = 1e-6
const RAIL_FILL_TOLERANCE = 0.005
const RAIL_SEARCH_MAX_PASSES = 64
/** The halving phase's budget after the false-position one: 48 halvings close a bracket up to 0.005 × 2^48 (about $1.4
 *  trillion) wide, so the throw past it stays a fail-loud for a fill no year reaches. */
const RAIL_HALVING_MAX_PASSES = 48

/**
 * Gap 6's KTD4: the LARGEST WHOLE DOLLAR c in [0, bound] whose settled year answers yes, by a secant inside a yes/no
 * bracket.
 *  1. The caller's `bound` is the room to the chosen line with no conversion committed, capped at pre-tax less the
 *     year's RMD: the settled income is never below the committed one at the same c, so no c above it can answer yes.
 *  2. c = 0 answering no converts 0; the bound answering yes converts the bound (the cap may be a fractional dollar:
 *     the whole of pre-tax less the RMD).
 *  3. Otherwise it keeps the bracket [last yes, first no] and steps by the secant on the line's settled income toward
 *     the aim, floored to a whole dollar, then tries the dollar beside it (above a yes, below a no), so a step that
 *     lands on c* ends the search. The secant runs through the two latest trials when they answer alike (a local
 *     slope: the step's own pair, a dollar apart), else through the bracket's two ends. A chord through the bracket's
 *     ends lands short on a convex income (the spending draw's tax, Social Security's inclusion) and far short past a
 *     cliff (the marketplace solve's unsubsidised root jumps the income), so the local pair is preferred wherever it
 *     points inside the bracket. A secant that points at the last yes tries the dollar above it (its own neighbour);
 *     one that points outside the bracket takes a bisection step instead. The secant gets {@link LINE_SEARCH_SECANT_STEPS}
 *     steps and gives up sooner after two crawls in a row (a secant pointing at the last yes: a year whose income sits
 *     flat on the line, e.g. held there by the bracket-fill order's own rail); every later step bisects, so the search
 *     always converges. (The plan's "two steps that fail to halve the bracket" was built first and measured on `dip`:
 *     a secant closing in from the no side alone shrinks the bracket from one end, never by half, so it fell back to
 *     bisection a step before landing — 23 trials a year where the local pair lands in 6 to 8.)
 *  4. It ends on whole dollars: c* answers yes and c* + 1 answers no (or c* is the bound), and throws past
 *     {@link LINE_SEARCH_MAX_STEPS}.
 * Every metric is piecewise linear in c, so the search usually ends a few trials past the two ends.
 * ONE YEAR IT CAN STOP SHORT IN: a marketplace year on the 100%-of-poverty line pays the full premium, and drawing that
 * premium can carry the year over the top of the 10% bracket at a small c where a larger c, past the line and with the
 * discount, sits under it again. The search may then keep the smaller c: less converted, every figure still the year's own.
 */
function searchLineFill(trial: (c: number) => LineTrial, aim: number, bound: number): { readonly chosen: LineTrial; readonly trials: number } {
  let trials = 0
  let last: LineTrial | undefined // the latest trial
  let beforeLast: LineTrial | undefined // the one before it
  const run = (c: number): LineTrial => {
    trials++
    const t = trial(c)
    beforeLast = last
    last = t
    return t
  }
  const zero = run(0)
  if (!zero.yes || !(bound > 0)) return { chosen: zero, trials }
  const top = run(bound)
  if (top.yes) return { chosen: top, trials }
  let lo = zero // invariant: lo.yes, lo.c a whole dollar
  let hi = top // invariant: !hi.yes
  let crawls = 0 // consecutive secant steps that pointed at the last yes
  let secantSteps = 0
  /** The whole dollar where the line through (a, b) meets the aim, or NaN where the line is flat or falls. */
  const toward = (a: LineTrial, b: LineTrial): number =>
    b.c !== a.c && (b.metric - a.metric) / (b.c - a.c) > 0
      ? Math.floor(b.c + ((aim - b.metric) * (b.c - a.c)) / (b.metric - a.metric))
      : Number.NaN
  for (let step = 0; step < LINE_SEARCH_MAX_STEPS; step++) {
    if (lo.c + 1 >= hi.c) return { chosen: lo, trials }
    const width = hi.c - lo.c
    let g = Number.NaN
    if (secantSteps < LINE_SEARCH_SECANT_STEPS && crawls < 2) {
      if (last !== undefined && beforeLast !== undefined && last.yes === beforeLast.yes) g = toward(beforeLast, last)
      if (!(g >= lo.c && g < hi.c)) g = toward(lo, hi)
      if (g === lo.c) {
        g = lo.c + 1
        crawls++
      } else {
        crawls = 0
      }
    }
    const secant = g > lo.c && g < hi.c
    if (secant) secantSteps++
    if (!secant) {
      const mid = Math.floor(lo.c + width / 2)
      g = mid > lo.c ? mid : lo.c + 1
    }
    const at = run(g)
    if (at.yes) {
      lo = at
      if (secant && g + 1 < hi.c) {
        const above = run(g + 1)
        if (above.yes) lo = above
        else hi = above
      }
    } else {
      hi = at
      if (secant && g - 1 > lo.c) {
        const below = run(g - 1)
        if (below.yes) lo = below
        else hi = below
      }
    }
  }
  throw new Error(
    `[taxOverlay] the line search did not reach a whole dollar in ${LINE_SEARCH_MAX_STEPS} steps (bracket ${lo.c}..${hi.c}, aim ${aim}) — refusing an unchecked fill (burned/062)`,
  )
}

/** One year's inherited-IRA terms, summed over the ledgers (U12; KTD21, KTD22, KTD25). */
interface InheritedYearDraw {
  /** The paced withdrawals (KTD21): forced out of the ledgers, ordinary income, and the year's FIRST source of
   *  cash toward the gross. Never folded into `rmd`: `max(alloc.pretax, rmd)` would count a pre-tax spending
   *  draw as meeting it. */
  readonly paced: number
  /** Income the ledgers book with no balance this row (KTD25: an earlier row's reported withdrawal, the open
   *  row's amount already out): ordinary income only, no cash. */
  readonly booked: number
  /** What the ledgers hold after their paced withdrawals: the cap on the year's last-source draw. */
  readonly tailRoom: number
}

/** How one gross splits across the sources (U12; KTD22): the paced inherited cash first, then the general
 *  allocation, then the last source (the ledgers above their pace, never more than they hold). The ONE home both
 *  the gross-up's passes and the year loop's settled draw read, so the two can never disagree. */
function inheritedSplit(
  gross: number,
  inh: InheritedYearDraw,
  drawPool: AccountBuckets,
  policy: DrawdownPolicy,
  bracketFillCeiling: number,
  customOrder: readonly GeneralBucketKey[] | undefined,
  setFirst: SetFirstDraw | undefined,
): { readonly alloc: BucketWithdrawals; readonly spentFromPaced: number; readonly tail: number } {
  const spentFromPaced = Math.min(inh.paced, Math.max(0, gross))
  const generalTarget = Math.max(0, gross) - spentFromPaced
  const alloc = allocateYearDraw(drawPool, generalTarget, policy, bracketFillCeiling, customOrder, setFirst)
  // The shortfall from the balances the allocator caps at (it draws min(target, generalDrawableTotal)), never from a
  // re-sum of its draws: the re-sum's float dust (about 2.9e-11) became a last-source inherited draw, ordinary income
  // that put the bracket-fill marketplace rail's exact landing one float step over the limit (U11 round 3, the engine
  // seat's F1: the year paid its whole premium, and a marketplace-limit line plan converted $0).
  const short = generalTarget - Math.min(generalTarget, generalDrawableTotal(drawPool))
  return { alloc, spentFromPaced, tail: short > 0 ? Math.min(short, inh.tailRoom) : 0 }
}

// =========================================================================
// The working-year tax floor (2026-10-20 — `docs/plans/features/working-year-tax-floor-build-spec.md`)
// =========================================================================
//
// In a §7-CLAMPED working year (the accumulation construct present AND a living member still
// working — `simulate.cashTermsForYear`) the household lives on its pay: the spending net is 0 and
// the wages fund their OWN tax outside the portfolio (under the pay check, W, a year whose pay falls
// short draws that shortfall — which carries the pay's payroll and income tax — from the portfolio, as
// part of the year's need; see the pay check's section below). The portfolio still supplies money in
// that year — a forced RMD, the household's own Roth conversion, the draw that pays a retired spouse's
// Medicare, a pay-check shortfall — and the tax return that money lands on also carries the pay. Pricing that portfolio money as if
// it were the household's only income lets the standard deduction and the bottom brackets the wages
// already fill shelter it a second time (the register's Tier 0 *A working-year Roth conversion or RMD
// on the date route is taxed as if the household had no pay…*: `dip`'s year-4 $34,000 conversion
// charged $180 where $4,380 is owed on top of its wages — the optimistic direction).
//
// THE CHARGE (KTD1). For one base, the portfolio funds T(base + P, ss) − T(base, ss) + T(0, ss):
//   - T(base + P) − T(base) is what the portfolio's own income P adds ON TOP of the outside income;
//   - T(0, ss) is the tax Social Security alone carries, which today's engine already funds from
//     the portfolio (a working household's SS is not pay; the NEGATIVE keeps today's figure there).
// So the tax the outside income adds BY ITSELF, T(base, ss) − T(0, ss), is never portfolio-funded
// (the §7 law), and at base = 0 the charge is today's T(P, ss) exactly. Rejected (recorded in the
// plan): the base with no subtraction (funds the wages' tax); the register's T(base + P) − T(base)
// with no T(0, ss) term (charges $0 where SS alone is taxable — falsifies its own NEGATIVE); a
// baseline without SS (charges the portfolio SS's tax on cash it never receives).
//
// THE THREE READINGS OF I (KTD11, council wf_ef6cf7c5-a2b, 7/10). The entered working-year
// investment income has no tax character on the wire, so the federal charge is the COSTLIEST of
// three readings' increments, plus T(0, ss) once: I EXCLUDED (base B), I as ORDINARY income (base
// B + I), I as PREFERENTIAL income (I stacked in the gain argument and in §86's other income). Never
// max-of-totals minus max-of-baselines; the excluded arm is what keeps the max honest in the concave
// §86 regime, where a larger base LOWERS the increment. At I = 0 the three coincide bit for bit, so
// only the excluded arm is evaluated there — an exact shortcut, never a semantic key on I > 0.
//
// EXACTNESS (R3). Where the base adds no tax of its own (T(base) === T(0)) the charge is evaluated as
// T(base + P) directly — algebraically the same quantity, bit-exact at base = 0 even when SS alone is
// taxable; elsewhere the evaluation order (T(base + P) − T(base)) + T(0) is bit-exact at P = 0. Both
// corners therefore return today's figure exactly.

/** One §7-clamped working year's OUTSIDE income — what the household's pay and its own entered
 *  working-year investment income bring to the year's return, which no modeled cash in the engine
 *  pays (the clamp: wages fund their own tax). Built by `simulate.cashTermsForYear` and supplied
 *  per year as {@link TaxYearInputs.workingYearOutsideIncome}; every field is real $, finite ≥ 0. */
export interface WorkingYearOutsideIncome {
  /** B (KTD2/KTD4) — Σ over the LIVING workers of max(0, `earnedIncomeReal_i` − that person's own
   *  pre-tax deferral this year), plus the year's clamped ongoing other-income taxable (R40 KTD-9's
   *  IRMAA-only feed). Ordinary income on the return; never portfolio-funded. */
  readonly ordinaryBase: number
  /** I (KTD11) — the household sum of the entered working-year investment income of the members
   *  working this year. Priced at the costliest of three readings (excluded / ordinary / preferential). */
  readonly investmentIncome: number
  /** B's investment part (the 3.8% surtax build's KTD5): the part of {@link ordinaryBase} that is net investment
   *  income — the clamped ongoing other income's investment part (pay is never investment income), so never above
   *  B. Each reading's investment-income base starts from it. Required, so no builder of an entry can leave it out
   *  and read calm. Priced since the surtax build's U3 (the 3.8% surtax, `taxCore.netInvestmentIncomeTax`). */
  readonly ordinaryBaseInvestment: number
  /** The interest and dividends of someone alive who has STOPPED, while another works. In the marketplace discount's income
   *  alone ({@link marketplaceOutsideIncome}): it is in no reading of the year's tax and never on the surtax's base (the open
   *  register entry on investment income holds the rest). Absent when nobody was asked. */
  readonly stoppedInvestment?: number
}

/** The tax a reading's base adds may not fall below this when portfolio income is added on top —
 *  every channel in `taxCore.ts` is non-decreasing in income, so a NEGATIVE increment is a defect,
 *  never rounding dust (a sub-cent tolerance; the increment is a difference of two converged sums). */
const WORKING_YEAR_INCREMENT_FLOOR = -1e-6

/** T(ordinaryOther, gainOther; ss): the year's federal tax on the given non-SS ordinary income and
 *  realized gain beside the year's Social Security — the gross-up's OWN order of operations (the
 *  §86 provisional reads ordinary + gain; the ordinary base adds the taxable SS; the gain stacks on
 *  top), so a zero base reproduces the pre-floor expression bit for bit. `investmentOther` is the net
 *  investment income inside those two (the surtax build's KTD5: a reading's base plus the portfolio's
 *  own), stated by every caller, never derived from `gainOther`. `provisionalOnly` is income that sits in §86's
 *  provisional income and nowhere else in the federal tax (the yearly yield build's U4, KTD6 step 6: the portfolio's
 *  tax-free interest): REQUIRED, every reading's base and every law-step read passes 0 (a `+ 0` keeps the readings'
 *  bits, R12), and only the charge passes the year's tax-free interest. `rateFactor` is higher taxes' multiple
 *  ({@link TaxYearInputs.taxRateFactor}): REQUIRED, so no caller can leave it out and charge a stress copy the law's
 *  rates; undefined on every plan's own run, and on the law-step read, which takes only the taxable benefit. `items` is
 *  the year's deductible costs with the state tax of THIS income in them, undefined for a run with none: REQUIRED too. */
function federalTaxBesideSs(
  ordinaryOther: number,
  gainOther: number,
  investmentOther: number,
  provisionalOnly: number,
  ssBenefit: number,
  filing: FilingStatus,
  count65: number,
  calendarYear: number,
  priceShift: PriceShift,
  items: ItemizedYear | undefined,
  rateFactor: number | undefined,
): { readonly tax: number; readonly ssTaxable: number } {
  const ssTaxable = taxableSocialSecurity(ordinaryOther + gainOther + provisionalOnly, ssBenefit, filing, calendarYear, priceShift)
  return {
    // A loss offset can carry a base's investment part under $0 before the portfolio's joins it; the year's never is.
    tax: ordinaryPlusCapitalGainsTax(ordinaryOther + ssTaxable, gainOther, Math.max(0, investmentOther), filing, count65, calendarYear, priceShift, items, rateFactor),
    ssTaxable,
  }
}

/** One reading of the outside income: its ordinary and preferential halves, the net investment income inside
 *  them (the surtax build's KTD5), and the federal tax that base carries by itself beside the year's SS (portfolio
 *  income zero). */
interface WorkingYearReading {
  readonly ordinaryBase: number
  readonly gainBase: number
  /** The reading's net investment income (KTD5's table): B's investment part on the excluded reading (I is
   *  tax-exempt there, so out of MAGI and investment income alike); B's investment part + I on the ordinary and
   *  preferential readings. Never derived from `gainBase`. */
  readonly investmentBase: number
  readonly baseTax: number
}

/** The year-constant state half of a prepared floor — present iff the household's state is priced. */
interface WorkingYearStateFloor {
  readonly state: PricedState
  readonly minLivingAge: number
  /** B + I — the state takes the outside income ONCE, as ordinary (KTD7, council). */
  readonly ordinaryBase: number
  /** The state tax the outside income carries by itself (portfolio channels zero, SS at its B + I value). */
  readonly baseTax: number
  /** The state tax at zero outside and zero portfolio income — the state's T(0, ss). */
  readonly zeroTax: number
  /** The tax a state with a class for pay (Pennsylvania) puts on the outside income, where the year's pay check charges it by
   *  itself ({@link stateTaxOnOutsideIncome}). `baseTax` leaves it out; an itemizing return deducts it with the rest. PRESENT
   *  only in a run that enters something to itemize. */
  readonly chargedByCheck?: number
}

/** The whole state tax a clamped year's outside income is charged, as an itemizing return deducts it. */
const outsideStateTax = (sf: WorkingYearStateFloor | undefined): number => (sf === undefined ? 0 : sf.baseTax + (sf.chargedByCheck ?? 0))

/** A clamped year's floor, prepared ONCE per clamped year by the year loop (every baseline is
 *  gross-independent, so it is a constant inside the fixed point). Exported with {@link workingYearFederalCharge} /
 *  {@link workingYearStateCharge} so the pricing witness probes the exact helpers the gross-up calls. */
export interface PreparedWorkingYearFloor {
  readonly ssBenefit: number
  readonly filing: FilingStatus
  readonly count65: number
  readonly calendarYear: number
  /** Higher inflation's shift (the context's), carried so the charge, the law-step check and the pay check deflate what the
   *  floor did. REQUIRED, 0 without the stress. */
  readonly priceShift: PriceShift
  /** T(0, ss) — the tax SS alone carries, funded from the portfolio exactly as before the floor. */
  readonly zeroTax: number
  /** [excluded] when I = 0, else [excluded, ordinary, preferential] (KTD11). */
  readonly readings: readonly WorkingYearReading[]
  readonly stateFloor?: WorkingYearStateFloor
  /** A carried-over loss's part against other income with no gain this year ({@link WorkingYearFloorContext.lossOffset}):
   *  already off every reading's base, off T(0, ss) and off the state's two baselines, so the portfolio's ordinary part adds
   *  it back, and the state's channels carry the year's own split. */
  readonly lossOffset?: number
  /** The year's deductible costs ({@link WorkingYearFloorContext.items}), carried so the charge itemizes as the bases did. */
  readonly items?: ItemizedYear
  /** Higher taxes' multiple (the context's), carried so the charge and the pay check charge what the floor did. ABSENT ⇒
   *  the law's rates everywhere the floor reaches. */
  readonly taxRateFactor?: number
}

/** The year's household context a prepared floor needs (every field year-constant). */
export interface WorkingYearFloorContext {
  readonly ssBenefit: number
  readonly filing: FilingStatus
  readonly count65: number
  readonly calendarYear: number
  /** Higher inflation ({@link TaxYearInputs.inflationShift}): the run's price shift. REQUIRED, 0 without the stress. */
  readonly priceShift: PriceShift
  /** Present ⇒ the state half is prepared (the caller keys on `isPricedState` membership first). */
  readonly pricedState?: PricedState
  readonly minLivingAge: number
  /** What a carried-over capital loss takes off this year's other income if the year has no gain (`capitalLoss.ts`): it
   *  lowers the tax the pay itself carries, the state's too where its base starts from federal income. ABSENT in a year with
   *  no loss. */
  readonly lossOffset?: number
  /** What the household could itemize this year, its state income tax at $0. Every reading's base takes the state tax the
   *  outside income carries by itself, T(0, ss) the state tax at no income. ABSENT for a run that enters nothing to itemize. */
  readonly items?: ItemizedYear
  /** The year's pay check, beside {@link items} alone: what Pennsylvania's tax on the outside income is read from. A tax on pay
   *  that sits in the household's own cost is in no term of it, so it is never deducted: cautious. */
  readonly check?: WorkingYearCheckTerms
  /** Higher taxes ({@link TaxYearInputs.taxRateFactor}): present only on a stress copy. */
  readonly taxRateFactor?: number
}

/**
 * Prepare one clamped year's floor: T(0, ss), each reading's base tax, and the priced state's two
 * baselines. THROWS on a non-finite or negative B, I or B's investment part (burned/062 — an in-range
 * default for a figure that moves the answer is the calm-but-wrong sin, and a NaN would sail through
 * every compare below).
 *
 * THE SURTAX (the surtax build's KTD5): each reading carries its own investment-income base — the
 * excluded reading B's investment part alone (I is tax-exempt there: out of MAGI and investment income
 * alike, Form 8960's instructions), the ordinary and preferential readings B's investment part + I —
 * and `zeroTax`, T(0, ss), takes 0. The ordinary and preferential readings carry the same MAGI and the
 * same base, so they gain the same surtax, and the excluded reading gains no more than they do: the
 * costliest reading can switch only on a tie (`costliestReading` takes the first).
 */
export function prepareWorkingYearFloor(
  outside: WorkingYearOutsideIncome,
  ctx: WorkingYearFloorContext,
): PreparedWorkingYearFloor {
  const b = outside.ordinaryBase
  const i = outside.investmentIncome
  const bInv = outside.ordinaryBaseInvestment
  if (!(Number.isFinite(b) && b >= 0) || !(Number.isFinite(i) && i >= 0) || !(Number.isFinite(bInv) && bInv >= 0)) {
    throw new Error(
      `[taxOverlay] a working-year outside income must be finite and ≥ 0 (ordinaryBase=${b}, investmentIncome=${i}, ordinaryBaseInvestment=${bInv}) — insights 008/010; burned/062`,
    )
  }
  const { ssBenefit, filing, count65, calendarYear, priceShift, taxRateFactor, items } = ctx
  // Every base passes 0 as its provisional-only income (R12): the outside income carries no tax-free interest.
  const taxAt = (ordinary: number, gain: number, investment: number, itemsAt: ItemizedYear | undefined) =>
    federalTaxBesideSs(ordinary, gain, investment, 0, ssBenefit, filing, count65, calendarYear, priceShift, itemsAt, taxRateFactor)
  // A carried-over loss comes off every base alike, T(0, ss) included, so the outside income's own tax never reads
  // negative and the charge's increments hold their sign (the portfolio's part adds the offset back, less what its gains use).
  const { lossOffset } = ctx
  // The state half comes first: its tax is one of the itemized costs. It reads the taxed benefit alone from the federal side:
  // the return's own, after the loss, as the state's itemized list reads federal income by it.
  const zeroOrdinary = lossOffset === undefined ? 0 : -lossOffset
  let stateFloor: WorkingYearStateFloor | undefined
  if (ctx.pricedState !== undefined) {
    const stateBase = b + i
    const zeroChannels = { pretaxDistribution: 0, conversion: 0, ongoingTaxable: 0, realizedGain: 0 }
    const common = {
      state: ctx.pricedState,
      filing,
      calendarYear,
      priceShift,
      minLivingAge: ctx.minLivingAge,
      ...(taxRateFactor !== undefined ? { rateFactor: taxRateFactor } : {}),
      ...(lossOffset !== undefined ? { capitalLossTaken: lossOffset } : {}),
      ...(items !== undefined ? { items } : {}),
    }
    stateFloor = {
      state: ctx.pricedState,
      minLivingAge: ctx.minLivingAge,
      ordinaryBase: stateBase,
      baseTax: stateIncomeTax({
        ...common,
        ...zeroChannels,
        ssBenefitTaxable: taxableSocialSecurity(lossOffset === undefined ? stateBase : stateBase - lossOffset, ssBenefit, filing, calendarYear, priceShift),
        clampedOrdinaryBase: stateBase,
      }),
      zeroTax: stateIncomeTax({ ...common, ...zeroChannels, ssBenefitTaxable: taxableSocialSecurity(zeroOrdinary, ssBenefit, filing, calendarYear, priceShift) }),
    }
    if (items !== undefined && ctx.check !== undefined && STATE_TAX_PROFILES[ctx.pricedState].baseSystem === 'class-based') {
      stateFloor = { ...stateFloor, chargedByCheck: stateTaxOnOutsideIncome(ctx.check, { ...common, stateFloor, ...(taxRateFactor !== undefined ? { taxRateFactor } : {}) }) }
    }
  }
  const baseItems = items === undefined ? undefined : { ...items, stateTax: outsideStateTax(stateFloor) }
  const zero = taxAt(zeroOrdinary, 0, zeroOrdinary, items === undefined ? undefined : { ...items, stateTax: stateFloor?.zeroTax ?? 0 })
  const shapesBeforeLoss: ReadonlyArray<readonly [ordinaryBase: number, gainBase: number, investmentBase: number]> =
    i === 0
      ? [[b, 0, bInv]]
      : [
          [b, 0, bInv], // I excluded (tax-exempt: out of MAGI and investment income alike)
          [b + i, 0, bInv + i], // I as ordinary income
          [b, i, bInv + i], // I as preferential income (the gain argument and §86's other income)
        ]
  const shapes =
    lossOffset === undefined
      ? shapesBeforeLoss
      : shapesBeforeLoss.map(([ordinary, gain, investment]) => [ordinary - lossOffset, gain, investment - lossOffset] as const)
  const readings = shapes.map(([ordinaryBase, gainBase, investmentBase]) => ({
    ordinaryBase,
    gainBase,
    investmentBase,
    baseTax: taxAt(ordinaryBase, gainBase, investmentBase, baseItems).tax,
  }))
  return {
    ssBenefit,
    filing,
    count65,
    calendarYear,
    priceShift,
    zeroTax: zero.tax,
    readings,
    ...(stateFloor !== undefined ? { stateFloor } : {}),
    ...(lossOffset !== undefined ? { lossOffset } : {}),
    ...(items !== undefined ? { items } : {}),
    ...(taxRateFactor !== undefined ? { taxRateFactor } : {}),
  }
}

/**
 * One pass's federal charge in a clamped year (KTD1 × KTD11): max over the readings of
 * T(base + P) − T(base), plus T(0, ss) once — `portfolioOrdinary` / `portfolioGain` are everything the
 * portfolio supplies this pass (the RMD-or-draw pre-tax distribution, the conversion, the funding
 * draw's realized gain, and since the yearly yield build's U4 the taxable account's yield: its ordinary part and its
 * long-term part). `portfolioInvestment` is the net investment income inside them (the surtax
 * build's KTD5, P_nii: the draw's realized gain plus a sale's taxed part plus every taxable part of the yield — never
 * the pre-tax money), added on top of each reading's own investment base. `portfolioTaxFree` is the portfolio's
 * tax-free interest (U4, KTD6 step 6): REQUIRED (0 with none), it joins only T(base + P)'s §86 provisional income —
 * never a reading's base, which is the household's outside income (R12). `ssTaxable` is the year's taxable SS on the
 * provisional that carries ALL of the year's AGI — B + I + the portfolio income (I is in AGI under
 * either character, §86(b)(2)) — the figure the returned `MagiComponents` carry. THROWS when a
 * reading's increment is negative beyond dust (a monotonicity breach is a defect, never a silent
 * negative tax; the surtax is non-decreasing in both its inputs, so the floor holds across its kink).
 * `items` is the year's deductible costs with the WHOLE state tax of the year in them ({@link workingYearWholeStateTax}),
 * undefined for a run with none: present exactly when the floor's bases were prepared with them, or it throws.
 */
export function workingYearFederalCharge(
  floor: PreparedWorkingYearFloor,
  portfolioOrdinary: number,
  portfolioGain: number,
  portfolioInvestment: number,
  portfolioTaxFree: number,
  items: ItemizedYear | undefined,
): { readonly tax: number; readonly ssTaxable: number } {
  const { ssBenefit, filing, count65, calendarYear, zeroTax, readings } = floor
  if ((items === undefined) !== (floor.items === undefined)) throw new Error('[taxOverlay] a working year itemizes on one side of its charge alone — a wiring fault')
  let tax = Number.NEGATIVE_INFINITY
  let ssTaxable = 0
  for (let r = 0; r < readings.length; r++) {
    const reading = readings[r]!
    const full = federalTaxBesideSs(
      portfolioOrdinary + reading.ordinaryBase,
      portfolioGain + reading.gainBase,
      portfolioInvestment + reading.investmentBase,
      portfolioTaxFree,
      ssBenefit,
      filing,
      count65,
      calendarYear,
      floor.priceShift,
      items,
      floor.taxRateFactor,
    )
    const increment = full.tax - reading.baseTax
    // A year that itemizes can really owe less as savings add income: giving held at 60% of income grows with a gain taxed at
    // 0%. The part savings add is then $0, never a credit, as the state's is ({@link workingYearStateCharge}).
    const adds = items === undefined || increment >= WORKING_YEAR_INCREMENT_FLOOR
    if (adds && increment < WORKING_YEAR_INCREMENT_FLOOR) {
      throw new Error(
        `[taxOverlay] a working-year reading's increment is negative (${increment}) — every federal channel is non-decreasing in income, so this is a defect, never dust`,
      )
    }
    const charge = !adds ? zeroTax : reading.baseTax === zeroTax ? full.tax : increment + zeroTax
    if (charge > tax) tax = charge
    // The ordinary reading (index 1 when I > 0) carries B + I + P on its provisional; at I = 0 the
    // single reading carries B + P, which IS B + I + P.
    if (r === (readings.length > 1 ? 1 : 0)) ssTaxable = full.ssTaxable
  }
  return { tax, ssTaxable }
}

/** The portfolio-sourced state channels of one pass (the same floored values the federal charge reads), plus a
 *  year's home-sale channels (gap 5's U9, `HomeSaleStateChannels`: each present only when a sale of its kind is dated
 *  in the year). */
export interface WorkingYearStateChannels extends HomeSaleStateChannels {
  readonly pretaxDistribution: number
  readonly conversion: number
  readonly ongoingTaxable: number
  readonly realizedGain: number
  readonly ssBenefitTaxable: number
  /** The inherited IRAs' withdrawals this pass (U12) — their own state channel; absent with no ledger. */
  readonly inheritedDistribution?: number
  /** The year's taxable yield (the yearly yield build's U4) — its own state channel; absent in a year with none. */
  readonly taxableYield?: number
  /** What a carried-over loss took this pass, off gains and off other income ({@link lossTakenAt}); absent in a year with
   *  none. The floor's baselines took the whole offset, so the charge adds back what the pass left unused. */
  readonly capitalLossTaken?: number
  /** The year's gifts straight from an IRA; absent in a year with none. */
  readonly iraGift?: number
}

/** One pass's whole use of a carried-over loss, as a state's base takes it. */
const lossTakenAt = (split: CapitalLossSplit): number => split.gain + split.other

/** The benefit a clamped year's return taxes, by itself: the `ssTaxable` {@link workingYearFederalCharge} gives for the same
 *  portfolio income. An itemizing year needs it first, as the state's tax is one of the costs the federal charge reads. */
function workingYearTaxedBenefit(floor: PreparedWorkingYearFloor, portfolioOrdinary: number, portfolioGain: number, portfolioTaxFree: number): number {
  const reading = floor.readings[floor.readings.length > 1 ? 1 : 0]!
  return taxableSocialSecurity(
    portfolioOrdinary + reading.ordinaryBase + (portfolioGain + reading.gainBase) + portfolioTaxFree,
    floor.ssBenefit,
    floor.filing,
    floor.calendarYear,
    floor.priceShift,
  )
}

/** A clamped year's WHOLE priced-state tax, the outside income's part included; 0 when the state is unpriced. */
function workingYearWholeStateTax(floor: PreparedWorkingYearFloor, channels: WorkingYearStateChannels): number {
  const sf = floor.stateFloor
  if (sf === undefined) return 0
  return stateIncomeTax({
    state: sf.state,
    filing: floor.filing,
    calendarYear: floor.calendarYear,
    priceShift: floor.priceShift,
    minLivingAge: sf.minLivingAge,
    ...channels,
    clampedOrdinaryBase: sf.ordinaryBase,
    ...(floor.items !== undefined ? { items: floor.items } : {}),
    ...(floor.taxRateFactor !== undefined ? { rateFactor: floor.taxRateFactor } : {}),
  })
}

/**
 * One pass's priced-state charge in a clamped year (KTD7): state(B + I + P) − state(B + I) +
 * state(0), evaluated as state(B + I + P) where the outside income adds no state tax by itself (PA and
 * FL structurally; NC inside its deduction). THROWS on a negative increment beyond dust. 0 when the
 * floor carries no state half (the household's state is unpriced — the structural `+ 0`). `whole` is the year's whole state
 * tax where the caller has it already (an itemizing pass hands the federal charge the same figure).
 *
 * WITH COSTS TO ITEMIZE the state's tax can really fall as savings add income: giving held at 60% of federal income grows by
 * more than the state's base where the income also brings Social Security into tax (`itemized.stateItemizedDeduction`). The
 * charge is then $0, never a credit: tens of dollars over the law, in a year that gives over half of its income away.
 */
export function workingYearStateCharge(floor: PreparedWorkingYearFloor, channels: WorkingYearStateChannels, whole?: number): number {
  const sf = floor.stateFloor
  if (sf === undefined) return 0
  const full = whole ?? workingYearWholeStateTax(floor, channels)
  const increment = floor.items === undefined ? full - sf.baseTax : Math.max(0, full - sf.baseTax)
  if (increment < WORKING_YEAR_INCREMENT_FLOOR) {
    throw new Error(
      `[taxOverlay] a working-year state increment is negative (${increment}) — the state base is non-decreasing in income, so this is a defect, never dust`,
    )
  }
  return sf.baseTax === sf.zeroTax ? full : increment + sf.zeroTax
}

// =========================================================================
// The working-year pay check (2026-10-21 — `docs/plans/features/working-year-pay-check-build-spec.md`)
// =========================================================================
//
// The §7 clamp assumes a working year's pay covers what the year costs, the tax on that pay and every
// deposit, and before this check nothing tested it. With the household's answer W (what a year costs
// while anyone works) present, each clamped year runs the check (R5):
//   cash = the living workers' gross pay + Social Security PAID + ongoing income (gross)
//          − federal payroll tax − the tax on the outside income − the household's own deposits − W_t
//          − the year's loan payments (gap 4's U12, KTD8; only in a year a loan is charged)
//   shortfall = max(0, −cash), added to `fundingNet` and drawn through the withdrawal order.
// `simulate.cashTermsForYear` gathers the year's terms ({@link WorkingYearCheckTerms}); this module adds
// what only the overlay knows — the payroll tax (`payrollTaxForYear`, on the year's filing status and
// calendar year) and the tax on the outside income, read off the ONE prepared floor the charge also reads
// (R6, KTD7/KTD8) — in {@link workingYearCashLines}, which the year loop and A7's money picture both call.
// The entered investment income I is never money in (the portfolio's total return already includes it),
// but its tax is money out (R5) — federally through the floor, and for a class-based state (PA), whose
// floor ignores the clamped base because its tax on pay rides in W, through the check itself
// (`stateTaxOnOutsideIncome`, the A6 review's catch: the floor alone charged PA nothing on I or a
// pension). Never in the shortfall: the Medicare draw (its own `fundingNet` term) and T(0, ss)
// (`zeroTax` — savings funds SS's own tax exactly as before the floor).

/** One §7-clamped working year's pay-check terms (KTD6) — what `simulate.cashTermsForYear` knows of the
 *  year, carried per year on {@link TaxYearInputs.workingYearCheck} beside the floor's
 *  {@link WorkingYearOutsideIncome}. Every figure is real $, finite ≥ 0. Social Security is NOT here: the
 *  year's one paid figure reaches the check through the prepared floor's `ssBenefit` (R11 — no second
 *  Social Security field). */
export interface WorkingYearCheckTerms {
  /** Each person's GROSS pay this year (aligned to the household's people), 0 for anyone not alive and
   *  working — the pay line, and the payroll-tax wages (deferrals stay in, KTD9) unless
   *  {@link payrollWagesByPerson} is there. */
  readonly wagesByPerson: readonly number[]
  /** The year's ongoing other-income GROSS (pensions and the like, R40's select) — money in. */
  readonly ongoingGross: number
  /** The wages payroll tax is figured on, by person: gross pay less the health premiums taken from it before tax (26 U.S.C.
   *  §3121(a)(5)(G)), taken off BEFORE the wage base caps them. PRESENT only in a year such a premium is taken; absent, the
   *  gross wages above. The cash in is always the gross: the premium is money out inside {@link workingYearCost}. */
  readonly payrollWagesByPerson?: readonly number[]
  /** The household's OWN deposits this year (`simulate.ownDepositsForYear`): the match and the employer's
   *  HSA dollar taken out (R7). */
  readonly ownDeposits: number
  /** W_t (R9): W while everyone lives; s + r·(W − s) on a survivor path. */
  readonly workingYearCost: number
  /** Gap 4's U12 (R8, KTD8): the year's loan payments (`SimulationParams.loanPaymentsReal` at t), their own line beside
   *  W — never inside it, where the survivor share would scale them and "What a year costs" would print them, and never
   *  outside the lines, where the left-over credit would count money paid to the lender. Never scaled by the survivor
   *  share (a death does not shrink a loan). PRESENT only in a year a loan is charged (above $0), so a plan with no
   *  loans composes byte for byte as before; the backstop refuses a present 0 (a second OFF shape). */
  readonly loanPayments?: number
  /** The year's long-term care cost (`SimulationParams.longTermCare`, the people in a care year at t), its own line
   *  beside W and the loan, never scaled by the survivor share. PRESENT only in a year care is charged (above $0), so a
   *  plan with no care cost composes byte for byte as before; the backstop refuses a present 0, as it does the loan's. */
  readonly careCost?: number
  /** The year's purchases (`SimulationParams.purchasesReal`), their own line after the loan and the care, never scaled by
   *  the survivor share. PRESENT only in a year one is charged (above $0); the backstop refuses a present 0. */
  readonly purchaseCost?: number
  /** The part of {@link purchaseCost} that does not come every year (`SimulationParams.oneOffPurchasesReal`), above $0 or
   *  absent. */
  readonly oneOffPurchases?: number
  /** The NON-PAY outside income, by part — the clamped ongoing other-income taxable (inside the floor's B)
   *  and the entered investment income I (the floor's I). Read only for a class-based priced state (PA),
   *  whose floor ignores the whole clamped base because its tax on PAY rides in W (R1, KTD18): the check
   *  charges that state's tax on these two itself, since nothing else would. */
  readonly ongoingTaxable: number
  readonly investmentIncome: number
  /** The living workers' GROSS pay, where the state taxes pay as a class of its own (PA: gross, a worker's own 401(k) deposits
   *  included, a health premium taken through the plan at work left out: 61 Pa. Code §101.6(c)(6)) AND the year's cost does not hold that tax: a year between two stops that charges retirement spending in
   *  place of W. ABSENT in every other year, whose W holds it. */
  readonly stateTaxedPay?: number
  /** The part of a year split at a stop ({@link WorkedMonths}). PRESENT only in such a year, so every other year's terms keep
   *  their shape. */
  readonly workedMonths?: WorkedMonths
  /** Everyone in the household is alive this year — `cashTermsForYear`'s own local, the same boolean W_t reads
   *  (build 2's KTD5). The left-over credit runs only in such a year, so a survivor year credits 0 by the test
   *  that prices it. REQUIRED, and the backstop refuses anything but a boolean: an omitted field would read as
   *  falsy and silently drop every credit (gloomy), and a truthy stand-in would credit a survivor year (rosy). */
  readonly allAlive: boolean
}

/** The months of a split year that are charged at the working year's cost (`docs/plans/features/typed-stop-ages.md`, T15). What they
 *  leave is spent, as a whole working year's is, unless the household said it is saved: it never pays the months after the stop
 *  ({@link spentWhileWorking}). */
export interface WorkedMonths {
  /** Their share of the year: months ÷ 12. */
  readonly share: number
  /** The living workers' gross pay in them. */
  readonly pay: number
  /** The household's own deposits in them. */
  readonly ownDeposits: number
  /** Their part of W_t. */
  readonly cost: number
  /** The most of what they leave that is kept: the run's saved left over, and 0 where it carries none or someone has died (no
   *  such year is credited one). */
  readonly kept: number
}

/** One clamped year's composed check — every R5 line, the bottom line and the shortfall (real $). */
export interface WorkingYearCashLines {
  /** Σ the living workers' gross pay. */
  readonly pay: number
  /** The year's Social Security as PAID (the floor's `ssBenefit`, the earnings test's figure under W). */
  readonly socialSecurity: number
  /** The ongoing other-income gross. */
  readonly ongoingIncome: number
  /** The year's federal payroll tax, by its three parts (`payrollTaxForYear`). */
  readonly payroll: PayrollTaxYear
  /** The tax the outside income carries by itself: the costliest reading's `baseTax − zeroTax`, plus the
   *  priced state's own — `baseTax − zeroTax` for a state that taxes the clamped base (NC), or a class-based
   *  state's tax on the non-pay outside income (PA; its tax on pay is in W) — never `zeroTax` itself (R6, KTD8). */
  readonly taxOnOutsideIncome: number
  /** `taxOnOutsideIncome` by government — the money picture reads which side a law step can move (A7). */
  readonly taxOnOutsideIncomeParts: { readonly federal: number; readonly state: number }
  readonly ownDeposits: number
  /** W_t, and in a year split at a stop what its worked months leave and spend ({@link spentWhileWorking}). */
  readonly workingYearCost: number
  /** That part of it by itself, PRESENT only where there is some: the year's row shows it as not counted as saved, never as spending. */
  readonly spentWhileWorking?: number
  /** Gap 4's U12: the year's loan payments, the terms' own figure; PRESENT exactly when the terms carry one. */
  readonly loanPayments?: number
  /** The year's long-term care cost, the terms' own figure; PRESENT exactly when the terms carry one. */
  readonly careCost?: number
  /** The year's purchases, the terms' own figure; PRESENT exactly when the terms carry one. */
  readonly purchaseCost?: number
  /** {@link cash} with what this one year alone takes left in: its one-off purchases, and what the worked months of a split year
   *  spend. PRESENT exactly where there is either. Year 0's is what a saved left over is held to (`leftOverCapOf` is the picture's
   *  twin): a car that year says nothing about the years after it. */
  readonly cashBeforeOneOffs?: number
  /** Money in less money out — negative when the year runs short. */
  readonly cash: number
  /** max(0, −cash): added to the year's need (`fundingNet`) and drawn from savings. */
  readonly shortfall: number
}

/** The reading whose base carries the most federal tax by itself — R6's costliest reading (the first, on a
 *  tie). A prepared floor always holds at least one reading; THROWS on one that holds none. */
function costliestReading(floor: PreparedWorkingYearFloor): WorkingYearReading {
  if (floor.readings.length === 0) throw new Error('[taxOverlay] a prepared working-year floor holds no reading — a defect')
  let costliest = floor.readings[0]!
  for (const reading of floor.readings) if (reading.baseTax > costliest.baseTax) costliest = reading
  return costliest
}

/**
 * The priced state's tax on a clamped year's outside income, BY ITSELF (R6's state pair). A state that
 * prices the clamped base (NC, `federal-agi-derived`: pay, the clamped ongoing taxable and I all sit in
 * its AGI) carries it in the floor already: `baseTax − zeroTax`. A `class-based` state (PA) is different:
 * the floor ignores its whole clamped base, because PA's tax on PAY is the household's to put in W (R1,
 * KTD18; the increment over pay is pay-invariant), so the floor's pair is 0 — and with it PA's tax on the
 * NON-pay outside income, which nothing else charges. Here PA prices that part itself, through the one
 * state primitive: the clamped ongoing taxable and I on its flat, ungated ongoing-income channel (I has no
 * tax character on the wire, and PA taxes interest, dividends and gains alike — the costliest reading). A
 * no-income-tax state is 0. In a year between two stops that charges retirement spending there is no W to hold PA's tax on
 * pay, so the terms carry the gross pay (`stateTaxedPay`) and it is priced here too. The floor and the gross-up's charge are untouched, so a run without W prices
 * exactly as before.
 */
function stateTaxOnOutsideIncome(
  terms: WorkingYearCheckTerms,
  floor: Pick<PreparedWorkingYearFloor, 'stateFloor' | 'filing' | 'calendarYear' | 'priceShift' | 'taxRateFactor'>,
): number {
  const sf = floor.stateFloor
  if (sf === undefined) return 0
  if (STATE_TAX_PROFILES[sf.state].baseSystem !== 'class-based') return sf.baseTax - sf.zeroTax
  const onNonPay = stateIncomeTax({
    state: sf.state,
    filing: floor.filing,
    calendarYear: floor.calendarYear,
    priceShift: floor.priceShift,
    minLivingAge: sf.minLivingAge,
    pretaxDistribution: 0,
    conversion: 0,
    ongoingTaxable:
      terms.stateTaxedPay !== undefined
        ? terms.ongoingTaxable + terms.investmentIncome + terms.stateTaxedPay
        : terms.ongoingTaxable + terms.investmentIncome,
    realizedGain: 0,
    ssBenefitTaxable: 0,
    ...(floor.taxRateFactor !== undefined ? { rateFactor: floor.taxRateFactor } : {}),
  })
  return onNonPay - sf.zeroTax
}

/**
 * What the worked months of a split year leave, and the household spends: their pay, less the payroll tax, the income tax and the
 * deposits, less their part of the year's costs, plus their part of its Social Security and other income. What the run keeps of it
 * comes off. So it never pays for the months after the stop, which only their own income and savings do. The taxes go by the
 * pay: all of them where nobody is paid after the split. A class-based state's tax on pay is already in the cost here, and
 * `stateTaxedPay` is the pay after the split, so none of that one is charged.
 */
function spentWhileWorking(terms: WorkingYearCheckTerms, w: WorkedMonths, pay: number, socialSecurity: number, payrollTax: number, tax: { readonly federal: number; readonly state: number }): number {
  const taxes = (payrollTax + tax.federal + (terms.stateTaxedPay === undefined ? tax.state : 0)) * (pay > 0 ? w.pay / pay : 1)
  const everyMonth = socialSecurity + terms.ongoingGross - (terms.loanPayments ?? 0) - (terms.careCost ?? 0)
  return Math.max(0, w.pay - taxes - w.ownDeposits - w.cost + w.share * everyMonth - w.kept)
}

/**
 * Compose one clamped year's check (R5–R8, KTD6–KTD8) from its terms and the floor the year loop
 * prepared ONCE for it — the same object the gross-up's charge reads, so the take-home and the charge can
 * never disagree on the tax. The payroll tax rides the floor's own filing status and calendar year; the
 * Social Security line is the floor's `ssBenefit` (the year's one paid figure). THROWS when the
 * outside-income tax reads negative beyond dust, or is not a number (every federal and state channel is non-decreasing in
 * income, so a negative is a defect, never a silent credit to the household's cash).
 *
 * The bottom line sums money in, then takes money out in the order R5 lists, so whole-dollar inputs
 * compose exactly; the shortfall is 0 whenever cash ≥ 0 (a −0 never escapes).
 */
export function workingYearCashLines(terms: WorkingYearCheckTerms, floor: PreparedWorkingYearFloor): WorkingYearCashLines {
  let pay = 0
  for (const wages of terms.wagesByPerson) pay += wages
  const payroll = payrollTaxForYear(terms.payrollWagesByPerson ?? terms.wagesByPerson, floor.filing, floor.calendarYear, floor.priceShift, floor.taxRateFactor)
  const federalOnOutside = costliestReading(floor).baseTax - floor.zeroTax
  const stateOnOutside = stateTaxOnOutsideIncome(terms, floor)
  // Written as "not at or above the floor" so a NaN fails loud too (the pre-A7 −∞ seed threw on it).
  if (!(federalOnOutside >= WORKING_YEAR_INCREMENT_FLOOR) || !(stateOnOutside >= WORKING_YEAR_INCREMENT_FLOOR)) {
    throw new Error(
      `[taxOverlay] the tax on a working year's outside income reads negative or not a number (federal ${federalOnOutside}, state ${stateOnOutside}) — every channel is non-decreasing in income, so this is a defect, never dust`,
    )
  }
  const taxOnOutsideIncome = federalOnOutside + stateOnOutside
  const socialSecurity = floor.ssBenefit
  const spent = terms.workedMonths === undefined ? 0 : spentWhileWorking(terms, terms.workedMonths, pay, socialSecurity, payroll.total, { federal: federalOnOutside, state: stateOnOutside })
  // One line with the year's own cost, so the cash, the draw and every row that reads them add up. Nothing spent: W_t itself.
  const workingYearCost = spent > 0 ? terms.workingYearCost + spent : terms.workingYearCost
  const cashBeforeLoans =
    pay + socialSecurity + terms.ongoingGross - payroll.total - taxOnOutsideIncome - terms.ownDeposits - workingYearCost
  // Gap 4's U12 (KTD8): the loan is money out after W, its own line, so the shortfall, the left over and the credit
  // capped on it all see it. Absent, the cash is the expression above itself (no `− 0`).
  const loan = terms.loanPayments
  const cashBeforeCare = loan !== undefined ? cashBeforeLoans - loan : cashBeforeLoans
  // Long-term care is money out after the loan, its own line, on the same rule: absent, the cash is the expression above.
  const care = terms.careCost
  const cashBeforePurchases = care !== undefined ? cashBeforeCare - care : cashBeforeCare
  // The purchases come out last, their own line, on the same rule.
  const purchase = terms.purchaseCost
  const oneOffs = terms.oneOffPurchases
  const cash = purchase !== undefined ? cashBeforePurchases - purchase : cashBeforePurchases
  return {
    pay,
    socialSecurity,
    ongoingIncome: terms.ongoingGross,
    payroll,
    taxOnOutsideIncome,
    taxOnOutsideIncomeParts: { federal: federalOnOutside, state: stateOnOutside },
    ownDeposits: terms.ownDeposits,
    workingYearCost,
    ...(spent > 0 ? { spentWhileWorking: spent } : {}),
    ...(loan !== undefined ? { loanPayments: loan } : {}),
    ...(care !== undefined ? { careCost: care } : {}),
    ...(purchase !== undefined ? { purchaseCost: purchase } : {}),
    ...(purchase !== undefined && oneOffs !== undefined
      ? { cashBeforeOneOffs: cashBeforePurchases - (purchase - oneOffs) + spent }
      : spent > 0
        ? { cashBeforeOneOffs: cash + spent }
        : {}),
    cash,
    shortfall: cash < 0 ? -cash : 0,
  }
}

/** The MAGI the deduction reads on a working year's outside income alone, at its costliest reading: that reading's ordinary
 *  base, the taxed Social Security beside it, and its gain. */
function outsideIncomeMagi(floor: PreparedWorkingYearFloor): number {
  const costliest = costliestReading(floor)
  const { ssTaxable } = federalTaxBesideSs(
    costliest.ordinaryBase,
    costliest.gainBase,
    costliest.investmentBase, // inert for the taxable SS read here (the surtax build's KTD5)
    0, // a reading's base carries no tax-free interest (the yearly yield build's R12)
    floor.ssBenefit,
    floor.filing,
    floor.count65,
    floor.calendarYear,
    floor.priceShift,
    undefined, // only the taxable benefit is read, and neither a deduction
    undefined, // nor a rate moves it
  )
  return federalMagi(costliest.ordinaryBase + ssTaxable, costliest.gainBase)
}

/** The deduction a working year takes on its outside income alone; undefined for a run that enters nothing to itemize. */
function outsideIncomeDeduction(floor: PreparedWorkingYearFloor): YearDeduction | undefined {
  if (floor.items === undefined) return undefined
  return yearDeduction(floor.filing, floor.count65, outsideIncomeMagi(floor), floor.calendarYear, floor.priceShift, {
    ...floor.items,
    stateTax: outsideStateTax(floor.stateFloor),
  })
}

/** Does turning 65 raise the deduction a working year takes? Always on the standard deduction. A year that itemizes gave up
 *  the age-65 addition, so only the senior deduction can, while the law still has it. */
export function deductionRisesAt65(floor: PreparedWorkingYearFloor): boolean {
  const taken = outsideIncomeDeduction(floor)
  return taken?.itemized === undefined || taken.seniorBonus > 0
}

/** The pinned law steps between two consecutive working years — see {@link workingYearLawSteps}. */
export interface WorkingYearLawSteps {
  /** The household's priced state taxes at a different flat rate this calendar year than the year before. */
  readonly stateRateStep: boolean
  /** This is the first year past the OBBBA senior bonus's window, and the year before carried a bonus. */
  readonly seniorBonusSunset: boolean
  /** This is the first year of the low cap on state and local tax, and the year before itemized more than it. */
  readonly saltCapDrop: boolean
  /** The same step on the state's own itemized list, where the state's return used it the year before. */
  readonly stateSaltCapDrop: boolean
}

/**
 * The pinned law steps that land between two consecutive working years of one household (the working-year
 * money picture's later-year events — the pay check's KTD12, ruled before A7): the one place the picture
 * learns a law's dated step, read from the tables this overlay prices with, never re-typed (the
 * single-source gate holds no years, so a re-typed 2027 would go unseen).
 *  - `stateRateStep`: the floor's priced state takes a different flat rate this calendar year than the year
 *    before (`stateRateForYear`, the schedule the state charge reads: NC's S.L. 2026-41 steps). False for an
 *    unpriced state and for a state without a rate (FL).
 *  - `seniorBonusSunset`: this year sits past the OBBBA senior bonus's window, and the prior year's costliest
 *    reading carried a bonus (so the prior year was inside it) — evaluated at that reading's own MAGI (its
 *    ordinary base, the taxable Social Security beside it and its gain: the MAGI the deduction stack read),
 *    on the return's 65+ count.
 *  - `saltCapDrop`: the cap on the state and local tax a return deducts falls to its low figure this year
 *    (`itemized.saltCapReal`), and the prior year itemized more of it than this year's cap allows.
 *  - `stateSaltCapDrop`: the same fall cuts the property tax on the state's own list, which the prior year used.
 * Whether a step MOVES the household's tax is the caller's to read off the composed lines
 * ({@link WorkingYearCashLines}`.taxOnOutsideIncomeParts`). THROWS when the floors are not consecutive years.
 */
export function workingYearLawSteps(prior: PreparedWorkingYearFloor, floor: PreparedWorkingYearFloor): WorkingYearLawSteps {
  if (floor.calendarYear !== prior.calendarYear + 1) {
    throw new Error(
      `[taxOverlay] workingYearLawSteps compares consecutive years (got ${prior.calendarYear} then ${floor.calendarYear})`,
    )
  }
  const state = floor.stateFloor?.state
  const stateRateStep =
    state !== undefined && stateRateForYear(state, floor.calendarYear) !== stateRateForYear(state, prior.calendarYear)
  let seniorBonusSunset = false
  if (!seniorBonusAvailableIn(floor.calendarYear)) {
    const magi = outsideIncomeMagi(prior)
    seniorBonusSunset = seniorBonusFor(prior.filing, prior.count65, magi, prior.calendarYear, prior.priceShift) > 0
  }
  const saltCapDrop =
    floor.calendarYear === SALT_CAP_DROP_YEAR &&
    (outsideIncomeDeduction(prior)?.itemized?.stateAndLocal ?? 0) > saltCapReal(outsideIncomeMagi(floor), floor.calendarYear, floor.priceShift)
  return { stateRateStep, seniorBonusSunset, saltCapDrop, stateSaltCapDrop: floor.calendarYear === SALT_CAP_DROP_YEAR && stateListCutBySaltCap(prior, floor) }
}

/** Did the prior year's state return use the state's own list, and does this year's lower cap cut the property tax on it by
 *  more than the list's own limit already does? */
function stateListCutBySaltCap(prior: PreparedWorkingYearFloor, floor: PreparedWorkingYearFloor): boolean {
  const state = prior.stateFloor?.state
  const homeCostsCap = state === undefined ? null : stateItemizedHomeCostsCapFor(state)
  if (state === undefined || homeCostsCap === null || prior.items === undefined || floor.items === undefined) return false
  const used =
    stateItemizedDeduction(prior.items, outsideIncomeMagi(prior), homeCostsCap, prior.calendarYear, prior.priceShift) >
    stateStandardDeductionFor(state, prior.filing) / cumulativePriceIndex(prior.calendarYear, prior.priceShift)
  const cap = saltCapReal(outsideIncomeMagi(floor), floor.calendarYear, floor.priceShift)
  const { propertyTax, homeInterest } = floor.items
  return used && propertyTax > cap && cap + homeInterest < homeCostsCap / cumulativePriceIndex(floor.calendarYear, floor.priceShift)
}

/**
 * The pay check's PROBE-ONLY observation hook (KTD7's "prepared exactly once", KTD20's pre-59½ count):
 * optional callbacks the year loop calls as it runs — the first three in §7-clamped years only, the
 * IRMAA one in every year it records, build 2's two as their own docs say. A pure observation — every callback
 * receives values already computed, and a run with the hook is byte-identical to one without. Supplied
 * only by tests and measurement scripts (through `simulate`'s `_workingYearProbe` option or
 * {@link TaxYearInputs._workingYearProbe}); never by product code.
 */
export interface WorkingYearProbe {
  /** The year's floor, the moment it is prepared (once per clamped year per pass). */
  readonly floorPrepared?: (t: number, floor: PreparedWorkingYearFloor) => void
  /** A year carrying the check: the floor its composition read (`===` the one prepared) and its lines. */
  readonly checkComposed?: (t: number, floor: PreparedWorkingYearFloor, lines: WorkingYearCashLines) => void
  /** A checked year's draw, after the allocation: what savings funded (`grossWithdrawal` plus `hsaSpend`, the HSA's qualified spend outside the gross-up, which `fundingNet` nets out: the tax rider build's U1b) and what the pre-tax bucket paid. */
  readonly checkDrawn?: (
    t: number,
    drawn: { readonly shortfall: number; readonly fundingNet: number; readonly grossWithdrawal: number; readonly pretaxDrawn: number; readonly hsaSpend: number },
  ) => void
  /** Every year's IRMAA-MAGI as recorded into the lagged history (healthcare on). */
  readonly irmaaMagiRecorded?: (t: number, irmaaMagi: number) => void
  /** Build 2: a checked year of a run carrying the saved left over — the credit R8 composed (0 when nothing is
   *  credited), as computed, BEFORE any depletion forfeit (U11's stream). */
  readonly creditComposed?: (t: number, credit: number) => void
  /** Build 2: the year's growth scale (the growth-only total over the post-draw ledger), in every year that
   *  reaches the bucket fold (U11's same-year-draw residual reads it). */
  readonly growthScaled?: (t: number, scale: number) => void
  /** Gap 6's U1 (KTD3, KTD5): every settled trial of a tax-on year — today one per year, the clamped conversion —
   *  with the three lines' settled incomes and the marketplace solve's over-the-limit flag, read off the trial's own
   *  converged components, after its solve and before the year's tail. */
  readonly yearSettled?: (t: number, settled: SettledYearReading) => void
  /** Gap 6's U2 (KTD4, KTD14): a line year's search, once it ends — the line, its aim, the conversion it settled on
   *  and how many settled trials it spent. Only in a year whose line exists (a year without it converts $0 untried). */
  readonly lineFilled?: (t: number, fill: LineFillReading) => void
}

/** What {@link WorkingYearProbe.lineFilled} reports for one line year (gap 6's KTD14 readings). */
export interface LineFillReading {
  readonly line: ConversionLine
  /** The dollar the fill aimed at in the year's own frame (`magiLandscape.lineAim`). */
  readonly aim: number
  /** The conversion the search settled on (c*). */
  readonly conversion: number
  /** The settled trials the search ran (each a call of the year's `settleYear`). */
  readonly trials: number
  /** The search's upper bound: the room to the chosen line with no conversion committed, capped at pre-tax less the
   *  year's RMD (KTD4 step 1). */
  readonly bound: number
}

/** What {@link WorkingYearProbe.yearSettled} reports for one settled trial (gap 6's KTD5). */
export interface SettledYearReading {
  /** The trial's conversion `c` (the year's clamped amount, as the year loop settles it). */
  readonly conversion: number
  /** Ordinary taxable income as `ordinaryPlusCapitalGainsTax` computes it ({@link ordinaryTaxableIncome}) on the
   *  trial's converged components. In a clamped working year it is the PORTFOLIO's own (the components exclude the pay
   *  and the entered investment income the floor carries — the plan's KTD5 adds them for a bracket line). */
  readonly ordinaryTaxableIncome: number
  /** Gap 6's U2 (KTD5): the income a bracket-top line reads — {@link ordinaryTaxableIncome}, plus, in a clamped working
   *  year, the pay and the entered investment income as ordinary ({@link bracketLineIncome}, the search's own figure). */
  readonly bracketIncome: number
  /** The IRMAA income the year records ({@link recordedIrmaaIncome}: the history write's own sum, written when
   *  healthcare is on). */
  readonly irmaaIncome: number
  /** The marketplace income (`marketplaceIncome` of the components and the year's pay): the marketplace limit's metric. */
  readonly acaIncome: number
  /** The ACA solve's own over-the-limit flag (insight 012, its one producer) — present only in a year priced on the
   *  marketplace. */
  readonly acaOverLimit?: boolean
}

/**
 * The year's FEDERAL gain (gap 5's U9, KTD7; the yearly yield build's U4, KTD6 step 3): the draws' realized gain, then
 * the home-sale slice, then the yield's long-term part, added in that order. {@link solveGrossWithdrawal}'s components
 * read it. With no draw gain it is bit for bit the committed frame's `committedGain` (the sale's slice plus the yield's
 * long-term part: 0 + x is x), the gain `magiLandscape.acaMagiAtFill` adds in this same place, after the ordinary income
 * and before Social Security: the marketplace sum the rail's landing and the solver's anchor judge the limit by.
 */
function federalGain(realizedGain: number, homeSale: HomeSaleYear | undefined, taxableYield: TaxableYieldReads | undefined): number {
  const gainBeforeYield = homeSale === undefined ? realizedGain : realizedGain + homeSale.taxedReal
  return taxableYield === undefined ? gainBeforeYield : gainBeforeYield + taxableYield.longTerm
}

/** The offset a loss year's floor was prepared with. A floor without one beside a loss is a wiring fault. */
function floorLossOffset(floor: PreparedWorkingYearFloor): number {
  if (floor.lossOffset === undefined) throw new Error('[taxOverlay] a working year carries a capital loss its floor was prepared without — a wiring fault')
  return floor.lossOffset
}

function solveGrossWithdrawal(net: number, ctx: GrossUpContext): GrossUpSolution {
  const { drawPool, policy, customOrder, setFirst, rmd, conversion, taxableBasis, filing, count65, calendarYear, priceShift, ssBenefit, bracketFillCeiling, ongoingTaxable, ongoingInvestment, retirementState, minLivingAge, taxRateFactor, workingYear, inherited, homeSale, taxableYield, capitalLoss, items, iraGift } = ctx
  const taxableValue = drawPool.taxable
  // The working-year floor (2026-10-20), as the year loop prepared it — every baseline is
  // gross-independent. ABSENT (every unclamped / construct-absent / retired-route year) ⇒ undefined ⇒
  // the literal pre-floor branch below, byte-identical.
  const floor = workingYear?.floor
  // A need below 0 is a year nobody works whose income is above its spending: that income pays the tax first, savings the
  // rest, so the gross never goes under 0 and what the tax does not take is left (`incomeLeft`).
  const fromIncome = net < 0
  let gross = fromIncome ? 0 : net
  const maxPasses = items !== undefined ? ITEMIZING_MAX_PASSES : capitalLoss === undefined ? GROSS_UP_MAX_PASSES : LOSS_YEAR_MAX_PASSES
  for (let pass = 0; pass < maxPasses; pass++) {
    // U12: with an inherited ledger the gross is funded paced-cash first, then the general allocation, then the
    // last source ({@link inheritedSplit}); the year's inherited income is the paced amount, the booked income
    // and the last-source draw. Absent ⇒ the literal allocation, byte-identical.
    let alloc: BucketWithdrawals
    let inheritedIncome: number | undefined
    if (inherited === undefined) {
      alloc = allocateYearDraw(drawPool, gross, policy, bracketFillCeiling, customOrder, setFirst)
    } else {
      const split = inheritedSplit(gross, inherited, drawPool, policy, bracketFillCeiling, customOrder, setFirst)
      alloc = split.alloc
      inheritedIncome = inherited.paced + inherited.booked + split.tail
    }
    // Cap-gains realization (M5): the taxable draw realizes a pro-rata share of embedded gain.
    // A down-market loss (basis > value) floors at 0 — never a negative gain feeding the tax or
    // provisional income. A loss a sale would MAKE counts for nothing (the register's *A brokerage sale at a loss gives no
    // tax break*, its open half); the loss the household entered rides `capitalLoss`.
    const realizedGain =
      taxableValue > 0 ? Math.max(0, alloc.taxable * (1 - taxableBasis / taxableValue)) : 0
    // Gap 5's U9 (KTD7): the year's home-sale slice joins the gain every FEDERAL read takes — the long-term brackets,
    // §86's other income, the returned MAGI components (ACA; IRMAA, its history two years on) and the working-year
    // charge — as a gross-independent addend. The state keeps the draws' own `realizedGain` and prices the sale on its
    // own channels below. No sale this year ⇒ `gain` IS `realizedGain`, so every read is today's expression.
    // The yearly yield build's U4 (KTD6 step 3): qualified dividends and capital-gain distributions join the gain beside a
    // sale's slice — the long-term stack, §86, both MAGIs, the working-year charge. The state keeps the draws' own
    // `realizedGain` and prices the yield on its own channel. No yield this year ⇒ `gain` IS today's expression.
    // ({@link federalGain}: with no draw gain, bit for bit the frame's `committedGain` the marketplace sum adds here too.)
    // A carried-over loss comes off the year's own gains first (never its qualified dividends), then off other income up to
    // the year's limit: every federal read below takes both, and the state is handed their sum on a channel of its own.
    const lossSplit = capitalLoss === undefined ? undefined : splitCapitalLoss(capitalLoss.balance, capitalLoss.limit, realizedGain + capitalLoss.otherGains)
    const gainBeforeLoss = federalGain(realizedGain, homeSale, taxableYield)
    const gain = lossSplit === undefined ? gainBeforeLoss : Math.max(0, gainBeforeLoss - lossSplit.gain)
    // Ordinary income = pre-tax distributed (spending-or-RMD, whichever binds) + the conversion
    // (ordinary income, non-RMD-satisfying) + the ongoing other-income taxable (R40 seam 2 — the
    // ONE producer SS-§86 / ACA-MAGI / IRMAA-MAGI all ride, KTD-1) + the taxable portion of SS. The
    // realized gain joins provisional's "other income" (lifting taxable SS) but is taxed at
    // preferential rates inside ordinaryPlusCapitalGainsTax — never folded into the ordinary base.
    const pretaxDistribution = Math.max(alloc.pretax, rmd)
    // Everything the PORTFOLIO supplies as ordinary income this pass. In a clamped working year the
    // outside income (B, I) is never folded in here — it rides the floor below and stays OUT of the
    // returned MagiComponents (KTD6: the IRMAA override already carries pay + investment income, and
    // the KTD-9 feed (3) carries the clamped pension — folding them in would double-count).
    // U12: the inherited income is its own additive term, never folded into `rmd`.
    // U4 (KTD6 step 3): the yield's ordinary part (interest, non-qualified dividends) is its own addend, like the inherited
    // income — portfolio income in every year, the clamped one included (R12). (`magiLandscape.portfolioOrdinaryIncome`: one
    // producer with the marketplace sum the rail's landing and the solver's anchor judge the limit by, `acaMagiAtFill`.)
    const nonSSordinary = portfolioOrdinaryIncome(pretaxDistribution, conversion, ongoingTaxable, inheritedIncome, taxableYield === undefined ? undefined : taxableYield.ordinary, lossSplit?.other)
    let ssBenefitTaxable: number
    let nextGross: number
    /** The pass's itemized costs with the year's whole state tax in them, worked out before the federal tax that deducts it. */
    let itemsAtPass: ItemizedYear | undefined
    if (floor === undefined) {
      // Surface the taxable-SS local (M3): the identical value + call as before, so `nextGross` stays
      // byte-identical — now also fed to the returned MagiComponents so acaMagi reads the FLOORED
      // converged locals (never recomputed off a raw-gain ledger; the named sign-inversion).
      // U4 (KTD6 step 3): tax-free interest joins §86's other income ONLY — never the ordinary base, the gain, the
      // surtax's MAGI or the deduction's (Pub 915 Worksheet 1, line 3).
      ssBenefitTaxable = taxableSocialSecurity(
        taxableYield === undefined ? nonSSordinary + gain : nonSSordinary + gain + taxableYield.taxFree,
        ssBenefit,
        filing,
        calendarYear,
        priceShift,
      )
      const ordinaryIncome = nonSSordinary + ssBenefitTaxable
      // The state income tax (the state-tax unit) folds in as a SECOND ADDEND beside the federal tax —
      // INSIDE the fixed point, so the gross is solved to net `net` AFTER both taxes jointly, never
      // bolted on after convergence. MEMBERSHIP-keyed on `isPricedState` (the red-team fold): absent /
      // `'elsewhere'` / an unbuilt roster code take the LITERAL `+ 0` STRUCTURALLY (the module is never
      // called), so the non-state path is byte-identical to the pre-state expression `net + federalTax`
      // and the reduce-to-spine float lineage is untouched. A priced state's own base is assembled from
      // these converged channels (NC folds SS out + gains into ordinary; PA age-gates the distribution +
      // conversion; FL is a structural 0) — the state term rides WITHOUT the SS torpedo (k re-derivation
      // above). The k_total ≈ 0.78 contraction still converges within GROSS_UP_MAX_PASSES.
      // The surtax build's U3 (KTD3): the year's net investment income is its own term — the portfolio's (the draw's
      // realized gain plus a sale's taxed part, `gain`) plus the ongoing income's investment part — never derived from
      // the gain argument. Retirement-account money, the conversion, pay and Social Security sit in MAGI only.
      // U4: the yield's ordinary part is investment income too (its long-term part is already inside `gain`).
      const stateYear =
        retirementState !== undefined && isPricedState(retirementState)
          ? {
              state: retirementState,
              filing,
              calendarYear,
              priceShift,
              pretaxDistribution,
              conversion,
              ongoingTaxable,
              realizedGain,
              ssBenefitTaxable,
              minLivingAge,
              // U12: the inherited withdrawals' own state channel (KTD23), absent with no ledger.
              ...(inheritedIncome !== undefined ? { inheritedDistribution: inheritedIncome } : {}),
              // Gap 5's U9: the year's home-sale channels (KTD7), absent in a year with no sale.
              ...(homeSale !== undefined ? homeSale.stateChannels : {}),
              // The yearly yield build's U4 (KTD6 step 5): the year's taxable yield on its own channel, absent with none.
              ...(taxableYield !== undefined ? { taxableYield: taxableYield.stateBase } : {}),
              // A past loss's part this pass, a gift sent straight from an IRA, and the costs a state's own list may hold:
              // each absent in a year with none, and each read by the state's own rules.
              ...(lossSplit !== undefined ? { capitalLossTaken: lossTakenAt(lossSplit) } : {}),
              ...(iraGift !== undefined ? { iraGift } : {}),
              ...(items !== undefined ? { items } : {}),
              // The engine-stresses plan's KTD5: a stress copy's multiple of the rate, absent on every plan's own run.
              ...(taxRateFactor !== undefined ? { rateFactor: taxRateFactor } : {}),
            }
          : undefined
      if (items !== undefined) itemsAtPass = { ...items, stateTax: stateYear === undefined ? 0 : stateIncomeTax(stateYear) }
      const federalTax = ordinaryPlusCapitalGainsTax(
        ordinaryIncome,
        gain,
        investmentAfterLoss(taxableYield === undefined ? gain + ongoingInvestment : gain + ongoingInvestment + taxableYield.ordinary, lossSplit),
        filing,
        count65,
        calendarYear,
        priceShift,
        itemsAtPass,
        taxRateFactor,
      )
      nextGross = net + federalTax
      if (stateYear !== undefined) nextGross += itemsAtPass === undefined ? stateIncomeTax(stateYear) : itemsAtPass.stateTax
    } else {
      // A clamped working year: the portfolio funds what its own income adds on top of the outside
      // income, plus SS's own tax (KTD1 × KTD11), federal and priced-state alike (KTD7). The taxable SS
      // the components carry rides the provisional that holds the year's whole AGI (KTD6). The portfolio's
      // own investment income is `gain` (the surtax build's KTD5: the charge adds P_nii on top of each
      // reading's base); a clamped year's ongoing investment part rides the floor, never `ongoingInvestment`.
      // U4 (KTD6 step 6, R12): the yield is the portfolio's own income — its ordinary and long-term parts already sit in
      // `nonSSordinary` and `gain`, its ordinary part joins the investment income, and its tax-free interest rides the
      // charge's provisional-only argument; the readings' bases never see it.
      // A carried-over loss: the floor's bases hold the whole offset, so the portfolio adds back what its gains used up.
      const usedByGains = lossSplit === undefined ? 0 : floorLossOffset(floor) - lossSplit.other
      const portfolioOrdinary = lossSplit === undefined ? nonSSordinary : nonSSordinary + floorLossOffset(floor)
      const channelsAt =
        floor.stateFloor === undefined
          ? undefined
          : {
              pretaxDistribution,
              conversion,
              ongoingTaxable,
              realizedGain,
              ssBenefitTaxable: items === undefined ? 0 : workingYearTaxedBenefit(floor, portfolioOrdinary, gain, taxableYield === undefined ? 0 : taxableYield.taxFree),
              ...(inheritedIncome !== undefined ? { inheritedDistribution: inheritedIncome } : {}),
              ...(homeSale !== undefined ? homeSale.stateChannels : {}),
              ...(taxableYield !== undefined ? { taxableYield: taxableYield.stateBase } : {}),
              ...(lossSplit !== undefined ? { capitalLossTaken: lossTakenAt(lossSplit) } : {}),
              ...(iraGift !== undefined ? { iraGift } : {}),
            }
      const wholeState = items === undefined || channelsAt === undefined ? undefined : workingYearWholeStateTax(floor, channelsAt)
      if (items !== undefined) itemsAtPass = { ...items, stateTax: wholeState === undefined ? 0 : wholeState + (floor.stateFloor?.chargedByCheck ?? 0) }
      const federal =
        taxableYield === undefined
          ? workingYearFederalCharge(floor, portfolioOrdinary, gain, gain + usedByGains, 0, itemsAtPass)
          : workingYearFederalCharge(floor, portfolioOrdinary, gain, gain + taxableYield.ordinary + usedByGains, taxableYield.taxFree, itemsAtPass)
      ssBenefitTaxable = federal.ssTaxable
      nextGross = net + federal.tax
      if (channelsAt !== undefined) {
        channelsAt.ssBenefitTaxable = ssBenefitTaxable
        nextGross += workingYearStateCharge(floor, channelsAt, wholeState)
      }
    }
    const incomeLeft = fromIncome ? Math.max(0, 0 - nextGross) : 0
    if (fromIncome) nextGross = Math.max(0, nextGross)
    if (Math.abs(nextGross - gross) < GROSS_UP_EPSILON) {
      // Components key off THIS converging pass's gross (pre-update); the |nextGross − gross| < 1e-7
      // lag is sub-penny — far below the dollar grid the M3 cliff branch quantizes to. Do NOT
      // recompute at nextGross (an extra pass whose .gross could be returned by mistake — byte risk).
      return {
        gross: nextGross,
        ...(fromIncome ? { incomeLeft } : {}),
        // U4 (KTD6 step 4): the components carry the taxable yield through `nonSSordinary` and `realizedGain`, as they
        // carry a sale's slice, and its tax-free interest by name (0 with none: each MAGI's `+ 0` keeps its bits).
        components: {
          nonSSordinary,
          realizedGain: gain,
          ssBenefitFull: ssBenefit,
          ssBenefitTaxable,
          taxFreeInterest: taxableYield === undefined ? 0 : taxableYield.taxFree,
          ...(lossSplit !== undefined ? { capitalLoss: lossSplit } : {}),
          ...(itemsAtPass !== undefined ? { itemized: itemsAtPass } : {}),
        },
      }
    }
    gross = nextGross
  }
  throw new Error(
    `tax gross-up did not converge in ${maxPasses} passes (net=${net}, rmd=${rmd}, ss=${ssBenefit}, conversion=${conversion}` +
      (workingYear !== undefined
        ? `, working-year ordinaryBase=${workingYear.outside.ordinaryBase}, investmentIncome=${workingYear.outside.investmentIncome}, ordinaryBaseInvestment=${workingYear.outside.ordinaryBaseInvestment}`
        : '') +
      `, ongoing investment income=${ongoingInvestment}` +
      (homeSale !== undefined ? `, home-sale slice=${homeSale.taxedReal}` : '') +
      (taxableYield !== undefined
        ? `, yield ordinary=${taxableYield.ordinary}, long-term=${taxableYield.longTerm}, tax-free=${taxableYield.taxFree}`
        : '') +
      `) — refusing an unconverged tax (burned/062)`,
  )
}

/** The year after a run-out (KTD4): what the run-out year's depletion test compared — the year's outflow and what it had
 *  against it. The HSA branch: the gross withdrawal against the general accounts (each inherited ledger's paced cash and
 *  tail room with them). The whole-total branch: the gross withdrawal, the HSA spend and any inherited balance leaving the
 *  run, against the total at the year's top after any market drop. */
interface RunOutCapture {
  readonly outflow: number
  readonly available: number
  /** The year's income its spending, tax and premiums left (0 in all but two: a balance leaving the run that takes the last dollar, and a conversion's bill that does). */
  readonly incomeLeft: number
}

/** What {@link priceRunOutTail} reads (the year after a run-out's KTD1): the year loop's own function-scope streams and
 *  run constants, Medicare's income history as the loop left it (copied, never written) and the run-out year's capture. */
interface RunOutTailInputs {
  readonly depletionYear: number
  readonly capture: RunOutCapture
  readonly horizon: number
  readonly household: Household
  readonly householdYears: readonly HouseholdYear[]
  readonly medicareOnsetSimYear: readonly number[] | undefined
  readonly priceShift: PriceShift
  readonly taxRateFactor: number | undefined
  readonly policy: DrawdownPolicy
  readonly customOrder: readonly GeneralBucketKey[] | undefined
  readonly ssBenefits: readonly number[]
  readonly ongoingTaxableGrossUp: readonly number[]
  readonly ongoingTaxableIrmaaOnly: readonly number[]
  readonly ongoingInvestmentGrossUp: readonly number[]
  readonly irmaaMagiOverride: readonly number[]
  readonly irmaaMagiSeed: readonly number[]
  readonly bridgeYearMask: readonly boolean[]
  readonly medicareExtrasMonthly: readonly number[] | undefined
  readonly slcsp: readonly number[]
  readonly enrolledPremium: readonly number[]
  readonly workingYearOutsideIncome: readonly (WorkingYearOutsideIncome | undefined)[]
  readonly partBPricingByT: readonly PartBYearPricing[] | undefined
  readonly medicarePremiumFactor: number | undefined
  /** The loop's healthcare gate: present exactly when healthcare is on. */
  readonly acaTableFor: ((coverageYear: number) => AcaApplicablePercentageTable) | undefined
  readonly irmaaMagiHistory: readonly number[]
  /** The carried-over capital loss as the run-out year left it, in the next year's dollars, and how many were living then. */
  readonly capitalLoss: { readonly balance: number; readonly living: number } | undefined
}

/**
 * The year after a run-out (`docs/plans/features/after-run-out-build-spec.md`, KTD1 and KTD2): the run-out year's entry
 * and one entry per retired year from D + 1 to the run's last year, each priced exactly as the loop prices a funded year,
 * with nothing left to draw:
 *  - the tax is {@link solveGrossWithdrawal} at net 0 on an empty pool (no required withdrawal, conversion, basis, yield,
 *    inherited ledger or home sale: the ledgers were emptied at the run-out and one-time money after it is forfeited),
 *    in the year's own context ({@link overlayYearContext}: its filing, 65+ count, calendar year, price shift and living
 *    ages, the first death included), with the run's tax factor; the gross is then that year's income tax alone;
 *  - where healthcare is on, Medicare is {@link medicareChargeForYear} on the history, two years back, at that year's
 *    filing status, and each year's own IRMAA income ({@link recordedIrmaaIncome}) is written to a COPY of the history
 *    before any later year bills on it (D + 1 and D + 2 bill on the loop's own entries);
 *  - a year on the marketplace (the loop's own gate: healthcare on, an enrolled premium above 0, someone living who holds a
 *    policy in it, {@link someoneOnMarketplace}) pays the premium after its credit from {@link solveAcaFundedGross}, called as the loop calls it: on the
 *    year's funding need at net 0 (its Medicare bill and extras), the year's benchmark, the coverage year's poverty line
 *    for the people living and its table, and the same gross-up. Under 100% of the line that is the full premium. The tax
 *    stays the gross-up at net 0, never the marketplace solve's gross, which holds the premium;
 *  - a clamped working year (`workingYearOutsideIncome[t]` present: the plan's U10, A4) is walked, never priced: its floor
 *    is prepared exactly as the loop prepares it, and with healthcare on the year's history entry is the loop's own sum,
 *    the override, the floored gross-up's MAGI (the taxable benefit on a provisional income that holds the pay) and the
 *    clamped ongoing income; its entry is a `working` marker.
 * A year after the run-out itemizes nothing and gives nothing: it takes the standard deduction, whatever the run entered.
 * It throws wherever the loop would throw on the same year: a marketplace year on a bridge year (the loop's wage-blind
 * arm), and a lagged Medicare read landing on a bridge year with no finite override (inside {@link medicareChargeForYear}).
 * Pure: it writes nothing but the entries it returns.
 */
function priceRunOutTail(inputs: RunOutTailInputs): RunOutTailEntry[] {
  const { depletionYear, capture, horizon, household, householdYears, medicareOnsetSimYear, priceShift, taxRateFactor, acaTableFor } = inputs
  // ≥ 0 by each branch's test (the outflow exceeded what the year had); a non-finite one is a defect upstream.
  const shortfall = capture.outflow - capture.available
  if (!(Number.isFinite(shortfall) && shortfall >= 0)) {
    throw new Error(`[taxOverlay] the run-out year's shortfall is not a finite figure at least 0 (${shortfall}) — a defect (the depletion test found the outflow over what the year had)`)
  }
  const entries: RunOutTailEntry[] = [{ t: depletionYear, kind: 'run-out', shortfall, ...(capture.incomeLeft > 0 ? { incomeLeft: capture.incomeLeft } : {}) }]
  const history = [...inputs.irmaaMagiHistory]
  let lossBalance = inputs.capitalLoss?.balance ?? 0
  let lossLiving = inputs.capitalLoss?.living ?? 0
  for (let t = depletionYear + 1; t < horizon; t++) {
    const regime = overlayYearContext(household, householdYears, t, priceShift, medicareOnsetSimYear)
    // The loop's own roll of a carried-over loss, with no gain left to use it on.
    lossBalance = lossAfterDeaths(lossBalance, lossLiving, regime.livingCount)
    lossLiving = regime.livingCount
    const capitalLoss: CapitalLossYear | undefined =
      lossBalance > 0 ? { balance: lossBalance, limit: capitalLossLimitReal(regime.calendarYear, regime.priceShift), otherGains: 0 } : undefined
    const lossStep = framePriceStep(household.startCalendarYear, regime.calendarYear, priceShift)
    const ctx: GrossUpContext = {
      drawPool: EMPTY_BUCKETS,
      policy: inputs.policy,
      ...(inputs.customOrder !== undefined ? { customOrder: inputs.customOrder } : {}),
      rmd: 0,
      conversion: 0,
      taxableBasis: 0,
      filing: regime.filing,
      count65: regime.count65,
      calendarYear: regime.calendarYear,
      priceShift: regime.priceShift,
      ssBenefit: inputs.ssBenefits[t] ?? 0,
      bracketFillCeiling: Number.POSITIVE_INFINITY,
      ongoingTaxable: inputs.ongoingTaxableGrossUp[t] ?? 0,
      ongoingInvestment: inputs.ongoingInvestmentGrossUp[t] ?? 0,
      ...(household.retirementState !== undefined ? { retirementState: household.retirementState } : {}),
      minLivingAge: regime.minLivingAge,
      ...(taxRateFactor !== undefined ? { taxRateFactor } : {}),
      ...(capitalLoss !== undefined ? { capitalLoss } : {}),
    }
    // A clamped working year (U10, A4): walked, never priced. The floor is the loop's (every argument as the loop passes
    // it), and the history entry is the loop's sum on the floored gross-up's components: the taxable benefit on a
    // provisional income that holds the pay (an entry without it bills too low two years on, the rosy direction).
    const outside = inputs.workingYearOutsideIncome[t]
    if (outside !== undefined) {
      const floor = prepareWorkingYearFloor(outside, {
        ssBenefit: inputs.ssBenefits[t] ?? 0,
        filing: regime.filing,
        count65: regime.count65,
        calendarYear: regime.calendarYear,
        priceShift: regime.priceShift,
        ...(regime.pricedState !== undefined ? { pricedState: regime.pricedState } : {}),
        minLivingAge: regime.minLivingAge,
        ...(capitalLoss !== undefined ? { lossOffset: splitCapitalLoss(capitalLoss.balance, capitalLoss.limit, 0).other } : {}),
        ...(taxRateFactor !== undefined ? { taxRateFactor } : {}),
      })
      // The pay is taxable income, so a working year uses the whole limit.
      if (capitalLoss !== undefined) lossBalance = (lossBalance - splitCapitalLoss(capitalLoss.balance, capitalLoss.limit, 0).other) / lossStep
      if (acaTableFor !== undefined) {
        const walked = solveGrossWithdrawal(0, { ...ctx, workingYear: { outside, floor } })
        history[t] = recordedIrmaaIncome(inputs.irmaaMagiOverride[t], walked.components, inputs.ongoingTaxableIrmaaOnly[t])
      }
      entries.push({ t, kind: 'working' })
      continue
    }
    const solved = solveGrossWithdrawal(0, ctx)
    if (capitalLoss !== undefined) {
      lossBalance = (lossBalance - capitalLossUsedInYear(solved.components, 0, inputs.bridgeYearMask[t] === true, regime)) / lossStep
    }
    let premiums: RunOutRetiredEntry['premiums'] = { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 }
    if (acaTableFor !== undefined) {
      if (inputs.partBPricingByT === undefined) {
        throw new Error('[taxOverlay] the run-out tail has healthcare on with no Part B schedule — a defect (the loop binds it whenever healthcare is on)')
      }
      const charge = medicareChargeForYear({
        household,
        householdYears,
        medicareOnsetSimYear,
        t,
        priceShift,
        year: regime,
        irmaaMagiHistory: history,
        irmaaMagiSeed: inputs.irmaaMagiSeed,
        irmaaMagiOverride: inputs.irmaaMagiOverride,
        bridgeYearMask: inputs.bridgeYearMask,
        partBPricing: inputs.partBPricingByT,
        premiumFactor: inputs.medicarePremiumFactor,
        medicareExtrasMonthly: inputs.medicareExtrasMonthly,
      })
      // The marketplace (U10): the loop's own gate and its own call. With nothing to draw, every probe of the solve reads
      // the same income, so its premium is the year's §36B figure at that income (the full premium under 100% of the
      // line or over the cliff), and its components are the gross-up's at net 0, the ones the history entry reads.
      let acaNet = 0
      const enrolled = inputs.enrolledPremium[t]
      const partYear = household.partYears?.[t]
      if (enrolled !== undefined && Number.isFinite(enrolled) && enrolled > 0 && someoneOnMarketplace(regime, partYear)) {
        if (inputs.bridgeYearMask[t] === true) {
          throw new Error(
            `[taxOverlay] a priced ACA year cannot land on BRIDGE year ${t} — ACA-MAGI is wage-blind ` +
              `(phantom near-max PTC in the subsidy band, the cost-understating direction), so the year is ` +
              `unpriceable (C3 §3b; burned/062) — the run-out tail refuses it as the loop does`,
          )
        }
        acaNet = solveAcaFundedGross(
          charge.cost + charge.extras,
          inputs.slcsp[t] ?? Number.NaN,
          enrolled,
          fplForHousehold(regime.livingCount, regime.calendarYear, regime.priceShift),
          acaTableFor(regime.calendarYear),
          (netTotal) => solveGrossWithdrawal(netTotal, ctx),
          0, // nobody works in a priced tail year (a clamped one is walked above, never priced)
          partYear?.stretches,
        ).netPremium
      }
      premiums = { acaNet, medicare: charge.cost, irmaaSurcharge: charge.surcharge, medicareExtras: charge.extras }
      history[t] = recordedIrmaaIncome(inputs.irmaaMagiOverride[t], solved.components, inputs.ongoingTaxableIrmaaOnly[t])
    }
    entries.push({ t, kind: 'retired', tax: runOutYearTax(solved, ctx), premiums })
  }
  return entries
}

/**
 * A tail year's tax as federal and state (KTD2's entry): the two producers {@link solveGrossWithdrawal} summed, read again
 * on its converged components with the same arguments. With nothing drawn the year's pre-tax distribution, conversion
 * and realized gain are 0, so the gross IS federal + state, bit for bit; a split that disagrees with the solve is a
 * defect and throws.
 */
function runOutYearTax(solved: GrossUpSolution, ctx: GrossUpContext): RunOutRetiredEntry['tax'] {
  const c = solved.components
  const federal = ordinaryPlusCapitalGainsTax(
    c.nonSSordinary + c.ssBenefitTaxable,
    c.realizedGain,
    investmentAfterLoss(c.realizedGain + ctx.ongoingInvestment, c.capitalLoss),
    ctx.filing,
    ctx.count65,
    ctx.calendarYear,
    ctx.priceShift,
    c.itemized,
    ctx.taxRateFactor,
  )
  const state =
    ctx.retirementState !== undefined && isPricedState(ctx.retirementState)
      ? stateIncomeTax({
          state: ctx.retirementState,
          filing: ctx.filing,
          calendarYear: ctx.calendarYear,
          priceShift: ctx.priceShift,
          pretaxDistribution: 0,
          conversion: 0,
          ongoingTaxable: ctx.ongoingTaxable,
          realizedGain: 0,
          ssBenefitTaxable: c.ssBenefitTaxable,
          minLivingAge: ctx.minLivingAge,
          ...(c.capitalLoss !== undefined ? { capitalLossTaken: lossTakenAt(c.capitalLoss) } : {}),
          ...(ctx.taxRateFactor !== undefined ? { rateFactor: ctx.taxRateFactor } : {}),
        })
      : 0
  if (federal + state !== solved.gross) {
    throw new Error(`[taxOverlay] a run-out tail year's federal (${federal}) and state (${state}) tax do not sum to its gross-up (${solved.gross}) — a defect`)
  }
  return { federal, state }
}

/**
 * One recorded year's tax by kind ({@link LedgerTaxParts}): the producers {@link solveGrossWithdrawal} summed, read again
 * on the kept year's converged components and final draw. Called only under the ledger sink (one named path), so the
 * simulation never pays for it.
 *
 * A clamped working year is the whole household's: what savings add (the floor's charge) plus the tax on the outside
 * income (the pay check's lines). With no entered investment income the two are one return's tax exactly. With some, the
 * charge and the pay check may each take a different costliest reading, so their sum can sit above any one return: the
 * lines describe the ordinary reading (the one `bracketIncome` takes) and `unknownKindTax` holds the rest.
 */
function ledgerTaxPartsFor(
  c: MagiComponents,
  ctx: GrossUpContext,
  alloc: BucketWithdrawals,
  inheritedTaxed: number | undefined,
  check: WorkingYearCashLines | undefined,
  qualifiedDividends: number,
  /** What is left of a carried-over loss after the year, in the year's dollars; undefined in a year with none. */
  lossLeft: number | undefined,
): LedgerTaxParts {
  const { taxableYield, homeSale, workingYear, filing, count65, calendarYear, priceShift, taxRateFactor } = ctx
  const outside = workingYear?.outside
  const enteredInvestment = outside?.investmentIncome ?? 0
  const interest = taxableYield?.ordinary ?? 0
  const pretaxTaxed = Math.max(alloc.pretax, ctx.rmd)
  const federal = federalTaxParts(
    c.nonSSordinary + c.ssBenefitTaxable + (outside === undefined ? 0 : outside.ordinaryBase + enteredInvestment),
    c.realizedGain,
    investmentAfterLoss(c.realizedGain + interest + (outside === undefined ? ctx.ongoingInvestment : outside.ordinaryBaseInvestment + enteredInvestment), c.capitalLoss),
    filing,
    count65,
    calendarYear,
    priceShift,
    c.itemized,
    taxRateFactor,
  )
  // The state's channels, as the solve hands them: the DRAWS' own gain, a sale and the yield on their own.
  const channels = {
    pretaxDistribution: pretaxTaxed,
    conversion: ctx.conversion,
    ongoingTaxable: ctx.ongoingTaxable,
    realizedGain: ctx.drawPool.taxable > 0 ? Math.max(0, alloc.taxable * (1 - ctx.taxableBasis / ctx.drawPool.taxable)) : 0,
    ssBenefitTaxable: c.ssBenefitTaxable,
    ...(inheritedTaxed !== undefined ? { inheritedDistribution: inheritedTaxed } : {}),
    ...(homeSale !== undefined ? homeSale.stateChannels : {}),
    ...(taxableYield !== undefined ? { taxableYield: taxableYield.stateBase } : {}),
    ...(c.capitalLoss !== undefined ? { capitalLossTaken: lossTakenAt(c.capitalLoss) } : {}),
    ...(ctx.iraGift !== undefined ? { iraGift: ctx.iraGift } : {}),
  }
  let stateTax = 0
  let unknownKindTax = 0
  if (workingYear !== undefined && check !== undefined) {
    const offset = c.capitalLoss === undefined ? 0 : floorLossOffset(workingYear.floor)
    const usedByGains = c.capitalLoss === undefined ? 0 : offset - c.capitalLoss.other
    const charge = workingYearFederalCharge(workingYear.floor, c.nonSSordinary + offset, c.realizedGain, c.realizedGain + interest + usedByGains, c.taxFreeInterest, c.itemized)
    stateTax = workingYearStateCharge(workingYear.floor, channels) + check.taxOnOutsideIncomeParts.state
    if (enteredInvestment > 0) {
      unknownKindTax = Math.max(0, charge.tax + check.taxOnOutsideIncomeParts.federal - (federal.ordinaryTax + federal.gainsTax + federal.surtax))
    }
  } else if (ctx.retirementState !== undefined && isPricedState(ctx.retirementState)) {
    stateTax = stateIncomeTax({
      state: ctx.retirementState,
      filing,
      calendarYear,
      priceShift,
      minLivingAge: ctx.minLivingAge,
      ...channels,
      ...(ctx.items !== undefined ? { items: ctx.items } : {}),
      ...(taxRateFactor !== undefined ? { rateFactor: taxRateFactor } : {}),
    })
  }
  return {
    ordinaryTax: federal.ordinaryTax,
    gainsTax: federal.gainsTax,
    surtax: federal.surtax,
    stateTax,
    additionalMedicare: check?.payroll.additionalMedicare ?? 0,
    unknownKindTax,
    pretaxTaxed,
    inheritedTaxed: inheritedTaxed ?? 0,
    interest,
    qualifiedDividends,
    taxFreeInterest: c.taxFreeInterest,
    gain: c.realizedGain,
    ...(c.capitalLoss !== undefined && lossLeft !== undefined ? { capitalLoss: { gains: c.capitalLoss.gain, other: c.capitalLoss.other, kept: Math.max(0, lossLeft - (ctx.capitalLoss!.balance - c.capitalLoss.gain - c.capitalLoss.other)), left: lossLeft } } : {}),
    enteredInvestment,
    socialSecurityTaxed: c.ssBenefitTaxable,
    agi: federal.agi,
    deduction: federal.deduction,
    seniorBonus: federal.seniorBonus,
    ...(federal.itemized !== undefined ? { itemized: federal.itemized } : {}),
    ...(federal.nonItemizerGiving !== undefined ? { nonItemizerGiving: federal.nonItemizerGiving } : {}),
    ordinaryTaxable: federal.ordinaryTaxable,
    gainTaxable: federal.gainTaxable,
  }
}

/**
 * HOW THIS ENGINE PRICES THE PART-B PREMIUM ACROSS YEARS — the U14 trend-consumption witness.
 *
 * `'trended'` (the trend sourcing unit, 2026-07-19 — council wf_c673339e-257): the base Part B
 * premium is a PER-YEAR real dollar — `buildPartBPricingSchedule(medicareCostTrend.value, …)`
 * through healthOverlay's ONE binding (`boundPartBPricingSchedule`), built once per run inside
 * {@link runTaxAwareDecumulation} (the bill; the step card reads a later bill's scales through the
 * same binding — `irmaaBillScalesFor`), V.E2's nominal
 * premiums deflated horizon-matched with the ultimate real escalator beyond the table. The IRMAA
 * Part B surcharges scale with the trended base (the statutory cost-share identity); Part D
 * surcharges are trended PER TIER from Table V.E4 through the 2035 edge and HOLD their edge-year
 * real level beyond it, DISCLOSED (never Part B's ratio). Real-flat under-penalized late-year IRMAA cliff-crossing — the exact payoff channel
 * of Roth-conversion candidates (architecture §7.2; the Act-4 reconciliation supersession item 4).
 *
 * The U14 oracle token reads THIS value as the consumption half of its Medicare-trend block:
 * the conversion ranking was withheld until `health.medicareCostTrend` was SOURCED **and** the
 * pricing here actually consumed it (insight 074 — a stamp nothing reads prices nothing). This
 * flip landed in the SAME change that threads the sourced trend into the per-year premium —
 * flipping the label without the pricing change is the lying-mirror shape (insight 081) and the
 * token's planted-witness test (a fake-sourced entry with an unmoved mode must still block)
 * guards the pair in both directions.
 */
export const PART_B_PRICING_MODE: 'real-flat' | 'trended' = 'trended'

/** The four rate keys of a {@link TaxableYieldProfile}'s each profile. */
const TAXABLE_YIELD_RATE_KEYS = ['ordinary', 'qualified', 'capitalGainDistributions', 'taxFree'] as const

/**
 * The yearly yield build's U3 (KTD4): is a yield profile well formed — both `pool` and `built` present, every one of
 * their four rates a finite fraction at least 0? The ONE predicate `validateParams` (the calm indeterminate) and the
 * overlay's own backstop (a throw, for a direct caller) both read, so the two layers can never disagree. Finiteness
 * FIRST (insights 008/010): a NaN sails through every compare. No ceiling: a typed form from an account funded during
 * its tax year can read high, and the plan's non-goals keep it (the drawer's dollar sentence shows it, U5).
 */
export function taxableYieldProfileValid(profile: TaxableYieldProfile): boolean {
  return typeof profile === 'object' && profile !== null && yieldRatesValid(profile.pool) && yieldRatesValid(profile.built)
}

/** One set of yield rates: all four finite and at least 0. */
const yieldRatesValid = (rates: unknown): boolean =>
  typeof rates === 'object' &&
  rates !== null &&
  TAXABLE_YIELD_RATE_KEYS.every((k) => {
    const x = (rates as Record<string, unknown>)[k]
    return typeof x === 'number' && Number.isFinite(x) && x >= 0
  })

/** The mix that shifts: is the yield's path well formed for a run of `horizon` years? `validateParams`' check, made once a
 *  run; the overlay, which runs once a future, only holds the list to the future's own length. Year 0 is today's rates, so its share is 0
 *  (the readers of year 0's yield read `pool` alone). An indexed read, so a hole is refused. */
export function taxableYieldShiftValid(shift: TaxableYieldShift, horizon: number): boolean {
  if (typeof shift !== 'object' || shift === null) return false
  const change: unknown = shift.change
  if (typeof change !== 'object' || change === null) return false
  for (const k of TAXABLE_YIELD_RATE_KEYS) {
    const x = (change as Record<string, unknown>)[k]
    if (typeof x !== 'number' || !Number.isFinite(x)) return false
  }
  const share: unknown = shift.share
  if (!Array.isArray(share) || share.length !== horizon || share[0] !== 0) return false
  for (let t = 0; t < share.length; t++) {
    const s: unknown = share[t]
    if (typeof s !== 'number' || !Number.isFinite(s) || s < 0 || s > 1) return false
  }
  return true
}

/** The mix that shifts: the rates the taxable money pays in a year standing `share` of the way to the target mix: each
 *  running rate plus that share of the change, never under 0 (a typed rate can sit under the estimate it is moved by). The
 *  running rates themselves at 0. */
export function shiftedYieldRates(running: TaxableYieldRates, change: TaxableYieldRates, share: number): TaxableYieldRates {
  if (share === 0) return running
  const at = (k: (typeof TAXABLE_YIELD_RATE_KEYS)[number]) => Math.max(0, running[k] + change[k] * share)
  return { ordinary: at('ordinary'), qualified: at('qualified'), capitalGainDistributions: at('capitalGainDistributions'), taxFree: at('taxFree') }
}

/**
 * The yearly yield build's U4 (KTD6 step 1): one funded year's yield — the year's OPENING taxable balance (the year's top,
 * before the required withdrawal, the conversion and the draw) times each rate of the running profile. Keyed on the
 * opening balance, never a balance after the draw, so it is a constant inside the gross-up and the fixed point stays
 * one-dimensional (insight 007). `undefined` when that balance is not above $0: a $0 year carries no yield (R4), and every
 * reader keeps its literal expression. Pure: the solver's anchor reads year 0's through it too (KTD8).
 */
export function taxableYieldForYear(openingTaxable: number, rates: TaxableYieldRates): TaxableYieldYear | undefined {
  if (!(openingTaxable > 0)) return undefined
  return {
    ordinary: openingTaxable * rates.ordinary,
    qualified: openingTaxable * rates.qualified,
    capitalGainDistributions: openingTaxable * rates.capitalGainDistributions,
    taxFree: openingTaxable * rates.taxFree,
  }
}

/** Where each part of one year's yield lands (the plan's High-Level Technical Design table; R9 to R11), as the gross-up,
 *  the bracket-fill frame and the pricing witness read it. */
export interface TaxableYieldReads {
  /** Interest and non-qualified dividends: `nonSSordinary`'s own addend — AGI, the ordinary brackets, §86, both MAGIs and
   *  the deduction's MAGI. */
  readonly ordinary: number
  /** Qualified dividends plus capital-gain distributions: the gain beside a sale's slice — the long-term stack (§1(h)(11),
   *  §852(b)(3)), AGI, §86, both MAGIs and the deduction's MAGI; never the ordinary base. */
  readonly longTerm: number
  /** The 3.8% surtax's investment income: every taxable part (Form 8960 lines 1, 2a and 5a). */
  readonly investment: number
  /** Tax-free interest: §86's provisional income (§86(b)(2)) and both health incomes (§36B(d)(2)(B), §1395r(i)(4)) ONLY —
   *  never AGI, the brackets, the surtax (§1411(d)) or the deduction's MAGI. */
  readonly taxFree: number
  /** A priced state's own channel: every taxable part, never the tax-free interest (R11). */
  readonly stateBase: number
  /** What the basis takes at the year's top: the whole yield, the tax-free part included (R3, reinvested). */
  readonly basisCredit: number
}

/** The ONE mapping from a year's yield to the reads each part reaches (KTD6 steps 3 to 5) — exported so the pricing witness
 *  digests it (its planted "yield ignored" arm hands a zero yield through here). */
export function taxableYieldReads(y: TaxableYieldYear): TaxableYieldReads {
  const longTerm = y.qualified + y.capitalGainDistributions
  const taxable = y.ordinary + longTerm
  return { ordinary: y.ordinary, longTerm, investment: taxable, taxFree: y.taxFree, stateBase: taxable, basisCredit: taxable + y.taxFree }
}

/**
 * The yearly yield build's KTD7: the running profile after a funded year's end. With `kept` the taxable money kept from the
 * year (after the draw, grown) and `landed` the run-built money landing in it (required-withdrawal excess and inherited cash
 * beyond the gross, grown; deposits, the left-over credit and one-time money at face value), next year's profile is
 * (kept × running + landed × built) ÷ (kept + landed), rate by rate. Computed ONLY when `landed` is above $0, and never when
 * the running profile's four rates each equal `built`'s exactly (a run with no typed form: the producer hands over the
 * estimate object itself as the pool, so its one profile rides every year and nothing is computed). The rates stay year
 * 0's; only the share on the estimate grows (R8).
 */
export function reweightTaxableYield(
  running: TaxableYieldRates,
  built: TaxableYieldRates,
  kept: number,
  landed: number,
): TaxableYieldRates {
  if (!(landed > 0)) return running
  if (TAXABLE_YIELD_RATE_KEYS.every((k) => running[k] === built[k])) return running
  const keptDollars = Math.max(0, kept)
  const total = keptDollars + landed
  const mix = (k: (typeof TAXABLE_YIELD_RATE_KEYS)[number]): number => (keptDollars * running[k] + landed * built[k]) / total
  return {
    ordinary: mix('ordinary'),
    qualified: mix('qualified'),
    capitalGainDistributions: mix('capitalGainDistributions'),
    taxFree: mix('taxFree'),
  }
}

/**
 * Run a tax-aware decumulation path. Tracks per-bucket balances + the taxable cost basis for the
 * tax computation while advancing the authoritative TOTAL through the shared {@link stepYear}, so
 * the total trajectory matches the spine byte-for-byte under the OFF condition.
 *
 * The return/withdrawal arrays are indexed by ABSOLUTE year and the net-withdrawal length is the
 * horizon (the aligned-length contract `runDecumulation` uses). `taxInputs` carries the per-year SS
 * + conversion streams and the initial taxable basis (see {@link TaxYearInputs}) — read ONLY when
 * tax is ON, so with tax OFF the overlay reduces byte-identically to the spine regardless of them.
 *
 * WITHIN-YEAR ORDER (M5): RMD → conversion → spending draw.
 *   1. RMD (M2): forced, non-convertible, from the prior-year-end pre-tax balance.
 *   2. Conversion (M5): clamped to `[0, priorYearEndPretax − rmd]` (RMD reserved first — the RMD is
 *      non-convertible) and relocated pre-tax→roth in the DRAW-TIME buckets BEFORE the spending
 *      allocation, so the spending draw can never re-claim the converted pre-tax (no double-spend).
 *      The clamp uses the prior-year-end pre-tax (gross-independent) so the conversion is a CONSTANT
 *      inside the fixed point — it never couples the iteration into 2-D.
 *   3. Spending draw (M3/M4): the gross-up fixed point over the conversion-reduced pool.
 * Both the RMD relocation and the conversion are intra-portfolio, so the only money that LEAVES is
 * the grossed-up spending+tax `drawn` (via stepYear); the bucket sum always reconciles to the total.
 * With an inherited IRA ledger riding (the Act 5 plan's U12), its paced withdrawal and its last-source
 * draw fund the year first, its excess moves to taxable inside the total, and a balance left to
 * someone else at the heir's death leaves as its own outflow: the buckets PLUS the ledgers reconcile
 * to the total, never the buckets alone.
 *
 * (When M6 wires the overlay into `simulate.ts`, the spine supplies `netWithdrawals` — spending net
 * of SS — alongside these inputs as independent per-year streams.)
 */
export function runTaxAwareDecumulation(
  initialBuckets: AccountBuckets,
  realStockReturns: readonly number[],
  realBondReturns: readonly number[],
  netWithdrawals: readonly number[],
  stockWeight: number,
  policy: DrawdownPolicy,
  config: TaxOverlayConfig,
  taxInputs: TaxYearInputs = {},
  /** P3·U10 — the user's own bucket order, REQUIRED iff `policy === 'custom'` (validated at
   *  `validateParams`; allocateWithdrawal fail-louds for a direct caller). Trails the optional
   *  `taxInputs` so every existing call site is byte-identical untouched; read by BOTH
   *  allocation sites (the gross-up loop AND the tax-off ledger — the ledger allocates under
   *  every config, so this cannot live in the tax-ON-only `TaxYearInputs`). */
  customOrder?: readonly GeneralBucketKey[],
): TaxAwareResult {
  const {
    ssBenefits = [],
    incomeAboveSpending = [],
    incomeLeftSaved,
    conversions = [],
    initialTaxableBasis,
    householdYears = [],
    bracketFillCeilings = [],
    initialPretaxByPerson,
    retirementHold,
    healthcareEnabled = false,
    enhancedSubsidies = false,
    slcsp = [],
    enrolledPremium = [],
    preMedicareCover,
    irmaaMagiSeed = [],
    medicareOnsetSimYear,
    irmaaMagiOverride = [],
    medicareExtrasMonthly,
    bridgeYearMask = [],
    oopMedical = [],
    hsaOwnerIndex,
    contributions = [],
    ongoingTaxableGrossUp = [],
    ongoingTaxableIrmaaOnly = [],
    ongoingInvestmentGrossUp = [],
    workingYearOutsideIncome = [],
    workingYearCheck = [],
    workingYearLeftOverSavedReal: savedLeftOver,
    taxableYield,
    capitalLossCarryover,
    setWithdrawals,
    itemized,
    _workingYearProbe: probe,
    balancesOut,
    healthOut,
    ledgerOut,
    runOutTailOut,
    spendingRule: ruleLoop,
  } = taxInputs
  // Map gap 9 (KTD2, KTD6): the entered pass's record to write, or the rule's pass to run; each absent without a rule.
  const ruleRecord = ruleLoop?.record
  const rulePass = ruleLoop?.pass

  // Healthcare requires tax (U3 · M3 Slice 4): the ACA PTC keys off ACA-MAGI, which this engine
  // derives ONLY from the tax gross-up's converged components — so pricing ACA with tax OFF is
  // incoherent (there is no gross-up to read MAGI from). validateParams shields `simulate`; this is
  // the overlay's own fail-loud backstop for a direct caller — a silent premium drop is the unsafe,
  // survival-overstating direction, never the calm-but-wrong sin (burned/062).
  if (healthcareEnabled && !config.taxEnabled) {
    throw new Error(
      '[taxOverlay] healthcareEnabled requires taxEnabled — the ACA PTC is MAGI-driven and MAGI comes from the tax solver',
    )
  }
  // The year-by-year sink reads the year's filing status and tax, which exist only with tax on.
  if (ledgerOut && !config.taxEnabled) {
    throw new Error('[taxOverlay] the ledger sink (ledgerOut) requires taxEnabled — its rows read the year’s filing status and tax')
  }
  // The year after a run-out's sink prices each later year's tax, which exists only with tax on (KTD6: the spine and a
  // tax-off run fill their tail by their own convention, never through this sink).
  if (runOutTailOut && !config.taxEnabled) {
    throw new Error('[taxOverlay] the run-out tail sink (runOutTailOut) requires taxEnabled — it prices each year after the run-out’s tax')
  }

  // The state-tax unit's overlay fail-loud backstop (the "BOTH validateParams AND the overlay
  // backstop" discipline). validateParams shields `simulate`; THIS protects a direct P3/P4 caller.
  // An out-of-vocabulary retirementState crossing the boundary must THROW — NOT silently take the
  // unpriced `+ 0` branch: a corrupted `'NC'` that arrived as garbage would silently drop the state
  // tax, UNDERSTATING tax for a household that meant a priced state (the survival-overstating,
  // calm-but-wrong direction; burned/062). A recognised roster code (including an unbuilt one) and
  // `'elsewhere'` pass — they are legitimately unpriced (the byte-identical `+ 0` branch); ABSENT is
  // the disclosed-out default. Only the ON config carries a household (the OFF anchor has none).
  if (config.taxEnabled || config.rmdEnabled) {
    const sc = config.household.retirementState
    if (sc !== undefined && !isRetirementState(sc)) {
      throw new Error(
        `[taxOverlay] household.retirementState "${sc}" is not a known roster state or "elsewhere" — an out-of-vocabulary value would silently take the unpriced +0 branch, understating tax for a household that meant a priced state (burned/062)`,
      )
    }
  }

  // Overlay fail-loud backstop for the health cost streams (the "BOTH validateParams AND the overlay
  // backstop" discipline — mirroring initialPretaxByPerson/initialTaxableBasis below). validateParams
  // shields `simulate`; THIS protects a direct caller (a future P3 control / P4 solver). A PRESENT
  // non-finite / negative entry is a misconfiguration → throw, never let the per-year `> 0` predicate
  // silently route it to the no-ACA branch — an un-priced premium UNDERSTATES cost → overstates
  // survival (the calm-but-wrong sin); and for +Infinity the predicate would otherwise SUPPRESS the
  // ACA solver's own R19 throw. An ABSENT / short entry stays legitimate (no marketplace coverage that
  // year — employer / COBRA / spouse plan), so `.every` (which skips holes) is exactly the right shape.
  if (healthcareEnabled) {
    if (!enrolledPremium.every((x) => Number.isFinite(x) && x >= 0)) {
      throw new Error(
        '[taxOverlay] enrolledPremium entries must be finite and ≥ 0 — a non-finite premium is silently un-priced by the per-year predicate (the cost-understating, survival-overstating direction; burned/062, insight 010)',
      )
    }
    if (!slcsp.every((x) => Number.isFinite(x) && x >= 0)) {
      throw new Error('[taxOverlay] slcsp entries must be finite and ≥ 0 (burned/062)')
    }
    // The extras vector (the ask-for-Medicare-extras unit): finite ≥ 0 per entry — a negative
    // entry inside the funding Σ silently shrinks a sibling's charge (insight 046's netted-away
    // class, the optimistic direction); a NaN would silently un-price a member's extras.
    if (medicareExtrasMonthly !== undefined && !medicareExtrasMonthly.every((x) => Number.isFinite(x) && x >= 0)) {
      throw new Error('[taxOverlay] medicareExtrasMonthly entries must be finite and ≥ 0 (insights 008/010/046; burned/062)')
    }
    // COVERAGE (mirror validateParams' frontline gate — the "fail-loud at BOTH layers" discipline):
    // a PRICED year (finite enrolled > 0) needs a finite §36B benchmark. `.every` above SKIPS holes, so
    // it does NOT catch a missing slcsp[t] in a priced year — without this loop a direct caller (P3/P4)
    // hits the per-year `slcsp[t] ?? NaN` → the solver's mid-path R19 throw instead of this descriptive
    // up-front backstop. (slcsp[t] = 0 stays the EXPLICIT no-subsidy value; ABSENT is the error.) U3-exit pilot.
    for (let t = 0; t < enrolledPremium.length; t++) {
      const e = enrolledPremium[t]
      if (e !== undefined && Number.isFinite(e) && e > 0 && !Number.isFinite(slcsp[t]))
        throw new Error('[taxOverlay] slcsp must cover every enrolled-premium year — a priced year needs a finite §36B benchmark (burned/062)')
    }
    // A year someone's Medicare starts partway through owes a marketplace price for the months before it: an absent one would
    // read as $0 there (validateParams' twin).
    if ((config.taxEnabled || config.rmdEnabled) && config.household.partYears !== undefined) {
      config.household.partYears.forEach((y, t) => {
        if (y !== undefined && t < netWithdrawals.length && !(Number.isFinite(enrolledPremium[t]) && Number.isFinite(slcsp[t])))
          throw new Error(`[taxOverlay] enrolledPremium and slcsp must cover sim year ${t}, the year someone turns 65 (0 where they buy no marketplace cover) (burned/062)`)
      })
    }
  }

  // C3 §3b — the onset / override / mask streams, guarded like their siblings (the "BOTH
  // validateParams AND the overlay backstop" discipline; insights 008/010 finiteness-FIRST).
  // The onset is a SIM-YEAR index: finite INTEGER, any sign (≤ 0 = enrolled pre-sim); a NaN
  // would make `t >= onset` false forever — a silently never-enrolled member (zero Medicare
  // cost, the optimistic direction). The override is a real-dollar MAGI: finite ≥ 0, holes
  // legal (`.every` skips them — coverage is the validateParams arms' job). The mask is
  // booleans (holes legal = not a bridge year).
  if (medicareOnsetSimYear !== undefined && !medicareOnsetSimYear.every((x) => Number.isInteger(x))) {
    throw new Error(
      '[taxOverlay] medicareOnsetSimYear entries must be finite integers (sim-year indices) — a NaN onset silently never-enrolls a member (insight 010)',
    )
  }
  if (!irmaaMagiOverride.every((x) => Number.isFinite(x) && x >= 0)) {
    throw new Error('[taxOverlay] irmaaMagiOverride entries must be finite and ≥ 0 (insights 008/010; burned/062)')
  }
  if (!bridgeYearMask.every((x) => typeof x === 'boolean')) {
    throw new Error('[taxOverlay] bridgeYearMask entries must be booleans (a truthy non-boolean is a mis-built mask)')
  }
  // R40 — the two ongoing-income taxable feeds, guarded like their siblings (the "BOTH validateParams
  // AND the overlay backstop" discipline; insights 008/010 finiteness-FIRST). Both are real-dollar
  // taxable amounts: finite ≥ 0, NO +Infinity sentinel; holes legal (`.every` skips them — a $0 year).
  // A PRESENT NaN/Infinity/negative is a misconfiguration → throw: a NaN in the gross-up feed would
  // poison `nonSSordinary` and never converge (an uncaught throw), and a NaN in the IRMAA-only feed
  // would poison the surcharge tier compare (a relational guard a NaN sails through silently).
  // validateParams shields `simulate`; this protects a direct caller (a future P3 control / P4 solver).
  if (!ongoingTaxableGrossUp.every((x) => Number.isFinite(x) && x >= 0)) {
    throw new Error('[taxOverlay] ongoingTaxableGrossUp entries must be finite and ≥ 0 (insights 008/010; burned/062)')
  }
  if (!ongoingTaxableIrmaaOnly.every((x) => Number.isFinite(x) && x >= 0)) {
    throw new Error('[taxOverlay] ongoingTaxableIrmaaOnly entries must be finite and ≥ 0 (insights 008/010; burned/062)')
  }
  // The surtax build's investment feed (KTD4), guarded like its siblings: finite ≥ 0, holes legal. No check against
  // `ongoingTaxableGrossUp` (validateParams has none either: an excess could only overstate the surtax).
  if (!ongoingInvestmentGrossUp.every((x) => Number.isFinite(x) && x >= 0)) {
    throw new Error('[taxOverlay] ongoingInvestmentGrossUp entries must be finite and ≥ 0 (insights 008/010; burned/062)')
  }
  // The yearly yield build's U3 (KTD4): the yield profile's backstop, the SAME predicate validateParams reads. A NaN
  // rate would poison every year's yield once U4 charges it, and a negative one would net a sibling's income away.
  if (taxableYield !== undefined && !taxableYieldProfileValid(taxableYield)) {
    throw new Error('[taxOverlay] taxableYield rates must be finite and ≥ 0 in both profiles (pool and built) (insights 008/010; burned/062)')
  }
  // A carried-over capital loss: validateParams' arm, mirrored for a direct caller. A $0 is refused (one OFF shape).
  if (capitalLossCarryover !== undefined && !(Number.isFinite(capitalLossCarryover) && capitalLossCarryover > 0 && config.taxEnabled)) {
    throw new Error('[taxOverlay] capitalLossCarryover must be finite, above 0 and beside tax on (insight 010)')
  }
  // What the household could itemize: validateParams' own check, for a direct caller, and one entry a year on each list.
  if (itemized !== undefined) {
    if (!config.taxEnabled) throw new Error('[taxOverlay] itemized needs tax on')
    const refused = itemizedRefusal(itemized.entered, {
      firstYear: config.household.startCalendarYear,
      years: netWithdrawals.length,
      people: canonicalPeople(config.household).length,
      pretaxByPerson: initialPretaxByPerson !== undefined,
      taxOn: true,
    })
    if (refused !== null) throw new Error(`[taxOverlay] ${refused}`)
    if ([itemized.propertyTax, itemized.homeInterest, itemized.giving, itemized.care, itemized.nobodyWorks].some((list) => list.length < netWithdrawals.length)) {
      throw new Error('[taxOverlay] each itemized list of a path needs one entry a year (insight 010)')
    }
  }
  if (setWithdrawals !== undefined) {
    if (!config.taxEnabled) throw new Error('[taxOverlay] setWithdrawals need tax on')
    const { household } = config
    const everyone = canonicalPeople(household)
    const refused = setWithdrawalsRefusal(setWithdrawals, {
      years: netWithdrawals.length,
      people: everyone.length,
      pretaxByPerson: initialPretaxByPerson !== undefined,
      taxOn: true,
      ageAt: (i, t) => ageInSimYear(everyone[i]!, household.startCalendarYear, t),
    })
    if (refused !== null) throw new Error(`[taxOverlay] ${refused}`)
  }
  // The working-year tax floor (2026-10-20, R8) — the overlay's own backstop, finiteness FIRST
  // (insights 008/010: a NaN sails through every compare and `?? 0`). A hole is an unclamped year
  // (`.every` skips it, and an explicit `undefined` is the same reading); a PRESENT entry is three
  // finite ≥ 0 dollars (B's investment part included since the surtax build's U2). Then the wiring cross-check: under the construct the bridge mask IS the §7
  // clamp (`∃` a living worker — `simulate`'s mask predicate is `(earned > 0 || accumulating) && t <
  // retire && alive`), so an entry off the mask or a masked year with no entry is a wiring fault —
  // and a silently missing entry is the wage-blind, optimistic year this floor exists to close.
  if (
    !workingYearOutsideIncome.every(
      (e) =>
        e === undefined ||
        ((e.stoppedInvestment === undefined || (Number.isFinite(e.stoppedInvestment) && e.stoppedInvestment >= 0)) &&
          Number.isFinite(e.ordinaryBase) &&
          e.ordinaryBase >= 0 &&
          Number.isFinite(e.investmentIncome) &&
          e.investmentIncome >= 0 &&
          Number.isFinite(e.ordinaryBaseInvestment) &&
          e.ordinaryBaseInvestment >= 0),
    )
  ) {
    throw new Error('[taxOverlay] workingYearOutsideIncome entries must be finite and ≥ 0 in every field (insights 008/010; burned/062)')
  }
  if (config.taxEnabled) {
    const constructMarker = taxInputs.contributions !== undefined
    if (!constructMarker && workingYearOutsideIncome.some((e) => e !== undefined)) {
      throw new Error(
        '[taxOverlay] a workingYearOutsideIncome entry needs the accumulation construct (contributions) — the floor describes a §7-clamped year, and there is no clamp without the construct',
      )
    }
    if (constructMarker && taxInputs.bridgeYearMask !== undefined) {
      for (let t = 0; t < netWithdrawals.length; t++) {
        const masked = bridgeYearMask[t] === true
        const floored = workingYearOutsideIncome[t] !== undefined
        if (masked !== floored) {
          throw new Error(
            `[taxOverlay] sim year ${t} is ${masked ? 'a clamped working year with no' : 'not a clamped working year but carries a'} workingYearOutsideIncome entry — under the construct the bridge mask is the §7 clamp, so this is a wiring fault (a dropped floor prices the year wage-blind, the optimistic direction; R8)`,
          )
        }
      }
    }
  }
  // The pay check's backstop (KTD16 — the floor's R8 arms, mirrored; finiteness FIRST, insights 008/010).
  // A present entry is finite ≥ 0 in every field — a NaN would sail through the `cash < 0` compare and
  // silently zero the shortfall — and a present loan line (gap 4's U12) is finite and above $0: it is written
  // only in a year a loan is charged, so a 0 is a second OFF shape that would put a key on the ledger row.
  // Then the wiring: an entry needs tax on (no tax, no payroll or income tax
  // to charge) and the construct marker (no clamp to describe), and a SUPPLIED stream must carry an entry
  // in exactly the floor's years (the floor's own check ties those to the bridge mask). A floored year with
  // no entry silently drops its shortfall; an entry with no floor has no tax to read.
  if (
    !workingYearCheck.every(
      (e) =>
        e === undefined ||
        (e.wagesByPerson.every((w) => Number.isFinite(w) && w >= 0) &&
          [e.ongoingGross, e.ownDeposits, e.workingYearCost, e.ongoingTaxable, e.investmentIncome].every((x) => Number.isFinite(x) && x >= 0) &&
          (e.stateTaxedPay === undefined || (Number.isFinite(e.stateTaxedPay) && e.stateTaxedPay >= 0)) &&
          (e.workedMonths === undefined || Object.values(e.workedMonths).every((x) => Number.isFinite(x) && x >= 0)) &&
          (e.loanPayments === undefined || (Number.isFinite(e.loanPayments) && e.loanPayments > 0)) &&
          (e.careCost === undefined || (Number.isFinite(e.careCost) && e.careCost > 0)) &&
          (e.purchaseCost === undefined || (Number.isFinite(e.purchaseCost) && e.purchaseCost > 0)) &&
          (e.oneOffPurchases === undefined || (Number.isFinite(e.oneOffPurchases) && e.oneOffPurchases > 0 && e.oneOffPurchases <= (e.purchaseCost ?? 0)))),
    )
  ) {
    throw new Error(
      '[taxOverlay] workingYearCheck entries must be finite and ≥ 0 in every field, and a present loan, care or purchase line above $0 (insights 008/010; burned/062)',
    )
  }
  // Build 2's KTD5: `allAlive` is carried, never re-derived — a present entry carries it as a boolean, so a
  // direct caller can neither omit it (silently dropping every credit) nor pass a truthy stand-in (crediting a
  // survivor year).
  if (
    !workingYearCheck.every(
      (e) =>
        e?.payrollWagesByPerson === undefined ||
        (e.payrollWagesByPerson.length === e.wagesByPerson.length && e.payrollWagesByPerson.every((w, i) => Number.isFinite(w) && w >= 0 && w <= e.wagesByPerson[i]!)),
    )
  ) {
    throw new Error('[taxOverlay] workingYearCheck payrollWagesByPerson must be finite, ≥ 0 and never above that person’s pay')
  }
  if (!workingYearCheck.every((e) => e === undefined || typeof e.allAlive === 'boolean')) {
    throw new Error('[taxOverlay] workingYearCheck entries carry `allAlive` as a boolean (build 2 KTD5: the left-over credit runs only in a year everyone is alive)')
  }
  // Build 2's R11 backstop (validateParams' arm, mirrored): the saved left over is a whole dollar from 1 to the
  // engine cap, it needs a SUPPLIED check stream (only the check composes a year's cash; an empty stream is an
  // offset-0 candidate and credits nothing), and a stream with any entry must carry year 0's, whose printed
  // Left over caps every later year.
  if (savedLeftOver !== undefined) {
    if (!Number.isInteger(savedLeftOver) || savedLeftOver < 1 || savedLeftOver > ENGINE_MAX_DOLLAR) {
      throw new Error(`[taxOverlay] workingYearLeftOverSavedReal must be a whole dollar from 1 to the engine cap (got ${savedLeftOver}) — R11`)
    }
    if (taxInputs.workingYearCheck === undefined) {
      throw new Error('[taxOverlay] workingYearLeftOverSavedReal needs a workingYearCheck stream — only the check composes a year’s cash (R11)')
    }
    if (workingYearCheck.some((e) => e !== undefined) && workingYearCheck[0] === undefined) {
      throw new Error('[taxOverlay] workingYearLeftOverSavedReal: the check stream has entries but none for year 0, whose printed Left over caps every year — a wiring fault (R8)')
    }
  }
  if (taxInputs.workingYearCheck !== undefined) {
    const checkedSomewhere = workingYearCheck.some((e) => e !== undefined)
    if (checkedSomewhere && !config.taxEnabled) {
      throw new Error(
        '[taxOverlay] a workingYearCheck entry needs tax on — the check charges the payroll tax and the tax on the outside income, so a tax-off run cannot run it',
      )
    }
    if (checkedSomewhere && taxInputs.contributions === undefined) {
      throw new Error(
        '[taxOverlay] a workingYearCheck entry needs the accumulation construct (contributions) — the check describes a §7-clamped year, and there is no clamp without the construct',
      )
    }
    for (let t = 0; t < netWithdrawals.length; t++) {
      const floored = workingYearOutsideIncome[t] !== undefined
      const checked = workingYearCheck[t] !== undefined
      if (floored !== checked) {
        throw new Error(
          `[taxOverlay] sim year ${t} ${floored ? 'is a clamped working year with no' : 'is not a clamped working year but carries a'} workingYearCheck entry — the check runs in exactly the floor's years, so this is a wiring fault (a dropped check silently skips the year's shortfall, the rosy direction; KTD16)`,
        )
      }
    }
  }

  // The ACA applicable-% table by COVERAGE year (gap 6's U12): the regime is run-invariant, the table is not — the
  // statutory 400%-FPL cliff regime's table is re-issued each year (keyed by coverage year; a priced year reads its own
  // calendar year's), the ARPA/IRA no-cliff regime's (`enhanced`, flat 8.5% open top band) is fixed. `undefined` when
  // healthcare is off — which doubles as the per-year "price ACA this year?" gate.
  const acaTableFor: ((coverageYear: number) => AcaApplicablePercentageTable) | undefined = healthcareEnabled
    ? (coverageYear) => acaTableForCoverageYear(enhancedSubsidies, coverageYear)
    : undefined
  let totalNetPremiumReal = 0

  // IRMAA (M4): the post-65 Medicare cost is a 2-year-LAGGED feed-forward (research §4c), NOT a fixed
  // point. The schedule + the lookback length are run-invariant; bind them once. The lookback is READ
  // from the constant (never a hard-coded 2). `irmaaMagiHistory[t]` records this engine's IRMAA-MAGI at
  // every healthcare-on year's converged gross — EVEN pre-65 years, whose MAGI feeds a later Medicare
  // year's surcharge (the lagged feed-forward); for t < lookback the lagged year predates the sim, so
  // the surcharge reads `irmaaMagiSeed` instead. acaTableFor !== undefined IS the healthcare gate, so when
  // healthcare is off none of this runs and reduce-to-spine is untouched.
  //
  // THE PART-B TREND (the trend sourcing unit — PART_B_PRICING_MODE 'trended'): the base premium is
  // NO LONGER one run-invariant scalar — `partBPricingByT[t]` carries each sim year's REAL premium +
  // the disaggregated IRMAA surcharge scales, derived from the sourced `medicareCostTrend` table
  // (V.E2 verbatim, horizon-matched deflation, ultimate tail; healthOverlay owns the derivation).
  // The anchor is STILL `partB2026.standardPremiumMonthly` (one home; V.E2[2026] identity pinned).
  // The billed total and the readout split's surcharge come from ONE tier lookup at the SAME per-year
  // entry (`medicareChargeForYear` → `medicareAnnualCharge`) — base = cost − surcharge is exact by construction.
  const irmaaSchedule = irmaa.value
  const irmaaLookback = irmaaSchedule.magiLookbackYears
  // The run's price frame (`priceIndex.ts`' header): its dollars are the plan's own build year's, and the stress's shift
  // (the engine-stresses plan's KTD6), where it carries one, starts after that year (`priceShiftFor`). 0 for a plan built
  // in or before the price path's anchor year without the stress. `validateParams` admits a shift only on a tax-on run,
  // which always carries the household; a run with no household prices nothing by calendar year.
  const priceShift: PriceShift = 'household' in config ? priceShiftFor(taxInputs.inflationShift, config.household.startCalendarYear, taxInputs.inflationRate) : 0
  // Bound ONLY on the healthcare-priced arm: the tax-off / healthcare-off runs never touch the
  // trend (reduce-to-spine byte-identity untouched), and `config.household` only exists on the
  // tax-on config member. Reachability of the `!` at the use site is guaranteed by the
  // `healthcareEnabled requires taxEnabled` throw above (taxOverlay's own M3-Slice-4 gate).
  // The ONE binding (`boundPartBPricingSchedule`) — the step card prices a later bill's crossing
  // through the same one (`irmaaBillScalesFor`), so the readout and this bill never disagree.
  const partBPricingByT =
    healthcareEnabled && config.taxEnabled
      ? boundPartBPricingSchedule(config.household.startCalendarYear, netWithdrawals.length, priceShift, taxInputs.medicarePremiumFactor)
      : undefined
  const irmaaMagiHistory: number[] = []
  let totalMedicareCostReal = 0
  let totalQualifiedHsaSpendReal = 0
  let totalTaxPaidReal = 0

  // Initial taxable basis is REQUIRED when tax is on and the taxable bucket is non-empty — there
  // is no safe default (0 over-taxes every realization; the full value silently no-ops cap-gains),
  // so an absent basis fails loud (burned/062). When the taxable bucket starts empty, basis is 0
  // and only RMD relocations (already-taxed, full-basis dollars) can build it.
  // Finiteness UNCONDITIONALLY when present (mirror of validateParams) — NOT gated on taxable > 0. A NaN
  // basis with an EMPTY starting taxable bucket otherwise slips both gates, sits dormant (year 0's
  // realizedGain short-circuits on taxableValue === 0), then poisons the gross-up once an RMD relocation
  // rebuilds the taxable bucket (`?? 0` below does not coalesce NaN — insight 008/010). (U3-exit pilot.)
  if (initialTaxableBasis !== undefined && !(Number.isFinite(initialTaxableBasis) && initialTaxableBasis >= 0)) {
    throw new Error('[taxOverlay] initialTaxableBasis must be finite and ≥ 0 (a NaN survives `?? 0` — insight 008/010)')
  }
  if (config.taxEnabled && initialBuckets.taxable > 0 && initialTaxableBasis === undefined) {
    throw new Error(
      '[taxOverlay] initialTaxableBasis is required when tax is on and the taxable bucket is ' +
        'non-empty — no in-range default for a figure that moves the answer (burned/062)',
    )
  }

  // The hsa bucket (U3 · M5): finiteness UNCONDITIONALLY when present (the same mirror-of-
  // validateParams footing as the basis guard above) — a NaN hsa poisons the hsa-inclusive
  // total AND the general-depletion compare, both relational guards a NaN sails through
  // (insights 008/010). validateParams shields `simulate`; this is the direct-caller backstop.
  if (initialBuckets.hsa !== undefined && !(Number.isFinite(initialBuckets.hsa) && initialBuckets.hsa >= 0)) {
    throw new Error('[taxOverlay] buckets.hsa must be finite and ≥ 0 (a NaN survives every relational guard — insight 010)')
  }
  // The oopMedical stream (U3 · M5): finite ≥ 0 when present — a NaN/Infinity entry would poison the
  // qualified-spend cap's Math.min (NaN propagates; +Infinity would un-cap it). A real dollar cost has
  // NO +Infinity sentinel (mirror slcsp/enrolledPremium, NOT bracketFillCeilings). `.every` skips holes
  // — an absent/short stream is the legitimate no-OOP default (cap-only; burned/062's absent-⇒-default).
  if (!oopMedical.every((x) => Number.isFinite(x) && x >= 0)) {
    throw new Error('[taxOverlay] oopMedical entries must be finite and ≥ 0 (insights 008/010; burned/062)')
  }
  // bracketFillCeilings (M5 boundary review): the one stream the per-year loop consumes UNCONDITIONALLY
  // (even tax OFF), yet it had a frontline guard only (validateParams) — no overlay backstop. A PRESENT
  // NaN survives `?? +Infinity`, NaN-poisons the allocation, and with tax OFF silently zeroes the ledger
  // (`NaN > 0` is false → the EMPTY else-branch); with a live hsa the general-depletion guard then reads
  // that zeroed ledger as a real shortfall → a FALSE depletion (terminal 0) on a healthy portfolio — a
  // wrong HEADLINE, not just a cosmetic ledger. Same rule as validateParams: finite ≥ 0 OR the explicit
  // +Infinity no-ceiling sentinel; `.every` skips holes (an absent year IS the no-ceiling default).
  if (!bracketFillCeilings.every((c) => (Number.isFinite(c) && c >= 0) || c === Number.POSITIVE_INFINITY)) {
    throw new Error(
      '[taxOverlay] bracketFillCeilings entries must be finite ≥ 0 or +Infinity (the no-ceiling sentinel) — a NaN silently zeroes the ledger and falsifies the headline under a live hsa (insights 008/010)',
    )
  }
  // netWithdrawals (M5 boundary review): the draw stream itself was the ONE caller-supplied input with
  // no overlay backstop. A negative entry is silently MINTED INTO the portfolio (stepYear adds it; the
  // scale then smears the phantom inflow pro-rata into every bucket — the medical-earmarked hsa
  // included); a NaN sails to a NaN terminal with NEVER_DEPLETED (survival overstated, the cardinal
  // direction). simulate can never produce either — `cashTermsForYear` clamps the household net at 0
  // ("never a contribution back"); contributions land as an explicit modeled feature (the accumulation
  // plan's §2/§7 signed inflow term), never as a negative draw. Guard the direct caller loudly.
  if (!netWithdrawals.every((x) => Number.isFinite(x) && x >= 0)) {
    throw new Error(
      '[taxOverlay] netWithdrawals entries must be finite and ≥ 0 — a negative draw would mint money into the portfolio (simulate clamps at 0 in cashTermsForYear; contributions are the accumulation plan’s explicit signed term, never a negative withdrawal)',
    )
  }
  for (let t = 0; t < incomeAboveSpending.length; t++) {
    const above = incomeAboveSpending[t] ?? 0
    if (!(Number.isFinite(above) && above >= 0) || (above > 0 && ((netWithdrawals[t] ?? 0) > 0 || workingYearOutsideIncome[t] !== undefined))) {
      throw new Error(`[taxOverlay] incomeAboveSpending for year ${t} must be finite and at least 0, and above 0 only in a year nobody works that draws nothing for its spending`)
    }
  }
  // Gap 6's U2 (KTD1, KTD6): a conversions entry that is not an amount must be a well-formed line target inside the
  // closed list — validateParams' twin for a direct caller. A line its year's rules lack is well-formed (it runs and
  // converts $0); an amount entry keeps its existing reading (the clamp), so no amount run's behaviour moves.
  if (!conversions.every((e) => typeof e === 'number' || conversionEntryWellFormed(e))) {
    throw new Error('[taxOverlay] conversions entries must be a dollar amount or a { line } target inside the closed list of lines (burned/062)')
  }
  // C2: the contribution inflow stream — the overlay's own fail-loud backstop (the "BOTH
  // validateParams AND the overlay backstop" discipline). Finiteness FIRST on every entry
  // (insights 008/010 — a NaN sails through `?? 0`, every relational compare, AND the
  // hsa-liveness `> 0` below, then poisons the stepYear credit / the ledger / the basis).
  // A NEGATIVE entry would be a disguised withdrawal that bypasses the draw allocation —
  // rejected, never coerced (burned/062). Holes/short entries stay legitimate ($0 years).
  // The assembled SUMS are checked too (the wave-2 numerical adversary's catch): two finite
  // per-slot entries can sum to +Infinity (1.5e308 + 1.5e308), and an Infinity that reaches
  // stepYear rides to a non-finite terminal reported as SURVIVED — per-entry finiteness alone
  // does not bound the credit.
  const finiteNonNegC = (x: number) => Number.isFinite(x) && x >= 0
  for (const c of contributions) {
    if (c === undefined) continue
    const channels = [c.taxableByPerson, c.pretaxByPerson, c.rothByPerson, c.hsaByPerson]
    if (!channels.every((ch) => ch.every(finiteNonNegC))) {
      throw new Error(
        '[taxOverlay] contributions entries must be finite and ≥ 0 in every channel — a NaN poisons the end-of-year credit and a negative is a disguised withdrawal bypassing the draw allocation (insights 008/010; burned/062)',
      )
    }
    const yearTotal = channels.reduce((acc, ch) => acc + ch.reduce((a, b) => a + b, 0), 0)
    if (!Number.isFinite(yearTotal)) {
      throw new Error(
        '[taxOverlay] a year’s ASSEMBLED contribution total is non-finite — finite entries can still overflow their sum, and an Infinity credit would ride to a non-finite terminal reported as survived (the calm-but-wrong-optimistic escape; insights 008/010)',
      )
    }
  }

  // HSA liveness is a RUN-level constant (U3 · M5): the 4th-bucket semantics (the owner requirement,
  // the general-depletion check, the qualified-spend mechanics) exist only when the run can EVER
  // hold HSA dollars. C2 RE-DERIVED the property (the M5 forward landmine, resolved here): the M5
  // premise "the hsa has no inflows, so the initial balance covers every year" breaks once the
  // accumulation construct can land HSA CONTRIBUTIONS mid-run — a run starting at hsa = 0 with a
  // positive hsa inflow would otherwise leave the spend mechanics + the general-depletion guard
  // dark (silent, optimistic). The gate is on the PROPERTY — "can the run ever hold hsa dollars"
  // — not on any one consumer (insight 020): initial balance > 0 OR any year's hsa inflow > 0.
  // A zero-valued/absent contribution stream leaves the M5 derivation verbatim (no inflow can
  // arrive ⇒ monotone non-increasing balance ⇒ initial-balance gating still covers every year),
  // so hsa absent/0 with no inflow stays byte-identical to the 3-bucket overlay by construction.
  const hsaLive =
    (initialBuckets.hsa ?? 0) > 0 ||
    contributions.some((c) => c !== undefined && c.hsaByPerson.some((x) => x > 0))

  // Per-person pre-tax sub-ledger (M6b·B). Active ONLY when the caller supplies the per-person
  // split AND the overlay does work (tax or RMD on) — otherwise null, and the aggregate M6a path
  // runs verbatim (reduce-to-spine + every M1–M6a fixture byte-identical). The split must sum to
  // the aggregate pre-tax (no silent reconciliation; burned/062 fail-loud) and align to the
  // household's canonical people.
  // Narrow the config union to its `household` once (the ON variant carries it; OFF does not).
  const household = config.taxEnabled || config.rmdEnabled ? config.household : undefined
  const people = household ? canonicalPeople(household) : []

  // The HSA owner identity (U3 · M5): the 65+ Medicare-premium spend privilege keys to the OWNER's
  // age (never the spouse's), so with a live hsa under tax the identity MOVES THE ANSWER — REQUIRED,
  // never defaulted to person 0 (an in-range default is exactly burned/062's sin: a spouse-owned HSA
  // would borrow the older owner's age and turn the privilege on early — the optimistic direction).
  // Membership is validated whenever checkable (a household exists); the index aligns to the
  // canonical people (owner = 0, spouse = 1 — the M6b convention). validateParams mirrors both.
  if (hsaOwnerIndex !== undefined && household) {
    if (!Number.isInteger(hsaOwnerIndex) || hsaOwnerIndex < 0 || hsaOwnerIndex >= people.length) {
      throw new Error(
        `[taxOverlay] hsaOwnerIndex must be an integer index into the household's canonical people (got ${hsaOwnerIndex}, people: ${people.length})`,
      )
    }
  }
  // The onset aligns to the CANONICAL people (owner = 0, spouse = 1 — the M6b alignment, the
  // same rule as initialPretaxByPerson): a short array silently never-enrolls the spouse, a
  // long one carries slots no person owns — reject, never re-index (burned/062).
  if (medicareOnsetSimYear !== undefined && household && medicareOnsetSimYear.length !== people.length) {
    throw new Error(
      `[taxOverlay] medicareOnsetSimYear has ${medicareOnsetSimYear.length} entries but the household has ${people.length} people — never silently re-indexed`,
    )
  }
  // The extras vector aligns to the SAME canonical people (the F3 heterogeneous vector — its
  // consumer indexes it by enrolled person): `.every` skips holes, so a SHORT vector passes the
  // finiteness backstop above while silently $0-ing the missing member's extras — the
  // cost-understating, survival-overstating direction. validateParams already gates this at the
  // frontline (R19); this is the onset/pretax siblings' fail-loud second layer for direct
  // callers, folded by the extras ultramode review (2026-07-12) as the one sibling stream
  // missing it. Purely downstream of the existing gate — no insight-076 contract narrowing.
  if (medicareExtrasMonthly !== undefined && household && medicareExtrasMonthly.length !== people.length) {
    throw new Error(
      `[taxOverlay] medicareExtrasMonthly has ${medicareExtrasMonthly.length} entries but the household has ${people.length} people — never silently re-indexed`,
    )
  }
  if (config.taxEnabled && hsaLive && hsaOwnerIndex === undefined) {
    throw new Error(
      '[taxOverlay] hsaOwnerIndex is required when tax is on and the hsa bucket is non-empty — ' +
        'the 65+ Medicare-premium privilege keys to the OWNER’s age, no in-range default (burned/062)',
    )
  }
  const hsaOwnerPerson = hsaOwnerIndex !== undefined ? people[hsaOwnerIndex] : undefined

  let pretaxLedger: number[] | null = null
  if (initialPretaxByPerson !== undefined && household) {
    // Finiteness FIRST (insight 008): a NaN entry survives the sum guard below —
    // `Math.abs(NaN − x) > tol` is `false`, so the throw would NOT fire and the NaN would poison
    // the per-person ledger (tax off → NaN buckets) or run the gross-up to its fail-loud pass-cap throw (tax
    // on). validateParams shields `simulate`, but this is the engine's own fail-loud backstop for a
    // direct caller (a future P3 control / P4 solver computing a split by arithmetic). Reject
    // non-finite / negative entries loudly — never coerce (burned/062).
    if (!initialPretaxByPerson.every((x) => Number.isFinite(x) && x >= 0)) {
      throw new Error('[taxOverlay] initialPretaxByPerson entries must be finite and ≥ 0 (a NaN survives the sum guard — insight 008)')
    }
    if (initialPretaxByPerson.length !== people.length) {
      throw new Error(
        `[taxOverlay] initialPretaxByPerson has ${initialPretaxByPerson.length} entries but the household has ${people.length} people`,
      )
    }
    const sum = initialPretaxByPerson.reduce((a, b) => a + b, 0)
    if (Math.abs(sum - initialBuckets.pretax) > 1e-6 * Math.max(1, Math.abs(initialBuckets.pretax))) {
      throw new Error(
        `[taxOverlay] initialPretaxByPerson must sum to the aggregate pre-tax ${initialBuckets.pretax} (got ${sum}) — no silent reconciliation (burned/062)`,
      )
    }
    pretaxLedger = [...initialPretaxByPerson]
  }
  if (retirementHold !== undefined && (pretaxLedger === null || retirementHold.rothOwners.length !== people.length)) {
    throw new Error('[taxOverlay] retirementHold needs the per-person pre-tax split and one rothOwners entry per person (burned/062)')
  }
  // Whose money the Roth pot holds, by year: the owners named at the start, then each person a conversion moves money for
  // (below), so a conversion the solver or a what-if tries is held as the plan's own is.
  const rothOwnersNow = retirementHold === undefined ? undefined : [...retirementHold.rothOwners]

  // The Act 5 plan's U12: one ledger per inherited IRA (KTD21 to KTD25), each with its schedule and rows from the
  // one producer (`inheritedRmd.ts`, where the calendar-to-row translation happens once). Needs tax on and the
  // household (validateParams twins every throw here, so `simulate` returns the calm indeterminate instead).
  const inheritedInput = taxInputs.inheritedLedgers
  const ledgers: InheritedLedgerRun[] | undefined =
    inheritedInput === undefined ? undefined : buildInheritedLedgers(inheritedInput, config, people, netWithdrawals.length)
  // Gap 5's U2: the one-time money, checked once (validateParams twins every throw, so `simulate` returns the calm
  // indeterminate instead). Absent ⇒ undefined, and no one-time code runs in the loop.
  const oneTimeItems = taxInputs.oneTimeInflows
  if (oneTimeItems !== undefined) checkOneTimeInflows(oneTimeItems, config, people)
  const stockShocks = taxInputs.stockShocks
  const stockWeightByYear = taxInputs.stockWeightByYear
  checkStockWeightByYear(stockWeightByYear, netWithdrawals.length)
  const taxRateFactor = taxInputs.taxRateFactor
  // Gap 5's U9: a run whose list carries a home sale reads each sale's taxed slice in its year (KTD6, KTD7). The path's
  // death years, read once off the household years (the first sim year each canonical person is not living; the
  // horizon for one who lives through it), feed `homeSaleTaxableGain`'s joint-or-single rule. Undefined with no sale
  // (a gift-only run included), and then no sale code runs in the loop.
  const saleItems = carriesHomeSale(oneTimeItems) ? oneTimeItems : undefined
  const saleDeathOffsets =
    saleItems !== undefined && household !== undefined
      ? homeSaleDeathOffsets(people.map((_, i) => firstYearNotLiving(people, householdYears, i, netWithdrawals.length)), household.jointReturnThrough, household.startCalendarYear)
      : undefined

  let buckets = initialBuckets
  let basis = initialTaxableBasis ?? 0
  // The carried-over capital loss still to use, in the year's dollars, and how many people shared it last year. Read by
  // every trial of a year and moved ONCE, on the kept one.
  let lossBalance = capitalLossCarryover ?? 0
  let lossLiving = people.length
  // The part of each person's pre-tax money that sits in IRAs; a survivor's blends with what rolls over to them.
  const iraShares = itemized?.entered.iraGiftShareByPerson === undefined ? undefined : [...itemized.entered.iraGiftShareByPerson]
  // The yearly yield build's U4 (KTD6, KTD7): the running yield profile — year 0's pool, re-weighted toward the estimate
  // only when run-built money lands. Tax on only (KTD6 step 1: the yield is priced nowhere else); absent ⇒ no yield code runs.
  let yieldRates: TaxableYieldRates | undefined = config.taxEnabled ? taxableYield?.pool : undefined
  // The mix that shifts: the running rates stay in today's mix (the re-weighting below never sees a moved rate), and each
  // year reads them moved along the path.
  const yieldShift = taxableYield?.shift
  if (yieldShift !== undefined && yieldShift.share.length < netWithdrawals.length) {
    throw new Error(`[taxOverlay] taxableYield shift holds ${yieldShift.share.length} years; the run has ${netWithdrawals.length}`)
  }
  const total0 = portfolioTotal(initialBuckets, ledgers?.map((l) => l.balance))
  // Construct the initial state with the SAME formula simulate.ts uses (stock = w·P,
  // bond = (1−w)·P) so a collapsed-pool run is byte-identical to the spine's
  // runDecumulation — stepYear only reads the sum, but matching the construction makes
  // the reduction unconditional rather than dependent on a float identity.
  let state: PortfolioState = { stock: stockWeight * total0, bond: (1 - stockWeight) * total0 }
  let depletionYear: DepletionYear = NEVER_DEPLETED
  // The year after a run-out (KTD4): the run-out year's depletion-test figures, copied at the break only when the tail's
  // sink rides, for the tail to read after the loop. Undefined otherwise.
  let runOutCapture: RunOutCapture | undefined
  // Build 2 (R8, KTD4): year 0's printed Left over on THIS path, fixed when year 0's check composes — the cap
  // every later year reads. Computed only when the saved left over is carried; undefined while year 0 is not a
  // checked year, so such a path credits nothing.
  let leftOverYear0: number | undefined
  const horizon = netWithdrawals.length

  for (let t = 0; t < horizon; t++) {
    const rs = realStockReturns[t]
    const rb = realBondReturns[t]
    // The literal read of the year's net (map gap 9's KTD2): the year's net below IS this value unless the run is a
    // spending rule's pass, which forms its own after the year's market drop.
    const netAsGiven = netWithdrawals[t]
    // Aligned-length contract: a missing entry is the end of data, not a 0 year.
    if (rs === undefined || rb === undefined || netAsGiven === undefined) break

    // C2: this year's contribution inflow (auxiliary stream — a missing entry is a $0 year).
    // Each per-person channel collapses once here; every downstream read is a plain local, and
    // with no contributions all five are EXACTLY 0, so every `x + 0` fold below is an IEEE
    // no-op (reduce-to-spine). The up-front backstop has already proven every entry and every
    // assembled sum finite.
    const sumC = (xs: readonly number[] | undefined) =>
      xs === undefined ? 0 : xs.reduce((a, b) => a + b, 0)
    const yearC = contributions[t]
    const cTaxable = sumC(yearC?.taxableByPerson)
    const cPretaxTotal = sumC(yearC?.pretaxByPerson)
    const cRoth = sumC(yearC?.rothByPerson)
    const cHsa = sumC(yearC?.hsaByPerson)
    const contributionTotal = cTaxable + cPretaxTotal + cRoth + cHsa

    // Per-year household regime (M6a): the survivor-aware filing / 65+ count / RMD-owner, from the
    // injected stream when present, else the static household (verbatim M1–M5) — plus the calendar
    // year, the priced state and the living-age floor, all from the one context producer. Resolved only
    // when the overlay is active (tax or RMD on ⇒ the ON config carries `household`); under the
    // EXHAUSTIVE OFF condition it is never consulted (gross = net, rmd = 0).
    const regime =
      config.taxEnabled || config.rmdEnabled
        ? overlayYearContext(config.household, householdYears, t, priceShift, medicareOnsetSimYear)
        : undefined

    // Spousal rollover (M6b·B): a deceased canonical person's pre-tax IRA passes to the surviving
    // spouse, so the survivor's RMD keys off the COMBINED balance + their OWN age. Idempotent (a
    // dead person holds 0 after the first roll). Per-person path only; the aggregate M6a path
    // already routes the single pool to the survivor via resolveYear (rmdOwner = living[0]).
    let alive: boolean[] | null = null
    let perRmd: number[] | null = null
    // Reference-identity integrity (R19): aliveCanonical matches the living set to the canonical
    // people BY REFERENCE. THREE consumers depend on that identity: the per-person pre-tax ledger
    // (rollover + per-person RMD), the M5 hsa OWNER-alive resolution below (`rmdOwner ===
    // hsaOwnerPerson` — the 65+ Medicare-premium privilege re-key), AND the C2 per-person
    // contribution credit (the dead-slot validation just below — live on the AGGREGATE pre-tax
    // path too, not only the ledger path). A caller threading distinct-but-equal objects instead
    // of the household's own would silently mark everyone dead (zero RMD forever) on the ledger
    // path, silently re-key a spouse-owned HSA to living[0]'s age on the hsa path, or read every
    // contribution slot as a dead-slot violation on the credit path. Fail loud for ALL consumers —
    // the production caller (simulate) threads identical references so this never fires; it guards
    // the future P3/P4 DIRECT caller the backstop discipline exists for. (U3-exit pilot caught the
    // ledger half; the M5 boundary review caught the unguarded hsa half; the C2 boundary review
    // caught the credit half gated on its first consumer — insight 020, recurring in the unit
    // that cited it. C3 adds the FOURTH consumer: the Medicare-enrolled count keys each living
    // member's onset by canonical INDEX via reference match, so a stranger ref would silently
    // fall back to the biological predicate — un-delaying a 65+ worker's Medicare, the
    // cost-understating direction. The extras unit adds the FIFTH: the Medicare-extras Σ
    // attributes each premium by canonical INDEX, so a stranger ref would silently drop that
    // member's Part D/Medigap from every bill — the same cost-understating direction.)
    if (
      pretaxLedger ||
      (hsaLive && hsaOwnerPerson !== undefined) ||
      (yearC !== undefined && household !== undefined) ||
      (medicareOnsetSimYear !== undefined && household !== undefined) ||
      (medicareExtrasMonthly !== undefined && household !== undefined) ||
      // U12: an inherited ledger's heir-death exit reads the heir's canonical slot (the SIXTH consumer).
      (ledgers !== undefined && household !== undefined) ||
      // Gap 5's U2: a one-person item's heir rule reads the heir's canonical slot too (the SEVENTH; KTD12).
      (oneTimeItems !== undefined && household !== undefined) ||
      // The year someone turns 65 bills each person's own months by canonical slot (the EIGHTH).
      household?.partYears !== undefined
    ) {
      alive = aliveCanonical(people, householdYears, t)
      const injected = householdYears[t]
      // ANY mismatch — TOTAL (marks everyone dead) or PARTIAL (one good ref + one stranger →
      // wrong rollover target / wrong RMD age / wrong hsa owner) — is rejected. (U3-exit
      // code-review pilot — the prior `!alive.some` check caught only the TOTAL mismatch.)
      if (injected !== undefined && alive.filter((a) => a).length !== injected.living.length) {
        throw new Error(
          '[taxOverlay] householdYears living set has a member that is not one of the household canonical people (the per-person ledger, the hsa owner resolution, AND the contribution credit require the SAME OverlayPerson references as the household)',
        )
      }
    }
    if (pretaxLedger && alive) {
      const survivor = alive.findIndex((a) => a)
      // Under the 59½ hold, the late owner's money is rolled over once the one left is past the line, never before
      // ({@link retirementHeldAt}): rolled at the death, it would be shut with their own.
      const leftInPlace = rothOwnersNow !== undefined && survivor >= 0 && household !== undefined && ageInSimYear(people[survivor]!, household.startCalendarYear, t) < PENALTY_FREE_AGE
      for (let i = 0; i < pretaxLedger.length; i++) {
        if (!alive[i] && pretaxLedger[i]! > 0 && survivor >= 0 && !leftInPlace) {
          if (iraShares !== undefined) {
            const kept = pretaxLedger[survivor]!
            const rolled = pretaxLedger[i]!
            iraShares[survivor] = (iraShares[survivor]! * kept + iraShares[i]! * rolled) / (kept + rolled)
          }
          pretaxLedger[survivor]! += pretaxLedger[i]!
          pretaxLedger[i] = 0
        }
      }
    }
    // C2 §7: a nonzero contribution credited to a DEAD person's slot — on ANY of the four
    // channels — is incoherent input: the caller assembles the per-year amounts death-truncated
    // PER-PATH (the B×C consequence), so a violation means a phantom dead-spouse contribution is
    // about to overstate the nest egg (the calm-but-wrong-OPTIMISTIC direction). Validated on the
    // PROPERTY — a per-person credit meeting a death signal — NOT on the ledger consumer (insight
    // 020, caught twice by the C2 boundary review: round 1 found the guard nested inside the
    // ledger path; round 2 found it covering only the pretax channel while taxable/roth/hsa were
    // unattributable aggregates — fixed by making EVERY channel per-person, which is also what
    // lets this guard be precise instead of rejecting a legitimate surviving worker's credit).
    // With no householdYears stream aliveCanonical reads all-alive and the guard is inert
    // (throw-or-nothing — it never changes a value, so presence-keyed byte-identity holds). The
    // alignment guard is the overlay mirror of validateParams' length check (two-layer rule):
    // a channel longer than the canonical people carries slots no death signal can vet.
    if (yearC !== undefined && alive !== null && household !== undefined) {
      const channels: ReadonlyArray<readonly number[]> = [
        yearC.taxableByPerson,
        yearC.pretaxByPerson,
        yearC.rothByPerson,
        yearC.hsaByPerson,
      ]
      for (const ch of channels) {
        if (ch.length > people.length) {
          throw new Error(
            `[taxOverlay] a contributions channel has ${ch.length} slots but the household has ${people.length} canonical people — excess slots cannot be death-vetted (burned/062)`,
          )
        }
        for (let i = 0; i < alive.length; i++) {
          if ((ch[i] ?? 0) > 0 && !alive[i]) {
            throw new Error(
              '[taxOverlay] a contribution credited to a DEAD person’s slot — the caller owns per-path death truncation (C2 §7); a phantom dead-spouse contribution overstates the nest egg',
            )
          }
        }
      }
    }

    // Prior-year-end pre-tax balance: at the top of the iteration `buckets` holds last year's
    // post-growth state (at t = 0, the initial balance) — exactly the RMD's basis. The per-person
    // path sums each living spouse's own-age forced distribution (M6b·B); the aggregate path keys
    // the single pool off the resolved holder (M6a). Both feed the gross-up as one total `rmd`.
    // The year-by-year sink's opening (U3): taken here, after any first-death rollover above and
    // before the year moves a dollar. Observation only (`undefined` unless the sink rides).
    const ledgerStart: LedgerBalances | undefined = ledgerOut
      ? { taxable: buckets.taxable, pretax: buckets.pretax, roth: buckets.roth, hsa: buckets.hsa ?? 0 }
      : undefined
    const ledgerPretaxStart = ledgerOut && pretaxLedger ? [...pretaxLedger] : undefined
    let ledgerScale = 0
    let ledgerRmdToTaxable = 0
    let ledgerAcaIncome: number | undefined
    let ledgerIrmaaIncome: number | undefined
    let ledgerBracketIncome: number | undefined
    let ledgerWorkingYear: LedgerWorkingYear | undefined
    let ledgerCheckLines: WorkingYearCashLines | undefined
    let rmd: number
    if (pretaxLedger && alive && household) {
      perRmd = perPersonRmd(pretaxLedger, people, alive, household.startCalendarYear, config.rmdEnabled, t)
      rmd = perRmd.reduce((a, b) => a + b, 0)
    } else {
      rmd = regime ? rmdForYear(buckets.pretax, config, regime, t) : 0
    }
    // The engine-stresses plan's KTD3, part 1: a shock year opens with its stocks fallen, HERE: after the reads of the prior
    // year-end (the required withdrawals above; each inherited ledger's minimum, which `inheritedYearTerms` figures on its
    // December 31 balance however far the account fell since) and before anything that reads this year's balances (the
    // yield's opening balance, the conversion, the draw). The state is authoritative; every balance inside its total falls
    // by the state's own ratio (each holds the one shared mix): the buckets and each person's pre-tax ledger here, each
    // inherited ledger through `dropRatio` (its year's terms keep the minimum on the December balance and move everything
    // else). The taxable basis doesn't move. A path with nothing left has nothing to drop. Absent ⇒ none of this runs.
    let dropRatio: number | undefined
    let totalBeforeDrop = 0
    if (stockShocks !== undefined) {
      const drop = stockDropAt(stockShocks, t)
      const before = drop !== undefined ? totalValue(state) : 0
      if (drop !== undefined && before > 0) {
        state = droppedState(state, drop)
        const ratio = totalValue(state) / before
        buckets = {
          taxable: buckets.taxable * ratio,
          pretax: buckets.pretax * ratio,
          roth: buckets.roth * ratio,
          ...(buckets.hsa !== undefined ? { hsa: buckets.hsa * ratio } : {}),
        }
        if (pretaxLedger) for (let i = 0; i < pretaxLedger.length; i++) pretaxLedger[i] = pretaxLedger[i]! * ratio
        dropRatio = ratio
        totalBeforeDrop = before
      }
    }
    // U12: each inherited ledger's year, at the year's top beside `rmd`, from its own balance at the top (its
    // prior December 31 balance). Keyed on the ledgers' presence, never on `rmdEnabled` (a minimum the law forces
    // is not a switch). Absent ⇒ undefined, and every term below takes its literal pre-U12 expression.
    const inheritedThisYear =
      ledgers !== undefined && alive !== null && household !== undefined
        ? inheritedYearTerms(ledgers, alive, household.startCalendarYear + t, t, dropRatio)
        : undefined
    // Map gap 9 (KTD2): the year's net. Formed HERE, after the market drop and the inherited ledgers' year (each figured
    // on what the account holds once the drop lands) and before its first reader (the HSA's funding need below); the
    // other two readers (the funding net, the tax-off gross) read it too. Without the rule's pass it IS the literal
    // read. The rule's opening savings are KTD9's figure: the total at the year's top (each inherited ledger at its
    // top) less a balance leaving the run this year, in the order a ledger row's reader adds them.
    // Beside them, the same savings before this year's drop: every balance in them fell by the one ratio (all of it, where the
    // drop took everything).
    const ruleOpening = rulePass === undefined ? 0 : openingSavings(portfolioTotal(buckets, inheritedThisYear?.top), inheritedThisYear?.exit)
    const net = rulePass === undefined ? netAsGiven : rulePassNet(rulePass, t, ruleOpening, netAsGiven, dropRatio === undefined ? ruleOpening : dropRatio > 0 ? ruleOpening / dropRatio : totalBeforeDrop)
    // The year's income above its spending: on the rule's pass from the spending the rule recorded, so a dollar the record
    // says was spent never pays a bill too.
    const incomeAbove = !config.taxEnabled ? 0 : rulePass === undefined ? (incomeAboveSpending[t] ?? 0) : ruleIncomeAboveSpending(rulePass, t, incomeAboveSpending[t] ?? 0)
    // The entered pass records the year's inherited exit, the figure its own opening savings leave out (KTD9), so the
    // rule's steady path loses the same plan event (0 in a year nothing leaves, and in a run with no inherited ledger).
    if (ruleRecord !== undefined) ruleRecord.exits[t] = inheritedThisYear === undefined ? 0 : inheritedThisYear.exit
    // Gap 5's U2 (KTD1, KTD12): the year's one-time money, each item by its calendar year, on a path still living in
    // it (the loop ends at the last death). Composed here, folded at year end (KTD3's one local below); nothing in
    // the year's tax, draw or MAGI reads it. Absent ⇒ undefined, and every year-end site reads build 2's credit alone.
    const oneTimeThisYear =
      oneTimeItems !== undefined && alive !== null && household !== undefined
        ? oneTimeYearTerms(oneTimeItems, alive, household.startCalendarYear + t)
        : undefined
    // Gap 5's U9 (KTD6, KTD7): the year's home sales, computed ONCE here, before the gross-up — every term is
    // gross-independent (the figures, the year, the path's death years), so it is a constant inside the fixed point and
    // the ACA bisection. Only in a year someone is living (R6; the loop ends at the last death, so a direct caller's
    // empty living set is the one case it guards). Undefined in a year with no sale dated in it, and in every year of a
    // run without one: each reader below then keeps its literal pre-U9 expression.
    const homeSaleThisYear =
      saleItems !== undefined && saleDeathOffsets !== undefined && alive !== null && alive.includes(true) && household !== undefined
        ? homeSaleYear(saleItems, household.startCalendarYear + t, t, saleDeathOffsets)
        : undefined

    // The yearly yield build's U4 (KTD6 steps 1 and 2): the year's yield, figured ONCE here from the OPENING taxable
    // balance (before the required withdrawal's excess, the conversion and the draw move a dollar), and the basis takes
    // the whole of it before the gross-up reads it, so a draw's gain is figured on (basis + yield) over the opening balance.
    // Reinvested: no cash, no second draw, the balance itself unmoved (the year's one total return already holds it).
    // Undefined in a tax-off year, a run with no profile, or a year whose opening balance is $0: every reader below then
    // keeps its literal expression (R4).
    const yearYieldRates = yieldRates !== undefined && yieldShift !== undefined ? shiftedYieldRates(yieldRates, yieldShift.change, yieldShift.share[t]!) : yieldRates
    const yieldThisYear = yearYieldRates !== undefined ? taxableYieldForYear(buckets.taxable, yearYieldRates) : undefined
    const yieldReads = yieldThisYear !== undefined ? taxableYieldReads(yieldThisYear) : undefined
    if (yieldReads !== undefined) basis += yieldReads.basisCredit
    // A carried-over loss's year: the balance (the first year after one of them passes, the other's share of it), the
    // year's limit, and the gains no draw makes. Undefined once the loss is used up, and in every year of a run without one.
    if (lossBalance > 0 && regime) {
      lossBalance = lossAfterDeaths(lossBalance, lossLiving, regime.livingCount)
      lossLiving = regime.livingCount
    }
    const lossThisYear: CapitalLossYear | undefined =
      lossBalance > 0 && regime
        ? {
            balance: lossBalance,
            limit: capitalLossLimitReal(regime.calendarYear, regime.priceShift),
            otherGains: (homeSaleThisYear?.taxedReal ?? 0) + (yieldThisYear?.capitalGainDistributions ?? 0),
          }
        : undefined
    let lossLeftThisYear: number | undefined

    // Roth conversion (M5): clamp to feasibility AFTER reserving the non-convertible RMD, using the
    // prior-year-end pre-tax (gross-independent ⇒ constant inside the fixed point). Apply it to the
    // DRAW-TIME buckets (pre-tax→roth) so the spending allocation runs against the conversion-reduced
    // pre-tax and can never double-spend it. Read only when tax is ON (so a conversion stream with
    // tax OFF is a no-op — the reduce-to-spine anchor stays clean).
    // The clamped amount is the one `settleYear` below settles the year at (gap 6's KTD3). Gap 6's U2 (KTD1): a LINE
    // entry requests no amount here (its clamped amount is 0, never read); the search below sizes the year inside the
    // same clamp, and a missing entry or an amount takes today's expression.
    const entryThisYear: ConversionEntry | undefined = conversions[t]
    const lineThisYear: ConversionLine | undefined =
      entryThisYear !== undefined && isConversionLineTarget(entryThisYear) ? entryThisYear.line : undefined
    const requestedAmount = typeof entryThisYear === 'number' ? entryThisYear : 0
    let clampedConversion = config.taxEnabled ? Math.max(0, Math.min(requestedAmount, buckets.pretax - rmd)) : 0

    // Gross up for tax (M3–M5), then fold in the income-aware HEALTHCARE cost: the post-65 IRMAA
    // Medicare cost (M4 — a known constant, added to the funded net) AND, when a member is pre-65 this
    // year, the OUTER pre-65 ACA premium-funding fixed point (U3 · M3 Slice 4) wrapping the gross-up.
    // When tax is off, grossWithdrawal === net EXACTLY (spine recurrence); when healthcare is off /
    // inert (no Medicare cost, no priced premium) fundingNet === net (`net + 0`) and grossWithdrawal is
    // the tax-only gross — so reduce-to-spine + every M1–M6b + every pre-65 M3 fixture stays
    // byte-identical. When healthcare prices, the cost is funded INSIDE grossWithdrawal (terminalReal
    // drops — the presence companion) and accrues to the parallel accounting surfaces.
    // Captured here, ACCRUED after the depletion check — never inline, so a year the portfolio cannot
    // fund does not over-count a premium/surcharge it failed to pay.
    let acaNetPremiumThisYear = 0
    let medicareCostThisYear = 0
    // The extras unit: kept SEPARATE from medicareCostThisYear for the whole year — the HSA
    // qualified-spend `medicareCost` arg (Pub 969 excludes Medigap) and the readout's
    // base − surcharge split both consume medicareCostThisYear and must NEVER see extras;
    // only the funding need and the Σ accrual add the two together.
    let medicareExtrasThisYear = 0
    let hsaSpendThisYear = 0
    // What the household could itemize this year, and its gifts straight from an IRA; both absent in a run that enters none.
    let itemsThisYear: ItemizedYear | undefined
    let iraGiftThisYear: IraGiftYear | undefined
    /** The year's required withdrawal before a gift met part of it, or a set withdrawal raised what leaves. */
    let requiredInFull: number | undefined
    /** The household's set withdrawals this year: what it spends first, and each person's pre-tax figure with what of it left. */
    let setFirstThisYear: SetFirstDraw | undefined
    /** The year's required withdrawal, after a gift, as it was before a set withdrawal raised it. */
    let rmdBeforeSet: number | undefined
    let setPretaxThisYear: { readonly asked: number; readonly taken: number }[] | undefined
    let itemizedTaxed: ItemizedYear | undefined
    let taxPaidThisYear = 0
    // The pay check (KTD6): a checked year's shortfall (undefined in every unchecked year) and the
    // year's funded need — set in the tax block, read by the probe-only draw observation after the
    // allocation (never by any arithmetic outside the tax block).
    let checkShortfallThisYear: number | undefined
    let fundingNetThisYear = 0
    // Build 2 (KTD3): the year's left-over credit, composed in the tax block beside the shortfall and folded at
    // year end at the four sites below. Stays 0 (and every site keeps today's expression) unless the saved
    // left over is carried and the year credits more than $0.
    let creditThisYear = 0
    // The pay check's own left over this year (0 in a year no check runs): what pay could cover in a held year, below.
    let leftOverThisYear = 0
    // P3·U11 — the healthcare readout's year-locals (observed, never consumed): the IRMAA
    // surcharge slice of medicareCostThisYear, the two converged MAGIs, and the ACA cliff
    // state (-1 = not priced / 0 = priced under / 1 = priced over). Set at the pricing sites
    // below, pushed into the optional healthOut sink at the after-depletion accrual site.
    let irmaaSurchargeThisYear = 0
    let acaMagiThisYear = 0
    let irmaaMagiThisYear = 0
    let ssBenefitThisYear = 0
    let investmentIncomeThisYear = 0
    let agiThisYear = 0
    let taxFreeInterestThisYear = 0
    let acaCliffStateThisYear = -1
    // A premium before Medicare was charged, whether or not the discount's rules reach the year ({@link discountRulesInYear}).
    let coverChargedThisYear = false
    const discountRulesThisYear = discountRulesInYear(enrolledPremium[t], slcsp[t], preMedicareCover)
    let acaCopayHelpThisYear = -1
    // Gap 6's KTD3: the tax-on year's fixed part, set once below and read by every settled trial.
    let beforeSettle: YearBeforeSettle | undefined
    if (config.taxEnabled && regime) {
      // IRMAA (M4): the year's post-65 Medicare cost is a CONSTANT addend to the spending the gross-up
      // funds — keyed off IRMAA-MAGI[t−lookback] (already known), so it is NEVER a fixed point and NEVER
      // a search variable (the step discontinuity, insight 013, cannot reach a root-finder here). Priced
      // when ≥1 member is Medicare-ENROLLED (per-person onset-aware, C3 §3b; the absent-signal default is
      // biological 65 — the post-65 mirror of the ACA pre-65 gate) AND healthcare is on (the `acaTableFor`
      // gate). A member working past 65 (onset > their 65th sim-year) accrues ZERO Medicare cost during
      // the working years — base Part B included, the pricing count gates both — while `count65` stays
      // biological for the deduction stack + the ACA pre65 denominator. The bill, its surcharge slice and
      // the extras vector are {@link medicareChargeForYear}'s (the money picture reads the same function).
      if (acaTableFor !== undefined) {
        const charge = medicareChargeForYear({
          household: config.household,
          householdYears,
          medicareOnsetSimYear,
          t,
          priceShift,
          year: regime,
          irmaaMagiHistory,
          irmaaMagiSeed,
          irmaaMagiOverride,
          bridgeYearMask,
          // Non-null by construction: this block runs under the healthcare gate, and healthcare-on
          // without tax-on threw at entry — exactly the arm the schedule was bound for.
          partBPricing: partBPricingByT!,
          premiumFactor: taxInputs.medicarePremiumFactor,
          medicareExtrasMonthly,
        })
        medicareCostThisYear = charge.cost
        medicareExtrasThisYear = charge.extras
        // P3·U11 — the readout's base-vs-surcharge SPLIT (observed, never consumed): the same tier
        // lookup the bill used, so base = cost − surcharge exactly, by construction.
        irmaaSurchargeThisYear = charge.surcharge
      }
      // What savings owe before the HSA's part and any gift from an IRA: income above the spending pays the premiums first.
      const needBeforeHsa =
        incomeAbove > 0
          ? Math.max(0, medicareCostThisYear + medicareExtrasThisYear - incomeAbove)
          : net + medicareCostThisYear + medicareExtrasThisYear
      // HSA qualified spend (U3 · M5): the MAGI-invisible dollars the hsa bucket pays this year —
      // capped at the qualified set (OOP medical + the owner-65+ Medicare premiums; the ACA premium
      // is structurally NOT in the cap — the trap) and at the year's funding need. Every input is
      // year-known and gross-INDEPENDENT (prior-year-end hsa balance, the exogenous OOP stream, the
      // lagged-constant Medicare cost), so the spend is a CONSTANT inside both the gross-up fixed
      // point and the ACA bisection — never a search variable (insight 013 stays out of the residual).
      // Owner resolution: the entered owner while alive (living refs are exposed as rmdOwner/rmdSpouse,
      // people-order), else the surviving spouse — the spousal rollover transfers OWNERSHIP at death,
      // so the privilege re-keys to the survivor's age IMMEDIATELY (ACA-FPL-style, not IRMAA-lagged).
      if (hsaLive) {
        const ownerAlive =
          hsaOwnerPerson !== undefined && (regime.rmdOwner === hsaOwnerPerson || regime.rmdSpouse === hsaOwnerPerson)
        const effectiveOwner = ownerAlive ? hsaOwnerPerson : regime.rmdOwner
        const ownerIs65Plus =
          effectiveOwner !== undefined &&
          ageInSimYear(effectiveOwner, config.household.startCalendarYear, t) >= AGE_65_THRESHOLD
        hsaSpendThisYear = hsaQualifiedSpend({
          // The opening hsa balance: the conversion moves pre-tax to Roth only, so the draw pool's hsa IS
          // `buckets.hsa` (the same value at every conversion — the spend stays before `settleYear`, KTD3).
          hsaBalance: buckets.hsa ?? 0,
          oopMedical: oopMedical[t] ?? 0,
          // Base + surcharge ONLY — extras (Part D / Medigap / MA) are NOT a Pub 969 qualified
          // premium (Medigap is the named exclusion), so they must never widen the cap.
          medicareCost: medicareCostThisYear,
          ownerIs65Plus,
          // The TRUE funding need (incl. extras) — the clamp's job is "never overdraw beyond
          // the year's need"; the qualified set above still bounds WHAT the HSA may pay.
          fundingNeed: needBeforeHsa,
        })
      }
      // Itemized costs and gifts from an IRA, sized once here: every input is fixed before the year's draws, so both are
      // constants inside the gross-up. A gift pays for giving that is already in the year's spending, so it comes off the
      // need, never past it, and it leaves pre-tax money now: every line below sees the balance, and the required
      // withdrawal, that the gift left.
      if (itemized !== undefined) {
        const { entered } = itemized
        const idle = itemized.nobodyWorks[t]!
        // A spending style's cut takes the giving down with the need it left (never up).
        const giving = rulePass === undefined || !(netAsGiven > 0) ? itemized.giving[t]! : itemized.giving[t]! * Math.min(1, net / netAsGiven)
        if (idle && iraShares !== undefined && pretaxLedger !== null && perRmd !== null && alive !== null) {
          const held = pretaxLedger
          const owed = perRmd
          const living = alive
          const sources = people.map((p, i) =>
            living[i] === true && iraGiftAge(ageInSimYear(p, config.household.startCalendarYear, t)) ? { pretax: held[i]!, required: owed[i]!, iraShare: iraShares[i]! } : undefined,
          )
          iraGiftThisYear = iraGiftsForYear(Math.min(giving, needBeforeHsa - hsaSpendThisYear), sources, iraGiftLimitReal(regime.calendarYear, regime.priceShift))
          if (iraGiftThisYear !== undefined) {
            for (let i = 0; i < held.length; i++) {
              held[i] = Math.max(0, held[i]! - iraGiftThisYear.byPerson[i]!)
              owed[i] = owed[i]! - iraGiftThisYear.requiredMet[i]!
            }
            buckets = { ...buckets, pretax: Math.max(0, buckets.pretax - iraGiftThisYear.total) }
            requiredInFull = rmd
            rmd = owed.reduce((a, b) => a + b, 0)
            clampedConversion = Math.max(0, Math.min(requestedAmount, buckets.pretax - rmd))
          }
        }
        itemsThisYear = {
          propertyTax: itemized.propertyTax[t]!,
          stateTax: 0,
          homeInterest: itemized.homeInterest[t]!,
          giving: iraGiftThisYear === undefined ? giving : giving - iraGiftThisYear.total,
          medical:
            entered.medical === true && idle
              ? Math.max(0, (oopMedical[t] ?? 0) + itemized.care[t]! + medicareCostThisYear + medicareExtrasThisYear - hsaSpendThisYear)
              : 0,
        }
      }
      // Set withdrawals, fixed here before any line, ceiling or solve reads the year's pre-tax money, so each is a constant
      // inside the gross-up. A person's figure ends when they pass. After a gift from an IRA: that money goes to the charity, so
      // it never counts toward a figure he takes for himself, only toward the required withdrawal. The two locals the year
      // reads (`perRmd`, `rmd`) carry the larger figure, so the conversion, every line and the tax see it with no second term.
      if (setWithdrawals !== undefined && pretaxLedger !== null && perRmd !== null && alive !== null) {
        const held = pretaxLedger
        const owed = perRmd
        const living = alive
        const asked = people.map((_, i) => (living[i] === true ? setWithdrawals.pretaxByPerson[i]![t]! : 0))
        const taxable = setWithdrawals.taxable[t]!
        const roth = setWithdrawals.roth[t]!
        if (taxable > 0 || roth > 0 || asked.some((x) => x > 0)) {
          const before = rmd
          rmdBeforeSet = before
          setPretaxThisYear = asked.map((x, i) => ({ asked: x, taken: Math.min(x, held[i]!) }))
          let raised = 0
          for (let i = 0; i < owed.length; i++) {
            const forced = forcedPretax(owed[i]!, asked[i]!, held[i]!)
            raised += forced - owed[i]!
            owed[i] = forced
          }
          if (raised > 0) {
            requiredInFull ??= before
            rmd = owed.reduce((a, b) => a + b, 0)
            clampedConversion = Math.max(0, Math.min(requestedAmount, buckets.pretax - rmd))
          }
          setFirstThisYear = { pretax: raised, taxable, roth, forcedPretax: rmd }
        }
      }
      // AGE GATE (red-team blocker): ACA prices ONLY when ≥1 living member holds a marketplace policy in the year: under 65
      // at its end, or with months before their Medicare starts in it. With everyone living on Medicare all year there is no
      // marketplace household — zero the ACA cost (post-65 is IRMAA's job above), never a phantom subsidy.
      const enrolledThisYear = enrolledPremium[t]
      // The per-year ACA price/skip gate (`acaTableFor !== undefined` IS the healthcareEnabled gate; the
      // up-front backstop already rejected any PRESENT non-finite/negative enrolled/slcsp). A priced year
      // funds fundingNet (spending + Medicare) PLUS the net ACA premium; a non-priced year just grosses
      // up fundingNet for tax. BOTH record this year's IRMAA-MAGI (the lagged feed-forward source for
      // year t+lookback) off the converged FLOORED components — never a raw-gain ledger (the sign-inversion).
      // Decided ONCE here, before the floor is prepared, so a malformed priced year fails on its own
      // guards below before any floor arithmetic can throw first (the A5 review's throw-order finding).
      const acaPricedThisYear =
        acaTableFor !== undefined &&
        enrolledThisYear !== undefined &&
        Number.isFinite(enrolledThisYear) &&
        enrolledThisYear > 0 &&
        someoneOnMarketplace(regime, config.household.partYears?.[t])
      if (acaPricedThisYear) {
        // §6 EMPTY-OVERLAP INVARIANT (C2): a priced ACA year can NEVER carry a contribution. In
        // the v1 model contributions occupy the working years and ACA pricing the retired pre-65
        // window — the same boundary `Y` (R31 + R33), so the overlap is structurally empty; an
        // input carrying both is incoherent (the model does not price the HSA-contribution MAGI
        // deduction, so the year would be priced WRONG, not conservatively). FAIL LOUD — this is
        // the falsifiable structural guard that replaces the vacuous date==date comparison (§6);
        // the "may be slightly earlier" one-directional reading is D2's disclosure copy, not code.
        // A WORKING year may carry both (the separate-stops build's U6): its pay sits in the discount's income after the
        // worker's own pre-tax deposits, so only an HSA deposit's deduction is left out, which overstates the income.
        const payCarried = workingYearOutsideIncome[t] !== undefined
        if (contributionTotal > 0 && !payCarried) {
          throw new Error(
            '[taxOverlay] a priced ACA year cannot carry a contribution inflow — contributions and ACA pricing are temporally disjoint in the v1 model (C2 §6; the HSA-contribution MAGI deduction is unmodeled, so the year would price wrong)',
          )
        }
        // The masked ACA arm (C3 §3b — the wage-blind sibling): a PRICED ACA year on a BRIDGE year
        // computes ACA-MAGI with no wage component (`earnedIncomeReal` is netted away upstream;
        // MagiComponents has no wage term) — wage-blind in BOTH directions, OPTIMISTIC in the
        // subsidy band (wages shrink the net withdrawal → computed MAGI ≈ withdrawals only →
        // phantom near-max PTC → understated cost), so the year is UNPRICEABLE, not boundable —
        // rejection beats disclosure. validateParams' sibling arm shields `simulate`; this is the
        // mask-conditional direct-caller backstop (recorded limitation, §3b).
        // Since the separate-stops build's U6 a year that carries its pay and investment income (the floor's entry) is
        // priced on them, so the refusal stands only where they are missing.
        if (bridgeYearMask[t] === true && !payCarried) {
          throw new Error(
            `[taxOverlay] a priced ACA year cannot land on BRIDGE year ${t} — ACA-MAGI is wage-blind ` +
              `(phantom near-max PTC in the subsidy band, the cost-understating direction), so the year is ` +
              `unpriceable (C3 §3b; burned/062)`,
          )
        }
      }

      // The working-year tax floor (2026-10-20), prepared ONCE per clamped year (the pay check's KTD7):
      // every baseline is year-constant — never a function of the gross — so one preparation per pass is
      // exact, and every gross-up solve this year reads it (each ACA probe too, in a working year that buys
      // marketplace cover), as does the year's pay check below.
      // Presence-keyed on this year's entry: a hole (every unclamped year) prepares nothing, and the
      // gross-up takes its literal pre-floor branch.
      const workingYearOutsideThisYear = workingYearOutsideIncome[t]
      const workingYear =
        workingYearOutsideThisYear === undefined
          ? undefined
          : {
              outside: workingYearOutsideThisYear,
              floor: prepareWorkingYearFloor(workingYearOutsideThisYear, {
                ssBenefit: ssBenefits[t] ?? 0,
                filing: regime.filing,
                count65: regime.count65,
                calendarYear: regime.calendarYear,
                priceShift: regime.priceShift,
                ...(regime.pricedState !== undefined ? { pricedState: regime.pricedState } : {}),
                minLivingAge: regime.minLivingAge,
                ...(lossThisYear !== undefined ? { lossOffset: splitCapitalLoss(lossThisYear.balance, lossThisYear.limit, 0).other } : {}),
                ...(itemsThisYear !== undefined ? { items: itemsThisYear } : {}),
                ...(itemsThisYear !== undefined && workingYearCheck[t] !== undefined ? { check: workingYearCheck[t] } : {}),
                ...(taxRateFactor !== undefined ? { taxRateFactor } : {}),
              }),
            }
      if (workingYear !== undefined) probe?.floorPrepared?.(t, workingYear.floor)

      // The pay check (KTD6/KTD7): a checked year composes its lines from its terms and THE floor just
      // prepared — the object the gross-up's charge reads too — and its shortfall joins what savings
      // funds. The backstop above ties every checked year to a floored one.
      const checkTerms = workingYearCheck[t]
      if (checkTerms !== undefined) {
        if (workingYear === undefined) {
          throw new Error(`[taxOverlay] sim year ${t} carries a workingYearCheck entry but no floor — the backstop admits neither alone (KTD16)`)
        }
        const lines = workingYearCashLines(checkTerms, workingYear.floor)
        probe?.checkComposed?.(t, workingYear.floor, lines)
        checkShortfallThisYear = lines.shortfall
        leftOverThisYear = lines.cash
        if (ledgerOut) {
          ledgerCheckLines = lines
          ledgerWorkingYear = {
            pay: lines.pay,
            socialSecurity: lines.socialSecurity,
            otherIncome: lines.ongoingIncome,
            payrollTax: lines.payroll.total,
            taxOnOutsideIncome: lines.taxOnOutsideIncome,
            ownDeposits: lines.ownDeposits,
            workingYearCost: lines.workingYearCost,
            ...(lines.spentWhileWorking !== undefined ? { spentWhileWorking: lines.spentWhileWorking } : {}),
            // Gap 4's U12: only in a year the check charged a loan, so a loanless run's row keeps its shape.
            ...(lines.loanPayments !== undefined ? { loanPayments: lines.loanPayments } : {}),
            ...(lines.careCost !== undefined ? { careCost: lines.careCost } : {}),
            ...(lines.purchaseCost !== undefined ? { purchaseCost: lines.purchaseCost } : {}),
            leftOver: lines.cash,
            shortfall: lines.shortfall,
          }
        }
        // Build 2 (R8): the saved left over credits the smallest of the year's cash, that cash on the printed
        // grain, year 0's printed Left over on this path and the stored figure — in a year everyone is alive
        // (KTD5), skipped at or below 0 (a short year credits nothing; its shortfall, recorded just above, is
        // drawn through `fundingNet` below). The rule lives in one home, `workingYearCredit` in the grain leaf
        // (`moneyGrain.ts`; the whole-window rebuild's KTD2), which intake's typed-below read calls too, so the
        // two can never compute it differently. Year 0's print is recorded here, on this path. Composed here,
        // folded at year end; nothing in the year's tax, draw or MAGI reads it.
        if (savedLeftOver !== undefined) {
          const printed = workingYearBottomLine(lines.cash)
          // Before that year's one-off purchases, and before what a stop that year leaves and spends: neither says anything about
          // what the years after it leave. Year 0's own credit is still held to its real cash.
          if (t === 0) leftOverYear0 = lines.cashBeforeOneOffs === undefined ? printed : workingYearBottomLine(lines.cashBeforeOneOffs)
          const credit = leftOverYear0 !== undefined ? workingYearCredit(lines.cash, leftOverYear0, savedLeftOver, checkTerms.allAlive) : 0
          if (credit > 0) creditThisYear = credit
          probe?.creditComposed?.(t, creditThisYear)
        }
      }

      // The cash this year must fund = base spending + the (known) Medicare cost + the extras
      // vector − the qualified HSA-paid portion (U3 · M5: the hsa bucket pays its share OUTSIDE
      // the gross-up, so the taxable withdrawal — and through it both MAGIs — genuinely DROPS:
      // the loop-breaking lever). With no Medicare cost, no extras, and no live hsa,
      // fundingNet === net EXACTLY (`net + 0 + 0 − 0`), so the pre-65 / pre-M5 paths are
      // untouched. ≥ 0 by the cap's fundingNeed clamp. A checked year that runs short adds its
      // shortfall on top (the pay check, R5 — the HSA spend above stays sized on the need WITHOUT it:
      // the HSA pays only qualified medical, KTD7); with no shortfall the addend is skipped, so the
      // expression is today's bit for bit.
      const fundingNetBeforeGift = net + medicareCostThisYear + medicareExtrasThisYear - hsaSpendThisYear
      // A gift from an IRA already paid that much of the year's spending.
      const fundingNetBeforeCheck = iraGiftThisYear === undefined ? fundingNetBeforeGift : fundingNetBeforeGift - iraGiftThisYear.total
      const fundingNet =
        checkShortfallThisYear !== undefined && checkShortfallThisYear > 0
          ? fundingNetBeforeCheck + checkShortfallThisYear
          : incomeAbove > 0
            ? fundingNetBeforeCheck - incomeAbove
            : fundingNetBeforeCheck
      fundingNetThisYear = fundingNet

      // Gap 6's KTD3: everything above runs once, before the conversion is settled; `settleYear` below reads
      // only this, so a trial changes nothing the year has already fixed.
      beforeSettle = {
        regime,
        household: config.household,
        fundingNet,
        // The priced year's own coverage-year table (gap 6's U12), read only when the year is priced.
        aca: acaPricedThisYear
          ? { enrolled: enrolledThisYear, table: acaTableFor(regime.calendarYear), outsideIncome: marketplaceOutsideIncome(workingYearOutsideThisYear) }
          : undefined,
        workingYear,
      }
    }

    // Gap 6's KTD3: the SETTLED YEAR — the part of the year that depends on the conversion (the draw pool, the
    // bracket-fill ceiling, the gross-up context and the solve) as one side-effect-free function of it. It reads the
    // year's fixed inputs and `beforeSettle` and writes nothing outside itself (its one call out is the probe-only
    // `yearSettled` observation), so a caller may settle a year at several conversions and keep one. Today the loop
    // calls it once, with the clamped amount; the tail below runs once on its result. Every expression keeps its
    // pre-seam order, so the year's bits are unchanged.
    // The year's COMMITTED, gross-independent income at conversion `c` (`magiLandscape`'s frame): what the bracket-fill
    // rails measure from, and (gap 6's KTD4 step 1) what a line year's search bounds itself by at c = 0. A tax-on year's.
    const committedIncomeAt = (yearRegime: OverlayYearContext, c: number): CommittedYearIncome => {
      // The yearly yield build's U4 (KTD8): the year's yield is committed income too. Its ordinary part rides
      // `committedYieldOrdinary` (apart from `ongoingTaxable`, so the marketplace sum adds it where the solve does), its
      // long-term part `committedGain` (summed with a sale's slice, present whenever the year carries a sale or a yield,
      // even at $0), its tax-free interest `committedTaxFree` (present only above $0). No yield ⇒ every term keeps its
      // literal pre-U4 expression.
      const committedGain =
        yieldReads === undefined
          ? homeSaleThisYear?.taxedReal
          : homeSaleThisYear === undefined
            ? yieldReads.longTerm
            : homeSaleThisYear.taxedReal + yieldReads.longTerm
      // A carried-over loss, split on the committed gains alone: the solve's own split when no draw makes a gain.
      const lossCommitted = lossThisYear === undefined ? undefined : splitCapitalLoss(lossThisYear.balance, lossThisYear.limit, 0 + lossThisYear.otherGains)
      return {
        rmd,
        conversion: c,
        ongoingTaxable: ongoingTaxableGrossUp[t] ?? 0,
        ssBenefit: ssBenefits[t] ?? 0,
        filing: yearRegime.filing,
        count65: yearRegime.count65,
        calendarYear: yearRegime.calendarYear,
        priceShift: yearRegime.priceShift,
        // U12: the inherited ledgers' income the year books and paces is committed (gross-independent), so the fill
        // leaves room for it and never counts it as fill. Their last-source draw is not: it funds only what the
        // general accounts cannot, past the fill. Absent with no ledger (the literal pre-U12 frame).
        ...(inheritedThisYear !== undefined ? { inheritedDistribution: inheritedThisYear.draw.paced + inheritedThisYear.draw.booked } : {}),
        // Gap 5's U9 (KTD8): the year's home-sale slice is committed too — a long-term gain, so it lifts both MAGIs,
        // §86 and the deduction's MAGI, never the ordinary income the bracket edge compares. Absent with no sale (and no yield).
        ...(committedGain !== undefined ? { committedGain: lossCommitted === undefined ? committedGain : Math.max(0, committedGain - lossCommitted.gain) } : {}),
        ...(lossCommitted !== undefined ? { committedLossOffset: lossCommitted.other } : {}),
        ...(yieldReads !== undefined && yieldReads.taxFree > 0 ? { committedTaxFree: yieldReads.taxFree } : {}),
        ...(yieldReads !== undefined ? { committedYieldOrdinary: yieldReads.ordinary } : {}),
        ...(itemsThisYear !== undefined ? { committedItems: itemsThisYear } : {}),
      }
    }

    // One settled trial at conversion `c` with the year's pre-tax DRAW ceiling given (the bracket-fill order's; +Infinity
    // under every other order): the gross-up and, in a year priced on the marketplace, its solve. No probe call: the
    // trial `settleYear` keeps is the one it reports (the rail search below settles several).
    // The 59½ hold (the separate-stops build's U3): the money this year may spend, at conversion `c`. The solve, the year's
    // split and the run-out test below all read it, so they can never disagree on what is open. A conversion still moves
    // held money (it is not a withdrawal), and what it moves stays held in the Roth pot. Nothing held ⇒ the pool itself.
    const heldThisYear =
      rothOwnersNow !== undefined && alive !== null && household
        ? retirementHeldAt(people, alive, rothOwnersNow, household.startCalendarYear, t)
        : undefined
    const holdLedger = pretaxLedger
    const holdRmd = perRmd
    const spendable = (pool: AccountBuckets, c: number): AccountBuckets => {
      if (heldThisYear === undefined || holdLedger === null || holdRmd === null) return pool
      const { drawPretax } = splitPerPersonPretax(holdLedger, holdRmd, c, 0)
      const open = drawPretax.reduce((sum, dp, i) => (heldThisYear.owners[i] === true ? sum : sum + dp), 0)
      const convertsHeld = drawPretax.some((dp, i) => heldThisYear.owners[convertedOwner(i, alive)] === true && dp < holdLedger[i]!)
      return { taxable: pool.taxable, pretax: Math.min(pool.pretax, open), roth: heldThisYear.roth || convertsHeld ? 0 : pool.roth, hsa: pool.hsa }
    }

    // A conversion's own tax is charged to savings (lane G, 2026-12-24). Income above spending pays only the bills the year
    // would have at a conversion of $0; what is left over there does not pay for a conversion: unless the household
    // saves it, the plan counts that income nowhere, so its tax would look free and the ranking would lean toward converting. One part
    // still does: a Medicare surcharge from a conversion is billed two years on, as one of that later year's own bills.
    // What a set withdrawal adds above the required one is the household's choice too, so its tax is charged the same way:
    // the baseline is the year with neither. Settled at most once a year, and only for a year that has such income and either.
    let leftAtNoConversion: number | undefined
    const settleAt = (c: number, drawPool: AccountBuckets, bracketFillCeiling: number, asRequired = false): SettledYear => {
      const before = beforeSettle
      // Tax off: no gross-up (gross = net), and the ceiling keeps its caller-given or +Infinity shape.
      if (before === undefined) return { conversion: c, drawPool, bracketFillCeiling, grossWithdrawal: net, solved: undefined }

      let grossWithdrawal: number
      let incomeLeft: number | undefined
      const chosen = c > 0 || (!asRequired && setFirstThisYear !== undefined && setFirstThisYear.pretax > 0)
      const heldBack = chosen && before.fundingNet < 0 ? (leftAtNoConversion ??= settleAt(0, buckets, bracketFillCeiling, true).incomeLeft ?? 0) : 0
      const fundingNet = before.fundingNet + heldBack
      // The inner tax gross-up as a closure the ACA solver probes at (fundingNet + a candidate premium).
      // The year-constant inputs are bundled into one NAMED context (no positional transposition risk).
      const grossUpCtx: GrossUpContext = {
        drawPool: spendable(drawPool, c),
        policy,
        ...(customOrder !== undefined ? { customOrder } : {}),
        ...(setFirstThisYear !== undefined && !asRequired ? { setFirst: setFirstThisYear } : {}),
        rmd: asRequired ? (rmdBeforeSet ?? rmd) : rmd,
        conversion: c,
        taxableBasis: basis,
        filing: before.regime.filing,
        count65: before.regime.count65,
        calendarYear: before.regime.calendarYear,
        priceShift: before.regime.priceShift,
        ssBenefit: ssBenefits[t] ?? 0,
        bracketFillCeiling,
        // R40 seam 2 (KTD-1): the UNCLAMPED-year ongoing taxable enters `nonSSordinary` ONCE — the
        // clamped working-year taxable rides `ongoingTaxableIrmaaOnly` and lands at the history site
        // below, never here (no phantom gross-up withdrawal, KTD-9). Absent ⇒ `?? 0`, an IEEE no-op.
        ongoingTaxable: ongoingTaxableGrossUp[t] ?? 0,
        // The surtax build's U3 (KTD3): the unclamped year's ongoing investment part (absent ⇒ 0, a $0 year).
        ongoingInvestment: ongoingInvestmentGrossUp[t] ?? 0,
        // The state-tax unit: presence-keyed (the membership check lives in solveGrossWithdrawal —
        // absent ⇒ the field is omitted ⇒ the structural `+ 0` no-op path, reduce-to-spine clean).
        ...(before.household.retirementState !== undefined
          ? { retirementState: before.household.retirementState }
          : {}),
        // The household's LIVING-age floor for the class-based qualified-age gate (PA 59½) — the year
        // context's (household-granularity conservative); consumed ONLY inside the priced-state branch.
        minLivingAge: before.regime.minLivingAge,
        // The engine-stresses plan's KTD5: a stress copy's multiple of every rate, absent on every plan's own run.
        ...(taxRateFactor !== undefined ? { taxRateFactor } : {}),
        ...(before.workingYear !== undefined ? { workingYear: before.workingYear } : {}),
        ...(inheritedThisYear !== undefined ? { inherited: inheritedThisYear.draw } : {}),
        ...(homeSaleThisYear !== undefined ? { homeSale: homeSaleThisYear } : {}),
        // The yearly yield build's U4 (KTD6): the year's yield, year-constant, absent in a year with none.
        ...(yieldReads !== undefined ? { taxableYield: yieldReads } : {}),
        ...(lossThisYear !== undefined ? { capitalLoss: lossThisYear } : {}),
        ...(itemsThisYear !== undefined ? { items: itemsThisYear } : {}),
        ...(iraGiftThisYear !== undefined ? { iraGift: iraGiftThisYear.total } : {}),
      }
      const fundNet = (netTotal: number): GrossUpSolution => solveGrossWithdrawal(netTotal, grossUpCtx)
      let solved: SolvedYear
      if (before.aca !== undefined) {
        // A missing benchmark in a priced year fails LOUD via the solver's own R19 backstop
        // (NaN → throw → the worker's calm-error), never a silent phantom subsidy. burned/062.
        const aca = solveAcaFundedGross(
          fundingNet,
          slcsp[t] ?? Number.NaN,
          before.aca.enrolled,
          fplForHousehold(before.regime.livingCount, before.regime.calendarYear, before.regime.priceShift),
          before.aca.table,
          fundNet,
          before.aca.outsideIncome,
          before.household.partYears?.[t]?.stretches,
        )
        solved = { grossUpCtx, components: aca.components, aca: { netPremium: aca.netPremium, overCliff: aca.overCliff } }
        grossWithdrawal = aca.gross
        incomeLeft = aca.incomeLeft
      } else {
        const sol = fundNet(fundingNet)
        solved = { grossUpCtx, components: sol.components, aca: undefined }
        grossWithdrawal = sol.gross
        incomeLeft = sol.incomeLeft
      }
      if (heldBack > 0) incomeLeft = (incomeLeft ?? 0) + heldBack
      return { conversion: c, drawPool, bracketFillCeiling, grossWithdrawal, solved, ...(incomeLeft !== undefined ? { incomeLeft } : {}) }
    }

    // The bracket-fill order's derived ceiling (M6a · U11), the year's max discretionary pre-tax draw, used by BOTH the
    // gross-up fixed point and the ledger allocation so they agree (an EXPLICIT per-year entry wins: the direct-caller
    // seam, every pre-U11 fixture byte-identical; a caller who WANTS the uncapped shape passes +Infinity). It is the
    // minimum of the ACTIVE rails' fills, each measured from the year's committed, gross-independent income
    // (magiLandscape — U11):
    //   · the next federal bracket edge (always active — the policy's tax half),
    //   · the 400%-FPL ACA cliff (only a year the overlay actually PRICES ACA under a cliff regime — the predicate
    //     mirrors the pricing gate verbatim, insight 027; the cliff is the year's own coverage-year limit, gap 6's U12),
    //   · the next IRMAA step (only when the year's recorded MAGI is actually BILLED, {@link medicareBillsIncomeYear}).
    // THE TAXABLE DRAW AFTER THE FILL (the register's Tier 1 *The bracket-fill order's Medicare rail lands over its own
    // line…*, b9-cloud-24): the rest of the year's need comes from the taxable account, and that draw's realized gain
    // lifts the year's income (both MAGIs; §86 and the deduction's MAGI for the bracket) past the line the committed fill
    // stopped at — a marketplace year lost its whole discount, a Medicare year paid the step. So where the settled year
    // drew taxable money at a gain and lands over a rail, the ceiling is re-solved on settled trials: each rail's line is
    // picked from the settled year at the RMD's fill (the most gain the year can realize: the fill only falls the draw),
    // as each rail picks it from committed income (the next edge, the next step's aim, the limit), and a line even that
    // trial is over gets each rail's committed-over answer (the marketplace limit or a step's aim-to-line band: the RMD,
    // its free fill; a bracket edge or a step line: the next one up, which the pick already is). Then the largest fill
    // whose settled year lands at or under every picked line, by regula falsi between the RMD's trial and the fill to
    // those lines with no gain (an upper bound: the gain only adds income). Each rail's income rises with the fill (a
    // fill dollar adds a dollar, the draw it replaces gave back less than one), so the search is bracketed. Every other
    // year keeps the closed-form ceiling bit for bit.
    const settleOnRails = (c: number, drawPool: AccountBuckets, yearRegime: OverlayYearContext, household: Household): SettledYear => {
      const committed = committedIncomeAt(yearRegime, c)
      const enrolledForRail = enrolledPremium[t]
      const cliff =
        acaTableFor !== undefined &&
        enrolledForRail !== undefined &&
        Number.isFinite(enrolledForRail) &&
        enrolledForRail > 0 &&
        discountRulesThisYear &&
        someoneOnMarketplace(yearRegime, household.partYears?.[t])
          ? cliffMagiFor(acaTableFor(yearRegime.calendarYear), fplForHousehold(yearRegime.livingCount, yearRegime.calendarYear, yearRegime.priceShift))
          : null
      // THIS year's MAGI meets the lines of the bill two years on, in THIS year's price frame.
      const railSchedule = medicareBillsIncomeYear({
        healthcareOn: acaTableFor !== undefined,
        household,
        householdYears,
        medicareOnsetSimYear,
        t,
        lookback: irmaaLookback,
        horizon,
      })
        ? irmaaScheduleAsCompared(irmaaSchedule, committed.calendarYear, committed.priceShift)
        : null
      // The closed form on committed income. The marketplace fill lands where the SOLVE's own sum reads it at or under
      // the limit (`acaCliffFillLanded` over `magiLandscape.acaMagiAtFill`, the solve's producers in the solve's order,
      // with no gain from a later draw: the closed form's own premise).
      // In a working year the pay uses up that much of the limit (0 in a year nobody works, which moves no bit).
      const outsideIncome = beforeSettle?.aca?.outsideIncome ?? 0
      const marketplaceAtFill = (f: number): number => acaMagiAtFill(committed, f) + outsideIncome
      let ceiling = bracketEdgeFillHeadroom(committed)
      if (cliff !== null) ceiling = Math.min(ceiling, acaCliffFillLanded(committed, cliff, marketplaceAtFill))
      if (railSchedule !== null) ceiling = Math.min(ceiling, irmaaStepFillHeadroom(committed, railSchedule))
      const first = settleAt(c, drawPool, ceiling)
      const firstSolved = first.solved
      // No taxable draw at a gain after the fill (the federal gain is then bit for bit the committed one, 0 + x): nothing
      // to re-solve. A ceiling the closed form already pinned at the RMD is re-picked too: the gain can carry even the
      // RMD's fill past the line that pinned it, and then that line no longer binds (a step paid at any fill).
      // With a carried-over loss a draw's gain can use up the part against other income while the net gain stays put, so both
      // figures must be the committed ones.
      if (
        firstSolved === undefined ||
        (!(firstSolved.components.realizedGain > (committed.committedGain ?? 0)) && firstSolved.components.capitalLoss?.other === committed.committedLossOffset)
      ) {
        return first
      }
      const filing = yearRegime.filing
      const bracketIncomeOf = (comp: MagiComponents): number =>
        ordinaryTaxableIncome(comp.nonSSordinary + comp.ssBenefitTaxable, comp.realizedGain, filing, yearRegime.count65, yearRegime.calendarYear, yearRegime.priceShift, comp.itemized)
      /** Each active rail's line: the bracket edge, the Medicare step's aim, the marketplace limit (`null`: not active). */
      interface RailLines {
        readonly edge: number | null
        readonly aim: number | null
        readonly cliff: number | null
      }
      /** Every picked line held: within `slack` of the bracket edge and the aim (the bisection's own ε for a trial the
       *  closed form settled, so a re-sum's float dust never re-solves a year), and under the limit by the marketplace
       *  solve's own flag (insight 012's one producer). */
      const holds = (trial: SettledYear, lines: RailLines, slack: number): boolean => {
        const sv = trial.solved!
        if (lines.edge !== null && bracketIncomeOf(sv.components) > lines.edge + slack) return false
        if (lines.aim !== null && irmaaMagi(sv.components) > lines.aim + slack) return false
        if (lines.cliff !== null && sv.aca !== undefined && sv.aca.overCliff) return false
        return true
      }
      /** The binding rail's income less its line (the search steers on it). */
      const excess = (trial: SettledYear, lines: RailLines): number => {
        const comp = trial.solved!.components
        let e = Number.NEGATIVE_INFINITY
        if (lines.edge !== null) e = Math.max(e, bracketIncomeOf(comp) - lines.edge)
        if (lines.aim !== null) e = Math.max(e, irmaaMagi(comp) - lines.aim)
        if (lines.cliff !== null) e = Math.max(e, marketplaceIncome(comp, outsideIncome) - lines.cliff)
        return e
      }
      const committedEdge = nextBracketEdgeAbove(taxableIncomeAtFill(committed, 0), filing, yearRegime.calendarYear, yearRegime.priceShift)
      const committedLines: RailLines = {
        edge: committedEdge,
        aim: railSchedule === null ? null : medicareStepAimAbove(irmaaMagiAtFill(committed, 0), filing, railSchedule),
        cliff,
      }
      if (holds(first, committedLines, RAIL_HELD_EPSILON)) return first
      // The most gain the year can realize: its fill at the RMD (the closed form's own trial where it pinned there; every
      // rail's fill is at least the RMD, `max(f, rmd)`). Each rail's line is picked from it.
      const atRmd = ceiling <= rmd ? first : settleAt(c, drawPool, rmd)
      const rmdSolved = atRmd.solved!
      if (cliff !== null && rmdSolved.aca !== undefined && rmdSolved.aca.overCliff) return atRmd // the limit is lost at any fill
      let aim: number | null = null
      if (railSchedule !== null) {
        const rmdIrmaa = irmaaMagi(rmdSolved.components)
        aim = medicareStepAimAbove(rmdIrmaa, filing, railSchedule)
        if (aim !== null && rmdIrmaa > aim) return atRmd // between the step's aim and its line at any fill (b9-15's band)
      }
      const lines: RailLines = { edge: nextBracketEdgeAbove(bracketIncomeOf(rmdSolved.components), filing, yearRegime.calendarYear, yearRegime.priceShift), aim, cliff }
      // The fill to those lines with no gain: an upper bound on the fill wanted.
      let hi = lines.edge === null ? Number.POSITIVE_INFINITY : bracketEdgeFillTo(committed, lines.edge)
      if (cliff !== null) hi = Math.min(hi, acaCliffFillLanded(committed, cliff, marketplaceAtFill))
      if (aim !== null) hi = Math.min(hi, irmaaStepFillTo(committed, aim))
      if (hi <= rmd) return atRmd
      const atHi = hi === ceiling ? first : settleAt(c, drawPool, hi)
      if (holds(atHi, lines, RAIL_HELD_EPSILON)) return atHi
      // Regula falsi (the Illinois step) between the RMD's trial (held) and the upper bound (over), keeping the held side.
      // Past its budget, plain halving: an over side whose excess sits flat a few cents over the line (the year draws only
      // what it needs above some fill, so a higher ceiling changes nothing) pins every false-position step a hair inside
      // that side, and the Illinois halving takes about 15 trials to undo it each time (CI's counterexample at `229d93f`,
      // `fillToLine.pbt.test.ts`'s RAIL_SETTLE_CASE: still 36 cents wide after 64). Halving closes any bracket in
      // log2(width / tolerance) trials, whatever the curve; every search that settled inside the first budget runs exactly
      // as before.
      let lo = rmd
      let loTrial = atRmd
      let loExcess = excess(atRmd, lines)
      let hiFill = hi
      let wLo = loExcess
      let wHi = excess(atHi, lines)
      let lastSide = 0
      for (let pass = 0; ; pass++) {
        if (hiFill - lo <= RAIL_FILL_TOLERANCE || loExcess >= -RAIL_FILL_TOLERANCE) return loTrial
        if (pass >= RAIL_SEARCH_MAX_PASSES + RAIL_HALVING_MAX_PASSES) {
          throw new Error(
            `[taxOverlay] the bracket-fill rail search did not settle in ${RAIL_SEARCH_MAX_PASSES + RAIL_HALVING_MAX_PASSES} trials (year ${yearRegime.calendarYear}, ` +
              `fill ${lo} to ${hiFill}) — refusing an unconverged ceiling (burned/062)`,
          )
        }
        let f = pass < RAIL_SEARCH_MAX_PASSES ? lo + ((hiFill - lo) * -wLo) / (wHi - wLo) : (lo + hiFill) / 2
        if (!(f > lo + RAIL_FILL_TOLERANCE / 2 && f < hiFill - RAIL_FILL_TOLERANCE / 2)) f = (lo + hiFill) / 2
        const trial = settleAt(c, drawPool, f)
        const e = excess(trial, lines)
        if (holds(trial, lines, 0)) {
          lo = f
          loTrial = trial
          loExcess = e
          wLo = e
          if (lastSide === -1) wHi /= 2
          lastSide = -1
        } else {
          hiFill = f
          wHi = e
          if (lastSide === 1) wLo /= 2
          lastSide = 1
        }
      }
    }

    // The year's settled trial at conversion `c`, reported once to the probe. Under the bracket-fill order with no injected
    // ceiling the year's pre-tax draw ceiling is ENGINE-DERIVED ({@link settleOnRails}); every other year settles once at
    // its given ceiling (+Infinity when none), exactly as before.
    const settleYear = (c: number): SettledYear => {
      const drawPool: AccountBuckets =
        c > 0
          ? { taxable: buckets.taxable, pretax: buckets.pretax - c, roth: buckets.roth + c, hsa: buckets.hsa }
          : buckets

      const settled =
        bracketFillCeilings[t] === undefined && policy === 'bracket-fill' && config.taxEnabled && regime
          ? settleOnRails(c, drawPool, regime, config.household)
          : settleAt(c, drawPool, bracketFillCeilings[t] ?? Number.POSITIVE_INFINITY)
      const solved = settled.solved
      const before = beforeSettle
      if (solved !== undefined && before !== undefined) {
        // The probe-only reading of this trial (gap 6's KTD5): every argument is read off the converged components,
        // and none is built unless the hook rides (optional chaining skips the call's arguments).
        probe?.yearSettled?.(t, {
          conversion: c,
          bracketIncome: bracketLineIncome(solved.components, before.workingYear?.outside, before.regime),
          ordinaryTaxableIncome: ordinaryTaxableIncome(
            solved.components.nonSSordinary + solved.components.ssBenefitTaxable,
            solved.components.realizedGain,
            before.regime.filing,
            before.regime.count65,
            before.regime.calendarYear,
            before.regime.priceShift,
            solved.components.itemized,
          ),
          irmaaIncome: recordedIrmaaIncome(irmaaMagiOverride[t], solved.components, ongoingTaxableIrmaaOnly[t]),
          acaIncome: marketplaceIncome(solved.components, before.aca?.outsideIncome ?? 0),
          ...(solved.aca !== undefined && discountRulesThisYear ? { acaOverLimit: solved.aca.overCliff } : {}),
        })
      }
      return settled
    }
    // Gap 6's U2 (KTD4 to KTD6): a LINE year sizes its conversion by the search over `settleYear`; every other year
    // (an amount, no entry, tax off) settles once at its clamped amount, exactly as before.
    let settled: SettledYear
    let lineFillThisYear: LedgerLineFill | undefined
    const lineYear = lineThisYear !== undefined && beforeSettle !== undefined ? { line: lineThisYear, before: beforeSettle } : undefined
    if (lineYear === undefined) {
      settled = settleYear(clampedConversion)
    } else {
      const { line, before } = lineYear
      const yearRegime = before.regime
      // The line's value in the year's OWN frame (R4): its filing, its compared Medicare schedule, its people, and the ACA
      // table only through the PRICED year's own handle (`before.aca`, set only when the enrolled premium is above $0), so
      // the table is read nowhere a year is not priced on the marketplace (`acaProbeInertness.test.ts`'s census).
      const frame: LineFrame = {
        calendarYear: yearRegime.calendarYear,
        priceShift: yearRegime.priceShift,
        filing: yearRegime.filing,
        irmaaSchedule: irmaaScheduleAsCompared(irmaaSchedule, yearRegime.calendarYear, yearRegime.priceShift),
        acaTable: discountRulesThisYear ? before.aca?.table : undefined,
        livingCount: yearRegime.livingCount,
      }
      // KTD6: does the line exist this year? A bracket top always (tax is on); a Medicare line only where the year's
      // income is billed on the path (the bracket-fill rail's own test); the marketplace limit only in a year priced on
      // the marketplace under rules with a limit. A year without its line converts $0 and searches nothing.
      const aim = isBracketTopLine(line)
        ? lineAim(line, frame)
        : isMedicareLine(line)
          ? medicareBillsIncomeYear({
              healthcareOn: acaTableFor !== undefined,
              household: before.household,
              householdYears,
              medicareOnsetSimYear,
              t,
              lookback: irmaaLookback,
              horizon,
            })
            ? lineAim(line, frame)
            : null
          : before.aca !== undefined && discountRulesThisYear
            ? lineAim(line, frame)
            : null
      if (aim === null) {
        settled = settleYear(0)
      } else {
        // KTD5: the line's settled income and its yes/no answer, read off the trial's own converged components.
        const workingYearOutside = before.workingYear?.outside
        const lineTrial = (c: number): LineTrial => {
          const s = settleYear(c)
          const solved = s.solved
          if (solved === undefined) throw new Error('[taxOverlay] a line year settled with no tax solve — a defect (tax is on in every line year)')
          const comp = solved.components
          if (isBracketTopLine(line)) {
            const metric = bracketLineIncome(comp, workingYearOutside, yearRegime)
            return { c, settled: s, yes: metric <= aim, metric }
          }
          if (isMedicareLine(line)) {
            // The IRMAA income the year records for the bill two years on (the history write's own sum).
            const metric = recordedIrmaaIncome(irmaaMagiOverride[t], comp, ongoingTaxableIrmaaOnly[t])
            return { c, settled: s, yes: metric <= aim, metric }
          }
          // The marketplace limit: the ACA solve's own over-the-limit flag decides (insight 012, its one producer); the
          // secant steers on its converged income.
          if (solved.aca === undefined) throw new Error('[taxOverlay] a marketplace-limit trial settled with no marketplace solve — a defect')
          return { c, settled: s, yes: !solved.aca.overCliff, metric: marketplaceIncome(comp, before.aca?.outsideIncome ?? 0) }
        }
        // KTD4 step 1: the room to the chosen line with no conversion committed bounds c above (the settled income is
        // never below the committed one at the same c). The room is a FILL above the RMD (`max(f, rmd)`), so the
        // conversion's room is that less the RMD; one dollar up covers the room's sub-micro-dollar bisection shortfall.
        // Capped at pre-tax less the year's RMD (inherited ledgers are never converted).
        const cMax = Math.max(0, buckets.pretax - rmd)
        const room = lineFillRoom(committedIncomeAt(yearRegime, 0), line, frame)
        // The committed frame leaves the year's state tax out of the itemized costs, so its room to a bracket top can sit under
        // the true one by up to what that tax may add: the whole cap.
        const reach = itemsThisYear === undefined || room === null || !isBracketTopLine(line) ? room : room + saltCapReal(0, yearRegime.calendarYear, yearRegime.priceShift)
        const bound = reach === null ? cMax : Math.min(cMax, Math.floor(Math.max(0, reach - rmd)) + 1)
        const { chosen, trials } = searchLineFill(lineTrial, aim, bound)
        settled = chosen.settled
        lineFillThisYear = { kind: line, target: aim }
        probe?.lineFilled?.(t, { line, aim, conversion: chosen.c, trials, bound })
      }
    }
    const conversion = settled.conversion
    const drawPool = settled.drawPool
    const spendPool = spendable(drawPool, conversion)
    const bracketFillCeiling = settled.bracketFillCeiling
    const grossWithdrawal = settled.grossWithdrawal
    let incomeLeftThisYear = settled.incomeLeft ?? 0

    // The year's tail (gap 6's KTD3), once, on the settled year: the health locals, the IRMAA history write and its
    // probe, and the year's tax. Tax on ⇔ `solved` is present.
    const solved = settled.solved
    const before = beforeSettle
    if (solved !== undefined && before !== undefined) {
      const magiComponentsThisYear = solved.components
      // The kept year moves the carried-over loss on: less what the year used, and in the next year's dollars (it is a figure
      // fixed in dollars, as the basis is). Here, before the run-out exits, so the years after a run-out open on it.
      if (lossThisYear !== undefined) {
        const outside = before.workingYear?.outside
        const used = capitalLossUsedInYear(magiComponentsThisYear, marketplaceOutsideIncome(outside), bridgeYearMask[t] === true && outside === undefined, before.regime)
        lossLeftThisYear = Math.max(0, lossThisYear.balance - used)
        lossBalance = lossLeftThisYear / framePriceStep(before.household.startCalendarYear, before.regime.calendarYear, priceShift)
      }
      if (solved.aca !== undefined) {
        acaNetPremiumThisYear = solved.aca.netPremium
        coverChargedThisYear = true
        // P3·U11 — the readout's cliff state: observed off the solver's OWN disclosure flag
        // (never re-derived from a second compare that could drift from the CEIL-quantized
        // branch — single producer, insight 012).
        // A year the discount can't reach (`discountRulesInYear`) has no limit to be over: it stays −1.
        if (discountRulesThisYear) acaCliffStateThisYear = solved.aca.overCliff ? 1 : 0
      }
      // P3·U11 — the readout's empirical MAGI anchors, read off the SAME converged floored
      // components both calculators contract on (never a raw-gain ledger — the sign-inversion).
      if (healthOut) {
        acaMagiThisYear = marketplaceIncome(magiComponentsThisYear, before.aca?.outsideIncome ?? 0)
        irmaaMagiThisYear = irmaaMagi(magiComponentsThisYear)
        ssBenefitThisYear = magiComponentsThisYear.ssBenefitFull
        // The surtax build's U4 (KTD9): the investment income the year's surtax was charged on — the converged gain
        // the components carry plus the ongoing investment part the context handed the same gross-up (KTD3), plus the
        // yield's ordinary part (the yearly yield build's KTD6 step 7: the sink and the gross-up sum the same parts; the
        // yield's long-term part is already inside the gain).
        investmentIncomeThisYear = investmentAfterLoss(
          yieldReads === undefined
            ? magiComponentsThisYear.realizedGain + solved.grossUpCtx.ongoingInvestment
            : magiComponentsThisYear.realizedGain + solved.grossUpCtx.ongoingInvestment + yieldReads.ordinary,
          magiComponentsThisYear.capitalLoss,
        )
        // The yearly yield build's KTD13: the year's AGI and tax-free interest, read off the same converged components.
        agiThisYear = magiComponentsThisYear.nonSSordinary + magiComponentsThisYear.realizedGain + magiComponentsThisYear.ssBenefitTaxable
        taxFreeInterestThisYear = magiComponentsThisYear.taxFreeInterest
        itemizedTaxed = magiComponentsThisYear.itemized
        // The reach to help with copays and deductibles, in a year priced on the marketplace (the ledger's `acaIncome`
        // gate below), through the one predicate the tray's gate reads, in the year's own frame.
        if (before.aca !== undefined && discountRulesThisYear) {
          acaCopayHelpThisYear = withinCopayHelp(acaMagiThisYear, before.regime.livingCount, before.regime.calendarYear, before.regime.priceShift) ? 1 : 0
        }
      }
      // The year-by-year sink's ACA income: the cliff's own reading, only in a year the ACA is priced.
      if (ledgerOut && before.aca !== undefined && discountRulesThisYear) ledgerAcaIncome = marketplaceIncome(magiComponentsThisYear, before.aca.outsideIncome)
      // Gap 6's U6 (R11): the sink's bracket income, the figure a bracket-top line search compares, read through the
      // search's own producer on the kept year's components with the same outside income and frame (KTD5).
      if (ledgerOut) ledgerBracketIncome = bracketLineIncome(magiComponentsThisYear, before.workingYear?.outside, before.regime)
      // Record this year's IRMAA-MAGI — ONE post-branch write covering BOTH recording sites (C3
      // §3b), only when healthcare is on (acaTableFor !== undefined; a healthcare-off tax-only year
      // keeps the history empty — no IRMAA, reduce-to-spine untouched). The working-year override
      // is ADDITIVE, never replacement: a working-year Roth conversion / claimed-while-working SS
      // / a 73+ worker's RMD lands in the COMPUTED component (replacement or max() would
      // understate the sum; additive errs only conservative/later, and equals replacement in the
      // common clamped working year whose computed MAGI is exactly 0). Override absent ⇒ `0 + x`,
      // an exact IEEE no-op (byte-identical). The one-pass components lag (< 1e-7) is far below
      // one NOMINAL dollar of the MAGI year (`oneNominalDollarReal` — a compared IRMAA line is a
      // real-dollar integer only through the anchor year; the raw `>` / `>=` compare, never a ceil:
      // insight 012, `healthOverlay.irmaaTierApplies`), so a lag-induced tier flip is measure-zero
      // (the same residual the ACA cliff already accepts).
      if (acaTableFor !== undefined) {
        // R40 · KTD-9 — the IRMAA decouple: three feeds, each counted EXACTLY ONCE, summed in ONE home
        // ({@link recordedIrmaaIncome}, which gap 6's Medicare line reads too, KTD5).
        const recordedIrmaaMagi = recordedIrmaaIncome(irmaaMagiOverride[t], magiComponentsThisYear, ongoingTaxableIrmaaOnly[t])
        irmaaMagiHistory[t] = recordedIrmaaMagi
        probe?.irmaaMagiRecorded?.(t, recordedIrmaaMagi)
        // The year-by-year sink's IRMAA income is this recorded figure, the one the bill reads (KTD7).
        if (ledgerOut) ledgerIrmaaIncome = recordedIrmaaMagi
      }
      // The year's federal tax, read off the converged identities (U3 · M6 — the lifetime-tax
      // surface): the gross funds EXACTLY fundingNet + netAcaPremium + tax in both branches (the ACA
      // solve's gross is fundNet(fundingNet + P*).gross = that sum; the else branch is the P* = 0
      // case), so the difference IS the tax — no solver plumbing, no recompute (objective ≡ headline:
      // a re-derived tax could drift from the converged one). Sub-cent residual in every year: one on the
      // 100%-FPL line, where no root exists, funds the full premium it is charged (`solveAcaFundedGross`).
      // In a CLAMPED working year (the working-year tax floor) this is the PORTFOLIO-FUNDED tax — what
      // the portfolio's own income adds on top of the household's pay, plus SS's own tax — never the
      // household's whole return (the pay's own tax is funded outside the portfolio, the §7 law). Under
      // the pay check the payroll tax and the tax on the outside income ride INSIDE the shortfall, which
      // is part of `fundingNet`, so they never land here either (KTD7, by design).
      // Where income above spending paid the bills, the year's need is the gross less what that income had left.
      taxPaidThisYear = (incomeLeftThisYear > 0 ? grossWithdrawal - incomeLeftThisYear : grossWithdrawal) - before.fundingNet - acaNetPremiumThisYear
    }

    // Per-bucket ledger: which buckets fund this withdrawal (consumed by the tax math). Allocated
    // against the CONVERSION-REDUCED drawPool, capped at what exists — exactly like the spine.
    // U12: the total counts each inherited ledger at the year's top (KTD22's one helper, `portfolioTotal`; with
    // no ledger it is `totalAcrossBuckets` itself), and the settled gross splits through the SAME helper the
    // gross-up's passes read: paced cash first, the general allocation, then the last source.
    const totalBefore = portfolioTotal(buckets, inheritedThisYear?.top) // buckets: === totalAcrossBuckets(drawPool)
    const inheritedSplitThisYear =
      inheritedThisYear !== undefined
        ? inheritedSplit(grossWithdrawal, inheritedThisYear.draw, spendPool, policy, bracketFillCeiling, customOrder, setFirstThisYear)
        : undefined
    const alloc =
      inheritedSplitThisYear !== undefined
        ? inheritedSplitThisYear.alloc
        : allocateYearDraw(spendPool, grossWithdrawal, policy, bracketFillCeiling, customOrder, setFirstThisYear)
    const drawn = alloc.taxable + alloc.pretax + alloc.roth
    // Map gap 9 (KTD9, R5d): the year's WATCHED DOLLARS, what the accounts paid toward the year (the three draws, the
    // HSA's spend, each inherited IRA's spent part), through the same functions and in the same order a ledger row's
    // reader uses (`ledgerRowWatchedDollars`). Worked out only on a pass a rule rides: the entered pass records them for
    // the rule's centre, the rule's pass settles its year on them. 0 (never read) otherwise.
    const ruleWatched =
      ruleLoop === undefined
        ? 0
        : watchedDollars(
            alloc.taxable,
            alloc.pretax,
            alloc.roth,
            hsaSpendThisYear,
            ledgers !== undefined && inheritedThisYear !== undefined && inheritedSplitThisYear !== undefined
              ? ledgerRowInheritedSpent({ inherited: inheritedRowEntries(ledgers, inheritedThisYear, inheritedSplitThisYear) })
              : undefined,
            iraGiftThisYear?.total,
          )
    if (ruleRecord !== undefined) ruleRecord.dollars[t] = ruleWatched
    // The pay check's probe-only draw observation (KTD20's pre-59½ count reads it): a checked year's
    // shortfall, its funded need, the converged gross, what the pre-tax bucket paid and what the HSA paid.
    if (checkShortfallThisYear !== undefined) {
      probe?.checkDrawn?.(t, { shortfall: checkShortfallThisYear, fundingNet: fundingNetThisYear, grossWithdrawal, pretaxDrawn: alloc.pretax, hsaSpend: hsaSpendThisYear })
    }

    // The year-by-year sink (U3): the year's row, read off the loop's own locals. Built only when the sink
    // rides; called at the year's end once the ledgers are re-derived, or at a run-out break (`ranOut`,
    // after the ledgers are emptied: the deposits and the credit are forfeited, the close is zero). Each
    // person's share of the pre-tax draw is the split the ledger advance itself takes, read before it runs.
    const ledgerPretaxDraw =
      ledgerOut && pretaxLedger && perRmd ? splitPerPersonPretax(pretaxLedger, perRmd, conversion, alloc.pretax, heldThisYear?.owners).spendDraw : undefined
    // The year's tax by kind, on the kept solve and the final draw. A working year with no pay check has no record of the
    // tax on its pay, so it carries none.
    const ledgerTaxParts =
      ledgerOut && solved !== undefined && (before?.workingYear === undefined || ledgerCheckLines !== undefined)
        ? ledgerTaxPartsFor(
            solved.components,
            solved.grossUpCtx,
            alloc,
            inheritedThisYear !== undefined && inheritedSplitThisYear !== undefined
              ? inheritedThisYear.draw.paced + inheritedThisYear.draw.booked + inheritedSplitThisYear.tail
              : undefined,
            ledgerCheckLines,
            yieldThisYear?.qualified ?? 0,
            lossLeftThisYear,
          )
        : undefined
    // The year's premiums by person, for the two sinks alone: a run that asks for neither never splits a year.
    const splitPremiums =
      household === undefined || (healthOut?.people === undefined && ledgerOut === undefined)
        ? undefined
        : (aliveNow: readonly boolean[]): readonly PersonPremiums[] => {
            const startYear = household.startCalendarYear
            const months = household.partYears?.[t]
            return premiumsByPerson({
              ages: people.map((p) => ageInSimYear(p, startYear, t)),
              alive: aliveNow,
              medicareEnrolledIndices: regime?.medicareEnrolledIndices ?? [],
              coverPriced: coverChargedThisYear,
              ...(preMedicareCover !== undefined
                ? { cover: preMedicareCover.map((c) => ({ marketplace: c.marketplace[t] ?? 0, other: c.other[t] ?? 0 })), fullPrice: enrolledPremium[t] ?? 0 }
                : {}),
              acaNet: acaNetPremiumThisYear,
              medicare: medicareCostThisYear,
              irmaaSurcharge: irmaaSurchargeThisYear,
              medicareExtrasOf: (i) =>
                medicareExtrasMonthly === undefined || medicareExtrasThisYear === 0
                  ? 0
                  : medicareExtrasForYear(medicareExtrasMonthly, i, medicareExtrasGrowth(startYear, startYear + t), months?.medicareMonths[i]),
              ...(months !== undefined ? { months } : {}),
            })
          }
    const setThisYear =
      ledgerOut && setFirstThisYear !== undefined && setPretaxThisYear !== undefined
        ? setWithdrawalRows(setFirstThisYear, setPretaxThisYear, alloc, drawPool, spendPool)
        : undefined
    const recordLedgerRow =
      ledgerOut && ledgerStart && regime && household && splitPremiums
        ? (ranOut: boolean, heldAtRunOut = 0): void => {
            const aliveNow = alive ?? aliveCanonical(people, householdYears, t)
            const startYear = household.startCalendarYear
            // Gap 6's U6: the sink rides only with tax on (refused at entry), so every year it records settled a tax solve.
            if (ledgerBracketIncome === undefined) throw new Error('[taxOverlay] a ledger row with no settled tax year — a defect (the sink rides only with tax on)')
            const bracketIncome = ledgerBracketIncome
            const earlyPretaxDraw = ledgerPretaxDraw
              ? ledgerPretaxDraw.some((d, i) => d > 0 && people[i] !== undefined && ageInSimYear(people[i], startYear, t) < PENALTY_FREE_AGE)
              : alloc.pretax > 0 && regime.rmdOwner !== undefined && ageInSimYear(regime.rmdOwner, startYear, t) < PENALTY_FREE_AGE
            ledgerOut.push({
              t,
              start: ledgerStart,
              ...(ledgerPretaxStart ? { pretaxStartByPerson: ledgerPretaxStart } : {}),
              conversion,
              // Gap 6's U2 (step 6): a line year's line and aim, only where the line exists (the search ran).
              ...(lineFillThisYear !== undefined ? { lineFill: lineFillThisYear } : {}),
              rmd: requiredInFull ?? rmd,
              draw: { taxable: alloc.taxable, pretax: alloc.pretax, roth: alloc.roth },
              ...(ledgerPretaxDraw ? { pretaxDrawByPerson: ledgerPretaxDraw } : {}),
              hsaSpend: hsaSpendThisYear,
              ...(iraGiftThisYear !== undefined
                ? { iraGift: { total: iraGiftThisYear.total, byPerson: iraGiftThisYear.byPerson, towardRequired: iraGiftThisYear.requiredMet.reduce((a, b) => a + b, 0) } }
                : {}),
              rmdToTaxable: ledgerRmdToTaxable,
              ...(setThisYear !== undefined ? { setWithdrawals: setThisYear, setAboveRequired: setFirstThisYear!.pretax } : {}),
              contribution: ranOut ? { taxable: 0, pretax: 0, roth: 0, hsa: 0 } : { taxable: cTaxable, pretax: cPretaxTotal, roth: cRoth, hsa: cHsa },
              leftOverCredit: ranOut ? 0 : creditThisYear,
              // Gap 5's U2 (KTD9): present only in a run carrying one-time money; forfeited (0 throughout) at a run-out.
              ...(oneTimeThisYear !== undefined
                ? {
                    oneTimeIn: ranOut ? 0 : oneTimeThisYear.total,
                    oneTimeInByItem: ranOut ? oneTimeThisYear.byItem.map(() => 0) : oneTimeThisYear.byItem,
                  }
                : {}),
              // Gap 5's U9 (KTD9): the year's federally taxed home-sale slice, only in a funded year with a sale.
              ...(homeSaleThisYear !== undefined && !ranOut ? { homeSaleTaxedGain: homeSaleThisYear.taxedReal } : {}),
              // The yearly yield build's U4 (KTD17): the year's yield, each part, only in a funded year that carries one.
              ...(yieldThisYear !== undefined && !ranOut ? { taxableYield: yieldThisYear } : {}),
              growthScale: ledgerScale,
              end: { taxable: buckets.taxable, pretax: buckets.pretax, roth: buckets.roth, hsa: buckets.hsa ?? 0 },
              ...(pretaxLedger && ledgerPretaxStart ? { pretaxEndByPerson: [...pretaxLedger] } : {}),
              // U12: each inherited ledger's year (its close is the ledger as this call finds it: advanced in a funded
              // year, emptied at a run-out or on the knife-edge branch). Absent with no ledger: the row keeps its shape.
              ...(ledgers && inheritedThisYear && inheritedSplitThisYear
                ? { inherited: inheritedRowEntries(ledgers, inheritedThisYear, inheritedSplitThisYear) }
                : {}),
              taxPaid: taxPaidThisYear,
              ...(incomeAbove > 0 ? { incomeLeft: incomeLeftThisYear, ...(incomeLeftSaved ? { incomeSaved: ranOut ? 0 : incomeLeftThisYear } : {}) } : {}),
              premiums: {
                acaNet: acaNetPremiumThisYear,
                medicare: medicareCostThisYear,
                irmaaSurcharge: irmaaSurchargeThisYear,
                medicareExtras: medicareExtrasThisYear,
              },
              premiumsByPerson: splitPremiums(aliveNow),
              ...(ledgerAcaIncome !== undefined ? { acaIncome: ledgerAcaIncome } : {}),
              ...(ledgerIrmaaIncome !== undefined ? { irmaaIncome: ledgerIrmaaIncome } : {}),
              bracketIncome,
              ...(ledgerTaxParts !== undefined ? { taxParts: ledgerTaxParts } : {}),
              filing: regime.filing,
              alive: aliveNow,
              // Under the 59½ hold the late one's money can still be in their own name.
              rolledOver: aliveNow.includes(false) && aliveNow.includes(true) && pretaxLedger?.some((x, i) => !aliveNow[i] && x > 0) !== true,
              ...(ledgerWorkingYear ? { workingYear: ledgerWorkingYear } : {}),
              earlyPretaxDraw,
              ranOut,
              ...(heldAtRunOut > 0 ? { heldAtRunOut } : {}),
              // Map gap 9 (KTD8): on the rule's pass only (the rule's track), what the rule did in the year, its rate from
              // this loop's own watched dollars and opening savings. The entered and essentials passes write no key.
              ...(rulePass !== undefined ? { ruleYear: ruleLedgerYear(rulePass, t, ruleWatched) } : {}),
            })
          }
        : undefined

    const openDollars =
      inheritedThisYear !== undefined
        ? generalDrawableTotal(spendPool) + inheritedThisYear.draw.paced + inheritedThisYear.draw.tailRoom
        : generalDrawableTotal(spendPool)
    // PAY COVERS WHAT THE OPEN ACCOUNTS CANNOT, in a year the 59½ hold keeps money shut (the separate-stops build's U7). A
    // working year's premiums and the tax on its conversion are drawn from savings. With savings shut, a year whose pay has
    // more left over than that bill read as run out, though it needs no held dollar (D7). Pay steps in LAST, for the part no
    // open account can pay, so every year that was paid before keeps its bits; the year's saved left over falls by the same
    // dollars. Such a bill is never drawn, so nothing is charged twice, and nothing is credited at the year's start: the two
    // nettings the register's Tier 0 *A working year's left over is credited whole…* refuted.
    const heldDollars = heldThisYear === undefined ? 0 : drawPool.pretax + drawPool.roth - spendPool.pretax - spendPool.roth
    const openGap = grossWithdrawal - openDollars
    const paidByPay = heldDollars > 0 && openGap > 0 && openGap <= leftOverThisYear ? openGap : 0
    if (paidByPay > 0) {
      creditThisYear = Math.max(0, creditThisYear - paidByPay)
      if (ledgerWorkingYear !== undefined) ledgerWorkingYear = { ...ledgerWorkingYear, paidFromLeftOver: paidByPay }
    }
    // The same for a year nobody works: income left over pays the part of a conversion's bill no open account can, so a year
    // whose other money is held or in an HSA does not read as run out beside unused income (a bill that empties EVERY account
    // still does: `stepYear` reads $0 as run out). Only a conversion year holds income back beside a draw (`settleAt`).
    // Paid in full, the draw IS `openDollars`: the subtraction can land a rounding above it, which the test below reads as run out.
    const paidByIncome = openGap > 0 && incomeLeftThisYear > 0 ? Math.min(openGap, incomeLeftThisYear) : 0
    if (paidByIncome > 0) incomeLeftThisYear -= paidByIncome
    const withdrawn = paidByPay > 0 ? openDollars : paidByIncome > 0 ? (paidByIncome === openGap ? openDollars : grossWithdrawal - paidByIncome) : grossWithdrawal

    // GENERAL-DEPLETION (U3 · M5): with a live HSA the authoritative total (which `stepYear`'s own
    // depletion predicate reads) includes MEDICAL-EARMARKED dollars a spending withdrawal may not
    // touch — so a year whose gross need exceeds the GENERAL-drawable pool is unfundable even while
    // the hsa-inclusive total is positive. Without this check the shortfall would silently ride the
    // total — HSA dollars laundered into general spending (the M5 laundering bug). Declared depleted
    // with the stranded HSA forfeited (terminal 0, the existing depleted-path convention) — the
    // CONSERVATIVE direction (understates survival; post-65 HSA-as-ordinary-income last resort is a
    // DISCLOSED non-feature, the survivor-SS class). Strict `>` on validated-finite quantities: the
    // exact-exhaustion year is fundable; ledger-vs-state float dust can only deplete a knife-edge
    // path one year EARLY (conservative, measure-zero — the stepYear `<= 0` knife-edge class).
    // Gated on `hsaLive`, NEVER on the per-year balance: at hsa = 0 this branch does not exist, so
    // reduce-to-spine is untouched (the ledger and state totals are different float lineages, and an
    // ungated compare could disagree with stepYear's predicate by one ulp on a knife-edge path).
    // U12 (KTD22): the inherited ledgers are the year's last source, so with one riding the general pool counts
    // everything they hold at the top after an exit — their paced cash funds the gross first, the rest above the
    // pace funds what the general accounts cannot. Keyed on their presence.
    // The 59½ hold makes the same test owed with no HSA: a year whose open money cannot pay its need has run out of money it
    // may spend, whatever the held accounts still hold (the separate-stops build's D7).
    if ((hsaLive || heldThisYear !== undefined) && withdrawn > openDollars) {
      // The year after a run-out (KTD4, the HSA branch): what the general accounts had against the gross. The HSA's
      // qualified spend sits outside the gross and counts as paid (the HSA held it).
      if (runOutTailOut !== undefined) {
        runOutCapture = {
          outflow: withdrawn,
          available: openDollars,
          incomeLeft: incomeLeftThisYear,
        }
      }
      // What the hold kept shut, read before the pool empties (a conversion only moves money between the two pots).
      const stillHeld = heldDollars
      state = { stock: 0, bond: 0 }
      buckets = EMPTY_BUCKETS
      basis = 0
      if (pretaxLedger) pretaxLedger.fill(0)
      if (ledgers) for (const l of ledgers) l.balance = 0
      depletionYear = t
      recordLedgerRow?.(true, stillHeld)
      break
    }

    // Advance the AUTHORITATIVE total via the shared stepYear (byte-identical to spine). The year's
    // total outflow = the general-bucket gross withdrawal + the hsa-paid qualified spend (U3 · M5 —
    // `+ 0` exactly when no hsa is live, so the spine recurrence is untouched). The year's
    // contribution inflow rides the SAME call (C2 — stepYear is the ONE crediting owner, contract
    // #3): credited end-of-year, after the return step, `+ 0` exactly when nothing is contributed.
    // Build 2's left-over credit (site 1 of 4, KTD3) rides it too — never `contributionTotal` itself, which
    // also feeds the ACA empty-overlap throw — and a depleted year forfeits it with the deposits.
    // U12: an inherited ledger left to someone else leaves the total in the year after the heir's death — an
    // outflow beside the year's spending, never spending and never anyone's income (`+` only when one exits).
    // Gap 5's KTD3: the year's one-time money joins build 2's credit in ONE local that all four year-end sites read.
    // With none this year it IS `creditThisYear` (the same number, read the same way at every site), so each site's
    // expression is today's (insight 093). ⚑ Never folded into `contributionTotal` (the ACA empty-overlap throw reads
    // it: an inheritance in a pre-65 ACA-priced year would make the run infeasible), nor into `leftOverCredit` or
    // `probe.creditComposed`, which stay build 2's credit alone.
    const inheritedExit = inheritedThisYear?.exit ?? 0
    // Lane G's saved left over joins the same local: a retired year has no `creditThisYear`, so the two never meet.
    const yearCredit = incomeLeftSaved && incomeLeftThisYear > 0 ? creditThisYear + incomeLeftThisYear : creditThisYear
    const yearEndTaxableCash = oneTimeThisYear !== undefined && oneTimeThisYear.total > 0 ? yearCredit + oneTimeThisYear.total : yearCredit
    const outflowBeforeGift = inheritedExit > 0 ? withdrawn + hsaSpendThisYear + inheritedExit : withdrawn + hsaSpendThisYear
    const yearOutflow = iraGiftThisYear === undefined ? outflowBeforeGift : outflowBeforeGift + iraGiftThisYear.total
    // The mix that shifts: this year's share, the run's one weight without a path (the same number, read the same way).
    const yearStockWeight = stockWeightByYear === undefined ? stockWeight : stockWeightByYear[t]!
    const step = stepYear(
      state,
      rs,
      rb,
      yearOutflow,
      yearStockWeight,
      yearEndTaxableCash > 0 ? contributionTotal + yearEndTaxableCash : contributionTotal,
    )
    // The year after a run-out (KTD4, the whole-total branch): the year's outflow against the total at its top after any
    // market drop, read before the line below overwrites it.
    if (step.depleted && runOutTailOut !== undefined) runOutCapture = { outflow: yearOutflow, available: totalValue(state), incomeLeft: incomeLeftThisYear }
    state = step.state
    // Band fan (U6/U7): observe the post-step total — $0 exactly on the depletion year. Pure
    // observation; never perturbs the result (the reduce-to-spine fan byte-identity guard).
    balancesOut?.push(totalValue(state))

    if (step.depleted) {
      buckets = EMPTY_BUCKETS
      basis = 0
      if (pretaxLedger) pretaxLedger.fill(0)
      if (ledgers) for (const l of ledgers) l.balance = 0
      depletionYear = t
      recordLedgerRow?.(true)
      break
    }

    // Map gap 9 (KTD4, KTD2): a funded year. The entered pass records its year-end credits (what `stepYear` credited:
    // deposits, the left-over credit, one-time money; the same expression), and the rule's pass settles its year on
    // its own watched dollars and the year's return (a drop year's through the drop, R5h).
    if (ruleRecord !== undefined) {
      ruleRecord.credits[t] = yearEndTaxableCash > 0 ? contributionTotal + yearEndTaxableCash : contributionTotal
    }
    if (rulePass !== undefined) {
      const shockYear = stockShocks !== undefined && stockDropAt(stockShocks, t) !== undefined
      rulePassSettle(rulePass, t, ruleWatched, ruleYearReturn(yearStockWeight, rs, rb, shockYear, dropRatio))
      if (rulePass.shareRun?.year === t) break // the short run that finds a starting share: its year has settled
    }

    // ACA net premium accrues ONLY for a year the portfolio actually funded — AFTER the depletion check,
    // so a year that could not fund its grossed-up withdrawal (the premium is inside it) never over-accrues
    // a premium the plan failed to pay. terminalReal / depletionYear are unaffected (the premium already
    // flowed through grossWithdrawal → stepYear); this keeps totalNetPremiumReal — the parallel accounting
    // surface — internally consistent with the depletion the same withdrawal caused. (U3-exit pilot.)
    totalNetPremiumReal += acaNetPremiumThisYear
    // IRMAA Medicare cost accrues on the SAME after-depletion footing (the parallel post-65 accounting
    // surface) — a year that could not fund its grossed-up withdrawal never over-counts the surcharge.
    // The extras Σ joins the lifetime Medicare total here (the honest all-in figure the Healthcare
    // sheet's lifetime delta reads) — `+ 0` exactly when no extras vector rides.
    totalMedicareCostReal += medicareCostThisYear + medicareExtrasThisYear
    // The qualified HSA spend accrues on the SAME footing (U3 · M5, the third parallel surface).
    totalQualifiedHsaSpendReal += hsaSpendThisYear
    // The year's federal tax accrues on the SAME footing (U3 · M6, the fourth parallel surface).
    totalTaxPaidReal += taxPaidThisYear
    // P3·U11 — the healthcare readout sink records on the SAME after-depletion footing (one
    // entry per FUNDED year, index-aligned across its arrays): a year the portfolio could not
    // fund observed nothing, exactly like the Σ accruals above. base = billed − surcharge, by
    // construction (the split and the bill are one tier lookup, `medicareAnnualCharge`).
    if (healthOut) {
      healthOut.acaNetPremium.push(acaNetPremiumThisYear)
      healthOut.medicareBase.push(medicareCostThisYear - irmaaSurchargeThisYear)
      healthOut.irmaaSurcharge.push(irmaaSurchargeThisYear)
      healthOut.medicareExtras.push(medicareExtrasThisYear)
      // WHO the base line covers: the pricing count (living ∩ enrolled, onset-aware) — 0 when the
      // year has no regime (tax + RMD both off) or nobody is enrolled. Observed, never consumed.
      healthOut.medicareEnrolled.push(regime?.medicareEnrolledCount ?? 0)
      healthOut.acaMagi.push(acaMagiThisYear)
      healthOut.irmaaMagi.push(irmaaMagiThisYear)
      healthOut.ssBenefit.push(ssBenefitThisYear)
      healthOut.investmentIncome.push(investmentIncomeThisYear)
      healthOut.agi.push(agiThisYear)
      healthOut.taxFreeInterest.push(taxFreeInterestThisYear)
      if (healthOut.itemized !== undefined) {
        if (itemizedTaxed === undefined) throw new Error('[taxOverlay] the health sink asks for itemized costs of a run with none — a wiring fault')
        healthOut.itemized.push(itemizedTaxed)
      }
      healthOut.taxPaid.push(taxPaidThisYear)
      healthOut.conversion.push(conversion)
      healthOut.acaCliffState.push(acaCliffStateThisYear)
      healthOut.acaCopayHelp.push(acaCopayHelpThisYear)
      if (healthOut.people !== undefined && splitPremiums !== undefined) {
        const aliveNow = alive ?? aliveCanonical(people, householdYears, t)
        healthOut.people.push({ premiums: splitPremiums(aliveNow), alive: [...aliveNow] })
      }
    }

    // Re-derive the buckets as fractions of the authoritative new total: each bucket's
    // post-withdrawal share grown by the one shared factor (no asset-location). The total
    // is stepYear's output; the buckets are scaled to sum to it. The hsa outflow leaves the
    // ledger here too (U3 · M5): afterWithdrawal = totalBefore − general drawn − hsa spend,
    // matching stepYear's outflow exactly (`− 0` when no hsa is live — the spine recurrence).
    // The scale reads stepYear's GROWTH-ONLY total (C2 §2c), never `totalValue(state)`: with a
    // contribution credited end-of-year the state total includes it, and a credit-inclusive
    // scale would SMEAR the contribution pro-rata across every bucket (asset-location) instead
    // of crediting its named destination below. At contribution = 0 the two are byte-identical.
    // U12: the inherited money that left this year — the exit, the paced cash the gross spent and the last-source
    // draw; the paced cash beyond the gross moves to taxable and stays inside the total (KTD22).
    const afterWithdrawal =
      inheritedThisYear !== undefined && inheritedSplitThisYear !== undefined
        ? totalBefore - drawn - hsaSpendThisYear - inheritedExit - inheritedSplitThisYear.spentFromPaced - inheritedSplitThisYear.tail
        : totalBefore - drawn - hsaSpendThisYear
    // The paced cash beyond the year's gross, moved to taxable at full basis (0 with no ledger; read only then).
    const inheritedToTaxable =
      inheritedThisYear !== undefined && inheritedSplitThisYear !== undefined
        ? inheritedThisYear.draw.paced - inheritedSplitThisYear.spentFromPaced
        : 0
    if (afterWithdrawal > 0) {
      const scale = step.growthOnlyTotal / afterWithdrawal
      probe?.growthScaled?.(t, scale)
      const taxableValue = drawPool.taxable

      // RMD-forced distribution: spending/tax already pulled `alloc.pretax` from pre-tax; the RMD
      // forces a MINIMUM pre-tax distribution, so only the EXCESS beyond that is force-relocated to
      // taxable (unspent, reinvested). The RMD relocation AND the conversion are both intra-portfolio
      // (pre-tax↔taxable, pre-tax↔roth), so their ± pairs cancel in the bucket sum: pretaxPost +
      // taxablePost + rothPost = totalBefore − drawn = afterWithdrawal exactly, with no inherited
      // ledger riding (with one, the ledgers' after-withdrawal balances complete the sum, U12). Allocating on drawPool
      // guarantees alloc.pretax ≤ drawPool.pretax, so every bucket stays ≥ 0.
      let forcedExcess: number
      let pretaxPostScaled: number
      if (pretaxLedger && perRmd) {
        // Per-person (M6b·B): split the conversion (by convertible room) + the spending pre-tax draw
        // (each RMD first, then by room) across living holders, relocate each spouse's own RMD excess, and grow
        // survivors by the shared factor. The aggregate forced excess is the per-person SUM, and the
        // aggregate pre-tax IS the ledger sum — kept exactly reconciled (no parallel-ledger drift).
        if (rothOwnersNow !== undefined && conversion > 0) {
          const { drawPretax } = splitPerPersonPretax(pretaxLedger, perRmd, conversion, 0)
          for (let i = 0; i < drawPretax.length; i++) if (drawPretax[i]! < pretaxLedger[i]!) rothOwnersNow[convertedOwner(i, alive)] = true
        }
        forcedExcess = advancePerPersonLedger(pretaxLedger, perRmd, conversion, alloc.pretax, scale, heldThisYear?.owners)
        // C2 §2c: credit each person's pretax contribution (incl. match) to THEIR OWN ledger slot,
        // AFTER the growth scale, at face value — `buckets.pretax` is DEFINED as the ledger sum
        // under perRmd, so an aggregate-only credit would desync next year's per-person RMD (the
        // no-parallel-ledger-drift contract). Dead-slot credits were already rejected loud at the
        // rollover block above (the caller owns per-path death truncation, §7's B×C).
        if (yearC !== undefined) {
          for (let i = 0; i < pretaxLedger.length; i++) {
            pretaxLedger[i]! += yearC.pretaxByPerson[i] ?? 0
          }
        }
        pretaxPostScaled = pretaxLedger.reduce((a, b) => a + b, 0)
      } else {
        forcedExcess = Math.min(Math.max(0, rmd - alloc.pretax), drawPool.pretax - alloc.pretax)
        // C2 §2c (aggregate path): the pretax credit lands after the scale, at face value.
        pretaxPostScaled = (drawPool.pretax - alloc.pretax - forcedExcess) * scale + cPretaxTotal
      }
      const taxablePost =
        inheritedToTaxable > 0
          ? drawPool.taxable - alloc.taxable + forcedExcess + inheritedToTaxable
          : drawPool.taxable - alloc.taxable + forcedExcess
      const rothPost = drawPool.roth - alloc.roth
      // U12: each ledger keeps what it held at the top less its exit, its paced withdrawal and its share of the
      // last-source draw, grown by the year's one shared factor (KTD22: no second line of growth arithmetic).
      if (ledgers && inheritedThisYear && inheritedSplitThisYear) {
        advanceInheritedLedgers(ledgers, inheritedThisYear, inheritedSplitThisYear.tail, scale)
      }
      if (ledgerOut) {
        ledgerScale = scale
        ledgerRmdToTaxable = forcedExcess
      }

      // Taxable basis (M5): the draw removes basis pro-rata to the taxable value; the RMD-relocated
      // dollars enter at FULL basis (already ordinary-taxed → after-tax money). Basis is NOT scaled by
      // growth — market appreciation is unrealized gain (scaling basis would zero all future gain). It does take
      // the year's PRICE step, once, after both branches below (commit A, KTD1).
      // C2: a taxable CONTRIBUTION also enters at FULL basis (after-tax dollars: basis += the
      // contribution, UNSCALED), applied AFTER the pro-rata reduction — whose denominator
      // (`taxableValue` = the draw-time balance) correctly excludes the end-of-year arrival.
      basis = (taxableValue > 0 ? basis * (1 - alloc.taxable / taxableValue) : basis) + forcedExcess + cTaxable
      // U12: the paced cash moved to taxable is already-taxed money, so it enters at FULL basis, like the RMD excess.
      if (inheritedToTaxable > 0) basis += inheritedToTaxable
      // Build 2's left-over credit (site 2 of 4): after-tax pay, so it enters at FULL basis, after the
      // pro-rata reduction, exactly as a taxable deposit does. Gap 5's one-time money rides it (after-tax cash).
      if (yearEndTaxableCash > 0) basis += yearEndTaxableCash

      // The yearly yield build's KTD7: run-built money takes the estimate, so the running profile is re-weighted by dollars
      // when it lands — the money kept (after the draw, grown) at the running rates, the money landing at the built ones
      // (the required withdrawal's excess and the inherited cash beyond the gross, grown; deposits, the left-over credit and
      // one-time money at face value). `reweightTaxableYield` computes nothing when nothing lands or the running profile
      // already IS the estimate (a run with no typed form).
      if (yieldRates !== undefined && taxableYield !== undefined) {
        yieldRates = reweightTaxableYield(
          yieldRates,
          taxableYield.built,
          (drawPool.taxable - alloc.taxable) * scale,
          (forcedExcess + inheritedToTaxable) * scale + cTaxable + yearEndTaxableCash,
        )
      }

      buckets = {
        // C2 §2c: each destination bucket takes its contribution AFTER the growth scale, at face
        // value (the end-of-year credit earns no arrival-year growth — the pinned conservative
        // convention; a before-the-scale fold would either grant phantom growth or smear the
        // inflow pro-rata across every bucket). `+ 0` exactly when nothing is contributed.
        // Build 2's left-over credit (site 3 of 4) lands here too, after the scale, at face value, with gap 5's money.
        taxable: yearEndTaxableCash > 0 ? taxablePost * scale + cTaxable + yearEndTaxableCash : taxablePost * scale + cTaxable,
        pretax: pretaxPostScaled,
        roth: rothPost * scale + cRoth,
        // The MEDICAL-EARMARKED 4th bucket (U3 · M5): the year's qualified spend leaves it, then it
        // grows by the SAME shared factor as every other bucket (contract #2 — one market draw, no
        // per-bucket return). General draws never touch it (`alloc` cannot even name it —
        // `GeneralBucketKey`); ≥ 0 because the spend is capped at the balance. The C2 hsa
        // contribution (already owner-enrollment-zeroed by the caller) credits in last.
        hsa: ((drawPool.hsa ?? 0) - hsaSpendThisYear) * scale + cHsa,
      }
    } else {
      // Knife-edge: the ledger lineage read ≤ 0 while stepYear's state lineage stayed positive
      // (float-dust divergence — the pre-C2 behavior zeroes the buckets and lets the state dust
      // ride). C2: stepYear still credited this year's contribution into the state, so the
      // buckets must carry it too — fresh buckets holding exactly the year's inflow (and the
      // taxable basis = the taxable inflow), else Σbuckets would diverge from the authoritative
      // total by the whole contribution, not dust. With no contribution this is byte-identical
      // to the pre-C2 zeroing (EMPTY_BUCKETS / 0 / fill(0)).
      // Build 2's left-over credit (site 4 of 4): stepYear credited it into the state too, so the fresh
      // buckets hold it in taxable at full basis — with or without a deposit this year (gap 5's money with it).
      basis = yearEndTaxableCash > 0 ? cTaxable + yearEndTaxableCash : cTaxable
      // The yearly yield build's KTD7: the fresh taxable money is all run-built, so the running profile resets to the estimate.
      if (yieldRates !== undefined && taxableYield !== undefined) yieldRates = taxableYield.built
      // U12: the fresh buckets hold only the year's inflows, so the inherited ledgers rebuild empty too.
      if (ledgers) for (const l of ledgers) l.balance = 0
      if (pretaxLedger) {
        pretaxLedger.fill(0)
        // Dead-slot credits were already rejected loud at the rollover block above (C2 §7).
        if (yearC !== undefined) {
          for (let i = 0; i < pretaxLedger.length; i++) {
            pretaxLedger[i]! += yearC.pretaxByPerson[i] ?? 0
          }
        }
      }
      buckets =
        yearC === undefined
          ? yearEndTaxableCash > 0
            ? { taxable: yearEndTaxableCash, pretax: 0, roth: 0, hsa: 0 }
            : EMPTY_BUCKETS
          : { taxable: yearEndTaxableCash > 0 ? cTaxable + yearEndTaxableCash : cTaxable, pretax: cPretaxTotal, roth: cRoth, hsa: cHsa }
    }

    // The yearly yield plan's commit A (KTD1, `docs/plans/features/yearly-yield-build-spec.md`): the household paid
    // fixed dollars for what it holds, so in the engine's real dollars the basis loses value with prices. At the funded
    // year's end the whole basis (after the draw's pro-rata cut and every arrival at full basis, on either branch above:
    // each arrival was bought during the year, at its prices) is divided by the price step into the next calendar year,
    // from B′ on (`framePriceStep`: exactly 1 before it, and a step of 1 never divides, so its bits stay). Tax on only:
    // the basis prices nothing otherwise, and `rankingStability` reads a tax-off run's final basis. The horizon-end
    // basis (`finalTaxableBasis`) is then in the next year's prices; only validation reads it.
    if (config.taxEnabled) {
      const priceStep = framePriceStep(config.household.startCalendarYear, config.household.startCalendarYear + t, priceShift)
      if (priceStep !== 1) basis /= priceStep
    }

    // The year-by-year sink (U3): the funded year's row, once the ledgers are re-derived.
    recordLedgerRow?.(false)
  }

  // The year after a run-out (KTD1, KTD2): the run-out year's entry and each later year's tax and premiums, priced by a
  // function that reads the loop's streams and returns entries, so nothing of the run above moves. Only with the sink.
  if (runOutTailOut !== undefined && depletionYear !== NEVER_DEPLETED) {
    if (runOutCapture === undefined || household === undefined) {
      throw new Error('[taxOverlay] the run-out tail has no capture of its run-out year, or no household — a defect (the sink rides only with tax on, and each break copies its figures)')
    }
    runOutTailOut.push(
      ...priceRunOutTail({
        depletionYear,
        capture: runOutCapture,
        horizon,
        household,
        householdYears,
        medicareOnsetSimYear,
        priceShift,
        taxRateFactor,
        policy,
        customOrder,
        ssBenefits,
        ongoingTaxableGrossUp,
        ongoingTaxableIrmaaOnly,
        ongoingInvestmentGrossUp,
        irmaaMagiOverride,
        irmaaMagiSeed,
        bridgeYearMask,
        medicareExtrasMonthly,
        slcsp,
        enrolledPremium,
        workingYearOutsideIncome,
        partBPricingByT,
        medicarePremiumFactor: taxInputs.medicarePremiumFactor,
        acaTableFor,
        irmaaMagiHistory,
        capitalLoss: lossBalance > 0 ? { balance: lossBalance, living: lossLiving } : undefined,
      }),
    )
  }

  return {
    terminalReal: totalValue(state),
    depletionYear,
    finalBuckets: buckets,
    finalTaxableBasis: basis,
    totalNetPremiumReal,
    totalMedicareCostReal,
    totalQualifiedHsaSpendReal,
    totalTaxPaidReal,
    ...(ledgers ? { finalInherited: ledgers.reduce((acc, l) => acc + l.balance, 0) } : {}),
  }
}

// =========================================================================
// One-time money in (gap 5's plan, `docs/plans/features/one-time-money-in-build-spec.md`: KTD1 to KTD3, KTD12)
// =========================================================================

/**
 * The overlay's backstop for one-time money: `validateParams`' arm (`oneTimeInflowsRefusal` in `simulate.ts`), mirrored
 * for a direct caller. Finiteness first (insight 010: a NaN amount would sail through every compare and poison the
 * taxable bucket). The plan's horizon is not known here, so a year past a path's end is simply never reached (R6);
 * a year before the first would never be reached either, and is refused instead, since no path could count it.
 */
function checkOneTimeInflows(items: readonly OneTimeInflowParams[], config: TaxOverlayConfig, people: readonly OverlayPerson[]): void {
  if (!('household' in config) || !config.taxEnabled) {
    throw new Error('[taxOverlay] one-time money needs tax on — it lands in the taxable account the overlay keeps (gap 5, KTD2)')
  }
  if (items.length === 0) {
    throw new Error('[taxOverlay] one-time money is absent when the household has none, never an empty list (gap 5, KTD2)')
  }
  const start = config.household.startCalendarYear
  items.forEach((item, i) => {
    if (!Number.isInteger(item.year) || item.year < start) {
      throw new Error(`[taxOverlay] one-time item ${i}: the year must be a whole calendar year from ${start} on (got ${item.year})`)
    }
    if (!(Number.isFinite(item.cashReal) && item.cashReal >= 0)) {
      throw new Error(`[taxOverlay] one-time item ${i}: the cash must be finite and at least 0 (insight 010)`)
    }
    if ((item.heirIndex === undefined) !== (item.leftTo === undefined)) {
      throw new Error(`[taxOverlay] one-time item ${i}: heirIndex and leftTo ride together (KTD12)`)
    }
    if (item.heirIndex !== undefined) {
      if (people.length < 2) {
        throw new Error(`[taxOverlay] one-time item ${i}: whose it is is asked for a couple only (KTD12)`)
      }
      if (!Number.isInteger(item.heirIndex) || people[item.heirIndex] === undefined) {
        throw new Error(`[taxOverlay] one-time item ${i}: heirIndex ${item.heirIndex} is not one of the household’s people`)
      }
      if (!(INHERITED_LEFT_TO as readonly string[]).includes(item.leftTo!)) {
        throw new Error(`[taxOverlay] one-time item ${i}: leftTo must be one of ${INHERITED_LEFT_TO.join(', ')}`)
      }
    }
    // Gap 5's U9: a home sale's figures (KTD4), finiteness first (insight 010: a NaN figure would sail through every
    // compare into the year's gain), and a deflator above 0 (a 0 or negative one divides the fixed figures wrongly).
    const sale = item.homeSale
    if (sale !== undefined) {
      if (typeof sale !== 'object' || sale === null) throw new Error(`[taxOverlay] one-time item ${i}: homeSale must be the sale's figures`)
      if (!(Number.isFinite(sale.soldForReal) && sale.soldForReal >= 0) || !(Number.isFinite(sale.paidDollars) && sale.paidDollars >= 0)) {
        throw new Error(`[taxOverlay] one-time item ${i}: a home sale's sold-for and paid figures must be finite and at least 0 (insight 010)`)
      }
      if (typeof sale.excludable !== 'boolean') throw new Error(`[taxOverlay] one-time item ${i}: a home sale's excludable flag must be true or false`)
      if (!(Number.isFinite(sale.deflator) && sale.deflator > 0)) {
        throw new Error(`[taxOverlay] one-time item ${i}: a home sale's deflator must be finite and above 0 (got ${sale.deflator})`)
      }
      if (item.heirIndex !== undefined || item.leftTo !== undefined) {
        throw new Error(`[taxOverlay] one-time item ${i}: a home sale is the household's — it carries no heirIndex or leftTo (KTD10)`)
      }
    }
  })
}

/** One year's one-time money: the total credited at year end and each item's share of it (index-aligned). */
interface OneTimeYearTerms {
  readonly total: number
  readonly byItem: readonly number[]
}

/**
 * The year's one-time money (KTD1, KTD12). An item counts in its own calendar year; a couple's one-person item left to
 * someone else counts only while its heir is living that year (living while `t < deathOffset`, the engine's rule:
 * the year of the death counts), the inherited IRA exit's `alive[heirIndex]` read. Every other item counts while
 * anyone is living, which every year the loop reaches is (a path ends at its last death).
 */
function oneTimeYearTerms(items: readonly OneTimeInflowParams[], alive: readonly boolean[], calendarYear: number): OneTimeYearTerms {
  let total = 0
  const byItem = items.map((item) => {
    if (item.year !== calendarYear) return 0
    if (item.leftTo === 'someone-else' && alive[item.heirIndex!] !== true) return 0
    total += item.cashReal
    return item.cashReal
  })
  return { total, byItem }
}

// =========================================================================
// The inherited-IRA ledgers (the Act 5 plan's U12; KTD21 to KTD25)
// =========================================================================

/** One inherited IRA as the loop runs it: its facts, its heir, the producer's schedule and rows, and its balance
 *  (mutated at each year end). */
interface InheritedLedgerRun {
  readonly facts: InheritedLedgerParams
  readonly schedule: readonly InheritedYear[]
  readonly rows: InheritedRows
  readonly lawLastYear: number
  balance: number
}

/** Build the run's ledgers. THROWS on any input `validateParams` refuses (the overlay's own backstop). */
function buildInheritedLedgers(
  input: readonly InheritedLedgerParams[],
  config: TaxOverlayConfig,
  people: readonly OverlayPerson[],
  horizon: number,
): InheritedLedgerRun[] {
  if (!config.taxEnabled) {
    throw new Error('[taxOverlay] an inherited IRA needs tax on — its withdrawals are taxed income (U12)')
  }
  const start = config.household.startCalendarYear
  return input.map((facts, i) => {
    if (!(Number.isFinite(facts.balance) && facts.balance >= 0)) {
      throw new Error(`[taxOverlay] inherited IRA ${i}: the balance must be finite and at least 0 (insight 010)`)
    }
    for (const x of [facts.openYearFigure, facts.takenInOpenYear, facts.deathYearUntaken ?? 0]) {
      if (!(Number.isFinite(x) && x >= 0)) throw new Error(`[taxOverlay] inherited IRA ${i}: every asked figure must be finite and at least 0`)
    }
    const heir = people[facts.heirIndex]
    if (!Number.isInteger(facts.heirIndex) || heir === undefined) {
      throw new Error(`[taxOverlay] inherited IRA ${i}: heirIndex ${facts.heirIndex} is not one of the household's people`)
    }
    if (people.length > 1 ? facts.leftTo === undefined : facts.leftTo !== undefined) {
      throw new Error(`[taxOverlay] inherited IRA ${i}: who gets it if the heir dies first is required for a couple and absent for one person`)
    }
    const owner: InheritedAccountOwner = {
      ownerBirthYear: facts.ownerBirthYear,
      ...(facts.ownerBornFirstHalf !== undefined ? { ownerBornFirstHalf: facts.ownerBornFirstHalf } : {}),
      ownerDeathYear: facts.ownerDeathYear,
      ...(facts.ownerDiedBeforeApril1 !== undefined ? { ownerDiedBeforeApril1: facts.ownerDiedBeforeApril1 } : {}),
      heirBirthYear: facts.heirBirthYear ?? heir.birthYear,
    }
    const lawLastYear = inheritedLastYear(owner)
    if (facts.openYear > lawLastYear) {
      throw new Error(`[taxOverlay] inherited IRA ${i}: the asked year ${facts.openYear} is after the ten-year end ${lawLastYear}`)
    }
    if (facts.pace.kind === 'even-to-year' && !(Number.isInteger(facts.pace.lastYear) && facts.pace.lastYear >= facts.openYear && facts.pace.lastYear <= lawLastYear)) {
      throw new Error(`[taxOverlay] inherited IRA ${i}: the chosen last year must fall from the asked year to the ten-year end`)
    }
    // A sampled path can end (its last death) before the asked year on a plan opened a year or more after it was built:
    // the ledger then never opens on it, so its rows reach at least the asked year. `validateParams` judges the asked
    // year against the plan's whole horizon; against the path's own, one short path threw and the whole run came back
    // infeasible (gap 3's review).
    const rowsHorizon = Math.max(horizon, facts.openYear - start + 1)
    return {
      facts,
      schedule: inheritedSchedule(owner, start, rowsHorizon),
      rows: inheritedRows(facts.openYear, facts.takenInOpenYear, facts.earlierWithdrawals, start, rowsHorizon),
      lawLastYear,
      balance: facts.balance,
    }
  })
}

/** One year's terms for the ledgers: each one's balance at the top, the year's summed draw terms, each one's paced
 *  withdrawal, the room above it, what the law required, the income it booked and whether the year is its last, and
 *  the summed exit. */
interface InheritedYearTerms {
  readonly top: readonly number[]
  readonly paced: readonly number[]
  readonly room: readonly number[]
  /** The law's required withdrawal, never more than the balance (the floor the pace reads; 0 before the open row). */
  readonly required: readonly number[]
  readonly bookedBy: readonly number[]
  readonly last: readonly boolean[]
  readonly exitBy: readonly number[]
  readonly exit: number
  readonly draw: InheritedYearDraw
}

/**
 * The ledgers' year at its top. A ledger left to someone else whose heir is no longer living EXITS (its whole
 * balance leaves the total, nobody's income). Otherwise: a row before the open row books the custodian's
 * reported withdrawal as income only; the open row books what already came out and pays out the asked figure
 * still owed plus any untaken death-year amount (the whole balance in the ten-year end); a later row pays out the
 * producer's minimum on the balance at the top — each through the pace (KTD21).
 */
function inheritedYearTerms(
  ledgers: readonly InheritedLedgerRun[],
  alive: readonly boolean[],
  calendarYear: number,
  t: number,
  /** A market drop at this year's opening (KTD3): what each ledger holds is its December balance times this. */
  dropRatio?: number,
): InheritedYearTerms {
  const top: number[] = []
  const paced: number[] = []
  const room: number[] = []
  const requiredBy: number[] = []
  const bookedBy: number[] = []
  const last: boolean[] = []
  const exitBy: number[] = []
  let booked = 0
  for (const l of ledgers) {
    const balance = l.balance
    // What the account holds once a drop lands (absent: the December balance itself, the same number). The law's minimum
    // reads `balance`; everything the year works from reads `held`: `top` (the year's total and the sink's opening; the
    // sink refuses a drop run, `simulate`), an exit, the last year's take, the pace, the floor and the room.
    const held = dropRatio === undefined ? balance : balance * dropRatio
    top.push(held)
    const f = l.facts
    if (f.leftTo === 'someone-else' && alive[f.heirIndex] === false) {
      exitBy.push(held)
      paced.push(0)
      room.push(0)
      requiredBy.push(0)
      bookedBy.push(0)
      last.push(false)
      continue
    }
    exitBy.push(0)
    const { openRow, bookedByRow } = l.rows
    if (t <= openRow) {
      const b = bookedByRow[t] ?? 0
      booked += b
      bookedBy.push(b)
    } else {
      bookedBy.push(0)
    }
    let w = 0
    let floor = 0
    if (t >= openRow) {
      const year = l.schedule[t]
      if (year === undefined) throw new Error(`[taxOverlay] inherited IRA: no schedule entry for row ${t} — a defect`)
      const required =
        t === openRow
          ? year.kind === 'last'
            ? held
            : // The year's own minimum and the owner's death-year amount left on December 31 are owed together, and
              // what came out this year counts against both (a make-up taken this year sits in it: gap 3's review).
              Math.max(0, f.openYearFigure + (f.deathYearUntaken ?? 0) - f.takenInOpenYear)
          : inheritedMinimum(year, balance)
      floor = Math.min(held, required)
      w = inheritedPacedWithdrawal(f.pace, held, required, calendarYear, l.lawLastYear, t === openRow ? f.takenInOpenYear : 0)
    }
    paced.push(w)
    room.push(held - w)
    requiredBy.push(floor)
    last.push(l.schedule[t]?.kind === 'last')
  }
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)
  return {
    top,
    paced,
    room,
    required: requiredBy,
    bookedBy,
    last,
    exitBy,
    exit: sum(exitBy),
    draw: { paced: sum(paced), booked, tailRoom: sum(room) },
  }
}

/** Each ledger's share of the year's last-source draw: in proportion to its room after the paced withdrawal, never
 *  more than that room (KTD22). The one split the ledger advance and the sink's row both read. */
function inheritedTailShares(year: InheritedYearTerms, tail: number): number[] {
  const roomSum = year.draw.tailRoom
  return year.room.map((room) => (tail <= 0 || roomSum <= 0 ? 0 : tail >= roomSum ? room : (tail * room) / roomSum))
}

/** Each ledger at the year end: its room after the paced withdrawal less its share of the last-source draw, grown by
 *  the year's one shared factor. */
function advanceInheritedLedgers(ledgers: InheritedLedgerRun[], year: InheritedYearTerms, tail: number, scale: number): void {
  const shares = inheritedTailShares(year, tail)
  for (let j = 0; j < ledgers.length; j++) {
    ledgers[j]!.balance = Math.max(0, (year.room[j] ?? 0) - shares[j]!) * scale
  }
}

/** The sink's per-ledger entries for one row (U12): the year's terms, each ledger's tail share, its part of the paced
 *  cash moved to taxable (the year's excess, split in proportion to each ledger's paced withdrawal), and its balance
 *  as the caller finds it at the row's close. */
function inheritedRowEntries(
  ledgers: readonly InheritedLedgerRun[],
  year: InheritedYearTerms,
  split: { readonly spentFromPaced: number; readonly tail: number },
): LedgerInheritedEntry[] {
  const shares = inheritedTailShares(year, split.tail)
  const pacedSum = year.draw.paced
  const moved = pacedSum - split.spentFromPaced
  return ledgers.map((l, j) => {
    const paced = year.paced[j]!
    const required = year.required[j]!
    const taken = paced + shares[j]!
    return {
      start: year.top[j]!,
      booked: year.bookedBy[j]!,
      required,
      taken,
      aboveRequired: taken - required,
      movedToTaxable: moved > 0 && pacedSum > 0 ? (moved * paced) / pacedSum : 0,
      leftTheRun: year.exitBy[j]!,
      end: l.balance,
      last: year.last[j]!,
    }
  })
}

/**
 * The inherited ledgers' COMMITTED income in each of the first `rows` rows (U12, slice 2): what each row books plus
 * what its pace takes (KTD21, KTD25), on one deterministic walk with everyone alive and no last-source draw, each
 * ledger carried to the next row by its year's factor of `growth` (row 0 never reads it). The loop's own
 * functions, so the walk and the loop can never compute a row's terms differently. Read by the solver's anchor
 * (`solveAnchor.committedIncomeForYear`, through `simulate.inheritedCommittedIncomeSteady`) and the money picture's
 * savings-tax line. THROWS on any input `validateParams` refuses.
 */
export function inheritedCommittedIncome(
  input: readonly InheritedLedgerParams[],
  config: TaxOverlayConfig,
  people: readonly OverlayPerson[],
  horizon: number,
  rows: number,
  growth: SteadyGrowth,
): number[] {
  if (!Number.isInteger(rows) || rows < 0 || rows > horizon) {
    throw new Error(`[taxOverlay] inheritedCommittedIncome: ${rows} rows is outside the horizon [0, ${horizon}]`)
  }
  // One factor, or a by-year list: each factor the walk will read, checked before it starts.
  for (let t = 0; t < (typeof growth === 'number' ? 1 : rows - 1); t++) {
    const factor = steadyGrowthAt(growth, t)
    if (!(Number.isFinite(factor) && factor >= 0)) {
      throw new Error(`[taxOverlay] inheritedCommittedIncome: the growth factor must be finite and at least 0 (got ${factor}) — insight 010`)
    }
  }
  const ledgers = buildInheritedLedgers(input, config, people, horizon)
  if (!config.taxEnabled) throw new Error('[taxOverlay] inheritedCommittedIncome: unreachable — buildInheritedLedgers refuses tax off')
  const start = config.household.startCalendarYear
  const allAlive = people.map(() => true)
  const out: number[] = []
  for (let t = 0; t < rows; t++) {
    const year = inheritedYearTerms(ledgers, allAlive, start + t, t)
    out.push(year.draw.paced + year.draw.booked)
    if (t + 1 < rows) advanceInheritedLedgers(ledgers, year, 0, steadyGrowthAt(growth, t))
  }
  return out
}
