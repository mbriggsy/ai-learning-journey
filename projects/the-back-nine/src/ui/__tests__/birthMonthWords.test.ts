/** Where the app says a claim year is counted whole, and where that line goes once the birth month is in. */
import { describe, expect, it } from 'vitest'
import type { LedgerYearRow } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { cashTermsForYear, personOffsetsFor } from '@engine/simulate'
import { buildSpineParams, missingRequiredFacts } from '@intake/intakeMap'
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
      return claims.map((c) => claimYearNotes(meta, { t: c.t, alive: [true, true] } as unknown as LedgerYearRow))
    }
    const claimYear = plan.people.map((p) => p.birthYear! + p.socialSecurityClaimAge!)
    expect(notes(plan)[0]![0]).toContain('B9 counts a full first year of Social Security until you add')
    const filled = notes(withMonths(6, 12)).flat()
    expect(filled).toContain(`${names[0]}’s Social Security starts to pay in July ${claimYear[0]}.`)
    expect(filled).toContain(`${names[1]}’s Social Security starts to pay in January ${claimYear[1]! + 1}.`)
  })
})

describe('a claim ahead', () => {
  const people = (over: readonly object[]) => buildSpineParams(withMonths(6, 3))!.people.map((p, i) => ({ ...p, ...over[i] }))
  it('someone with no record of their own is paid only once the other files too', () => {
    const [him, her] = claimsAhead(people([{ currentAge: 66, pia: 36_000, socialSecurityClaimAge: 70 }, { currentAge: 65, pia: 0, socialSecurityClaimAge: 66 }]), 2026)
    expect(him!.start).toMatchObject({ checkYear: 2030, checkMonth: 7 })
    expect(her).toMatchObject({ t: 4, start: { checkYear: 2030, checkMonth: 7 } })
  })
  it('a claim before full retirement age by someone still working: pay can hold it back, and the note says so', () => {
    const [claim] = claimsAhead(people([{ currentAge: 61, retirementAge: 67, earnedIncomeReal: 150_000, socialSecurityClaimAge: 62 }, {}]), 2026)
    expect(claim!.start).toMatchObject({ checkYear: 2027, checkMonth: 8, payCanHold: true })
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
