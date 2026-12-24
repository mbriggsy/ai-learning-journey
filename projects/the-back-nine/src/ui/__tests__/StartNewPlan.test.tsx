// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StartNewPlan } from '../StartNewPlan'
import { copy } from '../copy'

/**
 * The ask before the app's one delete of a saved plan. The session is mocked: these tests own the screen, and the store's own
 * battery (`session.test.ts`, "deleteUnreadablePlan") owns what may be deleted. What matters here: nothing is deleted before
 * the press, the button that keeps the plan leads, and no failure leaves the screen dead or silent.
 */
const deleteUnreadablePlan = vi.fn()
const getVaultSession = vi.fn(() => Promise.resolve({ deleteUnreadablePlan }))
vi.mock('../vaultSession', () => ({ getVaultSession: () => getVaultSession() }))

afterEach(() => {
  cleanup()
  deleteUnreadablePlan.mockReset()
  getVaultSession.mockReset()
  getVaultSession.mockImplementation(() => Promise.resolve({ deleteUnreadablePlan }))
})

const ask = () => screen.queryByRole('alertdialog', { name: copy.startNewAsk })
const keep = () => screen.getByRole('button', { name: copy.startNewNo })
const remove = () => screen.getByRole('button', { name: copy.startNewYes })

function open() {
  const onKeep = vi.fn()
  const onDeleted = vi.fn()
  render(<StartNewPlan onKeep={onKeep} onDeleted={onDeleted} />)
  return { onKeep, onDeleted }
}

describe('StartNewPlan — one ask before the saved plan is deleted', () => {
  it('PLANTED-FAIL: the ask stands before any delete, says what goes, and the button that keeps the plan comes first and holds the focus', () => {
    const { onDeleted } = open()
    expect(screen.getByRole('heading', { name: copy.coldStartBegin })).toBeInTheDocument()
    expect(ask()).toHaveAccessibleDescription(copy.startNewWarn)
    expect(within(ask()!).getAllByRole('button')).toEqual([keep(), remove()])
    expect(keep()).toHaveFocus()
    expect(keep()).toHaveAttribute('data-variant', 'primary')
    expect(remove()).toHaveAttribute('data-variant', 'secondary')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(deleteUnreadablePlan).not.toHaveBeenCalled()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('PLANTED-FAIL: "Keep the saved plan" goes back and deletes nothing', () => {
    const { onKeep, onDeleted } = open()
    fireEvent.click(keep())
    expect(onKeep).toHaveBeenCalledTimes(1)
    expect(deleteUnreadablePlan).not.toHaveBeenCalled()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('PLANTED-FAIL: the second click of a double-click deletes nothing: the first, on the link, put this button under the pointer', async () => {
    deleteUnreadablePlan.mockResolvedValue({ ok: true })
    const { onDeleted } = open()
    fireEvent.click(remove(), { detail: 2 })
    // Read off the screen at once: the session is asked only after an import, so "not called" alone would prove nothing.
    expect(remove()).not.toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(remove(), { detail: 1 })
    expect(remove(), '[non-vacuity] a press of its own does start it').toHaveAttribute('aria-disabled', 'true')
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1))
    expect(deleteUnreadablePlan).toHaveBeenCalledTimes(1)
  })

  it('"Delete the saved plan" asks the session ONCE; while it runs both buttons are withheld and neither does anything', async () => {
    let finish = (_: unknown): void => undefined
    deleteUnreadablePlan.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { onKeep, onDeleted } = open()
    remove().focus()
    fireEvent.click(remove())
    await waitFor(() => expect(deleteUnreadablePlan).toHaveBeenCalledTimes(1))
    for (const button of [keep(), remove()]) {
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).not.toBeDisabled()
    }
    expect(remove(), 'the keyboard focus stays on the pressed button').toHaveFocus()
    fireEvent.click(remove())
    fireEvent.click(keep())
    expect(onKeep).not.toHaveBeenCalled()
    expect(onDeleted).not.toHaveBeenCalled()
    finish({ ok: true })
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1))
    // Still withheld while the app reads what comes next, and the plan is never said to be there.
    fireEvent.click(keep())
    expect(onKeep).not.toHaveBeenCalled()
    expect(deleteUnreadablePlan).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it.each([
    { refusal: { ok: false, reason: 'open-in-another-tab' }, says: copy.startNewOpenElsewhere },
    { refusal: { ok: false, reason: 'write-failed', detail: 'torn' }, says: copy.startNewFailed },
  ])('$refusal.reason says so between the warning and the buttons; the ask stays, and the next press asks again', async ({ refusal, says }) => {
    deleteUnreadablePlan.mockResolvedValueOnce(refusal)
    deleteUnreadablePlan.mockResolvedValueOnce({ ok: true })
    const { onKeep, onDeleted } = open()
    fireEvent.click(remove())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(says)
    const FOLLOWS = Node.DOCUMENT_POSITION_FOLLOWING
    expect(screen.getByText(copy.startNewWarn).compareDocumentPosition(alert) & FOLLOWS).toBeTruthy()
    expect(alert.compareDocumentPosition(keep()) & FOLLOWS).toBeTruthy()
    expect(keep()).not.toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(keep())
    expect(onKeep, 'keeping the plan is still one press away').toHaveBeenCalledTimes(1)
    expect(onDeleted).not.toHaveBeenCalled()
    fireEvent.click(remove())
    expect(screen.queryByRole('alert'), 'the old refusal goes at the press').toBeNull()
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1))
  })

  it('PLANTED-FAIL: a plan that changed REPLACES the ask, its warning and both buttons with one reload', async () => {
    deleteUnreadablePlan.mockResolvedValue({ ok: false, reason: 'vault-exists' })
    const { onDeleted } = open()
    fireEvent.click(remove())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.startNewChanged)
    expect(ask()).toBeNull()
    expect(screen.queryByText(copy.startNewWarn)).toBeNull()
    const buttons = screen.getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual([copy.restoreRetry])
    expect(buttons[0]).toHaveAttribute('data-variant', 'primary')
    expect(buttons[0]).toHaveFocus()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it.each([
    { what: 'the call', fail: () => deleteUnreadablePlan.mockRejectedValueOnce(new Error('torn')) },
    { what: 'opening the session', fail: () => getVaultSession.mockRejectedValueOnce(new Error('the database would not open')) },
  ])('PLANTED-FAIL: $what rejecting shows the failure and frees the buttons, never a dead screen', async ({ fail }) => {
    fail()
    const { onDeleted } = open()
    fireEvent.click(remove())
    expect((await screen.findByRole('alert')).textContent).toBe(copy.startNewFailed)
    expect(onDeleted).not.toHaveBeenCalled()
    deleteUnreadablePlan.mockResolvedValueOnce({ ok: true })
    fireEvent.click(remove())
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1))
  })
})

describe('StartNewPlan — the words', () => {
  it('the open tab’s refusal names the rescue BEFORE it names closing that tab', () => {
    const says = copy.startNewOpenElsewhere
    expect(says.indexOf(copy.backupDoorCta)).toBeGreaterThan(-1)
    expect(says.indexOf(copy.backupDoorCta)).toBeLessThan(says.indexOf('close that tab'))
    expect(says, 'the button it says to press is the one on this screen').toContain(`“${copy.startNewYes}”`)
  })
})
