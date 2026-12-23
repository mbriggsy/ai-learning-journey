// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { ColdStart } from '../coldStart'
import { copy } from '@ui/copy'

afterEach(cleanup)

describe('ColdStart — the one calm entry frame', () => {
  it("renders R1's question as the face, the orientation line, and the pre-flight note", () => {
    render(<ColdStart onBegin={() => {}} onRestore={() => {}} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(copy.coldStartQuestion)
    expect(screen.getByText(copy.coldStartOrientation)).toBeTruthy()
    // The ACA sourcing-stall PRIMARY affordance (D1 affordance (a)): arrive prepared.
    expect(screen.getByText(copy.coldStartPreflight)).toBeTruthy()
  })

  it('Begin is the ONE primary action; the restore door is a quiet, subordinate whisper (not a peer)', () => {
    render(<ColdStart onBegin={() => {}} onRestore={() => {}} />)
    const begin = screen.getByRole('button', { name: copy.coldStartBegin })
    const restore = screen.getByRole('button', { name: copy.coldStartRestoreAction })
    // Visual hierarchy is load-bearing (back-nine-design: the subordinate affordance must never
    // compete with the primary action). Begin is the sole primary (the kit's blue Button); restore is a quiet link
    // (Act 6 · RC19: the kit's TextLink, no button variant at all).
    expect(begin).toHaveAttribute('data-variant', 'primary')
    expect(restore).not.toHaveAttribute('data-variant')
    expect(screen.queryAllByRole('button').filter((b) => b.getAttribute('data-variant') === 'primary')).toHaveLength(1)
    expect(screen.getByText(copy.coldStartRestorePrompt, { exact: false })).toBeTruthy()
  })

  it('Begin fires the single entry action — and never the restore door', () => {
    const onBegin = vi.fn()
    const onRestore = vi.fn()
    render(<ColdStart onBegin={onBegin} onRestore={onRestore} />)
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartBegin }))
    expect(onBegin).toHaveBeenCalledTimes(1)
    expect(onRestore).not.toHaveBeenCalled()
  })

  it('the restore door fires onRestore (the wiped/evicted-device backup path) — and never Begin', () => {
    const onBegin = vi.fn()
    const onRestore = vi.fn()
    render(<ColdStart onBegin={onBegin} onRestore={onRestore} />)
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartRestoreAction }))
    expect(onRestore).toHaveBeenCalledTimes(1)
    expect(onBegin).not.toHaveBeenCalled()
  })
})

describe('ColdStart — a setup kept in this browser', () => {
  it('leads with "Pick up where you left off"; Start over asks once, and its first button keeps the entries', () => {
    const onResume = vi.fn()
    const onStartOver = vi.fn(async () => true)
    render(<ColdStart onBegin={() => {}} onRestore={() => {}} kept="kept" onResume={onResume} onStartOver={onStartOver} />)
    expect(screen.getByRole('button', { name: copy.coldStartResume })).toHaveAttribute('data-variant', 'primary')
    expect(screen.queryByRole('button', { name: copy.coldStartBegin }), 'a new plan waits behind Start over').toBeNull()
    expect(screen.queryByRole('button', { name: copy.coldStartRestoreAction }), 'a restore would drop the kept entries').toBeNull()
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartStartOver }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(copy.coldStartStartOverWarn)
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartStartOverNo }))
    expect(onStartOver).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: copy.coldStartStartOver }), 'focus comes back to the button that asked').toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartResume }))
    expect(onResume).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartStartOver }))
    fireEvent.click(screen.getByRole('button', { name: copy.coldStartStartOverYes }))
    expect(onStartOver).toHaveBeenCalledTimes(1)
  })

  it('entries this version can’t open are named, never offered and never dropped without the ask', () => {
    render(<ColdStart onBegin={() => {}} onRestore={() => {}} kept="unreadable" />)
    expect(screen.getByText(copy.coldStartUnreadable)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.coldStartResume })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()
    // The way on is a newer build, and its door stands before the button that deletes the entries.
    const buttons = screen.getAllByRole('button').map((b) => b.textContent)
    expect(buttons.indexOf(copy.newerVersionGet)).toBeGreaterThanOrEqual(0)
    expect(buttons.indexOf(copy.newerVersionGet)).toBeLessThan(buttons.indexOf(copy.coldStartStartOver))
  })

  it('a read that failed says so and offers a reload: no door to a newer version, and never a new plan over the entries', () => {
    render(<ColdStart onBegin={() => {}} onRestore={() => {}} kept="unread" />)
    expect(screen.getByText(copy.coldStartUnread)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: copy.restoreRetry })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: copy.coldStartStartOver })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: copy.newerVersionGet })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.coldStartBegin })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.coldStartResume })).toBeNull()
  })

  it('entries this version CAN open carry no such door', () => {
    render(<ColdStart onBegin={() => {}} onRestore={() => {}} kept="kept" />)
    expect(screen.queryByRole('button', { name: copy.newerVersionGet })).toBeNull()
  })
})
