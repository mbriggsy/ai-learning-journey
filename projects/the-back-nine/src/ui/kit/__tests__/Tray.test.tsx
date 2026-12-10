// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { PageFrame } from '../PageFrame'
import { Tray, TrayRefresh } from '../Tray'

/**
 * The tray's footer and its Refresh (b9-69; the register's *Stress Test's whole-file review leftovers…*, item (i)'s (2)
 * and (3)): the footer is its own block outside the rows at both sizes, and a Refresh that ran lands on the page's
 * heading, the phone's sheet shut first. A press that ran nothing stays where it is. Where the footer stands in the
 * window (the window's bottom edge, the sheet's foot) and where the page scrolls are a real browser's to say:
 * `e2e/rc-screens.spec.ts`' RC4b and RC11 arms.
 */
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** The phone tier: `useWide` reads the media query, and with none (plain jsdom) it reads wide. */
function onPhone(): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  )
}

function Page({ onRefresh }: { readonly onRefresh: () => boolean | void }) {
  const [open, setOpen] = useState(false)
  return (
    <PageFrame
      title="Stress Test"
      handle={{ label: 'Action items', open, onOpenChange: setOpen, controls: 'tray' }}
      tray={
        <Tray id="tray" open={open} onOpenChange={setOpen} title="Action items" closeLabel="Close the action items" footer={<TrayRefresh onRefresh={onRefresh}>Refresh</TrayRefresh>}>
          <label>
            A row
            <input />
          </label>
        </Tray>
      }
    >
      <p>The bars</p>
    </PageFrame>
  )
}

const heading = () => screen.getByRole('heading', { level: 1, name: 'Stress Test' })
const handle = () => screen.getByRole('button', { name: 'Action items' })

describe('Tray: the footer stands outside the rows, and a Refresh that ran lands on the page', () => {
  it('a wide window: the footer is its own block after the rows; Refresh runs, leaves the tray open and puts focus on the page’s heading', async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn()
    render(<Page onRefresh={onRefresh} />)
    await user.click(handle())
    const refresh = await screen.findByRole('button', { name: 'Refresh' })
    const foot = refresh.closest('[data-tray-foot]')
    expect(foot, 'the footer block').not.toBeNull()
    expect(foot!.contains(screen.getByLabelText('A row')), 'the rows sit outside the footer').toBe(false)
    await user.click(refresh)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(heading()).toHaveFocus()
    expect(handle()).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument()
  })

  it('a wide window: a press that ran nothing (false) keeps focus on Refresh', async () => {
    const user = userEvent.setup()
    render(<Page onRefresh={() => false} />)
    await user.click(handle())
    const refresh = await screen.findByRole('button', { name: 'Refresh' })
    await user.click(refresh)
    expect(refresh).toHaveFocus()
  })

  it('the phone’s sheet: the footer sits outside the rows’ scroll; Refresh runs, shuts the sheet and puts focus on the page’s heading', async () => {
    onPhone()
    const user = userEvent.setup()
    const onRefresh = vi.fn()
    render(<Page onRefresh={onRefresh} />)
    await user.click(handle())
    const sheet = await screen.findByRole('dialog', { name: 'Action items' })
    const refresh = screen.getByRole('button', { name: 'Refresh' })
    const foot = refresh.closest('[data-tray-foot]')
    expect(foot, 'the footer block').not.toBeNull()
    const scroller = screen.getByLabelText('A row').closest('.overflow-y-auto')
    expect(scroller, '[test setup] the rows’ scroll box').not.toBeNull()
    expect(scroller!.contains(refresh), 'Refresh sits outside the rows’ scroll').toBe(false)
    expect(sheet.contains(foot), 'the footer is the sheet’s own').toBe(true)
    await user.click(refresh)
    expect(onRefresh).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Action items' })).toBeNull())
    await waitFor(() => expect(heading()).toHaveFocus())
    expect(handle()).toHaveAttribute('aria-expanded', 'false')
  })

  it('the phone’s sheet: a press that ran nothing (false) leaves the sheet open; its X hands focus back to the handle', async () => {
    onPhone()
    const user = userEvent.setup()
    render(<Page onRefresh={() => false} />)
    await user.click(handle())
    await screen.findByRole('dialog', { name: 'Action items' })
    await user.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(screen.getByRole('dialog', { name: 'Action items' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close the action items' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Action items' })).toBeNull())
    await waitFor(() => expect(handle()).toHaveFocus())
  })

  it('the phone’s sheet: a Refresh’s landing is not kept for the next close: after it, the X hands focus back to the handle', async () => {
    onPhone()
    const user = userEvent.setup()
    render(<Page onRefresh={() => {}} />)
    await user.click(handle())
    await screen.findByRole('dialog', { name: 'Action items' })
    await user.click(screen.getByRole('button', { name: 'Refresh' }))
    await waitFor(() => expect(heading()).toHaveFocus())
    await user.click(handle())
    await screen.findByRole('dialog', { name: 'Action items' })
    await user.click(screen.getByRole('button', { name: 'Close the action items' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Action items' })).toBeNull())
    await waitFor(() => expect(handle()).toHaveFocus())
  })
})
