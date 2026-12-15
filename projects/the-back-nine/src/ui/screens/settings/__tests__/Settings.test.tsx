// @vitest-environment jsdom
/**
 * The Settings page's lines as React draws them (U11 round 2, S1; the drawer-settings adversary's [1]). The page stays
 * mounted while the Living drawer's Saves move the plan under it (the shell opens the drawer over Settings), so each Save
 * re-renders the same rows. Lines were keyed by their text: two equal lines shared a key, and every re-render left a stale
 * copy behind, which outlived the condition that printed it. Lines are keyed by place and text, as values are.
 */
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { ScenarioDraft } from '@store/memoryModel'
import type { GuardrailsStyleV15 } from '@shared/model'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '../../../devSeeds'
import { planClockAnchor } from '../../../bandAnnotations'
import { Settings } from '../Settings'
import { lineText, settingsView, type SettingsView } from '../settingsView'

afterEach(cleanup)

const drawn = (seat: string): string[] =>
  [...document.querySelectorAll(`[data-assumption-seat="${seat}"] [data-settings-line]`)].map((p) => p.textContent ?? '')
const viewLines = (v: SettingsView, seat: string): string[] => v.rows.find((r) => r.seat === seat)?.lines.map(lineText) ?? []

describe('Settings draws each row’s lines as its view holds them, across re-renders (U11 round 2, S1)', () => {
  it('Saves that move a plan whose first person is past both ages leave no stale line behind', () => {
    // The adversary's household: `retired` on Guardrails, Alex 81 and Sam 79, both ages at their default 80.
    const R = DEV_SEEDS.retired
    const base = {
      ...R,
      people: [
        { ...R.people[0]!, currentAge: 81, birthYear: R.startCalendarYear - 81 },
        { ...R.people[1]!, currentAge: 79, birthYear: R.startCalendarYear - 79 },
      ],
      holdFigureReal: 46_800,
    } as unknown as ScenarioDraft
    const G = guardrailsAtDefaults()
    const anchor = planClockAnchor(base.startCalendarYear, base.startCalendarYear)
    const steps: ReadonlyArray<GuardrailsStyleV15> = [
      G,
      { ...G, skipInflationAfterLoss: false },
      { ...G, skipInflationAfterLoss: false, cutTriggerShare: 0.25 },
      { ...G, cutTriggerShare: 0.25 },
      // Both ages raised past Alex's 81: no age-past line is left in the view.
      { ...G, cutTriggerShare: 0.25, cutBeforeAge: 85, raiseBeforeAge: 85 },
    ]
    let rerender: ((ui: ReactElement) => void) | null = null
    const past = (lines: readonly string[]) => lines.filter((l) => l.includes('already 81')).length
    const drawnSteps: string[][] = []
    const viewSteps: string[][] = []
    for (const style of steps) {
      const v = settingsView({ draft: { ...base, spendingStyle: style }, tab: 'methodology', readOnly: false, anchor, trayDraft: null, committedRows: null, startRateNow: 0.0804724 })
      const el = <Settings view={v} onTab={() => {}} onDoor={() => {}} />
      if (rerender === null) rerender = render(el).rerender
      else rerender(el)
      drawnSteps.push(drawn('spending-rule'))
      viewSteps.push(viewLines(v, 'spending-rule'))
    }
    // The age-past lines each step draws: two (cut and raise) while Alex is past 80, none once both ages are 85.
    expect(drawnSteps.map(past), 'the “already 81” lines drawn at each step').toEqual([2, 2, 2, 2, 0])
    expect(viewSteps.map(past), '[test setup] the view’s own').toEqual([2, 2, 2, 2, 0])
    expect(drawnSteps).toEqual(viewSteps)
  })

  it('two lines that read alike are drawn twice, and a re-render drops both when the view does', () => {
    // A hand-built row, so the key is proved whatever the words: two equal lines, then the row without them.
    const R = DEV_SEEDS.retired
    const v = settingsView({ draft: R, tab: 'methodology', readOnly: false, anchor: planClockAnchor(R.startCalendarYear, R.startCalendarYear), trayDraft: null, committedRows: null })
    const seat = v.rows[0]!.seat
    const withRow = (lines: readonly string[]): SettingsView => ({ ...v, rows: [{ ...v.rows[0]!, lines }, ...v.rows.slice(1)] })
    const twice = withRow(['First.', 'Same words.', 'Middle.', 'Same words.', 'Last.'])
    const { rerender } = render(<Settings view={twice} onTab={() => {}} onDoor={() => {}} />)
    expect(drawn(seat)).toEqual(['First.', 'Same words.', 'Middle.', 'Same words.', 'Last.'])
    const moved = withRow(['Same words.', 'First.', 'Same words.', 'Last.'])
    rerender(<Settings view={moved} onTab={() => {}} onDoor={() => {}} />)
    expect(drawn(seat)).toEqual(['Same words.', 'First.', 'Same words.', 'Last.'])
    const gone = withRow(['First.', 'Last.'])
    rerender(<Settings view={gone} onTab={() => {}} onDoor={() => {}} />)
    expect(drawn(seat)).toEqual(['First.', 'Last.'])
  })
})
