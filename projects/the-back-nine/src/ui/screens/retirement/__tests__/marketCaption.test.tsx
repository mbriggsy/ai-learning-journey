// @vitest-environment jsdom
/**
 * The Market picker points at the caption that says which future is drawn (the council of 2026-12-14's item 3, section R
 * of U10's fix round 2): the kit's `Select` takes `describedByIds`, kept beside a refusal's own id; Analysis's frame marks
 * the note that prints the view's caption and hands its id to the picker; a caption the notes do not print points nowhere.
 * The words swap with the pick: no live region.
 */
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Select } from '../../../kit'
import { copy } from '../../../copy'
import { AnalysisRunsFrame } from '../AnalysisRunsFrame'

afterEach(cleanup)

const ITEMS = [
  { value: 'steady', label: 'Steady' },
  { value: 'rough', label: 'Rough' },
] as const

describe('Select’s describedByIds', () => {
  it('the box is described by the ids it is given, then by its refusal; with neither, by nothing', () => {
    render(
      <>
        <p id="cap">The caption.</p>
        <Select label="Market" items={ITEMS} value="rough" onValueChange={() => {}} describedByIds={['cap']} />
        <Select label="Plain" items={ITEMS} value="rough" onValueChange={() => {}} />
        <Select label="Refused" items={ITEMS} value={null} onValueChange={() => {}} describedByIds={['cap']} error="Pick one." />
      </>,
    )
    expect(screen.getByRole('combobox', { name: 'Market' })).toHaveAttribute('aria-describedby', 'cap')
    expect(screen.getByRole('combobox', { name: 'Market' })).toHaveAccessibleDescription('The caption.')
    expect(screen.getByRole('combobox', { name: 'Plain' })).not.toHaveAttribute('aria-describedby')
    const refused = screen.getByRole('combobox', { name: 'Refused' })
    expect(refused.getAttribute('aria-describedby')?.split(' ')[0]).toBe('cap')
    expect(refused).toHaveAccessibleDescription('The caption. Pick one.')
  })
})

describe('Analysis’s frame: the Market picker described by the caption its notes print', () => {
  const frame = (caption: string | undefined, notes: readonly string[]) =>
    render(
      <AnalysisRunsFrame
        tab="comparisons"
        charts={[{ id: 'assets', label: 'Invested assets' }]}
        chart="assets"
        onChart={() => {}}
        future="rough"
        onFuture={() => {}}
        body={<div>chart</div>}
        metrics={['A metric.']}
        notes={notes}
        {...(caption !== undefined ? { caption } : {})}
        updating={false}
        caveat={<p>caveat</p>}
      />,
    )

  it('the caption’s note carries the id the picker names; the other notes carry none', () => {
    frame('Rough words.', ['A chart note.', 'Rough words.', 'A state clause.'])
    const picker = screen.getByRole('combobox', { name: copy.taxStratMarketLabel })
    expect(picker).toHaveAccessibleDescription('Rough words.')
    const marked = document.querySelectorAll('[data-analysis-note][id]')
    expect([...marked].map((n) => n.textContent)).toEqual(['Rough words.'])
    expect(document.querySelector('[aria-live]'), 'the words swap with the pick, unannounced').toBeNull()
  })

  it('a caption the notes do not print, or none: the picker points nowhere', () => {
    frame('Not printed.', ['A chart note.'])
    expect(screen.getByRole('combobox', { name: copy.taxStratMarketLabel })).not.toHaveAttribute('aria-describedby')
    cleanup()
    frame(undefined, ['A chart note.'])
    expect(screen.getByRole('combobox', { name: copy.taxStratMarketLabel })).not.toHaveAttribute('aria-describedby')
  })
})
