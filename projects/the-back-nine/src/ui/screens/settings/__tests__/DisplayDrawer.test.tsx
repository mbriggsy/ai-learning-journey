// @vitest-environment jsdom
/**
 * The Display drawer (Act 6 · RC18): three switches whose lines follow their position, Save hands the copy over and
 * Cancel drops it. It opens in today's dollars, and the door names the dollars the page shows.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { copy } from '../../../copy'
import { DEFAULT_DISPLAY } from '../../../displaySettings'
import { DisplayDoor, DisplayDrawer } from '../DisplayDrawer'

afterEach(cleanup)

const openDrawer = (onSave = vi.fn(), onClose = vi.fn()) => {
  render(<DisplayDrawer open settings={DEFAULT_DISPLAY} onSave={onSave} onClose={onClose} />)
  return { dialog: screen.getByRole('dialog', { name: copy.displayTitle }), onSave, onClose }
}

describe('the Display drawer', () => {
  it('states today’s dollars and offers three switches: future dollars (off), one scale for both halves (on) and years instead of ages (off)', () => {
    const { dialog } = openDrawer()
    expect(within(dialog).getByText(copy.displayTodaysDollarsLine)).toBeInTheDocument()
    const switches = within(dialog).getAllByRole('switch')
    expect(switches).toHaveLength(3)
    expect(within(dialog).getByRole('switch', { name: copy.displaySameScale })).toBeChecked()
    expect(within(dialog).getByRole('switch', { name: copy.displayYears })).not.toBeChecked()
  })

  it('future dollars is off until he turns it on, and its line follows it', () => {
    const { dialog, onSave } = openDrawer()
    const future = within(dialog).getByRole('switch', { name: copy.displayFutureDollars })
    expect(future).not.toBeChecked()
    fireEvent.click(future)
    expect(within(dialog).getByText(copy.displayFutureDollarsLine)).toBeInTheDocument()
    expect(within(dialog).queryByText(copy.displayTodaysDollarsLine)).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
    expect(onSave).toHaveBeenCalledWith({ ...DEFAULT_DISPLAY, futureDollars: true })
  })

  it('each line follows its switch, and Save hands over the new choices', () => {
    const { dialog, onSave } = openDrawer()
    expect(within(dialog).getByText(copy.displayYearsOff)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('switch', { name: copy.displayYears }))
    expect(within(dialog).getByText(copy.displayYearsOn)).toBeInTheDocument()
    expect(within(dialog).getByText(copy.displaySameScaleOn)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('switch', { name: copy.displaySameScale }))
    expect(within(dialog).getByText(copy.displaySameScaleOff)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerSave }))
    expect(onSave).toHaveBeenCalledWith({ timeAxis: 'years', sameScale: false, futureDollars: false })
  })

  it('Cancel drops the moved switches: nothing is handed over', () => {
    const { dialog, onSave, onClose } = openDrawer()
    fireEvent.click(within(dialog).getByRole('switch', { name: copy.displayYears }))
    fireEvent.click(within(dialog).getByRole('button', { name: copy.profileDrawerCancel }))
    expect(onSave).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })
})

describe('the door beside the folder tabs', () => {
  it('names itself with its visible words, and opens the drawer; with no drawer, the plain words', () => {
    const onOpen = vi.fn()
    render(<DisplayDoor onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: copy.displayDoorLabel }))
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(copy.displayDoorLabel.toLowerCase()).toContain(copy.probabilityTodaysDollars.toLowerCase())
    cleanup()
    render(<DisplayDoor />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText(copy.probabilityTodaysDollars)).toBeInTheDocument()
  })

  it('on a page in future dollars it says so, seen and spoken', () => {
    render(<DisplayDoor onOpen={vi.fn()} future />)
    expect(screen.getByRole('button', { name: copy.displayFutureDoorLabel })).toHaveTextContent(copy.displayFutureDoor)
    expect(copy.displayFutureDoorLabel.toLowerCase()).toContain(copy.displayFutureDoor.toLowerCase())
  })
})
