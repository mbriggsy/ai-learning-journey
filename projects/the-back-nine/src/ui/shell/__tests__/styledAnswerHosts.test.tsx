// @vitest-environment jsdom
/**
 * What a household's spending style costs, DRAWN wherever the count it buys is: Snapshot, each Analysis tab, the answer
 * pinned over Cash Flows, and the page shown when the shell will not load. The sweep over every household
 * (`src/ui/__tests__/styledHeadline.test.ts`) reads the hosts' views, so a component, or the shell's own hand-over, that
 * dropped the line would pass it. One recorded household here (`budgetguardrails`: 9 of 10 with Guardrails, 7 of 10
 * without), through the real shell. Every word is typed by hand.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import { STYLED_RETIRED } from '../../__tests__/styledAnswers'
import { appModel } from '../../appModel'
import { copy } from '../../copy'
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

const PRICE = 'The cost is less spending: typically 85% of your plan when Alex is 90; about 18 in 100 fall to your essentials, typically for 9 years.'
const ROW = 'Less spending: typically 85% of plan in 2048; about 18 in 100 fall to your essentials.'

function open(route: Route): void {
  act(() => appModel.update(() => snapshot.draft))
  render(<RoutedShell {...common} initialRoute={route} model={appModel} />)
}

describe('the price is drawn wherever the count it buys is', () => {
  it('Snapshot: under the ring that reads the count with the style, and read out with that ring, before the caveat', () => {
    open(PAGES.snapshot)
    const group = document.querySelector('[data-ring-reading]')!
    expect(group, 'the ring’s own grade, the style’s').toHaveTextContent('On track')
    expect(group.querySelector('[data-ring-basis]')).toHaveTextContent('With your Guardrails, the money lasts in 9 of 10 futures. Without it, in 7 of 10.')
    const price = document.querySelector('[data-ring-price]')!
    expect(price.textContent).toBe(PRICE)
    expect(group.getAttribute('aria-describedby')?.split(' ')).toEqual([price.id, 'r13-caveat'])
    expect(document.querySelector('[data-rule-scope]')?.textContent).toBe('Every other figure on this page uses spending as entered, without Guardrails.')
    expect(document.querySelector('[data-ring-close]'), 'the clause on the plan as entered goes').toBeNull()
  })

  it.each(['probability', 'confidence', 'comparisons', 'savings', 'retirement-details'] as const)('Analysis, %s: beside the folder tabs, and for the phone right after the lead, one of the two at any width', (tab) => {
    open({ module: 'retirement', page: 'analysis', tab })
    const lead = document.querySelector('[data-intro-lead]')!
    expect(lead.firstElementChild?.textContent).toBe('On track with your Guardrails: the money lasts in 9 of 10 futures. Without it, in 7 of 10.')
    const seats = [...document.querySelectorAll('[data-intro-price]')]
    expect(seats.map((e) => e.textContent)).toEqual([ROW, ROW])
    const [phone, row] = seats
    expect(phone!.previousElementSibling, 'on the phone it follows the lead').toBe(lead)
    expect(phone!.className.split(' ')).toContain('wide:hidden')
    expect(row!.className.split(' ')).toEqual(expect.arrayContaining(['hidden', 'wide:inline']))
    expect(document.querySelector('[data-intro-where]'), 'nothing to point at beside a price').toBeNull()
  })

  it('Cash Flows: on its own line under the pinned lead, and held in the hidden copy at its widest', () => {
    open(PAGES.table)
    const box = document.querySelector('[data-cash-flows-intro]')!
    const price = box.querySelector('[data-pinned-price]')!
    expect(price.textContent).toBe(PRICE)
    expect(price.previousElementSibling?.textContent).toBe('On track with your Guardrails: the money lasts in 9 of 10 futures. Without it, in 7 of 10.')
    expect(box.querySelector('[aria-hidden="true"]')).toHaveTextContent('typically 99% of your plan when Alex is 90; about 99 in 100 fall to your essentials, typically for 99 years.')
  })

  it('the page shown when the shell does not load: under the lead', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const shell = { ...common, route: PAGES.snapshot, onNavigate: vi.fn(), onHome: vi.fn() }
    render(<ShellSlot shell={shell} load={() => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))} />)
    expect(await screen.findByText(copy.workbenchLoadFailed)).toBeInTheDocument()
    const price = document.querySelector('[data-shell-failed] [data-pinned-price]')!
    expect(price.textContent).toBe(PRICE)
    expect(price.previousElementSibling?.textContent).toBe('On track with your Guardrails: the money lasts in 9 of 10 futures. Without it, in 7 of 10.')
  })
})
