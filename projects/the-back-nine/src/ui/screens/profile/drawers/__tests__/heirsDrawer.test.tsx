// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../../copy'
import { DEV_SEEDS } from '../../../../devSeeds'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { familyView } from '../../profileView'

/** The heirs' card and drawer: equal until a share is typed, and never a sum other than 100% saved. */
afterEach(cleanup)

const retired = DEV_SEEDS.retired
const typed: ScenarioDraft = { ...retired, heirs: [{ id: 'a', name: 'Riley', sharePercent: 60 }, { id: 'b', name: 'Jordan', sharePercent: 40 }] }

function open(draft: ScenarioDraft) {
  const store = profileStore(draft)
  render(<DrawerFor target={{ kind: 'heirs' }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  const type = (box: HTMLElement, text: string) => {
    act(() => box.focus())
    fireEvent.change(box, { target: { value: text } })
    act(() => box.blur())
  }
  const press = (name: string) => act(() => fireEvent.click(screen.getByRole('button', { name })))
  return { heirs: () => store.model.getSnapshot().draft.heirs, draft: () => store.model.getSnapshot().draft, type, press, save: () => press(copy.profileDrawerSave), shares: () => screen.getAllByLabelText(copy.heirShareLabel), recompute: store.recompute }
}

describe('Your heirs', () => {
  it('opens on equal shares: three added, two named, saves no share on any', () => {
    const d = open(retired)
    d.press(copy.heirAddFirst)
    d.press(copy.heirAdd)
    d.press(copy.heirAdd)
    d.type(screen.getByLabelText(slots.heirNumbered(1)), ' Riley ')
    d.type(screen.getByLabelText(slots.heirNumbered(3)), 'Jordan')
    for (const box of d.shares()) expect(box).toHaveValue('')
    expect(screen.getByText(copy.heirsEqual)).toBeInTheDocument()
    d.save()
    const heirs = d.heirs()!
    expect(heirs.map(({ id: _id, ...h }) => h)).toEqual([{ name: 'Riley' }, {}, { name: 'Jordan' }])
    expect(new Set(heirs.map((h) => h.id)).size).toBe(3)
    expect(familyView(d.draft()).cards.at(-1)!.rows).toEqual([{ label: 'Riley', value: copy.heirShareEqual }, { label: 'Heir 2', value: copy.heirShareEqual }, { label: 'Jordan', value: copy.heirShareEqual }])
  })

  it('refuses a sum that is not 100% by its figure, changes nothing, and saves once it adds up', () => {
    const d = open(typed)
    d.type(d.shares()[1]!, '30')
    d.save()
    expect(screen.getByRole('alert')).toHaveTextContent('These add up to 90%. They must add up to 100%.')
    expect(d.shares().map((b) => (b as HTMLInputElement).value)).toEqual(['60', '30'])
    expect(d.heirs()).toBe(typed.heirs)
    d.type(d.shares()[0]!, '69.99')
    d.save()
    expect(screen.getByRole('alert')).toHaveTextContent('99.99%')
    d.type(d.shares()[0]!, '70')
    expect(screen.queryByRole('alert')).toBeNull()
    d.save()
    expect(d.heirs()).toEqual([{ id: 'a', name: 'Riley', sharePercent: 70 }, { id: 'b', name: 'Jordan', sharePercent: 30 }])
  })

  it('refuses a share on some heirs only, and a share of 0', () => {
    const d = open(typed)
    d.press(copy.heirAdd)
    d.save()
    expect(screen.getByRole('alert')).toHaveTextContent(copy.errHeirShareBlank)
    d.type(d.shares()[2]!, '0')
    d.save()
    expect(screen.getByRole('alert')).toHaveTextContent(copy.errHeirShareZero)
    expect(d.heirs()).toBe(typed.heirs)
  })

  it('“Make them equal” clears the typed shares, and the last heir deleted takes the field off the plan', () => {
    const d = open(typed)
    d.press(copy.heirsMakeEqual)
    d.save()
    expect(d.heirs()).toEqual([{ id: 'a', name: 'Riley' }, { id: 'b', name: 'Jordan' }])
    d.press(slots.heirDelete('Riley'))
    d.press(slots.heirDelete('Jordan'))
    d.save()
    expect('heirs' in d.draft()).toBe(false)
  })

  it('a Save with nothing changed is the same draft and asks for no run; blank is never still needed', () => {
    const d = open(typed)
    const before = d.draft()
    d.save()
    expect(d.draft()).toBe(before)
    expect(d.recompute).not.toHaveBeenCalled()
    expect(familyView(retired).cards.at(-1)).toMatchObject({ id: 'heirs', rows: [], note: copy.heirsCardBlank })
  })
})
