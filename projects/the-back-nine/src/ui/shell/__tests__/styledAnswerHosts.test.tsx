// @vitest-environment jsdom
/**
 * What a household's spending style costs, DRAWN wherever the count it buys is: Snapshot, each Analysis tab, the answer
 * pinned over Cash Flows, and the page shown when the shell will not load. The sweep over every household
 * (`src/ui/__tests__/styledHeadline.test.ts`) reads the hosts' views, so a component, or the shell's own hand-over, that
 * dropped the line would pass it. One recorded household on each route (`budgetguardrails`: 9 of 10 with Guardrails, 7 of 10
 * without; `dateguardrails`: 2033 with Guardrails, 2035 without), through the real shell. Every word is typed by hand.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING } from '../../__tests__/styledAnswers'
import { appModel } from '../../appModel'
import { copy } from '../../copy'
import { enteredRuleScope, planRuleScope, snapshotRuleScope } from '../../ruleScope'
import type { Route } from '../routes'
import { ShellSlot } from '../ShellSlot'
import { PAGES, RoutedShell } from './routedShell'

vi.spyOn(appModel, 'recompute').mockResolvedValue(true)
vi.spyOn(appModel, 'dispatchSolve').mockResolvedValue(undefined)
afterEach(cleanup)

const { answer } = STYLED_RETIRED.higher
if (answer.kind !== 'headline') throw new Error('[test setup] an all-retired household')
const snapshot: MemoryModelSnapshot = { draft: answer.draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false }
const never = { request: () => new Promise<never>(() => {}) }
const lanes = { steady: never, rough: never }
const common = {
  save: { kind: 'clean' } as const,
  snapshot,
  lanes,
  ruleLanes: lanes,
  whatIfLanes: { many: never, steady: never, rough: never },
  compareLanes: { many: never, steady: never, rough: never },
  wallCalendarYear: answer.draft.startCalendarYear,
}

const PRICE = 'The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 18 of 100 futures fall to your Essential lines, the middle one for 9 years.'
const ROW = 'Less spending: typically 85% of plan in 2048. About 18 of 100 fall to your essentials.'

function open(route: Route, shown: MemoryModelSnapshot = snapshot): void {
  act(() => appModel.update(() => shown.draft))
  render(<RoutedShell {...common} snapshot={shown} wallCalendarYear={shown.draft.startCalendarYear} initialRoute={route} model={appModel} />)
}

describe('the price is drawn wherever the count it buys is', () => {
  it('Snapshot: under the ring that reads the count with the style, and read out with that ring, before the caveat', () => {
    open(PAGES.snapshot)
    const group = document.querySelector('[data-ring-reading]')!
    expect(group, 'the ring’s own grade, the style’s').toHaveTextContent('On track')
    expect(group.querySelector('[data-ring-basis]')).toHaveTextContent('With your Guardrails, your money lasts in 9 of 10 futures. Without it, 7 of 10.')
    const price = document.querySelector('[data-ring-price]')!
    expect(price.textContent).toBe(PRICE)
    expect(group.getAttribute('aria-describedby')?.split(' ')).toEqual([price.id])
    expect(document.querySelector('[data-rule-scope]')?.textContent).toBe('Every other figure on this page uses spending as entered, without Guardrails.')
    expect(document.querySelector('[data-ring-close]'), 'the clause on the plan as entered goes').toBeNull()
  })

  it.each(['probability', 'confidence', 'comparisons', 'savings', 'retirement-details'] as const)('Analysis, %s: beside the folder tabs, and for the phone right after the lead, one of the two at any width', (tab) => {
    open({ module: 'retirement', page: 'analysis', tab })
    const lead = document.querySelector('[data-intro-lead]')!
    expect(lead.firstElementChild?.textContent).toBe('On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.')
    const seats = [...document.querySelectorAll('[data-intro-price]')]
    expect(seats.map((e) => e.textContent)).toEqual([ROW, ROW])
    const [phone, row] = seats
    expect(phone!.previousElementSibling, 'on the phone it follows the lead').toBe(lead)
    expect(phone!.className.split(' ')).toContain('wide:hidden')
    expect(row!.className.split(' ')).toEqual(expect.arrayContaining(['hidden', 'wide:inline']))
    expect(document.querySelector('[data-intro-where]'), 'nothing to point at beside a price').toBeNull()
  })

  it('Stress Test: your plan’s row, under the chart with nothing to press, gives both counts and the cuts', () => {
    open({ module: 'retirement', page: 'stress-test' })
    const table = document.querySelector('[data-stress-table]')!
    expect(table.closest('details, [hidden], [aria-hidden="true"]')).toBeNull()
    expect([...table.querySelectorAll('[data-stress-row="baseline"] td, [data-stress-row="baseline"] dd')].map((c) => c.textContent)).toEqual([
      '9 of 10',
      '7 of 10',
      'About 95 of 100 futures have a year below your plan. 18 of them fall to your Essential lines, the middle one for 9 years.',
    ])
  })

  // The page prices a count with a style now, so "a count with Guardrails needs its costs beside it" is never why it reads none.
  it.each([
    ['failed', 'Every figure on this page uses spending as entered, without Guardrails. B9 couldn’t work out the count with Guardrails.'],
    ['hold', 'Every figure on this page uses spending as entered, without Guardrails. B9 can’t work out the count with Guardrails yet. It needs to know how much of your spending can’t be cut. Retirement expenses asks it, under Profile → Expenses.'],
    ['dateFailed', 'Every figure on this page uses spending as entered, without Guardrails. B9 couldn’t work out the count with Guardrails.'],
    ['essentials', 'Every figure on this page is without Guardrails. That’s because only the essentials have a date. For all your spending, B9 found none through 2036, with Guardrails or without it.'],
  ] as const)('Stress Test where the bars read no style (%s): the one line on it gives the real reason', (which, line) => {
    const { answer } = STYLED_ENTERED[which]
    if (answer.kind !== 'headline' && answer.kind !== 'date') throw new Error('[test setup]')
    open({ module: 'retirement', page: 'stress-test' }, { ...snapshot, draft: answer.draft, answer })
    expect(document.querySelector('[data-stress-table]'), '[test setup] no style read').toBeNull()
    const said = [...document.querySelectorAll('[data-stress-note]')].map((e) => e.textContent ?? '').filter((t) => t.startsWith('Every figure'))
    expect(said).toEqual([line])
  })

  it('Snapshot on the essentials’ own date gives that reason; a page that never reads a style keeps its own', () => {
    const { answer } = STYLED_ENTERED.essentials
    if (answer.kind !== 'date') throw new Error('[test setup]')
    const shown = { ...snapshot, draft: answer.draft, answer }
    const LINE = 'Every figure on this page is without Guardrails. That’s because only the essentials have a date. For all your spending, B9 found none through 2036, with Guardrails or without it.'
    open(PAGES.snapshot, shown)
    expect(document.querySelector('[data-rule-scope]')?.textContent).toBe(LINE)
    // The tax pages, Social Security and the rest read no style whatever the answer reads, so the date is not why.
    expect(planRuleScope(answer)).toContain('That’s because a count with Guardrails needs its costs beside it')
    expect([enteredRuleScope(answer), snapshotRuleScope(answer)]).toEqual([LINE, LINE])
  })

  it('Cash Flows: on its own line under the pinned lead, and held in the hidden copy at its widest', () => {
    open(PAGES.table)
    const box = document.querySelector('[data-cash-flows-intro]')!
    const price = box.querySelector('[data-pinned-price]')!
    expect(price.textContent).toBe(PRICE)
    expect(price.previousElementSibling?.textContent).toBe('On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.')
    expect(box.querySelector('[aria-hidden="true"]')).toHaveTextContent('the middle future spends 99% of your plan when Alex is 90. About 99 of 100 futures fall to your Essential lines, the middle one for 99 years.')
  })

  it('the page shown when the shell does not load: under the lead', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const shell = { ...common, route: PAGES.snapshot, onNavigate: vi.fn(), onHome: vi.fn() }
    render(<ShellSlot shell={shell} load={() => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))} />)
    expect(await screen.findByText(copy.workbenchLoadFailed)).toBeInTheDocument()
    const price = document.querySelector('[data-shell-failed] [data-pinned-price]')!
    expect(price.textContent).toBe(PRICE)
    expect(price.previousElementSibling?.textContent).toBe('On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.')
  })
})

describe('still working, the price is drawn right under the date it buys', () => {
  const { answer: dated } = STYLED_WORKING.sooner
  if (dated.kind !== 'date') throw new Error('[test setup] a still-working household')
  const working: MemoryModelSnapshot = { ...snapshot, draft: dated.draft, answer: dated }
  const WITHOUT = 'Stopping in 2033 without Guardrails: about 8 of 10 futures.'
  const LEAD = 'Your date is about 7 years out, around 2033, with your Guardrails. Without it, around 2035.'
  const COST = `The cost is less spending: the middle future spends 86% of your plan when Alex is 90. About 26 of 100 futures fall to your Essential lines, the middle one for 11 years. ${WITHOUT}`
  const LINE = `The cost is less spending: typically 86% of plan in 2058. About 26 of 100 fall to your Essential lines, typically for 11 years. ${WITHOUT}`
  const ESSENTIALS = 'If you cut your spending to the essentials alone for good, stopping around 2028 would have about 9 of 10 odds.'

  it('Snapshot: between the date and the ring, which stops in that year and is read out with it', () => {
    open(PAGES.snapshot, working)
    const price = document.querySelector('[data-ring-price]')!
    expect([price.previousElementSibling?.textContent, price.textContent]).toEqual([LEAD, COST])
    const group = document.querySelector('[data-ring-reading]')!
    expect(group).toHaveTextContent('9 of 10')
    expect(group).toHaveTextContent('if you stop in 2033')
    expect(price.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING, 'before the ring').toBeTruthy()
    expect(group.getAttribute('aria-describedby')?.split(' ')).toEqual([price.id])
    expect(document.querySelectorAll('[data-ring-basis], [data-ring-row], [data-ring-line], [data-ring-note]')).toHaveLength(0)
    // S13: the dials read the style's own rows too, and the fan names itself, so the page has no line on its figures.
    expect(document.querySelector('[data-rule-scope]')).toBeNull()
    // The style's lane has not landed (these lanes never answer): the dials wait, never the table's figures at 2035.
    const dials = [...document.querySelectorAll('[data-stat]')].map((e) => e.textContent ?? '')
    expect(dials).toHaveLength(2)
    for (const d of dials) {
      expect(d).toContain(copy.snapshotStatWaiting)
      expect(d).not.toMatch(/~\d/)
    }
  })

  it('Snapshot with no date: the count without the style under the ring, then the price, read out with it', () => {
    const { answer: neither } = STYLED_WORKING.neither
    if (neither.kind !== 'date') throw new Error('[test setup]')
    open(PAGES.snapshot, { ...snapshot, draft: neither.draft, answer: neither })
    const group = document.querySelector('[data-ring-reading]')!
    expect(group.querySelector('[data-ring-row]')).toHaveTextContent('Without Guardrails: 7 of 10')
    const price = document.querySelector('[data-ring-price]')!
    expect(price.previousElementSibling, 'after the ring').toBe(group)
    expect(price.textContent).toBe('The cost is less spending: the middle future spends 82% of your plan when Alex is 90. About 84 of 100 futures have a year below your plan.')
    expect(group.getAttribute('aria-describedby')?.split(' ')).toEqual([price.id])
  })

  it.each(['probability', 'confidence', 'comparisons', 'savings', 'retirement-details'] as const)('Analysis, %s: one line right after the lead, then the essentials’ own date', (tab) => {
    open({ module: 'retirement', page: 'analysis', tab }, working)
    const seats = [...document.querySelectorAll('[data-intro-price]')]
    expect(seats.map((e) => e.firstElementChild?.textContent)).toEqual([LINE])
    expect(seats[0]!.previousElementSibling!.firstElementChild?.textContent).toBe(LEAD)
    expect(seats[0]!.nextElementSibling?.textContent).toBe(ESSENTIALS)
    expect(document.querySelector('[data-intro-where]')).toBeNull()
  })

  it('Probability: under both rings the count without the style and no empty line, and your plan’s ring is described by its row and then by its date’s block', () => {
    open(PAGES.probability, working)
    expect([...document.querySelectorAll('[data-rule-row] > p > span:first-child')].map((e) => e.textContent)).toEqual(['Without Guardrails: 8 of 10', 'Without Guardrails: 8 of 10'])
    expect(document.querySelectorAll('[data-rule-caption], [data-half-price], [data-half-price-reserve]')).toHaveLength(0)
    for (const row of document.querySelectorAll('[data-rule-row]')) expect(row.children).toHaveLength(1)
    expect(document.querySelector('[data-ring-half="compared"]')!.getAttribute('aria-describedby')?.split(' ')).toEqual(['probability-rule-compared', 'probability-rule-date'])
    expect(document.querySelector('[data-ring-half="alternative"]')!.getAttribute('aria-describedby')).toBe('probability-rule-alternative')
  })

  it('Probability with no date: the price once, under both rings, and both are described by it', () => {
    const { answer: neither } = STYLED_WORKING.neither
    if (neither.kind !== 'date') throw new Error('[test setup]')
    open(PAGES.probability, { ...snapshot, draft: neither.draft, answer: neither })
    const prices = [...document.querySelectorAll('[data-half-price]')]
    expect(prices.map((e) => e.textContent)).toEqual(['The cost is less spending: the middle future spends 82% of your plan when Alex is 90. About 84 of 100 futures have a year below your plan.'])
    expect(prices[0]!.closest('[data-shared-notes]'), 'in the seat the halves share').not.toBeNull()
    for (const side of ['alternative', 'compared']) expect(document.querySelector(`[data-ring-half="${side}"]`)!.getAttribute('aria-describedby')?.split(' ')).toContain(prices[0]!.id)
  })

  it('Cash Flows: the price on its own line under the pinned date, then the notes', () => {
    open(PAGES.table, working)
    const price = document.querySelector('[data-cash-flows-intro] [data-pinned-price]')!
    expect(price.textContent).toBe(COST)
    expect(price.previousElementSibling?.textContent).toBe('Your date is about 7 years out, around 2033, with your Guardrails (about 9 of 10 futures). Without it, around 2035.')
    expect(document.querySelector('[data-cash-flows-intro]')).toHaveTextContent(ESSENTIALS)
  })

  it('the page shown when the shell does not load: under the date', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const shell = { ...common, snapshot: working, wallCalendarYear: dated.draft.startCalendarYear, route: PAGES.snapshot, onNavigate: vi.fn(), onHome: vi.fn() }
    render(<ShellSlot shell={shell} load={() => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))} />)
    expect(await screen.findByText(copy.workbenchLoadFailed)).toBeInTheDocument()
    expect(document.querySelector('[data-shell-failed] [data-pinned-price]')!.textContent).toBe(COST)
  })
})
