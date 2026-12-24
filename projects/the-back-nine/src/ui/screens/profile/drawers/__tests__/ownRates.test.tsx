// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { missingRequiredFacts } from '@intake/intakeMap'
import type { OwnRates } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../../copy'
import { DEV_SEEDS } from '../../../../devSeeds'
import { ownLinesOf, ownRatesLineOf } from '../../../../ownRatesLine'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'

afterEach(cleanup)

const retired = DEV_SEEDS.retired
const LABEL = { stockPct: copy.ownRatesStockLabel, bondPct: copy.ownRatesBondLabel, inflationPct: copy.ownRatesInflationLabel } as const

function open(ownRates?: OwnRates, readOnly = false) {
  const start: ScenarioDraft = ownRates === undefined ? retired : { ...retired, ownRates }
  const store = profileStore(start)
  render(<DrawerFor target={{ kind: 'own-rates' }} model={store.model} open readOnly={readOnly} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
  return {
    draft: () => store.model.getSnapshot().draft,
    type: (field: keyof typeof LABEL, text: string) => {
      const box = screen.getByLabelText(LABEL[field])
      act(() => box.focus())
      fireEvent.change(box, { target: { value: text } })
      act(() => box.blur())
    },
    save: () => act(() => fireEvent.click(screen.getByRole('button', { name: copy.profileDrawerSave }))),
  }
}

describe('the drawer', () => {
  it('opens blank on B9’s own figures, and the plan never waits for it', () => {
    const d = open()
    for (const label of Object.values(LABEL)) expect(screen.getByLabelText(label)).toHaveValue('')
    expect(screen.getByText('B9’s own figure is 8.15%, which is 5% after inflation.')).toBeInTheDocument()
    expect(screen.getByText('B9’s own figure is 4.03%, which is 1% after inflation.')).toBeInTheDocument()
    expect(missingRequiredFacts(retired)).toEqual([])
    d.save()
    expect(d.draft()).not.toHaveProperty('ownRates')
  })

  it('shows each figure after inflation as he enters it, and saves the percents he entered', () => {
    const d = open()
    d.type('stockPct', '7')
    // 1.07 / 1.03 = 1.0388.
    expect(screen.getByText('That is 3.9% after inflation. B9’s own figure is 5% after inflation.')).toBeInTheDocument()
    d.type('inflationPct', '2.4')
    // 1.07 / 1.024 = 1.0449.
    expect(screen.getByText('That is 4.5% after inflation. B9’s own figure is 5% after inflation.')).toBeInTheDocument()
    d.save()
    expect(d.draft().ownRates).toEqual({ stockPct: 7, inflationPct: 2.4 })
  })

  it('refuses a figure past the history, with the limit and its years, and keeps the plan as it was', () => {
    const d = open()
    d.type('stockPct', '20')
    d.type('bondPct', '8')
    d.save()
    // Stocks: 1.123 x 1.03 = 1.15669. Bonds: 1.026 x 1.03 = 1.05678.
    expect(screen.getByText('Enter 15.6% or less. Over any 30 years on file, stocks averaged at most 12.3% after inflation, from 1932 to 1961.')).toBeInTheDocument()
    expect(screen.getByText('Enter 5.6% or less. Over any 30 years on file, bonds averaged at most 2.7% after inflation, from 1966 to 1995.')).toBeInTheDocument()
    expect(d.draft()).not.toHaveProperty('ownRates')
  })

  it('takes the limit itself, and judges a growth figure against the inflation beside it', () => {
    const d = open()
    d.type('bondPct', '5.6')
    d.type('inflationPct', '2')
    d.save()
    expect(screen.getByText(/^Enter 4\.6% or less\./)).toBeInTheDocument()
    d.type('inflationPct', '3')
    d.save()
    expect(d.draft().ownRates).toEqual({ bondPct: 5.6, inflationPct: 3 })
  })

  it('refuses inflation past either end', () => {
    const d = open()
    d.type('inflationPct', '9')
    d.save()
    expect(screen.getByText('Enter 5.4% or less. Prices rose fastest in the 30 years from 1966 to 1995, by 5.4% a year.')).toBeInTheDocument()
    d.type('inflationPct', '1')
    d.save()
    expect(screen.getByText('Enter 1.9% or more. Prices rose slowest in the 30 years from 1928 to 1957, by 1.8% a year.')).toBeInTheDocument()
  })

  it('Clear blanks all three, and the Save puts B9’s figures back', () => {
    const d = open({ stockPct: 7, bondPct: 4, inflationPct: 2.5 })
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.ownRatesClear })))
    for (const label of Object.values(LABEL)) expect(screen.getByLabelText(label)).toHaveValue('')
    expect(d.draft().ownRates, 'nothing is saved before Save').toBeDefined()
    d.save()
    expect(d.draft()).not.toHaveProperty('ownRates')
  })

  it('Clear takes refusals and unreadable text with it, and focus lands on the first box', () => {
    const d = open({ stockPct: 7, bondPct: 4 })
    d.type('inflationPct', '9')
    d.save()
    d.type('bondPct', 'abc')
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.ownRatesClear })))
    expect(screen.queryByText(/^Enter 5\.4%/)).toBeNull()
    expect(screen.queryByText(copy.ownRatesInvalid)).toBeNull()
    expect(screen.getByLabelText(LABEL.stockPct)).toHaveFocus()
    d.save()
    expect(d.draft()).not.toHaveProperty('ownRates')
  })

  it('a new inflation takes back a growth refusal worked out beside the old one', () => {
    const d = open()
    d.type('bondPct', '8')
    d.save()
    expect(screen.getByText(/^Enter 5\.6% or less\./)).toBeInTheDocument()
    d.type('inflationPct', '5.4')
    expect(screen.queryByText(/^Enter 5\.6% or less\./)).toBeNull()
    d.save()
    // 1.026 x 1.054 = 1.0814.
    expect(d.draft().ownRates).toEqual({ bondPct: 8, inflationPct: 5.4 })
  })

  it('view only: the figures show, with no Clear', () => {
    open({ stockPct: 7 }, true)
    expect(screen.getByLabelText(LABEL.stockPct)).toHaveValue('7')
    expect(screen.queryByRole('button', { name: copy.ownRatesClear })).toBeNull()
  })
})

describe('the line on a page whose answer runs on his rates', () => {
  it('names each figure that is his, and is absent with none', () => {
    expect(ownRatesLineOf(retired)).toBeNull()
    expect(ownLinesOf(retired)).toBeNull()
    expect(ownLinesOf({ socialSecurityCutPct: 20, ownRates: { inflationPct: 2 } }), 'a year table says both').toBe(`${slots.ssCutOn(20)} Your answer uses your own figure for inflation, not B9’s.`)
    expect(ownRatesLineOf({ ownRates: { inflationPct: 2 } })).toBe('Your answer uses your own figure for inflation, not B9’s.')
    expect(ownRatesLineOf({ ownRates: { stockPct: 7, bondPct: 3, inflationPct: 2 } })).toBe('Your answer uses your own figures for stock growth, bond growth and inflation, not B9’s.')
  })
})
