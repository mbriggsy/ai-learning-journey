/**
 * Settings' pure composer (Act 6 · RC18): R7's completeness walk over the registry (every seat the registry promises is a
 * row on some tab), each row's line following its value, each editable row's door to its one home, and the read-only
 * face with no door anywhere (plan 4.0).
 */
import { staticDisclosures } from '../../../entryCopy'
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
import { SETTINGS_TABS, lineText, settingsRows, settingsView, type SettingsRow, type SettingsTab } from '../settingsView'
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

  it('a 401(k) still owing its balance (note 27) is never “no pre-tax savings today”', () => {
    const d = { ...DEV_SEEDS.steer, rothConversion: undefined, enteredAccounts: [...DEV_SEEDS.steer.enteredAccounts, { id: 'o', ownerIndex: 0 as const, kind: '401k' as const }] }
    expect(draftPretaxTotal(d), '[test setup] the owed balance counts $0').toBe(0)
    expect(row(d, 'roth-conversion').lines).toEqual([copy.settingsRothNoneLineNoTray])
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

  it('read-only: the Roth none-line names Action items but never the Apply a read-only tab can’t press', () => {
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
    expect(owed[0], 'never “your plan has no working year” beside someone working').toBe(copy.assumptionWorkingYearCheckValue)
    expect(owed.join(' ')).not.toContain('your plan has no working year')
    expect(copy.assumptionWorkingYearTaxValue, '[test setup] the words the arm keeps away').toContain('your plan has no working year')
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
  it('W and the left over open the W drawer; the survivor’s share Retirement expenses; the state and Medicare their drawers', () => {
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
    const SPENT = 'You said the money left over is spent or kept as cash, so B9 adds none to your savings.'
    const NOT_SURE = 'You said you save some of the money left over, or aren’t sure. B9 doesn’t ask how much yet, so it adds none to your savings.'
    const waits = /^(Until you (update|confirm or change) your figure for a working year|Your figure for a working year needs an update)/
    expect(row(spent, 'working-year-left-over').lines).toEqual([SPENT])
    expect(row(notSure, 'working-year-left-over').lines).toEqual([NOT_SURE])
    expect(row(spent, 'working-year-tax').lines).toContain(SPENT)
    expect(row(notSure, 'working-year-tax').lines).toContain(NOT_SURE)
    for (const d of [spent, notSure]) for (const line of row(d, 'working-year-tax').lines) expect(line).not.toMatch(waits)
    for (const d of [saved, absent]) {
      expect(row(d, 'working-year-left-over').lines).toHaveLength(1)
      expect(row(d, 'working-year-left-over').lines[0]).toMatch(waits)
      expect(row(d, 'working-year-tax').lines.some((line) => waits.test(lineText(line)))).toBe(true)
    }
    // The door is the state's, not the words': W's own question still comes first.
    expect(row(spent, 'working-year-left-over').door).toMatchObject({ label: copy.settingsWorkingCostDoor })
    expect(leftOverValue(spent)).toBe('Spent, or kept as cash')
    expect(leftOverValue(notSure)).toBe('Some of it, or not sure')
    expect(leftOverValue(saved)).toMatch(waits)
    expect(leftOverValue(absent)).toMatch(waits)
  })

  it('the heirs’ bracket: on a plan with someone still working too; unchosen, it says the figure is the tool’s starting one', () => {
    expect(allRows({ ...SAVED, chosenGoal: 'leave-more' }).map((r) => r.seat)).toContain('heir-bracket')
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

  it('carries the app’s one honest-limits line, on the Methodology tab alone', () => {
    const aboutOn = (tab: (typeof SETTINGS_TABS)[number]) => settingsView({ draft: RETIRED, tab, readOnly: false, anchor: anchorOf(RETIRED), trayDraft: RETIRED }).about
    expect(SETTINGS_TABS.filter((t) => aboutOn(t) !== undefined)).toEqual(['methodology'])
    expect(aboutOn('methodology')).toBe(`${staticDisclosures.honestLimitsScope} ${staticDisclosures.honestLimitsValidate}`)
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
    expect(r.lines[0]).toContain('If your yearly income is over $250,000 together, or $200,000 on your own, B9 adds a 3.8% federal tax. It’s on your investment income, up to the amount over that line.')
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
    expect(r.lines).toEqual(slots.assumptionYieldLine('December 1, 2026', { stock: '60', bond: '30', cash: '10' }, { stock: '1.08', bond: '4.2', cash: '3.66' }).split('\n'))
    // Three short paragraphs; joined, the whole text typed by hand.
    expect(r.lines.length).toBe(3)
    expect(r.lines.join(' ')).toBe(
      'Each year, B9 taxes the interest and dividends your brokerage and bank accounts pay, then reinvests them. If you entered an account’s 1099 forms, B9 uses their rates. If you didn’t, it estimates from the mix of all your accounts: about 60% stocks, 30% bonds and 10% cash. It uses three funds’ rates for the year to December 1, 2026: U.S. stocks 1.08%, bonds 4.2%, cash 3.66%. The estimate is low for accounts with more bonds and cash than the rest. It is also low for foreign-stock funds and funds that pay out gains. It’s high for accounts with fewer bonds and less cash. Nobody can know how rates will move, so B9 keeps them, and your mix, the same every year. So a one-time payout on your forms counts every year, and your tax can look too high. B9 doesn’t tax tax-exempt interest, but counts it for the marketplace discount, Medicare’s income surcharge and tax on Social Security. It sees that interest only on your forms, so the estimate taxes all bond interest.',
    )
    // No account yet: no mix to name, and the words say what the estimate reads instead.
    expect(row({ ...RETIRED, enteredAccounts: [] }, 'taxable-yield').lines[0]).toContain(
      'If you didn’t, it treats the money as all bonds until every account has a mix.',
    )
  })

  it('a mix that moves says so: the mix is today’s, the funds’ rates hold, the estimate and a form’s rates move with the mix (typed by hand)', () => {
    const moving: ScenarioDraft = { ...RETIRED, mixPath: { stockPct: 40, bondPct: 50, cashPct: 10, byYear: 2036 } }
    const lines = row(moving, 'taxable-yield').lines
    expect(lines.length).toBe(3)
    expect(lines[0]).toContain('it estimates from the mix of all your accounts: today about 60% stocks, 30% bonds and 10% cash.')
    expect(lines[1]).toBe(
      'Nobody can know how rates will move, so B9 keeps the three funds’ rates the same every year. Your mix moves to a new one by 2036, so the estimate changes with it. The rates from an account’s forms change by the same amount, but never below zero. So a one-time payout on your forms counts every year, and your tax can look too high.',
    )
    // Tax-exempt interest reads the same either way.
    expect(lines[2]).toBe(row(RETIRED, 'taxable-yield').lines[2])
  })

  it('the surtax row’s list names interest and dividends beside the gains', () => {
    expect(row(RETIRED, 'investment-income-tax').lines[0]).toContain(
      'Investment income is the interest, dividends, rent and gains in it, and the taxed part of a non-qualified annuity.',
    )
  })

  it('the working-year row names the yield in what savings can also add, in the pay check’s arm; the all-retired arm says it moves nothing', () => {
    const item = 'Savings can also add taxable income: a conversion, a required withdrawal, interest and dividends, or money drawn for Medicare costs.'
    expect(row(SAVED, 'working-year-tax').lines[0]).toBe(copy.assumptionWorkingYearCheckValue)
    expect(row(RETIRED, 'working-year-tax').lines[0]).toBe(copy.assumptionWorkingYearTaxValue)
    expect(copy.assumptionWorkingYearCheckValue).toContain(item)
    expect(copy.assumptionWorkingYearTaxValue).toContain('This row changes nothing in your answer.')
  })
})

describe('how a home sale counts (gap 5’s U11, R14)', () => {
  const HOMESALE = DEV_SEEDS.homesale
  const sale = HOMESALE.oneTimeInflows![0]!

  it('the row names the sale as its card does, carries the sale’s tax line with the statute’s amounts and the unknowable, and never says “adds no tax”', () => {
    const r = rowsOf(HOMESALE).methodology.find((x) => x.seat === 'one-time-money')!
    expect(r.name).toBe(copy.assumptionOneTimeNameSale)
    expect(r.values).toEqual([slots.settingsHomeSaleValue('Selling the house', sale.year, '450,000')])
    expect(r.lines).toEqual([copy.settingsOneTimeLine, slots.settingsOneTimeSaleLine('500,000', '250,000'), copy.settingsOneTimeSaleUnknowable])
    expect(r.lines.join(' ')).not.toContain('adds no tax')
    expect(copy.settingsOneTimeGiftLine, '[test setup] the gift’s words').toContain('adds no tax')
    expect(r.door).toBeUndefined()
    // The surtax build's U5: the sale line ends at its survivor sentence; the surtax is charged, so no line says otherwise.
    expect(slots.settingsOneTimeSaleLine('500,000', '250,000').endsWith('so their tax can look too high.')).toBe(true)
    expect(r.lines.join(' ')).not.toMatch(/surtax/i)
  })

  it('a closed sale names no amount; a plan with a gift and a sale names both kinds and carries both tax lines', () => {
    if (sale.kind !== 'homeSale') throw new Error('[test setup] the homesale seed holds a sale')
    const closed: ScenarioDraft = { ...HOMESALE, oneTimeInflows: [{ ...sale, amountReal: 0, closed: true }] }
    expect(rowsOf(closed).methodology.find((x) => x.seat === 'one-time-money')!.values).toEqual([slots.settingsHomeSaleValue('Selling the house', sale.year, null)])
    // A closed sale adds no money (its amount is 0 in the run), so the row says so right under "B9 adds the money".
    expect(rowsOf(closed).methodology.find((x) => x.seat === 'one-time-money')!.lines.slice(0, 2)).toEqual([copy.settingsOneTimeLine, copy.settingsOneTimeClosedLine])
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

/**
 * Gap 9's U9, part B: the methodology seat for a spending style (R24). Three hand-built rows the completeness walk never
 * sees (the style's disposition is `profile`), so pinned by hand: present exactly when the plan holds a style, the plan's
 * own rule's row first, every R5 row's line, every branch, and the bans. Expected words are typed by hand where a figure
 * is a measurement (a typo in one must red).
 */
describe('the spending style’s methodology seat (gap 9’s U9, part B, R24)', () => {
  const G_SEED = DEV_SEEDS.budgetguardrails
  // Settings reads the draft, answer or none: these two have their out-of-pocket medical still blank.
  const medicalBlank = (d: ScenarioDraft): ScenarioDraft => ({ ...d, health: { ...d.health, oopMedicalAnnual: undefined } })
  const FC_SEED = medicalBlank(DEV_SEEDS.floorceiling)
  const WORKING_G = medicalBlank(DEV_SEEDS.datencguardrails)
  const SEATS = ['spending-rule', 'spending-rule-guardrails', 'spending-rule-floor-ceiling'] as const
  const rowsFor = (d: ScenarioDraft) => rowsOf(d).methodology
  const seat = (d: ScenarioDraft, s: (typeof SEATS)[number]): SettingsRow => {
    const r = rowsFor(d).find((x) => x.seat === s)
    if (r === undefined) throw new Error(`[test] no ${s}`)
    return r
  }
  const text = (d: ScenarioDraft): string => rowsFor(d).filter((r) => (SEATS as readonly string[]).includes(r.seat)).flatMap((r) => [r.name, ...r.values, ...r.lines.map(lineText)]).join('\n')
  const onePerson = (d: ScenarioDraft): ScenarioDraft => ({ ...d, people: [d.people[0]!] }) as unknown as ScenarioDraft
  const unstyled = (d: ScenarioDraft): ScenarioDraft => {
    const { spendingStyle: _s, ...rest } = d
    return rest as ScenarioDraft
  }
  const gWith = (over: Record<string, unknown>): ScenarioDraft => ({ ...G_SEED, spendingStyle: { ...G_SEED.spendingStyle!, ...over } }) as ScenarioDraft

  it('present exactly when the plan holds a style: after one-time money, before the survivor’s share; the plan’s own rule’s row first; none on a plan with no style, which reads byte for byte as before', () => {
    const order = (d: ScenarioDraft) => rowsFor(d).map((r) => r.seat)
    expect(order(G_SEED).filter((s) => s.startsWith('spending-rule') || s === 'survivor-ratio')).toEqual(['spending-rule', 'spending-rule-guardrails', 'spending-rule-floor-ceiling', 'survivor-ratio'])
    expect(order(FC_SEED).filter((s) => s.startsWith('spending-rule'))).toEqual(['spending-rule', 'spending-rule-floor-ceiling', 'spending-rule-guardrails'])
    expect(order(WORKING_G).filter((s) => s.startsWith('spending-rule'))).toEqual([...SEATS])
    expect(seat(G_SEED, 'spending-rule-floor-ceiling').name).toBe('Floor and Ceiling, the other spending style: how B9 reads it')
    expect(seat(G_SEED, 'spending-rule-guardrails').name).toBe('Guardrails: how B9 reads it')
    expect(seat(FC_SEED, 'spending-rule-guardrails').name).toBe('Guardrails, the other spending style: how B9 reads it')
    for (const d of [RETIRED, SAVED]) expect(allRows(d).some((r) => r.seat.startsWith('spending-rule'))).toBe(false)
    expect(rowsOf(unstyled(G_SEED))).toEqual(
      Object.fromEntries(Object.entries(rowsOf(G_SEED)).map(([t, rows]) => [t, rows.filter((r) => !r.seat.startsWith('spending-rule'))])),
    )
  })

  it('row 1: the rule, the hold figure on a one-figure plan in the drawer’s period, the Retirement expenses door (none read-only); its settings echo the draft', () => {
    expect(seat(G_SEED, 'spending-rule').values).toEqual(['Guardrails'])
    expect(seat(FC_SEED, 'spending-rule').values).toEqual(['Floor and Ceiling', 'Can’t be cut: $3,900 a month'])
    const { holdFigureReal: _h, ...noHold } = FC_SEED
    expect(seat(noHold as ScenarioDraft, 'spending-rule').values[1]).toBe('You haven’t entered how much can’t be cut, so the rule isn’t worked out')
    expect(seat(G_SEED, 'spending-rule').door).toEqual({ kind: 'drawer', target: { kind: 'living' }, label: 'Change it in Retirement expenses' })
    expect(settingsRows(G_SEED, true, anchorOf(G_SEED), G_SEED).methodology.find((r) => r.seat === 'spending-rule')!.door).toBeUndefined()
    const own = seat(gWith({ cutBeforeAge: 78, raiseBeforeAge: 83, cutSize: 0.12, raiseSize: 0.05, cutTriggerShare: 0.25, raiseTriggerShare: 0.15 }), 'spending-rule').lines.map(lineText)
    // U10's second read (A-W1 fork (a)): the start worked out, so each trigger in the household's terms while the spending
    // share is at 100% (1 − 1 ÷ 1.25 = 20% behind, exact; 1 ÷ 0.85 − 1 = 17.6%, about 18% ahead); the seed's budget is
    // level ($59,600 of lines, $41,600 essential, $18,000 extra), so the cut in dollars: 12% of $59,600 is $7,152 (hand
    // arithmetic), and the raise on the same basis (U10's small read, L-W2): 5% of $59,600 is $2,980. No share of this year
    // handed down, so the raise's level test keeps its multiple.
    expect(own).toContain(
      'Your cut: before Alex turns 78, a cut of 12% each year the spending share is 25% higher than the savings share (more than 1.25 times it: while the spending share is at 100%, as it starts, savings more than 20% behind a steady market). From your full $59,600 a year of lines while you are both living, a cut is $7,152 a year.',
    )
    expect(own).toContain(
      'Your raise: before Alex turns 83, a raise of 5% each year the spending share is 15% lower than the savings share (less than 0.85 times it: while the spending share is at 100%, as it starts, savings more than about 18% ahead of a steady market), and the share of your savings you draw that year is also 15% below where it started (less than 0.85 times it). From your full $59,600 a year of lines while you are both living, a raise is $2,980 a year.',
    )
    // A cut bigger than the extras stops at them: 40% of $59,600 is $23,840, over the $18,000 of extras.
    expect(seat(gWith({ cutSize: 0.4 }), 'spending-rule').lines.map(lineText).join(' ')).toContain(
      'From your full $59,600 a year of lines while you are both living, a cut would be $23,840 a year, more than your $18,000 of extras, so the first cut stops there.',
    )
    expect(seat(gWith({ raiseTriggerShare: 0.15 }), 'spending-rule-guardrails').lines.map(lineText).join(' '), '2.4 reads the plan’s raise share').toContain('has to be 15% below where it started')
    // On a one-figure plan the limits in dollars too (U10's walk, A-W5): $78,000 a year by the month, no medical, so 90% and
    // 130% of $6,500 a month (hand arithmetic), while both are living; the $3,900 hold sits under the lower one.
    expect(seat({ ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.1, upperShare: 0.3 } } as ScenarioDraft, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: spending can go 10% below and 30% above what your plan sets for that year: $5,850 to $8,450 a month while you are both living. That is above the $3,900 that can’t be cut, so the lower limit is what stops a cut.',
    )
  })

  // The record's measured figures (`seat-words-v3.md`'s list): row 1 carries none of them outside 1.9.
  const MEASURED = ['58.91', '81.85', '6.64', '1,989', '1,104', '310', '65.48', '74.65', '97.85', '99.10', '88.05', '2.70', '2.90', '0.26', '2.05', '11.60', '6.85', '10.15', '2,074', '4,118', '7.10', '7.20', '8.10', '0.82', '225,755', '54,858', '15,218', '27,774', '6,491', '5,375', '750', '663', '585', '211', '95.94', '18.17', '0.05 to 0.08', '2.5 to 4.4', 'at least 16']
  it('row 1 carries none of the record’s measured figures outside the steady market’s line (1.9); every measured figure prints exactly as the record gives it', () => {
    for (const d of [G_SEED, FC_SEED, WORKING_G]) {
      const own = seat(d, 'spending-rule').lines.map(lineText).filter((l) => !l.startsWith('A mixed portfolio’s own middle future')).join(' ')
      for (const m of MEASURED) expect(own, m).not.toContain(m)
    }
    const all = text(G_SEED)
    for (const m of MEASURED) expect(all, m).toContain(m)
    // 2.6's 1-in-10 pair on today's fold, in the run-out council's words (U11's H4; the record's re-read section).
    expect(all).toContain('In the worst 1 in 10 futures, the money ran out or its leanest year was 65.48% of the plan’s spending or less, where under the earlier rule it was 74.65% or less.')
    for (const style of ['guardrails', 'floor-and-ceiling'] as const) expect(slots.settingsSpendRuleSteady(style)).toContain('about 0.4% a year at 60% stocks, under 0.1% near all stocks')
  })

  // U10's second read, row 4 (`m4-tilt`, the rule as built at 0c44ab27c): the yardstick's tilt, with no claim the table
  // refutes on any test plan. Typed by hand, each rule's own figures.
  it('the yardstick’s tilt (row 4): no “raise side of the check”, the mechanism, then what the lower yardstick does, by the plan’s own rule’s measured figures', () => {
    const head =
      'A mixed portfolio’s own middle future grows a little faster than the steady market’s yardstick: about 0.4% a year at 60% stocks, under 0.1% near all stocks. On B9’s test plans, ten years in, a little over half of futures sat ahead of it at about 60% stocks, and about half near all stocks.'
    expect(slots.settingsSpendRuleSteady('guardrails')).toBe(
      `${head} Savings ahead of the yardstick lean the check toward a raise. Next to a yardstick set at that middle future, this lower one means cuts in the same number of futures or fewer (up to about 6 in 100 fewer on those test plans), as much or more to spend at 90, and the same number of futures that last or fewer (up to about 8 in 100 fewer).`,
    )
    expect(slots.settingsSpendRuleSteady('floor-and-ceiling')).toBe(
      `${head} Savings ahead of the yardstick lean Floor and Ceiling toward a raise. Next to a yardstick set at that middle future, this lower one means a year cut in the same number of futures or fewer (up to about 4 in 100 fewer on those test plans), as much or more to spend at 90, and the same number of futures that last or fewer (up to about 4 in 100 fewer).`,
    )
    for (const d of [G_SEED, FC_SEED, WORKING_G]) {
      const said = seat(d, 'spending-rule').lines.map(lineText).join(' ')
      expect(said).toContain(slots.settingsSpendRuleSteady(d.spendingStyle!.style))
      expect(said).not.toContain('raise side of the check')
      // "More raises" is not universal (fewer on `borderline` and `budget`), so no line claims it.
      expect(said).not.toMatch(/more raises/i)
    }
  })

  // The brief's table: each R5 row's line, so a row dropped later reds (on a couple with a budget, the skip on).
  it('every R5 row has its line (R5a to R5t), R6, R7 and R9, R23', () => {
    const g = text(G_SEED)
    const table: [string, string][] = [
      ['R5a', slots.settingsSpendRuleStarts(false)],
      ['R5b', copy.settingsSpendRuleStartShare],
      ['R5c', copy.settingsSpendRuleNeverMadeUp],
      ['R5d', copy.settingsSpendRuleDrawCounts],
      ['R5e', copy.settingsSpendRuleGuardrailsByYear],
      ['R5e', copy.settingsSpendRuleFirstYearM],
      ['R5e', copy.settingsSpendRuleLevelLimitsM],
      ['R5f', slots.settingsSpendRuleRestart(true)],
      ['R5f', copy.settingsSpendRuleRestartCost],
      ['R5g', slots.settingsSpendRuleAgesCouple('Alex', false, 'Alex’s', 'Sam', 'Sam’s')],
      ['R5h', copy.settingsSpendRuleStress],
      ['R5i', copy.settingsSpendRuleLoss],
      ['R5j', copy.settingsSpendRuleBothDue],
      ['R5k', copy.settingsSpendRuleNoRestart],
      ['R5l', slots.settingsSpendRuleEssentialsBound(false)],
      ['R5m', copy.settingsSpendRuleRepeats],
      ['R5n R5s R5t', copy.settingsSpendRuleCovered],
      ['R5o', slots.settingsSpendRuleEnds('guardrails', true, false)],
      ['R5p', slots.settingsSpendRuleCheck(true, false, '20')],
      ['R5p', copy.settingsSpendRuleLaterYears],
      ['R5p', copy.settingsSpendRuleIncome],
      ['R5p', copy.settingsSpendRuleBetweenLimits],
      ['R5q R5r', slots.settingsSpendRuleTypedShare(true)],
      ['R6', slots.settingsSpendRuleLivingOnly(false)],
      ['R7 R9', slots.settingsSpendRuleNeverAsksBudget('Guardrails', true, '41,600', true)],
      ['R23', slots.settingsSpendRuleShown('Guardrails', false)],
    ]
    for (const [id, line] of table) expect(g.split('\n'), id).toContain(line)
  })

  it('where the style shows (S24): the main answer and the rings read it, and every page that does not says so, on either route, the working words naming the date and the essentials’ own date', () => {
    const scope = (d: ScenarioDraft) => seat(d, 'spending-rule').lines.map(lineText)[0]
    const READ = (rule: string) =>
      `With ${rule}, the rings and the answer at the top of the page read your plan with ${rule}, with the count without it beside them. Probability gives what it costs, and Retirement Details draws its years. Every page that reads your plan without ${rule} says so, and so does the answer where ${rule} isn’t worked out.`
    expect(scope(G_SEED)).toBe(READ('Guardrails'))
    expect(scope(FC_SEED)).toBe(READ('Floor and Ceiling'))
    expect(scope(WORKING_G)).toBe(
      'With Guardrails, the rings and the answer at the top of the page read your plan with Guardrails: its date, what it costs, and the date without it beside it. Retirement Details draws its years. Every page that reads your plan without Guardrails says so, and so does the answer where Guardrails isn’t worked out or your plan’s only date is for the essentials alone.',
    )
  })

  it('the order and the split: each measured paragraph follows its reading at once; 2.6 and 2.19 are one entry each; row 3 in its stated order', () => {
    const g = seat(G_SEED, 'spending-rule-guardrails').lines.map(lineText)
    const after = (reading: string, m: string) => expect(g[g.indexOf(reading) + 1], m.slice(0, 40)).toBe(m)
    after(copy.settingsSpendRuleGuardrailsByYear, copy.settingsSpendRuleGuardrailsByYearM)
    after(copy.settingsSpendRuleLaterYears, copy.settingsSpendRuleLaterYearsM)
    after(copy.settingsSpendRuleStartShare, copy.settingsSpendRuleStartShareM)
    after(copy.settingsSpendRuleDrawCounts, copy.settingsSpendRuleDrawCountsM)
    after(copy.settingsSpendRuleLoss, copy.settingsSpendRuleLossM)
    after(copy.settingsSpendRuleNeverMadeUp, copy.settingsSpendRuleNeverMadeUpM)
    after(copy.settingsSpendRuleBothDue, copy.settingsSpendRuleBothDueM)
    after(copy.settingsSpendRuleRepeats, copy.settingsSpendRuleRepeatsM)
    after(copy.settingsSpendRuleCovered, copy.settingsSpendRuleCoveredM)
    after(slots.settingsSpendRuleEssentialsBound(false), copy.settingsSpendRuleEssentialsBoundM)
    after(slots.settingsSpendRuleRestart(true), copy.settingsSpendRuleRestartM)
    after(copy.settingsSpendRuleRestartDiffers, copy.settingsSpendRuleRestartDiffersM)
    for (const l of g.filter((x) => /^(The other way, measured:|Measured:)/.test(x))) expect(g.indexOf(l)).toBeGreaterThan(0)
    expect(g.filter((l) => l.startsWith('Where income pays part of your spending')).length).toBe(1)
    expect(g.filter((l) => l.includes('What the restart can cost you')).length).toBe(1)
    expect(copy.settingsSpendRuleIncome.endsWith('where the earlier rule would not have.')).toBe(true)
    expect(copy.settingsSpendRuleRestartCost.endsWith('The same trace against no restart at all was not run.')).toBe(true)
    const f = seat(FC_SEED, 'spending-rule-floor-ceiling').lines.map(lineText)
    expect(f.slice(1, 5)).toEqual([slots.settingsSpendRuleExample('34,000', '48,000', '68,000', '96,000', true), copy.settingsSpendRuleLevelLimitsM, copy.settingsSpendRuleFirstYearM, copy.settingsSpendRuleBetweenLimits])
    expect(copy.settingsSpendRuleFirstYearM.startsWith('A wider other reading, measured:')).toBe(true)
    // On a Guardrails plan row 3 opens with what Floor and Ceiling does (3.1); on a Floor and Ceiling plan row 2 with
    // what Guardrails does, at its defaults (2.1).
    expect(seat(G_SEED, 'spending-rule-floor-ceiling').lines.map(lineText)[0]).toBe(copy.settingsSpendRuleFloorCeilingDoes)
    expect(seat(FC_SEED, 'spending-rule-guardrails').lines.map(lineText)[0]).toBe(
      `${slots.settingsSpendRuleGuardrailsDoes(true, true, 'below')} At its starting settings: before age 80 a cut of 10% when the spending share is 20% higher than the savings share, before age 80 a raise of 10% when it is 20% lower, and the next year’s raise for inflation is skipped after a year your investments earn nothing or lose money.`,
    )
    expect(seat(FC_SEED, 'spending-rule-floor-ceiling').lines.map(lineText)[0]).toBe(slots.settingsSpendRuleLimitsEach('85', '120', false, 'couple'))
  })

  it('one figure against a budget: 1.4 to 1.6, 3.2’s added sentence, 3.6, and the essentials’ two names in 1.2, 1.3, 2.4 and 2.15', () => {
    const one = text(WORKING_G)
    const budget = text(G_SEED)
    expect(one).toContain(slots.settingsSpendRuleLivingOnly(true))
    expect(budget).toContain(slots.settingsSpendRuleLivingOnly(false))
    expect(one).toContain(slots.settingsSpendRuleFolded('guardrails'))
    expect(budget).not.toContain(slots.settingsSpendRuleFolded('guardrails'))
    expect(text(FC_SEED)).toContain(slots.settingsSpendRuleFolded('floor-and-ceiling'))
    // U10's small read, L-H1: the seed's medical card is blank, so the survivor years step the whole figure, any medical
    // folded into it included (`budgetlessSurvivorSpending` with no card figure); with a figure on the card it is kept whole.
    expect(one).toContain(
      'Guardrails never asks you to spend less than the amount you said can’t be cut. Once one of you is on your own, that amount steps down the way the rest of your spending does: to 75% of it. You haven’t entered your medical costs, so they drop too. Enter them in Retirement expenses, and B9 keeps them at the full amount. A future can still run out of money.',
    )
    expect(text({ ...WORKING_G, health: { ...WORKING_G.health, oopMedicalAnnual: 4_000 } } as ScenarioDraft)).toContain(
      'Guardrails never asks you to spend less than the amount you said can’t be cut. Once one of you is on your own, that amount steps down the way the rest of your spending does: to 75% of it, with any out-of-pocket medical you entered kept whole. A future can still run out of money.',
    )
    // A level budget names its essential lines in dollars (A-W1 fork (a)) and which lines step down (A-W6); one whose
    // lines vary by year keeps "as your plan sets them for each year".
    expect(budget).toContain(
      'Guardrails never asks you to spend less than the lines you marked essential: $41,600 a year. If one of you is later alone, that limit drops. Your Essential Housing, Utilities and Other lines stay the same. A future can still run out of money.',
    )
    const ramped = { ...G_SEED, budget: G_SEED.budget!.map((l, i) => (i === 0 ? { ...l, endYear: 20 } : l)) } as ScenarioDraft
    expect(text(ramped)).toContain(
      'Guardrails never asks you to spend less than the lines you marked essential, as your plan sets them for each year. If one of you is later alone, that limit drops. Your Essential Housing, Utilities and Other lines stay the same. A future can still run out of money.',
    )
    expect(text(ramped), 'a budget whose lines vary by year: no cut in dollars').not.toContain('From your full $')
    // Every essential line held whole once one of you is alone (Housing, Utilities and Other only): no step-down sentence.
    const sticky = { ...G_SEED, budget: G_SEED.budget!.map((l) => (l.tier === 'essentials' ? { ...l, category: 'housing' as const } : l)) } as ScenarioDraft
    expect(text(sticky)).not.toContain('that limit drops')
    expect(one).toContain('The amount that can’t be cut can keep what you actually spend above it.')
    expect(budget).toContain('Your essentials can hold what you actually spend above it.')
    expect(one).toContain('in every later year the amount that can’t be cut doesn’t hold it up.')
    expect(budget).toContain('in every later year your essentials don’t hold it up.')
    expect(one).toContain('And the amount that can’t be cut can stop a cut.')
    expect(budget).toContain('And your essentials for the year a cut lands in can stop it.')
    expect(one).toContain('never asks for less than the amount that can’t be cut in the year it lands in.')
    expect(budget).toContain('never asks for less than your essentials for the year it lands in.')
    expect(one).toContain('Your plan has one spending figure, so its living spending is level except in a year one of you is on your own (below).')
    expect(budget).not.toContain('Your plan has one spending figure')
    expect(text(FC_SEED)).toContain(
      'In a year one of you is on your own, the least the rule spends is 85% of the survivor’s plan. At 75%, B9’s starting figure for what one of you spends on the costs that step down (you can change it in Retirement expenses), that is about 64% of your living spending together, unless the amount that can’t be cut stops the cut first.',
    )
    expect(budget).toContain('In a year one of you is on your own, the least the rule spends is 85% of the survivor’s plan, unless the essentials stop the cut first. With a budget, how that compares with what you spend together depends on which lines step down.')
    expect(budget, '3.6’s last sentence absent on a Guardrails plan').not.toContain('The rule’s facts on Probability print your own figures.')
    const fcBudget = { ...G_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } as ScenarioDraft
    expect(text(fcBudget), 'on a Floor and Ceiling plan with a budget').toContain('depends on which lines step down. The rule’s facts on Probability print your own figures.')
  })

  it('the hold answered against not answered (1.6); a non-default survivor share (1.6, 3.6)', () => {
    const { holdFigureReal: _h, ...rest } = FC_SEED
    expect(text(rest as ScenarioDraft)).toContain(
      'Floor and Ceiling will never ask you to spend less than the amount you say can’t be cut. That isn’t answered yet, so the rule isn’t worked out; Retirement expenses asks it. A future can still run out of money.',
    )
    const ratio = { ...FC_SEED, survivorSpendingRatio: 0.8 } as ScenarioDraft
    expect(text(ratio)).toContain('to 80% of it. You haven’t entered your medical costs, so they drop too.')
    expect(text({ ...ratio, health: { ...ratio.health, oopMedicalAnnual: 0 } } as ScenarioDraft), 'a card at $0 is not blank').toContain('to 80% of it, with any out-of-pocket medical you entered kept whole.')
    expect(text(ratio)).toContain('At 80%, your plan’s figure for what one of you spends on the costs that step down (you can change it in Retirement expenses), that is about 68% of your living spending together')
  })

  it('a couple against one person: 1.2’s clause, 1.3’s ages line and the repeat line’s clause, 2.4’s clause, 2.8, 2.16 to 2.19, 3.2, 3.6, 3.7', () => {
    const couple = text(WORKING_G)
    const one = text(onePerson(WORKING_G))
    expect(couple).toContain('After one of you is left on your own, it is counted from where it stood then (the row “Guardrails: how B9 reads it”).')
    expect(one).not.toContain('After one of you is left on your own')
    expect(couple).toContain('Those ages are Alex’s.')
    expect(one).not.toContain('Those ages are')
    expect(couple).toContain('unless the ages pass to the younger of you (above)')
    expect(one).toContain('once the raise’s age is reached no new raise; cuts and raises already made stay in place.')
    expect(couple).toContain('a loan’s last payment, or one of you being left on your own after the rule has started.')
    expect(one).toContain('a loan’s last payment. The check compares shares')
    expect(one).not.toContain('one of you being left on your own')
    expect(one).toContain(slots.settingsSpendRuleTypedShare(false))
    expect(one).toContain(copy.settingsSpendRuleAgesOne)
    for (const l of [slots.settingsSpendRuleRestart(true), copy.settingsSpendRuleRestartM, copy.settingsSpendRuleRestartDiffers, copy.settingsSpendRuleRestartDiffersM, copy.settingsSpendRuleRestartCost, copy.settingsSpendRuleNoRestart]) {
      expect(couple, l.slice(0, 30)).toContain(l)
      expect(one, l.slice(0, 30)).not.toContain(l)
    }
    expect(couple).toContain('The other way, measured: Alex’s age throughout: from 7.10 points lower to 0.05 higher, almost all of the fall on one test plan, where 2 counts fell. Sam’s age throughout: mixed, from 2.20 points lower to 3.65 higher; no count moved.')
    expect(one).toContain('Your plan has one spending figure, so its living spending is level; the example and the measurements below are about plans whose spending changes by year.')
    expect(one).not.toContain('In a year one of you is on your own, the least the rule spends')
    expect(one).toContain('Your cut: before Alex turns 80')
  })

  it('still working against retired (1.1b, 1.3’s calculated start, 1.7); a typed starting share; a cut or a raise of 0; the skip off', () => {
    expect(text(WORKING_G)).toContain('An earlier date with Guardrails than without it is not free')
    expect(text(G_SEED)).toContain('A higher count with Guardrails than without it is not free')
    expect(text(WORKING_G)).toContain(copy.settingsSpendRuleStartWorking)
    expect(text(G_SEED)).toContain(slots.settingsSpendRuleStartRetired(null))
    // This year's own share beside the worked-out start where the shell's run hands it (A-W1), as the typed form prints it.
    const now = settingsRows(G_SEED, false, anchorOf(G_SEED), G_SEED, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!
    expect(now.lines.map(lineText)).toContain(
      'The rule starts from the share of your savings you draw in your plan’s first year, which is the rule’s first year. B9 works that out in each future; with no one working, each future starts from the same year. This year your plan draws about 4.2%.',
    )
    // ...and the raise's level test with its two ends (A-W5): 0.8 × 4.19674% = 3.357%, about 3.4%.
    expect(now.lines.map(lineText).join(' ')).toContain('is also 20% below where it started: under about 3.4%, when it starts at about 4.2%.')
    expect(text(WORKING_G)).toContain(slots.settingsSpendRuleStarts(true))
    expect(text(G_SEED)).toContain(slots.settingsSpendRuleStarts(false))
    expect(text(gWith({ startingRate: 0.045 }))).toContain(
      'The rule starts from a share of your savings you chose: 4.5%. A share above what your plan draws means fewer cuts and earlier raises, and fewer futures that last. A share below it means cuts sooner, in any market. A share far from it can make a cut or a raise from the first year. The row “Guardrails: how B9 reads it” says how.',
    )
    const zero = text(gWith({ cutSize: 0, raiseSize: 0 }))
    expect(zero).toContain('Your plan’s Guardrails makes no cut.')
    expect(zero).toContain('Your plan’s Guardrails makes no raise.')
    const off = text(gWith({ skipInflationAfterLoss: false }))
    expect(off).toContain(
      'Your plan’s Guardrails never skips a raise for inflation. That keeps spending higher in later years; on 17 of B9’s 20 test plans fewer futures lasted with it off, and on none more.',
    )
    // With the skip off, what sets the spending share names no skipped raise (A§8.2).
    expect(off).toContain('The spending share is where Guardrails’ own cuts and raises have set your living spending')
    expect(text(G_SEED)).toContain('The spending share is where Guardrails’ own cuts, raises and skipped raises have set your living spending')
    expect(off).not.toContain('though a raise for inflation can still be skipped')
    expect(text(G_SEED)).toContain('the spending share stays where its last move left it, though a raise for inflation can still be skipped.')
  })

  it('Floor and Ceiling with other shares: 3.3’s dollars computed, the "above your plan" clause gone at a lower share of 50%', () => {
    const fc = (lowerShare: number, upperShare: number) => ({ ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare, upperShare } }) as ScenarioDraft
    expect(text(fc(0.1, 0.3))).toContain(
      'In that later year, B9’s limits are $36,000 and $52,000. Limits held level from the first year would be $72,000 and $104,000, which is above your plan even on a steady market.',
    )
    expect(text(fc(0.5, 0.3))).toContain('Limits held level from the first year would be $40,000 and $104,000. A year planned higher')
    expect(text(fc(0.1, 0.3))).toContain('Each year, Floor and Ceiling keeps living spending between 90% and 130% of what your plan sets for that year.')
  })

  it('the fold: both reading rows closed (U10’s walk, A-L1), the other rule’s with its always-shown sentence; row 1 never folded', () => {
    const NOTE_FC = 'How B9 reads Floor and Ceiling, the spending style your plan doesn’t use, and what B9 measured: open this if you try it as a what-if.'
    const NOTE_G = 'How B9 reads Guardrails, the spending style your plan doesn’t use, and what B9 measured: open this if you try it as a what-if.'
    expect(seat(G_SEED, 'spending-rule-guardrails').fold).toEqual({ open: false })
    expect(seat(G_SEED, 'spending-rule-floor-ceiling').fold).toEqual({ open: false, note: NOTE_FC })
    expect(seat(FC_SEED, 'spending-rule-floor-ceiling').fold).toEqual({ open: false })
    expect(seat(FC_SEED, 'spending-rule-guardrails').fold).toEqual({ open: false, note: NOTE_G })
    for (const d of [G_SEED, FC_SEED]) expect(seat(d, 'spending-rule').fold, 'row 1 is never folded').toBeUndefined()
    // Only these two rows fold anywhere on the page.
    expect(allRows(G_SEED).filter((r) => r.fold !== undefined).map((r) => r.seat)).toEqual(['spending-rule-guardrails', 'spending-rule-floor-ceiling'])
    // The three rows are one block, kept in one column (U10's second read, A-L1), and row 1's door sits under its box
    // (A-L3); no other row on the page is grouped or moves its door.
    for (const d of [G_SEED, FC_SEED]) {
      expect(allRows(d).filter((r) => r.group !== undefined).map((r) => r.seat)).toEqual(rowsFor(d).filter((r) => r.seat.startsWith('spending-rule')).map((r) => r.seat))
      for (const s of SEATS) expect(seat(d, s).group).toBe('spending-style')
      expect(allRows(d).filter((r) => r.doorFirst === true).map((r) => r.seat)).toEqual(['spending-rule'])
    }
  })

  it('round 2: the measured tone on exactly the measured paragraphs, typed on the entry (and every measured paragraph opens with its marking words)', () => {
    const OPENS = /^(The other way, measured:|Measured:|A wider other reading, measured:)/
    for (const d of [G_SEED, FC_SEED, WORKING_G, onePerson(G_SEED)]) {
      for (const r of rowsFor(d)) {
        for (const l of r.lines) {
          const tone = typeof l === 'string' ? 'plain' : l.tone
          expect(tone === 'measured', `${r.seat}: “${lineText(l).slice(0, 50)}”`).toBe(OPENS.test(lineText(l)))
        }
      }
    }
    // Not vacuous: the Guardrails row of a couple carries thirteen measured paragraphs, row 3 two.
    expect(seat(G_SEED, 'spending-rule-guardrails').lines.filter((l) => typeof l !== 'string')).toHaveLength(13)
    expect(seat(G_SEED, 'spending-rule-floor-ceiling').lines.filter((l) => typeof l !== 'string')).toHaveLength(2)
  })

  // U10's walk (b9-100), A-L1 and §5: the order a reader meets row 1 in, both rules, every line kept.
  it('row 1’s order: the scope line, “not free”, what it does and the plan’s own settings, then “a future can still run out” and the as-entered stop, then the rest', () => {
    for (const d of [G_SEED, FC_SEED, WORKING_G]) {
      const lines = seat(d, 'spending-rule').lines.map(lineText)
      const at = (pred: (l: string) => boolean, what: string) => {
        const i = lines.findIndex(pred)
        expect(i, what).toBeGreaterThanOrEqual(0)
        return i
      }
      const order = [
        at((l) => l.includes('the rings and the answer at the top of the page'), 'scope'),
        at((l) => l.includes('is not free'), 'not free'),
        at((l) => l.startsWith('What it does'), 'what it does'),
        // What "a steady market" means, right after its first use (U10's second read, A-W2 (1)).
        at((l) => l === copy.settingsSpendRuleSteadyDefines, 'the steady market defined'),
        at((l) => l.startsWith('Your cut') || l.startsWith('Your limits') || l.startsWith('Your plan’s Guardrails makes no cut'), 'the plan’s own settings'),
        at((l) => l.endsWith('A future can still run out of money.'), 'a future can still run out'),
        at((l) => l.startsWith('Two things end its cuts and raises'), 'the as-entered stop'),
        at((l) => l.includes('It never changes loans on Net Worth'), 'living spending only'),
        at((l) => l === slots.settingsSpendRuleSteady(d.spendingStyle!.style), 'the steady market'),
        at((l) => l === copy.settingsSpendRuleLegend, 'the legend'),
      ]
      expect(order, 'the order a reader meets').toEqual([...order].sort((a, b) => a - b))
    }
    // The repeat line names every stop, the as-entered run-out year among them (A-H4, 1.8's own words).
    expect(text(G_SEED)).toContain(
      'cuts and raises already made stay in place. And from the year your plan as entered would have run out in a future, Guardrails makes no more cuts or raises there (below).',
    )
  })

  it('a typed starting share beside the plan’s own first-year share (measured ruling 2), only where one exists; Floor and Ceiling’s limits in dollars name a hold that sits above the lower one (A-W5)', () => {
    const typed = gWith({ startingRate: 0.05 })
    const withNow = settingsRows(typed, false, anchorOf(typed), typed, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!
    expect(withNow.lines.map(lineText)).toContain(
      'The rule starts from a share of your savings you chose: 5%. This year your plan draws about 4.2%. A share above what your plan draws means fewer cuts and earlier raises, and fewer futures that last. A share below it means cuts sooner, in any market. At 5%, the first year’s check makes no cut or raise. On your plan, a first-year cut needs a share under about 3.5%. A first-year raise needs one over about 5.25%. The row “Guardrails: how B9 reads it” says how.',
    )
    // U10's small read, L-H4: a typed start scales both share lines by 5 ÷ 4.19674 (the settle's anchor), so the box's 1.2
    // and 0.8 never print: 1.2 × 1.1914 = 1.43 times, savings at 1 ÷ 1.43 = 69.9% of the steady path's, about 30% behind;
    // 0.8 × 1.1914 = 0.95 times, savings at 104.9%, about 5% ahead (hand arithmetic).
    const typedLines = withNow.lines.map(lineText).join(' ')
    // Since U11's A4 the scaled multiple leads (its own test below has the whole sentences).
    expect(typedLines).toContain('a cut of 10% each year the spending share is more than about 1.43 times the savings share')
    expect(typedLines).toContain('a raise of 10% each year the spending share is less than about 0.95 times the savings share')
    expect(typedLines).not.toMatch(/(more|less) than (1\.2|0\.8) times it/)
    // Before the shell's run hands this year's share down, the line's move in words, no figure.
    const noNow = seat(typed, 'spending-rule').lines.map(lineText).join(' ')
    expect(noNow).toContain(
      'a cut of 10% each year the spending share is 20% higher than the savings share (the 5% you chose moves that line: where it is above what your plan draws this year, a cut comes later; where it is below, sooner).',
    )
    expect(noNow).not.toMatch(/(more|less) than (1\.2|0\.8) times it/)
    // A-H6: the first check reads own ÷ typed. 4.19674% ÷ 1.2 = 3.497% and ÷ 0.8 = 5.246% (hand arithmetic); at 3% a cut
    // comes due (4.19674 ÷ 3 = 1.399, over 1.2), at 6% a raise (0.699, under 0.8, and 4.2% under 0.8 × 6% = 4.8%).
    const at = (rate: number) =>
      settingsRows(gWith({ startingRate: rate }), false, anchorOf(G_SEED), G_SEED, null, 0.0419674)
        .methodology.find((r) => r.seat === 'spending-rule')!
        .lines.map(lineText)
        .join(' ')
    expect(at(0.03)).toContain('At 3%, the first year’s check can make a cut. On your plan, a share under about 3.5% can do that. One over about 5.25% can make a raise.')
    expect(at(0.06)).toContain('At 6%, the first year’s check can make a raise. On your plan, a share over about 5.25% can do that. One under about 3.5% can make a cut.')
    // A typed start's level line is exact (A-W5): 0.8 × 5% = 4%.
    expect(withNow.lines.map(lineText).join(' ')).toContain('is also 20% below where it started: under 4%, when it starts at 5%.')
    // A move that cannot come in the first year (a cut of 0): the sentence names the raise alone (round 2's S2).
    expect(
      settingsRows(gWith({ startingRate: 0.05, cutSize: 0 }), false, anchorOf(G_SEED), G_SEED, null, 0.0419674)
        .methodology.find((r) => r.seat === 'spending-rule')!
        .lines.map(lineText)
        .join(' '),
    ).toContain('At 5%, the first year’s check makes no raise. On your plan, a first-year raise needs a share over about 5.25%.')
    // A plan still working has no one first-year share: the sentence is left out even where a figure is handed down.
    const working = { ...WORKING_G, spendingStyle: { ...WORKING_G.spendingStyle!, startingRate: 0.05 } } as ScenarioDraft
    const w = settingsRows(working, false, anchorOf(working), working, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!
    expect(w.lines.map(lineText).join(' ')).not.toContain('This year your plan draws')
    // Still working, each future's own first-year share sets its own scale: the move in words (L-H4).
    expect(w.lines.map(lineText).join(' ')).toContain(
      'a raise of 10% each year the spending share is 20% lower than the savings share (the 5% you chose moves that line in each future: where it is above what that future draws in its first year with no one working, a raise comes sooner there; where it is below, later), and the share',
    )
    // A hold of $70,000 a year ($5,833 a month) over the lower limit's $66,300 ($5,525 a month): the hold stops a cut first.
    const high = { ...FC_SEED, holdFigureReal: 70_000 } as ScenarioDraft
    expect(seat(high, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: spending can go 15% below and 20% above what your plan sets for that year: $5,525 to $7,800 a month while you are both living. The amount that can’t be cut, $5,833 a month, is more than the lower one, so the rule never asks you to spend less than that.',
    )
    // The seed's own $3,900 hold sits under the limit: the limit stops a cut (A-H3 (1)).
    expect(seat(FC_SEED, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: spending can go 15% below and 20% above what your plan sets for that year: $5,525 to $7,800 a month while you are both living. That is above the $3,900 that can’t be cut, so the lower limit is what stops a cut.',
    )
    // A level budget (A-W1 fork (a)): on its lines, 85% and 120% of $59,600 (hand arithmetic), the essentials under it.
    const fcBudget = { ...G_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } as ScenarioDraft
    expect(seat(fcBudget, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: spending can go 15% below and 20% above what your plan sets for that year: $50,660 to $71,520 a year on your $59,600 of lines while you are both living. That is above the $41,600 of lines you marked essential, so the lower limit is what stops a cut. Your $6,000 of out-of-pocket medical comes on top.',
    )
    // A budget whose lines vary by year: no dollars.
    const fcRamped = { ...fcBudget, budget: G_SEED.budget!.map((l, i) => (i === 0 ? { ...l, startYear: 2 } : l)) } as ScenarioDraft
    expect(seat(fcRamped, 'spending-rule').lines.map(lineText)).toContain('Your limits: spending can go 15% below and 20% above what your plan sets for that year.')
    // A lower limit of 0 (chair row 2): no hold named, the limit is the plan's own spending. The zero line sits right after
    // the scope line, above "not free" (U10's small read, L-H3 fork (a)), naming its own 0%.
    const zero = seat({ ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0, upperShare: 0.2 } } as ScenarioDraft, 'spending-rule').lines.map(lineText)
    const limits = zero.findIndex((l) => l.startsWith('Your limits'))
    expect(zero[limits]).toBe('Your limits: spending can go 0% below and 20% above what your plan sets for that year: $6,500 to $7,800 a month while you are both living.')
    expect(zero.slice(0, 3)).toEqual([
      slots.settingsSpendRuleShown('Floor and Ceiling', false),
      'Your lower limit is 0%, so spending never goes below the plan’s and Floor and Ceiling can only raise it: no future lasts longer than it would keeping pace with inflation. A future can run out sooner.',
      slots.settingsSpendRuleNotFree('Floor and Ceiling', false),
    ])
    expect(zero.filter((l) => l.includes('can only raise it'))).toHaveLength(1)
    expect(seat(FC_SEED, 'spending-rule').lines.map(lineText).join(' ')).not.toContain('can only raise it')
  })

  it('U10’s words rows on the seat (A-H1, A-W6 to A-W9): the folded line names what a cut is kept off, the restart’s 3 of the 750, the skipped raise named, no pointer says “below” across rows', () => {
    expect(slots.settingsSpendRuleFolded('guardrails').endsWith('It is also what keeps a cut off the housing, food and other spending you could not go without.')).toBe(true)
    // Floor and Ceiling's: the higher of the hold and the lower limit keeps a cut off (A-H3 (2)), never "the only thing".
    expect(slots.settingsSpendRuleFolded('floor-and-ceiling')).toContain('the higher of the amount that can’t be cut and your lower limit in dollars.')
    expect(slots.settingsSpendRuleFolded('floor-and-ceiling')).not.toContain('the only thing')
    expect(copy.settingsSpendRuleRestartCost).toContain('which neither rule uses, the outcome turns on the restart in 3 of the 750.)')
    expect(copy.settingsSpendRuleGuardrailsIntro).toContain('with the skipped raise for inflation on and with it off: 40 runs')
    for (const d of [G_SEED, FC_SEED, WORKING_G, gWith({ startingRate: 0.05 })]) {
      const all = text(d)
      expect(all, 'no “the Guardrails row below”').not.toContain('Guardrails row below')
      expect(all, 'no “the two rows below”').not.toContain('two rows below')
    }
  })

  it('the bans, on every line of all three rows, over every branch', () => {
    const drafts = [G_SEED, FC_SEED, WORKING_G, DEV_SEEDS.dateguardrails, onePerson(WORKING_G), onePerson(G_SEED), gWith({ skipInflationAfterLoss: false, startingRate: 0.04, cutSize: 0 })]
    const BANS = [/RightCapital would/, /the two match/, /\bsafer\b/i, /\bfloor\b(?! and ceiling)/i, /only the markets/, /\bneutral\b/i, /\bon plan\b/, /about 0 of 10/, /typical future/, /\breadings\b/, /nothing left to measure/, /never takes spending below/i, /\b(death|dies|died|dead|widow\w*)\b/i]
    for (const d of drafts) {
      for (const line of text(d).split('\n')) for (const b of BANS) expect(line, `${b} in “${line.slice(0, 60)}”`).not.toMatch(b)
    }
    // Keys: no verdict or hedge prefix, never "survivor".
    const keys = [...Object.keys(copy), ...Object.keys(slots)].filter((k) => k.startsWith('settingsSpendRule'))
    expect(keys.length).toBeGreaterThan(50)
    for (const k of keys) expect(k).not.toMatch(/survivor/i)
  })

  // U11's part A, A2 (structure-idiom [1]): every SETTING prints at the box's own grain (`formatPercent`), and the worked
  // example's dollars come from the unrounded share. Hand arithmetic: 1 − 0.125 = 87.5%, 1 + 0.175 = 117.5%; 87.5% of
  // $40,000 is $35,000 and of $80,000 is $70,000; 117.5% of them $47,000 and $94,000; 87.5% × 75% = 65.6%, about 66%.
  it('A2: a Floor and Ceiling share saved at two decimals prints as saved, and the example works its dollars from it', () => {
    const fc = { ...FC_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.125, upperShare: 0.175 } } as ScenarioDraft
    const all = text(fc)
    expect(all).toContain('Each year, Floor and Ceiling keeps living spending between 87.5% and 117.5% of what your plan sets for that year.')
    expect(all).toContain('In that later year, B9’s limits are $35,000 and $47,000. Limits held level from the first year would be $70,000 and $94,000, which is above your plan even on a steady market.')
    expect(all).toContain('In a year one of you is on your own, the least the rule spends is 87.5% of the survivor’s plan. At 75%, B9’s starting figure for what one of you spends on the costs that step down (you can change it in Retirement expenses), that is about 66% of your living spending together')
    expect(all).toContain('Your limits: spending can go 12.5% below and 17.5% above what your plan sets for that year')
    expect(all, 'no setting rounded to a whole percent').not.toMatch(/\b(88|118)%/)
    // On a budget, 3.6's budget form reads the same share.
    const fcBudget = { ...G_SEED, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.125, upperShare: 0.175 } } as ScenarioDraft
    expect(text(fcBudget)).toContain('In a year one of you is on your own, the least the rule spends is 87.5% of the survivor’s plan, unless the essentials stop the cut first.')
  })

  // A3 (intake-settings [5], engine-wire [1]): 2.4 and 2.6 name both exceptions the engine header names (a typed start's
  // first year, whose scale is that year's own share; the year an inherited IRA leaves, which moves the steady path).
  it('A3: Methodology 2.4 and 2.6 say no planned step brings a cut in its own year but in the two years the engine names', () => {
    const g = seat(G_SEED, 'spending-rule-guardrails').lines.map(lineText)
    expect(g).toContain(
      'B9 checks Guardrails against your own plan on a steady market. RightCapital checks it against the first year’s withdrawal rate (the share of your savings you draw in a year). This is B9’s reading, not RightCapital’s formula. Because of it, none of these brings a cut in the year it happens, except in the rule’s first year with a starting share you typed: a Social Security claim starting, Medicare at 65, a required withdrawal, a budget line ending, a loan’s last payment, or one of you being left on your own after the rule has started. The check compares shares and holds no dollar of that year, with two exceptions. In the rule’s first year with a starting share you typed, the check sets that year’s own share against the one you typed. And in a year an inherited IRA goes to someone else, its balance leaves the steady market’s path too. A raise must also pass RightCapital’s own test, which does read the year’s dollars: the share of your savings you draw that year has to be 20% below where it started. A cut or a skipped raise is held back around a year your income already covers, and a raise landing in one stops at your plan (below). And your essentials for the year a cut lands in can stop it. So in its own year a planned step in your spending or income can let a raise through or hold one back, and can decide whether a cut that is due is taken.',
    )
    expect(g.join(' ')).not.toContain('none of these makes a cut or a raise come due')
    expect(copy.settingsSpendRuleIncome).toContain('This rule’s check holds no dollar of the year, but for the two exceptions named above.')
  })

  // A4 (intake-settings [3]): on a typed start whose scaled multiple differs from the box's, the lead clause is the test
  // the engine runs (the scaled multiple), never the box's "20% higher". 5 ÷ 4.19674 = 1.1914; 1.2 × 1.1914 = 1.43 and
  // 0.8 × 1.1914 = 0.95 (hand arithmetic, as above).
  it('A4: a typed start leads with the scaled multiple, the box’s trigger named after it', () => {
    const typed = gWith({ startingRate: 0.05 })
    const lines = settingsRows(typed, false, anchorOf(typed), typed, null, 0.0419674).methodology.find((r) => r.seat === 'spending-rule')!.lines.map(lineText).join(' ')
    expect(lines).toContain(
      'Your cut: before Alex turns 80, a cut of 10% each year the spending share is more than about 1.43 times the savings share (because the rule starts from 5% and your plan draws about 4.2% this year, the 20% you set works out to that, not 1.2 times it: while the spending share is at 100%, as it starts, savings more than about 30% behind a steady market).',
    )
    expect(lines).toContain(
      'Your raise: before Alex turns 80, a raise of 10% each year the spending share is less than about 0.95 times the savings share (because the rule starts from 5% and your plan draws about 4.2% this year, the 20% you set works out to that, not 0.8 times it: while the spending share is at 100%, as it starts, savings more than about 5% ahead of a steady market), and the share of your savings you draw that year is also 20% below where it started: under 4%, when it starts at 5%.',
    )
    expect(lines, 'the box’s condition never leads a typed start').not.toContain('each year the spending share is 20% higher')
    // A worked-out start keeps the box's lead.
    expect(text(G_SEED)).toContain('a cut of 10% each year the spending share is 20% higher than the savings share (more than 1.2 times it')
  })

  // A5 (intake-settings [4]): a move whose age the first person has passed says so after its line, in the drawer's words.
  // budgetguardrails: Alex 68, Sam 70.
  it('A5: a cut or raise age already passed is said after that move’s line', () => {
    // Round 2's S1 (tests [3]): both of budgetguardrails' people are at or past both ages (Alex 68, Sam 70 against 65 and
    // 68; an equal age is reached, `guardrailsDue`'s strict <), so neither move ever comes, whoever is living.
    const [A, S] = [G_SEED.people[0]!.currentAge, G_SEED.people[1]!.currentAge]
    expect([A, S], '[test setup] the seed’s ages').toEqual([68, 70])
    const lines = seat(gWith({ cutBeforeAge: 65, raiseBeforeAge: 68 }), 'spending-rule').lines.map(lineText)
    const both = (move: string) => `Alex is already ${A} and Sam is already ${S}, so this ${move} never comes, even if Sam is later alone.`
    const cut = lines.findIndex((l) => l.startsWith('Your cut:'))
    const raise = lines.findIndex((l) => l.startsWith('Your raise:'))
    expect(lines[cut + 1]).toBe(both('cut'))
    expect(lines[raise + 1], 'an age equal to the person’s own is reached').toBe(both('raise'))
    expect(lines.join(' '), 'never the pointer to an age that is past too').not.toMatch(/B9 uses .* age/)
    expect(seat(G_SEED, 'spending-rule').lines.map(lineText).join(' '), 'ages ahead: no line').not.toContain('never comes')
    expect(seat(gWith({ cutBeforeAge: 65, cutSize: 0 }), 'spending-rule').lines.map(lineText).join(' '), 'no cut: no line for it').not.toContain('never comes')
  })

  // S1: each move's line is worked from each person's own current age against that move's age; the view never works out
  // who is left. The fixture's own fields: Alex 68; Sam moved to 66 (birth year 2026 − 66).
  it('S1: the age-past line names the move and whether the second person is past that age too', () => {
    const sam66 = (d: ScenarioDraft): ScenarioDraft =>
      ({ ...d, people: [d.people[0]!, { ...d.people[1]!, currentAge: 66, birthYear: d.startCalendarYear - 66 }] }) as unknown as ScenarioDraft
    const styled = (d: ScenarioDraft, over: Record<string, unknown>): ScenarioDraft => ({ ...d, spendingStyle: { ...d.spendingStyle!, ...over } }) as ScenarioDraft
    const named = (d: ScenarioDraft, first: string, second: string): ScenarioDraft =>
      ({ ...d, people: [{ ...d.people[0]!, name: first }, { ...d.people[1]!, name: second }] }) as unknown as ScenarioDraft
    const pastLines = (d: ScenarioDraft) => seat(d, 'spending-rule').lines.map(lineText).filter((l) => l.includes(' never comes'))
    const A = G_SEED.people[0]!.currentAge
    const d66 = sam66(G_SEED)
    const S = d66.people[1]!.currentAge
    expect([A, S], '[test setup]').toEqual([68, 66])
    // Both ages 68: Alex at it, Sam under it.
    const one = (move: string) => `Alex is already ${A}, so this ${move} never comes while Alex is alive. If Sam is later alone, B9 uses Sam’s age.`
    expect(pastLines(styled(d66, { cutBeforeAge: 68, raiseBeforeAge: 68 }))).toEqual([one('cut'), one('raise')])
    // Cut 65 (Sam past it too), raise 68 (Sam under it): each line from its own move's age.
    expect(pastLines(styled(d66, { cutBeforeAge: 65, raiseBeforeAge: 68 }))).toEqual([
      `Alex is already ${A} and Sam is already ${S}, so this cut never comes, even if Sam is later alone.`,
      one('raise'),
    ])
    // Sam at the cut's age exactly (66): reached, as the first person's equal age is.
    expect(pastLines(styled(d66, { cutBeforeAge: 66, raiseBeforeAge: 80 }))).toEqual([
      `Alex is already ${A} and Sam is already ${S}, so this cut never comes, even if Sam is later alone.`,
    ])
    // The you-forms (the first person unnamed) and the no-name forms (the second person unnamed).
    expect(pastLines(styled(named(d66, '', 'Sam'), { cutBeforeAge: 65, raiseBeforeAge: 68 }))).toEqual([
      `You are already ${A} and Sam is already ${S}, so this cut never comes, even if Sam is later alone.`,
      `You are already ${A}, so this raise never comes while you are alive. If Sam is later alone, B9 uses Sam’s age.`,
    ])
    expect(pastLines(styled(named(d66, 'Alex', ''), { cutBeforeAge: 65, raiseBeforeAge: 68 }))).toEqual([
      `Alex is already ${A} and your spouse is already ${S}, so this cut never comes, even if your spouse is later alone.`,
      `Alex is already ${A}, so this raise never comes while Alex is alive. If your spouse is later alone, B9 uses your spouse’s age.`,
    ])
    expect(pastLines(styled(named(d66, '', ''), { cutBeforeAge: 65, raiseBeforeAge: 65 }))).toEqual([
      `You are already ${A} and your spouse is already ${S}, so this cut never comes, even if your spouse is later alone.`,
      `You are already ${A} and your spouse is already ${S}, so this raise never comes, even if your spouse is later alone.`,
    ])
    // The second person's age unknown: the pointer form.
    const noAge = { ...G_SEED, people: [G_SEED.people[0]!, { ...G_SEED.people[1]!, currentAge: undefined }] } as unknown as ScenarioDraft
    expect(pastLines(styled(noAge, { cutBeforeAge: 65, raiseBeforeAge: 80 }))).toEqual([one('cut')])
    // The drawer-settings adversary's household (Alex 81, Sam 79, both ages at their default 80): two lines, never alike.
    const old = { ...G_SEED, people: [{ ...G_SEED.people[0]!, currentAge: 81 }, { ...G_SEED.people[1]!, currentAge: 79 }] } as unknown as ScenarioDraft
    const two = pastLines(old)
    expect(two).toEqual([
      'Alex is already 81, so this cut never comes while Alex is alive. If Sam is later alone, B9 uses Sam’s age.',
      'Alex is already 81, so this raise never comes while Alex is alive. If Sam is later alone, B9 uses Sam’s age.',
    ])
  })

  // Round 2's S2 (drawer-settings [2]): the first-year sentence names only a move that can come in that year (a size above
  // 0 and Alex, 68, under its age), and drops out where neither can. Hand arithmetic as A-H6's: 4.19674% ÷ 1.2 = 3.497%,
  // about 3.5%; ÷ 0.8 = 5.246%, about 5.25%; at 3% the check reads 4.19674 ÷ 3 = 1.40 (over 1.2: a cut), at 5% 0.84 (no
  // move), at 6% 0.70 (under 0.8, and 4.2% under 0.8 × 6% = 4.8%: a raise).
  it('S2: a typed start’s first-year sentence names only the moves that can come in that year', () => {
    const typedLine = (over: Record<string, unknown>, share?: number): string => {
      const d = gWith(over)
      return settingsRows(d, false, anchorOf(d), d, null, share)
        .methodology.find((r) => r.seat === 'spending-rule')!
        .lines.map(lineText)
        .find((l) => l.startsWith('The rule starts from a share of your savings you chose'))!
    }
    const NOW = 0.0419674
    const HEAD = (rate: string) =>
      `The rule starts from a share of your savings you chose: ${rate}%. This year your plan draws about 4.2%. A share above what your plan draws means fewer cuts and earlier raises, and fewer futures that last. A share below it means cuts sooner, in any market.`
    const TAIL = 'The row “Guardrails: how B9 reads it” says how.'
    // The raise's age passed (60), the cut open (80).
    expect(typedLine({ startingRate: 0.05, raiseBeforeAge: 60 }, NOW)).toBe(
      `${HEAD('5')} At 5%, the first year’s check makes no cut. On your plan, a first-year cut needs a share under about 3.5%. ${TAIL}`,
    )
    expect(typedLine({ startingRate: 0.03, raiseBeforeAge: 60 }, NOW)).toBe(`${HEAD('3')} At 3%, the first year’s check can make a cut: on your plan a share under about 3.5% can. ${TAIL}`)
    // At 6% a raise would be due, but its age is past: no raise is named.
    expect(typedLine({ startingRate: 0.06, raiseBeforeAge: 60 }, NOW)).toBe(
      `${HEAD('6')} At 6%, the first year’s check makes no cut. On your plan, a first-year cut needs a share under about 3.5%. ${TAIL}`,
    )
    // The cut's age passed (60), the raise open.
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60 }, NOW)).toBe(
      `${HEAD('5')} At 5%, the first year’s check makes no raise. On your plan, a first-year raise needs a share over about 5.25%. ${TAIL}`,
    )
    expect(typedLine({ startingRate: 0.06, cutBeforeAge: 60 }, NOW)).toBe(`${HEAD('6')} At 6%, the first year’s check can make a raise: on your plan a share over about 5.25% can. ${TAIL}`)
    expect(typedLine({ startingRate: 0.03, cutBeforeAge: 60 }, NOW), 'a cut would be due at 3%, but its age is past').toBe(
      `${HEAD('3')} At 3%, the first year’s check makes no raise. On your plan, a first-year raise needs a share over about 5.25%. ${TAIL}`,
    )
    // Neither can come (both ages passed, or both sizes 0): no first-year sentence at all.
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60, raiseBeforeAge: 68 }, NOW)).toBe(`${HEAD('5')} ${TAIL}`)
    expect(typedLine({ startingRate: 0.05, cutSize: 0, raiseSize: 0 }, NOW)).toBe(`${HEAD('5')} ${TAIL}`)
    // This year's share not yet known: the open move alone, in words.
    const noNow = (rate: string) =>
      `The rule starts from a share of your savings you chose: ${rate}%. A share above what your plan draws means fewer cuts and earlier raises, and fewer futures that last. A share below it means cuts sooner, in any market.`
    expect(typedLine({ startingRate: 0.05, raiseBeforeAge: 60 })).toBe(`${noNow('5')} A share far below it can make a cut from the first year. ${TAIL}`)
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60 })).toBe(`${noNow('5')} A share far above it can make a raise from the first year. ${TAIL}`)
    expect(typedLine({ startingRate: 0.05, cutBeforeAge: 60, raiseBeforeAge: 60 })).toBe(`${noNow('5')} ${TAIL}`)
    expect(typedLine({ startingRate: 0.05 }), 'both open: the old sentence').toBe(`${noNow('5')} A share far from it can make a cut or a raise from the first year. ${TAIL}`)
  })

  // Round 2's S3 (drawer-settings [3]): the level line is (1 − the raise's trigger) × the start, read strictly. A typed
  // start is exact; its line is "about" only where the box's two-decimal grain moved it. Hand arithmetic: 0.8 × 10.06% =
  // 8.048%, shown 8.05; 0.8225 × 4.37% = 3.594325%, shown 3.59; 0.8 × 5% = 4% exactly.
  it('S3: a typed start is never “about”; its level line is “about” only where rounding moved it', () => {
    const raiseLine = (over: Record<string, unknown>, share?: number): string => {
      const d = gWith(over)
      return settingsRows(d, false, anchorOf(d), d, null, share)
        .methodology.find((r) => r.seat === 'spending-rule')!
        .lines.map(lineText)
        .find((l) => l.startsWith('Your raise:'))!
    }
    expect(raiseLine({ startingRate: 0.1006 }, 0.0804724)).toContain('is also 20% below where it started: under about 8.05%, when it starts at 10.06%.')
    expect(raiseLine({ startingRate: 0.0437, raiseTriggerShare: 0.1775 }, 0.0804724)).toContain('is also 17.75% below where it started: under about 3.59%, when it starts at 4.37%.')
    expect(raiseLine({ startingRate: 0.05 }, 0.0419674)).toContain('is also 20% below where it started: under 4%, when it starts at 5%.')
    // A worked-out start: both figures are this year's own share at a tenth, so both "about".
    expect(raiseLine({}, 0.0419674)).toContain('is also 20% below where it started: under about 3.4%, when it starts at about 4.2%.')
  })

  // Round 2's S4 (tests [1]): A2's one-of-you share off the default survivor share, where the old rounded-limit formula
  // (88% × 72.5% = 63.8%, "about 64") parts from the unrounded one: 1 − 0.125 = 87.5%; 87.5% × 72.5% = 63.4375%, about 63.
  it('S4: A2’s one-of-you share at a survivor share of 72.5% works from the unrounded lower limit', () => {
    const fc = { ...FC_SEED, survivorSpendingRatio: 0.725, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.125, upperShare: 0.175 } } as ScenarioDraft
    expect(text(fc)).toContain(
      'In a year one of you is on your own, the least the rule spends is 87.5% of the survivor’s plan. At 72.5%, your plan’s figure for what one of you spends on the costs that step down (you can change it in Retirement expenses), that is about 63% of your living spending together, unless the amount that can’t be cut stops the cut first.',
    )
  })

  // A9 (view-tests [1]): Floor and Ceiling's limit dollars on a one-figure plan with a medical card. The seed: $78,000 a
  // year typed by the month, hold $46,800 ($3,900 a month). With $6,000 of medical held whole the living spending is
  // $72,000: 85% of it plus $6,000 is $67,200 ($5,600 a month); 120% of it plus $6,000 is $92,400 ($7,700 a month).
  it('A9: the limits in dollars with a medical card hold the medical whole', () => {
    const medical = { ...FC_SEED, health: { ...FC_SEED.health, oopMedicalAnnual: 6_000 } } as ScenarioDraft
    expect(seat(medical, 'spending-rule').lines.map(lineText)).toContain(
      'Your limits: spending can go 15% below and 20% above what your plan sets for that year: $5,600 to $7,700 a month while you are both living. That is above the $3,900 that can’t be cut, so the lower limit is what stops a cut.',
    )
  })

  // The year after a run-out's U11 (KTD10, R12): one paragraph of row 1, right after the line that says the future counts
  // as run out, naming what a year after the run-out pays for living from and what is left out, each with its lean
  // (insight 162). Typed here by hand, so a word moved in the slot reds.
  const afterRunOut = (rule: string, holds: string): string =>
    `Where the rule’s facts on Probability count a year after a future’s savings ran out, they count what that year’s income leaves for living once its costs are paid. Coming in: Social Security, pensions and any other income you entered. Paid first: the income tax the tool works out, Medicare’s premiums with their income surcharge and the extra coverage you entered (like a drug plan), the marketplace premium less the income-based discount the tool works out for anyone under 65, and the loan payments, long-term care cost and out-of-pocket medical you entered on their own. What is left, if anything, is that year’s living spending, never more than the share of your plan ${rule} was asking for in the year the money ran out. With nothing left to draw, ${holds} can’t hold it up. Four things are left out. Three can make those years read lower than they would be: Medicaid, and the help some people with low incomes get with Medicare’s costs (for anyone under 65 with income under the poverty line, the tool charges the full marketplace premium); one-time money and savings deposits dated after the run-out, like an inheritance or a home sale, which the tool doesn’t add; and money still in a health savings account when the rest of your savings ran out, which the tool doesn’t draw on after that, so medical costs come out of income. The fourth leans both ways: your Social Security claim stays at the age you entered, though a household with no money left might have to claim sooner, for a smaller check. The years before your claim can then read lower than they would be (no check yet), and the years from your claim on higher (the larger, later check).`

  it('U11: a Guardrails plan and a Floor and Ceiling plan carry the after-the-run-out paragraph once, right after the run-out line, naming each KTD10 item and its lean', () => {
    // budgetguardrails holds a budget (its essentials), floorceiling and datencguardrails one figure (the amount that can’t be cut).
    const cases: [ScenarioDraft, string, string][] = [
      [G_SEED, 'Guardrails', 'your essentials'],
      [FC_SEED, 'Floor and Ceiling', 'the amount that can’t be cut'],
      [WORKING_G, 'Guardrails', 'the amount that can’t be cut'],
      [onePerson(FC_SEED), 'Floor and Ceiling', 'the amount that can’t be cut'],
    ]
    for (const [d, rule, holds] of cases) {
      const lines = seat(d, 'spending-rule').lines.map(lineText)
      const at = lines.indexOf(afterRunOut(rule, holds))
      expect(at, `${rule}: the paragraph, word for word`).toBeGreaterThan(0)
      expect(lines[at - 1]!.startsWith('Two things end its cuts and raises'), `${rule}: right after the run-out line`).toBe(true)
      expect(lines.filter((l) => l.includes('Medicaid')).length, `${rule}: one entry`).toBe(1)
      // The paragraph sits in the plan's own row only, never in the two reading rows.
      for (const other of ['spending-rule-guardrails', 'spending-rule-floor-ceiling'] as const) {
        expect(seat(d, other).lines.map(lineText).join(' ')).not.toContain('Medicaid')
      }
      const p = lines[at]!
      // KTD10's what goes in, each named.
      for (const item of [
        'Social Security',
        'pensions',
        'any other income you entered',
        'the income tax the tool works out',
        'Medicare’s premiums with their income surcharge',
        'the extra coverage you entered',
        'the marketplace premium less the income-based discount',
        'the loan payments',
        'out-of-pocket medical you entered on their own',
        `never more than the share of your plan ${rule} was asking for in the year the money ran out`,
        `With nothing left to draw, ${holds} can’t hold it up.`,
      ]) {
        expect(p, item).toContain(item)
      }
      // KTD10's what is left out, each with the way it leans.
      for (const item of [
        'Three can make those years read lower than they would be: Medicaid, and the help some people with low incomes get with Medicare’s costs',
        'one-time money and savings deposits dated after the run-out',
        'money still in a health savings account when the rest of your savings ran out',
        'might have to claim sooner',
        'the years from your claim on higher',
      ]) {
        expect(p, item).toContain(item)
      }
      // No dollar figure of its own.
      expect(p).not.toMatch(/\$\d/)
    }
  })

  it('U11: a plan with no spending style carries no after-the-run-out paragraph on any tab', () => {
    for (const d of [unstyled(G_SEED), unstyled(FC_SEED), RETIRED, SAVED]) {
      const all = allRows(d).flatMap((r) => [r.name, ...r.values, ...r.lines.map(lineText)]).join('\n')
      expect(all).not.toContain('Medicaid')
      expect(all).not.toContain('a year after a future’s savings ran out')
    }
  })
})

describe('the working-year row and the 59½ hold', () => {
  it('says B9 leaves out the early-withdrawal penalty only while a working year can draw before 59½', () => {
    const lines = (d: ScenarioDraft) => row(d, 'working-year-tax').lines
    expect(lines(SAVED)).toContain(copy.assumptionWorkingYearCheckEarlyCharge)
    const held = lines({ ...SAVED, retirementAccountsHeld: true })
    expect(held, 'the hold takes that line alone').toEqual(lines(SAVED).filter((l) => l !== copy.assumptionWorkingYearCheckEarlyCharge))
  })
})
