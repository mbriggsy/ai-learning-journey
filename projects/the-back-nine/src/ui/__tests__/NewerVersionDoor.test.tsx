// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NewerVersionDoor } from '../NewerVersionDoor'
import { copy } from '../copy'

/** The door's button and the line under it. What a press DOES is `openNewerVersion`'s (`updateApply.test.ts`). */
const openNewerVersion = vi.fn()
vi.mock('../updateApply', () => ({ openNewerVersion: () => openNewerVersion() as unknown }))

afterEach(() => {
  cleanup()
  openNewerVersion.mockReset()
})

const door = () => screen.getByRole('button', { name: copy.newerVersionGet })

describe('NewerVersionDoor', () => {
  it('while it looks, the button says so and a second press starts nothing', async () => {
    openNewerVersion.mockReturnValue(new Promise(() => {}))
    render(<NewerVersionDoor />)
    fireEvent.click(door())
    const busy = await screen.findByRole('button', { name: copy.newerVersionLooking })
    expect(busy).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(busy)
    expect(openNewerVersion).toHaveBeenCalledTimes(1)
  })

  it('on its way to the newer build it keeps the busy words and adds no line', async () => {
    openNewerVersion.mockResolvedValue('reloading')
    render(<NewerVersionDoor />)
    fireEvent.click(door())
    await screen.findByRole('button', { name: copy.newerVersionLooking })
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it.each([
    ['none', copy.newerVersionNone],
    ['held', copy.newerVersionHeld],
    ['failed', copy.newerVersionFailed],
  ])('a press that ends on %s says so under the button, as a status and never an alert, and the button can be pressed again', async (outcome, words) => {
    openNewerVersion.mockResolvedValue(outcome)
    render(<NewerVersionDoor />)
    fireEvent.click(door())
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(words))
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(door())
    expect(openNewerVersion).toHaveBeenCalledTimes(2)
  })

  it('the status line is in the page before any press, empty, so a screen reader hears it when it fills', () => {
    render(<NewerVersionDoor />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('a look that never ends is cut off after 30 seconds: it says it could not look, and the button works again', async () => {
    vi.useFakeTimers()
    try {
      openNewerVersion.mockReturnValue(new Promise(() => {}))
      render(<NewerVersionDoor />)
      fireEvent.click(door())
      await act(() => vi.advanceTimersByTimeAsync(29_000))
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
      await act(() => vi.advanceTimersByTimeAsync(1_500))
      expect(screen.getByRole('status')).toHaveTextContent(copy.newerVersionFailed)
      expect(door()).not.toHaveAttribute('aria-disabled', 'true')
    } finally {
      vi.useRealTimers()
    }
  })

  it('a press that throws says it did not work: it never claims there is no newer version', async () => {
    openNewerVersion.mockRejectedValue(new Error('chunk'))
    render(<NewerVersionDoor />)
    fireEvent.click(door())
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(copy.newerVersionFailed))
    expect(screen.queryByText(copy.newerVersionNone)).toBeNull()
  })
})
