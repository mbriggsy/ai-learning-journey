// @vitest-environment jsdom
/** Profile → Notes: his words go into the plan when he leaves the box, ask for no run, and are drawn as text. */
import '@testing-library/jest-dom/vitest'
import { useSyncExternalStore } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PLAN_NOTES_MAX } from '@shared/nameBounds'
import { scenarioIdentityKey } from '@shared/model'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { scenarioFromDraft } from '../../../scenarioFromDraft'
import { Notes } from '../Notes'
import { profileStore } from './profileStore'

afterEach(cleanup)

function open(planNotes?: string, readOnly = false) {
  const { model, recompute } = profileStore({ ...DEV_SEEDS.retired, ...(planNotes !== undefined ? { planNotes } : {}) })
  const Page = () => {
    const { draft } = useSyncExternalStore(model.subscribe, model.getSnapshot)
    return <Notes headingRef={null} title={copy.shellPageNotes} draft={draft} model={model} readOnly={readOnly} />
  }
  const { unmount } = render(<Page />)
  /** Whether a reload would be stopped by the browser's own warning. */
  const guarded = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
  return { model, recompute, unmount, guarded, box: () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: copy.planNotesLabel }) }
}

describe('Notes', () => {
  it('typing guards a reload; leaving the box writes the plan as typed, asks for no run, and drops the guard', () => {
    const { model, recompute, box, guarded } = open()
    const text = 'Pay stub of March.\n\n  <b>Bonus</b> left out. '
    fireEvent.change(box(), { target: { value: text } })
    expect(guarded()).toBe(true)
    expect('planNotes' in model.getSnapshot().draft).toBe(false)
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect('planNotes' in model.getSnapshot().draft, 'Enter is a new line, never a commit').toBe(false)
    fireEvent.blur(box())
    expect(model.getSnapshot().draft.planNotes).toBe(text)
    expect(box().value).toBe(text)
    expect(guarded()).toBe(false)
    expect(recompute).not.toHaveBeenCalled()
  })

  it('leaving the page with the cursor still in the box (the browser’s Back) keeps the words', () => {
    const { model, box, unmount } = open()
    fireEvent.change(box(), { target: { value: 'half a tho' } })
    unmount()
    expect(model.getSnapshot().draft.planNotes).toBe('half a tho')
  })

  it('a note counts as unsaved work; cleared or left blank, the plan is the one it was', () => {
    const { model, box } = open()
    const key = () => {
      const s = scenarioFromDraft(model.getSnapshot().draft)
      if (!s.ready) throw new Error(s.detail)
      return scenarioIdentityKey(s.scenario)
    }
    const before = key()
    for (const [text, same] of [['x', false], [' \n ', true], ['y', false], ['', true]] as const) {
      fireEvent.change(box(), { target: { value: text } })
      fireEvent.blur(box())
      expect(key() === before, JSON.stringify(text)).toBe(same)
    }
    expect('planNotes' in model.getSnapshot().draft).toBe(false)
  })

  it('the box stops at the limit the saved plan holds, and says it is full', () => {
    const { box } = open('x'.repeat(PLAN_NOTES_MAX - 1))
    expect(box()).toHaveAttribute('maxlength', String(PLAN_NOTES_MAX))
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.change(box(), { target: { value: 'x'.repeat(PLAN_NOTES_MAX) } })
    expect(screen.getByRole('status')).toHaveTextContent(slots.planNotesFull(PLAN_NOTES_MAX))
  })

  it('a read-only tab prints the notes as text, never as HTML, or says there are none', () => {
    open('One\n<b>two</b>', true)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(document.querySelector('[data-plan-notes]')!.textContent).toBe('One\n<b>two</b>')
    expect(document.querySelector('[data-plan-notes] b')).toBeNull()
    cleanup()
    open(undefined, true)
    expect(screen.getByText(copy.planNotesNone)).toBeInTheDocument()
  })
})
