/**
 * The per-candidate healthcare cost-stream builder (C3 §3b) — "healthcare ON at the tested
 * date" is STREAM CONSTRUCTION, not an engine gate. The engine has NO retirement boundary:
 * the overlay's ACA gate keys off a finite-positive `enrolledPremium[t]` (+ a pre-65 living
 * member), and IRMAA keys off Medicare enrollment — so the ONLY way a candidate work-stop
 * date moves healthcare is by building the streams it consumes. This module is that single
 * owner. `buildCandidateParams(Y)` (dateSearch.ts) calls it with every still-working person's
 * `retireOffset = Y`; a plain-decumulation caller with bridge years uses it with the ENTERED
 * offsets (the same builder closes the latent shipped ≈$0-lagged-IRMAA hole for them).
 *
 * THE CONTRACT — WINDOW-GATE, never reshape (§3b, decided):
 *   - The entered ACA/OOP schedules are AGE-ANCHORED per-sim-year values ("what coverage
 *     would cost at each age, were you retired then"). The builder only ZEROES them in the
 *     household working window `[0, windowStart)` and passes them through VERBATIM from
 *     `windowStart` — values are NEVER time-shifted, so two candidate windows price the same
 *     absolute sim-year at the same entered value, and CRN comparability across candidates
 *     holds on the value axis too.
 *   - `windowStart = max(0, max_i coverOffset_i)` — the window opens when the LAST plan at work ends
 *     (the §0 household-level R33 reading: employer family coverage while anyone holds it). That is the last worker's
 *     stop, but for a later job whose plan does not cover them both (the separate-stops build's U6): there it
 *     is the first stop, and the working years after it are priced on the marketplace beside their pay.
 *     Where the household says the plan at work does not cover the one who stopped, that person's OWN part of the price is
 *     charged in the working years too, by {@link composeCover} (below).
 *     THE PREMISE IS ASKED, NEVER ASSUMED: this gate is honest only when a plan at work really does cover the retired member,
 *     and it zeroes `oopMedical` as well. Intake asks (`health.employerPlanCoversRetiredMember`, gated by
 *     `anyRetiredPre65WhileAnotherWorks`). A yes is this gate. A no was refused until 2026-12-24, while the marketplace
 *     discount could not read a worker's pay; it reads it now, so a no is priced (`own`, below). `oopMedical` stays gated on
 *     work for both: what a working year costs holds the household's medical.
 *   - Gated working years carry an EXPLICIT 0 — an entered "no premium", never an absent
 *     hole: the validateParams date-route coverage arm treats ABSENT as the error (a silently
 *     healthcare-blind date), while the wage-blind arm rejects only POSITIVE premiums in
 *     bridge years. Explicit 0s satisfy both. Holes in the RETIRED window pass through as
 *     holes (the coverage arm's job is to catch them).
 *   - `oopMedical` is gated on WORK, never on cover: 0 until the last worker stops (the §6 guard's
 *     sibling: no working year may carry a nonzero HSA-qualified spend — what a working year costs
 *     already holds its medical).
 *   - The IRMAA-MAGI SEED is Y-INVARIANT (pre-sim actual tax returns no candidate can move) —
 *     this builder never touches it.
 *
 * PER-PERSON MEDICARE ONSET (§3b): `onset_i = max(65 − currentAge_i, coverOffset_i)` in
 * sim-year terms — employer coverage past 65 DELAYS Medicare enrollment (the correct
 * real-world model, and the only off-switch for a member working past 65, since no premium
 * stream gates IRMAA); an already-retired person collapses to their 65th sim-year (a retired
 * 66yo IS enrolled from t = 0 — the household `max(65, A)` form would have zeroed their
 * ENTIRE Medicare cost during a spouse's working years: base Part B included, understated
 * cost, a falsely-early date). Values ≤ 0 mean "enrolled before the sim started".
 *
 * THE WORKING-YEAR IRMAA-MAGI OVERRIDE (§3b): the `irmaaMagiSeed` structurally covers ONLY
 * `t < lookback`, so a member crossing onset at `t ≥ lookback` (the common mid-50s case)
 * would lag-read a clamped working year's ≈$0 computed MAGI → lowest tier → understated
 * surcharge → a falsely-early date, SILENTLY (0 is finite). The override supplies a per-year
 * working-year IRMAA-MAGI from the entered figures (whole pay plus investment income),
 * covering exactly the working window `[0, windowStart)` and summing the still-working
 * members per year (each member drops out at their OWN stop). The overlay records it
 * ADDITIVELY (`override[t] + computed`) — never replacement (a working-year conversion /
 * claimed-while-working SS / a 73+ worker's RMD lands in the computed component; additive
 * errs only conservative/later). The run takes off what each year's taxable pay leaves out, per path
 * (`simulate.medicareIncomeOverride`), so the bill and the tax read one pay.
 *
 * PURE: a function of its arguments only — no clock/entropy/environment (engine-purity lint).
 * Death truncation is deliberately ABSENT here: streams are per-CANDIDATE, not per-path (one
 * transform cannot see per-path deaths). THE DEATH-PATH RESIDUAL, as modeled: on a path where the
 * household's LAST worker dies at `d < windowStart` (their job covering both), the clamp stops at `d` (`simulate.ts`'s
 * `cashTermsForYear` is death-aware) but every stream here keeps its working-window value through
 * `windowStart` — so in `[d, windowStart)`:
 *   - a retired pre-65 survivor's coverage is still $0 (`enrolledPremium` / `slcsp` gated to 0: the
 *     plan at work the intake's premise leaned on was the worker's, and whatever replaces it is
 *     unpriced — the OPTIMISTIC direction, on the flagship route's mixed household). Not so for a person with cover of
 *     their OWN: their premium goes on, priced without the dead worker's pay, which is right;
 *   - `oopMedical` is still 0, so no HSA-qualified spend is sized in those years (the survivor's
 *     spending hold reads its own scalar, `survivorOopMedicalReal`, and is untouched);
 *   - the IRMAA-MAGI override still sums the dead worker's working-year figure to that worker's own
 *     stop (the overlay adds it with no liveness gate), so a Medicare-enrolled survivor whose lookback
 *     reads those years carries an OVERSTATED MAGI.
 * UNDISCLOSED: no string a household reads names it — `employerCoverageHelp` says the tool adds no health
 * cost of its own for the stopped spouse "while one of you is still working", "until their Medicare starts",
 * which reads as the OPPOSITE timing on a death path; no METHODOLOGY_DISCLOSURES row is healthcare. Filed 2026-10-20:
 * the register's Tier 0 *On a death path the surviving retired spouse's health coverage is priced at $0
 * until the dead worker's planned stop date…*.
 * (CORRECTED 2026-10-20: this line said "the death-path residual is disclosed (§7, D2-owned)". The
 * accumulation decision record's §7 promised a disclosure through the §0 channel — the SAME channel
 * the 2026-08-14 correction above found never shipped.)
 */

import { payInYear, type PayByYear } from '@engine/benefitYear'
import type { PersonCoverParts } from '@shared/model'

/** One person's cover before Medicare, as the plan has it: every price a full yearly price by ABSOLUTE sim year (real $), 0
 *  from their 65th sim year; with `monthsAt65`, that year holds those months' price and the years after it 0. */
export interface PersonCoverInput {
  /** Their own part of the marketplace price and of its benchmark, on the age curve (`intakeMap.marketplaceSharesByYear`). */
  readonly marketplacePremium: readonly number[]
  readonly marketplaceBenchmark: readonly number[]
  /** A plan that is not on the marketplace. `whole`: until Medicare. `cobra`: the old job's plan for 18 months, then the
   *  marketplace. */
  readonly other?: { readonly kind: 'whole' | 'cobra'; readonly premium: readonly number[] }
  /** The months of the year they turn 65 that come before Medicare, where a birth month gives any (`turning65.ts`). */
  readonly monthsAt65?: number
  /** They have stopped, another person still works, and the plan at work does not cover them: their cover is their own from
   *  the year they stopped. `discount` false: they could join that plan, so they get no marketplace discount while it lasts
   *  (26 U.S.C. §36B(c)(2)(B), (C); 26 CFR §1.36B-2(c)(3)). What that plan costs is never asked, and the law gives the
   *  discount back where it is dear, so a yes can read too low. */
  readonly own?: { readonly discount: boolean }
}

/** What B9 knows of the months before the birthday of someone who turns 65 in the plan's first year. `priced`: what their own cover
 *  costs in them is in the price lists. `atWork`: a plan at work covers them ($0) for as long as that cover lasts. Neither: B9
 *  can't price those months, so the year stays whole on Medicare. */
export interface FirstYearCover {
  readonly priced: boolean
  readonly atWork: boolean
}

/** The two price lists a run charges, and who holds what in them. */
export interface ComposedCover {
  readonly enrolledPremium: readonly number[]
  readonly slcsp: readonly number[]
  readonly preMedicareCover: readonly PersonCoverParts[]
}

/** COBRA's 18 months from the start of a year run six months into the next. */
const COBRA_MONTHS_IN_SECOND_YEAR = 6

/** What COBRA charges in sim year `t` for someone whose cover at work ended in sim year `s` (29 U.S.C. §1162(2)(A)(i): 18
 *  months, for the worker and the spouse alike): `cobra` its price alone, `dearer` the dearer of it and the marketplace, or
 *  `null` once it is over. Whole years, so a year that is part COBRA takes the dearer price, and no discount.
 *   - A stop still ahead is at the start of year `s`: one whole year, then half of `s + 1`.
 *   - A stop in the past is known only by the person's age then, so it can fall up to a year later than `s` says, and any
 *     year may be a part year. The half year that could reach `s + 3` is not charged (they can move to the marketplace at
 *     January 1), except where it is this year.
 *  `months`: how much of year `t` they need it for, from January; under 12 only in the year they turn 65. Where the stop is
 *  known to the start of year `s`, the second year's first six months are COBRA's own: someone who turns 65 by July of it
 *  never needs the marketplace. */
export function cobraInYear(s: number, t: number, wholeFirstYear: boolean, months = 12): 'cobra' | 'dearer' | null {
  if (t < s) return null
  if (s >= 0) return t === s || (t === s + 1 && months <= COBRA_MONTHS_IN_SECOND_YEAR) ? (wholeFirstYear ? 'cobra' : 'dearer') : t === s + 1 ? 'dearer' : null
  return t <= s + 2 || (s === -3 && t === 0) ? 'dearer' : null
}

/**
 * The two price lists of a household where somebody is not on the marketplace, or the one who stopped has cover of their own
 * while the other works. ONE home, both routes: each tested date (`buildHealthcareStreams`) and the all-retired run.
 *
 * Before the year a person's own cover starts, nothing is charged for them (a plan at work covers them): the end of the LAST
 * cover at work, or, with cover of their own, the year they stopped.
 *
 * A PLAN THAT IS NOT ON THE MARKETPLACE NEVER GETS THE DISCOUNT. It is written into the same `enrolledPremium`, with nothing in
 * the benchmark, so a year with nobody on the marketplace has a $0 benchmark and pays in full. Where the two kinds meet, the
 * engine caps the discount at the year's whole price, so a big benchmark over a cheap marketplace plan would pay for the other
 * plan; §36B(b)(2)(A) caps it at the marketplace premium. So the benchmark is held at that premium. It leans gloomy there, by
 * up to the household's own share of the benchmark; an exact answer needs a third price list.
 *
 * `coverEndsAhead`: the last cover at work ends at the start of that sim year (a tested date), not some time in the past. In
 * the past nobody says whose job the cover came from, so COBRA is charged alone in its first year only where everyone
 * stopped in that same year.
 */
export function composeCover(people: readonly HealthStreamPerson[], cover: readonly PersonCoverInput[], coverEndsAhead: boolean): ComposedCover {
  if (cover.length !== people.length) throw new Error(`[healthcareStreams] ${cover.length} covers for ${people.length} people — never silently re-indexed`)
  const lastCoverEnds = Math.max(...people.map((p) => p.coverOffset))
  const everyoneStopsTogether = people.every((p) => p.coverOffset === lastCoverEnds)
  const years = cover[0]?.marketplacePremium.length ?? 0
  const enrolledPremium = new Array<number>(years).fill(0)
  const slcsp = new Array<number>(years).fill(0)
  const parts = people.map(() => ({ marketplace: new Array<number>(years).fill(0), other: new Array<number>(years).fill(0) }))
  for (let t = 0; t < years; t++) {
    let onMarketplace = 0
    let onOther = 0
    let benchmark = 0
    cover.forEach((c, i) => {
      const person = people[i]!
      const from = c.own !== undefined ? person.coverOffset : lastCoverEnds
      const turns65 = 65 - person.currentAge
      // Their Medicare starts with the year they turn 65, or after the months of it a birth month leaves before the birthday.
      const partYear = t === turns65 && (c.monthsAt65 ?? 0) > 0
      if (t < from || (t >= turns65 && !partYear)) return
      const marketplace = c.marketplacePremium[t]!
      const cobra = c.other?.kind === 'cobra' ? cobraInYear(from, t, coverEndsAhead || everyoneStopsTogether, partYear ? c.monthsAt65 : undefined) : null
      if (c.other !== undefined && (c.other.kind === 'whole' || cobra !== null)) {
        const price = cobra === 'dearer' ? Math.max(c.other.premium[t]!, marketplace) : c.other.premium[t]!
        parts[i]!.other[t] = price
        onOther += price
        return
      }
      parts[i]!.marketplace[t] = marketplace
      onMarketplace += marketplace
      if (c.own === undefined || c.own.discount || t >= lastCoverEnds) benchmark += c.marketplaceBenchmark[t]!
    })
    enrolledPremium[t] = onMarketplace + onOther
    slcsp[t] = onOther > 0 ? Math.min(benchmark, onMarketplace) : benchmark
  }
  return { enrolledPremium, slcsp, preMedicareCover: parts }
}

/** One household member, in the builder's vocabulary: their whole-year age at sim year 0 and
 *  their work-stop offset in sim-years (`retirementAge − currentAge`; ≤ 0 = already retired).
 *  In the date sweep every still-working person's offset IS the candidate `Y` (§0), except the one
 *  who keeps working after it (`LaterStop`), whose offset is `Y` plus their own extra years. */
export interface HealthStreamPerson {
  readonly currentAge: number
  readonly retireOffset: number
  /** When this person's cover at work ends, in sim-years: their own stop, but `Y` where their later job gives no cover for
   *  them both (the separate-stops build's D5: Medicare follows the cover, not the job). REQUIRED: read as the stop, it
   *  would drop years of premiums. */
  readonly coverOffset: number
}

/** The ENTERED, age-anchored schedules + per-person working-year income figures (D1 collects
 *  these; the engine consumes them as given). All indexed by ABSOLUTE sim-year. */
export interface EnteredHealthSchedules {
  /** Per-year enrolled-plan premium were the household retired that year (real $). */
  readonly enrolledPremium?: readonly number[]
  /** Per-year SLCSP benchmark were the household retired that year (real $). */
  readonly slcsp?: readonly number[]
  /** Per-year out-of-pocket qualified medical (real $; B1's HSA cap consumes it). */
  readonly oopMedical?: readonly number[]
  /** Each person's cover before Medicare, where anyone's is not the plain marketplace answer ({@link PersonCoverInput}): the two
   *  price lists are then composed from it, and `enrolledPremium` and `slcsp` above are not read. */
  readonly coverByPerson?: readonly PersonCoverInput[]
  /** What B9 knows of the first year's months, people-aligned, where someone turns 65 in it. Which of the two counts turns on the
   *  tested stop, so it is settled here for each. */
  readonly firstYearCover?: readonly FirstYearCover[]
  /** Per-person working-year IRMAA-MAGI figures (real $: whole pay plus entered investment
   *  income; the run takes the pre-tax deposits and premiums off, `simulate.medicareIncomeOverride`), aligned by index to the builder's `people`. A figure that changes once
   *  is a person whose smaller job follows the main one: each year records that year's own pay. */
  readonly workingYearIrmaaMagiByPerson?: readonly PayByYear[]
}

/** The built per-candidate streams, ready to land on `OverlayParams` (the engine consumes
 *  them through the same validated fields as any caller's). */
export interface BuiltHealthStreams {
  readonly enrolledPremium?: readonly number[]
  readonly slcsp?: readonly number[]
  readonly oopMedical?: readonly number[]
  /** Who holds which cover: present only with `coverByPerson`. */
  readonly preMedicareCover?: readonly PersonCoverParts[]
  /** Per-person Medicare-enrollment onset (sim-year terms), people-aligned — ALWAYS built
   *  (the absent-signal biological default is the engine's, not this builder's). */
  readonly medicareOnsetSimYear: readonly number[]
  /** `OverlayParams.medicareMidFirstYear` for this stop; absent where it splits nobody's first year. */
  readonly medicareMidFirstYear?: readonly boolean[]
  /** The working-year additive IRMAA-MAGI override, covering exactly `[0, windowStart)`.
   *  Absent when no one works or no figures were supplied. */
  readonly irmaaMagiOverride?: readonly number[]
}

/** `onset_i = max(65 − currentAge_i, coverOffset_i)` (§3b) — see the module doc. */
export function medicareOnsetForPerson(currentAge: number, coverOffset: number): number {
  return Math.max(65 - currentAge, coverOffset)
}

/** Window-gate one age-anchored schedule: explicit 0 in `[0, windowStart)`, verbatim
 *  pass-through (holes preserved) from `windowStart`. Same length, same indexing — values
 *  are never time-shifted. */
function windowGate(entered: readonly number[], windowStart: number): readonly number[] {
  const out: number[] = new Array<number>(entered.length)
  for (let t = 0; t < entered.length; t++) {
    if (t < windowStart) {
      out[t] = 0
    } else if (Object.hasOwn(entered, t)) {
      out[t] = entered[t] as number
    }
    // else: a retired-window HOLE stays a hole (absent ≠ 0 — the coverage arm's distinction).
  }
  return out
}

/**
 * Build the per-candidate healthcare streams (§3b). See the module doc for the full
 * contract. Structural misuse fails loud — these inputs are `buildCandidateParams`
 * arithmetic (offsets/ages), not user value-streams: a NaN here is a programming error that
 * would silently mis-window EVERY stream (insight 010 — a NaN survives every relational
 * compare, so `t < windowStart` would read false forever and un-gate the working years).
 * The entered schedule VALUES pass through un-vetted on purpose: `validateParams` is the
 * R19 gate for value streams, and the date-search's all-or-nothing up-front validation maps
 * a bad value to the defined input-failure rejection (never a mid-sweep throw).
 */
export function buildHealthcareStreams(
  people: readonly HealthStreamPerson[],
  entered: EnteredHealthSchedules,
): BuiltHealthStreams {
  if (people.length === 0) throw new Error('[healthcareStreams] at least one person is required')
  for (const p of people) {
    // INTEGER, not just finite (C3 boundary review): these are sim-year indices/whole-year ages
    // by contract. A fractional retireOffset has TWO failure shapes, one loud-but-bare and one
    // silent — `new Array(windowStart)` below throws an undescriptive RangeError when figures
    // are supplied, and with NO figures the fractional windowStart silently corrupts every
    // `t < windowStart` window gate instead (un-gating working years). Reject both here.
    if (!Number.isInteger(p.currentAge) || !Number.isInteger(p.retireOffset) || !Number.isInteger(p.coverOffset)) {
      throw new Error(
        '[healthcareStreams] currentAge/retireOffset/coverOffset must be whole-year integers — a NaN/fractional offset silently mis-windows every stream (insight 010)',
      )
    }
  }
  const figures = entered.workingYearIrmaaMagiByPerson
  if (figures !== undefined && figures.length !== people.length) {
    throw new Error(
      `[healthcareStreams] workingYearIrmaaMagiByPerson has ${figures.length} entries but the household has ${people.length} people — never silently re-indexed`,
    )
  }

  // The household working window: open until the LAST worker stops (§0's household-level
  // R33 reading). All-retired ⇒ 0 ⇒ every gate below is a verbatim pass-through.
  const windowStart = Math.max(0, ...people.map((p) => p.retireOffset))
  // The premiums open when the last plan at work ends: the same year, but for a later job with no cover for both.
  const coverEnds = Math.max(0, ...people.map((p) => p.coverOffset))

  const medicareOnsetSimYear = people.map((p) => medicareOnsetForPerson(p.currentAge, p.coverOffset))
  // A plan at work still runs in the first year, and covers everyone but whoever has cover of their own: then only `atWork` prices
  // the months. Someone whose own cover at work runs past it has a later onset, and no part year.
  const splitsFirst = (entered.firstYearCover ?? []).map(
    (c, i) => people[i]?.currentAge === 65 && medicareOnsetSimYear[i] === 0 && (coverEnds > 0 && entered.coverByPerson?.[i]?.own === undefined ? c.atWork : c.priced),
  )

  // The override: per working year, the sum of the still-working members' figures (each
  // member's window is their OWN `[0, retireOffset_i)` — a retired member contributes never).
  let irmaaMagiOverride: number[] | undefined
  if (figures !== undefined && windowStart > 0) {
    irmaaMagiOverride = new Array<number>(windowStart)
    for (let u = 0; u < windowStart; u++) {
      let sum = 0
      for (let i = 0; i < people.length; i++) {
        if (u < (people[i]?.retireOffset ?? 0)) sum += payInYear(figures[i] ?? 0, u)
      }
      irmaaMagiOverride[u] = sum
    }
  }

  return {
    ...(entered.coverByPerson !== undefined
      ? composeCover(people, entered.coverByPerson, true)
      : {
          ...(entered.enrolledPremium ? { enrolledPremium: windowGate(entered.enrolledPremium, coverEnds) } : {}),
          ...(entered.slcsp ? { slcsp: windowGate(entered.slcsp, coverEnds) } : {}),
        }),
    ...(entered.oopMedical ? { oopMedical: windowGate(entered.oopMedical, windowStart) } : {}),
    medicareOnsetSimYear,
    ...(splitsFirst.some(Boolean) ? { medicareMidFirstYear: splitsFirst } : {}),
    ...(irmaaMagiOverride ? { irmaaMagiOverride } : {}),
  }
}
