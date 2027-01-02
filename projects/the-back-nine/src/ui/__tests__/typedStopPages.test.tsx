// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput } from '@intake/intakeMap'
import { jobOverFrom } from '@intake/laterStop'
import type { LaterStopV23, PlannedStop } from '@shared/model'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import type { AnswerNotes } from '../answerNotes'
import { copy } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { bandTrackNote } from '../fanNotes'
import { blueprintView } from '../screens/profile/blueprintView'
import { DrawerFor } from '../screens/profile/drawerHost'
import { goalsView, incomeView, savingsView } from '../screens/profile/profileView'
import { profileStore } from '../screens/profile/__tests__/profileStore'
import { spendRuleRows } from '../screens/settings/spendRuleRows'
import { cashLine, composeStaleLines } from '../shell/staleLines'
import { StaleBannerStack } from '../shell/StaleBannerStack'

/** The pages on a plan whose stops are entered (docs/plans/features/typed-stop-ages.md, U6): what each says about the stop, and
 *  that none speaks of a date B9 would find. The lead, the rings and the odds chart are `styledStopPages.test.ts`'s and
 *  `probabilityView.test.ts`'s. */
afterEach(cleanup)

const COUPLE = DEV_SEEDS.stopscouple // Alex in May, five years out; Sam on a smaller job until the January three years later
const ONE = DEV_SEEDS.stopsone // Alex next July, beside Sam, who has stopped
const Y = COUPLE.startCalendarYear
const stopAt = (d: ScenarioDraft, i: number, plannedStop: PlannedStop | undefined): ScenarioDraft =>
  ({ ...d, people: d.people.map((p, j) => (j === i ? (({ plannedStop: _was, ...rest }: PersonDraft) => (plannedStop === undefined ? rest : { ...rest, plannedStop }))(p) : p)) }) as unknown as ScenarioDraft
const withLater = (d: ScenarioDraft, laterStop: LaterStopV23): ScenarioDraft => ({ ...d, laterStop })
const { payReal: _pay, spendingStarts: _from, ...SAME_JOB } = COUPLE.laterStop!

describe('when a job ends, against the run', () => {
  it.each<[string, ScenarioDraft, readonly number[]]>([
    ['a smaller job follows: the main one ends at the first stop, with its months', COUPLE, [0, 1]],
    ['the same job goes on', withLater(COUPLE, SAME_JOB), [0, 1]],
    ['a January stop', stopAt(ONE, 0, { year: Y + 3, month: 1 }), [0]],
    ['a July stop', ONE, [0]],
    ['a stop already passed', stopAt(ONE, 0, { year: Y - 1, month: 7 }), [0]],
  ])('%s: a change of pay is in the run exactly until the year the page names', (_what, d, working) => {
    for (const i of working) {
      const over = jobOverFrom(d, i)!
      for (let year = Y + 1; year <= Y + 10; year++) {
        const people = d.people.map((p, j) => (j === i ? { ...p, paySteps: [{ fromYear: year, payReal: 99_000 }] } : p)) as unknown as ScenarioDraft['people']
        const input = buildDateInput({ ...d, people })!
        const run = buildCandidateParams(input, input.typedFirstStop!, 1)
        expect(run.people[i]!.paySteps !== undefined, `person ${i}, a change from ${year}, over from ${over}`).toBe(year < over)
      }
    }
  })

  it('no stop entered, or someone who has stopped: no year to name', () => {
    expect(jobOverFrom(DEV_SEEDS.dateborder, 0)).toBeUndefined()
    expect(jobOverFrom(ONE, 1)).toBeUndefined()
  })
})

describe('a change dated after the stop', () => {
  const NEVER = 'Alex’s job ends first, so B9 doesn’t count it'
  it('says so on its row, on Income, Savings and Blueprint; one before the stop does not', () => {
    const pay = (d: ScenarioDraft) => incomeView(d, false).cards.find((c) => c.id === 'salary-0')!.rows.at(-1)
    expect(pay(COUPLE)).toEqual({ label: `From ${Y + 7}`, value: `$110,000. ${NEVER}` })
    expect(pay(stopAt(COUPLE, 0, { age: 66 })), 'eight years out').toEqual({ label: `From ${Y + 7}`, value: '$110,000' })
    expect(pay(stopAt(stopAt(COUPLE, 0, undefined), 1, undefined)), 'no stop entered').toEqual({ label: `From ${Y + 7}`, value: '$110,000' })
    expect(savingsView(ONE, false).cards[0]!.rows.map((r) => r.value)).toContain(`$6,000. ${NEVER}`)
    const v = blueprintView({ draft: COUPLE, tab: 'ise', readOnly: false, agedBalancesYear: undefined, answer: { kind: 'pending' } as never, refiguring: false, anchor: { startCalendarYear: Y, yearsSincePlanBuilt: 0 } as never })
    expect(JSON.stringify(v)).toContain(`From ${Y + 7}: $110,000. ${NEVER}`)
  })

  it('says so under the change in the pay drawer, as the year is typed', () => {
    render(<DrawerFor target={{ kind: 'salary', index: 0 }} model={profileStore(COUPLE).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(screen.getByText(`${NEVER}.`)).toBeInTheDocument()
    const year = screen.getByLabelText(copy.depositStepYearLabel)
    fireEvent.focus(year)
    fireEvent.change(year, { target: { value: String(Y + 2) } })
    fireEvent.blur(year)
    expect(screen.queryByText(`${NEVER}.`)).toBeNull()
  })

  it('and in the deposit drawer', () => {
    render(<DrawerFor target={{ kind: 'account', index: 0, facet: 'deposits' }} model={profileStore(ONE).model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    expect(screen.getByText(`${NEVER}.`)).toBeInTheDocument()
  })
})

describe('the lines above the page', () => {
  const none = { stalenessNote: false, stalenessClause: undefined, standing: undefined, agedBalancesYear: undefined } as unknown as AnswerNotes
  const strip = (d: ScenarioDraft) => composeStaleLines(none, false, undefined, d).filter((l) => l.kind === 'later-stop').map((l) => l.text)
  it('name the month the last one stops, never a count of years', () => {
    const first = `Each stop year here is when the first of you stops working. Sam works for $20,000 a year until January ${Y + 8}.`
    expect(strip(COUPLE)).toEqual([`${first} Your Retirement expenses start when the first of you stops. Until the last of you stops, the odds for the essentials alone still count all your Retirement expenses.`])
    expect(strip(withLater(COUPLE, SAME_JOB))).toEqual([`Each stop year here is when the first of you stops working. Sam works at the same job until January ${Y + 8}.`])
    expect(strip(stopAt(withLater(COUPLE, SAME_JOB), 1, { year: Y + 5, month: 12 })), 'one stop year: nobody works longer').toEqual([])
  })

  it('a stop from before the plan’s first year: whose it is, what to do, and the door to the card; only for someone who still works', () => {
    const RULE = 'This plan starts after the month they planned to stop working. If they have stopped, change Work status. If not, enter a later stop.'
    const lines = (d: ScenarioDraft, writes = true) => composeStaleLines(none, writes, undefined, d)
    const passed = stopAt(COUPLE, 0, { year: Y - 2, month: 5 })
    const line = { kind: 'stop-passed', text: `Alex: ${RULE}`, door: { label: 'Open “Retirement age”' } }
    expect(lines(stopAt(ONE, 0, { year: Y - 1, month: 7 }))).toEqual([line])
    expect(lines(passed)[0]).toEqual(line)
    expect(lines(passed, false)[0], 'a tab that can’t save').toEqual({ kind: 'stop-passed', text: `Alex: ${RULE}` })
    expect(lines(passed)[1]!.kind === 'later-stop' && lines(passed)[1]).toMatchObject({ text: `The first of you has already stopped working. Sam works for $20,000 a year until January ${Y + 8}. Your Retirement expenses have started. Until the last of you stops, the odds for the essentials alone still count all your Retirement expenses.` })
    expect(lines(stopAt(passed, 1, { year: Y - 1, month: 7 })).map((l) => (l.kind === 'stop-passed' ? l.text : l.kind))).toEqual([`Alex and Sam: ${RULE}`])
    const gone = (d: ScenarioDraft) => lines(d).filter((l) => l.kind === 'stop-passed')
    expect(gone(ONE), 'still to come').toEqual([])
    expect(gone(stopAt(ONE, 0, { year: Y, month: 1 })), 'this January').toEqual([])
    const retired = { ...ONE, people: [{ ...stopAt(ONE, 0, { year: Y - 1, month: 7 }).people[0], workStatus: 'retired', retirementAge: 63 }, ONE.people[1]!] } as unknown as ScenarioDraft
    expect(gone(retired), 'marked retired').toEqual([])
    expect(gone({ ...passed, passed: { personIndex: 0, year: Y } } as unknown as ScenarioDraft), 'the one who passed away').toEqual([])
  })

  it('that line’s door opens the Retirement age card', () => {
    const onOpenStops = vi.fn()
    render(<StaleBannerStack lines={composeStaleLines(none, true, undefined, stopAt(ONE, 0, { year: Y - 1, month: 7 }))} onOpenSeat={() => {}} onOpenStops={onOpenStops} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open “Retirement age”' }))
    expect(onOpenStops).toHaveBeenCalledOnce()
  })

  it('the cash line speaks of odds, since there is no date to move', () => {
    expect(cashLine(COUPLE)).toEqual([{ kind: 'cash', text: copy.staleCashOdds, door: { label: copy.staleCashDoorOdds } }])
  })
})

describe('other words that named a date', () => {
  it('the range matches the odds', () => {
    const band = { track: 'lifestyle' } as never
    const typed = { kind: 'at-typed-stop' } as never
    expect(bandTrackNote({ band, lifestyle: typed } as never)).toBe('This range uses your full spending, as your odds do.')
    const w = { figure: '70,000', quote: '60,000', last: false } as never
    expect(bandTrackNote({ band, lifestyle: typed, workingYearFigure: w } as never)).toMatch(/a year, as your odds do\.$/)
    expect(bandTrackNote({ band, workingYearFigure: w } as never), 'no stop entered: as before').toMatch(/a year, as your date does\.$/)
  })

  it('Settings says the style’s count, not its date', () => {
    const lines = (d: ScenarioDraft) => JSON.stringify(spendRuleRows(d, () => ({})))
    const styled = { ...COUPLE, spendingStyle: DEV_SEEDS.dateguardrails.spendingStyle } as ScenarioDraft
    expect(lines(styled)).toContain('with the count without it beside them')
    expect(lines(styled)).not.toContain('your date')
    expect(lines(DEV_SEEDS.dateguardrails)).toContain('beside your date')
  })

  it('a blank change of pay points at Retirement age, which ends the pay', () => {
    const d = profileStore({ ...ONE, people: [{ ...ONE.people[0], paySteps: [{ fromYear: Y + 1, payReal: 20_000 }] }, ONE.people[1]!] } as unknown as ScenarioDraft)
    render(<DrawerFor target={{ kind: 'salary', index: 0 }} model={d.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    const box = screen.getByLabelText(copy.payStepLabel)
    fireEvent.focus(box)
    fireEvent.change(box, { target: { value: '' } })
    fireEvent.blur(box)
    fireEvent.click(screen.getAllByRole('button', { name: copy.profileDrawerSave })[0]!)
    expect(screen.getByText(copy.errPayStepAmountTyped)).toBeInTheDocument()
  })

  it('one of two stops still blank: Goals and Blueprint say it is owed, never that B9 finds the date', () => {
    const d = stopAt(COUPLE, 1, undefined)
    expect(goalsView(d, false).cards.slice(0, 2).map((c) => c.rows[0]!.value)).toEqual([`Stops in May ${Y + 5}, at 63`, copy.profileNotAnswered])
    const goals = (draft: ScenarioDraft) => JSON.stringify(blueprintView({ draft, tab: 'goals', readOnly: false, agedBalancesYear: undefined, answer: { kind: 'pending' } as never, refiguring: false, anchor: { startCalendarYear: Y, yearsSincePlanBuilt: 0 } as never }))
    expect(goals(d)).not.toContain(copy.profileFindsDate)
    const typed = goals(COUPLE)
    expect(typed).toContain(`Stops in January ${Y + 8}, at 66`)
    expect(typed).toContain(copy.blueprintAfterFirstTyped)
    expect(typed).not.toContain('B9 finds')
  })
})
