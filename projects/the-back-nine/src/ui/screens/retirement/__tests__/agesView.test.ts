import { describe, expect, it } from 'vitest'
import type { ScenarioDraft } from '@store/memoryModel'
import type { TableMeta } from '../../../workbench/tableRun'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import type { AgesResult } from '../agesSearch'
import { agesView } from '../agesView'
import { claimStrategies } from '../socialSecurityView'
import type { AgesSearchState } from '../useAgesSearch'

const RETIRED = DEV_SEEDS['retired']!
const META = { people: RETIRED.people.map((p, i) => ({ label: p.name, mid: p.name, possessive: `${p.name}’s`, pronoun: '', you: false, currentAge: p.currentAge, lastAge: 90 + i })), route: 'spine', track: 'full', startCalendarYear: 2026 } as unknown as TableMeta
const view = (state: AgesSearchState, draft: ScenarioDraft = RETIRED, more: Partial<Parameters<typeof agesView>[0]> = {}) =>
  agesView({ draft, state, meta: META, planClockYears: 0, stateClause: null, ruleClause: null, ruleAlone: null, ...more })
const RESULT: AgesResult = {
  tried: 30,
  choices: [[66, 67, 68, 69, 70], [65, 66, 67, 68, 69, 70]],
  leftOut: [],
  paths: 16_000,
  working: false,
  plan: { ages: [67, 67], lasting: 13_606, lifetime: 1_210_000, alone: [30_000, 30_000] },
  found: { ages: [70, 69], lasting: 14_579, lifetime: 1_300_000, alone: [37_200, 37_200] },
  aheadOnce: false,
  topAges: null,
  mostPaid: null,
  mostPaidIs: 'found',
}
const resultOf = (r: Partial<AgesResult>, more: Partial<Parameters<typeof agesView>[0]> = {}) => {
  const v = view({ kind: 'done', result: { ...RESULT, ...r } }, RETIRED, more)
  if (v.kind !== 'result') throw new Error(v.kind)
  return v
}

describe('the Every age tab', () => {
  it('a pair that beats the plan: named, with both sides’ counts, dollars and what each gets on their own', () => {
    const v = resultOf({})
    expect([v.hero, v.found]).toEqual(['Alex at 70, Sam at 69', [70, 69]])
    // 973 of 16,000 is 60.8 of 1,000.
    expect(v.lines).toEqual([slots.claimsSearchFound(30, true), slots.claimsSearchGain(61), copy.claimsSearchPaysMost])
    expect(v.table.heads).toEqual([
      { name: 'Ages B9 found', ages: 'Alex at 70, Sam at 69' },
      { name: 'Your plan’s ages', ages: 'Alex at 67, Sam at 67' },
    ])
    expect(v.table.rows.map((r) => r.cells)).toEqual([
      ['about 91 of 100', 'about 85 of 100'],
      ['~$1,300,000', '~$1,210,000'],
      ['~$37,000', '~$30,000'],
      ['~$37,000', '~$30,000'],
    ])
    expect(v.notes[0]).toBe('B9 tried 30 pairs: Alex from 66 to 70, and Sam from 65 to 70.')
  })

  it('the plan’s ages stand: nothing to try, and the two ways it happens say different things', () => {
    const stands = resultOf({ found: null, mostPaid: RESULT.found, mostPaidIs: 'other' })
    expect([stands.hero, stands.found, stands.lines]).toEqual([copy.claimsSearchHeroStands, null, [slots.claimsSearchStands(30, true)]])
    expect(stands.table.heads.map((h) => h.name)).toEqual(['Your plan’s ages', 'Most Social Security'])
    expect(resultOf({ found: null, mostPaidIs: 'plan', aheadOnce: true }).lines).toEqual([copy.claimsSearchAheadOnce, copy.claimsSearchPaysMost])
  })

  it('someone still working: a pair named for its dollars names the one with the most futures', () => {
    const v = resultOf({ working: true, topAges: [70, 68] })
    expect(v.lines[0]).toBe('Your money lasts in the most futures with Alex at 70, Sam at 68. These ages come within 1 of 400 futures of that, and they pay more lifetime Social Security.')
    expect(v.notes).not.toContain(copy.claimsSearchFewerBars)
  })

  it('says what it left out, a plan opened in a later year, the essentials’ odds on Summary and the spending style', () => {
    const v = resultOf({ leftOut: [{ reason: 'spousal-counted-low', personIndex: 1, pairs: 30 }, { reason: 'spousal-counted-high', personIndex: 1, pairs: 27 }] }, { planClockYears: 1, ruleClause: 'RULE', meta: { ...META, track: 'floor' } })
    expect([...v.notes, ...v.planNotes]).toEqual(expect.arrayContaining([
      'B9 left out 30 pairs where Sam starts before Alex does, and before full retirement age. B9 counts too small a spousal benefit for Sam then.',
      'B9 left out 27 pairs where Sam starts after full retirement age. B9 counts too large a spousal benefit for Sam then.',
      slots.claimsAsOfBuild(2026),
      copy.claimsSearchFullSpending,
      'RULE',
    ]))
    expect(v.planNotes).not.toContain(copy.claimsFloorTrack)
  })

  it('at his window: what it left out and what the figures need stay in sight, the rest is in the row, and no sentence is lost between them', () => {
    const v = resultOf({ leftOut: [{ reason: 'spousal-counted-low', personIndex: 1, pairs: 30 }], mostPaid: { ...RESULT.found!, lifetime: null } }, { planClockYears: 1, stateClause: 'STATE', ruleClause: 'RULE and why', ruleAlone: 'RULE', meta: { ...META, track: 'floor' } })
    expect(v.wide.inSight).toEqual([copy.claimsSearchFullSpending, copy.claimsSearchNoTotalNote, slots.claimsSearchLeftOut(30, 'Sam', false, 'Alex', false, 'spousal-counted-low'), 'STATE', 'RULE'])
    const counted = v.wide.counted.flat()
    expect([...v.wide.inSight.filter((s) => s !== 'RULE'), ...counted].sort()).toEqual([...v.notes, ...v.planNotes].sort())
    expect(counted).toEqual(expect.arrayContaining([copy.claimsSearchAloneNote, slots.claimsAsOfBuild(2026), 'RULE and why']))
    expect(resultOf({}).wide.inSight).toEqual([])
  })

  it('before the press, running, stopped short, and a plan it can’t search', () => {
    expect(view({ kind: 'idle' })).toMatchObject({ kind: 'offer', failed: false, lines: [slots.claimsSearchOffer(30, true), copy.claimsSearchTime] })
    expect(view({ kind: 'running', progress: { stage: 'full-count', done: 3, of: 9 } })).toMatchObject({ kind: 'running', short: 'Trying ages: 3 of 9' })
    expect(view({ kind: 'failed' })).toMatchObject({ kind: 'offer', failed: true })
    const spouse = { ...RETIRED, people: [{ ...RETIRED.people[0]!, pia: 36_000, socialSecurityClaimAge: 70 }, { ...RETIRED.people[1]!, pia: 0 }] } as unknown as ScenarioDraft
    expect(view({ kind: 'idle' }, spouse)).toEqual({ kind: 'words', lines: [slots.claimsSearchBlocked('Sam', false, 'Alex', false, 'spousal-only')] })
    const all = { ...RETIRED, socialSecurityCutPct: 100 } as ScenarioDraft
    expect(view({ kind: 'idle' }, all).kind).toBe('none')
  })
})

describe('the pair found, as a choice', () => {
  it('comes first, and takes the place of a fixed choice with the same ages, which the page then says', () => {
    const c = claimStrategies(RETIRED, [70, 69])
    expect(c.kind === 'choices' && c.strategies.map((s) => [s.id, s.ages])).toEqual([['searched', [70, 69]], ['plan', [67, 67]], ['earliest', [66, 65]], ['seventy', [70, 70]]])
    const same = claimStrategies(RETIRED, [70, 70])
    expect(same.kind === 'choices' && [same.strategies.map((s) => s.id), same.coincide]).toEqual([
      ['searched', 'plan', 'earliest'],
      [slots.claimsCoincideMany('The ages B9 found and starting at 70', 'Alex at 70 and Sam at 70'), slots.claimsCoincideMany('Your plan’s own ages and starting at full retirement age', 'Alex at 67 and Sam at 67')],
    ])
  })
})
