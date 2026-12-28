/** Goals' Life insurance drawer, its pure half (`lifeInsuranceFields.ts`), and the card's notes. */
import { describe, it, expect } from 'vitest'
import type { LifePolicy } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { copy } from '../../../../copy'
import { goalsView } from '../../profileView'
import { buildLife, lifeFormFrom, lifePicks, type LifeForm, type LifePolicyForm } from '../lifeInsuranceFields'

const d: ScenarioDraft = { ...DEV_SEEDS.date!, people: [{ ...DEV_SEEDS.date!.people[0], name: 'Pat', currentAge: 55, workStatus: 'working' }, { ...DEV_SEEDS.date!.people[1], name: 'Sam', currentAge: 53, workStatus: 'retired' }] }
const NONE: LifePolicyForm = { pick: 'none', amount: undefined, endsAtAge: undefined, paysOther: undefined }
const pat = (p: Partial<LifePolicyForm>): LifeForm => ({ people: [{ ...NONE, ...p }, NONE] })
const saved = (form: LifeForm): ScenarioDraft => {
  const res = buildLife(d, form)
  if (!res.ok) throw new Error(JSON.stringify(res.fields))
  return res.draft
}
const card = (x: ScenarioDraft) => goalsView(x, false).cards.find((c) => c.id === 'life-insurance')!

describe('the drawer', () => {
  it('a blank save writes no field, and taking the last policy off deletes it', () => {
    expect('lifeInsuranceByPerson' in saved(lifeFormFrom(d))).toBe(false)
    const one = saved(pat({ pick: 'never', amount: 500_000, paysOther: true }))
    expect(one.lifeInsuranceByPerson).toEqual([{ amount: 500_000, ends: 'never', paysOther: true }, null])
    const off = buildLife(one, pat({}))
    expect(off.ok && 'lifeInsuranceByPerson' in off.draft).toBe(false)
  })

  it('refuses each blank by its own box, a $0 policy and an age that is a calendar year', () => {
    const refused = (p: Partial<LifePolicyForm>) => {
      const res = buildLife(d, pat(p))
      return res.ok ? [] : Object.keys(res.fields).sort()
    }
    expect(refused({ pick: 'age' })).toEqual(['age0', 'amount0', 'pays0'])
    const whole = { pick: 'age', amount: 1, paysOther: true } as const
    expect([refused({ ...whole, endsAtAge: 55 }), refused({ ...whole, endsAtAge: 2045 }), refused({ ...whole, endsAtAge: 56 }), refused({ ...whole, endsAtAge: 70, amount: 0 })]).toEqual([['age0'], ['age0'], [], ['amount0']])
  })

  it('an age a birthday has passed stays saved, and a leftover age never rides another end', () => {
    const ended: ScenarioDraft = { ...d, lifeInsuranceByPerson: [{ amount: 1, ends: 'age', endsAtAge: 50, paysOther: true }, null] }
    expect(buildLife(ended, lifeFormFrom(ended))).toEqual({ ok: true, draft: ended })
    expect(saved(pat({ pick: 'never', endsAtAge: 70, amount: 1, paysOther: true })).lifeInsuranceByPerson![0]).toEqual({ amount: 1, ends: 'never', paysOther: true })
  })

  it('offers cover from a job only to someone who works', () => {
    expect(lifePicks(d, 0, 'none').map((p) => p.value)).toEqual(['none', 'never', 'age', 'work'])
    expect(lifePicks(d, 1, 'none').map((p) => p.value)).toEqual(['none', 'never', 'age'])
  })
})

describe('the card', () => {
  it('blank says B9 counts none, and is never "still needed"', () => {
    expect(card(d).note).toBe(copy.lifeCardBlankNote)
    expect(card(d).rows.map((r) => r.value)).toEqual([copy.lifePolicyNone, copy.lifePolicyNone])
  })

  it('names each policy, and says why one counts nothing', () => {
    const noteOf = (p: Partial<LifePolicyForm>) => card(saved(pat({ amount: 500_000, paysOther: true, ...p }))).note
    expect(card(saved(pat({ pick: 'age', endsAtAge: 80, amount: 500_000, paysOther: true })))).toMatchObject({ rows: [{ label: 'Pat’s policy', value: '$500,000, ends at age 80' }, { value: copy.lifePolicyNone }] })
    expect(noteOf({ pick: 'age', endsAtAge: 80 })).toBe(copy.lifeCardEarly)
    expect(noteOf({ pick: 'age', endsAtAge: 65 })).toBe(copy.lifeCardEarly)
    expect(noteOf({ pick: 'work' })).toBe(copy.lifeCardEarly)
    // A smaller job after the main one: the cover ends with the main job.
    const two: ScenarioDraft = { ...DEV_SEEDS.datetwostops!, lifeInsuranceByPerson: [0, 1].map((i) => (i === DEV_SEEDS.datetwostops!.laterStop!.personIndex ? { amount: 1, ends: 'work' as const, paysOther: true } : null)) }
    expect(two.laterStop!.payReal, '[non-vacuity] a smaller job').toBeGreaterThan(0)
    expect(card(two).note).toMatch(/with the main job, not with the smaller job after it\. B9 counts futures where one of you passes before 65\.$/)
    expect(noteOf({ pick: 'never', paysOther: false })).toBe('B9 does not count Pat’s policy, because the money goes to someone else.')
  })

  it('says once that B9 counts deaths before 65, where one can happen and a policy pays the other', () => {
    const noteOf = (people: ScenarioDraft['people'], a: LifePolicy | null, b: LifePolicy | null) => card({ ...d, people, lifeInsuranceByPerson: [a, b] }).note
    const AGE = { amount: 500_000, ends: 'age', endsAtAge: 80, paysOther: true } as const
    expect(noteOf(d.people, AGE, AGE)).toBe('B9 counts futures where one of you passes before 65.')
    expect(noteOf(d.people, { ...AGE, paysOther: false }, null)).toBe('B9 does not count Pat’s policy, because the money goes to someone else.')
    const old = d.people.map((p) => ({ ...p, currentAge: 66 })) as unknown as ScenarioDraft['people']
    expect(noteOf(old, AGE, AGE), 'nobody is under 65').toBeUndefined()
  })

  it('a smaller job after the main one keeps its sentence beside a second policy', () => {
    const two = DEV_SEEDS.datetwostops!
    const main = two.laterStop!.personIndex
    const note = card({ ...two, people: two.people.map((p) => ({ ...p, currentAge: 55, workStatus: 'working' as const })) as unknown as ScenarioDraft['people'], lifeInsuranceByPerson: [0, 1].map((i) => (i === main ? { amount: 1, ends: 'work' as const, paysOther: true } : { amount: 1, ends: 'age' as const, endsAtAge: 60, paysOther: true })) }).note!
    expect(note.match(/passes before 65/g)).toHaveLength(1)
    expect(note).toMatch(/with the main job, not with the smaller job after it\./)
  })
})
