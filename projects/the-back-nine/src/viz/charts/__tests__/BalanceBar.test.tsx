// @vitest-environment jsdom
/**
 * Gap 9's U7, pass 4's key (pinned in pass 5: the review's mutant reverted it and every test passed). `BalanceBar` holds
 * its options on a key so a re-render with the same picture hands Highcharts the same object; the spoken description is
 * part of the picture. A re-render with new words must hand the chart new options carrying them (a what-if landing beside
 * a styled plan changes "without Floor and Ceiling" to "without either side's spending rule"), and one with the same
 * words the very same object. The chart itself is stubbed: this pins what the component hands it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { Options } from 'highcharts/highcharts.src'
import { niceLattice } from '../../bandData'
import type { BalanceBarInput } from '../balanceBarOptions'

const handed: Options[] = []
vi.mock('../Chart', () => ({
  Chart: ({ options }: { readonly options: Options }) => {
    handed.push(options)
    return null
  },
}))

const { BalanceBar } = await import('../BalanceBar')

afterEach(() => {
  cleanup()
  handed.length = 0
})

const words = { title: 't', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' }
const props = (description: string): BalanceBarInput => ({
  role: 'alternative',
  median: 671_000,
  lattice: niceLattice(671_000),
  figure: '~$671k',
  axisDollar: (d) => `$${d}`,
  sideName: 'New what-if',
  point: 'p',
  description,
  words,
  height: 160,
})
const descriptionOf = (o: Options) => (o.accessibility as { readonly description?: string } | undefined)?.description

describe('BalanceBar hands the chart its current words', () => {
  it('a re-render with a new description hands new options carrying it; the same words hand the same object', () => {
    const OLD = 'Each side’s savings… The bars are drawn with spending as entered, without Floor and Ceiling.'
    const NEW = 'Each side’s savings… The bars are drawn with spending as entered, without either side’s spending rule.'
    const view = render(<BalanceBar {...props(OLD)} />)
    expect(descriptionOf(handed.at(-1)!)).toBe(OLD)
    const first = handed.at(-1)!
    view.rerender(<BalanceBar {...props(OLD)} />)
    expect(handed.at(-1), 'the same picture hands the same object').toBe(first)
    view.rerender(<BalanceBar {...props(NEW)} />)
    expect(descriptionOf(handed.at(-1)!), 'the new words reach the chart').toBe(NEW)
    expect(handed.at(-1)).not.toBe(first)
  })
})
