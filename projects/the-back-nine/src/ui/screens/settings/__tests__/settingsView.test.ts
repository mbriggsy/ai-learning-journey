/**
 * Settings' pure composer (Act 6 · RC18): R7's completeness walk over the registry (every seat the registry promises is a
 * row on some tab), each row's line following its value, each editable row's door to its one home, and the read-only
 * face with no door anywhere (plan 4.0).
 */
import { describe, expect, it } from 'vitest'
import type { ScenarioDraft } from '@store/memoryModel'
import type { LedgerLoopRow, RothConversionLinePlan } from '@shared/model'
import type { CommittedPlanRows } from '../../../rothLinePlan'
import { productionMarket } from '@engine/reference/methodology'
import { formatPercent } from '@intake/moneyFormat'
import { workingCostValueLine } from '@intake/assumptionLines'
import { workingYearCostStaleness } from '@intake/workingYearQuote'
import { draftPretaxTotal, workingYearLeftOverShownState } from '@intake/intakeMap'
import { railOffers } from '../../../workbench/railChrome'
import { trayView } from '../../retirement/trayView'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { planClockAnchor } from '../../../bandAnnotations'
import { requiredSeats, type AssumptionSeat } from '../../../assumptionRegistry'
import { formatBracketPercent } from '../../../money'
import { DEFAULT_HEIR_BRACKET } from '../../tax/strategiesView'
import { SETTINGS_TABS, settingsRows, settingsView, type SettingsRow, type SettingsTab } from '../settingsView'
import { leftOverValue } from '../../profile/profileView'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

const anchorOf = (d: ScenarioDraft) => planClockAnchor(d.startCalendarYear, d.startCalendarYear)
/** A committed reading of the same draft by default (the tray reads it); `trayDraft` null is no reading yet. */
const rowsOf = (d: ScenarioDraft, readOnly = false, trayDraft: ScenarioDraft | null = d) => settingsRows(d, readOnly, anchorOf(d), trayDraft)
const allRows = (d: ScenarioDraft, readOnly = false): readonly SettingsRow[] => SETTINGS_TABS.flatMap((t) => rowsOf(d, readOnly)[t])
const row = (d: ScenarioDraft, seat: AssumptionSeat): SettingsRow => {
  const r = allRows(d).find((x) => x.seat === seat)
  if (r === undefined) throw new Error(`no ${seat} row`)
  return r
}

const RETIRED = DEV_SEEDS.retired
const LEAVE_MORE: ScenarioDraft = { ...RETIRED, chosenGoal: 'leave-more' }
const SAVED = DEV_SEEDS.datesaved
const STALE = DEV_SEEDS.datecoststale

describe('R7’s completeness walk: every assumption the answer uses has a Settings row', () => {
  it('every seat the registry promises is a row on some tab, over households that open every gated row between them', () => {
    const shown = new Set([RETIRED, LEAVE_MORE, SAVED, STALE].flatMap((d) => allRows(d).map((r) => r.seat)))
    for (const seat of requiredSeats()) expect(shown, seat).toContain(seat)
    // Not vacuous: the walk reads both halves of the registry (a draft field's row and a methodology disclosure's).
    expect(requiredSeats()).toContain('survivor-ratio')
    expect(requiredSeats()).toContain('working-year-tax')
  })

  it('each seat sits on exactly one tab', () => {
    for (const d of [LEAVE_MORE, SAVED]) {
      const byTab = rowsOf(d)
      const seen = new Map<AssumptionSeat, SettingsTab>()
      for (const t of SETTINGS_TABS) for (const r of byTab[t]) {
        expect(seen.get(r.seat), `${r.seat} on ${seen.get(r.seat)} and ${t}`).toBeUndefined()
        seen.set(r.seat, t)
      }
    }
  })

  it('the gated rows show only where they act: W and the left over on the date route, the heirs’ bracket under leave-more', () => {
    const retired = allRows(RETIRED).map((r) => r.seat)
    expect(retired).not.toContain('working-year-cost')
    expect(retired).not.toContain('working-year-left-over')
    expect(retired, 'pay-less-tax or no goal: the bracket ranks nothing').not.toContain('heir-bracket')
    expect(allRows(LEAVE_MORE).map((r) => r.seat)).toContain('heir-bracket')
    expect(allRows(SAVED).map((r) => r.seat)).toEqual(expect.arrayContaining(['working-year-cost', 'working-year-left-over']))
  })
})

describe('each line follows its value', () => {
  it('the withdrawal order’s line is the chosen order’s own explanation', () => {
    const cases: readonly [ScenarioDraft['drawdownPolicy'], string, string][] = [
      ['proportional', copy.leverPolicyProportional, copy.leverPolicyProportionalHelp],
      ['taxable-first', copy.leverPolicyTaxableFirst, copy.leverPolicyTaxableFirstHelp],
      ['pre-tax-first', copy.leverPolicyPreTaxFirst, copy.leverPolicyPreTaxFirstHelp],
      ['bracket-fill', copy.leverPolicyBracketFill, copy.leverPolicyBracketFillHelp],
    ]
    for (const [policy, value, line] of cases) {
      const r = row({ ...RETIRED, drawdownPolicy: policy }, 'drawdown')
      expect(r.values, policy).toEqual([value])
      expect(r.lines, policy).toEqual([line])
    }
  })

  it('the Roth row: none applied, or the plan’s echo naming its calendar year, each with its own line', () => {
    const none = row({ ...RETIRED, rothConversion: undefined }, 'roth-conversion')
    expect(none.values).toEqual([copy.assumptionNoneApplied])
    expect(none.lines).toEqual([copy.settingsRothNoneLine])
    const plan = row({ ...RETIRED, rothConversion: { annualAmountReal: 30_000, startYearOffset: 1, years: 5 } }, 'roth-conversion')
    expect(plan.values).toEqual([slots.rothPlanEcho('30,000', RETIRED.startCalendarYear + 1, false, 5)])
    expect(plan.lines).toEqual([copy.settingsRothPlanLine])
  })

  // Gap 6's U3 (KTD11): a line plan's echo names the line and the years the committed rows fill to it, never an amount.
  it('AE2: a six-year marketplace-limit plan whose rows carry the line in 2026 to 2028 only names 2026 to 2028', () => {
    const limit: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
    const d: ScenarioDraft = { ...RETIRED, rothConversion: limit }
    const rows = [0, 1, 2, 3, 4, 5].map(
      (t) => ({ t, conversion: t === 2 ? 0 : 18_000, ...(t <= 2 ? { lineFill: { kind: 'marketplace-limit', target: 86_000 } } : {}) }) as unknown as LedgerLoopRow,
    )
    const committed: CommittedPlanRows = { plan: limit, rows, startCalendarYear: RETIRED.startCalendarYear }
    const echo = (c: CommittedPlanRows | null) => settingsRows(d, false, anchorOf(d), d, c).methodology.find((x) => x.seat === 'roth-conversion')!.values
    expect(RETIRED.startCalendarYear, 'premise: the rows’ first year is 2026').toBe(2026)
    expect(echo(committed)).toEqual([slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, [2026, 2027], [2028])])
    expect(echo(committed)[0]).toContain('from 2026 to 2027. In 2028 it converts nothing in the steady market.')
    expect(echo(committed)[0], 'never an amount').not.toMatch(/\$/)
    // No rows in hand (or rows run under another plan): the line alone, no year.
    expect(echo(null)).toEqual([slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, null)])
    expect(echo({ ...committed, plan: { annualAmountReal: 10_000, startYearOffset: 0, years: 6 } })).toEqual([
      slots.rothPlanEchoLine(copy.conversionLineMarketplaceLimit, null),
    ])
    // The composer threads the rows through (Settings' page input).
    expect(settingsView({ draft: d, tab: 'methodology', readOnly: false, anchor: anchorOf(d), trayDraft: d, committedRows: committed }).rows.find((x) => x.seat === 'roth-conversion')!.values).toEqual(
      echo(committed),
    )
  })

  it('the Roth door is the tray’s own rule (a joint return with pre-tax money): no pre-tax money, no door and no line sending you to try one (the review’s C1)', () => {
    const steer = DEV_SEEDS.steer
    expect(draftPretaxTotal(steer), '[test setup] the steer household holds no pre-tax money').toBe(0)
    expect(steer.filing).toBe('mfj')
    expect(railOffers(steer, undefined).roth, 'the tray draws no Roth row').toBeUndefined()
    const r = row({ ...steer, rothConversion: undefined }, 'roth-conversion')
    expect(r.door).toBeUndefined()
    expect(r.lines).toEqual([copy.settingsRothNoneNoPretax])
    expect(railOffers(RETIRED, undefined).roth, '[test setup] RETIRED holds pre-tax money').toBeDefined()
    expect(row(RETIRED, 'roth-conversion').door).toMatchObject({ kind: 'tray', lever: 'roth' })
  })

  it('a household whose only pre-tax money is inherited is told an inherited IRA can’t be converted, never that it holds no pre-tax savings', () => {
    const steer = DEV_SEEDS.steer
    const inherited = DEV_SEEDS.inherited.enteredAccounts.find((a) => a.kind === 'inherited-ira')!
    const d = { ...steer, rothConversion: undefined, enteredAccounts: [...steer.enteredAccounts, { ...inherited, ownerIndex: 0 as const }] }
    expect(draftPretaxTotal(d), '[test setup] no pre-tax money of its own').toBe(0)
    expect(row(d, 'roth-conversion').lines).toEqual([copy.settingsRothNoneInheritedOnly])
    // …and with a conversion planned (applied, then the own pre-tax account removed), the same truth (gap 3's review,
    // round 2): never "the plan holds no pre-tax savings … until it holds some".
    const plan = { annualAmountReal: 30_000, startYearOffset: 1, years: 5 }
    expect(row({ ...d, rothConversion: plan }, 'roth-conversion').lines).toEqual([copy.settingsRothPlanInheritedOnly])
  })

  it('read-only: the Roth none-line names the action items but never "apply it there"', () => {
    const ro = rowsOf({ ...RETIRED, rothConversion: undefined }, true).methodology.find((x) => x.seat === 'roth-conversion')!
    expect(ro.lines).toEqual([copy.settingsRothNoneLineReadOnly])
    expect(copy.settingsRothNoneLineReadOnly).not.toMatch(/apply/i)
  })

  it('the subsidy rules’ line follows the rules shown', () => {
    expect(row({ ...RETIRED, enhancedSubsidies: true }, 'subsidy-regime').lines).toEqual([copy.leverHealthRegimeEnhancedHelp])
    const { enhancedSubsidies: _e, ...reverted } = RETIRED
    expect(row(reverted as ScenarioDraft, 'subsidy-regime').lines).toEqual([copy.leverHealthRegimeRevertedHelp])
  })

  it('the state: unanswered says the plan prices no state tax (the budget’s twin under a budget); answered, the state and what is priced', () => {
    const unset = row({ ...RETIRED, retirementState: undefined, budget: undefined }, 'retirement-state')
    expect(unset.values).toEqual([copy.profileNotAnswered])
    expect(unset.lines).toEqual([copy.assumptionStateUnsetNote])
    const governed = DEV_SEEDS.budget
    expect(row({ ...governed, retirementState: undefined }, 'retirement-state').lines).toEqual([copy.assumptionStateUnsetNoteBudget])
    const nc = row({ ...RETIRED, retirementState: 'NC' }, 'retirement-state')
    expect(nc.values).toEqual([copy.stateOptionNC])
    expect(nc.lines).toEqual([copy.settingsStateLine])
  })

  it('W’s value line is the answer’s own (stale, or the figure and where it came from), never a second wording', () => {
    expect(workingYearCostStaleness(STALE), 'the fixture is stale').not.toBeNull()
    expect(row(STALE, 'working-year-cost').values).toEqual([workingCostValueLine(STALE)])
    expect(row(SAVED, 'working-year-cost').values).toEqual([workingCostValueLine(SAVED)])
    expect(workingCostValueLine(STALE)).not.toBe(workingCostValueLine(SAVED))
  })

  it('the working-year tax row reads the run’s arm: the pay check’s paragraph on the date route, W given or owed (no answer shows without it, council wf_4e81f0de-84e); today’s row all retired', () => {
    const withW = row(SAVED, 'working-year-tax').lines
    const { workingYearCost: _w, ...noW } = SAVED
    const owed = row(noW as ScenarioDraft, 'working-year-tax').lines
    expect(withW[0]).toBe(copy.assumptionWorkingYearCheckValue)
    expect(owed[0], 'never “this answer looks better than it really is” beside an answer that waits').toBe(copy.assumptionWorkingYearCheckValue)
    expect(owed.join(' ')).not.toContain('if it falls short, this answer looks better than it really is')
    expect(copy.assumptionWorkingYearTaxValue, '[test setup] the words the arm keeps away').toContain('if it falls short, this answer looks better than it really is')
    expect(row(RETIRED, 'working-year-tax').lines[0]).toBe(copy.assumptionWorkingYearTaxValue)
  })

  it('the market row prints the live moments (never re-typed) and the standing floor line', () => {
    const m = productionMarket.value
    const market = row(RETIRED, 'market')
    expect(market.values[0]).toBe(slots.assumptionMarketStocks(`${formatPercent(m.stock.mean)}%`, `${formatPercent(m.stock.stdDev)}%`))
    expect(market.lines).toContain(copy.assumptionMarketFloorNote)
  })

  it('the survivor’s share prints as a percent of today’s spending', () => {
    expect(row({ ...RETIRED, survivorSpendingRatio: 0.75 }, 'survivor-ratio').values).toEqual(['75%'])
  })
})

describe('the doors: each editable row opens its one home', () => {
  it('W and the left over open the W drawer; the survivor’s share Living expenses; the state and Medicare their drawers', () => {
    expect(row(SAVED, 'working-year-cost').door).toMatchObject({ kind: 'drawer', target: { kind: 'working-cost' } })
    expect(row(SAVED, 'working-year-left-over').door).toMatchObject({ kind: 'drawer', target: { kind: 'working-cost' } })
    expect(row(RETIRED, 'survivor-ratio').door).toMatchObject({ kind: 'drawer', target: { kind: 'living' } })
    expect(row(RETIRED, 'retirement-state').door).toMatchObject({ kind: 'drawer', target: { kind: 'state' } })
    expect(row(RETIRED, 'medicare-extras').door).toMatchObject({ kind: 'drawer', target: { kind: 'medicare' } })
  })

  it('the left-over door’s verb follows its state: answer it, change it, or W’s own door while it waits on W (the review’s C6)', () => {
    const byState = (state: string) => Object.values(DEV_SEEDS).find((d) => workingYearLeftOverShownState(d) === state)
    const saved = byState('saved')!
    expect(row(saved, 'working-year-left-over').door).toMatchObject({ label: copy.settingsLeftOverChangeDoor })
    const absent: ScenarioDraft = (() => {
      const { workingYearLeftOver: _l, ...rest } = saved
      return rest as ScenarioDraft
    })()
    expect(workingYearLeftOverShownState(absent), '[test setup]').toBe('absent')
    expect(row(absent, 'working-year-left-over').door).toMatchObject({ label: copy.settingsLeftOverDoor })
    const waiting = byState('waiting-on-w')
    expect(waiting, '[test setup] a dev seed waits on W').toBeDefined()
    expect(row(waiting!, 'working-year-left-over').door).toMatchObject({ label: copy.settingsWorkingCostDoor })
  })

  // Build 2's whole-file review, round 2: "waiting on W" is decided before the stored answer (R3's order), so these three
  // reads told a "Spent" or "Not sure" household "Until you update your figure…, no money left over is added": a wait an
  // update never ends, with the answer it gave hidden. The sentences are typed by hand.
  it('while W is out of date a stored “Spent” or “Not sure” reads its own line on the left-over row, the pay-check row and Profile; “saved” and no answer keep the wait', () => {
    const waiting = Object.values(DEV_SEEDS).find((d) => workingYearLeftOverShownState(d) === 'waiting-on-w')!
    const spent: ScenarioDraft = { ...waiting, workingYearLeftOver: { kind: 'spent' } }
    const notSure: ScenarioDraft = { ...waiting, workingYearLeftOver: { kind: 'not-sure' } }
    const saved: ScenarioDraft = { ...waiting, workingYearLeftOver: { kind: 'saved', quotedReal: 16985 } }
    const absent: ScenarioDraft = (() => {
      const { workingYearLeftOver: _l, ...rest } = waiting
      return rest as ScenarioDraft
    })()
    for (const d of [spent, notSure, saved, absent]) expect(workingYearLeftOverShownState(d), '[test setup] W stays out of date').toBe('waiting-on-w')
    const SPENT = 'You said it’s spent or kept as cash, so no working year’s left over is added to your savings.'
    const NOT_SURE = 'You weren’t sure, or save only some of it. The tool doesn’t ask how much yet, so no working year’s left over is added to your savings.'
    const waits = /^(Until you (update|confirm or change) your figure for a working year|Your figure for a working year needs an update)/
    expect(row(spent, 'working-year-left-over').lines).toEqual([SPENT])
    expect(row(notSure, 'working-year-left-over').lines).toEqual([NOT_SURE])
    expect(row(spent, 'working-year-tax').lines).toContain(SPENT)
    expect(row(notSure, 'working-year-tax').lines).toContain(NOT_SURE)
    for (const d of [spent, notSure]) for (const line of row(d, 'working-year-tax').lines) expect(line).not.toMatch(waits)
    for (const d of [saved, absent]) {
      expect(row(d, 'working-year-left-over').lines).toHaveLength(1)
      expect(row(d, 'working-year-left-over').lines[0]).toMatch(waits)
      expect(row(d, 'working-year-tax').lines.some((line) => waits.test(line))).toBe(true)
    }
    // The door is the state's, not the words': W's own question still comes first.
    expect(row(spent, 'working-year-left-over').door).toMatchObject({ label: copy.settingsWorkingCostDoor })
    expect(leftOverValue(spent)).toBe('Spent, or kept as cash')
    expect(leftOverValue(notSure)).toBe('Some of it, or not sure')
    expect(leftOverValue(saved)).toMatch(waits)
    expect(leftOverValue(absent)).toMatch(waits)
  })

  it('the heirs’ bracket: never on the date route (Tax Strategies ranks nothing there); unchosen, it says the figure is the tool’s starting one', () => {
    expect(allRows({ ...SAVED, chosenGoal: 'leave-more' }).map((r) => r.seat)).not.toContain('heir-bracket')
    expect(row({ ...LEAVE_MORE, heirBracket: undefined }, 'heir-bracket').lines).toEqual([
      copy.assumptionHeirBracketHelp,
      slots.taxStratHeirDefault(formatBracketPercent(DEFAULT_HEIR_BRACKET)),
    ])
    expect(row({ ...LEAVE_MORE, heirBracket: 0.32 }, 'heir-bracket').lines).toEqual([copy.assumptionHeirBracketHelp])
  })

  it('the withdrawal order, the Roth plan and the subsidy rules open the tray at their lever (Apply writes them, U15)', () => {
    expect(row(RETIRED, 'drawdown').door).toMatchObject({ kind: 'tray', lever: 'withdrawal-order' })
    expect(row(RETIRED, 'roth-conversion').door).toMatchObject({ kind: 'tray', lever: 'roth' })
    expect(row(LEAVE_MORE, 'heir-bracket').door).toMatchObject({ kind: 'tax-strategies' })
  })

  it('no hollow door: no accounts, no withdrawal-order door; no priced pre-65 year, no subsidy-rules door', () => {
    expect(row({ ...RETIRED, enteredAccounts: [] }, 'drawdown').door).toBeUndefined()
    const allMedicare: ScenarioDraft = { ...RETIRED, people: [{ ...RETIRED.people[0], currentAge: 70 }, { ...RETIRED.people[1], currentAge: 70 }] }
    expect(row(allMedicare, 'subsidy-regime').door).toBeUndefined()
  })

  // Milestone 3's review, round 2: the tray draws only over a committed reading and reads that reading's draft.
  it('no reading committed: no tray door (order, Roth, subsidy rules) and no line sending the household to try one; drawer doors stay', () => {
    const trayLevers = (d: ScenarioDraft, t: ScenarioDraft | null) =>
      SETTINGS_TABS.flatMap((tab) => rowsOf(d, false, t)[tab]).flatMap((r) => (r.door?.kind === 'tray' ? [r.door.lever] : []))
    // Over a reading, the two households open all three tray doors between them (the subsidy rules need a priced pre-65 year).
    expect(new Set([...trayLevers(RETIRED, RETIRED), ...trayLevers(DEV_SEEDS.date, DEV_SEEDS.date)]), '[test setup]').toEqual(new Set(['withdrawal-order', 'roth', 'aca-subsidy']))
    expect(trayLevers(RETIRED, null)).toEqual([])
    expect(trayLevers(DEV_SEEDS.date, null)).toEqual([])
    const rows = SETTINGS_TABS.flatMap((t) => rowsOf(RETIRED, false, null)[t])
    const at = (seat: AssumptionSeat) => rows.find((r) => r.seat === seat)!
    expect(at('roth-conversion').lines).toEqual([copy.settingsRothNoneLineNoTray])
    expect(copy.settingsRothNoneLineNoTray).not.toMatch(/action items/i)
    expect(at('survivor-ratio').door).toMatchObject({ kind: 'drawer', target: { kind: 'living' } })
  })

  it('each tray door reads the tray’s draft (the committed reading’s), never the live draft an edit moved since', () => {
    const noAccounts: ScenarioDraft = { ...RETIRED, enteredAccounts: [] }
    expect(rowsOf(RETIRED, false, noAccounts).methodology.find((r) => r.seat === 'drawdown')!.door).toBeUndefined()
    expect(rowsOf(noAccounts, false, RETIRED).methodology.find((r) => r.seat === 'drawdown')!.door).toMatchObject({ kind: 'tray', lever: 'withdrawal-order' })
  })

  it('a saved Roth plan with no pre-tax money left: the door and the tray’s Roth row stay (to change or take it out), and the line says nothing moves', () => {
    const plan = { annualAmountReal: 30_000, startYearOffset: 1, years: 5 }
    const stranded: ScenarioDraft = { ...DEV_SEEDS.steer, rothConversion: plan }
    expect(draftPretaxTotal(stranded), '[test setup] no pre-tax money').toBe(0)
    const r = row(stranded, 'roth-conversion')
    expect(r.door).toMatchObject({ kind: 'tray', lever: 'roth' })
    expect(r.lines).toEqual([copy.settingsRothPlanNoPretax])
    const offers = railOffers(stranded, undefined)
    expect(offers.roth).toEqual({ plan })
    const tray = trayView({ draft: stranded, balancesYear: BALANCES_YEAR, offers, pending: [], committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: anchorOf(stranded) })
    expect([...tray.left, ...tray.right].flatMap((g) => g.rows).find((x) => x.id === 'roth')?.control).toMatchObject({ kind: 'roth', plan })
  })

  it('disclosures carry no door: they are how the plan is figured, not a choice', () => {
    for (const seat of ['market', 'longevity', 'survivor-ss', 'outlive-order', 'conversion-tax', 'working-year-tax'] as const) {
      expect(row(SAVED, seat).door, seat).toBeUndefined()
    }
  })
})

describe('read-only (plan 4.0)', () => {
  it('a read-only view shows every row and value and carries no door on any tab', () => {
    for (const d of [LEAVE_MORE, SAVED]) {
      const ro = allRows(d, true)
      expect(ro.map((r) => r.seat)).toEqual(allRows(d).map((r) => r.seat))
      expect(ro.map((r) => r.values)).toEqual(allRows(d).map((r) => r.values))
      expect(ro.filter((r) => r.door !== undefined)).toEqual([])
    }
  })

  it('its intro says it changes nothing', () => {
    expect(settingsView({ draft: RETIRED, tab: 'methodology', readOnly: true, anchor: anchorOf(RETIRED), trayDraft: RETIRED }).intro).toBe(copy.settingsIntroReadOnly)
    expect(settingsView({ draft: RETIRED, tab: 'methodology', readOnly: false, anchor: anchorOf(RETIRED), trayDraft: RETIRED }).intro).toBe(copy.settingsIntro)
  })
})

describe('the inherited-IRA pace row (U17)', () => {
  const INH = DEV_SEEDS.inherited

  it('one Methodology row names each inherited IRA’s pace, its line says what the pace is, and its door is the tray’s pace rows', () => {
    const r = rowsOf(INH).methodology.find((x) => x.seat === 'inherited-pace')!
    expect(r.name).toBe(copy.assumptionInheritedPaceName)
    expect(r.values).toEqual([`Alex’s IRA inherited in 2023: ${copy.trayPaceLawMinimum}`, `Alex’s IRA inherited in 2021: ${slots.trayPaceEven(2031)}`])
    expect(r.lines).toEqual([copy.settingsPaceLine])
    expect(r.door).toEqual({ kind: 'tray', lever: 'inherited-pace', label: copy.settingsPaceDoor })
    // The door lands where the tray draws a pace row (the tray's own offers over the same draft).
    expect(trayView({ draft: INH, balancesYear: BALANCES_YEAR, offers: railOffers(INH, undefined), pending: [], committed: [], hidden: new Set(), awaitingEmployer: new Map(), anchor: anchorOf(INH) }).right[0]!.rows.some((x) => x.lever === 'inherited-pace')).toBe(true)
  })

  it('no inherited IRA, no row; no committed reading or a read-only tab, no door', () => {
    expect(allRows(RETIRED).some((x) => x.seat === 'inherited-pace')).toBe(false)
    expect(rowsOf(INH, false, null).methodology.find((x) => x.seat === 'inherited-pace')!.door).toBeUndefined()
    expect(rowsOf(INH, true).methodology.find((x) => x.seat === 'inherited-pace')!.door).toBeUndefined()
    // The door reads the tray's draft: a reading of a draft with no inherited IRA opens none.
    expect(rowsOf(INH, false, RETIRED).methodology.find((x) => x.seat === 'inherited-pace')!.door).toBeUndefined()
  })
})

describe('the surtax on investment income (the surtax build’s U5, KTD11)', () => {
  it('every household’s Tax Assumptions tab carries the row right after the working-year row, with no door', () => {
    for (const d of [RETIRED, LEAVE_MORE, SAVED, STALE]) {
      const seats = rowsOf(d).tax.map((r) => r.seat)
      expect(seats.indexOf('investment-income-tax'), 'right after the working-year row').toBe(seats.indexOf('working-year-tax') + 1)
      expect(row(d, 'investment-income-tax').door).toBeUndefined()
    }
  })

  it('its words carry the statute’s rate and its two lines — 3.8%, $250,000 joint, $200,000 single (IRC §1411(a)(1), (b)), typed here by hand so a drift in the constant reds', () => {
    const r = row(RETIRED, 'investment-income-tax')
    expect(r.name).toBe(copy.assumptionInvestmentTaxName)
    expect(r.values).toEqual([])
    expect(r.lines).toEqual([slots.assumptionInvestmentTaxLine('3.8', '250,000', '200,000')])
    expect(r.lines[0]).toContain('Federal tax includes the 3.8% tax on investment income once your income for the year passes $250,000 for the two of you together (one line for the couple, not one each), or $200,000 once one of you is on your own.')
  })
})

describe('interest and dividends (the yearly yield build’s U5, R17)', () => {
  it('every household’s Tax Assumptions tab carries the row right after the surtax row, with no door', () => {
    for (const d of [RETIRED, LEAVE_MORE, SAVED, STALE]) {
      const seats = rowsOf(d).tax.map((r) => r.seat)
      expect(seats.indexOf('taxable-yield'), 'right after the surtax row').toBe(seats.indexOf('investment-income-tax') + 1)
      expect(row(d, 'taxable-yield').door).toBeUndefined()
    }
  })

  it('its words name the yield table’s own date and three yields, the household’s mix, which ways it cuts, and what tax-exempt interest counts toward (typed here by hand, so a moved table or mix reds)', () => {
    // RETIRED holds one IRA at 60/30/10; the table (as of 2026-12-01, `yieldTable.ts`, whose dividend and price figures the
    // shape gate keeps out of every other file): VTI 1.08%, BND 4.2%, VMFXX 3.66%.
    const r = row(RETIRED, 'taxable-yield')
    expect(r.name).toBe(copy.assumptionYieldName)
    expect(r.values).toEqual([])
    expect(r.lines).toEqual([slots.assumptionYieldLine('December 1, 2026', { stock: '60', bond: '30', cash: '10' }, { stock: '1.08', bond: '4.2', cash: '3.66' })])
    expect(r.lines[0]).toBe(
      'Each year the tool counts the interest and dividends your brokerage accounts pay, taxes them that year, and adds them back to the account as if reinvested. Where you’ve added an account’s 1099 forms, it uses those figures. Otherwise it estimates them from the mix across all your accounts together, today about 60% stocks, 30% bonds and 10% cash, not each account’s own mix, at what three funds paid in the year to December 1, 2026: about 1.08% a year for a U.S. stock fund, 4.2% for a bond fund and 3.66% for a money-market fund. That estimate can be off either way: low for an account holding foreign-stock funds, funds that pay out gains, or more of your bonds and cash than your other accounts do; high for one holding less of them. It holds those funds’ yields and your mix where they are today for the whole plan; which way yields will go can’t be known. An account’s forms are held too, as a share of its balance, so a one-time payout in their year counts again every year and the income reads high. Money the plan itself moves into a brokerage account, such as required withdrawals you don’t spend, is estimated the same way. Tax-exempt interest isn’t taxed, but it does raise the income that sets the marketplace discount, the Medicare surcharge and how much of Social Security is taxed. The tool sees it only from an account’s forms; without them, the estimate treats all bond interest as taxed.',
    )
    // No account yet: no mix to name, and the words say what the estimate reads instead.
    expect(row({ ...RETIRED, enteredAccounts: [] }, 'taxable-yield').lines[0]).toContain(
      'Otherwise it estimates them from the mix across all your accounts together (until every account’s mix is entered, it reads all of it as bonds), not each account’s own mix',
    )
  })

  it('the surtax row’s list names the yield after a taxable account’s sold gains', () => {
    expect(row(RETIRED, 'investment-income-tax').lines[0]).toContain(
      'Investment income here means gains on what’s sold from a taxable account, the interest and dividends your brokerage accounts pay each year, the taxed part of a home sale’s gain,',
    )
  })

  it('the working-year row names the yield in what savings can still create, in both arms (the pay check’s, and today’s all retired)', () => {
    const item = 'like a Roth conversion, a required withdrawal, the interest and dividends a brokerage account pays, or money taken out for Medicare costs.'
    expect(row(SAVED, 'working-year-tax').lines[0]).toBe(copy.assumptionWorkingYearCheckValue)
    expect(row(RETIRED, 'working-year-tax').lines[0]).toBe(copy.assumptionWorkingYearTaxValue)
    expect(copy.assumptionWorkingYearCheckValue).toContain(item)
    expect(copy.assumptionWorkingYearTaxValue).toContain(item)
  })
})

describe('how a home sale counts (gap 5’s U11, R14)', () => {
  const HOMESALE = DEV_SEEDS.homesale
  const sale = HOMESALE.oneTimeInflows![0]!

  it('the row names the sale as its card does, carries the sale’s tax line with the statute’s amounts and the unknowable, and never says “adds nothing to any tax”', () => {
    const r = rowsOf(HOMESALE).methodology.find((x) => x.seat === 'one-time-money')!
    expect(r.name).toBe(copy.assumptionOneTimeNameSale)
    expect(r.values).toEqual([slots.settingsHomeSaleValue('Selling the house', sale.year, '450,000')])
    expect(r.lines).toEqual([copy.settingsOneTimeLine, slots.settingsOneTimeSaleLine('500,000', '250,000'), copy.settingsOneTimeSaleUnknowable])
    expect(r.lines.join(' ')).not.toContain('adds nothing to any tax')
    expect(r.door).toBeUndefined()
    // The surtax build's U5: the sale line ends at its survivor sentence; the surtax is charged, so no line says otherwise.
    expect(slots.settingsOneTimeSaleLine('500,000', '250,000').endsWith('so a survivor’s taxed gain can read high.')).toBe(true)
    expect(r.lines.join(' ')).not.toMatch(/surtax/i)
  })

  it('a closed sale names no amount; a plan with a gift and a sale names both kinds and carries both tax lines', () => {
    if (sale.kind !== 'homeSale') throw new Error('[test setup] the homesale seed holds a sale')
    const closed: ScenarioDraft = { ...HOMESALE, oneTimeInflows: [{ ...sale, amountReal: 0, closed: true }] }
    expect(rowsOf(closed).methodology.find((x) => x.seat === 'one-time-money')!.values).toEqual([slots.settingsHomeSaleValue('Selling the house', sale.year, null)])
    const both: ScenarioDraft = { ...HOMESALE, oneTimeInflows: [{ id: 'g1', kind: 'gift', name: 'Mom’s estate', year: sale.year + 1, amountReal: 100_000 }, sale] }
    const r = rowsOf(both).methodology.find((x) => x.seat === 'one-time-money')!
    expect(r.name).toBe(copy.assumptionOneTimeNameBoth)
    expect(r.lines).toEqual([copy.settingsOneTimeLine, copy.settingsOneTimeGiftLine, slots.settingsOneTimeSaleLine('500,000', '250,000'), copy.settingsOneTimeSaleUnknowable])
  })
})

describe('how an inheritance or gift counts (gap 5’s U5, R14)', () => {
  const INHERIT = DEV_SEEDS.dateinherit
  const year = INHERIT.oneTimeInflows![0]!.year

  it('one Methodology row names each item as its card does, says how it counts, and has no door (its home is Profile → Income)', () => {
    const r = rowsOf(INHERIT).methodology.find((x) => x.seat === 'one-time-money')!
    expect(r.name).toBe(copy.assumptionOneTimeName)
    expect(r.values).toEqual([`Aunt Jo’s estate: ${slots.oneTimeComesIn('250,000', year)}`])
    // A both-people item: no heir line; a gift's tax line alone (no sale on the plan).
    expect(r.lines).toEqual([copy.settingsOneTimeLine, copy.settingsOneTimeGiftLine])
    expect(r.door).toBeUndefined()
  })

  it('an item that comes to one of you adds the heir line; a plan with none has no row', () => {
    const seeded = INHERIT.oneTimeInflows![0]!
    if (seeded.kind !== 'gift') throw new Error('[test setup] the dateinherit seed holds a gift')
    const oneOf: ScenarioDraft = { ...INHERIT, oneTimeInflows: [{ ...seeded, heirIndex: 0, leftTo: 'someone-else' }] }
    expect(rowsOf(oneOf).methodology.find((x) => x.seat === 'one-time-money')!.lines).toEqual([copy.settingsOneTimeLine, copy.settingsOneTimeGiftLine, copy.settingsOneTimeHeirLine])
    for (const d of [RETIRED, SAVED]) expect(allRows(d).some((x) => x.seat === 'one-time-money')).toBe(false)
  })
})
