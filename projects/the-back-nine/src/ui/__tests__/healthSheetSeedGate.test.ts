/**
 * The shipped Medicare seeds through the REAL pipeline — buildSpineParams → runEngine with the app's
 * own options → composeHealthSheet — the council's gate for the era-loud premium card (2026-09-13,
 * 8/10): the WIRE-read enrollment frame renders `retired` (66/65) and `healthss` (62/62) — everyone
 * enrolled from the first billed year — on the one-figure arm (the era's first year, dated and "start at",
 * + his trend clause + the singular extras carve-out, 2026-10-15/16), `healthnc` (61/59) era-loud with the step card's anchor
 * UNMOVED, `healthgap` (61/40).
 *
 * Every dollar below is the engine's own output through this file's pipeline (first measured
 * 2026-09-13) at the $100 grain the sheet speaks. A constants re-verify that moves Part B or the
 * Medicare-cost trend moves them — re-run THIS gate, read the engine's numbers off the failure, and
 * re-pin; never hand-edit a number into agreement (DND 012: the expectation is derived OUTSIDE the
 * composer, by the engine's run, never by the composer's formula). This file IS the instrument (last run 2026-12-23).
 *
 * Lives beside the unit arms (not inside them) so the fast file stays fast: every arm is a 2,000-path run.
 */
import { describe, it, expect } from 'vitest'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildSpineParams, buildTableBase, pricedStateForRun } from '@intake/intakeMap'
import { runEngine } from '@engine/engineProtocol'
import { simulate } from '@engine/simulate'
import { acaAnchor, composeHealthSheet, conversionCounterRequest, marketplaceLineFillFor, medicareAnchor, medicareEraYear, otherCoverFor, quotableYears } from '@ui/healthSheetChrome'
import { tableRequestsOn } from '@ui/workbench/tableRun'
import { copy, slots } from '@ui/copy'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { acaEnhancedSubsidyStatus, irmaa, medicareCostTrend, medicareExtrasTypicalMonthly, partB2026 } from '@engine/constants/health'
import type { HealthReadout, SimulationParams } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

/** A clock inside the ACA re-verify window, RELATIVE to the live record (the status line is not
 *  under test here; the facts are). */
const FRESH = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 1

const readoutOf = (name: 'retired' | 'health' | 'healthnc' | 'healthgap' | 'healthss'): HealthReadout => readoutOfDraft(DEV_SEEDS[name], name)
const readoutOfDraft = (d: ScenarioDraft, name: string): HealthReadout => {
  const params = buildSpineParams(d)
  if (params === null) throw new Error(`${name}: not a spine seed`)
  if (d.seed === undefined) throw new Error(`${name}: the dev seed carries no engine seed`)
  const wire = runEngine(params, d.seed, { bandFan: true, survivorConditioned: true, healthReadout: true })
  if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error(`${name}: no health readout on the wire`)
  return wire.healthReadout
}
const factOf = (view: ReturnType<typeof composeHealthSheet>, id: string) => view.facts.find((f) => f.id === id)

/** THE CROSSING PRICE (the register's Tier 0 *The Medicare step card prices crossing the next surcharge
 *  step at 2026 prices…*): both seeds sit under tier 1, so the card's per-person delta is the WHOLE tier-1
 *  surcharge the engine bills in the bill year (the anchor row's MAGI year + the look-back) — derived here
 *  from the READ Trustees rows by `Math.pow`, outside the engine (DND 012): Part B = the pinned 2026 tier-1
 *  surcharge × V.E2(bill) ÷ the 2026 standard premium (the cost-share identity), Part D = V.E4(bill)[tier 1];
 *  both deflated to 2026 dollars by the near-term CPI. Returns the card's two strings at its $100 grain. */
const tier1CrossingAt = (billYear: number): { each: string; both: string } => {
  const t = medicareCostTrend.value
  const deflator = Math.pow(1 + t.cpiNearTermAvg, billYear - t.anchorYear)
  const partB = (irmaa.value.tiers[0]!.partBSurchargeMonthly * t.premiums.find((r) => r.calendarYear === billYear)!.nominalMonthly) /
    partB2026.value.standardPremiumMonthly
  const partD = t.partDIrmaa.find((r) => r.calendarYear === billYear)!.addOnsMonthly[0]!
  const perPersonYear = ((partB + partD) / deflator) * 12
  const fmt = (v: number) => (Math.round(v / 100) * 100).toLocaleString('en-US')
  return { each: fmt(perPersonYear), both: fmt(perPersonYear * 2) }
}

describe('`healthcobra` through the real engine: the conversion tile reads the run’s own benchmark', () => {
  it('a benchmark the run holds at $0 leaves the tax alone on the tile; the run’s own adds the discount the dollar burns', () => {
    const d = DEV_SEEDS.healthcobra
    const readout = readoutOfDraft(d, 'healthcobra')
    const own = otherCoverFor(d)!
    // The run's list, never the quote for one of the two on everyone's ages: $0 in the COBRA years, then Alex's part, held at
    // the marketplace premium while Sam's plan is charged beside it.
    const overlay = buildSpineParams(d)!.overlay!
    expect(own.slcsp).toEqual(overlay.slcsp)
    expect(own.slcsp.slice(0, 2)).toEqual([0, 0])
    expect(own.slcsp[2]!).toBeGreaterThan(0)
    const centsOf = (slcsp: readonly number[]) => {
      const fact = factOf(composeHealthSheet(readout, d, FRESH, pricedStateForRun(d), 0, { kind: 'none' }, undefined, { slcsp }), 'conversion')!
      return Number(/(\d+)¢/.exec(fact.figure!)![1])
    }
    expect(centsOf(own.slcsp)).toBeGreaterThan(centsOf(own.slcsp.map(() => 0)))
    expect(otherCoverFor(DEV_SEEDS.health), 'a plan whose cover is all marketplace cover keeps the quote').toBeUndefined()
  })
})

describe('the Medicare premium card on the shipped seeds, through the real engine', () => {
  it('`retired` (66/65): everyone enrolled from the first billed year → the era IS the anchor → the one-figure card framed as the era’s first year, "start at" and dated (here "Around 2026" — both enrolled today, distance 0; since 2026-10-15, b9-toronto3) + the base-rate line + the singular extras carve-out (2,640 → 2,600) (base 4,870 → 4,900; MAGI 90,129 → 90,100; the 2026-MAGI line 230,000 [2 × round1000(85,000 × 1.3224 × 1.0241) — the 2028 bill’s, ONE August past August 2026’s CPI-U, in 2026 dollars]; headroom 139,871 → 139,900; the two-of-you step, priced at the 2028 BILL’s scales: 101.21/mo per person → 1,214 → 1,200 each, 2,429 → 2,400 for two — the 2026 anchor’s 95.7 read 1,100 / 2,300)', () => {
    const readout = readoutOf('retired')
    expect(medicareEraYear(readout, 2)).toBe(medicareAnchor(readout))
    const view = composeHealthSheet(readout, DEV_SEEDS.retired, FRESH, pricedStateForRun(DEV_SEEDS.retired))
    // The extras, derived from the seed's OWN fork entries (DND 012 — never the composer's read): Alex's
    // entered $220/mo + Sam's affirmed none → 220 × 12 = 2,640 a year → '2,600'. One law for every arm
    // (2026-10-15): this card never renders (`retired` has no pre-65 member, so no Healthcare door), but
    // its composition speaks the carve-out AND the first-year frame like every other two-person card. The
    // date, derived outside the composer: both 65+ in the start year, so the first bill is row 1 → 2026,
    // distance 0 → "Around 2026".
    expect(DEV_SEEDS.retired.medicareExtrasByPerson).toEqual([{ kind: 'entered', monthly: 220 }, { kind: 'none' }])
    expect(medicareAnchor(readout)?.medicareExtrasP50).toBeCloseTo(220 * 12, 6)
    expect(medicareAnchor(readout)?.yearsFromNow).toBe(1)
    expect(factOf(view, 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicareBoth,
      figure: slots.healthFigPerYear('4,900'),
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepEraStart('4,900', 0, 2026),
        copy.irmaaStepOnRampBase,
        copy.irmaaStepTrendNoteOne,
        slots.irmaaStepExtrasAddOne('2,600'),
      ],
    })
    expect(factOf(view, 'step')).toEqual({
      id: 'step',
      eyebrow: copy.healthFactStep,
      figure: slots.healthFigStepAdd('2,400'),
      lines: [slots.irmaaStepNext(2026, '230,000', '90,100', '139,900', '1,200', '2,400', true)],
    })
    expect(tier1CrossingAt(2028), 'the literals above ARE the Trustees-row derivation for the 2028 bill').toEqual({ each: '1,200', both: '2,400' })
  })

  it('`healthnc` (61/59): the anchor is year 5 with ONE enrolled (2,787), the era is year 7 with two (6,037) → the loud figure 6,000, the on-ramp 2,800 over two years, neither surcharged, the extras spoken per quoted year, grown to it (2032: 6,933 → 6,900 once both are on it; 2030: 3,384 → 3,400 while one is) — and the step card prints 2028, the income the 2030 bill (the anchor’s) looks back to (council wf_5bb94d33-81d, 2026-12-07): a marketplace year, so 2028’s own limit for two leads (84,523 → 84,500) at about 6 of 10 past, the room (230,700 − 91,600) withheld; the line its MAGI year (2028) meets: 2 × round1000(85,000 × 1.3224 × 1.0241³) ÷ 1.0241² = 230,744 → 230,700; the crossing priced at the 2030 BILL’s scales (past the IRA §11201 Part D reset): 139.96/mo per person → 1,680 → 1,700 each, 3,359 → 3,400 for two, one enrolled at that bill (until 2026-12-07 the anchor’s own frame)', () => {
    const readout = readoutOf('healthnc')
    const anchor = medicareAnchor(readout)
    const era = medicareEraYear(readout, 2)
    expect(anchor?.yearsFromNow).toBe(5)
    expect(anchor?.medicareEnrolledP50).toBe(1)
    expect(era?.yearsFromNow).toBe(7)
    expect(era?.medicareEnrolledP50).toBe(2)
    const view = composeHealthSheet(readout, DEV_SEEDS.healthnc, FRESH, pricedStateForRun(DEV_SEEDS.healthnc))
    expect(factOf(view, 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicareBoth,
      figure: slots.healthFigPerYear('6,000'),
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepEraStart('6,000', 6, 2032),
        slots.irmaaStepOnRampSpan(2, '2,800', 4, 2030),
        copy.irmaaStepEraTrendNote,
        copy.irmaaStepBothBase,
        slots.irmaaStepExtrasAddBoth('6,900', '3,400'),
      ],
    })
    expect(factOf(view, 'step')).toEqual({
      id: 'step',
      eyebrow: copy.healthFactStep,
      figure: slots.healthFigStepAddEach('1,700'),
      // The PRINTED year is 2028 (council wf_5bb94d33-81d, 2026-12-07; the register's Tier 0 *The step card's headroom is
      // measured on the anchor year's OWN income…*): the income the 2030 bill, the anchor's, looks back to. A marketplace
      // year, so the limit comes first (council wf_cab79ec0-d53), 2028's own for two (84,523 → 84,500), with 2028's own odds
      // (the engine's 0.60 past → about 6 of 10; `health` and `healthgap` read 0.55 and 0.56 → 6); the room under the
      // surcharge line (230,700 − 91,600 = 139,100) is withheld.
      // The line is 2028's (230,744 → 230,700), priced at the 2030 bill, whose row has one enrolled (the each-of-you arm).
      // Until 2026-12-07 the card printed 2030's own frame: 2030's limit, 2032's line and price.
      lines: [slots.irmaaStepNextLimitFirst(2028, '84,500', 6, false, '230,700', '1,700', '3,400', false, 2030)],
    })
    expect(tier1CrossingAt(2030), 'the literals above ARE the Trustees-row derivation for the 2030 bill').toEqual({ each: '1,700', both: '3,400' })
  })

  it('`healthgap` with the younger one 43 (61/43 — the wide-gap witness, council wf_9921d7e3-55b): the enrolled median is NON-MONOTONIC (one at 22, two at 23, one at 24 — the elder gone on the median path), the era arm fires on that one-year window by the bare first-crossing rule the council KEPT, the hero is framed by its eyebrow, the on-ramp span reads 18 years', () => {
    // $100,000 more than the seed: since medical costs outgrow prices (2026-12-19) the seed's middle future runs short before that
    // one year, and it reads one enrolled throughout. From $50,000 more the year is back.
    // Since deaths before 65 (2026-12-29) most futures have lost the elder by the time someone of 40, 41 or 42 is on Medicare; at 43 the year is back.
    const gap: ScenarioDraft = { ...DEV_SEEDS.healthgap, people: [DEV_SEEDS.healthgap.people[0], { ...DEV_SEEDS.healthgap.people[1]!, currentAge: 43, birthYear: 1983 }], enteredAccounts: DEV_SEEDS.healthgap.enteredAccounts!.map((a) => (a.kind === 'brokerage' ? { ...a, valueToday: a.valueToday! + 100_000 } : a)) }
    const readout = readoutOfDraft(gap, 'healthgap with $100,000 more')
    const at = (yearsFromNow: number) => readout.byYear.find((y) => y.yearsFromNow === yearsFromNow)!
    expect(medicareAnchor(readout)?.yearsFromNow).toBe(5)
    expect(at(5).medicareEnrolledP50).toBe(1)
    // The blip, pinned: the both-enrolled median window is exactly year 23.
    expect(at(22).medicareEnrolledP50).toBe(1)
    expect(at(23).medicareEnrolledP50).toBe(2)
    expect(at(24).medicareEnrolledP50).toBe(1)
    const era = medicareEraYear(readout, 2)
    expect(era?.yearsFromNow).toBe(23)
    const view = composeHealthSheet(readout, gap, FRESH, pricedStateForRun(gap))
    const fact = factOf(view, 'medicare')!
    expect(fact.eyebrow).toBe(copy.healthFactMedicareBoth)
    expect(fact.figure).toBe(slots.healthFigPerYear('8,300'))
    expect(fact.lines[1]).toBe(slots.irmaaStepEraStart('8,300', 22, 2048))
    expect(fact.lines[2]).toBe(slots.irmaaStepOnRampSpan(18, '2,800', 4, 2030))
    expect(fact.lines[3], 'the ONE basis clause — why this pair is 3× while the extras pair is 2× (Briggsy 2026-09-24)').toBe(copy.irmaaStepEraTrendNote)
    expect(fact.lines[4]).toBe(copy.irmaaStepBothBase)
    // By hand: 2051 for two is $10,140 (cost sharing at 1.7 % to 2035, 2.3 % to 2050, then 1.4 %), so 2048 is that ÷ 1.014 ÷ 1.023²,
    // about $9,560; 2030 for one $3,384.
    expect(fact.lines[5]).toBe(slots.irmaaStepExtrasAddBoth('9,600', '3,400'))
  }, 120_000)

  it('`healthss` (62/62 — a pre-65 couple who reach 65 the SAME year, the one door-bearing seed on the one-figure arm): both enrolled from the first billed year → the era IS the anchor → the one-figure hero framed as the era’s FIRST year — DATED and "start at" (the register’s Tier 0 *The one-figure Medicare card quotes the cheapest Medicare year as every year…*: "In your plan’s Medicare years … about ~$5,300" while the run’s two-of-you years rise to ~$8,200 in today’s dollars by 2047) — and the drug-and-supplement carve-out SPOKEN under it (the register’s Tier 0 *The Medicare premium card on a couple who reach 65 the same year drops the drug-and-supplement line…*)', () => {
    const readout = readoutOf('healthss')
    const anchor = medicareAnchor(readout)
    expect(anchor?.medicareEnrolledP50, 'both enrolled in the first billed year — read off the wire, never re-derived from ages').toBe(2)
    expect(medicareEraYear(readout, 2)).toBe(anchor)
    // The DATE, derived OUTSIDE the composer (DND 012): both are 62 in the seed's start year, so both turn 65
    // three calendar years in — 2026 + 3 = 2029, "about three years from now". On the wire that bill is row 4
    // (row k = the END of sim-year k − 1, the C4 clock), and the anchor must land there.
    const [a, b] = DEV_SEEDS.healthss.people.map((p) => p.currentAge)
    expect([a, b, DEV_SEEDS.healthss.startCalendarYear]).toEqual([62, 62, 2026])
    expect(anchor?.yearsFromNow, 'the first billed year is the 65th birthday year — row 4').toBe(65 - 62 + 1)
    // The extras, derived OUTSIDE the composer (DND 012): `healthss` leaves the extras field ABSENT, which the
    // intake funds at the typical figure per enrolled person (`medicareExtrasTypicalMonthly` — CMS's 2026 Part D
    // base beneficiary premium + the Medigap Plan G anchor), grown to 2029 by hand: the Trustees' printed $46.44 drug-plan premium
    // less three years of 2.41 % prices, and Medicare's cost sharing at 1.7 % a year over prices. × 12 × the two enrolled.
    expect(DEV_SEEDS.healthss.medicareExtrasByPerson).toBeUndefined()
    expect(medicareExtrasTypicalMonthly(), 'the figure the growth starts from').toBeCloseTo(38.99 + 205, 9)
    const typicalYearForTwo = (46.44 / 1.0241 ** 3 + 205 * 1.017 ** 3) * 12 * 2
    expect(anchor?.medicareExtrasP50).toBeCloseTo(typicalYearForTwo, 6)
    const extrasF = (Math.round(typicalYearForTwo / 100) * 100).toLocaleString('en-US')
    expect(extrasF, 'the literal the page prints').toBe('6,200')
    const view = composeHealthSheet(readout, DEV_SEEDS.healthss, FRESH, pricedStateForRun(DEV_SEEDS.healthss))
    expect(factOf(view, 'medicare')).toEqual({
      id: 'medicare',
      // The frame word agrees with the sentence beneath ("while you're both on …") — never a third frame.
      eyebrow: copy.healthFactMedicareBoth,
      figure: slots.healthFigPerYear('5,300'), // ⚑ never the extras folded in (the 2026-09-14 "eyebrow" ruling); the figure stays the anchor year's
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepEraStart('5,300', 3, 2029),
        copy.irmaaStepOnRampBase,
        copy.irmaaStepTrendNoteOne, // his clause (2026-10-16): the basis AND the direction — "start at" alone read as WHEN
        slots.irmaaStepExtrasAddOne(extrasF),
      ],
    })
    // The sentences the walk reads, as literals — the slots above are the composer's own producers, so a
    // reworded slot would pass a slot-built expectation; these cannot.
    const lines = factOf(view, 'medicare')!.lines
    expect(lines[1]).toBe(
      'About three years from now, around 2029, you’re both on Medicare. For the two of you, Part B premiums and any surcharge start at about $5,300 a year.',
    )
    expect(lines[2]).toBe('That would be the base rate, with no surcharge in the middle future.')
    expect(lines[3]).toBe('Even in today’s dollars, each person’s Part B premium is likely to keep rising.')
    expect(lines[4]).toBe(
      'That figure doesn’t count premiums beyond Part B: a drug plan, Medigap or Medicare Advantage. The lines below add those, starting at about $6,200 a year.',
    )
    // THE DEFECT, pinned on the engine's own run: the anchor year is the two-of-you era's CHEAPEST quotable
    // year — every later two-of-you year on the median path bills at least as much (the sourced real Part B
    // escalator), so an undated "in your plan's Medicare years … about" frame is the rosier read. A
    // re-sourced trend that ever made a later both-enrolled year CHEAPER reds this, and the "start at" frame
    // would then need a council, not a re-pin.
    const anchorTotal = anchor!.medicareBaseP50 + anchor!.irmaaSurchargeP50
    const laterBoth = quotableYears(readout).filter(
      (y) => y.yearsFromNow > anchor!.yearsFromNow && y.medicareEnrolledP50 >= 2,
    )
    expect(laterBoth.length, 'the era spans many quotable years').toBeGreaterThan(10)
    expect(Math.min(...laterBoth.map((y) => y.medicareBaseP50 + y.irmaaSurchargeP50))).toBeGreaterThanOrEqual(anchorTotal)
    // The pre-fix sentence never renders on this seed.
    expect(lines).not.toContain(slots.irmaaStepNowBase('5,300'))
  }, 120_000)
})

/** THE CONVERSION TILE ON THE PRICED SEEDS (the register's Tier 0 "The health sheet's "about 22¢ all
 *  told" leaves out the North Carolina tax the run itself charges") — the real pipeline end to end:
 *  `pricedStateForRun` (the run's own decision, the sheet's `statePricedNote`) → composeHealthSheet.
 *  `healthnc` and `healthgap` are the only shipped seeds that render this tile AND price a state: `nc`
 *  / `pa` / `fl` spread the all-65+ `retired` couple (no pre-65 member → no Healthcare door, no ACA
 *  anchor) and `datenc` rides the date route (no readout on the wire).
 *
 *  RE-DERIVED 2026-12-02 (the yearly yield build's U4, ledger v15; the plan's System-Wide Impact rule: by hand from the
 *  law, never re-pinned to the engine's cents). The brokerage account's yearly yield is now charged ($20,396 in year 0 at
 *  the household blend, the yield table's header, AE6's formula), so both priced seeds anchor at yearsFromNow 1 —
 *  calendar 2026, ages 61/59 (healthgap 61/40) — on the SAME engine median AGI, 92,260.98 (from 66,031.95: a rise of
 *  26,229, above the 20,396 the yield alone adds — the yield's tax and the full premium past the cliff are drawn too),
 *  and `health` (their state-absent twin) at 90,875.08 (from 65,124.64, +25,750). Their ACA-MAGI is the same figure (no
 *  Social Security before 67), past the $84,600 cliff (400 % × 21,150). Hand-derived (DND 012), never read off the
 *  composer: federal — 92,261 − 32,200 = 60,061 taxable (no 65+ member; the tile reads the whole AGI as ordinary, its
 *  standing convention), inside the MFJ 12 % band (24,800–100,800); `health` 90,875 − 32,200 = 58,675, the same band.
 *  Drag — PAST the cliff the credit is already gone, so a converted dollar loses none of it: 0¢. NC — the 2026 step of
 *  S.L. 2026-41 § 44.1(a), 3.99 %, on a base far above the $25,500 MFJ standard deduction (price index 1 in 2026) →
 *  3.99¢. All told: 12 + 0 + 3.99 = 15.99 → 16¢ (26¢ while the yield was left out: 12 + 9.96 + 3.99); the twin 12 + 0 =
 *  12¢ (22¢ before). */
describe('the mixed years on the shipped seeds, through the real engine (council wf_cab79ec0-d53, 2026-12-07, 8/10)', () => {
  /** Each figure is the engine's own, read off this file's pipeline (2,000 paths; re-measured 2026-12-24, cash earning its own return, ledger v33). The marketplace limit
   *  for two in 2030 and later is the 2026 guidelines held flat, deflated: 4 × 21,640 ÷ 1.0241 = 84,523 → 84,500. */
  const sheetOf = (name: 'health' | 'healthnc' | 'healthgap' | 'healthss' | 'retired', r: HealthReadout = readoutOf(name)) =>
    composeHealthSheet(r, DEV_SEEDS[name], FRESH, pricedStateForRun(DEV_SEEDS[name]))

  it('`healthnc` and `health` (61/59): 2030 and 2031 are mixed, the least room is 2031’s own (its marketplace income against its own limit, never 2030’s or the Medicare income), the odds about 1 of 10, the gap guard last; the step card leads with 2030’s limit', () => {
    const nc = sheetOf('healthnc')
    // healthnc 2031: its marketplace income reads 66,957 (66,828 while cash grew as bonds), against 2031's own limit;
    // overCliffFraction 0.12 → 1 of 10. It rose though cash earns less: the 7% of its savings in cash no longer swings, which alone
    // lifts the middle future's income to 67,025, and the lower return takes 68 of that back.
    expect(factOf(nc, 'mixed')).toEqual({
      id: 'mixed',
      eyebrow: copy.healthFactMixed,
      figure: slots.healthFigRoomIn('17,500', 2031),
      lines: [slots.acaCostMixedRoom('in 2030 and 2031', true, 2031, '67,000', '84,500', '17,500'), slots.acaCostMixedOdds(2031, 1), copy.calibrationGapGuard],
    })
    const h = sheetOf('health')
    // health 2031: 66,356 (66,197 before, the same two parts: +225, then -66); overCliffFraction 0.105 → 1 of 10.
    expect(factOf(h, 'mixed')).toEqual({
      id: 'mixed',
      eyebrow: copy.healthFactMixed,
      figure: slots.healthFigRoomIn('18,100', 2031),
      lines: [slots.acaCostMixedRoom('in 2030 and 2031', true, 2031, '66,400', '84,500', '18,100'), slots.acaCostMixedOdds(2031, 1), copy.calibrationGapGuard],
    })
    // The step card prints 2028 (the 2030 bill's look-back year), a marketplace year 0.55 past (council wf_5bb94d33-81d).
    expect(factOf(h, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2028, '84,500', 6, false, '230,700', '1,700', '3,400', false, 2030))
  }, 120_000)

  it('`healthgap` (61/40): 21 mixed years, 2030 to 2050, five of them (2046 to 2050) with most futures already past the limit, so no room and no hero; the step card leads with 2028’s limit, the year the 2030 bill looks back to', () => {
    const r = readoutOf('healthgap')
    const view = sheetOf('healthgap', r)
    // 2045 left it with deaths before 65: fewer futures still hold the one of 40 on marketplace cover.
    // 2044 left the list with cash earning its own return: 49.8 of 100 futures past the limit, 50.8 before.
    expect(r.byYear.filter((y) => y.medicareBaseP50 > 0 && y.acaPricedFraction >= 0.5 && y.cohortFraction >= 0.5 && y.overCliffFraction >= 0.5).map((y) => 2026 + y.yearsFromNow - 1)).toEqual([2046, 2047, 2048, 2049, 2050])
    expect(factOf(view, 'mixed')).toEqual({
      id: 'mixed',
      eyebrow: copy.healthFactMixed,
      lines: [slots.acaCostMixedPast('from 2030 to 2050', true, '84,500', '84,500', 5, 21)],
    })
    expect(factOf(view, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2028, '84,500', 6, false, '230,700', '1,700', '3,400', false, 2030))
  }, 120_000)

  it('`healthss` and `retired` have no mixed year; `retired` keeps its step room, `healthss` changed on purpose with the look-back sibling (its 2029 bill looks back to 2027, a marketplace year: the limit leads); under the enhanced regime `healthnc` has no limit, no mixed card, and its room back, in 2028', () => {
    expect(factOf(sheetOf('healthss'), 'mixed')).toBeUndefined()
    // Spending $250 a year more than `healthss`, whose own 2027 sat $38 under its limit in the middle future on 2026-12-19 (since the
    // 2027 tax tables it sits past it, in 52 % of futures).
    const ssDraft: ScenarioDraft = { ...DEV_SEEDS.healthss, annualSpendingReal: 38_250 }
    const ssWire = runEngine(buildSpineParams(ssDraft)!, ssDraft.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (ssWire.kind !== 'resolved' || ssWire.healthReadout === undefined) throw new Error('healthss: no health readout on the wire')
    const ss = composeHealthSheet(ssWire.healthReadout, ssDraft, FRESH, pricedStateForRun(ssDraft))
    expect(factOf(ss, 'mixed')).toBeUndefined()
    // The printed year is 2027 (council wf_5bb94d33-81d): the income the 2029 bill, the first, looks back to, a marketplace
    // year 0.53 past (about 5 of 10), so the limit leads (2027's own for two, 84,500). The line is 2027's (230,446 →
    // 230,400), priced at the 2029 bill, BEFORE the 2030 Part D reset (V.E2 238.5 / V.E4 17.3 over 1.0241³: 104.97/mo, so
    // 1,260 → 1,300 each, 2,519 → 2,500 for two): the step did not get cheaper, its bill moved before the jump. Both enrolled
    // at that bill: the two-of-you arm. Until 2026-12-07 it printed 2029's own room (153,300) at the 2031 bill's 3,300.
    expect(factOf(ss, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2027, '84,500', 5, false, '230,400', '1,300', '2,500', true, 2029))
    expect(tier1CrossingAt(2029), 'the 2029 bill’s Trustees-row derivation').toEqual({ each: '1,300', both: '2,500' })
    expect(factOf(sheetOf('retired'), 'step')!.lines[0]).toBe(slots.irmaaStepNext(2026, '230,000', '90,100', '139,900', '1,200', '2,400', true))
    expect(factOf(sheetOf('retired'), 'mixed')).toBeUndefined()
    const enhanced: ScenarioDraft = { ...DEV_SEEDS.healthnc, enhancedSubsidies: true as const }
    const wire = runEngine(buildSpineParams(enhanced)!, enhanced.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('healthnc (enhanced): no health readout on the wire')
    const e = composeHealthSheet(wire.healthReadout, enhanced, FRESH, pricedStateForRun(enhanced))
    expect(factOf(e, 'mixed')).toBeUndefined()
    // 2028 under the enhanced regime: its income (86,178) sits ~$144,500 under 2028's line (230,700), but 2028 is a marketplace
    // year in every future, and the step-card Caddie card (b9-cloud-28, ⚑ HOLDS) found that room read as room to convert while
    // converting it loses the year's whole discount and overshoots the line: the room is withheld and the marketplace leads.
    expect(e.facts.find((f) => f.id === 'step') !== undefined, '[test setup] the enhanced card still draws').toBe(true)
    expect(factOf(e, 'step')!.lines[0]).toBe(slots.irmaaStepNextDiscountShrinks(2028, '230,700', '1,700', '3,400', false, 2030))
    expect(factOf(e, 'step')!.lines[0], 'no room over a marketplace year').not.toContain('under it')
  }, 180_000)
})

/** THE STEP CARD'S INCOME IS THE BILL'S (council wf_5bb94d33-81d, 2026-12-07): the card prints a year's readout income
 *  (`irmaaMagiP50`) as the income a later Medicare bill is judged on. The readout records `irmaaMagi(components)`
 *  (`taxOverlay`'s `healthOut.irmaaMagi`); the bill reads the history write, `recordedIrmaaIncome(override, components,
 *  irmaaOnly)`. The two other feeds are working-year only (the wage override, the clamped working-year income), so on the
 *  spine they must add nothing: pinned path by path (one path a run, so the readout's median IS that path's figure), every
 *  year a bill can look back to, on the Medicare seeds. A working year reaching the spine reds this before the card
 *  prints an income lower than the bill's (the rosy side). */
describe('the readout’s Medicare income is the figure the bill reads, on the spine', () => {
  it.each(['retired', 'health', 'healthnc', 'healthgap', 'healthss', 'healthline', 'homesale'] as const)('`%s`: every year, one path a run, three runs', (name) => {
    const d = DEV_SEEDS[name]
    const params = buildSpineParams(d)
    if (params === null || d.seed === undefined) throw new Error(`${name}: not a spine seed`)
    for (const seed of [d.seed, d.seed + 1, d.seed + 2]) {
      const recorded: number[][] = []
      const out = simulate({ ...params, paths: 1 }, seed, {
        healthReadout: true,
        _workingYearProbe: { irmaaMagiRecorded: (t, m) => (recorded[t] ??= []).push(m) },
      })
      const readout = 'distribution' in out ? out.distribution.healthReadout : undefined
      if (readout === undefined) throw new Error(`${name}: no health readout`)
      // One track, one write a year: a budget run's floor pass would write twice and the comparison would not be one path's.
      expect(recorded.every((r) => r.length === 1), `${name}: one history write a year`).toBe(true)
      const years = readout.byYear.slice(0, 12).filter((y) => y.cohortFraction > 0)
      expect(years.length, `${name}: years to compare`).toBeGreaterThan(5)
      for (const y of years) expect(y.irmaaMagiP50, `${name} seed ${seed}, row ${y.yearsFromNow}`).toBe(recorded[y.yearsFromNow - 1]![0])
    }
  }, 120_000)
})

describe('the conversion tile on the priced seeds, through the real engine', () => {
  // The marginal reading the block replaced, kept as the derivation's witness: the next dollar past the line costs the tax
  // alone, 16¢ priced in NC and 12¢ on the twin. It never renders on these seeds any more (M1, below).
  it('the derivation’s bands hold on the wire: past the cliff, the AGI in the 12 % band, the rise at least the yield, NC priced on two of the three', () => {
    for (const name of ['healthnc', 'healthgap'] as const) {
      expect(pricedStateForRun(DEV_SEEDS[name]), `${name}: the run prices NC`).toBe('NC')
      const anchor = acaAnchor(readoutOf(name))
      expect(anchor?.yearsFromNow, `${name}: the anchor is calendar 2026`).toBe(1)
      // The derivation's bands, asserted on the wire: the AGI inside the 12 % band (32,200 + 24,800 = 57,000 to
      // 32,200 + 100,800 = 133,000), the ACA-MAGI past the cliff, and the rise at least the hand-worked yield.
      expect(anchor!.irmaaMagiP50).toBeGreaterThan(57_000)
      expect(anchor!.irmaaMagiP50).toBeLessThan(133_000)
      expect(anchor!.acaMagiP50, `${name}: past the cliff`).toBeGreaterThan(84_600)
      expect(anchor!.irmaaMagiP50 - 66_031.95, `${name}: the rise holds the year-0 yield`).toBeGreaterThan(20_396)
    }
    expect(pricedStateForRun(DEV_SEEDS.health), 'the twin prices no state').toBeUndefined()
    const twinAnchor = acaAnchor(readoutOf('health'))!
    expect(twinAnchor.acaMagiP50, 'the twin is past the cliff too').toBeGreaterThan(84_600)
    expect(twinAnchor.irmaaMagiP50 - 65_124.64, 'the twin’s rise holds the year-0 yield').toBeGreaterThan(20_396)
  }, 120_000)
})

/** M1 — THE HOUSEHOLD'S OWN CONVERSIONS TAKE THEIR YEARS PAST THE LINE (the Tier 0 26¢ entry's 2026-12-03 bullets; the yearly
 *  yield build's U6 Caddie card, M1, M3, M17, and its re-walk, b9-7). The marginal reading above prices a dollar on top of
 *  the planned $20,000, which is what crossed the line. Every seed here converts $20,000 a year in 2026 to 2029, each year
 *  past the line with its conversion: the second run (`conversionCounterRequest`, the app's own request) takes out all four
 *  together, and every one of those years lands under the line without them (the re-walk's finding: the first build took
 *  out 2026's alone and priced ~$13,300 under "in those years" against ~$54,900 for the four). THE ORACLE IS ANOTHER ENGINE
 *  SURFACE (DND 012): the steady future's LEDGER rows (`taxPaid` and `premiums.acaNet`, the year-by-year table's own run),
 *  with and without the four conversions — never the composer's subtraction of the readout's medians. At the first year
 *  every future starts from the same balances, so the one path and the medians agree to the dollar; in the later years the
 *  futures part, and the medians' difference the page sums lands within 1 % of the ledger's over the four years (measured
 *  2026-12-03, b9-7: 0.0 % to 0.5 % with the $100 grain; 0.1 % to 0.5 % on the 2.41 % price path, 2026-12-19). The words' figures are
 *  pinned as measured through the app's calls: a drift that moves both surfaces together still reds. GAP 6'S U12 (ledger v16):
 *  each year meets ITS OWN line — 2026 the 2025 guidelines' $84,600, 2027 on the 2026 guidelines' 4 × $21,640 = $86,560
 *  nominal ÷ 2027's price level 1.0241 ≈ $84,523.00 (held flat in real dollars past 2027) — so more futures land past the line
 *  in 2027 to 2029 without the conversions too, and the discount the conversions cost falls (health $43,700 → $43,100 then).
 *  The first household spends $1,250 a year more than `health` (79,250): `health`'s own steady future stays $210 under 2029's
 *  limit with its conversion (2026-12-23, the 2027 tax tables), so only three of its four years are past the line there. */
describe('the conversions that take their years past the line, through the real engine (M1 and its re-walk)', () => {
  /** The walk's typed 1099 (`e2e/caddie-walk.spec.ts`, its saved form): $24,000 on an $860,000 December balance. */
  const FORM = { taxYear: 2025, ordinaryDividends: 22_000, qualifiedDividends: 6_500, capitalGainDistributions: 1_500, interest: 500, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 860_000 }
  const withForm = (d: ScenarioDraft): ScenarioDraft => ({ ...d, enteredAccounts: d.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: FORM } : a)) })
  /** The steady future's ledger rows, as the year-by-year table runs it, on `params`. */
  const ledger = (d: ScenarioDraft, params: SimulationParams) => {
    const base = buildTableBase(d, undefined, 'entered')
    if (base.kind !== 'run') throw new Error('the table is withheld')
    const steady = tableRequestsOn(d, { ...base, params }, d).views.steady
    if (steady.kind !== 'run') throw new Error('the steady view is refused')
    const wire = runEngine(steady.request.params, steady.request.seed, steady.request.options)
    if (wire.kind !== 'resolved' || wire.ledgerRows === undefined) throw new Error('no ledger rows')
    return wire.ledgerRows
  }
  const num = (s: string) => Number(s.replace(/,/g, ''))
  const HEALTH_79250: ScenarioDraft = { ...DEV_SEEDS.health, annualSpendingReal: 79_250 }

  // Each seed's words, as measured: the first year's income and distance past the line; the four years' cost, tax and
  // discount (each rounded once, the cost their sum); 2026's share.
  for (const [label, draftOf, m] of [
    // Re-measured 2026-12-23 on the 2027 tax tables (ledger v30): the tax moved by under $50 over the four years, inside the
    // $100 grain, so every figure of 2026-12-19 stood (the first household spends more, so its 2026 is its own). And
    // 2026-12-24 on the age on January 1 (ledger v31): a typed price keeps 2026's figures and moves the later years.
    // With cash's own return (2026-12-24, ledger v33) `healthnc`'s cost and discount round $100 higher: the discount is $20 more.
    ['health spending $79,250', () => HEALTH_79250, { magi: '91,500', past: '6,900', cost: '60,900', tax: '11,500', discount: '49,400', first: '13,200' }],
    ['healthnc', () => DEV_SEEDS.healthnc, { magi: '92,300', past: '7,700', cost: '64,800', tax: '15,400', discount: '49,400', first: '14,300' }],
    ['healthgap', () => DEV_SEEDS.healthgap, { magi: '92,300', past: '7,700', cost: '64,400', tax: '15,300', discount: '49,100', first: '14,300' }],
    ['health on a typed form', () => withForm(DEV_SEEDS.health), { magi: '95,500', past: '10,900', cost: '59,400', tax: '11,500', discount: '47,900', first: '12,800' }],
  ] as const) {
    it(`${label}: the four years' conversions priced together, the income named past the line, the coverage line its full price`, () => {
      const d = draftOf()
      const params = buildSpineParams(d)!
      const wire = runEngine(params, d.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
      if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('no readout')
      const readout = wire.healthReadout
      const req = conversionCounterRequest(d, readout, d.seed!)
      expect(req, `${label}: the second run is owed`).not.toBeNull()
      expect(req!.params.overlay!.conversions, 'all four conversions out').toEqual([0, 0, 0, 0])
      expect(params.overlay!.conversions, '[non-vacuity] the plan converts in 2026 to 2029, and in no other year').toEqual([20_000, 20_000, 20_000, 20_000])
      const counterWire = runEngine(req!.params, req!.seed, req!.options)
      if (counterWire.kind !== 'resolved' || counterWire.healthReadout === undefined) throw new Error('no counter readout')
      const anchor = acaAnchor(readout)!
      expect(anchor.yearsFromNow, 'the anchor is calendar 2026').toBe(1)
      expect(anchor.overCliffFraction, 'every future past the line in 2026 with its conversion').toBe(1)
      expect(acaAnchor(counterWire.healthReadout)!.overCliffFraction, 'none past without it').toBe(0)
      for (let t = 0; t < 4; t++) {
        const w = readout.byYear[t]!
        const wo = counterWire.healthReadout.byYear[t]!
        // Each year's own line (gap 6's U12): 2026's $84,600; from 2027, 4 × $21,640 ÷ 1.0241 ≈ $84,523.00.
        const line = t === 0 ? 84_600 : (4 * 21_640) / 1.0241
        expect(w.conversionP50, `${2026 + t}: the planned conversion, as the overlay made it`).toBe(20_000)
        expect(wo.conversionP50).toBe(0)
        expect(w.acaMagiP50, `${2026 + t}: past the line with it, in the middle future`).toBeGreaterThan(line)
        expect(wo.acaMagiP50, `${2026 + t}: under the line without them`).toBeLessThan(line)
      }

      // The oracle: the ledger, with and without the four conversions (the same cut the request made).
      const withRows = ledger(d, params)
      const withoutRows = ledger(d, req!.params)
      // The first year: the medians are the one path's figures.
      expect(anchor.taxPaidP50).toBeCloseTo(withRows[0]!.taxPaid, 6)
      expect(acaAnchor(counterWire.healthReadout)!.taxPaidP50).toBeCloseTo(withoutRows[0]!.taxPaid, 6)
      expect(anchor.acaNetPremiumP50).toBeCloseTo(withRows[0]!.premiums.acaNet, 6)
      expect(acaAnchor(counterWire.healthReadout)!.acaNetPremiumP50).toBeCloseTo(withoutRows[0]!.premiums.acaNet, 6)
      expect(withRows[0]!.premiums.acaNet, 'the full price, 12 × $1,600').toBeCloseTo(19_200, 6)
      const firstLedger = withRows[0]!.taxPaid - withoutRows[0]!.taxPaid + withRows[0]!.premiums.acaNet - withoutRows[0]!.premiums.acaNet
      expect(Math.abs(num(m.first) - firstLedger), '2026’s share against the ledger, within the $100 grain').toBeLessThanOrEqual(100)
      // The four years: the page's sum against the ledger's, within 1 %.
      let ledgerCost = 0
      for (let t = 0; t < 4; t++) {
        expect(withRows[t]!.conversion).toBe(20_000)
        expect(withoutRows[t]!.conversion).toBe(0)
        ledgerCost += withRows[t]!.taxPaid - withoutRows[t]!.taxPaid + withRows[t]!.premiums.acaNet - withoutRows[t]!.premiums.acaNet
      }
      expect(Math.abs(num(m.cost) - ledgerCost) / ledgerCost, `${label}: the four years against the ledger`).toBeLessThan(0.01)

      const view = composeHealthSheet(readout, d, FRESH, pricedStateForRun(d), 0, { kind: 'ready', readout: counterWire.healthReadout })
      expect(factOf(view, 'conversion')).toEqual({
        id: 'conversion',
        eyebrow: copy.healthFactConversion,
        figure: slots.healthFigBlock(m.cost, '80,000'),
        lines: [slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', m.cost, m.tax, m.discount, 2026, m.first), slots.healthConversionCrossOdds(true)],
      })
      // M3: the household's own income, and how far past the line it sits (more than 9 of 10 futures, its odds).
      expect(factOf(view, 'discount')?.figure).toBe(slots.healthFigPast(m.past))
      // 2026 named on both figures, and the later marketplace years' own limit after the odds (the Tier 1 *Health Care quotes
      // one year's line…*, b9-cloud-23): from 2027, 4 × $21,640 ÷ 1.0241 ≈ $84,523 (the loop's `line` above) → '84,500'.
      expect(factOf(view, 'discount')?.lines).toEqual([
        slots.shadowRateOverLine(2026, m.magi, '84,600', m.past),
        slots.acaCostCliff(10),
        slots.shadowRateLaterLimit((Math.round((4 * 21_640) / 1.0241 / 100) * 100).toLocaleString('en-US')),
      ])
      // M17: the coverage line names the full price, never "after the income-based discount".
      expect(factOf(view, 'coverage')?.lines).toEqual([slots.acaCostNetFull('19,200', 2026)])
    }, 180_000)
  }

  it('the measured figures, so a drift that moves both surfaces together still reds (2026-12-03; re-measured 2026-12-24, the $79,250 household)', () => {
    const d = HEALTH_79250
    const wire = runEngine(buildSpineParams(d)!, d.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('no readout')
    const req = conversionCounterRequest(d, wire.healthReadout, d.seed!)!
    const withRows = ledger(d, buildSpineParams(d)!)
    const withoutRows = ledger(d, req.params)
    expect(Math.round(withRows[0]!.taxPaid - withoutRows[0]!.taxPaid)).toBe(2_999)
    expect(Math.round(withRows[0]!.premiums.acaNet - withoutRows[0]!.premiums.acaNet)).toBe(10_232)
    // The four years on the ledger: $11,482 of tax and $49,681 of discount, each year past its own line (gap 6's U12: 2027
    // to 2029 meet their own, lower one). The discount is nearly $4 more than while cash grew as bonds: without the conversions the
    // savings and their income are a little smaller, so its premiums are that much lower. The first year's two figures above are 2026's.
    const four = (f: (r: (typeof withRows)[number]) => number) => [0, 1, 2, 3].reduce((s, t) => s + f(withRows[t]!) - f(withoutRows[t]!), 0)
    expect(Math.round(four((r) => r.taxPaid))).toBe(11_482)
    expect(Math.round(four((r) => r.premiums.acaNet))).toBe(49_681)
  }, 180_000)
})

/** THE EARLY-CLAIM WITNESS (the register's Tier 0 "The health sheet's conversion tile prices the federal
 *  tax at the bare bracket rate — …") — the real pipeline end to end on `healthss`, the one shipped seed
 *  whose ACA anchor year draws a benefit. Hand-derived (DND 012), never read off the composer: the anchor
 *  is yearsFromNow 1 (calendar 2026, both 62). The benefit: a $28,000 and a $22,000 PIA claimed 60 months
 *  before FRA 67, 30 % off (36 × 5/9 % + 24 × 5/12 %), dime-floored monthly (POMS RS 00615.101) —
 *  1,633.30 + 1,283.30 = 2,916.60 × 12 = 34,999.20.
 *  RE-TUNED AND RE-DERIVED 2026-12-02 (the yearly yield build's U4; the seed's docblock: spending $60,000 → $38,000, the
 *  one knob that puts the anchor back in the 85 % phase under the cap and under the cliff once the yield is charged).
 *  On the engine's median AGI, 74,198: the other income O solves O + 6,000 + 0.85 × (O + 17,499.60 − 44,000) = 74,198
 *  → 1.85 O = 90,723 → O ≈ 49,039, provisional ≈ 66,539 — the 85 % phase, under the 85 %-of-benefit cap (taxable
 *  6,000 + 0.85 × 22,539 = 25,158 < 29,749). Taxable 74,198 − 32,200 = 41,998, the 12 % band (24,800–100,800) → federal
 *  0.12 × 1.85 = 22.2¢. Drag: the ACA MAGI 84,039 ÷ 21,150 = 3.97 × FPL, the flat 9.96 % band, under the cliff, the
 *  credit live (16,800 − 0.0996 × 84,039 = 8,430 > 0) → 9.96¢. All told 32.16 → 32¢; the bare bracket read 12 + 9.96
 *  = 21.96 → 22¢. (At $60,000 with the yield charged the AGI was 94,907, past the cap and the cliff: the bare bracket,
 *  12¢, the defect's own reading. Before the yield: AGI 54,669, the 10 % band, 28¢.) */
describe('the conversion tile on the early-claim seed, through the real engine', () => {
  it('`healthss` (both 62, both claiming at 62) reads 32¢ all told — the benefit a converted dollar pulls into tax, priced (the bare bracket read 22¢)', () => {
    expect(pricedStateForRun(DEV_SEEDS.healthss), 'no priced state — the move is federal alone').toBeUndefined()
    const readout = readoutOf('healthss')
    const anchor = acaAnchor(readout)
    expect(anchor?.yearsFromNow, 'the anchor is calendar 2026').toBe(1)
    expect(anchor?.ssBenefitP50, 'the anchor year’s benefit: two dime-floored 62-claims').toBeCloseTo(34_999.2, 6)
    // The derivation's bands, asserted on the wire, so an engine drift that leaves one reds HERE with its
    // reason rather than as a bare cents mismatch. AGI inside the 12 % band (32,200 + 24,800 = 57,000 to
    // 133,000) and past the 85 % line: provisional clears 44,000 exactly when O > 44,000 − 17,499.60 = 26,500.40,
    // i.e. AGI > 26,500.40 + 6,000 = 32,500.40 — and under the cap (0.85 × 34,999.20 = 29,749.32), which first binds
    // at provisional 71,940, an AGI near 84,190. The ACA MAGI in the flat band, under the cliff. No tax-free interest
    // rode (no typed form), so the Medicare income IS the AGI and the readout carries no AGI median of its own.
    expect(anchor!.irmaaMagiP50).toBeGreaterThan(57_000)
    expect(anchor!.irmaaMagiP50).toBeLessThan(84_190)
    expect('agiP50' in anchor!).toBe(false)
    expect(anchor!.acaMagiP50).toBeGreaterThan(3 * 21_150)
    expect(anchor!.acaMagiP50).toBeLessThan(84_600)
    // The per-dollar reading on the anchor year alone (the readout cut to 2026: the cents read the anchor only, so the
    // figure is the full readout's own). On the whole readout the tile is the block below: 2026 sits ~$561 under the line.
    const anchorOnly = composeHealthSheet({ byYear: readout.byYear.slice(0, 1) }, DEV_SEEDS.healthss, FRESH, pricedStateForRun(DEV_SEEDS.healthss))
    expect(factOf(anchorOnly, 'conversion')).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigCents(32),
      lines: [slots.shadowRateLine(32)],
    })
  }, 120_000)

  // THE RE-WALK'S REVIEW, F2 (b9-7): keyed on the anchor alone, the tile read the 32¢ above while the plan's 2028 conversion
  // takes that year past the line in the middle future (54 % of futures with it, none without: 89,959 → 62,381). The run
  // is owed wherever any marketplace conversion year is past the line, and the block prices the three marketplace years'
  // conversions together, measured through the app's calls 2026-12-03 (b9-7): tax 12,700, discount 2,498 + 2,443 + 11,426.
  // GAP 6'S U12 (ledger v16, re-measured 2026-12-04): 2027 and 2028 meet their own line, 4 × $21,640 ÷ 1.0241 ≈ $84,523.00, so
  // 2027 joins 2028 past it in the middle future and the block reads ~$38,400: tax 13,600, discount 24,800. Re-measured
  // 2026-12-19 on the 2.41 % price path at $250 a year more spending (38,250), since `healthss`'s own middle future then sat $38
  // under 2027's limit. 2026 sits ~$416 under its $84,600. Re-measured 2026-12-23 on the 2027 tax tables (ledger v30): the block
  // reads ~$42,400, tax 13,800 (it was 13,900) and discount 28,600, with 53 % of futures past in 2027 (52 % at 38,000).
  it('`healthss` spending $38,250: the plan’s 2027 and 2028 conversions take those years past the line, so the three years are priced together, never the per-dollar 32¢', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.healthss, annualSpendingReal: 38_250 }
    const wire = runEngine(buildSpineParams(d)!, d.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('no readout')
    const readout = wire.healthReadout
    const req = conversionCounterRequest(d, readout, d.seed!)
    expect(req, 'the second run is owed').not.toBeNull()
    expect(req!.params.overlay!.conversions, 'the three marketplace years out; 2029 (both on Medicare) kept').toEqual([0, 0, 0, 20_000])
    const counterWire = runEngine(req!.params, req!.seed, req!.options)
    if (counterWire.kind !== 'resolved' || counterWire.healthReadout === undefined) throw new Error('no counter readout')
    const line2027On = (4 * 21_640) / 1.0241 // 2027's own line, held flat in real dollars into 2028 (gap 6's U12)
    for (const t of [1, 2]) {
      expect(readout.byYear[t]!.acaMagiP50, `${2026 + t} past the line with its conversion`).toBeGreaterThan(line2027On)
      expect(counterWire.healthReadout.byYear[t]!.acaMagiP50, 'under without').toBeLessThan(line2027On)
    }
    expect(readout.byYear[0]!.acaMagiP50, '2026 under its own $84,600 with its conversion').toBeLessThan(84_600)
    const view = composeHealthSheet(readout, d, FRESH, pricedStateForRun(d), 0, { kind: 'ready', readout: counterWire.healthReadout })
    expect(factOf(view, 'conversion')).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigBlock('42,500', '60,000'),
      lines: [
        slots.shadowRateBlockYearsSome('60,000', 'from 2026 to 2028', '2027 and 2028', false, '42,500', '13,800', '28,700'),
        slots.healthConversionCrossOdds(true),
      ],
    })
  }, 180_000)
})

/** GAP 6'S U7 (KTD13, AE6): the conversion tile on a plan that fills to a line, through the real engine. On `healthline`
 *  (`health` filling to the marketplace limit from 2026 for eight years) the tile prints no per-dollar figure (the marginal
 *  reading's slope ignores the limit the plan sits under, insight 068), names the years the plan fills to the limit (the
 *  committed rows' `lineFill`, KTD11's one helper), and prices one more dollar there as the year's whole discount: the
 *  year's full premium less the middle future's net premium. THE ORACLE IS THE FORM (DND 012): at the limit the discount is
 *  the benchmark plan less the household's required share, 16,800 − 9.96 % × 84,600 = 8,373.84 in 2026 (Form 8962's
 *  lines 8a and 11; the benchmark 12 × $1,400, the share the 2026 table's top band at 400 % of the poverty line), and the
 *  later years on the steady future's ledger, another engine surface (the full premium less its `premiums.acaNet`). A
 *  plan that fills to a bracket top and crosses the limit keeps the block (the counter run strips its line entries in the
 *  marketplace years by the one-key rule, KTD1). */
describe('the conversion tile on a plan that fills to a line, through the real engine (gap 6, U7)', () => {
  const ledgerRows = (d: ScenarioDraft, params: SimulationParams) => {
    const base = buildTableBase(d, undefined, 'entered')
    if (base.kind !== 'run') throw new Error('the table is withheld')
    const steady = tableRequestsOn(d, { ...base, params }, d).views.steady
    if (steady.kind !== 'run') throw new Error('the steady view is refused')
    const wire = runEngine(steady.request.params, steady.request.seed, steady.request.options)
    if (wire.kind !== 'resolved' || wire.ledgerRows === undefined) throw new Error('no ledger rows')
    return wire.ledgerRows
  }
  const num = (s: string) => Number(s.replace(/,/g, ''))
  /** The steady run's own reading of why a year has no line (`TableMeta.lineAbsences`), as the shell carries it. */
  const lineAbsencesOf = (d: ScenarioDraft, params: SimulationParams) => {
    const base = buildTableBase(d, undefined, 'entered')
    if (base.kind !== 'run') throw new Error('the table is withheld')
    return tableRequestsOn(d, { ...base, params }, d).meta.lineAbsences
  }

  /** One run of a `healthline` variant: its readout, its steady rows and the tile it composes. */
  const tileOf = (d: ScenarioDraft) => {
    const params = buildSpineParams(d)!
    const wire = runEngine(params, d.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('no readout')
    const rows = ledgerRows(d, params)
    const fill = marketplaceLineFillFor(d, { plan: d.rothConversion, rows, startCalendarYear: d.startCalendarYear })!
    return { params, readout: wire.healthReadout, rows, fill, fact: factOf(composeHealthSheet(wire.healthReadout, d, FRESH, pricedStateForRun(d), 0, { kind: 'none' }, fill), 'conversion')! }
  }

  it('Covers AE6: `healthline` prints no per-dollar figure, names 2026 to 2031, and prices one more dollar as the year’s whole discount in the years it sits at the limit, never Alex’s 65th (2030)', () => {
    const d = DEV_SEEDS.healthline
    const params = buildSpineParams(d)!
    const wire = runEngine(params, d.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('no readout')
    const readout = wire.healthReadout
    const rows = ledgerRows(d, params)
    const lineAbsences = lineAbsencesOf(d, params)
    const committed = { plan: d.rothConversion, rows, startCalendarYear: d.startCalendarYear, ...(lineAbsences !== undefined ? { lineAbsences } : {}) }
    const fill = marketplaceLineFillFor(d, committed)!
    expect(fill.years, 'the line years: 2026 to 2031, never 2032 or 2033 (Sam is on Medicare)').toEqual([2026, 2027, 2028, 2029, 2030, 2031])
    // The window runs to 2033: the tile says why 2032 and 2033 have no limit (the register's Tier 2 *A line plan the tray
    // holds…*, its applied-window half), from the rows' own facts: both living and on Medicare, no marketplace year priced;
    // 2032 is Sam's 65th, which the engine counts whole on Medicare, said as such.
    const medicareYears = [
      { years: [2032], reason: { kind: 'turning-65', who: 'one-of-two' } } as const,
      { years: [2033], reason: { kind: 'on-medicare', living: 'both' } } as const,
    ]
    expect(fill.absent).toEqual(medicareYears)
    for (const t of [6, 7]) expect([rows[t]!.alive, rows[t]!.acaIncome, rows[t]!.premiums.medicare > 0]).toEqual([[true, true], undefined, true])
    expect(conversionCounterRequest(d, readout, d.seed!), 'the line arm reads no second run').toBeNull()
    // The oracle: 2026 by the form, every year on the ledger.
    const full = params.overlay!.enrolledPremium!
    // The year's income lands within its last whole dollar under the limit, so the share is 9.96 % of an income in
    // (84,599, 84,600]: the discount sits in [8,373.84, 8,373.94).
    const first = full[0]! - rows[0]!.premiums.acaNet
    expect(first, '2026 at the limit: 16,800 − 9.96 % × 84,600, at the least').toBeGreaterThanOrEqual(16_800 - 0.0996 * 84_600 - 1e-6)
    expect(first, '…and less than a whole dollar of income under it').toBeLessThan(16_800 - 0.0996 * 84_599)
    // The priced years: 2026 to 2029 and 2031. 2030 is Alex's 65th, which the engine prices whole on Medicare (his
    // marketplace share dropped for the year), so its discount reads low (review round 1, P2): left out.
    expect(fill.turning65Years).toEqual([2030, 2032])
    const ledgerDiscounts = [0, 1, 2, 3, 5].map((t) => full[t]! - rows[t]!.premiums.acaNet)
    const view = composeHealthSheet(readout, d, FRESH, pricedStateForRun(d), 0, { kind: 'none' }, fill)
    const fact = factOf(view, 'conversion')!
    expect(fact.figure, 'no per-dollar figure, and no figure at all').toBeUndefined()
    expect(fact.lines.join(' ')).not.toMatch(/¢/)
    const [low, high] = [LINE_MEASURED.low, LINE_MEASURED.high]
    expect(Math.abs(num(low) - Math.min(...ledgerDiscounts)), 'the lowest year’s discount against the ledger, within the $100 grain').toBeLessThanOrEqual(100)
    expect(Math.abs(num(high) - Math.max(...ledgerDiscounts)), 'the highest against the ledger, within the $100 grain').toBeLessThanOrEqual(100)
    expect(fact).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      lines: [
        slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, [2026, 2027, 2028, 2029, 2030, 2031], [], medicareYears),
        slots.healthConversionLineDiscount('2026 to 2029 and 2031', true, low, high),
      ],
    })
    // While the rows are not in hand: the line and the price, no year and no figure (fail closed).
    const blind = composeHealthSheet(readout, d, FRESH, pricedStateForRun(d), 0, { kind: 'none' }, marketplaceLineFillFor(d, null))
    expect(factOf(blind, 'conversion')!.lines).toEqual([slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, null), copy.healthConversionLineDiscountAny])
    // …and under rules with no limit, the plan's own run has the limit in no year: the empty-years words, never the price
    // of a limit that does not exist (review round 1, P3).
    const enhanced: ScenarioDraft = { ...d, enhancedSubsidies: true }
    expect(marketplaceLineFillFor(enhanced, null)!.years).toEqual([])
    const noLimit = composeHealthSheet(readout, enhanced, FRESH, pricedStateForRun(enhanced), 0, { kind: 'none' }, marketplaceLineFillFor(enhanced, null))
    expect(factOf(noLimit, 'conversion')!.lines).toEqual([slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, [])])
  }, 180_000)

  // Review round 1, P1: the engine records the line in every year that has it, also where the fill stops short because the
  // pre-tax money is gone, far under the limit, where one more dollar costs cents, not the discount. A year is priced only
  // where the middle future sits at that year's limit. With $90,000 in the IRA only 2026 fills to the limit (about $18,100
  // of it); 2027 converts what is left and sits under the line.
  it('a small IRA: only the years the middle future sits at the limit are priced (here 2026 alone, ~$8,400); with none, the line alone', () => {
    const withIra = (value: number): ScenarioDraft => ({
      ...DEV_SEEDS.healthline,
      enteredAccounts: DEV_SEEDS.healthline.enteredAccounts.map((a) => (a.kind === 'traditional-ira' ? { ...a, valueToday: value } : a)),
    })
    const small = tileOf(withIra(90_000))
    // The line is recorded in every marketplace year, but only 2026 and 2027 convert: from 2028 nothing is left to
    // convert, and the echo says so (U11: never a $0 year named as converting).
    expect([...small.fill.years!, ...small.fill.none!], 'the line is recorded in every marketplace year').toEqual([2026, 2027, 2028, 2029, 2030, 2031])
    expect(small.fill.years).toEqual([2026, 2027])
    expect(small.readout.byYear[1]!.acaMagiP50, '[test setup] 2027 sits under its limit').toBeLessThan((4 * 21_640) / 1.0241 - 1)
    expect(small.fact.lines).toEqual([
      slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, [2026, 2027], [2028, 2029, 2030, 2031]),
      slots.healthConversionLineDiscount('2026', false, '8,400', '8,400'),
    ])
    // $40,000: no year reaches the limit (2026's middle income about $66,900): the line alone, no price.
    const tiny = tileOf(withIra(40_000))
    expect(tiny.readout.byYear[0]!.acaMagiP50, '[test setup] 2026 well under the limit').toBeLessThan(84_600 - 1)
    expect(tiny.fact.lines).toEqual([slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, [2026], [2027, 2028, 2029, 2030, 2031])])
  }, 180_000)

  it('several stretches, one filling to the limit: a crossing by another is the second run’s to price; with none, the limit’s words speak of its own years and say the rest is not priced', () => {
    const plan = (amount: number): ScenarioDraft => ({ ...DEV_SEEDS.health, rothConversion: { stretches: [{ annualAmountReal: amount, startYearOffset: 0, years: 2 }, { line: 'marketplace-limit', startYearOffset: 2, years: 2 }] } })
    const crossing = tileOf(plan(20_000))
    expect(conversionCounterRequest(plan(20_000), crossing.readout, DEV_SEEDS.health.seed!)!.params.overlay!.conversions).toEqual([0, 0, 0, 0])
    expect(crossing.fact.lines, 'no counter in hand: the block’s own could-not words, never the limit’s').not.toContain(crossing.fill.echo)
    const under = tileOf(plan(1_000))
    expect(conversionCounterRequest(plan(1_000), under.readout, DEV_SEEDS.health.seed!)).toBeNull()
    expect(under.fact.lines[0]).toBe(slots.rothStretchEchoLine(copy.conversionLineMarketplaceLimit, 2028, 2029, [2028, 2029]))
    expect(under.fact.lines.at(-1)).toBe(copy.healthConversionOtherStretches)
    expect(under.fact.figure, 'no cents-a-dollar figure beside a year at the limit').toBeUndefined()
  }, 180_000)

  it('a 12%-top plan whose conversions cross the marketplace limit keeps the block, priced over every marketplace year it converts', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.health, rothConversion: { line: 'bracket-12', startYearOffset: 0, years: 4 } }
    const params = buildSpineParams(d)!
    const wire = runEngine(params, d.seed!, { bandFan: true, survivorConditioned: true, healthReadout: true })
    if (wire.kind !== 'resolved' || wire.healthReadout === undefined) throw new Error('no readout')
    const readout = wire.healthReadout
    expect(marketplaceLineFillFor(d, null), 'not the limit arm').toBeUndefined()
    const req = conversionCounterRequest(d, readout, d.seed!)
    expect(req, 'the second run is owed').not.toBeNull()
    expect(req!.params.overlay!.conversions, 'each marketplace year’s line entry stripped to $0 by the one-key rule').toEqual([0, 0, 0, 0])
    const counterWire = runEngine(req!.params, req!.seed, req!.options)
    if (counterWire.kind !== 'resolved' || counterWire.healthReadout === undefined) throw new Error('no counter readout')
    for (let t = 0; t < 4; t++) {
      const line = t === 0 ? 84_600 : (4 * 21_640) / 1.0241
      expect(readout.byYear[t]!.conversionP50, `${2026 + t}: the fill converts`).toBeGreaterThan(0)
      expect(readout.byYear[t]!.acaMagiP50, `${2026 + t}: past the limit with its fill`).toBeGreaterThan(line)
    }
    const view = composeHealthSheet(readout, d, FRESH, pricedStateForRun(d), 0, { kind: 'ready', readout: counterWire.healthReadout })
    const fact = factOf(view, 'conversion')!
    expect(fact.figure).toBe(slots.healthFigBlock(BRACKET_MEASURED.cost, BRACKET_MEASURED.converted))
    expect(fact.lines[0]).toBe(
      slots.shadowRateBlockYears(BRACKET_MEASURED.converted, 'from 2026 to 2029', BRACKET_MEASURED.cost, BRACKET_MEASURED.tax, BRACKET_MEASURED.discount, 2026, BRACKET_MEASURED.first),
    )
  }, 180_000)
})

/** The figures the two arms above read, as measured through the app's own calls (both 2026-12-24, on the age on January 1, ledger v31). LINE by hand: 16,800 × the federal age factors at the ages on January 1
 *  (63 and 61 in 2029: 5.762; 63 alone in 2031: 2.952) ÷ 5.262 (60 and 58 in 2026) ×
 *  premium growth (703 ÷ 624 ÷ 1.0241 × 1.022 a year past 2027: 1.14903 and 1.20014), less the share, 10.22 % × 1.0094 a year
 *  past 2027 (10.413 % and 10.610 %), × 84,523 = 12,337 and 2,343. BRACKET: the 12 % fill stops
 *  at the deduction and the 12 % top together, 32,200 + 100,800 = 133,000 in 2026, and from 2027 (33,200 + 104,050) ÷ 1.0241 =
 *  134,020, then 133,645 and 133,271 (0.28 % less a year). The steady rows' ordinary income sits within $1 of each. With cash
 *  earning its own return (2026-12-24) the brokerage account pays and gains a little less, so the same line leaves $84.50 more
 *  room over the three later years: 314,015 → 314,099.50. Deaths before 65 (ledger v38): in the futures one of them has left, that one's
 *  income is not there to fill the line with, so the middle conversion and its cost fall by under 1%. */
const LINE_MEASURED = { low: '2,300', high: '12,300' } as const
const BRACKET_MEASURED = { cost: '93,700', converted: '313,300', tax: '44,000', discount: '49,700', first: '21,000' } as const
