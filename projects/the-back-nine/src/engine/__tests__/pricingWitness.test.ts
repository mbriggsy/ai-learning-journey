/**
 * THE PRICING WITNESS — the gate that makes a forgotten `ENGINE_PRICING_LEDGER` row LOUD (the
 * engine-domain council, 2026-09-27, Q5).
 *
 * A DRIFT DETECTOR, NOT A CORRECTNESS GOLDEN. Nothing here says any figure is RIGHT: the digests below
 * were pinned from the tree as it stood when the ledger shipped, and they prove only that the pricers'
 * outputs have not MOVED since. Correctness oracles live where DND 012 puts them — externally-derived
 * fixtures in each pricer's own test file (taxOverlay / stateTax / healthOverlay / medicarePricing /
 * frozenNominalDeflation …). A green digest here is never evidence a number is correct, and a red one is
 * never evidence it is wrong: it is evidence it CHANGED, and a changed price reaches every saved vault's
 * recompute — which the U13 honesty spine says may never happen with no note.
 *
 * HOW: per `PricingFamily`, a fixed probe grid runs through that family's EXPORTED PURE PRICERS only;
 * every output is quantized to WHOLE DOLLARS (`Math.round` — a sub-dollar float wobble is not a price
 * change) and folded into a djb2 digest (the `vintageStamps.test.ts` pattern). Each family's digest is
 * pinned beside the NEWEST ledger version that declares the family (`atVersion`; 0 when no row has yet —
 * `aca` today). A pricer change therefore reds here unless the SAME change appends a ledger row declaring
 * the family AND re-pins the digest at that row's version.
 *
 * THE CONTRIBUTIONS PROBE READS `@intake/sanity`: the per-runway-year contribution ceiling (the HSA
 * catch-up erosion, ledger v6) is intake-layer code the accumulation stream builder calls. ESLint's
 * layer ban exempts every `__tests__/` directory (`eslint.config.js` TEST_IGNORES), so the probe lives
 * here with its five siblings rather than in a second witness file. The ACA probe reads the intake
 * quote escalator for the same reason — it is how a saved marketplace quote maps into run params.
 *
 * THE SPENDING PROBE (ledger v11, the 2026-10-08 survivor-medical lean) reads `cashTermsForYear` — the
 * engine's exported, pure per-year cash seam — on an income-free couple, so each output IS the year's
 * spend: the couple years, and the survivor years with the entered out-of-pocket medical absent, 0,
 * inside S, and above S (the clamp). Its pin is the family's first; a planted pre-v11 composition (M
 * ignored) moves it 3,410,359,151 → 2,319,140,495, so the grid sees the change the row records.
 *
 * THE WORKING-YEAR FLOOR PROBES (ledger v12, 2026-10-20). The `tax` grid gained the floor's two exported
 * helpers (`prepareWorkingYearFloor` + `workingYearFederalCharge`, the exact calls the gross-up makes in a
 * §7-clamped year) over B, I, SS and the portfolio's own income, with the floor-ABSENT figure beside them;
 * the `stateTax` grid gained the wage axis (`clampedOrdinaryBase`) and the floor's state charge. When v12
 * appended, both pins read `'row-unpinned'` with the digest UNMOVED — the old grids could not see the
 * floor — so the grids were widened, not the pins merely bumped. The pre-v12 probes are kept as a
 * verbatim slice that still digests to the v6 pins (the floor is additive), and a "floor ignored" mutant
 * (the helper handed B = 0, or I = 0, or a zero wage) is kept as an arm that must move each digest.
 *
 * THE 3.8% SURTAX PROBES (ledger v13, 2026-11-29, the surtax build's U3). The `tax` grid gained the surtax: its pricer
 * (`netInvestmentIncomeTax`) and line helper, `ordinaryPlusCapitalGainsTax` with investment income over the line on each
 * side (investment income the smaller side, and MAGI's excess the smaller side) and each filing, and the floor helpers
 * with B's investment part. The pre-v12 probes stay a verbatim slice (investment income 0, so they still digest to the
 * v6 pin); the v12 floor probes keep their inputs, now handing the portfolio's gain as its investment income (the
 * gross-up's own call), so they move wherever a reading or the gain crosses the line. A planted "surtax ignored" arm
 * (every investment-income argument the grid controls handed 0) must move the digest — the v12 precedent.
 *
 * THE BASIS PROBES (ledger v14, 2026-12-02, the yearly yield build's commit A). No pricer moved: the year loop divides
 * the taxable basis by the price step each year, which the witness cannot see (WHAT IT CANNOT SEE, below). So both
 * grids gained a slice that composes the exported frame helper (`priceIndex.framePriceStep`) with the pricers the way
 * the loop does: a basis stepped from its build year, a draw's pro-rata gain on it, that gain priced federally and
 * through NC's and PA's channels. The earlier probes stay a verbatim slice that digests to the v13 `tax` pin and the
 * v12 `stateTax` pin (the change is additive to the pricers), and a planted "basis never shrinks" arm (every step
 * handed 1) must move each digest.
 *
 * THE YIELD PROBES (ledger v15, 2026-12-02, the yearly yield build's U4). The year loop charges a taxable account's yearly
 * yield through one exported mapping (`taxOverlay.taxableYieldReads`: which read each part reaches) and the pricers
 * already probed. So four grids gained a slice that composes the mapping with the pricers the way the loop does, each
 * part on its own and all four together: `tax` the federal total beside Social Security (the ordinary part in the
 * ordinary base, the long-term part in the gain, every taxable part in the surtax's investment income, the tax-free
 * interest in §86's provisional income only) and the clamped year's charge (the yield as portfolio income, its tax-free
 * interest on the charge's provisional-only argument); `stateTax` the state's own yield channel (the pricer moved: a new
 * profile treatment) and the floor's state charge with it; `aca` (declared for the first time, pinned at v0 until now)
 * the premium solve over components carrying tax-free interest; `medicare` the Medicare income (`irmaaMagi`) carrying it
 * and the bill at that income. The earlier probes stay a verbatim slice that digests to each family's pre-v15 pin, and a
 * planted "yield ignored" arm (every yield handed as $0) must move all four digests.
 *
 * THE KEYED PROBES (ledger v16, gap 6's U12). The poverty line and the reverted contribution table are keyed by
 * coverage year (`fplForHousehold(size, coverageYear)`, `acaTableForCoverageYear`) and the ACA solve's cliff compare is
 * raw. Every earlier `aca` probe now passes coverage year 2026, which reads exactly the old figures, so it stays a
 * verbatim slice that digests to the pre-v16 pin; the `aca` grid gained a slice over coverage years before, at and past
 * the two rows (the poverty line, the PTC through each year's table, the premium solve, and a household $0.50 either
 * side of a deflated limit), and a planted "keying ignored" arm (every year read as 2026) must move the digest.
 *
 * CROSS-ENGINE GUARD: every pricer here is basic IEEE arithmetic (no transcendental), but a probe value
 * whose fractional part sat within 1e-4 of .5 would still round on a knife edge. One arm asserts no
 * probe output does, so a CI Linux run can never flip a digest a Windows run pinned.
 *
 * WHAT IT CANNOT SEE (so no one reads a green run as total): only these pure pricers are probed. A change
 * in how they are COMPOSED — the tax overlay's gross-up fixed point (including WHICH years carry a
 * working-year floor, and the B / I `simulate.cashTermsForYear` hands it), the IRMAA two-year lag and survivor
 * filing flip, the RMD path, or `intakeMap`'s draft → params mapping beyond the quote escalator — can move
 * a saved household's recompute with every digest here unmoved. The ledger's append discipline still
 * binds those changes; this gate simply cannot enforce it for them.
 */
import { describe, expect, it } from 'vitest'
import { ENGINE_PRICING_LEDGER, type PricingFamily, type PricingLedgerRow } from '@engine/pricingVersion'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import {
  deductionStack,
  netInvestmentIncomeTax,
  netInvestmentIncomeTaxLine,
  ordinaryIncomeTax,
  ordinaryPlusCapitalGainsTax,
  taxableSocialSecurity,
} from '@engine/taxCore'
import { stateIncomeTax, type StateTaxYearContext } from '@engine/stateTax'
import {
  acaMagi,
  acaTableForCoverageYear,
  boundPartBPricingSchedule,
  fplForHousehold,
  irmaaBillScalesFor,
  irmaaScheduleAsCompared,
  type ComparedIrmaaSchedule,
  irmaaTierSurchargeMonthly,
  irmaaMagi,
  medicareAnnualCost,
  medicareExtrasGrowth,
  outOfPocketGrowthFactors,
  slidingScalePtc,
  solveAcaFundedGross,
  type FundNet,
  type GrossUpSolution,
} from '@engine/healthOverlay'
import { irmaaMagiAtFill, irmaaTierStepLine, medicareTierAim, nextIrmaaStep, acaMagiAtFill, type CommittedYearIncome } from '@engine/magiLandscape'
import { acaApplicablePercentage, acaApplicablePercentageEnhanced, irmaa, PRICED_STATES } from '@engine/constants'
import { FILING_STATUSES, type AccountKind, type FilingStatus, type MarketAssumptions, type PersonInputs, type SimulationParams, type TaxableYieldYear } from '@shared/model'
import { cashRealReturn } from '@engine/reference/methodology'
import { earningsTestSchedule } from '@engine/earningsTest'
import { cashTermsForYear, personOffsetsFor, steadyGrowthFactor, withCash } from '@engine/simulate'
import { prepareWorkingYearFloor, taxableYieldReads, workingYearFederalCharge, workingYearStateCharge } from '@engine/taxOverlay'
import { framePriceStep } from '@engine/priceIndex'
import { householdBenefits, type BenefitPerson } from '@engine/socialSecurityBenefit'
import { survivalToYear } from '@engine/longevity'
import { annualAdditionsCeilingFor, annualAdditionsCeilingInYear, contributionCeilingInYear } from '@intake/sanity'
import { escalateQuote, marketplacePriceByYear } from '@intake/intakeMap'

// =============================================================================================
// The probe grids — one per family. Each `run` returns labelled RAW outputs (labels feed the guard's
// messages, never the digest); `perturb` nudges ONE probe input for the non-vacuity arm.
// =============================================================================================

type Probed = ReadonlyArray<readonly [label: string, raw: number]>
interface FamilyProbe<G> {
  readonly grid: G
  readonly run: (g: G) => Probed
  /** One probe input moved — the family's digest must move with it (else its probes are blind). */
  readonly perturb: (g: G) => G
}
/** Erase the grid type so the six probes share one Record (no `any`). */
interface ErasedProbe {
  readonly values: () => Probed
  readonly perturbedValues: () => Probed
}
const erase = <G,>(p: FamilyProbe<G>): ErasedProbe => ({
  values: () => p.run(p.grid),
  perturbedValues: () => p.run(p.perturb(p.grid)),
})
/** A null (uncapped / no-step) answer, as a whole-dollar sentinel that no real price takes. */
const NONE = -1

// ── THE PUBLISHED-LINE AIM (ledger v18, gap 6's U5 step (4)). No pricer moved: every Medicare rail, anchor and line fill
//    now aims at `magiLandscape.medicareTierAim` (the line already printed, bill Y + 1's for income year Y), which the
//    witness cannot see through the pricers alone. So four grids gained a slice that fills a committed year to each
//    tier's aim (the fill the bracket-fill order's Medicare rail makes) and prices that fill the way the year loop does:
//    `medicare` the aim itself and the Medicare income and bill at the fill, `tax` the federal tax on it, `stateTax` NC's
//    and PA's tax on it, `aca` the premium credit at its marketplace income (a year both billed and on the marketplace).
//    `targetFor` is the seam the planted "aim ignored" arm hands the line's own last safe dollar. ─────────────────────
interface AimGrid {
  readonly years: readonly number[]
  readonly committed: ReadonlyArray<Omit<CommittedYearIncome, 'calendarYear' | 'priceShift'>>
}
const AIM_GRID: AimGrid = {
  years: [2026, 2027, 2030, 2034, 2041],
  committed: [
    { rmd: 40_013.37, conversion: 0, ongoingTaxable: 30_007.11, ssBenefit: 61_031.67, filing: 'mfj', count65: 2 },
    { rmd: 0, conversion: 0, ongoingTaxable: 12_003.31, ssBenefit: 37_023.47, filing: 'mfj', count65: 1 },
    { rmd: 31_011.29, conversion: 0, ongoingTaxable: 9_011.23, ssBenefit: 30_017.19, filing: 'single', count65: 1 },
    // Committed Medicare income about $227,900, between the first tier's aim and its line in every year probed: KTD7's $0.
    { rmd: 126_013.43, conversion: 0, ongoingTaxable: 50_003.17, ssBenefit: 61_031.67, filing: 'mfj', count65: 2 },
  ],
}
type AimTarget = (compared: ComparedIrmaaSchedule, tierIndex: number, filing: FilingStatus) => number
const SHIPPED_AIM: AimTarget = medicareTierAim
const LINE_AIM: AimTarget = (compared, tierIndex, filing) => irmaaTierStepLine(compared, tierIndex, filing).lastSafeMagi
/** The largest fill keeping the year's Medicare income at or under `target` (a bisection over the shipped metric), or
 *  0 where committed income is already past it — the room the rail fills. */
const fillUnder = (c: CommittedYearIncome, target: number): number => {
  if (irmaaMagiAtFill(c, 0) > target) return 0
  let lo = 0
  let hi = target + 1
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (irmaaMagiAtFill(c, mid) <= target) lo = mid
    else hi = mid
  }
  return lo
}
const aimFills = (g: AimGrid, targetFor: AimTarget): Array<{ at: string; c: CommittedYearIncome; compared: ComparedIrmaaSchedule; target: number; fill: number }> => {
  const out: Array<{ at: string; c: CommittedYearIncome; compared: ComparedIrmaaSchedule; target: number; fill: number }> = []
  for (const calendarYear of g.years) {
    const compared = irmaaScheduleAsCompared(irmaa.value, calendarYear, 0)
    g.committed.forEach((base, n) => {
      const c: CommittedYearIncome = { ...base, calendarYear, priceShift: 0 }
      for (const tierIndex of [0, 1, 4]) {
        const target = targetFor(compared, tierIndex, c.filing)
        out.push({ at: `committed#${n} ${c.filing} tier${tierIndex + 1} ${calendarYear}`, c, compared, target, fill: fillUnder(c, target) })
      }
    })
  }
  return out
}
const ordinaryAt = (c: CommittedYearIncome, fill: number): number => c.rmd + c.conversion + c.ongoingTaxable + fill
const ssTaxableAt = (c: CommittedYearIncome, fill: number): number => taxableSocialSecurity(ordinaryAt(c, fill), c.ssBenefit, c.filing, c.calendarYear, 0)
const taxAimProbes = (g: AimGrid, targetFor: AimTarget = SHIPPED_AIM): Probed =>
  aimFills(g, targetFor).map(({ at, c, fill }) => [`aim federal ${at}`, ordinaryIncomeTax(ordinaryAt(c, fill) + ssTaxableAt(c, fill), c.filing, c.count65, c.calendarYear, 0)] as const)
const stateAimProbes = (g: AimGrid, targetFor: AimTarget = SHIPPED_AIM): Probed =>
  aimFills(g, targetFor).flatMap(({ at, c, fill }) =>
    PRICED_STATES.map(
      (state) =>
        [
          `aim stateIncomeTax ${state} ${at}`,
          stateIncomeTax({ state, filing: c.filing, calendarYear: c.calendarYear, priceShift: 0, minLivingAge: 66, pretaxDistribution: c.rmd + fill, conversion: c.conversion, ongoingTaxable: c.ongoingTaxable, realizedGain: 0, ssBenefitTaxable: ssTaxableAt(c, fill) }),
        ] as const,
    ),
  )
const medicareAimProbes = (g: AimGrid, targetFor: AimTarget = SHIPPED_AIM): Probed =>
  aimFills(g, targetFor).flatMap(({ at, c, compared, target, fill }) => {
    const bill = boundPartBPricingSchedule(c.calendarYear + compared.magiLookbackYears, 1, 0, undefined)[0]!
    const magi = irmaaMagiAtFill(c, fill)
    return [
      [`aim target ${at}`, target],
      [`aim irmaaMagi ${at}`, magi],
      [`aim medicareAnnualCost ${at}`, medicareAnnualCost(magi, c.filing, 2, compared, bill.baseMonthlyReal, bill.scales)],
    ] as const
  })
const acaAimProbes = (g: AimGrid, targetFor: AimTarget = SHIPPED_AIM): Probed =>
  aimFills(g, targetFor).map(({ at, c, fill }) => {
    const fpl = fplForHousehold(c.filing === 'mfj' ? 2 : 1, c.calendarYear, 0)
    return [`aim PTC ${at}`, slidingScalePtc(acaMagiAtFill(c, fill), 24_700, fpl, acaTableForCoverageYear(false, c.calendarYear))] as const
  })

// ── tax: the deduction stack (+ the windowed, deflated, per-person senior bonus), §86 SS taxation
//    (deflated thresholds), ordinary tax, ordinary + LTCG — and (ledger v12) the working-year tax
//    floor's two exported helpers, with the floor-absent figure beside them ────────────────────────
/** The working-year tax floor's probe (ledger v12, 2026-10-20): `prepareWorkingYearFloor` +
 *  `workingYearFederalCharge` — the exact helpers `solveGrossWithdrawal` calls in a §7-clamped year —
 *  over the outside income B (taxable pay + clamped ongoing taxable) and I (entered working-year
 *  investment income, the three readings), beside SS and the portfolio's own ordinary / gain income P.
 *  The floor-ABSENT figure (the gross-up's own pre-floor expression, T(P, ss)) rides the digest too: it
 *  is the control the B = I = 0 corner must reproduce bit for bit (R3 — the arm below). */
interface FloorGrid {
  readonly years: readonly number[]
  readonly ss: readonly number[]
  /** B — the outside ordinary base. */
  readonly bases: readonly number[]
  /** I — the entered working-year investment income. */
  readonly investments: readonly number[]
  /** P — what the portfolio supplies: [ordinary (RMD/draw/conversion), realized gain]. */
  readonly portfolio: ReadonlyArray<readonly [ordinary: number, gain: number]>
}
/** The 3.8% surtax's probe (ledger v13, 2026-11-29): the pricer and its line over investment income × MAGI (each
 *  side binding, both filings, the anchor and deflated years); the federal total over ordinary × gain × investment
 *  income; and the floor helpers with B's investment part (B, I and the portfolio's own gain as its investment
 *  income). */
interface SurtaxGrid {
  readonly years: readonly number[]
  /** Investment income (Form 8960 line 12). */
  readonly investment: readonly number[]
  /** MAGI (line 13): under, near and over both lines. */
  readonly magis: readonly number[]
  /** [ordinary, gain, investment] for `ordinaryPlusCapitalGainsTax` — rent and an IRA draw in the ordinary half. */
  readonly totals: ReadonlyArray<readonly [ordinary: number, gain: number, investment: number]>
  /** The floor: [B, I, B's investment part] and the portfolio's [ordinary, gain]. */
  readonly floorOutside: ReadonlyArray<readonly [b: number, i: number, bInv: number]>
  readonly floorPortfolio: ReadonlyArray<readonly [ordinary: number, gain: number]>
  readonly floorSs: readonly number[]
}
interface TaxGrid {
  readonly years: readonly number[]
  readonly magis: readonly number[]
  readonly ssOther: readonly number[]
  readonly ssBenefit: readonly number[]
  readonly ordinary: readonly number[]
  readonly gains: readonly number[]
  readonly floor: FloorGrid
  readonly surtax: SurtaxGrid
}
const count65sFor = (filing: FilingStatus): readonly number[] => (filing === 'mfj' ? [0, 1, 2] : [0, 1])
/** The gross-up's floor-ABSENT federal expression — the §86 provisional over ordinary + gain, the taxable
 *  SS added to the ordinary base, the gain stacked on top (`taxOverlay.federalTaxBesideSs`'s order of
 *  operations, which is module-private; re-composed here from the same exported pricers). The gain is the
 *  year's investment income (ledger v13: the gross-up hands the draw's gain to the surtax). */
const floorAbsentTax = (ordinary: number, gain: number, ss: number, filing: FilingStatus, c: number, y: number): number =>
  ordinaryPlusCapitalGainsTax(ordinary + taxableSocialSecurity(ordinary + gain, ss, filing, y, 0), gain, gain, filing, c, y, 0, undefined)
/** The pre-v12 tax probes, VERBATIM — kept as their own slice so the arm below can prove the floor is
 *  purely additive: this slice still digests to the v6 pin. Since ledger v13 the federal total takes a required
 *  investment-income argument; this slice hands it 0, so every output here is the pre-surtax figure bit for bit. */
const taxLegacyProbes = (g: TaxGrid): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const filing of FILING_STATUSES) {
    for (const y of g.years) {
      for (const c of count65sFor(filing)) {
        for (const m of g.magis) out.push([`deductionStack ${filing} ${c}×65 magi ${m} ${y}`, deductionStack(filing, c, m, y, 0, undefined)])
        for (const o of g.ordinary) out.push([`ordinaryIncomeTax ${filing} ${c}×65 ${o} ${y}`, ordinaryIncomeTax(o, filing, c, y, 0)])
        for (const o of g.ordinary.slice(0, 3)) {
          for (const gain of g.gains) {
            out.push([`ordinary+LTCG ${filing} ${c}×65 ${o}+${gain} ${y}`, ordinaryPlusCapitalGainsTax(o, gain, 0, filing, c, y, 0, undefined)])
          }
        }
      }
      for (const o of g.ssOther) {
        for (const b of g.ssBenefit) out.push([`taxableSS ${filing} other ${o} benefit ${b} ${y}`, taxableSocialSecurity(o, b, filing, y, 0)])
      }
    }
  }
  return out
}
/** The floor probes. `outsideFor` is the seam the planted "floor ignored" mutant is recorded through
 *  (the B the helper is handed) — identity here. `portfolioInvestmentFor` is the seam the planted "surtax ignored"
 *  mutant is recorded through (the investment income the charge is handed) — the portfolio's gain here, as the
 *  gross-up hands it (ledger v13). */
const taxFloorProbes = (
  f: FloorGrid,
  outsideFor: (b: number, i: number) => { ordinaryBase: number; investmentIncome: number; ordinaryBaseInvestment: number } = (b, i) => ({ ordinaryBase: b, investmentIncome: i, ordinaryBaseInvestment: 0 }),
  portfolioInvestmentFor: (pg: number) => number = (pg) => pg,
): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const filing of FILING_STATUSES) {
    for (const y of f.years) {
      for (const c of count65sFor(filing)) {
        for (const ss of f.ss) {
          for (const [po, pg] of f.portfolio) {
            out.push([`floor-absent ${filing} ${c}×65 ss ${ss} P ${po}+${pg} ${y}`, floorAbsentTax(po, pg, ss, filing, c, y)])
          }
          for (const b of f.bases) {
            for (const i of f.investments) {
              const floor = prepareWorkingYearFloor(outsideFor(b, i), { ssBenefit: ss, filing, count65: c, calendarYear: y, priceShift: 0, minLivingAge: 60 })
              for (const [po, pg] of f.portfolio) {
                const charge = workingYearFederalCharge(floor, po, pg, portfolioInvestmentFor(pg), 0, undefined)
                const at = `${filing} ${c}×65 ss ${ss} B ${b} I ${i} P ${po}+${pg} ${y}`
                out.push([`floor tax ${at}`, charge.tax])
                out.push([`floor ssTaxable ${at}`, charge.ssTaxable])
              }
            }
          }
        }
      }
    }
  }
  return out
}
/** The surtax probes (ledger v13). `investmentFor` is the seam the planted "surtax ignored" mutant is recorded through
 *  (every investment-income argument this slice hands a pricer) — identity here; `bInvFor` the seam a "B's investment
 *  part ignored" mutant is recorded through. */
const taxSurtaxProbes = (
  g: SurtaxGrid,
  investmentFor: (inv: number) => number = (inv) => inv,
  bInvFor: (bInv: number) => number = (bInv) => bInv,
): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const filing of FILING_STATUSES) {
    for (const y of g.years) {
      out.push([`niit line ${filing} ${y}`, netInvestmentIncomeTaxLine(filing, y, 0)])
      for (const inv of g.investment) {
        for (const m of g.magis) out.push([`niit ${filing} nii ${inv} magi ${m} ${y}`, netInvestmentIncomeTax(investmentFor(inv), m, filing, y, 0)])
      }
      for (const c of count65sFor(filing)) {
        for (const [o, gain, inv] of g.totals) {
          out.push([`ordinary+LTCG+NIIT ${filing} ${c}×65 ${o}+${gain} nii ${inv} ${y}`, ordinaryPlusCapitalGainsTax(o, gain, investmentFor(inv), filing, c, y, 0, undefined)])
        }
        for (const ss of g.floorSs) {
          for (const [b, i, bInv] of g.floorOutside) {
            const floor = prepareWorkingYearFloor(
              { ordinaryBase: b, investmentIncome: i, ordinaryBaseInvestment: bInvFor(investmentFor(bInv)) },
              { ssBenefit: ss, filing, count65: c, calendarYear: y, priceShift: 0, minLivingAge: 60 },
            )
            for (const [po, pg] of g.floorPortfolio) {
              const charge = workingYearFederalCharge(floor, po, pg, investmentFor(pg), 0, undefined)
              const at = `${filing} ${c}×65 ss ${ss} B ${b} I ${i} Binv ${bInv} P ${po}+${pg} ${y}`
              out.push([`surtax floor tax ${at}`, charge.tax])
              out.push([`surtax floor base ${at}`, floor.readings.reduce((m, r) => Math.max(m, r.baseTax), 0) - floor.zeroTax])
            }
          }
        }
      }
    }
  }
  return out
}

/** The taxable basis's price frame (ledger v14). A basis typed in a build year, stepped by `framePriceStep` for
 *  each year it is held (1 before B′, the later of the build year and the index's anchor), then a draw's pro-rata gain
 *  on it: gain = draw × (1 − stepped basis ÷ value), floored at 0. `stepFor` is the seam the planted "basis never
 *  shrinks" mutant is recorded through (every step handed 1) — identity here. */
interface BasisGrid {
  /** Build years: before the anchor (an aged plant), at it, and after it. */
  readonly builds: readonly number[]
  /** Years held before the draw. */
  readonly spans: readonly number[]
  /** [value, typed basis, draw] — a draw under the value, on a low and a high basis. */
  readonly draws: ReadonlyArray<readonly [value: number, basis: number, draw: number]>
  /** The ordinary income the gain stacks on. */
  readonly ordinary: readonly number[]
}
const steppedGains = (g: BasisGrid, stepFor: (step: number) => number): Array<readonly [string, number, number]> => {
  const out: Array<readonly [string, number, number]> = []
  for (const build of g.builds) {
    for (const span of g.spans) {
      let deflator = 1
      for (let k = 0; k < span; k++) {
        const step = stepFor(framePriceStep(build, build + k, 0))
        if (step !== 1) deflator *= step
      }
      for (const [value, basis, draw] of g.draws) {
        out.push([`built ${build} held ${span} value ${value} basis ${basis} draw ${draw}`, build + span, Math.max(0, draw * (1 - basis / deflator / value))])
      }
    }
  }
  return out
}
const taxBasisProbes = (g: BasisGrid, stepFor: (step: number) => number = (step) => step): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const build of g.builds) {
    for (let c = build; c < build + 8; c++) out.push([`frame step built ${build} ${c}`, stepFor(framePriceStep(build, c, 0))])
  }
  for (const [at, year, gain] of steppedGains(g, stepFor)) {
    out.push([`stepped gain ${at}`, gain])
    for (const filing of FILING_STATUSES) {
      for (const o of g.ordinary) out.push([`stepped gain tax ${filing} ordinary ${o} ${at}`, ordinaryPlusCapitalGainsTax(o, gain, gain, filing, 0, year, 0, undefined)])
    }
  }
  return out
}
const stateBasisProbes = (g: BasisGrid, stepFor: (step: number) => number = (step) => step): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const [at, calendarYear, gain] of steppedGains(g, stepFor)) {
    // The state rate tables begin in 2026 and refuse an earlier year (burned/062); an aged plant's earlier draws are the
    // federal slice's alone.
    if (calendarYear < 2026) continue
    for (const state of PRICED_STATES) {
      for (const filing of FILING_STATUSES) {
        out.push([
          `stepped gain stateIncomeTax ${state} ${filing} ${at}`,
          stateIncomeTax({ state, filing, calendarYear, priceShift: 0, minLivingAge: 62, pretaxDistribution: 0, conversion: 0, ongoingTaxable: 0, realizedGain: gain, ssBenefitTaxable: 0 }),
        ])
      }
    }
  }
  return out
}
/** One grid both families read (the same stepped gains, priced federally and by the states). */
const BASIS_GRID: BasisGrid = {
  builds: [2020, 2024, 2026, 2028],
  spans: [0, 1, 2, 5, 15],
  draws: [
    [1_000_013.37, 600_007.41, 120_011.29],
    [250_019.83, 231_003.17, 61_007.53],
  ],
  ordinary: [40_013.37, 230_029.11],
}

/** The yearly yield's grid (ledger v15): each part alone, then all four (odd cents: the rounding guard below), beside
 *  two benefit levels and two incomes (an under-the-line one, and one past the surtax's line with a draw's gain). */
interface YieldGrid {
  readonly years: readonly number[]
  readonly yields: readonly TaxableYieldYear[]
  readonly ss: readonly number[]
  /** [ordinary, gain] the yield joins. */
  readonly other: ReadonlyArray<readonly [ordinary: number, gain: number]>
}
const YIELD_GRID: YieldGrid = {
  years: [2026, 2031, 2046],
  yields: [
    { ordinary: 3_607.13, qualified: 0, capitalGainDistributions: 0, taxFree: 0 },
    { ordinary: 0, qualified: 6_011.29, capitalGainDistributions: 0, taxFree: 0 },
    { ordinary: 0, qualified: 0, capitalGainDistributions: 1_203.41, taxFree: 0 },
    { ordinary: 0, qualified: 0, capitalGainDistributions: 0, taxFree: 1_807.53 },
    { ordinary: 21_019.37, qualified: 13_007.71, capitalGainDistributions: 4_003.19, taxFree: 9_011.83 },
  ],
  ss: [0, 37_023.47],
  other: [
    [40_013.37, 0],
    [230_029.11, 20_017.43],
  ],
}
/** The seam the planted "yield ignored" mutant is recorded through (every yield the slice hands a pricer) — identity. */
type YieldFor = (y: TaxableYieldYear) => TaxableYieldYear
const SAME_YIELD: YieldFor = (y) => y
const NO_YIELD: YieldFor = () => ({ ordinary: 0, qualified: 0, capitalGainDistributions: 0, taxFree: 0 })
const yieldLabel = (y: TaxableYieldYear): string => `yield ${y.ordinary}/${y.qualified}/${y.capitalGainDistributions}/${y.taxFree}`
/** `tax`: the mapping's reads, the federal total as the gross-up composes it, and the clamped year's charge. */
const taxYieldProbes = (g: YieldGrid, yieldFor: YieldFor = SAME_YIELD): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const y of g.yields) {
    const r = taxableYieldReads(yieldFor(y))
    const at = yieldLabel(y)
    out.push([`yield reads ordinary ${at}`, r.ordinary], [`yield reads longTerm ${at}`, r.longTerm], [`yield reads investment ${at}`, r.investment])
    out.push([`yield reads taxFree ${at}`, r.taxFree], [`yield reads stateBase ${at}`, r.stateBase], [`yield reads basisCredit ${at}`, r.basisCredit])
    for (const filing of FILING_STATUSES) {
      for (const year of g.years) {
        for (const ss of g.ss) {
          const floor = prepareWorkingYearFloor(
            { ordinaryBase: 102_003.67, investmentIncome: 10_007.23, ordinaryBaseInvestment: 0 },
            { ssBenefit: ss, filing, count65: 0, calendarYear: year, priceShift: 0, minLivingAge: 60 },
          )
          for (const [o, gain] of g.other) {
            const where = `${filing} ss ${ss} other ${o}+${gain} ${at} ${year}`
            const ssTaxable = taxableSocialSecurity(o + r.ordinary + gain + r.longTerm + r.taxFree, ss, filing, year, 0)
            out.push([`yield taxable SS ${where}`, ssTaxable])
            out.push([`yield federal ${where}`, ordinaryPlusCapitalGainsTax(o + r.ordinary + ssTaxable, gain + r.longTerm, gain + r.investment, filing, 0, year, 0, undefined)])
            const charge = workingYearFederalCharge(floor, o + r.ordinary, gain + r.longTerm, gain + r.investment, r.taxFree, undefined)
            out.push([`yield floor tax ${where}`, charge.tax], [`yield floor ssTaxable ${where}`, charge.ssTaxable])
          }
        }
      }
    }
  }
  return out
}
/** `stateTax`: the state's own yield channel (NC and PA at the flat rate at any age, FL none), and the floor's state charge. */
const stateYieldProbes = (g: YieldGrid, yieldFor: YieldFor = SAME_YIELD): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const y of g.yields) {
    const r = taxableYieldReads(yieldFor(y))
    for (const state of PRICED_STATES) {
      for (const filing of FILING_STATUSES) {
        for (const calendarYear of g.years) {
          for (const minLivingAge of [58, 62]) {
            out.push([
              `yield stateIncomeTax ${state} ${filing} ${calendarYear} age ${minLivingAge} ${yieldLabel(y)}`,
              stateIncomeTax({ state, filing, calendarYear, priceShift: 0, minLivingAge, pretaxDistribution: 0, conversion: 0, ongoingTaxable: 30_011.17, realizedGain: 0, ssBenefitTaxable: 0, taxableYield: r.stateBase }),
            ])
          }
          const floor = prepareWorkingYearFloor(
            { ordinaryBase: 102_003.67, investmentIncome: 0, ordinaryBaseInvestment: 0 },
            { ssBenefit: 0, filing, count65: 0, calendarYear, priceShift: 0, pricedState: state, minLivingAge: 58 },
          )
          out.push([
            `yield workingYearStateCharge ${state} ${filing} ${calendarYear} ${yieldLabel(y)}`,
            workingYearStateCharge(floor, { pretaxDistribution: 12_003.31, conversion: 0, ongoingTaxable: 0, realizedGain: 7_009.87, ssBenefitTaxable: 0, taxableYield: r.stateBase }),
          ])
        }
      }
    }
  }
  return out
}

/** The tax inputs carry ODD CENTS on purpose: round-dollar inputs × the statutory rates (10/12/15/22/
 *  24/32/35/37 %, the 6 % phase-out, the 50/85 % SS inclusions) land EXACTLY on $x.50 — 75 such probe
 *  outputs in the first cut — which the cross-engine guard below refuses. Exact is not the hazard
 *  (IEEE basic arithmetic is identical everywhere), but a digest is only as robust as its most
 *  knife-edged value, so the grid is moved off the edge rather than the guard relaxed. The floor grid
 *  follows the same rule; its years straddle the senior-bonus window (2027 in, 2030 out) and a deflated
 *  §86 year (2041), its B values both sides of the deduction and across brackets, its I values the
 *  `dip`-scale and a gain-dominant one, its P values a conversion, a mixed draw and a large RMD. Its
 *  large SS value carries a tax of its own (T(0, ss) > 0) in the deflated years, where the floor's
 *  EXACTNESS branch is what keeps the B = I = 0 corner bit-exact — the control arm below reads it. */
const TAX: FamilyProbe<TaxGrid> = {
  grid: {
    years: [2025, 2026, 2027, 2028, 2029, 2031, 2036, 2046, 2061],
    magis: [0, 70_003.17, 150_011.29, 180_023.41, 230_037.53, 260_049.67, 320_061.79, 500_073.91],
    ssOther: [0, 9_011.23, 21_029.61, 33_041.07, 47_059.87, 80_071.53],
    ssBenefit: [0, 18_017.19, 37_023.47, 61_031.67],
    ordinary: [20_013.37, 60_047.11, 120_089.73, 250_131.19, 600_173.83],
    gains: [0, 40_021.29, 150_067.41],
    floor: {
      years: [2026, 2027, 2030, 2041],
      ss: [0, 31_013.29, 143_013.29],
      bases: [0, 21_011.37, 102_003.67, 251_029.13],
      investments: [0, 10_007.23, 80_011.59],
      portfolio: [
        [0, 0],
        [34_001.19, 0],
        [12_003.31, 7_009.87],
        [90_021.53, 0],
      ],
    },
    // Ledger v13: both lines' neighbourhoods at the anchor and two deflated years (2036, 2066), investment income
    // under and over each MAGI excess, and a floor whose B carries rent (its investment part) beside I.
    surtax: {
      years: [2026, 2036, 2066],
      investment: [0, 13_007.41, 65_011.23, 240_017.19],
      magis: [150_003.37, 210_007.53, 267_511.71, 317_513.39, 520_019.17],
      totals: [
        [227_513.33, 40_007.29, 65_013.47],
        [277_517.41, 40_007.29, 65_013.47],
        [140_009.63, 0, 140_009.63],
        [90_011.17, 300_013.21, 300_013.21],
        [600_017.39, 25_003.13, 25_003.13],
      ],
      floorOutside: [
        [262_011.37, 21_003.41, 26_401.19],
        [180_007.13, 50_009.27, 0],
        [95_003.71, 120_011.53, 60_007.29],
      ],
      floorPortfolio: [
        [0, 0],
        [34_001.19, 0],
        [0, 100_003.17],
      ],
      floorSs: [0, 61_013.29],
    },
  },
  run: (g) => [...taxLegacyProbes(g), ...taxFloorProbes(g.floor), ...taxSurtaxProbes(g.surtax), ...taxBasisProbes(BASIS_GRID), ...taxYieldProbes(YIELD_GRID), ...taxAimProbes(AIM_GRID)],
  perturb: (g) => ({ ...g, magis: g.magis.map((m) => (m === 150_011.29 ? 151_011.29 : m)) }),
}

// ── stateTax: the three priced profiles (NC deflated deduction + stepped rate, PA's class base and
//    59½ gate, FL's structural zero) ───────────────────────────────────────────────────────────────
type StateChannels = Pick<StateTaxYearContext, 'pretaxDistribution' | 'conversion' | 'ongoingTaxable' | 'realizedGain' | 'ssBenefitTaxable'>
interface StateGrid {
  readonly years: readonly number[]
  readonly ages: readonly number[]
  readonly channels: readonly StateChannels[]
  /** The working-year floor's WAGE axis (ledger v12): `clampedOrdinaryBase` — a clamped year's outside
   *  ordinary income B + I, which NC's AGI-derived base takes and PA / FL ignore structurally. The
   *  ABSENT value is the legacy slice above it (kept verbatim). */
  readonly wages: readonly number[]
  /** The floor's state half (`workingYearStateCharge`): [B, I] pairs, at a subset of the years. */
  readonly floorOutside: ReadonlyArray<readonly [b: number, i: number]>
  readonly floorYears: readonly number[]
}
/** The pre-v12 state probes, VERBATIM (the channel grid with no wage) — the slice the arm below proves
 *  still digests to the v6 pin. */
const stateLegacyProbes = (g: StateGrid): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const state of PRICED_STATES) {
    for (const filing of FILING_STATUSES) {
      for (const calendarYear of g.years) {
        for (const minLivingAge of g.ages) {
          g.channels.forEach((ch, i) => {
            out.push([
              `stateIncomeTax ${state} ${filing} ${calendarYear} age ${minLivingAge} channels#${i}`,
              stateIncomeTax({ state, filing, calendarYear, priceShift: 0, minLivingAge, ...ch }),
            ])
          })
        }
      }
    }
  }
  return out
}
/** The wage axis and the floor's state charge. `wageFor` is the planted-mutant seam (the base the
 *  pricer is handed) — identity here. */
const stateWageProbes = (g: StateGrid, wageFor: (w: number) => number = (w) => w): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const state of PRICED_STATES) {
    for (const filing of FILING_STATUSES) {
      for (const calendarYear of g.years) {
        for (const minLivingAge of g.ages) {
          g.channels.forEach((ch, i) => {
            for (const w of g.wages) {
              out.push([
                `stateIncomeTax ${state} ${filing} ${calendarYear} age ${minLivingAge} channels#${i} wage ${w}`,
                stateIncomeTax({ state, filing, calendarYear, priceShift: 0, minLivingAge, ...ch, clampedOrdinaryBase: wageFor(w) }),
              ])
            }
          })
        }
      }
      for (const calendarYear of g.floorYears) {
        for (const [b, i] of g.floorOutside) {
          const floor = prepareWorkingYearFloor(
            { ordinaryBase: wageFor(b), investmentIncome: i, ordinaryBaseInvestment: 0 },
            { ssBenefit: 0, filing, count65: 0, calendarYear, priceShift: 0, pricedState: state, minLivingAge: 58 },
          )
          g.channels.forEach((ch, k) => {
            out.push([`workingYearStateCharge ${state} ${filing} ${calendarYear} B ${b} I ${i} channels#${k}`, workingYearStateCharge(floor, ch)])
          })
        }
      }
    }
  }
  return out
}
/** What lowers a federal-income base (ledger v34): a past loss, a gift sent straight from an IRA, and the costs a state's own
 *  list may hold, each alone and all together, retired and in the floor's state charge. `ignored` is the planted mutant: the
 *  three fields left out, which is how the state was priced before. */
const LOWERED_ITEMS = { propertyTax: 15_011.17, stateTax: 0, homeInterest: 9_007.31, giving: 12_003.41, medical: 0 }
const LOWERED: ReadonlyArray<readonly [string, Pick<StateTaxYearContext, 'capitalLossTaken' | 'iraGift' | 'items'>]> = [
  ['loss', { capitalLossTaken: 8_009.23 }],
  ['gift', { iraGift: 10_013.37 }],
  ['items', { items: LOWERED_ITEMS }],
  ['medical', { items: { ...LOWERED_ITEMS, medical: 30_017.19 } }],
  ['all', { capitalLossTaken: 8_009.23, iraGift: 10_013.37, items: LOWERED_ITEMS }],
]
const stateLoweredProbes = (g: StateGrid, ignored = false): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const state of PRICED_STATES) {
    for (const filing of FILING_STATUSES) {
      for (const calendarYear of g.floorYears) {
        for (const [what, fields] of LOWERED) {
          g.channels.forEach((ch, i) => {
            out.push([`lowered ${what} ${state} ${filing} ${calendarYear} channels#${i}`, stateIncomeTax({ state, filing, calendarYear, priceShift: 0, minLivingAge: 58, ...ch, ...(ignored ? {} : fields) })])
          })
        }
        const floor = prepareWorkingYearFloor(
          { ordinaryBase: 102_003.67, investmentIncome: 0, ordinaryBaseInvestment: 0 },
          { ssBenefit: 0, filing, count65: 0, calendarYear, priceShift: 0, pricedState: state, minLivingAge: 58, ...(ignored ? {} : { lossOffset: 2_003.11, items: LOWERED_ITEMS }) },
        )
        g.channels.forEach((ch, i) => {
          out.push([`lowered floor ${state} ${filing} ${calendarYear} channels#${i}`, workingYearStateCharge(floor, ignored ? ch : { ...ch, capitalLossTaken: 2_003.11 })])
        })
      }
    }
  }
  return out
}
const STATE_TAX: FamilyProbe<StateGrid> = {
  grid: {
    years: [2026, 2027, 2029, 2030, 2033, 2040, 2055],
    ages: [58, 60, 72],
    channels: [
      { pretaxDistribution: 0, conversion: 0, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: 0 },
      { pretaxDistribution: 38_000, conversion: 0, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: 29_000 },
      { pretaxDistribution: 91_000, conversion: 0, ongoingTaxable: 13_000, realizedGain: 0, ssBenefitTaxable: 0 },
      { pretaxDistribution: 38_000, conversion: 47_000, ongoingTaxable: 0, realizedGain: 21_000, ssBenefitTaxable: 29_000 },
      { pretaxDistribution: 0, conversion: 47_000, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: 0 },
      { pretaxDistribution: 0, conversion: 0, ongoingTaxable: 13_000, realizedGain: 21_000, ssBenefitTaxable: 0 },
      { pretaxDistribution: 11_000, conversion: 0, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: 0 },
      { pretaxDistribution: 91_000, conversion: 47_000, ongoingTaxable: 13_000, realizedGain: 21_000, ssBenefitTaxable: 29_000 },
    ],
    // Both sides of NC's (deflated) $25,500 MFJ / $12,750 single deduction, and a large wage.
    wages: [0, 9_013.41, 41_007.29, 150_019.83],
    floorOutside: [
      [0, 0],
      [9_013.41, 0],
      [102_003.67, 10_007.23],
    ],
    floorYears: [2026, 2030, 2040],
  },
  run: (g) => [...stateLegacyProbes(g), ...stateWageProbes(g), ...stateBasisProbes(BASIS_GRID), ...stateYieldProbes(YIELD_GRID), ...stateAimProbes(AIM_GRID), ...stateLoweredProbes(g)],
  perturb: (g) => ({ ...g, channels: g.channels.map((c, i) => (i === 1 ? { ...c, pretaxDistribution: 39_000 } : c)) }),
}

// ── medicare: the IRMAA lines AS COMPARED (the price frame + growth base), the step function straddling
//    each line, the Part B / Part D trend schedule, the full annual cost, the step card's crossing ──────
interface MedicareGrid {
  readonly lineYears: readonly [number, number]
  readonly straddleYears: readonly number[]
  readonly scheduleStarts: readonly number[]
  readonly horizon: number
  readonly costYears: readonly number[]
  readonly costMagis: readonly number[]
  readonly stepYears: readonly number[]
  readonly stepMagis: readonly number[]
}
/** `medicare`: the Medicare income (`irmaaMagi`) carrying the yield — the taxable parts in AGI, the tax-free interest by
 *  name — and the bill a couple pays at that income two years on (ledger v15). */
const medicareYieldProbes = (g: YieldGrid, yieldFor: YieldFor = SAME_YIELD): Probed => {
  const out: Array<readonly [string, number]> = []
  const compared = irmaaScheduleAsCompared(irmaa.value, 2026, 0)
  const bill = boundPartBPricingSchedule(2026 + compared.magiLookbackYears, 1, 0, undefined)[0]!
  for (const y of g.yields) {
    const r = taxableYieldReads(yieldFor(y))
    for (const [o, gain] of g.other) {
      const magi = irmaaMagi({ nonSSordinary: o + r.ordinary, realizedGain: gain + r.longTerm, ssBenefitFull: 37_023.47, ssBenefitTaxable: 31_469.95, taxFreeInterest: r.taxFree })
      const at = `other ${o}+${gain} ${yieldLabel(y)}`
      out.push([`yield irmaaMagi ${at}`, magi])
      for (const filing of FILING_STATUSES) out.push([`yield medicareAnnualCost ${filing} ${at}`, medicareAnnualCost(magi, filing, 2, compared, bill.baseMonthlyReal, bill.scales)])
    }
  }
  return out
}
const MEDICARE: FamilyProbe<MedicareGrid> = {
  grid: {
    lineYears: [2023, 2045],
    straddleYears: [2024, 2026, 2027, 2029, 2033, 2040, 2045],
    scheduleStarts: [2024, 2029],
    horizon: 40,
    costYears: [2026, 2030, 2040],
    costMagis: [80_000, 230_000, 800_000],
    stepYears: [2026, 2028, 2035],
    stepMagis: [50_000, 150_000, 300_000, 450_000],
  },
  run: (g) => {
    const out: Array<readonly [string, number]> = []
    const schedule = irmaa.value
    // (1) Every tier's single + MFJ line, every MAGI year, plus one $100k-nominal of that year in real $.
    for (let y = g.lineYears[0]; y <= g.lineYears[1]; y++) {
      const compared = irmaaScheduleAsCompared(schedule, y, 0)
      compared.tiers.forEach((t, k) => {
        out.push([`IRMAA line tier${k + 1} single MAGI ${y}`, t.singleMagiThreshold])
        out.push([`IRMAA line tier${k + 1} mfj MAGI ${y}`, t.mfjMagiThreshold])
      })
      out.push([`$100k nominal in real $ MAGI ${y}`, 100_000 * compared.oneNominalDollarReal])
    }
    // (2) The per-person surcharge (annual) one real dollar under, ON, and one over every line.
    for (const y of g.straddleYears) {
      const compared = irmaaScheduleAsCompared(schedule, y, 0)
      const scales = irmaaBillScalesFor(compared)
      for (const filing of FILING_STATUSES) {
        compared.tiers.forEach((t, k) => {
          const line = filing === 'mfj' ? t.mfjMagiThreshold : t.singleMagiThreshold
          for (const d of [-1, 0, 1]) {
            out.push([
              `surcharge ${filing} tier${k + 1} line${d >= 0 ? '+' : ''}${d} MAGI ${y}`,
              12 * irmaaTierSurchargeMonthly(line + d, filing, compared, scales),
            ])
          }
        })
      }
    }
    // (3) The bound Part B schedule: base (annual) and every surcharge scale (per $100k), 40 years.
    for (const start of g.scheduleStarts) {
      boundPartBPricingSchedule(start, g.horizon, 0, undefined).forEach((p, t) => {
        out.push([`Part B base annual ${start}+${t}`, 12 * p.baseMonthlyReal])
        out.push([`Part B scale ×100k ${start}+${t}`, 100_000 * p.scales.partB])
        p.scales.partDByTier.forEach((s, k) => out.push([`Part D tier${k + 1} scale ×100k ${start}+${t}`, 100_000 * s]))
      })
    }
    // (4) The full annual Medicare cost at the bill year's base + scales, one and two enrolled.
    for (const y of g.costYears) {
      const compared = irmaaScheduleAsCompared(schedule, y, 0)
      const bill = boundPartBPricingSchedule(y + compared.magiLookbackYears, 1, 0, undefined)[0]!
      for (const filing of FILING_STATUSES) {
        for (const m of g.costMagis) {
          for (const n of [1, 2]) {
            out.push([
              `medicareAnnualCost ${filing} MAGI ${m} (${y}) ×${n}`,
              medicareAnnualCost(m, filing, n, compared, bill.baseMonthlyReal, bill.scales),
            ])
          }
        }
      }
    }
    // (5) The step card's next line + its crossing price at the bill year's scales (ledger v9).
    for (const y of g.stepYears) {
      const compared = irmaaScheduleAsCompared(schedule, y, 0)
      const scales = irmaaBillScalesFor(compared)
      for (const filing of FILING_STATUSES) {
        for (const m of g.stepMagis) {
          const step = nextIrmaaStep(m, filing, compared, scales)
          out.push([`next step line ${filing} MAGI ${m} (${y})`, step === null ? NONE : step.threshold])
          out.push([`next step crossing annual ${filing} MAGI ${m} (${y})`, step === null ? NONE : 12 * step.surchargeDeltaMonthlyPerPerson])
        }
      }
    }
    return [...out, ...medicareYieldProbes(YIELD_GRID), ...medicareAimProbes(AIM_GRID), ...grownMedicalProbes('extras')]
  },
  perturb: (g) => ({ ...g, costMagis: g.costMagis.map((m) => (m === 230_000 ? 290_000 : m)) }),
}

// ── aca: the poverty line, the cliff-removed PTC over both tables, the self-consistent premium solve
//    (a synthetic, monotone gross-up), and the intake quote escalator (age-rated, staggered exits) ──────
interface AcaGrid {
  readonly sizes: readonly number[]
  readonly fplFractions: readonly number[]
  readonly slcsps: readonly number[]
  readonly baseNets: readonly number[]
  readonly enrolleds: readonly number[]
  readonly ssFull: readonly number[]
  readonly quotes: readonly number[]
  readonly ageSets: ReadonlyArray<readonly number[]>
}
const TABLES = [
  ['reverted', acaApplicablePercentage.value],
  ['enhanced', acaApplicablePercentageEnhanced.value],
] as const
/** A synthetic inner gross-up (a flat 22 % tax wedge): monotone in the net, which is all the solver's
 *  bisection assumes — the witness pins the SOLVER's pricing, not the tax overlay's. */
const syntheticFundNet =
  (ssFull: number) =>
  (net: number): GrossUpSolution => {
    const gross = net / 0.78
    return { gross, components: { nonSSordinary: gross, realizedGain: 0, ssBenefitFull: ssFull, ssBenefitTaxable: 0, taxFreeInterest: 0 } }
  }
/** The same synthetic gross-up whose components carry the year's tax-free interest (ledger v15): ACA-MAGI adds it. */
const syntheticFundNetTaxFree =
  (taxFree: number) =>
  (net: number): GrossUpSolution => {
    const gross = net / 0.78
    return { gross, components: { nonSSordinary: gross, realizedGain: 0, ssBenefitFull: 0, ssBenefitTaxable: 0, taxFreeInterest: taxFree } }
  }
/** The coverage years the keyed slice reads (ledger v16): before the oldest row, each row's own year, and past the newest. */
const KEYED_YEARS: readonly number[] = [2025, 2026, 2027, 2028, 2041]
/** Which year each keyed probe reads: its own (the shipped keying), or a planted override. */
type YearFor = (coverageYear: number) => number
const OWN_YEAR: YearFor = (y) => y
/** `aca`: the keyed slice (ledger v16, gap 6's U12) — the poverty line, the PTC through each year's own table, the premium
 *  solve, and a household $0.50 under and over the year's deflated limit (the raw compare), per coverage year. */
const acaKeyedProbes = (years: readonly number[], yearFor: YearFor = OWN_YEAR): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const coverageYear of years) {
    const y = yearFor(coverageYear)
    const table = acaTableForCoverageYear(false, y)
    for (const n of [1, 2, 3]) out.push([`keyed fplForHousehold ${n} ${coverageYear}`, fplForHousehold(n, y, 0)])
    const fpl2 = fplForHousehold(2, y, 0)
    for (const f of [1.2, 1.4, 2.3, 3.6]) out.push([`keyed PTC ${f}×FPL ${coverageYear}`, slidingScalePtc(f * fpl2, 24_700, fpl2, table)])
    const s = solveAcaFundedGross(40_000, 22_000, 18_000, fpl2, table, syntheticFundNet(24_000), 0)
    out.push([`keyed ACA solve gross ${coverageYear}`, s.gross], [`keyed ACA solve netPremium ${coverageYear}`, s.netPremium])
    const limit = 4 * fpl2
    for (const side of [-0.5, 0.5]) {
      const flat: FundNet = (net) => ({ gross: net, components: { nonSSordinary: limit + side, realizedGain: 0, ssBenefitFull: 0, ssBenefitTaxable: 0, taxFreeInterest: 0 } })
      const r = solveAcaFundedGross(30_000, 26_000, 26_000, fpl2, table, flat, 0)
      out.push([`keyed limit ${side} netPremium ${coverageYear}`, r.netPremium], [`keyed limit ${side} flags ${coverageYear}`, r.overCliff ? 2 : 0])
    }
  }
  return out
}
/** `medicare` and `spending`: the grown slices (ledger v26) — the typical extras' yearly cost, and an entered out-of-pocket
 *  figure's growth, by calendar year, for a plan built in 2026 and one built in 2029. */
const grownMedicalProbes = (what: 'extras' | 'out-of-pocket'): Probed => {
  const out: Array<readonly [string, number]> = []
  for (const built of [2026, 2029]) {
    if (what === 'extras') for (const t of [0, 1, 3, 4, 5, 9, 15, 24, 30]) out.push([`grown extras built ${built} t${t}`, 2_927.88 * medicareExtrasGrowth(built, built + t)])
    else outOfPocketGrowthFactors(built, [58, 66], 31).forEach((f, t) => out.push([`grown out-of-pocket built ${built} t${t}`, 6_000 * f]))
  }
  return out
}
/** `aca`: the grown slice (ledger v25) — a quote priced over a plan's years with premium growth, for plans built in each of
 *  three years. The required share's growth is in the keyed slice, through its years past the newest table. */
const acaGrownProbes = (): Probed =>
  [2025, 2026, 2027].flatMap((built) =>
    marketplacePriceByYear(1_850, [51, 58], built, 14).map((v, t) => [`grown price built ${built} t${t}`, v] as const),
  )
/** `aca`: the premium solve over components carrying the yield's tax-free interest, both tables (ledger v15). */
const acaYieldProbes = (g: YieldGrid, yieldFor: YieldFor = SAME_YIELD): Probed => {
  const out: Array<readonly [string, number]> = []
  const fpl2 = fplForHousehold(2, 2026, 0)
  for (const y of g.yields) {
    const r = taxableYieldReads(yieldFor(y))
    out.push([`acaMagi ${yieldLabel(y)}`, acaMagi({ nonSSordinary: 40_013.37 + r.ordinary, realizedGain: r.longTerm, ssBenefitFull: 24_007.11, ssBenefitTaxable: 0, taxFreeInterest: r.taxFree })])
    for (const [name, table] of TABLES) {
      for (const baseNet of [20_000, 52_000]) {
        const s = solveAcaFundedGross(baseNet, 22_000, 18_000, fpl2, table, syntheticFundNetTaxFree(r.taxFree), 0)
        const at = `${name} net ${baseNet} ${yieldLabel(y)}`
        out.push([`yield ACA solve gross ${at}`, s.gross], [`yield ACA solve netPremium ${at}`, s.netPremium], [`yield ACA solve magi ${at}`, s.magi])
        out.push([`yield ACA solve flags ${at}`, (s.overCliff ? 2 : 0) + (s.belowFloor ? 1 : 0)])
      }
    }
  }
  return out
}
const ACA: FamilyProbe<AcaGrid> = {
  grid: {
    sizes: [1, 2, 3, 4, 5, 6],
    fplFractions: [0.9, 1.1, 1.4, 1.75, 2.2, 2.7, 3.4, 3.9, 4.3, 5.5],
    slcsps: [11_300, 24_700],
    baseNets: [20_000, 40_000, 65_000],
    enrolleds: [18_000, 30_000],
    ssFull: [0, 24_000],
    quotes: [1_430, 2_260],
    ageSets: [[60, 58], [63], [45, 41], [64, 66], [30, 12]],
  },
  run: (g) => {
    const out: Array<readonly [string, number]> = []
    for (const n of g.sizes) out.push([`fplForHousehold ${n}`, fplForHousehold(n, 2026, 0)])
    for (const [name, table] of TABLES) {
      for (const n of [1, 2, 4]) {
        const fpl = fplForHousehold(n, 2026, 0)
        for (const f of g.fplFractions) {
          for (const slcsp of g.slcsps) out.push([`PTC ${name} size ${n} ${f}×FPL slcsp ${slcsp}`, slidingScalePtc(f * fpl, slcsp, fpl, table)])
        }
      }
      const fpl2 = fplForHousehold(2, 2026, 0)
      for (const baseNet of g.baseNets) {
        for (const enrolled of g.enrolleds) {
          for (const ss of g.ssFull) {
            const s = solveAcaFundedGross(baseNet, 22_000, enrolled, fpl2, table, syntheticFundNet(ss), 0)
            const at = `${name} net ${baseNet} enrolled ${enrolled} ss ${ss}`
            out.push([`ACA solve gross ${at}`, s.gross])
            out.push([`ACA solve netPremium ${at}`, s.netPremium])
            out.push([`ACA solve ptc ${at}`, s.ptc])
            out.push([`ACA solve magi ${at}`, s.magi])
            out.push([`ACA solve flags ${at}`, (s.overCliff ? 2 : 0) + (s.belowFloor ? 1 : 0)])
          }
        }
      }
    }
    for (const q of g.quotes) {
      for (const ages of g.ageSets) {
        escalateQuote(q, ages, 12, new Array<number>(12).fill(1)).forEach((v, t) => out.push([`escalateQuote ${q}/mo ages ${ages.join('+')} t${t}`, v]))
      }
    }
    return [...out, ...acaYieldProbes(YIELD_GRID), ...acaKeyedProbes(KEYED_YEARS), ...acaAimProbes(AIM_GRID), ...acaGrownProbes()]
  },
  perturb: (g) => ({ ...g, slcsps: g.slcsps.map((s) => (s === 24_700 ? 25_700 : s)) }),
}

// ── contributions: the per-runway-year ceiling (each year's own printed limits; the HSA catch-up erosion) across every
//    kind, and the §415(c) annual-additions ceiling, at the entry check and (ledger v30) by runway year ─────────────────
interface ContributionGrid {
  readonly ages: readonly number[]
  readonly years: readonly number[]
}
/** The kinds the contributions grid prices: the seven that existed when its digest was pinned, as literals, in
 *  `ACCOUNT_KINDS`' order. Frozen (the Act 5 plan's KTD20): looping over `ACCOUNT_KINDS` itself, a new kind would add
 *  probes and move the digest with no saved ledger repriced; a new kind's deposit ceiling is probed on its own. */
const PRICED_KINDS = ['401k', '403b', 'traditional-ira', 'roth-401k', 'roth-ira', 'brokerage', 'hsa'] as const satisfies readonly AccountKind[]
const CONTRIBUTIONS: FamilyProbe<ContributionGrid> = {
  grid: {
    ages: [30, 49, 50, 54, 55, 58, 60, 62, 63, 64, 67],
    // NOT 2036: the age-55 HSA ceiling there is $9,485.500154 — 1.5e-4 off the rounding edge, inside
    // any sane margin even though outside the guard's 1e-4. Moved a year rather than trusted.
    years: [2026, 2027, 2030, 2035, 2050],
  },
  run: (g) => {
    const out: Array<readonly [string, number]> = []
    for (const kind of PRICED_KINDS) {
      for (const age of g.ages) {
        for (const y of g.years) out.push([`ceiling ${kind} age ${age} ${y}`, contributionCeilingInYear(kind, age, y, 0) ?? NONE])
      }
    }
    for (const age of g.ages) out.push([`§415(c) additions age ${age}`, annualAdditionsCeilingFor(age, 2026)])
    for (const age of g.ages) {
      for (const y of g.years) out.push([`§415(c) additions age ${age} ${y}`, annualAdditionsCeilingInYear(age, y, 0)])
    }
    return out
  },
  // An AGE nudge (49 → 51 crosses the age-50 catch-up), not a year: past the newest printed row a year nudge reaches only
  // the HSA erosion, so a year-flat ceiling (the erosion removed) would leave it blind — observed under mutant.
  perturb: (g) => ({ ...g, ages: g.ages.map((a) => (a === 49 ? 51 : a)) }),
}

// ── spending: how a household's spend figure maps into the per-year spend the engine funds — the
//    budgetless survivor composition (ledger v11, the 2026-10-08 survivor-medical lean), probed
//    through the exported pure `cashTermsForYear` (the wired composition, not only its helper) on an
//    income-free couple, so `net` IS the year's spend ──────────────────────────────────────────────
interface SpendingGrid {
  readonly spends: readonly number[]
  readonly ratios: readonly number[]
  /** `undefined` = the field absent (the pre-v11 ratio-on-total path, kept in the grid on purpose). */
  readonly oops: readonly (number | undefined)[]
}
const SPENDING_PERSON: PersonInputs = {
  sex: 'male',
  currentAge: 70,
  birthYear: 1956,
  retirementAge: 65,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 67,
}
const SPENDING_MARKET: MarketAssumptions = {
  stock: { mean: 0.05, stdDev: 0.17 },
  bond: { mean: 0.018, stdDev: 0.06 },
  inflation: { mean: 0, stdDev: 0 },
  stockBondCorrelation: 0.1,
  space: 'simple',
  returnsAreReal: true,
}
/** No income of any kind ⇒ `net = max(0, spending − 0 − 0 − 0)` = the year's spend, exactly. */
const SPENDING_OFFSETS = [0, 1].map(() => ({ retire: -5, claim: -3, earnedIncomeReal: 0, socialSecurityReal: 0, spousalExcessAnnual: 0 }))
/** [label, deathOffsets] at t = 5: both alive, then either spouse gone (the survivor year). */
const SPENDING_PHASES: ReadonlyArray<readonly [string, readonly number[]]> = [
  ['both alive', [50, 50]],
  ['survivor (first died t3)', [3, 50]],
  ['survivor (second died t3)', [50, 3]],
]
const SPENDING: FamilyProbe<SpendingGrid> = {
  grid: {
    spends: [41_003.17, 78_011.29, 120_029.53],
    ratios: [0.6, 0.75, 0.9, 1],
    // The last entry exceeds every spend: the m = min(M, S) clamp is inside the grid.
    oops: [undefined, 0, 2_017.47, 4_003.07, 9_041.23, 150_000.37],
  },
  run: (g) => {
    const out: Array<readonly [string, number]> = []
    for (const S of g.spends) {
      for (const r of g.ratios) {
        for (const M of g.oops) {
          const params: SimulationParams = {
            initialPortfolio: 1_000_000,
            annualSpendingReal: S,
            stockWeight: 0.5,
            people: [SPENDING_PERSON, { ...SPENDING_PERSON, sex: 'female' }],
            survivorSpendingRatio: r,
            ...(M !== undefined ? { survivorOopMedicalReal: M } : {}),
            drawdownPolicy: 'proportional',
            market: SPENDING_MARKET,
            paths: 1,
            maxHorizonYears: 50,
            longevityMode: 'sampled',
          }
          for (const [phase, deaths] of SPENDING_PHASES) {
            out.push([`spend S ${S} r ${r} M ${String(M)} ${phase}`, cashTermsForYear(5, params, SPENDING_OFFSETS, deaths, 0).net])
          }
        }
      }
    }
    return [...out, ...grownMedicalProbes('out-of-pocket')]
  },
  // An M nudge: a probe grid that never read M (the v11 composition removed) would leave it unmoved.
  perturb: (g) => ({ ...g, oops: g.oops.map((m) => (m === 4_003.07 ? 4_503.07 : m)) }),
}

// ── socialSecurity: each person's own benefit and the spousal part, for a lower earner under and over half the other's full
//    benefit, over both claim ages, two birth years and a birth month in or blank (ledger v32) ─────────────────────
interface SocialSecurityGrid {
  readonly lowerPias: readonly number[]
  readonly claimAges: readonly number[]
  readonly lower: ReadonlyArray<Pick<BenefitPerson, 'birthYear' | 'birthMonth'>>
  /** The pay of the one left alone, whose month is blank: the first year alone after a December held back (ledger v36). */
  readonly payAlone: readonly number[]
}
/** What each year pays a couple where he (his month in) dies at the end of the first year and she (hers blank) works on. */
const firstYearAloneProbes = (payAlone: readonly number[]): Probed =>
  payAlone.flatMap((payReal) => {
    const him: PersonInputs = { sex: 'male', birthYear: 1958, currentAge: 68, retirementAge: 68, earnedIncomeReal: 0, pia: 36_000, socialSecurityClaimAge: 67, birthMonth: 6 }
    const her: PersonInputs = { sex: 'female', birthYear: 1962, currentAge: 64, retirementAge: 70, earnedIncomeReal: 300_000, pia: 0, socialSecurityClaimAge: 62, laterPay: { fromAge: 65, payReal } }
    const people = [him, her]
    const { offsets, higherClaimOffset } = personOffsetsFor(people)
    const s = earningsTestSchedule({ people, offsets, deathOffsets: [1, 30], higherClaimOffset, horizonYears: 4, priceShift: 0, startCalendarYear: undefined, pretaxPremium: undefined })
    if (!s.tested) throw new Error('the witness couple is tested')
    return Array.from(s.paid, (paid, t): readonly [string, number] => [`paid in year ${t}, alone from year 1 on pay of ${payReal}`, paid])
  })
const SOCIAL_SECURITY: FamilyProbe<SocialSecurityGrid> = {
  grid: { lowerPias: [0, 9_600, 14_400, 24_000], claimAges: [62, 65, 67, 70], lower: [{ birthYear: 1964 }, { birthYear: 1968 }, { birthYear: 1964, birthMonth: 9 }], payAlone: [0, 41_454, 300_000] },
  run: (g) => {
    const out: Array<readonly [string, number]> = []
    for (const piaAnnual of g.lowerPias)
      for (const born of g.lower)
        for (const claimAge of g.claimAges)
          for (const higherAge of g.claimAges) {
            const paid = householdBenefits([{ piaAnnual, claimAge, ...born }, { piaAnnual: 36_000, claimAge: higherAge, birthYear: 1964 }])
            const at = `${piaAnnual} at ${claimAge}, born ${born.birthYear}/${born.birthMonth ?? 'blank'}, beside 36,000 at ${higherAge}`
            out.push([`own ${at}`, paid[0]!.ownAnnual], [`spousal ${at}`, paid[0]!.spousalExcessAnnual], [`the other's own ${at}`, paid[1]!.ownAnnual])
          }
    return [...out, ...firstYearAloneProbes(g.payAlone)]
  },
  perturb: (g) => ({ ...g, lowerPias: g.lowerPias.map((p) => (p === 9_600 ? 9_900 : p)) }),
}

// ── cash: what a year's money outside stocks earns once some of it is cash (ledger v33), at the SOURCED return, so a
//    re-sourced figure moves this digest and asks for its row ─────────────────────────────────────
interface CashGrid {
  readonly stocks: readonly number[]
  /** The cash share of what stocks leave. */
  readonly cashOfRest: readonly number[]
  readonly bondReturns: readonly number[]
}
const CASH: FamilyProbe<CashGrid> = {
  grid: { stocks: [0, 0.35, 0.6, 1], cashOfRest: [0, 0.25, 0.7, 1], bondReturns: [-0.0813, 0.0101, 0.0977] },
  run: (g) => {
    const out: Array<readonly [string, number]> = []
    for (const stockWeight of g.stocks) {
      for (const share of g.cashOfRest) {
        const run = { stockWeight, cash: { realReturn: cashRealReturn.value, weight: share * (1 - stockWeight) } }
        for (const b of g.bondReturns) out.push([`$1,000,003.17 outside stocks, ${stockWeight} stocks, ${share} of the rest cash, bonds ${b}`, 1_000_003.17 * (1 + withCash(run, 0, b))])
        out.push([`the steady year, ${stockWeight} stocks, ${share} of the rest cash`, 1_000_003.17 * (steadyGrowthFactor({ market: SPENDING_MARKET, ...run }) as number)])
      }
    }
    return out
  },
  perturb: (g) => ({ ...g, cashOfRest: g.cashOfRest.map((s) => (s === 0.25 ? 0.26 : s)) }),
}

// ── lifespans: the odds of living to a year, read as a share of $1,000,000 (ledger v38) ────────────
interface LifespanGrid {
  readonly ages: readonly number[]
  readonly years: readonly number[]
}
const LIFESPANS: FamilyProbe<LifespanGrid> = {
  grid: { ages: [45, 58, 64, 65, 72], years: [1, 4, 9, 20, 30] },
  run: (g) =>
    g.ages.flatMap((currentAge) =>
      (['male', 'female'] as const).flatMap((sex) => g.years.map((t): readonly [string, number] => [`${sex} of ${currentAge}, living in year ${t}`, 1_000_000 * survivalToYear({ sex, currentAge }, t)])),
    ),
  perturb: (g) => ({ ...g, ages: g.ages.map((a) => (a === 58 ? 57 : a)) }),
}

const PROBES: Readonly<Record<PricingFamily, ErasedProbe>> = {
  tax: erase(TAX),
  stateTax: erase(STATE_TAX),
  medicare: erase(MEDICARE),
  aca: erase(ACA),
  contributions: erase(CONTRIBUTIONS),
  spending: erase(SPENDING),
  socialSecurity: erase(SOCIAL_SECURITY),
  cash: erase(CASH),
  lifespans: erase(LIFESPANS),
}
const FAMILIES = Object.keys(PROBES) as readonly PricingFamily[]

// =============================================================================================
// The digest + the checker.
// =============================================================================================

/** Whole dollars, finiteness first (a NaN would round to NaN and JSON-serialize as null — silent). */
const wholeDollars = (p: Probed): number[] =>
  p.map(([label, raw]) => {
    if (!Number.isFinite(raw)) throw new Error(`[pricingWitness] non-finite probe output at ${label}: ${raw}`)
    return Math.round(raw)
  })

/** djb2 over the JSON of the quantized outputs (the vintageStamps.test.ts pattern). */
export function witnessDigest(p: Probed): number {
  const s = JSON.stringify(wholeDollars(p))
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0
  return h
}

/** The newest ledger version declaring `family` — 0 when no row ever has. */
export function latestVersionDeclaring(family: PricingFamily, ledger: readonly PricingLedgerRow[]): number {
  return ledger.reduce((v, r) => (r.families.includes(family) ? Math.max(v, r.version) : v), 0)
}

export interface WitnessPin {
  readonly atVersion: number
  readonly digest: number
}
export type WitnessVerdict =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'digest-moved' | 'row-unpinned' | 'pin-ahead'; readonly message: string }

/**
 * THE CONTRACT, as one pure decision: a family's computed digest must equal its pin, AND the pin must sit
 * at the newest ledger row declaring the family. The two halves move TOGETHER or not at all:
 *   · digest moved, no new row                → 'digest-moved' (the forgotten row — the reason this exists);
 *   · a new row declares it, pin not re-pinned → 'row-unpinned' (whether or not the digest moved);
 *   · a pin claiming a version no row declares → 'pin-ahead'.
 * What it CANNOT see is a digest re-pinned alone at the same `atVersion` — that edit lives in this file,
 * and only the failure message (and review) stands between it and a silent recompute.
 */
export function checkWitness(
  family: PricingFamily,
  computed: number,
  pinned: WitnessPin,
  ledger: readonly PricingLedgerRow[],
): WitnessVerdict {
  const latest = latestVersionDeclaring(family, ledger)
  if (pinned.atVersion > latest) {
    return {
      ok: false,
      reason: 'pin-ahead',
      message: `The ${family} witness is pinned at v${pinned.atVersion}, but the newest ENGINE_PRICING_LEDGER row declaring ${family} is v${latest}. A pin never runs ahead of the ledger.`,
    }
  }
  if (pinned.atVersion < latest) {
    return {
      ok: false,
      reason: 'row-unpinned',
      message:
        `ENGINE_PRICING_LEDGER v${latest} declares ${family}, but its witness is still pinned at v${pinned.atVersion}. ` +
        `Re-pin PINNED.${family} at { atVersion: ${latest}, digest: ${computed} }. ` +
        (computed === pinned.digest
          ? `The digest did NOT move — either the row over-declares ${family} (a line naming a change the household may not have) or this probe grid cannot see the change: widen the grid until it does.`
          : `The digest moved with the row — the expected case.`),
    }
  }
  if (computed !== pinned.digest) {
    return {
      ok: false,
      reason: 'digest-moved',
      message:
        `An engine pricer's output moved for family ${family} (digest ${pinned.digest} → ${computed}) with no new ENGINE_PRICING_LEDGER row declaring it. ` +
        `Append a row (src/engine/pricingVersion.ts) declaring ${family} — and bump SOLVER_CODE_VERSION if the family is scored — THEN re-pin this digest at the new version. ` +
        `Never re-pin alone: a saved household would recompute a different answer with no note. ` +
        `(The one exception, per the ledger's header: a CONSTANTS change whose vintage stamp moved in the same commit is the vintage clocks' disclosure — re-pin at the same atVersion and say so in the commit.)`,
    }
  }
  return { ok: true }
}

/**
 * THE PINS — the baseline, computed from the tree the ledger shipped with (ledger v10, 2026-09-27;
 * the `spending` family first pinned at ledger v11, 2026-10-09; `tax` and `stateTax` re-pinned at ledger
 * v12, 2026-10-20, the working-year tax floor; `tax` again at ledger v13, 2026-11-29, the 3.8% surtax; `tax` and `stateTax`
 * at v14, the basis; `tax`, `stateTax`, `medicare` and `aca` at v15, the yearly yield). `atVersion` = the newest row
 * declaring the family. Re-pin ONLY as `checkWitness`'s message prescribes.
 */
const PINNED: Readonly<Record<PricingFamily, WitnessPin>> = {
  // v12 (the working-year tax floor): the grids GREW (the floor helpers; the wage axis) — the pre-v12
  // probes are a verbatim slice that still digests to the v6 pins below ({@link PRE_FLOOR_PINS}).
  // v13 (the 3.8% surtax, 2026-11-29): `tax` re-pinned — the floor probes move where they cross the line and the
  // grid GREW (the surtax probes); `stateTax` is unmoved (the surtax is federal), still at v12.
  // v14 (the taxable basis follows prices, 2026-12-02): both grids GREW (the basis slice); no pricer moved, so every
  // earlier probe still digests to its pre-v14 pin ({@link PRE_BASIS_PINS}).
  // v15 (the yearly yield charged, 2026-12-02): four grids GREW (the yield slice); every earlier probe still digests to
  // its pre-v15 pin ({@link PRE_YIELD_PINS}). `aca` is declared for the first time.
  // v16 (the marketplace limit by coverage year, gap 6's U12): the `aca` grid GREW (the keyed slice); every earlier probe,
  // now at coverage year 2026, still digests to its pre-v16 pin ({@link PRE_KEYED_ACA_PIN}).
  // v17 (the Medicare surcharge lines in the statute's form, gap 6's U5 step (2)): `medicare` re-pinned, the grid
  // unchanged — its line probes (every tier, MAGI 2023–2045) already read the moved cells (MAGI 2025's tier 3, 2028's and
  // 2029's tier 2, 2038–2040's, 2042's, 2043's), so the digest moved with the row ({@link PRE_STATUTE_MEDICARE_PIN}).
  // v18 (the published-line Medicare aim, gap 6's U5 step (4)): all four grids GREW (the aim slice); no pricer moved, so
  // every earlier probe still digests to its pre-v18 pin ({@link PRE_AIM_PINS}).
  // v19 (the bracket-fill marketplace rail landed in the solve's own sum, b9-cloud-21): the four pins re-stamped, every
  // grid and digest unchanged. No pricer moved: the rail's fill now steps under the limit where the solve's re-sum read it
  // one float step over, a year-loop composition the pricer-level grids cannot reach; `fillToLine.test.ts`'s *the
  // bracket-fill marketplace rail lands at or under the limit in the solve's own sum…* pins it through the overlay.
  // v20 (the inherited split's shortfall read from the balances, U11 round 3): re-stamped likewise, grids and digests
  // unchanged; the same block's inherited-IRA arm pins it.
  // v21 (the bracket-fill marketplace rail's committed-over branch gives the RMD's free fill, b9-cloud-22): re-stamped
  // likewise, grids and digests unchanged — a draw ceiling the year loop reads, which the pricer-level grids cannot reach;
  // `fillToLine.test.ts`'s *the bracket-fill marketplace rail, with the RMD alone over the limit, lets the year spend the
  // RMD's own cash…* pins it through the overlay.
  // v22 (the bracket-fill rails count the gain the taxable draw after the fill realizes, b9-cloud-24): re-stamped likewise,
  // grids and digests unchanged — the year loop's draw ceiling again; `fillToLine.test.ts`'s *the bracket-fill rails count
  // the gain the taxable draw after the fill realizes…* pins it through the overlay.
  // v23 (a year on the 100% poverty line pays the full premium): re-stamped likewise, grids and digests unchanged (no probe
  // sits on the line with no root); `healthOverlay.test.ts`'s *with no pay, every year funds the premium it reports…* pins it.
  // v24 (prices rise 2.41% a year to 2035, not 3.2%, 2026-12-19): no pricer's code and no grid changed; the one price path
  // under every probe past 2026 did. So each of these pins AND each earlier-slice pin below (`PRE_…`) that an arm compares with a run was recomputed on it;
  // what those arms prove, that a slice is additive to the ones before it, holds on either path. `spending` reads no price.
  // v25 (marketplace premiums outgrow prices, the finish plan's step 8, 2026-12-19): the `aca` grid GREW (the grown slice), and its
  // keyed probes past 2027 read the grown percentage table; every probe at coverage 2026 and 2027 is unmoved, so the pre-keyed
  // pins hold. `tax`, `stateTax` and `medicare` are re-stamped, grids and digests unchanged: their moves come through the year
  // loop (a dearer year draws more), which the pricer-level grids cannot reach.
  // v27 (the brackets, the deduction and the gains lines rise slower than prices, 2026-12-19): every `tax` probe past 2026 moved,
  // so this pin AND the earlier `tax` slices an arm compares with a run (`PRE_FLOOR_PINS`, `PRE_BASIS_PINS`, `PRE_YIELD_PINS`,
  // `PRE_AIM_PINS`) were recomputed on it. `stateTax`, `medicare` and `aca` are re-stamped, digests unchanged: their moves come
  // through the year loop (a year that owes more draws more), which the pricer-level grids cannot reach.
  // v28 (a couple's pre-tax draw comes from each required withdrawal first, 2026-12-23): `tax`, `stateTax`, `medicare` and `aca`
  // re-stamped, grids and digests unchanged — the year loop's split between two owners, which the pricer-level grids cannot
  // reach; `requiredWithdrawalPerPerson.test.ts` pins it through the overlay.
  // v29 (a retired year's income above its spending pays its own bills, 2026-12-23): the four re-stamped, grids and digests
  // unchanged. No pricer moved: who pays the year's bills is the year loop's, which the pricer-level grids cannot reach;
  // `incomeAboveSpending.test.ts` pins it through the overlay, by hand.
  // v30 (the printed 2027 figures, keyed by year, 2026-12-23), re-measured on the tree that ships the row:
  //  - `tax`: every probe from 2027 on reads the 2027 row (÷ 1.0241, then shrunk), so this pin AND the earlier `tax` slices an
  //    arm compares with a run (`PRE_FLOOR_PINS`, `PRE_BASIS_PINS`, `PRE_YIELD_PINS`, `PRE_AIM_PINS`) were recomputed, as at
  //    v27; the grid is unchanged, and every probe at 2026 and earlier is unmoved.
  //  - `medicare`: only the two 2027 probes that read the $209.40 premium moved (the bound schedule's base and its Part B
  //    surcharge scale), so this pin and `PRE_AIM_PINS.medicare` were recomputed.
  //  - `contributions`: the 2027-on ceilings moved, and the grid GREW (the §415(c) ceiling by runway year).
  //  - `stateTax` and `aca`: re-stamped, grids and digests unchanged. Their moves come through the year loop (a year that
  //    owes less draws less), which the pricer-level grids cannot reach.
  //  - `spending` is not declared: no figure printed for a year sits under it.
  // v31 (a marketplace plan priced by the age on January 1, 2026-12-24): `aca` alone. No grid changed; the age factor under its
  // `escalateQuote` and grown-price probes did, so its pin AND the earlier `aca` slices an arm compares with a run
  // (`PRE_YIELD_PINS`, `PRE_KEYED_ACA_PIN`, `PRE_AIM_PINS`) were recomputed on it.
  // v34 (a past loss, giving from an IRA and the state's own list lower North Carolina's tax, 2026-12-24): the `stateTax` grid
  // GREW (the lowered slice); every earlier probe still digests to its v30 pin ({@link PRE_LOWERED_STATE_PIN}). `tax`,
  // `medicare` and `aca` are re-stamped, digests unchanged: their moves come through the year loop (a year that owes less
  // draws less), which the pricer-level grids cannot reach.
  // v35 (a first year split at a 65th birthday, 2026-12-24): `aca` and `medicare` re-stamped, grids and digests unchanged. No pricer
  // moved: intake hands the first year its months, and the year loop's own part-year expressions price them, which these grids cannot
  // reach. `src/intake/__tests__/turning65FirstYear.test.ts` pins it, by hand and against the unmoved plan's second year.
  tax: { atVersion: 34, digest: 1_625_704_897 },
  stateTax: { atVersion: 34, digest: 3_978_675_755 },
  // v26 (the extras and out-of-pocket medical grow, 2026-12-19): the `medicare` and `spending` grids GREW (the grown slices);
  // every earlier probe is unmoved, so the earlier-slice pins hold. `tax`, `stateTax` and `aca` are re-stamped, digests unchanged.
  // Ledger v37 moves the income a working year hands the bill, not the pricer's own output, so the digest holds: the hand
  // couples in `medicareWorkingIncome.test.ts` see it.
  medicare: { atVersion: 37, digest: 843_639_101 },
  aca: { atVersion: 35, digest: 4_156_205_526 },
  contributions: { atVersion: 30, digest: 2_612_961_831 },
  // NEW at ledger v11 (the survivor-medical lean) — the family's first pin, so no prior digest.
  spending: { atVersion: 26, digest: 616_035_958 },
  // NEW at ledger v32 (the spousal part's start and the credits off it): the family's first pin, 623_467_876. v36 (the first
  // year alone never reads below zero, 2026-12-24): the grid GREW by the couple left alone; every v32 probe is unmoved.
  socialSecurity: { atVersion: 36, digest: 2_780_800_436 },
  // NEW at ledger v33 (cash earns a cash return): the family's first pin.
  cash: { atVersion: 33, digest: 1_922_080_658 },
  // NEW at ledger v38 (deaths before 65): the family's first pin. `longevity.test.ts` holds the curve to the table's own death rates.
  lifespans: { atVersion: 38, digest: 1_643_735_553 },
}

/** The `stateTax` pin as it stood before ledger v34 (the lowered slice not yet probed). */
const PRE_LOWERED_STATE_PIN = { atVersion: 30, digest: 2_203_913_764 } as const satisfies WitnessPin

/** The `tax` / `stateTax` pins as they stood before ledger v12 — the digest of each family's LEGACY
 *  slice (the probes that existed then, verbatim). Two arms read them: the floor is purely ADDITIVE
 *  (every pre-floor pricer output is byte-identical — R5), and against the shipped ledger these pins
 *  read `'row-unpinned'` (v12 declares both families, so they could never have stayed). */
const PRE_FLOOR_PINS = {
  tax: { atVersion: 6, digest: 1_729_970_250 },
  stateTax: { atVersion: 6, digest: 1_574_339_916 },
} as const satisfies Partial<Record<PricingFamily, WitnessPin>>

/** The `tax` pin as it stood before ledger v13 (the working-year floor's grid, the surtax not yet priced). Against the
 *  shipped ledger it reads `'row-unpinned'` (v13 declares `tax`, so it could never have stayed). */
const PRE_SURTAX_TAX_PIN = { atVersion: 12, digest: 934_978_903 } as const satisfies WitnessPin

/** The `tax` and `stateTax` pins as they stood before ledger v14 (the surtax's grid; the floor's wage axis): the
 *  digest of each family's probes without the basis slice. Two arms read them: no pricer moved (the earlier probes
 *  still digest to them), and against the shipped ledger they read `'row-unpinned'` (v14 declares both). */
const PRE_BASIS_PINS = {
  tax: { atVersion: 13, digest: 3_552_789_716 },
  stateTax: { atVersion: 12, digest: 1_441_246_920 },
} as const satisfies Partial<Record<PricingFamily, WitnessPin>>

/** The four pins as they stood before ledger v15 (the yield slice not yet probed): the digest of each family's probes
 *  without it. Two arms read them: every earlier probe still digests to them (the yield is additive to the pricers it
 *  composes), and against the shipped ledger they read `'row-unpinned'` (v15 declares all four). */
const PRE_YIELD_PINS = {
  tax: { atVersion: 14, digest: 3_141_344_437 },
  stateTax: { atVersion: 14, digest: 4_152_129_226 },
  medicare: { atVersion: 10, digest: 412_678_172 },
  aca: { atVersion: 0, digest: 4_282_927_344 },
} as const satisfies Partial<Record<PricingFamily, WitnessPin>>

/** The `aca` pin as it stood before ledger v16 (the keyed slice not yet probed; every earlier probe read coverage year
 *  2026's figures, the only ones there were). Two arms read it: the earlier probes still digest to it (coverage 2026 reads
 *  exactly as before), and against the shipped ledger it reads `'row-unpinned'` (v16 declares `aca`). */
const PRE_KEYED_ACA_PIN = { atVersion: 15, digest: 1_577_468_376 } as const satisfies WitnessPin

/** The `medicare` pin as it stood before ledger v17 (each line the rounded 2026 line compounded on the Trustees' path).
 *  Against the shipped ledger it reads `'row-unpinned'` (v17 declares `medicare`, so it could never have stayed). */
const PRE_STATUTE_MEDICARE_PIN = { atVersion: 15, digest: 1_723_952_183 } as const satisfies WitnessPin

/** The four pins as they stood before ledger v18 (the aim slice not yet probed): each family's earlier probes, verbatim,
 *  still digest to them (the aim is additive to the pricers), and against the shipped ledger each reads `'row-unpinned'`
 *  (v18 declares all four). */
const PRE_AIM_PINS = {
  tax: { atVersion: 15, digest: 2_542_675_148 },
  stateTax: { atVersion: 15, digest: 3_607_914_314 },
  medicare: { atVersion: 17, digest: 614_253_884 },
  // Recomputed at v31 (the age on January 1), and at v25: its keyed probes past 2027 read the grown percentage table.
  aca: { atVersion: 16, digest: 1_952_439_621 },
} as const satisfies Record<string, WitnessPin>

// =============================================================================================
// The arms.
// =============================================================================================

describe('the pricing witness — a moved pricer with no ledger row is LOUD', () => {
  it.each(FAMILIES)('%s: the computed digest equals its pin, and the pin sits at the newest row declaring the family', (family) => {
    const computed = witnessDigest(PROBES[family].values())
    const verdict = checkWitness(family, computed, PINNED[family], ENGINE_PRICING_LEDGER)
    // (a) + (b) as one verdict, so the failure carries the contract at the moment of the edit.
    expect(verdict.ok ? 'ok' : verdict.message).toBe('ok')
    expect(computed, `(a) ${family}: computed digest vs PINNED`).toBe(PINNED[family].digest)
    expect(PINNED[family].atVersion, `(b) ${family}: the pin's version vs the ledger`).toBe(
      latestVersionDeclaring(family, ENGINE_PRICING_LEDGER),
    )
  })

  it.each(FAMILIES)('%s: CROSS-ENGINE GUARD — no probe output sits within 1e-4 of a .5 rounding edge', (family) => {
    const knifeEdge = PROBES[family]
      .values()
      .filter(([, raw]) => Math.abs(raw - Math.floor(raw) - 0.5) < 1e-4)
      .map(([label, raw]) => `${label} = ${raw}`)
    expect(knifeEdge, 'move these probe points off the rounding edge').toEqual([])
  })

  it.each(FAMILIES)('%s: NON-VACUITY — nudging one probe input moves the digest (the grid is not blind)', (family) => {
    const probe = PROBES[family]
    const base = probe.values()
    const nudged = probe.perturbedValues()
    expect(nudged.length, 'the nudge moves an input, never the grid’s size').toBe(base.length)
    expect(witnessDigest(nudged)).not.toBe(witnessDigest(base))
    // …and the grid is not degenerate: it produces many distinct whole-dollar answers.
    expect(new Set(wholeDollars(base)).size, `${family}: distinct outputs`).toBeGreaterThan(10)
  })
})

describe('the working-year tax floor’s probes (ledger v12, 2026-10-20) — additive, controlled, and not blind', () => {
  const floorGrid = TAX.grid.floor

  it('the floor is purely ADDITIVE: each family’s legacy slice (the pre-v12 probes, verbatim) still digests to its pre-v12 pin', () => {
    // R5 at the pricer level: every output the witness pinned before the floor is byte-identical after
    // it — the re-pin at v12 is the grid GROWING, never a pre-floor price moving.
    expect(witnessDigest(taxLegacyProbes(TAX.grid)), 'tax legacy slice').toBe(PRE_FLOOR_PINS.tax.digest)
    expect(witnessDigest(stateLegacyProbes(STATE_TAX.grid)), 'stateTax legacy slice').toBe(PRE_FLOOR_PINS.stateTax.digest)
  })

  it('THE CONTROL (R3): at B = I = 0 the floor helpers return the floor-ABSENT figure BIT FOR BIT, at every probe point — and the base moves it where it should', () => {
    // The "pay never lowers the charge" check below is a property of this grid's SMALL benefits only:
    // past the §86 85 %-of-benefit cap at a large benefit the pay CAN lower the portfolio's increment (KTD4
    // — regime-conditional; the floor block's §86-cap arm pins one), so the large SS value skips it.
    const MONOTONE_SS_MAX = 31_013.29
    let checked = 0
    let movedByBase = 0
    let ssTaxedAlone = 0
    for (const filing of FILING_STATUSES) {
      for (const y of floorGrid.years) {
        for (const c of count65sFor(filing)) {
          for (const ss of floorGrid.ss) {
            const ctx = { ssBenefit: ss, filing, count65: c, calendarYear: y, priceShift: 0 as const, minLivingAge: 60 }
            const zero = prepareWorkingYearFloor({ ordinaryBase: 0, investmentIncome: 0, ordinaryBaseInvestment: 0 }, ctx)
            const withPay = prepareWorkingYearFloor({ ordinaryBase: 102_003.67, investmentIncome: 0, ordinaryBaseInvestment: 0 }, ctx)
            if (zero.zeroTax > 0) ssTaxedAlone += 1
            for (const [po, pg] of floorGrid.portfolio) {
              const absent = floorAbsentTax(po, pg, ss, filing, c, y)
              const at = `${filing} ${c}×65 ss ${ss} P ${po}+${pg} ${y}`
              expect(Object.is(workingYearFederalCharge(zero, po, pg, pg, 0, undefined).tax, absent), `B = I = 0: ${at}`).toBe(true)
              checked += 1
              const paid = workingYearFederalCharge(withPay, po, pg, pg, 0, undefined).tax
              // On this grid's small benefits the pay never lowers the charge — a grid property, not a law.
              if (ss <= MONOTONE_SS_MAX) expect(paid, `B > 0 never charges less: ${at}`).toBeGreaterThanOrEqual(absent - 1e-6)
              if (po + pg > 0 && paid > absent + 1) movedByBase += 1
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(100)
    expect(movedByBase, 'non-vacuity: $102,003.67 of pay lifts the charge on portfolio income at many probe points').toBeGreaterThan(20)
    expect(ssTaxedAlone, 'non-vacuity: the large benefit carries a tax of its own (T(0, ss) > 0), so the exactness branch is read').toBeGreaterThan(0)
  })

  it('FLOOR IGNORED (the recorded "helper ignores B" mutant, kept as an arm): handing the helper B = 0 — or I = 0 — moves the tax digest off its pin', () => {
    const pinned = witnessDigest(TAX.run(TAX.grid))
    expect(pinned, 'premise: the live grid is the pinned one').toBe(PINNED.tax.digest)
    const ignoringB = witnessDigest([
      ...taxLegacyProbes(TAX.grid),
      ...taxFloorProbes(floorGrid, (_b, i) => ({ ordinaryBase: 0, investmentIncome: i, ordinaryBaseInvestment: 0 })),
      ...taxSurtaxProbes(TAX.grid.surtax),
    ])
    const ignoringI = witnessDigest([
      ...taxLegacyProbes(TAX.grid),
      ...taxFloorProbes(floorGrid, (b) => ({ ordinaryBase: b, investmentIncome: 0, ordinaryBaseInvestment: 0 })),
      ...taxSurtaxProbes(TAX.grid.surtax),
    ])
    expect(ignoringB, 'a floor blind to the pay is caught').not.toBe(pinned)
    expect(ignoringI, 'a floor blind to the investment income is caught').not.toBe(pinned)
  })

  it('WAGE IGNORED (the state twin): handing the state pricer a zero wage moves the stateTax digest off its pin — NC’s base is seen', () => {
    const pinned = witnessDigest(STATE_TAX.run(STATE_TAX.grid))
    expect(pinned, 'premise: the live grid is the pinned one').toBe(PINNED.stateTax.digest)
    const ignoringWage = witnessDigest([...stateLegacyProbes(STATE_TAX.grid), ...stateWageProbes(STATE_TAX.grid, () => 0)])
    expect(ignoringWage).not.toBe(pinned)
  })

  it('against the SHIPPED ledger the pre-v12 pins read `row-unpinned` for BOTH families — v12 declared tax AND stateTax (and v13 tax again), so neither pin could have stayed', () => {
    const newest = { tax: /v34 declares/, stateTax: /v34 declares/ } as const
    for (const family of ['tax', 'stateTax'] as const) {
      const old = PRE_FLOOR_PINS[family]
      const v = checkWitness(family, old.digest, old, ENGINE_PRICING_LEDGER)
      expect(v.ok, family).toBe(false)
      if (v.ok) continue
      expect(v.reason, family).toBe('row-unpinned')
      expect(v.message, family).toMatch(newest[family])
    }
  })
})

describe('the 3.8% surtax’s probes (ledger v13, 2026-11-29) — seen, not blind, and the floor slice moves only where the line is crossed', () => {
  const surtaxGrid = TAX.grid.surtax

  it('SURTAX IGNORED (the planted mutant, kept as an arm): every investment-income argument the grid controls handed 0 moves the tax digest off its pin', () => {
    const pinned = witnessDigest(TAX.run(TAX.grid))
    expect(pinned, 'premise: the live grid is the pinned one').toBe(PINNED.tax.digest)
    const ignored = witnessDigest([...taxLegacyProbes(TAX.grid), ...taxFloorProbes(TAX.grid.floor, undefined, () => 0), ...taxSurtaxProbes(surtaxGrid, () => 0)])
    expect(ignored, 'a surtax dropped from the federal total is caught').not.toBe(pinned)
    // …and each slice sees it on its own: the surtax slice, and the floor slice through the gain it hands.
    expect(witnessDigest(taxSurtaxProbes(surtaxGrid, () => 0))).not.toBe(witnessDigest(taxSurtaxProbes(surtaxGrid)))
    expect(witnessDigest(taxFloorProbes(TAX.grid.floor, undefined, () => 0))).not.toBe(witnessDigest(taxFloorProbes(TAX.grid.floor)))
  })

  it('B’S INVESTMENT PART IGNORED: handing the floor B’s investment part as 0 moves the surtax slice (the floor reads it)', () => {
    expect(witnessDigest(taxSurtaxProbes(surtaxGrid, undefined, () => 0))).not.toBe(witnessDigest(taxSurtaxProbes(surtaxGrid)))
  })

  it('the grid reaches BOTH sides of the min and both lines: investment income the smaller side, MAGI’s excess the smaller side, and under the line, at every filing', () => {
    let investmentBinds = 0
    let excessBinds = 0
    let under = 0
    for (const filing of FILING_STATUSES) {
      for (const y of surtaxGrid.years) {
        const line = netInvestmentIncomeTaxLine(filing, y, 0)
        for (const inv of surtaxGrid.investment) {
          for (const m of surtaxGrid.magis) {
            if (m <= line) under += 1
            else if (inv > 0 && inv < m - line) investmentBinds += 1
            else if (inv > m - line) excessBinds += 1
          }
        }
      }
    }
    expect(investmentBinds, 'investment income the smaller side').toBeGreaterThan(5)
    expect(excessBinds, 'MAGI over the line the smaller side').toBeGreaterThan(5)
    expect(under, 'under the line').toBeGreaterThan(5)
  })

  it('the v12 floor slice moves only where the line is crossed: at every probe point whose readings and portfolio stay under the line, its figure is the pre-surtax composition', () => {
    // The pre-surtax figure, re-composed from the pricers with investment income 0 (federal, no state; the readings'
    // costliest increment plus T(0, ss), as `workingYearFederalCharge` composes it — the same order of operations).
    const t = (o: number, g: number, ss: number, filing: FilingStatus, c: number, y: number) =>
      ordinaryPlusCapitalGainsTax(o + taxableSocialSecurity(o + g, ss, filing, y, 0), g, 0, filing, c, y, 0, undefined)
    const magiOf = (o: number, g: number, ss: number, filing: FilingStatus, y: number) => o + taxableSocialSecurity(o + g, ss, filing, y, 0) + g
    const f = TAX.grid.floor
    let unmovedChecked = 0
    let moved = 0
    for (const filing of FILING_STATUSES) {
      for (const y of f.years) {
        const line = netInvestmentIncomeTaxLine(filing, y, 0)
        for (const c of count65sFor(filing)) {
          for (const ss of f.ss) {
            for (const b of f.bases) {
              for (const i of f.investments) {
                const floor = prepareWorkingYearFloor({ ordinaryBase: b, investmentIncome: i, ordinaryBaseInvestment: 0 }, { ssBenefit: ss, filing, count65: c, calendarYear: y, priceShift: 0, minLivingAge: 60 })
                for (const [po, pg] of f.portfolio) {
                  const charge = workingYearFederalCharge(floor, po, pg, pg, 0, undefined).tax
                  const highestMagi = Math.max(magiOf(po + b + i, pg, ss, filing, y), magiOf(po + b, pg + i, ss, filing, y))
                  if (highestMagi <= line) {
                    const zero = t(0, 0, ss, filing, c, y)
                    const shapes: ReadonlyArray<readonly [number, number]> = i === 0 ? [[b, 0]] : [[b, 0], [b + i, 0], [b, i]]
                    let pre = Number.NEGATIVE_INFINITY
                    for (const [ob, gb] of shapes) {
                      const base = t(ob, gb, ss, filing, c, y)
                      const full = t(po + ob, pg + gb, ss, filing, c, y)
                      pre = Math.max(pre, base === zero ? full : full - base + zero)
                    }
                    expect(Object.is(charge, pre), `under the line, unmoved: ${filing} ${c}×65 ss ${ss} B ${b} I ${i} P ${po}+${pg} ${y}`).toBe(true)
                    unmovedChecked += 1
                  } else if ((i > 0 || pg > 0)) {
                    moved += 1
                  }
                }
              }
            }
          }
        }
      }
    }
    expect(unmovedChecked, 'non-vacuity: many floor points sit under the line').toBeGreaterThan(200)
    expect(moved, 'non-vacuity: some floor points cross it with investment income').toBeGreaterThan(20)
  })

  it('against the SHIPPED ledger the pre-v13 tax pin reads `row-unpinned` — v13 declares tax, so it could never have stayed', () => {
    const v = checkWitness('tax', PRE_SURTAX_TAX_PIN.digest, PRE_SURTAX_TAX_PIN, ENGINE_PRICING_LEDGER)
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('row-unpinned')
    expect(v.message).toMatch(/v34 declares/)
  })
})

describe('the basis probes (ledger v14, 2026-12-02) — additive to the pricers, and not blind', () => {
  it('no pricer moved: each family’s probes without the basis slice still digest to their pre-v14 pins', () => {
    expect(witnessDigest([...taxLegacyProbes(TAX.grid), ...taxFloorProbes(TAX.grid.floor), ...taxSurtaxProbes(TAX.grid.surtax)]), 'tax').toBe(PRE_BASIS_PINS.tax.digest)
    expect(witnessDigest([...stateLegacyProbes(STATE_TAX.grid), ...stateWageProbes(STATE_TAX.grid)]), 'stateTax').toBe(PRE_BASIS_PINS.stateTax.digest)
  })

  it('BASIS NEVER SHRINKS (the planted mutant, kept as an arm): every step handed 1 moves the tax and the stateTax digests off their pins', () => {
    const never = (): number => 1
    const taxPinned = witnessDigest(TAX.run(TAX.grid))
    const statePinned = witnessDigest(STATE_TAX.run(STATE_TAX.grid))
    expect(taxPinned, 'premise: the live tax grid is the pinned one').toBe(PINNED.tax.digest)
    expect(statePinned, 'premise: the live stateTax grid is the pinned one').toBe(PINNED.stateTax.digest)
    const taxPlanted = witnessDigest([...taxLegacyProbes(TAX.grid), ...taxFloorProbes(TAX.grid.floor), ...taxSurtaxProbes(TAX.grid.surtax), ...taxBasisProbes(BASIS_GRID, never), ...taxYieldProbes(YIELD_GRID)])
    const statePlanted = witnessDigest([...stateLegacyProbes(STATE_TAX.grid), ...stateWageProbes(STATE_TAX.grid), ...stateBasisProbes(BASIS_GRID, never), ...stateYieldProbes(YIELD_GRID)])
    expect(taxPlanted).not.toBe(taxPinned)
    expect(statePlanted).not.toBe(statePinned)
  })

  it('the slice reaches both sides of B′: a step of exactly 1 before it (an aged plant, and the year a later plan is built in is a step of its own) and a rise after it', () => {
    expect(framePriceStep(2020, 2025, 0), 'an aged plant before the anchor').toBe(1)
    expect(framePriceStep(2024, 2026, 0), 'the anchor year steps into the next').toBeGreaterThan(1)
    expect(framePriceStep(2028, 2027, 0), 'a year before a late plan’s build year').toBe(1)
    expect(framePriceStep(2028, 2028, 0), 'a late plan steps from its own build year').toBeGreaterThan(1)
  })

  it('against the SHIPPED ledger the pre-v14 pins read `row-unpinned` for both families — v14 declares tax and stateTax', () => {
    for (const family of ['tax', 'stateTax'] as const) {
      const pin = PRE_BASIS_PINS[family]
      const v = checkWitness(family, pin.digest, pin, ENGINE_PRICING_LEDGER)
      expect(v.ok, family).toBe(false)
      if (v.ok) continue
      expect(v.reason, family).toBe('row-unpinned')
      expect(v.message, family).toMatch(/v34 declares/)
    }
  })
})

describe('the yield probes (ledger v15, 2026-12-02) — additive to the pricers, not blind, and declared on all four families', () => {
  const PRE_YIELD_SLICES = {
    tax: () => [...taxLegacyProbes(TAX.grid), ...taxFloorProbes(TAX.grid.floor), ...taxSurtaxProbes(TAX.grid.surtax), ...taxBasisProbes(BASIS_GRID)],
    stateTax: () => [...stateLegacyProbes(STATE_TAX.grid), ...stateWageProbes(STATE_TAX.grid), ...stateBasisProbes(BASIS_GRID)],
    medicare: () => MEDICARE.run(MEDICARE.grid).filter(([label]) => !label.startsWith('yield ') && !label.startsWith('aim ') && !label.startsWith('grown ')),
    aca: () => ACA.run(ACA.grid).filter(([label]) => !label.startsWith('yield ') && !label.startsWith('acaMagi ') && !label.startsWith('keyed ') && !label.startsWith('aim ') && !label.startsWith('grown ')),
  } as const

  it('the earlier probes, verbatim, still digest to each family’s pre-v15 pin (the yield is additive to every pricer it composes) — `medicare` excepted since v17, which moved its line probes on purpose', () => {
    for (const family of ['tax', 'stateTax', 'aca'] as const) {
      expect(witnessDigest(PRE_YIELD_SLICES[family]()), family).toBe(PRE_YIELD_PINS[family].digest)
    }
    expect(witnessDigest(PRE_YIELD_SLICES.medicare()), 'medicare: v17 moved its line probes').not.toBe(PRE_YIELD_PINS.medicare.digest)
  })

  it('YIELD IGNORED (the planted mutant, kept as an arm): every yield handed as $0 moves the tax, stateTax, aca and medicare digests off their pins', () => {
    const planted = {
      tax: witnessDigest([...PRE_YIELD_SLICES.tax(), ...taxYieldProbes(YIELD_GRID, NO_YIELD)]),
      stateTax: witnessDigest([...PRE_YIELD_SLICES.stateTax(), ...stateYieldProbes(YIELD_GRID, NO_YIELD)]),
      medicare: witnessDigest([...PRE_YIELD_SLICES.medicare(), ...medicareYieldProbes(YIELD_GRID, NO_YIELD)]),
      aca: witnessDigest([...PRE_YIELD_SLICES.aca(), ...acaYieldProbes(YIELD_GRID, NO_YIELD)]),
    }
    for (const family of ['tax', 'stateTax', 'medicare', 'aca'] as const) {
      const pinned = witnessDigest(PROBES[family].values())
      expect(pinned, `premise: the live ${family} grid is the pinned one`).toBe(PINNED[family].digest)
      expect(planted[family], family).not.toBe(pinned)
    }
  })

  it('TAX-FREE INTEREST MISROUTED: handed to the ordinary part instead moves the tax digest (the slice tells §86-only from AGI)', () => {
    const misrouted: YieldFor = (y) => ({ ...y, ordinary: y.ordinary + y.taxFree, taxFree: 0 })
    expect(witnessDigest(taxYieldProbes(YIELD_GRID, misrouted))).not.toBe(witnessDigest(taxYieldProbes(YIELD_GRID)))
  })

  it('against the SHIPPED ledger the pre-v15 pins read `row-unpinned` for all four families — v15 declares tax, stateTax, aca and medicare', () => {
    // The newest row declaring each family: v15 for two, v16 for `aca` (the marketplace limit by coverage year), v17 for
    // `medicare` (the surcharge lines in the statute's form).
    const newest = { tax: /v34 declares/, stateTax: /v34 declares/, medicare: /v37 declares/, aca: /v35 declares/ } as const
    for (const family of ['tax', 'stateTax', 'medicare', 'aca'] as const) {
      const pin = PRE_YIELD_PINS[family]
      const v = checkWitness(family, pin.digest, pin, ENGINE_PRICING_LEDGER)
      expect(v.ok, family).toBe(false)
      if (v.ok) continue
      expect(v.reason, family).toBe('row-unpinned')
      expect(v.message, family).toMatch(newest[family])
    }
  })
})

describe('the keyed probes (ledger v16, gap 6’s U12) — coverage 2026 unmoved, the keying not blind, declared on `aca`', () => {
  const PRE_KEYED_SLICE = (): Probed => ACA.run(ACA.grid).filter(([label]) => !label.startsWith('keyed ') && !label.startsWith('aim ') && !label.startsWith('grown '))

  it('the earlier probes, read at coverage year 2026, still digest to the pre-v16 pin (coverage 2026 reads exactly the old figures)', () => {
    expect(witnessDigest(PRE_KEYED_SLICE())).toBe(PRE_KEYED_ACA_PIN.digest)
  })

  it('KEYING IGNORED (the planted mutant, kept as an arm): every coverage year read as 2026 moves the aca digest off its pin', () => {
    const pinned = witnessDigest(PROBES.aca.values())
    expect(pinned, 'premise: the live aca grid is the pinned one').toBe(PINNED.aca.digest)
    expect(witnessDigest([...PRE_KEYED_SLICE(), ...acaKeyedProbes(KEYED_YEARS, () => 2026)])).not.toBe(pinned)
  })

  it('the slice sees the raw compare: $0.50 under coverage 2027’s deflated limit keeps the discount, $0.50 over loses it', () => {
    const flag = (side: string, year: number): number =>
      acaKeyedProbes([year]).find(([label]) => label === `keyed limit ${side} flags ${year}`)![1]
    expect([flag('-0.5', 2027), flag('0.5', 2027)]).toEqual([0, 2])
    expect([flag('-0.5', 2026), flag('0.5', 2026)]).toEqual([0, 2])
  })

  it('against the SHIPPED ledger the pre-v16 aca pin reads `row-unpinned` — v16 declares aca', () => {
    const v = checkWitness('aca', PRE_KEYED_ACA_PIN.digest, PRE_KEYED_ACA_PIN, ENGINE_PRICING_LEDGER)
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('row-unpinned')
    expect(v.message).toMatch(/v35 declares/)
  })
})

describe('the statute-form lines (ledger v17, gap 6’s U5 step (2)) — the moved lines are seen and declared on `medicare`', () => {
  it('against the SHIPPED ledger the pre-v17 medicare pin reads `row-unpinned` — v17 declares medicare', () => {
    const v = checkWitness('medicare', PRE_STATUTE_MEDICARE_PIN.digest, PRE_STATUTE_MEDICARE_PIN, ENGINE_PRICING_LEDGER)
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('row-unpinned')
    expect(v.message).toMatch(/v37 declares/)
  })

  it('the grid sees the move: MAGI 2025’s tier-3 line is CMS’s printed $177,000 single / $354,000 joint (the compounded form read $176,000)', () => {
    const line = (label: string): number => PROBES.medicare.values().find(([l]) => l === label)![1]
    expect([line('IRMAA line tier3 single MAGI 2025'), line('IRMAA line tier3 mfj MAGI 2025')]).toEqual([177_000, 354_000])
  })
})

describe('the aim probes (ledger v18, gap 6’s U5 step (4)) — additive to the pricers, not blind, and declared on all four families', () => {
  const withoutAim = (p: Probed): Probed => p.filter(([label]) => !label.startsWith('aim '))
  const PRE_AIM_SLICES = {
    tax: () => withoutAim(TAX.run(TAX.grid)),
    stateTax: () => withoutAim(STATE_TAX.run(STATE_TAX.grid)).filter(([label]) => !label.startsWith('lowered ')),
    medicare: () => withoutAim(MEDICARE.run(MEDICARE.grid)).filter(([label]) => !label.startsWith('grown ')),
    aca: () => withoutAim(ACA.run(ACA.grid)).filter(([label]) => !label.startsWith('grown ')),
  } as const

  it('no pricer moved: each family’s probes without the aim slice still digest to their pre-v18 pins', () => {
    for (const family of ['tax', 'stateTax', 'medicare', 'aca'] as const) {
      expect(witnessDigest(PRE_AIM_SLICES[family]()), family).toBe(PRE_AIM_PINS[family].digest)
    }
  })

  it('AIM IGNORED (the planted mutant, kept as an arm): every fill aimed at the line’s own last safe dollar moves all four digests off their pins', () => {
    const planted = {
      tax: witnessDigest([...PRE_AIM_SLICES.tax(), ...taxAimProbes(AIM_GRID, LINE_AIM)]),
      stateTax: witnessDigest([...PRE_AIM_SLICES.stateTax(), ...stateAimProbes(AIM_GRID, LINE_AIM), ...stateLoweredProbes(STATE_TAX.grid)]),
      medicare: witnessDigest([...PRE_AIM_SLICES.medicare(), ...medicareAimProbes(AIM_GRID, LINE_AIM)]),
      aca: witnessDigest([...PRE_AIM_SLICES.aca(), ...acaAimProbes(AIM_GRID, LINE_AIM)]),
    }
    for (const family of ['tax', 'stateTax', 'medicare', 'aca'] as const) {
      const pinned = witnessDigest(PROBES[family].values())
      expect(pinned, `premise: the live ${family} grid is the pinned one`).toBe(PINNED[family].digest)
      expect(planted[family], family).not.toBe(pinned)
    }
  })

  it('the slice reaches the aim’s whole domain: a fill under the aim, a year already past it ($0), and the top tier', () => {
    const fills = aimFills(AIM_GRID, SHIPPED_AIM)
    expect(fills.some((f) => f.fill > 0), 'some year fills').toBe(true)
    expect(fills.some((f) => f.fill === 0), 'some year is already past its aim (KTD7’s $0)').toBe(true)
    expect(fills.some((f) => f.at.includes('tier5') && f.fill > 0), 'the top tier fills somewhere').toBe(true)
  })

  it('against the SHIPPED ledger the pre-v18 pins read `row-unpinned` for all four families — v18 declares tax, stateTax, aca and medicare', () => {
    for (const family of ['tax', 'stateTax', 'medicare', 'aca'] as const) {
      const pin = PRE_AIM_PINS[family]
      const v = checkWitness(family, pin.digest, pin, ENGINE_PRICING_LEDGER)
      expect(v.ok, family).toBe(false)
      if (v.ok) continue
      expect(v.reason, family).toBe('row-unpinned')
      expect(v.message, family).toMatch(family === 'medicare' ? /v37 declares/ : family === 'aca' ? /v35 declares/ : /v34 declares/)
    }
  })
})

describe('checkWitness — planted failures, both ways (the checker itself is under test)', () => {
  const family: PricingFamily = 'tax'
  const pin = PINNED[family]
  const latest = latestVersionDeclaring(family, ENGINE_PRICING_LEDGER)
  const withNewRow = (f: PricingFamily): readonly PricingLedgerRow[] => [
    ...ENGINE_PRICING_LEDGER,
    {
      version: ENGINE_PRICING_LEDGER.length + 1,
      kind: 'reprice',
      families: [f],
      shippedOn: '2099-01-01',
      sinceEpochDay: epochDayFromIsoDate('2099-01-01'),
      solverCodeVersion: null,
      commits: ['(planted)'],
      what: '(planted by the checker test)',
    },
  ]
  const moved = (pin.digest ^ 0x5a5a5a5a) >>> 0

  it('the baseline passes (a checker that always fails would pass the arms below)', () => {
    expect(checkWitness(family, pin.digest, pin, ENGINE_PRICING_LEDGER)).toEqual({ ok: true })
  })

  it('a MOVED digest with NO new row fails — and the message carries the append-then-re-pin contract', () => {
    const v = checkWitness(family, moved, pin, ENGINE_PRICING_LEDGER)
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('digest-moved')
    expect(v.message).toMatch(/with no new ENGINE_PRICING_LEDGER row declaring it/)
    expect(v.message).toMatch(/Append a row \(src\/engine\/pricingVersion\.ts\) declaring tax/)
    expect(v.message).toMatch(/bump SOLVER_CODE_VERSION if the family is scored/)
    expect(v.message).toMatch(/Never re-pin alone: a saved household would recompute a different answer with no note\./)
  })

  it('a NEW ROW with the digest UNMOVED fails (the pin lags the ledger) — and names the over-declare / blind-grid fork', () => {
    const v = checkWitness(family, pin.digest, pin, withNewRow(family))
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('row-unpinned')
    expect(v.message).toMatch(/did NOT move/)
  })

  it('a new row AND a moved digest, still pinned at the old version, fails too (re-pin both halves)', () => {
    const v = checkWitness(family, moved, pin, withNewRow(family))
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('row-unpinned')
  })

  it('BOTH moved together — a new row declaring the family, the digest re-pinned at its version — passes', () => {
    const ledger = withNewRow(family)
    expect(checkWitness(family, moved, { atVersion: ENGINE_PRICING_LEDGER.length + 1, digest: moved }, ledger)).toEqual({ ok: true })
  })

  it('a new row for a DIFFERENT family never licenses this family’s moved digest', () => {
    const v = checkWitness(family, moved, pin, withNewRow('aca'))
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('digest-moved')
  })

  it('a pin AHEAD of the ledger fails (a pin can only follow a row)', () => {
    const v = checkWitness(family, pin.digest, { atVersion: latest + 1, digest: pin.digest }, ENGINE_PRICING_LEDGER)
    expect(v.ok).toBe(false)
    if (v.ok) return
    expect(v.reason).toBe('pin-ahead')
  })

  it('latestVersionDeclaring reads the ledger, not the array length: 0 for a family no row declares', () => {
    // `aca` was declared by no row before v15 (the yearly yield): the ledger as it stood then reads 0.
    const beforeV15 = ENGINE_PRICING_LEDGER.filter((r) => r.version < 15)
    expect(latestVersionDeclaring('aca', beforeV15)).toBe(0)
    expect(latestVersionDeclaring('aca', ENGINE_PRICING_LEDGER)).toBe(35) // v35: a first year split at a 65th birthday; before it v34: what lowers North Carolina's tax, and v31: a marketplace plan priced by the age on January 1 (v30: the printed 2027 figures, keyed by year (v29: a retired year's income above its spending pays its own bills (v28: a couple's draw comes from each required withdrawal first (v27: the brackets and the deduction rise slower than prices (v26: the extras and out-of-pocket medical grow (v25: marketplace premiums outgrow prices, and the required share grows with them (v24 prices rise 2.41% a year to 2035 (v23 a year on the poverty line pays the full premium (v22 the bracket-fill rails count the post-fill draw’s gain; v21 the marketplace rail’s committed-over branch gives the RMD’s free fill; v20 the inherited split’s shortfall read from the balances; v19 the bracket-fill marketplace rail landed in the solve’s own sum))
    expect(latestVersionDeclaring('aca', withNewRow('aca'))).toBe(ENGINE_PRICING_LEDGER.length + 1)
    expect(latestVersionDeclaring('tax', withNewRow('aca'))).toBe(latest)
  })
})

describe('what lowers a state’s federal-income base (ledger v34) — additive, and not blind', () => {
  const slice = (keep: boolean): Probed => STATE_TAX.run(STATE_TAX.grid).filter(([label]) => label.startsWith('lowered ') === keep)

  it('a year with none of the three is priced as before: every earlier probe still digests to its v30 pin', () => {
    expect(witnessDigest(slice(false))).toBe(PRE_LOWERED_STATE_PIN.digest)
  })

  it('THREE FIELDS IGNORED (the planted mutant): North Carolina’s probes move, Pennsylvania’s only by the gift, Florida’s never', () => {
    const [with_, without] = [slice(true), stateLoweredProbes(STATE_TAX.grid, true)]
    const moved = with_.filter(([, x], i) => x !== without[i]![1]).map(([label]) => label)
    for (const what of ['loss', 'items', 'medical', 'all', 'floor']) expect(moved.some((l) => l.startsWith(`lowered ${what} NC`)), what).toBe(true)
    expect(moved.filter((l) => / PA /.test(l)).every((l) => /^lowered (gift|all) /.test(l))).toBe(true)
    expect(moved.some((l) => l.startsWith('lowered gift NC'))).toBe(false) // the withdrawal it no longer adds back is the caller's
    expect(moved.some((l) => / FL /.test(l))).toBe(false)
  })
})
