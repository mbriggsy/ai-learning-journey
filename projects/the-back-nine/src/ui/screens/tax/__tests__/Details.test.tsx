// @vitest-environment jsdom
/**
 * Tax → Details' Medicare table wiring for the estimate line (the yearly yield build's KTD11; U5's review): the line sits
 * under the table's notes, and its "Add them" goes out through the panel's own door (`onOpenDoor`), the account's drawer
 * at its form. A view with no line draws none.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { copy, slots } from '../../../copy'
import { DetailsPanel } from '../Details'
import type { DetailsView } from '../taxRunsView'

afterEach(cleanup)

const door = { kind: 'account', index: 0, facet: 'holdings', section: 'yield-form', accountId: 'acct-b' } as const
const table = (estimate: boolean): DetailsView => ({
  kind: 'table',
  heading: 'Medicare',
  columns: [{ id: 'year', header: copy.taxStratColYear, numeric: false, lead: true }],
  rows: [{ key: '0', cells: { year: '2030' } }],
  notes: ['The line note.'],
  ...(estimate ? { estimate: [{ source: 'estimate', line: slots.yieldEstimateLine('your', null, '20,400'), add: { link: copy.yieldEstimateAdd, door } }] } : {}),
  updating: false,
})

function renderPanel(view: DetailsView) {
  const onOpenDoor = vi.fn()
  render(
    <DetailsPanel
      view={view}
      table="medicare"
      onTable={() => {}}
      pick="plan"
      onPick={() => {}}
      future="steady"
      onFuture={() => {}}
      caveat={null}
      onOpenDoor={onOpenDoor}
    />,
  )
  return onOpenDoor
}

describe('DetailsPanel — the estimate line under the Medicare table', () => {
  it('draws the line after the notes, and “Add them” opens the account’s door through the panel', () => {
    const onOpenDoor = renderPanel(table(true))
    expect(document.querySelector('[data-yield-estimate]')).toHaveTextContent(slots.yieldEstimateLine('your', null, '20,400'))
    fireEvent.click(screen.getByRole('button', { name: copy.yieldEstimateAdd }))
    expect(onOpenDoor).toHaveBeenCalledWith(door)
  })

  it('a view with no line draws none', () => {
    renderPanel(table(false))
    expect(document.querySelector('[data-yield-estimate]')).toBeNull()
  })
})
