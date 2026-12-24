// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { undoPassed } from '@shared/passed'
import type { EnteredAccount, LongTermCareEntryV25, MedicareExtrasEntryV3, PassedRecordV49, PreMedicareCoverV39 } from '@shared/model'
import type { PairDraft, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { FOR_TWO } from '../../__tests__/forTwoWords'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import type { DrawerTarget } from '../../profileView'

/**
 * Goals' drawers (and Your heirs) once one of the two has passed, in both orders: Alex, first, or Sam, second. Every figure is
 * the one left's own, worked by hand here, and the late one's stored answers come through every Save as they were.
 */
afterEach(cleanup)

const mark = (d: ScenarioDraft, personIndex: 0 | 1, more: Partial<PassedRecordV49> = {}): ScenarioDraft => ({ ...d, passed: { personIndex, year: 2026, started: false, ...more } })
/** The two people with other facts: `late`'s and `left`'s, each in their own place. */
const withPeople = (d: PairDraft, late: 0 | 1, lates: object, lefts: object): ScenarioDraft => ({ ...d, people: d.people.map((p, i) => ({ ...p, ...(i === late ? lates : lefts) })) as unknown as PairDraft['people'] })
/** A by-person pair with the late one's entry in the late one's place. */
const placed = <T,>(late: 0 | 1, lates: T, lefts: T): readonly [T, T] => (late === 0 ? [lates, lefts] : [lefts, lates])

function open(draft: ScenarioDraft, target: DrawerTarget) {
  cleanup()
  const { model } = profileStore(draft)
  render(<DrawerFor target={target} model={model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  const dialog = screen.getByRole('dialog')
  const q = within(dialog)
  return {
    q,
    dialog,
    draft: () => model.getSnapshot().draft,
    text: (sel: string) => dialog.querySelector(sel)?.textContent ?? null,
    type: (label: string, text: string) => {
      const box = q.getByLabelText(label)
      act(() => box.focus())
      fireEvent.change(box, { target: { value: text } })
      act(() => box.blur())
    },
    pick: (name: string) => act(() => fireEvent.click(q.getByRole('radio', { name }))),
    save: () => act(() => fireEvent.click(q.getByRole('button', { name: copy.profileDrawerSave }))),
  }
}

const NURSING = (years: number): LongTermCareEntryV25 => ({ kind: 'nursing-home', yearlyCost: 140_000, years })
const SALE = { soldForReal: 900_000, amountReal: 400_000, paidDollars: 100_000, mainHome: true }

describe.each([
  { late: 0 as const, left: 1 as const, name: 'Alex' },
  { late: 1 as const, left: 0 as const, name: 'Sam' },
])('$name has passed', ({ late, left, name }) => {
  const { health, retired, date, dip } = DEV_SEEDS

  describe('Health care before Medicare', () => {
    // 2026: Alex is 61, Sam 59, both under 65 and on the marketplace, so the seed's one quote was for two.
    it('the discount limit and B9’s own price are for one person', () => {
      const pa: ScenarioDraft = { ...health, retirementState: 'PA', health: { ...health.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, marketplaceArea: 'PA' } }
      const d = open(mark(pa, late), { kind: 'health' })
      // Four times the 2025 poverty line for one, $15,650, is $62,600. For two it was 4 × $21,150, about $85,000.
      expect(d.text('[data-health-limit]')).toBe(`${copy.healthDiscountFromIncome} ${slots.healthQuoteLimit('63,000', false)}`)
      // KFF's Pennsylvania average for 2027 is $648 at 40. The federal curve is 1.278 at 40, 2.714 at 60 and 2.548 at 58, their
      // ages on January 1, 2026. So Alex's is 648 / 1.278 × 2.714 = $1,376, and Sam's 648 / 1.278 × 2.548 = $1,292.
      expect(d.text('[data-health-b9-list]')).toContain(`costs $${left === 0 ? '1,376' : '1,292'} a month in 2027. That is for you.`)
      expect(d.dialog.querySelectorAll('[data-health-cover]')).toHaveLength(1)
      expect(d.text('[data-health-quote-help]')).toContain(copy.healthQuoteLeadOne)
    })

    it('opens with no price for two; a Save keeps the late one’s cover as stored, and Undo gives the couple’s plan back', () => {
      // Prices typed for 2025, and COBRA for the late one: a Save by the couple's own writer would raise that price to 2026's.
      const covers = placed<PreMedicareCoverV39>(late, { kind: 'cobra', premiumMonthlyToday: 700 }, { kind: 'marketplace' })
      const couple: ScenarioDraft = { ...health, health: { ...health.health, marketplaceQuoteYear: 2025, preMedicareCoverByPerson: covers } }
      const d = open(mark(couple, late), { kind: 'health' })
      expect(d.q.getByLabelText(copy.enrolledPremiumLabel)).toHaveValue('')
      expect(d.q.getByText(copy.passedPricesForTwo)).toBeInTheDocument()
      d.type(copy.enrolledPremiumLabel, '980')
      d.type(copy.slcspLabel, '910')
      d.save()
      const saved = d.draft()
      expect(saved.health).toMatchObject({ enrolledPremiumMonthlyToday: 980, slcspMonthlyToday: 910 })
      expect(saved.health.preMedicareCoverByPerson).toEqual(covers)
      expect(undoPassed(saved)).toEqual(couple)
      // Reopened, the one left picks a plan of their own: the late one's cover is still as it was.
      const again = open(saved, { kind: 'health' })
      expect(again.q.getByLabelText(copy.enrolledPremiumLabel)).toHaveValue('980')
      again.pick(copy.healthCoverFull)
      again.type(copy.healthOtherPriceLabel, '640')
      again.save()
      expect(again.draft().health.preMedicareCoverByPerson).toEqual(placed<PreMedicareCoverV39>(late, covers[late], { kind: 'full-price', premiumMonthlyToday: 640 }))
      expect(undoPassed(again.draft())).toEqual(couple)
    })

    it('COBRA is over by the later of the job’s end and the passing', () => {
      // The one left stopped five years before the plan. After a passing in 2026 COBRA can run; 36 months after one in 2021 ended in 2024.
      const long = withPeople(health, late, {}, { retirementAge: health.people[left].currentAge! - 5 })
      const over = (year: number) => {
        const d = open(mark(long, late, { year }), { kind: 'health' })
        d.pick(copy.healthCoverCobra)
        expect(d.q.getByText(copy.healthCoverCobraHelpOne)).toBeInTheDocument()
        return d.q.queryByText(copy.healthCoverCobraOverOne) !== null
      }
      expect([over(2026), over(2021)]).toEqual([false, true])
    })
  })

  it('Medicare: the look-back income goes by the age of the one left, and the late one’s premiums stay as stored', () => {
    const asks = (lates: number, lefts: number) => open(mark(withPeople(retired, late, { birthYear: 2026 - lates, currentAge: lates }, { birthYear: 2026 - lefts, currentAge: lefts }), late), { kind: 'medicare' }).q.queryByText(copy.profileMedicareIncomeHeading) !== null
    expect([asks(66, 62), asks(62, 66)]).toEqual([false, true])
    const d = open(mark(retired, late), { kind: 'medicare' })
    expect(d.dialog.querySelectorAll('[data-extras-person]')).toHaveLength(1)
    d.pick(copy.medicareExtrasForkEntered)
    d.type(copy.medicareExtrasAmountLabel, '310')
    d.save()
    expect(d.draft().medicareExtrasByPerson).toEqual(placed<MedicareExtrasEntryV3>(late, retired.medicareExtrasByPerson![late]!, { kind: 'entered', monthly: 310 }))
  })

  describe('Long-term care', () => {
    it('never answered: a Save writes the one left’s care, and no cost for the late one', () => {
      const d = open(mark(retired, late), { kind: 'long-term-care' })
      expect(d.dialog.querySelectorAll('[data-care-person]')).toHaveLength(1)
      d.save()
      expect(d.draft().longTermCareByPerson![late]).toEqual({ kind: 'none' })
      expect(d.draft().longTermCareByPerson![left]).toMatchObject({ kind: 'home', years: 2 })
    })

    it('a main home’s sale leaves out $500,000 through the year after the passing, and $250,000 after it', () => {
      const line = (year: number, latesYears: number) => {
        const d: ScenarioDraft = { ...retired, longTermCareByPerson: placed(late, NURSING(latesYears), NURSING(2)), careHomeChanges: { homeSale: SALE } }
        return open(mark(d, late, { year }), { kind: 'long-term-care' }).text('[data-care-boxes]')
      }
      // The plan starts in 2026. 26 U.S.C. §121(b)(4): two years from the date of the passing, counted to the end of the next year.
      expect(line(2026, 2)).toContain(slots.careSaleMainOne('500,000', '250,000', 2027))
      expect(line(2025, 2)).toContain(slots.careSaleMainOne('500,000', '250,000', 2026))
      expect(line(2024, 2)).toContain(slots.careSaleMainOne('500,000', '250,000', null))
      // Four years in a care home: the late one had not lived at home in a year of the five before any sale.
      expect(line(2026, 4)).toContain(slots.careSaleMainOne('500,000', '250,000', null))
    })

    it('the late one’s care home draws no boxes, and what it changed is kept for Undo', () => {
      const couple: ScenarioDraft = { ...retired, longTermCareByPerson: placed<LongTermCareEntryV25>(late, NURSING(3), { kind: 'none' }), careHomeChanges: { stopsLiving: true, homeSale: SALE } }
      const d = open(mark(couple, late), { kind: 'long-term-care' })
      expect(d.dialog.querySelector('[data-care-boxes]')).toBeNull()
      expect(d.q.queryByText(copy.careSaleDropped)).toBeNull()
      d.save()
      expect(undoPassed(d.draft())).toEqual(couple)
    })
  })

  it('Life insurance says the card’s facts, asks nothing and has no Save', () => {
    const policy = { amount: 500_000, ends: 'never' as const, paysOther: true }
    const lines = (d: ScenarioDraft): readonly (string | null)[] => {
      const drawer = open(mark(d, late), { kind: 'life-insurance' })
      expect(drawer.q.queryByRole('button', { name: copy.profileDrawerSave })).toBeNull()
      expect(drawer.q.queryAllByRole('textbox')).toEqual([])
      return [...drawer.dialog.querySelectorAll('[data-life-note]')].map((p) => p.textContent)
    }
    expect(lines({ ...retired, lifeInsuranceByPerson: [policy, policy] })).toEqual([slots.lifeLateNotCounted(`${name}’s`), copy.lifeOwnNotCounted])
    expect(lines(retired)).toEqual([copy.lifeNoneOne, copy.lifeStillToComeOne])
  })

  it('the 59½ rule: every account opens the year the one left turns 60, and money in the late one’s name is said only with the rule on', () => {
    const account = (ownerIndex: 0 | 1): EnteredAccount => ({ ...retired.enteredAccounts[0]!, id: `a${ownerIndex}`, ownerIndex })
    const help = (lates: number, lefts: number, held: boolean) => {
      const d = withPeople({ ...retired, enteredAccounts: [account(0), account(1)] }, late, { birthYear: 2026 - lates, currentAge: lates }, { birthYear: 2026 - lefts, currentAge: lefts })
      const drawer = open(mark({ ...d, ...(held ? { retirementAccountsHeld: true as const } : {}) }, late), { kind: 'retirement-hold' })
      return drawer.text('[data-retirement-hold-help]')
    }
    // 55 in 2026 is 60 in 2031, whatever the late one's age was.
    for (const lates of [57, 62]) {
      expect(help(lates, 55, true)).toContain(slots.retirementHoldShutHelpOne(2031))
      expect(help(lates, 55, true)).toContain(slots.retirementHoldLateOne(`${name}’s`))
    }
    expect(help(57, 62, true)).toBe(copy.retirementHoldOpenNowOne)
    expect(help(57, 55, false)).toBe(copy.retirementHoldOpenHelp)
  })

  it('today’s mix leaves out an inherited IRA that went to someone else', () => {
    const inherited = { id: 'inh', ownerIndex: late, kind: 'inherited-ira', valueToday: 1_120_000, manualBlend: { kind: 'exact', stockPct: 0, bondPct: 100, cashPct: 0 }, inherited: { ownerDeathYear: 2023, leftTo: 'someone-else' } } as unknown as EnteredAccount
    const d = { ...retired, enteredAccounts: [...retired.enteredAccounts, inherited] }
    // One IRA of $1,120,000 at 60/30/10 is left. With the inherited one, all bonds and the same size, it was 30/65/5.
    expect(open(mark(d, late), { kind: 'mix-path' }).q.getByText(slots.mixPathToday(60, 30, 10))).toBeInTheDocument()
    expect(open(d, { kind: 'mix-path' }).q.getByText(slots.mixPathToday(30, 65, 5))).toBeInTheDocument()
  })

  it('no drawer speaks to two people, retired or still working', () => {
    const more = {
      longTermCareByPerson: [NURSING(2), NURSING(3)],
      careHomeChanges: { stopsLiving: true, homeSale: SALE },
      retirementAccountsHeld: true,
      heirs: [{ id: 'h', name: 'Riley' }],
      purchases: [{ id: 'p', name: 'New car', year: 2030, amount: 30_000 }],
    } satisfies Partial<ScenarioDraft>
    const targets: readonly DrawerTarget[] = [{ kind: 'health' }, { kind: 'medicare' }, { kind: 'long-term-care' }, { kind: 'life-insurance' }, { kind: 'retirement-hold' }, { kind: 'heirs' }, { kind: 'purchase', id: 'p' }, { kind: 'mix-path' }]
    for (const target of targets) {
      const read = (d: ScenarioDraft): string => open(d, target).dialog.textContent ?? ''
      for (const seed of [health, date, dip]) {
        const said = read(mark({ ...seed, ...more }, late))
        expect(said, target.kind).not.toMatch(FOR_TWO)
        // The one left is "you" here: their own name is on no line.
        expect(said, target.kind).not.toContain(left === 0 ? 'Alex' : 'Sam')
      }
      // The couple's own drawer speaks to two, or the check above would pass on anything. These two never did.
      if (target.kind !== 'mix-path' && target.kind !== 'retirement-hold') expect(read({ ...health, ...more }), target.kind).toMatch(FOR_TWO)
    }
  })
})
