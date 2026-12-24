/**
 * The per-run CONSUMED-CONSTANT derivation (U14 S0.2 — the council's Attack-5 fold; the Act-4
 * reconciliation supersession item 5, insights 080/081/088).
 *
 * The oracle-cleared token's pinning clause evaluates over **the constants the graded run
 * actually consumes** — never the whole registry (a coarse whole-registry read would let a
 * directional NC out-year rate block a Florida household) and never a hand-maintained list
 * (which forks from the engine the first time an overlay gains or drops a constant read).
 * The set is DERIVED from the run's own built `SimulationParams`/`OverlayParams` — the
 * producer's-output shape: the features present on the params select the constant families
 * the engine (or the intake step that baked those features) reads.
 *
 * SOURCE-BINDING (the fold's second half): `consumedConstants.test.ts` greps the live
 * src tree for every registry entry's references and asserts this module's per-entry
 * inclusion agrees with reality — a mapping row that drifts from the engine's actual
 * consumption goes red there, so the mapping cannot silently rot into a hand list.
 *
 * TWO deliberate postures, both documented:
 *  - INTAKE-BAKED constants (the ACA age-rating curve behind the premium streams, the
 *    Medicare-extras typical behind resolved extras dollars, the contribution ceilings
 *    behind accumulation streams, the yield table behind the taxable yield profile): the engine never sees provenance (model.ts pins this),
 *    so presence of the baked FEATURE includes the constant. This can over-include (a
 *    household that hand-entered every dollar still counts the typical as consumed) —
 *    over-inclusion can only over-BLOCK/over-disclose, the conservative direction.
 *  - `solver.*` calibration entries are EXCLUDED from this walk: they are consumed by the
 *    validation harness itself, and their enforcement is the token's own
 *    `epsilon-uncalibrated` clause — including them here would double-report one fact.
 */
import type { SimulationParams } from '@shared/model'
import { ALL_CONSTANTS, isPricedState, marketplaceCountyPrices, marketplaceStateAgeCurves, marketplaceStateAverages } from '@engine/constants'
import { isUnsourced, type ConstantEntry } from '@engine/constants/types'
import { carriesHomeSale } from '@engine/homeSale'
import { cashRealReturn, productionMarket, survivorSpendingRatio } from '../reference/methodology'

/** One consumed entry: the registry key (or `methodology.*` pseudo-key) + the entry itself. */
export interface ConsumedConstant {
  readonly key: string
  readonly entry: ConstantEntry
}

/**
 * Registry entries with NO run-layer consumer (import-audited against src 2026-07-18; the
 * source-bind test re-asserts every row against the live tree): doc/meta/parked entries whose
 * VALUES price nothing in any run — the rule they describe is either code-embodied (the
 * mfj→single flip, deemed filing, the HSA spend rules), a vintage-stamp text (legalBasis), or a
 * parked reference figure (partA2026, acaPtc, magiDefinitions, obbbaHsa2026). A doc entry
 * that later goes directional must never falsely block a household — and if one ever GAINS a
 * run-layer importer, the source-bind test forces this set to shrink in the same change.
 *
 * `health.acaEnhancedSubsidyStatus` is excluded for a DIFFERENT reason: it is enforced by the
 * token's own ACA-freshness clause (one fact, one clause — including it here would
 * double-report it through the pinning walk).
 */
const NOT_RUN_CONSUMED: ReadonlySet<string> = new Set([
  'tax.legalBasis',
  'tax.mfjToSingleTransition',
  'tax.inOutRule',
  'socialSecurity.deemedFilingDobCutoff',
  'health.acaPtc',
  'health.partA2026',
  'health.magiDefinitions',
  'health.hsaFourthBucketRules',
  'health.obbbaHsa2026',
  'health.acaEnhancedSubsidyStatus',
])

/**
 * Derive the constants a run consumes, from its own built params/overlay.
 *
 * Family rules (each refined per-entry where the run's flags select within a family):
 *  - `tax.*` — consumed iff the tax overlay is ON (`overlay.taxEnabled`).
 *  - `state.*` — consumed iff `overlay.retirementState` is a PRICED state; only that state's
 *    entries (key prefix `state.<code>`), never a sibling state's. A state's inherited-IRA treatment
 *    (`state.<code>InheritedDistribution`, the Act 5 plan's U12) requires the run to carry an inherited IRA; its two
 *    home-sale treatments (`state.<code>HomeSaleGain(Not)Excludable`, gap 5's U8) a home sale on its one-time list (U9);
 *    its yearly-yield treatment (`state.<code>TaxableYield`, the yearly yield build's U4) a tax-on run carrying the profile;
 *    the limit in its own itemized list (`state.<code>ItemizedHomeCostsCap`) a run with costs to deduct.
 *  - `health.*` — consumed iff `overlay.healthcareEnabled`; the applicable-% table follows the
 *    run's regime flag (`enhancedSubsidies` selects the enhanced table, else the statutory
 *    cliff table — one regime per run); `medicareExtrasTypical` requires the priced extras
 *    stream to be present (intake-baked); `Unsourced` sentinels are excluded — they enforce
 *    themselves (`.value` throws in any run that truly consumes one) and the Medicare-trend
 *    block is the token's own S0.4 clause, keyed to the candidate set, not to a run.
 *    `longTermCareTrend` is consumed iff the run carries a care cost (`params.longTermCare`), with the health overlay on
 *    or off: intake baked the rate into the cost series.
 *  - `contributions.*` — consumed iff the accumulation construct is present (the intake's
 *    per-runway-year ceilings baked the contribution streams).
 *  - `workingYears.*` — consumed iff the construct carries W (`workingYearCostReal`, the pay check's
 *    key — the `medicareExtrasTypical` presence refinement): W keys the payroll tax and the earnings
 *    test, so a run without it reads none of the family, and a run with it reads every one (over-inclusion
 *    where no one is tested is the conservative side). No spine run carries W.
 *  - `yieldTable.*` — consumed iff a TAX-ON run carries the taxable yield profile (`overlay.taxableYield`, the yearly
 *    yield build's U3): intake baked the table into its `built` profile, and into its `pool` for every untyped account.
 *    A run whose every account is typed still carries `built` for the money the run itself moves into taxable money, so
 *    the presence of the profile includes the whole table (over-inclusion only over-discloses: each row is a
 *    methodology substrate, disclosed and never blocking). A tax-off run prices no yield.
 *  - `socialSecurity.*` — consumed iff any person, or a late spouse's record, carries a positive PIA (the pre-loop
 *    benefit sub-engine runs; the FRA tables resolve through every person's birth year).
 *  - `methodology.productionMarket` — consumed iff the run's market moments are byte-equal to
 *    the production default (a user override severs the constant from the run);
 *    `methodology.survivorSpendingRatio` — likewise on the ratio; `methodology.cashRealReturn` — likewise on the
 *    return a run's cash earns, so a run with no cash never reads it.
 */
export function consumedConstantEntries(params: SimulationParams): readonly ConsumedConstant[] {
  const out: ConsumedConstant[] = []
  const o = params.overlay

  const includeFamily = (prefix: string, perEntry?: (key: string) => boolean): void => {
    for (const [key, entry] of Object.entries(ALL_CONSTANTS)) {
      if (!key.startsWith(prefix)) continue
      if (NOT_RUN_CONSUMED.has(key)) continue // doc/meta/parked — see the set's contract
      if (isUnsourced(entry)) continue // self-enforcing; see the header
      if (perEntry !== undefined && !perEntry(key)) continue
      out.push({ key, entry })
    }
  }

  if (o?.taxEnabled === true) {
    includeFamily('tax.')
  }

  const state = o?.retirementState
  if (state !== undefined && isPricedState(state)) {
    const inheritedRides = o?.inheritedIras !== undefined
    // A home sale's two treatments (gap 5's U8): read only by a run whose list carries a sale (U9), never a gift-only
    // run (the state channels ride only beside a sale's figures).
    const homeSaleRides = carriesHomeSale(o?.oneTimeInflows) || params.careHome?.homeSale !== undefined
    // The yearly yield's treatment (U4): read only by a tax-on run that carries the yield profile.
    const yieldRides = o?.taxEnabled === true && o.taxableYield !== undefined
    includeFamily(`state.${state.toLowerCase()}`, (key) => {
      if (key.endsWith('InheritedDistribution')) return inheritedRides
      if (key.endsWith('HomeSaleGainExcludable') || key.endsWith('HomeSaleGainNotExcludable')) return homeSaleRides
      if (key.endsWith('TaxableYield')) return yieldRides
      // The state's own itemized list: read only by a run that enters costs to deduct.
      if (key.endsWith('ItemizedHomeCostsCap')) return o?.itemized !== undefined
      return true
    })
  }

  if (o?.healthcareEnabled === true) {
    const enhanced = o.enhancedSubsidies === true
    const extrasPriced = o.medicareExtrasMonthly !== undefined
    includeFamily('health.', (key) => {
      // The reverted table's coverage-year rows (gap 6's U12): every row under the cliff regime, none under the enhanced.
      if (key === 'health.acaApplicablePercentage' || key === 'health.acaApplicablePercentage2027') return !enhanced
      if (key === 'health.acaApplicablePercentageEnhanced') return enhanced
      if (key === 'health.medicareExtrasTypical') return extrasPriced
      // Long-term care's growth rides its own key below: a health-on run with no care cost reads none of it.
      if (key === 'health.longTermCareTrend') return false
      return true
    })
  }

  // Long-term care (Build 1): intake bakes the growth rate into each person's cost series, so the run consumed it exactly
  // when it carries the key, whatever the health overlay's switch says.
  if (params.longTermCare !== undefined) {
    includeFamily('health.longTermCareTrend')
  }

  // The marketplace prices B9 fills in (`src/intake/marketplaceFigures.ts`, his sit-down's note 26). Intake bakes them into
  // the premium stream, and the params can't say whose price it is, so a typed one lists them too (over-including, as the
  // extras do). By state: the county list where it has the state, the average where it doesn't, a state's own age curve.
  if (o?.healthcareEnabled === true && o.enrolledPremium !== undefined && o.retirementState !== undefined) {
    const state = o.retirementState
    const listed = marketplaceCountyPrices.value.states[state] !== undefined
    includeFamily('marketplace.', (key) => {
      if (key === 'marketplace.marketplaceCountyPrices') return listed
      if (key === 'marketplace.marketplaceStateAverages') return !listed && marketplaceStateAverages.value.monthlyAtAge40[state] !== undefined
      return marketplaceStateAgeCurves.value[state] !== undefined
    })
  }

  if (o?.accumulation !== undefined) {
    includeFamily('contributions.')
  }

  if (o?.accumulation?.workingYearCostReal !== undefined) {
    includeFamily('workingYears.')
  }

  if (o?.taxEnabled === true && o.taxableYield !== undefined) {
    includeFamily('yieldTable.')
  }

  if (params.people.some((p) => p.pia > 0) || (params.lateSpouse?.pia ?? 0) > 0) {
    includeFamily('socialSecurity.')
  }

  // Methodology substrate (reference layer — not in ALL_CONSTANTS): consumed only when the
  // run's params still carry the default's own bytes (a user override severs it).
  // His own growth or inflation (`params.market`'s means) leaves the swings B9's own, so the entry stays: it goes only where
  // neither swing is B9's figure any more.
  if (params.market.stock.stdDev === productionMarket.value.stock.stdDev || params.market.bond.stdDev === productionMarket.value.bond.stdDev) {
    out.push({ key: 'methodology.productionMarket', entry: productionMarket })
  }
  if (params.survivorSpendingRatio === survivorSpendingRatio.value) {
    out.push({ key: 'methodology.survivorSpendingRatio', entry: survivorSpendingRatio })
  }
  if (params.cash?.realReturn === cashRealReturn.value) {
    out.push({ key: 'methodology.cashRealReturn', entry: cashRealReturn })
  }

  return out
}
