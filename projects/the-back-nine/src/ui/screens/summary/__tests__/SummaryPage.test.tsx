// @vitest-environment jsdom
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import { STYLED_RETIRED } from '../../../__tests__/styledAnswers'
import { appModel } from '../../../appModel'
import { copy } from '../../../copy'
import { RoutedShell, shownScreen } from '../../../shell/__tests__/routedShell'
import { SummaryPage } from '../SummaryPage'

vi.spyOn(appModel, 'recompute').mockResolvedValue(true)
vi.spyOn(appModel, 'dispatchSolve').mockResolvedValue(undefined)
const print = vi.fn()
vi.stubGlobal('print', print)
afterEach(() => {
  cleanup()
  print.mockClear()
})

const { answer } = STYLED_RETIRED.higher
if (answer.kind !== 'headline') throw new Error('[test setup] an all-retired household')
const snapshot: MemoryModelSnapshot = { draft: answer.draft, answer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false }
const never = { request: () => new Promise<never>(() => {}) }
const lanes = { steady: never, rough: never }

describe('Summary, the page he prints', () => {
  it('before the answer is finished there is no sheet, the button does nothing, and the reason stands beside it', () => {
    render(<SummaryPage headingRef={createRef()} gate={{ ready: false, words: copy.workbenchPinnedRefiguring }} view={null} onOpenFact={() => {}} />)
    const button = screen.getByRole('button', { name: 'Print or save as PDF' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAccessibleDescription('B9 prints only a finished answer. Updating your answer for your latest change.')
    fireEvent.click(button)
    expect(print).not.toHaveBeenCalled()
    expect(document.querySelector('[data-paper]'), 'nothing for the browser’s own Print to put on paper').toBeNull()
  })

  it('the PDF is named after the page, with no figure, and the old title comes back on leaving', () => {
    document.title = 'The Back Nine'
    const { unmount } = render(<SummaryPage headingRef={createRef()} gate={{ ready: false, words: '' }} view={null} onOpenFact={() => {}} />)
    expect(document.title).toBe('The Back Nine plan')
    unmount()
    expect(document.title).toBe('The Back Nine')
  })

  it('the lock menu and Snapshot both open it, and it is no nav word', () => {
    act(() => appModel.update(() => snapshot.draft))
    render(<RoutedShell save={{ kind: 'clean' }} snapshot={snapshot} lanes={lanes} ruleLanes={lanes} whatIfLanes={{ many: never, ...lanes }} compareLanes={{ many: never, ...lanes }} wallCalendarYear={snapshot.draft.startCalendarYear} initialRoute={{ module: 'dashboard', page: 'snapshot' }} model={appModel} />)
    expect(screen.queryByRole('link', { name: copy.shellPageSummary })).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: 'Open your plan on paper' }))
    expect(shownScreen()).toBe('summary')
    // The years have not landed (these lanes never answer), so nothing prints yet.
    expect(document.querySelector('[data-paper-off]')).toHaveTextContent('Working out your plan year by year…')
  })
})
