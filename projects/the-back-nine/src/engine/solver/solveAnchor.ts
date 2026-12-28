/**
 * `solveAnchor.ts` — derive the live solve's candidate roster from built household params (U16 §S1 /
 * F1: the missing `SimulationParams → CandidateSet` path).
 *
 * WHY THIS EXISTS. `enumerateCandidates` (the ONE shared enumerator) takes a
 * {@link ConversionAnchorContext} — the year-0 committed-income skeleton + every window year's
 * committed frame + the active income rails — that every U14 fixture hand-builds from fixture-derived
 * figures. No shipped path derived it from a LIVE household's params, so a real GoalPicker pick
 * dead-ended (the recorded blocker). This module is that path.
 *
 * THE ONE LAW (source-bind, never re-derive). Every anchor figure is READ from the SAME shipped seam
 * the engine's own year-t iteration reads, both members alive (a both-alive year's committed income is
 * path-INDEPENDENT — no stochastic return enters it, so it is a pure function of params; mortality is
 * the one path term, and the anchor's frame is the both-alive one):
 *   - `ssBenefit`  ← `personOffsetsFor` + `bothAliveYearBenefit`, the year loop's own pieces in year t (own benefit
 *                    once claimed; the Method-C spousal excess once BOTH have claimed), or `lateSpouseYear` on a run of one
 *                    with a late spouse's record;
 *   - `ongoingTaxable` ← the compiled `overlay.income` leaves' `taxableFull[t]` (both alive ⇒ the FULL
 *                    variant — the exact vector `ongoingIncomeForYear` sums at t), read off the struct; with someone
 *                    still working that year (a run carrying the accumulation construct, between two stops), also their
 *                    pay through the engine's own `personOffsetsFor` + `payInYear`, and the investment income entered for
 *                    a working year. Pay is each worker's taxable pay (`pretaxPremium.taxablePayOf`), the figure that year's
 *                    tax, its marketplace income and Medicare's surcharge all read;
 *   - `rmd`/`rmdAtStart` ← `@engine/rmd`'s `rmdStartAgeForBirthYear` + `selectRmdDivisor` on each
 *                    person's own year-0 pre-tax share (the `perPersonRmd` M6b·B math, t=0);
 *   - `inheritedDistribution` ← the overlay loop's own ledger functions (`simulate.inheritedCommittedIncomeSteady`,
 *                    the Act 5 plan's U12): year 0's asked figures, then each ledger carried by the steady path's
 *                    one growth factor (insight 143: the anchor must see every income the year commits);
 *   - `committedGain` ← the year loop's own `homeSaleYear` (`simulate.homeSaleCommittedGainAllLiving`, gap 5's U9):
 *                    the federally taxed slice of the year's home sales with everyone living, on every frame of a
 *                    run that carries a sale (0 in a year with none), so the rails stop short of the true edge;
 *   - the yearly yield (the yearly yield build's U4, KTD8) ← the year loop's own `taxableYieldForYear` and
 *                    `taxableYieldReads` on year 0's entered taxable balance times the pool profile, carried as a
 *                    SKELETON on every window frame: its ordinary part on `committedYieldOrdinary` (apart from
 *                    `ongoingTaxable`, so the marketplace anchor sums the year in the run's own order), its long-term part
 *                    on `committedGain` (beside a sale's slice), its tax-free interest on `committedTaxFree`. Year 0 is
 *                    exact; a later frame holds year 0's real yield, so an anchored amount can miss a later year's line by
 *                    that year's balance change — optimality, never correctness (scoring runs the full engine);
 *   - the ACA-cliff rail ← the engine's own per-year pricing predicate (`taxOverlay.ts` bracket-fill
 *                    site) + each priced year's own `cliffMagiFor(yearTable, fplForHousehold(livingCount, year))`
 *                    (the marketplace limit by coverage year, gap 6's U12);
 *   - the IRMAA rail ← the shipped `irmaa` schedule + the committed frame (`committedIncomeForYear`) of
 *                    every conversion-window MAGI year whose bill (`t + lookback`) lands inside the
 *                    horizon with someone Medicare-enrolled (the engine's enrollment predicate: the run's own
 *                    Medicare onset where it carries one, else biological 65);
 *   - each year's ACA table ← `healthOverlay.acaTableForCoverageYear(enhancedSubsidies, year)` (the exact
 *                    `taxOverlay.ts` selection, one home).
 *
 * The `pretaxAvailableAtStart` legality base is `overlay.buckets.pretax`; the bracket-edge rail (always
 * active) guarantees at least one anchored conversion whenever there is pre-tax headroom. A household
 * with no headroom yields a conversion-free roster ⇒ the caller returns null (the bucket precondition —
 * the solver cannot validate a household with no anchored conversion grid).
 *
 * PURE (engine-purity lint): no clock, entropy, or environment — a deterministic function of its
 * arguments.
 */
import { expandRothConversion, type RothConversionPlan, type SimulationParams } from '@shared/model'
import { capitalLossSteady, homeSaleCommittedGainAllLiving, inheritedCommittedIncomeSteady, itemizedYearSteady, netWithdrawalForYear, personOffsetsFor, priceShiftOfRun } from '@engine/simulate'
import { bothAliveYearBenefit, payInYear } from '@engine/benefitYear'
import { lateSpouseYear, withLateSpouse } from '@engine/lateSpouse'
import { discountRulesInYear } from '@engine/acaRegime'
import { deductedDepositsOf, pretaxPremiumInYear, pretaxPremiumTermsOf, taxablePayOf } from '@engine/pretaxPremium'
import { taxableYieldForYear, taxableYieldReads, type TaxableYieldReads } from '@engine/taxOverlay'
import { forcedPretax } from '@engine/setWithdrawals'
import { rmdStartAgeForBirthYear, selectRmdDivisor } from '@engine/rmd'
import { cliffMagiFor, type CommittedYearIncome } from '@engine/magiLandscape'
import { acaTableForCoverageYear, fplForHousehold } from '@engine/healthOverlay'
import { partYearsFor, someoneOnMarketplace } from '@engine/turning65'
import { irmaa, solverAmountsPerWindow } from '@engine/constants'
import {
  enumerateCandidates,
  type CandidateSet,
  type ConversionAnchorContext,
  type IrmaaAnchorContext,
} from './candidates'

/** The engine's ageInSimYear convention at t=0 (`startCalendarYear + 0 − birthYear`) — the age
 *  `count65` / Medicare-enrollment / RMD-eligibility key on (NOT the entered `currentAge`, which the
 *  intake derives to the same value; matching the engine's own formula keeps the anchor byte-faithful). */
const simAge0 = (birthYear: number, startCalendarYear: number): number => startCalendarYear - birthYear

/** The household Social-Security benefit in sim year `t` (both alive): the year loop's own offsets and its own both-alive
 *  pieces (`simulate.ts` `cashTermsForYear`, the all-alive branch), summed in its order, so the anchor and the run can never
 *  count a claim year differently, a claim year's part included where a birth month is in. */
function ssBenefitForYear(base: SimulationParams, t: number): number {
  if (base.people.length === 0) return 0
  const { offsets, higherClaimOffset } = personOffsetsFor(base.people)
  if (base.lateSpouse !== undefined) {
    // One person with a late spouse's record: the year loop's own survivor year, the one left living.
    return lateSpouseYear(t, withLateSpouse(base, { people: base.people, offsets, deathOffsets: [base.maxHorizonYears] })).paid
  }
  let ss = 0
  for (const o of offsets) {
    const pieces = bothAliveYearBenefit(t, o, higherClaimOffset)
    ss += pieces.own
    ss += pieces.spousal
  }
  return ss
}

/** The year-0 forced RMD (`perPersonRmd` at t=0, both alive): each person past their birth-year RMD
 *  start age distributes their OWN pre-tax share ÷ their OWN divisor (own age + the living spouse's age
 *  for the >10yr-younger JLLS relief). Falls back to the aggregate pool on the owner when no per-person
 *  pre-tax split is supplied (the M6a path — every live build supplies `pretaxByPerson`). `byPerson`, when handed, takes
 *  each person's part. */
function rmdYear0(base: SimulationParams, byPerson: number[] = []): number {
  const overlay = base.overlay
  if (overlay === undefined || overlay.rmdEnabled !== true) return 0
  const startYear = overlay.startCalendarYear
  const people = base.people
  const perPerson = overlay.pretaxByPerson
  const ageOf = (i: number): number => simAge0(people[i]!.birthYear, startYear)
  const spouseAgeOf = (i: number): number | undefined => {
    const other = i === 0 ? 1 : 0
    return people[other] !== undefined ? ageOf(other) : undefined
  }
  if (perPerson !== undefined) {
    let rmd = 0
    people.forEach((p, i) => {
      const pretaxI = perPerson[i] ?? 0
      if (pretaxI <= 0) return
      if (ageOf(i) < rmdStartAgeForBirthYear(p.birthYear)) return
      byPerson[i] = pretaxI / selectRmdDivisor(ageOf(i), spouseAgeOf(i))
      rmd += byPerson[i]!
    })
    return rmd
  }
  // Aggregate M6a: the whole pre-tax pool RMD'd on the owner's (people[0]) age.
  const owner = people[0]
  if (owner === undefined) return 0
  if (ageOf(0) < rmdStartAgeForBirthYear(owner.birthYear)) return 0
  return overlay.buckets.pretax / selectRmdDivisor(ageOf(0), spouseAgeOf(0))
}

/** The least year 0 needs from savings, nobody at work: its draw less the medical costs an HSA may pay (Medicare's bill only
 *  adds to it). A gift from an IRA never passes the need, so the frame takes no more than this off the required withdrawal. $0
 *  where the run carries a working year's cost: its cash terms need the earnings test, and a smaller gift only stops short. */
function leastNeedYear0(base: SimulationParams): number {
  const overlay = base.overlay
  if (overlay?.accumulation?.workingYearCostReal !== undefined) return 0
  const { offsets, higherClaimOffset } = personOffsetsFor(base.people)
  const net = netWithdrawalForYear(0, base, offsets, base.people.map(() => base.maxHorizonYears), higherClaimOffset)
  return Math.max(0, net - ((overlay?.buckets.hsa ?? 0) > 0 ? (overlay?.oopMedical?.[0] ?? 0) : 0))
}

/**
 * The committed, gross-independent income skeleton of window sim year `t` (both alive — the anchor's
 * deterministic frame), every term read from the seam the engine's year-t iteration reads:
 * `ssBenefitForYear` (the SS timing gates), the compiled income leaves' `taxableFull[t]`, the
 * biological 65+ count at `startCalendarYear + t`, and the forced RMD — year 0's own (`rmdYear0`), and
 * NONE after it: the conversion window ends at the FIRST person's RMD start age
 * (`conversionWindowFor`, `workingWindowsFor`), so no later window year can carry one (asserted, never assumed). The
 * window's FIRST frame IS the anchor skeleton every rail reads (year 0's on the retired route). An inherited IRA's withdrawal (U12) is its own term, on
 * every frame of a run that carries one: year 0's asked figures and the steady path's later rows, never the
 * owner's RMD rule, so the window's end does not bound it. A home sale's taxed slice (gap 5's U9) is a committed
 * long-term gain on every frame of a run that carries a sale: everyone living (the joint exclusion for a couple), 0 in
 * a year with none. The yearly yield (U4, KTD8) is year 0's on EVERY frame ({@link yieldSkeleton}): `candidates.ts`
 * refuses frames whose `committedGain`, `committedTaxFree` or `committedYieldOrdinary` presence differs from the
 * skeleton's, so each term rides every frame whenever year 0's does.
 */
export function committedIncomeForYear(base: SimulationParams, t: number): CommittedYearIncome {
  const overlay = base.overlay
  if (overlay === undefined) {
    throw new Error('[solveAnchor] committedIncomeForYear: a tax-blind spine has no committed-income frame')
  }
  if (!Number.isInteger(t) || t < 0 || t >= base.maxHorizonYears) {
    throw new Error(`[solveAnchor] committedIncomeForYear: sim year ${t} is outside the horizon [0, ${base.maxHorizonYears})`)
  }
  const startYear = overlay.startCalendarYear
  const calendarYear = startYear + t
  const people = base.people
  if (t > 0 && overlay.rmdEnabled === true && people.some((p) => simAge0(p.birthYear, calendarYear) >= rmdStartAgeForBirthYear(p.birthYear))) {
    throw new Error(
      `[solveAnchor] committedIncomeForYear: sim year ${t} reaches an RMD start age — the conversion window must end before it (conversionWindowFor, workingWindowsFor)`,
    )
  }
  let ongoingTaxable = 0
  for (const leaf of overlay.income?.incomeByPerson ?? []) ongoingTaxable += leaf.taxableFull?.[t] ?? 0
  // Someone still working in year t: a window opens at the FIRST stop, so this is the one who keeps a job after it.
  // Keyed on the construct's presence, so a retired run never reaches the sum. Their pay is the taxable one the year's tax and
  // Medicare's surcharge read, or every line would be aimed at from too high an income.
  const accumulation = overlay.accumulation
  if (accumulation !== undefined) {
    const premiums = pretaxPremiumTermsOf(base)
    personOffsetsFor(people).offsets.forEach((o, i) => {
      if (t >= o.retire) return
      const premium = premiums === undefined ? 0 : pretaxPremiumInYear(premiums, i, t, true)
      const taxablePay = taxablePayOf(payInYear(o.earnedIncomeReal, t), deductedDepositsOf(accumulation.contributionsByPerson[i], t), premium)
      ongoingTaxable += taxablePay + (accumulation.workingYearInvestmentByPerson?.[i] ?? 0)
    })
  }
  const inherited = inheritedCommittedIncomeSteady(base, t + 1)
  const saleGain = homeSaleCommittedGainAllLiving(base, t)
  const y = yieldSkeleton(base)
  const gainBeforeLoss = y === undefined ? saleGain : saleGain === undefined ? y.longTerm : saleGain + y.longTerm
  // A capital loss from past years, on the steady roll: off the year's gains, then off its other income.
  const loss = capitalLossSteady(base, t + 1)?.[t]
  const committedGain = gainBeforeLoss === undefined || loss === undefined ? gainBeforeLoss : Math.max(0, gainBeforeLoss - loss.gain)
  // What the household could itemize, and a gift from an IRA: the gift meets part of a required withdrawal untaxed.
  const requiredByPerson: number[] = []
  const required = t === 0 ? rmdYear0(base, requiredByPerson) : 0
  const itemized = itemizedYearSteady(base, t, requiredByPerson)
  const requiredMet = (itemized?.iraGift?.requiredMet ?? []).reduce((a, b) => a + b, 0)
  // A set withdrawal forces its larger figure out of pre-tax in any year of the window. Year 0 holds it to today's balance; a
  // later year takes it whole, since the balance then is unknown (deposits can grow it), so the frame stops short, never over a
  // line. A set Taxable withdrawal's gain is not in the frame, as no draw's gain is: scoring runs the full engine.
  const giftMet = requiredMet > 0 ? Math.min(requiredMet, leastNeedYear0(base)) : 0
  const setMore = (overlay.setWithdrawals?.pretaxByPerson ?? []).reduce((sum, figures, i) => {
    const met = giftMet > 0 ? (itemized?.iraGift?.requiredMet[i] ?? 0) * (giftMet / requiredMet) : 0
    const owed = (requiredByPerson[i] ?? 0) - met
    const held = overlay.pretaxByPerson?.[i] ?? 0
    const deposits = overlay.accumulation?.contributionsByPerson[i]
    const ever = held > 0 || [deposits?.pretax, deposits?.employerMatch].some((s) => s?.some((x) => x > 0) === true)
    return sum + forcedPretax(owed, figures[t]!, t === 0 ? held : ever ? Number.POSITIVE_INFINITY : 0) - owed
  }, 0)
  return {
    rmd: giftMet > 0 ? required - giftMet + setMore : required + setMore,
    conversion: 0, // the baseline skeleton; the enumerator adds each trial amount
    ongoingTaxable,
    ssBenefit: ssBenefitForYear(base, t),
    filing: overlay.filing,
    count65: people.filter((p) => simAge0(p.birthYear, calendarYear) >= 65).length,
    calendarYear,
    priceShift: priceShiftOfRun(base),
    ...(inherited !== undefined ? { inheritedDistribution: inherited[t]! } : {}),
    ...(committedGain !== undefined ? { committedGain } : {}),
    ...(y !== undefined && y.taxFree > 0 ? { committedTaxFree: y.taxFree } : {}),
    ...(y !== undefined ? { committedYieldOrdinary: y.ordinary } : {}),
    ...(loss !== undefined ? { committedLossOffset: loss.other } : {}),
    ...(itemized !== undefined ? { committedItems: itemized.items } : {}),
  }
}

/** Year 0's yield reads (the yearly yield build's KTD8): the entered taxable balance times the pool profile, through the
 *  year loop's own functions — the engine charges exactly this in year 0 (tax on, a profile, a balance above $0). The
 *  anchor holds it on every window frame as a skeleton. On a plan whose mix shifts a later
 *  frame misses that year's move of the rates too; the full engine still scores every candidate. `undefined` when year 0 carries no yield. */
function yieldSkeleton(base: SimulationParams): TaxableYieldReads | undefined {
  const overlay = base.overlay
  if (overlay === undefined || overlay.taxEnabled !== true || overlay.taxableYield === undefined) return undefined
  const y = taxableYieldForYear(overlay.buckets.taxable, overlay.taxableYield.pool)
  return y === undefined ? undefined : taxableYieldReads(y)
}

/** The ACA applicable-percentage table each coverage year reads for the run (the exact `taxOverlay.ts` selection,
 *  `acaTableForCoverageYear`), or `undefined` when healthcare is not priced — the same `acaTableFor !== undefined`
 *  gate the engine uses for BOTH the ACA-cliff and IRMAA rails. */
function activeAcaTableFor(base: SimulationParams) {
  const overlay = base.overlay
  if (overlay?.healthcareEnabled !== true) return undefined
  const enhanced = overlay.enhancedSubsidies === true
  return (coverageYear: number) => acaTableForCoverageYear(enhanced, coverageYear)
}

/** A run of conversion years: the sim year it opens, and how many years it converts. */
export interface ConversionWindow {
  readonly startYearOffset: number
  readonly years: number
}

/**
 * Derive the {@link ConversionAnchorContext} (the skeleton, the window's first year + every conversion-window
 * year's committed frame) from built params, or `null` when the run carries no tax overlay (a tax-blind spine
 * has no per-person buckets to sequence/convert). Every term is source-bound (see the module header).
 * `window` defaults to the retired route's, from year 0; a working household's windows open later.
 */
export function deriveConversionAnchor(base: SimulationParams, window: ConversionWindow = conversionWindowFor(base)): ConversionAnchorContext | null {
  const overlay = base.overlay
  if (overlay === undefined) return null

  const startYear = overlay.startCalendarYear
  const people = base.people
  const livingCount = people.length // both alive at year 0

  // Every conversion-window year's committed frame (both alive) — the first IS the skeleton every rail
  // reads; the ACA-cliff, bracket-edge and IRMAA rails each judge the ONE repeated amount in each year's
  // own frame (Social Security by claim age, that year's ongoing income, its 65+ count and calendar — so
  // its deduction stack: the OBBBA senior bonus ends after 2028). The register's Tier 1 year-0 anchors
  // entries — IRMAA (council wf_71f675da-8cf, b9-1), then the ACA cliff and the bracket edges (b9-5).
  const committed = committedIncomeForYear(base, window.startYearOffset)
  const windowYears: [CommittedYearIncome, ...CommittedYearIncome[]] = [committed]
  for (let k = window.startYearOffset + 1; k < window.startYearOffset + window.years; k++) {
    windowYears.push(committedIncomeForYear(base, k))
  }

  // The ACA-cliff rail — active in each window year that prices ACA under a cliff regime, the engine's
  // exact per-year predicate (taxOverlay bracket-fill site): healthcare on + a cliff exists in the year's table
  // (not the enhanced regime) + a positive enrolled premium THAT year + someone living with a policy in it. Each
  // priced year's cliff is its own coverage year's limit (gap 6's U12: the guidelines and the table are keyed by
  // coverage year), on the both-alive household's poverty line.
  const acaTableFor = activeAcaTableFor(base)
  const partYears = partYearsFor(people, overlay.medicareOnsetSimYear, overlay.medicareMidFirstYear)
  const acaPricedYears: number[] = []
  const acaCliffMagiByPricedYear: number[] = []
  if (acaTableFor !== undefined) {
    windowYears.forEach((f, i) => {
      const enrolled = overlay.enrolledPremium?.[window.startYearOffset + i]
      const year = { livingCount, count65: f.count65, medicareEnrolledIndices: people.map((_, p) => p) }
      if (discountRulesInYear(enrolled, overlay.slcsp?.[window.startYearOffset + i], overlay.preMedicareCover) && someoneOnMarketplace(year, partYears?.[window.startYearOffset + i])) {
        const cliff = cliffMagiFor(acaTableFor(f.calendarYear), fplForHousehold(livingCount, f.calendarYear, f.priceShift))
        if (cliff !== null) {
          acaPricedYears.push(f.calendarYear)
          acaCliffMagiByPricedYear.push(cliff)
        }
      }
    })
  }
  const acaCliffMagi = acaCliffMagiByPricedYear[0] ?? null

  // The IRMAA-step rail — over EVERY window MAGI year the engine actually bills: healthcare on, the bill (sim year
  // k + lookback) inside the horizon, and someone Medicare-enrolled THEN, by the engine's own predicate
  // (`taxOverlay.resolveYear`): from the run's Medicare onset where it carries one (a job's cover can run past 65), else
  // biological 65, the one the all-retired solve route runs on. The engine's bracket-fill IRMAA rail reads the same three
  // terms per year (taxOverlay's bracket-fill site). Each billed year carries its OWN committed frame — Social Security
  // by claim age, that year's ongoing income — so an anchor is judged against the income the household actually has that
  // year (the Tier 1 year-0 anchors entry; council wf_71f675da-8cf, b9-1).
  let irmaaContext: IrmaaAnchorContext | null = null
  if (acaTableFor !== undefined) {
    const lookback = irmaa.value.magiLookbackYears
    const billedYears: CommittedYearIncome[] = []
    for (let k = window.startYearOffset; k < window.startYearOffset + window.years; k++) {
      if (k + lookback >= base.maxHorizonYears) break // ascending: every later bill is past the horizon too
      const bill = k + lookback
      const enrolledAtBill = people.some((p, i) => {
        const onset = overlay.medicareOnsetSimYear?.[i]
        return onset !== undefined ? bill >= onset : startYear + bill - p.birthYear >= 65
      })
      if (enrolledAtBill) {
        billedYears.push(windowYears[k - window.startYearOffset]!)
      }
    }
    const [first, ...rest] = billedYears
    if (first !== undefined) irmaaContext = { schedule: irmaa.value, billedYears: [first, ...rest] }
  }

  return {
    committed,
    acaCliffMagi,
    window: { years: windowYears, acaPricedYears, acaCliffMagiByPricedYear },
    irmaa: irmaaContext,
    // Today's balance for a later window too: a little strict for someone still saving, and the engine clamps each year
    // to what the accounts hold.
    pretaxAvailableAtStart: overlay.buckets.pretax,
    rmdAtStart: committed.rmd,
  }
}

/**
 * The conversion WINDOW convention (U16 §S1 / F2 — a builder decision, recorded): convert from year 0
 * across the pre-RMD RUNWAY — the years until the FIRST person reaches their birth-year RMD start age,
 * the classic low-income Roth-conversion window before forced distributions lift ordinary income.
 * Bounded to `[1, maxHorizonYears]` (a household already at/past RMD age gets a 1-year window — still
 * a legal, headroom-filtered conversion). The window length never multiplies the roster size / solve
 * cost: each candidate repeats ONE anchored annual amount, and the window adds at most one point per
 * rail — per IRMAA tier, per bracket edge, for the ACA cliff (the window point, `candidates.ts`
 * `railAcrossWindow` — emitted only where a later year leaves less room than the first, in its own
 * committed frame), whatever the window's length. Those points still grow the roster: the IRMAA window
 * +20 candidates on `retired` (49 → 69) and +40 on the mid-window `health` seeds (33 → 73), measured
 * 2026-09-28; the ACA-cliff and bracket-edge windows (SOLVER_CODE_VERSION 9) `retired` 69 → 93, the
 * `health` seeds 73 → 97, measured 2026-10-03 — solve time is ~linear in it. Since the bracket tops fall a little every
 * year (2026-12-19), steady income gains a window point per edge too: `budget` 73 → 85, `healthss` 81 → 101, the largest 101.
 */
export function conversionWindowFor(base: SimulationParams): ConversionWindow {
  const startYear = base.overlay?.startCalendarYear ?? base.people[0]?.birthYear ?? 0
  const runways = base.people.map(
    (p) => rmdStartAgeForBirthYear(p.birthYear) - simAge0(p.birthYear, startYear),
  )
  const preRmd = runways.length > 0 ? Math.min(...runways) : 1
  const years = Math.max(1, Math.min(preRmd, base.maxHorizonYears))
  return { startYearOffset: 0, years }
}

/**
 * The conversion windows of a household with someone still working, whose plan stops its main jobs at sim year
 * `firstStop`: one from that stop, and one from the year both are 65 when that comes later (the household's own goal
 * can be low income until Medicare, so a plan that waits for it has to be in the search), or from the year after where a
 * birth month leaves that one marketplace months (`turning65.ts`). Both run to the first required
 * withdrawal or the horizon, as {@link conversionWindowFor}'s does.
 *
 * May be EMPTY, where that one clamps to a year: with required withdrawals begun by the stop there is no year left to
 * convert in first, and the caller says so rather than offer one. A conversion before the stop is never proposed.
 */
export function workingWindowsFor(base: SimulationParams, firstStop: number): readonly ConversionWindow[] {
  if (!Number.isInteger(firstStop) || firstStop < 0) {
    throw new Error(`[solveAnchor] workingWindowsFor: the first stop must be a whole number of years ≥ 0 (got ${firstStop})`)
  }
  const overlay = base.overlay
  if (overlay === undefined) throw new Error('[solveAnchor] workingWindowsFor: a tax-blind spine has no conversion years')
  const ageNow = (p: SimulationParams['people'][number]): number => simAge0(p.birthYear, overlay.startCalendarYear)
  const end = Math.min(base.maxHorizonYears, ...base.people.map((p) => rmdStartAgeForBirthYear(p.birthYear) - ageNow(p)))
  const bothAre65 = Math.max(firstStop, ...base.people.map((p) => 65 - ageNow(p)))
  // A known birth month can leave that year marketplace months, and then its discount still has an income limit: wait for the
  // first year with none.
  const stillPriced = partYearsFor(base.people, overlay.medicareOnsetSimYear, overlay.medicareMidFirstYear)?.[bothAre65] !== undefined && discountRulesInYear(overlay.enrolledPremium?.[bothAre65], overlay.slcsp?.[bothAre65], overlay.preMedicareCover)
  const onMedicare = stillPriced ? bothAre65 + 1 : bothAre65
  const starts = onMedicare === firstStop ? [firstStop] : [firstStop, onMedicare]
  return starts.filter((s) => s < end).map((s) => ({ startYearOffset: s, years: end - s }))
}

/**
 * Enumerate the full live candidate roster for a built household — the anchor (the window's first year's
 * committed-income skeleton + the rails, each judged in every window year's own committed frame) + the
 * pre-RMD window + the user's CURRENT strategy as the out-of-grid labeled baseline (so their standing
 * choice is always scored beside the grid). `null` when the run carries no tax overlay
 * (no split to sequence). The caller separately refuses a roster with no conversion candidate (no
 * pre-tax headroom) — the solver cannot validate ranking stability without one.
 *
 * `userConversion` IS THE HOUSEHOLD'S STANDING ROTH LEVER (`draft.rothConversion`), and it is BOTH
 * halves of "their current strategy" that this baseline exists to represent — the withdrawal order
 * AND the conversion. It is threaded rather than read off `base.overlay.conversions` because that
 * field is the EXPANDED per-year vector: recovering `{annualAmountReal, startYearOffset, years}` from
 * it would be a reconstruction that can only ever agree with the plan by inference, while the plan
 * itself is sitting one frame up the call stack. The identity is pinned instead — `applyCandidate` on
 * this arm reproduces `base.overlay.conversions` byte-for-byte (`solveAnchor.test.ts`).
 *
 * `firstStop`: the sim year the main jobs end, given exactly when someone is still working. SAID, never read off the
 * params: at stop year 0 a working household's params look retired. With it the windows are {@link workingWindowsFor}'s;
 * the caller refuses a household with none before it asks for a roster.
 */
export function enumerateSolveCandidates(
  base: SimulationParams,
  userConversion?: RothConversionPlan,
  firstStop?: number,
): CandidateSet | null {
  if (base.overlay === undefined) return null
  const [window, later] = firstStop === undefined ? [conversionWindowFor(base)] : workingWindowsFor(base, firstStop)
  if (window === undefined) {
    throw new Error(`[solveAnchor] enumerateSolveCandidates: no year to convert in from sim year ${firstStop} on — the caller refuses this household first (workingWindowsFor)`)
  }
  const anchor = deriveConversionAnchor(base, window)
  const laterAnchor = later === undefined ? null : deriveConversionAnchor(base, later)
  if (anchor === null) return null
  // PRESENT-IFF-THE-BASE-RUN-CARRIES-IT. `intakeMap`'s `buildOverlay` writes `overlay.conversions`
  // through THIS SAME expander at THIS SAME horizon (`maxHorizonYears` IS the `horizonYears` it
  // expanded against), and drops the key when the window lies entirely past the horizon. Re-running
  // the expander here reproduces that decision exactly, so the baseline arm carries the household's
  // conversion on precisely the runs where their own spine does — and `applyCandidate`'s past-horizon
  // throw (a caller bug by its own contract) is unreachable from this seam rather than merely unlikely.
  const carried =
    userConversion !== undefined && expandRothConversion(userConversion, base.maxHorizonYears) !== undefined
      ? userConversion
      : undefined
  return enumerateCandidates({
    anchor,
    window,
    // Two whole windows would nearly double the roster, and the solve's time with it.
    ...(later !== undefined && laterAnchor !== null
      ? { laterWindow: { anchor: laterAnchor, window: later }, amountsPerWindow: solverAmountsPerWindow.value }
      : {}),
    userBaseline: {
      policy: base.drawdownPolicy,
      ...(base.drawdownOrder !== undefined ? { drawdownOrder: base.drawdownOrder } : {}),
      ...(carried !== undefined ? { conversion: carried } : {}),
    },
  })
}
