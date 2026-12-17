import { describe, expect, it } from 'vitest'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import type { MemoryModelSnapshot, ModelAnswer } from '@store/memoryModel'
import type { DateSearchOutcome, DateTrackOutcome } from '@shared/model'
import { DEV_SEEDS } from '../../devSeeds'
import { copy, slots } from '../../copy'
import { pinnedLines, pinnedPageWords, reserveForms } from '../pinnedLines'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { STYLED_ENTERED, STYLED_RETIRED } from '../../__tests__/styledAnswers'

/**
 * The pinned answer's words and the forms its box reserves room for (Act 5, U8; insights 035, 065), Cash Flows' intro
 * line since Act 6 · RC6. Ported by RC13b from the deleted interim container's test (`InterimIntro.test.tsx`): its box went
 * with the last interim tab, so its laws on the words and the reserve are pinned here, on the pure producers the Cash Flows
 * intro reads.
 */

const draft = DEV_SEEDS.date
const noDate: DateTrackOutcome = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
const snapshotOf = (answer: ModelAnswer): MemoryModelSnapshot => ({
  draft,
  answer,
  solve: { kind: 'idle' },
  spend: { kind: 'idle' },
  refiguring: false,
  runningInWorker: false,
})
const dateAnswer = {
  kind: 'date',
  tier: 'final',
  draft,
  inputKey: 'k1',
  outcome: { kind: 'dates', tier: 'final', floor: noDate, lifestyle: noDate, windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1 } as unknown as DateSearchOutcome,
} as unknown as ModelAnswer

describe('the pinned box’s reserve for the next answer', () => {
  it('the date route reserves the no-date and dated leads at the window’s top, and every floor line', () => {
    const top = DATE_OFFSET_WINDOW_TOP
    const reserve = reserveForms(snapshotOf(dateAnswer), draft.startCalendarYear)
    expect(reserve.leads).toContain(slots.noDateInWindow(top))
    expect(reserve.leads).toContain(slots.noDateInWindowRefiguring(top))
    expect(reserve.leads.some((l) => l.includes(slots.withOddsAtCeiling()))).toBe(true)
    expect(reserve.seconds).toEqual(expect.arrayContaining([slots.dateFloorNotWithinEither(top), slots.dateFloorNotWithin(top)]))
  })

  it('a plan opened after its build year also reserves the dated lead’s and the floor line’s aged forms (F8c)', () => {
    const topYear = draft.startCalendarYear + DATE_OFFSET_WINDOW_TOP
    const fresh = reserveForms(snapshotOf(dateAnswer), draft.startCalendarYear)
    const aged = reserveForms(snapshotOf(dateAnswer), draft.startCalendarYear + 2)
    const past = `${slots.dateInYearsPast(topYear)} (${slots.withOddsAtCeiling()})`
    expect(fresh.leads).not.toContain(past)
    expect(aged.leads).toEqual(expect.arrayContaining([past, `${slots.dateInYearsNow(topYear)} (${slots.withOddsAtCeiling()})`]))
    expect(aged.seconds).toContain(slots.dateFloorCoveredPast(topYear, slots.withOddsAtCeiling(), true))
  })

  it('a provisional answer says so beside the label, on either route, never as a second line (C NEW-1)', () => {
    const provisional = { ...(dateAnswer as object), tier: 'provisional' } as unknown as ModelAnswer
    const lines = pinnedLines(snapshotOf(provisional), draft.startCalendarYear)
    expect(lines.status).toBe(copy.answerProvisionalTag)
    expect(lines.second).toBeUndefined()
    expect(pinnedLines({ ...snapshotOf(provisional), refiguring: true }, draft.startCalendarYear).status).toBe(copy.workbenchPinnedRefiguring)
  })

  it('the spine reserves each verdict word with its reading, and the lead reads the answer’s own', () => {
    const headline = {
      kind: 'headline',
      tier: 'final',
      draft,
      inputKey: 'k1',
      result: { headline: { outcomeState: 'on-track', xOfTen: { value: 8, marginToEdge: 0.1 }, stateMarginToEdge: 0.1 } },
    } as unknown as ModelAnswer
    const reserve = reserveForms(snapshotOf(headline), draft.startCalendarYear)
    expect(reserve.leads).toHaveLength(5)
    expect(reserve.leads.some((l) => l.startsWith(`${copy.outcomeOverFunded}:`))).toBe(true)
    expect(reserve.seconds).toEqual([])
    expect(pinnedLines(snapshotOf(headline), draft.startCalendarYear).lead.startsWith(`${copy.outcomeOnTrack}:`)).toBe(true)
  })
})

describe('on a plan that holds a spending style', () => {
  const snapOf = (answer: ModelAnswer): MemoryModelSnapshot => ({ ...snapshotOf(answer), draft: (answer as { draft: typeof draft }).draft })
  const LEAD = 'On track with your Guardrails: the money lasts in 9 of 10 futures. Without it, in 7 of 10.'
  const PRICE = 'The cost is less spending: typically 85% of your plan when Alex is 90; about 18 in 100 fall to your essentials, typically for 9 years.'

  it('all retired: both counts, the price on its own, and one string that says them together; a page that prints one run of words holds both', () => {
    const higher = snapOf(STYLED_RETIRED.higher.answer)
    expect(pinnedLines(higher, 2026)).toEqual({ lead: LEAD, price: PRICE, spoken: `${LEAD} ${PRICE}` })
    expect(pinnedPageWords(higher, 2026, false)).toEqual({ words: `${LEAD} ${PRICE}` })
    // A lower count owes none.
    const LOWER = 'Off track with your Guardrails: the money lasts in 4 of 10 futures. Without it, in 7 of 10.'
    expect(pinnedLines(snapOf(STYLED_RETIRED.lower.answer), 2026)).toEqual({ lead: LOWER, price: null, spoken: LOWER })
    // The style not worked out: the plan as entered.
    const UNREAD = 'On the line: 7 of 10 futures your plan covers with spending as entered. Guardrails isn’t worked out.'
    expect(pinnedLines(snapOf(STYLED_ENTERED.failed.answer), 2026)).toEqual({ lead: UNREAD, price: null, spoken: UNREAD })
  })

  it('all retired: the box holds the state’s own widest lead and price, and no line where this answer owes no price', () => {
    expect(reserveForms(snapOf(STYLED_RETIRED.higher.answer), 2026)).toEqual({
      leads: [LEAD],
      prices: ['The cost is less spending: typically 99% of your plan when Alex is 90; about 99 in 100 fall to your essentials, typically for 99 years.'],
      seconds: [],
    })
    expect(reserveForms(snapOf(STYLED_RETIRED.lower.answer), 2026).prices).toEqual([])
    expect(reserveForms(snapOf(STYLED_ENTERED.failed.answer), 2026)).toEqual({
      leads: ['On the line: 7 of 10 futures your plan covers with spending as entered. Guardrails isn’t worked out.'],
      prices: [],
      seconds: [],
    })
  })

  it('still working: the date lead’s as-entered tail, and the reserve’s leads in the same form', () => {
    const dated = { ...(dateAnswer as object), draft: { ...draft, spendingStyle: guardrailsAtDefaults() } } as unknown as ModelAnswer
    const lead = pinnedLines(snapOf(dated), draft.startCalendarYear).lead
    expect(lead).toBe(slots.probabilityDateLeadAsEntered(pinnedLines(snapshotOf(dateAnswer), draft.startCalendarYear).lead, 'Guardrails'))
    expect(lead).toContain('without Guardrails')
    expect(pinnedLines(snapOf(dated), draft.startCalendarYear), 'no price, and spoken as it prints').toMatchObject({ price: null, spoken: lead })
    expect(reserveForms(snapOf(dated), draft.startCalendarYear).leads.every((l) => l.includes('without Guardrails'))).toBe(true)
  })
})

describe('the pinned box’s words where there is no reading (plan 4.0: the fallback names what it waits for)', () => {
  it('a plan missing a fact names it, never "isn’t ready"; a failed answer says so; an indeterminate one says there is not enough to read', () => {
    const { annualSpendingReal: _gone, ...noSpending } = DEV_SEEDS.retired
    const missing = pinnedLines({ ...snapshotOf({ kind: 'inputs-incomplete' } as ModelAnswer), draft: noSpending }, draft.startCalendarYear)
    expect(missing.lead).toBe(copy.answerIncomplete)
    expect(missing.second?.startsWith(copy.answerStillNeeded)).toBe(true)
    expect(pinnedLines(snapshotOf({ kind: 'compute-error' } as unknown as ModelAnswer), draft.startCalendarYear).lead).toBe(copy.answerError)
    const indeterminate = {
      kind: 'headline',
      tier: 'final',
      draft,
      inputKey: 'k1',
      result: { headline: { outcomeState: 'indeterminate', xOfTen: { value: 0, marginToEdge: 0 }, stateMarginToEdge: 0 } },
    } as unknown as ModelAnswer
    expect(pinnedLines(snapshotOf(indeterminate), draft.startCalendarYear).lead).toBe(copy.snapshotRingNoReading)
  })
})
