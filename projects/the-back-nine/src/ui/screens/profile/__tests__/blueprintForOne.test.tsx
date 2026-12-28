// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef, useSyncExternalStore } from 'react'
import type { DateSearchOutcome, DateTrackOutcome, EnteredAccount, IncomeStream } from '@shared/model'
import { undoPassed } from '@shared/passed'
import { savedForOne } from '@intake/applyForOne'
import { planForOne } from '@intake/planForOne'
import type { MemoryModel, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { ProfilePages } from '../ProfilePages'
import { blueprintView, type BlueprintInput, type BlueprintTab, type BlueprintTile, type BlueprintView } from '../blueprintView'
import { netWorthView } from '../profileView'
import { FOR_TWO } from './forTwoWords'
import { profileStore } from './profileStore'

/**
 * Blueprint once one of the two has passed, in each order: one column that holds what the plan for one counts, no event of the
 * late one's, and each figure the run's own. Every plan here starts in 2026. In `retired` Alex was born in 1960 and Sam in 1961.
 */
afterEach(cleanup)

const mark = (d: ScenarioDraft, personIndex: 0 | 1, more: object = {}): ScenarioDraft => ({ ...d, passed: { personIndex, year: 2026, started: false, ...more } })
const view = (draft: ScenarioDraft, tab: BlueprintTab, over: Partial<BlueprintInput> = {}): BlueprintView =>
  blueprintView({ draft, tab, readOnly: false, agedBalancesYear: undefined, answer: { kind: 'pending' }, refiguring: false, anchor: { startCalendarYear: draft.startCalendarYear, yearsSincePlanBuilt: 0 }, ...over })
const bodyOf = <K extends BlueprintView['body']['kind']>(v: BlueprintView, kind: K) => {
  if (v.body.kind !== kind) throw new Error(`[test] ${v.body.kind}`)
  return v.body as Extract<BlueprintView['body'], { kind: K }>
}
const goals = (d: ScenarioDraft, over: Partial<BlueprintInput> = {}) => bodyOf(view(d, 'goals', over), 'goals')
/** Where a tile stands on the timeline, and what it says. */
const at = (d: ScenarioDraft, id: string, over: Partial<BlueprintInput> = {}): { readonly year: string; readonly tile: BlueprintTile } | undefined =>
  goals(d, over).groups.flatMap((g) => g.tiles.filter((t) => t.id === id).map((tile) => ({ year: g.label, tile })))[0]

describe.each([
  { late: 0 as const, left: 1 as const, name: 'Alex' },
  { late: 1 as const, left: 0 as const, name: 'Sam' },
])('$name has passed', ({ late, left, name }) => {
  it('Net Worth: one column, every account the run counts under its own name, and the total is the page’s own', () => {
    const inherited = { id: 'inh', ownerIndex: late, kind: 'inherited-ira', valueToday: 50_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 }, inherited: { ownerDeathYear: 2023, leftTo: 'someone-else' } } as unknown as EnteredAccount
    const loan = DEV_SEEDS.mortgage.loans![0]!
    const loans = [loan, { ...loan, id: 'a', owner: 'first' as const }, { ...loan, id: 'b', owner: 'second' as const }]
    const d = mark({ ...DEV_SEEDS.date, enteredAccounts: [...DEV_SEEDS.date.enteredAccounts, inherited], loans }, late)
    const v = view(d, 'net-worth')
    const b = bodyOf(v, 'net-worth')
    expect(b.columns).toHaveLength(1)
    expect(b.shared).toBeUndefined()
    // Alex is 58 and Sam is 60 in this plan.
    expect(b.columns[0]!.person).toEqual({ name: copy.personYou, age: left === 0 ? 'Age 58' : 'Age 60' })
    const tiles = b.columns[0]!.tiles
    expect(tiles.slice(0, 2).map((t) => [t.name, t.value, t.target])).toEqual([
      [late === 0 ? 'Alex’s 401(k)' : 'Your 401(k)', '$900,000', { kind: 'account', index: 0, facet: 'holdings' }],
      [late === 0 ? 'Your Roth IRA' : 'Sam’s Roth IRA', '$200,000', { kind: 'account', index: 1, facet: 'holdings' }],
    ])
    expect(tiles.map((t) => t.note).slice(0, 3)).toEqual([undefined, undefined, slots.leftElsewhere(name)])
    expect(tiles.filter((t) => t.legend === 'loan')).toHaveLength(3)
    // $900,000 and $200,000: the inherited $50,000 went to someone else.
    expect(v.headline).toContain('$1,100,000')
    expect(v.headline).toContain(netWorthView(d, undefined, false).total)
  })

  it('Goals: no event of theirs, one age beside each year, and the survivor benefit in the year the run first pays it', () => {
    const d = mark(DEV_SEEDS.retired, late)
    const ids = goals(d).groups.flatMap((g) => g.tiles.map((t) => t.id))
    for (const id of [`retirement-${late}`, `medicare-${late}`]) expect(ids).not.toContain(id)
    for (const id of [`retirement-${left}`, `medicare-${left}`, `ss-${left}`]) expect(ids).toContain(id)
    for (const g of goals(d).groups) expect(g.ages).toBe(`Age ${Number(g.label) - (left === 0 ? 1960 : 1961)}`)
    // Alex's $2,500 record pays Sam from 2027, a year before Sam's own $2,000 starts at 67. Sam's $2,000 record never pays Alex,
    // whose own $2,500 starts that same year.
    const tile = at(d, `ss-${late}`)
    if (late === 1) expect(tile).toBeUndefined()
    else expect([tile!.year, tile!.tile.value, tile!.tile.target]).toEqual(['2027', 'Your survivor benefit starts in 2027', { kind: 'social-security', index: 0 }])
    // A $3,000 record pays more than either one's own. Started at 70: Alex's 70 is 2030, Sam's is 2031. Started at 63, before the
    // plan: Alex's 63 was 2023, Sam's was 2024.
    const larger = { ...DEV_SEEDS.retired, people: DEV_SEEDS.retired.people.map((p, i) => (i === late ? { ...p, pia: 36_000 } : p)) } as unknown as ScenarioDraft
    const at70 = left === 0 ? '2030' : '2031'
    const at63 = left === 0 ? '2023' : '2024'
    expect(at(mark(larger, late), `ss-${late}`)?.year).toBe('2027')
    expect(at(mark(larger, late, { survivorStartAge: 70 }), `ss-${late}`)).toMatchObject({ year: at70, tile: { value: `Your survivor benefit starts in ${at70}` } })
    expect(at(mark(larger, late, { year: 2022, survivorStartAge: 63 }), `ss-${late}`)).toMatchObject({ year: at63, tile: { value: `Your survivor benefit started in ${at63}` } })
    // On a plan opened in a later year, a start the calendar has passed is in the past.
    const aged = { anchor: { startCalendarYear: 2026, yearsSincePlanBuilt: Number(at70) - 2025 } }
    expect(at(mark(larger, late, { survivorStartAge: 70 }), `ss-${late}`, aged)).toMatchObject({ tile: { value: `Your survivor benefit started in ${at70}` } })
  })

  it('Goals: each spending line is one person’s share and says so, until the card is saved for one', () => {
    const d = mark(DEV_SEEDS.budget, late)
    const lines = (x: ScenarioDraft) => goals(x).groups.flatMap((g) => g.tiles.filter((t) => t.id.startsWith('bp-line-')).map((t) => t.value!.split(' ')[0]))
    // Housing, utilities and everything else stay whole; three quarters of $9,600, $4,800, $12,000 and $6,000.
    expect(lines(d)).toEqual(['$18,000', '$4,800', '$7,200', '$3,600', '$4,400', '$9,000', '$4,500'])
    expect(view(d, 'goals').notes).toEqual([copy.blueprintLinesForOne])
    const saved = savedForOne(d, d, 'retirement')
    expect(lines(saved)).toEqual(['$18,000', '$4,800', '$9,600', '$4,800', '$4,400', '$12,000', '$6,000'])
    expect(view(saved, 'goals').notes).toEqual([])
  })

  it('Goals: still working, the stop is the answer’s year, and the spending lines count from it', () => {
    // Both worked. Six years from 2026 is 2032, when Alex is 64 and Sam is 65.
    const d = mark(DEV_SEEDS.datesplit, late)
    const track = { kind: 'confirmed-date', offsetYears: 6, grade: { quantizedLowerBound: 0.9, survivalFraction: 0.92, marginAboveBar: 0.05 }, nonMonotoneOffsets: [], curve: [] } as DateTrackOutcome
    const answer = { kind: 'date', tier: 'final', draft: planForOne(d), inputKey: 'k', outcome: { kind: 'dates', tier: 'final', floor: track, lifestyle: track, windowTopYears: 15, seed: 1 } as unknown as DateSearchOutcome } as ModelAnswer
    expect(at(d, `retirement-${left}`, { answer })).toMatchObject({ year: '2032', tile: { crowned: true } })
    expect(at(d, 'bp-line-0', { answer })?.year).toBe('2032')
    expect(goals(d, { answer }).groups.find((g) => g.label === '2032')?.ages).toBe(left === 0 ? 'Age 64' : 'Age 65')
    expect(goals(d, { answer }).after).toBeNull()
    expect(goals(d).after!.groups[0]!.tiles.map((t) => t.id)).toContain(`retirement-${left}`)
  })

  it('Income, Savings, Expenses: one cell a lane, their pension and their record in it, what never comes marked or left out', () => {
    const pension = { ownerIndex: late, type: 'pension', annualRealToday: 12_000, startAge: 70, colaMode: 'real-flat', survivorPct: 0.5 } as IncomeStream
    const gift = { id: 'g', kind: 'gift' as const, name: 'Aunt’s house', year: 2030, amountReal: 40_000, heirIndex: late, leftTo: 'someone-else' as const }
    const d = mark({ ...DEV_SEEDS.retired, incomeStreams: [pension], oneTimeInflows: [gift] }, late)
    const b = bodyOf(view(d, 'ise'), 'ise')
    expect(b.people.map((p) => p.name)).toEqual([copy.personYou])
    expect(b.lanes.map((l) => [l.cells?.length, l.shared])).toEqual([[1, undefined], [1, undefined], [1, undefined]])
    const income = b.lanes[0]!.cells![0]!.tiles
    // Half of $12,000 goes on.
    expect(income.find((t) => t.id === 'income-0')).toMatchObject({ name: `${name}’s pension`, note: slots.incomeLateKept(`${name}’s`, 0.5, '$6,000'), target: { kind: 'income', index: 0 } })
    expect(income.find((t) => t.id === `ss-${late}`)?.value).toBe(late === 0 ? 'Your survivor benefit starts in 2027' : undefined)
    expect(income.find((t) => t.id === 'one-time-0')?.note).toBe(slots.leftElsewhere(name))
    expect(at(d, 'one-time-0')).toBeUndefined()
    expect(view(d, 'goals').legend.map((l) => l.id)).not.toContain('one-time')
    // $78,000 for two; three quarters of it for one is $58,500.
    expect(b.lanes[2]!.cells![0]!.tiles[0]!.note).toContain('58,500')
  })

  it('no tab speaks to two people', () => {
    for (const seed of ['retired', 'budget', 'health', 'date', 'datesplit', 'dip', 'mortgage'] as const) {
      const all = (d: ScenarioDraft) => JSON.stringify((['net-worth', 'goals', 'ise'] as const).map((tab) => view(d, tab)))
      expect(all(mark(DEV_SEEDS[seed], late)), seed).not.toMatch(FOR_TWO)
      expect(all(DEV_SEEDS[seed]), seed).toMatch(FOR_TWO)
    }
  })

  it('the page: a tile opens the stored record it names, and a Save under the mark still gives the couple back', async () => {
    const seed = DEV_SEEDS.date
    const { model } = profileStore(mark(seed, late))
    render(<Host model={model} />)
    expect(document.querySelectorAll('[data-bp-column]')).toHaveLength(1)
    const tile = (id: string) => document.querySelector<HTMLElement>(`[data-profile-card="${id}"]`)!
    fireEvent.click(tile(`account-${late}`))
    expect(screen.getByRole('dialog').textContent).toContain(late === 0 ? 'Alex’s 401(k)' : 'Sam’s Roth IRA')
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: copy.profileDrawerCancel }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    for (const tab of screen.getAllByRole('tab')) {
      fireEvent.click(tab)
      expect(document.body.textContent).not.toMatch(FOR_TWO)
    }
    fireEvent.click(tile(`ss-${left}`))
    const field = within(screen.getByRole('dialog')).getByLabelText(copy.ssAmountLabel)
    act(() => field.focus())
    fireEvent.change(field, { target: { value: '1,900' } })
    act(() => field.blur())
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: copy.profileDrawerSave }))
    // $1,900 a month is $22,800 a year, in the one left's own place.
    const { passed: _mark, ...couple } = undoPassed(model.getSnapshot().draft)
    expect(couple).toEqual({ ...seed, people: seed.people.map((p, i) => (i === left ? { ...p, pia: 22_800 } : p)) })
  })
})

function Host({ model }: { readonly model: MemoryModel }) {
  const { draft, answer, refiguring } = useSyncExternalStore(model.subscribe, model.getSnapshot)
  const anchor = { startCalendarYear: draft.startCalendarYear, yearsSincePlanBuilt: 0 }
  return (
    <ProfilePages
      screen="profile-blueprint"
      draft={draft}
      model={model}
      readOnly={false}
      headingRef={createRef<HTMLHeadingElement>()}
      agedBalancesYear={undefined}
      answer={answer}
      refiguring={refiguring}
      anchor={anchor}
      answerAnchor={anchor}
      onDrawerOpen={() => {}}
    />
  )
}
