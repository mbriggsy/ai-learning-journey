// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { WorkingYearCostV3, WorkingYearLeftOverV5 } from '@shared/model'
import type { MemoryModel, ScenarioDraft } from '@store/memoryModel'
import { intakeStepIds } from '@intake/steps'
import { buildDateInput, missingRequiredFacts, workingYearLedgerForRun } from '@intake/intakeMap'
import { expensesView } from '../../profileView'
import { itemizedWorkingYearCost, writeEnteredWorkingYearCost } from '@intake/workingYearQuote'
import { formatMoney } from '@intake/moneyFormat'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy, slots } from '../../../../copy'
import { tablePerson } from '../../../../workbench/tableRun'
import { setupPage, stepWalkIds } from '../../../setup/stepperView'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'

/**
 * The working-years drawer as the pay check's W step and money-picture step (Act 6 · RC14 ported these
 * arms from the walk's `src/intake/__tests__/workingCostStep.test.tsx`, deleted with `flow.tsx` and `questions.tsx`;
 * `docs/plans/features/working-year-pay-check-build-spec.md` U8, KTD3/4/5/17/21, rulings 10, 34 and 38; build 2's
 * left-over question, `working-year-surplus-build-spec.md` U7, R5/R6, KTD8/10, R13). Rendered through `DrawerFor` over the
 * real store (`profileStore`), as the shell and the first-run stepper mount it: the W families open the face alone
 * (`costOnly`, the stepper's Expenses W card, the walk's W step), the money-picture and left-over families the whole
 * drawer (Goals' money picture card, the walk's last step).
 *
 * THE WALK'S CONTINUE IS THE DRAWER'S SAVE. Where the walk held on its W step, Save is refused: the gate's words (or the
 * figure's own) show at the fork or at the figure and the store's draft is untouched. Where the walk went on, Save passes
 * and the store holds the W the walk wrote. Every expected figure is typed by hand, as the walk's arms typed them.
 *
 * Retired with the walk (each named in the RC14 port's report): the step counts (the stepper's six pages are fixed;
 * which walk steps sit on each is the sequence arm below), Back's discard of a refused figure and the arrival-fresh face
 * (nothing refused ever leaves the drawer's buffer, and no error shows before a Save), and "Continue completes the walk".
 */

afterEach(cleanup)

// ── fixtures ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** `date`'s household with no W: quote $84,000 a year, shown as $7,000 a month. */
const dateNoW = (): ScenarioDraft => {
  const { workingYearCost: _none, ...rest } = DEV_SEEDS.date
  return rest
}
const confirmed = (quotedReal: number, stateTaxReading: WorkingYearCostV3['stateTaxReading'] = 'unpriced'): WorkingYearCostV3 => ({
  kind: 'confirmed',
  quotedReal,
  stateTaxReading,
})
/** `d` with the left-over answer replaced (`undefined`: the key absent, R1's "unanswered"). */
const withLeftOver = (d: ScenarioDraft, answer: WorkingYearLeftOverV5 | undefined): ScenarioDraft => {
  const { workingYearLeftOver: _drop, ...rest } = d
  return answer === undefined ? rest : { ...rest, workingYearLeftOver: answer }
}
/** Build 2's figures, the plan's or a seed's documented ones: `date`'s printed year-0 Left over is $16,985, and
 *  `datesavedmoved` stores $16,985 against a live $27,537 (its seed docblock, hand-derived by `year0check.mts`). */
const LEFT_OVER_DATE = 16_985
const LEFT_OVER_MOVED_LIVE = 27_537

// ── the drawer ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** Mount the drawer over `model` (a reopen is a fresh mount over the same store, as the host keys each open). */
function mount(model: MemoryModel, costOnly: boolean, onClose = vi.fn()) {
  render(
    <DrawerFor
      target={costOnly ? { kind: 'working-cost', costOnly: true } : { kind: 'working-cost' }}
      model={model}
      open
      readOnly={false}
      onClose={onClose}
      onClosed={() => {}}
      finalFocus={() => null}
    />,
  )
  return onClose
}
/** The W question alone (the stepper's Expenses W card: the walk's W step). */
function openW(start: ScenarioDraft) {
  const store = profileStore(start)
  const onClose = mount(store.model, true)
  return { ...store, onClose }
}
/** The whole drawer (the money picture and the left-over question below the W question). */
function openAll(start: ScenarioDraft) {
  const store = profileStore(start)
  const onClose = mount(store.model, false)
  return { ...store, onClose, dialog: screen.getByRole('dialog', { name: copy.profileWorkingCostName }) }
}

/** Save: the walk's Continue. */
const save = () => act(() => fireEvent.click(screen.getByRole('button', { name: copy.profileDrawerSave })))
const stored = (m: MemoryModel) => m.getSnapshot().draft.workingYearCost
const storedLeftOver = (m: MemoryModel) => m.getSnapshot().draft.workingYearLeftOver
/** A refused Save: the alert says `words`, the store's draft is the one it was. */
const expectRefused = (m: MemoryModel, before: ScenarioDraft, words: string) => {
  expect(screen.getByRole('alert')).toHaveTextContent(words)
  expect(m.getSnapshot().draft, 'nothing refused reaches the store').toBe(before)
}

/** A box by its label in either unit: each label says the unit chosen beside it. */
const eitherLabel = (year: string, month: string) => (content: string) => content === year || content === month
const spendBox = () => screen.getByLabelText(eitherLabel(copy.workingCostSpendLabel, copy.workingCostSpendLabelMonth))
const premiumBox = () => screen.getByLabelText(eitherLabel(copy.workingCostPremiumsLabel, copy.workingCostPremiumsLabelMonth))
const typeInto = (input: HTMLElement, value: string) => {
  fireEvent.focus(input)
  fireEvent.change(input, { target: { value } })
  fireEvent.blur(input)
}
const total = () => document.querySelector<HTMLElement>('[data-working-cost-total]')!
const premiumHelp = () => [...document.querySelectorAll('[data-working-cost-premium-help] p')].map((p) => p.textContent)
/** The answer the two boxes store: the sum, with the premiums beside it. */
const twoPart = (amountReal: number, premiumsReal: number, entryPeriod: 'month' | 'year', stateTaxReading: WorkingYearCostV3['stateTaxReading'] = 'unpriced'): WorkingYearCostV3 => ({
  kind: 'entered',
  amountReal,
  entryPeriod,
  stateTaxReading,
  premiumsReal,
})
const describedTextsOf = (el: HTMLElement) =>
  (el.getAttribute('aria-describedby') ?? '').split(' ').filter((i) => i !== '').map((i) => document.getElementById(i)?.textContent)

// ── the left-over question ───────────────────────────────────────────────────────────────────────────────────────────

type LeftOverLabel = 'workingLedgerLeftOverSaved' | 'workingLedgerLeftOverSpent' | 'workingLedgerLeftOverNotSure'
const LEFT_OVER_LABELS: readonly LeftOverLabel[] = ['workingLedgerLeftOverSaved', 'workingLedgerLeftOverSpent', 'workingLedgerLeftOverNotSure']
const leftOverRadio = (labelKey: LeftOverLabel) => screen.getByRole('radio', { name: copy[labelKey] })
const pickLeftOver = (labelKey: LeftOverLabel) => fireEvent.click(leftOverRadio(labelKey))
const leftOverGroup = () => screen.getByRole('group', { name: copy.workingLedgerLeftOverLegend })
const queryLeftOverGroup = () => screen.queryByRole('group', { name: copy.workingLedgerLeftOverLegend })
/** Either check sentence, by its words before the first figure: the absence arms query this. */
const [CHECK_PREFIX = ''] = slots.workingLedgerLeftOverCheckNoDeposits('§').split('§')
const CHECK_WORDS = (ownText: string) => CHECK_PREFIX.length > 0 && ownText.startsWith(CHECK_PREFIX)

/** Every text node in the page's body on one side of `el`, in document order ("below": after it and outside it). */
const textBeside = (el: HTMLElement, side: 'above' | 'below'): string => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const parts: string[] = []
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    const pos = el.compareDocumentPosition(n)
    const keep =
      side === 'above'
        ? (pos & Node.DOCUMENT_POSITION_PRECEDING) !== 0
        : (pos & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 && (pos & Node.DOCUMENT_POSITION_CONTAINED_BY) === 0
    if (keep) parts.push(n.textContent ?? '')
  }
  return parts.join('|')
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

describe('where the pay check’s two questions sit (KTD17; the stepper places them now)', () => {
  it('W and the money picture close the DATE route, W on Expenses (the question alone) and the picture last on Goals (the whole drawer); neither on the all-retired route', () => {
    const d = dateNoW()
    expect(intakeStepIds(d).slice(-3)).toEqual(['other-income', 'working-cost', 'working-ledger'])
    expect(stepWalkIds(d, 'expenses').at(-1)).toBe('working-cost')
    expect(stepWalkIds(d, 'goals').at(-1)).toBe('working-ledger')
    const expenses = setupPage(d, 'expenses')
    const goals = setupPage(d, 'goals')
    if (expenses.kind !== 'cards' || goals.kind !== 'cards') throw new Error('[test setup] both are card pages')
    expect(expenses.view.cards.find((c) => c.id === 'working-cost')?.target).toEqual({ kind: 'working-cost', costOnly: true })
    expect(goals.view.cards.at(-1)).toMatchObject({ id: 'money-picture', target: { kind: 'working-cost' } })
    // Every worker flipped to retired (and the seed's own retired household): both questions leave.
    const allRetired: ScenarioDraft = { ...d, people: [{ ...d.people[0], workStatus: 'retired', retirementAge: 58 }, d.people[1]!] }
    for (const [name, r] of [['flipped', allRetired], ['retired', DEV_SEEDS.retired]] as const) {
      expect(intakeStepIds(r), name).not.toContain('working-cost')
      expect(intakeStepIds(r), name).not.toContain('working-ledger')
      const e = setupPage(r, 'expenses')
      const g = setupPage(r, 'goals')
      if (e.kind !== 'cards' || g.kind !== 'cards') throw new Error('[test setup] both are card pages')
      expect(e.view.cards.map((c) => c.id), name).not.toContain('working-cost')
      expect(g.view.cards.map((c) => c.id), name).not.toContain('money-picture')
    }
  })
})

describe('the W question — what they spend now and their health premiums, added up (his sit-down’s notes 19 and 20)', () => {
  it('opens on two blank boxes by the month, no yes or no and no alert, with the sum waiting', () => {
    openW(dateNoW())
    expect(spendBox()).toHaveValue('')
    expect(premiumBox()).toHaveValue('')
    expect(screen.getByRole('radio', { name: copy.periodMonth })).toBeChecked()
    expect(screen.getAllByRole('radio').map((r) => r.closest('label')?.textContent)).toEqual([copy.profileLivingApproachOne, copy.profileLivingApproachBudget, copy.periodMonth, copy.periodYear])
    expect(screen.getByRole('radio', { name: copy.profileLivingApproachOne }), 'one figure until they say otherwise, as on the retirement card').toBeChecked()
    expect(total()).toHaveTextContent(copy.workingCostTotalWaiting)
    expect(screen.getByText(copy.workingCostCovers)).toBeInTheDocument()
    expect(screen.queryByText(copy.workingCostPremiumsNotAsked), 'nothing was ever answered').toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('7,000 and 900 a month save as $94,800 a year, the $10,800 of premiums beside it, and the sum says both units', () => {
    const { model, onClose } = openW(dateNoW())
    typeInto(spendBox(), '7000')
    expect(total(), 'one box in: still waiting').toHaveTextContent(copy.workingCostTotalWaiting)
    typeInto(premiumBox(), '900')
    expect(total()).toHaveTextContent('Total: $7,900 a month, or $94,800 a year.')
    save()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(stored(model)).toStrictEqual(twoPart(94_800, 10_800, 'month'))
  })

  it('a 0 premium is an answer', () => {
    const { model } = openW(dateNoW())
    typeInto(spendBox(), '7000')
    typeInto(premiumBox(), '0')
    save()
    expect(stored(model)).toStrictEqual(twoPart(84_000, 0, 'month'))
  })

  it('a Save with nothing typed is refused at the first box', () => {
    const start = dateNoW()
    const { model } = openW(start)
    save()
    expectRefused(model, start, copy.errWorkingCostUnanswered)
    expect(spendBox()).toHaveAttribute('aria-invalid', 'true')
  })

  // Note 34: half filled, it saves. What is typed is kept, no answer runs on it, and the card says what is still to enter.
  const half = (m: MemoryModel) => m.getSnapshot().draft.workingYearCostStarted
  const cardSays = (m: MemoryModel) => expensesView(m.getSnapshot().draft).cards.find((c) => c.id === 'working-cost')!.rows[0]!.value
  it.each([
    ['spending with no premiums', () => typeInto(spendBox(), '7000'), { entryPeriod: 'month', spendingReal: 84_000 }, 'Not finished yet. Still to enter: your health premiums.', ['7,000', '']],
    ['premiums with no spending', () => typeInto(premiumBox(), '900'), { entryPeriod: 'month', premiumsReal: 10_800 }, 'Not finished yet. Still to enter: what you spend now.', ['', '900']],
  ] as const)('%s saves as typed: no answer runs, the card says what is owed, and it opens again on the same boxes', (_what, type, kept, words, boxes) => {
    const { model } = openW(dateNoW())
    type()
    save()
    expect(screen.queryByRole('alert')).toBeNull()
    expect([stored(model), half(model)]).toStrictEqual([undefined, kept])
    const d = model.getSnapshot().draft
    expect(missingRequiredFacts(d).map((m) => m.labelKey)).toEqual(['profileWorkingCostName'])
    expect(buildDateInput(d)).toBeNull()
    expect(cardSays(model)).toBe(words)
    cleanup()
    mount(model, true)
    expect([spendBox(), premiumBox()].map((b) => (b as HTMLInputElement).value)).toEqual(boxes)
    expect(document.body, 'B9 did ask for the premiums').not.toHaveTextContent(copy.workingCostPremiumsNotAsked)
    save()
    expect(model.getSnapshot().draft, 'saved again untouched, nothing moves').toBe(d)
  })

  it('the box still owed finishes it: the answer lands and the half goes in the same write; cleared instead, the half goes and nothing is kept', () => {
    const { model } = openW({ ...dateNoW(), workingYearCostStarted: { entryPeriod: 'month', spendingReal: 84_000 } })
    let writes = 0
    const both: boolean[] = []
    const off = model.subscribe(() => { writes += 1; both.push(stored(model) !== undefined && half(model) !== undefined) })
    typeInto(premiumBox(), '900')
    save()
    off()
    expect([stored(model), 'workingYearCostStarted' in model.getSnapshot().draft]).toStrictEqual([twoPart(94_800, 10_800, 'month'), false])
    expect(writes, '[non-vacuity] the store was written').toBeGreaterThan(0)
    expect(both.some(Boolean), 'never both, at any write').toBe(false)
    cleanup()
    const cleared = openW({ ...dateNoW(), workingYearCostStarted: { entryPeriod: 'month', spendingReal: 84_000 } })
    typeInto(spendBox(), '')
    save()
    expect(screen.queryByRole('alert')).toBeNull()
    expect([stored(cleared.model), 'workingYearCostStarted' in cleared.model.getSnapshot().draft]).toStrictEqual([undefined, false])
  })

  it('a finished answer wins: over one a cleared box is refused as before, and a plan holding both reads the answer and drops the half at the next Save', () => {
    const start: ScenarioDraft = { ...DEV_SEEDS.date, workingYearCost: twoPart(94_800, 10_800, 'month'), workingYearCostStarted: { entryPeriod: 'year', spendingReal: 12 } }
    const { model } = openW(start)
    expect([spendBox(), premiumBox()].map((b) => (b as HTMLInputElement).value)).toEqual(['7,000', '900'])
    expect(cardSays(model)).toContain('$94,800')
    expect(missingRequiredFacts(start)).toEqual([])
    expect(JSON.stringify(buildDateInput(start)), 'no run reads the half').toBe(JSON.stringify(buildDateInput({ ...start, workingYearCostStarted: undefined })))
    typeInto(premiumBox(), '')
    save()
    expectRefused(model, start, copy.errWorkingCostPremiumsRequired)
    typeInto(premiumBox(), '1,000')
    save()
    expect([stored(model), 'workingYearCostStarted' in model.getSnapshot().draft]).toStrictEqual([twoPart(96_000, 12_000, 'month'), false])
  })

  it('a figure saved half filled was never asked its unit, so finishing it asks', () => {
    const { model } = openW({ ...dateNoW(), workingYearCostStarted: { entryPeriod: 'month', spendingReal: 1_080_000 } })
    typeInto(premiumBox(), '0')
    save()
    expect(screen.getByRole('alert')).toHaveTextContent(copy.periodConfirmPrompt)
    expect(stored(model)).toBeUndefined()
  })

  it('$0 of spending is refused even beside a premium, which the total alone would let through', () => {
    const start = dateNoW()
    const { model } = openW(start)
    typeInto(spendBox(), '0')
    typeInto(premiumBox(), '900')
    expect(total()).toHaveTextContent(copy.workingCostTotalWaiting)
    save()
    expectRefused(model, start, copy.errWorkingCostZero)
    typeInto(spendBox(), '5000')
    save()
    expect(stored(model)).toStrictEqual(twoPart(70_800, 10_800, 'month'))
  })

  it('the unit keeps the digits in both boxes and changes what they mean', () => {
    const { model } = openW(dateNoW())
    typeInto(spendBox(), '70000')
    typeInto(premiumBox(), '9000')
    fireEvent.click(screen.getByRole('radio', { name: copy.periodYear }))
    expect(spendBox()).toHaveValue('70,000')
    expect(premiumBox()).toHaveValue('9,000')
    expect(total()).toHaveTextContent('or $79,000 a year.')
    save()
    expect(stored(model)).toStrictEqual(twoPart(79_000, 9_000, 'year'))
  })

  it.each([
    [undefined, true, copy.workingCostLeaveOut],
    ['elsewhere', true, copy.workingCostLeaveOut],
    ['PA', true, copy.workingCostLeaveOut],
    ['NC', false, copy.workingCostLeaveOutState],
    ['FL', false, copy.workingCostLeaveOut],
  ] as const)('what to add and leave out follows the state (%s): its tax on pay is asked for exactly where B9 does not work it out', (state, countIt, leaveOut) => {
    const { retirementState: _s, ...rest } = dateNoW()
    openW(state === undefined ? rest : { ...rest, retirementState: state })
    expect(screen.getByText(copy.workingCostSpendAlso)).toBeInTheDocument()
    expect(screen.queryByText(copy.workingCostSpendStateTax) !== null).toBe(countIt)
    const list = screen.getByText(copy.workingCostLeaveOutLead).nextElementSibling as HTMLElement
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual([copy.workingCostLeaveOutPremiums, leaveOut, copy.workingCostLeaveOutSavings])
    expect(screen.getByText(leaveOut)).toBeInTheDocument()
    // Each box reads its own help to a screen reader.
    expect(describedTextsOf(spendBox()).join(' ')).toContain(copy.workingCostSpendHelp)
    expect(describedTextsOf(spendBox()).join(' ')).toContain(leaveOut)
    expect(describedTextsOf(premiumBox()).join(' ')).toContain(copy.workingCostPremiumsHelp)
  })

  it('only what applies (note 18): a worker of 64 or older brings in their Medicare premium, and someone already stopped theirs to leave out', () => {
    const { enrolledPremiumMonthlyToday: _later, ...health } = dateNoW().health
    const d: ScenarioDraft = { ...dateNoW(), health }
    const with_ = (a: Partial<ScenarioDraft['people'][number]>, b: Partial<ScenarioDraft['people'][number]>): ScenarioDraft => ({
      ...d,
      people: [{ ...d.people[0], ...a }, { ...d.people[1]!, ...b }],
    })
    openW(with_({ workStatus: 'working', currentAge: 55 }, { workStatus: 'working', currentAge: 54 }))
    expect(premiumHelp()).toEqual([copy.workingCostPremiumsHelp])
    cleanup()
    openW(with_({ workStatus: 'working', currentAge: 64 }, { workStatus: 'retired', currentAge: 66 }))
    expect(premiumHelp()).toEqual([copy.workingCostPremiumsHelp, copy.workingCostPremiumsMedicare, copy.workingCostPremiumsStopped])
  })

  it('the premium entered under Health care before Medicare is named, by the month and the year, only above $0 and only with someone under 65', () => {
    const base = dateNoW()
    const premium = (n: number, d: ScenarioDraft = base): ScenarioDraft => ({ ...d, health: { ...d.health, enrolledPremiumMonthlyToday: n } })
    openW(premium(900))
    expect(premiumHelp().at(-1)).toBe(slots.workingCostEnteredPremiumLater('900'))
    expect(premiumHelp().at(-1)).toContain(`the $900 a month on “${copy.profileHealthName}”`)
    cleanup()
    openW(premium(0))
    expect(premiumHelp().join(' ')).not.toContain(copy.profileHealthName)
    cleanup()
    openW(premium(900, { ...base, people: [{ ...base.people[0], currentAge: 66 }, { ...base.people[1]!, currentAge: 67 }] }))
    expect(premiumHelp().join(' ')).not.toContain(copy.profileHealthName)
  })

  it('the medical note reads the spending alone: $7,999 under $8,000 of medical says so even with $12,000 of premiums beside it', () => {
    const d: ScenarioDraft = { ...dateNoW(), health: { ...dateNoW().health, oopMedicalAnnual: 8_000 }, workingYearCost: twoPart(19_999, 12_000, 'year') }
    const { onClose } = openW(d)
    expect(screen.getByText(slots.workingCostBelowMedical('7,999', '8,000'))).toBeInTheDocument()
    save()
    expect(onClose, 'never refused').toHaveBeenCalledTimes(1)
  })
})

// His sit-down's note 30: "why can't I itemize?"
describe('health premiums taken from pay before tax', () => {
  /** `date` has one worker; `datetwostops` two. */
  const pretaxBoxes = () => [...document.querySelectorAll<HTMLInputElement>('[data-working-cost-pretax] input')]
  const twoWorkers = (): ScenarioDraft => {
    const { workingYearCost: _w, ...rest } = DEV_SEEDS.datetwostops
    return rest
  }

  it('asked once there are premiums, one box a worker, as part of them: 900 a month with 500 before tax is still $94,800 a year', () => {
    const { model, onClose } = openW(dateNoW())
    typeInto(spendBox(), '7000')
    expect(pretaxBoxes(), 'no premiums yet').toHaveLength(0)
    typeInto(premiumBox(), '0')
    expect(pretaxBoxes(), 'none to split').toHaveLength(0)
    typeInto(premiumBox(), '900')
    expect(pretaxBoxes()).toHaveLength(1)
    expect(document.querySelector('[data-working-cost-pretax]')).toHaveTextContent('B9 doesn’t add these again, so the health premiums you entered must already include them.')
    typeInto(pretaxBoxes()[0]!, '500')
    expect(total(), 'never counted twice').toHaveTextContent('Total: $7,900 a month, or $94,800 a year.')
    save()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(stored(model)).toStrictEqual({ ...twoPart(94_800, 10_800, 'month'), pretaxPremiumsByPerson: [6_000, 0] })
    cleanup()
    mount(model, true)
    expect(pretaxBoxes().map((b) => b.value)).toEqual(['500'])
    // A blank or a 0 is the answer without it, field for field.
    typeInto(pretaxBoxes()[0]!, '0')
    save()
    expect(stored(model)).toStrictEqual(twoPart(94_800, 10_800, 'month'))
  })

  it('a Tab out of the premiums lands in the box it opens; a press elsewhere takes no focus', async () => {
    // The drawer takes the focus as it opens, so each half waits for that first.
    const opened = async () => {
      openW(dateNoW())
      await waitFor(() => expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true))
    }
    await opened()
    fireEvent.focus(premiumBox())
    fireEvent.change(premiumBox(), { target: { value: '900' } })
    fireEvent.keyDown(premiumBox(), { key: 'Tab' })
    fireEvent.blur(premiumBox())
    await waitFor(() => expect(document.activeElement).toBe(pretaxBoxes()[0]))
    cleanup()
    await opened()
    typeInto(premiumBox(), '900')
    await act(() => new Promise<void>((done) => setTimeout(done, 50)))
    expect(pretaxBoxes()).toHaveLength(1)
    expect(document.activeElement).not.toBe(pretaxBoxes()[0])
  })

  it('says it ends at the first stop only where the later job takes none: a smaller job, or a plan that does not cover them both', () => {
    const base = twoWorkers()
    const { payReal: _pay, ...same } = base.laterStop!
    for (const [laterStop, says] of [[base.laterStop!, true], [{ ...same, coversBoth: false }, true], [{ ...same, coversBoth: true }, false]] as const) {
      openW({ ...base, laterStop })
      typeInto(premiumBox(), '900')
      expect(screen.queryByText(copy.workingCostPretaxStops) !== null, JSON.stringify(laterStop)).toBe(says)
      cleanup()
    }
  })

  it('two workers, by the year: each has a named box, and more than the premiums together is refused at the last one filled', () => {
    const start = twoWorkers()
    const { model } = openW(start)
    const [a, b] = ([0, 1] as const).map((i) => slots.workingCostPretaxLabel(tablePerson(start, i, 0, 0).label, false))
    fireEvent.click(screen.getByRole('radio', { name: copy.periodYear }))
    typeInto(spendBox(), '70000')
    typeInto(premiumBox(), '9000')
    typeInto(screen.getByLabelText(a!), '5000')
    typeInto(screen.getByLabelText(b!), '4001')
    save()
    expectRefused(model, start, copy.errWorkingCostPretaxOver)
    expect(total(), 'both figures are in, so it never asks for them').toHaveTextContent('$79,000 a year')
    expect(pretaxBoxes().map((x) => x.getAttribute('aria-invalid') === 'true')).toEqual([false, true])
    typeInto(screen.getByLabelText(b!), '4000')
    expect(screen.queryByRole('alert')).toBeNull()
    save()
    expect(stored(model)).toMatchObject({ amountReal: 79_000, premiumsReal: 9_000, entryPeriod: 'year', pretaxPremiumsByPerson: [5_000, 4_000] })
  })

  it('a card saved half filled keeps them; with the premiums cleared under them, a Save asks for the premiums and nothing is lost', () => {
    const { model } = openW(dateNoW())
    typeInto(premiumBox(), '900')
    typeInto(pretaxBoxes()[0]!, '500')
    save()
    expect(model.getSnapshot().draft.workingYearCostStarted).toStrictEqual({ entryPeriod: 'month', premiumsReal: 10_800, pretaxPremiumsByPerson: [6_000, 0] })
    cleanup()
    mount(model, true)
    expect(pretaxBoxes().map((b) => b.value)).toEqual(['500'])
    const before = model.getSnapshot().draft
    typeInto(premiumBox(), '')
    save()
    expectRefused(model, before, copy.errWorkingCostPremiumsRequired)
    expect(pretaxBoxes().map((b) => b.value), 'still on screen').toEqual(['500'])
    typeInto(pretaxBoxes()[0]!, '')
    expect(screen.queryByRole('alert'), 'nothing left to ask for').toBeNull()
  })

  it('line by line keeps them too, and Keep over a stale answer carries them', () => {
    const w = { ...itemizedWorkingYearCost(dateNoW(), { lines: [{ category: 'food', label: '', annualAmountReal: 60_000 }], medicalReal: 3_600 }, 10_800, 'month'), pretaxPremiumsByPerson: [6_000, 0] }
    const { model } = openW({ ...dateNoW(), workingYearCost: w })
    typeInto(premiumBox(), '1000')
    save()
    expect(stored(model)).toStrictEqual({ ...w, amountReal: 75_600, premiumsReal: 12_000 })
    cleanup()
    const stale = { ...twoPart(94_800, 10_800, 'month', 'agi-derived'), pretaxPremiumsByPerson: [6_000, 0] }
    const kept = openW({ ...dateNoW(), retirementState: 'PA', workingYearCost: stale })
    fireEvent.click(screen.getByRole('button', { name: 'Keep $7,900 a month' }))
    save()
    expect(stored(kept.model)).toStrictEqual({ ...stale, stateTaxReading: 'class-based' })
  })
})

describe('the W question, line by line (note 30)', () => {
  const byLine = () => act(() => fireEvent.click(screen.getByRole('radio', { name: copy.profileLivingApproachBudget })))
  const byOne = () => act(() => fireEvent.click(screen.getByRole('radio', { name: copy.profileLivingApproachOne })))
  const medicalBox = () => screen.getByLabelText(eitherLabel(copy.oopLabelYear, copy.oopLabelMonth))
  const add = () => act(() => fireEvent.click(screen.getByRole('button', { name: copy.budgetAddLine })))
  const lastRow = () => [...document.querySelectorAll<HTMLElement>('[data-budget-line]')].at(-1)!
  const amount = () => within(lastRow()).getByLabelText(eitherLabel(copy.budgetAmountLabel, copy.budgetAmountLabelMonth))
  const noBudget = (): ScenarioDraft => ({ ...dateNoW(), budget: undefined })

  it('lines, medical and premiums add up to the one stored total, each kept beside it; a line has no kind and no More options', () => {
    const { model } = openW(noBudget())
    byLine()
    expect(total()).toHaveTextContent(copy.workingCostLinesTotalWaiting)
    add()
    typeInto(amount(), '2000')
    typeInto(within(lastRow()).getByLabelText(copy.budgetLineLabelLabel), 'Home')
    expect(within(lastRow()).queryByRole('group', { name: copy.budgetTierLegend })).toBeNull()
    expect(lastRow().querySelector('[data-budget-more-options]')).toBeNull()
    add()
    act(() => fireEvent.click(within(lastRow()).getByRole('radio', { name: copy.periodYear })))
    typeInto(amount(), '6000')
    typeInto(medicalBox(), '500')
    typeInto(premiumBox(), '900')
    expect(total()).toHaveTextContent(slots.workingCostTotal('3,900', '46,800'))
    save()
    expect(stored(model)).toStrictEqual({
      ...twoPart(46_800, 10_800, 'month'),
      itemized: { lines: [{ category: 'other', label: 'Home', annualAmountReal: 24_000, amountPeriod: 'month' }, { category: 'other', label: '', annualAmountReal: 6_000 }], medicalReal: 6_000 },
    })
  })

  it('it opens again on its lines; one line changed moves the total; a Save with nothing changed writes nothing', () => {
    const first = openW(noBudget())
    byLine()
    add()
    typeInto(amount(), '3000')
    typeInto(medicalBox(), '0')
    typeInto(premiumBox(), '0')
    save()
    const saved = first.model.getSnapshot().draft
    cleanup()
    mount(first.model, true)
    expect(document.querySelectorAll('[data-line-folded]')).toHaveLength(1)
    save()
    expect(first.model.getSnapshot().draft, 'nothing changed, nothing written').toBe(saved)
    cleanup()
    mount(first.model, true)
    act(() => fireEvent.click(document.querySelector<HTMLElement>('[data-line-edit]')!))
    typeInto(amount(), '3500')
    save()
    expect(stored(first.model)).toMatchObject({ amountReal: 42_000, itemized: { lines: [{ annualAmountReal: 42_000 }], medicalReal: 0 } })
  })

  it('a list with its medical and premiums still blank saves, is offered to the retirement card, and opens again on its lines (note 34)', () => {
    const { model } = openW(noBudget())
    byLine()
    add()
    typeInto(amount(), '1083.33')
    save()
    const d = model.getSnapshot().draft
    expect(d.workingYearCost).toBeUndefined()
    expect(d.workingYearCostStarted).toMatchObject({ entryPeriod: 'month', lines: [expect.objectContaining({ annualAmountReal: 1083.33 * 12 })] })
    expect(Object.keys(d.workingYearCostStarted!).sort(), 'a blank is absent, never 0').toEqual(['entryPeriod', 'lines'])
    expect(expensesView(d).cards.find((c) => c.id === 'working-cost')!.rows[0]!.value).toBe('Not finished yet. Still to enter: your medical costs and your health premiums.')
    cleanup()
    mount(model, true)
    expect(document.querySelectorAll('[data-line-folded]')).toHaveLength(1)
    typeInto(medicalBox(), '300')
    typeInto(premiumBox(), '900')
    save()
    const w = stored(model)
    expect(w?.kind === 'entered' && w.amountReal).toBeCloseTo((1083.33 + 300 + 900) * 12, 6)
    expect('workingYearCostStarted' in model.getSnapshot().draft).toBe(false)
  })

  // The review of note 34: a Save keeps the face on screen alone, so a blank face never deletes what the other side holds.
  it('a blank “One figure” never takes the place of typed lines, saved half filled or fresh; nor an empty list the place of a figure', () => {
    const typedList: ScenarioDraft = { ...noBudget(), workingYearCostStarted: { entryPeriod: 'month', lines: [{ category: 'food', label: 'Groceries', annualAmountReal: 13_000 }] } }
    const a = openW(typedList)
    byOne()
    save()
    expectRefused(a.model, typedList, copy.errWorkingCostBlankOverLines)
    cleanup()
    const fresh = noBudget()
    const b = openW(fresh)
    byLine()
    add()
    typeInto(amount(), '100')
    byOne()
    typeInto(premiumBox(), '900')
    save()
    expectRefused(b.model, fresh, copy.errWorkingCostBlankOverLines)
    cleanup()
    const figure: ScenarioDraft = { ...noBudget(), workingYearCostStarted: { entryPeriod: 'month', spendingReal: 96_000 } }
    const c = openW(figure)
    byLine()
    save()
    expectRefused(c.model, figure, copy.errWorkingCostNoLines)
  })

  it('a Save with nothing on the list, or a line with no amount, says what is still owed; the store is untouched', () => {
    const start = noBudget()
    const { model } = openW(start)
    const says = () => screen.getAllByRole('alert').map((a) => a.textContent)
    byLine()
    save()
    expect(says()).toEqual([copy.errWorkingCostNoLines, copy.errOopBlank, copy.errWorkingCostPremiumsRequired])
    add()
    save()
    expect(says()).toContain(copy.errWorkingCostLine)
    expect(says()).toContain(copy.errBudgetAmountBlank)
    expect(model.getSnapshot().draft).toBe(start)
  })

  it('switching keeps what was typed on each side until Save, and the unit’s tap leaves the other side’s money alone', () => {
    openW(noBudget())
    typeInto(spendBox(), '7000')
    byLine()
    add()
    typeInto(amount(), '100')
    typeInto(medicalBox(), '50')
    act(() => fireEvent.click(within(screen.getByRole('group', { name: copy.periodLegendBoth })).getByRole('radio', { name: copy.periodYear })))
    expect(medicalBox(), 'its own digits stay').toHaveValue('50')
    byOne()
    expect(spendBox(), '$7,000 a month, now shown by the year').toHaveValue('84,000')
    byLine()
    expect(document.querySelectorAll('[data-budget-line]')).toHaveLength(1)
    expect(medicalBox()).toHaveValue('50')
  })

  it('$30,000 a month in lines saves unasked: every line says its own unit', () => {
    const { model } = openW(noBudget())
    byLine()
    add()
    typeInto(amount(), '30000')
    typeInto(medicalBox(), '0')
    typeInto(premiumBox(), '0')
    save()
    expect(stored(model)).toMatchObject({ amountReal: 360_000 })
  })

  /** Two saved lines, $3,300 a month with the medical, and $900 of premiums. */
  const listedW = (): ScenarioDraft => ({
    ...noBudget(),
    workingYearCost: itemizedWorkingYearCost(noBudget(), { lines: [{ category: 'housing', label: 'Home', annualAmountReal: 24_000, amountPeriod: 'month' }, { category: 'food', label: 'Food', annualAmountReal: 9_600 }], medicalReal: 6_000 }, 10_800, 'month'),
  })

  it('the build’s review: “One figure” over saved lines holds what they come to NOW, says they go, and is blank while a line is unfinished', () => {
    openW(listedW())
    /** Home opened, its amount typed: the list closes its rows each time it comes back on screen. */
    const home = (amount: string) => {
      act(() => fireEvent.click(screen.getByRole('button', { name: slots.budgetEditLine('Home') })))
      typeInto(within(document.querySelector<HTMLElement>('[data-budget-line]')!).getByLabelText(copy.budgetAmountLabelMonth), amount)
    }
    home('5000')
    expect(total()).toHaveTextContent(slots.workingCostTotal('7,200', '86,400'))
    byOne()
    expect(spendBox()).toHaveValue('6,300')
    expect(total()).toHaveTextContent(slots.workingCostTotal('7,200', '86,400'))
    expect(screen.getByText(copy.workingCostOneReplacesLines)).toBeInTheDocument()
    byLine()
    expect(screen.queryByText(copy.workingCostOneReplacesLines)).toBeNull()
    home('')
    byOne()
    expect(spendBox()).toHaveValue('')
  })

  it('the build’s review: one figure typed after a list is asked its unit, and a refusal under the lines is what the drawer scrolls to', async () => {
    const start = listedW()
    const { model } = openW(start)
    byOne()
    typeInto(spendBox(), '90000')
    save()
    expectRefused(model, start, copy.periodConfirmPrompt)
    cleanup()
    const seen: string[] = []
    const was = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { seen.push(this.textContent ?? '') }
    try {
      openW(noBudget())
      byLine()
      save()
      await waitFor(() => expect(seen).toEqual([copy.errWorkingCostNoLines]))
    } finally {
      HTMLElement.prototype.scrollIntoView = was
    }
  })

  it('the build’s review: a line added after a refused Save says nothing until it is edited', () => {
    openW(noBudget())
    save()
    byLine()
    add()
    expect(within(lastRow()).queryByRole('alert')).toBeNull()
  })

  it('the build’s review: Keep stands through a look at the other choice', () => {
    const stale: ScenarioDraft = { ...listedW(), retirementState: 'NC' }
    const { model } = openW(stale)
    const keep = document.querySelector<HTMLElement>('[data-working-cost-note] button')!
    act(() => fireEvent.click(keep))
    expect(document.querySelector('[data-working-cost-note]')).toBeNull()
    byOne()
    byLine()
    expect(document.querySelector('[data-working-cost-note]')).toBeNull()
    save()
    expect(stored(model)).toMatchObject({ amountReal: 50_400, stateTaxReading: 'agi-derived', itemized: { medicalReal: 6_000 } })
  })

  it('medical comes over as the same yearly dollars onto a card kept by the year', () => {
    const start: ScenarioDraft = {
      ...dateNoW(),
      budget: [{ id: 'a', category: 'food', label: 'Food', annualAmountReal: 12_000, tier: 'essentials', startYear: 0 }],
      health: { ...dateNoW().health, oopMedicalAnnual: 5_000 },
      workingYearCost: twoPart(70_000, 6_000, 'year'),
    }
    const { model } = openW(start)
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.workingCostCopyFromRetirement })))
    expect(medicalBox()).toHaveValue('5,000')
    expect(screen.getByText(copy.livingCopyReplacesFigure)).toBeInTheDocument()
    save()
    expect(stored(model)).toMatchObject({ amountReal: 23_000, premiumsReal: 6_000, itemized: { medicalReal: 5_000 } })
  })

  it('“Copy my retirement lines”: only with lines there to copy; the medical goes box to box, once, and each line left behind is named', () => {
    openW(noBudget())
    expect(screen.queryByRole('button', { name: copy.workingCostCopyFromRetirement })).toBeNull()
    cleanup()
    const line = (id: string, over: object) => ({ id, category: 'food', label: 'Food', annualAmountReal: 12_000, tier: 'discretionary', startYear: 0, ...over }) as const
    const start: ScenarioDraft = {
      ...dateNoW(),
      budget: [line('a', {}), line('b', { label: 'Trips', startYear: 4 }), line('c', { label: 'Car', everyYears: 5 })],
      annualSpendingReal: 29_000,
      health: { ...dateNoW().health, oopMedicalAnnual: 5_000 },
    }
    const { model } = openW(start)
    act(() => fireEvent.click(screen.getByRole('button', { name: copy.workingCostCopyFromRetirement })))
    for (const words of [slots.linesCopied(1), slots.lineNotCopiedStarts('Trips'), slots.lineNotCopiedRepeats('Car', 5).replace('\u00a0', ' '), slots.linesCopiedMedical('5,000', null)]) expect(screen.getByText(words)).toBeInTheDocument()
    typeInto(premiumBox(), '0')
    save()
    expect(stored(model)).toMatchObject({ amountReal: 17_000, itemized: { lines: [{ category: 'food', label: 'Food', annualAmountReal: 12_000 }], medicalReal: 5_000 } })
    expect(model.getSnapshot().draft.budget, 'the other card is untouched').toBe(start.budget)
  })
})

describe('the W question — the unit asked (ruling 38)', () => {
  it('a month is untapped: 90,000 asks the unit until it is tapped, the one already checked included', () => {
    const start = dateNoW()
    const { model } = openW(start)
    typeInto(spendBox(), '90000')
    typeInto(premiumBox(), '0')
    save()
    expectRefused(model, start, copy.periodConfirmPrompt)
    fireEvent.click(screen.getByRole('radio', { name: copy.periodMonth }))
    expect(screen.queryByRole('alert'), 'the tap forgives').toBeNull()
    save()
    expect(stored(model)).toStrictEqual(twoPart(1_080_000, 0, 'month'))
  })

  it('a tap never outlives the drawer, and a saved figure’s unit stands on reopening', () => {
    const { model } = openW(dateNoW())
    fireEvent.click(screen.getByRole('radio', { name: copy.periodYear }))
    cleanup() // closed with nothing typed
    mount(model, true)
    expect(screen.getByRole('radio', { name: copy.periodMonth })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: copy.periodYear }))
    typeInto(spendBox(), '90000')
    typeInto(premiumBox(), '6000')
    save()
    cleanup()
    mount(model, true)
    expect(screen.getByRole('radio', { name: copy.periodYear })).toBeChecked()
    expect([spendBox(), premiumBox()].map((b) => (b as HTMLInputElement).value)).toEqual(['90,000', '6,000'])
    typeInto(spendBox(), '95000')
    save()
    expect(stored(model)).toStrictEqual(twoPart(101_000, 6_000, 'year'))
  })

  it('an old yearly figure cleared with no premium and no tap falls back to the untapped month, so the next figure is asked', () => {
    const start: ScenarioDraft = { ...dateNoW(), workingYearCost: { kind: 'entered', amountReal: 84_000, entryPeriod: 'year', stateTaxReading: 'unpriced' } }
    const { model } = openW(start)
    expect(screen.getByRole('radio', { name: copy.periodYear })).toBeChecked()
    typeInto(spendBox(), '')
    expect(screen.getByRole('radio', { name: copy.periodMonth })).toBeChecked()
    typeInto(spendBox(), '84000')
    typeInto(premiumBox(), '0')
    save()
    expectRefused(model, start, copy.periodConfirmPrompt)
  })
})

describe('the W question — an answer from before the premiums were asked apart', () => {
  it('a yes opens with its whole figure in the first box and the premium blank, says so, and a Save that changes nothing keeps it', () => {
    const { model, onClose } = openW(DEV_SEEDS.date)
    expect(spendBox()).toHaveValue('7,000')
    expect(premiumBox(), 'blank, never 0').toHaveValue('')
    expect(screen.getByText(copy.workingCostPremiumsNotAsked)).toBeInTheDocument()
    expect(total()).toHaveTextContent('$84,000 a year')
    save()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(model.getSnapshot().draft).toBe(DEV_SEEDS.date)
  })

  it('its premium entered makes it an answer in two parts; its spending changed alone is refused until the premium is in', () => {
    const { model } = openW(DEV_SEEDS.date)
    typeInto(spendBox(), '7500')
    expect(total()).toHaveTextContent(copy.workingCostTotalWaiting)
    save()
    expectRefused(model, DEV_SEEDS.date, copy.errWorkingCostPremiumsRequired)
    typeInto(premiumBox(), '500')
    save()
    expect(stored(model)).toStrictEqual(twoPart(96_000, 6_000, 'month'))
  })

  it('its figure typed back is its own answer again: nothing to save, nothing asked', () => {
    const { model, onClose } = openW(DEV_SEEDS.date)
    typeInto(spendBox(), '7500')
    typeInto(spendBox(), '7000')
    expect(total()).toHaveTextContent('$84,000 a year')
    save()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(model.getSnapshot().draft).toBe(DEV_SEEDS.date)
  })

  it('an old typed figure under today’s spending keeps its calm note; an answer in two parts never draws it (note 20)', () => {
    const NOTE =
      'You entered less for a working year ($84,000) than for a retirement year ($90,000). Both can be right, so check them.'
    const { stateTaxReading } = DEV_SEEDS.datesavedrisen.workingYearCost!
    const old: WorkingYearCostV3 = { kind: 'entered', amountReal: 84_000, entryPeriod: 'year', stateTaxReading }
    openW({ ...DEV_SEEDS.datesavedrisen, workingYearCost: old })
    expect(screen.getByText(NOTE)).toBeInTheDocument()
    expect(screen.queryByRole('alert'), 'calm: never an alert').toBeNull()
    cleanup()
    openW({ ...DEV_SEEDS.datesavedrisen, workingYearCost: { ...old, premiumsReal: 6_000 } })
    expect(screen.queryByText(/You entered less for a working year/)).toBeNull()
  })
})

describe('the W question — a stale answer (KTD21)', () => {
  it('a yes the spending fell below opens with its figure, the note and no Keep; the premium answers it, and the note stands until then', () => {
    const { model } = openW(DEV_SEEDS.datecoststale)
    const note = () => screen.queryByRole('note')
    expect(note()).toHaveTextContent(slots.workingCostStaleQuote('84,000', '78,000'))
    expect(screen.queryByRole('button', { name: /^Keep / })).toBeNull()
    expect(screen.getByRole('radio', { name: copy.periodYear }), 'in the unit its note names it').toBeChecked()
    expect(spendBox()).toHaveValue('84,000')
    save()
    expectRefused(model, DEV_SEEDS.datecoststale, copy.errWorkingCostUnanswered)
    expect(premiumBox(), 'asked at the box still to answer').toHaveAttribute('aria-invalid', 'true')
    typeInto(spendBox(), '78000')
    expect(note(), 'no answer yet, so it still names the one the plan holds').toHaveTextContent(slots.workingCostStaleQuote('84,000', '78,000'))
    typeInto(premiumBox(), '4000')
    expect(note()).toBeNull()
    save()
    expect(stored(model)).toStrictEqual(twoPart(82_000, 4_000, 'year'))
  })

  it.each([
    ['a yes', confirmed(84_000)],
    ['a figure kept from one', { kind: 'entered', amountReal: 84_000, entryPeriod: 'year', stateTaxReading: 'unpriced', keptOverQuoteReal: 78_000 } as const],
  ])('%s the spending rose past opens BLANK, so one tap never lands below what they spend (ruling 34), and Save says why', (_name, held) => {
    const start: ScenarioDraft = { ...dateNoW(), annualSpendingReal: 96_000, workingYearCost: held }
    const { model } = openW(start)
    expect(screen.getByRole('note')).toHaveTextContent('$96,000')
    expect(screen.queryByRole('button', { name: /^Keep / })).toBeNull()
    expect([spendBox(), premiumBox()].map((b) => (b as HTMLInputElement).value)).toEqual(['', ''])
    save()
    expectRefused(model, start, 'Your $84,000 a year is below your spending figure of $96,000 a year. Enter what you spend now and your health premiums.')
    typeInto(spendBox(), '7500')
    typeInto(premiumBox(), '400')
    save()
    // Typed, so no keep stamp: a rise in the spending never stales it again.
    expect(stored(model)).toStrictEqual(twoPart(94_800, 4_800, 'month'))
  })

  it('an answer in two parts stales on the state alone: Save names Keep; Keep re-stamps it with its premium, its condition read first, focus landing on the checked unit', () => {
    const start: ScenarioDraft = { ...dateNoW(), retirementState: 'PA', workingYearCost: twoPart(94_800, 10_800, 'month', 'agi-derived') }
    const { model } = openW(start)
    expect([spendBox(), premiumBox()].map((b) => (b as HTMLInputElement).value)).toEqual(['7,000', '900'])
    expect(screen.getByRole('note')).toHaveTextContent(slots.workingCostStaleStateEntered('94,800'))
    save()
    expectRefused(model, start, 'To go on, choose “Keep $7,900 a month” above, or type a new figure.')
    const keep = screen.getByRole('button', { name: 'Keep $7,900 a month' })
    expect(keep).toHaveAccessibleDescription(slots.workingCostKeepCondition('Keep $7,900 a month'))
    const condition = screen.getByText(slots.workingCostKeepCondition('Keep $7,900 a month'))
    expect(condition.compareDocumentPosition(keep) & Node.DOCUMENT_POSITION_FOLLOWING, 'the condition comes first').toBeTruthy()
    // A real tap focuses the button first (jsdom's click does not), and the button unmounts under it.
    keep.focus()
    fireEvent.click(keep)
    expect(screen.queryByRole('note')).toBeNull()
    expect(document.activeElement, 'focus never falls away, nor onto a money box').toBe(screen.getByRole('radio', { name: copy.periodMonth }))
    expect(premiumBox()).toHaveValue('900')
    save()
    expect(stored(model)).toStrictEqual(twoPart(94_800, 10_800, 'month', 'class-based'))
  })

  it('a unit tapped there and back answers nothing: the note stays and Save still asks (a unit tap is no re-answer)', () => {
    const start: ScenarioDraft = { ...dateNoW(), retirementState: 'PA', workingYearCost: twoPart(94_800, 10_800, 'month', 'agi-derived') }
    const { model } = openW(start)
    fireEvent.click(screen.getByRole('radio', { name: copy.periodYear }))
    fireEvent.click(screen.getByRole('radio', { name: copy.periodMonth }))
    expect(screen.getByRole('note')).toBeInTheDocument()
    save()
    expectRefused(model, start, 'To go on, choose “Keep $7,900 a month” above, or type a new figure.')
  })

  it('each box’s label names the unit chosen beside it', () => {
    openW(DEV_SEEDS.datecoststale)
    expect(screen.getByLabelText(copy.workingCostPremiumsLabel)).toBe(premiumBox())
    fireEvent.click(screen.getByRole('radio', { name: copy.periodMonth }))
    expect(screen.getByLabelText(copy.workingCostPremiumsLabelMonth)).toBe(premiumBox())
    expect(screen.getByLabelText(copy.workingCostSpendLabelMonth)).toBe(spendBox())
  })

  it('…and a new figure answers it too, under today’s reading', () => {
    const { model } = openW({ ...dateNoW(), retirementState: 'PA', workingYearCost: twoPart(94_800, 10_800, 'month', 'agi-derived') })
    typeInto(spendBox(), '7200')
    expect(screen.queryByRole('note')).toBeNull()
    save()
    expect(stored(model)).toStrictEqual(twoPart(97_200, 10_800, 'month', 'class-based'))
  })
})

describe('the money picture (R16, KTD12)', () => {
  it('draws the engine’s own picture for a buildable W household (`dateshort`: year 0 short)', () => {
    const { dialog } = openAll(DEV_SEEDS.dateshort)
    const ledger = workingYearLedgerForRun(DEV_SEEDS.dateshort)
    if (ledger === 'unknown') throw new Error('[test setup] dateshort must draw a picture')
    const picture = dialog.querySelector<HTMLElement>('[data-money-picture]')!
    expect(within(picture).getByRole('heading', { name: copy.workingLedgerComingIn })).toBeInTheDocument()
    expect(within(picture).getByText(slots.workingLedgerOutflow('70,000'))).toBeInTheDocument()
    expect(within(picture).getByText(copy.workingLedgerShort)).toBeInTheDocument()
    expect(within(picture).getByText(slots.workingLedgerOutflow(formatMoney(-ledger.year0.bottomLine)))).toBeInTheDocument()
  })

  it('reads the plan clock off the wall calendar: a plan built in an earlier year says it shows its first year as entered', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date(2027, 5, 15))
      openAll(DEV_SEEDS.dateshort) // built for 2026
      expect(screen.getByText(slots.workingLedgerLeadAged(2026))).toBeInTheDocument()
      cleanup()
      vi.setSystemTime(new Date(2026, 5, 15))
      openAll(DEV_SEEDS.dateshort)
      expect(screen.getByText(slots.workingLedgerLead(2026))).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('W owed, absent or a typed $0, draws no picture at all, never a calm line that would only name W back at the question above it (council wf_4e81f0de-84e)', () => {
    openAll(dateNoW())
    expect(document.querySelector('[data-money-picture]'), 'absent').toBeNull()
    expect(screen.queryByText(copy.workingLedgerUnknownLead)).toBeNull()
    cleanup()
    const { dialog } = openAll({ ...dateNoW(), workingYearCost: { kind: 'entered', amountReal: 0, entryPeriod: 'month', stateTaxReading: 'unpriced' } })
    expect(dialog.querySelector('[data-money-picture]'), 'a typed $0').toBeNull()
    expect(screen.queryByText(copy.workingLedgerUnknownLead)).toBeNull()
    // The face still asks, so the drawer works while W is owed.
    expect(spendBox()).toBeInTheDocument()
  })

  it('an unbuildable household (`datehsas`) reads one calm line naming why: no list, no zeros; and its Save still passes', () => {
    const { dialog, onClose } = openAll(DEV_SEEDS.datehsas)
    const picture = dialog.querySelector<HTMLElement>('[data-money-picture]')!
    expect(within(picture).getByText(copy.workingLedgerUnknownLeadFinal)).toBeInTheDocument()
    expect(within(picture).queryByText(copy.workingLedgerUnknownLead)).toBeNull()
    expect(picture.querySelector('dl')).toBeNull()
    expect(picture.textContent).not.toMatch(/\$0\b/)
    save()
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('from Goals’ card: the picture and its question alone (his sit-down’s note 21)', () => {
  const openPicture = (d: ScenarioDraft) => {
    const { model } = profileStore(d)
    const onClose = vi.fn()
    render(<DrawerFor target={{ kind: 'working-cost', pictureOnly: true }} model={model} open readOnly={false} onClose={onClose} onClosed={() => {}} finalFocus={() => null} />)
    return { model, onClose }
  }

  it('its own title, no working-year question, and an answer saves without asking for the cost’s month or year again', () => {
    const typed: ScenarioDraft = { ...withLeftOver(DEV_SEEDS.date, undefined), workingYearCost: { kind: 'entered', amountReal: 90_000, entryPeriod: 'month', stateTaxReading: 'unpriced' } }
    const { model, onClose } = openPicture(typed)
    expect(screen.getByRole('dialog', { name: copy.profileMoneyPictureName })).toBeInTheDocument()
    expect(document.querySelector('[data-money-picture]')).not.toBeNull()
    expect(document.querySelector('[data-working-cost-face]'), 'never the cost he answered on Expenses').toBeNull()
    fireEvent.click(within(leftOverGroup()).getByRole('radio', { name: copy.workingLedgerLeftOverSpent }))
    save()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(model.getSnapshot().draft.workingYearLeftOver).toEqual({ kind: 'spent' })
    expect(model.getSnapshot().draft.workingYearCost).toEqual(typed.workingYearCost)
  })

  it('where one of them works on after the first stop, it says where the picture ends and where those years are', () => {
    openPicture({ ...DEV_SEEDS.dip, laterStop: { personIndex: 1, years: 3, coversBoth: true } })
    expect(document.querySelector('[data-money-picture-ends]')).toHaveTextContent(slots.moneyPictureEnds('Sam'))
    cleanup()
    openPicture(DEV_SEEDS.dip)
    expect(document.querySelector('[data-money-picture-ends]')).toBeNull()
  })
})

describe('the left-over question (build 2’s U7; R5, R6, KTD8)', () => {
  it('on `date` with nothing answered, it sits below the whole picture, quoting $16,985, with no reply checked; on `datesaved` the stored reply alone is checked', () => {
    openAll(withLeftOver(DEV_SEEDS.date, undefined))
    const group = leftOverGroup()
    for (const labelKey of LEFT_OVER_LABELS) expect(within(group).getByRole('radio', { name: copy[labelKey] }), labelKey).not.toBeChecked()
    // The figure and the check sentence are the group's described-by lines, never its legend (R6).
    expect(describedTextsOf(group)).toEqual([slots.workingLedgerLeftOverFigure('16,985'), slots.workingLedgerLeftOverCheck('16,985', '20,000', '36,985')])
    // The figure it quotes is the one the picture prints as year 0's Left over (KTD8), and the deposits the check sentence
    // sits on are the picture's own row: Alex's $20,000, never $28,000 with the employer's $8,000 match.
    expect(screen.getByText(copy.workingLedgerLeftOver, { selector: 'dt' }).nextElementSibling?.textContent).toBe(slots.workingLedgerAmount('16,985'))
    expect(screen.getByText(copy.workingLedgerDeposits, { selector: 'dt' }).nextElementSibling?.textContent).toBe(slots.workingLedgerOutflow('20,000'))
    // Below the WHOLE picture: every picture heading and printed figure precedes the group, the later years included.
    const picture = document.querySelector<HTMLElement>('[data-money-picture]')!
    const pictureHeadings = within(picture).getAllByRole('heading')
    expect(pictureHeadings.map((h) => h.textContent)).toContain(copy.workingLedgerLaterHeading)
    for (const el of [...pictureHeadings, ...within(picture).getAllByRole('definition')]) {
      expect(el.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING, el.textContent ?? '').not.toBe(0)
    }
    cleanup()
    openAll(DEV_SEEDS.datesaved)
    for (const labelKey of LEFT_OVER_LABELS) {
      const radio = within(leftOverGroup()).getByRole('radio', { name: copy[labelKey] })
      if (labelKey === 'workingLedgerLeftOverSaved') expect(radio, labelKey).toBeChecked()
      else expect(radio, labelKey).not.toBeChecked()
    }
  })

  it('shown under every reply (absent, saved, spent, not sure, saved-moved) and hidden where year 0 is short: never the waiting face for a fresh W', () => {
    // Hidden on `date`'s own household with its spending and its yes both raised to $200,000 (W fresh): $16,985 − $116,000
    // is below $1, so R5 never asks.
    openAll({ ...DEV_SEEDS.date, annualSpendingReal: 200_000, workingYearCost: confirmed(200_000) })
    expect(screen.getByText(copy.workingLedgerShort)).toBeInTheDocument()
    expect(screen.queryByText(/This question waits until you/)).toBeNull()
    expect(screen.queryByRole('note')).toBeNull()
    expect(queryLeftOverGroup(), 'hidden').toBeNull()
    cleanup()
    const shown: readonly [string, ScenarioDraft][] = [
      ['absent', withLeftOver(DEV_SEEDS.date, undefined)],
      ['saved', withLeftOver(DEV_SEEDS.date, { kind: 'saved', quotedReal: LEFT_OVER_DATE })],
      ['spent', withLeftOver(DEV_SEEDS.date, { kind: 'spent' })],
      ['not sure', withLeftOver(DEV_SEEDS.date, { kind: 'not-sure' })],
      ['saved, moved', DEV_SEEDS.datesavedmoved],
    ]
    for (const [name, d] of shown) {
      openAll(d)
      expect(leftOverGroup(), `${name}: shown`).toBeInTheDocument()
      cleanup()
    }
  })

  it('is hidden on `dateshort` (short every year) and on `datelateleftover` (short in year 0, a left over from year 4); shown on `date`', () => {
    openAll(DEV_SEEDS.dateshort)
    expect(screen.getByText(copy.workingLedgerShort)).toBeInTheDocument()
    expect(queryLeftOverGroup()).toBeNull()
    expect(screen.queryByText(CHECK_WORDS)).toBeNull()
    cleanup()
    // `datelateleftover`: year 0 runs $7,695 short while later years print a left over; R5 asks only on year 0's figure.
    openAll(DEV_SEEDS.datelateleftover)
    expect(screen.getByText(copy.workingLedgerShort)).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerOutflow('7,695'))).toBeInTheDocument()
    const laterLeftOver = slots.workingLedgerLaterLeftOver('')
    expect(screen.getAllByText((ownText) => ownText.startsWith(laterLeftOver)).length).toBeGreaterThan(0)
    expect(queryLeftOverGroup()).toBeNull()
    expect(screen.queryByText(CHECK_WORDS)).toBeNull()
    cleanup()
    openAll(DEV_SEEDS.date)
    expect(leftOverGroup()).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLeftOverCheck('16,985', '20,000', '36,985'))).toBeInTheDocument()
    expect(screen.getByText(CHECK_WORDS)).toBeInTheDocument()
  })

  it('at a printed $0 Left over the question does not show; at a printed $1 it does, quoting $1 (R5: at least $1)', () => {
    // W typed by hand above `date`'s $84,000 comes off year 0's bottom line dollar for dollar: $16,985 higher prints $0,
    // $16,984 higher prints $1. A typed figure stales only on its state-tax reading, so W stays fresh in both.
    const typedW = (amountReal: number): ScenarioDraft => ({
      ...DEV_SEEDS.date,
      workingYearCost: { kind: 'entered', amountReal, entryPeriod: 'year', stateTaxReading: 'unpriced' },
    })
    const printedLeftOver = () => screen.getByText(copy.workingLedgerLeftOver, { selector: 'dt' }).nextElementSibling?.textContent
    openAll(typedW(84_000 + 16_985))
    expect(printedLeftOver(), '$0: the picture prints a Left over, not a Short').toBe(slots.workingLedgerAmount('0'))
    expect(queryLeftOverGroup(), '$0').toBeNull()
    expect(screen.queryByText(CHECK_WORDS), '$0').toBeNull()
    expect(screen.queryByText(/This question waits until you/), '$0').toBeNull()
    cleanup()
    openAll(typedW(84_000 + 16_984))
    expect(printedLeftOver(), '$1').toBe(slots.workingLedgerAmount('1'))
    expect(describedTextsOf(leftOverGroup()), '$1').toEqual([slots.workingLedgerLeftOverFigure('1'), slots.workingLedgerLeftOverCheck('1', '20,000', '20,001')])
    expect(screen.getByText(slots.workingLedgerLeftOverAbsentLine('1'))).toBeInTheDocument()
  })

  it('with no deposits row, the check sentence states the left over alone, with nothing to sit on top of', () => {
    expect(CHECK_PREFIX.length, 'the shared opening words').toBeGreaterThan(10)
    expect(slots.workingLedgerLeftOverCheck('1', '2', '3').startsWith(CHECK_PREFIX)).toBe(true)
    // `date` with Alex's 401k contribution and its match taken out: no "What you put into savings" row. The figure is read
    // off the printed Left over row (KTD8: the question quotes the picture's own print).
    const [alex401k, ...others] = DEV_SEEDS.date.enteredAccounts
    if (alex401k === undefined) throw new Error('the premise: `date` enters Alex’s 401k first')
    const { annualContribution: _contribution, employerMatchAnnual: _match, ...noDeposits } = alex401k
    openAll(withLeftOver({ ...DEV_SEEDS.date, enteredAccounts: [noDeposits, ...others] }, undefined))
    expect(screen.queryByText(copy.workingLedgerDeposits, { selector: 'dt' }), 'no deposits row').toBeNull()
    const printed = screen.getByText(copy.workingLedgerLeftOver, { selector: 'dt' }).nextElementSibling?.textContent ?? ''
    const amount = printed.replace(/^\$/, '')
    expect(slots.workingLedgerAmount(amount), 'the premise: a Left over prints').toBe(printed)
    expect(Number(amount.replace(/,/g, '')), 'more left over than `date`’s').toBeGreaterThan(LEFT_OVER_DATE)
    expect(describedTextsOf(leftOverGroup())).toEqual([slots.workingLedgerLeftOverFigure(amount), slots.workingLedgerLeftOverCheckNoDeposits(amount)])
    cleanup()
    openAll(withLeftOver(DEV_SEEDS.date, undefined))
    expect(screen.queryByText(slots.workingLedgerLeftOverCheckNoDeposits('16,985'))).toBeNull()
    expect(screen.getByText(slots.workingLedgerLeftOverCheck('16,985', '20,000', '36,985'))).toBeInTheDocument()
  })

  it('"All of it" on `date` saves { kind: "saved", quotedReal: 16985 } and checks it; "spent" and "not sure" save no figure', () => {
    const { model } = openAll(withLeftOver(DEV_SEEDS.date, undefined))
    pickLeftOver('workingLedgerLeftOverSaved')
    expect(leftOverRadio('workingLedgerLeftOverSaved')).toBeChecked()
    expect(leftOverRadio('workingLedgerLeftOverSpent')).not.toBeChecked()
    expect(screen.getByText(slots.workingLedgerLeftOverSavedLine('16,985'))).toBeInTheDocument()
    save()
    expect(storedLeftOver(model)).toStrictEqual({ kind: 'saved', quotedReal: LEFT_OVER_DATE })
    // "Spent" and "not sure" store no figure (R2): strict, so not even an `undefined` figure key rides.
    pickLeftOver('workingLedgerLeftOverSpent')
    save()
    expect(storedLeftOver(model)).toStrictEqual({ kind: 'spent' })
    pickLeftOver('workingLedgerLeftOverNotSure')
    save()
    expect(storedLeftOver(model)).toStrictEqual({ kind: 'not-sure' })
  })

  it('on `date65` answered "All of it" at its $5,216, the saved line says each working year adds at most $5,216, below later years that print more', () => {
    openAll(withLeftOver(DEV_SEEDS.date65, { kind: 'saved', quotedReal: 5_216 }))
    expect(leftOverRadio('workingLedgerLeftOverSaved')).toBeChecked()
    const savedLine = screen.getByText(slots.workingLedgerLeftOverSavedLine('5,216'))
    const laterLeftOver = slots.workingLedgerLaterLeftOver('')
    const printsMore = screen
      .getAllByText((ownText) => ownText.startsWith(laterLeftOver))
      .filter((el) => Number((el.textContent ?? '').slice(laterLeftOver.length).replace(/,/g, '')) > 5_216)
    expect(printsMore.length, 'the premise: a later year prints more than year 0').toBeGreaterThan(0)
    for (const el of printsMore) expect(el.compareDocumentPosition(savedLine) & Node.DOCUMENT_POSITION_FOLLOWING, el.textContent ?? '').not.toBe(0)
  })

  it('the text above the group, and the group’s own legend and labels, are identical under absent, saved, spent, not sure and saved-moved; only the line below changes (a render diff)', () => {
    const moved = DEV_SEEDS.datesavedmoved
    const states: readonly [string, ScenarioDraft, string][] = [
      ['absent', withLeftOver(moved, undefined), slots.workingLedgerLeftOverAbsentLine('27,537')],
      ['saved', withLeftOver(moved, { kind: 'saved', quotedReal: LEFT_OVER_MOVED_LIVE }), slots.workingLedgerLeftOverSavedLine('27,537')],
      ['spent', withLeftOver(moved, { kind: 'spent' }), slots.workingLedgerLeftOverSpentLine('27,537')],
      ['not sure', withLeftOver(moved, { kind: 'not-sure' }), slots.workingLedgerLeftOverNotSureLine('27,537')],
      ['saved, moved', moved, slots.workingLedgerLeftOverRoseLine('16,985', '27,537')],
    ]
    const above: string[] = []
    const inside: string[] = []
    const below: string[] = []
    for (const [name, d, line] of states) {
      openAll(d)
      const group = leftOverGroup()
      above.push(textBeside(group, 'above'))
      inside.push(group.textContent ?? '')
      below.push(textBeside(group, 'below'))
      expect(group.compareDocumentPosition(screen.getByText(line)) & Node.DOCUMENT_POSITION_FOLLOWING, name).not.toBe(0)
      cleanup()
    }
    expect(above[0]).toContain(slots.workingLedgerLeftOverFigure('27,537'))
    // After the raise the deposits row still reads $20,000, so the check sentence states $27,537 on top of it: $47,537.
    expect(above[0]).toContain(slots.workingLedgerLeftOverCheck('27,537', '20,000', '47,537'))
    for (const [i, [name]] of states.entries()) expect(above[i], name).toBe(above[0])
    for (const key of ['workingLedgerLeftOverLegend', ...LEFT_OVER_LABELS] as const) expect(inside[0], key).toContain(copy[key])
    for (const [i, [name]] of states.entries()) expect(inside[i], name).toBe(inside[0])
    expect(new Set(below).size).toBe(states.length)
    // Not blind to the household: `date`'s picture reads otherwise above the group.
    openAll(withLeftOver(DEV_SEEDS.date, undefined))
    expect(textBeside(leftOverGroup(), 'above')).not.toBe(above[0])
  })

  it('absent’s line differs from not sure’s, and the question names the $16,985 above both', () => {
    const absentLine = slots.workingLedgerLeftOverAbsentLine('16,985')
    const notSureLine = slots.workingLedgerLeftOverNotSureLine('16,985')
    openAll(withLeftOver(DEV_SEEDS.date, undefined))
    expect(screen.getByText(absentLine)).toBeInTheDocument()
    expect(screen.queryByText(notSureLine)).toBeNull()
    expect(screen.getByText(slots.workingLedgerLeftOverFigure('16,985'))).toBeInTheDocument()
    cleanup()
    openAll(withLeftOver(DEV_SEEDS.date, { kind: 'not-sure' }))
    expect(screen.getByText(notSureLine)).toBeInTheDocument()
    expect(screen.queryByText(absentLine)).toBeNull()
    expect(absentLine).not.toBe(notSureLine)
    expect(screen.getByText(slots.workingLedgerLeftOverFigure('16,985'))).toBeInTheDocument()
  })

  it('on `datesavedmoved`, a re-tap on the already-checked "All of it" saves the live $27,537 and the moved line goes', () => {
    const { model } = openAll(DEV_SEEDS.datesavedmoved)
    const saved = leftOverRadio('workingLedgerLeftOverSaved')
    expect(saved).toBeChecked()
    const movedLine = slots.workingLedgerLeftOverRoseLine('16,985', '27,537')
    expect(screen.getByText(movedLine)).toBeInTheDocument()
    expect(screen.getByText(slots.workingLedgerLeftOverFigure('27,537'))).toBeInTheDocument()
    // A click on a checked radio fires no change event: this is the kit's click path (RC14).
    fireEvent.click(saved)
    expect(screen.queryByText(movedLine)).toBeNull()
    expect(screen.getByText(slots.workingLedgerLeftOverSavedLine('27,537'))).toBeInTheDocument()
    expect(leftOverRadio('workingLedgerLeftOverSaved')).toBeChecked()
    save()
    expect(storedLeftOver(model)).toStrictEqual({ kind: 'saved', quotedReal: LEFT_OVER_MOVED_LIVE })
  })

  it('on `datesavedstale`, the W gate refuses Save; after $78,000 and no premium the question shows $22,985, the stored $16,985 reads as moved, and Save leaves that answer as it was', () => {
    // "All of it" stored at $16,985, then the spending fell from $84,000 to $78,000, so W is stale. An answer of
    // $78,000 takes $6,000 less off year 0, so the question then shows $16,985 + $6,000 = $22,985.
    const { model } = openAll(DEV_SEEDS.datesavedstale)
    save()
    expectRefused(model, DEV_SEEDS.datesavedstale, copy.errWorkingCostUnanswered)
    typeInto(spendBox(), '78000')
    typeInto(premiumBox(), '0')
    expect(describedTextsOf(leftOverGroup())).toEqual([slots.workingLedgerLeftOverFigure('22,985'), slots.workingLedgerLeftOverCheck('22,985', '20,000', '42,985')])
    expect(leftOverRadio('workingLedgerLeftOverSaved')).toBeChecked()
    expect(screen.getByText(slots.workingLedgerLeftOverRoseLine('16,985', '22,985'))).toBeInTheDocument()
    save()
    expect(stored(model)).toStrictEqual(twoPart(78_000, 0, 'year'))
    expect(storedLeftOver(model), 'the answer is untouched until a reply is pressed').toStrictEqual({ kind: 'saved', quotedReal: LEFT_OVER_DATE })
  })

  it('never gates: Save passes with the question unanswered or answered, never required, never a field error; the W question, its twin, is', () => {
    const cases: readonly [string, ScenarioDraft][] = [
      ['unanswered', withLeftOver(DEV_SEEDS.date, undefined)],
      ['saved', withLeftOver(DEV_SEEDS.date, { kind: 'saved', quotedReal: LEFT_OVER_DATE })],
    ]
    for (const [name, d] of cases) {
      const { onClose } = openAll(d)
      const group = leftOverGroup() // on screen, so the silence below is not vacuous
      expect(group, name).not.toHaveAttribute('aria-required')
      for (const radio of within(group).getAllByRole('radio')) expect(radio, name).not.toBeRequired()
      save()
      expect(onClose, `${name}: Save passed`).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('alert'), name).toBeNull()
      expect(group, name).not.toHaveAttribute('aria-invalid')
      cleanup()
    }
    // The twin: the drawer's one gated question, after a refused Save, shows its error.
    const { onClose } = openAll(dateNoW())
    save()
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(copy.errWorkingCostUnanswered)
    expect(spendBox()).toHaveAttribute('aria-invalid', 'true')
  })
})

/** The typed-below runs (the rebuild's KTD6). The drawer is the SHEET host: the W face above it carries the typed-below
 *  note, so the seat opens on the bare lean and names the answer "Your" (`TYPED_BELOW_NOUN`); the walk's step opened on
 *  the counts sentence. The figures are the walk's hand derivation, unchanged. */
describe('the left-over question — a typed figure below the spending (the rebuild’s KTD6)', () => {
  const RIDER = 'Income tax and Medicare’s income surcharge can still differ between the two answers.'
  const GLOSS = ' That surcharge is an extra Medicare premium you pay when your income two years before was high.'

  it('on `datesavedtypedmoved` unanswered ($84,000 typed under $105,000): "All of it" draws the lean, the cap sentence, the lead, the runs and the survivor part as a block BELOW the group, in that reading order; "Spent" takes it away; the text above stays put', () => {
    const { model } = openAll(withLeftOver(DEV_SEEDS.datesavedtypedmoved, undefined))
    const group = leftOverGroup()
    expect(describedTextsOf(group)).toEqual([slots.workingLedgerLeftOverFigureAt('84,000', '26,985'), slots.workingLedgerLeftOverCheck('26,985', '20,000', '46,985')])
    expect(slots.workingLedgerLeftOverFigureAt('84,000', '26,985')).toBe('With expenses of $84,000 a year, you have $26,985 left over in your first working year.')
    const above = textBeside(group, 'above')
    const seat = () => document.querySelector<HTMLElement>('[data-left-over-seat]')!
    expect(seat().querySelector('.note-parts'), 'no runs before an answer').toBeNull()
    pickLeftOver('workingLedgerLeftOverSaved')
    const block = seat().querySelector<HTMLElement>('.note-parts')
    expect(block?.tagName, 'two or more runs draw the block').toBe('DIV')
    expect(seat().lastElementChild, 'the block ends the seat').toBe(block)
    // Year 0 at $105,000 leaves $5,985 (the cap); 2029–2032 is one run, the quote's shortfalls $3,983, $4,032, $3,721
    // and $3,771 beside this answer's $17,017, $16,968, $17,279 and $17,229 (each $21,000 apart), all within the tax drift, so each prints once at its most; the survivor part at 0.75: $63,000 and $78,750, X $15,750.
    expect(block!.querySelector(':scope > p.note-parts__opening')?.textContent).toBe(
      'A working year almost always costs at least your spending of $105,000 a year. At your spending, your first working year would have $5,985 left over. So the answer at that spending would add at most $5,985 in any working year. What each answer adds to your savings in each working year you’re both living:',
    )
    const credit = (atQuote: string, atTyped: string, gloss: string): readonly string[] => [
      `The answer at your spending would add at most ${atQuote} a year. Your answer adds at most ${atTyped} a year.`,
      `At your spending, that’s $21,000 a year less in your savings. ${RIDER}${gloss}`,
    ]
    expect([...block!.querySelectorAll(':scope > ol.note-parts__runs > li.note-parts__run')].map((li) => [...li.children].map((p) => p.textContent))).toEqual([
      ['2026 through 2028, while you’re still working', ...credit('$5,985', '$26,985', GLOSS)],
      [
        '2029 through 2032, while you’re still working',
        'At your spending, each working year you’re both living comes up at most $4,032 short. B9 would draw each shortfall from your savings, and the answer at that spending would add nothing.',
        'Your figure of $84,000 a year leaves those shortfalls out of your answer. Your answer adds at most $17,279 a year, all that’s left over at your figure in those years.',
        `At your spending, that’s at most $21,000 a year less in your savings. ${RIDER}`,
      ],
      ['2033 through 2035, while you’re still working', ...credit('$5,985', '$26,985', '')],
    ])
    expect(block!.querySelector(':scope > p.note-parts__closing')?.textContent).toBe(
      'In a working year with only one of you living, your figure of $84,000 a year counts as $63,000. Your spending of $105,000 a year would count as $78,750. ' +
        `At your spending, that’s at most $15,750 a year less in your savings. ${RIDER}`,
    )
    expect([...block!.children].map((c) => `${c.tagName} ${c.className}`)).toEqual(['P note-parts__opening', 'OL note-parts__runs', 'P note-parts__closing'])
    expect(block!.querySelector('ol')?.getAttribute('role'), 'a list in the accessibility tree').toBe('list')
    expect(block!.querySelector('ol')?.textContent, 'the survivor part is never one more run').not.toContain('In a working year with only one of you living')
    expect(group.compareDocumentPosition(block!) & Node.DOCUMENT_POSITION_FOLLOWING, 'below the group').not.toBe(0)
    expect(textBeside(leftOverGroup(), 'above'), 'the text above the group reads no answer').toBe(above)
    pickLeftOver('workingLedgerLeftOverSpent')
    expect(seat().querySelector('.note-parts'), '"Spent" takes the runs away').toBeNull()
    expect(textBeside(leftOverGroup(), 'above')).toBe(above)
    save()
    expect(storedLeftOver(model)).toStrictEqual({ kind: 'spent' })
  })

  it('`datesavedtyped` (one run): the lean, the cap sentence, then the run’s beats and the survivor part as ONE paragraph below the group, closing on "in each working year you’re both living" ($63,000 at the figure, $67,500 at the spending: AE2)', () => {
    openAll(DEV_SEEDS.datesavedtyped)
    const p = document.querySelector<HTMLElement>('[data-left-over-at-quote]')
    expect(p?.tagName, 'one run is a paragraph').toBe('P')
    expect(p?.textContent).toBe(
      'A working year almost always costs at least your spending of $90,000 a year. ' +
        'At your spending, your first working year would have $10,985 left over. So the answer at that spending would add at most $10,985 in any working year. ' +
        'Your answer adds at most $16,985 a year to your savings. ' +
        `At your spending, that’s $6,000 less in your savings in each working year you’re both living. ${RIDER}${GLOSS} ` +
        'In a working year with only one of you living, your figure of $84,000 a year counts as $63,000. Your spending of $90,000 a year would count as $67,500. ' +
        `At your spending, that’s at most $4,500 a year less in your savings. ${RIDER}`,
    )
    expect(leftOverGroup().compareDocumentPosition(p!) & Node.DOCUMENT_POSITION_FOLLOWING, 'below the group').not.toBe(0)
  })

  // Build 2's whole-file review, round 1, F4: the moved line's two typed-figure arms (`LEFT_OVER_LINE`'s `saved-moved`,
  // `leftOverFace.ts`) were reached by no test once the panel's pins left with it, so a swap of the two printed the
  // live figure as the cap where R8 credits the smaller.
  const movedLine = () => document.querySelector<HTMLElement>('[data-left-over-line]')?.textContent
  it('`datesavedtypedmoved` with its answer kept ($84,000 typed, "All of it" at $16,985, $26,985 now): the line names the figure, and the stored $16,985 as the most a year adds', () => {
    openAll(DEV_SEEDS.datesavedtypedmoved)
    // min($16,985 stored, $26,985 live at $84,000) = $16,985.
    expect(movedLine()).toBe(slots.workingLedgerLeftOverRoseLineAt('84,000', '16,985', '26,985'))
    expect(movedLine()).toContain('With expenses of $84,000 a year, it’s now $26,985. B9 still adds only up to $16,985 a year.')
  })

  it('`datesavedrisen` with $86,000 typed ("All of it" at $16,985; $16,985 − $2,000 = $14,985 now): the line names the figure, and today’s smaller $14,985 as the most a year adds', () => {
    openAll(writeEnteredWorkingYearCost(DEV_SEEDS.datesavedrisen, 86_000, 'year'))
    expect(movedLine()).toBe(slots.workingLedgerLeftOverFellLineAt('86,000', '16,985', '14,985'))
    expect(movedLine()).toContain('With expenses of $86,000 a year, it’s now $14,985. So B9 adds only up to $14,985 a year.')
  })
})
