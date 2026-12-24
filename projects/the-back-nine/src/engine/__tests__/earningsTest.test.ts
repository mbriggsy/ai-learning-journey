/**
 * The earnings-test producer (the working-year pay check, U3 — `docs/plans/features/
 * working-year-pay-check-build-spec.md`, R12–R15, KTD10, KTD11). Every expected figure is typed from
 * the statute's and the regulations' arithmetic, re-derived under the engine's own rounding (DND 012),
 * never from the producer: 42 U.S.C. §403(b), (f)(1), (f)(3); 20 CFR 404.434, 404.439, 404.304(f),
 * 404.412; POMS RS 00615.482, RS 02501.095; §402(q)(7). The exempt amounts themselves are read from the
 * canonical table (the single-source gate in `constants.shape.test.ts` holds that); the excess each
 * fixture derives from them is typed here.
 *
 * WHICH AMOUNTS A YEAR READS: the ones printed for it, and past 2027 the 2027 ones, held level in the plan's own
 * dollars. Most fixtures are plans built in 2026, so 2026 reads $24,480 / $65,160 (FR Doc 2025-19763) and every later
 * year reads 2027's figure one year of prices back (FR Doc. 2026-21796; the Trustees' 2.41 %): $24,958.50 / $66,321.65.
 *
 * THE ENGINE'S ROUNDING, once: every monthly benefit is dime-floored (`applyFactorAnnual`), so a
 * benefit the research states as "$700" is $696.40 here; the month the excess runs out pays each
 * payee's share floored to the whole dollar (404.304(f), R12). Each fixture states where it parts from
 * the research's unrounded figure.
 */
import { describe, it, expect } from 'vitest'
import {
  earningsTestSchedule,
  HELD_BACK_CREDITED,
  HELD_BACK_PAST_FRA,
  HELD_BACK_UNTIL_BIRTH_MONTH,
  NO_EARNINGS_TEST,
  socialSecurityPaid,
  type EarningsTestPath,
  type EarningsTestYears,
} from '@engine/earningsTest'
import { cashTermsForYear, personOffsetsFor } from '@engine/simulate'
import { earningsTestExemptAmounts, earningsTestExemptAmounts2027, fraMonthsForBirthYear } from '@engine/constants'
import { priceShiftFor } from '@engine/priceIndex'
import { validationMarket } from '@engine/reference/methodology'
import { mulberry32 } from '@engine/rng'
import type { PersonInputs, SimulationParams } from '@shared/model'

const cents = (x: number): number => Math.round(x * 100)

/** A spine run's params around the given people: cashTermsForYear's Social Security reads only them. */
const makeParams = (people: readonly PersonInputs[]): SimulationParams => ({
  initialPortfolio: 1000,
  annualSpendingReal: 40,
  stockWeight: 0.5,
  people,
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: validationMarket.value,
  paths: 1,
  maxHorizonYears: 30,
  longevityMode: 'fixed-horizon',
})

const person = (p: Partial<PersonInputs> & Pick<PersonInputs, 'currentAge' | 'birthYear'>): PersonInputs => ({
  sex: 'male',
  retirementAge: p.currentAge,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 67,
  ...p,
})

/** The plan's first year is the one everybody's age and birth year agree on (the model's `currentAge === startCalendarYear
 *  − birthYear`); a fixture whose people disagree is a typo. */
const pathOf = (people: PersonInputs[], deathOffsets: number[], horizonYears: number): EarningsTestPath => {
  const { offsets, higherClaimOffset } = personOffsetsFor(people)
  const startCalendarYear = people[0]!.birthYear + people[0]!.currentAge
  if (people.some((p) => p.birthYear + p.currentAge !== startCalendarYear)) throw new Error('fixture: the ages disagree on the first year')
  return { people, offsets, deathOffsets, higherClaimOffset, horizonYears, priceShift: priceShiftFor(undefined, startCalendarYear, undefined), startCalendarYear, pretaxPremium: undefined }
}

const tested = (path: EarningsTestPath): EarningsTestYears => {
  const s = earningsTestSchedule(path)
  if (!s.tested) throw new Error('expected a tested schedule')
  return s
}

/** The W-absent year's Social Security, through the run's own seam. */
const owedSs = (path: EarningsTestPath, t: number): number =>
  cashTermsForYear(t, makeParams(path.people), path.offsets, path.deathOffsets, path.higherClaimOffset).ss

describe('the research worked example, re-derived under the engine (a couple both born 1963, 2026 the plan’s first year)', () => {
  // He claimed at 62 (2025) on a PIA of $2,142.86 a month (×12 = $25,714.32), so 60 months early:
  // factor 168/240 = 0.70 → $1,500.00. She is entitled to a spousal benefit only: 50 % of his PIA =
  // $1,071.43, 60 months early at 25/36 % then 5/12 % → 156/240 = 0.65 → $696.4295, dime-floored to
  // $696.40 (the research's "$700" is unrounded). He works for $60,000 a year through 2029 (ages 63–66).
  const him = person({ currentAge: 63, birthYear: 1963, retirementAge: 67, earnedIncomeReal: 60_000, pia: 25_714.32, socialSecurityClaimAge: 62 })
  const her = person({ sex: 'female', currentAge: 63, birthYear: 1963, socialSecurityClaimAge: 62 })
  const path = pathOf([him, her], [50, 50], 8)

  it('the derived benefits are the research’s, dime-floored ($1,500.00 and $696.40 a month)', () => {
    expect(cents(path.offsets[0]!.socialSecurityReal)).toBe(1_800_000)
    expect(cents(path.offsets[1]!.spousalExcessAnnual)).toBe(835_680) // 12 × $696.40
  })

  it('2026: an excess of $17,760 holds back January–August for both, and September pays $1,338 + $669 — $8,596.20 for the year', () => {
    // §403(f)(3): (60,000 − 24,480) ÷ 2 = 17,760, a whole dollar. Charged against the family on his record
    // (§403(b)(1)): $1,500.00 + $696.40 = $2,196.40 a month. Eight full months take $17,571.20; the $188.80
    // left is charged to September, whose rest, $2,007.60, is split by 404.439 in proportion to the benefits
    // before the age reduction — his PIA against her full spousal rate, 1 : 0.5 → $1,338.40 and $669.20,
    // each under its cap ($1,500.00 / $696.40) and floored to the dollar (404.304(f)): $1,338 and $669.
    // Paid: him 3 × 1,500 + 1,338 = 5,838.00; her 3 × 696.40 + 669 = 2,758.20; $8,596.20 in all. The
    // research's $8,640 / $8,597 split an unrounded $700 and floored nothing.
    const s = tested(path)
    expect(cents(s.paid[0]!)).toBe(859_620)
    // Owed $26,356.80 (12 × 2,196.40); held back the $17,760 excess plus the 60¢ the dollar floor shaved.
    expect(cents(s.withheld[0]!)).toBe(1_776_060)
    expect(cents(s.paid[0]! + s.withheld[0]!)).toBe(cents(owedSs(path, 0)))
    expect(s.fraYearAtMost[0]).toBe(0)
    expect(s.heldBackCredit[0], 'both are years from FRA: every month held back is credited').toBe(HELD_BACK_CREDITED)
  })

  it('2026 credits nine months to each and 2027–2029 eight (the partial month counts), 33 in-plan in all', () => {
    // POMS RS 00615.482 B.1–B.2: a full OR partial work deduction is a crediting month, for the spouse too
    // when the worker's work caused it. 2025's months (the research's fifth year) are before the plan: invisible.
    // From 2027: (60,000 − 24,958.50) ÷ 2 = 17,520.75 → 17,520. Seven full months take $15,374.80 and August is
    // charged $2,145.20; its $51.20 rest splits $34.13 / $17.07 → $34 and $17. Paid: him 4 × 1,500 + 34 = 6,034;
    // her 4 × 696.40 + 17 = 2,802.60 → $8,836.60.
    const s = tested(path)
    expect(cents(s.paid[0]!), 'year 0').toBe(859_620)
    for (let t = 1; t < 4; t++) expect(cents(s.paid[t]!), `year ${t}`).toBe(883_660)
    for (let t = 0; t < 4; t++) expect(s.heldBackCredit[t], `year ${t}`).toBe(HELD_BACK_CREDITED)
    expect(s.heldBackCredit[4], 'their FRA year is untested: nothing held back, no reason').toBe(0)
    expect(s.creditMonths).toEqual([
      { own: 33, spousal: 0, widow: 0 },
      { own: 0, spousal: 33, widow: 0 },
    ])
  })

  it('2030, their FRA year, pays the uncredited benefits; 2031 on pays both recomputed on 60 − 33 = 27 months: $1,821.40 + $870.50', () => {
    // He stops at 67 (2030), so 2030 is untested. The credited benefits are first paid the year after the
    // FRA year (KTD11): his 27 months at 5/9 % → 153/180 × $2,142.86 = $1,821.431 → $1,821.40; her 27 at
    // 25/36 % → 117/144 × $1,071.43 = $870.537 → $870.50 (never the research's $1,964 / $959, which counted
    // 2025). 12 × ($1,821.40 + $870.50) = $32,302.80.
    const s = tested(path)
    expect(cents(s.paid[4]!)).toBe(cents(owedSs(path, 4)))
    expect(s.withheld[4]).toBe(0)
    for (let t = 5; t < 8; t++) {
      expect(cents(s.paid[t]!), `year ${t}`).toBe(3_230_280)
      expect(s.withheld[t]).toBe(0)
    }
  })
})

describe('the dual-earner spouse and the 404.439 cap (both born 1964, both claimed at 62 in 2026)', () => {
  // He: PIA $2,000 a month → $1,400.00 at 62. She: her own PIA $800 → $560.00, plus the spousal excess
  // 50 % × 2,000 − 800 = $200, reduced 156/240 → $130.00, on HIS record. The family on his record is
  // $1,400 + $130 = $1,530 a month; her own $560 is on hers.
  const base = (hisPay: number, herPay: number, herRetire: number, horizonYears = 1): EarningsTestPath =>
    pathOf(
      [
        person({ currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: hisPay, pia: 24_000, socialSecurityClaimAge: 62 }),
        person({ sex: 'female', currentAge: 62, birthYear: 1964, retirementAge: herRetire, earnedIncomeReal: herPay, pia: 9_600, socialSecurityClaimAge: 62 }),
      ],
      [50, 50],
      horizonYears,
    )

  it('his excess beyond the family total withholds his benefit and her spousal excess only — her own is paid, and the rest of the excess is forgiven', () => {
    // (80,000 − 24,480) ÷ 2 = 27,760 > 12 × 1,530 = 18,360: every month of the family is held back and the
    // other $9,400 is forgiven, never carried (POMS RS 02501.095 B.1). Her own $560 × 12 = $6,720 is paid.
    const s = tested(base(80_000, 0, 62, 2))
    expect(cents(s.paid[0]!)).toBe(672_000)
    expect(cents(s.withheld[0]!)).toBe(1_836_000)
    // The forgiven $9,400 does not reach the next year: year 1 starts over at the same $18,360 (its own excess,
    // (80,000 − 24,958.50) ÷ 2 → 27,520, is past the family's total too).
    expect(cents(s.withheld[1]!)).toBe(1_836_000)
    // Twelve crediting months a year on each benefit his excess reached; none on her own.
    expect(s.creditMonths).toEqual([
      { own: 24, spousal: 0, widow: 0 },
      { own: 0, spousal: 24, widow: 0 },
    ])
  })

  it('in the partial month her share is capped at her $130 and the $270 the cap trims is not re-paid to him — and June still credits her', () => {
    // (40,440 − 24,480) ÷ 2 = 7,980: January–May take 5 × 1,530 = 7,650, and June is charged $330. June's
    // rest, $1,200, splits 1 : 0.5 → $800 to him (cap $1,400) and $400 to her, capped at her $130. The
    // $270 trimmed stays withheld (R12: gloomy until a primary says otherwise).
    // Paid: him 6 × 1,400 + 800 = 9,200; her spousal 6 × 130 + 130 = 910; her own 12 × 560 = 6,720 → $16,830.
    // Owed 12 × 2,090 = 25,080, so $8,250 is held back: the $7,980 excess plus the $270 trim.
    const s = tested(base(40_440, 0, 62))
    expect(cents(s.paid[0]!)).toBe(1_683_000)
    expect(cents(s.withheld[0]!)).toBe(825_000)
    // Six crediting months each, June among them for her although June paid her share in full
    // (RS 00615.482 B.2: "including months … in which the full spouse's benefit is paid after the
    // benefits for a partial month are prorated").
    expect(s.creditMonths).toEqual([
      { own: 6, spousal: 0, widow: 0 },
      { own: 0, spousal: 6, widow: 0 },
    ])
  })

  it('two earners: his excess takes the family first, then hers takes only her own remaining benefits (RS 02501.095 B.4)', () => {
    // His $7,980 as above. Her own excess: (28,480 − 24,480) ÷ 2 = 2,000, charged from January against
    // what is left of hers — her own $560 each month (her spousal is gone January–May). January–March
    // take 3 × 560 = 1,680; April is charged $320 and pays her $240. Her own: 240 + 8 × 560 = 4,720.
    // Paid 9,200 + 910 + 4,720 = $14,830; held back 7,980 + 270 + 2,000 = $10,250.
    const s = tested(base(40_440, 28_480, 63))
    expect(cents(s.paid[0]!)).toBe(1_483_000)
    expect(cents(s.withheld[0]!)).toBe(1_025_000)
    // Her spousal months are the six his excess took (hers met it already withheld January–May); her
    // own benefit earns the four her excess touched.
    expect(s.creditMonths).toEqual([
      { own: 6, spousal: 0, widow: 0 },
      { own: 4, spousal: 6, widow: 0 },
    ])
  })

  it('the record holder goes first whatever order the household was typed in: with her entered first, the same $14,830 (§403(f)(1); 404.434(b))', () => {
    // The two-earner fixture above, the people reversed: she (index 0) holds the $130 spousal excess on HIS
    // record; he (index 1) is the record holder. The law reads the record, never the list: his $7,980 takes
    // the family on his record first (January–May, June's $1,200 rest split $800 / $130 capped), then her
    // $2,000 takes only her own remaining benefits (January–March, April pays $240). Paid 9,200 + 910 + 4,720
    // = $14,830; held back $10,250; the crediting months the same per person — hers own 4 and spousal 6, his
    // own 6. (Charging in index order would run her excess first, against her spousal excess too.)
    const listed = base(40_440, 28_480, 63)
    const s = tested(pathOf([listed.people[1]!, listed.people[0]!], [50, 50], 1))
    expect(cents(s.paid[0]!)).toBe(1_483_000)
    expect(cents(s.withheld[0]!)).toBe(1_025_000)
    expect(s.creditMonths).toEqual([
      { own: 4, spousal: 6, widow: 0 },
      { own: 6, spousal: 0, widow: 0 },
    ])
  })
})

describe('health premiums taken from pay before tax are not wages (42 U.S.C. §§403(f)(5), 409(a)(4)(I))', () => {
  // One worker of 62 on $40,000, PIA $2,000 a month → $1,400 at 62; the 2026 exempt amount is $24,480.
  const worker = person({ currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: 40_000, pia: 24_000, socialSecurityClaimAge: 62 })
  const with6000 = (deaths: number[], over: { survivorShare?: number; wholeFrom?: number } = {}) => ({
    ...pathOf(deaths.length === 1 ? [worker] : [worker, person({ sex: 'female', currentAge: 62, birthYear: 1964 })], deaths, 1),
    pretaxPremium: { byPerson: [[6_000]], survivorShare: 0.75, wholeFrom: Infinity, ...over },
  })
  it('by hand: (40,000 − 6,000 − 24,480) ÷ 2 = $4,760 held back in 4 months, where full pay holds back $7,760 in 6', () => {
    const full = tested(pathOf([worker], [50], 1))
    const less = tested(with6000([50]))
    expect([full, less].map((s) => [cents(s.withheld[0]!), s.creditMonths[0]!.own])).toEqual([[776_000, 6], [476_000, 4]])
  })
  it('a year after a death takes the share of it the cost still holds: 40,000 − 4,500, unless that year holds the premiums whole', () => {
    expect(cents(tested(with6000([50, 0])).withheld[0]!)).toBe(551_000)
    expect(cents(tested(with6000([50, 0], { wholeFrom: 0 })).withheld[0]!)).toBe(476_000)
  })
})

describe('the 404.439 partial month, share by share: each capped at what its payee gets with nothing charged, then floored to the dollar', () => {
  // He: born 1964, 62, claimed at 62 → 0.70 of his PIA; works to 65. She: born 1959 (FRA 66y10m), 67,
  // spousal only, claimed at 67 — not early, so her spousal benefit is 50 % of his PIA, unreduced. The
  // family on his record is large beside his own benefit, so the month the excess runs out can owe him a
  // share above it.
  const capped = (hisPia: number, hisPay: number): EarningsTestYears =>
    tested(
      pathOf(
        [
          person({ currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: hisPay, pia: hisPia, socialSecurityClaimAge: 62 }),
          person({ sex: 'female', currentAge: 67, birthYear: 1959, socialSecurityClaimAge: 67 }),
        ],
        [50, 50],
        1,
      ),
    )

  it('the WORKER’s share is capped too: April’s $2,300 rest pays him his $1,400.00, never $1,533.33, and the trim is not re-paid to her', () => {
    // PIA $2,000 → $1,400.00; hers $1,000.00; the family $2,400. (39,080 − 24,480) ÷ 2 = 7,300: January–March
    // take $7,200, April is charged $100, and its $2,300 rest splits 1 : 0.5 → $1,533.33 to him, capped at his
    // $1,400 (404.439: no share above what that payee gets with no deduction), and $766.67 → $766 to her.
    // Paid: him 9 × 1,400 = 12,600; her 766 + 8 × 1,000 = 8,766 → $21,366. Owed 12 × 2,400 = 28,800, so
    // $7,434 is held back: the $7,300 excess, the $133.33 his cap trims and the 67¢ her floor shaves.
    const s = capped(24_000, 39_080)
    expect(cents(s.paid[0]!)).toBe(2_136_600)
    expect(cents(s.withheld[0]!)).toBe(743_400)
  })

  it('a capped share is floored to the dollar like any other: his $1,400.70 cap pays $1,400 in the partial month', () => {
    // PIA $2,001 → 0.70 → $1,400.70; hers 50 % → $1,000.50; the family $2,401.20. The same 7,300 excess:
    // January–March take $7,203.60, April is charged $96.40, and its $2,304.80 rest splits $1,536.53 to him —
    // capped at $1,400.70, then floored (404.304(f)): $1,400 — and $768.27 → $768 to her. Paid: him 1,400 +
    // 8 × 1,400.70 = 12,605.60; her 768 + 8 × 1,000.50 = 8,772 → $21,377.60. Owed 12 × 2,401.20 = 28,814.40,
    // so $7,436.80 is held back. (Flooring before the cap would pay his April $1,400.70.)
    const s = capped(24_012, 39_080)
    expect(cents(s.paid[0]!)).toBe(2_137_760)
    expect(cents(s.withheld[0]!)).toBe(743_680)
  })

  it('so is the spouse’s: her $667 share, capped at her $650.30, pays $650', () => {
    // He as above on PIA $2,001 ($1,400.70). She: born 1964, 62, spousal only, claimed at 62: 1,000.50 at 0.65
    // = $650.325 → $650.30. The family is $2,051.00; (36,886 − 24,480) ÷ 2 = 6,203: January–March take $6,153,
    // April is charged $50, and its $2,001 rest splits $1,334 to him (under his cap) and $667 to her — capped
    // at her $650.30, then floored: $650. Paid: him 1,334 + 8 × 1,400.70 = 12,539.60; her 650 + 8 × 650.30 =
    // 5,852.40 → $18,392. Owed 12 × 2,051 = 24,612, so $6,220 is held back: the excess and April's $17 the cap
    // and the floor leave unpaid. (Flooring before the cap would pay her April $650.30.)
    const s = tested(
      pathOf(
        [
          person({ currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: 36_886, pia: 24_012, socialSecurityClaimAge: 62 }),
          person({ sex: 'female', currentAge: 62, birthYear: 1964, socialSecurityClaimAge: 62 }),
        ],
        [50, 50],
        1,
      ),
    )
    expect(cents(s.paid[0]!)).toBe(1_839_200)
    expect(cents(s.withheld[0]!)).toBe(622_000)
  })
})

describe('the age gap: an older spouse past FRA on a younger worker’s record', () => {
  it('loses months to his excess, keyed on HIS full retirement age, and earns no credit for them', () => {
    // He: born 1966, 60 in 2026, claims at 62 (2028), works to 65 for $60,000. She: born 1958 (FRA 66y8m),
    // 70 in 2028, no record of her own, so her part starts with his filing, past her FRA: half of $2,000, uncut. In
    // 2028 the family is $1,400 + $1,000 = $2,400; his excess, (60,000 − 24,958.50) ÷ 2 → 17,520, takes seven months
    // ($16,800), and August's rest, $1,680, splits 1 : 0.5 → $1,120 and $560.
    // Paid: him 4 × 1,400 + 1,120 = 6,720; her 4 × 1,000 + 560 = 4,560 → $11,280.
    const path = pathOf(
      [
        person({ currentAge: 60, birthYear: 1966, retirementAge: 65, earnedIncomeReal: 60_000, pia: 24_000, socialSecurityClaimAge: 62 }),
        person({ sex: 'female', currentAge: 68, birthYear: 1958, socialSecurityClaimAge: 62 }),
      ],
      [50, 50],
      5,
    )
    expect(cents(path.offsets[1]!.spousalExcessAnnual)).toBe(1_200_000)
    const s = tested(path)
    expect(s.paid[0]).toBe(0)
    expect(s.withheld[0]).toBe(0)
    for (const t of [2, 3, 4]) expect(cents(s.paid[t]!), `year ${t}`).toBe(1_128_000)
    // His own months are credited; hers, held after her FRA, raise nothing (the reasons the picture words).
    for (const t of [2, 3, 4]) expect(s.heldBackCredit[t], `year ${t}`).toBe(HELD_BACK_CREDITED | HELD_BACK_PAST_FRA)
    expect([s.heldBackCredit[0], s.heldBackCredit[1]], 'before his claim nothing is held back').toEqual([0, 0])
    // Eight crediting months a year for him (ages 62–64); none for her — the months withheld fall after her
    // FRA, and her part, begun past it, has no reduction period to remove them from (§402(q)(6), (7)).
    expect(s.creditMonths).toEqual([
      { own: 24, spousal: 0, widow: 0 },
      { own: 0, spousal: 0, widow: 0 },
    ])
  })
})

describe('the age gap, one step closer: a spouse IN her FRA year on a younger worker’s record', () => {
  it('loses months to his excess the run credits none of — until the birth-month ask — and from the year after, past FRA all year, none by law', () => {
    // The age-gap household with her born 1961 (FRA 67): 65 in 2026, 67 in 2028, the year of his first
    // claim. Her part starts with it, in the year she turns 67: with her birth month blank, uncut, $1,000. The
    // family is $2,400 and his $17,520 excess reaches eight months a year (seven full, August partial): 24 for him.
    // The law cuts the part for any month of 2028 before her birth month and credits those held back
    // (§402(q)(7)); the run holds no birth month, so it does neither (KTD11). From 2029 she is past FRA all year: none by law.
    const path = pathOf(
      [
        person({ currentAge: 60, birthYear: 1966, retirementAge: 65, earnedIncomeReal: 60_000, pia: 24_000, socialSecurityClaimAge: 62 }),
        person({ sex: 'female', currentAge: 65, birthYear: 1961, socialSecurityClaimAge: 62 }),
      ],
      [50, 50],
      5,
    )
    expect(cents(path.offsets[1]!.spousalExcessAnnual)).toBe(1_200_000)
    const s = tested(path)
    expect(s.heldBackCredit[2]).toBe(HELD_BACK_CREDITED | HELD_BACK_UNTIL_BIRTH_MONTH)
    for (const t of [3, 4]) expect(s.heldBackCredit[t], `year ${t}`).toBe(HELD_BACK_CREDITED | HELD_BACK_PAST_FRA)
    expect(s.creditMonths).toEqual([
      { own: 24, spousal: 0, widow: 0 },
      { own: 0, spousal: 0, widow: 0 },
    ])
  })
})

describe('the FRA calendar year (KTD11)', () => {
  it('born 1960, claimed at 64: the year before is withheld at the lower amount and credited; the FRA year runs the stopgap and credits nothing; the year after pays the credit', () => {
    // PIA $2,000 → 36 months early → 144/180 → $1,600.00. Pay $90,000.
    // Age 66 (wholly before): (90,000 − 24,480) ÷ 2 = 32,760 > 12 × 1,600 = 19,200 — all twelve months
    // held back, credited. Age 67 (2027, the FRA year, the stopgap): 11/12 × 90,000 = 82,500; (82,500 − 66,321.65)
    // ÷ 3 → 5,392 against eleven months: three full ($4,800), April charged $592 and paying $1,008, May–
    // December paid ($12,800) → $13,808, nothing credited. Age 68: 36 − 12 = 24 months → 156/180 ×
    // $2,000 = $1,733.33 → $1,733.30, × 12 = $20,799.60.
    const path = pathOf(
      [person({ currentAge: 66, birthYear: 1960, retirementAge: 69, earnedIncomeReal: 90_000, pia: 24_000, socialSecurityClaimAge: 64 })],
      [50],
      3,
    )
    const s = tested(path)
    expect(s.paid[0]).toBe(0)
    expect(cents(s.withheld[0]!)).toBe(1_920_000)
    expect(s.fraYearAtMost[0]).toBe(0)
    expect(cents(s.paid[1]!)).toBe(1_380_800)
    expect(cents(s.withheld[1]!)).toBe(539_200)
    expect(s.fraYearAtMost[1], 'the stopgap year is "at most"').toBe(1)
    expect(s.heldBackCredit[0], 'the year before is credited').toBe(HELD_BACK_CREDITED)
    expect(s.heldBackCredit[1], 'the stopgap credits none of its months, until the birth-month ask').toBe(HELD_BACK_UNTIL_BIRTH_MONTH)
    expect(cents(s.paid[2]!)).toBe(2_079_960)
    expect(s.withheld[2], 'no test after the FRA year').toBe(0)
    expect(s.creditMonths[0]).toEqual({ own: 12, spousal: 0, widow: 0 })
  })

  it('his stopgap withholds his wife’s spousal months too — and credits her none of them, though she is years from her own FRA', () => {
    // He: born 1960, 66 in year 0, claimed at 64 ($1,600), works to 69 for $90,000. She: born 1963, 63,
    // spousal only, claimed at 62: 50 % × 2,000 = $1,000, 60 months early → 0.65 → $650. Family $2,250.
    // Year 0 (his 66, wholly before FRA): 32,760 > 12 × 2,250 = 27,000 — all held back, twelve credits each.
    // Year 1 (his FRA year, the stopgap): 5,392 against eleven months — two full ($4,500), March charged
    // $892, whose $1,358 rest splits $905.33 / $452.67 → $905 and $452. Paid: him 905 + 9 × 1,600 =
    // 15,305; her 452 + 9 × 650 = 6,302 → $21,607; held back 27,000 − 21,607 = $5,393. The three months
    // credit nobody (KTD11: the stopgap's months are "at most", so they never raise a later benefit).
    // Year 2 (his 68): his 12 credits → 156/180 × 2,000 = $1,733.30; she is 65, uncredited: $28,599.60.
    // Year 5 (her 68, past her FRA year): her 12 credits → 48 months early → 168/240 × 1,000 = $700.00:
    // 12 × (1,733.30 + 700) = $29,199.60. Had the stopgap credited her three months, 45 → $712.50.
    const path = pathOf(
      [
        person({ currentAge: 66, birthYear: 1960, retirementAge: 69, earnedIncomeReal: 90_000, pia: 24_000, socialSecurityClaimAge: 64 }),
        person({ sex: 'female', currentAge: 63, birthYear: 1963, socialSecurityClaimAge: 62 }),
      ],
      [50, 50],
      6,
    )
    const s = tested(path)
    expect(s.paid[0]).toBe(0)
    expect(cents(s.paid[1]!)).toBe(2_160_700)
    expect(cents(s.withheld[1]!)).toBe(539_300)
    expect(s.heldBackCredit[0]).toBe(HELD_BACK_CREDITED)
    // Her months in his stopgap year read the same reason as his: the stopgap's charge marks no deduction.
    expect(s.heldBackCredit[1]).toBe(HELD_BACK_UNTIL_BIRTH_MONTH)
    expect(s.fraYearAtMost[1]).toBe(1)
    expect(cents(s.paid[2]!)).toBe(2_859_960)
    expect(cents(s.paid[5]!)).toBe(2_919_960)
    expect(s.creditMonths).toEqual([
      { own: 12, spousal: 0, widow: 0 },
      { own: 0, spousal: 12, widow: 0 },
    ])
  })

  it('his stopgap withholds an older wife’s spousal months too: his wait on the birth month, hers — past FRA all year — never raise anything (review b9-9, E-C1)', () => {
    // A 2026-start couple. He: born 1959 (FRA 66y10m), 67 — his FRA year, the stopgap at nine months — PIA
    // $3,000 claimed at 62: 58 months early → 1 − (36 × 5/9 % + 22 × 5/12 %) = 0.708333 → $2,125.00; works to
    // 68 for $120,000. She: born 1956 (FRA 66y4m), 70, past FRA all year, her own PIA $600 claimed at 62:
    // 52 months early → 1 − (20 % + 16 × 5/12 %) = 0.733333 → $440.00. The spousal excess, 50 % × 3,000 − 600 =
    // $900 on HIS record, started when he filed in 2021, the year she turned 65: 16 months early, 16 × 25/36 % =
    // 11.1111 % off → $800.00. His stopgap: 9/12 × 120,000 = 90,000; (90,000 − 65,160) ÷ 3 = 8,280 against the
    // family's $2,925: January and February full ($5,850), March charged $2,430, whose $495 rest splits 1 : 0.5 →
    // $330 to him and $165 to her. Held back: $8,280. Paid 12 × 3,365 − 8,280 = $32,100. Nothing is credited (the stopgap's charge marks no deduction month), but for two reasons: his
    // months are pre-FRA months the birth month would place (§402(q)(7) credits them); hers fall outside her
    // reduction period, which ended at her FRA years before, so no birth month can credit them. Before the
    // fix the stopgap's undeducted months all read "until the birth month" — hers too, a later raise the law
    // never pays.
    const both = tested(
      pathOf(
        [
          person({ currentAge: 67, birthYear: 1959, retirementAge: 68, earnedIncomeReal: 120_000, pia: 36_000, socialSecurityClaimAge: 62 }),
          person({ sex: 'female', currentAge: 70, birthYear: 1956, pia: 7_200, socialSecurityClaimAge: 62 }),
        ],
        [50, 50],
        2,
      ),
    )
    expect(cents(both.paid[0]!)).toBe(3_210_000)
    expect(cents(both.withheld[0]!)).toBe(828_000)
    expect(both.fraYearAtMost[0]).toBe(1)
    expect(both.heldBackCredit[0], 'his months and hers, each its own reason').toBe(HELD_BACK_UNTIL_BIRTH_MONTH | HELD_BACK_PAST_FRA)
    // Only hers held back, on a plan built in 2027. He: born 1960, 67 (eleven pre-FRA months at most), PIA $2,000
    // claimed at 62 → 0.70 → $1,400.00; works to 68 for $74,760. She: born 1958 (FRA 66y8m), 69, spousal only,
    // claimed at 67 — after FRA, so unreduced: $1,000.00. His stopgap: 11/12 × 74,760 = 68,530, which is $610 over
    // 2027's higher amount as printed; 610 ÷ 3 = 203.33 → 203, all charged to January: the $2,197 rest splits
    // $1,464.67 to him, capped at his $1,400 (a whole-dollar benefit, so nothing of his is held back), and $732.33
    // → $732 to her. Held back $268, all of it hers; paid 12 × 2,400 − 268 = $28,532. The year is still the
    // stopgap's "at most", and its one reason is hers.
    const hersOnly = tested(
      pathOf(
        [
          person({ currentAge: 67, birthYear: 1960, retirementAge: 68, earnedIncomeReal: 74_760, pia: 24_000, socialSecurityClaimAge: 62 }),
          person({ sex: 'female', currentAge: 69, birthYear: 1958, socialSecurityClaimAge: 67 }),
        ],
        [50, 50],
        2,
      ),
    )
    expect(cents(hersOnly.paid[0]!)).toBe(2_853_200)
    expect(cents(hersOnly.withheld[0]!)).toBe(26_800)
    expect(hersOnly.fraYearAtMost[0]).toBe(1)
    expect(hersOnly.heldBackCredit[0], 'every month held back is hers, past FRA').toBe(HELD_BACK_PAST_FRA)
    for (const s of [both, hersOnly]) {
      expect(s.creditMonths).toEqual([
        { own: 0, spousal: 0, widow: 0 },
        { own: 0, spousal: 0, widow: 0 },
      ])
    }
  })

  it('the stopgap uses the higher amount on eleven twelfths of the pay: at or under it, nothing is held back', () => {
    // 11/12 × pay ≤ the higher amount ⇔ pay ≤ 12/11 of it; one dollar above that, (11/12 × pay − amount) ÷ 3
    // is under a dollar and floors to 0. The year is tested, and holds back nothing. He turns 67 in 2027, the plan's
    // first year, so the amount is 2027's as printed.
    const at = Math.floor((earningsTestExemptAmounts2027.value.higherAnnual * 12) / 11)
    const path = pathOf(
      [person({ currentAge: 67, birthYear: 1960, retirementAge: 68, earnedIncomeReal: at + 1, pia: 24_000, socialSecurityClaimAge: 64 })],
      [50],
      1,
    )
    const s = tested(path)
    expect(s.withheld[0]).toBe(0)
    expect(Object.is(s.paid[0], owedSs(path, 0))).toBe(true)
  })

  it('born 1959 (FRA 66y10m), claimed at 62: the age-67 year is the stopgap at NINE months; the age-66 year is withheld at the lower amount, and — since it may hold FRA — credits nothing', () => {
    // A plan built in 2025, so his age-66 year reads the oldest printed amounts and his age-67 year, 2026, its own.
    // 58 months early → 170/240 × $2,000 = $1,416.666 → $1,416.60. Pay $90,000.
    // Age 66: 32,760 > 12 × 1,416.60 = 16,999.20 — all held back; no credit (the year can hold FRA for a
    // January or February birth, where crediting all twelve months would credit two months past it).
    // Age 67: a December 1959 birth reaches 66y10m in October, so the year holds at most nine pre-FRA
    // months (20 CFR 404.430: the higher amount reaches "the months prior to the month in which you reach
    // full retirement age"). 9/12 × 90,000 = 67,500; (67,500 − 65,160) ÷ 3 = 780, charged to January:
    // its $636.60 rest floors to $636.00. Paid 636 + 11 × 1,416.60 = $16,218.60; held back $780.60.
    const path = pathOf(
      [person({ currentAge: 66, birthYear: 1959, retirementAge: 68, earnedIncomeReal: 90_000, pia: 24_000, socialSecurityClaimAge: 62 })],
      [50],
      3,
    )
    const s = tested(path)
    expect(s.paid[0]).toBe(0)
    expect(s.fraYearAtMost[0], 'a year that may hold FRA is "at most" too').toBe(1)
    expect([s.heldBackCredit[0], s.heldBackCredit[1]], 'both years may hold FRA: no month raises anything yet').toEqual([
      HELD_BACK_UNTIL_BIRTH_MONTH,
      HELD_BACK_UNTIL_BIRTH_MONTH,
    ])
    expect(cents(s.paid[1]!)).toBe(1_621_860)
    expect(cents(s.withheld[1]!)).toBe(78_060)
    expect(s.fraYearAtMost[1]).toBe(1)
    expect(s.creditMonths[0]).toEqual({ own: 0, spousal: 0, widow: 0 })
    expect(cents(s.paid[2]!), 'nothing to credit, so age 68 pays the uncredited benefit').toBe(1_699_920)
  })

  it('a spousal excess his filing starts in HER FRA year is still tested there, the most that year can hold back (review wf_bb2c6dec-c1c)', () => {
    // He: born 1959, 67, PIA $3,500, files at 69 or 70. She: born 1962, 64, own PIA $800 claimed at 62
    // ($560); her spousal excess 50 % × 3,500 − 800 = $950, cut by the age it starts. He files at 69: she
    // is 66, 12 × 25/36 % = 8.3333 % off, $870.80. He files at 70: she turns 67 that year, no cut. She works
    // to 68 for $150,000. Her FRA year is t = 3. Her stopgap excess: (11/12 × 150,000 − 66,321.65) ÷ 3 →
    // 23,726, more than eleven months of BOTH, $1,430.80 or $1,510 a month: $15,738.80 or $16,610 held back.
    // His filing at 70 may come months before her birthday, and no birth month says, so the run holds the
    // most. (Left untested, his filing at 70 read $10,450 rosy.)
    const withheldAtT3 = (hisClaim: number, spousalCents: number): number => {
      const path = pathOf(
        [
          person({ currentAge: 67, birthYear: 1959, retirementAge: 67, pia: 42_000, socialSecurityClaimAge: hisClaim }),
          person({ sex: 'female', currentAge: 64, birthYear: 1962, retirementAge: 68, earnedIncomeReal: 150_000, pia: 9_600, socialSecurityClaimAge: 62 }),
        ],
        [50, 50],
        5,
      )
      expect(cents(path.offsets[1]!.spousalExcessAnnual)).toBe(spousalCents)
      const s = tested(path)
      expect(s.fraYearAtMost[3]).toBe(1)
      return cents(s.withheld[3]!)
    }
    expect(withheldAtT3(70, 12 * 95_000)).toBe(1_661_000)
    expect(withheldAtT3(69, 12 * 87_080)).toBe(1_573_880)
  })

  it('a widow(er) benefit she was entitled to before her FRA year stays tested there, whatever her own claim at 67 does (review wf_bb2c6dec-c1c)', () => {
    // He: born 1962, never filed, dies at 65 (offset 1): her base is his full PIA, $2,500. She: born 1962,
    // 64, widowed at 65 — 24 of 84 months early → 77,160/84,000 × 2,500 = $2,296.43 → $2,296.40. She works
    // to 68 for $120,000; her own PIA is $1,200. Her FRA year is t = 3. Before FRA she is paid only the
    // widow(er) benefit, so that is what her stopgap excess, (110,000 − 66,321.65) ÷ 3 → 14,559, reaches: six
    // full months ($13,778.40), July charged $780.60 and paying $1,515.00 (floored), five more full →
    // $12,997.00 — the same whether her own claim starts that year (at 67) or never (at 70). Before the
    // fix the claim at 67 shielded $1,200 a month of it.
    const paidAtT3 = (herPia: number, herClaim: number, hisPia = 30_000): EarningsTestYears => {
      const path = pathOf(
        [
          person({ currentAge: 64, birthYear: 1962, retirementAge: 64, pia: hisPia, socialSecurityClaimAge: 67 }),
          person({ sex: 'female', currentAge: 64, birthYear: 1962, retirementAge: 68, earnedIncomeReal: 120_000, pia: herPia, socialSecurityClaimAge: herClaim }),
        ],
        [1, 50],
        5,
      )
      return tested(path)
    }
    expect(cents(paidAtT3(14_400, 67).paid[3]!)).toBe(1_299_700)
    expect(cents(paidAtT3(14_400, 70).paid[3]!)).toBe(1_299_700)
    // Her own benefit the larger ($2,000 against a widow(er) $1,500 × 0.918571 = $1,377.80): the engine
    // pays her own all year (the disclosed claim-at-FRA residual), but before FRA she was entitled only to
    // the widow(er) benefit, so eleven months of $1,377.80 are chargeable: ten full ($13,778.00), November
    // charged $781.00 against it ($596.80 left, floored to $596, beside the $622.20 of her own above it: $1,218.20),
    // December whole. Paid 10 × 622.20 + 1,218.20 + 2,000 = $9,440.20; held back $14,559.80. Before the fix: $24,000 paid,
    // nothing held back.
    const ownWins = paidAtT3(24_000, 67, 18_000)
    expect(cents(ownWins.paid[3]!)).toBe(944_020)
    expect(cents(ownWins.withheld[3]!)).toBe(1_455_980)
    expect(ownWins.fraYearAtMost[3]).toBe(1)
  })

  it('her OWN early claim stays tested in her FRA year when she is widowed too: the stopgap holds back $8,448 of it (review b9-9, E-C15)', () => {
    // The twin of the arm above, the other benefit. She: born 1962 (FRA 67), 64, her own PIA $2,400 claimed at
    // 62 → 0.70 → $1,680.00; works to 68 for $100,000. He: born 1962, PIA $1,600, never filed, dies at the end
    // of 2028 (offset 3): her widow(er) benefit starts in her FRA year at survivor FRA, his full $1,600 —
    // under her own, so her own is what she is paid. Her FRA year (t = 3) runs the stopgap:
    // floor((11/12 × 100,000 − 66,321.65) ÷ 3) = 8,448, against her own claim — early, and made years before, so
    // tested whatever the survivor year around it: five full months ($8,400), June charged $48 and paying
    // $1,632. Paid 1,632 + 6 × 1,680 = $11,712. (Exempting a widow's own claim there would pay her $20,160.)
    const s = tested(
      pathOf(
        [
          person({ sex: 'female', currentAge: 64, birthYear: 1962, retirementAge: 68, earnedIncomeReal: 100_000, pia: 28_800, socialSecurityClaimAge: 62 }),
          person({ currentAge: 64, birthYear: 1962, pia: 19_200, socialSecurityClaimAge: 67 }),
        ],
        [50, 3],
        5,
      ),
    )
    expect(cents(s.paid[3]!)).toBe(1_171_200)
    expect(cents(s.withheld[3]!)).toBe(844_800)
    expect(s.fraYearAtMost[3]).toBe(1)
  })

  it('a widow(er) benefit that STARTS in her FRA year, at survivor FRA, is never tested there — her own early claim beside it still is', () => {
    // She: born 1962 (FRA 67, survivor FRA 67), 64, her own PIA $1,000 claimed at 62 → $700.00; works to 68
    // for $150,000. He: born 1962, PIA $2,000, never filed, dies at the end of 2028 (offset 3): from 2029 —
    // her FRA year, t = 3 — she is paid his full $2,000, unreduced (her own $700 and $1,300 above it). The
    // engine prices that benefit as begun at FRA, so it is not tested there (KTD11: the disclosed claim-at-FRA
    // residual); her own claim, early and years old, is. Her stopgap excess, floor((11/12 × 150,000 −
    // 66,321.65) ÷ 3) = 23,726, reaches eleven months of her own $700 — $7,700 held back, the rest forgiven.
    // Paid 12 × 2,000 − 7,700 = $16,300. (Read as early, the widow(er) benefit would lose eleven months:
    // $22,000. Booked all as the widow(er) benefit, her own claim would vanish from the test: $0 held back.)
    const s = tested(
      pathOf(
        [
          person({ sex: 'female', currentAge: 64, birthYear: 1962, retirementAge: 68, earnedIncomeReal: 150_000, pia: 12_000, socialSecurityClaimAge: 62 }),
          person({ currentAge: 64, birthYear: 1962, pia: 24_000, socialSecurityClaimAge: 67 }),
        ],
        [50, 3],
        5,
      ),
    )
    expect(cents(s.paid[3]!)).toBe(1_630_000)
    expect(cents(s.withheld[3]!)).toBe(770_000)
    expect(s.fraYearAtMost[3]).toBe(1)
  })

  it('a claim made at 67 is never tested — the engine pays it as entitled at FRA', () => {
    const path = pathOf(
      [person({ currentAge: 67, birthYear: 1960, retirementAge: 69, earnedIncomeReal: 200_000, pia: 24_000, socialSecurityClaimAge: 67 })],
      [50],
      3,
    )
    expect(earningsTestSchedule(path)).toBe(NO_EARNINGS_TEST)
  })

  it('his claim made in his FRA year shields his wife’s spousal excess from his pay too — her own pay still charges both her benefits', () => {
    // He: born 1960 (FRA 67), 66, PIA $3,000, claims at 67 — in his FRA year (t = 1), unreduced, paid from
    // January as entitled at FRA — and works to 69 for $150,000. She: born 1964, 62, her own PIA $800 claimed
    // at 62 → $560.00; her spousal excess 50 % × 3,000 − 800 = $700 from his filing, when she is 63: 48 months early, 25 % + 12 × 5/12 % = 30 % off → $490.00. She works to 64 for $30,000: (30,000 − 24,480) ÷ 2 = 2,760 in 2026, (30,000 − 24,958.50) ÷ 2 → 2,520
    // in 2027.
    // t = 0: against her own $560 — four full months, May charged $520 and paying $40: 40 + 7 × 560 = $3,960.
    // t = 1: the family on his record is charged only in a month he is entitled before FRA (§403(b)(1)(B)),
    // and the engine prices him entitled at FRA, so his $23,726 stopgap excess reaches no month of hers. Her
    // own $2,520 takes her two benefits ($1,050 a month): January and February, March charged $420 and paying
    // $630. Paid 36,000 + 630 + 9 × 1,050 = $46,080; held back $2,520. Her crediting months: own 5 + 3, spousal 3.
    const s = tested(
      pathOf(
        [
          person({ currentAge: 66, birthYear: 1960, retirementAge: 69, earnedIncomeReal: 150_000, pia: 36_000, socialSecurityClaimAge: 67 }),
          person({ sex: 'female', currentAge: 62, birthYear: 1964, retirementAge: 64, earnedIncomeReal: 30_000, pia: 9_600, socialSecurityClaimAge: 62 }),
        ],
        [50, 50],
        3,
      ),
    )
    expect(cents(s.paid[0]!)).toBe(396_000)
    expect(cents(s.paid[1]!)).toBe(4_608_000)
    expect(cents(s.withheld[1]!)).toBe(252_000)
    expect(s.fraYearAtMost[1], 'nothing of his stopgap reaches anyone').toBe(0)
    expect(s.creditMonths).toEqual([
      { own: 0, spousal: 0, widow: 0 },
      { own: 8, spousal: 3, widow: 0 },
    ])
  })
})

describe('survivors (§403(f)(9), 404.311(b), RS 00615.320 B.2.c / .598 / .585)', () => {
  it('the deceased’s months withheld while alive raise the RIB-LIM cap from the year after their would-be FRA year: $825.00 → $866.60 (a step case)', () => {
    // He: born 1964, claimed at 62 (2026) on a PIA of $1,000 → $700.00; works ages 62–64 for $100,000, so
    // every month is held back (36 credits) — then dies at 65 (offset 3), before his FRA. She: born 1958,
    // past her FRA when widowed (71), spousal only while he lived. Her widow(er) benefit is unreduced
    // ($1,000), capped by RIB-LIM at max(82.5 % × 1,000, his "if alive" benefit): $825.00 until his
    // would-be FRA year (age 67, offset 5) is over, then max(825, 156/180 × 1,000 = $866.666 → $866.60).
    // He never receives his own credit (404.412).
    const path = pathOf(
      [
        person({ currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: 100_000, pia: 12_000, socialSecurityClaimAge: 62 }),
        person({ sex: 'female', currentAge: 68, birthYear: 1958, socialSecurityClaimAge: 62 }),
      ],
      [3, 50],
      8,
    )
    const s = tested(path)
    expect(s.creditMonths[0]).toEqual({ own: 36, spousal: 0, widow: 0 })
    for (let t = 3; t <= 5; t++) {
      expect(cents(s.paid[t]!), `year ${t}`).toBe(990_000)
      expect(Object.is(s.paid[t], owedSs(path, t)), `year ${t} is the uncredited cap`).toBe(true)
    }
    for (let t = 6; t < 8; t++) expect(cents(s.paid[t]!), `year ${t}`).toBe(1_039_920)
  })

  it('a credit that cannot lift the payable amount pays nothing more: claimed at 64 with five credits, the widow starting at 61 stays at $755.70 (a no-step case)', () => {
    // He: born 1964, claims at 64 (2028) on PIA $1,000 → $800.00; that year pays $32,480: (32,480 −
    // 24,958.50) ÷ 2 → 3,760 = four full months and $560 of May, five credits. He dies at 65 (offset 3). She: born 1968, 61
    // then: her widow(er) benefit, 72 of 84 months early → 63,480/84,000 × 1,000 = $755.71 → $755.70. The
    // cap moves from max(825, 800) = $825 to max(825, 149/180 × 1,000 = $827.70) — both above $755.70, so
    // the payable amount never moves (RS 00615.585 B.3: "No increase can be paid").
    const path = pathOf(
      [
        person({ currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: 32_480, pia: 12_000, socialSecurityClaimAge: 64 }),
        person({ sex: 'female', currentAge: 58, birthYear: 1968, socialSecurityClaimAge: 62 }),
      ],
      [3, 50],
      8,
    )
    const s = tested(path)
    expect(s.creditMonths[0]).toEqual({ own: 5, spousal: 0, widow: 0 })
    for (let t = 3; t < 8; t++) expect(cents(s.paid[t]!), `year ${t}`).toBe(906_840)
  })

  it('a widow who starts at 60 and works to 65 is tested on her own pay and credited at 62 (paid from 63) and at survivor FRA (paid from 68)', () => {
    // He: born 1962, 64, planned to claim at 67, dies at 66 (offset 2) never having filed: her base is his
    // full PIA, $1,000. She: born 1968, widowed at 60 — the benefit locks at 60: 71.5 % → $715.00. She
    // works ages 60–64 (2028–2032) for $32,480: an excess of (32,480 − 24,958.50) ÷ 2 → $3,760 a year against her own
    // benefits only.
    //  - Ages 60–62 at $715.00: five full months ($3,575), June charged $185 and paying $530 → 6 credits.
    //    Paid 530 + 6 × 715 = $4,820.
    //  - The at-62 recompute counts the 12 months before 62 (ages 60–61): 72 months early → $755.70, first
    //    paid at 63. Ages 63–64: four full ($3,022.80), May charged $737.20 and paying $18 → 5 credits.
    //    Paid 18 + 7 × 755.70 = $5,307.90.
    //  - The at-FRA recompute counts every month before survivor FRA: 3 × 6 + 2 × 5 = 28 → 56 months early →
    //    68,040/84,000 × 1,000 = $810.00, first paid the year after her FRA year (68).
    // The worker's own earnings never withheld her benefit: he died before any survivor year.
    const path = pathOf(
      [
        person({ currentAge: 64, birthYear: 1962, retirementAge: 66, earnedIncomeReal: 50_000, pia: 12_000, socialSecurityClaimAge: 67 }),
        person({ sex: 'female', currentAge: 58, birthYear: 1968, retirementAge: 65, earnedIncomeReal: 32_480, socialSecurityClaimAge: 70 }),
      ],
      [2, 50],
      12,
    )
    const s = tested(path)
    for (const t of [2, 3, 4]) expect(cents(s.paid[t]!), `age ${58 + t}`).toBe(482_000)
    for (const t of [5, 6]) expect(cents(s.paid[t]!), `age ${58 + t}`).toBe(530_790)
    for (const t of [7, 8, 9]) expect(cents(s.paid[t]!), `age ${58 + t}, retired, before the FRA recompute`).toBe(906_840)
    for (const t of [10, 11]) expect(cents(s.paid[t]!), `age ${58 + t}`).toBe(972_000)
    expect(s.creditMonths[1]).toEqual({ own: 0, spousal: 0, widow: 28 })
    // Every month held from her widow(er) benefit falls before survivor FRA: credited, on its own frame.
    for (const t of [2, 3, 4, 5, 6]) expect(s.heldBackCredit[t], `age ${58 + t}`).toBe(HELD_BACK_CREDITED)
  })

  it('a widow’s held-back months read HER survivor frame: born 1960, survivor FRA 66y8m against a retirement FRA of 67', () => {
    // A plan built in 2025. He: born 1958, 67, drawing his benefit, dies after 2025 (offset 1). She: born 1960, 65, works to
    // 68 for $60,000 and has no record of her own, so from 2026 she draws the widow(er) benefit and her own pay is
    // charged against it (§403(f)(9)), on the RETIREMENT FRA: her age-66 year is wholly before it, so the
    // months are deduction months. Their credit is the survivor benefit's, counted only before survivor FRA
    // (404.412(b)): 66y8m falls inside her age-66 year, so the run credits none of them — the year may hold
    // it — until the birth-month ask. Her age-67 year is the retirement stopgap, and holds back nothing:
    // 11/12 × 60,000 = 55,000 is under the higher amount.
    const path = pathOf(
      [
        person({ currentAge: 67, birthYear: 1958, pia: 24_000, socialSecurityClaimAge: 67 }),
        person({ sex: 'female', currentAge: 65, birthYear: 1960, retirementAge: 68, earnedIncomeReal: 60_000 }),
      ],
      [1, 50],
      3,
    )
    expect(fraMonthsForBirthYear(1960, 'survivor')).toBe(800)
    const s = tested(path)
    expect(s.withheld[0], 'married, her claim not yet made: nothing to hold back').toBe(0)
    expect(s.withheld[1]).toBeGreaterThan(0)
    expect(s.heldBackCredit[1], 'her age-66 year, against her survivor FRA').toBe(HELD_BACK_UNTIL_BIRTH_MONTH)
    expect(s.withheld[2], 'her stopgap year holds back nothing').toBe(0)
    expect(s.heldBackCredit[2], 'nothing held back, no reason').toBe(0)
    expect(s.creditMonths[1]).toEqual({ own: 0, spousal: 0, widow: 0 })
  })

  it('a survivor’s OWN credits are paid from the year after her FRA year, as a living retiree’s are: widowed at 66, $18,417.60 at 66 and 67, $19,200.00 from 68', () => {
    // She: born 1962 (FRA 67), 64, her own PIA $2,000 claimed at 62 → $1,400.00; works to 66 for $60,000:
    // (60,000 − 24,480) ÷ 2 = 17,760, and 17,520 in 2027, both > 12 × 1,400, so every month of ages 64 and 65 is held back — 24
    // crediting months. He: born 1962, PIA $1,600, planned claim at 67, dies at the end of 2027 (offset 2)
    // never having filed: her widow(er) benefit is his full PIA from 66, 12 of 84 months early → 1 − 28.5 % ×
    // 12/84 → $1,534.857 → $1,534.80. Ages 66 and 67 (her FRA year included) pay the larger of her uncredited
    // own $1,400.00 and that: $18,417.60. From 68 her own is recomputed on 60 − 24 = 36 months early →
    // 144/180 × 2,000 = $1,600.00, now the larger: $19,200.00 (§402(q)(7) at FRA; KTD11's year after, R13).
    const s = tested(
      pathOf(
        [
          person({ sex: 'female', currentAge: 64, birthYear: 1962, retirementAge: 66, earnedIncomeReal: 60_000, pia: 24_000, socialSecurityClaimAge: 62 }),
          person({ currentAge: 64, birthYear: 1962, pia: 19_200, socialSecurityClaimAge: 67 }),
        ],
        [50, 2],
        6,
      ),
    )
    expect(s.creditMonths[0]).toEqual({ own: 24, spousal: 0, widow: 0 })
    for (const t of [2, 3]) expect(cents(s.paid[t]!), `age ${64 + t}: the credit not yet in effect`).toBe(1_841_760)
    for (const t of [4, 5]) expect(cents(s.paid[t]!), `age ${64 + t}`).toBe(1_920_000)
  })

  it('a widow’s at-FRA recompute is paid from the year after her survivor-FRA YEAR: born 1961 (66y10m), ten months credited at 65, $22,164.00 through 67, $22,998.00 from 68', () => {
    // He: born 1961, PIA $2,000, never filed, dead before the plan (offset 0). She: born 1961, 65, no record of
    // her own, works at 65 for $60,000. Her widow(er) benefit from 65: 22 of 82 months early → 1 − 28.5 % ×
    // 22/82 → $1,847.07 → $1,847.00. The 17,760 excess takes nine full months ($16,623) and $1,137 of
    // October (paying $710): ten crediting months, all at 65 — certainly before her survivor FRA. Her
    // survivor FRA, 66y10m, can fall in her age-66 or her age-67 year, so the recompute, 22 − 10 = 12 months
    // early → $1,916.59 → $1,916.50, is first paid at 68: $22,164.00 at 66 and 67, $22,998.00 from 68.
    const s = tested(
      pathOf(
        [
          person({ sex: 'female', currentAge: 65, birthYear: 1961, retirementAge: 66, earnedIncomeReal: 60_000, socialSecurityClaimAge: 70 }),
          person({ currentAge: 65, birthYear: 1961, pia: 24_000, socialSecurityClaimAge: 67 }),
        ],
        [50, 0],
        5,
      ),
    )
    expect(fraMonthsForBirthYear(1961, 'survivor')).toBe(802)
    expect(cents(s.paid[0]!)).toBe(440_400) // 710 + 2 × 1,847
    expect(s.creditMonths[0]).toEqual({ own: 0, spousal: 0, widow: 10 })
    for (const t of [1, 2]) expect(cents(s.paid[t]!), `age ${65 + t}`).toBe(2_216_400)
    for (const t of [3, 4]) expect(cents(s.paid[t]!), `age ${65 + t}`).toBe(2_299_800)
  })

  it('a working widow paid the widow(er) benefit: the partial month comes off her OWN benefit first — a month her own benefit credits', () => {
    // A plan built in 2025, so both working years read 2026's amounts. He: born 1960, 65, PIA $2,000, planned claim at 67,
    // dies at the end of 2025 (offset 1) never having filed. She: born 1960 (retirement FRA 67, survivor FRA 66y8m), 65, her own PIA $1,000 claimed at 62 →
    // $700.00; works to 67 for $25,080: (25,080 − 24,480) ÷ 2 = $300 a year. Age 65: $300 of January's $700 →
    // $8,100. Age 66: her widow(er) benefit, 8 of 80 months early → 1 − 28.5 % × 8/80 → $1,943.00, is the
    // larger — her own $700 and $1,243 above it. The $300 comes off January's $1,943, her own piece first (the
    // split between one person's two benefits never reaches cash): $23,016. January is a deduction month on
    // both benefits (§403(b)(1)); the run credits her own (66 is certainly before her retirement FRA), not the
    // widow(er) benefit's (her survivor FRA can fall in her age-66 year). So the year's held-back cents read
    // as credited, and her own benefit carries two crediting months. (The cut taken off the widow(er) part
    // would read the same money as waiting on the birth month; booking her whole payment as the widow(er)
    // benefit would lose her own month.)
    const s = tested(
      pathOf(
        [
          person({ sex: 'female', currentAge: 65, birthYear: 1960, retirementAge: 67, earnedIncomeReal: 25_080, pia: 12_000, socialSecurityClaimAge: 62 }),
          person({ currentAge: 65, birthYear: 1960, pia: 24_000, socialSecurityClaimAge: 67 }),
        ],
        [50, 1],
        3,
      ),
    )
    expect(cents(s.paid[0]!)).toBe(810_000)
    expect(cents(s.paid[1]!)).toBe(2_301_600)
    expect(cents(s.withheld[1]!)).toBe(30_000)
    expect(s.heldBackCredit[1]).toBe(HELD_BACK_CREDITED)
    expect(s.creditMonths[0]).toEqual({ own: 2, spousal: 0, widow: 0 })
  })

  it('a dead worker’s earnings never withhold the widow(er) benefit, even with work planned past the death', () => {
    // He planned to work to 70 for $200,000 and claimed at 62; he dies at 66 (offset 2). Her survivor years
    // hold back nothing (404.311(b): his entitlement ended before the month of death; §403(b)(1)(B)).
    const path = pathOf(
      [
        person({ currentAge: 64, birthYear: 1962, retirementAge: 70, earnedIncomeReal: 200_000, pia: 24_000, socialSecurityClaimAge: 62 }),
        person({ sex: 'female', currentAge: 66, birthYear: 1960, socialSecurityClaimAge: 67 }),
      ],
      [2, 50],
      8,
    )
    const s = tested(path)
    expect(s.withheld[0]! + s.withheld[1]!).toBeGreaterThan(0)
    for (let t = 2; t < 8; t++) {
      expect(s.withheld[t], `survivor year ${t}`).toBe(0)
    }
  })

  it('the last year alive is a full year: a worker alive through their FRA year is charged the stopgap there (§403(f)(3))', () => {
    // Born 1960, claimed at 64, alive through 67 (dies at offset 2 from 66): age 66 is wholly before, age
    // 67 is the stopgap on the full twelve-month year's pay — the figures of the FRA-year arm above.
    const path = pathOf(
      [
        person({ currentAge: 66, birthYear: 1960, retirementAge: 70, earnedIncomeReal: 90_000, pia: 24_000, socialSecurityClaimAge: 64 }),
        person({ sex: 'female', currentAge: 60, birthYear: 1966, socialSecurityClaimAge: 67 }),
      ],
      [2, 50],
      3,
    )
    const s = tested(path)
    expect(cents(s.withheld[1]!)).toBe(539_200)
    expect(s.fraYearAtMost[1]).toBe(1)
  })
})

describe('the fast path, and nothing withheld', () => {
  it('a path with no tested year returns the one shared no-test schedule', () => {
    // Retired, or working but not yet claimed, or past FRA, or dead before work: nothing is tested.
    const retired = pathOf([person({ currentAge: 63, birthYear: 1963, pia: 24_000, socialSecurityClaimAge: 62 })], [50], 10)
    const unclaimed = pathOf([person({ currentAge: 60, birthYear: 1966, retirementAge: 64, earnedIncomeReal: 90_000, pia: 24_000, socialSecurityClaimAge: 65 })], [50], 10)
    const pastFra = pathOf([person({ currentAge: 68, birthYear: 1958, retirementAge: 72, earnedIncomeReal: 90_000, pia: 24_000, socialSecurityClaimAge: 62 })], [50], 10)
    for (const p of [retired, unclaimed, pastFra]) expect(earningsTestSchedule(p)).toBe(NO_EARNINGS_TEST)
    expect(Object.isFrozen(NO_EARNINGS_TEST)).toBe(true)
  })

  it('a worker dead before the plan is never tested, though work was planned: her would-be FRA year cannot make the path tested', () => {
    // She: born 1960, 66, PIA $3,000, planned to work to 69 for $200,000 — but dies before the plan's first
    // year (offset 0). He: born 1957, 69, past FRA all plan, claims at 69 and works to 72: never tested. He is
    // paid the widow(er) benefit on her record from year 0, and no LIVING worker is owed a benefit in a year
    // the test applies to, so the path is the shared no-test schedule. (Reading her as an earner in her
    // would-be FRA year, t = 1, would test the path on his widow(er) benefit: the year-level survivor figure
    // and her never-set start year qualify it — a tested schedule that holds back nothing, the review's E31.)
    const path = pathOf(
      [
        person({ currentAge: 69, birthYear: 1957, retirementAge: 72, earnedIncomeReal: 100_000, pia: 18_000, socialSecurityClaimAge: 69 }),
        person({ sex: 'female', currentAge: 66, birthYear: 1960, retirementAge: 69, earnedIncomeReal: 200_000, pia: 36_000, socialSecurityClaimAge: 66 }),
      ],
      [50, 0],
      10,
    )
    expect(owedSs(path, 0), 'the companion: his widow(er) benefit is paid').toBeGreaterThan(0)
    expect(earningsTestSchedule(path)).toBe(NO_EARNINGS_TEST)
  })

  it('a tested worker paid at or under 2026’s lower amount (2027’s is higher even in 2026 dollars) gets a schedule that withholds nothing, Object.is the run’s Social Security every year', () => {
    const lower = earningsTestExemptAmounts.value.lowerAnnual
    for (const pay of [0, lower, lower + 1]) {
      // lower + 1: (1) ÷ 2 floors to 0.
      const path = pathOf(
        [
          person({ currentAge: 63, birthYear: 1963, retirementAge: 67, earnedIncomeReal: pay, pia: 25_714.32, socialSecurityClaimAge: 62 }),
          person({ sex: 'female', currentAge: 63, birthYear: 1963, socialSecurityClaimAge: 62 }),
        ],
        [50, 50],
        10,
      )
      const s = tested(path)
      for (let t = 0; t < 10; t++) {
        expect(s.withheld[t]).toBe(0)
        expect(Object.is(s.paid[t], owedSs(path, t)), `pay ${pay}, year ${t}`).toBe(true)
      }
      expect(s.creditMonths.every((c) => c.own === 0 && c.spousal === 0 && c.widow === 0)).toBe(true)
    }
  })
})

describe('which printed amounts each year reads (2026’s and 2027’s, FR Docs 2025-19763 and 2026-21796)', () => {
  // One worker, PIA $2,000 claimed at 62 → $1,400.00 a month, so January absorbs each small excess whole and the
  // year's held-back figure IS the excess in whole dollars. Each pay sits between the exempt amount and 1.0241 times it
  // (or between it and the other year's), so the wrong row or the wrong year's dollars changes the figure.
  const heldBack = (p: Pick<PersonInputs, 'currentAge' | 'birthYear'>, pay: number, change: Partial<EarningsTestPath> = {}): number[] => {
    const path = pathOf([person({ ...p, retirementAge: p.currentAge + 3, earnedIncomeReal: pay, pia: 24_000, socialSecurityClaimAge: 62 })], [50], 3)
    return Array.from(tested({ ...path, ...change }).withheld, cents)
  }

  it('a plan built in 2026: $25,000 has $260 held back in 2026 and $20 a year after, 2027’s amount in 2026 dollars', () => {
    // 2026: (25,000 − 24,480) ÷ 2 = 260. From 2027 the amount is 2027's ÷ 1.0241 = $24,958.50: 41.50 ÷ 2 → 20, and 2028 holds
    // it level. (2026's row kept: 260. 2027's as printed, over $25,000: 0.)
    expect(heldBack({ currentAge: 62, birthYear: 1964 }, 25_000)).toEqual([26_000, 2_000, 2_000])
  })

  it('a plan built in 2027: $26,000 has $220 held back every year, on 2027’s amount as printed', () => {
    // $26,000 is $440 over it: 440 ÷ 2 = 220, in 2027 and, held level, after. (Brought back to 2026 dollars, $24,958.50: 520.
    // 2026's amount in 2027 dollars, 24,480 × 1.0241 = $25,069.97: 465.)
    expect(heldBack({ currentAge: 62, birthYear: 1965 }, 26_000)).toEqual([22_000, 22_000, 22_000])
  })

  it('the higher amount too: full retirement age in 2027 holds back $198 of $73,000 on a 2026 plan, $276 of $75,000 on a 2027 one', () => {
    // Born 1960, eleven pre-FRA months. The 2026 plan, its second year: 11/12 × 73,000 = 66,916.67 against 2027's amount
    // ÷ 1.0241 = $66,321.65: 595.02 ÷ 3 → 198. (2026's row: 585. 2027's as printed: 0.)
    expect(heldBack({ currentAge: 66, birthYear: 1960 }, 73_000).slice(1)).toEqual([19_800, 0])
    // The 2027 plan, its first year: 11/12 × 75,000 = 68,750, $830 over 2027's as printed: 830 ÷ 3 → 276. (In 2026
    // dollars: 809. 2026's amount in 2027 dollars, $66,730.36: 673.) At 68 nothing is tested.
    expect(heldBack({ currentAge: 67, birthYear: 1960 }, 75_000)).toEqual([27_600, 0, 0])
  })

  it('higher inflation from 2027 on lowers 2027’s amount in a 2026 plan’s dollars: one point more holds back $141, not $20', () => {
    // 2027's amount ÷ (1.0241 + 0.01) = $24,717.15: 282.85 ÷ 2 → 141. 2026's own year is untouched.
    expect(heldBack({ currentAge: 62, birthYear: 1964 }, 25_000, { priceShift: priceShiftFor(0.01, 2026, undefined) })).toEqual([26_000, 14_100, 14_100])
  })

  it('a run with no calendar reads 2026’s amounts as printed in every year', () => {
    // The same $25,000: 260 every year, never 2027's 20. The higher one, at 67: (66,916.67 − 65,160) ÷ 3 = 585.56 → 585.
    const noCalendar = { startCalendarYear: undefined, priceShift: 0 } as const
    expect(heldBack({ currentAge: 62, birthYear: 1964 }, 25_000, noCalendar)).toEqual([26_000, 26_000, 26_000])
    expect(heldBack({ currentAge: 66, birthYear: 1960 }, 73_000, noCalendar).slice(1)).toEqual([58_500, 0])
  })
})

describe('the producer over a seeded population (every path, every year)', () => {
  // Couples (nine in ten) and singles, ages 52–72, PIAs $0–$48,000 (a quarter $0), claims 62–70, pay $0–
  // $160,000 (a fifth at or under the lower amount), working 0–8 more years, deaths anywhere 0–30 (wider
  // than the sampled deaths on purpose: the laws below hold on the whole input domain).
  const rand = mulberry32(20261027)
  const int = (lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1))
  const someone = (sex: 'male' | 'female'): PersonInputs => {
    const currentAge = int(52, 72)
    return person({
      sex,
      currentAge,
      birthYear: 2026 - currentAge,
      retirementAge: currentAge + int(0, 8),
      earnedIncomeReal: rand() < 0.2 ? int(0, 24_000) : int(25_000, 160_000),
      pia: rand() < 0.25 ? 0 : int(100_000, 4_800_000) / 100,
      socialSecurityClaimAge: int(62, 70),
    })
  }
  const HORIZON = 30
  const PATHS = Array.from({ length: 1_200 }, () => {
    const people = rand() < 0.9 ? [someone('male'), someone('female')] : [someone('female')]
    return pathOf(people, people.map(() => int(0, 30)), HORIZON)
  })

  it('pays owed less withheld; withholds only in a tested working year; credits never exceed a benefit’s months early; and with no credit, every year is Object.is the run', () => {
    const reach = {
      tested: 0,
      untested: 0,
      withheldYears: 0,
      survivorWithheld: 0,
      atMostYears: 0,
      credited: 0,
      identityYears: 0,
      reasonCredited: 0,
      reasonUntilBirthMonth: 0,
      reasonPastFra: 0,
    }
    for (const path of PATHS) {
      const s = earningsTestSchedule(path)
      if (!s.tested) {
        reach.untested++
        continue
      }
      reach.tested++
      const credited = s.creditMonths.some((c) => c.own + c.spousal + c.widow > 0)
      if (credited) reach.credited++
      for (let t = 0; t < HORIZON; t++) {
        const owed = owedSs(path, t)
        expect(s.withheld[t]).toBeGreaterThanOrEqual(0)
        expect(s.paid[t]).toBeGreaterThanOrEqual(0)
        expect(Number.isInteger(cents(s.withheld[t]!)) && Number.isFinite(s.paid[t]!)).toBe(true)
        const working = path.people.some((p, i) => t < path.deathOffsets[i]! && t < p.retirementAge - p.currentAge)
        if (s.withheld[t]! > 0) {
          reach.withheldYears++
          expect(working, 'only a working year withholds').toBe(true)
          if (path.deathOffsets.some((d) => t >= d)) reach.survivorWithheld++
        }
        if (s.fraYearAtMost[t]) reach.atMostYears++
        // The held-back reasons (the money picture's words): a reason exactly where something is held back;
        // "past FRA" only where someone living is past an FRA year (the survivor FRA's year, the earlier of the
        // two frames, so the widow(er) benefit's own frame is inside it); the stopgap's year reads "until the
        // birth month" unless someone is — its months on a payee past FRA read that reason instead (E-C1); and
        // "credited" only on a path whose months count.
        const why = s.heldBackCredit[t]!
        expect(why !== 0, `year ${t}: a reason iff something is held back`).toBe(cents(s.withheld[t]!) > 0)
        const somebodyPastFra = path.people.some(
          (p, i) => t < path.deathOffsets[i]! && p.currentAge + t > Math.ceil(fraMonthsForBirthYear(p.birthYear, 'survivor') / 12),
        )
        if (why & HELD_BACK_PAST_FRA) expect(somebodyPastFra, `year ${t}: "past FRA" with nobody past it`).toBe(true)
        if (s.fraYearAtMost[t]) {
          const stopgapReasons = somebodyPastFra ? HELD_BACK_UNTIL_BIRTH_MONTH | HELD_BACK_PAST_FRA : HELD_BACK_UNTIL_BIRTH_MONTH
          expect(why & stopgapReasons, `year ${t}: the stopgap`).not.toBe(0)
        }
        if (!credited) expect(why & HELD_BACK_CREDITED, `year ${t}: nothing on this path is credited`).toBe(0)
        if (why & HELD_BACK_CREDITED) reach.reasonCredited++
        if (why & HELD_BACK_UNTIL_BIRTH_MONTH) reach.reasonUntilBirthMonth++
        if (why & HELD_BACK_PAST_FRA) reach.reasonPastFra++
        if (!credited) {
          // No credit anywhere on the path: the year pays exactly what is owed less what was held back,
          // and a year with nothing held back is the run's own float.
          expect(cents(s.paid[t]! + s.withheld[t]!)).toBe(cents(owed))
          if (s.withheld[t] === 0) {
            expect(Object.is(s.paid[t], owed), `year ${t}: ${JSON.stringify(path.people)}`).toBe(true)
            reach.identityYears++
          }
        }
      }
      path.people.forEach((p, i) => {
        const early = fraMonthsForBirthYear(p.birthYear, 'retirement') - p.socialSecurityClaimAge * 12
        expect(s.creditMonths[i]!.own).toBeLessThanOrEqual(Math.max(0, early))
        expect(s.creditMonths[i]!.spousal).toBeLessThanOrEqual(Math.max(0, early))
      })
    }
    for (const [branch, count] of Object.entries(reach)) expect(count, `the population reaches '${branch}'`).toBeGreaterThan(20)
  })

  it('reads the record, never the list: every couple reversed (people and deaths) pays and holds back the same cents every year, with the credits swapped', () => {
    // §403(f)(1) / 404.434(b) charge the record holder's excess first whoever was typed first. Equal PIAs are
    // skipped: there "higher earner" ties to the first person by design (neither holds a spousal excess, so
    // the tie moves nothing today, but it is a tie-break, not the law this arm pins).
    let compared = 0
    for (const path of PATHS) {
      if (path.people.length !== 2 || path.people[0]!.pia === path.people[1]!.pia) continue
      const a = earningsTestSchedule(path)
      const b = earningsTestSchedule(pathOf([path.people[1]!, path.people[0]!], [path.deathOffsets[1]!, path.deathOffsets[0]!], HORIZON))
      expect(b.tested, `couple ${JSON.stringify(path.people)}`).toBe(a.tested)
      if (!a.tested || !b.tested) continue
      compared++
      for (let t = 0; t < HORIZON; t++) {
        const at = `year ${t}: ${JSON.stringify(path.people)}`
        expect(cents(b.paid[t]!), at).toBe(cents(a.paid[t]!))
        expect(cents(b.withheld[t]!), at).toBe(cents(a.withheld[t]!))
        expect([b.heldBackCredit[t], b.fraYearAtMost[t]], at).toEqual([a.heldBackCredit[t], a.fraYearAtMost[t]])
      }
      expect([b.creditMonths[1], b.creditMonths[0]], JSON.stringify(path.people)).toEqual(a.creditMonths)
    }
    expect(compared, 'tested couples compared').toBeGreaterThan(200)
  })
})

describe('socialSecurityPaid — the one read U5 makes', () => {
  it('pays the composed figure on an untested path, the schedule’s on a tested one, and throws past the horizon', () => {
    const working = pathOf(
      [person({ currentAge: 63, birthYear: 1963, retirementAge: 67, earnedIncomeReal: 60_000, pia: 24_000, socialSecurityClaimAge: 62 })],
      [50],
      3,
    )
    const s = tested(working)
    expect(socialSecurityPaid(s, 1, 99)).toBe(s.paid[1])
    expect(socialSecurityPaid(NO_EARNINGS_TEST, 40, 1_234.5)).toBe(1_234.5)
    for (const t of [3, -1, 1.5]) expect(() => socialSecurityPaid(s, t, 0), `t ${t}`).toThrow(/outside the schedule's horizon/)
  })
})

describe('errors fail loud', () => {
  const good = (): EarningsTestPath =>
    pathOf([person({ currentAge: 63, birthYear: 1963, retirementAge: 67, earnedIncomeReal: 60_000, pia: 24_000, socialSecurityClaimAge: 62 })], [50], 5)

  it('a non-finite, negative or over-cap wage throws', () => {
    for (const w of [Number.NaN, Number.POSITIVE_INFINITY, -1, 2e12]) {
      const p = good()
      const offsets = [{ ...p.offsets[0]!, earnedIncomeReal: w }]
      expect(() => earningsTestSchedule({ ...p, offsets, pretaxPremium: undefined }), `wage ${w}`).toThrow(/wages must be finite/)
    }
  })

  it('a non-finite or negative benefit throws, and so does a benefit that is not twelve whole monthly cents', () => {
    for (const b of [Number.NaN, -1]) {
      const p = good()
      expect(() => earningsTestSchedule({ ...p, offsets: [{ ...p.offsets[0]!, socialSecurityReal: b }] }), `benefit ${b}`).toThrow(/must be finite/)
    }
    const p = good()
    expect(() => earningsTestSchedule({ ...p, offsets: [{ ...p.offsets[0]!, socialSecurityReal: 20_000.01 }] })).toThrow(/twelve whole monthly cents/)
  })

  it('misaligned inputs, a fractional death offset and a bad horizon throw', () => {
    const p = good()
    expect(() => earningsTestSchedule({ ...p, deathOffsets: [50, 50], pretaxPremium: undefined })).toThrow(/index-aligned/)
    expect(() => earningsTestSchedule({ ...p, deathOffsets: [2.5], pretaxPremium: undefined })).toThrow(/whole year/)
    expect(() => earningsTestSchedule({ ...p, horizonYears: -1, pretaxPremium: undefined })).toThrow(/horizonYears/)
    expect(() => earningsTestSchedule({ ...p, horizonYears: 1.5, pretaxPremium: undefined })).toThrow(/horizonYears/)
  })

  it('a first year that is not a whole calendar year throws, never the oldest amounts', () => {
    for (const startCalendarYear of [Number.NaN, 2026.5]) {
      expect(() => earningsTestSchedule({ ...good(), startCalendarYear, pretaxPremium: undefined }), `${startCalendarYear}`).toThrow(/integer calendar year/)
    }
  })
})
