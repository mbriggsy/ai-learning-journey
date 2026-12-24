// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { missingRequiredFacts } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '../../../../copy'
import { DEV_SEEDS } from '../../../../devSeeds'
import { draftFromScenario } from '../../../../draftFromScenario'
import { scenarioFromDraft } from '../../../../scenarioFromDraft'
import { sizeBase } from '../../../retirement/stressView'
import { claimsSettledView, claimStrategies } from '../../../retirement/socialSecurityView'
import { railOffers } from '../../../../workbench/railChrome'
import { settingsRows } from '../../../settings/settingsView'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { incomeView } from '../../profileView'
import { SetupPeriodContext, type SetupPeriod } from '../setupPeriod'

/** The household's own Social Security cut: one box in either person's drawer, and every place that says it is on. */
afterEach(cleanup)

const retired = DEV_SEEDS.retired
const cutBy = (pct: number, d: ScenarioDraft = retired): ScenarioDraft => ({ ...d, socialSecurityCutPct: pct })

function open(draft: ScenarioDraft, index: 0 | 1 = 0, setup: SetupPeriod | null = null) {
  const store = profileStore(draft)
  const drawer = <DrawerFor target={{ kind: 'social-security', index }} model={store.model} open readOnly={false} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />
  render(setup === null ? drawer : <SetupPeriodContext.Provider value={setup}>{drawer}</SetupPeriodContext.Provider>)
  const type = (text: string) => {
    const box = screen.getByLabelText(copy.ssCutLabel)
    act(() => box.focus())
    fireEvent.change(box, { target: { value: text } })
    act(() => box.blur())
  }
  return { draft: () => store.model.getSnapshot().draft, type, save: () => act(() => fireEvent.click(screen.getByRole('button', { name: copy.profileDrawerSave }))) }
}

describe('the box', () => {
  it('starts blank, and one figure saves from either person’s drawer', () => {
    for (const index of [0, 1] as const) {
      const d = open(retired, index)
      expect(screen.getByLabelText(copy.ssCutLabel)).toHaveValue('')
      d.type('15')
      d.save()
      expect(d.draft().socialSecurityCutPct).toBe(15)
      expect(d.draft().people, 'the statement figures stay as entered').toEqual(retired.people)
      cleanup()
    }
  })

  it('blank or a typed 0 takes the field off the plan, and that plan still saves', () => {
    for (const text of ['', '0']) {
      const d = open(cutBy(15))
      d.type(text)
      d.save()
      expect('socialSecurityCutPct' in d.draft(), `"${text}"`).toBe(false)
      expect(scenarioFromDraft(d.draft()).ready).toBe(true)
      cleanup()
    }
  })

  it('refuses a figure over 100 on the box, and keeps the plan as it was', () => {
    const d = open(retired)
    d.type('101')
    d.save()
    expect(screen.getByText(copy.errSsCutRange)).toBeInTheDocument()
    expect('socialSecurityCutPct' in d.draft()).toBe(false)
  })

  it('setup never asks it, still shows one already saved, and it is never a missing fact', () => {
    const setup: SetupPeriod = { periodConfirmed: true, spendPeriodAnswered: true, answer: () => {} } as unknown as SetupPeriod
    open(retired, 0, setup)
    expect(screen.queryByLabelText(copy.ssCutLabel)).toBeNull()
    cleanup()
    open(cutBy(15), 0, setup)
    expect(screen.getByLabelText(copy.ssCutLabel)).toHaveValue('15')
    expect(missingRequiredFacts(retired)).toEqual([])
  })
})

describe('a cut goes through a save and back', () => {
  it('draft, saved plan, draft: the cut and everything else as they were', () => {
    const saved = scenarioFromDraft(cutBy(15))
    if (!saved.ready) throw new Error(saved.detail)
    expect(saved.scenario.socialSecurityCutPct).toBe(15)
    const back = draftFromScenario(saved.scenario)
    if (!back.ok) throw new Error(back.detail)
    expect(back.draft.socialSecurityCutPct).toBe(15)
    expect(back.draft.people).toEqual(retired.people)
  })
})

describe('where it is said', () => {
  const settingsRow = (d: ScenarioDraft) => settingsRows(d, false, { startCalendarYear: d.startCalendarYear, yearsSincePlanBuilt: 0 }, null).other.find((r) => r.seat === 'social-security-cut')!

  it('the Income cards keep the entered figure and add the cut only while it is on', () => {
    const labels = (d: ScenarioDraft) => incomeView(d, false).cards.filter((c) => c.id.startsWith('ss-')).map((c) => c.rows.filter((r) => r.label === copy.ssCutRow).map((r) => r.value))
    expect(labels(retired)).toEqual([[], []])
    expect(labels(cutBy(15))).toEqual([['15% less'], ['15% less']])
  })

  it('Settings always has the row, and opens the one drawer that holds the box', () => {
    expect(settingsRow(retired)).toMatchObject({ values: [copy.ssCutNone], lines: [copy.ssCutNobodyKnows], door: { kind: 'drawer', target: { kind: 'social-security', index: 0 } } })
    expect(settingsRow(cutBy(15)).values).toEqual(['15% less'])
  })

  it('a benefit already being paid is said as what B9 counts, never as what is paid today; all of it cut is no choice at all', () => {
    const collecting: ScenarioDraft = { ...retired, people: [{ ...retired.people[0], currentAge: 71, socialSecurityClaimAge: 70 }, { ...retired.people[1], currentAge: 71, socialSecurityClaimAge: 70 }] }
    const c = claimStrategies(cutBy(20, collecting))
    if (c.kind !== 'all-claimed') throw new Error(`[test setup] ${c.kind}`)
    const plain = claimStrategies(collecting)
    if (plain.kind !== 'all-claimed') throw new Error('[test setup]')
    expect(c.people[0]!.benefit / plain.people[0]!.benefit).toBeCloseTo(0.8, 3)
    expect(claimsSettledView(c.people, { kind: 'loading' } as never, null, 0, null, true).lines[1]).toContain('B9 counts a benefit of about')
    expect(claimStrategies(cutBy(100, collecting))).toEqual({ kind: 'none' })
  })

  it('Stress Test’s line starts from what the plan counts', () => {
    const bases = { savings: 1, stockWeight: 1, stockMean: 0, bondMean: 0, inflation: 0, statementFigures: [24_000, 18_000], planCutPct: 20, outOfPocket: undefined, raisesWorkingYear: false }
    expect(sizeBase('social-security', 10, bases)).toBe(
      'Your plan already counts 20% less than you entered: $2,000 and $1,500 a month at full retirement age. Here that becomes $1,800 and $1,350. Every benefit B9 works out from them is 10% smaller again.',
    )
  })
})

describe('the tray', () => {
  it('a benefit cut to nothing has no starting age to change, and a smaller one still has', () => {
    const waiting: ScenarioDraft = { ...retired, people: [{ ...retired.people[0], socialSecurityClaimAge: 70 }, { ...retired.people[1], socialSecurityClaimAge: 70 }] }
    expect(railOffers(cutBy(15, waiting), undefined).claims).toHaveLength(2)
    expect(railOffers(cutBy(100, waiting), undefined).claims).toEqual([])
  })
})
