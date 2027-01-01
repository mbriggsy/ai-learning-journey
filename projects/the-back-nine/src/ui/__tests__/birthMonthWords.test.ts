/** Where the app says a claim year is counted whole, and where that line goes once the birth month is in. */
import { describe, expect, it } from 'vitest'
import type { LedgerYearRow } from '@shared/model'
import type { PairDraft, ScenarioDraft } from '@store/memoryModel'
import { firstCheckYear } from '@engine/birthMonth'
import { workingYearsRowsByYear } from '@engine/constants'
import { householdBenefits } from '@engine/socialSecurityBenefit'
import { earningsTestSchedule } from '@engine/earningsTest'
import { cashTermsForYear, personOffsetsFor } from '@engine/simulate'
import { buildSpineParams, missingRequiredFacts } from '@intake/intakeMap'
import { planForOne } from '@intake/planForOne'
import { claimYearNotes } from '../birthMonthWords'
import { DEV_SEEDS } from '../devSeeds'
import { blankMonthLine, claimPeople } from '../screens/retirement/socialSecurityView'
import { buildPerson, personFormFrom } from '../screens/profile/drawers/familyFields'
import { familyView } from '../screens/profile/profileView'
import { headlineAnswer } from '../screens/tax/__tests__/fixtures'
import { claimsAhead, tableRunFor } from '../workbench/tableRun'

const plan: ScenarioDraft = DEV_SEEDS.retired
const withMonths = (a?: number, b?: number): ScenarioDraft => ({
  ...plan,
  people: [
    { ...plan.people[0], ...(a === undefined ? {} : { birthMonth: a }) },
    { ...plan.people[1], ...(b === undefined ? {} : { birthMonth: b }) },
  ],
})
const line = (d: ScenarioDraft) => blankMonthLine(claimPeople(d))
const names = plan.people.map((p) => p.name)

describe('the line on a claim year counted whole', () => {
  it('Social Security: one line for both, one for whoever is blank, none with both in', () => {
    expect(line(plan)).toEqual(['B9 counts a full first year of Social Security until you add both birth months, under Profile → Family.'])
    expect(line(withMonths(6))).toEqual([`B9 counts a full first year of Social Security until you add ${names[1]}’s birth month, under Profile → Family.`])
    expect(line(withMonths(6, 12))).toEqual([])
    // Already collecting before the plan: their first year is not in it.
    const older = { ...plan, people: plan.people.map((p) => ({ ...p, currentAge: p.socialSecurityClaimAge! + 1 })) } as unknown as ScenarioDraft
    expect(line(older)).toEqual([])
  })

  it('Cash Flows: the claim year’s own note, off the run’s people; with the month in, when the first payment comes', () => {
    const notes = (d: ScenarioDraft) => {
      const run = tableRunFor(headlineAnswer(d))
      if (run.kind !== 'run') throw new Error(run.kind)
      const { meta } = run
      const claims = meta.claims!
      return claims.map((c) => claimYearNotes(meta, { t: c.t, alive: [true, true] } as unknown as LedgerYearRow, []))
    }
    const claimYear = plan.people.map((p) => p.birthYear! + p.socialSecurityClaimAge!)
    expect(notes(plan)[0]![0]).toContain('B9 counts a full first year of Social Security until you add')
    const filled = notes(withMonths(6, 12)).flat()
    expect(filled).toContain(`${names[0]}’s Social Security starts to pay in July ${claimYear[0]}.`)
    expect(filled).toContain(`${names[1]}’s Social Security starts to pay in January ${claimYear[1]! + 1}.`)
  })
})

describe('the line on a spousal part that starts after a benefit already paid', () => {
  // Alex files at 67, and could from 62, this year. Sam's record is under half of Alex's, and Sam started at 62, before the plan.
  const alex = { birthYear: 1964, currentAge: 62, pia: 36_000, socialSecurityClaimAge: 67 }
  const sam = { birthYear: 1961, currentAge: 65, pia: 6_000, socialSecurityClaimAge: 62 }
  const couple = (hers: object = {}, his: object = {}): ScenarioDraft => ({ ...plan, people: [{ ...plan.people[0], ...alex, ...his }, { ...plan.people[1], ...sam, ...hers }] }) as ScenarioDraft
  const SPOUSAL = `While ${names[1]}’s birth month is blank, B9 can count ${names[1]}’s spousal benefit a little too high or too low. Add the month under Profile → Family.`
  const has = (hers: object = {}, his: object = {}) => line(couple(hers, his)).includes(SPOUSAL)
  const born = (birthYear: number) => ({ birthYear, currentAge: 2026 - birthYear })

  it('prints beside the other one’s own line, and goes once the month is in', () => {
    expect(line(couple())).toEqual([`B9 counts a full first year of Social Security until you add ${names[0]}’s birth month, under Profile → Family.`, SPOUSAL])
    expect(line(couple({ birthMonth: 6 }, { birthMonth: 6 }))).toEqual([])
    expect(line(couple({}, { birthMonth: 6 }))).toEqual([SPOUSAL])
  })

  it('stays away just outside each edge', () => {
    // Born in 1959, full retirement age is 66 and 10 months: October 2026 at the latest. Born in 1958 it is 66 and 8 months: August 2025.
    expect([has(born(1959)), has(born(1958))]).toEqual([true, false])
    // Filing at 62 is owed from the month after the birthday: September 2026 for August, October for September.
    expect([has(born(1959), { birthMonth: 8 }), has(born(1959), { birthMonth: 9 })]).toEqual([true, false])
    expect([has({ socialSecurityClaimAge: 64 }), has({ socialSecurityClaimAge: 65 })], 'her own first year is in the plan: the other line speaks').toEqual([true, false])
    expect([has({ pia: 17_000 }), has({ pia: 18_000 })], 'half of his: no spousal part').toEqual([true, false])
  })

  it('prints exactly where some month moves what the engine pays', () => {
    const part = (birthYear: number, his: number | undefined, hers?: number) =>
      householdBenefits([{ piaAnnual: 36_000, claimAge: 62, birthYear: 1964, ...(his === undefined ? {} : { birthMonth: his }) }, { piaAnnual: 6_000, claimAge: 62, birthYear, ...(hers === undefined ? {} : { birthMonth: hers }) }])[1]!.spousalExcessAnnual
    const months = Array.from({ length: 12 }, (_, k) => k + 1)
    for (let birthYear = 1955; birthYear <= 1963; birthYear++) {
      for (const his of [undefined, ...months]) {
        const moves = months.some((hers) => part(birthYear, his, hers) !== part(birthYear, his))
        expect(has(born(birthYear), his === undefined ? {} : { birthMonth: his }), `born ${birthYear}, beside month ${his}`).toBe(moves)
      }
    }
  })
})

describe('the same line where both started before the plan', () => {
  // Sam's smaller record started at 62, in 2023. Alex's larger one started at 64, in 2025: the spousal part began then, cut for life.
  const alex = { birthYear: 1961, currentAge: 65, pia: 36_000, socialSecurityClaimAge: 64 }
  const sam = { birthYear: 1961, currentAge: 65, pia: 6_000, socialSecurityClaimAge: 62 }
  const lines = (hers: object = {}, his: object = {}): string[] => line({ ...plan, people: [{ ...plan.people[0], ...alex, ...his }, { ...plan.people[1], ...sam, ...hers }] } as ScenarioDraft)
  const SPOUSAL = `While ${names[1]}’s birth month is blank, B9 can count ${names[1]}’s spousal benefit a little too high or too low. Add the month under Profile → Family.`

  it('one line, about Sam alone', () => {
    expect(lines()).toEqual([SPOUSAL])
    expect(lines({}, { birthMonth: 6 }), 'Alex’s month moves nothing here').toEqual([SPOUSAL])
  })

  it('none once one of the two has passed, whichever it is: a plan for one has no spousal benefit', () => {
    const couple = { ...plan, people: [{ ...plan.people[0], ...alex }, { ...plan.people[1], ...sam }] } as PairDraft
    for (const personIndex of [0, 1] as const) expect(line(planForOne({ ...couple, passed: { personIndex, year: 2025, started: true } })), `person ${personIndex} passed`).toEqual([])
  })

  it('none just outside each edge', () => {
    expect(lines({ birthMonth: 6 }, { birthMonth: 6 }), 'both months typed').toEqual([])
    expect(lines({ socialSecurityClaimAge: 64 }), 'both started in the same year').toEqual([])
    expect(lines({ socialSecurityClaimAge: 64 }, { socialSecurityClaimAge: 63 }), 'the larger record started first').toEqual([])
    expect([lines({ pia: 17_990 }), lines({ pia: 18_000 })], 'half of the larger record: no spousal part').toEqual([[SPOUSAL], []])
    // Sam born in 1958: full retirement age is 66 and 8 months, reached in August 2025 at the latest.
    const older = { birthYear: 1958, currentAge: 68 }
    expect([lines(older, { birthMonth: 8 }), lines(older, { birthMonth: 9 })], 'Alex files in August, or in September').toEqual([[], []])
    expect([lines(older, { birthMonth: 7 }), lines(older)], 'in July, or with Alex’s month blank').toEqual([[SPOUSAL], [SPOUSAL]])
  })

  it('prints exactly where some month moves what the engine pays, apart from the one month a claim at 62 always moves', () => {
    const months = Array.from({ length: 12 }, (_, k) => k + 1)
    let printed = 0
    let silent = 0
    for (let birthYear = 1955; birthYear <= 1963; birthYear++) {
      const currentAge = 2026 - birthYear
      for (const herClaim of [62, 63, 65, 67]) {
        for (const hisYear of [2022, 2023, 2024, 2025]) {
          // Alex's claim comes in `hisYear`; both started before 2026.
          if (herClaim >= currentAge) continue
          for (const [hisClaim, his] of [62, 64].flatMap((c) => [undefined, ...months].map((m) => [c, m] as const))) {
            const alexThen = { birthYear: hisYear - hisClaim, currentAge: 2026 - hisYear + hisClaim, socialSecurityClaimAge: hisClaim, ...(his === undefined ? {} : { birthMonth: his }) }
            const part = (hers?: number) =>
              householdBenefits([{ piaAnnual: 36_000, claimAge: hisClaim, ...alexThen }, { piaAnnual: 6_000, claimAge: herClaim, birthYear, ...(hers === undefined ? {} : { birthMonth: hers }) }])[1]!.spousalExcessAnnual
            // At 62 any month typed moves the part by one, since a claim is then owed a month later: there the line needs Alex to start later too.
            const later = hisYear > birthYear + herClaim || (hisYear === birthYear + herClaim && his !== undefined && (hisClaim === 62 || his > 1))
            const moves = (herClaim > 62 || later) && months.some((hers) => part(hers) !== part())
            const got = lines({ birthYear, currentAge, socialSecurityClaimAge: herClaim }, alexThen)
            expect(got, `Sam born ${birthYear}, started at ${herClaim}; Alex started at ${hisClaim} in ${hisYear}, month ${his}`).toEqual(moves ? [SPOUSAL] : [])
            if (moves) printed++
            else silent++
          }
        }
      }
    }
    expect([printed > 100, silent > 100]).toEqual([true, true])
  })
})

describe('a claim ahead', () => {
  const people = (over: readonly object[]) => buildSpineParams(withMonths(6, 3))!.people.map((p, i) => ({ ...p, ...over[i] }))
  it('someone with no record of their own is paid only once the other files too', () => {
    const [him, her] = claimsAhead(people([{ currentAge: 66, pia: 36_000, socialSecurityClaimAge: 70 }, { currentAge: 65, pia: 0, socialSecurityClaimAge: 66 }]), 2026, 0, undefined)
    expect(him!.start).toMatchObject({ checkYear: 2030, checkMonth: 7 })
    expect(her).toMatchObject({ t: 4, start: { checkYear: 2030, checkMonth: 7 } })
  })
  it('a claim before full retirement age by someone still working: pay can hold it back, and the note says so', () => {
    const [claim] = claimsAhead(people([{ currentAge: 61, retirementAge: 67, earnedIncomeReal: 150_000, socialSecurityClaimAge: 62 }, {}]), 2026, 0, undefined)
    expect(claim!.start).toMatchObject({ checkYear: 2027, checkMonth: 8, payCanHold: true })
  })
  it('a claim at the birthday someone stops work can’t be held back: their pay ends before the first month it covers', () => {
    const at = (stopYearMonths: number) =>
      claimsAhead(people([{ currentAge: 61, retirementAge: 62, stopYearMonths, earnedIncomeReal: 150_000, socialSecurityClaimAge: 62 }, {}]), 2026, 0, undefined)[0]!.start!.payCanHold
    expect([at(6), at(7)]).toEqual([false, true])
  })
})

describe('whether pay can hold back a first payment', () => {
  // Alex was born in 1968: full retirement age 67, reached in the birthday month of 2035. The plan starts in 2026.
  const alex = { birthYear: 1968, currentAge: 58, birthMonth: 6, pia: 36_000, retirementAge: 72, earnedIncomeReal: 150_000 }
  const base = buildSpineParams(plan)!.people
  const pair = (a: object, b: object) => claimsAhead([{ ...base[0]!, ...a }, { ...base[1]!, ...b }], 2026, 0, undefined)
  // Sam has a record of the same size, so no spousal part, and does not work.
  const sam = { birthYear: 1964, currentAge: 62, birthMonth: 3, pia: 36_000, retirementAge: 62, earnedIncomeReal: 0, socialSecurityClaimAge: 70 }
  const held = (claimAge: number, over: object = {}) => pair({ ...alex, socialSecurityClaimAge: claimAge, ...over }, sam)[0]!.start

  // Pay between the two exempt amounts: over the one before the full-retirement-age year, under the one in it.
  const exempts = workingYearsRowsByYear.map((r) => r.exemptAmounts.value)
  const between = Math.round((Math.max(...exempts.map((e) => e.lowerAnnual)) + Math.min(...exempts.map((e) => e.higherAnnual))) / 2)

  it('at full retirement age it can’t, on the pay of someone still working; a year before, and at 62, it can', () => {
    expect(held(67)).toMatchObject({ checkYear: 2035, checkMonth: 7, payCanHold: false })
    expect(held(66)).toMatchObject({ checkYear: 2034, checkMonth: 7, payCanHold: true })
    expect(held(62)).toMatchObject({ checkYear: 2030, checkMonth: 8, payCanHold: true })
    expect(held(66, { retirementAge: 66 }), 'no pay from January of that year').toMatchObject({ payCanHold: false })
  })

  it('the note at full retirement age is the plain one', () => {
    const run = tableRunFor(headlineAnswer(plan))
    if (run.kind !== 'run') throw new Error(run.kind)
    const note = (claimAge: number) => {
      const claims = pair({ ...alex, socialSecurityClaimAge: claimAge }, sam)
      return claimYearNotes({ ...run.meta, claims }, { t: claims[0]!.t, alive: [true, true] } as unknown as LedgerYearRow, [])[0]
    }
    expect(note(67)).toBe(`${names[0]}’s Social Security starts to pay in July 2035.`)
    expect(note(66)).toBe(`${names[0]}’s Social Security can start to pay in July 2034. Pay from work can hold back some or all of it.`)
  })

  it('a December claim in the last working year: its one check comes in January, and pay can hold it', () => {
    // 65 in December 2033, the last year of work: December's payment is January 2034's check.
    expect(held(65, { birthMonth: 12, retirementAge: 66 })).toMatchObject({ checkYear: 2034, checkMonth: 1, payCanHold: true })
  })

  it('a spousal part held by the other one’s pay, until the month the OTHER one reaches full retirement age', () => {
    // Sam has no record: her part starts once both have claimed, in June 2035, long past her own full retirement age.
    const part = (alexBorn: number, pay = alex.earnedIncomeReal, samClaims = 70) => pair({ ...alex, birthMonth: alexBorn, socialSecurityClaimAge: 62, earnedIncomeReal: pay }, { ...sam, birthYear: 1965, currentAge: 61, birthMonth: 6, pia: 0, socialSecurityClaimAge: samClaims })[1]!.start
    expect(part(7), 'Alex reaches it in July 2035, a month after').toMatchObject({ checkYear: 2035, checkMonth: 7, payCanHold: true })
    expect(part(6), 'Alex reaches it that very month').toMatchObject({ checkYear: 2035, checkMonth: 7, payCanHold: false })
    // Pay between the two exempt amounts is under the one for the year Alex reaches it, and over the one for the year before.
    expect(part(7, between), 'the year Alex reaches it').toMatchObject({ checkYear: 2035, checkMonth: 7, payCanHold: false })
    expect(part(7, between, 69), 'the year before').toMatchObject({ checkYear: 2034, checkMonth: 7, payCanHold: true })
  })

  it('a spousal part that starts later: the other one’s pay can’t hold back her own benefit before it', () => {
    // Sam's own small benefit starts in March 2027 at 63; Alex claims at 66, in 2034.
    const [, own] = pair({ ...alex, socialSecurityClaimAge: 66 }, { ...sam, pia: 6_000, socialSecurityClaimAge: 63 })
    expect(own!.start).toMatchObject({ checkYear: 2027, checkMonth: 4, payCanHold: false })
  })

  it('a full retirement age with odd months: born in 1959 it is 66 and 10 months', () => {
    // Alex, born December 1959, claimed at 66 and works: full retirement age comes in October 2026.
    const worker = { ...alex, birthYear: 1959, currentAge: 67, birthMonth: 12, socialSecurityClaimAge: 66, retirementAge: 70 }
    const part = (samBorn: number) => pair(worker, { ...sam, birthYear: 1959, currentAge: 67, birthMonth: samBorn, pia: 0, socialSecurityClaimAge: 67 }).find((c) => c.person === 1)!.start
    expect(part(9), 'September 2026, a month before').toMatchObject({ checkYear: 2026, checkMonth: 10, payCanHold: true })
    expect(part(10), 'October 2026').toMatchObject({ checkYear: 2026, checkMonth: 11, payCanHold: false })
    // Their own claim at 67 comes two months after it.
    expect(pair({ ...worker, socialSecurityClaimAge: 67 }, sam)[0]!.start).toMatchObject({ checkYear: 2027, checkMonth: 1, payCanHold: false })
  })

  it('premiums taken from pay before tax are out of the pay that can hold it back, as they are in the run', () => {
    const people = [{ ...base[0]!, ...alex, socialSecurityClaimAge: 66, earnedIncomeReal: between }, { ...base[1]!, ...sam }]
    const canHold = (premium: number) => claimsAhead(people, 2026, 0, { byPerson: [Array<number>(20).fill(premium), []], survivorShare: 0.75, wholeFrom: Infinity })[0]!.start!.payCanHold
    expect(canHold(0)).toBe(true)
    expect(canHold(between - 1_000), '$1,000 of pay left to count').toBe(false)
  })

  it.each([
    ['high enough to hold back every check', 1_500_000, 200],
    ['between the two exempt amounts', between, 200],
    ['under both: never', 20_000, 0],
  ] as const)('says what the run does: the first check is held exactly where the note says it can be, on pay %s', (_name, pay, atLeast) => {
    let can = 0
    let cannot = 0
    for (let birthYear = 1958; birthYear <= 1966; birthYear++) {
      const currentAge = 2026 - birthYear
      for (let birthMonth = 1; birthMonth <= 12; birthMonth++) {
        for (let socialSecurityClaimAge = Math.max(62, currentAge); socialSecurityClaimAge <= 70; socialSecurityClaimAge++) {
          for (const retirementAge of [socialSecurityClaimAge, socialSecurityClaimAge + 1, 72]) {
            const people = [{ ...base[0]!, birthYear, currentAge, birthMonth, socialSecurityClaimAge, retirementAge, pia: 36_000, earnedIncomeReal: pay }]
            const { offsets, higherClaimOffset } = personOffsetsFor(people)
            const run = earningsTestSchedule({ people, offsets, deathOffsets: [30], higherClaimOffset, horizonYears: 30, priceShift: 0, startCalendarYear: 2026, pretaxPremium: undefined })
            const heldBack = run.tested && run.withheld[firstCheckYear(offsets[0]!.ownStart!)]! > 0
            expect(claimsAhead(people, 2026, 0, undefined)[0]!.start!.payCanHold, `${birthYear}-${birthMonth}, claims at ${socialSecurityClaimAge}, stops at ${retirementAge}`).toBe(heldBack)
            if (heldBack) can++
            else cannot++
          }
        }
      }
    }
    expect(can, 'held').toBeGreaterThanOrEqual(atLeast)
    if (atLeast === 0) expect(can).toBe(0)
    expect(cannot, 'not held').toBeGreaterThan(200)
  })
})

describe('the box on the person’s card', () => {
  it('a month is saved, shown on the card, and never still needed; cleared, it leaves no key', () => {
    expect(missingRequiredFacts(plan)).toEqual([])
    const seed = personFormFrom(plan, 0)
    const added = buildPerson(plan, 0, seed, { ...seed, birthMonth: 6 })
    if (!added.ok) throw new Error('refused')
    expect(added.draft.people[0].birthMonth).toBe(6)
    const p = plan.people[0]
    expect(familyView(added.draft).cards[0]!.rows[0]!.value).toBe(`June ${p.birthYear} (${p.currentAge} in ${p.birthYear! + p.currentAge!})`)
    const again = personFormFrom(added.draft, 0)
    const cleared = buildPerson(added.draft, 0, again, { ...again, birthMonth: undefined })
    if (!cleared.ok) throw new Error('refused')
    expect(cleared.draft.people[0]).not.toHaveProperty('birthMonth')
    expect(cleared.draft).toEqual(plan)
  })
})

describe('with a Social Security cut in the plan', () => {
  it('the cut and the short first year both count', () => {
    // One of them alone holds a record: $3,000 a month at 67, cut by 20% to $2,400. A June birthday: six checks that year.
    const alone = (d: ScenarioDraft): ScenarioDraft => ({ ...d, people: [{ ...d.people[0], pia: 36_000, socialSecurityClaimAge: 67 }, { ...d.people[1], pia: 0, socialSecurityClaimAge: 70 }] })
    const paid = (d: ScenarioDraft): number => {
      const params = buildSpineParams(alone(d))!
      const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
      return cashTermsForYear(offsets[0]!.claim, params, offsets, [90, 90], higherClaimOffset).ss
    }
    expect(paid({ ...withMonths(6), socialSecurityCutPct: 20 })).toBe(14_400)
    expect(paid({ ...plan, socialSecurityCutPct: 20 })).toBe(28_800)
    expect(paid(withMonths(6))).toBe(18_000)
  })
})
