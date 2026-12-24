/**
 * The Part-B trend resolver — DND-012 battery (the Medicare-cost-trend sourcing unit; council
 * wf_c673339e-257, build spec `docs/plans/features/medicare-cost-trend-build-spec.md`; research
 * packet `docs/research/medicare-cost-trend.md`). Subjects: `buildPartBPricingSchedule` (shape
 * (c) — V.E2 nominal deflated in-engine horizon-matched, pre-anchor CLAMP, C0-continuous ultimate
 * tail) and `irmaaTierSurchargeMonthly` + `IRMAA_ANCHOR_SCALES` (the hawk-honored DISAGGREGATION).
 *
 * DND-012 discipline (architecture "externally-derived fixtures"): a golden value computed via the
 * engine's own formula proves typing, not correctness — so every expectation is re-derived by an
 * OPERATIONALLY-DISTINCT path:
 *   - the NOMINAL premiums are INPUT (CMS's final figure for 2027, V.E2 after it, packet-verified byte-for-byte; the shape test
 *     `constants.shape.test.ts` pins the full vector verbatim). This file consumes them symbolically
 *     and re-derives the deflation with `Math.pow` — the resolver deflates with an ITERATIVE
 *     cumulative multiply (`deflator *= 1+cpi`). Algebraically equal, operationally distinct (the
 *     historical.test blended-multiplier precedent).
 *   - the real-GROWTH plausibility arm ties the resolver's output to real growth worked from two PRINTED
 *     tables, V.E2's premiums over the Social Security Trustees' CPI index (+3.55%/yr 2026–2031, +4.09%
 *     2026→2035) — never the engine's own deflation (build-spec ruling #4). It EXCLUDES the two
 *     falsified alternatives (real-flat 0%, and the 3.2% path carried to 2026-12-19 → +2.76% / +3.29%).
 *   - the surcharge tie-out reads the pinned IRMAA constant; the cost-share identity arm re-derives
 *     it from the base × statutory-share (the DND-009 cross-axis the `irmaa` entry documents).
 *
 * copyGuard (burned/063): this file's whole blob is scanned (comments included) for re-typed dated
 * dollar literals. The anchor ($202.90) and every IRMAA threshold/surcharge are read from
 * `@engine/constants`, NEVER typed — the standalone digits appear nowhere below.
 *
 * If any resolver output contradicts a hand derivation here, that is the STOP signal (insight 091 —
 * trace, never fit the test to the code).
 */
import { describe, it, expect } from 'vitest'
import {
  boundPartBPricingSchedule,
  buildPartBPricingSchedule,
  irmaaBillScalesFor,
  irmaaScheduleAsCompared,
  irmaaTierSurchargeMonthly,
  IRMAA_ANCHOR_SCALES,
  type IrmaaSurchargeScales,
} from '@engine/healthOverlay'
import { irmaa, medicareCostTrend, partB2026, type MedicareCostTrendTable } from '@engine/constants'

// ---------------------------------------------------------------------------
// Canonical inputs — READ symbolically (never re-typed; the copyGuard).
// ---------------------------------------------------------------------------
const trend = medicareCostTrend.value
/** The 2026 real-$ anchor. Its ONE canonical home is `partB2026` (burned/057); V.E2's finalized
 *  2026 row IS this value, and the trend table deliberately omits the anchor row (shape test pins
 *  `premiums.some(2026) === false`). At scale 1.0 by definition. */
const anchor = partB2026.value.standardPremiumMonthly
/** The anchor-year Part D IRMAA add-ons per tier — the ONE home (`irmaa.tiers`); V.E4's 2026 row
 *  equals it to the cent (the Part D sourcing pass, 2026-07-19). */
const partDAnchor = irmaa.value.tiers.map((t) => t.partDSurchargeMonthly)
/** The near-term horizon-matched deflator base (the SS Trustees' CPI index, 2.41%/yr avg to 2035). */
const NEAR = 1 + trend.cpiNearTermAvg
/** The derived ultimate REAL escalator (1+3.8% nominal)/(1+2.4% CPI-W) ≈ 1.0137 — the tail's
 *  per-year growth, C0-spliced onto the 2035 real value. Derived in the CONSUMER, never stored. */
const realUltimate = (1 + trend.ultimateNominalGrowth) / (1 + trend.cpiUltimate)
/** anchorYear + |premiums| = 2026 + 9 = 2035 — the last deflated table year (the splice edge);
 *  asserted here so a table-shape drift fails the setup before any arm runs. */
const tableEdgeYear = trend.anchorYear + trend.premiums.length
if (tableEdgeYear !== 2035) throw new Error(`[test setup] the V.E2 table edge moved (${tableEdgeYear}) — re-derive the splice arms`)

/** The packet-verified nominal V.E2 premium for a calendar year, read from the sourced table
 *  (INPUT — the transcription axis lives in the shape test's full-vector pin). */
const nominalFor = (year: number): number => {
  const row = trend.premiums.find((r) => r.calendarYear === year)
  if (!row) throw new Error(`[test setup] no V.E2 nominal row for ${year}`)
  return row.nominalMonthly
}
/** The INDEPENDENT deflation oracle: nominal ÷ (1 + near-term CPI)^(year − anchor), by `Math.pow`
 *  (operationally distinct from the resolver's iterative product — DND-012). */
const realFor = (year: number): number => nominalFor(year) / Math.pow(NEAR, year - trend.anchorYear)

describe('buildPartBPricingSchedule — shape (c): deflated V.E2, pre-anchor clamp, C0 ultimate tail (DND-012)', () => {
  // Arms 1/2/4 index into one 2026-anchored schedule (calendar 2026 @ t0 … 2036 @ t10).
  const sched = buildPartBPricingSchedule(trend, anchor, partDAnchor, 2026, 11, 0)

  it('ARM 1 — the anchor year (calendar 2026, t=0) prices the anchor exactly at scale {1, 1}', () => {
    // y === anchorYear ⇒ baseMonthlyReal = partBBaseMonthlyAnchor verbatim; scale = anchor/anchor = 1.
    // The identity V.E2[2026] == partB2026 == scale-1 is the one-home pin (burned/057).
    expect(sched[0]!.baseMonthlyReal).toBe(anchor)
    expect(sched[0]!.scales).toEqual({ partB: 1, partDByTier: [1, 1, 1, 1, 1] })
  })

  it('ARM 2 — a mid-table year (calendar 2030, t=4): base_real = nominal(2030) ÷ 1.0241^4, scale = base_real/anchor', () => {
    // HAND DERIVATION (packet Table V.E2): nominal(2030) = $255.50.
    //   1.0241^4 = 1.099941187424  ⇒  base_real = 255.50 / 1.099941187424 ≈ $232.2851 (real 2026-$).
    //   scale.partB = 232.2851 / 202.90 ≈ 1.14483 ; scale.partD held at 1 (disaggregated).
    // Independent path: Math.pow(1.0241, 4) vs the resolver's four iterated multiplies.
    const expected2030 = realFor(2030) // nominal(2030) / Math.pow(NEAR, 4)
    expect(sched[4]!.baseMonthlyReal).toBeCloseTo(expected2030, 8)
    expect(sched[4]!.scales.partB).toBeCloseTo(expected2030 / anchor, 10)
    // Part D at 2030 — the FIRST post-cliff year (the Part D sourcing pass): V.E4(2030) =
    // [51.70, 103.40, 155.10, 206.80, 224.00] nominal, deflated by the SAME 1.0241^4, divided by
    // the pinned anchor row [14.50, 37.50, 60.40, 83.30, 91.00]. HAND: tier 1 = 51.70/1.099941/14.50
    // ≈ 3.2416; tier 5 = 224.00/1.099941/91.00 ≈ 2.2379 — the PER-TIER DIVERGENCE the scalar-scale
    // (and any base-premium-derived) design cannot represent.
    const vE4_2030 = trend.partDIrmaa.find((r) => r.calendarYear === 2030)!.addOnsMonthly
    vE4_2030.forEach((nom, k) => {
      expect(sched[4]!.scales.partDByTier[k]!, `partD tier ${k} @2030`).toBeCloseTo(nom / Math.pow(NEAR, 4) / partDAnchor[k]!, 10)
    })
    expect(sched[4]!.scales.partDByTier[0]!).toBeGreaterThan(3) // tier-1 post-cliff ≈ 3.24×
    expect(sched[4]!.scales.partDByTier[4]!).toBeLessThan(2.5) //  tier-5 post-cliff ≈ 2.24× — genuinely different
    // Sanity: a mid-cliff-decade real premium sits well ABOVE the anchor (real growth is real).
    expect(sched[4]!.baseMonthlyReal).toBeGreaterThan(anchor)
  })

  it('ARM 2b — the resolver output matches the INDEPENDENT real growth of the two printed tables (build-spec #4; excludes real-flat AND the old 3.2% path)', () => {
    // Two printed tables, no engine rate: V.E2's premiums over the anchor, and the 2026 Social Security Trustees Report's
    // CPI index (2026 = 100; 2028 = 104.92, then 2.4% a year, so 2031 = 104.92 × 1.024³; 2035 = 123.87). The old band fenced
    // out the 2.4% path as a "horizon mismatch" on Table II.D1's 3.2% alone; the printed index itself rises 2.4% a year from
    // 2028, so 2.4% is no trap. Real-flat (0%) and the 3.2% path (+2.757%, +3.293%) must fall outside: over 0.7 points under.
    // 2031 is at t=5, 2035 at t=9 in the 2026-anchored schedule; the implied real CAGR off the anchor.
    const cagr2031 = Math.pow(sched[5]!.baseMonthlyReal / anchor, 1 / (2031 - 2026)) - 1
    const cagr2035 = Math.pow(sched[9]!.baseMonthlyReal / anchor, 1 / (2035 - 2026)) - 1
    const growth = (year: number, prices: number): number => Math.pow(nominalFor(year) / prices / anchor, 1 / (year - 2026)) - 1
    for (const [got, year, index, printed] of [[cagr2031, 2031, 1.0492 * 1.024 ** 3, 0.03547], [cagr2035, 2035, 1.2387, 0.04093]] as const) {
      expect(growth(year, index), `${year}: the printed growth`).toBeCloseTo(printed, 5)
      expect(Math.abs(got - growth(year, index)), `${year}: the resolver’s, within 0.01 points`).toBeLessThan(0.0001)
      for (const wrong of [0, growth(year, 1.032 ** (year - 2026))]) expect(got - wrong, `${year}: real-flat and 3.2% fall outside`).toBeGreaterThan(0.007)
    }
  })

  it('ARM 3 — THE CLAMP (aged-vault domain, insights 076/085): start 2024 → 2024/2025/2026 all price the anchor; 2027 is the first deflated year', () => {
    // An aged vault begins at calendar 2024 (its year-0). Pre-anchor sim years CLAMP to the 2026
    // anchor real premium. CONSERVATIVE by direction: the realized 2024/2025 NOMINAL premiums were
    // $174.70 / $185.00 (packet anchors) — BELOW the $202.90 2026 anchor, and lower still in real
    // terms — so clamping UP to the anchor OVERSTATES the pre-anchor Medicare cost (the honest,
    // survival-understating direction; a downward extrapolation would be the optimistic sin).
    const clamp = buildPartBPricingSchedule(trend, anchor, partDAnchor, 2024, 6, 0) // 2024..2029
    expect(clamp[0]!.baseMonthlyReal).toBe(anchor) // 2024 clamps to anchor …
    expect(clamp[1]!.baseMonthlyReal).toBe(anchor) // 2025 clamps to anchor …
    expect(clamp[2]!.baseMonthlyReal).toBe(anchor) // 2026 IS the anchor year (y <= anchorYear)
    expect(clamp[0]!.scales.partB).toBe(1)
    expect(clamp[1]!.scales.partB).toBe(1)
    expect(clamp[2]!.scales.partB).toBe(1)
    // t=3 (2027) is the FIRST deflated table year: CMS's final 2027 premium, $209.40, / 1.0241^1 = $204.4722.
    const expected2027 = realFor(2027)
    expect(clamp[3]!.baseMonthlyReal).toBeCloseTo(expected2027, 8)
    expect(clamp[3]!.baseMonthlyReal).toBeCloseTo(204.4722, 4)
    expect(clamp[3]!.baseMonthlyReal).not.toBe(anchor) // the clamp releases at the anchor year
  })

  it('ARM 4 — THE C0 SPLICE: 2035 = the in-table real value exactly; 2036 = 2035_real × (1.038/1.024); NO jump', () => {
    // The tail anchors at the EDGE's own real value (2035), never the anchor year. HAND DERIVATION:
    //   real(2035) = nominal(2035) $360.60 / 1.0241^9 (= 1.239028498) ≈ $291.03 (real 2026-$).
    //   real(2036) = real(2035) × (1.038/1.024 ≈ 1.013672) ≈ $295.01 — C0-continuous by construction.
    //   ratio real(2036)/real(2035) = 1.038/1.024 EXACTLY (the splice has no discontinuity).
    const expected2035 = realFor(2035) // nominal(2035) / Math.pow(NEAR, 9)
    expect(sched[9]!.baseMonthlyReal).toBeCloseTo(expected2035, 8)
    // The ratio pins BOTH the escalator AND that the tail anchored at 2035, not the anchor year:
    // had it anchored at $202.90 × realUltimate, 2036/2035 would read ≈ 205.67/291.03 ≈ 0.707, not 1.0137.
    const spliceRatio = sched[10]!.baseMonthlyReal / sched[9]!.baseMonthlyReal
    expect(spliceRatio).toBeCloseTo(realUltimate, 12)
    // And the value itself is the edge's real value escalated once — not the anchor's.
    expect(sched[10]!.baseMonthlyReal).toBeCloseTo(expected2035 * realUltimate, 8)
    expect(sched[10]!.baseMonthlyReal).not.toBeCloseTo(anchor * realUltimate, 2) // the splice-off-anchor mutant
  })

  it('ARM 5 — long-tail sanity (insight 028): a ~2075 horizon (50yr) stays finite/positive; consecutive tail ratios are CONSTANT', () => {
    const tail = buildPartBPricingSchedule(trend, anchor, partDAnchor, 2026, 50, 0) // calendar 2026..2075
    expect(tail.length).toBe(50)
    // Finite and strictly positive THROUGHOUT (never Infinity/NaN — the persisted-sentinel / DND-009
    // class; a runaway escalator or a zero-divide would surface here on the far horizon).
    for (let t = 0; t < tail.length; t++) {
      expect(Number.isFinite(tail[t]!.baseMonthlyReal) && tail[t]!.baseMonthlyReal > 0, `year ${2026 + t} finite > 0`).toBe(true)
    }
    // The tail (calendar > 2035, i.e. t >= 10) grows at a CONSTANT ratio = realUltimate. Check
    // consecutive PURE-tail years (t = 11..49, both endpoints in the escalator region; the splice
    // edge 2036/2035 is pinned separately in ARM 4).
    expect(realUltimate).toBeGreaterThan(1) // the ultimate real trend is upward (+1.37%/yr)
    for (let t = 11; t < tail.length; t++) {
      const ratio = tail[t]!.baseMonthlyReal / tail[t - 1]!.baseMonthlyReal
      expect(ratio, `tail ratio at calendar ${2026 + t}`).toBeCloseTo(realUltimate, 12)
    }
  })

  describe('ARM 6 — fail-loud on malformed inputs (burned/062; insight 010)', () => {
    it('a non-integer startCalendarYear throws', () => {
      expect(() => buildPartBPricingSchedule(trend, anchor, partDAnchor, 2026.5, 10, 0)).toThrow(/startCalendarYear must be an integer/)
    })
    it('a negative horizon throws', () => {
      expect(() => buildPartBPricingSchedule(trend, anchor, partDAnchor, 2026, -1, 0)).toThrow(/horizon must be a non-negative integer/)
    })
    it('a non-finite or zero anchor premium throws', () => {
      expect(() => buildPartBPricingSchedule(trend, Number.NaN, partDAnchor, 2026, 10, 0)).toThrow(/anchor premium must be finite > 0/)
      expect(() => buildPartBPricingSchedule(trend, 0, partDAnchor, 2026, 10, 0)).toThrow(/anchor premium must be finite > 0/)
      expect(() => buildPartBPricingSchedule(trend, -1, partDAnchor, 2026, 10, 0)).toThrow(/anchor premium must be finite > 0/)
    })
    it('a malformed trend table (GAP year OR non-positive nominal) throws with the named message', () => {
      // Doctored MedicareCostTrendTable literals (NOT dated-figure retypes — synthetic values). The
      // macro assumptions are spread from the sourced table; only `premiums` is corrupted.
      const gapTable: MedicareCostTrendTable = {
        ...trend,
        premiums: [
          { calendarYear: 2027, nominalMonthly: 100 },
          { calendarYear: 2029, nominalMonthly: 110 }, // GAP — 2028 skipped ⇒ not ascending-contiguous
        ],
        vintage: 'doctored-gap',
      }
      const negTable: MedicareCostTrendTable = {
        ...trend,
        premiums: [
          { calendarYear: 2027, nominalMonthly: 100 },
          { calendarYear: 2028, nominalMonthly: -1 }, // non-positive nominal ⇒ malformed
        ],
        vintage: 'doctored-neg',
      }
      expect(() => buildPartBPricingSchedule(gapTable, anchor, partDAnchor, 2026, 10, 0)).toThrow(/malformed trend table/)
      expect(() => buildPartBPricingSchedule(negTable, anchor, partDAnchor, 2026, 10, 0)).toThrow(/malformed trend table/)
    })
    it('a malformed Part D table (row-count mismatch OR a non-positive add-on) throws with the named message', () => {
      const shortD: MedicareCostTrendTable = {
        ...trend,
        partDIrmaa: trend.partDIrmaa.slice(0, 4), // 4 rows vs 9 premium rows — one table, one edge
        vintage: 'doctored-short-d',
      }
      const negD: MedicareCostTrendTable = {
        ...trend,
        partDIrmaa: trend.partDIrmaa.map((r, i) =>
          i === 2 ? { ...r, addOnsMonthly: [...r.addOnsMonthly.slice(0, 4), -1] } : r,
        ),
        vintage: 'doctored-neg-d',
      }
      expect(() => buildPartBPricingSchedule(shortD, anchor, partDAnchor, 2026, 10, 0)).toThrow(/one table, one edge/)
      expect(() => buildPartBPricingSchedule(negD, anchor, partDAnchor, 2026, 10, 0)).toThrow(/malformed Part D trend row/)
      // The mis-LENGTH scales guard at the consumer (a 4-scale vector against 5 tiers):
      expect(() =>
        irmaaTierSurchargeMonthly(irmaa.value.tiers[0]!.singleMagiThreshold + 1, 'single', irmaaScheduleAsCompared(irmaa.value, 2024, 0), {
          partB: 1,
          partDByTier: [1, 1, 1, 1],
        }),
      ).toThrow(/partDByTier carries 4 scales for 5 tiers/)
    })
  })

  describe('the Part D per-tier trend arms (the Part D sourcing pass, 2026-07-19 — DND-012/DND-009)', () => {
    const sched = buildPartBPricingSchedule(trend, anchor, partDAnchor, 2026, 12, 0) // 2026..2037

    it('the pre-cliff capped years ride ≈6%/yr NOMINAL per tier (the §11201 cap made visible), and the 2030 cliff BREAKS it', () => {
      // HAND (V.E4 verbatim / the pinned anchor row): 2027 nominal ratios per tier =
      // [15.40/14.50, 39.70/37.50, 64.00/60.40, 88.30/83.30, 96.40/91.00] ≈ 1.059–1.062 — the
      // capped regime; real scale = nominal ratio / 1.0241 ≈ 1.034–1.037. The 2029→2030 step is the
      // formula reset: tier-1 nominal 17.30→51.70 (≈2.99×) — no smooth model reproduces it, which
      // is WHY the table ships verbatim (never a fitted rate across the boundary; the researcher's
      // named trap #1).
      const y2027 = sched[1]!.scales.partDByTier
      trend.partDIrmaa[0]!.addOnsMonthly.forEach((nom, k) => {
        const nominalRatio = nom / partDAnchor[k]!
        expect(nominalRatio).toBeGreaterThan(1.055)
        expect(nominalRatio).toBeLessThan(1.065)
        expect(y2027[k]!).toBeCloseTo(nominalRatio / NEAR, 10)
      })
      const t1_2029 = sched[3]!.scales.partDByTier[0]!
      const t1_2030 = sched[4]!.scales.partDByTier[0]!
      expect(t1_2030 / t1_2029).toBeGreaterThan(2.5) // the cliff (nominal ≈ 2.99×, real ≈ 2.92×)
    })

    it('beyond the 2035 edge the Part D scales HOLD the edge-year real level (the printed horizon ends; Part B keeps escalating)', () => {
      // 2036 (t=10) and 2037 (t=11) carry BYTE-IDENTICAL Part D scales to 2035 (t=9) — the
      // unsourced tail is never extrapolated as sourced (the disclosed hold; optimistic-direction
      // named in the constant note) — while Part B's tail keeps growing at its sourced escalator.
      expect(sched[10]!.scales.partDByTier).toEqual(sched[9]!.scales.partDByTier)
      expect(sched[11]!.scales.partDByTier).toEqual(sched[9]!.scales.partDByTier)
      expect(sched[10]!.scales.partB).toBeGreaterThan(sched[9]!.scales.partB)
    })

    it('DND-009 — the derived Part B surcharge path reproduces the Trustees’ OWN Table V.E3 within CMS rounding (max($0.50, 0.2%)), 2027–2035', () => {
      // Table V.E3 (p.208–209, transcribed verbatim from the primary PDF by the Part D research
      // pass — an INDEPENDENT CMS computation, not our formula's echo): the per-tier Part B
      // income-related monthly adjustment amounts. Our design derives that path as
      // pinned2026_k × (V.E2 nominal(y)/202.90) — the cost-share identity riding the trended
      // base. The cross-check: derived NOMINAL vs V.E3 verbatim, tolerance max($0.50, 0.2%) —
      // CMS rounds each tier-year cell of its independent computation to the dime AND our
      // derivation compounds the anchor row's own dime-rounding through the tier multiple
      // (largest observed gap: 2035 65% tier, derived $576.89 vs printed $577.40 — 0.09%).
      // Bit-exact equality would fail against CMS's own rounding (the researcher's trap (ii));
      // a 0.2% relative bound still refutes any real drift (a mis-deflated path is off by ≥3%).
      const VE3: ReadonlyArray<readonly [number, readonly number[]]> = [
        [2027, [83.7, 209.4, 335.1, 460.7, 502.6]],
        [2028, [89.8, 224.5, 359.2, 493.9, 538.8]],
        [2029, [95.3, 238.4, 381.5, 524.5, 572.2]],
        [2030, [102.1, 255.4, 408.7, 561.9, 613.0]],
        [2031, [108.8, 272.1, 435.4, 598.6, 653.0]],
        [2032, [116.0, 290.1, 464.2, 638.3, 696.3]],
        [2033, [125.4, 313.6, 501.8, 689.9, 752.6]],
        [2034, [135.3, 338.4, 541.5, 744.5, 812.2]],
        [2035, [144.4, 360.9, 577.4, 794.0, 866.2]],
      ]
      for (const [year, addOns] of VE3) {
        const nominalRatio = nominalFor(year) / anchor
        irmaa.value.tiers.forEach((tier, k) => {
          const derived = tier.partBSurchargeMonthly * nominalRatio
          const tolerance = Math.max(0.5, 0.002 * addOns[k]!)
          expect(Math.abs(derived - addOns[k]!), `V.E3 ${year} tier ${k}: derived ${derived.toFixed(2)} vs printed ${addOns[k]}`).toBeLessThanOrEqual(tolerance)
        })
      }
    })
  })
})

describe('irmaaTierSurchargeMonthly — the disaggregated trend scales (hawk-honored; DND-012)', () => {
  // The identity frame (MAGI 2024 → bill 2026: the pinned lines) — this block tests the SCALES, not the price frame.
  const SCHED = irmaaScheduleAsCompared(irmaa.value, 2024, 0)
  const tiers = SCHED.tiers
  const t0 = tiers[0]! // the first surcharge tier

  it('ARM 7 — scales {partB: 2, partD: 1}: a tier-1 crossing = partB × 2 + partD × 1 (the DISAGGREGATION pin)', () => {
    // A MAGI $1 over the tier-1 single threshold (and provably under tier-2) selects tier 0 exactly.
    const magi = t0.singleMagiThreshold + 1
    expect(magi).toBeGreaterThan(t0.singleMagiThreshold) // over tier-1 …
    expect(magi).toBeLessThan(tiers[1]!.singleMagiThreshold) //   … under tier-2 ⇒ cleanly tier 0
    const scales: IrmaaSurchargeScales = { partB: 2, partDByTier: [1, 1, 1, 1, 1] }
    // EXACT: partB rides ×2, partD stays ×1 (its OWN path — never Part B's ratio). A
    // Part-D-scaled-by-Part-B mutant would compute partB×2 + partD×2 here (off by one partD),
    // reddening this assertion — the disaggregation catch that ARM 8's anchor tie-out (both
    // scales 1) structurally CANNOT see.
    expect(irmaaTierSurchargeMonthly(magi, 'single', SCHED, scales)).toBe(
      t0.partBSurchargeMonthly * 2 + t0.partDSurchargeMonthly,
    )
    // With IRMAA_ANCHOR_SCALES {1, 1} the same crossing yields the U14-era combined surcharge
    // (partB + partD, pre-trend) — the identity element.
    expect(irmaaTierSurchargeMonthly(magi, 'single', SCHED, IRMAA_ANCHOR_SCALES)).toBe(
      t0.partBSurchargeMonthly + t0.partDSurchargeMonthly,
    )
    // NaN/zero/negative scales THROW on EITHER field (finiteness-first; a NaN scale would silently
    // zero/corrupt a surcharge through the multiply — insight 010).
    const unit = [1, 1, 1, 1, 1]
    for (const bad of [
      { partB: Number.NaN, partDByTier: unit },
      { partB: 1, partDByTier: [1, 1, Number.NaN, 1, 1] },
      { partB: 0, partDByTier: unit },
      { partB: 1, partDByTier: [1, 1, 1, 0, 1] },
      { partB: -1, partDByTier: unit },
      { partB: 1, partDByTier: [-1, 1, 1, 1, 1] },
    ]) {
      expect(() => irmaaTierSurchargeMonthly(magi, 'single', SCHED, bad)).toThrow(/surcharge scales must be finite > 0/)
    }
    // Finiteness-first on the MAGI too (a NaN passes every > compare as false ⇒ phantom no-surcharge).
    expect(() => irmaaTierSurchargeMonthly(Number.NaN, 'single', SCHED, IRMAA_ANCHOR_SCALES)).toThrow(/IRMAA-MAGI must be finite/)
  })

  it('ARM 8 — THE 2026 TIE-OUT (the planted-red mandate): at anchor scale the derived surcharge IS the pinned constant, every tier, both filings', () => {
    // At anchor scale {1, 1} the returned surcharge for a MAGI crossing exactly tier k is
    // partB_k × 1 + partD_k × 1 = the PINNED (partB_k + partD_k). This is the structural tie-out:
    // a mutant that DERIVED the 2026 surcharge (e.g. base×(share/0.25−1)) instead of reading the
    // pinned constant would differ by up to CMS dime-rounding (see ARM 9) and RED here (exact).
    tiers.forEach((tier, k) => {
      const combined = tier.partBSurchargeMonthly + tier.partDSurchargeMonthly
      // Single: MAGI $1 over tier k's single threshold selects exactly tier k (thresholds ascending,
      // gaps >> 1) — the highest tier that applies.
      expect(irmaaTierSurchargeMonthly(tier.singleMagiThreshold + 1, 'single', SCHED, IRMAA_ANCHOR_SCALES), `single tier ${k}`).toBe(combined)
      // MFJ: the same, on the MFJ threshold column.
      expect(irmaaTierSurchargeMonthly(tier.mfjMagiThreshold + 1, 'mfj', SCHED, IRMAA_ANCHOR_SCALES), `mfj tier ${k}`).toBe(combined)
    })
    // Below the first tier ⇒ no surcharge (the implicit base tier).
    expect(irmaaTierSurchargeMonthly(t0.singleMagiThreshold, 'single', SCHED, IRMAA_ANCHOR_SCALES), 'AT the threshold pays 0 (strict >)').toBe(0)
  })

  it('ARM 9 — THE COST-SHARE IDENTITY (DND-009): each tier\'s Part B surcharge ≈ anchor × (share/0.25 − 1) within CMS dime-rounding', () => {
    // The `irmaa` entry documents: tier k's Part B TOTAL = share_k × the full program cost, where the
    // base is 25% of full cost ⇒ fullCost = anchor/0.25. So the surcharge (total − base) satisfies
    //   surcharge_k = share_k × (anchor/0.25) − anchor = anchor × (share_k/0.25 − 1).
    // This is the identity that JUSTIFIES scaling the surcharge with the trended base (surcharge ∝
    // base). Re-derived here from the base × statutory share — an axis independent of the pinned
    // surcharge digits — and matched within CMS's dime rounding (≤ $0.10). HAND DERIVATION (anchor
    // = $202.90):
    //   tier0 share 0.35 → 202.90 × (1.40 − 1) = $81.16   vs pinned $81.20   (Δ 0.04)
    //   tier1 share 0.50 → 202.90 × (2.00 − 1) = $202.90  vs pinned $202.90  (Δ 0.00)
    //   tier2 share 0.65 → 202.90 × (2.60 − 1) = $324.64  vs pinned $324.60  (Δ 0.04)
    //   tier3 share 0.80 → 202.90 × (3.20 − 1) = $446.38  vs pinned $446.30  (Δ 0.08)
    //   tier4 share 0.85 → 202.90 × (3.40 − 1) = $486.96  vs pinned $487.00  (Δ 0.04)
    const BASE_SHARE = 0.25 // the standard premium is 25% of the full Part B program cost
    const shares = [0.35, 0.5, 0.65, 0.8, 0.85]
    expect(shares).toHaveLength(tiers.length) // the identity covers every tier
    tiers.forEach((tier, k) => {
      const share = shares[k]!
      const identitySurcharge = anchor * (share / BASE_SHARE - 1)
      expect(Math.abs(tier.partBSurchargeMonthly - identitySurcharge), `tier ${k} cost-share Δ ≤ $0.10`).toBeLessThanOrEqual(0.1)
    })
  })
})

describe('irmaaBillScalesFor — the bill year’s scales for a compared schedule (the step card’s crossing price; DND-012)', () => {
  // The register's Tier 0 *The Medicare step card prices crossing the next surcharge step at 2026
  // prices…*: a MAGI of year M meets the lines of the bill of year M + lookback, and the engine bills
  // that crossing at THAT calendar year's scales (`partBPricingByT[t]`, t = bill − start). The helper
  // must return exactly those — re-derived here from the READ V.E2 / V.E4 rows by `Math.pow`, never
  // through the resolver's iterated product.
  const lookback = irmaa.value.magiLookbackYears
  const handScalesForBillYear = (billYear: number): IrmaaSurchargeScales => {
    const n = billYear - trend.anchorYear
    const partDRow = trend.partDIrmaa.find((r) => r.calendarYear === billYear)
    if (!partDRow) throw new Error(`[test setup] no V.E4 row for ${billYear}`)
    return {
      partB: nominalFor(billYear) / Math.pow(NEAR, n) / anchor,
      partDByTier: partDRow.addOnsMonthly.map((nom, k) => nom / Math.pow(NEAR, n) / partDAnchor[k]!),
    }
  }

  it('MAGI 2026 (the `retired` step card) bills in 2028 — the 2028 V.E2 / V.E4 rows over 1.0241², never the anchor’s identity', () => {
    const got = irmaaBillScalesFor(irmaaScheduleAsCompared(irmaa.value, 2026, 0))
    const want = handScalesForBillYear(2026 + lookback)
    expect(got.partB).toBeCloseTo(want.partB, 10)
    want.partDByTier.forEach((s, k) => expect(got.partDByTier[k]!, `partD tier ${k}`).toBeCloseTo(s, 10))
    expect(got.partB).toBeGreaterThan(1) // the anchor's identity is exactly the defect this closes
  })

  it('MAGI 2030 (the `healthnc` step card) bills in 2032 — past the IRA §11201 Part D reset, so tier 1’s Part D scale is ~3×', () => {
    const got = irmaaBillScalesFor(irmaaScheduleAsCompared(irmaa.value, 2030, 0))
    const want = handScalesForBillYear(2030 + lookback)
    expect(got.partB).toBeCloseTo(want.partB, 10)
    want.partDByTier.forEach((s, k) => expect(got.partDByTier[k]!, `partD tier ${k}`).toBeCloseTo(s, 10))
    expect(got.partDByTier[0]!).toBeGreaterThan(3)
  })

  it('is the ENGINE’s own bill: equal to the bound schedule’s slot for that calendar year from any sim start (the scales key on the calendar year alone)', () => {
    for (const start of [2024, 2026, 2029]) {
      const sched = boundPartBPricingSchedule(start, 20, 0, undefined)
      for (const magiYear of [2024, 2026, 2030, 2036]) {
        const t = magiYear + lookback - start
        if (t < 0 || t >= sched.length) continue
        expect(irmaaBillScalesFor(irmaaScheduleAsCompared(irmaa.value, magiYear, 0)), `start ${start}, MAGI ${magiYear}`).toEqual(sched[t]!.scales)
      }
    }
  })

  it('the bound schedule IS buildPartBPricingSchedule over the canonical constants (one binding — the engine’s bill site and the card read the same)', () => {
    expect(boundPartBPricingSchedule(2026, 12, 0, undefined)).toEqual(buildPartBPricingSchedule(trend, anchor, partDAnchor, 2026, 12, 0))
  })

  it('a pre-anchor MAGI year (an aged vault’s 2024) bills in the anchor year — the identity scales, by the clamp', () => {
    expect(irmaaBillScalesFor(irmaaScheduleAsCompared(irmaa.value, 2024, 0))).toEqual(IRMAA_ANCHOR_SCALES)
  })
})
